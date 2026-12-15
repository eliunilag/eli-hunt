/* =========================================================
   ELiMAS night (Thursday, at the venue)
   scan the code → sign in → tap the box → keep it or spin once
   → show the card at the gift table. A sticker earns one more go.
   ========================================================= */
(() => {
  'use strict';
  const H = window.Hunt;
  const { $, wait, esc, pickOne, Sound } = H;
  const E = window.ElimasDB;
  const HUNT = window.HuntDB;

  const TOKEN_KEY = 'elimas-token';
  const EMAIL_KEY = 'elimas-email';
  const LOCK_KEY = 'elimas-played';      // this phone has had its parcel
  const CODE_KEY = 'elimas-code';        // venue code from the QR, kept for this visit
  const MATRIC_RE = /^\d{9}$/;
  const normMatric = v => String(v || '').replace(/\D/g, '');
  const normCode = v => String(v || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
  const POLL_MS = E.mode === 'live' ? 15000 : 5000;

  const BOX_NOTES = [
    'Hand-picked from Santa Augies’ sack, still smelling faintly of pine.',
    'Rudolph sniffed this one personally. Good vibes only.',
    'Wrapped by the Pink Tabler elves with extra glitter.'
  ];
  const LOVE_FIRST = [
    'Love at first unwrap! Santa Augies approves.',
    'No spin needed. You just knew. Iconic.',
    'Straight to the point. The Pink Tabler elves respect that.'
  ];
  const CHEEKY = [
    'The wheel has spoken, and honestly? Great taste.',
    'Fresh off the wheel and still a little dizzy.',
    'Lady Luck helps out the Pink Tabler elves part-time, you know.'
  ];
  const SANTA_IDLE = ['Go on, give it a proper whirl!', 'Ho ho… no pressure, darling!', 'I’ve got a good feeling about this one.'];

  /* ---------- state ---------- */
  let status = null, skew = 0, offline = false;
  let player = null;
  let current = 'welcome';
  let venueCode = '';
  const now = () => Date.now() + skew;
  const token = () => localStorage.getItem(TOKEN_KEY) || '';
  const roundsLeft = () => (player ? Math.max(0, player.roundsAllowed - player.roundsUsed) : 0);
  // real (non-bonus) gifts still in the sack? While there are, a sticker always earns another go.
  const realLeft = () => !status || status.sack.some(s => !s.bonus && s.left > 0);
  const finals = () => (player ? player.claims.filter(c => c.final) : []);
  // this round's parcel, opened but not yet kept or spun
  const held = () => (player ? player.claims.find(c => c.round === player.roundsUsed + 1 && !c.final) : null);
  const phase = () => {
    if (!status) return 'unknown';
    const t = now();
    if (status.phase === 'closed') return 'closed';
    if (t < new Date(status.opensAt).getTime()) return 'before';
    if (t >= new Date(status.closesAt).getTime()) return 'closed';
    return 'open';
  };
  function getLock() { try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch (e) { return null; } }
  function setLock() {
    if (!player) return;
    try { localStorage.setItem(LOCK_KEY, JSON.stringify({ name: player.name, email: localStorage.getItem(EMAIL_KEY) || '' })); } catch (e) { /* ignore */ }
  }
  function forgetPlayer() {
    [TOKEN_KEY, EMAIL_KEY, LOCK_KEY].forEach(k => localStorage.removeItem(k));
    player = null;
  }

  /* ---------- the venue code (from the QR link, or typed) ---------- */
  function readCode() {
    const url = new URL(location.href);
    const fromUrl = normCode(url.searchParams.get('c') || url.searchParams.get('code'));
    if (fromUrl) {
      sessionStorage.setItem(CODE_KEY, fromUrl);
      // tidy the address bar so a screenshot doesn't pass the code on
      url.searchParams.delete('c'); url.searchParams.delete('code');
      history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    }
    venueCode = fromUrl || sessionStorage.getItem(CODE_KEY) || '';
  }

  /* ---------- screens ---------- */
  const SCREENS = ['welcome', 'name', 'box', 'result', 'wheel', 'card', 'info'];
  function show(id) {
    current = id;
    SCREENS.forEach(s => $('#screen-' + s).classList.toggle('active', s === id));
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (id === 'welcome') renderWelcome();
  }

  /* ---------- status ---------- */
  async function refreshStatus() {
    try {
      const s = await E.status();
      status = s;
      skew = s.serverNow ? s.serverNow - Date.now() : 0;
      offline = false;
    } catch (e) { offline = true; }
    const el = $('#sackCount');
    if (status) {
      el.hidden = false;
      el.textContent = status.giftsLeft > 0 ? `${H.plural(status.giftsLeft, 'gift', 'gifts')} left` : 'The sack is empty!';
    }
    if (current === 'welcome') renderWelcome();
    return status;
  }

  function renderWelcome() {
    const pill = $('#huntStatus'), text = $('#statusText'), btn = $('#enterBtn');
    const p = phase();
    pill.className = 'hunt-status is-' + (offline && !status ? 'offline' : p);
    $('#notYou').hidden = !player;
    if (player) $('#meName').textContent = player.name;
    $('#notYouBtn').hidden = !!getLock() || !!finals().length;
    const hasCard = finals().length > 0;
    const needsCode = !player && p === 'open';
    $('#codeBox').hidden = !needsCode || !!venueCode;
    $('#codeOk').hidden = !needsCode || !venueCode;
    btn.disabled = false;

    if (!status) {
      text.textContent = offline ? 'Can’t reach the gift table. Check your internet.' : 'Checking the gift table…';
      btn.textContent = 'Come on in →';
      return;
    }
    if (p === 'before') {
      text.innerHTML = `The gift table opens <b>${esc(H.fmtDayTime(status.opensAt))}</b> · in <span id="countdown">${H.fmtCountdown(new Date(status.opensAt).getTime() - now())}</span>`;
      btn.textContent = hasCard ? 'See my gift →' : `Opens at ${H.fmtTime(status.opensAt)}`;
      btn.disabled = !hasCard;
    } else if (p === 'open') {
      const left = status.giftsLeft;
      text.innerHTML = left > 0
        ? `Open now until <b>${esc(H.fmtTime(status.closesAt))}</b> · ${H.plural(left, 'gift', 'gifts')} left`
        : 'Open now, but the sack is empty!';
      if (held()) btn.textContent = 'Back to my parcel →';
      else if (player && roundsLeft() > 0) btn.textContent = player.roundsUsed ? 'Open my bonus parcel →' : 'Open my parcel →';
      else if (hasCard) btn.textContent = 'See my gift →';
      else btn.textContent = 'Come on in →';
      if (!left && !hasCard && !held()) btn.disabled = true;
    } else {
      text.innerHTML = 'The gift table has closed. Merry ELiMAS!';
      btn.textContent = hasCard || held() ? 'See my gift →' : 'See you next year!';
      btn.disabled = !hasCard && !held();
    }
  }
  setInterval(() => {
    if (current !== 'welcome' || !status) return;
    const cd = $('#countdown');
    if (phase() === 'before' && cd) cd.textContent = H.fmtCountdown(new Date(status.opensAt).getTime() - now());
    if ((phase() === 'open' && $('#huntStatus').classList.contains('is-before')) || (phase() === 'closed' && $('#huntStatus').classList.contains('is-open'))) refreshStatus();
  }, 1000);

  $('#codeInput').addEventListener('input', e => {
    e.target.value = normCode(e.target.value);
    $('#welcomeMsg').textContent = '';
  });

  /* =========================================================
     1. Come on in
     ========================================================= */
  $('#enterBtn').addEventListener('click', enter);
  async function enter() {
    $('#welcomeMsg').textContent = '';
    if (!status) await refreshStatus();
    const p = phase();
    if (player) return route();
    if (p === 'before') return showInfo('before');
    if (p === 'closed') return showInfo('closed');
    if (!status.giftsLeft) return showInfo('empty');
    if (!venueCode) {
      const typed = normCode($('#codeInput').value);
      if (typed.length < 4) {
        const inp = $('#codeInput');
        $('#welcomeMsg').textContent = 'Pop in the code from the ELiMAS screen first. It’s under the QR code.';
        inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
        inp.focus();
        Sound.buzz();
        return;
      }
      venueCode = typed;
      sessionStorage.setItem(CODE_KEY, typed);
    }
    Sound.bells();
    show('name');
    $('#nameInput').focus();
  }

  // where a signed-in guest belongs right now
  function route() {
    const h = held();
    if (h) return showResult(h);
    if (roundsLeft() > 0 && phase() === 'open' && status && status.giftsLeft > 0) return setupBox();
    if (finals().length) return showCard();
    return showInfo(phase() === 'open' ? 'empty' : phase());
  }

  $('#notYouBtn').addEventListener('click', () => {
    if (getLock() || finals().length) return;
    forgetPlayer();
    renderWelcome();
  });

  /* =========================================================
     2. Guestbook
     ========================================================= */
  const nameInput = $('#nameInput'), emailInput = $('#emailInput'), matricInput = $('#matricInput');
  nameInput.addEventListener('input', () => { $('#signName').textContent = nameInput.value.trim() || 'me'; $('#nameMsg').textContent = ''; });
  [emailInput, matricInput].forEach(i => i.addEventListener('input', () => { $('#nameMsg').textContent = ''; }));

  function nameError(msg, input) {
    $('#nameMsg').textContent = msg;
    if (input) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.focus(); }
    Sound.buzz();
  }

  // a phone that was on Wednesday's hunt (the server checks the details too)
  async function wednesdayOnThisPhone() {
    if (!status || status.blockWed === 'none' || !HUNT) return null;
    const t = localStorage.getItem('eli-hunt-token');
    if (!t) return null;
    try {
      const res = await HUNT.me(t);
      if (!res.ok) return null;
      if (status.blockWed === 'winners' && !res.player.claims.length) return null;
      return res.player.name;
    } catch (e) { return null; }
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
      return nameError(`This phone has already had its parcel, for ${lock.name}. It’s one each, elf!`, null);
    }

    const btn = $('#nameSubmit');
    btn.disabled = true;
    btn.textContent = 'Checking the guestbook…';
    const wedName = await wednesdayOnThisPhone();
    let res;
    if (wedName) res = { ok: false, error: 'played_wed_phone' };
    else {
      try { res = await E.join(name, email, matric, venueCode); } catch (err) { res = { ok: false, error: 'network' }; }
    }
    btn.disabled = false;
    btn.textContent = 'Sign it & get my parcel →';

    if (!res.ok) {
      if (res.error === 'bad_code') {
        venueCode = ''; sessionStorage.removeItem(CODE_KEY);
        show('welcome');
        $('#welcomeMsg').textContent = 'That code has changed or isn’t quite right. Scan the QR code on the ELiMAS screen again, or type the code under it.';
        $('#codeInput').value = '';
        $('#codeInput').focus();
        Sound.buzz();
        return;
      }
      const msgs = {
        bad_name: ['Your name needs to be 2 to 30 letters long.', nameInput],
        bad_matric: ['Your UNILAG matric number should be 9 digits, like 190404012.', matricInput],
        bad_email: ['That email doesn’t look quite right. Check for typos?', emailInput],
        name_taken: [`Ooh, someone’s already signed as “${name}”! Add an initial or try a nickname.`, nameInput],
        matric_used: ['That matric number already has a parcel. If it’s yours, use the same name and email you signed with to see your gift.', matricInput],
        email_used: ['That email already has a parcel. If it’s yours, use the same name and matric number you signed with to see your gift.', emailInput],
        played_wed: ['You joined Wednesday’s online hunt, so tonight’s parcels are for others. Enjoy ELiMAS, and thank you for playing!', null],
        played_wed_phone: [`This phone was used for Wednesday’s online hunt (as ${wedName}), so tonight’s parcels are for others. Enjoy ELiMAS!`, null],
        closed: ['The gift table isn’t open right now.', null],
        network: ['The elves dropped the connection. Check your internet and try again.', null]
      };
      const [msg, input] = msgs[res.error] || ['Something went wrong. Try again in a moment?', null];
      return nameError(msg, input);
    }
    localStorage.setItem(TOKEN_KEY, res.player.token);
    localStorage.setItem(EMAIL_KEY, email.toLowerCase());
    player = res.player;
    if (finals().length) setLock();
    if (res.returning) Sound.chime();
    route();
  });

  /* =========================================================
     3. The parcel
     ========================================================= */
  let boxBusy = false;
  function setupBox() {
    const gift = $('#gift');
    gift.className = 'gift idle';
    gift.disabled = false;
    $('#giftTo').textContent = player.name;
    $('#boxEyebrow').textContent = player.roundsUsed > 1 ? '★ Another bonus round!' : player.roundsUsed ? '★ Bonus round' : 'A parcel with your name on it';
    $('#boxTitle').textContent = player.roundsUsed ? `One more for you, ${player.name}!` : `A parcel for ${player.name}!`;
    $('#tapHint').hidden = false;
    $('#popGift').className = 'pop-gift';
    $('#burstLayer').innerHTML = '';
    boxBusy = false;
    show('box');
  }
  $('#gift').addEventListener('animationiteration', e => { if (e.animationName === 'rattle' && current === 'box') Sound.rattle(); });
  $('#gift').addEventListener('click', unwrap);

  async function unwrap() {
    if (boxBusy || current !== 'box' || !player) return;
    boxBusy = true;
    const gift = $('#gift');
    gift.disabled = true;
    $('#tapHint').hidden = true;
    gift.classList.remove('idle');
    gift.classList.add('opening');
    Sound.whoosh();
    const [res] = await Promise.all([E.open(token()).catch(() => ({ ok: false, error: 'network' })), wait(1150)]);
    if (!res.ok) {
      if (res.player) player = res.player;
      gift.className = 'gift idle'; gift.disabled = false; $('#tapHint').hidden = false; boxBusy = false;
      if (res.error === 'network') return note('Oops, a hiccup!', 'The elves dropped the connection. Check your internet and tap the parcel again.');
      if (res.error === 'empty') return showInfo('empty');
      if (res.error === 'closed') return showInfo('closed');
      if (res.error === 'no_rounds') return showCard();
      return note('Hmm…', 'Santa Augies couldn’t find your name in the guestbook. Head back and sign in again.', () => { forgetPlayer(); show('welcome'); });
    }
    player = res.player;
    gift.classList.add('burst');
    Sound.pop();
    H.starBurst($('#burstLayer'));
    const pg = $('#popGift');
    $('.pop-disc', pg).innerHTML = H.iconSVG(res.claim.icon);
    $('.pop-name', pg).textContent = res.claim.prize;
    pg.classList.add('show');
    refreshStatus();
    await wait(1800);
    showResult(res.claim);
    H.confetti(90);
    Sound.chime();
  }

  /* =========================================================
     4. Keep it, or one spin
     ========================================================= */
  function ticketHTML(c, final) {
    const vendor = c.vendorIg ? `<p class="ticket-vendor"><svg aria-hidden="true"><use href="#sym-insta"/></svg>from @${esc(c.vendorIg)}</p>` : '';
    const note = final ? 'Signed, sealed and stamped by Santa Augies herself. Merry ELiMAS!' : pickOne(BOX_NOTES);
    return `
      <article class="ticket${final ? ' is-final' : ''}">
        <div class="ticket-stub">
          <span class="stub-small">Your gift</span>
          ${H.iconSVG(c.icon, 'gift-sticker ticket-sticker')}
          <span class="stub-small">ELiMAS ’26</span>
        </div>
        <div class="ticket-body">
          <svg class="ticket-holly" aria-hidden="true"><use href="#sym-holly"/></svg>
          <p class="ticket-kicker">${final ? 'Your ELiMAS gift' : 'Special delivery · Santa Augies’ workshop'}</p>
          <p class="ticket-to">For <strong>${esc(player.name)}</strong></p>
          <p class="ticket-item">${esc(c.prize)}</p>
          ${vendor}
          ${final ? `<p class="ticket-code">Claim code <b>${esc(c.code)}</b></p>` : `<p class="ticket-note">${esc(note)}</p>`}
          <img class="ticket-seal" src="assets/gallery/stamp.svg" alt="">
        </div>
        ${final ? `<div class="rubber-stamp${c.bonus ? ' is-bonus' : ''}">${c.bonus ? '★ Bonus gift!' : 'No take-backs!'}</div>` : ''}
      </article>`;
  }

  function showResult(c) {
    $('#resultTitle').textContent = `Ta-da! Look what you got, ${player.name}`;
    $('#resultTicket').innerHTML = ticketHTML(c, false);
    // can only spin if something else is in the sack
    const others = status ? status.sack.some(s => s.left > 0 && s.id !== c.prizeId) : true;
    const canSpin = phase() === 'open' && c.via === 'box' && others;
    $('#tryBtn').hidden = !canSpin;
    $('#keepBtn').textContent = canSpin ? 'I love it, it’s mine ✓' : 'Keep it, it’s mine ✓';
    const real = realLeft();
    let n = canSpin
      ? `Not feeling it? You get one spin on the wheel. Your ${c.prize} goes back in the sack, and whatever you land on is yours${real ? ' (land on a bonus gift and you get another go)' : ''}. No take-backs!`
      : `${c.prize} is all yours!`;
    if (c.bonus && real) n = `★ ${c.prize} is a bonus gift: keep it and you get another go!` + (canSpin ? ' Or try your one spin on the wheel.' : '');
    else if (c.bonus) n = `${c.prize} is all yours! The other gifts have all found homes, so this one’s your final gift.`;
    $('#spinsNote').textContent = n;
    show('result');
  }

  let deciding = false;
  $('#keepBtn').addEventListener('click', async () => {
    if (deciding) return;
    deciding = true;
    const res = await E.keep(token()).catch(() => ({ ok: false, error: 'network' }));
    deciding = false;
    if (!res.ok) {
      if (res.player) player = res.player;
      if (res.error === 'network') return note('Oops, a hiccup!', 'The elves dropped the connection. Check your internet and try again.');
      return route();
    }
    player = res.player;
    setLock();
    refreshStatus();
    showCard(player.claims.length - 1, true);
    H.confetti(160);
    Sound.fanfare();
  });
  $('#tryBtn').addEventListener('click', openWheel);

  /* =========================================================
     5. The wheel (one spin; the server decides, the wheel shows it)
     ========================================================= */
  const C = H.C;
  const WHEEL_COLS = [
    [C.red, C.white], [C.pine, C.white], [C.goldSoft, C.ink], [C.raspberry, C.white],
    [C.holly, C.white], [C.gold, C.ink], [C.teal, C.white], [C.purple, C.white]
  ];
  const R = 222;
  let slices = [], wheelRot = 0, spinning = false;
  const pt = (deg, r) => { const t = deg * Math.PI / 180; return [(r * Math.sin(t)).toFixed(2), (-r * Math.cos(t)).toFixed(2)]; };
  const setWheelRot = deg => $('#wheelRot').setAttribute('transform', `rotate(${deg.toFixed(3)})`);

  function buildBulbs() {
    let out = '';
    for (let i = 0; i < 24; i++) {
      const [x, y] = pt(i * 15, 238);
      out += `<circle class="rim-bulb" cx="${x}" cy="${y}" r="6.5" fill="${i % 2 ? '#fff' : C.lemon}" stroke="${C.ink}" stroke-width="2.5"/>`;
    }
    $('#wheelBulbs').innerHTML = out;
  }

  // every gift still in the sack gets a slice (their own parcel is back in there too)
  function wheelList() {
    const list = (status ? status.sack : []).filter(s => s.left > 0);
    const h = held();
    if (h && !list.some(s => s.id === h.prizeId)) list.push({ id: h.prizeId, name: h.prize, icon: h.icon, left: 1 });
    return list;
  }
  function renderWheel(list) {
    const n = list.length;
    if (!n) { $('#wheelSlices').innerHTML = ''; slices = []; return; }
    const deg = 360 / n;
    slices = list.map((g, i) => Object.assign({}, g, { start: i * deg, end: (i + 1) * deg }));
    let html = '';
    slices.forEach((s, i) => {
      let ci = i % WHEEL_COLS.length;
      if (n > 1 && i === n - 1 && ci === 0) ci = 2;
      const [bg, fg] = WHEEL_COLS[ci];
      const span = s.end - s.start;
      let shape;
      if (n === 1) shape = `<circle r="${R}" fill="${bg}" stroke="${C.ink}" stroke-width="4"/>`;
      else {
        const [x1, y1] = pt(s.start, R), [x2, y2] = pt(s.end, R);
        shape = `<path d="M0,0 L${x1},${y1} A${R},${R} 0 ${span > 180 ? 1 : 0} 1 ${x2},${y2} Z" fill="${bg}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>`;
      }
      const hasIcon = span >= 20;
      const inner = 68, outer = hasIcon ? 164 : 210;
      const len = outer - inner, mid = (inner + outer) / 2;
      let label = String(s.name);
      const arc = mid * span * Math.PI / 180;
      let fs = Math.min(24, arc * .55, len / (.6 * label.length));
      if (fs < 10) {
        fs = 10;
        const maxChars = Math.floor(len / (.6 * fs));
        if (label.length > maxChars) label = label.slice(0, Math.max(3, maxChars - 1)) + '…';
      }
      const icon = hasIcon ? `<use class="slice-sticker" href="#gift-${H.safeIcon(s.icon)}" x="-19" y="-207" width="38" height="38"/>` : '';
      html += `<g>${shape}<g transform="rotate(${((s.start + s.end) / 2).toFixed(2)})">${icon}<text class="slice-label" transform="rotate(-90)" x="${mid}" y="0" text-anchor="middle" dominant-baseline="central" font-size="${fs.toFixed(1)}" fill="${fg}">${esc(label)}</text></g></g>`;
    });
    html += `<circle r="${R - 6}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/>`;
    $('#wheelSlices').innerHTML = html;
    setWheelRot(wheelRot);
  }

  async function openWheel() {
    if (!held()) return route();
    await refreshStatus();
    $('#wheelTitle').textContent = `Feeling lucky, ${player.name}?`;
    $('#wheelBubble').textContent = pickOne(SANTA_IDLE);
    $('#spinBtn').disabled = false;
    renderWheel(wheelList());
    show('wheel');
  }

  $('#spinBtn').addEventListener('click', spin);
  async function spin() {
    if (spinning || current !== 'wheel' || !held()) return;
    spinning = true;
    $('#spinBtn').disabled = true;
    $('#wheelBubble').textContent = 'Round and round she goes…';
    $('#wheelBulbs').classList.add('party');
    Sound.whoosh();

    const res = await E.spin(token()).catch(() => ({ ok: false, error: 'network' }));
    if (!res.ok) {
      spinning = false;
      $('#wheelBulbs').classList.remove('party');
      if (res.player) player = res.player;
      if (res.error === 'network') { $('#spinBtn').disabled = false; return note('Oops, a hiccup!', 'The elves dropped the connection. Check your internet and spin again.'); }
      if (res.error === 'closed') return showInfo('closed');
      return route();
    }
    const c = res.claim;
    let slice = slices.find(s => s.id === c.prizeId);
    if (!slice) { // the sack changed under us: redraw with the winner on it
      const list = wheelList().concat([{ id: c.prizeId, name: c.prize, icon: c.icon, left: 1 }]);
      renderWheel(list);
      slice = slices.find(s => s.id === c.prizeId);
    }
    const span = slice.end - slice.start;
    const target = slice.start + span * (.18 + Math.random() * .64);
    const start = ((wheelRot % 360) + 360) % 360;
    const delta = (((-target - start) % 360) + 360) % 360;
    const end = start + 360 * (H.reduceMotion ? 1 : 6) + delta;
    const dur = H.reduceMotion ? 1200 : 5600;
    const pointer = $('#wheelPointer');
    let lastIdx = -1;
    const t0 = performance.now();
    await new Promise(resolve => {
      function frame(t) {
        const k = Math.min(1, (t - t0) / dur);
        const ease = 1 - Math.pow(1 - k, 4);
        wheelRot = start + (end - start) * ease;
        setWheelRot(wheelRot);
        const p = ((-wheelRot % 360) + 360) % 360;
        const idx = slices.findIndex(s => p >= s.start && p < s.end);
        if (idx !== lastIdx) {
          if (lastIdx !== -1) { Sound.tick(); pointer.classList.remove('flick'); void pointer.offsetWidth; pointer.classList.add('flick'); }
          lastIdx = idx;
        }
        if (k < 1) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
    wheelRot = end % 360;
    $('#wheelBulbs').classList.remove('party');
    $('#wheelBubble').textContent = `Ooh, ${c.prize}!`;
    H.santaHop($('.chat-santa'));
    Sound.chime();
    player = res.player;
    setLock();
    refreshStatus();
    await wait(900);
    spinning = false;
    showCard(player.claims.length - 1, true);
    H.confetti(160);
    Sound.fanfare();
  }

  /* =========================================================
     6. The gift card: show it at the gift table
     ========================================================= */
  function showCard(index, fresh) {
    const list = finals();
    if (!list.length) return showInfo(phase());
    const i = index == null ? list.length - 1 : Math.max(0, Math.min(index, list.length - 1));
    const c = list[i];
    const tabs = $('#cardTabs');
    if (list.length > 1) {
      tabs.hidden = false;
      tabs.innerHTML = list.map((x, k) => `<button type="button" role="tab" class="card-tab" aria-selected="${k === i}" data-i="${k}">${H.iconSVG(x.icon, '')}<span>${esc(x.prize)}</span></button>`).join('');
    } else { tabs.hidden = true; tabs.innerHTML = ''; }
    $('#cardTicket').innerHTML = ticketHTML(c, true);
    $('#collectCode').textContent = c.code;
    const more = roundsLeft() > 0 && phase() === 'open' && status && status.giftsLeft > 0;
    $('#cardEyebrow').textContent = list.length > 1 ? `Gift ${i + 1} of ${list.length}` : 'Santa Augies’ final word';
    $('#cardTitle').textContent = more ? `Bonus round, ${player.name}!` : (fresh ? pickOne(c.via === 'wheel' ? CHEEKY : LOVE_FIRST) : `It’s a wrap, ${player.name}!`);
    $('#againBtn').hidden = !more;
    const card = $('#followCard');
    if (c.vendorIg) {
      $('#followHandle').textContent = '@' + c.vendorIg;
      const link = $('#followLink');
      link.href = H.igURL(c.vendorIg);
      link.textContent = `Follow @${c.vendorIg} ↗`;
      card.hidden = false;
    } else card.hidden = true;
    show('card');
  }
  $('#cardTabs').addEventListener('click', e => { const b = e.target.closest('.card-tab'); if (b) showCard(Number(b.dataset.i)); });
  $('#againBtn').addEventListener('click', () => { if (roundsLeft() > 0 && phase() === 'open') setupBox(); });
  $('#cardDoneBtn').addEventListener('click', () => show('welcome'));

  /* =========================================================
     7. Not now / closed / empty
     ========================================================= */
  function showInfo(kind) {
    const set = (eyebrow, title, lead) => { $('#infoEyebrow').textContent = eyebrow; $('#infoTitle').textContent = title; $('#infoLead').innerHTML = lead; };
    if (kind === 'before') set('Not open yet', `The gift table opens ${status ? H.fmtDayTime(status.opensAt) : 'soon'}!`, 'Santa Augies is still wrapping. Come back when ELiMAS starts and scan the code on the screen.');
    else if (kind === 'empty') set('The sack is empty', 'Every gift has found a home!', 'All of Santa Augies’ parcels have been given out. Thank you for coming to ELiMAS!');
    else if (kind === 'unknown') set('Hmm…', 'Can’t reach the gift table', 'Check your internet and try again in a moment.');
    else set('The gift table is closed', 'That’s a wrap for tonight!', 'Thank you for celebrating ELiMAS with us. Merry Christmas from ELi!');
    $('#infoCard').hidden = !finals().length;
    show('info');
  }
  $('#infoBack').addEventListener('click', () => show('welcome'));
  $('#infoCard').addEventListener('click', () => showCard());

  /* ---------- Santa's note ---------- */
  let noteThen = null;
  function note(title, text, then) {
    $('#noteTitle').textContent = title;
    $('#noteText').textContent = text;
    noteThen = then || null;
    $('#noteModal').hidden = false;
    H.santaHop($('#noteModal .modal-santa'));
    $('#noteBtn').focus();
  }
  $('#noteBtn').addEventListener('click', () => {
    $('#noteModal').hidden = true;
    const fn = noteThen; noteThen = null;
    if (fn) fn();
  });

  /* ---------- boot ---------- */
  H.fillSantas();
  H.buildLights($('#lights'));
  H.wireSoundButton($('#soundBtn'));
  buildBulbs();
  if (E.mode === 'practice') $('#practiceFlag').hidden = false;
  $('#brandLink').addEventListener('click', e => { e.preventDefault(); if (!spinning && !boxBusy) show('welcome'); });
  let resizeT = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => H.buildLights($('#lights')), 120); });

  async function boot() {
    readCode();
    show('welcome');
    await refreshStatus();
    const t = token();
    if (t) {
      try {
        const res = await E.me(t);
        if (res.ok) { player = res.player; if (finals().length) setLock(); }
        else forgetPlayer();
      } catch (e) { /* offline: try later */ }
    }
    renderWelcome();
    setInterval(refreshStatus, POLL_MS);
  }
  boot();
})();
