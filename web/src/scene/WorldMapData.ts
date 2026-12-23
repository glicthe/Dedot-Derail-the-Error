/**
 * Data Geometri & Topologi Benua Ludoria Storybook 2.5D: "Dedot: Derail the Error"
 *
 * Arsitektur peta Benua Ludoria storybook 2.5D (5 Wilayah: Smaragdia, Heinos,
 * Elponcho, Dalaguna Esteban, dan Bismuth):
 *  - Satu benua organik bergradasi lembut antar-bioma (ZERO garis batas kotak antar wilayah!)
 *  - 17 jalur rel kereta 100% PLANAR & ASIMETRIS MURNI (setiap jalur diukir unik sendiri:
 *    ZERO mirror kiri-kanan, ZERO wesel silang tengah jalan, ZERO rel bertumpuk/bersilangan!)
 *  - Parameterisasi panjang busur (arc-length) presisi -> jarak bantalan rel 100% seragam (18 px)
 *  - 2 sungai meliuk ekstrem dengan jembatan batu otomatis HANYA pada titik penyeberangan sungai
 *  - 52 jenis prop unik khas tiap bioma dengan filter anti-tumpuk (prop-to-prop & infrastruktur)
 *    sehingga seluruh wilayah Benua Ludoria kaya cerita & merata tanpa klaster menumpuk!
 */

export const WORLD_W = 2600;
export const WORLD_H = 2040;

export const HOME_NODE_ID = 'home_castle';

export interface WorldPoint {
  x: number;
  y: number;
}

export interface SplinePose {
  x: number;
  y: number;
  tx: number;
  ty: number;
  dist: number;
}

export interface WorldStationSpec {
  id: string;
  x: number;
  y: number;
  regionId: number;
  landmarkKind:
    | 'toy_castle'
    | 'clock_bastion'
    | 'spring_workshop'
    | 'tesla_tower'
    | 'music_gazebo'
    | 'sandstone_clock'
    | 'chime_conservatory'
    | 'duck_watermill'
    | 'block_fortress'
    | 'bath_lighthouse'
    | 'prism_obelisk'
    | 'somnus_citadel';
}

export interface ScenicTrack {
  id: string;
  from: string;
  to: string;
  stageMin: number;
  stageMax: number;
  waypoints: Array<[number, number]>;
  /** Dense arc-length parameterized samples along the winding spline */
  samples: SplinePose[];
  totalLength: number;
  /** Bridge intervals [distStart, distEnd] auto-detected strictly where track crosses a river */
  bridgeSpans: Array<[number, number]>;
}

/** Smooth feathered watercolor/pastel biome wash (ZERO sharp border strokes!) */
export interface BiomeColorWash {
  id: string;
  stage: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotation: number;
  coreColor: string;
  midColor: string;
  edgeColor: string;
  opacity: number;
}

export interface WindingRiver {
  id: string;
  name: string;
  width: number;
  bankWidth: number;
  waterColor: string;
  deepColor: string;
  bankColor: string;
  waypoints: Array<[number, number]>;
  samples: SplinePose[];
  totalLength: number;
  waterfall?: { x: number; y: number; poolX: number; poolY: number; poolRx: number; poolRy: number };
}

export interface CoastalIslet {
  points: Array<[number, number]>;
  topColor: string;
  sideColor: string;
  reefRadius: number;
  hasPalm?: boolean;
  hasRock?: boolean;
  hasBeacon?: boolean;
}

export interface CoastalHarbor {
  id: string;
  /** Exact shoreline point where sand meets sea */
  shoreX: number;
  shoreY: number;
  /** Outward angle into ocean (radians) */
  outAngle: number;
  length: number;
  hasBoat: boolean;
  boatColor: string;
  regionStage: number;
}

export interface RegionMeta {
  id: number;
  stage: number;
  name: string;
  subtitle: string;
  moduleSummary: string;
  center: WorldPoint;
  labelPos: WorldPoint;
  badgeColor: string;
}

export type PropKind =
  | 'pine'
  | 'snow_pine'
  | 'oak'
  | 'autumn_tree'
  | 'lavender_tree'
  | 'fairy_tree'
  | 'palm'
  | 'cottage'
  | 'autumn_cottage'
  | 'snow_cabin'
  | 'windmill'
  | 'rock_mesa'
  | 'moss_crag'
  | 'alpine_boulder'
  | 'crystal_monolith'
  | 'snow_peak'
  | 'amethyst_peak'
  | 'mushroom'
  | 'crystal_purple'
  | 'crystal_aqua'
  | 'lighthouse'
  | 'bush'
  | 'flower_patch'
  | 'fence'
  | 'hay_bale'
  | 'ruin_arch'
  | 'cactus'
  | 'starfish'
  | 'carnival_tent'
  | 'desert_oasis'
  // 22 landmark & prop khas tiap bioma
  | 'wooden_well'
  | 'market_stall'
  | 'orchard_wagon'
  | 'beach_umbrella'
  | 'sandcastle'
  | 'water_tower'
  | 'sundial_plaza'
  | 'canyon_arch'
  | 'nomad_camp'
  | 'fossil_rib'
  | 'snowman'
  | 'ice_igloo'
  | 'alpine_lodge'
  | 'pumpkin_patch'
  | 'maple_gazebo'
  | 'timber_watchtower'
  | 'coral_gazebo'
  | 'giant_seashell'
  | 'star_observatory'
  | 'lavender_lantern'
  | 'amethyst_spire'
  | 'celestial_orrery';

export interface WorldProp {
  kind: PropKind;
  x: number;
  y: number;
  scale: number;
  variant: number;
  flip?: boolean;
  regionStage: number;
}

export interface OceanVessel {
  kind: 'sloop' | 'caravel' | 'origami' | 'tugboat';
  x: number;
  y: number;
  scale: number;
  variant: number;
  dir: 1 | -1;
  patrolAmp: number;
  phase: number;
}

export interface CloudFogPuff {
  stage: number;
  x: number;
  y: number;
  scale: number;
  variant: 0 | 1 | 2 | 3 | 4 | 5;
  flip?: boolean;
  driftSpeed: number;
  driftAmp: number;
  driftPhase: number;
  layer: 'back' | 'mid' | 'front';
}

// ============================================================================
// 0. CENTRIPETAL CATMULL-ROM SPLINE & TRUE ARC-LENGTH SAMPLING ENGINE
// ============================================================================

function evalCatmullRomPoint(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number,
): [number, number] {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

export function buildArcLengthSpline(
  waypoints: Array<[number, number]>,
  subdivPerSeg = 36,
): { samples: SplinePose[]; totalLength: number } {
  const n = waypoints.length;
  if (n < 2) {
    const p = waypoints[0] ?? [0, 0];
    return { samples: [{ x: p[0], y: p[1], tx: 1, ty: 0, dist: 0 }], totalLength: 0 };
  }

  const raw: Array<[number, number]> = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(n - 1, i + 2)];
    for (let s = 0; s < subdivPerSeg; s++) {
      raw.push(evalCatmullRomPoint(p0, p1, p2, p3, s / subdivPerSeg));
    }
  }
  raw.push(waypoints[n - 1]);

  const samples: SplinePose[] = [];
  let accum = 0;
  for (let i = 0; i < raw.length; i++) {
    const [x, y] = raw[i];
    if (i > 0) {
      accum += Math.hypot(x - raw[i - 1][0], y - raw[i - 1][1]);
    }
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    samples.push({ x, y, tx: dx / len, ty: dy / len, dist: accum });
  }
  return { samples, totalLength: accum };
}

export function evalSplineAtDistance(
  samples: SplinePose[],
  totalLength: number,
  d: number,
): SplinePose {
  if (samples.length === 0) return { x: 0, y: 0, tx: 1, ty: 0, dist: 0 };
  if (d <= 0) return samples[0];
  if (d >= totalLength) return samples[samples.length - 1];

  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].dist <= d) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = Math.max(1e-5, b.dist - a.dist);
  const u = (d - a.dist) / span;
  const tx = a.tx + (b.tx - a.tx) * u;
  const ty = a.ty + (b.ty - a.ty) * u;
  const tl = Math.hypot(tx, ty) || 1;
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    tx: tx / tl,
    ty: ty / tl,
    dist: d,
  };
}

export function evalTrack(tr: ScenicTrack, t: number): { x: number; y: number; tx: number; ty: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const pose = evalSplineAtDistance(tr.samples, tr.totalLength, clamped * tr.totalLength);
  return { x: pose.x, y: pose.y, tx: pose.tx, ty: pose.ty };
}

// ============================================================================
// 1. KOORDINAT 12 STASIUN ASIMETRIS ALAMI + 2 SUNGAI MELIUK EKSTREM
// ============================================================================

export const WORLD_STATIONS: Record<string, WorldStationSpec> = {
  // Markas Awal: Teluk Kerajaan Selatan (Istana Agung Dedot!)
  [HOME_NODE_ID]: {
    id: HOME_NODE_ID,
    x: 1270,
    y: 1685,
    regionId: 0,
    landmarkKind: 'toy_castle',
  },

  // Wilayah 1: Asimetris alami (barat lebih ke utara & tengah, timur lebih menjorok ke kebun pesisir)
  s1_quad: {
    id: 's1_quad',
    x: 725,
    y: 1462,
    regionId: 1,
    landmarkKind: 'clock_bastion',
  },
  s1_trans: {
    id: 's1_trans',
    x: 1862,
    y: 1524,
    regionId: 1,
    landmarkKind: 'spring_workshop',
  },

  // Wilayah 2: Tebing Kincir (agak selatan) · Sabana Oasis (sedikit timur) · Ngarai Merah (agak utara)
  s2_cubic: {
    id: 's2_cubic',
    x: 512,
    y: 1128,
    regionId: 2,
    landmarkKind: 'tesla_tower',
  },
  s2_wave: {
    id: 's2_wave',
    x: 1304,
    y: 1152,
    regionId: 2,
    landmarkKind: 'music_gazebo',
  },
  s2_trig: {
    id: 's2_trig',
    x: 2048,
    y: 1068,
    regionId: 2,
    landmarkKind: 'sandstone_clock',
  },

  // Wilayah 3: Punggung Salju · Lembah Maple (sedikit timur-selatan) · Tebing Terakota
  s3_harmonic: {
    id: 's3_harmonic',
    x: 632,
    y: 788,
    regionId: 3,
    landmarkKind: 'chime_conservatory',
  },
  s3_ode: {
    id: 's3_ode',
    x: 1352,
    y: 852,
    regionId: 3,
    landmarkKind: 'duck_watermill',
  },
  s3_quartic: {
    id: 's3_quartic',
    x: 1966,
    y: 768,
    regionId: 3,
    landmarkKind: 'block_fortress',
  },

  // Wilayah 4: Laguna Koral & Teras Lavender (terbuka luas di utara Sungai Kristal, bebas awan Bismuth!)
  s4_ode: {
    id: 's4_ode',
    x: 842,
    y: 536,
    regionId: 4,
    landmarkKind: 'bath_lighthouse',
  },
  s4_cubic: {
    id: 's4_cubic',
    x: 1774,
    y: 526,
    regionId: 4,
    landmarkKind: 'prism_obelisk',
  },

  // Wilayah 5 (Bismuth): Observatorium Kristal Bismuth Konduktor Astro-Pom di puncak utara luas
  s5_boss: {
    id: 's5_boss',
    x: 1326,
    y: 178,
    regionId: 5,
    landmarkKind: 'somnus_citadel',
  },
};

function makeRiver(cfg: Omit<WindingRiver, 'samples' | 'totalLength'>): WindingRiver {
  const { samples, totalLength } = buildArcLengthSpline(cfg.waypoints, 42);
  return { ...cfg, samples, totalLength };
}

/** 2 Sungai Alami Meliuk Ekstrem dengan Oxbow, Air Terjun & Muara Pesisir! */
export const WINDING_RIVERS: WindingRiver[] = [
  makeRiver({
    id: 'south_emerald_river',
    name: 'Sungai Zamrud Lembah',
    width: 38,
    bankWidth: 56,
    waterColor: '#3ec7f0',
    deepColor: '#229bd0',
    bankColor: '#e2d2a0',
    waypoints: [
      [485, 1300],
      [605, 1338],
      [755, 1358],
      [940, 1318],
      [1105, 1282],
      [1265, 1362],
      [1425, 1412],
      [1585, 1325],
      [1745, 1345],
      [1915, 1418],
      [2155, 1385],
    ],
    waterfall: {
      x: 452,
      y: 1242,
      poolX: 488,
      poolY: 1304,
      poolRx: 54,
      poolRy: 30,
    },
  }),
  makeRiver({
    id: 'north_crystal_river',
    name: 'Sungai Kristal Ngarai',
    width: 44,
    bankWidth: 64,
    waterColor: '#2ecbc8',
    deepColor: '#199aa8',
    bankColor: '#cce8de',
    waypoints: [
      [355, 588],
      [515, 622],
      [685, 608],
      [855, 678],
      [1045, 682],
      [1215, 580],
      [1395, 575],
      [1565, 672],
      [1745, 658],
      [1925, 576],
      [2185, 598],
    ],
    waterfall: {
      x: 378,
      y: 545,
      poolX: 425,
      poolY: 598,
      poolRx: 44,
      poolRy: 24,
    },
  }),
];

export function distanceToNearestRiver(x: number, y: number): { dist: number; riverWidth: number } {
  let best = Infinity;
  let bestW = 0;
  for (const rv of WINDING_RIVERS) {
    const step = 3;
    for (let i = 0; i < rv.samples.length; i += step) {
      const s = rv.samples[i];
      const d = Math.hypot(x - s.x, y - s.y);
      if (d < best) {
        best = d;
        bestW = rv.width;
      }
    }
    if (rv.waterfall) {
      const wf = rv.waterfall;
      const dPool = Math.hypot((x - wf.poolX) / wf.poolRx, (y - wf.poolY) / wf.poolRy);
      if (dPool < 1.15) {
        const eff = Math.max(0, (dPool - 0.85) * 45);
        if (eff < best) {
          best = eff;
          bestW = wf.poolRy * 2;
        }
      }
    }
  }
  return { dist: best, riverWidth: bestW };
}

// ============================================================================
// 2. 17 JALUR REL ASIMETRIS MURNI (TIAP JALUR DIUKIR UNIK, ZERO MIRROR!)
// ============================================================================

function detectRiverBridges(samples: SplinePose[], totalLength: number): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let inBridge = false;
  let startD = 0;
  const step = 6;
  for (let d = 24; d <= totalLength - 24; d += step) {
    const p = evalSplineAtDistance(samples, totalLength, d);
    const { dist, riverWidth } = distanceToNearestRiver(p.x, p.y);
    const overWater = dist < riverWidth * 0.5 + 16;
    if (overWater && !inBridge) {
      inBridge = true;
      startD = Math.max(18, d - 16);
    } else if (!overWater && inBridge) {
      inBridge = false;
      const endD = Math.min(totalLength - 18, d + 12);
      if (endD - startD >= 24) {
        spans.push([startD, endD]);
      }
    }
  }
  if (inBridge) {
    spans.push([startD, totalLength - 18]);
  }
  return spans;
}

function makeScenicTrack(
  from: string,
  to: string,
  stageMin: number,
  stageMax: number,
  innerWaypoints: Array<[number, number]>,
  startOverride?: [number, number],
  endOverride?: [number, number],
): ScenicTrack {
  const aSpec = WORLD_STATIONS[from];
  const bSpec = WORLD_STATIONS[to];
  const startPt: [number, number] = startOverride ?? [aSpec.x, aSpec.y];
  const endPt: [number, number] = endOverride ?? [bSpec.x, bSpec.y];
  const waypoints: Array<[number, number]> = [startPt, ...innerWaypoints, endPt];
  const { samples, totalLength } = buildArcLengthSpline(waypoints, 40);
  const bridgeSpans = detectRiverBridges(samples, totalLength);
  return {
    id: `${from}__${to}`,
    from,
    to,
    stageMin,
    stageMax,
    waypoints,
    samples,
    totalLength,
    bridgeSpans,
  };
}

/**
 * 17 Jalur Rel Scenic 100% PLANAR & 100% ASIMETRIS (TIDAK ADA SATUPUN YANG DI-MIRROR!):
 * Setiap lintasan memiliki ritme tikungan, panjang lengkung, dan kontur geografis sendiri!
 */
export const PLANAR_TRACKS: ScenicTrack[] = [
  // Stage 0 -> Stage 1:
  // Barat: turun menyusuri teluk pantai selatan yang landai lalu berbelok lebar mengitari desa barat!
  makeScenicTrack(
    HOME_NODE_ID,
    's1_quad',
    0,
    1,
    [
      [1108, 1736],
      [974, 1718],
      [882, 1618],
      [774, 1598],
    ],
    [1174, 1682],
  ),
  // Timur: langsung menanjak ke bukit padang rumput utara-timur dulu, baru menukik indah ke timur!
  makeScenicTrack(
    HOME_NODE_ID,
    's1_trans',
    0,
    1,
    [
      [1425, 1650],
      [1528, 1546],
      [1656, 1596],
      [1748, 1628],
    ],
    [1366, 1682],
  ),

  // Stage 1 -> Stage 2:
  // s1_quad -> s2_cubic: tikungan tajam mengelilingi kaki tebing air terjun lalu berputar ke barat-utara
  makeScenicTrack('s1_quad', 's2_cubic', 1, 2, [
    [652, 1414],
    [676, 1340],
    [632, 1244],
    [514, 1248],
    [474, 1188],
  ]),
  // s1_quad -> s2_wave: melengkung landai di selatan sungai, menyeberang tajam, lalu mendaki tikungan S ke Sabana
  makeScenicTrack('s1_quad', 's2_wave', 1, 2, [
    [844, 1468],
    [934, 1396],
    [956, 1296],
    [1082, 1272],
    [1162, 1196],
  ]),
  // s1_trans -> s2_wave: menyusuri kebun timur ke utara dulu baru memotong ngarai tengah dengan lengkung lebar!
  makeScenicTrack('s1_trans', 's2_wave', 1, 2, [
    [1768, 1458],
    [1648, 1408],
    [1618, 1310],
    [1478, 1268],
    [1414, 1188],
  ]),
  // s1_trans -> s2_trig: lintasan gurun timur berundak aman DI DALAM DARATAN menuju semenanjung batu merah!
  makeScenicTrack('s1_trans', 's2_trig', 1, 2, [
    [1942, 1482],
    [1932, 1384],
    [1986, 1312],
    [2004, 1226],
    [2078, 1148],
  ]),

  // Stage 2 -> Stage 3 (5 jalur 100% unik & BERLIKU-LIKU ALAMI: ZERO garis lurus & ZERO mirror!):
  // s2_cubic -> s3_harmonic: mendaki kaki pegunungan salju lewat kelokan S barat yang lega
  makeScenicTrack('s2_cubic', 's3_harmonic', 2, 3, [
    [434, 1072],
    [464, 986],
    [572, 944],
    [512, 844],
  ]),
  // s2_wave -> s3_harmonic: menyapu jauh ke barat-tengah lalu membelok anggun naik ke Konservatori Salju
  makeScenicTrack('s2_wave', 's3_harmonic', 2, 3, [
    [1174, 1126],
    [1064, 1022],
    [908, 1054],
    [822, 956],
    [714, 876],
  ]),
  // s2_wave -> s3_ode: jalur pendek berliku-liku S-ganda melewati kaki lembah Maple
  makeScenicTrack('s2_wave', 's3_ode', 2, 3, [
    [1246, 1072],
    [1366, 1018],
    [1296, 938],
  ]),
  // s2_wave -> s3_quartic: meliuk-liuk S-ganda dramatis melewati sabana, bukit pasir & tebing timur!
  makeScenicTrack('s2_wave', 's3_quartic', 2, 3, [
    [1428, 1068],
    [1536, 1094],
    [1624, 964],
    [1768, 978],
    [1834, 848],
    [1918, 824],
  ]),
  // s2_trig -> s3_quartic: kelokan S tebing timur aman di dalam daratan!
  makeScenicTrack('s2_trig', 's3_quartic', 2, 3, [
    [2144, 1008],
    [2118, 916],
    [2022, 888],
    [2036, 818],
  ]),

  // Stage 3 -> Stage 4 (4 lintasan menyeberang Sungai Kristal: tiap jembatan beda sudut & pendekatan!):
  // s3_harmonic -> s4_ode: memutar agak ke barat dekat tebing salju sebelum meluncur ke Jembatan Laguna
  makeScenicTrack('s3_harmonic', 's4_ode', 3, 4, [
    [584, 712],
    [664, 654],
    [698, 578],
    [768, 566],
  ]),
  // s3_ode -> s4_ode: menyusuri bukit maple barat lalu belok tajam menyeberang di tikungan tengah-barat
  makeScenicTrack('s3_ode', 's4_ode', 3, 4, [
    [1224, 824],
    [1128, 742],
    [1082, 656],
    [986, 612],
    [924, 562],
  ]),
  // s3_ode -> s4_cubic: menanjak lebih jauh ke timur-laut dulu baru menyeberang miring ke Teras Lavender!
  makeScenicTrack('s3_ode', 's4_cubic', 3, 4, [
    [1466, 796],
    [1572, 746],
    [1594, 646],
    [1648, 568],
    [1704, 554],
  ]),
  // s3_quartic -> s4_cubic: menyapu timur-utara mendekati teluk lavender lalu memutar ke barat masuk Obelisk!
  makeScenicTrack('s3_quartic', 's4_cubic', 3, 4, [
    [2022, 694],
    [1948, 632],
    [1928, 548],
    [1854, 544],
  ]),

  // Stage 4 -> Stage 5 BOSS (barat mendaki lebar elegan, timur berliku zig-zag curam di tebing ametis!):
  makeScenicTrack('s4_ode', 's5_boss', 4, 5, [
    [876, 442],
    [972, 376],
    [1086, 352],
    [1176, 272],
    [1246, 212],
  ]),
  makeScenicTrack('s4_cubic', 's5_boss', 4, 5, [
    [1756, 434],
    [1642, 396],
    [1578, 304],
    [1466, 268],
    [1404, 204],
  ]),
];

export function getExactTrainRoute(fromId: string, toId: string): ScenicTrack[] {
  if (fromId === toId) return [];
  const direct = PLANAR_TRACKS.find((tr) => tr.from === fromId && tr.to === toId);
  if (direct) return [direct];

  const queue: Array<{ node: string; path: ScenicTrack[] }> = [{ node: fromId, path: [] }];
  const visited = new Set<string>([fromId]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const tr of PLANAR_TRACKS) {
      if (tr.from !== cur.node) continue;
      if (tr.to === toId) return [...cur.path, tr];
      if (!visited.has(tr.to)) {
        visited.add(tr.to);
        queue.push({ node: tr.to, path: [...cur.path, tr] });
      }
    }
  }
  return [];
}

export function distanceToNearestTrack(x: number, y: number): number {
  let best = Infinity;
  for (const tr of PLANAR_TRACKS) {
    const step = 4;
    for (let i = 0; i < tr.samples.length; i += step) {
      const s = tr.samples[i];
      const d = Math.hypot(x - s.x, y - s.y);
      if (d < best) best = d;
    }
  }
  return best;
}

// ============================================================================
// 3. SILUET PULAU ASLI BERGERIGI & TELUK DALAM (64 TITIK)
// ============================================================================

export const ISLAND_COASTLINE: Array<[number, number]> = [
  [1238, 44],
  [1368, 34],
  [1500, 62],
  [1634, 48],
  [1778, 92],
  [1882, 152],
  [1954, 234],
  [2064, 267],
  [2138, 425],
  [2172, 515],
  [2092, 588],
  [2190, 645],
  [2268, 735],
  [2224, 825],
  [2348, 892],
  [2398, 988],
  [2368, 1098],
  [2282, 1182],
  [2172, 1218],
  [2092, 1282],
  [2155, 1380],
  [2085, 1495],
  [1985, 1575],
  [1902, 1695],
  [1786, 1772],
  [1640, 1758],
  [1524, 1816],
  [1374, 1864],
  [1218, 1848],
  [1078, 1882],
  [932, 1835],
  [828, 1758],
  [688, 1796],
  [578, 1726],
  [512, 1622],
  [448, 1528],
  [364, 1450],
  [382, 1344],
  [298, 1270],
  [236, 1170],
  [218, 1052],
  [296, 976],
  [382, 920],
  [262, 845],
  [202, 745],
  [248, 636],
  [372, 586],
  [468, 558],
  [445, 456],
  [508, 368],
  [610, 266],
  [690, 188],
  [806, 162],
  [934, 158],
  [1036, 88],
  [1134, 62],
];

export const COASTAL_HARBORS: CoastalHarbor[] = [
  {
    id: 'royal_south_harbor',
    shoreX: 1298,
    shoreY: 1852,
    outAngle: Math.PI * 0.51,
    length: 76,
    hasBoat: true,
    boatColor: '#e85568',
    regionStage: 0,
  },
  {
    id: 'west_fisher_pier',
    shoreX: 868,
    shoreY: 1806,
    outAngle: Math.PI * 0.65,
    length: 66,
    hasBoat: true,
    boatColor: '#3ea4e8',
    regionStage: 0,
  },
  {
    id: 'east_orchard_pier',
    shoreX: 2018,
    shoreY: 1546,
    outAngle: Math.PI * 0.23,
    length: 66,
    hasBoat: true,
    boatColor: '#f5b83d',
    regionStage: 1,
  },
];

export const COASTAL_ISLETS: CoastalIslet[] = [
  {
    points: [[485, 1792], [548, 1770], [588, 1812], [556, 1856], [492, 1844]],
    topColor: '#f6df9d',
    sideColor: '#b58d52',
    reefRadius: 68,
    hasPalm: true,
  },
  {
    points: [[1918, 1762], [1986, 1742], [2024, 1786], [1988, 1834], [1922, 1818]],
    topColor: '#f4dc96',
    sideColor: '#b58d52',
    reefRadius: 72,
    hasPalm: true,
  },
  {
    points: [[2312, 1312], [2368, 1298], [2398, 1340], [2356, 1372], [2308, 1352]],
    topColor: '#e4c28e',
    sideColor: '#9c7248',
    reefRadius: 58,
    hasRock: true,
  },
  {
    points: [[2212, 412], [2276, 396], [2306, 444], [2258, 478], [2206, 456]],
    topColor: '#c9c2b8',
    sideColor: '#7d7369',
    reefRadius: 62,
    hasRock: true,
    hasBeacon: true,
  },
  {
    points: [[364, 464], [426, 442], [456, 488], [412, 526], [358, 502]],
    topColor: '#cfd8cc',
    sideColor: '#768478',
    reefRadius: 60,
    hasRock: true,
  },
  {
    points: [[694, 78], [754, 64], [786, 100], [740, 128], [690, 110]],
    topColor: '#b8c4ce',
    sideColor: '#697585',
    reefRadius: 56,
    hasRock: true,
  },
  {
    points: [[235, 938], [286, 922], [308, 956], [276, 986], [232, 970]],
    topColor: '#d9c5a2',
    sideColor: '#8d7452',
    reefRadius: 52,
    hasRock: true,
  },
];

// ============================================================================
// 4. GRADASI HALUS ANTAR-WILAYAH (ZERO GARIS KOTAK PEMISAH BIOMA!)
// ============================================================================

export const BIOME_COLOR_WASHES: BiomeColorWash[] = [
  {
    id: 'south_golden_beach',
    stage: 0,
    cx: 1280,
    cy: 1795,
    rx: 780,
    ry: 215,
    rotation: 0,
    coreColor: '#f5dc97',
    midColor: '#efd182',
    edgeColor: 'rgba(239, 209, 130, 0)',
    opacity: 0.96,
  },
  {
    id: 'sw_sand_cove',
    stage: 0,
    cx: 720,
    cy: 1735,
    rx: 280,
    ry: 140,
    rotation: -0.22,
    coreColor: '#f6df9e',
    midColor: '#ebd086',
    edgeColor: 'rgba(235, 208, 134, 0)',
    opacity: 0.92,
  },
  {
    id: 'se_sand_cove',
    stage: 0,
    cx: 1840,
    cy: 1710,
    rx: 270,
    ry: 145,
    rotation: 0.24,
    coreColor: '#f5db94',
    midColor: '#e8c97a',
    edgeColor: 'rgba(232, 201, 122, 0)',
    opacity: 0.92,
  },
  {
    id: 'w1_west_meadow',
    stage: 1,
    cx: 820,
    cy: 1480,
    rx: 520,
    ry: 265,
    rotation: -0.08,
    coreColor: '#8cd665',
    midColor: '#76c556',
    edgeColor: 'rgba(118, 197, 86, 0)',
    opacity: 0.94,
  },
  {
    id: 'w1_east_orchard',
    stage: 1,
    cx: 1760,
    cy: 1485,
    rx: 510,
    ry: 260,
    rotation: 0.09,
    coreColor: '#88d262',
    midColor: '#6ec052',
    edgeColor: 'rgba(110, 192, 82, 0)',
    opacity: 0.94,
  },
  {
    id: 'w1_center_lawn',
    stage: 1,
    cx: 1280,
    cy: 1545,
    rx: 430,
    ry: 210,
    rotation: 0,
    coreColor: '#96dc72',
    midColor: '#7ecd5c',
    edgeColor: 'rgba(126, 205, 92, 0)',
    opacity: 0.92,
  },
  {
    id: 'w2_west_windmill_hills',
    stage: 2,
    cx: 560,
    cy: 1125,
    rx: 420,
    ry: 255,
    rotation: -0.1,
    coreColor: '#cbd39e',
    midColor: '#b9c68d',
    edgeColor: 'rgba(185, 198, 141, 0)',
    opacity: 0.94,
  },
  {
    id: 'w2_central_savanna',
    stage: 2,
    cx: 1290,
    cy: 1135,
    rx: 470,
    ry: 245,
    rotation: 0,
    coreColor: '#f2d98f',
    midColor: '#e6c678',
    edgeColor: 'rgba(230, 198, 120, 0)',
    opacity: 0.94,
  },
  {
    id: 'w2_east_red_canyon',
    stage: 2,
    cx: 2040,
    cy: 1090,
    rx: 450,
    ry: 270,
    rotation: 0.08,
    coreColor: '#e8ad66',
    midColor: '#d9934c',
    edgeColor: 'rgba(217, 147, 76, 0)',
    opacity: 0.95,
  },
  {
    id: 'w3_west_alpine_snow',
    stage: 3,
    cx: 560,
    cy: 785,
    rx: 440,
    ry: 250,
    rotation: -0.12,
    coreColor: '#eef6ff',
    midColor: '#dceafa',
    edgeColor: 'rgba(220, 234, 250, 0)',
    opacity: 0.96,
  },
  {
    id: 'w3_center_maple_valley',
    stage: 3,
    cx: 1325,
    cy: 815,
    rx: 440,
    ry: 235,
    rotation: 0.02,
    coreColor: '#e8a852',
    midColor: '#dc9342',
    edgeColor: 'rgba(220, 147, 66, 0)',
    opacity: 0.94,
  },
  {
    id: 'w3_east_amber_cliff',
    stage: 3,
    cx: 1995,
    cy: 770,
    rx: 380,
    ry: 230,
    rotation: 0.1,
    coreColor: '#caa37a',
    midColor: '#b38b66',
    edgeColor: 'rgba(179, 139, 102, 0)',
    opacity: 0.94,
  },
  {
    id: 'w4_nw_coral_lagoon',
    stage: 4,
    cx: 850,
    cy: 505,
    rx: 495,
    ry: 225,
    rotation: -0.08,
    coreColor: '#76dbcc',
    midColor: '#58c7ba',
    edgeColor: 'rgba(88, 199, 186, 0)',
    opacity: 0.96,
  },
  {
    id: 'w4_ne_lavender_terrace',
    stage: 4,
    cx: 1765,
    cy: 500,
    rx: 490,
    ry: 230,
    rotation: 0.08,
    coreColor: '#b993e8',
    midColor: '#9c74d1',
    edgeColor: 'rgba(156, 116, 209, 0)',
    opacity: 0.96,
  },
  {
    id: 'w5_amethyst_summit',
    stage: 5,
    cx: 1345,
    cy: 170,
    rx: 600,
    ry: 195,
    rotation: 0,
    coreColor: '#7448ba',
    midColor: '#5c339c',
    edgeColor: 'rgba(92, 51, 156, 0)',
    opacity: 0.98,
  },
];

export interface WorldBiomePlaqueSpec {
  stage: number;
  x: number;
  y: number;
  w: number;
  h: number;
  coastAnchorX: number;
  title: string;
  subtitle: string;
  gradStart: string;
  gradEnd: string;
  rimColor: string;
  glowColor: string;
  tagBg: string;
  tagText: string;
}

/**
 * 5 Plakat Wilayah Benua Ludoria Bertema Bioma, sejajar seragam di sisi KIRI pulau
 * tepat di samping masing-masing wilayah (menyatu dengan kanvas peta, bisa di-hover &
 * diklik langsung menuju wilayahnya, dan otomatis hilang/tidak bisa diklik saat tertutup Kabut Awan!).
 */
export const WORLD_BIOME_PLAQUES: WorldBiomePlaqueSpec[] = [
  {
    stage: 5,
    x: -8,
    y: 182,
    w: 356,
    h: 82,
    coastAnchorX: 730,
    title: 'Bismuth',
    subtitle: 'Modul X · BOSS',
    gradStart: '#492184',
    gradEnd: '#854fd6',
    rimColor: '#f6d2ff',
    glowColor: 'rgba(182, 118, 255, 0.72)',
    tagBg: '#ffcf56',
    tagText: '#2b163e',
  },
  {
    stage: 4,
    x: -2,
    y: 518,
    w: 368,
    h: 82,
    coastAnchorX: 458,
    title: 'Dalaguna Esteban',
    subtitle: 'Modul VI & VII · ELITE',
    gradStart: '#148580',
    gradEnd: '#7750c4',
    rimColor: '#c8fff5',
    glowColor: 'rgba(92, 234, 218, 0.72)',
    tagBg: '#a6fff0',
    tagText: '#113c44',
  },
  {
    stage: 3,
    x: -8,
    y: 785,
    w: 356,
    h: 82,
    coastAnchorX: 205,
    title: 'Elponcho',
    subtitle: 'Modul II / V / VII · Campuran',
    gradStart: '#3c84c6',
    gradEnd: '#d96926',
    rimColor: '#fff0d6',
    glowColor: 'rgba(255, 186, 102, 0.72)',
    tagBg: '#e6f5ff',
    tagText: '#1c3e68',
  },
  {
    stage: 2,
    x: -8,
    y: 1125,
    w: 356,
    h: 82,
    coastAnchorX: 226,
    title: 'Heinos',
    subtitle: 'Modul II & III · Transenden',
    gradStart: '#c46222',
    gradEnd: '#e8b03e',
    rimColor: '#fff2be',
    glowColor: 'rgba(255, 212, 102, 0.75)',
    tagBg: '#fff0b8',
    tagText: '#5c2a0a',
  },
  {
    stage: 1,
    x: -8,
    y: 1485,
    w: 356,
    h: 82,
    coastAnchorX: 378,
    title: 'Smaragdia',
    subtitle: 'Modul III · Gerbang Akar',
    gradStart: '#268a43',
    gradEnd: '#75cc45',
    rimColor: '#e8ffbe',
    glowColor: 'rgba(148, 240, 104, 0.72)',
    tagBg: '#ffdf6e',
    tagText: '#1e4214',
  },
];

/** 5 Wilayah Benua Ludoria + Markas Awal Istana Agung Dedot */
export const BIOME_REGIONS: RegionMeta[] = [
  {
    id: 5,
    stage: 5,
    name: 'Bismuth',
    subtitle: 'Observatorium Kristal & Optimasi',
    moduleSummary: 'Modul X · BOSS',
    center: { x: 1326, y: 182 },
    labelPos: { x: 2065, y: 146 },
    badgeColor: '#b82548',
  },
  {
    id: 4,
    stage: 4,
    name: 'Dalaguna Esteban',
    subtitle: 'Zona Elite PDB & Singularitas',
    moduleSummary: 'Modul VI & VII · ELITE',
    center: { x: 1308, y: 515 },
    labelPos: { x: 375, y: 382 },
    badgeColor: '#137870',
  },
  {
    id: 3,
    stage: 3,
    name: 'Elponcho',
    subtitle: 'Harmonik Fourier, PDB & Orde-4',
    moduleSummary: 'Modul II / V / VII · Campuran',
    center: { x: 1310, y: 805 },
    labelPos: { x: 185, y: 558 },
    badgeColor: '#6c38ba',
  },
  {
    id: 2,
    stage: 2,
    name: 'Heinos',
    subtitle: 'Gelombang & Kurva Transenden',
    moduleSummary: 'Modul II & III · Transenden',
    center: { x: 1280, y: 1115 },
    labelPos: { x: 2365, y: 1240 },
    badgeColor: '#1c6ab0',
  },
  {
    id: 1,
    stage: 1,
    name: 'Smaragdia',
    subtitle: 'Gerbang Akar Non-Linier',
    moduleSummary: 'Modul III · Gerbang Akar',
    center: { x: 1280, y: 1475 },
    labelPos: { x: 360, y: 1650 },
    badgeColor: '#d9721e',
  },
  {
    id: 0,
    stage: 0,
    name: 'Istana Agung Dedot',
    subtitle: 'Stasiun Keberangkatan Benua Ludoria',
    moduleSummary: 'Markas Awal',
    center: { x: 1270, y: 1685 },
    labelPos: { x: 1270, y: 1945 },
    badgeColor: '#4b2d7d',
  },
];

// ============================================================================
// 5. PERAHU & KAPAL LAUT HIDUP
// ============================================================================

export const OCEAN_VESSELS: OceanVessel[] = [
  { kind: 'caravel', x: 355, y: 1795, scale: 1.12, variant: 0, dir: 1, patrolAmp: 28, phase: 0.2 },
  { kind: 'sloop', x: 2175, y: 1690, scale: 1.0, variant: 1, dir: -1, patrolAmp: 24, phase: 1.4 },
  { kind: 'origami', x: 385, y: 318, scale: 1.05, variant: 2, dir: 1, patrolAmp: 20, phase: 2.3 },
  { kind: 'tugboat', x: 2372, y: 492, scale: 1.04, variant: 0, dir: -1, patrolAmp: 22, phase: 3.1 },
  { kind: 'sloop', x: 248, y: 1315, scale: 0.92, variant: 3, dir: 1, patrolAmp: 22, phase: 4.2 },
  { kind: 'origami', x: 2450, y: 1435, scale: 0.94, variant: 1, dir: -1, patrolAmp: 22, phase: 5.0 },
  { kind: 'caravel', x: 548, y: 186, scale: 0.92, variant: 2, dir: 1, patrolAmp: 25, phase: 0.8 },
];

// ============================================================================
// 6. 52 JENIS PROP BIOMA UNIK & MERATA (ZERO TUMPUKAN, ZERO AREA KOSONG!)
// ============================================================================

const RAW_WORLD_PROPS: WorldProp[] = [
  // =========================================================================
  // WILAYAH 0: Teluk Pantai Emas & Taman Istana Agung Dedot
  // =========================================================================
  { kind: 'beach_umbrella', x: 1020, y: 1806, scale: 1.06, variant: 0, regionStage: 0 },
  { kind: 'sandcastle', x: 1138, y: 1812, scale: 1.08, variant: 0, regionStage: 0 },
  { kind: 'beach_umbrella', x: 1516, y: 1762, scale: 1.0, variant: 1, flip: true, regionStage: 0 },
  { kind: 'sandcastle', x: 1428, y: 1788, scale: 0.95, variant: 1, regionStage: 0 },
  { kind: 'palm', x: 636, y: 1718, scale: 1.18, variant: 0, regionStage: 0 },
  { kind: 'palm', x: 742, y: 1742, scale: 0.94, variant: 1, flip: true, regionStage: 0 },
  { kind: 'palm', x: 1628, y: 1712, scale: 1.14, variant: 1, flip: true, regionStage: 0 },
  { kind: 'palm', x: 1774, y: 1728, scale: 0.96, variant: 0, regionStage: 0 },
  { kind: 'moss_crag', x: 836, y: 1748, scale: 0.88, variant: 0, regionStage: 0 },
  { kind: 'moss_crag', x: 1704, y: 1748, scale: 0.84, variant: 1, flip: true, regionStage: 0 },
  { kind: 'starfish', x: 696, y: 1768, scale: 1.0, variant: 0, regionStage: 0 },
  { kind: 'starfish', x: 1084, y: 1842, scale: 0.95, variant: 1, regionStage: 0 },
  { kind: 'starfish', x: 1592, y: 1756, scale: 0.92, variant: 0, regionStage: 0 },
  { kind: 'starfish', x: 1838, y: 1702, scale: 0.88, variant: 1, regionStage: 0 },
  { kind: 'oak', x: 1068, y: 1648, scale: 1.02, variant: 0, regionStage: 0 },
  { kind: 'oak', x: 1468, y: 1682, scale: 0.98, variant: 2, regionStage: 0 },
  { kind: 'flower_patch', x: 1142, y: 1766, scale: 1.06, variant: 0, regionStage: 0 },
  { kind: 'flower_patch', x: 1384, y: 1768, scale: 1.06, variant: 1, regionStage: 0 },
  { kind: 'bush', x: 1208, y: 1792, scale: 0.92, variant: 0, regionStage: 0 },

  // =========================================================================
  // WILAYAH 1 (Smaragdia): Desa Padang Hijau, Pasar Desa, Sumur & Kebun Semanggi
  // =========================================================================
  { kind: 'market_stall', x: 1072, y: 1546, scale: 1.08, variant: 0, regionStage: 1 },
  { kind: 'wooden_well', x: 1206, y: 1502, scale: 1.06, variant: 0, regionStage: 1 },
  { kind: 'orchard_wagon', x: 1446, y: 1528, scale: 1.04, variant: 0, regionStage: 1 },
  { kind: 'market_stall', x: 1668, y: 1526, scale: 1.02, variant: 1, flip: true, regionStage: 1 },
  { kind: 'wooden_well', x: 562, y: 1554, scale: 1.0, variant: 1, regionStage: 1 },
  { kind: 'orchard_wagon', x: 1938, y: 1612, scale: 1.02, variant: 1, flip: true, regionStage: 1 },

  { kind: 'cottage', x: 548, y: 1472, scale: 1.04, variant: 0, regionStage: 1 },
  { kind: 'cottage', x: 642, y: 1618, scale: 0.94, variant: 1, flip: true, regionStage: 1 },
  { kind: 'cottage', x: 1138, y: 1428, scale: 0.98, variant: 2, regionStage: 1 },
  { kind: 'cottage', x: 1338, y: 1492, scale: 0.92, variant: 0, flip: true, regionStage: 1 },
  { kind: 'cottage', x: 1986, y: 1498, scale: 1.0, variant: 1, flip: true, regionStage: 1 },
  { kind: 'cottage', x: 1832, y: 1648, scale: 0.94, variant: 2, regionStage: 1 },
  { kind: 'windmill', x: 2056, y: 1438, scale: 0.92, variant: 0, regionStage: 1 },
  { kind: 'fence', x: 1264, y: 1544, scale: 0.96, variant: 0, regionStage: 1 },
  { kind: 'fence', x: 616, y: 1522, scale: 0.9, variant: 0, regionStage: 1 },
  { kind: 'hay_bale', x: 1396, y: 1538, scale: 0.9, variant: 1, regionStage: 1 },
  { kind: 'hay_bale', x: 506, y: 1534, scale: 0.88, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 422, y: 1408, scale: 1.18, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 472, y: 1468, scale: 1.02, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 538, y: 1392, scale: 1.04, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 868, y: 1534, scale: 1.04, variant: 2, regionStage: 1 },
  { kind: 'oak', x: 998, y: 1446, scale: 1.02, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 1252, y: 1442, scale: 0.96, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 1566, y: 1488, scale: 1.04, variant: 2, regionStage: 1 },
  { kind: 'oak', x: 1756, y: 1424, scale: 0.94, variant: 0, regionStage: 1 },
  { kind: 'moss_crag', x: 468, y: 1546, scale: 0.96, variant: 2, regionStage: 1 },
  { kind: 'moss_crag', x: 952, y: 1564, scale: 0.88, variant: 1, regionStage: 1 },
  { kind: 'moss_crag', x: 1598, y: 1648, scale: 0.9, variant: 0, flip: true, regionStage: 1 },
  { kind: 'mushroom', x: 814, y: 1512, scale: 1.06, variant: 0, regionStage: 1 },
  { kind: 'mushroom', x: 1028, y: 1588, scale: 0.98, variant: 1, regionStage: 1 },
  { kind: 'mushroom', x: 1518, y: 1442, scale: 1.02, variant: 0, regionStage: 1 },
  { kind: 'flower_patch', x: 924, y: 1506, scale: 1.06, variant: 0, regionStage: 1 },
  { kind: 'flower_patch', x: 1344, y: 1562, scale: 1.04, variant: 1, regionStage: 1 },
  { kind: 'flower_patch', x: 1742, y: 1554, scale: 1.0, variant: 0, regionStage: 1 },
  { kind: 'bush', x: 696, y: 1562, scale: 0.95, variant: 1, regionStage: 1 },

  // =========================================================================
  // WILAYAH 2 (Heinos): Bukit Kincir · Sabana Jam Matahari · Gurun Ngarai Merah
  // (Merata penuh dari barat ke timur, ZERO tumpukan batu!)
  // =========================================================================
  // 2A. Bukit Kincir Barat (sekitar Zephyrion IX & jembatan barat)
  { kind: 'windmill', x: 342, y: 1142, scale: 1.12, variant: 0, regionStage: 2 },
  { kind: 'water_tower', x: 678, y: 1054, scale: 1.06, variant: 0, regionStage: 2 },
  { kind: 'cottage', x: 378, y: 1236, scale: 0.94, variant: 2, regionStage: 2 },
  { kind: 'orchard_wagon', x: 752, y: 1188, scale: 1.02, variant: 0, regionStage: 2 },
  { kind: 'moss_crag', x: 286, y: 1062, scale: 1.08, variant: 1, regionStage: 2 },
  { kind: 'rock_mesa', x: 846, y: 1118, scale: 0.96, variant: 2, regionStage: 2 },
  { kind: 'pine', x: 306, y: 1188, scale: 0.98, variant: 0, regionStage: 2 },
  { kind: 'oak', x: 616, y: 1152, scale: 0.96, variant: 1, regionStage: 2 },
  { kind: 'oak', x: 766, y: 1022, scale: 0.94, variant: 2, regionStage: 2 },
  { kind: 'windmill', x: 368, y: 982, scale: 0.88, variant: 1, regionStage: 2 },
  { kind: 'hay_bale', x: 432, y: 1196, scale: 0.88, variant: 1, regionStage: 2 },
  { kind: 'bush', x: 582, y: 1044, scale: 0.92, variant: 0, regionStage: 2 },
  { kind: 'flower_patch', x: 672, y: 1146, scale: 1.0, variant: 1, regionStage: 2 },

  // 2B. Sabana Tengah (kaya cerita: Oasis, Paviliun Karnaval, Plaza Jam Matahari, Kemah, Mesa tersebar!)
  { kind: 'desert_oasis', x: 1038, y: 1144, scale: 1.12, variant: 0, regionStage: 2 },
  { kind: 'carnival_tent', x: 1524, y: 1168, scale: 1.08, variant: 0, regionStage: 2 },
  { kind: 'sundial_plaza', x: 1208, y: 1236, scale: 1.08, variant: 0, regionStage: 2 },
  { kind: 'water_tower', x: 1412, y: 1048, scale: 0.98, variant: 1, flip: true, regionStage: 2 },
  { kind: 'oak', x: 924, y: 1196, scale: 0.98, variant: 0, regionStage: 2 },
  { kind: 'oak', x: 1146, y: 1032, scale: 0.94, variant: 2, regionStage: 2 },
  { kind: 'rock_mesa', x: 988, y: 992, scale: 0.94, variant: 1, regionStage: 2 },
  { kind: 'rock_mesa', x: 1512, y: 982, scale: 0.92, variant: 0, flip: true, regionStage: 2 },
  { kind: 'fence', x: 1448, y: 1212, scale: 0.94, variant: 0, regionStage: 2 },
  { kind: 'hay_bale', x: 1588, y: 1212, scale: 0.88, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 1638, y: 1138, scale: 0.94, variant: 1, regionStage: 2 },
  { kind: 'bush', x: 1094, y: 1222, scale: 0.92, variant: 1, regionStage: 2 },
  { kind: 'flower_patch', x: 1326, y: 1254, scale: 1.02, variant: 0, regionStage: 2 },

  // 2C. Gurun Ngarai Merah Timur
  { kind: 'canyon_arch', x: 1796, y: 1152, scale: 1.14, variant: 0, regionStage: 2 },
  { kind: 'nomad_camp', x: 1924, y: 1236, scale: 1.08, variant: 0, regionStage: 2 },
  { kind: 'fossil_rib', x: 1852, y: 1036, scale: 1.08, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 2238, y: 1126, scale: 1.16, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 2284, y: 974, scale: 1.08, variant: 2, flip: true, regionStage: 2 },
  { kind: 'canyon_arch', x: 2152, y: 1206, scale: 1.0, variant: 1, flip: true, regionStage: 2 },
  { kind: 'windmill', x: 2156, y: 996, scale: 0.94, variant: 1, regionStage: 2 },
  { kind: 'nomad_camp', x: 1708, y: 1054, scale: 0.96, variant: 1, flip: true, regionStage: 2 },
  { kind: 'cactus', x: 1742, y: 1216, scale: 1.02, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 1998, y: 1188, scale: 0.98, variant: 2, regionStage: 2 },
  { kind: 'cactus', x: 2206, y: 1062, scale: 0.96, variant: 1, regionStage: 2 },
  { kind: 'cactus', x: 2334, y: 1052, scale: 0.94, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 1924, y: 966, scale: 0.92, variant: 2, regionStage: 2 },
  { kind: 'fossil_rib', x: 2044, y: 1298, scale: 0.94, variant: 1, flip: true, regionStage: 2 },

  // =========================================================================
  // WILAYAH 3 (Elponcho): Pegunungan Salju Alpin · Lembah Maple Gugur · Tebing Amber
  // =========================================================================
  // 3A. Pegunungan Salju Barat (Chalet Alpin, Igloo Bercahaya, Boneka Salju, Puncak & Cemara!)
  { kind: 'snow_peak', x: 326, y: 716, scale: 1.3, variant: 0, regionStage: 3 },
  { kind: 'snow_peak', x: 452, y: 668, scale: 1.06, variant: 1, regionStage: 3 },
  { kind: 'alpine_lodge', x: 422, y: 814, scale: 1.06, variant: 0, regionStage: 3 },
  { kind: 'ice_igloo', x: 804, y: 842, scale: 1.08, variant: 0, regionStage: 3 },
  { kind: 'snowman', x: 742, y: 768, scale: 1.12, variant: 0, regionStage: 3 },
  { kind: 'snowman', x: 504, y: 888, scale: 1.02, variant: 1, flip: true, regionStage: 3 },
  { kind: 'snow_cabin', x: 878, y: 758, scale: 0.94, variant: 1, flip: true, regionStage: 3 },
  { kind: 'ice_igloo', x: 312, y: 802, scale: 0.96, variant: 1, flip: true, regionStage: 3 },
  { kind: 'snow_pine', x: 368, y: 762, scale: 1.16, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 396, y: 886, scale: 1.1, variant: 1, regionStage: 3 },
  { kind: 'snow_pine', x: 536, y: 716, scale: 1.02, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 742, y: 702, scale: 1.0, variant: 1, regionStage: 3 },
  { kind: 'snow_pine', x: 924, y: 846, scale: 1.04, variant: 0, regionStage: 3 },
  { kind: 'alpine_boulder', x: 644, y: 904, scale: 1.02, variant: 0, regionStage: 3 },
  { kind: 'alpine_boulder', x: 836, y: 704, scale: 0.94, variant: 1, regionStage: 3 },

  // 3B. Lembah Maple Tengah (Gazebo Teh Maple, Kebun Labu, Pondok Musim Gugur & Rimbun Maple!)
  { kind: 'maple_gazebo', x: 1348, y: 716, scale: 1.1, variant: 0, regionStage: 3 },
  { kind: 'pumpkin_patch', x: 1478, y: 896, scale: 1.12, variant: 0, regionStage: 3 },
  { kind: 'pumpkin_patch', x: 1146, y: 892, scale: 1.04, variant: 1, flip: true, regionStage: 3 },
  { kind: 'autumn_cottage', x: 1054, y: 814, scale: 1.0, variant: 0, regionStage: 3 },
  { kind: 'autumn_cottage', x: 1564, y: 834, scale: 0.98, variant: 1, flip: true, regionStage: 3 },
  { kind: 'autumn_tree', x: 992, y: 742, scale: 1.16, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 1042, y: 912, scale: 1.1, variant: 2, regionStage: 3 },
  { kind: 'autumn_tree', x: 1264, y: 722, scale: 1.08, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1436, y: 726, scale: 1.14, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 1624, y: 906, scale: 1.12, variant: 2, regionStage: 3 },
  { kind: 'autumn_tree', x: 1212, y: 952, scale: 1.0, variant: 1, regionStage: 3 },
  { kind: 'mushroom', x: 1148, y: 822, scale: 1.08, variant: 0, regionStage: 3 },
  { kind: 'mushroom', x: 1468, y: 828, scale: 1.04, variant: 1, regionStage: 3 },
  { kind: 'hay_bale', x: 1388, y: 928, scale: 0.9, variant: 1, regionStage: 3 },

  // 3C. Tebing Amber Timur (Menara Pengawas Kayu, Pondok Gugur, Kincir Tebing, Pohon Amber!)
  { kind: 'timber_watchtower', x: 1794, y: 766, scale: 1.12, variant: 0, regionStage: 3 },
  { kind: 'autumn_cottage', x: 2158, y: 794, scale: 1.0, variant: 0, flip: true, regionStage: 3 },
  { kind: 'pumpkin_patch', x: 1742, y: 848, scale: 1.04, variant: 0, regionStage: 3 },
  { kind: 'windmill', x: 2124, y: 696, scale: 0.92, variant: 0, regionStage: 3 },
  { kind: 'rock_mesa', x: 2216, y: 734, scale: 1.08, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1694, y: 768, scale: 1.06, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1858, y: 834, scale: 1.02, variant: 2, regionStage: 3 },
  { kind: 'autumn_tree', x: 2096, y: 874, scale: 1.06, variant: 0, regionStage: 3 },
  { kind: 'moss_crag', x: 2208, y: 858, scale: 1.02, variant: 2, regionStage: 3 },

  // =========================================================================
  // WILAYAH 4 (Dalaguna Esteban): Teluk Laguna Koral (Barat) & Teras Lavender Senja (Timur)
  // =========================================================================
  // 4A. Laguna Koral Barat (Mercusuar, Paviliun Koral, Kerang Raksasa Bermutiara, Kristal Aqua!)
  { kind: 'lighthouse', x: 582, y: 472, scale: 1.24, variant: 0, regionStage: 4 },
  { kind: 'coral_gazebo', x: 758, y: 374, scale: 1.1, variant: 0, regionStage: 4 },
  { kind: 'giant_seashell', x: 642, y: 544, scale: 1.12, variant: 0, regionStage: 4 },
  { kind: 'giant_seashell', x: 1018, y: 472, scale: 1.04, variant: 1, flip: true, regionStage: 4 },
  { kind: 'fairy_tree', x: 668, y: 378, scale: 1.12, variant: 0, regionStage: 4 },
  { kind: 'fairy_tree', x: 844, y: 344, scale: 1.02, variant: 1, regionStage: 4 },
  { kind: 'fairy_tree', x: 1126, y: 422, scale: 1.06, variant: 0, regionStage: 4 },
  { kind: 'snow_pine', x: 512, y: 534, scale: 1.02, variant: 0, regionStage: 4 },
  { kind: 'crystal_aqua', x: 1106, y: 516, scale: 1.16, variant: 0, regionStage: 4 },
  { kind: 'crystal_aqua', x: 1212, y: 492, scale: 1.02, variant: 1, regionStage: 4 },
  { kind: 'crystal_aqua', x: 792, y: 438, scale: 0.98, variant: 0, regionStage: 4 },
  { kind: 'mushroom', x: 632, y: 428, scale: 0.98, variant: 1, regionStage: 4 },

  // 4B. Teras Lavender Senja Timur (Observatorium Bintang, Lentera Lavender, Monolit & Pohon Lavender!)
  { kind: 'star_observatory', x: 1966, y: 446, scale: 1.14, variant: 0, regionStage: 4 },
  { kind: 'lavender_lantern', x: 1528, y: 446, scale: 1.08, variant: 0, regionStage: 4 },
  { kind: 'lavender_lantern', x: 1852, y: 412, scale: 1.04, variant: 1, regionStage: 4 },
  { kind: 'lavender_lantern', x: 1384, y: 468, scale: 1.04, variant: 0, regionStage: 4 },
  { kind: 'crystal_monolith', x: 1456, y: 506, scale: 1.06, variant: 0, regionStage: 4 },
  { kind: 'ruin_arch', x: 1296, y: 446, scale: 1.04, variant: 1, regionStage: 4 },
  { kind: 'lavender_tree', x: 1586, y: 512, scale: 1.08, variant: 1, regionStage: 4 },
  { kind: 'lavender_tree', x: 2058, y: 508, scale: 1.12, variant: 0, regionStage: 4 },
  { kind: 'lavender_tree', x: 1998, y: 524, scale: 0.98, variant: 1, regionStage: 4 },
  { kind: 'lavender_tree', x: 1872, y: 344, scale: 1.04, variant: 0, regionStage: 4 },
  { kind: 'crystal_purple', x: 1446, y: 398, scale: 1.1, variant: 0, regionStage: 4 },
  { kind: 'crystal_purple', x: 2046, y: 394, scale: 1.16, variant: 1, flip: true, regionStage: 4 },
  { kind: 'crystal_purple', x: 2116, y: 462, scale: 0.96, variant: 0, regionStage: 4 },

  // =========================================================================
  // WILAYAH 5 (Bismuth): Observatorium Kristal Bismuth Konduktor Astro-Pom (Megah & Penuh Detail!)
  // =========================================================================
  { kind: 'celestial_orrery', x: 1126, y: 202, scale: 1.12, variant: 0, regionStage: 5 },
  { kind: 'celestial_orrery', x: 1516, y: 150, scale: 1.08, variant: 1, flip: true, regionStage: 5 },
  { kind: 'amethyst_spire', x: 1022, y: 166, scale: 1.24, variant: 0, regionStage: 5 },
  { kind: 'amethyst_spire', x: 1652, y: 162, scale: 1.24, variant: 1, flip: true, regionStage: 5 },
  { kind: 'amethyst_peak', x: 1152, y: 108, scale: 1.06, variant: 1, regionStage: 5 },
  { kind: 'amethyst_peak', x: 1528, y: 106, scale: 1.06, variant: 0, regionStage: 5 },
  { kind: 'crystal_purple', x: 964, y: 216, scale: 1.24, variant: 0, regionStage: 5 },
  { kind: 'crystal_purple', x: 1678, y: 198, scale: 1.24, variant: 1, flip: true, regionStage: 5 },
  { kind: 'lavender_lantern', x: 1224, y: 268, scale: 1.04, variant: 0, regionStage: 5 },
  { kind: 'lavender_lantern', x: 1512, y: 238, scale: 1.04, variant: 1, regionStage: 5 },
  { kind: 'crystal_monolith', x: 1054, y: 248, scale: 0.98, variant: 1, regionStage: 5 },
  { kind: 'crystal_monolith', x: 1618, y: 240, scale: 0.98, variant: 0, flip: true, regionStage: 5 },
];

const TINY_GROUND_KINDS = new Set<PropKind>([
  'flower_patch',
  'starfish',
  'bush',
  'mushroom',
  'hay_bale',
  'fence',
  'sandcastle',
  'snowman',
  'lavender_lantern',
]);

const LARGE_LANDMARK_KINDS = new Set<PropKind>([
  'cottage',
  'autumn_cottage',
  'snow_cabin',
  'alpine_lodge',
  'windmill',
  'lighthouse',
  'carnival_tent',
  'desert_oasis',
  'rock_mesa',
  'canyon_arch',
  'nomad_camp',
  'water_tower',
  'sundial_plaza',
  'market_stall',
  'ice_igloo',
  'maple_gazebo',
  'timber_watchtower',
  'coral_gazebo',
  'star_observatory',
  'snow_peak',
  'amethyst_peak',
  'amethyst_spire',
  'celestial_orrery',
]);

/**
 * Automated Geometric & Anti-Clumping Spatial Filter:
 * 1. Menjamin ZERO prop menembus rel kereta, stasiun, atau badan sungai.
 * 2. Menjamin ZERO penumpukan (prop-to-prop minimum spacing) sehingga seluruh bioma rapi & merata!
 */
function buildBalancedProps(raw: WorldProp[]): WorldProp[] {
  const accepted: WorldProp[] = [];
  for (const prop of raw) {
    const isTiny = TINY_GROUND_KINDS.has(prop.kind);
    const isLarge = LARGE_LANDMARK_KINDS.has(prop.kind);

    const minTrackDist = isTiny ? 26 : 44;
    if (distanceToNearestTrack(prop.x, prop.y) < minTrackDist) continue;

    const { dist: rDist, riverWidth } = distanceToNearestRiver(prop.x, prop.y);
    const minRiverDist = riverWidth * 0.5 + (isTiny ? 12 : 24);
    if (rDist < minRiverDist) continue;

    let tooCloseStation = false;
    for (const st of Object.values(WORLD_STATIONS)) {
      const minSt = st.id === HOME_NODE_ID ? 144 : st.id === 's5_boss' ? 114 : 84;
      if (Math.hypot(prop.x - st.x, prop.y - st.y) < minSt) {
        tooCloseStation = true;
        break;
      }
    }
    if (tooCloseStation) continue;

    // Anti-clumping prop-to-prop check!
    let tooClumped = false;
    for (const other of accepted) {
      const otherTiny = TINY_GROUND_KINDS.has(other.kind);
      const otherLarge = LARGE_LANDMARK_KINDS.has(other.kind);
      const minSep = isLarge && otherLarge ? 64 : isTiny && otherTiny ? 28 : 42;
      if (Math.hypot(prop.x - other.x, prop.y - other.y) < minSep) {
        tooClumped = true;
        break;
      }
    }
    if (tooClumped) continue;

    accepted.push(prop);
  }
  return accepted;
}

export const WORLD_PROPS: WorldProp[] = buildBalancedProps(RAW_WORLD_PROPS);

// ============================================================================
// 7. SELIMUT AWAN SULAMAN EMAS ORGANIK (55 AWAN INDIVIDUAL BERLAPIS, 100% PENUH & MERATA!)
// ============================================================================

export const STAGE_FOG_SOUTH_FRONTIER_Y: Record<number, number> = {
  2: 1248,
  3: 928,
  4: 626,
  5: 296,
};

export const CLOUD_FOG_PUFFS: CloudFogPuff[] = [
  // Stage 2 Canopy
  { stage: 2, x: 340, y: 1135, scale: 1.65, variant: 0, driftSpeed: 0.34, driftAmp: 18, driftPhase: 0.2, layer: 'back' },
  { stage: 2, x: 645, y: 1090, scale: 1.82, variant: 2, flip: true, driftSpeed: 0.28, driftAmp: 15, driftPhase: 1.1, layer: 'mid' },
  { stage: 2, x: 955, y: 1164, scale: 1.66, variant: 4, driftSpeed: 0.42, driftAmp: 21, driftPhase: 1.9, layer: 'front' },
  { stage: 2, x: 1265, y: 1112, scale: 1.92, variant: 1, driftSpeed: 0.30, driftAmp: 16, driftPhase: 2.7, layer: 'mid' },
  { stage: 2, x: 1585, y: 1170, scale: 1.72, variant: 5, flip: true, driftSpeed: 0.38, driftAmp: 19, driftPhase: 3.4, layer: 'front' },
  { stage: 2, x: 1895, y: 1102, scale: 1.86, variant: 3, driftSpeed: 0.31, driftAmp: 17, driftPhase: 4.2, layer: 'mid' },
  { stage: 2, x: 2215, y: 1092, scale: 1.78, variant: 0, flip: true, driftSpeed: 0.36, driftAmp: 18, driftPhase: 5.1, layer: 'front' },
  { stage: 2, x: 475, y: 1196, scale: 1.46, variant: 3, flip: true, driftSpeed: 0.44, driftAmp: 22, driftPhase: 0.9, layer: 'front' },
  { stage: 2, x: 2075, y: 1178, scale: 1.50, variant: 4, driftSpeed: 0.40, driftAmp: 20, driftPhase: 2.2, layer: 'front' },

  // Interstitial Bridge W2-W3
  { stage: 2, x: 460, y: 975, scale: 1.72, variant: 5, driftSpeed: 0.30, driftAmp: 16, driftPhase: 1.4, layer: 'back' },
  { stage: 2, x: 820, y: 995, scale: 1.84, variant: 1, flip: true, driftSpeed: 0.35, driftAmp: 18, driftPhase: 2.6, layer: 'mid' },
  { stage: 2, x: 1185, y: 965, scale: 1.76, variant: 3, driftSpeed: 0.29, driftAmp: 15, driftPhase: 3.9, layer: 'back' },
  { stage: 2, x: 1555, y: 992, scale: 1.86, variant: 0, flip: true, driftSpeed: 0.33, driftAmp: 17, driftPhase: 0.8, layer: 'mid' },
  { stage: 2, x: 1935, y: 972, scale: 1.78, variant: 2, driftSpeed: 0.37, driftAmp: 19, driftPhase: 4.5, layer: 'back' },
  { stage: 2, x: 2230, y: 985, scale: 1.56, variant: 4, flip: true, driftSpeed: 0.31, driftAmp: 15, driftPhase: 1.7, layer: 'mid' },

  // Stage 3 Canopy (cleanly clears all W2 castles including El Solario at x=2048, y=1068)
  { stage: 3, x: 315, y: 785, scale: 1.84, variant: 1, driftSpeed: 0.32, driftAmp: 16, driftPhase: 0.4, layer: 'mid' },
  { stage: 3, x: 585, y: 826, scale: 1.66, variant: 4, flip: true, driftSpeed: 0.41, driftAmp: 20, driftPhase: 1.3, layer: 'front' },
  { stage: 3, x: 865, y: 758, scale: 1.86, variant: 2, driftSpeed: 0.29, driftAmp: 15, driftPhase: 2.1, layer: 'back' },
  { stage: 3, x: 1145, y: 828, scale: 1.74, variant: 5, driftSpeed: 0.37, driftAmp: 19, driftPhase: 2.9, layer: 'front' },
  { stage: 3, x: 1435, y: 774, scale: 1.90, variant: 0, flip: true, driftSpeed: 0.31, driftAmp: 16, driftPhase: 3.8, layer: 'mid' },
  { stage: 3, x: 1735, y: 818, scale: 1.70, variant: 3, driftSpeed: 0.43, driftAmp: 21, driftPhase: 4.5, layer: 'front' },
  { stage: 3, x: 2035, y: 760, scale: 1.78, variant: 1, flip: true, driftSpeed: 0.33, driftAmp: 17, driftPhase: 5.3, layer: 'mid' },
  { stage: 3, x: 2215, y: 794, scale: 1.52, variant: 4, flip: true, driftSpeed: 0.39, driftAmp: 18, driftPhase: 1.8, layer: 'front' },

  // Interstitial Bridge W3-W4 (clears automatically once W3 is unlocked!)
  { stage: 3, x: 425, y: 682, scale: 1.66, variant: 5, driftSpeed: 0.27, driftAmp: 14, driftPhase: 3.2, layer: 'back' },
  { stage: 3, x: 915, y: 668, scale: 1.68, variant: 2, flip: true, driftSpeed: 0.30, driftAmp: 15, driftPhase: 0.9, layer: 'back' },
  { stage: 3, x: 1385, y: 658, scale: 1.76, variant: 4, driftSpeed: 0.28, driftAmp: 14, driftPhase: 2.5, layer: 'back' },
  { stage: 3, x: 1855, y: 666, scale: 1.68, variant: 0, flip: true, driftSpeed: 0.32, driftAmp: 16, driftPhase: 4.1, layer: 'back' },

  // Stage 4 Lower Canopy (blankets shifted W4 stations cleanly while clearing W3 rooftops!)
  { stage: 4, x: 535, y: 492, scale: 1.78, variant: 2, driftSpeed: 0.35, driftAmp: 17, driftPhase: 0.7, layer: 'mid' },
  { stage: 4, x: 835, y: 536, scale: 1.66, variant: 0, flip: true, driftSpeed: 0.40, driftAmp: 19, driftPhase: 1.6, layer: 'front' },
  { stage: 4, x: 1125, y: 486, scale: 1.88, variant: 3, driftSpeed: 0.30, driftAmp: 15, driftPhase: 2.4, layer: 'mid' },
  { stage: 4, x: 1425, y: 548, scale: 1.72, variant: 5, flip: true, driftSpeed: 0.42, driftAmp: 21, driftPhase: 3.3, layer: 'front' },
  { stage: 4, x: 1755, y: 516, scale: 1.72, variant: 1, driftSpeed: 0.32, driftAmp: 16, driftPhase: 4.1, layer: 'mid' },
  { stage: 4, x: 2025, y: 494, scale: 1.56, variant: 4, flip: true, driftSpeed: 0.37, driftAmp: 18, driftPhase: 5.0, layer: 'front' },

  // Interstitial Bridge W4-W5 (fills 100% of the gap between W4 and W5 when W4 is locked, and vanishes cleanly when W4 unlocks!)
  { stage: 4, x: 615, y: 386, scale: 1.64, variant: 5, driftSpeed: 0.28, driftAmp: 14, driftPhase: 2.0, layer: 'back' },
  { stage: 4, x: 875, y: 356, scale: 1.76, variant: 1, flip: true, driftSpeed: 0.34, driftAmp: 16, driftPhase: 0.6, layer: 'mid' },
  { stage: 4, x: 1135, y: 378, scale: 1.82, variant: 4, driftSpeed: 0.38, driftAmp: 18, driftPhase: 3.1, layer: 'front' },
  { stage: 4, x: 1375, y: 334, scale: 1.86, variant: 0, flip: true, driftSpeed: 0.31, driftAmp: 15, driftPhase: 1.4, layer: 'mid' },
  { stage: 4, x: 1615, y: 376, scale: 1.80, variant: 2, driftSpeed: 0.39, driftAmp: 18, driftPhase: 4.8, layer: 'front' },
  { stage: 4, x: 1855, y: 354, scale: 1.74, variant: 3, flip: true, driftSpeed: 0.33, driftAmp: 16, driftPhase: 2.3, layer: 'mid' },
  { stage: 4, x: 2035, y: 396, scale: 1.54, variant: 5, driftSpeed: 0.29, driftAmp: 14, driftPhase: 4.6, layer: 'back' },

  // Upper W4 Shoulder Billows (fills NW and NE flanks beside Bismuth when W4 is locked, clears cleanly when W4 unlocks!)
  { stage: 4, x: 748, y: 262, scale: 1.58, variant: 0, driftSpeed: 0.30, driftAmp: 15, driftPhase: 1.9, layer: 'back' },
  { stage: 4, x: 968, y: 256, scale: 1.66, variant: 2, flip: true, driftSpeed: 0.35, driftAmp: 17, driftPhase: 3.7, layer: 'mid' },
  { stage: 4, x: 1732, y: 256, scale: 1.66, variant: 4, driftSpeed: 0.34, driftAmp: 16, driftPhase: 0.9, layer: 'mid' },
  { stage: 4, x: 1938, y: 268, scale: 1.52, variant: 1, flip: true, driftSpeed: 0.31, driftAmp: 15, driftPhase: 5.1, layer: 'back' },

  // Stage 5 Summit Canopy (lush royal crown blanketing 100% of Bismuth while keeping 140+ px clear sky above W4!)
  { stage: 5, x: 895, y: 152, scale: 1.38, variant: 2, driftSpeed: 0.31, driftAmp: 14, driftPhase: 2.4, layer: 'back' },
  { stage: 5, x: 1055, y: 156, scale: 1.48, variant: 3, flip: true, driftSpeed: 0.33, driftAmp: 15, driftPhase: 0.5, layer: 'back' },
  { stage: 5, x: 1245, y: 112, scale: 1.64, variant: 1, driftSpeed: 0.26, driftAmp: 13, driftPhase: 1.7, layer: 'back' },
  { stage: 5, x: 1475, y: 118, scale: 1.60, variant: 0, flip: true, driftSpeed: 0.29, driftAmp: 14, driftPhase: 2.8, layer: 'mid' },
  { stage: 5, x: 1645, y: 158, scale: 1.44, variant: 4, driftSpeed: 0.36, driftAmp: 15, driftPhase: 3.9, layer: 'mid' },
  { stage: 5, x: 1785, y: 154, scale: 1.38, variant: 5, flip: true, driftSpeed: 0.32, driftAmp: 14, driftPhase: 1.1, layer: 'back' },
  { stage: 5, x: 1325, y: 176, scale: 1.54, variant: 0, driftSpeed: 0.28, driftAmp: 14, driftPhase: 2.1, layer: 'back' },
  { stage: 5, x: 1175, y: 214, scale: 1.46, variant: 5, driftSpeed: 0.40, driftAmp: 16, driftPhase: 4.7, layer: 'front' },
  { stage: 5, x: 1455, y: 218, scale: 1.48, variant: 2, flip: true, driftSpeed: 0.38, driftAmp: 16, driftPhase: 1.2, layer: 'front' },
];
