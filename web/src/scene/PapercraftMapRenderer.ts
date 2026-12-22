/**
 * Renderer Pulau Kepulauan Papercraft 2.5D Berubin 60 FPS — "Dedot: Derail the Error"
 *
 * Arsitektur Tiled Pre-Baked 60 FPS (RINGAN DI SEMUA LAPTOP TANPA MENURUNKAN KUALITAS!):
 *  1. Seluruh Pulau Kepulauan 64-titik bergerigi + 7 pulau karang + tebing stratifikasi 3D (+52px)
 *     + 10 bioma geologis alami (ZERO oval!) + air terjun + 2 sungai + jalan batu desa + seluruh
 *     rel statis + 215+ prop 2.5D (desa, hutan rimbun, gunung salju/ametis origami, mesa, kristal)
 *     di-bake SEKALI saat muat ke grid ubin kecil (tile 512×512) sehingga:
 *       - Detail visual 10× lebih padat, tajam, dan kaya cerita!
 *       - Biaya render per-frame HANYA ~1.2 ms (60 FPS mulus bahkan pada laptop grafis terintegrasi!).
 *  2. Lapisan Dinamis Per-Frame HANYA menggambar elemen yang benar-benar hidup:
 *       - Kilau rel rute aktif/pilihan (1–3 segmen) + percikan emas mengalir
 *       - ~22 prop hidup (kincir angin berputar, roda gigi, cahaya mercusuar, palem, perahu layar)
 *       - Istana Mainan Dedot + Stasiun & Chibi Bos (viewport-culled!)
 *       - Kereta Ekspres Dedot (Lokomotif + Tender Batubara Bintang) & kepulan uap ringan
 *       - Mode Kabut Awan via `drawCachedVolumetricCloud` (ZERO `shadowBlur`, 1 `drawImage`/awan!)
 */

import {
  INK,
  createCraftPatterns,
  drawCachedVolumetricCloud,
  drawHalfTimberCottage,
  drawLayeredConifer,
  drawStorybookOak,
  drawWoodenWindmillBase,
  drawWoodenWindmillSails,
  mulberry32,
} from './MenuCraftTextures.ts';
import { drawChibiGuardian } from './MenuDioramaArt.ts';
import { FLOOR_THEMES, getGuardianLore } from './ToyboxLore.ts';
import {
  BIOME_REGIONS,
  CLOUD_FOG_CLUSTERS,
  COASTAL_ISLETS,
  CubicTrack,
  GEOLOGICAL_BIOMES,
  HOME_NODE_ID,
  ISLAND_COASTLINE,
  PLANAR_TRACKS,
  RAILWAY_JUNCTIONS,
  WORLD_H,
  WORLD_PROPS,
  WORLD_STATIONS,
  WORLD_W,
  WorldProp,
  WorldStationSpec,
  evalTrack,
  getExactTrainRoute,
} from './WorldMapData.ts';
import type { MapNodeData, MapPayload } from '../types/game.ts';

export interface MapCameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface DepartureState {
  fromId: string;
  toId: string;
  route: CubicTrack[];
  progress: number;
}

export interface MapRenderState {
  map: MapPayload;
  selectedId: string | null;
  hoveredId: string | null;
  cloudFogEnabled: boolean;
  departure: DepartureState | null;
  camera: MapCameraState;
  pointerNormX: number;
  pointerNormY: number;
}

interface MapSteamPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface WorldTile {
  wx: number;
  wy: number;
  ww: number;
  wh: number;
  canvas: HTMLCanvasElement;
}

const ANIMATED_PROP_KINDS = new Set<string>([
  'gear_monolith',
  'lighthouse',
  'palm',
  'sailboat',
]);

interface WindmillSailAnchor {
  x: number;
  y: number;
  hubX: number;
  hubY: number;
  scale: number;
  regionStage: number;
}

/**
 * Trace a geological jagged island/biome polyline with crisp corner fillets (0.20),
 * preserving dramatic capes, bays, coves, and cliffs — NEVER rounding into unnatural ovals!
 */
function traceJaggedCoast(
  c: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fillet = 0.2,
): void {
  const n = pts.length;
  if (n < 3) return;
  const lerpPt = (a: [number, number], b: [number, number], t: number): [number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  const firstStart = lerpPt(pts[n - 1], pts[0], 1 - fillet);
  c.beginPath();
  c.moveTo(firstStart[0], firstStart[1]);
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const pIn = lerpPt(prev, curr, 1 - fillet);
    const pOut = lerpPt(curr, next, fillet);
    c.lineTo(pIn[0], pIn[1]);
    c.quadraticCurveTo(curr[0], curr[1], pOut[0], pOut[1]);
  }
  c.closePath();
}

/** Sunlit directional cast shadow pointing lower-right (top-left sunlight!). */
function drawGroundedShadow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  c.fillStyle = 'rgba(28, 14, 48, 0.25)';
  c.beginPath();
  c.ellipse(x + rx * 0.42, y + ry * 0.34, rx * 1.08, ry * 0.94, 0.2, 0, Math.PI * 2);
  c.fill();
}

/** Draw a single cubic railway segment (either baked static OR highlighted active overlay!). */
function drawSingleTrack(
  c: CanvasRenderingContext2D,
  tr: CubicTrack,
  mode: 'static' | 'highlighted' | 'cleared',
  elapsed = 0,
): void {
  const steps = tr.isBridge ? 24 : 22;
  const trackHalfW = 7.8;
  const sleeperHalfW = 12.8;
  const isHi = mode === 'highlighted';
  const isCl = mode === 'cleared';

  c.save();
  if (tr.isBridge) {
    // Grand Carved Sandstone Arch Viaduct Parapet & River Shadow!
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(26, 14, 46, 0.28)';
    c.lineWidth = 42;
    c.beginPath();
    c.moveTo(tr.x0 + 7, tr.y0 + 11);
    c.bezierCurveTo(tr.cx0 + 7, tr.cy0 + 11, tr.cx1 + 7, tr.cy1 + 11, tr.x1 + 7, tr.y1 + 11);
    c.stroke();

    c.strokeStyle = INK;
    c.lineWidth = 37;
    c.beginPath();
    c.moveTo(tr.x0, tr.y0);
    c.bezierCurveTo(tr.cx0, tr.cy0, tr.cx1, tr.cy1, tr.x1, tr.y1);
    c.stroke();
    c.strokeStyle = isHi ? '#fff2cc' : '#f0e0bd';
    c.lineWidth = 30;
    c.stroke();

    // Stone parapet crenellation pillars along bridge edges
    c.fillStyle = '#d9c096';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    for (let i = 2; i < steps; i += 4) {
      const s = evalTrack(tr, i / steps);
      const nx = -s.ty * 16.5;
      const ny = s.tx * 16.5;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(s.x + nx * side, s.y + ny * side, 3.6, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }
  } else {
    // Warm Gravel Railway Ballast Bed
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(43, 22, 62, 0.16)';
    c.lineWidth = isHi ? 30 : 24;
    c.beginPath();
    c.moveTo(tr.x0, tr.y0);
    c.bezierCurveTo(tr.cx0, tr.cy0, tr.cx1, tr.cy1, tr.x1, tr.y1);
    c.stroke();
    c.strokeStyle = isHi ? 'rgba(255, 246, 206, 0.96)' : 'rgba(245, 234, 210, 0.84)';
    c.lineWidth = isHi ? 24 : 19;
    c.stroke();
  }

  // Wooden Railway Sleepers
  for (let i = 1; i < steps; i++) {
    const s = evalTrack(tr, i / steps);
    const nx = -s.ty;
    const ny = s.tx;
    c.strokeStyle = INK;
    c.lineWidth = 5.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(s.x - nx * sleeperHalfW, s.y - ny * sleeperHalfW);
    c.lineTo(s.x + nx * sleeperHalfW, s.y + ny * sleeperHalfW);
    c.stroke();

    c.strokeStyle = isHi ? '#d48432' : isCl ? '#9c602e' : '#85654e';
    c.lineWidth = 3.0;
    c.beginPath();
    c.moveTo(s.x - nx * (sleeperHalfW - 0.8), s.y - ny * (sleeperHalfW - 0.8));
    c.lineTo(s.x + nx * (sleeperHalfW - 0.8), s.y + ny * (sleeperHalfW - 0.8));
    c.stroke();
  }

  // Twin Steel / Golden Rails
  const railCol = isHi ? '#ffdf66' : isCl ? '#5ce6b8' : '#dde6f5';
  for (const side of [-1, 1]) {
    const traceSide = () => {
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const s = evalTrack(tr, i / steps);
        const rx = s.x + -s.ty * side * trackHalfW;
        const ry = s.y + s.tx * side * trackHalfW;
        if (i === 0) c.moveTo(rx, ry);
        else c.lineTo(rx, ry);
      }
    };
    c.strokeStyle = INK;
    c.lineWidth = 4.6;
    traceSide();
    c.stroke();
    c.strokeStyle = railCol;
    c.lineWidth = 2.3;
    traceSide();
    c.stroke();
  }

  // Animated golden sparkle glinting along active route
  if (isHi) {
    for (let k = 0; k < 2; k++) {
      const u = (elapsed * 0.45 + k * 0.5) % 1;
      const s = evalTrack(tr, u);
      c.fillStyle = '#fff9d6';
      c.strokeStyle = '#e8961c';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(s.x, s.y, 4.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}

// ============================================================================
// 2.5D PAPERCRAFT PROPS (STATIC PROPS PRE-BAKED ON TILES, ANIMATED PROPS LIVE!)
// ============================================================================
function drawWorldProp(
  c: CanvasRenderingContext2D,
  prop: WorldProp,
  t: number,
  tiltX: number,
  woodPattern: CanvasPattern | null,
): void {
  const { kind, x, y, scale, variant, flip } = prop;
  c.save();
  c.translate(x, y);
  if (tiltX !== 0) {
    c.transform(1, 0, tiltX * 0.04, 1, 0, 0);
  }

  switch (kind) {
    case 'pine':
      drawGroundedShadow(c, 0, 0, 21 * scale, 7.5 * scale);
      drawLayeredConifer(c, 0, 0, scale * 0.96, variant);
      break;

    case 'snow_pine': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 22 * s, 7.5 * s);
      drawLayeredConifer(c, 0, 0, s, 0);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#ffffff';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      for (const [ty, tw] of [
        [-74, 11],
        [-57, 16],
        [-40, 21],
      ]) {
        c.beginPath();
        c.moveTo(0, ty - 14);
        c.lineTo(tw * 0.75, ty - 2);
        c.quadraticCurveTo(0, ty + 4, -tw * 0.75, ty - 2);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'oak':
      drawGroundedShadow(c, 0, 0, 27 * scale, 9 * scale);
      drawStorybookOak(c, 0, 0, scale * 1.04);
      break;

    case 'autumn_tree':
    case 'lavender_tree':
    case 'fairy_tree': {
      const s = scale * 0.98;
      drawGroundedShadow(c, 0, 0, 26 * s, 8.5 * s);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#6e4226';
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-6.5, 2);
      c.lineTo(-4.5, -30);
      c.lineTo(4.5, -30);
      c.lineTo(7.5, 2);
      c.closePath();
      c.fill();
      c.stroke();

      const pal =
        kind === 'autumn_tree'
          ? variant === 0
            ? ['#ffd254', '#e87c2c', '#b54216']
            : ['#ff8866', '#d94545', '#96222c']
          : kind === 'fairy_tree'
            ? variant === 0
              ? ['#8ff7ff', '#38c7d4', '#1b7a8c']
              : ['#ffb5e8', '#e868b8', '#a3327c']
            : variant === 0
              ? ['#dfbfff', '#9c68e8', '#5e34a6']
              : ['#ffb2e4', '#d462b0', '#8c3274'];

      const puffs = [
        { x: -17, y: -38, r: 17 },
        { x: 17, y: -36, r: 16 },
        { x: 0, y: -54, r: 22.5 },
        { x: -2, y: -33, r: 17 },
      ];
      for (const p of puffs) {
        const g = c.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, p.r * 1.15);
        g.addColorStop(0, pal[0]);
        g.addColorStop(0.62, pal[1]);
        g.addColorStop(1, pal[2]);
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'snow_peak':
    case 'amethyst_peak': {
      // Sculpted 3D Origami-Folded Papercraft Mountain Peak (Sunlit Left Face + Cool Shaded Right Face!)
      const s = scale * 1.05;
      const isSnow = kind === 'snow_peak';
      drawGroundedShadow(c, 0, 4, 58 * s, 18 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Left sunlit mountain slope
      c.fillStyle = isSnow ? '#9db6cf' : '#6c42ab';
      c.strokeStyle = INK;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-60, 6);
      c.lineTo(-22, -46);
      c.lineTo(0, -86);
      c.lineTo(8, 6);
      c.closePath();
      c.fill();
      c.stroke();

      // Right shadowed origami fold face
      c.fillStyle = isSnow ? '#6e89a8' : '#3e1e70';
      c.beginPath();
      c.moveTo(0, -86);
      c.lineTo(28, -42);
      c.lineTo(62, 6);
      c.lineTo(8, 6);
      c.closePath();
      c.fill();
      c.stroke();

      // Jagged Snow Cap OR Glowing Amethyst Crown!
      c.fillStyle = isSnow ? '#ffffff' : '#d29eff';
      c.beginPath();
      c.moveTo(0, -86);
      c.lineTo(-18, -50);
      c.lineTo(-7, -45);
      c.lineTo(3, -53);
      c.lineTo(4, -53);
      c.closePath();
      c.fill();
      c.fillStyle = isSnow ? '#d8eafc' : '#a869f0';
      c.beginPath();
      c.moveTo(0, -86);
      c.lineTo(20, -48);
      c.lineTo(9, -44);
      c.lineTo(2, -53);
      c.closePath();
      c.fill();

      // Crisp outline around jagged cap
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-18, -50);
      c.lineTo(0, -86);
      c.lineTo(20, -48);
      c.stroke();
      c.restore();
      break;
    }

    case 'cottage':
      drawGroundedShadow(c, 0, 0, 35 * scale, 11 * scale);
      drawHalfTimberCottage(
        c,
        0,
        0,
        scale * 0.96,
        variant === 0 ? 'terracotta' : variant === 1 ? 'crimson' : 'ochre',
        Boolean(flip),
      );
      break;

    case 'autumn_cottage':
      drawGroundedShadow(c, 0, 0, 35 * scale, 11 * scale);
      drawHalfTimberCottage(
        c,
        0,
        0,
        scale * 0.94,
        variant === 0 ? 'crimson' : 'ochre',
        Boolean(flip),
      );
      break;

    case 'snow_cabin': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 32 * s, 10 * s);
      c.save();
      c.scale(flip ? -s : s, s);
      c.fillStyle = '#b5743e';
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(-24, -30, 48, 32, 4);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffe278';
      c.fillRect(-16, -21, 10, 10);
      c.strokeRect(-16, -21, 10, 10);
      c.fillRect(6, -21, 10, 10);
      c.strokeRect(6, -21, 10, 10);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(-32, -26);
      c.lineTo(0, -54);
      c.lineTo(32, -26);
      c.quadraticCurveTo(16, -20, 0, -25);
      c.quadraticCurveTo(-16, -20, -32, -26);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#994040';
      c.fillRect(10, -50, 9, 14);
      c.strokeRect(10, -50, 9, 14);
      c.restore();
      break;
    }

    case 'fence': {
      const s = scale;
      c.save();
      c.scale(s, s);
      c.fillStyle = '#d99e5c';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.fillRect(-26, -12, 52, 4);
      c.strokeRect(-26, -12, 52, 4);
      c.fillRect(-26, -6, 52, 4);
      c.strokeRect(-26, -6, 52, 4);
      for (const px of [-22, -8, 8, 22]) {
        c.fillStyle = '#e8b674';
        c.beginPath();
        c.roundRect(px - 3, -17, 6, 18, 2);
        c.fill();
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'hay_bale': {
      const s = scale;
      drawGroundedShadow(c, 0, 0, 16 * s, 6 * s);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#f2c852';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-14, -14, 28, 16, 6);
      c.fill();
      c.stroke();
      c.strokeStyle = '#c48622';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-5, -14);
      c.lineTo(-5, 2);
      c.moveTo(5, -14);
      c.lineTo(5, 2);
      c.stroke();
      c.restore();
      break;
    }

    case 'flower_patch': {
      const s = scale;
      c.save();
      c.scale(s, s);
      const cols = variant === 0 ? ['#fff599', '#ff85a2', '#ffffff'] : ['#a8e6ff', '#ffdf66', '#ffb5d8'];
      const pts: Array<[number, number]> = [
        [-14, -4],
        [-4, -10],
        [8, -6],
        [15, 2],
        [-6, 4],
        [4, 3],
      ];
      pts.forEach(([fx, fy], idx) => {
        c.fillStyle = cols[idx % cols.length];
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(fx, fy, 3.6, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      });
      c.restore();
      break;
    }

    case 'windmill': {
      drawGroundedShadow(c, 0, 0, 32 * scale, 11 * scale);
      const hub = drawWoodenWindmillBase(c, 0, 0, scale * 0.82, woodPattern);
      drawWoodenWindmillSails(c, hub.hubX, hub.hubY, scale * 0.82, t * 0.58 + x * 0.01);
      break;
    }

    case 'rock_mesa': {
      const s = scale * 1.06;
      drawGroundedShadow(c, 0, 0, 44 * s, 14 * s);
      c.save();
      c.scale(flip ? -s : s, s);
      const rg = c.createLinearGradient(-36, -54, 36, 4);
      rg.addColorStop(0, '#f5b072');
      rg.addColorStop(0.55, '#d17640');
      rg.addColorStop(1, '#8a4020');
      c.fillStyle = rg;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-40, 4);
      c.lineTo(-29, -37);
      c.lineTo(-10, -50);
      c.lineTo(17, -45);
      c.lineTo(31, -24);
      c.lineTo(40, 4);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255, 236, 192, 0.56)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-25, -25);
      c.lineTo(21, -25);
      c.moveTo(-31, -11);
      c.lineTo(27, -11);
      c.stroke();
      c.restore();
      break;
    }

    case 'cliff_rock': {
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 0, 32 * s, 10 * s);
      c.save();
      c.scale(s, s);
      const g = c.createLinearGradient(-24, -38, 24, 4);
      g.addColorStop(0, variant === 0 ? '#dbd7cf' : '#e6eef5');
      g.addColorStop(1, variant === 0 ? '#8c8682' : '#96a8ba');
      c.fillStyle = g;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-30, 4);
      c.lineTo(-21, -26);
      c.lineTo(-2, -37);
      c.lineTo(19, -23);
      c.lineTo(30, 4);
      c.closePath();
      c.fill();
      c.stroke();
      // Facet shadow split
      c.fillStyle = 'rgba(43, 22, 62, 0.16)';
      c.beginPath();
      c.moveTo(-2, -37);
      c.lineTo(19, -23);
      c.lineTo(30, 4);
      c.lineTo(4, 4);
      c.closePath();
      c.fill();
      c.restore();
      break;
    }

    case 'cactus': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 14 * s, 5 * s);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#4fb85e';
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.roundRect(-6, -34, 12, 36, 6);
      c.fill();
      c.stroke();
      c.beginPath();
      c.roundRect(-17, -26, 9, 14, 4.5);
      c.fill();
      c.stroke();
      c.beginPath();
      c.roundRect(8, -22, 9, 13, 4.5);
      c.fill();
      c.stroke();
      c.fillStyle = '#ff7ca8';
      c.beginPath();
      c.arc(0, -35, 4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
      break;
    }

    case 'gear_monolith': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 28 * s, 9 * s);
      c.save();
      c.scale(s, s);
      c.save();
      c.translate(0, -26);
      c.rotate(t * (variant === 0 ? 0.5 : -0.45));
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rad = i % 2 === 0 ? 25 : 19;
        if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      c.fillStyle = variant === 0 ? '#ffcf56' : '#e69452';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = '#fff9e0';
      c.beginPath();
      c.arc(0, 0, 7.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
      c.fillStyle = '#d9b584';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(-25, -10, 50, 14, 5);
      c.fill();
      c.stroke();
      c.restore();
      break;
    }

    case 'ruin_arch': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 30 * s, 9.5 * s);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#f2e6cf';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.fillRect(-24, -36, 11, 38);
      c.strokeRect(-24, -36, 11, 38);
      c.fillRect(13, -36, 11, 38);
      c.strokeRect(13, -36, 11, 38);
      c.beginPath();
      c.roundRect(-29, -45, 58, 11, 3);
      c.fill();
      c.stroke();
      c.restore();
      break;
    }

    case 'mushroom': {
      const s = scale * 0.98;
      drawGroundedShadow(c, 0, 0, 17 * s, 6 * s);
      c.save();
      c.scale(s, s);
      c.fillStyle = '#fff5df';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-5.5, -15, 11, 17, 3);
      c.fill();
      c.stroke();
      c.fillStyle = variant === 0 ? '#eb4b62' : '#9c68eb';
      c.beginPath();
      c.arc(0, -15, 16, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fffaf0';
      c.beginPath();
      c.arc(-5.5, -21, 3, 0, Math.PI * 2);
      c.arc(5.5, -19, 2.5, 0, Math.PI * 2);
      c.arc(0, -25, 2.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
      break;
    }

    case 'crystal_purple':
    case 'crystal_aqua': {
      const s = scale * 1.05;
      drawGroundedShadow(c, 0, 0, 28 * s, 9.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);
      const isPurple = kind === 'crystal_purple';
      const cHi = isPurple ? '#dcb4ff' : '#b2fff8';
      const cMid = isPurple ? '#8e4eeb' : '#32c7c0';
      const cLo = isPurple ? '#4d2099' : '#18787a';
      const shards = [
        { ox: -13, h: 38, w: 10.5, rot: -0.24 },
        { ox: 13, h: 34, w: 9.5, rot: 0.26 },
        { ox: 0, h: 62, w: 14, rot: 0.03 },
      ];
      for (const sh of shards) {
        c.save();
        c.translate(sh.ox, 2);
        c.rotate(sh.rot);
        const g = c.createLinearGradient(-sh.w, -sh.h, sh.w, 0);
        g.addColorStop(0, cHi);
        g.addColorStop(0.5, cMid);
        g.addColorStop(1, cLo);
        c.fillStyle = g;
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-sh.w, 0);
        c.lineTo(-sh.w * 0.72, -sh.h * 0.72);
        c.lineTo(0, -sh.h);
        c.lineTo(sh.w * 0.72, -sh.h * 0.72);
        c.lineTo(sh.w, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(0, -sh.h + 3);
        c.lineTo(-sh.w * 0.22, -4);
        c.stroke();
        c.restore();
      }
      c.restore();
      break;
    }

    case 'lighthouse': {
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 0, 30 * s, 10.5 * s);
      c.save();
      c.scale(s, s);
      c.beginPath();
      c.moveTo(-19, 2);
      c.lineTo(-11.5, -72);
      c.lineTo(11.5, -72);
      c.lineTo(19, 2);
      c.closePath();
      c.fillStyle = '#fffbf0';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#e04156';
      c.fillRect(-22, -59, 44, 15);
      c.fillRect(-22, -30, 44, 15);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.stroke();
      const pulse = 0.8 + Math.sin(t * 3.2) * 0.2;
      const bg = c.createRadialGradient(0, -80, 3, 0, -80, 40 * pulse);
      bg.addColorStop(0, 'rgba(255, 248, 178, 0.94)');
      bg.addColorStop(1, 'rgba(255, 224, 112, 0)');
      c.fillStyle = bg;
      c.beginPath();
      c.arc(0, -80, 40 * pulse, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff5a6';
      c.fillRect(-10.5, -88, 21, 16);
      c.strokeRect(-10.5, -88, 21, 16);
      c.fillStyle = '#d4334b';
      c.beginPath();
      c.arc(0, -88, 13, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
      break;
    }

    case 'palm': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 0, 24 * s, 8 * s);
      c.save();
      c.scale(flip ? -s : s, s);
      c.strokeStyle = INK;
      c.lineWidth = 8.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 2);
      c.quadraticCurveTo(11, -24, 7, -46);
      c.stroke();
      c.strokeStyle = '#c48342';
      c.lineWidth = 4.6;
      c.stroke();
      c.fillStyle = '#58c456';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      for (const ang of [-2.4, -1.6, -0.7, 0.1, 0.85]) {
        c.save();
        c.translate(7, -46);
        c.rotate(ang + Math.sin(t * 1.8 + x) * 0.04);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(15, -11, 29, 2);
        c.quadraticCurveTo(13, 3, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
      c.restore();
      break;
    }

    case 'starfish': {
      c.save();
      c.scale(scale, scale * 0.65);
      c.fillStyle = variant === 0 ? '#f25e4b' : '#ff993b';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 11 : 4.6;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
      break;
    }

    case 'wooden_dock': {
      c.save();
      c.scale(scale, scale);
      c.fillStyle = '#b57842';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      for (const px of [-24, 0, 24]) {
        c.fillRect(px - 3.5, 4, 7, 16);
        c.strokeRect(px - 3.5, 4, 7, 16);
      }
      c.fillStyle = '#d99e62';
      c.beginPath();
      c.roundRect(-34, -8, 68, 16, 4);
      c.fill();
      c.stroke();
      for (let px = -22; px <= 22; px += 11) {
        c.beginPath();
        c.moveTo(px, -8);
        c.lineTo(px, 8);
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'bush': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 20 * s, 7 * s);
      c.save();
      c.scale(s, s);
      const blobs = [
        { x: -10, y: -5, r: 10.5 },
        { x: 10, y: -5, r: 10.5 },
        { x: 0, y: -11.5, r: 12.5 },
        { x: 0, y: -3, r: 10 },
      ];
      c.fillStyle = INK;
      for (const b of blobs) {
        c.beginPath();
        c.arc(b.x, b.y, b.r + 2.4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = variant === 0 ? '#4ca84a' : '#5db852';
      for (const b of blobs) {
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = variant === 0 ? '#7ae06c' : '#94ed78';
      c.beginPath();
      c.arc(-3, -13, 7.5, 0, Math.PI * 2);
      c.arc(-10, -7, 5.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe566';
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      for (const [fx, fy] of [
        [-6, -10],
        [6, -7],
        [1, -15],
      ]) {
        c.beginPath();
        c.arc(fx, fy, 2.4, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'sailboat': {
      const s = scale * 0.98;
      const bob = Math.sin(t * 2.1 + x * 0.02) * 3.8;
      c.save();
      c.translate(0, bob);
      c.scale(flip ? -s : s, s);
      c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(0, 6, 30, 7.5, 0, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#c47238';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-24, -4);
      c.lineTo(26, -4);
      c.lineTo(17, 7);
      c.lineTo(-17, 7);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(0, -45);
      c.stroke();
      c.fillStyle = variant === 0 ? '#fffaf0' : '#ffdf78';
      c.beginPath();
      c.moveTo(2, -43);
      c.quadraticCurveTo(24, -27, 22, -9);
      c.lineTo(2, -9);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#eb4b62';
      c.beginPath();
      c.moveTo(-2, -38);
      c.lineTo(-15, -10);
      c.lineTo(-2, -10);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
      break;
    }
  }
  c.restore();
}

// ============================================================================
// PRE-BAKE ENTIRE ULTRA-DETAILED ISLAND + STATIC RAILS + 215 STATIC PROPS INTO 512×512 TILES!
// ============================================================================
const TILE_WORLD_SIZE = 650; // 4×4 grid = 16 compact crisp tiles covering 2600×2040!
const TILE_SCALE = 0.78;     // 507px per tile — razor crisp AND tiny VRAM footprint!

function paintFullStaticIsland(c: CanvasRenderingContext2D): WindmillSailAnchor[] {
  const patterns = createCraftPatterns(c);
  const rand = mulberry32(20261222);

  // 1. Seamless Vertical Sunlit Cerulean Ocean Backdrop
  const seaG = c.createLinearGradient(0, 0, 0, WORLD_H);
  seaG.addColorStop(0, '#2a90cf');
  seaG.addColorStop(0.45, '#3aa7e0');
  seaG.addColorStop(1, '#4dbcee');
  c.fillStyle = seaG;
  c.fillRect(0, 0, WORLD_W, WORLD_H);

  // Sunlit gentle ocean currents & white wave ripples
  c.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (let row = 0; row < 16; row++) {
    const wy = 90 + row * 124;
    for (let col = 0; col < 11; col++) {
      const wx = 70 + col * 245 + (row % 2) * 115;
      c.beginPath();
      c.moveTo(wx, wy);
      c.quadraticCurveTo(wx + 28, wy - 8, wx + 56, wy);
      c.quadraticCurveTo(wx + 84, wy + 8, wx + 112, wy);
      c.stroke();
    }
  }

  // 2. Grounded Coastal Sea-Rock Islets & Coral Sandbars in Turquoise Shallows!
  for (const isl of COASTAL_ISLETS) {
    // Shallow aqua reef ring around islet
    c.save();
    c.translate(4, 14);
    traceJaggedCoast(c, isl.points, 0.22);
    c.strokeStyle = 'rgba(132, 240, 248, 0.5)';
    c.lineWidth = 30;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();

    // Sea shadow
    c.save();
    c.translate(14, 24);
    traceJaggedCoast(c, isl.points, 0.22);
    c.fillStyle = 'rgba(14, 54, 96, 0.28)';
    c.fill();
    c.restore();

    // 3D extruded islet cliff
    c.save();
    c.translate(0, 14);
    traceJaggedCoast(c, isl.points, 0.22);
    c.fillStyle = isl.sideColor;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.stroke();
    c.restore();

    // Top surface
    traceJaggedCoast(c, isl.points, 0.22);
    c.fillStyle = isl.topColor;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.stroke();

    // Center point for tiny islet decoration
    const cx = isl.points.reduce((a, p) => a + p[0], 0) / isl.points.length;
    const cy = isl.points.reduce((a, p) => a + p[1], 0) / isl.points.length;
    if (isl.hasRock) {
      drawWorldProp(c, { kind: 'cliff_rock', x: cx, y: cy + 4, scale: 0.56, variant: 0, regionStage: 0 }, 0, 0, null);
    } else if (isl.hasPalm) {
      drawWorldProp(c, { kind: 'palm', x: cx, y: cy + 5, scale: 0.65, variant: 0, regionStage: 0 }, 0, 0, null);
    }
  }

  // 3. Bold Diagonal Sunlit Ocean Cast Shadow beneath Main Island (+38, +64)
  c.save();
  c.translate(38, 64);
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.fillStyle = 'rgba(12, 52, 92, 0.34)';
  c.fill();
  c.restore();

  // 4. Multi-Ring Turquoise Coastal Reef Shelf & Sparkling Surf Foam Ring
  c.save();
  c.translate(6, 26);
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.strokeStyle = 'rgba(104, 228, 244, 0.42)';
  c.lineWidth = 76;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = 'rgba(176, 250, 255, 0.65)';
  c.lineWidth = 32;
  c.stroke();
  c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  c.lineWidth = 10;
  c.stroke();
  c.restore();

  // 5. Stratified 3D Vertical Papercraft Sea-Cliff Skirt (+50px depth wall grounded in ocean!)
  for (let step = 50; step >= 6; step -= 7) {
    c.save();
    c.translate(0, step);
    traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
    const ratio = step / 50;
    const cliffG = c.createLinearGradient(0, 140, 0, WORLD_H - 120);
    cliffG.addColorStop(0, ratio > 0.55 ? '#261345' : '#4a2a75');
    cliffG.addColorStop(0.28, ratio > 0.55 ? '#21666e' : '#3a9499');
    cliffG.addColorStop(0.55, ratio > 0.55 ? '#754624' : '#b87a42');
    cliffG.addColorStop(0.82, ratio > 0.55 ? '#576b39' : '#859c57');
    cliffG.addColorStop(1, ratio > 0.55 ? '#9c733a' : '#d6ad67');
    c.fillStyle = cliffG;
    c.fill();
    if (step === 50) {
      c.strokeStyle = INK;
      c.lineWidth = 5.5;
      c.stroke();
    }
    c.restore();
  }

  // Vertical geological cliff fracture striations along lower coastline cliffs!
  c.save();
  c.strokeStyle = 'rgba(43, 22, 62, 0.26)';
  c.lineWidth = 2.4;
  for (let i = 0; i < ISLAND_COASTLINE.length; i++) {
    const [vx, vy] = ISLAND_COASTLINE[i];
    if (vy > 600) {
      c.beginPath();
      c.moveTo(vx, vy + 4);
      c.lineTo(vx, vy + 44);
      c.stroke();
    }
  }
  c.restore();

  // 6. Clip Island Top Surface & Paint Lush Emerald Heartland + 10 Jagged Geological Biomes!
  c.save();
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  const baseG = c.createLinearGradient(0, 1200, 0, 1850);
  baseG.addColorStop(0, '#96de64');
  baseG.addColorStop(0.65, '#68ba4e');
  baseG.addColorStop(1, '#4f9e42');
  c.fillStyle = baseG;
  c.fill();
  c.clip();

  if (patterns.meadowGrain) {
    c.fillStyle = patterns.meadowGrain;
    c.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // Paint all 10 Jagged Non-Oval Geological Biomes with 3D Beveled Papercraft Steps!
  for (const bio of GEOLOGICAL_BIOMES) {
    // Grounded directional drop shadow under biome ledge
    c.save();
    c.translate(6, bio.stepDepth + 3);
    traceJaggedCoast(c, bio.points, 0.22);
    c.fillStyle = 'rgba(34, 16, 52, 0.2)';
    c.fill();
    c.restore();

    // 3D cut-paper cliff bevel rim
    c.save();
    c.translate(0, bio.stepDepth * 0.72);
    traceJaggedCoast(c, bio.points, 0.22);
    c.fillStyle = bio.sideColor;
    c.fill();
    c.restore();

    // Main biome surface gradient + craft grain texture
    c.save();
    traceJaggedCoast(c, bio.points, 0.22);
    const minY = Math.min(...bio.points.map((p) => p[1]));
    const maxY = Math.max(...bio.points.map((p) => p[1]));
    const bg = c.createLinearGradient(0, minY, 0, maxY);
    bg.addColorStop(0, bio.topFill[0]);
    bg.addColorStop(1, bio.topFill[1]);
    c.fillStyle = bg;
    c.fill();

    c.clip();
    if (bio.textureKind === 'meadow' && patterns.meadowGrain) {
      c.fillStyle = patterns.meadowGrain;
      c.fillRect(0, minY, WORLD_W, maxY - minY);
    } else if (bio.textureKind === 'stone' && patterns.stoneSpeckle) {
      c.fillStyle = patterns.stoneSpeckle;
      c.fillRect(0, minY, WORLD_W, maxY - minY);
    } else if (patterns.paperGrain) {
      c.fillStyle = patterns.paperGrain;
      c.fillRect(0, minY, WORLD_W, maxY - minY);
    }

    // Sunlit inner rim bevel
    traceJaggedCoast(c, bio.points, 0.22);
    c.strokeStyle = bio.rimHighlight;
    c.globalAlpha = 0.5;
    c.lineWidth = 8;
    c.stroke();
    c.restore();

    // Crisp geological seam contour
    traceJaggedCoast(c, bio.points, 0.22);
    c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
    c.lineWidth = 2.8;
    c.stroke();
  }

  // 7. Irregular Stepped Papercraft Terraces (Jagged Natural Polygons — ZERO OVALS!)
  const drawSteppedLedge = (
    pts: Array<[number, number]>,
    topCol: string,
    sideCol: string,
    depth = 12,
  ) => {
    c.save();
    c.translate(8, depth + 4);
    traceJaggedCoast(c, pts, 0.22);
    c.fillStyle = 'rgba(30, 14, 48, 0.18)';
    c.fill();
    c.restore();

    c.save();
    c.translate(0, depth);
    traceJaggedCoast(c, pts, 0.22);
    c.fillStyle = sideCol;
    c.fill();
    c.restore();

    traceJaggedCoast(c, pts, 0.22);
    c.fillStyle = topCol;
    c.fill();
    c.strokeStyle = 'rgba(43, 22, 62, 0.28)';
    c.lineWidth = 2.4;
    c.stroke();
  };

  // Carved Castle Royal Terrace under Istana Mainan Dedot (hexagonal/bastion terrace, NOT an oval!)
  drawSteppedLedge(
    [
      [1015, 1650],
      [1085, 1585],
      [1215, 1568],
      [1355, 1585],
      [1425, 1655],
      [1385, 1730],
      [1215, 1758],
      [1055, 1732],
    ],
    '#8ee068',
    '#499142',
    15,
  );

  // Double-stepped Jagged Royal Crystal Summit Terrace under Lord Somnus!
  drawSteppedLedge(
    [
      [1035, 255],
      [1155, 175],
      [1345, 155],
      [1525, 178],
      [1645, 255],
      [1585, 345],
      [1345, 368],
      [1105, 342],
    ],
    '#8f5ed9',
    '#492480',
    16,
  );
  drawSteppedLedge(
    [
      [1135, 250],
      [1235, 196],
      [1345, 185],
      [1455, 198],
      [1535, 255],
      [1475, 315],
      [1335, 326],
      [1195, 312],
    ],
    '#a678f0',
    '#5e339e',
    12,
  );

  // 8. Intricate Cobblestone Village Lanes & Meadow Footpaths (Zero per-frame cost!)
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(235, 214, 172, 0.85)';
  c.lineWidth = 14;
  c.beginPath();
  c.moveTo(545, 1500);
  c.quadraticCurveTo(635, 1485, 735, 1455);
  c.moveTo(1180, 1375);
  c.quadraticCurveTo(1235, 1415, 1310, 1455);
  c.moveTo(1920, 1435);
  c.quadraticCurveTo(1825, 1415, 1755, 1385);
  c.stroke();
  c.strokeStyle = 'rgba(150, 118, 82, 0.45)';
  c.lineWidth = 2;
  c.setLineDash([6, 8]);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  // 9. Rushing Western Cliff Waterfall + Emerald Valley River + Crystal Canyon River!
  // 9A. Western Cliff Waterfall & Emerald Plunge Pool
  c.save();
  // Plunge pool sandy bank + bright aqua basin
  c.fillStyle = '#dec992';
  c.beginPath();
  c.ellipse(575, 1300, 82, 46, -0.18, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4ad1f5';
  c.strokeStyle = '#d8fbff';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(575, 1300, 66, 35, -0.18, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Winding Emerald Valley River flowing to the Eastern Cove!
  c.lineCap = 'round';
  c.strokeStyle = '#dec994';
  c.lineWidth = 60;
  c.beginPath();
  c.moveTo(615, 1310);
  c.bezierCurveTo(885, 1510, 1085, 1485, 1245, 1470);
  c.bezierCurveTo(1485, 1445, 1710, 1525, 2130, 1380);
  c.stroke();
  c.strokeStyle = '#4ac8f2';
  c.lineWidth = 42;
  c.stroke();
  c.strokeStyle = 'rgba(255, 255, 255, 0.56)';
  c.lineWidth = 4.5;
  c.setLineDash([20, 22]);
  c.stroke();
  c.setLineDash([]);

  // White foaming waterfall tumbling down cliff rock into the plunge pool!
  c.fillStyle = '#e8fbff';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(512, 1235, 30, 56, 8);
  c.fill();
  c.stroke();
  c.strokeStyle = '#62d8f8';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(522, 1242);
  c.lineTo(522, 1284);
  c.moveTo(532, 1246);
  c.lineTo(532, 1286);
  c.stroke();
  // Splash foam puffs at base of waterfall
  c.fillStyle = '#ffffff';
  for (const [fx, fy, fr] of [
    [515, 1290, 9],
    [528, 1294, 11],
    [542, 1289, 8.5],
  ]) {
    c.beginPath();
    c.arc(fx, fy, fr, 0, Math.PI * 2);
    c.fill();
  }

  // Oasis pool in SE Clover Orchard
  c.fillStyle = '#4ac8f2';
  c.strokeStyle = '#e0fbff';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(1585, 1500, 58, 30, 0.14, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();

  // 9B. Deep Turquoise Crystal Canyon River under Grand Stone Viaduct (Between Stage 3 & 4!)
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = '#b4ece4';
  c.lineWidth = 86;
  c.beginPath();
  c.moveTo(420, 565);
  c.bezierCurveTo(840, 675, 1680, 585, 2195, 625);
  c.stroke();
  c.strokeStyle = '#30c7cf';
  c.lineWidth = 62;
  c.stroke();
  c.strokeStyle = 'rgba(255, 255, 255, 0.56)';
  c.lineWidth = 5;
  c.setLineDash([24, 24]);
  c.stroke();
  c.setLineDash([]);

  // Coral Lagoon Bay beside NW Lighthouse
  c.fillStyle = '#30c7cf';
  c.strokeStyle = '#e4fffb';
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(725, 495, 102, 54, -0.15, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Frozen Alpine Glacier Pond in NW Snow Mountains
  c.fillStyle = '#8ce2ff';
  c.strokeStyle = '#ffffff';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(565, 845, 56, 28, 0.18, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();

  // 10. Subtle Hand-Crafted Micro Grass Tufts, Sand Pebbles & Fallen Autumn Leaves
  c.save();
  for (let i = 0; i < 140; i++) {
    const gx = 320 + rand() * 1960;
    const gy = 280 + rand() * 1480;
    if (gy > 1250 && gy < 1640) {
      // Grass blade tuft
      c.strokeStyle = 'rgba(42, 108, 44, 0.32)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(gx, gy);
      c.lineTo(gx - 4, gy - 7);
      c.moveTo(gx, gy);
      c.lineTo(gx + 4, gy - 6);
      c.stroke();
    } else if (gy > 650 && gy < 920 && gx > 980 && gx < 1660) {
      // Tiny autumn leaf dot
      c.fillStyle = i % 2 === 0 ? 'rgba(220, 74, 38, 0.45)' : 'rgba(255, 190, 56, 0.52)';
      c.beginPath();
      c.ellipse(gx, gy, 4.5, 2.4, rand() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();

  if (patterns.paperGrain) {
    c.fillStyle = patterns.paperGrain;
    c.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  c.restore(); // end island clip

  // Crisp outer ink coastline rim framing the entire island
  traceJaggedCoast(c, ISLAND_COASTLINE, 0.2);
  c.strokeStyle = INK;
  c.lineWidth = 5.2;
  c.stroke();

  // 11. PRE-BAKE ALL 24 STATIC PLANAR RAILWAY TRACKS & TURNTABLE SWITCHES (0.0 ms/frame!!)
  for (const tr of PLANAR_TRACKS) {
    drawSingleTrack(c, tr, 'static', 0);
  }
  for (const jp of Object.values(RAILWAY_JUNCTIONS)) {
    c.save();
    c.translate(jp.x, jp.y);
    c.fillStyle = '#e8c484';
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(0, 0, 17, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffdf75';
    c.beginPath();
    c.arc(0, 0, 7.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // 12. PRE-BAKE ALL 220+ STATIC Y-SORTED 2.5D PROPS + WINDMILL TOWERS ONTO THE ISLAND (0.0 ms/frame!!)
  const windmillHubs: WindmillSailAnchor[] = [];
  const staticProps = WORLD_PROPS.filter((p) => !ANIMATED_PROP_KINDS.has(p.kind)).sort(
    (a, b) => a.y - b.y,
  );
  for (const prop of staticProps) {
    if (prop.kind === 'windmill') {
      c.save();
      c.translate(prop.x, prop.y);
      drawGroundedShadow(c, 0, 0, 32 * prop.scale, 11 * prop.scale);
      const hub = drawWoodenWindmillBase(c, 0, 0, prop.scale * 0.82, patterns.woodGrain);
      c.restore();
      windmillHubs.push({
        x: prop.x,
        y: prop.y,
        hubX: prop.x + hub.hubX,
        hubY: prop.y + hub.hubY,
        scale: prop.scale * 0.82,
        regionStage: prop.regionStage,
      });
    } else {
      drawWorldProp(c, prop, 0, 0, patterns.woodGrain);
    }
  }
  return windmillHubs;
}

/**
 * Bake the rich static island ONCE and slice it cleanly into compact `650×650` world tiles
 * (only 4×4 = 16 small canvases -> blits visible viewport in <0.4 ms/frame on ANY laptop!).
 */
function buildTiledWorldBoard(): { tiles: WorldTile[]; windmillHubs: WindmillSailAnchor[] } {
  const fullW = Math.round(WORLD_W * TILE_SCALE);
  const fullH = Math.round(WORLD_H * TILE_SCALE);
  const master = document.createElement('canvas');
  master.width = fullW;
  master.height = fullH;
  const mc = master.getContext('2d')!;
  mc.scale(TILE_SCALE, TILE_SCALE);
  const windmillHubs = paintFullStaticIsland(mc);

  const tiles: WorldTile[] = [];
  for (let wy = 0; wy < WORLD_H; wy += TILE_WORLD_SIZE) {
    const wh = Math.min(TILE_WORLD_SIZE, WORLD_H - wy);
    for (let wx = 0; wx < WORLD_W; wx += TILE_WORLD_SIZE) {
      const ww = Math.min(TILE_WORLD_SIZE, WORLD_W - wx);
      const tc = document.createElement('canvas');
      tc.width = Math.max(1, Math.ceil(ww * TILE_SCALE));
      tc.height = Math.max(1, Math.ceil(wh * TILE_SCALE));
      const tCtx = tc.getContext('2d')!;
      tCtx.drawImage(
        master,
        Math.floor(wx * TILE_SCALE),
        Math.floor(wy * TILE_SCALE),
        tc.width,
        tc.height,
        0,
        0,
        tc.width,
        tc.height,
      );
      tiles.push({ wx, wy, ww, wh, canvas: tc });
    }
  }
  // Free temporary master canvas immediately so RAM stays tiny!
  master.width = 1;
  master.height = 1;
  return { tiles, windmillHubs };
}

// ============================================================================
// DYNAMIC FOREGROUND HERO ARCHITECTURE: ISTANA MAINAN DEDOT, STATIONS & TRAIN
// ============================================================================

function drawToyboxHomeCastle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  tiltX: number,
  hovered: boolean,
  selected: boolean,
): void {
  c.save();
  c.translate(x, y);
  c.transform(1, 0, tiltX * 0.035, 1, 0, 0);

  const pulse = hovered || selected ? 1.05 : 1;
  c.scale(pulse, pulse);

  if (hovered || selected) {
    const hg = c.createRadialGradient(0, -44, 22, 0, -44, 142);
    hg.addColorStop(0, 'rgba(255, 224, 96, 0.92)');
    hg.addColorStop(1, 'rgba(255, 224, 96, 0)');
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, -44, 142, 0, Math.PI * 2);
    c.fill();
  }

  drawGroundedShadow(c, 0, 12, 108, 32);
  c.fillStyle = '#f6e8cc';
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.beginPath();
  c.ellipse(0, 6, 98, 31, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Flanking Storybook Turrets + Fluttering Golden Pennants
  for (const side of [-1, 1]) {
    const tx = side * 58;
    const wallG = c.createLinearGradient(tx - 19, -82, tx + 19, 4);
    wallG.addColorStop(0, '#fffaf0');
    wallG.addColorStop(0.65, '#ebd6b0');
    wallG.addColorStop(1, '#c9a472');
    c.fillStyle = wallG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.roundRect(tx - 19, -80, 38, 82, 5);
    c.fill();
    c.stroke();

    c.fillStyle = '#ffdf75';
    c.beginPath();
    c.roundRect(tx - 6.5, -58, 13, 19, [6.5, 6.5, 2, 2]);
    c.fill();
    c.stroke();

    const roofG = c.createLinearGradient(tx - 26, -122, tx + 26, -76);
    roofG.addColorStop(0, '#f25c6e');
    roofG.addColorStop(1, '#a81c36');
    c.fillStyle = roofG;
    c.beginPath();
    c.moveTo(tx - 26, -78);
    c.lineTo(tx, -122);
    c.lineTo(tx + 26, -78);
    c.closePath();
    c.fill();
    c.stroke();

    const wave = Math.sin(t * 4.5 + side) * 3.2;
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.moveTo(tx, -122);
    c.lineTo(tx, -140);
    c.lineTo(tx + 21, -133 + wave);
    c.lineTo(tx, -126);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Central Royal Keep Wall & Battlements
  const keepG = c.createLinearGradient(-48, -96, 48, 6);
  keepG.addColorStop(0, '#fffdf7');
  keepG.addColorStop(0.6, '#f0dfc0');
  keepG.addColorStop(1, '#cfa974');
  c.fillStyle = keepG;
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.beginPath();
  c.roundRect(-48, -94, 96, 98, 6);
  c.fill();
  c.stroke();

  // Central Tall Royal Indigo Spire Dome + Golden Crown Finial
  const spireG = c.createLinearGradient(-38, -156, 38, -92);
  spireG.addColorStop(0, '#7245c4');
  spireG.addColorStop(1, '#311761');
  c.fillStyle = spireG;
  c.beginPath();
  c.moveTo(-40, -92);
  c.quadraticCurveTo(0, -158, 0, -160);
  c.quadraticCurveTo(0, -158, 40, -92);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.moveTo(-12, -158);
  c.lineTo(-15, -172);
  c.lineTo(-5.5, -165);
  c.lineTo(0, -176);
  c.lineTo(5.5, -165);
  c.lineTo(15, -172);
  c.lineTo(12, -158);
  c.closePath();
  c.fill();
  c.stroke();

  // Grand Arched Gate & Golden Station Clock
  c.fillStyle = '#2b163e';
  c.beginPath();
  c.moveTo(-22, 4);
  c.lineTo(-22, -31);
  c.arc(0, -31, 22, Math.PI, 0);
  c.lineTo(22, 4);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffdf78';
  c.beginPath();
  c.arc(0, -66, 14, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(0, -66);
  c.lineTo(0, -74);
  c.moveTo(0, -66);
  c.lineTo(7, -63);
  c.stroke();

  c.restore();
}

function drawWorldStation(
  c: CanvasRenderingContext2D,
  spec: WorldStationSpec,
  node: MapNodeData,
  t: number,
  tiltX: number,
  hovered: boolean,
  selected: boolean,
  status: 'selectable' | 'cleared' | 'skipped' | 'locked',
  labelAlpha = 1,
): void {
  const theme = FLOOR_THEMES[node.stage] ?? FLOOR_THEMES[1];
  const isBoss = node.node_type === 'boss';
  const platRx = isBoss ? 76 : 53;
  const platRy = isBoss ? 28 : 21;

  c.save();
  c.translate(spec.x, spec.y);

  // 1. Radiant Backlight Aura for Selectable / Hovered Station
  if (status === 'selectable' || hovered || selected) {
    const pulse = 1 + Math.sin(t * 3.4) * 0.08;
    const rad = (isBoss ? 118 : 88) * pulse;
    const hg = c.createRadialGradient(0, -10, 12, 0, -10, rad);
    hg.addColorStop(
      0,
      status === 'selectable' ? 'rgba(255, 224, 96, 0.88)' : 'rgba(255, 242, 178, 0.68)',
    );
    hg.addColorStop(0.55, theme.glowRgba);
    hg.addColorStop(1, 'rgba(255, 224, 96, 0)');
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, -10, rad, 0, Math.PI * 2);
    c.fill();
  }

  // 2. 3D Extruded Papercraft Circular Station Platform
  drawGroundedShadow(c, 0, 9, platRx + 8, platRy + 5);

  c.fillStyle = status === 'cleared' ? '#2c8c6c' : status === 'skipped' ? '#7a5c5e' : theme.badgeBg;
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.beginPath();
  c.ellipse(0, 8, platRx, platRy, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  const topG = c.createRadialGradient(-12, -7, 4, 0, 0, platRx);
  topG.addColorStop(0, '#ffffff');
  topG.addColorStop(0.7, status === 'skipped' ? '#e8d8d6' : '#fff5df');
  topG.addColorStop(1, status === 'cleared' ? '#a6f2d4' : '#e8cfa6');
  c.fillStyle = topG;
  c.beginPath();
  c.ellipse(0, 0, platRx, platRy, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = status === 'selectable' ? '#e6981c' : theme.trimColor;
  c.lineWidth = 2.4;
  c.setLineDash([6, 5]);
  c.beginPath();
  c.ellipse(0, 0, platRx - 7, platRy - 4, 0, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);

  // 3. Bespoke Papercraft Mini-Architecture Behind Platform
  c.save();
  c.transform(1, 0, tiltX * 0.04, 1, 0, 0);
  const popScale = hovered || selected ? 1.09 : 1.0;
  c.scale(popScale, popScale);

  if (isBoss) {
    c.strokeStyle = INK;
    c.lineWidth = 3;
    for (const sx of [-56, 56]) {
      c.fillStyle = '#4f2c8c';
      c.fillRect(sx - 13, -96, 26, 78);
      c.strokeRect(sx - 13, -96, 26, 78);
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.moveTo(sx - 18, -96);
      c.lineTo(sx, -134);
      c.lineTo(sx + 18, -96);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.save();
    c.translate(0, -74);
    c.rotate(t * 0.35);
    c.strokeStyle = '#ffdf75';
    c.lineWidth = 3.5;
    c.setLineDash([12, 7]);
    c.beginPath();
    c.arc(0, 0, 64, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();
  } else {
    const roofCol =
      status === 'cleared' ? '#39b88a' : status === 'skipped' ? '#9e7c80' : theme.badgeBg;
    c.fillStyle = '#8a5228';
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.fillRect(-33, -52, 6.5, 44);
    c.strokeRect(-33, -52, 6.5, 44);
    c.fillRect(26.5, -52, 6.5, 44);
    c.strokeRect(26.5, -52, 6.5, 44);
    c.fillStyle = roofCol;
    c.beginPath();
    c.moveTo(-42, -50);
    c.lineTo(-31, -70);
    c.lineTo(31, -70);
    c.lineTo(42, -50);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fff5d6';
    for (let ax = -28; ax <= 20; ax += 15) {
      c.fillRect(ax, -64, 6.5, 13);
    }
  }

  // 4. Animated Chibi Boss Guardian Standing on Platform
  c.save();
  if (status === 'skipped') c.globalAlpha = 0.62;
  drawChibiGuardian(c, node.enemy_id, 0, isBoss ? -48 : -32, isBoss ? 1.66 : 1.18, {
    time: t + node.stage,
    hovered: hovered || status === 'selectable',
    selected,
    cleared: node.cleared,
    locked: status === 'locked' || status === 'skipped',
    facing: spec.x < 1300 ? 1 : -1,
  });
  c.restore();

  // 5. Distinct Status Icon Badge (`▶` Ready, `✓` Cleared, `✕` Off-Branch Skipped, `🔒` Locked)
  const badgeX = isBoss ? 56 : 38;
  const badgeY = isBoss ? -92 : -70;
  c.save();
  c.translate(badgeX, badgeY);
  if (status === 'selectable') {
    const bob = Math.sin(t * 4.5) * 4.5;
    c.translate(0, bob);
    c.fillStyle = '#eb3b54';
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(0, 0, 16, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff7d4';
    c.beginPath();
    c.moveTo(-4.5, -6.5);
    c.lineTo(7.5, 0);
    c.lineTo(-4.5, 6.5);
    c.closePath();
    c.fill();
  } else if (status === 'cleared') {
    c.fillStyle = '#48db9e';
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(0, 0, 15, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-5.5, 0);
    c.lineTo(-1, 5);
    c.lineTo(6.5, -5);
    c.stroke();
  } else if (status === 'skipped') {
    c.fillStyle = '#ff9848';
    c.strokeStyle = INK;
    c.lineWidth = 2.7;
    c.beginPath();
    c.arc(0, 0, 15.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#9e192d';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-6.5, -6.5);
    c.lineTo(6.5, 6.5);
    c.moveTo(6.5, -6.5);
    c.lineTo(-6.5, 6.5);
    c.stroke();
  } else {
    c.fillStyle = '#f2e0ba';
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, 0, 14.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, -3.5, 4.5, Math.PI, 0);
    c.stroke();
    c.fillStyle = '#d48d28';
    c.beginPath();
    c.roundRect(-6, -2.5, 12, 9, 2);
    c.fill();
    c.stroke();
  }
  c.restore();

  c.restore();

  // 6. Crisp Compact Storybook Station Nameplate (smoothly hidden under dense cloud fog!)
  if (labelAlpha > 0.04) {
    const lore = getGuardianLore(node.enemy_id);
    const labelText = isBoss ? `♛ ${lore.codename}` : lore.codename;
    c.save();
    c.globalAlpha *= labelAlpha;
    c.font = `700 ${isBoss ? 16 : 14}px "Fredoka", sans-serif`;
    const tw = c.measureText(labelText).width;
    const pillW = tw + 24;
    const pillH = isBoss ? 29 : 25;
    const py = platRy + 12;

    c.fillStyle = hovered || selected ? '#fff5c4' : '#fffdf7';
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.roundRect(-pillW * 0.5, py, pillW, pillH, 999);
    c.fill();
    c.stroke();

    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(labelText, 0, py + pillH * 0.52);
    c.restore();
  }

  c.restore();
}

function drawMapDedotLocomotive(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  departing: boolean,
  t: number,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle + Math.PI / 2);

  const chug = departing ? Math.sin(t * 28) * 1.6 : Math.sin(t * 4.5) * 0.5;
  c.translate(0, chug);

  const haloR = departing ? 58 : 48 + Math.sin(t * 3.5) * 5;
  const hg = c.createRadialGradient(0, 6, 8, 0, 6, haloR);
  hg.addColorStop(0, 'rgba(255, 234, 118, 0.72)');
  hg.addColorStop(1, 'rgba(255, 234, 118, 0)');
  c.fillStyle = hg;
  c.beginPath();
  c.arc(0, 6, haloR, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = 'rgba(34, 16, 52, 0.38)';
  c.beginPath();
  c.ellipse(5, 14, 22, 46, 0, 0, Math.PI * 2);
  c.fill();

  const beam = c.createRadialGradient(0, -38, 3, 0, -68, 56);
  beam.addColorStop(0, departing ? 'rgba(255, 250, 178, 0.94)' : 'rgba(255, 246, 184, 0.72)');
  beam.addColorStop(1, 'rgba(255, 224, 110, 0)');
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(-8, -28);
  c.lineTo(-34, -88);
  c.lineTo(34, -88);
  c.lineTo(8, -28);
  c.closePath();
  c.fill();

  // Royal Indigo-and-Gold Star-Coal Tender Car
  c.fillStyle = '#4e2f8f';
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(-14, 30, 28, 28, 5);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.fillRect(-14, 41, 28, 4);
  c.fillStyle = '#291a3d';
  c.beginPath();
  c.arc(-4, 38, 4.5, 0, Math.PI * 2);
  c.arc(4, 39, 4.5, 0, Math.PI * 2);
  c.arc(0, 48, 5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(0, 25);
  c.lineTo(0, 32);
  c.stroke();

  // Brass cowcatcher prow
  c.fillStyle = '#ffcf56';
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-14, -24);
  c.lineTo(0, -40);
  c.lineTo(14, -24);
  c.closePath();
  c.fill();
  c.stroke();

  // Lacquered crimson iron boiler
  const bG = c.createLinearGradient(-16, 0, 16, 0);
  bG.addColorStop(0, '#ff7888');
  bG.addColorStop(0.5, '#d4243e');
  bG.addColorStop(1, '#851326');
  c.fillStyle = bG;
  c.beginPath();
  c.roundRect(-15.5, -26, 31, 46, 9);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.fillRect(-15.5, -16, 31, 4);
  c.fillRect(-15.5, -4, 31, 4);

  // Carved walnut engineer cab
  c.fillStyle = '#995724';
  c.beginPath();
  c.roundRect(-17.5, 4, 35, 24, 6);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffdf78';
  c.beginPath();
  c.roundRect(-11.5, 9, 23, 13, 3.5);
  c.fill();
  c.stroke();

  // Smokestack & brass dome
  c.fillStyle = '#2d253d';
  c.beginPath();
  c.arc(0, -17, 7, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(0, -17, 3.4, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

interface StationStamp {
  canvas: HTMLCanvasElement;
  anchorX: number;
  anchorY: number;
  w: number;
  h: number;
}

export class PapercraftMapRenderer {
  private readonly tiles: WorldTile[];
  private readonly windmillHubs: WindmillSailAnchor[];
  private readonly animatedProps: WorldProp[];
  private readonly stationStamps = new Map<string, StationStamp>();
  private readonly steam: MapSteamPuff[] = [];
  private steamAcc = 0;
  private cloudOpacity = 1;
  private cloudInitialized = false;

  constructor(_ctx: CanvasRenderingContext2D) {
    const baked = buildTiledWorldBoard();
    this.tiles = baked.tiles;
    this.windmillHubs = baked.windmillHubs;
    this.animatedProps = WORLD_PROPS.filter((p) => ANIMATED_PROP_KINDS.has(p.kind));
  }

  /**
   * Cache non-hovered locked/cleared/skipped stations onto small crisp offscreen stamps
   * so full-continent zoom (showing all 11 stations at once) stays locked at 60 FPS!
   * Active/selectable/hovered/selected stations always render live at 60 FPS!
   */
  private getOrBuildStationStamp(
    spec: WorldStationSpec,
    node: MapNodeData,
    status: 'cleared' | 'skipped' | 'locked',
  ): StationStamp {
    const key = `${node.node_id}_${status}`;
    let stamp = this.stationStamps.get(key);
    if (!stamp) {
      const isBoss = node.node_type === 'boss';
      const w = isBoss ? 240 : 200;
      const h = isBoss ? 250 : 196;
      const anchorX = w * 0.5;
      const anchorY = isBoss ? 170 : 124;
      const res = 1.25;
      const cv = document.createElement('canvas');
      cv.width = Math.round(w * res);
      cv.height = Math.round(h * res);
      const sc = cv.getContext('2d')!;
      sc.scale(res, res);
      drawWorldStation(
        sc,
        { ...spec, x: anchorX, y: anchorY },
        node,
        node.stage * 1.1,
        0,
        false,
        false,
        status,
        1,
      );
      stamp = { canvas: cv, anchorX, anchorY, w, h };
      this.stationStamps.set(key, stamp);
    }
    return stamp;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: MapRenderState,
    elapsed: number,
    dt: number,
  ): void {
    const { map, selectedId, hoveredId, cloudFogEnabled, departure, camera, pointerNormX } = state;

    const targetFog = cloudFogEnabled ? 1 : 0;
    if (!this.cloudInitialized) {
      this.cloudOpacity = targetFog;
      this.cloudInitialized = true;
    } else {
      this.cloudOpacity += (targetFog - this.cloudOpacity) * Math.min(1, dt * 7.5);
    }

    const activeStage =
      map.nodes.find((n) => n.selectable)?.stage ?? (map.is_run_victory ? 6 : 1);
    const parkedStationId = map.last_cleared_node_id ?? HOME_NODE_ID;

    // Identify ONLY active/highlighted or cleared railway tracks to overlay vibrantly on top of pre-baked static tracks!
    const highlightedTracks: CubicTrack[] = [];
    const clearedTracks: CubicTrack[] = [];
    const hiSet = new Set<string>();
    const clSet = new Set<string>();

    if (departure) {
      for (const tr of departure.route) {
        if (!hiSet.has(tr.id)) {
          hiSet.add(tr.id);
          highlightedTracks.push(tr);
        }
      }
    } else {
      const inspectId = hoveredId ?? selectedId;
      const inspectNode = map.nodes.find((n) => n.node_id === inspectId);
      if (inspectNode?.selectable) {
        for (const tr of getExactTrainRoute(parkedStationId, inspectNode.node_id)) {
          if (!hiSet.has(tr.id)) {
            hiSet.add(tr.id);
            highlightedTracks.push(tr);
          }
        }
      }
      for (const n of map.nodes) {
        if (n.selectable) {
          for (const tr of getExactTrainRoute(parkedStationId, n.node_id)) {
            if (!hiSet.has(tr.id)) {
              hiSet.add(tr.id);
              highlightedTracks.push(tr);
            }
          }
        }
        if (n.cleared) {
          for (const tr of getExactTrainRoute(HOME_NODE_ID, n.node_id)) {
            if (!clSet.has(tr.id)) {
              clSet.add(tr.id);
              clearedTracks.push(tr);
            }
          }
          for (const nextId of n.next_nodes) {
            const dst = map.nodes.find((x) => x.node_id === nextId);
            if (dst?.cleared) {
              for (const tr of getExactTrainRoute(n.node_id, dst.node_id)) {
                if (!clSet.has(tr.id)) {
                  clSet.add(tr.id);
                  clearedTracks.push(tr);
                }
              }
            }
          }
        }
      }
    }

    // 1. Seamless Infinite Sunlit Ocean Gradient Backdrop (ZERO vertical edge seams at any zoom!)
    ctx.save();
    const topScreenY = viewH * 0.5 + (0 - camera.y) * camera.zoom;
    const botScreenY = viewH * 0.5 + (WORLD_H - camera.y) * camera.zoom;
    const outerSeaG = ctx.createLinearGradient(0, topScreenY, 0, botScreenY);
    outerSeaG.addColorStop(0, '#2a90cf');
    outerSeaG.addColorStop(0.45, '#3aa7e0');
    outerSeaG.addColorStop(1, '#4dbcee');
    ctx.fillStyle = outerSeaG;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Visible world bounds for aggressive frustum culling!
    const halfW = (viewW * 0.5) / camera.zoom + 160;
    const halfH = (viewH * 0.5) / camera.zoom + 180;
    const minX = camera.x - halfW;
    const maxX = camera.x + halfW;
    const minY = camera.y - halfH;
    const maxY = camera.y + halfH;

    // 2. BLIT ONLY VISIBLE PRE-BAKED 512×512 ISLAND TILES (~0.4 ms total!)
    for (const tile of this.tiles) {
      if (
        tile.wx + tile.ww < minX ||
        tile.wx > maxX ||
        tile.wy + tile.wh < minY ||
        tile.wy > maxY
      ) {
        continue;
      }
      ctx.drawImage(tile.canvas, tile.wx, tile.wy, tile.ww + 1.5, tile.wh + 1.5);
    }

    // 3. OVERLAY ONLY CLEARED & ACTIVE HIGHLIGHTED TRACKS (1–4 tracks instead of 24 -> 10× faster!)
    for (const tr of clearedTracks) {
      drawSingleTrack(ctx, tr, 'cleared', elapsed);
    }
    for (const tr of highlightedTracks) {
      drawSingleTrack(ctx, tr, 'highlighted', elapsed);
    }

    // Re-stamp brass turntable switch caps on active junctions
    for (const [jId, jp] of Object.entries(RAILWAY_JUNCTIONS)) {
      if (jp.x < minX || jp.x > maxX || jp.y < minY || jp.y > maxY) continue;
      const jStage = jId === 'j01' ? 1 : jId.startsWith('j23') ? 3 : 4;
      if (jStage > activeStage && this.cloudOpacity > 0.78) continue;
      ctx.save();
      ctx.translate(jp.x, jp.y);
      ctx.fillStyle = '#e8c484';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdf75';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. COMPUTE EXACT ON-RAIL POSITION OF `DEDOT EXPRESS` LOCOMOTIVE
    let trainX = RAILWAY_JUNCTIONS.j01.x;
    let trainY = RAILWAY_JUNCTIONS.j01.y + 30;
    let trainAng = -Math.PI / 2;

    if (departure && departure.route.length > 0) {
      const segs = departure.route;
      const scaled = Math.min(0.9999, Math.max(0, departure.progress)) * segs.length;
      const segIdx = Math.min(segs.length - 1, Math.floor(scaled));
      const pose = evalTrack(segs[segIdx], scaled - segIdx);
      trainX = pose.x;
      trainY = pose.y;
      trainAng = Math.atan2(pose.ty, pose.tx);
    } else {
      const firstReachable = map.nodes.find((n) => n.selectable);
      const parkRoute = firstReachable
        ? getExactTrainRoute(parkedStationId, firstReachable.node_id)
        : [];
      if (parkRoute.length > 0) {
        const tPark = parkedStationId === HOME_NODE_ID ? 0.68 : 0.22;
        const pose = evalTrack(parkRoute[0], tPark);
        trainX = pose.x;
        trainY = pose.y;
        trainAng = Math.atan2(pose.ty, pose.tx);
      } else {
        const pSpec = WORLD_STATIONS[parkedStationId] ?? WORLD_STATIONS[HOME_NODE_ID];
        trainX = pSpec.x + 88;
        trainY = pSpec.y - 24;
        trainAng = -Math.PI / 2;
      }
    }

    // Emit lightweight steam puffs
    this.steamAcc += dt;
    const steamRate = departure ? 0.06 : 0.26;
    if (this.steamAcc >= steamRate) {
      this.steamAcc = 0;
      this.steam.push({
        x: trainX + (Math.random() - 0.5) * 6,
        y: trainY - 12,
        r: departure ? 6 + Math.random() * 3.5 : 4.5 + Math.random() * 2,
        vx: (Math.random() - 0.5) * 14,
        vy: -(24 + Math.random() * 14),
        life: 0,
        maxLife: departure ? 1.15 : 0.95,
      });
    }

    // 5. Y-SORTED DYNAMIC ENTITIES ONLY (~22 animated props + Castle + visible Stations + Train!)
    type DrawItem = { sortY: number; draw: () => void };
    const queue: DrawItem[] = [];

    for (const prop of this.animatedProps) {
      if (prop.x < minX || prop.x > maxX || prop.y < minY || prop.y > maxY) continue;
      if (prop.regionStage > activeStage && this.cloudOpacity > 0.85) continue;
      queue.push({
        sortY: prop.y,
        draw: () => drawWorldProp(ctx, prop, elapsed, pointerNormX, null),
      });
    }

    // Live rotating 4-blade windmill sails ONLY (static wood towers pre-baked on tiles — ZERO CanvasPattern stall!)
    for (const wm of this.windmillHubs) {
      if (wm.x < minX || wm.x > maxX || wm.y < minY || wm.y > maxY) continue;
      if (wm.regionStage > activeStage && this.cloudOpacity > 0.85) continue;
      queue.push({
        sortY: wm.y + 4,
        draw: () => drawWoodenWindmillSails(ctx, wm.hubX, wm.hubY, wm.scale, elapsed * 0.58 + wm.x * 0.01),
      });
    }

    const homeSpec = WORLD_STATIONS[HOME_NODE_ID];
    if (
      homeSpec.x >= minX - 120 &&
      homeSpec.x <= maxX + 120 &&
      homeSpec.y >= minY - 180 &&
      homeSpec.y <= maxY + 120
    ) {
      queue.push({
        sortY: homeSpec.y,
        draw: () => {
          drawToyboxHomeCastle(
            ctx,
            homeSpec.x,
            homeSpec.y,
            elapsed,
            pointerNormX,
            hoveredId === HOME_NODE_ID,
            selectedId === HOME_NODE_ID,
          );
          ctx.save();
          ctx.translate(homeSpec.x, homeSpec.y + 44);
          ctx.font = '700 15px "Fredoka", sans-serif';
          const txt = '🏰 Istana Mainan Dedot';
          const wPill = ctx.measureText(txt).width + 26;
          ctx.fillStyle =
            hoveredId === HOME_NODE_ID || selectedId === HOME_NODE_ID ? '#fff4b8' : '#4b2d7d';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-wPill * 0.5, 0, wPill, 29, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle =
            hoveredId === HOME_NODE_ID || selectedId === HOME_NODE_ID ? INK : '#fff8dc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, 0, 15);
          ctx.restore();
        },
      });
    }

    for (const node of map.nodes) {
      const spec = WORLD_STATIONS[node.node_id];
      if (!spec) continue;
      if (spec.x < minX - 100 || spec.x > maxX + 100 || spec.y < minY - 150 || spec.y > maxY + 120) {
        continue;
      }
      // Completely skip stations deeply veiled by cloud fog (0 CPU cost!)
      if (node.stage > activeStage && this.cloudOpacity > 0.92) continue;

      const status: 'selectable' | 'cleared' | 'skipped' | 'locked' = node.cleared
        ? 'cleared'
        : node.selectable
          ? 'selectable'
          : node.skipped
            ? 'skipped'
            : 'locked';
      const labelAlpha = node.stage > activeStage ? Math.max(0, 1 - this.cloudOpacity * 1.2) : 1;

      const isLiveStation =
        status === 'selectable' ||
        hoveredId === node.node_id ||
        selectedId === node.node_id ||
        labelAlpha < 0.99;

      if (isLiveStation) {
        queue.push({
          sortY: spec.y,
          draw: () =>
            drawWorldStation(
              ctx,
              spec,
              node,
              elapsed,
              pointerNormX,
              hoveredId === node.node_id,
              selectedId === node.node_id,
              status,
              labelAlpha,
            ),
        });
      } else {
        const stamp = this.getOrBuildStationStamp(spec, node, status);
        queue.push({
          sortY: spec.y,
          draw: () => {
            ctx.drawImage(
              stamp.canvas,
              spec.x - stamp.anchorX,
              spec.y - stamp.anchorY,
              stamp.w,
              stamp.h,
            );
          },
        });
      }
    }

    queue.push({
      sortY: trainY + 14,
      draw: () => drawMapDedotLocomotive(ctx, trainX, trainY, trainAng, Boolean(departure), elapsed),
    });

    queue.sort((a, b) => a.sortY - b.sortY);
    for (const item of queue) item.draw();

    // 6. LIGHTWEIGHT LOCOMOTIVE STEAM PUFFS
    for (let i = this.steam.length - 1; i >= 0; i--) {
      const p = this.steam[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.steam.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 11 * dt;
      const alpha = (1 - p.life / p.maxLife) * 0.85;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 7. CARTOGRAPHIC REGION RIBBONS IN OPEN COASTAL BAYS (ZERO OVERLAP!)
    for (const reg of BIOME_REGIONS) {
      if (reg.stage === 0) continue;
      if (reg.stage > activeStage && this.cloudOpacity > 0.72) continue;
      const { x: rx, y: ry } = reg.labelPos;
      if (rx < minX - 180 || rx > maxX + 180 || ry < minY - 60 || ry > maxY + 60) continue;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.font = '700 14px "Fredoka", sans-serif';
      const label = `W${reg.stage} · ${reg.name.toUpperCase()}`;
      const lw = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(255, 253, 246, 0.94)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-lw * 0.5, -14, lw, 28, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = reg.badgeColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }

    // 8. ULTRA-FAST CACHED CLOUD-FOG BLITS OVER UNEXPLORED STAGES (0.15 ms total, ZERO shadowBlur!)
    if (this.cloudOpacity > 0.02) {
      for (const cl of CLOUD_FOG_CLUSTERS) {
        if (cl.stage <= activeStage) continue;
        if (
          cl.x < minX - 240 ||
          cl.x > maxX + 240 ||
          cl.y < minY - 180 ||
          cl.y > maxY + 180
        ) {
          continue;
        }
        const popScale = cl.scale * (0.45 + 0.55 * this.cloudOpacity);
        const driftX = Math.sin(elapsed * 0.45 + cl.driftPhase) * 20;
        const driftY = Math.cos(elapsed * 0.38 + cl.driftPhase) * 8 - (1 - this.cloudOpacity) * 38;
        const cx = cl.x + driftX - pointerNormX * 14;
        const cy = cl.y + driftY;

        ctx.save();
        ctx.globalAlpha = this.cloudOpacity * 0.22;
        ctx.fillStyle = '#2b163e';
        ctx.beginPath();
        ctx.ellipse(cx + 16, cy + 54, 114 * popScale, 34 * popScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawCachedVolumetricCloud(ctx, cx, cy, popScale, this.cloudOpacity * 0.97, true);
      }

      for (let st = activeStage + 1; st <= 5; st++) {
        const reg = BIOME_REGIONS.find((r) => r.stage === st);
        if (!reg) continue;
        if (
          reg.center.x < minX - 160 ||
          reg.center.x > maxX + 160 ||
          reg.center.y < minY - 80 ||
          reg.center.y > maxY + 80
        ) {
          continue;
        }
        ctx.save();
        ctx.globalAlpha = this.cloudOpacity * 0.95;
        ctx.translate(reg.center.x, reg.center.y - 6 + Math.sin(elapsed * 1.8 + st) * 5);
        ctx.scale(0.6 + 0.4 * this.cloudOpacity, 0.6 + 0.4 * this.cloudOpacity);
        ctx.fillStyle = '#fff9e0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(-96, -17, 192, 34, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '700 14px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`☁ Wilayah ${st} Tersembunyi`, 0, 1);
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
