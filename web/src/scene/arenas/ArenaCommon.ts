/**
 * Fondasi Arsitektur 6-Lapisan Parallax 2.5D Sejati · Dedot: Derail the Error
 *
 * 6 Lapisan Kedalaman Independen (di-bake offscreen per arena agar 60 FPS ringan!):
 *   1. farSkyCanvas     (1.00x parallax): Langit, matahari/bulan, aurora, nebula, awan jauh
 *   2. nearVistaCanvas  (0.72x parallax): Pegunungan, hutan, kincir, mercusuar, tebing di balik jendela
 *   3. backWallCanvas   (0.42x parallax): Dinding sudut 2-titik serong, tekstur bata/kayu/marmer, jendela, relung takhta
 *   4. midObjectsCanvas (0.20x parallax): Objek 3D terpisah berdiri bebas (pilar 3D berketebalan, tirai berlipat,
 *                                         rak penuh isi, mesin gir, menara Tesla, pilar kristal, balkon) + bayangan jatuh!
 *   5. lockedFloorCanvas(0.00x TERKUNCI): Lantai pijakan 3D serong, pantulan cahaya jendela, karpet, podium boss
 *   6. foreFrameCanvas (-0.26x parallax): Bingkai langit-langit & sudut latar depan (balok atap, tirai proscenium,
 *                                         lampu gantung, kristal/es/tali kapal atas) untuk sensasi 3D sinematik!
 *   + Lapisan dinamis 60 FPS (`drawDynamicLife`) & 11 Aura Boss Unik 2-Lapisan (`BossAuras.ts`).
 *
 * ZERO shadowBlur, ZERO ctx.filter, ZERO raster AI, ZERO em dash.
 */

export const ARENA_INK = '#1b0e2a';
export const ARENA_INK_SOFT = '#311a47';

export interface ArenaThemeMeta {
  enemyId: string;
  roomTitle: string;
  regionName: string;
  stageMusicId: number;
  lightUv: [number, number];
  lightColor: [number, number, number];
  ambientTint: [number, number, number];
  rimColor: string;
  moteColor: string;
  moteKind: 'dust' | 'spark' | 'note' | 'bubble' | 'ember' | 'snow' | 'leaf' | 'prism' | 'star';
}

export const ARENA_META: Record<string, ArenaThemeMeta> = {
  quad_sentinel: {
    enemyId: 'quad_sentinel',
    roomTitle: 'Depo Lokomotif Mahoni Ironbark',
    regionName: 'Smaragdia',
    stageMusicId: 1,
    lightUv: [0.80, 0.72],
    lightColor: [1.0, 0.78, 0.42],
    ambientTint: [0.86, 0.82, 0.90],
    rimColor: '#ffd470',
    moteColor: '#ffcb6b',
    moteKind: 'ember',
  },
  exp_root: {
    enemyId: 'exp_root',
    roomTitle: 'Balairung Kenari & Menara Jam Valen',
    regionName: 'Smaragdia',
    stageMusicId: 1,
    lightUv: [0.76, 0.78],
    lightColor: [1.0, 0.84, 0.48],
    ambientTint: [0.88, 0.82, 0.92],
    rimColor: '#ffe082',
    moteColor: '#ffe9a6',
    moteKind: 'dust',
  },
  cubic_anomaly: {
    enemyId: 'cubic_anomaly',
    roomTitle: 'Hanggar Kincir & Menara Origami Zephyrion',
    regionName: 'Heinos',
    stageMusicId: 2,
    lightUv: [0.76, 0.82],
    lightColor: [0.82, 0.95, 1.0],
    ambientTint: [0.86, 0.90, 0.96],
    rimColor: '#8ee6ff',
    moteColor: '#d4f6ff',
    moteKind: 'dust',
  },
  harmonic_resonator: {
    enemyId: 'harmonic_resonator',
    roomTitle: 'Bengkel Pegas & Menara Tesla Kael',
    regionName: 'Heinos',
    stageMusicId: 2,
    lightUv: [0.78, 0.74],
    lightColor: [0.54, 0.88, 1.0],
    ambientTint: [0.80, 0.82, 0.94],
    rimColor: '#76dcff',
    moteColor: '#8ae8ff',
    moteKind: 'spark',
  },
  trig_root: {
    enemyId: 'trig_root',
    roomTitle: 'Teras Ngarai Terakota & Jam Matahari El Solario',
    regionName: 'Heinos',
    stageMusicId: 2,
    lightUv: [0.76, 0.82],
    lightColor: [1.0, 0.74, 0.38],
    ambientTint: [0.92, 0.82, 0.84],
    rimColor: '#ffba5c',
    moteColor: '#ffd485',
    moteKind: 'dust',
  },
  elite_fourier: {
    enemyId: 'elite_fourier',
    roomTitle: 'Kubah Kristal Bola Salju Glacius',
    regionName: 'Elponcho',
    stageMusicId: 3,
    lightUv: [0.76, 0.82],
    lightColor: [0.68, 0.94, 1.0],
    ambientTint: [0.78, 0.88, 0.98],
    rimColor: '#9cf2ff',
    moteColor: '#e8fbff',
    moteKind: 'snow',
  },
  ode_swarm: {
    enemyId: 'ode_swarm',
    roomTitle: 'Paviliun Maple & Istana Matryoshka Vosh',
    regionName: 'Elponcho',
    stageMusicId: 3,
    lightUv: [0.76, 0.78],
    lightColor: [1.0, 0.74, 0.42],
    ambientTint: [0.90, 0.78, 0.84],
    rimColor: '#ffc46e',
    moteColor: '#ff7b54',
    moteKind: 'leaf',
  },
  quartic_root: {
    enemyId: 'quartic_root',
    roomTitle: 'Galeri Prisma Amber & Labirin Tangram Hex',
    regionName: 'Elponcho',
    stageMusicId: 3,
    lightUv: [0.76, 0.80],
    lightColor: [0.98, 0.82, 0.46],
    ambientTint: [0.84, 0.80, 0.92],
    rimColor: '#ffd966',
    moteColor: '#ffe078',
    moteKind: 'prism',
  },
  elite_ode: {
    enemyId: 'elite_ode',
    roomTitle: 'Dermaga Laguna Koral & Mercusuar Koral',
    regionName: 'Dalaguna Esteban',
    stageMusicId: 4,
    lightUv: [0.78, 0.78],
    lightColor: [0.56, 0.96, 0.92],
    ambientTint: [0.78, 0.90, 0.95],
    rimColor: '#82f5e4',
    moteColor: '#c4fbff',
    moteKind: 'bubble',
  },
  elite_cubic_steep: {
    enemyId: 'elite_cubic_steep',
    roomTitle: 'Teater Kotak Musik Senja Nocturne',
    regionName: 'Dalaguna Esteban',
    stageMusicId: 4,
    lightUv: [0.76, 0.80],
    lightColor: [0.94, 0.74, 1.0],
    ambientTint: [0.82, 0.74, 0.94],
    rimColor: '#e4a6ff',
    moteColor: '#ffe088',
    moteKind: 'note',
  },
  optimization_boss: {
    enemyId: 'optimization_boss',
    roomTitle: 'Observatorium Kristal Ametis & Stasiun Rasi Bintang',
    regionName: 'Bismuth',
    stageMusicId: 5,
    lightUv: [0.76, 0.82],
    lightColor: [0.98, 0.78, 0.48],
    ambientTint: [0.82, 0.74, 0.96],
    rimColor: '#ffd26a',
    moteColor: '#ffe082',
    moteKind: 'star',
  },
};

export function getArenaMeta(enemyId: string | null | undefined): ArenaThemeMeta {
  if (enemyId && ARENA_META[enemyId]) return ARENA_META[enemyId];
  return ARENA_META.quad_sentinel;
}

/**
 * Kamera 2.5D Sudut Serong 2-Titik (Angled Corner Hall):
 *  - Garis dasar dinding kiri-belakang miring mengikuti perspektif serong dari
 *    kiri-depan (-1100, 0, 340) masuk ke sudut dalam ruangan (+310, 0, 860),
 *  - Lalu berbelok menjadi dinding kanan takhta boss (+310, 0, 860) -> (+1150, 0, 560)!
 *  - Karena lantai dan kedua dinding berbagi proyektor `cam.proj` yang sama,
 *    sambungan lantai-dinding 100% menyatu geometris 3D, bukan tembok 2D datar!
 */
export interface ArenaCamera {
  width: number;
  height: number;
  focal: number;
  horizonY: number;
  camX: number;
  camY: number;
  camZ: number;
  /** Garis horizontal dasar belakang referensi (wz = 780) */
  floorHorizonY: number;
  /** Titik sudut pertemuan 2 dinding serong di latar belakang (+300, 0, 860) */
  cornerX: number;
  cornerFloorY: number;
  /** Posisi layar podium & pusat sorotan Boss (world ~ +505, 0, 650) */
  bossX: number;
  bossFloorY: number;
  /** Posisi layar pijakan Dedot (world ~ -180, 0, 120) */
  heroX: number;
  heroFloorY: number;
  /** Proyeksi 3D perspektif terkunci */
  proj: (wx: number, wy: number, wz: number) => { x: number; y: number; s: number };
}

export function createArenaCamera(
  width: number,
  height: number,
  focal: number,
  horizonY: number,
  camX: number,
  camY: number,
  camZ: number,
): ArenaCamera {
  const proj = (wx: number, wy: number, wz: number) => {
    const dz = Math.max(80, wz - camZ);
    const s = focal / dz;
    return {
      x: width * 0.5 + (wx - camX) * s,
      y: horizonY - (wy - camY) * s,
      s,
    };
  };
  const floorHorizonY = proj(0, 0, 780).y;
  const cornerPt = proj(300, 0, 860);
  const bossPt = proj(505, 0, 650);
  const heroPt = proj(-180, 0, 120);
  return {
    width,
    height,
    focal,
    horizonY,
    camX,
    camY,
    camZ,
    floorHorizonY,
    cornerX: cornerPt.x,
    cornerFloorY: cornerPt.y,
    bossX: bossPt.x,
    bossFloorY: bossPt.y,
    heroX: heroPt.x,
    heroFloorY: heroPt.y,
    proj,
  };
}

export interface ArenaPainter6Layer {
  /** Lapisan 1 (1.00x parallax, bleed +-56x +-18y): Langit jauh, awan, matahari/bulan, nebula */
  paintFarSky: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan 2 (0.72x parallax, bleed +-40x +-12y): Pemandangan luar menengah di balik jendela (gunung, hutan, kincir, mercusuar) */
  paintNearVista: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan 3 (0.42x parallax, bleed +-26x +-8y): Dinding sudut istana 2-titik, tekstur bata/kayu/marmer, lubang jendela (destination-out), relung takhta boss */
  paintBackWall: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan 4 (0.20x parallax, bleed +-16x +-5y): Objek 3D terpisah berdiri bebas di dalam ruangan (pilar 3D berketebalan, rak penuh isi, mesin gir, menara Tesla, tirai berlipat, kristal berfaset, lampu gantung) + bayangan jatuh! */
  paintMidObjects: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan 5 (0.00x TERKUNCI MATI, 0 bleed): Lantai pijakan 3D serong, tekstur papan/ubin, pantulan cahaya jendela, karpet, podium megah boss, prop bawah */
  paintLockedFloor: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan 6 (-0.26x parallax berlawanan, bleed +-22x +-8y): Bingkai langit-langit & sudut atas latar depan (balok atap, tirai teater sudut, es/kristal/tali atas) */
  paintForeFrame: (c: CanvasRenderingContext2D, cam: ArenaCamera) => void;
  /** Lapisan Dinamis 60 FPS: animasi hidup (gir berputar, petir Tesla, kincir, cahaya jendela berdenyut, salju/daun/riak, sorotan panggung boss) */
  drawDynamicLife: (
    c: CanvasRenderingContext2D,
    cam: ArenaCamera,
    t: number,
    px: number,
    py: number,
    reduceMotion: boolean,
  ) => void;
}

// ============================================================================
// UTILITAS ARSITEKTUR 3D & TEKSTUR REALISTIS (ZERO shadowBlur, ZERO ctx.filter)
// ============================================================================

export function drawQuad3D(
  c: CanvasRenderingContext2D,
  cam: ArenaCamera,
  pts: Array<[number, number, number]>,
  fill: string | CanvasGradient | null,
  stroke?: string | null,
  lineWidth = 1.8,
): void {
  const p = pts.map(([wx, wy, wz]) => cam.proj(wx, wy, wz));
  c.beginPath();
  c.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function drawPoly(
  c: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fill: string | CanvasGradient | null,
  stroke?: string | null,
  lineWidth = 2,
): void {
  if (pts.length < 2) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function drawRadialGlow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rInner: number,
  rOuter: number,
  colorCore: string,
  colorEdge: string,
): void {
  if (!Number.isFinite(rOuter) || rOuter <= 0.2) return;
  const safeOuter = Math.max(0.5, rOuter);
  const safeInner = Math.max(0, Math.min(safeOuter - 0.1, Number.isFinite(rInner) ? rInner : 0));
  const g = c.createRadialGradient(x, y, safeInner, x, y, safeOuter);
  g.addColorStop(0, colorCore);
  g.addColorStop(1, colorEdge);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, safeOuter, 0, Math.PI * 2);
  c.fill();
}

export function drawGodRay(
  c: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  topW: number,
  botX: number,
  botY: number,
  botW: number,
  colorTop: string,
  colorBot: string,
): void {
  const g = c.createLinearGradient(topX, topY, botX, botY);
  g.addColorStop(0, colorTop);
  g.addColorStop(1, colorBot);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(topX - topW * 0.5, topY);
  c.lineTo(topX + topW * 0.5, topY);
  c.lineTo(botX + botW * 0.5, botY);
  c.lineTo(botX - botW * 0.5, botY);
  c.closePath();
  c.fill();
}

export function drawStar4(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 0.2, -r * 0.2, r, 0);
  c.quadraticCurveTo(r * 0.2, r * 0.2, 0, r);
  c.quadraticCurveTo(-r * 0.2, r * 0.2, -r, 0);
  c.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r);
  c.closePath();
  c.fill();
  c.restore();
}

/**
 * Menggambar dinding sudut 2-titik serong sejati yang menyatu dengan lantai perspektif!
 * - Sisi Kiri-Belakang: miring dari `(-1180, z=440)` masuk ke sudut `(cornerWx, z=860)`
 * - Sisi Kanan-Belakang (Dinding Takhta Boss): berbelok dari `(cornerWx, z=860)` ke `(+1260, z=560)`
 * Sehingga ruangan terasa benar-benar bersudut 3D, dalam, dan sesuai kamera OTS serong!
 */
export function buildAngledCornerWalls(
  cam: ArenaCamera,
  cornerWx = 280,
  wallHeight = 760,
): {
  leftPts: Array<[number, number]>;
  rightPts: Array<[number, number]>;
  cornerTop: { x: number; y: number };
  cornerBot: { x: number; y: number };
  leftWallPoint: (u: number, v: number) => { x: number; y: number; s: number };
  rightWallPoint: (u: number, v: number) => { x: number; y: number; s: number };
} {
  // u in [0..1] sepanjang dinding kiri (-1180,440) -> (cornerWx, 860); v in [0..1] dari lantai ke atas
  const leftWallPoint = (u: number, v: number) => {
    const wx = -1180 + (cornerWx + 1180) * u;
    const wz = 440 + (860 - 440) * u;
    const wy = wallHeight * v;
    return cam.proj(wx, wy, wz);
  };
  // u in [0..1] sepanjang dinding kanan (cornerWx, 860) -> (1260, 540); v in [0..1] dari lantai ke atas
  const rightWallPoint = (u: number, v: number) => {
    const wx = cornerWx + (1260 - cornerWx) * u;
    const wz = 860 + (540 - 860) * u;
    const wy = wallHeight * v;
    return cam.proj(wx, wy, wz);
  };

  const lBL = leftWallPoint(0, 0);
  const lBR = leftWallPoint(1, 0);
  const lTR = leftWallPoint(1, 1);
  const lTL = leftWallPoint(0, 1);

  const rBL = rightWallPoint(0, 0);
  const rBR = rightWallPoint(1, 0);
  const rTR = rightWallPoint(1, 1);
  const rTL = rightWallPoint(0, 1);

  return {
    leftPts: [
      [lBL.x, lBL.y + 38],
      [lBR.x, lBR.y + 38],
      [lTR.x, Math.min(-30, lTR.y)],
      [lTL.x, Math.min(-30, lTL.y)],
    ],
    rightPts: [
      [rBL.x, rBL.y + 38],
      [rBR.x, rBR.y + 38],
      [rTR.x, Math.min(-30, rTR.y)],
      [rTL.x, Math.min(-30, rTL.y)],
    ],
    cornerTop: { x: lTR.x, y: Math.min(-24, lTR.y) },
    cornerBot: { x: lBR.x, y: lBR.y },
    leftWallPoint,
    rightWallPoint,
  };
}

/**
 * Memotong lubang jendela lengkung perspektif sejati pada bidang dinding miring (memakai destination-out)
 * lalu melukis ketebalan kusen 3D (reveal sisi dalam!), kisi-kisi kaca, kilau kaca, dan ambang batu/kayu!
 */
export function carvePerspectiveArchWindow(
  c: CanvasRenderingContext2D,
  wallPt: (u: number, v: number) => { x: number; y: number },
  u0: number,
  u1: number,
  vBot: number,
  vTop: number,
  revealColor: string,
  frameColor: string,
  trimColor: string,
  mullionColor: string,
  panesX = 2,
  panesY = 3,
  revealSide: 'left' | 'right' = 'left',
): void {
  const archV = vTop - (vTop - vBot) * 0.24;
  const traceArch = (du = 0, dv = 0) => {
    const pBL = wallPt(u0 + du, vBot + dv);
    const pTL = wallPt(u0 + du, archV + dv);
    const pPeak = wallPt((u0 + u1) * 0.5 + du, vTop + dv);
    const pTR = wallPt(u1 + du, archV + dv);
    const pBR = wallPt(u1 + du, vBot + dv);
    const cL = wallPt(u0 + (u1 - u0) * 0.14 + du, vTop - (vTop - archV) * 0.12 + dv);
    const cR = wallPt(u1 - (u1 - u0) * 0.14 + du, vTop - (vTop - archV) * 0.12 + dv);

    c.beginPath();
    c.moveTo(pBL.x, pBL.y);
    c.lineTo(pTL.x, pTL.y);
    c.quadraticCurveTo(cL.x, cL.y, pPeak.x, pPeak.y);
    c.quadraticCurveTo(cR.x, cR.y, pTR.x, pTR.y);
    c.lineTo(pBR.x, pBR.y);
    c.closePath();
  };

  // 1. Potong lubang tembus agar Lapisan 1 & 2 (Vista & Langit) tampak langsung di baliknya!
  c.save();
  c.globalCompositeOperation = 'destination-out';
  traceArch();
  c.fillStyle = '#000000';
  c.fill();
  c.restore();

  // 2. Ketebalan dinding 3D (window reveal) di salah satu sisi jendela -> langsung terasa tebal 3D!
  const du = revealSide === 'left' ? (u1 - u0) * 0.085 : -(u1 - u0) * 0.085;
  c.save();
  traceArch();
  c.clip();
  c.fillStyle = revealColor;
  if (revealSide === 'left') {
    const oBL = wallPt(u0, vBot);
    const oTL = wallPt(u0, vTop + 0.04);
    const iTL = wallPt(u0 + du, vTop + 0.04);
    const iBL = wallPt(u0 + du, vBot);
    drawPoly(
      c,
      [
        [oBL.x, oBL.y],
        [oTL.x, oTL.y],
        [iTL.x, iTL.y],
        [iBL.x, iBL.y],
      ],
      revealColor,
      ARENA_INK,
      1.6,
    );
  } else {
    const oBR = wallPt(u1, vBot);
    const oTR = wallPt(u1, vTop + 0.04);
    const iTR = wallPt(u1 + du, vTop + 0.04);
    const iBR = wallPt(u1 + du, vBot);
    drawPoly(
      c,
      [
        [oBR.x, oBR.y],
        [oTR.x, oTR.y],
        [iTR.x, iTR.y],
        [iBR.x, iBR.y],
      ],
      revealColor,
      ARENA_INK,
      1.6,
    );
  }

  // Kisi-kisi jendela (mullions) perspektif mengikuti kemiringan dinding
  c.strokeStyle = mullionColor;
  c.lineWidth = 2.6;
  for (let i = 1; i < panesX; i++) {
    const u = u0 + ((u1 - u0) * i) / panesX;
    const p0 = wallPt(u, vBot);
    const p1 = wallPt(u, vTop);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();
  }
  for (let j = 1; j < panesY; j++) {
    const v = vBot + ((archV - vBot) * j) / panesY;
    const p0 = wallPt(u0, v);
    const p1 = wallPt(u1, v);
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.lineTo(p1.x, p1.y);
    c.stroke();
  }
  // Roset lengkung atas kaca
  const pMidL = wallPt(u0, archV);
  const pMidR = wallPt(u1, archV);
  c.beginPath();
  c.moveTo(pMidL.x, pMidL.y);
  c.lineTo(pMidR.x, pMidR.y);
  c.stroke();

  // Kilau kaca tipis diagonal
  const g0 = wallPt(u0, vBot + (vTop - vBot) * 0.25);
  const g1 = wallPt(u0 + (u1 - u0) * 0.55, vTop);
  const g2 = wallPt(u0 + (u1 - u0) * 0.80, vTop);
  const g3 = wallPt(u0, vBot + (vTop - vBot) * 0.52);
  drawPoly(
    c,
    [
      [g0.x, g0.y],
      [g1.x, g1.y],
      [g2.x, g2.y],
      [g3.x, g3.y],
    ],
    'rgba(255, 255, 255, 0.11)',
    null,
  );
  c.restore();

  // 3. Bingkai lengkung luar tebal + garis trim emas/bevel
  c.save();
  traceArch();
  c.strokeStyle = frameColor;
  c.lineWidth = 8.5;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = trimColor;
  c.lineWidth = 2.2;
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  traceArch(0, 0);
  c.stroke();

  // Ambang jendela batu/kayu 3D menonjol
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
    frameColor,
    ARENA_INK,
    2.2,
  );
  c.restore();
}

/**
 * Tekstur pasangan batu bata / blok batu kastil dengan nat, variasi warna & bevel perspektif!
 */
export function drawPerspectiveStoneWallTexture(
  c: CanvasRenderingContext2D,
  wallPt: (u: number, v: number) => { x: number; y: number },
  rows: number,
  cols: number,
  mortarColor: string,
  tintLight: string,
  tintDark: string,
): void {
  c.save();
  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    const offset = r % 2 === 0 ? 0 : 0.5 / cols;
    for (let col = -1; col <= cols; col++) {
      const u0 = Math.max(0, col / cols + offset);
      const u1 = Math.min(1, (col + 1) / cols + offset);
      if (u1 <= u0 + 0.004) continue;
      const hash = ((r * 31 + col * 17) & 7);
      if (hash === 0 || hash === 3 || hash === 5) {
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
          hash === 0 ? tintLight : tintDark,
          null,
        );
      }
      // Garis nat vertikal tiap blok
      const vBotP = wallPt(u0, v0);
      const vTopP = wallPt(u0, v1);
      c.strokeStyle = mortarColor;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(vBotP.x, vBotP.y);
      c.lineTo(vTopP.x, vTopP.y);
      c.stroke();
    }
    // Garis nat horizontal mengikuti perspektif
    const hL = wallPt(0, v0);
    const hR = wallPt(1, v0);
    c.strokeStyle = mortarColor;
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(hL.x, hL.y);
    c.lineTo(hR.x, hR.y);
    c.stroke();
  }
  c.restore();
}

/**
 * Tekstur panel kayu wainscoting / papan vertikal perspektif dengan serat halus & paku keling!
 */
export function drawPerspectiveWoodWainscot(
  c: CanvasRenderingContext2D,
  wallPt: (u: number, v: number) => { x: number; y: number },
  vTop: number,
  panels: number,
  woodMain: string,
  woodDark: string,
  trimColor: string,
): void {
  const bL = wallPt(0, 0);
  const bR = wallPt(1, 0);
  const tR = wallPt(1, vTop);
  const tL = wallPt(0, vTop);
  drawPoly(
    c,
    [
      [bL.x, bL.y + 24],
      [bR.x, bR.y + 24],
      [tR.x, tR.y],
      [tL.x, tL.y],
    ],
    woodMain,
    ARENA_INK,
    2.2,
  );
  c.save();
  for (let i = 0; i < panels; i++) {
    const u0 = i / panels + 0.008;
    const u1 = (i + 1) / panels - 0.008;
    const p0 = wallPt(u0, 0.025);
    const p1 = wallPt(u1, 0.025);
    const p2 = wallPt(u1, vTop - 0.025);
    const p3 = wallPt(u0, vTop - 0.025);
    drawPoly(
      c,
      [
        [p0.x, p0.y],
        [p1.x, p1.y],
        [p2.x, p2.y],
        [p3.x, p3.y],
      ],
      woodDark,
      trimColor,
      1.3,
    );
  }
  // Rel lis kayu atas wainscoting
  const rL = wallPt(0, vTop);
  const rR = wallPt(1, vTop);
  c.strokeStyle = trimColor;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(rL.x, rL.y);
  c.lineTo(rR.x, rR.y);
  c.stroke();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

/**
 * Pilar 3D Berdiri Bebas (Objek Lapisan 4 terpisah dari tembok!) lengkap dengan:
 * - Bayangan jatuh ke dinding belakang,
 * - Sisi depan terang + sisi samping terbayang 3D,
 * - Alur kolom fluted, alas plinth, dan kapital berukir!
 */
export function drawFreestanding3DPillar(
  c: CanvasRenderingContext2D,
  x: number,
  topY: number,
  botY: number,
  wFront: number,
  wSide: number,
  sideDir: 1 | -1,
  colFrontLight: string,
  colFrontDark: string,
  colSide: string,
  colTrim: string,
  fluted = true,
): void {
  const h = Math.max(40, botY - topY);
  c.save();

  // 1. Bayangan jatuh lembut di dinding belakang (langsung menciptakan separasi 3D!)
  c.fillStyle = 'rgba(10, 4, 22, 0.34)';
  c.fillRect(x + (sideDir === 1 ? wFront * 0.45 : -wFront * 0.45 - wSide - 16), topY, wSide + 22, h + 14);

  // 2. Sisi samping 3D pilar (ketebalan nyata!)
  const sx = sideDir === 1 ? x + wFront * 0.5 : x - wFront * 0.5 - wSide;
  c.fillStyle = colSide;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.fillRect(sx, topY, wSide, h);
  c.strokeRect(sx, topY, wSide, h);

  // 3. Muka depan pilar bergradasi silindris
  const fg = c.createLinearGradient(x - wFront * 0.5, topY, x + wFront * 0.5, topY);
  fg.addColorStop(0, sideDir === 1 ? colFrontLight : colFrontDark);
  fg.addColorStop(0.45, colFrontLight);
  fg.addColorStop(1, sideDir === 1 ? colFrontDark : colFrontLight);
  c.fillStyle = fg;
  c.fillRect(x - wFront * 0.5, topY, wFront, h);
  c.strokeRect(x - wFront * 0.5, topY, wFront, h);

  // 4. Alur vertikal fluted
  if (fluted) {
    c.strokeStyle = 'rgba(24, 12, 42, 0.24)';
    c.lineWidth = 1.6;
    for (let k = -1; k <= 1; k++) {
      const fx = x + k * (wFront * 0.24);
      c.beginPath();
      c.moveTo(fx, topY + 26);
      c.lineTo(fx, botY - 26);
      c.stroke();
    }
  }

  // 5. Kapital atas & alas plinth bawah berundak 3D
  const capW = wFront + wSide + 14;
  const capX = sideDir === 1 ? x - wFront * 0.5 - 7 : x - wFront * 0.5 - wSide - 7;
  c.fillStyle = colTrim;
  c.beginPath();
  c.roundRect(capX, topY - 4, capW, 18, 4);
  c.fill();
  c.stroke();
  c.fillStyle = colFrontLight;
  c.beginPath();
  c.roundRect(capX + 5, topY + 14, capW - 10, 10, 3);
  c.fill();
  c.stroke();

  c.fillStyle = colTrim;
  c.beginPath();
  c.roundRect(capX, botY - 18, capW, 20, 4);
  c.fill();
  c.stroke();
  c.restore();
}

/**
 * Tirai beludru berlipat 3D dramatis (untuk sudut atas latar depan / jendela kastil)
 */
export function drawDrapedVelvetCurtain(
  c: CanvasRenderingContext2D,
  anchorX: number,
  topY: number,
  botY: number,
  width: number,
  side: 'left' | 'right',
  colBright: string,
  colMid: string,
  colDeep: string,
  goldTrim: string,
): void {
  const dir = side === 'left' ? 1 : -1;
  const h = botY - topY;
  const tieY = topY + h * 0.56;
  const edgeInnerTop = anchorX + dir * width;
  const edgeTie = anchorX + dir * (width * 0.38);
  const edgeInnerBot = anchorX + dir * (width * 0.62);

  c.save();
  // Bayangan jatuh tirai
  c.fillStyle = 'rgba(10, 4, 22, 0.32)';
  c.beginPath();
  c.moveTo(anchorX, topY);
  c.lineTo(edgeInnerTop + dir * 10, topY);
  c.quadraticCurveTo(edgeTie + dir * 14, tieY, edgeInnerBot + dir * 10, botY);
  c.lineTo(anchorX, botY);
  c.closePath();
  c.fill();

  // Badan utama tirai berlipat
  const g = c.createLinearGradient(anchorX, topY, edgeInnerTop, topY);
  g.addColorStop(0, colDeep);
  g.addColorStop(0.35, colBright);
  g.addColorStop(0.68, colMid);
  g.addColorStop(1, colDeep);
  c.fillStyle = g;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(anchorX, topY);
  c.lineTo(edgeInnerTop, topY);
  c.bezierCurveTo(
    edgeInnerTop - dir * width * 0.14,
    topY + h * 0.28,
    edgeTie + dir * width * 0.14,
    tieY - h * 0.08,
    edgeTie,
    tieY,
  );
  c.bezierCurveTo(
    edgeTie + dir * width * 0.18,
    tieY + h * 0.14,
    edgeInnerBot + dir * width * 0.04,
    botY - h * 0.12,
    edgeInnerBot,
    botY,
  );
  c.lineTo(anchorX, botY);
  c.closePath();
  c.fill();
  c.stroke();

  // Garis lipatan kain (pleats) mengikuti lengkungan ikatan
  c.strokeStyle = 'rgba(20, 6, 32, 0.35)';
  c.lineWidth = 2.2;
  for (let i = 1; i <= 3; i++) {
    const f = i / 4;
    const xT = anchorX + dir * width * f;
    const xM = anchorX + dir * (width * 0.38) * f;
    const xB = anchorX + dir * (width * 0.62) * f;
    c.beginPath();
    c.moveTo(xT, topY);
    c.quadraticCurveTo(xM, tieY, xB, botY);
    c.stroke();
  }

  // Pita tepi emas + tali pengikat berumbai
  c.strokeStyle = goldTrim;
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(edgeInnerTop - dir * 3, topY);
  c.quadraticCurveTo(edgeTie - dir * 3, tieY, edgeInnerBot - dir * 3, botY);
  c.stroke();

  c.fillStyle = goldTrim;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(
    side === 'left' ? anchorX - 2 : edgeTie - 4,
    tieY - 6,
    Math.abs(edgeTie - anchorX) + 8,
    12,
    6,
  );
  c.fill();
  c.stroke();

  // Rumbai emas menggantung
  c.beginPath();
  c.moveTo(edgeTie, tieY + 6);
  c.lineTo(edgeTie - 5, tieY + 26);
  c.lineTo(edgeTie + 5, tieY + 26);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

/**
 * Kristal 3D berfaset dalam (es / ametis / amber) dengan sisi terang, gelap, dan kilau internal!
 */
export function drawFacetedCrystalSpire(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  w: number,
  h: number,
  tiltRad: number,
  colLight: string,
  colMid: string,
  colDark: string,
  colCoreGlow: string,
): void {
  c.save();
  c.translate(bx, by);
  c.rotate(tiltRad);

  drawRadialGlow(c, 0, -h * 0.45, 4, Math.max(w * 1.4, h * 0.55), colCoreGlow, 'rgba(0, 0, 0, 0)');

  // Faset kiri (terang)
  drawPoly(
    c,
    [
      [-w * 0.42, 0],
      [-w * 0.54, -h * 0.68],
      [0, -h],
      [0, -h * 0.16],
    ],
    colLight,
    ARENA_INK,
    2.2,
  );
  // Faset kanan (bayangan)
  drawPoly(
    c,
    [
      [0, -h * 0.16],
      [0, -h],
      [w * 0.52, -h * 0.64],
      [w * 0.40, 0],
    ],
    colDark,
    ARENA_INK,
    2.2,
  );
  // Faset depan bawah (tengah bercahaya)
  drawPoly(
    c,
    [
      [-w * 0.42, 0],
      [0, -h * 0.16],
      [w * 0.40, 0],
    ],
    colMid,
    ARENA_INK,
    1.8,
  );
  // Kilau bevel putih tajam di rusuk tengah
  c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(0, -h * 0.94);
  c.lineTo(0, -h * 0.22);
  c.stroke();

  c.fillStyle = 'rgba(255, 255, 255, 0.45)';
  c.beginPath();
  c.moveTo(-w * 0.14, -h * 0.78);
  c.lineTo(-w * 0.34, -h * 0.54);
  c.lineTo(-w * 0.10, -h * 0.42);
  c.closePath();
  c.fill();
  c.restore();
}

export function drawGear(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  rot: number,
  fill: string,
  rimFill: string,
  hubFill: string,
  stroke = ARENA_INK,
): void {
  const innerR = outerR * 0.78;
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
  c.strokeStyle = stroke;
  c.lineWidth = Math.max(1.6, outerR * 0.042);
  c.lineJoin = 'round';
  c.stroke();

  c.fillStyle = rimFill;
  c.beginPath();
  c.arc(0, 0, outerR * 0.62, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = 'rgba(18, 10, 30, 0.56)';
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2;
    c.beginPath();
    c.arc(Math.cos(a) * outerR * 0.38, Math.sin(a) * outerR * 0.38, outerR * 0.13, 0, Math.PI * 2);
    c.fill();
  }

  c.fillStyle = hubFill;
  c.beginPath();
  c.arc(0, 0, outerR * 0.22, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = 'rgba(255, 250, 224, 0.7)';
  c.beginPath();
  c.arc(-outerR * 0.06, -outerR * 0.06, Math.max(1.8, outerR * 0.07), 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function drawHangingLantern(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  chainLen: number,
  scale: number,
  bodyColor: string,
  glowColor: string,
  swayRad = 0,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(swayRad);
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, chainLen);
  c.stroke();

  c.translate(0, chainLen);
  c.scale(scale, scale);
  drawRadialGlow(c, 0, 16, 4, 54, glowColor, 'rgba(255, 220, 120, 0)');

  c.fillStyle = bodyColor;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-15, 6);
  c.lineTo(0, -7);
  c.lineTo(15, 6);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#fff9d6';
  c.beginPath();
  c.roundRect(-9.5, 6, 19, 21, 4);
  c.fill();
  c.stroke();

  c.strokeStyle = bodyColor;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(0, 6);
  c.lineTo(0, 27);
  c.moveTo(-9.5, 16.5);
  c.lineTo(9.5, 16.5);
  c.stroke();

  c.fillStyle = bodyColor;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-11, 26, 22, 5.5, 2);
  c.fill();
  c.stroke();
  c.restore();
}

export function drawBannerFlag(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillTop: string,
  fillBot: string,
  trimColor: string,
  emblem?: 'crown' | 'star' | 'gear' | 'anchor' | 'note' | 'snowflake' | 'leaf' | 'sun' | 'prism',
): void {
  c.save();
  // Bayangan jatuh tipis ke dinding
  c.fillStyle = 'rgba(12, 5, 24, 0.30)';
  c.beginPath();
  c.moveTo(x - w * 0.45 + 6, y + 6);
  c.lineTo(x + w * 0.55 + 6, y + 6);
  c.lineTo(x + w * 0.55 + 6, y + h * 0.84 + 6);
  c.lineTo(x + 6, y + h + 6);
  c.lineTo(x - w * 0.45 + 6, y + h * 0.84 + 6);
  c.closePath();
  c.fill();

  c.fillStyle = '#e5b85c';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(x - w * 0.60, y - 5, w * 1.20, 8, 4);
  c.fill();
  c.stroke();

  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fillTop);
  g.addColorStop(1, fillBot);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - w * 0.5, y + 2);
  c.lineTo(x + w * 0.5, y + 2);
  c.lineTo(x + w * 0.5, y + h * 0.82);
  c.lineTo(x, y + h);
  c.lineTo(x - w * 0.5, y + h * 0.82);
  c.closePath();
  c.fill();
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.4;
  c.stroke();

  c.strokeStyle = trimColor;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(x - w * 0.38, y + 9);
  c.lineTo(x + w * 0.38, y + 9);
  c.lineTo(x + w * 0.38, y + h * 0.77);
  c.lineTo(x, y + h * 0.90);
  c.lineTo(x - w * 0.38, y + h * 0.77);
  c.closePath();
  c.stroke();

  const ey = y + h * 0.44;
  if (emblem === 'star') {
    drawStar4(c, x, ey, w * 0.25, trimColor);
  } else if (emblem === 'crown') {
    c.fillStyle = trimColor;
    c.beginPath();
    c.moveTo(x - w * 0.24, ey + 8);
    c.lineTo(x - w * 0.24, ey - 6);
    c.lineTo(x - w * 0.09, ey);
    c.lineTo(x, ey - 10);
    c.lineTo(x + w * 0.09, ey);
    c.lineTo(x + w * 0.24, ey - 6);
    c.lineTo(x + w * 0.24, ey + 8);
    c.closePath();
    c.fill();
  } else if (emblem === 'gear') {
    drawGear(c, x, ey, w * 0.22, 8, 0.2, trimColor, fillTop, trimColor, ARENA_INK);
  } else if (emblem === 'sun') {
    drawRadialGlow(c, x, ey, 2, w * 0.28, trimColor, 'rgba(255, 210, 100, 0)');
    c.fillStyle = trimColor;
    c.beginPath();
    c.arc(x, ey, w * 0.14, 0, Math.PI * 2);
    c.fill();
  } else if (emblem === 'snowflake') {
    c.strokeStyle = trimColor;
    c.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      c.beginPath();
      c.moveTo(x - Math.cos(a) * w * 0.22, ey - Math.sin(a) * w * 0.22);
      c.lineTo(x + Math.cos(a) * w * 0.22, ey + Math.sin(a) * w * 0.22);
      c.stroke();
    }
  } else if (emblem === 'prism') {
    c.fillStyle = trimColor;
    c.beginPath();
    c.moveTo(x, ey - w * 0.24);
    c.lineTo(x + w * 0.2, ey);
    c.lineTo(x, ey + w * 0.24);
    c.lineTo(x - w * 0.2, ey);
    c.closePath();
    c.fill();
  } else if (emblem === 'anchor' || emblem === 'note' || emblem === 'leaf') {
    c.fillStyle = trimColor;
    c.beginPath();
    c.arc(x, ey, w * 0.14, 0, Math.PI * 2);
    c.fill();
    drawStar4(c, x, ey, w * 0.2, '#fff9df');
  }
  c.restore();
}

/**
 * Menggambar lantai perspektif sudut serong 2-titik yang menyatu tepat dengan
 * dasar kedua dinding `buildAngledCornerWalls`, lengkap dengan baseboard 3D,
 * papan/ubin dengan variasi warna natural, dan bayangan AO kontak dinding!
 */
export function drawAngledPerspectiveFloor(
  c: CanvasRenderingContext2D,
  cam: ArenaCamera,
  cornerWx: number,
  colorFar: string,
  colorMid: string,
  colorNear: string,
  seamColor: string,
  baseboardColor: string,
  baseboardTrim: string,
  cols = 16,
  rows = 9,
): void {
  const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, cornerWx, 760);
  const pLeftNear = leftWallPoint(0, 0);
  const pCorner = leftWallPoint(1, 0);
  const pRightNear = rightWallPoint(1, 0);

  const floorTopY = Math.min(pLeftNear.y, pCorner.y, pRightNear.y);
  const g = c.createLinearGradient(0, floorTopY, 0, cam.height);
  g.addColorStop(0, colorFar);
  g.addColorStop(0.42, colorMid);
  g.addColorStop(1, colorNear);

  // Poligon lantai penuh tepat mengikuti sudut dasar kedua dinding!
  c.save();
  c.beginPath();
  c.moveTo(-10, pLeftNear.y);
  c.lineTo(pLeftNear.x, pLeftNear.y);
  c.lineTo(pCorner.x, pCorner.y);
  c.lineTo(pRightNear.x, pRightNear.y);
  c.lineTo(cam.width + 10, pRightNear.y);
  c.lineTo(cam.width + 10, cam.height + 10);
  c.lineTo(-10, cam.height + 10);
  c.closePath();
  c.fillStyle = g;
  c.fill();

  c.clip();

  // Garis konvergensi perspektif + variasi nuansa papan/ubin
  c.strokeStyle = seamColor;
  c.lineWidth = 1.4;
  for (let i = -cols; i <= cols; i++) {
    const wx = i * 108;
    const pFar = cam.proj(wx, 0, 920);
    const pNear = cam.proj(wx, 0, -40);
    c.beginPath();
    c.moveTo(pFar.x, pFar.y);
    c.lineTo(pNear.x, pNear.y);
    c.stroke();
  }
  for (let r = 1; r <= rows; r++) {
    const wz = 880 - (r / rows) * 880;
    const pL = cam.proj(-1650, 0, wz);
    const pR = cam.proj(1650, 0, wz);
    c.beginPath();
    c.moveTo(pL.x, pL.y);
    c.lineTo(pR.x, pR.y);
    c.stroke();
  }

  // Bayangan AO lembut memanjang mengikuti kemiringan sudut kedua dinding!
  c.strokeStyle = 'rgba(10, 4, 22, 0.50)';
  c.lineWidth = 26;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-10, pLeftNear.y + 8);
  c.lineTo(pLeftNear.x, pLeftNear.y + 8);
  c.lineTo(pCorner.x, pCorner.y + 8);
  c.lineTo(pRightNear.x, pRightNear.y + 8);
  c.lineTo(cam.width + 10, pRightNear.y + 8);
  c.stroke();
  c.restore();

  // Lis baseboard 3D sepanjang garis pertemuan dinding-lantai
  const bL0 = leftWallPoint(0, 0.032);
  const bC = leftWallPoint(1, 0.032);
  const bR1 = rightWallPoint(1, 0.032);
  drawPoly(
    c,
    [
      [pLeftNear.x, pLeftNear.y + 2],
      [pCorner.x, pCorner.y + 2],
      [bC.x, bC.y],
      [bL0.x, bL0.y],
    ],
    baseboardColor,
    ARENA_INK,
    2,
  );
  drawPoly(
    c,
    [
      [pCorner.x, pCorner.y + 2],
      [pRightNear.x, pRightNear.y + 2],
      [bR1.x, bR1.y],
      [bC.x, bC.y],
    ],
    baseboardColor,
    ARENA_INK,
    2,
  );
  c.strokeStyle = baseboardTrim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(bL0.x, bL0.y);
  c.lineTo(bC.x, bC.y);
  c.lineTo(bR1.x, bR1.y);
  c.stroke();
}

/**
 * Podium / Dais Takhta Boss Bertingkat 2-Undakan 3D (terkunci di bawah Boss pada +505, 0, 650)
 * lengkap dengan cahaya latar teater agar eksistensi Boss sangat menonjol!
 */
export function drawBossThroneDais(
  c: CanvasRenderingContext2D,
  cam: ArenaCamera,
  wx: number,
  wz: number,
  rxWorld: number,
  rzWorld: number,
  heightWorld: number,
  topColor1: string,
  topColor2: string,
  sideColor: string,
  rimColor: string,
  glowColor: string,
): void {
  const drawTier = (scaleR: number, baseY: number, tierH: number) => {
    const centerTop = cam.proj(wx, baseY + tierH, wz);
    const centerBot = cam.proj(wx, baseY, wz);
    const edgeR = cam.proj(wx + rxWorld * scaleR, baseY + tierH, wz);
    const edgeF = cam.proj(wx, baseY + tierH, wz - rzWorld * scaleR);
    const rx = Math.max(26, Math.abs(edgeR.x - centerTop.x));
    const ry = Math.max(11, Math.abs(edgeF.y - centerTop.y));

    c.save();
    if (baseY === 0) {
      // Bayangan jatuh podium & sorotan lantai lembut
      c.fillStyle = 'rgba(10, 4, 22, 0.52)';
      c.beginPath();
      c.ellipse(centerBot.x, centerBot.y + 6, rx * 1.18, ry * 1.20, 0, 0, Math.PI * 2);
      c.fill();

      drawRadialGlow(c, centerBot.x, centerBot.y, rx * 0.25, rx * 1.48, glowColor, 'rgba(0,0,0,0)');
    }

    // Dinding samping undakan
    c.fillStyle = sideColor;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.ellipse(centerTop.x, centerTop.y, rx, ry, 0, 0, Math.PI);
    c.lineTo(centerTop.x - rx, centerBot.y);
    c.ellipse(centerBot.x, centerBot.y, rx, ry, 0, Math.PI, 0, true);
    c.closePath();
    c.fill();
    c.stroke();

    // Permukaan atas undakan
    const tg = c.createRadialGradient(centerTop.x, centerTop.y - ry * 0.2, rx * 0.1, centerTop.x, centerTop.y, rx);
    tg.addColorStop(0, topColor1);
    tg.addColorStop(1, topColor2);
    c.fillStyle = tg;
    c.beginPath();
    c.ellipse(centerTop.x, centerTop.y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = rimColor;
    c.lineWidth = 3.2;
    c.stroke();

    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(centerTop.x, centerTop.y, rx + 1.6, ry + 1.6, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  };

  drawTier(1.16, 0, heightWorld * 0.52);
  drawTier(0.92, heightWorld * 0.48, heightWorld * 0.52);
}

/**
 * Sorotan panggung teater dramatis (key light cone + backdrop contrast vignette)
 * yang membuat eksistensi Boss selalu menonjol 100% terang & tajam di atas podiumnya!
 */
export function drawBossStageSpotlight(
  c: CanvasRenderingContext2D,
  cam: ArenaCamera,
  beamColorTop: string,
  beamColorBot: string,
  haloColor: string,
  t: number,
  reduceMotion: boolean,
): void {
  const bx = cam.bossX;
  const by = cam.bossFloorY;
  const pulse = reduceMotion ? 1 : 0.92 + Math.sin(t * 2.2) * 0.08;
  c.save();
  // Kerucut sorotan teater dari atas menuju podium Boss
  drawGodRay(
    c,
    bx - 42,
    -20,
    115,
    bx + 8,
    by + 28,
    310 * pulse,
    beamColorTop,
    beamColorBot,
  );
  // Lingkaran cahaya lembut tepat di belakang siluet Boss agar kontras sangat tinggi
  drawRadialGlow(c, bx, by - 98, 22, 172 * pulse, haloColor, 'rgba(0, 0, 0, 0)');
  c.restore();
}
