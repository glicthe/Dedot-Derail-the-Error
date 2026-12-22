/**
 * Shared Procedural Art Helpers, 7-Piece Morphing Tangram Solver, &
 * 5-Constellation Hologram Projector Engine — "Dedot: Derail the Error".
 *
 * Dipakai bersama oleh:
 *  - Map Chibi & Main Menu Boss Carriages (`MenuDioramaArt.ts`)
 *  - Full-Size 2.5D Combat Villains (`villains/VillainsW1W2.ts`, `VillainsW3W4.ts`, `BossAstroPom.ts`)
 *
 * Renderer vektor Canvas2D tanpa shadowBlur/ctx.filter agar stabil 60 FPS.
 */

export const OUTLINE = '#1b1429';
export const INK = '#2b163e';
export const GOLD = '#ffcf56';
export const CRIMSON = '#d9384a';
export const SKY = '#52b2ff';

export type VillainMode = 'idle' | 'attack' | 'hurt' | 'death';

export function subCircle(c: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  c.moveTo(cx + r, cy);
  c.arc(cx, cy, Math.max(0.5, r), 0, Math.PI * 2);
}

export function subEllipse(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot = 0,
): void {
  c.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx);
  c.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
}

export function fillCircle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lw = 1.8,
): void {
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  pts = 5,
  rot = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / pts;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawDizzyStars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  intensity = 1,
): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = time * 5.2 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * 44 * intensity;
    const sy = cy + Math.sin(a) * 14 * intensity;
    ctx.fillStyle = i % 2 === 0 ? GOLD : '#ffffff';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    drawStar(ctx, sx, sy, 8, 3.6, 5, a);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGlowingButtonEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  mode: VillainMode,
  glowCol = GOLD,
  time = 0,
): void {
  ctx.save();
  if (mode === 'hurt' || mode === 'death') {
    ctx.translate(
      x + (mode === 'hurt' ? Math.sin(time * 36) * 2.5 : 0),
      y + (mode === 'death' ? 4 : 0),
    );
    ctx.rotate(mode === 'death' ? 0.55 : time * 8);
    ctx.fillStyle = '#3b2e4d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const isAtk = mode === 'attack';
  const activeGlow = isAtk ? '#ff3b4f' : glowCol;
  const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (isAtk ? 2.4 : 1.75));
  halo.addColorStop(0, activeGlow);
  halo.addColorStop(1, 'rgba(255, 100, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * (isAtk ? 2.4 : 1.75), 0, Math.PI * 2);
  ctx.fill();

  const btnG = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  btnG.addColorStop(0, isAtk ? '#fff0a8' : '#fff4c2');
  btnG.addColorStop(0.55, activeGlow);
  btnG.addColorStop(1, '#4a2130');
  ctx.fillStyle = btnG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#241529';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y - r * 0.42);
  ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.moveTo(x + r * 0.42, y - r * 0.42);
  ctx.lineTo(x - r * 0.42, y + r * 0.42);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 1. REAL 7-PIECE MORPHING TANGRAM SOLVER (Wilayah 3 — Tangram Morf!)
//    Smoothly morphs between 4 recognizable storybook silhouettes every ~3.2s:
//    0: RUBAH (Fox) -> 1: BURUNG (Bird) -> 2: KUCING (Cat) -> 3: ROKET (Rocket)
// ============================================================================

export type TangramShapeKind = 'tri_lg' | 'tri_md' | 'tri_sm' | 'square' | 'para';

export interface TangramPieceSpec {
  kind: TangramShapeKind;
  fill: string;
  hi: string;
}

export const TANGRAM_PIECES: TangramPieceSpec[] = [
  { kind: 'tri_lg', fill: '#e85a50', hi: '#ff968a' }, // 0: Besar Merah Koral
  { kind: 'tri_lg', fill: '#f09c38', hi: '#ffd480' }, // 1: Besar Oranye Amber
  { kind: 'tri_md', fill: '#4ec4a8', hi: '#9ef2dc' }, // 2: Sedang Toska
  { kind: 'tri_sm', fill: '#5d8cf2', hi: '#a6c6ff' }, // 3: Kecil Biru Langit
  { kind: 'tri_sm', fill: '#a96cf2', hi: '#dcb8ff' }, // 4: Kecil Ungu Lavender
  { kind: 'square', fill: '#f7cf48', hi: '#fff2a6' }, // 5: Persegi Emas (Kepala!)
  { kind: 'para', fill: '#ec6ea8', hi: '#ffb5d8' },   // 6: Jajargenjang Merah Muda
];

interface TangramPose {
  x: number;
  y: number;
  rot: number; // radians
}

export interface TangramFormation {
  name: string;
  eyeOffset: [number, number]; // local offset relative to head (piece 5)
  pieces: [
    TangramPose,
    TangramPose,
    TangramPose,
    TangramPose,
    TangramPose,
    TangramPose,
    TangramPose,
  ];
}

// Unit scale = 1.0 corresponds to roughly [-1..1] normalized silhouette
export const TANGRAM_FORMATIONS: TangramFormation[] = [
  {
    // 0. RUBAH AMBER (Sitting Fox!)
    name: 'RUBAH',
    eyeOffset: [0, 0],
    pieces: [
      { x: -0.05, y: 0.42, rot: -Math.PI * 0.25 }, // badan besar
      { x: 0.25, y: 0.56, rot: Math.PI * 0.75 },   // paha belakang
      { x: -0.26, y: -0.06, rot: Math.PI * 0.5 },  // leher/dada
      { x: -0.44, y: -0.78, rot: -Math.PI * 0.75 },// telinga kiri
      { x: -0.04, y: -0.78, rot: -Math.PI * 0.25 },// telinga kanan
      { x: -0.24, y: -0.48, rot: Math.PI * 0.25 }, // kepala persegi
      { x: 0.76, y: 0.22, rot: -0.52 },            // ekor menjuntai
    ],
  },
  {
    // 1. BURUNG TERBANG (Soaring Crane / Origami Bird — wide swept wings!)
    name: 'BURUNG',
    eyeOffset: [0, 0],
    pieces: [
      { x: -0.62, y: -0.14, rot: -Math.PI * 0.72 }, // sayap kiri lebar
      { x: 0.62, y: -0.14, rot: Math.PI * 0.72 },   // sayap kanan lebar
      { x: 0.0, y: 0.24, rot: Math.PI },            // badan tengah
      { x: -0.34, y: -0.58, rot: -Math.PI * 0.75 }, // paruh lancip kiri
      { x: 0.24, y: 0.62, rot: Math.PI * 0.2 },     // ujung ekor kanan
      { x: -0.02, y: -0.46, rot: 0.08 },            // kepala persegi
      { x: -0.18, y: 0.62, rot: -0.25 },            // ekor kiri
    ],
  },
  {
    // 2. KUCING DUDUK (Playful Sitting Cat!)
    name: 'KUCING',
    eyeOffset: [0, 0],
    pieces: [
      { x: 0.02, y: 0.44, rot: Math.PI * 0.5 },      // tubuh duduk
      { x: -0.06, y: 0.02, rot: -Math.PI * 0.5 },    // punggung atas
      { x: -0.38, y: 0.58, rot: 0.25 },              // kaki depan
      { x: -0.24, y: -0.8, rot: -Math.PI * 0.65 },   // kuping kiri
      { x: 0.24, y: -0.8, rot: -Math.PI * 0.35 },    // kuping kanan
      { x: 0.0, y: -0.48, rot: Math.PI * 0.25 },     // wajah persegi
      { x: 0.68, y: 0.44, rot: -0.82 },              // ekor melengkung naik
    ],
  },
  {
    // 3. ROKET KRISTAL (Crisp Symmetrical Geometric Rocket!)
    name: 'ROKET',
    eyeOffset: [0, 0],
    pieces: [
      { x: -0.42, y: 0.34, rot: -Math.PI * 0.22 },   // sirip kiri simetris
      { x: 0.42, y: 0.34, rot: Math.PI * 0.22 },     // sirip kanan simetris
      { x: 0.0, y: -0.78, rot: 0 },                  // hidung kerucut lancip ke atas!
      { x: -0.22, y: 0.78, rot: Math.PI },           // api roket kiri
      { x: 0.22, y: 0.78, rot: Math.PI },            // api roket kanan
      { x: 0.0, y: -0.22, rot: 0 },                  // kokpit kepala persegi
      { x: 0.0, y: 0.34, rot: Math.PI * 0.5 },       // reaktor tengah vertikal
    ],
  },
];

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

function easeInOutBack(t: number): number {
  const c1 = 1.45;
  const c2 = c1 * 1.525;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
    : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
}

export function getTangramMorphState(time: number, fast = false): {
  poses: TangramPose[];
  morphProgress: number; // 0 when settled, >0 while actively morphing
  activeName: string;
} {
  const period = fast ? 1.9 : 3.2;
  const raw = time / period;
  const idx0 = Math.floor(raw) % TANGRAM_FORMATIONS.length;
  const idx1 = (idx0 + 1) % TANGRAM_FORMATIONS.length;
  const frac = raw - Math.floor(raw);
  // Hold silhouette cleanly for 68% of cycle, smoothly morph during last 32%
  const morphRaw = frac < 0.68 ? 0 : (frac - 0.68) / 0.32;
  const e = morphRaw > 0 ? easeInOutBack(Math.min(1, morphRaw)) : 0;

  const f0 = TANGRAM_FORMATIONS[idx0];
  const f1 = TANGRAM_FORMATIONS[idx1];
  const poses: TangramPose[] = [];
  for (let i = 0; i < 7; i++) {
    const a = f0.pieces[i];
    const b = f1.pieces[i];
    // Slight outward burst arc during morph so pieces visibly swirl into place!
    const burst = Math.sin(morphRaw * Math.PI) * 0.22;
    const bx = (a.x + b.x) * 0.5;
    const by = (a.y + b.y) * 0.5;
    poses.push({
      x: a.x + (b.x - a.x) * e + bx * burst,
      y: a.y + (b.y - a.y) * e + by * burst,
      rot: lerpAngle(a.rot, b.rot, e) + burst * (i % 2 === 0 ? 1.1 : -1.1),
    });
  }

  return {
    poses,
    morphProgress: Math.sin(morphRaw * Math.PI),
    activeName: morphRaw > 0.5 ? f1.name : f0.name,
  };
}

export function traceTangramPiecePath(
  c: CanvasRenderingContext2D,
  kind: TangramShapeKind,
  u: number,
): void {
  c.beginPath();
  switch (kind) {
    case 'tri_lg':
      c.moveTo(0, -0.55 * u);
      c.lineTo(0.62 * u, 0.42 * u);
      c.lineTo(-0.62 * u, 0.42 * u);
      break;
    case 'tri_md':
      c.moveTo(0, -0.44 * u);
      c.lineTo(0.46 * u, 0.32 * u);
      c.lineTo(-0.46 * u, 0.32 * u);
      break;
    case 'tri_sm':
      c.moveTo(0, -0.32 * u);
      c.lineTo(0.34 * u, 0.24 * u);
      c.lineTo(-0.34 * u, 0.24 * u);
      break;
    case 'square': {
      const s = 0.28 * u;
      c.moveTo(-s, -s);
      c.lineTo(s, -s);
      c.lineTo(s, s);
      c.lineTo(-s, s);
      break;
    }
    case 'para':
      c.moveTo(-0.42 * u, -0.17 * u);
      c.lineTo(0.18 * u, -0.17 * u);
      c.lineTo(0.42 * u, 0.17 * u);
      c.lineTo(-0.18 * u, 0.17 * u);
      break;
  }
  c.closePath();
}

// ============================================================================
// 2. LIVE SWITCHING 5-CONSTELLATION HOLOGRAM ENGINE (BOSS: KONDUKTOR ASTRO-POM!)
//    Cycles cleanly every ~3.8s through 5 iconic celestial constellations!
// ============================================================================

export interface ConstellationDef {
  id: string;
  name: string;
  subtitle: string;
  tint: string;
  glow: string;
  /** Normalized star coordinates in [-1..1] */
  stars: Array<{ x: number; y: number; mag: number }>;
  /** Index pairs into `stars` forming the luminous constellation lines */
  edges: Array<[number, number]>;
}

export const ASTRO_CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'aries',
    name: 'ARIES',
    subtitle: 'Domba Bintang',
    tint: '#7ef6ff',
    glow: 'rgba(110, 240, 255, 0.55)',
    stars: [
      { x: -0.78, y: 0.18, mag: 0.9 },
      { x: -0.32, y: -0.22, mag: 1.35 }, // Hamal
      { x: 0.22, y: -0.34, mag: 1.15 },  // Sheratan
      { x: 0.64, y: -0.16, mag: 0.95 },  // Mesarthim
      { x: 0.82, y: 0.24, mag: 0.85 },
      { x: 0.36, y: 0.14, mag: 0.78 },
      { x: -0.12, y: 0.36, mag: 0.85 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 5],
      [1, 6],
    ],
  },
  {
    id: 'leo',
    name: 'LEO',
    subtitle: 'Singa Kosmik',
    tint: '#ffe173',
    glow: 'rgba(255, 214, 96, 0.58)',
    stars: [
      { x: -0.58, y: -0.64, mag: 0.95 }, // Sickle hook
      { x: -0.76, y: -0.34, mag: 0.9 },
      { x: -0.52, y: -0.06, mag: 1.05 },
      { x: -0.24, y: -0.24, mag: 1.15 },
      { x: -0.36, y: 0.36, mag: 1.4 },   // Regulus
      { x: 0.24, y: 0.28, mag: 1.0 },
      { x: 0.36, y: -0.12, mag: 1.1 },   // Zosma
      { x: 0.84, y: 0.08, mag: 1.3 },    // Denebola
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 7],
      [7, 6],
      [6, 3],
      [6, 5],
    ],
  },
  {
    id: 'draco',
    name: 'DRACO',
    subtitle: 'Naga Rel Bintang',
    tint: '#c99bff',
    glow: 'rgba(195, 140, 255, 0.58)',
    stars: [
      { x: -0.78, y: -0.44, mag: 1.25 }, // Dragon head diamond
      { x: -0.54, y: -0.66, mag: 0.95 },
      { x: -0.34, y: -0.42, mag: 1.05 },
      { x: -0.58, y: -0.18, mag: 0.95 },
      { x: -0.16, y: 0.04, mag: 1.0 },   // Winding spine
      { x: 0.22, y: -0.22, mag: 1.1 },
      { x: 0.58, y: 0.04, mag: 1.05 },
      { x: 0.32, y: 0.42, mag: 0.95 },
      { x: 0.78, y: 0.52, mag: 1.15 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [2, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ],
  },
  {
    id: 'pegasus',
    name: 'PEGASUS',
    subtitle: 'Kuda Bersayap',
    tint: '#7ef7d4',
    glow: 'rgba(104, 248, 206, 0.55)',
    stars: [
      { x: -0.34, y: -0.34, mag: 1.25 }, // Great Square
      { x: 0.32, y: -0.36, mag: 1.2 },
      { x: 0.34, y: 0.28, mag: 1.25 },
      { x: -0.32, y: 0.26, mag: 1.15 },
      { x: -0.76, y: -0.58, mag: 1.0 },  // Front wing/legs
      { x: -0.82, y: -0.12, mag: 0.9 },
      { x: 0.78, y: -0.56, mag: 1.05 },  // Neck & head
      { x: 0.76, y: 0.46, mag: 0.9 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [0, 5],
      [1, 6],
      [2, 7],
    ],
  },
  {
    id: 'corona',
    name: 'CORONA',
    subtitle: 'Mahkota Global',
    tint: '#ff96c5',
    glow: 'rgba(255, 142, 198, 0.58)',
    stars: [
      { x: -0.82, y: -0.22, mag: 0.95 },
      { x: -0.56, y: 0.22, mag: 1.1 },
      { x: -0.22, y: 0.42, mag: 1.15 },
      { x: 0.0, y: -0.44, mag: 1.45 },   // Central Crown Jewel (Alphecca!)
      { x: 0.22, y: 0.42, mag: 1.15 },
      { x: 0.56, y: 0.22, mag: 1.1 },
      { x: 0.82, y: -0.22, mag: 0.95 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 4],
      [4, 5],
      [5, 6],
      [0, 3],
      [3, 6],
      [2, 3],
      [4, 3],
    ],
  },
];

export function getActiveConstellation(time: number, switchPeriod = 3.8): {
  current: ConstellationDef;
  next: ConstellationDef;
  blend: number; // 0 during hold, 0..1 during 0.55s crossfade
  alpha: number; // pulse factor for current
} {
  const raw = time / switchPeriod;
  const idx = Math.floor(raw) % ASTRO_CONSTELLATIONS.length;
  const nextIdx = (idx + 1) % ASTRO_CONSTELLATIONS.length;
  const frac = raw - Math.floor(raw);
  const fadeStart = 0.85;
  const blend = frac > fadeStart ? (frac - fadeStart) / (1 - fadeStart) : 0;
  return {
    current: ASTRO_CONSTELLATIONS[idx],
    next: ASTRO_CONSTELLATIONS[nextIdx],
    blend,
    alpha: 1 - blend,
  };
}

/**
 * Draw a holographic switching constellation projection (complete with celestial astrolabe ring,
 * glowing lines, twinkling 4-point stars, and optional name badge!).
 */
export function drawConstellationHologram(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number,
  showLabel: boolean,
  switchPeriod = 3.8,
  labelPos: 'top' | 'bottom' = 'top',
): ConstellationDef {
  const state = getActiveConstellation(time, switchPeriod);

  const renderOne = (def: ConstellationDef, alpha: number, scaleBoost: number) => {
    if (alpha <= 0.02) return;
    c.save();
    c.translate(cx, cy);
    c.globalAlpha *= alpha;

    // Deep holographic celestial projection lens disc (keeps stars crisp on any background!)
    const lensBg = c.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius * 1.12);
    lensBg.addColorStop(0, 'rgba(26, 16, 66, 0.72)');
    lensBg.addColorStop(0.55, 'rgba(32, 18, 76, 0.44)');
    lensBg.addColorStop(0.85, def.glow);
    lensBg.addColorStop(1, 'rgba(20, 10, 56, 0)');
    c.fillStyle = lensBg;
    c.beginPath();
    c.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
    c.fill();

    // Dashed astrolabe coordinate rings rotating smoothly
    c.save();
    c.rotate(time * 0.28);
    c.strokeStyle = def.tint;
    c.globalAlpha *= 0.68;
    c.lineWidth = Math.max(1.2, radius * 0.028);
    c.setLineDash([Math.max(4, radius * 0.12), Math.max(4, radius * 0.09)]);
    c.beginPath();
    c.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha *= 0.4;
    c.lineWidth = Math.max(0.9, radius * 0.016);
    c.beginPath();
    c.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    const r = radius * 0.78 * scaleBoost;
    // Luminous connecting lines (double stroke: wide soft glow + crisp bright core, ZERO shadowBlur!)
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = def.glow;
    c.lineWidth = Math.max(3.2, radius * 0.095);
    c.beginPath();
    for (const [i0, i1] of def.edges) {
      const s0 = def.stars[i0];
      const s1 = def.stars[i1];
      c.moveTo(s0.x * r, s0.y * r);
      c.lineTo(s1.x * r, s1.y * r);
    }
    c.stroke();

    c.strokeStyle = '#ffffff';
    c.lineWidth = Math.max(1.5, radius * 0.032);
    c.stroke();

    // Twinkling stars at each vertex
    def.stars.forEach((s, si) => {
      const sx = s.x * r;
      const sy = s.y * r;
      const twinkle = 0.85 + 0.25 * Math.sin(time * 5.2 + si * 1.7);
      const sr = Math.max(2.6, radius * 0.11 * s.mag * twinkle);

      const sg = c.createRadialGradient(sx, sy, 0.5, sx, sy, sr * 2.3);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.45, def.tint);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg;
      c.beginPath();
      c.arc(sx, sy, sr * 2.3, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#ffffff';
      drawStar(c, sx, sy, sr, sr * 0.34, 4, time * 0.4 + si);
      c.fill();
    });

    if (showLabel) {
      c.font = `700 ${Math.max(11, Math.round(radius * 0.2))}px "DynaPuff", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const labelY = labelPos === 'top' ? -radius * 1.18 : radius * 1.18;
      const txt = `✦ ${def.name} · ${def.subtitle} ✦`;
      const tw = c.measureText(txt).width;
      c.fillStyle = 'rgba(20, 11, 48, 0.9)';
      c.strokeStyle = def.tint;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-tw * 0.5 - 11, labelY - 11, tw + 22, 22, 999);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff9df';
      c.fillText(txt, 0, labelY + 0.5);
    }

    c.restore();
  };

  renderOne(state.current, state.alpha, 1 + state.blend * 0.14);
  if (state.blend > 0.02) {
    renderOne(state.next, state.blend, 0.86 + state.blend * 0.14);
  }
  return state.blend > 0.5 ? state.next : state.current;
}
