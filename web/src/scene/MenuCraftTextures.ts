/**
 * 100% Code-Crafted Luxury Storybook Texture & Illustration Primitives
 * "Dedot: Derail the Error"
 *
 * Seluruh tekstur (kertas cat air, batu pasir ashlar, serat kayu kenari, rumput padang,
 * genteng terakota, keranjang rotan, awan volumetrik berbayang, desa kayu, kincir angin,
 * viaduk lengkung 3D berukir, dan Kereta Uap Victoria ber-piston nyata) dibuat 100% dengan
 * kode Canvas 2D prosedural agar serasi total dengan garis tinta #2b163e dan kemewahan
 * 4 tombol Main Menu & Emblem Dedot — ZERO gambar hasil generate AI!
 */

import { drawChibiGuardian } from './MenuDioramaArt.ts';

export const INK = '#2b163e';
export const INK_SOFT = 'rgba(43, 22, 62, 0.58)';

export interface CraftPatterns {
  paperGrain: CanvasPattern | null;
  stoneSpeckle: CanvasPattern | null;
  woodGrain: CanvasPattern | null;
  meadowGrain: CanvasPattern | null;
}

/** Deterministic fast PRNG for consistent hand-crafted placement (no jitter across resizes). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bake tactile seamless procedural material patterns once on offscreen canvases. */
export function createCraftPatterns(ctx: CanvasRenderingContext2D): CraftPatterns {
  const rng = mulberry32(253101);

  // 1. Fine cold-press storybook paper tooth grain (128x128)
  const paperC = document.createElement('canvas');
  paperC.width = 128;
  paperC.height = 128;
  const pc = paperC.getContext('2d');
  if (pc) {
    for (let i = 0; i < 1800; i++) {
      const x = rng() * 128;
      const y = rng() * 128;
      const bright = rng() > 0.45;
      pc.fillStyle = bright
        ? `rgba(255, 250, 236, ${0.025 + rng() * 0.045})`
        : `rgba(74, 48, 88, ${0.018 + rng() * 0.036})`;
      pc.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 1.6);
    }
    // Subtle woven cotton fiber lines
    pc.strokeStyle = 'rgba(255, 248, 232, 0.035)';
    pc.lineWidth = 0.8;
    for (let y = 2; y < 128; y += 6) {
      pc.beginPath();
      pc.moveTo(0, y);
      pc.lineTo(128, y + (rng() - 0.5) * 2);
      pc.stroke();
    }
  }

  // 2. Weathered cream-sandstone micro-speckle (96x96)
  const stoneC = document.createElement('canvas');
  stoneC.width = 96;
  stoneC.height = 96;
  const sc = stoneC.getContext('2d');
  if (sc) {
    for (let i = 0; i < 750; i++) {
      const x = rng() * 96;
      const y = rng() * 96;
      const r = 0.6 + rng() * 1.4;
      sc.fillStyle =
        rng() > 0.5
          ? `rgba(116, 82, 48, ${0.06 + rng() * 0.09})`
          : `rgba(255, 250, 235, ${0.07 + rng() * 0.1})`;
      sc.beginPath();
      sc.arc(x, y, r, 0, Math.PI * 2);
      sc.fill();
    }
  }

  // 3. Carved warm walnut woodgrain (96x64)
  const woodC = document.createElement('canvas');
  woodC.width = 96;
  woodC.height = 64;
  const wc = woodC.getContext('2d');
  if (wc) {
    for (let y = 0; y < 64; y += 3) {
      wc.strokeStyle =
        y % 6 === 0 ? 'rgba(66, 32, 14, 0.16)' : 'rgba(255, 224, 172, 0.10)';
      wc.lineWidth = 1.1;
      wc.beginPath();
      wc.moveTo(0, y);
      wc.bezierCurveTo(32, y + (rng() - 0.5) * 3, 64, y + (rng() - 0.5) * 3, 96, y);
      wc.stroke();
    }
  }

  // 4. Painterly dappled meadow grass texture (96x96)
  const grassC = document.createElement('canvas');
  grassC.width = 96;
  grassC.height = 96;
  const gc = grassC.getContext('2d');
  if (gc) {
    for (let i = 0; i < 240; i++) {
      const x = rng() * 96;
      const y = rng() * 96;
      const len = 3 + rng() * 5;
      const tilt = (rng() - 0.5) * 3;
      gc.strokeStyle =
        rng() > 0.45
          ? `rgba(218, 248, 128, ${0.08 + rng() * 0.1})`
          : `rgba(26, 94, 58, ${0.07 + rng() * 0.09})`;
      gc.lineWidth = 1.1;
      gc.beginPath();
      gc.moveTo(x, y);
      gc.lineTo(x + tilt, y - len);
      gc.stroke();
    }
  }

  return {
    paperGrain: ctx.createPattern(paperC, 'repeat'),
    stoneSpeckle: ctx.createPattern(stoneC, 'repeat'),
    woodGrain: ctx.createPattern(woodC, 'repeat'),
    meadowGrain: ctx.createPattern(grassC, 'repeat'),
  };
}

/** Draw a plush multi-puff volumetric storybook cloud with warm top highlight, cool shaded belly & craft stitch. */
export function drawVolumetricCloud(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  depthAlpha = 1,
  withStitch = true,
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);
  c.globalAlpha = depthAlpha;

  const traceOuter = () => {
    c.beginPath();
    c.moveTo(-98, 30);
    c.bezierCurveTo(-126, 30, -130, -8, -94, -15);
    c.bezierCurveTo(-92, -48, -54, -60, -28, -44);
    c.bezierCurveTo(-14, -76, 36, -74, 50, -40);
    c.bezierCurveTo(80, -54, 110, -34, 102, -6);
    c.bezierCurveTo(132, 0, 126, 30, 92, 30);
    c.closePath();
  };

  // Soft atmospheric drop halo behind cloud (ZERO shadowBlur — crisp & 100x faster on laptops!)
  c.save();
  c.translate(0, 7);
  traceOuter();
  c.fillStyle = 'rgba(72, 108, 168, 0.16)';
  c.fill();
  c.restore();

  const bodyG = c.createLinearGradient(0, -72, 0, 32);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.54, '#fffaf1');
  bodyG.addColorStop(0.84, '#e6eefb');
  bodyG.addColorStop(1, '#cfdcf5');
  traceOuter();
  c.fillStyle = bodyG;
  c.fill();

  // Clip interior for sculpted puff shadows & sunlit highlights
  c.save();
  traceOuter();
  c.clip();

  // Cool periwinkle sculpted lower cloud belly
  const bellyG = c.createLinearGradient(0, 0, 0, 34);
  bellyG.addColorStop(0, 'rgba(176, 198, 236, 0)');
  bellyG.addColorStop(0.55, 'rgba(176, 198, 236, 0.34)');
  bellyG.addColorStop(1, 'rgba(142, 168, 218, 0.56)');
  c.fillStyle = bellyG;
  c.fillRect(-135, -4, 270, 40);

  // Sculpted sunlit secondary puff dome highlight (top-left golden morning light)
  c.fillStyle = 'rgba(255, 253, 240, 0.85)';
  c.beginPath();
  c.arc(-52, -26, 26, Math.PI * 1.05, Math.PI * 1.9);
  c.arc(10, -40, 33, Math.PI * 1.05, Math.PI * 1.9);
  c.arc(68, -22, 24, Math.PI * 1.05, Math.PI * 1.88);
  c.fill();

  // Subtle internal puff shadow arcs
  c.strokeStyle = 'rgba(164, 184, 224, 0.45)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(-44, 6, 24, Math.PI * 0.15, Math.PI * 0.78);
  c.stroke();
  c.beginPath();
  c.arc(24, 8, 28, Math.PI * 0.12, Math.PI * 0.8);
  c.stroke();

  if (withStitch) {
    c.strokeStyle = 'rgba(206, 162, 114, 0.48)';
    c.lineWidth = 1.9;
    c.setLineDash([7, 6]);
    c.save();
    c.scale(0.92, 0.87);
    c.translate(0, 1);
    traceOuter();
    c.stroke();
    c.restore();
    c.setLineDash([]);
  }
  c.restore();

  // Crisp storybook ink outline (softer for far clouds, firmer for near clouds)
  traceOuter();
  c.strokeStyle = depthAlpha > 0.85 ? 'rgba(43, 22, 62, 0.68)' : 'rgba(68, 56, 108, 0.36)';
  c.lineWidth = depthAlpha > 0.85 ? 2.6 : 1.8;
  c.lineJoin = 'round';
  c.stroke();

  c.restore();
}

const cloudStampCache = new Map<string, HTMLCanvasElement>();

/**
 * Pre-bake volumetric storybook cloud onto a small offscreen canvas stamp ONCE so
 * blitting clouds in Title Screen, World Map, or Chibi Cards costs <0.02 ms/frame!
 */
export function drawCachedVolumetricCloud(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  depthAlpha = 1,
  withStitch = true,
): void {
  const key = `${withStitch ? 1 : 0}_${depthAlpha > 0.85 ? 1 : 0}`;
  let stamp = cloudStampCache.get(key);
  if (!stamp) {
    stamp = document.createElement('canvas');
    stamp.width = 300;
    stamp.height = 148;
    const sc = stamp.getContext('2d')!;
    drawVolumetricCloud(sc, 150, 94, 1.0, depthAlpha > 0.85 ? 1 : 0.82, withStitch);
    cloudStampCache.set(key, stamp);
  }
  c.save();
  c.globalAlpha *= depthAlpha;
  c.translate(cx, cy);
  c.scale(scale, scale);
  c.drawImage(stamp, -150, -94, 300, 148);
  c.restore();
}
export function drawArtisanBalloon(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  palette: [string, string, string],
  t: number,
  farFade = 0,
): void {
  const [colA, colB, colTrim] = palette;
  c.save();
  c.translate(cx, cy);
  c.rotate(Math.sin(t * 1.15 + cx * 0.01) * 0.038);
  c.scale(scale, scale);

  // Ropes & Suspension rigging
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-14, 34);
  c.lineTo(-9, 54);
  c.moveTo(14, 34);
  c.lineTo(9, 54);
  c.moveTo(-6, 35);
  c.lineTo(-4, 54);
  c.moveTo(6, 35);
  c.lineTo(4, 54);
  c.stroke();

  // Glowing warm gas burner flame under balloon throat
  const flicker = 0.85 + Math.sin(t * 16 + cx) * 0.18;
  const fg = c.createRadialGradient(0, 41, 1, 0, 41, 11 * flicker);
  fg.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
  fg.addColorStop(0.5, 'rgba(255, 178, 66, 0.65)');
  fg.addColorStop(1, 'rgba(255, 140, 40, 0)');
  c.fillStyle = fg;
  c.beginPath();
  c.arc(0, 41, 11 * flicker, 0, Math.PI * 2);
  c.fill();

  // Woven Wicker Basket with cross-hatch texture
  const basketG = c.createLinearGradient(-13, 52, 13, 72);
  basketG.addColorStop(0, '#e3a664');
  basketG.addColorStop(0.6, '#b87638');
  basketG.addColorStop(1, '#7d4a1e');
  c.fillStyle = basketG;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(-13, 53, 26, 18, [2, 2, 6, 6]);
  c.fill();
  c.stroke();
  // Basket rim lip
  c.fillStyle = '#f0be7a';
  c.beginPath();
  c.roundRect(-15, 51, 30, 5, 2.5);
  c.fill();
  c.stroke();
  // Cross-hatch wicker lines
  c.strokeStyle = 'rgba(62, 28, 12, 0.45)';
  c.lineWidth = 1.1;
  for (let bx = -8; bx <= 8; bx += 5) {
    c.beginPath();
    c.moveTo(bx, 56);
    c.lineTo(bx, 70);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-12, 61);
  c.lineTo(12, 61);
  c.moveTo(-11, 66);
  c.lineTo(11, 66);
  c.stroke();
  // Tiny sandbags hanging on basket sides
  c.fillStyle = '#e8d4ad';
  c.strokeStyle = INK;
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(-15, 62, 3, 0, Math.PI * 2);
  c.arc(15, 62, 3, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Balloon Envelope Silhouette
  const traceEnv = () => {
    c.beginPath();
    c.moveTo(0, -48);
    c.bezierCurveTo(38, -48, 44, -8, 28, 16);
    c.bezierCurveTo(21, 27, 16, 33, 14, 36);
    c.lineTo(-14, 36);
    c.bezierCurveTo(-16, 33, -21, 27, -28, 16);
    c.bezierCurveTo(-44, -8, -38, -48, 0, -48);
    c.closePath();
  };

  c.save();
  traceEnv();
  c.clip();

  // Base fill + vertical gore strips
  c.fillStyle = colA;
  c.fillRect(-48, -52, 96, 94);

  // Center wide gore
  c.fillStyle = colB;
  c.beginPath();
  c.ellipse(0, -6, 15, 52, 0, 0, Math.PI * 2);
  c.fill();

  // Outer curved seam lines
  c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(0, -6, 15, 52, 0, 0, Math.PI * 2);
  c.ellipse(0, -6, 29, 52, 0, 0, Math.PI * 2);
  c.stroke();

  // Decorative scalloped equator belt with brass dots
  c.fillStyle = colTrim;
  c.fillRect(-46, -10, 92, 14);
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-46, -10);
  c.lineTo(46, -10);
  c.moveTo(-46, 4);
  c.lineTo(46, 4);
  c.stroke();
  for (let gx = -32; gx <= 32; gx += 12) {
    c.fillStyle = '#fff5b8';
    c.beginPath();
    c.arc(gx, -3, 2.3, 0, Math.PI * 2);
    c.fill();
  }

  // 3D Spherical Sunlight & Shade overlay (sun from upper-left!)
  const lightG = c.createRadialGradient(-16, -24, 4, 4, -6, 52);
  lightG.addColorStop(0, 'rgba(255, 252, 232, 0.44)');
  lightG.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  lightG.addColorStop(0.78, 'rgba(43, 22, 62, 0.18)');
  lightG.addColorStop(1, 'rgba(30, 14, 52, 0.42)');
  c.fillStyle = lightG;
  c.fillRect(-48, -52, 96, 94);

  // Atmospheric distance veil for far balloons
  if (farFade > 0) {
    c.fillStyle = `rgba(196, 228, 255, ${farFade})`;
    c.fillRect(-48, -52, 96, 94);
  }
  c.restore();

  // Envelope outer ink & brass crown finial
  traceEnv();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.stroke();

  // Brass crown knob on top
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(0, -49, 4, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Throat collar ring
  c.fillStyle = '#d9954c';
  c.beginPath();
  c.roundRect(-15, 33, 30, 5, 2);
  c.fill();
  c.stroke();

  c.restore();
}

/** Draw a richly layered storybook conifer with 5 scalloped overlapping bough tiers & warm rim light (ZERO 3-triangle MS Paint!). */
export function drawLayeredConifer(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
  shadeShift = 0,
): void {
  c.save();
  c.translate(bx, by);
  c.scale(scale, scale);

  // Soft cast shadow on meadow soil
  c.fillStyle = 'rgba(24, 62, 42, 0.28)';
  c.beginPath();
  c.ellipse(6, 2, 26, 6.5, 0, 0, Math.PI * 2);
  c.fill();

  // Flared textured bark trunk embedded into grass
  const trunkG = c.createLinearGradient(-7, 0, 7, 0);
  trunkG.addColorStop(0, '#9e683b');
  trunkG.addColorStop(0.55, '#6b3f22');
  trunkG.addColorStop(1, '#472716');
  c.fillStyle = trunkG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-6, 3);
  c.quadraticCurveTo(-4, -10, -4, -22);
  c.lineTo(4, -22);
  c.quadraticCurveTo(4, -10, 7, 3);
  c.closePath();
  c.fill();
  c.stroke();

  // 5 scalloped overlapping evergreen bough tiers (bottom to top)
  const tiers = [
    { y: -16, w: 32, h: 24 },
    { y: -32, w: 27, h: 23 },
    { y: -47, w: 22, h: 21 },
    { y: -61, w: 16.5, h: 19 },
    { y: -74, w: 11, h: 17 },
  ];

  const lightC = shadeShift > 0 ? '#79c770' : '#65b864';
  const midC = shadeShift > 0 ? '#429652' : '#338348';
  const darkC = shadeShift > 0 ? '#245e3c' : '#1c4f35';

  for (const tier of tiers) {
    const g = c.createLinearGradient(-tier.w, tier.y - tier.h, tier.w, tier.y);
    g.addColorStop(0, lightC);
    g.addColorStop(0.45, midC);
    g.addColorStop(1, darkC);

    c.beginPath();
    c.moveTo(0, tier.y - tier.h);
    c.quadraticCurveTo(tier.w * 0.52, tier.y - tier.h * 0.45, tier.w, tier.y);
    // Scalloped hanging bough underside (3 organic lobes)
    c.quadraticCurveTo(tier.w * 0.65, tier.y + 6, tier.w * 0.34, tier.y + 1);
    c.quadraticCurveTo(0, tier.y + 8, -tier.w * 0.34, tier.y + 1);
    c.quadraticCurveTo(-tier.w * 0.65, tier.y + 6, -tier.w, tier.y);
    c.quadraticCurveTo(-tier.w * 0.52, tier.y - tier.h * 0.45, 0, tier.y - tier.h);
    c.closePath();
    c.fillStyle = g;
    c.fill();

    // Sunlit top-left edge highlight inside each bough
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(206, 248, 134, 0.5)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-2, tier.y - tier.h + 2);
    c.quadraticCurveTo(-tier.w * 0.55, tier.y - tier.h * 0.45, -tier.w + 3, tier.y - 2);
    c.stroke();
    c.restore();

    c.strokeStyle = INK;
    c.lineWidth = 2.1;
    c.lineJoin = 'round';
    c.stroke();
  }

  // Tiny grass tuft anchoring trunk to soil
  c.fillStyle = '#5eb657';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-10, 3);
  c.quadraticCurveTo(-7, -6, -3, 2);
  c.quadraticCurveTo(2, -7, 6, 2);
  c.quadraticCurveTo(10, -4, 12, 3);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore();
}

/** Draw a lush multi-lobe storybook broadleaf oak/meadow tree with dappled sunlit foliage. */
export function drawStorybookOak(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
): void {
  c.save();
  c.translate(bx, by);
  c.scale(scale, scale);

  // Ground shadow
  c.fillStyle = 'rgba(26, 66, 44, 0.25)';
  c.beginPath();
  c.ellipse(5, 2, 24, 6, 0, 0, Math.PI * 2);
  c.fill();

  // Curved bark trunk & forked boughs
  c.fillStyle = '#7d4d2c';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-7, 3);
  c.quadraticCurveTo(-4, -14, -5, -28);
  c.lineTo(5, -28);
  c.quadraticCurveTo(4, -14, 8, 3);
  c.closePath();
  c.fill();
  c.stroke();

  // Lush 4-cluster leafy canopy
  const puffs = [
    { x: -16, y: -36, r: 17, c1: '#86d66b', c2: '#378247' },
    { x: 16, y: -34, r: 16, c1: '#68be5d', c2: '#25613b' },
    { x: 0, y: -50, r: 22, c1: '#a2e378', c2: '#3c8f4c' },
    { x: -4, y: -31, r: 17, c1: '#78cc66', c2: '#2e7542' },
  ];
  for (const p of puffs) {
    const g = c.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, 2, p.x, p.y, p.r * 1.15);
    g.addColorStop(0, p.c1);
    g.addColorStop(0.65, p.c2);
    g.addColorStop(1, '#1d4d32');
    c.fillStyle = g;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Sunlit bright leaf highlight speckles
  c.fillStyle = 'rgba(224, 255, 148, 0.55)';
  c.beginPath();
  c.arc(-10, -56, 5.5, 0, Math.PI * 2);
  c.arc(-22, -42, 4, 0, Math.PI * 2);
  c.arc(3, -46, 3.8, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

/**
 * Draw a detailed storybook half-timbered cottage with stone foundation, tiled terracotta shingle roof,
 * wooden beams, shuttered glowing windows, and brick chimney (100% embedded into hillside!).
 */
export function drawHalfTimberCottage(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
  roofHue: 'terracotta' | 'crimson' | 'ochre' = 'terracotta',
  flip = false,
): { chimneyX: number; chimneyY: number } {
  c.save();
  c.translate(bx, by);
  c.scale(flip ? -scale : scale, scale);

  // Soft hillside ground shadow
  c.fillStyle = 'rgba(24, 62, 42, 0.3)';
  c.beginPath();
  c.ellipse(4, 3, 52, 9, 0, 0, Math.PI * 2);
  c.fill();

  // Brick chimney rising behind roof
  const chimG = c.createLinearGradient(16, -92, 32, -92);
  chimG.addColorStop(0, '#d8c2a6');
  chimG.addColorStop(1, '#9e8268');
  c.fillStyle = chimG;
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(16, -94, 15, 34, 2);
  c.fill();
  c.stroke();
  // Chimney stone lip
  c.fillStyle = '#e8d5bc';
  c.beginPath();
  c.roundRect(13, -97, 21, 6, 2);
  c.fill();
  c.stroke();
  // Subtle brick courses on chimney
  c.strokeStyle = 'rgba(43, 22, 62, 0.35)';
  c.lineWidth = 1.2;
  for (let cy = -86; cy <= -70; cy += 7) {
    c.beginPath();
    c.moveTo(16, cy);
    c.lineTo(31, cy);
    c.stroke();
  }

  // Main plaster wall body (slightly tapered storybook charm)
  const wallG = c.createLinearGradient(-38, -48, 38, 2);
  wallG.addColorStop(0, '#fffaf0');
  wallG.addColorStop(0.65, '#f2e2c8');
  wallG.addColorStop(1, '#d9bfa0');
  c.fillStyle = wallG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-38, 2);
  c.lineTo(-36, -48);
  c.lineTo(36, -48);
  c.lineTo(38, 2);
  c.closePath();
  c.fill();
  c.stroke();

  // Grounded cobblestone stone plinth base
  c.fillStyle = '#a89c8e';
  c.beginPath();
  c.roundRect(-40, -10, 80, 13, 3);
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
  c.lineWidth = 1.4;
  for (let sx = -30; sx <= 30; sx += 12) {
    c.beginPath();
    c.moveTo(sx, -10);
    c.lineTo(sx, 3);
    c.stroke();
  }

  // Dark walnut half-timber framing beams (vertical, horizontal & diagonal braces!)
  c.fillStyle = '#6e4326';
  c.strokeStyle = INK;
  c.lineWidth = 1.7;
  // Horizontal mid-beam
  c.fillRect(-37, -30, 74, 5.5);
  c.strokeRect(-37, -30, 74, 5.5);
  // Corner posts
  c.fillRect(-37, -48, 6, 40);
  c.fillRect(31, -48, 6, 40);
  c.fillRect(-3, -48, 5.5, 40);
  // Diagonal storybook braces
  c.lineWidth = 4.2;
  c.strokeStyle = '#6e4326';
  c.beginPath();
  c.moveTo(-32, -30);
  c.lineTo(-18, -46);
  c.moveTo(32, -30);
  c.lineTo(18, -46);
  c.stroke();

  // Warm recessed shadow right under overhanging roof eaves
  c.fillStyle = 'rgba(43, 22, 62, 0.25)';
  c.fillRect(-36, -48, 72, 9);

  // Arched plank wooden door with brass handle
  const doorG = c.createLinearGradient(-24, -26, -8, 2);
  doorG.addColorStop(0, '#9c6034');
  doorG.addColorStop(1, '#5e3418');
  c.fillStyle = doorG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-25, 2);
  c.lineTo(-25, -18);
  c.arc(-16.5, -18, 8.5, Math.PI, 0);
  c.lineTo(-8, 2);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(-11.5, -10, 2, 0, Math.PI * 2);
  c.fill();

  // Warm glowing mullioned window + sky-blue wooden shutters + flowerbox
  c.fillStyle = '#5ca9e0';
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.fillRect(4, -24, 6, 15);
  c.strokeRect(4, -24, 6, 15);
  c.fillRect(24, -24, 6, 15);
  c.strokeRect(24, -24, 6, 15);

  const winG = c.createRadialGradient(17, -17, 1, 17, -17, 11);
  winG.addColorStop(0, '#fff7be');
  winG.addColorStop(0.6, '#ffcf5e');
  winG.addColorStop(1, '#e8932e');
  c.fillStyle = winG;
  c.fillRect(10, -24, 14, 15);
  c.strokeRect(10, -24, 14, 15);
  c.beginPath();
  c.moveTo(17, -24);
  c.lineTo(17, -9);
  c.moveTo(10, -16.5);
  c.lineTo(24, -16.5);
  c.stroke();
  // Tiny blooming window flowerbox
  c.fillStyle = '#7a4824';
  c.fillRect(8, -9, 18, 4.5);
  c.strokeRect(8, -9, 18, 4.5);
  c.fillStyle = '#5eb857';
  c.beginPath();
  c.arc(13, -10, 3.2, 0, Math.PI * 2);
  c.arc(21, -10, 3.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffde66';
  c.beginPath();
  c.arc(17, -11, 2.2, 0, Math.PI * 2);
  c.fill();

  // Steep pitched storybook roof with INDIVIDUALLY SCALLOPED TERRACOTTA SHINGLES!
  const roofColors: Record<typeof roofHue, [string, string, string]> = {
    terracotta: ['#e87846', '#c9532c', '#963419'],
    crimson: ['#e0525e', '#b5293c', '#821928'],
    ochre: ['#edb045', '#cc8325', '#995b14'],
  };
  const [rc1, rc2, rc3] = roofColors[roofHue];
  const roofG = c.createLinearGradient(-46, -86, 46, -42);
  roofG.addColorStop(0, rc1);
  roofG.addColorStop(0.55, rc2);
  roofG.addColorStop(1, rc3);

  const traceRoof = () => {
    c.beginPath();
    c.moveTo(-48, -42);
    c.quadraticCurveTo(-24, -64, 0, -88);
    c.quadraticCurveTo(24, -64, 48, -42);
    c.lineTo(42, -38);
    c.quadraticCurveTo(0, -44, -42, -38);
    c.closePath();
  };

  c.save();
  traceRoof();
  c.fillStyle = roofG;
  c.fill();
  c.clip();

  // Overlapping shingle rows
  c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
  c.lineWidth = 1.4;
  for (let row = 0; row < 5; row++) {
    const ry = -78 + row * 8.5;
    const halfW = 10 + row * 9;
    for (let sx = -halfW; sx <= halfW; sx += 9) {
      c.beginPath();
      c.arc(sx + (row % 2) * 4.5, ry, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
  }
  // Sunlit left roof highlight ridge
  c.strokeStyle = 'rgba(255, 224, 174, 0.48)';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(-42, -44);
  c.quadraticCurveTo(-20, -64, 0, -84);
  c.stroke();
  c.restore();

  traceRoof();
  c.strokeStyle = INK;
  c.lineWidth = 2.7;
  c.lineJoin = 'round';
  c.stroke();

  // Cute dormer attic window in gable
  c.fillStyle = '#fff5b8';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -56, 6.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(0, -62.5);
  c.lineTo(0, -49.5);
  c.moveTo(-6.5, -56);
  c.lineTo(6.5, -56);
  c.stroke();

  // Shrub bushes hugging cottage corners so it sits 100% embedded in meadow soil!
  c.fillStyle = '#4ea651';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(-38, 0, 10, Math.PI, 0);
  c.arc(-28, 1, 7, Math.PI, 0);
  c.arc(38, 0, 11, Math.PI, 0);
  c.arc(28, 1, 7, Math.PI, 0);
  c.fill();
  c.stroke();

  c.restore();

  return {
    chimneyX: bx + (flip ? -23.5 : 23.5) * scale,
    chimneyY: by - 97 * scale,
  };
}

/** Draw the grounded storybook Wooden Windmill Tower (static body) + helper for rotating lattice sails! */
export function drawWoodenWindmillBase(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
  woodPattern: CanvasPattern | null,
): { hubX: number; hubY: number } {
  c.save();
  c.translate(bx, by);
  c.scale(scale, scale);

  // Soft meadow shadow
  c.fillStyle = 'rgba(24, 62, 42, 0.3)';
  c.beginPath();
  c.ellipse(6, 4, 48, 10, 0, 0, Math.PI * 2);
  c.fill();

  // Tapered timber tower body
  const towerG = c.createLinearGradient(-34, -120, 34, 0);
  towerG.addColorStop(0, '#c88c52');
  towerG.addColorStop(0.55, '#9b6334');
  towerG.addColorStop(1, '#663c1d');
  c.beginPath();
  c.moveTo(-34, 2);
  c.lineTo(-22, -104);
  c.lineTo(22, -104);
  c.lineTo(34, 2);
  c.closePath();
  c.fillStyle = towerG;
  c.fill();
  if (woodPattern) {
    c.save();
    c.clip();
    c.fillStyle = woodPattern;
    c.fillRect(-38, -110, 76, 116);
    c.restore();
  }
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.stroke();

  // Vertical plank grooves
  c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
  c.lineWidth = 1.4;
  for (let px = -16; px <= 16; px += 8) {
    c.beginPath();
    c.moveTo(px * 0.72, -102);
    c.lineTo(px * 1.15, -24);
    c.stroke();
  }

  // Stone masonry base foundation
  const stoneG = c.createLinearGradient(-38, -32, 38, 4);
  stoneG.addColorStop(0, '#e8d8bd');
  stoneG.addColorStop(0.6, '#c7b296');
  stoneG.addColorStop(1, '#947e65');
  c.fillStyle = stoneG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-38, 4);
  c.lineTo(-34, -30);
  c.lineTo(34, -30);
  c.lineTo(38, 4);
  c.closePath();
  c.fill();
  c.stroke();
  // Stone block seams
  c.strokeStyle = 'rgba(43, 22, 62, 0.36)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-36, -18);
  c.lineTo(36, -18);
  c.moveTo(-37, -7);
  c.lineTo(37, -7);
  for (let sx = -24; sx <= 24; sx += 16) {
    c.moveTo(sx, -30);
    c.lineTo(sx, -18);
    c.moveTo(sx + 8, -18);
    c.lineTo(sx + 8, -7);
    c.moveTo(sx, -7);
    c.lineTo(sx, 4);
  }
  c.stroke();

  // Wooden gallery catwalk deck around waist
  c.fillStyle = '#854f28';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(-41, -36, 82, 7, 3);
  c.fill();
  c.stroke();
  // Gallery railing posts
  c.lineWidth = 1.9;
  c.beginPath();
  c.moveTo(-39, -45);
  c.lineTo(39, -45);
  for (let rx = -37; rx <= 37; rx += 9.25) {
    c.moveTo(rx, -45);
    c.lineTo(rx, -36);
  }
  c.stroke();

  // Arched wooden mill door
  c.fillStyle = '#63371b';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-10, 4);
  c.lineTo(-10, -14);
  c.arc(0, -14, 10, Math.PI, 0);
  c.lineTo(10, 4);
  c.closePath();
  c.fill();
  c.stroke();

  // Glowing upper window
  c.fillStyle = '#ffdf78';
  c.beginPath();
  c.roundRect(-7, -76, 14, 18, [7, 7, 2, 2]);
  c.fill();
  c.stroke();

  // Curved shingled dome cap
  const capG = c.createLinearGradient(-28, -138, 28, -100);
  capG.addColorStop(0, '#e36e42');
  capG.addColorStop(0.55, '#b84228');
  capG.addColorStop(1, '#7d2618');
  c.fillStyle = capG;
  c.strokeStyle = INK;
  c.lineWidth = 2.7;
  c.beginPath();
  c.moveTo(-28, -102);
  c.quadraticCurveTo(-24, -136, 0, -142);
  c.quadraticCurveTo(24, -136, 28, -102);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore();
  return { hubX: bx, hubY: by - 114 * scale };
}

/** Draw the smoothly rotating 4-blade wooden lattice & cream canvas sails of the storybook windmill. */
export function drawWoodenWindmillSails(
  c: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  scale: number,
  angle: number,
): void {
  c.save();
  c.translate(hubX, hubY);
  c.scale(scale, scale);
  c.rotate(angle);

  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);

    // Cream stitched canvas lattice sail panel
    const sailG = c.createLinearGradient(0, -18, 24, -84);
    sailG.addColorStop(0, '#fffaf0');
    sailG.addColorStop(0.65, '#f0dec0');
    sailG.addColorStop(1, '#d8be96');
    c.fillStyle = sailG;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(3, -84, 20, 62, 3);
    c.fill();
    c.stroke();

    // Wooden lattice cross-slats
    c.strokeStyle = '#7d4a26';
    c.lineWidth = 1.6;
    for (let sy = -74; sy <= -30; sy += 11) {
      c.beginPath();
      c.moveTo(3, sy);
      c.lineTo(23, sy);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(13, -84);
    c.lineTo(13, -22);
    c.stroke();

    // Main stout oak spar beam
    c.fillStyle = '#734423';
    c.strokeStyle = INK;
    c.lineWidth = 2.3;
    c.beginPath();
    c.roundRect(-3.5, -88, 7, 88, 2);
    c.fill();
    c.stroke();

    c.restore();
  }

  // Central riveted brass-and-oak hub cap
  const hubG = c.createRadialGradient(-3, -3, 1, 0, 0, 12);
  hubG.addColorStop(0, '#fff2a6');
  hubG.addColorStop(0.55, '#e8a832');
  hubG.addColorStop(1, '#9c6214');
  c.fillStyle = hubG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.restore();
}

/** Draw hanging trailing green ivy vines with individual shaded leaves on stone masonry. */
function drawIvyTrail(
  c: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  len: number,
  seed: number,
): void {
  const rng = mulberry32(seed);
  c.save();
  // Vine stem
  c.strokeStyle = '#2d6b38';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  let x = sx;
  let y = sy;
  c.moveTo(x, y);
  const pts: Array<[number, number]> = [[x, y]];
  const steps = Math.max(4, Math.floor(len / 13));
  for (let i = 1; i <= steps; i++) {
    x += (rng() - 0.46) * 14;
    y += len / steps;
    c.lineTo(x, y);
    pts.push([x, y]);
  }
  c.stroke();

  // Individual shaded ivy leaves along vine
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i];
    const side = i % 2 === 0 ? 1 : -1;
    const leafR = 4.5 + rng() * 3.2;
    c.save();
    c.translate(px + side * 4.5, py);
    c.rotate(side * (0.45 + rng() * 0.55));
    c.fillStyle = rng() > 0.45 ? '#6cc45c' : '#439649';
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(0, 0, leafR, leafR * 0.65, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
  c.restore();
}

/**
 * Bake the Grand Hand-Crafted Carved-Sandstone Arch Railway Viaduct with:
 *   - 100% OPEN transparent semicircular arches (hills & village show through in parallax!)
 *   - 3D recessed shaded barrel-vault arch soffits
 *   - Radial carved stone voussoirs & protruding decorative keystones
 *   - Hundreds of individually varied beveled ashlar stone blocks + stone speckle grain
 *   - Trailing shaded green ivy vines
 *   - Ornate wrought-iron back balustrade + warm bridge lamp posts
 *   - Raised woodgrain sleepers & glinting twin steel rails
 * Returns exact railY where the Victorian Steam Train wheels rest!
 */
export function drawCarvedStoneViaduct(
  c: CanvasRenderingContext2D,
  totalW: number,
  totalH: number,
  railY: number,
  patterns: CraftPatterns,
): void {
  const rng = mulberry32(99041);
  const deckTopY = railY + 7;
  const corniceH = 22;
  const spandrelTopY = deckTopY + corniceH;
  const archCount = 6;
  const span = totalW / archCount;
  const archR = span * 0.345;
  const archSpringY = spandrelTopY + archR + 18;
  const deepBottom = totalH + 140;

  // 1. Ornate Wrought-Iron Back Balustrade (behind the train & rails!)
  const balTopY = railY - 38;
  const balBaseY = railY - 6;
  c.save();
  // Horizontal iron rails
  c.strokeStyle = '#332447';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(0, balTopY);
  c.lineTo(totalW, balTopY);
  c.moveTo(0, balTopY + 7);
  c.lineTo(totalW, balTopY + 7);
  c.moveTo(0, balBaseY);
  c.lineTo(totalW, balBaseY);
  c.stroke();

  // Vertical iron pickets & ornamental scrollwork
  const picketStep = 13;
  for (let x = 6; x < totalW; x += picketStep) {
    const isMajorPost = Math.round(x / span * 2) !== Math.round((x - picketStep) / span * 2);
    c.strokeStyle = '#2d1c42';
    c.lineWidth = isMajorPost ? 4 : 1.7;
    c.beginPath();
    c.moveTo(x, balTopY - (isMajorPost ? 5 : 0));
    c.lineTo(x, balBaseY);
    c.stroke();

    if (isMajorPost) {
      // Brass finial ball on major iron balustrade posts
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(x, balTopY - 7, 3.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      // Delicate scrolled iron ring between top rails
      c.strokeStyle = 'rgba(45, 28, 66, 0.72)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(x + picketStep * 0.5, balTopY + 3.5, 2.8, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();

  // 2. Define main sandstone viaduct silhouette WITH 6 OPEN ARCH HOLES (evenodd clip!)
  const traceViaductWithOpenArches = () => {
    c.beginPath();
    // Outer stone body
    c.rect(0, deckTopY, totalW, deepBottom - deckTopY);
    // Cut out 6 tall semicircular archways (counter-clockwise for evenodd / nonzero hole!)
    for (let i = 0; i < archCount; i++) {
      const cx = (i + 0.5) * span;
      c.moveTo(cx - archR, deepBottom);
      c.lineTo(cx - archR, archSpringY);
      c.arc(cx, archSpringY, archR, Math.PI, 0, false);
      c.lineTo(cx + archR, deepBottom);
      c.closePath();
    }
  };

  // 2A. Recessed 3D Inner Barrel-Vault Soffit Shadow along inner top-left of every arch!
  for (let i = 0; i < archCount; i++) {
    const cx = (i + 0.5) * span;
    const depthOffX = 14;
    const depthOffY = 10;
    c.save();
    // Clip strictly to the open arch hole so inner soffit peeks from inside the opening
    c.beginPath();
    c.moveTo(cx - archR, deepBottom);
    c.lineTo(cx - archR, archSpringY);
    c.arc(cx, archSpringY, archR, Math.PI, 0, false);
    c.lineTo(cx + archR, deepBottom);
    c.closePath();
    c.clip();

    // Inner stone soffit rim shifted down-right (3D bridge depth!)
    c.beginPath();
    c.rect(cx - archR - 4, archSpringY - archR - 4, archR * 2 + 8, deepBottom - (archSpringY - archR));
    c.moveTo(cx + depthOffX - archR, deepBottom);
    c.lineTo(cx + depthOffX - archR, archSpringY + depthOffY);
    c.arc(cx + depthOffX, archSpringY + depthOffY, archR, Math.PI, 0, false);
    c.lineTo(cx + depthOffX + archR, deepBottom);
    c.closePath();

    const soffitG = c.createLinearGradient(cx - archR, archSpringY - archR, cx + archR, archSpringY + 90);
    soffitG.addColorStop(0, '#785a43');
    soffitG.addColorStop(0.5, '#9e7c5c');
    soffitG.addColorStop(1, '#6b4e3c');
    c.fillStyle = soffitG;
    c.fill('evenodd');
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();
  }

  // 2B. Fill main carved sandstone viaduct body & INDIVIDUALLY SHADED ASHLAR STONE BLOCKS!
  c.save();
  traceViaductWithOpenArches();
  c.clip('evenodd');

  const baseStoneG = c.createLinearGradient(0, deckTopY, 0, totalH);
  baseStoneG.addColorStop(0, '#f7ebd2');
  baseStoneG.addColorStop(0.45, '#e8d2ab');
  baseStoneG.addColorStop(1, '#cfb082');
  c.fillStyle = baseStoneG;
  c.fillRect(0, deckTopY, totalW, deepBottom - deckTopY);

  // Staggered Ashlar Masonry Courses (hundreds of individually toned stone blocks!)
  const stonePalette = ['#f7ecd6', '#efe0bf', '#e6cfa3', '#dfc391', '#f3e5c7', '#d8b985'];
  const rowH = 19;
  for (let row = 0; deckTopY + corniceH + row * rowH < totalH + 30; row++) {
    const ry = deckTopY + corniceH + row * rowH;
    const offset = (row % 2) * 20;
    let bx = -offset;
    while (bx < totalW + 40) {
      const bw = 30 + Math.floor(rng() * 22);
      const col = stonePalette[Math.floor(rng() * stonePalette.length)];
      c.fillStyle = col;
      c.fillRect(bx, ry, bw, rowH);
      // Warm sunlit bevel highlight on top & left of each stone block
      c.fillStyle = 'rgba(255, 252, 240, 0.35)';
      c.fillRect(bx + 1, ry + 1, bw - 2, 2.5);
      // Soft shadow under stone block
      c.fillStyle = 'rgba(116, 82, 48, 0.16)';
      c.fillRect(bx + 1, ry + rowH - 2.5, bw - 2, 2.5);
      // Crisp mortar outline
      c.strokeStyle = 'rgba(72, 44, 58, 0.32)';
      c.lineWidth = 1.25;
      c.strokeRect(bx, ry, bw, rowH);
      bx += bw;
    }
  }

  // Subtle sandstone mineral speckle texture overlay
  if (patterns.stoneSpeckle) {
    c.fillStyle = patterns.stoneSpeckle;
    c.fillRect(0, deckTopY, totalW, deepBottom - deckTopY);
  }

  // Warm shadow directly underneath top cornice overhang
  const overhangG = c.createLinearGradient(0, spandrelTopY, 0, spandrelTopY + 18);
  overhangG.addColorStop(0, 'rgba(66, 38, 52, 0.36)');
  overhangG.addColorStop(1, 'rgba(66, 38, 52, 0)');
  c.fillStyle = overhangG;
  c.fillRect(0, spandrelTopY, totalW, 18);

  c.restore();

  // 2C. Radial Carved Arch Voussoir Stones + Protruding Ornamental Keystone + Pier Cap Moldings!
  for (let i = 0; i < archCount; i++) {
    const cx = (i + 0.5) * span;
    const vThick = 21;
    const vCount = 13;

    // Radial wedge voussoirs curving over each arch
    for (let v = 0; v < vCount; v++) {
      const a0 = Math.PI + (v / vCount) * Math.PI;
      const a1 = Math.PI + ((v + 1) / vCount) * Math.PI;
      const isKeystone = v === Math.floor(vCount / 2);
      const rIn = archR;
      const rOut = archR + (isKeystone ? vThick + 7 : vThick);

      c.beginPath();
      c.arc(cx, archSpringY, rOut, a0, a1, false);
      c.arc(cx, archSpringY, rIn, a1, a0, true);
      c.closePath();
      c.fillStyle = isKeystone
        ? '#faf0d7'
        : v % 2 === 0
          ? '#f0dcb7'
          : '#e4c898';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = isKeystone ? 2.6 : 1.75;
      c.lineJoin = 'round';
      c.stroke();

      // Carved ornamental emblem inside central keystone
      if (isKeystone) {
        const kx = cx;
        const ky = archSpringY - archR - (vThick + 7) * 0.5;
        c.strokeStyle = 'rgba(116, 82, 48, 0.55)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(kx, ky - 5);
        c.lineTo(kx + 4, ky);
        c.lineTo(kx, ky + 5);
        c.lineTo(kx - 4, ky);
        c.closePath();
        c.stroke();
      }
    }

    // Crisp dark ink arch outline
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - archR, deepBottom);
    c.lineTo(cx - archR, archSpringY);
    c.arc(cx, archSpringY, archR, Math.PI, 0, false);
    c.lineTo(cx + archR, deepBottom);
    c.stroke();
  }

  // Pier Cap Stone Moldings & Top Corbel Brackets at every pier pillar!
  for (let p = 0; p <= archCount; p++) {
    const px = p * span;
    const pierHalfW = span * 0.5 - archR;

    // Beveled stone cap ring at spring line of every pier
    const capG = c.createLinearGradient(px - pierHalfW - 7, archSpringY, px + pierHalfW + 7, archSpringY + 14);
    capG.addColorStop(0, '#faf0d8');
    capG.addColorStop(1, '#d4b482');
    c.fillStyle = capG;
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.roundRect(px - pierHalfW - 6, archSpringY - 3, (pierHalfW + 6) * 2, 13, 3);
    c.fill();
    c.stroke();

    // Carved stone corbel console supporting deck above each pier
    c.fillStyle = '#efe0be';
    c.beginPath();
    c.roundRect(px - 14, spandrelTopY - 2, 28, 26, [2, 2, 7, 7]);
    c.fill();
    c.stroke();
  }

  // 2D. Top Carved Stone Cornice Band + Dentil Trim Blocks
  const cornG = c.createLinearGradient(0, deckTopY, 0, spandrelTopY);
  cornG.addColorStop(0, '#fff7e6');
  cornG.addColorStop(0.55, '#ebd6af');
  cornG.addColorStop(1, '#cfa974');
  c.fillStyle = cornG;
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.fillRect(-4, deckTopY, totalW + 8, corniceH);
  c.strokeRect(-4, deckTopY, totalW + 8, corniceH);
  // Dentil carving blocks under cornice
  c.fillStyle = '#e0c492';
  c.lineWidth = 1.6;
  for (let dx = 12; dx < totalW; dx += 26) {
    c.fillRect(dx, spandrelTopY, 13, 8);
    c.strokeRect(dx, spandrelTopY, 13, 8);
  }

  // 2E. Lush Trailing Shaded Green Ivy Vines draped organically over the stone masonry!
  const ivySpots = [0.14, 0.22, 0.34, 0.56, 0.65, 0.84, 0.91];
  ivySpots.forEach((ratio, idx) => {
    const ix = totalW * ratio;
    drawIvyTrail(c, ix, spandrelTopY - 2, 62 + (idx % 3) * 34, 4100 + idx * 97);
    drawIvyTrail(c, ix + 12, spandrelTopY, 38 + (idx % 2) * 26, 5200 + idx * 61);
  });

  // 3. Raised Timber Railway Sleepers & Twin Glinting Steel Rails on Top Deck!
  // Gravel ballast bed
  c.fillStyle = '#8a7666';
  c.fillRect(0, railY - 4, totalW, 12);
  // Timber sleepers with wood tone variation
  for (let sx = 4; sx < totalW; sx += 16) {
    c.fillStyle = sx % 32 === 4 ? '#784829' : '#63381f';
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.fillRect(sx, railY - 2, 10, 9);
    c.strokeRect(sx, railY - 2, 10, 9);
  }
  // Rear steel rail
  c.fillStyle = '#a6b4c8';
  c.fillRect(0, railY - 5, totalW, 3);
  // Front gleaming twin steel rail with top highlight
  const railG = c.createLinearGradient(0, railY - 1, 0, railY + 5);
  railG.addColorStop(0, '#eef5ff');
  railG.addColorStop(0.45, '#8c9eb5');
  railG.addColorStop(1, '#3e465c');
  c.fillStyle = railG;
  c.fillRect(0, railY - 1, totalW, 5.5);
  c.strokeStyle = INK;
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(0, railY - 1);
  c.lineTo(totalW, railY - 1);
  c.moveTo(0, railY + 4.5);
  c.lineTo(totalW, railY + 4.5);
  c.stroke();
}

/**
 * Draw the Ultra-Detailed 100% Code-Crafted Victorian Steam Locomotive (`DEDOT EXPRESS`)
 * with riveted 3D metallic boiler, gleaming brass fittings, glowing firebox cab,
 * slatted cowcatcher, spoked wheels & MATHEMATICALLY DRIVEN RECIPROCATING PISTON SIDE-RODS!
 */
export function drawVictorianLocomotive(
  c: CanvasRenderingContext2D,
  frontX: number,
  railY: number,
  scale: number,
  wheelAngle: number,
  elapsed: number,
): { chimX: number; chimY: number; rearCoupleX: number } {
  c.save();
  c.translate(frontX, railY);
  c.scale(scale, scale);

  const bob = Math.sin(elapsed * 16) * 0.85;
  c.translate(0, bob);

  // Subtle rail ground contact shadow
  c.fillStyle = 'rgba(34, 18, 42, 0.32)';
  c.beginPath();
  c.ellipse(-132, 3, 128, 5.5, 0, 0, Math.PI * 2);
  c.fill();

  // Warm volumetric golden headlamp cone cutting forward
  const lampX = -26;
  const lampY = -72;
  const beamG = c.createLinearGradient(lampX, lampY, lampX + 215, lampY + 14);
  beamG.addColorStop(0, 'rgba(255, 245, 180, 0.56)');
  beamG.addColorStop(0.45, 'rgba(255, 224, 122, 0.2)');
  beamG.addColorStop(1, 'rgba(255, 224, 122, 0)');
  c.fillStyle = beamG;
  c.beginPath();
  c.moveTo(lampX, lampY - 5);
  c.lineTo(lampX + 215, lampY - 30);
  c.lineTo(lampX + 215, lampY + 46);
  c.lineTo(lampX, lampY + 7);
  c.closePath();
  c.fill();

  // --- 1. COAL TENDER BOX (far rear left) ---
  // Mound of glossy dark coal lumps
  c.fillStyle = '#241b30';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-258, -56);
  c.quadraticCurveTo(-244, -72, -230, -64);
  c.quadraticCurveTo(-218, -72, -206, -56);
  c.closePath();
  c.fill();
  c.stroke();

  const tenderG = c.createLinearGradient(-258, -58, -206, -24);
  tenderG.addColorStop(0, '#5a5068');
  tenderG.addColorStop(0.55, '#3b3348');
  tenderG.addColorStop(1, '#261f33');
  c.fillStyle = tenderG;
  c.beginPath();
  c.roundRect(-258, -58, 52, 36, [3, 3, 2, 2]);
  c.fill();
  c.stroke();
  // Brass trim frame on tender
  c.strokeStyle = '#e8ae38';
  c.lineWidth = 1.8;
  c.strokeRect(-252, -52, 40, 24);

  // --- 2. CARVED WALNUT ENGINEER CAB ---
  const cabG = c.createLinearGradient(-208, -94, -150, -20);
  cabG.addColorStop(0, '#b5743c');
  cabG.addColorStop(0.55, '#874f24');
  cabG.addColorStop(1, '#572f14');
  c.fillStyle = cabG;
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.beginPath();
  c.roundRect(-208, -94, 58, 72, 4);
  c.fill();
  c.stroke();

  // Warm flickering arched cab windows
  const glowPulse = 0.88 + Math.sin(elapsed * 9) * 0.12;
  const winG = c.createRadialGradient(-179, -72, 2, -179, -72, 26);
  winG.addColorStop(0, `rgba(255, 250, 200, ${glowPulse})`);
  winG.addColorStop(0.65, '#ffcf56');
  winG.addColorStop(1, '#d97e24');
  c.fillStyle = winG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  for (const wx of [-199, -176]) {
    c.beginPath();
    c.roundRect(wx, -84, 18, 24, [8, 8, 2, 2]);
    c.fill();
    c.stroke();
  }
  // Lower walnut wainscot panel with vertical beadboard lines
  c.fillStyle = '#6e3d1a';
  c.strokeRect(-202, -54, 46, 26);
  c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
  c.lineWidth = 1.3;
  for (let bx = -195; bx <= -162; bx += 6.5) {
    c.beginPath();
    c.moveTo(bx, -54);
    c.lineTo(bx, -28);
    c.stroke();
  }

  // Curved crimson cab roof overhanging back & front
  const roofG = c.createLinearGradient(-218, -104, -146, -90);
  roofG.addColorStop(0, '#f2606e');
  roofG.addColorStop(0.55, '#c9263c');
  roofG.addColorStop(1, '#851326');
  c.fillStyle = roofG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-220, -94);
  c.quadraticCurveTo(-180, -107, -145, -94);
  c.lineTo(-148, -89);
  c.lineTo(-217, -89);
  c.closePath();
  c.fill();
  c.stroke();

  // --- 3. CYLINDRICAL RIVETED CRIMSON & IRON BOILER ---
  const boilerG = c.createLinearGradient(0, -76, 0, -34);
  boilerG.addColorStop(0, '#ff858c');
  boilerG.addColorStop(0.24, '#e0354b');
  boilerG.addColorStop(0.68, '#b51e34');
  boilerG.addColorStop(1, '#6b0f21');
  c.fillStyle = boilerG;
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.beginPath();
  c.roundRect(-152, -74, 102, 42, 4);
  c.fill();
  c.stroke();

  // Charcoal iron smokebox front section
  const smokeG = c.createLinearGradient(0, -75, 0, -33);
  smokeG.addColorStop(0, '#787e91');
  smokeG.addColorStop(0.3, '#4c5063');
  smokeG.addColorStop(0.75, '#303242');
  smokeG.addColorStop(1, '#1d1c29');
  c.fillStyle = smokeG;
  c.beginPath();
  c.roundRect(-56, -75, 36, 44, [2, 8, 8, 2]);
  c.fill();
  c.stroke();
  // Rounded nose cap
  c.beginPath();
  c.ellipse(-20, -53, 5.5, 16, 0, -Math.PI * 0.5, Math.PI * 0.5);
  c.fill();
  c.stroke();

  // Polished Brass Boiler Bands with specular highlight!
  const brassBandG = c.createLinearGradient(0, -74, 0, -32);
  brassBandG.addColorStop(0, '#fff4b0');
  brassBandG.addColorStop(0.45, '#f2b838');
  brassBandG.addColorStop(1, '#9c6212');
  c.fillStyle = brassBandG;
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  for (const bx of [-132, -106, -80, -58]) {
    c.fillRect(bx, -74, 6.5, 42);
    c.strokeRect(bx, -74, 6.5, 42);
  }
  // Horizontal brass steam handrail piping along boiler
  c.strokeStyle = '#ffda6b';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(-150, -60);
  c.lineTo(-42, -60);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(-150, -61.8);
  c.lineTo(-42, -61.8);
  c.stroke();

  // --- 4. BRASS STEAM DOME, SAND DOME, SWINGING BELL & FLARED CHIMNEY ---
  // Polished Brass Steam Dome (near cab)
  const domeG = c.createLinearGradient(-144, -98, -118, -74);
  domeG.addColorStop(0, '#fff4b0');
  domeG.addColorStop(0.5, '#f0b636');
  domeG.addColorStop(1, '#9c5e12');
  c.fillStyle = domeG;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-142, -74);
  c.lineTo(-140, -92);
  c.arc(-131, -92, 9, Math.PI, 0);
  c.lineTo(-120, -74);
  c.closePath();
  c.fill();
  c.stroke();
  // Safety whistle spire
  c.fillRect(-133, -106, 4, 8);
  c.strokeRect(-133, -106, 4, 8);

  // Crimson & brass sand dome (mid boiler)
  c.fillStyle = '#cf2a42';
  c.beginPath();
  c.moveTo(-98, -74);
  c.lineTo(-96, -87);
  c.arc(-88, -87, 8, Math.PI, 0);
  c.lineTo(-78, -74);
  c.closePath();
  c.fill();
  c.stroke();

  // Swinging Brass Bell
  c.save();
  c.translate(-64, -84);
  c.rotate(Math.sin(elapsed * 5.2) * 0.14);
  c.fillStyle = '#ffcf56';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-5, 8);
  c.quadraticCurveTo(-4, -3, 0, -4);
  c.quadraticCurveTo(4, -3, 5, 8);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();

  // Flared Iron Smokestack with Gleaming Brass Crown Rim!
  c.fillStyle = smokeG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-48, -75);
  c.lineTo(-46, -104);
  c.lineTo(-34, -104);
  c.lineTo(-32, -75);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = domeG;
  c.beginPath();
  c.moveTo(-51, -110);
  c.lineTo(-29, -110);
  c.lineTo(-33, -102);
  c.lineTo(-47, -102);
  c.closePath();
  c.fill();
  c.stroke();

  // Brass Headlamp Lantern box on front smokebox
  c.fillStyle = domeG;
  c.beginPath();
  c.roundRect(-34, -83, 13, 18, 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff9c4';
  c.beginPath();
  c.ellipse(-20.5, -74, 3.2, 6.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // --- 5. HEAVY CHASSIS FRAME, BRASS RUNNING BOARD & SLATTED COWCATCHER ---
  c.fillStyle = '#2d273b';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.fillRect(-260, -33, 246, 13);
  c.strokeRect(-260, -33, 246, 13);
  // Gold brass trim edge along running board
  c.fillStyle = '#f2bd42';
  c.fillRect(-208, -35, 194, 4);

  // Slatted Brass-and-Iron Cowcatcher (Pilot) at Front Nose
  const cowG = c.createLinearGradient(-16, -24, 14, -4);
  cowG.addColorStop(0, '#e3a642');
  cowG.addColorStop(1, '#8c5518');
  c.fillStyle = cowG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-16, -24);
  c.lineTo(-16, -3);
  c.lineTo(14, -3);
  c.closePath();
  c.fill();
  c.stroke();
  // Cowcatcher diagonal grill slats
  c.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    c.beginPath();
    c.moveTo(-16, -24 + i * 3);
    c.lineTo(-16 + i * 6.5, -3);
    c.stroke();
  }

  // Piston Steam Cylinder Box above front bogie wheels
  c.fillStyle = '#3b3d52';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(-56, -28, 28, 17, 3);
  c.fill();
  c.stroke();
  c.fillStyle = '#f2bc42';
  c.fillRect(-53, -28, 5, 17);
  c.fillRect(-35, -28, 5, 17);

  // Rear iron buffer coupling
  c.fillStyle = '#474259';
  c.fillRect(-268, -28, 9, 5);
  c.fillRect(-270, -31, 4, 11);
  c.strokeRect(-270, -31, 4, 11);

  // --- 6. SPOKED CRIMSON & STEEL WHEELS + REAL-TIME RECIPROCATING PISTON CONNECTING RODS! ---
  const drawSpokedWheel = (wx: number, wy: number, r: number, spokes: number) => {
    c.save();
    c.translate(wx, wy);
    // Steel outer tire
    c.fillStyle = '#b4c2d6';
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Crimson inner wheel rim
    c.fillStyle = '#cf2a42';
    c.beginPath();
    c.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Dark hollow spokes background
    c.fillStyle = '#2b1936';
    c.beginPath();
    c.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    c.fill();
    // Rotating crimson spokes
    c.rotate(wheelAngle);
    c.strokeStyle = '#e84158';
    c.lineWidth = Math.max(1.8, r * 0.14);
    for (let s = 0; s < spokes; s++) {
      const a = (s * Math.PI * 2) / spokes;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
      c.stroke();
    }
    // Bright brass center hub
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  };

  // Tender rear small wheel + 2 Large Driving Wheels + 2 Front Pilot Wheels
  drawSpokedWheel(-234, -12, 12, 8);
  drawSpokedWheel(-156, -22, 22, 12);
  drawSpokedWheel(-106, -22, 22, 12);
  drawSpokedWheel(-54, -11, 11, 8);
  drawSpokedWheel(-24, -11, 11, 8);

  // Mathematically Animated Brass & Steel Reciprocating Piston Coupling Rods!
  const crankR = 10.5;
  const cx1 = -156 + Math.cos(wheelAngle) * crankR;
  const cy1 = -22 + Math.sin(wheelAngle) * crankR;
  const cx2 = -106 + Math.cos(wheelAngle) * crankR;
  const cy2 = -22 + Math.sin(wheelAngle) * crankR;
  const pistonX = -56 + Math.cos(wheelAngle) * 7.5;
  const pistonY = -19.5;

  // Main connecting rod from front driving crank to cylinder crosshead
  c.strokeStyle = INK;
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx1, cy1);
  c.lineTo(cx2, cy2);
  c.lineTo(pistonX, pistonY);
  c.stroke();
  c.strokeStyle = '#ffe285';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(cx1, cy1);
  c.lineTo(cx2, cy2);
  c.lineTo(pistonX, pistonY);
  c.stroke();

  // Brass crank pin bolts
  c.fillStyle = '#fff0a6';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  for (const [px, py] of [
    [cx1, cy1],
    [cx2, cy2],
    [pistonX, pistonY],
  ]) {
    c.beginPath();
    c.arc(px, py, 3.6, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  c.restore();

  return {
    chimX: frontX - 40 * scale,
    chimY: railY + (-112 + bob) * scale,
    rearCoupleX: frontX - 270 * scale,
  };
}

/**
 * Draw a 100% CONTINUOUS, EDGE-TO-EDGE Royal Storybook Festival Canopy Garland across the upper sky!
 * ZERO broken dangling rope ends — 4 connected catenary swags anchored to brass ceiling rosettes
 * from off-screen left (-36) all the way to off-screen right (w + 36), dipping gently on the flanks
 * and sweeping cleanly above the Dedot crown in the center!
 */
export function drawFestivalCanopyGarland(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  px: number,
  py: number,
  t: number,
): void {
  const anchors: Array<{ x: number; y: number }> = [
    { x: -36 + px, y: Math.min(62, h * 0.068) + py * 0.4 },
    { x: w * 0.23 + px, y: -2 + py * 0.25 },
    { x: w * 0.5 + px, y: -4 + py * 0.22 },
    { x: w * 0.77 + px, y: -2 + py * 0.25 },
    { x: w + 36 + px, y: Math.min(58, h * 0.064) + py * 0.4 },
  ];

  // Center swags stay graceful & high (clear of Dedot crown!), flank swags dip richly to frame the sky
  const swagDefs = [
    { sag: Math.min(72, h * 0.082), count: 9, scale: 1.0, colors: ['#eb4d62', '#ffcf56', '#5cbef5', '#966cf0', '#5ed69c'] },
    { sag: Math.min(34, h * 0.038), count: 7, scale: 0.76, colors: ['#ffcf56', '#5cbef5', '#ff8aa3', '#7be3a8'] },
    { sag: Math.min(34, h * 0.038), count: 7, scale: 0.76, colors: ['#7be3a8', '#ff8aa3', '#5cbef5', '#ffcf56'] },
    { sag: Math.min(68, h * 0.078), count: 9, scale: 1.0, colors: ['#ffcf56', '#5ed69c', '#eb4d62', '#5cbef5', '#966cf0'] },
  ];

  const drawTinyStar = (cx: number, cy: number, rOut: number, rIn: number, fill: string, strokeW = 1.6) => {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? rOut : rIn;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      if (k === 0) c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (strokeW > 0) {
      c.strokeStyle = INK;
      c.lineWidth = strokeW;
      c.lineJoin = 'round';
      c.stroke();
    }
  };

  for (let s = 0; s < swagDefs.length; s++) {
    const p0 = anchors[s];
    const p1 = anchors[s + 1];
    const def = swagDefs[s];
    const cx = (p0.x + p1.x) * 0.5;
    const cy = (p0.y + p1.y) * 0.5 + def.sag + Math.sin(t * 1.35 + s * 1.6) * 2.8;

    // 1. Braided cream-and-gold festival rope (thick ink casing + golden braided core!)
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 5.2 * def.scale;
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.quadraticCurveTo(cx, cy, p1.x, p1.y);
    c.stroke();

    c.strokeStyle = '#ffdf82';
    c.lineWidth = 2.6 * def.scale;
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.quadraticCurveTo(cx, cy, p1.x, p1.y);
    c.stroke();

    c.strokeStyle = '#c47b24';
    c.lineWidth = 1.6 * def.scale;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.quadraticCurveTo(cx, cy, p1.x, p1.y);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // 2. Alternating Handcrafted Storybook Ornaments along the unbroken curve
    for (let i = 1; i < def.count; i++) {
      const u = i / def.count;
      const mu = 1 - u;
      const fx = mu * mu * p0.x + 2 * mu * u * cx + u * u * p1.x;
      const fy = mu * mu * p0.y + 2 * mu * u * cy + u * u * p1.y;
      const dx = 2 * mu * (cx - p0.x) + 2 * u * (p1.x - cx);
      const dy = 2 * mu * (cy - p0.y) + 2 * u * (p1.y - cy);
      const slopeAng = Math.atan2(dy, dx);
      const sway = Math.sin(t * 2.1 + s * 2 + i * 0.9) * 0.055;

      c.save();
      c.translate(fx, fy);
      c.scale(def.scale, def.scale);

      // Brass hanging eyelet ring clamped onto the braided rope
      c.fillStyle = '#ffdf78';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(0, 0, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      if (i % 3 === 0) {
        // A. Faceted Warm-Glowing Glass Fairy Lantern hanging vertically with gentle sway!
        c.rotate(sway * 1.4);
        // Warm soft glow halo
        const pulse = 0.86 + Math.sin(t * 3.6 + i + s) * 0.14;
        const lg = c.createRadialGradient(0, 15, 2, 0, 15, 25 * pulse);
        lg.addColorStop(0, 'rgba(255, 246, 174, 0.88)');
        lg.addColorStop(0.5, 'rgba(255, 206, 86, 0.34)');
        lg.addColorStop(1, 'rgba(255, 206, 86, 0)');
        c.fillStyle = lg;
        c.beginPath();
        c.arc(0, 15, 25 * pulse, 0, Math.PI * 2);
        c.fill();

        // Short chain link
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(0, 2);
        c.lineTo(0, 8);
        c.stroke();

        // Brass lantern cap & base
        c.fillStyle = '#e8a832';
        c.beginPath();
        c.roundRect(-6.5, 6, 13, 4.5, 2);
        c.roundRect(-5, 21.5, 10, 3.5, 1.5);
        c.fill();
        c.stroke();

        // Glowing faceted amber glass globe
        const bulbG = c.createRadialGradient(-2, 13, 1, 0, 15, 8.5);
        bulbG.addColorStop(0, '#ffffff');
        bulbG.addColorStop(0.45, '#fff09c');
        bulbG.addColorStop(1, '#f29f2e');
        c.fillStyle = bulbG;
        c.beginPath();
        c.roundRect(-7, 10, 14, 12, 5);
        c.fill();
        c.stroke();
        // Tiny bottom gold tassel bead
        c.fillStyle = '#ffcf56';
        c.beginPath();
        c.arc(0, 27, 2.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else if (i % 3 === 2 && (s === 0 || s === 3)) {
        // B. Swinging Stitched Felt Star / Moon Charm on golden drop-string (flank swags!)
        c.rotate(sway * 1.6);
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.setLineDash([3, 2.5]);
        c.beginPath();
        c.moveTo(0, 3);
        c.lineTo(0, 18);
        c.stroke();
        c.setLineDash([]);

        if ((i + s) % 2 === 0) {
          drawTinyStar(0, 24, 10.5, 4.8, '#ffe066', 2);
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(-2.5, 21.5, 1.6, 0, Math.PI * 2);
          c.fill();
        } else {
          // Crescent Moon felt charm
          c.fillStyle = '#a8e2ff';
          c.strokeStyle = INK;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 24, 9.5, 0.35 * Math.PI, 1.82 * Math.PI);
          c.quadraticCurveTo(-2, 23, 4.4, 32.4);
          c.closePath();
          c.fill();
          c.stroke();
        }
      } else {
        // C. Ornate Scalloped Stitched Storybook Pennant Banner with Gold Hem, Motif & Tassel!
        c.rotate(slopeAng + sway);
        const col = def.colors[(i + s) % def.colors.length];

        // Swallowtail / curved shield pennant silhouette
        c.beginPath();
        c.moveTo(-11.5, 2);
        c.lineTo(11.5, 2);
        c.lineTo(10, 18);
        c.quadraticCurveTo(0, 27, 0, 27);
        c.quadraticCurveTo(0, 27, -10, 18);
        c.closePath();
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.2;
        c.lineJoin = 'round';
        c.stroke();

        // Inner golden stitched craft hem
        c.strokeStyle = 'rgba(255, 246, 206, 0.72)';
        c.lineWidth = 1.3;
        c.setLineDash([3, 2.5]);
        c.beginPath();
        c.moveTo(-8, 5.5);
        c.lineTo(8, 5.5);
        c.lineTo(7, 16.5);
        c.lineTo(0, 23);
        c.lineTo(-7, 16.5);
        c.closePath();
        c.stroke();
        c.setLineDash([]);

        // Tiny embroidered cream star or diamond motif inside pennant
        if (i % 2 === 0) {
          drawTinyStar(0, 13.5, 4.5, 2, '#fff6cc', 0);
        } else {
          c.fillStyle = '#fff6cc';
          c.beginPath();
          c.moveTo(0, 9.5);
          c.lineTo(3.5, 13.5);
          c.lineTo(0, 17.5);
          c.lineTo(-3.5, 13.5);
          c.closePath();
          c.fill();
        }

        // Dangling miniature golden yarn tassel at bottom point
        c.fillStyle = '#ffcf56';
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(0, 29.5, 2.6, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
    }
  }

  // 3. Ornate Brass Ceiling Rosette Medallions & Velvet Bows pinning every internal swag joint cleanly!
  for (let a = 1; a <= 3; a++) {
    const pt = anchors[a];
    c.save();
    c.translate(pt.x, pt.y + 4);
    // Twin crimson velvet bow tails draping down from rosette
    c.fillStyle = '#d9364e';
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-3, 4);
    c.lineTo(-14, 16);
    c.lineTo(-7, 14);
    c.lineTo(-4, 20);
    c.lineTo(0, 8);
    c.lineTo(4, 20);
    c.lineTo(7, 14);
    c.lineTo(14, 16);
    c.lineTo(3, 4);
    c.closePath();
    c.fill();
    c.stroke();

    // Embossed Golden Brass Rosette Clasp
    const rg = c.createRadialGradient(-3, -2, 1, 0, 2, 11);
    rg.addColorStop(0, '#fff4b0');
    rg.addColorStop(0.6, '#f2b838');
    rg.addColorStop(1, '#b56d14');
    c.fillStyle = rg;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 2, 9.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff9d6';
    c.beginPath();
    c.arc(0, 2, 3.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}

/**
 * Draw 5 BESPOKE, COMPACT, PROPORTIONATELY FITTED & ULTRA-ICONIC BOSS CARRIAGES!
 * Setiap Bos memiliki gerbong tematik sendiri sesuai ukuran tubuhnya (128px–150px, bukan 198px longgar):
 *   1. quad_sentinel      (Sir Pendulus)   — Gerbong Jam Agung Kuningan (bandul berayun nyata!)
 *   2. cubic_anomaly      (Volt-Bot 99)    — Gerbong Kumparan Tesla & Dynamo (percikan listrik!)
 *   3. harmonic_resonator (Madame Carillon)— Gerbong Kotak Musik Beludru (kunci putar & pipa organ!)
 *   4. elite_ode          (Kapten Quacken) — Gerbong Bak Mandi Porselen Kaki Singa (busa & keran!)
 *   5. optimization_boss  (LORD SOMNUS)    — Gerbong Singgasana Bulan Sabit Kerajaan (caboose!)
 */
export function drawIconicBossCarriage(
  c: CanvasRenderingContext2D,
  frontX: number,
  railY: number,
  scale: number,
  wheelAngle: number,
  elapsed: number,
  carIndex: number,
  boss: { enemyId: string; accent: string; scale: number; carWidth: number },
  woodPattern: CanvasPattern | null,
): { rearCoupleX: number; bossX: number; bossY: number } {
  const carW = boss.carWidth;
  const bob = Math.sin(elapsed * 16 - (carIndex + 1) * 1.15) * 0.85;
  const bossLocalX = -carW * 0.5;
  const bossLocalY = boss.enemyId === 'optimization_boss' ? -72 : -68;

  c.save();
  c.translate(frontX, railY + bob);
  c.scale(scale, scale);

  // Subtle rail ground contact shadow
  c.fillStyle = 'rgba(34, 18, 42, 0.28)';
  c.beginPath();
  c.ellipse(-carW * 0.5, 3, carW * 0.46, 5, 0, 0, Math.PI * 2);
  c.fill();

  // Iron buffers & swinging forward coupling chain
  c.fillStyle = '#474259';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.fillRect(-4, -26, 9, 5);
  c.fillRect(3, -29, 4, 11);
  c.strokeRect(3, -29, 4, 11);
  if (boss.enemyId !== 'optimization_boss') {
    c.fillRect(-carW - 5, -26, 9, 5);
    c.fillRect(-carW - 7, -29, 4, 11);
    c.strokeRect(-carW - 7, -29, 4, 11);
  }
  c.strokeStyle = '#30243d';
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(4, -23);
  c.quadraticCurveTo(9, -15 + Math.sin(elapsed * 11 + carIndex) * 2, 15, -23);
  c.stroke();

  // =========================================================================
  // 1. BACK PROPS BEHIND THE BOSS FIGURINE (Unique per Boss Float!)
  // =========================================================================
  if (boss.enemyId === 'quad_sentinel') {
    // Sir Pendulus: Tall brass-trimmed mahogany grandfather-clock backboard arch
    const backG = c.createLinearGradient(0, -84, 0, -32);
    backG.addColorStop(0, '#8c4b22');
    backG.addColorStop(1, '#4f2410');
    c.fillStyle = backG;
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-carW + 10, -40);
    c.lineTo(-carW + 10, -68);
    c.quadraticCurveTo(-carW * 0.5, -88, -10, -68);
    c.lineTo(-10, -40);
    c.closePath();
    c.fill();
    c.stroke();
    // Brass clock finial spires flanking the back corners
    c.fillStyle = '#ffcf56';
    for (const fx of [-carW + 12, -12]) {
      c.beginPath();
      c.arc(fx, -71, 4.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  } else if (boss.enemyId === 'cubic_anomaly') {
    // Volt-Bot 99: Twin Copper Tesla Coil Spires flanking front & rear with LIVE ELECTRIC ARCS!
    const drawTeslaTower = (tx: number) => {
      // Copper coil shaft
      const cg = c.createLinearGradient(tx - 6, -86, tx + 6, -42);
      cg.addColorStop(0, '#ffae66');
      cg.addColorStop(0.55, '#c96828');
      cg.addColorStop(1, '#7a3714');
      c.fillStyle = cg;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.fillRect(tx - 5, -78, 10, 34);
      c.strokeRect(tx - 5, -78, 10, 34);
      // Horizontal copper coil rings
      c.strokeStyle = '#ffe29c';
      c.lineWidth = 1.6;
      for (let ry = -73; ry <= -52; ry += 6) {
        c.beginPath();
        c.moveTo(tx - 7, ry);
        c.lineTo(tx + 7, ry);
        c.stroke();
      }
      // Top glowing electric toroid orb
      const orbG = c.createRadialGradient(tx - 2, -83, 1, tx, -82, 8);
      orbG.addColorStop(0, '#ffffff');
      orbG.addColorStop(0.5, '#57e3ff');
      orbG.addColorStop(1, '#1b76c2');
      c.fillStyle = orbG;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(tx, -82, 7.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    };
    drawTeslaTower(-carW + 15);
    drawTeslaTower(-15);

    // Live crackling cyan-white electric spark arc jumping between the two Tesla coils (ZERO shadowBlur!)
    c.save();
    c.beginPath();
    c.moveTo(-carW + 22, -82);
    const segs = 6;
    for (let s = 1; s < segs; s++) {
      const sx = -carW + 22 + ((carW - 44) * s) / segs;
      const jitter = Math.sin(elapsed * 28 + s * 3.7) * 7 - 5;
      c.lineTo(sx, -82 + jitter);
    }
    c.lineTo(-22, -82);
    c.strokeStyle = 'rgba(77, 232, 255, 0.36)';
    c.lineWidth = 6.5;
    c.stroke();
    c.strokeStyle = 'rgba(210, 252, 255, 0.96)';
    c.lineWidth = 2.1;
    c.stroke();
    c.restore();
  } else if (boss.enemyId === 'harmonic_resonator') {
    // Madame Carillon: Golden Organ Pipes Fan rising behind her Velvet Music-Box Stage!
    const pipeHeights = [30, 40, 48, 40, 30];
    pipeHeights.forEach((ph, pi) => {
      const px = -carW * 0.5 + (pi - 2) * 14;
      const pg = c.createLinearGradient(px - 5, -42 - ph, px + 5, -42);
      pg.addColorStop(0, '#fff4b0');
      pg.addColorStop(0.5, '#f2bd42');
      pg.addColorStop(1, '#b37116');
      c.fillStyle = pg;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(px - 5, -42 - ph, 10, ph, [4, 4, 0, 0]);
      c.fill();
      c.stroke();
    });
  } else if (boss.enemyId === 'elite_ode') {
    // Kapten Quacken: Gleaming Arched Brass Shower Faucet + Mini Wooden Ship's Helm at Bow!
    c.strokeStyle = INK;
    c.lineWidth = 6.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-carW + 16, -44);
    c.lineTo(-carW + 16, -80);
    c.arc(-carW + 26, -80, 10, Math.PI, 0);
    c.stroke();
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-carW + 16, -44);
    c.lineTo(-carW + 16, -80);
    c.arc(-carW + 26, -80, 10, Math.PI, 0);
    c.stroke();
    // Brass flared shower rose head
    c.fillStyle = '#ffdf78';
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-carW + 30, -78);
    c.lineTo(-carW + 42, -78);
    c.lineTo(-carW + 45, -72);
    c.lineTo(-carW + 27, -72);
    c.closePath();
    c.fill();
    c.stroke();

    // Mini brass/wood ship's steering wheel at bow right
    c.save();
    c.translate(-14, -62);
    c.rotate(Math.sin(elapsed * 1.8) * 0.45);
    c.strokeStyle = '#9c5a26';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      c.stroke();
    }
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, 3.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  } else if (boss.enemyId === 'optimization_boss') {
    // LORD SOMNUS: Grand Sweeping Golden Crescent-Moon Tail Fin & Hanging Starlight Lantern Caboose!
    const moonG = c.createLinearGradient(-carW - 18, -104, -carW + 22, -36);
    moonG.addColorStop(0, '#fff6b8');
    moonG.addColorStop(0.5, '#ffcf54');
    moonG.addColorStop(1, '#c97e12');
    c.fillStyle = moonG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-carW + 12, -38);
    c.bezierCurveTo(-carW - 18, -48, -carW - 22, -88, -carW + 4, -104);
    c.bezierCurveTo(-carW - 4, -84, -carW + 2, -56, -carW + 24, -44);
    c.closePath();
    c.fill();
    c.stroke();

    // Glowing stained-glass starlight lantern hanging off the crescent moon tip!
    const lanX = -carW + 4;
    const lanY = -88;
    const lg = c.createRadialGradient(lanX, lanY, 2, lanX, lanY, 20);
    lg.addColorStop(0, 'rgba(255, 242, 166, 0.92)');
    lg.addColorStop(0.55, 'rgba(186, 138, 255, 0.45)');
    lg.addColorStop(1, 'rgba(186, 138, 255, 0)');
    c.fillStyle = lg;
    c.beginPath();
    c.arc(lanX, lanY, 20, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(lanX, -102);
    c.lineTo(lanX, lanY - 5);
    c.stroke();
    c.fillStyle = '#fff4ad';
    c.beginPath();
    c.arc(lanX, lanY, 5.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Royal velvet throne back canopy behind Lord Somnus
    const canopyG = c.createLinearGradient(0, -90, 0, -40);
    canopyG.addColorStop(0, '#5a329c');
    canopyG.addColorStop(1, '#27124d');
    c.fillStyle = canopyG;
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(-carW + 24, -82, carW - 38, 44, [24, 24, 4, 4]);
    c.fill();
    c.stroke();
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-carW + 29, -77, carW - 48, 34, [20, 20, 2, 2]);
    c.stroke();
  }

  // =========================================================================
  // 2. SUNLIT ACCENT HALO + PROPORTIONATELY LARGE ANIMATED CHIBI BOSS!
  // =========================================================================
  const rimG = c.createRadialGradient(bossLocalX, bossLocalY, 6, bossLocalX, bossLocalY, 48);
  rimG.addColorStop(0, `${boss.accent}5c`);
  rimG.addColorStop(1, `${boss.accent}00`);
  c.fillStyle = rimG;
  c.beginPath();
  c.arc(bossLocalX, bossLocalY, 48, 0, Math.PI * 2);
  c.fill();

  drawChibiGuardian(c, boss.enemyId, bossLocalX, bossLocalY, boss.scale, {
    time: elapsed * 1.15 + carIndex * 1.4,
    hovered: true,
    facing: 1,
  });

  // =========================================================================
  // 3. BESPOKE ICONIC FRONT HULL & DECORATION FOR EACH BOSS (Overlaps Boss Base!)
  // =========================================================================
  if (boss.enemyId === 'quad_sentinel') {
    // 1. SIR PENDULUS: Mahogany & Polished Brass Grandfather-Clock Gondola!
    const hullG = c.createLinearGradient(0, -56, 0, -24);
    hullG.addColorStop(0, '#c77f3c');
    hullG.addColorStop(0.5, '#914d20');
    hullG.addColorStop(1, '#592a11');
    c.fillStyle = hullG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-carW, -54, carW, 30, 5);
    c.fill();
    if (woodPattern) {
      c.save();
      c.clip();
      c.fillStyle = woodPattern;
      c.fillRect(-carW, -54, carW, 30);
      c.restore();
    }
    c.stroke();

    // Gold brass upper & lower moldings + fluted corner brass columns
    c.fillStyle = '#ffcf56';
    c.lineWidth = 2;
    c.fillRect(-carW - 2, -57, carW + 4, 5);
    c.strokeRect(-carW - 2, -57, carW + 4, 5);
    c.fillRect(-carW + 4, -52, 8, 26);
    c.strokeRect(-carW + 4, -52, 8, 26);
    c.fillRect(-12, -52, 8, 26);
    c.strokeRect(-12, -52, 8, 26);

    // Ornate Central Clock Medallion & LIVE SWINGING BRASS PENDULUM WINDOW!
    const mx = -carW * 0.5;
    c.fillStyle = '#2d183e';
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(mx, -39, 13.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();
    // Swinging miniature golden pendulum inside porthole
    const swing = Math.sin(elapsed * 3.4) * 0.55;
    c.save();
    c.translate(mx, -48);
    c.rotate(swing);
    c.strokeStyle = '#ffdf75';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 14);
    c.stroke();
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.arc(0, 15, 4.2, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Crimson velvet pennant trims flanking clock medallion
    c.fillStyle = '#cf2a42';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    for (const bx of [-carW + 26, -26]) {
      c.beginPath();
      c.moveTo(bx - 10, -52);
      c.lineTo(bx + 10, -52);
      c.lineTo(bx + 10, -34);
      c.lineTo(bx, -29);
      c.lineTo(bx - 10, -34);
      c.closePath();
      c.fill();
      c.stroke();
    }
  } else if (boss.enemyId === 'cubic_anomaly') {
    // 2. VOLT-BOT 99: Riveted Cobalt-Steel & Copper Dynamo Lab Wagon!
    const steelG = c.createLinearGradient(0, -54, 0, -24);
    steelG.addColorStop(0, '#3a86cf');
    steelG.addColorStop(0.55, '#1e5899');
    steelG.addColorStop(1, '#123663');
    c.fillStyle = steelG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-carW, -54, carW, 30, 4);
    c.fill();
    c.stroke();

    // Hammered copper horizontal bumper rails + rivets
    c.fillStyle = '#e08946';
    c.lineWidth = 1.9;
    c.fillRect(-carW - 2, -56, carW + 4, 5);
    c.strokeRect(-carW - 2, -56, carW + 4, 5);
    c.fillRect(-carW, -29, carW, 5);
    c.strokeRect(-carW, -29, carW, 5);

    // Glowing Cyan CRT Oscilloscope Sine-Wave Monitor in center of hull!
    const mx = -carW * 0.5;
    c.fillStyle = '#0d263d';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(mx - 22, -49, 44, 18, 4);
    c.fill();
    c.stroke();
    c.strokeStyle = '#5cf5e8';
    c.lineWidth = 2;
    c.beginPath();
    for (let ox = -18; ox <= 18; ox += 2) {
      const oy = -40 + Math.sin(ox * 0.35 + elapsed * 8) * 5.2;
      if (ox === -18) c.moveTo(mx + ox, oy);
      else c.lineTo(mx + ox, oy);
    }
    c.stroke();

    // Flanking Analog Voltmeter Dials with jiggling red needles
    for (const dx of [-carW + 22, -22]) {
      c.fillStyle = '#fff9e6';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.arc(dx, -40, 8.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      const na = -0.8 + Math.sin(elapsed * 6.5 + dx) * 0.7;
      c.strokeStyle = '#e0314a';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(dx, -40);
      c.lineTo(dx + Math.cos(na) * 6, -40 + Math.sin(na) * 6);
      c.stroke();
    }
  } else if (boss.enemyId === 'harmonic_resonator') {
    // 3. MADAME CARILLON: Rose-Velvet & Cream-Enamel Music-Box Carousel Car!
    const roseG = c.createLinearGradient(0, -54, 0, -24);
    roseG.addColorStop(0, '#eb6b9c');
    roseG.addColorStop(0.55, '#c43e76');
    roseG.addColorStop(1, '#852250');
    c.fillStyle = roseG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-carW, -54, carW, 30, [6, 6, 4, 4]);
    c.fill();
    c.stroke();

    // Cream enamel musical-stave centerpiece plaque with golden treble dots
    c.fillStyle = '#fff9ee';
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-carW + 14, -47, carW - 28, 16, 8);
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(133, 34, 80, 0.35)';
    c.lineWidth = 1;
    for (let ly = -43; ly <= -35; ly += 4) {
      c.beginPath();
      c.moveTo(-carW + 20, ly);
      c.lineTo(-20, ly);
      c.stroke();
    }
    // Scalloped golden stage valance across top rim!
    c.fillStyle = '#ffdf78';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    const scCount = 6;
    const scW = carW / scCount;
    for (let si = 0; si < scCount; si++) {
      const sx = -carW + (si + 0.5) * scW;
      c.beginPath();
      c.arc(sx, -54, scW * 0.5, 0, Math.PI);
      c.fill();
      c.stroke();
    }

    // LIVE SPINNING GOLDEN BUTTERFLY WIND-UP KEY mounted on the side!
    const keyX = -carW * 0.5;
    const keyY = -39;
    c.save();
    c.translate(keyX, keyY);
    c.rotate(elapsed * 2.4);
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(-8, 0, 7, 5, 0, 0, Math.PI * 2);
    c.ellipse(8, 0, 7, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff6cc';
    c.beginPath();
    c.arc(0, 0, 4.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  } else if (boss.enemyId === 'elite_ode') {
    // 4. KAPTEN QUACKEN: Glossy White-Porcelain Clawfoot Bathtub Car Overflowing with Soap Suds!
    // Billowing glossy soap suds foam bubbling over the porcelain rim!
    c.fillStyle = '#f2fcff';
    c.strokeStyle = INK;
    c.lineWidth = 2.1;
    const suds = [
      [-carW + 18, -54, 11],
      [-carW + 34, -57, 13],
      [-carW + 52, -55, 11],
      [-carW + 86, -56, 12],
      [-carW + 104, -57, 13],
      [-18, -54, 10],
    ];
    for (const [sx, sy, sr] of suds) {
      c.beginPath();
      c.arc(sx, sy + Math.sin(elapsed * 3.5 + sx) * 1.4, sr, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Curved Vintage White Porcelain Bathtub Belly!
    const tubG = c.createLinearGradient(0, -56, 0, -24);
    tubG.addColorStop(0, '#ffffff');
    tubG.addColorStop(0.58, '#e8f7fc');
    tubG.addColorStop(1, '#b6dce8');
    c.fillStyle = tubG;
    c.strokeStyle = INK;
    c.lineWidth = 2.7;
    c.beginPath();
    c.moveTo(-carW - 2, -52);
    c.lineTo(2, -52);
    c.bezierCurveTo(2, -32, -12, -24, -26, -24);
    c.lineTo(-carW + 26, -24);
    c.bezierCurveTo(-carW + 12, -24, -carW - 2, -32, -carW - 2, -52);
    c.closePath();
    c.fill();
    c.stroke();

    // Nautical Cobalt-Teal wave stripe & gold anchor emblem painted on tub belly
    c.strokeStyle = '#2b9ec2';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-carW + 12, -38);
    c.lineTo(-12, -38);
    c.stroke();
    // Rolled porcelain lip rim
    c.fillStyle = '#ffffff';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(-carW - 5, -55, carW + 10, 6.5, 4);
    c.fill();
    c.stroke();
    // Brass clawfoot legs clutching the railway frame!
    c.fillStyle = '#ffcf56';
    for (const fx of [-carW + 22, -22]) {
      c.beginPath();
      c.arc(fx, -24, 5.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  } else {
    // 5. LORD SOMNUS: Royal Midnight-Velvet & Hammered-Gold Astral Caboose Float!
    const royalG = c.createLinearGradient(0, -56, 0, -24);
    royalG.addColorStop(0, '#5a32a3');
    royalG.addColorStop(0.55, '#35196b');
    royalG.addColorStop(1, '#1d0c40');
    c.fillStyle = royalG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-carW - 4, -54);
    c.lineTo(2, -54);
    c.lineTo(-4, -24);
    c.lineTo(-carW + 4, -24);
    c.closePath();
    c.fill();
    c.stroke();

    // Ornate Hammered-Gold Filigree Rim & Royal Crest Medallion
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-carW - 6, -58, carW + 10, 6, 3);
    c.fill();
    c.stroke();
    c.fillRect(-carW + 4, -28, carW - 8, 4.5);
    c.strokeRect(-carW + 4, -28, carW - 8, 4.5);

    // Embroidered Golden Starlight Constellation Arcs across the velvet hull
    c.strokeStyle = 'rgba(255, 224, 128, 0.78)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-carW + 18, -40);
    c.lineTo(-carW * 0.5, -46);
    c.lineTo(-18, -40);
    c.stroke();
    for (const [sx, sy, sr] of [
      [-carW + 18, -40, 3.2],
      [-carW * 0.5, -46, 5.2],
      [-18, -40, 3.2],
      [-carW * 0.32, -35, 2.2],
      [-carW * 0.68, -35, 2.2],
    ]) {
      c.fillStyle = '#fff2a6';
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }

  // =========================================================================
  // 4. COMPACT RIVETED IRON CHASSIS & SPOKED BOGIE WHEELS (Proportional!)
  // =========================================================================
  c.fillStyle = '#332d42';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.fillRect(-carW + 2, -24, carW - 4, 8);
  c.strokeRect(-carW + 2, -24, carW - 4, 8);

  const wheelRimColor =
    boss.enemyId === 'cubic_anomaly'
      ? '#2d99d6'
      : boss.enemyId === 'harmonic_resonator'
        ? '#d94885'
        : boss.enemyId === 'elite_ode'
          ? '#2fb5a0'
          : boss.enemyId === 'optimization_boss'
            ? '#7c48d6'
            : '#cf2a42';

  const wheelXs = [-carW + 28, -28];
  for (const wx of wheelXs) {
    const wy = -11;
    c.save();
    c.translate(wx, wy);
    c.fillStyle = '#b8c6db';
    c.strokeStyle = INK;
    c.lineWidth = 2.1;
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = wheelRimColor;
    c.beginPath();
    c.arc(0, 0, 8, 0, Math.PI * 2);
    c.fill();
    c.rotate(wheelAngle * 1.55);
    c.strokeStyle = '#ffdf78';
    c.lineWidth = 1.7;
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI * 2) / 6;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 7.2, Math.sin(a) * 7.2);
      c.stroke();
    }
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, 0, 3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
  // Ornate center undercarriage axle box
  c.fillStyle = '#48425c';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-carW * 0.5 - 24, -17, 48, 7, 3);
  c.fill();
  c.stroke();

  c.restore();

  return {
    rearCoupleX: frontX - (carW + 10) * scale,
    bossX: frontX + bossLocalX * scale,
    bossY: railY + bob + bossLocalY * scale,
  };
}
