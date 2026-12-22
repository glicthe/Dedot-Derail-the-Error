/**
 * Luxury Terrain, Seamless Gradient Biomes, Extreme-Meandering Rivers & Living Ocean Artist
 * "Dedot: Derail the Error"
 *
 * 100% pure Canvas 2D — ZERO `shadowBlur`, ZERO `ctx.filter`, locked 60 FPS:
 *  - Seamless multi-stop radial biome washes (ZERO hard polygon borders or boxes between biomes!)
 *  - Sunlit 3D limestone/sandstone papercraft outer cliff extrusion ONLY on outer island shoreline
 *  - Dramatic extreme-meandering rivers with bend rapids, pebbles, reeds, waterfalls & plunge pools
 *  - Scenic Coral Lagoon (720, 485) & Alpine Glacier Pond (545, 855)
 *  - Rich living ocean: multi-ring bathymetry, coral reefs, dotted sea-voyage routes, 7 islets
 *    (with palms, sea crags, and mini beacon tower), pulsing surf foam, drifting wave crests,
 *    flowing river whitewater, ornate golden compass rose, friendly surfacing toy whale with
 *    water spout, 2 striped wooden sea buoys with amber beacons, and all 7 varied ocean vessels.
 */

import {
  BIOME_COLOR_WASHES,
  COASTAL_ISLETS,
  ISLAND_COASTLINE,
  OCEAN_VESSELS,
  WINDING_RIVERS,
  WORLD_H,
  WORLD_STATIONS,
  WORLD_W,
  distanceToNearestRiver,
  distanceToNearestTrack,
  type CoastalIslet,
  type OceanVessel,
  type SplinePose,
  type WindingRiver,
} from '../WorldMapData.ts';

export const MAP_INK = '#2b163e';

/**
 * Structurally compatible with both `CraftPatterns` (`MenuCraftTextures.ts`)
 * and any dedicated `StorybookTextureSet` (`ProceduralTextures.ts`).
 */
export interface StorybookTextureSet {
  paperGrain?: CanvasPattern | null;
  stoneSpeckle?: CanvasPattern | null;
  woodGrain?: CanvasPattern | null;
  meadowGrain?: CanvasPattern | null;
  sandGrain?: CanvasPattern | null;
  waterRipple?: CanvasPattern | null;
}

// ============================================================================
// DETERMINISTIC PRNG & COLOR / GEOMETRY HELPERS
// ============================================================================

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim();
  if (!clean.startsWith('#')) return clean;
  const raw = clean.slice(1);
  if (raw.length === 3) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (raw.length >= 6) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return clean;
}

interface Bounds2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function computePointsBounds(pts: Array<[number, number]>, pad = 0): Bounds2D {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

function computeSplineBounds(samples: SplinePose[], pad = 0): Bounds2D {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (s.x < minX) minX = s.x;
    if (s.x > maxX) maxX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.y > maxY) maxY = s.y;
  }
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

function overlapsViewport(
  b: Bounds2D,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): boolean {
  return !(b.maxX < minX || b.minX > maxX || b.maxY < minY || b.minY > maxY);
}

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function minDistanceToPolygonEdges(x: number, y: number, poly: Array<[number, number]>): number {
  let best = Infinity;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % n];
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / lenSq));
    const px = ax + abx * t;
    const py = ay + aby * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best) best = d;
  }
  return best;
}

function traceSplineSamples(
  c: CanvasRenderingContext2D,
  samples: SplinePose[],
  stride = 1,
  offsetX = 0,
  offsetY = 0,
): void {
  const n = samples.length;
  if (n < 2) return;
  c.beginPath();
  c.moveTo(samples[0].x + offsetX, samples[0].y + offsetY);
  for (let i = stride; i < n - 1; i += stride) {
    c.lineTo(samples[i].x + offsetX, samples[i].y + offsetY);
  }
  c.lineTo(samples[n - 1].x + offsetX, samples[n - 1].y + offsetY);
}

// ============================================================================
// PRECOMPUTED CULLING METADATA, OUTWARD SHORE NORMALS & OPEN-OCEAN WAVE FIELD
// ============================================================================

interface ShoreVertex {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

/**
 * Compute smooth unit outward normals for every vertex of a closed coastline polygon
 * so animated surf rings always expand strictly outward into the ocean (NEVER onto land!).
 */
function buildOutwardShoreVertices(pts: Array<[number, number]>): ShoreVertex[] {
  const n = pts.length;
  if (n < 3) return [];
  let signedArea2 = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    signedArea2 += x1 * y2 - x2 * y1;
  }
  // In Canvas Y-down coords, clockwise polygons have signedArea2 > 0, outward right-normal is (dy, -dx)
  const sign = signedArea2 >= 0 ? 1 : -1;

  const verts: ShoreVertex[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const dx1 = curr[0] - prev[0];
    const dy1 = curr[1] - prev[1];
    const l1 = Math.hypot(dx1, dy1) || 1;
    const n1x = (sign * dy1) / l1;
    const n1y = (-sign * dx1) / l1;

    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];
    const l2 = Math.hypot(dx2, dy2) || 1;
    const n2x = (sign * dy2) / l2;
    const n2y = (-sign * dx2) / l2;

    const ax = n1x + n2x;
    const ay = n1y + n2y;
    const al = Math.hypot(ax, ay) || 1;
    verts.push({ x: curr[0], y: curr[1], nx: ax / al, ny: ay / al });
  }
  return verts;
}

/** Trace a precomputed coastline polygon expanded strictly outward along cliff waterline normals. */
function traceOutwardSurfRing(
  c: CanvasRenderingContext2D,
  verts: ShoreVertex[],
  outwardDist: number,
  cliffDepth: number,
  smooth = 0.2,
): void {
  const n = verts.length;
  if (n < 3) return;
  const f = Math.max(0, Math.min(0.48, smooth));
  const vx = (v: ShoreVertex) => v.x + v.nx * outwardDist;
  const vy = (v: ShoreVertex) =>
    v.y + v.ny * outwardDist + (v.ny > 0 ? v.ny * cliffDepth : 0);

  const last = verts[n - 1];
  const first = verts[0];
  const lx = vx(last);
  const ly = vy(last);
  const fx = vx(first);
  const fy = vy(first);

  c.beginPath();
  c.moveTo(lx + (fx - lx) * (1 - f), ly + (fy - ly) * (1 - f));
  for (let i = 0; i < n; i++) {
    const p = verts[(i - 1 + n) % n];
    const cur = verts[i];
    const nxt = verts[(i + 1) % n];
    const px = vx(p);
    const py = vy(p);
    const cx = vx(cur);
    const cy = vy(cur);
    const nx = vx(nxt);
    const ny = vy(nxt);
    c.lineTo(px + (cx - px) * (1 - f), py + (cy - py) * (1 - f));
    c.quadraticCurveTo(cx, cy, cx + (nx - cx) * f, cy + (ny - cy) * f);
  }
  c.closePath();
}

const ISLAND_SHORE_VERTS = buildOutwardShoreVertices(ISLAND_COASTLINE);
const ISLAND_SURF_BOUNDS = computePointsBounds(ISLAND_COASTLINE, 95);

interface IsletMeta {
  islet: CoastalIslet;
  shoreVerts: ShoreVertex[];
  cx: number;
  cy: number;
  bounds: Bounds2D;
}

const ISLET_METAS: IsletMeta[] = COASTAL_ISLETS.map((islet) => {
  const cx = islet.points.reduce((acc, p) => acc + p[0], 0) / islet.points.length;
  const cy = islet.points.reduce((acc, p) => acc + p[1], 0) / islet.points.length;
  return {
    islet,
    shoreVerts: buildOutwardShoreVertices(islet.points),
    cx,
    cy,
    bounds: computePointsBounds(islet.points, islet.reefRadius + 30),
  };
});

interface RiverMeta {
  river: WindingRiver;
  bounds: Bounds2D;
  waterfallBounds: Bounds2D | null;
}

const RIVER_METAS: RiverMeta[] = WINDING_RIVERS.map((river) => {
  const bounds = computeSplineBounds(river.samples, river.bankWidth + 32);
  const wf = river.waterfall;
  const waterfallBounds = wf
    ? {
        minX: Math.min(wf.x, wf.poolX - wf.poolRx) - 36,
        maxX: Math.max(wf.x, wf.poolX + wf.poolRx) + 36,
        minY: Math.min(wf.y, wf.poolY - wf.poolRy) - 36,
        maxY: Math.max(wf.y, wf.poolY + wf.poolRy) + 36,
      }
    : null;
  return { river, bounds, waterfallBounds };
});

interface OceanWaveAnchor {
  x: number;
  y: number;
  len: number;
  phase: number;
  speed: number;
  amp: number;
  sparkle: boolean;
}

const WHALE_POS = { x: 288, y: 1625 };

interface SeaBuoySpec {
  x: number;
  y: number;
  phase: number;
  scale: number;
}

const SEA_BUOYS: SeaBuoySpec[] = [
  { x: 755, y: 1895, phase: 0.4, scale: 1.0 },
  { x: 2440, y: 745, phase: 2.6, scale: 0.96 },
];

const CORAL_LAGOON = { x: 720, y: 485, rx: 76, ry: 40, rot: -0.14 };
const GLACIER_POND = { x: 545, y: 855, rx: 46, ry: 22, rot: 0.16 };

const OCEAN_WAVE_CRESTS: OceanWaveAnchor[] = (() => {
  const rng = createRng(994127);
  const list: OceanWaveAnchor[] = [];
  for (let row = 0; row < 15; row++) {
    const baseY = 72 + row * 134;
    for (let col = 0; col < 14; col++) {
      const x = 68 + col * 190 + (row % 2) * 92 + (rng() - 0.5) * 44;
      const y = baseY + (rng() - 0.5) * 34;
      if (x < 35 || x > WORLD_W - 35 || y < 35 || y > WORLD_H - 35) continue;
      if (pointInPolygon(x, y, ISLAND_COASTLINE)) continue;
      if (minDistanceToPolygonEdges(x, y, ISLAND_COASTLINE) < 58) continue;
      if (Math.hypot(x - WHALE_POS.x, y - WHALE_POS.y) < 88) continue;

      let nearIslet = false;
      for (const m of ISLET_METAS) {
        if (Math.hypot(x - m.cx, y - m.cy) < m.islet.reefRadius + 28) {
          nearIslet = true;
          break;
        }
      }
      if (nearIslet) continue;

      list.push({
        x,
        y,
        len: 30 + rng() * 28,
        phase: rng() * Math.PI * 2,
        speed: 0.72 + rng() * 0.45,
        amp: 9 + rng() * 8,
        sparkle: rng() > 0.55,
      });
    }
  }
  return list;
})();

// ============================================================================
// REQUIRED SHARED PRIMITIVES: traceJaggedCoast & drawGroundedShadow
// ============================================================================

/**
 * Trace an organic jagged coastline/island polygon with crisp corner fillets,
 * preserving natural capes, coves, and headlands without rounding into ovals.
 */
export function traceJaggedCoast(
  c: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  smooth = 0.2,
): void {
  const n = pts.length;
  if (n < 3) return;
  const f = Math.max(0, Math.min(0.48, smooth));
  const lerpX = (a: [number, number], b: [number, number], t: number) => a[0] + (b[0] - a[0]) * t;
  const lerpY = (a: [number, number], b: [number, number], t: number) => a[1] + (b[1] - a[1]) * t;

  const last = pts[n - 1];
  const first = pts[0];
  c.beginPath();
  c.moveTo(lerpX(last, first, 1 - f), lerpY(last, first, 1 - f));
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const inX = lerpX(prev, curr, 1 - f);
    const inY = lerpY(prev, curr, 1 - f);
    const outX = lerpX(curr, next, f);
    const outY = lerpY(curr, next, f);
    c.lineTo(inX, inY);
    c.quadraticCurveTo(curr[0], curr[1], outX, outY);
  }
  c.closePath();
}

/**
 * Sunlit directional papercraft contact & cast shadow pointing lower-right
 * (consistent upper-left golden storybook sunlight, ZERO `shadowBlur`).
 */
export function drawGroundedShadow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  // Soft outer penumbra
  c.fillStyle = 'rgba(26, 12, 48, 0.12)';
  c.beginPath();
  c.ellipse(x + rx * 0.58, y + ry * 0.48, rx * 1.24, ry * 1.06, 0.24, 0, Math.PI * 2);
  c.fill();
  // Crisp grounded contact core
  c.fillStyle = 'rgba(26, 12, 48, 0.28)';
  c.beginPath();
  c.ellipse(x + rx * 0.36, y + ry * 0.28, rx * 1.04, ry * 0.86, 0.22, 0, Math.PI * 2);
  c.fill();
}

// ============================================================================
// STATIC COASTAL ISLET DECORATIONS (PALMS, CRAGS, MINI BEACON TOWER)
// ============================================================================

function drawMiniIsletPalm(c: CanvasRenderingContext2D, x: number, y: number, flip: boolean): void {
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);

  drawGroundedShadow(c, 0, 2, 16, 6);

  // Curved ringed palm trunk
  c.strokeStyle = MAP_INK;
  c.lineWidth = 7.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 2);
  c.quadraticCurveTo(-8, -16, -3, -34);
  c.stroke();

  c.strokeStyle = '#b97b42';
  c.lineWidth = 4.4;
  c.beginPath();
  c.moveTo(0, 2);
  c.quadraticCurveTo(-8, -16, -3, -34);
  c.stroke();

  // Warm sunlit trunk rings
  c.strokeStyle = '#e5b272';
  c.lineWidth = 1.6;
  for (const [rx, ry] of [
    [-2, -6],
    [-4.5, -14],
    [-5, -22],
    [-4, -29],
  ]) {
    c.beginPath();
    c.moveTo(rx - 2, ry);
    c.lineTo(rx + 2, ry - 0.8);
    c.stroke();
  }

  // 5 lush arching palm fronds
  const fronds: Array<[number, number, number, number, string]> = [
    [-3, -34, -26, -30, '#4bb854'],
    [-3, -34, -18, -48, '#6bd463'],
    [-3, -34, 4, -50, '#7ae06c'],
    [-3, -34, 21, -39, '#57c45a'],
    [-3, -34, 15, -23, '#3ba14a'],
  ];
  for (const [sx, sy, ex, ey, col] of fronds) {
    const mx = (sx + ex) * 0.5;
    const my = Math.min(sy, ey) - 8;
    c.fillStyle = col;
    c.strokeStyle = MAP_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(mx, my - 4, ex, ey);
    c.quadraticCurveTo(mx, my + 5, sx, sy);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Cluster of coconuts under crown
  c.fillStyle = '#734222';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.4;
  for (const [cx, cy] of [
    [-5, -31],
    [-1, -30],
    [-3, -28],
  ]) {
    c.beginPath();
    c.arc(cx, cy, 2.7, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.restore();
}

function drawMiniIsletRock(c: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  c.save();
  c.translate(x, y);
  drawGroundedShadow(c, 0, 2, 18, 6.5);

  const flip = seed % 2 === 0 ? 1 : -1;
  c.scale(flip, 1);

  // Back secondary boulder
  c.fillStyle = '#8b969c';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-18, 2);
  c.lineTo(-14, -13);
  c.lineTo(-4, -18);
  c.lineTo(6, -8);
  c.lineTo(10, 2);
  c.closePath();
  c.fill();
  c.stroke();

  // Main faceted crag (sunlit left + shaded right)
  c.fillStyle = '#cfd8dc';
  c.beginPath();
  c.moveTo(-12, 4);
  c.lineTo(-7, -18);
  c.lineTo(4, -24);
  c.lineTo(15, -12);
  c.lineTo(19, 4);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = 'rgba(43, 22, 62, 0.20)';
  c.beginPath();
  c.moveTo(4, -24);
  c.lineTo(15, -12);
  c.lineTo(19, 4);
  c.lineTo(5, 4);
  c.closePath();
  c.fill();

  // Sunlit highlight ridge
  c.strokeStyle = 'rgba(255, 253, 240, 0.72)';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-5.5, -16);
  c.lineTo(3, -22);
  c.stroke();

  // Sea-moss tuft
  c.fillStyle = '#5ab868';
  c.beginPath();
  c.ellipse(-6, 1, 5, 2.5, -0.1, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

function drawMiniIsletBeaconTower(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.save();
  c.translate(x, y);
  drawGroundedShadow(c, 0, 3, 19, 7);

  // Stone foundation plinth
  c.fillStyle = '#a49b94';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(-13, -7, 26, 10, 3);
  c.fill();
  c.stroke();

  // Tapered white-and-crimson striped tower shaft
  const shaftG = c.createLinearGradient(-10, -40, 10, -40);
  shaftG.addColorStop(0, '#fffdf5');
  shaftG.addColorStop(0.65, '#f0e7d8');
  shaftG.addColorStop(1, '#c8beb2');
  c.fillStyle = shaftG;
  c.beginPath();
  c.moveTo(-10, -6);
  c.lineTo(-6.5, -38);
  c.lineTo(6.5, -38);
  c.lineTo(10, -6);
  c.closePath();
  c.fill();

  // Crimson nautical bands inside shaft clip
  c.save();
  c.clip();
  c.fillStyle = '#dc3d4e';
  c.fillRect(-12, -31, 24, 7.5);
  c.fillRect(-12, -16, 24, 7);
  c.restore();

  c.beginPath();
  c.moveTo(-10, -6);
  c.lineTo(-6.5, -38);
  c.lineTo(6.5, -38);
  c.lineTo(10, -6);
  c.closePath();
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.2;
  c.stroke();

  // Gallery balcony rim
  c.fillStyle = '#4c345e';
  c.beginPath();
  c.roundRect(-9.5, -42, 19, 4.5, 2);
  c.fill();
  c.stroke();

  // Warm glowing beacon lantern house
  const glow = c.createRadialGradient(0, -46, 2, 0, -46, 22);
  glow.addColorStop(0, 'rgba(255, 246, 178, 0.85)');
  glow.addColorStop(0.45, 'rgba(255, 206, 86, 0.35)');
  glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, -46, 22, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#fff199';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.9;
  c.beginPath();
  c.roundRect(-5.5, -51, 11, 9, 2);
  c.fill();
  c.stroke();

  // Conical crimson cupola roof & brass finial
  c.fillStyle = '#d63246';
  c.beginPath();
  c.moveTo(-8, -51);
  c.lineTo(0, -61);
  c.lineTo(8, -51);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(0, -62, 2.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.restore();
}

// ============================================================================
// STATIC OCEAN, BATHYMETRY, CORAL REEFS, VOYAGE ROUTES & COASTAL ISLETS
// ============================================================================

function paintStaticOceanLayer(c: CanvasRenderingContext2D, rng: () => number): void {
  // NOTE: Leave the baked tile canvas 100% TRANSPARENT over open ocean!
  // Infinite ocean color, atlas grid, rhumb rays & outer wave crests render seamlessly
  // across the entire viewport (minX..maxX, minY..maxY) so there is ZERO rectangular
  // tile-edge seam at any zoom level (38%, ultrawide, or deep pan)!

  // 1. Multi-Ring Coastal Bathymetry Shelves around Main Island (fades cleanly to transparent!)
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.translate(4, 20);
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.strokeStyle = 'rgba(72, 208, 236, 0.24)';
  c.lineWidth = 124;
  c.stroke();
  c.strokeStyle = 'rgba(116, 236, 246, 0.36)';
  c.lineWidth = 76;
  c.stroke();
  c.strokeStyle = 'rgba(176, 250, 252, 0.56)';
  c.lineWidth = 38;
  c.stroke();
  c.strokeStyle = 'rgba(240, 255, 255, 0.54)';
  c.lineWidth = 12;
  c.stroke();
  c.restore();

  // Subtle turquoise river-mouth delta fans spilling gently into the sea
  const riverMouths: Array<[number, number, number, number, number]> = [
    [2168, 1384, 56, 32, 0.08],
    [2146, 602, 54, 30, 0.14],
    [354, 586, 48, 26, -0.1],
  ];
  for (const [mx, my, rx, ry, rot] of riverMouths) {
    c.save();
    c.translate(mx, my);
    c.rotate(rot);
    c.scale(rx, ry);
    const dg = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    dg.addColorStop(0, 'rgba(136, 246, 244, 0.52)');
    dg.addColorStop(0.65, 'rgba(102, 228, 242, 0.24)');
    dg.addColorStop(1, 'rgba(102, 228, 242, 0)');
    c.fillStyle = dg;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // 4. Subtle Submerged Coral Reef Patches in Shallow Coves
  const reefClusters: Array<{ x: number; y: number; r: number; hue: 'coral' | 'sand' | 'teal' }> = [
    { x: 642, y: 1848, r: 34, hue: 'coral' },
    { x: 965, y: 1882, r: 28, hue: 'sand' },
    { x: 1580, y: 1835, r: 32, hue: 'coral' },
    { x: 1852, y: 1790, r: 28, hue: 'sand' },
    { x: 2212, y: 1472, r: 30, hue: 'coral' },
    { x: 2264, y: 1245, r: 26, hue: 'teal' },
    { x: 2204, y: 525, r: 30, hue: 'coral' },
    { x: 438, y: 382, r: 34, hue: 'coral' },
    { x: 645, y: 268, r: 28, hue: 'teal' },
    { x: 265, y: 1320, r: 26, hue: 'sand' },
    { x: 356, y: 1545, r: 28, hue: 'coral' },
  ];
  for (const rf of reefClusters) {
    c.save();
    c.translate(rf.x, rf.y);
    const rg = c.createRadialGradient(0, 0, 2, 0, 0, rf.r);
    if (rf.hue === 'coral') {
      rg.addColorStop(0, 'rgba(246, 152, 148, 0.42)');
      rg.addColorStop(0.55, 'rgba(248, 192, 134, 0.25)');
      rg.addColorStop(1, 'rgba(130, 236, 245, 0)');
    } else if (rf.hue === 'sand') {
      rg.addColorStop(0, 'rgba(248, 228, 162, 0.44)');
      rg.addColorStop(0.6, 'rgba(176, 246, 242, 0.24)');
      rg.addColorStop(1, 'rgba(130, 236, 245, 0)');
    } else {
      rg.addColorStop(0, 'rgba(116, 242, 214, 0.44)');
      rg.addColorStop(0.6, 'rgba(84, 216, 224, 0.22)');
      rg.addColorStop(1, 'rgba(84, 216, 224, 0)');
    }
    c.fillStyle = rg;
    c.beginPath();
    c.ellipse(0, 0, rf.r, rf.r * 0.66, (rng() - 0.5) * 0.8, 0, Math.PI * 2);
    c.fill();

    // Tiny submerged coral polyps / bright turquoise shoal dots
    for (let k = 0; k < 5; k++) {
      const a = rng() * Math.PI * 2;
      const dist = rng() * rf.r * 0.55;
      c.fillStyle =
        k % 2 === 0 ? 'rgba(255, 168, 158, 0.36)' : 'rgba(255, 246, 206, 0.38)';
      c.beginPath();
      c.arc(Math.cos(a) * dist, Math.sin(a) * dist * 0.65, 2.2 + rng() * 2.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // 5. Delicate Cream Dotted Cartographic Sea-Voyage Routes
  const voyageRoutes: Array<Array<[number, number]>> = [
    // South Royal Harbor -> SW Sea Buoy -> Western Sea past Whale -> NW Lighthouse Cove
    [
      [1298, 1926],
      [1045, 1954],
      [755, 1895],
      [415, 1848],
      [215, 1672],
      [148, 1345],
      [118, 995],
      [142, 650],
      [268, 392],
      [518, 225],
      [810, 118],
    ],
    // South Royal Harbor -> SE Coast -> Compass Rose Approach -> Eastern Strait -> NE Beacon Islet
    [
      [1318, 1924],
      [1650, 1912],
      [1965, 1898],
      [2210, 1795],
      [2390, 1575],
      [2468, 1260],
      [2478, 920],
      [2440, 745],
      [2398, 520],
      [2245, 295],
      [1960, 132],
    ],
  ];

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const route of voyageRoutes) {
    c.strokeStyle = 'rgba(255, 248, 224, 0.42)';
    c.lineWidth = 2.2;
    c.setLineDash([7, 11]);
    c.beginPath();
    c.moveTo(route[0][0], route[0][1]);
    for (let i = 1; i < route.length - 1; i++) {
      const xc = (route[i][0] + route[i + 1][0]) * 0.5;
      const yc = (route[i][1] + route[i + 1][1]) * 0.5;
      c.quadraticCurveTo(route[i][0], route[i][1], xc, yc);
    }
    const last = route[route.length - 1];
    c.lineTo(last[0], last[1]);
    c.stroke();
    c.setLineDash([]);

    // Small vintage cartographic star-dots at intermediate waypoints
    for (let i = 2; i < route.length - 1; i += 3) {
      const [wx, wy] = route[i];
      c.fillStyle = 'rgba(255, 248, 224, 0.58)';
      c.beginPath();
      c.arc(wx, wy, 3.1, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255, 248, 224, 0.34)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(wx, wy, 6.2, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();

  // 6. All 7 Grounded Coastal Islets (Bathymetry Ring + 3D Cliff + Palm/Rock/Mini Beacon!)
  ISLET_METAS.forEach((meta, idx) => {
    const isl = meta.islet;

    // Soft radial shallow bathymetry halo
    const reefG = c.createRadialGradient(
      meta.cx,
      meta.cy + 8,
      10,
      meta.cx,
      meta.cy + 8,
      isl.reefRadius + 18,
    );
    reefG.addColorStop(0, 'rgba(176, 250, 252, 0.62)');
    reefG.addColorStop(0.55, 'rgba(116, 236, 246, 0.36)');
    reefG.addColorStop(1, 'rgba(116, 236, 246, 0)');
    c.fillStyle = reefG;
    c.beginPath();
    c.arc(meta.cx, meta.cy + 8, isl.reefRadius + 18, 0, Math.PI * 2);
    c.fill();

    // Inner shallow turquoise shoal ring conforming to islet shape
    c.save();
    c.translate(2, 10);
    traceJaggedCoast(c, isl.points, 0.22);
    c.strokeStyle = 'rgba(176, 250, 252, 0.58)';
    c.lineWidth = 22;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();

    // Ocean drop shadow
    c.save();
    c.translate(12, 22);
    traceJaggedCoast(c, isl.points, 0.22);
    c.fillStyle = 'rgba(12, 50, 92, 0.28)';
    c.fill();
    c.restore();

    // Extruded 3D limestone/sandstone cliff base (+14px)
    c.save();
    c.translate(0, 14);
    traceJaggedCoast(c, isl.points, 0.22);
    c.fillStyle = isl.sideColor;
    c.fill();
    c.strokeStyle = MAP_INK;
    c.lineWidth = 3.2;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();

    // Islet top surface with subtle sunlit gradient
    c.save();
    traceJaggedCoast(c, isl.points, 0.22);
    const topG = c.createLinearGradient(
      meta.cx - 32,
      meta.cy - 28,
      meta.cx + 34,
      meta.cy + 30,
    );
    topG.addColorStop(0, '#fff7dc');
    topG.addColorStop(0.32, isl.topColor);
    topG.addColorStop(1, isl.topColor);
    c.fillStyle = topG;
    c.fill();
    c.strokeStyle = MAP_INK;
    c.lineWidth = 2.8;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();

    // Bespoke islet landmark props
    if (isl.hasBeacon) {
      drawMiniIsletRock(c, meta.cx - 16, meta.cy + 10, idx);
      drawMiniIsletBeaconTower(c, meta.cx + 6, meta.cy + 2);
    } else if (isl.hasPalm) {
      drawMiniIsletPalm(c, meta.cx - 4, meta.cy + 4, idx % 2 === 1);
      // Tiny golden seashell speck on sandbar
      c.fillStyle = '#ff9c78';
      c.beginPath();
      c.arc(meta.cx + 16, meta.cy + 8, 2.8, 0, Math.PI * 2);
      c.fill();
    } else if (isl.hasRock) {
      drawMiniIsletRock(c, meta.cx, meta.cy + 4, idx);
    }
  });
}

// ============================================================================
// OUTER ISLAND 3D LIMESTONE/SANDSTONE PAPERCRAFT CLIFF EXTRUSION (~34px)
// ============================================================================

function paintOuterIslandCliffExtrusion(c: CanvasRenderingContext2D): void {
  // 1. Deep turquoise-navy ocean drop shadow (soft wide penumbra + crisp core)
  c.save();
  c.translate(36, 56);
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.fillStyle = 'rgba(10, 48, 88, 0.16)';
  c.fill();
  c.restore();

  c.save();
  c.translate(24, 42);
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.fillStyle = 'rgba(10, 44, 82, 0.34)';
  c.fill();
  c.restore();

  // 2. Stratified 34px 3D Sunlit Limestone/Sandstone Papercraft Cliff Wall (OUTER SHORELINE ONLY!)
  const cliffDepth = 34;
  for (let step = cliffDepth; step >= 4; step -= 5) {
    const t = step / cliffDepth; // 1 = bottom waterline, 0 = upper rim
    c.save();
    c.translate(0, step);
    traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);

    const cliffG = c.createLinearGradient(0, 120, 0, WORLD_H - 120);
    // North amethyst rock -> lagoon teal stone -> alpine slate -> ochre sandstone -> warm southern limestone!
    cliffG.addColorStop(0.0, t > 0.55 ? '#3b2166' : '#5f3b96');
    cliffG.addColorStop(0.24, t > 0.55 ? '#2c717a' : '#4fa1a6');
    cliffG.addColorStop(0.46, t > 0.55 ? '#6d7f94' : '#9eb0c2');
    cliffG.addColorStop(0.68, t > 0.55 ? '#9c683c' : '#d29b62');
    cliffG.addColorStop(0.86, t > 0.55 ? '#8f7b48' : '#c7b072');
    cliffG.addColorStop(1.0, t > 0.55 ? '#b3894e' : '#e4c482');

    c.fillStyle = cliffG;
    c.fill();

    if (step === cliffDepth) {
      // Crisp ink outline at cliff-meets-sea waterline
      c.strokeStyle = MAP_INK;
      c.lineWidth = 4.8;
      c.lineJoin = 'round';
      c.stroke();
    } else if (step === 19) {
      // Subtle sunlit sandstone sedimentary strata ledge highlight mid-cliff
      c.strokeStyle = 'rgba(255, 246, 214, 0.22)';
      c.lineWidth = 2.2;
      c.stroke();
    }
    c.restore();
  }

  // 3. Hand-inked vertical limestone cliff striations along visible front/side cliff walls
  c.save();
  c.strokeStyle = 'rgba(43, 22, 62, 0.24)';
  c.lineWidth = 2.1;
  c.lineCap = 'round';
  const n = ISLAND_COASTLINE.length;
  for (let i = 0; i < n; i++) {
    const [vx, vy] = ISLAND_COASTLINE[i];
    const [nx, ny] = ISLAND_COASTLINE[(i + 1) % n];
    // Only draw striations on south/east/west-facing coastline faces where the cliff wall is exposed
    if (vy > 360) {
      c.beginPath();
      c.moveTo(vx, vy + 4);
      c.lineTo(vx, vy + cliffDepth - 4);
      c.stroke();

      // Midpoint fracture tick for tactile rocky limestone charm
      const mx = (vx + nx) * 0.5;
      const my = (vy + ny) * 0.5;
      if (my > 520 && Math.hypot(nx - vx, ny - vy) > 75) {
        c.beginPath();
        c.moveTo(mx, my + 8);
        c.lineTo(mx, my + cliffDepth - 7);
        c.stroke();
      }
    }
  }
  c.restore();
}

// ============================================================================
// SEAMLESS SOFT GRADIENT BIOMES & PAINTERLY BLENDING TOUCHES
// ============================================================================

function paintSeamlessBiomesAndDetails(
  c: CanvasRenderingContext2D,
  textures: StorybookTextureSet,
  rng: () => number,
): void {
  // 1. Warm Sunlit Base Continental Gradient (silky foundation beneath all radial washes)
  const baseG = c.createLinearGradient(0, 120, 0, 1880);
  baseG.addColorStop(0.0, '#734ab8');
  baseG.addColorStop(0.18, '#88b8d6');
  baseG.addColorStop(0.38, '#d9d2a8');
  baseG.addColorStop(0.6, '#b8d67e');
  baseG.addColorStop(0.8, '#89d464');
  baseG.addColorStop(1.0, '#f5dc97');
  c.fillStyle = baseG;
  c.fillRect(0, 0, WORLD_W, WORLD_H);

  // 2. Render EVERY Biome Wash in BIOME_COLOR_WASHES using Smooth Elliptically-Scaled
  //    Multi-Stop Radial Gradients (ZERO hard polygon edges, ZERO stroke borders!)
  for (const wash of BIOME_COLOR_WASHES) {
    c.save();
    c.translate(wash.cx, wash.cy);
    if (wash.rotation !== 0) c.rotate(wash.rotation);
    c.scale(wash.rx, wash.ry);

    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0.0, wash.coreColor);
    g.addColorStop(0.38, wash.coreColor);
    g.addColorStop(0.64, wash.midColor);
    g.addColorStop(0.83, hexToRgba(wash.midColor, 0.44));
    g.addColorStop(0.94, hexToRgba(wash.midColor, 0.14));
    g.addColorStop(1.0, wash.edgeColor);

    c.globalAlpha = wash.opacity;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // 3. Soft Top-Left Morning Sunlight Wash across the Whole Continent
  c.save();
  const sunWash = c.createRadialGradient(540, 380, 120, 1180, 960, 1650);
  sunWash.addColorStop(0, 'rgba(255, 252, 224, 0.14)');
  sunWash.addColorStop(0.55, 'rgba(255, 248, 214, 0.04)');
  sunWash.addColorStop(1, 'rgba(43, 22, 62, 0.07)');
  c.fillStyle = sunWash;
  c.fillRect(0, 0, WORLD_W, WORLD_H);
  c.restore();

  // 4. Rolling Warm Sunlit Hill-Contour Ripples at Very Low Opacity (~0.11)
  const hillContours: Array<{ x: number; y: number; rx: number; ry: number; rot: number; tint: string }> = [
    // W1 Meadow rolling sunlit hills
    { x: 640, y: 1525, rx: 145, ry: 58, rot: -0.14, tint: 'rgba(255, 252, 212, 0.13)' },
    { x: 1090, y: 1560, rx: 165, ry: 64, rot: 0.06, tint: 'rgba(255, 252, 212, 0.12)' },
    { x: 1520, y: 1550, rx: 150, ry: 56, rot: -0.08, tint: 'rgba(255, 252, 212, 0.12)' },
    { x: 1920, y: 1545, rx: 135, ry: 54, rot: 0.16, tint: 'rgba(255, 252, 212, 0.12)' },
    // W2 Windmill hills, Savanna swells & Red Canyon dunes
    { x: 470, y: 1120, rx: 155, ry: 66, rot: -0.18, tint: 'rgba(255, 252, 224, 0.13)' },
    { x: 1190, y: 1150, rx: 185, ry: 68, rot: 0.04, tint: 'rgba(255, 248, 206, 0.14)' },
    { x: 1510, y: 1110, rx: 150, ry: 58, rot: -0.08, tint: 'rgba(255, 248, 206, 0.12)' },
    { x: 2085, y: 1095, rx: 165, ry: 68, rot: 0.14, tint: 'rgba(255, 224, 174, 0.14)' },
    // W3 Maple Valley & Amber Cliff gentle folds
    { x: 1210, y: 830, rx: 160, ry: 60, rot: -0.06, tint: 'rgba(255, 236, 178, 0.13)' },
    { x: 1515, y: 820, rx: 140, ry: 56, rot: 0.1, tint: 'rgba(255, 232, 168, 0.12)' },
    { x: 2040, y: 785, rx: 135, ry: 56, rot: 0.14, tint: 'rgba(255, 236, 198, 0.12)' },
    // W4 Coral & Lavender terraces
    { x: 960, y: 465, rx: 155, ry: 58, rot: -0.1, tint: 'rgba(232, 255, 250, 0.13)' },
    { x: 1790, y: 470, rx: 165, ry: 62, rot: 0.12, tint: 'rgba(245, 230, 255, 0.13)' },
    // W5 Amethyst summit glow plateau
    { x: 1335, y: 245, rx: 220, ry: 74, rot: 0, tint: 'rgba(222, 186, 255, 0.14)' },
  ];

  c.save();
  for (const h of hillContours) {
    c.save();
    c.translate(h.x, h.y);
    c.rotate(h.rot);
    // Soft upper sunlit hill crest arc
    c.strokeStyle = h.tint;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(0, 0, h.rx, h.ry, 0, Math.PI * 1.12, Math.PI * 1.88);
    c.stroke();

    // Whisper-soft leeward slope contour below
    c.strokeStyle = 'rgba(43, 22, 62, 0.055)';
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(0, 10, h.rx * 0.94, h.ry * 0.92, 0, Math.PI * 0.12, Math.PI * 0.88);
    c.stroke();
    c.restore();
  }
  c.restore();

  // 5. Tiny Feathered Snowdrifts at W3 West (smoothly melting into adjacent biomes!)
  const snowdrifts: Array<[number, number, number, number, number]> = [
    [340, 745, 118, 52, -0.16],
    [495, 700, 128, 54, -0.08],
    [660, 760, 112, 48, 0.1],
    [435, 865, 106, 44, -0.12],
    [770, 825, 96, 42, 0.15],
    [590, 910, 92, 38, -0.06],
  ];
  for (const [sx, sy, rx, ry, rot] of snowdrifts) {
    c.save();
    c.translate(sx, sy);
    c.rotate(rot);
    c.scale(rx, ry);
    const sg = c.createRadialGradient(-0.15, -0.2, 0.05, 0, 0, 1);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
    sg.addColorStop(0.55, 'rgba(232, 245, 255, 0.24)');
    sg.addColorStop(1, 'rgba(232, 245, 255, 0)');
    c.fillStyle = sg;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Subtle icy-blue snowdrift wind-curl
    c.save();
    c.translate(sx, sy);
    c.rotate(rot);
    c.strokeStyle = 'rgba(156, 198, 236, 0.28)';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-rx * 0.45, ry * 0.22);
    c.quadraticCurveTo(0, ry * 0.42, rx * 0.45, ry * 0.16);
    c.stroke();
    c.restore();
  }

  // 6. Soft Red-Canyon Wind-Carved Sandstone Ripples (W2 East)
  c.save();
  c.strokeStyle = 'rgba(164, 76, 36, 0.14)';
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const rx = 1800 + rng() * 520;
    const ry = 955 + rng() * 265;
    if (distanceToNearestTrack(rx, ry) < 28) continue;
    const len = 26 + rng() * 34;
    c.beginPath();
    c.moveTo(rx, ry);
    c.quadraticCurveTo(rx + len * 0.5, ry - 5, rx + len, ry + 2);
    c.stroke();
  }
  c.restore();

  // 7. Soft Sand-to-Meadow Transition Speckles, Grass Blade Clusters, Wildflowers,
  //    Fallen Autumn Leaves in Maple Valley & Amethyst Starlight Dust!
  const isClearOfStations = (x: number, y: number): boolean => {
    for (const st of Object.values(WORLD_STATIONS)) {
      if (Math.hypot(x - st.x, y - st.y) < 72) return false;
    }
    return true;
  };

  // 7A. Sand-to-meadow warm transition speckles (Southern Beach -> Stage 1 Meadow)
  c.save();
  for (let i = 0; i < 165; i++) {
    const px = 540 + rng() * 1480;
    const py = 1615 + rng() * 230;
    if (!pointInPolygon(px, py, ISLAND_COASTLINE)) continue;
    if (distanceToNearestTrack(px, py) < 24) continue;
    const isUpperTransition = py < 1715;
    c.fillStyle = isUpperTransition
      ? i % 2 === 0
        ? 'rgba(246, 224, 148, 0.44)'
        : 'rgba(128, 206, 94, 0.40)'
      : i % 3 === 0
        ? 'rgba(255, 248, 214, 0.55)'
        : 'rgba(196, 158, 92, 0.30)';
    c.beginPath();
    c.ellipse(px, py, 2.2 + rng() * 3.8, 1.5 + rng() * 2.2, rng() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // 7B. Subtle Grass Blade Clusters & Wildflowers (Meadow, Windmill Hills, Savanna)
  c.save();
  const wildflowerPalette = ['#fff6a6', '#ff9db8', '#ffffff', '#9ce6ff', '#ffd670'];
  for (let i = 0; i < 190; i++) {
    const gx = 320 + rng() * 1940;
    const gy = 980 + rng() * 680;
    if (!pointInPolygon(gx, gy, ISLAND_COASTLINE)) continue;
    if (distanceToNearestTrack(gx, gy) < 26) continue;
    const { dist: rDist, riverWidth } = distanceToNearestRiver(gx, gy);
    if (rDist < riverWidth * 0.5 + 24) continue;
    if (!isClearOfStations(gx, gy)) continue;

    // Skip eastern red canyon for lush green grass
    if (gx > 1775 && gy < 1260) continue;

    const isSavanna = gy < 1265 && gx > 880 && gx < 1775;
    c.strokeStyle = isSavanna
      ? 'rgba(154, 128, 52, 0.34)'
      : 'rgba(38, 114, 48, 0.34)';
    c.lineWidth = 1.8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(gx, gy);
    c.lineTo(gx - 4.2, gy - 6.8);
    c.moveTo(gx, gy);
    c.lineTo(gx + 0.5, gy - 8.2);
    c.moveTo(gx, gy);
    c.lineTo(gx + 4.4, gy - 6.2);
    c.stroke();

    // Occasional dainty wildflower cluster in lush meadows
    if (!isSavanna && rng() > 0.62) {
      c.fillStyle = wildflowerPalette[i % wildflowerPalette.length];
      c.beginPath();
      c.arc(gx + 6, gy - 3, 2.4, 0, Math.PI * 2);
      c.arc(gx - 5, gy - 1, 2.0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();

  // 7C. Subtle Fallen Autumn Leaves in Maple Valley (W3 Center)
  c.save();
  const autumnPalette = [
    'rgba(218, 68, 36, 0.56)',
    'rgba(245, 134, 34, 0.54)',
    'rgba(255, 202, 58, 0.58)',
    'rgba(182, 46, 42, 0.48)',
  ];
  for (let i = 0; i < 115; i++) {
    const lx = 930 + rng() * 790;
    const ly = 675 + rng() * 275;
    if (distanceToNearestTrack(lx, ly) < 22) continue;
    const { dist: rDist, riverWidth } = distanceToNearestRiver(lx, ly);
    if (rDist < riverWidth * 0.5 + 20) continue;
    if (!isClearOfStations(lx, ly)) continue;

    c.fillStyle = autumnPalette[i % autumnPalette.length];
    c.beginPath();
    c.ellipse(lx, ly, 3.6 + rng() * 2.4, 1.8 + rng() * 1.3, rng() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // 7D. Delicate Lavender Petals (W4 East) & Amethyst Star-Specks (W5 Summit)
  c.save();
  for (let i = 0; i < 65; i++) {
    const sx = 1440 + rng() * 680;
    const sy = 360 + rng() * 210;
    if (!pointInPolygon(sx, sy, ISLAND_COASTLINE)) continue;
    if (distanceToNearestTrack(sx, sy) < 24) continue;
    c.fillStyle =
      i % 2 === 0 ? 'rgba(242, 214, 255, 0.48)' : 'rgba(255, 224, 245, 0.42)';
    c.beginPath();
    c.arc(sx, sy, 2.0 + rng() * 1.8, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 55; i++) {
    const sx = 980 + rng() * 760;
    const sy = 148 + rng() * 205;
    if (!pointInPolygon(sx, sy, ISLAND_COASTLINE)) continue;
    if (distanceToNearestTrack(sx, sy) < 24) continue;
    c.fillStyle =
      i % 2 === 0 ? 'rgba(255, 232, 168, 0.45)' : 'rgba(220, 182, 255, 0.48)';
    c.beginPath();
    c.arc(sx, sy, 1.8 + rng() * 2.0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // 8. Optional Meadow Grain & Gentle Cold-Press Paper Grain Overlay (from `textures.paperGrain`)
  if (textures.meadowGrain) {
    c.save();
    c.globalAlpha = 0.42;
    c.fillStyle = textures.meadowGrain;
    c.fillRect(360, 1240, 1880, 440);
    c.restore();
  }
  if (textures.paperGrain) {
    c.save();
    c.globalAlpha = 0.85;
    c.fillStyle = textures.paperGrain;
    c.fillRect(0, 0, WORLD_W, WORLD_H);
    c.restore();
  }
}

// ============================================================================
// EXTREME-MEANDERING RIVERS, WATERFALLS, CORAL LAGOON & ALPINE GLACIER POND
// ============================================================================

function paintScenicInlandPonds(c: CanvasRenderingContext2D, rng: () => number): void {
  // 1. Scenic Coral Lagoon near (720, 485)
  c.save();
  c.translate(CORAL_LAGOON.x, CORAL_LAGOON.y);
  c.rotate(CORAL_LAGOON.rot);

  // Soft pale coral-sand beach halo
  const bankG = c.createRadialGradient(0, 0, CORAL_LAGOON.rx * 0.65, 0, 0, CORAL_LAGOON.rx + 18);
  bankG.addColorStop(0, 'rgba(244, 232, 194, 0.92)');
  bankG.addColorStop(0.7, 'rgba(232, 224, 188, 0.55)');
  bankG.addColorStop(1, 'rgba(232, 224, 188, 0)');
  c.save();
  c.scale(1, CORAL_LAGOON.ry / CORAL_LAGOON.rx);
  c.fillStyle = bankG;
  c.beginPath();
  c.arc(0, 0, CORAL_LAGOON.rx + 18, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Outer shallow luminous aqua shelf
  c.fillStyle = '#7bf0e6';
  c.beginPath();
  c.ellipse(0, 0, CORAL_LAGOON.rx, CORAL_LAGOON.ry, 0, 0, Math.PI * 2);
  c.fill();

  // Deep turquoise gem lagoon center
  const lagG = c.createRadialGradient(-10, -6, 6, 0, 2, CORAL_LAGOON.rx * 0.84);
  lagG.addColorStop(0, '#4be0da');
  lagG.addColorStop(0.58, '#26bac4');
  lagG.addColorStop(1, '#1893a6');
  c.fillStyle = lagG;
  c.beginPath();
  c.ellipse(0, 2, CORAL_LAGOON.rx * 0.84, CORAL_LAGOON.ry * 0.80, 0, 0, Math.PI * 2);
  c.fill();

  // Submerged pastel coral clusters in the shallow shelf
  const coralDots: Array<[number, number, number, string]> = [
    [-46, -8, 5.5, 'rgba(255, 146, 152, 0.65)'],
    [-38, -14, 4.0, 'rgba(255, 198, 134, 0.65)'],
    [44, 8, 5.2, 'rgba(255, 146, 152, 0.62)'],
    [35, 15, 3.8, 'rgba(255, 184, 196, 0.62)'],
    [-16, 22, 4.2, 'rgba(255, 196, 128, 0.58)'],
    [18, -21, 4.5, 'rgba(255, 150, 162, 0.58)'],
  ];
  for (const [cx, cy, r, col] of coralDots) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
  }

  // Crisp translucent lagoon shoreline foam ring
  c.strokeStyle = 'rgba(242, 255, 255, 0.72)';
  c.lineWidth = 3.2;
  c.beginPath();
  c.ellipse(0, 0, CORAL_LAGOON.rx - 2, CORAL_LAGOON.ry - 2, 0, 0, Math.PI * 2);
  c.stroke();

  // Gentle sunlit specular arc
  c.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.ellipse(-8, -4, CORAL_LAGOON.rx * 0.55, CORAL_LAGOON.ry * 0.48, 0, Math.PI * 1.1, Math.PI * 1.72);
  c.stroke();
  c.restore();

  // 2. Alpine Glacier Pond near (545, 855)
  c.save();
  c.translate(GLACIER_POND.x, GLACIER_POND.y);
  c.rotate(GLACIER_POND.rot);

  // Soft snowbank collar
  c.save();
  c.scale(1, GLACIER_POND.ry / GLACIER_POND.rx);
  const snowBankG = c.createRadialGradient(0, 0, GLACIER_POND.rx * 0.7, 0, 0, GLACIER_POND.rx + 14);
  snowBankG.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  snowBankG.addColorStop(0.65, 'rgba(220, 238, 255, 0.56)');
  snowBankG.addColorStop(1, 'rgba(220, 238, 255, 0)');
  c.fillStyle = snowBankG;
  c.beginPath();
  c.arc(0, 0, GLACIER_POND.rx + 14, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Crystalline glacial water body
  const iceG = c.createLinearGradient(-GLACIER_POND.rx, -GLACIER_POND.ry, GLACIER_POND.rx, GLACIER_POND.ry);
  iceG.addColorStop(0, '#c6f1ff');
  iceG.addColorStop(0.48, '#7ad6f7');
  iceG.addColorStop(1, '#4caee0');
  c.fillStyle = iceG;
  c.beginPath();
  c.ellipse(0, 0, GLACIER_POND.rx, GLACIER_POND.ry, 0, 0, Math.PI * 2);
  c.fill();

  // Frosted pale snow-ice edge rim
  c.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  c.lineWidth = 3.4;
  c.beginPath();
  c.ellipse(0, 0, GLACIER_POND.rx - 1.5, GLACIER_POND.ry - 1.5, 0, 0, Math.PI * 2);
  c.stroke();

  // Diagonal sunlit frozen sheen reflections
  c.save();
  c.beginPath();
  c.ellipse(0, 0, GLACIER_POND.rx - 3, GLACIER_POND.ry - 3, 0, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(-26, -24);
  c.lineTo(-4, 24);
  c.moveTo(-12, -24);
  c.lineTo(10, 24);
  c.stroke();
  c.restore();

  // Tiny glacial boulders around pond edge
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
    const bx = Math.cos(a) * (GLACIER_POND.rx + 4);
    const by = Math.sin(a) * (GLACIER_POND.ry + 3);
    c.fillStyle = i % 2 === 0 ? '#a9bdd2' : '#d5e4f2';
    c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(bx, by, 4.2, 2.8, a, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  c.restore();
}

function paintStaticWindingRivers(c: CanvasRenderingContext2D, rng: () => number): void {
  for (const rv of WINDING_RIVERS) {
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // 1. Soft outer feathered sandy/pebble riverbank blending into adjacent meadow/snow
    c.strokeStyle = hexToRgba(rv.bankColor, 0.42);
    c.lineWidth = rv.bankWidth + 14;
    traceSplineSamples(c, rv.samples, 1);
    c.stroke();

    // Main sandy/pebble riverbed bank
    c.strokeStyle = rv.bankColor;
    c.lineWidth = rv.bankWidth;
    traceSplineSamples(c, rv.samples, 1);
    c.stroke();

    // 2. Subtle recessed wet-earth bank edge shadow (gives 2.5D depth!)
    c.strokeStyle = 'rgba(24, 68, 86, 0.28)';
    c.lineWidth = rv.width + 7;
    traceSplineSamples(c, rv.samples, 1, 0, 1.5);
    c.stroke();

    // 3. Deep inner river current
    c.strokeStyle = rv.deepColor;
    c.lineWidth = rv.width;
    traceSplineSamples(c, rv.samples, 1);
    c.stroke();

    // 4. Bright sparkling sunlit water body (slightly shifted top-left toward sunlight)
    c.strokeStyle = rv.waterColor;
    c.lineWidth = rv.width * 0.72;
    traceSplineSamples(c, rv.samples, 1, -1.2, -1.6);
    c.stroke();

    // 5. Luminous sunlit water highlight ribbon along center current
    c.strokeStyle = 'rgba(210, 252, 255, 0.42)';
    c.lineWidth = rv.width * 0.26;
    traceSplineSamples(c, rv.samples, 2, -2, -2.2);
    c.stroke();

    // 6. Automatic Foam Rapids on Sharp Meander Bends!
    for (let i = 10; i < rv.samples.length - 10; i += 5) {
      const prev = rv.samples[i - 6];
      const curr = rv.samples[i];
      const next = rv.samples[i + 6];
      const cross = Math.abs(prev.tx * next.ty - prev.ty * next.tx);
      if (cross > 0.22) {
        const nx = -curr.ty;
        const ny = curr.tx;
        const intensity = Math.min(1, (cross - 0.18) * 2.2);
        c.strokeStyle = `rgba(244, 255, 255, ${0.32 + intensity * 0.34})`;
        c.lineWidth = 2.6 + intensity * 1.8;
        c.beginPath();
        c.moveTo(
          curr.x - curr.tx * 12 + nx * (rv.width * 0.18),
          curr.y - curr.ty * 12 + ny * (rv.width * 0.18),
        );
        c.quadraticCurveTo(
          curr.x + nx * (rv.width * 0.26),
          curr.y + ny * (rv.width * 0.26),
          curr.x + curr.tx * 12 + nx * (rv.width * 0.12),
          curr.y + curr.ty * 12 + ny * (rv.width * 0.12),
        );
        c.stroke();
      }
    }

    // 7. Riverside Pebbles & Reed Tufts along both banks (strictly clear of bridge tracks!)
    for (let i = 12; i < rv.samples.length - 12; i += 14) {
      const s = rv.samples[i];
      const nx = -s.ty;
      const ny = s.tx;
      const side = i % 28 === 0 ? 1 : -1;
      const bankOffset = rv.width * 0.5 + 8 + rng() * 6;
      const bx = s.x + nx * side * bankOffset;
      const by = s.y + ny * side * bankOffset;

      if (!pointInPolygon(bx, by, ISLAND_COASTLINE)) continue;
      if (distanceToNearestTrack(bx, by) < 34) continue;

      if (rng() > 0.42) {
        // Smooth sunlit river pebble cluster
        c.fillStyle = rng() > 0.5 ? '#c7b89c' : '#9ca9ad';
        c.strokeStyle = 'rgba(43, 22, 62, 0.42)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(bx, by, 4.4, 2.9, rng() * Math.PI, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#e5dac2';
        c.beginPath();
        c.ellipse(bx + 5, by + 2, 2.7, 1.9, rng() * Math.PI, 0, Math.PI * 2);
        c.fill();
      } else {
        // Graceful riverside reed / cattail tuft
        const reedCol = rv.id === 'north_crystal_river' ? '#4fa896' : '#4a9e48';
        c.strokeStyle = reedCol;
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx - 3, by - 7, bx - 5, by - 12);
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx + 1, by - 8, bx + 2, by - 14);
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx + 4, by - 6, bx + 6, by - 10);
        c.stroke();
        // Tiny brown cattail head
        c.fillStyle = '#7c4a26';
        c.beginPath();
        c.ellipse(bx + 2, by - 13, 1.8, 3.4, 0.12, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 8. Lush Foaming Waterfall & Multi-Ring Turquoise Plunge Pool!
    if (rv.waterfall) {
      const wf = rv.waterfall;

      // Soft sandy/rocky plunge pool bank
      c.fillStyle = rv.bankColor;
      c.beginPath();
      c.ellipse(wf.poolX, wf.poolY, wf.poolRx + 11, wf.poolRy + 8, -0.1, 0, Math.PI * 2);
      c.fill();

      // Deep turquoise plunge basin
      const poolG = c.createRadialGradient(
        wf.poolX - wf.poolRx * 0.28,
        wf.poolY - wf.poolRy * 0.25,
        4,
        wf.poolX,
        wf.poolY,
        wf.poolRx,
      );
      poolG.addColorStop(0.0, '#c8fcff');
      poolG.addColorStop(0.32, rv.waterColor);
      poolG.addColorStop(0.76, rv.deepColor);
      poolG.addColorStop(1.0, '#167596');
      c.fillStyle = poolG;
      c.beginPath();
      c.ellipse(wf.poolX, wf.poolY, wf.poolRx, wf.poolRy, -0.1, 0, Math.PI * 2);
      c.fill();

      // Multi-ring turquoise foam turbulence rings inside plunge pool
      c.strokeStyle = 'rgba(224, 254, 255, 0.62)';
      c.lineWidth = 3.2;
      c.beginPath();
      c.ellipse(wf.poolX, wf.poolY, wf.poolRx - 4, wf.poolRy - 3, -0.1, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = 'rgba(255, 255, 255, 0.56)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(
        wf.poolX - wf.poolRx * 0.14,
        wf.poolY - wf.poolRy * 0.08,
        wf.poolRx * 0.62,
        wf.poolRy * 0.58,
        -0.1,
        0,
        Math.PI * 2,
      );
      c.stroke();

      // Sculpted rocky cliff boulders flanking waterfall crest
      const drawCliffShoulder = (rx: number, ry: number, s: number) => {
        c.fillStyle = '#9aa4aa';
        c.strokeStyle = MAP_INK;
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(rx - 14 * s, ry + 8 * s);
        c.lineTo(rx - 10 * s, ry - 9 * s);
        c.lineTo(rx + 2 * s, ry - 14 * s);
        c.lineTo(rx + 14 * s, ry - 5 * s);
        c.lineTo(rx + 12 * s, ry + 8 * s);
        c.closePath();
        c.fill();
        c.stroke();
        // Mossy cap
        c.fillStyle = '#6ec768';
        c.beginPath();
        c.ellipse(rx - 1 * s, ry - 9 * s, 8 * s, 3.6 * s, -0.15, 0, Math.PI * 2);
        c.fill();
      };

      const dropX = wf.x;
      const dropY = wf.y;
      const landX = wf.poolX - wf.poolRx * 0.28;
      const landY = wf.poolY - wf.poolRy * 0.2;
      drawCliffShoulder(dropX - 18, dropY + 4, 0.92);
      drawCliffShoulder(dropX + 20, dropY + 7, 0.86);

      // Foaming waterfall tumbling ribbon body
      const fallG = c.createLinearGradient(dropX, dropY, landX, landY);
      fallG.addColorStop(0, '#f4feff');
      fallG.addColorStop(0.45, '#7de6fb');
      fallG.addColorStop(1, '#e8fcff');

      c.fillStyle = fallG;
      c.strokeStyle = MAP_INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(dropX - 12, dropY - 2);
      c.quadraticCurveTo(dropX + 2, dropY - 8, dropX + 14, dropY - 1);
      c.quadraticCurveTo((dropX + landX) * 0.5 + 16, (dropY + landY) * 0.5, landX + 16, landY + 2);
      c.quadraticCurveTo(landX, landY + 8, landX - 15, landY + 2);
      c.quadraticCurveTo((dropX + landX) * 0.5 - 12, (dropY + landY) * 0.5, dropX - 12, dropY - 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Static cyan-and-white vertical waterfall streaks
      c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      c.lineWidth = 3.0;
      c.beginPath();
      c.moveTo(dropX - 5, dropY + 2);
      c.quadraticCurveTo((dropX + landX) * 0.5 - 4, (dropY + landY) * 0.5, landX - 5, landY - 1);
      c.moveTo(dropX + 6, dropY + 2);
      c.quadraticCurveTo((dropX + landX) * 0.5 + 6, (dropY + landY) * 0.5, landX + 7, landY - 1);
      c.stroke();

      // Base splash foam puffs where waterfall crashes into plunge pool
      const basePuffs: Array<[number, number, number]> = [
        [landX - 13, landY + 3, 7.5],
        [landX - 2, landY + 6, 10.5],
        [landX + 10, landY + 4, 8.8],
        [landX + 19, landY + 1, 6.2],
      ];
      for (const [px, py, pr] of basePuffs) {
        c.fillStyle = 'rgba(255, 255, 255, 0.94)';
        c.beginPath();
        c.arc(px, py, pr, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }
}

// ============================================================================
// REQUIRED EXPORT: bakeTerrainAndRiversStatic
// ============================================================================

export function bakeTerrainAndRiversStatic(
  c: CanvasRenderingContext2D,
  textures: StorybookTextureSet,
): void {
  const rng = createRng(20261222);

  // 1. Rich Lively Static Ocean (bathymetry, coral reefs, dotted sea routes, 7 coastal islets)
  paintStaticOceanLayer(c, rng);

  // 2. Outer Island 3D Sunlit Limestone/Sandstone Papercraft Cliff Extrusion (~34px)
  paintOuterIslandCliffExtrusion(c);

  // 3. Clipped Mainland Surface: Seamless Gradient Biomes + Painterly Blending + Rivers & Ponds
  c.save();
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.clip();

  paintSeamlessBiomesAndDetails(c, textures, rng);
  paintScenicInlandPonds(c, rng);
  paintStaticWindingRivers(c, rng);

  // Subtle sunlit inner rim glow right along the island's outer edge
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.strokeStyle = 'rgba(255, 252, 232, 0.34)';
  c.lineWidth = 10;
  c.lineJoin = 'round';
  c.stroke();

  c.restore();

  // 4. Crisp Storybook Ink Outer Coastline Rim
  c.save();
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.strokeStyle = MAP_INK;
  c.lineWidth = 4.6;
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

// ============================================================================
// LIVE ANIMATED OCEAN LANDMARKS & WATER LIFE (<1 ms/frame, FRUSTUM-CULLED!)
// ============================================================================

function drawPulsingSurfFoam(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Main island pulsing surf waves (2 overlapping gentle tide rings strictly outside cliff waterline!)
  if (overlapsViewport(ISLAND_SURF_BOUNDS, minX, maxX, minY, maxY)) {
    for (let w = 0; w < 2; w++) {
      const phase = (elapsed * 0.34 + w * 0.5) % 1;
      const alpha = Math.sin(phase * Math.PI) * 0.44;
      if (alpha < 0.02) continue;

      traceOutwardSurfRing(ctx, ISLAND_SHORE_VERTS, 6 + phase * 18, 34, 0.2);
      ctx.strokeStyle = `rgba(244, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 4.2 + phase * 6.5;
      ctx.stroke();
    }

    // Crisp animated shoreline foam lace gliding strictly along outer cliff waterline
    traceOutwardSurfRing(ctx, ISLAND_SHORE_VERTS, 4.5, 34, 0.2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 3.0;
    ctx.setLineDash([16, 18]);
    ctx.lineDashOffset = -(elapsed * 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Coastal islet pulsing surf rings + NE mini beacon lantern pulse (each frustum-culled!)
  for (let i = 0; i < ISLET_METAS.length; i++) {
    const meta = ISLET_METAS[i];
    if (!overlapsViewport(meta.bounds, minX, maxX, minY, maxY)) continue;

    const phase = (elapsed * 0.42 + i * 0.29) % 1;
    const alpha = Math.sin(phase * Math.PI) * 0.48;
    if (alpha >= 0.02) {
      traceOutwardSurfRing(ctx, meta.shoreVerts, 4 + phase * 11, 14, 0.22);
      ctx.strokeStyle = `rgba(246, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3.0 + phase * 4.5;
      ctx.stroke();
    }

    if (meta.islet.hasBeacon) {
      const bp = 0.5 + 0.5 * Math.sin(elapsed * 2.9 + 1.1);
      const bx = meta.cx + 6;
      const by = meta.cy - 44;
      const br = 15 + bp * 12;
      const bg = ctx.createRadialGradient(bx, by, 1.5, bx, by, br);
      bg.addColorStop(0, `rgba(255, 250, 198, ${(0.55 + bp * 0.35).toFixed(3)})`);
      bg.addColorStop(0.5, `rgba(255, 206, 86, ${(0.20 + bp * 0.22).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255, 190, 60, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawOceanWaveCrests(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < OCEAN_WAVE_CRESTS.length; i++) {
    const w = OCEAN_WAVE_CRESTS[i];
    if (w.x + 65 < minX || w.x - 65 > maxX || w.y + 24 < minY || w.y - 24 > maxY) continue;

    const drift = Math.sin(elapsed * w.speed + w.phase) * w.amp;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (w.speed * 1.45) + w.phase);
    const alpha = 0.14 + pulse * 0.24;
    const wx = w.x + drift;
    const wy = w.y + Math.cos(elapsed * w.speed + w.phase) * 2.2;
    const half = w.len * 0.5;

    ctx.strokeStyle = `rgba(244, 254, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(wx - half, wy);
    ctx.quadraticCurveTo(wx - half * 0.45, wy - 5.5, wx, wy);
    ctx.quadraticCurveTo(wx + half * 0.45, wy + 5.0, wx + half, wy - 1);
    ctx.stroke();

    // Subtle sunlit diamond glint on sparkling crests
    if (w.sparkle && pulse > 0.72) {
      const sp = (pulse - 0.72) / 0.28;
      const r = 3.2 * sp;
      const sx = wx - half * 0.35;
      const sy = wy - 3.5;
      ctx.fillStyle = `rgba(255, 254, 232, ${(sp * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.42, sy);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.42, sy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAnimatedRiversAndWaterfalls(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  if (!overlapsViewport(ISLAND_SURF_BOUNDS, minX, maxX, minY, maxY)) return;

  ctx.save();
  traceJaggedCoast(ctx, ISLAND_COASTLINE, 0.2);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const rm of RIVER_METAS) {
    const rv = rm.river;

    // 1. Flowing whitewater current dashes gliding continuously downstream
    if (overlapsViewport(rm.bounds, minX, maxX, minY, maxY)) {
      // Primary crisp whitewater foam stream
      ctx.strokeStyle = 'rgba(246, 255, 255, 0.58)';
      ctx.lineWidth = 3.6;
      ctx.setLineDash([16, 26]);
      ctx.lineDashOffset = -(elapsed * 42);
      traceSplineSamples(ctx, rv.samples, 2, -1.5, -1.5);
      ctx.stroke();

      // Secondary shimmering side-current highlights
      ctx.strokeStyle = 'rgba(182, 248, 255, 0.44)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([9, 31]);
      ctx.lineDashOffset = -(elapsed * 56 + 14);
      traceSplineSamples(ctx, rv.samples, 2, 3.2, 2.2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Animated waterfall tumbling ribbons, bouncing foam & splash spray droplets
    if (rv.waterfall && rm.waterfallBounds && overlapsViewport(rm.waterfallBounds, minX, maxX, minY, maxY)) {
      const wf = rv.waterfall;
      const dropX = wf.x;
      const dropY = wf.y;
      const landX = wf.poolX - wf.poolRx * 0.28;
      const landY = wf.poolY - wf.poolRy * 0.2;

      // Tumbling whitewater ribbons cascading down cliff face
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -(elapsed * 52);
      ctx.beginPath();
      ctx.moveTo(dropX - 4, dropY + 1);
      ctx.quadraticCurveTo((dropX + landX) * 0.5 - 3, (dropY + landY) * 0.5, landX - 4, landY);
      ctx.moveTo(dropX + 5, dropY + 1);
      ctx.quadraticCurveTo((dropX + landX) * 0.5 + 5, (dropY + landY) * 0.5, landX + 6, landY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Expanding concentric plunge pool ripple ring
      const poolPhase = (elapsed * 0.65) % 1;
      const poolAlpha = Math.sin(poolPhase * Math.PI) * 0.52;
      ctx.strokeStyle = `rgba(242, 255, 255, ${poolAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(
        wf.poolX,
        wf.poolY,
        wf.poolRx * (0.35 + poolPhase * 0.58),
        wf.poolRy * (0.35 + poolPhase * 0.58),
        -0.1,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      // Pulsing frothy splash puffs at waterfall base
      const bounce = Math.sin(elapsed * 7.2) * 1.8;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(landX - 9, landY + 2 - bounce * 0.5, 5.5 + bounce * 0.4, 0, Math.PI * 2);
      ctx.arc(landX + 2, landY + 4 + bounce * 0.4, 7.2 - bounce * 0.3, 0, Math.PI * 2);
      ctx.arc(landX + 12, landY + 2 - bounce * 0.4, 5.8 + bounce * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // 6 leaping sparkling water-spray droplets arcing cleanly out of the splash
      for (let k = 0; k < 6; k++) {
        const u = (elapsed * 1.45 + k / 6) % 1;
        const spread = (k - 2.5) * 9.5;
        const dx = landX + spread * (0.45 + u * 0.9);
        const dy = landY + 2 - Math.sin(u * Math.PI) * (15 + (k % 3) * 4) + u * 4;
        const da = Math.sin(u * Math.PI) * 0.85;
        ctx.fillStyle = `rgba(255, 255, 255, ${da.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.3 * (1 - u * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle shimmering water glints on Coral Lagoon & Alpine Glacier Pond
  if (
    CORAL_LAGOON.x + 85 >= minX &&
    CORAL_LAGOON.x - 85 <= maxX &&
    CORAL_LAGOON.y + 50 >= minY &&
    CORAL_LAGOON.y - 50 <= maxY
  ) {
    for (let k = 0; k < 4; k++) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4 + k * 1.7);
      const gx = CORAL_LAGOON.x - 32 + k * 21 + Math.sin(elapsed + k) * 4;
      const gy = CORAL_LAGOON.y + (k % 2 === 0 ? -9 : 8);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + pulse * 0.44).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(gx - 6, gy);
      ctx.quadraticCurveTo(gx, gy - 2.5, gx + 6, gy);
      ctx.stroke();
    }
  }

  if (
    GLACIER_POND.x + 55 >= minX &&
    GLACIER_POND.x - 55 <= maxX &&
    GLACIER_POND.y + 30 >= minY &&
    GLACIER_POND.y - 30 <= maxY
  ) {
    const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
    const sx = GLACIER_POND.x - 10;
    const sy = GLACIER_POND.y - 4;
    const r = 3.5 + twinkle * 2.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + twinkle * 0.45).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx + r * 0.35, sy);
    ctx.lineTo(sx, sy + r);
    ctx.lineTo(sx - r * 0.35, sy);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawFriendlyToyWhale(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  const { x, y } = WHALE_POS;
  if (x + 105 < minX || x - 105 > maxX || y + 95 < minY || y - 115 > maxY) return;

  ctx.save();
  ctx.translate(x, y);

  // 1. Expanding concentric water ripples surrounding the whale
  for (let r = 0; r < 2; r++) {
    const rp = (elapsed * 0.45 + r * 0.5) % 1;
    const ra = Math.sin(rp * Math.PI) * 0.48;
    ctx.strokeStyle = `rgba(235, 254, 255, ${ra.toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(2, 12, 36 + rp * 30, 12 + rp * 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gentle vertical bob & playful pitch
  const bobY = Math.sin(elapsed * 1.45) * 3.8;
  const tilt = Math.sin(elapsed * 1.45 - 0.5) * 0.045;

  // Periodic cheerful water spout cycle (every 5.4s, active for ~2.6s)
  const spoutCycle = (elapsed % 5.4) / 5.4;
  const spoutActive = spoutCycle < 0.48;
  const spoutT = spoutActive ? spoutCycle / 0.48 : 0; // 0..1

  ctx.save();
  ctx.translate(0, bobY);
  ctx.rotate(tilt);

  // Animated sparkling twin-arc water spout shooting from blowhole!
  if (spoutActive) {
    const spoutEnv = Math.sin(spoutT * Math.PI); // smooth rise & subside
    const jetH = 12 + spoutEnv * 38;
    const spread = 10 + spoutEnv * 20;
    const bx = 6;
    const by = -23;

    ctx.lineCap = 'round';
    // Outer translucent aqua jet
    ctx.strokeStyle = `rgba(180, 248, 255, ${(spoutEnv * 0.78).toFixed(3)})`;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx - 3, by - jetH, bx - spread, by - jetH * 0.52);
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 4, by - jetH * 1.05, bx + spread * 1.05, by - jetH * 0.48);
    ctx.stroke();

    // Inner bright white foamy spray core
    ctx.strokeStyle = `rgba(255, 255, 255, ${(spoutEnv * 0.94).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx - 3, by - jetH * 0.96, bx - spread * 0.92, by - jetH * 0.54);
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 4, by - jetH, bx + spread * 0.96, by - jetH * 0.5);
    ctx.stroke();

    // Sparkling spray droplets dancing at spout tips
    ctx.fillStyle = `rgba(255, 255, 255, ${(spoutEnv * 0.92).toFixed(3)})`;
    for (let d = 0; d < 6; d++) {
      const side = d < 3 ? -1 : 1;
      const idx = d % 3;
      const dx = bx + side * (spread * (0.72 + idx * 0.22));
      const dy = by - jetH * (0.64 - idx * 0.14) + Math.sin(elapsed * 12 + d) * 2.5;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.2 + (2 - idx) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Playfully waving twin-lobe whale tail fluke behind body
  const tailWag = Math.sin(elapsed * 2.6) * 0.14;
  ctx.save();
  ctx.translate(-32, 3);
  ctx.rotate(tailWag);
  ctx.fillStyle = '#3359a4';
  ctx.strokeStyle = MAP_INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.quadraticCurveTo(-8, -2, -13, -15);
  ctx.quadraticCurveTo(-24, -22, -26, -12);
  ctx.quadraticCurveTo(-21, -5, -14, -3);
  ctx.quadraticCurveTo(-19, 3, -10, 6);
  ctx.quadraticCurveTo(-3, 7, 2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Plump rounded storybook indigo-blue whale body (surfacing cleanly above waterline)
  const bodyG = ctx.createLinearGradient(-16, -28, 22, 14);
  bodyG.addColorStop(0, '#5a84d6');
  bodyG.addColorStop(0.45, '#3b5fa8');
  bodyG.addColorStop(1, '#263f7c');

  ctx.fillStyle = bodyG;
  ctx.strokeStyle = MAP_INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-32, 10);
  ctx.quadraticCurveTo(-22, -18, 2, -23);
  ctx.bezierCurveTo(28, -25, 38, -8, 36, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm cream grooved storybook belly peeking at front waterline
  ctx.fillStyle = '#fff5dc';
  ctx.beginPath();
  ctx.moveTo(8, 10);
  ctx.quadraticCurveTo(20, 1, 35, 3);
  ctx.lineTo(35, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = MAP_INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(8, 10);
  ctx.quadraticCurveTo(20, 1, 35, 3);
  ctx.stroke();

  // Sunlit glossy back highlight arc
  ctx.strokeStyle = 'rgba(182, 222, 255, 0.56)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.quadraticCurveTo(2, -20, 18, -16);
  ctx.stroke();

  // Cute paddling pectoral fin
  ctx.save();
  ctx.translate(4, 6);
  ctx.rotate(Math.sin(elapsed * 2.2) * 0.15);
  ctx.fillStyle = '#2d4d91';
  ctx.strokeStyle = MAP_INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(0, 2, 9, 4.5, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cheerful smiling storybook eye + rosy cheek!
  ctx.fillStyle = 'rgba(255, 148, 168, 0.58)';
  ctx.beginPath();
  ctx.ellipse(23, -2, 4.2, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = MAP_INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(20, -7, 3.3, Math.PI * 1.15, Math.PI * 1.9);
  ctx.stroke();

  ctx.restore();

  // Crisp white waterline surf-kiss hiding bottom edge of whale cleanly in the sea!
  ctx.strokeStyle = 'rgba(245, 255, 255, 0.86)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-38, 10 + bobY * 0.4);
  ctx.quadraticCurveTo(-12, 13 + bobY * 0.4, 8, 10 + bobY * 0.4);
  ctx.quadraticCurveTo(24, 13 + bobY * 0.4, 42, 10 + bobY * 0.4);
  ctx.stroke();

  ctx.restore();
}

function drawFloatingSeaBuoys(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  for (const buoy of SEA_BUOYS) {
    if (
      buoy.x + 56 < minX ||
      buoy.x - 56 > maxX ||
      buoy.y + 50 < minY ||
      buoy.y - 68 > maxY
    ) {
      continue;
    }

    ctx.save();
    ctx.translate(buoy.x, buoy.y);
    ctx.scale(buoy.scale, buoy.scale);

    // Gently expanding water ring around buoy
    const rp = (elapsed * 0.52 + buoy.phase) % 1;
    const ra = Math.sin(rp * Math.PI) * 0.44;
    ctx.strokeStyle = `rgba(240, 255, 255, ${ra.toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 6, 14 + rp * 16, 5.5 + rp * 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    const bob = Math.sin(elapsed * 2.2 + buoy.phase) * 2.4;
    const rock = Math.sin(elapsed * 1.85 + buoy.phase + 0.5) * 0.13;

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(rock);

    // Warm pulsing amber beacon glow halo (ZERO shadowBlur!)
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.1 + buoy.phase);
    const haloR = 16 + pulse * 14;
    const beaconG = ctx.createRadialGradient(0, -30, 1.5, 0, -30, haloR);
    beaconG.addColorStop(0, `rgba(255, 248, 186, ${(0.82 + pulse * 0.16).toFixed(3)})`);
    beaconG.addColorStop(0.42, `rgba(255, 194, 62, ${(0.34 + pulse * 0.24).toFixed(3)})`);
    beaconG.addColorStop(1, 'rgba(255, 168, 36, 0)');
    ctx.fillStyle = beaconG;
    ctx.beginPath();
    ctx.arc(0, -30, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Red-and-white striped wooden float drum
    ctx.fillStyle = '#fff9ee';
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-13, -10, -8, -14);
    ctx.lineTo(8, -14);
    ctx.quadraticCurveTo(13, -10, 12, 4);
    ctx.closePath();
    ctx.fill();

    // Crisp crimson wooden stripes inside hull clip
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e03c4d';
    ctx.fillRect(-15, -14, 30, 5.5);
    ctx.fillRect(-15, -3, 30, 7);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-13, -10, -8, -14);
    ctx.lineTo(8, -14);
    ctx.quadraticCurveTo(13, -10, 12, 4);
    ctx.closePath();
    ctx.stroke();

    // Tapered dark-walnut wooden beacon lattice frame
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-6.5, -14);
    ctx.lineTo(-3.2, -26);
    ctx.moveTo(6.5, -14);
    ctx.lineTo(3.2, -26);
    ctx.moveTo(-5, -20);
    ctx.lineTo(5, -20);
    ctx.stroke();

    // Brass lantern housing & bright warm amber core
    ctx.fillStyle = '#ffdf6b';
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-4.5, -34, 9, 8, 2.5);
    ctx.fill();
    ctx.stroke();

    // Tiny dome cap
    ctx.fillStyle = '#d43647';
    ctx.beginPath();
    ctx.arc(0, -34, 4.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Waterline foam splash at buoy base
    ctx.strokeStyle = 'rgba(246, 255, 255, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, 5);
    ctx.quadraticCurveTo(0, 8, 15, 5);
    ctx.stroke();

    ctx.restore();
  }
}

function drawVesselWake(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  phase: number,
  len: number,
  spread: number,
): void {
  // Assumes local space where +X is bow (forward) and -X is stern (trailing wake!)
  ctx.save();
  ctx.lineCap = 'round';
  for (let w = 0; w < 2; w++) {
    const p = (elapsed * 0.72 + phase + w * 0.5) % 1;
    const alpha = Math.sin(p * Math.PI) * 0.56;
    const xStart = -14 - p * 8;
    const xEnd = xStart - len * (0.55 + p * 0.45);
    const ySpread = spread * (0.45 + p * 0.65);

    ctx.strokeStyle = `rgba(244, 255, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 2.3 * (1 - p * 0.35);
    ctx.beginPath();
    ctx.moveTo(xStart, 4);
    ctx.quadraticCurveTo((xStart + xEnd) * 0.5, 4 - ySpread * 0.55, xEnd, 4 - ySpread);
    ctx.moveTo(xStart, 4);
    ctx.quadraticCurveTo((xStart + xEnd) * 0.5, 4 + ySpread * 0.65, xEnd, 4 + ySpread * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSingleOceanVessel(
  ctx: CanvasRenderingContext2D,
  v: OceanVessel,
  elapsed: number,
): void {
  const patrolDx = Math.sin(elapsed * 0.42 + v.phase) * v.patrolAmp * v.dir;
  const patrolDy = Math.cos(elapsed * 0.64 + v.phase) * 3.2;
  const rock = Math.sin(elapsed * 2.0 + v.phase) * 0.055;
  const vx = v.x + patrolDx;
  const vy = v.y + patrolDy;

  ctx.save();
  ctx.translate(vx, vy);
  ctx.scale(v.dir * v.scale, v.scale);

  // Soft marine cast shadow beneath hull
  ctx.fillStyle = 'rgba(14, 54, 96, 0.24)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 26, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated trailing V-wake behind stern (-X direction)
  drawVesselWake(
    ctx,
    elapsed,
    v.phase,
    v.kind === 'caravel' ? 38 : v.kind === 'tugboat' ? 34 : 28,
    v.kind === 'caravel' ? 12 : 9.5,
  );

  ctx.save();
  ctx.rotate(rock);

  if (v.kind === 'caravel') {
    const sailAccent =
      v.variant === 0 ? '#e3485a' : v.variant === 1 ? '#369cd8' : '#e69b38';

    // Curved chestnut-walnut explorer hull with raised stern castle
    const hullG = ctx.createLinearGradient(-28, -12, 28, 10);
    hullG.addColorStop(0, '#9e6234');
    hullG.addColorStop(0.6, '#7a4522');
    hullG.addColorStop(1, '#582f15');
    ctx.fillStyle = hullG;
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-27, -8);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-11, -2);
    ctx.lineTo(20, -2);
    ctx.lineTo(31, -8);
    ctx.quadraticCurveTo(27, 7, 17, 9);
    ctx.lineTo(-19, 9);
    ctx.quadraticCurveTo(-26, 6, -27, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream gunwale trim & golden portholes
    ctx.strokeStyle = '#ffdf88';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-22, 1);
    ctx.lineTo(22, 1);
    ctx.stroke();
    ctx.fillStyle = '#fff3b8';
    for (const px of [-16, -4, 8]) {
      ctx.beginPath();
      ctx.arc(px, 4.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twin masts + bowsprit
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-10, -34);
    ctx.moveTo(6, -2);
    ctx.lineTo(6, -44);
    ctx.moveTo(26, -5);
    ctx.lineTo(37, -14);
    ctx.stroke();

    // Rear mizzen sail
    ctx.fillStyle = '#fff5df';
    ctx.beginPath();
    ctx.moveTo(-10, -31);
    ctx.quadraticCurveTo(-22, -21, -18, -11);
    ctx.lineTo(-4, -11);
    ctx.quadraticCurveTo(-2, -21, -10, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grand billowing main square sail with bold storybook emblem stripe
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.moveTo(-3, -38);
    ctx.lineTo(15, -38);
    ctx.quadraticCurveTo(24, -24, 17, -10);
    ctx.lineTo(-3, -10);
    ctx.quadraticCurveTo(4, -24, -3, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sailAccent;
    ctx.fillRect(0, -27, 17, 5.5);

    // Fluttering masthead pennant
    const flutter = Math.sin(elapsed * 5.2 + v.phase) * 2.4;
    ctx.fillStyle = sailAccent;
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -44);
    ctx.lineTo(-9, -41 + flutter);
    ctx.lineTo(6, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.kind === 'sloop') {
    const palettes: Array<{ hull: string; main: string; jib: string }> = [
      { hull: '#9e5c34', main: '#fffbf0', jib: '#ef5366' },
      { hull: '#3d74b0', main: '#fff8e2', jib: '#ffbe42' },
      { hull: '#b54c5a', main: '#f4feff', jib: '#4ac8c4' },
      { hull: '#6f489e', main: '#fffaf0', jib: '#ff8a5b' },
    ];
    const pal = palettes[v.variant % palettes.length];

    // Nimble painted skiff hull
    ctx.fillStyle = pal.hull;
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -3);
    ctx.lineTo(25, -3);
    ctx.quadraticCurveTo(21, 7, 13, 8);
    ctx.lineTo(-15, 8);
    ctx.quadraticCurveTo(-21, 6, -22, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mast
    ctx.beginPath();
    ctx.moveTo(-1, -3);
    ctx.lineTo(-1, -40);
    ctx.stroke();

    // Curved mainsail
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-3, -38);
    ctx.quadraticCurveTo(-23, -24, -19, -8);
    ctx.lineTo(-3, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward triangular jib sail
    ctx.fillStyle = pal.jib;
    ctx.beginPath();
    ctx.moveTo(1, -34);
    ctx.quadraticCurveTo(16, -20, 19, -7);
    ctx.lineTo(1, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny breeze pennant
    const fl = Math.sin(elapsed * 5.6 + v.phase) * 2.2;
    ctx.fillStyle = pal.jib;
    ctx.beginPath();
    ctx.moveTo(-1, -40);
    ctx.lineTo(-12, -37 + fl);
    ctx.lineTo(-1, -35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.kind === 'origami') {
    const tints = ['#fffdf7', '#fff4df', '#eefaff'];
    const tint = tints[v.variant % tints.length];

    // Iconic folded storybook paper craft boat!
    // Center tall origami paper peak
    ctx.fillStyle = '#efe5d0';
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.lineTo(0, -27);
    ctx.lineTo(13, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle shaded right peak fold
    ctx.fillStyle = 'rgba(130, 110, 148, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(13, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    // Folded front paper hull trapezoid
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(-24, -7);
    ctx.lineTo(-10, -2);
    ctx.lineTo(10, -2);
    ctx.lineTo(24, -7);
    ctx.lineTo(16, 8);
    ctx.lineTo(-16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp origami fold crease lines & tiny pastel stamp star
    ctx.strokeStyle = 'rgba(43, 22, 62, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-16, 8);
    ctx.moveTo(10, -2);
    ctx.lineTo(16, 8);
    ctx.moveTo(0, -2);
    ctx.lineTo(0, 8);
    ctx.stroke();

    ctx.fillStyle = v.variant === 1 ? '#5db8e8' : '#e8687a';
    ctx.beginPath();
    ctx.arc(0, -11, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tugboat: Chubby Brass-and-Crimson Toy Harbor Tugboat with Rising Animated Steam Puffs!
    // 3 rising animated cream-white steam puffs drifting up & astern from smokestack!
    for (let p = 0; p < 3; p++) {
      const u = (elapsed * 0.85 + v.phase + p / 3) % 1;
      const sx = -4 - u * 18;
      const sy = -31 - u * 24;
      const sr = 3.8 + u * 6.5;
      const sa = Math.sin(u * Math.PI) * 0.72;
      ctx.fillStyle = `rgba(255, 253, 246, ${sa.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smokestack with golden brass band
    ctx.fillStyle = '#332944';
    ctx.strokeStyle = MAP_INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-8, -32, 8.5, 16, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffcf56';
    ctx.fillRect(-8, -27, 8.5, 3.8);

    // Cozy cream-and-walnut pilothouse cabin
    ctx.fillStyle = '#fff5df';
    ctx.beginPath();
    ctx.roundRect(-2, -24, 15, 16, 3);
    ctx.fill();
    ctx.stroke();
    // Cabin roof overhang
    ctx.fillStyle = '#7e4824';
    ctx.beginPath();
    ctx.roundRect(-4, -26, 19, 4, 2);
    ctx.fill();
    ctx.stroke();
    // Glowing golden wheelhouse window
    ctx.fillStyle = '#ffe278';
    ctx.fillRect(2, -20, 8, 6.5);
    ctx.strokeRect(2, -20, 8, 6.5);

    // Plump crimson-and-cream rounded tugboat hull
    ctx.fillStyle = '#df3d50';
    ctx.beginPath();
    ctx.moveTo(-23, -8);
    ctx.lineTo(22, -8);
    ctx.quadraticCurveTo(26, 2, 18, 8);
    ctx.lineTo(-18, 8);
    ctx.quadraticCurveTo(-25, 3, -23, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream trim stripe + rubber bumper fenders along side
    ctx.fillStyle = '#fff4d8';
    ctx.fillRect(-22, -4, 44, 3.4);
    ctx.fillStyle = '#31233e';
    for (const bx of [-14, -2, 10]) {
      ctx.beginPath();
      ctx.arc(bx, 2.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Crisp white bow waterline foam kiss
  ctx.strokeStyle = 'rgba(248, 255, 255, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 8.5);
  ctx.quadraticCurveTo(2, 10.5, 22, 8);
  ctx.stroke();

  ctx.restore();
}

/**
 * Seamless Infinite Open-Ocean Layer drawn BEFORE pre-baked transparent tiles:
 * Renders continuous cartographic atlas grid, unclipped compass rhumb rays, and
 * infinite shimmering ocean wave crests across the ENTIRE viewport (even far outside 0..WORLD_W!)
 * so there is ZERO rectangular seam at any zoom-out level!
 */
export function drawInfiniteOceanBackdropDetails(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  // 1. Infinite whisper-soft cartographic atlas grid across full visible world bounds
  const gridStep = 320;
  const startX = Math.floor((minX - 260) / gridStep) * gridStep + 260;
  const startY = Math.floor((minY - 220) / gridStep) * gridStep + 220;

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.065)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let gx = startX; gx <= maxX + gridStep; gx += gridStep) {
    ctx.moveTo(gx, minY - 40);
    ctx.lineTo(gx, maxY + 40);
  }
  for (let gy = startY; gy <= maxY + gridStep; gy += gridStep) {
    ctx.moveTo(minX - 40, gy);
    ctx.lineTo(maxX + 40, gy);
  }
  ctx.stroke();

  // 2. Infinite outer-ocean drifting wave crests beyond the 0..WORLD_W box so far sea stays alive!
  const cellW = 310;
  const cellH = 230;
  const cMinX = Math.floor(minX / cellW);
  const cMaxX = Math.ceil(maxX / cellW);
  const cMinY = Math.floor(minY / cellH);
  const cMaxY = Math.ceil(maxY / cellH);
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.5;
  for (let cy = cMinY; cy <= cMaxY; cy++) {
    for (let cx = cMinX; cx <= cMaxX; cx++) {
      // Deterministic fast cell hash
      const h = Math.imul(cx * 374761393 + cy * 668265263, 1274126177) >>> 0;
      const fx = ((h & 0xffff) / 0xffff) * 0.72 + 0.14;
      const fy = (((h >>> 16) & 0xffff) / 0xffff) * 0.72 + 0.14;
      const baseX = (cx + fx) * cellW;
      const baseY = (cy + fy) * cellH;
      // Only draw outside the inner 0..WORLD_W box where OPEN_OCEAN_WAVES already handles waves
      if (baseX > 40 && baseX < WORLD_W - 40 && baseY > 40 && baseY < WORLD_H - 40) continue;

      const phase = ((h % 628) / 100);
      const speed = 0.78 + ((h >>> 8) % 50) / 100;
      const len = 36 + ((h >>> 12) % 24);
      const drift = Math.sin(elapsed * speed + phase) * 16;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (speed * 1.4) + phase);
      const alpha = 0.13 + pulse * 0.21;
      const wx = baseX + drift;
      const wy = baseY + Math.cos(elapsed * speed + phase) * 2.2;
      const half = len * 0.5;

      ctx.strokeStyle = `rgba(244, 254, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(wx - half, wy);
      ctx.quadraticCurveTo(wx - half * 0.45, wy - 5.2, wx, wy);
      ctx.quadraticCurveTo(wx + half * 0.45, wy + 4.8, wx + half, wy - 1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ============================================================================
// REQUIRED EXPORT: drawAnimatedWaterAndOceanLife
// ============================================================================

export function drawAnimatedWaterAndOceanLife(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  // 1. Gently pulsing & expanding white shoreline surf foam (island + coastal islets)
  drawPulsingSurfFoam(ctx, elapsed, minX, maxX, minY, maxY);

  // 2. Animated shimmering open-ocean wave crests
  drawOceanWaveCrests(ctx, elapsed, minX, maxX, minY, maxY);

  // 3. Flowing whitewater river current dashes, tumbling waterfall ribbons & pond sparkles
  drawAnimatedRiversAndWaterfalls(ctx, elapsed, minX, maxX, minY, maxY);

  // 4. Friendly Surfacing Toy Whale in western sea (178, 1455)
  drawFriendlyToyWhale(ctx, elapsed, minX, maxX, minY, maxY);

  // 6. 2 Floating Red-and-White Striped Wooden Sea Buoys with Pulsing Amber Beacons
  drawFloatingSeaBuoys(ctx, elapsed, minX, maxX, minY, maxY);

  // 7. All 7 Varied Ocean Vessels patrolling gently with trailing animated V-wakes
  for (let i = 0; i < OCEAN_VESSELS.length; i++) {
    const v = OCEAN_VESSELS[i];
    const margin = v.patrolAmp + 75;
    if (
      v.x + margin < minX ||
      v.x - margin > maxX ||
      v.y + 70 < minY ||
      v.y - 75 > maxY
    ) {
      continue;
    }
    drawSingleOceanVessel(ctx, v, elapsed);
  }
}
