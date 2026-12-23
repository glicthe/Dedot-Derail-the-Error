/**
 * 3 Istana Villain 2.5D 6-Lapisan Wilayah 3: Elponcho · Dedot: Derail the Error
 *
 * Setiap istana dibangun sebagai diorama buku cerita AAA 2-titik serong sejati
 * dengan 6 lapisan kedalaman independen + lapisan hidup 60 FPS:
 *   1. elite_fourier : Baron Glacius - Kubah Kristal Bola Salju Glacius
 *   2. ode_swarm     : Soraia Vosh   - Paviliun Maple & Istana Matryoshka Vosh
 *   3. quartic_root  : Polygra Hex   - Galeri Prisma Amber & Labirin Tangram Hex
 *
 * Kontrak kualitas:
 *   - 100% vektor Canvas2D buatan tangan (ZERO raster AI, ZERO shadowBlur, ZERO ctx.filter).
 *   - Ruang sudut 2-titik serong menyatu geometris dengan lantai terkunci (0.00x parallax).
 *   - Pemisahan ketat 6 lapisan + bingkai depan berlawanan (-0.26x) aman bagi Dedot, Boss & HUD.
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

type WallPtFn = (u: number, v: number) => { x: number; y: number; s: number };

const ELPONCHO_CORNER_WX = 280;
const ELPONCHO_WALL_H = 760;

// ============================================================================
// UTILITAS MIKROSKOPIS BERSAMA WILAYAH ELPONCHO
// ============================================================================

function fillWallQuad(
  c: CanvasRenderingContext2D,
  wallPt: WallPtFn,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  fill: string | CanvasGradient | null,
  stroke?: string | null,
  lw = 1.8,
): void {
  const p0 = wallPt(u0, v0);
  const p1 = wallPt(u1, v0);
  const p2 = wallPt(u1, v1);
  const p3 = wallPt(u0, v1);
  drawPoly(
    c,
    [
      [p0.x, p0.y],
      [p1.x, p1.y],
      [p2.x, p2.y],
      [p3.x, p3.y],
    ],
    fill,
    stroke,
    lw,
  );
}

function projectFloorEllipse(
  cam: ArenaCamera,
  cx: number,
  wy: number,
  cz: number,
  rx: number,
  rz: number,
  segments = 36,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = cam.proj(cx + Math.cos(a) * rx, wy, cz + Math.sin(a) * rz);
    pts.push([p.x, p.y]);
  }
  return pts;
}

function drawSnowflake2D(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rot: number,
  color: string,
  lw = 1.8,
): void {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(ca * r, sa * r);
    c.stroke();

    // Cabang chevron kristal di 55% dan 78% lengan
    for (const frac of [0.52, 0.78]) {
      const bx = ca * r * frac;
      const by = sa * r * frac;
      const arm = r * (frac > 0.65 ? 0.22 : 0.30);
      const aL = a + 0.72;
      const aR = a - 0.72;
      c.beginPath();
      c.moveTo(bx + Math.cos(aL) * arm, by + Math.sin(aL) * arm);
      c.lineTo(bx, by);
      c.lineTo(bx + Math.cos(aR) * arm, by + Math.sin(aR) * arm);
      c.stroke();
    }
  }
  // Inti kristal segi enam
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * r * 0.2;
    const py = Math.sin(a) * r * 0.2;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function drawCornerSeamPilaster(
  c: CanvasRenderingContext2D,
  cornerBot: { x: number; y: number },
  cornerTop: { x: number; y: number },
  w: number,
  colLeft: string,
  colRight: string,
  trimColor: string,
): void {
  const topY = cornerTop.y - 16;
  const botY = cornerBot.y + 38;
  c.save();
  // Sisi kiri pilaster sudut
  c.fillStyle = colLeft;
  c.fillRect(cornerBot.x - w * 0.5, topY, w * 0.5, botY - topY);
  // Sisi kanan pilaster sudut (lebih gelap karena sudut berbelok)
  c.fillStyle = colRight;
  c.fillRect(cornerBot.x, topY, w * 0.5, botY - topY);
  // Garis kontur & kilau rusuk tengah
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.strokeRect(cornerBot.x - w * 0.5, topY, w, botY - topY);
  c.strokeStyle = trimColor;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(cornerBot.x, topY);
  c.lineTo(cornerBot.x, botY);
  c.stroke();
  c.restore();
}

/**
 * Menggambar satu rumpun tajuk pohon Maple musim gugur berlapis-lapis & bergerigi organik
 * (BUKAN setengah lingkaran polos!): terdiri dari batang bercabang, bayangan dasar,
 * kluster daun bergerigi 5-lobus berundak, dan mahkota atas tersorot matahari senja.
 */
function drawOrganicMapleCanopyCluster(
  c: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  colShadow: string,
  colDeep: string,
  colMid: string,
  colBright: string,
  colRimGold: string,
  trunkColor: string,
  seed: number,
  withTrunk = true,
): void {
  c.save();
  c.translate(cx, baseY);
  c.scale(scale, scale);

  if (withTrunk) {
    // Batang kayu maple/birch berlekuk dengan cabang Y menjulur masuk ke tajuk
    c.fillStyle = trunkColor;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-9, 14);
    c.quadraticCurveTo(-5, -24, -4, -56);
    c.lineTo(-22, -88);
    c.lineTo(-15, -92);
    c.lineTo(-1, -68);
    c.lineTo(4, -96);
    c.lineTo(10, -94);
    c.lineTo(6, -64);
    c.lineTo(24, -84);
    c.lineTo(28, -78);
    c.lineTo(7, -50);
    c.quadraticCurveTo(8, -22, 11, 14);
    c.closePath();
    c.fill();
    c.stroke();

    // Guratan kulit kayu terang di sisi kiri batang
    c.strokeStyle = 'rgba(255, 224, 178, 0.32)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-3, 6);
    c.quadraticCurveTo(-2, -22, -1, -50);
    c.stroke();
  }

  // Fungsi penjejak siluet rumpun daun maple bergerigi organik (10-14 gerigi runcing bervariasi)
  const drawScallopedTuft = (
    ox: number,
    oy: number,
    rx: number,
    ry: number,
    lobes: number,
    fill: string,
    strokeColor: string | null,
    phaseOffset: number,
  ) => {
    c.beginPath();
    const steps = lobes * 2;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const isTip = i % 2 === 0;
      const jitter = 0.86 + 0.24 * Math.sin(seed * 3.7 + i * 2.13 + phaseOffset);
      const radMul = isTip ? 1.08 * jitter : 0.72 * (0.92 + 0.14 * Math.cos(seed + i));
      const px = ox + Math.cos(a) * rx * radMul;
      const py = oy + Math.sin(a) * ry * radMul;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (strokeColor) {
      c.strokeStyle = strokeColor;
      c.lineWidth = 1.6;
      c.lineJoin = 'round';
      c.stroke();
    }
  };

  // Lapisan 1: Bawah gelap (bayangan tajuk dalam)
  drawScallopedTuft(-36, -64, 34, 24, 8, colShadow, ARENA_INK, 0.4);
  drawScallopedTuft(38, -62, 36, 25, 8, colShadow, ARENA_INK, 1.3);
  drawScallopedTuft(2, -74, 48, 34, 10, colDeep, ARENA_INK, 2.2);

  // Lapisan 2: Kluster tengah padat penuh tekstur maple
  drawScallopedTuft(-28, -82, 32, 24, 9, colDeep, ARENA_INK, 3.1);
  drawScallopedTuft(30, -80, 33, 24, 9, colMid, ARENA_INK, 4.0);
  drawScallopedTuft(-4, -98, 40, 30, 10, colMid, ARENA_INK, 4.9);

  // Lapisan 3: Mahkota hangat tersorot senja
  drawScallopedTuft(-18, -104, 24, 18, 7, colBright, null, 5.7);
  drawScallopedTuft(16, -100, 26, 19, 7, colBright, null, 6.4);
  drawScallopedTuft(0, -118, 28, 20, 8, colBright, ARENA_INK, 7.2);

  // Lapisan 4: Kilau tepi emas senja & taburan daun kecil mencuat keluar
  drawScallopedTuft(-6, -122, 18, 12, 6, colRimGold, null, 8.1);
  drawScallopedTuft(18, -108, 14, 10, 6, colRimGold, null, 8.9);

  // Bintik cahaya matahari menembus sela daun (dappled gold flecks)
  c.fillStyle = colRimGold;
  const flecks: Array<[number, number, number]> = [
    [-34, -84, 3.2],
    [-12, -92, 3.8],
    [12, -88, 3.4],
    [32, -82, 2.9],
    [-22, -108, 3.5],
    [6, -112, 4.0],
    [24, -96, 3.0],
  ];
  for (const [fx, fy, fr] of flecks) {
    c.beginPath();
    c.ellipse(fx, fy, fr * 1.4, fr * 0.72, (fx + seed) * 0.08, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

/**
 * Menggambar daun Maple 5-lobus sejati dengan ujung tajam & tulang daun halus.
 */
function drawMapleLeaf5Lobe(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
  veinColor: string,
  flipScaleX = 1,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(flipScaleX, 1);

  // Tangkai daun
  c.strokeStyle = ARENA_INK;
  c.lineWidth = Math.max(1.2, r * 0.11);
  c.beginPath();
  c.moveTo(0, r * 0.35);
  c.lineTo(0, r * 1.05);
  c.stroke();

  // Badan daun 5-lobus bergerigi
  c.beginPath();
  c.moveTo(0, r * 0.42);
  c.lineTo(-r * 0.62, r * 0.48);
  c.lineTo(-r * 0.44, r * 0.14);
  c.lineTo(-r * 0.96, -r * 0.08);
  c.lineTo(-r * 0.42, -r * 0.24);
  c.lineTo(-r * 0.56, -r * 0.74);
  c.lineTo(-r * 0.22, -r * 0.52);
  c.lineTo(0, -r * 1.02);
  c.lineTo(r * 0.22, -r * 0.52);
  c.lineTo(r * 0.56, -r * 0.74);
  c.lineTo(r * 0.42, -r * 0.24);
  c.lineTo(r * 0.96, -r * 0.08);
  c.lineTo(r * 0.44, r * 0.14);
  c.lineTo(r * 0.62, r * 0.48);
  c.closePath();

  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = Math.max(1.1, r * 0.10);
  c.lineJoin = 'round';
  c.stroke();

  // Tulang daun bercabang
  c.strokeStyle = veinColor;
  c.lineWidth = Math.max(0.8, r * 0.065);
  c.beginPath();
  c.moveTo(0, r * 0.36);
  c.lineTo(0, -r * 0.78);
  c.moveTo(0, r * 0.12);
  c.lineTo(-r * 0.68, -r * 0.08);
  c.moveTo(0, r * 0.12);
  c.lineTo(r * 0.68, -r * 0.08);
  c.moveTo(0, -r * 0.16);
  c.lineTo(-r * 0.40, -r * 0.56);
  c.moveTo(0, -r * 0.16);
  c.lineTo(r * 0.40, -r * 0.56);
  c.stroke();
  c.restore();
}

/**
 * Menggambar sulur ukiran emas Khokhloma Rusia dengan buah beri merah & daun lengkung!
 */
function drawKhokhlomaScroll(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  waves: number,
  amp: number,
  goldColor: string,
  berryColor: string,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;
  const ang = Math.atan2(dy, dx);

  c.save();
  c.translate(x0, y0);
  c.rotate(ang);

  // Batang sulur gelombang emas
  c.strokeStyle = goldColor;
  c.lineWidth = Math.max(1.5, amp * 0.24);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  const segW = len / waves;
  for (let i = 0; i < waves; i++) {
    const sx = i * segW;
    const sign = i % 2 === 0 ? -1 : 1;
    c.quadraticCurveTo(sx + segW * 0.5, sign * amp, sx + segW, 0);
  }
  c.stroke();

  // Daun keriting & kluster 3 buah beri merah di tiap puncak gelombang
  for (let i = 0; i < waves; i++) {
    const px = (i + 0.5) * segW;
    const sign = i % 2 === 0 ? -1 : 1;
    const py = sign * amp * 0.56;

    // Daun emas kembar
    c.fillStyle = goldColor;
    c.beginPath();
    c.ellipse(px - segW * 0.16, py, amp * 0.55, amp * 0.22, sign * 0.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(px + segW * 0.16, py, amp * 0.55, amp * 0.22, -sign * 0.5, 0, Math.PI * 2);
    c.fill();

    // Kluster 3 beri merah mengkilap
    const br = Math.max(1.8, amp * 0.25);
    c.fillStyle = berryColor;
    for (const [bx, by] of [
      [px, py - sign * br * 0.7],
      [px - br * 0.95, py + sign * br * 0.4],
      [px + br * 0.95, py + sign * br * 0.4],
    ]) {
      c.beginPath();
      c.arc(bx, by, br, 0, Math.PI * 2);
      c.fill();
    }
    // Titik kilau emas kecil di atas beri
    c.fillStyle = '#fff4bf';
    c.beginPath();
    c.arc(px - br * 0.25, py - sign * br * 0.85, br * 0.34, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/**
 * Menggambar satu boneka Matryoshka kayu pernis lukis tangan lengkap dengan
 * selendang kepala, pipi merona, ekspresi mata/senyum, celemek bunga & kilau pernis!
 */
function drawMatryoshkaDoll(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  h: number,
  bodyColor: string,
  scarfColor: string,
  apronColor: string,
  trimGold: string,
  tiltRad = 0,
): void {
  const w = h * 0.58;
  c.save();
  c.translate(bx, by);
  c.rotate(tiltRad);

  // Bayangan dasar mungil
  c.fillStyle = 'rgba(18, 6, 14, 0.34)';
  c.beginPath();
  c.ellipse(0, 1, w * 0.48, Math.max(2, h * 0.06), 0, 0, Math.PI * 2);
  c.fill();

  // Siluet badan khas buah pir Matryoshka
  c.beginPath();
  c.moveTo(-w * 0.32, 0);
  c.bezierCurveTo(-w * 0.56, -h * 0.22, -w * 0.50, -h * 0.52, -w * 0.34, -h * 0.62);
  c.bezierCurveTo(-w * 0.42, -h * 0.84, -w * 0.24, -h, 0, -h);
  c.bezierCurveTo(w * 0.24, -h, w * 0.42, -h * 0.84, w * 0.34, -h * 0.62);
  c.bezierCurveTo(w * 0.50, -h * 0.52, w * 0.56, -h * 0.22, w * 0.32, 0);
  c.closePath();

  const bg = c.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, -h * 0.5);
  bg.addColorStop(0, bodyColor);
  bg.addColorStop(0.55, bodyColor);
  bg.addColorStop(1, 'rgba(26, 8, 18, 0.85)');
  c.fillStyle = bodyColor;
  c.fill();
  c.fillStyle = 'rgba(20, 4, 14, 0.22)';
  c.beginPath();
  c.ellipse(w * 0.2, -h * 0.45, w * 0.26, h * 0.46, 0, 0, Math.PI * 2);
  c.fill();

  // Selendang kepala (platok) melingkari wajah
  c.fillStyle = scarfColor;
  c.beginPath();
  c.moveTo(-w * 0.35, -h * 0.60);
  c.bezierCurveTo(-w * 0.43, -h * 0.84, -w * 0.25, -h, 0, -h);
  c.bezierCurveTo(w * 0.25, -h, w * 0.43, -h * 0.84, w * 0.35, -h * 0.60);
  c.quadraticCurveTo(0, -h * 0.47, -w * 0.35, -h * 0.60);
  c.closePath();
  c.fill();

  // Wajah porselen hangat
  const faceY = -h * 0.77;
  const faceR = w * 0.23;
  c.fillStyle = '#ffe5c4';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = Math.max(1, h * 0.032);
  c.beginPath();
  c.arc(0, faceY, faceR, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Poni rambut belah tengah
  c.fillStyle = '#5a2b1a';
  c.beginPath();
  c.arc(-faceR * 0.42, faceY - faceR * 0.58, faceR * 0.45, 0.2, Math.PI * 0.9);
  c.arc(faceR * 0.42, faceY - faceR * 0.58, faceR * 0.45, Math.PI * 0.1, Math.PI * 0.8);
  c.fill();

  // Pipi merah muda, mata & senyum manis
  if (h >= 18) {
    c.fillStyle = 'rgba(240, 86, 102, 0.62)';
    c.beginPath();
    c.arc(-faceR * 0.46, faceY + faceR * 0.14, faceR * 0.22, 0, Math.PI * 2);
    c.arc(faceR * 0.46, faceY + faceR * 0.14, faceR * 0.22, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = ARENA_INK;
    const eyeR = Math.max(0.8, faceR * 0.14);
    c.beginPath();
    c.arc(-faceR * 0.34, faceY - faceR * 0.08, eyeR, 0, Math.PI * 2);
    c.arc(faceR * 0.34, faceY - faceR * 0.08, eyeR, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#c42e44';
    c.lineWidth = Math.max(0.9, h * 0.025);
    c.beginPath();
    c.arc(0, faceY + faceR * 0.18, faceR * 0.22, 0.2, Math.PI - 0.2);
    c.stroke();
  }

  // Celemek oval hias bunga rakyat di perut
  const apronY = -h * 0.31;
  c.fillStyle = apronColor;
  c.beginPath();
  c.ellipse(0, apronY, w * 0.27, h * 0.22, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = trimGold;
  c.lineWidth = Math.max(1, h * 0.032);
  c.stroke();

  // Bunga mawar mungil & titik emas pada celemek
  c.fillStyle = trimGold;
  c.beginPath();
  c.arc(0, apronY, Math.max(1.5, w * 0.08), 0, Math.PI * 2);
  c.fill();
  if (h >= 24) {
    c.fillStyle = '#e8384f';
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      c.beginPath();
      c.arc(
        Math.cos(a) * w * 0.11,
        apronY + Math.sin(a) * h * 0.075,
        Math.max(1.1, w * 0.055),
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  }

  // Garis sambungan tengah boneka (tempat dibuka) + kilau pernis lengkung
  c.strokeStyle = 'rgba(26, 10, 20, 0.45)';
  c.lineWidth = Math.max(0.8, h * 0.024);
  c.beginPath();
  c.moveTo(-w * 0.42, -h * 0.45);
  c.quadraticCurveTo(0, -h * 0.40, w * 0.42, -h * 0.45);
  c.stroke();

  c.strokeStyle = 'rgba(255, 250, 232, 0.56)';
  c.lineWidth = Math.max(1.1, w * 0.06);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-w * 0.24, -h * 0.50);
  c.quadraticCurveTo(-w * 0.34, -h * 0.30, -w * 0.22, -h * 0.12);
  c.stroke();

  // Kontur tinta luar boneka
  c.strokeStyle = ARENA_INK;
  c.lineWidth = Math.max(1.4, h * 0.038);
  c.beginPath();
  c.moveTo(-w * 0.32, 0);
  c.bezierCurveTo(-w * 0.56, -h * 0.22, -w * 0.50, -h * 0.52, -w * 0.34, -h * 0.62);
  c.bezierCurveTo(-w * 0.42, -h * 0.84, -w * 0.24, -h, 0, -h);
  c.bezierCurveTo(w * 0.24, -h, w * 0.42, -h * 0.84, w * 0.34, -h * 0.62);
  c.bezierCurveTo(w * 0.50, -h * 0.52, w * 0.56, -h * 0.22, w * 0.32, 0);
  c.closePath();
  c.stroke();

  c.restore();
}

/**
 * Menggambar satu gugus kristal es / amber / teal berfaset 3D dengan bayangan kontak.
 */
function drawFacetedCrystalCluster(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colLight: string,
  colMid: string,
  colDark: string,
  colGlow: string,
): void {
  c.save();
  c.fillStyle = 'rgba(8, 6, 22, 0.46)';
  c.beginPath();
  c.ellipse(x, y + 4 * scale, 52 * scale, 13 * scale, 0, 0, Math.PI * 2);
  c.fill();

  drawFacetedCrystalSpire(c, x - 26 * scale, y + 2 * scale, 24 * scale, 70 * scale, -0.34, colLight, colMid, colDark, colGlow);
  drawFacetedCrystalSpire(c, x + 24 * scale, y + 2 * scale, 26 * scale, 78 * scale, 0.30, colLight, colMid, colDark, colGlow);
  drawFacetedCrystalSpire(c, x - 6 * scale, y + 4 * scale, 32 * scale, 112 * scale, -0.09, colLight, colMid, colDark, colGlow);
  drawFacetedCrystalSpire(c, x + 10 * scale, y + 5 * scale, 22 * scale, 60 * scale, 0.16, colLight, colMid, colDark, colGlow);
  c.restore();
}

// ============================================================================
// ISTANA 1: BARON GLACIUS (elite_fourier) - KUBAH KRISTAL BOLA SALJU GLACIUS
// ============================================================================

function drawAlpinePeak(
  c: CanvasRenderingContext2D,
  peakX: number,
  peakY: number,
  leftX: number,
  rightX: number,
  baseY: number,
  ridgeOffset: number,
  shadowTop: string,
  shadowBot: string,
  litTop: string,
  litBot: string,
  snowLineFrac: number,
): void {
  const ridgeX = peakX + ridgeOffset;
  const midY = peakY + (baseY - peakY) * 0.46;

  // Sisi kiri (tersorot bulan kutub terang)
  const gLit = c.createLinearGradient(peakX, peakY, leftX, baseY);
  gLit.addColorStop(0, litTop);
  gLit.addColorStop(1, litBot);
  drawPoly(
    c,
    [
      [leftX, baseY],
      [peakX, peakY],
      [ridgeX, midY],
      [ridgeX - ridgeOffset * 0.4, baseY],
    ],
    gLit,
    null,
  );

  // Sisi kanan (bayangan safir dingin berfaset)
  const gShd = c.createLinearGradient(peakX, peakY, rightX, baseY);
  gShd.addColorStop(0, shadowTop);
  gShd.addColorStop(1, shadowBot);
  drawPoly(
    c,
    [
      [peakX, peakY],
      [rightX, baseY],
      [ridgeX - ridgeOffset * 0.4, baseY],
      [ridgeX, midY],
    ],
    gShd,
    null,
  );

  // Tudung salju bergerigi di puncak
  const snowY = peakY + (baseY - peakY) * snowLineFrac;
  const sLeftX = peakX + (leftX - peakX) * snowLineFrac;
  const sRightX = peakX + (rightX - peakX) * snowLineFrac;
  drawPoly(
    c,
    [
      [peakX, peakY],
      [sLeftX, snowY],
      [peakX + (sLeftX - peakX) * 0.45, snowY - 9],
      [ridgeX * 0.5 + peakX * 0.5, snowY + 8],
      [peakX + (sRightX - peakX) * 0.48, snowY - 6],
      [sRightX, snowY + 4],
    ],
    '#eefbff',
    null,
  );
  // Bayangan biru lembut di sisi kanan tudung salju
  drawPoly(
    c,
    [
      [peakX, peakY],
      [ridgeX * 0.5 + peakX * 0.5, snowY + 8],
      [peakX + (sRightX - peakX) * 0.48, snowY - 6],
      [sRightX, snowY + 4],
    ],
    'rgba(116, 186, 232, 0.48)',
    null,
  );

  // Garis kontur puncak tipis
  c.strokeStyle = 'rgba(18, 38, 74, 0.55)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(leftX, baseY);
  c.lineTo(peakX, peakY);
  c.lineTo(rightX, baseY);
  c.stroke();
}

function drawSnowPineTree(
  c: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  w: number,
  darkPine: string,
  midPine: string,
  snowCol: string,
): void {
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const f0 = i / tiers;
    const f1 = (i + 1) / tiers;
    const ty = baseY - h * (1 - f0 * 0.72);
    const by = baseY - h * (0.76 - f1 * 0.72);
    const tw = w * (0.28 + f1 * 0.72);
    drawPoly(
      c,
      [
        [x, ty],
        [x - tw * 0.52, by],
        [x, by - h * 0.05],
        [x + tw * 0.52, by],
      ],
      i % 2 === 0 ? darkPine : midPine,
      null,
    );
    // Bantal salju tebal di pucuk tiap tingkat dahan pinus
    drawPoly(
      c,
      [
        [x, ty],
        [x - tw * 0.44, by - (by - ty) * 0.24],
        [x - tw * 0.14, by - (by - ty) * 0.36],
        [x + tw * 0.12, by - (by - ty) * 0.28],
        [x + tw * 0.40, by - (by - ty) * 0.26],
      ],
      snowCol,
      null,
    );
  }
}

function drawVictorianConservatoryArchOverlay(
  c: CanvasRenderingContext2D,
  wallPt: WallPtFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
): void {
  const archV = vTop - (vTop - vBot) * 0.24;
  const uMid = (u0 + u1) * 0.5;
  const pMid = wallPt(uMid, archV);
  const pPeak = wallPt(uMid, vTop);
  const pL = wallPt(u0, archV);
  const pR = wallPt(u1, archV);

  c.save();
  // Rusuk kipas radial kaca kubah konservatori Victoria
  c.strokeStyle = '#9a8056';
  c.lineWidth = 2.0;
  for (const uf of [0.16, 0.34, 0.5, 0.66, 0.84]) {
    const u = u0 + (u1 - u0) * uf;
    const archH = Math.sin(uf * Math.PI);
    const pEdge = wallPt(u, archV + (vTop - archV) * archH);
    c.beginPath();
    c.moveTo(pMid.x, pMid.y);
    c.lineTo(pEdge.x, pEdge.y);
    c.stroke();
  }
  // Busur dalam konsentris jendela kubah
  const cInL = wallPt(u0 + (u1 - u0) * 0.24, archV + (vTop - archV) * 0.52);
  const cInM = wallPt(uMid, archV + (vTop - archV) * 0.60);
  const cInR = wallPt(u1 - (u1 - u0) * 0.24, archV + (vTop - archV) * 0.52);
  c.beginPath();
  c.moveTo(pL.x + (pMid.x - pL.x) * 0.42, pL.y);
  c.quadraticCurveTo(cInL.x, cInL.y, cInM.x, cInM.y);
  c.quadraticCurveTo(cInR.x, cInR.y, pR.x - (pR.x - pMid.x) * 0.42, pR.y);
  c.stroke();

  // Bunga salju besi tempa di pusat kipas lunette
  drawSnowflake2D(
    c,
    pMid.x,
    (pMid.y + pPeak.y) * 0.52,
    Math.max(8, Math.abs(pPeak.y - pMid.y) * 0.34),
    0.26,
    '#d8f6ff',
    1.5,
  );

  // Kembang es (hoarfrost) merayap di sudut bawah kaca
  const bL = wallPt(u0 + 0.008, vBot + 0.006);
  const bR = wallPt(u1 - 0.008, vBot + 0.006);
  drawRadialGlow(c, bL.x + 8, bL.y - 6, 2, 26, 'rgba(210, 248, 255, 0.32)', 'rgba(210, 248, 255, 0)');
  drawRadialGlow(c, bR.x - 8, bR.y - 6, 2, 26, 'rgba(210, 248, 255, 0.32)', 'rgba(210, 248, 255, 0)');
  c.restore();
}

function drawBronzeSnowGlobePlinth(
  c: CanvasRenderingContext2D,
  x: number,
  botY: number,
  scale: number,
): void {
  c.save();
  c.translate(x, botY);
  c.scale(scale, scale);

  // Bayangan alas di belakang
  c.fillStyle = 'rgba(8, 12, 32, 0.38)';
  c.beginPath();
  c.ellipse(4, 2, 34, 9, 0, 0, Math.PI * 2);
  c.fill();

  // Pedestal perunggu antik berukir
  const pg = c.createLinearGradient(-22, 0, 24, 0);
  pg.addColorStop(0, '#c8a66e');
  pg.addColorStop(0.45, '#8a6b42');
  pg.addColorStop(1, '#4b3826');
  drawPoly(
    c,
    [
      [-26, 0],
      [26, 0],
      [21, -12],
      [-21, -12],
    ],
    pg,
    ARENA_INK,
    2,
  );
  drawPoly(
    c,
    [
      [-17, -12],
      [17, -12],
      [15, -72],
      [-15, -72],
    ],
    pg,
    ARENA_INK,
    2,
  );
  drawPoly(
    c,
    [
      [-23, -72],
      [23, -72],
      [20, -82],
      [-20, -82],
    ],
    '#d9b97e',
    ARENA_INK,
    2,
  );

  // Panel ukiran perunggu di badan plinth
  c.strokeStyle = '#f2da9d';
  c.lineWidth = 1.4;
  c.strokeRect(-10, -64, 20, 44);
  drawSnowflake2D(c, 0, -42, 7.5, 0, '#f2da9d', 1.2);

  // Bola Salju Kaca Miniatur Bercahaya di atas plinth
  const gy = -114;
  const gr = 30;
  drawRadialGlow(c, 0, gy, 4, 52, 'rgba(130, 238, 255, 0.36)', 'rgba(130, 238, 255, 0)');
  const sg = c.createRadialGradient(-8, gy - 10, 4, 0, gy, gr);
  sg.addColorStop(0, 'rgba(232, 252, 255, 0.72)');
  sg.addColorStop(0.65, 'rgba(92, 186, 230, 0.56)');
  sg.addColorStop(1, 'rgba(30, 82, 134, 0.78)');
  c.fillStyle = sg;
  c.beginPath();
  c.arc(0, gy, gr, 0, Math.PI * 2);
  c.fill();

  // Miniatur pinus bersalju & salju dasar di dalam bola kaca
  c.save();
  c.beginPath();
  c.arc(0, gy, gr - 2, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#e8fbff';
  c.beginPath();
  c.ellipse(0, gy + 24, 30, 11, 0, 0, Math.PI * 2);
  c.fill();
  drawSnowPineTree(c, -6, gy + 18, 28, 16, '#17485c', '#24667d', '#eefbff');
  drawSnowPineTree(c, 10, gy + 20, 22, 13, '#133b4d', '#1f576c', '#eefbff');
  c.fillStyle = '#ffffff';
  for (const [sx, sy] of [
    [-12, gy - 12],
    [8, gy - 16],
    [14, gy - 2],
    [-15, gy + 3],
    [2, gy - 6],
  ]) {
    c.beginPath();
    c.arc(sx, sy, 1.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // Kilau lengkung kaca & dudukan perunggu
  c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, gy, gr - 5, -Math.PI * 0.84, -Math.PI * 0.45);
  c.stroke();

  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.arc(0, gy, gr, 0, Math.PI * 2);
  c.stroke();

  // Kerah dasar bola salju
  drawPoly(
    c,
    [
      [-21, -82],
      [21, -82],
      [18, -90],
      [-18, -90],
    ],
    '#a88652',
    ARENA_INK,
    1.8,
  );
  c.restore();
}

function drawCrystalFrostChandelier(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  dropLen: number,
  scale: number,
): void {
  c.save();
  c.translate(x, topY);
  // Rantai gantung perunggu
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, dropLen);
  c.stroke();
  c.strokeStyle = '#d4b374';
  c.lineWidth = 1.2;
  c.stroke();

  c.translate(0, dropLen);
  c.scale(scale, scale);

  drawRadialGlow(c, 0, 12, 4, 72, 'rgba(136, 240, 255, 0.36)', 'rgba(136, 240, 255, 0)');

  // Cincin besi tempa & cabang lilin kristal
  c.strokeStyle = '#c4a266';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(-44, 14);
  c.quadraticCurveTo(0, 24, 44, 14);
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.5;
  c.stroke();

  // 3 titik lampu kristal es menyala
  for (const lx of [-38, 0, 38]) {
    const ly = lx === 0 ? 6 : 12;
    drawRadialGlow(c, lx, ly - 10, 2, 22, 'rgba(220, 252, 255, 0.65)', 'rgba(120, 232, 255, 0)');
    drawPoly(
      c,
      [
        [lx - 5, ly],
        [lx, ly - 14],
        [lx + 5, ly],
        [lx, ly + 4],
      ],
      '#eefdff',
      ARENA_INK,
      1.4,
    );
  }

  // Juntaian prismatik kristal es di bawah cincin
  const icicleSpecs: Array<[number, number, number]> = [
    [-34, 16, 18],
    [-18, 20, 26],
    [0, 22, 34],
    [18, 20, 26],
    [34, 16, 18],
  ];
  for (const [ix, iy, ih] of icicleSpecs) {
    drawPoly(
      c,
      [
        [ix - 4, iy],
        [ix + 4, iy],
        [ix, iy + ih],
      ],
      '#b8f2ff',
      ARENA_INK,
      1.3,
    );
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(ix - 1, iy + 2);
    c.lineTo(ix, iy + ih * 0.72);
    c.stroke();
  }
  c.restore();
}

const elite_fourier: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): Langit malam kutub berbintang, bulan es purnama & pendar aurora berlapis
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyH = cam.floorHorizonY + 96;

    const skyGrad = c.createLinearGradient(0, -24, 0, skyH);
    skyGrad.addColorStop(0, '#050d20');
    skyGrad.addColorStop(0.28, '#0c2246');
    skyGrad.addColorStop(0.58, '#16426d');
    skyGrad.addColorStop(0.84, '#2a6f96');
    skyGrad.addColorStop(1, '#70bed8');
    c.fillStyle = skyGrad;
    c.fillRect(-64, -24, w + 128, skyH + 24);

    // Pita aurora kutub berlapis lembut di langit jauh (zamrud, sian, ungu kutub)
    const auroraBands: Array<{ yBase: number; amp: number; h: number; cTop: string; cMid: string }> = [
      { yBase: skyH * 0.22, amp: 24, h: 92, cTop: 'rgba(130, 108, 255, 0)', cMid: 'rgba(128, 114, 255, 0.26)' },
      { yBase: skyH * 0.34, amp: 30, h: 105, cTop: 'rgba(54, 240, 200, 0)', cMid: 'rgba(54, 242, 204, 0.34)' },
      { yBase: skyH * 0.44, amp: 20, h: 74, cTop: 'rgba(116, 232, 255, 0)', cMid: 'rgba(124, 236, 255, 0.26)' },
    ];
    for (let b = 0; b < auroraBands.length; b++) {
      const band = auroraBands[b];
      const ag = c.createLinearGradient(0, band.yBase - band.h, 0, band.yBase + 26);
      ag.addColorStop(0, band.cTop);
      ag.addColorStop(0.55, band.cMid);
      ag.addColorStop(1, 'rgba(60, 230, 210, 0)');
      c.fillStyle = ag;
      c.beginPath();
      c.moveTo(-64, band.yBase + 24);
      for (let x = -64; x <= w + 64; x += 48) {
        const wave = Math.sin(x * 0.0055 + b * 1.6) * band.amp + Math.cos(x * 0.011 - b) * (band.amp * 0.45);
        c.lineTo(x, band.yBase - band.h * 0.65 + wave);
      }
      c.lineTo(w + 64, band.yBase + 24);
      c.closePath();
      c.fill();
    }

    // Bulan es purnama bercahaya dengan cincin halo es konsentris (tampak di balik jendela kubah!)
    const moonX = w * 0.35;
    const moonY = skyH * 0.31;
    const moonR = Math.max(28, Math.min(44, w * 0.032));
    drawRadialGlow(c, moonX, moonY, moonR * 0.5, moonR * 5.2, 'rgba(148, 234, 255, 0.34)', 'rgba(100, 200, 255, 0)');
    drawRadialGlow(c, moonX, moonY, moonR * 0.7, moonR * 2.5, 'rgba(220, 250, 255, 0.52)', 'rgba(180, 240, 255, 0)');

    // Cincin halo es 22 derajat tipis mengelilingi bulan
    c.save();
    c.strokeStyle = 'rgba(188, 242, 255, 0.22)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(moonX, moonY, moonR * 2.75, 0, Math.PI * 2);
    c.stroke();
    drawStar4(c, moonX - moonR * 2.75, moonY, 9, 'rgba(220, 250, 255, 0.65)');
    drawStar4(c, moonX + moonR * 2.75, moonY, 9, 'rgba(220, 250, 255, 0.65)');
    c.restore();

    // Piringan bulan purnama dengan kawah lembut
    const mg = c.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.25, moonR * 0.1, moonX, moonY, moonR);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.72, '#e3f9ff');
    mg.addColorStop(1, '#b5e7fa');
    c.fillStyle = mg;
    c.beginPath();
    c.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = 'rgba(128, 182, 218, 0.28)';
    for (const [cx, cy, cr] of [
      [-0.28, -0.18, 0.22],
      [0.24, 0.14, 0.26],
      [-0.12, 0.32, 0.15],
      [0.18, -0.34, 0.14],
    ]) {
      c.beginPath();
      c.arc(moonX + cx * moonR, moonY + cy * moonR, cr * moonR, 0, Math.PI * 2);
      c.fill();
    }

    // Taburan bintang malam kutub + bintang berlian 4-sisi
    for (let i = 0; i < 72; i++) {
      const sx = -54 + (((i * 197.3) % 1000) / 1000) * (w + 108);
      const sy = -14 + (((i * 89.7) % 1000) / 1000) * (skyH * 0.72);
      const sr = 0.8 + (i % 4) * 0.45;
      c.fillStyle = i % 5 === 0 ? 'rgba(174, 245, 255, 0.85)' : 'rgba(240, 252, 255, 0.72)';
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 11; i++) {
      const sx = -20 + ((i * 131 + 58) % (w + 40));
      const sy = 14 + ((i * 67 + 20) % Math.max(80, Math.floor(skyH * 0.56)));
      drawStar4(c, sx, sy, 4.5 + (i % 3) * 2.2, 'rgba(226, 252, 255, 0.88)');
    }
  },

  // LAPISAN 2 (0.72x): Puncak pegunungan Alpen bersalju berfaset + bukit pinus bersalju berlapis
  paintNearVista(c, cam) {
    const w = cam.width;
    const baseY = cam.floorHorizonY + 90;

    // Barisan puncak Alpen jauh (berfaset terang-bulan & bayangan safir)
    const farPeaks: Array<[number, number, number, number, number]> = [
      [0.02, 0.36, 0.24, 26, 0.40],
      [0.19, 0.25, 0.28, -22, 0.46],
      [0.39, 0.31, 0.26, 18, 0.42],
      [0.57, 0.22, 0.30, -26, 0.48],
      [0.78, 0.28, 0.28, 20, 0.44],
      [0.98, 0.34, 0.26, -18, 0.40],
    ];
    for (const [fx, fy, span, ro, sl] of farPeaks) {
      drawAlpinePeak(
        c,
        w * fx,
        baseY * fy,
        w * (fx - span * 0.58),
        w * (fx + span * 0.58),
        baseY,
        ro,
        '#295282',
        '#142e52',
        '#9fd6f2',
        '#3d72a4',
        sl,
      );
    }

    // Kabut lembah glasial dingin di antara gugus gunung
    const mistG = c.createLinearGradient(0, baseY * 0.52, 0, baseY * 0.86);
    mistG.addColorStop(0, 'rgba(130, 212, 245, 0)');
    mistG.addColorStop(0.6, 'rgba(148, 224, 250, 0.34)');
    mistG.addColorStop(1, 'rgba(116, 198, 234, 0.52)');
    c.fillStyle = mistG;
    c.fillRect(-46, baseY * 0.52, w + 92, baseY * 0.38);

    // Barisan tebing puncak Alpen menengah (lebih kontras & tajam)
    const midPeaks: Array<[number, number, number, number, number]> = [
      [0.08, 0.46, 0.24, 18, 0.36],
      [0.29, 0.39, 0.25, -20, 0.42],
      [0.49, 0.44, 0.26, 16, 0.38],
      [0.70, 0.38, 0.26, -18, 0.44],
      [0.90, 0.45, 0.24, 15, 0.36],
    ];
    for (const [fx, fy, span, ro, sl] of midPeaks) {
      drawAlpinePeak(
        c,
        w * fx,
        baseY * fy,
        w * (fx - span * 0.55),
        w * (fx + span * 0.55),
        baseY,
        ro,
        '#1c3c68',
        '#0d2140',
        '#b8e6fa',
        '#2d5b8c',
        sl,
      );
    }

    // Bukit lereng salju belakang + jajaran pohon pinus bersalju lapisan 1
    c.fillStyle = '#204a72';
    c.beginPath();
    c.moveTo(-46, baseY);
    for (let x = -46; x <= w + 46; x += 64) {
      const hillY = baseY * 0.72 + Math.sin(x * 0.008) * 14 + Math.cos(x * 0.017) * 7;
      c.lineTo(x, hillY);
    }
    c.lineTo(w + 46, baseY);
    c.closePath();
    c.fill();

    for (let x = -34; x <= w + 34; x += 34) {
      const jitter = Math.sin(x * 0.37) * 8;
      const th = 42 + ((Math.abs(x * 13) % 24));
      drawSnowPineTree(c, x + jitter, baseY * 0.80, th, th * 0.56, '#10314a', '#1b4969', '#d2f4ff');
    }

    // Lereng pinus salju dekat (lebih gelap & pekat di balik kaca bawah)
    c.fillStyle = '#122f4b';
    c.beginPath();
    c.moveTo(-46, baseY);
    for (let x = -46; x <= w + 46; x += 52) {
      const hillY = baseY * 0.82 + Math.cos(x * 0.011 + 1.2) * 10;
      c.lineTo(x, hillY);
    }
    c.lineTo(w + 46, baseY);
    c.closePath();
    c.fill();

    for (let x = -28; x <= w + 32; x += 42) {
      const th = 54 + ((Math.abs(x * 19) % 28));
      drawSnowPineTree(c, x, baseY * 0.94, th, th * 0.58, '#0a2036', '#143854', '#e8fbff');
    }
  },

  // LAPISAN 3 (0.42x): Dinding sudut 2-titik batu kristal beku, 3 kubah kaca konservatori, relung takhta bola salju!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } =
      buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Dinding Kiri-Belakang serong (batu marmer kristal es)
    const lg = c.createLinearGradient(leftPts[0][0], leftPts[3][1], leftPts[1][0], leftPts[0][1]);
    lg.addColorStop(0, '#1e3c62');
    lg.addColorStop(0.5, '#2d5885');
    lg.addColorStop(1, '#3e73a2');
    drawPoly(c, leftPts, lg, ARENA_INK, 2.2);

    // 2. Dinding Kanan-Belakang serong (Dinding Takhta Baron Glacius - lebih dalam untuk kontras)
    const rg = c.createLinearGradient(rightPts[0][0], rightPts[3][1], rightPts[1][0], rightPts[0][1]);
    rg.addColorStop(0, '#152b4a');
    rg.addColorStop(0.55, '#1f406b');
    rg.addColorStop(1, '#2b5586');
    drawPoly(c, rightPts, rg, ARENA_INK, 2.2);

    // 3. Tekstur pasangan blok batu es perspektif pada kedua dinding
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      11,
      10,
      'rgba(14, 28, 52, 0.36)',
      'rgba(176, 232, 255, 0.11)',
      'rgba(10, 22, 46, 0.16)',
    );
    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      11,
      8,
      'rgba(10, 22, 44, 0.42)',
      'rgba(140, 212, 255, 0.09)',
      'rgba(8, 16, 36, 0.18)',
    );

    // 4. Wainscoting batu biru-es & lis perunggu antik di sepanjang dasar kedua dinding
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.14, 10, '#17304f', '#10223b', '#caa86a');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.14, 8, '#132642', '#0c1b30', '#bfa064');

    // Lis cornice besi-perunggu melingkar di puncak atas dinding
    fillWallQuad(c, leftWallPoint, 0, 1, 0.545, 0.595, '#3b332d', ARENA_INK, 2);
    fillWallQuad(c, leftWallPoint, 0, 1, 0.552, 0.566, '#caa76b', null);
    fillWallQuad(c, rightWallPoint, 0, 1, 0.545, 0.595, '#2f2925', ARENA_INK, 2);
    fillWallQuad(c, rightWallPoint, 0, 1, 0.552, 0.566, '#b8965d', null);

    // 5. Potong 3 Jendela Kubah Kaca Konservatori Victoria di dinding kiri-belakang!
    const winBays: Array<[number, number]> = [
      [0.255, 0.462],
      [0.502, 0.705],
      [0.742, 0.935],
    ];
    for (const [u0, u1] of winBays) {
      carvePerspectiveArchWindow(
        c,
        leftWallPoint,
        u0,
        u1,
        0.148,
        0.538,
        '#1b3656',
        '#5a4736',
        '#d9ba7c',
        '#7d6649',
        3,
        4,
        'left',
      );
      drawVictorianConservatoryArchOverlay(c, leftWallPoint, u0, u1, 0.148, 0.538);
    }

    // Jendela sempit lengkung tambahan di sisi jauh kanan takhta untuk rim light kutub
    carvePerspectiveArchWindow(
      c,
      rightWallPoint,
      0.545,
      0.665,
      0.16,
      0.50,
      '#152b48',
      '#4f3f30',
      '#caa86a',
      '#6d5840',
      2,
      3,
      'right',
    );

    // 6. RELUNG TAKHTA BOLA SALJU BARON GLACIUS (Dinding kanan u = 0.085..0.505)
    const aU0 = 0.085;
    const aU1 = 0.505;
    const aMid = (aU0 + aU1) * 0.5;
    const aVBot = 0.02;
    const aVSpring = 0.37;
    const aVPeak = 0.535;

    const pBL = rightWallPoint(aU0, aVBot);
    const pTL = rightWallPoint(aU0, aVSpring);
    const pPeak = rightWallPoint(aMid, aVPeak);
    const pTR = rightWallPoint(aU1, aVSpring);
    const pBR = rightWallPoint(aU1, aVBot);
    const cL = rightWallPoint(aU0 + 0.05, aVPeak - 0.02);
    const cR = rightWallPoint(aU1 - 0.05, aVPeak - 0.02);

    // Cekungan dalam relung takhta gelap kontras tinggi agar siluet Glacius menyala terang!
    const alcG = c.createRadialGradient(pPeak.x, (pPeak.y + pBL.y) * 0.56, 14, pPeak.x, (pPeak.y + pBL.y) * 0.56, 175);
    alcG.addColorStop(0, '#225285');
    alcG.addColorStop(0.55, '#122c4f');
    alcG.addColorStop(1, '#0a1932');
    c.save();
    c.beginPath();
    c.moveTo(pBL.x, pBL.y);
    c.lineTo(pTL.x, pTL.y);
    c.quadraticCurveTo(cL.x, cL.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR.x, cR.y, pTR.x, pTR.y);
    c.lineTo(pBR.x, pBR.y);
    c.closePath();
    c.fillStyle = alcG;
    c.fill();

    // Pola rusuk kubah kaca & Lambang Bunga Salju Agung 4-Harmonik di dalam relung
    c.clip();
    const crestCtr = rightWallPoint(aMid, 0.31);
    drawRadialGlow(c, crestCtr.x, crestCtr.y, 12, 118, 'rgba(130, 234, 255, 0.32)', 'rgba(130, 234, 255, 0)');
    c.strokeStyle = 'rgba(170, 234, 255, 0.30)';
    c.lineWidth = 2;
    for (let k = 1; k <= 3; k++) {
      c.beginPath();
      c.ellipse(crestCtr.x, crestCtr.y, 26 * k, 32 * k, 0, 0, Math.PI * 2);
      c.stroke();
    }
    drawSnowflake2D(c, crestCtr.x, crestCtr.y, 58, 0.12, 'rgba(180, 240, 255, 0.42)', 2.4);

    // Rusuk kubah perunggu melengkung di atap relung
    c.strokeStyle = 'rgba(202, 168, 106, 0.45)';
    c.lineWidth = 2;
    for (const uf of [0.22, 0.5, 0.78]) {
      const pu = aU0 + (aU1 - aU0) * uf;
      const pTopR = rightWallPoint(pu, aVPeak);
      const pBotR = rightWallPoint(pu, aVBot);
      c.beginPath();
      c.moveTo(pBotR.x, pBotR.y);
      c.lineTo(pTopR.x, pTopR.y);
      c.stroke();
    }
    c.restore();

    // Bingkai lengkung perunggu antik berukir mengelilingi relung takhta
    c.save();
    c.beginPath();
    c.moveTo(pBL.x, pBL.y);
    c.lineTo(pTL.x, pTL.y);
    c.quadraticCurveTo(cL.x, cL.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR.x, cR.y, pTR.x, pTR.y);
    c.lineTo(pBR.x, pBR.y);
    c.strokeStyle = '#634f3b';
    c.lineWidth = 11;
    c.lineJoin = 'round';
    c.stroke();
    c.strokeStyle = '#e0c080';
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.stroke();

    // Medali keping salju mahkota di puncak lengkung relung
    drawPoly(
      c,
      [
        [pPeak.x, pPeak.y - 22],
        [pPeak.x + 17, pPeak.y],
        [pPeak.x, pPeak.y + 18],
        [pPeak.x - 17, pPeak.y],
      ],
      '#d9b97a',
      ARENA_INK,
      2,
    );
    drawSnowflake2D(c, pPeak.x, pPeak.y - 2, 10, 0, '#eefdff', 1.5);
    c.restore();

    // Sambungan pilaster sudut 2-dinding
    drawCornerSeamPilaster(c, cornerBot, cornerTop, 22, '#4a6f98', '#1d395c', '#c8a86e');
  },

  // LAPISAN 4 (0.20x): Pilar 3D es-perunggu berdiri bebas, kristal raksasa, plinth bola salju, chandelier kristal, panji!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Rusuk besi tempa kerawang bunga salju melengkung antar pilar konservatori
    const archSpanUs: Array<[number, number]> = [
      [0.24, 0.48],
      [0.48, 0.72],
      [0.72, 0.97],
    ];
    c.save();
    for (const [u0, u1] of archSpanUs) {
      const pL = leftWallPoint(u0, 0.50);
      const pR = leftWallPoint(u1, 0.50);
      const pMid = leftWallPoint((u0 + u1) * 0.5, 0.56);
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(pL.x, pL.y);
      c.quadraticCurveTo(pMid.x, pMid.y, pR.x, pR.y);
      c.stroke();
      c.strokeStyle = '#c4a36a';
      c.lineWidth = 2.6;
      c.stroke();
      // Hiasan bunga salju kerawang besi tempa di pangkal spandrel
      drawSnowflake2D(c, pL.x + 22, pL.y + 16, 10, 0.15, '#c4a36a', 1.4);
    }
    c.restore();

    // 2. Pilar 3D Es Glasial & Perunggu Antik Berdiri Bebas di depan dinding!
    const leftPillars: Array<{ u: number; wF: number; wS: number }> = [
      { u: 0.24, wF: 36, wS: 16 },
      { u: 0.482, wF: 30, wS: 14 },
      { u: 0.722, wF: 26, wS: 12 },
      { u: 0.975, wF: 24, wS: 11 },
    ];
    for (const p of leftPillars) {
      const top = leftWallPoint(p.u, 0.585);
      const bot = leftWallPoint(p.u, 0.0);
      drawFreestanding3DPillar(
        c,
        bot.x,
        top.y,
        bot.y + 6,
        p.wF,
        p.wS,
        1,
        '#9dddf8',
        '#4c88b8',
        '#254d78',
        '#cfa968',
        true,
      );
      // Cincin kerah perunggu paku keling di tengah pilar
      const midY = (top.y + bot.y) * 0.52;
      c.fillStyle = '#c8a566';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(bot.x - p.wF * 0.5 - 3, midY - 6, p.wF + p.wS + 6, 12, 3);
      c.fill();
      c.stroke();
    }

    // Pilar 3D Pengapit Relung Takhta Baron Glacius di dinding kanan
    const rightPillars: Array<{ u: number; wF: number; wS: number; side: 1 | -1 }> = [
      { u: 0.075, wF: 26, wS: 12, side: -1 },
      { u: 0.515, wF: 32, wS: 15, side: -1 },
    ];
    for (const p of rightPillars) {
      const top = rightWallPoint(p.u, 0.585);
      const bot = rightWallPoint(p.u, 0.0);
      drawFreestanding3DPillar(
        c,
        bot.x,
        top.y,
        bot.y + 6,
        p.wF,
        p.wS,
        p.side,
        '#a6e3fc',
        '#4e8bc0',
        '#234a74',
        '#dab775',
        true,
      );
    }

    // 3. Panji Heraldik Biru-Es & Perak tergantung anggun di pilar
    const b1 = leftWallPoint(0.482, 0.47);
    const b2 = leftWallPoint(0.722, 0.47);
    const b3 = rightWallPoint(0.075, 0.47);
    const b4 = rightWallPoint(0.515, 0.47);
    drawBannerFlag(c, b1.x, b1.y, 34, 96, '#235e94', '#123159', '#d2f6ff', 'snowflake');
    drawBannerFlag(c, b2.x, b2.y, 30, 86, '#235e94', '#123159', '#d2f6ff', 'snowflake');
    drawBannerFlag(c, b3.x, b3.y, 30, 88, '#1b4b7c', '#0e284b', '#e6c982', 'snowflake');
    drawBannerFlag(c, b4.x, b4.y, 34, 94, '#1b4b7c', '#0e284b', '#e6c982', 'snowflake');

    // 4. Gugus Kristal Es Menjulang di kaki pilar & mengapit takhta
    const cP1 = leftWallPoint(0.24, 0.0);
    const cP2 = leftWallPoint(0.722, 0.0);
    const cP3 = rightWallPoint(0.06, 0.0);
    const cP4 = rightWallPoint(0.525, 0.0);
    drawFacetedCrystalCluster(c, cP1.x + 26, cP1.y + 4, 0.72, '#d8faff', '#74d6f7', '#2b7bb0', 'rgba(130, 238, 255, 0.34)');
    drawFacetedCrystalCluster(c, cP2.x - 14, cP2.y + 3, 0.56, '#d8faff', '#74d6f7', '#2b7bb0', 'rgba(130, 238, 255, 0.30)');
    drawFacetedCrystalCluster(c, cP3.x + 14, cP3.y + 4, 0.68, '#e2fcff', '#7ee0ff', '#2d7fb8', 'rgba(130, 238, 255, 0.38)');
    drawFacetedCrystalCluster(c, cP4.x + 18, cP4.y + 5, 0.78, '#e2fcff', '#7ee0ff', '#2d7fb8', 'rgba(130, 238, 255, 0.38)');

    // 5. Pedestal Perunggu Antik dengan Bola Salju Miniatur Bercahaya!
    const pl1 = leftWallPoint(0.482, 0.0);
    const pl2 = leftWallPoint(0.945, 0.0);
    drawBronzeSnowGlobePlinth(c, pl1.x + 12, pl1.y + 6, 0.86);
    drawBronzeSnowGlobePlinth(c, pl2.x - 24, pl2.y + 5, 0.72);

    // 6. Chandelier Kristal Embun Es gantung di ruang tengah-atas
    const ch1 = leftWallPoint(0.36, 0.57);
    const ch2 = leftWallPoint(0.61, 0.57);
    drawCrystalFrostChandelier(c, ch1.x, -8, Math.max(44, ch1.y + 34), 0.92);
    drawCrystalFrostChandelier(c, ch2.x, -8, Math.max(40, ch2.y + 30), 0.78);
  },

  // LAPISAN 5 (0.00x TERKUNCI!): Lantai cermin es glasial, pantulan aurora jendela, mandala salju, gundukan salju & podium bola salju!
  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      ELPONCHO_CORNER_WX,
      '#17365e',
      '#245687',
      '#3d7eb0',
      'rgba(186, 238, 255, 0.22)',
      '#3a312c',
      '#d8b878',
      16,
      9,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Pantulan Aurora & Cahaya Jendela Kubah transparan di atas lantai es cermin!
    const reflectWindows: Array<[number, number, string]> = [
      [0.27, 0.45, 'rgba(96, 246, 218, 0.22)'],
      [0.51, 0.69, 'rgba(132, 228, 255, 0.24)'],
      [0.75, 0.92, 'rgba(154, 186, 255, 0.20)'],
    ];
    c.save();
    for (const [u0, u1, tint] of reflectWindows) {
      const p0 = leftWallPoint(u0, 0);
      const p1 = leftWallPoint(u1, 0);
      const p2x = p1.x + 150;
      const p2y = p1.y + 155;
      const p3x = p0.x + 120;
      const p3y = p0.y + 185;
      const rg = c.createLinearGradient(p0.x, p0.y, (p2x + p3x) * 0.5, (p2y + p3y) * 0.5);
      rg.addColorStop(0, tint);
      rg.addColorStop(0.55, 'rgba(184, 246, 255, 0.14)');
      rg.addColorStop(1, 'rgba(140, 220, 255, 0)');
      drawPoly(
        c,
        [
          [p0.x, p0.y + 4],
          [p1.x, p1.y + 4],
          [p2x, p2y],
          [p3x, p3y],
        ],
        rg,
        null,
      );
      // Garis bayangan tipis kisi-kisi kaca terpantul di permukaan es
      c.strokeStyle = 'rgba(18, 44, 78, 0.18)';
      c.lineWidth = 2;
      const mTopX = (p0.x + p1.x) * 0.5;
      const mTopY = (p0.y + p1.y) * 0.5 + 4;
      const mBotX = (p2x + p3x) * 0.5;
      const mBotY = (p2y + p3y) * 0.5;
      c.beginPath();
      c.moveTo(mTopX, mTopY);
      c.lineTo(mBotX, mBotY);
      c.stroke();
    }
    c.restore();

    // 2. Mandala Bunga Salju 6-Penjuru terukir di lantai tengah dalam perspektif 3D sejati!
    const mCx = 35;
    const mCz = 405;
    const outerRing = projectFloorEllipse(cam, mCx, 0, mCz, 285, 165, 42);
    const innerRing = projectFloorEllipse(cam, mCx, 0, mCz, 242, 140, 42);
    const coreRing = projectFloorEllipse(cam, mCx, 0, mCz, 92, 54, 30);

    drawPoly(c, outerRing, 'rgba(148, 232, 255, 0.12)', 'rgba(218, 248, 255, 0.52)', 2.4);
    drawPoly(c, innerRing, null, 'rgba(206, 174, 112, 0.55)', 1.8);
    drawPoly(c, coreRing, 'rgba(184, 244, 255, 0.16)', 'rgba(232, 252, 255, 0.62)', 2.0);

    c.save();
    c.strokeStyle = 'rgba(224, 250, 255, 0.56)';
    c.lineWidth = 2.2;
    const mCenter = cam.proj(mCx, 0, mCz);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.18;
      const pTip = cam.proj(mCx + Math.cos(a) * 238, 0, mCz + Math.sin(a) * 138);
      c.beginPath();
      c.moveTo(mCenter.x, mCenter.y);
      c.lineTo(pTip.x, pTip.y);
      c.stroke();

      // Cabang chevron kristal perspektif di lantai
      const pMid = cam.proj(mCx + Math.cos(a) * 155, 0, mCz + Math.sin(a) * 90);
      const pB1 = cam.proj(mCx + Math.cos(a + 0.36) * 204, 0, mCz + Math.sin(a + 0.36) * 118);
      const pB2 = cam.proj(mCx + Math.cos(a - 0.36) * 204, 0, mCz + Math.sin(a - 0.36) * 118);
      c.beginPath();
      c.moveTo(pB1.x, pB1.y);
      c.lineTo(pMid.x, pMid.y);
      c.lineTo(pB2.x, pB2.y);
      c.stroke();
    }
    c.restore();

    // 3. Gundukan Salju Lembut Terpahat sepanjang lis baseboard kiri & kanan
    const drawSnowdriftChain = (wallPt: WallPtFn, uStart: number, uEnd: number, bumps: number) => {
      c.save();
      const pStart = wallPt(uStart, 0);
      const pEnd = wallPt(uEnd, 0);
      c.beginPath();
      c.moveTo(pStart.x, pStart.y + 4);
      for (let i = 0; i <= bumps; i++) {
        const f = i / bumps;
        const u = uStart + (uEnd - uStart) * f;
        const p = wallPt(u, 0);
        const swell = Math.sin(f * Math.PI * bumps * 0.5) * 10 + 12;
        if (i === 0) c.lineTo(p.x, p.y - 3);
        else {
          const uPrev = uStart + (uEnd - uStart) * ((i - 0.5) / bumps);
          const pMid = wallPt(uPrev, 0);
          c.quadraticCurveTo(pMid.x, pMid.y - swell * 0.55, p.x, p.y + 1);
        }
      }
      c.lineTo(pEnd.x, pEnd.y + 14);
      for (let i = bumps; i >= 0; i--) {
        const f = i / bumps;
        const u = uStart + (uEnd - uStart) * f;
        const p = wallPt(u, 0);
        const spread = 12 + (i % 2) * 8;
        c.lineTo(p.x, p.y + spread);
      }
      c.closePath();
      const sg = c.createLinearGradient(0, pEnd.y - 10, 0, pStart.y + 22);
      sg.addColorStop(0, '#f4fdff');
      sg.addColorStop(0.65, '#c6ecfb');
      sg.addColorStop(1, '#7ab7db');
      c.fillStyle = sg;
      c.fill();
      c.strokeStyle = 'rgba(32, 68, 108, 0.45)';
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    };
    drawSnowdriftChain(leftWallPoint, 0.20, 0.99, 7);
    drawSnowdriftChain(rightWallPoint, 0.01, 0.68, 5);

    // 4. Gugus Kristal Es di sudut dalam ruangan & tepi lantai
    const cornerFloor = cam.proj(292, 0, 830);
    drawFacetedCrystalCluster(c, cornerFloor.x - 10, cornerFloor.y + 8, 0.66, '#e8fdff', '#8ae6ff', '#3184bd', 'rgba(140, 240, 255, 0.34)');

    // 5. PODIUM 2-TINGKAT PERUNGGU ANTIK & KRISTAL BOLA SALJU BARON GLACIUS (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      195,
      108,
      36,
      '#dcfbff',
      '#69b8e2',
      '#5b4836',
      '#e4c480',
      'rgba(128, 236, 255, 0.44)',
    );

    // Detail tambahan paku keling perunggu, plakat kunci putar & bunga salju di atas podium Glacius
    const topC = cam.proj(505, 36, 650);
    const rimR = cam.proj(505 + 172, 36, 650);
    const daisRx = Math.abs(rimR.x - topC.x);
    drawSnowflake2D(c, topC.x, topC.y, daisRx * 0.42, 0.08, 'rgba(255, 255, 255, 0.72)', 2.0);
    // Paku keling emas melingkar di dinding podium bawah
    c.fillStyle = '#f4d998';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.1;
    for (let k = -3; k <= 3; k++) {
      const rx = topC.x + k * (daisRx * 0.28);
      const ry = topC.y + 24 + Math.cos(k * 0.42) * 8;
      c.beginPath();
      c.arc(rx, ry, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    // Kristal es kecil mengapit alas kanan & kiri podium
    drawFacetedCrystalSpire(c, topC.x - daisRx * 1.14, topC.y + 32, 18, 46, -0.28, '#e6fdff', '#82e2ff', '#2c7eb6', 'rgba(140, 242, 255, 0.3)');
    drawFacetedCrystalSpire(c, topC.x + daisRx * 1.12, topC.y + 30, 20, 52, 0.26, '#e6fdff', '#82e2ff', '#2c7eb6', 'rgba(140, 242, 255, 0.3)');
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Rusuk kubah perunggu atas & gugus es stalaktit berkilau di sudut atas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    const h = cam.height;
    const beamH = Math.max(24, h * 0.044);

    // Balok rusuk kubah perunggu antik di sepanjang tepi atas
    const bg = c.createLinearGradient(0, -12, 0, beamH);
    bg.addColorStop(0, '#1f1918');
    bg.addColorStop(0.6, '#46372b');
    bg.addColorStop(1, '#7a6244');
    c.fillStyle = bg;
    c.fillRect(-28, -12, w + 56, beamH + 12);

    // Garis trim emas & paku keling
    c.strokeStyle = '#d8b777';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-28, beamH - 3);
    c.lineTo(w + 28, beamH - 3);
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-28, beamH);
    c.lineTo(w + 28, beamH);
    c.stroke();

    // Lengkung rusuk kubah perunggu sudut kiri-atas & kanan-atas (AMAN dari Dedot, Boss & HUD!)
    const drawCornerRib = (side: 'left' | 'right') => {
      const sx = side === 'left' ? -28 : w + 28;
      const dir = side === 'left' ? 1 : -1;
      const spanX = w * 0.17;
      const spanY = h * 0.21;

      c.save();
      c.beginPath();
      c.moveTo(sx, -12);
      c.lineTo(sx + dir * (spanX + 28), -12);
      c.lineTo(sx + dir * (spanX + 28), beamH);
      c.quadraticCurveTo(sx + dir * (spanX * 0.38), beamH + spanY * 0.22, sx + dir * 24, beamH + spanY);
      c.lineTo(sx, beamH + spanY);
      c.closePath();
      c.fillStyle = '#332822';
      c.fill();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2.8;
      c.stroke();

      // Kerawang bunga salju perunggu di sudut gusset
      drawSnowflake2D(c, sx + dir * (spanX * 0.36), beamH + spanY * 0.22, 16, 0.2, '#c8a66a', 1.7);
      c.restore();
    };
    drawCornerRib('left');
    drawCornerRib('right');

    // Gugus es stalaktit (icicles) berkilau tergantung dari balok atap & sudut atas
    const iciclePos: Array<[number, number, number, number]> = [
      // Sudut kiri atas
      [w * 0.015, beamH + h * 0.14, 15, 58],
      [w * 0.036, beamH + h * 0.10, 12, 46],
      [w * 0.062, beamH + h * 0.06, 16, 66],
      [w * 0.095, beamH + h * 0.03, 11, 42],
      [w * 0.132, beamH + h * 0.01, 14, 52],
      [w * 0.168, beamH, 10, 34],
      // Tepi atas ringan (sangat tipis agar HUD atas 100% bersih)
      [w * 0.25, beamH, 9, 24],
      [w * 0.40, beamH, 8, 20],
      [w * 0.62, beamH, 9, 22],
      [w * 0.77, beamH, 10, 26],
      // Sudut kanan atas
      [w * 0.845, beamH, 11, 38],
      [w * 0.882, beamH + h * 0.015, 14, 54],
      [w * 0.916, beamH + h * 0.045, 12, 48],
      [w * 0.948, beamH + h * 0.085, 16, 68],
      [w * 0.978, beamH + h * 0.13, 14, 56],
    ];
    for (const [ix, iy, iw, ih] of iciclePos) {
      drawPoly(
        c,
        [
          [ix - iw * 0.5, iy - 2],
          [ix, iy - 2],
          [ix, iy + ih],
        ],
        '#d6f9ff',
        null,
      );
      drawPoly(
        c,
        [
          [ix, iy - 2],
          [ix + iw * 0.5, iy - 2],
          [ix, iy + ih],
        ],
        '#72c8ee',
        null,
      );
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(ix - iw * 0.5, iy - 2);
      c.lineTo(ix, iy + ih);
      c.lineTo(ix + iw * 0.5, iy - 2);
      c.stroke();
      c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(ix - iw * 0.14, iy + 2);
      c.lineTo(ix - 0.5, iy + ih * 0.72);
      c.stroke();
    }
  },

  // LAPISAN DINAMIS 60 FPS: Sorotan panggung Glacius + tirai aurora mengalir + badai salju bola salju + kilau kristal!
  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const w = cam.width;
    const h = cam.height;

    // 1. Sorotan Panggung Teater Dingin memandikan Baron Glacius
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(148, 240, 255, 0.28)',
      'rgba(110, 224, 255, 0.02)',
      'rgba(156, 244, 255, 0.28)',
      animT,
      reduceMotion,
    );

    // 2. Tirai Cahaya Aurora Zamrud-Sian berombak lembut masuk dari 3 jendela kubah
    const { leftWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);
    c.save();
    for (let i = 0; i < 3; i++) {
      const uMid = 0.36 + i * 0.24;
      const pWin = leftWallPoint(uMid, 0.36);
      const sway = Math.sin(animT * 1.15 + i * 1.7) * 26;
      const pulse = 0.12 + 0.06 * Math.sin(animT * 1.8 + i * 2.1);
      const colTop =
        i === 0
          ? `rgba(68, 248, 212, ${pulse.toFixed(3)})`
          : i === 1
            ? `rgba(118, 236, 255, ${pulse.toFixed(3)})`
            : `rgba(146, 184, 255, ${pulse.toFixed(3)})`;
      drawGodRay(
        c,
        pWin.x - px * 20 + sway * 0.3,
        pWin.y - 36,
        92,
        pWin.x + 128 - px * 10 + sway,
        cam.floorHorizonY + 135,
        196,
        colTop,
        'rgba(100, 232, 255, 0)',
      );
    }
    c.restore();

    // 3. Salju Pusaran Bola Salju (4-Harmonic gentle swirl + kristal keping salju berputar!)
    c.save();
    for (let i = 0; i < 32; i++) {
      const seed = i * 37.91;
      const fallSpeed = 0.028 + (i % 5) * 0.011;
      const yNorm = ((seed * 0.013 + animT * fallSpeed) % 1 + 1) % 1;
      const swirl =
        Math.sin(animT * 1.3 + seed) * 24 +
        Math.cos(animT * 2.4 + seed * 0.7) * 10;
      const x = (((seed * 71.3) % w) + swirl - px * 16 + w) % w;
      const y = yNorm * h * 0.78;
      const alpha = 0.38 + 0.42 * (0.5 + 0.5 * Math.sin(animT * 2.6 + seed));
      c.globalAlpha = alpha;
      if (i % 4 === 0) {
        drawSnowflake2D(c, x, y, 4.8 + (i % 3) * 1.6, animT * 0.9 + seed, '#eefdff', 1.1);
      } else {
        c.fillStyle = '#f2fdff';
        c.beginPath();
        c.arc(x, y, 1.7 + (i % 3) * 0.85, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();

    // 4. Kilau Berkelip Tajam di ujung kristal es & refleksi lantai
    const glintPts: Array<[number, number]> = [
      [w * 0.14, h * 0.12],
      [w * 0.36, cam.floorHorizonY + 26],
      [w * 0.62, cam.floorHorizonY + 42],
      [cam.bossX - 118, cam.bossFloorY - 26],
      [cam.bossX + 114, cam.bossFloorY - 18],
      [w * 0.93, h * 0.14],
    ];
    c.save();
    for (let i = 0; i < glintPts.length; i++) {
      const wave = Math.max(0, Math.sin(animT * 2.9 + i * 1.55));
      if (wave < 0.25) continue;
      c.globalAlpha = wave * 0.88;
      drawStar4(c, glintPts[i][0] - px * 8, glintPts[i][1], 5 + wave * 6, '#ffffff');
    }
    c.restore();
  },
};

// ============================================================================
// ISTANA 2: SORAIA VOSH (ode_swarm) - PAVILIUN MAPLE & ISTANA MATRYOSHKA VOSH
// ============================================================================

function drawRussianOnionDomeSpire(
  c: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  stripeA: string,
  stripeB: string,
  wallCol: string,
): void {
  c.save();
  c.translate(cx, baseY);
  c.scale(scale, scale);

  // Menara drum putih-krim dengan lengkung kokoshnik kecil
  drawPoly(
    c,
    [
      [-24, 0],
      [24, 0],
      [22, -62],
      [-22, -62],
    ],
    wallCol,
    ARENA_INK,
    1.8,
  );
  // Jendela sempit menyala hangat di badan menara
  c.fillStyle = '#ffdc78';
  for (const wx of [-10, 0, 10]) {
    c.beginPath();
    c.roundRect(wx - 2.5, -42, 5, 14, 2.5);
    c.fill();
  }

  // Barisan gable kokoshnik di bahu menara
  c.fillStyle = '#d9483b';
  c.strokeStyle = '#f5cb62';
  c.lineWidth = 1.4;
  for (const gx of [-15, 0, 15]) {
    c.beginPath();
    c.moveTo(gx - 8, -62);
    c.quadraticCurveTo(gx, -76, gx + 8, -62);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Kubah bawang Rusia bergaris spiral emas-merah!
  const traceDome = () => {
    c.beginPath();
    c.moveTo(-16, -68);
    c.bezierCurveTo(-34, -84, -26, -110, 0, -132);
    c.bezierCurveTo(26, -110, 34, -84, 16, -68);
    c.closePath();
  };
  traceDome();
  c.fillStyle = stripeA;
  c.fill();

  c.save();
  traceDome();
  c.clip();
  // Garis belang melengkung emas khas Katedral St. Basil / cerita rakyat Rusia
  c.strokeStyle = stripeB;
  c.lineWidth = 6.5;
  for (let s = -2; s <= 2; s++) {
    c.beginPath();
    c.moveTo(s * 12, -66);
    c.quadraticCurveTo(s * 20 + 6, -96, 0, -134);
    c.stroke();
  }
  c.restore();

  traceDome();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.9;
  c.stroke();

  // Puncak menara emas & bintang
  c.strokeStyle = '#ffdc70';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(0, -132);
  c.lineTo(0, -152);
  c.stroke();
  drawStar4(c, 0, -154, 6.5, '#ffe892');
  c.restore();
}

/**
 * Memotong jendela ogee Kokoshnik Rusia berlekuk pada dinding miring (destination-out)
 * lengkap dengan reveal kayu 3D, kisi belah ketupat emas & mahkota ukiran kokoshnik!
 */
function carveKokoshnikOgeeWindow(
  c: CanvasRenderingContext2D,
  wallPt: WallPtFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
): void {
  const uMid = (u0 + u1) * 0.5;
  const spanU = u1 - u0;
  const spanV = vTop - vBot;
  const shoulderV = vBot + spanV * 0.64;
  const scallopV = vBot + spanV * 0.80;

  const traceKokoshnik = (du = 0, dv = 0) => {
    const pBL = wallPt(u0 + du, vBot + dv);
    const pSL = wallPt(u0 + du, shoulderV + dv);
    const pScL = wallPt(u0 + spanU * 0.24 + du, scallopV + dv);
    const pPeak = wallPt(uMid + du, vTop + dv);
    const pScR = wallPt(u1 - spanU * 0.24 + du, scallopV + dv);
    const pSR = wallPt(u1 + du, shoulderV + dv);
    const pBR = wallPt(u1 + du, vBot + dv);

    const cL1 = wallPt(u0 + spanU * 0.04 + du, scallopV + dv);
    const cL2 = wallPt(uMid - spanU * 0.06 + du, vTop - spanV * 0.08 + dv);
    const cR1 = wallPt(uMid + spanU * 0.06 + du, vTop - spanV * 0.08 + dv);
    const cR2 = wallPt(u1 - spanU * 0.04 + du, scallopV + dv);

    c.beginPath();
    c.moveTo(pBL.x, pBL.y);
    c.lineTo(pSL.x, pSL.y);
    c.quadraticCurveTo(cL1.x, cL1.y, pScL.x, pScL.y);
    c.quadraticCurveTo(cL2.x, cL2.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR1.x, cR1.y, pScR.x, pScR.y);
    c.quadraticCurveTo(cR2.x, cR2.y, pSR.x, pSR.y);
    c.lineTo(pBR.x, pBR.y);
    c.closePath();
  };

  // 1. Potong tembus ke lapisan hutan maple & kubah bawang
  c.save();
  c.globalCompositeOperation = 'destination-out';
  traceKokoshnik();
  c.fillStyle = '#000000';
  c.fill();
  c.restore();

  // 2. Ketebalan dinding kayu 3D (reveal kiri) & kisi-kisi kaca emas bergaya Rusia
  c.save();
  traceKokoshnik();
  c.clip();

  const du = spanU * 0.085;
  const r0 = wallPt(u0, vBot);
  const r1 = wallPt(u0, vTop + 0.03);
  const r2 = wallPt(u0 + du, vTop + 0.03);
  const r3 = wallPt(u0 + du, vBot);
  drawPoly(
    c,
    [
      [r0.x, r0.y],
      [r1.x, r1.y],
      [r2.x, r2.y],
      [r3.x, r3.y],
    ],
    '#341114',
    ARENA_INK,
    1.6,
  );

  // Kisi emas vertikal & lengkung belah ketupat atas
  c.strokeStyle = '#d9a444';
  c.lineWidth = 2.4;
  const pMidB = wallPt(uMid, vBot);
  const pMidT = wallPt(uMid, vTop);
  c.beginPath();
  c.moveTo(pMidB.x, pMidB.y);
  c.lineTo(pMidT.x, pMidT.y);
  c.stroke();

  for (const vf of [0.30, 0.62]) {
    const a = wallPt(u0, vBot + spanV * vf);
    const b = wallPt(u1, vBot + spanV * vf);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  // Kisi diagonal berlian di bagian lengkung atas
  const pUL = wallPt(u0, shoulderV);
  const pUR = wallPt(u1, shoulderV);
  const pTM = wallPt(uMid, vTop - spanV * 0.04);
  const pBM = wallPt(uMid, vBot + spanV * 0.30);
  c.strokeStyle = 'rgba(245, 200, 96, 0.72)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(pUL.x, pUL.y);
  c.lineTo(pTM.x, pTM.y);
  c.lineTo(pUR.x, pUR.y);
  c.lineTo(pBM.x, pBM.y);
  c.closePath();
  c.stroke();

  // Kilau kaca hangat keemasan
  const g0 = wallPt(u0, vBot + spanV * 0.25);
  const g1 = wallPt(u0 + spanU * 0.55, vTop);
  const g2 = wallPt(u0 + spanU * 0.78, vTop);
  const g3 = wallPt(u0, vBot + spanV * 0.48);
  drawPoly(
    c,
    [
      [g0.x, g0.y],
      [g1.x, g1.y],
      [g2.x, g2.y],
      [g3.x, g3.y],
    ],
    'rgba(255, 236, 178, 0.13)',
    null,
  );
  c.restore();

  // 3. Bingkai ukir vermilion & emas + gable kokoshnik mahkota di atas jendela
  c.save();
  traceKokoshnik();
  c.strokeStyle = '#9c2228';
  c.lineWidth = 9.5;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = '#f5ca5c';
  c.lineWidth = 2.8;
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.1;
  c.stroke();

  // Puncak finial emas di ujung ogee
  const pPeak = wallPt(uMid, vTop);
  drawStar4(c, pPeak.x, pPeak.y - 7, 8, '#ffe07d');

  // Ambang jendela kayu mahoni berukir emas
  const sL = wallPt(u0 - 0.014, vBot);
  const sR = wallPt(u1 + 0.014, vBot);
  const sLb = wallPt(u0 - 0.014, vBot - 0.032);
  const sRb = wallPt(u1 + 0.014, vBot - 0.032);
  drawPoly(
    c,
    [
      [sL.x, sL.y],
      [sR.x, sR.y],
      [sRb.x, sRb.y],
      [sLb.x, sLb.y],
    ],
    '#5e1f1c',
    ARENA_INK,
    2.1,
  );
  c.strokeStyle = '#f2c65a';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(sL.x, sL.y + 1);
  c.lineTo(sR.x, sR.y + 1);
  c.stroke();
  c.restore();
}

function drawTwistedGoldenBirchColumn(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  botY: number,
  wFront: number,
  wSide: number,
  sideDir: 1 | -1,
): void {
  drawFreestanding3DPillar(
    c,
    x,
    topY,
    botY,
    wFront,
    wSide,
    sideDir,
    '#f4cf7a',
    '#b87832',
    '#6b3a1c',
    '#b82632',
    false,
  );

  // Ukiran spiral barber-pole birch emas & pita merah pernis di batang kolom!
  const h = botY - topY;
  const turns = Math.max(5, Math.floor(h / 34));
  c.save();
  c.beginPath();
  c.rect(x - wFront * 0.5 + 1, topY + 24, wFront - 2, h - 44);
  c.clip();

  for (let i = -1; i <= turns; i++) {
    const sy = topY + 24 + i * 32;
    c.fillStyle = i % 2 === 0 ? 'rgba(166, 30, 40, 0.56)' : 'rgba(255, 240, 186, 0.42)';
    c.beginPath();
    c.moveTo(x - wFront * 0.55, sy);
    c.lineTo(x + wFront * 0.55, sy + 18);
    c.lineTo(x + wFront * 0.55, sy + 28);
    c.lineTo(x - wFront * 0.55, sy + 10);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Cincin ukir emas & merah di atas dan bawah batang
  for (const ry of [topY + 24, botY - 24]) {
    c.fillStyle = '#f5ca5c';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(x - wFront * 0.5 - 3, ry - 4, wFront + 6, 8, 3);
    c.fill();
    c.stroke();
  }
}

/**
 * Lemari pajangan kayu pernis Rusia bertingkat 3D yang penuh sesak dengan
 * barisan boneka Matryoshka susun lukis tangan!
 */
function drawMatryoshkaDisplayCabinet(
  c: CanvasRenderingContext2D,
  x: number,
  botY: number,
  w: number,
  h: number,
  depthSide: number,
  sideDir: 1 | -1,
): void {
  const topY = botY - h;
  c.save();

  // Bayangan jatuh lemari ke dinding belakang
  c.fillStyle = 'rgba(18, 5, 14, 0.38)';
  c.fillRect(x + (sideDir === 1 ? 8 : -depthSide - 12), topY + 6, w + depthSide, h);

  // Sisi samping 3D lemari pernis
  const sx = sideDir === 1 ? x + w * 0.5 : x - w * 0.5 - depthSide;
  c.fillStyle = '#381016';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.1;
  c.fillRect(sx, topY, depthSide, h);
  c.strokeRect(sx, topY, depthSide, h);

  // Badan utama bingkai kayu mahoni pernis
  c.fillStyle = '#631c20';
  c.fillRect(x - w * 0.5, topY, w, h);
  c.strokeRect(x - w * 0.5, topY, w, h);

  // Ruang rak gelap di dalam lemari
  const pad = Math.max(5, w * 0.08);
  c.fillStyle = '#24090e';
  c.fillRect(x - w * 0.5 + pad, topY + pad * 1.4, w - pad * 2, h - pad * 3.2);

  // Mahkota lengkung kokoshnik kecil di atas lemari
  c.fillStyle = '#8e2228';
  c.beginPath();
  c.moveTo(x - w * 0.56, topY + 2);
  c.quadraticCurveTo(x, topY - 22, x + w * 0.56, topY + 2);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = '#f5ca5c';
  c.lineWidth = 1.6;
  c.stroke();
  drawStar4(c, x, topY - 8, 5, '#ffe07d');

  // 3 Rak kayu berisi 12 boneka Matryoshka beraneka ukuran & warna!
  const palettes: Array<[string, string, string]> = [
    ['#d93444', '#f7c948', '#fff4d8'],
    ['#2a6cb8', '#e8523e', '#ffebc2'],
    ['#2e8c58', '#f5b83d', '#fff5dc'],
    ['#9c3078', '#f2cf62', '#ffe8cf'],
    ['#e0682c', '#2c7e8c', '#fff3d2'],
  ];

  const shelfCount = 3;
  const innerTop = topY + pad * 1.6;
  const innerH = h - pad * 3.4;
  for (let s = 0; s < shelfCount; s++) {
    const sy = innerTop + ((s + 1) / shelfCount) * innerH;
    // Papan rak kayu berlis emas
    c.fillStyle = '#7c2824';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.fillRect(x - w * 0.5 + pad - 1, sy - 4, w - pad * 2 + 2, 6);
    c.strokeRect(x - w * 0.5 + pad - 1, sy - 4, w - pad * 2 + 2, 6);

    const dollsOnShelf = s === 0 ? 3 : 4;
    const shelfHeadroom = innerH / shelfCount - 8;
    for (let d = 0; d < dollsOnShelf; d++) {
      const f = (d + 0.5) / dollsOnShelf;
      const dx = x - w * 0.5 + pad + 4 + f * (w - pad * 2 - 8);
      // Ukuran graduasi khas boneka susun (besar -> kecil)
      const sizeScale = 0.94 - d * 0.14 - (s === 2 ? 0.08 : 0);
      const dh = Math.max(15, shelfHeadroom * sizeScale);
      const pal = palettes[(s * 3 + d) % palettes.length];
      drawMatryoshkaDoll(c, dx, sy - 4, dh, pal[0], pal[1], pal[2], '#f5ca5c', 0);
    }
  }

  // Lis trim emas di tepi lemari
  c.strokeStyle = '#f2c458';
  c.lineWidth = 1.8;
  c.strokeRect(x - w * 0.5 + 2.5, topY + 2.5, w - 5, h - 5);
  c.restore();
}

function drawGildedFolkLantern(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  chainLen: number,
  scale: number,
  swayRad: number,
): void {
  drawHangingLantern(
    c,
    x,
    topY,
    chainLen,
    scale,
    '#b82a2e',
    'rgba(255, 206, 98, 0.52)',
    swayRad,
  );
  // Tambahan rumbai sutra merah & cincin emas Rusia di bawah lentera
  c.save();
  c.translate(x, topY);
  c.rotate(swayRad);
  c.translate(0, chainLen + 32 * scale);
  c.scale(scale, scale);
  c.fillStyle = '#f2c458';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 2, 4, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#c82430';
  c.beginPath();
  c.moveTo(-4, 6);
  c.lineTo(4, 6);
  c.lineTo(6.5, 22);
  c.lineTo(-6.5, 22);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

const ode_swarm: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): Langit senja musim gugur emas-merah tua, matahari rendah & awan tersorot keemasan!
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyH = cam.floorHorizonY + 96;

    const sg = c.createLinearGradient(0, -24, 0, skyH);
    sg.addColorStop(0, '#441630');
    sg.addColorStop(0.28, '#8a2b34');
    sg.addColorStop(0.58, '#d45e32');
    sg.addColorStop(0.84, '#f6a748');
    sg.addColorStop(1, '#ffe394');
    c.fillStyle = sg;
    c.fillRect(-64, -24, w + 128, skyH + 24);

    // Matahari senja rendah memancarkan pendar hangat emas
    const sunX = w * 0.42;
    const sunY = skyH * 0.62;
    const sunR = Math.max(30, Math.min(48, w * 0.036));
    drawRadialGlow(c, sunX, sunY, sunR * 0.4, sunR * 6.0, 'rgba(255, 212, 112, 0.48)', 'rgba(255, 146, 62, 0)');
    drawRadialGlow(c, sunX, sunY, sunR * 0.5, sunR * 2.4, 'rgba(255, 244, 186, 0.78)', 'rgba(255, 200, 96, 0)');
    c.fillStyle = '#fff9d8';
    c.beginPath();
    c.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    c.fill();

    // Awan kumulus senja menggumpal dengan perut plum-merah & tepi atas emas membara
    const drawSunlitCloudBank = (cx: number, cy: number, s: number) => {
      c.save();
      c.translate(cx, cy);
      c.scale(s, s);
      // Tepi atas bercahaya emas
      c.fillStyle = 'rgba(255, 232, 152, 0.78)';
      for (const [px, py, rx, ry] of [
        [-48, -6, 34, 18],
        [-14, -18, 42, 24],
        [28, -12, 38, 20],
        [62, -2, 26, 14],
      ]) {
        c.beginPath();
        c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Badan awan aprikot-merah
      c.fillStyle = 'rgba(196, 76, 58, 0.68)';
      for (const [px, py, rx, ry] of [
        [-44, 2, 36, 16],
        [-8, -6, 44, 22],
        [32, -2, 40, 18],
        [60, 5, 26, 12],
      ]) {
        c.beginPath();
        c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Bayangan bawah ungu-plum hangat
      c.fillStyle = 'rgba(116, 36, 54, 0.56)';
      c.beginPath();
      c.ellipse(8, 10, 76, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    drawSunlitCloudBank(w * 0.16, skyH * 0.28, 1.15);
    drawSunlitCloudBank(w * 0.56, skyH * 0.24, 1.25);
    drawSunlitCloudBank(w * 0.84, skyH * 0.36, 1.05);
    drawSunlitCloudBank(w * 0.30, skyH * 0.44, 0.85);

    // Kawanan burung senja kecil di langit keemasan
    c.strokeStyle = 'rgba(84, 24, 34, 0.65)';
    c.lineWidth = 1.6;
    for (const [bx, by, br] of [
      [w * 0.34, skyH * 0.36, 6],
      [w * 0.37, skyH * 0.33, 5],
      [w * 0.39, skyH * 0.38, 4.5],
      [w * 0.52, skyH * 0.41, 5.5],
      [w * 0.55, skyH * 0.38, 4.5],
    ]) {
      c.beginPath();
      c.moveTo(bx - br, by + 2);
      c.quadraticCurveTo(bx - br * 0.4, by - br * 0.5, bx, by);
      c.quadraticCurveTo(bx + br * 0.4, by - br * 0.5, bx + br, by + 2);
      c.stroke();
    }
  },

  // LAPISAN 2 (0.72x): Hutan Maple Musim Gugur kaya detail berlapis-lapis + Menara Kubah Bawang Emas Rusia!
  paintNearVista(c, cam) {
    const w = cam.width;
    const baseY = cam.floorHorizonY + 90;

    // Bukit lembah jauh berwarna aprikot-rose lembut
    c.fillStyle = '#9a3c3a';
    c.beginPath();
    c.moveTo(-46, baseY);
    for (let x = -46; x <= w + 46; x += 64) {
      const hy = baseY * 0.56 + Math.sin(x * 0.0065) * 20 + Math.cos(x * 0.013) * 10;
      c.lineTo(x, hy);
    }
    c.lineTo(w + 46, baseY);
    c.closePath();
    c.fill();

    // Katedral Kubah Bawang Bergaris Emas Rusia menjulang di atas kabut lembah emas!
    drawRussianOnionDomeSpire(c, w * 0.25, baseY * 0.72, 0.72, '#c82b34', '#f7ca52', '#f7e6c4');
    drawRussianOnionDomeSpire(c, w * 0.29, baseY * 0.75, 0.56, '#277a66', '#f7ca52', '#f3dfc0');
    drawRussianOnionDomeSpire(c, w * 0.62, baseY * 0.70, 0.82, '#d43638', '#ffe078', '#faead0');
    drawRussianOnionDomeSpire(c, w * 0.67, baseY * 0.74, 0.58, '#c86024', '#ffdc6e', '#f5e1be');
    drawRussianOnionDomeSpire(c, w * 0.575, baseY * 0.75, 0.52, '#2d7b68', '#f5c750', '#f2ddb8');

    // Kabut lembah emas senja menyelimuti kaki katedral
    const valleyMist = c.createLinearGradient(0, baseY * 0.54, 0, baseY * 0.82);
    valleyMist.addColorStop(0, 'rgba(255, 212, 128, 0)');
    valleyMist.addColorStop(0.55, 'rgba(255, 198, 108, 0.36)');
    valleyMist.addColorStop(1, 'rgba(244, 152, 74, 0.46)');
    c.fillStyle = valleyMist;
    c.fillRect(-46, baseY * 0.54, w + 92, baseY * 0.32);

    // LAPISAN HUTAN MAPLE 1 (Belakang - mahkota emas & oranye bakar tersorot matahari!)
    for (let i = 0; i < 11; i++) {
      const mx = -28 + (i / 10) * (w + 56) + Math.sin(i * 2.1) * 18;
      const my = baseY * 0.88 + (i % 2) * 8;
      const sc = 0.86 + (i % 3) * 0.14;
      drawOrganicMapleCanopyCluster(
        c,
        mx,
        my,
        sc,
        '#7d241c',
        '#b83a22',
        '#e56b26',
        '#f7a636',
        '#ffe27a',
        '#5a2a1d',
        i * 1.7 + 1,
        false,
      );
    }

    // LAPISAN HUTAN MAPLE 2 (Menengah - crimson pekat, russet & oranye menyala lengkap dengan batang maple!)
    const midGroves: Array<[number, number, number, number]> = [
      [0.04, 0.96, 1.05, 0],
      [0.16, 0.99, 1.18, 1],
      [0.32, 0.97, 1.08, 2],
      [0.44, 1.01, 1.22, 0],
      [0.56, 0.98, 1.04, 1],
      [0.71, 0.99, 1.16, 2],
      [0.84, 0.97, 1.10, 0],
      [0.96, 1.00, 1.14, 1],
    ];
    for (let i = 0; i < midGroves.length; i++) {
      const [fx, fy, sc, tone] = midGroves[i];
      if (tone === 0) {
        // Maple merah crimson menyala
        drawOrganicMapleCanopyCluster(c, w * fx, baseY * fy, sc, '#4e1218', '#8a1b24', '#c92d32', '#ef5e34', '#ffbe54', '#4b211a', i + 11, true);
      } else if (tone === 1) {
        // Maple kuning emas-amber
        drawOrganicMapleCanopyCluster(c, w * fx, baseY * fy, sc, '#642416', '#a4431e', '#de7a24', '#f6b83c', '#ffea8c', '#5e3222', i + 23, true);
      } else {
        // Maple karat russet & jingga hangat
        drawOrganicMapleCanopyCluster(c, w * fx, baseY * fy, sc, '#4a1719', '#7f2820', '#bf4526', '#eb7b32', '#ffd26b', '#4d231c', i + 37, true);
      }
    }
  },

  // LAPISAN 3 (0.42x): Dinding sudut 2-titik mahoni & sulur emas Khokhloma, 3 jendela kokoshnik ogee, relung takhta Matryoshka!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } =
      buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Dinding Kiri-Belakang mahoni & pernis merah marun hangat
    const lg = c.createLinearGradient(leftPts[0][0], leftPts[3][1], leftPts[1][0], leftPts[0][1]);
    lg.addColorStop(0, '#44161a');
    lg.addColorStop(0.5, '#662122');
    lg.addColorStop(1, '#7c2b26');
    drawPoly(c, leftPts, lg, ARENA_INK, 2.2);

    // 2. Dinding Kanan-Belakang (Takhta Soraia Vosh - mahoni lebih dalam agar boneka menyala)
    const rg = c.createLinearGradient(rightPts[0][0], rightPts[3][1], rightPts[1][0], rightPts[0][1]);
    rg.addColorStop(0, '#321015');
    rg.addColorStop(0.55, '#4b181d');
    rg.addColorStop(1, '#612122');
    drawPoly(c, rightPts, rg, ARENA_INK, 2.2);

    // 3. Tekstur panel kayu hangat halus di atas dinding
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      9,
      10,
      'rgba(32, 8, 12, 0.24)',
      'rgba(255, 198, 112, 0.06)',
      'rgba(22, 6, 10, 0.14)',
    );

    // 4. Wainscoting kayu mahoni ukir berlis emas di bagian bawah kedua dinding
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.142, 10, '#3e1416', '#2a0c0e', '#f0bf54');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.142, 8, '#300f12', '#20080b', '#e6b44a');

    // Pita Frieze Khokhloma hitam-emas-beri merah di cornice atas & garis dado
    fillWallQuad(c, leftWallPoint, 0, 1, 0.525, 0.59, '#24090d', ARENA_INK, 2);
    fillWallQuad(c, rightWallPoint, 0, 1, 0.525, 0.59, '#1c070a', ARENA_INK, 2);

    const fL0 = leftWallPoint(0.22, 0.558);
    const fL1 = leftWallPoint(0.99, 0.558);
    drawKhokhlomaScroll(c, fL0.x, fL0.y, fL1.x, fL1.y, 12, 10, '#f5c754', '#e32e3e');

    const fR0 = rightWallPoint(0.01, 0.558);
    const fR1 = rightWallPoint(0.72, 0.558);
    drawKhokhlomaScroll(c, fR0.x, fR0.y, fR1.x, fR1.y, 8, 9, '#f5c754', '#e32e3e');

    // Sulur Khokhloma tipis di sabuk dado bawah jendela
    const dL0 = leftWallPoint(0.22, 0.118);
    const dL1 = leftWallPoint(0.99, 0.118);
    drawKhokhlomaScroll(c, dL0.x, dL0.y, dL1.x, dL1.y, 14, 6, '#e8b94c', '#dc303c');

    // 5. Potong 3 JENDELA OGEE KOKOSHNIK RUSIA BERLEKUK di dinding kiri-belakang!
    const winBays: Array<[number, number]> = [
      [0.255, 0.455],
      [0.502, 0.700],
      [0.742, 0.935],
    ];
    for (const [u0, u1] of winBays) {
      carveKokoshnikOgeeWindow(c, leftWallPoint, u0, u1, 0.15, 0.515);
    }

    // 6. RELUNG TAKHTA MATRYOSHKA SORAIA VOSH (Dinding kanan u = 0.085..0.505)
    const aU0 = 0.085;
    const aU1 = 0.505;
    const aMid = (aU0 + aU1) * 0.5;

    const traceAlcoveOgee = (insetU: number, insetV: number) => {
      const u0 = aU0 + insetU;
      const u1 = aU1 - insetU;
      const spanU = u1 - u0;
      const vB = 0.02 + insetV * 0.4;
      const vS = 0.34 - insetV * 0.4;
      const vSc = 0.44 - insetV * 0.7;
      const vP = 0.525 - insetV;

      const pBL = rightWallPoint(u0, vB);
      const pSL = rightWallPoint(u0, vS);
      const pScL = rightWallPoint(u0 + spanU * 0.22, vSc);
      const pPeak = rightWallPoint(aMid, vP);
      const pScR = rightWallPoint(u1 - spanU * 0.22, vSc);
      const pSR = rightWallPoint(u1, vS);
      const pBR = rightWallPoint(u1, vB);
      const cL = rightWallPoint(u0 + spanU * 0.05, vSc);
      const cR = rightWallPoint(u1 - spanU * 0.05, vSc);

      c.beginPath();
      c.moveTo(pBL.x, pBL.y);
      c.lineTo(pSL.x, pSL.y);
      c.quadraticCurveTo(cL.x, cL.y, pScL.x, pScL.y);
      c.quadraticCurveTo(rightWallPoint(aMid - spanU * 0.08, vP - 0.03).x, rightWallPoint(aMid - spanU * 0.08, vP - 0.03).y, pPeak.x, pPeak.y);
      c.quadraticCurveTo(rightWallPoint(aMid + spanU * 0.08, vP - 0.03).x, rightWallPoint(aMid + spanU * 0.08, vP - 0.03).y, pScR.x, pScR.y);
      c.quadraticCurveTo(cR.x, cR.y, pSR.x, pSR.y);
      c.lineTo(pBR.x, pBR.y);
      c.closePath();
    };

    // 3 lapisan bingkai ogee bersarang (menggemakan konsep Matryoshka susun!)
    const ringColors: Array<[number, number, string, string]> = [
      [0, 0, '#9c1e2a', '#f7ca5a'],
      [0.024, 0.022, '#69141d', '#e8b648'],
      [0.048, 0.044, '#2d0a12', '#d49e38'],
    ];
    for (const [iu, iv, fill, trim] of ringColors) {
      traceAlcoveOgee(iu, iv);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = trim;
      c.lineWidth = 2.6;
      c.stroke();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.stroke();
    }

    // Medali matahari rakyat Khokhloma bercahaya di dalam relung terdalam
    c.save();
    traceAlcoveOgee(0.048, 0.044);
    c.clip();
    const cCtr = rightWallPoint(aMid, 0.29);
    drawRadialGlow(c, cCtr.x, cCtr.y, 10, 128, 'rgba(255, 198, 92, 0.34)', 'rgba(255, 140, 50, 0)');
    c.strokeStyle = 'rgba(247, 202, 92, 0.42)';
    c.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      c.beginPath();
      c.moveTo(cCtr.x + Math.cos(a) * 18, cCtr.y + Math.sin(a) * 22);
      c.lineTo(cCtr.x + Math.cos(a) * 86, cCtr.y + Math.sin(a) * 96);
      c.stroke();
    }
    for (const r of [24, 48, 72]) {
      c.beginPath();
      c.ellipse(cCtr.x, cCtr.y, r * 0.85, r, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();

    // Pilaster sudut penyatu kedua dinding
    drawCornerSeamPilaster(c, cornerBot, cornerTop, 22, '#7d3428', '#3c1416', '#f2c356');
  },

  // LAPISAN 4 (0.20x): Kolom 3D birch emas berpilin, tirai lambrequin bordir, lemari Matryoshka penuh isi, lentera rakyat!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Tirai Lambrequin Beludru Merah-Emas berbordir mengapit sisi kiri paviliun & sisi takhta!
    const cLeft = leftWallPoint(0.22, 0.56);
    const cLeftBot = leftWallPoint(0.22, 0.0);
    drawDrapedVelvetCurtain(c, cLeft.x - 16, cLeft.y - 12, cLeftBot.y + 8, 74, 'left', '#c92534', '#8e1824', '#4d0b14', '#f5cb5c');

    const cThroneL = rightWallPoint(0.085, 0.55);
    const cThroneLBot = rightWallPoint(0.085, 0.0);
    drawDrapedVelvetCurtain(c, cThroneL.x - 18, cThroneL.y - 8, cThroneLBot.y + 8, 52, 'left', '#c22332', '#861622', '#470a12', '#f5cb5c');

    const cThroneR = rightWallPoint(0.515, 0.55);
    const cThroneRBot = rightWallPoint(0.515, 0.0);
    drawDrapedVelvetCurtain(c, cThroneR.x + 24, cThroneR.y - 8, cThroneRBot.y + 8, 58, 'right', '#c22332', '#861622', '#470a12', '#f5cb5c');

    // 2. Kolom 3D Birch Emas Berpilin Berdiri Bebas!
    const leftCols: Array<{ u: number; wF: number; wS: number }> = [
      { u: 0.24, wF: 34, wS: 15 },
      { u: 0.478, wF: 28, wS: 13 },
      { u: 0.72, wF: 25, wS: 11 },
      { u: 0.972, wF: 23, wS: 10 },
    ];
    for (const col of leftCols) {
      const top = leftWallPoint(col.u, 0.575);
      const bot = leftWallPoint(col.u, 0.0);
      drawTwistedGoldenBirchColumn(c, bot.x, top.y, bot.y + 6, col.wF, col.wS, 1);
    }

    const rightCols: Array<{ u: number; wF: number; wS: number }> = [
      { u: 0.068, wF: 25, wS: 11 },
      { u: 0.525, wF: 30, wS: 14 },
    ];
    for (const col of rightCols) {
      const top = rightWallPoint(col.u, 0.575);
      const bot = rightWallPoint(col.u, 0.0);
      drawTwistedGoldenBirchColumn(c, bot.x, top.y, bot.y + 6, col.wF, col.wS, -1);
    }

    // 3. Lemari Pajangan Kayu Pernis Bertingkat PENUH BONEKA MATRYOSHKA LUKIS TANGAN!
    const cab1 = leftWallPoint(0.478, 0.0);
    const cab2 = leftWallPoint(0.955, 0.0);
    const cab3 = rightWallPoint(0.60, 0.0);
    drawMatryoshkaDisplayCabinet(c, cab1.x + 6, cab1.y + 8, 84, 152, 16, 1);
    drawMatryoshkaDisplayCabinet(c, cab2.x - 20, cab2.y + 6, 74, 134, 14, 1);
    drawMatryoshkaDisplayCabinet(c, cab3.x + 6, cab3.y + 8, 86, 156, 16, -1);

    // 4. Panji Bordir Maple & Khokhloma di kolom atas
    const bf1 = leftWallPoint(0.72, 0.46);
    const bf2 = rightWallPoint(0.068, 0.46);
    drawBannerFlag(c, bf1.x, bf1.y, 28, 80, '#b5222e', '#69101a', '#f7cd62', 'leaf');
    drawBannerFlag(c, bf2.x, bf2.y, 28, 82, '#b5222e', '#69101a', '#f7cd62', 'crown');

    // 5. Lentera Rakyat Berlapis Emas gantung di sela lengkung jendela
    const ln1 = leftWallPoint(0.355, 0.56);
    const ln2 = leftWallPoint(0.835, 0.56);
    drawGildedFolkLantern(c, ln1.x, -8, Math.max(48, ln1.y + 38), 0.95, 0.03);
    drawGildedFolkLantern(c, ln2.x, -8, Math.max(42, ln2.y + 32), 0.80, -0.02);
  },

  // LAPISAN 5 (0.00x TERKUNCI!): Papan kayu maple mengkilap, karpet Khokhloma merah-emas berumbai, podium babushka & vas sudut!
  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      ELPONCHO_CORNER_WX,
      '#4f2116',
      '#783721',
      '#a0522c',
      'rgba(46, 14, 10, 0.42)',
      '#3f1416',
      '#f0c254',
      18,
      10,
    );

    const { leftWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Variasi nuansa papan kayu maple & sorotan hangat jendela di atas lantai pernis
    c.save();
    for (let i = -8; i <= 8; i += 2) {
      const wx0 = i * 108;
      const wx1 = (i + 1) * 108;
      drawQuad3D(
        c,
        cam,
        [
          [wx0, 0, 860],
          [wx1, 0, 860],
          [wx1, 0, -20],
          [wx0, 0, -20],
        ],
        i % 4 === 0 ? 'rgba(255, 198, 118, 0.08)' : 'rgba(38, 12, 8, 0.10)',
        null,
      );
    }
    // Pantulan cahaya matahari jendela ke lantai kayu
    for (const [u0, u1] of [
      [0.27, 0.44],
      [0.51, 0.69],
      [0.75, 0.92],
    ]) {
      const p0 = leftWallPoint(u0, 0);
      const p1 = leftWallPoint(u1, 0);
      const rg = c.createLinearGradient(p0.x, p0.y, p1.x + 140, p1.y + 150);
      rg.addColorStop(0, 'rgba(255, 214, 118, 0.24)');
      rg.addColorStop(0.55, 'rgba(255, 168, 72, 0.11)');
      rg.addColorStop(1, 'rgba(255, 168, 72, 0)');
      drawPoly(
        c,
        [
          [p0.x, p0.y + 4],
          [p1.x, p1.y + 4],
          [p1.x + 155, p1.y + 148],
          [p0.x + 125, p0.y + 178],
        ],
        rg,
        null,
      );
    }
    c.restore();

    // 2. KARPET KHOKHLOMA RUSIA MERAH-EMAS BERUMBAI dalam perspektif 3D sejati menuju podium Soraia!
    const carpetOuter: Array<[number, number, number]> = [
      [-320, 0, 120],
      [330, 0, 520],
      [560, 0, 620],
      [340, 0, 745],
      [-480, 0, 345],
    ];
    // Lebih presisi: karpet persegi panjang serong mengarah tepat ke dais (+505, 0, 650)!
    const rugCorners: Array<[number, number, number]> = [
      [-320, 0, 215],
      [420, 0, 560],
      [310, 0, 735],
      [-455, 0, 395],
    ];
    void carpetOuter;

    // Rumbai emas tenun di ujung depan & belakang karpet
    c.save();
    c.strokeStyle = '#f5cb5c';
    c.lineWidth = 2.4;
    for (let k = 0; k <= 18; k++) {
      const f = k / 18;
      const wx = -320 + (-455 - -320) * f;
      const wz = 215 + (395 - 215) * f;
      const pA = cam.proj(wx, 0, wz);
      const pB = cam.proj(wx - 24, 0, wz - 12);
      c.beginPath();
      c.moveTo(pA.x, pA.y);
      c.lineTo(pB.x, pB.y);
      c.stroke();
    }
    c.restore();

    // Badan utama karpet beludru merah tua + bingkai emas + bingkai zamrud
    drawQuad3D(c, cam, rugCorners, '#9c1b28', ARENA_INK, 2.4);
    const insetRug = (tIn: number): Array<[number, number, number]> => {
      const cx = (-320 + 420 + 310 - 455) / 4;
      const cz = (215 + 560 + 735 + 395) / 4;
      return rugCorners.map(([x, y, z]) => [x + (cx - x) * tIn, y, z + (cz - z) * tIn]);
    };
    drawQuad3D(c, cam, insetRug(0.07), '#225e4a', '#f7cd62', 2.4);
    drawQuad3D(c, cam, insetRug(0.16), '#b32230', '#f7cd62', 2.0);
    drawQuad3D(c, cam, insetRug(0.24), '#8a1622', 'rgba(255, 224, 128, 0.72)', 1.6);

    // Cincin Emas Bersarang Konsentris (Matryoshka Nesting Rings!) & medali bunga di tengah karpet!
    const rugCx = -10;
    const rugCz = 475;
    for (const [rx, rz, lw, col] of [
      [185, 86, 2.4, '#f7cd62'],
      [135, 62, 2.0, '#ffdf88'],
      [88, 40, 1.8, '#2d8a6e'],
      [46, 22, 2.0, '#f7cd62'],
    ] as Array<[number, number, number, string]>) {
      const pts = projectFloorEllipse(cam, rugCx, 0, rugCz, rx, rz, 34);
      drawPoly(c, pts, rx === 46 ? 'rgba(247, 205, 98, 0.34)' : null, col, lw);
    }

    // Ornamen titik daun & beri Khokhloma melingkari medali karpet
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const p = cam.proj(rugCx + Math.cos(a) * 160, 0, rugCz + Math.sin(a) * 74);
      c.fillStyle = k % 2 === 0 ? '#ffd872' : '#ff6846';
      c.beginPath();
      c.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      c.fill();
    }

    // 3. Vas Matryoshka Raksasa Lukis Tangan di sudut dalam & tepi lantai!
    const cornerVase = cam.proj(302, 0, 818);
    drawMatryoshkaDoll(c, cornerVase.x - 10, cornerVase.y + 4, 82, '#c82634', '#f7ca56', '#fff2d0', '#ffe07d', -0.04);
    drawMatryoshkaDoll(c, cornerVase.x + 26, cornerVase.y + 8, 54, '#24725e', '#eb5a3c', '#ffebc2', '#f7ca56', 0.05);

    const leftFloorVase = cam.proj(-690, 0, 505);
    drawMatryoshkaDoll(c, leftFloorVase.x, leftFloorVase.y + 6, 78, '#d4323c', '#2b709c', '#fff3d4', '#f7ca56', 0.03);

    // 4. PODIUM 2-TINGKAT BABUSHKA PERNIS MERAH-EMAS SORAIA VOSH (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      195,
      108,
      36,
      '#d92e3c',
      '#7a1420',
      '#4f0e16',
      '#f7cd5c',
      'rgba(255, 190, 86, 0.44)',
    );

    // Cincin bersarang emas & sulur Khokhloma pada podium Soraia
    const daisTop = cam.proj(505, 36, 650);
    const daisEdge = cam.proj(505 + 170, 36, 650);
    const drx = Math.abs(daisEdge.x - daisTop.x);
    c.save();
    for (const f of [0.72, 0.48, 0.26]) {
      c.strokeStyle = f === 0.48 ? '#2b8a6c' : '#ffe082';
      c.lineWidth = 2.0;
      c.beginPath();
      c.ellipse(daisTop.x, daisTop.y, drx * f, drx * f * 0.25, 0, 0, Math.PI * 2);
      c.stroke();
    }
    // Sulur daun emas & titik beri merah di sisi podium depan
    drawKhokhlomaScroll(c, daisTop.x - drx * 0.85, daisTop.y + 24, daisTop.x + drx * 0.85, daisTop.y + 24, 6, 5.5, '#f7cd62', '#ff4d4d');
    c.restore();

    // Sepasang boneka penjaga mungil di samping alas podium
    drawMatryoshkaDoll(c, daisTop.x - drx * 1.16, daisTop.y + 34, 48, '#d42c3c', '#f7c94c', '#fff4d8', '#ffe07d', -0.04);
    drawMatryoshkaDoll(c, daisTop.x + drx * 1.15, daisTop.y + 32, 42, '#247462', '#e85b3a', '#ffefd0', '#f7c94c', 0.05);
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Valance Kokoshnik Merah-Emas berlekuk & rantai lentera berumbai di sudut atas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    const h = cam.height;
    const valH = Math.max(24, h * 0.042);

    // Pita valance atas mahoni & beludru merah berlekuk kokoshnik
    const vg = c.createLinearGradient(0, -12, 0, valH + 14);
    vg.addColorStop(0, '#2c080e');
    vg.addColorStop(0.6, '#7a1522');
    vg.addColorStop(1, '#b52230');

    const scallops = 14;
    const stepW = (w + 56) / scallops;
    c.save();
    c.beginPath();
    c.moveTo(-28, -12);
    c.lineTo(w + 28, -12);
    c.lineTo(w + 28, valH);
    for (let i = scallops - 1; i >= 0; i--) {
      const x1 = -28 + (i + 1) * stepW;
      const x0 = -28 + i * stepW;
      const xm = (x0 + x1) * 0.5;
      c.quadraticCurveTo(xm, valH + 14, x0, valH);
    }
    c.closePath();
    c.fillStyle = vg;
    c.fill();

    // Tepi bordir emas & rumbai mungil pada tiap lekuk
    c.strokeStyle = '#f5ca5a';
    c.lineWidth = 2.6;
    c.beginPath();
    for (let i = 0; i < scallops; i++) {
      const x0 = -28 + i * stepW;
      const x1 = x0 + stepW;
      const xm = (x0 + x1) * 0.5;
      if (i === 0) c.moveTo(x0, valH);
      c.quadraticCurveTo(xm, valH + 14, x1, valH);
    }
    c.stroke();

    c.fillStyle = '#ffe07d';
    for (let i = 0; i < scallops; i++) {
      const xm = -28 + (i + 0.5) * stepW;
      c.beginPath();
      c.arc(xm, valH + 9, 2.6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Braket tirai ukir sudut kiri-atas & kanan-atas dengan rantai & rumbai emas (AMAN dari Dedot, Boss & HUD!)
    const drawCornerValance = (side: 'left' | 'right') => {
      const sx = side === 'left' ? -28 : w + 28;
      const dir = side === 'left' ? 1 : -1;
      const spanX = w * 0.16;
      const spanY = h * 0.20;

      c.save();
      c.beginPath();
      c.moveTo(sx, -12);
      c.lineTo(sx + dir * (spanX + 28), -12);
      c.lineTo(sx + dir * (spanX + 28), valH + 4);
      c.bezierCurveTo(
        sx + dir * (spanX * 0.52),
        valH + spanY * 0.24,
        sx + dir * (spanX * 0.22),
        valH + spanY * 0.58,
        sx + dir * 22,
        valH + spanY,
      );
      c.lineTo(sx, valH + spanY);
      c.closePath();
      c.fillStyle = '#6e131e';
      c.fill();
      c.strokeStyle = '#f5ca5a';
      c.lineWidth = 2.8;
      c.stroke();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2;
      c.stroke();

      // Rumbai emas tergantung dari braket sudut
      const tx = sx + dir * (spanX * 0.46);
      const ty = valH + spanY * 0.34;
      c.strokeStyle = '#f5ca5a';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(tx, ty + 28);
      c.stroke();
      c.fillStyle = '#f5ca5a';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(tx - 5, ty + 28);
      c.lineTo(tx + 5, ty + 28);
      c.lineTo(tx + 7, ty + 48);
      c.lineTo(tx - 7, ty + 48);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };
    drawCornerValance('left');
    drawCornerValance('right');
  },

  // LAPISAN DINAMIS 60 FPS: Sorotan hangat Soraia + berkas matahari senja + lentera berayun + daun maple 5-lobus melayang!
  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const w = cam.width;
    const h = cam.height;

    // 1. Sorotan Panggung Emas Hangat memandikan Soraia Vosh
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 206, 108, 0.30)',
      'rgba(255, 162, 68, 0.02)',
      'rgba(255, 214, 120, 0.28)',
      animT,
      reduceMotion,
    );

    // 2. Berkas Sinar Matahari Senja Emas miring dari 3 jendela kokoshnik
    const { leftWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);
    c.save();
    for (let i = 0; i < 3; i++) {
      const uMid = 0.355 + i * 0.242;
      const pW = leftWallPoint(uMid, 0.35);
      const pulse = 0.14 + 0.04 * Math.sin(animT * 1.4 + i * 1.3);
      drawGodRay(
        c,
        pW.x - px * 20,
        pW.y - 30,
        82,
        pW.x + 145 - px * 10,
        cam.floorHorizonY + 145,
        190,
        `rgba(255, 216, 118, ${pulse.toFixed(3)})`,
        'rgba(255, 164, 68, 0)',
      );
    }
    c.restore();

    // 3. Lentera Rakyat Emas berayun lembut di tengah paviliun (60 FPS hidup!)
    const midLantern = leftWallPoint(0.60, 0.56);
    const sway = Math.sin(animT * 1.55) * 0.065;
    drawGildedFolkLantern(c, midLantern.x - px * 10, -8, Math.max(44, midLantern.y + 34), 0.90, sway);

    // 4. Daun Maple 5-Lobus Musim Gugur melayang berputar dengan ayunan figure-8 realistis!
    const leafColors: Array<[string, string]> = [
      ['#d92d34', '#ffbd69'],
      ['#eb6424', '#ffe082'],
      ['#f5b232', '#fff1b8'],
      ['#b5222c', '#f59c42'],
    ];
    c.save();
    for (let i = 0; i < 20; i++) {
      const seed = i * 43.17;
      const fallSpeed = 0.022 + (i % 4) * 0.008;
      const yNorm = ((seed * 0.017 + animT * fallSpeed) % 1 + 1) % 1;
      const swayX = Math.sin(animT * 1.45 + seed) * 34 + Math.cos(animT * 0.72 + seed) * 16;
      const x = (((seed * 83.7) % w) + swayX - px * 18 + w) % w;
      const y = yNorm * h * 0.78;
      const rot = animT * (0.9 + (i % 3) * 0.35) + seed;
      const flipX = 0.45 + 0.55 * Math.abs(Math.cos(animT * 1.9 + seed));
      const pal = leafColors[i % leafColors.length];
      c.globalAlpha = 0.88;
      drawMapleLeaf5Lobe(c, x, y, 7.5 + (i % 3) * 2.6, rot, pal[0], pal[1], flipX);
    }
    c.restore();
  },
};

// ============================================================================
// ISTANA 3: POLYGRA HEX (quartic_root) - GALERI PRISMA AMBER & LABIRIN TANGRAM
// ============================================================================

function drawTerracedCanyonMesa(
  c: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  topY: number,
  baseY: number,
  litColor: string,
  midColor: string,
  shadowColor: string,
  rimGold: string,
): void {
  const span = rightX - leftX;
  const step1Y = topY + (baseY - topY) * 0.28;
  const step2Y = topY + (baseY - topY) * 0.58;
  const splitX = leftX + span * 0.56;

  // Sisi kiri (bidang tersorot matahari senja amber)
  drawPoly(
    c,
    [
      [leftX, baseY],
      [leftX + span * 0.08, step2Y],
      [leftX + span * 0.14, step2Y - 8],
      [leftX + span * 0.20, step1Y],
      [leftX + span * 0.28, topY],
      [splitX, topY],
      [splitX - span * 0.04, step1Y],
      [splitX + span * 0.03, step2Y],
      [splitX - span * 0.02, baseY],
    ],
    litColor,
    null,
  );

  // Sisi tengah-kanan (bayangan dramatis ungu-terakota)
  drawPoly(
    c,
    [
      [splitX, topY],
      [rightX - span * 0.22, topY],
      [rightX - span * 0.14, step1Y],
      [rightX - span * 0.08, step2Y],
      [rightX, baseY],
      [splitX - span * 0.02, baseY],
      [splitX + span * 0.03, step2Y],
      [splitX - span * 0.04, step1Y],
    ],
    shadowColor,
    null,
  );

  // Teras strata horizontal batu ngarai
  drawPoly(
    c,
    [
      [leftX + span * 0.20, step1Y],
      [splitX - span * 0.04, step1Y],
      [splitX - span * 0.08, step1Y + 12],
      [leftX + span * 0.16, step1Y + 12],
    ],
    midColor,
    null,
  );

  // Garis tepi emas atas dataran meja (mesa rim)
  c.strokeStyle = rimGold;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(leftX + span * 0.28, topY);
  c.lineTo(rightX - span * 0.22, topY);
  c.stroke();

  c.strokeStyle = 'rgba(20, 10, 38, 0.55)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(leftX, baseY);
  c.lineTo(leftX + span * 0.20, step1Y);
  c.lineTo(leftX + span * 0.28, topY);
  c.lineTo(rightX - span * 0.22, topY);
  c.lineTo(rightX - span * 0.14, step1Y);
  c.lineTo(rightX, baseY);
  c.stroke();
}

function drawFloatingCrystalMonolith(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  tilt: number,
  colLight: string,
  colMid: string,
  colDark: string,
  glowCol: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.rotate(tilt);

  drawRadialGlow(c, 0, 0, 4, Math.max(w, h) * 0.95, glowCol, 'rgba(0,0,0,0)');

  // Faset kiri atas & bawah (terang)
  drawPoly(
    c,
    [
      [0, -h * 0.54],
      [-w * 0.5, -h * 0.14],
      [-w * 0.36, h * 0.22],
      [0, h * 0.54],
      [0, 0],
    ],
    colLight,
    ARENA_INK,
    1.8,
  );
  // Faset kanan (bayangan dalam)
  drawPoly(
    c,
    [
      [0, -h * 0.54],
      [w * 0.5, -h * 0.14],
      [w * 0.36, h * 0.22],
      [0, h * 0.54],
      [0, 0],
    ],
    colDark,
    ARENA_INK,
    1.8,
  );
  // Faset inti berlian depan bercahaya
  drawPoly(
    c,
    [
      [0, -h * 0.34],
      [w * 0.24, -h * 0.04],
      [0, h * 0.30],
      [-w * 0.24, -h * 0.04],
    ],
    colMid,
    'rgba(255, 246, 200, 0.72)',
    1.3,
  );
  c.restore();
}

/**
 * Memotong jendela langit Art-Deco Heksagonal & Berlian Tajam di dinding miring (destination-out)
 * lengkap dengan reveal obsidian-emas 3D, kisi chevron kuningan & kaca patri amber/teal!
 */
function carveHexDiamondArtDecoWindow(
  c: CanvasRenderingContext2D,
  wallPt: WallPtFn,
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
): void {
  const uMid = (u0 + u1) * 0.5;
  const spanU = u1 - u0;
  const spanV = vTop - vBot;
  const vLowShoulder = vBot + spanV * 0.14;
  const vHighShoulder = vBot + spanV * 0.74;

  const traceHex = (du = 0, dv = 0) => {
    const pBotM = wallPt(uMid + du, vBot + dv);
    const pLowL = wallPt(u0 + du, vLowShoulder + dv);
    const pHighL = wallPt(u0 + du, vHighShoulder + dv);
    const pTopM = wallPt(uMid + du, vTop + dv);
    const pHighR = wallPt(u1 + du, vHighShoulder + dv);
    const pLowR = wallPt(u1 + du, vLowShoulder + dv);

    c.beginPath();
    c.moveTo(pBotM.x, pBotM.y);
    c.lineTo(pLowL.x, pLowL.y);
    c.lineTo(pHighL.x, pHighL.y);
    c.lineTo(pTopM.x, pTopM.y);
    c.lineTo(pHighR.x, pHighR.y);
    c.lineTo(pLowR.x, pLowR.y);
    c.closePath();
  };

  // 1. Potong tembus ke lapisan tebing ngarai amber & monolit melayang
  c.save();
  c.globalCompositeOperation = 'destination-out';
  traceHex();
  c.fillStyle = '#000000';
  c.fill();
  c.restore();

  // 2. Ketebalan bevel obsidian 3D + kisi Art-Deco kuningan & kaca sudut berwarna
  c.save();
  traceHex();
  c.clip();

  const du = spanU * 0.09;
  const r0 = wallPt(u0, vBot);
  const r1 = wallPt(u0, vTop);
  const r2 = wallPt(u0 + du, vTop);
  const r3 = wallPt(u0 + du, vBot);
  drawPoly(
    c,
    [
      [r0.x, r0.y],
      [r1.x, r1.y],
      [r2.x, r2.y],
      [r3.x, r3.y],
    ],
    '#140f22',
    ARENA_INK,
    1.6,
  );

  // Kaca patri segitiga amber & zamrud tipis di puncak & sudut jendela
  const pTopM = wallPt(uMid, vTop);
  const pHL = wallPt(u0, vHighShoulder);
  const pHR = wallPt(u1, vHighShoulder);
  const pCM = wallPt(uMid, vHighShoulder - spanV * 0.06);
  drawPoly(
    c,
    [
      [pTopM.x, pTopM.y],
      [pHL.x, pHL.y],
      [pCM.x, pCM.y],
    ],
    'rgba(255, 200, 74, 0.24)',
    null,
  );
  drawPoly(
    c,
    [
      [pTopM.x, pTopM.y],
      [pHR.x, pHR.y],
      [pCM.x, pCM.y],
    ],
    'rgba(66, 212, 186, 0.22)',
    null,
  );

  // Kisi geometris chevron Art-Deco kuningan tajam
  c.strokeStyle = '#e8b648';
  c.lineWidth = 2.3;
  const pBotM = wallPt(uMid, vBot);
  c.beginPath();
  c.moveTo(pBotM.x, pBotM.y);
  c.lineTo(pTopM.x, pTopM.y);
  c.stroke();

  for (const vf of [0.36, 0.64]) {
    const pL = wallPt(u0, vBot + spanV * vf);
    const pR = wallPt(u1, vBot + spanV * vf);
    const pC = wallPt(uMid, vBot + spanV * (vf + 0.14));
    c.beginPath();
    c.moveTo(pL.x, pL.y);
    c.lineTo(pC.x, pC.y);
    c.lineTo(pR.x, pR.y);
    c.stroke();
  }
  // Berlian konsentris di tengah jendela
  const dT = wallPt(uMid, vBot + spanV * 0.72);
  const dB = wallPt(uMid, vBot + spanV * 0.28);
  const dL = wallPt(u0 + spanU * 0.22, vBot + spanV * 0.50);
  const dR = wallPt(u1 - spanU * 0.22, vBot + spanV * 0.50);
  c.beginPath();
  c.moveTo(dT.x, dT.y);
  c.lineTo(dR.x, dR.y);
  c.lineTo(dB.x, dB.y);
  c.lineTo(dL.x, dL.y);
  c.closePath();
  c.stroke();
  c.restore();

  // 3. Bingkai bertingkat obsidian & emas Art-Deco
  c.save();
  traceHex();
  c.strokeStyle = '#251d3a';
  c.lineWidth = 10;
  c.lineJoin = 'miter';
  c.stroke();
  c.strokeStyle = '#f5ca5a';
  c.lineWidth = 2.8;
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.0;
  c.stroke();
  c.restore();
}

function drawArtDecoObsidianGoldPillar(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  botY: number,
  wFront: number,
  wSide: number,
  sideDir: 1 | -1,
  gemColor: string,
): void {
  drawFreestanding3DPillar(
    c,
    x,
    topY,
    botY,
    wFront,
    wSide,
    sideDir,
    '#342a52',
    '#1b152d',
    '#120d20',
    '#e5b246',
    false,
  );

  // Garis hias chevron emas & jalur kristal menyala vertikal di muka depan pilar
  const h = botY - topY;
  c.save();
  c.strokeStyle = '#f2c65a';
  c.lineWidth = 1.7;
  c.strokeRect(x - wFront * 0.34, topY + 26, wFront * 0.68, h - 52);

  // Strip kristal bercahaya vertikal di tengah pilar
  c.fillStyle = gemColor;
  c.fillRect(x - 2.2, topY + 34, 4.4, h - 68);

  // Ziggurat chevron emas di kapital atas
  for (let k = 0; k < 3; k++) {
    const cy = topY + 24 + k * 9;
    c.beginPath();
    c.moveTo(x - wFront * 0.36, cy);
    c.lineTo(x, cy + 7);
    c.lineTo(x + wFront * 0.36, cy);
    c.stroke();
  }
  c.restore();
}

function drawWireframePrismLamp(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  rodLen: number,
  r: number,
  coreLight: string,
  coreGlow: string,
): void {
  c.save();
  c.translate(x, topY);
  // Batang kuningan gantung
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, rodLen);
  c.stroke();
  c.strokeStyle = '#f2c456';
  c.lineWidth = 1.4;
  c.stroke();

  const cy = rodLen + r * 1.15;
  drawRadialGlow(c, 0, cy, 4, r * 3.1, coreGlow, 'rgba(0,0,0,0)');

  // Inti kristal oktahedron menyala
  drawPoly(
    c,
    [
      [0, cy - r * 0.72],
      [r * 0.56, cy],
      [0, cy + r * 0.72],
      [-r * 0.56, cy],
    ],
    coreLight,
    ARENA_INK,
    1.5,
  );
  // Sangkar wireframe poliedron kuningan luar
  c.strokeStyle = '#ffd66b';
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(0, cy - r * 1.18);
  c.lineTo(r * 0.92, cy);
  c.lineTo(0, cy + r * 1.18);
  c.lineTo(-r * 0.92, cy);
  c.closePath();
  c.moveTo(-r * 0.92, cy);
  c.lineTo(r * 0.92, cy);
  c.moveTo(0, cy - r * 1.18);
  c.lineTo(r * 0.34, cy);
  c.lineTo(0, cy + r * 1.18);
  c.moveTo(0, cy - r * 1.18);
  c.lineTo(-r * 0.34, cy);
  c.lineTo(0, cy + r * 1.18);
  c.stroke();
  c.restore();
}

function drawBrassAstrolabeFrame(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  c.save();
  c.translate(cx, cy);
  // Bayangan tipis ke dinding
  c.strokeStyle = 'rgba(10, 5, 22, 0.36)';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(5, 5, r, 0, Math.PI * 2);
  c.stroke();

  // Cincin astrolabe kuningan konsentris & garis bidik berlian
  c.strokeStyle = '#e5b348';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  c.stroke();

  // Berlian dan garis silang geometris
  c.beginPath();
  c.moveTo(0, -r * 1.12);
  c.lineTo(r * 0.72, 0);
  c.lineTo(0, r * 1.12);
  c.lineTo(-r * 0.72, 0);
  c.closePath();
  c.moveTo(-r * 1.05, 0);
  c.lineTo(r * 1.05, 0);
  c.stroke();

  // Permata inti
  drawPoly(
    c,
    [
      [0, -8],
      [7, 0],
      [0, 8],
      [-7, 0],
    ],
    '#52d8c2',
    ARENA_INK,
    1.5,
  );
  c.restore();
}

/**
 * Patung 7-Keping Tangram (Rubah Geometris atau Burung Angsa Geometris) di atas plinth obsidian-emas!
 */
function drawTangramPedestalSculpture(
  c: CanvasRenderingContext2D,
  x: number,
  botY: number,
  scale: number,
  figure: 'fox' | 'swan',
): void {
  c.save();
  c.translate(x, botY);
  c.scale(scale, scale);

  // Bayangan alas
  c.fillStyle = 'rgba(10, 6, 22, 0.42)';
  c.beginPath();
  c.ellipse(4, 2, 34, 9, 0, 0, Math.PI * 2);
  c.fill();

  // Plinth Art-Deco obsidian-emas bertingkat
  drawPoly(
    c,
    [
      [-26, 0],
      [26, 0],
      [22, -12],
      [-22, -12],
    ],
    '#1c152e',
    ARENA_INK,
    2,
  );
  drawPoly(
    c,
    [
      [-18, -12],
      [18, -12],
      [16, -66],
      [-16, -66],
    ],
    '#2a2144',
    ARENA_INK,
    2,
  );
  drawPoly(
    c,
    [
      [-23, -66],
      [23, -66],
      [20, -76],
      [-20, -76],
    ],
    '#e8b648',
    ARENA_INK,
    2,
  );
  c.strokeStyle = '#f2c860';
  c.lineWidth = 1.4;
  c.strokeRect(-10, -58, 20, 38);

  // Pendar lembut di belakang patung Tangram
  drawRadialGlow(c, 0, -108, 4, 48, 'rgba(255, 208, 96, 0.28)', 'rgba(255, 208, 96, 0)');

  if (figure === 'fox') {
    // 7-keping patung Rubah Tangram berkilau (segitiga, persegi, jajargenjang)
    // Badan segitiga besar oranye-vermilion
    drawPoly(c, [[-18, -76], [14, -76], [-2, -106]], '#eb6840', ARENA_INK, 1.8);
    // Dada segitiga besar teal
    drawPoly(c, [[-18, -76], [-2, -106], [-22, -106]], '#42c4ae', ARENA_INK, 1.8);
    // Ekor jajargenjang amber
    drawPoly(c, [[14, -76], [28, -90], [22, -102], [8, -88]], '#f7be42', ARENA_INK, 1.8);
    // Kepala belah ketupat / persegi miring emas
    drawPoly(c, [[-12, -106], [0, -118], [-12, -130], [-24, -118]], '#ffd466', ARENA_INK, 1.8);
    // Telinga kembar (2 segitiga kecil magenta & biru)
    drawPoly(c, [[-20, -124], [-22, -138], [-12, -130]], '#d94c8a', ARENA_INK, 1.6);
    drawPoly(c, [[-12, -130], [-2, -138], [-4, -124]], '#4d92e8', ARENA_INK, 1.6);
    // Kaki depan segitiga sedang
    drawPoly(c, [[-10, -76], [6, -76], [-2, -88]], '#f28c38', ARENA_INK, 1.6);
  } else {
    // 7-keping patung Burung/Angsa Tangram berkilau
    drawPoly(c, [[-22, -76], [16, -76], [-4, -102]], '#42c4ae', ARENA_INK, 1.8);
    drawPoly(c, [[-4, -102], [22, -96], [16, -76]], '#eb6840', ARENA_INK, 1.8);
    drawPoly(c, [[-14, -92], [-4, -102], [-18, -120], [-26, -110]], '#f7be42', ARENA_INK, 1.8);
    drawPoly(c, [[-18, -120], [-10, -132], [-22, -132]], '#ffd466', ARENA_INK, 1.8);
    drawPoly(c, [[-22, -132], [-32, -128], [-22, -124]], '#d94c8a', ARENA_INK, 1.6);
    drawPoly(c, [[16, -76], [28, -86], [22, -96]], '#4d92e8', ARENA_INK, 1.6);
  }
  c.restore();
}

const quartic_root: ArenaPainter6Layer = {
  // LAPISAN 1 (1.00x): Langit senja ngarai ungu-indigo ke amber membara & gugus bintang geometris tajam!
  paintFarSky(c, cam) {
    const w = cam.width;
    const skyH = cam.floorHorizonY + 96;

    const sg = c.createLinearGradient(0, -24, 0, skyH);
    sg.addColorStop(0, '#100826');
    sg.addColorStop(0.28, '#2b144a');
    sg.addColorStop(0.56, '#762b52');
    sg.addColorStop(0.80, '#d86a34');
    sg.addColorStop(1, '#ffd068');
    c.fillStyle = sg;
    c.fillRect(-64, -24, w + 128, skyH + 24);

    // Kipas sinar geometris Art-Deco halus memancar dari balik cakrawala ngarai
    const fanX = w * 0.44;
    const fanY = skyH * 0.96;
    c.save();
    for (let i = -5; i <= 5; i++) {
      const a0 = -Math.PI * 0.5 + i * 0.16 - 0.04;
      const a1 = a0 + 0.07;
      const rLen = Math.max(w, skyH) * 0.95;
      const fg = c.createLinearGradient(fanX, fanY, fanX + Math.cos(a0) * rLen, fanY + Math.sin(a0) * rLen);
      fg.addColorStop(0, 'rgba(255, 214, 112, 0.22)');
      fg.addColorStop(0.6, 'rgba(255, 160, 82, 0.06)');
      fg.addColorStop(1, 'rgba(255, 160, 82, 0)');
      drawPoly(
        c,
        [
          [fanX, fanY],
          [fanX + Math.cos(a0) * rLen, fanY + Math.sin(a0) * rLen],
          [fanX + Math.cos(a1) * rLen, fanY + Math.sin(a1) * rLen],
        ],
        fg,
        null,
      );
    }
    c.restore();

    // Gugus konstelasi bintang geometris tajam dengan garis hubung tipis
    const clusters: Array<Array<[number, number]>> = [
      [
        [w * 0.16, skyH * 0.16],
        [w * 0.22, skyH * 0.24],
        [w * 0.29, skyH * 0.18],
        [w * 0.25, skyH * 0.30],
      ],
      [
        [w * 0.48, skyH * 0.14],
        [w * 0.54, skyH * 0.22],
        [w * 0.61, skyH * 0.17],
        [w * 0.57, skyH * 0.29],
        [w * 0.49, skyH * 0.27],
      ],
      [
        [w * 0.78, skyH * 0.15],
        [w * 0.85, skyH * 0.22],
        [w * 0.90, skyH * 0.14],
      ],
    ];
    c.save();
    c.strokeStyle = 'rgba(255, 224, 146, 0.26)';
    c.lineWidth = 1.1;
    for (const cl of clusters) {
      c.beginPath();
      for (let i = 0; i < cl.length; i++) {
        if (i === 0) c.moveTo(cl[i][0], cl[i][1]);
        else c.lineTo(cl[i][0], cl[i][1]);
      }
      c.stroke();
      for (let i = 0; i < cl.length; i++) {
        drawStar4(c, cl[i][0], cl[i][1], i === 0 ? 7.5 : 5, '#fff0b8');
      }
    }
    // Bintang berlian kecil tambahan
    for (let i = 0; i < 42; i++) {
      const sx = -40 + (((i * 211.7) % 1000) / 1000) * (w + 80);
      const sy = -12 + (((i * 73.3) % 1000) / 1000) * (skyH * 0.58);
      c.fillStyle = i % 3 === 0 ? 'rgba(130, 246, 224, 0.82)' : 'rgba(255, 232, 166, 0.78)';
      c.beginPath();
      c.arc(sx, sy, 1.1 + (i % 3) * 0.55, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  },

  // LAPISAN 2 (0.72x): Tebing ngarai amber-emas bertingkat + Monolit Kristal Geometris Berfaset melayang!
  paintNearVista(c, cam) {
    const w = cam.width;
    const baseY = cam.floorHorizonY + 90;

    // Gugus tebing meja (mesa) ngarai jauh
    drawTerracedCanyonMesa(c, -50, w * 0.28, baseY * 0.36, baseY, '#b55638', '#8c3b36', '#452046', '#ffc668');
    drawTerracedCanyonMesa(c, w * 0.24, w * 0.56, baseY * 0.42, baseY, '#c4623a', '#964236', '#4e244c', '#ffd274');
    drawTerracedCanyonMesa(c, w * 0.52, w * 0.84, baseY * 0.32, baseY, '#b85a3a', '#8e3d38', '#421e44', '#ffc86a');
    drawTerracedCanyonMesa(c, w * 0.78, w + 54, baseY * 0.38, baseY, '#ae5238', '#843838', '#3c1b40', '#ffbe62');

    // Kabut jurang ngarai amber bercahaya di antara lapisan tebing
    const hazeG = c.createLinearGradient(0, baseY * 0.48, 0, baseY * 0.88);
    hazeG.addColorStop(0, 'rgba(255, 190, 92, 0)');
    hazeG.addColorStop(0.55, 'rgba(255, 164, 78, 0.30)');
    hazeG.addColorStop(1, 'rgba(232, 118, 66, 0.46)');
    c.fillStyle = hazeG;
    c.fillRect(-46, baseY * 0.48, w + 92, baseY * 0.42);

    // Tebing ngarai depan yang lebih curam & bersudut tegas
    drawTerracedCanyonMesa(c, -40, w * 0.22, baseY * 0.56, baseY, '#d47438', '#9c4632', '#2f1538', '#ffda78');
    drawTerracedCanyonMesa(c, w * 0.36, w * 0.64, baseY * 0.60, baseY, '#dc7c3c', '#a44c34', '#33173c', '#ffde82');
    drawTerracedCanyonMesa(c, w * 0.74, w + 48, baseY * 0.54, baseY, '#cc6e36', '#924230', '#2b1334', '#ffd474');

    // 7 Monolit Kristal Geometris Berfaset MELAYANG di atas jurang ngarai!
    const monoliths: Array<[number, number, number, number, number, boolean]> = [
      [w * 0.17, baseY * 0.34, 24, 62, -0.08, true],
      [w * 0.31, baseY * 0.28, 30, 82, 0.06, false],
      [w * 0.44, baseY * 0.38, 22, 56, -0.10, true],
      [w * 0.56, baseY * 0.25, 34, 92, 0.05, true],
      [w * 0.68, baseY * 0.36, 24, 66, -0.07, false],
      [w * 0.81, baseY * 0.30, 28, 76, 0.09, true],
      [w * 0.92, baseY * 0.42, 20, 54, -0.05, false],
    ];
    for (const [mx, my, mw, mh, tilt, isAmber] of monoliths) {
      if (isAmber) {
        drawFloatingCrystalMonolith(c, mx, my, mw, mh, tilt, '#ffe48a', '#f29a32', '#6e2c26', 'rgba(255, 202, 88, 0.34)');
      } else {
        drawFloatingCrystalMonolith(c, mx, my, mw, mh, tilt, '#9afbe8', '#3ac2ac', '#164d56', 'rgba(82, 232, 204, 0.34)');
      }
    }
  },

  // LAPISAN 3 (0.42x): Dinding sudut 2-titik obsidian-emas Art-Deco, mural mosaik geometris, jendela heksagonal, relung prisma!
  paintBackWall(c, cam) {
    const { leftPts, rightPts, cornerTop, cornerBot, leftWallPoint, rightWallPoint } =
      buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Dinding Kiri-Belakang batu obsidian-indigo Art-Deco
    const lg = c.createLinearGradient(leftPts[0][0], leftPts[3][1], leftPts[1][0], leftPts[0][1]);
    lg.addColorStop(0, '#181329');
    lg.addColorStop(0.5, '#251e3e');
    lg.addColorStop(1, '#332a52');
    drawPoly(c, leftPts, lg, ARENA_INK, 2.2);

    // 2. Dinding Kanan-Belakang (Takhta Polygra Hex - lebih pekat agar warna permata Tangram menonjol!)
    const rg = c.createLinearGradient(rightPts[0][0], rightPts[3][1], rightPts[1][0], rightPts[0][1]);
    rg.addColorStop(0, '#120e21');
    rg.addColorStop(0.55, '#1d1733');
    rg.addColorStop(1, '#292146');
    drawPoly(c, rightPts, rg, ARENA_INK, 2.2);

    // 3. Tekstur panel batu obsidian halus perspektif
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      10,
      10,
      'rgba(10, 7, 20, 0.45)',
      'rgba(245, 204, 108, 0.05)',
      'rgba(8, 5, 18, 0.20)',
    );
    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      10,
      8,
      'rgba(8, 6, 18, 0.48)',
      'rgba(82, 224, 198, 0.05)',
      'rgba(6, 4, 15, 0.22)',
    );

    // 4. Wainscoting basal obsidian & garis emas Art-Deco di dasar kedua dinding
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.138, 10, '#161124', '#0e0a1a', '#e8b648');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.138, 8, '#110d1e', '#0a0714', '#dca83e');

    // Frieze Chevron Emas Art-Deco di puncak atas dinding
    fillWallQuad(c, leftWallPoint, 0, 1, 0.532, 0.592, '#130e22', ARENA_INK, 2);
    fillWallQuad(c, rightWallPoint, 0, 1, 0.532, 0.592, '#0f0b1c', ARENA_INK, 2);
    c.save();
    c.strokeStyle = '#f2c456';
    c.lineWidth = 2.0;
    const drawChevronFrieze = (wallPt: WallPtFn, uStart: number, uEnd: number, segs: number) => {
      c.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = uStart + ((uEnd - uStart) * i) / segs;
        const p = wallPt(u, i % 2 === 0 ? 0.542 : 0.580);
        if (i === 0) c.moveTo(p.x, p.y);
        else c.lineTo(p.x, p.y);
      }
      c.stroke();
    };
    drawChevronFrieze(leftWallPoint, 0.18, 1.0, 24);
    drawChevronFrieze(rightWallPoint, 0.0, 0.74, 16);
    c.restore();

    // 5. Mural Mosaik Geometris Tatahan Emas & Teal di sela jendela!
    for (const uCtr of [0.482, 0.722, 0.96]) {
      const pT = leftWallPoint(uCtr, 0.44);
      const pB = leftWallPoint(uCtr, 0.18);
      const pL = leftWallPoint(uCtr - 0.018, 0.31);
      const pR = leftWallPoint(uCtr + 0.018, 0.31);
      drawPoly(
        c,
        [
          [pT.x, pT.y],
          [pR.x, pR.y],
          [pB.x, pB.y],
          [pL.x, pL.y],
        ],
        'rgba(60, 198, 174, 0.22)',
        '#e8b648',
        1.6,
      );
      const pT2 = leftWallPoint(uCtr, 0.38);
      const pB2 = leftWallPoint(uCtr, 0.24);
      const pL2 = leftWallPoint(uCtr - 0.01, 0.31);
      const pR2 = leftWallPoint(uCtr + 0.01, 0.31);
      drawPoly(
        c,
        [
          [pT2.x, pT2.y],
          [pR2.x, pR2.y],
          [pB2.x, pB2.y],
          [pL2.x, pL2.y],
        ],
        'rgba(247, 190, 74, 0.35)',
        '#fff0b2',
        1.2,
      );
    }

    // 6. Potong 3 JENDELA LANGIT HEKSAGONAL & BERLIAN ART-DECO di dinding kiri-belakang!
    const winBays: Array<[number, number]> = [
      [0.258, 0.456],
      [0.504, 0.700],
      [0.746, 0.935],
    ];
    for (const [u0, u1] of winBays) {
      carveHexDiamondArtDecoWindow(c, leftWallPoint, u0, u1, 0.145, 0.525);
    }

    // Jendela berlian tinggi ramping di sisi jauh kanan dinding takhta
    carveHexDiamondArtDecoWindow(c, rightWallPoint, 0.555, 0.665, 0.16, 0.495);

    // 7. RELUNG TAKHTA PRISMA ART-DECO POLYGRA HEX (Dinding kanan u = 0.085..0.505)
    const aU0 = 0.085;
    const aU1 = 0.505;
    const aMid = (aU0 + aU1) * 0.5;

    const traceDecoSteppedArch = (iu: number, iv: number) => {
      const u0 = aU0 + iu;
      const u1 = aU1 - iu;
      const span = u1 - u0;
      const vB = 0.02 + iv * 0.3;
      const v1 = 0.36 - iv * 0.4;
      const v2 = 0.45 - iv * 0.6;
      const vP = 0.53 - iv;

      const pts = [
        rightWallPoint(u0, vB),
        rightWallPoint(u0, v1),
        rightWallPoint(u0 + span * 0.16, v2),
        rightWallPoint(aMid, vP),
        rightWallPoint(u1 - span * 0.16, v2),
        rightWallPoint(u1, v1),
        rightWallPoint(u1, vB),
      ];
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
      c.closePath();
    };

    const decoRings: Array<[number, number, string, string]> = [
      [0, 0, '#2c224a', '#f7ca5a'],
      [0.024, 0.020, '#1e1636', '#46ccb4'],
      [0.048, 0.040, '#100b21', '#e8b444'],
    ];
    for (const [iu, iv, fill, trim] of decoRings) {
      traceDecoSteppedArch(iu, iv);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = trim;
      c.lineWidth = 2.6;
      c.stroke();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.stroke();
    }

    // Sinar Art-Deco Sunburst & Lambang Berlian Orde-4 di dalam relung Polygra Hex
    c.save();
    traceDecoSteppedArch(0.048, 0.040);
    c.clip();
    const hCtr = rightWallPoint(aMid, 0.29);
    drawRadialGlow(c, hCtr.x, hCtr.y, 10, 128, 'rgba(255, 206, 86, 0.32)', 'rgba(255, 160, 52, 0)');
    c.strokeStyle = 'rgba(247, 202, 92, 0.40)';
    c.lineWidth = 1.8;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      c.beginPath();
      c.moveTo(hCtr.x + Math.cos(a) * 16, hCtr.y + Math.sin(a) * 20);
      c.lineTo(hCtr.x + Math.cos(a) * 104, hCtr.y + Math.sin(a) * 116);
      c.stroke();
    }
    // 2 Berlian konsentris tajam Art-Deco
    for (const [rx, ry, col] of [
      [62, 76, '#f5c858'],
      [38, 48, '#4ad6be'],
    ] as Array<[number, number, string]>) {
      drawPoly(
        c,
        [
          [hCtr.x, hCtr.y - ry],
          [hCtr.x + rx, hCtr.y],
          [hCtr.x, hCtr.y + ry],
          [hCtr.x - rx, hCtr.y],
        ],
        null,
        col,
        2.2,
      );
    }
    c.restore();

    // Pilaster sudut penyatu kedua dinding
    drawCornerSeamPilaster(c, cornerBot, cornerTop, 22, '#3a2f5c', '#18122b', '#f2c456');
  },

  // LAPISAN 4 (0.20x): Pilar 3D obsidian-emas, menara kristal amber & teal, bingkai astrolabe, lampu poliedron & patung Tangram!
  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);

    // 1. Bingkai Astrolabe Geometris Kuningan menggantung di atas sela jendela
    const ast1 = leftWallPoint(0.48, 0.42);
    const ast2 = leftWallPoint(0.722, 0.42);
    drawBrassAstrolabeFrame(c, ast1.x, ast1.y, 26);
    drawBrassAstrolabeFrame(c, ast2.x, ast2.y, 22);

    // 2. Pilar 3D Obsidian & Emas Berundak Art-Deco Berdiri Bebas!
    const leftCols: Array<{ u: number; wF: number; wS: number; gem: string }> = [
      { u: 0.24, wF: 36, wS: 16, gem: '#ffcf58' },
      { u: 0.48, wF: 30, wS: 14, gem: '#4ad8c0' },
      { u: 0.722, wF: 26, wS: 12, gem: '#ffcf58' },
      { u: 0.974, wF: 24, wS: 11, gem: '#4ad8c0' },
    ];
    for (const p of leftCols) {
      const top = leftWallPoint(p.u, 0.585);
      const bot = leftWallPoint(p.u, 0.0);
      drawArtDecoObsidianGoldPillar(c, bot.x, top.y, bot.y + 6, p.wF, p.wS, 1, p.gem);
    }

    const rightCols: Array<{ u: number; wF: number; wS: number; gem: string }> = [
      { u: 0.072, wF: 26, wS: 12, gem: '#4ad8c0' },
      { u: 0.52, wF: 32, wS: 15, gem: '#ffcf58' },
    ];
    for (const p of rightCols) {
      const top = rightWallPoint(p.u, 0.585);
      const bot = rightWallPoint(p.u, 0.0);
      drawArtDecoObsidianGoldPillar(c, bot.x, top.y, bot.y + 6, p.wF, p.wS, -1, p.gem);
    }

    // 3. Panji Prisma Obsidian-Emas-Teal di kolom atas
    const bf1 = leftWallPoint(0.722, 0.47);
    const bf2 = rightWallPoint(0.072, 0.47);
    const bf3 = rightWallPoint(0.52, 0.47);
    drawBannerFlag(c, bf1.x, bf1.y, 28, 84, '#251c42', '#130d24', '#ffd260', 'prism');
    drawBannerFlag(c, bf2.x, bf2.y, 28, 86, '#1a5a56', '#0e3236', '#ffd260', 'prism');
    drawBannerFlag(c, bf3.x, bf3.y, 32, 92, '#251c42', '#130d24', '#52dfc6', 'prism');

    // 4. Gugus Menara Kristal Amber & Emerald-Teal Berfaset Dramatis!
    const cr1 = leftWallPoint(0.24, 0.0);
    const cr2 = leftWallPoint(0.722, 0.0);
    const cr3 = rightWallPoint(0.06, 0.0);
    const cr4 = rightWallPoint(0.535, 0.0);
    drawFacetedCrystalCluster(c, cr1.x + 26, cr1.y + 5, 0.72, '#ffe896', '#f29e34', '#7a3318', 'rgba(255, 200, 74, 0.36)');
    drawFacetedCrystalCluster(c, cr2.x - 16, cr2.y + 4, 0.56, '#9efce8', '#38c4ad', '#14545c', 'rgba(72, 232, 204, 0.34)');
    drawFacetedCrystalCluster(c, cr3.x + 14, cr3.y + 4, 0.68, '#9efce8', '#38c4ad', '#14545c', 'rgba(72, 232, 204, 0.38)');
    drawFacetedCrystalCluster(c, cr4.x + 20, cr4.y + 5, 0.76, '#ffe896', '#f29e34', '#7a3318', 'rgba(255, 200, 74, 0.38)');

    // 5. Patung 7-Keping Tangram (Rubah & Angsa) di atas Pedestal Galeri!
    const ped1 = leftWallPoint(0.48, 0.0);
    const ped2 = leftWallPoint(0.95, 0.0);
    drawTangramPedestalSculpture(c, ped1.x + 10, ped1.y + 6, 0.88, 'fox');
    drawTangramPedestalSculpture(c, ped2.x - 22, ped2.y + 5, 0.74, 'swan');

    // 6. Lampu Prisma Wireframe Poliedron gantung di bagian atas galeri
    const lp1 = leftWallPoint(0.355, 0.56);
    const lp2 = leftWallPoint(0.60, 0.56);
    const lp3 = leftWallPoint(0.84, 0.56);
    drawWireframePrismLamp(c, lp1.x, -8, Math.max(44, lp1.y + 30), 22, '#ffe588', 'rgba(255, 210, 92, 0.42)');
    drawWireframePrismLamp(c, lp2.x, -8, Math.max(38, lp2.y + 24), 19, '#96fced', 'rgba(80, 236, 210, 0.40)');
    drawWireframePrismLamp(c, lp3.x, -8, Math.max(36, lp3.y + 22), 17, '#ffe588', 'rgba(255, 210, 92, 0.36)');
  },

  // LAPISAN 5 (0.00x TERKUNCI!): Lantai Mosaik Escher Tumbling-Block & Tangram Bevel 3D, jalan chevron emas & podium oktagonal!
  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      ELPONCHO_CORNER_WX,
      '#141024',
      '#1e1836',
      '#2b224a',
      'rgba(235, 190, 88, 0.16)',
      '#161126',
      '#f2c456',
      16,
      9,
    );

    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);
    const pLN = leftWallPoint(0, 0);
    const pC = leftWallPoint(1, 0);
    const pRN = rightWallPoint(1, 0);

    // 1. MOSAIK LANTAI ESCHER 3D ISOMETRIK TUMBLING-BLOCK & BEVEL TANGRAM dalam proyeksi lantai 3D sejati!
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

    // Tiling blok-blok isometrik berfaset 3-nada (obsidian, amber-emas, emerald-teal & plum-slate)
    const tileStepX = 128;
    const tileStepZ = 92;
    for (let row = 0; row < 10; row++) {
      const z0 = 860 - row * tileStepZ;
      const z1 = z0 - tileStepZ;
      const zMid = (z0 + z1) * 0.5;
      const stagger = (row % 2) * (tileStepX * 0.5);
      for (let col = -9; col <= 8; col++) {
        const x0 = col * tileStepX + stagger;
        const xMid = x0 + tileStepX * 0.5;
        const x1 = x0 + tileStepX;
        const hash = Math.abs(row * 13 + col * 7) % 6;

        // 3 bidang belah ketupat / segitiga kubus tumbling-block Escher per sel!
        const topTone =
          hash === 0
            ? 'rgba(236, 178, 72, 0.32)'
            : hash === 2
              ? 'rgba(62, 198, 174, 0.28)'
              : 'rgba(66, 54, 108, 0.42)';
        const leftTone =
          hash === 1
            ? 'rgba(204, 112, 54, 0.30)'
            : hash === 4
              ? 'rgba(34, 128, 122, 0.32)'
              : 'rgba(36, 28, 64, 0.55)';
        const rightTone =
          hash === 3
            ? 'rgba(246, 196, 86, 0.24)'
            : 'rgba(22, 17, 42, 0.62)';

        // Bidang atas berlian tumbling-block
        drawQuad3D(
          c,
          cam,
          [
            [xMid, 0, z0],
            [x1, 0, zMid],
            [xMid, 0, z1],
            [x0, 0, zMid],
          ],
          topTone,
          'rgba(242, 198, 92, 0.22)',
          1.1,
        );
        // Faset segitiga kiri-bawah Tangram bevel
        drawQuad3D(
          c,
          cam,
          [
            [x0, 0, zMid],
            [xMid, 0, z1],
            [x0, 0, z1],
            [x0, 0, zMid],
          ],
          leftTone,
          'rgba(18, 12, 34, 0.52)',
          1.0,
        );
        // Faset segitiga kanan-bawah Tangram bevel
        drawQuad3D(
          c,
          cam,
          [
            [x1, 0, zMid],
            [x1, 0, z1],
            [xMid, 0, z1],
            [x1, 0, zMid],
          ],
          rightTone,
          'rgba(18, 12, 34, 0.52)',
          1.0,
        );
      }
    }

    // Kilau pantulan cahaya jendela amber-teal memanjang di atas ubin mosaik mengkilap!
    for (let i = 0; i < 3; i++) {
      const u0 = 0.27 + i * 0.24;
      const u1 = u0 + 0.17;
      const p0 = leftWallPoint(u0, 0);
      const p1 = leftWallPoint(u1, 0);
      const rg = c.createLinearGradient(p0.x, p0.y, p1.x + 150, p1.y + 155);
      rg.addColorStop(0, i === 1 ? 'rgba(84, 232, 206, 0.22)' : 'rgba(255, 208, 96, 0.24)');
      rg.addColorStop(1, 'rgba(255, 190, 82, 0)');
      drawPoly(
        c,
        [
          [p0.x, p0.y + 4],
          [p1.x, p1.y + 4],
          [p1.x + 160, p1.y + 155],
          [p0.x + 125, p0.y + 185],
        ],
        rg,
        null,
      );
    }

    // 2. JALUR CHEVRON EMAS DIAGONAL mengarah tajam dari panggung depan menuju podium Polygra Hex!
    const pathCorners: Array<[number, number, number]> = [
      [-260, 0, 175],
      [410, 0, 565],
      [325, 0, 710],
      [-375, 0, 325],
    ];
    drawQuad3D(c, cam, pathCorners, 'rgba(20, 14, 36, 0.72)', '#f5c856', 2.4);

    // Barisan panah chevron emas & permata teal tertanam sepanjang jalur
    for (let k = 0; k < 5; k++) {
      const f0 = 0.12 + k * 0.17;
      const f1 = f0 + 0.08;
      const lerpPair = (a: [number, number, number], b: [number, number, number], f: number): [number, number, number] => [
        a[0] + (b[0] - a[0]) * f,
        0,
        a[2] + (b[2] - a[2]) * f,
      ];
      const pA = lerpPair(pathCorners[0], pathCorners[1], f0);
      const pB = lerpPair(pathCorners[3], pathCorners[2], f0);
      const pTip = lerpPair(
        [(pathCorners[0][0] + pathCorners[3][0]) * 0.5, 0, (pathCorners[0][2] + pathCorners[3][2]) * 0.5],
        [(pathCorners[1][0] + pathCorners[2][0]) * 0.5, 0, (pathCorners[1][2] + pathCorners[2][2]) * 0.5],
        f1,
      );
      const sA = cam.proj(pA[0], 0, pA[2]);
      const sB = cam.proj(pB[0], 0, pB[2]);
      const sTip = cam.proj(pTip[0], 0, pTip[2]);
      c.strokeStyle = k % 2 === 0 ? '#ffd464' : '#4ad8c0';
      c.lineWidth = 3.0;
      c.beginPath();
      c.moveTo(sA.x, sA.y);
      c.lineTo(sTip.x, sTip.y);
      c.lineTo(sB.x, sB.y);
      c.stroke();
    }
    c.restore();

    // 3. Gugus Kristal Amber & Sian Bercahaya di sudut dalam lantai
    const cCorner = cam.proj(290, 0, 825);
    drawFacetedCrystalCluster(c, cCorner.x - 10, cCorner.y + 8, 0.64, '#ffe690', '#f09430', '#702d16', 'rgba(255, 200, 82, 0.36)');
    drawFacetedCrystalSpire(c, cCorner.x + 28, cCorner.y + 10, 22, 62, 0.24, '#9efce8', '#38c4ad', '#14545c', 'rgba(72, 232, 204, 0.32)');

    // 4. PODIUM 2-TINGKAT PRISMA OKTAGONAL POLYGRA HEX (+505, 0, 650)
    // Dasar pencahayaan & bayangan podium via helper bersama
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      195,
      108,
      34,
      '#2d234a',
      '#171128',
      '#120d21',
      '#f7ca5a',
      'rgba(255, 208, 86, 0.42)',
    );

    // Overlay mahkota oktagonal 3D berfaset 8-sisi tajam di atas podium (+505, 0, 650)!
    const drawOctagonTier = (rxW: number, rzW: number, yBot: number, yTop: number, topFill: string) => {
      const topPts: Array<[number, number]> = [];
      const botPts: Array<[number, number]> = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const pT = cam.proj(505 + Math.cos(a) * rxW, yTop, 650 + Math.sin(a) * rzW);
        const pB = cam.proj(505 + Math.cos(a) * rxW, yBot, 650 + Math.sin(a) * rzW);
        topPts.push([pT.x, pT.y]);
        botPts.push([pB.x, pB.y]);
      }
      // Sisi depan oktagon berfaset bergantian obsidian & panel amber/teal
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        if (topPts[i][1] + topPts[j][1] >= cam.proj(505, yTop, 650).y * 2 - 4) {
          drawPoly(
            c,
            [topPts[i], topPts[j], botPts[j], botPts[i]],
            i % 2 === 0 ? '#2b2248' : '#1b4b52',
            '#f2c456',
            1.6,
          );
        }
      }
      drawPoly(c, topPts, topFill, '#ffd466', 2.6);
      drawPoly(c, topPts, null, ARENA_INK_SOFT, 1.2);
    };

    drawOctagonTier(218, 120, 0, 19, '#231b3c');
    drawOctagonTier(172, 95, 18, 38, '#302552');

    // Mosaik bintang Tangram 7-warna tertanam di dek atas podium oktagonal!
    const pTopC = cam.proj(505, 38, 650);
    const tangramWheelCols = ['#eb6440', '#42c4ae', '#ffd25a', '#4d8ee8', '#d94c8a', '#f29438', '#68d68c', '#ffe282'];
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4;
      const a1 = ((i + 1) * Math.PI) / 4;
      const p1 = cam.proj(505 + Math.cos(a0) * 124, 38, 650 + Math.sin(a0) * 68);
      const p2 = cam.proj(505 + Math.cos(a1) * 124, 38, 650 + Math.sin(a1) * 68);
      drawPoly(
        c,
        [
          [pTopC.x, pTopC.y],
          [p1.x, p1.y],
          [p2.x, p2.y],
        ],
        tangramWheelCols[i],
        'rgba(27, 14, 42, 0.65)',
        1.2,
      );
    }
    // Inti berlian emas di pusat podium
    const cOct = projectFloorEllipse(cam, 505, 38, 650, 48, 26, 8);
    drawPoly(c, cOct, '#1a1330', '#ffe082', 2.2);
  },

  // LAPISAN 6 (-0.26x BERLAWANAN!): Balok kantilever obsidian-emas Art-Deco tajam & siluet prisma kristal gantung di sudut atas!
  paintForeFrame(c, cam) {
    const w = cam.width;
    const h = cam.height;
    const beamH = Math.max(22, h * 0.040);

    // Balok atap Art-Deco obsidian dengan trim chevron kuningan
    const bg = c.createLinearGradient(0, -12, 0, beamH);
    bg.addColorStop(0, '#0d0919');
    bg.addColorStop(0.65, '#1d1633');
    bg.addColorStop(1, '#2f2450');
    c.fillStyle = bg;
    c.fillRect(-28, -12, w + 56, beamH + 12);

    c.strokeStyle = '#f5ca5a';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-28, beamH - 3);
    c.lineTo(w + 28, beamH - 3);
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-28, beamH);
    c.lineTo(w + 28, beamH);
    c.stroke();

    // Braket Ziggurat Kantilever Sudut Kiri-Atas & Kanan-Atas + Siluet Prisma Gantung (AMAN dari Dedot, Boss & HUD!)
    const drawDecoCornerCantilever = (side: 'left' | 'right') => {
      const sx = side === 'left' ? -28 : w + 28;
      const dir = side === 'left' ? 1 : -1;
      const spanX = w * 0.165;
      const spanY = h * 0.19;

      // Struktur kantilever bertingkat tajam
      drawPoly(
        c,
        [
          [sx, -12],
          [sx + dir * (spanX + 28), -12],
          [sx + dir * (spanX + 28), beamH],
          [sx + dir * (spanX * 0.72), beamH + spanY * 0.28],
          [sx + dir * (spanX * 0.44), beamH + spanY * 0.28],
          [sx + dir * (spanX * 0.28), beamH + spanY * 0.66],
          [sx + dir * 24, beamH + spanY],
          [sx, beamH + spanY],
        ],
        '#19132c',
        ARENA_INK,
        2.6,
      );

      // Garis tatahan chevron emas di dalam braket
      c.save();
      c.strokeStyle = '#f5ca5a';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(sx + dir * (spanX * 0.94), beamH - 2);
      c.lineTo(sx + dir * (spanX * 0.68), beamH + spanY * 0.24);
      c.lineTo(sx + dir * (spanX * 0.40), beamH + spanY * 0.24);
      c.lineTo(sx + dir * (spanX * 0.24), beamH + spanY * 0.62);
      c.stroke();

      // Prisma kristal berlian tergantung dari ujung kantilever sudut
      const px = sx + dir * (spanX * 0.56);
      const py = beamH + spanY * 0.28;
      const drop = 30;
      c.strokeStyle = '#f2c456';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px, py + drop);
      c.stroke();

      const pCol = side === 'left' ? '#ffd666' : '#58e2c8';
      const pDark = side === 'left' ? '#b86820' : '#1b7a74';
      drawPoly(
        c,
        [
          [px, py + drop],
          [px - 11, py + drop + 18],
          [px, py + drop + 38],
        ],
        pCol,
        ARENA_INK,
        1.6,
      );
      drawPoly(
        c,
        [
          [px, py + drop],
          [px + 11, py + drop + 18],
          [px, py + drop + 38],
        ],
        pDark,
        ARENA_INK,
        1.6,
      );
      c.restore();
    };
    drawDecoCornerCantilever('left');
    drawDecoCornerCantilever('right');
  },

  // LAPISAN DINAMIS 60 FPS: Sorotan panggung Hex + berkas cahaya prisma bergeser + 6 keping kristal Tangram melayang berputar!
  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const w = cam.width;
    const h = cam.height;

    // 1. Sorotan Panggung Prisma Amber-Emas memandikan Polygra Hex
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 212, 92, 0.30)',
      'rgba(78, 226, 200, 0.03)',
      'rgba(255, 216, 108, 0.28)',
      animT,
      reduceMotion,
    );

    // 2. Berkas Cahaya Prisma Kromatik bergeser perlahan dari 3 jendela heksagonal
    const { leftWallPoint } = buildAngledCornerWalls(cam, ELPONCHO_CORNER_WX, ELPONCHO_WALL_H);
    const beamColors: Array<[string, string]> = [
      ['rgba(255, 208, 86, 0.16)', 'rgba(255, 168, 60, 0)'],
      ['rgba(72, 232, 204, 0.15)', 'rgba(56, 210, 190, 0)'],
      ['rgba(232, 118, 178, 0.14)', 'rgba(210, 96, 164, 0)'],
    ];
    c.save();
    for (let i = 0; i < 3; i++) {
      const uMid = 0.355 + i * 0.245;
      const pW = leftWallPoint(uMid, 0.35);
      const drift = Math.sin(animT * 0.85 + i * 2.0) * 34;
      drawGodRay(
        c,
        pW.x - px * 20,
        pW.y - 34,
        78,
        pW.x + 140 - px * 10 + drift,
        cam.floorHorizonY + 150,
        186,
        beamColors[i][0],
        beamColors[i][1],
      );
    }
    c.restore();

    // 3. 6 Keping Kristal Tangram Berwarna Permata Transparan melayang naik-turun & berputar!
    // Ditempatkan di zona atas & sela arsitektur agar TIDAK mengganggu wajah Dedot, Boss, maupun HUD.
    const shards: Array<{
      xFrac: number;
      yFrac: number;
      size: number;
      kind: 'triLarge' | 'triMed' | 'square' | 'para' | 'triSmall';
      fill: string;
      edge: string;
      speed: number;
      phase: number;
    }> = [
      { xFrac: 0.20, yFrac: 0.20, size: 22, kind: 'triLarge', fill: 'rgba(238, 104, 64, 0.56)', edge: '#ffd68a', speed: 0.75, phase: 0.2 },
      { xFrac: 0.34, yFrac: 0.15, size: 17, kind: 'square', fill: 'rgba(255, 208, 78, 0.56)', edge: '#fff5c2', speed: -0.90, phase: 1.4 },
      { xFrac: 0.48, yFrac: 0.18, size: 20, kind: 'para', fill: 'rgba(66, 212, 186, 0.54)', edge: '#c4fff4', speed: 0.65, phase: 2.6 },
      { xFrac: 0.62, yFrac: 0.15, size: 19, kind: 'triMed', fill: 'rgba(78, 152, 238, 0.54)', edge: '#cce6ff', speed: -0.82, phase: 3.8 },
      { xFrac: 0.72, yFrac: 0.24, size: 16, kind: 'triSmall', fill: 'rgba(222, 82, 146, 0.56)', edge: '#ffc6e0', speed: 1.05, phase: 4.9 },
      { xFrac: 0.89, yFrac: 0.27, size: 20, kind: 'triLarge', fill: 'rgba(255, 186, 66, 0.54)', edge: '#fff2b8', speed: -0.70, phase: 5.7 },
    ];

    c.save();
    for (const sh of shards) {
      const bx = w * sh.xFrac - px * 14 + Math.cos(animT * 0.65 + sh.phase) * 10;
      const by = h * sh.yFrac + Math.sin(animT * 1.45 + sh.phase) * 12;
      const rot = animT * sh.speed + sh.phase;
      const s = sh.size;

      drawRadialGlow(c, bx, by, 2, s * 1.9, 'rgba(255, 224, 132, 0.18)', 'rgba(255, 224, 132, 0)');

      c.save();
      c.translate(bx, by);
      c.rotate(rot);

      let pts: Array<[number, number]>;
      if (sh.kind === 'square') {
        pts = [
          [-s * 0.65, -s * 0.65],
          [s * 0.65, -s * 0.65],
          [s * 0.65, s * 0.65],
          [-s * 0.65, s * 0.65],
        ];
      } else if (sh.kind === 'para') {
        pts = [
          [-s * 0.95, -s * 0.42],
          [s * 0.42, -s * 0.42],
          [s * 0.95, s * 0.42],
          [-s * 0.42, s * 0.42],
        ];
      } else {
        pts = [
          [0, -s * 0.92],
          [s * 0.92, s * 0.68],
          [-s * 0.92, s * 0.68],
        ];
      }

      drawPoly(c, pts, sh.fill, sh.edge, 1.8);
      // Garis kilau bevel internal pada keping kristal Tangram
      c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(pts[0][0] * 0.6, pts[0][1] * 0.6);
      c.lineTo(pts[1][0] * 0.5, pts[1][1] * 0.5);
      c.stroke();
      c.restore();
    }
    c.restore();
  },
};

export const ARENAS_ELPONCHO: Record<string, ArenaPainter6Layer> = {
  elite_fourier,
  ode_swarm,
  quartic_root,
};
