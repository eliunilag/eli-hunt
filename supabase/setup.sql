-- =========================================================
-- ELiMAS Scavenger Hunt · Supabase setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: tables are only created if missing,
-- functions and privacy rules are replaced, sample rows only go
-- in when the tables are empty.
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists hunt_settings (
  id int primary key default 1 check (id = 1),
  opens_at timestamptz not null default '2026-12-16 17:00:00+01',
  closes_at timestamptz not null default '2026-12-16 20:00:00+01',
  force_closed boolean not null default false
);
insert into hunt_settings (id) values (1) on conflict (id) do nothing;

create table if not exists prizes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default 'box',
  qty int not null default 1 check (qty >= 0),
  given int not null default 0 check (given >= 0),
  vendor_ig text not null default '',
  bonus boolean not null default false,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists follow_tasks (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('instagram', 'x', 'tiktok', 'linkedin', 'other')),
  handle text not null default '',
  url text not null,
  active boolean not null default true,
  sort int not null default 0
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  name text not null,
  name_key text not null unique,
  email text,
  email_key text unique,
  matric text,
  matric_key text unique,
  rounds_allowed int not null default 1,
  rounds_used int not null default 0,
  created_at timestamptz not null default now()
);

-- added on 15 Dec (UNILAG matric numbers); these lines update a database made before then
alter table players add column if not exists matric text;
alter table players add column if not exists matric_key text unique;

create table if not exists claims (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  player_id uuid references players (id) on delete cascade,
  prize_id uuid references prizes (id) on delete set null,
  prize_name text not null,
  prize_icon text not null default 'box',
  vendor_ig text not null default '',
  bonus boolean not null default false,
  round int not null default 1,
  delivered boolean not null default false,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

-- who may use Elf HQ (emails of exco accounts made under Authentication → Users)
create table if not exists admins (
  email text primary key
);

-- ---------- privacy rules ----------
-- Nobody can read or change these tables directly except signed-in admins.
-- Players only ever go through the hunt_* functions below.
alter table hunt_settings enable row level security;
alter table prizes enable row level security;
alter table follow_tasks enable row level security;
alter table players enable row level security;
alter table claims enable row level security;
alter table admins enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

do $$
declare t text;
begin
  foreach t in array array['hunt_settings', 'prizes', 'follow_tasks', 'players', 'claims'] loop
    execute format('drop policy if exists admin_all on %I', t);
    execute format('create policy admin_all on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- ---------- helpers ----------
create or replace function hunt_phase() returns text
language sql stable security definer set search_path = public as $$
  select case
    when s.force_closed then 'closed'
    when now() < s.opens_at then 'before'
    when now() >= s.closes_at then 'closed'
    else 'open'
  end
  from hunt_settings s where s.id = 1;
$$;

create or replace function hunt_player_json(p players) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'token', p.token,
    'name', p.name,
    'roundsAllowed', p.rounds_allowed,
    'roundsUsed', p.rounds_used,
    'claims', coalesce((
      select json_agg(json_build_object(
        'code', c.code, 'prize', c.prize_name, 'icon', c.prize_icon, 'vendorIg', c.vendor_ig,
        'bonus', c.bonus, 'round', c.round, 'at', c.created_at) order by c.round)
      from claims c where c.player_id = p.id), '[]'::json)
  );
$$;
-- only the hunt functions themselves may use this one
revoke execute on function hunt_player_json(players) from public, anon, authenticated;

-- ---------- what the game calls ----------
create or replace function hunt_status() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'phase', hunt_phase(),
    'opensAt', s.opens_at,
    'closesAt', s.closes_at,
    'serverNow', (extract(epoch from now()) * 1000)::bigint,
    'giftsLeft', coalesce((select sum(greatest(qty - given, 0)) from prizes where active), 0),
    'sack', coalesce((
      select json_agg(json_build_object('name', name, 'icon', icon, 'left', greatest(qty - given, 0)) order by sort, created_at)
      from prizes where active), '[]'::json),
    -- the ticker: names only, never what anyone won
    'recent', coalesce((
      select json_agg(json_build_object('who', r.who, 'kind', r.kind, 'at', r.at) order by r.at desc) from (
        (select p.name as who, 'claim'::text as kind, c.created_at as at
         from claims c join players p on p.id = c.player_id
         order by c.created_at desc limit 8)
        union all
        (select p.name, 'join'::text, p.created_at
         from players p where p.created_at > now() - interval '20 minutes'
         order by p.created_at desc limit 8)
      ) r), '[]'::json),
    'tasks', coalesce((
      select json_agg(json_build_object('id', id, 'platform', platform, 'handle', handle, 'url', url) order by sort)
      from follow_tasks where active), '[]'::json),
    'needed', 3
  )
  from hunt_settings s where s.id = 1;
$$;

drop function if exists hunt_join(text, text); -- the old two-field version
create or replace function hunt_join(p_name text, p_email text, p_matric text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_name_key text := lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
  v_email_key text := lower(trim(coalesce(p_email, '')));
  v_matric text := regexp_replace(coalesce(p_matric, ''), '\D', '', 'g');
  v_phase text := hunt_phase();
  v_player players;
begin
  if length(v_name) < 2 or length(v_name) > 30 then
    return json_build_object('ok', false, 'error', 'bad_name');
  end if;
  -- UNILAG matric numbers are 9 digits, e.g. 190404012
  if v_matric !~ '^\d{9}$' then
    return json_build_object('ok', false, 'error', 'bad_matric');
  end if;
  if v_email_key !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(v_email_key) > 120 then
    return json_build_object('ok', false, 'error', 'bad_email');
  end if;

  -- same email again: only let them back in with the same name and matric (to see their card)
  select * into v_player from players where email_key = v_email_key;
  if found then
    if v_player.name_key = v_name_key and (v_player.matric_key is null or v_player.matric_key = v_matric) then
      return json_build_object('ok', true, 'returning', true, 'phase', v_phase, 'player', hunt_player_json(v_player));
    end if;
    return json_build_object('ok', false, 'error', 'email_used');
  end if;

  if v_phase <> 'open' then
    return json_build_object('ok', false, 'error', 'closed', 'phase', v_phase);
  end if;
  if exists (select 1 from players where matric_key = v_matric) then
    return json_build_object('ok', false, 'error', 'matric_used');
  end if;
  if exists (select 1 from players where name_key = v_name_key) then
    return json_build_object('ok', false, 'error', 'name_taken');
  end if;

  insert into players (name, name_key, email, email_key, matric, matric_key)
  values (v_name, v_name_key, trim(p_email), v_email_key, v_matric, v_matric)
  returning * into v_player;
  return json_build_object('ok', true, 'returning', false, 'phase', v_phase, 'player', hunt_player_json(v_player));
exception when unique_violation then
  -- two people signed at the same instant: say which detail clashed
  if exists (select 1 from players where email_key = v_email_key) then
    return json_build_object('ok', false, 'error', 'email_used');
  elsif exists (select 1 from players where matric_key = v_matric) then
    return json_build_object('ok', false, 'error', 'matric_used');
  end if;
  return json_build_object('ok', false, 'error', 'name_taken');
end $$;

create or replace function hunt_me(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_player players;
begin
  select * into v_player from players where token = p_token;
  if not found then
    return json_build_object('ok', false, 'error', 'no_player');
  end if;
  return json_build_object('ok', true, 'phase', hunt_phase(), 'player', hunt_player_json(v_player));
end $$;

create or replace function hunt_claim(p_token uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  v_player players;
  v_prize prizes;
  v_code text;
  v_round int;
  v_tries int := 0;
  v_alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  -- one claim at a time, so two people can never win the last of something
  perform pg_advisory_xact_lock(16122026);

  select * into v_player from players where token = p_token for update;
  if not found then
    return json_build_object('ok', false, 'error', 'no_player');
  end if;
  if hunt_phase() <> 'open' then
    return json_build_object('ok', false, 'error', 'closed', 'player', hunt_player_json(v_player));
  end if;
  if v_player.rounds_used >= v_player.rounds_allowed then
    return json_build_object('ok', false, 'error', 'no_rounds', 'player', hunt_player_json(v_player));
  end if;

  -- weighted by how many of each gift are left
  select * into v_prize from prizes
  where active and qty > given
  order by -ln(1.0 - random()) / (qty - given)
  limit 1;
  if not found then
    return json_build_object('ok', false, 'error', 'empty', 'player', hunt_player_json(v_player));
  end if;

  update prizes set given = given + 1 where id = v_prize.id;

  loop
    v_code := 'ELM-' || (
      select string_agg(substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1), '')
      from generate_series(1, 4));
    exit when not exists (select 1 from claims where code = v_code);
    v_tries := v_tries + 1;
    if v_tries > 50 then raise exception 'Could not make a claim code'; end if;
  end loop;

  v_round := v_player.rounds_used + 1;
  insert into claims (code, player_id, prize_id, prize_name, prize_icon, vendor_ig, bonus, round)
  values (v_code, v_player.id, v_prize.id, v_prize.name, v_prize.icon, v_prize.vendor_ig, v_prize.bonus, v_round);

  -- a bonus gift (sticker) in round 1 earns exactly one more round
  update players
  set rounds_used = v_round,
      rounds_allowed = case when v_prize.bonus and v_round = 1 then 2 else rounds_allowed end
  where id = v_player.id
  returning * into v_player;

  return json_build_object(
    'ok', true,
    'claim', json_build_object('code', v_code, 'prize', v_prize.name, 'icon', v_prize.icon, 'vendorIg', v_prize.vendor_ig,
                               'bonus', v_prize.bonus, 'round', v_round, 'at', now()),
    'player', hunt_player_json(v_player));
end $$;

-- ---------- Elf HQ helpers (admins only) ----------
create or replace function admin_cancel_claim(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare c claims;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  select * into c from claims where id = p_id;
  if not found then return; end if;
  update prizes set given = greatest(given - 1, 0) where id = c.prize_id;
  update players
  set rounds_used = greatest(rounds_used - 1, 0),
      rounds_allowed = case when c.bonus and c.round = 1 then 1 else rounds_allowed end
  where id = c.player_id;
  delete from claims where id = p_id;
end $$;

create or replace function admin_wipe_emails() returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  update players set email = null, email_key = null, matric = null, matric_key = null where true;
end $$;

create or replace function admin_reset() returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  delete from claims where true;
  delete from players where true;
  update prizes set given = 0 where true;
end $$;

-- ---------- who may call what ----------
grant usage on schema public to anon, authenticated;
-- players (anon) never touch tables directly, only the four hunt_* functions
revoke all on hunt_settings, prizes, follow_tasks, players, claims, admins from anon;
-- signed-in excos reach the tables, and the admin_all rules above still check is_admin()
grant select, insert, update, delete on hunt_settings, prizes, follow_tasks, players, claims to authenticated;
grant execute on function hunt_status() to anon, authenticated;
grant execute on function hunt_join(text, text, text) to anon, authenticated;
grant execute on function hunt_me(uuid) to anon, authenticated;
grant execute on function hunt_claim(uuid) to anon, authenticated;
grant execute on function is_admin() to authenticated;
grant execute on function admin_cancel_claim(uuid) to authenticated;
grant execute on function admin_wipe_emails() to authenticated;
grant execute on function admin_reset() to authenticated;
-- (they also check is_admin() inside, this just keeps them off the public menu)
revoke execute on function admin_cancel_claim(uuid) from public, anon;
revoke execute on function admin_wipe_emails() from public, anon;
revoke execute on function admin_reset() from public, anon;

-- ---------- starting data (only if empty; change it all in Elf HQ) ----------
insert into prizes (name, icon, qty, vendor_ig, bonus, sort)
select * from (values
  ('Perfume oil', 'perfume-oil', 10, 'blorgescents', false, 1),
  ('Ermine Fragrances', 'fragrance', 3, '', false, 2),
  ('Satel dress', 'dress', 2, '', false, 3),
  ('Headband', 'headband', 4, '', false, 4),
  ('Jotter', 'notebook', 8, '', false, 5),
  ('Pen', 'pen', 15, '', false, 6),
  ('Sticker', 'sticker', 30, '', true, 7)
) v (name, icon, qty, vendor_ig, bonus, sort)
where not exists (select 1 from prizes);

insert into follow_tasks (platform, handle, url, sort)
select * from (values
  ('instagram', 'eliunilag', 'https://www.instagram.com/eliunilag/', 1),
  ('x', 'eliunilag', 'https://x.com/eliunilag', 2),
  ('tiktok', 'eliunilag', 'https://www.tiktok.com/@eliunilag', 3),
  ('linkedin', 'Engineering Ladies Initiative', 'https://www.linkedin.com/search/results/all/?keywords=Engineering%20Ladies%20Initiative', 4)
) v (platform, handle, url, sort)
where not exists (select 1 from follow_tasks);

-- ---------- LAST STEP: add the excos who may use Elf HQ ----------
-- 1. Authentication → Users → Add user → "Create new user" (tick Auto Confirm).
-- 2. Then run a line like this for each of them (use their real emails):
-- insert into admins (email) values ('exco.name@gmail.com');
