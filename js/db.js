/* =========================================================
   ELiMAS Scavenger Hunt · data layer
   The ONLY file that talks to the database.

   LIVE mode     js/config.js has a Supabase URL + anon key.
                 The game calls the hunt_* functions in
                 supabase/setup.sql; Elf HQ signs in as an admin.
   PRACTICE mode no config. Everything lives in this browser's
                 localStorage so the game and Elf HQ can be built
                 and tested before Supabase exists.

   Both modes return the same shapes:
     status()          → { phase, opensAt, closesAt, serverNow, giftsLeft, sack[], recent[], tasks[], needed }
     join(name,email,matric) → { ok, returning, phase, player } | { ok:false, error }
     me(token)         → { ok, phase, player } | { ok:false, error }
     claim(token)      → { ok, claim, player } | { ok:false, error, player? }
     player            = { token, name, roundsAllowed, roundsUsed, claims[] }
   ========================================================= */
(() => {
  'use strict';
  const CFG = window.HUNT_CONFIG || {};
  const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);

  const NEEDED = 3; // ornaments to find per round
  const DEFAULT_OPENS = '2026-12-16T17:00:00+01:00';
  const DEFAULT_CLOSES = '2026-12-16T20:00:00+01:00';
  const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  const normName = v => String(v || '').trim().replace(/\s+/g, ' ');
  const nameKey = v => normName(v).toLowerCase();
  const emailKey = v => String(v || '').trim().toLowerCase();
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const matricKey = v => String(v || '').replace(/\D/g, '');
  const MATRIC_RE = /^\d{9}$/; // UNILAG matric numbers, e.g. 190404012
  const JOIN_TICKER_MIN = 20;  // "X just joined" shows for this many minutes
  const ELIMAS_KEY = 'eli-elimas-practice-v1';
  const HUNT_KEY = 'eli-hunt-practice-v1';
  const ELIMAS_OPENS = '2026-12-17T17:00:00+01:00';
  const ELIMAS_CLOSES = '2026-12-17T19:00:00+01:00';
  const randHex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));

  function phaseOf(s, now = Date.now()) {
    if (s.forceClosed) return 'closed';
    if (now < new Date(s.opensAt).getTime()) return 'before';
    if (now >= new Date(s.closesAt).getTime()) return 'closed';
    return 'open';
  }
  function checkJoin(name, email, matric) {
    const n = normName(name);
    if (n.length < 2 || n.length > 30) return 'bad_name';
    if (!MATRIC_RE.test(matricKey(matric))) return 'bad_matric';
    const e = emailKey(email);
    if (!EMAIL_RE.test(e) || e.length > 120) return 'bad_email';
    return '';
  }

  /* =========================================================
     PRACTICE MODE
     ========================================================= */
  function practice() {
    const KEY = 'eli-hunt-practice-v1';
    const delay = (ms = 250) => new Promise(r => setTimeout(r, ms));

    function seed() {
      const prizes = [
        ['Perfume oil', 'perfume-oil', 10, 'blorgescents', false],
        ['Ermine Fragrances', 'fragrance', 3, '', false],
        ['Satel dress', 'dress', 2, '', false],
        ['Headband', 'headband', 4, '', false],
        ['Jotter', 'notebook', 8, '', false],
        ['Pen', 'pen', 15, '', false],
        ['Sticker', 'sticker', 30, '', true]
      ].map(([name, icon, qty, vendorIg, bonus], i) => ({
        id: uid(), name, icon, qty, given: 0, vendorIg, bonus, active: true, sort: i + 1, createdAt: Date.now() + i
      }));
      const tasks = [
        ['instagram', 'eliunilag', 'https://www.instagram.com/eliunilag/'],
        ['x', 'eliunilag', 'https://x.com/eliunilag'],
        ['tiktok', 'eliunilag', 'https://www.tiktok.com/@eliunilag'],
        ['linkedin', 'Engineering Ladies Initiative', 'https://www.linkedin.com/search/results/all/?keywords=Engineering%20Ladies%20Initiative']
      ].map(([platform, handle, url], i) => ({ id: uid(), platform, handle, url, active: true, sort: i + 1 }));
      return {
        settings: { opensAt: DEFAULT_OPENS, closesAt: DEFAULT_CLOSES, forceClosed: false },
        prizes, tasks, players: [], claims: []
      };
    }
    function load() {
      try {
        const s = JSON.parse(localStorage.getItem(KEY));
        if (s && s.settings && Array.isArray(s.prizes)) return s;
      } catch (e) { /* fall through */ }
      const s = seed();
      store(s);
      return s;
    }
    function store(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

    const left = p => Math.max(0, (p.qty | 0) - (p.given | 0));
    function playerOut(db, p) {
      return {
        token: p.token, name: p.name, roundsAllowed: p.roundsAllowed, roundsUsed: p.roundsUsed,
        claims: db.claims.filter(c => c.playerId === p.id).sort((a, b) => a.round - b.round).map(c => ({
          code: c.code, prize: c.prizeName, icon: c.prizeIcon, vendorIg: c.vendorIg, bonus: c.bonus, round: c.round, at: new Date(c.createdAt).toISOString()
        }))
      };
    }
    function newCode(db) {
      let code;
      do {
        code = 'ELM-' + Array.from({ length: 4 }, () => CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)]).join('');
      } while (db.claims.some(c => c.code === code));
      return code;
    }

    const api = {
      mode: 'practice',
      async status() {
        await delay(120);
        const db = load();
        const active = db.prizes.filter(p => p.active).sort((a, b) => a.sort - b.sort || a.createdAt - b.createdAt);
        const byId = Object.fromEntries(db.players.map(p => [p.id, p]));
        return {
          phase: phaseOf(db.settings),
          opensAt: db.settings.opensAt, closesAt: db.settings.closesAt,
          serverNow: Date.now(),
          giftsLeft: active.reduce((n, p) => n + left(p), 0),
          sack: active.map(p => ({ name: p.name, icon: p.icon, left: left(p) })),
          // names only, never what anyone won
          recent: [
            ...db.claims.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 8).map(c => ({
              who: (byId[c.playerId] || {}).name || 'Someone', kind: 'claim', at: c.createdAt
            })),
            ...db.players.filter(p => p.createdAt > Date.now() - JOIN_TICKER_MIN * 60000)
              .sort((a, b) => b.createdAt - a.createdAt).slice(0, 8)
              .map(p => ({ who: p.name, kind: 'join', at: p.createdAt }))
          ].sort((a, b) => b.at - a.at).map(r => Object.assign(r, { at: new Date(r.at).toISOString() })),
          tasks: db.tasks.filter(t => t.active).sort((a, b) => a.sort - b.sort).map(t => ({ id: t.id, platform: t.platform, handle: t.handle, url: t.url })),
          needed: NEEDED
        };
      },
      async join(name, email, matric) {
        await delay();
        const bad = checkJoin(name, email, matric);
        if (bad) return { ok: false, error: bad };
        const db = load();
        const phase = phaseOf(db.settings);
        const ek = emailKey(email), nk = nameKey(name), mk = matricKey(matric);
        const existing = db.players.find(p => p.emailKey === ek);
        if (existing) {
          // coming back to see their card: name and matric must match too
          if (existing.nameKey === nk && (!existing.matricKey || existing.matricKey === mk)) return { ok: true, returning: true, phase, player: playerOut(db, existing) };
          return { ok: false, error: 'email_used' };
        }
        if (phase !== 'open') return { ok: false, error: 'closed', phase };
        if (db.players.some(p => p.matricKey === mk)) return { ok: false, error: 'matric_used' };
        if (db.players.some(p => p.nameKey === nk)) return { ok: false, error: 'name_taken' };
        const p = { id: uid(), token: uid(), name: normName(name), nameKey: nk, email: String(email).trim(), emailKey: ek, matric: mk, matricKey: mk, roundsAllowed: 1, roundsUsed: 0, createdAt: Date.now() };
        db.players.push(p);
        store(db);
        return { ok: true, returning: false, phase, player: playerOut(db, p) };
      },
      async me(token) {
        await delay(120);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        return { ok: true, phase: phaseOf(db.settings), player: playerOut(db, p) };
      },
      async claim(token) {
        await delay(400);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        if (phaseOf(db.settings) !== 'open') return { ok: false, error: 'closed', player: playerOut(db, p) };
        if (p.roundsUsed >= p.roundsAllowed) return { ok: false, error: 'no_rounds', player: playerOut(db, p) };
        const pool = db.prizes.filter(x => x.active && left(x) > 0);
        if (!pool.length) return { ok: false, error: 'empty', player: playerOut(db, p) };
        // weighted by how many of each are left
        const total = pool.reduce((n, x) => n + left(x), 0);
        let r = Math.random() * total, prize = pool[pool.length - 1];
        for (const x of pool) { r -= left(x); if (r < 0) { prize = x; break; } }
        prize.given = (prize.given | 0) + 1;
        const round = p.roundsUsed + 1;
        const c = {
          id: uid(), code: newCode(db), playerId: p.id, prizeId: prize.id, prizeName: prize.name, prizeIcon: prize.icon,
          vendorIg: prize.vendorIg || '', bonus: !!prize.bonus, round, delivered: false, deliveredAt: null, createdAt: Date.now()
        };
        db.claims.push(c);
        p.roundsUsed = round;
        if (prize.bonus && round === 1) p.roundsAllowed = 2; // one bonus round, then it's final
        store(db);
        return {
          ok: true,
          claim: { code: c.code, prize: c.prizeName, icon: c.prizeIcon, vendorIg: c.vendorIg, bonus: c.bonus, round, at: new Date(c.createdAt).toISOString() },
          player: playerOut(db, p)
        };
      }
    };

    /* ----- Elf HQ (practice: no login, it's your own browser) ----- */
    api.admin = {
      async session() { return { email: 'practice mode' }; },
      async login() { return { email: 'practice mode' }; },
      async logout() { /* nothing to do */ },
      async load() {
        await delay(120);
        const db = load();
        const byId = Object.fromEntries(db.players.map(p => [p.id, p]));
        return {
          settings: Object.assign({}, db.settings),
          prizes: db.prizes.slice().sort((a, b) => a.sort - b.sort || a.createdAt - b.createdAt),
          tasks: db.tasks.slice().sort((a, b) => a.sort - b.sort),
          players: db.players.length,
          claims: db.claims.slice().sort((a, b) => b.createdAt - a.createdAt).map(c => {
            const p = byId[c.playerId] || {};
            return {
              id: c.id, code: c.code, prize: c.prizeName, icon: c.prizeIcon, vendorIg: c.vendorIg, bonus: c.bonus, round: c.round,
              delivered: c.delivered, at: new Date(c.createdAt).toISOString(), name: p.name || '(removed)', email: p.email || '', matric: p.matric || ''
            };
          })
        };
      },
      async savePrize(p) {
        const db = load();
        let row = p.id && db.prizes.find(x => x.id === p.id);
        if (!row) {
          row = { id: uid(), given: 0, createdAt: Date.now(), sort: db.prizes.reduce((m, x) => Math.max(m, x.sort), 0) + 1 };
          db.prizes.push(row);
        }
        Object.assign(row, {
          name: p.name, icon: p.icon, qty: Math.max(0, p.qty | 0), vendorIg: p.vendorIg || '', bonus: !!p.bonus, active: !!p.active
        });
        store(db);
        return Object.assign({}, row);
      },
      async deletePrize(id) { const db = load(); db.prizes = db.prizes.filter(x => x.id !== id); store(db); },
      async saveTask(t) {
        const db = load();
        let row = t.id && db.tasks.find(x => x.id === t.id);
        if (!row) {
          row = { id: uid(), sort: db.tasks.reduce((m, x) => Math.max(m, x.sort), 0) + 1 };
          db.tasks.push(row);
        }
        Object.assign(row, { platform: t.platform, handle: t.handle || '', url: t.url, active: !!t.active });
        store(db);
        return Object.assign({}, row);
      },
      async deleteTask(id) { const db = load(); db.tasks = db.tasks.filter(x => x.id !== id); store(db); },
      async saveSettings(s) {
        const db = load();
        Object.assign(db.settings, { opensAt: s.opensAt, closesAt: s.closesAt, forceClosed: !!s.forceClosed });
        store(db);
      },
      async setDelivered(id, v) {
        const db = load();
        const c = db.claims.find(x => x.id === id);
        if (c) { c.delivered = !!v; c.deliveredAt = v ? Date.now() : null; store(db); }
      },
      async cancelClaim(id) {
        const db = load();
        const c = db.claims.find(x => x.id === id);
        if (!c) return;
        const prize = db.prizes.find(x => x.id === c.prizeId);
        if (prize) prize.given = Math.max(0, (prize.given | 0) - 1);
        const p = db.players.find(x => x.id === c.playerId);
        if (p) {
          p.roundsUsed = Math.max(0, p.roundsUsed - 1);
          if (c.bonus && c.round === 1) p.roundsAllowed = 1;
        }
        db.claims = db.claims.filter(x => x.id !== id);
        store(db);
      },
      async wipeEmails() {
        // both days at once, like the live database
        const db = load();
        db.players.forEach(p => { p.email = ''; p.emailKey = 'wiped-' + p.id; p.matric = ''; p.matricKey = 'wiped-' + p.id; });
        store(db);
        try {
          const t = JSON.parse(localStorage.getItem(ELIMAS_KEY));
          if (t && t.players) {
            t.players.forEach(p => { p.email = ''; p.emailKey = 'wiped-' + p.id; p.matric = ''; p.matricKey = 'wiped-' + p.id; });
            localStorage.setItem(ELIMAS_KEY, JSON.stringify(t));
          }
        } catch (e) { /* nothing to wipe */ }
      },
      async resetAll() {
        const db = load();
        db.players = []; db.claims = [];
        db.prizes.forEach(p => { p.given = 0; });
        store(db);
      }
    };
    api.elimas = practiceElimas(api.admin);
    return api;
  }

  /* =========================================================
     THURSDAY · ELiMAS night, PRACTICE MODE
     ========================================================= */
  // the venue code for a 10-minute slot (practice uses a simple hash; live uses md5 in the database)
  function practiceCodeAt(secret, slot) {
    let h = 2166136261, out = '';
    for (let i = 0; i < 5; i++) {
      for (const ch of `${secret}:${slot}:${i}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
      out += CODE_ALPHA[h % CODE_ALPHA.length];
    }
    return out;
  }
  const slotNow = (t = Date.now()) => Math.floor(t / 600000);

  function practiceElimas(wedAdmin) {
    const delay = (ms = 250) => new Promise(r => setTimeout(r, ms));
    function seed() {
      const prizes = [
        ['Perfume oil', 'perfume-oil', 20, 'blorgescents', false],
        ['Ermine Fragrances', 'fragrance', 6, '', false],
        ['Satel dress', 'dress', 4, '', false],
        ['Headband', 'headband', 5, '', false],
        ['Jotter', 'notebook', 12, '', false],
        ['Pen', 'pen', 25, '', false],
        ['Sticker', 'sticker', 60, '', true]
      ].map(([name, icon, qty, vendorIg, bonus], i) => ({
        id: uid(), name, icon, qty, given: 0, vendorIg, bonus, active: true, sort: i + 1, createdAt: Date.now() + i
      }));
      return {
        settings: { opensAt: ELIMAS_OPENS, closesAt: ELIMAS_CLOSES, forceClosed: false, blockWed: 'signed_in', codeSecret: randHex(), backupCode: '', backupOn: false },
        prizes, players: [], claims: []
      };
    }
    function load() {
      try {
        const s = JSON.parse(localStorage.getItem(ELIMAS_KEY));
        if (s && s.settings && Array.isArray(s.prizes)) return s;
      } catch (e) { /* fall through */ }
      const s = seed();
      store(s);
      return s;
    }
    function store(s) { localStorage.setItem(ELIMAS_KEY, JSON.stringify(s)); }
    function wed() { try { return JSON.parse(localStorage.getItem(HUNT_KEY)) || { players: [], claims: [] }; } catch (e) { return { players: [], claims: [] }; } }

    const left = p => Math.max(0, (p.qty | 0) - (p.given | 0));
    const claimOut = c => ({
      code: c.code, prizeId: c.prizeId, prize: c.prizeName, icon: c.prizeIcon, vendorIg: c.vendorIg, bonus: c.bonus,
      round: c.round, via: c.via, final: c.final, at: new Date(c.createdAt).toISOString()
    });
    const playerOut = (db, p) => ({
      token: p.token, name: p.name, roundsAllowed: p.roundsAllowed, roundsUsed: p.roundsUsed,
      claims: db.claims.filter(c => c.playerId === p.id).sort((a, b) => a.round - b.round).map(claimOut)
    });
    function codeOk(db, code) {
      const v = String(code || '').replace(/\s/g, '').toUpperCase();
      if (!v) return false;
      const s = db.settings;
      if (s.backupOn && s.backupCode && v === s.backupCode.toUpperCase()) return true;
      const n = slotNow();
      return v === practiceCodeAt(s.codeSecret, n) || v === practiceCodeAt(s.codeSecret, n - 1);
    }
    function pick(db) {
      const pool = db.prizes.filter(x => x.active && left(x) > 0);
      if (!pool.length) return null;
      let r = Math.random() * pool.reduce((n, x) => n + left(x), 0), prize = pool[pool.length - 1];
      for (const x of pool) { r -= left(x); if (r < 0) { prize = x; break; } }
      return prize;
    }
    function newCode(db) {
      const taken = new Set(db.claims.map(c => c.code).concat(wed().claims.map(c => c.code)));
      let code;
      do { code = 'ELM-' + Array.from({ length: 4 }, () => CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)]).join(''); } while (taken.has(code));
      return code;
    }
    // a sticker earns another go every time, until they get a real gift (or the real gifts run out)
    const realLeft = db => db.prizes.some(x => x.active && !x.bonus && left(x) > 0);
    function finish(db, p, c) {
      p.roundsUsed = c.round;
      p.roundsAllowed = c.bonus && realLeft(db) ? c.round + 1 : c.round;
    }
    const heldOf = (db, p) => db.claims.find(c => c.playerId === p.id && c.round === p.roundsUsed + 1);

    const api = {
      mode: 'practice',
      async status() {
        await delay(120);
        const db = load(), s = db.settings;
        const active = db.prizes.filter(p => p.active).sort((a, b) => a.sort - b.sort || a.createdAt - b.createdAt);
        return {
          phase: phaseOf(s), opensAt: s.opensAt, closesAt: s.closesAt, serverNow: Date.now(), blockWed: s.blockWed,
          giftsLeft: active.reduce((n, p) => n + left(p), 0),
          sack: active.map(p => ({ id: p.id, name: p.name, icon: p.icon, bonus: !!p.bonus, left: left(p) }))
        };
      },
      async join(name, email, matric, code) {
        await delay();
        const bad = checkJoin(name, email, matric);
        if (bad) return { ok: false, error: bad };
        const db = load(), phase = phaseOf(db.settings);
        const ek = emailKey(email), nk = nameKey(name), mk = matricKey(matric);
        const existing = db.players.find(p => p.emailKey === ek);
        if (existing) {
          if (existing.nameKey === nk && (!existing.matricKey || existing.matricKey === mk)) return { ok: true, returning: true, phase, player: playerOut(db, existing) };
          return { ok: false, error: 'email_used' };
        }
        if (phase !== 'open') return { ok: false, error: 'closed', phase };
        if (!codeOk(db, code)) return { ok: false, error: 'bad_code' };
        const w = wed(), block = db.settings.blockWed;
        const wedHits = w.players.filter(p => p.emailKey === ek || p.matricKey === mk);
        if (block === 'signed_in' && wedHits.length) return { ok: false, error: 'played_wed' };
        if (block === 'winners' && wedHits.some(p => w.claims.some(c => c.playerId === p.id))) return { ok: false, error: 'played_wed' };
        if (db.players.some(p => p.matricKey === mk)) return { ok: false, error: 'matric_used' };
        if (db.players.some(p => p.nameKey === nk)) return { ok: false, error: 'name_taken' };
        const p = { id: uid(), token: uid(), name: normName(name), nameKey: nk, email: String(email).trim(), emailKey: ek, matric: mk, matricKey: mk, roundsAllowed: 1, roundsUsed: 0, createdAt: Date.now() };
        db.players.push(p);
        store(db);
        return { ok: true, returning: false, phase, player: playerOut(db, p) };
      },
      async me(token) {
        await delay(120);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        return { ok: true, phase: phaseOf(db.settings), player: playerOut(db, p) };
      },
      async open(token) {
        await delay(400);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        const held = heldOf(db, p);
        if (held) return { ok: true, claim: claimOut(held), player: playerOut(db, p) };
        if (phaseOf(db.settings) !== 'open') return { ok: false, error: 'closed', player: playerOut(db, p) };
        if (p.roundsUsed >= p.roundsAllowed) return { ok: false, error: 'no_rounds', player: playerOut(db, p) };
        const prize = pick(db);
        if (!prize) return { ok: false, error: 'empty', player: playerOut(db, p) };
        prize.given = (prize.given | 0) + 1;
        const c = {
          id: uid(), code: newCode(db), playerId: p.id, prizeId: prize.id, prizeName: prize.name, prizeIcon: prize.icon,
          vendorIg: prize.vendorIg || '', bonus: !!prize.bonus, round: p.roundsUsed + 1, via: 'box', final: false,
          delivered: false, deliveredAt: null, createdAt: Date.now()
        };
        db.claims.push(c);
        store(db);
        return { ok: true, claim: claimOut(c), player: playerOut(db, p) };
      },
      async keep(token) {
        await delay(250);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        const c = heldOf(db, p);
        if (!c || c.final) return { ok: false, error: 'nothing_held', player: playerOut(db, p) };
        c.final = true;
        finish(db, p, c);
        store(db);
        return { ok: true, claim: claimOut(c), player: playerOut(db, p) };
      },
      async spin(token) {
        await delay(400);
        const db = load();
        const p = db.players.find(x => x.token === token);
        if (!p) return { ok: false, error: 'no_player' };
        const c = heldOf(db, p);
        if (!c || c.final) return { ok: false, error: 'nothing_held', player: playerOut(db, p) };
        if (phaseOf(db.settings) !== 'open') return { ok: false, error: 'closed', player: playerOut(db, p) };
        const old = db.prizes.find(x => x.id === c.prizeId);
        if (old) old.given = Math.max(0, (old.given | 0) - 1);
        const prize = pick(db) || old;
        prize.given = (prize.given | 0) + 1;
        Object.assign(c, { prizeId: prize.id, prizeName: prize.name, prizeIcon: prize.icon, vendorIg: prize.vendorIg || '', bonus: !!prize.bonus, via: 'wheel', final: true });
        finish(db, p, c);
        store(db);
        return { ok: true, claim: claimOut(c), player: playerOut(db, p) };
      }
    };

    api.admin = {
      session: wedAdmin.session, login: wedAdmin.login, logout: wedAdmin.logout,
      async load() {
        await delay(120);
        const db = load();
        const byId = Object.fromEntries(db.players.map(p => [p.id, p]));
        const s = db.settings;
        return {
          settings: { opensAt: s.opensAt, closesAt: s.closesAt, forceClosed: s.forceClosed, blockWed: s.blockWed, backupCode: s.backupCode, backupOn: s.backupOn },
          prizes: db.prizes.slice().sort((a, b) => a.sort - b.sort || a.createdAt - b.createdAt),
          tasks: [],
          players: db.players.length,
          claims: db.claims.slice().sort((a, b) => b.createdAt - a.createdAt).map(c => {
            const p = byId[c.playerId] || {};
            return {
              id: c.id, code: c.code, prize: c.prizeName, icon: c.prizeIcon, vendorIg: c.vendorIg, bonus: c.bonus, round: c.round,
              via: c.via, final: c.final, delivered: c.delivered, at: new Date(c.createdAt).toISOString(),
              name: p.name || '(removed)', email: p.email || '', matric: p.matric || ''
            };
          })
        };
      },
      async savePrize(p) {
        const db = load();
        let row = p.id && db.prizes.find(x => x.id === p.id);
        if (!row) {
          row = { id: uid(), given: 0, createdAt: Date.now(), sort: db.prizes.reduce((m, x) => Math.max(m, x.sort), 0) + 1 };
          db.prizes.push(row);
        }
        Object.assign(row, { name: p.name, icon: p.icon, qty: Math.max(0, p.qty | 0), vendorIg: p.vendorIg || '', bonus: !!p.bonus, active: !!p.active });
        store(db);
        return Object.assign({}, row);
      },
      async deletePrize(id) { const db = load(); db.prizes = db.prizes.filter(x => x.id !== id); store(db); },
      async saveSettings(s) {
        const db = load();
        ['opensAt', 'closesAt', 'forceClosed', 'blockWed', 'backupCode', 'backupOn'].forEach(k => { if (s[k] !== undefined) db.settings[k] = s[k]; });
        store(db);
      },
      async setDelivered(id, v) {
        const db = load();
        const c = db.claims.find(x => x.id === id);
        if (c) { c.delivered = !!v; c.deliveredAt = v ? Date.now() : null; store(db); }
      },
      async cancelClaim(id) {
        const db = load();
        const c = db.claims.find(x => x.id === id);
        if (!c) return;
        const prize = db.prizes.find(x => x.id === c.prizeId);
        if (prize) prize.given = Math.max(0, (prize.given | 0) - 1);
        const p = db.players.find(x => x.id === c.playerId);
        db.claims = db.claims.filter(x => x.id !== id);
        if (p && c.final) { // work their rounds out again from what they still have
          const kept = db.claims.filter(x => x.playerId === p.id && x.final);
          const used = kept.reduce((m, x) => Math.max(m, x.round), 0);
          const last = kept.find(x => x.round === used);
          p.roundsUsed = used;
          p.roundsAllowed = used === 0 ? 1 : (last && last.bonus ? used + 1 : used);
        }
        store(db);
      },
      wipeEmails: () => wedAdmin.wipeEmails(),
      async resetAll() {
        const db = load();
        db.players = []; db.claims = [];
        db.prizes.forEach(p => { p.given = 0; });
        store(db);
      },
      async venueCode() {
        await delay(80);
        const s = load().settings, n = slotNow();
        return { code: practiceCodeAt(s.codeSecret, n), changesAt: (n + 1) * 600000, serverNow: Date.now(), backupCode: s.backupCode, backupOn: s.backupOn };
      },
      async newSecret() { const db = load(); db.settings.codeSecret = randHex(); store(db); }
    };
    return api;
  }

  /* =========================================================
     LIVE MODE (Supabase)
     ========================================================= */
  function live() {
    const base = CFG.supabaseUrl.replace(/\/+$/, '');
    const anon = CFG.supabaseAnonKey;
    const SESSION_KEY = 'eli-hunt-admin-session';

    async function call(url, opts = {}, bearer = anon) {
      const headers = Object.assign({ apikey: anon, Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' }, opts.headers || {});
      const r = await fetch(url, Object.assign({}, opts, { headers }));
      const text = await r.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
      if (!r.ok) {
        const msg = (data && (data.message || data.msg || data.error_description || data.error)) || `Request failed (${r.status})`;
        const err = new Error(msg); err.status = r.status; throw err;
      }
      return data;
    }
    const rpc = (fn, args = {}, bearer) => call(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) }, bearer);

    const api = {
      mode: 'live',
      status: () => rpc('hunt_status'),
      join: (name, email, matric) => rpc('hunt_join', { p_name: name, p_email: email, p_matric: matric }),
      me: token => rpc('hunt_me', { p_token: token }),
      claim: token => rpc('hunt_claim', { p_token: token })
    };

    /* ----- Elf HQ: signs in with a Supabase email + password ----- */
    function getSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }
    function setSession(s) { if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); else sessionStorage.removeItem(SESSION_KEY); }
    function keep(data) {
      const s = {
        access: data.access_token, refresh: data.refresh_token,
        expires: Date.now() + (data.expires_in || 3600) * 1000,
        email: (data.user && data.user.email) || ''
      };
      setSession(s);
      return s;
    }
    async function token() {
      let s = getSession();
      if (!s) throw Object.assign(new Error('Please sign in again.'), { status: 401 });
      if (s.expires - Date.now() < 60000) {
        const data = await call(`${base}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) });
        s = keep(data);
      }
      return s.access;
    }
    async function rest(path, opts = {}) { return call(`${base}/rest/v1/${path}`, opts, await token()); }

    const prizeIn = r => ({ id: r.id, name: r.name, icon: r.icon, qty: r.qty, given: r.given, vendorIg: r.vendor_ig || '', bonus: r.bonus, active: r.active, sort: r.sort });
    const taskIn = r => ({ id: r.id, platform: r.platform, handle: r.handle || '', url: r.url, active: r.active, sort: r.sort });

    api.admin = {
      async session() {
        const s = getSession();
        if (!s) return null;
        try { await token(); return { email: getSession().email }; } catch (e) { setSession(null); return null; }
      },
      async login(email, password) {
        const data = await call(`${base}/auth/v1/token?grant_type=password`, { method: 'POST', body: JSON.stringify({ email, password }) });
        keep(data);
        const ok = await rpc('is_admin', {}, await token());
        if (ok !== true) { setSession(null); throw new Error('That account isn’t on the Elf HQ list yet. Ask the team lead to add your email.'); }
        return { email: getSession().email };
      },
      async logout() { setSession(null); },
      async load() {
        const [settings, prizes, tasks, claims, players] = await Promise.all([
          rest('hunt_settings?id=eq.1&select=*'),
          rest('prizes?select=*&order=sort.asc,created_at.asc'),
          rest('follow_tasks?select=*&order=sort.asc'),
          rest('claims?select=id,code,prize_name,prize_icon,vendor_ig,bonus,round,delivered,created_at,players(name,email,matric)&order=created_at.desc'),
          rest('players?select=id')
        ]);
        const s = settings[0] || {};
        return {
          settings: { opensAt: s.opens_at, closesAt: s.closes_at, forceClosed: !!s.force_closed },
          prizes: prizes.map(prizeIn),
          tasks: tasks.map(taskIn),
          players: players.length,
          claims: claims.map(c => ({
            id: c.id, code: c.code, prize: c.prize_name, icon: c.prize_icon, vendorIg: c.vendor_ig, bonus: c.bonus, round: c.round,
            delivered: c.delivered, at: c.created_at, name: (c.players && c.players.name) || '(removed)', email: (c.players && c.players.email) || '', matric: (c.players && c.players.matric) || ''
          }))
        };
      },
      async savePrize(p) {
        const row = { name: p.name, icon: p.icon, qty: Math.max(0, p.qty | 0), vendor_ig: p.vendorIg || '', bonus: !!p.bonus, active: !!p.active };
        const out = p.id
          ? await rest(`prizes?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) })
          : await rest('prizes', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(Object.assign({ sort: Date.now() % 1000000 }, row)) });
        return prizeIn(out[0]);
      },
      async deletePrize(id) { await rest(`prizes?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); },
      async saveTask(t) {
        const row = { platform: t.platform, handle: t.handle || '', url: t.url, active: !!t.active };
        const out = t.id
          ? await rest(`follow_tasks?id=eq.${encodeURIComponent(t.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) })
          : await rest('follow_tasks', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(Object.assign({ sort: Date.now() % 1000000 }, row)) });
        return taskIn(out[0]);
      },
      async deleteTask(id) { await rest(`follow_tasks?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); },
      async saveSettings(s) {
        await rest('hunt_settings?id=eq.1', { method: 'PATCH', body: JSON.stringify({ opens_at: s.opensAt, closes_at: s.closesAt, force_closed: !!s.forceClosed }) });
      },
      async setDelivered(id, v) {
        await rest(`claims?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ delivered: !!v, delivered_at: v ? new Date().toISOString() : null }) });
      },
      async cancelClaim(id) { await rpc('admin_cancel_claim', { p_id: id }, await token()); },
      async wipeEmails() { await rpc('admin_wipe_emails', {}, await token()); },
      async resetAll() { await rpc('admin_reset', {}, await token()); }
    };

    /* ----- THURSDAY · ELiMAS night (same project, elimas_* tables) ----- */
    const el = {
      mode: 'live',
      status: () => rpc('elimas_status'),
      join: (name, email, matric, code) => rpc('elimas_join', { p_name: name, p_email: email, p_matric: matric, p_code: code }),
      me: t => rpc('elimas_me', { p_token: t }),
      open: t => rpc('elimas_open', { p_token: t }),
      keep: t => rpc('elimas_keep', { p_token: t }),
      spin: t => rpc('elimas_spin', { p_token: t })
    };
    el.admin = {
      session: api.admin.session, login: api.admin.login, logout: api.admin.logout,
      async load() {
        const [settings, prizes, claims, players] = await Promise.all([
          rest('elimas_settings?id=eq.1&select=opens_at,closes_at,force_closed,block_wed,backup_code,backup_on'),
          rest('elimas_prizes?select=*&order=sort.asc,created_at.asc'),
          rest('elimas_claims?select=id,code,prize_name,prize_icon,vendor_ig,bonus,round,via,final,delivered,created_at,elimas_players(name,email,matric)&order=created_at.desc'),
          rest('elimas_players?select=id')
        ]);
        const s = settings[0] || {};
        return {
          settings: { opensAt: s.opens_at, closesAt: s.closes_at, forceClosed: !!s.force_closed, blockWed: s.block_wed, backupCode: s.backup_code || '', backupOn: !!s.backup_on },
          prizes: prizes.map(prizeIn),
          tasks: [],
          players: players.length,
          claims: claims.map(c => {
            const p = c.elimas_players || {};
            return {
              id: c.id, code: c.code, prize: c.prize_name, icon: c.prize_icon, vendorIg: c.vendor_ig, bonus: c.bonus, round: c.round,
              via: c.via, final: c.final, delivered: c.delivered, at: c.created_at, name: p.name || '(removed)', email: p.email || '', matric: p.matric || ''
            };
          })
        };
      },
      async savePrize(p) {
        const row = { name: p.name, icon: p.icon, qty: Math.max(0, p.qty | 0), vendor_ig: p.vendorIg || '', bonus: !!p.bonus, active: !!p.active };
        const out = p.id
          ? await rest(`elimas_prizes?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) })
          : await rest('elimas_prizes', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(Object.assign({ sort: Date.now() % 1000000 }, row)) });
        return prizeIn(out[0]);
      },
      async deletePrize(id) { await rest(`elimas_prizes?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); },
      async saveSettings(s) {
        const map = { opensAt: 'opens_at', closesAt: 'closes_at', forceClosed: 'force_closed', blockWed: 'block_wed', backupCode: 'backup_code', backupOn: 'backup_on' };
        const row = {};
        Object.keys(map).forEach(k => { if (s[k] !== undefined) row[map[k]] = s[k]; });
        await rest('elimas_settings?id=eq.1', { method: 'PATCH', body: JSON.stringify(row) });
      },
      async setDelivered(id, v) {
        await rest(`elimas_claims?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ delivered: !!v, delivered_at: v ? new Date().toISOString() : null }) });
      },
      async cancelClaim(id) { await rpc('elimas_admin_cancel_claim', { p_id: id }, await token()); },
      async wipeEmails() { await rpc('admin_wipe_emails', {}, await token()); },
      async resetAll() { await rpc('elimas_admin_reset', {}, await token()); },
      async venueCode() { return rpc('elimas_venue_code', {}, await token()); },
      async newSecret() { await rest('elimas_settings?id=eq.1', { method: 'PATCH', body: JSON.stringify({ code_secret: randHex() }) }); }
    };
    api.elimas = el;
    return api;
  }

  window.HuntDB = LIVE ? live() : practice();
  window.HuntDB.NEEDED = NEEDED;
  window.ElimasDB = window.HuntDB.elimas; // Thursday's ELiMAS night
})();
