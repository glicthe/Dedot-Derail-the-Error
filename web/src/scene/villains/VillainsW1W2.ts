/**
 * Full-Size 2.5D Combat Villains — Wilayah 1 & Wilayah 2
 * "Dedot: Derail the Error"
 *
 * 5 Boss Combat 2.5D Prosedural Canvas2D Wilayah 1 & 2:
 *  1. drawEvilWoodTrainBoss  — Choo-Choo Grim     (`quad_sentinel`,      W1 Padang Rumput Zamrud)
 *  2. drawNutcrackerBoss     — Kapten Nutcracker  (`exp_root`,           W1 Kebun Semanggi)
 *  3. drawPaperPlaneBoss     — Aero-Lipat IX      (`cubic_anomaly`,      W2 Bukit Kincir Zaitun)
 *  4. drawWindupRobotBoss    — Kunci-Bot 99       (`harmonic_resonator`, W2 Sabana Jam Matahari)
 *  5. drawBoogieCactusBoss   — Kaktus Boogie      (`trig_root`,          W2 Gurun Ngarai Merah)
 *
 * Style & Performance Contract:
 *  - Crisp `#1b1429` (`OUTLINE`) ink outlines (2.4–3.2px)
 *  - Rich volumetric linear/radial gradients + `st.rimColor` rim-lights
 *  - ZERO `shadowBlur`, ZERO `ctx.filter` -> rock-solid 60 FPS!
 *  - Coordinate origin `(0, 0)` = ground feet contact point; height `y = [-235..0]`, width `x = [-95..+95]`.
 */

import type { NightmaryEntityState } from '../NightmaryEntities.ts';
import {
  CRIMSON,
  GOLD,
  INK,
  OUTLINE,
  SKY,
  drawDizzyStars,
  drawGlowingButtonEye,
  drawStar,
  fillCircle,
  type VillainMode,
} from './VillainCommon.ts';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getVillainMode(anim: NightmaryEntityState['anim']): VillainMode {
  if (anim === 'attack' || anim === 'cast') return 'attack';
  if (anim === 'hurt') return 'hurt';
  if (anim === 'death') return 'death';
  return 'idle';
}

function drawRivet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 2.4,
  fill = '#f3cb6c',
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, Math.max(0.6, r * 0.32), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
}

function drawBrassGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
  rot: number,
  fillA: string,
  fillB: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(-outerR * 0.28, -outerR * 0.28, innerR * 0.2, 0, 0, outerR);
  g.addColorStop(0, fillA);
  g.addColorStop(1, fillB);

  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.26) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.76) / teeth) * Math.PI * 2;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) ctx.moveTo(p0x, p0y);
    else ctx.lineTo(p0x, p0y);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner hub cutout
  fillCircle(ctx, 0, 0, Math.max(2.2, innerR * 0.42), '#171c30', OUTLINE, 1.4);
  fillCircle(ctx, 0, 0, Math.max(1.4, innerR * 0.18), fillA);
  ctx.restore();
}

function drawSubtleWaveHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  time: number,
  shieldCount: number,
): void {
  if (shieldCount <= 0) return;
  const cols = [GOLD, SKY, '#ff5c72'];
  const rings = Math.min(3, Math.max(1, Math.round(shieldCount)));
  ctx.save();
  for (let i = 0; i < rings; i++) {
    const rScale = 1 + i * 0.08 + Math.sin(time * 5 + i * 2) * 0.03;
    ctx.strokeStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * rScale, ry * rScale, (i - 1) * 0.16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

// ============================================================================
// 1. CHOO-CHOO GRIM (`quad_sentinel` — Wilayah 1 Padang Rumput Zamrud)
//    Massive toy-craft crimson & walnut-wood evil steam locomotive
// ============================================================================

export function drawEvilWoodTrainBoss(
  ctx: CanvasRenderingContext2D,
  st: NightmaryEntityState,
): void {
  const mode = getVillainMode(st.anim);
  const isAtk = st.anim === 'attack';
  const isCast = st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isActiveAtk = isAtk || isCast;
  const atkPulse = isActiveAtk ? Math.sin(clamp(st.animT, 0, 1) * Math.PI) : 0;
  const err = clamp(st.errorNorm, 0, 1);
  const span = clamp(st.bracketSpanNorm, 0, 1);
  const rim = st.rimColor || GOLD;

  const chugFreq = isActiveAtk ? 16 : 6.4;
  const chug = isDead ? 0 : Math.sin(st.time * chugFreq);
  const chugBounce = isDead ? 0 : Math.abs(chug) * (isActiveAtk ? 4.2 : 2.2);
  const wheelRot = isDead ? 0.55 : -st.time * (isActiveAtk ? 9.5 : 3.4);
  const hurtShake = isHurt ? Math.sin(st.time * 42) * 3.8 : 0;

  ctx.save();
  if (isDead) {
    ctx.translate(6, 6);
    ctx.rotate(0.13);
  } else {
    ctx.translate(hurtShake - atkPulse * 7, 0);
    ctx.rotate(-atkPulse * 0.065 + (isHurt ? 0.09 : 0));
  }

  // Optional harmonic shield aura if wave shield ever active
  if (st.activeWaveShield > 0) {
    drawSubtleWaveHalo(ctx, 0, -106, 94, 72, st.time, st.activeWaveShield);
  }

  // ---- A. RISING VOLUMETRIC STEAM RINGS FROM SMOKESTACK ----
  const puffCount = isDead ? 2 : 5;
  for (let i = 0; i < puffCount; i++) {
    const p = ((st.time * (isActiveAtk ? 1.45 : 0.78) + i / puffCount) % 1);
    const px = -24 + p * 38 + Math.sin(p * 6 + i) * 7;
    const py = -196 - p * (isDead ? 22 : 44);
    const pr = (7 + p * 16) * (isDead ? 0.6 : 1);
    const alpha = Math.sin(p * Math.PI) * (isDead ? 0.42 : 0.85);
    if (alpha <= 0.03) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    const sg = ctx.createRadialGradient(px - pr * 0.25, py - pr * 0.25, pr * 0.15, px, py, pr);
    if (isActiveAtk) {
      sg.addColorStop(0, '#fff4b8');
      sg.addColorStop(0.55, '#ff8d47');
      sg.addColorStop(1, '#c9323f');
    } else if (isHurt || isDead) {
      sg.addColorStop(0, '#d5ccd8');
      sg.addColorStop(1, '#6f647d');
    } else {
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.65, '#f0e7dc');
      sg.addColorStop(1, '#c9bfb8');
    }
    ctx.fillStyle = sg;
    ctx.strokeStyle = isActiveAtk ? '#661a24' : OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner steam ring donut swirl
    ctx.strokeStyle = isActiveAtk ? 'rgba(255, 240, 170, 0.72)' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, pr * 0.48), 0.3, Math.PI * 1.45);
    ctx.stroke();

    if (isActiveAtk) {
      fillCircle(ctx, px + Math.cos(i * 2.1 + st.time * 9) * pr * 0.75, py - pr * 0.5, 2.5, GOLD);
    }
    ctx.restore();
  }

  // ---- B. ARTICULATED BRASS-WOOD PINCER ARMS CARRYING [a] & [b] BRACKET LANTERNS ----
  const bracketSpread = 62 + span * 28;
  const drawBracketArm = (sign: -1 | 1, label: string, lanternGlow: string) => {
    const shX = sign < 0 ? -42 : 48;
    const shY = -104 - chugBounce;
    const elX = sign * (bracketSpread * 0.74);
    const elY = -124 - chugBounce + Math.sin(st.time * 3.2 + sign) * 4 - atkPulse * 12;
    const tipX = sign * bracketSpread - atkPulse * (sign < 0 ? 12 : 4);
    const tipY = -88 - chugBounce + Math.cos(st.time * 3.0 + sign) * 5 - atkPulse * 18;

    ctx.save();
    // Upper wooden strut
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 11.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#9e6234';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.stroke();

    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(elX, elY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Brass elbow gear joint
    drawBrassGear(ctx, elX, elY, 8.5, 6.2, 7, wheelRot * sign, '#ffe082', '#9e6820');

    // Brass pincer clamp gripping the lantern ring
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#e8b954';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hanging glowing railway bracket lantern
    const swing = Math.sin(st.time * 4.4 + sign * 1.4) * (isActiveAtk ? 0.28 : 0.11) + (isHurt ? 0.35 : 0);
    ctx.translate(tipX, tipY + 6);
    ctx.rotate(swing);

    // Volumetric glow halo (ZERO shadowBlur!)
    const haloR = 26 + (isActiveAtk ? 8 : 0);
    const lg = ctx.createRadialGradient(0, 16, 2, 0, 16, haloR);
    lg.addColorStop(0, lanternGlow);
    lg.addColorStop(0.55, lanternGlow + '44');
    lg.addColorStop(1, 'rgba(255,220,120,0)');
    fillCircle(ctx, 0, 16, haloR, lg);

    // Brass cap & base
    ctx.fillStyle = '#d99e38';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(10, 4);
    ctx.lineTo(6, -2);
    ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lantern glowing glass chamber
    const glassG = ctx.createLinearGradient(-11, 4, 11, 28);
    glassG.addColorStop(0, '#fffbe0');
    glassG.addColorStop(0.5, lanternGlow);
    glassG.addColorStop(1, '#5c2824');
    ctx.fillStyle = glassG;
    ctx.beginPath();
    ctx.roundRect(-12, 4, 24, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Lantern brass base cap
    ctx.fillStyle = '#9c6222';
    ctx.beginPath();
    ctx.roundRect(-13, 27, 26, 5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Crisp [a] / [b] label inside lantern
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 12px "DynaPuff", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 17);
    ctx.restore();
  };

  drawBracketArm(1, '[b]', '#ff9b54');

  // ---- C. REAR CAB & SMOKESTACK (Chugging body assembly) ----
  ctx.save();
  ctx.translate(0, -chugBounce);

  // Flared iron-and-brass smokestack (x = -22, y = -196..-142)
  ctx.save();
  ctx.translate(-22, -148);
  const stackG = ctx.createLinearGradient(-16, -46, 16, 0);
  stackG.addColorStop(0, '#5a5368');
  stackG.addColorStop(0.42, '#2d283b');
  stackG.addColorStop(1, '#151221');
  ctx.fillStyle = stackG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(-15, -36);
  ctx.lineTo(-20, -44);
  ctx.lineTo(20, -44);
  ctx.lineTo(15, -36);
  ctx.lineTo(10, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass flare rim & collar band
  const brassG = ctx.createLinearGradient(-20, -46, 20, -34);
  brassG.addColorStop(0, '#fff0a6');
  brassG.addColorStop(0.5, '#e2a83c');
  brassG.addColorStop(1, '#8c5318');
  ctx.fillStyle = brassG;
  ctx.beginPath();
  ctx.roundRect(-21, -47, 42, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-13, -18, 26, 7, 2.5);
  ctx.fill();
  ctx.stroke();

  // Hinged sputtering chimney lid!
  const lidAngle = isDead
    ? 0.92
    : isHurt
      ? 0.62 + Math.sin(st.time * 32) * 0.25
      : isActiveAtk
        ? -0.78 - Math.abs(chug) * 0.28
        : -0.18 - Math.abs(chug) * 0.24;
  ctx.save();
  ctx.translate(18, -46);
  ctx.rotate(lidAngle);
  ctx.fillStyle = brassG;
  ctx.beginPath();
  ctx.roundRect(-36, -5, 36, 5.5, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Brass steam dome & whistle bell behind smokestack
  const domeG = ctx.createRadialGradient(12, -162, 2, 16, -154, 18);
  domeG.addColorStop(0, '#fff2b0');
  domeG.addColorStop(0.55, '#e0a236');
  domeG.addColorStop(1, '#7d4816');
  ctx.fillStyle = domeG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(16, -148, 15, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, 16, -164, 3.6, GOLD, OUTLINE, 1.8);

  // Rear Wooden Engineer Cab (x = 8..68, y = -182..-46)
  const cabG = ctx.createLinearGradient(8, -172, 68, -46);
  cabG.addColorStop(0, '#d94854');
  cabG.addColorStop(0.52, '#a32234');
  cabG.addColorStop(1, '#571322');
  ctx.fillStyle = cabG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, -174, 56, 128, 8);
  ctx.fill();
  ctx.stroke();

  // Vertical wood plank seams on cab
  ctx.strokeStyle = 'rgba(38, 10, 18, 0.45)';
  ctx.lineWidth = 1.6;
  for (const px of [24, 38, 52]) {
    ctx.beginPath();
    ctx.moveTo(px, -172);
    ctx.lineTo(px, -48);
    ctx.stroke();
  }

  // Arched overhanging walnut-wood cab roof
  const roofG = ctx.createLinearGradient(4, -190, 74, -170);
  roofG.addColorStop(0, '#b57845');
  roofG.addColorStop(0.5, '#7a4524');
  roofG.addColorStop(1, '#452212');
  ctx.fillStyle = roofG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(4, -172);
  ctx.quadraticCurveTo(38, -196, 74, -172);
  ctx.lineTo(71, -166);
  ctx.quadraticCurveTo(38, -184, 7, -166);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Arched warm-lit cab window
  ctx.fillStyle = isActiveAtk ? '#ff9d3b' : '#ffe39c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(22, -160, 32, 26, [12, 12, 4, 4]);
  ctx.fill();
  ctx.stroke();
  // Window mullions
  ctx.strokeStyle = '#5e321a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(38, -160);
  ctx.lineTo(38, -134);
  ctx.moveTo(22, -147);
  ctx.lineTo(54, -147);
  ctx.stroke();

  // Trembling Brass Error Pressure Dial on Cab Side (responds live to st.errorNorm!)
  const dialX = 42;
  const dialY = -104;
  const dialR = 17;
  fillCircle(ctx, dialX, dialY, dialR + 3, '#d99e38', OUTLINE, 2.4);
  fillCircle(ctx, dialX, dialY, dialR - 1, '#fff6df', '#6b4218', 1.6);
  // Danger zone arc
  ctx.strokeStyle = '#47b87a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, dialR - 5, Math.PI * 0.85, Math.PI * 1.45);
  ctx.stroke();
  ctx.strokeStyle = CRIMSON;
  ctx.beginPath();
  ctx.arc(dialX, dialY, dialR - 5, Math.PI * 1.45, Math.PI * 2.15);
  ctx.stroke();
  // Trembling needle
  const dialJitter = Math.sin(st.time * (22 + err * 24)) * (0.06 + err * 0.22);
  const needleA = Math.PI * 0.9 + err * Math.PI * 1.18 + dialJitter;
  ctx.strokeStyle = '#d11f35';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dialX, dialY);
  ctx.lineTo(dialX + Math.cos(needleA) * (dialR - 4), dialY + Math.sin(needleA) * (dialR - 4));
  ctx.stroke();
  fillCircle(ctx, dialX, dialY, 3, OUTLINE);

  // ---- D. MAIN CYLINDRICAL WOODEN BOILER BODY ----
  const boilerG = ctx.createLinearGradient(-56, -154, 34, -48);
  boilerG.addColorStop(0, '#f25c5c');
  boilerG.addColorStop(0.45, '#bf2638');
  boilerG.addColorStop(0.82, '#7d1728');
  boilerG.addColorStop(1, '#4a0d1b');
  ctx.fillStyle = boilerG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.roundRect(-52, -148, 86, 98, 22);
  ctx.fill();
  ctx.stroke();

  // Horizontal crafted wood-plank grain lines across boiler cylinder
  ctx.strokeStyle = 'rgba(42, 10, 18, 0.42)';
  ctx.lineWidth = 1.6;
  for (const gy of [-130, -112, -94, -76, -60]) {
    ctx.beginPath();
    ctx.moveTo(-48, gy);
    ctx.lineTo(32, gy);
    ctx.stroke();
  }

  // Two vertical riveted brass boiler strap bands
  for (const bx of [-4, 18]) {
    const bandG = ctx.createLinearGradient(bx, -148, bx + 8, -50);
    bandG.addColorStop(0, '#fff0a8');
    bandG.addColorStop(0.5, '#dea33a');
    bandG.addColorStop(1, '#7d4a16');
    ctx.fillStyle = bandG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, -148, 9, 98, 3);
    ctx.fill();
    ctx.stroke();
    drawRivet(ctx, bx + 4.5, -134, 2.2);
    drawRivet(ctx, bx + 4.5, -66, 2.2);
  }

  // Heavy Walnut-Wood Chassis Rail
  const frameG = ctx.createLinearGradient(-64, -56, 70, -34);
  frameG.addColorStop(0, '#9e6234');
  frameG.addColorStop(0.55, '#6b3d1e');
  frameG.addColorStop(1, '#3d2010');
  ctx.fillStyle = frameG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-60, -54, 130, 20, 6);
  ctx.fill();
  ctx.stroke();
  for (const rx of [-48, -18, 12, 42, 60]) {
    drawRivet(ctx, rx, -44, 2.4);
  }

  // ---- E. ICONIC EVIL FACE ON THE ROUND WOODEN BOILER DOOR ----
  const faceX = -18;
  const faceY = -100;
  const faceR = 45;

  // Heavy brass boiler door rim + rivets
  const doorRimG = ctx.createLinearGradient(faceX - faceR, faceY - faceR, faceX + faceR, faceY + faceR);
  doorRimG.addColorStop(0, '#ffe894');
  doorRimG.addColorStop(0.5, '#cf8f2c');
  doorRimG.addColorStop(1, '#6e3d12');
  fillCircle(ctx, faceX, faceY, faceR + 5.5, doorRimG, OUTLINE, 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    drawRivet(ctx, faceX + Math.cos(a) * (faceR + 2.5), faceY + Math.sin(a) * (faceR + 2.5), 2);
  }

  // Sculpted cream-oak round wooden face disc
  const oakG = ctx.createRadialGradient(faceX - 14, faceY - 14, 6, faceX, faceY, faceR);
  oakG.addColorStop(0, '#fff0d4');
  oakG.addColorStop(0.62, '#e2b17c');
  oakG.addColorStop(1, '#9c6438');
  fillCircle(ctx, faceX, faceY, faceR, oakG, OUTLINE, 2.8);

  // Subtle carved concentric wood grain arcs on face
  ctx.strokeStyle = 'rgba(110, 62, 28, 0.24)';
  ctx.lineWidth = 1.5;
  for (const gr of [34, 24]) {
    ctx.beginPath();
    ctx.arc(faceX, faceY, gr, -0.7, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(faceX, faceY, gr, 2.2, 3.6);
    ctx.stroke();
  }

  // Glowing Amber-Gold Headlamp Button Eyes inside brass bezels!
  for (const ex of [faceX - 17, faceX + 16]) {
    fillCircle(ctx, ex, faceY - 9, 13.5, '#b87a24', OUTLINE, 2.2);
    drawGlowingButtonEye(ctx, ex, faceY - 9, 10.5, mode, '#ffb838', st.time);
  }

  // Thick Angled Angry Red Wooden Eyebrows!
  const browTilt = isHurt ? -0.25 : isDead ? -0.1 : isActiveAtk ? 0.45 : 0.32;
  const browLift = isHurt ? -5 : 0;
  for (const [sign, bx] of [
    [-1, faceX - 17],
    [1, faceX + 16],
  ] as const) {
    ctx.save();
    ctx.translate(bx, faceY - 24 + browLift);
    ctx.rotate(-sign * browTilt);
    const brG = ctx.createLinearGradient(-14, -5, 14, 5);
    brG.addColorStop(0, '#ff5c66');
    brG.addColorStop(1, '#9e1928');
    ctx.fillStyle = brG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-15, -5.5, 30, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Turned Wooden Nose Peg (projecting 3D dowel!)
  ctx.fillStyle = 'rgba(42, 18, 12, 0.3)';
  ctx.beginPath();
  ctx.ellipse(faceX - 2, faceY + 7, 7, 5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  const noseG = ctx.createRadialGradient(faceX - 4, faceY - 1, 1.5, faceX - 1, faceY + 2, 9);
  noseG.addColorStop(0, '#ffe3be');
  noseG.addColorStop(0.6, '#c9864d');
  noseG.addColorStop(1, '#75411c');
  fillCircle(ctx, faceX - 1, faceY + 2, 7.2, noseG, OUTLINE, 2.4);

  // Wide Hinged Wooden Jaw Grin with Jagged Painted Teeth!
  const jawOpen = isActiveAtk
    ? 13 + Math.abs(Math.sin(st.animT * Math.PI * 3.5)) * 9
    : isHurt
      ? 11 + Math.sin(st.time * 34) * 3.8
      : isDead
        ? 8.5
        : 2.5 + Math.abs(chug) * 2.2;

  const mouthY = faceY + 14;
  // Dark furnace cavity behind teeth (glows ember-orange on attack!)
  const cavG = ctx.createRadialGradient(faceX, mouthY + jawOpen * 0.5, 2, faceX, mouthY + jawOpen * 0.5, 28);
  if (isActiveAtk) {
    cavG.addColorStop(0, '#fff09c');
    cavG.addColorStop(0.5, '#ff6a2b');
    cavG.addColorStop(1, '#4a0b16');
  } else {
    cavG.addColorStop(0, '#3e121e');
    cavG.addColorStop(1, '#1a0a14');
  }
  ctx.fillStyle = cavG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(faceX - 27, mouthY - 2, 54, 15 + jawOpen, 7);
  ctx.fill();
  ctx.stroke();

  // Upper row of jagged painted wooden teeth
  ctx.fillStyle = '#fff9eb';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(faceX - 24, mouthY - 1);
  for (let i = 0; i < 6; i++) {
    const tx = faceX - 24 + i * 8;
    ctx.lineTo(tx + 4, mouthY + 8.5);
    ctx.lineTo(tx + 8, mouthY - 1);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hinged lower wooden jaw piece + lower jagged teeth!
  ctx.save();
  ctx.translate(0, jawOpen);
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.moveTo(faceX - 22, mouthY + 11);
  for (let i = 0; i < 5; i++) {
    const tx = faceX - 22 + i * 8.8;
    ctx.lineTo(tx + 4.4, mouthY + 3.2);
    ctx.lineTo(tx + 8.8, mouthY + 11);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved walnut-and-oak hinged jaw chin block
  const chinG = ctx.createLinearGradient(faceX - 28, mouthY + 10, faceX + 28, mouthY + 24);
  chinG.addColorStop(0, '#e8ba84');
  chinG.addColorStop(1, '#9e6234');
  ctx.fillStyle = chinG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(faceX - 28, mouthY + 9.5, 56, 12, [2, 2, 9, 9]);
  ctx.fill();
  ctx.stroke();
  // Side brass jaw hinge rivets
  drawRivet(ctx, faceX - 23, mouthY + 14, 2.2);
  drawRivet(ctx, faceX + 23, mouthY + 14, 2.2);
  ctx.restore();

  // Steam hiss jets bursting from mouth corners during attack!
  if (isActiveAtk) {
    for (const s of [-1, 1] as const) {
      ctx.save();
      ctx.globalAlpha = 0.72 * atkPulse;
      fillCircle(ctx, faceX + s * (32 + atkPulse * 12), mouthY + 8, 6 + atkPulse * 5, '#ffe7a8', OUTLINE, 1.5);
      ctx.restore();
    }
  }

  // Rim-light highlight along upper-left boiler & cab roof
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(faceX, faceY, faceR + 4, Math.PI * 1.05, Math.PI * 1.62);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -176);
  ctx.quadraticCurveTo(38, -193, 66, -176);
  ctx.stroke();

  ctx.restore(); // end chugBounce body

  // ---- F. TOOTHED BRASS COWCATCHER BUMPER & SPOKED WOODEN WHEELS WITH CRANK-ROD ----
  // Toothed Brass Cowcatcher Bumper at base front (x = -76..-22, y = -38..0)
  ctx.save();
  const cowG = ctx.createLinearGradient(-76, -34, -22, 0);
  cowG.addColorStop(0, '#ffea94');
  cowG.addColorStop(0.52, '#d99832');
  cowG.addColorStop(1, '#7a4514');
  ctx.fillStyle = cowG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-54, -38);
  ctx.lineTo(-22, -38);
  ctx.lineTo(-22, -3);
  ctx.lineTo(-76, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Slatted brass guard bars & sharp front cowcatcher teeth!
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-52 + t * 26, -36);
    ctx.lineTo(-70 + t * 44, -4);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe999';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const tx = -74 + i * 11;
    ctx.beginPath();
    ctx.moveTo(tx, -3);
    ctx.lineTo(tx - 5, -13);
    ctx.lineTo(tx + 7, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Spoked Wooden Drive Wheels
  const drawSpokedWheel = (wx: number, wy: number, r: number, spokes: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    // Outer brass tire rim
    const tireG = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.2, 0, 0, r);
    tireG.addColorStop(0, '#ffe394');
    tireG.addColorStop(0.75, '#c98828');
    tireG.addColorStop(1, '#6e3d12');
    fillCircle(ctx, 0, 0, r, tireG, OUTLINE, 2.8);

    // Dark recessed wheel well + turned walnut wood inner rim
    fillCircle(ctx, 0, 0, r - 4.5, '#2a161b', OUTLINE, 2);

    ctx.save();
    ctx.rotate(wheelRot);
    // Wooden spokes
    ctx.strokeStyle = '#d49557';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
      ctx.stroke();
    }
    // Inner wooden ring
    ctx.strokeStyle = '#9c5a2c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Crimson hubcap + brass axle bolt
    fillCircle(ctx, 0, 0, r * 0.34, CRIMSON, OUTLINE, 2.2);
    drawRivet(ctx, 0, 0, 3);
    ctx.restore();
  };

  drawSpokedWheel(-18, -24, 23, 8);
  drawSpokedWheel(30, -25, 24, 8);
  drawSpokedWheel(64, -16, 15, 6);

  // Animated Brass Crank-Rod connecting the two main spoked wheels!
  const pinOff = 12;
  const p1x = -18 + Math.cos(wheelRot) * pinOff;
  const p1y = -24 + Math.sin(wheelRot) * pinOff;
  const p2x = 30 + Math.cos(wheelRot) * pinOff;
  const p2y = -25 + Math.sin(wheelRot) * pinOff;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1x, p1y);
  ctx.lineTo(p2x, p2y);
  ctx.stroke();
  ctx.strokeStyle = '#f5ca64';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(p1x, p1y);
  ctx.lineTo(p2x, p2y);
  ctx.stroke();
  drawRivet(ctx, p1x, p1y, 3.2, '#fff0b3');
  drawRivet(ctx, p2x, p2y, 3.2, '#fff0b3');

  // Foreground Left [a] Bracket Lantern Arm
  drawBracketArm(-1, '[a]', '#6ee8ff');

  // Subtle glowing [a, b] numerical bracket arc connecting the two lanterns!
  if (span > 0.04 || isActiveAtk) {
    ctx.save();
    ctx.strokeStyle = isActiveAtk ? '#ff9955' : 'rgba(130, 232, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(-bracketSpread + 4, -62 - chugBounce);
    ctx.quadraticCurveTo(0, -34 - span * 16 - chugBounce, bracketSpread - 4, -62 - chugBounce);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Dizzy stars when hurt or dead
  if (isHurt || isDead) {
    drawDizzyStars(ctx, -14, -220, st.time, isDead ? 1.15 : 0.95);
  }

  ctx.restore();
}

// ============================================================================
// 2. KAPTEN NUTCRACKER (`exp_root` — Wilayah 1 Kebun Semanggi)
//    Commanding tall lacquered wooden Nutcracker Soldier with chomping jaw
// ============================================================================

export function drawNutcrackerBoss(
  ctx: CanvasRenderingContext2D,
  st: NightmaryEntityState,
): void {
  const mode = getVillainMode(st.anim);
  const isAtk = st.anim === 'attack';
  const isCast = st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isActiveAtk = isAtk || isCast;
  const atkPulse = isActiveAtk ? Math.sin(clamp(st.animT, 0, 1) * Math.PI) : 0;
  const err = clamp(st.errorNorm, 0, 1);
  const rim = st.rimColor || GOLD;

  // Iconic Rhythmic CHOMPING Jaw!
  const chomp = isActiveAtk
    ? Math.abs(Math.sin(st.animT * Math.PI * 5))
    : isHurt
      ? 0.62 + Math.abs(Math.sin(st.time * 28)) * 0.35
      : isDead
        ? 0.85
        : Math.abs(Math.sin(st.time * 2.5)) * 0.25;

  const marchBob = isDead ? 0 : Math.sin(st.time * 3.1) * 1.8;
  const bodyLean = isDead ? 0.24 : isHurt ? 0.12 : -atkPulse * 0.11;

  ctx.save();

  if (st.activeWaveShield > 0) {
    drawSubtleWaveHalo(ctx, 0, -118, 84, 96, st.time, st.activeWaveShield);
  }

  // ---- A. CARVED CIRCULAR TOY-SOLDIER WOOD BASE (y = -18..0) ----
  const baseG = ctx.createLinearGradient(-52, -16, 52, 0);
  baseG.addColorStop(0, '#c27b43');
  baseG.addColorStop(0.5, '#8c4e24');
  baseG.addColorStop(1, '#4c2410');
  ctx.fillStyle = baseG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -5, 50, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const topBaseG = ctx.createLinearGradient(-46, -18, 46, -6);
  topBaseG.addColorStop(0, '#e8a86b');
  topBaseG.addColorStop(0.55, '#b06d38');
  topBaseG.addColorStop(1, '#6b3a1a');
  ctx.fillStyle = topBaseG;
  ctx.beginPath();
  ctx.ellipse(0, -11, 44, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass pedestal rim accent
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -6, 47, 9.2, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Upper toy soldier pivots above pedestal
  ctx.save();
  ctx.translate(isDead ? 8 : 0, -10);
  ctx.rotate(bodyLean);

  // ---- B. WOODEN WALNUT-CRACKING LEVER HANDLE BEHIND HIS BACK ----
  ctx.save();
  ctx.translate(22, -88 + marchBob);
  // Lever lifts up in mechanical sync with chomping jaw!
  ctx.rotate(-0.42 - chomp * 0.52);
  const leverG = ctx.createLinearGradient(0, -42, 18, 12);
  leverG.addColorStop(0, '#d99a5e');
  leverG.addColorStop(0.6, '#9c5a2c');
  leverG.addColorStop(1, '#542a12');
  ctx.fillStyle = leverG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-4, -44, 13, 50, 6);
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, 2.5, -48, 8.2, leverG, OUTLINE, 2.6);
  ctx.fillStyle = 'rgba(255,244,220,0.45)';
  ctx.beginPath();
  ctx.arc(0, -50.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ---- C. WHITE WOODEN CALVES & POLISHED BLACK-LACQUER MARCHING BOOTS ----
  for (const sx of [-18, 18]) {
    // White painted wooden calf
    const calfG = ctx.createLinearGradient(sx - 10, -60, sx + 10, -32);
    calfG.addColorStop(0, '#ffffff');
    calfG.addColorStop(0.65, '#ece4d8');
    calfG.addColorStop(1, '#b8ab9e');
    ctx.fillStyle = calfG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(sx - 9.5, -60, 19, 28, 4);
    ctx.fill();
    ctx.stroke();

    // Polished black-lacquer boot shaft & toe
    const bootG = ctx.createLinearGradient(sx - 14, -38, sx + 14, 0);
    bootG.addColorStop(0, '#443b5c');
    bootG.addColorStop(0.35, '#1d172c');
    bootG.addColorStop(1, '#0c0814');
    ctx.fillStyle = bootG;
    ctx.beginPath();
    ctx.moveTo(sx - 11, -37);
    ctx.lineTo(sx + 11, -37);
    ctx.lineTo(sx + 11, -9);
    ctx.quadraticCurveTo(sx + 15, -2, sx + 12, 0);
    ctx.lineTo(sx - 16, 0);
    ctx.quadraticCurveTo(sx - 19, -8, sx - 11, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold boot cuff trim
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(sx - 12, -40, 24, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();

    // Lacquer specular shine streak!
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 5, -31);
    ctx.lineTo(sx - 5, -13);
    ctx.moveTo(sx - 11, -5.5);
    ctx.lineTo(sx - 4, -5.5);
    ctx.stroke();
  }

  // ---- D. ROYAL CRIMSON WOODEN TUNIC, FROG-CLASPS, BELT & EPAULETTES ----
  ctx.save();
  ctx.translate(0, marchBob);

  // Coat tails flaring below waist
  const tailG = ctx.createLinearGradient(-36, -62, 36, -42);
  tailG.addColorStop(0, '#e33b4a');
  tailG.addColorStop(1, '#7a1222');
  ctx.fillStyle = tailG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-30, -62);
  ctx.lineTo(-37, -44);
  ctx.lineTo(-4, -48);
  ctx.lineTo(0, -57);
  ctx.lineTo(4, -48);
  ctx.lineTo(37, -44);
  ctx.lineTo(30, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted Royal Crimson Wooden Tunic Torso
  const tunicG = ctx.createLinearGradient(-38, -118, 38, -56);
  tunicG.addColorStop(0, '#f55860');
  tunicG.addColorStop(0.5, '#c72235');
  tunicG.addColorStop(1, '#6b0f1f');
  ctx.fillStyle = tunicG;
  ctx.beginPath();
  ctx.moveTo(-37, -116);
  ctx.lineTo(37, -116);
  ctx.lineTo(31, -56);
  ctx.lineTo(-31, -56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // High painted wooden neck collar connecting tunic smoothly to head
  ctx.fillStyle = '#a81c2e';
  ctx.beginPath();
  ctx.roundRect(-16, -126, 32, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-15, -121, 30, 3.2);

  // Central gold collar & vertical royal trim
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(-5, -116, 10, 56);
  ctx.strokeStyle = '#d49a34';
  ctx.lineWidth = 2;
  ctx.strokeRect(-5, -116, 10, 56);

  // 4 Braided Gold Frog-Clasps across chest!
  for (let i = 0; i < 4; i++) {
    const fy = -106 + i * 10.5;
    const hw = 25 - i * 1.4;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-hw, fy);
    ctx.lineTo(hw, fy);
    ctx.stroke();

    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    drawRivet(ctx, -hw, fy, 2.8, '#ffe68c');
    drawRivet(ctx, hw, fy, 2.8, '#ffe68c');
  }

  // Glossy Brass Waist Belt + Glowing Golden Star Buckle!
  ctx.fillStyle = '#23172d';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-34, -68, 68, 13, 3);
  ctx.fill();
  ctx.stroke();

  // Golden star buckle glow (intensifies with st.errorNorm)
  const buckleGlowR = 16 + err * 9 + Math.sin(st.time * 6) * 2;
  const bg = ctx.createRadialGradient(0, -61.5, 2, 0, -61.5, buckleGlowR);
  bg.addColorStop(0, 'rgba(255, 240, 150, 0.9)');
  bg.addColorStop(1, 'rgba(255, 200, 70, 0)');
  fillCircle(ctx, 0, -61.5, buckleGlowR, bg);

  ctx.fillStyle = '#f2be48';
  ctx.beginPath();
  ctx.roundRect(-12, -70, 24, 17, 4);
  ctx.fill();
  ctx.stroke();
  drawStar(ctx, 0, -61.5, 7.5, 3.4, 5, st.time * 0.6);
  ctx.fillStyle = '#fff5b8';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Left Articulated Wooden Arm (resting boldly on hip / casting!)
  ctx.save();
  ctx.translate(-38, -108);
  const leftSwing = isCast ? -0.65 * atkPulse : Math.sin(st.time * 2.5) * 0.05;
  ctx.rotate(leftSwing);
  ctx.fillStyle = tunicG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-14, 0, 17, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(-15, 32, 19, 7, 3);
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, -5.5, 44, 9, '#fff7eb', OUTLINE, 2.4);
  ctx.restore();

  // ---- E. RIGHT ARM + GLEAMING ORNATE BRASS CALIPER-HALBERD ----
  const halberdSwing = isActiveAtk
    ? -1.22 * atkPulse + Math.sin(st.animT * Math.PI * 2) * 0.14
    : isDead
      ? 0.55
      : isHurt
        ? 0.28
        : Math.sin(st.time * 2.6) * 0.07;

  ctx.save();
  ctx.translate(38, -108);
  ctx.rotate(halberdSwing);

  // Crimson arm & cuff
  ctx.fillStyle = tunicG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-3, 0, 17, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(-4, 32, 19, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Ornate Brass Caliper-Halberd gripped at (10, 42)
  ctx.save();
  ctx.translate(14, 42);
  ctx.rotate(-0.18);

  // Attack swing golden exponential smear arc!
  if (isActiveAtk && atkPulse > 0.15) {
    ctx.save();
    ctx.globalAlpha = atkPulse * 0.55;
    const arcG = ctx.createRadialGradient(-20, -110, 12, -20, -110, 86);
    arcG.addColorStop(0, 'rgba(255, 245, 175, 0)');
    arcG.addColorStop(0.7, 'rgba(255, 210, 88, 0.72)');
    arcG.addColorStop(1, 'rgba(255, 120, 68, 0)');
    ctx.fillStyle = arcG;
    ctx.beginPath();
    ctx.arc(-10, -110, 84, -Math.PI * 0.95, -Math.PI * 0.15);
    ctx.lineTo(-10, -110);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Fluted Walnut & Brass Pole Shaft
  const shaftG = ctx.createLinearGradient(-4, -142, 4, 52);
  shaftG.addColorStop(0, '#ffe394');
  shaftG.addColorStop(0.25, '#9e5d2c');
  shaftG.addColorStop(0.85, '#663616');
  shaftG.addColorStop(1, '#d99e36');
  ctx.fillStyle = shaftG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-4, -138, 8, 192, 4);
  ctx.fill();
  ctx.stroke();

  // Crimson silk tassel beneath halberd head
  const tasselSway = Math.sin(st.time * 5.2) * 5;
  ctx.fillStyle = CRIMSON;
  ctx.beginPath();
  ctx.moveTo(-4, -92);
  ctx.quadraticCurveTo(-16 + tasselSway, -76, -12 + tasselSway, -64);
  ctx.lineTo(-2 + tasselSway * 0.6, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved Brass Caliper-Axe Blade with Exponential Growth Tick Marks!
  const bladeG = ctx.createLinearGradient(-44, -142, 26, -86);
  bladeG.addColorStop(0, '#fff7c4');
  bladeG.addColorStop(0.42, '#f0b842');
  bladeG.addColorStop(0.82, '#b06d1c');
  bladeG.addColorStop(1, '#663a0e');
  ctx.fillStyle = bladeG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;

  // Left crescent exponential caliper blade
  ctx.beginPath();
  ctx.moveTo(-4, -128);
  ctx.bezierCurveTo(-36, -138, -46, -104, -34, -84);
  ctx.quadraticCurveTo(-22, -98, -4, -96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Exponentially spaced measurement ticks along caliper blade!
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.7;
  const expTicks = [0.08, 0.2, 0.42, 0.78];
  for (const et of expTicks) {
    const ty = -92 - et * 36;
    const tx = -36 + Math.abs(et - 0.5) * 6;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + 9, ty + 1.5);
    ctx.stroke();
  }

  // Right opposing caliper beak hook
  ctx.fillStyle = bladeG;
  ctx.beginPath();
  ctx.moveTo(4, -122);
  ctx.quadraticCurveTo(28, -120, 26, -102);
  ctx.quadraticCurveTo(16, -110, 4, -106);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top spire diamond blade
  ctx.beginPath();
  ctx.moveTo(0, -162);
  ctx.lineTo(9, -134);
  ctx.lineTo(0, -124);
  ctx.lineTo(-9, -134);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Caliper pivot jewel
  fillCircle(ctx, 0, -112, 6, SKY, OUTLINE, 2);

  // White-gloved wooden hand gripping pole
  fillCircle(ctx, 0, 0, 9.5, '#fff7eb', OUTLINE, 2.5);
  ctx.restore();
  ctx.restore();

  // Fringed Gold Shoulder Epaulettes (drawn over arm joints!)
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * 39, -116);
    ctx.rotate(sign * 0.14);
    const epG = ctx.createLinearGradient(-14, -8, 14, 12);
    epG.addColorStop(0, '#fff09c');
    epG.addColorStop(0.55, '#e5a835');
    epG.addColorStop(1, '#945a16');
    ctx.fillStyle = epG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hanging gold bullion fringes
    for (let f = -2; f <= 2; f++) {
      const fx = f * 5.2;
      const sway = Math.sin(st.time * 4.5 + f + sign) * 1.6;
      ctx.fillStyle = f % 2 === 0 ? '#ffe17a' : '#d99628';
      ctx.beginPath();
      ctx.roundRect(fx - 2.2 + sway * 0.4, 6, 4.4, 12, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- F. SCULPTED WOODEN NUTCRACKER HEAD & CHOMPING HINGED JAW ----
  const headY = -145;
  ctx.save();
  ctx.translate(0, headY);

  // White curly painted wooden hair tufts behind ears
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = '#f5f0e8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(sign * 31, -8 + c * 9, 8.5 - c * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Turned birch/maple wooden head block (classic Nutcracker cylinder-oval!)
  const headG = ctx.createLinearGradient(-30, -24, 30, 26);
  headG.addColorStop(0, '#fff0da');
  headG.addColorStop(0.52, '#ebbf94');
  headG.addColorStop(1, '#b0784e');
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-29, -25, 58, 52, 14);
  ctx.fill();
  ctx.stroke();

  // Rosy painted lacquered wooden cheeks
  for (const cx of [-19, 19]) {
    fillCircle(ctx, cx, 1, 7.2, 'rgba(235, 72, 88, 0.56)');
    fillCircle(ctx, cx - 2, -1.5, 2.2, 'rgba(255, 255, 255, 0.65)');
  }

  // ---- ARTICULATED RECTANGULAR WOODEN JAW HINGE (CHOMPING!) ----
  const jawDrop = chomp * 14;
  // Recessed dark jaw channel
  ctx.fillStyle = '#24101f';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-18, 10, 36, 15 + jawDrop, 4);
  ctx.fill();
  ctx.stroke();

  // Upper fixed row of big square ivory wooden teeth
  const toothW = 6.8;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-17 + i * toothW, 10.5, toothW, 7.5);
    ctx.strokeRect(-17 + i * toothW, 10.5, toothW, 7.5);
  }

  // Sliding/hinged lower rectangular wooden jaw & lower square ivory teeth
  ctx.save();
  ctx.translate(0, jawDrop);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-17 + i * toothW, 16.5, toothW, 7);
    ctx.strokeRect(-17 + i * toothW, 16.5, toothW, 7);
  }
  // Wooden chin & white painted goatee beard!
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-19, 23, 38, 12, [2, 2, 7, 7]);
  ctx.fill();
  ctx.stroke();

  // Royal white wooden goatee tuft
  ctx.fillStyle = '#f7f3ec';
  ctx.beginPath();
  ctx.moveTo(-11, 28);
  ctx.lineTo(11, 28);
  ctx.lineTo(6, 42);
  ctx.lineTo(0, 46);
  ctx.lineTo(-6, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Fierce Bushy Upturned Handlebar Mustache!
  const stacheBounce = -chomp * 2.5;
  ctx.save();
  ctx.translate(0, 9 + stacheBounce);
  const stacheG = ctx.createLinearGradient(-36, -6, 36, 8);
  stacheG.addColorStop(0, '#fcf8f0');
  stacheG.addColorStop(0.5, '#d6c8ba');
  stacheG.addColorStop(1, '#fcf8f0');
  ctx.fillStyle = stacheG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  for (const s of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.bezierCurveTo(s * 12, -10, s * 28, -2, s * 35, -9);
    ctx.bezierCurveTo(s * 34, 4, s * 18, 9, 0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Carved triangular wooden nose
  ctx.fillStyle = '#dfa070';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5.5, 4);
  ctx.lineTo(-5.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive Glowing Gold Button Eyes!
  drawGlowingButtonEye(ctx, -13, -10, 9.5, mode, GOLD, st.time);
  drawGlowingButtonEye(ctx, 13, -10, 9.5, mode, GOLD, st.time);

  // Dramatic angled bushy white eyebrows
  const browA = isHurt ? -0.22 : isActiveAtk ? 0.36 : 0.22;
  for (const [sign, bx] of [
    [-1, -13],
    [1, 13],
  ] as const) {
    ctx.save();
    ctx.translate(bx, -21);
    ctx.rotate(-sign * browA);
    ctx.fillStyle = '#fbf7f0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -3.8, 22, 7.2, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- G. TALL ROYAL PLUMED SHAKO HAT (world y = -234..-176) ----
  const hatPop = isHurt ? -6 : 0;
  const hatTilt = isDead ? 0.32 : isHurt ? -0.18 : 0;
  ctx.save();
  ctx.translate(0, -22 + hatPop);
  ctx.rotate(hatTilt);

  // Swaying Crimson Feather Plume on top!
  const plumeWave = Math.sin(st.time * 4.6) * (isActiveAtk ? 8 : 4.5);
  const plumeG = ctx.createLinearGradient(-8, -64, 18, -32);
  plumeG.addColorStop(0, '#ff6975');
  plumeG.addColorStop(0.55, CRIMSON);
  plumeG.addColorStop(1, '#751020');
  ctx.fillStyle = plumeG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-3, -38);
  ctx.bezierCurveTo(-16 + plumeWave * 0.4, -60, 11 + plumeWave, -66, 13 + plumeWave, -49);
  ctx.bezierCurveTo(21 + plumeWave, -54, 19 + plumeWave * 0.8, -40, 5, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Brass plume socket
  fillCircle(ctx, 0, -38, 5, GOLD, OUTLINE, 2);

  // Tall flared Shako drum body
  const shakoG = ctx.createLinearGradient(-32, -40, 32, 0);
  shakoG.addColorStop(0, '#44326e');
  shakoG.addColorStop(0.5, '#251a45');
  shakoG.addColorStop(1, '#120c26');
  ctx.fillStyle = shakoG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-27, 0);
  ctx.lineTo(-32, -37);
  ctx.quadraticCurveTo(0, -44, 32, -37);
  ctx.lineTo(27, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top gold crown band & hanging gold braid chain
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(-31.5, -31);
  ctx.quadraticCurveTo(0, -37.5, 31.5, -31);
  ctx.lineTo(30.5, -25);
  ctx.quadraticCurveTo(0, -31.5, -30.5, -25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#ffdf78';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-27, -19);
  ctx.quadraticCurveTo(-13, -7, 0, -14);
  ctx.quadraticCurveTo(13, -7, 27, -19);
  ctx.stroke();
  drawRivet(ctx, -27, -19, 3);
  drawRivet(ctx, 27, -19, 3);

  // Glowing Golden Crescent Emblem centered on Shako!
  ctx.fillStyle = '#ffe588';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -18, 8.8, 0.25, Math.PI - 0.25);
  ctx.quadraticCurveTo(0, -12.5, -8.5, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawStar(ctx, 0, -21, 5.2, 2.3, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Shiny black lacquered visor brim across brow
  ctx.fillStyle = '#181226';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-32, -1);
  ctx.quadraticCurveTo(0, 10, 32, -1);
  ctx.quadraticCurveTo(0, -6, -32, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim-light on Shako crown
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-27, -37);
  ctx.quadraticCurveTo(-6, -42, 16, -39);
  ctx.stroke();

  ctx.restore(); // end shako
  ctx.restore(); // end head
  ctx.restore(); // end marchBob
  ctx.restore(); // end bodyLean

  if (isHurt || isDead) {
    drawDizzyStars(ctx, 0, -234, st.time, isDead ? 1.15 : 0.95);
  }

  ctx.restore();
}

// ============================================================================
// 3. AERO-LIPAT IX (`cubic_anomaly` — Wilayah 2 Bukit Kincir Zaitun)
//    Dynamic soaring Giant Origami Paper Airplane + 2 Escort Paper Planes
// ============================================================================

export function drawPaperPlaneBoss(
  ctx: CanvasRenderingContext2D,
  st: NightmaryEntityState,
): void {
  const mode = getVillainMode(st.anim);
  const isAtk = st.anim === 'attack';
  const isCast = st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isActiveAtk = isAtk || isCast;
  const atkPulse = isActiveAtk ? Math.sin(clamp(st.animT, 0, 1) * Math.PI) : 0;
  const err = clamp(st.errorNorm, 0, 1);
  const span = clamp(st.bracketSpanNorm, 0, 1);
  const rim = st.rimColor || GOLD;

  const hoverY = isDead ? 58 : Math.sin(st.time * 2.7) * 10 + atkPulse * 18;
  const hoverX = isDead ? 4 : Math.cos(st.time * 1.7) * 7 - atkPulse * 26;
  const bankRot = isDead
    ? -0.58
    : isHurt
      ? Math.sin(st.time * 26) * 0.26
      : -0.06 + Math.sin(st.time * 2.1) * 0.08 - atkPulse * 0.28;

  const centerX = hoverX;
  const centerY = -135 + hoverY;

  ctx.save();

  if (st.activeWaveShield > 0) {
    drawSubtleWaveHalo(ctx, centerX, centerY, 96, 62, st.time, st.activeWaveShield);
  }

  // ---- A. SWIRLING WINDMILL DRAFT STREAMLINES (BEHIND) ----
  const drawWindRibbons = (frontLayer: boolean) => {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      if ((i % 2 === 1) !== frontLayer) continue;
      const phase = st.time * (isActiveAtk ? 5.2 : 2.3) + i * 2.1;
      const wy = -172 + i * 54 + Math.sin(phase) * 9;
      ctx.strokeStyle = isActiveAtk
        ? 'rgba(130, 238, 255, 0.72)'
        : frontLayer
          ? 'rgba(255, 255, 255, 0.52)'
          : 'rgba(182, 234, 255, 0.44)';
      ctx.lineWidth = frontLayer ? 2.6 : 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Cubic S-curve wind ribbon echoing x^3!
      for (let k = 0; k <= 16; k++) {
        const u = (k / 16) * 2 - 1; // -1..1
        const rx = u * 92;
        const ry = wy + (u * u * u - 0.55 * u) * (24 + span * 12) + Math.sin(u * 4 - phase) * 5;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  drawWindRibbons(false);

  // ---- B. 2 MINIATURE ESCORT ORIGAMI PAPER PLANES (3D FIGURE-8 ORBIT!) ----
  interface EscortSpec {
    x: number;
    y: number;
    z: number;
    ang: number;
    tint: string;
  }
  const escorts: EscortSpec[] = [0, 1].map((idx) => {
    const spd = isActiveAtk ? 3.4 : isDead ? 0.45 : 1.85;
    const th = st.time * spd + idx * Math.PI;
    const rx = 86 + span * 10;
    const ry = 36;
    const x = Math.sin(th) * rx;
    const y = -132 + Math.sin(th * 2) * ry;
    const z = Math.cos(th); // <0 behind, >0 in front
    const vx = Math.cos(th) * rx;
    const vy = Math.cos(th * 2) * ry * 2;
    return {
      x,
      y,
      z,
      ang: Math.atan2(vy, vx),
      tint: idx === 0 ? '#ff6975' : '#4ec9ff',
    };
  });

  const drawEscortPlane = (e: EscortSpec) => {
    const s = 0.78 + (e.z + 1) * 0.2;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.ang);
    ctx.scale(s, s);

    // Mini slipstream trail
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-42, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shaded lower keel
    ctx.fillStyle = '#8b9db8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-10, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit folded wing
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-16, -12);
    ctx.lineTo(-10, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Colored washi racing stripe
    ctx.strokeStyle = e.tint;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(-11, -7.5);
    ctx.stroke();
    ctx.restore();
  };

  escorts.filter((e) => e.z <= 0).forEach(drawEscortPlane);

  // ---- C. MAIN GIANT ORIGAMI PAPER AIRPLANE ----
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(bankRot);

  // 1) Flapping Red Fabric Aviator Scarf trailing behind the nose ridge!
  const scarfSpeed = isActiveAtk ? 14 : 6.8;
  const drawScarfTail = (yOff: number, len: number, phaseOff: number, dark: boolean) => {
    const w1 = Math.sin(st.time * scarfSpeed + phaseOff) * (isActiveAtk ? 12 : 6.5);
    const w2 = Math.cos(st.time * scarfSpeed * 1.15 + phaseOff) * (isActiveAtk ? 15 : 8.5);
    ctx.fillStyle = dark ? '#a62034' : '#eb3f52';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(10, -10 + yOff);
    ctx.bezierCurveTo(36, -18 + yOff + w1, 60, -2 + yOff + w2, 16 + len, -10 + yOff + w2 * 1.1);
    ctx.lineTo(14 + len, 2 + yOff + w2 * 1.1);
    ctx.bezierCurveTo(56, 10 + yOff + w2, 34, -4 + yOff + w1, 8, 2 + yOff);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream stripe near scarf tip
    ctx.strokeStyle = '#ffefc2';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6 + len, -8 + yOff + w2 * 1.05);
    ctx.lineTo(5 + len, 1 + yOff + w2 * 1.05);
    ctx.stroke();
  };
  drawScarfTail(4, 68, 1.3, true);
  drawScarfTail(-3, 76, 0, false);

  const noseX = isHurt || isDead ? -72 : -82;
  const noseY = isHurt || isDead ? 3 : -6;

  // 2) Far Upper-Right Folded Paper Wing
  const farWingG = ctx.createLinearGradient(-64, -56, 66, -12);
  farWingG.addColorStop(0, '#fffef8');
  farWingG.addColorStop(0.6, '#ece5d5');
  farWingG.addColorStop(1, '#d2c9b8');
  ctx.fillStyle = farWingG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(58, -56);
  ctx.lineTo(56, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clip ruled notebook lines onto Far Wing
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(58, -56);
  ctx.lineTo(56, -16);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(84, 152, 224, 0.32)';
  ctx.lineWidth = 1.2;
  for (let ly = -58; ly <= 0; ly += 8) {
    ctx.beginPath();
    ctx.moveTo(-88, ly);
    ctx.lineTo(72, ly - 10);
    ctx.stroke();
  }
  ctx.restore();

  // 3) Deep Blue-Gray Shadowed Underside Keel Fold (peeks boldly below near wing!)
  const keelG = ctx.createLinearGradient(-76, -4, 48, 48);
  keelG.addColorStop(0, '#8ca0bd');
  keelG.addColorStop(0.55, '#5f7394');
  keelG.addColorStop(1, '#3b4a66');
  ctx.fillStyle = keelG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(52, -4);
  ctx.lineTo(24, 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner valley crease pocket shadow between far & near wings
  ctx.fillStyle = '#b4c3d9';
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(56, -16);
  ctx.lineTo(52, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4) Near Foreground Sunlit Main Origami Wing (Broad, Crisp Delta Facet!)
  const nearWingG = ctx.createLinearGradient(-80, -10, 74, 34);
  nearWingG.addColorStop(0, '#ffffff');
  nearWingG.addColorStop(0.58, '#f7f2e6');
  nearWingG.addColorStop(1, '#ded6c4');
  ctx.fillStyle = nearWingG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(52, -4);
  ctx.lineTo(72, 34);
  ctx.closePath();
  ctx.fill();

  // Clip Authentic Math-Notebook Ruled Paper Texture, Red Margin, Doodles & Washi Tape!
  ctx.save();
  ctx.clip();

  // Faint cross grid & light-blue ruled notebook lines
  ctx.strokeStyle = 'rgba(84, 156, 232, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = -76; gx <= 78; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, -18);
    ctx.lineTo(gx - 12, 46);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(72, 148, 230, 0.38)';
  ctx.lineWidth = 1.3;
  for (let gy = -12; gy <= 42; gy += 8.5) {
    ctx.beginPath();
    ctx.moveTo(-84, gy - 4);
    ctx.lineTo(80, gy + 12);
    ctx.stroke();
  }

  // Authentic vertical red notebook margin stripe!
  ctx.strokeStyle = 'rgba(226, 68, 86, 0.66)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(16, -12);
  ctx.lineTo(4, 42);
  ctx.stroke();

  // Hand-drawn blue-ink math doodles (`x³`, `f'(x)`, mini inflection curve)
  ctx.fillStyle = 'rgba(38, 72, 138, 0.78)';
  ctx.font = '700 12px "DynaPuff", sans-serif';
  ctx.fillText('x³', 22, 12);
  ctx.font = '700 9.5px "DynaPuff", sans-serif';
  ctx.fillText("f'(x)", -14, 10);
  // Mini cubic doodle curve
  ctx.strokeStyle = 'rgba(38, 72, 138, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(34, 24);
  ctx.bezierCurveTo(40, 12, 46, 28, 54, 15);
  ctx.stroke();

  // Colorful Red & Gold Washi-Tape Reinforcement Patches on wingtips!
  ctx.save();
  ctx.translate(58, 22);
  ctx.rotate(-0.42);
  ctx.fillStyle = 'rgba(232, 68, 86, 0.86)';
  ctx.fillRect(-15, -5.5, 30, 11);
  ctx.fillStyle = '#ffe588';
  for (let d = -10; d <= 10; d += 7) {
    ctx.beginPath();
    ctx.arc(d, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(-32, 3);
  ctx.rotate(0.24);
  ctx.fillStyle = 'rgba(246, 198, 72, 0.88)';
  ctx.fillRect(-11, -4, 22, 8);
  ctx.restore();

  ctx.restore(); // end clip

  // Re-stroke crisp outer origami edge of main wing + upturned winglet flap!
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  ctx.lineTo(52, -4);
  ctx.lineTo(72, 34);
  ctx.closePath();
  ctx.stroke();

  // Upturned folded aerodynamic paper winglet tip
  ctx.fillStyle = '#e8e0cf';
  ctx.beginPath();
  ctx.moveTo(64, 19);
  ctx.lineTo(84, 14);
  ctx.lineTo(72, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crumpled accordion paper nose folds when hurt or dead!
  if (isHurt || isDead) {
    ctx.strokeStyle = '#5a637a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(noseX + 4, noseY - 1);
    ctx.lineTo(noseX + 12, noseY - 7);
    ctx.lineTo(noseX + 16, noseY + 4);
    ctx.lineTo(noseX + 24, noseY - 5);
    ctx.stroke();
  }

  // Rim-light along upper leading paper crease!
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(noseX + 8, noseY - 3);
  ctx.lineTo(52, -48);
  ctx.stroke();

  // 5) Tiny Wooden Spinning Propeller Nose Cone!
  ctx.save();
  ctx.translate(noseX - 2, noseY);
  const propSpin = isDead ? 0.6 : st.time * (isActiveAtk ? 46 : 24);
  const bladeH = Math.abs(Math.sin(propSpin)) * 18 + 4;
  if (!isDead) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 4.5, 21, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b8723d';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-3, -bladeH * 0.55, 3.2, bladeH * 0.55, 0.1, 0, Math.PI * 2);
  ctx.ellipse(-3, bladeH * 0.55, 3.2, bladeH * 0.55, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, 1, 0, 5.2, GOLD, OUTLINE, 2.2);
  ctx.restore();

  // 6) Homemade Cardboard Aviator Goggles strapped across the nose ridge!
  // Stitched brown leather goggle strap wrapping paper body
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -14);
  ctx.quadraticCurveTo(2, -18, 22, -4);
  ctx.stroke();
  ctx.strokeStyle = '#754126';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Twin kraft-cardboard & brass goggle frames + glowing cyan button-eye lenses!
  const goggleOffset = err * 1.5;
  for (const [gx, gy, gr] of [
    [-38, -11, 11.5],
    [-15, -9, 12.2],
  ] as const) {
    // Cardboard goggle casing
    const gogG = ctx.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr);
    gogG.addColorStop(0, '#e8bc84');
    gogG.addColorStop(1, '#9c6334');
    fillCircle(ctx, gx, gy, gr + 3.5, gogG, OUTLINE, 2.5);
    drawGlowingButtonEye(ctx, gx, gy, gr - 1.2, mode, '#4ff0ff', st.time);
  }
  // Cardboard bridge & taped angry brow flaps
  ctx.fillStyle = '#d49d62';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.fillRect(-30, -14, 7, 5);
  ctx.strokeRect(-30, -14, 7, 5);

  if (mode !== 'hurt' && mode !== 'death') {
    const browAng = isActiveAtk ? 0.36 : 0.18 + goggleOffset * 0.08;
    ctx.fillStyle = '#efe2c6';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(-38, -23);
    ctx.rotate(browAng);
    ctx.fillRect(-10, -3, 20, 6);
    ctx.strokeRect(-10, -3, 20, 6);
    ctx.restore();
    ctx.save();
    ctx.translate(-14, -22);
    ctx.rotate(-browAng);
    ctx.fillRect(-10, -3, 20, 6);
    ctx.strokeRect(-10, -3, 20, 6);
    ctx.restore();
  }

  ctx.restore(); // end main origami plane

  // Foreground orbiting escort planes & wind ribbons
  escorts.filter((e) => e.z > 0).forEach(drawEscortPlane);
  drawWindRibbons(true);

  if (isHurt || isDead) {
    drawDizzyStars(ctx, centerX - 18, centerY - 58, st.time, isDead ? 1.15 : 0.95);
  }

  ctx.restore();
}

// ============================================================================
// 4. KUNCI-BOT 99 (`harmonic_resonator` — Wilayah 2 Sabana Jam Matahari)
//    Retro 1950s Clockwork Wind-Up Tin Toy Robot + Giant Butterfly Key + 3 Fourier Rings
// ============================================================================

export function drawWindupRobotBoss(
  ctx: CanvasRenderingContext2D,
  st: NightmaryEntityState,
): void {
  const mode = getVillainMode(st.anim);
  const isAtk = st.anim === 'attack';
  const isCast = st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isActiveAtk = isAtk || isCast;
  const atkPulse = isActiveAtk ? Math.sin(clamp(st.animT, 0, 1) * Math.PI) : 0;
  const err = clamp(st.errorNorm, 0, 1);
  const rim = st.rimColor || GOLD;

  const waveActive = st.activeWaveShield > 0 || isCast;
  const clockBounce = isDead ? 0 : Math.sin(st.time * (isActiveAtk ? 14 : 4.4)) * (isActiveAtk ? 3.5 : 2.2);
  const tilt = isDead ? 0.16 : isHurt ? Math.sin(st.time * 36) * 0.12 : Math.sin(st.time * 2.2) * 0.03;

  // Giant Butterfly Key spin angle!
  const keySpin = isDead
    ? 0.95
    : isHurt
      ? st.time * 2.1 + Math.sin(st.time * 24) * 0.35
      : st.time * (isActiveAtk ? 14.5 : 4.2);

  // Gear rotation synced to wind-up key!
  const gearRot = isDead ? 0.3 : st.time * (isActiveAtk ? 8.5 : 2.6);

  // ---- HELPER: 3 LIVE HARMONIC FOURIER WAVE RINGS (BACK & FRONT HALVES) ----
  const harmonicSpecs = [
    { col: GOLD, glow: 'rgba(255, 207, 86, 0.5)', rx: 94, ry: 32, rot: -0.22, freq: 6, cy: -124 },
    { col: SKY, glow: 'rgba(82, 178, 255, 0.5)', rx: 102, ry: 36, rot: 0.19, freq: 9, cy: -116 },
    { col: '#ff5268', glow: 'rgba(255, 82, 104, 0.5)', rx: 88, ry: 28, rot: -0.05, freq: 12, cy: -130 },
  ];

  const drawHarmonicRings = (frontHalf: boolean) => {
    ctx.save();
    const shieldBoost = st.activeWaveShield > 0 ? 1 + Math.min(2, st.activeWaveShield - 1) * 0.28 : 1;
    harmonicSpecs.forEach((h, idx) => {
      const lit = waveActive;
      const alpha = lit ? 0.94 : 0.28;
      const amp = lit ? (5.5 + atkPulse * 3.5) * shieldBoost : 1.5;
      const startA = frontHalf ? 0 : Math.PI;
      const endA = frontHalf ? Math.PI : Math.PI * 2;
      const steps = 28;

      ctx.save();
      ctx.translate(0, h.cy);
      ctx.rotate(h.rot);
      ctx.globalAlpha = alpha;

      // Soft outer harmonic ribbon (ZERO shadowBlur!)
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = startA + (i / steps) * (endA - startA);
        const ripple = Math.sin(a * h.freq + st.time * (lit ? 9 : 3.2) * (idx % 2 === 0 ? 1 : -1)) * amp;
        const px = Math.cos(a) * (h.rx + ripple);
        const py = Math.sin(a) * (h.ry + ripple * 0.55);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = h.glow;
      ctx.lineWidth = lit ? 8.5 : 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = h.col;
      ctx.lineWidth = lit ? 3 : 1.8;
      ctx.stroke();

      if (lit) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Orbiting Fourier nodal bead
      const beadA = (st.time * (2.2 + idx * 0.7) * (idx % 2 === 0 ? 1 : -1)) % (Math.PI * 2);
      const normA = ((beadA % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const inFront = normA < Math.PI;
      if (inFront === frontHalf && lit) {
        const bx = Math.cos(normA) * h.rx;
        const by = Math.sin(normA) * h.ry;
        fillCircle(ctx, bx, by, 5.2, '#ffffff', h.col, 2.2);
      }
      ctx.restore();
    });
    ctx.restore();
  };

  ctx.save();

  // Back halves of 3 Harmonic Fourier Rings
  drawHarmonicRings(false);

  // ---- A. CHUNKY TIN LEGS & RIVETED WIND-UP ROLLER FEET ----
  for (const fx of [-24, 24]) {
    // Riveted teal-cobalt leg cylinder
    const legG = ctx.createLinearGradient(fx - 13, -58, fx + 13, -12);
    legG.addColorStop(0, '#5bb5cf');
    legG.addColorStop(0.5, '#287594');
    legG.addColorStop(1, '#143c54');
    ctx.fillStyle = legG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(fx - 12, -56, 24, 42, 6);
    ctx.fill();
    ctx.stroke();

    // Hammered copper knee cap
    const kneeG = ctx.createRadialGradient(fx - 3, -38, 1.5, fx, -36, 9);
    kneeG.addColorStop(0, '#ffbf87');
    kneeG.addColorStop(1, '#9e4722');
    fillCircle(ctx, fx, -36, 8, kneeG, OUTLINE, 2.2);

    // Tiny brass wind-up roller wheels underneath each sole
    for (const rx of [fx - 11, fx + 11]) {
      fillCircle(ctx, rx, -3.5, 4.2, GOLD, OUTLINE, 1.8);
    }

    // Heavy crimson-and-copper mechanical foot
    const footG = ctx.createLinearGradient(fx - 20, -18, fx + 20, -4);
    footG.addColorStop(0, '#f05860');
    footG.addColorStop(0.6, '#b82538');
    footG.addColorStop(1, '#5e1120');
    ctx.fillStyle = footG;
    ctx.beginPath();
    ctx.roundRect(fx - 19, -18, 38, 13.5, [8, 8, 3, 3]);
    ctx.fill();
    ctx.stroke();
    drawRivet(ctx, fx - 12, -11, 2);
    drawRivet(ctx, fx + 12, -11, 2);
  }

  // Upper clockwork chassis bounces & tilts
  ctx.save();
  ctx.translate(0, clockBounce + (isDead ? 6 : 0));
  ctx.rotate(tilt);

  // ---- B. KUNCI PUTAR KUPU-KUPU EMAS DI PUNGGUNG ATAS KANAN ----
  ctx.save();
  ctx.translate(58, -158);
  ctx.rotate(-0.24);
  ctx.scale(1.26, 1.26);
  // Brass mounting stem bolted cleanly into upper-back shoulder
  const stemG = ctx.createLinearGradient(-22, -6, 12, 6);
  stemG.addColorStop(0, '#ffe89c');
  stemG.addColorStop(0.5, '#d6982e');
  stemG.addColorStop(1, '#754410');
  ctx.fillStyle = stemG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, -6, 34, 12, 4);
  ctx.fill();
  ctx.stroke();

  // 3D foreshortened rotating butterfly wings!
  const keyScaleY = 0.28 + 0.72 * Math.abs(Math.cos(keySpin));
  ctx.save();
  ctx.translate(14, 0);
  ctx.scale(1, keyScaleY);

  const keyG = ctx.createLinearGradient(-4, -36, 30, 36);
  keyG.addColorStop(0, '#fff7c2');
  keyG.addColorStop(0.45, '#f2b83e');
  keyG.addColorStop(0.85, '#b87018');
  keyG.addColorStop(1, '#703d0c');
  ctx.fillStyle = keyG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;

  // Upper & lower butterfly key loops with genuine see-through evenodd keyhole cutouts!
  for (const s of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.bezierCurveTo(-2, s * 38, 34, s * 42, 32, s * 16);
    ctx.bezierCurveTo(30, s * 4, 10, s * 2, -4, 0);
    ctx.closePath();
    ctx.moveTo(15 + 8.5, s * 19);
    ctx.ellipse(15, s * 19, 8.5, 6.5, s * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = keyG;
    ctx.fill('evenodd');

    // Outer brass butterfly edge & crisp inner keyhole bevel
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.bezierCurveTo(-2, s * 38, 34, s * 42, 32, s * 16);
    ctx.bezierCurveTo(30, s * 4, 10, s * 2, -4, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(15, s * 19, 8.5, 6.5, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Center embossed key spine
  fillCircle(ctx, 0, 0, 7, '#ffea94', OUTLINE, 2.4);
  ctx.restore();
  ctx.restore();

  // ---- C. FLEXIBLE RIBBED ACCORDION-HOSE ARMS & RED PINCER CLAWS ----
  const drawAccordionArm = (sign: -1 | 1) => {
    const shX = sign * 44;
    const shY = -124;
    const attackReach = isActiveAtk ? atkPulse * 18 : 0;
    const handX = sign * (72 + Math.sin(st.time * 3.8 + sign) * 4) - (sign < 0 ? attackReach : -attackReach * 0.35);
    const handY = -92 + Math.cos(st.time * 3.8 + sign) * 6 - attackReach * 1.1;
    const ctrlX = sign * 70;
    const ctrlY = -126 - attackReach * 0.4;

    // 8 shaded bellows hose rings along Bezier curve
    const segs = 8;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const omt = 1 - t;
      const bx = omt * omt * shX + 2 * omt * t * ctrlX + t * t * handX;
      const by = omt * omt * shY + 2 * omt * t * ctrlY + t * t * handY;
      const segG = ctx.createRadialGradient(bx - 2, by - 3, 1.5, bx, by, 9);
      segG.addColorStop(0, i % 2 === 0 ? '#e3edf5' : '#b2c8db');
      segG.addColorStop(1, '#39556e');
      fillCircle(ctx, bx, by, 8.2, segG, OUTLINE, 2.1);
    }

    // Heavy Red-Lacquered Pincer Claw snapping on attack!
    const clawOpen = isActiveAtk
      ? 0.1 + Math.abs(Math.sin(st.animT * Math.PI * 4.5)) * 0.56
      : isDead
        ? 0.52
        : 0.24 + Math.sin(st.time * 3.4 + sign) * 0.08;

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(sign < 0 ? -0.35 - atkPulse * 0.3 : 0.35);

    const clawG = ctx.createLinearGradient(-12, -16, 14, 16);
    clawG.addColorStop(0, '#ff6870');
    clawG.addColorStop(0.55, CRIMSON);
    clawG.addColorStop(1, '#6e1022');
    ctx.fillStyle = clawG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;

    // Upper & lower snapping pincer jaws
    for (const js of [-1, 1] as const) {
      ctx.save();
      ctx.rotate(js * clawOpen);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sign * 18, js * 22, sign * 26, js * 6);
      ctx.quadraticCurveTo(sign * 14, js * 10, 4 * sign, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(ctx, 0, 0, 9.5, '#d98348', OUTLINE, 2.4);
    drawRivet(ctx, 0, 0, 2.6);
    ctx.restore();
  };

  drawAccordionArm(-1);
  drawAccordionArm(1);

  // ---- D. RIVETED TEAL-COBALT & HAMMERED-COPPER TINPLATE TORSO ----
  const torsoG = ctx.createLinearGradient(-48, -142, 48, -50);
  torsoG.addColorStop(0, '#62bfd9');
  torsoG.addColorStop(0.42, '#2a7fa1');
  torsoG.addColorStop(0.84, '#184b6b');
  torsoG.addColorStop(1, '#0e2b42');
  ctx.fillStyle = torsoG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.moveTo(-48, -140);
  ctx.lineTo(48, -140);
  ctx.lineTo(40, -52);
  ctx.lineTo(-40, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hammered-copper shoulder collar & waist trim plates
  const copG = ctx.createLinearGradient(-48, -142, 48, -126);
  copG.addColorStop(0, '#ffbe82');
  copG.addColorStop(0.5, '#cc6a33');
  copG.addColorStop(1, '#753316');
  ctx.fillStyle = copG;
  ctx.beginPath();
  ctx.roundRect(-49, -143, 98, 14, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-42, -61, 84, 11, 4);
  ctx.fill();
  ctx.stroke();

  // Metallic specular shine bar on left tinplate bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(-38, -126, 8, 62);

  // Corner tin rivets
  for (const [rx, ry] of [
    [-40, -136],
    [40, -136],
    [-35, -55],
    [35, -55],
  ] as const) {
    drawRivet(ctx, rx, ry, 2.3);
  }

  // ---- TRANSPARENT CHEST GLASS WINDOW (3 MESHING BRASS GEARS + OSCILLATING CYAN SOUNDWAVE) ----
  const wx = -32;
  const wy = -124;
  const ww = 64;
  const wh = 56;
  ctx.fillStyle = '#12182b';
  ctx.strokeStyle = '#d69738';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 9);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx + 2, wy + 2, ww - 4, wh - 4, 7);
  ctx.clip();

  // 3 Mathematically Meshing Rotating Brass Gears!
  drawBrassGear(ctx, -12, -104, 16, 12.5, 10, gearRot, '#ffe794', '#a66918');
  drawBrassGear(ctx, 13, -102, 12.5, 9.6, 8, -gearRot * (10 / 8) + 0.38, '#ffd278', '#8c5214');
  drawBrassGear(ctx, 4, -84, 9.5, 7.2, 6, gearRot * (10 / 6) + 0.2, '#ffb478', '#8c3f1c');

  // Oscillating Cyan Harmonic Soundwave Trace across lower glass!
  const waveAmp = 5.5 + (waveActive ? 5.5 : 0) + err * 4;
  ctx.strokeStyle = isActiveAtk ? '#ff7a8a' : '#58f2ff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const sx = wx + 4 + u * (ww - 8);
    const sy =
      -78 +
      (Math.sin(u * Math.PI * 4 + st.time * 9) * 0.55 +
        Math.sin(u * Math.PI * 8 - st.time * 13) * 0.3 +
        Math.sin(u * Math.PI * 12 + st.time * 17) * 0.15) *
        waveAmp;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Live cyan needle oscillating along right edge
  const needleY = -95 + Math.sin(st.time * (10 + err * 12)) * 18;
  ctx.strokeStyle = '#ffef96';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(wx + ww - 2, -95);
  ctx.lineTo(wx + ww - 16, needleY);
  ctx.stroke();

  // Curved glass reflection sheen streaks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(wx + 8, wy + 18);
  ctx.lineTo(wx + 20, wy + 6);
  ctx.moveTo(wx + 8, wy + 30);
  ctx.lineTo(wx + 32, wy + 6);
  ctx.stroke();
  ctx.restore();

  // ---- E. DOMED RETRO TIN HEAD, CRYSTAL ANTENNA & SPEAKER-GRILL MOUTH ----
  // Ribbed brass neck collar
  ctx.fillStyle = copG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-14, -153, 28, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Copper ear-bolt dials
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = copG;
    ctx.beginPath();
    ctx.roundRect(sign < 0 ? -44 : 33, -187, 11, 20, 4);
    ctx.fill();
    ctx.stroke();
    fillCircle(ctx, sign * 44, -177, 4.5, GOLD, OUTLINE, 2);
  }

  // Glowing Crystal Antenna Spire on top of dome!
  ctx.strokeStyle = '#d98a4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -203);
  ctx.lineTo(0, -219);
  ctx.stroke();
  // Coiled spring accent
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  for (const cy of [-207, -211, -215]) {
    ctx.beginPath();
    ctx.moveTo(-5, cy);
    ctx.lineTo(5, cy);
    ctx.stroke();
  }
  const antCol = isActiveAtk ? '#ff4a5e' : waveActive ? '#63f5ff' : GOLD;
  const antR = 14 + Math.sin(st.time * 8) * 3 + (isActiveAtk ? 6 : 0);
  const antG = ctx.createRadialGradient(0, -225, 1.5, 0, -225, antR);
  antG.addColorStop(0, '#ffffff');
  antG.addColorStop(0.45, antCol);
  antG.addColorStop(1, 'rgba(80, 220, 255, 0)');
  fillCircle(ctx, 0, -225, antR, antG);
  // Faceted crystal diamond orb
  ctx.fillStyle = antCol;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -234);
  ctx.lineTo(8, -225);
  ctx.lineTo(0, -216);
  ctx.lineTo(-8, -225);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Domed Retro Tin Head
  const headG = ctx.createLinearGradient(-36, -206, 36, -148);
  headG.addColorStop(0, '#6bc9e3');
  headG.addColorStop(0.5, '#2b82a6');
  headG.addColorStop(1, '#143f5c');
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-35, -152);
  ctx.lineTo(-35, -178);
  ctx.arc(0, -178, 35, Math.PI, 0);
  ctx.lineTo(35, -152);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim-light highlight on tin dome!
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -178, 32, Math.PI * 1.08, Math.PI * 1.65);
  ctx.stroke();

  // Expressive Glowing Button Eyes inside brass visor rings
  for (const ex of [-15, 15]) {
    fillCircle(ctx, ex, -180, 12.2, '#c97e38', OUTLINE, 2.2);
    drawGlowingButtonEye(ctx, ex, -180, 9.8, mode, GOLD, st.time);
  }

  // Slotted Speaker-Grill Mouth (lights up bright amber when attacking!)
  const grillGlow = isActiveAtk ? 0.72 + Math.abs(Math.sin(st.time * 24)) * 0.28 : waveActive ? 0.45 : 0.1;
  ctx.fillStyle = isActiveAtk
    ? `rgba(255, 198, 66, ${grillGlow.toFixed(2)})`
    : waveActive
      ? '#49b8d4'
      : '#1b2036';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-21, -165, 42, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Vertical brass speaker grill bars
  ctx.strokeStyle = isActiveAtk ? '#7a3310' : '#d6a046';
  ctx.lineWidth = 2.2;
  for (let gx = -14; gx <= 14; gx += 7) {
    ctx.beginPath();
    ctx.moveTo(gx, -164);
    ctx.lineTo(gx, -154);
    ctx.stroke();
  }

  ctx.restore(); // end clockBounce/tilt

  // Front halves of 3 Harmonic Fourier Rings!
  drawHarmonicRings(true);

  if (isHurt || isDead) {
    drawDizzyStars(ctx, 0, -238, st.time, isDead ? 1.15 : 0.95);
  }

  ctx.restore();
}

// ============================================================================
// 5. KAKTUS BOOGIE (`trig_root` — Wilayah 2 Gurun Ngarai Merah)
//    Super Expressive Swaying Dancing Toy Cactus in Painted Terracotta Pot
// ============================================================================

export function drawBoogieCactusBoss(
  ctx: CanvasRenderingContext2D,
  st: NightmaryEntityState,
): void {
  const mode = getVillainMode(st.anim);
  const isAtk = st.anim === 'attack';
  const isCast = st.anim === 'cast';
  const isHurt = st.anim === 'hurt';
  const isDead = st.anim === 'death';
  const isActiveAtk = isAtk || isCast;
  const atkPulse = isActiveAtk ? Math.sin(clamp(st.animT, 0, 1) * Math.PI) : 0;
  const err = clamp(st.errorNorm, 0, 1);
  const rim = st.rimColor || GOLD;

  // Continuous Elastic Sinusoidal Groove Motion!
  const freq = isActiveAtk ? 11 : 4.2;
  const bend = isDead
    ? 1.15
    : isHurt
      ? -0.92 + Math.sin(st.time * 28) * 0.24
      : Math.sin(st.time * freq);

  const potTilt = isDead ? 0.08 : isHurt ? -0.07 : Math.sin(st.time * freq) * 0.045;

  // Analytic flexing cactus spine: s in [0..1] from pot soil (y = -52) to crown (y = -188)
  const swayAmp = isActiveAtk ? 24 : 18;
  const evalSpinePos = (s: number): { x: number; y: number } => {
    const wiltSag = isDead ? 34 * s * s : isHurt ? 12 * s * s : 0;
    const wiltShift = isDead ? 36 * s * s : isHurt ? -16 * s * s : 0;
    return {
      x: Math.sin(s * Math.PI * 0.9) * bend * swayAmp + wiltShift,
      y: -52 - s * 136 + wiltSag,
    };
  };
  const spinePoint = (s: number): { x: number; y: number; dx: number; dy: number } => {
    const p = evalSpinePos(s);
    const eps = 0.025;
    const pA = evalSpinePos(Math.max(0, s - eps * 0.5));
    const pB = evalSpinePos(Math.min(1, s + eps * 0.5));
    return { x: p.x, y: p.y, dx: pB.x - pA.x, dy: pB.y - pA.y };
  };

  const drawNeedleBurst = (nx: number, ny: number, dirAng: number, scale = 1) => {
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(dirAng);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (const a of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 7.5 * scale, Math.sin(a) * 7.5 * scale);
      ctx.stroke();
    }
    fillCircle(ctx, 0, 0, 1.8, '#204a32');
    ctx.restore();
  };

  ctx.save();

  if (st.activeWaveShield > 0) {
    drawSubtleWaveHalo(ctx, 0, -118, 92, 82, st.time, st.activeWaveShield);
  }

  // ---- BACK POT SOIL BED (behind cactus base so trunk grows seamlessly out of sand!) ----
  ctx.save();
  ctx.rotate(potTilt);
  ctx.fillStyle = '#e8c484';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -58, 39, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, -26, -58, 4.2, '#b88b68', OUTLINE, 1.5);
  fillCircle(ctx, 25, -57, 4.6, '#d9a87e', OUTLINE, 1.5);
  ctx.restore();

  // ---- A. SHIMMERING SINUSOIDAL NEEDLE-WAVE ARCS FLUNG ON ATTACK/CAST ----
  if (isActiveAtk) {
    ctx.save();
    for (const dir of [-1, 1] as const) {
      ctx.strokeStyle = dir < 0 ? '#ffe56b' : '#7ef79c';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85 * atkPulse;
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        const wx = dir * (48 + u * 54);
        const wy = -132 + Math.sin(u * Math.PI * 3 - st.time * 16) * 16 - u * 18;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      // Shimmering flying cactus needles riding the sine wave!
      for (let k = 1; k <= 3; k++) {
        const u = k / 3.5;
        const wx = dir * (48 + u * 54);
        const wy = -132 + Math.sin(u * Math.PI * 3 - st.time * 16) * 16 - u * 18;
        drawStar(ctx, wx, wy, 5.5, 2.2, 4, st.time * 8 + k);
        ctx.fillStyle = '#fff9c4';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- B. WAVING ARTICULATED SAGUARO CACTUS ARMS (OUT-OF-PHASE BOOGIE!) ----
  const drawCactusArm = (side: -1 | 1, spineS: number, phaseOffset: number) => {
    const anchor = spinePoint(spineS);
    const wave = isDead
      ? -0.7
      : isHurt
        ? -0.5 + Math.sin(st.time * 24) * 0.2
        : Math.sin(st.time * freq + phaseOffset);

    const elbowX = anchor.x + side * 44;
    const elbowY = anchor.y + 4 + (isDead ? 22 : wave * 12);
    const tipX = elbowX + side * (10 + wave * 8);
    const tipY = elbowY - (isDead ? -14 : 38 + wave * 10 + atkPulse * 14);

    // Outer outline + volumetric jade tube
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(anchor.x + side * 12, anchor.y);
    ctx.quadraticCurveTo(elbowX, elbowY, tipX, tipY);
    ctx.stroke();

    const armG = ctx.createLinearGradient(anchor.x, anchor.y - 30, tipX, elbowY + 12);
    armG.addColorStop(0, '#72de7b');
    armG.addColorStop(0.55, '#2fa362');
    armG.addColorStop(1, '#196641');
    ctx.strokeStyle = armG;
    ctx.lineWidth = 22;
    ctx.stroke();

    // Inner darker cactus rib line along arm
    ctx.strokeStyle = 'rgba(18, 72, 46, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(anchor.x + side * 16, anchor.y + 2);
    ctx.quadraticCurveTo(elbowX - side * 2, elbowY + 2, tipX - side * 2, tipY + 4);
    ctx.stroke();

    // Sunlit highlight rib
    ctx.strokeStyle = 'rgba(195, 255, 178, 0.45)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(anchor.x + side * 14, anchor.y - 5);
    ctx.quadraticCurveTo(elbowX - side * 5, elbowY - 5, tipX - side * 4, tipY + 2);
    ctx.stroke();

    // Starburst needle clusters along outer arm!
    drawNeedleBurst(elbowX + side * 11, elbowY + 6, side < 0 ? Math.PI * 0.85 : 0.35, 0.9);
    drawNeedleBurst(tipX + side * 10, tipY + 10, side < 0 ? Math.PI : 0, 0.85);
    drawNeedleBurst(tipX, tipY - 12, -Math.PI * 0.5, 0.85);
    ctx.restore();
  };

  drawCactusArm(-1, 0.42, 0.8);
  drawCactusArm(1, 0.5, -1.1);

  // ---- C. MULTI-SEGMENT FLEXING EMERALD-JADE RIBBED CACTUS TRUNK ----
  const samples = 14;
  const leftEdge: Array<{ x: number; y: number }> = [];
  const rightEdge: Array<{ x: number; y: number }> = [];
  const spinePts: Array<{ x: number; y: number; nx: number; ny: number; w: number }> = [];

  for (let i = 0; i <= samples; i++) {
    const s = i / samples;
    const p = spinePoint(s);
    const len = Math.hypot(p.dx, p.dy) || 1;
    // Perpendicular right normal
    const nx = -p.dy / len;
    const ny = p.dx / len;
    // Plump organic barrel taper (wider in middle, rounded dome cap at top)
    const w = 24 + Math.sin(s * Math.PI * 0.88) * 12 + (1 - s) * 2;
    spinePts.push({ x: p.x, y: p.y, nx, ny, w });
    leftEdge.push({ x: p.x - nx * w, y: p.y - ny * w });
    rightEdge.push({ x: p.x + nx * w, y: p.y + ny * w });
  }

  const topP = spinePts[samples];
  const trunkG = ctx.createLinearGradient(-46, -190, 48, -50);
  trunkG.addColorStop(0, '#85eb85');
  trunkG.addColorStop(0.38, '#38b56b');
  trunkG.addColorStop(0.82, '#1d784c');
  trunkG.addColorStop(1, '#104a32');

  ctx.fillStyle = trunkG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.moveTo(leftEdge[0].x, leftEdge[0].y);
  for (let i = 1; i <= samples; i++) {
    ctx.lineTo(leftEdge[i].x, leftEdge[i].y);
  }
  // Rounded cactus dome top
  ctx.quadraticCurveTo(
    topP.x + (topP.ny * 26),
    topP.y - (topP.nx * 26),
    rightEdge[samples].x,
    rightEdge[samples].y,
  );
  for (let i = samples - 1; i >= 0; i--) {
    ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 5 Vertical Darker-Green Cactus Ribs flexing along the exact spine!
  for (const ribFrac of [-0.62, -0.28, 0.05, 0.38, 0.68]) {
    ctx.strokeStyle = ribFrac < 0 ? 'rgba(186, 255, 174, 0.36)' : 'rgba(14, 62, 42, 0.56)';
    ctx.lineWidth = ribFrac === 0.05 ? 2.4 : 2.1;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const sp = spinePts[i];
      const rx = sp.x + sp.nx * sp.w * ribFrac;
      const ry = sp.y + sp.ny * sp.w * ribFrac;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }

  // Rim-light along sunlit left edge of cactus trunk!
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 3; i <= samples; i++) {
    const lp = leftEdge[i];
    if (i === 3) ctx.moveTo(lp.x + 2, lp.y);
    else ctx.lineTo(lp.x + 2, lp.y);
  }
  ctx.stroke();

  // Tiny Starburst Needle Clusters along both flexing trunk edges!
  for (const idx of [3, 6, 9, 12]) {
    const lp = leftEdge[idx];
    const rp = rightEdge[idx];
    drawNeedleBurst(lp.x - 1, lp.y, Math.PI + 0.15, 0.9);
    drawNeedleBurst(rp.x + 1, rp.y, -0.15, 0.9);
  }

  // ---- D. RADIANT BLOOMING CORAL-RED & GOLDEN FLOWER CROWN ON TOP ----
  const crownLag = isDead
    ? 0.45
    : isHurt
      ? -0.35
      : Math.sin(st.time * freq - 0.55) * 0.18;
  ctx.save();
  ctx.translate(topP.x, topP.y - 12);
  ctx.rotate(crownLag);

  // Calyx emerald leaves
  ctx.fillStyle = '#2d9c5a';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  for (const la of [-0.75, 0.75]) {
    ctx.save();
    ctx.rotate(la);
    ctx.beginPath();
    ctx.ellipse(0, -4, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Side sunny golden blossoms
  const drawDesertBlossom = (bx: number, by: number, r: number, pColA: string, pColB: string, petals: number) => {
    ctx.save();
    ctx.translate(bx, by);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + Math.sin(st.time * 2.4) * 0.08;
      ctx.save();
      ctx.rotate(a);
      const pg = ctx.createLinearGradient(0, 0, 0, -r * 1.3);
      pg.addColorStop(0, pColB);
      pg.addColorStop(1, pColA);
      ctx.fillStyle = pg;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.44, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(ctx, 0, 0, r * 0.46, '#ffe570', OUTLINE, 2);
    fillCircle(ctx, -r * 0.14, -r * 0.14, r * 0.14, '#ffffff');
    ctx.restore();
  };

  drawDesertBlossom(-22, 0, 11.5, '#ffe778', '#f29e2e', 6);
  drawDesertBlossom(22, 0, 11.5, '#ffe778', '#f29e2e', 6);
  // Central radiant coral-red hero flower!
  drawDesertBlossom(0, -9, 17, '#ff7d85', '#d92944', 7);
  ctx.restore();

  // ---- E. EXPRESSIVE CHEEKY FACE ON UPPER CACTUS TRUNK ----
  const facePt = spinePoint(0.73);
  const faceTilt = Math.atan2(facePt.dx, -facePt.dy) * 0.85;
  ctx.save();
  ctx.translate(facePt.x, facePt.y);
  ctx.rotate(faceTilt);

  // Rosy desert-coral cheeks
  for (const cx of [-22, 22]) {
    fillCircle(ctx, cx, 9, 7.5, 'rgba(255, 112, 108, 0.58)');
    fillCircle(ctx, cx - 2, 7, 2.2, 'rgba(255, 255, 255, 0.62)');
  }

  // Glowing Golden-Amber Button Eyes!
  drawGlowingButtonEye(ctx, -14, -3, 10.5, mode, '#ffc445', st.time);
  drawGlowingButtonEye(ctx, 14, -3, 10.5, mode, '#ffc445', st.time);

  // Expressive jaunty eyebrows
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (isActiveAtk) {
    ctx.beginPath();
    ctx.moveTo(-23, -16);
    ctx.lineTo(-7, -12);
    ctx.moveTo(23, -16);
    ctx.lineTo(7, -12);
    ctx.stroke();
  } else if (isHurt || isDead) {
    ctx.beginPath();
    ctx.moveTo(-22, -13);
    ctx.lineTo(-8, -17);
    ctx.moveTo(22, -13);
    ctx.lineTo(8, -17);
    ctx.stroke();
  } else {
    // Cheeky rhythmic raised eyebrows
    const lift = Math.sin(st.time * freq) * 2.2;
    ctx.beginPath();
    ctx.arc(-14, -13 - lift, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, -13 + lift, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Cute Curly Mustache + Wide Mischievous Singing / Grinning Mouth!
  if (isHurt || isDead) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-11, 20);
    ctx.quadraticCurveTo(-5, 14, 0, 19);
    ctx.quadraticCurveTo(5, 24, 11, 17);
    ctx.stroke();
  } else {
    const singOpen = isActiveAtk
      ? 12 + Math.abs(Math.sin(st.time * 18)) * 5
      : 4 + Math.abs(Math.sin(st.time * freq)) * (4.5 + err * 3);
    ctx.fillStyle = '#4a1026';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.quadraticCurveTo(0, 14, 16, 12);
    ctx.quadraticCurveTo(13, 15 + singOpen * 1.4, 0, 16 + singOpen * 1.4);
    ctx.quadraticCurveTo(-13, 15 + singOpen * 1.4, -16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute coral tongue inside singing grin
    ctx.fillStyle = '#ff7280';
    ctx.beginPath();
    ctx.ellipse(0, 15 + singOpen, 7.5, Math.max(2.2, singOpen * 0.42), 0, 0, Math.PI * 2);
    ctx.fill();

    // White mischievous tooth glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-9, 13, 18, 3.2);
  }

  // Cute jaunty curled espresso mustache sitting right above the grin!
  const mBounce = Math.sin(st.time * freq * 2) * 1.4;
  ctx.fillStyle = '#47221c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  for (const s of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(0, 8 + mBounce);
    ctx.bezierCurveTo(s * 8, 3 + mBounce, s * 18, 9 + mBounce, s * 23, 5 + mBounce);
    ctx.bezierCurveTo(s * 22, 13 + mBounce, s * 10, 14 + mBounce, 0, 11 + mBounce);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // ---- F. RICHLY PAINTED SOUTHWESTERN TERRACOTTA CLAY POT (y = -64..0) ----
  ctx.save();
  ctx.rotate(potTilt);

  // Tapered Terracotta Clay Pot Body
  const potG = ctx.createLinearGradient(-44, -52, 44, 0);
  potG.addColorStop(0, '#f28b57');
  potG.addColorStop(0.5, '#c9562d');
  potG.addColorStop(1, '#7a2b16');
  ctx.fillStyle = potG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, -50);
  ctx.lineTo(40, -50);
  ctx.lineTo(31, -2);
  ctx.quadraticCurveTo(0, 4, -31, -2);
  ctx.closePath();
  ctx.fill();

  // Clip Painted Southwestern Zigzag Cream / Turquoise / Ochre Bands cleanly onto pot!
  ctx.save();
  ctx.clip();

  // Cream border stripes
  ctx.fillStyle = '#fdf0d5';
  ctx.fillRect(-44, -40, 88, 4.5);
  ctx.fillRect(-44, -16, 88, 4.5);

  // Deep turquoise painted middle band
  ctx.fillStyle = '#25a89d';
  ctx.fillRect(-44, -35.5, 88, 19.5);

  // Bold ochre-gold & cream Southwestern zigzag chevron pattern!
  ctx.strokeStyle = '#ffcf56';
  ctx.lineWidth = 3.8;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const zx = -42 + i * 10.5;
    const zy = i % 2 === 0 ? -32 : -20;
    if (i === 0) ctx.moveTo(zx, zy);
    else ctx.lineTo(zx, zy);
  }
  ctx.stroke();

  // Tiny crimson diamond accents inside chevrons
  ctx.fillStyle = CRIMSON;
  for (let i = 0; i < 4; i++) {
    const dx = -31.5 + i * 21;
    ctx.beginPath();
    ctx.moveTo(dx, -30);
    ctx.lineTo(dx + 3.5, -26);
    ctx.lineTo(dx, -22);
    ctx.lineTo(dx - 3.5, -26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore(); // end pot clip

  // Re-stroke terracotta pot body outline cleanly
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, -50);
  ctx.lineTo(40, -50);
  ctx.lineTo(31, -2);
  ctx.quadraticCurveTo(0, 4, -31, -2);
  ctx.closePath();
  ctx.stroke();

  // Wide flared rolled terracotta clay pot rim + front desert pebbles
  const rimG = ctx.createLinearGradient(-46, -64, 46, -48);
  rimG.addColorStop(0, '#ffa470');
  rimG.addColorStop(0.55, '#d66033');
  rimG.addColorStop(1, '#853118');
  ctx.fillStyle = rimG;
  ctx.beginPath();
  ctx.roundRect(-45, -60, 90, 13.5, 6);
  ctx.fill();
  ctx.stroke();

  // Front desert pebbles sitting against cactus base on rim edge
  fillCircle(ctx, -18, -59, 3.6, '#d9a87e', OUTLINE, 1.4);
  fillCircle(ctx, 16, -58, 3.2, '#8a6c5e', OUTLINE, 1.4);

  // Specular highlight along clay pot rim
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.45)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-38, -56);
  ctx.lineTo(8, -56);
  ctx.stroke();
  ctx.restore(); // end potTilt

  // Floating festive music/sine groove note when dancing actively!
  if (isActiveAtk) {
    ctx.save();
    ctx.font = '800 16px "DynaPuff", sans-serif';
    ctx.textAlign = 'center';
    const noteY = topP.y - 36 - Math.abs(Math.sin(st.time * 8)) * 12;
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText('♪ sin(x) ♪', topP.x, noteY);
    ctx.fillText('♪ sin(x) ♪', topP.x, noteY);
    ctx.restore();
  }

  if (isHurt || isDead) {
    drawDizzyStars(ctx, topP.x, topP.y - 42, st.time, isDead ? 1.15 : 0.95);
  }

  ctx.restore();
}
