/**
 * Renderer Procedural Canvas2D Volumetrik untuk 11 Chibi Guardian Berbasis Bioma
 * — "Dedot: Derail the Error":
 *  1. Choo-Choo Grim     ('woodtrain')    — Mainan Kereta Kayu Jahat Bermuka
 *  2. Kapten Nutcracker  ('nutcracker')   — Tentara Kayu Nutcracker Berahang Engsel
 *  3. Aero-Lipat IX      ('paperplane')   — Pesawat Kertas Buku Matematika
 *  4. Kunci-Bot 99       ('windupbot')    — Robot Kaleng Putar Kunci Pegas
 *  5. Kaktus Boogie      ('boogiecactus') — Kaktus Goyang-Goyang Pot Terakota
 *  6. Frosty Globe       ('snowglobe')    — Bola Salju Kaca Manusia Salju Hidup
 *  7. Matryoshka Trio    ('matryoshka')   — Boneka Kayu Susun Rusia Trio
 *  8. Tangram Morf       ('tangram')      — Puzzle 7 Keping Pengubah Bentuk
 *  9. Kapal Otok-Otok    ('otokboat')     — Perahu Kaleng Etek-Etek Uap Nostalgia
 * 10. Kotak Melodi       ('musicbox')     — Kotak Musik Lavender & Balerina Putar
 * 11. KONDUKTOR ASTRO-POM ('astropom')    — Mechatron Proyektor Rasi Bintang Dinamis
 *
 * Renderer vektor Canvas2D tanpa shadowBlur/ctx.filter agar stabil 60 FPS.
 * crisp #191128 ink outlines (1.8-2.4px), volumetric gradients, & lively animations.
 */

import { getGuardianLore } from './ToyboxLore.ts';
import {
  drawConstellationHologram,
  drawStar,
  fillCircle,
  getTangramMorphState,
  TANGRAM_PIECES,
  traceTangramPiecePath,
} from './villains/VillainCommon.ts';

export interface ChibiDrawOptions {
  time: number;
  hovered?: boolean;
  selected?: boolean;
  cleared?: boolean;
  locked?: boolean;
  facing?: 1 | -1;
}

const INK = '#191128';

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
    c.strokeStyle = INK;
    c.lineWidth = Math.max(1.8, r * 0.44);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y + r * 0.15, r * 0.86, Math.PI * 0.12, Math.PI * 0.88);
    c.stroke();
    return;
  }
  if (excited) {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.45);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    fillCircle(c, x, y, r * 2.45, g);
  }
  const btnG = c.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.12, x, y, r);
  btnG.addColorStop(0, excited ? '#fff7cf' : glow);
  btnG.addColorStop(0.55, color);
  btnG.addColorStop(1, '#1d122e');
  fillCircle(c, x, y, r, btnG, INK, Math.max(1.3, r * 0.28));

  // Jahitan silang X khas mata kancing mainan
  c.strokeStyle = excited ? '#ffffff' : 'rgba(255,255,255,0.78)';
  c.lineWidth = Math.max(1.1, r * 0.24);
  c.lineCap = 'round';
  const d = r * 0.4;
  c.beginPath();
  c.moveTo(x - d, y - d);
  c.lineTo(x + d, y + d);
  c.moveTo(x + d, y - d);
  c.lineTo(x - d, y + d);
  c.stroke();

  // Kilau putih mungil di sudut atas kiri
  fillCircle(c, x - r * 0.34, y - r * 0.36, Math.max(0.7, r * 0.22), 'rgba(255,255,255,0.88)');
}

function drawMiniGear(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  rot: number,
  fill: string,
): void {
  const innerR = outerR * 0.72;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.1;
  c.stroke();
  fillCircle(c, 0, 0, outerR * 0.3, '#17395c', INK, 1.0);
  c.restore();
}

function drawMusicNote(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  alpha: number,
): void {
  if (alpha <= 0.03) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#ffe073';
  c.strokeStyle = INK;
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(-1.5, 3, 3.2, 2.2, -0.35, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1.2, 2.2);
  c.lineTo(1.2, -6.5);
  c.quadraticCurveTo(5.8, -5.8, 5.2, -1.6);
  c.stroke();
  c.strokeStyle = '#ffe073';
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}

function drawOrigamiWingman(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  rot: number,
  stripeCol: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);

  // Sayap atas
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-10, -7);
  c.lineTo(-6, 0);
  c.closePath();
  c.fillStyle = '#f8fbff';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.lineJoin = 'round';
  c.stroke();

  // Lipatan bawah teduh
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-6, 0);
  c.lineTo(-8, 6);
  c.closePath();
  c.fillStyle = '#9dbce6';
  c.fill();
  c.stroke();

  // Sayap depan
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-6, 0);
  c.lineTo(-11, 5);
  c.closePath();
  c.fillStyle = '#ffffff';
  c.fill();
  c.stroke();

  // Strip washi mini di ekor
  c.strokeStyle = stripeCol;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-7.5, -4.5);
  c.lineTo(-5.5, -1.8);
  c.stroke();

  c.restore();
}

function drawMiniMatryoshka(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tilt: number,
  topCol: string,
  botCol: string,
  trimCol: string,
  sleeping: boolean,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);

  const bodyG = c.createLinearGradient(-12, -22, 12, 18);
  bodyG.addColorStop(0, topCol);
  bodyG.addColorStop(1, botCol);

  // Siluet pir / jam pasir klasik Matryoshka
  c.beginPath();
  c.moveTo(0, -23);
  c.bezierCurveTo(10, -23, 12, -13, 9, -6);
  c.bezierCurveTo(14, 1, 15, 13, 10, 19);
  c.lineTo(-10, 19);
  c.bezierCurveTo(-15, 13, -14, 1, -9, -6);
  c.bezierCurveTo(-12, -13, -10, -23, 0, -23);
  c.closePath();
  c.fillStyle = bodyG;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.stroke();

  // Garis sambungan pinggang emas
  c.strokeStyle = trimCol;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-11, 3);
  c.quadraticCurveTo(0, 6, 11, 3);
  c.stroke();

  // Wajah oval krem
  c.fillStyle = '#fff0d8';
  c.strokeStyle = INK;
  c.lineWidth = 1.7;
  c.beginPath();
  c.ellipse(0, -11, 6.8, 6.2, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Pipi & mata mungil
  fillCircle(c, -4.2, -9.8, 1.8, 'rgba(245, 100, 115, 0.5)');
  fillCircle(c, 4.2, -9.8, 1.8, 'rgba(245, 100, 115, 0.5)');
  if (sleeping) {
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(-2.6, -11.4, 1.5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(2.6, -11.4, 1.5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
  } else {
    fillCircle(c, -2.7, -11.6, 1.5, INK);
    fillCircle(c, 2.7, -11.6, 1.5, INK);
    fillCircle(c, -3.1, -12.1, 0.55, '#ffffff');
    fillCircle(c, 2.3, -12.1, 0.55, '#ffffff');
  }
  // Senyum mungil + celemek bunga
  c.strokeStyle = '#a8263b';
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(0, -8.8, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();

  fillCircle(c, 0, 11, 4.4, trimCol, INK, 1.4);
  fillCircle(c, 0, 11, 1.8, '#fff7d4');

  c.restore();
}

function drawSleepingZzz(c: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  c.save();
  c.font = '700 11px "DynaPuff", sans-serif';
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
// RENDERER CHIBI GUARDIAN ORISINAL (11 ARKHETIPE BIOMA UNIK!)
// Coordinate budget (after translate & scale): x: [-30..+30], y: [-44..+24]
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
    : Math.sin(t * speed) * (excited ? 4.4 : 2.4);
  const squashX = excited ? 1 + Math.sin(t * speed * 2) * 0.042 : 1 + Math.sin(t * speed) * 0.018;
  const squashY = 2 - squashX;
  const blink = !cleared && !excited && Math.sin(t * 0.9 + cx * 0.05) > 0.965;
  const sleeping = cleared || blink;

  c.save();
  c.translate(cx, cy);
  if (locked) {
    // ZERO ctx.filter -> mulus 60 FPS di laptop standar
    c.globalAlpha *= 0.76;
  }

  // Bayangan kontak lembut di bawah chibi (y = 26)
  const shGrad = c.createRadialGradient(0, 26 * scale, 2, 0, 26 * scale, 26 * scale);
  shGrad.addColorStop(0, excited ? 'rgba(255, 210, 110, 0.48)' : 'rgba(10, 6, 22, 0.55)');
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

  switch (lore.archetype) {
    // =========================================================================
    // 1. CHOO-CHOO GRIM — Mainan Kereta Kayu Jahat Bermuka!
    // =========================================================================
    case 'woodtrain': {
      // Cincin uap mini mengepul dari cerobong di kiri-atas
      const steamRate = excited ? 1.55 : cleared ? 0.35 : 0.85;
      for (let i = 0; i < 3; i++) {
        const p = (t * steamRate + i * 0.33) % 1;
        const sx = -14 - p * 11 + Math.sin(p * 6 + i) * 2.1;
        const sy = -33 - p * 10;
        const sr = 2.6 + p * 4.2;
        const alpha = Math.sin(p * Math.PI) * (cleared ? 0.45 : 0.9);
        if (alpha > 0.04) {
          c.save();
          c.globalAlpha *= alpha;
          fillCircle(c, sx, sy, sr, '#fff9ec', 'rgba(120, 96, 130, 0.45)', 1.2);
          fillCircle(c, sx - sr * 0.25, sy - sr * 0.25, sr * 0.38, '#ffffff');
          c.restore();
        }
      }

      // Cerobong asap kayu hitam-kuningan melebar di kiri-atas
      const stackG = c.createLinearGradient(-19, -34, -9, -18);
      stackG.addColorStop(0, '#4d3b5c');
      stackG.addColorStop(0.5, '#261b33');
      stackG.addColorStop(1, '#150d21');
      c.beginPath();
      c.moveTo(-17, -15);
      c.lineTo(-16.5, -27);
      c.lineTo(-20, -33.5);
      c.lineTo(-8, -33.5);
      c.lineTo(-11.5, -27);
      c.lineTo(-11, -15);
      c.closePath();
      c.fillStyle = stackG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.stroke();
      // Cincin kuningan & bibir cerobong
      drawRoundedRect(c, -20.5, -34.5, 13, 3.2, 1.5);
      c.fillStyle = '#ffcf56';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();
      drawRoundedRect(c, -17.5, -24.5, 7, 2.5, 1);
      c.fillStyle = '#e5a83b';
      c.fill();

      // Kabin masinis kayu di kiri-belakang dengan atap melengkung
      const cabG = c.createLinearGradient(-25, -20, -5, 12);
      cabG.addColorStop(0, '#e8584a');
      cabG.addColorStop(0.65, '#b82c32');
      cabG.addColorStop(1, '#751822');
      drawRoundedRect(c, -24, -18, 21, 30, 4);
      c.fillStyle = cabG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Jendela kabin emas hangat
      drawRoundedRect(c, -20.5, -13, 11, 9.5, 2.5);
      c.fillStyle = '#ffe58c';
      c.fill();
      c.strokeStyle = '#633722';
      c.lineWidth = 1.6;
      c.stroke();
      // Palang jendela
      c.beginPath();
      c.moveTo(-15, -13);
      c.lineTo(-15, -3.5);
      c.stroke();

      // Atap kabin kayu kenari melengkung
      const roofG = c.createLinearGradient(-26, -24, -2, -16);
      roofG.addColorStop(0, '#a6633c');
      roofG.addColorStop(1, '#5e311d');
      c.beginPath();
      c.moveTo(-26.5, -17);
      c.quadraticCurveTo(-13.5, -26, -1.5, -17);
      c.lineTo(-3, -14.5);
      c.quadraticCurveTo(-13.5, -21, -25, -14.5);
      c.closePath();
      c.fillStyle = roofG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.stroke();

      // Silinder badan ketel lokomotif kayu merah + serat kayu kenari
      const barrelG = c.createLinearGradient(-12, -16, -12, 13);
      barrelG.addColorStop(0, '#f26552');
      barrelG.addColorStop(0.55, '#c93439');
      barrelG.addColorStop(1, '#7d1b26');
      drawRoundedRect(c, -15, -14, 24, 26, 7);
      c.fillStyle = barrelG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();
      // Pita kuningan melingkari ketel + garis serat kayu
      c.strokeStyle = '#f5c258';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-10, -13.5);
      c.lineTo(-10, 11.5);
      c.stroke();
      c.strokeStyle = 'rgba(72, 24, 18, 0.35)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-14, -7);
      c.lineTo(-4, -7);
      c.moveTo(-14, 2);
      c.lineTo(-4, 2);
      c.stroke();

      // Lampu depan kuningan mungil di atas muka ketel
      fillCircle(c, 7, -18.5, 4.2, '#f5c258', INK, 1.7);
      fillCircle(c, 8.2, -18.5, 2.2, excited ? '#ffffff' : '#fff0a3');

      // Sasis balok kayu kenari gelap di dasar
      const chasG = c.createLinearGradient(-25, 10, -25, 19);
      chasG.addColorStop(0, '#8f5232');
      chasG.addColorStop(1, '#4a2515');
      drawRoundedRect(c, -25, 10.5, 44, 7.5, 3);
      c.fillStyle = chasG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();

      // Pelindung rel / Cowcatcher grill runcing di depan-bawah (kanan)
      c.beginPath();
      c.moveTo(15, 11.5);
      c.lineTo(28.5, 22);
      c.lineTo(15, 22);
      c.closePath();
      c.fillStyle = '#b52832';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.stroke();
      // Kisi-kisi kuningan cowcatcher
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(17.5, 14);
      c.lineTo(24.5, 21.5);
      c.moveTo(16.5, 16.5);
      c.lineTo(20.5, 21.5);
      c.stroke();

      // 3 Roda kayu berjari-jari berputar + batang penghubung kuningan!
      const wheelRot = cleared ? 0.3 : t * (excited ? 10.5 : 4.5);
      const wheelXs = [-17.5, -4, 9.5];
      for (const wx of wheelXs) {
        const wy = 18.2;
        const wr = 5.8;
        fillCircle(c, wx, wy, wr, '#e8a848', INK, 2.0);
        fillCircle(c, wx, wy, wr * 0.68, '#b83238', '#612516', 1.1);
        // Jari-jari berputar
        c.strokeStyle = '#ffe294';
        c.lineWidth = 1.4;
        for (let k = 0; k < 4; k++) {
          const a = wheelRot + (k * Math.PI) / 2;
          c.beginPath();
          c.moveTo(wx, wy);
          c.lineTo(wx + Math.cos(a) * (wr - 1.5), wy + Math.sin(a) * (wr - 1.5));
          c.stroke();
        }
        fillCircle(c, wx, wy, 2.0, '#ffcf56', INK, 1.1);
      }
      // Batang penggerak roda kuningan bergerak melingkar
      const rodDx = Math.cos(wheelRot) * 2.2;
      const rodDy = Math.sin(wheelRot) * 2.2;
      c.strokeStyle = INK;
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-17.5 + rodDx, 18.2 + rodDy);
      c.lineTo(9.5 + rodDx, 18.2 + rodDy);
      c.stroke();
      c.strokeStyle = '#ffe07d';
      c.lineWidth = 1.6;
      c.stroke();

      // === MUKA KETEL KAYU JAHAT IKONIK DI DEPAN ===
      const fx = 7;
      const fy = -2.5;
      // Bingkai kuningan ketel berpaku keling
      const bezelG = c.createLinearGradient(fx - 16, fy - 16, fx + 16, fy + 16);
      bezelG.addColorStop(0, '#ffe28a');
      bezelG.addColorStop(0.5, '#d9932e');
      bezelG.addColorStop(1, '#7d4614');
      fillCircle(c, fx, fy, 16.5, bezelG, INK, 2.2);

      // Piringan muka kayu krem berukir + serat kayu
      const faceG = c.createRadialGradient(fx - 4, fy - 5, 2, fx, fy, 14.5);
      faceG.addColorStop(0, '#fff7e6');
      faceG.addColorStop(0.7, '#ebd0a4');
      faceG.addColorStop(1, '#bd8c5a');
      fillCircle(c, fx, fy, 13.6, faceG, INK, 1.8);

      // Garis serat kayu halus melengkung
      c.strokeStyle = 'rgba(138, 88, 44, 0.28)';
      c.lineWidth = 1.0;
      c.beginPath();
      c.arc(fx - 3, fy + 2, 10, -0.7, 0.7);
      c.stroke();

      // Mata bara emas mengancam
      drawButtonEye(c, fx - 5.2, fy - 2.6, 3.6, '#ff8e24', '#ffe066', sleeping, excited);
      drawButtonEye(c, fx + 5.2, fy - 2.6, 3.6, '#ff8e24', '#ffe066', sleeping, excited);

      // Alis kayu merah berkerut marah!
      const browTilt = excited ? 2.4 : cleared ? -1.4 : 1.4;
      c.fillStyle = '#cf2b38';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(fx - 10.5, fy - 9.2 - browTilt * 0.4);
      c.lineTo(fx - 1.2, fy - 5.8 + browTilt * 0.6);
      c.lineTo(fx - 2.2, fy - 3.6 + browTilt * 0.6);
      c.lineTo(fx - 11, fy - 6.6 - browTilt * 0.4);
      c.closePath();
      c.fill();
      c.stroke();

      c.beginPath();
      c.moveTo(fx + 10.5, fy - 9.2 - browTilt * 0.4);
      c.lineTo(fx + 1.2, fy - 5.8 + browTilt * 0.6);
      c.lineTo(fx + 2.2, fy - 3.6 + browTilt * 0.6);
      c.lineTo(fx + 11, fy - 6.6 - browTilt * 0.4);
      c.closePath();
      c.fill();
      c.stroke();

      // Hidung kenop kayu kecil
      fillCircle(c, fx, fy + 0.8, 2.2, '#e39e48', INK, 1.3);

      // Seringai bergigi kayu miring jahil (makin lebar saat excited!)
      const grinOpen = excited ? 5.6 : cleared ? 2.2 : 4.1;
      c.beginPath();
      c.moveTo(fx - 8.2, fy + 3.4);
      c.quadraticCurveTo(fx, fy + 5.2, fx + 8.6, fy + 2.4);
      c.quadraticCurveTo(fx + 5.5, fy + 5.6 + grinOpen, fx - 0.5, fy + 5.4 + grinOpen);
      c.quadraticCurveTo(fx - 6.8, fy + 5.2 + grinOpen * 0.7, fx - 8.2, fy + 3.4);
      c.closePath();
      c.fillStyle = '#2d1124';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();

      // Gigi-gigi ukiran kayu miring di dalam seringai
      if (!cleared) {
        c.fillStyle = '#fff9e8';
        c.strokeStyle = INK;
        c.lineWidth = 1.1;
        const toothPts = [-5.4, -2.1, 1.3, 4.6];
        toothPts.forEach((tx, ti) => {
          const th = ti % 2 === 0 ? grinOpen * 0.62 : grinOpen * 0.5;
          drawRoundedRect(c, fx + tx - 1.3, fy + 3.8, 2.7, Math.max(2.1, th), 0.7);
          c.fill();
          c.stroke();
        });
      }
      break;
    }

    // =========================================================================
    // 2. KAPTEN NUTCRACKER — Tentara Kayu Nutcracker Berahang Engsel!
    // =========================================================================
    case 'nutcracker': {
      // Tombak jangka kuningan berkilau di sisi kanan
      c.save();
      c.translate(20, 4);
      c.rotate(excited ? Math.sin(t * 7.5) * 0.16 - 0.12 : -0.07);
      // Gagang tombak
      c.strokeStyle = INK;
      c.lineWidth = 5.0;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 19);
      c.lineTo(0, -24);
      c.stroke();
      c.strokeStyle = '#e8b343';
      c.lineWidth = 2.6;
      c.stroke();
      // Ujung jangka/kaliper kuningan mengapit bintang
      c.strokeStyle = INK;
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(-5.5, -24);
      c.quadraticCurveTo(-7, -33, 0, -37);
      c.quadraticCurveTo(7, -33, 5.5, -24);
      c.stroke();
      c.strokeStyle = '#ffdf78';
      c.lineWidth = 2.0;
      c.stroke();
      drawStar(c, 0, -30, 5.2, 2.4, 4);
      c.fillStyle = '#fff3ad';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();

      // Sepatu bot hitam mengilap
      drawRoundedRect(c, -12.5, 16, 10, 8, 3.5);
      c.fillStyle = '#251c33';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();
      drawRoundedRect(c, 2.5, 16, 10, 8, 3.5);
      c.fill();
      c.stroke();
      // Kilau bot + gesper emas
      c.fillStyle = '#ffcf56';
      c.fillRect(-10.5, 17, 6, 2.2);
      c.fillRect(4.5, 17, 6, 2.2);

      // Lengan prajurit kiri & kanan
      const armSwing = excited ? Math.sin(t * 8) * 3 : 0;
      c.strokeStyle = INK;
      c.lineWidth = 7.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-13, 3);
      c.lineTo(-19, 10 - armSwing);
      c.moveTo(13, 3);
      c.lineTo(19, 8 + armSwing * 0.5);
      c.stroke();
      c.strokeStyle = '#d43244';
      c.lineWidth = 4.2;
      c.stroke();
      fillCircle(c, -19, 10 - armSwing, 3.3, '#f2cca0', INK, 1.5);
      fillCircle(c, 19, 8 + armSwing * 0.5, 3.3, '#f2cca0', INK, 1.5);

      // Jaket prajurit merah kerajaan volumetrik
      const coatG = c.createLinearGradient(-14, -2, 14, 18);
      coatG.addColorStop(0, '#f55863');
      coatG.addColorStop(0.6, '#c9263b');
      coatG.addColorStop(1, '#7a1426');
      drawRoundedRect(c, -14, -1, 28, 19, 6);
      c.fillStyle = coatG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Sabuk silang kuningan di dada + sabuk pinggang & gesper
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-12, 0);
      c.lineTo(12, 13);
      c.moveTo(12, 0);
      c.lineTo(-12, 13);
      c.stroke();
      c.fillStyle = '#251b33';
      c.fillRect(-13.5, 11.5, 27, 4.2);
      drawRoundedRect(c, -4.2, 10.6, 8.4, 6, 1.5);
      c.fillStyle = '#ffdf78';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();

      // Epaulet bahu emas berumbai!
      for (const sx of [-14.5, 14.5]) {
        c.fillStyle = '#ffcf56';
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(sx, 0, 5.2, 3.2, sx < 0 ? -0.25 : 0.25, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Rumbai emas
        c.strokeStyle = '#ffd966';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(sx - 2, 2.5);
        c.lineTo(sx - 2.5, 5.6);
        c.moveTo(sx + 2, 2.5);
        c.lineTo(sx + 2.5, 5.6);
        c.stroke();
      }

      // Kepala kayu dipernis bundar
      const headG = c.createRadialGradient(-4, -18, 2, 0, -14, 15.5);
      headG.addColorStop(0, '#fff0d9');
      headG.addColorStop(0.7, '#e8bc8e');
      headG.addColorStop(1, '#b57e52');
      fillCircle(c, 0, -14, 14.2, headG, INK, 2.1);

      // === RAHANG KAYU BERENGSEL KOTAK MENGUNYAH (CHOMPING!) ===
      const chomp = cleared ? 0 : Math.abs(Math.sin(t * (excited ? 11.5 : 4.8))) * (excited ? 4.4 : 2.6);
      // Rongga mulut hitam
      drawRoundedRect(c, -7.8, -7.5, 15.6, 5.5 + chomp, 2);
      c.fillStyle = '#241126';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.stroke();

      // Gigi gading kotak atas
      c.fillStyle = '#fffdf2';
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      for (let gi = -2; gi < 2; gi++) {
        c.fillRect(gi * 3.5 + 0.3, -7.2, 3.1, 2.8);
        c.strokeRect(gi * 3.5 + 0.3, -7.2, 3.1, 2.8);
      }

      // Rahang bawah berengsel + gigi bawah + janggut kayu kotak
      c.save();
      c.translate(0, chomp);
      for (let gi = -2; gi < 2; gi++) {
        c.fillStyle = '#fffdf2';
        c.fillRect(gi * 3.5 + 0.3, -4.6, 3.1, 2.7);
        c.strokeRect(gi * 3.5 + 0.3, -4.6, 3.1, 2.7);
      }
      drawRoundedRect(c, -8.2, -2.0, 16.4, 5.4, 2);
      c.fillStyle = '#dfae7e';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.stroke();
      // Janggut putih kotak khas Nutcracker
      drawRoundedRect(c, -3.6, 0.2, 7.2, 5.2, 1.5);
      c.fillStyle = '#fff8eb';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();
      // Pin engsel kuningan di sudut rahang
      fillCircle(c, -6.5, 0.4, 1.3, '#ffcf56', INK, 0.9);
      fillCircle(c, 6.5, 0.4, 1.3, '#ffcf56', INK, 0.9);
      c.restore();

      // Pipi merah merona + hidung kayu bulat
      fillCircle(c, -9.8, -11.5, 2.9, 'rgba(240, 82, 98, 0.5)');
      fillCircle(c, 9.8, -11.5, 2.9, 'rgba(240, 82, 98, 0.5)');
      fillCircle(c, 0, -11.4, 2.3, '#e8a87c', INK, 1.3);

      // Kumis melengkung tebal khas komandan
      c.strokeStyle = '#331c24';
      c.lineWidth = 3.0;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -8.5);
      c.bezierCurveTo(-5, -11.5, -10.5, -6.5, -13, -9.5);
      c.moveTo(0, -8.5);
      c.bezierCurveTo(5, -11.5, 10.5, -6.5, 13, -9.5);
      c.stroke();

      // Mata kancing & alis tegas
      drawButtonEye(c, -5.5, -15.8, 3.4, '#241738', '#ffcf56', sleeping, excited);
      drawButtonEye(c, 5.5, -15.8, 3.4, '#241738', '#ffcf56', sleeping, excited);
      c.strokeStyle = '#2e1824';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-9.5, -20);
      c.lineTo(-2.5, -18.5);
      c.moveTo(9.5, -20);
      c.lineTo(2.5, -18.5);
      c.stroke();

      // Jambul bulu empuk di puncak topi Shako
      const plumeWobble = Math.sin(t * (excited ? 9 : 3.5)) * 1.6;
      fillCircle(c, plumeWobble, -40.5, 4.4, '#fff8e3', INK, 1.6);
      fillCircle(c, plumeWobble - 2, -41.5, 2.6, '#ffdf78');

      // Topi Shako beludru merah-emas tinggi!
      const hatG = c.createLinearGradient(-13, -38, 13, -23);
      hatG.addColorStop(0, '#e33b4f');
      hatG.addColorStop(0.55, '#a81c31');
      hatG.addColorStop(1, '#5e0e1e');
      c.beginPath();
      c.moveTo(-14, -37.5);
      c.lineTo(14, -37.5);
      c.lineTo(11.5, -23.5);
      c.lineTo(-11.5, -23.5);
      c.closePath();
      c.fillStyle = hatG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();
      // Pita emas & klep visor gelap
      c.fillStyle = '#ffcf56';
      c.fillRect(-13.5, -36.5, 27, 3.0);
      c.fillRect(-12, -26.5, 24, 3.0);
      c.beginPath();
      c.ellipse(0, -23.2, 13.8, 2.8, 0, 0, Math.PI * 2);
      c.fillStyle = '#241933';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();
      // Lencana bintang emas di tengah Shako
      drawStar(c, 0, -31.2, 5.2, 2.4, 5);
      c.fillStyle = '#ffe27a';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.stroke();
      break;
    }

    // =========================================================================
    // 3. AERO-LIPAT IX — Pesawat Kertas Origami Buku Matematika!
    // =========================================================================
    case 'paperplane': {
      // Garis pita angin bergelombang lembut di belakang
      c.save();
      c.strokeStyle = excited ? 'rgba(122, 212, 255, 0.85)' : 'rgba(130, 198, 248, 0.55)';
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      for (let wi = 0; wi < 2; wi++) {
        const wy = wi === 0 ? -17 : 13;
        const phase = t * (excited ? 8 : 4) + wi * 2.1;
        c.beginPath();
        c.moveTo(-28, wy + Math.sin(phase) * 3);
        c.bezierCurveTo(
          -18,
          wy - 5 + Math.cos(phase) * 3,
          -6,
          wy + 5 - Math.sin(phase) * 2.5,
          6,
          wy - 2,
        );
        c.stroke();
      }
      c.restore();

      // 2 Pesawat kertas mini pengawal di arus angin belakang
      const wingBob1 = Math.sin(t * 3.8 + 0.8) * 3.2;
      const wingBob2 = Math.sin(t * 3.8 + 2.6) * 3.0;
      drawOrigamiWingman(c, -19, -20 + wingBob1, 0.72, -0.22 + Math.sin(t * 3) * 0.08, '#ff6454');
      drawOrigamiWingman(c, -18, 12 + wingBob2, 0.64, -0.14 + Math.cos(t * 3) * 0.08, '#4c94e8');

      // Pesawat kertas utama menukik diagonal dengan banking tilt!
      const bank = Math.sin(t * (excited ? 6.2 : 2.7)) * (excited ? 0.14 : 0.075);
      c.save();
      c.translate(2, -3);
      c.rotate(-0.18 + bank);

      // Faset 1: Sayap atas jauh
      c.beginPath();
      c.moveTo(25, -4);
      c.lineTo(-22, -16);
      c.lineTo(-12, -2);
      c.closePath();
      const topWingG = c.createLinearGradient(-20, -16, 20, -2);
      topWingG.addColorStop(0, '#eef5ff');
      topWingG.addColorStop(1, '#ffffff');
      c.fillStyle = topWingG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.stroke();

      // Strip washi tape merah di ujung sayap atas
      c.strokeStyle = '#ff5c5c';
      c.lineWidth = 3.0;
      c.beginPath();
      c.moveTo(-18, -12.5);
      c.lineTo(-11.5, -10.2);
      c.stroke();

      // Faset 2: Lembah lipatan tengah teduh
      c.beginPath();
      c.moveTo(25, -4);
      c.lineTo(-12, -2);
      c.lineTo(-16, 8);
      c.closePath();
      const grooveG = c.createLinearGradient(-14, 0, 18, 4);
      grooveG.addColorStop(0, '#9cbbe6');
      grooveG.addColorStop(1, '#cadcf5');
      c.fillStyle = grooveG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.stroke();

      // Faset 3: Perut lunas bawah terlipat
      c.beginPath();
      c.moveTo(25, -4);
      c.lineTo(-16, 8);
      c.lineTo(-11, 16);
      c.closePath();
      const keelG = c.createLinearGradient(-15, 8, 12, 10);
      keelG.addColorStop(0, '#6a8cc2');
      keelG.addColorStop(1, '#98b6e3');
      c.fillStyle = keelG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.stroke();

      // Faset 4: Sayap depan utama (kertas buku kotak-kotak matematika!)
      const traceFrontWing = () => {
        c.beginPath();
        c.moveTo(25, -4);
        c.lineTo(-12, -2);
        c.lineTo(-23, 13);
        c.closePath();
      };
      traceFrontWing();
      const frontG = c.createLinearGradient(-22, 12, 22, -4);
      frontG.addColorStop(0, '#f0f6ff');
      frontG.addColorStop(0.55, '#fffef9');
      frontG.addColorStop(1, '#ffffff');
      c.fillStyle = frontG;
      c.fill();

      // Tekstur garis kotak-kotak buku matematika + garis margin merah muda (di-clip ke sayap depan)
      c.save();
      traceFrontWing();
      c.clip();
      c.strokeStyle = 'rgba(76, 148, 232, 0.34)';
      c.lineWidth = 1.0;
      for (let gx = -22; gx <= 24; gx += 6) {
        c.beginPath();
        c.moveTo(gx, -10);
        c.lineTo(gx, 16);
        c.stroke();
      }
      for (let gy = -8; gy <= 14; gy += 6) {
        c.beginPath();
        c.moveTo(-24, gy);
        c.lineTo(26, gy);
        c.stroke();
      }
      // Garis margin buku catatan pink
      c.strokeStyle = 'rgba(238, 92, 122, 0.48)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-24, 5.5);
      c.lineTo(24, 1.5);
      c.stroke();
      // Strip washi-tape merah & kuning di ujung sayap depan!
      c.fillStyle = '#ff5e57';
      c.fillRect(-20, 7.5, 9, 3.2);
      c.fillStyle = '#ffcf56';
      c.fillRect(-16, 10.5, 7, 2.4);
      c.restore();

      // Garis tinta luar sayap depan
      traceFrontWing();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.lineJoin = 'round';
      c.stroke();

      // === KACAMATA PILOT KARDUS DI MONCONG PESAWAT ===
      // Tali karet cokelat melingkari moncong
      c.strokeStyle = '#633c29';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(1.5, -5.8);
      c.lineTo(15.5, -4.6);
      c.stroke();

      // 2 Lensa kacamata pilot kardus + cahaya biru langit
      const goggles = [
        { gx: 5.5, gy: -4.2, gr: 4.5 },
        { gx: 13.8, gy: -3.2, gr: 4.1 },
      ];
      for (const g of goggles) {
        // Bingkai kardus tebal
        fillCircle(c, g.gx, g.gy, g.gr + 1.3, '#d69c60', INK, 1.6);
        if (sleeping) {
          fillCircle(c, g.gx, g.gy, g.gr - 0.2, '#b9d8f5', INK, 1.1);
          c.strokeStyle = INK;
          c.lineWidth = 1.6;
          c.beginPath();
          c.arc(g.gx, g.gy + 0.4, g.gr * 0.55, 0.12 * Math.PI, 0.88 * Math.PI);
          c.stroke();
        } else {
          const lensG = c.createRadialGradient(
            g.gx - 1.2,
            g.gy - 1.2,
            0.5,
            g.gx,
            g.gy,
            g.gr,
          );
          lensG.addColorStop(0, excited ? '#ffffff' : '#d6f9ff');
          lensG.addColorStop(0.55, excited ? '#66e3ff' : '#3fb5ff');
          lensG.addColorStop(1, '#195aa8');
          fillCircle(c, g.gx, g.gy, g.gr - 0.1, lensG, INK, 1.2);
          // Kilau putih melengkung di kaca kacamata
          fillCircle(c, g.gx - g.gr * 0.35, g.gy - g.gr * 0.35, g.gr * 0.28, '#ffffff');
        }
      }

      // Pipi blush & seringai pilot jahil di hidung pesawat
      fillCircle(c, 5, 2.2, 2.0, 'rgba(255, 112, 128, 0.45)');
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(8.5, 2.8);
      c.quadraticCurveTo(13, excited ? 5.6 : 4.2, 16.8, 1.6);
      c.stroke();

      c.restore();
      break;
    }

    // =========================================================================
    // 4. KUNCI-BOT 99 — Robot Kaleng Putar Kunci Pegas Raksasa!
    // =========================================================================
    case 'windupbot': {
      // === KUNCI PUTAR KUPU-KUPU EMAS RAKSASA BERPUTAR DI PUNGGUNG/KANAN ===
      const keySpin = cleared ? 0.4 : t * (excited ? 10.5 : 4.2);
      const keyScaleY = 0.32 + 0.68 * Math.abs(Math.cos(keySpin));
      c.save();
      c.translate(13, 5);
      // Poros kuningan keluar dari punggung
      c.strokeStyle = INK;
      c.lineWidth = 5.0;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-2, 0);
      c.lineTo(8, 0);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.6;
      c.stroke();

      // Sayap kupu-kupu kunci putar berotasi perspektif!
      c.save();
      c.translate(10.5, 0);
      c.scale(1, keyScaleY);
      const keyG = c.createLinearGradient(-4, -13, 6, 13);
      keyG.addColorStop(0, '#fff09e');
      keyG.addColorStop(0.5, '#f2b838');
      keyG.addColorStop(1, '#a66816');
      // Lubang atas & bawah kupu-kupu
      for (const dir of [-1, 1]) {
        c.beginPath();
        c.ellipse(1.5, dir * 7.2, 5.2, 6.2, 0, 0, Math.PI * 2);
        c.fillStyle = keyG;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.stroke();
        // Lubang dalam kunci
        c.beginPath();
        c.ellipse(1.8, dir * 7.2, 2.2, 3.1, 0, 0, Math.PI * 2);
        c.fillStyle = '#33244a';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.stroke();
      }
      c.restore();

      // Percikan klik kuningan saat kunci berputar!
      if (!cleared && Math.abs(Math.cos(keySpin)) > 0.82) {
        c.strokeStyle = excited ? '#fff6a6' : '#ffcf56';
        c.lineWidth = 1.6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(14, -12);
        c.lineTo(17, -15.5);
        c.moveTo(16.5, 0);
        c.lineTo(20, 0);
        c.moveTo(14, 12);
        c.lineTo(17, 15.5);
        c.stroke();
      }
      c.restore();

      // Lengan pegas akordeon + capit merah-kuningan
      const armWave = Math.sin(t * (excited ? 9.5 : 3.4)) * (excited ? 4.5 : 2.0);
      // Lengan kiri
      c.strokeStyle = INK;
      c.lineWidth = 5.4;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-13, 4);
      c.lineTo(-16.5, 2 - armWave * 0.4);
      c.lineTo(-19.5, 6 - armWave * 0.7);
      c.lineTo(-22.5, 3 - armWave);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.6;
      c.stroke();
      // Capit kiri berbentuk C
      c.strokeStyle = INK;
      c.lineWidth = 4.6;
      c.beginPath();
      c.arc(-25.5, 3 - armWave, 3.4, -0.75 * Math.PI, 0.75 * Math.PI, true);
      c.stroke();
      c.strokeStyle = '#e84d58';
      c.lineWidth = 2.2;
      c.stroke();

      // Lengan kanan depan sedikit mengayun
      c.strokeStyle = INK;
      c.lineWidth = 5.0;
      c.beginPath();
      c.moveTo(12, 11);
      c.lineTo(16, 14 + armWave * 0.5);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.4;
      c.stroke();
      fillCircle(c, 17.5, 14.5 + armWave * 0.5, 2.8, '#e84d58', INK, 1.4);

      // Kaki balok kaleng + roda kecil
      drawRoundedRect(c, -12, 17, 9.5, 6.5, 2.5);
      c.fillStyle = '#285e96';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.stroke();
      drawRoundedRect(c, 2.5, 17, 9.5, 6.5, 2.5);
      c.fill();
      c.stroke();
      fillCircle(c, -7.2, 23.2, 2.0, '#e84d58', INK, 1.1);
      fillCircle(c, 7.2, 23.2, 2.0, '#e84d58', INK, 1.1);

      // Tubuh kotak kaleng teal-kobalt terpaku keling kuningan
      const bodyG = c.createLinearGradient(-14, -3, 14, 18);
      bodyG.addColorStop(0, '#5ac4f0');
      bodyG.addColorStop(0.55, '#297eb8');
      bodyG.addColorStop(1, '#164575');
      drawRoundedRect(c, -14, -3, 28, 21, 5);
      c.fillStyle = bodyG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Paku keling kuningan di 4 sudut dada
      for (const [rx, ry] of [
        [-11.2, -0.2],
        [11.2, -0.2],
        [-11.2, 15.2],
        [11.2, 15.2],
      ]) {
        fillCircle(c, rx, ry, 1.4, '#ffdf78', INK, 0.9);
      }

      // Jendela kaca dada berpendar berisi roda gigi kuningan berputar!
      drawRoundedRect(c, -9.5, 0.5, 19, 13.5, 3.5);
      const winG = c.createRadialGradient(0, 7, 1.5, 0, 7, 11);
      winG.addColorStop(0, '#4be6ff');
      winG.addColorStop(0.55, '#195c8a');
      winG.addColorStop(1, '#0d2542');
      c.fillStyle = winG;
      c.fill();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.8;
      c.stroke();

      // 2 Roda gigi kuningan berputar di dalam jendela dada
      c.save();
      drawRoundedRect(c, -8.8, 1.2, 17.6, 12.1, 3);
      c.clip();
      const gearRot = cleared ? 0.2 : t * (excited ? 7.5 : 3.2);
      drawMiniGear(c, -3.4, 7.6, 4.6, 7, gearRot, '#ffcf56');
      drawMiniGear(c, 4.2, 5.8, 3.6, 6, -gearRot * 1.25 + 0.4, '#f09c38');
      // Kilau kaca diagonal
      c.strokeStyle = 'rgba(255,255,255,0.45)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-8, 4);
      c.lineTo(-3, 0);
      c.stroke();
      c.restore();

      // Antena pegas spiral + bola cyan bercahaya di puncak!
      c.strokeStyle = INK;
      c.lineWidth = 3.8;
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(-3, -29.5);
      c.lineTo(3, -32.5);
      c.lineTo(-2.5, -35.5);
      c.lineTo(0, -37.5);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.8;
      c.stroke();

      const orbPulse = 0.85 + 0.22 * Math.sin(t * (excited ? 12 : 5));
      const orbGlow = c.createRadialGradient(0, -39.5, 1, 0, -39.5, 9 * orbPulse);
      orbGlow.addColorStop(0, 'rgba(115, 245, 255, 0.92)');
      orbGlow.addColorStop(1, 'rgba(115, 245, 255, 0)');
      fillCircle(c, 0, -39.5, 9 * orbPulse, orbGlow);
      fillCircle(c, 0, -39.5, 3.8, '#8cf6ff', INK, 1.6);
      fillCircle(c, -1.2, -40.7, 1.2, '#ffffff');

      // Baut telinga kuningan kiri & kanan helm
      drawRoundedRect(c, -16.5, -18, 4.5, 7, 1.5);
      c.fillStyle = '#ffcf56';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();
      drawRoundedRect(c, 12, -18, 4.5, 7, 1.5);
      c.fill();
      c.stroke();

      // Kepala helm kaleng kubah retro
      const headG = c.createLinearGradient(-13, -27, 13, -3);
      headG.addColorStop(0, '#6cd2fa');
      headG.addColorStop(0.55, '#2f8bc7');
      headG.addColorStop(1, '#184b80');
      c.beginPath();
      c.moveTo(-13, -4);
      c.lineTo(-13, -15);
      c.arc(0, -15, 13, Math.PI, 0);
      c.lineTo(13, -4);
      c.closePath();
      c.fillStyle = headG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();
      // Kilau kaleng di kubah
      c.strokeStyle = 'rgba(255,255,255,0.52)';
      c.lineWidth = 2.0;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -15, 9.5, Math.PI * 1.15, Math.PI * 1.48);
      c.stroke();

      // Visor gelap + mata kancing cyan menyala
      drawRoundedRect(c, -10.5, -19, 21, 9.2, 4);
      c.fillStyle = '#14223d';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();
      drawButtonEye(c, -5.2, -14.4, 3.2, '#35d9ff', '#9bf7ff', sleeping, excited);
      drawButtonEye(c, 5.2, -14.4, 3.2, '#35d9ff', '#9bf7ff', sleeping, excited);

      // Kisi mulut robot ramah
      drawRoundedRect(c, -6.5, -8.2, 13, 3.0, 1.2);
      c.fillStyle = '#ffe588';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();
      c.beginPath();
      c.moveTo(-2.2, -8.2);
      c.lineTo(-2.2, -5.2);
      c.moveTo(2.2, -8.2);
      c.lineTo(2.2, -5.2);
      c.stroke();
      break;
    }

    // =========================================================================
    // 5. KAKTUS BOOGIE — Kaktus Goyang-Goyang Pot Terakota Sinusoidal!
    // =========================================================================
    case 'boogiecactus': {
      const danceFreq = excited ? 7.5 : cleared ? 1.5 : 3.6;
      const sway = cleared ? Math.sin(t * danceFreq) * 1.2 : Math.sin(t * danceFreq) * (excited ? 5.8 : 4.6);
      const armPhaseL = Math.sin(t * danceFreq) * (excited ? 5.2 : 3.6);
      const armPhaseR = Math.sin(t * danceFreq + Math.PI) * (excited ? 5.2 : 3.6);

      // Lengan kaktus kiri melambai bergelombang sinus (out-of-phase!)
      const drawCactusArm = (side: -1 | 1, yAttach: number, lift: number) => {
        const ax0 = side * 7 + sway * 0.4;
        const ax1 = side * 19 + sway * 0.55;
        const ax2 = side * 20.5 + sway * 0.7;
        const ay2 = yAttach - 10 + lift;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        // Garis tepi tinta tebal
        c.strokeStyle = INK;
        c.lineWidth = 10.6;
        c.beginPath();
        c.moveTo(ax0, yAttach);
        c.quadraticCurveTo(ax1, yAttach + 1, ax2, ay2);
        c.stroke();
        // Isi hijau zamrud cerah
        c.strokeStyle = '#3eb55b';
        c.lineWidth = 6.6;
        c.stroke();
        // Highlight sisi terang
        c.strokeStyle = '#80f28a';
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(ax0, yAttach - 1.5);
        c.quadraticCurveTo(ax1 - side * 1.2, yAttach - 0.5, ax2 - side * 1.0, ay2);
        c.stroke();
        // Duri mungil di lengan
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(ax2 + side * 3.5, ay2 - 1);
        c.lineTo(ax2 + side * 6.0, ay2 - 3);
        c.moveTo(ax2, ay2 - 4);
        c.lineTo(ax2, ay2 - 6.5);
        c.stroke();
      };
      drawCactusArm(-1, -4, armPhaseL);
      drawCactusArm(1, -7, armPhaseR);

      // Batang kaktus zamrud bergerigi yang melengkung elastis kiri-kanan!
      const cactG = c.createLinearGradient(-12 + sway * 0.5, -26, 12 + sway * 0.5, 8);
      cactG.addColorStop(0, '#85f57a');
      cactG.addColorStop(0.5, '#3eb55b');
      cactG.addColorStop(1, '#1f6e3a');

      c.beginPath();
      c.moveTo(-10.5, 9);
      c.quadraticCurveTo(-11.5 + sway * 0.5, -10, -10.5 + sway, -22);
      c.arc(sway, -22, 10.5, Math.PI, 0);
      c.quadraticCurveTo(11.5 + sway * 0.5, -10, 10.5, 9);
      c.closePath();
      c.fillStyle = cactG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.stroke();

      // Garis rusuk vertikal kaktus mengikuti kelengkungan goyangan
      c.strokeStyle = 'rgba(20, 74, 40, 0.42)';
      c.lineWidth = 1.4;
      for (const rx of [-4.8, 0, 4.8]) {
        c.beginPath();
        c.moveTo(rx, 8);
        c.quadraticCurveTo(rx + sway * 0.5, -10, rx * 0.85 + sway, -30);
        c.stroke();
      }
      // Kumpulan duri V imut di tepi batang
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      const spineYs = [-21, -12, -2];
      spineYs.forEach((sy, idx) => {
        const ratio = (9 - sy) / 31;
        const sx = sway * ratio;
        const off = idx % 2 === 0 ? 10.5 : 11;
        c.beginPath();
        c.moveTo(sx - off, sy);
        c.lineTo(sx - off - 3, sy - 1.5);
        c.moveTo(sx - off, sy);
        c.lineTo(sx - off - 2.6, sy + 1.5);
        c.moveTo(sx + off, sy);
        c.lineTo(sx + off + 3, sy - 1.5);
        c.moveTo(sx + off, sy);
        c.lineTo(sx + off + 2.6, sy + 1.5);
        c.stroke();
      });

      // Mahkota bunga gurun merah-koral & emas mekar di puncak kepala!
      c.save();
      c.translate(sway, -33.5);
      c.rotate(sway * 0.04);
      for (let pi = 0; pi < 5; pi++) {
        const a = -Math.PI * 0.5 + (pi * Math.PI * 2) / 5;
        const px = Math.cos(a) * 4.6;
        const py = Math.sin(a) * 3.6;
        fillCircle(c, px, py, 3.8, pi % 2 === 0 ? '#ff695e' : '#e63e4f', INK, 1.5);
      }
      fillCircle(c, 0, 0, 3.2, '#ffe066', INK, 1.3);
      c.restore();

      // Wajah ceria menari di bagian atas batang kaktus
      const faceX = sway * 0.82;
      const faceY = -16.5;
      fillCircle(c, faceX - 6.8, faceY + 2.8, 2.5, 'rgba(255, 110, 125, 0.55)');
      fillCircle(c, faceX + 6.8, faceY + 2.8, 2.5, 'rgba(255, 110, 125, 0.55)');
      drawButtonEye(c, faceX - 4.4, faceY - 0.5, 3.2, '#241838', '#9effaa', sleeping, excited);
      drawButtonEye(c, faceX + 4.4, faceY - 0.5, 3.2, '#241838', '#9effaa', sleeping, excited);

      // Senyum goyang riang-jahil
      if (excited) {
        c.beginPath();
        c.arc(faceX, faceY + 3.2, 4.2, 0.05 * Math.PI, 0.95 * Math.PI);
        c.closePath();
        c.fillStyle = '#a8223e';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.stroke();
      } else {
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(faceX, faceY + 2.4, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
        c.stroke();
      }

      // === POT TERAKOTA GURUN BERMOTIF ZIGZAG (y: 6..24) ===
      // Gundukan tanah pasir keemasan di dalam bibir pot
      c.fillStyle = '#e5b869';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 7.5, 14, 3.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Badan pot trapesium terakota
      const potG = c.createLinearGradient(-15, 10, 15, 24);
      potG.addColorStop(0, '#f29057');
      potG.addColorStop(0.55, '#cf5c34');
      potG.addColorStop(1, '#853118');
      c.beginPath();
      c.moveTo(-14.5, 11);
      c.lineTo(14.5, 11);
      c.lineTo(10.5, 24);
      c.lineTo(-10.5, 24);
      c.closePath();
      c.fillStyle = potG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Motif zigzag gurun krem & toska di perut pot
      c.strokeStyle = '#fff2d1';
      c.lineWidth = 1.8;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-11.5, 17);
      c.lineTo(-7.5, 14);
      c.lineTo(-3.5, 17.5);
      c.lineTo(0, 14);
      c.lineTo(3.5, 17.5);
      c.lineTo(7.5, 14);
      c.lineTo(11.5, 17);
      c.stroke();
      c.strokeStyle = '#4ad1be';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-10.2, 20.5);
      c.lineTo(10.2, 20.5);
      c.stroke();

      // Bibir pot terakota tebal menggulung
      const rimG = c.createLinearGradient(-17, 6, 17, 12);
      rimG.addColorStop(0, '#ffa36b');
      rimG.addColorStop(0.6, '#d96338');
      rimG.addColorStop(1, '#943a1d');
      drawRoundedRect(c, -16.8, 6.2, 33.6, 5.8, 2.8);
      c.fillStyle = rimG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();
      break;
    }

    // =========================================================================
    // 6. FROSTY GLOBE — Bola Salju Kaca dengan Manusia Salju Hidup & Salju!
    // =========================================================================
    case 'snowglobe': {
      const shakeX = excited ? Math.sin(t * 20) * 2.0 : 0;
      const shakeRot = excited ? Math.sin(t * 14) * 0.065 : Math.sin(t * 2.0) * 0.022;

      // 2 Cincin kilau es saat excited!
      if (excited) {
        for (let ri = 0; ri < 2; ri++) {
          const rp = (t * 0.9 + ri * 0.5) % 1;
          c.save();
          c.globalAlpha *= (1 - rp) * 0.65;
          c.strokeStyle = '#9cf0ff';
          c.lineWidth = 1.8;
          c.beginPath();
          c.arc(shakeX, -6, 22.5 + rp * 7.5, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
      }

      c.save();
      c.translate(shakeX, 0);
      c.rotate(shakeRot);

      // === KUBAH KACA KRISTAL (cx = 0, cy = -6, r = 22) ===
      const gx = 0;
      const gy = -6;
      const gr = 22;

      // Isi dalam bola salju (di-clip ke dalam kubah kaca!)
      c.save();
      c.beginPath();
      c.arc(gx, gy, gr - 0.6, 0, Math.PI * 2);
      c.clip();

      // Langit musim dingin biru-putih es di dalam kubah
      const skyG = c.createRadialGradient(-5, -15, 2, 0, -6, gr);
      skyG.addColorStop(0, '#effbff');
      skyG.addColorStop(0.5, '#8fd4f8');
      skyG.addColorStop(1, '#3978c2');
      c.fillStyle = skyG;
      c.fillRect(-gr, gy - gr, gr * 2, gr * 2);

      // Bukit salju dasar di dalam kubah
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(0, 14, 24, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#bce0fa';
      c.lineWidth = 1.6;
      c.stroke();

      // === MANUSIA SALJU GENDUT IMUT-JAHIL DI DALAM KUBAH ===
      const snowHop = excited ? Math.abs(Math.sin(t * 8)) * 2.6 : Math.sin(t * 3.0) * 0.7;
      c.save();
      c.translate(0, -snowHop);

      // Lengan ranting kayu melambai!
      const twigWave = Math.sin(t * (excited ? 10 : 3.6)) * 3.2;
      c.strokeStyle = '#633722';
      c.lineWidth = 2.0;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-6.5, 2);
      c.lineTo(-14, -2.5 - twigWave);
      c.moveTo(-11.5, -1 - twigWave * 0.7);
      c.lineTo(-13.5, -5.5 - twigWave);
      c.moveTo(6.5, 2);
      c.lineTo(14, -2.5 + twigWave);
      c.moveTo(11.5, -1 + twigWave * 0.7);
      c.lineTo(13.5, -5.5 + twigWave);
      c.stroke();

      // Bola salju badan bawah
      const sbG = c.createRadialGradient(-3, 2, 1.5, 0, 5, 8.8);
      sbG.addColorStop(0, '#ffffff');
      sbG.addColorStop(0.75, '#e8f5ff');
      sbG.addColorStop(1, '#b5d6f2');
      fillCircle(c, 0, 5.2, 8.2, sbG, INK, 1.6);
      // 2 Kancing batu bara di perut
      fillCircle(c, 0, 3.2, 1.2, INK);
      fillCircle(c, 0, 7.0, 1.2, INK);

      // Syal merah bergaris putih melingkar di leher + ujung berkibar
      drawRoundedRect(c, -6.5, -1.8, 13, 3.6, 1.8);
      c.fillStyle = '#e03647';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.stroke();
      c.fillStyle = '#fff6e3';
      c.fillRect(-3, -1.4, 2, 2.8);
      c.fillRect(2, -1.4, 2, 2.8);
      // Ujung syal menjuntai
      c.beginPath();
      c.moveTo(4.2, -0.5);
      c.lineTo(8.5, 4.5 + twigWave * 0.3);
      c.lineTo(5.2, 5.8 + twigWave * 0.3);
      c.lineTo(2.4, 1.2);
      c.closePath();
      c.fillStyle = '#e03647';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();

      // Bola salju kepala
      const shG = c.createRadialGradient(-2.5, -8.5, 1, 0, -6.2, 6.5);
      shG.addColorStop(0, '#ffffff');
      shG.addColorStop(0.78, '#edf7ff');
      shG.addColorStop(1, '#b8daf5');
      fillCircle(c, 0, -6.2, 6.2, shG, INK, 1.6);

      // Mata batu bara + pipi pink
      fillCircle(c, -3.6, -5.0, 1.3, 'rgba(255, 118, 132, 0.5)');
      fillCircle(c, 3.6, -5.0, 1.3, 'rgba(255, 118, 132, 0.5)');
      if (sleeping) {
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(-2.4, -7.2, 1.4, 0.1 * Math.PI, 0.9 * Math.PI);
        c.stroke();
        c.beginPath();
        c.arc(2.4, -7.2, 1.4, 0.1 * Math.PI, 0.9 * Math.PI);
        c.stroke();
      } else {
        fillCircle(c, -2.4, -7.4, 1.4, INK);
        fillCircle(c, 2.4, -7.4, 1.4, INK);
        fillCircle(c, -2.8, -7.8, 0.5, '#ffffff');
        fillCircle(c, 2.0, -7.8, 0.5, '#ffffff');
      }

      // Hidung wortel oranye cerah!
      c.fillStyle = '#ff7b24';
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(0, -6.6);
      c.lineTo(6.5, -5.2);
      c.lineTo(0, -4.4);
      c.closePath();
      c.fill();
      c.stroke();

      // Senyum batu bara kecil
      fillCircle(c, -2.2, -3.2, 0.7, INK);
      fillCircle(c, 0, -2.6, 0.7, INK);
      fillCircle(c, 2.2, -3.2, 0.7, INK);

      // Topi silinder hitam berpita merah miring modis!
      c.save();
      c.translate(0, -11.5);
      c.rotate(-0.14);
      drawRoundedRect(c, -7.5, -1.2, 15, 2.4, 1);
      c.fillStyle = '#251d36';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.stroke();
      drawRoundedRect(c, -5.0, -8.8, 10, 8, 1.5);
      c.fillStyle = '#2a213d';
      c.fill();
      c.stroke();
      c.fillStyle = '#e03647';
      c.fillRect(-4.6, -3.4, 9.2, 2.2);
      c.restore();

      c.restore(); // akhir manusia salju

      // 8 Butir salju putih berputar hidup di dalam bola kaca!
      const snowSpeed = excited ? 2.1 : cleared ? 0.45 : 1.05;
      for (let si = 0; si < 8; si++) {
        const ang = t * snowSpeed * (si % 2 === 0 ? 1.15 : -0.95) + si * 0.785;
        const rad = 11 + (si % 3) * 4.2;
        const fx = Math.cos(ang) * rad;
        const fy = gy + ((t * 14 * snowSpeed + si * 7.4) % 34) - 18 + Math.sin(ang * 2) * 2;
        const fr = si % 3 === 0 ? 2.1 : 1.4;
        fillCircle(c, fx, fy, fr, 'rgba(255, 255, 255, 0.94)');
      }
      c.restore(); // akhir clip kaca

      // Efek rim es lembut di tepi dalam + kilau kaca melengkung tajam!
      c.strokeStyle = 'rgba(230, 250, 255, 0.65)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(gx, gy, gr - 1.5, 0, Math.PI * 2);
      c.stroke();

      // Garis tepi tinta luar kubah kaca
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.arc(gx, gy, gr, 0, Math.PI * 2);
      c.stroke();

      // Kilau lengkung kaca specular di kiri-atas
      c.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(gx, gy, gr - 4.4, Math.PI * 1.08, Math.PI * 1.42);
      c.stroke();
      fillCircle(c, gx - 13.8, gy - 8.5, 1.9, '#ffffff');

      // === ALAS PEDESTAL KAYU KENARI GELAP & KUNINGAN (y: 12..24) ===
      // Cincin kerah kuningan
      drawRoundedRect(c, -15.5, 11.5, 31, 4.2, 2);
      c.fillStyle = '#ffcf56';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.stroke();

      // Pedestal kayu kenari berukir melebar
      const baseG = c.createLinearGradient(-18, 14, 18, 24);
      baseG.addColorStop(0, '#854e38');
      baseG.addColorStop(0.55, '#4d261a');
      baseG.addColorStop(1, '#26100b');
      c.beginPath();
      c.moveTo(-14.5, 14.8);
      c.lineTo(14.5, 14.8);
      c.lineTo(18.5, 24);
      c.lineTo(-18.5, 24);
      c.closePath();
      c.fillStyle = baseG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Plakat emblem emas mungil di tengah pedestal
      drawRoundedRect(c, -6.5, 16.8, 13, 5.2, 2);
      c.fillStyle = '#ffe078';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.stroke();
      fillCircle(c, 0, 19.4, 1.3, '#52c4ff');

      c.restore();
      break;
    }

    // =========================================================================
    // 7. MATRYOSHKA TRIO — Boneka Kayu Susun Rusia Trio!
    // =========================================================================
    case 'matryoshka': {
      const bounceL = Math.sin(t * (excited ? 7.2 : 3.4) + 1.1) * (excited ? 3.2 : 1.4);
      const bounceR = Math.sin(t * (excited ? 7.2 : 3.4) + 2.5) * (excited ? 3.6 : 1.6);

      // 2 Boneka Matryoshka susun lebih kecil mengintip riang di kiri & kanan!
      drawMiniMatryoshka(
        c,
        -20,
        10.5 + bounceL,
        0.58,
        -0.15,
        '#ffa847',
        '#c7541c',
        '#ffe078',
        sleeping,
      );
      drawMiniMatryoshka(
        c,
        20.5,
        13.5 + bounceR,
        0.46,
        0.16,
        '#4cd4c2',
        '#187a7d',
        '#ffcf56',
        sleeping,
      );

      // === BONEKA IBU MATRYOSHKA MERAH-EMAS DI TENGAH ===
      const popGap = excited ? 2.4 + Math.abs(Math.sin(t * 6.4)) * 3.0 : 0;

      // Bagian bawah (y: 2..24)
      const lowerG = c.createLinearGradient(-15, 2, 15, 24);
      lowerG.addColorStop(0, '#f25563');
      lowerG.addColorStop(0.58, '#c7263b');
      lowerG.addColorStop(1, '#751224');
      c.beginPath();
      c.moveTo(-14.5, 2);
      c.bezierCurveTo(-16.5, 11, -14.5, 20.5, -9.5, 23.8);
      c.lineTo(9.5, 23.8);
      c.bezierCurveTo(14.5, 20.5, 16.5, 11, 14.5, 2);
      c.closePath();
      c.fillStyle = lowerG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Celemek bunga & daun maple musim gugur di perut!
      c.fillStyle = '#fff2cf';
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 14.5, 9.8, 8.0, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Daun maple emas-oranye bergaya folk-art
      c.fillStyle = '#eb6c34';
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(0, 8.5);
      c.lineTo(2.4, 12.2);
      c.lineTo(6.2, 11.4);
      c.lineTo(3.6, 15.0);
      c.lineTo(4.8, 18.2);
      c.lineTo(0, 16.6);
      c.lineTo(-4.8, 18.2);
      c.lineTo(-3.6, 15.0);
      c.lineTo(-6.2, 11.4);
      c.lineTo(-2.4, 12.2);
      c.closePath();
      c.fill();
      c.stroke();
      // Titik bunga samping
      fillCircle(c, -6.5, 17, 1.5, '#3eb5a8');
      fillCircle(c, 6.5, 17, 1.5, '#3eb5a8');

      // Rongga kayu keemasan yang terlihat mengintip ketika bagian atas terangkat (excited)!
      if (popGap > 0.2) {
        c.fillStyle = '#f5cb78';
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(0, 2, 13.5, 3.2, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Bibir kayu dalam
        c.fillStyle = '#ffeab8';
        c.fillRect(-10, 2 - popGap, 20, popGap + 1);
        // Sepasang mata mini tersembunyi mengintip dari celah!
        if (popGap > 2.2) {
          fillCircle(c, -3.2, 1.2 - popGap * 0.35, 1.3, INK);
          fillCircle(c, 3.2, 1.2 - popGap * 0.35, 1.3, INK);
        }
      }

      // Garis sambungan pinggang emas mengilap
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-14.2, 2.5);
      c.quadraticCurveTo(0, 5.2, 14.2, 2.5);
      c.stroke();

      // Bagian atas (kepala + kerudung babushka) sedikit terangkat saat excited!
      c.save();
      c.translate(0, -popGap);
      const upperG = c.createLinearGradient(-14, -33, 14, 2);
      upperG.addColorStop(0, '#ff6673');
      upperG.addColorStop(0.55, '#d62e44');
      upperG.addColorStop(1, '#8c182c');
      c.beginPath();
      c.moveTo(0, -32.5);
      c.bezierCurveTo(13, -32.5, 15.5, -20, 11.8, -10);
      c.bezierCurveTo(14.5, -5, 15.2, -1, 14.5, 2.2);
      c.quadraticCurveTo(0, 5.2, -14.5, 2.2);
      c.bezierCurveTo(-15.2, -1, -14.5, -5, -11.8, -10);
      c.bezierCurveTo(-15.5, -20, -13, -32.5, 0, -32.5);
      c.closePath();
      c.fillStyle = upperG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Aksen bunga emas di kerudung babushka
      fillCircle(c, -10, -24, 2.0, '#ffe078');
      fillCircle(c, 10, -24, 2.0, '#ffe078');
      fillCircle(c, 0, -29.2, 2.1, '#ffe078');

      // Wajah oval krem halus dibingkai babushka
      const faceG = c.createRadialGradient(-2, -19, 1.5, 0, -17, 10.5);
      faceG.addColorStop(0, '#fffaf0');
      faceG.addColorStop(0.75, '#f5dec0');
      faceG.addColorStop(1, '#d9b289');
      c.beginPath();
      c.ellipse(0, -17.2, 9.6, 9.2, 0, 0, Math.PI * 2);
      c.fillStyle = faceG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.stroke();

      // Poni rambut cokelat terbelah rapi di dahi
      c.fillStyle = '#47252b';
      c.beginPath();
      c.moveTo(-9, -19);
      c.quadraticCurveTo(-5, -26.5, 0, -23.2);
      c.quadraticCurveTo(5, -26.5, 9, -19);
      c.arc(0, -17.2, 9.5, -0.2, Math.PI + 0.2, true);
      c.closePath();
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();

      // Simpul pita kerudung babushka di bawah dagu
      fillCircle(c, -3.5, -6.5, 3.0, '#ffcf56', INK, 1.3);
      fillCircle(c, 3.5, -6.5, 3.0, '#ffcf56', INK, 1.3);
      fillCircle(c, 0, -7.2, 2.2, '#e6394d', INK, 1.2);

      // Pipi bulat merona, mata ekspresif, & bibir mungil
      fillCircle(c, -6.2, -14.8, 2.4, 'rgba(245, 86, 104, 0.55)');
      fillCircle(c, 6.2, -14.8, 2.4, 'rgba(245, 86, 104, 0.55)');
      drawButtonEye(c, -3.8, -17.4, 2.8, '#2b1b3d', '#ffb85c', sleeping, excited);
      drawButtonEye(c, 3.8, -17.4, 2.8, '#2b1b3d', '#ffb85c', sleeping, excited);

      c.strokeStyle = '#c42742';
      c.lineWidth = 1.7;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -13.6, 2.3, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();

      // Kilau pernis mengilap di sisi kiri kepala
      c.strokeStyle = 'rgba(255,255,255,0.48)';
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(-1, -20, 11, Math.PI * 1.15, Math.PI * 1.42);
      c.stroke();

      c.restore();
      break;
    }

    // =========================================================================
    // 8. TANGRAM MORF — Puzzle 7 Keping Pengubah Bentuk (Fox/Bird/Cat/Rocket)!
    // =========================================================================
    case 'tangram': {
      const morph = getTangramMorphState(t, excited);
      const u = 25;
      const centerY = -4;

      // Aura amber hangat berdenyut saat sedang berubah bentuk!
      if (morph.morphProgress > 0.05) {
        const mp = morph.morphProgress;
        const auraG = c.createRadialGradient(0, centerY, 4, 0, centerY, 34);
        auraG.addColorStop(0, `rgba(255, 212, 102, ${(mp * 0.72).toFixed(2)})`);
        auraG.addColorStop(0.6, `rgba(240, 138, 60, ${(mp * 0.28).toFixed(2)})`);
        auraG.addColorStop(1, 'rgba(240, 138, 60, 0)');
        fillCircle(c, 0, centerY, 34, auraG);

        // Cincin geometris berputar saat morphing
        c.save();
        c.translate(0, centerY);
        c.rotate(t * 2.6);
        c.globalAlpha *= mp * 0.75;
        c.strokeStyle = '#ffe38a';
        c.lineWidth = 1.8;
        c.setLineDash([5, 5]);
        c.beginPath();
        c.arc(0, 0, 26 + mp * 4, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.restore();
      }

      // Render ke-7 keping Tangram kayu/akrilik mengilap
      for (let i = 0; i < TANGRAM_PIECES.length; i++) {
        const spec = TANGRAM_PIECES[i];
        const pose = morph.poses[i];
        c.save();
        c.translate(pose.x * u, centerY + pose.y * u);
        c.rotate(pose.rot);

        // Isi gradien bevel kayu/akrilik cerah
        const pG = c.createLinearGradient(-0.5 * u, -0.5 * u, 0.5 * u, 0.5 * u);
        pG.addColorStop(0, spec.hi);
        pG.addColorStop(0.6, spec.fill);
        pG.addColorStop(1, spec.fill);
        traceTangramPiecePath(c, spec.kind, u);
        c.fillStyle = pG;
        c.fill();

        // Highlight bevel lembut di sisi atas
        c.save();
        c.scale(0.76, 0.76);
        traceTangramPiecePath(c, spec.kind, u);
        c.fillStyle = 'rgba(255, 255, 255, 0.22)';
        c.fill();
        c.restore();

        // Garis tinta #191128 tajam
        traceTangramPiecePath(c, spec.kind, u);
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.lineJoin = 'round';
        c.stroke();
        c.restore();
      }

      // Mata kancing ekspresif tepat di keping kepala persegi (poses[5])!
      const headPose = morph.poses[5];
      const hx = headPose.x * u;
      const hy = centerY + headPose.y * u;
      fillCircle(c, hx - 4.8, hy + 2.0, 1.7, 'rgba(235, 86, 98, 0.45)');
      fillCircle(c, hx + 4.8, hy + 2.0, 1.7, 'rgba(235, 86, 98, 0.45)');
      drawButtonEye(c, hx - 3.3, hy - 0.6, 2.7, '#221536', '#ffd466', sleeping, excited);
      drawButtonEye(c, hx + 3.3, hy - 0.6, 2.7, '#221536', '#ffd466', sleeping, excited);
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(hx, hy + 2.1, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
      break;
    }

    // =========================================================================
    // 9. KAPAL OTOK-OTOK — Perahu Kaleng Etek-Etek Uap Nostalgia Indonesia!
    // =========================================================================
    case 'otokboat': {
      // Cincin riak air laguna toska di bawah lambung (y: 14..22)
      const ripple = Math.sin(t * 4.5) * 1.4;
      const waterG = c.createRadialGradient(0, 18, 4, 0, 18, 27);
      waterG.addColorStop(0, '#85fff4');
      waterG.addColorStop(0.6, '#32c7c2');
      waterG.addColorStop(1, 'rgba(24, 152, 160, 0.2)');
      c.fillStyle = waterG;
      c.beginPath();
      c.ellipse(0, 18, 26 + ripple, 5.2, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 17.5, 21 - ripple * 0.6, 3.6, 0, 0, Math.PI * 2);
      c.stroke();

      // Gelembung air etek-etek menyembur dari 2 pipa knalpot buritan (kiri)!
      const bubRate = excited ? 2.1 : cleared ? 0.5 : 1.25;
      for (let bi = 0; bi < 4; bi++) {
        const bp = (t * bubRate + bi * 0.25) % 1;
        const bx = -24 - bp * 5 + Math.sin(bp * 8 + bi) * 1.6;
        const by = 15 - bp * 18;
        const br = 1.8 + (1 - bp) * 2.2;
        const alpha = Math.sin(bp * Math.PI);
        if (alpha > 0.05) {
          c.save();
          c.globalAlpha *= alpha;
          fillCircle(c, bx, by, br, 'rgba(182, 255, 250, 0.72)', '#ffffff', 1.1);
          c.restore();
        }
      }

      // Getaran mikro 'etek-etek' cepat + oleng ombak ritmis!
      const vibY = cleared ? 0 : Math.sin(t * (excited ? 42 : 28)) * (excited ? 1.1 : 0.6);
      const rock = Math.sin(t * (excited ? 6.5 : 3.2)) * (excited ? 0.1 : 0.055);
      c.save();
      c.translate(0, vibY);
      c.rotate(rock);

      // Pipa knalpot kuningan kembar menjulur dari buritan kiri ke air
      c.strokeStyle = INK;
      c.lineWidth = 4.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-14, 9);
      c.lineTo(-26, 15.5);
      c.moveTo(-14, 12);
      c.lineTo(-24, 17.5);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.2;
      c.stroke();

      // Tiang layar + bendera segitiga merah-putih/emas berkibar!
      c.strokeStyle = INK;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(5, -12);
      c.lineTo(5, -34);
      c.stroke();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.stroke();
      fillCircle(c, 5, -34.5, 2.2, '#ffe078', INK, 1.1);

      const flagWave = Math.sin(t * (excited ? 14 : 7.5)) * 2.4;
      c.beginPath();
      c.moveTo(5.5, -33);
      c.quadraticCurveTo(-2, -33 + flagWave * 0.5, -10, -29.5 + flagWave);
      c.quadraticCurveTo(-2, -26.5 + flagWave * 0.4, 5.5, -25.5);
      c.closePath();
      c.fillStyle = '#e83a48';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();
      // Strip putih-emas di bagian bawah bendera
      c.beginPath();
      c.moveTo(5.2, -29.2);
      c.lineTo(-8.2, -29.4 + flagWave * 0.85);
      c.lineTo(5.2, -26);
      c.closePath();
      c.fillStyle = '#fff9e6';
      c.fill();

      // Api lilin hangat berkedip dari lubang ketel di tengah dek!
      const flameH = cleared ? 3.5 : 7.5 + Math.sin(t * 24) * 2.2;
      const fHalo = c.createRadialGradient(-4, -17, 1, -4, -17, 11);
      fHalo.addColorStop(0, 'rgba(255, 224, 102, 0.75)');
      fHalo.addColorStop(1, 'rgba(255, 130, 40, 0)');
      fillCircle(c, -4, -17, 11, fHalo);

      c.beginPath();
      c.moveTo(-7.2, -13);
      c.quadraticCurveTo(-8.5, -16 - flameH * 0.5, -4 + Math.sin(t * 18) * 1.2, -14 - flameH);
      c.quadraticCurveTo(0.5, -16 - flameH * 0.5, -0.8, -13);
      c.closePath();
      c.fillStyle = '#ff7b24';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();
      c.beginPath();
      c.moveTo(-5.6, -13.2);
      c.quadraticCurveTo(-4, -14 - flameH * 0.65, -2.4, -13.2);
      c.closePath();
      c.fillStyle = '#fff280';
      c.fill();

      // Kabin dek kaleng warna toska & krem
      const cabG = c.createLinearGradient(-13, -12, 10, 3);
      cabG.addColorStop(0, '#fff9e6');
      cabG.addColorStop(1, '#e6d3ad');
      drawRoundedRect(c, -13, -10, 22, 13, 4);
      c.fillStyle = cabG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();

      // Atap kabin toska berkilau + corong ketel kuningan
      const roofG = c.createLinearGradient(-15, -14, 11, -9);
      roofG.addColorStop(0, '#5ef0e2');
      roofG.addColorStop(1, '#1d949c');
      drawRoundedRect(c, -14.8, -13.5, 25.5, 5.2, 2.5);
      c.fillStyle = roofG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.stroke();

      // Lubang ketel kuningan di atas atap
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(-4, -13.2, 4.8, 1.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Jendela bundar (porthole) kuningan di kabin
      fillCircle(c, -7.2, -3.6, 2.7, '#2d729e', '#ffcf56', 1.4);
      fillCircle(c, 1.6, -3.6, 2.7, '#2d729e', '#ffcf56', 1.4);

      // Lambung perahu kaleng merah-emas runcing elegan!
      const hullG = c.createLinearGradient(-20, 1, 22, 17);
      hullG.addColorStop(0, '#ff636b');
      hullG.addColorStop(0.55, '#d92b3d');
      hullG.addColorStop(1, '#851626');
      c.beginPath();
      c.moveTo(-21, 3.5);
      c.lineTo(14, 2.5);
      c.lineTo(27.5, 0.5); // haluan lancip mencuat!
      c.quadraticCurveTo(22.5, 13.5, 13.5, 16);
      c.lineTo(-15.5, 16);
      c.quadraticCurveTo(-21.5, 12.5, -21, 3.5);
      c.closePath();
      c.fillStyle = hullG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.lineJoin = 'round';
      c.stroke();

      // Garis lis emas di bibir lambung kaleng
      c.strokeStyle = '#ffdf78';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-19.5, 5.4);
      c.lineTo(24.8, 3.0);
      c.stroke();

      // Mata kapten jahil & seringai haluan di bagian depan lambung!
      drawButtonEye(c, 10.5, 8.2, 2.9, '#241838', '#69ffe5', sleeping, excited);
      drawButtonEye(c, 18.2, 7.6, 2.9, '#241838', '#69ffe5', sleeping, excited);
      // Seringai jahil di haluan
      c.strokeStyle = '#fff5cc';
      c.lineWidth = 1.7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(10.5, 12.6);
      c.quadraticCurveTo(15.5, excited ? 15.2 : 14.2, 20.5, 11.4);
      c.stroke();

      c.restore();
      break;
    }

    // =========================================================================
    // 10. KOTAK MELODI — Kotak Musik Lavender Berengsel & Balerina Putar!
    // =========================================================================
    case 'musicbox': {
      // Tutup cermin berengsel di belakang terbuka makin lebar saat excited!
      const lidOpen = cleared ? 0.62 : excited ? 1.0 : 0.84 + Math.sin(t * 2.2) * 0.04;
      const lidTopY = 5 - 38 * lidOpen;

      // Bingkai tutup lavender-emas berlekuk
      const lidG = c.createLinearGradient(-20, lidTopY, 20, 6);
      lidG.addColorStop(0, '#c89bff');
      lidG.addColorStop(0.6, '#8c52d4');
      lidG.addColorStop(1, '#542791');
      c.beginPath();
      c.moveTo(-21, 5);
      c.lineTo(-18, lidTopY + 6);
      c.quadraticCurveTo(0, lidTopY - 4, 18, lidTopY + 6);
      c.lineTo(21, 5);
      c.closePath();
      c.fillStyle = lidG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.lineJoin = 'round';
      c.stroke();

      // Cermin rias oval berkilau di bagian dalam tutup
      const mirCy = (5 + lidTopY + 5) * 0.5;
      const mirRy = Math.max(6, (5 - lidTopY) * 0.34);
      const mirG = c.createLinearGradient(-13, mirCy - mirRy, 13, mirCy + mirRy);
      mirG.addColorStop(0, '#f2fcff');
      mirG.addColorStop(0.5, '#b8e0ff');
      mirG.addColorStop(1, '#7ea8e8');
      c.beginPath();
      c.ellipse(0, mirCy, 13.5, mirRy, 0, 0, Math.PI * 2);
      c.fillStyle = mirG;
      c.fill();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.0;
      c.stroke();
      // Garis kilau diagonal cermin
      c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-7, mirCy - mirRy * 0.5);
      c.lineTo(-1, mirCy + mirRy * 0.55);
      c.moveTo(1, mirCy - mirRy * 0.6);
      c.lineTo(5, mirCy + mirRy * 0.15);
      c.stroke();

      // Dek beludru ungu-gelap di bagian atas kotak
      c.beginPath();
      c.moveTo(-23, 9.5);
      c.lineTo(-19, 3.5);
      c.lineTo(19, 3.5);
      c.lineTo(23, 9.5);
      c.closePath();
      c.fillStyle = '#381d63';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();

      // Silinder musik kuningan & sisir baja di kiri dek!
      drawRoundedRect(c, -17.5, 4.8, 10.5, 4.2, 1.5);
      c.fillStyle = '#ffcf56';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();
      // Pin musik berputar halus di silinder
      const pinShift = (t * (excited ? 9 : 4)) % 3;
      c.fillStyle = '#734212';
      for (let pi = 0; pi < 3; pi++) {
        c.fillRect(-16 + pi * 3, 5.4 + ((pinShift + pi) % 2.4), 1.3, 1.1);
      }
      // Gigi sisir baja perak
      c.strokeStyle = '#d4e4f7';
      c.lineWidth = 1.1;
      for (let ti = 0; ti < 4; ti++) {
        c.beginPath();
        c.moveTo(-16.5 + ti * 2.6, 8.8);
        c.lineTo(-16.5 + ti * 2.6, 10.4);
        c.stroke();
      }

      // Piringan putar emas untuk balerina di tengah-kanan
      c.fillStyle = '#ffdf78';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(4.5, 7.0, 9.5, 2.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // === BALERINA PORSELEN BERPUTAR 360 DERAJAT! ===
      const spin = cleared ? 0.2 : t * (excited ? 4.6 : 2.2);
      const spinCos = Math.cos(spin);
      const spinSin = Math.sin(spin);
      const bx = 4.5;
      const armSpan = Math.max(0.28, Math.abs(spinCos));

      c.save();
      c.translate(bx, 6.2);
      // Kaki porselen jinjit en pointe
      c.strokeStyle = INK;
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -1);
      c.lineTo(0, -10);
      c.moveTo(0, -8);
      c.lineTo(spinSin * 4.5, -4);
      c.stroke();
      c.strokeStyle = '#fff3e6';
      c.lineWidth = 1.6;
      c.stroke();

      // Rok tutu renda mekar berputar
      const tutuG = c.createRadialGradient(-2, -12, 1, 0, -11, 10);
      tutuG.addColorStop(0, '#ffffff');
      tutuG.addColorStop(0.55, '#ffd4f0');
      tutuG.addColorStop(1, '#c486eb');
      c.beginPath();
      c.ellipse(0, -11, 9.2 + Math.abs(spinSin) * 1.1, 3.8, 0, 0, Math.PI * 2);
      c.fillStyle = tutuG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.stroke();
      // Lipatan tutu ikut berputar
      c.strokeStyle = 'rgba(255, 212, 110, 0.85)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(spinSin * 6, -13.5);
      c.lineTo(spinSin * 8, -8.2);
      c.moveTo(-spinSin * 4, -13.8);
      c.lineTo(-spinSin * 5.5, -7.8);
      c.stroke();

      // Tubuh korset balerina
      c.beginPath();
      c.moveTo(-3.4, -12);
      c.lineTo(-4.2, -19.5);
      c.lineTo(4.2, -19.5);
      c.lineTo(3.4, -12);
      c.closePath();
      c.fillStyle = '#e5a4ff';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();

      // Lengan balerina melengkung anggun di atas kepala (foreshorten 360°!)
      c.strokeStyle = INK;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(-3.4 * armSpan, -18.5);
      c.quadraticCurveTo(-9.5 * armSpan, -25.5, -2.5 * armSpan, -30.5);
      c.moveTo(3.4 * armSpan, -18.5);
      c.quadraticCurveTo(9.5 * armSpan, -25.5, 2.5 * armSpan, -30.5);
      c.stroke();
      c.strokeStyle = '#fff5eb';
      c.lineWidth = 1.5;
      c.stroke();

      // Kepala porselen + sanggul rambut ungu + tiara emas
      fillCircle(c, 0, -27.8, 2.6, '#4c2578', INK, 1.3);
      fillCircle(c, 0, -23.5, 4.8, '#fff7f0', INK, 1.7);
      // Poni & tiara emas
      c.fillStyle = '#4c2578';
      c.beginPath();
      c.arc(0, -24.2, 4.7, Math.PI * 1.05, Math.PI * 1.95);
      c.fill();
      drawStar(c, 0, -29.2, 2.8, 1.3, 4);
      c.fillStyle = '#ffe078';
      c.fill();

      // Wajah mungil terlihat ketika menghadap depan (spinCos > -0.15)
      if (spinCos > -0.15) {
        const fx = spinSin * 1.8;
        if (sleeping) {
          c.strokeStyle = INK;
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(fx - 1.5, -23.4, 1.0, 0.1 * Math.PI, 0.9 * Math.PI);
          c.stroke();
          c.beginPath();
          c.arc(fx + 1.5, -23.4, 1.0, 0.1 * Math.PI, 0.9 * Math.PI);
          c.stroke();
        } else {
          fillCircle(c, fx - 1.6, -23.6, 1.0, INK);
          fillCircle(c, fx + 1.6, -23.6, 1.0, INK);
        }
        fillCircle(c, fx - 2.6, -22.2, 1.0, 'rgba(245, 110, 150, 0.5)');
        fillCircle(c, fx + 2.6, -22.2, 1.0, 'rgba(245, 110, 150, 0.5)');
      }
      c.restore();

      // === BADAN KOTAK MUSIK LAVENDER BERUKIR FILIGRI EMAS (y: 9..23) ===
      const boxG = c.createLinearGradient(-23, 9, 23, 23);
      boxG.addColorStop(0, '#ba87f7');
      boxG.addColorStop(0.55, '#8045c4');
      boxG.addColorStop(1, '#4c2287');
      drawRoundedRect(c, -23, 9.2, 46, 13.8, 3.5);
      c.fillStyle = boxG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Kaki cakar emas mungil di sudut bawah kotak
      fillCircle(c, -18.5, 23.0, 2.4, '#ffcf56', INK, 1.3);
      fillCircle(c, 18.5, 23.0, 2.4, '#ffcf56', INK, 1.3);

      // Filigri emas melengkung di kiri & kanan dinding depan
      c.strokeStyle = '#ffdf78';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(-14, 16, 4.2, 0.4, Math.PI * 1.6);
      c.stroke();
      c.beginPath();
      c.arc(14, 16, 4.2, Math.PI - 0.4, -Math.PI * 0.6, true);
      c.stroke();

      // Pelat lubang kunci kuningan di tengah depan!
      drawRoundedRect(c, -4.5, 12.2, 9, 7.6, 2.5);
      c.fillStyle = '#ffcf56';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();
      fillCircle(c, 0, 15.0, 1.5, INK);
      c.fillStyle = INK;
      c.fillRect(-0.8, 15.4, 1.6, 2.6);

      // Not musik emas melayang naik dari kotak musik!
      const noteSpeed = excited ? 0.95 : cleared ? 0.25 : 0.55;
      for (let ni = 0; ni < 3; ni++) {
        const np = (t * noteSpeed + ni * 0.33) % 1;
        const nx = (ni === 0 ? -19 : ni === 1 ? 21 : 12) + Math.sin(np * 6 + ni) * 3.5;
        const ny = -8 - np * 28;
        const nAlpha = Math.sin(np * Math.PI);
        drawMusicNote(c, nx, ny, 0.85 + (ni % 2) * 0.15, nAlpha);
      }
      break;
    }

    // =========================================================================
    // 11. KONDUKTOR ASTRO-POM — FINAL BOSS Mechatron Proyektor Rasi Bintang!
    // =========================================================================
    case 'astropom':
    default: {
      // === KERUCUT CAHAYA PROYEKSI & HOLOGRAM RASI BINTANG DINAMIS ===
      const coneG = c.createLinearGradient(0, -25, 0, -56);
      coneG.addColorStop(0, excited ? 'rgba(130, 248, 255, 0.62)' : 'rgba(126, 246, 255, 0.46)');
      coneG.addColorStop(0.55, 'rgba(255, 224, 128, 0.20)');
      coneG.addColorStop(1, 'rgba(126, 246, 255, 0)');
      c.beginPath();
      c.moveTo(-4.5, -25.5);
      c.lineTo(-22, -48);
      c.lineTo(22, -48);
      c.lineTo(4.5, -25.5);
      c.closePath();
      c.fillStyle = coneG;
      c.fill();

      // Proyeksi 5 Rasi Bintang Dinamis (Aries / Leo / Draco / Pegasus / Corona)
      drawConstellationHologram(c, 0, -46, 20, t, false, 3.8);

      // === SEPASANG SAYAP-LENGAN / GAUNTLET MECHA HITAM-PUTIH MELAYANG ===
      const wingBob = Math.sin(t * (excited ? 6.8 : 3.0)) * (excited ? 3.2 : 1.6);
      const wingTilt = excited ? 0.14 + Math.sin(t * 7) * 0.08 : 0.04;
      for (const side of [-1, 1] as const) {
        c.save();
        c.translate(side * 19, 1 + wingBob * (side === -1 ? 1 : -1));
        c.rotate(side * (-0.18 - wingTilt));

        // Lengan baju mecha hitam-arang berlapis armor putih
        c.beginPath();
        c.moveTo(-side * 4, -8);
        c.lineTo(side * 9, -12);
        c.lineTo(side * 11, 5);
        c.lineTo(side * 2, 11);
        c.lineTo(-side * 5, 4);
        c.closePath();
        const sleeveG = c.createLinearGradient(-6, -12, 10, 10);
        sleeveG.addColorStop(0, '#36324f');
        sleeveG.addColorStop(1, '#141224');
        c.fillStyle = sleeveG;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.lineJoin = 'round';
        c.stroke();

        // Pelat chevron putih mutiara + celah cahaya cyan
        c.beginPath();
        c.moveTo(side * 1, -8.5);
        c.lineTo(side * 8.5, -10.2);
        c.lineTo(side * 9.5, -2.2);
        c.lineTo(side * 2.2, -0.8);
        c.closePath();
        c.fillStyle = '#f5f8ff';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.stroke();

        c.strokeStyle = '#7ef6ff';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(side * 1.5, 2.2);
        c.lineTo(side * 8.5, 0.5);
        c.stroke();

        // Tangan sarung tangan putih artikulasi menunjuk bintang!
        const handX = side * 6.2;
        const handY = 10.5;
        fillCircle(c, handX, handY, 4.1, '#ffffff', INK, 1.7);
        fillCircle(c, handX + side * 3.0, handY - 2.6, 1.9, '#ffffff', INK, 1.3);
        fillCircle(c, handX - side * 1.5, handY + 2.8, 1.5, '#e2ebff', INK, 1.1);
        c.restore();
      }

      // === SEPATU BOT MECHA MELAYANG + PANCARAN THRUSTER CYAN ===
      const hoverThruster = 0.75 + 0.25 * Math.sin(t * 14);
      for (const bx of [-6.8, 6.8]) {
        const tg = c.createRadialGradient(bx, 23.5, 0.5, bx, 23.5, 5.2 * hoverThruster);
        tg.addColorStop(0, 'rgba(126, 246, 255, 0.9)');
        tg.addColorStop(1, 'rgba(126, 246, 255, 0)');
        fillCircle(c, bx, 23.5, 5.2 * hoverThruster, tg);

        drawRoundedRect(c, bx - 4.4, 17, 8.8, 5.6, 2.4);
        c.fillStyle = '#25243d';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.stroke();
        c.fillStyle = '#ffcf56';
        c.fillRect(bx - 3.2, 17.5, 6.4, 1.6);
      }

      // === MANTEL KONDUKTOR BERZIRAH MERAH-CRIMSON & NAVY-ARANG ===
      // Rok ekor mantel biru-arang bertopi emas
      const skirtG = c.createLinearGradient(-15, 2, 15, 19);
      skirtG.addColorStop(0, '#36385c');
      skirtG.addColorStop(1, '#16162b');
      c.beginPath();
      c.moveTo(-11.5, 1);
      c.lineTo(11.5, 1);
      c.lineTo(15.2, 18.5);
      c.lineTo(3.5, 17.2);
      c.lineTo(0, 14.2);
      c.lineTo(-3.5, 17.2);
      c.lineTo(-15.2, 18.5);
      c.closePath();
      c.fillStyle = skirtG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.lineJoin = 'round';
      c.stroke();
      // Lis keliman emas di tepi mantel
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-13.6, 16.5);
      c.lineTo(-3.5, 15.4);
      c.moveTo(13.6, 16.5);
      c.lineTo(3.5, 15.4);
      c.stroke();

      // Jas dada merah-crimson berzirah + kerah putih
      const chestG = c.createLinearGradient(-12, -4, 12, 12);
      chestG.addColorStop(0, '#f2445b');
      chestG.addColorStop(0.6, '#c42038');
      chestG.addColorStop(1, '#751225');
      drawRoundedRect(c, -12.2, -3.5, 24.4, 13.5, 5.5);
      c.fillStyle = chestG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Kerah baju putih bersih berbentuk V
      c.beginPath();
      c.moveTo(-6, -3.5);
      c.lineTo(0, 3.5);
      c.lineTo(6, -3.5);
      c.closePath();
      c.fillStyle = '#ffffff';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();

      // Gesper dada Semanggi Emas 3-Daun (Trefoil Clasp!) ikonik!
      const trefY = 4.6;
      fillCircle(c, 0, trefY - 2.3, 2.7, '#ffcf56', INK, 1.3);
      fillCircle(c, -2.5, trefY + 1.4, 2.7, '#ffcf56', INK, 1.3);
      fillCircle(c, 2.5, trefY + 1.4, 2.7, '#ffcf56', INK, 1.3);
      fillCircle(c, 0, trefY + 0.2, 1.7, '#7ef6ff', INK, 0.9);

      // === WAJAH TOPENG GELAP IMUT + MONCONG PUTIH + MATA CYAN KONSENTRIS ===
      const maskG = c.createRadialGradient(-3, -15, 2, 0, -11, 13.5);
      maskG.addColorStop(0, '#2d264f');
      maskG.addColorStop(1, '#120e24');
      c.beginPath();
      c.ellipse(0, -11.2, 12.8, 10.6, 0, 0, Math.PI * 2);
      c.fillStyle = maskG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Moncong bawah putih-mutiara empuk
      c.beginPath();
      c.moveTo(-11.2, -8.5);
      c.quadraticCurveTo(-5, -10.8, 0, -8.5);
      c.quadraticCurveTo(5, -10.8, 11.2, -8.5);
      c.quadraticCurveTo(10.5, -0.5, 0, -0.5);
      c.quadraticCurveTo(-10.5, -0.5, -11.2, -8.5);
      c.closePath();
      c.fillStyle = '#ffffff';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.stroke();

      // Pipi merah muda cerah
      fillCircle(c, -8.5, -7.2, 2.5, 'rgba(255, 112, 166, 0.65)');
      fillCircle(c, 8.5, -7.2, 2.5, 'rgba(255, 112, 166, 0.65)');

      // Senyum kucing/konduktor kecil ramah-angkuh
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-3.4, -4.8);
      c.quadraticCurveTo(-1.7, -3.2, 0, -4.8);
      c.quadraticCurveTo(1.7, -3.2, 3.4, -4.8);
      c.stroke();

      // Sepasang Mata Cyan Konsentris Bercahaya!
      for (const ex of [-5.2, 5.2]) {
        const ey = -11.8;
        if (sleeping) {
          c.strokeStyle = '#7ef6ff';
          c.lineWidth = 2.1;
          c.beginPath();
          c.arc(ex, ey + 0.5, 3.0, 0.15 * Math.PI, 0.85 * Math.PI);
          c.stroke();
        } else {
          const eGlow = c.createRadialGradient(ex, ey, 0.6, ex, ey, excited ? 7.8 : 5.6);
          eGlow.addColorStop(0, 'rgba(126, 246, 255, 0.92)');
          eGlow.addColorStop(1, 'rgba(126, 246, 255, 0)');
          fillCircle(c, ex, ey, excited ? 7.8 : 5.6, eGlow);
          fillCircle(c, ex, ey, 3.6, '#148fb8', '#0a2b42', 1.1);
          fillCircle(c, ex, ey, 2.4, '#6cf6ff');
          fillCircle(c, ex, ey, 1.2, '#ffffff');
          fillCircle(c, ex - 1.2, ey - 1.3, 0.9, '#ffffff');
        }
      }

      // === TOPI KONDUKTOR SILINDER MERAH-EMAS & PROYEKTOR KRISTAL ===
      // Klep visor gelap melengkung
      c.beginPath();
      c.ellipse(0, -18.5, 15.2, 3.8, 0, 0, Math.PI * 2);
      c.fillStyle = '#1e1936';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();

      // Silinder topi merah kerajaan tinggi
      const hatG = c.createLinearGradient(-13, -36, 13, -19);
      hatG.addColorStop(0, '#f74d64');
      hatG.addColorStop(0.55, '#c4213a');
      hatG.addColorStop(1, '#751124');
      c.beginPath();
      c.moveTo(-13.8, -36);
      c.quadraticCurveTo(0, -38.5, 13.8, -36);
      c.lineTo(11.8, -19);
      c.quadraticCurveTo(0, -17.5, -11.8, -19);
      c.closePath();
      c.fillStyle = hatG;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.stroke();

      // Pita emas tempa atas & bawah topi
      c.fillStyle = '#ffcf56';
      c.fillRect(-13.2, -35.2, 26.4, 2.8);
      c.fillRect(-11.8, -22.2, 23.6, 3.2);

      // Sayap sirip emas mengapit lampu kristal proyektor!
      for (const side of [-1, 1] as const) {
        c.beginPath();
        c.moveTo(side * 4.5, -25.5);
        c.lineTo(side * 16.5, -29.2);
        c.lineTo(side * 13.5, -24.2);
        c.lineTo(side * 15.2, -21.8);
        c.lineTo(side * 5.0, -22.8);
        c.closePath();
        c.fillStyle = '#ffdf78';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.lineJoin = 'round';
        c.stroke();
      }

      // Bola Lampu Kristal Proyektor di dahi topi!
      const crystalPulse = 0.88 + 0.16 * Math.sin(t * (excited ? 10 : 4.5));
      const cHalo = c.createRadialGradient(0, -25.5, 1, 0, -25.5, 10.5 * crystalPulse);
      cHalo.addColorStop(0, 'rgba(130, 248, 255, 0.92)');
      cHalo.addColorStop(1, 'rgba(130, 248, 255, 0)');
      fillCircle(c, 0, -25.5, 10.5 * crystalPulse, cHalo);

      fillCircle(c, 0, -25.5, 5.6, '#ffcf56', INK, 1.8);
      const lensG = c.createRadialGradient(-1.4, -27, 0.5, 0, -25.5, 4.2);
      lensG.addColorStop(0, '#ffffff');
      lensG.addColorStop(0.5, '#7ef6ff');
      lensG.addColorStop(1, '#1d75ad');
      fillCircle(c, 0, -25.5, 4.0, lensG, INK, 1.2);
      fillCircle(c, -1.4, -27.0, 1.2, '#ffffff');
      break;
    }
  }

  c.restore();

  if (cleared) {
    drawSleepingZzz(c, cx + 14 * scale, cy - 22 * scale, t);
  }
}
