/* =========================================================
   ELiMAS Scavenger Hunt · the game
   door → sign in → find 3 ornaments (follow to keep each one)
   → Santa's sack → your card (save / share) → bonus round?
   ========================================================= */
(() => {
  'use strict';
  const H = window.Hunt;
  const { $, $$, wait, esc, pickOne, Sound } = H;
  const DB = window.HuntDB;
  const V = window.Village;
  const NEEDED = DB.NEEDED || 3;

  const TOKEN_KEY = 'eli-hunt-token';
  const PROGRESS_KEY = 'eli-hunt-progress';
  // Soft "one player per phone": once someone on this phone has unwrapped a gift,
  // the phone only lets that same person back in. Kept on the phone only.
  const LOCK_KEY = 'eli-hunt-played';
  const EMAIL_KEY = 'eli-hunt-email';
  const MATRIC_RE = /^\d{9}$/; // UNILAG matric numbers, e.g. 190404012
  const normMatric = v => String(v || '').replace(/\D/g, '');
  const POLL_MS = DB.mode === 'live' ? 15000 : 5000;

  /* ---------- copy ---------- */
  const SANTA_KNOCK = ['Ho ho ho! Come in, it’s freezing!', 'Mind the snow on your shoes, love!', 'The kettle’s on, darling.'];
  const DECOY_LINES = [
    'Empty! The Pink Tabler elves got here first.',
    'Just a plain old bauble. Keep looking!',
    'Nope! That one’s a decoy.',
    'Ooh, so close! Not an ELi ornament though.',
    'The elves are giggling somewhere…',
    'Shiny, but not the one!',
    'Wrong one, love. Try somewhere else!'
  ];
  const FOUND_TITLES = ['You found one!', 'Ooh, another one!', 'That’s the last one!'];
  const KEEP_GOING = ['Brilliant! Keep looking.', 'Two down! One more to go.', ''];

  /* ---------- state ---------- */
  let status = null;       // latest hunt_status
  let skew = 0;            // server time - our time
  let player = null;       // { token, name, roundsAllowed, roundsUsed, claims[] }
  let progress = null;     // this round's hiding spots and finds
  let current = 'welcome';
  let cardIndex = 0;
  let offline = false;

  const now = () => Date.now() + skew;
  const token = () => localStorage.getItem(TOKEN_KEY) || '';
  const roundsLeft = () => (player ? Math.max(0, player.roundsAllowed - player.roundsUsed) : 0);
  const phase = () => {
    if (!status) return 'unknown';
    // keep the phase honest between polls
    const t = now();
    if (status.phase === 'closed') return 'closed';
    if (t < new Date(status.opensAt).getTime()) return 'before';
    if (t >= new Date(status.closesAt).getTime()) return 'closed';
    return 'open';
  };

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)); } catch (e) { return null; }
  }
  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }
  function clearProgress() { progress = null; localStorage.removeItem(PROGRESS_KEY); }

  function getLock() { try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch (e) { return null; } }
  function setLock() {
    if (!player) return;
    try { localStorage.setItem(LOCK_KEY, JSON.stringify({ name: player.name, email: localStorage.getItem(EMAIL_KEY) || '' })); } catch (e) { /* ignore */ }
  }
  // the player was removed on the server (e.g. Elf HQ reset): free the phone again
  function forgetPlayer() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LOCK_KEY);
    localStorage.removeItem(EMAIL_KEY);
    clearProgress();
    player = null;
  }

  /* ---------- screens ---------- */
  const SCREENS = ['welcome', 'name', 'hunt', 'sack', 'card', 'info'];
  function show(id) {
    current = id;
    SCREENS.forEach(s => $('#screen-' + s).classList.toggle('active', s === id));
    document.body.classList.toggle('hunting', id === 'hunt');
    window.scrollTo({ top: 0, behavior: 'auto' });
    doorSnow.toggle(id === 'welcome');
    villageSnow.toggle(id === 'hunt');
    if (id === 'hunt') requestAnimationFrame(sizeVillage);
    if (id === 'welcome') renderWelcome();
    tickerTick(true);
  }

  /* ---------- snow ---------- */
  function makeSnow(canvas, count = 120) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, raf = 0, running = false;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(), r: .8 + Math.random() * 2.6,
      v: .25 + Math.random() * .7, p: Math.random() * 6.28
    }));
    function size() {
      const r = canvas.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, Math.round(w * d));
      canvas.height = Math.max(1, Math.round(h * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    function draw(move) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        if (move) {
          f.y += (f.v * (.6 + f.r * .35)) / Math.max(h, 1);
          f.p += .015;
          if (f.y > 1.03) { f.y = -.03; f.x = Math.random(); }
        }
        ctx.globalAlpha = .55 + f.r * .15;
        ctx.beginPath();
        ctx.arc(f.x * w + Math.sin(f.p) * 7, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    function loop() { draw(true); raf = requestAnimationFrame(loop); }
    return {
      resize() { if (running) { size(); draw(false); } },
      toggle(on) {
        if (on && !running) {
          running = true; size();
          if (H.reduceMotion) draw(false); else loop();
        } else if (!on && running) {
          running = false; cancelAnimationFrame(raf);
        }
      }
    };
  }
  const doorSnow = makeSnow($('#snowfall'));
  const villageSnow = makeSnow($('#villageSnow'), 90);

  /* =========================================================
     Status: polling, header count, welcome pill
     ========================================================= */
  async function refreshStatus() {
    try {
      const s = await DB.status();
      status = s;
      skew = s.serverNow ? s.serverNow - Date.now() : 0;
      offline = false;
    } catch (e) {
      offline = true;
    }
    paintCount();
    if (current === 'welcome') renderWelcome();
    return status;
  }
  function paintCount() {
    const el = $('#sackCount');
    if (!status) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = status.giftsLeft > 0 ? `${H.plural(status.giftsLeft, 'gift', 'gifts')} left in the sack` : 'The sack is empty!';
  }

  function renderWelcome() {
    const pill = $('#huntStatus'), text = $('#statusText'), btn = $('#enterBtn'), hint = $('#welcomeHint');
    const p = phase();
    pill.className = 'hunt-status is-' + (offline && !status ? 'offline' : p);
    const hasCard = player && player.claims && player.claims.length;
    const canPlay = player && roundsLeft() > 0;
    $('#notYou').hidden = !player;
    if (player) $('#meName').textContent = player.name;
    // once this phone has won something, it stays with that player
    $('#notYouBtn').hidden = !!getLock();
    btn.disabled = false;
    hint.hidden = false;

    if (!status) {
      text.textContent = offline ? 'Can’t reach the gingerbread house. Check your internet.' : 'Checking the gingerbread house…';
      btn.textContent = 'Come on in →';
      return;
    }
    if (p === 'before') {
      text.innerHTML = `Online hunt opens <b>${esc(H.fmtDayTime(status.opensAt))}</b> · in <span id="countdown">${H.fmtCountdown(new Date(status.opensAt).getTime() - now())}</span>`;
      btn.textContent = hasCard ? 'See my card →' : `Doors open at ${H.fmtTime(status.opensAt)}`;
      btn.disabled = !hasCard;
      hint.textContent = 'Santa Augies is still hiding her ornaments. Pop back when the doors open!';
    } else if (p === 'open') {
      const left = status.giftsLeft;
      text.innerHTML = left > 0
        ? `Open now until <b>${esc(H.fmtTime(status.closesAt))}</b> · ${H.plural(left, 'gift', 'gifts')} left`
        : 'Open now, but the sack is empty!';
      if (canPlay) btn.textContent = player.claims.length ? 'Start my bonus round →' : 'Continue my hunt →';
      else if (hasCard) btn.textContent = 'See my card →';
      else btn.textContent = 'Come on in →';
      if (!left && !hasCard) btn.disabled = true;
      hint.textContent = '…or just knock on the green door.';
    } else {
      text.innerHTML = 'The online hunt has closed. See you on Thursday!';
      btn.textContent = hasCard ? 'See my card →' : 'See you on Thursday!';
      btn.disabled = !hasCard;
      hint.textContent = 'Missed it? There’s a physical treasure hunt at ELiMAS on Thursday.';
    }
  }
  // live countdown on the welcome pill
  setInterval(() => {
    if (current !== 'welcome' || !status) return;
    const p = phase();
    const cd = $('#countdown');
    if (p === 'before' && cd) cd.textContent = H.fmtCountdown(new Date(status.opensAt).getTime() - now());
    if ((p === 'open' && $('#huntStatus').classList.contains('is-before')) || (p === 'closed' && $('#huntStatus').classList.contains('is-open'))) refreshStatus();
  }, 1000);

  /* =========================================================
     1. Welcome: knock knock
     ========================================================= */
  let entering = false;
  async function enter() {
    if (entering) return;
    const p = phase();
    const hasCard = player && player.claims && player.claims.length;
    if (p === 'before' && !hasCard) { santaSays(`Not yet, love! Doors open ${H.fmtDayTime(status.opensAt)}.`); Sound.ho(); return; }
    if (p === 'closed' && !hasCard) { showInfo('closed'); return; }
    entering = true;
    const scene = $('#scene'), door = $('#door');
    $('#enterBtn').disabled = true;
    door.classList.add('knock');
    Sound.knock();
    await wait(480);
    door.classList.remove('knock');
    door.classList.add('open');
    scene.classList.add('door-open');
    const s = $('#sceneSanta .santa'); if (s) s.classList.add('cheer');
    Sound.bells();
    await wait(1250);
    scene.classList.add('entering');
    await wait(1000);
    await route();
    await wait(300);
    scene.classList.remove('door-open', 'entering');
    door.classList.remove('open');
    if (s) s.classList.remove('cheer');
    $('#enterBtn').disabled = false;
    entering = false;
  }
  $('#enterBtn').addEventListener('click', enter);
  $('#door').addEventListener('click', enter);

  let bubbleTimer = 0;
  function santaSays(text) {
    const b = $('#sceneBubble');
    b.textContent = text;
    b.classList.add('show');
    H.santaHop($('#sceneSanta'));
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.classList.remove('show'), 2600);
  }
  $('#sceneSanta').addEventListener('click', () => { Sound.ho(); santaSays(pickOne(SANTA_KNOCK)); });

  // where to go once you're through the door
  async function route() {
    if (!status) await refreshStatus();
    if (player) {
      if (roundsLeft() > 0 && phase() === 'open' && status.giftsLeft > 0) return startRound();
      if (player.claims.length) return showCard();
      return showInfo(phase() === 'open' ? 'empty' : phase());
    }
    if (phase() === 'open') {
      if (status.giftsLeft <= 0) return showInfo('empty');
      show('name');
      $('#nameInput').focus();
      return;
    }
    showInfo(phase());
  }

  $('#notYouBtn').addEventListener('click', () => {
    if (getLock()) return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
    clearProgress();
    player = null;
    renderWelcome();
  });

  /* =========================================================
     2. Guestbook: name + email
     ========================================================= */
  const nameInput = $('#nameInput'), emailInput = $('#emailInput'), matricInput = $('#matricInput');
  nameInput.addEventListener('input', () => { $('#signName').textContent = nameInput.value.trim() || 'me'; $('#nameMsg').textContent = ''; });
  emailInput.addEventListener('input', () => { $('#nameMsg').textContent = ''; });
  matricInput.addEventListener('input', () => { $('#nameMsg').textContent = ''; });

  function nameError(msg, input) {
    $('#nameMsg').textContent = msg;
    if (input) {
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      input.focus();
    }
    Sound.buzz();
  }

  $('#nameForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = nameInput.value.trim().replace(/\s+/g, ' ');
    const email = emailInput.value.trim();
    const matric = normMatric(matricInput.value);
    if (name.length < 2) return nameError('Santa Augies can’t deliver to a blank label! Pop your name or nickname in.', nameInput);
    if (!MATRIC_RE.test(matric)) return nameError('Your UNILAG matric number should be 9 digits, like 190404012.', matricInput);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return nameError('That email doesn’t look quite right. Check for typos?', emailInput);
    const lock = getLock();
    if (lock && lock.email && lock.email !== email.toLowerCase()) {
      return nameError(`This phone has already been on the hunt as ${lock.name}. It’s one go per person, elf!`, null);
    }

    const btn = $('#nameSubmit');
    btn.disabled = true;
    btn.textContent = 'Checking the guestbook…';
    let res;
    try { res = await DB.join(name, email, matric); } catch (err) { res = { ok: false, error: 'network' }; }
    btn.disabled = false;
    btn.textContent = 'Sign it & start hunting →';

    if (!res.ok) {
      const msgs = {
        bad_name: ['Your name needs to be 2 to 30 letters long.', nameInput],
        bad_email: ['That email doesn’t look quite right. Check for typos?', emailInput],
        bad_matric: ['Your UNILAG matric number should be 9 digits, like 190404012.', matricInput],
        name_taken: [`Ooh, someone’s already signed as “${name}”! Add an initial or try a nickname.`, nameInput],
        matric_used: ['That matric number has already been on the hunt. If it’s yours, use the same name and email you signed with to see your card.', matricInput],
        email_used: ['That email has already been on the hunt. If it’s yours, use the same name and matric number you signed with to see your card.', emailInput],
        closed: ['The hunt isn’t open right now. Check the times on the front door!', null],
        network: ['The elves dropped the connection. Check your internet and try again.', null]
      };
      const [msg, input] = msgs[res.error] || ['Something went wrong. Try again in a moment?', null];
      return nameError(msg, input);
    }
    localStorage.setItem(TOKEN_KEY, res.player.token);
    localStorage.setItem(EMAIL_KEY, email.toLowerCase());
    player = res.player;
    if (player.claims.length) setLock();
    if (res.returning) {
      Sound.chime();
      if (roundsLeft() > 0 && phase() === 'open') return startRound();
      return showCard();
    }
    startRound(true);
  });

  /* =========================================================
     3. The hunt
     ========================================================= */
  const village = $('#village');
  V.mount(village);
  $('#neededNum').textContent = NEEDED;
  $('#rulesNeeded').textContent = NEEDED;

  function sizeVillage() {
    const svg = $('svg', village);
    if (!svg) return;
    const wrap = $('#villageWrap');
    const h = wrap.clientHeight, w = wrap.clientWidth;
    let sh = h, sw = h * V.W / V.H;
    if (sw < w) { sw = w; sh = w * V.H / V.W; }
    svg.style.width = sw + 'px';
    svg.style.height = sh + 'px';
    villageSnow.resize();
    paintPans();
  }

  function taskFor(i) {
    const tasks = (status && status.tasks) || [];
    if (!tasks.length) return null;
    const seedStr = token() + ':' + (progress ? progress.round : 1);
    let hsh = 0;
    for (let k = 0; k < seedStr.length; k++) hsh = (hsh * 31 + seedStr.charCodeAt(k)) >>> 0;
    return tasks[(hsh + i) % tasks.length];
  }

  async function startRound(firstTime = false) {
    if (!status) await refreshStatus();
    const round = player.roundsUsed + 1;
    const saved = loadProgress();
    if (saved && saved.token === token() && saved.round === round) {
      progress = saved;
    } else {
      progress = { token: token(), round, layout: V.pickLayout(NEEDED), found: [], tapped: [], pending: null, rulesSeen: false };
      saveProgress();
    }
    V.apply(progress.layout, progress.found.concat(progress.tapped, progress.pending ? [progress.pending] : []));
    paintGoal();
    $('#huntTitle').innerHTML = round > 1
      ? `Bonus round! Find <span id="neededNum">${NEEDED}</span> more`
      : `Find <span id="neededNum">${NEEDED}</span> ELi ornaments`;
    show('hunt');
    village.scrollLeft = 0;
    resetHintTimer();
    if (progress.found.length >= NEEDED) { goSack(); return; }
    if (progress.pending) { openFollow(progress.found.length); return; }
    if (!progress.rulesSeen) {
      if (round > 1) {
        progress.rulesSeen = true; saveProgress();
        toast('Bonus round! I’ve hidden them in brand-new spots.');
      } else {
        openRules();
      }
    } else if (firstTime) {
      openRules();
    }
  }

  function paintGoal() {
    const host = $('#goalSlots');
    let out = '';
    for (let i = 0; i < NEEDED; i++) {
      const got = progress && i < progress.found.length;
      out += `<span class="goal-slot${got ? ' got' : ''}" aria-label="${got ? 'Found' : 'Not found yet'}"><svg aria-hidden="true"><use href="#orn-eli"/></svg></span>`;
    }
    host.innerHTML = out;
    host.setAttribute('aria-label', `${progress ? progress.found.length : 0} of ${NEEDED} found`);
  }

  // drag to look around (mouse); phones just swipe the scroller
  let drag = null, dragMoved = false;
  village.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: village.scrollLeft };
    dragMoved = false;
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) { dragMoved = true; village.classList.add('dragging'); }
    if (dragMoved) village.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => { drag = null; village.classList.remove('dragging'); });
  function paintPans() {
    const max = village.scrollWidth - village.clientWidth;
    $('#panLeft').classList.toggle('off', village.scrollLeft < 8);
    $('#panRight').classList.toggle('off', village.scrollLeft > max - 8);
  }
  village.addEventListener('scroll', () => {
    $('#swipeHint').classList.add('gone');
    paintPans();
  }, { passive: true });
  const pan = dir => village.scrollBy({ left: dir * village.clientWidth * .6, behavior: H.reduceMotion ? 'auto' : 'smooth' });
  $('#panLeft').addEventListener('click', () => pan(-1));
  $('#panRight').addEventListener('click', () => pan(1));

  village.addEventListener('click', e => {
    if (dragMoved) { dragMoved = false; return; }
    const item = e.target.closest('.spot-item');
    if (!item || current !== 'hunt' || !progress) return;
    const id = item.dataset.spot;
    if (item.classList.contains('is-orn')) onFound(id, item);
    else onDecoy(id, item, e);
  });
  village.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('spot-item')) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  function popAt(rect) {
    const layer = $('#popLayer');
    const wr = $('#villageWrap').getBoundingClientRect();
    const host = document.createElement('div');
    host.className = 'pop-burst';
    host.style.left = (rect.left + rect.width / 2 - wr.left) + 'px';
    host.style.top = (rect.top + rect.height / 2 - wr.top) + 'px';
    layer.appendChild(host);
    H.starBurst(host, 30, .45);
    setTimeout(() => host.remove(), 1900);
  }

  function onFound(id, item) {
    if (progress.pending) return;
    Sound.twinkle();
    popAt(item.getBoundingClientRect());
    V.clear(id);
    progress.pending = id;
    saveProgress();
    resetHintTimer();
    hideToast();
    setTimeout(() => openFollow(progress.found.length), H.reduceMotion ? 0 : 450);
  }

  function onDecoy(id, item, e) {
    Sound.boop();
    const layer = $('#popLayer');
    const wr = $('#villageWrap').getBoundingClientRect();
    const r = item.getBoundingClientRect();
    const b = document.createElement('p');
    b.className = 'decoy-bubble';
    b.textContent = pickOne(DECOY_LINES);
    const x = Math.min(Math.max(r.left + r.width / 2 - wr.left, 110), wr.width - 110);
    b.style.left = x + 'px';
    b.style.top = Math.max(r.top - wr.top - 8, 60) + 'px';
    layer.appendChild(b);
    setTimeout(() => b.remove(), 2300);
    item.classList.add('poof');
    progress.tapped.push(id);
    saveProgress();
    setTimeout(() => V.clear(id), 600);
  }

  /* ---------- hints ---------- */
  let hintT1 = 0, hintT2 = 0;
  function resetHintTimer() {
    clearTimeout(hintT1); clearTimeout(hintT2);
    $('#hintBtn').disabled = true;
    $('#hintBtn').classList.remove('ready');
    V.hint(null, false);
    hintT1 = setTimeout(() => { $('#hintBtn').disabled = false; $('#hintBtn').classList.add('ready'); }, 30000);
    hintT2 = setTimeout(() => { if (current === 'hunt' && !modalOpen()) giveHint(); }, 75000);
  }
  function nextTarget() {
    if (!progress) return null;
    return progress.layout.orn.find(id => !progress.found.includes(id) && id !== progress.pending) || null;
  }
  function giveHint() {
    const id = nextTarget();
    if (!id) return;
    Sound.ho();
    V.hint(id, true);
    toast(V.SPOTS[id].hint, 7000);
    // bring the spot into view (the sleigh keeps moving, so skip it)
    if (!V.SPOTS[id].moving) {
      const svg = $('svg', village);
      const scale = svg.getBoundingClientRect().width / V.W;
      const target = V.SPOTS[id].x * scale - village.clientWidth / 2;
      village.scrollTo({ left: Math.max(0, target), behavior: H.reduceMotion ? 'auto' : 'smooth' });
    }
  }
  $('#hintBtn').addEventListener('click', giveHint);

  let toastTimer = 0;
  function toast(text, ms = 4500) {
    const t = $('#huntToast');
    $('#toastText').textContent = text;
    t.classList.add('show');
    H.santaHop(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms);
  }
  function hideToast() { $('#huntToast').classList.remove('show'); }

  /* ---------- rules ---------- */
  function openRules() {
    $('#rulesModal').hidden = false;
    H.santaHop($('#rulesModal .modal-santa'));
    $('#rulesBtnGo').focus();
  }
  function closeRules() {
    if ($('#rulesModal').hidden) return;
    $('#rulesModal').hidden = true;
    if (progress && !progress.rulesSeen) { progress.rulesSeen = true; saveProgress(); }
    if (current === 'hunt') village.focus({ preventScroll: true });
  }
  $('#rulesBtnGo').addEventListener('click', closeRules);
  $('#rulesBtn').addEventListener('click', openRules);

  /* ---------- found one: follow to keep it ---------- */
  let followed = false;
  function openFollow(i) {
    const task = taskFor(i);
    followed = false;
    $('#fmEyebrow').textContent = `Ornament ${i + 1} of ${NEEDED}`;
    $('#fmTitle').textContent = FOUND_TITLES[Math.min(i, FOUND_TITLES.length - 1)];
    const link = $('#fmFollow'), done = $('#fmDone');
    if (task) {
      const soc = H.socialOf(task.platform);
      const isEli = /^eliunilag$/i.test(task.handle) || /engineering ladies/i.test(task.handle);
      const atty = ['instagram', 'x', 'tiktok'].includes(task.platform);
      const handle = String(task.handle || '').replace(/^@+/, '');
      const who = isEli ? 'ELi' : (handle ? (atty ? '@' : '') + handle : 'our friends');
      $('#fmText').innerHTML = task.platform === 'other'
        ? `To keep it, check out <b>${esc(who)}</b> and give them a follow.`
        : `To keep it, follow <b>${esc(who)}</b> on <b>${esc(soc.label)}</b>.`;
      link.href = H.safeURL(task.url) || soc.url(task.handle) || '#';
      $('#fmIcon').setAttribute('href', '#' + soc.icon);
      $('#fmFollowText').textContent = `Follow on ${soc.label} ↗`;
      link.className = 'btn btn-big social-btn is-' + (H.SOCIAL[task.platform] ? task.platform : 'other');
      link.hidden = false;
      done.disabled = true;
      done.textContent = 'Done, I’ve followed ✓';
      $('#fmSmall').textContent = 'Tap follow first. We’re trusting you, elf!';
    } else {
      $('#fmText').textContent = 'Santa Augies is so proud of you. Pop it in your stocking!';
      link.hidden = true;
      done.disabled = false;
      done.textContent = 'Keep it ✓';
      $('#fmSmall').textContent = '';
    }
    $('#followModal').hidden = false;
    (task ? link : done).focus();
  }
  $('#fmFollow').addEventListener('click', () => {
    followed = true;
    const done = $('#fmDone');
    done.disabled = false;
    $('#fmSmall').textContent = 'Thank you! Now tap Done to keep your ornament.';
    setTimeout(() => done.classList.add('nudge'), 400);
  });
  $('#fmDone').addEventListener('click', () => {
    if (!progress || !progress.pending) { $('#followModal').hidden = true; return; }
    progress.found.push(progress.pending);
    progress.pending = null;
    saveProgress();
    $('#followModal').hidden = true;
    $('#fmDone').classList.remove('nudge');
    paintGoal();
    const slots = $$('.goal-slot');
    const last = slots[progress.found.length - 1];
    if (last) { last.classList.add('pop'); }
    Sound.chime();
    resetHintTimer();
    if (progress.found.length >= NEEDED) {
      H.confetti(70);
      setTimeout(goSack, H.reduceMotion ? 100 : 1100);
    } else {
      const left = NEEDED - progress.found.length;
      toast(KEEP_GOING[progress.found.length - 1] || `${left} more to go!`);
    }
  });

  /* =========================================================
     4. Santa's sack
     ========================================================= */
  let boxBusy = false;
  function goSack() {
    if (!player) return;
    const gift = $('#gift');
    gift.className = 'gift idle';
    gift.disabled = false;
    $('#giftTo').textContent = player.name;
    $('#sackEyebrow').textContent = player.roundsUsed > 0 ? `Bonus round · ${NEEDED} of ${NEEDED} found!` : `${NEEDED} of ${NEEDED} found!`;
    $('#sackTitle').textContent = `My sack is all yours, ${player.name}!`;
    $('#tapHint').hidden = false;
    $('#popGift').className = 'pop-gift';
    $('#burstLayer').innerHTML = '';
    boxBusy = false;
    show('sack');
  }
  $('#gift').addEventListener('animationiteration', e => {
    if (e.animationName === 'rattle' && current === 'sack') Sound.rattle();
  });
  $('#gift').addEventListener('click', unwrap);

  async function unwrap() {
    if (boxBusy || current !== 'sack' || !player) return;
    boxBusy = true;
    const gift = $('#gift');
    gift.disabled = true;
    $('#tapHint').hidden = true;
    gift.classList.remove('idle');
    gift.classList.add('opening');
    Sound.whoosh();
    const [res] = await Promise.all([
      DB.claim(token()).catch(() => ({ ok: false, error: 'network' })),
      wait(1150)
    ]);
    if (!res.ok) {
      if (res.player) player = res.player;
      gift.className = 'gift idle';
      gift.disabled = false;
      $('#tapHint').hidden = false;
      boxBusy = false;
      if (res.error === 'network') return note('Oops, a hiccup!', 'The elves dropped the connection. Check your internet and tap the parcel again.');
      clearProgress();
      if (res.error === 'no_rounds') return showCard();
      if (res.error === 'empty') return showInfo('empty');
      if (res.error === 'closed') return showInfo('closed');
      return note('Hmm…', 'Santa Augies couldn’t find your name in the guestbook. Head back to the door and sign in again.', () => { forgetPlayer(); show('welcome'); });
    }
    player = res.player;
    setLock();
    clearProgress();
    gift.classList.add('burst');
    Sound.pop();
    H.starBurst($('#burstLayer'));
    const pg = $('#popGift');
    $('.pop-disc', pg).innerHTML = H.iconSVG(res.claim.icon);
    $('.pop-name', pg).textContent = res.claim.prize;
    pg.classList.add('show');
    refreshStatus();
    await wait(1900);
    showCard(player.claims.length - 1);
    H.confetti(150);
    Sound.fanfare();
  }

  /* =========================================================
     5. Your card
     ========================================================= */
  function ticketHTML(c, name) {
    const vendor = c.vendorIg
      ? `<p class="ticket-vendor"><svg aria-hidden="true"><use href="#sym-insta"/></svg>from @${esc(c.vendorIg)}</p>` : '';
    return `
      <article class="ticket is-final">
        <div class="ticket-stub">
          <span class="stub-small">Your gift</span>
          ${H.iconSVG(c.icon, 'gift-sticker ticket-sticker')}
          <span class="stub-small">ELiMAS ’26</span>
        </div>
        <div class="ticket-body">
          <svg class="ticket-holly" aria-hidden="true"><use href="#sym-holly"/></svg>
          <p class="ticket-kicker">Santa Augies’ scavenger hunt</p>
          <p class="ticket-to">For <strong>${esc(name)}</strong></p>
          <p class="ticket-item">${esc(c.prize)}</p>
          ${vendor}
          <p class="ticket-code">Claim code <b>${esc(c.code)}</b></p>
          <img class="ticket-seal" src="assets/gallery/stamp.svg" alt="">
        </div>
        <div class="rubber-stamp${c.bonus ? ' is-bonus' : ''}">${c.bonus ? '★ Bonus round!' : 'Found it!'}</div>
      </article>`;
  }

  function showCard(index) {
    if (!player || !player.claims.length) return showInfo(phase());
    const claims = player.claims;
    cardIndex = index == null ? claims.length - 1 : Math.max(0, Math.min(index, claims.length - 1));
    const c = claims[cardIndex];
    const tabs = $('#cardTabs');
    if (claims.length > 1) {
      tabs.hidden = false;
      tabs.innerHTML = claims.map((x, i) => `<button type="button" role="tab" class="card-tab" aria-selected="${i === cardIndex}" data-i="${i}">${H.iconSVG(x.icon, '')}<span>${esc(x.prize)}</span></button>`).join('');
    } else {
      tabs.hidden = true;
      tabs.innerHTML = '';
    }
    $('#cardTicket').innerHTML = ticketHTML(c, player.name);
    $('#collectCode').textContent = c.code;
    const more = roundsLeft() > 0 && phase() === 'open' && status && status.giftsLeft > 0;
    $('#cardEyebrow').textContent = claims.length > 1 ? `Card ${cardIndex + 1} of ${claims.length}` : 'Santa Augies’ final word';
    $('#cardTitle').textContent = more ? `Bonus round, ${player.name}!` : `It’s a wrap, ${player.name}!`;
    $('#againBtn').hidden = !more;
    $('#cardDoneBtn').classList.toggle('btn-cream', true);

    const card = $('#followCard');
    if (c.vendorIg) {
      $('#followHandle').textContent = '@' + c.vendorIg;
      const link = $('#followLink');
      link.href = H.igURL(c.vendorIg);
      link.textContent = `Follow @${c.vendorIg} ↗`;
      card.hidden = false;
    } else {
      card.hidden = true;
    }
    $('#shareCard').hidden = !window.HuntCard.canShareFiles();
    $('#saveMsg').textContent = '';
    show('card');
  }
  $('#cardTabs').addEventListener('click', e => {
    const b = e.target.closest('.card-tab');
    if (b) showCard(Number(b.dataset.i));
  });

  async function cardBlob() {
    const c = player.claims[cardIndex];
    const cv = await window.HuntCard.render(c, player.name);
    return { blob: await window.HuntCard.toBlob(cv), name: `ELiMAS-${c.code}.png`, c };
  }
  $('#saveCard').addEventListener('click', async () => {
    const btn = $('#saveCard');
    btn.disabled = true;
    $('#saveMsg').textContent = 'Wrapping up your card…';
    try {
      const { blob, name } = await cardBlob();
      window.HuntCard.download(blob, name);
      $('#saveMsg').textContent = 'Saved! Check your downloads (or photos), then post it in the community group.';
    } catch (e) {
      $('#saveMsg').textContent = 'Hmm, that didn’t work. Take a screenshot of this page instead!';
    }
    btn.disabled = false;
  });
  $('#shareCard').addEventListener('click', async () => {
    try {
      const { blob, name, c } = await cardBlob();
      await window.HuntCard.share(blob, name, `I found Santa Augies' ornaments and won a ${c.prize} at the ELiMAS scavenger hunt! Claim code ${c.code}`);
      $('#saveMsg').textContent = 'Shared! Don’t forget to message an exco with your claim code.';
    } catch (e) {
      if (e && e.name !== 'AbortError') $('#saveMsg').textContent = 'Sharing didn’t work here. Try “Save my card” instead.';
    }
  });
  $('#againBtn').addEventListener('click', () => {
    if (roundsLeft() > 0 && phase() === 'open') startRound();
  });
  $('#cardDoneBtn').addEventListener('click', () => show('welcome'));

  /* =========================================================
     6. Closed / empty / not yet
     ========================================================= */
  const THURSDAY = 'Come to the <b>physical treasure hunt</b> at ELiMAS: Thursday 17 December, 5pm, Engineering Quadrangle.';
  function showInfo(kind) {
    const hasCard = player && player.claims && player.claims.length;
    const set = (eyebrow, title, lead) => {
      $('#infoEyebrow').textContent = eyebrow;
      $('#infoTitle').textContent = title;
      $('#infoLead').innerHTML = lead;
    };
    if (kind === 'before') {
      set('Not open yet', `Doors open ${status ? H.fmtDayTime(status.opensAt) : 'soon'}!`,
        'Santa Augies is still hiding her ornaments. Come back when the hunt opens, and bring your sharpest eyes.');
    } else if (kind === 'empty') {
      set('The sack is empty', 'Every gift has found a home!',
        `You were so close! All of Santa Augies’ gifts have been won. ${THURSDAY}`);
    } else if (kind === 'unknown') {
      set('Hmm…', 'Can’t reach the gingerbread house',
        'Santa Augies’ gingerbread house isn’t answering. Check your internet and try again in a moment.');
    } else {
      set('The hunt is closed', 'That’s a wrap for tonight!',
        `Thanks for hunting with Santa Augies! ${THURSDAY}`);
    }
    $('#infoCard').hidden = !hasCard;
    show('info');
  }
  $('#infoBack').addEventListener('click', () => show('welcome'));
  $('#infoCard').addEventListener('click', () => showCard());

  /* ---------- general note ---------- */
  let noteThen = null;
  function note(title, text, then) {
    $('#noteTitle').textContent = title;
    $('#noteText').textContent = text;
    noteThen = then || null;
    $('#noteModal').hidden = false;
    H.santaHop($('#noteModal .modal-santa'));
    $('#noteBtn').focus();
  }
  function closeNote() {
    if ($('#noteModal').hidden) return;
    $('#noteModal').hidden = true;
    const fn = noteThen; noteThen = null;
    if (fn) fn();
  }
  $('#noteBtn').addEventListener('click', closeNote);

  const modalOpen = () => !$('#rulesModal').hidden || !$('#followModal').hidden || !$('#noteModal').hidden;
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#noteModal').hidden) closeNote();
    else if (!$('#rulesModal').hidden) closeRules();
  });

  /* ---------- "who's on the hunt" ticker ----------
     Names only: what someone won stays between them and Santa. */
  const TICK_CLAIM = [
    w => `<b>${w}</b> just claimed a gift from Santa Augies’ sack!`,
    w => `<b>${w}</b> found all ${NEEDED} ornaments!`,
    w => `<b>${w}</b> just unwrapped a surprise!`
  ];
  const TICK_JOIN = [
    w => `<b>${w}</b> just joined the hunt!`,
    w => `<b>${w}</b> is on the hunt!`,
    w => `<b>${w}</b> just knocked on Santa’s door!`
  ];
  // same event, same line each time it comes round
  const lineFor = (arr, r) => arr[[...String(r.who) + r.at].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7) % arr.length];
  let tickerI = 0;
  function tickerTick(reset) {
    const el = $('#ticker');
    const list = (status && status.recent) || [];
    if (reset) tickerI = 0;
    if (current !== 'hunt' || !list.length) { el.classList.remove('show'); return; }
    const r = list[tickerI % list.length];
    tickerI++;
    const join = r.kind === 'join';
    const icon = join
      ? '<svg class="tk-icon" viewBox="-32 -40 64 80" aria-hidden="true"><use href="#orn-eli"/></svg>'
      : H.iconSVG('box', 'tk-icon');
    el.innerHTML = `${icon}<span>${lineFor(join ? TICK_JOIN : TICK_CLAIM, r)(esc(r.who))}</span>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  setInterval(() => tickerTick(false), 6000);

  /* ---------- boot ---------- */
  H.fillSantas();
  H.buildLights($('#lights'));
  H.wireSoundButton($('#soundBtn'));
  if (DB.mode === 'practice') $('#practiceFlag').hidden = false;
  $('#brandLink').addEventListener('click', e => {
    e.preventDefault();
    if (current === 'card' || current === 'info' || current === 'name') show('welcome');
  });

  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { H.buildLights($('#lights')); doorSnow.resize(); if (current === 'hunt') sizeVillage(); }, 120);
  });

  async function boot() {
    show('welcome');
    await refreshStatus();
    const t = token();
    if (t) {
      try {
        const res = await DB.me(t);
        if (res.ok) { player = res.player; if (player.claims.length) setLock(); }
        else forgetPlayer();
      } catch (e) { /* offline: try again later */ }
    }
    renderWelcome();
    setInterval(refreshStatus, POLL_MS);
  }
  boot();
})();
