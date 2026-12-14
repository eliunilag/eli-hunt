/* =========================================================
   ELiMAS Scavenger Hunt · shared bits
   Helpers, gift stickers, sound, Santa Augies, lights, confetti.
   Used by the game (index.html) and Elf HQ (admin.html).
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduceMotion ? Math.min(ms, 200) : ms));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const C = {
    red: '#C8202F', raspberry: '#DE3054', pine: '#1E6B45', holly: '#2E8B57',
    gold: '#E8B431', goldSoft: '#F6D365', teal: '#23A094', lemon: '#F1F333',
    orange: '#FF611E', purple: '#7340EA', peri: '#90A8ED', ink: '#242423', white: '#FFFFFF',
    cream: '#FFF8EE', blush: '#FFF1F3', blushLine: '#F8D6DE'
  };

  /* ---------- time (everything is shown in Lagos time) ---------- */
  const TZ = 'Africa/Lagos';
  function fmtWhen(iso, opts) {
    try { return new Date(iso).toLocaleString('en-GB', Object.assign({ timeZone: TZ }, opts)); }
    catch (e) { return new Date(iso).toLocaleString(); }
  }
  // "Wed 16 Dec, 5pm"
  function fmtDayTime(iso) {
    const day = fmtWhen(iso, { weekday: 'short', day: 'numeric', month: 'short' });
    return `${day}, ${fmtTime(iso)}`;
  }
  // "5pm" / "5:30pm"
  function fmtTime(iso) {
    const t = fmtWhen(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s/g, '').toLowerCase();
    return t.replace(':00', '');
  }
  function fmtCountdown(ms) {
    if (ms <= 0) return 'now';
    const m = Math.floor(ms / 60000);
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    if (d) return `${d}d ${h}h ${mm}m`;
    if (h) return `${h}h ${mm}m`;
    const s = Math.floor((ms % 60000) / 1000);
    return `${mm}m ${String(s).padStart(2, '0')}s`;
  }

  /* ---------- gift stickers ---------- */
  const ICONS = [
    { id: 'perfume-oil', label: 'Perfume oil' },
    { id: 'fragrance', label: 'Fragrance' },
    { id: 'dress', label: 'Dress' },
    { id: 'headband', label: 'Headband' },
    { id: 'notebook', label: 'Jotter' },
    { id: 'pen', label: 'Pen' },
    { id: 'sticker', label: 'Stickers' },
    { id: 'mug', label: 'Mug' },
    { id: 'candle', label: 'Candle' },
    { id: 'tote', label: 'Tote bag' },
    { id: 'lipgloss', label: 'Lip gloss' },
    { id: 'candy', label: 'Sweets' },
    { id: 'jewel', label: 'Jewellery' },
    { id: 'box', label: 'Surprise' }
  ];
  const ICON_IDS = ICONS.map(i => i.id);
  // most specific objects first, so "Scented candle" is a candle, not a perfume
  const ICON_RULES = [
    [/candle/, 'candle'],
    [/\bmugs?\b|\bcups?\b|tumbler|flask/, 'mug'],
    [/\blip|gloss|balm|make.?up/, 'lipgloss'],
    [/\brings?\b|earring|necklace|bracelet|jewel|anklet/, 'jewel'],
    [/jotter|note ?book|journal|diary|\bbooks?\b|planner/, 'notebook'],
    [/\bpens?\b|pencil|marker/, 'pen'],
    [/sticker/, 'sticker'],
    [/head ?band|scrunch|hair|bonnet|\bclips?\b/, 'headband'],
    [/dress|gown|skirt|\btops?\b|shirt|cloth|wear/, 'dress'],
    [/\boils?\b|roll.?on|attar/, 'perfume-oil'],
    [/perfume|fragrance|scent|mist|spray|cologne|splash/, 'fragrance'],
    [/tote|\bbags?\b|pouch|purse/, 'tote'],
    [/chocolate|sweet|candy|snack|cookie/, 'candy']
  ];
  const guessIcon = name => {
    const n = String(name).toLowerCase();
    const hit = ICON_RULES.find(([re]) => re.test(n));
    return hit ? hit[1] : 'box';
  };
  const safeIcon = id => (ICON_IDS.includes(id) ? id : 'box');
  const iconSVG = (id, cls = 'gift-sticker') =>
    `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><use href="#gift-${safeIcon(id)}"/></svg>`;

  /* ---------- socials ---------- */
  const cleanHandle = v => String(v || '').trim()
    .replace(/^https?:\/\/(www\.)?(instagram\.com|x\.com|twitter\.com|tiktok\.com)\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?#].*$/, '')
    .replace(/[^A-Za-z0-9._]/g, '')
    .slice(0, 30);
  const SOCIAL = {
    instagram: { label: 'Instagram', icon: 'sym-insta', url: h => `https://www.instagram.com/${encodeURIComponent(h)}/` },
    x: { label: 'X', icon: 'sym-x', url: h => `https://x.com/${encodeURIComponent(h)}` },
    tiktok: { label: 'TikTok', icon: 'sym-tiktok', url: h => `https://www.tiktok.com/@${encodeURIComponent(h)}` },
    linkedin: { label: 'LinkedIn', icon: 'sym-linkedin', url: () => '' },
    other: { label: 'the web', icon: 'sym-link', url: () => '' }
  };
  const socialOf = p => SOCIAL[p] || SOCIAL.other;
  const igURL = h => SOCIAL.instagram.url(h);
  // only ever send people to a proper web link
  const safeURL = u => {
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; }
  };

  /* ---------- sound (synthesised, no files needed) ---------- */
  const MUTE_KEY = 'eli-hunt-muted';
  const Sound = (() => {
    let ctx = null;
    let muted = localStorage.getItem(MUTE_KEY) === '1';
    function ac() {
      if (muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(freq, start, dur, type = 'sine', vol = .15) {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      const t = c.currentTime + start;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + dur + .05);
    }
    function noise(start, dur, vol = .2, freq = 2000, q = 1) {
      const c = ac(); if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.value = vol;
      src.connect(f).connect(g).connect(c.destination);
      src.start(c.currentTime + start);
    }
    return {
      get muted() { return muted; },
      setMuted(v) { muted = !!v; try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ } },
      tick() { tone(1900, 0, .035, 'square', .03); },
      rattle() { for (let i = 0; i < 5; i++) noise(i * .075, .06, .12, 2600 + Math.random() * 800, 3); },
      knock() { [0, .16, .32].forEach(t => { noise(t, .09, .5, 220, 2); tone(110, t, .1, 'sine', .2); }); },
      bells() { for (let i = 0; i < 10; i++) tone(1800 + Math.random() * 1400, i * .055, .4, 'sine', .05); },
      whoosh() { noise(0, .6, .18, 700, .6); },
      pop() { noise(0, .3, .45, 1100, .8); tone(520, 0, .25, 'triangle', .14); tone(780, .06, .3, 'triangle', .1); },
      chime() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i * .085, .9, 'triangle', .09)); },
      fanfare() { [523.3, 659.3, 784, 1046.5, 784, 1046.5].forEach((f, i) => tone(f, i * .11, .5, 'triangle', .1)); },
      ho() { [392, 349.2, 311.1].forEach((f, i) => tone(f, i * .2, .18, 'triangle', .1)); },
      boop() { tone(330, 0, .14, 'triangle', .1); tone(247, .1, .2, 'triangle', .09); },
      twinkle() { [1568, 2093, 2637].forEach((f, i) => tone(f, i * .06, .35, 'sine', .06)); },
      buzz() { tone(150, 0, .25, 'sawtooth', .06); tone(140, .12, .25, 'sawtooth', .06); }
    };
  })();

  function wireSoundButton(btn) {
    if (!btn) return;
    const paint = () => {
      btn.classList.toggle('muted', Sound.muted);
      btn.setAttribute('aria-pressed', String(Sound.muted));
      btn.setAttribute('aria-label', Sound.muted ? 'Turn sound on' : 'Turn sound off');
    };
    btn.addEventListener('click', () => {
      Sound.setMuted(!Sound.muted);
      paint();
      if (!Sound.muted) Sound.chime();
    });
    paint();
  }

  /* ---------- Santa Augies (drawn once, reused) ---------- */
  const SKIN = '#C68B59', HAIR = '#2B1A12';
  const SANTA_SVG = `
<svg class="santa" viewBox="0 0 200 260" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <g class="santa-bob">
    <g class="santa-sack">
      <rect x="14" y="128" width="22" height="22" rx="3" transform="rotate(-12 25 139)" fill="${C.teal}" stroke="${C.ink}" stroke-width="3"/>
      <rect x="32" y="120" width="22" height="28" rx="3" transform="rotate(10 43 134)" fill="${C.purple}" stroke="${C.ink}" stroke-width="3"/>
      <path d="M43,120 v28" stroke="${C.goldSoft}" stroke-width="4" transform="rotate(10 43 134)"/>
      <path d="M10,250 C0,214 8,176 28,162 L22,150 C34,144 50,144 58,150 L50,162 C70,176 78,214 68,250 Z" fill="#D9A86C" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M24,160 C36,166 46,166 54,160" fill="none" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>
      <path d="M20,204 q8,-6 14,0 M44,224 q8,-6 14,0 M28,238 q6,-4 10,0" stroke="#B8844A" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    <rect x="72" y="232" width="24" height="20" rx="8" fill="${C.ink}"/>
    <rect x="104" y="232" width="24" height="20" rx="8" fill="${C.ink}"/>
    <path d="M46,238 C54,204 64,170 80,146 L120,146 C136,170 146,204 154,238 Z" fill="${C.red}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M72,200 C70,214 68,224 66,232 M128,200 C130,214 132,224 134,232" stroke="#9E1B2A" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>
    <rect x="38" y="224" width="124" height="20" rx="10" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
    <rect x="68" y="178" width="64" height="12" rx="3" fill="${C.ink}"/>
    <rect x="89" y="174" width="22" height="20" rx="4" fill="none" stroke="${C.gold}" stroke-width="4"/>
    <circle cx="100" cy="162" r="4" fill="${C.goldSoft}" stroke="${C.ink}" stroke-width="2"/>
    <circle cx="100" cy="206" r="4" fill="${C.goldSoft}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M80,156 C64,160 52,164 44,168" fill="none" stroke="${C.ink}" stroke-width="26" stroke-linecap="round"/>
    <path d="M80,156 C64,160 52,164 44,168" fill="none" stroke="${C.red}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="40" cy="166" r="11" fill="${C.pine}" stroke="${C.ink}" stroke-width="4"/>
    <g class="santa-arm">
      <path d="M124,154 C144,146 156,128 160,108" fill="none" stroke="${C.ink}" stroke-width="26" stroke-linecap="round"/>
      <path d="M124,154 C144,146 156,128 160,108" fill="none" stroke="${C.red}" stroke-width="18" stroke-linecap="round"/>
      <ellipse cx="160" cy="106" rx="14" ry="8" fill="#fff" stroke="${C.ink}" stroke-width="4" transform="rotate(-10 160 106)"/>
      <circle cx="162" cy="90" r="12" fill="${C.pine}" stroke="${C.ink}" stroke-width="4"/>
      <circle cx="150" cy="91" r="5" fill="${C.pine}" stroke="${C.ink}" stroke-width="3"/>
    </g>
    <g fill="${HAIR}" stroke="${C.ink}" stroke-width="4">
      <circle cx="100" cy="62" r="18"/><circle cx="76" cy="66" r="16"/><circle cx="124" cy="66" r="16"/>
      <circle cx="62" cy="86" r="18"/><circle cx="138" cy="86" r="18"/>
      <circle cx="58" cy="108" r="17"/><circle cx="142" cy="108" r="17"/>
      <circle cx="66" cy="130" r="15"/><circle cx="134" cy="130" r="15"/>
    </g>
    <rect x="90" y="124" width="20" height="24" fill="${SKIN}" stroke="${C.ink}" stroke-width="4"/>
    <ellipse cx="100" cy="148" rx="26" ry="9" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
    <circle cx="100" cy="100" r="32" fill="${SKIN}" stroke="${C.ink}" stroke-width="5"/>
    <circle cx="70" cy="116" r="7" fill="none" stroke="${C.gold}" stroke-width="3.5"/>
    <circle cx="130" cy="116" r="7" fill="none" stroke="${C.gold}" stroke-width="3.5"/>
    <circle cx="82" cy="110" r="7" fill="#E8766A" opacity=".55"/>
    <circle cx="118" cy="110" r="7" fill="#E8766A" opacity=".55"/>
    <path d="M82,87 q7,-5 14,-2 M104,85 q7,-3 14,2" stroke="${HAIR}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M84,99 q6,-7 12,0 M104,99 q6,-7 12,0" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M84,99 l-4,-2.5 M116,99 l4,-2.5" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M100,101 q4,4 0,8" stroke="#8A5A35" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M89,114 Q100,128 111,114 Z" fill="${C.red}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M66,72 C68,40 98,22 126,30 C144,36 156,54 160,76 L148,80 C144,66 138,58 130,56 C134,62 134,66 132,70 Z" fill="${C.red}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="60" y="62" width="80" height="19" rx="9.5" fill="#fff" stroke="${C.ink}" stroke-width="4.5"/>
    <use href="#sym-holly" x="58" y="52" width="32" height="22"/>
    <circle cx="157" cy="82" r="11" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
  </g>
</svg>`;
  function fillSantas(root = document) { $$('.santa-slot', root).forEach(el => { el.innerHTML = SANTA_SVG; }); }
  function santaHop(slot) {
    const s = slot && $('.santa', slot);
    if (!s) return;
    s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop');
  }

  /* ---------- header: fairy lights ---------- */
  function buildLights(host) {
    if (!host) return;
    const w = Math.max(320, host.clientWidth);
    const gap = 58;
    const n = Math.ceil(w / gap) + 1;
    const cols = [C.red, C.gold, C.pine, C.raspberry, C.teal, C.goldSoft, C.purple, C.orange];
    let wire = 'M0,4';
    let bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * gap, xm = x0 + gap / 2, x1 = x0 + gap;
      wire += ` Q${xm},20 ${x1},4`;
      bulbs += `<g class="bulb" style="--d:${((i * 0.37) % 2.4).toFixed(2)}s" transform="translate(${xm},12) rotate(${i % 2 ? 8 : -8})">
        <rect x="-3.5" y="-1" width="7" height="6" rx="1.5" fill="${C.ink}"/>
        <path d="M0,4 C-7.5,9 -6.5,22 0,24 C6.5,22 7.5,9 0,4Z" fill="${cols[i % cols.length]}" stroke="${C.ink}" stroke-width="2"/>
        <path d="M-2.5,10 Q-3,15 -1.5,18" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      </g>`;
    }
    host.innerHTML = `<svg width="${w}" height="40" viewBox="0 0 ${w} 40"><path d="${wire}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>${bulbs}</svg>`;
  }

  /* ---------- confetti + star bursts ---------- */
  function confetti(count = 110) {
    if (reduceMotion) return;
    let host = $('#confetti');
    if (!host) {
      host = document.createElement('div');
      host.className = 'confetti'; host.id = 'confetti'; host.setAttribute('aria-hidden', 'true');
      document.body.appendChild(host);
    }
    const cols = [C.red, C.gold, C.goldSoft, C.pine, C.raspberry, C.teal, C.white, C.lemon];
    const kinds = ['cf-star', 'cf-dot', 'cf-strip', 'cf-star'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.className = 'cf ' + pickOne(kinds);
      p.style.left = (Math.random() * 100).toFixed(2) + '%';
      p.style.background = pickOne(cols);
      p.style.setProperty('--x', (Math.random() * 200 - 100).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 1000 - 500).toFixed(0) + 'deg');
      p.style.animationDuration = (2.3 + Math.random() * 1.8).toFixed(2) + 's';
      p.style.animationDelay = (Math.random() * .6).toFixed(2) + 's';
      host.appendChild(p);
      setTimeout(() => p.remove(), 5000);
    }
  }
  function starBurst(host, count = 54, spread = 1) {
    if (reduceMotion || !host) return;
    const cols = [C.red, C.gold, C.goldSoft, C.orange, C.raspberry, C.lemon, C.white];
    for (let i = 0; i < count; i++) {
      const s = document.createElement('i');
      s.className = 'spark ' + (i % 3 === 0 ? 'spark-dot' : 'spark-star');
      const ang = (-90 + (Math.random() * 160 - 80)) * Math.PI / 180;
      const dist = (110 + Math.random() * 240) * spread;
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(0) + 'px');
      s.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      s.style.setProperty('--s', (.6 + Math.random() * 1).toFixed(2));
      s.style.background = pickOne(cols);
      s.style.animationDelay = (Math.random() * .18).toFixed(2) + 's';
      host.appendChild(s);
      setTimeout(() => s.remove(), 1800);
    }
  }

  window.Hunt = {
    $, $$, reduceMotion, wait, esc, pickOne, plural, shuffle, C,
    TZ, fmtWhen, fmtDayTime, fmtTime, fmtCountdown,
    ICONS, guessIcon, safeIcon, iconSVG,
    cleanHandle, SOCIAL, socialOf, igURL, safeURL,
    Sound, wireSoundButton,
    SANTA_SVG, fillSantas, santaHop,
    buildLights, confetti, starBurst
  };
})();
