/**
 * Luxury Contour-Stitched Embroidered Cloud Fog & Living Animated World Layer
 * "Dedot: Derail the Error"
 *
 * Arsitektur 60 FPS murni Canvas 2D (ZERO `shadowBlur`, ZERO `ctx.filter`):
 *  1. 6 siluet awan organik unik (6–9 lobus asimetris) yang di-cache SEKALI pada offscreen canvas,
 *     lengkap dengan jahitan sulaman benang emas metalik yang mengikuti kontur lengkung luar SEJATI
 *     (dihitung secara analitik dari union lingkaran lobus!) + bintang sulaman emas & rim mutiara.
 *  2. Kanopi Lautan Awan berlapis 3 tingkat (`Layer A` penutup 100% rapat bergelombang + tepi sulaman,
 *     `Layer B` 32 awan pahlawan melayang independen 3 kedalaman paralaks, `Layer C` pita plakat
 *     `☁ Wilayah X Tersembunyi` berbingkai emas & taburan bintang sulam).
 *  3. `LivingWorldController` (<1.5 ms/frame, object-pooled & frustum-culled):
 *     - Asap cerobong rumah hangat mengembang & meliuk
 *     - 7 burung laut & burung kertas origami melayang + bayangan lembut di darat/laut (+26, +34)
 *     - 72 partikel atmosfer khas setiap bioma (kelopak bunga, kilau pasir, salju, daun maple, kunang kristal)
 *     - Sorotan lampu mercusuar berputar menyapu Laguna Koral
 *     - Aksen tiupan angin (bendera berkibar, pelepah palem, kilau dedaunan, & pita angin lembut)
 */

import { INK, mulberry32 } from '../MenuCraftTextures.ts';
import {
  BIOME_REGIONS,
  CLOUD_FOG_PUFFS,
  ISLAND_COASTLINE,
  STAGE_FOG_SOUTH_FRONTIER_Y,
  WORLD_H,
  WORLD_W,
} from '../WorldMapData.ts';
import type { CloudFogPuff } from '../WorldMapData.ts';

// ============================================================================
// 1. PUBLIC TYPES & INTERFACES
// ============================================================================

export interface LivingAnchors {
  chimneys: Array<{ x: number; y: number; regionStage: number }>;
  lighthouses: Array<{
    x: number;
    y: number;
    beamX: number;
    beamY: number;
    scale: number;
    regionStage: number;
  }>;
  sways: Array<{
    x: number;
    y: number;
    scale: number;
    kind: 'palm' | 'flag' | 'tree';
    color: string;
    regionStage: number;
    phase: number;
  }>;
}

// ============================================================================
// 2. ANALYTICAL SCALLOPED CLOUD CONTOUR SOLVER & EMBROIDERED CLOUD STAMP CACHE
// ============================================================================

interface CloudLobe {
  cx: number;
  cy: number;
  r: number;
}

interface CloudRecipe {
  lobes: CloudLobe[];
  stars: Array<{ x: number; y: number; r: number; rot: number }>;
  foldArcs: Array<{ cx: number; cy: number; r: number; a0: number; a1: number }>;
}

interface ContourArc {
  cx: number;
  cy: number;
  r: number;
  a0: number;
  a1: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
}

const STAMP_W = 380;
const STAMP_H = 236;
const TWO_PI = Math.PI * 2;

/**
 * 6 completely distinct organic storybook cumulus recipes (7–9 asymmetric overlapping lobes each).
 * Every pair of neighboring lobes overlaps deeply (>26px) so shrinking by 11.5px keeps a single
 * lush continuous scalloped embroidery track with zero detached fragments.
 */
const CLOUD_RECIPES: CloudRecipe[] = [
  // Variant 0: Royal Crown Cumulus (8 lobes: lofty central dome & lush scalloped belly)
  {
    lobes: [
      { cx: 192, cy: 84, r: 54 },
      { cx: 138, cy: 96, r: 46 },
      { cx: 246, cy: 98, r: 44 },
      { cx: 94, cy: 130, r: 40 },
      { cx: 288, cy: 132, r: 38 },
      { cx: 142, cy: 142, r: 44 },
      { cx: 202, cy: 148, r: 46 },
      { cx: 254, cy: 140, r: 42 },
    ],
    stars: [
      { x: 122, y: 88, r: 7.4, rot: 0.14 },
      { x: 268, y: 126, r: 6.0, rot: -0.22 },
    ],
    foldArcs: [
      { cx: 140, cy: 128, r: 30, a0: 0.25, a1: 1.55 },
      { cx: 236, cy: 124, r: 28, a0: 1.45, a1: 2.75 },
    ],
  },
  // Variant 1: Sweeping Trade-Wind Cumulus (9 lobes: elongated wind-swept crest + trailing curls)
  {
    lobes: [
      { cx: 152, cy: 82, r: 52 },
      { cx: 216, cy: 90, r: 48 },
      { cx: 100, cy: 112, r: 43 },
      { cx: 78, cy: 138, r: 37 },
      { cx: 268, cy: 116, r: 43 },
      { cx: 294, cy: 138, r: 37 },
      { cx: 126, cy: 148, r: 44 },
      { cx: 184, cy: 144, r: 45 },
      { cx: 244, cy: 146, r: 43 },
    ],
    stars: [
      { x: 146, y: 68, r: 7.2, rot: -0.18 },
      { x: 282, y: 128, r: 5.8, rot: 0.25 },
    ],
    foldArcs: [
      { cx: 162, cy: 120, r: 32, a0: 0.4, a1: 1.8 },
      { cx: 244, cy: 128, r: 26, a0: 1.2, a1: 2.65 },
    ],
  },
  // Variant 2: Plump Storybook Puffball (7 lobes: soaring west turret & plush round pillows)
  {
    lobes: [
      { cx: 174, cy: 78, r: 54 },
      { cx: 234, cy: 92, r: 48 },
      { cx: 116, cy: 108, r: 46 },
      { cx: 94, cy: 138, r: 39 },
      { cx: 148, cy: 148, r: 46 },
      { cx: 214, cy: 150, r: 48 },
      { cx: 274, cy: 132, r: 43 },
    ],
    stars: [
      { x: 108, y: 124, r: 6.5, rot: 0.2 },
      { x: 246, y: 88, r: 7.4, rot: -0.15 },
    ],
    foldArcs: [
      { cx: 158, cy: 132, r: 34, a0: 0.35, a1: 1.68 },
      { cx: 222, cy: 132, r: 30, a0: 1.5, a1: 2.75 },
    ],
  },
  // Variant 3: Twin-Peak Sky Galleon (8 lobes: dual asymmetric peaks bridged by a dipped saddle)
  {
    lobes: [
      { cx: 134, cy: 84, r: 48 },
      { cx: 244, cy: 80, r: 50 },
      { cx: 188, cy: 108, r: 43 },
      { cx: 88, cy: 124, r: 40 },
      { cx: 290, cy: 122, r: 40 },
      { cx: 128, cy: 148, r: 44 },
      { cx: 192, cy: 152, r: 45 },
      { cx: 254, cy: 146, r: 44 },
    ],
    stars: [
      { x: 124, y: 78, r: 6.8, rot: -0.12 },
      { x: 256, y: 74, r: 7.6, rot: 0.18 },
    ],
    foldArcs: [
      { cx: 134, cy: 130, r: 28, a0: 0.3, a1: 1.6 },
      { cx: 248, cy: 128, r: 30, a0: 1.4, a1: 2.75 },
    ],
  },
  // Variant 4: Breezy Crescent Cumulus (8 lobes: diagonal wind-tilted sweep)
  {
    lobes: [
      { cx: 212, cy: 78, r: 52 },
      { cx: 154, cy: 96, r: 47 },
      { cx: 104, cy: 126, r: 42 },
      { cx: 268, cy: 106, r: 45 },
      { cx: 292, cy: 138, r: 38 },
      { cx: 146, cy: 146, r: 44 },
      { cx: 196, cy: 148, r: 44 },
      { cx: 246, cy: 144, r: 44 },
    ],
    stars: [
      { x: 112, y: 124, r: 6.2, rot: 0.28 },
      { x: 224, y: 72, r: 7.5, rot: -0.2 },
    ],
    foldArcs: [
      { cx: 170, cy: 126, r: 32, a0: 0.35, a1: 1.75 },
      { cx: 248, cy: 124, r: 28, a0: 1.5, a1: 2.7 },
    ],
  },
  // Variant 5: Grand Celestial Billow (9 lobes: broad triple-crowned majesty)
  {
    lobes: [
      { cx: 190, cy: 76, r: 50 },
      { cx: 134, cy: 88, r: 44 },
      { cx: 246, cy: 88, r: 44 },
      { cx: 88, cy: 122, r: 39 },
      { cx: 292, cy: 122, r: 39 },
      { cx: 116, cy: 150, r: 41 },
      { cx: 166, cy: 154, r: 44 },
      { cx: 216, cy: 154, r: 44 },
      { cx: 266, cy: 148, r: 41 },
    ],
    stars: [
      { x: 190, y: 62, r: 7.8, rot: 0.08 },
      { x: 104, y: 136, r: 5.8, rot: -0.24 },
      { x: 278, y: 134, r: 5.8, rot: 0.22 },
    ],
    foldArcs: [
      { cx: 148, cy: 132, r: 30, a0: 0.28, a1: 1.62 },
      { cx: 234, cy: 132, r: 30, a0: 1.5, a1: 2.82 },
    ],
  },
];

function subtractInterval(
  intervals: Array<[number, number]>,
  cutStart: number,
  cutEnd: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [a, b] of intervals) {
    if (cutEnd <= a || cutStart >= b) {
      out.push([a, b]);
    } else {
      if (cutStart > a) out.push([a, cutStart]);
      if (cutEnd < b) out.push([cutEnd, b]);
    }
  }
  return out;
}

/**
 * Analytically computes the EXACT outer scalloped contour loops of a union of circles,
 * inset uniformly by `inset` pixels from each lobe radius.
 * Every returned loop is an ordered closed sequence of circular arcs following every bump & scallop!
 */
function computeUnionOuterContours(lobes: CloudLobe[], inset: number): ContourArc[][] {
  const disks = lobes
    .map((l) => ({ cx: l.cx, cy: l.cy, r: l.r - inset }))
    .filter((d) => d.r > 2);

  const rawArcs: ContourArc[] = [];

  for (let i = 0; i < disks.length; i++) {
    const ci = disks[i];
    let free: Array<[number, number]> = [[0, TWO_PI]];

    for (let j = 0; j < disks.length; j++) {
      if (i === j || free.length === 0) continue;
      const cj = disks[j];
      const dx = cj.cx - ci.cx;
      const dy = cj.cy - ci.cy;
      const dist = Math.hypot(dx, dy);

      // Circle i completely enclosed by circle j
      if (dist + ci.r <= cj.r + 1e-4) {
        free = [];
        break;
      }
      // Disjoint or circle j enclosed inside circle i
      if (dist >= ci.r + cj.r - 1e-4 || dist + cj.r <= ci.r + 1e-4) {
        continue;
      }

      const cosHalf = Math.max(
        -1,
        Math.min(1, (ci.r * ci.r + dist * dist - cj.r * cj.r) / (2 * ci.r * dist)),
      );
      const halfAngle = Math.acos(cosHalf);
      const baseAngle = Math.atan2(dy, dx);
      let s = (baseAngle - halfAngle) % TWO_PI;
      if (s < 0) s += TWO_PI;
      let e = (baseAngle + halfAngle) % TWO_PI;
      if (e < 0) e += TWO_PI;

      if (s < e) {
        free = subtractInterval(free, s, e);
      } else {
        free = subtractInterval(free, s, TWO_PI);
        free = subtractInterval(free, 0, e);
      }
    }

    if (free.length === 0) continue;

    // Merge wrap-around interval crossing angle 0 / 2π so arcs stay seamless
    if (free.length >= 2 && free[0][0] < 1e-4 && free[free.length - 1][1] > TWO_PI - 1e-4) {
      const first = free.shift()!;
      const last = free.pop()!;
      free.push([last[0], first[1] + TWO_PI]);
    }

    for (const [a0, a1] of free) {
      if (a1 - a0 < 0.015) continue;
      rawArcs.push({
        cx: ci.cx,
        cy: ci.cy,
        r: ci.r,
        a0,
        a1,
        sx: ci.cx + Math.cos(a0) * ci.r,
        sy: ci.cy + Math.sin(a0) * ci.r,
        ex: ci.cx + Math.cos(a1) * ci.r,
        ey: ci.cy + Math.sin(a1) * ci.r,
      });
    }
  }

  // Chain arcs head-to-tail into continuous closed scalloped loops
  const used = new Uint8Array(rawArcs.length);
  const loops: ContourArc[][] = [];

  for (let startIdx = 0; startIdx < rawArcs.length; startIdx++) {
    if (used[startIdx]) continue;
    const loop: ContourArc[] = [rawArcs[startIdx]];
    used[startIdx] = 1;

    let guard = 0;
    while (guard++ < rawArcs.length + 2) {
      const cur = loop[loop.length - 1];
      let bestIdx = -1;
      let bestDist = 4.5;
      for (let k = 0; k < rawArcs.length; k++) {
        if (used[k]) continue;
        const cand = rawArcs[k];
        const d = Math.hypot(cur.ex - cand.sx, cur.ey - cand.sy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      if (bestIdx === -1) break;
      loop.push(rawArcs[bestIdx]);
      used[bestIdx] = 1;
    }

    if (loop.length > 0) {
      // Keep ONLY true outer boundary loops (positive clockwise signed area in Y-down space);
      // discard any negative-area interior cavities created when shrinking dense lobe rings!
      const samplePts: Array<[number, number]> = [];
      for (let m = 0; m < loop.length; m++) {
        const arc = loop[m];
        const segs = 10;
        for (let s = 0; s < segs; s++) {
          const t = arc.a0 + ((arc.a1 - arc.a0) * s) / segs;
          samplePts.push([arc.cx + Math.cos(t) * arc.r, arc.cy + Math.sin(t) * arc.r]);
        }
      }
      let area2 = 0;
      for (let m = 0; m < samplePts.length; m++) {
        const [x1, y1] = samplePts[m];
        const [x2, y2] = samplePts[(m + 1) % samplePts.length];
        area2 += x1 * y2 - x2 * y1;
      }
      if (area2 > 100) {
        loops.push(loop);
      }
    }
  }

  return loops;
}

/** Trace an ordered circular-arc contour loop smoothly onto a CanvasRenderingContext2D. */
function traceContourLoop(ctx: CanvasRenderingContext2D, loop: ContourArc[]): void {
  if (loop.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(loop[0].sx, loop[0].sy);
  for (let i = 0; i < loop.length; i++) {
    const arc = loop[i];
    ctx.arc(arc.cx, arc.cy, arc.r, arc.a0, arc.a1, false);
  }
  const first = loop[0];
  const last = loop[loop.length - 1];
  if (Math.hypot(last.ex - first.sx, last.ey - first.sy) < 5) {
    ctx.closePath();
  }
}

/** Draw a crisp stitched golden 4-point embroidery star with tiny silk thread rays. */
function drawEmbroideredGoldStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Subtle dark gold embroidery bed offset
  ctx.fillStyle = 'rgba(130, 76, 14, 0.34)';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r * 1.12 : r * 0.36;
    const px = Math.cos(ang) * rad + 0.7;
    const py = Math.sin(ang) * rad + 1.2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Golden star body
  ctx.fillStyle = '#ffe57a';
  ctx.strokeStyle = '#c47b14';
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.32;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pearl glint center dot
  ctx.fillStyle = '#fffdf0';
  ctx.beginPath();
  ctx.arc(-0.4, -0.5, Math.max(1.2, r * 0.2), 0, TWO_PI);
  ctx.fill();

  // Tiny radiating gold stitch ticks on diagonals
  ctx.strokeStyle = '#d9951e';
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const r0 = r * 0.72;
    const r1 = r * 1.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

const embroideredCloudStampCache = new Map<number, HTMLCanvasElement>();

/**
 * Builds & caches one of the 6 luxury contour-stitched embroidered cloud stamps (380×236).
 * Computed ONCE per variant: subsequent frames blit in ~0.04 ms via a single `drawImage`!
 */
function getEmbroideredCloudStamp(variant: number): HTMLCanvasElement {
  const key = ((variant % CLOUD_RECIPES.length) + CLOUD_RECIPES.length) % CLOUD_RECIPES.length;
  const cached = embroideredCloudStampCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = STAMP_W;
  canvas.height = STAMP_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const recipe = CLOUD_RECIPES[key];
  const { lobes, stars, foldArcs } = recipe;

  // 1. Crisp outer storybook INK silhouette (+3.8px around union of all lobes)
  ctx.fillStyle = INK;
  for (const l of lobes) {
    ctx.beginPath();
    ctx.arc(l.cx, l.cy, l.r + 3.8, 0, TWO_PI);
    ctx.fill();
  }

  // 2. Sculpted sunlit cream-to-warm-lavender cloud body on a clean scratch canvas
  const bodyCanvas = document.createElement('canvas');
  bodyCanvas.width = STAMP_W;
  bodyCanvas.height = STAMP_H;
  const bc = bodyCanvas.getContext('2d');
  if (bc) {
    const bodyGrad = bc.createLinearGradient(80, 26, 290, 206);
    bodyGrad.addColorStop(0.0, '#fffefb');
    bodyGrad.addColorStop(0.36, '#fbf9ff');
    bodyGrad.addColorStop(0.72, '#eceef9');
    bodyGrad.addColorStop(1.0, '#d5dbf4');
    bc.fillStyle = bodyGrad;
    for (const l of lobes) {
      bc.beginPath();
      bc.arc(l.cx, l.cy, l.r, 0, TWO_PI);
      bc.fill();
    }

    // Clip all interior volumetric shading & fabric texture strictly inside the cloud body
    bc.globalCompositeOperation = 'source-atop';

    // Soft lavender-periwinkle pillow underside glow along lower contours
    const outerLoops = computeUnionOuterContours(lobes, 0);
    bc.save();
    bc.translate(-4, -9);
    bc.strokeStyle = 'rgba(148, 162, 218, 0.36)';
    bc.lineWidth = 24;
    bc.lineJoin = 'round';
    for (const loop of outerLoops) {
      traceContourLoop(bc, loop);
      bc.stroke();
    }
    bc.restore();

    // Soft shadow belly wash across lower third
    const bellyGrad = bc.createLinearGradient(0, 128, 0, 202);
    bellyGrad.addColorStop(0, 'rgba(164, 176, 226, 0)');
    bellyGrad.addColorStop(0.6, 'rgba(156, 168, 222, 0.24)');
    bellyGrad.addColorStop(1, 'rgba(128, 140, 204, 0.42)');
    bc.fillStyle = bellyGrad;
    bc.fillRect(0, 125, STAMP_W, 95);

    // Subtle upper-left pearl sunlight glow on upper lobes
    for (const l of lobes) {
      if (l.cy > 125) continue;
      const rg = bc.createRadialGradient(
        l.cx - l.r * 0.28,
        l.cy - l.r * 0.32,
        l.r * 0.08,
        l.cx,
        l.cy,
        l.r * 0.95,
      );
      rg.addColorStop(0, 'rgba(255, 255, 252, 0.72)');
      rg.addColorStop(0.6, 'rgba(255, 253, 248, 0.18)');
      rg.addColorStop(1, 'rgba(255, 253, 248, 0)');
      bc.fillStyle = rg;
      bc.beginPath();
      bc.arc(l.cx, l.cy, l.r, 0, TWO_PI);
      bc.fill();
    }

    // Delicate painted storybook internal billowing shadow folds
    bc.lineCap = 'round';
    for (const fold of foldArcs) {
      bc.strokeStyle = 'rgba(142, 154, 210, 0.34)';
      bc.lineWidth = 5.5;
      bc.beginPath();
      bc.arc(fold.cx, fold.cy, fold.r, fold.a0, fold.a1);
      bc.stroke();

      bc.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      bc.lineWidth = 2.6;
      bc.beginPath();
      bc.arc(fold.cx - 1.5, fold.cy - 3.2, fold.r, fold.a0 + 0.08, fold.a1 - 0.08);
      bc.stroke();
    }

    // Subtle woven linen/felt stitch grain (gives tactile embroidered cloth richness)
    const rng = mulberry32(9001 + key * 317);
    bc.fillStyle = 'rgba(120, 108, 162, 0.045)';
    for (let i = 0; i < 240; i++) {
      const gx = 36 + rng() * (STAMP_W - 72);
      const gy = 22 + rng() * (STAMP_H - 44);
      bc.fillRect(gx, gy, 2.2, 1.2);
    }

    // Sunlit pearl inner rim highlight tracing upper-left exposed scalloped arcs
    const rimLoops = computeUnionOuterContours(lobes, 4.0);
    bc.lineCap = 'round';
    for (const loop of rimLoops) {
      for (const arc of loop) {
        const steps = Math.max(4, Math.ceil(((arc.a1 - arc.a0) * arc.r) / 10));
        for (let s = 0; s < steps; s++) {
          const t0 = arc.a0 + ((arc.a1 - arc.a0) * s) / steps;
          const t1 = arc.a0 + ((arc.a1 - arc.a0) * (s + 1)) / steps;
          const mid = (t0 + t1) * 0.5;
          // Sun comes from top-left (-0.68, -0.73)
          const sunDot = Math.cos(mid) * -0.68 + Math.sin(mid) * -0.73;
          if (sunDot > 0.16) {
            bc.strokeStyle = `rgba(255, 255, 255, ${(0.45 + sunDot * 0.48).toFixed(2)})`;
            bc.lineWidth = 4.2;
            bc.beginPath();
            bc.arc(arc.cx, arc.cy, arc.r, t0, t1);
            bc.stroke();
          }
        }
      }
    }

    bc.globalCompositeOperation = 'source-over';
    ctx.drawImage(bodyCanvas, 0, 0);
  }

  // 3. TRUE CONTOUR-FOLLOWING GOLDEN EMBROIDERY STITCHING (inset 11.2px along EVERY scallop!)
  const stitchLoops = computeUnionOuterContours(lobes, 11.2);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const loop of stitchLoops) {
    // 3A. Soft recessed stitch shadow groove
    ctx.save();
    ctx.translate(0.8, 1.5);
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = 'rgba(116, 68, 14, 0.34)';
    ctx.lineWidth = 4.4;
    traceContourLoop(ctx, loop);
    ctx.stroke();
    ctx.restore();

    // 3B. Bold warm metallic golden embroidery base thread (#d9951e)
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = '#d9951e';
    ctx.lineWidth = 3.5;
    traceContourLoop(ctx, loop);
    ctx.stroke();

    // 3C. Sunlit radiant gold highlight thread (#ffdf70)
    ctx.save();
    ctx.translate(-0.35, -0.55);
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = '#ffdf70';
    ctx.lineWidth = 1.95;
    traceContourLoop(ctx, loop);
    ctx.stroke();
    ctx.restore();

    // 3D. Champagne-gold silk sheen bead highlight inside each stitch
    ctx.save();
    ctx.translate(-0.5, -0.8);
    ctx.setLineDash([3.5, 13.5]);
    ctx.lineDashOffset = -2.2;
    ctx.strokeStyle = 'rgba(255, 250, 212, 0.85)';
    ctx.lineWidth = 0.95;
    traceContourLoop(ctx, loop);
    ctx.stroke();
    ctx.restore();

    // 3E. Tiny golden embroidery knot tacks right in the scallop valleys (cusp intersections!)
    ctx.setLineDash([]);
    for (const arc of loop) {
      ctx.fillStyle = '#c47c14';
      ctx.beginPath();
      ctx.arc(arc.sx + 0.4, arc.sy + 0.6, 2.3, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath();
      ctx.arc(arc.sx - 0.2, arc.sy - 0.3, 1.5, 0, TWO_PI);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Stitched golden 4-point embroidery stars tucked near lobe corners
  for (const st of stars) {
    drawEmbroideredGoldStar(ctx, st.x, st.y, st.r, st.rot);
  }

  embroideredCloudStampCache.set(key, canvas);
  return canvas;
}

/** Cached soft feathered mist-puff sprite (128×128) for silky southern cloud-hem blending. */
let cachedMistPuffCanvas: HTMLCanvasElement | null = null;
function getMistPuffStamp(): HTMLCanvasElement {
  if (cachedMistPuffCanvas) return cachedMistPuffCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const rg = g.createRadialGradient(64, 60, 8, 64, 64, 62);
    rg.addColorStop(0.0, 'rgba(255, 253, 248, 0.96)');
    rg.addColorStop(0.42, 'rgba(244, 245, 255, 0.78)');
    rg.addColorStop(0.74, 'rgba(232, 238, 255, 0.30)');
    rg.addColorStop(1.0, 'rgba(232, 238, 255, 0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
  }
  cachedMistPuffCanvas = c;
  return c;
}

// ============================================================================
// 3. LUXURY EMBROIDERED CLOUD FOG RENDERER (100% COVERAGE OF ALL LOCKED REGIONS)
// ============================================================================

/** Expanded organic island cloud silhouette (hugs coastline +74px outward & covers all peaks/crystals, ZERO boxy rectangle over open ocean!). */
const EXPANDED_ISLAND_CLOUD_POLY: Array<[number, number]> = ISLAND_COASTLINE.map(([px, py]) => {
  const cx = 1300;
  const cy = 960;
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy) || 1;
  const pad = py < 360 ? 84 : 68;
  const northLift = py < 420 ? -28 : 0;
  return [px + (dx / dist) * pad, py + (dy / dist) * pad + northLift];
});

function traceSmoothCloudEnvelope(c: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  const n = pts.length;
  if (n < 3) return;
  const firstMidX = (pts[n - 1][0] + pts[0][0]) * 0.5;
  const firstMidY = (pts[n - 1][1] + pts[0][1]) * 0.5;
  c.beginPath();
  c.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const mx = (curr[0] + next[0]) * 0.5;
    const my = (curr[1] + next[1]) * 0.5;
    c.quadraticCurveTo(curr[0], curr[1], mx, my);
  }
  c.closePath();
}

/** Deterministic twinkling star motes sprinkled across the celestial cloud canopy. */
const CANOPY_SPARKLE_MOTES: Array<{ x: number; y: number; r: number; phase: number; speed: number }> =
  (() => {
    const rng = mulberry32(77319);
    const arr: Array<{ x: number; y: number; r: number; phase: number; speed: number }> = [];
    for (let i = 0; i < 42; i++) {
      arr.push({
        x: 180 + rng() * (WORLD_W - 360),
        y: 80 + rng() * 1160,
        r: 3.4 + rng() * 4.4,
        phase: rng() * TWO_PI,
        speed: 1.4 + rng() * 1.8,
      });
    }
    return arr;
  })();

/** Smooth organic scalloped southern cloud frontier Y coordinate at world X. */
function evalFrontierScallopY(
  x: number,
  frontierY: number,
  elapsed: number,
  activeStage: number,
): number {
  let base = frontierY;

  if (activeStage === 4) {
    // Sculpt Stage 5 Bismuth canopy into a royal cloud-crown: blankets 100% of Bismuth summit
    // (s5_boss castle, nameplate, peaks, orreries) while arching UPWARD cleanly on both flanks
    // (up to -95px over x=842 and x=1774) so BOTH Laksamana Koral & Lady Nocturne enjoy 110+ px open sky!
    if (x < 1040) {
      const t = Math.max(0, Math.min(1, (1040 - x) / 195));
      base -= t * t * (3 - 2 * t) * 145;
    } else if (x > 1620) {
      const t = Math.max(0, Math.min(1, (x - 1620) / 160));
      base -= t * t * (3 - 2 * t) * 145;
    }
    const macroWave = Math.sin(x * 0.0052 + elapsed * 0.22) * 9;
    const midWave = Math.cos(x * 0.0118 - elapsed * 0.18) * 5;
    const scallop = Math.abs(Math.sin(x * 0.0205 + elapsed * 0.13)) * 8 - 4;
    return base + macroWave + midWave + scallop;
  }

  if (activeStage === 3) {
    // Gently lift Stage 4 outer flanks over W3 Baron Glacius (x=632) & Polygra Hex (x=1966) spires
    if (x < 760) {
      const t = Math.max(0, Math.min(1, (760 - x) / 190));
      base -= t * t * (3 - 2 * t) * 28;
    } else if (x > 1840) {
      const t = Math.max(0, Math.min(1, (x - 1840) / 180));
      base -= t * t * (3 - 2 * t) * 28;
    }
    const macroWave = Math.sin(x * 0.0048 + elapsed * 0.22) * 13;
    const midWave = Math.cos(x * 0.0112 - elapsed * 0.18) * 8;
    const scallop = Math.abs(Math.sin(x * 0.0205 + elapsed * 0.13)) * 12 - 6;
    return base + macroWave + midWave + scallop;
  }

  if (activeStage === 2) {
    // Gently lift Stage 3 east flank over El Solario (x=2048, y=1068) while blanketing Polygra Hex (y=768)
    if (x > 1780) {
      const t = Math.max(0, Math.min(1, (x - 1780) / 260));
      base -= t * t * (3 - 2 * t) * 48;
    }
  }

  const macroWave = Math.sin(x * 0.0048 + elapsed * 0.22) * 17;
  const midWave = Math.cos(x * 0.0112 - elapsed * 0.18) * 11;
  // Convex billowing scallop arches bulging southward (natural cumulus hem!)
  const scallop = Math.abs(Math.sin(x * 0.0205 + elapsed * 0.13)) * 16 - 8;
  return base + macroWave + midWave + scallop;
}

/** Pre-grouped cloud puffs by parallax depth layer (zero per-frame array allocations). */
const PUFFS_BY_LAYER: Record<'back' | 'mid' | 'front', CloudFogPuff[]> = {
  back: CLOUD_FOG_PUFFS.filter((p) => p.layer === 'back'),
  mid: CLOUD_FOG_PUFFS.filter((p) => p.layer === 'mid'),
  front: CLOUD_FOG_PUFFS.filter((p) => p.layer === 'front'),
};

const LAYER_ORDER: ReadonlyArray<'back' | 'mid' | 'front'> = ['back', 'mid', 'front'];

const LAYER_DEPTH_CFG: Record<
  'back' | 'mid' | 'front',
  { parallax: number; bobAmp: number; alphaMul: number; shadowAlpha: number }
> = {
  back: { parallax: -7, bobAmp: 4.5, alphaMul: 0.94, shadowAlpha: 0.10 },
  mid: { parallax: -14, bobAmp: 6.5, alphaMul: 0.98, shadowAlpha: 0.14 },
  front: { parallax: -22, bobAmp: 8.5, alphaMul: 1.0, shadowAlpha: 0.18 },
};

/**
 * Draws the complete 3-layer Luxury Contour-Stitched Embroidered Cloud Fog covering
 * 100% of all locked stages (zero exposed peaks, coasts, crystals, lighthouses, or rails!).
 */
export function drawLuxuryEmbroideredCloudFog(
  ctx: CanvasRenderingContext2D,
  activeStage: number,
  cloudOpacity: number,
  elapsed: number,
  pointerNormX: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  if (activeStage >= 5 || cloudOpacity <= 0.02) return;

  const opacity = Math.max(0, Math.min(1, cloudOpacity));
  const frontierY = STAGE_FOG_SOUTH_FRONTIER_Y[activeStage + 1] ?? 296;

  // Quick vertical frustum check: if camera is completely south of the fog frontier, skip!
  if (minY > frontierY + 260) return;

  const mistStamp = getMistPuffStamp();
  const riseOffset = (1 - opacity) * 34;
  const canopyTopY = -96;

  // ==========================================================================
  // LAYER A: Organic Island-Hugging Sculpted Cloud-Sea Canopy (ZERO rectangular sea wall!)
  // Clipped smoothly to EXPANDED_ISLAND_CLOUD_POLY so 100% of locked island, peaks,
  // crystals, lighthouses, and rails stay covered while the surrounding blue ocean stays vivid!
  // ==========================================================================
  const xStart = 90;
  const xEnd = 2510;
  const stepX = 36;
  const sampleCount = Math.ceil((xEnd - xStart) / stepX);

  const hemPts: Array<[number, number]> = [];
  for (let i = 0; i <= sampleCount; i++) {
    const x = Math.min(xEnd, xStart + i * stepX);
    const y = evalFrontierScallopY(x, frontierY, elapsed, activeStage) - riseOffset;
    hemPts.push([x, y]);
  }

  const traceCanopyShape = () => {
    ctx.beginPath();
    ctx.moveTo(xStart, canopyTopY);
    ctx.lineTo(xEnd, canopyTopY);
    ctx.lineTo(xEnd, hemPts[hemPts.length - 1][1]);
    for (let i = hemPts.length - 1; i >= 1; i--) {
      const [x1, y1] = hemPts[i];
      const [x0, y0] = hemPts[i - 1];
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5 + 8;
      ctx.quadraticCurveTo(mx, my, x0, y0);
    }
    ctx.lineTo(xStart, hemPts[0][1]);
    ctx.closePath();
  };

  // A0. Soft feathery mist aura puffing organically along the locked island's outer curved rim
  ctx.save();
  ctx.globalAlpha = opacity * 0.72;
  for (let i = 0; i < EXPANDED_ISLAND_CLOUD_POLY.length; i += 2) {
    const [ex, ey] = EXPANDED_ISLAND_CLOUD_POLY[i];
    const localHemY = evalFrontierScallopY(ex, frontierY, elapsed, activeStage) - riseOffset;
    if (ey > localHemY + 10) continue;
    if (ex < minX - 180 || ex > maxX + 180 || ey < minY - 180 || ey > maxY + 180) continue;
    const puffR = activeStage === 4 ? 72 + ((i * 19) % 24) : 92 + ((i * 23) % 30);
    const swayX = Math.sin(elapsed * 0.34 + i * 0.65) * 9 - pointerNormX * 6;
    ctx.drawImage(mistStamp, ex + swayX - puffR, ey - riseOffset - puffR * 0.85, puffR * 2, puffR * 1.6);
  }
  ctx.restore();

  // Clip Layer A shadow, canopy body, and southern hem strictly to the organic expanded island shape!
  ctx.save();
  traceSmoothCloudEnvelope(ctx, EXPANDED_ISLAND_CLOUD_POLY);
  ctx.clip();

  // A1. Soft grounded cloud-sea cast shadow tucked just beneath the scalloped hem
  ctx.save();
  ctx.globalAlpha = opacity * 0.16;
  ctx.fillStyle = '#2b163e';
  ctx.beginPath();
  ctx.moveTo(xStart, canopyTopY);
  ctx.lineTo(xEnd, canopyTopY);
  const shadowDrop = activeStage === 4 ? 11 : 14;
  for (let i = hemPts.length - 1; i >= 0; i--) {
    const [hx, hy] = hemPts[i];
    if (i === hemPts.length - 1) {
      ctx.lineTo(hx + 8, hy + shadowDrop);
    } else {
      const [nx, ny] = hemPts[i + 1];
      const mx = (hx + nx) * 0.5 + 8;
      const my = (hy + ny) * 0.5 + shadowDrop + 5;
      ctx.quadraticCurveTo(nx + 8, ny + shadowDrop, mx, my);
    }
  }
  ctx.lineTo(xStart, hemPts[0][1] + shadowDrop);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // A2. Soft luminous feathered mist puffs smoothing the southern scalloped hem (hugging hem cleanly!)
  ctx.save();
  ctx.globalAlpha = opacity * 0.78;
  for (let i = 0; i < hemPts.length; i += 2) {
    const [hx, hy] = hemPts[i];
    if (hx < minX - 180 || hx > maxX + 180 || hy < minY - 160 || hy > maxY + 160) continue;
    const puffR = activeStage === 4 ? 62 + ((i * 19) % 22) : 78 + ((i * 25) % 28);
    const swayX = Math.sin(elapsed * 0.45 + i * 0.7) * 9 - pointerNormX * 6;
    ctx.drawImage(mistStamp, hx + swayX - puffR, hy - puffR * 0.96, puffR * 2, puffR * 1.38);
  }
  ctx.restore();

  // A3. 100% Opaque Sculpted Cloud-Sea Canopy inside expanded organic island silhouette!
  ctx.save();
  ctx.globalAlpha = Math.min(1, opacity * 1.06);
  traceCanopyShape();
  const canopyGrad = ctx.createLinearGradient(0, -32, 0, frontierY + 45);
  canopyGrad.addColorStop(0.0, '#e8eefc');
  canopyGrad.addColorStop(0.28, '#f3f5ff');
  canopyGrad.addColorStop(0.68, '#fffdf7');
  canopyGrad.addColorStop(0.92, '#f5f3ff');
  canopyGrad.addColorStop(1.0, '#e6e8fa');
  ctx.fillStyle = canopyGrad;
  ctx.fill();

  ctx.clip();
  for (let band = 0; band < 3; band++) {
    const bandY = 145 + band * 285 - riseOffset;
    if (bandY > frontierY - 30) break;
    if (bandY < minY - 220 || bandY > maxY + 220) continue;

    ctx.fillStyle = band % 2 === 0 ? 'rgba(255, 253, 245, 0.58)' : 'rgba(218, 224, 248, 0.42)';
    ctx.beginPath();
    ctx.moveTo(xStart - 40, bandY + 120);
    for (let x = xStart - 40; x <= xEnd + 40; x += 90) {
      const wave =
        Math.sin(x * 0.006 + elapsed * (0.2 + band * 0.06) + band * 2.1) * 28 +
        Math.cos(x * 0.013 - elapsed * 0.15) * 14;
      ctx.lineTo(x, bandY + wave);
    }
    ctx.lineTo(xEnd + 40, bandY + 150);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // A4. Decorative golden stitched cloud-hem shimmer along the southern scalloped frontier!
  ctx.save();
  ctx.globalAlpha = opacity * 0.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const traceFrontierHem = (yOffset: number) => {
    ctx.beginPath();
    for (let i = 0; i < hemPts.length; i++) {
      const [hx, hy] = hemPts[i];
      if (i === 0) {
        ctx.moveTo(hx, hy + yOffset);
      } else {
        const [px, py] = hemPts[i - 1];
        const mx = (px + hx) * 0.5;
        const my = (py + hy) * 0.5 + yOffset + 6;
        ctx.quadraticCurveTo(mx, my, hx, hy + yOffset);
      }
    }
  };

  ctx.strokeStyle = 'rgba(43, 22, 62, 0.24)';
  ctx.lineWidth = 3.2;
  traceFrontierHem(-1);
  ctx.stroke();

  ctx.setLineDash([12, 9]);
  ctx.lineDashOffset = -elapsed * 7.5;
  ctx.strokeStyle = '#d9951e';
  ctx.lineWidth = 3.0;
  traceFrontierHem(-11);
  ctx.stroke();

  ctx.strokeStyle = '#ffe57a';
  ctx.lineWidth = 1.6;
  traceFrontierHem(-12);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 4; i < hemPts.length - 3; i += 7) {
    const [hx, hy] = hemPts[i];
    if (hx < minX - 40 || hx > maxX + 40 || hy < minY - 40 || hy > maxY + 40) continue;
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 2.4 + i * 0.9);
    drawEmbroideredGoldStar(ctx, hx, hy - 14, 5.2 * pulse, elapsed * 0.25 + i);
  }
  ctx.restore();

  ctx.restore(); // end EXPANDED_ISLAND_CLOUD_POLY clip!

  // ==========================================================================
  // LAYER B: 32 Independently Drifting Contour-Stitched Hero Clouds (3 Depths)
  // ==========================================================================
  for (const layerName of LAYER_ORDER) {
    const layerPuffs = PUFFS_BY_LAYER[layerName];
    const cfg = LAYER_DEPTH_CFG[layerName];

    for (let i = 0; i < layerPuffs.length; i++) {
      const cl = layerPuffs[i];
      if (cl.stage <= activeStage) continue;

      const driftX = Math.sin(elapsed * cl.driftSpeed + cl.driftPhase) * cl.driftAmp;
      const driftY =
        Math.cos(elapsed * (cl.driftSpeed * 0.84) + cl.driftPhase * 1.35) * cfg.bobAmp -
        (1 - opacity) * 42;
      const cx = cl.x + driftX + cfg.parallax * pointerNormX;
      const cy = cl.y + driftY;

      // Frustum cull with generous margin for large hero clouds
      if (cx < minX - 340 || cx > maxX + 340 || cy < minY - 240 || cy > maxY + 240) {
        continue;
      }

      const breathe = 1 + Math.sin(elapsed * (cl.driftSpeed * 1.15) + cl.driftPhase) * 0.018;
      const popScale = cl.scale * (0.48 + 0.52 * opacity) * breathe;

      // Soft grounded 2-ring cloud shadow beneath (zero shadowBlur!)
      ctx.save();
      ctx.globalAlpha = opacity * cfg.shadowAlpha;
      ctx.fillStyle = '#2b163e';
      ctx.beginPath();
      ctx.ellipse(cx + 14, cy + 52 * popScale * 0.65, 112 * popScale * 0.78, 28 * popScale * 0.78, 0, 0, TWO_PI);
      ctx.fill();
      ctx.globalAlpha = opacity * cfg.shadowAlpha * 0.55;
      ctx.beginPath();
      ctx.ellipse(cx + 18, cy + 58 * popScale * 0.65, 132 * popScale * 0.78, 34 * popScale * 0.78, 0, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      // Blit cached luxury contour-stitched embroidered cloud stamp (1 drawImage!)
      const stamp = getEmbroideredCloudStamp(cl.variant);
      const dw = stamp.width * popScale * 0.74;
      const dh = stamp.height * popScale * 0.74;

      ctx.save();
      ctx.globalAlpha = opacity * cfg.alphaMul;
      ctx.translate(cx, cy);
      if (cl.flip) ctx.scale(-1, 1);
      ctx.drawImage(stamp, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    }
  }

  // ==========================================================================
  // LAYER C: Floating Embroidered Sparkles & Royal Gold-Trimmed Region Plaques
  // ==========================================================================

  // C1. Subtle floating golden embroidery sparkle motes drifting over the cloud sea
  ctx.save();
  for (let i = 0; i < CANOPY_SPARKLE_MOTES.length; i++) {
    const m = CANOPY_SPARKLE_MOTES[i];
    const mx = m.x + Math.sin(elapsed * 0.4 + m.phase) * 16 - pointerNormX * 12;
    const my = m.y + Math.cos(elapsed * 0.5 + m.phase) * 8 - riseOffset;
    if (my > frontierY - 26) continue;
    if (mx < minX - 24 || mx > maxX + 24 || my < minY - 24 || my > maxY + 24) continue;

    const twinkle = 0.45 + 0.55 * Math.sin(elapsed * m.speed + m.phase);
    const localHemY = evalFrontierScallopY(mx, frontierY, elapsed, activeStage) - riseOffset;
    if (my > localHemY - 22) continue;
    ctx.globalAlpha = opacity * twinkle * 0.88;
    drawEmbroideredGoldStar(ctx, mx, my, m.r * (0.7 + 0.35 * twinkle), elapsed * 0.35 + m.phase);
  }
  ctx.restore();

  // C2. Royal Gold-Trimmed `☁ Wilayah X Tersembunyi` Storybook Ribbon Plaques
  for (let st = activeStage + 1; st <= 5; st++) {
    const reg = BIOME_REGIONS.find((r) => r.stage === st);
    if (!reg) continue;

    const px = reg.center.x - pointerNormX * 16;
    const py = reg.center.y - 6 + Math.sin(elapsed * 1.7 + st * 1.25) * 5.5 - riseOffset * 0.6;
    if (px < minX - 260 || px > maxX + 260 || py < minY - 100 || py > maxY + 100) {
      continue;
    }

    const scalePop = 0.64 + 0.36 * opacity;
    ctx.save();
    ctx.globalAlpha = opacity * 0.98;
    ctx.translate(px, py);
    ctx.scale(scalePop, scalePop);

    const label = `Wilayah ${st} Tersembunyi`;
    ctx.font = '700 18.5px "DynaPuff", sans-serif';
    const textW = ctx.measureText(label).width;
    const iconSlot = 26;
    const bw = textW + iconSlot + 52;
    const bh = 44;

    // Subtle orbiting embroidery sparkle motes flanking the plaque
    for (let k = 0; k < 4; k++) {
      const side = k < 2 ? -1 : 1;
      const sx = side * (bw * 0.5 + 20 + (k % 2) * 14) + Math.cos(elapsed * 1.6 + k * 1.7 + st) * 5;
      const sy = (k % 2 === 0 ? -12 : 12) + Math.sin(elapsed * 2.1 + k * 2.1 + st) * 5;
      const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.8 + k * 1.4 + st);
      drawEmbroideredGoldStar(ctx, sx, sy, 5.4 * tw, elapsed * 0.4 + k);
    }

    // Twin swallowtail royal gold ribbon ends tucked behind the plaque
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.scale(side, 1);
      // Tail drop shadow
      ctx.fillStyle = 'rgba(34, 16, 54, 0.22)';
      ctx.beginPath();
      ctx.moveTo(bw * 0.5 - 12, -10 + 5);
      ctx.lineTo(bw * 0.5 + 22, -14 + 5);
      ctx.lineTo(bw * 0.5 + 13, 2 + 5);
      ctx.lineTo(bw * 0.5 + 22, 18 + 5);
      ctx.lineTo(bw * 0.5 - 12, 14 + 5);
      ctx.closePath();
      ctx.fill();

      // Gold silk tail
      ctx.fillStyle = '#f2c852';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bw * 0.5 - 14, -12);
      ctx.lineTo(bw * 0.5 + 20, -16);
      ctx.lineTo(bw * 0.5 + 11, 0);
      ctx.lineTo(bw * 0.5 + 20, 16);
      ctx.lineTo(bw * 0.5 - 14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fold shadow triangle
      ctx.fillStyle = '#c98a1d';
      ctx.beginPath();
      ctx.moveTo(bw * 0.5 - 14, 10);
      ctx.lineTo(bw * 0.5 - 2, 13);
      ctx.lineTo(bw * 0.5 - 14, 17);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Grounded plaque shadow (zero shadowBlur!)
    ctx.fillStyle = 'rgba(34, 16, 54, 0.25)';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 + 4, -bh * 0.5 + 5.5, bw, bh, 999);
    ctx.fill();

    // Warm ivory-gold plaque fill
    const plaqueGrad = ctx.createLinearGradient(0, -bh * 0.5, 0, bh * 0.5);
    plaqueGrad.addColorStop(0, '#fffdf0');
    plaqueGrad.addColorStop(0.55, '#fff6d0');
    plaqueGrad.addColorStop(1, '#fae5a2');
    ctx.fillStyle = plaqueGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 999);
    ctx.fill();
    ctx.stroke();

    // Inner metallic royal gold frame
    ctx.strokeStyle = '#d9951e';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 + 4.5, -bh * 0.5 + 4.5, bw - 9, bh - 9, 999);
    ctx.stroke();

    // Fine stitched gold inner trim
    ctx.save();
    ctx.setLineDash([4.5, 4.5]);
    ctx.strokeStyle = 'rgba(255, 226, 112, 0.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 + 7.2, -bh * 0.5 + 7.2, bw - 14.4, bh - 14.4, 999);
    ctx.stroke();
    ctx.restore();

    // Twin tiny gold pin studs flanking the title
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#e5a324';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(side * (bw * 0.5 - 16), 0, 3.2, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
    }

    // Custom hand-drawn miniature gold-stitched cloud emblem (ZERO emoji!)
    const iconX = -textW * 0.5 - 12;
    ctx.save();
    ctx.translate(iconX, 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(-6, 2, 5.2, 0, TWO_PI);
    ctx.arc(0, -2.5, 6.8, 0, TWO_PI);
    ctx.arc(6.5, 2, 5.0, 0, TWO_PI);
    ctx.roundRect(-8.5, 1, 17, 6.5, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9, 7);
    ctx.quadraticCurveTo(-12.5, 2, -8, -2);
    ctx.quadraticCurveTo(-6, -9.5, 0.5, -9);
    ctx.quadraticCurveTo(7.5, -9, 8.5, -2);
    ctx.quadraticCurveTo(13, 2, 9.2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d9951e';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2.5, 2.2]);
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(0, 1.5, 6, 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Crisp dark-ink typography
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, iconX + 16, 1);

    ctx.restore();
  }
}

// ============================================================================
// 4. LIVING, BREATHING AMBIENT WORLD CONTROLLER (<1.5 ms/frame, ZERO shadowBlur)
// ============================================================================

interface ChimneySmokePuff {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  phase: number;
  regionStage: number;
}

interface SoaringBird {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  speed: number;
  phase: number;
  figureEight: boolean;
  scale: number;
  wingSpeed: number;
  wingPhase: number;
  kind: 'seabird' | 'origami';
  bodyColor: string;
  tipColor: string;
  // Updated each frame (zero per-frame allocations)
  x: number;
  y: number;
  angle: number;
  flap: number;
  gliding: boolean;
}

type BiomeParticleKind = 'petal' | 'dandelion' | 'sand_glint' | 'snow' | 'maple' | 'firefly';

interface BiomeParticle {
  kind: BiomeParticleKind;
  regionStage: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  spinSpeed: number;
  color: string;
  accent: string;
  age: number;
  period: number;
}

interface BreezeRibbon {
  x: number;
  y: number;
  length: number;
  amp: number;
  speed: number;
  phase: number;
  period: number;
  regionStage: number;
}

const MAX_SMOKE_PUFFS = 104;

export class LivingWorldController {
  private readonly smokePool: ChimneySmokePuff[] = [];
  private smokeCursor = 0;
  private smokeTimer = 0;
  private seededInitialSmoke = false;

  private readonly birds: SoaringBird[] = [];
  private readonly particles: BiomeParticle[] = [];
  private readonly breezes: BreezeRibbon[] = [];

  // Reference to ISLAND_COASTLINE to keep bounding logic strictly consistent with continent extents
  private readonly continentMinY: number;
  private readonly continentMaxY: number;

  constructor() {
    let cMinY = WORLD_H;
    let cMaxY = 0;
    for (let i = 0; i < ISLAND_COASTLINE.length; i++) {
      const cy = ISLAND_COASTLINE[i][1];
      if (cy < cMinY) cMinY = cy;
      if (cy > cMaxY) cMaxY = cy;
    }
    this.continentMinY = cMinY;
    this.continentMaxY = cMaxY;

    // 1. Pre-allocate chimney smoke pool (zero runtime GC churn)
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      this.smokePool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 3,
        maxR: 11,
        life: 0,
        maxLife: 2.6,
        phase: 0,
        regionStage: 1,
      });
    }

    // 2. Initialize 7 soaring storybook seabirds & origami swallows across the island & ocean
    const birdSpecs: Array<{
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      speed: number;
      phase: number;
      figureEight: boolean;
      scale: number;
      wingSpeed: number;
      kind: 'seabird' | 'origami';
      bodyColor: string;
      tipColor: string;
    }> = [
      {
        cx: 1090,
        cy: 1790,
        rx: 310,
        ry: 112,
        speed: 0.24,
        phase: 0.3,
        figureEight: false,
        scale: 1.08,
        wingSpeed: 7.4,
        kind: 'seabird',
        bodyColor: '#fffdf7',
        tipColor: '#36567d',
      },
      {
        cx: 1965,
        cy: 1625,
        rx: 245,
        ry: 128,
        speed: -0.22,
        phase: 1.5,
        figureEight: false,
        scale: 0.96,
        wingSpeed: 8.1,
        kind: 'origami',
        bodyColor: '#fff7e0',
        tipColor: '#e86a52',
      },
      {
        cx: 560,
        cy: 1320,
        rx: 235,
        ry: 155,
        speed: 0.2,
        phase: 2.4,
        figureEight: true,
        scale: 1.02,
        wingSpeed: 7.0,
        kind: 'seabird',
        bodyColor: '#ffffff',
        tipColor: '#486b92',
      },
      {
        cx: 1365,
        cy: 1250,
        rx: 340,
        ry: 135,
        speed: 0.19,
        phase: 3.7,
        figureEight: true,
        scale: 1.12,
        wingSpeed: 6.8,
        kind: 'origami',
        bodyColor: '#fff9e8',
        tipColor: '#d9951e',
      },
      {
        cx: 2175,
        cy: 1105,
        rx: 215,
        ry: 170,
        speed: -0.23,
        phase: 4.5,
        figureEight: false,
        scale: 0.94,
        wingSpeed: 7.9,
        kind: 'seabird',
        bodyColor: '#fffef9',
        tipColor: '#506480',
      },
      {
        cx: 615,
        cy: 565,
        rx: 245,
        ry: 130,
        speed: 0.22,
        phase: 5.2,
        figureEight: true,
        scale: 1.0,
        wingSpeed: 7.6,
        kind: 'seabird',
        bodyColor: '#f7feff',
        tipColor: '#227c85',
      },
      {
        cx: 2040,
        cy: 515,
        rx: 225,
        ry: 140,
        speed: -0.21,
        phase: 0.95,
        figureEight: false,
        scale: 0.98,
        wingSpeed: 8.2,
        kind: 'origami',
        bodyColor: '#faf2ff',
        tipColor: '#7a4ec2',
      },
    ];

    for (let i = 0; i < birdSpecs.length; i++) {
      const s = birdSpecs[i];
      this.birds.push({
        ...s,
        wingPhase: i * 1.13,
        x: s.cx,
        y: s.cy,
        angle: 0,
        flap: 0,
        gliding: false,
      });
    }

    // 3. Initialize 72 biome-specific atmospheric living particles
    const rng = mulberry32(2531019);

    // W0/W1: 16 drifting flower petals & dandelion seeds
    const petalPalette = ['#fff5e4', '#ffb8cb', '#ffd6e2', '#ffe68a', '#fffaf0'];
    for (let i = 0; i < 16; i++) {
      const isDandelion = i % 3 === 0;
      const minX = 460;
      const maxX = 2060;
      const minY = 1365;
      const maxY = 1815;
      const period = 6.5 + rng() * 5.0;
      this.particles.push({
        kind: isDandelion ? 'dandelion' : 'petal',
        regionStage: i < 4 ? 0 : 1,
        minX,
        maxX,
        minY,
        maxY,
        x: minX + rng() * (maxX - minX),
        y: minY + rng() * (maxY - minY),
        vx: 10 + rng() * 14,
        vy: isDandelion ? -4 + rng() * 8 : 5 + rng() * 9,
        size: isDandelion ? 3.8 + rng() * 2.0 : 3.2 + rng() * 2.2,
        phase: rng() * TWO_PI,
        spinSpeed: 1.6 + rng() * 2.2,
        color: isDandelion ? '#fffdf8' : petalPalette[i % petalPalette.length],
        accent: isDandelion ? '#e2d8c0' : '#f28ca8',
        age: rng() * period,
        period,
      });
    }

    // W2: 14 warm drifting golden sand-glint sparkles
    const sandColors = ['#ffe985', '#ffcb57', '#fff6cc', '#f7b24a'];
    for (let i = 0; i < 14; i++) {
      const minX = 360;
      const maxX = 2320;
      const minY = 980;
      const maxY = 1245;
      const period = 4.2 + rng() * 3.8;
      this.particles.push({
        kind: 'sand_glint',
        regionStage: 2,
        minX,
        maxX,
        minY,
        maxY,
        x: minX + rng() * (maxX - minX),
        y: minY + rng() * (maxY - minY),
        vx: 14 + rng() * 18,
        vy: -3 + rng() * 6,
        size: 3.4 + rng() * 2.6,
        phase: rng() * TWO_PI,
        spinSpeed: 2.2 + rng() * 2.4,
        color: sandColors[i % sandColors.length],
        accent: '#fffef2',
        age: rng() * period,
        period,
      });
    }

    // W3 West: 14 gently falling crisp white snowflakes
    for (let i = 0; i < 14; i++) {
      const minX = 235;
      const maxX = 930;
      const minY = 640;
      const maxY = 925;
      const period = 5.5 + rng() * 4.5;
      this.particles.push({
        kind: 'snow',
        regionStage: 3,
        minX,
        maxX,
        minY,
        maxY,
        x: minX + rng() * (maxX - minX),
        y: minY + rng() * (maxY - minY),
        vx: -5 + rng() * 11,
        vy: 14 + rng() * 14,
        size: 2.6 + rng() * 2.4,
        phase: rng() * TWO_PI,
        spinSpeed: 1.2 + rng() * 1.4,
        color: i % 3 === 0 ? '#dff3ff' : '#ffffff',
        accent: '#a9d5f7',
        age: rng() * period,
        period,
      });
    }

    // W3 Center & East: 14 tumbling crimson & amber autumn maple leaves
    const mapleColors = ['#e64b35', '#f28729', '#f7be38', '#cf382b', '#e86f2c'];
    for (let i = 0; i < 14; i++) {
      const minX = 965;
      const maxX = 2225;
      const minY = 665;
      const maxY = 945;
      const period = 5.8 + rng() * 4.4;
      this.particles.push({
        kind: 'maple',
        regionStage: 3,
        minX,
        maxX,
        minY,
        maxY,
        x: minX + rng() * (maxX - minX),
        y: minY + rng() * (maxY - minY),
        vx: 8 + rng() * 15,
        vy: 11 + rng() * 12,
        size: 4.4 + rng() * 2.6,
        phase: rng() * TWO_PI,
        spinSpeed: 2.0 + rng() * 2.6,
        color: mapleColors[i % mapleColors.length],
        accent: '#7d2015',
        age: rng() * period,
        period,
      });
    }

    // W4 & W5: 14 glowing cyan & violet crystal firefly motes
    for (let i = 0; i < 14; i++) {
      const isSummit = i >= 10;
      const isWestLagoon = !isSummit && i % 2 === 0;
      const minX = isSummit ? 960 : isWestLagoon ? 470 : 1380;
      const maxX = isSummit ? 1700 : isWestLagoon ? 1280 : 2120;
      const minY = isSummit ? Math.max(76, this.continentMinY + 34) : 345;
      const maxY = isSummit ? 265 : 570;
      const period = 5.0 + rng() * 4.2;
      this.particles.push({
        kind: 'firefly',
        regionStage: isSummit ? 5 : 4,
        minX,
        maxX,
        minY,
        maxY,
        x: minX + rng() * (maxX - minX),
        y: minY + rng() * (maxY - minY),
        vx: (rng() - 0.5) * 14,
        vy: -5 - rng() * 8,
        size: 3.2 + rng() * 2.4,
        phase: rng() * TWO_PI,
        spinSpeed: 2.6 + rng() * 2.2,
        color: isWestLagoon ? '#6ef7e8' : isSummit ? '#d8a6ff' : '#b78cff',
        accent: isWestLagoon ? '#e6fffb' : '#f7ebff',
        age: rng() * period,
        period,
      });
    }

    // 4. Subtle storybook breeze ribbons drifting gracefully across the map
    this.breezes.push(
      { x: 760, y: 1580, length: 92, amp: 14, speed: 58, phase: 0.4, period: 6.2, regionStage: 1 },
      { x: 1640, y: 1480, length: 84, amp: 12, speed: 54, phase: 2.1, period: 6.8, regionStage: 1 },
      { x: 1120, y: 1120, length: 102, amp: 15, speed: 64, phase: 3.9, period: 5.9, regionStage: 2 },
      { x: 1460, y: 810, length: 90, amp: 13, speed: 56, phase: 1.2, period: 6.5, regionStage: 3 },
      { x: 960, y: 465, length: 96, amp: 14, speed: 60, phase: 4.8, period: 6.1, regionStage: 4 },
    );

    // Initialize bird poses cleanly before first render
    this.updateBirds(0);
  }

  private spawnSmokePuff(
    x: number,
    y: number,
    regionStage: number,
    initialAge = 0,
    seedPhase = 0,
  ): void {
    const p = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE_PUFFS;
    const maxLife = 2.4 + ((this.smokeCursor * 37) % 10) * 0.1;
    const vx = 8.5 + ((this.smokeCursor * 19) % 8);
    const vy = -(18 + ((this.smokeCursor * 23) % 9));
    p.active = true;
    p.regionStage = regionStage;
    p.maxLife = maxLife;
    p.life = initialAge;
    p.vx = vx;
    p.vy = vy;
    p.r = 3.2;
    p.maxR = 10.5 + ((this.smokeCursor * 13) % 4);
    p.phase = seedPhase + this.smokeCursor * 0.73;
    p.x = x + vx * initialAge + Math.sin(p.phase + initialAge * 2.0) * 5;
    p.y = y + vy * initialAge;
  }

  private updateBirds(elapsed: number): void {
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      const t = elapsed * b.speed + b.phase;
      let x: number;
      let y: number;
      let vx: number;
      let vy: number;

      if (b.figureEight) {
        x = b.cx + Math.sin(t) * b.rx;
        y = b.cy + Math.sin(t * 2) * b.ry * 0.65;
        vx = Math.cos(t) * b.rx * b.speed;
        vy = Math.cos(t * 2) * b.ry * 1.3 * b.speed;
      } else {
        x = b.cx + Math.cos(t) * b.rx;
        y = b.cy + Math.sin(t) * b.ry;
        vx = -Math.sin(t) * b.rx * b.speed;
        vy = Math.cos(t) * b.ry * b.speed;
      }

      b.x = x;
      b.y = y;
      b.angle = Math.atan2(vy, vx);

      // Alternate lively flapping bursts with smooth soaring glides
      const glideWave = Math.sin(elapsed * 0.72 + b.wingPhase);
      b.gliding = glideWave > 0.34;
      b.flap = b.gliding
        ? 0.22 + Math.sin(elapsed * 1.8 + b.wingPhase) * 0.08
        : Math.sin(elapsed * b.wingSpeed + b.wingPhase);
    }
  }

  public update(
    dt: number,
    elapsed: number,
    anchors: LivingAnchors,
    activeStage: number,
    cloudOpacity: number,
  ): void {
    const stepDt = Math.min(0.05, Math.max(0, dt));
    const fogActive = cloudOpacity > 0.75;

    // Seed gentle rising trails above every chimney on first update so cottages look cozy immediately
    if (!this.seededInitialSmoke && anchors.chimneys.length > 0) {
      this.seededInitialSmoke = true;
      for (let i = 0; i < anchors.chimneys.length; i++) {
        const ch = anchors.chimneys[i];
        this.spawnSmokePuff(ch.x, ch.y, ch.regionStage, 0.55 + (i % 3) * 0.35, i * 1.4);
        this.spawnSmokePuff(ch.x, ch.y, ch.regionStage, 1.45 + (i % 2) * 0.3, i * 2.1);
      }
    }

    // 1. Update & emit chimney smoke puffs
    this.smokeTimer += stepDt;
    if (this.smokeTimer >= 0.42 && anchors.chimneys.length > 0) {
      this.smokeTimer = 0;
      for (let i = 0; i < anchors.chimneys.length; i++) {
        const ch = anchors.chimneys[i];
        if (fogActive && ch.regionStage > activeStage) continue;
        // Stagger emission subtly across chimneys so puffs don't march in lockstep
        if (((Math.floor(elapsed * 2.4) + i) & 1) === 0 || anchors.chimneys.length <= 8) {
          this.spawnSmokePuff(ch.x, ch.y, ch.regionStage, 0, elapsed + i * 1.3);
        }
      }
    }

    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      const p = this.smokePool[i];
      if (!p.active) continue;
      p.life += stepDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      const prog = p.life / p.maxLife;
      const windSway = Math.cos(elapsed * 2.1 + p.phase + prog * 3.0) * 9.5;
      p.x += (p.vx + windSway) * stepDt;
      p.y += p.vy * (1 - prog * 0.35) * stepDt;
      p.r = 3.2 + (p.maxR - 3.2) * Math.pow(prog, 0.72);
    }

    // 2. Update soaring seabirds & origami swallows
    this.updateBirds(elapsed);

    // 3. Update pooled biome atmospheric particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (fogActive && p.regionStage > activeStage) continue;

      p.age += stepDt;
      if (p.age >= p.period) {
        p.age -= p.period;
      }

      if (p.kind === 'firefly') {
        const wanderX = Math.sin(elapsed * 1.35 + p.phase) * 14;
        const wanderY = Math.cos(elapsed * 1.1 + p.phase * 1.4) * 11;
        p.x += (p.vx * 0.4 + wanderX) * stepDt;
        p.y += (p.vy * 0.35 + wanderY) * stepDt;
      } else if (p.kind === 'snow') {
        p.x += (p.vx + Math.sin(elapsed * 1.8 + p.phase) * 11) * stepDt;
        p.y += p.vy * stepDt;
      } else if (p.kind === 'maple') {
        p.x += (p.vx + Math.sin(elapsed * 2.4 + p.phase) * 18) * stepDt;
        p.y += (p.vy + Math.cos(elapsed * 2.2 + p.phase) * 5) * stepDt;
      } else {
        p.x += (p.vx + Math.sin(elapsed * 1.6 + p.phase) * 10) * stepDt;
        p.y += (p.vy + Math.cos(elapsed * 1.9 + p.phase) * 7) * stepDt;
      }

      // Wrap seamlessly inside biome bounds
      if (p.x > p.maxX) p.x = p.minX + (p.x - p.maxX);
      else if (p.x < p.minX) p.x = p.maxX - (p.minX - p.x);
      if (p.y > p.maxY) p.y = p.minY + (p.y - p.maxY);
      else if (p.y < p.minY) p.y = p.maxY - (p.minY - p.y);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    anchors: LivingAnchors,
    activeStage: number,
    cloudOpacity: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    const fogHeavy = cloudOpacity > 0.78;
    const fogFrontierY =
      activeStage < 5 && cloudOpacity > 0.4
        ? (STAGE_FOG_SOUTH_FRONTIER_Y[activeStage + 1] ?? 296)
        : -9999;

    // 1. Rotating NW Lighthouse Searchlight Beam (warm sweeping maritime glow!)
    this.renderLighthouses(ctx, elapsed, anchors, activeStage, fogHeavy, minX, maxX, minY, maxY);

    // 2. Gentle Wind Sway Accents (fluttering banners, palm frond glints, tree sway & breeze ribbons)
    this.renderWindSways(ctx, elapsed, anchors, activeStage, fogHeavy, minX, maxX, minY, maxY);
    this.renderBreezeRibbons(ctx, elapsed, activeStage, fogHeavy, minX, maxX, minY, maxY);

    // 3. Rising Warm-Cream Chimney Smoke Puffs
    this.renderChimneySmoke(ctx, activeStage, fogHeavy, minX, maxX, minY, maxY);

    // 4. Biome-Specific Living Atmospheric Particles (petals, sand glints, snow, maple, fireflies)
    this.renderBiomeParticles(ctx, elapsed, activeStage, fogHeavy, minX, maxX, minY, maxY);

    // 5. Soaring Storybook Seabirds & Origami Swallows + Ground/Sea Shadows (+26, +34)
    this.renderBirds(ctx, activeStage, fogFrontierY, cloudOpacity, minX, maxX, minY, maxY);
  }

  private renderLighthouses(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    anchors: LivingAnchors,
    activeStage: number,
    fogHeavy: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    for (let i = 0; i < anchors.lighthouses.length; i++) {
      const lh = anchors.lighthouses[i];
      if (fogHeavy && lh.regionStage > activeStage) continue;
      const beamLen = 265 * lh.scale;
      if (
        lh.beamX < minX - beamLen ||
        lh.beamX > maxX + beamLen ||
        lh.beamY < minY - beamLen ||
        lh.beamY > maxY + beamLen
      ) {
        continue;
      }

      const angle = elapsed * 0.64 + i * 2.15;

      ctx.save();
      ctx.translate(lh.beamX, lh.beamY);

      // Rotating main maritime searchlight cone + opposing Fresnel lens back-beam
      ctx.save();
      ctx.rotate(angle);

      // Outer warm golden beam cone
      const outerGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
      outerGrad.addColorStop(0.0, 'rgba(255, 246, 184, 0.42)');
      outerGrad.addColorStop(0.38, 'rgba(255, 232, 134, 0.20)');
      outerGrad.addColorStop(0.78, 'rgba(255, 224, 118, 0.06)');
      outerGrad.addColorStop(1.0, 'rgba(255, 224, 118, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(0, -3 * lh.scale);
      ctx.lineTo(beamLen, -beamLen * 0.27);
      ctx.arc(0, 0, beamLen, -0.265, 0.265);
      ctx.lineTo(0, 3 * lh.scale);
      ctx.closePath();
      ctx.fill();

      // Inner luminous sunlit beam core
      const coreLen = beamLen * 0.82;
      const coreGrad = ctx.createLinearGradient(0, 0, coreLen, 0);
      coreGrad.addColorStop(0.0, 'rgba(255, 254, 230, 0.52)');
      coreGrad.addColorStop(0.45, 'rgba(255, 244, 178, 0.20)');
      coreGrad.addColorStop(1.0, 'rgba(255, 244, 178, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(0, -1.5 * lh.scale);
      ctx.lineTo(coreLen, -coreLen * 0.11);
      ctx.lineTo(coreLen, coreLen * 0.11);
      ctx.lineTo(0, 1.5 * lh.scale);
      ctx.closePath();
      ctx.fill();

      // Subtle opposing back-beam
      const backLen = beamLen * 0.46;
      const backGrad = ctx.createLinearGradient(0, 0, -backLen, 0);
      backGrad.addColorStop(0.0, 'rgba(255, 242, 172, 0.20)');
      backGrad.addColorStop(1.0, 'rgba(255, 242, 172, 0)');
      ctx.fillStyle = backGrad;
      ctx.beginPath();
      ctx.moveTo(0, -2 * lh.scale);
      ctx.lineTo(-backLen, -backLen * 0.2);
      ctx.lineTo(-backLen, backLen * 0.2);
      ctx.lineTo(0, 2 * lh.scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Layered concentric lantern halo & star glint at lantern core (zero shadowBlur!)
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.2 + i);
      ctx.fillStyle = 'rgba(255, 236, 138, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 20 * lh.scale * pulse, 0, TWO_PI);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 248, 198, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, 10.5 * lh.scale * pulse, 0, TWO_PI);
      ctx.fill();

      ctx.fillStyle = '#fffef4';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2 * lh.scale, 0, TWO_PI);
      ctx.fill();

      ctx.restore();
    }
  }

  private renderWindSways(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    anchors: LivingAnchors,
    activeStage: number,
    fogHeavy: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    for (let i = 0; i < anchors.sways.length; i++) {
      const sw = anchors.sways[i];
      if (fogHeavy && sw.regionStage > activeStage) continue;
      if (sw.x < minX - 65 || sw.x > maxX + 65 || sw.y < minY - 75 || sw.y > maxY + 65) {
        continue;
      }

      const gust =
        Math.sin(elapsed * 2.25 + sw.phase + sw.x * 0.0042) +
        Math.sin(elapsed * 3.8 + sw.phase * 1.6) * 0.32;
      const s = sw.scale;

      ctx.save();
      ctx.translate(sw.x, sw.y);

      if (sw.kind === 'flag') {
        // Lively fluttering storybook swallowtail pennant
        const len = 24 * s;
        const h = 9.5 * s;
        const wave1 = gust * 3.2 * s;
        const wave2 = Math.sin(elapsed * 4.6 + sw.phase + 1.1) * 4.2 * s;

        ctx.fillStyle = sw.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.4, 1.8 * s);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.5);
        ctx.quadraticCurveTo(len * 0.5, -h * 0.5 + wave1, len, -h * 0.35 + wave2);
        ctx.lineTo(len * 0.78, wave2 * 0.85);
        ctx.lineTo(len, h * 0.45 + wave2);
        ctx.quadraticCurveTo(len * 0.5, h * 0.5 + wave1, 0, h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sunlit silk highlight along top ridge of flag
        ctx.strokeStyle = 'rgba(255, 252, 232, 0.65)';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(2 * s, -h * 0.25);
        ctx.quadraticCurveTo(len * 0.45, -h * 0.25 + wave1 * 0.9, len * 0.82, -h * 0.15 + wave2 * 0.8);
        ctx.stroke();
      } else if (sw.kind === 'palm') {
        // Breezy swaying sunlit palm frond tips & golden-emerald glints
        const swayAng = gust * 0.095;
        ctx.rotate(swayAng);
        ctx.lineCap = 'round';
        for (let f = -1; f <= 1; f++) {
          const dir = f === 0 ? 1 : f;
          const reach = (18 + (f === 0 ? 5 : 0)) * s;
          const lift = (f === 0 ? -9 : -3) * s;
          ctx.strokeStyle = sw.color;
          ctx.globalAlpha = 0.78;
          ctx.lineWidth = 2.6 * s;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(dir * reach * 0.55, lift - 4 * s, dir * reach, lift + 4 * s + gust * 1.8 * s);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(232, 255, 148, 0.55)';
          ctx.lineWidth = 1.1 * s;
          ctx.beginPath();
          ctx.moveTo(dir * 3 * s, -1 * s);
          ctx.quadraticCurveTo(dir * reach * 0.5, lift - 5 * s, dir * reach * 0.85, lift + 1.5 * s + gust * 1.4 * s);
          ctx.stroke();
        }
      } else {
        // Subtle sunlit foliage rustle glint along swaying tree crown
        const dx = gust * 2.6 * s;
        const dy = Math.abs(gust) * 0.7 * s;
        ctx.globalAlpha = 0.28 + 0.14 * Math.sin(elapsed * 2.5 + sw.phase);
        ctx.fillStyle = sw.color;
        ctx.beginPath();
        ctx.ellipse(dx - 5 * s, dy - 4 * s, 9.5 * s, 5.2 * s, gust * 0.08, 0, TWO_PI);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(dx + 6 * s, dy + 1 * s, 7.2 * s, 4.0 * s, gust * 0.06, 0, TWO_PI);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderBreezeRibbons(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    activeStage: number,
    fogHeavy: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < this.breezes.length; i++) {
      const br = this.breezes[i];
      if (fogHeavy && br.regionStage > activeStage) continue;

      const u = ((elapsed + br.phase) % br.period) / br.period;
      // Only visible during the graceful middle 65% of its cycle
      if (u > 0.65) continue;
      const t = u / 0.65;
      const alpha = Math.sin(t * Math.PI) * 0.34;
      const bx = br.x + (t - 0.5) * br.speed * 2.6;
      const by = br.y + Math.sin(t * TWO_PI + br.phase) * br.amp;

      if (bx < minX - 130 || bx > maxX + 130 || by < minY - 50 || by > maxY + 50) continue;

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fffef6';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      const halfL = br.length * 0.5;
      ctx.moveTo(bx - halfL, by + 3);
      ctx.bezierCurveTo(
        bx - halfL * 0.25,
        by - br.amp * 0.75,
        bx + halfL * 0.3,
        by + br.amp * 0.65,
        bx + halfL,
        by - 4,
      );
      ctx.stroke();

      // Tiny storybook spiral curl at ribbon tip
      const curlR = 6.5;
      ctx.beginPath();
      ctx.arc(bx + halfL, by - 4 - curlR, curlR, Math.PI * 0.5, Math.PI * 1.95, true);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderChimneySmoke(
    ctx: CanvasRenderingContext2D,
    activeStage: number,
    fogHeavy: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    ctx.save();
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      const p = this.smokePool[i];
      if (!p.active) continue;
      if (fogHeavy && p.regionStage > activeStage) continue;
      if (p.x < minX - 24 || p.x > maxX + 24 || p.y < minY - 24 || p.y > maxY + 24) continue;

      const prog = p.life / p.maxLife;
      // Smooth fade-in then long gentle dissolve
      const fadeIn = Math.min(1, prog / 0.16);
      const fadeOut = 1 - prog;
      const alpha = fadeIn * fadeOut * fadeOut * 0.64;
      if (alpha <= 0.02) continue;

      ctx.globalAlpha = alpha;
      // Warm cream puff body
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TWO_PI);
      ctx.fill();

      // Delicate warm-taupe crescent shadow & crisp whisper rim
      ctx.fillStyle = 'rgba(210, 198, 186, 0.52)';
      ctx.beginPath();
      ctx.arc(p.x + p.r * 0.16, p.y + p.r * 0.2, p.r * 0.76, 0, TWO_PI);
      ctx.fill();

      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.18, p.y - p.r * 0.18, p.r * 0.68, 0, TWO_PI);
      ctx.fill();

      ctx.strokeStyle = 'rgba(43, 22, 62, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderBiomeParticles(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    activeStage: number,
    fogHeavy: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (fogHeavy && p.regionStage > activeStage) continue;
      if (p.x < minX - 24 || p.x > maxX + 24 || p.y < minY - 24 || p.y > maxY + 24) continue;

      // Soft envelope at wrap/period boundaries so no particle ever visibly pops
      const env = Math.sin((p.age / p.period) * Math.PI);
      const baseAlpha = Math.max(0, Math.min(1, env * 1.45));
      if (baseAlpha <= 0.02) continue;

      if (p.kind === 'petal') {
        const rot = elapsed * p.spinSpeed + p.phase;
        const tumble = 0.45 + 0.55 * Math.abs(Math.cos(rot * 0.8));
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.9;
        ctx.translate(p.x, p.y);
        ctx.rotate(rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(43, 22, 62, 0.34)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.58 * tumble, 0, 0, TWO_PI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'dandelion') {
        const tilt = Math.sin(elapsed * 2.2 + p.phase) * 0.35;
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.86;
        ctx.translate(p.x, p.y);
        ctx.rotate(tilt);
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.82)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, p.size * 1.25);
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, -p.size * 0.25, p.size * 0.62, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(0, p.size * 1.3, 1.1, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'sand_glint') {
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * p.spinSpeed + p.phase));
        const r = p.size * (0.65 + 0.45 * twinkle);
        ctx.save();
        ctx.globalAlpha = baseAlpha * twinkle * 0.9;
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.3, -r * 0.3);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.3, r * 0.3);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.3, r * 0.3);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.3, -r * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.25, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'snow') {
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.92;
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.72, 0, TWO_PI);
        ctx.fill();
        if (p.size > 3.8) {
          ctx.rotate(elapsed * p.spinSpeed + p.phase);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.05;
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * -p.size, Math.sin(a) * -p.size);
            ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (p.kind === 'maple') {
        const rot = elapsed * p.spinSpeed + p.phase;
        const flipX = Math.cos(rot * 1.15);
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(rot * 0.65);
        ctx.scale(Math.max(0.32, Math.abs(flipX)) * (flipX < 0 ? -1 : 1), 1);
        const s = p.size;
        // Crisp 3-lobe storybook maple leaf silhouette
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.0;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.35, -s * 0.35);
        ctx.lineTo(s * 0.95, -s * 0.22);
        ctx.lineTo(s * 0.48, s * 0.28);
        ctx.lineTo(s * 0.6, s * 0.82);
        ctx.lineTo(0, s * 0.5);
        ctx.lineTo(-s * 0.6, s * 0.82);
        ctx.lineTo(-s * 0.48, s * 0.28);
        ctx.lineTo(-s * 0.95, -s * 0.22);
        ctx.lineTo(-s * 0.35, -s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // Crystal firefly mote (2 concentric luminous circles, ZERO shadowBlur!)
        const pulse = 0.45 + 0.55 * Math.sin(elapsed * p.spinSpeed + p.phase);
        const alpha = baseAlpha * (0.45 + 0.55 * pulse);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (2.1 + 0.7 * pulse), 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1.05 + 0.25 * pulse), 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.48, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderBirds(
    ctx: CanvasRenderingContext2D,
    activeStage: number,
    fogFrontierY: number,
    cloudOpacity: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
  ): void {
    const shadowOffX = 26;
    const shadowOffY = 34;

    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      // Skip birds deep inside veiled cloud regions
      if (activeStage < 5 && cloudOpacity > 0.78 && b.y < fogFrontierY - 20) continue;
      if (b.x < minX - 65 || b.x > maxX + 65 || b.y < minY - 65 || b.y > maxY + 65) continue;

      const s = b.scale;
      const wingSpan = 13.5 * s;
      const wingSweep = b.flap * 7.5 * s;
      const wingCurl = -3.8 * s + b.flap * 4.5 * s;

      // 1. Soft translucent ground/sea shadow offset by (+26, +34)
      ctx.save();
      ctx.translate(b.x + shadowOffX, b.y + shadowOffY);
      ctx.rotate(b.angle);
      ctx.scale(0.84, 0.78);
      ctx.globalAlpha = 0.17;
      ctx.fillStyle = '#1b1230';
      ctx.beginPath();
      ctx.moveTo(7 * s, 0);
      ctx.quadraticCurveTo(1 * s, -wingSpan * 0.55, -3 * s - wingSweep * 0.25, -wingSpan + wingCurl * 0.35);
      ctx.quadraticCurveTo(-5 * s, -wingSpan * 0.22, -7 * s, 0);
      ctx.quadraticCurveTo(-5 * s, wingSpan * 0.22, -3 * s - wingSweep * 0.25, wingSpan - wingCurl * 0.35);
      ctx.quadraticCurveTo(1 * s, wingSpan * 0.55, 7 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Crisp soaring storybook bird / origami swallow silhouette
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (b.kind === 'origami') {
        // Folded geometric origami swallow with bright top crease & colored tail/wingtips
        ctx.fillStyle = b.bodyColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(9.5 * s, 0);
        ctx.lineTo(-1.5 * s, -wingSpan + wingSweep * 0.32);
        ctx.lineTo(-4.8 * s, -3.2 * s);
        ctx.lineTo(-10.5 * s, -4.5 * s);
        ctx.lineTo(-6.2 * s, 0);
        ctx.lineTo(-10.5 * s, 4.5 * s);
        ctx.lineTo(-4.8 * s, 3.2 * s);
        ctx.lineTo(-1.5 * s, wingSpan - wingSweep * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Colored accent fold on trailing wing halves
        ctx.fillStyle = b.tipColor;
        ctx.beginPath();
        ctx.moveTo(2 * s, 0);
        ctx.lineTo(-1.8 * s, -wingSpan + wingSweep * 0.32);
        ctx.lineTo(-4.6 * s, -2.8 * s);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(2 * s, 0);
        ctx.lineTo(-1.8 * s, wingSpan - wingSweep * 0.32);
        ctx.lineTo(-4.6 * s, 2.8 * s);
        ctx.closePath();
        ctx.fill();

        // Central origami ridge line
        ctx.strokeStyle = 'rgba(43, 22, 62, 0.45)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(8.5 * s, 0);
        ctx.lineTo(-6.0 * s, 0);
        ctx.stroke();
      } else {
        // Sweeping curved storybook seabird with graceful animated V-wings
        ctx.fillStyle = b.bodyColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(8.5 * s, 0);
        ctx.quadraticCurveTo(3 * s, -wingSpan * 0.48, -2.5 * s - wingSweep * 0.2, -wingSpan + wingCurl * 0.45);
        ctx.quadraticCurveTo(-4.2 * s, -wingSpan * 0.28, -7.8 * s, -1.8 * s);
        ctx.lineTo(-5.5 * s, 0);
        ctx.lineTo(-7.8 * s, 1.8 * s);
        ctx.quadraticCurveTo(-4.2 * s, wingSpan * 0.28, -2.5 * s - wingSweep * 0.2, wingSpan - wingCurl * 0.45);
        ctx.quadraticCurveTo(3 * s, wingSpan * 0.48, 8.5 * s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dark maritime wingtips
        ctx.strokeStyle = b.tipColor;
        ctx.lineWidth = 2.0 * s;
        ctx.beginPath();
        ctx.moveTo(-0.4 * s, -wingSpan * 0.65 + wingCurl * 0.25);
        ctx.lineTo(-2.5 * s - wingSweep * 0.2, -wingSpan + wingCurl * 0.45);
        ctx.moveTo(-0.4 * s, wingSpan * 0.65 - wingCurl * 0.25);
        ctx.lineTo(-2.5 * s - wingSweep * 0.2, wingSpan - wingCurl * 0.45);
        ctx.stroke();

        // Tiny golden beak accent
        ctx.fillStyle = '#f2a93b';
        ctx.beginPath();
        ctx.arc(8.4 * s, 0, 1.4 * s, 0, TWO_PI);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
