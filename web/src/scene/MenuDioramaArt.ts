/**
 * Renderer Procedural Canvas2D Volumetrik untuk 11 Chibi Guardian:
 * Sir Pendulus, Jack-o-Spring, Volt-Bot 99, Madame Carillon, Tik-Tok Fox,
 * Konduktor Lonceng, Skuadron Bebek Putar, Baron Balok IV, Kapten Quacken,
 * Nona Prisma, dan Final Boss Lord Somnus.
 */

import { getGuardianLore } from './ToyboxLore.ts';

export interface ChibiDrawOptions {
  time: number;
  hovered?: boolean;
  selected?: boolean;
  cleared?: boolean;
  locked?: boolean;
  facing?: 1 | -1;
}

function fillCircle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lw = 1.6,
): void {
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

function drawRoundedRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rad);
  c.lineTo(x + w, y + h - rad);
  c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  c.lineTo(x + rad, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rad);
  c.lineTo(x, y + rad);
  c.quadraticCurveTo(x, y, x + rad, y);
  c.closePath();
}

function drawStar(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rot = -Math.PI / 2,
): void {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function drawButtonEye(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  glow: string,
  sleeping: boolean,
  excited: boolean,
): void {
  if (sleeping) {
    c.strokeStyle = '#1b132b';
    c.lineWidth = Math.max(1.8, r * 0.42);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y + r * 0.15, r * 0.85, Math.PI * 0.12, Math.PI * 0.88);
    c.stroke();
    return;
  }
  if (excited) {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    fillCircle(c, x, y, r * 2.4, g);
  }
  fillCircle(c, x, y, r, color, '#181028', Math.max(1.2, r * 0.25));
  // Jahitan silang X di tengah kancing
  c.strokeStyle = excited ? '#ffffff' : 'rgba(255,255,255,0.72)';
  c.lineWidth = Math.max(1.1, r * 0.24);
  c.lineCap = 'round';
  const d = r * 0.42;
  c.beginPath();
  c.moveTo(x - d, y - d);
  c.lineTo(x + d, y + d);
  c.moveTo(x + d, y - d);
  c.lineTo(x - d, y + d);
  c.stroke();
}

function drawSleepingZzz(c: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  c.save();
  c.font = '700 11px Fredoka, sans-serif';
  c.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.55 + i * 0.33) % 1;
    const zx = x + p * 14 + Math.sin(p * 6 + i) * 3;
    const zy = y - p * 26;
    const alpha = Math.sin(p * Math.PI);
    c.fillStyle = `rgba(182, 245, 255, ${(alpha * 0.9).toFixed(2)})`;
    c.fillText(i === 0 ? 'z' : 'Z', zx, zy);
  }
  c.restore();
}

// ============================================================================
// 1. RENDERER CHIBI GUARDIAN ORISINAL (11 ARKHETIPE UNIK!)
// ============================================================================

export function drawChibiGuardian(
  c: CanvasRenderingContext2D,
  enemyId: string,
  cx: number,
  cy: number,
  scale: number,
  opts: ChibiDrawOptions,
): void {
  const lore = getGuardianLore(enemyId);
  const t = opts.time;
  const hovered = Boolean(opts.hovered);
  const selected = Boolean(opts.selected);
  const cleared = Boolean(opts.cleared);
  const locked = Boolean(opts.locked);
  const excited = (hovered || selected) && !cleared;

  const speed = excited ? 5.6 : cleared ? 1.6 : 2.8;
  const bob = cleared
    ? Math.sin(t * speed) * 1.4
    : Math.sin(t * speed) * (excited ? 4.8 : 2.6);
  const squashX = excited ? 1 + Math.sin(t * speed * 2) * 0.045 : 1 + Math.sin(t * speed) * 0.02;
  const squashY = 2 - squashX;
  const blink = !cleared && !excited && Math.sin(t * 0.9 + cx * 0.05) > 0.965;
  const sleeping = cleared || blink;

  c.save();
  c.translate(cx, cy);
  if (locked) {
    // ZERO ctx.filter! ctx.filter allocates full-viewport Skia filter layers per path (30x slower on laptops!)
    c.globalAlpha *= 0.76;
  }

  // Bayangan kontak lembut di bawah kaki chibi
  const shGrad = c.createRadialGradient(0, 26 * scale, 2, 0, 26 * scale, 26 * scale);
  shGrad.addColorStop(0, excited ? 'rgba(255, 210, 110, 0.45)' : 'rgba(10, 6, 22, 0.55)');
  shGrad.addColorStop(1, 'rgba(10, 6, 22, 0)');
  c.fillStyle = shGrad;
  c.beginPath();
  c.ellipse(0, 26 * scale, 25 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
  c.fill();

  // Aura lembut ketika disorot / terpilih
  if (excited) {
    const aura = c.createRadialGradient(0, -2 * scale, 4 * scale, 0, -2 * scale, 42 * scale);
    aura.addColorStop(0, lore.glowColor + '55');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    fillCircle(c, 0, -2 * scale, 42 * scale, aura);
  }

  c.translate(0, bob * scale);
  c.scale((opts.facing ?? 1) * scale * squashX, scale * squashY);

  const ink = '#191128';

  switch (lore.archetype) {
    case 'nutcracker': {
      // SIR PENDULUS — Ksatria Nutcracker Kayu dengan bandul kuningan di dada & tombak jangka!
      // Tombak kompas di belakang
      c.save();
      c.rotate(excited ? Math.sin(t * 7) * 0.18 - 0.25 : -0.15);
      c.strokeStyle = '#d9a441';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(18, 22);
      c.lineTo(22, -32);
      c.stroke();
      drawStar(c, 22, -34, 8, 3.6, 4);
      c.fillStyle = '#ffe07d';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();

      // Kaki boot mini
      fillCircle(c, -8, 21, 5.5, '#2b2038', ink, 1.8);
      fillCircle(c, 8, 21, 5.5, '#2b2038', ink, 1.8);

      // Tubuh jas tentara merah volumetrik
      const bodyG = c.createLinearGradient(-14, -4, 14, 18);
      bodyG.addColorStop(0, '#f0625d');
      bodyG.addColorStop(1, '#9c2432');
      drawRoundedRect(c, -15, -2, 30, 22, 9);
      c.fillStyle = bodyG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.1;
      c.stroke();

      // Jendela bandul kuningan di dada
      fillCircle(c, 0, 9, 7.5, '#261938', '#f5c258', 1.8);
      const pendA = Math.sin(t * (excited ? 9 : 4.2)) * 0.55;
      c.strokeStyle = '#ffe082';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, 4);
      c.lineTo(Math.sin(pendA) * 5.2, 13.5);
      c.stroke();
      fillCircle(c, Math.sin(pendA) * 5.2, 13.5, 2.3, '#ffd45e');

      // Kepala kayu bundar chibi
      const headG = c.createRadialGradient(-5, -18, 2, 0, -14, 18);
      headG.addColorStop(0, '#ffe8cf');
      headG.addColorStop(0.75, '#e8be96');
      headG.addColorStop(1, '#ba8762');
      fillCircle(c, 0, -14, 15.5, headG, ink, 2.1);

      // Kumis melengkung gagah + pipi merona
      fillCircle(c, -10, -11, 3, 'rgba(235, 90, 100, 0.45)');
      fillCircle(c, 10, -11, 3, 'rgba(235, 90, 100, 0.45)');
      c.strokeStyle = '#3a2224';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -8);
      c.quadraticCurveTo(-6, -11, -11, -7);
      c.moveTo(0, -8);
      c.quadraticCurveTo(6, -11, 11, -7);
      c.stroke();

      // Mata kancing
      drawButtonEye(c, -6, -15, 3.6, '#231736', '#ffd46b', sleeping, excited);
      drawButtonEye(c, 6, -15, 3.6, '#231736', '#ffd46b', sleeping, excited);

      // Topi Shako tinggi tentara mainan + emblem akar
      drawRoundedRect(c, -13, -38, 26, 15, 5);
      c.fillStyle = '#2d2142';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#f5c258';
      c.fillRect(-13, -27, 26, 3.5);
      fillCircle(c, 0, -33, 4.2, '#ffd45e', ink, 1.3);
      break;
    }

    case 'jackspring': {
      // JACK-O-SPRING — Kotak pegas eksponensial dengan kepala topeng bulan sabit!
      // Kotak kayu berukir di bawah
      const boxG = c.createLinearGradient(-15, 6, 15, 24);
      boxG.addColorStop(0, '#f28b44');
      boxG.addColorStop(1, '#9c3d22');
      drawRoundedRect(c, -15, 8, 30, 17, 4);
      c.fillStyle = boxG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      // Bintang di kotak
      drawStar(c, 0, 16.5, 5.5, 2.5, 5);
      c.fillStyle = '#ffe07d';
      c.fill();

      // Pegas spiral memantul
      const stretch = excited ? Math.sin(t * 10) * 4 : Math.sin(t * 4) * 2;
      c.strokeStyle = '#ffd06b';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(0, 8);
      c.lineTo(-7, 3 + stretch * 0.25);
      c.lineTo(7, -2 + stretch * 0.5);
      c.lineTo(-6, -7 + stretch * 0.75);
      c.lineTo(0, -11 + stretch);
      c.stroke();

      // Kepala boneka badut-bulan menggemaskan tapi jahil
      const hy = -21 + stretch;
      const headG = c.createRadialGradient(-4, hy - 3, 2, 0, hy, 15);
      headG.addColorStop(0, '#fff4cf');
      headG.addColorStop(0.7, '#f2ca7e');
      headG.addColorStop(1, '#c99142');
      fillCircle(c, 0, hy, 14, headG, ink, 2);

      // Topi jester 2 ujung dengan lonceng
      c.fillStyle = '#d94854';
      c.beginPath();
      c.moveTo(-12, hy - 6);
      c.quadraticCurveTo(-20, hy - 22, -23, hy - 12);
      c.quadraticCurveTo(-14, hy - 14, -4, hy - 12);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.8;
      c.stroke();
      fillCircle(c, -23, hy - 11, 3.2, '#ffe07d', ink, 1.3);

      c.fillStyle = '#4888e0';
      c.beginPath();
      c.moveTo(12, hy - 6);
      c.quadraticCurveTo(20, hy - 22, 23, hy - 12);
      c.quadraticCurveTo(14, hy - 14, 4, hy - 12);
      c.closePath();
      c.fill();
      c.stroke();
      fillCircle(c, 23, hy - 11, 3.2, '#ffe07d', ink, 1.3);

      drawButtonEye(c, -5.5, hy - 1, 3.4, '#241538', '#ffb547', sleeping, excited);
      drawButtonEye(c, 5.5, hy - 1, 3.4, '#241538', '#ffb547', sleeping, excited);
      // Senyum zig-zag jahil
      c.strokeStyle = ink;
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(-6, hy + 6);
      c.quadraticCurveTo(0, hy + 10, 6, hy + 6);
      c.stroke();
      break;
    }

    case 'voltbot': {
      // VOLT-BOT 99 — Robot Kaleng Kepala TV Tabung CRT dengan mata piksel ekspresif!
      // Kaki pegas kaleng
      fillCircle(c, -8, 22, 5, '#4c5f82', ink, 1.8);
      fillCircle(c, 8, 22, 5, '#4c5f82', ink, 1.8);

      // Badan kaleng retro
      const bodyG = c.createLinearGradient(-13, 0, 13, 18);
      bodyG.addColorStop(0, '#629ee8');
      bodyG.addColorStop(1, '#264d8c');
      drawRoundedRect(c, -13, 1, 26, 18, 6);
      c.fillStyle = bodyG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      // Tombol dada merah & kuning
      fillCircle(c, -5, 10, 3, '#ff6170', ink, 1.2);
      fillCircle(c, 4, 10, 3, '#ffd257', ink, 1.2);

      // Lengan penjepit tembaga
      c.strokeStyle = '#ff9852';
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      const armWave = excited ? Math.sin(t * 9) * 6 : Math.sin(t * 3) * 2;
      c.beginPath();
      c.moveTo(-13, 8);
      c.lineTo(-22, 4 - armWave);
      c.moveTo(13, 8);
      c.lineTo(22, 4 + armWave);
      c.stroke();

      // Antena kelinci berkedip percikan listrik!
      c.strokeStyle = '#ff9d4d';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-5, -28);
      c.lineTo(-12, -39);
      c.moveTo(5, -28);
      c.lineTo(12, -39);
      c.stroke();
      const sparkGlow = 0.7 + 0.3 * Math.sin(t * 12);
      fillCircle(c, -12, -39, 3.2 * sparkGlow, '#7ee8ff', ink, 1.2);
      fillCircle(c, 12, -39, 3.2 * sparkGlow, '#7ee8ff', ink, 1.2);

      // Kepala TV Tabung CRT bundar chunky
      const tvG = c.createLinearGradient(-19, -30, 19, 2);
      tvG.addColorStop(0, '#78b0f0');
      tvG.addColorStop(1, '#2e5999');
      drawRoundedRect(c, -19, -29, 38, 30, 9);
      c.fillStyle = tvG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.2;
      c.stroke();

      // Layar CRT berpendar biru elektrik
      const scrG = c.createRadialGradient(0, -15, 2, 0, -14, 18);
      scrG.addColorStop(0, excited ? '#6bf0ff' : '#35b4f0');
      scrG.addColorStop(1, '#0d2b57');
      drawRoundedRect(c, -14.5, -24.5, 29, 21, 5);
      c.fillStyle = scrG;
      c.fill();
      c.strokeStyle = '#122240';
      c.lineWidth = 1.6;
      c.stroke();

      // Mata piksel ekspresif di layar CRT!
      c.strokeStyle = '#ffffff';
      c.fillStyle = '#ffffff';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      if (sleeping) {
        c.beginPath();
        c.moveTo(-9, -14);
        c.lineTo(-3, -14);
        c.moveTo(3, -14);
        c.lineTo(9, -14);
        c.stroke();
      } else if (excited) {
        // Mata > < bersemangat!
        c.beginPath();
        c.moveTo(-9, -18);
        c.lineTo(-4, -14);
        c.lineTo(-9, -10);
        c.moveTo(9, -18);
        c.lineTo(4, -14);
        c.lineTo(9, -10);
        c.stroke();
      } else {
        fillCircle(c, -6, -15, 3, '#e8fcff');
        fillCircle(c, 6, -15, 3, '#e8fcff');
        // Garis gelombang kubik kecil di mulut layar
        c.beginPath();
        c.moveTo(-7, -8);
        c.bezierCurveTo(-3, -11, 3, -5, 7, -8);
        c.stroke();
      }
      break;
    }

    case 'carillon': {
      // MADAME CARILLON — Boneka Kotak Musik Porselen dengan rok silinder kuningan!
      // 3 cincin nada mengorbit di belakang
      c.save();
      c.strokeStyle = excited ? 'rgba(130, 224, 255, 0.85)' : 'rgba(195, 155, 255, 0.52)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(0, -6, 26, 9, Math.sin(t * 2.2) * 0.28, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // Alas kotak musik putar
      const skirtG = c.createLinearGradient(-16, 0, 16, 20);
      skirtG.addColorStop(0, '#ffd875');
      skirtG.addColorStop(0.55, '#c486eb');
      skirtG.addColorStop(1, '#583099');
      c.beginPath();
      c.moveTo(-7, -2);
      c.lineTo(7, -2);
      c.lineTo(18, 22);
      c.lineTo(-18, 22);
      c.closePath();
      c.fillStyle = skirtG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      // Pin kuningan kotak musik di rok
      for (let i = -2; i <= 2; i++) {
        fillCircle(c, i * 5.2, 13 + (i % 2) * 3, 1.8, '#ffe694');
      }

      // Kunci putar besar di punggung
      c.strokeStyle = '#ffd257';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(10, 4);
      c.lineTo(19, 4);
      c.stroke();
      fillCircle(c, 22, 0, 4.2, 'rgba(255,210,87,0.3)', '#ffd257', 2);
      fillCircle(c, 22, 8, 4.2, 'rgba(255,210,87,0.3)', '#ffd257', 2);

      // Kepala porselen lembut + sanggul
      fillCircle(c, -12, -22, 6, '#362354', ink, 1.8);
      fillCircle(c, 12, -22, 6, '#362354', ink, 1.8);
      const faceG = c.createRadialGradient(-4, -18, 2, 0, -15, 15);
      faceG.addColorStop(0, '#ffffff');
      faceG.addColorStop(0.75, '#f2e8fa');
      faceG.addColorStop(1, '#cbbbe0');
      fillCircle(c, 0, -15, 13.5, faceG, ink, 2);

      // Poni rambut ungu malam
      c.fillStyle = '#3c2661';
      c.beginPath();
      c.arc(0, -18, 13.5, Math.PI, Math.PI * 2);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.6;
      c.stroke();

      // Tiara not musik emas
      drawStar(c, 0, -31, 6, 2.8, 4);
      c.fillStyle = '#ffd45e';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.stroke();

      drawButtonEye(c, -5, -14, 3.3, '#52348a', '#82d4ff', sleeping, excited);
      drawButtonEye(c, 5, -14, 3.3, '#52348a', '#82d4ff', sleeping, excited);
      break;
    }

    case 'tiktokfox': {
      // TIK-TOK FOX — Rubah Kain Jahit dengan ekor bandul metronom!
      // Ekor bandul berayun di samping
      c.save();
      c.translate(10, 12);
      c.rotate(Math.sin(t * (excited ? 8 : 3.8)) * 0.42);
      c.fillStyle = '#eb7444';
      c.beginPath();
      c.ellipse(10, -4, 12, 6, -0.4, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.8;
      c.stroke();
      fillCircle(c, 18, -8, 4.2, '#fff5e0');
      c.restore();

      // Tubuh rubah jahit
      const fBody = c.createLinearGradient(-13, -2, 13, 22);
      fBody.addColorStop(0, '#f28752');
      fBody.addColorStop(1, '#b84228');
      drawRoundedRect(c, -13, 0, 26, 21, 10);
      c.fillStyle = fBody;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      // Kerah jam biru
      fillCircle(c, 0, 7, 6.2, '#e6f7ff', '#3a88e0', 2);
      c.strokeStyle = ink;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, 7);
      c.lineTo(0, 3);
      c.moveTo(0, 7);
      c.lineTo(3.5, 8);
      c.stroke();

      // Telinga rubah lancip
      c.fillStyle = '#e66c49';
      c.beginPath();
      c.moveTo(-13, -18);
      c.lineTo(-17, -34);
      c.lineTo(-3, -24);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.9;
      c.stroke();

      c.beginPath();
      c.moveTo(13, -18);
      c.lineTo(17, -34);
      c.lineTo(3, -24);
      c.closePath();
      c.fill();
      c.stroke();

      // Kepala rubah
      const fHead = c.createRadialGradient(-4, -18, 2, 0, -14, 16);
      fHead.addColorStop(0, '#ffa46b');
      fHead.addColorStop(1, '#c94c2c');
      c.beginPath();
      c.ellipse(0, -14, 15.5, 13, 0, 0, Math.PI * 2);
      c.fillStyle = fHead;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();

      // Pipi putih krem
      c.fillStyle = '#fff3de';
      c.beginPath();
      c.ellipse(-8, -9, 6.5, 4.5, 0.2, 0, Math.PI * 2);
      c.ellipse(8, -9, 6.5, 4.5, -0.2, 0, Math.PI * 2);
      c.fill();
      fillCircle(c, 0, -10, 2.4, ink);

      drawButtonEye(c, -6, -15, 3.4, '#241838', '#56c2ff', sleeping, excited);
      drawButtonEye(c, 6, -15, 3.4, '#241838', '#56c2ff', sleeping, excited);
      break;
    }

    case 'owlconductor': {
      // KONDUKTOR LONCENG — ELITE Burung Hantu Jam Kuningan + Tongkat Dirigen!
      // Sayap melambai + tongkat
      const flap = Math.sin(t * (excited ? 9 : 3.5)) * 0.28;
      c.save();
      c.translate(-15, 4);
      c.rotate(-0.35 - flap);
      c.fillStyle = '#6035ab';
      c.beginPath();
      c.ellipse(-4, 4, 7, 13, 0.3, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();

      c.save();
      c.translate(15, 4);
      c.rotate(0.35 + flap);
      c.fillStyle = '#6035ab';
      c.beginPath();
      c.ellipse(4, 4, 7, 13, -0.3, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.8;
      c.stroke();
      // Tongkat dirigen emas bercahaya
      c.strokeStyle = '#ffdf78';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(7, -2);
      c.lineTo(18, -22);
      c.stroke();
      fillCircle(c, 18, -22, 3.6, '#fff4b8');
      c.restore();

      // Tubuh jam bulat berhias bulu
      const oG = c.createRadialGradient(-5, -4, 3, 0, 2, 22);
      oG.addColorStop(0, '#9e6ef0');
      oG.addColorStop(0.75, '#592e9e');
      oG.addColorStop(1, '#331763');
      c.beginPath();
      c.ellipse(0, 2, 17, 21, 0, 0, Math.PI * 2);
      c.fillStyle = oG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.2;
      c.stroke();

      // Jam kuningan di perut
      fillCircle(c, 0, 9, 9.5, '#fff5dc', '#f5c249', 2.4);
      c.strokeStyle = '#331763';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, 9);
      c.lineTo(Math.cos(t * 2) * 5, 9 + Math.sin(t * 2) * 5);
      c.moveTo(0, 9);
      c.lineTo(0, 3);
      c.stroke();

      // Alis rumbai bulu burung hantu + topi tinggi
      c.fillStyle = '#f5c249';
      c.beginPath();
      c.moveTo(-14, -18);
      c.lineTo(-20, -28);
      c.lineTo(-5, -22);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.6;
      c.stroke();
      c.beginPath();
      c.moveTo(14, -18);
      c.lineTo(20, -28);
      c.lineTo(5, -22);
      c.closePath();
      c.fill();
      c.stroke();

      // Kacamata emas besar + paruh
      fillCircle(c, -6.5, -10, 6.2, '#24143e', '#ffcf56', 2);
      fillCircle(c, 6.5, -10, 6.2, '#24143e', '#ffcf56', 2);
      drawButtonEye(c, -6.5, -10, 3.6, '#ffcf56', '#ffd97a', sleeping, excited);
      drawButtonEye(c, 6.5, -10, 3.6, '#ffcf56', '#ffd97a', sleeping, excited);
      c.fillStyle = '#ff9f43';
      c.beginPath();
      c.moveTo(-3.5, -5);
      c.lineTo(3.5, -5);
      c.lineTo(0, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.stroke();
      break;
    }

    case 'duckswarm': {
      // SKUADRON BEBEK PUTAR — Tumpukan lucu bebek karet putar bercahaya!
      // 2 bebek kecil di dasar + 1 komandan di atas
      const drawMiniDuck = (dx: number, dy: number, s: number, hat: boolean) => {
        c.save();
        c.translate(dx, dy);
        c.scale(s, s);
        const dg = c.createRadialGradient(-3, -4, 2, 0, 0, 14);
        dg.addColorStop(0, '#fff08a');
        dg.addColorStop(0.7, '#f7c138');
        dg.addColorStop(1, '#cc8214');
        // Badan
        c.beginPath();
        c.ellipse(0, 6, 13, 9, 0, 0, Math.PI * 2);
        c.fillStyle = dg;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = 1.9;
        c.stroke();
        // Kepala
        fillCircle(c, -2, -6, 9.5, dg, ink, 1.9);
        // Paruh oranye
        c.fillStyle = '#ff6b3d';
        c.beginPath();
        c.ellipse(-11, -5, 4.5, 2.7, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Kunci putar di belakang
        c.strokeStyle = '#6cf2d8';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(12, 4);
        c.lineTo(18, 1);
        c.stroke();
        fillCircle(c, 20, 0, 3, 'rgba(108,242,216,0.25)', '#6cf2d8', 1.8);
        drawButtonEye(c, -5, -7, 2.7, '#221836', '#7ef5df', sleeping, excited);
        if (hat) {
          // Topi kapten kecil
          c.fillStyle = '#2d4c85';
          drawRoundedRect(c, -9, -19, 14, 6, 2.5);
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = 1.5;
          c.stroke();
          fillCircle(c, -2, -16, 2, '#ffcf56');
        }
        c.restore();
      };
      drawMiniDuck(-11, 13, 0.72, false);
      drawMiniDuck(11, 13, 0.72, false);
      drawMiniDuck(0, -8 + (excited ? Math.sin(t * 10) * 2.5 : 0), 1.0, true);
      break;
    }

    case 'baronblocks': {
      // BARON BALOK IV — Ksatria Menara 4 Balok Alfabet/Matematika!
      const wobble = Math.sin(t * (excited ? 7 : 2.8)) * 2.4;
      const blocks = [
        { y: 7, w: 28, h: 16, col: '#d95782', ch: 'x⁴', dx: 0 },
        { y: -8, w: 25, h: 15, col: '#5a8ef0', ch: 'W', dx: wobble * 0.45 },
        { y: -23, w: 24, h: 15, col: '#f5be4c', ch: '', dx: -wobble * 0.7 },
      ];
      blocks.forEach((b, idx) => {
        drawRoundedRect(c, -b.w * 0.5 + b.dx, b.y, b.w, b.h, 4);
        c.fillStyle = b.col;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = 2;
        c.stroke();
        if (b.ch) {
          c.fillStyle = '#fffaf0';
          c.font = '700 10px Fredoka, sans-serif';
          c.textAlign = 'center';
          c.fillText(b.ch, b.dx, b.y + 11.5);
        }
        if (idx === 2) {
          drawButtonEye(c, b.dx - 5.5, b.y + 7.5, 3.2, '#24163b', '#ff8fb8', sleeping, excited);
          drawButtonEye(c, b.dx + 5.5, b.y + 7.5, 3.2, '#24163b', '#ff8fb8', sleeping, excited);
        }
      });
      // Mahkota segitiga piramida kayu di puncak
      c.fillStyle = '#e04f6b';
      c.beginPath();
      c.moveTo(-10 - wobble * 0.7, -23);
      c.lineTo(10 - wobble * 0.7, -23);
      c.lineTo(-wobble * 0.7, -37);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.9;
      c.stroke();
      break;
    }

    case 'quacken': {
      // KAPTEN QUACKEN — ELITE Kraken Boneka Jahit Bak Mandi Berbusa!
      // Tentakel plush bergelombang
      for (let i = -2; i <= 2; i++) {
        const tx = i * 8.5;
        const tw = Math.sin(t * (excited ? 7 : 3.4) + i * 1.1) * 3.5;
        c.strokeStyle = '#1b8a85';
        c.lineWidth = 5.5;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(tx * 0.65, 8);
        c.quadraticCurveTo(tx + tw, 18, tx * 1.15 - tw * 0.5, 22);
        c.stroke();
        c.strokeStyle = ink;
        c.lineWidth = 1.4;
        c.stroke();
      }

      // Kepala boneka kraken bundar jahit
      const kG = c.createRadialGradient(-6, -12, 3, 0, -6, 22);
      kG.addColorStop(0, '#5ef0dc');
      kG.addColorStop(0.65, '#1fa69e');
      kG.addColorStop(1, '#0e5c63');
      fillCircle(c, 0, -7, 17.5, kG, ink, 2.2);

      // Jahitan kain di dahi
      c.strokeStyle = 'rgba(255, 240, 190, 0.65)';
      c.lineWidth = 1.4;
      c.setLineDash([3, 3]);
      c.beginPath();
      c.arc(0, -7, 14.5, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      c.setLineDash([]);

      // Topi Perahu Kertas Laksamana!
      c.fillStyle = '#fff5df';
      c.beginPath();
      c.moveTo(-18, -20);
      c.lineTo(18, -20);
      c.lineTo(10, -29);
      c.lineTo(0, -37);
      c.lineTo(-10, -29);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
      fillCircle(c, 0, -25, 3.2, '#ffcf56', ink, 1.2);

      // Gelembung sabun bercahaya melayang
      const bY = -16 - ((t * 14) % 18);
      fillCircle(c, 19, bY, 4, 'rgba(160, 255, 248, 0.55)', '#ffffff', 1);
      fillCircle(c, -20, bY + 9, 3, 'rgba(160, 255, 248, 0.5)', '#ffffff', 1);

      drawButtonEye(c, -6.5, -7, 4, '#ffd56b', '#69ffe5', sleeping, excited);
      drawButtonEye(c, 6.5, -7, 4, '#ffd56b', '#69ffe5', sleeping, excited);
      break;
    }

    case 'prismdoll': {
      // NONA PRISMA — ELITE Lentera Kaca Patri Melayang!
      // Jubah kristal berlian
      const pG = c.createLinearGradient(-16, -24, 16, 22);
      pG.addColorStop(0, '#78f5ff');
      pG.addColorStop(0.5, '#2bb8b0');
      pG.addColorStop(1, '#58348a');
      c.beginPath();
      c.moveTo(0, -34);
      c.lineTo(18, -4);
      c.lineTo(11, 22);
      c.lineTo(-11, 22);
      c.lineTo(-18, -4);
      c.closePath();
      c.fillStyle = pG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.1;
      c.stroke();

      // Garis kaca patri
      c.strokeStyle = 'rgba(255,255,255,0.55)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, -34);
      c.lineTo(0, 22);
      c.moveTo(-18, -4);
      c.lineTo(18, -4);
      c.stroke();

      // Wajah lentera bercahaya
      fillCircle(c, 0, -10, 10.5, '#fff5e6', ink, 1.8);
      drawButtonEye(c, -4.5, -10, 3, '#ff5274', '#8cf7ff', sleeping, excited);
      drawButtonEye(c, 4.5, -10, 3, '#ff5274', '#8cf7ff', sleeping, excited);

      // 2 prisma kecil mengorbit
      const oa = t * (excited ? 4.2 : 1.8);
      fillCircle(c, Math.cos(oa) * 23, -8 + Math.sin(oa) * 6, 3.6, '#ff85a8', ink, 1.2);
      fillCircle(c, Math.cos(oa + Math.PI) * 23, -8 + Math.sin(oa + Math.PI) * 6, 3.6, '#8cf7ff', ink, 1.2);
      break;
    }

    case 'somnus':
    default: {
      // FINAL BOSS: LORD SOMNUS — Raja Burung Hantu Selimut Bintang & Tongkat Lembah Ganda!
      // Sayap jubah selimut bintang mengembang agung
      const wingSpread = excited ? 0.22 + Math.sin(t * 6) * 0.14 : 0.08 + Math.sin(t * 2.2) * 0.06;
      c.save();
      c.rotate(-wingSpread);
      c.fillStyle = '#3c1438';
      c.beginPath();
      c.moveTo(-6, -10);
      c.quadraticCurveTo(-36, -6, -32, 18);
      c.quadraticCurveTo(-18, 22, -6, 14);
      c.closePath();
      c.fill();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();

      c.save();
      c.rotate(wingSpread);
      c.fillStyle = '#3c1438';
      c.beginPath();
      c.moveTo(6, -10);
      c.quadraticCurveTo(36, -6, 32, 18);
      c.quadraticCurveTo(18, 22, 6, 14);
      c.closePath();
      c.fill();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();

      // Tongkat Jungkat-Jungkit Lembah Ganda di sisi kanan
      c.save();
      c.translate(22, -4);
      c.rotate(Math.sin(t * 2.6) * 0.18);
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(0, 24);
      c.lineTo(0, -24);
      c.moveTo(-11, -18);
      c.lineTo(11, -22);
      c.stroke();
      fillCircle(c, -11, -18, 3.5, '#ff5274', ink, 1.2);
      fillCircle(c, 11, -22, 4.2, '#57f5d2', ink, 1.2);
      c.restore();

      // Tubuh selimut beludru merah-plum dengan taburan bintang
      const sG = c.createRadialGradient(-5, -6, 3, 0, 2, 24);
      sG.addColorStop(0, '#c42d56');
      sG.addColorStop(0.65, '#6e163b');
      sG.addColorStop(1, '#2b0920');
      c.beginPath();
      c.ellipse(0, 3, 19, 22, 0, 0, Math.PI * 2);
      c.fillStyle = sG;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.3;
      c.stroke();

      // Garis jahitan berlian selimut + bintang mini
      c.strokeStyle = 'rgba(255, 207, 86, 0.45)';
      c.lineWidth = 1.2;
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(-10, 6);
      c.lineTo(0, 18);
      c.lineTo(10, 6);
      c.stroke();
      c.setLineDash([]);
      fillCircle(c, -7, 13, 1.5, '#ffe58f');
      fillCircle(c, 8, 11, 1.5, '#ffe58f');

      // Kerah bulu krem + wajah burung hantu agung
      c.fillStyle = '#fff2d6';
      c.beginPath();
      c.ellipse(0, -10, 16, 12, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();

      // Rumbai tanduk bulu kerajaan
      c.fillStyle = '#d93258';
      c.beginPath();
      c.moveTo(-14, -18);
      c.lineTo(-22, -30);
      c.lineTo(-4, -22);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(14, -18);
      c.lineTo(22, -30);
      c.lineTo(4, -22);
      c.closePath();
      c.fill();
      c.stroke();

      // Mahkota Astrolabe Emas melayang & berputar perlahan!
      const crownY = -30 + Math.sin(t * 3.5) * 2;
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.moveTo(-12, crownY + 5);
      c.lineTo(-10, crownY - 6);
      c.lineTo(-4, crownY);
      c.lineTo(0, crownY - 10);
      c.lineTo(4, crownY);
      c.lineTo(10, crownY - 6);
      c.lineTo(12, crownY + 5);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.8;
      c.stroke();
      fillCircle(c, 0, crownY - 2, 2.8, '#ff4567', ink, 1);

      // Mata Kancing Jam Pasir Emas Menyala!
      drawButtonEye(c, -6.5, -11, 4.4, '#ffcf56', '#ff9b42', sleeping, excited);
      drawButtonEye(c, 6.5, -11, 4.4, '#ffcf56', '#ff9b42', sleeping, excited);
      // Paruh emas
      c.fillStyle = '#ffb838';
      c.beginPath();
      c.moveTo(-3.5, -6);
      c.lineTo(3.5, -6);
      c.lineTo(0, -1);
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.stroke();
      break;
    }
  }

  c.restore();

  if (cleared) {
    drawSleepingZzz(c, cx + 14 * scale, cy - 22 * scale, t);
  }
}
