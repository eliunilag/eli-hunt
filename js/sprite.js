/* =========================================================
   ELiMAS Scavenger Hunt · shared SVG stickers
   Injected once at the top of <body> so every page (and the
   downloadable card) can reuse them with <use href="#...">.
   ========================================================= */
(() => {
  'use strict';
  const SPRITE = `
<svg class="sprite" id="sprite" width="0" height="0" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="gLanternGlow">
      <stop offset="0" stop-color="#FFE58A" stop-opacity=".95"/>
      <stop offset="1" stop-color="#FFE58A" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <symbol id="sym-bow" viewBox="0 0 60 44">
    <path d="M27,22 L18,42 L24,40 L30,24Z M33,22 L42,42 L36,40 L30,24Z" fill="#C8202F" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30,20 C18,4 4,8 8,20 C4,32 18,34 30,20Z M30,20 C42,4 56,8 52,20 C56,32 42,34 30,20Z" fill="#C8202F" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="30" cy="20" r="5" fill="#9E1B2A" stroke="#242423" stroke-width="2.5"/>
  </symbol>

  <symbol id="sym-holly" viewBox="0 0 60 40">
    <path d="M30,22 C22,10 10,10 4,4 C6,10 2,14 6,18 C2,22 8,26 6,30 C14,28 22,30 30,22Z" fill="#2E8B57" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30,22 C38,10 50,10 56,4 C54,10 58,14 54,18 C58,22 52,26 54,30 C46,28 38,30 30,22Z" fill="#1E6B45" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="25" cy="24" r="5" fill="#C8202F" stroke="#242423" stroke-width="2"/>
    <circle cx="35" cy="24" r="5" fill="#DE3054" stroke="#242423" stroke-width="2"/>
    <circle cx="30" cy="31" r="5" fill="#C8202F" stroke="#242423" stroke-width="2"/>
  </symbol>

  <symbol id="sym-flake" viewBox="-20 -20 40 40">
    <g stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M0,-17V17M-14.7,-8.5L14.7,8.5M-14.7,8.5L14.7,-8.5"/>
      <path d="M-4,-13L0,-9L4,-13M-4,13L0,9L4,13M-13.6,-2.5L-9,-4.8L-9.8,-10M13.6,2.5L9,4.8L9.8,10M-13.6,2.5L-9,4.8L-9.8,10M13.6,-2.5L9,-4.8L9.8,-10"/>
    </g>
  </symbol>

  <symbol id="sym-sparkle" viewBox="-20 -20 40 40">
    <path d="M0,-18 C2,-6 6,-2 18,0 C6,2 2,6 0,18 C-2,6 -6,2 -18,0 C-6,-2 -2,-6 0,-18Z" fill="currentColor" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
  </symbol>

  <symbol id="sym-bauble" viewBox="0 0 40 52">
    <path d="M20,0 V8" stroke="#242423" stroke-width="2.5"/>
    <rect x="13" y="7" width="14" height="8" rx="2" fill="#E8B431" stroke="#242423" stroke-width="2.5"/>
    <circle cx="20" cy="32" r="17" fill="currentColor" stroke="#242423" stroke-width="3"/>
    <path d="M6,30 Q20,38 34,30" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>
    <path d="M11,24 Q13,19 18,18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  </symbol>

  <symbol id="sym-candy" viewBox="0 0 46 64">
    <path d="M14,60 V22 A10,10 0 0 1 34,22 V27" fill="none" stroke="#242423" stroke-width="14" stroke-linecap="round"/>
    <path d="M14,60 V22 A10,10 0 0 1 34,22 V27" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
    <path d="M14,60 V22 A10,10 0 0 1 34,22 V27" fill="none" stroke="#C8202F" stroke-width="8" stroke-dasharray="5 6"/>
  </symbol>

  <!-- the thing everyone is hunting for: Santa Augies' ELi ornament -->
  <symbol id="orn-eli" viewBox="-32 -40 64 80">
    <circle cx="0" cy="-33" r="4.5" fill="none" stroke="#242423" stroke-width="2.5"/>
    <rect x="-9" y="-30" width="18" height="11" rx="2.5" fill="#E8B431" stroke="#242423" stroke-width="2.5"/>
    <path d="M-4.5,-27 v5 M0,-27 v5 M4.5,-27 v5" stroke="#B8861B" stroke-width="1.6"/>
    <circle cx="0" cy="6" r="26" fill="#DE3054" stroke="#242423" stroke-width="3.5"/>
    <path d="M-25,1 Q0,13 25,1" fill="none" stroke="#F6D365" stroke-width="5"/>
    <text x="0" y="25" text-anchor="middle" font-family="Nighty, 'Cooper Black', Georgia, serif" font-size="16" fill="#fff" stroke="#242423" stroke-width=".5">ELi</text>
    <path d="M-16,-8 Q-13,-15 -5,-16" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>
    <path d="M16,-16 l1.6,4 4,1.6 -4,1.6 -1.6,4 -1.6,-4 -4,-1.6 4,-1.6z" fill="#F1F333" stroke="#242423" stroke-width="1"/>
  </symbol>

  <!-- ===== gift stickers ===== -->
  <symbol id="gift-perfume-oil" viewBox="0 0 100 100">
    <rect x="37" y="7" width="26" height="23" rx="6" fill="#DE3054" stroke="#242423" stroke-width="4"/>
    <path d="M42,12 v12" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <rect x="40" y="28" width="20" height="11" fill="#E8B431" stroke="#242423" stroke-width="3.5"/>
    <rect x="29" y="37" width="42" height="55" rx="11" fill="#E9A23B" stroke="#242423" stroke-width="4"/>
    <rect x="34" y="44" width="32" height="10" rx="5" fill="#F6C66B" opacity=".8"/>
    <path d="M37,48 v34" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
    <rect x="38" y="58" width="28" height="22" rx="4" fill="#FFF8EE" stroke="#242423" stroke-width="3"/>
    <path d="M52,75 C45,70 43,66 46,63 C48,61 51,62 52,64 C53,62 56,61 58,63 C61,66 59,70 52,75Z" fill="#DE3054"/>
    <path d="M80,16 C81,21 83,23 88,24 C83,25 81,27 80,32 C79,27 77,25 72,24 C77,23 79,21 80,16Z" fill="#F1F333" stroke="#242423" stroke-width="2"/>
  </symbol>

  <symbol id="gift-fragrance" viewBox="0 0 100 100">
    <rect x="37" y="12" width="24" height="16" rx="5" fill="#E8B431" stroke="#242423" stroke-width="4"/>
    <rect x="61" y="16" width="9" height="6" rx="2" fill="#242423"/>
    <g fill="#242423"><circle cx="78" cy="14" r="2"/><circle cx="84" cy="20" r="2"/><circle cx="80" cy="25" r="1.6"/><circle cx="86" cy="11" r="1.6"/></g>
    <rect x="42" y="27" width="14" height="11" fill="#F6D365" stroke="#242423" stroke-width="3.5"/>
    <path d="M22,52 C22,40 30,37 49,37 C68,37 76,40 76,52 V80 C76,88 70,92 62,92 H36 C28,92 22,88 22,80 Z" fill="#F7B7C9" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M28,64 C40,60 58,68 70,62 V80 C70,85 66,87 61,87 H37 C32,87 28,85 28,80 Z" fill="#DE3054" opacity=".75"/>
    <path d="M31,46 q-3,10 0,22" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/>
    <path d="M40,37 C40,48 58,48 58,37" fill="none" stroke="#242423" stroke-width="3"/>
  </symbol>

  <symbol id="gift-dress" viewBox="0 0 100 100">
    <path d="M38,8 L44,8 Q50,20 56,8 L62,8 L64,30 Q71,38 66,46 L86,90 Q50,99 14,90 L34,46 Q29,38 36,30 Z" fill="#DE3054" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M36,30 Q50,36 64,30" fill="none" stroke="#242423" stroke-width="3"/>
    <path d="M34,46 Q50,53 66,46" fill="none" stroke="#242423" stroke-width="10" stroke-linecap="round"/>
    <path d="M34,46 Q50,53 66,46" fill="none" stroke="#F6D365" stroke-width="5" stroke-linecap="round"/>
    <path d="M40,60 L33,86 M50,58 L50,92 M60,60 L67,86" stroke="#9E1B2A" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>
    <g fill="#fff"><circle cx="42" cy="70" r="2.4"/><circle cx="58" cy="74" r="2.4"/><circle cx="30" cy="84" r="2"/><circle cx="70" cy="84" r="2"/><circle cx="48" cy="40" r="2"/><circle cx="56" cy="20" r="1.8"/></g>
  </symbol>

  <symbol id="gift-headband" viewBox="0 0 100 100">
    <path d="M14,78 C12,34 88,34 86,78" fill="none" stroke="#242423" stroke-width="19" stroke-linecap="round"/>
    <path d="M14,78 C12,34 88,34 86,78" fill="none" stroke="#F7B7C9" stroke-width="11" stroke-linecap="round"/>
    <path d="M14,78 C12,34 88,34 86,78" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="0.1 9" stroke-linecap="round"/>
    <path d="M50,40 C38,22 22,26 26,38 C22,50 38,52 50,40Z M50,40 C62,22 78,26 74,38 C78,50 62,52 50,40Z" fill="#DE3054" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="50" cy="40" r="7" fill="#9E1B2A" stroke="#242423" stroke-width="3.5"/>
  </symbol>

  <symbol id="gift-notebook" viewBox="0 0 100 100">
    <rect x="24" y="10" width="58" height="80" rx="6" fill="#1E6B45" stroke="#242423" stroke-width="4"/>
    <rect x="68" y="10" width="6" height="80" fill="#DE3054" stroke="#242423" stroke-width="2.5"/>
    <rect x="36" y="28" width="28" height="20" rx="3" fill="#FFF8EE" stroke="#242423" stroke-width="3"/>
    <path d="M41,35 h18 M41,41 h12" stroke="#242423" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M50,60 C51,66 53,68 59,69 C53,70 51,72 50,78 C49,72 47,70 41,69 C47,68 49,66 50,60Z" fill="#F6D365" stroke="#242423" stroke-width="2"/>
    <g fill="#fff" stroke="#242423" stroke-width="2.5"><circle cx="24" cy="20" r="4"/><circle cx="24" cy="34" r="4"/><circle cx="24" cy="48" r="4"/><circle cx="24" cy="62" r="4"/><circle cx="24" cy="76" r="4"/></g>
  </symbol>

  <symbol id="gift-pen" viewBox="0 0 100 100">
    <g transform="rotate(38 50 50)">
      <rect x="42" y="4" width="16" height="70" rx="7" fill="#7340EA" stroke="#242423" stroke-width="4"/>
      <rect x="42" y="20" width="16" height="7" fill="#F6D365" stroke="#242423" stroke-width="3"/>
      <rect x="56" y="10" width="6" height="32" rx="3" fill="#E8B431" stroke="#242423" stroke-width="2.5"/>
      <rect x="42" y="62" width="16" height="12" fill="#242423"/>
      <path d="M43,74 L57,74 L50,94 Z" fill="#FFF8EE" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="50" cy="91" r="2" fill="#242423"/>
      <path d="M47,32 v24" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path d="M14,82 q8,-8 16,0 t16,0" fill="none" stroke="#DE3054" stroke-width="3.5" stroke-linecap="round"/>
  </symbol>

  <symbol id="gift-sticker" viewBox="0 0 100 100">
    <path d="M16,24 C16,19 19,16 24,16 H76 C81,16 84,19 84,24 V64 L64,84 H24 C19,84 16,81 16,76 Z" fill="#fff" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M84,64 L66,64 C65,64 64,65 64,66 V84 Z" fill="#DCE4FB" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="36" cy="36" r="11" fill="#DE3054" stroke="#242423" stroke-width="3"/>
    <path d="M31,36 h10 M36,31 v10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <polygon points="63,25 66,32 73,32 67,37 69,44 63,40 57,44 59,37 53,32 60,32" fill="#F1F333" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M36,72 C28,66 26,61 29,58 C31,56 35,57 36,59 C37,57 41,56 43,58 C46,61 44,66 36,72Z" fill="#F7B7C9" stroke="#242423" stroke-width="2.5"/>
    <circle cx="56" cy="58" r="7" fill="#23A094" stroke="#242423" stroke-width="2.5"/>
  </symbol>

  <symbol id="gift-mug" viewBox="0 0 100 100">
    <path d="M38,8 q-6,6 0,12 t0,12 M52,6 q-6,6 0,12 t0,12" fill="none" stroke="#242423" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="M68,46 C86,46 86,74 68,74" fill="none" stroke="#242423" stroke-width="12"/>
    <path d="M68,46 C86,46 86,74 68,74" fill="none" stroke="#C8202F" stroke-width="6"/>
    <rect x="20" y="34" width="50" height="56" rx="9" fill="#C8202F" stroke="#242423" stroke-width="4"/>
    <ellipse cx="45" cy="36" rx="22" ry="5" fill="#8A4F31" stroke="#242423" stroke-width="3"/>
    <rect x="34" y="31" width="8" height="7" rx="2" fill="#fff" stroke="#242423" stroke-width="2"/>
    <rect x="46" y="32" width="8" height="7" rx="2" fill="#fff" stroke="#242423" stroke-width="2"/>
    <use href="#sym-flake" x="33" y="52" width="24" height="24" style="color:#fff"/>
  </symbol>

  <symbol id="gift-candle" viewBox="0 0 100 100">
    <path d="M50,8 C58,18 60,28 50,34 C40,28 42,18 50,8Z" fill="#FF611E" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M50,18 C54,24 54,28 50,31 C46,28 46,24 50,18Z" fill="#F1F333"/>
    <path d="M50,34 v8" stroke="#242423" stroke-width="3"/>
    <rect x="26" y="40" width="48" height="50" rx="9" fill="#F6D365" stroke="#242423" stroke-width="4"/>
    <ellipse cx="50" cy="42" rx="22" ry="5" fill="#FFF8EE" stroke="#242423" stroke-width="3"/>
    <rect x="26" y="60" width="48" height="16" fill="#1E6B45" stroke="#242423" stroke-width="3"/>
    <path d="M44,68 h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  </symbol>

  <symbol id="gift-tote" viewBox="0 0 100 100">
    <path d="M34,42 C34,14 66,14 66,42" fill="none" stroke="#242423" stroke-width="10"/>
    <path d="M34,42 C34,14 66,14 66,42" fill="none" stroke="#DE3054" stroke-width="4.5"/>
    <path d="M18,38 H82 L77,90 H23 Z" fill="#FFF8EE" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M50,76 C38,67 35,60 39,56 C42,53 47,54 50,58 C53,54 58,53 61,56 C65,60 62,67 50,76Z" fill="#DE3054" stroke="#242423" stroke-width="3"/>
    <path d="M26,46 h48" stroke="#F7B7C9" stroke-width="4"/>
  </symbol>

  <symbol id="gift-lipgloss" viewBox="0 0 100 100">
    <rect x="37" y="8" width="26" height="28" rx="6" fill="#E8B431" stroke="#242423" stroke-width="4"/>
    <path d="M43,14 v16" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>
    <rect x="39" y="34" width="22" height="58" rx="7" fill="#F7B7C9" stroke="#242423" stroke-width="4"/>
    <rect x="45" y="42" width="10" height="42" rx="5" fill="#DE3054"/>
    <path d="M78,30 C79,35 81,37 86,38 C81,39 79,41 78,46 C77,41 75,39 70,38 C75,37 77,35 78,30Z" fill="#F1F333" stroke="#242423" stroke-width="2"/>
  </symbol>

  <symbol id="gift-candy" viewBox="0 0 100 100">
    <path d="M30,50 L10,34 L14,50 L10,66 Z M70,50 L90,34 L86,50 L90,66 Z" fill="#F6D365" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="50" cy="50" rx="24" ry="20" fill="#C8202F" stroke="#242423" stroke-width="4"/>
    <path d="M36,36 C42,46 42,56 36,64 M50,30 C56,42 56,58 50,70 M64,36 C70,46 70,56 64,64" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  </symbol>

  <symbol id="gift-jewel" viewBox="0 0 100 100">
    <circle cx="50" cy="64" r="22" fill="none" stroke="#242423" stroke-width="13"/>
    <circle cx="50" cy="64" r="22" fill="none" stroke="#E8B431" stroke-width="7"/>
    <polygon points="36,26 64,26 74,38 50,58 26,38" fill="#90A8ED" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M26,38 H74 M44,26 L40,38 L50,58 L60,38 L56,26" fill="none" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18,14 l4,6 M50,8 v6 M82,14 l-4,6" stroke="#242423" stroke-width="3" stroke-linecap="round"/>
  </symbol>

  <symbol id="gift-box" viewBox="0 0 100 100">
    <rect x="18" y="44" width="64" height="46" rx="6" fill="#C8202F" stroke="#242423" stroke-width="4"/>
    <rect x="12" y="32" width="76" height="16" rx="5" fill="#DE3054" stroke="#242423" stroke-width="4"/>
    <rect x="43" y="32" width="14" height="58" fill="#E8B431" stroke="#242423" stroke-width="3.5"/>
    <path d="M50,32 C38,14 24,18 30,28 C34,34 44,34 50,32Z M50,32 C62,14 76,18 70,28 C66,34 56,34 50,32Z" fill="#F6D365" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
  </symbol>

  <!-- ===== socials ===== -->
  <symbol id="sym-insta" viewBox="0 0 48 48">
    <rect x="4" y="4" width="40" height="40" rx="12" fill="none" stroke="currentColor" stroke-width="4.5"/>
    <circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" stroke-width="4.5"/>
    <circle cx="35" cy="13" r="3" fill="currentColor"/>
  </symbol>
  <symbol id="sym-x" viewBox="0 0 48 48">
    <path d="M7,7 H17 L41,41 H31 Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
    <path d="M40,7 L27,21.5 M8,41 L21,26.5" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
  </symbol>
  <symbol id="sym-tiktok" viewBox="0 0 48 48">
    <path d="M25,5 h7 c.6,5.5 4,9 10,9.6 v7 c-3.8,0 -7.2,-1.2 -10,-3.2 V31 a12,12 0 1 1 -12,-12 h1 v7 a5,5 0 1 0 4,4.9 Z" fill="currentColor"/>
  </symbol>
  <symbol id="sym-linkedin" viewBox="0 0 48 48">
    <rect x="5" y="5" width="38" height="38" rx="8" fill="none" stroke="currentColor" stroke-width="4"/>
    <rect x="13" y="20" width="5" height="15" fill="currentColor"/>
    <circle cx="15.5" cy="14" r="3" fill="currentColor"/>
    <path d="M23,35 V20 h5 v2.5 c1.5,-2 3.5,-3 6,-3 c4,0 6,2.5 6,7 V35 h-5 v-8 c0,-2 -1,-3 -2.7,-3 c-2,0 -3.3,1.4 -3.3,3.6 V35 Z" fill="currentColor"/>
  </symbol>
  <symbol id="sym-link" viewBox="0 0 48 48">
    <path d="M20,28 l8,-8 M22,14 l3,-3 a8,8 0 0 1 12,12 l-3,3 M26,34 l-3,3 a8,8 0 0 1 -12,-12 l3,-3" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
  </symbol>

  <symbol id="sym-lantern" viewBox="0 0 80 170">
    <circle class="lantern-glow" cx="40" cy="116" r="40" fill="url(#gLanternGlow)"/>
    <path d="M40,0 V80" stroke="#242423" stroke-width="3"/>
    <path d="M33,46 C27,46 26,56 23,61 H39 C37,56 38,46 33,46Z" fill="#E8B431" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="31" cy="63" r="2.6" fill="#242423"/>
    <path d="M47,46 C53,46 54,56 57,61 H41 C43,56 42,46 47,46Z" fill="#F6D365" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="49" cy="63" r="2.6" fill="#242423"/>
    <path d="M38,42 L28,60 L34,58 L40,44Z M42,42 L52,60 L46,58 L40,44Z" fill="#C8202F" stroke="#242423" stroke-width="2" stroke-linejoin="round"/>
    <path d="M40,40 C30,26 16,30 20,40 C16,50 30,52 40,40Z M40,40 C50,26 64,30 60,40 C64,50 50,52 40,40Z" fill="#C8202F" stroke="#242423" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="40" cy="40" r="4.5" fill="#9E1B2A" stroke="#242423" stroke-width="2.5"/>
    <circle cx="40" cy="78" r="5" fill="none" stroke="#242423" stroke-width="3"/>
    <path d="M23,96 L57,96 L50,83 L30,83 Z" fill="#8E2A3F" stroke="#242423" stroke-width="3" stroke-linejoin="round"/>
    <rect x="17" y="94" width="46" height="7" rx="3" fill="#8E2A3F" stroke="#242423" stroke-width="3"/>
    <rect x="24" y="101" width="32" height="40" rx="3" fill="#FFE07A" stroke="#242423" stroke-width="3"/>
    <path class="lantern-flame" d="M40,108 C46,116 46,126 40,130 C34,126 34,116 40,108Z" fill="#FF8A2B"/>
    <path d="M32,101 V141 M48,101 V141" stroke="#242423" stroke-width="2"/>
    <rect x="20" y="140" width="40" height="7" rx="3" fill="#242423"/>
  </symbol>

  <symbol id="sym-tree" viewBox="0 0 200 300">
    <rect x="88" y="266" width="24" height="32" fill="#6B3A22" stroke="#242423" stroke-width="4"/>
    <path d="M100,140 L184,272 Q162,264 142,272 Q121,262 100,274 Q79,262 58,272 Q38,264 16,272 Z" fill="#1E6B45" stroke="#242423" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M102,152 L172,262 Q158,258 142,264 Q128,248 116,232 Z" fill="#2E8B57"/>
    <path d="M100,90 L164,200 Q144,193 128,200 Q114,192 100,202 Q86,192 72,200 Q56,193 36,200 Z" fill="#1E6B45" stroke="#242423" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M102,100 L154,190 Q141,186 128,192 Q118,178 110,166 Z" fill="#2E8B57"/>
    <path d="M100,40 L144,132 Q128,126 114,132 Q107,126 100,134 Q93,126 86,132 Q72,126 56,132 Z" fill="#1E6B45" stroke="#242423" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M102,50 L136,124 Q125,121 114,126 Q108,114 105,104 Z" fill="#2E8B57"/>
    <g fill="none" stroke="#F6D365" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 9">
      <path d="M66,120 Q100,138 132,112"/>
      <path d="M48,186 Q100,212 152,178"/>
      <path d="M30,256 Q100,284 170,248"/>
    </g>
    <g stroke="#242423" stroke-width="2.5">
      <circle cx="86" cy="104" r="7" fill="#E8B431"/>
      <circle cx="118" cy="98" r="6.5" fill="#DE3054"/>
      <circle cx="68" cy="168" r="8" fill="#DE3054"/>
      <circle cx="110" cy="160" r="7" fill="#fff"/>
      <circle cx="140" cy="172" r="7.5" fill="#E8B431"/>
      <circle cx="50" cy="236" r="8" fill="#E8B431"/>
      <circle cx="88" cy="226" r="8.5" fill="#C8202F"/>
      <circle cx="126" cy="236" r="8" fill="#fff"/>
      <circle cx="160" cy="232" r="7.5" fill="#DE3054"/>
    </g>
    <g class="tree-lights">
      <circle cx="78" cy="128" r="3.5" fill="#F1F333"/>
      <circle cx="124" cy="124" r="3.5" fill="#FF611E"/>
      <circle cx="58" cy="194" r="3.5" fill="#F1F333"/>
      <circle cx="100" cy="196" r="3.5" fill="#FF611E"/>
      <circle cx="144" cy="190" r="3.5" fill="#F1F333"/>
      <circle cx="40" cy="262" r="3.5" fill="#FF611E"/>
      <circle cx="106" cy="268" r="3.5" fill="#F1F333"/>
      <circle cx="156" cy="258" r="3.5" fill="#FF611E"/>
    </g>
    <polygon class="tree-star" points="100,14 105.3,26.7 119,27.8 108.6,36.8 111.8,50.2 100,43 88.2,50.2 91.4,36.8 81,27.8 94.7,26.7" fill="#F6D365" stroke="#242423" stroke-width="3.5" stroke-linejoin="round"/>
  </symbol>

  <!-- plain pine for the background woods -->
  <symbol id="sym-pine" viewBox="0 0 100 160">
    <rect x="44" y="136" width="12" height="22" fill="#6B3A22" stroke="#242423" stroke-width="3"/>
    <path d="M50,6 L92,140 Q71,132 50,142 Q29,132 8,140 Z" fill="#1E6B45" stroke="#242423" stroke-width="4" stroke-linejoin="round"/>
    <path d="M50,6 L36,46 Q50,40 64,46 Z" fill="#fff" stroke="#242423" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30,74 Q50,66 70,74 M22,104 Q50,94 78,104" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  </symbol>
</svg>`;

  document.body.insertAdjacentHTML('afterbegin', SPRITE);
  // kept for the card maker, which needs the raw symbols to draw stickers as images
  window.HUNT_SPRITE = SPRITE;
})();
