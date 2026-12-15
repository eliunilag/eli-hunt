/* =========================================================
   ELiMAS Scavenger Hunt · the shareable winner's card
   Draws a 1080 × 1350 PNG (Instagram/WhatsApp friendly) on a
   canvas, no libraries. Save it, or share it straight from a phone.
   ========================================================= */
(() => {
  'use strict';
  const { C, safeIcon, SANTA_SVG } = window.Hunt;
  const CW = 1080, CH = 1350;
  const DISPLAY = 'Nighty, "Cooper Black", Georgia, serif';
  const BODY = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }
  // turn sprite stickers into standalone SVG images the canvas can draw
  function svgImage(inner, viewBox) {
    const defs = (window.HUNT_SPRITE || '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${viewBox}" width="400" height="400"><defs>${defs}</defs>${inner}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    return loadImage(url).finally(() => setTimeout(() => URL.revokeObjectURL(url), 2000));
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function stickerBox(ctx, x, y, w, h, r, fill, shadow = 14, stroke = 7) {
    rr(ctx, x + shadow, y + shadow, w, h, r); ctx.fillStyle = C.ink; ctx.fill();
    rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = stroke; ctx.strokeStyle = C.ink; ctx.stroke();
  }
  function fitText(ctx, text, font, size, maxW, min = 28) {
    let s = size;
    ctx.font = `${s}px ${font}`;
    while (ctx.measureText(text).width > maxW && s > min) { s -= 2; ctx.font = `${s}px ${font}`; }
    return s;
  }
  function spaced(ctx, text, x, y, spacing) {
    // letter-spaced text, centred on x
    const chars = text.split('');
    const widths = chars.map(c => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = x - total / 2;
    ctx.textAlign = 'left';
    chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing; });
    ctx.textAlign = 'center';
  }

  async function render(claim, name) {
    try { await Promise.all([document.fonts.load(`80px ${DISPLAY}`), document.fonts.load(`700 40px ${BODY}`), document.fonts.load(`400 30px ${BODY}`)]); } catch (e) { /* fonts are a nice-to-have */ }
    const [logo, stamp, gift, santa, holly] = await Promise.all([
      loadImage('assets/gallery/logo-horizontal.svg').catch(() => null),
      loadImage('assets/gallery/stamp.svg').catch(() => null),
      svgImage(`<use href="#gift-${safeIcon(claim.icon)}" width="100" height="100"/>`, '0 0 100 100').catch(() => null),
      svgImage(SANTA_SVG.replace('<svg class="santa" viewBox="0 0 200 260" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">', '').replace(/<\/svg>\s*$/, ''), '0 0 200 260').catch(() => null),
      svgImage('<use href="#sym-holly" width="60" height="40"/>', '0 0 60 40').catch(() => null)
    ]);

    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // blush grid paper
    ctx.fillStyle = C.blush; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = C.blushLine; ctx.lineWidth = 2;
    for (let x = 0; x <= CW; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y <= CH; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    // candy-stripe band
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, CW, 34); ctx.clip();
    const stripes = [C.red, C.white, C.pine, C.white];
    for (let i = -2, k = 0; i < CW / 22 + 4; i++, k++) {
      ctx.fillStyle = stripes[k % 4];
      ctx.beginPath(); ctx.moveTo(i * 22, 34); ctx.lineTo(i * 22 + 22, 34); ctx.lineTo(i * 22 + 56, 0); ctx.lineTo(i * 22 + 34, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = C.ink; ctx.fillRect(0, 34, CW, 5);

    // header: logo + ELiMAS badge
    if (logo) ctx.drawImage(logo, 70, 78, 440 * .62, 148 * .62);
    ctx.save();
    ctx.translate(880, 124); ctx.rotate(3 * Math.PI / 180);
    stickerBox(ctx, -120, -42, 240, 84, 18, C.pine, 7, 5);
    ctx.fillStyle = C.white; ctx.font = `46px ${DISPLAY}`; ctx.fillText('ELiMAS', 0, 16);
    ctx.restore();

    // eyebrow pill
    ctx.save();
    ctx.translate(CW / 2, 262); ctx.rotate(-1.5 * Math.PI / 180);
    stickerBox(ctx, -300, -32, 600, 64, 32, C.white, 6, 5);
    ctx.fillStyle = C.raspberry; ctx.beginPath(); ctx.arc(-256, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.ink; ctx.font = `700 24px ${BODY}`;
    spaced(ctx, 'SCAVENGER HUNT · 16.12.26', 14, 9, 3.2);
    ctx.restore();

    // the ticket
    const tx = 90, ty = 330, tw = 900, th = 760;
    stickerBox(ctx, tx, ty, tw, th, 40, C.cream, 18, 8);
    // green stub along the top
    ctx.save();
    rr(ctx, tx, ty, tw, th, 40); ctx.clip();
    ctx.fillStyle = C.pine; ctx.fillRect(tx, ty, tw, 300);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let x = tx + 18; x < tx + tw; x += 34) for (let y = ty + 18; y < ty + 300; y += 34) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.setLineDash([22, 14]); ctx.lineWidth = 7; ctx.strokeStyle = C.ink;
    ctx.beginPath(); ctx.moveTo(tx, ty + 300); ctx.lineTo(tx + tw, ty + 300); ctx.stroke();
    ctx.setLineDash([]);
    // punched holes on the tear line
    [tx, tx + tw].forEach(hx => {
      ctx.save(); ctx.beginPath(); ctx.arc(hx, ty + 300, 26, 0, Math.PI * 2); ctx.fillStyle = C.blush; ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
    });
    ctx.fillStyle = C.white; ctx.font = `700 24px ${BODY}`;
    spaced(ctx, 'YOUR GIFT', 300, ty + 70, 5);
    spaced(ctx, 'ELiMAS ’26', 300, ty + 260, 5);

    // gift sticker on a gold disc
    ctx.save();
    ctx.translate(CW / 2 + 40, ty + 150); ctx.rotate(-6 * Math.PI / 180);
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(10, 10, 118, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldSoft; ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.setLineDash([12, 10]); ctx.lineWidth = 4; ctx.strokeStyle = C.red;
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    if (gift) ctx.drawImage(gift, -84, -84, 168, 168);
    ctx.restore();
    if (holly) ctx.drawImage(holly, tx + tw - 200, ty - 54, 180, 120);

    // who + what
    let y = ty + 375;
    ctx.fillStyle = C.ink; ctx.font = `400 34px ${BODY}`;
    const forW = ctx.measureText('For ').width;
    const nameSize = fitText(ctx, name, DISPLAY, 56, 700);
    const nameW = ctx.measureText(name).width;
    const startX = CW / 2 - (forW + nameW) / 2;
    ctx.textAlign = 'left';
    ctx.font = `400 34px ${BODY}`; ctx.fillStyle = C.ink; ctx.fillText('For ', startX, y);
    ctx.font = `${nameSize}px ${DISPLAY}`; ctx.fillStyle = C.raspberry; ctx.fillText(name, startX + forW, y);
    ctx.textAlign = 'center';

    y += 120;
    fitText(ctx, claim.prize, DISPLAY, 112, 780, 44);
    ctx.fillStyle = C.goldSoft; ctx.fillText(claim.prize, CW / 2 + 6, y + 6);
    ctx.fillStyle = C.red; ctx.fillText(claim.prize, CW / 2, y);

    if (claim.vendorIg) {
      y += 62;
      ctx.font = `700 28px ${BODY}`;
      const t = `from @${claim.vendorIg}`;
      const w = ctx.measureText(t).width + 50;
      stickerBox(ctx, CW / 2 - w / 2, y - 34, w, 50, 25, C.white, 0, 4);
      ctx.fillStyle = C.ink; ctx.fillText(t, CW / 2, y);
    }

    // claim code
    const cy = ty + th - 158;
    ctx.save();
    rr(ctx, CW / 2 - 300, cy, 600, 120, 22);
    ctx.fillStyle = C.white; ctx.fill();
    ctx.setLineDash([16, 12]); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.ink; ctx.font = `700 22px ${BODY}`;
    spaced(ctx, 'CLAIM CODE', CW / 2, cy + 38, 6);
    ctx.font = `700 60px ${BODY}`; ctx.fillStyle = C.pine;
    spaced(ctx, claim.code, CW / 2, cy + 98, 8);

    // stamp + bonus mark
    if (stamp) {
      ctx.save(); ctx.translate(tx + tw - 40, ty + th - 40); ctx.rotate(-12 * Math.PI / 180);
      ctx.drawImage(stamp, -80, -78, 160, 156); ctx.restore();
    }
    if (claim.bonus) {
      ctx.save(); ctx.translate(tx + 210, ty + 172); ctx.rotate(-14 * Math.PI / 180);
      ctx.font = `700 30px ${BODY}`;
      const t = '★ BONUS ROUND!';
      const w = ctx.measureText(t).width + 50;
      rr(ctx, -w / 2, -36, w, 56, 10); ctx.fillStyle = 'rgba(255,248,238,.95)'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = C.pine; ctx.stroke();
      ctx.fillStyle = C.pine; ctx.fillText(t, 0, 4);
      ctx.restore();
    }

    // Santa Augies waving goodbye
    if (santa) ctx.drawImage(santa, 40, CH - 290, 200, 260);

    // footer
    ctx.fillStyle = C.ink; ctx.textAlign = 'left';
    ctx.font = `700 30px ${BODY}`;
    ctx.fillText('Post this in the ELi community group', 260, CH - 168);
    ctx.fillText('& message an exco to collect your gift!', 260, CH - 124);
    ctx.fillStyle = C.raspberry;
    const where = 'ELiMAS · Thu 17 Dec · 4:30pm · BME Year 5 class · @eliunilag';
    let fs = 26;
    do { ctx.font = `400 ${fs}px ${BODY}`; } while (ctx.measureText(where).width > CW - 260 - 40 && --fs > 16);
    ctx.fillText(where, 260, CH - 72);
    ctx.textAlign = 'center';

    return cv;
  }

  const toBlob = cv => new Promise((resolve, reject) => cv.toBlob(b => (b ? resolve(b) : reject(new Error('Could not make the image'))), 'image/png'));

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function canShareFiles() {
    try {
      const f = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
      return !!(navigator.canShare && navigator.canShare({ files: [f] }));
    } catch (e) { return false; }
  }
  async function share(blob, filename, text) {
    const file = new File([blob], filename, { type: 'image/png' });
    await navigator.share({ files: [file], title: 'My ELiMAS gift', text });
  }

  window.HuntCard = { render, toBlob, download, share, canShareFiles };
})();
