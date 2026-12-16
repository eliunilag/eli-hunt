/* =========================================================
   Elf HQ · the admin page for excos
   Times, prizes, follow tasks, winners, clean-up.
   Talks to the database only through HuntDB.admin (js/db.js).
   ========================================================= */
(() => {
  'use strict';
  const H = window.Hunt, DB = window.HuntDB;
  const { $, $$, esc } = H;
  const PRACTICE = DB.mode === 'practice';
  const REFRESH_MS = PRACTICE ? 5000 : 20000;

  // two events, same page: Wednesday's online hunt and Thursday's ELiMAS night
  const ADMINS = { wed: DB.admin, thu: DB.elimas.admin };
  const EV_KEY = 'eli-hq-event';
  const THU_FROM = new Date('2026-12-16T20:00:00+01:00').getTime(); // after the Wednesday hunt, open on Thursday
  let ev = sessionStorage.getItem(EV_KEY) || (location.hash === '#thu' || Date.now() >= THU_FROM ? 'thu' : 'wed');
  if (!ADMINS[ev]) ev = 'wed';
  let A = ADMINS[ev];
  const THU = () => ev === 'thu';

  let data = null;           // last load()
  let timesDirty = false;    // don't overwrite the time boxes while someone is typing
  let openPicker = null;     // prize id whose sticker picker is open
  const pending = new Map(); // row id → save timer
  let refreshTimer = null;

  /* ---------- small helpers ---------- */
  const LAGOS_MS = 3600e3; // Lagos is UTC+1 all year, no daylight saving
  const toInput = iso => new Date(new Date(iso).getTime() + LAGOS_MS).toISOString().slice(0, 16);
  const fromInput = v => new Date(v + ':00+01:00').toISOString();
  const left = p => Math.max(0, (p.qty | 0) - (p.given | 0));
  const nice = err => (err && err.message) || 'Something went wrong. Check your connection and try again.';

  function flash(el, msg, ok) {
    el.textContent = msg || '';
    el.classList.toggle('ok', !!ok);
    clearTimeout(el._t);
    if (msg && ok) el._t = setTimeout(() => { el.textContent = ''; }, 4000);
  }
  function needsLogin(err) {
    if (err && (err.status === 401 || err.status === 403) && !PRACTICE) {
      clearInterval(refreshTimer);
      showLogin('Your sign-in ran out. Please sign in again.');
      return true;
    }
    return false;
  }
  // two taps to do anything scary
  // keeps the button's own markup (e.g. the Wednesday/Thursday label spans) to put back afterwards
  function disarm(btn) {
    if (!btn.classList.contains('confirm')) return;
    clearTimeout(btn._t);
    btn.classList.remove('confirm');
    btn.innerHTML = btn._label;
  }
  function confirmTap(btn, label, ms = 4000) {
    if (btn.classList.contains('confirm')) { disarm(btn); return true; }
    btn._label = btn.innerHTML;
    btn.classList.add('confirm');
    btn.textContent = label;
    btn._t = setTimeout(() => disarm(btn), ms);
    return false;
  }
  function phaseOf(s) {
    const now = Date.now();
    if (s.forceClosed) return 'closed';
    if (now < new Date(s.opensAt).getTime()) return 'before';
    if (now >= new Date(s.closesAt).getTime()) return 'closed';
    return 'open';
  }

  /* ---------- sign in / out ---------- */
  function showLogin(msg) {
    closeVenue();
    $('#dash').hidden = true;
    $('#loginCard').hidden = false;
    $('#logoutBtn').hidden = true;
    $('#who').hidden = true;
    $('#loginMsg').textContent = msg || '';
    $('#loginEmail').focus();
  }
  async function showDash(email) {
    $('#loginCard').hidden = true;
    $('#dash').hidden = false;
    $('#who').textContent = email || '';
    $('#who').hidden = !email;
    $('#logoutBtn').hidden = PRACTICE;
    await refresh(true);
    clearInterval(refreshTimer);
    refreshTimer = setInterval(() => { if (!document.hidden) refresh(false); }, REFRESH_MS);
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('#loginBtn');
    btn.disabled = true; btn.textContent = 'Signing in…';
    $('#loginMsg').textContent = '';
    try {
      const s = await A.login($('#loginEmail').value.trim(), $('#loginPass').value);
      $('#loginPass').value = '';
      await showDash(s.email);
    } catch (err) {
      $('#loginMsg').textContent = /invalid login/i.test(nice(err)) ? 'That email and password don’t match. Try again.' : nice(err);
    } finally {
      btn.disabled = false; btn.textContent = 'Sign in';
    }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    clearInterval(refreshTimer);
    await A.logout();
    showLogin('Signed out. See you at the North Pole.');
  });

  /* ---------- load + paint ---------- */
  async function refresh(full) {
    const want = ev;
    let got;
    try {
      got = await A.load();
    } catch (err) {
      if (!needsLogin(err)) $('#updated').textContent = 'Couldn’t refresh: ' + nice(err);
      return;
    }
    if (want !== ev) return; // they switched day while this was loading
    data = got;
    paintTop();
    paintTimes();
    const busy = el => el.contains(document.activeElement) || pending.size > 0;
    if (full || !busy($('#prizeRows'))) paintPrizes(); else paintMeters();
    if (!THU() && (full || !busy($('#taskRows')))) paintTasks();
    if (THU()) { paintThursday(); refreshCode(); }
    paintWinners();
    $('#updated').textContent = 'Updated ' + H.fmtWhen(new Date().toISOString(), { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  }

  function paintTop() {
    const s = data.settings, ph = phaseOf(s);
    const pill = $('#phasePill');
    pill.className = 'hq-phase ' + ph;
    $('#phaseText').textContent =
      ph === 'open' ? `Open now · closes ${H.fmtTime(s.closesAt)}` :
      ph === 'before' ? `Not open yet · opens ${H.fmtDayTime(s.opensAt)}` :
      s.forceClosed ? 'Closed by an exco' : `Closed · ended ${H.fmtDayTime(s.closesAt)}`;

    const active = data.prizes.filter(p => p.active);
    const giftsLeft = active.reduce((n, p) => n + left(p), 0);
    const delivered = data.claims.filter(c => c.delivered).length;
    const done = data.claims.filter(c => c.final !== false);
    const choosing = data.claims.length - done.length;
    const people = new Set(done.map(c => c.name)).size;
    const chips = [
      ['pink', `${data.players} signed in`],
      ['', `${people} won something`],
      ['gold', `${done.length} gifts given`],
      ['', `${giftsLeft} left in the sack`],
      ['pine', `${delivered} delivered`]
    ];
    if (THU() && choosing) chips.splice(3, 0, ['', `${choosing} still choosing`]);
    $('#stats').innerHTML = chips.map(([c, t]) => `<span class="hq-chip ${c}">${esc(t)}</span>`).join('');

    const f = $('#forceBtn');
    const what = THU() ? 'the gift table' : 'the hunt';
    if (!f.classList.contains('confirm')) {
      f.textContent = s.forceClosed ? `Reopen ${what}` : `Close ${what} now`;
      f.className = 'btn btn-small ' + (s.forceClosed ? 'btn-pine' : 'btn-danger');
    }
  }

  function paintTimes() {
    if (timesDirty) return;
    const o = $('#opensAt'), c = $('#closesAt');
    if (document.activeElement !== o) o.value = toInput(data.settings.opensAt);
    if (document.activeElement !== c) c.value = toInput(data.settings.closesAt);
  }

  /* ---------- hunt times ---------- */
  ['#opensAt', '#closesAt'].forEach(id => $(id).addEventListener('input', () => { timesDirty = true; }));
  $('#saveTimes').addEventListener('click', async () => {
    const msg = $('#timesMsg');
    const o = $('#opensAt').value, c = $('#closesAt').value;
    if (!o || !c) return flash(msg, 'Fill in both times.');
    const opensAt = fromInput(o), closesAt = fromInput(c);
    if (new Date(closesAt) <= new Date(opensAt)) return flash(msg, 'Closing time has to be after opening time.');
    try {
      await A.saveSettings({ opensAt, closesAt, forceClosed: data.settings.forceClosed });
      timesDirty = false;
      flash(msg, `Saved. Opens ${H.fmtDayTime(opensAt)}, closes ${H.fmtDayTime(closesAt)}.`, true);
      refresh(false);
    } catch (err) { if (!needsLogin(err)) flash(msg, nice(err)); }
  });
  $('#forceBtn').addEventListener('click', async e => {
    const btn = e.currentTarget, s = data.settings, msg = $('#timesMsg');
    if (!s.forceClosed && !confirmTap(btn, 'Tap again to close it')) return;
    try {
      await A.saveSettings({ opensAt: s.opensAt, closesAt: s.closesAt, forceClosed: !s.forceClosed });
      flash(msg, s.forceClosed ? 'Reopened. It follows the times above again.' : 'Closed. Nobody can play until you reopen it.', true);
      await refresh(false);
    } catch (err) { if (!needsLogin(err)) flash(msg, nice(err)); }
  });

  /* ---------- prizes ---------- */
  function chanceOf(p) {
    if (!p.active || !left(p)) return 0;
    const total = data.prizes.filter(x => x.active).reduce((n, x) => n + left(x), 0);
    return total ? Math.round(left(p) / total * 100) : 0;
  }
  function meterHTML(p) {
    const pct = p.qty ? Math.round(left(p) / p.qty * 100) : 0;
    const chance = chanceOf(p);
    return `<b>${left(p)} left</b> · ${p.given | 0} given · ${p.active ? (chance ? `${chance}% chance` : 'all gone') : 'off'}
      <div class="hq-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
  }
  function prizeRow(p) {
    const picks = H.ICONS.map(i => `<button type="button" class="hq-pick" data-icon="${i.id}" aria-pressed="${i.id === p.icon}">${H.iconSVG(i.id, '')}${esc(i.label)}</button>`).join('');
    return `
    <div class="hq-row${p.active ? '' : ' is-off'}" data-id="${esc(p.id)}">
      <div class="hq-line">
        <button type="button" class="hq-icon" data-act="pick" aria-label="Change the picture for ${esc(p.name)}" aria-expanded="${openPicker === p.id}">${H.iconSVG(p.icon, '')}</button>
        <input class="hq-name" data-f="name" value="${esc(p.name)}" maxlength="40" aria-label="Prize name">
        <button type="button" class="hq-bonus" data-act="bonus" aria-pressed="${!!p.bonus}" title="${ev === 'thu' ? 'A bonus prize gives another go, until they get a real gift' : 'A bonus prize gives the winner one more round'}">${p.bonus ? '★ Bonus round' : '☆ Bonus round'}</button>
      </div>
      <div class="hq-picker" ${openPicker === p.id ? '' : 'hidden'}>${picks}</div>
      <div class="hq-line">
        <div class="hq-qty">
          <span class="hq-label">Packed</span>
          <div class="hq-stepper">
            <button type="button" class="hq-step" data-act="minus" aria-label="One fewer">−</button>
            <input class="hq-packed" data-f="qty" type="number" min="${p.given | 0}" max="9999" inputmode="numeric" value="${p.qty | 0}" aria-label="How many packed">
            <button type="button" class="hq-step" data-act="plus" aria-label="One more">+</button>
          </div>
        </div>
        <div class="hq-stat hq-meter">${meterHTML(p)}</div>
      </div>
      <div class="hq-line">
        <label class="hq-ig" title="Optional: the vendor's Instagram, shown on the winner's card">
          <span class="ig-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#sym-insta"/></svg></span>
          <span class="ig-at">@</span>
          <input class="hq-handle" data-f="vendorIg" value="${esc(p.vendorIg)}" placeholder="vendor (optional)" aria-label="Vendor Instagram handle">
        </label>
        <button type="button" class="hq-toggle" data-act="active" aria-pressed="${!p.active}">${p.active ? 'In the sack' : 'Taken out'}</button>
        <span class="hq-saved" aria-live="polite"></span>
        <button type="button" class="hq-del" data-act="del" aria-label="Delete ${esc(p.name)}">✕</button>
      </div>
    </div>`;
  }
  function paintPrizes() {
    const rows = $('#prizeRows');
    rows.innerHTML = data.prizes.length ? data.prizes.map(prizeRow).join('') : '<p class="hq-empty">The sack is empty. Add a prize below.</p>';
  }
  function paintMeters() {
    data.prizes.forEach(p => {
      const row = $(`#prizeRows .hq-row[data-id="${CSS.escape(p.id)}"]`);
      if (row) { $('.hq-meter', row).innerHTML = meterHTML(p); $('.hq-packed', row).min = p.given | 0; }
    });
  }
  const prizeById = id => data.prizes.find(p => p.id === id);
  function readPrize(row) {
    const p = prizeById(row.dataset.id);
    return {
      id: p.id,
      name: $('.hq-name', row).value.trim().replace(/\s+/g, ' ') || 'Mystery gift',
      icon: p.icon,
      qty: Math.max(0, parseInt($('.hq-packed', row).value, 10) || 0),
      vendorIg: H.cleanHandle($('.hq-handle', row).value),
      bonus: $('.hq-bonus', row).getAttribute('aria-pressed') === 'true',
      active: $('.hq-toggle', row).getAttribute('aria-pressed') !== 'true'
    };
  }
  function savedNote(row, text, err) {
    const s = $('.hq-saved', row);
    if (!s) return;
    s.textContent = text;
    s.classList.toggle('err', !!err);
    s.classList.add('show');
    clearTimeout(s._t);
    if (!err) s._t = setTimeout(() => s.classList.remove('show'), 1800);
  }
  function queueSave(row, fn, ms = 600) {
    const id = row.dataset.id;
    clearTimeout(pending.get(id));
    row.classList.add('is-saving');
    pending.set(id, setTimeout(async () => {
      pending.delete(id);
      try {
        await fn();
        savedNote(row, 'Saved ✓');
      } catch (err) {
        if (!needsLogin(err)) savedNote(row, 'Not saved: ' + nice(err), true);
      } finally {
        row.classList.remove('is-saving');
      }
    }, ms));
  }
  async function savePrizeRow(row) {
    const p = readPrize(row), old = prizeById(p.id);
    if (p.qty < (old.given | 0)) {
      p.qty = old.given | 0;
      $('.hq-packed', row).value = p.qty;
      $('#prizeMsg').textContent = `${old.given} ${p.name} already went out, so it can’t go lower than ${old.given}.`;
    }
    const saved = await A.savePrize(p);
    Object.assign(old, p, { given: saved.given != null ? saved.given : old.given });
    $('.hq-meter', row).innerHTML = meterHTML(old);
    // chances of the other prizes shift too
    paintMeters();
    paintTop();
  }

  $('#prizeRows').addEventListener('input', e => {
    const row = e.target.closest('.hq-row');
    if (!row) return;
    if (e.target.matches('.hq-name')) {
      const p = prizeById(row.dataset.id);
      // new prizes start as a mystery box; guess a picture from the name
      if (p.icon === 'box' && !p._iconChosen) {
        const g = H.guessIcon(e.target.value);
        if (g !== p.icon) { p.icon = g; $('.hq-icon', row).innerHTML = H.iconSVG(g, ''); }
      }
    }
    queueSave(row, () => savePrizeRow(row));
  });
  $('#prizeRows').addEventListener('click', async e => {
    const btn = e.target.closest('button');
    const row = e.target.closest('.hq-row');
    if (!btn || !row) return;
    const p = prizeById(row.dataset.id);
    if (btn.matches('.hq-pick')) {
      p.icon = btn.dataset.icon; p._iconChosen = true;
      $('.hq-icon', row).innerHTML = H.iconSVG(p.icon, '');
      $$('.hq-pick', row).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      $('.hq-picker', row).hidden = true; openPicker = null;
      $('.hq-icon', row).setAttribute('aria-expanded', 'false');
      queueSave(row, () => savePrizeRow(row), 0);
      return;
    }
    switch (btn.dataset.act) {
      case 'pick': {
        const pk = $('.hq-picker', row);
        pk.hidden = !pk.hidden;
        openPicker = pk.hidden ? null : p.id;
        btn.setAttribute('aria-expanded', String(!pk.hidden));
        break;
      }
      case 'bonus': {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(on));
        btn.textContent = on ? '★ Bonus round' : '☆ Bonus round';
        queueSave(row, () => savePrizeRow(row), 0);
        break;
      }
      case 'minus': case 'plus': {
        const inp = $('.hq-packed', row);
        const v = (parseInt(inp.value, 10) || 0) + (btn.dataset.act === 'plus' ? 1 : -1);
        inp.value = Math.max(p.given | 0, Math.min(9999, v));
        queueSave(row, () => savePrizeRow(row), 450);
        break;
      }
      case 'active': {
        const off = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(off));
        btn.textContent = off ? 'Taken out' : 'In the sack';
        row.classList.toggle('is-off', off);
        queueSave(row, () => savePrizeRow(row), 0);
        break;
      }
      case 'del': {
        if (!confirmTap(btn, p.given ? 'Delete? Claims stay' : 'Delete?')) return;
        try {
          await A.deletePrize(p.id);
          flash($('#prizeMsg'), `${p.name} deleted.`, true);
          await refresh(true);
        } catch (err) { if (!needsLogin(err)) flash($('#prizeMsg'), nice(err)); }
        break;
      }
    }
  });
  $('#addPrize').addEventListener('click', async () => {
    try {
      const p = await A.savePrize({ name: 'New prize', icon: 'box', qty: 1, vendorIg: '', bonus: false, active: true });
      await refresh(true);
      const row = $(`#prizeRows .hq-row[data-id="${CSS.escape(p.id)}"]`);
      if (row) { const n = $('.hq-name', row); n.focus(); n.select(); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    } catch (err) { if (!needsLogin(err)) flash($('#prizeMsg'), nice(err)); }
  });

  /* ---------- follow tasks ---------- */
  const PLATFORMS = ['instagram', 'x', 'tiktok', 'linkedin', 'other'];
  const AUTO = ['instagram', 'x', 'tiktok']; // URL can be built from the handle
  function taskRow(t) {
    const soc = H.socialOf(t.platform);
    const opts = PLATFORMS.map(p => `<option value="${p}" ${p === t.platform ? 'selected' : ''}>${p === 'other' ? 'Other link' : H.SOCIAL[p].label}</option>`).join('');
    const url = H.safeURL(t.url);
    return `
    <div class="hq-row${t.active ? '' : ' is-off'}" data-id="${esc(t.id)}">
      <div class="hq-line">
        <span class="hq-plat ${esc(t.platform)}" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#${soc.icon}"/></svg></span>
        <select class="hq-select" data-f="platform" aria-label="Platform">${opts}</select>
        <input class="hq-input hq-hand" data-f="handle" value="${esc(t.handle)}" placeholder="${AUTO.includes(t.platform) ? 'handle, e.g. eliunilag' : 'name to show, e.g. Blorgescents'}" aria-label="Handle or name">
        <input class="hq-input hq-url" data-f="url" value="${esc(t.url)}" placeholder="https://…" aria-label="Link">
      </div>
      <div class="hq-line">
        <a class="hq-test" ${url ? `href="${esc(url)}"` : ''} target="_blank" rel="noopener">${url ? 'Test the link ↗' : 'Needs a proper https:// link'}</a>
        <span class="hq-stat" style="flex:1"></span>
        <button type="button" class="hq-toggle" data-act="active" aria-pressed="${!t.active}">${t.active ? 'On' : 'Off'}</button>
        <span class="hq-saved" aria-live="polite"></span>
        <button type="button" class="hq-del" data-act="del" aria-label="Delete this follow">✕</button>
      </div>
    </div>`;
  }
  function paintTasks() {
    $('#taskRows').innerHTML = data.tasks.length ? data.tasks.map(taskRow).join('') : '<p class="hq-empty">No follows yet. Ornaments will be kept straight away.</p>';
  }
  const taskById = id => data.tasks.find(t => t.id === id);
  function readTask(row) {
    const platform = $('.hq-select', row).value;
    const raw = $('.hq-hand', row).value.trim();
    return {
      id: row.dataset.id,
      platform,
      handle: AUTO.includes(platform) ? H.cleanHandle(raw) : raw.slice(0, 60),
      url: $('.hq-url', row).value.trim(),
      active: $('.hq-toggle', row).getAttribute('aria-pressed') !== 'true'
    };
  }
  function paintTaskBits(row, t) {
    const soc = H.socialOf(t.platform);
    const plat = $('.hq-plat', row);
    plat.className = 'hq-plat ' + t.platform;
    $('use', plat).setAttribute('href', '#' + soc.icon);
    const url = H.safeURL(t.url), a = $('.hq-test', row);
    if (url) a.href = url; else a.removeAttribute('href');
    a.textContent = url ? 'Test the link ↗' : 'Needs a proper https:// link';
    $('.hq-hand', row).placeholder = AUTO.includes(t.platform) ? 'handle, e.g. eliunilag' : 'name to show, e.g. Blorgescents';
  }
  async function saveTaskRow(row) {
    const t = readTask(row);
    if (!H.safeURL(t.url)) throw new Error('the link needs to start with https://');
    const saved = await A.saveTask(t);
    Object.assign(taskById(t.id), saved);
  }
  $('#taskRows').addEventListener('input', e => {
    const row = e.target.closest('.hq-row');
    if (!row) return;
    const t = readTask(row), urlBox = $('.hq-url', row);
    if (e.target.matches('.hq-url')) urlBox.dataset.manual = '1';
    // fill the link in from the handle, unless someone typed their own
    if ((e.target.matches('.hq-hand') || e.target.matches('.hq-select')) && AUTO.includes(t.platform) && !urlBox.dataset.manual && t.handle) {
      urlBox.value = H.SOCIAL[t.platform].url(t.handle);
      t.url = urlBox.value;
    }
    paintTaskBits(row, t);
    queueSave(row, () => saveTaskRow(row), e.target.matches('.hq-select') ? 0 : 700);
  });
  $('#taskRows').addEventListener('change', e => {
    if (e.target.matches('.hq-select')) e.target.dispatchEvent(new Event('input', { bubbles: true }));
  });
  $('#taskRows').addEventListener('click', async e => {
    const btn = e.target.closest('button');
    const row = e.target.closest('.hq-row');
    if (!btn || !row) return;
    if (btn.dataset.act === 'active') {
      const off = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(off));
      btn.textContent = off ? 'Off' : 'On';
      row.classList.toggle('is-off', off);
      queueSave(row, () => saveTaskRow(row), 0);
    } else if (btn.dataset.act === 'del') {
      if (!confirmTap(btn, 'Delete?')) return;
      try {
        await A.deleteTask(row.dataset.id);
        flash($('#taskMsg'), 'Follow deleted.', true);
        await refresh(true);
      } catch (err) { if (!needsLogin(err)) flash($('#taskMsg'), nice(err)); }
    }
  });
  $('#addTask').addEventListener('click', async () => {
    try {
      const t = await A.saveTask({ platform: 'instagram', handle: '', url: 'https://www.instagram.com/', active: false });
      await refresh(true);
      const row = $(`#taskRows .hq-row[data-id="${CSS.escape(t.id)}"]`);
      if (row) { $('.hq-hand', row).focus(); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      flash($('#taskMsg'), 'Added as Off. Fill in the handle, test the link, then switch it On.', true);
    } catch (err) { if (!needsLogin(err)) flash($('#taskMsg'), nice(err)); }
  });

  /* ---------- winners ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[\s-]/g, '');
  function shownClaims() {
    const q = norm($('#search').value);
    const pendingOnly = $('#onlyPending').checked;
    return data.claims.filter(c =>
      (!pendingOnly || !c.delivered) &&
      (!q || norm(c.code).includes(q) || norm(c.name).includes(q) || norm(c.prize).includes(q) || norm(c.matric).includes(q)));
  }
  function paintWinners() {
    const list = $('#winners');
    const rows = shownClaims();
    if (!data.claims.length) { list.innerHTML = '<li class="hq-empty">No winners yet. They’ll pop up here as soon as someone unwraps a gift.</li>'; return; }
    if (!rows.length) { list.innerHTML = '<li class="hq-empty">Nothing matches that search.</li>'; return; }
    list.innerHTML = rows.map(c => `
      <li class="${c.delivered ? 'done' : ''}" data-id="${esc(c.id)}">
        <span class="log-icon">${H.iconSVG(c.icon, '')}</span>
        <span class="w-main">
          <b>${esc(c.name)}${c.final === false ? '<span class="w-tag w-wait">still choosing</span>' : ''}${c.via === 'wheel' ? '<span class="w-tag w-wheel">spun the wheel</span>' : ''}${c.bonus ? '<span class="w-tag">bonus</span>' : ''}${c.round > 1 ? `<span class="w-tag">round ${c.round | 0}</span>` : ''}</b>
          <small>${esc(c.prize)}${c.vendorIg ? ` · @${esc(c.vendorIg)}` : ''} · ${esc(H.fmtDayTime(c.at))}</small>
          ${c.matric || c.email ? `<small>${c.matric ? `Matric <b class="w-matric">${esc(c.matric)}</b>` : ''}${c.matric && c.email ? ' · ' : ''}${esc(c.email)}</small>` : ''}
        </span>
        <span class="w-code">${esc(c.code)}</span>
        <label class="hq-check"><input type="checkbox" data-act="delivered" ${c.delivered ? 'checked' : ''} ${c.final === false && !c.delivered ? 'disabled title="Still choosing: wait until they keep it or spin"' : ''}> Delivered</label>
        <button type="button" class="log-undo w-del" data-act="undo">Undo</button>
      </li>`).join('');
  }
  $('#search').addEventListener('input', () => data && paintWinners());
  $('#onlyPending').addEventListener('change', () => data && paintWinners());
  $('#winners').addEventListener('change', async e => {
    if (!e.target.matches('[data-act="delivered"]')) return;
    const li = e.target.closest('li'), c = data.claims.find(x => x.id === li.dataset.id);
    const v = e.target.checked;
    li.classList.toggle('done', v);
    try {
      await A.setDelivered(c.id, v);
      c.delivered = v;
      paintTop();
    } catch (err) {
      e.target.checked = !v; li.classList.toggle('done', !v);
      if (!needsLogin(err)) alert('Couldn’t save that: ' + nice(err));
    }
  });
  $('#winners').addEventListener('click', async e => {
    const btn = e.target.closest('[data-act="undo"]');
    if (!btn) return;
    if (!confirmTap(btn, 'Cancel this claim?')) return;
    const li = btn.closest('li');
    try {
      await A.cancelClaim(li.dataset.id);
      await refresh(true);
    } catch (err) { if (!needsLogin(err)) alert('Couldn’t undo that: ' + nice(err)); }
  });

  // Excel-friendly CSV; cells starting with = + - @ are quoted so they can't run as formulas
  function csvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  $('#csvBtn').addEventListener('click', () => {
    if (!data) return;
    const head = ['Code', 'Name', 'Matric', 'Email', 'Prize', 'Vendor', 'Round', 'Bonus', 'Delivered', 'Won at (Lagos)'];
    if (THU()) head.push('How', 'Status');
    const lines = data.claims.slice().reverse().map(c => {
      const row = [
        c.code, c.name, c.matric, c.email, c.prize, c.vendorIg ? '@' + c.vendorIg : '', c.round, c.bonus ? 'yes' : '', c.delivered ? 'yes' : '',
        H.fmtWhen(c.at, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      ];
      if (THU()) row.push(c.via === 'wheel' ? 'wheel' : 'box', c.final === false ? 'still choosing' : 'final');
      return row.map(csvCell).join(',');
    });
    const blob = new Blob(['﻿' + [head.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `elimas-${THU() ? 'thursday' : 'wednesday'}-winners-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* ---------- after the hunt ---------- */
  $('#wipeBtn').addEventListener('click', async e => {
    if (!confirmTap(e.currentTarget, 'Both days! Tap again to delete them')) return;
    try {
      await A.wipeEmails();
      flash($('#dangerMsg'), 'All emails and matric numbers deleted, for Wednesday and Thursday. Names and claim codes are kept.', true);
      await refresh(true);
    } catch (err) { if (!needsLogin(err)) flash($('#dangerMsg'), nice(err)); }
  });
  $('#resetBtn').addEventListener('click', async e => {
    const day = THU() ? 'Thursday' : 'Wednesday';
    if (!confirmTap(e.currentTarget, `Really? Every ${day} player and claim goes. Tap again`)) return;
    try {
      await A.resetAll();
      flash($('#dangerMsg'), `${day} reset. No players, no claims, and ${day}’s sack is full again.`, true);
      await refresh(true);
    } catch (err) { if (!needsLogin(err)) flash($('#dangerMsg'), nice(err)); }
  });
  $('#refreshBtn').addEventListener('click', () => refresh(true));

  /* =========================================================
     Thursday: venue code, backup code, Wednesday rule
     ========================================================= */
  const T = ADMINS.thu;
  let venue = { code: '', changesAt: 0, skew: 0, backupCode: '', backupOn: false };
  let fetchingCode = false, lastCodeFetch = 0;
  const codeOf = v => String(v || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12);
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const codeLeft = () => venue.changesAt - (Date.now() + venue.skew);

  async function refreshCode() {
    if (fetchingCode) return;
    fetchingCode = true;
    lastCodeFetch = Date.now();
    try {
      const v = await T.venueCode();
      venue = { code: v.code || '', changesAt: Number(v.changesAt), skew: Number(v.serverNow) - Date.now(), backupCode: v.backupCode || '', backupOn: !!v.backupOn };
      paintCode();
    } catch (err) {
      if (!needsLogin(err)) $('#codeNext').textContent = 'Couldn’t get the code: ' + nice(err);
    } finally { fetchingCode = false; }
  }
  function paintCode() {
    $('#codeNow').textContent = venue.code || '·····';
    $('#codeNext').textContent = venue.code ? `Changes in ${mmss(codeLeft())}` : '';
    if (venueOpen) paintVenue();
  }
  // every second: countdown, and fetch the new code right after it changes
  setInterval(() => {
    if (!THU() || !venue.code) return;
    const ms = codeLeft();
    $('#codeNext').textContent = `Changes in ${mmss(ms)}`;
    if (venueOpen) $('#venueCount').textContent = `New code in ${mmss(ms)}`;
    if (ms <= -800 && Date.now() - lastCodeFetch > 4000) refreshCode();
  }, 1000);

  let backupDirty = false;
  function paintThursday() {
    const s = data.settings;
    const box = $('#backupCode');
    if (!backupDirty && document.activeElement !== box) box.value = s.backupCode || '';
    paintBackupToggle(!!s.backupOn);
    const sel = $('#blockWed');
    if (document.activeElement !== sel) sel.value = s.blockWed || 'signed_in';
  }
  function paintBackupToggle(on) {
    const t = $('#backupToggle');
    t.setAttribute('aria-pressed', String(!on));
    t.textContent = on ? 'On' : 'Off';
    t.closest('.hq-backup').classList.toggle('is-on', on);
  }
  $('#backupCode').addEventListener('input', e => {
    e.target.value = codeOf(e.target.value);
    backupDirty = true;
  });
  async function saveBackup(on) {
    const msg = $('#venueMsg'), code = codeOf($('#backupCode').value);
    if (on && code.length < 4) { flash(msg, 'Type a backup code of at least 4 letters or numbers first.'); return; }
    try {
      await T.saveSettings({ backupCode: code, backupOn: on });
      data.settings.backupCode = code; data.settings.backupOn = on;
      backupDirty = false;
      paintBackupToggle(on);
      flash(msg, on ? `Backup code ${code} is ON. Anyone with it can sign in, so switch it off when the laptop is back.` : (code ? 'Saved. The backup code is off.' : 'Saved.'), true);
      refreshCode();
    } catch (err) { if (!needsLogin(err)) flash(msg, nice(err)); }
  }
  $('#backupToggle').addEventListener('click', () => saveBackup(!data.settings.backupOn));
  $('#saveBackup').addEventListener('click', () => saveBackup(!!data.settings.backupOn));
  $('#blockWed').addEventListener('change', async e => {
    const v = e.target.value, msg = $('#venueMsg');
    try {
      await T.saveSettings({ blockWed: v });
      data.settings.blockWed = v;
      flash(msg, {
        signed_in: 'Saved. Anyone who signed in on Wednesday is turned away tonight.',
        winners: 'Saved. Only Wednesday’s winners are turned away tonight.',
        none: 'Saved. Everyone can play tonight, Wednesday players too.'
      }[v], true);
    } catch (err) { if (!needsLogin(err)) flash(msg, nice(err)); }
  });
  $('#newCodes').addEventListener('click', async e => {
    if (!confirmTap(e.currentTarget, 'The current code stops working. Tap again')) return;
    try {
      await T.newSecret();
      await refreshCode();
      flash($('#venueMsg'), `New code: ${venue.code}. The venue screen updates by itself.`, true);
    } catch (err) { if (!needsLogin(err)) flash($('#venueMsg'), nice(err)); }
  });

  /* ---------- the venue screen ---------- */
  let venueOpen = false, wakeLock = null, shownQR = '';
  function playURL(code) {
    const u = new URL(location.pathname.endsWith('.html') ? 'elimas.html' : 'elimas', location.href);
    u.search = '?c=' + encodeURIComponent(code);
    u.hash = '';
    return u;
  }
  function qrSVG(text) {
    const q = window.qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount(), pad = 4, size = n + pad * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + pad},${r + pad}h1v1h-1z`;
    return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#242423"/></svg>`;
  }
  function paintVenue() {
    if (!venue.code) return;
    const u = playURL(venue.code);
    if (shownQR !== u.href) {
      $('#venueQR').innerHTML = qrSVG(u.href);
      shownQR = u.href;
      const codeEl = $('#venueCode');
      codeEl.textContent = venue.code;
      codeEl.classList.remove('fresh'); void codeEl.offsetWidth; codeEl.classList.add('fresh');
    }
    $('#venueURL').textContent = u.host + u.pathname;
    const b = $('#venueBackup');
    b.hidden = !(venue.backupOn && venue.backupCode);
    b.innerHTML = b.hidden ? '' : `Backup code: <b>${esc(venue.backupCode)}</b>`;
    $('#venueCount').textContent = `New code in ${mmss(codeLeft())}`;
  }
  async function keepAwake() {
    if (wakeLock || !('wakeLock' in navigator)) return paintAwake();
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; paintAwake(); });
    } catch (e) { wakeLock = null; }
    paintAwake();
  }
  function paintAwake() {
    $('#venueAwake').textContent = wakeLock ? 'Screen kept awake' : 'Set the laptop to never sleep';
  }
  async function openVenue() {
    venueOpen = true;
    $('#venue').hidden = false;
    document.body.classList.add('venue-on');
    try { if (document.documentElement.requestFullscreen && !document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch (e) { /* split screen is fine */ }
    keepAwake();
    await refreshCode();
    paintVenue();
  }
  function closeVenue() {
    if (!venueOpen) return;
    venueOpen = false;
    $('#venue').hidden = true;
    document.body.classList.remove('venue-on');
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }
  $('#venueBtn').addEventListener('click', openVenue);
  $('#venueClose').addEventListener('click', closeVenue);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && venueOpen && !document.fullscreenElement) closeVenue(); });
  document.addEventListener('visibilitychange', () => {
    if (venueOpen && !document.hidden) { keepAwake(); refreshCode(); refresh(false); }
  });

  /* ---------- switching day ---------- */
  function paintEvent() {
    document.body.classList.toggle('ev-thu', THU());
    $$('.hq-ev').forEach(b => b.setAttribute('aria-selected', String(b.dataset.go === ev)));
    document.title = `Elf HQ · ${THU() ? 'Thursday ELiMAS night' : 'Wednesday online hunt'}`;
  }
  $('.hq-event').addEventListener('click', e => {
    const b = e.target.closest('.hq-ev');
    if (!b || b.dataset.go === ev) return;
    if (pending.size) { flash($('#prizeMsg'), 'Still saving. Switch again in a second.'); return; }
    $$('.confirm').forEach(disarm); // a "tap again" from the other day must not carry over
    ev = b.dataset.go;
    A = ADMINS[ev];
    sessionStorage.setItem(EV_KEY, ev);
    data = null; timesDirty = false; openPicker = null; backupDirty = false;
    $('#prizeRows').innerHTML = '';
    $('#winners').innerHTML = '';
    $('#stats').innerHTML = '';
    $('#search').value = '';
    ['#timesMsg', '#prizeMsg', '#taskMsg', '#dangerMsg', '#venueMsg'].forEach(id => flash($(id), ''));
    paintEvent();
    refresh(true);
  });

  /* ---------- go ---------- */
  async function boot() {
    H.buildLights($('#lights'));
    window.addEventListener('resize', () => H.buildLights($('#lights')));
    $('#practiceBanner').hidden = !PRACTICE;
    paintEvent();
    const s = await A.session();
    if (s) await showDash(PRACTICE ? '' : s.email);
    else showLogin();
  }
  boot();
})();
