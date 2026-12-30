/**
 * Diorama Parallax Storybook 10-Lapis Prosedural · "Dedot: Derail the Error"
 *
 * ZERO gambar generate AI! Seluruh tekstur (kertas cat air, batu pasir ashlar berukir,
 * serat kayu kenari, genteng terakota, rumput padang, awan volumetrik jahit, desa kayu,
 * kincir angin berputar, viaduk 6 lengkung 3D transparan, dan Kereta Uap Victoria ber-piston
 * animasi nyata + 5 Gerbong Bos Mainan) dibangun 100% dengan kode Canvas 2D bertekstur
 * prosedural agar serasi 100% dengan gaya garis tinta #2b163e dan detail 4 tombol Main Menu!
 *
 * Lapisan berat (pegunungan, desa perbukitan, viaduk batu ashlar) di-prebake ke offscreen
 * canvas per ukuran layar agar animasi tetap mulus 60 FPS!
 */

import React, { useEffect, useRef } from 'react';
import { gameFeel } from '../scene/GameFeel.ts';
import {
  CraftPatterns,
  INK,
  createCraftPatterns,
  drawArtisanBalloon,
  drawCachedVolumetricCloud,
  drawCarvedStoneViaduct,
  drawFestivalCanopyGarland,
  drawHalfTimberCottage,
  drawIconicBossCarriage,
  drawLayeredConifer,
  drawStorybookOak,
  drawVictorianLocomotive,
  drawWoodenWindmillBase,
  drawWoodenWindmillSails,
  mulberry32,
} from '../scene/MenuCraftTextures.ts';
import { getEffectiveCanvasDpr, getViewportMetrics } from '../utils/viewportScale.ts';

interface SteamPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface ChimneyWisp {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface SoapBubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface BossCharmFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface SunMote {
  x: number;
  y: number;
  r: number;
  depth: number;
  speedY: number;
  phase: number;
  isStar: boolean;
}

interface BakedScene {
  w: number;
  h: number;
  dpr: number;
  skyCanvas: HTMLCanvasElement;
  fgCanvas: HTMLCanvasElement;
  fgW: number;
  fgH: number;
  mtnCanvas: HTMLCanvasElement;
  mtnW: number;
  mtnH: number;
  vilCanvas: HTMLCanvasElement;
  vilW: number;
  vilH: number;
  viaCanvas: HTMLCanvasElement;
  viaW: number;
  viaH: number;
  railY: number;
  chimneys: Array<{ chimneyX: number; chimneyY: number }>;
  windmillHub: { x: number; y: number; scale: number };
}

interface ProgressiveBakedScene {
  w: number;
  h: number;
  dpr: number;
  skyCanvas: HTMLCanvasElement;
  mtnCanvas: HTMLCanvasElement | null;
  mtnW: number;
  mtnH: number;
  mtnReadyAt: number;
  vilCanvas: HTMLCanvasElement | null;
  vilW: number;
  vilH: number;
  vilReadyAt: number;
  chimneys: Array<{ chimneyX: number; chimneyY: number }>;
  windmillHub: { x: number; y: number; scale: number } | null;
  viaCanvas: HTMLCanvasElement | null;
  viaW: number;
  viaH: number;
  viaReadyAt: number;
  railY: number;
  fgCanvas: HTMLCanvasElement | null;
  fgW: number;
  fgH: number;
}

let cachedMenuScene: BakedScene | null = null;

function toProgressive(scene: BakedScene): ProgressiveBakedScene {
  return {
    ...scene,
    mtnReadyAt: -1,
    vilReadyAt: -1,
    viaReadyAt: -1,
  };
}

function layerAlpha(readyAt: number, nowElapsed: number, reduced: boolean): number {
  if (readyAt < 0 || reduced) return 1;
  return Math.min(1, Math.max(0.02, (nowElapsed - readyAt) / 0.18));
}

const BOSS_CARS: Array<{
  enemyId: string;
  accent: string;
  scale: number;
  carWidth: number;
}> = [
  { enemyId: 'exp_root', accent: '#f5be48', scale: 0.94, carWidth: 128 },
  { enemyId: 'harmonic_resonator', accent: '#48b8f0', scale: 0.95, carWidth: 132 },
  { enemyId: 'elite_fourier', accent: '#9ae8ff', scale: 0.96, carWidth: 134 },
  { enemyId: 'elite_ode', accent: '#4ee2c0', scale: 0.98, carWidth: 136 },
  { enemyId: 'optimization_boss', accent: '#7ef6ff', scale: 1.04, carWidth: 148 },
];

/** Bake fast sky + watercolor paper grain (<4ms) so frame 0 renders immediately. */
function bakeSkyLayer(w: number, h: number, dpr: number): HTMLCanvasElement {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = Math.max(1, Math.floor(w * dpr));
  skyCanvas.height = Math.max(1, Math.floor(h * dpr));
  const sc = skyCanvas.getContext('2d')!;
  sc.scale(dpr, dpr);
  const skyG = sc.createLinearGradient(0, 0, 0, h);
  skyG.addColorStop(0, '#5bb5f5');
  skyG.addColorStop(0.36, '#9cd7fc');
  skyG.addColorStop(0.7, '#d6f0ff');
  skyG.addColorStop(1, '#fff5dc');
  sc.fillStyle = skyG;
  sc.fillRect(0, 0, w, h);
  const skyPatterns = createCraftPatterns(sc);
  if (skyPatterns.paperGrain) {
    sc.fillStyle = skyPatterns.paperGrain;
    sc.fillRect(0, 0, w, h);
  }
  return skyCanvas;
}

/** Bake fairytale alpine mountains into an offscreen overscan canvas. */
function bakeMountainLayer(
  w: number,
  h: number,
  dpr: number,
): { mtnCanvas: HTMLCanvasElement; mtnW: number; mtnH: number } {
  const mtnW = Math.ceil(w * 1.14);
  const mtnH = Math.ceil(h * 1.08);
  const mtnCanvas = document.createElement('canvas');
  mtnCanvas.width = Math.max(1, Math.floor(mtnW * dpr));
  mtnCanvas.height = Math.max(1, Math.floor(mtnH * dpr));
  const mc = mtnCanvas.getContext('2d')!;
  mc.scale(dpr, dpr);

  const drawAlpineRange = (
    peaks: Array<[number, number]>,
    sunCol: string,
    shadowCol: string,
    snowCol: string,
    mistAlpha: number,
    strokeAlpha: number,
  ) => {
    const pts = peaks.map(([rx, ry]) => [rx * mtnW, ry * h] as [number, number]);

    // Full mountain body fill extending solidly past bottom
    const bodyG = mc.createLinearGradient(0, h * 0.42, 0, mtnH);
    bodyG.addColorStop(0, sunCol);
    bodyG.addColorStop(0.65, shadowCol);
    bodyG.addColorStop(1, '#a9c5e0');

    mc.beginPath();
    mc.moveTo(-20, mtnH + 40);
    mc.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      mc.lineTo(pts[i][0], pts[i][1]);
    }
    mc.lineTo(mtnW + 20, mtnH + 40);
    mc.closePath();
    mc.fillStyle = bodyG;
    mc.fill();

    // Clip interior to paint realistic sunlit left slopes, shadowed right facets & snow caps!
    mc.save();
    mc.clip();

    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i];
      const [lx, ly] = pts[i - 1];
      const [rx, ry] = pts[i + 1];
      if (py < ly && py < ry) {
        // Local peak! Draw shadowed right facet along alpine ridge spine
        const ridgeMidX = px + (rx - px) * 0.14;
        const ridgeBotY = Math.max(ly, ry) + h * 0.24;
        mc.fillStyle = shadowCol;
        mc.beginPath();
        mc.moveTo(px, py);
        mc.lineTo(rx + 26, ridgeBotY);
        mc.lineTo(ridgeMidX - 10, ridgeBotY);
        mc.closePath();
        mc.fill();

        // Sunlit snow cap crest on upper peak
        const snowDrop = h * 0.075;
        mc.fillStyle = snowCol;
        mc.beginPath();
        mc.moveTo(px, py);
        mc.lineTo(px + (rx - px) * 0.34, py + snowDrop);
        mc.lineTo(px + (rx - px) * 0.12, py + snowDrop * 0.72);
        mc.lineTo(px - (px - lx) * 0.08, py + snowDrop * 1.05);
        mc.lineTo(px - (px - lx) * 0.36, py + snowDrop * 0.85);
        mc.closePath();
        mc.fill();

        // Crisp shaded side of snow cap
        mc.fillStyle = 'rgba(130, 162, 206, 0.36)';
        mc.beginPath();
        mc.moveTo(px, py);
        mc.lineTo(px + (rx - px) * 0.34, py + snowDrop);
        mc.lineTo(px + (rx - px) * 0.06, py + snowDrop * 0.72);
        mc.closePath();
        mc.fill();
      }
    }

    // Soft atmospheric valley mist gradient rising from mountain base
    const mistG = mc.createLinearGradient(0, h * 0.56, 0, h * 0.78);
    mistG.addColorStop(0, 'rgba(236, 246, 255, 0)');
    mistG.addColorStop(1, `rgba(244, 250, 255, ${mistAlpha})`);
    mc.fillStyle = mistG;
    mc.fillRect(0, h * 0.56, mtnW, mtnH);
    mc.restore();

    // Soft atmospheric storybook ridge outline
    mc.strokeStyle = `rgba(54, 48, 92, ${strokeAlpha})`;
    mc.lineWidth = 2;
    mc.lineJoin = 'round';
    mc.beginPath();
    mc.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) mc.lineTo(pts[i][0], pts[i][1]);
    mc.stroke();
  };

  // Back softer misty alpine peaks (high on left & right, lower open valley in center!)
  drawAlpineRange(
    [
      [-0.02, 0.54],
      [0.08, 0.45],
      [0.16, 0.52],
      [0.24, 0.44],
      [0.34, 0.54],
      [0.44, 0.59],
      [0.54, 0.6],
      [0.64, 0.55],
      [0.74, 0.47],
      [0.82, 0.52],
      [0.9, 0.44],
      [1.02, 0.54],
    ],
    '#b8d3ee',
    '#8eaed4',
    '#f2f8ff',
    0.55,
    0.26,
  );

  // Mid richer faceted alpine ridges
  drawAlpineRange(
    [
      [-0.02, 0.59],
      [0.11, 0.51],
      [0.19, 0.46],
      [0.29, 0.56],
      [0.39, 0.61],
      [0.5, 0.63],
      [0.61, 0.6],
      [0.71, 0.52],
      [0.81, 0.48],
      [0.92, 0.57],
      [1.02, 0.53],
    ],
    '#9bbbe0',
    '#6e92be',
    '#f7fbff',
    0.42,
    0.42,
  );

  return { mtnCanvas, mtnW, mtnH };
}

/** Bake hillside meadows, timber village cottages, trees & windmill tower. */
function bakeVillageLayer(
  w: number,
  h: number,
  dpr: number,
): {
  vilCanvas: HTMLCanvasElement;
  vilW: number;
  vilH: number;
  chimneys: Array<{ chimneyX: number; chimneyY: number }>;
  windmillHub: { x: number; y: number; scale: number };
} {
  const vilW = Math.ceil(w * 1.18);
  const vilH = Math.ceil(h * 1.1);
  const vilCanvas = document.createElement('canvas');
  vilCanvas.width = Math.max(1, Math.floor(vilW * dpr));
  vilCanvas.height = Math.max(1, Math.floor(vilH * dpr));
  const vc = vilCanvas.getContext('2d')!;
  vc.scale(dpr, dpr);
  const patterns = createCraftPatterns(vc);

  const hillScale = Math.max(0.76, Math.min(1.16, Math.min(w / 1480, h / 860)));
  const rng = mulberry32(77312);

  // Helper to evaluate hill surface Y so every tree & cottage sits 100% embedded in soil!
  const farHillY = (rx: number) =>
    h * (0.655 - 0.045 * Math.cos(rx * Math.PI * 2.1 - 0.35) - 0.028 * Math.sin(rx * Math.PI * 3.4));
  const midHillY = (rx: number) =>
    h * (0.715 - 0.055 * Math.cos((rx - 0.08) * Math.PI * 2.0) + 0.018 * Math.sin(rx * Math.PI * 4.2));

  // 2A. Far sunlit olive-emerald rolling hill + distant pine silhouettes
  {
    const fg = vc.createLinearGradient(0, h * 0.58, 0, vilH);
    fg.addColorStop(0, '#9bd678');
    fg.addColorStop(0.35, '#6cb864');
    fg.addColorStop(1, '#3d824b');
    vc.beginPath();
    vc.moveTo(-20, vilH + 40);
    for (let i = 0; i <= 60; i++) {
      const rx = i / 60;
      vc.lineTo(rx * vilW, farHillY(rx));
    }
    vc.lineTo(vilW + 20, vilH + 40);
    vc.closePath();
    vc.fillStyle = fg;
    vc.fill();
    if (patterns.meadowGrain) {
      vc.save();
      vc.clip();
      vc.fillStyle = patterns.meadowGrain;
      vc.fillRect(0, h * 0.56, vilW, vilH);
      // Warm sunlit ridge crest highlight
      vc.strokeStyle = 'rgba(228, 255, 152, 0.52)';
      vc.lineWidth = 7;
      vc.beginPath();
      for (let i = 0; i <= 60; i++) {
        const rx = i / 60;
        if (i === 0) vc.moveTo(rx * vilW, farHillY(rx) + 3);
        else vc.lineTo(rx * vilW, farHillY(rx) + 3);
      }
      vc.stroke();
      vc.restore();
    }
    vc.strokeStyle = 'rgba(43, 22, 62, 0.52)';
    vc.lineWidth = 2.2;
    vc.beginPath();
    for (let i = 0; i <= 60; i++) {
      const rx = i / 60;
      if (i === 0) vc.moveTo(rx * vilW, farHillY(rx));
      else vc.lineTo(rx * vilW, farHillY(rx));
    }
    vc.stroke();

    // Distant hilltop conifer clusters
    const farTrees = [0.06, 0.1, 0.14, 0.25, 0.3, 0.34, 0.65, 0.69, 0.74, 0.87, 0.92, 0.96];
    farTrees.forEach((rx, idx) => {
      drawLayeredConifer(
        vc,
        rx * vilW,
        farHillY(rx) + 6,
        hillScale * (0.58 + (idx % 3) * 0.14),
        idx % 2,
      );
    });
  }

  // 2B. Mid Lush Emerald Storybook Meadow (visible ABOVE the viaduct AND THROUGH the 6 open arches!)
  {
    const mg = vc.createLinearGradient(0, h * 0.64, 0, vilH);
    mg.addColorStop(0, '#a6de72');
    mg.addColorStop(0.28, '#72c25e');
    mg.addColorStop(0.68, '#4a9e52');
    mg.addColorStop(1, '#2b6b3e');
    vc.beginPath();
    vc.moveTo(-20, vilH + 40);
    for (let i = 0; i <= 60; i++) {
      const rx = i / 60;
      vc.lineTo(rx * vilW, midHillY(rx));
    }
    vc.lineTo(vilW + 20, vilH + 40);
    vc.closePath();
    vc.fillStyle = mg;
    vc.fill();

    vc.save();
    vc.clip();
    if (patterns.meadowGrain) {
      vc.fillStyle = patterns.meadowGrain;
      vc.fillRect(0, h * 0.62, vilW, vilH);
    }

    // Winding sunlit cerulean storybook brook glistening through the lower valley (seen THROUGH the 6 stone arches!)
    const brookG = vc.createLinearGradient(0, h * 0.84, 0, h * 1.02);
    brookG.addColorStop(0, '#6ec8f8');
    brookG.addColorStop(0.55, '#4daae6');
    brookG.addColorStop(1, '#3687c7');
    vc.fillStyle = brookG;
    vc.beginPath();
    vc.moveTo(-20, h * 0.92);
    vc.bezierCurveTo(vilW * 0.25, h * 0.87, vilW * 0.52, h * 0.96, vilW * 0.78, h * 0.89);
    vc.quadraticCurveTo(vilW * 0.92, h * 0.86, vilW + 20, h * 0.91);
    vc.lineTo(vilW + 20, h * 1.04);
    vc.lineTo(-20, h * 1.04);
    vc.closePath();
    vc.fill();
    // Sandy riverbank edge + water shimmer lines
    vc.strokeStyle = '#e8d4a6';
    vc.lineWidth = 5;
    vc.beginPath();
    vc.moveTo(-20, h * 0.92);
    vc.bezierCurveTo(vilW * 0.25, h * 0.87, vilW * 0.52, h * 0.96, vilW * 0.78, h * 0.89);
    vc.quadraticCurveTo(vilW * 0.92, h * 0.86, vilW + 20, h * 0.91);
    vc.stroke();
    vc.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    vc.lineWidth = 2.2;
    for (let sx = 40; sx < vilW - 40; sx += 95) {
      const sy = h * 0.945 + Math.sin(sx * 0.015) * 14;
      vc.beginPath();
      vc.moveTo(sx, sy);
      vc.lineTo(sx + 28, sy);
      vc.stroke();
    }

    // Winding warm-ochre cobblestone storybook path curving gracefully down through the valley!
    vc.strokeStyle = '#e5cfa0';
    vc.lineWidth = 26 * hillScale;
    vc.lineCap = 'round';
    vc.beginPath();
    vc.moveTo(vilW * 0.24, midHillY(0.24) + 12);
    vc.bezierCurveTo(vilW * 0.42, h * 0.76, vilW * 0.46, h * 0.84, vilW * 0.53, h * 0.92);
    vc.stroke();
    vc.strokeStyle = 'rgba(138, 102, 62, 0.38)';
    vc.lineWidth = 2;
    vc.setLineDash([7, 9]);
    vc.stroke();
    vc.setLineDash([]);

    // Sunlit meadow grass tufts & tiny wildflower clusters across valley floor (visible through arches!)
    const flowerCols = ['#fff8e0', '#ffe066', '#82d4ff', '#ff99a8'];
    for (let i = 0; i < 65; i++) {
      const fx = rng() * vilW;
      const fy = h * 0.74 + rng() * h * 0.16;
      vc.fillStyle = flowerCols[Math.floor(rng() * flowerCols.length)];
      vc.beginPath();
      vc.arc(fx, fy, 2.2 + rng() * 2, 0, Math.PI * 2);
      vc.fill();
    }

    // Warm sunlit highlight ribbon along mid-hill crest
    vc.strokeStyle = 'rgba(232, 255, 148, 0.58)';
    vc.lineWidth = 8;
    vc.beginPath();
    for (let i = 0; i <= 60; i++) {
      const rx = i / 60;
      if (i === 0) vc.moveTo(rx * vilW, midHillY(rx) + 4);
      else vc.lineTo(rx * vilW, midHillY(rx) + 4);
    }
    vc.stroke();
    vc.restore();

    vc.strokeStyle = INK;
    vc.lineWidth = 2.5;
    vc.beginPath();
    for (let i = 0; i <= 60; i++) {
      const rx = i / 60;
      if (i === 0) vc.moveTo(rx * vilW, midHillY(rx));
      else vc.lineTo(rx * vilW, midHillY(rx));
    }
    vc.stroke();
  }

  // 2C. Grounded Storybook Half-Timbered Village Cottages, Lush Trees & Windmill Tower!
  const chimneys: Array<{ chimneyX: number; chimneyY: number }> = [];

  // Left Hillside Storybook Village Cluster
  drawLayeredConifer(vc, vilW * 0.055, midHillY(0.055) + 14, hillScale * 1.15, 0);
  drawStorybookOak(vc, vilW * 0.105, midHillY(0.105) + 12, hillScale * 0.95);
  chimneys.push(
    drawHalfTimberCottage(vc, vilW * 0.145, midHillY(0.145) + 18, hillScale * 0.94, 'terracotta', false),
  );
  drawLayeredConifer(vc, vilW * 0.205, midHillY(0.205) + 12, hillScale * 0.92, 1);
  chimneys.push(
    drawHalfTimberCottage(vc, vilW * 0.252, midHillY(0.252) + 22, hillScale * 0.8, 'ochre', true),
  );
  drawStorybookOak(vc, vilW * 0.305, midHillY(0.305) + 14, hillScale * 0.78);

  // Lower-valley miniature cottages peeking romantically THROUGH the stone viaduct arches!
  drawHalfTimberCottage(vc, vilW * 0.18, h * 0.94, hillScale * 0.74, 'crimson', true);
  drawStorybookOak(vc, vilW * 0.35, h * 0.93, hillScale * 0.76);
  drawStorybookOak(vc, vilW * 0.68, h * 0.95, hillScale * 0.8);

  // Right Hillside Storybook Village + Working Wooden Windmill!
  drawLayeredConifer(vc, vilW * 0.71, midHillY(0.71) + 10, hillScale * 0.82, 0);
  chimneys.push(
    drawHalfTimberCottage(vc, vilW * 0.76, midHillY(0.76) + 22, hillScale * 0.78, 'crimson', false),
  );
  const windmillScale = hillScale * 1.1;
  const windmillHub = drawWoodenWindmillBase(
    vc,
    vilW * 0.838,
    midHillY(0.838) + 22,
    windmillScale,
    patterns.woodGrain,
  );
  drawStorybookOak(vc, vilW * 0.895, midHillY(0.895) + 14, hillScale * 0.9);
  chimneys.push(
    drawHalfTimberCottage(vc, vilW * 0.935, midHillY(0.935) + 20, hillScale * 0.88, 'terracotta', true),
  );
  drawLayeredConifer(vc, vilW * 0.975, midHillY(0.975) + 14, hillScale * 1.12, 1);

  return {
    vilCanvas,
    vilW,
    vilH,
    chimneys,
    windmillHub: { x: windmillHub.hubX, y: windmillHub.hubY, scale: windmillScale },
  };
}

/** Bake carved sandstone arch railway viaduct and foreground wildflower corner meadows. */
function bakeViaductAndForegroundLayers(
  w: number,
  h: number,
  dpr: number,
): {
  viaCanvas: HTMLCanvasElement;
  viaW: number;
  viaH: number;
  railY: number;
  fgCanvas: HTMLCanvasElement;
  fgW: number;
  fgH: number;
} {
  const viaW = Math.ceil(w * 1.24);
  const viaH = Math.ceil(h * 1.12);
  const viaCanvas = document.createElement('canvas');
  viaCanvas.width = Math.max(1, Math.floor(viaW * dpr));
  viaCanvas.height = Math.max(1, Math.floor(viaH * dpr));
  const vic = viaCanvas.getContext('2d')!;
  vic.scale(dpr, dpr);

  // Rail line cleanly positioned at ~81.6% height so Pengaturan sits well above the locomotive chimney!
  const railY = Math.round(h * 0.816);
  const viaPatterns = createCraftPatterns(vic);
  drawCarvedStoneViaduct(vic, viaW, viaH, railY, viaPatterns);

  // FOREGROUND WILDFLOWER CORNER MEADOWS (0 CanvasPattern per frame!)
  const fgW = Math.ceil(w * 1.24);
  const fgH = Math.ceil(h * 1.12);
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = Math.max(1, Math.floor(fgW * dpr));
  fgCanvas.height = Math.max(1, Math.floor(fgH * dpr));
  const fgc = fgCanvas.getContext('2d')!;
  fgc.scale(dpr, dpr);
  const fgPatterns = createCraftPatterns(fgc);
  drawForegroundCornerMeadows(fgc, w, h, (fgW - w) * 0.5, 0, fgPatterns);

  return {
    viaCanvas,
    viaW,
    viaH,
    railY,
    fgCanvas,
    fgW,
    fgH,
  };
}

/** Draw subtle sunlit foreground mossy wildflower meadow slopes framing bottom-left & bottom-right corners. */
function drawForegroundCornerMeadows(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  px: number,
  py: number,
  patterns: CraftPatterns,
): void {
  const deep = h + 140;

  const drawCornerSlope = (isRight: boolean) => {
    c.save();
    const sx = isRight ? w + 70 + px : -70 + px;
    const tipX = isRight ? w * 0.835 + px : w * 0.165 + px;
    const topY = h * 0.875 + py;

    const g = c.createLinearGradient(0, topY, 0, deep);
    g.addColorStop(0, '#55ad52');
    g.addColorStop(0.45, '#348046');
    g.addColorStop(1, '#1d5234');

    c.beginPath();
    c.moveTo(sx, deep);
    c.lineTo(sx, topY - 12);
    c.quadraticCurveTo(isRight ? w * 0.91 + px : w * 0.09 + px, topY - 18, tipX, deep);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    if (patterns.meadowGrain) {
      c.save();
      c.clip();
      c.fillStyle = patterns.meadowGrain;
      c.fillRect(Math.min(sx, tipX) - 20, topY - 30, Math.abs(sx - tipX) + 40, deep - topY + 40);
      c.restore();
    }
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();

    // Lush stylized daisies & buttercups rooted cleanly on the corner knoll
    const blossoms = isRight
      ? [
          { x: w * 0.95 + px, y: topY + 8, col: '#fff7d6' },
          { x: w * 0.91 + px, y: topY + 26, col: '#ffdd5e' },
          { x: w * 0.97 + px, y: topY + 38, col: '#80d4ff' },
        ]
      : [
          { x: w * 0.05 + px, y: topY + 8, col: '#fff7d6' },
          { x: w * 0.09 + px, y: topY + 28, col: '#ffdd5e' },
          { x: w * 0.03 + px, y: topY + 42, col: '#ff96ad' },
        ];
    for (const f of blossoms) {
      c.fillStyle = f.col;
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(f.x, f.y, 4.6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffbf36';
      c.beginPath();
      c.arc(f.x, f.y, 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  drawCornerSlope(false);
  drawCornerSlope(true);
}

export const MenuParallaxBg: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let bakeRaf = 0;
    let resizeDebounceTimer: number | null = null;
    let alive = true;
    let bakeGen = 0;
    const initVp = getViewportMetrics();
    let w = initVp.logicalWidth;
    let h = initVp.logicalHeight;
    let dpr = getEffectiveCanvasDpr(1.65);

    let baked: ProgressiveBakedScene | null = null;
    let elapsed = 0;

    const startProgressiveBake = (bw: number, bh: number, bdpr: number) => {
      bakeGen += 1;
      const myGen = bakeGen;
      if (bakeRaf) {
        cancelAnimationFrame(bakeRaf);
        bakeRaf = 0;
      }

      if (
        cachedMenuScene &&
        Math.abs(cachedMenuScene.w - bw) < 1 &&
        Math.abs(cachedMenuScene.h - bh) < 1 &&
        Math.abs(cachedMenuScene.dpr - bdpr) < 0.05
      ) {
        baked = toProgressive(cachedMenuScene);
        return;
      }

      const skyCanvas = bakeSkyLayer(bw, bh, bdpr);
      const prog: ProgressiveBakedScene = {
        w: bw,
        h: bh,
        dpr: bdpr,
        skyCanvas,
        mtnCanvas: null,
        mtnW: Math.ceil(bw * 1.14),
        mtnH: Math.ceil(bh * 1.08),
        mtnReadyAt: -1,
        vilCanvas: null,
        vilW: Math.ceil(bw * 1.18),
        vilH: Math.ceil(bh * 1.1),
        vilReadyAt: -1,
        chimneys: [],
        windmillHub: null,
        viaCanvas: null,
        viaW: Math.ceil(bw * 1.24),
        viaH: Math.ceil(bh * 1.12),
        viaReadyAt: -1,
        railY: Math.round(bh * 0.816),
        fgCanvas: null,
        fgW: Math.ceil(bw * 1.24),
        fgH: Math.ceil(bh * 1.12),
      };
      baked = prog;

      // Bake heavy static diorama layers across 3 successive frames so Frame 0 displays instantly (<4ms)
      let step = 0;
      const stepBake = () => {
        if (!alive || myGen !== bakeGen) return;
        if (step === 0) {
          const m = bakeMountainLayer(bw, bh, bdpr);
          prog.mtnCanvas = m.mtnCanvas;
          prog.mtnW = m.mtnW;
          prog.mtnH = m.mtnH;
          prog.mtnReadyAt = elapsed;
          step = 1;
          bakeRaf = requestAnimationFrame(stepBake);
        } else if (step === 1) {
          const v = bakeVillageLayer(bw, bh, bdpr);
          prog.vilCanvas = v.vilCanvas;
          prog.vilW = v.vilW;
          prog.vilH = v.vilH;
          prog.chimneys = v.chimneys;
          prog.windmillHub = v.windmillHub;
          prog.vilReadyAt = elapsed;
          step = 2;
          bakeRaf = requestAnimationFrame(stepBake);
        } else {
          const vf = bakeViaductAndForegroundLayers(bw, bh, bdpr);
          prog.viaCanvas = vf.viaCanvas;
          prog.viaW = vf.viaW;
          prog.viaH = vf.viaH;
          prog.railY = vf.railY;
          prog.fgCanvas = vf.fgCanvas;
          prog.fgW = vf.fgW;
          prog.fgH = vf.fgH;
          prog.viaReadyAt = elapsed;
          bakeRaf = 0;
          if (prog.mtnCanvas && prog.vilCanvas && prog.windmillHub) {
            cachedMenuScene = {
              w: bw,
              h: bh,
              dpr: bdpr,
              skyCanvas: prog.skyCanvas,
              mtnCanvas: prog.mtnCanvas,
              mtnW: prog.mtnW,
              mtnH: prog.mtnH,
              vilCanvas: prog.vilCanvas,
              vilW: prog.vilW,
              vilH: prog.vilH,
              viaCanvas: prog.viaCanvas,
              viaW: prog.viaW,
              viaH: prog.viaH,
              railY: prog.railY,
              chimneys: prog.chimneys,
              windmillHub: prog.windmillHub,
              fgCanvas: prog.fgCanvas,
              fgW: prog.fgW,
              fgH: prog.fgH,
            };
          }
        }
      };
      bakeRaf = requestAnimationFrame(stepBake);
    };

    const syncCanvasMetrics = () => {
      const vp = getViewportMetrics();
      w = vp.logicalWidth;
      h = vp.logicalHeight;
      dpr = getEffectiveCanvasDpr(1.65);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    syncCanvasMetrics();
    startProgressiveBake(w, h, dpr);

    const onResize = () => {
      syncCanvasMetrics();
      if (resizeDebounceTimer !== null) {
        window.clearTimeout(resizeDebounceTimer);
      }
      if (
        cachedMenuScene &&
        Math.abs(cachedMenuScene.w - w) < 1 &&
        Math.abs(cachedMenuScene.h - h) < 1 &&
        Math.abs(cachedMenuScene.dpr - dpr) < 0.05
      ) {
        baked = toProgressive(cachedMenuScene);
        return;
      }
      resizeDebounceTimer = window.setTimeout(() => {
        resizeDebounceTimer = null;
        if (alive) startProgressiveBake(w, h, dpr);
      }, 120);
    };
    window.addEventListener('resize', onResize);

    let targetMx = 0;
    let targetMy = 0;
    let mx = 0;
    let my = 0;
    const onPointerMove = (e: PointerEvent) => {
      targetMx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const steamPuffs: SteamPuff[] = [];
    const chimneyWisps: ChimneyWisp[] = [];
    const soapBubbles: SoapBubble[] = [];
    const bossCharms: BossCharmFx[] = [];
    let steamAcc = 0;
    let chimneyAcc = 0;
    let bubbleAcc = 0;
    let noteAcc = 0;
    let starAcc = 0;

    const motes: SunMote[] = Array.from({ length: 30 }, (_, i) => ({
      x: ((i * 197 + 41) % 1000) / 1000,
      y: ((i * 313 + 73) % 1000) / 1000,
      r: 2 + (i % 4) * 1.15,
      depth: 0.4 + (i % 5) * 0.14,
      speedY: 0.008 + (i % 4) * 0.0035,
      phase: i * 1.17,
      isStar: i % 5 === 0,
    }));

    // Start train proudly showcasing the locomotive + ALL 5 compact bespoke boss carriages across the bridge!
    let trainFrontX = w * 0.72;
    let wheelAngle = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (!alive || !baked) return;
      const curBaked = baked;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const reduced = gameFeel.getSettings().reduceMotion;
      elapsed += reduced ? dt * 0.16 : dt;

      const lerpK = reduced ? 0.04 : 0.068;
      mx += (targetMx - mx) * lerpK;
      my += (targetMy - my) * lerpK;

      ctx.save();
      ctx.scale(dpr, dpr);

      const maxX = Math.min(54, w * 0.036);
      const maxY = Math.min(18, h * 0.02);

      // =====================================================================
      // LAYER 0 (0.06×): PRE-BAKED RADIANT STORYBOOK SKY + PAPER GRAIN (0 CanvasPattern per frame!)
      // =====================================================================
      ctx.drawImage(curBaked.skyCanvas, 0, 0, w, h);

      // Sculpted Sunlit Morning Sun + Rotating Soft Diagonal Sunbeams (Upper-Left)
      {
        const sunX = w * 0.155 - mx * maxX * 0.08;
        const sunY = h * 0.205 - my * maxY * 0.08;

        // Soft glowing atmospheric corona
        const haloG = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, Math.min(w, h) * 0.36);
        haloG.addColorStop(0, 'rgba(255, 250, 206, 0.78)');
        haloG.addColorStop(0.35, 'rgba(255, 232, 152, 0.28)');
        haloG.addColorStop(1, 'rgba(255, 232, 152, 0)');
        ctx.fillStyle = haloG;
        ctx.fillRect(0, 0, w, h);

        // Rotating volumetric sunlit shafts
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(elapsed * 0.045);
        for (let i = 0; i < 12; i++) {
          ctx.rotate((Math.PI * 2) / 12);
          const rayG = ctx.createLinearGradient(0, 0, 0, Math.min(w, h) * 0.44);
          rayG.addColorStop(0, 'rgba(255, 250, 212, 0.22)');
          rayG.addColorStop(1, 'rgba(255, 250, 212, 0)');
          ctx.fillStyle = rayG;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(10, 0);
          ctx.lineTo(38, Math.min(w, h) * 0.44);
          ctx.lineTo(-38, Math.min(w, h) * 0.44);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Crafted plush stitched golden sun disc (matching button craft quality!)
        const sunR = Math.max(28, Math.min(40, w * 0.026));
        const discG = ctx.createRadialGradient(sunX - sunR * 0.3, sunY - sunR * 0.3, 4, sunX, sunY, sunR);
        discG.addColorStop(0, '#fffce0');
        discG.addColorStop(0.55, '#ffe06b');
        discG.addColorStop(1, '#f2b138');
        ctx.fillStyle = discG;
        ctx.strokeStyle = 'rgba(43, 22, 62, 0.65)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Delicate stitched inner sun ring
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 134, 34, 0.65)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // =====================================================================
      // LAYER 1 (0.12×): PROMINENT LUMINOUS 6-BAND STORYBOOK RAINBOW!
      // =====================================================================
      {
        const rCx = w * 0.5 - mx * maxX * 0.14;
        const rCy = h * 0.74 - my * maxY * 0.12;
        const baseR = Math.min(w * 0.46, h * 0.68);
        const bandW = Math.max(10, Math.min(16, h * 0.017));
        const bands = [
          'rgba(255, 112, 132, 0.58)',
          'rgba(255, 174, 96, 0.58)',
          'rgba(255, 228, 108, 0.60)',
          'rgba(122, 224, 158, 0.56)',
          'rgba(104, 196, 255, 0.56)',
          'rgba(176, 138, 255, 0.54)',
        ];

        ctx.save();
        // Soft sunlit outer glow behind the entire rainbow arch
        ctx.strokeStyle = 'rgba(255, 252, 236, 0.34)';
        ctx.lineWidth = bandW * bands.length + 18;
        ctx.beginPath();
        ctx.arc(rCx, rCy, baseR - bandW * 2.5, Math.PI * 1.03, Math.PI * 1.97);
        ctx.stroke();

        bands.forEach((col, bi) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = bandW + 0.8;
          ctx.beginPath();
          ctx.arc(rCx, rCy, baseR - bi * bandW, Math.PI * 1.02, Math.PI * 1.98);
          ctx.stroke();
        });
        ctx.restore();
      }

      // =====================================================================
      // LAYER 2 (0.18×): FAR VOLUMETRIC CUMULUS CLOUDS & DISTANT BALLOONS
      // =====================================================================
      {
        const cPx = -mx * maxX * 0.2;
        const cPy = -my * maxY * 0.16;
        const drift = Math.sin(elapsed * 0.22) * 14;
        drawCachedVolumetricCloud(ctx, w * 0.07 + cPx + drift, h * 0.36 + cPy, 1.05, 0.9, true);
        drawCachedVolumetricCloud(ctx, w * 0.93 + cPx - drift, h * 0.34 + cPy, 1.12, 0.9, true);
        drawCachedVolumetricCloud(ctx, w * 0.67 + cPx + drift * 0.6, h * 0.14 + cPy, 0.64, 0.78, false);
        drawCachedVolumetricCloud(ctx, w * 0.31 + cPx - drift * 0.5, h * 0.19 + cPy, 0.54, 0.72, false);

        // Far vintage quilted hot-air balloons
        drawArtisanBalloon(
          ctx,
          w * 0.24 - mx * maxX * 0.24,
          h * 0.29 + Math.sin(elapsed * 0.85) * 6 - my * maxY * 0.2,
          0.54,
          ['#ffdf6e', '#fff6d6', '#e86a78'],
          elapsed,
          0.22,
        );
        drawArtisanBalloon(
          ctx,
          w * 0.77 - mx * maxX * 0.24,
          h * 0.26 + Math.sin(elapsed * 0.75 + 1.8) * 7 - my * maxY * 0.2,
          0.52,
          ['#72c9f8', '#f5fcff', '#ffcf56'],
          elapsed + 2,
          0.22,
        );
      }

      // =====================================================================
      // LAYER 3 (0.26×): PRE-BAKED FAIRYTALE ALPINE MOUNTAINS
      // =====================================================================
      if (curBaked.mtnCanvas) {
        const mAlpha = layerAlpha(curBaked.mtnReadyAt, elapsed, reduced);
        const mDx = (w - curBaked.mtnW) * 0.5 - mx * maxX * 0.3;
        const mDy = -my * maxY * 0.24;
        ctx.save();
        if (mAlpha < 1) ctx.globalAlpha = mAlpha;
        ctx.drawImage(curBaked.mtnCanvas, mDx, mDy, curBaked.mtnW, curBaked.mtnH);
        ctx.restore();
      }

      // =====================================================================
      // LAYER 4 (0.36×): NEAR ARTISAN QUILTED HOT-AIR BALLOONS & MID CLOUDS
      // =====================================================================
      {
        const nPx = -mx * maxX * 0.38;
        const nPy = -my * maxY * 0.3;
        drawCachedVolumetricCloud(ctx, w * 0.14 + nPx, h * 0.49 + nPy, 0.82, 0.96, true);
        drawCachedVolumetricCloud(ctx, w * 0.86 + nPx, h * 0.47 + nPy, 0.86, 0.96, true);

        drawArtisanBalloon(
          ctx,
          w * 0.115 - mx * maxX * 0.42,
          h * 0.41 + Math.sin(elapsed * 0.95 + 0.7) * 8 - my * maxY * 0.34,
          0.86,
          ['#e64b5f', '#fff7e6', '#ffcf56'],
          elapsed + 1.1,
          0,
        );
        drawArtisanBalloon(
          ctx,
          w * 0.885 - mx * maxX * 0.42,
          h * 0.39 + Math.sin(elapsed * 0.9 + 2.5) * 8 - my * maxY * 0.34,
          0.82,
          ['#48b5d6', '#fff8eb', '#ff966e'],
          elapsed + 3.4,
          0,
        );
      }

      // =====================================================================
      // LAYER 5 (0.50×): PRE-BAKED LUSH HILLS, TIMBER VILLAGE & SPINNING WINDMILL!
      // (Terlihat megah di kiri-kanan DAN tembus melintasi 6 lengkung batu viaduk!)
      // =====================================================================
      if (curBaked.vilCanvas && curBaked.windmillHub) {
        const vAlpha = layerAlpha(curBaked.vilReadyAt, elapsed, reduced);
        const vDx = (w - curBaked.vilW) * 0.5 - mx * maxX * 0.54;
        const vDy = -my * maxY * 0.42;
        ctx.save();
        if (vAlpha < 1) ctx.globalAlpha = vAlpha;
        ctx.drawImage(curBaked.vilCanvas, vDx, vDy, curBaked.vilW, curBaked.vilH);

        // LIVE Smoothly Rotating 4-Blade Wooden Lattice Windmill Sails!
        drawWoodenWindmillSails(
          ctx,
          vDx + curBaked.windmillHub.x,
          vDy + curBaked.windmillHub.y,
          curBaked.windmillHub.scale,
          elapsed * 0.55,
        );

        // LIVE Delicate Curling Hearth Chimney Smoke from the Grounded Cottages!
        chimneyAcc += dt;
        if (!reduced && chimneyAcc > 0.45) {
          chimneyAcc = 0;
          const pick = curBaked.chimneys[Math.floor(Math.random() * curBaked.chimneys.length)];
          if (pick) {
            chimneyWisps.push({
              x: vDx + pick.chimneyX,
              y: vDy + pick.chimneyY,
              r: 4 + Math.random() * 2.5,
              vx: 7 + Math.random() * 5,
              vy: -(12 + Math.random() * 6),
              life: 0,
              maxLife: 2.5 + Math.random() * 0.8,
            });
          }
        }
        for (let i = chimneyWisps.length - 1; i >= 0; i--) {
          const p = chimneyWisps[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            chimneyWisps.splice(i, 1);
            continue;
          }
          p.x += (p.vx + Math.sin(elapsed * 2 + i) * 3) * dt;
          p.y += p.vy * dt;
          p.r += 3.6 * dt;
          const t = p.life / p.maxLife;
          const alpha = (1 - t) * Math.min(1, t * 4) * 0.42 * vAlpha;
          ctx.fillStyle = `rgba(255, 251, 244, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // =====================================================================
      // LAYER 6 & 7 (0.76×): VIADUK BATU & KERETA UAP VICTORIA (`DEDOT EXPRESS`)
      // =====================================================================
      if (curBaked.viaCanvas) {
        const viaAlpha = layerAlpha(curBaked.viaReadyAt, elapsed, reduced);
        const viaDx = (w - curBaked.viaW) * 0.5 - mx * maxX * 0.84;
        const viaDy = -my * maxY * 0.62;
        ctx.save();
        if (viaAlpha < 1) ctx.globalAlpha = viaAlpha;
        ctx.drawImage(curBaked.viaCanvas, viaDx, viaDy, curBaked.viaW, curBaked.viaH);
        const liveRailY = viaDy + curBaked.railY;

        const trainScale = Math.max(0.64, Math.min(0.95, Math.min(w / 1580, h / 900)));
        const speedPx = (reduced ? 18 : 66) * trainScale;
        trainFrontX += speedPx * dt;
        wheelAngle += (speedPx * dt) / (22 * trainScale);

        const totalTrainSpan =
          (275 + BOSS_CARS.reduce((acc, b) => acc + b.carWidth + 12, 0)) * trainScale;
        if (trainFrontX - totalTrainSpan > w + 120) {
          trainFrontX = -100;
        }

        const liveFrontX = trainFrontX - mx * maxX * 0.84;

        // Emit soft shaded storybook steam puffs from brass smokestack!
        const locoInfo = drawVictorianLocomotive(
          ctx,
          liveFrontX,
          liveRailY,
          trainScale,
          wheelAngle,
          elapsed,
        );

        steamAcc += dt;
        if (!reduced && steamAcc > 0.08) {
          steamAcc = 0;
          if (locoInfo.chimX > -80 && locoInfo.chimX < w + 80) {
            steamPuffs.push({
              x: locoInfo.chimX,
              y: locoInfo.chimY,
              r: (7.5 + Math.random() * 4.5) * trainScale,
              vx: -(24 + Math.random() * 18) * trainScale,
              vy: -(25 + Math.random() * 14) * trainScale,
              life: 0,
              maxLife: 1.55 + Math.random() * 0.55,
            });
          }
        }

        // Gambar 5 gerbong bos tematik per wilayah bioma
        let nextCoupleX = locoInfo.rearCoupleX;
        for (let ci = 0; ci < BOSS_CARS.length; ci++) {
          const boss = BOSS_CARS[ci];
          const carRes = drawIconicBossCarriage(
            ctx,
            nextCoupleX,
            liveRailY,
            trainScale,
            wheelAngle,
            elapsed,
            ci,
            boss,
            null,
          );
          nextCoupleX = carRes.rearCoupleX;

          // Frosty Globe: drifting crystalline snowflakes rising from his Alpine Sleigh Car!
          if (boss.enemyId === 'elite_fourier') {
            noteAcc += dt;
            if (!reduced && noteAcc > 0.36 && carRes.bossX > -50 && carRes.bossX < w + 50) {
              noteAcc = 0;
              bossCharms.push({
                x: carRes.bossX + (Math.random() - 0.5) * 32 * trainScale,
                y: carRes.bossY - 26 * trainScale,
                vx: (Math.random() - 0.6) * 14 * trainScale,
                vy: -(16 + Math.random() * 12) * trainScale,
                glyph: Math.random() > 0.5 ? '❄' : '✶',
                color: '#d8f7ff',
                size: 14 * trainScale,
                life: 0,
                maxLife: 1.6,
              });
            }
          }

          // Kapal Otok-Otok: iridescent etek-etek water bubbles rising from its Lagoon Tank Car!
          if (boss.enemyId === 'elite_ode') {
            bubbleAcc += dt;
            if (!reduced && bubbleAcc > 0.24 && carRes.bossX > -50 && carRes.bossX < w + 50) {
              bubbleAcc = 0;
              soapBubbles.push({
                x: carRes.bossX + (Math.random() - 0.5) * 34 * trainScale,
                y: carRes.bossY - 22 * trainScale,
                r: (3.6 + Math.random() * 4.4) * trainScale,
                vx: (Math.random() - 0.65) * 14 * trainScale,
                vy: -(22 + Math.random() * 14) * trainScale,
                life: 0,
                maxLife: 1.6 + Math.random() * 0.5,
              });
            }
          }

          // Konduktor Astro-Pom: twinkling constellation sparks rising from his Astral Caboose!
          if (boss.enemyId === 'optimization_boss') {
            starAcc += dt;
            if (!reduced && starAcc > 0.32 && carRes.bossX > -50 && carRes.bossX < w + 50) {
              starAcc = 0;
              bossCharms.push({
                x: carRes.bossX + (Math.random() - 0.5) * 42 * trainScale,
                y: carRes.bossY - 30 * trainScale,
                vx: (Math.random() - 0.5) * 12 * trainScale,
                vy: -(18 + Math.random() * 12) * trainScale,
                glyph: Math.random() > 0.4 ? '✦' : '★',
                color: Math.random() > 0.45 ? '#7ef6ff' : '#ffe680',
                size: 13 * trainScale,
                life: 0,
                maxLife: 1.5,
              });
            }
          }
        }

        // Render shaded storybook steam puffs
        for (let i = steamPuffs.length - 1; i >= 0; i--) {
          const p = steamPuffs[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            steamPuffs.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.985;
          p.vy *= 0.988;
          p.r += 15 * trainScale * dt;
          const t = p.life / p.maxLife;
          const alpha = (1 - t) * Math.min(1, t * 5) * 0.72 * viaAlpha;
          ctx.save();
          ctx.globalAlpha = alpha;
          const pg = ctx.createRadialGradient(
            p.x - p.r * 0.25,
            p.y - p.r * 0.25,
            p.r * 0.1,
            p.x,
            p.y,
            p.r,
          );
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.65, '#eef1fa');
          pg.addColorStop(1, 'rgba(216, 224, 245, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating iridescent soap bubbles from Kapten Quacken
        for (let i = soapBubbles.length - 1; i >= 0; i--) {
          const b = soapBubbles[i];
          b.life += dt;
          if (b.life >= b.maxLife) {
            soapBubbles.splice(i, 1);
            continue;
          }
          b.x += (b.vx + Math.sin(elapsed * 4 + i) * 7) * dt;
          b.y += b.vy * dt;
          const alpha = (1 - b.life / b.maxLife) * 0.85 * viaAlpha;
          ctx.save();
          ctx.globalAlpha = alpha;
          const bg = ctx.createRadialGradient(
            b.x - b.r * 0.3,
            b.y - b.r * 0.3,
            0.5,
            b.x,
            b.y,
            b.r,
          );
          bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          bg.addColorStop(0.55, 'rgba(138, 240, 255, 0.4)');
          bg.addColorStop(1, 'rgba(176, 220, 255, 0.8)');
          ctx.fillStyle = bg;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Floating golden musical notes (Madame Carillon) & starlight charms (Lord Somnus)
        for (let i = bossCharms.length - 1; i >= 0; i--) {
          const ch = bossCharms[i];
          ch.life += dt;
          if (ch.life >= ch.maxLife) {
            bossCharms.splice(i, 1);
            continue;
          }
          ch.x += (ch.vx + Math.sin(elapsed * 3.5 + i) * 6) * dt;
          ch.y += ch.vy * dt;
          const alpha = (1 - ch.life / ch.maxLife) * 0.92 * viaAlpha;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = `700 ${Math.round(ch.size)}px "DynaPuff", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3;
          ctx.strokeStyle = INK;
          ctx.strokeText(ch.glyph, ch.x, ch.y);
          ctx.fillStyle = ch.color;
          ctx.fillText(ch.glyph, ch.x, ch.y);
          ctx.restore();
        }

        ctx.restore();
      }

      // =====================================================================
      // LAYER 8 (0.96×): PRE-BAKED FOREGROUND WILDFLOWER CORNERS & CONTINUOUS ROYAL GARLAND!
      // =====================================================================
      if (curBaked.fgCanvas) {
        const fgAlpha = layerAlpha(curBaked.viaReadyAt, elapsed, reduced);
        ctx.save();
        if (fgAlpha < 1) ctx.globalAlpha = fgAlpha;
        ctx.drawImage(
          curBaked.fgCanvas,
          (w - curBaked.fgW) * 0.5 - mx * maxX * 1.04,
          -my * maxY * 0.78,
          curBaked.fgW,
          curBaked.fgH,
        );
        ctx.restore();
      }
      drawFestivalCanopyGarland(ctx, w, h, -mx * maxX * 0.42, -my * maxY * 0.3, elapsed);

      // =====================================================================
      // LAYER 9: FLOATING SUNLIGHT POLLEN SPARKLES
      // =====================================================================
      for (const m of motes) {
        if (!reduced) {
          m.y -= m.speedY * dt;
          if (m.y < -0.04) m.y = 1.04;
        }
        const sx = m.x * w - mx * maxX * m.depth + Math.sin(elapsed * 0.9 + m.phase) * 14;
        const sy = m.y * h - my * maxY * m.depth;
        const alpha = 0.32 + Math.sin(elapsed * 2.2 + m.phase) * 0.24;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.isStar ? '#fff4a8' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (bakeRaf) cancelAnimationFrame(bakeRaf);
      if (resizeDebounceTimer !== null) window.clearTimeout(resizeDebounceTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="menu-parallax-canvas" aria-hidden="true" />;
};
