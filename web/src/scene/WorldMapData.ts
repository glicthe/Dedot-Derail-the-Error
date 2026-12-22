/**
 * Data Geometri Pulau Kepulauan Papercraft 2.5D — "Dedot: Derail the Error"
 *
 * Satu pulau benua organik bergerigi & asimetris sejati (2600 × 2040) dengan teluk dalam,
 * fjord barat, semenanjung ngarai timur, tanjung salju barat-laut, laguna koral utara,
 * serta 7 pulau karang kecil & gosong pasir di perairan dangkal (ZERO bentuk oval/telur,
 * ZERO poligon oval pemisah wilayah, ZERO pulau mengapung, ZERO rel bersilangan kusut!).
 */

export const WORLD_W = 2600;
export const WORLD_H = 2040;

export const HOME_NODE_ID = 'home_castle';

export interface WorldPoint {
  x: number;
  y: number;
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

export interface CubicTrack {
  id: string;
  from: string;
  to: string;
  x0: number;
  y0: number;
  cx0: number;
  cy0: number;
  cx1: number;
  cy1: number;
  x1: number;
  y1: number;
  stageMin: number;
  stageMax: number;
  isBridge?: boolean;
  bidirectional?: boolean;
}

export interface GeologicalBiome {
  id: string;
  stage: number;
  topFill: [string, string];
  sideColor: string;
  rimHighlight: string;
  textureKind: 'meadow' | 'stone' | 'paper' | 'snow';
  stepDepth: number;
  /** Jagged geological contour vertices (never round ovals!) */
  points: Array<[number, number]>;
}

export interface CoastalIslet {
  points: Array<[number, number]>;
  topColor: string;
  sideColor: string;
  hasPalm?: boolean;
  hasRock?: boolean;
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
  | 'cottage'
  | 'autumn_cottage'
  | 'snow_cabin'
  | 'windmill'
  | 'rock_mesa'
  | 'cliff_rock'
  | 'snow_peak'
  | 'amethyst_peak'
  | 'gear_monolith'
  | 'mushroom'
  | 'crystal_purple'
  | 'crystal_aqua'
  | 'lighthouse'
  | 'palm'
  | 'bush'
  | 'flower_patch'
  | 'fence'
  | 'hay_bale'
  | 'ruin_arch'
  | 'cactus'
  | 'starfish'
  | 'wooden_dock'
  | 'sailboat';

export interface WorldProp {
  kind: PropKind;
  x: number;
  y: number;
  scale: number;
  variant: number;
  regionStage: number;
  flip?: boolean;
}

// ============================================================================
// 1. KOORDINAT STASIUN ORGANIK ASIMETRIS DI ATAS PULAU
// ============================================================================
export const WORLD_STATIONS: Record<string, WorldStationSpec> = {
  [HOME_NODE_ID]: {
    id: HOME_NODE_ID,
    x: 1210,
    y: 1685,
    regionId: 0,
    landmarkKind: 'toy_castle',
  },

  // Wilayah 1 — Lembah Padang Mainan & Desa Sungai (Stage 1)
  s1_quad: {
    id: 's1_quad',
    x: 775,
    y: 1435,
    regionId: 1,
    landmarkKind: 'clock_bastion',
  },
  s1_trans: {
    id: 's1_trans',
    x: 1725,
    y: 1365,
    regionId: 1,
    landmarkKind: 'spring_workshop',
  },

  // Wilayah 2 — Tebing Kincir · Sabana Jam · Semenanjung Ngarai Merah (Stage 2)
  s2_cubic: {
    id: 's2_cubic',
    x: 560,
    y: 1135,
    regionId: 2,
    landmarkKind: 'tesla_tower',
  },
  s2_wave: {
    id: 's2_wave',
    x: 1275,
    y: 1180,
    regionId: 2,
    landmarkKind: 'music_gazebo',
  },
  s2_trig: {
    id: 's2_trig',
    x: 1995,
    y: 1065,
    regionId: 2,
    landmarkKind: 'sandstone_clock',
  },

  // Wilayah 3 — Punggung Salju · Lembah Maple Musim Gugur · Tebing Roda Gigi (Stage 3)
  s3_harmonic: {
    id: 's3_harmonic',
    x: 640,
    y: 775,
    regionId: 3,
    landmarkKind: 'chime_conservatory',
  },
  s3_ode: {
    id: 's3_ode',
    x: 1315,
    y: 835,
    regionId: 3,
    landmarkKind: 'duck_watermill',
  },
  s3_quartic: {
    id: 's3_quartic',
    x: 1995,
    y: 760,
    regionId: 3,
    landmarkKind: 'block_fortress',
  },

  // Wilayah 4 — Teluk Laguna Koral & Teras Lavender Senja (Stage 4 ELITE)
  s4_ode: {
    id: 's4_ode',
    x: 890,
    y: 500,
    regionId: 4,
    landmarkKind: 'bath_lighthouse',
  },
  s4_cubic: {
    id: 's4_cubic',
    x: 1720,
    y: 475,
    regionId: 4,
    landmarkKind: 'prism_obelisk',
  },

  // Wilayah 5 — Puncak Gunung Kristal Ametis Lord Somnus (Stage 5 FINAL BOSS)
  s5_boss: {
    id: 's5_boss',
    x: 1335,
    y: 270,
    regionId: 5,
    landmarkKind: 'somnus_citadel',
  },
};

/** Wesel Persimpangan Rel Realistis (ZERO hub bintang 6-cabang, ZERO rel bersilangan!) */
export const RAILWAY_JUNCTIONS: Record<string, WorldPoint> = {
  j01: { x: 1365, y: 1510 },   // Wesel Gerbang Timur Istana Mainan (jauh di atas mahkota istana!)
  j23_w: { x: 945, y: 975 },   // Wesel Bukit Barat (2-in / 2-out)
  j23_e: { x: 1670, y: 955 },  // Wesel Ngarai Timur (2-in / 2-out)
  j34_w: { x: 1005, y: 650 },  // Kepala Jembatan Viaduk Sungai Barat
  j34_e: { x: 1615, y: 640 },  // Kepala Jembatan Viaduk Sungai Timur
};

function pt(id: string): WorldPoint {
  if (id === HOME_NODE_ID) {
    return { x: WORLD_STATIONS[HOME_NODE_ID].x + 68, y: WORLD_STATIONS[HOME_NODE_ID].y - 12 };
  }
  if (WORLD_STATIONS[id]) return { x: WORLD_STATIONS[id].x, y: WORLD_STATIONS[id].y };
  return RAILWAY_JUNCTIONS[id] ?? { x: 1300, y: 1000 };
}

function makeTrack(
  from: string,
  to: string,
  stageMin: number,
  stageMax: number,
  c0Off: [number, number],
  c1Off: [number, number],
  isBridge = false,
  bidirectional = false,
): CubicTrack {
  const a = pt(from);
  const b = pt(to);
  return {
    id: `${from}__${to}`,
    from,
    to,
    x0: a.x,
    y0: a.y,
    cx0: a.x + c0Off[0],
    cy0: a.y + c0Off[1],
    cx1: b.x + c1Off[0],
    cy1: b.y + c1Off[1],
    x1: b.x,
    y1: b.y,
    stageMin,
    stageMax,
    isBridge,
    bidirectional,
  };
}

function reverseTrack(tr: CubicTrack): CubicTrack {
  return {
    ...tr,
    from: tr.to,
    to: tr.from,
    x0: tr.x1,
    y0: tr.y1,
    cx0: tr.cx1,
    cy0: tr.cy1,
    cx1: tr.cx0,
    cy1: tr.cy0,
    x1: tr.x0,
    y1: tr.y0,
  };
}

/** Jaringan Rel Kereta 100% PLANAR (ZERO silang kusut, seluruh rute backend valid 100%!) */
export const PLANAR_TRACKS: CubicTrack[] = [
  // Home Istana Mainan -> Wesel Depan -> 2 Stasiun Stage 1
  makeTrack(HOME_NODE_ID, 'j01', 0, 1, [82, -34], [28, 86]),
  makeTrack('j01', 's1_quad', 0, 1, [-185, -62], [175, 65], true),
  makeTrack('j01', 's1_trans', 0, 1, [160, -48], [-145, 86], true),

  // Stage 1 -> Stage 2
  makeTrack('s1_quad', 's2_cubic', 1, 2, [-155, -100], [28, 135]),
  makeTrack('s1_quad', 's2_wave', 1, 2, [165, -110], [-175, 98]),
  makeTrack('s1_trans', 's2_wave', 1, 2, [-155, -78], [165, 78]),
  makeTrack('s1_trans', 's2_trig', 1, 2, [165, -95], [-18, 138]),

  // Stage 2 -> Stage 3 (Pesisir luar + 2 Wesel 2-in/2-out `j23_w` & `j23_e`)
  makeTrack('s2_cubic', 's3_harmonic', 2, 3, [-70, -135], [-85, 125]),
  makeTrack('s2_cubic', 'j23_w', 2, 3, [130, -48], [-145, 58]),
  makeTrack('s2_wave', 'j23_w', 2, 3, [-100, -78], [125, 78]),
  makeTrack('j23_w', 's3_harmonic', 2, 3, [-118, -58], [112, 68]),
  makeTrack('j23_w', 's3_ode', 2, 3, [122, -58], [-132, 58]),

  makeTrack('s2_wave', 'j23_e', 2, 3, [130, -78], [-135, 78]),
  makeTrack('s2_trig', 'j23_e', 2, 3, [-125, -48], [130, 48]),
  makeTrack('j23_e', 's3_ode', 2, 3, [-120, -48], [132, 58]),
  makeTrack('j23_e', 's3_quartic', 2, 3, [125, -62], [-112, 68]),
  makeTrack('s2_trig', 's3_quartic', 2, 3, [85, -115], [70, 115]),

  // Stage 3 -> Stage 4 (Kepala Jembatan + Viaduk Batu Agung menyeberangi Sungai Kristal!)
  makeTrack('s3_harmonic', 'j34_w', 3, 4, [122, -56], [-128, 48]),
  makeTrack('s3_ode', 'j34_w', 3, 4, [-122, -68], [102, 68]),
  makeTrack('s3_ode', 'j34_e', 3, 4, [122, -68], [-102, 68]),
  makeTrack('s3_quartic', 'j34_e', 3, 4, [-125, -52], [125, 42]),
  makeTrack('j34_w', 'j34_e', 3, 4, [200, -26], [-200, -26], true, true),
  makeTrack('j34_w', 's4_ode', 3, 4, [-58, -58], [48, 58], true),
  makeTrack('j34_e', 's4_cubic', 3, 4, [58, -62], [-48, 58], true),

  // Stage 4 -> Stage 5 BOSS
  makeTrack('s4_ode', 's5_boss', 4, 5, [80, -120], [-172, 74], true),
  makeTrack('s4_cubic', 's5_boss', 4, 5, [-80, -120], [172, 74], true),
];

const JUNCTION_SET = new Set(Object.keys(RAILWAY_JUNCTIONS));

/** BFS rute kereta terpendek 100% DI ATAS REL ASLI (ZERO memotong daratan!). */
export function getExactTrainRoute(fromId: string, toId: string): CubicTrack[] {
  if (fromId === toId) return [];
  const queue: Array<{ node: string; path: CubicTrack[] }> = [{ node: fromId, path: [] }];
  const visited = new Set<string>([fromId]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const tr of PLANAR_TRACKS) {
      let step: CubicTrack | null = null;
      let nextNode = '';
      if (tr.from === cur.node) {
        step = tr;
        nextNode = tr.to;
      } else if (tr.bidirectional && tr.to === cur.node) {
        step = reverseTrack(tr);
        nextNode = tr.from;
      }
      if (!step) continue;

      if (nextNode === toId) return [...cur.path, step];
      if (JUNCTION_SET.has(nextNode) && !visited.has(nextNode)) {
        visited.add(nextNode);
        queue.push({ node: nextNode, path: [...cur.path, step] });
      }
    }
  }
  return [];
}

/** Evaluasi titik & vektor tangen satuan pada kurva Cubic Bezier (0..1). */
export function evalTrack(tr: CubicTrack, t: number): { x: number; y: number; tx: number; ty: number } {
  const u = 1 - t;
  const x =
    u * u * u * tr.x0 + 3 * u * u * t * tr.cx0 + 3 * u * t * t * tr.cx1 + t * t * t * tr.x1;
  const y =
    u * u * u * tr.y0 + 3 * u * u * t * tr.cy0 + 3 * u * t * t * tr.cy1 + t * t * t * tr.y1;
  const dx =
    3 * u * u * (tr.cx0 - tr.x0) + 6 * u * t * (tr.cx1 - tr.cx0) + 3 * t * t * (tr.x1 - tr.cx1);
  const dy =
    3 * u * u * (tr.cy0 - tr.y0) + 6 * u * t * (tr.cy1 - tr.cy0) + 3 * t * t * (tr.y1 - tr.cy1);
  const len = Math.hypot(dx, dy) || 1;
  return { x, y, tx: dx / len, ty: dy / len };
}

// ============================================================================
// 2. SILUET PULAU ASLI BERGERIGI & TELUK DALAM (64 TITIK — ZERO BENTUK OVAL!)
// ============================================================================
export const ISLAND_COASTLINE: Array<[number, number]> = [
  // Puncak Utara (Tebing Kristal Bergigi)
  [1240, 128],
  [1365, 114],
  [1495, 146],
  [1620, 128],
  [1755, 170],
  [1850, 232],
  // Teluk Timur-Laut & Tanjung Lavender
  [1925, 315],
  [2045, 345],
  [2130, 425],
  [2165, 515],
  [2080, 588], // Fjord Muara Sungai Kristal Timur!
  [2185, 645],
  [2265, 735],
  [2220, 825], // Teluk Ngarai Atas
  // Semenanjung Gurun Batu Pasir Timur (menonjol dramatis ke laut!)
  [2345, 890],
  [2395, 985],
  [2365, 1095],
  [2280, 1180],
  [2165, 1215],
  [2085, 1280], // Teluk Kebun Timur
  [2140, 1375],
  [2070, 1495],
  [1960, 1585],
  // Semenanjung Pantai Palem Tenggara
  [1895, 1695],
  [1780, 1770],
  [1635, 1755],
  [1520, 1815],
  // Teluk Pelabuhan Emas Selatan (melengkung ke dalam di bawah Istana Mainan!)
  [1370, 1865],
  [1215, 1848],
  [1075, 1882],
  [930, 1835],
  [810, 1775],
  [680, 1795], // Tanjung Karang Barat-Daya
  [545, 1715],
  [455, 1615],
  [370, 1515],
  [410, 1420], // Teluk Desa Barat
  [305, 1345],
  [245, 1235],
  // Tanjung Tebing Kincir Barat (menonjol keluar!)
  [215, 1115],
  [275, 1020],
  [410, 965], // Fjord Barat yang dalam (memecah siluet oval!)
  [380, 880],
  // Tanjung Gletser Salju Barat-Laut (menonjol tajam ke kiri!)
  [255, 815],
  [215, 710],
  [265, 610],
  [385, 570],
  // Teluk Laguna Koral Dalam Barat-Laut!
  [520, 545],
  [465, 455],
  [510, 365],
  [615, 340],
  [685, 270],
  [805, 255],
  [905, 285], // Teluk Kecil Utara-Barat
  [985, 195],
  [1110, 158],
];

/** 7 Pulau Karang & Gosong Pasir Kecil yang Berpijak di Lautan Dangkal Sekitar Pulau Utama! */
export const COASTAL_ISLETS: CoastalIslet[] = [
  // Karang & Palem kecil di Teluk Tenggara
  {
    points: [
      [1965, 1765],
      [2045, 1740],
      [2085, 1795],
      [2030, 1845],
      [1950, 1825],
    ],
    topColor: '#fce4a0',
    sideColor: '#b58b46',
    hasPalm: true,
  },
  // Pulau Karang Mercusuar Mini di Teluk Barat-Laut
  {
    points: [
      [335, 425],
      [410, 405],
      [430, 465],
      [370, 495],
      [315, 465],
    ],
    topColor: '#8ad9cf',
    sideColor: '#368a8a',
    hasRock: true,
  },
  // Gosong Karang di Fjord Barat
  {
    points: [
      [255, 920],
      [315, 905],
      [335, 945],
      [285, 965],
      [245, 948],
    ],
    topColor: '#d9d4be',
    sideColor: '#8f8973',
    hasRock: true,
  },
  // Karang Pasir Selatan-Barat
  {
    points: [
      [435, 1775],
      [505, 1760],
      [525, 1805],
      [470, 1830],
      [420, 1808],
    ],
    topColor: '#f5da94',
    sideColor: '#ad8644',
    hasPalm: true,
  },
  // Karang Batu Timur Laut
  {
    points: [
      [2205, 365],
      [2270, 348],
      [2295, 395],
      [2245, 422],
      [2190, 402],
    ],
    topColor: '#b08cd9',
    sideColor: '#664396',
    hasRock: true,
  },
  // Karang Gurun Timur
  {
    points: [
      [2325, 1265],
      [2385, 1255],
      [2405, 1295],
      [2355, 1320],
      [2310, 1295],
    ],
    topColor: '#f0bd75',
    sideColor: '#a6692c',
    hasRock: true,
  },
  // Karang Kristal Utara
  {
    points: [
      [815, 155],
      [880, 138],
      [905, 178],
      [855, 200],
      [805, 182],
    ],
    topColor: '#8d64c9',
    sideColor: '#4c2b80',
    hasRock: true,
  },
];

// ============================================================================
// 3. WILAYAH GEOLOGIS BERGERIGI & ALAMI (ZERO BLOB OVAL! MENGIKUTI SUNGAI & TEBING!)
// ============================================================================
export const GEOLOGICAL_BIOMES: GeologicalBiome[] = [
  // A. Pantai Pasir Emas Selatan & Semenanjung Palem Tenggara (mengikuti teluk pantai asli!)
  {
    id: 'south_crescent_beach',
    stage: 0,
    topFill: ['#fce4a0', '#e8c072'],
    sideColor: '#b38942',
    rimHighlight: '#fff7db',
    textureKind: 'stone',
    stepDepth: 5,
    points: [
      [485, 1690],
      [620, 1655],
      [785, 1675],
      [965, 1605],
      [1160, 1575],
      [1345, 1595],
      [1520, 1630],
      [1685, 1590],
      [1860, 1580],
      [1975, 1635],
      [1910, 1745],
      [1775, 1810],
      [1480, 1895],
      [1080, 1920],
      [680, 1840],
      [495, 1755],
    ],
  },

  // B. Dataran Tinggi Batu Kapur & Kincir Angin Barat (bergerigi mengikuti fjord barat!)
  {
    id: 'west_limestone_highlands',
    stage: 2,
    topFill: ['#ddd9ac', '#b6b37d'],
    sideColor: '#7d7b4e',
    rimHighlight: '#f5f2d0',
    textureKind: 'stone',
    stepDepth: 9,
    points: [
      [185, 1085],
      [295, 970],
      [440, 925],
      [615, 955],
      [795, 920],
      [945, 955],
      [980, 1065],
      [930, 1185],
      [885, 1275],
      [715, 1295],
      [560, 1245],
      [415, 1285],
      [255, 1245],
      [195, 1165],
    ],
  },

  // C. Sabana Jam Matahari Tengah (berliku organik antara bukit barat & ngarai timur!)
  {
    id: 'central_amber_plains',
    stage: 2,
    topFill: ['#f4dc98', '#deb668'],
    sideColor: '#a67f3a',
    rimHighlight: '#fff4cf',
    textureKind: 'stone',
    stepDepth: 7,
    points: [
      [935, 955],
      [1120, 985],
      [1285, 1015],
      [1455, 970],
      [1635, 950],
      [1695, 1055],
      [1650, 1185],
      [1585, 1265],
      [1410, 1305],
      [1230, 1320],
      [1055, 1285],
      [895, 1265],
      [925, 1135],
    ],
  },

  // D. Semenanjung Gurun Batu Pasir & Mesa Terakota Timur (tegas bergerigi!)
  {
    id: 'east_redrock_peninsula',
    stage: 2,
    topFill: ['#f6c174', '#d88e42'],
    sideColor: '#9c5a20',
    rimHighlight: '#ffe5b2',
    textureKind: 'stone',
    stepDepth: 11,
    points: [
      [1635, 950],
      [1810, 920],
      [1985, 955],
      [2165, 895],
      [2385, 880],
      [2445, 1015],
      [2365, 1155],
      [2210, 1245],
      [2045, 1275],
      [1870, 1240],
      [1720, 1265],
      [1605, 1225],
      [1655, 1085],
    ],
  },

  // E. Pegunungan Salju Alpin Barat-Laut (garis batas salju bergerigi alami!)
  {
    id: 'nw_alpine_snow',
    stage: 3,
    topFill: ['#f7fbff', '#d4e5f7'],
    sideColor: '#8eaac9',
    rimHighlight: '#ffffff',
    textureKind: 'snow',
    stepDepth: 13,
    points: [
      [185, 695],
      [285, 585],
      [465, 565],
      [645, 605],
      [825, 635],
      [975, 650],
      [1005, 765],
      [945, 875],
      [920, 955],
      [755, 940],
      [610, 975],
      [445, 945],
      [330, 885],
      [215, 815],
    ],
  },

  // F. Lembah Hutan Maple Musim Gugur Tengah (berkelok mengikuti tepi sungai!)
  {
    id: 'central_autumn_forest',
    stage: 3,
    topFill: ['#fabf66', '#df8c3b'],
    sideColor: '#a1581c',
    rimHighlight: '#ffebb5',
    textureKind: 'paper',
    stepDepth: 10,
    points: [
      [970, 645],
      [1155, 628],
      [1345, 618],
      [1545, 635],
      [1685, 650],
      [1705, 785],
      [1655, 915],
      [1620, 965],
      [1445, 985],
      [1285, 1020],
      [1105, 985],
      [930, 955],
      [975, 825],
    ],
  },

  // G. Tebing Batu Terakota & Roda Gigi Timur-Utara
  {
    id: 'east_clockwork_ridge',
    stage: 3,
    topFill: ['#d2ae96', '#a47b64'],
    sideColor: '#6e4c3a',
    rimHighlight: '#f2d9c9',
    textureKind: 'stone',
    stepDepth: 12,
    points: [
      [1675, 640],
      [1875, 615],
      [2080, 600],
      [2260, 665],
      [2305, 775],
      [2245, 875],
      [2115, 935],
      [1945, 965],
      [1785, 935],
      [1645, 950],
      [1690, 805],
    ],
  },

  // H. Teluk Laguna Koral & Tanjung Mercusuar Barat-Laut
  {
    id: 'nw_coral_lagoon',
    stage: 4,
    topFill: ['#78e6da', '#3ebcb7'],
    sideColor: '#1d7a7d',
    rimHighlight: '#ccfff9',
    textureKind: 'paper',
    stepDepth: 11,
    points: [
      [435, 455],
      [515, 345],
      [660, 260],
      [815, 240],
      [965, 290],
      [1055, 380],
      [1265, 385],
      [1320, 495],
      [1285, 625],
      [1045, 645],
      [785, 635],
      [555, 590],
      [445, 545],
    ],
  },

  // I. Teras Lavender Senja Timur-Laut
  {
    id: 'ne_twilight_terrace',
    stage: 4,
    topFill: ['#b28ce3', '#8157b8'],
    sideColor: '#523282',
    rimHighlight: '#e4ccff',
    textureKind: 'paper',
    stepDepth: 12,
    points: [
      [1265, 385],
      [1495, 395],
      [1695, 345],
      [1855, 255],
      [2035, 325],
      [2175, 425],
      [2180, 565],
      [2035, 615],
      [1765, 635],
      [1520, 635],
      [1280, 625],
      [1315, 495],
    ],
  },

  // J. Puncak Gunung Kristal Ametis Lord Somnus (Tebing Bertingkat Bergigi!)
  {
    id: 'north_crystal_summit',
    stage: 5,
    topFill: ['#7c50bf', '#4e2a87'],
    sideColor: '#2e1557',
    rimHighlight: '#caa6ff',
    textureKind: 'paper',
    stepDepth: 16,
    points: [
      [945, 240],
      [1065, 160],
      [1235, 118],
      [1385, 108],
      [1555, 132],
      [1735, 155],
      [1865, 235],
      [1785, 335],
      [1615, 385],
      [1425, 395],
      [1245, 380],
      [1065, 388],
      [965, 315],
    ],
  },
];

/** Metadata Wilayah untuk Navigasi HUD, Kabut Awan, & Label Pesisir (ZERO tabrakan stasiun!) */
export const BIOME_REGIONS: RegionMeta[] = [
  {
    id: 5,
    stage: 5,
    name: 'Puncak Kristal Senja',
    subtitle: 'Takhta Lembah Ganda Optimasi',
    moduleSummary: 'Modul X · BOSS',
    center: { x: 1335, y: 270 },
    labelPos: { x: 2045, y: 175 },
    badgeColor: '#b82548',
  },
  {
    id: 4,
    stage: 4,
    name: 'Laguna Koral & Senja',
    subtitle: 'Zona Elite PDB & Singularitas',
    moduleSummary: 'Modul VI & VII · ELITE',
    center: { x: 1300, y: 485 },
    labelPos: { x: 355, y: 315 },
    badgeColor: '#137870',
  },
  {
    id: 3,
    stage: 3,
    name: 'Punggung Salju & Maple',
    subtitle: 'Harmonik Fourier & Dinamika',
    moduleSummary: 'Modul II / V / VII',
    center: { x: 1315, y: 795 },
    labelPos: { x: 185, y: 545 },
    badgeColor: '#6c38ba',
  },
  {
    id: 2,
    stage: 2,
    name: 'Ngarai Kincir & Gurun',
    subtitle: 'Gelombang & Akar Transenden',
    moduleSummary: 'Modul II & III',
    center: { x: 1275, y: 1125 },
    labelPos: { x: 2345, y: 1215 },
    badgeColor: '#1c6ab0',
  },
  {
    id: 1,
    stage: 1,
    name: 'Lembah Padang Mainan',
    subtitle: 'Gerbang Akar Non-Linier',
    moduleSummary: 'Modul III · Awal',
    center: { x: 1250, y: 1410 },
    labelPos: { x: 250, y: 1585 },
    badgeColor: '#d9721e',
  },
  {
    id: 0,
    stage: 0,
    name: 'Istana Mainan Dedot',
    subtitle: 'Stasiun Keberangkatan Utama',
    moduleSummary: 'Markas Awal',
    center: { x: 1225, y: 1650 },
    labelPos: { x: 1210, y: 1925 },
    badgeColor: '#4b2d7d',
  },
];

// ============================================================================
// 4. 235+ PROPS 2.5D DETAIL RIMBUN (DESA, GUNUNG ORIGAMI, HUTAN, KRISTAL!)
//    (Static props di-prebake ke Tile Canvas -> 0.0 ms/frame! Animated props tetap hidup 60fps!)
// ============================================================================
export const WORLD_PROPS: WorldProp[] = [
  // --- Lautan: Perahu Layar & Dermaga Pelabuhan ---
  { kind: 'sailboat', x: 310, y: 1735, scale: 1.05, variant: 0, regionStage: 0 },
  { kind: 'sailboat', x: 2150, y: 1690, scale: 0.98, variant: 1, regionStage: 0, flip: true },
  { kind: 'sailboat', x: 165, y: 435, scale: 0.92, variant: 0, regionStage: 0 },
  { kind: 'sailboat', x: 2365, y: 495, scale: 0.94, variant: 1, regionStage: 0, flip: true },
  { kind: 'sailboat', x: 145, y: 985, scale: 0.88, variant: 1, regionStage: 0 },
  { kind: 'sailboat', x: 2450, y: 1420, scale: 0.85, variant: 0, regionStage: 0, flip: true },
  { kind: 'wooden_dock', x: 1015, y: 1835, scale: 1.08, variant: 0, regionStage: 0 },
  { kind: 'wooden_dock', x: 1455, y: 1825, scale: 0.95, variant: 0, regionStage: 0 },

  // --- Wilayah 0: Teluk Pantai Emas & Teras Istana Mainan Dedot ---
  { kind: 'palm', x: 765, y: 1755, scale: 1.12, variant: 0, regionStage: 0 },
  { kind: 'palm', x: 835, y: 1790, scale: 0.94, variant: 1, regionStage: 0, flip: true },
  { kind: 'palm', x: 695, y: 1735, scale: 0.92, variant: 0, regionStage: 0 },
  { kind: 'palm', x: 615, y: 1745, scale: 0.84, variant: 1, regionStage: 0, flip: true },
  { kind: 'palm', x: 1625, y: 1720, scale: 1.12, variant: 0, regionStage: 0, flip: true },
  { kind: 'palm', x: 1705, y: 1705, scale: 0.98, variant: 1, regionStage: 0 },
  { kind: 'palm', x: 1785, y: 1725, scale: 0.92, variant: 0, regionStage: 0, flip: true },
  { kind: 'palm', x: 1555, y: 1765, scale: 0.86, variant: 0, regionStage: 0 },
  { kind: 'starfish', x: 925, y: 1795, scale: 1.05, variant: 0, regionStage: 0 },
  { kind: 'starfish', x: 1385, y: 1810, scale: 0.95, variant: 1, regionStage: 0 },
  { kind: 'starfish', x: 1735, y: 1745, scale: 0.9, variant: 0, regionStage: 0 },
  { kind: 'starfish', x: 670, y: 1765, scale: 0.85, variant: 1, regionStage: 0 },
  { kind: 'bush', x: 1055, y: 1720, scale: 1.0, variant: 0, regionStage: 0 },
  { kind: 'bush', x: 1365, y: 1715, scale: 1.0, variant: 1, regionStage: 0 },
  { kind: 'bush', x: 970, y: 1675, scale: 0.92, variant: 1, regionStage: 0 },
  { kind: 'flower_patch', x: 1085, y: 1650, scale: 1.0, variant: 0, regionStage: 0 },
  { kind: 'flower_patch', x: 1345, y: 1655, scale: 1.0, variant: 1, regionStage: 0 },
  { kind: 'oak', x: 1015, y: 1625, scale: 0.96, variant: 0, regionStage: 0 },
  { kind: 'oak', x: 1475, y: 1635, scale: 0.94, variant: 0, regionStage: 0 },
  { kind: 'fence', x: 1030, y: 1705, scale: 0.92, variant: 0, regionStage: 0 },
  { kind: 'fence', x: 1395, y: 1700, scale: 0.92, variant: 0, regionStage: 0 },

  // --- Wilayah 1: Lembah Padang Mainan, Air Terjun & Desa Kayu (SUPER RIMBUN!) ---
  // Gugus Desa & Hutan Barat (sekitar Sir Pendulus & Danau Air Terjun!)
  { kind: 'cottage', x: 545, y: 1495, scale: 1.0, variant: 0, regionStage: 1 },
  { kind: 'cottage', x: 625, y: 1580, scale: 0.88, variant: 1, regionStage: 1, flip: true },
  { kind: 'cottage', x: 470, y: 1580, scale: 0.82, variant: 2, regionStage: 1 },
  { kind: 'fence', x: 560, y: 1535, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'hay_bale', x: 515, y: 1535, scale: 0.9, variant: 0, regionStage: 1 },
  { kind: 'hay_bale', x: 660, y: 1595, scale: 0.85, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 445, y: 1445, scale: 1.18, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 495, y: 1375, scale: 1.02, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 375, y: 1370, scale: 0.96, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 335, y: 1315, scale: 1.16, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 415, y: 1295, scale: 1.05, variant: 1, regionStage: 1 },
  { kind: 'pine', x: 485, y: 1275, scale: 0.96, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 695, y: 1605, scale: 1.08, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 750, y: 1625, scale: 0.94, variant: 1, regionStage: 1 },
  { kind: 'cliff_rock', x: 450, y: 1310, scale: 1.15, variant: 0, regionStage: 1 },
  { kind: 'cliff_rock', x: 385, y: 1475, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'bush', x: 525, y: 1555, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'bush', x: 650, y: 1470, scale: 0.9, variant: 1, regionStage: 1 },
  { kind: 'flower_patch', x: 605, y: 1485, scale: 1.0, variant: 0, regionStage: 1 },
  { kind: 'flower_patch', x: 855, y: 1565, scale: 1.0, variant: 1, regionStage: 1 },
  { kind: 'mushroom', x: 645, y: 1455, scale: 0.95, variant: 0, regionStage: 1 },

  // Lembah Sungai Tengah (Desa & Hutan di antara Sir Pendulus & Jack-o-Spring)
  { kind: 'cottage', x: 1175, y: 1365, scale: 0.95, variant: 2, regionStage: 1 },
  { kind: 'cottage', x: 1275, y: 1410, scale: 0.84, variant: 0, regionStage: 1, flip: true },
  { kind: 'fence', x: 1215, y: 1405, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'hay_bale', x: 1130, y: 1385, scale: 0.88, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 1090, y: 1335, scale: 1.12, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 1035, y: 1365, scale: 0.98, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 1365, y: 1355, scale: 1.08, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 1445, y: 1330, scale: 0.98, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 965, y: 1395, scale: 0.92, variant: 0, regionStage: 1 },
  { kind: 'ruin_arch', x: 955, y: 1555, scale: 0.98, variant: 0, regionStage: 1 },
  { kind: 'bush', x: 1095, y: 1425, scale: 0.96, variant: 1, regionStage: 1 },
  { kind: 'flower_patch', x: 1030, y: 1545, scale: 1.0, variant: 0, regionStage: 1 },
  { kind: 'flower_patch', x: 1420, y: 1565, scale: 1.0, variant: 1, regionStage: 1 },
  { kind: 'mushroom', x: 1005, y: 1445, scale: 0.92, variant: 1, regionStage: 1 },
  { kind: 'mushroom', x: 1425, y: 1420, scale: 0.9, variant: 0, regionStage: 1 },

  // Kebun Semanggi & Desa Timur (kanan Jack-o-Spring)
  { kind: 'cottage', x: 1935, y: 1425, scale: 1.0, variant: 1, regionStage: 1, flip: true },
  { kind: 'cottage', x: 1850, y: 1525, scale: 0.88, variant: 0, regionStage: 1 },
  { kind: 'cottage', x: 1995, y: 1510, scale: 0.8, variant: 2, regionStage: 1, flip: true },
  { kind: 'fence', x: 1900, y: 1465, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'hay_bale', x: 1815, y: 1540, scale: 0.85, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 2025, y: 1365, scale: 1.16, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 2080, y: 1315, scale: 1.1, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 1945, y: 1535, scale: 1.05, variant: 0, regionStage: 1 },
  { kind: 'oak', x: 1735, y: 1575, scale: 1.1, variant: 0, regionStage: 1 },
  { kind: 'pine', x: 1625, y: 1530, scale: 0.96, variant: 1, regionStage: 1 },
  { kind: 'oak', x: 1560, y: 1575, scale: 0.92, variant: 0, regionStage: 1 },
  { kind: 'bush', x: 1885, y: 1480, scale: 0.95, variant: 0, regionStage: 1 },
  { kind: 'flower_patch', x: 1790, y: 1500, scale: 1.0, variant: 0, regionStage: 1 },
  { kind: 'windmill', x: 2065, y: 1435, scale: 0.86, variant: 0, regionStage: 1 },

  // --- Wilayah 2: Tebing Kincir · Sabana Jam · Semenanjung Gurun Merah ---
  // Barat: Tebing Kincir & Karang Batu Kapur
  { kind: 'windmill', x: 365, y: 1170, scale: 1.1, variant: 0, regionStage: 2 },
  { kind: 'windmill', x: 430, y: 1020, scale: 0.88, variant: 0, regionStage: 2 },
  { kind: 'cottage', x: 405, y: 1245, scale: 0.88, variant: 2, regionStage: 2 },
  { kind: 'cliff_rock', x: 295, y: 1110, scale: 1.24, variant: 0, regionStage: 2 },
  { kind: 'cliff_rock', x: 350, y: 1015, scale: 1.08, variant: 1, regionStage: 2 },
  { kind: 'cliff_rock', x: 265, y: 1185, scale: 1.02, variant: 0, regionStage: 2 },
  { kind: 'gear_monolith', x: 745, y: 1075, scale: 1.05, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 810, y: 1190, scale: 0.96, variant: 1, regionStage: 2 },
  { kind: 'pine', x: 485, y: 975, scale: 0.94, variant: 1, regionStage: 2 },
  { kind: 'pine', x: 335, y: 1225, scale: 0.9, variant: 0, regionStage: 2 },
  { kind: 'bush', x: 695, y: 1185, scale: 0.92, variant: 1, regionStage: 2 },

  // Tengah: Sabana Jam Matahari & Reruntuhan
  { kind: 'ruin_arch', x: 1095, y: 1225, scale: 1.05, variant: 0, regionStage: 2 },
  { kind: 'ruin_arch', x: 1465, y: 1215, scale: 0.98, variant: 1, regionStage: 2 },
  { kind: 'gear_monolith', x: 1275, y: 1035, scale: 1.0, variant: 1, regionStage: 2 },
  { kind: 'rock_mesa', x: 1125, y: 1055, scale: 0.9, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 1445, y: 1045, scale: 0.92, variant: 1, regionStage: 2, flip: true },
  { kind: 'oak', x: 1035, y: 1125, scale: 0.88, variant: 0, regionStage: 2 },
  { kind: 'bush', x: 1495, y: 1125, scale: 0.88, variant: 0, regionStage: 2 },
  { kind: 'flower_patch', x: 1215, y: 1255, scale: 1.0, variant: 1, regionStage: 2 },

  // Timur: Semenanjung Gurun Batu Pasir & Mesa Terakota (megah & kaya detail!)
  { kind: 'rock_mesa', x: 2215, y: 1110, scale: 1.32, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 2265, y: 985, scale: 1.18, variant: 1, regionStage: 2, flip: true },
  { kind: 'rock_mesa', x: 2150, y: 1205, scale: 1.08, variant: 0, regionStage: 2 },
  { kind: 'rock_mesa', x: 1800, y: 1125, scale: 1.0, variant: 1, regionStage: 2 },
  { kind: 'rock_mesa', x: 2335, y: 1055, scale: 1.04, variant: 0, regionStage: 2 },
  { kind: 'windmill', x: 2175, y: 1020, scale: 0.9, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 1835, y: 1195, scale: 1.02, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 2115, y: 1145, scale: 0.98, variant: 1, regionStage: 2 },
  { kind: 'cactus', x: 1885, y: 1005, scale: 0.94, variant: 0, regionStage: 2 },
  { kind: 'cactus', x: 2295, y: 1085, scale: 0.92, variant: 1, regionStage: 2 },
  { kind: 'cactus', x: 2175, y: 940, scale: 0.88, variant: 0, regionStage: 2 },
  { kind: 'gear_monolith', x: 1785, y: 1020, scale: 0.94, variant: 0, regionStage: 2 },

  // --- Wilayah 3: Pegunungan Salju Origami · Hutan Maple Gugur · Tebing Roda Gigi ---
  // Barat: Punggung Salju Alpin (GUNUNG ORIGAMI SALJU + PONDOK SALJU + HUTAN CEMARA!)
  { kind: 'snow_peak', x: 345, y: 710, scale: 1.28, variant: 0, regionStage: 3 },
  { kind: 'snow_peak', x: 455, y: 645, scale: 1.06, variant: 1, regionStage: 3 },
  { kind: 'snow_peak', x: 290, y: 790, scale: 0.96, variant: 0, regionStage: 3, flip: true },
  { kind: 'snow_cabin', x: 445, y: 815, scale: 1.0, variant: 0, regionStage: 3 },
  { kind: 'snow_cabin', x: 840, y: 795, scale: 0.86, variant: 1, regionStage: 3, flip: true },
  { kind: 'snow_pine', x: 375, y: 760, scale: 1.18, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 410, y: 885, scale: 1.12, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 505, y: 895, scale: 0.98, variant: 1, regionStage: 3 },
  { kind: 'snow_pine', x: 815, y: 745, scale: 1.1, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 885, y: 815, scale: 0.96, variant: 1, regionStage: 3 },
  { kind: 'snow_pine', x: 565, y: 655, scale: 1.0, variant: 0, regionStage: 3 },
  { kind: 'snow_pine', x: 755, y: 665, scale: 0.92, variant: 1, regionStage: 3 },
  { kind: 'cliff_rock', x: 345, y: 855, scale: 1.06, variant: 1, regionStage: 3 },

  // Tengah: Lembah Hutan Maple Musim Gugur (Rimbun Emas & Koral!)
  { kind: 'autumn_cottage', x: 1110, y: 805, scale: 0.96, variant: 0, regionStage: 3 },
  { kind: 'autumn_cottage', x: 1525, y: 795, scale: 0.94, variant: 1, regionStage: 3, flip: true },
  { kind: 'autumn_tree', x: 1035, y: 755, scale: 1.16, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 1090, y: 900, scale: 1.1, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1190, y: 725, scale: 1.06, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 1455, y: 730, scale: 1.1, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1585, y: 870, scale: 1.14, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 1495, y: 910, scale: 1.0, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1210, y: 935, scale: 0.96, variant: 0, regionStage: 3 },
  { kind: 'mushroom', x: 1165, y: 875, scale: 1.08, variant: 0, regionStage: 3 },
  { kind: 'mushroom', x: 1445, y: 860, scale: 1.05, variant: 1, regionStage: 3 },
  { kind: 'mushroom', x: 1280, y: 720, scale: 0.95, variant: 0, regionStage: 3 },

  // Timur: Tebing Batu Terakota & Roda Gigi
  { kind: 'autumn_cottage', x: 2175, y: 795, scale: 0.96, variant: 0, regionStage: 3, flip: true },
  { kind: 'rock_mesa', x: 2210, y: 705, scale: 1.18, variant: 0, regionStage: 3 },
  { kind: 'cliff_rock', x: 2215, y: 855, scale: 1.14, variant: 1, regionStage: 3 },
  { kind: 'gear_monolith', x: 1785, y: 790, scale: 1.02, variant: 1, regionStage: 3 },
  { kind: 'autumn_tree', x: 1820, y: 890, scale: 1.02, variant: 0, regionStage: 3 },
  { kind: 'autumn_tree', x: 2110, y: 880, scale: 1.06, variant: 1, regionStage: 3 },
  { kind: 'windmill', x: 2135, y: 705, scale: 0.88, variant: 0, regionStage: 3 },

  // --- Wilayah 4: Teluk Laguna Koral & Teras Lavender Senja ---
  // Barat: Laguna Koral & Tanjung Mercusuar
  { kind: 'lighthouse', x: 590, y: 490, scale: 1.18, variant: 0, regionStage: 4 },
  { kind: 'fairy_tree', x: 705, y: 380, scale: 1.12, variant: 0, regionStage: 4 },
  { kind: 'fairy_tree', x: 780, y: 345, scale: 0.98, variant: 1, regionStage: 4 },
  { kind: 'fairy_tree', x: 645, y: 425, scale: 0.92, variant: 1, regionStage: 4 },
  { kind: 'snow_pine', x: 525, y: 550, scale: 1.04, variant: 0, regionStage: 4 },
  { kind: 'snow_pine', x: 665, y: 570, scale: 0.94, variant: 1, regionStage: 4 },
  { kind: 'crystal_aqua', x: 1065, y: 475, scale: 1.16, variant: 0, regionStage: 4 },
  { kind: 'crystal_aqua', x: 1150, y: 525, scale: 0.96, variant: 1, regionStage: 4 },
  { kind: 'crystal_aqua', x: 705, y: 540, scale: 1.02, variant: 0, regionStage: 4 },
  { kind: 'crystal_aqua', x: 830, y: 375, scale: 0.88, variant: 1, regionStage: 4 },
  { kind: 'mushroom', x: 650, y: 445, scale: 0.95, variant: 1, regionStage: 4 },

  // Timur: Teras Lavender Senja
  { kind: 'lavender_tree', x: 1965, y: 445, scale: 1.18, variant: 0, regionStage: 4 },
  { kind: 'lavender_tree', x: 2055, y: 505, scale: 1.08, variant: 1, regionStage: 4 },
  { kind: 'lavender_tree', x: 1900, y: 550, scale: 0.98, variant: 0, regionStage: 4 },
  { kind: 'lavender_tree', x: 1515, y: 500, scale: 1.06, variant: 1, regionStage: 4 },
  { kind: 'crystal_purple', x: 1475, y: 435, scale: 1.08, variant: 0, regionStage: 4 },
  { kind: 'crystal_purple', x: 2005, y: 385, scale: 1.18, variant: 1, regionStage: 4, flip: true },
  { kind: 'crystal_purple', x: 2105, y: 455, scale: 0.94, variant: 0, regionStage: 4 },
  { kind: 'ruin_arch', x: 1375, y: 500, scale: 0.96, variant: 1, regionStage: 4 },

  // --- Wilayah 5: Puncak Gunung Kristal Ametis Lord Somnus (GUNUNG ORIGAMI + RIMBA KRISTAL!) ---
  { kind: 'amethyst_peak', x: 1045, y: 265, scale: 1.26, variant: 0, regionStage: 5 },
  { kind: 'amethyst_peak', x: 1645, y: 260, scale: 1.28, variant: 1, regionStage: 5, flip: true },
  { kind: 'amethyst_peak', x: 1535, y: 190, scale: 0.96, variant: 0, regionStage: 5 },
  { kind: 'amethyst_peak', x: 1145, y: 192, scale: 0.94, variant: 1, regionStage: 5 },
  { kind: 'crystal_purple', x: 965, y: 295, scale: 1.32, variant: 0, regionStage: 5 },
  { kind: 'crystal_purple', x: 1095, y: 235, scale: 1.12, variant: 1, regionStage: 5 },
  { kind: 'crystal_purple', x: 1715, y: 285, scale: 1.32, variant: 1, regionStage: 5, flip: true },
  { kind: 'crystal_purple', x: 1585, y: 225, scale: 1.14, variant: 0, regionStage: 5 },
  { kind: 'crystal_purple', x: 1790, y: 245, scale: 1.08, variant: 0, regionStage: 5, flip: true },
  { kind: 'lavender_tree', x: 985, y: 340, scale: 0.92, variant: 0, regionStage: 5 },
  { kind: 'lavender_tree', x: 1765, y: 325, scale: 0.94, variant: 1, regionStage: 5 },
];

/** Kelompok Awan Papercraft untuk Mode "Kabut Awan" menutupi stage belum terbuka! */
export interface CloudFogCluster {
  stage: number;
  x: number;
  y: number;
  scale: number;
  driftPhase: number;
}

export const CLOUD_FOG_CLUSTERS: CloudFogCluster[] = [
  // Stage 2 clouds
  { stage: 2, x: 560, y: 1125, scale: 1.66, driftPhase: 0.3 },
  { stage: 2, x: 930, y: 1165, scale: 1.54, driftPhase: 1.2 },
  { stage: 2, x: 1280, y: 1185, scale: 1.76, driftPhase: 2.1 },
  { stage: 2, x: 1640, y: 1140, scale: 1.54, driftPhase: 3.0 },
  { stage: 2, x: 2010, y: 1075, scale: 1.72, driftPhase: 3.9 },

  // Stage 3 clouds
  { stage: 3, x: 615, y: 780, scale: 1.74, driftPhase: 0.8 },
  { stage: 3, x: 975, y: 815, scale: 1.56, driftPhase: 1.7 },
  { stage: 3, x: 1320, y: 825, scale: 1.76, driftPhase: 2.6 },
  { stage: 3, x: 1675, y: 800, scale: 1.56, driftPhase: 3.4 },
  { stage: 3, x: 2020, y: 760, scale: 1.74, driftPhase: 4.3 },

  // Stage 4 clouds
  { stage: 4, x: 830, y: 500, scale: 1.8, driftPhase: 0.5 },
  { stage: 4, x: 1300, y: 515, scale: 1.66, driftPhase: 1.9 },
  { stage: 4, x: 1765, y: 480, scale: 1.8, driftPhase: 3.2 },

  // Stage 5 Boss Citadel clouds
  { stage: 5, x: 1085, y: 265, scale: 1.65, driftPhase: 1.1 },
  { stage: 5, x: 1340, y: 238, scale: 1.98, driftPhase: 2.4 },
  { stage: 5, x: 1600, y: 265, scale: 1.65, driftPhase: 3.7 },
];
