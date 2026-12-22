/**
 * Entitas Volumetrik 2.5D — "Dedot: Derail the Error"
 * Seluruh tokoh digambar secara prosedural dengan shading volumetrik lembut,
 * rim-light hangat, tekstur kardus/kain/logam/anyaman, serta animasi penuh
 * (idle, attack/cast, hurt, death + efek lebur bara-emas).
 *
 * - Hero: Dedot — Ksatria Kardus berzirah & helm kardus berjambul merah, bersenjata
 *   Busur-Tongkat Bintang Proyektor.
 * - Musuh Mainan (terhubung langsung dengan 6 modul komputasi numerik):
 *   1. Retro Tin-Bot Sentinel (Modul III — pencarian akar [a,b])
 *   2. Clockwork Cymbal Chimp (Modul III Elite — akar ganda / metode terbuka)
 *   3. Music-Box Harlequin (Modul II — deret harmonik & spektrum Fourier)
 *   4. Wicker-Basket Nightmare Bunny (Modul VII — koloni PDB / RK4 y(t))
 *   5. BOSS: LORD SOMNUS (Modul X — optimasi multi-lembah)
 */

import type { EnemyData } from '../types/game.ts';

export type NightmaryAnimKind = 'idle' | 'cast' | 'attack' | 'block' | 'hurt' | 'victory' | 'death';

export interface NightmaryEntityState {
  time: number;
  anim: NightmaryAnimKind;
  animT: number; // 0..1
  hitFlash: number; // 0..1
  parallaxX: number; // -1..+1
  shieldActive: boolean;
  blockValue: number;
  overcharge: boolean;
  activeWaveShield: number;
  odeRatio: number;
  bracketSpanNorm: number;
  errorNorm: number;
  balanceTilt: number;
  rimColor: string; // Warna rim-light sesuai ruangan aktif!
}

const OUTLINE = '#1b1429';
const KRAFT_HI = '#e3b886';
const KRAFT_MID = '#c4915d';
const KRAFT_DK = '#8d5f34';
const TAPE = '#efe4c8';
const CRIMSON = '#d9384a';
const GOLD = '#ffcf56';
const SKY = '#52b2ff';

function subCircle(c: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  c.moveTo(cx + r, cy);
  c.arc(cx, cy, r, 0, Math.PI * 2);
}

function subEllipse(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot = 0,
): void {
  c.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx);
  c.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  pts = 5,
  rot = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / pts;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFloorShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number, alpha = 0.44): void {
  ctx.save();
  const g = ctx.createRadialGradient(0, 2, rx * 0.12, 0, 2, rx);
  g.addColorStop(0, `rgba(12, 7, 24, ${alpha})`);
  g.addColorStop(0.68, `rgba(12, 7, 24, ${(alpha * 0.55).toFixed(2)})`);
  g.addColorStop(1, 'rgba(12, 7, 24, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDizzyStars(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number, intensity = 1): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = time * 5.2 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * 44 * intensity;
    const sy = cy + Math.sin(a) * 14 * intensity;
    ctx.fillStyle = i % 2 === 0 ? GOLD : '#ffffff';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    drawStar(ctx, sx, sy, 8, 3.6, 5, a);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlowingButtonEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  mode: 'idle' | 'attack' | 'hurt' | 'death',
  glowCol = GOLD,
  time = 0,
): void {
  ctx.save();
  if (mode === 'hurt' || mode === 'death') {
    // Kancing retak / berputar pusing saat terkena hit atau tumbang!
    ctx.translate(x + (mode === 'hurt' ? Math.sin(time * 36) * 2.5 : 0), y + (mode === 'death' ? 4 : 0));
    ctx.rotate(mode === 'death' ? 0.55 : time * 8);
    ctx.fillStyle = '#3b2e4d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Mata spiral/X pusing!
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const isAtk = mode === 'attack';
  const activeGlow = isAtk ? '#ff3b4f' : glowCol;
  // Halo pendar mata yang menegangkan!
  const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (isAtk ? 2.4 : 1.75));
  halo.addColorStop(0, activeGlow);
  halo.addColorStop(1, 'rgba(255, 100, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * (isAtk ? 2.4 : 1.75), 0, Math.PI * 2);
  ctx.fill();

  // Tubuh kancing mengilap
  const btnG = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  btnG.addColorStop(0, isAtk ? '#fff0a8' : '#fff4c2');
  btnG.addColorStop(0.55, activeGlow);
  btnG.addColorStop(1, '#4a2130');
  ctx.fillStyle = btnG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Jahitan silang X khas boneka Monki!
  ctx.strokeStyle = '#241529';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y - r * 0.42);
  ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.moveTo(x + r * 0.42, y - r * 0.42);
  ctx.lineTo(x - r * 0.42, y + r * 0.42);
  ctx.stroke();

  // Kilau titik plastik
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function animKinematics(anim: NightmaryAnimKind, t: number, facing: 1 | -1): {
  dx: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
} {
  if (anim === 'attack') {
    if (t < 0.32) {
      const k = t / 0.32;
      return { dx: -facing * 24 * k, dy: 6 * k, rot: -facing * 0.16 * k, sx: 1 + 0.1 * k, sy: 1 - 0.11 * k };
    }
    if (t < 0.58) {
      const k = (t - 0.32) / 0.26;
      const e = Math.sin(k * Math.PI);
      return {
        dx: facing * (-24 + 82 * Math.sin(k * Math.PI * 0.5)),
        dy: -24 * e,
        rot: facing * 0.2 * e,
        sx: 1 + 0.08 * e,
        sy: 1 + 0.1 * e,
      };
    }
    const k = (t - 0.58) / 0.42;
    const b = Math.sin(k * Math.PI) * 0.06;
    return { dx: facing * 58 * (1 - k), dy: 0, rot: 0, sx: 1 + b, sy: 1 - b };
  }
  if (anim === 'cast') {
    const s = Math.sin(t * Math.PI);
    return { dx: facing * 14 * s, dy: -16 * s, rot: facing * 0.08 * s, sx: 1 - 0.05 * s, sy: 1 + 0.09 * s };
  }
  if (anim === 'block') {
    const s = Math.sin(t * Math.PI);
    return { dx: -facing * 8 * s, dy: 10 * s, rot: -facing * 0.06 * s, sx: 1 + 0.12 * s, sy: 1 - 0.12 * s };
  }
  if (anim === 'hurt') {
    const s = Math.sin(t * Math.PI);
    const shudder = Math.sin(t * Math.PI * 8) * (1 - t);
    return {
      dx: -facing * 34 * s + shudder * 9,
      dy: -14 * s,
      rot: -facing * 0.26 * s,
      sx: 1 + 0.14 * s,
      sy: 1 - 0.14 * s,
    };
  }
  if (anim === 'death') {
    // Bergetar hebat lalu miring ambruk ke lantai saat melebur!
    const fall = Math.min(1, t * 1.15);
    const shudder = Math.sin(t * 48) * (1 - fall) * 7;
    return {
      dx: -facing * 18 * fall + shudder,
      dy: 32 * fall * fall,
      rot: -facing * 0.52 * fall,
      sx: 1 + 0.12 * fall,
      sy: 1 - 0.22 * fall,
    };
  }
  if (anim === 'victory') {
    const hop = Math.abs(Math.sin(t * Math.PI * 2));
    return { dx: 0, dy: -28 * hop, rot: Math.sin(t * Math.PI * 4) * 0.09, sx: 1 - 0.06 * hop, sy: 1 + 0.09 * hop };
  }
  return { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };
}

// ============================================================================
// 1. HERO — BAYI CALX BERDIRI BERZIRAH KARDUS + BUSUR-TONGKAT BINTANG PROYEKTOR!
// ============================================================================

export function drawCardboardKnightBaby(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  st: NightmaryEntityState,
): void {
  const k = animKinematics(st.anim, st.animT, 1);
  const breathe = Math.sin(st.time * 3.1);
  const blinkPhase = st.time % 3.5;
  const isBlinking = blinkPhase > 3.36;
  const isAttack = st.anim === 'attack' || st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isVictory = st.anim === 'victory';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Bayangan kontak volumetrik langsung di karpet/lantai kayu (ZERO alas kertas!)
  drawFloorShadow(ctx, 64, 15, 0.5);

  ctx.save();
  ctx.translate(k.dx, k.dy);
  ctx.rotate(k.rot);
  ctx.scale(k.sx * (1 + breathe * 0.012), k.sy * (1 - breathe * 0.015));

  // Aura Overcharge 2× (bintang malam berpijar!)
  if (st.overcharge) {
    ctx.save();
    const og = ctx.createRadialGradient(0, -86, 16, 0, -86, 96);
    og.addColorStop(0, 'rgba(182, 118, 255, 0.34)');
    og.addColorStop(1, 'rgba(182, 118, 255, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, -86, 96, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = st.time * 2.4 + (i * Math.PI * 2) / 5;
      ctx.fillStyle = i % 2 === 0 ? GOLD : '#c792ff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.6;
      drawStar(ctx, Math.cos(a) * 76, -92 + Math.sin(a) * 62, 9, 4, 5, a);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Toy Dart-Blaster Biru-Oranye Tersampir di Punggung (Homage Nightmary Rhymes!) ----
  ctx.save();
  ctx.translate(-34, -82);
  ctx.rotate(-0.68);
  ctx.fillStyle = '#2572d4';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-18, -10, 42, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff6b2b';
  ctx.beginPath();
  ctx.roundRect(-24, -8, 12, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Kaki & Telapak Kaki Bayi BERDIRI Gagah (Chubby Bare Toddler Legs!) ----
  const stepOff = isAttack ? 8 : isHurt ? -6 : 0;
  for (const [lx, ly, tilt] of [
    [-19 - stepOff * 0.4, -4, -0.06],
    [19 + stepOff * 0.6, -2, 0.08],
  ] as const) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(tilt);
    const legG = ctx.createLinearGradient(-12, -38, 12, 0);
    legG.addColorStop(0, '#f5c2a0');
    legG.addColorStop(0.65, '#ffe0c6');
    legG.addColorStop(1, '#d99e7d');
    ctx.fillStyle = legG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    // Betis gemuk bayi
    ctx.beginPath();
    ctx.roundRect(-11, -38, 22, 34, 10);
    ctx.fill();
    ctx.stroke();
    // Telapak kaki mungil berpijak mantap di lantai!
    ctx.beginPath();
    ctx.ellipse(4, -3, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- Popok Bayi Putih Mengembang + Tali Biru ----
  ctx.save();
  const diapG = ctx.createLinearGradient(-28, -56, 28, -28);
  diapG.addColorStop(0, '#fffdf9');
  diapG.addColorStop(0.7, '#e6e3f0');
  diapG.addColorStop(1, '#bcb5d4');
  ctx.fillStyle = diapG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-29, -56);
  ctx.lineTo(29, -56);
  ctx.quadraticCurveTo(32, -32, 14, -27);
  ctx.lineTo(-14, -27);
  ctx.quadraticCurveTo(-32, -32, -29, -56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Celemek (Bib) Bayi Lucu Mengintip di Bawah Zirah Kardus (seperti orig_17.png!)
  ctx.fillStyle = '#fff9ea';
  ctx.beginPath();
  ctx.roundRect(-18, -54, 36, 26, 12);
  ctx.fill();
  ctx.strokeStyle = '#3c8be0';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Gambar beruang kecil di celemek
  ctx.fillStyle = '#c98a55';
  ctx.beginPath();
  ctx.arc(0, -40, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ---- ZIRAH DADA KARDUS BUATAN SENDIRI (Cardboard Chestplate + Crayon Crown ♛!) ----
  ctx.save();
  const chestG = ctx.createLinearGradient(-34, -104, 34, -46);
  chestG.addColorStop(0, KRAFT_HI);
  chestG.addColorStop(0.55, KRAFT_MID);
  chestG.addColorStop(1, KRAFT_DK);
  ctx.fillStyle = chestG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(-31, -98);
  ctx.lineTo(31, -98);
  ctx.lineTo(35, -52);
  ctx.lineTo(0, -44);
  ctx.lineTo(-35, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Garis gelombang halus tekstur kardus bergelombang
  ctx.strokeStyle = 'rgba(110, 68, 30, 0.25)';
  ctx.lineWidth = 1.4;
  for (let cy = -90; cy <= -56; cy += 7) {
    ctx.beginPath();
    ctx.moveTo(-29, cy);
    ctx.lineTo(29, cy);
    ctx.stroke();
  }

  // Mahkota Krayon Merah Tergambar Tangan di Dada Zirah (persis Nero orig_17.png!)
  ctx.strokeStyle = CRIMSON;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -64);
  ctx.lineTo(-17, -84);
  ctx.lineTo(-6, -74);
  ctx.lineTo(0, -87);
  ctx.lineTo(6, -74);
  ctx.lineTo(17, -84);
  ctx.lineTo(14, -64);
  ctx.closePath();
  ctx.stroke();

  // Lakban Kertas (Masking Tape) Penempel Zirah di Bahu & Pinggang!
  ctx.fillStyle = TAPE;
  ctx.strokeStyle = 'rgba(56, 38, 22, 0.55)';
  ctx.lineWidth = 1.4;
  for (const [tx, ty, rot] of [
    [-26, -88, -0.35],
    [26, -88, 0.35],
    [-26, -58, 0.2],
    [26, -58, -0.2],
  ] as const) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillRect(-8, -4.5, 16, 9);
    ctx.strokeRect(-8, -4.5, 16, 9);
    ctx.restore();
  }

  // Pelindung Bahu Kardus (Pauldrons) kiri & kanan
  ctx.fillStyle = KRAFT_MID;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-42, -98, 16, 22, 6);
  ctx.roundRect(26, -98, 16, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Tangan Kiri Bayi (Menarik Tali Busur Sihir saat Menyerang!) ----
  ctx.save();
  const pullBack = isAttack ? Math.sin(Math.min(1, st.animT * 1.8) * Math.PI) * 16 : 0;
  ctx.fillStyle = '#fbd4b7';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-34 + pullBack, -74, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- KEPALA BAYI EKSPRESIF + HELM KSATRIA KARDUS BERJAMBUL MERAH! ----
  ctx.save();
  const headTilt = isHurt ? -0.22 : isAttack ? 0.08 : Math.sin(st.time * 2.2) * 0.04;
  const headY = -132 + breathe * 1.8 + (isDead ? 10 : 0);
  ctx.translate(2, headY);
  ctx.rotate(headTilt);

  // Telinga mungil
  ctx.fillStyle = '#f2b895';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  subCircle(ctx, -40, 8, 9);
  subCircle(ctx, 40, 8, 9);
  ctx.fill();
  ctx.stroke();

  // Rambut ikal cokelat gelap mengintip di bawah helm!
  ctx.fillStyle = '#241822';
  ctx.beginPath();
  subCircle(ctx, -34, -8, 15);
  subCircle(ctx, 34, -8, 15);
  subCircle(ctx, 0, -24, 38);
  ctx.fill();

  // Wajah bayi volumetrik hangat dengan rim-light ruangan!
  const faceG = ctx.createRadialGradient(-10, -8, 6, 2, 4, 46);
  faceG.addColorStop(0, '#fff2e4');
  faceG.addColorStop(0.65, '#f9ceb0');
  faceG.addColorStop(1, '#d6977a');
  ctx.fillStyle = faceG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 6, 40, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pipi merona hangat
  ctx.fillStyle = 'rgba(232, 96, 114, 0.44)';
  ctx.beginPath();
  subEllipse(ctx, -23, 18, 10, 6.5);
  subEllipse(ctx, 25, 18, 10, 6.5);
  ctx.fill();

  // Poni rambut ikal gelap jatuh di kening
  ctx.fillStyle = '#231622';
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.quadraticCurveTo(-18, -2, -6, -12);
  ctx.quadraticCurveTo(4, -2, 16, -12);
  ctx.quadraticCurveTo(28, -4, 36, -12);
  ctx.lineTo(34, -26);
  ctx.lineTo(-34, -26);
  ctx.closePath();
  ctx.fill();

  // ---- MATA & EKSPRESI WAJAH PENUH KARAKTER (Idle / Wink-Attack / Shock-Hurt / Happy-Victory!) ----
  const drawBabyEye = (ex: number, ey: number, winked: boolean) => {
    ctx.save();
    if (isVictory) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 7.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (isHurt) {
      // Mata memicing kuat >_< saat kena hit!
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      const dir = ex < 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(ex - dir * 7, ey - 5);
      ctx.lineTo(ex + dir * 5, ey);
      ctx.lineTo(ex - dir * 7, ey + 5);
      ctx.stroke();
    } else if (winked || isBlinking) {
      // Kedipan battle wink ala Nero di orig_17.png!
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey + 1);
      ctx.quadraticCurveTo(ex, ey + 5, ex + 8, ey + 1);
      ctx.stroke();
    } else {
      // Bola mata besar berkilau Pixar-style
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 8.8, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2d1c1e';
      ctx.beginPath();
      ctx.arc(ex + 1.5, ey + 0.5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      // 2 titik pantulan cahaya hangat
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 1.2, ey - 2.4, 2.7, 0, Math.PI * 2);
      ctx.arc(ex + 3.6, ey + 2.4, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Saat menyerang, mata kiri berkedip fokus (battle wink!) seperti orig_17.png!
  drawBabyEye(-13, 6, isAttack);
  drawBabyEye(17, 6, false);

  // Alis ekspresif
  ctx.strokeStyle = '#241622';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  if (isAttack) {
    ctx.beginPath();
    ctx.moveTo(-21, -7);
    ctx.lineTo(-7, -4);
    ctx.moveTo(25, -8);
    ctx.lineTo(11, -4);
    ctx.stroke();
  } else if (isHurt) {
    ctx.beginPath();
    ctx.moveTo(-21, -4);
    ctx.lineTo(-9, -9);
    ctx.moveTo(25, -4);
    ctx.lineTo(13, -9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-13, -6, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(17, -6, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Hidung mungil & mulut penuh ekspresi!
  ctx.fillStyle = '#e59f82';
  ctx.beginPath();
  ctx.ellipse(2, 14, 3.6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isHurt) {
    ctx.fillStyle = '#a83344';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(3, 25, 7, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isVictory || isAttack) {
    ctx.fillStyle = '#d44c60';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(3, 21, 9.5, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Senyum miring percaya diri khas Nero!
    ctx.strokeStyle = '#6c3438';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 23);
    ctx.quadraticCurveTo(4, 27, 13, 21);
    ctx.stroke();
  }

  // ---- HELM KSATRIA KARDUS + VISOR TERANGKAT + JAMBUL MERAH! ----
  const helmDrop = isDead ? 20 : isHurt ? -4 : 0;
  ctx.save();
  ctx.translate(0, -14 + helmDrop);
  ctx.rotate(isHurt ? -0.14 : 0);

  // Jambul bulu/kertas merah menyala di puncak helm!
  const plumeWave = Math.sin(st.time * 4.8) * 5;
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-4, -36);
  ctx.bezierCurveTo(-18, -68, 16 + plumeWave, -76, 24 + plumeWave, -52);
  ctx.bezierCurveTo(34 + plumeWave, -60, 32 + plumeWave, -36, 12, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Badan helm kardus berbentuk kubus melengkung + 3 celah visor vertikal!
  const helmG = ctx.createLinearGradient(-46, -42, 46, 8);
  helmG.addColorStop(0, KRAFT_HI);
  helmG.addColorStop(0.6, KRAFT_MID);
  helmG.addColorStop(1, KRAFT_DK);
  ctx.fillStyle = helmG;
  ctx.beginPath();
  ctx.moveTo(-45, 2);
  ctx.lineTo(-42, -34);
  ctx.quadraticCurveTo(0, -48, 42, -34);
  ctx.lineTo(45, 2);
  ctx.quadraticCurveTo(0, -10, -45, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 Celah Visor Ksatria terpotong gunting!
  ctx.fillStyle = '#2d1c2e';
  for (const vx of [-22, 0, 22]) {
    ctx.beginPath();
    ctx.roundRect(vx - 5, -30, 10, 18, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Potongan lakban krem menempel sambungan helm kardus!
  ctx.fillStyle = TAPE;
  ctx.strokeStyle = 'rgba(56, 38, 22, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-38, -22, 11, 14);
  ctx.strokeRect(-38, -22, 11, 14);
  ctx.fillRect(27, -24, 12, 13);
  ctx.strokeRect(27, -24, 12, 13);
  ctx.restore(); // selesai helm
  ctx.restore(); // selesai kepala

  // ---- SENJATA IKONIK MAGE-ARCHER: BUSUR-TONGKAT BINTANG PROYEKTOR! ----
  const weaponTilt = isAttack ? -0.18 + Math.sin(st.animT * Math.PI) * 0.25 : Math.sin(st.time * 2.8) * 0.06;
  ctx.save();
  ctx.translate(44, -84);
  ctx.rotate(weaponTilt);

  // Lengan Busur Kayu & Bulan Sabit Berbalut Lakban Biru
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-20, 0, 56, -1.12, 1.12);
  ctx.stroke();

  const bowG = ctx.createLinearGradient(0, -56, 0, 56);
  bowG.addColorStop(0, '#ffd87a');
  bowG.addColorStop(0.5, '#d99852');
  bowG.addColorStop(1, '#9c632d');
  ctx.strokeStyle = bowG;
  ctx.lineWidth = 7.2;
  ctx.stroke();

  // Tali Busur Sihir Cahaya Bintang (tertarik mundur saat cast/attack!)
  const drawBack = isAttack ? Math.sin(Math.min(1, st.animT * 1.9) * Math.PI) * 32 : 4;
  ctx.strokeStyle = isAttack ? '#fff6b8' : 'rgba(130, 214, 255, 0.85)';
  ctx.lineWidth = isAttack ? 3.5 : 2.2;
  ctx.beginPath();
  ctx.moveTo(4, -50);
  ctx.lineTo(-4 - drawBack, 0);
  ctx.lineTo(4, 50);
  ctx.stroke();

  // Kristal Proyektor Bintang Menyala di Pusat Busur-Tongkat!
  const orbPulse = 1 + Math.sin(st.time * 6) * 0.14 + (isAttack ? 0.4 : 0);
  const orbGlow = ctx.createRadialGradient(34, 0, 3, 34, 0, 30 * orbPulse);
  orbGlow.addColorStop(0, 'rgba(255, 248, 190, 0.95)');
  orbGlow.addColorStop(0.45, 'rgba(255, 196, 68, 0.55)');
  orbGlow.addColorStop(1, 'rgba(255, 196, 68, 0)');
  ctx.fillStyle = orbGlow;
  ctx.beginPath();
  ctx.arc(34, 0, 30 * orbPulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  drawStar(ctx, 34, 0, 15 * (isAttack ? 1.18 : 1), 7, 5, st.time * 0.7);
  ctx.fill();
  ctx.stroke();

  // Anak Panah Sihir Bintang Siap Meluncur saat Menyerang!
  if (isAttack) {
    ctx.strokeStyle = '#fff5b8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-4 - drawBack, 0);
    ctx.lineTo(54 - drawBack * 0.3, 0);
    ctx.stroke();
    ctx.fillStyle = SKY;
    ctx.beginPath();
    ctx.moveTo(64 - drawBack * 0.3, 0);
    ctx.lineTo(48 - drawBack * 0.3, -8);
    ctx.lineTo(48 - drawBack * 0.3, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Tangan kanan bayi menggenggam erat gagang busur
  ctx.fillStyle = '#ffe0c6';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(32, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Perisai Kubah Lampu Tidur Bintang saat Block > 0 ----
  if (st.shieldActive) {
    ctx.save();
    const r = 108 + Math.sin(st.time * 4.5) * 3;
    const sg = ctx.createRadialGradient(-20, -110, 18, 0, -90, r);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    sg.addColorStop(0.75, 'rgba(82, 178, 255, 0.16)');
    sg.addColorStop(0.95, 'rgba(255, 207, 86, 0.42)');
    sg.addColorStop(1, 'rgba(255, 245, 200, 0.72)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, -90, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 148, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Bintang pusing saat kena hit / tumbang!
  if (isHurt || isDead) {
    drawDizzyStars(ctx, 2, -186, st.time, isDead ? 1.15 : 0.9);
  }

  if (st.hitFlash > 0.02) {
    ctx.fillStyle = `rgba(255, 190, 190, ${(st.hitFlash * 0.52).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -92, 86, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Hero Dedot sudut Over-the-Shoulder (latar depan kiri bawah menghadap diagonal ke kanan atas):
 * Memperlihatkan punggung zirah kardus, jubah jahit, helm berjambul merah, pipi profil kanan,
 * serta Busur-Tongkat Bintang proyektor yang diarahkan menuju musuh & papan grafik.
 */
export function drawCardboardKnightBabyOverShoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  st: NightmaryEntityState,
): void {
  const k = animKinematics(st.anim, st.animT, 1);
  const breathe = Math.sin(st.time * 3.0);
  const isAttack = st.anim === 'attack' || st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isVictory = st.anim === 'victory';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Bayangan lembut latar depan di bawah tubuh Dedot
  drawFloorShadow(ctx, 88, 22, 0.42);

  ctx.save();
  ctx.translate(k.dx * 0.72, k.dy * 0.8);
  ctx.rotate(k.rot * 0.65);
  ctx.scale(k.sx * (1 + breathe * 0.011), k.sy * (1 - breathe * 0.013));

  // Aura Overcharge 2x
  if (st.overcharge) {
    ctx.save();
    const og = ctx.createRadialGradient(8, -118, 20, 8, -118, 128);
    og.addColorStop(0, 'rgba(182, 118, 255, 0.34)');
    og.addColorStop(1, 'rgba(182, 118, 255, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(8, -118, 128, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = st.time * 2.2 + (i * Math.PI) / 2;
      ctx.fillStyle = i % 2 === 0 ? GOLD : '#c792ff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.6;
      drawStar(ctx, 8 + Math.cos(a) * 88, -118 + Math.sin(a) * 66, 9, 4, 5, a);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Busur-Tongkat Bintang Proyektor Terarah Diagonal ke Kanan Atas ----
  const weaponAngle = isAttack
    ? -0.58 + Math.sin(st.animT * Math.PI) * 0.16
    : -0.54 + Math.sin(st.time * 2.5) * 0.04;
  ctx.save();
  ctx.translate(58, -108 + breathe * 2);
  ctx.rotate(weaponAngle);

  // Lengan kanan terentang menggenggam busur
  ctx.fillStyle = '#fbd4b7';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, -10, 40, 20, 10);
  ctx.fill();
  ctx.stroke();

  // Busur kayu melengkung
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 52, -1.08, 1.08);
  ctx.stroke();

  const bowG = ctx.createLinearGradient(0, -52, 0, 52);
  bowG.addColorStop(0, '#ffd87a');
  bowG.addColorStop(0.5, '#d99852');
  bowG.addColorStop(1, '#9c632d');
  ctx.strokeStyle = bowG;
  ctx.lineWidth = 7.2;
  ctx.stroke();

  const drawBack = isAttack ? Math.sin(Math.min(1, st.animT * 1.9) * Math.PI) * 28 : 4;
  ctx.strokeStyle = isAttack ? '#fff6b8' : 'rgba(130, 214, 255, 0.85)';
  ctx.lineWidth = isAttack ? 3.4 : 2.2;
  ctx.beginPath();
  ctx.moveTo(24, -46);
  ctx.lineTo(14 - drawBack, 0);
  ctx.lineTo(24, 46);
  ctx.stroke();

  const orbPulse = 1 + Math.sin(st.time * 5.8) * 0.14 + (isAttack ? 0.38 : 0);
  const orbG = ctx.createRadialGradient(54, 0, 3, 54, 0, 32 * orbPulse);
  orbG.addColorStop(0, 'rgba(255, 248, 190, 0.96)');
  orbG.addColorStop(0.45, 'rgba(255, 196, 68, 0.56)');
  orbG.addColorStop(1, 'rgba(255, 196, 68, 0)');
  ctx.fillStyle = orbG;
  ctx.beginPath();
  ctx.arc(54, 0, 32 * orbPulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  drawStar(ctx, 54, 0, 15 * (isAttack ? 1.18 : 1), 7, 5, st.time * 0.8);
  ctx.fill();
  ctx.stroke();

  if (isAttack) {
    ctx.strokeStyle = '#fff5b8';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(14 - drawBack, 0);
    ctx.lineTo(76 - drawBack * 0.3, 0);
    ctx.stroke();
    ctx.fillStyle = SKY;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86 - drawBack * 0.3, 0);
    ctx.lineTo(68 - drawBack * 0.3, -8);
    ctx.lineTo(68 - drawBack * 0.3, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // ---- Jubah Kain Selimut Berjahit di Punggung Dedot ----
  const capeSway = Math.sin(st.time * 2.4) * 5 + (isAttack ? -8 : 0);
  ctx.save();
  const capeG = ctx.createLinearGradient(-44, -124, -18, 10);
  capeG.addColorStop(0, '#c73248');
  capeG.addColorStop(0.6, '#962238');
  capeG.addColorStop(1, '#581a38');
  ctx.fillStyle = capeG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, -120);
  ctx.quadraticCurveTo(6, -128, 44, -112);
  ctx.quadraticCurveTo(52 + capeSway * 0.5, -36, 42 + capeSway, 10);
  ctx.lineTo(-58 + capeSway, 14);
  ctx.quadraticCurveTo(-56 + capeSway * 0.5, -54, -40, -120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jahitan benang emas tepi jubah
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(-36, -112);
  ctx.quadraticCurveTo(-48 + capeSway * 0.5, -50, -50 + capeSway, 6);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // ---- Zirah Punggung Kardus + Pelindung Bahu + Blaster Tersampir ----
  ctx.save();
  const backG = ctx.createLinearGradient(-48, -126, 48, -24);
  backG.addColorStop(0, KRAFT_HI);
  backG.addColorStop(0.55, KRAFT_MID);
  backG.addColorStop(1, KRAFT_DK);
  ctx.fillStyle = backG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-46, -124);
  ctx.lineTo(44, -118);
  ctx.lineTo(48, -28);
  ctx.lineTo(-48, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Garis gelombang kardus
  ctx.strokeStyle = 'rgba(110, 68, 30, 0.28)';
  ctx.lineWidth = 1.5;
  for (let cy = -112; cy <= -36; cy += 10) {
    ctx.beginPath();
    ctx.moveTo(-43, cy);
    ctx.lineTo(42, cy);
    ctx.stroke();
  }

  // Simbol mahkota krayon di punggung
  ctx.strokeStyle = CRIMSON;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -66);
  ctx.lineTo(-22, -88);
  ctx.lineTo(-8, -77);
  ctx.lineTo(0, -92);
  ctx.lineTo(9, -77);
  ctx.lineTo(22, -88);
  ctx.lineTo(18, -66);
  ctx.closePath();
  ctx.stroke();

  // Pelindung bahu kardus kiri & kanan
  ctx.fillStyle = KRAFT_HI;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-58, -126, 22, 30, 8);
  ctx.roundRect(34, -122, 22, 30, 8);
  ctx.fill();
  ctx.stroke();

  // Lakban krem penempel bahu
  ctx.fillStyle = TAPE;
  ctx.strokeStyle = 'rgba(56, 38, 22, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.save();
  ctx.translate(-34, -110);
  ctx.rotate(-0.35);
  ctx.fillRect(-10, -5, 20, 10);
  ctx.strokeRect(-10, -5, 20, 10);
  ctx.restore();
  ctx.save();
  ctx.translate(30, -108);
  ctx.rotate(0.32);
  ctx.fillRect(-10, -5, 20, 10);
  ctx.strokeRect(-10, -5, 20, 10);
  ctx.restore();

  // Toy Dart-Blaster biru-oranye tersampir diagonal di punggung
  ctx.save();
  ctx.translate(-6, -86);
  ctx.rotate(-0.74);
  ctx.fillStyle = '#2572d4';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-24, -10, 50, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff6b2b';
  ctx.beginPath();
  ctx.roundRect(-32, -8, 14, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // ---- KEPALA BELAKANG 3/4 + PIPINYA MENGINTIP KE KANAN + HELM JAMBUL MERAH ----
  ctx.save();
  const headTilt = isHurt ? -0.18 : isAttack ? 0.06 : Math.sin(st.time * 2.1) * 0.03;
  ctx.translate(-2, -166 + breathe * 1.8 + (isDead ? 12 : 0));
  ctx.rotate(headTilt);

  // Profil pipi kanan + mata kanan mengintip di sisi kanan helm
  const cheekG = ctx.createRadialGradient(24, 6, 4, 24, 8, 28);
  cheekG.addColorStop(0, '#fff2e4');
  cheekG.addColorStop(1, '#e6ae8e');
  ctx.fillStyle = cheekG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(26, 6, 20, 24, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rona pipi hangat
  ctx.fillStyle = 'rgba(232, 96, 114, 0.42)';
  ctx.beginPath();
  ctx.ellipse(34, 14, 7.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bola rambut ikal cokelat gelap di belakang tengkuk
  ctx.fillStyle = '#241822';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(-6, 14, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Telinga kiri mungil
  ctx.fillStyle = '#f2b895';
  ctx.beginPath();
  ctx.arc(-40, 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helm Ksatria Kardus tampak belakang-samping 3/4
  const helmDrop = isDead ? 16 : isHurt ? -4 : 0;
  ctx.save();
  ctx.translate(0, -10 + helmDrop);
  ctx.rotate(isHurt ? -0.1 : 0);

  // Jambul merah menyala berkibar ke belakang-kiri
  const plumeWave = Math.sin(st.time * 4.8) * 5;
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(4, -36);
  ctx.bezierCurveTo(-18, -72, -38 - plumeWave, -64, -34 - plumeWave, -36);
  ctx.bezierCurveTo(-44 - plumeWave, -22, -26, -12, -10, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const helmG = ctx.createLinearGradient(-46, -42, 46, 12);
  helmG.addColorStop(0, KRAFT_DK);
  helmG.addColorStop(0.5, KRAFT_MID);
  helmG.addColorStop(1, KRAFT_HI);
  ctx.fillStyle = helmG;
  ctx.beginPath();
  ctx.moveTo(-46, 8);
  ctx.lineTo(-42, -34);
  ctx.quadraticCurveTo(0, -50, 44, -30);
  ctx.lineTo(42, 6);
  ctx.quadraticCurveTo(0, 14, -46, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jahitan lakban & celah ventilasi belakang helm
  ctx.fillStyle = TAPE;
  ctx.strokeStyle = 'rgba(56, 38, 22, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-34, -22, 16, 12);
  ctx.strokeRect(-34, -22, 16, 12);
  ctx.fillRect(18, -24, 13, 12);
  ctx.strokeRect(18, -24, 13, 12);

  // Tepi helm dengan rim-light ruangan aktif
  ctx.strokeStyle = st.rimColor || GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(14, -40);
  ctx.quadraticCurveTo(38, -32, 42, -4);
  ctx.stroke();
  ctx.restore(); // selesai helm
  ctx.restore(); // selesai kepala

  // ---- Perisai Kubah Lampu Tidur Bintang saat Block > 0 ----
  if (st.shieldActive) {
    ctx.save();
    const r = 128 + Math.sin(st.time * 4.5) * 3;
    const sg = ctx.createRadialGradient(14, -128, 26, 8, -118, r);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
    sg.addColorStop(0.76, 'rgba(82, 178, 255, 0.14)');
    sg.addColorStop(0.95, 'rgba(255, 207, 86, 0.42)');
    sg.addColorStop(1, 'rgba(255, 245, 200, 0.7)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(8, -118, r, -Math.PI * 0.9, Math.PI * 0.25);
    ctx.strokeStyle = 'rgba(255, 232, 148, 0.88)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fill();
    ctx.restore();
  }

  if (isHurt || isDead) {
    drawDizzyStars(ctx, 0, -220, st.time, isDead ? 1.15 : 0.9);
  }

  if (st.hitFlash > 0.02) {
    ctx.fillStyle = `rgba(255, 190, 190, ${(st.hitFlash * 0.48).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(4, -116, 108, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// 2. MUSUH 1 — RETRO TIN-BOT SENTINEL (Mod 3 Std — Terinspirasi orig_11.jpg!)
// ============================================================================

function drawRetroTinBot(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = st.anim === 'attack' ? 'attack' : st.anim === 'hurt' ? 'hurt' : st.anim === 'death' ? 'death' : 'idle';
  const hover = Math.sin(st.time * 2.8) * 3;
  const clawSpread = 52 + st.bracketSpanNorm * 28;

  // Kaki logam berat menapak lantai
  for (const fx of [-28, 28]) {
    const legG = ctx.createLinearGradient(fx - 14, -44, fx + 14, 0);
    legG.addColorStop(0, '#4472c4');
    legG.addColorStop(1, '#1d3263');
    ctx.fillStyle = legG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(fx - 13, -46, 26, 44, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c43242';
    ctx.beginPath();
    ctx.roundRect(fx - 18, -12, 36, 12, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Lengan capit logam menjepit interval [a, b]!
  for (const [sign, lbl] of [
    [-1, 'a'],
    [1, 'b'],
  ] as const) {
    const cx = sign * clawSpread;
    const cy = -92 + hover + (mode === 'attack' ? -24 : 0);
    ctx.save();
    ctx.strokeStyle = '#314d8a';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sign * 42, -104);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#e04252';
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = '700 14px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, cx, cy + 1);
    ctx.restore();
  }

  // Badan Kotak Kaleng Merah-Biru Berkilau Logam
  ctx.save();
  ctx.translate(0, hover);
  const bodyG = ctx.createLinearGradient(-48, -138, 48, -44);
  bodyG.addColorStop(0, '#e84a58');
  bodyG.addColorStop(0.55, '#b6283a');
  bodyG.addColorStop(1, '#5c1426');
  ctx.fillStyle = bodyG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-48, -136, 96, 94, 12);
  ctx.fill();
  ctx.stroke();

  // Panel pengukur galat kuningan di dada (jarum bergetar liar sesuai errorNorm!)
  ctx.fillStyle = '#1b1d30';
  ctx.beginPath();
  ctx.roundRect(-34, -120, 68, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -84, 24, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  const needleAng = -Math.PI * 0.85 + st.errorNorm * Math.PI * 0.75 + Math.sin(st.time * 18) * st.errorNorm * 0.14;
  ctx.strokeStyle = '#ff4b5c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.lineTo(Math.cos(needleAng) * 22, -84 + Math.sin(needleAng) * 22);
  ctx.stroke();

  // Kepala Robot Kaleng Biru + Antena Berkilat Listrik!
  const headG = ctx.createLinearGradient(-40, -204, 40, -140);
  headG.addColorStop(0, '#5a8ce0');
  headG.addColorStop(0.6, '#2d4f94');
  headG.addColorStop(1, '#182852');
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-38, -202, 76, 62, 12);
  ctx.fill();
  ctx.stroke();

  // Antena berpijar di puncak kepala
  ctx.strokeStyle = '#c8d6f0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -202);
  ctx.lineTo(0, -226);
  ctx.stroke();
  const bulbCol = mode === 'attack' ? '#ff3b4f' : GOLD;
  const bg = ctx.createRadialGradient(0, -230, 2, 0, -230, 22);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.4, bulbCol);
  bg.addColorStop(1, 'rgba(255, 90, 90, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, -230, 22, 0, Math.PI * 2);
  ctx.fill();

  // Mata Kaca Menyala Ekspresif!
  drawGlowingButtonEye(ctx, -17, -176, 11, mode, '#ffe169', st.time);
  drawGlowingButtonEye(ctx, 17, -176, 11, mode, '#ffe169', st.time);

  // Rahang Kisi Mulut Logam (terbuka lebar merah menyala saat serang / rusak saat hurt!)
  ctx.fillStyle = mode === 'attack' ? '#ff3b4f' : mode === 'hurt' ? '#3a2234' : '#f2d98d';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-24, -158, 48, mode === 'attack' ? 16 : 11, 4);
  ctx.fill();
  ctx.stroke();
  for (let gx = -14; gx <= 14; gx += 7) {
    ctx.beginPath();
    ctx.moveTo(gx, -158);
    ctx.lineTo(gx, -158 + (mode === 'attack' ? 16 : 11));
    ctx.stroke();
  }
  ctx.restore();

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -228, st.time);
  }
}

// ============================================================================
// 3. MUSUH 2 — CLOCKWORK CYMBAL CHIMP (Mod 3 Elite)
// ============================================================================

function drawCymbalChimp(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = st.anim === 'attack' ? 'attack' : st.anim === 'hurt' ? 'hurt' : st.anim === 'death' ? 'death' : 'idle';
  const keySpin = st.time * (3.2 + st.errorNorm * 5.5);
  const clap = mode === 'attack' ? Math.abs(Math.sin(st.animT * Math.PI * 4)) : Math.abs(Math.sin(st.time * 3.5)) * 0.45;

  // Kunci Putar Kuningan Raksasa di Punggung
  ctx.save();
  ctx.translate(46, -116);
  ctx.rotate(-0.35);
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-16, -6, 22, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.scale(1, Math.abs(Math.cos(keySpin)) * 0.72 + 0.28);
  ctx.beginPath();
  subEllipse(ctx, 16, -16, 16, 12);
  subEllipse(ctx, 16, 16, 16, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Badan Monyet Mainan Berompi Merah Beludru
  const torsoG = ctx.createRadialGradient(-10, -96, 10, 0, -82, 66);
  torsoG.addColorStop(0, '#c23b4e');
  torsoG.addColorStop(0.7, '#7c1c30');
  torsoG.addColorStop(1, '#360d1c');
  ctx.fillStyle = torsoG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-44, -124, 88, 114, 24);
  ctx.fill();
  ctx.stroke();
  // Kancing emas rompi
  ctx.fillStyle = GOLD;
  for (const by of [-98, -74, -50]) {
    ctx.beginPath();
    ctx.arc(0, by, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Kepala Monyet Mekanis Menyeramkan
  ctx.save();
  ctx.translate(0, -162 + (mode === 'attack' ? -6 : 0));
  for (const sx of [-42, 42]) {
    ctx.fillStyle = '#5c3b2e';
    ctx.beginPath();
    ctx.arc(sx, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d99e82';
    ctx.beginPath();
    ctx.arc(sx, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  const furG = ctx.createRadialGradient(-10, -14, 8, 0, 0, 46);
  furG.addColorStop(0, '#784e3d');
  furG.addColorStop(1, '#331e1c');
  ctx.fillStyle = furG;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wajah & Rahang Taring Mekanis!
  ctx.fillStyle = '#e7bd9d';
  ctx.beginPath();
  ctx.ellipse(0, 12, 32, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawGlowingButtonEye(ctx, -16, -6, 11.5, mode, '#9bff59', st.time);
  drawGlowingButtonEye(ctx, 16, -6, 11.5, mode, '#9bff59', st.time);

  // Gigi menyeringai lebar!
  ctx.fillStyle = mode === 'attack' ? '#400b18' : '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-22, 12, 44, mode === 'attack' ? 18 : 13, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff9ea';
  for (let tx = -16; tx <= 16; tx += 8) {
    ctx.fillRect(tx - 3, 13, 6, 6);
  }

  // Topi Fez Merah di Atas Kepala
  ctx.fillStyle = CRIMSON;
  ctx.beginPath();
  ctx.moveTo(-22, -34);
  ctx.lineTo(-14, -60);
  ctx.lineTo(14, -60);
  ctx.lineTo(22, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sepasang Simbal Kuningan Raksasa Beradu!
  const cymDist = 56 - clap * 42;
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * cymDist, -94);
    ctx.rotate(sign * (0.28 - clap * 0.22));
    const cg = ctx.createRadialGradient(-4, -10, 4, 0, 0, 32);
    cg.addColorStop(0, '#fff5b8');
    cg.addColorStop(0.6, '#e5a928');
    cg.addColorStop(1, '#7a4d0e');
    ctx.fillStyle = cg;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (mode === 'hurt' || mode === 'death') drawDizzyStars(ctx, 0, -228, st.time);
}

// ============================================================================
// 4. MUSUH 3 — MUSIC-BOX HARLEQUIN (Mod 2: Wave Shield + Rhythm Rings!)
// ============================================================================

function drawMusicBoxHarlequin(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = st.anim === 'attack' ? 'attack' : st.anim === 'hurt' ? 'hurt' : st.anim === 'death' ? 'death' : 'idle';
  const waveAmp = st.activeWaveShield > 0 ? 1.0 : 0.14;

  // 3 Cincin Ritme Nightmary Rhymes (Kuning Parry / Biru Dodge / Merah Bahaya — Fourier k=3,5,7!)
  ctx.save();
  ctx.translate(0, -118);
  const ringCols = [GOLD, SKY, CRIMSON];
  for (let idx = 0; idx < 3; idx++) {
    const kFreq = 3 + idx * 2;
    const baseR = 76 + idx * 17;
    ctx.strokeStyle = ringCols[idx];
    ctx.globalAlpha = st.activeWaveShield > 0 ? 0.85 - idx * 0.14 : 0.2;
    ctx.lineWidth = st.activeWaveShield > 0 ? 3.8 : 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const th = (i / 72) * Math.PI * 2;
      const rr = baseR + Math.sin(kFreq * th + st.time * (2.8 + idx)) * (5 + idx * 2.5) * waveAmp;
      const px = Math.cos(th) * rr;
      const py = Math.sin(th) * rr * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // Kotak Musik Kayu Gelap Berukir Emas
  const boxG = ctx.createLinearGradient(-56, -78, 56, 0);
  boxG.addColorStop(0, '#5c3c68');
  boxG.addColorStop(0.5, '#352044');
  boxG.addColorStop(1, '#1c1028');
  ctx.fillStyle = boxG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-56, -76, 112, 72, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -68, 96, 56);

  // Badan & Kepala Badut Harlequin Melayang dari Kotak Musik!
  const sway = Math.sin(st.time * 3.1) * 9;
  ctx.save();
  ctx.translate(sway, -150 + Math.sin(st.time * 4) * 5);

  // Kerah renda ungu-emas
  ctx.fillStyle = '#6c3ea6';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-42, 42);
  ctx.lineTo(-22, 72);
  ctx.lineTo(0, 52);
  ctx.lineTo(22, 72);
  ctx.lineTo(42, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Topi tanduk badut kembar dengan lonceng kuningan
  for (const [sign, col] of [
    [-1, '#d9384a'],
    [1, '#3268c8'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(sign * 42, -62, sign * 58, -14);
    ctx.quadraticCurveTo(sign * 30, -8, sign * 14, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(sign * 58, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wajah porselen boneka retak halus
  const maskG = ctx.createRadialGradient(-8, -10, 6, 0, 0, 40);
  maskG.addColorStop(0, '#fffaf0');
  maskG.addColorStop(0.75, '#e2d6ee');
  maskG.addColorStop(1, '#9c8bb8');
  ctx.fillStyle = maskG;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawGlowingButtonEye(ctx, -14, -4, 10.5, mode, GOLD, st.time);
  drawGlowingButtonEye(ctx, 14, -4, 10.5, mode, GOLD, st.time);

  // Senyum jahitan sabit lebar menyeramkan!
  ctx.strokeStyle = mode === 'attack' ? CRIMSON : '#2e1538';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 8, 17, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.restore();

  if (mode === 'hurt' || mode === 'death') drawDizzyStars(ctx, sway, -216, st.time);
}

// ============================================================================
// 5. MUSUH 4 — WICKER-BASKET NIGHTMARE BUNNY (Mod 7 ODE — Inspirasi orig_11.jpg!)
// ============================================================================

function drawWickerBasketBunny(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = st.anim === 'attack' ? 'attack' : st.anim === 'hurt' ? 'hurt' : st.anim === 'death' ? 'death' : 'idle';
  const ratio = Math.max(0.25, Math.min(2.4, st.odeRatio));
  const critterCount = Math.max(1, Math.min(7, Math.round(1.5 + ratio * 2.5)));
  const loomY = -98 - Math.min(34, ratio * 15) + Math.sin(st.time * 2.6) * 4;

  // ---- Kelinci Plushie Raksasa Mengintip dari Dalam Keranjang Anyaman! ----
  ctx.save();
  ctx.translate(0, loomY);

  // Telinga kelinci panjang (terkulai saat hurt/death!)
  const earDroop = mode === 'hurt' || mode === 'death' ? 0.55 : 0;
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * 22, -40);
    ctx.rotate(sign * (0.16 + earDroop));
    const earG = ctx.createLinearGradient(0, -68, 0, 0);
    earG.addColorStop(0, '#e3a8f2');
    earG.addColorStop(1, '#9d62b8');
    ctx.fillStyle = earG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -34, 15, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e06aa8';
    ctx.beginPath();
    ctx.ellipse(0, -32, 8, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Kepala Kelinci Plushie Berkilau Rim-Light
  const headG = ctx.createRadialGradient(-12, -16, 10, 0, 0, 56);
  headG.addColorStop(0, '#f4d0ff');
  headG.addColorStop(0.65, '#b87cd4');
  headG.addColorStop(1, '#5d3478');
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawGlowingButtonEye(ctx, -20, -4, 11.5, mode, '#ff9ef7', st.time);
  drawGlowingButtonEye(ctx, 20, -4, 11.5, mode, '#ff9ef7', st.time);

  // Hidung jahit & mulut menganga saat menyerang
  ctx.fillStyle = '#e05896';
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 15);
  ctx.closePath();
  ctx.fill();
  if (mode === 'attack') {
    ctx.fillStyle = '#2d0c24';
    ctx.beginPath();
    ctx.ellipse(0, 25, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // ---- Koloni Mainan Mini Bermata Menyala Meluap dari Keranjang (ODE y(t)!) ----
  for (let i = 0; i < critterCount; i++) {
    const frac = critterCount === 1 ? 0.5 : i / (critterCount - 1);
    const cx = -50 + frac * 100;
    const cy = -86 - (i % 2) * 16 + Math.sin(st.time * 4.2 + i * 1.4) * 5;
    ctx.save();
    ctx.fillStyle = i % 2 === 0 ? '#f7c548' : '#70c4f5';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff3b4f';
    ctx.beginPath();
    subCircle(ctx, cx - 4, cy - 2, 2.5);
    subCircle(ctx, cx + 4, cy - 2, 2.5);
    ctx.fill();
    ctx.restore();
  }

  // ---- Keranjang Anyaman Rotan Besar (persis orig_11.jpg!) ----
  ctx.save();
  const wickG = ctx.createLinearGradient(-68, -86, 68, 0);
  wickG.addColorStop(0, '#c48d5c');
  wickG.addColorStop(0.55, '#8f5d38');
  wickG.addColorStop(1, '#4b2c1a');
  ctx.fillStyle = wickG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-66, -82);
  ctx.lineTo(66, -82);
  ctx.lineTo(54, -4);
  ctx.lineTo(-54, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tekstur anyaman rotan bersilang!
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(46, 24, 12, 0.45)';
  ctx.lineWidth = 2;
  for (let wy = -74; wy < 0; wy += 10) {
    ctx.beginPath();
    ctx.moveTo(-70, wy);
    ctx.lineTo(70, wy);
    ctx.stroke();
  }
  for (let wx = -60; wx <= 60; wx += 14) {
    ctx.beginPath();
    ctx.moveTo(wx, -84);
    ctx.lineTo(wx * 0.85, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Bibir anyaman tebal + tag rasio ODE
  ctx.fillStyle = '#d49d68';
  ctx.beginPath();
  ctx.roundRect(-70, -90, 140, 14, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#251c33';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-34, -56, 68, 26, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`y=${ratio.toFixed(1)}×`, 0, -43);
  ctx.restore();

  if (mode === 'hurt' || mode === 'death') drawDizzyStars(ctx, 0, loomY - 68, st.time);
}

// ============================================================================
// 6. FINAL BOSS — KING MONKI: PENGUASA BONEKA TENGAH MALAM (Homage ref_3.png!)
// ============================================================================

function drawKingMonkiBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = st.anim === 'attack' ? 'attack' : st.anim === 'hurt' ? 'hurt' : st.anim === 'death' ? 'death' : 'idle';
  const spin = st.time * 1.1;

  // Bintang-bintang ritme 3D mengorbit King Monki (belakang -> depan!)
  const charms = [0, 1, 2, 3].map((i) => {
    const a = spin + (i * Math.PI) / 2;
    return {
      ox: Math.cos(a) * 92,
      oz: Math.sin(a),
      oy: -158 + Math.sin(a) * 24 + Math.sin(st.time * 3 + i) * 5,
      col: i % 2 === 0 ? GOLD : i === 1 ? CRIMSON : SKY,
    };
  });
  const drawCharm = (c: (typeof charms)[number]) => {
    ctx.save();
    ctx.translate(c.ox, c.oy);
    const sc = 0.72 + (c.oz + 1) * 0.22;
    ctx.scale(sc, sc);
    ctx.fillStyle = c.col;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    drawStar(ctx, 0, 0, 15, 6.5, 5, st.time);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  charms.filter((c) => c.oz <= 0).forEach(drawCharm);

  // ---- Menara Balok & Jungkat-Jungkit Neraca Minimum Lokal vs Global LIVE! ----
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(st.balanceTilt * 0.22);
  ctx.fillStyle = '#3a2b54';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-78, -6, 156, 12, 6);
  ctx.fill();
  ctx.stroke();
  // Bola emas keseimbangan bergeser sesuai posisi x!
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(st.balanceTilt * 52, -13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Ekor Monyet Melingkar Berujung Bintang Emas (persis ref_3.png!) ----
  ctx.save();
  ctx.strokeStyle = '#754834';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(32, -46);
  ctx.bezierCurveTo(84, -34, 96, -88, 66, -98);
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = GOLD;
  drawStar(ctx, 64, -98, 12, 5.5, 5, st.time * 1.4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Tubuh Boneka Jahit King Monki + Jubah Merah Berkancing Emas ----
  const bodyY = -92 + Math.sin(st.time * 2.4) * 4;
  ctx.save();
  ctx.translate(0, bodyY);

  // Jubah merah robek di belakang
  ctx.fillStyle = '#b02438';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-42, -32);
  ctx.lineTo(-68, 66);
  ctx.lineTo(-30, 56);
  ctx.lineTo(0, 70);
  ctx.lineTo(30, 56);
  ctx.lineTo(68, 66);
  ctx.lineTo(42, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Badan boneka cokelat jahit dengan tambalan bintang & mahkota dada!
  const bodyG = ctx.createRadialGradient(-12, -12, 10, 0, 12, 62);
  bodyG.addColorStop(0, '#b37652');
  bodyG.addColorStop(0.65, '#7a4732');
  bodyG.addColorStop(1, '#3e201a');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.ellipse(0, 14, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Perut tambalan krem + mahkota bordir emas (persis ref_3.png!)
  ctx.fillStyle = '#f5dec2';
  ctx.beginPath();
  ctx.ellipse(0, 18, 28, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-12, 26);
  ctx.lineTo(-14, 10);
  ctx.lineTo(-5, 18);
  ctx.lineTo(0, 8);
  ctx.lineTo(5, 18);
  ctx.lineTo(14, 10);
  ctx.lineTo(12, 26);
  ctx.closePath();
  ctx.stroke();

  // Syal merah + Kancing X Kuning Ikonik di Leher!
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-36, -38, 72, 20, 10);
  ctx.fill();
  ctx.stroke();
  drawGlowingButtonEye(ctx, 0, -28, 10, 'idle', GOLD, st.time);

  // Tangan Besar King Monki (dengan telapak berstempel target & mahkota seperti ref_3.png!)
  const armRaise = mode === 'attack' ? -44 : Math.sin(st.time * 3) * 8;
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * 58, -8 + armRaise);
    ctx.rotate(sign * (mode === 'attack' ? -0.45 : 0.2));
    ctx.fillStyle = '#8b543c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5dec2';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = sign < 0 ? SKY : CRIMSON;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ---- KEPALA KING MONKI BERJAMBUL API WARNA-WARNI & MATA KANCING X MENYALA! ----
  ctx.save();
  ctx.translate(0, -78);

  // Kuping bundar besar bergaris warna-warni!
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = '#8b543c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(sign * 46, -4, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sign < 0 ? GOLD : '#ff85a2';
    ctx.beginPath();
    ctx.arc(sign * 46, -4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Jambul api plushie warna-warni di puncak kepala (persis ref_3.png!)
  const crestCols = [SKY, CRIMSON, '#ff9f1c', GOLD];
  crestCols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18 + i * 10, -36);
    ctx.quadraticCurveTo(-24 + i * 16, -86, 4 + i * 12, -56);
    ctx.lineTo(10 + i * 6, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Kepala bulat boneka jahit + garis jahitan vertikal di tengah dahi!
  const kHeadG = ctx.createRadialGradient(-10, -14, 8, 0, 0, 50);
  kHeadG.addColorStop(0, '#c2835c');
  kHeadG.addColorStop(0.7, '#875038');
  kHeadG.addColorStop(1, '#42221c');
  ctx.fillStyle = kHeadG;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Topeng wajah krem + jahitan
  ctx.fillStyle = '#fae5cc';
  ctx.beginPath();
  ctx.ellipse(0, 10, 38, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6c3e2c';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, 14);
  ctx.stroke();
  ctx.setLineDash([]);

  // MATA KANCING X MENYALA IKONIK KING MONKI!
  drawGlowingButtonEye(ctx, -18, -2, 13.5, mode, GOLD, st.time);
  drawGlowingButtonEye(ctx, 18, -2, 13.5, mode, GOLD, st.time);

  // Senyum jahit jahil / raungan buas saat attack!
  if (mode === 'attack') {
    ctx.fillStyle = '#330816';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 22, 19, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const fx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(fx - 4, 12);
      ctx.lineTo(fx, 20);
      ctx.lineTo(fx + 4, 12);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 14, 14, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  charms.filter((c) => c.oz > 0).forEach(drawCharm);
  if (mode === 'hurt' || mode === 'death') drawDizzyStars(ctx, 0, -242, st.time);
}

// ============================================================================
// DISPATCHER MUSUH NIGHTMARY TOYBOX
// ============================================================================

export function drawNightmaryEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyData,
  x: number,
  y: number,
  scale: number,
  st: NightmaryEntityState,
): void {
  const k = animKinematics(st.anim, st.animT, -1);
  const breathe = Math.sin(st.time * 2.5 + 1.0);
  // Musuh dibuat sedikit lebih raksasa & mengintimidasi (1.14x) dari Bayi Calx!
  const bossBoost = enemy.is_boss ? 1.18 : 1.08;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * bossBoost, scale * bossBoost);

  drawFloorShadow(ctx, enemy.is_boss ? 82 : 70, 18, 0.56);

  ctx.save();
  ctx.translate(k.dx, k.dy);
  ctx.rotate(k.rot);
  ctx.scale(k.sx * (1 + breathe * 0.015), k.sy * (1 - breathe * 0.016));

  if (enemy.is_boss || enemy.enemy_type === 'Optimization Boss') {
    drawKingMonkiBoss(ctx, st);
  } else if (enemy.enemy_type === 'Wave Shield') {
    drawMusicBoxHarlequin(ctx, st);
  } else if (enemy.enemy_type === 'ODE Growth') {
    drawWickerBasketBunny(ctx, st);
  } else if (enemy.is_elite) {
    drawCymbalChimp(ctx, st);
  } else {
    drawRetroTinBot(ctx, st);
  }

  // Rim-light lembut ruangan & kilat hantaman
  if (st.hitFlash > 0.02) {
    ctx.fillStyle = `rgba(255, 240, 210, ${(st.hitFlash * 0.58).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -110, 98, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}
