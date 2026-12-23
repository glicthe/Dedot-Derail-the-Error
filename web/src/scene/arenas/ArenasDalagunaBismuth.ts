/**
 * 3 Istana Villain 6-Lapisan 2.5D Wilayah 4 & 5 (Dalaguna Esteban & Bismuth FINAL BOSS)
 * Dedot: Derail the Error
 *
 * 1. elite_ode         : Laksamana Koral     - Dermaga Laguna Koral & Mercusuar Koral (Dalaguna Esteban)
 * 2. elite_cubic_steep : Lady Nocturne       - Teater Kotak Musik Senja Nocturne (Dalaguna Esteban)
 * 3. optimization_boss : Konduktor Astro-Pom - Observatorium Kristal Ametis & Stasiun Rasi Bintang (Bismuth)
 *
 * Arsitektur 6-Lapisan Kedalaman Independen:
 *   L1 paintFarSky     (1.00x parallax, bleed -64..w+64, -24..floorHorizonY+90)
 *   L2 paintNearVista  (0.72x parallax, bleed -46..w+46, -16..floorHorizonY+90)
 *   L3 paintBackWall   (0.42x parallax, bleed -32..w+32, -12..h) - Sudut 2-titik serong sejati
 *   L4 paintMidObjects (0.20x parallax, bleed -22..w+22, -8..h)  - Objek 3D terpisah + bayangan jatuh
 *   L5 paintLockedFloor(0.00x TERKUNCI MATI)                     - Lantai perspektif, mozaik & podium boss
 *   L6 paintForeFrame  (-0.26x berlawanan, bleed -28..w+28)      - Bingkai sudut langit-langit sinematik
 *   + drawDynamicLife  (60 FPS animasi atmosfer, sorotan panggung, gerak hidup)
 *
 * Kontrak performa & kualitas ketat: murni vektor Canvas2D, ZERO raster AI, ZERO blur/filter berat.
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
  drawFacetedCrystalSpire,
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

type WallPointFn = (u: number, v: number) => { x: number; y: number; s: number };

// ============================================================================
// UTILITAS ARSITEKTUR & KERAJINAN MIKROSKOPIS BERSAMA
// ============================================================================

function projectFloorRing(
  cam: ArenaCamera,
  cx: number,
  wy: number,
  cz: number,
  rx: number,
  rz: number,
  segments = 44,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = cam.proj(cx + Math.cos(a) * rx, wy, cz + Math.sin(a) * rz);
    pts.push([p.x, p.y]);
  }
  return pts;
}

function traceClosedPoly(c: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  if (pts.length < 2) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}

function drawWallCornerCrease(
  c: CanvasRenderingContext2D,
  cornerTop: { x: number; y: number },
  cornerBot: { x: number; y: number },
  postColor: string,
  trimColor: string,
): void {
  const cx = cornerTop.x;
  const topY = cornerTop.y - 16;
  const botY = cornerBot.y + 38;
  const h = botY - topY;
  c.save();
  // Gradien bayangan AO lembut pada lipatan sudut 2-dinding
  const aoL = c.createLinearGradient(cx - 44, 0, cx, 0);
  aoL.addColorStop(0, 'rgba(8, 4, 20, 0)');
  aoL.addColorStop(1, 'rgba(8, 4, 20, 0.44)');
  c.fillStyle = aoL;
  c.fillRect(cx - 44, topY, 44, h);

  const aoR = c.createLinearGradient(cx, 0, cx + 44, 0);
  aoR.addColorStop(0, 'rgba(8, 4, 20, 0.48)');
  aoR.addColorStop(1, 'rgba(8, 4, 20, 0)');
  c.fillStyle = aoR;
  c.fillRect(cx, topY, 44, h);

  // Lis tiang sudut arsitektural
  c.fillStyle = postColor;
  c.fillRect(cx - 6, topY, 12, h);
  c.strokeStyle = trimColor;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(cx - 4, topY);
  c.lineTo(cx - 4, botY);
  c.moveTo(cx + 4, topY);
  c.lineTo(cx + 4, botY);
  c.stroke();

  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(cx - 6, topY);
  c.lineTo(cx - 6, botY);
  c.moveTo(cx + 6, topY);
  c.lineTo(cx + 6, botY);
  c.stroke();
  c.restore();
}

function drawPerspectiveHorizontalPlanks(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  vStart: number,
  vEnd: number,
  rows: number,
  baseColors: string[],
  seamColor: string,
  nailColor: string,
): void {
  c.save();
  for (let r = 0; r < rows; r++) {
    const v0 = vStart + ((vEnd - vStart) * r) / rows;
    const v1 = vStart + ((vEnd - vStart) * (r + 1)) / rows;
    const p0 = wallPt(0, v0);
    const p1 = wallPt(1, v0);
    const p2 = wallPt(1, v1);
    const p3 = wallPt(0, v1);
    drawPoly(
      c,
      [
        [p0.x, p0.y],
        [p1.x, p1.y],
        [p2.x, p2.y],
        [p3.x, p3.y],
      ],
      baseColors[r % baseColors.length],
      null,
    );

    // Garis serat kayu halus memanjang perspektif
    const vm = (v0 + v1) * 0.5;
    const gL = wallPt(0.05, vm);
    const gR = wallPt(0.95, vm);
    c.strokeStyle = 'rgba(255, 245, 224, 0.08)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(gL.x, gL.y);
    c.lineTo(gR.x, gR.y);
    c.stroke();

    // Sambungan ujung papan berselang-seling + paku besi
    const joints = r % 2 === 0 ? [0.24, 0.56, 0.82] : [0.36, 0.68, 0.91];
    for (const ju of joints) {
      const jb = wallPt(ju, v0);
      const jt = wallPt(ju, v1);
      c.strokeStyle = seamColor;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(jb.x, jb.y);
      c.lineTo(jt.x, jt.y);
      c.stroke();

      const n1 = wallPt(ju - 0.008, v0 + (v1 - v0) * 0.32);
      const n2 = wallPt(ju + 0.008, v0 + (v1 - v0) * 0.68);
      c.fillStyle = nailColor;
      c.beginPath();
      c.arc(n1.x, n1.y, 1.5, 0, Math.PI * 2);
      c.arc(n2.x, n2.y, 1.5, 0, Math.PI * 2);
      c.fill();
    }

    // Garis celah antar papan
    c.strokeStyle = seamColor;
    c.lineWidth = 1.35;
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();
  }
  c.restore();
}

function drawPerspectiveRivetedPorthole(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  uCenter: number,
  vCenter: number,
  du: number,
  dv: number,
  cutout: boolean,
): void {
  const cPt = wallPt(uCenter, vCenter);
  const rPt = wallPt(uCenter + du, vCenter);
  const tPt = wallPt(uCenter, vCenter + dv);
  const rx = Math.max(12, Math.abs(rPt.x - cPt.x));
  const ry = Math.max(14, Math.abs(cPt.y - tPt.y));

  if (cutout) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.ellipse(cPt.x, cPt.y, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
    c.fillStyle = '#000000';
    c.fill();
    c.restore();
  }

  c.save();
  // Ketebalan bingkai dalam perunggu gelap (reveal 3D)
  c.strokeStyle = '#5c3c16';
  c.lineWidth = Math.max(5, rx * 0.2);
  c.beginPath();
  c.ellipse(cPt.x - rx * 0.05, cPt.y, rx * 0.84, ry * 0.84, 0, 0, Math.PI * 2);
  c.stroke();

  if (!cutout) {
    // Kaca malam berkilau jika berada di dinding solid
    const gg = c.createRadialGradient(cPt.x - rx * 0.2, cPt.y - ry * 0.25, 2, cPt.x, cPt.y, ry);
    gg.addColorStop(0, '#72e6e8');
    gg.addColorStop(0.55, '#1d6f8a');
    gg.addColorStop(1, '#0c2840');
    c.fillStyle = gg;
    c.beginPath();
    c.ellipse(cPt.x, cPt.y, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Kilau kaca diagonal tipis
  c.save();
  c.beginPath();
  c.ellipse(cPt.x, cPt.y, rx * 0.76, ry * 0.76, 0, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = 'rgba(255, 252, 232, 0.20)';
  c.beginPath();
  c.moveTo(cPt.x - rx, cPt.y - ry * 0.2);
  c.lineTo(cPt.x + rx * 0.2, cPt.y - ry);
  c.lineTo(cPt.x + rx * 0.65, cPt.y - ry);
  c.lineTo(cPt.x - rx, cPt.y + ry * 0.35);
  c.closePath();
  c.fill();
  c.restore();

  // Ring kuningan tebal bergradien + outline tinta
  const bg = c.createLinearGradient(cPt.x - rx, cPt.y - ry, cPt.x + rx, cPt.y + ry);
  bg.addColorStop(0, '#ffe394');
  bg.addColorStop(0.45, '#d6993a');
  bg.addColorStop(1, '#784b18');
  c.strokeStyle = bg;
  c.lineWidth = Math.max(6, rx * 0.26);
  c.beginPath();
  c.ellipse(cPt.x, cPt.y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.ellipse(cPt.x, cPt.y, rx * 1.03, ry * 1.03, 0, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.ellipse(cPt.x, cPt.y, rx * 0.77, ry * 0.77, 0, 0, Math.PI * 2);
  c.stroke();

  // 8 paku keling kuningan & engsel pengunci porthole
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const bx = cPt.x + Math.cos(a) * rx * 0.91;
    const by = cPt.y + Math.sin(a) * ry * 0.91;
    c.fillStyle = '#fff0b8';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(bx, by, Math.max(1.8, rx * 0.065), 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.restore();
}

function drawVolumetricCloudBank(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  colTop: string,
  colMid: string,
  colUnder: string,
): void {
  const puffs: Array<[number, number, number]> = [
    [-0.95, 0.28, 0.42],
    [-0.55, 0.05, 0.56],
    [-0.1, -0.18, 0.68],
    [0.42, -0.04, 0.58],
    [0.86, 0.24, 0.44],
  ];
  c.save();
  // Lapisan bawah bayangan awan
  c.fillStyle = colUnder;
  for (const [ox, oy, r] of puffs) {
    c.beginPath();
    c.ellipse(cx + ox * scaleX, cy + (oy + 0.22) * scaleY, r * scaleX * 0.72, r * scaleY * 0.62, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Lapisan tengah badan awan
  c.fillStyle = colMid;
  for (const [ox, oy, r] of puffs) {
    c.beginPath();
    c.ellipse(cx + ox * scaleX, cy + (oy + 0.06) * scaleY, r * scaleX * 0.68, r * scaleY * 0.62, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Puncak awan tersinari matahari/bulan
  c.fillStyle = colTop;
  for (const [ox, oy, r] of puffs) {
    c.beginPath();
    c.ellipse(cx + ox * scaleX - 3, cy + (oy - 0.08) * scaleY, r * scaleX * 0.54, r * scaleY * 0.44, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawBossThroneArchFrame(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
  recessFill: string | CanvasGradient,
  outerFrameColor: string,
  innerTrimColor: string,
  accentGlow: string,
  pointed = false,
): void {
  const uMid = (u0 + u1) * 0.5;
  const archV = vTop - (vTop - vBot) * (pointed ? 0.30 : 0.24);
  const traceFrame = (du = 0, dv = 0) => {
    const pBL = wallPt(u0 + du, vBot + dv);
    const pTL = wallPt(u0 + du, archV + dv);
    const pPeak = wallPt(uMid + du, vTop + dv);
    const pTR = wallPt(u1 + du, archV + dv);
    const pBR = wallPt(u1 + du, vBot + dv);
    const cL = wallPt(
      u0 + (u1 - u0) * (pointed ? 0.16 : 0.12) + du,
      vTop - (vTop - archV) * (pointed ? 0.28 : 0.08) + dv,
    );
    const cR = wallPt(
      u1 - (u1 - u0) * (pointed ? 0.16 : 0.12) + du,
      vTop - (vTop - archV) * (pointed ? 0.28 : 0.08) + dv,
    );
    c.beginPath();
    c.moveTo(pBL.x, pBL.y + 18);
    c.lineTo(pTL.x, pTL.y);
    c.quadraticCurveTo(cL.x, cL.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR.x, cR.y, pTR.x, pTR.y);
    c.lineTo(pBR.x, pBR.y + 18);
    c.closePath();
  };

  c.save();
  // Relung dalam belakang takhta
  traceFrame();
  c.fillStyle = recessFill;
  c.fill();

  c.save();
  traceFrame();
  c.clip();
  // Pendar pusat relung + sinar lembut di belakang Boss
  const cMid = wallPt(uMid, (vBot + vTop) * 0.46);
  drawRadialGlow(c, cMid.x, cMid.y, 12, 165, accentGlow, 'rgba(0, 0, 0, 0)');
  // Sinar radial dekoratif tipis di dalam relung
  c.strokeStyle = 'rgba(255, 232, 164, 0.18)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cMid.x + Math.cos(a) * 18, cMid.y + Math.sin(a) * 18);
    c.lineTo(cMid.x + Math.cos(a) * 160, cMid.y + Math.sin(a) * 160);
    c.stroke();
  }
  // Reveal tebal 3D di tepi kiri relung
  const rBL = wallPt(u0, vBot);
  const rTL = wallPt(u0, vTop + 0.02);
  const rITL = wallPt(u0 + 0.025, vTop + 0.02);
  const rIBL = wallPt(u0 + 0.025, vBot);
  drawPoly(
    c,
    [
      [rBL.x, rBL.y + 18],
      [rTL.x, rTL.y],
      [rITL.x, rITL.y],
      [rIBL.x, rIBL.y + 18],
    ],
    'rgba(8, 3, 18, 0.45)',
    null,
  );
  c.restore();

  // Bingkai arsitektural bertingkat tebal + lis emas + tinta
  traceFrame();
  c.strokeStyle = outerFrameColor;
  c.lineWidth = 12;
  c.lineJoin = 'round';
  c.stroke();

  traceFrame();
  c.strokeStyle = innerTrimColor;
  c.lineWidth = 3.2;
  c.stroke();

  traceFrame();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.4;
  c.stroke();
  c.restore();
}

// ============================================================================
// 1. ELITE: LAKSAMANA KORAL (`elite_ode` - Dalaguna Esteban)
//    "Dermaga Laguna Koral & Mercusuar Koral"
// ============================================================================

function getKoralLighthouseAnchor(cam: ArenaCamera): { x: number; baseY: number; lanternY: number } {
  const x = cam.width * 0.195;
  const baseY = cam.horizonY + 86;
  const lanternY = baseY - 102;
  return { x, baseY, lanternY };
}

function drawCoralAnemoneAndPearl(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  withPearlShell: boolean,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Bayangan kontak bawah
  c.fillStyle = 'rgba(10, 8, 26, 0.36)';
  c.beginPath();
  c.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2);
  c.fill();

  // Karang cabang staghorn teal & koral merah muda di belakang
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  const branches: Array<[number, number, number, number, number, number]> = [
    [-16, 0, -24, -18, -30, -34],
    [-16, 0, -18, -14, -10, -28],
    [16, 0, 26, -16, 32, -30],
    [16, 0, 20, -14, 12, -25],
  ];
  for (const [x0, y0, cx, cy, x1, y1] of branches) {
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(cx, cy, x1, y1);
    c.stroke();
  }
  c.strokeStyle = '#ff6b8b';
  c.lineWidth = 3.8;
  for (let i = 0; i < 2; i++) {
    const [x0, y0, cx, cy, x1, y1] = branches[i];
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(cx, cy, x1, y1);
    c.stroke();
  }
  c.strokeStyle = '#3adbc9';
  for (let i = 2; i < 4; i++) {
    const [x0, y0, cx, cy, x1, y1] = branches[i];
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(cx, cy, x1, y1);
    c.stroke();
  }

  // Anemon laut koral merah muda mekar dengan tentakel berkilau
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.28;
    const tipX = Math.sin(angle) * 24;
    const tipY = -18 - Math.cos(angle) * 14;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 5.4;
    c.beginPath();
    c.moveTo(i * 2.4, -2);
    c.quadraticCurveTo(tipX * 0.55, tipY * 0.55, tipX, tipY);
    c.stroke();

    c.strokeStyle = '#ff88ab';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(i * 2.4, -2);
    c.quadraticCurveTo(tipX * 0.55, tipY * 0.55, tipX, tipY);
    c.stroke();

    c.fillStyle = '#ffe2ef';
    c.beginPath();
    c.arc(tipX, tipY, 2.5, 0, Math.PI * 2);
    c.fill();
  }

  // Kerang mutiara raksasa terbuka berkilau
  if (withPearlShell) {
    c.translate(22, 2);
    // Cangkang atas terbuka
    const topG = c.createLinearGradient(0, -26, 0, 0);
    topG.addColorStop(0, '#ffeef7');
    topG.addColorStop(0.55, '#f0b8d8');
    topG.addColorStop(1, '#9d6296');
    c.fillStyle = topG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-18, -2);
    c.quadraticCurveTo(-22, -24, 0, -28);
    c.quadraticCurveTo(22, -24, 18, -2);
    c.closePath();
    c.fill();
    c.stroke();

    // Garis kipas cangkang
    c.strokeStyle = 'rgba(85, 34, 78, 0.35)';
    c.lineWidth = 1.2;
    for (let f = -2; f <= 2; f++) {
      c.beginPath();
      c.moveTo(0, -2);
      c.lineTo(f * 7.5, -24);
      c.stroke();
    }

    // Mutiara bercahaya di tengah
    drawRadialGlow(c, 0, -8, 1, 18, 'rgba(255, 250, 232, 0.65)', 'rgba(255, 220, 240, 0)');
    const pg = c.createRadialGradient(-3, -11, 1, 0, -8, 8);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.5, '#f8e6ff');
    pg.addColorStop(1, '#b6a0d8');
    c.fillStyle = pg;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, -8, 7.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Cangkang bawah
    c.fillStyle = '#e7a9c8';
    c.beginPath();
    c.moveTo(-19, -2);
    c.quadraticCurveTo(0, 10, 19, -2);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

function drawShipsHelmOnPlaque(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  c.save();
  c.translate(cx, cy);

  // Bayangan jatuh ke dinding
  c.fillStyle = 'rgba(10, 4, 22, 0.36)';
  c.beginPath();
  c.ellipse(7, 8, radius * 1.16, radius * 1.14, 0, 0, Math.PI * 2);
  c.fill();

  // Plakat kayu ek oktagonal 3D berbingkai kuningan
  const plaqueR = radius * 1.08;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * plaqueR;
    const py = Math.sin(a) * plaqueR;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  const pqG = c.createLinearGradient(-plaqueR, -plaqueR, plaqueR, plaqueR);
  pqG.addColorStop(0, '#784628');
  pqG.addColorStop(0.5, '#4e2b18');
  pqG.addColorStop(1, '#2b150c');
  c.fillStyle = pqG;
  c.fill();
  c.strokeStyle = '#e0b153';
  c.lineWidth = 3.2;
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.stroke();

  // 8 Jari-jari & pegangan bubut kayu mahoni + ujung kuningan
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    // Tangkai jari-jari
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 6.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cosA * radius * 0.22, sinA * radius * 0.22);
    c.lineTo(cosA * radius * 1.18, sinA * radius * 1.18);
    c.stroke();

    c.strokeStyle = '#b86c36';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(cosA * radius * 0.22, sinA * radius * 0.22);
    c.lineTo(cosA * radius * 1.14, sinA * radius * 1.14);
    c.stroke();

    // Kenop kuningan di ujung pegangan
    c.fillStyle = '#f8d270';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cosA * radius * 1.16, sinA * radius * 1.16, 3.6, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Lingkaran roda utama kayu & pelek kuningan terpaku
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 11;
  c.beginPath();
  c.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = '#9a5426';
  c.lineWidth = 7.4;
  c.beginPath();
  c.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = '#f2c864';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  c.stroke();

  // Pusat roda kuningan + paku keling & mutiara tengah
  const hubG = c.createRadialGradient(-4, -4, 1, 0, 0, radius * 0.28);
  hubG.addColorStop(0, '#fff4bf');
  hubG.addColorStop(0.55, '#dfa43e');
  hubG.addColorStop(1, '#7c4c14');
  c.fillStyle = hubG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#8ef5ec';
  c.beginPath();
  c.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawForgedAnchorOnPlaque(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);

  // Bayangan jatuh ke dinding
  c.fillStyle = 'rgba(10, 4, 22, 0.36)';
  c.beginPath();
  c.roundRect(-30 + 6, -44 + 6, 60, 88, 12);
  c.fill();

  // Plakat perisai kayu ek
  c.fillStyle = '#4a2917';
  c.strokeStyle = '#dfa94c';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-28, -42);
  c.lineTo(28, -42);
  c.lineTo(28, 14);
  c.quadraticCurveTo(28, 38, 0, 46);
  c.quadraticCurveTo(-28, 38, -28, 14);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.stroke();

  // Cincin atas jangkar
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, -29, 7, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#f2c868';
  c.lineWidth = 2.6;
  c.stroke();

  // Batang vertikal & palang besi tempa
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, -22);
  c.lineTo(0, 32);
  c.moveTo(-17, -14);
  c.lineTo(17, -14);
  c.stroke();

  c.strokeStyle = '#46586e';
  c.lineWidth = 5.4;
  c.beginPath();
  c.moveTo(0, -22);
  c.lineTo(0, 32);
  c.moveTo(-17, -14);
  c.lineTo(17, -14);
  c.stroke();

  // Lengan melengkung & mata kail jangkar
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 9.5;
  c.beginPath();
  c.arc(0, 6, 25, 0.18 * Math.PI, 0.82 * Math.PI);
  c.stroke();
  c.strokeStyle = '#536880';
  c.lineWidth = 5.8;
  c.stroke();

  // Mata panah flukes jangkar kiri & kanan
  for (const dir of [-1, 1]) {
    drawPoly(
      c,
      [
        [dir * 20, 14],
        [dir * 29, 10],
        [dir * 22, 24],
      ],
      '#68809a',
      ARENA_INK,
      1.8,
    );
  }

  // Lilitan tali rami di batang jangkar
  c.strokeStyle = '#d9b06a';
  c.lineWidth = 2.8;
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    c.moveTo(-5, -2 + k * 7);
    c.lineTo(5, 2 + k * 7);
    c.stroke();
  }
  c.restore();
}

function drawGlassFishingFloat(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  tintCore: string,
  tintEdge: string,
): void {
  c.save();
  c.translate(x, y);
  // Pendar lembut kaca hijau laut
  drawRadialGlow(c, 0, 0, 2, r * 1.65, 'rgba(130, 245, 215, 0.25)', 'rgba(0, 0, 0, 0)');
  const gg = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.12, 0, 0, r);
  gg.addColorStop(0, '#e8fff9');
  gg.addColorStop(0.35, tintCore);
  gg.addColorStop(1, tintEdge);
  c.fillStyle = gg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Jaring tali rami belah ketupat membungkus bola kaca
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = '#b48a52';
  c.lineWidth = 1.3;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(i * r * 0.55 - r, -r);
    c.lineTo(i * r * 0.55 + r, r);
    c.moveTo(i * r * 0.55 + r, -r);
    c.lineTo(i * r * 0.55 - r, r);
    c.stroke();
  }
  c.restore();

  // Kilau spekular putih tajam di kaca
  c.fillStyle = 'rgba(255, 255, 255, 0.78)';
  c.beginPath();
  c.ellipse(-r * 0.34, -r * 0.34, r * 0.24, r * 0.14, -0.6, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawMooringBollardWithRope(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Bayangan kontak lantai
  c.fillStyle = 'rgba(10, 6, 20, 0.45)';
  c.beginPath();
  c.ellipse(3, 5, 36, 13, 0, 0, Math.PI * 2);
  c.fill();

  // Gulungan tali rami tebal di atas papan dermaga
  for (let ring = 3; ring >= 1; ring--) {
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 7.2;
    c.beginPath();
    c.ellipse(18, 2, 10 + ring * 5.2, 4.2 + ring * 2.1, 0.12, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = ring % 2 === 0 ? '#dfb874' : '#be924f';
    c.lineWidth = 4.2;
    c.stroke();
  }

  // Pelat dasar kuningan berbaut
  c.fillStyle = '#8b5c26';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 1, 22, 8.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Badan tonggak tambat kuningan 3D
  const bg = c.createLinearGradient(-13, -34, 13, -34);
  bg.addColorStop(0, '#784e1c');
  bg.addColorStop(0.35, '#f6cf70');
  bg.addColorStop(0.75, '#b87d2e');
  bg.addColorStop(1, '#583412');
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(-12, 0);
  c.lineTo(-10, -28);
  c.lineTo(10, -28);
  c.lineTo(12, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Lilitan tali pada leher bollard
  c.strokeStyle = '#e2bb76';
  c.lineWidth = 3.5;
  for (let k = 0; k < 2; k++) {
    c.beginPath();
    c.ellipse(0, -10 - k * 5, 12.5, 4.5, 0, 0, Math.PI);
    c.stroke();
  }

  // Tutup kepala bollard kuningan mengilap
  c.fillStyle = '#f8d474';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, -29, 14.5, 6.2, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#fff5c8';
  c.beginPath();
  c.ellipse(-4, -30.5, 5, 2, -0.15, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

const elite_ode: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): Langit senja laguna tropis turquoise-emas, matahari rendah, awan volumetrik & burung laut!
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyBot = cam.floorHorizonY + 95;

    // Langit senja laguna tropis berlapis warna kaya
    const skyG = c.createLinearGradient(0, -24, 0, skyBot);
    skyG.addColorStop(0, '#0f5d84');
    skyG.addColorStop(0.28, '#239db2');
    skyG.addColorStop(0.55, '#6cd2ca');
    skyG.addColorStop(0.74, '#f7c27c');
    skyG.addColorStop(0.90, '#ffe49e');
    skyG.addColorStop(1, '#fff3c4');
    c.fillStyle = skyG;
    c.fillRect(-64, -24, w + 128, skyBot + 24);

    // Matahari tropis senja bercahaya tepat terlihat dari lengkungan gerbang dermaga kanan-tengah
    const sunX = w * 0.43;
    const sunY = cam.horizonY + 12;
    drawRadialGlow(c, sunX, sunY, 12, 230, 'rgba(255, 240, 172, 0.65)', 'rgba(255, 190, 110, 0)');
    drawRadialGlow(c, sunX, sunY, 4, 96, 'rgba(255, 252, 224, 0.90)', 'rgba(255, 224, 140, 0)');

    // Sinar matahari hangat menyebar halus
    c.save();
    for (let i = -3; i <= 3; i++) {
      const ang = -Math.PI * 0.5 + i * 0.24;
      const rx = sunX + Math.cos(ang) * 260;
      const ry = sunY + Math.sin(ang) * 190;
      drawGodRay(
        c,
        sunX,
        sunY,
        18,
        rx,
        ry,
        74,
        'rgba(255, 242, 186, 0.16)',
        'rgba(255, 242, 186, 0)',
      );
    }
    c.restore();

    // Piringan inti matahari
    c.fillStyle = '#fffce6';
    c.beginPath();
    c.arc(sunX, sunY, 34, 0, Math.PI * 2);
    c.fill();

    // Awan laut volumetrik tersinari senja keemasan
    drawVolumetricCloudBank(c, w * 0.12, cam.horizonY - 58, 124, 42, '#fff5d4', '#f9cf9b', '#879cb2');
    drawVolumetricCloudBank(c, w * 0.34, cam.horizonY - 76, 146, 46, '#fff8de', '#fbd9a6', '#94a6bd');
    drawVolumetricCloudBank(c, w * 0.62, cam.horizonY - 52, 132, 40, '#ffefd0', '#f4be8c', '#748da8');
    drawVolumetricCloudBank(c, w * 0.86, cam.horizonY - 64, 120, 38, '#ffe9c4', '#ebae84', '#657c9c');
    drawVolumetricCloudBank(c, w * 0.23, cam.horizonY - 22, 86, 26, '#fff5da', '#f7c58c', '#8ea8bd');

    // Pantulan kilau cakrawala laut keemasan di bawah garis horizon
    const glG = c.createLinearGradient(0, cam.horizonY + 18, 0, skyBot);
    glG.addColorStop(0, '#ffd88a');
    glG.addColorStop(0.35, '#46c7c4');
    glG.addColorStop(1, '#12687c');
    c.fillStyle = glG;
    c.fillRect(-64, cam.horizonY + 18, w + 128, skyBot - (cam.horizonY + 18));

    // Kawanan burung laut (camar tropis) terbang bebas di langit senja
    const birds: Array<[number, number, number]> = [
      [w * 0.14, cam.horizonY - 46, 1.0],
      [w * 0.175, cam.horizonY - 34, 0.78],
      [w * 0.24, cam.horizonY - 58, 0.88],
      [w * 0.38, cam.horizonY - 42, 0.92],
      [w * 0.48, cam.horizonY - 64, 0.74],
      [w * 0.52, cam.horizonY - 38, 0.68],
    ];
    c.save();
    for (const [bx, by, bs] of birds) {
      c.strokeStyle = '#24455e';
      c.lineWidth = 2.1 * bs;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(bx - 12 * bs, by + 3 * bs);
      c.quadraticCurveTo(bx - 5 * bs, by - 6 * bs, bx, by);
      c.quadraticCurveTo(bx + 5 * bs, by - 6 * bs, bx + 12 * bs, by + 3 * bs);
      c.stroke();

      // Sorotan emas tipis di punggung sayap
      c.strokeStyle = 'rgba(255, 240, 185, 0.65)';
      c.lineWidth = 1.0 * bs;
      c.beginPath();
      c.moveTo(bx - 9 * bs, by + 1 * bs);
      c.quadraticCurveTo(bx - 4 * bs, by - 5 * bs, bx, by - 1 * bs);
      c.stroke();
    }
    c.restore();
  },

  // LAPISAN 2 (0.72x): Laguna turquoise berkilau, tebing pantai tropis, MERCUSUAR MERAH-PUTIH & kapal brigantin!
  paintNearVista(c, cam) {
    const w = cam.width;
    const seaTop = cam.horizonY + 24;
    const seaBot = cam.floorHorizonY + 95;

    // 1. Hamparan air laguna koral turquoise berlapis gradasi tropis
    const seaG = c.createLinearGradient(0, seaTop, 0, seaBot);
    seaG.addColorStop(0, '#2bb8be');
    seaG.addColorStop(0.28, '#1fa8b6');
    seaG.addColorStop(0.62, '#158398');
    seaG.addColorStop(1, '#0d5369');
    c.fillStyle = seaG;
    c.fillRect(-46, seaTop, w + 92, seaBot - seaTop);

    // 2. Tebing pantai tropis berkilau cahaya senja di sisi kiri jauh & kanan cakrawala
    const drawCoastalCliff = (pts: Array<[number, number]>, topCol: string, rockCol: string, palmX: number, palmY: number) => {
      const cg = c.createLinearGradient(0, palmY - 20, 0, seaTop + 55);
      cg.addColorStop(0, topCol);
      cg.addColorStop(0.45, rockCol);
      cg.addColorStop(1, '#4c4654');
      drawPoly(c, pts, cg, '#273446', 1.6);

      // Pohon palem tropis mungil di puncak tebing
      c.save();
      c.strokeStyle = '#3b2e26';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(palmX, palmY + 4);
      c.quadraticCurveTo(palmX - 4, palmY - 12, palmX + 3, palmY - 24);
      c.stroke();
      c.strokeStyle = '#1f6a52';
      c.lineWidth = 2.4;
      for (const [dx, dy] of [[-14, -4], [-10, -11], [2, -13], [13, -7], [11, 2]]) {
        c.beginPath();
        c.moveTo(palmX + 3, palmY - 24);
        c.quadraticCurveTo(palmX + 3 + dx * 0.5, palmY - 29 + dy * 0.4, palmX + 3 + dx, palmY - 22 + dy);
        c.stroke();
      }
      c.restore();
    };

    drawCoastalCliff(
      [
        [-46, seaTop + 36],
        [w * 0.04, seaTop - 28],
        [w * 0.11, seaTop - 16],
        [w * 0.15, seaTop + 18],
        [-46, seaTop + 42],
      ],
      '#399c72',
      '#b88864',
      w * 0.065,
      seaTop - 22,
    );

    drawCoastalCliff(
      [
        [w * 0.28, seaTop + 14],
        [w * 0.34, seaTop - 20],
        [w * 0.39, seaTop - 8],
        [w * 0.43, seaTop + 16],
      ],
      '#358f6e',
      '#a87b5e',
      w * 0.35,
      seaTop - 16,
    );

    drawCoastalCliff(
      [
        [w * 0.52, seaTop + 18],
        [w * 0.58, seaTop - 26],
        [w * 0.67, seaTop - 18],
        [w * 0.74, seaTop + 18],
      ],
      '#2f8266',
      '#997059',
      w * 0.60,
      seaTop - 22,
    );

    // 3. Jalur pantulan matahari emas & 5 lapisan riak ombak berkilau
    const sunRefX = w * 0.43;
    c.save();
    for (let row = 0; row < 12; row++) {
      const ry = seaTop + 8 + row * 12;
      const spread = 32 + row * 9;
      c.fillStyle = row < 5 ? 'rgba(255, 240, 174, 0.55)' : 'rgba(255, 224, 146, 0.34)';
      c.beginPath();
      c.ellipse(sunRefX + Math.sin(row * 1.9) * 14, ry, spread, 2.2 + row * 0.2, 0, 0, Math.PI * 2);
      c.fill();
    }
    // Pita gelombang buih putih lembut melintasi laguna
    for (let band = 0; band < 5; band++) {
      const by = seaTop + 18 + band * 24;
      c.strokeStyle = band % 2 === 0 ? 'rgba(176, 255, 248, 0.42)' : 'rgba(255, 250, 228, 0.36)';
      c.lineWidth = 1.6 + band * 0.25;
      c.beginPath();
      for (let x = -46; x <= w + 46; x += 26) {
        const wy = by + Math.sin(x * 0.045 + band * 1.7) * (2.2 + band * 0.4);
        if (x === -46) c.moveTo(x, wy);
        else c.lineTo(x, wy);
      }
      c.stroke();
    }
    c.restore();

    // 4. KAPAL LAYAR BRIGANTIN BERTIANG TINGGI (tampak utuh melalui lengkungan laut kanan-tengah!)
    const shipX = w * 0.455;
    const shipY = seaTop + 42;
    c.save();
    c.translate(shipX, shipY);
    // Bayangan refleksi kapal di air
    c.fillStyle = 'rgba(12, 46, 62, 0.34)';
    c.beginPath();
    c.ellipse(0, 10, 44, 6, 0, 0, Math.PI * 2);
    c.fill();

    // Lambung kapal kayu gelap + garis emas waterline + cucur depan
    drawPoly(
      c,
      [
        [-38, -2],
        [34, -4],
        [48, -11],
        [28, 7],
        [-30, 7],
      ],
      '#2c1f30',
      ARENA_INK,
      1.6,
    );
    c.strokeStyle = '#f5ca64';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-33, 2);
    c.lineTo(31, 1);
    c.stroke();
    // Bowsprit (tiang cucur depan)
    c.strokeStyle = '#24182a';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(34, -6);
    c.lineTo(58, -19);
    c.stroke();

    // Dua tiang layar tinggi + tali laberang
    for (const [mx, mh] of [[-12, 62], [13, 52]]) {
      c.strokeStyle = '#26182c';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(mx, -2);
      c.lineTo(mx, -mh);
      c.stroke();

      // Dua layar persegi mengembang tertiup angin senja
      for (const [sy, sw, sh] of [[mh * 0.42, 22, 18], [mh * 0.78, 17, 15]]) {
        const sg = c.createLinearGradient(mx - sw * 0.5, -sy, mx + sw * 0.5, -sy);
        sg.addColorStop(0, '#f3d0a0');
        sg.addColorStop(0.55, '#fff4da');
        sg.addColorStop(1, '#d9a476');
        c.fillStyle = sg;
        c.strokeStyle = '#33223b';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(mx - sw * 0.5, -sy - sh * 0.5);
        c.quadraticCurveTo(mx + 6, -sy, mx - sw * 0.5, -sy + sh * 0.5);
        c.lineTo(mx + sw * 0.5, -sy + sh * 0.5);
        c.quadraticCurveTo(mx + sw * 0.5 + 6, -sy, mx + sw * 0.5, -sy - sh * 0.5);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }
    // Layar segitiga jib depan
    drawPoly(
      c,
      [
        [15, -48],
        [54, -17],
        [24, -10],
      ],
      '#fde9c6',
      '#35223b',
      1.1,
    );
    // Panji laksamana merah melambai di puncak tiang utama
    drawPoly(
      c,
      [
        [-12, -62],
        [-29, -59],
        [-25, -55],
        [-12, -56],
      ],
      '#e23c4a',
      ARENA_INK,
      1.0,
    );
    c.restore();

    // 5. MERCUSUAR BATU GARIS MERAH-PUTIH DETAIL DI PULAU KARANG (terbingkai utuh di lengkungan kiri!)
    const lh = getKoralLighthouseAnchor(cam);
    c.save();
    c.translate(lh.x, lh.baseY);

    // Ombak buih memecah di sekeliling pulau karang
    c.fillStyle = 'rgba(230, 255, 252, 0.72)';
    c.beginPath();
    c.ellipse(0, 12, 82, 13, 0, 0, Math.PI * 2);
    c.fill();

    // Pulau batu koral bertingkat
    const isleG = c.createLinearGradient(0, -14, 0, 16);
    isleG.addColorStop(0, '#c89e72');
    isleG.addColorStop(0.55, '#8f6952');
    isleG.addColorStop(1, '#553f42');
    drawPoly(
      c,
      [
        [-72, 10],
        [-54, -8],
        [-24, -15],
        [26, -14],
        [58, -5],
        [74, 10],
      ],
      isleG,
      ARENA_INK,
      2,
    );
    // Semak tropis hijau di puncak pulau karang
    c.fillStyle = '#2d8b6b';
    c.beginPath();
    c.ellipse(-34, -10, 16, 7, 0, 0, Math.PI * 2);
    c.ellipse(38, -7, 15, 6, 0, 0, Math.PI * 2);
    c.fill();

    // Pondok penjaga mercusuar beratap terakota di samping menara
    c.fillStyle = '#f2e5cb';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.fillRect(14, -30, 28, 19);
    c.strokeRect(14, -30, 28, 19);
    drawPoly(
      c,
      [
        [10, -30],
        [28, -42],
        [46, -30],
      ],
      '#c8463e',
      ARENA_INK,
      1.6,
    );
    // Jendela hangat pondok
    c.fillStyle = '#ffd978';
    c.fillRect(23, -24, 9, 8);
    c.strokeRect(23, -24, 9, 8);

    // Menara batu meruncing garis merah-putih (6 pita batu)
    const towerH = 88;
    const wBot = 22;
    const wTop = 12;
    const bands = 6;
    for (let b = 0; b < bands; b++) {
      const f0 = b / bands;
      const f1 = (b + 1) / bands;
      const y0 = -12 - f0 * towerH;
      const y1 = -12 - f1 * towerH;
      const hw0 = wBot + (wTop - wBot) * f0;
      const hw1 = wBot + (wTop - wBot) * f1;
      const isRed = b % 2 === 0;
      const bg = c.createLinearGradient(-hw0, y0, hw0, y0);
      bg.addColorStop(0, isRed ? '#9e232c' : '#cfc4ae');
      bg.addColorStop(0.45, isRed ? '#e34248' : '#fbf4e4');
      bg.addColorStop(1, isRed ? '#b62a34' : '#ded2bc');
      drawPoly(
        c,
        [
          [-hw0, y0],
          [hw0, y0],
          [hw1, y1],
          [-hw1, y1],
        ],
        bg,
        ARENA_INK,
        1.5,
      );
    }

    // Pintu lengkung biru laut & jendela tangga kecil menara
    c.fillStyle = '#1e3e5c';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, -18, 5, Math.PI, 0);
    c.lineTo(5, -12);
    c.lineTo(-5, -12);
    c.closePath();
    c.fill();
    c.stroke();

    for (const wy of [-44, -68]) {
      c.fillStyle = '#ffe590';
      c.fillRect(-2.5, wy, 5, 7);
      c.strokeRect(-2.5, wy, 5, 7);
    }

    // Balkon besi corbel + pagar galeri mercusuar
    const galY = -12 - towerH;
    c.fillStyle = '#222e3d';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.fillRect(-18, galY - 5, 36, 6);
    c.strokeRect(-18, galY - 5, 36, 6);
    c.strokeStyle = '#1b2430';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-17, galY - 12);
    c.lineTo(17, galY - 12);
    for (let rx = -16; rx <= 16; rx += 5) {
      c.moveTo(rx, galY - 5);
      c.lineTo(rx, galY - 12);
    }
    c.stroke();

    // Rumah lentera kaca bercahaya lensa Fresnel keemasan!
    drawRadialGlow(c, 0, galY - 14, 4, 48, 'rgba(255, 240, 152, 0.75)', 'rgba(255, 210, 90, 0)');
    c.fillStyle = '#fff9c4';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.7;
    c.fillRect(-10, galY - 24, 20, 19);
    c.strokeRect(-10, galY - 24, 20, 19);
    // Kisi kaca rumah lentera
    c.strokeStyle = '#36465c';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-3.5, galY - 24);
    c.lineTo(-3.5, galY - 5);
    c.moveTo(3.5, galY - 24);
    c.lineTo(3.5, galY - 5);
    c.stroke();

    // Kubah kubah merah + puncak penangkal petir emas
    c.fillStyle = '#d43640';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.7;
    c.beginPath();
    c.arc(0, galY - 24, 11.5, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#ffd668';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, galY - 35);
    c.lineTo(0, galY - 45);
    c.stroke();
    c.fillStyle = '#ffe582';
    c.beginPath();
    c.arc(0, galY - 45, 2.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  },

  // LAPISAN 3 (0.42x): Dinding sudut 2-titik rumah perahu maritim, papan navy-krem, porthole & 2 gerbang laut!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(
      cam,
      280,
      760,
    );

    // 1. Dinding Kiri-Belakang: Papan maritim krem lapuk garam (atas) + wainscot navy maritim (bawah)
    c.save();
    traceClosedPoly(c, leftPts);
    c.fillStyle = '#d5c7af';
    c.fill();
    c.clip();

    drawPerspectiveHorizontalPlanks(
      c,
      leftWallPoint,
      0.13,
      0.66,
      14,
      ['#e2d5be', '#d6c8b0', '#cabba1', '#dccfb7'],
      'rgba(46, 36, 32, 0.34)',
      'rgba(52, 42, 38, 0.58)',
    );
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.145, 11, '#1d3a57', '#142a42', '#e4ba64');

    // Lis balok cornice atas biru laut + garis emas
    const cL0 = leftWallPoint(0, 0.535);
    const cL1 = leftWallPoint(1, 0.535);
    const cT1 = leftWallPoint(1, 0.585);
    const cT0 = leftWallPoint(0, 0.585);
    drawPoly(
      c,
      [
        [cL0.x, cL0.y],
        [cL1.x, cL1.y],
        [cT1.x, cT1.y],
        [cT0.x, cT0.y],
      ],
      '#19324d',
      ARENA_INK,
      2.2,
    );
    c.strokeStyle = '#e5bc64';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(cL0.x, cL0.y + 3);
    c.lineTo(cL1.x, cL1.y + 3);
    c.stroke();
    c.restore();

    // 2. Dinding Kanan (Dinding Takhta Laksamana Koral): Panel laksamana navy gelap + mahoni & lis kuningan
    c.save();
    traceClosedPoly(c, rightPts);
    const rwG = c.createLinearGradient(cornerTop.x, 0, cam.width, cam.floorHorizonY);
    rwG.addColorStop(0, '#13273e');
    rwG.addColorStop(0.55, '#1d3b59');
    rwG.addColorStop(1, '#142840');
    c.fillStyle = rwG;
    c.fill();
    c.clip();

    drawPerspectiveHorizontalPlanks(
      c,
      rightWallPoint,
      0.14,
      0.66,
      12,
      ['#1a3653', '#162f49', '#203f5e', '#18334e'],
      'rgba(8, 16, 30, 0.45)',
      'rgba(224, 180, 92, 0.45)',
    );
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.145, 9, '#4c2c1c', '#331c12', '#e5ba60');

    // Cornice dinding kanan
    const rC0 = rightWallPoint(0, 0.535);
    const rC1 = rightWallPoint(1, 0.535);
    const rCT1 = rightWallPoint(1, 0.585);
    const rCT0 = rightWallPoint(0, 0.585);
    drawPoly(
      c,
      [
        [rC0.x, rC0.y],
        [rC1.x, rC1.y],
        [rCT1.x, rCT1.y],
        [rCT0.x, rCT0.y],
      ],
      '#3d2316',
      ARENA_INK,
      2.2,
    );
    c.strokeStyle = '#e5bc64';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(rC0.x, rC0.y + 3);
    c.lineTo(rC1.x, rC1.y + 3);
    c.stroke();

    // 3. Relung Takhta Laksamana Koral di Dinding Kanan (buritan kapal laksamana berukir tali emas!)
    const alcoveG = c.createLinearGradient(cam.bossX, 40, cam.bossX, cam.bossFloorY);
    alcoveG.addColorStop(0, '#0d3e54');
    alcoveG.addColorStop(0.55, '#12546c');
    alcoveG.addColorStop(1, '#0c283c');
    drawBossThroneArchFrame(
      c,
      rightWallPoint,
      0.14,
      0.46,
      0.00,
      0.525,
      alcoveG,
      '#58321c',
      '#f0c668',
      'rgba(104, 245, 232, 0.44)',
      false,
    );

    // Kisi jendela buritan kapal (transom kaca berbingkai emas) di puncak relung takhta
    const trApex = rightWallPoint(0.30, 0.49);
    const trMid = rightWallPoint(0.30, 0.38);
    drawRadialGlow(c, trMid.x, trMid.y, 6, 62, 'rgba(130, 245, 236, 0.35)', 'rgba(0, 0, 0, 0)');
    // Ornamen kerang batu-kunci emas di puncak lengkungan takhta
    c.fillStyle = '#f2c866';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(trApex.x, trApex.y - 4, 15, Math.PI, 0);
    c.lineTo(trApex.x + 8, trApex.y + 8);
    c.lineTo(trApex.x - 8, trApex.y + 8);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();

    // 4. Potong DUA GERBANG LAUT LENGKUNG BESAR di dinding kiri (Mercusuar di kiri, Kapal Brigantin di kanan!)
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.26,
      0.52,
      0.08,
      0.505,
      '#3a2214',
      '#6d4428',
      '#e5bb62',
      '#4f2f1c',
      3,
      2,
      'left',
    );
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.57,
      0.83,
      0.08,
      0.505,
      '#3a2214',
      '#6d4428',
      '#e5bb62',
      '#4f2f1c',
      3,
      2,
      'left',
    );

    // 5. Porthole kuningan terpaku paku keling (tembus langit di dekat sudut + porthole kanan samping takhta)
    drawPerspectiveRivetedPorthole(c, leftWallPoint, 0.915, 0.385, 0.045, 0.068, true);
    drawPerspectiveRivetedPorthole(c, rightWallPoint, 0.068, 0.365, 0.042, 0.064, false);
    drawPerspectiveRivetedPorthole(c, rightWallPoint, 0.535, 0.365, 0.042, 0.064, false);

    // 6. Sambungan tiang sudut 2-dinding dengan AO mendalam
    drawWallCornerCrease(c, cornerTop, cornerBot, '#4a2b18', '#e2b85f');
  },

  // LAPISAN 4 (0.20x): Tiang pancang 3D berteritip & koral, kuda-kuda atap tali & pelampung kaca, roda kemudi & jangkar!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 280, 760);

    // 1. Kuda-kuda atap kayu silang berat rumah perahu + lilitan tali rami & pelampung bola kaca hijau!
    c.save();
    const beamPairs: Array<[number, number]> = [
      [0.24, 0.545],
      [0.545, 0.85],
      [0.85, 1.0],
    ];
    for (const [uA, uB] of beamPairs) {
      const pA = leftWallPoint(uA, 0.52);
      const pB = leftWallPoint(uB, 0.52);
      const pMidTop = leftWallPoint((uA + uB) * 0.5, 0.60);

      // Balok kayu silang diagonal
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 14;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(pA.x, pA.y);
      c.lineTo(pB.x, pB.y);
      c.moveTo(pA.x, pA.y);
      c.lineTo(pMidTop.x, pMidTop.y);
      c.lineTo(pB.x, pB.y);
      c.stroke();

      c.strokeStyle = '#6b4226';
      c.lineWidth = 9;
      c.stroke();

      // Tali rami tebal menggantung melengkung (catenary) + bola pelampung kaca hijau berjaring!
      const sagX = (pA.x + pB.x) * 0.5;
      const sagY = (pA.y + pB.y) * 0.5 + 36;
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(pA.x + 8, pA.y + 4);
      c.quadraticCurveTo(sagX, sagY, pB.x - 8, pB.y + 4);
      c.stroke();
      c.strokeStyle = '#d4ab68';
      c.lineWidth = 3.8;
      c.stroke();

      // Gugus pelampung kaca hijau laut bergantung di tali
      drawGlassFishingFloat(c, sagX - 20, sagY - 4, 11.5, '#58e2be', '#126b68');
      drawGlassFishingFloat(c, sagX + 2, sagY + 6, 13.5, '#68f2d0', '#147870');
      drawGlassFishingFloat(c, sagX + 22, sagY - 5, 10, '#72e8ec', '#196882');
    }

    // 2. Tiang pancang kayu dermaga 3D berdiri bebas berkerak teritip & lumut koral!
    const pilingSpecs: Array<{ pt: { x: number; y: number }; topY: number; wF: number; wS: number; dir: 1 | -1 }> = [
      { pt: leftWallPoint(0.24, 0.0), topY: leftWallPoint(0.24, 0.58).y, wF: 30, wS: 14, dir: 1 },
      { pt: leftWallPoint(0.545, 0.0), topY: leftWallPoint(0.545, 0.58).y, wF: 28, wS: 13, dir: 1 },
      { pt: leftWallPoint(0.855, 0.0), topY: leftWallPoint(0.855, 0.58).y, wF: 25, wS: 12, dir: 1 },
      { pt: leftWallPoint(1.0, 0.0), topY: leftWallPoint(1.0, 0.58).y, wF: 26, wS: 13, dir: -1 },
      { pt: rightWallPoint(0.125, 0.0), topY: rightWallPoint(0.125, 0.58).y, wF: 25, wS: 12, dir: -1 },
      { pt: rightWallPoint(0.478, 0.0), topY: rightWallPoint(0.478, 0.58).y, wF: 27, wS: 13, dir: -1 },
    ];

    for (let idx = 0; idx < pilingSpecs.length; idx++) {
      const p = pilingSpecs[idx];
      drawFreestanding3DPillar(
        c,
        p.pt.x,
        p.topY,
        p.pt.y + 22,
        p.wF,
        p.wS,
        p.dir,
        '#9c7450',
        '#62432a',
        '#3d2718',
        '#d7ac56',
        true,
      );

      // Lilitan ikatan tali tambat kuningan/rami & sabuk besi pada badan tiang
      const strapY = p.topY + (p.pt.y - p.topY) * 0.34;
      c.fillStyle = '#323f4e';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.8;
      c.fillRect(p.pt.x - p.wF * 0.54, strapY, p.wF * 1.08, 10);
      c.strokeRect(p.pt.x - p.wF * 0.54, strapY, p.wF * 1.08, 10);

      // Lilitan tali rami bagian bawah
      const ropeY = p.pt.y - 44;
      c.strokeStyle = '#dbb470';
      c.lineWidth = 3.2;
      for (let r = 0; r < 3; r++) {
        c.beginPath();
        c.moveTo(p.pt.x - p.wF * 0.52, ropeY + r * 5);
        c.lineTo(p.pt.x + p.wF * 0.52, ropeY + r * 5 + 2);
        c.stroke();
      }

      // Gugus kerak teritip (barnacles) kerucut krem-merah muda di dasar tiang!
      for (let b = 0; b < 5; b++) {
        const bx = p.pt.x - p.wF * 0.36 + (b % 3) * (p.wF * 0.34);
        const by = p.pt.y - 6 - Math.floor(b / 3) * 12 - (idx % 2) * 4;
        drawPoly(
          c,
          [
            [bx - 5.5, by + 3],
            [bx - 2.5, by - 5],
            [bx + 2.5, by - 5],
            [bx + 5.5, by + 3],
          ],
          b % 2 === 0 ? '#f4e6d6' : '#f2c2cc',
          ARENA_INK,
          1.2,
        );
        c.fillStyle = '#533548';
        c.beginPath();
        c.ellipse(bx, by - 4.2, 2.2, 1.1, 0, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 3. Roda Kemudi Kapal Kuningan Raksasa terpasang pada pilar tengah antara dua gerbang laut!
    const helmPt = leftWallPoint(0.545, 0.285);
    drawShipsHelmOnPlaque(c, helmPt.x, helmPt.y, 40);

    // 4. Jangkar Besi Tempa Berat pada Plakat Kayu 3D di dekat sudut kanan dinding kiri!
    const anchorPt = leftWallPoint(0.92, 0.21);
    drawForgedAnchorOnPlaque(c, anchorPt.x, anchorPt.y, 0.88);

    // 5. Bendera Panji Sinyal Maritim + Bendera Laksamana mengapit Relung Takhta!
    const flL = rightWallPoint(0.065, 0.45);
    const flR = rightWallPoint(0.545, 0.45);
    drawBannerFlag(c, flL.x, flL.y, 34, 86, '#d63948', '#8a1c2d', '#f5cb68', 'anchor');
    drawBannerFlag(c, flR.x, flR.y, 34, 86, '#1a7c8c', '#0e4958', '#f5cb68', 'crown');

    // Untaian panji sinyal maritim segitiga melintasi atas gerbang laut kedua
    const penL = leftWallPoint(0.56, 0.465);
    const penR = leftWallPoint(0.84, 0.465);
    const flagCols = ['#e6424a', '#f6c84e', '#2694b8', '#f7f1de', '#e6424a', '#2694b8'];
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(penL.x, penL.y);
    c.quadraticCurveTo((penL.x + penR.x) * 0.5, (penL.y + penR.y) * 0.5 + 22, penR.x, penR.y);
    c.stroke();
    for (let i = 0; i < flagCols.length; i++) {
      const f = (i + 0.5) / flagCols.length;
      const fx = penL.x + (penR.x - penL.x) * f;
      const fy = penL.y + (penR.y - penL.y) * f + Math.sin(f * Math.PI) * 16;
      drawPoly(
        c,
        [
          [fx - 8, fy],
          [fx + 8, fy],
          [fx, fy + 18],
        ],
        flagCols[i],
        ARENA_INK,
        1.4,
      );
    }

    // 6. Gugus Anemon Laut Koral Merah Muda & Kerang Mutiara Raksasa Terbuka di tepi dermaga!
    const cor1 = leftWallPoint(0.32, 0.015);
    const cor2 = leftWallPoint(0.75, 0.015);
    const cor3 = rightWallPoint(0.55, 0.015);
    drawCoralAnemoneAndPearl(c, cor1.x, cor1.y + 4, 0.92, true);
    drawCoralAnemoneAndPearl(c, cor2.x, cor2.y + 4, 0.84, true);
    drawCoralAnemoneAndPearl(c, cor3.x, cor3.y + 4, 0.86, false);

    // 7. Lentera Kapal Kuningan tergantung dari kuda-kuda
    const lan1 = leftWallPoint(0.39, 0.51);
    const lan2 = leftWallPoint(0.70, 0.51);
    drawHangingLantern(c, lan1.x, lan1.y, 26, 0.84, '#d9a13e', 'rgba(255, 224, 128, 0.56)', 0.04);
    drawHangingLantern(c, lan2.x, lan2.y, 24, 0.80, '#d9a13e', 'rgba(255, 224, 128, 0.56)', -0.05);
    c.restore();
  },

  // LAPISAN 5 (0.00x TERKUNCI MATI!): Papan dermaga jati berbaut besi, celah air laguna koral, kompas kuningan & podium kapal uap!
  paintLockedFloor(c, cam) {
    // 1. Lantai dermaga papan kayu jati pantai lapuk dengan baseboard
    drawAngledPerspectiveFloor(
      c,
      cam,
      280,
      '#8b6343',
      '#6d4a2f',
      '#472d1c',
      'rgba(24, 12, 8, 0.42)',
      '#3c2314',
      '#deb258',
      16,
      10,
    );

    const { leftWallPoint } = buildAngledCornerWalls(cam, 280, 760);

    // 2. STRIP AIR LAGUNA TURQUOISE BERKILAU & TERUMBU KARANG MERAH-MUDA/TEAL tepat di tepi jatuh dermaga belakang!
    const wA = leftWallPoint(0.18, 0.0);
    const wB = leftWallPoint(0.95, 0.0);
    const deckDropL = cam.proj(-880, 0, 445);
    const deckDropR = cam.proj(185, 0, 752);

    c.save();
    const waterPoly: Array<[number, number]> = [
      [wA.x, wA.y + 2],
      [wB.x, wB.y + 2],
      [deckDropR.x, deckDropR.y],
      [deckDropL.x, deckDropL.y],
    ];
    traceClosedPoly(c, waterPoly);
    const watG = c.createLinearGradient(0, wB.y, 0, deckDropL.y);
    watG.addColorStop(0, '#0f7e8e');
    watG.addColorStop(0.45, '#29cbbd');
    watG.addColorStop(1, '#58f0db');
    c.fillStyle = watG;
    c.fill();
    c.clip();

    // Terumbu karang bawah air bercahaya merah muda & teal terlihat jernih di celah air!
    for (let k = 0; k < 7; k++) {
      const f = 0.08 + (k / 6) * 0.84;
      const rx = wA.x + (wB.x - wA.x) * f;
      const ry = wA.y + (wB.y - wA.y) * f + 14 + (k % 2) * 5;
      drawRadialGlow(
        c,
        rx,
        ry,
        2,
        24,
        k % 2 === 0 ? 'rgba(255, 118, 168, 0.65)' : 'rgba(98, 255, 224, 0.58)',
        'rgba(20, 140, 150, 0)',
      );
      c.fillStyle = k % 2 === 0 ? '#ff79a4' : '#3ee6cb';
      c.beginPath();
      c.ellipse(rx, ry, 13, 5.5, 0.1 * (k % 3 - 1), 0, Math.PI * 2);
      c.fill();
    }
    // Garis buih air menyentuh tepi balok kayu dermaga
    c.strokeStyle = 'rgba(230, 255, 252, 0.72)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(deckDropL.x, deckDropL.y - 3);
    c.lineTo(deckDropR.x, deckDropR.y - 3);
    c.stroke();
    c.restore();

    // Balok tepi kayu jati tebal (curb timber) berjajar baut besi membatasi celah air laguna!
    drawPoly(
      c,
      [
        [deckDropL.x, deckDropL.y - 4],
        [deckDropR.x, deckDropR.y - 4],
        [deckDropR.x, deckDropR.y + 8],
        [deckDropL.x, deckDropL.y + 8],
      ],
      '#6d482a',
      ARENA_INK,
      2.2,
    );
    // Deretan kepala baut besi tempa sepanjang papan dek dermaga
    c.save();
    for (let z = 690; z >= 120; z -= 95) {
      for (let x = -720; x <= 760; x += 155) {
        const bp = cam.proj(x, 0, z);
        if (bp.x < 10 || bp.x > cam.width - 10 || bp.y > cam.height - 6) continue;
        c.fillStyle = '#291c18';
        c.beginPath();
        c.arc(bp.x, bp.y, Math.max(1.4, 2.2 * bp.s), 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255, 222, 168, 0.45)';
        c.beginPath();
        c.arc(bp.x - 0.6, bp.y - 0.6, Math.max(0.7, 1.0 * bp.s), 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();

    // 3. MAWAR KOMPAS NAUTIKA KUNINGAN 8-MATA ANGIN RAKSASA bertatah di lantai tengah!
    const cWx = 75;
    const cWz = 375;
    const cRx = 225;
    const cRz = 165;
    const outerRing = projectFloorRing(cam, cWx, 1, cWz, cRx, cRz, 48);
    const innerRing = projectFloorRing(cam, cWx, 1, cWz, cRx * 0.84, cRz * 0.84, 48);
    const centerPt = cam.proj(cWx, 1, cWz);

    c.save();
    // Piringan dasar kuningan & kayu gelap
    traceClosedPoly(c, outerRing);
    c.fillStyle = 'rgba(42, 26, 18, 0.56)';
    c.fill();
    c.strokeStyle = '#ecc264';
    c.lineWidth = 4.2;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.stroke();

    traceClosedPoly(c, innerRing);
    c.strokeStyle = '#c99338';
    c.lineWidth = 2.2;
    c.stroke();

    // 32 garis derajat kompas mengelilingi bezel
    c.strokeStyle = 'rgba(245, 206, 112, 0.72)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const p0 = cam.proj(cWx + Math.cos(a) * cRx * 0.84, 1, cWz + Math.sin(a) * cRz * 0.84);
      const p1 = cam.proj(cWx + Math.cos(a) * cRx * 0.99, 1, cWz + Math.sin(a) * cRz * 0.99);
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();
    }

    // 8 Jarum Mata Angin (4 utama emas + 4 sekunder biru-laut) berfaset 2 sisi terang-gelap!
    for (let i = 0; i < 8; i++) {
      const isMain = i % 2 === 0;
      const lenScale = isMain ? 0.84 : 0.62;
      const a = (i / 8) * Math.PI * 2;
      const aL = a - Math.PI / 8;
      const aR = a + Math.PI / 8;
      const tip = cam.proj(cWx + Math.cos(a) * cRx * lenScale, 1, cWz + Math.sin(a) * cRz * lenScale);
      const shoulderL = cam.proj(cWx + Math.cos(aL) * cRx * 0.22, 1, cWz + Math.sin(aL) * cRz * 0.22);
      const shoulderR = cam.proj(cWx + Math.cos(aR) * cRx * 0.22, 1, cWz + Math.sin(aR) * cRz * 0.22);

      drawPoly(
        c,
        [
          [centerPt.x, centerPt.y],
          [shoulderL.x, shoulderL.y],
          [tip.x, tip.y],
        ],
        isMain ? '#ffe088' : '#3ec7c4',
        ARENA_INK,
        1.4,
      );
      drawPoly(
        c,
        [
          [centerPt.x, centerPt.y],
          [tip.x, tip.y],
          [shoulderR.x, shoulderR.y],
        ],
        isMain ? '#a87022' : '#185468',
        ARENA_INK,
        1.4,
      );
    }

    // Permata turquoise di pusat mawar kompas
    const gemRing = projectFloorRing(cam, cWx, 1, cWz, 30, 22, 24);
    traceClosedPoly(c, gemRing);
    c.fillStyle = '#52f0df';
    c.fill();
    c.strokeStyle = '#ffd872';
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();

    // 4. Tonggak Tambat Kuningan Berbaut + Gulungan Tali Rami di dek dermaga
    const bol1 = cam.proj(-470, 0, 395);
    const bol2 = cam.proj(170, 0, 625);
    drawMooringBollardWithRope(c, bol1.x, bol1.y, 0.98);
    drawMooringBollardWithRope(c, bol2.x, bol2.y, 0.72);

    // 5. PODIUM KOLAM DERMAGA KAPAL UAP KUNINGAN TERPAKU 2-UNDAKAN LAKSAMANA KORAL (+505, 0, 650)!
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      192,
      128,
      36,
      '#46d9cf',
      '#13768a',
      '#6d4822',
      '#f4ca68',
      'rgba(92, 242, 228, 0.42)',
    );

    // Detil unik kolam kuningan terpaku paku keling & riak air di permukaan atas podium Koral
    const daisTop = cam.proj(505, 36, 650);
    const daisEdgeR = cam.proj(505 + 176, 36, 650);
    const daisEdgeF = cam.proj(505, 36, 650 - 116);
    const drx = Math.abs(daisEdgeR.x - daisTop.x);
    const dry = Math.abs(daisEdgeF.y - daisTop.y);
    c.save();
    // Paku keling kuningan melingkari bibir kolam uap
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = daisTop.x + Math.cos(a) * drx * 0.94;
      const ry = daisTop.y + Math.sin(a) * dry * 0.94;
      c.fillStyle = '#fff0b2';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(rx, ry, 2.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    // Lingkaran riak buih kolam dalam
    c.strokeStyle = 'rgba(220, 255, 252, 0.65)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(daisTop.x, daisTop.y, drx * 0.66, dry * 0.64, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(220, 255, 252, 0.42)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(daisTop.x, daisTop.y, drx * 0.40, dry * 0.38, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Balok atap miring rumah perahu, gulungan tali & kait lentera kapal sudut atas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    c.save();
    // Balok rangka atap kayu gelap melintang tipis di tepi paling atas (bebas HUD)
    const topBeamG = c.createLinearGradient(0, -12, 0, 20);
    topBeamG.addColorStop(0, '#1e100a');
    topBeamG.addColorStop(1, '#4a2a18');
    c.fillStyle = topBeamG;
    c.fillRect(-28, -12, w + 56, 26);
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-28, 14);
    c.lineTo(w + 28, 14);
    c.stroke();

    // Balok kasau sudut kiri atas + pelat siku besi berbaut
    drawPoly(
      c,
      [
        [-28, -12],
        [248, -12],
        [214, 16],
        [44, 112],
        [-28, 134],
      ],
      '#3c2214',
      ARENA_INK,
      2.6,
    );
    drawPoly(
      c,
      [
        [152, 12],
        [192, 12],
        [124, 58],
        [98, 44],
      ],
      '#2a3646',
      ARENA_INK,
      2,
    );

    // Gulungan tali tambat menggantung di sudut kiri atas + katrol kayu
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 9;
    c.beginPath();
    c.arc(64, 54, 24, 0.1 * Math.PI, 1.35 * Math.PI);
    c.stroke();
    c.strokeStyle = '#d4aa66';
    c.lineWidth = 5;
    c.stroke();

    // Balok kasau sudut kanan atas
    drawPoly(
      c,
      [
        [w + 28, -12],
        [w - 244, -12],
        [w - 210, 16],
        [w - 42, 108],
        [w + 28, 128],
      ],
      '#3c2214',
      ARENA_INK,
      2.6,
    );

    // Kait & lentera kapal kuningan menggantung cantik di sudut ekstrem kiri & kanan atas
    drawHangingLantern(c, 126, 12, 34, 0.82, '#cfa042', 'rgba(255, 224, 128, 0.50)', 0.05);
    drawHangingLantern(c, w - 118, 12, 30, 0.80, '#cfa042', 'rgba(255, 224, 128, 0.50)', -0.04);
    c.restore();
  },

  // LAPISAN DINAMIS 60 FPS: Sorotan panggung, sapuan sinar mercusuar (-px*36), kaustik air terkunci & gelembung mutiara!
  drawDynamicLife(c, cam, t, px, py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;

    // 1. Sorotan Panggung Teater Turquoise-Emas menerangi Laksamana Koral
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(148, 252, 242, 0.20)',
      'rgba(104, 240, 226, 0.02)',
      'rgba(130, 250, 240, 0.34)',
      animT,
      reduceMotion,
    );

    // 2. Sapuan Sinar Mercusuar Pantai Keemasan (mengikuti paralaks vista -px * 36)
    const lh = getKoralLighthouseAnchor(cam);
    const beamX = lh.x - px * 36;
    const beamY = lh.lanternY - py * 9;
    const sweep = reduceMotion ? 0.18 : Math.sin(animT * 0.72) * 0.42;
    const sweepCos = Math.cos(sweep);
    const sweepSin = Math.sin(sweep);

    c.save();
    // Batasi sinar di dalam ruang atas/jendela agar terasa masuk secara alami
    drawRadialGlow(
      c,
      beamX,
      beamY,
      2,
      46 + (reduceMotion ? 0 : Math.sin(animT * 3.1) * 6),
      'rgba(255, 248, 186, 0.78)',
      'rgba(255, 220, 120, 0)',
    );
    const bLen = cam.width * 0.42;
    const endX = beamX + sweepCos * bLen;
    const endY = beamY + sweepSin * bLen * 0.38 - 18;
    const beamG = c.createLinearGradient(beamX, beamY, endX, endY);
    beamG.addColorStop(0, 'rgba(255, 248, 190, 0.40)');
    beamG.addColorStop(0.55, 'rgba(255, 232, 146, 0.14)');
    beamG.addColorStop(1, 'rgba(255, 224, 130, 0)');
    c.fillStyle = beamG;
    c.beginPath();
    c.moveTo(beamX, beamY - 5);
    c.lineTo(endX, endY - 54);
    c.lineTo(endX, endY + 54);
    c.lineTo(beamX, beamY + 5);
    c.closePath();
    c.fill();
    c.restore();

    // 3. Kaustik air berkilau TERKUNCI (0.00x) di celah laguna belakang & kolam podium Laksamana Koral
    const { leftWallPoint } = buildAngledCornerWalls(cam, 280, 760);
    const wA = leftWallPoint(0.20, 0.0);
    const wB = leftWallPoint(0.92, 0.0);
    c.save();
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.5) / 8;
      const cx = wA.x + (wB.x - wA.x) * f + Math.sin(animT * 1.9 + i * 1.4) * 14;
      const cy = wA.y + (wB.y - wA.y) * f + 12 + Math.cos(animT * 1.5 + i) * 3;
      const alpha = 0.22 + 0.24 * (0.5 + 0.5 * Math.sin(animT * 2.8 + i * 1.3));
      c.strokeStyle = `rgba(210, 255, 252, ${alpha.toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(cx, cy, 18 + (i % 3) * 6, 3.8, -0.06, 0, Math.PI * 2);
      c.stroke();
    }

    // Riak bercahaya di dalam kolam podium Koral (0.00x terkunci!)
    const daisTop = cam.proj(505, 36, 650);
    const ripplePhase = (animT * 0.45) % 1;
    c.strokeStyle = `rgba(220, 255, 252, ${(0.55 * (1 - ripplePhase)).toFixed(3)})`;
    c.lineWidth = 2.2;
    c.beginPath();
    c.ellipse(
      daisTop.x,
      daisTop.y,
      24 + ripplePhase * 76,
      8 + ripplePhase * 22,
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();

    // 4. Gelembung mutiara iridesen naik dari tepi karang & kolam uap
    for (let b = 0; b < 9; b++) {
      const cycle = ((animT * (0.16 + (b % 3) * 0.05) + b * 0.13) % 1);
      const isDais = b >= 6;
      const bx = isDais
        ? daisTop.x + ((b - 7) * 36) + Math.sin(animT * 2.2 + b) * 8
        : wA.x + (wB.x - wA.x) * (0.12 + (b / 6) * 0.78) + Math.sin(animT * 1.8 + b * 2) * 10;
      const by = (isDais ? daisTop.y : wA.y + (wB.y - wA.y) * (0.12 + (b / 6) * 0.78) + 12) - cycle * 92;
      const r = 3.2 + (b % 3) * 1.6;
      const alpha = Math.sin(cycle * Math.PI) * 0.72;
      c.globalAlpha = alpha;
      c.strokeStyle = '#c8fbff';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(bx, by, r, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(bx - r * 0.32, by - r * 0.32, r * 0.28, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  },
};

// ============================================================================
// 2. ELITE: LADY NOCTURNE (`elite_cubic_steep` - Dalaguna Esteban)
//    "Teater Kotak Musik Senja Nocturne"
// ============================================================================

function getNocturneDrumAnchor(cam: ArenaCamera): { x: number; y: number; w: number; h: number } {
  const { leftWallPoint } = buildAngledCornerWalls(cam, 280, 760);
  const pTL = leftWallPoint(0.79, 0.43);
  const pBR = leftWallPoint(0.985, 0.14);
  const x = pTL.x;
  const y = Math.min(pTL.y, pBR.y - 108);
  const w = Math.max(122, pBR.x - pTL.x);
  const h = Math.max(114, pBR.y - y);
  return { x, y, w, h };
}

function drawCrystalWallCandelabra(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Pelat dinding emas berukir
  c.fillStyle = '#e8be66';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, 8, 7, 15, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // 3 Lengan kuningan melengkung Barok + lilin krim + prisma kristal menggantung
  const arms: Array<[number, number]> = [
    [-20, -10],
    [0, -16],
    [20, -10],
  ];
  for (const [ax, ay] of arms) {
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 4.6;
    c.beginPath();
    c.moveTo(0, 6);
    c.quadraticCurveTo(ax * 0.55, 8, ax, ay + 6);
    c.stroke();

    c.strokeStyle = '#f2c86c';
    c.lineWidth = 2.4;
    c.stroke();

    // Tatakan lilin emas + kristal tetes air mata
    c.fillStyle = '#f8d884';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(ax, ay + 6, 6.5, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Tetesan kristal berkilau menggantung di bawah tatakan
    drawPoly(
      c,
      [
        [ax, ay + 9],
        [ax - 2.6, ay + 15],
        [ax, ay + 20],
        [ax + 2.6, ay + 15],
      ],
      '#e4f2ff',
      ARENA_INK,
      1.0,
    );

    // Batang lilin gading
    c.fillStyle = '#fff5e0';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.3;
    c.fillRect(ax - 2.6, ay - 9, 5.2, 15);
    c.strokeRect(ax - 2.6, ay - 9, 5.2, 15);

    // Cahaya hangat nyala lilin
    drawRadialGlow(c, ax, ay - 14, 1, 18, 'rgba(255, 232, 148, 0.72)', 'rgba(255, 190, 110, 0)');
    c.fillStyle = '#fff8c8';
    c.beginPath();
    c.ellipse(ax, ay - 13, 2.3, 4.4, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawVenetianMirror(
  c: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
): void {
  const hw = w * 0.5;
  const archR = hw;
  const archCenterY = topY + archR;

  c.save();
  // Bayangan jatuh cermin ke dinding belakang
  c.fillStyle = 'rgba(10, 4, 24, 0.36)';
  c.beginPath();
  c.arc(cx + 6, archCenterY + 6, archR + 5, Math.PI, 0);
  c.lineTo(cx + hw + 11, topY + h + 6);
  c.lineTo(cx - hw + 1, topY + h + 6);
  c.closePath();
  c.fill();

  // Bingkai ukiran emas Venesia
  c.beginPath();
  c.arc(cx, archCenterY, archR + 5, Math.PI, 0);
  c.lineTo(cx + hw + 5, topY + h);
  c.lineTo(cx - hw - 5, topY + h);
  c.closePath();
  const fg = c.createLinearGradient(cx - hw, topY, cx + hw, topY + h);
  fg.addColorStop(0, '#ffe39a');
  fg.addColorStop(0.5, '#d89f4e');
  fg.addColorStop(1, '#825224');
  c.fillStyle = fg;
  c.fill();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.stroke();

  // Mahkota ukiran cermin di puncak
  drawPoly(
    c,
    [
      [cx - 12, topY - 2],
      [cx, topY - 16],
      [cx + 12, topY - 2],
      [cx + 6, topY + 4],
      [cx - 6, topY + 4],
    ],
    '#f6cf74',
    ARENA_INK,
    1.8,
  );

  // Permukaan kaca cermin memantulkan cahaya bulan perak-lilac!
  c.save();
  c.beginPath();
  c.arc(cx, archCenterY, archR - 1, Math.PI, 0);
  c.lineTo(cx + hw - 1, topY + h - 5);
  c.lineTo(cx - hw + 1, topY + h - 5);
  c.closePath();
  const mg = c.createLinearGradient(cx - hw, topY, cx + hw, topY + h);
  mg.addColorStop(0, '#c8b8eb');
  mg.addColorStop(0.32, '#7b63a8');
  mg.addColorStop(0.68, '#46326e');
  mg.addColorStop(1, '#8c72b8');
  c.fillStyle = mg;
  c.fill();
  c.clip();

  // Pantulan miring sinar bulan & bintang halus pada kaca cermin
  drawPoly(
    c,
    [
      [cx - hw, topY + h * 0.25],
      [cx + hw, topY + h * 0.04],
      [cx + hw, topY + h * 0.20],
      [cx - hw, topY + h * 0.42],
    ],
    'rgba(246, 238, 255, 0.34)',
    null,
  );
  drawPoly(
    c,
    [
      [cx - hw, topY + h * 0.54],
      [cx + hw, topY + h * 0.34],
      [cx + hw, topY + h * 0.42],
      [cx - hw, topY + h * 0.62],
    ],
    'rgba(235, 224, 255, 0.20)',
    null,
  );
  drawStar4(c, cx - hw * 0.28, topY + h * 0.26, 6, '#ffffff');
  c.restore();

  // Garis bevel dalam kaca
  c.strokeStyle = 'rgba(255, 245, 220, 0.55)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(cx, archCenterY, archR - 3.5, Math.PI, 0);
  c.lineTo(cx + hw - 3.5, topY + h - 8);
  c.lineTo(cx - hw + 3.5, topY + h - 8);
  c.closePath();
  c.stroke();
  c.restore();
}

function drawColossalMusicBoxMechanism(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  c.save();
  // 1. Bayangan jatuh tebal ke dinding belakang
  c.fillStyle = 'rgba(10, 4, 24, 0.44)';
  c.beginPath();
  c.roundRect(x + 8, y + 8, w, h, 10);
  c.fill();

  // 2. Relung proscenium kayu kenari berukir & bingkai emas Barok
  const frameG = c.createLinearGradient(x, y, x + w, y + h);
  frameG.addColorStop(0, '#5a2d34');
  frameG.addColorStop(0.5, '#3b1b28');
  frameG.addColorStop(1, '#220e1a');
  c.fillStyle = frameG;
  c.strokeStyle = '#eec26c';
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(x, y, w, h, 8);
  c.fill();
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.4;
  c.stroke();

  // Rongga interior kotak musik berlapis beludru plum tua
  const pad = 10;
  const ix = x + pad;
  const iy = y + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const recG = c.createLinearGradient(ix, iy, ix, iy + ih);
  recG.addColorStop(0, '#160922');
  recG.addColorStop(0.55, '#28113c');
  recG.addColorStop(1, '#12071d');
  c.fillStyle = recG;
  c.strokeStyle = '#c89648';
  c.lineWidth = 1.6;
  c.fillRect(ix, iy, iw, ih);
  c.strokeRect(ix, iy, iw, ih);

  // Roda gir pengatur kecepatan (governor gear) di kanan atas rongga
  drawGear(c, ix + iw - 18, iy + 22, 16, 10, 0.35, '#e8be62', '#a87226', '#fff0b2', ARENA_INK);
  drawGear(c, ix + 18, iy + 24, 13, 8, -0.2, '#d8a64c', '#8c5a1e', '#ffe49c', ARENA_INK);

  // 3. SILINDER MELODI KUNINGAN RAKSASA 3D (bergradasi metalik silindris + 60+ pin nada timbul!)
  const cylX = ix + 16;
  const cylY = iy + 14;
  const cylW = iw - 32;
  const cylH = Math.round(ih * 0.44);

  // Bantalan penyangga samping kiri & kanan silinder
  c.fillStyle = '#a87228';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.fillRect(cylX - 9, cylY + 4, 9, cylH - 8);
  c.strokeRect(cylX - 9, cylY + 4, 9, cylH - 8);
  c.fillRect(cylX + cylW, cylY + 4, 9, cylH - 8);
  c.strokeRect(cylX + cylW, cylY + 4, 9, cylH - 8);

  // Badan silinder kuningan melengkung 3D
  const cylG = c.createLinearGradient(cylX, cylY, cylX, cylY + cylH);
  cylG.addColorStop(0, '#6c4516');
  cylG.addColorStop(0.22, '#f7d57a');
  cylG.addColorStop(0.36, '#fff4be');
  cylG.addColorStop(0.62, '#d39536');
  cylG.addColorStop(0.86, '#7a4b16');
  cylG.addColorStop(1, '#44260b');
  c.fillStyle = cylG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(cylX, cylY, cylW, cylH, 5);
  c.fill();
  c.stroke();

  // Garis alur pembatas saluran nada tipis pada drum
  c.strokeStyle = 'rgba(72, 42, 12, 0.25)';
  c.lineWidth = 0.9;
  for (let gx = cylX + 10; gx < cylX + cylW - 6; gx += 9) {
    c.beginPath();
    c.moveTo(gx, cylY + 2);
    c.lineTo(gx, cylY + cylH - 2);
    c.stroke();
  }

  // 64 PIN MELODI KUNINGAN TIMBUL BERPOLA ARPEGGIO di permukaan silinder!
  const pinCols = 22;
  for (let col = 0; col < pinCols; col++) {
    const px = cylX + 6 + (col / (pinCols - 1)) * (cylW - 12);
    for (let k = 0; k < 3; k++) {
      const wave = (Math.sin(col * 0.58 + k * 2.15) * 0.5 + 0.5);
      const py = cylY + 5 + wave * (cylH - 10);
      // Bayangan mikro pin
      c.fillStyle = 'rgba(42, 20, 6, 0.65)';
      c.fillRect(px - 0.8, py + 1.2, 2.2, 2.4);
      // Kepala pin mengilap
      c.fillStyle = '#fff5c8';
      c.fillRect(px - 1.1, py - 0.6, 2.2, 2.2);
    }
  }

  // 4. SISIR GIGI BAJA TERGRADUASI INDIVIDU (22 gigi baja panjang -> pendek menempel pada pelat kuningan!)
  const combTopY = cylY + cylH + 2;
  const combBaseY = iy + ih - 14;
  const plateH = 11;
  const teethCount = 22;

  // Pelat dasar kuningan berat bersekrup penahan sisir baja
  const plG = c.createLinearGradient(cylX, combBaseY, cylX, combBaseY + plateH);
  plG.addColorStop(0, '#f5cc6c');
  plG.addColorStop(0.55, '#b87d2c');
  plG.addColorStop(1, '#684014');
  c.fillStyle = plG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.fillRect(cylX - 3, combBaseY, cylW + 6, plateH);
  c.strokeRect(cylX - 3, combBaseY, cylW + 6, plateH);

  // 22 GIGI BAJA TERTALA INDIVIDU (panjang di bass kiri, berangsur memendek halus ke treble kanan!)
  for (let i = 0; i < teethCount; i++) {
    const frac = i / (teethCount - 1);
    const tx = cylX + 3 + frac * (cylW - 10);
    const tw = Math.max(2.6, (cylW - 8) / teethCount - 1.5);
    // Semua ujung atas menyentuh silinder, panjang batang meruncing dari dasar miring bertingkat!
    const tipY = combTopY - 1;
    const rootY = combBaseY + 1;
    const toothG = c.createLinearGradient(tx, tipY, tx, rootY);
    toothG.addColorStop(0, '#eef7ff');
    toothG.addColorStop(0.35, '#a8c2de');
    toothG.addColorStop(0.75, '#687f9e');
    toothG.addColorStop(1, '#3d4c68');

    c.fillStyle = toothG;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(tx + tw * 0.12, tipY);
    c.lineTo(tx + tw * 0.88, tipY);
    c.lineTo(tx + tw, rootY);
    c.lineTo(tx, rootY);
    c.closePath();
    c.fill();
    c.stroke();

    // Pemberat timah nada rendah (bass weights) di bagian bawah gigi-gigi kiri
    if (i < 9) {
      const wLen = (9 - i) * 1.8 + 4;
      c.fillStyle = '#4e5d75';
      c.fillRect(tx + 0.5, rootY - wLen, tw - 1, wLen - 1);
    }
  }

  // 5 Sekrup kuningan beralur pengunci pelat sisir
  for (let s = 0; s < 5; s++) {
    const sx = cylX + 10 + (s / 4) * (cylW - 20);
    const sy = combBaseY + plateH * 0.5;
    c.fillStyle = '#fff0b2';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(sx, sy, 2.8, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(sx - 2, sy - 1);
    c.lineTo(sx + 2, sy + 1);
    c.stroke();
  }

  // Lencana mahkota not musik di puncak bingkai proscenium kotak musik
  c.fillStyle = '#f2c868';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(x + w * 0.5, y, 22, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  drawStar4(c, x + w * 0.5, y, 6, '#fff8d4');
  c.restore();
}

function drawOrnateMusicStand(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Bayangan kontak lantai
  c.fillStyle = 'rgba(10, 4, 24, 0.46)';
  c.beginPath();
  c.ellipse(0, 4, 24, 8, 0, 0, Math.PI * 2);
  c.fill();

  // Kaki tripod kuningan melengkung Barok
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, -14);
  c.quadraticCurveTo(-12, -6, -18, 3);
  c.moveTo(0, -14);
  c.quadraticCurveTo(12, -6, 18, 3);
  c.moveTo(0, -14);
  c.lineTo(0, 5);
  c.moveTo(0, -14);
  c.lineTo(0, -68);
  c.stroke();

  c.strokeStyle = '#ebc064';
  c.lineWidth = 2.4;
  c.stroke();

  // Sandaran partitur miring berukir
  drawPoly(
    c,
    [
      [-26, -86],
      [26, -88],
      [22, -60],
      [-22, -58],
    ],
    '#5e2c3e',
    '#eec46c',
    2.2,
  );

  // Lembaran partitur gading terbuka dengan garis paranada & not mungil!
  drawPoly(
    c,
    [
      [-21, -83],
      [-1, -84],
      [-1, -62],
      [-18, -61],
    ],
    '#fdf4df',
    ARENA_INK,
    1.2,
  );
  drawPoly(
    c,
    [
      [1, -84],
      [21, -85],
      [18, -62],
      [1, -62],
    ],
    '#f6e8cc',
    ARENA_INK,
    1.2,
  );
  c.strokeStyle = 'rgba(72, 42, 62, 0.55)';
  c.lineWidth = 0.8;
  for (let line = 0; line < 4; line++) {
    const ly = -79 + line * 4.5;
    c.beginPath();
    c.moveTo(-17, ly);
    c.lineTo(-4, ly);
    c.moveTo(4, ly - 0.5);
    c.lineTo(17, ly - 0.5);
    c.stroke();
  }
  c.restore();
}

function drawGoldenWindUpKey(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Bayangan kontak lantai di bawah kunci putar
  c.fillStyle = 'rgba(10, 4, 24, 0.42)';
  c.beginPath();
  c.ellipse(-12, 18, 30, 8, -0.1, 0, Math.PI * 2);
  c.fill();

  // Batang silinder emas mencuat dari sisi panggung kotak musik
  const shG = c.createLinearGradient(-38, -8, 18, 8);
  shG.addColorStop(0, '#fff2b0');
  shG.addColorStop(0.5, '#e2ac44');
  shG.addColorStop(1, '#7c4d16');
  c.fillStyle = shG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(-24, -6, 42, 12, 5);
  c.fill();
  c.stroke();

  // Cincin kerah di titik masuk panggung
  c.fillStyle = '#f8d272';
  c.beginPath();
  c.ellipse(16, 0, 5, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Sayap kupu-kupu kunci putar Barok berlubang (atas & bawah!)
  for (const dir of [-1, 1]) {
    const kg = c.createRadialGradient(-34, dir * 18, 2, -32, dir * 18, 22);
    kg.addColorStop(0, '#fff6c4');
    kg.addColorStop(0.55, '#e8b64c');
    kg.addColorStop(1, '#8c581c');
    c.fillStyle = kg;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(-30, dir * 18, 17, 15, dir * 0.28, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Lubang ornamen di tengah pegangan kunci
    c.fillStyle = '#251038';
    c.beginPath();
    c.ellipse(-30, dir * 18, 7.5, 6.2, dir * 0.28, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.restore();
}

const elite_cubic_steep: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): Langit beludru senja lavender-tengah malam, bulan sabit perak terpahat, konstelasi & awan plum!
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyBot = cam.floorHorizonY + 95;

    // Gradasi beludru senja lavender ke ungu tengah malam
    const skyG = c.createLinearGradient(0, -24, 0, skyBot);
    skyG.addColorStop(0, '#100926');
    skyG.addColorStop(0.26, '#281652');
    skyG.addColorStop(0.56, '#583482');
    skyG.addColorStop(0.80, '#9d66ac');
    skyG.addColorStop(1, '#d69ec8');
    c.fillStyle = skyG;
    c.fillRect(-64, -24, w + 128, skyBot + 24);

    // Taburan bintang senja berkilauan & pola konstelasi kecapi/angsa halus
    const constStars: Array<[number, number, number]> = [
      [w * 0.08, cam.horizonY - 68, 3.6],
      [w * 0.13, cam.horizonY - 84, 4.4],
      [w * 0.16, cam.horizonY - 56, 3.2],
      [w * 0.34, cam.horizonY - 78, 4.8],
      [w * 0.39, cam.horizonY - 60, 3.5],
      [w * 0.44, cam.horizonY - 86, 5.2],
      [w * 0.49, cam.horizonY - 64, 3.6],
      [w * 0.42, cam.horizonY - 40, 3.2],
      [w * 0.62, cam.horizonY - 72, 4.0],
      [w * 0.78, cam.horizonY - 66, 4.4],
    ];
    c.save();
    // Garis konstelasi perak-emas tipis
    c.strokeStyle = 'rgba(234, 214, 255, 0.24)';
    c.lineWidth = 1.2;
    const edges: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [3, 4],
      [4, 5],
      [5, 6],
      [4, 7],
      [7, 6],
    ];
    for (const [a, b] of edges) {
      c.beginPath();
      c.moveTo(constStars[a][0], constStars[a][1]);
      c.lineTo(constStars[b][0], constStars[b][1]);
      c.stroke();
    }
    for (const [sx, sy, sr] of constStars) {
      drawRadialGlow(c, sx, sy, 1, sr * 3.4, 'rgba(255, 240, 210, 0.50)', 'rgba(255, 220, 255, 0)');
      drawStar4(c, sx, sy, sr, '#fff4df');
    }
    // Bintang mikro merata
    for (let i = 0; i < 48; i++) {
      const mx = (((i * 197.3) % 100) / 100) * (w + 90) - 45;
      const my = (((i * 83.7) % 100) / 100) * (cam.horizonY + 20) - 18;
      c.fillStyle = i % 3 === 0 ? 'rgba(255, 234, 196, 0.75)' : 'rgba(232, 224, 255, 0.62)';
      c.beginPath();
      c.arc(mx, my, 0.9 + (i % 3) * 0.55, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // BULAN SABIT PERAK TERPAHAT BERCAHAYA HALO (terbingkai utuh melalui jendela lengkung kiri!)
    const moonX = w * 0.195;
    const moonY = cam.horizonY - 24;
    const moonR = 36;
    drawRadialGlow(c, moonX, moonY, 8, 178, 'rgba(232, 214, 255, 0.45)', 'rgba(180, 140, 235, 0)');
    drawRadialGlow(c, moonX, moonY, 4, 78, 'rgba(252, 248, 255, 0.72)', 'rgba(218, 196, 255, 0)');

    // Cakram bayangan earthshine lembut
    c.fillStyle = 'rgba(58, 36, 98, 0.38)';
    c.beginPath();
    c.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    c.fill();

    // Sabit perak terpahat dengan kawah halus & kilau mutiara
    c.save();
    c.beginPath();
    c.arc(moonX, moonY, moonR, 0.22 * Math.PI, 1.78 * Math.PI);
    c.quadraticCurveTo(moonX - moonR * 0.12, moonY, moonX + Math.cos(0.22 * Math.PI) * moonR, moonY + Math.sin(0.22 * Math.PI) * moonR);
    c.closePath();
    const mG = c.createRadialGradient(moonX - 16, moonY - 12, 4, moonX, moonY, moonR * 1.1);
    mG.addColorStop(0, '#ffffff');
    mG.addColorStop(0.55, '#efe8ff');
    mG.addColorStop(1, '#b8a2dc');
    c.fillStyle = mG;
    c.fill();
    c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    c.lineWidth = 1.4;
    c.stroke();
    // Kawah perak lembut pada sabit
    c.fillStyle = 'rgba(154, 130, 196, 0.34)';
    c.beginPath();
    c.ellipse(moonX - 18, moonY - 6, 6, 4.5, -0.3, 0, Math.PI * 2);
    c.ellipse(moonX - 11, moonY + 12, 4.5, 3.2, 0.2, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Awan plum lembut tipis bertepi perak senja
    drawVolumetricCloudBank(c, w * 0.14, cam.horizonY + 18, 118, 28, '#e8c8ea', '#89569e', '#3e235c');
    drawVolumetricCloudBank(c, w * 0.42, cam.horizonY - 8, 138, 30, '#e4bfe8', '#7d4c96', '#381f54');
    drawVolumetricCloudBank(c, w * 0.72, cam.horizonY + 12, 126, 26, '#d4aedb', '#6d4188', '#2e1848');
  },

  // LAPISAN 2 (0.72x): Bukit teras lavender Dalaguna bermandikan bulan, lembah berkabut, cemara sipres & KASTIL BAROK!
  paintNearVista(c, cam) {
    const w = cam.width;
    const baseY = cam.floorHorizonY + 95;
    const hY = cam.horizonY + 26;

    // 1. Bukit lavender jauh + kabut lembah perak-lilac
    const drawHillLayer = (
      points: Array<[number, number]>,
      topCol: string,
      botCol: string,
      terraceCol: string,
      terraceCount: number,
    ) => {
      c.save();
      c.beginPath();
      c.moveTo(points[0][0], baseY);
      for (const [px, py] of points) c.lineTo(px, py);
      c.lineTo(points[points.length - 1][0], baseY);
      c.closePath();
      const hg = c.createLinearGradient(0, hY - 30, 0, baseY);
      hg.addColorStop(0, topCol);
      hg.addColorStop(1, botCol);
      c.fillStyle = hg;
      c.fill();

      c.clip();
      // Garis terasering perkebunan lavender bermandikan cahaya bulan
      c.strokeStyle = terraceCol;
      c.lineWidth = 2.2;
      for (let t = 1; t <= terraceCount; t++) {
        c.beginPath();
        for (let i = 0; i < points.length; i++) {
          const [px, py] = points[i];
          const ty = py + t * 14 + Math.sin(i * 1.4 + t) * 4;
          if (i === 0) c.moveTo(px, ty);
          else c.lineTo(px, ty);
        }
        c.stroke();
      }
      c.restore();
    };

    drawHillLayer(
      [
        [-46, hY + 28],
        [w * 0.12, hY - 8],
        [w * 0.28, hY + 14],
        [w * 0.44, hY - 14],
        [w * 0.62, hY + 12],
        [w * 0.82, hY - 10],
        [w + 46, hY + 24],
      ],
      '#694696',
      '#39215c',
      'rgba(218, 190, 255, 0.22)',
      4,
    );

    // Kabut lembah perak bercahaya di celah bukit jauh & menengah
    const mist1 = c.createLinearGradient(0, hY + 10, 0, hY + 62);
    mist1.addColorStop(0, 'rgba(222, 198, 255, 0)');
    mist1.addColorStop(0.5, 'rgba(222, 198, 255, 0.26)');
    mist1.addColorStop(1, 'rgba(222, 198, 255, 0)');
    c.fillStyle = mist1;
    c.fillRect(-46, hY + 10, w + 92, 52);

    // 2. MENARA KASTIL BAROK SENJA DI PUNCAK BUKIT (terbingkai menawan melalui jendela balkon kedua!)
    const castX = w * 0.415;
    const castY = hY + 34;
    c.save();
    c.translate(castX, castY);
    // Jembatan lengkung viaduk kecil kastil
    c.fillStyle = '#331d52';
    c.strokeStyle = '#1b0d30';
    c.lineWidth = 1.4;
    c.fillRect(-68, -14, 136, 20);
    // Tembok istana & 4 menara puncak kubah bawang Barok
    const towers: Array<[number, number, number, number]> = [
      [-48, -46, 16, 46],
      [-18, -66, 22, 66],
      [14, -74, 24, 74],
      [44, -50, 16, 50],
    ];
    for (const [tx, ty, tw, th] of towers) {
      const tg = c.createLinearGradient(tx - tw * 0.5, ty, tx + tw * 0.5, ty);
      tg.addColorStop(0, '#5a3b84');
      tg.addColorStop(0.55, '#3b2260');
      tg.addColorStop(1, '#24123e');
      c.fillStyle = tg;
      c.strokeStyle = '#180c2c';
      c.lineWidth = 1.5;
      c.fillRect(tx - tw * 0.5, ty, tw, th);
      c.strokeRect(tx - tw * 0.5, ty, tw, th);

      // Atap kubah bawang Barok meruncing + puncak emas
      c.fillStyle = '#2a164a';
      c.beginPath();
      c.moveTo(tx - tw * 0.62, ty);
      c.quadraticCurveTo(tx - tw * 0.52, ty - 14, tx, ty - 28);
      c.quadraticCurveTo(tx + tw * 0.52, ty - 14, tx + tw * 0.62, ty);
      c.closePath();
      c.fill();
      c.stroke();

      // Jendela cahaya lilin hangat kecil di menara
      c.fillStyle = '#ffdf88';
      c.fillRect(tx - 2.2, ty + 10, 4.4, 7);
      if (th > 58) {
        c.fillRect(tx - 2.2, ty + 24, 4.4, 7);
      }
    }
    // Sorotan tepi perak bulan di kubah utama
    c.strokeStyle = 'rgba(238, 224, 255, 0.58)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(14 - 11, -74);
    c.quadraticCurveTo(14 - 8, -88, 14, -101);
    c.stroke();
    c.restore();

    // 3. Bukit teras lavender menengah & depan + SILUET POHON SIPRES RAMPING
    drawHillLayer(
      [
        [-46, hY + 56],
        [w * 0.14, hY + 26],
        [w * 0.30, hY + 46],
        [w * 0.52, hY + 32],
        [w * 0.74, hY + 50],
        [w + 46, hY + 34],
      ],
      '#46296d',
      '#21103b',
      'rgba(196, 158, 242, 0.25)',
      5,
    );

    const cypresses: Array<[number, number, number]> = [
      [w * 0.08, hY + 44, 1.05],
      [w * 0.11, hY + 38, 0.85],
      [w * 0.145, hY + 34, 1.15],
      [w * 0.24, hY + 48, 0.92],
      [w * 0.27, hY + 50, 0.78],
      [w * 0.34, hY + 46, 0.95],
      [w * 0.50, hY + 40, 1.1],
      [w * 0.535, hY + 42, 0.88],
    ];
    c.save();
    for (const [cx, cy, cs] of cypresses) {
      c.fillStyle = '#190c30';
      c.beginPath();
      c.moveTo(cx, cy - 38 * cs);
      c.quadraticCurveTo(cx + 8 * cs, cy - 16 * cs, cx + 6 * cs, cy + 4);
      c.lineTo(cx - 6 * cs, cy + 4);
      c.quadraticCurveTo(cx - 8 * cs, cy - 16 * cs, cx, cy - 38 * cs);
      c.closePath();
      c.fill();
      // Rim perak tipis di sisi kiri pohon sipres menghadap bulan
      c.strokeStyle = 'rgba(216, 192, 255, 0.35)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(cx, cy - 37 * cs);
      c.quadraticCurveTo(cx - 7 * cs, cy - 16 * cs, cx - 5 * cs, cy + 2);
      c.stroke();
    }
    c.restore();

    // Lapisan kabut lembah dekat
    const mist2 = c.createLinearGradient(0, hY + 56, 0, baseY);
    mist2.addColorStop(0, 'rgba(182, 146, 232, 0.22)');
    mist2.addColorStop(1, 'rgba(42, 20, 72, 0.45)');
    c.fillStyle = mist2;
    c.fillRect(-46, hY + 56, w + 92, baseY - (hY + 56));
  },

  // LAPISAN 3 (0.42x): Dinding sudut 2-titik opera beludru plum Barok, wainscoting emas, paranada & 2 jendela balkon!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(
      cam,
      280,
      760,
    );

    const drawDamaskAndMusicFrieze = (wallPt: WallPointFn, cols: number) => {
      // Motif damask beludru belah-ketupat plum halus di dinding
      c.save();
      c.strokeStyle = 'rgba(196, 134, 212, 0.14)';
      c.lineWidth = 1.2;
      for (let i = 0; i < cols; i++) {
        const u = (i + 0.5) / cols;
        for (const v of [0.24, 0.38]) {
          const pT = wallPt(u, v + 0.045);
          const pR = wallPt(u + 0.028, v);
          const pB = wallPt(u, v - 0.045);
          const pL = wallPt(u - 0.028, v);
          c.beginPath();
          c.moveTo(pT.x, pT.y);
          c.lineTo(pR.x, pR.y);
          c.lineTo(pB.x, pB.y);
          c.lineTo(pL.x, pL.y);
          c.closePath();
          c.stroke();
        }
      }

      // Pita Frieze Paranada Musik 5-garis & ukiran emas Barok di bagian atas dinding (v = 0.49..0.56)
      const fB0 = wallPt(0, 0.49);
      const fB1 = wallPt(1, 0.49);
      const fT1 = wallPt(1, 0.565);
      const fT0 = wallPt(0, 0.565);
      drawPoly(
        c,
        [
          [fB0.x, fB0.y],
          [fB1.x, fB1.y],
          [fT1.x, fT1.y],
          [fT0.x, fT0.y],
        ],
        '#281038',
        ARENA_INK,
        2,
      );
      // 5 Garis paranada musik emas mengikuti perspektif!
      c.strokeStyle = 'rgba(242, 198, 114, 0.58)';
      c.lineWidth = 1.15;
      for (let s = 0; s < 5; s++) {
        const vs = 0.504 + s * 0.011;
        const p0 = wallPt(0, vs);
        const p1 = wallPt(1, vs);
        c.beginPath();
        c.moveTo(p0.x, p0.y);
        c.lineTo(p1.x, p1.y);
        c.stroke();
      }
      // Kepala not emas & ukiran sulur pada pita paranada
      c.fillStyle = '#f8d580';
      for (let n = 1; n < cols * 2; n++) {
        const u = n / (cols * 2);
        const v = 0.512 + ((n * 3) % 4) * 0.010;
        const np = wallPt(u, v);
        c.beginPath();
        c.ellipse(np.x, np.y, 3.6, 2.5, -0.3, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#f8d580';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(np.x + 3, np.y);
        c.lineTo(np.x + 3, np.y - 12);
        c.stroke();
      }
      // Lis emas batas bawah & atas frieze
      c.strokeStyle = '#e8ba68';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(fB0.x, fB0.y);
      c.lineTo(fB1.x, fB1.y);
      c.moveTo(fT0.x, fT0.y);
      c.lineTo(fT1.x, fT1.y);
      c.stroke();
      c.restore();
    };

    // 1. Dinding Kiri-Belakang: Beludru opera plum gelap + wainscoting kayu kenari berlis emas rose-gold
    c.save();
    traceClosedPoly(c, leftPts);
    const lwG = c.createLinearGradient(0, 0, cornerTop.x, cam.floorHorizonY);
    lwG.addColorStop(0, '#441d56');
    lwG.addColorStop(0.55, '#331546');
    lwG.addColorStop(1, '#210d33');
    c.fillStyle = lwG;
    c.fill();
    c.clip();

    drawDamaskAndMusicFrieze(leftWallPoint, 10);
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.145, 10, '#3e1d3b', '#27102a', '#e8b874');
    c.restore();

    // 2. Dinding Kanan (Dinding Takhta Proscenium Opera Lady Nocturne)
    c.save();
    traceClosedPoly(c, rightPts);
    const rwG = c.createLinearGradient(cornerTop.x, 0, cam.width, cam.floorHorizonY);
    rwG.addColorStop(0, '#220d36');
    rwG.addColorStop(0.55, '#38174c');
    rwG.addColorStop(1, '#26103a');
    c.fillStyle = rwG;
    c.fill();
    c.clip();

    drawDamaskAndMusicFrieze(rightWallPoint, 8);
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.145, 8, '#3b1a38', '#250e28', '#e8b874');

    // Relung Takhta Proscenium Opera Barok di belakang Lady Nocturne!
    const alcG = c.createLinearGradient(cam.bossX, 30, cam.bossX, cam.bossFloorY);
    alcG.addColorStop(0, '#18092c');
    alcG.addColorStop(0.5, '#311450');
    alcG.addColorStop(1, '#1c0b30');
    drawBossThroneArchFrame(
      c,
      rightWallPoint,
      0.14,
      0.46,
      0.00,
      0.525,
      alcG,
      '#582144',
      '#f2c674',
      'rgba(228, 166, 255, 0.46)',
      false,
    );

    // Mahkota kerang Barok & simbol kecapi emas di puncak takhta proscenium
    const crownPt = rightWallPoint(0.30, 0.525);
    c.fillStyle = '#f2c86e';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(crownPt.x, crownPt.y - 2, 18, Math.PI, 0);
    c.lineTo(crownPt.x + 12, crownPt.y + 8);
    c.lineTo(crownPt.x - 12, crownPt.y + 8);
    c.closePath();
    c.fill();
    c.stroke();
    drawStar4(c, crownPt.x, crownPt.y - 6, 7.5, '#fff8da');
    c.restore();

    // 3. Potong DUA JENDELA BALKON LENGKUNG MENJULANG di dinding kiri (Bulan sabit di kiri, Kastil Barok di kanan!)
    const balconyWindows: Array<[number, number]> = [
      [0.27, 0.49],
      [0.55, 0.76],
    ];
    for (const [u0, u1] of balconyWindows) {
      carvePerspectiveArchWindow(
        c,
        leftWallPoint,
        u0,
        u1,
        0.125,
        0.505,
        '#2b123a',
        '#723c52',
        '#f2c574',
        '#b88856',
        2,
        3,
        'left',
      );
      // Pagar langkan balkon Juliet mungil di ambang bawah jendela
      const balTopL = leftWallPoint(u0 + 0.006, 0.185);
      const balTopR = leftWallPoint(u1 - 0.006, 0.185);
      c.save();
      c.strokeStyle = '#eec272';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(balTopL.x, balTopL.y);
      c.lineTo(balTopR.x, balTopR.y);
      c.stroke();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.4;
      c.stroke();
      for (let b = 1; b <= 6; b++) {
        const bu = u0 + ((u1 - u0) * b) / 7;
        const pb0 = leftWallPoint(bu, 0.128);
        const pb1 = leftWallPoint(bu, 0.185);
        c.strokeStyle = '#e4b668';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(pb0.x, pb0.y);
        c.lineTo(pb1.x, pb1.y);
        c.stroke();
      }
      c.restore();
    }

    // 4. Lipatan sudut 2-dinding Barok
    drawWallCornerCrease(c, cornerTop, cornerBot, '#3e1a42', '#ecc272');
  },

  // LAPISAN 4 (0.20x): Kolom Barok fluted emas, tirai beludru ungu, SILINDER KOTAK MUSIK + SISIR BAJA, cermin Venesia & candelabra!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 280, 760);

    c.save();
    // 1. Tirai beludru ungu berlipat mewah dengan rumbai emas mengapit jendela & relung takhta!
    const w1L = leftWallPoint(0.265, 0.515);
    const w1Lb = leftWallPoint(0.265, 0.06);
    const w1R = leftWallPoint(0.495, 0.515);
    const w1Rb = leftWallPoint(0.495, 0.06);
    drawDrapedVelvetCurtain(c, w1L.x - 10, w1L.y - 12, w1Lb.y + 18, 44, 'left', '#823494', '#561e6e', '#321048', '#f2c872');
    drawDrapedVelvetCurtain(c, w1R.x + 10, w1R.y - 12, w1Rb.y + 18, 42, 'right', '#823494', '#561e6e', '#321048', '#f2c872');

    const w2L = leftWallPoint(0.545, 0.515);
    const w2Lb = leftWallPoint(0.545, 0.06);
    const w2R = leftWallPoint(0.765, 0.515);
    const w2Rb = leftWallPoint(0.765, 0.06);
    drawDrapedVelvetCurtain(c, w2L.x - 8, w2L.y - 12, w2Lb.y + 18, 40, 'left', '#823494', '#561e6e', '#321048', '#f2c872');
    drawDrapedVelvetCurtain(c, w2R.x + 8, w2R.y - 12, w2Rb.y + 18, 38, 'right', '#823494', '#561e6e', '#321048', '#f2c872');

    // Tirai beludru kerajaan mengapit Relung Takhta Lady Nocturne!
    const thL = rightWallPoint(0.135, 0.53);
    const thLb = rightWallPoint(0.135, 0.02);
    const thR = rightWallPoint(0.465, 0.53);
    const thRb = rightWallPoint(0.465, 0.02);
    drawDrapedVelvetCurtain(c, thL.x - 10, thL.y - 14, thLb.y + 16, 48, 'left', '#9a2862', '#641748', '#380c2e', '#f6ce78');
    drawDrapedVelvetCurtain(c, thR.x + 10, thR.y - 14, thRb.y + 16, 48, 'right', '#9a2862', '#641748', '#380c2e', '#f6ce78');

    // 2. Kolom Barok 3D berdiri bebas beralur fluted (marmer mawar-gading & kapital emas)
    const cols: Array<{ pt: { x: number; y: number }; topY: number; wF: number; wS: number; dir: 1 | -1 }> = [
      { pt: leftWallPoint(0.24, 0.0), topY: leftWallPoint(0.24, 0.56).y, wF: 28, wS: 13, dir: 1 },
      { pt: leftWallPoint(0.52, 0.0), topY: leftWallPoint(0.52, 0.56).y, wF: 26, wS: 12, dir: 1 },
      { pt: leftWallPoint(1.0, 0.0), topY: leftWallPoint(1.0, 0.56).y, wF: 25, wS: 12, dir: -1 },
      { pt: rightWallPoint(0.115, 0.0), topY: rightWallPoint(0.115, 0.56).y, wF: 26, wS: 12, dir: -1 },
      { pt: rightWallPoint(0.485, 0.0), topY: rightWallPoint(0.485, 0.56).y, wF: 27, wS: 13, dir: -1 },
    ];
    for (const col of cols) {
      drawFreestanding3DPillar(
        c,
        col.pt.x,
        col.topY,
        col.pt.y + 22,
        col.wF,
        col.wS,
        col.dir,
        '#e8d5e4',
        '#a283aa',
        '#624572',
        '#f0c66e',
        true,
      );
    }

    // 3. Cermin Venesia Lengkung Tinggi memantulkan kilau bulan (di pilar antara 2 jendela & dinding kanan!)
    const mir1Top = leftWallPoint(0.52, 0.43);
    const mir1Bot = leftWallPoint(0.52, 0.16);
    drawVenetianMirror(c, mir1Top.x, mir1Top.y, 38, Math.max(82, mir1Bot.y - mir1Top.y));

    const mir2Top = rightWallPoint(0.545, 0.44);
    const mir2Bot = rightWallPoint(0.545, 0.15);
    drawVenetianMirror(c, mir2Top.x, mir2Top.y, 44, Math.max(92, mir2Bot.y - mir2Top.y));

    // 4. MEKANISME KOTAK MUSIK KOLOSAL 3D: SILINDER KUNINGAN BER-PIN + 22 GIGI SISIR BAJA TERGRADUASI!
    const drum = getNocturneDrumAnchor(cam);
    drawColossalMusicBoxMechanism(c, drum.x, drum.y, drum.w, drum.h);

    // 5. Candelabra Dinding Kristal 3-Cabang menyala hangat pada kolom Barok!
    const cand1 = leftWallPoint(0.24, 0.30);
    const cand2 = leftWallPoint(1.0, 0.31);
    const cand3 = rightWallPoint(0.115, 0.31);
    const cand4 = rightWallPoint(0.485, 0.31);
    drawCrystalWallCandelabra(c, cand1.x, cand1.y, 0.85);
    drawCrystalWallCandelabra(c, cand2.x, cand2.y, 0.82);
    drawCrystalWallCandelabra(c, cand3.x, cand3.y, 0.82);
    drawCrystalWallCandelabra(c, cand4.x, cand4.y, 0.85);
    c.restore();
  },

  // LAPISAN 5 (0.00x TERKUNCI MATI!): Parket berlian kilap cermin, pantulan bulan, piringan kotak musik + kunci G & podium balerina!
  paintLockedFloor(c, cam) {
    // 1. Dasar lantai balairung senja plum mengilap dengan baseboard rose-gold
    drawAngledPerspectiveFloor(
      c,
      cam,
      280,
      '#3a1d4f',
      '#28123a',
      '#180928',
      'rgba(232, 184, 128, 0.24)',
      '#38193a',
      '#f0c474',
      16,
      9,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 280, 760);
    const pLeft = leftWallPoint(0, 0);
    const pCorner = leftWallPoint(1, 0);
    const pRight = rightWallPoint(1, 0);

    // 2. Pola Parket Berlian Plum-Senja & Rose-Gold Terproyeksi 3D sejati di atas lantai terkunci!
    c.save();
    c.beginPath();
    c.moveTo(-10, pLeft.y);
    c.lineTo(pLeft.x, pLeft.y);
    c.lineTo(pCorner.x, pCorner.y);
    c.lineTo(pRight.x, pRight.y);
    c.lineTo(cam.width + 10, pRight.y);
    c.lineTo(cam.width + 10, cam.height + 10);
    c.lineTo(-10, cam.height + 10);
    c.closePath();
    c.clip();

    const stepX = 165;
    const stepZ = 120;
    for (let iz = 0; iz < 7; iz++) {
      const zMid = 100 + iz * stepZ;
      for (let ix = -6; ix <= 6; ix++) {
        const xMid = ix * stepX + (iz % 2 === 0 ? 0 : stepX * 0.5);
        const isGoldTone = ((ix + iz) & 1) === 0;
        drawQuad3D(
          c,
          cam,
          [
            [xMid, 0.5, zMid + stepZ * 0.52],
            [xMid + stepX * 0.52, 0.5, zMid],
            [xMid, 0.5, zMid - stepZ * 0.52],
            [xMid - stepX * 0.52, 0.5, zMid],
          ],
          isGoldTone ? 'rgba(98, 52, 118, 0.34)' : 'rgba(42, 18, 66, 0.42)',
          'rgba(240, 192, 134, 0.20)',
          1.1,
        );
      }
    }

    // 3. Pantulan cahaya bulan perak-lilac lembut jatuh dari kedua jendela balkon di lantai mengilap!
    for (const [uA, uB] of [[0.28, 0.48], [0.56, 0.75]]) {
      const pA = leftWallPoint(uA, 0);
      const pB = leftWallPoint(uB, 0);
      const rG = c.createLinearGradient(pA.x, pA.y, pB.x + 150, pB.y + 195);
      rG.addColorStop(0, 'rgba(226, 206, 255, 0.22)');
      rG.addColorStop(0.55, 'rgba(210, 178, 252, 0.10)');
      rG.addColorStop(1, 'rgba(200, 166, 248, 0)');
      drawPoly(
        c,
        [
          [pA.x, pA.y + 2],
          [pB.x, pB.y + 2],
          [pB.x + 165, pB.y + 198],
          [pA.x + 135, pA.y + 218],
        ],
        rG,
        null,
      );
    }
    c.restore();

    // 4. PIRINGAN PUTAR KOTAK MUSIK KUNINGAN BERUKIR & MOZAIK KUNCI TREBLE EMAS MONUMENTAL di tengah lantai!
    const mWx = 72;
    const mWz = 370;
    const mRx = 238;
    const mRz = 166;
    const discOuter = projectFloorRing(cam, mWx, 1, mWz, mRx, mRz, 52);
    const discMid = projectFloorRing(cam, mWx, 1, mWz, mRx * 0.84, mRz * 0.84, 52);
    const discInner = projectFloorRing(cam, mWx, 1, mWz, mRx * 0.56, mRz * 0.56, 44);
    const mCenter = cam.proj(mWx, 1, mWz);

    c.save();
    traceClosedPoly(c, discOuter);
    const dg = c.createRadialGradient(mCenter.x, mCenter.y, 12, mCenter.x, mCenter.y, 240);
    dg.addColorStop(0, 'rgba(84, 42, 112, 0.72)');
    dg.addColorStop(0.68, 'rgba(54, 24, 78, 0.78)');
    dg.addColorStop(1, 'rgba(196, 146, 76, 0.65)');
    c.fillStyle = dg;
    c.fill();
    c.strokeStyle = '#f2c872';
    c.lineWidth = 4.2;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.stroke();

    // Garis alur piringan kotak musik + 24 takik gigi emas
    traceClosedPoly(c, discMid);
    c.strokeStyle = 'rgba(246, 206, 122, 0.75)';
    c.lineWidth = 2;
    c.stroke();
    traceClosedPoly(c, discInner);
    c.strokeStyle = 'rgba(246, 206, 122, 0.48)';
    c.lineWidth = 1.6;
    c.stroke();

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const p0 = cam.proj(mWx + Math.cos(a) * mRx * 0.85, 1, mWz + Math.sin(a) * mRz * 0.85);
      const p1 = cam.proj(mWx + Math.cos(a) * mRx * 0.99, 1, mWz + Math.sin(a) * mRz * 0.99);
      c.strokeStyle = i % 2 === 0 ? '#ffe094' : 'rgba(240, 190, 110, 0.55)';
      c.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();

      // Pin mutiara ibu-mutiara di 12 sektor utama
      if (i % 2 === 0) {
        const pm = cam.proj(mWx + Math.cos(a) * mRx * 0.92, 1, mWz + Math.sin(a) * mRz * 0.92);
        c.fillStyle = '#f8ebff';
        c.beginPath();
        c.arc(pm.x, pm.y, 2.8, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Mozaik Kunci Treble (G-Clef) Emas Terproyeksi di Pusat Piringan!
    const clefCurve: Array<[number, number]> = [
      [-10, 74],
      [6, 86],
      [18, 72],
      [4, 42],
      [-28, 12],
      [-32, -22],
      [0, -46],
      [34, -22],
      [26, 12],
      [-4, 20],
      [-16, 2],
      [2, -16],
      [12, -2],
    ];
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 7.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    clefCurve.forEach(([ox, oz], idx) => {
      const pt = cam.proj(mWx + ox * 1.4, 1.5, mWz - oz * 1.1);
      if (idx === 0) c.moveTo(pt.x, pt.y);
      else c.lineTo(pt.x, pt.y);
    });
    c.stroke();
    c.strokeStyle = '#ffdc80';
    c.lineWidth = 3.8;
    c.stroke();
    c.restore();

    // 5. Standar Partitur Musik Emas & Candelabra Berdiri di sudut balairung (0.00x terkunci!)
    const standPt = cam.proj(-445, 0, 425);
    drawOrnateMusicStand(c, standPt.x, standPt.y, 0.95);
    const floorCand = cam.proj(195, 0, 650);
    drawCrystalWallCandelabra(c, floorCand.x, floorCand.y - 46, 0.78);
    // Tiang penyangga candelabra lantai
    c.save();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(floorCand.x, floorCand.y - 34);
    c.lineTo(floorCand.x, floorCand.y);
    c.stroke();
    c.strokeStyle = '#ecc268';
    c.lineWidth = 3;
    c.stroke();
    c.restore();

    // 6. PODIUM PANGGUNG BALERINA BELUDRU & CERMIN 2-UNDAKAN LADY NOCTURNE (+505, 0, 650) + KUNCI PUTAR EMAS RAKSASA!
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      190,
      126,
      38,
      '#dfd2f8',
      '#7f5ca8',
      '#5c1d4c',
      '#f6ce78',
      'rgba(228, 166, 255, 0.44)',
    );

    // Kilau pantulan cermin di permukaan panggung balerina + lampu kaki panggung (footlights) emas
    const dTop = cam.proj(505, 38, 650);
    const dEdgeR = cam.proj(505 + 174, 38, 650);
    const dEdgeF = cam.proj(505, 38, 650 - 115);
    const rx = Math.abs(dEdgeR.x - dTop.x);
    const ry = Math.abs(dEdgeF.y - dTop.y);
    c.save();
    c.strokeStyle = 'rgba(255, 250, 255, 0.65)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(dTop.x, dTop.y, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
    c.stroke();
    // 7 Lampu kaki teater (footlights) hangat di lengkung depan panggung
    for (let fl = 0; fl < 7; fl++) {
      const a = 0.16 * Math.PI + (fl / 6) * 0.68 * Math.PI;
      const fx = dTop.x + Math.cos(a) * rx * 0.92;
      const fy = dTop.y + Math.sin(a) * ry * 0.92;
      drawRadialGlow(c, fx, fy, 1, 14, 'rgba(255, 234, 152, 0.68)', 'rgba(255, 210, 120, 0)');
      c.fillStyle = '#fff5be';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(fx, fy, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // KUNCI PUTAR KOTAK MUSIK EMAS RAKSASA mencuat megah di sisi kiri panggung balerina!
    const keyAnchor = cam.proj(505 - 196, 18, 635);
    drawGoldenWindUpKey(c, keyAnchor.x, keyAnchor.y, 0.96);
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Tirai proscenium opera beludru crimson-plum & valance berumbai emas di sudut atas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    c.save();
    // Tirai proscenium sudut kiri & kanan atas (pendek & terpinggir rapi agar ZERO halangi karakter/HUD)
    drawDrapedVelvetCurtain(c, -28, -12, 236, 168, 'left', '#9a2458', '#681542', '#380928', '#f6ce74');
    drawDrapedVelvetCurtain(c, w + 28, -12, 236, 168, 'right', '#9a2458', '#681542', '#380928', '#f6ce74');

    // Valance / pelmet beludru bergelombang (scalloped) di tepi paling atas + rumbai emas
    const scallops = 7;
    const span = w + 56;
    const step = span / scallops;
    const vg = c.createLinearGradient(0, -12, 0, 34);
    vg.addColorStop(0, '#3a0a28');
    vg.addColorStop(0.65, '#7c1c4c');
    vg.addColorStop(1, '#541236');
    c.fillStyle = vg;
    c.beginPath();
    c.moveTo(-28, -12);
    c.lineTo(w + 28, -12);
    c.lineTo(w + 28, 16);
    for (let i = scallops - 1; i >= 0; i--) {
      const xR = -28 + (i + 1) * step;
      const xL = -28 + i * step;
      c.quadraticCurveTo((xL + xR) * 0.5, 34, xL, 16);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = '#f6ce74';
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.stroke();

    // Rumbai emas menggantung di tiap pertemuan lengkung valance
    c.fillStyle = '#f6ce74';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    for (let i = 1; i < scallops; i++) {
      const tx = -28 + i * step;
      c.beginPath();
      c.moveTo(tx, 16);
      c.lineTo(tx - 4.5, 32);
      c.lineTo(tx + 4.5, 32);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  },

  // LAPISAN DINAMIS 60 FPS: Sorotan ganda rose-gold & perak, percikan pin silinder (-px*11) & not musik emas melayang!
  drawDynamicLife(c, cam, t, px, py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;

    // 1. Sorotan Panggung Utama Rose-Gold menerangi Lady Nocturne
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(248, 182, 232, 0.22)',
      'rgba(218, 146, 255, 0.02)',
      'rgba(242, 186, 255, 0.34)',
      animT,
      reduceMotion,
    );

    // 2. Sorotan Kedua Opera Perak-Bulan menyapu lembut melintasi panggung balerina!
    const sway = reduceMotion ? 0 : Math.sin(animT * 0.85) * 48;
    drawGodRay(
      c,
      cam.bossX + 115,
      -20,
      78,
      cam.bossX - 24 + sway,
      cam.bossFloorY + 26,
      215,
      'rgba(220, 232, 255, 0.16)',
      'rgba(190, 206, 255, 0.01)',
    );

    // 3. Percikan Kilau Pin Melodi pada Silinder Kotak Musik Raksasa (mengikuti paralaks -px * 11!)
    const drum = getNocturneDrumAnchor(cam);
    const dx = drum.x - px * 11;
    const dy = drum.y - py * 2;
    const cylX = dx + 26;
    const cylW = drum.w - 52;
    const combContactY = dy + 24 + Math.round((drum.h - 20) * 0.44);

    c.save();
    for (let i = 0; i < 6; i++) {
      const phase = (animT * 2.4 + i * 0.63) % 1;
      const toothIdx = Math.floor((animT * 3.8 + i * 3.7) % 20);
      const sx = cylX + 4 + (toothIdx / 19) * (cylW - 8);
      const sy = combContactY - 2 - (i % 2) * 8;
      const sparkAlpha = Math.sin(phase * Math.PI);
      if (sparkAlpha > 0.08) {
        c.globalAlpha = sparkAlpha * 0.92;
        drawRadialGlow(c, sx, sy, 1, 16, 'rgba(255, 240, 168, 0.85)', 'rgba(255, 192, 235, 0)');
        drawStar4(c, sx, sy, 4.5 + sparkAlpha * 3.5, '#fff9d8');
      }
    }

    // 4. Not Musik Emas (`♪` & `♫`) melayang naik lembut dari sisir baja & panggung Lady Nocturne!
    const noteCount = 7;
    for (let n = 0; n < noteCount; n++) {
      const cycle = (animT * (0.14 + (n % 3) * 0.03) + n * 0.15) % 1;
      const fromDrum = n < 4;
      const baseX = fromDrum
        ? cylX + ((n + 0.5) / 4) * cylW
        : cam.bossX - 70 + (n - 4) * 68;
      const baseY = fromDrum ? combContactY : cam.bossFloorY - 26;
      const nx = baseX + Math.sin(animT * 2.0 + n * 1.9) * 14;
      const ny = baseY - cycle * 110;
      const alpha = Math.sin(cycle * Math.PI) * 0.78;
      c.globalAlpha = alpha;
      c.fillStyle = n % 2 === 0 ? '#ffe082' : '#f2c2ff';
      c.font = `700 ${13 + (n % 3) * 3}px "DynaPuff", sans-serif`;
      c.fillText(n % 2 === 0 ? '♪' : '♫', nx, ny);
    }
    c.restore();
  },
};

// ============================================================================
// 3. FINAL BOSS: KONDUKTOR ASTRO-POM (`optimization_boss` - Bismuth)
//    "Observatorium Kristal Ametis & Stasiun Rasi Bintang"
// ============================================================================

function carvePerspectiveGothicStarArch(
  c: CanvasRenderingContext2D,
  wallPt: WallPointFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
): void {
  const uMid = (u0 + u1) * 0.5;
  const springV = vTop - (vTop - vBot) * 0.34;
  const traceGothic = (du = 0, dv = 0) => {
    const pBL = wallPt(u0 + du, vBot + dv);
    const pSL = wallPt(u0 + du, springV + dv);
    const pPeak = wallPt(uMid + du, vTop + dv);
    const pSR = wallPt(u1 + du, springV + dv);
    const pBR = wallPt(u1 + du, vBot + dv);
    const cL = wallPt(u0 + (u1 - u0) * 0.14 + du, vTop - (vTop - springV) * 0.34 + dv);
    const cR = wallPt(u1 - (u1 - u0) * 0.14 + du, vTop - (vTop - springV) * 0.34 + dv);

    c.beginPath();
    c.moveTo(pBL.x, pBL.y);
    c.lineTo(pSL.x, pSL.y);
    c.quadraticCurveTo(cL.x, cL.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR.x, cR.y, pSR.x, pSR.y);
    c.lineTo(pBR.x, pBR.y);
    c.closePath();
  };

  // 1. Potong kubah Gotik runcing tembus ke galaksi & gunung kristal Bismuth!
  c.save();
  c.globalCompositeOperation = 'destination-out';
  traceGothic();
  c.fillStyle = '#000000';
  c.fill();
  c.restore();

  // 2. Reveal batu obsidian-ametis 3D tebal + rusuk emas tracery kubah bintang Gotik!
  c.save();
  traceGothic();
  c.clip();

  // Ketebalan dinding sisi kiri (3D stone reveal)
  const duRev = (u1 - u0) * 0.085;
  const oBL = wallPt(u0, vBot);
  const oTL = wallPt(u0, vTop + 0.04);
  const iTL = wallPt(u0 + duRev, vTop + 0.04);
  const iBL = wallPt(u0 + duRev, vBot);
  drawPoly(
    c,
    [
      [oBL.x, oBL.y],
      [oTL.x, oTL.y],
      [iTL.x, iTL.y],
      [iBL.x, iBL.y],
    ],
    '#281446',
    ARENA_INK,
    1.8,
  );

  // Kisi-kisi rusuk emas Gotik vertikal + lengkung sub-trefoil
  const m1 = u0 + (u1 - u0) * 0.333;
  const m2 = u0 + (u1 - u0) * 0.667;
  c.strokeStyle = '#e8bd62';
  c.lineWidth = 2.6;
  for (const mu of [m1, m2]) {
    const p0 = wallPt(mu, vBot);
    const p1 = wallPt(mu, springV + (vTop - springV) * 0.56);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();
  }
  // Transom horizontal astronomi bertanda derajat
  const trL = wallPt(u0, springV);
  const trR = wallPt(u1, springV);
  c.beginPath();
  c.moveTo(trL.x, trL.y);
  c.lineTo(trR.x, trR.y);
  c.stroke();

  // Jendela Mawar Bintang Emas Gotik (Golden Rose-Window Star Tracery) di puncak runcing!
  const roseC = wallPt(uMid, springV + (vTop - springV) * 0.44);
  const roseEdgeX = wallPt(uMid + (u1 - u0) * 0.19, springV + (vTop - springV) * 0.44);
  const roseEdgeY = wallPt(uMid, springV + (vTop - springV) * 0.68);
  const rx = Math.max(12, Math.abs(roseEdgeX.x - roseC.x));
  const ry = Math.max(12, Math.abs(roseC.y - roseEdgeY.y));

  c.strokeStyle = '#f8d274';
  c.lineWidth = 2.6;
  c.beginPath();
  c.ellipse(roseC.x, roseC.y, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#c8943a';
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(roseC.x, roseC.y, rx * 0.52, ry * 0.52, 0, 0, Math.PI * 2);
  c.stroke();
  // 8 Jari-jari bintang tracery emas
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    c.beginPath();
    c.moveTo(roseC.x, roseC.y);
    c.lineTo(roseC.x + Math.cos(a) * rx, roseC.y + Math.sin(a) * ry);
    c.stroke();
  }
  drawStar4(c, roseC.x, roseC.y, Math.min(rx, ry) * 0.34, '#fff2bc');

  // Kilau kaca bintang lembut
  const g0 = wallPt(u0, vBot + (vTop - vBot) * 0.22);
  const g1 = wallPt(u0 + (u1 - u0) * 0.52, vTop);
  const g2 = wallPt(u0 + (u1 - u0) * 0.78, vTop);
  const g3 = wallPt(u0, vBot + (vTop - vBot) * 0.48);
  drawPoly(
    c,
    [
      [g0.x, g0.y],
      [g1.x, g1.y],
      [g2.x, g2.y],
      [g3.x, g3.y],
    ],
    'rgba(182, 224, 255, 0.08)',
    null,
  );
  c.restore();

  // 3. Bingkai Gotik obsidian-emas tebal + puncak finial bintang
  c.save();
  traceGothic();
  c.strokeStyle = '#2d164c';
  c.lineWidth = 11;
  c.lineJoin = 'round';
  c.stroke();
  traceGothic();
  c.strokeStyle = '#f2c868';
  c.lineWidth = 3.0;
  c.stroke();
  traceGothic();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.stroke();

  // Ambang batu obsidian berlapis emas
  const sL = wallPt(u0 - 0.012, vBot);
  const sR = wallPt(u1 + 0.012, vBot);
  const sLb = wallPt(u0 - 0.012, vBot - 0.032);
  const sRb = wallPt(u1 + 0.012, vBot - 0.032);
  drawPoly(
    c,
    [
      [sL.x, sL.y],
      [sR.x, sR.y],
      [sRb.x, sRb.y],
      [sLb.x, sLb.y],
    ],
    '#341b56',
    '#f0c668',
    2,
  );
  c.restore();
}

function drawEngravedZodiacRelief(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  glyphSeed: number,
): void {
  c.save();
  c.translate(cx, cy);
  // Medali ukiran batu obsidian-emas timbul
  c.fillStyle = '#180b2d';
  c.strokeStyle = '#e5b85c';
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = 'rgba(246, 208, 120, 0.52)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(0, 0, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
  c.stroke();

  // 8 Garis derajat zodiak
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + glyphSeed * 0.3;
    c.beginPath();
    c.moveTo(Math.cos(a) * rx * 0.72, Math.sin(a) * ry * 0.72);
    c.lineTo(Math.cos(a) * rx * 0.98, Math.sin(a) * ry * 0.98);
    c.stroke();
  }

  // Glif bintang / bulan sabit / kompas ukiran emas di tengah
  drawStar4(c, 0, 0, Math.min(rx, ry) * 0.45, '#f6cf72');
  c.strokeStyle = '#ffecad';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(0, 0, Math.min(rx, ry) * 0.34, 0.4 + glyphSeed, 2.5 + glyphSeed);
  c.stroke();
  c.restore();
}

function drawCrystalBoundCathedralPillar(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  botY: number,
  wFront: number,
  wSide: number,
  sideDir: 1 | -1,
): void {
  const h = Math.max(80, botY - topY);
  // 1. Inti pilar obsidian-ametis 3D berdiri bebas dengan bayangan jatuh
  drawFreestanding3DPillar(
    c,
    x,
    topY,
    botY,
    wFront,
    wSide,
    sideDir,
    '#4f287c',
    '#2a124a',
    '#16082c',
    '#f2c868',
    true,
  );

  c.save();
  // 2. Inti kristal ametis berfaset bercahaya tertanam di sepanjang batang pilar!
  const midY = topY + h * 0.52;
  drawRadialGlow(c, x, midY, 4, wFront * 2.2, 'rgba(186, 98, 255, 0.36)', 'rgba(120, 40, 210, 0)');

  // Kristal faset utama naik di dalam relung tengah pilar
  drawFacetedCrystalSpire(
    c,
    x,
    botY - 18,
    wFront * 0.78,
    h * 0.66,
    0,
    '#e49eff',
    '#9d48e6',
    '#4e1b86',
    'rgba(218, 128, 255, 0.34)',
  );

  // 3 Cincin Kerah Kuningan Emas Berpaku Keling mengikat erat pilar kristal!
  for (const frac of [0.24, 0.52, 0.78]) {
    const cy = topY + h * frac;
    const colW = wFront + 10;
    const cg = c.createLinearGradient(x - colW * 0.5, cy, x + colW * 0.5, cy);
    cg.addColorStop(0, '#8a5818');
    cg.addColorStop(0.35, '#ffe594');
    cg.addColorStop(0.7, '#d99e36');
    cg.addColorStop(1, '#6c4010');
    c.fillStyle = cg;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - colW * 0.5, cy - 6, colW, 12, 4);
    c.fill();
    c.stroke();

    // Permata cyan-emas di tengah kerah
    c.fillStyle = '#76f4ff';
    c.beginPath();
    c.arc(x, cy, 3.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Puncak kristal kecil mencuat dari alas plinth pilar
  drawFacetedCrystalSpire(
    c,
    x - wFront * 0.42,
    botY - 8,
    wFront * 0.46,
    40,
    -0.26,
    '#f2b6ff',
    '#a84ee8',
    '#521b8a',
    'rgba(220, 130, 255, 0.25)',
  );
  drawFacetedCrystalSpire(
    c,
    x + wFront * 0.42,
    botY - 8,
    wFront * 0.42,
    34,
    0.24,
    '#e8a6ff',
    '#9a42dc',
    '#4c1882',
    'rgba(220, 130, 255, 0.25)',
  );
  c.restore();
}

function drawBrassRefractorTelescope(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Kaki tripod kuningan-mahoni observatorium
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 6.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, -34);
  c.lineTo(-22, 0);
  c.moveTo(0, -34);
  c.lineTo(20, 0);
  c.moveTo(0, -34);
  c.lineTo(2, 3);
  c.stroke();

  c.strokeStyle = '#8b4c2e';
  c.lineWidth = 3.2;
  c.stroke();

  // Cincin azimut & dudukan ekuatorial kuningan
  c.fillStyle = '#f2c868';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, -35, 11, 4.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillRect(-3.5, -48, 7, 14);
  c.strokeRect(-3.5, -48, 7, 14);

  // Tabung Teleskop Refraktor Kuningan Bertingkat mengarah serong ke kubah Bima Sakti!
  c.save();
  c.translate(0, -50);
  c.rotate(-0.56);

  // Pemberat ekuatorial bawah
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 18);
  c.stroke();
  c.fillStyle = '#cfa042';
  c.beginPath();
  c.arc(0, 18, 5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Tabung utama kuningan bertingkat 3 ruas
  const tubeG = c.createLinearGradient(0, -10, 0, 10);
  tubeG.addColorStop(0, '#784c18');
  tubeG.addColorStop(0.32, '#fff0b2');
  tubeG.addColorStop(0.62, '#d89b38');
  tubeG.addColorStop(1, '#58320e');
  c.fillStyle = tubeG;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  // Ruas tengah utama
  c.fillRect(-26, -7.5, 58, 15);
  c.strokeRect(-26, -7.5, 58, 15);
  // Ruas lensa objektif depan melebar
  c.fillRect(32, -9.5, 18, 19);
  c.strokeRect(32, -9.5, 18, 19);
  // Ruas okuler belakang ramping
  c.fillRect(-40, -4.5, 14, 9);
  c.strokeRect(-40, -4.5, 14, 9);

  // Lensa objektif safir-cyan berkilau
  drawRadialGlow(c, 50, 0, 1, 14, 'rgba(110, 238, 255, 0.65)', 'rgba(80, 200, 255, 0)');
  c.fillStyle = '#78f2ff';
  c.beginPath();
  c.ellipse(50, 0, 3.6, 8.8, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Teropong bidik kecil (finderscope) di atas tabung utama
  c.fillStyle = '#eec46a';
  c.fillRect(-10, -14, 28, 4.2);
  c.strokeRect(-10, -14, 28, 4.2);
  c.restore();
  c.restore();
}

function drawGoldenCelestialGlobe(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Alas pedestal kayu-emas berundak
  c.fillStyle = '#3a1b4e';
  c.strokeStyle = '#f2c868';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-16, -8, 32, 8, 3);
  c.fill();
  c.stroke();
  c.fillStyle = '#e5b85c';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.fillRect(-4, -22, 8, 14);
  c.strokeRect(-4, -22, 8, 14);

  // Cincin meridian kuningan miring
  const cy = -44;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 5.4;
  c.beginPath();
  c.arc(0, cy, 24, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#f6ce74';
  c.lineWidth = 2.8;
  c.stroke();

  // Bola Langit Emas-Safir berukir garis lintang, bujur & bintang!
  drawRadialGlow(c, 0, cy, 3, 30, 'rgba(255, 220, 128, 0.42)', 'rgba(255, 200, 100, 0)');
  const gg = c.createRadialGradient(-7, cy - 7, 2, 0, cy, 20);
  gg.addColorStop(0, '#fff4be');
  gg.addColorStop(0.45, '#e8b44c');
  gg.addColorStop(0.85, '#7e4d18');
  gg.addColorStop(1, '#3e200a');
  c.fillStyle = gg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, cy, 19.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Busur lintang & bujur ukiran di permukaan bola langit
  c.strokeStyle = 'rgba(255, 246, 210, 0.62)';
  c.lineWidth = 1.1;
  c.beginPath();
  c.ellipse(0, cy, 19, 6.5, -0.25, 0, Math.PI * 2);
  c.ellipse(0, cy, 8, 19, -0.25, 0, Math.PI * 2);
  c.stroke();
  drawStar4(c, -5, cy - 5, 4, '#ffffff');
  drawStar4(c, 7, cy + 4, 3.2, '#7cf4ff');
  c.restore();
}

function drawStarLanternChandelier(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  chainLen: number,
  scale: number,
): void {
  drawHangingLantern(c, x, y, chainLen, scale, '#e8bc5c', 'rgba(255, 218, 124, 0.58)', 0);
  // Sirip bintang 8-ujung kuningan-ametis mengelilingi lentera!
  const ly = y + chainLen + 16 * scale;
  c.save();
  c.translate(x, ly);
  c.scale(scale, scale);
  c.strokeStyle = '#ffd978';
  c.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
    c.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
    c.stroke();
  }
  // Tetesan kristal ametis menggantung di bawah lentera bintang
  drawPoly(
    c,
    [
      [0, 17],
      [-4, 24],
      [0, 32],
      [4, 24],
    ],
    '#e49eff',
    ARENA_INK,
    1.3,
  );
  c.restore();
}

function drawAmethystFloorCluster(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  // Bayangan kontak lantai + pendar kristal ungu-magenta
  c.fillStyle = 'rgba(8, 3, 20, 0.56)';
  c.beginPath();
  c.ellipse(x, y + 6 * scale, 58 * scale, 15 * scale, 0, 0, Math.PI * 2);
  c.fill();
  drawRadialGlow(c, x, y - 26 * scale, 6, 86 * scale, 'rgba(196, 98, 255, 0.44)', 'rgba(140, 46, 220, 0)');

  drawFacetedCrystalSpire(c, x - 28 * scale, y + 3 * scale, 26 * scale, 78 * scale, -0.36, '#f2b8ff', '#a246e8', '#4c1682', 'rgba(218, 120, 255, 0.34)');
  drawFacetedCrystalSpire(c, x + 26 * scale, y + 3 * scale, 28 * scale, 84 * scale, 0.32, '#e2a2ff', '#923ad8', '#441276', 'rgba(218, 120, 255, 0.34)');
  drawFacetedCrystalSpire(c, x - 6 * scale, y + 5 * scale, 34 * scale, 118 * scale, -0.09, '#ffd2ff', '#b858f5', '#581a96', 'rgba(232, 148, 255, 0.40)');
  drawFacetedCrystalSpire(c, x + 12 * scale, y + 6 * scale, 22 * scale, 62 * scale, 0.18, '#f0b6ff', '#a448ea', '#4c1682', 'rgba(218, 120, 255, 0.32)');
  c.restore();
}

function drawStarExpressGoldenRails(c: CanvasRenderingContext2D, cam: ArenaCamera): void {
  // Rel Kereta Emas Star-Express menyapu diagonal 3D sejati dari Dedot (-180,0,120) ke Podium Astro-Pom (+505,0,650)!
  const x0 = -245;
  const z0 = 68;
  const x1 = 468;
  const z1 = 622;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  // Vektor tegak lurus mendatar di bidang lantai untuk lebar sepur rel
  const nx = -dz / len;
  const nz = dx / len;
  const halfGauge = 34;

  c.save();
  // Pendar jalur rel keemasan di atas batu obsidian
  const pStart = cam.proj(x0, 1, z0);
  const pEnd = cam.proj(x1, 1, z1);
  const trackGlow = c.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
  trackGlow.addColorStop(0, 'rgba(255, 212, 108, 0.16)');
  trackGlow.addColorStop(0.5, 'rgba(255, 224, 134, 0.24)');
  trackGlow.addColorStop(1, 'rgba(182, 124, 255, 0.30)');
  drawQuad3D(
    c,
    cam,
    [
      [x0 + nx * (halfGauge + 18), 0.5, z0 + nz * (halfGauge + 18)],
      [x0 - nx * (halfGauge + 18), 0.5, z0 - nz * (halfGauge + 18)],
      [x1 - nx * (halfGauge + 18), 0.5, z1 - nz * (halfGauge + 18)],
      [x1 + nx * (halfGauge + 18), 0.5, z1 + nz * (halfGauge + 18)],
    ],
    trackGlow,
    null,
  );

  // 15 Bantalan rel (crossties) obsidian-berpaku emas sepanjang lintasan
  const ties = 15;
  for (let i = 0; i <= ties; i++) {
    const f = i / ties;
    const cx = x0 + dx * f;
    const cz = z0 + dz * f;
    const tx = (dx / len) * 6.5;
    const tz = (dz / len) * 6.5;
    const wTie = halfGauge + 15;
    drawQuad3D(
      c,
      cam,
      [
        [cx + nx * wTie - tx, 1, cz + nz * wTie - tz],
        [cx - nx * wTie - tx, 1, cz - nz * wTie - tz],
        [cx - nx * wTie + tx, 1, cz - nz * wTie + tz],
        [cx + nx * wTie + tx, 1, cz + nz * wTie + tz],
      ],
      '#281444',
      '#d8a648',
      1.3,
    );
  }

  // Dua Batang Rel Baja Emas Berkilau (kiri & kanan sepur)
  for (const side of [-1, 1]) {
    const railPts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s <= 18; s++) {
      const f = s / 18;
      const rx = x0 + dx * f + nx * halfGauge * side;
      const rz = z0 + dz * f + nz * halfGauge * side;
      railPts.push(cam.proj(rx, 3.5, rz));
    }
    // Outline tinta bawah rel
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 7.2;
    c.lineCap = 'round';
    c.beginPath();
    railPts.forEach((p, idx) => (idx === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    c.stroke();
    // Batang emas utama
    c.strokeStyle = '#eab84e';
    c.lineWidth = 4.2;
    c.stroke();
    // Kilau puncak rel putih-emas tajam
    c.strokeStyle = '#fff5c8';
    c.lineWidth = 1.6;
    c.stroke();
  }
  c.restore();
}

function drawArmillaryRing3D(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltRad: number,
  spinAngle: number,
  ringColor: string,
  beadColor: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.rotate(tiltRad);

  // Lingkaran luar & dalam pita armillary kuningan-emas
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 7.5;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = ringColor;
  c.lineWidth = 4.4;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = 'rgba(255, 250, 222, 0.72)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(0, 0, rx - 1.5, ry - 1.5, 0, 0, Math.PI * 2);
  c.stroke();

  // Garis takik derajat berputar + 4 permata bintang mengorbit di lingkaran armillary!
  for (let i = 0; i < 16; i++) {
    const a = spinAngle + (i / 16) * Math.PI * 2;
    const x0 = Math.cos(a) * (rx - 4);
    const y0 = Math.sin(a) * (ry - 3);
    const x1 = Math.cos(a) * (rx + 4);
    const y1 = Math.sin(a) * (ry + 3);
    c.strokeStyle = '#fff0b2';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();

    if (i % 4 === 0) {
      const bx = Math.cos(a) * rx;
      const by = Math.sin(a) * ry;
      drawRadialGlow(c, bx, by, 1, 14, beadColor, 'rgba(0, 0, 0, 0)');
      drawStar4(c, bx, by, 5.5, '#fff8d4');
    }
  }
  c.restore();
}

const optimization_boss: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): KUBAH GALAKSI KOSMIK BIMA SAKTI - Nebula ametis/magenta/cyan/emas, bintang padat & debu kosmik!
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyBot = cam.floorHorizonY + 95;

    // 1. Langit kosmik obsidian-indigo terdalam
    const voidG = c.createLinearGradient(0, -24, 0, skyBot);
    voidG.addColorStop(0, '#050212');
    voidG.addColorStop(0.32, '#12082e');
    voidG.addColorStop(0.68, '#230e4d');
    voidG.addColorStop(1, '#140830');
    c.fillStyle = voidG;
    c.fillRect(-64, -24, w + 128, skyBot + 24);

    // 2. PITA NEBULA BIMA SAKTI BERPUSAR MULTI-WARNA (Ametis Kerajaan, Magenta-Mawar, Cyan Astral & Emas Debu Bintang!)
    c.save();
    // Pita diagonal utama Bima Sakti melengkung melintasi seluruh kubah langit
    const mwPuffs: Array<[number, number, number, string]> = [
      [w * 0.06, cam.horizonY + 24, 175, 'rgba(138, 62, 232, 0.42)'],
      [w * 0.16, cam.horizonY - 12, 195, 'rgba(226, 72, 162, 0.36)'],
      [w * 0.24, cam.horizonY - 38, 168, 'rgba(54, 212, 246, 0.32)'],
      [w * 0.32, cam.horizonY - 22, 210, 'rgba(148, 68, 240, 0.44)'],
      [w * 0.42, cam.horizonY - 56, 185, 'rgba(255, 202, 102, 0.28)'],
      [w * 0.48, cam.horizonY - 14, 190, 'rgba(232, 78, 168, 0.36)'],
      [w * 0.56, cam.horizonY - 64, 170, 'rgba(62, 224, 255, 0.34)'],
      [w * 0.68, cam.horizonY - 36, 185, 'rgba(142, 64, 236, 0.40)'],
      [w * 0.80, cam.horizonY - 54, 200, 'rgba(255, 198, 96, 0.30)'],
      [w * 0.86, cam.horizonY - 12, 175, 'rgba(224, 72, 168, 0.34)'],
      [w * 0.96, cam.horizonY - 46, 165, 'rgba(64, 218, 250, 0.30)'],
    ];
    for (const [nx, ny, nr, col] of mwPuffs) {
      drawRadialGlow(c, nx, ny, 8, nr, col, 'rgba(10, 4, 28, 0)');
    }

    // Pita pusaran inti Bima Sakti bercahaya lembut
    c.strokeStyle = 'rgba(255, 226, 164, 0.14)';
    c.lineWidth = 42;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-40, cam.horizonY + 56);
    c.bezierCurveTo(w * 0.26, cam.horizonY - 68, w * 0.56, cam.horizonY - 18, w + 48, cam.horizonY - 96);
    c.stroke();

    c.strokeStyle = 'rgba(116, 240, 255, 0.12)';
    c.lineWidth = 22;
    c.beginPath();
    c.moveTo(-30, cam.horizonY + 34);
    c.bezierCurveTo(w * 0.28, cam.horizonY - 82, w * 0.58, cam.horizonY - 2, w + 40, cam.horizonY - 72);
    c.stroke();

    // 3. Planet Kosmik Bercincin Emas di Kubah Kiri Atas
    const plX = w * 0.145;
    const plY = cam.horizonY - 54;
    drawRadialGlow(c, plX, plY, 4, 52, 'rgba(130, 224, 255, 0.32)', 'rgba(0, 0, 0, 0)');
    const plG = c.createRadialGradient(plX - 7, plY - 7, 2, plX, plY, 18);
    plG.addColorStop(0, '#c2f4ff');
    plG.addColorStop(0.55, '#5b58c8');
    plG.addColorStop(1, '#1e1248');
    c.fillStyle = plG;
    c.beginPath();
    c.arc(plX, plY, 16, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffda7c';
    c.lineWidth = 2.2;
    c.beginPath();
    c.ellipse(plX, plY, 32, 7.5, -0.32, -0.25, Math.PI + 0.25);
    c.stroke();

    // 4. Medan Bintang Padat Multi-Ukuran (145 bintang + bintang permata 4-ujung!)
    for (let i = 0; i < 145; i++) {
      const sx = (((i * 157.31 + (i % 7) * 29.7) % 100) / 100) * (w + 110) - 55;
      const sy = (((i * 71.93 + (i % 11) * 19.3) % 100) / 100) * (skyBot + 10) - 20;
      const kind = i % 13;
      if (kind === 0) {
        drawRadialGlow(c, sx, sy, 1, 18, 'rgba(255, 232, 152, 0.58)', 'rgba(255, 210, 120, 0)');
        drawStar4(c, sx, sy, 6.2, '#fff5cc');
      } else if (kind === 4) {
        drawRadialGlow(c, sx, sy, 1, 14, 'rgba(104, 240, 255, 0.52)', 'rgba(90, 210, 255, 0)');
        drawStar4(c, sx, sy, 4.8, '#d4fbff');
      } else if (kind === 8) {
        drawRadialGlow(c, sx, sy, 1, 12, 'rgba(255, 138, 224, 0.48)', 'rgba(255, 120, 210, 0)');
        drawStar4(c, sx, sy, 4.2, '#ffd8f4');
      } else {
        c.fillStyle =
          i % 3 === 0
            ? 'rgba(255, 242, 206, 0.85)'
            : i % 3 === 1
              ? 'rgba(182, 244, 255, 0.78)'
              : 'rgba(232, 204, 255, 0.72)';
        c.beginPath();
        c.arc(sx, sy, 0.85 + (i % 4) * 0.45, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  },

  // LAPISAN 2 (0.72x): Pegunungan Kristal Ametis Bismuth bergerigi, Monolit Melayang bercincin emas & VIADUK KOSMIK!
  paintNearVista(c, cam) {
    const w = cam.width;
    const baseY = cam.floorHorizonY + 95;
    const midY = cam.horizonY + 62;

    // 1. Lapisan Pegunungan Kristal Jauh (siluet puncak kristal ungu kabut kosmik)
    c.save();
    const farSpires: Array<[number, number, number, number]> = [
      [w * 0.04, baseY, 74, 175],
      [w * 0.12, baseY, 68, 212],
      [w * 0.21, baseY, 82, 188],
      [w * 0.30, baseY, 70, 224],
      [w * 0.39, baseY, 78, 192],
      [w * 0.49, baseY, 86, 218],
      [w * 0.59, baseY, 74, 182],
      [w * 0.70, baseY, 82, 208],
      [w * 0.84, baseY, 92, 220],
      [w * 0.96, baseY, 76, 185],
    ];
    for (let i = 0; i < farSpires.length; i++) {
      const [sx, sy, sw, sh] = farSpires[i];
      drawFacetedCrystalSpire(
        c,
        sx,
        sy,
        sw,
        sh,
        (i % 2 === 0 ? -0.14 : 0.12),
        '#6a3da8',
        '#44227a',
        '#24104b',
        'rgba(156, 94, 246, 0.20)',
      );
    }

    // 2. JEMBATAN VIADUK BATU KOSMIK 7-LENGKUNGAN melintasi jurang bintang (tampak indah di jendela kanan!)
    const vY = midY + 12;
    const vStart = w * 0.28;
    const vEnd = w * 0.62;
    const vSpan = vEnd - vStart;
    const arches = 7;
    const archW = vSpan / arches;

    // Badan jembatan batu kosmik
    c.fillStyle = '#251448';
    c.strokeStyle = '#e8bd62';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(vStart, vY);
    c.lineTo(vEnd, vY);
    c.lineTo(vEnd, vY + 62);
    for (let a = arches - 1; a >= 0; a--) {
      const axR = vStart + (a + 1) * archW;
      const axL = vStart + a * archW;
      c.lineTo(axR - 4, vY + 62);
      c.lineTo(axR - 4, vY + 26);
      c.arc((axL + axR) * 0.5, vY + 26, archW * 0.42, 0, Math.PI, true);
      c.lineTo(axL + 4, vY + 62);
    }
    c.lineTo(vStart, vY + 62);
    c.closePath();
    c.fill();
    c.stroke();

    // Rel emas & lampu-lampu stasiun kosmik kecil menyala sepanjang parapet viaduk!
    c.strokeStyle = '#ffda7c';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(vStart, vY + 1);
    c.lineTo(vEnd, vY + 1);
    c.stroke();
    for (let l = 0; l <= arches; l++) {
      const lx = vStart + l * archW;
      drawRadialGlow(c, lx, vY - 4, 1, 11, 'rgba(255, 232, 138, 0.72)', 'rgba(255, 200, 90, 0)');
      c.fillStyle = '#fff5c4';
      c.beginPath();
      c.arc(lx, vY - 4, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    // 3. Lapisan Pegunungan Kristal Ametis Bercahaya Menengah & Depan!
    const nearSpires: Array<[number, number, number, number, number]> = [
      [w * 0.08, baseY + 12, 58, 152, -0.22],
      [w * 0.16, baseY + 16, 48, 128, 0.16],
      [w * 0.25, baseY + 12, 62, 162, -0.10],
      [w * 0.36, baseY + 18, 46, 114, 0.20],
      [w * 0.48, baseY + 16, 54, 136, -0.15],
      [w * 0.56, baseY + 12, 66, 164, 0.14],
      [w * 0.78, baseY + 14, 62, 148, -0.12],
    ];
    for (const [sx, sy, sw, sh, tilt] of nearSpires) {
      drawFacetedCrystalSpire(
        c,
        sx,
        sy,
        sw,
        sh,
        tilt,
        '#df92ff',
        '#9038dc',
        '#3d1274',
        'rgba(212, 110, 255, 0.34)',
      );
    }

    // 4. 4 MONOLIT KRISTAL AMETIS MELAYANG DIKELILINGI CINCIN ORBIT EMAS (di atas pegunungan!)
    const monoliths: Array<[number, number, number]> = [
      [w * 0.18, cam.horizonY - 12, 1.0],
      [w * 0.445, cam.horizonY - 26, 1.12],
      [w * 0.53, cam.horizonY + 10, 0.72],
      [w * 0.80, cam.horizonY - 28, 0.92],
    ];
    for (const [mx, my, ms] of monoliths) {
      c.save();
      c.translate(mx, my);
      c.scale(ms, ms);
      drawRadialGlow(c, 0, 0, 4, 48, 'rgba(196, 108, 255, 0.44)', 'rgba(120, 40, 220, 0)');

      // Separuh belakang cincin orbit emas
      c.strokeStyle = '#d49a38';
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, 2, 34, 9.5, -0.24, Math.PI, Math.PI * 2);
      c.stroke();

      // Monolit kristal ganda runcing atas-bawah melayang
      drawPoly(
        c,
        [
          [0, -34],
          [-13, -4],
          [0, 32],
          [0, -34],
        ],
        '#ea9eff',
        ARENA_INK,
        1.8,
      );
      drawPoly(
        c,
        [
          [0, -34],
          [13, -4],
          [0, 32],
        ],
        '#6a22b4',
        ARENA_INK,
        1.8,
      );
      // Kilau rusuk tengah
      c.strokeStyle = '#ffffffcc';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -30);
      c.lineTo(0, 26);
      c.stroke();

      // Separuh depan cincin orbit emas + bulan kecil bercahaya
      c.strokeStyle = '#ffe082';
      c.lineWidth = 2.6;
      c.beginPath();
      c.ellipse(0, 2, 34, 9.5, -0.24, 0, Math.PI);
      c.stroke();
      c.fillStyle = '#8ef6ff';
      c.beginPath();
      c.arc(28, -5, 3.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  },

  // LAPISAN 3 (0.42x): Dinding katedral obsidian-ametis monumental, kubah bintang Gotik berusuk emas & relief zodiak!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(
      cam,
      280,
      760,
    );

    // 1. Dinding Kiri-Belakang: Batu katedral obsidian-ametis monumental + wainscot emas-obsidian
    c.save();
    traceClosedPoly(c, leftPts);
    const lwG = c.createLinearGradient(0, 0, cornerTop.x, cam.floorHorizonY);
    lwG.addColorStop(0, '#22113e');
    lwG.addColorStop(0.55, '#180c2f');
    lwG.addColorStop(1, '#100722');
    c.fillStyle = lwG;
    c.fill();
    c.clip();

    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      11,
      10,
      'rgba(226, 178, 92, 0.16)',
      'rgba(148, 86, 224, 0.16)',
      'rgba(8, 3, 18, 0.34)',
    );
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.125, 11, '#261242', '#170a2b', '#ecc268');

    // Cornice mahkota katedral emas atas
    const lc0 = leftWallPoint(0, 0.54);
    const lc1 = leftWallPoint(1, 0.54);
    const lct1 = leftWallPoint(1, 0.59);
    const lct0 = leftWallPoint(0, 0.59);
    drawPoly(
      c,
      [
        [lc0.x, lc0.y],
        [lc1.x, lc1.y],
        [lct1.x, lct1.y],
        [lct0.x, lct0.y],
      ],
      '#1a0b32',
      ARENA_INK,
      2.2,
    );
    c.strokeStyle = '#f2c868';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(lc0.x, lc0.y + 3);
    c.lineTo(lc1.x, lc1.y + 3);
    c.stroke();
    c.restore();

    // 2. Dinding Kanan (Dinding Takhta Katedral Star-Express Konduktor Astro-Pom!)
    c.save();
    traceClosedPoly(c, rightPts);
    const rwG = c.createLinearGradient(cornerTop.x, 0, cam.width, cam.floorHorizonY);
    rwG.addColorStop(0, '#110724');
    rwG.addColorStop(0.55, '#1f0f3c');
    rwG.addColorStop(1, '#140928');
    c.fillStyle = rwG;
    c.fill();
    c.clip();

    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      11,
      9,
      'rgba(226, 178, 92, 0.16)',
      'rgba(154, 92, 232, 0.18)',
      'rgba(8, 3, 18, 0.36)',
    );
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.125, 9, '#261242', '#170a2b', '#ecc268');

    // Cornice dinding kanan
    const rc0 = rightWallPoint(0, 0.54);
    const rc1 = rightWallPoint(1, 0.54);
    const rct1 = rightWallPoint(1, 0.59);
    const rct0 = rightWallPoint(0, 0.59);
    drawPoly(
      c,
      [
        [rc0.x, rc0.y],
        [rc1.x, rc1.y],
        [rct1.x, rct1.y],
        [rct0.x, rct0.y],
      ],
      '#1a0b32',
      ARENA_INK,
      2.2,
    );
    c.strokeStyle = '#f2c868';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(rc0.x, rc0.y + 3);
    c.lineTo(rc1.x, rc1.y + 3);
    c.stroke();

    // Relung Takhta Katedral Runcing Gotik Konduktor Astro-Pom!
    const apseG = c.createLinearGradient(cam.bossX, 24, cam.bossX, cam.bossFloorY);
    apseG.addColorStop(0, '#0a041c');
    apseG.addColorStop(0.45, '#25104c');
    apseG.addColorStop(1, '#120728');
    drawBossThroneArchFrame(
      c,
      rightWallPoint,
      0.13,
      0.47,
      0.00,
      0.54,
      apseG,
      '#34175e',
      '#f8d070',
      'rgba(202, 128, 255, 0.44)',
      true,
    );

    // Puncak Bintang 12-Sinar & Jam Astronomi Emas pada mahkota Relung Takhta Astro-Pom!
    const apex = rightWallPoint(0.30, 0.535);
    drawRadialGlow(c, apex.x, apex.y, 2, 46, 'rgba(255, 224, 128, 0.55)', 'rgba(255, 200, 90, 0)');
    c.strokeStyle = '#ffd872';
    c.lineWidth = 2.2;
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const rLen = r % 2 === 0 ? 24 : 15;
      c.beginPath();
      c.moveTo(apex.x, apex.y);
      c.lineTo(apex.x + Math.cos(a) * rLen, apex.y + Math.sin(a) * rLen);
      c.stroke();
    }
    c.fillStyle = '#251048';
    c.strokeStyle = '#ffd872';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(apex.x, apex.y, 11, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    drawStar4(c, apex.x, apex.y, 7.5, '#fff6cc');
    c.restore();

    // 3. Potong DUA KUBAH BINTANG GOTIK BERUSUK EMAS BESAR di dinding kiri (membuka kubah Bima Sakti & viaduk!)
    carvePerspectiveGothicStarArch(c, leftWallPoint, 0.25, 0.51, 0.08, 0.535);
    carvePerspectiveGothicStarArch(c, leftWallPoint, 0.56, 0.83, 0.08, 0.535);

    // Jendela puncak bintang kecil di dalam relung kanan agar kilau galaksi terlihat tepat di belakang hologram Astro-Pom!
    carvePerspectiveGothicStarArch(c, rightWallPoint, 0.20, 0.40, 0.26, 0.50);

    // 4. Relief Medali Zodiak Emas Terukir di pilar dinding batu kiri & kanan!
    const z1 = leftWallPoint(0.535, 0.34);
    const z2 = leftWallPoint(0.915, 0.34);
    const z3 = rightWallPoint(0.068, 0.34);
    const z4 = rightWallPoint(0.535, 0.34);
    drawEngravedZodiacRelief(c, z1.x, z1.y, 18, 22, 1);
    drawEngravedZodiacRelief(c, z2.x, z2.y, 20, 24, 2);
    drawEngravedZodiacRelief(c, z3.x, z3.y, 19, 23, 3);
    drawEngravedZodiacRelief(c, z4.x, z4.y, 20, 24, 4);

    // 5. Lipatan sudut katedral obsidian-emas
    drawWallCornerCrease(c, cornerTop, cornerBot, '#2a134c', '#f4cc6c');
  },

  // LAPISAN 4 (0.20x): Pilar kristal ametis berkerah emas, panji merah-emas Star-Express, BALKON TELESKOP & GLOBE LANGIT!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 280, 760);

    c.save();
    // 1. PILAR KRISTAL AMETIS BERFASET MENJULANG DIIKAT KERAH EMAS (berdiri bebas di depan dinding!)
    const pillars: Array<{ pt: { x: number; y: number }; topY: number; wF: number; wS: number; dir: 1 | -1 }> = [
      { pt: leftWallPoint(0.23, 0.0), topY: leftWallPoint(0.23, 0.58).y, wF: 30, wS: 14, dir: 1 },
      { pt: leftWallPoint(0.535, 0.0), topY: leftWallPoint(0.535, 0.58).y, wF: 28, wS: 13, dir: 1 },
      { pt: leftWallPoint(0.85, 0.0), topY: leftWallPoint(0.85, 0.58).y, wF: 26, wS: 12, dir: 1 },
      { pt: leftWallPoint(1.0, 0.0), topY: leftWallPoint(1.0, 0.58).y, wF: 27, wS: 13, dir: -1 },
      { pt: rightWallPoint(0.115, 0.0), topY: rightWallPoint(0.115, 0.58).y, wF: 27, wS: 13, dir: -1 },
      { pt: rightWallPoint(0.485, 0.0), topY: rightWallPoint(0.485, 0.58).y, wF: 29, wS: 14, dir: -1 },
    ];
    for (const p of pillars) {
      drawCrystalBoundCathedralPillar(c, p.pt.x, p.topY, p.pt.y + 22, p.wF, p.wS, p.dir);
    }

    // 2. BALKON GALERI OBSERVATORIUM KUNINGAN 3D MIRING menopang TELESKOP REFRAKTOR & GLOBE LANGIT EMAS!
    const balL = leftWallPoint(0.60, 0.175);
    const balR = leftWallPoint(0.975, 0.175);
    const balLb = leftWallPoint(0.60, 0.13);
    const balRb = leftWallPoint(0.975, 0.13);

    // Bayangan jatuh balkon ke tembok bawah
    drawPoly(
      c,
      [
        [balLb.x, balLb.y],
        [balRb.x, balRb.y],
        [balRb.x, balRb.y + 22],
        [balLb.x, balLb.y + 22],
      ],
      'rgba(6, 2, 16, 0.45)',
      null,
    );

    // Lantai balkon kuningan-obsidian 3D + korbel lengkung besi
    drawPoly(
      c,
      [
        [balL.x - 6, balL.y],
        [balR.x + 6, balR.y],
        [balRb.x + 4, balRb.y],
        [balLb.x - 4, balLb.y],
      ],
      '#422266',
      '#f2c868',
      2.2,
    );

    // Teleskop Refraktor Kuningan (sisi kiri balkon, membidik ke kubah Bima Sakti!)
    const telePt = leftWallPoint(0.71, 0.175);
    drawBrassRefractorTelescope(c, telePt.x, telePt.y + 4, 0.94);

    // Globe Langit Emas Berputar (sisi kanan balkon, berkilau dekat sudut!)
    const globePt = leftWallPoint(0.91, 0.175);
    drawGoldenCelestialGlobe(c, globePt.x, globePt.y + 4, 0.92);

    // Pagar langkan balkon kuningan di depan peralatan observatorium
    const railTopL = leftWallPoint(0.60, 0.228);
    const railTopR = leftWallPoint(0.975, 0.228);
    c.strokeStyle = '#f4cc70';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(railTopL.x - 4, railTopL.y);
    c.lineTo(railTopR.x + 4, railTopR.y);
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.4;
    c.stroke();
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      const p0 = leftWallPoint(0.60 + 0.375 * f, 0.175);
      const p1 = leftWallPoint(0.60 + 0.375 * f, 0.228);
      c.strokeStyle = '#e6b85c';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();
    }

    // 3. PANJI KONDUKTOR STAR-EXPRESS MERAH-KARMIN & EMAS KERAJAAN mengapit takhta & galeri!
    const ban1 = leftWallPoint(0.915, 0.475);
    const ban2 = rightWallPoint(0.062, 0.475);
    const ban3 = rightWallPoint(0.54, 0.475);
    drawBannerFlag(c, ban1.x, ban1.y, 32, 82, '#b61938', '#5e0a22', '#ffd872', 'star');
    drawBannerFlag(c, ban2.x, ban2.y, 34, 88, '#be1c3a', '#640c24', '#ffd872', 'crown');
    drawBannerFlag(c, ban3.x, ban3.y, 36, 92, '#be1c3a', '#640c24', '#ffd872', 'star');

    // 4. LENTERA GANTUNG BINTANG CHANDELIER di dalam kedua kubah Gotik!
    const ch1 = leftWallPoint(0.38, 0.525);
    const ch2 = leftWallPoint(0.695, 0.525);
    drawStarLanternChandelier(c, ch1.x, ch1.y, 32, 0.86);
    drawStarLanternChandelier(c, ch2.x, ch2.y, 28, 0.82);
    c.restore();
  },

  // LAPISAN 5 (0.00x TERKUNCI MATI!): Batu obsidian cermin, Astrolab Zodiak 12-Sektor + KURVA OPTIMASI 2-LEMBAH (Modul X), REL EMAS & PODIUM ASTRO-POM!
  paintLockedFloor(c, cam) {
    // 1. Ubin batu katedral obsidian mengilap cermin & nat kuningan-emas
    drawAngledPerspectiveFloor(
      c,
      cam,
      280,
      '#1e0f38',
      '#130827',
      '#090416',
      'rgba(242, 196, 102, 0.28)',
      '#22103c',
      '#f4cc6c',
      16,
      10,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 280, 760);
    const pLeft = leftWallPoint(0, 0);
    const pCorner = leftWallPoint(1, 0);
    const pRight = rightWallPoint(1, 0);

    // 2. Pantulan nebula ametis-cyan lembut di permukaan obsidian mengilap
    c.save();
    c.beginPath();
    c.moveTo(-10, pLeft.y);
    c.lineTo(pLeft.x, pLeft.y);
    c.lineTo(pCorner.x, pCorner.y);
    c.lineTo(pRight.x, pRight.y);
    c.lineTo(cam.width + 10, pRight.y);
    c.lineTo(cam.width + 10, cam.height + 10);
    c.lineTo(-10, cam.height + 10);
    c.closePath();
    c.clip();

    for (const [uA, uB, col] of [
      [0.26, 0.50, 'rgba(176, 108, 255, 0.16)'],
      [0.57, 0.82, 'rgba(92, 224, 255, 0.14)'],
    ] as Array<[number, number, string]>) {
      const pA = leftWallPoint(uA, 0);
      const pB = leftWallPoint(uB, 0);
      const rg = c.createLinearGradient(pA.x, pA.y, pB.x + 155, pB.y + 205);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(12, 6, 28, 0)');
      drawPoly(
        c,
        [
          [pA.x, pA.y + 2],
          [pB.x, pB.y + 2],
          [pB.x + 175, pB.y + 205],
          [pA.x + 135, pA.y + 225],
        ],
        rg,
        null,
      );
    }
    c.restore();

    // 3. MEDALI ASTROLAB ZODIAK 12-SEKTOR EMAS MONUMENTAL BERCAHAYA + KURVA OPTIMASI 2-LEMBAH (MODUL X)!
    const aWx = 82;
    const aWz = 374;
    const aRx = 266;
    const aRz = 186;
    const aCenter = cam.proj(aWx, 1, aWz);
    const ringOuter = projectFloorRing(cam, aWx, 1, aWz, aRx, aRz, 56);
    const ringMid = projectFloorRing(cam, aWx, 1, aWz, aRx * 0.82, aRz * 0.82, 56);
    const ringInner = projectFloorRing(cam, aWx, 1, aWz, aRx * 0.62, aRz * 0.62, 48);

    c.save();
    // Pendar arcane emas-ametis di bawah astrolab
    drawRadialGlow(c, aCenter.x, aCenter.y, 18, 235, 'rgba(176, 104, 255, 0.28)', 'rgba(14, 6, 34, 0)');

    traceClosedPoly(c, ringOuter);
    c.fillStyle = 'rgba(22, 10, 44, 0.72)';
    c.fill();
    c.strokeStyle = '#f8d072';
    c.lineWidth = 4.4;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.stroke();

    traceClosedPoly(c, ringMid);
    c.strokeStyle = '#e5b24c';
    c.lineWidth = 2.4;
    c.stroke();

    traceClosedPoly(c, ringInner);
    c.strokeStyle = 'rgba(116, 240, 255, 0.52)';
    c.lineWidth = 1.8;
    c.stroke();

    // 12 Sektor Zodiak radial + 36 tanda derajat presisi + simbol bintang tiap sektor!
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const isSector = i % 3 === 0;
      const rIn = isSector ? 0.62 : 0.84;
      const p0 = cam.proj(aWx + Math.cos(a) * aRx * rIn, 1, aWz + Math.sin(a) * aRz * rIn);
      const p1 = cam.proj(aWx + Math.cos(a) * aRx * 0.99, 1, aWz + Math.sin(a) * aRz * 0.99);
      c.strokeStyle = isSector ? '#ffd978' : 'rgba(242, 198, 108, 0.50)';
      c.lineWidth = isSector ? 2.2 : 1.1;
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();

      if (isSector) {
        const midA = a + Math.PI / 12;
        const gp = cam.proj(aWx + Math.cos(midA) * aRx * 0.905, 1, aWz + Math.sin(midA) * aRz * 0.905);
        drawStar4(c, gp.x, gp.y, 4.2, '#ffe89c');
      }
    }

    // KURVA OPTIMASI DUA-LEMBAH (DOUBLE-VALLEY QUARTIC CURVE - MODUL X!) terukir bercahaya di inti astrolab!
    // Sumbu koordinat tipis di dalam lingkaran dalam
    const axL = cam.proj(aWx - aRx * 0.56, 1.5, aWz);
    const axR = cam.proj(aWx + aRx * 0.56, 1.5, aWz);
    const axB = cam.proj(aWx, 1.5, aWz - aRz * 0.48);
    const axT = cam.proj(aWx, 1.5, aWz + aRz * 0.48);
    c.strokeStyle = 'rgba(255, 224, 146, 0.34)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(axL.x, axL.y);
    c.lineTo(axR.x, axR.y);
    c.moveTo(axB.x, axB.y);
    c.lineTo(axT.x, axT.y);
    c.stroke();

    // f(u) = 0.48*u^4 - 1.18*u^2 - 0.24*u (lembah lokal di kiri u ~ -1.04, LEMBAH GLOBAL di kanan u ~ +1.16!)
    const curvePts: Array<{ x: number; y: number }> = [];
    const samples = 42;
    for (let i = 0; i <= samples; i++) {
      const u = -1.62 + (i / samples) * 3.24;
      const val = 0.46 * Math.pow(u, 4) - 1.16 * u * u - 0.26 * u;
      const wx = aWx + (u / 1.65) * (aRx * 0.52);
      const wz = aWz + Math.max(-0.95, Math.min(0.95, val)) * (aRz * 0.46);
      curvePts.push(cam.proj(wx, 2, wz));
    }
    const cGrad = c.createLinearGradient(curvePts[0].x, curvePts[0].y, curvePts[samples].x, curvePts[samples].y);
    cGrad.addColorStop(0, '#ff6a80');
    cGrad.addColorStop(0.28, '#d474ff');
    cGrad.addColorStop(0.52, '#ffd86b');
    cGrad.addColorStop(0.78, '#5effc9');
    cGrad.addColorStop(1, '#70e6ff');

    // Pendar lebar lembut + garis inti kurva bercahaya
    c.strokeStyle = 'rgba(134, 245, 224, 0.28)';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    curvePts.forEach((p, idx) => (idx === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    c.stroke();

    c.strokeStyle = cGrad;
    c.lineWidth = 3.8;
    c.stroke();

    // Penanda Titik Minimum Lokal (merah-mawar) & Titik Minimum Global Sejati (zamrud-cyan bercahaya!)
    const localMin = cam.proj(aWx + (-1.04 / 1.65) * aRx * 0.52, 2.5, aWz + -0.44 * aRz * 0.46);
    const globalMin = cam.proj(aWx + (1.16 / 1.65) * aRx * 0.52, 2.5, aWz + -0.92 * aRz * 0.46);
    drawRadialGlow(c, localMin.x, localMin.y, 1, 16, 'rgba(255, 108, 134, 0.72)', 'rgba(255, 90, 120, 0)');
    c.fillStyle = '#ff7b92';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(localMin.x, localMin.y, 4.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    drawRadialGlow(c, globalMin.x, globalMin.y, 2, 24, 'rgba(94, 255, 204, 0.85)', 'rgba(80, 240, 210, 0)');
    drawStar4(c, globalMin.x, globalMin.y, 8.5, '#7cffd4');
    c.restore();

    // 4. REL KERETA STAR-EXPRESS EMAS MENYAPU DIAGONAL 3D DARI DEDOT (-180,0,120) KE PODIUM ASTRO-POM (+505,0,650)!
    drawStarExpressGoldenRails(c, cam);

    // 5. PODIUM KONDUKTOR ASTROLAB SELESTIAL 2-UNDAKAN MEGAH KONDUKTOR ASTRO-POM (+505, 0, 650)!
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      202,
      132,
      40,
      '#48227a',
      '#1e0c3c',
      '#281048',
      '#ffd870',
      'rgba(196, 118, 255, 0.52)',
    );

    // Bintang Kompas 8-Arah Emas & takik derajat astrolab di permukaan atas podium Konduktor Astro-Pom
    const dTop = cam.proj(505, 40, 650);
    const dEdgeR = cam.proj(505 + 184, 40, 650);
    const dEdgeF = cam.proj(505, 40, 650 - 120);
    const rx = Math.abs(dEdgeR.x - dTop.x);
    const ry = Math.abs(dEdgeF.y - dTop.y);
    c.save();
    c.strokeStyle = 'rgba(255, 224, 132, 0.72)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(dTop.x, dTop.y, rx * 0.78, ry * 0.76, 0, 0, Math.PI * 2);
    c.stroke();
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      c.strokeStyle = s % 2 === 0 ? '#ffe48e' : 'rgba(130, 238, 255, 0.72)';
      c.lineWidth = s % 2 === 0 ? 2.4 : 1.5;
      c.beginPath();
      c.moveTo(dTop.x, dTop.y);
      c.lineTo(dTop.x + Math.cos(a) * rx * 0.76, dTop.y + Math.sin(a) * ry * 0.74);
      c.stroke();
    }
    drawStar4(c, dTop.x, dTop.y, 11, '#fff4be');
    c.restore();

    // 6. GUGUS KRISTAL AMETIS BERFASET DRAMATIS di tepi lantai kiri jauh & kanan jauh!
    const crL1 = cam.proj(-615, 0, 295);
    const crL2 = cam.proj(-515, 0, 495);
    const crR1 = cam.proj(825, 0, 435);
    const crR2 = cam.proj(765, 0, 585);
    drawAmethystFloorCluster(c, crL2.x, crL2.y, 0.88);
    drawAmethystFloorCluster(c, crL1.x, crL1.y, 1.06);
    drawAmethystFloorCluster(c, crR2.x, crR2.y, 0.84);
    drawAmethystFloorCluster(c, crR1.x, crR1.y, 1.02);
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Rusuk katedral Gotik obsidian-emas, serpihan kristal melayang & busur astrolab emas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    c.save();

    // Balok puncak kubah katedral tipis di tepi atas layar
    const topG = c.createLinearGradient(0, -12, 0, 22);
    topG.addColorStop(0, '#0b041a');
    topG.addColorStop(1, '#261148');
    c.fillStyle = topG;
    c.fillRect(-28, -12, w + 56, 26);
    c.strokeStyle = '#f2c868';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-28, 14);
    c.lineTo(w + 28, 14);
    c.stroke();

    // Rusuk Katedral Gotik Obsidian-Emas Runcing melengkung di sudut kiri atas & kanan atas!
    for (const side of ['left', 'right'] as const) {
      const isL = side === 'left';
      const ax = isL ? -28 : w + 28;
      const dir = isL ? 1 : -1;

      c.fillStyle = '#1b0c36';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(ax, -12);
      c.lineTo(ax + dir * 265, -12);
      c.quadraticCurveTo(ax + dir * 135, 38, ax + dir * 42, 134);
      c.lineTo(ax, 152);
      c.closePath();
      c.fill();
      c.stroke();

      // Garis rusuk emas mengikuti lengkungan katedral
      c.strokeStyle = '#f6ce70';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(ax + dir * 252, -4);
      c.quadraticCurveTo(ax + dir * 128, 34, ax + dir * 32, 128);
      c.stroke();

      // Busur Astrolab Emas Berukir Derajat di sudut atas!
      const arcCx = ax + dir * 16;
      const arcCy = 12;
      c.strokeStyle = 'rgba(248, 208, 114, 0.72)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(arcCx, arcCy, 142, isL ? 0.05 : Math.PI - 1.35, isL ? 1.35 : Math.PI - 0.05);
      c.stroke();
      for (let t = 0; t <= 8; t++) {
        const a = isL ? 0.1 + (t / 8) * 1.18 : Math.PI - 0.1 - (t / 8) * 1.18;
        c.beginPath();
        c.moveTo(arcCx + Math.cos(a) * 136, arcCy + Math.sin(a) * 136);
        c.lineTo(arcCx + Math.cos(a) * 147, arcCy + Math.sin(a) * 147);
        c.stroke();
      }

      // Serpihan Kristal Ametis Melayang dengan cincin emas di sudut atas!
      const shardX = ax + dir * 82;
      const shardY = 96;
      drawFacetedCrystalSpire(
        c,
        shardX,
        shardY,
        24,
        58,
        dir * 0.42,
        '#f2b6ff',
        '#a848eb',
        '#4c1482',
        'rgba(218, 120, 255, 0.36)',
      );
      drawStar4(c, shardX + dir * 22, shardY - 26, 6.5, '#ffe89a');
    }
    c.restore();
  },

  // LAPISAN DINAMIS 60 FPS: Cincin Armillary Emas Berputar Berlawanan (-px*11), Konstelasi Zodiak (-px*36), Denyut Ametis & Pulsa Rel Emas!
  drawDynamicLife(c, cam, t, px, py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;

    // 1. Sorotan Panggung Katedral Emas-Ametis megah menyinari Final Boss Konduktor Astro-Pom!
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 224, 134, 0.24)',
      'rgba(188, 122, 255, 0.03)',
      'rgba(232, 168, 255, 0.38)',
      animT,
      reduceMotion,
    );

    // 2. GARIS KONSTELASI ZODIAK EMAS BERGESER melintasi kubah kosmik (mengikuti paralaks -px * 36!)
    const constX = -px * 36;
    const constY = -py * 10;
    const w = cam.width;
    const hY = cam.horizonY;
    const patterns: Array<Array<[number, number]>> = [
      // Konstelasi 1: Mahkota Rasi (terlihat di jendela kubah kiri)
      [
        [w * 0.10, hY - 30],
        [w * 0.15, hY - 58],
        [w * 0.21, hY - 46],
        [w * 0.26, hY - 68],
      ],
      // Konstelasi 2: Naga Bintang (terlihat di jendela kubah tengah-kanan)
      [
        [w * 0.36, hY - 28],
        [w * 0.41, hY - 62],
        [w * 0.47, hY - 48],
        [w * 0.51, hY - 72],
        [w * 0.45, hY - 22],
      ],
    ];
    c.save();
    for (let pIdx = 0; pIdx < patterns.length; pIdx++) {
      const pts = patterns[pIdx];
      const pulse = reduceMotion ? 0.55 : 0.32 + 0.36 * (0.5 + 0.5 * Math.sin(animT * 1.15 + pIdx * 2.1));
      c.strokeStyle = `rgba(255, 224, 132, ${pulse.toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      pts.forEach(([sx, sy], idx) => {
        const px2 = sx + constX;
        const py2 = sy + constY;
        if (idx === 0) c.moveTo(px2, py2);
        else c.lineTo(px2, py2);
      });
      c.stroke();
      for (let j = 0; j < pts.length; j++) {
        const px2 = pts[j][0] + constX;
        const py2 = pts[j][1] + constY;
        drawStar4(c, px2, py2, 4.2 + pulse * 3.0, '#fff6cc');
      }
    }
    c.restore();

    // 3. CINCIN ARMILLARY SELESTIAL EMAS KOLOSAL KEMBAR BERPUTAR BERLAWANAN (-px * 11!)
    const armCx = cam.cornerX - 24 - px * 11;
    const armCy = cam.horizonY + 22 - py * 2.5;
    c.save();
    drawArmillaryRing3D(
      c,
      armCx,
      armCy,
      118,
      36,
      -0.34,
      animT * 0.48,
      '#f4c862',
      'rgba(255, 232, 132, 0.72)',
    );
    drawArmillaryRing3D(
      c,
      armCx,
      armCy,
      94,
      30,
      0.42,
      -animT * 0.62,
      '#e4a8ff',
      'rgba(110, 242, 255, 0.76)',
    );
    c.restore();

    // 4. DENYUT LUMINESENSI KRISTAL AMETIS (pada gugus kristal lantai kiri & kanan)
    const crysPulse = reduceMotion ? 0.45 : 0.28 + 0.30 * (0.5 + 0.5 * Math.sin(animT * 2.1));
    const crL = cam.proj(-615, 36, 295);
    const crR = cam.proj(825, 36, 435);
    drawRadialGlow(c, crL.x, crL.y, 4, 88, `rgba(218, 120, 255, ${crysPulse.toFixed(3)})`, 'rgba(150, 50, 230, 0)');
    drawRadialGlow(c, crR.x, crR.y, 4, 88, `rgba(218, 120, 255, ${crysPulse.toFixed(3)})`, 'rgba(150, 50, 230, 0)');

    // 5. PULSA CAHAYA BINTANG EMAS MELUNCUR DI ATAS REL STAR-EXPRESS MENGGELINDING KE PODIUM ASTRO-POM (0.00x terkunci!)
    const x0 = -245;
    const z0 = 68;
    const x1 = 468;
    const z1 = 622;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len;
    const nz = dx / len;
    const halfGauge = 34;

    c.save();
    for (let p = 0; p < 2; p++) {
      const f = (animT * 0.36 + p * 0.5) % 1;
      for (const side of [-1, 1]) {
        const pxW = x0 + dx * f + nx * halfGauge * side;
        const pzW = z0 + dz * f + nz * halfGauge * side;
        const pt = cam.proj(pxW, 4, pzW);
        const tailF = Math.max(0, f - 0.08);
        const txW = x0 + dx * tailF + nx * halfGauge * side;
        const tzW = z0 + dz * tailF + nz * halfGauge * side;
        const ptTail = cam.proj(txW, 4, tzW);

        const pg = c.createLinearGradient(ptTail.x, ptTail.y, pt.x, pt.y);
        pg.addColorStop(0, 'rgba(255, 224, 124, 0)');
        pg.addColorStop(1, 'rgba(255, 248, 200, 0.92)');
        c.strokeStyle = pg;
        c.lineWidth = 4.2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(ptTail.x, ptTail.y);
        c.lineTo(pt.x, pt.y);
        c.stroke();

        drawRadialGlow(c, pt.x, pt.y, 1, 18, 'rgba(255, 242, 168, 0.78)', 'rgba(255, 210, 100, 0)');
        drawStar4(c, pt.x, pt.y, 6.2, '#fffbe0');
      }
    }

    // Kilau denyut titik Minimum Global (Modul X) di pusat astrolab lantai!
    const globalMin = cam.proj(82 + (1.16 / 1.65) * 266 * 0.52, 2.5, 374 + -0.92 * 186 * 0.46);
    const gPulse = reduceMotion ? 1 : 0.75 + 0.35 * Math.sin(animT * 3.4);
    drawRadialGlow(c, globalMin.x, globalMin.y, 2, 26 * gPulse, 'rgba(94, 255, 204, 0.65)', 'rgba(80, 235, 200, 0)');
    drawStar4(c, globalMin.x, globalMin.y, 8 * gPulse, '#c8ffee');
    c.restore();
  },
};

export const ARENAS_DALAGUNA_BISMUTH: Record<string, ArenaPainter6Layer> = {
  elite_ode,
  elite_cubic_steep,
  optimization_boss,
};
