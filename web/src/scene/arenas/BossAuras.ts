/**
 * 11 Bespoke 2-Layer Animated Boss Auras · Dedot: Derail the Error
 *
 * Every single villain radiates an unmistakable, completely unique 2-layer aura:
 *   - `drawBossAuraBack`: Ground seals, contrast silhouette rim vignette, grand halos,
 *     volumetric aura curtains, and back-half 3D orbiting ribbons/shards behind the boss.
 *   - `drawBossAuraFront`: Front-half 3D ribbons, orbiting shards/petals/notes/sparks,
 *     and foreground crossflashes passing cleanly in front while keeping the face readable.
 *
 * Strictly pure Canvas 2D: ZERO shadow-blur, ZERO canvas filter, ZERO em dash.
 */

import { ARENA_INK, drawGear, drawRadialGlow, drawStar4 } from './ArenaCommon.ts';

const TAU = Math.PI * 2;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function withAlpha(c: CanvasRenderingContext2D, mul: number, fn: () => void): void {
  if (mul <= 0.003) return;
  const prev = c.globalAlpha;
  c.globalAlpha = prev * mul;
  fn();
  c.globalAlpha = prev;
}

/**
 * Smoothly fades foreground motes/notes/petals if they drift across the villain's face zone
 * around (0, -136) so facial expressions stay 100% readable with zero abrupt pop-out.
 */
function faceClearanceAlpha(px: number, py: number): number {
  const dx = px / 54;
  const dy = (py + 136) / 38;
  const d2 = dx * dx + dy * dy;
  if (d2 >= 1.6) return 1;
  return clamp01((d2 - 0.35) / 1.25);
}

/**
 * Theatrical dark rim vignette + colored backlight behind the boss silhouette
 * so every villain pops cleanly against bright or complex 6-layer arenas.
 */
function drawContrastVignette(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  darkR: number,
  glowR: number,
  darkRgba: string,
  glowCore: string,
  glowMid: string,
): void {
  drawRadialGlow(c, cx, cy, glowR * 0.14, glowR, glowCore, 'rgba(0, 0, 0, 0)');
  const g = c.createRadialGradient(cx, cy, darkR * 0.12, cx, cy, darkR);
  g.addColorStop(0, darkRgba);
  g.addColorStop(0.62, glowMid);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, darkR, 0, TAU);
  c.fill();
}

function drawPerspectiveRing(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  strokeStyle: string,
  lineWidth: number,
  dash?: number[],
): void {
  c.save();
  c.strokeStyle = strokeStyle;
  c.lineWidth = lineWidth;
  if (dash && dash.length > 0) c.setLineDash(dash);
  c.beginPath();
  c.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU);
  c.stroke();
  c.restore();
}

interface HelicalRibbonOpts {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  turns: number;
  riseTotal: number;
  phase: number;
  tiltRad: number;
  half: 'back' | 'front';
  outerColor: string;
  innerColor: string;
  outerWidth: number;
  innerWidth: number;
  steps?: number;
}

/**
 * Renders either the back half (sin < 0) or front half (sin >= 0) of a smooth 3D
 * spiraling ribbon wrapping around the boss in true depth order.
 */
function draw3DHelicalRibbonHalf(c: CanvasRenderingContext2D, o: HelicalRibbonOpts): void {
  const steps = o.steps ?? 56;
  const totalAngle = o.turns * TAU;
  const cosT = Math.cos(o.tiltRad);
  const sinT = Math.sin(o.tiltRad);

  const sample = (i: number) => {
    const f = i / steps;
    const ang = o.phase + f * totalAngle;
    const lx = Math.cos(ang) * o.rx * (0.86 + 0.16 * Math.sin(f * Math.PI));
    const ly = Math.sin(ang) * o.ry + (0.5 - f) * o.riseTotal;
    const px = o.cx + lx * cosT - ly * sinT;
    const py = o.cy + lx * sinT + ly * cosT;
    const depth = Math.sin(ang);
    const taper = Math.sin(f * Math.PI);
    return { x: px, y: py, depth, taper };
  };

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < steps; i++) {
    const p0 = sample(i);
    const p1 = sample(i + 1);
    const midDepth = (p0.depth + p1.depth) * 0.5;
    const isFront = midDepth >= 0;
    if ((o.half === 'front') !== isFront) continue;
    const taper = Math.max(0.08, (p0.taper + p1.taper) * 0.5);
    const depthBoost = isFront ? 0.85 + midDepth * 0.25 : 0.45 + (1 + midDepth) * 0.25;

    c.strokeStyle = o.outerColor;
    c.lineWidth = Math.max(0.8, o.outerWidth * taper * depthBoost);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();

    c.strokeStyle = o.innerColor;
    c.lineWidth = Math.max(0.5, o.innerWidth * taper * depthBoost);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();
  }
  c.restore();
}

/**
 * Faceted crystal/prism shard with crisp bevel specular highlight.
 */
function drawFacetedShard(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  colLight: string,
  colMid: string,
  colDark: string,
  strokeCol = ARENA_INK,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);

  // Left lit facet
  c.fillStyle = colLight;
  c.beginPath();
  c.moveTo(0, -r * 1.45);
  c.lineTo(-r * 0.62, -r * 0.12);
  c.lineTo(0, r * 1.15);
  c.closePath();
  c.fill();

  // Right shadow facet
  c.fillStyle = colDark;
  c.beginPath();
  c.moveTo(0, -r * 1.45);
  c.lineTo(r * 0.58, 0.05 * r);
  c.lineTo(0, r * 1.15);
  c.closePath();
  c.fill();

  // Central gleaming facet
  c.fillStyle = colMid;
  c.beginPath();
  c.moveTo(0, -r * 1.12);
  c.lineTo(-r * 0.26, -r * 0.05);
  c.lineTo(0, r * 0.85);
  c.lineTo(r * 0.24, 0.04 * r);
  c.closePath();
  c.fill();

  // Crisp silhouette ink + bright central ridge
  c.strokeStyle = strokeCol;
  c.lineWidth = 1.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -r * 1.45);
  c.lineTo(r * 0.58, 0.05 * r);
  c.lineTo(0, r * 1.15);
  c.lineTo(-r * 0.62, -r * 0.12);
  c.closePath();
  c.stroke();

  c.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(0, -r * 1.25);
  c.lineTo(-r * 0.08, r * 0.45);
  c.stroke();
  c.restore();
}

/**
 * Procedural dual-layer lightning bolt (deterministic jitter, crisp at 60 FPS).
 */
function drawLightningArc(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  amp: number,
  outerColor: string,
  coreColor: string,
  widthScale = 1,
): void {
  const segs = 7;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const pts: Array<[number, number]> = [[x0, y0]];
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const env = Math.sin(u * Math.PI);
    const jitter = Math.sin(seed * 17.3 + i * 9.7) * 0.65 + Math.cos(seed * 31.1 - i * 13.3) * 0.35;
    pts.push([x0 + dx * u + nx * jitter * amp * env, y0 + dy * u + ny * jitter * amp * env]);
  }
  pts.push([x1, y1]);

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  c.strokeStyle = outerColor;
  c.lineWidth = 5.4 * widthScale;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();

  c.strokeStyle = coreColor;
  c.lineWidth = 2.0 * widthScale;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();
  c.restore();
}

/**
 * Vector musical note (single eighth or beamed double eighth) that never depends on fonts.
 */
function drawVectorMusicNote(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  isDouble: boolean,
  fill: string,
  highlight: string,
): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  c.lineCap = 'round';
  c.lineJoin = 'round';

  if (isDouble) {
    const dx = size * 0.92;
    const stemH = size * 1.45;
    // Two tilted noteheads
    c.beginPath();
    c.ellipse(-dx * 0.5, 0, size * 0.36, size * 0.25, -0.35, 0, TAU);
    c.ellipse(dx * 0.5, -size * 0.16, size * 0.36, size * 0.25, -0.35, 0, TAU);
    c.fill();
    // Stems
    c.lineWidth = Math.max(1.5, size * 0.14);
    c.beginPath();
    c.moveTo(-dx * 0.5 + size * 0.3, -size * 0.05);
    c.lineTo(-dx * 0.5 + size * 0.3, -stemH);
    c.moveTo(dx * 0.5 + size * 0.3, -size * 0.2);
    c.lineTo(dx * 0.5 + size * 0.3, -stemH - size * 0.18);
    c.stroke();
    // Double beam
    c.lineWidth = Math.max(2.2, size * 0.22);
    c.beginPath();
    c.moveTo(-dx * 0.5 + size * 0.3, -stemH);
    c.lineTo(dx * 0.5 + size * 0.3, -stemH - size * 0.18);
    c.stroke();
  } else {
    const stemH = size * 1.5;
    c.beginPath();
    c.ellipse(0, 0, size * 0.38, size * 0.26, -0.35, 0, TAU);
    c.fill();
    c.lineWidth = Math.max(1.5, size * 0.15);
    c.beginPath();
    c.moveTo(size * 0.32, -size * 0.05);
    c.lineTo(size * 0.32, -stemH);
    c.quadraticCurveTo(size * 0.95, -stemH + size * 0.35, size * 0.72, -stemH + size * 0.85);
    c.stroke();
  }

  c.fillStyle = highlight;
  c.beginPath();
  c.arc(isDouble ? -size * 0.52 : -size * 0.08, -size * 0.06, size * 0.11, 0, TAU);
  c.fill();
  c.restore();
}

function drawMapleLeaf(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
  veinColor: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = fill;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0, r * 0.65);
  c.lineTo(-r * 0.16, r * 0.35);
  c.lineTo(-r * 0.78, r * 0.42);
  c.lineTo(-r * 0.52, r * 0.05);
  c.lineTo(-r * 0.96, -r * 0.18);
  c.lineTo(-r * 0.44, -r * 0.28);
  c.lineTo(-r * 0.54, -r * 0.68);
  c.lineTo(-r * 0.18, -r * 0.48);
  c.lineTo(0, -r * 1.05);
  c.lineTo(r * 0.18, -r * 0.48);
  c.lineTo(r * 0.54, -r * 0.68);
  c.lineTo(r * 0.44, -r * 0.28);
  c.lineTo(r * 0.96, -r * 0.18);
  c.lineTo(r * 0.52, r * 0.05);
  c.lineTo(r * 0.78, r * 0.42);
  c.lineTo(r * 0.16, r * 0.35);
  c.closePath();
  c.fill();
  c.stroke();

  c.strokeStyle = veinColor;
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(0, r * 0.88);
  c.lineTo(0, -r * 0.72);
  c.moveTo(0, r * 0.1);
  c.lineTo(-r * 0.62, -r * 0.15);
  c.moveTo(0, r * 0.1);
  c.lineTo(r * 0.62, -r * 0.15);
  c.stroke();
  c.restore();
}

function drawOrigamiDart(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  heading: number,
  colLight: string,
  colMid: string,
  colDark: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(heading);

  // Upper wing
  c.fillStyle = colLight;
  c.beginPath();
  c.moveTo(size * 1.35, 0);
  c.lineTo(-size * 0.95, -size * 0.78);
  c.lineTo(-size * 0.52, -size * 0.1);
  c.closePath();
  c.fill();

  // Inner fold crease
  c.fillStyle = colDark;
  c.beginPath();
  c.moveTo(size * 1.35, 0);
  c.lineTo(-size * 0.52, -size * 0.1);
  c.lineTo(-size * 0.68, size * 0.26);
  c.closePath();
  c.fill();

  // Lower wing
  c.fillStyle = colMid;
  c.beginPath();
  c.moveTo(size * 1.35, 0);
  c.lineTo(-size * 0.52, size * 0.08);
  c.lineTo(-size * 0.92, size * 0.72);
  c.closePath();
  c.fill();

  // Crisp cyan luminous edge
  c.strokeStyle = 'rgba(215, 250, 255, 0.92)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-size * 0.95, -size * 0.78);
  c.lineTo(size * 1.35, 0);
  c.lineTo(-size * 0.92, size * 0.72);
  c.stroke();
  c.restore();
}

function drawBlossomPetal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  colOuter: string,
  colInner: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const g = c.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, colInner);
  g.addColorStop(1, colOuter);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -r * 1.05);
  c.bezierCurveTo(r * 0.78, -r * 0.65, r * 0.72, r * 0.62, 0, r * 0.95);
  c.bezierCurveTo(-r * 0.72, r * 0.62, -r * 0.78, -r * 0.65, 0, -r * 1.05);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255, 244, 196, 0.75)';
  c.lineWidth = 1.0;
  c.stroke();
  c.restore();
}

// ============================================================================
// 1. quad_sentinel (Ironbark Vex - Evil Wooden Train)
// ============================================================================

function drawQuadSentinelBack(c: CanvasRenderingContext2D, t: number): void {
  const pulse = 0.92 + 0.08 * Math.sin(t * 3.1);

  // Dark firebox rim contrast + glowing locomotive furnace radiance
  drawContrastVignette(
    c,
    0,
    -102,
    132,
    166 * pulse,
    'rgba(24, 8, 8, 0.44)',
    'rgba(255, 92, 32, 0.44)',
    'rgba(220, 48, 18, 0.22)',
  );

  // Secondary golden-orange boiler heat bloom
  drawRadialGlow(
    c,
    0,
    -84,
    12,
    112 * pulse,
    'rgba(255, 190, 74, 0.40)',
    'rgba(255, 68, 16, 0)',
  );

  // Perspective rotating brass railway turntable seal under wheels
  c.save();
  c.translate(0, 5);
  drawRadialGlow(c, 0, 0, 14, 134, 'rgba(255, 118, 36, 0.34)', 'rgba(255, 64, 14, 0)');

  // Outer brass rail rim + sleepers rotating in perspective
  drawPerspectiveRing(c, 0, 0, 122, 33, 'rgba(244, 186, 78, 0.82)', 3.0);
  drawPerspectiveRing(c, 0, 0, 110, 29.5, 'rgba(130, 62, 24, 0.78)', 2.2);
  drawPerspectiveRing(c, 0, 0, 76, 20.5, 'rgba(255, 148, 56, 0.62)', 1.8, [9, 6]);

  const turnRot = t * 0.42;
  const sleepers = 16;
  for (let i = 0; i < sleepers; i++) {
    const a = turnRot + (i * TAU) / sleepers;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    c.strokeStyle = i % 2 === 0 ? 'rgba(255, 206, 108, 0.78)' : 'rgba(210, 116, 48, 0.58)';
    c.lineWidth = i % 4 === 0 ? 3.2 : 2.0;
    c.beginPath();
    c.moveTo(ca * 104, sa * 28);
    c.lineTo(ca * 126, sa * 34);
    c.stroke();
  }

  // Rotating turntable bridge girder rails crossing the pit
  for (let k = 0; k < 2; k++) {
    const a = turnRot + k * Math.PI * 0.5;
    c.strokeStyle = 'rgba(255, 214, 120, 0.52)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-Math.cos(a) * 108, -Math.sin(a) * 29);
    c.lineTo(Math.cos(a) * 108, Math.sin(a) * 29);
    c.stroke();
  }

  // Glowing [a] and [b] bisection bracket arcs hugging left & right rim
  const bracketPulse = 0.74 + 0.26 * Math.sin(t * 2.6);
  const drawBracketArc = (side: -1 | 1, label: string) => {
    const startA = side === -1 ? Math.PI * 0.68 : -Math.PI * 0.32;
    const endA = side === -1 ? Math.PI * 1.32 : Math.PI * 0.32;
    c.save();
    c.strokeStyle = `rgba(255, 218, 112, ${(0.88 * bracketPulse).toFixed(2)})`;
    c.lineWidth = 4.2;
    c.beginPath();
    c.ellipse(0, 0, 134, 37, 0, startA, endA);
    c.stroke();

    // Crisp square bracket end-hooks
    for (const endAng of [startA, endA]) {
      const ex = Math.cos(endAng) * 134;
      const ey = Math.sin(endAng) * 37;
      const ix = Math.cos(endAng) * 121;
      const iy = Math.sin(endAng) * 33;
      c.beginPath();
      c.moveTo(ex, ey);
      c.lineTo(ix, iy);
      c.stroke();
    }

    // Small brass medallion tag [a] / [b]
    const tx = side * 144;
    const ty = 0;
    c.fillStyle = 'rgba(42, 14, 12, 0.86)';
    c.strokeStyle = '#ffd066';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(tx - 15, ty - 11, 30, 22, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffe9a6';
    c.font = '800 12px "Fredoka", "Segoe UI", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, tx, ty + 0.5);
    c.restore();
  };
  drawBracketArc(-1, '[a]');
  drawBracketArc(1, '[b]');
  c.restore();

  // Billowing golden-edged steam puffs rising behind his chimney
  for (let i = 0; i < 6; i++) {
    const cycle = (t * 0.42 + i / 6) % 1;
    const sx = -18 + Math.sin(cycle * 4.5 + i * 1.4) * 26 + cycle * 38;
    const sy = -168 - cycle * 88;
    const sr = 18 + cycle * 28;
    const fade = Math.sin(cycle * Math.PI);
    withAlpha(c, fade * 0.62, () => {
      const sg = c.createRadialGradient(sx - sr * 0.25, sy - sr * 0.3, sr * 0.1, sx, sy, sr);
      sg.addColorStop(0, 'rgba(255, 246, 222, 0.88)');
      sg.addColorStop(0.62, 'rgba(255, 204, 132, 0.48)');
      sg.addColorStop(1, 'rgba(255, 112, 42, 0)');
      c.fillStyle = sg;
      c.beginPath();
      c.arc(sx, sy, sr, 0, TAU);
      c.fill();

      // Golden rim arc on upper edge of steam puff
      c.strokeStyle = 'rgba(255, 226, 134, 0.72)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(sx, sy, sr * 0.74, Math.PI * 1.12, Math.PI * 1.84);
      c.stroke();
    });
  }
}

function drawQuadSentinelFront(c: CanvasRenderingContext2D, t: number): void {
  // Swirling glowing coal embers & dark-iron spark trails curving around cowcatcher
  for (let i = 0; i < 11; i++) {
    const phase = (t * 0.92 + i * 0.37) % 1;
    const ang = -0.35 + phase * Math.PI * 1.35 + (i % 3) * 0.14;
    if (Math.sin(ang) < -0.1) continue;
    const rx = 82 + (i % 4) * 14;
    const ry = 22 + (i % 3) * 6;
    const ex = Math.cos(ang) * rx;
    const ey = -18 - phase * 42 + Math.sin(ang) * ry;
    const prevAng = ang - 0.18;
    const px = Math.cos(prevAng) * rx;
    const py = -18 - Math.max(0, phase - 0.04) * 42 + Math.sin(prevAng) * ry;
    const fade = Math.sin(phase * Math.PI);

    withAlpha(c, fade * 0.92, () => {
      // Dark-iron smoke-spark trail + hot orange streak
      c.strokeStyle = 'rgba(46, 18, 12, 0.62)';
      c.lineWidth = 4.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(ex, ey);
      c.stroke();

      c.strokeStyle = i % 2 === 0 ? 'rgba(255, 126, 36, 0.92)' : 'rgba(255, 206, 84, 0.92)';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo((px + ex) * 0.5, (py + ey) * 0.5);
      c.lineTo(ex, ey);
      c.stroke();

      // Glowing ember head
      drawRadialGlow(c, ex, ey, 0.8, 7.5, 'rgba(255, 240, 178, 0.95)', 'rgba(255, 76, 18, 0)');
    });
  }

  // Subtle orange furnace rim glints flanking the lower boiler (leaving face clean)
  const glintA = 0.55 + 0.45 * Math.sin(t * 4.2);
  withAlpha(c, glintA, () => {
    drawStar4(c, -74, -68, 9.5, '#ffd778');
    drawStar4(c, 78, -52, 8.5, '#ff9a3c');
    drawStar4(c, -52, -16, 6.5, '#ffe7a4');
  });
}

// ============================================================================
// 2. exp_root (Jenderal Valen - Wooden Nutcracker General)
// ============================================================================

function drawExpRootBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -132;
  const pulse = 0.93 + 0.07 * Math.sin(t * 2.4);

  drawContrastVignette(
    c,
    0,
    -112,
    132,
    168 * pulse,
    'rgba(32, 6, 16, 0.46)',
    'rgba(255, 204, 78, 0.36)',
    'rgba(204, 34, 62, 0.22)',
  );

  // Subtle royal scarlet & brass floor command ring
  drawPerspectiveRing(c, 0, 5, 114, 30, 'rgba(255, 209, 92, 0.72)', 2.4);
  drawPerspectiveRing(c, 0, 5, 92, 24, 'rgba(224, 44, 70, 0.62)', 2.0, [10, 6]);

  // Radiating royal scarlet-and-gold command pulse rings
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.48 + i / 3) % 1;
    const r = 64 + p * 98;
    const fade = (1 - p) * (1 - p);
    withAlpha(c, fade * 0.76, () => {
      c.strokeStyle = i % 2 === 0 ? '#ffd86b' : '#f03854';
      c.lineWidth = 3.2 - p * 1.8;
      c.beginPath();
      c.arc(0, cy + 12, r, 0, TAU);
      c.stroke();
    });
  }

  // Grand rotating golden grandfather-clock Roman-tick halo behind shoulders
  c.save();
  c.translate(0, cy);

  // Soft ivory-gold clock glow core
  drawRadialGlow(c, 0, 0, 24, 118, 'rgba(255, 224, 126, 0.34)', 'rgba(224, 42, 68, 0)');

  // Outer brass bezel + inner scarlet filigree ring
  const dialR = 104;
  c.strokeStyle = '#ffd562';
  c.lineWidth = 5.2;
  c.beginPath();
  c.arc(0, 0, dialR, 0, TAU);
  c.stroke();

  c.strokeStyle = '#d42642';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(0, 0, dialR - 8, 0, TAU);
  c.stroke();

  c.strokeStyle = 'rgba(255, 224, 128, 0.75)';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(0, 0, dialR - 22, 0, TAU);
  c.stroke();

  // Slowly rotating decorative Roman-tick outer chapter ring
  c.save();
  c.rotate(t * 0.16);
  for (let i = 0; i < 60; i++) {
    const a = (i * TAU) / 60;
    const isHour = i % 5 === 0;
    const rIn = isHour ? dialR - 17 : dialR - 11;
    const rOut = dialR - 4;
    c.strokeStyle = isHour ? '#fff0b2' : 'rgba(255, 206, 98, 0.56)';
    c.lineWidth = isHour ? 2.6 : 1.1;
    c.beginPath();
    c.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    c.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    c.stroke();
  }

  // Crisp Roman cardinal markers (XII, III, VI, IX) around the bezel
  const numerals: Array<[number, string]> = [
    [-Math.PI * 0.5, 'XII'],
    [0, 'III'],
    [Math.PI * 0.5, 'VI'],
    [Math.PI, 'IX'],
  ];
  c.fillStyle = '#fff5cc';
  c.font = '800 13px "Georgia", serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [ang, txt] of numerals) {
    c.save();
    c.translate(Math.cos(ang) * (dialR + 13), Math.sin(ang) * (dialR + 13));
    c.rotate(ang + Math.PI * 0.5);
    c.fillText(txt, 0, 0);
    c.restore();
  }
  c.restore();

  // Sweeping golden clock hands (hour hand + ticking minute hand)
  const drawClockHand = (angle: number, length: number, width: number, color: string) => {
    c.save();
    c.rotate(angle);
    c.fillStyle = color;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-width, 10);
    c.lineTo(-width * 0.55, -length * 0.72);
    c.lineTo(-width * 1.35, -length * 0.78);
    c.lineTo(0, -length);
    c.lineTo(width * 1.35, -length * 0.78);
    c.lineTo(width * 0.55, -length * 0.72);
    c.lineTo(width, 10);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  };
  drawClockHand(t * 0.28 + 0.55, dialR * 0.64, 4.2, '#ffcf54');
  drawClockHand(t * 1.45 - 0.8, dialR * 0.90, 2.8, '#fff2bc');
  c.restore();
}

function drawExpRootFront(c: CanvasRenderingContext2D, t: number): void {
  // Crisp scarlet-and-gold tempo chevrons sweeping past his lower uniform
  for (let i = 0; i < 4; i++) {
    const cycle = (t * 0.85 + i * 0.25) % 1;
    const xPos = -108 + cycle * 216;
    const yPos = -34 - Math.sin(cycle * Math.PI) * 20;
    const fade = Math.sin(cycle * Math.PI);
    withAlpha(c, fade * 0.88, () => {
      c.save();
      c.translate(xPos, yPos);
      // Scarlet chevron body
      c.strokeStyle = '#e82948';
      c.lineWidth = 5.4;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-10, -10);
      c.lineTo(6, 0);
      c.lineTo(-10, 10);
      c.stroke();

      // Gold trim core
      c.strokeStyle = '#ffe078';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-10, -10);
      c.lineTo(6, 0);
      c.lineTo(-10, 10);
      c.stroke();
      c.restore();
    });
  }

  // Orbiting shimmering golden epaulette star-tassel sparks around outer flanks
  for (let i = 0; i < 6; i++) {
    const a = t * 1.55 + (i * TAU) / 6;
    if (Math.sin(a) < 0) continue;
    const sx = Math.cos(a) * 98;
    const sy = -74 + Math.sin(a) * 26 + Math.sin(t * 3 + i) * 5;
    const depth = 0.65 + 0.35 * Math.sin(a);
    withAlpha(c, depth, () => {
      // Delicate golden tassel strands trailing downward
      c.strokeStyle = 'rgba(255, 214, 96, 0.72)';
      c.lineWidth = 1.4;
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.moveTo(sx + k * 2.2, sy + 2);
        c.lineTo(sx + k * 3.8, sy + 14 + Math.abs(k) * 2);
        c.stroke();
      }
      drawStar4(c, sx, sy, 8.5 * depth, '#fff2b0');
    });
  }
}

// ============================================================================
// 3. cubic_anomaly (Zephyrion IX - Origami Paper Airplane Baron)
// ============================================================================

function sampleCubicOrigamiOrbit(t: number, idx: number): {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
} {
  const u = t * 1.25 + (idx * TAU) / 4;
  // Cubic S-curve Lissajous loop wrapping wide around wings & lower fuselage
  const x = Math.cos(u) * 114;
  const y = -94 + Math.sin(u) * 34 + Math.sin(u * 2) * 22;
  const vx = -Math.sin(u) * 114;
  const vy = Math.cos(u) * 34 + Math.cos(u * 2) * 44;
  const depth = Math.sin(u);
  return { x, y, vx, vy, depth };
}

function drawCubicAnomalyBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -114;
  drawContrastVignette(
    c,
    0,
    cy,
    126,
    166,
    'rgba(10, 24, 52, 0.42)',
    'rgba(116, 232, 255, 0.40)',
    'rgba(46, 152, 244, 0.22)',
  );

  // Translucent sky-blue wind vortex behind his wings
  c.save();
  c.translate(0, cy);
  for (let arm = 0; arm < 3; arm++) {
    const baseA = t * 1.4 + (arm * TAU) / 3;
    c.strokeStyle = arm % 2 === 0 ? 'rgba(130, 238, 255, 0.46)' : 'rgba(232, 248, 255, 0.40)';
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    c.beginPath();
    for (let s = 0; s <= 24; s++) {
      const f = s / 24;
      const a = baseA + f * 3.1;
      const r = 20 + f * 102;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.72;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();

  // Sweeping sky-cyan & silver aerodynamic sonic-slipstream rings
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.65 + i / 3) % 1;
    const rx = 58 + p * 86;
    const ry = 22 + p * 34;
    const fade = Math.sin(p * Math.PI);
    withAlpha(c, fade * 0.78, () => {
      c.save();
      c.translate(0, cy + 12);
      c.rotate(-0.22);
      c.strokeStyle = i % 2 === 0 ? '#76ecff' : '#eef9ff';
      c.lineWidth = 2.8 - p * 1.4;
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      c.stroke();
      c.restore();
    });
  }

  // Back-half of twin helical aerodynamic windstream ribbons
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -98,
    rx: 108,
    ry: 28,
    turns: 1.4,
    riseTotal: 145,
    phase: t * 1.85,
    tiltRad: -0.22,
    half: 'back',
    outerColor: 'rgba(92, 224, 255, 0.52)',
    innerColor: 'rgba(240, 252, 255, 0.76)',
    outerWidth: 9.5,
    innerWidth: 3.0,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -92,
    rx: 94,
    ry: 24,
    turns: 1.35,
    riseTotal: 132,
    phase: t * 1.85 + Math.PI,
    tiltRad: 0.18,
    half: 'back',
    outerColor: 'rgba(180, 232, 255, 0.44)',
    innerColor: 'rgba(255, 255, 255, 0.68)',
    outerWidth: 7.5,
    innerWidth: 2.2,
  });

  // Back-half of orbiting origami paper darts
  for (let i = 0; i < 4; i++) {
    const o = sampleCubicOrigamiOrbit(t, i);
    if (o.depth >= 0) continue;
    withAlpha(c, 0.62, () => {
      drawOrigamiDart(c, o.x, o.y, 11.5, Math.atan2(o.vy, o.vx), '#e6faff', '#8ee6ff', '#3a9fd8');
    });
  }
}

function drawCubicAnomalyFront(c: CanvasRenderingContext2D, t: number): void {
  // Front-half of twin calligraphic aerodynamic windstream ribbons
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -98,
    rx: 108,
    ry: 28,
    turns: 1.4,
    riseTotal: 145,
    phase: t * 1.85,
    tiltRad: -0.22,
    half: 'front',
    outerColor: 'rgba(92, 224, 255, 0.62)',
    innerColor: 'rgba(245, 253, 255, 0.94)',
    outerWidth: 10.5,
    innerWidth: 3.4,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -92,
    rx: 94,
    ry: 24,
    turns: 1.35,
    riseTotal: 132,
    phase: t * 1.85 + Math.PI,
    tiltRad: 0.18,
    half: 'front',
    outerColor: 'rgba(176, 235, 255, 0.56)',
    innerColor: 'rgba(255, 255, 255, 0.88)',
    outerWidth: 8.2,
    innerWidth: 2.6,
  });

  // 4 miniature folded glowing origami paper darts gliding along cubic S-curve orbit in front
  for (let i = 0; i < 4; i++) {
    const o = sampleCubicOrigamiOrbit(t, i);
    if (o.depth < 0) continue;
    const prev = sampleCubicOrigamiOrbit(t - 0.12, i);
    const s = 12.5 + o.depth * 3.8;

    // Luminous slipstream trail behind dart
    c.strokeStyle = 'rgba(130, 238, 255, 0.64)';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(prev.x, prev.y);
    c.lineTo(o.x, o.y);
    c.stroke();

    drawRadialGlow(c, o.x, o.y, 1, s * 1.4, 'rgba(154, 242, 255, 0.48)', 'rgba(100, 210, 255, 0)');
    drawOrigamiDart(c, o.x, o.y, s, Math.atan2(o.vy, o.vx), '#ffffff', '#94ecff', '#2c92d8');
  }
}

// ============================================================================
// 4. harmonic_resonator (Mekatron Kael - Clockwork Tesla Robot)
// ============================================================================

function drawHarmonicWaveRing(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  harmonic: number,
  amp: number,
  phase: number,
  strokeStyle: string,
  lineWidth: number,
): void {
  const segs = 72;
  c.save();
  c.strokeStyle = strokeStyle;
  c.lineWidth = lineWidth;
  c.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i * TAU) / segs;
    const r = baseR + Math.sin(a * harmonic + phase) * amp;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.stroke();
  c.restore();
}

function drawHarmonicResonatorBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -114;

  drawContrastVignette(
    c,
    0,
    cy,
    132,
    168,
    'rgba(8, 16, 40, 0.48)',
    'rgba(74, 238, 255, 0.42)',
    'rgba(48, 130, 220, 0.24)',
  );

  // Perspective brass gear ground seal under his feet
  c.save();
  c.translate(0, 6);
  c.scale(1, 0.29);
  drawGear(
    c,
    0,
    0,
    118,
    16,
    t * 0.45,
    'rgba(222, 164, 66, 0.78)',
    'rgba(58, 114, 152, 0.62)',
    'rgba(96, 242, 255, 0.85)',
    'rgba(255, 224, 132, 0.88)',
  );
  c.restore();
  drawPerspectiveRing(c, 0, 6, 128, 36, 'rgba(98, 242, 255, 0.76)', 2.2, [12, 6]);

  // Twin counter-rotating glowing cyan-and-brass giant cogwheel halos behind his torso
  withAlpha(c, 0.86, () => {
    drawGear(
      c,
      -46,
      -138,
      74,
      12,
      t * 0.58,
      '#d99f3c',
      '#1e496b',
      '#6ef4ff',
      '#7ef4ff',
    );
    drawGear(
      c,
      50,
      -104,
      62,
      10,
      -t * 0.70 + 0.28,
      '#eab54d',
      '#1a3d5c',
      '#ffe178',
      '#84f6ff',
    );
  });

  // Pulsing 3-harmonic concentric cyan wave-shield rings
  const breathe = Math.sin(t * 2.8) * 3.5;
  drawHarmonicWaveRing(c, 0, cy, 86 + breathe, 3, 5.5, t * 2.4, 'rgba(116, 246, 255, 0.84)', 2.4);
  drawHarmonicWaveRing(c, 0, cy, 108 - breathe * 0.8, 4, 6.2, -t * 1.9, 'rgba(72, 212, 255, 0.62)', 2.0);
  drawHarmonicWaveRing(c, 0, cy, 128 + breathe * 0.6, 6, 4.5, t * 1.5, 'rgba(255, 214, 102, 0.52)', 1.7);
}

function drawHarmonicResonatorFront(c: CanvasRenderingContext2D, t: number): void {
  // Quantize lightning tick slightly so arcs crackle authentically without muddy blur
  const tick = Math.floor(t * 12);

  // Crackling dual-layer electric blue-and-gold Tesla lightning arcs around outer body & wind-up key
  drawLightningArc(c, -88, -144, -64, -56, tick + 1.1, 13, 'rgba(54, 214, 255, 0.72)', '#f2ffff', 1.0);
  drawLightningArc(c, 66, -152, 96, -78, tick + 3.7, 14, 'rgba(255, 200, 74, 0.68)', '#fff6cc', 0.92);
  drawLightningArc(c, -74, -42, 74, -24, tick + 5.9, 11, 'rgba(72, 236, 255, 0.76)', '#ffffff', 0.95);
  drawLightningArc(c, 74, -124, 92, -168, tick + 8.3, 10, 'rgba(92, 240, 255, 0.66)', '#ffe694', 0.85);

  // Bright cyan & gold spark motes orbiting around his flanks & key
  for (let i = 0; i < 8; i++) {
    const a = t * 2.2 + (i * TAU) / 8;
    if (Math.sin(a) < -0.15) continue;
    const sx = Math.cos(a) * (88 + (i % 3) * 12);
    const sy = -76 + Math.sin(a * 2) * 38;
    const r = 5.5 + 3.5 * Math.abs(Math.sin(t * 5 + i));
    drawRadialGlow(c, sx, sy, 1, r * 2.1, 'rgba(116, 248, 255, 0.55)', 'rgba(60, 210, 255, 0)');
    drawStar4(c, sx, sy, r, i % 3 === 0 ? '#ffe588' : '#e4ffff');
  }
}

// ============================================================================
// 5. trig_root (El Solario - Dancing Terracotta Pot Cactus)
// ============================================================================

function drawTrigRootBack(c: CanvasRenderingContext2D, t: number): void {
  const pulse = 0.94 + 0.06 * Math.sin(t * 2.6);

  drawContrastVignette(
    c,
    0,
    -112,
    132,
    168 * pulse,
    'rgba(44, 14, 8, 0.44)',
    'rgba(255, 198, 72, 0.44)',
    'rgba(232, 98, 44, 0.24)',
  );

  // Perspective golden sun-disc floor glow under his terracotta pot
  c.save();
  c.translate(0, 6);
  drawRadialGlow(c, 0, 0, 12, 136, 'rgba(255, 194, 68, 0.44)', 'rgba(240, 106, 38, 0)');
  drawPerspectiveRing(c, 0, 0, 118, 32, 'rgba(255, 214, 92, 0.82)', 2.8);
  drawPerspectiveRing(c, 0, 0, 88, 23, 'rgba(245, 124, 58, 0.72)', 2.0, [8, 6]);
  for (let i = 0; i < 12; i++) {
    const a = t * 0.32 + (i * TAU) / 12;
    c.strokeStyle = 'rgba(255, 224, 118, 0.64)';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(Math.cos(a) * 90, Math.sin(a) * 24);
    c.lineTo(Math.cos(a) * 116, Math.sin(a) * 31);
    c.stroke();
  }
  c.restore();

  // Warm terracotta-amber sunset heat-shimmer rings rising behind him
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.45 + i / 3) % 1;
    const ry = -34 - p * 145;
    const rx = 74 + Math.sin(p * Math.PI) * 34;
    const fade = Math.sin(p * Math.PI);
    withAlpha(c, fade * 0.56, () => {
      c.strokeStyle = i % 2 === 0 ? '#ffab48' : '#ff7b4a';
      c.lineWidth = 2.4;
      c.beginPath();
      for (let s = 0; s <= 24; s++) {
        const u = (s / 24) * 2 - 1;
        const wx = u * rx;
        const wy = ry + Math.sin(u * 5 + t * 4 + i * 2) * 4.5;
        if (s === 0) c.moveTo(wx, wy);
        else c.lineTo(wx, wy);
      }
      c.stroke();
    });
  }

  // Radiant rotating 12-ray Aztec-gold solar corona halo behind his head
  c.save();
  c.translate(0, -140);
  c.rotate(t * 0.26);
  drawRadialGlow(c, 0, 0, 18, 126, 'rgba(255, 214, 82, 0.46)', 'rgba(255, 118, 42, 0)');

  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    c.save();
    c.rotate(a);
    // Primary stepped Aztec ray
    c.fillStyle = i % 2 === 0 ? 'rgba(255, 216, 86, 0.88)' : 'rgba(255, 152, 62, 0.82)';
    c.strokeStyle = 'rgba(98, 28, 12, 0.72)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-7, -64);
    c.lineTo(-9, -86);
    c.lineTo(-4, -92);
    c.lineTo(0, -118);
    c.lineTo(4, -92);
    c.lineTo(9, -86);
    c.lineTo(7, -64);
    c.closePath();
    c.fill();
    c.stroke();

    // Alternating smaller diamond flame-ray between main rays
    c.rotate(TAU / 24);
    c.fillStyle = 'rgba(255, 240, 162, 0.82)';
    c.beginPath();
    c.moveTo(-4.5, -66);
    c.lineTo(0, -90);
    c.lineTo(4.5, -66);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Incised Aztec solar disc ring
  c.strokeStyle = '#ffe384';
  c.lineWidth = 4.2;
  c.beginPath();
  c.arc(0, 0, 66, 0, TAU);
  c.stroke();
  c.strokeStyle = '#ef6a36';
  c.lineWidth = 2.0;
  c.beginPath();
  c.arc(0, 0, 58, 0, TAU);
  c.stroke();
  c.restore();
}

function drawTrigRootFront(c: CanvasRenderingContext2D, t: number): void {
  // Continuous sinusoidal wave ribbon flowing in front of his terracotta pot
  const yBase = -38;
  const xSpan = 114;
  const amp = 16;

  c.save();
  c.lineCap = 'round';
  const traceSine = (phaseShift: number, yOff: number) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const sx = -xSpan + f * xSpan * 2;
      const sy = yBase + yOff + Math.sin(f * TAU * 1.4 - t * 2.8 + phaseShift) * amp * Math.sin(f * Math.PI);
      if (i === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
  };

  // Outer warm coral-gold glow ribbon
  traceSine(0, 0);
  c.strokeStyle = 'rgba(255, 134, 96, 0.48)';
  c.lineWidth = 10.5;
  c.stroke();

  // Crisp golden sinusoidal core
  traceSine(0, 0);
  c.strokeStyle = 'rgba(255, 232, 136, 0.90)';
  c.lineWidth = 3.0;
  c.stroke();

  // Secondary delicate phase-shifted coral wave thread
  traceSine(1.2, 5);
  c.strokeStyle = 'rgba(255, 110, 156, 0.68)';
  c.lineWidth = 2.0;
  c.stroke();
  c.restore();

  // Glowing coral-pink & golden cactus blossom petals dancing along the sine ribbon
  for (let i = 0; i < 8; i++) {
    const f = ((i / 8) + t * 0.18) % 1;
    const px = -xSpan + f * xSpan * 2;
    const py = yBase + Math.sin(f * TAU * 1.4 - t * 2.8) * amp * Math.sin(f * Math.PI);
    const fade = Math.sin(f * Math.PI);
    const isCoral = i % 2 === 0;
    withAlpha(c, fade * 0.94, () => {
      drawBlossomPetal(
        c,
        px,
        py - 4 + Math.cos(t * 3.4 + i) * 5,
        8.2 + (i % 3) * 1.5,
        t * 1.6 + i * 0.9,
        isCoral ? '#ff5d94' : '#ffba38',
        isCoral ? '#ffd6e6' : '#fff5bf',
      );
    });
  }

  // Tiny desert sun-glints near the pot rim & lower edges
  const sparkA = 0.55 + 0.45 * Math.sin(t * 3.6);
  withAlpha(c, sparkA, () => {
    drawStar4(c, -86, -54, 8.0, '#ffe896');
    drawStar4(c, 88, -46, 7.5, '#ff8eb4');
    drawStar4(c, 62, -12, 6.2, '#fff2bc');
  });
}

// ============================================================================
// 6. elite_fourier (ELITE: Baron Glacius - Snow Globe Lord)
// ============================================================================

function drawEliteFourierBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -118;

  // Icy sapphire contrast vignette & crystalline backlight
  drawContrastVignette(
    c,
    0,
    cy,
    136,
    174,
    'rgba(7, 18, 48, 0.50)',
    'rgba(96, 232, 255, 0.44)',
    'rgba(46, 118, 224, 0.24)',
  );

  // Shimmering undulating emerald-cyan-violet Polar Aurora Borealis crown ribbon behind dome
  c.save();
  const cols = 38;
  for (let i = 0; i < cols; i++) {
    const f = i / (cols - 1);
    const archX = (f - 0.5) * 268;
    const archBaseY = -148 - Math.sin(f * Math.PI) * 58 + Math.sin(f * 8.2 + t * 1.6) * 11;
    const curtainH = (42 + 28 * Math.sin(f * 5.4 - t * 2.1)) * Math.sin(f * Math.PI);
    if (curtainH < 4) continue;
    const shimmer = 0.46 + 0.36 * Math.sin(f * 13 + t * 2.8);
    const g = c.createLinearGradient(archX, archBaseY + 12, archX, archBaseY - curtainH);
    g.addColorStop(0, 'rgba(56, 248, 192, 0)');
    g.addColorStop(0.26, `rgba(60, 248, 198, ${(0.58 * shimmer).toFixed(2)})`);
    g.addColorStop(0.62, `rgba(110, 228, 255, ${(0.52 * shimmer).toFixed(2)})`);
    g.addColorStop(0.88, `rgba(174, 122, 255, ${(0.40 * shimmer).toFixed(2)})`);
    g.addColorStop(1, 'rgba(174, 122, 255, 0)');
    c.strokeStyle = g;
    c.lineWidth = 8.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(archX, archBaseY + 10);
    c.lineTo(archX + Math.sin(f * 4 + t) * 8, archBaseY - curtainH);
    c.stroke();
  }
  c.restore();

  // Rotating 6-point crystalline snowflake floor mandala under snow globe
  c.save();
  c.translate(0, 6);
  c.scale(1, 0.29);
  c.rotate(t * 0.24);
  drawRadialGlow(c, 0, 0, 12, 134, 'rgba(128, 242, 255, 0.38)', 'rgba(40, 140, 255, 0)');

  c.strokeStyle = 'rgba(218, 250, 255, 0.88)';
  c.lineWidth = 3.2;
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    c.save();
    c.rotate(a);
    // Main dendritic spoke
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -124);
    c.stroke();
    // V-branches along spoke
    for (const d of [48, 78, 102]) {
      const bLen = d === 78 ? 28 : 19;
      c.beginPath();
      c.moveTo(0, -d);
      c.lineTo(-bLen * 0.72, -d - bLen * 0.72);
      c.moveTo(0, -d);
      c.lineTo(bLen * 0.72, -d - bLen * 0.72);
      c.stroke();
    }
    c.restore();
  }

  // Concentric hexagonal frost mandala rings
  for (const hr of [58, 96, 124]) {
    c.strokeStyle = hr === 96 ? 'rgba(98, 245, 224, 0.74)' : 'rgba(196, 246, 255, 0.68)';
    c.lineWidth = hr === 124 ? 2.4 : 2.0;
    c.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i * TAU) / 6;
      const px = Math.cos(a) * hr;
      const py = Math.sin(a) * hr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }
  c.restore();

  // Back-half of 6 orbiting sharp faceted ice-crystal prism shards
  for (let i = 0; i < 6; i++) {
    const a = t * 0.92 + (i * TAU) / 6;
    if (Math.sin(a) >= 0) continue;
    const sx = Math.cos(a) * 116;
    const sy = -96 + Math.sin(a) * 28 + Math.sin(a * 2 + i) * 16;
    withAlpha(c, 0.56, () => {
      drawFacetedShard(c, sx, sy, 11, a + 0.4, '#e6fcff', '#7ce8ff', '#2b78c6');
    });
  }
}

function drawEliteFourierFront(c: CanvasRenderingContext2D, t: number): void {
  // 6 orbiting sharp faceted ice-crystal prism shards passing in 3D front-depth
  for (let i = 0; i < 6; i++) {
    const a = t * 0.92 + (i * TAU) / 6;
    if (Math.sin(a) < 0) continue;
    const depth = Math.sin(a);
    const sx = Math.cos(a) * 116;
    const sy = -76 + depth * 32 + Math.sin(a * 2 + i) * 14;
    const r = 11.5 + depth * 5.2;

    drawRadialGlow(c, sx, sy, 1, r * 1.9, 'rgba(148, 246, 255, 0.46)', 'rgba(80, 210, 255, 0)');
    drawFacetedShard(c, sx, sy, r, t * 0.9 + i * 1.1, '#ffffff', '#8af2ff', '#3184d8');
  }

  // Swirling polar diamond-dust blizzard sparkles
  for (let i = 0; i < 12; i++) {
    const u = (t * 0.55 + i * 0.29) % 1;
    const ang = u * TAU + i * 0.5;
    if (Math.sin(ang) < -0.15) continue;
    const px = Math.cos(ang) * (92 + (i % 4) * 13);
    const py = -168 + u * 164;
    const faceKeep = faceClearanceAlpha(px, py);
    const fade = Math.sin(u * Math.PI) * faceKeep;
    withAlpha(c, fade * 0.92, () => {
      drawStar4(c, px, py, 5.2 + (i % 3) * 2.1, i % 3 === 0 ? '#74ffd8' : '#f0fdff');
    });
  }
}

// ============================================================================
// 7. ode_swarm (Soraia Vosh - Nested Matryoshka Queen)
// ============================================================================

/**
 * Draws the iconic Russian Nesting Doll (Matryoshka) hourglass/babushka contour.
 */
function traceMatryoshkaSilhouette(c: CanvasRenderingContext2D, s: number): void {
  c.beginPath();
  c.moveTo(0, -182 * s);
  c.bezierCurveTo(44 * s, -182 * s, 58 * s, -148 * s, 50 * s, -118 * s);
  c.bezierCurveTo(68 * s, -96 * s, 78 * s, -48 * s, 64 * s, -4 * s);
  c.quadraticCurveTo(36 * s, 8 * s, 0, 8 * s);
  c.quadraticCurveTo(-36 * s, 8 * s, -64 * s, -4 * s);
  c.bezierCurveTo(-78 * s, -48 * s, -68 * s, -96 * s, -50 * s, -118 * s);
  c.bezierCurveTo(-58 * s, -148 * s, -44 * s, -182 * s, 0, -182 * s);
  c.closePath();
}

function drawOdeSwarmBack(c: CanvasRenderingContext2D, t: number): void {
  drawContrastVignette(
    c,
    0,
    -104,
    134,
    168,
    'rgba(38, 6, 12, 0.46)',
    'rgba(255, 168, 56, 0.42)',
    'rgba(218, 42, 62, 0.24)',
  );

  // Ornate Khokhloma golden-floral ground seal
  c.save();
  c.translate(0, 6);
  drawRadialGlow(c, 0, 0, 14, 134, 'rgba(255, 166, 52, 0.36)', 'rgba(214, 34, 52, 0)');
  drawPerspectiveRing(c, 0, 0, 120, 33, '#ffd056', 3.4);
  drawPerspectiveRing(c, 0, 0, 108, 29, '#e63044', 2.4);
  drawPerspectiveRing(c, 0, 0, 84, 22, 'rgba(255, 206, 86, 0.72)', 1.8, [10, 5]);

  // Rotating Khokhloma golden floral berry-scroll medallions around the rim
  const rot = t * 0.30;
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * TAU) / 8;
    const mx = Math.cos(a) * 108;
    const my = Math.sin(a) * 29;
    c.fillStyle = i % 2 === 0 ? '#ffd662' : '#ff5a44';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(mx, my, 7.5, 4.0, 0, 0, TAU);
    c.fill();
    c.stroke();

    // Decorative golden scroll vine between medallions
    const nextA = a + TAU / 16;
    c.strokeStyle = 'rgba(255, 214, 96, 0.78)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(mx, my);
    c.quadraticCurveTo(
      Math.cos(nextA) * 124,
      Math.sin(nextA) * 34,
      Math.cos(a + TAU / 8) * 108,
      Math.sin(a + TAU / 8) * 29,
    );
    c.stroke();
  }
  c.restore();

  // 3 rhythmic expanding golden-crimson "Russian Nesting Doll" silhouette echo-halos (ODE decay!)
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.42 + i / 3) % 1;
    const scaleEcho = 1.04 + p * 0.62;
    // Exponential ODE decay envelope
    const decayAlpha = Math.exp(-2.1 * p) * Math.min(1, p * 5 + 0.35);

    withAlpha(c, decayAlpha * 0.85, () => {
      c.save();
      c.translate(0, -10 * p);
      traceMatryoshkaSilhouette(c, scaleEcho);
      c.fillStyle = i % 2 === 0 ? 'rgba(232, 46, 68, 0.14)' : 'rgba(255, 182, 58, 0.14)';
      c.fill();
      c.strokeStyle = i % 2 === 0 ? '#ffd25a' : '#ff4d5a';
      c.lineWidth = 3.8 - p * 1.8;
      c.stroke();

      // Inner Khokhloma dashed gold filigree contour
      c.strokeStyle = 'rgba(255, 240, 174, 0.72)';
      c.lineWidth = 1.5;
      c.setLineDash([7, 7]);
      c.stroke();
      c.restore();
    });
  }

  // Back-half of maple leaf whirlwind
  for (let i = 0; i < 8; i++) {
    const a = t * 1.15 + (i * TAU) / 8;
    if (Math.sin(a) >= 0) continue;
    const lx = Math.cos(a) * 106;
    const ly = -72 + Math.sin(a) * 26 - ((i * 19 + t * 24) % 92);
    withAlpha(c, 0.56, () => {
      drawMapleLeaf(c, lx, ly, 9.5, t * 1.8 + i, i % 2 === 0 ? '#e83b44' : '#ff9832', '#ffe07e');
    });
  }
}

function drawOdeSwarmFront(c: CanvasRenderingContext2D, t: number): void {
  // Subtle warm golden silk wind wisp around lower skirt
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -48,
    rx: 96,
    ry: 22,
    turns: 1.0,
    riseTotal: 74,
    phase: t * 1.35,
    tiltRad: 0.08,
    half: 'front',
    outerColor: 'rgba(255, 152, 52, 0.44)',
    innerColor: 'rgba(255, 228, 128, 0.80)',
    outerWidth: 7.5,
    innerWidth: 2.2,
  });

  // Whirling scarlet, tangerine & gold autumn maple leaves spiraling around her lacquered dress
  const palette = ['#ef3248', '#ff7c2b', '#ffca44'];
  for (let i = 0; i < 9; i++) {
    const a = t * 1.15 + (i * TAU) / 9;
    if (Math.sin(a) < 0) continue;
    const depth = Math.sin(a);
    const cycle = (t * 0.24 + i / 9) % 1;
    const lx = Math.cos(a) * (94 + (i % 3) * 12);
    const ly = -12 - cycle * 82 + depth * 22;
    const r = 9.5 + depth * 4.5;
    const fade = Math.sin(cycle * Math.PI);

    withAlpha(c, fade * 0.96, () => {
      drawMapleLeaf(c, lx, ly, r, t * 2.1 + i * 1.3, palette[i % 3], '#fff0b2');
    });
  }

  // Warm amber lacquer glints along her lower skirt & outer shawl
  const gl = 0.55 + 0.45 * Math.sin(t * 3.8);
  withAlpha(c, gl, () => {
    drawStar4(c, -74, -44, 8.2, '#ffe082');
    drawStar4(c, 76, -58, 7.6, '#ff9842');
    drawStar4(c, 52, -14, 6.4, '#fff2b8');
  });
}

// ============================================================================
// 8. quartic_root (Polygra Hex - 7-Piece Tangram Architect)
// ============================================================================

const TANGRAM_JEWELS: Array<{
  kind: 'lgTri1' | 'lgTri2' | 'mdTri' | 'smTri1' | 'smTri2' | 'square' | 'para';
  light: string;
  dark: string;
  streak: string;
  orbitR: number;
  yBias: number;
  speed: number;
}> = [
  { kind: 'lgTri1', light: '#ff5e8a', dark: '#b81e4e', streak: 'rgba(255, 94, 138, 0.74)', orbitR: 118, yBias: -106, speed: 0.92 },
  { kind: 'lgTri2', light: '#4ef0ff', dark: '#1a88c4', streak: 'rgba(78, 240, 255, 0.74)', orbitR: 112, yBias: -74, speed: 0.92 },
  { kind: 'mdTri', light: '#ffe066', dark: '#cc8818', streak: 'rgba(255, 224, 102, 0.76)', orbitR: 106, yBias: -136, speed: 0.92 },
  { kind: 'smTri1', light: '#4ef2a6', dark: '#169660', streak: 'rgba(78, 242, 166, 0.74)', orbitR: 98, yBias: -52, speed: 0.92 },
  { kind: 'smTri2', light: '#c284ff', dark: '#6d30c8', streak: 'rgba(194, 132, 255, 0.74)', orbitR: 122, yBias: -146, speed: 0.92 },
  { kind: 'square', light: '#ffaa4a', dark: '#c45814', streak: 'rgba(255, 170, 74, 0.74)', orbitR: 102, yBias: -88, speed: 0.92 },
  { kind: 'para', light: '#ff6ee0', dark: '#a6269e', streak: 'rgba(255, 110, 224, 0.74)', orbitR: 114, yBias: -42, speed: 0.92 },
];

function drawTangramJewelPiece(
  c: CanvasRenderingContext2D,
  kind: (typeof TANGRAM_JEWELS)[number]['kind'],
  x: number,
  y: number,
  s: number,
  rot: number,
  colLight: string,
  colDark: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);

  const g = c.createLinearGradient(-s, -s, s, s);
  g.addColorStop(0, colLight);
  g.addColorStop(1, colDark);
  c.fillStyle = g;
  c.strokeStyle = 'rgba(255, 250, 228, 0.90)';
  c.lineWidth = 1.6;
  c.lineJoin = 'round';

  c.beginPath();
  if (kind === 'lgTri1' || kind === 'lgTri2') {
    c.moveTo(-s * 1.15, s * 0.72);
    c.lineTo(s * 1.15, s * 0.72);
    c.lineTo(0, -s * 0.95);
  } else if (kind === 'mdTri') {
    c.moveTo(-s * 0.92, s * 0.62);
    c.lineTo(s * 0.92, s * 0.62);
    c.lineTo(0, -s * 0.76);
  } else if (kind === 'smTri1' || kind === 'smTri2') {
    c.moveTo(-s * 0.74, s * 0.52);
    c.lineTo(s * 0.74, s * 0.52);
    c.lineTo(0, -s * 0.62);
  } else if (kind === 'square') {
    c.moveTo(0, -s * 0.82);
    c.lineTo(s * 0.82, 0);
    c.lineTo(0, s * 0.82);
    c.lineTo(-s * 0.82, 0);
  } else {
    // Parallelogram
    c.moveTo(-s * 0.95, s * 0.42);
    c.lineTo(s * 0.35, s * 0.42);
    c.lineTo(s * 0.95, -s * 0.42);
    c.lineTo(-s * 0.35, -s * 0.42);
  }
  c.closePath();
  c.fill();
  c.stroke();

  // Crisp inner crystal highlight facet
  c.fillStyle = 'rgba(255, 255, 255, 0.34)';
  c.beginPath();
  c.moveTo(0, -s * 0.55);
  c.lineTo(s * 0.36, 0);
  c.lineTo(0, s * 0.22);
  c.lineTo(-s * 0.36, 0);
  c.closePath();
  c.fill();
  c.restore();
}

function drawQuarticRootBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -118;

  drawContrastVignette(
    c,
    0,
    cy,
    134,
    172,
    'rgba(18, 8, 36, 0.48)',
    'rgba(255, 214, 92, 0.36)',
    'rgba(130, 74, 224, 0.22)',
  );

  // Prismatic rainbow flare fanning softly behind Hex
  const rainbowCols = [
    'rgba(255, 86, 134, 0.24)',
    'rgba(255, 198, 72, 0.26)',
    'rgba(78, 240, 168, 0.22)',
    'rgba(72, 232, 255, 0.24)',
    'rgba(182, 118, 255, 0.24)',
  ];
  c.save();
  c.translate(0, cy);
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI * 0.82 + i * 0.36 + Math.sin(t * 0.9 + i) * 0.05;
    c.fillStyle = rainbowCols[i];
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(ang - 0.14) * 164, Math.sin(ang - 0.14) * 164);
    c.lineTo(Math.cos(ang + 0.14) * 164, Math.sin(ang + 0.14) * 164);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Sacred-geometry octagonal floor seal under Hex
  c.save();
  c.translate(0, 6);
  c.scale(1, 0.29);
  c.rotate(t * 0.22);
  c.strokeStyle = 'rgba(255, 218, 102, 0.76)';
  c.lineWidth = 2.6;
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = pass * (Math.PI / 4) + (i * TAU) / 4;
      const px = Math.cos(a) * 116;
      const py = Math.sin(a) * 116;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }
  c.restore();

  // Counter-rotating golden sacred-geometry dodecagram / diamond wireframe halo behind Hex
  c.save();
  c.translate(0, cy);

  // Outer 12-point overlapping star dodecagram (3 rotated squares) rotating CW
  c.save();
  c.rotate(t * 0.24);
  c.strokeStyle = 'rgba(255, 218, 102, 0.86)';
  c.lineWidth = 2.2;
  for (let sq = 0; sq < 3; sq++) {
    const base = (sq * TAU) / 12;
    c.beginPath();
    for (let k = 0; k <= 4; k++) {
      const a = base + (k * TAU) / 4;
      const px = Math.cos(a) * 114;
      const py = Math.sin(a) * 114;
      if (k === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }
  // Golden vertex nodes
  c.fillStyle = '#fff5c8';
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    c.beginPath();
    c.arc(Math.cos(a) * 114, Math.sin(a) * 114, 3.0, 0, TAU);
    c.fill();
  }
  c.restore();

  // Inner diamond octagram wireframe rotating CCW
  c.save();
  c.rotate(-t * 0.36);
  c.strokeStyle = 'rgba(130, 236, 255, 0.72)';
  c.lineWidth = 1.9;
  for (let d = 0; d < 2; d++) {
    const base = d * (Math.PI / 4);
    c.beginPath();
    for (let k = 0; k <= 4; k++) {
      const a = base + (k * TAU) / 4;
      const px = Math.cos(a) * 82;
      const py = Math.sin(a) * 82;
      if (k === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }
  c.restore();
  c.restore();

  // Back-half of the 7 glowing translucent jewel-colored Tangram shards
  for (let i = 0; i < TANGRAM_JEWELS.length; i++) {
    const p = TANGRAM_JEWELS[i];
    const ang = t * p.speed + (i * TAU) / 7;
    if (Math.sin(ang) >= 0) continue;
    const tx = Math.cos(ang) * p.orbitR;
    const ty = p.yBias + Math.sin(ang) * 24;
    withAlpha(c, 0.56, () => {
      drawTangramJewelPiece(c, p.kind, tx, ty, 12.5, t * 0.9 + i, p.light, p.dark);
    });
  }
}

function drawQuarticRootFront(c: CanvasRenderingContext2D, t: number): void {
  // Front-half of the 7 orbiting colorful faceted Tangram shards with crisp prism light streaks
  for (let i = 0; i < TANGRAM_JEWELS.length; i++) {
    const p = TANGRAM_JEWELS[i];
    const ang = t * p.speed + (i * TAU) / 7;
    if (Math.sin(ang) < 0) continue;
    const depth = Math.sin(ang);
    const tx = Math.cos(ang) * p.orbitR;
    // Smooth Gaussian dip around center so Hex's core face remains clear without snapping
    const dipAmt = p.yBias < -96 ? 38 : 0;
    const ty = p.yBias + depth * 28 + Math.exp(-((tx / 62) ** 2)) * dipAmt;
    const prevAng = ang - 0.24;
    const ptx = Math.cos(prevAng) * p.orbitR;
    const pty = p.yBias + Math.max(0, Math.sin(prevAng)) * 28 + Math.exp(-((ptx / 62) ** 2)) * dipAmt;

    // Crisp prism light streak behind moving shard
    c.save();
    c.strokeStyle = p.streak;
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ptx, pty);
    c.lineTo(tx, ty);
    c.stroke();

    c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo((ptx + tx) * 0.5, (pty + ty) * 0.5);
    c.lineTo(tx, ty);
    c.stroke();
    c.restore();

    const sz = 13 + depth * 4.2;
    drawRadialGlow(c, tx, ty, 1, sz * 1.6, p.streak, 'rgba(0, 0, 0, 0)');
    drawTangramJewelPiece(c, p.kind, tx, ty, sz, t * 1.1 + i * 0.9, p.light, p.dark);
  }
}

// ============================================================================
// 9. elite_ode (ELITE: Laksamana Koral - Putt-Putt Steam Tin Boat Admiral)
// ============================================================================

function drawEliteOdeBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -124;

  drawContrastVignette(
    c,
    0,
    -106,
    134,
    172,
    'rgba(5, 26, 40, 0.48)',
    'rgba(66, 246, 224, 0.42)',
    'rgba(24, 152, 168, 0.24)',
  );

  // Spinning bioluminescent turquoise lagoon whirlpool swirling beneath his hull
  c.save();
  c.translate(0, 8);
  drawRadialGlow(c, 0, 0, 12, 146, 'rgba(56, 248, 222, 0.46)', 'rgba(12, 118, 148, 0)');
  c.scale(1, 0.28);
  for (let arm = 0; arm < 4; arm++) {
    const baseA = -t * 1.45 + (arm * TAU) / 4;
    c.strokeStyle = arm % 2 === 0 ? 'rgba(92, 252, 232, 0.86)' : 'rgba(208, 254, 255, 0.72)';
    c.lineWidth = arm % 2 === 0 ? 6.5 : 4.2;
    c.lineCap = 'round';
    c.beginPath();
    for (let s = 0; s <= 24; s++) {
      const f = s / 24;
      const a = baseA + f * 3.4;
      const r = 18 + f * 124;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();
  drawPerspectiveRing(c, 0, 8, 134, 37, 'rgba(124, 252, 238, 0.56)', 2.0, [14, 8]);

  // Glowing golden brass ship's-helm & 8-point maritime compass rose halo behind his hull
  c.save();
  c.translate(0, cy);

  // Rotating brass captain's ship's-helm wheel
  c.save();
  c.rotate(t * 0.28);
  const wheelR = 88;
  c.strokeStyle = '#f2bc52';
  c.lineWidth = 7.5;
  c.beginPath();
  c.arc(0, 0, wheelR, 0, TAU);
  c.stroke();
  c.strokeStyle = '#754218';
  c.lineWidth = 2.0;
  c.beginPath();
  c.arc(0, 0, wheelR - 4.5, 0, TAU);
  c.stroke();

  // 8 turned wooden-brass spoke handles protruding beyond the wheel rim
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    c.strokeStyle = '#ffd574';
    c.lineWidth = 4.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ca * 22, sa * 22);
    c.lineTo(ca * (wheelR + 24), sa * (wheelR + 24));
    c.stroke();

    // Glowing handle pommel knob
    c.fillStyle = i % 2 === 0 ? '#fff0b0' : '#7efce8';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(ca * (wheelR + 26), sa * (wheelR + 26), 5.2, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.restore();

  // Counter-rotating 8-point beveled maritime compass rose
  c.save();
  c.rotate(-t * 0.16);
  for (let i = 0; i < 8; i++) {
    const isCardinal = i % 2 === 0;
    const len = isCardinal ? 116 : 82;
    const halfW = isCardinal ? 13 : 9;
    c.save();
    c.rotate((i * TAU) / 8);
    // Light half of beveled compass needle
    c.fillStyle = isCardinal ? '#ffe89c' : '#80faea';
    c.beginPath();
    c.moveTo(0, -len);
    c.lineTo(0, 0);
    c.lineTo(-halfW, -18);
    c.closePath();
    c.fill();
    // Dark half of beveled compass needle
    c.fillStyle = isCardinal ? '#c88424' : '#249ea8';
    c.beginPath();
    c.moveTo(0, -len);
    c.lineTo(halfW, -18);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();
    c.restore();
  }
  c.restore();
  c.restore();
}

function drawEliteOdeFront(c: CanvasRenderingContext2D, t: number): void {
  // Sparkling translucent aqua sea-foam splash ribbon curling around his bow & waterline
  c.save();
  c.lineCap = 'round';
  const waveShift = t * 2.6;
  const drawFoamArc = (yOff: number, amp: number, stroke: string, width: number) => {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.beginPath();
    for (let i = 0; i <= 36; i++) {
      const f = i / 36;
      const sx = -116 + f * 232;
      const arch = Math.sin(f * Math.PI);
      const sy = -10 + yOff - arch * 22 + Math.sin(f * 11 - waveShift) * amp * arch;
      if (i === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
    c.stroke();
  };
  drawFoamArc(2, 7.5, 'rgba(64, 236, 232, 0.52)', 11.5);
  drawFoamArc(-1, 6.5, 'rgba(224, 254, 255, 0.88)', 3.6);
  c.restore();

  // Rising iridescent pearl bubbles & coral-pink light-sparks along flanks
  for (let i = 0; i < 10; i++) {
    const cycle = (t * 0.38 + i * 0.17) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const bx = side * (62 + (i % 4) * 16) + Math.sin(t * 2.2 + i * 1.4) * 12;
    const by = 4 - cycle * 158;
    const fade = Math.sin(cycle * Math.PI);
    const r = 4.5 + (i % 3) * 2.8;

    withAlpha(c, fade * 0.92, () => {
      if (i % 3 === 0) {
        // Coral-pink bioluminescent light-spark
        drawRadialGlow(c, bx, by, 1, r * 2.4, 'rgba(255, 118, 152, 0.64)', 'rgba(255, 92, 134, 0)');
        drawStar4(c, bx, by, r * 1.15, '#ff9ab6');
      } else {
        // Iridescent pearl bubble
        c.fillStyle = 'rgba(182, 252, 255, 0.24)';
        c.strokeStyle = 'rgba(218, 252, 255, 0.88)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(bx, by, r, 0, TAU);
        c.fill();
        c.stroke();

        // Pink-aqua iridescent rim crescent + white specular dot
        c.strokeStyle = 'rgba(255, 156, 198, 0.78)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(bx, by, r * 0.84, 0.35, 1.55);
        c.stroke();

        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(bx - r * 0.34, by - r * 0.34, r * 0.26, 0, TAU);
        c.fill();
      }
    });
  }
}

// ============================================================================
// 10. elite_cubic_steep (ELITE: Lady Nocturne - Twilight Music-Box Ballerina)
// ============================================================================

function drawEliteCubicSteepBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -130;

  // Twilight amethyst stage backlight & midnight contrast vignette
  drawContrastVignette(
    c,
    0,
    -112,
    136,
    176,
    'rgba(20, 8, 42, 0.50)',
    'rgba(182, 116, 255, 0.44)',
    'rgba(122, 54, 198, 0.24)',
  );

  // Delicate music-box gilded filigree stage floor ring
  drawPerspectiveRing(c, 0, 5, 116, 31, 'rgba(255, 212, 134, 0.78)', 2.4);
  drawPerspectiveRing(c, 0, 5, 96, 25, 'rgba(218, 166, 255, 0.64)', 1.8, [6, 6]);

  // Luminous silver-violet crescent moon & ornate Venetian mirror filigree halo
  c.save();
  c.translate(0, cy);

  // Ornate Venetian mirror oval filigree frame
  c.save();
  const rx = 86;
  const ry = 108;
  c.strokeStyle = 'rgba(255, 206, 166, 0.82)';
  c.lineWidth = 3.2;
  c.beginPath();
  c.ellipse(0, 4, rx, ry, 0, 0, TAU);
  c.stroke();

  c.strokeStyle = 'rgba(224, 196, 255, 0.72)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(0, 4, rx - 8, ry - 8, 0, 0, TAU);
  c.stroke();

  // Scalloped Venetian scroll crests & pearl studs around oval mirror
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16 + Math.sin(t * 0.6) * 0.04;
    const px = Math.cos(a) * (rx + 5);
    const py = 4 + Math.sin(a) * (ry + 5);
    c.fillStyle = i % 2 === 0 ? '#ffe5be' : '#e6d0ff';
    c.beginPath();
    c.arc(px, py, i % 4 === 0 ? 4.4 : 2.6, 0, TAU);
    c.fill();
  }
  // Ornate top Venetian mirror crown finial
  drawStar4(c, 0, 4 - ry - 12, 13, '#ffe7b8');
  c.restore();

  // Sweeping luminous silver-violet crescent moon arching around the upper-left side
  c.save();
  const moonSway = Math.sin(t * 1.1) * 0.05;
  c.rotate(-0.32 + moonSway);
  drawRadialGlow(c, -26, -12, 14, 118, 'rgba(222, 212, 255, 0.42)', 'rgba(146, 86, 240, 0)');
  const mg = c.createLinearGradient(-102, -96, 48, 86);
  mg.addColorStop(0, '#f6f2ff');
  mg.addColorStop(0.5, '#cbb6ff');
  mg.addColorStop(1, '#ffd4e2');
  c.fillStyle = mg;
  c.beginPath();
  c.arc(0, 0, 102, Math.PI * 0.56, Math.PI * 1.68, false);
  c.bezierCurveTo(-18, -76, -54, -22, -46, 32);
  c.bezierCurveTo(-40, 68, -16, 90, Math.cos(Math.PI * 0.56) * 102, Math.sin(Math.PI * 0.56) * 102);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255, 250, 255, 0.90)';
  c.lineWidth = 2.0;
  c.stroke();
  c.restore();
  c.restore();

  // Back-half of twin rose-gold musical-staff silk ribbons
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -92,
    rx: 106,
    ry: 24,
    turns: 1.45,
    riseTotal: 158,
    phase: t * 1.15,
    tiltRad: -0.14,
    half: 'back',
    outerColor: 'rgba(255, 168, 200, 0.46)',
    innerColor: 'rgba(255, 232, 166, 0.78)',
    outerWidth: 11.0,
    innerWidth: 2.2,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -88,
    rx: 92,
    ry: 22,
    turns: 1.45,
    riseTotal: 146,
    phase: t * 1.15 + Math.PI,
    tiltRad: 0.14,
    half: 'back',
    outerColor: 'rgba(186, 134, 255, 0.42)',
    innerColor: 'rgba(244, 224, 255, 0.74)',
    outerWidth: 9.0,
    innerWidth: 2.0,
  });
}

function drawEliteCubicSteepFront(c: CanvasRenderingContext2D, t: number): void {
  // Front-half of twin sweeping golden musical-staff ribbons spiraling upward
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -78,
    rx: 108,
    ry: 24,
    turns: 1.35,
    riseTotal: 142,
    phase: t * 1.15,
    tiltRad: -0.14,
    half: 'front',
    outerColor: 'rgba(255, 182, 146, 0.48)',
    innerColor: 'rgba(255, 228, 128, 0.94)',
    outerWidth: 11.5,
    innerWidth: 2.6,
  });
  // Second parallel stave filament offset slightly for a crisp musical staff feel
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -70,
    rx: 108,
    ry: 24,
    turns: 1.35,
    riseTotal: 142,
    phase: t * 1.15,
    tiltRad: -0.14,
    half: 'front',
    outerColor: 'rgba(255, 214, 118, 0.34)',
    innerColor: 'rgba(255, 244, 194, 0.78)',
    outerWidth: 4.0,
    innerWidth: 1.2,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -84,
    rx: 94,
    ry: 22,
    turns: 1.35,
    riseTotal: 134,
    phase: t * 1.15 + Math.PI,
    tiltRad: 0.14,
    half: 'front',
    outerColor: 'rgba(210, 148, 255, 0.46)',
    innerColor: 'rgba(255, 222, 168, 0.88)',
    outerWidth: 9.2,
    innerWidth: 2.2,
  });

  // Twinkling floating gold music notes riding upward along the outer spiral
  for (let i = 0; i < 7; i++) {
    const cycle = (t * 0.30 + i / 7) % 1;
    const ang = t * 1.15 + cycle * TAU * 1.2 + i * 0.9;
    if (Math.sin(ang) < 0) continue;
    const nx = Math.cos(ang) * 102;
    const ny = -14 - cycle * 156;
    const fade = Math.sin(cycle * Math.PI) * faceClearanceAlpha(nx, ny);
    withAlpha(c, fade * 0.96, () => {
      drawRadialGlow(c, nx, ny - 4, 1, 14, 'rgba(255, 222, 124, 0.45)', 'rgba(255, 200, 96, 0)');
      drawVectorMusicNote(c, nx, ny, 9.5 + (i % 2) * 2.2, i % 2 === 1, '#ffe07a', '#ffffff');
    });
  }

  // Drifting lavender petals tumbling gracefully across foreground
  for (let i = 0; i < 6; i++) {
    const cycle = (t * 0.24 + i * 0.21) % 1;
    const px = -104 + cycle * 208 + Math.sin(t * 2 + i) * 12;
    const py = -168 + cycle * 168;
    const fade = Math.sin(cycle * Math.PI) * faceClearanceAlpha(px, py);
    withAlpha(c, fade * 0.88, () => {
      drawBlossomPetal(c, px, py, 6.8 + (i % 2) * 1.8, t * 1.7 + i * 1.4, '#c486ff', '#f7e6ff');
    });
  }
}

// ============================================================================
// 11. optimization_boss (BOSS: Konduktor Astro-Pom - Cosmic Constellation Boss)
// ============================================================================

const BISMUTH_PALETTES: Array<[string, string, string]> = [
  ['#ffe47a', '#ff64c8', '#52269e'],
  ['#84f8ff', '#a864ff', '#2c1e78'],
  ['#ff9ce6', '#ffd666', '#4c248c'],
  ['#72ffe0', '#58b4ff', '#2a2274'],
];

function drawBismuthCrystal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  colors: [string, string, string],
): void {
  drawFacetedShard(c, x, y, r, rot, colors[0], colors[1], colors[2], '#fff3c4');
  // Stepped inner bismuth hopper-crystal outline
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = colors[0];
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0, -r * 0.84);
  c.lineTo(r * 0.34, 0);
  c.lineTo(0, r * 0.68);
  c.lineTo(-r * 0.34, 0);
  c.closePath();
  c.stroke();
  c.restore();
}

function drawOptimizationBossBack(c: CanvasRenderingContext2D, t: number): void {
  const cy = -128;
  const pulse = 0.94 + 0.06 * Math.sin(t * 2.1);

  // 1. Majestic vertical cathedral crown light ray descending from the zenith
  c.save();
  const beamWTop = 64 * pulse;
  const beamWBot = 228 * pulse;
  const rayG = c.createLinearGradient(0, -330, 0, 12);
  rayG.addColorStop(0, 'rgba(255, 232, 152, 0.36)');
  rayG.addColorStop(0.45, 'rgba(182, 114, 255, 0.24)');
  rayG.addColorStop(1, 'rgba(120, 62, 224, 0)');
  c.fillStyle = rayG;
  c.beginPath();
  c.moveTo(-beamWTop * 0.5, -330);
  c.lineTo(beamWTop * 0.5, -330);
  c.lineTo(beamWBot * 0.5, 12);
  c.lineTo(-beamWBot * 0.5, 12);
  c.closePath();
  c.fill();

  // Crisp inner starlight cathedral shaft
  const innerRayG = c.createLinearGradient(0, -330, 0, -40);
  innerRayG.addColorStop(0, 'rgba(255, 250, 220, 0.42)');
  innerRayG.addColorStop(0.7, 'rgba(255, 212, 108, 0.16)');
  innerRayG.addColorStop(1, 'rgba(255, 212, 108, 0)');
  c.fillStyle = innerRayG;
  c.beginPath();
  c.moveTo(-18, -330);
  c.lineTo(18, -330);
  c.lineTo(86, -40);
  c.lineTo(-86, -40);
  c.closePath();
  c.fill();
  c.restore();

  // Deep cosmic-amethyst contrast rim vignette so Final Boss silhouette pops unmistakably
  drawContrastVignette(
    c,
    0,
    cy,
    154,
    206 * pulse,
    'rgba(14, 4, 34, 0.54)',
    'rgba(255, 208, 92, 0.40)',
    'rgba(146, 72, 242, 0.28)',
  );

  // 2. Swirling deep-amethyst & gold spiral galaxy vortex under his podium
  c.save();
  c.translate(0, 8);
  drawRadialGlow(c, 0, 0, 14, 166, 'rgba(166, 86, 255, 0.46)', 'rgba(30, 10, 74, 0)');
  drawRadialGlow(c, 0, 0, 4, 72, 'rgba(255, 222, 122, 0.52)', 'rgba(160, 78, 248, 0)');

  c.save();
  c.scale(1, 0.28);
  for (let arm = 0; arm < 3; arm++) {
    const baseA = t * 0.72 + (arm * TAU) / 3;
    // Broad amethyst spiral nebula band
    c.strokeStyle = arm === 0 ? 'rgba(255, 206, 98, 0.62)' : 'rgba(176, 104, 255, 0.66)';
    c.lineWidth = 13;
    c.lineCap = 'round';
    c.beginPath();
    for (let s = 0; s <= 28; s++) {
      const f = s / 28;
      const a = baseA + f * 3.6;
      const r = 14 + f * 142;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();

    // Luminous golden star-dust ridge along spiral arm
    c.strokeStyle = 'rgba(255, 242, 190, 0.84)';
    c.lineWidth = 3.0;
    c.beginPath();
    for (let s = 0; s <= 28; s++) {
      const f = s / 28;
      const a = baseA + f * 3.6;
      const r = 14 + f * 142;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();

  drawPerspectiveRing(c, 0, 0, 152, 42, 'rgba(255, 214, 106, 0.86)', 2.8);
  drawPerspectiveRing(c, 0, 0, 134, 37, 'rgba(196, 132, 255, 0.70)', 1.8, [8, 6]);
  c.restore();

  // 3. Colossal triple-ring counter-rotating burnished-gold celestial armillary & zodiac astrolabe halo
  c.save();
  c.translate(0, cy);

  // Ring A (Outer grand zodiac bezel rotating CW)
  c.save();
  c.rotate(t * 0.18);
  const outerR = 136;
  c.strokeStyle = '#ffd566';
  c.lineWidth = 5.4;
  c.beginPath();
  c.arc(0, 0, outerR, 0, TAU);
  c.stroke();
  c.strokeStyle = 'rgba(182, 114, 255, 0.82)';
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(0, 0, outerR - 11, 0, TAU);
  c.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Zodiac house divider ticks
    c.strokeStyle = '#fff0b2';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(ca * (outerR - 12), sa * (outerR - 12));
    c.lineTo(ca * (outerR + 5), sa * (outerR + 5));
    c.stroke();

    // Small celestial medallion dot at each zodiac sector midpoint
    const midA = a + TAU / 24;
    c.fillStyle = i % 2 === 0 ? '#ffe794' : '#7ef6ff';
    c.beginPath();
    c.arc(Math.cos(midA) * (outerR - 5.5), Math.sin(midA) * (outerR - 5.5), 3.0, 0, TAU);
    c.fill();
  }
  c.restore();

  // Ring B (Middle tilted 3D armillary meridian rotating CCW)
  c.save();
  c.rotate(-t * 0.34 + 0.42);
  c.strokeStyle = 'rgba(255, 224, 128, 0.86)';
  c.lineWidth = 3.4;
  c.beginPath();
  c.ellipse(0, 0, 120, 62, 0, 0, TAU);
  c.stroke();
  c.strokeStyle = 'rgba(255, 168, 240, 0.72)';
  c.lineWidth = 1.6;
  c.setLineDash([6, 6]);
  c.beginPath();
  c.ellipse(0, 0, 112, 56, 0, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  // Ring C (Inner counter-tilted astrolabe ecliptic ring rotating CW faster)
  c.save();
  c.rotate(t * 0.48 - 0.65);
  c.strokeStyle = 'rgba(130, 244, 255, 0.82)';
  c.lineWidth = 2.8;
  c.beginPath();
  c.ellipse(0, 0, 102, 46, 0, 0, TAU);
  c.stroke();
  // Golden ecliptic node pins
  c.fillStyle = '#fff5cc';
  c.beginPath();
  c.arc(102, 0, 4.8, 0, TAU);
  c.arc(-102, 0, 4.8, 0, TAU);
  c.fill();
  c.restore();

  // 4. Shifting glowing golden star-constellation lines linking orbiting stars
  const starPts: Array<[number, number]> = [];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 1.15 + Math.sin(t * 0.55 + i * 0.9) * 0.08;
    const r = (i % 2 === 0 ? 156 : 126) + Math.sin(t * 1.3 + i * 1.7) * 9;
    starPts.push([Math.cos(a) * r, Math.sin(a) * r * 0.82 - 14]);
  }
  c.strokeStyle = 'rgba(255, 224, 128, 0.66)';
  c.lineWidth = 1.8;
  c.beginPath();
  for (let i = 0; i < starPts.length; i++) {
    const [sx, sy] = starPts[i];
    if (i === 0) c.moveTo(sx, sy);
    else c.lineTo(sx, sy);
  }
  // Extra cross-constellation chord
  c.moveTo(starPts[1][0], starPts[1][1]);
  c.lineTo(starPts[4][0], starPts[4][1]);
  c.moveTo(starPts[2][0], starPts[2][1]);
  c.lineTo(starPts[5][0], starPts[5][1]);
  c.stroke();

  for (let i = 0; i < starPts.length; i++) {
    const [sx, sy] = starPts[i];
    const tw = 0.72 + 0.28 * Math.sin(t * 3.4 + i * 1.3);
    drawRadialGlow(c, sx, sy, 1, 14 * tw, 'rgba(255, 232, 142, 0.62)', 'rgba(170, 92, 255, 0)');
    drawStar4(c, sx, sy, 8.2 * tw, '#fff7d4');
  }
  c.restore();

  // Back-half of twin golden-amethyst cosmic silk ribbons
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -102,
    rx: 130,
    ry: 30,
    turns: 1.5,
    riseTotal: 186,
    phase: t * 1.05,
    tiltRad: -0.18,
    half: 'back',
    outerColor: 'rgba(168, 92, 255, 0.50)',
    innerColor: 'rgba(255, 224, 122, 0.82)',
    outerWidth: 12.5,
    innerWidth: 3.2,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -98,
    rx: 118,
    ry: 28,
    turns: 1.5,
    riseTotal: 174,
    phase: t * 1.05 + Math.PI,
    tiltRad: 0.18,
    half: 'back',
    outerColor: 'rgba(255, 198, 86, 0.44)',
    innerColor: 'rgba(232, 212, 255, 0.78)',
    outerWidth: 10.5,
    innerWidth: 2.6,
  });

  // Back-half of orbiting faceted prismatic bismuth crystal shards
  for (let i = 0; i < 8; i++) {
    const a = t * 0.82 + (i * TAU) / 8;
    if (Math.sin(a) >= 0) continue;
    const bx = Math.cos(a) * 136;
    const by = -98 + Math.sin(a) * 32 + Math.sin(a * 2 + i) * 18;
    withAlpha(c, 0.56, () => {
      drawBismuthCrystal(c, bx, by, 12.5, t * 0.8 + i, BISMUTH_PALETTES[i % BISMUTH_PALETTES.length]);
    });
  }
}

function drawOptimizationBossFront(c: CanvasRenderingContext2D, t: number): void {
  // Front-half of twin luminous golden-amethyst cosmic silk ribbons
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -88,
    rx: 132,
    ry: 30,
    turns: 1.45,
    riseTotal: 172,
    phase: t * 1.05,
    tiltRad: -0.18,
    half: 'front',
    outerColor: 'rgba(176, 98, 255, 0.56)',
    innerColor: 'rgba(255, 232, 138, 0.94)',
    outerWidth: 13.0,
    innerWidth: 3.6,
  });
  draw3DHelicalRibbonHalf(c, {
    cx: 0,
    cy: -82,
    rx: 120,
    ry: 28,
    turns: 1.45,
    riseTotal: 162,
    phase: t * 1.05 + Math.PI,
    tiltRad: 0.18,
    half: 'front',
    outerColor: 'rgba(255, 202, 92, 0.52)',
    innerColor: 'rgba(245, 230, 255, 0.90)',
    outerWidth: 10.5,
    innerWidth: 2.8,
  });

  // Front-half of orbiting faceted prismatic bismuth crystal shards in true 3D depth
  for (let i = 0; i < 8; i++) {
    const a = t * 0.82 + (i * TAU) / 8;
    if (Math.sin(a) < 0) continue;
    const depth = Math.sin(a);
    const bx = Math.cos(a) * 136;
    // Gently frame lower torso/podium & wide flanks so Astro-Pom's visor & face shine clearly
    const by = -66 + depth * 36 + Math.sin(a * 2 + i) * 16;
    const r = 13 + depth * 5.6;
    const pal = BISMUTH_PALETTES[i % BISMUTH_PALETTES.length];

    drawRadialGlow(c, bx, by, 1, r * 2.1, 'rgba(255, 218, 128, 0.42)', 'rgba(164, 86, 255, 0)');
    drawBismuthCrystal(c, bx, by, r, t * 1.15 + i * 0.8, pal);
  }

  // Twinkling 4-point diamond starflashes across the foreground perimeter
  const flashAnchors: Array<[number, number, number]> = [
    [-112, -162, 0.2],
    [118, -148, 1.4],
    [-98, -42, 2.6],
    [104, -36, 3.8],
    [0, -228, 4.9],
    [-64, -12, 5.7],
    [68, -14, 0.9],
  ];
  for (let i = 0; i < flashAnchors.length; i++) {
    const [fx, fy, ph] = flashAnchors[i];
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.8 + ph));
    const sz = (7.5 + (i % 3) * 2.8) * tw;
    withAlpha(c, 0.45 + 0.55 * tw, () => {
      drawRadialGlow(c, fx, fy, 1, sz * 2.1, 'rgba(255, 232, 152, 0.56)', 'rgba(176, 102, 255, 0)');
      drawStar4(c, fx, fy, sz, i % 2 === 0 ? '#fff7d4' : '#9cf8ff');
    });
  }
}

// ============================================================================
// PUBLIC DISPATCHERS (2-LAYER BOSS AURA API)
// ============================================================================

export function drawBossAuraBack(
  c: CanvasRenderingContext2D,
  enemyId: string,
  x: number,
  y: number,
  scale: number,
  t: number,
  reduceMotion: boolean,
  alpha = 1,
): void {
  const a = clamp01(alpha);
  if (a <= 0.004 || scale <= 0.001) return;
  const animT = reduceMotion ? 0 : t;

  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.scale(scale, scale);

  switch (enemyId) {
    case 'quad_sentinel':
      drawQuadSentinelBack(c, animT);
      break;
    case 'exp_root':
      drawExpRootBack(c, animT);
      break;
    case 'cubic_anomaly':
      drawCubicAnomalyBack(c, animT);
      break;
    case 'harmonic_resonator':
      drawHarmonicResonatorBack(c, animT);
      break;
    case 'trig_root':
      drawTrigRootBack(c, animT);
      break;
    case 'elite_fourier':
      drawEliteFourierBack(c, animT);
      break;
    case 'ode_swarm':
      drawOdeSwarmBack(c, animT);
      break;
    case 'quartic_root':
      drawQuarticRootBack(c, animT);
      break;
    case 'elite_ode':
      drawEliteOdeBack(c, animT);
      break;
    case 'elite_cubic_steep':
      drawEliteCubicSteepBack(c, animT);
      break;
    case 'optimization_boss':
      drawOptimizationBossBack(c, animT);
      break;
    default:
      drawQuadSentinelBack(c, animT);
      break;
  }

  c.restore();
}

export function drawBossAuraFront(
  c: CanvasRenderingContext2D,
  enemyId: string,
  x: number,
  y: number,
  scale: number,
  t: number,
  reduceMotion: boolean,
  alpha = 1,
): void {
  const a = clamp01(alpha);
  if (a <= 0.004 || scale <= 0.001) return;
  const animT = reduceMotion ? 0 : t;

  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.scale(scale, scale);

  switch (enemyId) {
    case 'quad_sentinel':
      drawQuadSentinelFront(c, animT);
      break;
    case 'exp_root':
      drawExpRootFront(c, animT);
      break;
    case 'cubic_anomaly':
      drawCubicAnomalyFront(c, animT);
      break;
    case 'harmonic_resonator':
      drawHarmonicResonatorFront(c, animT);
      break;
    case 'trig_root':
      drawTrigRootFront(c, animT);
      break;
    case 'elite_fourier':
      drawEliteFourierFront(c, animT);
      break;
    case 'ode_swarm':
      drawOdeSwarmFront(c, animT);
      break;
    case 'quartic_root':
      drawQuarticRootFront(c, animT);
      break;
    case 'elite_ode':
      drawEliteOdeFront(c, animT);
      break;
    case 'elite_cubic_steep':
      drawEliteCubicSteepFront(c, animT);
      break;
    case 'optimization_boss':
      drawOptimizationBossFront(c, animT);
      break;
    default:
      drawQuadSentinelFront(c, animT);
      break;
  }

  c.restore();
}
