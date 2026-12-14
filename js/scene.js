/* =========================================================
   ELiMAS Scavenger Hunt · Santa Augies' village
   One wide SVG scene (2400 × 900) with ~17 hiding spots.
   Each round, 3 spots get a real ELi ornament (one from each
   part of the village) and a handful get decoys. The rest stay
   empty, so every player's hunt is different.
   ========================================================= */
(() => {
  'use strict';
  const W = 2400, H = 900;
  const INK = '#242423';

  /* ---------- hiding spots ----------
     zone: which third of the village (so the 3 ornaments are spread out)
     hang: length of string above the item (for things hanging from something)
     tilt: rotation in degrees
     hint: what Santa Augies says when you ask for help          */
  const SPOTS = {
    'tree-high':    { zone: 0, x: 270, y: 322, hang: 0, tilt: 8, hint: 'Look up high in the big Christmas tree!' },
    'tree':         { zone: 0, x: 231, y: 560, hang: 0, tilt: -6, hint: 'Have a proper look at the bottom of the big tree, love.' },
    'tree-behind':  { zone: 0, x: 382, y: 598, hang: 0, tilt: 14, hint: 'Something’s hiding just behind the big tree…' },
    'presents':     { zone: 0, x: 360, y: 600, hang: 0, tilt: -10, hint: 'Peek behind the presents under the tree.' },
    'snowman':      { zone: 0, x: 494, y: 580, hang: 0, tilt: -12, hint: 'The snowman is hiding something behind them!' },
    'snowman-hat':  { zone: 0, x: 560, y: 309, hang: 0, tilt: 6, hint: 'Check the top of the snowman’s hat!' },
    'window':       { zone: 0, x: 772, y: 538, hang: 0, tilt: 0, hint: 'Something’s glowing in the gingerbread house window…' },
    'roof':         { zone: 0, x: 790, y: 350, hang: 0, tilt: -30, hint: 'Count the sweeties on the gingerbread roof…' },
    'chimney':      { zone: 1, x: 985, y: 286, hang: 0, tilt: 8, hint: 'Something’s popping out of a chimney!' },
    'drift2':       { zone: 1, x: 1170, y: 704, hang: 0, tilt: 18, hint: 'Dig around the snow by the lamp post.' },
    'lamp':         { zone: 1, x: 1222, y: 484, hang: 30, tilt: 0, hint: 'Have a look at the lamp post.' },
    'stocking':     { zone: 1, x: 1430, y: 468, hang: 0, tilt: -8, hint: 'Check the stockings on my workshop!' },
    'sleigh':       { zone: 1, x: 0, y: 0, hang: 0, tilt: -6, moving: true, hint: 'Look up! Something’s flying across the sky…' },
    'mailbox':      { zone: 2, x: 1758, y: 522, hang: 0, tilt: 10, hint: 'Have you checked my post box?' },
    'pines':        { zone: 2, x: 1935, y: 572, hang: 0, tilt: -14, hint: 'Something’s tucked between the pine trees.' },
    'sack':         { zone: 2, x: 2228, y: 560, hang: 0, tilt: 6, hint: 'Peek inside the sack on the sled.' },
    'drift':        { zone: 2, x: 2335, y: 718, hang: 0, tilt: -16, hint: 'Dig around the snowdrift at the far end.' },
    'moon':         { zone: 2, x: 2140, y: 266, hang: 66, tilt: 0, hint: 'Even the moon is in on it tonight…' }
  };
  const IDS = Object.keys(SPOTS);

  // empty <g> placeholders, dropped into the scene at the right depth
  const slot = id => {
    const s = SPOTS[id];
    return `<g class="spot" id="spot-${id}" data-spot="${id}" transform="translate(${s.x} ${s.y}) rotate(${s.tilt})"></g>`;
  };

  /* ---------- little characters ---------- */
  function elf(tunic, skin, hat) {
    return `
      <g class="elf-body">
        <rect x="-12" y="-30" width="9" height="26" rx="3" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <rect x="3" y="-30" width="9" height="26" rx="3" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <path d="M-12,-22 h9 M-12,-14 h9 M3,-22 h9 M3,-14 h9" stroke="#C8202F" stroke-width="3"/>
        <path d="M-16,-2 q-2,-8 7,-8 h3 v8 Z M16,-2 q2,-8 -7,-8 h-3 v8 Z" fill="${INK}"/>
        <path d="M-20,-28 L-14,-66 H14 L20,-28 L13,-33 L6,-27 L0,-33 L-6,-27 L-13,-33 Z" fill="${tunic}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="-15" y="-50" width="30" height="7" fill="${INK}"/>
        <rect x="-4" y="-51" width="8" height="9" rx="1.5" fill="none" stroke="#E8B431" stroke-width="2.5"/>
        <path d="M-14,-62 q-10,8 -12,18" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"/>
        <path d="M-14,-62 q-10,8 -12,18" stroke="${tunic}" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M14,-62 q10,8 12,18" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"/>
        <path d="M14,-62 q10,8 12,18" stroke="${tunic}" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M-17,-80 L-26,-90 L-14,-86 Z M17,-80 L26,-90 L14,-86 Z" fill="${skin}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="0" cy="-80" r="16" fill="${skin}" stroke="${INK}" stroke-width="3.5"/>
        <circle cx="-6" cy="-81" r="2.2" fill="${INK}"/><circle cx="6" cy="-81" r="2.2" fill="${INK}"/>
        <path d="M-5,-74 q5,5 10,0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <circle cx="-10" cy="-75" r="3" fill="#E8766A" opacity=".6"/><circle cx="10" cy="-75" r="3" fill="#E8766A" opacity=".6"/>
        <path d="M-17,-88 C-14,-104 8,-112 26,-102 C20,-100 16,-96 15,-90 Z" fill="${hat}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-18" y="-92" width="36" height="8" rx="4" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
        <circle cx="28" cy="-101" r="5" fill="#F6D365" stroke="${INK}" stroke-width="2.5"/>
      </g>`;
  }
  const BUNNY = `
      <g class="bunny-body">
        <ellipse cx="0" cy="-16" rx="22" ry="16" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
        <circle cx="-22" cy="-20" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <circle cx="18" cy="-30" r="13" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
        <path d="M14,-40 C8,-62 14,-70 18,-64 C20,-58 20,-48 19,-41 Z M22,-41 C24,-62 32,-66 33,-58 C33,-52 29,-46 25,-40 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M16,-44 C13,-58 16,-62 17,-58 Z M25,-44 C27,-56 30,-58 30,-54 Z" fill="#F7B7C9"/>
        <circle cx="23" cy="-31" r="2.2" fill="${INK}"/>
        <circle cx="30" cy="-27" r="2.5" fill="#DE3054"/>
        <path d="M-8,-2 h10 M10,-2 h8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      </g>`;

  function sleigh() {
    const deer = (x, y, nose) => `
      <g transform="translate(${x} ${y})">
        <path d="M-24,4 l-4,22 M-12,6 l-2,22 M12,6 l2,22 M24,4 l5,20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="0" cy="0" rx="32" ry="15" fill="#A86F45" stroke="${INK}" stroke-width="3.5"/>
        <path d="M24,-6 L36,-22" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
        <path d="M24,-6 L36,-22" stroke="#A86F45" stroke-width="7" stroke-linecap="round"/>
        <circle cx="40" cy="-26" r="10" fill="#A86F45" stroke="${INK}" stroke-width="3.5"/>
        <path d="M36,-34 l-6,-14 M36,-40 l-8,-2 M44,-34 l4,-14 M45,-41 l7,-3" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="-24" r="${nose ? 5 : 3.5}" fill="${nose ? '#DE3054' : INK}" stroke="${INK}" stroke-width="2"/>
        <circle cx="41" cy="-29" r="2" fill="${INK}"/>
        <path d="M-32,-2 q-10,-4 -12,4" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M14,-12 q8,6 18,0" stroke="#C8202F" stroke-width="4" fill="none"/>
      </g>`;
    return `
      <g class="sleigh-fly">
        <g transform="translate(0 210)">
          <path d="M58,-14 L170,-16 M58,-8 L278,-24" stroke="${INK}" stroke-width="2.5"/>
          ${deer(170, -10, false)}
          ${deer(282, -22, true)}
          <rect x="-58" y="-54" width="34" height="30" rx="4" fill="#7340EA" stroke="${INK}" stroke-width="3"/>
          <path d="M-41,-54 v30" stroke="#F6D365" stroke-width="5"/>
          <rect x="16" y="-50" width="30" height="26" rx="4" fill="#23A094" stroke="${INK}" stroke-width="3"/>
          ${slot('sleigh')}
          <path d="M-78,-26 C-86,-26 -90,-18 -88,-8 L-82,14 H52 C64,14 70,4 70,-8 L70,-20 L-30,-20 L-42,-26 Z" fill="#C8202F" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M-80,-6 H66" stroke="#F6D365" stroke-width="5"/>
          <path d="M-60,14 v14 M40,14 v14" stroke="${INK}" stroke-width="4"/>
          <path d="M-96,24 C-104,24 -104,36 -92,36 H72 C86,36 92,26 92,16" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
          <path d="M-96,24 C-104,24 -104,36 -92,36 H72 C86,36 92,26 92,16" fill="none" stroke="#E8B431" stroke-width="4.5" stroke-linecap="round"/>
        </g>
      </g>`;
  }

  /* ---------- the scene ---------- */
  function sceneMarkup() {
    return `
<svg class="village-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#21164A"/>
      <stop offset=".45" stop-color="#3D2B7E"/>
      <stop offset=".78" stop-color="#6E68C6"/>
      <stop offset="1" stop-color="#B2BEF3"/>
    </linearGradient>
    <radialGradient id="vMoonGlow"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".55"/><stop offset="1" stop-color="#FFF3B0" stop-opacity="0"/></radialGradient>
    <radialGradient id="vWin"><stop offset="0" stop-color="#FFF6C9"/><stop offset=".7" stop-color="#FFD27A"/><stop offset="1" stop-color="#FF9E4A"/></radialGradient>
    <radialGradient id="vLamp"><stop offset="0" stop-color="#FFE58A" stop-opacity=".9"/><stop offset="1" stop-color="#FFE58A" stop-opacity="0"/></radialGradient>
    <mask id="vMoonCut"><rect x="2000" y="0" width="400" height="320" fill="#fff"/><circle cx="2188" cy="120" r="54" fill="#000"/></mask>
    <clipPath id="vWinL"><rect x="736" y="474" width="92" height="90" rx="6"/></clipPath>
  </defs>

  <!-- sky -->
  <rect width="${W}" height="${H}" fill="url(#vSky)"/>
  <g class="v-stars" id="vStars"></g>
  <circle cx="2160" cy="140" r="130" fill="url(#vMoonGlow)"/>
  <circle cx="2160" cy="140" r="62" fill="#FFF3B0" stroke="${INK}" stroke-width="4" mask="url(#vMoonCut)"/>
  ${slot('moon')}

  <!-- far hills -->
  <path d="M0,620 C160,520 320,540 470,600 C620,500 820,520 980,590 C1150,505 1350,525 1500,598 C1680,500 1890,520 2050,590 C2200,520 2320,540 2400,560 L2400,700 L0,700 Z" fill="#C9D3F7"/>
  <g fill="#6A5FB8" opacity=".55">
    <path d="M120,600 l22,-60 22,60 Z M180,590 l16,-44 16,44 Z M700,590 l20,-56 20,56 Z M760,600 l14,-40 14,40 Z M1330,590 l22,-60 22,60 Z M1600,585 l18,-50 18,50 Z M1660,596 l14,-38 14,38 Z M2240,580 l20,-54 20,54 Z"/>
  </g>
  <path d="M0,668 C200,640 420,672 640,656 C860,640 1080,676 1300,660 C1520,644 1760,672 1980,656 C2160,644 2300,660 2400,652 L2400,720 L0,720 Z" fill="#E3E9FC"/>

  <!-- the sleigh flies behind everything on the ground -->
  ${sleigh()}

  <!-- ground -->
  <path d="M0,650 C300,622 600,662 900,640 C1200,620 1500,660 1800,638 C2100,620 2250,646 2400,634 L2400,${H} L0,${H} Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M0,760 C260,740 520,770 800,752 C1100,736 1380,770 1700,750 C2000,734 2200,760 2400,748 L2400,${H} L0,${H} Z" fill="#EEF2FD"/>
  <g fill="#DCE4FB"><ellipse cx="620" cy="704" rx="10" ry="4"/><ellipse cx="650" cy="716" rx="10" ry="4"/><ellipse cx="682" cy="706" rx="10" ry="4"/><ellipse cx="712" cy="718" rx="10" ry="4"/><ellipse cx="1330" cy="724" rx="10" ry="4"/><ellipse cx="1362" cy="712" rx="10" ry="4"/><ellipse cx="1394" cy="726" rx="10" ry="4"/></g>

  <!-- ===== big Christmas tree ===== -->
  ${slot('tree-behind')}
  <use href="#sym-tree" x="40" y="110" width="360" height="540"/>
  ${slot('tree')}
  ${slot('tree-high')}
  ${slot('presents')}
  <g>
    <rect x="262" y="598" width="62" height="54" rx="5" fill="#C8202F" stroke="${INK}" stroke-width="4"/>
    <path d="M293,598 v54 M262,624 h62" stroke="#F6D365" stroke-width="7"/>
    <path d="M293,598 c-14,-16 -26,-8 -16,0 Z M293,598 c14,-16 26,-8 16,0 Z" fill="#F6D365" stroke="${INK}" stroke-width="3"/>
    <rect x="318" y="616" width="58" height="38" rx="5" fill="#7340EA" stroke="${INK}" stroke-width="4"/>
    <path d="M347,616 v38" stroke="#fff" stroke-width="6"/>
    <rect x="370" y="630" width="40" height="26" rx="4" fill="#23A094" stroke="${INK}" stroke-width="3.5"/>
    <path d="M390,630 v26" stroke="#DE3054" stroke-width="5"/>
  </g>

  <!-- ===== snowman ===== -->
  ${slot('snowman')}
  <g>
    <path d="M500,500 L448,452 M448,452 l-10,-6 M448,452 l-4,-12 M620,500 L672,454 M672,454 l10,-8 M672,454 l2,-12" stroke="#6B3A22" stroke-width="6" stroke-linecap="round"/>
    <circle cx="560" cy="610" r="68" fill="#fff" stroke="${INK}" stroke-width="5"/>
    <circle cx="560" cy="505" r="50" fill="#fff" stroke="${INK}" stroke-width="5"/>
    <circle cx="560" cy="425" r="38" fill="#fff" stroke="${INK}" stroke-width="5"/>
    <path d="M524,456 Q560,474 596,456 L600,470 Q560,488 520,470 Z" fill="#DE3054" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M574,470 l8,44 l14,-4 l-8,-38 Z" fill="#DE3054" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M580,504 l16,-4" stroke="#fff" stroke-width="3"/>
    <circle cx="560" cy="500" r="5" fill="${INK}"/><circle cx="560" cy="524" r="5" fill="${INK}"/><circle cx="560" cy="592" r="6" fill="${INK}"/>
    <circle cx="547" cy="416" r="4.5" fill="${INK}"/><circle cx="573" cy="416" r="4.5" fill="${INK}"/>
    <path d="M560,426 L590,434 L560,436 Z" fill="#FF611E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="${INK}"><circle cx="545" cy="443" r="2.5"/><circle cx="553" cy="447" r="2.5"/><circle cx="562" cy="448" r="2.5"/><circle cx="571" cy="446" r="2.5"/></g>
    <rect x="514" y="384" width="92" height="12" rx="4" fill="${INK}"/>
    <rect x="530" y="336" width="60" height="52" rx="4" fill="${INK}"/>
    <rect x="530" y="370" width="60" height="10" fill="#1E6B45"/>
    <use href="#sym-holly" x="572" y="358" width="30" height="20"/>
  </g>
  ${slot('snowman-hat')}

  <!-- ===== gingerbread house ===== -->
  ${slot('chimney')}
  <rect x="958" y="296" width="54" height="130" fill="#A85A28" stroke="${INK}" stroke-width="4"/>
  <path d="M948,300 h74 v14 q-6,8 -12,0 q-6,8 -12,0 q-6,8 -12,0 q-6,8 -12,0 q-6,8 -12,0 q-6,8 -12,0 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <g class="v-smoke"><circle cx="985" cy="268" r="14" fill="#fff" opacity=".8"/><circle cx="985" cy="268" r="14" fill="#fff" opacity=".8"/><circle cx="985" cy="268" r="14" fill="#fff" opacity=".8"/></g>
  <rect x="710" y="440" width="360" height="222" fill="#B5652B" stroke="${INK}" stroke-width="5"/>
  <g fill="#9C5422"><circle cx="740" cy="610" r="4"/><circle cx="1040" cy="600" r="4"/><circle cx="830" cy="470" r="3"/><circle cx="1000" cy="470" r="3"/><circle cx="960" cy="630" r="3"/></g>
  <path d="M672,446 L890,286 L1108,446 Z" fill="#8A4A22" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M672,446 L890,286 L1108,446 L1096,456 q-10,10 -20,0 q-10,10 -20,0 L890,312 L726,456 q-10,10 -20,0 q-10,10 -20,0 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <g stroke="${INK}" stroke-width="2.5">
    <circle cx="760" cy="404" r="9" fill="#DE3054"/><circle cx="828" cy="356" r="9" fill="#23A094"/>
    <circle cx="952" cy="356" r="9" fill="#F6D365"/><circle cx="1020" cy="404" r="9" fill="#7340EA"/>
    <circle cx="890" cy="330" r="9" fill="#FF611E"/><circle cx="890" cy="380" r="10" fill="#DE3054"/>
    <circle cx="845" cy="410" r="9" fill="#F6D365"/><circle cx="935" cy="410" r="9" fill="#23A094"/>
  </g>
  ${slot('roof')}
  <g class="v-bulbs" stroke="${INK}" stroke-width="2">
    <circle cx="724" cy="466" r="6" fill="#F1F333"/><circle cx="764" cy="470" r="6" fill="#DE3054"/><circle cx="804" cy="472" r="6" fill="#23A094"/>
    <circle cx="976" cy="472" r="6" fill="#F1F333"/><circle cx="1016" cy="470" r="6" fill="#DE3054"/><circle cx="1056" cy="466" r="6" fill="#23A094"/>
  </g>
  <rect x="736" y="474" width="92" height="90" rx="6" fill="url(#vWin)"/>
  <g clip-path="url(#vWinL)">${slot('window')}</g>
  <path d="M782,474 V564 M736,519 H828" stroke="#fff" stroke-width="8"/>
  <rect x="736" y="474" width="92" height="90" rx="6" fill="none" stroke="${INK}" stroke-width="4"/>
  <rect x="952" y="474" width="92" height="90" rx="6" fill="url(#vWin)" stroke="${INK}" stroke-width="4"/>
  <path d="M998,474 V564 M952,519 H1044" stroke="#fff" stroke-width="8"/>
  <path d="M850,662 V560 a40,40 0 0 1 80,0 V662 Z" fill="#DE3054" stroke="${INK}" stroke-width="4.5"/>
  <path d="M850,662 V560 a40,40 0 0 1 80,0 V662" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 9"/>
  <circle cx="914" cy="610" r="5" fill="#F6D365" stroke="${INK}" stroke-width="2.5"/>
  <use href="#sym-candy" x="814" y="590" width="34" height="72"/>
  <use href="#sym-candy" x="934" y="590" width="34" height="72"/>
  <g stroke="${INK}" stroke-width="3"><path d="M712,662 q14,-22 28,0 Z" fill="#23A094"/><path d="M1000,662 q14,-22 28,0 Z" fill="#DE3054"/><path d="M1036,662 q14,-22 28,0 Z" fill="#F6D365"/><path d="M748,662 q14,-22 28,0 Z" fill="#7340EA"/></g>

  <!-- ===== lamp post ===== -->
  <ellipse cx="1160" cy="380" rx="90" ry="90" fill="url(#vLamp)" class="v-lampglow"/>
  <rect x="1153" y="392" width="14" height="272" rx="4" fill="#3B3B3A" stroke="${INK}" stroke-width="3"/>
  <path d="M1153,420 l14,-14 M1153,460 l14,-14 M1153,500 l14,-14 M1153,540 l14,-14 M1153,580 l14,-14 M1153,620 l14,-14" stroke="#DE3054" stroke-width="5"/>
  <rect x="1140" y="654" width="40" height="14" rx="4" fill="#3B3B3A" stroke="${INK}" stroke-width="3"/>
  <path d="M1167,420 H1214 q10,0 10,10" fill="none" stroke="#3B3B3A" stroke-width="7" stroke-linecap="round"/>
  <path d="M1138,392 L1146,344 H1174 L1182,392 Z" fill="#FFE07A" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M1132,346 H1188 L1160,326 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M1134,392 H1186" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  <path d="M1130,342 C1140,330 1180,330 1190,342" fill="#fff" stroke="${INK}" stroke-width="3"/>
  ${slot('lamp')}
  ${slot('drift2')}
  <path d="M1066,738 C1096,690 1244,690 1274,738 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M1100,730 C1130,712 1200,712 1236,730" fill="none" stroke="#DCE4FB" stroke-width="6" stroke-linecap="round"/>

  <!-- ===== Santa Augies' workshop ===== -->
  <rect x="1290" y="455" width="390" height="207" fill="#F7B7C9" stroke="${INK}" stroke-width="5"/>
  <path d="M1290,500 H1680 M1290,545 H1680 M1290,590 H1680 M1290,635 H1680" stroke="#EE9DB4" stroke-width="3"/>
  <path d="M1262,468 L1485,300 L1708,468 Z" fill="#C8202F" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M1262,468 L1485,300 L1708,468 L1694,478 l-6,22 -6,-20 -16,4 -6,18 -6,-20 L1485,326 L1310,458 l-6,20 -6,-20 -16,4 -6,24 -6,-22 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="1485" cy="400" r="40" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <image href="assets/gallery/stamp.svg" x="1451" y="366" width="68" height="68"/>
  <path d="M1290,476 Q1340,500 1385,478 Q1430,500 1485,480 Q1540,500 1585,478 Q1630,500 1680,476" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
  <path d="M1290,476 Q1340,500 1385,478 Q1430,500 1485,480 Q1540,500 1585,478 Q1630,500 1680,476" fill="none" stroke="#1E6B45" stroke-width="9" stroke-linecap="round"/>
  <g class="v-bulbs" stroke="${INK}" stroke-width="2">
    <circle cx="1338" cy="492" r="5.5" fill="#F1F333"/><circle cx="1436" cy="492" r="5.5" fill="#DE3054"/><circle cx="1536" cy="492" r="5.5" fill="#F1F333"/><circle cx="1636" cy="492" r="5.5" fill="#DE3054"/>
  </g>
  <rect x="1318" y="508" width="90" height="80" rx="6" fill="url(#vWin)" stroke="${INK}" stroke-width="4"/>
  <path d="M1318,512 q20,30 4,72 M1408,512 q-20,30 -4,72" fill="none" stroke="#DE3054" stroke-width="10"/>
  <path d="M1363,508 V588 M1318,548 H1408" stroke="#fff" stroke-width="6"/>
  <rect x="1562" y="508" width="90" height="80" rx="6" fill="url(#vWin)" stroke="${INK}" stroke-width="4"/>
  <path d="M1562,512 q20,30 4,72 M1652,512 q-20,30 -4,72" fill="none" stroke="#DE3054" stroke-width="10"/>
  <path d="M1607,508 V588 M1562,548 H1652" stroke="#fff" stroke-width="6"/>
  <rect x="1448" y="540" width="74" height="122" rx="6" fill="#1E6B45" stroke="${INK}" stroke-width="4.5"/>
  <circle cx="1485" cy="580" r="16" fill="none" stroke="${INK}" stroke-width="12"/>
  <circle cx="1485" cy="580" r="16" fill="none" stroke="#2E8B57" stroke-width="8"/>
  <circle cx="1485" cy="596" r="4" fill="#C8202F" stroke="${INK}" stroke-width="2"/>
  <circle cx="1510" cy="616" r="4.5" fill="#E8B431" stroke="${INK}" stroke-width="2"/>
  ${slot('stocking')}
  <g>
    <path d="M1416,486 h30 v12 h-30 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <path d="M1418,498 h26 v34 q0,10 10,14 q6,10 -4,14 l-26,-6 q-8,-4 -6,-14 Z" fill="#C8202F" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M1529,486 h30 v12 h-30 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <path d="M1531,498 h26 v34 q0,10 10,14 q6,10 -4,14 l-26,-6 q-8,-4 -6,-14 Z" fill="#1E6B45" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M1536,510 h16 M1536,520 h16" stroke="#fff" stroke-width="3"/>
  </g>

  <!-- post box -->
  ${slot('mailbox')}
  <rect x="1740" y="560" width="12" height="104" fill="#6B3A22" stroke="${INK}" stroke-width="3"/>
  <path d="M1702,568 V538 a22,22 0 0 1 22,-22 H1770 a22,22 0 0 1 22,22 V568 Z" fill="#C8202F" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <rect x="1712" y="536" width="36" height="8" rx="3" fill="${INK}"/>
  <path d="M1792,546 h14 v-26 h16 v12 h-16" fill="#F6D365" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <text x="1748" y="562" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Space Grotesk, Segoe UI, sans-serif">POST</text>

  <!-- ===== pine trees ===== -->
  <use href="#sym-pine" x="1815" y="400" width="160" height="256"/>
  ${slot('pines')}
  <use href="#sym-pine" x="1905" y="360" width="190" height="304"/>

  <!-- ===== sled with Santa Augies' sack ===== -->
  ${slot('sack')}
  <path d="M2186,566 C2150,600 2150,650 2166,662 H2296 C2312,650 2310,600 2272,566 Z" fill="#D9A86C" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M2180,574 C2210,586 2250,586 2280,574" fill="none" stroke="#C8202F" stroke-width="6" stroke-linecap="round"/>
  <path d="M2190,612 q10,-6 18,0 M2240,632 q10,-6 18,0" stroke="#B8844A" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M2112,658 H2324 L2316,690 H2124 Z" fill="#C8202F" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M2118,670 H2320" stroke="#F6D365" stroke-width="5"/>
  <path d="M2140,690 v18 M2296,690 v18" stroke="${INK}" stroke-width="4"/>
  <path d="M2096,700 C2086,700 2086,716 2100,716 H2330 C2346,716 2352,704 2350,692" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M2096,700 C2086,700 2086,716 2100,716 H2330 C2346,716 2352,704 2350,692" fill="none" stroke="#E8B431" stroke-width="5" stroke-linecap="round"/>

  <!-- snowdrift at the far end -->
  ${slot('drift')}
  <path d="M2240,764 C2280,698 2400,694 2440,764 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>

  <!-- ===== movers (just for fun, never clickable) ===== -->
  <g class="mover" transform="translate(470 808)"><g class="walk" style="--d:460px;--t:28s">${elf('#DE3054', '#8D5A3B', '#1E6B45')}</g></g>
  <g class="mover" transform="translate(1290 826)"><g class="walk" style="--d:560px;--t:34s;animation-delay:-12s">${elf('#F7B7C9', '#E0A07A', '#C8202F')}</g></g>
  <g class="mover" transform="translate(940 772)"><g class="walk hop" style="--d:330px;--t:20s;animation-delay:-5s">${BUNNY}</g></g>
  <g class="mover" transform="translate(1860 790)"><g class="walk hop" style="--d:300px;--t:24s;animation-delay:-15s">${BUNNY}</g></g>
  <g class="mover" transform="translate(150 840)"><g class="walk" style="--d:240px;--t:22s;animation-delay:-3s">${elf('#7340EA', '#C68B59', '#DE3054')}</g></g>

  <!-- front snow lip -->
  <path d="M0,872 C200,850 420,878 640,862 C900,846 1160,880 1420,860 C1700,842 1980,876 2400,856 L2400,${H} L0,${H} Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
</svg>`;
  }

  /* ---------- what goes in a spot ---------- */
  const DECOYS = [
    s => `<use href="#sym-bauble" x="-20" y="-26" width="40" height="52" style="color:${s}"/>`,
    () => `<use href="#gift-box" x="-26" y="-28" width="52" height="52"/>`,
    () => `<use href="#sym-candy" x="-14" y="-22" width="28" height="44"/>`,
    s => `<use href="#sym-bauble" x="-20" y="-26" width="40" height="52" style="color:${s}"/>`
  ];
  const DECOY_COLS = ['#7340EA', '#23A094', '#E8B431', '#90A8ED', '#FFFFFF', '#FF611E'];
  const hangLine = len => (len ? `<path d="M0,${-34 - len} V-36" stroke="${INK}" stroke-width="2.5"/>` : '');

  function ornamentMarkup(id) {
    return `<g class="spot-item is-orn" data-spot="${id}" role="button" tabindex="0" aria-label="Something sparkly">
      <circle class="hit" r="48"/>${hangLine(SPOTS[id].hang)}
      <use class="orn" href="#orn-eli" x="-27" y="-34" width="54" height="68"/>
    </g>`;
  }
  function decoyMarkup(id, kind, col) {
    return `<g class="spot-item is-decoy" data-spot="${id}" role="button" tabindex="0" aria-label="Something sparkly">
      <circle class="hit" r="44"/>${hangLine(SPOTS[id].hang)}
      ${DECOYS[kind](col)}
    </g>`;
  }

  /* ---------- public bits ---------- */
  let svg = null;

  function addStars() {
    const g = svg.querySelector('#vStars');
    let out = '';
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 60; i++) {
      const x = rnd() * W, y = 20 + rnd() * 420;
      if (x > 2020 && x < 2300 && y < 280) continue; // keep the moon clear
      const r = 1.2 + rnd() * 2.6;
      out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff" style="animation-delay:${(rnd() * 3).toFixed(2)}s"/>`;
    }
    out += [[300, 90], [880, 150], [1500, 70], [1820, 200], [640, 260]].map(([x, y], i) =>
      `<use href="#sym-sparkle" x="${x}" y="${y}" width="${22 + (i % 2) * 8}" height="${22 + (i % 2) * 8}" style="color:#F1F333;animation-delay:${i * .6}s" class="v-twinkle"/>`).join('');
    g.innerHTML = out;
  }

  const Village = {
    W, H, SPOTS, IDS,
    mount(host) {
      host.innerHTML = sceneMarkup();
      svg = host.querySelector('svg');
      addStars();
      return svg;
    },
    // choose a fresh layout: one ornament from each third of the village, plus decoys
    pickLayout(needed = 3, decoyCount = 7) {
      const zones = [0, 1, 2].map(z => IDS.filter(id => SPOTS[id].zone === z));
      const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
      const zoneOrder = shuffle([0, 1, 2]);
      const orn = [];
      for (let i = 0; i < needed; i++) {
        const pool = shuffle(zones[zoneOrder[i % 3]].filter(id => !orn.includes(id)));
        if (pool.length) orn.push(pool[0]);
      }
      const rest = shuffle(IDS.filter(id => !orn.includes(id)));
      const decoys = rest.slice(0, decoyCount).map(id => ({
        id, kind: Math.floor(Math.random() * DECOYS.length), col: DECOY_COLS[Math.floor(Math.random() * DECOY_COLS.length)]
      }));
      return { orn, decoys };
    },
    // fill the spots for this round; `gone` = spots already tapped
    apply(layout, gone = []) {
      if (!svg) return;
      svg.querySelectorAll('.spot').forEach(g => { g.innerHTML = ''; g.classList.remove('hinting'); });
      layout.orn.forEach(id => {
        if (gone.includes(id)) return;
        const g = svg.querySelector('#spot-' + id);
        if (g) g.innerHTML = ornamentMarkup(id);
      });
      layout.decoys.forEach(d => {
        if (gone.includes(d.id)) return;
        const g = svg.querySelector('#spot-' + d.id);
        if (g) g.innerHTML = decoyMarkup(d.id, d.kind, d.col);
      });
    },
    clear(id) {
      const g = svg && svg.querySelector('#spot-' + id);
      if (g) { g.innerHTML = ''; g.classList.remove('hinting'); }
    },
    hint(id, on = true) {
      svg && svg.querySelectorAll('.spot.hinting').forEach(g => g.classList.remove('hinting'));
      const g = svg && svg.querySelector('#spot-' + id);
      if (g && on) g.classList.add('hinting');
    },
    // where a spot currently is, in page pixels (handles the flying sleigh too)
    spotRect(id) {
      const g = svg && svg.querySelector('#spot-' + id);
      return g ? g.getBoundingClientRect() : null;
    }
  };
  window.Village = Village;
})();
