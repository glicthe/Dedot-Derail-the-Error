/**
 * 2 Istana 6-Lapisan Parallax 2.5D Wilayah 1: Smaragdia
 * Dedot: Derail the Error
 *
 * Daftar Istana:
 *  1. quad_sentinel : Depo Lokomotif Mahoni Ironbark (Ironbark Vex / Choo-Choo Grim)
 *  2. exp_root      : Balairung Kenari & Menara Jam Valen (Jenderal Valen / Kapten Nutcracker)
 *
 * Arsitektur 6 Lapisan (sinkron ketat dengan VillainArenaRenderer.ts):
 *  - Lapisan 1 farSky      (1.00x -> -px*48, -py*14, bleed +-64x, +-24y)
 *  - Lapisan 2 nearVista   (0.72x -> -px*34, -py*9,  bleed +-46x, +-16y)
 *  - Lapisan 3 backWall    (0.42x -> -px*20, -py*5,  bleed +-32x, +-12y)
 *  - Lapisan 4 midObjects  (0.20x -> -px*10, -py*2,  bleed +-22x, +-8y)
 *  - Lapisan 5 lockedFloor (0.00x -> terkunci penuh di bawah pijakan karakter & podium)
 *  - Lapisan 6 foreFrame  (-0.26x -> +px*15, +py*4,  bleed +-28x, +-12y)
 *  + drawDynamicLife 60 FPS (ZERO shadowBlur, ZERO ctx.filter, ZERO raster AI, ZERO em dash).
 */

import {
  ARENA_INK,
  ARENA_INK_SOFT,
  buildAngledCornerWalls,
  carvePerspectiveArchWindow,
  drawAngledPerspectiveFloor,
  drawBannerFlag,
  drawBossStageSpotlight,
  drawBossThroneDais,
  drawDrapedVelvetCurtain,
  drawFreestanding3DPillar,
  drawGear,
  drawGodRay,
  drawHangingLantern,
  drawPerspectiveStoneWallTexture,
  drawPerspectiveWoodWainscot,
  drawPoly,
  drawQuad3D,
  drawRadialGlow,
  drawStar4,
  type ArenaCamera,
  type ArenaPainter6Layer,
} from './ArenaCommon.ts';

// Konstanta offset parallax persis dengan VillainArenaRenderer.ts agar animasi 60 FPS 100% terkunci
const NEAR_PX = 34;
const NEAR_PY = 9;
const WALL_PX = 20;
const WALL_PY = 5;
const MID_PX = 10;
const MID_PY = 2;

const CORNER_WX = 280;
const WALL_H = 760;

type WallPointFn = (u: number, v: number) => { x: number; y: number; s: number };

interface WindowSpec {
  u0: number;
  u1: number;
  vBot: number;
  vTop: number;
  panesX: number;
  panesY: number;
}

const IRONBARK_LEFT_WINDOWS: WindowSpec[] = [
  { u0: 0.23, u1: 0.405, vBot: 0.185, vTop: 0.515, panesX: 3, panesY: 3 },
  { u0: 0.445, u1: 0.635, vBot: 0.195, vTop: 0.53, panesX: 3, panesY: 3 },
  { u0: 0.675, u1: 0.855, vBot: 0.205, vTop: 0.545, panesX: 3, panesY: 3 },
];

const VALEN_LEFT_WINDOWS: WindowSpec[] = [
  { u0: 0.23, u1: 0.375, vBot: 0.195, vTop: 0.525, panesX: 2, panesY: 3 },
  { u0: 0.415, u1: 0.545, vBot: 0.202, vTop: 0.535, panesX: 2, panesY: 3 },
  { u0: 0.735, u1: 0.865, vBot: 0.212, vTop: 0.545, panesX: 2, panesY: 3 },
];

// ============================================================================
// UTILITAS ILUSTRASI BUKU CERITA & ARSITEKTUR 2.5D SMARAGDIA
// ============================================================================

function tracePerspectiveArchPath(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
  offX = 0,
  offY = 0,
): void {
  const archV = vTop - (vTop - vBot) * 0.24;
  const pBL = wallPt(u0, vBot);
  const pTL = wallPt(u0, archV);
  const pPeak = wallPt((u0 + u1) * 0.5, vTop);
  const pTR = wallPt(u1, archV);
  const pBR = wallPt(u1, vBot);
  const cL = wallPt(u0 + (u1 - u0) * 0.14, vTop - (vTop - archV) * 0.12);
  const cR = wallPt(u1 - (u1 - u0) * 0.14, vTop - (vTop - archV) * 0.12);

  c.moveTo(pBL.x + offX, pBL.y + offY);
  c.lineTo(pTL.x + offX, pTL.y + offY);
  c.quadraticCurveTo(cL.x + offX, cL.y + offY, pPeak.x + offX, pPeak.y + offY);
  c.quadraticCurveTo(cR.x + offX, cR.y + offY, pTR.x + offX, pTR.y + offY);
  c.lineTo(pBR.x + offX, pBR.y + offY);
  c.closePath();
}

function drawVolumetricCloud(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  warmRim = '#fffef2',
  bodyCol = '#fff6e4',
  underCol = '#b8c8e8',
  deepCol = '#8fa4d4',
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);

  // Perut awan berbayang lembayung sejuk
  c.fillStyle = deepCol;
  c.beginPath();
  c.arc(-44, 12, 18, 0, Math.PI * 2);
  c.arc(-18, 10, 26, 0, Math.PI * 2);
  c.arc(16, 11, 24, 0, Math.PI * 2);
  c.arc(46, 14, 17, 0, Math.PI * 2);
  c.roundRect(-50, 10, 104, 18, 9);
  c.fill();

  // Lapisan peralihan bayangan lembut
  c.fillStyle = underCol;
  c.beginPath();
  c.arc(-42, 7, 19, 0, Math.PI * 2);
  c.arc(-16, 1, 28, 0, Math.PI * 2);
  c.arc(16, 2, 26, 0, Math.PI * 2);
  c.arc(44, 9, 17, 0, Math.PI * 2);
  c.roundRect(-48, 6, 98, 17, 8);
  c.fill();

  // Tubuh awan hangat
  const bg = c.createLinearGradient(0, -34, 0, 20);
  bg.addColorStop(0, warmRim);
  bg.addColorStop(0.62, bodyCol);
  bg.addColorStop(1, underCol);
  c.fillStyle = bg;
  c.beginPath();
  c.arc(-38, 2, 18, 0, Math.PI * 2);
  c.arc(-18, -10, 26, 0, Math.PI * 2);
  c.arc(10, -14, 29, 0, Math.PI * 2);
  c.arc(34, -3, 21, 0, Math.PI * 2);
  c.arc(48, 6, 13, 0, Math.PI * 2);
  c.roundRect(-44, 2, 92, 15, 7);
  c.fill();

  // Sorotan emas puncak awan
  c.fillStyle = warmRim;
  c.beginPath();
  c.arc(-18, -14, 16, Math.PI * 1.05, Math.PI * 1.9);
  c.arc(10, -18, 20, Math.PI * 1.08, Math.PI * 1.92);
  c.arc(33, -7, 13, Math.PI * 1.15, Math.PI * 1.95);
  c.fill();

  // Garis kontur ilustratif tipis di puncak awan
  c.strokeStyle = 'rgba(42, 28, 68, 0.24)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(-38, 2, 18, Math.PI * 0.92, Math.PI * 1.52);
  c.arc(-18, -10, 26, Math.PI * 1.12, Math.PI * 1.78);
  c.arc(10, -14, 29, Math.PI * 1.15, Math.PI * 1.88);
  c.arc(34, -3, 21, Math.PI * 1.25, Math.PI * 1.95);
  c.stroke();
  c.restore();
}

function drawSkyBirds(
  c: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  scale: number,
  color = 'rgba(42, 34, 72, 0.56)',
): void {
  const offsets: Array<[number, number, number]> = [
    [0, 0, 1.0],
    [18, -9, 0.85],
    [34, 4, 0.72],
    [-22, 10, 0.78],
    [52, -5, 0.62],
  ];
  c.save();
  c.strokeStyle = color;
  c.lineCap = 'round';
  for (const [dx, dy, s] of offsets) {
    const r = 6.5 * scale * s;
    const bx = originX + dx * scale;
    const by = originY + dy * scale;
    c.lineWidth = Math.max(1.2, 1.8 * scale * s);
    c.beginPath();
    c.moveTo(bx - r, by + r * 0.18);
    c.quadraticCurveTo(bx - r * 0.45, by - r * 0.42, bx, by);
    c.quadraticCurveTo(bx + r * 0.45, by - r * 0.42, bx + r, by + r * 0.18);
    c.stroke();
  }
  c.restore();
}

/** Pohon cemara berlapis bergaya ilustrasi buku cerita (bukan segitiga polos!) */
function drawStorybookPine(
  c: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  shadeCol = '#174d3b',
  midCol = '#2b7a4f',
  litCol = '#58b861',
): void {
  const w = h * 0.48;
  c.save();
  // Batang kayu berkulit
  c.fillStyle = '#5c3424';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x - w * 0.12, baseY + 2);
  c.lineTo(x - w * 0.08, baseY - h * 0.24);
  c.lineTo(x + w * 0.08, baseY - h * 0.24);
  c.lineTo(x + w * 0.12, baseY + 2);
  c.closePath();
  c.fill();
  c.stroke();

  // 4 lapis ranting beralur melengkung
  const tiers = [
    { yBot: baseY - h * 0.14, yTop: baseY - h * 0.48, halfW: w * 0.56 },
    { yBot: baseY - h * 0.36, yTop: baseY - h * 0.68, halfW: w * 0.46 },
    { yBot: baseY - h * 0.56, yTop: baseY - h * 0.86, halfW: w * 0.35 },
    { yBot: baseY - h * 0.74, yTop: baseY - h, halfW: w * 0.24 },
  ];

  for (const t of tiers) {
    const midY = (t.yBot + t.yTop) * 0.5;
    // Siluet dasar gelap
    c.fillStyle = shadeCol;
    c.beginPath();
    c.moveTo(x, t.yTop);
    c.quadraticCurveTo(x - t.halfW * 0.42, midY, x - t.halfW, t.yBot);
    c.quadraticCurveTo(x - t.halfW * 0.55, t.yBot + 4, x - t.halfW * 0.28, t.yBot - 2);
    c.quadraticCurveTo(x, t.yBot + 6, x + t.halfW * 0.28, t.yBot - 2);
    c.quadraticCurveTo(x + t.halfW * 0.55, t.yBot + 4, x + t.halfW, t.yBot);
    c.quadraticCurveTo(x + t.halfW * 0.42, midY, x, t.yTop);
    c.closePath();
    c.fill();

    // Lapisan tengah hijau zamrud
    c.fillStyle = midCol;
    c.beginPath();
    c.moveTo(x, t.yTop + 1);
    c.quadraticCurveTo(x - t.halfW * 0.12, midY, x - t.halfW * 0.34, t.yBot - 2);
    c.quadraticCurveTo(x + t.halfW * 0.18, t.yBot + 4, x + t.halfW * 0.88, t.yBot - 1);
    c.quadraticCurveTo(x + t.halfW * 0.36, midY, x, t.yTop + 1);
    c.closePath();
    c.fill();

    // Sorotan hangat sinar matahari di sisi kanan ranting
    c.fillStyle = litCol;
    c.beginPath();
    c.moveTo(x + 1, t.yTop + 2);
    c.quadraticCurveTo(x + t.halfW * 0.26, midY, x + t.halfW * 0.82, t.yBot - 3);
    c.quadraticCurveTo(x + t.halfW * 0.45, t.yBot - 5, x + t.halfW * 0.16, midY + 3);
    c.closePath();
    c.fill();

    // Kontur rapi
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.45;
    c.beginPath();
    c.moveTo(x, t.yTop);
    c.quadraticCurveTo(x - t.halfW * 0.42, midY, x - t.halfW, t.yBot);
    c.quadraticCurveTo(x, t.yBot + 5, x + t.halfW, t.yBot);
    c.quadraticCurveTo(x + t.halfW * 0.42, midY, x, t.yTop);
    c.stroke();
  }
  c.restore();
}

/** Pohon ek berkanopi rumpun daun berlapis dengan cabang & cahaya mentari */
function drawStorybookOak(
  c: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  darkLeaf = '#1b5a3b',
  midLeaf = '#369452',
  litLeaf = '#7cd162',
): void {
  const r = h * 0.31;
  c.save();
  // Batang & percabangan
  c.fillStyle = '#5e3422';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - r * 0.28, baseY + 2);
  c.quadraticCurveTo(x - r * 0.14, baseY - h * 0.28, x - r * 0.16, baseY - h * 0.48);
  c.lineTo(x + r * 0.16, baseY - h * 0.48);
  c.quadraticCurveTo(x + r * 0.14, baseY - h * 0.28, x + r * 0.28, baseY + 2);
  c.closePath();
  c.fill();
  c.stroke();

  const cy = baseY - h * 0.62;
  const lobes: Array<[number, number, number]> = [
    [-r * 0.72, r * 0.16, r * 0.62],
    [r * 0.74, r * 0.14, r * 0.6],
    [-r * 0.36, -r * 0.38, r * 0.66],
    [r * 0.38, -r * 0.36, r * 0.64],
    [0, -r * 0.52, r * 0.68],
    [0, r * 0.12, r * 0.68],
  ];

  // Bayangan bawah tajuk
  c.fillStyle = darkLeaf;
  for (const [lx, ly, lr] of lobes) {
    c.beginPath();
    c.arc(x + lx, cy + ly + 3, lr, 0, Math.PI * 2);
    c.fill();
  }
  // Daun tengah
  c.fillStyle = midLeaf;
  for (const [lx, ly, lr] of lobes) {
    c.beginPath();
    c.arc(x + lx + 2, cy + ly - 2, lr * 0.88, 0, Math.PI * 2);
    c.fill();
  }
  // Sorotan puncak daun tersinari mentari
  c.fillStyle = litLeaf;
  for (const [lx, ly, lr] of lobes.slice(1, 5)) {
    c.beginPath();
    c.arc(x + lx + lr * 0.16, cy + ly - lr * 0.24, lr * 0.56, 0, Math.PI * 2);
    c.fill();
  }

  // Kontur lengkung luar kanopi
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.5;
  for (const [lx, ly, lr] of lobes.slice(0, 5)) {
    c.beginPath();
    c.arc(x + lx, cy + ly, lr, Math.PI * 0.95, Math.PI * 2.15);
    c.stroke();
  }
  c.restore();
}

/** Jembatan viaduk batu melengkung bergaya Smaragdia di lembah luar */
function drawStoneViaduct(
  c: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  deckY: number,
  pierBotY: number,
  arches: number,
): void {
  const span = (x1 - x0) / arches;
  const archR = span * 0.36;
  const archSpringY = deckY + 18 + archR;

  c.save();
  // Badan utama jembatan batu krem hangat
  const bodyG = c.createLinearGradient(0, deckY, 0, pierBotY);
  bodyG.addColorStop(0, '#e8d9bd');
  bodyG.addColorStop(0.5, '#cbb593');
  bodyG.addColorStop(1, '#8c7d6d');

  c.fillStyle = bodyG;
  c.beginPath();
  c.moveTo(x0, deckY);
  c.lineTo(x1, deckY);
  c.lineTo(x1, pierBotY);
  for (let i = arches - 1; i >= 0; i--) {
    const cx = x0 + (i + 0.5) * span;
    c.lineTo(cx + archR, pierBotY);
    c.lineTo(cx + archR, archSpringY);
    c.arc(cx, archSpringY, archR, 0, Math.PI, true);
    c.lineTo(cx - archR, pierBotY);
  }
  c.lineTo(x0, pierBotY);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(36, 24, 52, 0.55)';
  c.lineWidth = 1.5;
  c.stroke();

  // Bayangan rongga lengkungan bagian dalam (ketebalan 3D jembatan!)
  for (let i = 0; i < arches; i++) {
    const cx = x0 + (i + 0.5) * span;
    c.fillStyle = 'rgba(46, 56, 78, 0.32)';
    c.beginPath();
    c.arc(cx + 3, archSpringY + 2, archR, Math.PI * 1.04, Math.PI * 1.94);
    c.arc(cx, archSpringY, archR - 4, Math.PI * 1.94, Math.PI * 1.04, true);
    c.closePath();
    c.fill();

    // Batu kunci (keystone) tiap lengkungan
    c.fillStyle = '#f5ead2';
    c.fillRect(cx - 3.5, archSpringY - archR - 5, 7, 7);
    c.strokeStyle = 'rgba(36, 24, 52, 0.45)';
    c.lineWidth = 1;
    c.strokeRect(cx - 3.5, archSpringY - archR - 5, 7, 7);
  }

  // Parapet rel & pagar batu atas
  c.fillStyle = '#f5ead2';
  c.fillRect(x0 - 2, deckY - 6, x1 - x0 + 4, 8);
  c.strokeStyle = 'rgba(36, 24, 52, 0.6)';
  c.lineWidth = 1.4;
  c.strokeRect(x0 - 2, deckY - 6, x1 - x0 + 4, 8);

  // Tiang parapet kecil berkala
  for (let i = 0; i <= arches * 2; i++) {
    const px = x0 + (i / (arches * 2)) * (x1 - x0);
    c.fillStyle = '#fff5df';
    c.fillRect(px - 2.2, deckY - 10, 4.4, 5);
  }
  c.restore();
}

/** Menara kincir angin kayu & batu Smaragdia (poros baling-baling untuk animasi 60 FPS) */
function drawWindmillTower(
  c: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  scale: number,
): void {
  const s = scale;
  c.save();
  c.translate(hubX, hubY);

  // Bayangan menara ke rumput
  c.fillStyle = 'rgba(20, 48, 34, 0.34)';
  c.beginPath();
  c.ellipse(12 * s, 96 * s, 38 * s, 10 * s, 0, 0, Math.PI * 2);
  c.fill();

  // Pondasi batu sungai bawah
  const stoneG = c.createLinearGradient(-30 * s, 56 * s, 30 * s, 96 * s);
  stoneG.addColorStop(0, '#cfc3ae');
  stoneG.addColorStop(0.6, '#a99b86');
  stoneG.addColorStop(1, '#796d5e');
  drawPoly(
    c,
    [
      [-28 * s, 96 * s],
      [-22 * s, 54 * s],
      [22 * s, 54 * s],
      [28 * s, 96 * s],
    ],
    stoneG,
    ARENA_INK,
    1.8,
  );

  // Badan menara kayu runcing berlapis sirap
  const woodG = c.createLinearGradient(-22 * s, 0, 22 * s, 0);
  woodG.addColorStop(0, '#e5b884');
  woodG.addColorStop(0.55, '#c2834b');
  woodG.addColorStop(1, '#7e4827');
  drawPoly(
    c,
    [
      [-22 * s, 55 * s],
      [-15 * s, -4 * s],
      [15 * s, -4 * s],
      [22 * s, 55 * s],
    ],
    woodG,
    ARENA_INK,
    1.8,
  );

  // Palang kayu silang (timber framing)
  c.strokeStyle = '#5a2f1c';
  c.lineWidth = Math.max(1.5, 2.2 * s);
  c.beginPath();
  c.moveTo(-18 * s, 26 * s);
  c.lineTo(18 * s, 26 * s);
  c.moveTo(-17 * s, 26 * s);
  c.lineTo(20 * s, 53 * s);
  c.moveTo(17 * s, 26 * s);
  c.lineTo(-20 * s, 53 * s);
  c.stroke();

  // Pintu lengkung ek + jendela kecil bercahaya hangat
  c.fillStyle = '#4a2417';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 82 * s, 7.5 * s, Math.PI, 0);
  c.lineTo(7.5 * s, 95 * s);
  c.lineTo(-7.5 * s, 95 * s);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffe99c';
  c.beginPath();
  c.roundRect(-5.5 * s, 32 * s, 11 * s, 13 * s, 3 * s);
  c.fill();
  c.stroke();

  // Atap kubah kerucut genteng terakota
  const roofG = c.createLinearGradient(-22 * s, -34 * s, 22 * s, -2 * s);
  roofG.addColorStop(0, '#e26a48');
  roofG.addColorStop(0.55, '#b63c2e');
  roofG.addColorStop(1, '#6f1f24');
  drawPoly(
    c,
    [
      [-21 * s, -2 * s],
      [0, -34 * s],
      [21 * s, -2 * s],
    ],
    roofG,
    ARENA_INK,
    1.8,
  );
  // Garis sirap atap
  c.strokeStyle = 'rgba(255, 224, 178, 0.38)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-13 * s, -12 * s);
  c.lineTo(13 * s, -12 * s);
  c.moveTo(-7 * s, -22 * s);
  c.lineTo(7 * s, -22 * s);
  c.stroke();

  // Penunjuk arah angin emas di puncak atap
  c.strokeStyle = '#f5ca5b';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(0, -34 * s);
  c.lineTo(0, -44 * s);
  c.moveTo(-6 * s, -41 * s);
  c.lineTo(6 * s, -41 * s);
  c.stroke();

  // Rumah poros besi di pusat baling-baling
  c.fillStyle = '#2d1c2e';
  c.strokeStyle = '#f2c762';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(0, 0, 5.5 * s, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Baling-baling kincir angin berkisi kayu yang berputar halus 60 FPS */
function drawWindmillSails(
  c: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  scale: number,
  rot: number,
): void {
  const s = scale;
  const armLen = 58 * s;
  const sailW = 14.5 * s;
  c.save();
  c.translate(hubX, hubY);
  c.rotate(rot);

  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);

    // Kain layar kisi krem hangat
    const sailG = c.createLinearGradient(0, -14 * s, sailW, -armLen);
    sailG.addColorStop(0, '#fff7df');
    sailG.addColorStop(1, '#e8cfa4');
    c.fillStyle = sailG;
    c.strokeStyle = '#5e3522';
    c.lineWidth = 1.4;
    c.beginPath();
    c.rect(2.5 * s, -armLen, sailW, armLen - 12 * s);
    c.fill();
    c.stroke();

    // Kisi-kisi bilah kayu layar
    c.strokeStyle = 'rgba(92, 50, 30, 0.62)';
    c.lineWidth = 1;
    for (let k = 1; k <= 5; k++) {
      const ly = -12 * s - ((armLen - 12 * s) * k) / 6;
      c.beginPath();
      c.moveTo(2.5 * s, ly);
      c.lineTo(2.5 * s + sailW, ly);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(2.5 * s + sailW * 0.5, -12 * s);
    c.lineTo(2.5 * s + sailW * 0.5, -armLen);
    c.stroke();

    // Lengan kayu utama baling-baling
    c.strokeStyle = ARENA_INK;
    c.lineWidth = Math.max(2.6, 3.6 * s);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -armLen - 3 * s);
    c.stroke();
    c.strokeStyle = '#9c5a32';
    c.lineWidth = Math.max(1.4, 2 * s);
    c.stroke();
    c.restore();
  }

  // Tutup poros kuningan
  c.fillStyle = '#f2c762';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, 5.2 * s, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Gugusan menara kastil dongeng Smaragdia di perbukitan jauh */
function drawDistantCastleTurrets(
  c: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  roofLight = '#2d9b7c',
  roofDark = '#17594c',
  pennantCol = '#d93848',
): Array<{ x: number; y: number }> {
  const s = scale;
  const flagTips: Array<{ x: number; y: number }> = [];
  c.save();
  c.translate(baseX, baseY);

  // Dinding benteng penghubung + gerigi crenellations
  const wallG = c.createLinearGradient(-46 * s, -40 * s, 46 * s, 0);
  wallG.addColorStop(0, '#f5ebd6');
  wallG.addColorStop(1, '#c7b59a');
  c.fillStyle = wallG;
  c.strokeStyle = 'rgba(34, 22, 52, 0.55)';
  c.lineWidth = 1.4;
  c.fillRect(-44 * s, -34 * s, 88 * s, 38 * s);
  c.strokeRect(-44 * s, -34 * s, 88 * s, 38 * s);

  for (let i = -3; i <= 3; i++) {
    c.fillStyle = '#f9f0dc';
    c.fillRect(i * 11 * s - 3.5 * s, -40 * s, 7 * s, 7 * s);
  }

  const drawTurret = (tx: number, tw: number, th: number, spireH: number, hasFlag: boolean) => {
    const tg = c.createLinearGradient(tx - tw * 0.5, 0, tx + tw * 0.5, 0);
    tg.addColorStop(0, '#fcf4e3');
    tg.addColorStop(0.65, '#dfd0b4');
    tg.addColorStop(1, '#ac9b83');
    c.fillStyle = tg;
    c.strokeStyle = 'rgba(34, 22, 52, 0.62)';
    c.lineWidth = 1.5;
    c.fillRect(tx - tw * 0.5, -th, tw, th + 6 * s);
    c.strokeRect(tx - tw * 0.5, -th, tw, th + 6 * s);

    // Balkon menara
    c.fillStyle = '#efe2c7';
    c.fillRect(tx - tw * 0.62, -th - 5 * s, tw * 1.24, 7 * s);
    c.strokeRect(tx - tw * 0.62, -th - 5 * s, tw * 1.24, 7 * s);

    // Atap kerucut runcing zamrud
    const rg = c.createLinearGradient(tx - tw * 0.7, -th - spireH, tx + tw * 0.7, -th);
    rg.addColorStop(0, roofLight);
    rg.addColorStop(1, roofDark);
    drawPoly(
      c,
      [
        [tx - tw * 0.68, -th - 4 * s],
        [tx, -th - spireH],
        [tx + tw * 0.68, -th - 4 * s],
      ],
      rg,
      'rgba(27, 14, 42, 0.72)',
      1.5,
    );

    // Jendela lancet kecil
    c.fillStyle = '#2d2342';
    c.beginPath();
    c.arc(tx, -th * 0.62, tw * 0.16, Math.PI, 0);
    c.lineTo(tx + tw * 0.16, -th * 0.44);
    c.lineTo(tx - tw * 0.16, -th * 0.44);
    c.closePath();
    c.fill();

    // Tiang & panji emas
    if (hasFlag) {
      const tipX = tx;
      const tipY = -th - spireH - 12 * s;
      c.strokeStyle = '#f2c85b';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(tx, -th - spireH);
      c.lineTo(tipX, tipY);
      c.stroke();

      drawPoly(
        c,
        [
          [tipX, tipY],
          [tipX + 15 * s, tipY + 3.5 * s],
          [tipX, tipY + 7.5 * s],
        ],
        pennantCol,
        'rgba(27, 14, 42, 0.5)',
        1,
      );
      flagTips.push({ x: baseX + tipX, y: baseY + tipY });
    }
  };

  drawTurret(-38 * s, 22 * s, 60 * s, 32 * s, true);
  drawTurret(38 * s, 22 * s, 56 * s, 30 * s, true);
  drawTurret(0, 28 * s, 84 * s, 44 * s, true);
  drawTurret(-18 * s, 16 * s, 46 * s, 24 * s, false);
  drawTurret(19 * s, 16 * s, 48 * s, 25 * s, false);

  c.restore();
  return flagTips;
}

/** Paku keling kuningan / besi 3D berderet */
function drawRivetLine(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  count: number,
  r = 2.4,
  bodyCol = '#2a1c30',
  hiCol = '#f7e1a8',
): void {
  c.save();
  for (let i = 0; i <= count; i++) {
    const u = count === 0 ? 0.5 : i / count;
    const rx = x0 + (x1 - x0) * u;
    const ry = y0 + (y1 - y0) * u;
    c.fillStyle = bodyCol;
    c.beginPath();
    c.arc(rx, ry, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = hiCol;
    c.beginPath();
    c.arc(rx - r * 0.3, ry - r * 0.3, Math.max(0.7, r * 0.36), 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Dekorasi batu kunci & jari-jari kipas kaca lengkung atas jendela */
function drawWindowArchCrownAccent(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  w: WindowSpec,
  spokeColor: string,
  keystoneFill: string,
  stainedTint?: string,
): void {
  const archV = w.vTop - (w.vTop - w.vBot) * 0.24;
  const uMid = (w.u0 + w.u1) * 0.5;
  const pCenter = wallPt(uMid, archV);
  const pPeak = wallPt(uMid, w.vTop);
  const pL = wallPt(w.u0, archV);
  const pR = wallPt(w.u1, archV);

  c.save();
  // Kaca patri lembut pada lengkung puncak (opsional)
  if (stainedTint) {
    c.save();
    c.beginPath();
    tracePerspectiveArchPath(c, wallPt, w.u0, w.u1, archV, w.vTop);
    c.fillStyle = stainedTint;
    c.fill();
    c.restore();
  }

  // Jari-jari kipas lengkung (fanlight spokes)
  c.strokeStyle = spokeColor;
  c.lineWidth = 1.9;
  for (const frac of [0.18, 0.36, 0.5, 0.64, 0.82]) {
    const u = w.u0 + (w.u1 - w.u0) * frac;
    const arcH = Math.sin(frac * Math.PI);
    const pt = wallPt(u, archV + (w.vTop - archV) * arcH * 0.96);
    c.beginPath();
    c.moveTo(pCenter.x, pCenter.y);
    c.lineTo(pt.x, pt.y);
    c.stroke();
  }

  // Lengkungan cincin dalam kecil
  c.beginPath();
  c.moveTo(pL.x + (pCenter.x - pL.x) * 0.45, pL.y + (pCenter.y - pL.y) * 0.45);
  c.quadraticCurveTo(
    pPeak.x,
    pCenter.y - (pCenter.y - pPeak.y) * 0.55,
    pR.x + (pCenter.x - pR.x) * 0.45,
    pR.y + (pCenter.y - pR.y) * 0.45,
  );
  c.stroke();

  // Batu kunci (keystone) berukir di puncak lengkung
  const kW = Math.max(9, Math.abs(pR.x - pL.x) * 0.11);
  const kH = Math.max(13, Math.abs(pCenter.y - pPeak.y) * 0.38);
  drawPoly(
    c,
    [
      [pPeak.x - kW * 0.62, pPeak.y - kH * 0.45],
      [pPeak.x + kW * 0.62, pPeak.y - kH * 0.45],
      [pPeak.x + kW * 0.42, pPeak.y + kH * 0.55],
      [pPeak.x - kW * 0.42, pPeak.y + kH * 0.55],
    ],
    keystoneFill,
    ARENA_INK,
    2,
  );
  c.restore();
}

/** Garis pipa uap tembaga/kuningan metalik dengan flens baut */
function drawCopperPipeSegment(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  baseCol = '#b56338',
  hiCol = '#f7be7e',
  shadeCol = '#5a2818',
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  c.save();
  // Bayangan jatuh ke dinding belakang
  c.strokeStyle = 'rgba(14, 6, 24, 0.34)';
  c.lineWidth = thickness + 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x0 + 4, y0 + 5);
  c.lineTo(x1 + 4, y1 + 5);
  c.stroke();

  // Kontur luar tinta
  c.strokeStyle = ARENA_INK;
  c.lineWidth = thickness + 4;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();

  // Badan logam bergradasi silindris
  const g = c.createLinearGradient(
    x0 - nx * thickness * 0.5,
    y0 - ny * thickness * 0.5,
    x0 + nx * thickness * 0.5,
    y0 + ny * thickness * 0.5,
  );
  g.addColorStop(0, shadeCol);
  g.addColorStop(0.32, hiCol);
  g.addColorStop(0.62, baseCol);
  g.addColorStop(1, shadeCol);
  c.strokeStyle = g;
  c.lineWidth = thickness;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();

  // Flens baut di ujung & tengah pipa
  for (const frac of [0.15, 0.5, 0.85]) {
    const fx = x0 + dx * frac;
    const fy = y0 + dy * frac;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(fx - nx * (thickness * 0.65), fy - ny * (thickness * 0.65));
    c.lineTo(fx + nx * (thickness * 0.65), fy + ny * (thickness * 0.65));
    c.stroke();
    c.strokeStyle = '#e5b655';
    c.lineWidth = 2.6;
    c.stroke();
  }
  c.restore();
}

/** Roda katup uap kuningan berjari-jari merah */
function drawSteamValveWheel(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = 'rgba(12, 5, 22, 0.34)';
  c.beginPath();
  c.arc(3, 4, r + 1.5, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = ARENA_INK;
  c.lineWidth = 5.4;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = '#c8343c';
  c.lineWidth = 3.2;
  c.stroke();

  // Jari-jari katup
  c.strokeStyle = '#d9484e';
  c.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    c.beginPath();
    c.moveTo(-Math.cos(a) * (r - 1), -Math.sin(a) * (r - 1));
    c.lineTo(Math.cos(a) * (r - 1), Math.sin(a) * (r - 1));
    c.stroke();
  }

  // Mur kuningan pusat
  c.fillStyle = '#f2c762';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Pengukur tekanan uap kuningan (jarum dinamis dilukis pada drawDynamicLife) */
function drawPressureGaugeBody(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  c.save();
  c.translate(cx, cy);
  // Bayangan jatuh
  c.fillStyle = 'rgba(14, 6, 22, 0.35)';
  c.beginPath();
  c.arc(3, 4, r + 3, 0, Math.PI * 2);
  c.fill();

  // Casing kuningan berbevel
  const bg = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r + 3);
  bg.addColorStop(0, '#ffe699');
  bg.addColorStop(0.6, '#d49a38');
  bg.addColorStop(1, '#6f4216');
  c.fillStyle = bg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, r + 3, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Muka dial gading hangat
  c.fillStyle = '#fdf4dc';
  c.beginPath();
  c.arc(0, 0, r - 1, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Zona bahaya tekanan merah di sisi kanan atas
  c.strokeStyle = '#d4363e';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, r * 0.72, -Math.PI * 0.3, Math.PI * 0.16);
  c.stroke();

  // Garis skala kecil
  c.strokeStyle = '#3a2224';
  c.lineWidth = 1.2;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
    c.lineTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84);
    c.stroke();
  }

  // Kilau kaca tipis
  c.fillStyle = 'rgba(255, 255, 255, 0.45)';
  c.beginPath();
  c.ellipse(-r * 0.28, -r * 0.32, r * 0.34, r * 0.16, -0.55, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Kotak kargo kayu 3D perspektif dengan sabuk besi & stensil */
function drawPerspectiveCargoCrate(
  c: CanvasRenderingContext2D,
  cam: ArenaCamera,
  wx: number,
  wy: number,
  wz: number,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  stencil?: string,
): void {
  // Bayangan kontak lantai
  if (wy <= 1) {
    drawQuad3D(
      c,
      cam,
      [
        [wx - sizeX * 0.58, 0, wz - sizeZ * 0.58],
        [wx + sizeX * 0.72, 0, wz - sizeZ * 0.52],
        [wx + sizeX * 0.72, 0, wz + sizeZ * 0.62],
        [wx - sizeX * 0.52, 0, wz + sizeZ * 0.58],
      ],
      'rgba(14, 6, 24, 0.42)',
      null,
    );
  }

  const x0 = wx - sizeX * 0.5;
  const x1 = wx + sizeX * 0.5;
  const y0 = wy;
  const y1 = wy + sizeY;
  const z0 = wz - sizeZ * 0.5;
  const z1 = wz + sizeZ * 0.5;

  // Sisi kanan (terbayang)
  drawQuad3D(
    c,
    cam,
    [
      [x1, y0, z0],
      [x1, y0, z1],
      [x1, y1, z1],
      [x1, y1, z0],
    ],
    '#7c4828',
    ARENA_INK,
    2,
  );
  // Palang silang sisi kanan
  const r0 = cam.proj(x1, y0 + sizeY * 0.12, z0 + sizeZ * 0.12);
  const r1 = cam.proj(x1, y1 - sizeY * 0.12, z1 - sizeZ * 0.12);
  c.strokeStyle = '#5a3019';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(r0.x, r0.y);
  c.lineTo(r1.x, r1.y);
  c.stroke();

  // Sisi depan (terang hangat)
  drawQuad3D(
    c,
    cam,
    [
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y1, z0],
      [x0, y1, z0],
    ],
    '#ba7b46',
    ARENA_INK,
    2.2,
  );
  // Bilah papan horizontal sisi depan
  c.strokeStyle = '#6c3b1e';
  c.lineWidth = 1.4;
  for (const frac of [0.33, 0.66]) {
    const a = cam.proj(x0, y0 + sizeY * frac, z0);
    const b = cam.proj(x1, y0 + sizeY * frac, z0);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  // Rangka diagonal depan
  const d0 = cam.proj(x0 + sizeX * 0.1, y0 + sizeY * 0.1, z0);
  const d1 = cam.proj(x1 - sizeX * 0.1, y1 - sizeY * 0.1, z0);
  c.strokeStyle = '#8d532b';
  c.lineWidth = 4.5;
  c.beginPath();
  c.moveTo(d0.x, d0.y);
  c.lineTo(d1.x, d1.y);
  c.stroke();

  // Sabuk sudut besi gelap pada muka depan
  const fBL = cam.proj(x0, y0, z0);
  const fBR = cam.proj(x1, y0, z0);
  const fTR = cam.proj(x1, y1, z0);
  const fTL = cam.proj(x0, y1, z0);
  c.strokeStyle = '#362634';
  c.lineWidth = 4;
  c.strokeRect(
    Math.min(fTL.x, fBL.x) + 2,
    Math.min(fTL.y, fTR.y) + 2,
    Math.abs(fTR.x - fTL.x) - 4,
    Math.abs(fBL.y - fTL.y) - 4,
  );

  // Tutup atas (paling terang terkena sinar jendela)
  drawQuad3D(
    c,
    cam,
    [
      [x0, y1, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x0, y1, z1],
    ],
    '#dca064',
    ARENA_INK,
    2.2,
  );
  // Garis bilah papan atas
  const tMid0 = cam.proj(x0, y1, wz);
  const tMid1 = cam.proj(x1, y1, wz);
  c.strokeStyle = '#996030';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(tMid0.x, tMid0.y);
  c.lineTo(tMid1.x, tMid1.y);
  c.stroke();

  if (stencil) {
    const mid = cam.proj(wx, wy + sizeY * 0.52, z0);
    c.save();
    c.fillStyle = '#331a16';
    c.font = `700 ${Math.max(8, Math.round(11 * mid.s))}px "Fredoka", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(stencil, mid.x, mid.y);
    c.restore();
  }
}

/** Helper lokasi poros kincir angin Smaragdia agar sinkron antara Layer 2 & DynamicLife */
function getIronbarkWindmillAnchor(cam: ArenaCamera): { x: number; y: number; scale: number } {
  const { leftWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
  const winCenter = leftWallPoint(0.54, 0.37);
  const scale = Math.max(0.62, Math.min(1.05, cam.height / 760));
  return {
    x: winCenter.x + 8,
    y: winCenter.y - 6,
    scale,
  };
}

/** Helper lokasi tungku perapian lokomotif & 3 gauge tekanan pada Layer 4 (sinkron dengan DynamicLife) */
function getIronbarkMidAnchors(cam: ArenaCamera): {
  fireboxX: number;
  fireboxY: number;
  fireboxW: number;
  fireboxH: number;
  reliefValveX: number;
  reliefValveY: number;
  gauges: Array<{ x: number; y: number; r: number; phase: number }>;
  wallGearX: number;
  wallGearY: number;
  wallGearR: number;
} {
  const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
  const fbBase = leftWallPoint(0.91, 0.0);
  const fbTop = leftWallPoint(0.91, 0.25);
  const fbH = Math.max(66, fbBase.y - fbTop.y);
  const fbW = fbH * 0.64;

  const g1 = leftWallPoint(0.43, 0.285);
  const g2 = leftWallPoint(0.66, 0.295);
  const g3 = rightWallPoint(0.055, 0.245);
  const gearPt = rightWallPoint(0.062, 0.375);

  return {
    fireboxX: fbBase.x,
    fireboxY: fbBase.y - fbH * 0.34,
    fireboxW: fbW * 0.56,
    fireboxH: fbH * 0.34,
    reliefValveX: fbBase.x + fbW * 0.38,
    reliefValveY: fbTop.y - fbH * 0.26,
    gauges: [
      { x: g1.x + 2, y: g1.y, r: Math.max(10, 14 * g1.s), phase: 0.4 },
      { x: g2.x + 2, y: g2.y, r: Math.max(9.5, 13.5 * g2.s), phase: 1.9 },
      { x: g3.x + 4, y: g3.y, r: Math.max(10, 14 * g3.s), phase: 3.4 },
    ],
    wallGearX: gearPt.x,
    wallGearY: gearPt.y,
    wallGearR: Math.max(22, 38 * gearPt.s),
  };
}

// ============================================================================
// ISTANA 1: `quad_sentinel` - Depo Lokomotif Mahoni Ironbark (Smaragdia)
// ============================================================================

const quad_sentinel: ArenaPainter6Layer = {
  // ---- LAPISAN 1: LANGIT PAGI SMARAGDIA & AWAN VOLUMETRIK (1.00x) ----
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyBot = cam.floorHorizonY + 90;

    const skyG = c.createLinearGradient(0, -24, 0, skyBot);
    skyG.addColorStop(0, '#409ce6');
    skyG.addColorStop(0.36, '#76cbf7');
    skyG.addColorStop(0.72, '#d5f2e8');
    skyG.addColorStop(0.92, '#fff0c4');
    skyG.addColorStop(1, '#ffd994');
    c.fillStyle = skyG;
    c.fillRect(-68, -28, w + 136, skyBot + 40);

    // Matahari pagi hangat di kuadran kiri-atas
    const sunX = w * 0.24;
    const sunY = Math.max(52, cam.height * 0.14);
    drawRadialGlow(c, sunX, sunY, 12, 210, 'rgba(255, 246, 198, 0.72)', 'rgba(255, 232, 152, 0)');
    drawRadialGlow(c, sunX, sunY, 6, 86, 'rgba(255, 252, 224, 0.94)', 'rgba(255, 236, 166, 0)');

    // Sinar matahari kipas lembut di langit jauh
    c.save();
    for (let i = 0; i < 8; i++) {
      const a = -0.3 + i * 0.34;
      const len = 260;
      const g = c.createLinearGradient(sunX, sunY, sunX + Math.cos(a) * len, sunY + Math.sin(a) * len);
      g.addColorStop(0, 'rgba(255, 248, 206, 0.22)');
      g.addColorStop(1, 'rgba(255, 248, 206, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(sunX, sunY);
      c.lineTo(sunX + Math.cos(a - 0.08) * len, sunY + Math.sin(a - 0.08) * len);
      c.lineTo(sunX + Math.cos(a + 0.08) * len, sunY + Math.sin(a + 0.08) * len);
      c.closePath();
      c.fill();
    }
    c.restore();

    // Inti cakram matahari
    c.fillStyle = '#fffdf0';
    c.beginPath();
    c.arc(sunX, sunY, 22, 0, Math.PI * 2);
    c.fill();

    // Pita awan cirrus tinggi
    c.save();
    c.fillStyle = 'rgba(255, 252, 240, 0.38)';
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.12 + i * 0.26);
      const cy = 42 + (i % 2) * 24;
      c.beginPath();
      c.ellipse(cx, cy, 88, 9, -0.05, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 5 awan buku cerita volumetrik kaya cahaya hangat & bayangan ungu sejuk
    drawVolumetricCloud(c, w * 0.14, cam.height * 0.17, 1.05);
    drawVolumetricCloud(c, w * 0.39, cam.height * 0.13, 1.18);
    drawVolumetricCloud(c, w * 0.58, cam.height * 0.18, 0.96);
    drawVolumetricCloud(c, w * 0.78, cam.height * 0.14, 1.08);
    drawVolumetricCloud(c, w * 0.96, cam.height * 0.19, 0.9);

    // Kawanan burung walet kecil melintas di balik jendela
    drawSkyBirds(c, w * 0.44, cam.height * 0.21, 0.95);
    drawSkyBirds(c, w * 0.67, cam.height * 0.15, 0.78);
  },

  // ---- LAPISAN 2: PEMANDANGAN LEMBAH ZAMRUD SMARAGDIA DI BALIK JENDELA (0.72x) ----
  paintNearVista(c, cam) {
    const w = cam.width;
    const base = cam.floorHorizonY + 84;
    const horizon = cam.floorHorizonY - 72;

    // 1. Punggung pegunungan zamrud berkabut jauh
    const farMtnG = c.createLinearGradient(0, horizon - 55, 0, horizon + 65);
    farMtnG.addColorStop(0, '#78beaf');
    farMtnG.addColorStop(0.55, '#549d8d');
    farMtnG.addColorStop(1, '#3b7b72');
    c.fillStyle = farMtnG;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 12);
    c.quadraticCurveTo(w * 0.08, horizon - 38, w * 0.22, horizon - 12);
    c.quadraticCurveTo(w * 0.36, horizon - 48, w * 0.51, horizon - 14);
    c.quadraticCurveTo(w * 0.66, horizon - 56, w * 0.80, horizon - 18);
    c.quadraticCurveTo(w * 0.94, horizon - 44, w + 50, horizon - 6);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Pita sorotan puncak gunung terkena sinar pagi
    c.strokeStyle = 'rgba(218, 248, 224, 0.58)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-40, horizon + 10);
    c.quadraticCurveTo(w * 0.08, horizon - 38, w * 0.22, horizon - 12);
    c.quadraticCurveTo(w * 0.36, horizon - 48, w * 0.51, horizon - 14);
    c.quadraticCurveTo(w * 0.66, horizon - 56, w * 0.80, horizon - 18);
    c.stroke();

    // Kabut atmosfer lembah lembut
    const mistG = c.createLinearGradient(0, horizon - 8, 0, horizon + 44);
    mistG.addColorStop(0, 'rgba(246, 250, 228, 0.42)');
    mistG.addColorStop(1, 'rgba(246, 250, 228, 0)');
    c.fillStyle = mistG;
    c.fillRect(-50, horizon - 8, w + 100, 56);

    // 2. Gugusan menara kastil mainan Smaragdia di bukit timur (tampak melalui Jendela #3!)
    const { leftWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const win3Mid = leftWallPoint(0.76, 0.37);
    drawDistantCastleTurrets(
      c,
      win3Mid.x + 12,
      win3Mid.y + 42,
      Math.max(0.58, Math.min(0.95, cam.height / 760)),
      '#39a684',
      '#1a5e4e',
      '#e2444d',
    );

    // 3. Perbukitan tengah zamrud berlapis
    const midHillG = c.createLinearGradient(0, horizon + 10, 0, base);
    midHillG.addColorStop(0, '#5ec468');
    midHillG.addColorStop(0.45, '#3b9a4f');
    midHillG.addColorStop(1, '#246d3d');
    c.fillStyle = midHillG;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 34);
    c.bezierCurveTo(w * 0.16, horizon + 2, w * 0.34, horizon + 44, w * 0.54, horizon + 18);
    c.bezierCurveTo(w * 0.74, horizon - 6, w * 0.88, horizon + 32, w + 50, horizon + 10);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Garis cahaya puncak bukit tengah
    c.strokeStyle = '#9fe879';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-48, horizon + 34);
    c.bezierCurveTo(w * 0.16, horizon + 2, w * 0.34, horizon + 44, w * 0.54, horizon + 18);
    c.bezierCurveTo(w * 0.74, horizon - 6, w * 0.88, horizon + 32, w + 48, horizon + 10);
    c.stroke();

    // 4. Jembatan Viaduk Batu 7 lengkung melintasi lembah Smaragdia (tampak melalui Jendela #1 & #2)
    drawStoneViaduct(c, w * 0.04, w * 0.68, horizon + 38, horizon + 108, 7);

    // Jejak kepulan uap kecil kereta mini jauh di atas viaduk
    c.save();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = `rgba(255, 250, 240, ${0.58 - i * 0.12})`;
      c.beginPath();
      c.arc(w * 0.26 - i * 16, horizon + 22 - i * 5, 6 + i * 3.5, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 5. Bukit latar depan penuh pepohonan & kincir angin kayu
    const nearHillG = c.createLinearGradient(0, horizon + 48, 0, base);
    nearHillG.addColorStop(0, '#49ad55');
    nearHillG.addColorStop(0.5, '#2d8244');
    nearHillG.addColorStop(1, '#1c5634');
    c.fillStyle = nearHillG;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 62);
    c.quadraticCurveTo(w * 0.18, horizon + 38, w * 0.38, horizon + 68);
    c.quadraticCurveTo(w * 0.58, horizon + 32, w * 0.82, horizon + 64);
    c.quadraticCurveTo(w * 0.94, horizon + 48, w + 50, horizon + 56);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Jalan setapak tanah kuning berkelok menuju bukit kincir
    c.strokeStyle = '#dfbe82';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w * 0.34, horizon + 115);
    c.quadraticCurveTo(w * 0.44, horizon + 78, w * 0.53, horizon + 58);
    c.stroke();

    // 6. Menara Kincir Angin Kayu & Batu Smaragdia (terbingkai sempurna di Jendela #2!)
    const mill = getIronbarkWindmillAnchor(cam);
    drawWindmillTower(c, mill.x, mill.y, mill.scale);

    // 7. Rumpun pohon ek & cemara buku cerita berlapis di sepanjang padang rumput
    const pinePositions: Array<[number, number, number]> = [
      [w * 0.06, horizon + 82, 54],
      [w * 0.11, horizon + 76, 46],
      [w * 0.25, horizon + 74, 48],
      [w * 0.37, horizon + 84, 52],
      [w * 0.57, horizon + 76, 50],
      [w * 0.65, horizon + 78, 56],
      [w * 0.72, horizon + 82, 44],
      [w * 0.89, horizon + 78, 52],
    ];
    for (const [tx, ty, th] of pinePositions) {
      drawStorybookPine(c, tx, ty, th);
    }

    const oakPositions: Array<[number, number, number]> = [
      [w * 0.16, horizon + 86, 56],
      [w * 0.29, horizon + 88, 50],
      [w * 0.46, horizon + 86, 48],
      [w * 0.61, horizon + 88, 52],
      [w * 0.82, horizon + 86, 54],
      [w * 0.96, horizon + 84, 50],
    ];
    for (const [ox, oy, oh] of oakPositions) {
      drawStorybookOak(c, ox, oy, oh);
    }

    // Semak bunga padang & pagar kayu dekat jendela bawah
    c.save();
    for (let i = 0; i < 24; i++) {
      const fx = -30 + (i / 23) * (w + 60);
      const fy = horizon + 98 + (i % 3) * 8;
      c.fillStyle = i % 2 === 0 ? '#246c3c' : '#358d4b';
      c.beginPath();
      c.arc(fx, fy, 18 + (i % 3) * 5, 0, Math.PI * 2);
      c.fill();
      if (i % 2 === 0) {
        c.fillStyle = i % 4 === 0 ? '#ffe169' : '#ff6b6b';
        c.beginPath();
        c.arc(fx - 4, fy - 4, 2.5, 0, Math.PI * 2);
        c.arc(fx + 6, fy - 1, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  },

  // ---- LAPISAN 3: DINDING SUDUT 2-TITIK DEPO LOKOMOTIF & RELUNG TAKHTA (0.42x) ----
  paintBackWall(c, cam) {
    const walls = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const { leftWallPoint, rightWallPoint } = walls;

    // 1. Dinding Kiri-Belakang: bata merah-mahoni Victoria
    const leftGrad = c.createLinearGradient(0, -18, cam.cornerX, cam.cornerFloorY);
    leftGrad.addColorStop(0, '#72342c');
    leftGrad.addColorStop(0.55, '#592524');
    leftGrad.addColorStop(1, '#3d191e');
    drawPoly(c, walls.leftPts, leftGrad, null);

    c.save();
    c.beginPath();
    c.moveTo(walls.leftPts[0][0], walls.leftPts[0][1]);
    for (let i = 1; i < walls.leftPts.length; i++) c.lineTo(walls.leftPts[i][0], walls.leftPts[i][1]);
    c.closePath();
    c.clip();
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      24,
      22,
      'rgba(24, 10, 18, 0.36)',
      'rgba(255, 198, 152, 0.09)',
      'rgba(22, 8, 16, 0.16)',
    );
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.182, 12, '#4a241f', '#341718', '#b8833e');

    // Lis mahkota kayu & besi tempa bagian atas dinding kiri
    const f0 = leftWallPoint(0, 0.52);
    const f1 = leftWallPoint(1, 0.55);
    const f2 = leftWallPoint(1, 0.61);
    const f3 = leftWallPoint(0, 0.58);
    drawPoly(
      c,
      [
        [f0.x, f0.y],
        [f1.x, f1.y],
        [f2.x, f2.y],
        [f3.x, f3.y],
      ],
      '#32181d',
      ARENA_INK,
      2.2,
    );
    drawRivetLine(c, f0.x, (f0.y + f3.y) * 0.5, f1.x, (f1.y + f2.y) * 0.5, 22, 2.2, '#1f101a', '#e8be6a');
    c.restore();

    // 2. Dinding Kanan-Belakang (Dinding Takhta Boss): bata mahoni gelap berkontras tinggi
    const rightGrad = c.createLinearGradient(cam.cornerX, -18, cam.width + 40, cam.cornerFloorY);
    rightGrad.addColorStop(0, '#3e1a21');
    rightGrad.addColorStop(0.55, '#2b1119');
    rightGrad.addColorStop(1, '#1d0b14');
    drawPoly(c, walls.rightPts, rightGrad, null);

    c.save();
    c.beginPath();
    c.moveTo(walls.rightPts[0][0], walls.rightPts[0][1]);
    for (let i = 1; i < walls.rightPts.length; i++) c.lineTo(walls.rightPts[i][0], walls.rightPts[i][1]);
    c.closePath();
    c.clip();
    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      24,
      16,
      'rgba(16, 6, 18, 0.42)',
      'rgba(220, 152, 118, 0.06)',
      'rgba(12, 4, 14, 0.22)',
    );
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.182, 9, '#34171a', '#240f15', '#a87636');
    c.restore();

    // 3. Relung Gerbang Lokomotif Takhta Boss di Dinding Kanan (u = 0.11..0.53)
    const bayU0 = 0.11;
    const bayU1 = 0.53;
    const bayVBot = 0.0;
    const bayVTop = 0.545;

    // Rongga gelap relung belakang Ironbark Vex agar siluet Boss bersinar sangat tajam!
    c.save();
    c.beginPath();
    tracePerspectiveArchPath(c, rightWallPoint, bayU0, bayU1, bayVBot, bayVTop);
    const bayCenter = rightWallPoint((bayU0 + bayU1) * 0.5, 0.24);
    const bayG = c.createRadialGradient(
      bayCenter.x,
      bayCenter.y,
      18,
      bayCenter.x,
      bayCenter.y,
      Math.max(150, cam.height * 0.34),
    );
    bayG.addColorStop(0, '#2a1220');
    bayG.addColorStop(0.62, '#1a0a16');
    bayG.addColorStop(1, '#10060f');
    c.fillStyle = bayG;
    c.fill();

    // Papan vertikal kayu arang samar di dalam relung gelap
    c.clip();
    c.strokeStyle = 'rgba(255, 196, 130, 0.06)';
    c.lineWidth = 1.4;
    for (let i = 1; i < 12; i++) {
      const u = bayU0 + ((bayU1 - bayU0) * i) / 12;
      const p0 = rightWallPoint(u, 0);
      const p1 = rightWallPoint(u, bayVTop);
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();
    }
    // Busur sorotan hangat halus di dinding relung tepat di belakang Boss
    drawRadialGlow(
      c,
      bayCenter.x,
      bayCenter.y + 18,
      10,
      128,
      'rgba(255, 178, 86, 0.14)',
      'rgba(255, 148, 56, 0)',
    );
    c.restore();

    // Bingkai gerbang besi tempa berketebalan + lis kuningan berpaku keling
    c.save();
    c.beginPath();
    tracePerspectiveArchPath(c, rightWallPoint, bayU0, bayU1, bayVBot, bayVTop);
    c.strokeStyle = '#38222c';
    c.lineWidth = 16;
    c.lineJoin = 'round';
    c.stroke();
    c.strokeStyle = '#d49d42';
    c.lineWidth = 3.2;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.stroke();

    // Paku keling kuningan mengikuti lengkung gerbang Boss
    const archV = bayVTop - (bayVTop - bayVBot) * 0.24;
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      const u = bayU0 + (bayU1 - bayU0) * f;
      const v = archV + Math.sin(f * Math.PI) * (bayVTop - archV) * 0.96;
      const pt = rightWallPoint(u, v);
      c.fillStyle = '#f5ca64';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // Emblem Jangka Sorong Kuningan `[a,b]` di mahkota Gerbang Takhta Ironbark!
    const crestPt = rightWallPoint(0.32, 0.48);
    const cs = Math.max(0.75, crestPt.s * 1.45);
    c.save();
    c.translate(crestPt.x, crestPt.y);
    c.scale(cs, cs);

    // Sepasang roda gigi miniatur mengapit plakat
    drawGear(c, -36, 4, 15, 8, 0.3, '#d9a043', '#8c5a20', '#ffe394');
    drawGear(c, 36, 4, 15, 8, 0.65, '#d9a043', '#8c5a20', '#ffe394');

    // Rahang jangka sorong kuningan bersilang
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 7.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-42, -14);
    c.lineTo(42, -14);
    c.moveTo(-26, -14);
    c.lineTo(-26, 22);
    c.moveTo(26, -14);
    c.lineTo(26, 22);
    c.stroke();
    c.strokeStyle = '#f2c762';
    c.lineWidth = 3.8;
    c.stroke();

    // Plakat oval mahoni & kuningan `[a,b]`
    const plG = c.createLinearGradient(-28, -16, 28, 22);
    plG.addColorStop(0, '#5a1e24');
    plG.addColorStop(1, '#2a0d16');
    c.fillStyle = plG;
    c.strokeStyle = '#f2c762';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-30, -13, 60, 28, 9);
    c.fill();
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.strokeRect(-32, -15, 64, 32);

    c.fillStyle = '#ffe9a8';
    c.font = '800 15px "Fredoka", "DynaPuff", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('[a, b]', 0, 2);
    c.restore();

    // 4. Potong 3 Jendela Lengkung Besar Dinding Kiri (tembus ke Langit & Vista!)
    for (const win of IRONBARK_LEFT_WINDOWS) {
      carvePerspectiveArchWindow(
        c,
        leftWallPoint,
        win.u0,
        win.u1,
        win.vBot,
        win.vTop,
        '#3a1b20',
        '#2b1c2a',
        '#d6a148',
        '#2a1a28',
        win.panesX,
        win.panesY,
        'left',
      );
      drawWindowArchCrownAccent(c, leftWallPoint, win, '#33202e', '#d9a446');
    }

    // Jendela lengkung samping kanan jauh (u = 0.58..0.72) agar kanan ruangan juga bernapas cahaya
    carvePerspectiveArchWindow(
      c,
      rightWallPoint,
      0.585,
      0.725,
      0.195,
      0.505,
      '#271019',
      '#281826',
      '#c7903c',
      '#261626',
      2,
      3,
      'right',
    );
    drawWindowArchCrownAccent(
      c,
      rightWallPoint,
      { u0: 0.585, u1: 0.725, vBot: 0.195, vTop: 0.505, panesX: 2, panesY: 3 },
      '#301d2c',
      '#c8923e',
    );

    // 5. Sudut pertemuan bata quoining & bayangan AO sudut dalam ruangan
    const cTop = walls.cornerTop;
    const cBot = walls.cornerBot;
    const cornerAo = c.createLinearGradient(cBot.x - 24, 0, cBot.x + 24, 0);
    cornerAo.addColorStop(0, 'rgba(14, 5, 22, 0)');
    cornerAo.addColorStop(0.5, 'rgba(14, 5, 22, 0.52)');
    cornerAo.addColorStop(1, 'rgba(14, 5, 22, 0)');
    c.fillStyle = cornerAo;
    c.fillRect(cBot.x - 24, cTop.y, 48, cBot.y - cTop.y + 40);
  },

  // ---- LAPISAN 4: OBJEK 3D BERDIRI BEBAS DI DALAM DEPO (0.20x -> -px*10, -py*2) ----
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const anchors = getIronbarkMidAnchors(cam);

    // 1. Balok kuda-kuda atap kayu mahoni & besi tempa melintang perspektif di plafon
    const trussU = [0.22, 0.425, 0.655, 0.96];
    for (const u of trussU) {
      const pTop = leftWallPoint(u, 0.54);
      const pSpanR = rightWallPoint(Math.min(0.68, (1 - u) * 0.72), 0.54);
      const beamY = Math.max(-6, Math.min(pTop.y, pSpanR.y) - 18);

      // Bayangan balok ke belakang
      c.strokeStyle = 'rgba(12, 5, 22, 0.34)';
      c.lineWidth = 16;
      c.beginPath();
      c.moveTo(pTop.x, pTop.y + 6);
      c.lineTo(pSpanR.x, beamY + 6);
      c.stroke();

      // Balok kayu utama
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 15;
      c.beginPath();
      c.moveTo(pTop.x, pTop.y);
      c.lineTo(pSpanR.x, beamY);
      c.stroke();
      c.strokeStyle = '#4e2722';
      c.lineWidth = 9.5;
      c.stroke();
      c.strokeStyle = '#7e4736';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(pTop.x, pTop.y - 3);
      c.lineTo(pSpanR.x, beamY - 3);
      c.stroke();
    }

    // 2. Pipa Uap Tembaga Horizontal & Siku + Katup Roda Merah + 3 Gauge Tekanan
    const pPipeL0 = leftWallPoint(0.18, 0.16);
    const pPipeL1 = leftWallPoint(0.87, 0.16);
    drawCopperPipeSegment(c, pPipeL0.x, pPipeL0.y, pPipeL1.x, pPipeL1.y, 11);
    const pPipeL0b = leftWallPoint(0.18, 0.13);
    const pPipeL1b = leftWallPoint(0.87, 0.13);
    drawCopperPipeSegment(c, pPipeL0b.x, pPipeL0b.y, pPipeL1b.x, pPipeL1b.y, 7, '#d49a42', '#ffe399', '#6e4518');

    // Pipa vertikal di tiap pilar antar-jendela menuju gauge tekanan
    for (const u of [0.43, 0.66]) {
      const b = leftWallPoint(u, 0.16);
      const t = leftWallPoint(u, 0.38);
      drawCopperPipeSegment(c, b.x + 12, b.y, t.x + 12, t.y, 7.5);
      drawSteamValveWheel(c, b.x + 12, b.y + 2, Math.max(9, 13 * b.s));
    }

    // Pipa tembaga melengkung di samping kiri gerbang takhta Boss
    const rPipeB = rightWallPoint(0.04, 0.15);
    const rPipeT = rightWallPoint(0.04, 0.47);
    const rPipeTopR = rightWallPoint(0.12, 0.51);
    drawCopperPipeSegment(c, rPipeB.x, rPipeB.y, rPipeT.x, rPipeT.y, 9.5);
    drawCopperPipeSegment(c, rPipeT.x, rPipeT.y, rPipeTopR.x, rPipeTopR.y, 8.5);
    drawSteamValveWheel(c, rPipeB.x + 2, rPipeB.y - 12, Math.max(9, 13 * rPipeB.s));

    // 3. 5 Pilar 3D Besi Tempa Berpaku Keling Berdiri Bebas (terpisah jelas dari tembok!)
    const leftPillars: Array<{ u: number; wF: number; wS: number }> = [
      { u: 0.215, wF: 28, wS: 13 },
      { u: 0.425, wF: 25, wS: 12 },
      { u: 0.655, wF: 22, wS: 11 },
      { u: 0.968, wF: 22, wS: 11 },
    ];
    for (const p of leftPillars) {
      const bot = leftWallPoint(p.u, 0);
      const top = leftWallPoint(p.u, 0.68);
      const wF = Math.max(14, p.wF * bot.s * 1.25);
      const wS = Math.max(7, p.wS * bot.s * 1.25);
      drawFreestanding3DPillar(
        c,
        bot.x,
        Math.min(-12, top.y),
        bot.y + 8,
        wF,
        wS,
        1,
        '#4c3342',
        '#2c1b29',
        '#1d101d',
        '#c9923d',
        false,
      );
      // Deretan paku keling & gelang kuningan industri pada pilar besi
      drawRivetLine(c, bot.x - wF * 0.28, Math.max(12, top.y + 36), bot.x - wF * 0.28, bot.y - 24, 9, 2, '#1a0e1b', '#f2cb72');
      drawRivetLine(c, bot.x + wF * 0.28, Math.max(12, top.y + 36), bot.x + wF * 0.28, bot.y - 24, 9, 2, '#1a0e1b', '#f2cb72');

      // Siku penguat besi tempa (iron gusset spandrel) di puncak pilar
      const capY = Math.max(18, leftWallPoint(p.u, 0.51).y);
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(bot.x + wF * 0.5, capY + 28);
      c.quadraticCurveTo(bot.x + wF * 0.5 + 14, capY + 6, bot.x + wF * 0.5 + 34, capY - 6);
      c.stroke();
      c.strokeStyle = '#c9923d';
      c.lineWidth = 2.4;
      c.stroke();
    }

    // Pilar 3D Kanan mengapit sisi kanan Gerbang Takhta Boss
    const rPilBot = rightWallPoint(0.558, 0);
    const rPilTop = rightWallPoint(0.558, 0.68);
    drawFreestanding3DPillar(
      c,
      rPilBot.x,
      Math.min(-12, rPilTop.y),
      rPilBot.y + 8,
      Math.max(16, 25 * rPilBot.s * 1.25),
      Math.max(8, 12 * rPilBot.s * 1.25),
      -1,
      '#482f3e',
      '#281826',
      '#190d19',
      '#c9923d',
      false,
    );

    // 4. Tungku Perapian Lokomotif Bata & Cerobong Tembaga di Sudut Kiri-Dalam (u = 0.91)
    const fbBot = leftWallPoint(0.91, 0);
    const fbTop = leftWallPoint(0.91, 0.255);
    const fbH = Math.max(66, fbBot.y - fbTop.y);
    const fbW = fbH * 0.64;

    c.save();
    // Bayangan jatuh tungku ke dinding belakang
    c.fillStyle = 'rgba(12, 4, 20, 0.42)';
    c.beginPath();
    c.roundRect(fbBot.x - fbW * 0.52 + 8, fbTop.y - 6, fbW * 1.15, fbH + 14, 6);
    c.fill();

    // Cerobong tembaga vertikal naik menembus atap
    const flueW = fbW * 0.34;
    const flueG = c.createLinearGradient(fbBot.x - flueW * 0.5, 0, fbBot.x + flueW * 0.5, 0);
    flueG.addColorStop(0, '#6a2e1a');
    flueG.addColorStop(0.35, '#f2b174');
    flueG.addColorStop(0.68, '#b55e34');
    flueG.addColorStop(1, '#542114');
    c.fillStyle = flueG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.fillRect(fbBot.x - flueW * 0.5, -14, flueW, fbTop.y - 16);
    c.strokeRect(fbBot.x - flueW * 0.5, -14, flueW, fbTop.y - 16);

    // Cincin kerah kuningan di sepanjang cerobong
    for (let k = 0; k < 4; k++) {
      const ry = fbTop.y - 26 - k * 42;
      if (ry < -10) break;
      c.fillStyle = '#d9a446';
      c.fillRect(fbBot.x - flueW * 0.62, ry, flueW * 1.24, 6.5);
      c.strokeRect(fbBot.x - flueW * 0.62, ry, flueW * 1.24, 6.5);
    }

    // Sungkup tembaga trapesium di atas tungku bata
    const hoodG = c.createLinearGradient(fbBot.x - fbW * 0.55, fbTop.y - 24, fbBot.x + fbW * 0.55, fbTop.y);
    hoodG.addColorStop(0, '#803a20');
    hoodG.addColorStop(0.4, '#ecab6e');
    hoodG.addColorStop(1, '#5a2416');
    drawPoly(
      c,
      [
        [fbBot.x - fbW * 0.58, fbTop.y + 2],
        [fbBot.x - flueW * 0.58, fbTop.y - 24],
        [fbBot.x + flueW * 0.58, fbTop.y - 24],
        [fbBot.x + fbW * 0.58, fbTop.y + 2],
      ],
      hoodG,
      ARENA_INK,
      2.2,
    );

    // Sisi samping 3D tungku bata
    drawPoly(
      c,
      [
        [fbBot.x + fbW * 0.5, fbTop.y],
        [fbBot.x + fbW * 0.68, fbTop.y - 6],
        [fbBot.x + fbW * 0.68, fbBot.y + 4],
        [fbBot.x + fbW * 0.5, fbBot.y + 8],
      ],
      '#4f211e',
      ARENA_INK,
      2,
    );

    // Muka depan tungku bata merah-hangat
    const stG = c.createLinearGradient(fbBot.x - fbW * 0.5, fbTop.y, fbBot.x + fbW * 0.5, fbBot.y);
    stG.addColorStop(0, '#9a4332');
    stG.addColorStop(0.55, '#7a2f26');
    stG.addColorStop(1, '#521e1c');
    c.fillStyle = stG;
    c.fillRect(fbBot.x - fbW * 0.5, fbTop.y, fbW, fbH + 8);
    c.strokeRect(fbBot.x - fbW * 0.5, fbTop.y, fbW, fbH + 8);

    // Garis bata muka tungku
    c.strokeStyle = 'rgba(28, 10, 14, 0.45)';
    c.lineWidth = 1.2;
    for (let r = 1; r < 6; r++) {
      const y = fbTop.y + (fbH * r) / 6;
      c.beginPath();
      c.moveTo(fbBot.x - fbW * 0.5, y);
      c.lineTo(fbBot.x + fbW * 0.5, y);
      c.stroke();
    }

    // Mulut perapian melengkung besi cor + bara menyala + jeruji besi
    const mW = anchors.fireboxW;
    const mH = anchors.fireboxH;
    const mX = anchors.fireboxX;
    const mY = anchors.fireboxY;
    const emberG = c.createRadialGradient(mX, mY + mH * 0.3, 2, mX, mY, mW * 0.85);
    emberG.addColorStop(0, '#fff4b0');
    emberG.addColorStop(0.42, '#ff8e33');
    emberG.addColorStop(0.85, '#a8221c');
    emberG.addColorStop(1, '#3b0b12');
    c.fillStyle = emberG;
    c.strokeStyle = '#251524';
    c.lineWidth = 4.2;
    c.beginPath();
    c.arc(mX, mY, mW * 0.5, Math.PI, 0);
    c.lineTo(mX + mW * 0.5, mY + mH * 0.55);
    c.lineTo(mX - mW * 0.5, mY + mH * 0.55);
    c.closePath();
    c.fill();
    c.stroke();

    // Kisi jeruji besi di depan bara
    c.strokeStyle = '#221320';
    c.lineWidth = 2.4;
    for (let k = -2; k <= 2; k++) {
      const gx = mX + (k * mW * 0.17);
      c.beginPath();
      c.moveTo(gx, mY - mW * 0.44);
      c.lineTo(gx, mY + mH * 0.54);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(mX - mW * 0.5, mY + mH * 0.14);
    c.lineTo(mX + mW * 0.5, mY + mH * 0.14);
    c.stroke();

    // Katup pelepas uap kecil di sisi kanan sungkup
    drawSteamValveWheel(c, anchors.reliefValveX, anchors.reliefValveY, 7.5);
    c.restore();

    // 5. 3 Pengukur Tekanan Uap Kuningan (jarum bergerak pada drawDynamicLife!)
    for (const g of anchors.gauges) {
      drawPressureGaugeBody(c, g.x, g.y, g.r);
    }

    // 6. Roda gigi statis pendamping & panji depo Ironbark di dekat gerbang takhta
    drawGear(
      c,
      anchors.wallGearX + anchors.wallGearR * 0.82,
      anchors.wallGearY - anchors.wallGearR * 0.72,
      anchors.wallGearR * 0.58,
      9,
      0.35,
      '#b67d30',
      '#693e18',
      '#f2c968',
    );

    const banL = rightWallPoint(0.065, 0.51);
    drawBannerFlag(c, banL.x, banL.y, 34 * banL.s * 1.4, 88 * banL.s * 1.4, '#a82230', '#5e101d', '#f2c85b', 'gear');

    const banR = rightWallPoint(0.555, 0.49);
    drawBannerFlag(c, banR.x + 26, banR.y, 32 * banR.s * 1.35, 84 * banR.s * 1.35, '#a82230', '#5e101d', '#f2c85b', 'gear');

    // 7. Jam Stasiun Victoria 2-Muka digantung pada braket besi tempa di Pilar C
    const clkPt = leftWallPoint(0.655, 0.405);
    const clkR = Math.max(12, 18 * clkPt.s);
    c.save();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(clkPt.x + 8, clkPt.y - clkR * 1.3);
    c.lineTo(clkPt.x + clkR * 2.1, clkPt.y - clkR * 1.3);
    c.moveTo(clkPt.x + 8, clkPt.y - clkR * 0.4);
    c.quadraticCurveTo(clkPt.x + clkR * 1.1, clkPt.y - clkR * 0.6, clkPt.x + clkR * 1.4, clkPt.y - clkR * 1.3);
    c.stroke();

    const cx = clkPt.x + clkR * 1.65;
    const cy = clkPt.y - clkR * 0.15;
    c.fillStyle = '#261726';
    c.strokeStyle = '#e8b954';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(cx, cy, clkR + 3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff8e2';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(cx, cy, clkR - 1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#251426';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx, cy - clkR * 0.56);
    c.moveTo(cx, cy);
    c.lineTo(cx + clkR * 0.44, cy + clkR * 0.15);
    c.stroke();
    c.restore();

    // 8. Lentera stasiun gantung hangat di sepanjang kuda-kuda atap
    const lanternAnchors: Array<[number, number, number]> = [
      [leftWallPoint(0.32, 0.53).x, 12, 0.92],
      [leftWallPoint(0.54, 0.55).x, 18, 0.84],
      [leftWallPoint(0.77, 0.56).x, 24, 0.78],
      [rightWallPoint(0.31, 0.57).x, 14, 0.82],
    ];
    for (const [lx, chain, sc] of lanternAnchors) {
      drawHangingLantern(c, lx, -10, chain + 26, sc, '#2b1b2c', 'rgba(255, 214, 114, 0.45)');
    }
  },

  // ---- LAPISAN 5: LANTAI PAPAN MAHOGANI, REL KERETA, TURNTABLE & PROP (0.00x TERKUNCI!) ----
  paintLockedFloor(c, cam) {
    // 1. Dasar lantai sudut serong terkunci rapat dengan sambungan dinding
    drawAngledPerspectiveFloor(
      c,
      cam,
      CORNER_WX,
      '#3a1e1d',
      '#583028',
      '#3b1e1c',
      'rgba(22, 10, 18, 0.42)',
      '#3d1e1e',
      '#c8923e',
      16,
      10,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const pLN = leftWallPoint(0, 0);
    const pC = leftWallPoint(1, 0);
    const pRN = rightWallPoint(1, 0);

    c.save();
    c.beginPath();
    c.moveTo(-10, pLN.y);
    c.lineTo(pLN.x, pLN.y);
    c.lineTo(pC.x, pC.y);
    c.lineTo(pRN.x, pRN.y);
    c.lineTo(cam.width + 10, pRN.y);
    c.lineTo(cam.width + 10, cam.height + 10);
    c.lineTo(-10, cam.height + 10);
    c.closePath();
    c.clip();

    // 2. Variasi warna & serat papan lantai jati-mahoni + paku lantai besi
    for (let i = -12; i <= 12; i++) {
      const wx0 = i * 108;
      const wx1 = wx0 + 108;
      const shade = ((i * 19 + 41) & 3);
      if (shade === 0 || shade === 2) {
        drawQuad3D(
          c,
          cam,
          [
            [wx0, 0, 900],
            [wx1, 0, 900],
            [wx1, 0, -40],
            [wx0, 0, -40],
          ],
          shade === 0 ? 'rgba(255, 198, 134, 0.06)' : 'rgba(18, 6, 16, 0.11)',
          null,
        );
      }
      // Sambungan papan melintang & titik paku besi
      const jointZ = 180 + ((Math.abs(i) * 173) % 580);
      const j0 = cam.proj(wx0, 0, jointZ);
      const j1 = cam.proj(wx1, 0, jointZ);
      c.strokeStyle = 'rgba(20, 8, 16, 0.45)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(j0.x, j0.y);
      c.lineTo(j1.x, j1.y);
      c.stroke();
      c.fillStyle = 'rgba(26, 14, 22, 0.65)';
      c.beginPath();
      c.arc(j0.x + (j1.x - j0.x) * 0.25, j0.y - 2, 1.5, 0, Math.PI * 2);
      c.arc(j0.x + (j1.x - j0.x) * 0.75, j0.y - 2, 1.5, 0, Math.PI * 2);
      c.fill();
    }

    // 3. Kolam pantulan cahaya jendela keemasan jatuh serong di lantai kayu
    const poolUs: Array<[number, number]> = [
      [0.24, 0.40],
      [0.45, 0.63],
      [0.68, 0.85],
    ];
    for (const [u0, u1] of poolUs) {
      const wA = leftWallPoint(u0, 0);
      const wB = leftWallPoint(u1, 0);
      const wx0 = -1180 + (CORNER_WX + 1180) * u0;
      const wz0 = 440 + (860 - 440) * u0;
      const wx1 = -1180 + (CORNER_WX + 1180) * u1;
      const wz1 = 440 + (860 - 440) * u1;
      const fA = cam.proj(wx0 + 250, 0, wz0 - 270);
      const fB = cam.proj(wx1 + 250, 0, wz1 - 270);
      const lg = c.createLinearGradient(wA.x, wA.y, fB.x, fB.y);
      lg.addColorStop(0, 'rgba(255, 226, 152, 0.23)');
      lg.addColorStop(0.65, 'rgba(255, 212, 124, 0.11)');
      lg.addColorStop(1, 'rgba(255, 200, 108, 0)');
      drawPoly(
        c,
        [
          [wA.x, wA.y + 4],
          [wB.x, wB.y + 4],
          [fB.x, fB.y],
          [fA.x, fA.y],
        ],
        lg,
        null,
      );
      // Bayangan garis kisi jendela lembut di dalam kolam cahaya
      c.strokeStyle = 'rgba(42, 18, 22, 0.14)';
      c.lineWidth = 3;
      const m0x = (wA.x + wB.x) * 0.5;
      const m0y = (wA.y + wB.y) * 0.5 + 4;
      const m1x = (fA.x + fB.x) * 0.5;
      const m1y = (fA.y + fB.y) * 0.5;
      c.beginPath();
      c.moveTo(m0x, m0y);
      c.lineTo(m1x, m1y);
      c.stroke();
    }

    // 4. Jalur Rel Kereta Api Baja & Bantalan Kayu Ek melengkung dari Dedot -> Turntable Boss!
    const trackPoint = (t: number): { wx: number; wz: number; tx: number; tz: number } => {
      // Kurva Bezier kuadratik halus: (-260,-30) -> (145, 305) -> (505, 650)
      const omt = 1 - t;
      const wx = omt * omt * -260 + 2 * omt * t * 145 + t * t * 505;
      const wz = omt * omt * -30 + 2 * omt * t * 305 + t * t * 650;
      const dx = 2 * omt * (145 - -260) + 2 * t * (505 - 145);
      const dz = 2 * omt * (305 - -30) + 2 * t * (650 - 305);
      const len = Math.hypot(dx, dz) || 1;
      return { wx, wz, tx: dx / len, tz: dz / len };
    };

    // Hamparan kerikil balas di bawah rel
    const ballastL: Array<[number, number]> = [];
    const ballastR: Array<[number, number]> = [];
    for (let i = 0; i <= 20; i++) {
      const p = trackPoint(i / 20);
      const nx = -p.tz;
      const nz = p.tx;
      const pL = cam.proj(p.wx + nx * 124, 0, p.wz + nz * 124);
      const pR = cam.proj(p.wx - nx * 124, 0, p.wz - nz * 124);
      ballastL.push([pL.x, pL.y]);
      ballastR.unshift([pR.x, pR.y]);
    }
    drawPoly(c, [...ballastL, ...ballastR], 'rgba(30, 16, 20, 0.36)', null);

    // 18 bantalan kayu ek 3D berurutan dengan pelat ikat besi & paku
    for (let i = 1; i <= 18; i++) {
      const t = i / 19.5;
      const p = trackPoint(t);
      const nx = -p.tz;
      const nz = p.tx;
      const halfLen = 96;
      const halfThick = 10.5;
      const a = [p.wx + nx * halfLen - p.tx * halfThick, 0, p.wz + nz * halfLen - p.tz * halfThick] as [number, number, number];
      const b = [p.wx - nx * halfLen - p.tx * halfThick, 0, p.wz - nz * halfLen - p.tz * halfThick] as [number, number, number];
      const d = [p.wx - nx * halfLen + p.tx * halfThick, 0, p.wz - nz * halfLen + p.tz * halfThick] as [number, number, number];
      const e = [p.wx + nx * halfLen + p.tx * halfThick, 0, p.wz + nz * halfLen + p.tz * halfThick] as [number, number, number];

      // Sisi depan ketebalan bantalan kayu
      drawQuad3D(
        c,
        cam,
        [a, b, [b[0], 6, b[2]], [a[0], 6, a[2]]],
        '#3a1e18',
        ARENA_INK,
        1.2,
      );
      // Permukaan atas bantalan kayu
      drawQuad3D(
        c,
        cam,
        [
          [a[0], 6, a[2]],
          [b[0], 6, b[2]],
          [d[0], 6, d[2]],
          [e[0], 6, e[2]],
        ],
        i % 2 === 0 ? '#74422a' : '#653824',
        ARENA_INK,
        1.4,
      );
      // Pelat pengikat besi pada kedua dudukan rel
      for (const sgn of [-1, 1]) {
        const sp = cam.proj(p.wx + nx * 62 * sgn, 6.5, p.wz + nz * 62 * sgn);
        c.fillStyle = '#2d202d';
        c.fillRect(sp.x - 4 * sp.s, sp.y - 2 * sp.s, 8 * sp.s, 4 * sp.s);
      }
    }

    // Rel baja kembar mengilap + sambungan pelat fishplate
    for (const sgn of [-1, 1]) {
      const railPts: Array<{ x: number; y: number; s: number }> = [];
      for (let i = 0; i <= 26; i++) {
        const p = trackPoint(i / 26);
        const nx = -p.tz;
        const nz = p.tx;
        railPts.push(cam.proj(p.wx + nx * 62 * sgn, 11, p.wz + nz * 62 * sgn));
      }
      // Badan gelap bawah rel
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 8.5;
      c.lineCap = 'round';
      c.beginPath();
      railPts.forEach((pt, idx) => (idx === 0 ? c.moveTo(pt.x, pt.y + 3) : c.lineTo(pt.x, pt.y + 3)));
      c.stroke();

      // Badan baja abu-perunggu
      c.strokeStyle = '#6f6578';
      c.lineWidth = 5.4;
      c.beginPath();
      railPts.forEach((pt, idx) => (idx === 0 ? c.moveTo(pt.x, pt.y) : c.lineTo(pt.x, pt.y)));
      c.stroke();

      // Kilau puncak rel baja terkena cahaya jendela
      c.strokeStyle = '#f5ebd6';
      c.lineWidth = 2.1;
      c.beginPath();
      railPts.forEach((pt, idx) => (idx === 0 ? c.moveTo(pt.x, pt.y - 1.2) : c.lineTo(pt.x, pt.y - 1.2)));
      c.stroke();

      // Sambungan baut fishplate di titik 1/3 & 2/3 jalur
      for (const jIdx of [9, 17]) {
        const jp = railPts[jIdx];
        c.fillStyle = '#c8943c';
        c.strokeStyle = ARENA_INK;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(jp.x, jp.y + 1, 3.2 * Math.max(0.7, jp.s), 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }

    // 5. Podium Turntable Rel Kereta Kuningan 2-Undakan 3D di bawah Boss (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      198,
      146,
      30,
      '#6d4330',
      '#391d1d',
      '#2c1722',
      '#f2c55c',
      'rgba(255, 198, 96, 0.34)',
    );

    // Detail meja putar rel kuningan di atas permukaan dais (+505, 30, 650)
    const dtCenter = cam.proj(505, 30, 650);
    const dtEdgeR = cam.proj(505 + 178, 30, 650);
    const dtEdgeF = cam.proj(505, 30, 650 - 130);
    const rx = Math.abs(dtEdgeR.x - dtCenter.x);
    const ry = Math.abs(dtEdgeF.y - dtCenter.y);

    c.save();
    // Cincin gigi & penanda derajat turntable kuningan
    c.strokeStyle = 'rgba(245, 204, 106, 0.55)';
    c.lineWidth = 1.8;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      c.beginPath();
      c.moveTo(dtCenter.x + Math.cos(a) * rx * 0.78, dtCenter.y + Math.sin(a) * ry * 0.78);
      c.lineTo(dtCenter.x + Math.cos(a) * rx * 0.94, dtCenter.y + Math.sin(a) * ry * 0.94);
      c.stroke();
    }
    // Sepasang rel jembatan melintang di permukaan atas turntable
    for (const off of [-0.26, 0.26]) {
      c.strokeStyle = '#d7b98c';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(dtCenter.x - rx * 0.78, dtCenter.y + ry * (off + 0.16));
      c.lineTo(dtCenter.x + rx * 0.78, dtCenter.y + ry * (off - 0.16));
      c.stroke();
    }
    // Baut paku keling kuningan melingkari bibir meja putar
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.fillStyle = '#ffe296';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(dtCenter.x + Math.cos(a) * rx * 0.96, dtCenter.y + Math.sin(a) * ry * 0.96, 2.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // 6. Prop Lantai Berpijak Kokoh (tumpukan peti kargo, ember batu bara, tiang lentera rel)
    // Tumpukan peti kayu di sisi kiri-tengah dekat dinding
    drawPerspectiveCargoCrate(c, cam, -650, 0, 445, 118, 92, 96, 'SMG-01');
    drawPerspectiveCargoCrate(c, cam, -525, 0, 485, 92, 74, 84, '[a,b]');
    drawPerspectiveCargoCrate(c, cam, -618, 92, 460, 82, 66, 76, 'IRON');

    // Ember batu bara besi cor & sekop di dekat tungku perapian
    const coalPt = cam.proj(138, 0, 775);
    const cs = coalPt.s;
    c.save();
    c.translate(coalPt.x, coalPt.y);
    c.fillStyle = 'rgba(12, 4, 20, 0.45)';
    c.beginPath();
    c.ellipse(0, 3, 28 * cs, 9 * cs, 0, 0, Math.PI * 2);
    c.fill();
    // Tumpukan batu bara berkilau + bara merah kecil
    for (const [bx, by, br, col] of [
      [-10, -28, 9, '#2a222e'],
      [4, -31, 10, '#1e1724'],
      [14, -26, 8, '#362c3b'],
      [-2, -26, 6, '#e24c2b'],
    ] as Array<[number, number, number, string]>) {
      c.fillStyle = col;
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(bx * cs, by * cs, br * cs, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    // Badan ember besi trapesium
    drawPoly(
      c,
      [
        [-22 * cs, -28 * cs],
        [22 * cs, -28 * cs],
        [16 * cs, 0],
        [-16 * cs, 0],
      ],
      '#3a2a38',
      ARENA_INK,
      2,
    );
    // Sekop batu bara bersandar
    c.strokeStyle = '#7e492b';
    c.lineWidth = Math.max(2.5, 4.5 * cs);
    c.beginPath();
    c.moveTo(22 * cs, -2 * cs);
    c.lineTo(36 * cs, -66 * cs);
    c.stroke();
    c.restore();

    // Sepasang Tiang Lentera Sinyal Kereta Besi Cor mengapit pendekatan turntable
    const drawSignalStand = (wx: number, wz: number, facing: 1 | -1) => {
      const pB = cam.proj(wx, 0, wz);
      const pT = cam.proj(wx, 185, wz);
      const sc = pB.s;
      c.save();
      c.fillStyle = 'rgba(12, 5, 22, 0.44)';
      c.beginPath();
      c.ellipse(pB.x, pB.y + 3, 24 * sc, 8 * sc, 0, 0, Math.PI * 2);
      c.fill();

      // Alas besi berundak
      drawPoly(
        c,
        [
          [pB.x - 16 * sc, pB.y + 2],
          [pB.x + 16 * sc, pB.y + 2],
          [pB.x + 10 * sc, pB.y - 14 * sc],
          [pB.x - 10 * sc, pB.y - 14 * sc],
        ],
        '#2d1d2d',
        ARENA_INK,
        2,
      );
      // Tiang utama
      c.strokeStyle = ARENA_INK;
      c.lineWidth = Math.max(4, 8 * sc);
      c.beginPath();
      c.moveTo(pB.x, pB.y - 12 * sc);
      c.lineTo(pT.x, pT.y);
      c.stroke();
      c.strokeStyle = '#5a3d4e';
      c.lineWidth = Math.max(2, 4 * sc);
      c.stroke();

      // Lengan lengkung lentera + bola lampu sinyal kuning hangat
      const lampX = pT.x + facing * 26 * sc;
      const lampY = pT.y + 8 * sc;
      c.strokeStyle = ARENA_INK;
      c.lineWidth = Math.max(2.2, 4 * sc);
      c.beginPath();
      c.moveTo(pT.x, pT.y + 10 * sc);
      c.quadraticCurveTo(pT.x + facing * 14 * sc, pT.y - 10 * sc, lampX, lampY);
      c.stroke();

      drawRadialGlow(c, lampX, lampY + 10 * sc, 3, 44 * sc, 'rgba(255, 214, 114, 0.45)', 'rgba(255, 194, 82, 0)');
      c.fillStyle = '#fff6cc';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(lampX - 8 * sc, lampY + 2 * sc, 16 * sc, 18 * sc, 4 * sc);
      c.fill();
      c.stroke();
      c.fillStyle = '#c8923e';
      c.beginPath();
      c.moveTo(lampX - 11 * sc, lampY + 2 * sc);
      c.lineTo(lampX, lampY - 7 * sc);
      c.lineTo(lampX + 11 * sc, lampY + 2 * sc);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };

    drawSignalStand(205, 625, 1);
    drawSignalStand(775, 585, -1);

    // Tuas wesel rel kereta kecil dengan piringan target merah-krem
    const swPt = cam.proj(145, 0, 560);
    const sws = swPt.s;
    c.save();
    c.translate(swPt.x, swPt.y);
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 4.5 * sws;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-14 * sws, -46 * sws);
    c.stroke();
    c.fillStyle = '#d4363e';
    c.strokeStyle = '#fff5d8';
    c.lineWidth = 2 * sws;
    c.beginPath();
    c.arc(-14 * sws, -48 * sws, 8.5 * sws, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    c.restore(); // selesai clip lantai
  },

  // ---- LAPISAN 6: BINGKAI ATAP DEPO & RANTAI DEREK SUDUT DEPAN (-0.26x BERLAWANAN!) ----
  paintForeFrame(c, cam) {
    const w = cam.width;
    const h = cam.height;

    c.save();
    // 1. Balok kasau atap mahoni berat & gelagar besi I-beam sudut KIRI ATAS
    const beamLG = c.createLinearGradient(-32, -16, 220, 120);
    beamLG.addColorStop(0, '#180c18');
    beamLG.addColorStop(0.55, '#301822');
    beamLG.addColorStop(1, '#4c262a');
    drawPoly(
      c,
      [
        [-32, -16],
        [w * 0.25, -16],
        [w * 0.16, 42],
        [-32, 118],
      ],
      beamLG,
      ARENA_INK,
      3,
    );
    // Pelat gusset besi tempa berpaku keling di sudut kiri atas
    drawPoly(
      c,
      [
        [-32, 92],
        [98, 22],
        [118, 42],
        [24, 178],
        [-32, 198],
      ],
      '#221322',
      ARENA_INK,
      2.6,
    );
    drawRivetLine(c, -6, 100, 96, 38, 6, 2.8, '#140a16', '#d8a650');

    // Rantai derek kuningan & kait besi menggantung rapi di pinggir kiri-atas (tidak menghalangi HUD/Dedot!)
    const chainX = 34;
    for (let i = 0; i < 9; i++) {
      const cy = 62 + i * 11;
      c.strokeStyle = i % 2 === 0 ? '#a87832' : '#d8a64c';
      c.lineWidth = 2.6;
      c.beginPath();
      c.ellipse(chainX, cy, i % 2 === 0 ? 4.2 : 2.6, 6.2, 0, 0, Math.PI * 2);
      c.stroke();
    }
    // Kait besi derek di ujung rantai
    c.strokeStyle = '#1b0e24';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(chainX + 2, 168, 9, -Math.PI * 0.4, Math.PI * 1.15);
    c.stroke();
    c.strokeStyle = '#d49d42';
    c.lineWidth = 3.2;
    c.stroke();

    // 2. Balok kasau atap mahoni & siku besi sudut KANAN ATAS
    const beamRG = c.createLinearGradient(w + 32, -16, w - 220, 120);
    beamRG.addColorStop(0, '#180c18');
    beamRG.addColorStop(0.55, '#301822');
    beamRG.addColorStop(1, '#4c262a');
    drawPoly(
      c,
      [
        [w + 32, -16],
        [w * 0.76, -16],
        [w * 0.85, 40],
        [w + 32, 114],
      ],
      beamRG,
      ARENA_INK,
      3,
    );
    drawPoly(
      c,
      [
        [w + 32, 88],
        [w - 92, 22],
        [w - 110, 42],
        [w - 22, 166],
        [w + 32, 186],
      ],
      '#221322',
      ARENA_INK,
      2.6,
    );
    drawRivetLine(c, w + 4, 98, w - 90, 38, 6, 2.8, '#140a16', '#d8a650');

    // Rantai kecil sudut kanan atas
    const rChainX = w - 30;
    for (let i = 0; i < 6; i++) {
      const cy = 62 + i * 11;
      c.strokeStyle = i % 2 === 0 ? '#a87832' : '#d8a64c';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(rChainX, cy, i % 2 === 0 ? 3.8 : 2.4, 5.8, 0, 0, Math.PI * 2);
      c.stroke();
    }

    // Vinyet tepi atas lembut guna mempertegas kedalaman bingkai
    const topV = c.createLinearGradient(0, -16, 0, h * 0.14);
    topV.addColorStop(0, 'rgba(16, 7, 22, 0.36)');
    topV.addColorStop(1, 'rgba(16, 7, 22, 0)');
    c.fillStyle = topV;
    c.fillRect(-32, -16, w + 64, h * 0.14 + 16);
    c.restore();
  },

  // ---- LAPISAN DINAMIS 60 FPS: KINCIR BERPUTAR, API TUNGKU, UAP, JARUM GAUGE & SOROTAN ----
  drawDynamicLife(c, cam, t, px, py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const { leftWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const mill = getIronbarkWindmillAnchor(cam);
    const anchors = getIronbarkMidAnchors(cam);

    // 1. Baling-baling kincir angin Smaragdia berputar lembut (terpotong rapi di balik bingkai Jendela #2!)
    c.save();
    c.beginPath();
    tracePerspectiveArchPath(
      c,
      leftWallPoint,
      IRONBARK_LEFT_WINDOWS[1].u0 + 0.008,
      IRONBARK_LEFT_WINDOWS[1].u1 - 0.008,
      IRONBARK_LEFT_WINDOWS[1].vBot + 0.008,
      IRONBARK_LEFT_WINDOWS[1].vTop - 0.008,
      -px * WALL_PX,
      -py * WALL_PY,
    );
    c.clip();
    drawWindmillSails(
      c,
      mill.x - px * NEAR_PX,
      mill.y - py * NEAR_PY,
      mill.scale,
      animT * 0.42,
    );
    c.restore();

    // 2. Sinar mentari diagonal bernapas lembut masuk dari 3 jendela lengkung
    const rayPulse = reduceMotion ? 1 : 0.86 + Math.sin(animT * 1.15) * 0.14;
    c.save();
    for (let i = 0; i < IRONBARK_LEFT_WINDOWS.length; i++) {
      const w = IRONBARK_LEFT_WINDOWS[i];
      const topP = leftWallPoint((w.u0 + w.u1) * 0.5, w.vTop - 0.06);
      const botP = leftWallPoint((w.u0 + w.u1) * 0.5, w.vBot);
      const wx = -1180 + (CORNER_WX + 1180) * ((w.u0 + w.u1) * 0.5);
      const wz = 440 + (860 - 440) * ((w.u0 + w.u1) * 0.5);
      const floorHit = cam.proj(wx + 220, 0, wz - 240);
      const wSpan = Math.max(46, Math.abs(leftWallPoint(w.u1, w.vBot).x - leftWallPoint(w.u0, w.vBot).x) * 0.72);
      drawGodRay(
        c,
        topP.x - px * WALL_PX,
        Math.max(-10, topP.y - py * WALL_PY),
        wSpan * 0.78,
        floorHit.x,
        Math.max(botP.y + 40, floorHit.y + 18),
        wSpan * 1.55,
        `rgba(255, 236, 174, ${(0.14 * rayPulse).toFixed(3)})`,
        'rgba(255, 224, 146, 0)',
      );
    }
    c.restore();

    // 3. Lidah api tungku perapian berkedip + pendar hangat + kepulan uap naik (terkunci ke Layer 4!)
    const midOffX = -px * MID_PX;
    const midOffY = -py * MID_PY;
    const fx = anchors.fireboxX + midOffX;
    const fy = anchors.fireboxY + midOffY;
    const flicker = reduceMotion ? 1 : 0.85 + Math.sin(animT * 11.5) * 0.1 + Math.cos(animT * 7.3) * 0.05;

    c.save();
    drawRadialGlow(
      c,
      fx,
      fy + 6,
      4,
      anchors.fireboxW * 2.1 * flicker,
      'rgba(255, 166, 62, 0.36)',
      'rgba(255, 120, 32, 0)',
    );
    // Lidah api menari di dalam jeruji tungku
    for (let k = -1; k <= 1; k++) {
      const sway = reduceMotion ? 0 : Math.sin(animT * 9 + k * 2.1) * 2.6;
      const fh = anchors.fireboxH * (0.48 + (k === 0 ? 0.16 : 0)) * flicker;
      c.fillStyle = k === 0 ? 'rgba(255, 244, 172, 0.85)' : 'rgba(255, 152, 54, 0.72)';
      c.beginPath();
      c.moveTo(fx + k * 6 - 4, fy + anchors.fireboxH * 0.42);
      c.quadraticCurveTo(fx + k * 6 + sway, fy + anchors.fireboxH * 0.42 - fh, fx + k * 6 + 4, fy + anchors.fireboxH * 0.42);
      c.closePath();
      c.fill();
    }

    // Kepulan uap putih halus naik dari katup pelepas uap tembaga
    const vx = anchors.reliefValveX + midOffX;
    const vy = anchors.reliefValveY + midOffY;
    for (let i = 0; i < 4; i++) {
      const p = (animT * 0.55 + i * 0.25) % 1;
      const sx = vx + Math.sin(p * 5 + i) * 7 + p * 8;
      const sy = vy - 6 - p * 44;
      const sr = 3.5 + p * 9.5;
      const alpha = Math.sin(p * Math.PI) * 0.36;
      c.fillStyle = `rgba(255, 246, 234, ${alpha.toFixed(3)})`;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }

    // 4. Jarum merah bergetar halus di 3 pengukur tekanan uap + roda gigi berputar di samping takhta
    for (const g of anchors.gauges) {
      const gx = g.x + midOffX;
      const gy = g.y + midOffY;
      const angle = -Math.PI * 0.65 + (Math.sin(animT * 2.4 + g.phase) * 0.35 + Math.sin(animT * 7.8 + g.phase) * 0.06);
      c.strokeStyle = '#c82a34';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(gx, gy);
      c.lineTo(gx + Math.cos(angle) * g.r * 0.72, gy + Math.sin(angle) * g.r * 0.72);
      c.stroke();
      c.fillStyle = '#251524';
      c.beginPath();
      c.arc(gx, gy, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    drawGear(
      c,
      anchors.wallGearX + midOffX,
      anchors.wallGearY + midOffY,
      anchors.wallGearR,
      12,
      animT * 0.38,
      '#d89f3f',
      '#8b581e',
      '#ffe28a',
    );
    c.restore();

    // 5. Sorotan panggung teater keemasan memandikan Ironbark Vex di atas turntable!
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 224, 142, 0.24)',
      'rgba(255, 184, 78, 0)',
      'rgba(255, 204, 108, 0.24)',
      animT,
      reduceMotion,
    );
  },
};

// ============================================================================
// UTILITAS KHUSUS BALAIRUNG KENARI & MENARA JAM VALEN (`exp_root`)
// ============================================================================

/** Gazebo taman kubah tembaga di lembah kebun semanggi luar istana */
function drawGardenGazebo(
  c: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
): void {
  const s = scale;
  c.save();
  c.translate(cx, baseY);

  // Tangga batu gading
  c.fillStyle = '#efe2c6';
  c.strokeStyle = 'rgba(34, 22, 52, 0.58)';
  c.lineWidth = 1.3;
  c.fillRect(-26 * s, -6 * s, 52 * s, 8 * s);
  c.strokeRect(-26 * s, -6 * s, 52 * s, 8 * s);

  // 4 tiang marmer ramping
  for (const px of [-18, -6, 6, 18]) {
    c.fillStyle = '#faf2df';
    c.fillRect(px * s - 2 * s, -36 * s, 4 * s, 30 * s);
    c.strokeRect(px * s - 2 * s, -36 * s, 4 * s, 30 * s);
  }

  // Kubah hijau-emas
  const domeG = c.createLinearGradient(-24 * s, -60 * s, 24 * s, -34 * s);
  domeG.addColorStop(0, '#55c99f');
  domeG.addColorStop(0.55, '#258a6d');
  domeG.addColorStop(1, '#145244');
  c.fillStyle = domeG;
  c.beginPath();
  c.moveTo(-25 * s, -35 * s);
  c.quadraticCurveTo(0, -68 * s, 25 * s, -35 * s);
  c.closePath();
  c.fill();
  c.stroke();

  // Puncak emas
  c.fillStyle = '#f5cb5c';
  c.beginPath();
  c.arc(0, -56 * s, 3.2 * s, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Pohon cemara topiary kebun istana berundak bola */
function drawTopiaryTree(
  c: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
): void {
  const s = scale;
  c.save();
  // Pot batu krem
  drawPoly(
    c,
    [
      [x - 7 * s, baseY - 12 * s],
      [x + 7 * s, baseY - 12 * s],
      [x + 5 * s, baseY],
      [x - 5 * s, baseY],
    ],
    '#e8dac0',
    ARENA_INK,
    1.2,
  );
  // Batang kecil
  c.strokeStyle = '#5c3420';
  c.lineWidth = 2.4 * s;
  c.beginPath();
  c.moveTo(x, baseY - 12 * s);
  c.lineTo(x, baseY - 40 * s);
  c.stroke();

  // 2 bola dedaunan pangkas rapi
  for (const [cy, r] of [
    [baseY - 22 * s, 10 * s],
    [baseY - 38 * s, 7.2 * s],
  ]) {
    const g = c.createRadialGradient(x - r * 0.25, cy - r * 0.25, r * 0.1, x, cy, r);
    g.addColorStop(0, '#7cd86a');
    g.addColorStop(0.6, '#2d8e4e');
    g.addColorStop(1, '#164e36');
    c.fillStyle = g;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(x, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.restore();
}

/** Relung Prajurit Penjaga Nutcracker Mainan terukir pada dinding balairung */
function drawNutcrackerSentryAlcove(
  c: CanvasRenderingContext2D,
  x: number,
  botY: number,
  topY: number,
  w: number,
): void {
  const h = Math.max(88, botY - topY);
  const archR = w * 0.46;

  c.save();
  // Bayangan bingkai relung
  c.fillStyle = 'rgba(12, 4, 22, 0.36)';
  c.beginPath();
  c.roundRect(x - w * 0.56 + 5, topY + 4, w * 1.12, h + 6, [archR, archR, 4, 4]);
  c.fill();

  // Bingkai batu & ukiran emas luar
  const frG = c.createLinearGradient(x - w * 0.55, topY, x + w * 0.55, topY);
  frG.addColorStop(0, '#6c3e24');
  frG.addColorStop(0.5, '#9d6034');
  frG.addColorStop(1, '#4c2818');
  c.fillStyle = frG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(x, topY + archR, w * 0.54, Math.PI, 0);
  c.lineTo(x + w * 0.54, botY + 4);
  c.lineTo(x - w * 0.54, botY + 4);
  c.closePath();
  c.fill();
  c.stroke();

  // Rongga beludru hijau-zamrud gelap dalam relung
  c.fillStyle = '#122b25';
  c.strokeStyle = '#e8bd56';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, topY + archR + 3, w * 0.41, Math.PI, 0);
  c.lineTo(x + w * 0.41, botY - 8);
  c.lineTo(x - w * 0.41, botY - 8);
  c.closePath();
  c.fill();
  c.stroke();

  // Patung Prajurit Nutcracker Mainan sikap siap di dalam relung!
  const gy = botY - 12;
  const gs = Math.min(1.0, (h - 24) / 118);
  c.save();
  c.translate(x, gy);
  c.scale(gs, gs);

  // Pedestal kayu emas
  c.fillStyle = '#c89238';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.6;
  c.fillRect(-16, -8, 32, 8);
  c.strokeRect(-16, -8, 32, 8);

  // Sepatu bot hitam & celana putih prajurit
  c.fillStyle = '#201828';
  c.fillRect(-10, -24, 8, 16);
  c.fillRect(2, -24, 8, 16);
  c.fillStyle = '#f8f2e2';
  c.fillRect(-9.5, -39, 7.5, 16);
  c.fillRect(2, -39, 7.5, 16);

  // Jas merah seragam + sabuk hitam + kancing emas
  c.fillStyle = '#c8263b';
  c.beginPath();
  c.roundRect(-13, -68, 26, 31, 4);
  c.fill();
  c.stroke();
  c.fillStyle = '#1e1624';
  c.fillRect(-13, -47, 26, 5);
  c.fillStyle = '#f6cc5e';
  c.fillRect(-3, -47, 6, 5);
  for (const by of [-62, -56, -51]) {
    c.beginPath();
    c.moveTo(-7, by);
    c.lineTo(7, by);
    c.strokeStyle = '#f6cc5e';
    c.lineWidth = 1.8;
    c.stroke();
  }
  // Epaulet bahu emas
  c.fillStyle = '#f6cc5e';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(-13, -64, 4.5, 0, Math.PI * 2);
  c.arc(13, -64, 4.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Kepala kayu + kumis & janggut putih + mata kancing
  c.fillStyle = '#f5cfb0';
  c.beginPath();
  c.roundRect(-9.5, -86, 19, 19, 4);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-11, -72);
  c.quadraticCurveTo(0, -76, 11, -72);
  c.lineTo(7, -64);
  c.lineTo(0, -60);
  c.lineTo(-7, -64);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#1d1226';
  c.beginPath();
  c.arc(-3.6, -79, 1.8, 0, Math.PI * 2);
  c.arc(3.6, -79, 1.8, 0, Math.PI * 2);
  c.fill();

  // Topi Shako tinggi berpelipit emas
  c.fillStyle = '#241a2e';
  c.beginPath();
  c.roundRect(-11, -109, 22, 24, [3, 3, 1, 1]);
  c.fill();
  c.stroke();
  c.fillStyle = '#f6cc5e';
  c.fillRect(-11, -90, 22, 4);
  drawStar4(c, 0, -98, 5, '#ffe288');

  // Tombak halberd miniatur tegak di tangan kanan
  c.strokeStyle = '#754224';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(15, -8);
  c.lineTo(15, -104);
  c.stroke();
  c.fillStyle = '#f2c85c';
  drawPoly(
    c,
    [
      [15, -112],
      [19, -102],
      [15, -94],
      [11, -102],
    ],
    '#f2c85c',
    ARENA_INK,
    1.2,
  );
  c.restore();
  c.restore();
}

/** Tombak Halberd emas bersilang pada perisai zamrud */
function drawCrossedHalberdsEmblem(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);

  // Dua tangkai halberd bersilang
  for (const ang of [-0.46, 0.46]) {
    c.save();
    c.rotate(ang);
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 6.2;
    c.beginPath();
    c.moveTo(0, 36);
    c.lineTo(0, -40);
    c.stroke();
    c.strokeStyle = '#8b4e2b';
    c.lineWidth = 3;
    c.stroke();

    // Mata kapak & tombak emas
    drawPoly(
      c,
      [
        [0, -52],
        [4.5, -36],
        [0, -30],
        [-4.5, -36],
      ],
      '#f6cc5e',
      ARENA_INK,
      1.6,
    );
    drawPoly(
      c,
      [
        [2, -37],
        [15, -42],
        [13, -25],
        [2, -28],
      ],
      '#e5b244',
      ARENA_INK,
      1.6,
    );
    c.restore();
  }

  // Perisai zamrud-emas di titik silang
  drawPoly(
    c,
    [
      [-15, -15],
      [15, -15],
      [15, 4],
      [0, 18],
      [-15, 4],
    ],
    '#1f6f58',
    '#f5cb5c',
    2.8,
  );
  drawStar4(c, 0, -2, 7.5, '#ffe58f');
  c.restore();
}

/** Lokasi Jam Bandul Raksasa Valen & Candelabra agar animasi pendulum + api 100% terkunci */
function getValenMidAnchors(cam: ArenaCamera): {
  clockX: number;
  clockBotY: number;
  clockTopY: number;
  clockW: number;
  dialX: number;
  dialY: number;
  dialR: number;
  pendPivotX: number;
  pendPivotY: number;
  pendLen: number;
  chandeliers: Array<{ x: number; y: number; scale: number }>;
  floorCandelabras: Array<{ x: number; y: number; scale: number }>;
} {
  const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
  const clkBot = leftWallPoint(0.642, 0);
  const clkTop = leftWallPoint(0.642, 0.50);
  const clkH = Math.max(150, clkBot.y - clkTop.y);
  const clkW = Math.max(66, clkH * 0.42);
  const dialR = clkW * 0.34;
  const dialY = clkTop.y + clkH * 0.255;
  const pendPivotY = dialY + dialR + 12;
  const pendLen = Math.max(38, clkH * 0.34);

  const ch1 = leftWallPoint(0.32, 0.52);
  const ch2 = leftWallPoint(0.80, 0.54);
  const ch3 = rightWallPoint(0.31, 0.56);

  const fC1 = cam.proj(325, 0, 770);
  const fC2 = cam.proj(755, 0, 620);

  return {
    clockX: clkBot.x,
    clockBotY: clkBot.y,
    clockTopY: clkTop.y,
    clockW: clkW,
    dialX: clkBot.x,
    dialY,
    dialR,
    pendPivotX: clkBot.x,
    pendPivotY,
    pendLen,
    chandeliers: [
      { x: ch1.x, y: Math.max(38, ch1.y + 8), scale: 0.92 },
      { x: ch2.x, y: Math.max(44, ch2.y + 12), scale: 0.78 },
      { x: ch3.x, y: Math.max(38, ch3.y + 8), scale: 0.84 },
    ],
    floorCandelabras: [
      { x: fC1.x, y: fC1.y, scale: fC1.s },
      { x: fC2.x, y: fC2.y, scale: fC2.s },
    ],
  };
}

/** Lampu Gantung Kristal & Kuningan Balairung */
function drawBallroomChandelier(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  const s = scale;
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);

  // Rantai gantung ke langit-langit
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, -80);
  c.lineTo(0, -10);
  c.stroke();
  c.strokeStyle = '#e8bd56';
  c.lineWidth = 2;
  c.stroke();

  // Pendar lembut dasar lampu gantung
  drawRadialGlow(c, 0, 4, 6, 74, 'rgba(255, 232, 152, 0.34)', 'rgba(255, 214, 114, 0)');

  // Batang poros emas berukir + bola kristal bawah
  c.fillStyle = '#e8bd56';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-4.5, -14, 9, 34, 4);
  c.fill();
  c.stroke();

  // 4 lengan lengkung barok + lilin gading
  for (const dx of [-34, -15, 15, 34]) {
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(0, 12);
    c.quadraticCurveTo(dx * 0.55, 22, dx, 2);
    c.stroke();
    c.strokeStyle = '#f2c85b';
    c.lineWidth = 2;
    c.stroke();

    // Mangkuk lilin & batang lilin
    c.fillStyle = '#f2c85b';
    c.fillRect(dx - 5, 1, 10, 4);
    c.fillStyle = '#fff9e6';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.3;
    c.fillRect(dx - 2.6, -12, 5.2, 13);
    c.strokeRect(dx - 2.6, -12, 5.2, 13);

    // Tetesan kristal menggantung di bawah lengan
    c.fillStyle = '#e4f8ff';
    c.beginPath();
    c.moveTo(dx, 6);
    c.lineTo(dx + 3, 13);
    c.lineTo(dx, 19);
    c.lineTo(dx - 3, 13);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Kristal pusat bawah
  c.fillStyle = '#e8faff';
  c.beginPath();
  c.moveTo(0, 20);
  c.lineTo(5, 29);
  c.lineTo(0, 38);
  c.lineTo(-5, 29);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

/** Candelabra lantai kuningan bertangkai 3 lilin */
function drawFloorCandelabra(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
): void {
  const s = scale;
  c.save();
  c.translate(bx, by);
  // Bayangan lantai
  c.fillStyle = 'rgba(12, 4, 22, 0.42)';
  c.beginPath();
  c.ellipse(0, 3, 22 * s, 7 * s, 0, 0, Math.PI * 2);
  c.fill();

  // Alas kaki kuningan berundak
  drawPoly(
    c,
    [
      [-16 * s, 2],
      [16 * s, 2],
      [10 * s, -12 * s],
      [-10 * s, -12 * s],
    ],
    '#d9a443',
    ARENA_INK,
    1.8,
  );
  // Tiang langsing
  c.strokeStyle = ARENA_INK;
  c.lineWidth = Math.max(3.6, 6.5 * s);
  c.beginPath();
  c.moveTo(0, -10 * s);
  c.lineTo(0, -148 * s);
  c.stroke();
  c.strokeStyle = '#f5cb5c';
  c.lineWidth = Math.max(1.8, 3.2 * s);
  c.stroke();

  // 3 lengan lilin atas
  for (const dx of [-22, 0, 22]) {
    if (dx !== 0) {
      c.strokeStyle = ARENA_INK;
      c.lineWidth = Math.max(2.4, 4 * s);
      c.beginPath();
      c.moveTo(0, -126 * s);
      c.quadraticCurveTo(dx * 0.6 * s, -118 * s, dx * s, -142 * s);
      c.stroke();
      c.strokeStyle = '#f2c85b';
      c.lineWidth = Math.max(1.2, 2 * s);
      c.stroke();
    }
    const topY = dx === 0 ? -150 * s : -142 * s;
    c.fillStyle = '#fff8e2';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.fillRect((dx - 3) * s, topY - 16 * s, 6 * s, 16 * s);
    c.strokeRect((dx - 3) * s, topY - 16 * s, 6 * s, 16 * s);
  }
  c.restore();
}

// ============================================================================
// ISTANA 2: `exp_root` - Balairung Kenari & Menara Jam Valen (Smaragdia)
// ============================================================================

const exp_root: ArenaPainter6Layer = {
  // ---- LAPISAN 1: LANGIT PAGI CERAH KERAJAAN SMARAGDIA (1.00x) ----
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyBot = cam.floorHorizonY + 90;

    const skyG = c.createLinearGradient(0, -24, 0, skyBot);
    skyG.addColorStop(0, '#4696e8');
    skyG.addColorStop(0.38, '#80d4fa');
    skyG.addColorStop(0.74, '#dff6ec');
    skyG.addColorStop(0.93, '#fff3cc');
    skyG.addColorStop(1, '#ffe2a4');
    c.fillStyle = skyG;
    c.fillRect(-68, -28, w + 136, skyBot + 40);

    // Matahari hangat lembut
    const sunX = w * 0.28;
    const sunY = Math.max(54, cam.height * 0.13);
    drawRadialGlow(c, sunX, sunY, 10, 220, 'rgba(255, 248, 206, 0.72)', 'rgba(255, 234, 158, 0)');
    drawRadialGlow(c, sunX, sunY, 4, 82, 'rgba(255, 254, 236, 0.95)', 'rgba(255, 238, 174, 0)');
    c.fillStyle = '#fffef2';
    c.beginPath();
    c.arc(sunX, sunY, 20, 0, Math.PI * 2);
    c.fill();

    // 5 awan buku cerita megah berwarna krim-gading & lembayung halus
    drawVolumetricCloud(c, w * 0.12, cam.height * 0.15, 1.04, '#fffef6', '#fff6e8', '#c3d2ee', '#98addb');
    drawVolumetricCloud(c, w * 0.36, cam.height * 0.12, 1.14, '#fffef6', '#fff6e8', '#c3d2ee', '#98addb');
    drawVolumetricCloud(c, w * 0.56, cam.height * 0.17, 0.94, '#fffef6', '#fff6e8', '#c3d2ee', '#98addb');
    drawVolumetricCloud(c, w * 0.79, cam.height * 0.13, 1.06, '#fffef6', '#fff6e8', '#c3d2ee', '#98addb');
    drawVolumetricCloud(c, w * 0.95, cam.height * 0.18, 0.88, '#fffef6', '#fff6e8', '#c3d2ee', '#98addb');

    // Merpati istana terbang di kejauhan
    drawSkyBirds(c, w * 0.22, cam.height * 0.20, 0.85, 'rgba(255, 252, 244, 0.82)');
    drawSkyBirds(c, w * 0.74, cam.height * 0.16, 0.82, 'rgba(54, 42, 86, 0.45)');
  },

  // ---- LAPISAN 2: KEBUN SEMANGGI & MENARA KASTIL DONGENG SMARAGDIA (0.72x) ----
  paintNearVista(c, cam) {
    const w = cam.width;
    const base = cam.floorHorizonY + 84;
    const horizon = cam.floorHorizonY - 70;
    const { leftWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);

    // 1. Pegunungan jauh hijau-giok lembut
    const farG = c.createLinearGradient(0, horizon - 50, 0, horizon + 60);
    farG.addColorStop(0, '#7cc4b4');
    farG.addColorStop(1, '#448a7e');
    c.fillStyle = farG;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 8);
    c.quadraticCurveTo(w * 0.14, horizon - 44, w * 0.30, horizon - 12);
    c.quadraticCurveTo(w * 0.48, horizon - 52, w * 0.66, horizon - 14);
    c.quadraticCurveTo(w * 0.84, horizon - 46, w + 50, horizon - 4);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Kabut emas tipis di dasar lembah
    const mistG = c.createLinearGradient(0, horizon - 6, 0, horizon + 44);
    mistG.addColorStop(0, 'rgba(255, 248, 222, 0.46)');
    mistG.addColorStop(1, 'rgba(255, 248, 222, 0)');
    c.fillStyle = mistG;
    c.fillRect(-50, horizon - 6, w + 100, 52);

    // 2. Gugusan Kastil Dongeng Barat (tampak lewat Jendela #1) & Timur (tampak lewat Jendela #3!)
    const win1Mid = leftWallPoint(0.30, 0.36);
    const win2Mid = leftWallPoint(0.48, 0.37);
    const win3Mid = leftWallPoint(0.80, 0.37);
    const vistaScale = Math.max(0.60, Math.min(0.98, cam.height / 760));

    drawDistantCastleTurrets(c, win1Mid.x + 12, win1Mid.y + 40, vistaScale * 0.94, '#2da17f', '#155c4e', '#d62840');
    drawDistantCastleTurrets(c, win3Mid.x + 8, win3Mid.y + 42, vistaScale * 1.02, '#34ae88', '#165f50', '#d62840');

    // 3. Perbukitan Taman Semanggi berlapis
    const h1G = c.createLinearGradient(0, horizon + 12, 0, base);
    h1G.addColorStop(0, '#62ca6b');
    h1G.addColorStop(0.5, '#3aa052');
    h1G.addColorStop(1, '#226b3e');
    c.fillStyle = h1G;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 30);
    c.bezierCurveTo(w * 0.18, horizon + 2, w * 0.36, horizon + 40, w * 0.56, horizon + 14);
    c.bezierCurveTo(w * 0.74, horizon - 6, w * 0.90, horizon + 30, w + 50, horizon + 12);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Pita puncak bukit cerah
    c.strokeStyle = '#a4ed7e';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-48, horizon + 30);
    c.bezierCurveTo(w * 0.18, horizon + 2, w * 0.36, horizon + 40, w * 0.56, horizon + 14);
    c.bezierCurveTo(w * 0.74, horizon - 6, w * 0.90, horizon + 30, w + 48, horizon + 12);
    c.stroke();

    // 4. Gazebo Taman Istana berkubah tembaga-zamrud (tampak melalui Jendela #2!)
    drawGardenGazebo(c, win2Mid.x + 8, win2Mid.y + 52, vistaScale * 1.04);

    // 5. Teras Kebun Berpagar Batu Gading & Topiary Berbaris
    const nearG = c.createLinearGradient(0, horizon + 50, 0, base);
    nearG.addColorStop(0, '#4bb359');
    nearG.addColorStop(0.5, '#2b8445');
    nearG.addColorStop(1, '#1a5634');
    c.fillStyle = nearG;
    c.beginPath();
    c.moveTo(-50, base);
    c.lineTo(-50, horizon + 60);
    c.quadraticCurveTo(w * 0.25, horizon + 40, w * 0.52, horizon + 62);
    c.quadraticCurveTo(w * 0.78, horizon + 38, w + 50, horizon + 58);
    c.lineTo(w + 50, base);
    c.closePath();
    c.fill();

    // Pagar langkan batu taman istana (garden balustrade)
    const balY = horizon + 74;
    c.fillStyle = '#f2e6ce';
    c.strokeStyle = 'rgba(34, 22, 52, 0.52)';
    c.lineWidth = 1.3;
    c.fillRect(-46, balY, w + 92, 6);
    c.strokeRect(-46, balY, w + 92, 6);
    c.fillRect(-46, balY + 18, w + 92, 7);
    for (let x = -30; x <= w + 30; x += 22) {
      c.fillStyle = '#e7d7ba';
      c.fillRect(x - 2.5, balY + 6, 5, 12);
    }

    // Pepohonan ek, cemara & topiary pangkas rapi
    for (const [tx, ty, th] of [
      [w * 0.05, horizon + 76, 52],
      [w * 0.22, horizon + 74, 46],
      [w * 0.39, horizon + 76, 50],
      [w * 0.68, horizon + 74, 48],
      [w * 0.91, horizon + 76, 54],
    ] as Array<[number, number, number]>) {
      drawStorybookPine(c, tx, ty, th);
    }
    for (const [ox, oy, oh] of [
      [w * 0.14, horizon + 82, 54],
      [w * 0.54, horizon + 80, 50],
      [w * 0.85, horizon + 82, 52],
    ] as Array<[number, number, number]>) {
      drawStorybookOak(c, ox, oy, oh);
    }
    for (const frac of [0.10, 0.27, 0.45, 0.62, 0.77, 0.94]) {
      drawTopiaryTree(c, w * frac, balY + 24, vistaScale * 0.92);
    }

    // Semak mawar merah & bunga semanggi putih-emas tepat di bawah jendela
    for (let i = 0; i < 24; i++) {
      const fx = -30 + (i / 23) * (w + 60);
      const fy = balY + 34 + (i % 3) * 6;
      c.fillStyle = i % 2 === 0 ? '#1e693f' : '#2e884d';
      c.beginPath();
      c.arc(fx, fy, 17 + (i % 3) * 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = i % 3 === 0 ? '#e63950' : '#fff4c8';
      c.beginPath();
      c.arc(fx - 4, fy - 4, 2.6, 0, Math.PI * 2);
      c.arc(fx + 5, fy - 2, 2.3, 0, Math.PI * 2);
      c.fill();
    }
  },

  // ---- LAPISAN 3: DINDING BATU KREM, PANEL KENARI EMAS & RELUNG TAKHTA VALEN (0.42x) ----
  paintBackWall(c, cam) {
    const walls = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const { leftWallPoint, rightWallPoint } = walls;

    // 1. Dinding Kiri-Belakang: batu kapur krem-gading istana & panel damask zamrud
    const leftGrad = c.createLinearGradient(0, -18, cam.cornerX, cam.cornerFloorY);
    leftGrad.addColorStop(0, '#f0e2c6');
    leftGrad.addColorStop(0.55, '#dec8a2');
    leftGrad.addColorStop(1, '#c2a77d');
    drawPoly(c, walls.leftPts, leftGrad, null);

    c.save();
    c.beginPath();
    c.moveTo(walls.leftPts[0][0], walls.leftPts[0][1]);
    for (let i = 1; i < walls.leftPts.length; i++) c.lineTo(walls.leftPts[i][0], walls.leftPts[i][1]);
    c.closePath();
    c.clip();

    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      18,
      18,
      'rgba(104, 78, 52, 0.22)',
      'rgba(255, 250, 236, 0.24)',
      'rgba(96, 68, 42, 0.09)',
    );

    // Panel bingkai damask zamrud-emas di bagian tengah dinding (latar Menara Jam Kenari!)
    const pC0 = leftWallPoint(0.565, 0.205);
    const pC1 = leftWallPoint(0.715, 0.205);
    const pC2 = leftWallPoint(0.715, 0.535);
    const pC3 = leftWallPoint(0.565, 0.535);
    drawPoly(
      c,
      [
        [pC0.x, pC0.y],
        [pC1.x, pC1.y],
        [pC2.x, pC2.y],
        [pC3.x, pC3.y],
      ],
      '#1e5746',
      '#e5b84f',
      2.6,
    );

    // Wainscoting kayu kenari berukir emas
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.192, 12, '#623722', '#472518', '#e5b954');

    // Lis frieze barok bersepuh emas di bagian atas dinding kiri
    const f0 = leftWallPoint(0, 0.53);
    const f1 = leftWallPoint(1, 0.56);
    const f2 = leftWallPoint(1, 0.62);
    const f3 = leftWallPoint(0, 0.59);
    drawPoly(
      c,
      [
        [f0.x, f0.y],
        [f1.x, f1.y],
        [f2.x, f2.y],
        [f3.x, f3.y],
      ],
      '#4f2b1c',
      '#f2c85c',
      2.4,
    );
    // Medali zamrud berkala di frieze atas
    for (let i = 1; i <= 9; i++) {
      const u = i / 10;
      const mp = leftWallPoint(u, 0.565 + u * 0.015);
      c.fillStyle = '#257d62';
      c.strokeStyle = '#f5cb5c';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(mp.x, mp.y, 4.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // 2. Dinding Kanan-Belakang (Dinding Takhta Valen): Damask Zamrud Kerajaan Gelap
    const rightGrad = c.createLinearGradient(cam.cornerX, -18, cam.width + 40, cam.cornerFloorY);
    rightGrad.addColorStop(0, '#1c4f41');
    rightGrad.addColorStop(0.55, '#13372f');
    rightGrad.addColorStop(1, '#0c2320');
    drawPoly(c, walls.rightPts, rightGrad, null);

    c.save();
    c.beginPath();
    c.moveTo(walls.rightPts[0][0], walls.rightPts[0][1]);
    for (let i = 1; i < walls.rightPts.length; i++) c.lineTo(walls.rightPts[i][0], walls.rightPts[i][1]);
    c.closePath();
    c.clip();

    // Motif belah ketupat damask emas lembut pada dinding kanan
    c.strokeStyle = 'rgba(242, 202, 98, 0.09)';
    c.lineWidth = 1.2;
    for (let r = 2; r < 11; r++) {
      for (let col = 0; col < 10; col++) {
        const u = (col + (r % 2) * 0.5) / 10;
        const v = r / 16;
        const pT = rightWallPoint(u, v + 0.025);
        const pR = rightWallPoint(u + 0.032, v);
        const pB = rightWallPoint(u, v - 0.025);
        const pL = rightWallPoint(u - 0.032, v);
        c.beginPath();
        c.moveTo(pT.x, pT.y);
        c.lineTo(pR.x, pR.y);
        c.lineTo(pB.x, pB.y);
        c.lineTo(pL.x, pL.y);
        c.closePath();
        c.stroke();
      }
    }
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.192, 9, '#4c291b', '#361b14', '#e0b34c');
    c.restore();

    // 3. Relung Takhta Kerajaan Nutcracker di belakang Jenderal Valen (u = 0.11..0.53)
    const bayU0 = 0.11;
    const bayU1 = 0.53;
    const bayVBot = 0.0;
    const bayVTop = 0.55;
    const bayCenter = rightWallPoint((bayU0 + bayU1) * 0.5, 0.25);

    c.save();
    c.beginPath();
    tracePerspectiveArchPath(c, rightWallPoint, bayU0, bayU1, bayVBot, bayVTop);
    const nicheG = c.createRadialGradient(
      bayCenter.x,
      bayCenter.y,
      16,
      bayCenter.x,
      bayCenter.y,
      Math.max(155, cam.height * 0.34),
    );
    nicheG.addColorStop(0, '#461224');
    nicheG.addColorStop(0.58, '#280a18');
    nicheG.addColorStop(1, '#14050e');
    c.fillStyle = nicheG;
    c.fill();

    // Garis sinar emas samar menyebar dari belakang mahkota takhta
    c.clip();
    const crestFocus = rightWallPoint(0.32, 0.32);
    c.strokeStyle = 'rgba(245, 206, 102, 0.12)';
    c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(crestFocus.x, crestFocus.y);
      c.lineTo(crestFocus.x + Math.cos(a) * 180, crestFocus.y + Math.sin(a) * 180);
      c.stroke();
    }
    c.restore();

    // Bingkai lengkung barok kayu kenari & sepuhan emas tebal
    c.save();
    c.beginPath();
    tracePerspectiveArchPath(c, rightWallPoint, bayU0, bayU1, bayVBot, bayVTop);
    c.strokeStyle = '#633620';
    c.lineWidth = 15;
    c.lineJoin = 'round';
    c.stroke();
    c.strokeStyle = '#f5cb5c';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();

    // Lambang Mahkota Nutcracker & Pedang Bersilang di puncak relung takhta
    const coatPt = rightWallPoint(0.32, 0.485);
    const cs = Math.max(0.76, coatPt.s * 1.48);
    c.save();
    c.translate(coatPt.x, coatPt.y);
    c.scale(cs, cs);
    // Pedang upacara bersilang
    for (const sgn of [-1, 1]) {
      c.save();
      c.rotate(sgn * 0.52);
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-36, 0);
      c.lineTo(36, 0);
      c.stroke();
      c.strokeStyle = '#f2eef8';
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = '#f5cb5c';
      c.fillRect(-26, -6, 4, 12);
      c.restore();
    }
    // Perisai merah-emas
    drawPoly(
      c,
      [
        [-22, -14],
        [22, -14],
        [20, 6],
        [0, 22],
        [-20, 6],
      ],
      '#b81f36',
      '#f5cb5c',
      3,
    );
    // Mahkota kerajaan di puncak perisai
    drawPoly(
      c,
      [
        [-16, -15],
        [-18, -30],
        [-7, -22],
        [0, -34],
        [7, -22],
        [18, -30],
        [16, -15],
      ],
      '#f6cc5e',
      ARENA_INK,
      2,
    );
    drawStar4(c, 0, 2, 9, '#fff0ad');
    c.restore();

    // 4. Potong 3 Jendela Gotik Tinggi Dinding Kiri (tembus ke Langit & Kebun Kastil!)
    for (const win of VALEN_LEFT_WINDOWS) {
      carvePerspectiveArchWindow(
        c,
        leftWallPoint,
        win.u0,
        win.u1,
        win.vBot,
        win.vTop,
        '#cbb38c',
        '#5d3420',
        '#f2c85c',
        '#4c2a1b',
        win.panesX,
        win.panesY,
        'left',
      );
      drawWindowArchCrownAccent(
        c,
        leftWallPoint,
        win,
        '#e5b84f',
        '#f2c85c',
        'rgba(46, 176, 132, 0.20)',
      );
    }

    // Jendela galeri kanan jauh (u = 0.585..0.72)
    carvePerspectiveArchWindow(
      c,
      rightWallPoint,
      0.585,
      0.72,
      0.20,
      0.51,
      '#153b31',
      '#4e2b1b',
      '#e8bd54',
      '#422419',
      2,
      3,
      'right',
    );
    drawWindowArchCrownAccent(
      c,
      rightWallPoint,
      { u0: 0.585, u1: 0.72, vBot: 0.20, vTop: 0.51, panesX: 2, panesY: 3 },
      '#e5b84f',
      '#f2c85c',
      'rgba(220, 48, 76, 0.18)',
    );

    // Bayangan AO sudut dalam ruangan
    const cTop = walls.cornerTop;
    const cBot = walls.cornerBot;
    const cornerAo = c.createLinearGradient(cBot.x - 24, 0, cBot.x + 24, 0);
    cornerAo.addColorStop(0, 'rgba(12, 4, 20, 0)');
    cornerAo.addColorStop(0.5, 'rgba(12, 4, 20, 0.46)');
    cornerAo.addColorStop(1, 'rgba(12, 4, 20, 0)');
    c.fillStyle = cornerAo;
    c.fillRect(cBot.x - 24, cTop.y, 48, cBot.y - cTop.y + 40);
  },

  // ---- LAPISAN 4: PILAR KORINTUS 3D, MENARA JAM KENARI, TIRAI BELUDRU & PENJAGA (0.20x) ----
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const anchors = getValenMidAnchors(cam);

    // 1. Tirai beludru merah tua berlipat + ikatan emas mengapit Jendela Gotik & Relung Takhta
    const w1L = leftWallPoint(VALEN_LEFT_WINDOWS[0].u0, 0.53);
    const w1B = leftWallPoint(VALEN_LEFT_WINDOWS[0].u0, 0.18);
    drawDrapedVelvetCurtain(c, w1L.x - 4, w1L.y - 6, w1B.y + 18, 34 * w1L.s * 1.4, 'left', '#d62842', '#9e172f', '#570c1c', '#f5cb5c');

    const w2R = leftWallPoint(VALEN_LEFT_WINDOWS[1].u1, 0.54);
    const w2B = leftWallPoint(VALEN_LEFT_WINDOWS[1].u1, 0.18);
    drawDrapedVelvetCurtain(c, w2R.x + 4, w2R.y - 6, w2B.y + 18, 30 * w2R.s * 1.4, 'right', '#d62842', '#9e172f', '#570c1c', '#f5cb5c');

    const w3L = leftWallPoint(VALEN_LEFT_WINDOWS[2].u0, 0.55);
    const w3B = leftWallPoint(VALEN_LEFT_WINDOWS[2].u0, 0.19);
    drawDrapedVelvetCurtain(c, w3L.x - 4, w3L.y - 6, w3B.y + 18, 28 * w3L.s * 1.4, 'left', '#d62842', '#9e172f', '#570c1c', '#f5cb5c');

    // Sepasang tirai kerajaan mengapit kiri-kanan Relung Takhta Valen
    const throneLT = rightWallPoint(0.11, 0.55);
    const throneLB = rightWallPoint(0.11, 0.02);
    drawDrapedVelvetCurtain(c, throneLT.x - 6, throneLT.y - 8, throneLB.y + 10, 42 * throneLT.s * 1.4, 'left', '#db2b45', '#9e162f', '#580b1d', '#f5cb5c');

    const throneRT = rightWallPoint(0.53, 0.55);
    const throneRB = rightWallPoint(0.53, 0.02);
    drawDrapedVelvetCurtain(c, throneRT.x + 6, throneRT.y - 8, throneRB.y + 10, 42 * throneRT.s * 1.4, 'right', '#db2b45', '#9e162f', '#580b1d', '#f5cb5c');

    // 2. 5 Pilar Marmer Korintus Fluted 3D Berdiri Bebas dengan Kapital Emas
    const leftCols: Array<{ u: number; wF: number; wS: number }> = [
      { u: 0.212, wF: 29, wS: 13 },
      { u: 0.395, wF: 25, wS: 12 },
      { u: 0.562, wF: 23, wS: 11 },
      { u: 0.992, wF: 22, wS: 11 },
    ];
    for (const p of leftCols) {
      const bot = leftWallPoint(p.u, 0);
      const top = leftWallPoint(p.u, 0.68);
      const wF = Math.max(15, p.wF * bot.s * 1.25);
      const wS = Math.max(7, p.wS * bot.s * 1.25);
      drawFreestanding3DPillar(
        c,
        bot.x,
        Math.min(-12, top.y),
        bot.y + 8,
        wF,
        wS,
        1,
        '#faf0db',
        '#d7c19c',
        '#9f8764',
        '#e8bd54',
        true,
      );
      // Cincin emas & volut gulungan kapital Korintus di batas atas jendela
      const ringY = Math.max(24, leftWallPoint(p.u, 0.52).y);
      c.fillStyle = '#f2c85c';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(bot.x - wF * 0.64, ringY, wF + wS + 8, 9, 3);
      c.fill();
      c.stroke();
      // Volut spiral kanan-kiri kapital
      c.beginPath();
      c.arc(bot.x - wF * 0.52, ringY + 12, 4.5, 0, Math.PI * 2);
      c.arc(bot.x + wF * 0.52 + wS * 0.6, ringY + 12, 4.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Pilar Korintus Kanan mengapit Relung Takhta
    const rColBot = rightWallPoint(0.558, 0);
    const rColTop = rightWallPoint(0.558, 0.68);
    drawFreestanding3DPillar(
      c,
      rColBot.x,
      Math.min(-12, rColTop.y),
      rColBot.y + 8,
      Math.max(16, 26 * rColBot.s * 1.25),
      Math.max(8, 12 * rColBot.s * 1.25),
      -1,
      '#f5e8ce',
      '#cbb38b',
      '#8d7553',
      '#e8bd54',
      true,
    );

    // 3. Relung Prajurit Penjaga Nutcracker Mainan mengapit sudut istana (u=0.92 kiri & u=0.055 kanan)
    const s1Bot = leftWallPoint(0.92, 0.02);
    const s1Top = leftWallPoint(0.92, 0.42);
    drawNutcrackerSentryAlcove(c, s1Bot.x, s1Bot.y + 4, s1Top.y, Math.max(36, 56 * s1Bot.s));

    const s2Bot = rightWallPoint(0.055, 0.02);
    const s2Top = rightWallPoint(0.055, 0.42);
    drawNutcrackerSentryAlcove(c, s2Bot.x, s2Bot.y + 4, s2Top.y, Math.max(36, 56 * s2Bot.s));

    // Tombak halberd bersilang & panji kerajaan bermahkota
    const hb1 = leftWallPoint(0.395, 0.34);
    drawCrossedHalberdsEmblem(c, hb1.x + 2, hb1.y, Math.max(0.55, hb1.s * 0.95));

    const banL = leftWallPoint(0.562, 0.47);
    drawBannerFlag(c, banL.x + 2, banL.y, 28 * banL.s * 1.4, 78 * banL.s * 1.4, '#1e765a', '#0f4134', '#f5cb5c', 'crown');

    const banR = rightWallPoint(0.558, 0.48);
    drawBannerFlag(c, banR.x + 26, banR.y, 32 * banR.s * 1.35, 86 * banR.s * 1.35, '#b82038', '#680e20', '#f5cb5c', 'crown');

    // 4. MENARA JAM BANDUL RAKSASA KENARI BERUKIR (pusat kiri-tengah, x ~ 505, sangat ikonik!)
    const cx = anchors.clockX;
    const cBot = anchors.clockBotY;
    const cTop = anchors.clockTopY;
    const cw = anchors.clockW;
    const ch = cBot - cTop;

    c.save();
    // Bayangan jatuh menara jam ke dinding belakang
    c.fillStyle = 'rgba(12, 4, 22, 0.42)';
    c.beginPath();
    c.roundRect(cx - cw * 0.56 + 9, cTop - 16, cw * 1.24, ch + 26, 8);
    c.fill();

    // Sisi samping 3D badan jam (ketebalan nyata!)
    const sideW = cw * 0.22;
    drawPoly(
      c,
      [
        [cx + cw * 0.48, cTop + ch * 0.06],
        [cx + cw * 0.48 + sideW, cTop + ch * 0.03],
        [cx + cw * 0.48 + sideW, cBot + 4],
        [cx + cw * 0.48, cBot + 8],
      ],
      '#3a1e14',
      ARENA_INK,
      2.2,
    );

    // Badan utama kayu kenari tua bergradasi
    const clkG = c.createLinearGradient(cx - cw * 0.5, cTop, cx + cw * 0.5, cTop);
    clkG.addColorStop(0, '#7a4526');
    clkG.addColorStop(0.42, '#9a5b32');
    clkG.addColorStop(0.75, '#68381e');
    clkG.addColorStop(1, '#472415');
    c.fillStyle = clkG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;

    // Alas plinth bawah berundak
    c.beginPath();
    c.roundRect(cx - cw * 0.56, cBot - ch * 0.22, cw * 1.12, ch * 0.24 + 8, 4);
    c.fill();
    c.stroke();
    // Panel ukiran zamrud-emas pada alas plinth
    c.fillStyle = '#1b5a47';
    c.strokeStyle = '#e8bd54';
    c.lineWidth = 1.8;
    c.beginPath();
    c.roundRect(cx - cw * 0.40, cBot - ch * 0.17, cw * 0.80, ch * 0.12, 3);
    c.fill();
    c.stroke();

    // Batang tengah menara jam (ruang kaca bandul!)
    c.fillStyle = clkG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.fillRect(cx - cw * 0.46, cTop + ch * 0.36, cw * 0.92, ch * 0.44);
    c.strokeRect(cx - cw * 0.46, cTop + ch * 0.36, cw * 0.92, ch * 0.44);

    // Rongga kaca gelap ruang bandul (tempat bandul emas berayun 60 FPS pada drawDynamicLife!)
    const chamTop = anchors.pendPivotY - 6;
    const chamH = anchors.pendLen + 26;
    const chamW = cw * 0.60;
    const chamG = c.createLinearGradient(cx, chamTop, cx, chamTop + chamH);
    chamG.addColorStop(0, '#140914');
    chamG.addColorStop(0.5, '#261420');
    chamG.addColorStop(1, '#120812');
    c.fillStyle = chamG;
    c.strokeStyle = '#f2c85b';
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(cx - chamW * 0.5, chamTop, chamW, chamH, [chamW * 0.35, chamW * 0.35, 4, 4]);
    c.fill();
    c.stroke();

    // Kolom kecil kuningan di sisi kiri-kanan kaca bandul
    for (const sgn of [-1, 1]) {
      c.fillStyle = '#d9a443';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.4;
      c.fillRect(cx + sgn * cw * 0.39 - 2.5, chamTop, 5, chamH);
      c.strokeRect(cx + sgn * cw * 0.39 - 2.5, chamTop, 5, chamH);
    }

    // Kepala Jam (hood) & Pedimen Leher Angsa Barok + Mahkota Puncak Emas
    c.fillStyle = clkG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.roundRect(cx - cw * 0.54, cTop + ch * 0.08, cw * 1.08, ch * 0.32, 5);
    c.fill();
    c.stroke();

    // Pedimen lengkung leher angsa (swan-neck baroque pediment)
    c.fillStyle = '#754123';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(cx - cw * 0.62, cTop + ch * 0.09);
    c.bezierCurveTo(cx - cw * 0.54, cTop - 16, cx - cw * 0.22, cTop - 22, cx - cw * 0.12, cTop - 2);
    c.lineTo(cx + cw * 0.12, cTop - 2);
    c.bezierCurveTo(cx + cw * 0.22, cTop - 22, cx + cw * 0.54, cTop - 16, cx + cw * 0.62, cTop + ch * 0.09);
    c.closePath();
    c.fill();
    c.stroke();

    // Lis emas mengikuti pedimen & finial mahkota puncak
    c.fillStyle = '#f6cc5e';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(cx - cw * 0.14, cTop - 6, 4.2, 0, Math.PI * 2);
    c.arc(cx + cw * 0.14, cTop - 6, 4.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Menara finial emas tengah puncak jam
    drawPoly(
      c,
      [
        [cx - 6, cTop - 1],
        [cx - 4, cTop - 18],
        [cx, cTop - 28],
        [cx + 4, cTop - 18],
        [cx + 6, cTop - 1],
      ],
      '#f6cc5e',
      ARENA_INK,
      1.8,
    );

    // Muka Dial Jam Gading + Cincin Filigree Emas + Angka Romawi
    const dr = anchors.dialR;
    const dy = anchors.dialY;
    c.fillStyle = '#f2c85b';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(cx, dy, dr + 4.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#fff9e6';
    c.beginPath();
    c.arc(cx, dy, dr, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Garis 12 jam & angka utama XII, III, VI, IX
    c.strokeStyle = '#3b201c';
    c.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * dr * 0.78, dy + Math.sin(a) * dr * 0.78);
      c.lineTo(cx + Math.cos(a) * dr * 0.94, dy + Math.sin(a) * dr * 0.94);
      c.stroke();
    }
    c.fillStyle = '#2d161b';
    c.font = `700 ${Math.max(7, Math.round(dr * 0.32))}px "Fredoka", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('XII', cx, dy - dr * 0.62);
    c.fillText('VI', cx, dy + dr * 0.66);
    c.fillText('III', cx + dr * 0.62, dy + 1);
    c.fillText('IX', cx - dr * 0.62, dy + 1);
    c.restore();

    // 5. Tiga Lampu Gantung Kristal & Kuningan Balairung
    for (const chObj of anchors.chandeliers) {
      drawBallroomChandelier(c, chObj.x, chObj.y, chObj.scale);
    }
  },

  // ---- LAPISAN 5: LANTAI MARMER ZAMRUD-GADING, KARPET PARADE & PODIUM DRUM (0.00x) ----
  paintLockedFloor(c, cam) {
    // 1. Dasar lantai serong terkunci + lis baseboard marmer & emas
    drawAngledPerspectiveFloor(
      c,
      cam,
      CORNER_WX,
      '#1a4a3d',
      '#245e4d',
      '#153a31',
      'rgba(18, 12, 24, 0.25)',
      '#ede1c7',
      '#e5b84f',
      14,
      10,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const pLN = leftWallPoint(0, 0);
    const pC = leftWallPoint(1, 0);
    const pRN = rightWallPoint(1, 0);

    c.save();
    c.beginPath();
    c.moveTo(-10, pLN.y);
    c.lineTo(pLN.x, pLN.y);
    c.lineTo(pC.x, pC.y);
    c.lineTo(pRN.x, pRN.y);
    c.lineTo(cam.width + 10, pRN.y);
    c.lineTo(cam.width + 10, cam.height + 10);
    c.lineTo(-10, cam.height + 10);
    c.closePath();
    c.clip();

    // 2. Ubin Catur Marmer Zamrud & Krim-Gading Berbevel 3D dengan Urat Marmer Halus!
    const tileW = 148;
    const tileD = 104;
    for (let iz = 0; iz < 10; iz++) {
      const z0 = -70 + iz * tileD;
      const z1 = z0 + tileD;
      for (let ix = -10; ix <= 10; ix++) {
        const x0 = ix * tileW;
        const x1 = x0 + tileW;
        const isIvory = ((ix + iz) & 1) === 0;
        const distFade = iz / 10;
        const fill = isIvory
          ? distFade > 0.6
            ? '#dfd0b3'
            : '#f0e5ce'
          : distFade > 0.6
            ? '#164538'
            : '#21614e';

        drawQuad3D(
          c,
          cam,
          [
            [x0, 0, z0],
            [x1, 0, z0],
            [x1, 0, z1],
            [x0, 0, z1],
          ],
          fill,
          'rgba(24, 16, 30, 0.26)',
          1.15,
        );

        // Urat marmer diagonal halus pada tiap ubin
        if (((ix * 7 + iz * 13) & 3) !== 1) {
          const vA = cam.proj(x0 + tileW * 0.18, 0, z0 + tileD * 0.22);
          const vB = cam.proj(x0 + tileW * 0.84, 0, z0 + tileD * 0.78);
          c.strokeStyle = isIvory ? 'rgba(182, 152, 102, 0.22)' : 'rgba(136, 224, 188, 0.14)';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(vA.x, vA.y);
          c.lineTo(vB.x, vB.y);
          c.stroke();
        }
      }
    }

    // Bayangan AO sepanjang dinding-lantai di atas ubin catur
    c.strokeStyle = 'rgba(10, 4, 20, 0.44)';
    c.lineWidth = 24;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-10, pLN.y + 7);
    c.lineTo(pLN.x, pLN.y + 7);
    c.lineTo(pC.x, pC.y + 7);
    c.lineTo(pRN.x, pRN.y + 7);
    c.lineTo(cam.width + 10, pRN.y + 7);
    c.stroke();

    // 3. Pantulan cahaya jendela Gotik berkilau di atas marmer poles
    for (const win of VALEN_LEFT_WINDOWS) {
      const wA = leftWallPoint(win.u0, 0);
      const wB = leftWallPoint(win.u1, 0);
      const wx0 = -1180 + (CORNER_WX + 1180) * win.u0;
      const wz0 = 440 + (860 - 440) * win.u0;
      const wx1 = -1180 + (CORNER_WX + 1180) * win.u1;
      const wz1 = 440 + (860 - 440) * win.u1;
      const fA = cam.proj(wx0 + 260, 0, wz0 - 290);
      const fB = cam.proj(wx1 + 260, 0, wz1 - 290);
      const rg = c.createLinearGradient(wA.x, wA.y, fB.x, fB.y);
      rg.addColorStop(0, 'rgba(255, 244, 198, 0.30)');
      rg.addColorStop(0.55, 'rgba(255, 232, 166, 0.14)');
      rg.addColorStop(1, 'rgba(255, 224, 146, 0)');
      drawPoly(
        c,
        [
          [wA.x, wA.y + 3],
          [wB.x, wB.y + 3],
          [fB.x, fB.y],
          [fA.x, fA.y],
        ],
        rg,
        null,
      );
    }

    // 4. Karpet Parade Kerajaan Merah-Beludru Berpinggiran Emas & Rumbai (Dedot -> Dais Valen!)
    const carpAxis = (t: number) => {
      const wx = -250 + (505 - -250) * t;
      const wz = -40 + (650 - -40) * t;
      return { wx, wz };
    };
    const dxC = 505 - -250;
    const dzC = 650 - -40;
    const lenC = Math.hypot(dxC, dzC) || 1;
    const nxC = -dzC / lenC;
    const nzC = dxC / lenC;

    const buildCarpetStrip = (halfW: number): Array<[number, number]> => {
      const a = carpAxis(0);
      const b = carpAxis(1);
      const p0 = cam.proj(a.wx + nxC * halfW, 1, a.wz + nzC * halfW);
      const p1 = cam.proj(a.wx - nxC * halfW, 1, a.wz - nzC * halfW);
      const p2 = cam.proj(b.wx - nxC * halfW, 1, b.wz - nzC * halfW);
      const p3 = cam.proj(b.wx + nxC * halfW, 1, b.wz + nzC * halfW);
      return [
        [p0.x, p0.y],
        [p1.x, p1.y],
        [p2.x, p2.y],
        [p3.x, p3.y],
      ];
    };

    // Bayangan tipis tepi karpet
    drawPoly(c, buildCarpetStrip(138), 'rgba(14, 4, 22, 0.34)', null);
    // Badan beludru crimson utama
    const carpStart = cam.proj(-250, 1, -40);
    const carpEnd = cam.proj(505, 1, 650);
    const carpG = c.createLinearGradient(carpStart.x, carpStart.y, carpEnd.x, carpEnd.y);
    carpG.addColorStop(0, '#b61d36');
    carpG.addColorStop(0.5, '#96152c');
    carpG.addColorStop(1, '#6c0d20');
    drawPoly(c, buildCarpetStrip(126), carpG, ARENA_INK, 2.2);

    // Pita brokat emas ganda di tepi karpet
    drawPoly(c, buildCarpetStrip(106), null, '#f5cb5c', 3.4);
    drawPoly(c, buildCarpetStrip(92), null, '#e5b246', 1.4);

    // Deretan motif wajik zamrud-emas di sepanjang sumbu tengah karpet
    for (let i = 1; i <= 7; i++) {
      const u = i / 8.5;
      const p = carpAxis(u);
      const wD = 30;
      const lD = 36;
      const txC = dxC / lenC;
      const tzC = dzC / lenC;
      drawQuad3D(
        c,
        cam,
        [
          [p.wx + txC * lD, 2, p.wz + tzC * lD],
          [p.wx + nxC * wD, 2, p.wz + nzC * wD],
          [p.wx - txC * lD, 2, p.wz - tzC * lD],
          [p.wx - nxC * wD, 2, p.wz - nzC * wD],
        ],
        'rgba(245, 204, 92, 0.24)',
        '#f5cb5c',
        1.4,
      );
    }

    // Rumbai emas halus di ujung depan karpet (t = 0.08)
    const frBase = carpAxis(0.08);
    c.strokeStyle = '#f5cb5c';
    c.lineWidth = 2;
    for (let k = -8; k <= 8; k++) {
      const f0 = cam.proj(frBase.wx + nxC * k * 14, 2, frBase.wz + nzC * k * 14);
      const f1 = cam.proj(frBase.wx + nxC * k * 14 - (dxC / lenC) * 18, 2, frBase.wz + nzC * k * 14 - (dzC / lenC) * 18);
      c.beginPath();
      c.moveTo(f0.x, f0.y);
      c.lineTo(f1.x, f1.y);
      c.stroke();
    }

    // 5. Podium Snare-Drum Kuningan Oktagonal 2-Undakan 3D di bawah Jenderal Valen (+505, 0, 650)!
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      196,
      144,
      34,
      '#fff5da',
      '#d8c394',
      '#b52038',
      '#f6cc5e',
      'rgba(255, 224, 128, 0.36)',
    );

    // Detail tali zig-zag drum parade emas-merah & kompas kerajaan di permukaan snare drum!
    const dTop = cam.proj(505, 34, 650);
    const dBot = cam.proj(505, 16, 650);
    const dEdgeR = cam.proj(505 + 178, 34, 650);
    const dEdgeF = cam.proj(505, 34, 650 - 130);
    const drx = Math.abs(dEdgeR.x - dTop.x);
    const dry = Math.abs(dEdgeF.y - dTop.y);

    c.save();
    // Tali ketegangan zig-zag emas melingkari sisi depan drum parade
    c.strokeStyle = '#ffe288';
    c.lineWidth = 2.2;
    const segs = 12;
    c.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const px = dTop.x + Math.cos(a) * drx * 0.96;
      const py = (i % 2 === 0 ? dTop.y : dBot.y) + Math.sin(a) * dry * 0.96;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();

    // Cincin lambang zamrud-emas & bintang kompas di permukaan drumhead gading
    c.strokeStyle = '#1f6f58';
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(dTop.x, dTop.y, drx * 0.74, dry * 0.74, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#e5b244';
    c.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(dTop.x + Math.cos(a) * drx * 0.22, dTop.y + Math.sin(a) * dry * 0.22);
      c.lineTo(dTop.x + Math.cos(a) * drx * 0.72, dTop.y + Math.sin(a) * dry * 0.72);
      c.stroke();
    }
    c.restore();

    // 6. Tiang Pembatas Parade Kuningan & Tali Beludru Merah (Brass Stanchions + Velvet Ropes!)
    const stanchionPairs: Array<[[number, number], [number, number]]> = [
      [
        [-385, 425],
        [-120, 565],
      ],
      [
        [-120, 565],
        [155, 705],
      ],
    ];
    for (const [[ax, az], [bx, bz]] of stanchionPairs) {
      const pA0 = cam.proj(ax, 0, az);
      const pA1 = cam.proj(ax, 84, az);
      const pB0 = cam.proj(bx, 0, bz);
      const pB1 = cam.proj(bx, 84, bz);

      // Tali beludru merah menggantung melengkung (catenary drape)
      const midX = (pA1.x + pB1.x) * 0.5;
      const midY = (pA1.y + pB1.y) * 0.5 + 24 * pA0.s;
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 8.5 * pA0.s;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(pA1.x, pA1.y + 8 * pA0.s);
      c.quadraticCurveTo(midX, midY, pB1.x, pB1.y + 8 * pB0.s);
      c.stroke();
      c.strokeStyle = '#c4223a';
      c.lineWidth = 5 * pA0.s;
      c.stroke();
      c.strokeStyle = '#f5cb5c';
      c.lineWidth = 1.4 * pA0.s;
      c.stroke();

      // Tiang kuningan pada kedua ujung
      for (const [p0, p1] of [
        [pA0, pA1],
        [pB0, pB1],
      ]) {
        const sc = p0.s;
        c.fillStyle = 'rgba(12, 4, 20, 0.36)';
        c.beginPath();
        c.ellipse(p0.x, p0.y + 2, 16 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#d9a441';
        c.strokeStyle = ARENA_INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(p0.x, p0.y - 2 * sc, 13 * sc, 5 * sc, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = ARENA_INK;
        c.lineWidth = 6 * sc;
        c.beginPath();
        c.moveTo(p0.x, p0.y - 3 * sc);
        c.lineTo(p1.x, p1.y);
        c.stroke();
        c.strokeStyle = '#f5cb5c';
        c.lineWidth = 3 * sc;
        c.stroke();
        c.fillStyle = '#ffe594';
        c.strokeStyle = ARENA_INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(p1.x, p1.y - 2 * sc, 6.2 * sc, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }

    // 7. Sepasang Candelabra Lantai Kuningan megah mengapit Relung Takhta Valen
    const anchors = getValenMidAnchors(cam);
    for (const cd of anchors.floorCandelabras) {
      drawFloorCandelabra(c, cd.x, cd.y, cd.scale);
    }

    // Drum mainan parade & peti kayu kerajaan di sudut kiri-tengah lantai
    const drumPt = cam.proj(-690, 0, 465);
    const ds = drumPt.s;
    c.save();
    c.translate(drumPt.x, drumPt.y);
    c.fillStyle = 'rgba(12, 4, 22, 0.42)';
    c.beginPath();
    c.ellipse(0, 4, 42 * ds, 12 * ds, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#b82038';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(-34 * ds, -46 * ds, 68 * ds, 46 * ds, 6 * ds);
    c.fill();
    c.stroke();
    c.strokeStyle = '#f5cb5c';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-30 * ds, -42 * ds);
    c.lineTo(-10 * ds, -4 * ds);
    c.lineTo(10 * ds, -42 * ds);
    c.lineTo(30 * ds, -4 * ds);
    c.stroke();
    c.fillStyle = '#fff5dc';
    c.strokeStyle = '#f2c85b';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, -46 * ds, 35 * ds, 11 * ds, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    c.restore(); // selesai clip lantai
  },

  // ---- LAPISAN 6: TIRAI PROSCENIUM BELUDRU MERAH, KORNIS EMAS & SILUET KRISTAL (-0.26x) ----
  paintForeFrame(c, cam) {
    const w = cam.width;
    const h = cam.height;

    c.save();
    // 1. Kornis plester Barok bersepuh emas di tepi langit-langit atas
    const cornG = c.createLinearGradient(0, -16, 0, 28);
    cornG.addColorStop(0, '#2a131c');
    cornG.addColorStop(0.6, '#572822');
    cornG.addColorStop(1, '#c8943c');
    c.fillStyle = cornG;
    c.fillRect(-32, -16, w + 64, 34);
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-32, 18);
    c.lineTo(w + 32, 18);
    c.stroke();

    // 2. Tirai Valance Beludru Merah Kerajaan menggantung di sudut KIRI ATAS & KANAN ATAS
    // (Tengah atas dibiarkan lega agar top HUD 100% terbaca jelas!)
    const drawCornerSwag = (side: 'left' | 'right') => {
      const isL = side === 'left';
      const xEdge = isL ? -32 : w + 32;
      const dir = isL ? 1 : -1;

      const sg = c.createLinearGradient(xEdge, 0, xEdge + dir * 240, 120);
      sg.addColorStop(0, '#4a0918');
      sg.addColorStop(0.45, '#9e162f');
      sg.addColorStop(0.8, '#c9243e');
      sg.addColorStop(1, '#680d20');

      c.fillStyle = sg;
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(xEdge, -16);
      c.lineTo(xEdge + dir * (w * 0.23), -16);
      c.bezierCurveTo(
        xEdge + dir * (w * 0.19),
        52,
        xEdge + dir * (w * 0.09),
        88,
        xEdge + dir * 32,
        152,
      );
      c.lineTo(xEdge, 224);
      c.closePath();
      c.fill();
      c.stroke();

      // Lipatan tirai beludru dalam
      c.strokeStyle = 'rgba(28, 4, 14, 0.38)';
      c.lineWidth = 2.4;
      for (const f of [0.35, 0.65]) {
        c.beginPath();
        c.moveTo(xEdge + dir * (w * 0.22 * f), -12);
        c.quadraticCurveTo(
          xEdge + dir * (w * 0.11 * f),
          56 * f + 24,
          xEdge + dir * (28 * f),
          140 * f + 42,
        );
        c.stroke();
      }

      // Pinggiran pita rumbai emas mewah
      c.strokeStyle = '#f5cb5c';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(xEdge + dir * (w * 0.225), -10);
      c.bezierCurveTo(
        xEdge + dir * (w * 0.185),
        50,
        xEdge + dir * (w * 0.088),
        86,
        xEdge + dir * 30,
        150,
      );
      c.stroke();

      // Rumbai emas menggantung di tepi sudut
      const tasX = xEdge + dir * 74;
      const tasY = 98;
      c.fillStyle = '#f5cb5c';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(tasX, tasY, 5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      drawPoly(
        c,
        [
          [tasX, tasY + 4],
          [tasX - 5.5, tasY + 24],
          [tasX + 5.5, tasY + 24],
        ],
        '#f5cb5c',
        ARENA_INK,
        1.5,
      );
    };

    drawCornerSwag('left');
    drawCornerSwag('right');

    // 3. Siluet kristal gantung tepi lampu gantung depan di sudut paling atas kiri & kanan
    for (const cx of [148, w - 148]) {
      c.strokeStyle = '#e8bd54';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx, -12);
      c.lineTo(cx, 26);
      c.stroke();
      c.fillStyle = 'rgba(232, 248, 255, 0.72)';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(cx, 24);
      c.lineTo(cx + 5, 34);
      c.lineTo(cx, 44);
      c.lineTo(cx - 5, 34);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Vinyet tepi atas lembut
    const topV = c.createLinearGradient(0, -14, 0, h * 0.13);
    topV.addColorStop(0, 'rgba(18, 6, 22, 0.30)');
    topV.addColorStop(1, 'rgba(18, 6, 22, 0)');
    c.fillStyle = topV;
    c.fillRect(-32, -14, w + 64, h * 0.13 + 14);
    c.restore();
  },

  // ---- LAPISAN DINAMIS 60 FPS: BANDUL JAM BERAYUN, LILIN BERKEDIP, SINAR & SOROTAN ----
  drawDynamicLife(c, cam, t, px, py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const { leftWallPoint } = buildAngledCornerWalls(cam, CORNER_WX, WALL_H);
    const anchors = getValenMidAnchors(cam);
    const midOffX = -px * MID_PX;
    const midOffY = -py * MID_PY;

    // 1. Sinar mentari balairung bernapas masuk miring dari 3 jendela Gotik
    const rayPulse = reduceMotion ? 1 : 0.86 + Math.sin(animT * 1.05) * 0.14;
    c.save();
    for (const win of VALEN_LEFT_WINDOWS) {
      const topP = leftWallPoint((win.u0 + win.u1) * 0.5, win.vTop - 0.05);
      const botP = leftWallPoint((win.u0 + win.u1) * 0.5, win.vBot);
      const wx = -1180 + (CORNER_WX + 1180) * ((win.u0 + win.u1) * 0.5);
      const wz = 440 + (860 - 440) * ((win.u0 + win.u1) * 0.5);
      const floorHit = cam.proj(wx + 240, 0, wz - 265);
      const wSpan = Math.max(42, Math.abs(leftWallPoint(win.u1, win.vBot).x - leftWallPoint(win.u0, win.vBot).x) * 0.72);
      drawGodRay(
        c,
        topP.x - px * WALL_PX,
        Math.max(-10, topP.y - py * WALL_PY),
        wSpan * 0.76,
        floorHit.x,
        Math.max(botP.y + 42, floorHit.y + 20),
        wSpan * 1.5,
        `rgba(255, 244, 196, ${(0.14 * rayPulse).toFixed(3)})`,
        'rgba(255, 232, 166, 0)',
      );
    }
    c.restore();

    // 2. Bandul Emas Menara Jam Valen berayun harmonis & jarum jam berdetak (100% terkunci ke Layer 4!)
    const swing = reduceMotion ? 0.14 : Math.sin(animT * 2.15) * 0.24;
    const pivX = anchors.pendPivotX + midOffX;
    const pivY = anchors.pendPivotY + midOffY;

    c.save();
    // Batang & cakram bandul matahari emas
    c.translate(pivX, pivY);
    c.rotate(swing);
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, anchors.pendLen);
    c.stroke();
    c.strokeStyle = '#f6cc5e';
    c.lineWidth = 2.2;
    c.stroke();

    const bobR = Math.max(7.5, anchors.clockW * 0.155);
    drawRadialGlow(c, 0, anchors.pendLen, 2, bobR * 2.3, 'rgba(255, 232, 146, 0.34)', 'rgba(255, 210, 96, 0)');
    const bobG = c.createRadialGradient(-bobR * 0.3, anchors.pendLen - bobR * 0.3, bobR * 0.15, 0, anchors.pendLen, bobR);
    bobG.addColorStop(0, '#fff7cc');
    bobG.addColorStop(0.55, '#f2c249');
    bobG.addColorStop(1, '#9a621a');
    c.fillStyle = bobG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, anchors.pendLen, bobR, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Jarum jam & menit kuningan pada dial Menara Jam
    const dX = anchors.dialX + midOffX;
    const dY = anchors.dialY + midOffY;
    const dR = anchors.dialR;
    c.save();
    const minAng = -Math.PI * 0.5 + animT * 0.28;
    const hrAng = -Math.PI * 0.18 + animT * 0.025;
    c.strokeStyle = ARENA_INK_SOFT;
    c.lineCap = 'round';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(dX, dY);
    c.lineTo(dX + Math.cos(hrAng) * dR * 0.48, dY + Math.sin(hrAng) * dR * 0.48);
    c.stroke();
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(dX, dY);
    c.lineTo(dX + Math.cos(minAng) * dR * 0.72, dY + Math.sin(minAng) * dR * 0.72);
    c.stroke();
    c.fillStyle = '#e5b244';
    c.beginPath();
    c.arc(dX, dY, 2.5, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 3. Api lilin berkedip hangat di 3 Lampu Gantung Balairung (Layer 4) & 2 Candelabra Lantai (Layer 5)!
    const drawCandleFlame = (fx: number, fy: number, scale: number, phase: number) => {
      const fl = reduceMotion ? 1 : 0.88 + Math.sin(animT * 10.5 + phase) * 0.12;
      const sway = reduceMotion ? 0 : Math.sin(animT * 7.2 + phase) * 1.1;
      drawRadialGlow(
        c,
        fx,
        fy - 3 * scale,
        1.5,
        18 * scale * fl,
        'rgba(255, 224, 124, 0.34)',
        'rgba(255, 192, 74, 0)',
      );
      c.fillStyle = '#ff9c3b';
      c.beginPath();
      c.moveTo(fx - 2.6 * scale, fy);
      c.quadraticCurveTo(fx + sway, fy - 10 * scale * fl, fx + 2.6 * scale, fy);
      c.closePath();
      c.fill();
      c.fillStyle = '#fff9d2';
      c.beginPath();
      c.ellipse(fx + sway * 0.3, fy - 3 * scale, 1.4 * scale, 3.2 * scale * fl, 0, 0, Math.PI * 2);
      c.fill();
    };

    c.save();
    for (let i = 0; i < anchors.chandeliers.length; i++) {
      const ch = anchors.chandeliers[i];
      for (const dx of [-34, -15, 15, 34]) {
        drawCandleFlame(
          ch.x + midOffX + dx * ch.scale,
          ch.y + midOffY - 13 * ch.scale,
          ch.scale * 0.9,
          i * 2.1 + dx * 0.15,
        );
      }
    }
    for (let i = 0; i < anchors.floorCandelabras.length; i++) {
      const cd = anchors.floorCandelabras[i];
      for (const dx of [-22, 0, 22]) {
        const topY = dx === 0 ? -167 * cd.scale : -159 * cd.scale;
        drawCandleFlame(
          cd.x + dx * cd.scale,
          cd.y + topY,
          Math.max(0.75, cd.scale * 1.25),
          i * 3.1 + dx * 0.2,
        );
      }
    }
    c.restore();

    // 4. Sorotan panggung teater emas kerajaan menerangi Jenderal Valen di atas Podium Snare-Drum!
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 236, 162, 0.25)',
      'rgba(255, 206, 102, 0)',
      'rgba(255, 224, 132, 0.24)',
      animT,
      reduceMotion,
    );
  },
};

export const ARENAS_SMARAGDIA: Record<string, ArenaPainter6Layer> = {
  quad_sentinel,
  exp_root,
};
