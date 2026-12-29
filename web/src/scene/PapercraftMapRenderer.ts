/**
 * Renderer Benua Ludoria Storybook 2.5D Generasi Baru · "Dedot: Derail the Error"
 *
 * Arsitektur modular & 60 FPS terkunci pada seluruh perangkat:
 *  - `MapTerrainAndWater.ts`   : Bioma gradasi halus Benua Ludoria (ZERO garis kotak!), sungai meliuk ekstrem,
 *                                terumbu karang, ombak pantai hidup, paus mainan, kompas emas, kapal
 *  - `MapRailwayRenderer.ts`   : 17 rel planar arc-length seragam (18px/bantalan), jembatan batu pendek
 *                                khusus sungai, jalur pilih kuning menyala, jalur selesai hijau zamrud & Lokomotif Dedot
 *  - `MapStationCastles.ts`    : 11 kastel/benteng unik per villain + spotlight radial + 11 plakat nama tematik
 *  - `MapCastleAndProps.ts`    : Istana Agung Dedot bertingkat + 2 gerbang terowongan rel, dermaga air
 *                                berlabuh di pantai, 52 prop bioma non-generik (ZERO gear acak!)
 *  - `MapCloudFogAndLife.ts`   : 6 siluet awan organik berjahit benang emas mengikuti lekukan 100% cover
 *                                + dunia hidup (asap cerobong, burung terbang, partikel bioma, mercusuar)
 */

import type { MapNodeData, MapPayload } from '../types/game.ts';
import { drawChibiGuardian } from './MenuDioramaArt.ts';
import { createCraftPatterns } from './MenuCraftTextures.ts';
import { FLOOR_THEMES, getGuardianLore } from './ToyboxLore.ts';
import {
  COASTAL_HARBORS,
  HOME_NODE_ID,
  PLANAR_TRACKS,
  ScenicTrack,
  SplinePose,
  WORLD_BIOME_PLAQUES,
  WORLD_H,
  WORLD_PROPS,
  WORLD_STATIONS,
  WORLD_W,
  WorldBiomePlaqueSpec,
  WorldStationSpec,
  evalSplineAtDistance,
  getExactTrainRoute,
} from './WorldMapData.ts';
import {
  BakedPropAnchors,
  drawCoastalHarborPier,
  drawGrandDedotCastle,
  drawLuxuryWorldProp,
  drawWindmillSails,
} from './map/MapCastleAndProps.ts';
import {
  LivingWorldController,
  drawLuxuryEmbroideredCloudFog,
} from './map/MapCloudFogAndLife.ts';
import {
  ArticulatedTrainPose,
  drawArticulatedDedotTrain,
  drawScenicTrack,
} from './map/MapRailwayRenderer.ts';
import {
  drawVillainCastleBackdrop,
  drawVillainNameplate,
} from './map/MapStationCastles.ts';
import {
  MAP_INK,
  bakeTerrainAndRiversStatic,
  drawAnimatedWaterAndOceanLife,
  drawGroundedShadow,
  drawInfiniteOceanBackdropDetails,
} from './map/MapTerrainAndWater.ts';

const INK = MAP_INK;

export interface MapCameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface DepartureState {
  fromId: string;
  toId: string;
  route: ScenicTrack[];
  progress: number;
}

export interface MapRenderState {
  map: MapPayload;
  selectedId: string | null;
  hoveredId: string | null;
  hoveredRegionStage?: number | null;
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
  canvas: HTMLCanvasElement;
  wx: number;
  wy: number;
  ww: number;
  wh: number;
}

interface StationStamp {
  canvas: HTMLCanvasElement;
  anchorX: number;
  anchorY: number;
  w: number;
  h: number;
}

interface BakedWorldBoard {
  tiles: WorldTile[];
  anchors: BakedPropAnchors;
}

interface WorldBoardBaker {
  step: number;
  master: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  patterns: ReturnType<typeof createCraftPatterns>;
  sortedProps: typeof WORLD_PROPS;
  propCursor: number;
  tileCursor: number;
  anchors: BakedPropAnchors;
  tiles: WorldTile[];
}

const TILE_GRID_X = 4;
const TILE_GRID_Y = 4;
const TILE_PX = 512;

let cachedWorldBoard: BakedWorldBoard | null = null;
let activeBoardBaker: WorldBoardBaker | null = null;
let activePrewarmPromise: Promise<void> | null = null;
const sharedStationStamps = new Map<string, StationStamp>();

function createBoardBaker(): WorldBoardBaker {
  const master = document.createElement('canvas');
  master.width = TILE_GRID_X * TILE_PX;
  master.height = TILE_GRID_Y * TILE_PX;
  const ctx = master.getContext('2d')!;
  const sx = master.width / WORLD_W;
  const sy = master.height / WORLD_H;
  ctx.scale(sx, sy);

  return {
    step: 0,
    master,
    ctx,
    patterns: createCraftPatterns(ctx),
    sortedProps: WORLD_PROPS.slice().sort((a, b) => a.y - b.y),
    propCursor: 0,
    tileCursor: 0,
    anchors: {
      windmills: [],
      chimneys: [],
      lighthouses: [],
      sways: [],
    },
    tiles: [],
  };
}

/**
 * Advances one lightweight incremental slice (~5-12ms) of the 2048x2048 Benua Ludoria board.
 * Returns true once the 16 GPU-friendly tiles are cached in `cachedWorldBoard`.
 */
function advanceBoardBakerStep(baker: WorldBoardBaker): boolean {
  if (baker.step === 0) {
    // 1. Pre-bake seamless soft-gradient terrain, outer 3D coastal cliffs, ocean bathymetry & winding rivers
    bakeTerrainAndRiversStatic(baker.ctx, baker.patterns);
    baker.step = 1;
    return false;
  }

  const trackMid = Math.ceil(PLANAR_TRACKS.length / 2);
  if (baker.step === 1) {
    // 2A. First half of arc-length uniform scenic railway tracks
    for (let i = 0; i < trackMid; i++) {
      drawScenicTrack(baker.ctx, PLANAR_TRACKS[i], 'static', 0);
    }
    baker.step = 2;
    return false;
  }

  if (baker.step === 2) {
    // 2B. Second half of scenic railway tracks
    for (let i = trackMid; i < PLANAR_TRACKS.length; i++) {
      drawScenicTrack(baker.ctx, PLANAR_TRACKS[i], 'static', 0);
    }
    baker.step = 3;
    return false;
  }

  if (baker.step === 3) {
    // 3. Y-sorted bespoke biome props in chunks of 14
    const end = Math.min(baker.sortedProps.length, baker.propCursor + 14);
    for (let i = baker.propCursor; i < end; i++) {
      drawLuxuryWorldProp(
        baker.ctx,
        baker.sortedProps[i],
        0,
        baker.patterns.woodGrain,
        baker.anchors,
      );
    }
    baker.propCursor = end;
    if (baker.propCursor >= baker.sortedProps.length) {
      baker.step = 4;
    }
    return false;
  }

  // 4. Slice master canvas into 16 GPU-friendly 512×512 frustum-cullable tiles in chunks of 4
  const tileWorldW = WORLD_W / TILE_GRID_X;
  const tileWorldH = WORLD_H / TILE_GRID_Y;
  const totalTiles = TILE_GRID_X * TILE_GRID_Y;
  const endTile = Math.min(totalTiles, baker.tileCursor + 4);
  for (let idx = baker.tileCursor; idx < endTile; idx++) {
    const ty = Math.floor(idx / TILE_GRID_X);
    const tx = idx % TILE_GRID_X;
    const tc = document.createElement('canvas');
    tc.width = TILE_PX;
    tc.height = TILE_PX;
    tc.getContext('2d')!.drawImage(
      baker.master,
      tx * TILE_PX,
      ty * TILE_PX,
      TILE_PX,
      TILE_PX,
      0,
      0,
      TILE_PX,
      TILE_PX,
    );
    baker.tiles.push({
      canvas: tc,
      wx: tx * tileWorldW,
      wy: ty * tileWorldH,
      ww: tileWorldW,
      wh: tileWorldH,
    });
  }
  baker.tileCursor = endTile;

  if (baker.tileCursor < totalTiles) {
    return false;
  }

  // Free master immediately to keep RAM tiny and commit persistent cache
  baker.master.width = 1;
  baker.master.height = 1;
  cachedWorldBoard = { tiles: baker.tiles, anchors: baker.anchors };
  activeBoardBaker = null;
  return true;
}

function getOrBuildTiledWorldBoardSync(): BakedWorldBoard {
  if (cachedWorldBoard) return cachedWorldBoard;
  if (!activeBoardBaker) {
    activeBoardBaker = createBoardBaker();
  }
  const baker = activeBoardBaker;
  while (!advanceBoardBakerStep(baker)) {
    // Finish any remaining steps seamlessly without duplicating prior prewarmed work
  }
  return cachedWorldBoard!;
}

/**
 * Quietly pre-bakes the Benua Ludoria tiled board in idle slices on Title screen
 * so opening the World Map feels instant without ever stalling the 60 FPS diorama.
 */
export function prewarmTiledWorldBoard(): Promise<void> {
  if (cachedWorldBoard) return Promise.resolve();
  if (activePrewarmPromise) return activePrewarmPromise;

  activePrewarmPromise = new Promise<void>((resolve) => {
    const scheduleNext = (cb: () => void) => {
      const w = window as Window & {
        requestIdleCallback?: (fn: () => void, opts?: { timeout?: number }) => number;
      };
      if (typeof w.requestIdleCallback === 'function') {
        w.requestIdleCallback(cb, { timeout: 250 });
      } else {
        window.setTimeout(cb, 16);
      }
    };

    const runStep = () => {
      try {
        if (cachedWorldBoard) {
          resolve();
          return;
        }
        if (!activeBoardBaker) {
          activeBoardBaker = createBoardBaker();
        }
        const done = advanceBoardBakerStep(activeBoardBaker);
        if (done) {
          resolve();
        } else {
          scheduleNext(runStep);
        }
      } catch {
        // If background prewarm fails for any reason, StageMap will fall back cleanly
        resolve();
      }
    };

    scheduleNext(runStep);
  }).finally(() => {
    activePrewarmPromise = null;
  });

  return activePrewarmPromise;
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

  // 1. Radiant Backlight Aura + Pulsing Target Beacon Ring for Selectable / Hovered Station
  if (status === 'selectable' || hovered || selected) {
    const pulse = 1 + Math.sin(t * 3.4) * 0.08;
    const rad = (isBoss ? 128 : 98) * pulse;
    const hg = c.createRadialGradient(0, -10, 14, 0, -10, rad);
    hg.addColorStop(
      0,
      status === 'selectable' ? 'rgba(255, 224, 86, 0.94)' : 'rgba(255, 242, 178, 0.72)',
    );
    hg.addColorStop(0.55, theme.glowRgba);
    hg.addColorStop(1, 'rgba(255, 224, 96, 0)');
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, -10, rad, 0, Math.PI * 2);
    c.fill();

    if (status === 'selectable') {
      c.save();
      c.strokeStyle = '#ffdf4d';
      c.lineWidth = 4.2;
      c.setLineDash([10, 8]);
      c.lineDashOffset = -t * 28;
      c.beginPath();
      c.ellipse(0, 4, platRx + 14, platRy + 9, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      const ringT = (t * 0.72) % 1;
      c.globalAlpha = (1 - ringT) * 0.85;
      c.strokeStyle = '#ffe56b';
      c.lineWidth = 4.5 * (1 - ringT * 0.35);
      c.beginPath();
      c.ellipse(
        0,
        4,
        platRx * (1.12 + ringT * 0.68),
        platRy * (1.12 + ringT * 0.68),
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
      c.restore();
    }
  }

  // Softly mute off-branch skipped stations so active (`▶`) & cleared (`✓`) stations lead the eye
  if (status === 'skipped' && !hovered && !selected) {
    c.globalAlpha *= 0.62;
  }

  // 2. 3D Extruded Storybook Circular Station Platform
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

  // 3. Bespoke Miniature Villain Castle / Fortress Backdrop + Luminous Chibi Spotlight!
  c.save();
  c.transform(1, 0, tiltX * 0.04, 1, 0, 0);
  const popScale = hovered || selected ? 1.09 : 1.0;
  c.scale(popScale, popScale);

  drawVillainCastleBackdrop(c, node.enemy_id, status, t);

  // 4. Animated Chibi Guardian Standing on Platform (framed cleanly by spotlight!)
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

  // 5. Distinct Status Icon Badge (`▶` Ready, `✓` Cleared, `✕` Skipped, `🔒` Locked)
  const badgeX = isBoss ? 64 : 44;
  const badgeY = isBoss ? -112 : -76;
  c.save();
  c.translate(badgeX, badgeY);
  if (status === 'selectable') {
    const bob = Math.sin(t * 4.5) * 5.5;
    c.translate(0, bob);
    c.fillStyle = 'rgba(255, 226, 98, 0.55)';
    c.beginPath();
    c.arc(0, 0, 26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#eb324e';
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(0, 0, 19.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff9d8';
    c.beginPath();
    c.moveTo(-5.5, -8);
    c.lineTo(9.5, 0);
    c.lineTo(-5.5, 8);
    c.closePath();
    c.fill();
  } else if (status === 'cleared') {
    c.fillStyle = '#48db9e';
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(0, 0, 15.5, 0, Math.PI * 2);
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
    c.fillStyle = '#bfa8a4';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, 0, 12.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#6b3b42';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-4.8, -4.8);
    c.lineTo(4.8, 4.8);
    c.moveTo(4.8, -4.8);
    c.lineTo(-4.8, 4.8);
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

  // 6. Bespoke Themed Villain Nameplate Badge (ZERO plain white pills!)
  if (labelAlpha > 0.04) {
    const lore = getGuardianLore(node.enemy_id);
    const py = platRy + 12;
    c.save();
    c.globalAlpha *= labelAlpha;
    drawVillainNameplate(c, node.enemy_id, lore.codename, py, hovered, selected, isBoss, t);
    c.restore();
  }

  c.restore();
}

/** Draw miniature bespoke biome artwork emblem inside each world-canvas left region plaque (ZERO emoji!). */
function drawBiomePlaqueEmblem(c: CanvasRenderingContext2D, stage: number, elapsed: number): void {
  c.save();
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  if (stage === 1) {
    // W1: Sunlit emerald meadow hill + miniature red-roofed cottage + daisy
    c.fillStyle = '#82d85a';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, 15, 21, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Cute miniature cottage
    c.fillStyle = '#fff5dc';
    c.fillRect(-10, -3, 13, 11);
    c.strokeRect(-10, -3, 13, 11);
    c.fillStyle = '#e6495c';
    c.beginPath();
    c.moveTo(-13, -2);
    c.lineTo(-3.5, -12);
    c.lineTo(6, -2);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#ffcf56';
    c.fillRect(-6, 1, 5, 5);

    // Sunny yellow meadow flower on right
    c.fillStyle = '#ffdf66';
    c.beginPath();
    c.arc(10, 4, 5.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#eb5e70';
    c.beginPath();
    c.arc(10, 4, 2.2, 0, Math.PI * 2);
    c.fill();
  } else if (stage === 2) {
    // W2: Terracotta canyon mesa + spinning miniature wooden windmill
    c.fillStyle = '#d96c30';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-19, 13);
    c.lineTo(-14, -4);
    c.lineTo(-2, -4);
    c.lineTo(3, 13);
    c.closePath();
    c.fill();
    c.stroke();

    // Windmill tower
    c.fillStyle = '#c48342';
    c.beginPath();
    c.moveTo(4, 13);
    c.lineTo(7, -6);
    c.lineTo(13, -6);
    c.lineTo(16, 13);
    c.closePath();
    c.fill();
    c.stroke();

    // Gently spinning miniature windmill blades
    c.save();
    c.translate(10, -7);
    c.rotate(elapsed * 1.1);
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    for (let k = 0; k < 4; k++) {
      c.rotate(Math.PI * 0.5);
      c.fillStyle = '#fff5d8';
      c.beginPath();
      c.roundRect(-2, -13, 4, 12, 1.5);
      c.fill();
      c.stroke();
    }
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.arc(0, 0, 3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  } else if (stage === 3) {
    // W3: Frosted alpine snow peak (left) + fiery crimson autumn maple leaf (right)
    c.fillStyle = '#7bb8e8';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-19, 12);
    c.lineTo(-7, -14);
    c.lineTo(5, 12);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-12.5, -2);
    c.lineTo(-7, -14);
    c.lineTo(-1.5, -2);
    c.lineTo(-4.5, 1);
    c.lineTo(-7, -2.5);
    c.lineTo(-9.5, 1);
    c.closePath();
    c.fill();
    c.stroke();

    // Maple leaf on right
    c.fillStyle = '#eb4c2d';
    c.beginPath();
    c.moveTo(9, 12);
    c.lineTo(9, 6);
    c.lineTo(2, 5);
    c.lineTo(5, 0);
    c.lineTo(2, -4);
    c.lineTo(7, -4);
    c.lineTo(9.5, -12);
    c.lineTo(12, -4);
    c.lineTo(17, -4);
    c.lineTo(14, 0);
    c.lineTo(17, 5);
    c.lineTo(10, 6);
    c.closePath();
    c.fill();
    c.stroke();
  } else if (stage === 4) {
    // W4: Pearlescent coral seashell + glowing golden twilight crescent
    c.fillStyle = '#ff9cb0';
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(-15, 7);
    c.quadraticCurveTo(-18, -8, -4, -10);
    c.quadraticCurveTo(9, -8, 6, 7);
    c.quadraticCurveTo(-4, 13, -15, 7);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fff9d6';
    c.beginPath();
    c.arc(-4.5, 2, 4.6, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Crescent moon upper-right
    c.fillStyle = '#ffe170';
    c.beginPath();
    c.arc(10, -7, 7.5, 0.4, Math.PI * 1.85);
    c.quadraticCurveTo(8, -7, 15.5, -3.5);
    c.closePath();
    c.fill();
    c.stroke();
  } else {
    // W5: Faceted amethyst crystal spires + golden royal crown
    c.fillStyle = '#a96eff';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-15, 13);
    c.lineTo(-10, -8);
    c.lineTo(-4, 13);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#7c42d9';
    c.beginPath();
    c.moveTo(4, 13);
    c.lineTo(10, -6);
    c.lineTo(16, 13);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#cf9eff';
    c.beginPath();
    c.moveTo(-7, 13);
    c.lineTo(0, -15);
    c.lineTo(7, 13);
    c.closePath();
    c.fill();
    c.stroke();

    // Mini royal crown perched on center crystal
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.moveTo(-7, -10);
    c.lineTo(-8, -18);
    c.lineTo(-3, -13.5);
    c.lineTo(0, -20);
    c.lineTo(3, -13.5);
    c.lineTo(8, -18);
    c.lineTo(7, -10);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

/**
 * Draw an interactive biome-themed cartographic signboard directly on the LEFT flank
 * of the map canvas beside its region (moves & zooms naturally with the island!).
 */
function drawWorldBiomePlaque(
  ctx: CanvasRenderingContext2D,
  spec: WorldBiomePlaqueSpec,
  isCurrent: boolean,
  isHovered: boolean,
  alpha: number,
  elapsed: number,
): void {
  if (alpha <= 0.03) return;
  const hw = spec.w * 0.5;
  const hh = spec.h * 0.5;
  const tipX = spec.x + hw + 18;
  const hoverLift = isHovered ? 10 : 0;
  const scale = isHovered ? 1.055 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Subtle gilded cartographic tether line pointing horizontally to the biome's western coast
  const coastTargetX = spec.coastAnchorX - 18;
  if (coastTargetX > tipX + 24) {
    const lineGrad = ctx.createLinearGradient(tipX, spec.y, coastTargetX, spec.y);
    lineGrad.addColorStop(0, isHovered ? 'rgba(255, 224, 110, 0.92)' : 'rgba(255, 245, 210, 0.62)');
    lineGrad.addColorStop(0.7, isHovered ? 'rgba(255, 224, 110, 0.55)' : 'rgba(255, 245, 210, 0.34)');
    lineGrad.addColorStop(1, 'rgba(255, 245, 210, 0.72)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = isHovered ? 4 : 2.8;
    ctx.setLineDash([10, 9]);
    ctx.lineDashOffset = isHovered ? -elapsed * 28 : 0;
    ctx.beginPath();
    ctx.moveTo(tipX + hoverLift, spec.y);
    ctx.lineTo(coastTargetX, spec.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small brass cartographic coast pin dot
    ctx.fillStyle = isHovered || isCurrent ? '#ffdf66' : '#fff5d4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(coastTargetX, spec.y, isHovered ? 7.5 : 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 2. Main Biome-Themed Swallowtail Banner Plaque
  ctx.translate(spec.x + hoverLift, spec.y);
  ctx.scale(scale, scale);

  // Radiant glow halo behind active or hovered biome plaque
  if (isHovered || isCurrent) {
    const glowR = hw + 38;
    const gg = ctx.createRadialGradient(0, 0, hh * 0.5, 0, 0, glowR);
    gg.addColorStop(0, spec.glowColor);
    gg.addColorStop(1, 'rgba(255, 224, 120, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 0, glowR, hh + 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const traceBannerShape = (ox: number, oy: number, inset = 0) => {
    const l = -hw + inset + ox;
    const r = hw - inset + ox;
    const t = -hh + inset + oy;
    const b = hh - inset + oy;
    const rad = Math.max(8, 22 - inset);
    const pointTip = r + Math.max(8, 20 - inset * 0.7);
    ctx.beginPath();
    ctx.moveTo(l + rad, t);
    ctx.lineTo(r - 4, t);
    ctx.lineTo(pointTip, oy);
    ctx.lineTo(r - 4, b);
    ctx.lineTo(l + rad, b);
    ctx.quadraticCurveTo(l, b, l, b - rad);
    ctx.lineTo(l, t + rad);
    ctx.quadraticCurveTo(l, t, l + rad, t);
    ctx.closePath();
  };

  // Grounded deep shadow
  ctx.fillStyle = 'rgba(20, 32, 68, 0.36)';
  traceBannerShape(7, 9, 0);
  ctx.fill();

  // Tactile 3D dark ink extrusion lip
  ctx.fillStyle = INK;
  traceBannerShape(0, 7, 0);
  ctx.fill();

  // Biome-themed rich gradient fill
  const bg = ctx.createLinearGradient(-hw, -hh, hw, hh);
  bg.addColorStop(0, spec.gradStart);
  bg.addColorStop(1, spec.gradEnd);
  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.lineJoin = 'round';
  traceBannerShape(0, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Soft sunlit top sheen
  ctx.save();
  traceBannerShape(0, 0, 2);
  ctx.clip();
  const topSheen = ctx.createLinearGradient(0, -hh, 0, 0);
  topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topSheen;
  ctx.fillRect(-hw, -hh, spec.w + 26, hh);
  ctx.restore();

  // Dashed embroidered storybook inner seam
  ctx.strokeStyle = spec.rimColor;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([8, 6]);
  traceBannerShape(0, 0, 6.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Left Circular Cream-Gold Biome Crest Medallion
  const medX = -hw + 44;
  ctx.fillStyle = '#fff9e6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(medX, 0, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(medX, 1);
  drawBiomePlaqueEmblem(ctx, spec.stage, elapsed);
  ctx.restore();

  // 4. Stage Pill (`W1`..`W5`) + Bold Readable Title & Module Subtitle
  const textX = medX + 38;
  // W# Tag Pill
  ctx.fillStyle = spec.tagBg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(textX, -25, 42, 22, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = spec.tagText;
  ctx.font = '700 13.5px "DynaPuff", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`W${spec.stage}`, textX + 21, -13.5);

  // Biome Title (auto-clamped gently if needed so 'Dalaguna Esteban' always clears the right star cleanly!)
  const titleX = textX + 49;
  const maxTitleW = hw - (isCurrent ? 30 : 16) - titleX;
  let titleSize = 20.5;
  ctx.font = `700 ${titleSize}px "DynaPuff", sans-serif`;
  const measuredTitleW = ctx.measureText(spec.title).width;
  if (measuredTitleW > maxTitleW && measuredTitleW > 0) {
    titleSize = Math.max(16.5, titleSize * (maxTitleW / measuredTitleW));
    ctx.font = `700 ${titleSize.toFixed(1)}px "DynaPuff", sans-serif`;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = 'rgba(43, 22, 62, 0.82)';
  ctx.strokeText(spec.title, titleX, -13);
  ctx.fillStyle = '#fffdf7';
  ctx.fillText(spec.title, titleX, -13);

  // Module Subtitle
  ctx.font = '700 13.5px "Mali", "DynaPuff", sans-serif';
  ctx.fillStyle = 'rgba(255, 248, 228, 0.94)';
  ctx.fillText(spec.subtitle, textX + 2, 16);

  // Active stage gleaming golden star badge inside the right tail
  if (isCurrent) {
    const sx = hw - 14;
    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.1;
    ctx.save();
    ctx.translate(sx, 0);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffdf5c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? 11 : 4.8;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export class PapercraftMapRenderer {
  private readonly tiles: WorldTile[];
  private readonly anchors: BakedPropAnchors;
  private readonly livingWorld: LivingWorldController;
  private readonly stationStamps = sharedStationStamps;
  private readonly steam: MapSteamPuff[] = [];
  private steamAcc = 0;
  private cloudOpacity = 1;
  private cloudInitialized = false;
  private trainWheelAngle = 0;
  private lastTrainDist = 96;
  private lastTrainTrackId = '';
  private lastFacingDir: 1 | -1 = 1;
  private lastSmokeMouth = {
    x: WORLD_STATIONS[HOME_NODE_ID].x - 115,
    y: WORLD_STATIONS[HOME_NODE_ID].y - 34,
  };
  private lastTrainPos: { x: number; y: number } = {
    x: WORLD_STATIONS[HOME_NODE_ID].x - 115,
    y: WORLD_STATIONS[HOME_NODE_ID].y + 12,
  };

  /** Exact live world coordinates of Dedot's locomotive for the bottom-right "Lokasi Dedot" navigator! */
  public getTrainWorldPos(): { x: number; y: number } {
    return { x: this.lastTrainPos.x, y: this.lastTrainPos.y };
  }

  constructor(_ctx: CanvasRenderingContext2D) {
    const baked = getOrBuildTiledWorldBoardSync();
    this.tiles = baked.tiles;
    this.anchors = baked.anchors;
    this.livingWorld = new LivingWorldController();
  }

  private getOrBuildStationStamp(
    spec: WorldStationSpec,
    node: MapNodeData,
    status: 'cleared' | 'skipped' | 'locked',
  ): StationStamp {
    const key = `${node.node_id}_${status}`;
    let stamp = this.stationStamps.get(key);
    if (!stamp) {
      const isBoss = node.node_type === 'boss';
      const w = isBoss ? 320 : 256;
      const h = isBoss ? 308 : 244;
      const anchorX = w * 0.5;
      const anchorY = isBoss ? 198 : 150;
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
    const {
      map,
      selectedId,
      hoveredId,
      hoveredRegionStage = null,
      cloudFogEnabled,
      departure,
      camera,
      pointerNormX,
    } = state;

    const targetFog = cloudFogEnabled ? 1 : 0;
    if (!this.cloudInitialized) {
      this.cloudOpacity = targetFog;
      this.cloudInitialized = true;
    } else {
      this.cloudOpacity += (targetFog - this.cloudOpacity) * Math.min(1, dt * 7.5);
    }

    const activeStage =
      map.nodes.reduce((mx, n) => (n.selectable ? Math.max(mx, n.stage) : mx), 0) ||
      (map.is_run_victory ? 6 : 1);
    const parkedStationId = map.last_cleared_node_id ?? HOME_NODE_ID;

    // Resolve active golden routes & exact emerald cleared path!
    const highlightedTracks: ScenicTrack[] = [];
    const clearedTracks: ScenicTrack[] = [];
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
      }
    }

    // Exact cleared emerald trail from visited_path (fallback to cleared nodes)
    const chain = map.visited_path && map.visited_path.length > 0
      ? [HOME_NODE_ID, ...map.visited_path]
      : [HOME_NODE_ID, ...map.nodes.filter((n) => n.cleared).sort((a, b) => a.stage - b.stage).map((n) => n.node_id)];
    for (let i = 0; i < chain.length - 1; i++) {
      for (const tr of getExactTrainRoute(chain[i], chain[i + 1])) {
        if (!clSet.has(tr.id)) {
          clSet.add(tr.id);
          clearedTracks.push(tr);
        }
      }
    }

    // Update living world particle simulation
    this.livingWorld.update(dt, elapsed, this.anchors, activeStage, this.cloudOpacity);

    // 1. Seamless Infinite Sunlit Ocean Gradient Backdrop (ZERO rectangular box at ANY zoom!)
    ctx.save();
    const topScreenY = viewH * 0.5 + (0 - camera.y) * camera.zoom;
    const botScreenY = viewH * 0.5 + (WORLD_H - camera.y) * camera.zoom;
    const outerSeaG = ctx.createLinearGradient(0, topScreenY, 0, botScreenY);
    outerSeaG.addColorStop(0, '#278ac8');
    outerSeaG.addColorStop(0.32, '#329cd8');
    outerSeaG.addColorStop(0.68, '#41b0e6');
    outerSeaG.addColorStop(1, '#4dbcee');
    ctx.fillStyle = outerSeaG;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Frustum culling bounds
    const halfW = (viewW * 0.5) / camera.zoom + 180;
    const halfH = (viewH * 0.5) / camera.zoom + 190;
    const minX = camera.x - halfW;
    const maxX = camera.x + halfW;
    const minY = camera.y - halfH;
    const maxY = camera.y + halfH;

    // 1B. Infinite seamless atlas grid, unclipped compass rays & outer-sea wave crests
    drawInfiniteOceanBackdropDetails(ctx, elapsed, minX, maxX, minY, maxY);

    // 2. BLIT VISIBLE TRANSPARENT-OCEAN PRE-BAKED 512×512 TILES (~0.4 ms total!)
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

    // 3. LIVE ANIMATED OCEAN SURF, FLOWING RIVERS, WATERFALLS, COMPASS ROSE, WHALE & VESSELS!
    drawAnimatedWaterAndOceanLife(ctx, elapsed, minX, maxX, minY, maxY);

    // 4. WATER-ANCHORED COASTAL HARBOR PIERS (extending over water with bobbing moored boats!)
    for (const harbor of COASTAL_HARBORS) {
      if (
        harbor.shoreX < minX - 160 ||
        harbor.shoreX > maxX + 160 ||
        harbor.shoreY < minY - 160 ||
        harbor.shoreY > maxY + 160
      ) {
        continue;
      }
      drawCoastalHarborPier(ctx, harbor, elapsed, true);
    }

    // 5. OVERLAY CLEARED & ACTIVE GOLDEN SCENIC TRACKS (arc-length uniform sleepers + glowing motes!)
    for (const tr of clearedTracks) {
      drawScenicTrack(ctx, tr, 'cleared', elapsed);
    }
    for (const tr of highlightedTracks) {
      drawScenicTrack(ctx, tr, 'highlighted', elapsed);
    }

    // 6. COMPUTE ARTICULATED 2-CAR CURVE-FOLLOWING POSE OF `DEDOT EXPRESS` ALONG ACTIVE SPLINE!
    const CAR_COUPLING_DIST = 41;
    const sampleRouteAtDist = (segs: ScenicTrack[], dist: number): SplinePose => {
      let rem = Math.max(0, dist);
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (rem <= s.totalLength || i === segs.length - 1) {
          return evalSplineAtDistance(s.samples, s.totalLength, Math.min(s.totalLength, rem));
        }
        rem -= s.totalLength;
      }
      return evalSplineAtDistance(segs[0].samples, segs[0].totalLength, 0);
    };

    let trainPose: ArticulatedTrainPose;
    let currentDist = this.lastTrainDist;
    let activeTrackId = this.lastTrainTrackId;

    if (departure && departure.route.length > 0) {
      const segs = departure.route;
      let totalDist = 0;
      for (const s of segs) totalDist += s.totalLength;
      const locoDist = Math.max(CAR_COUPLING_DIST + 4, Math.min(totalDist, departure.progress * totalDist));
      const tenderDist = Math.max(0, locoDist - CAR_COUPLING_DIST);
      const locoP = sampleRouteAtDist(segs, locoDist);
      const tenderP = sampleRouteAtDist(segs, tenderDist);
      const locoAng = Math.atan2(locoP.ty, locoP.tx);
      const tenderAng = Math.atan2(tenderP.ty, tenderP.tx);
      if (Math.abs(locoP.tx) > 0.12) {
        this.lastFacingDir = locoP.tx < 0 ? -1 : 1;
      }
      activeTrackId = segs[0].id;
      currentDist = locoDist;
      const deltaD = activeTrackId === this.lastTrainTrackId ? currentDist - this.lastTrainDist : 6;
      this.trainWheelAngle += deltaD / 8.5;

      trainPose = {
        locoX: locoP.x,
        locoY: locoP.y,
        locoAngle: locoAng,
        tenderX: tenderP.x,
        tenderY: tenderP.y,
        tenderAngle: tenderAng,
        facingDir: this.lastFacingDir,
        wheelAngle: this.trainWheelAngle,
        departing: true,
      };
    } else if (map.active_node_id) {
      // CASE A: Ongoing Combat / Node Already Chosen!
      // Kereta DIAM TENANG tepat di belakang node aktif (di rel masuknya), sejajar lekukan rel!
      const activeRoute = getExactTrainRoute(parkedStationId, map.active_node_id);
      if (activeRoute.length > 0) {
        const tr = activeRoute[activeRoute.length - 1];
        activeTrackId = tr.id;
        const parkBehindDist = Math.max(CAR_COUPLING_DIST + 10, tr.totalLength - 112);
        const tenderDist = Math.max(2, parkBehindDist - CAR_COUPLING_DIST);
        const locoP = evalSplineAtDistance(tr.samples, tr.totalLength, parkBehindDist);
        const tenderP = evalSplineAtDistance(tr.samples, tr.totalLength, tenderDist);
        const locoAng = Math.atan2(locoP.ty, locoP.tx);
        const tenderAng = Math.atan2(tenderP.ty, tenderP.tx);
        if (Math.abs(locoP.tx) > 0.12) {
          this.lastFacingDir = locoP.tx < 0 ? -1 : 1;
        }
        currentDist = parkBehindDist;
        // Wheels stay 100% still: kereta diam di belakang node aktif!
        trainPose = {
          locoX: locoP.x,
          locoY: locoP.y,
          locoAngle: locoAng,
          tenderX: tenderP.x,
          tenderY: tenderP.y,
          tenderAngle: tenderAng,
          facingDir: this.lastFacingDir,
          wheelAngle: this.trainWheelAngle,
          departing: false,
        };
      } else {
        const aSpec = WORLD_STATIONS[map.active_node_id] ?? WORLD_STATIONS[HOME_NODE_ID];
        trainPose = {
          locoX: aSpec.x - 74,
          locoY: aSpec.y + 16,
          locoAngle: 0,
          tenderX: aSpec.x - 115,
          tenderY: aSpec.y + 16,
          tenderAngle: 0,
          facingDir: 1,
          wheelAngle: this.trainWheelAngle,
          departing: false,
        };
      }
    } else {
      // CASE B: Memilih Node Berikutnya!
      // Kereta HANYA bergerak halus menyusuri lekukan rel ketika pemain meng-hover / memilih cabang,
      // dan diam tenang di tempat parkir saat tidak sedang memilih cabang!
      const inspectId = hoveredId ?? selectedId;
      const activelyChoosing = map.nodes.find((n) => n.node_id === inspectId && n.selectable) ?? null;
      const defaultBranch = map.nodes.find((n) => n.selectable) ?? null;
      const chosenTarget = activelyChoosing ?? defaultBranch;
      const parkRoute = chosenTarget
        ? getExactTrainRoute(parkedStationId, chosenTarget.node_id)
        : [];

      if (parkRoute.length > 0) {
        const tr = parkRoute[0];
        const switchedBranch = tr.id !== this.lastTrainTrackId;
        activeTrackId = tr.id;

        const restDist = Math.min(tr.totalLength * 0.2, Math.max(CAR_COUPLING_DIST + 26, 74));
        const previewDist = Math.min(
          tr.totalLength - 78,
          Math.max(restDist + 56, tr.totalLength * 0.36),
        );

        // If switching to another branch while hovering, start smoothly from station exit!
        let baseDist = switchedBranch ? Math.max(CAR_COUPLING_DIST + 12, restDist * 0.65) : this.lastTrainDist;
        baseDist = Math.max(CAR_COUPLING_DIST + 6, Math.min(tr.totalLength - 24, baseDist));

        const targetDist = activelyChoosing ? previewDist : restDist;
        const stepK = Math.min(1, dt * 4.6);
        const locoDist =
          Math.abs(targetDist - baseDist) < 0.6 ? targetDist : baseDist + (targetDist - baseDist) * stepK;
        const tenderDist = Math.max(2, locoDist - CAR_COUPLING_DIST);

        const locoP = evalSplineAtDistance(tr.samples, tr.totalLength, locoDist);
        const tenderP = evalSplineAtDistance(tr.samples, tr.totalLength, tenderDist);
        const locoAng = Math.atan2(locoP.ty, locoP.tx);
        const tenderAng = Math.atan2(tenderP.ty, tenderP.tx);

        if (Math.abs(locoP.tx) > 0.14) {
          this.lastFacingDir = locoP.tx < 0 ? -1 : 1;
        }
        currentDist = locoDist;
        const deltaD = locoDist - baseDist;
        // Wheels & pistons ONLY spin when train is actually gliding along the rail!
        if (Math.abs(deltaD) > 0.05) {
          this.trainWheelAngle += deltaD / 8.2;
        }

        trainPose = {
          locoX: locoP.x,
          locoY: locoP.y,
          locoAngle: locoAng,
          tenderX: tenderP.x,
          tenderY: tenderP.y,
          tenderAngle: tenderAng,
          facingDir: this.lastFacingDir,
          wheelAngle: this.trainWheelAngle,
          departing: false,
        };
      } else {
        // Run victory: parked proudly & still right behind Observatorium Kristal Bismuth!
        const lastClearedId = map.last_cleared_node_id ?? HOME_NODE_ID;
        const prevId =
          map.visited_path && map.visited_path.length >= 2
            ? map.visited_path[map.visited_path.length - 2]
            : HOME_NODE_ID;
        const finalRoute = getExactTrainRoute(prevId, lastClearedId);
        if (finalRoute.length > 0) {
          const tr = finalRoute[finalRoute.length - 1];
          const parkDist = Math.max(CAR_COUPLING_DIST + 10, tr.totalLength - 78);
          const locoP = evalSplineAtDistance(tr.samples, tr.totalLength, parkDist);
          const tenderP = evalSplineAtDistance(tr.samples, tr.totalLength, parkDist - CAR_COUPLING_DIST);
          trainPose = {
            locoX: locoP.x,
            locoY: locoP.y,
            locoAngle: Math.atan2(locoP.ty, locoP.tx),
            tenderX: tenderP.x,
            tenderY: tenderP.y,
            tenderAngle: Math.atan2(tenderP.ty, tenderP.tx),
            facingDir: locoP.tx < 0 ? -1 : 1,
            wheelAngle: this.trainWheelAngle,
            departing: false,
          };
        } else {
          const pSpec = WORLD_STATIONS[lastClearedId] ?? WORLD_STATIONS[HOME_NODE_ID];
          trainPose = {
            locoX: pSpec.x + 84,
            locoY: pSpec.y - 22,
            locoAngle: 0,
            tenderX: pSpec.x + 43,
            tenderY: pSpec.y - 22,
            tenderAngle: 0,
            facingDir: 1,
            wheelAngle: this.trainWheelAngle,
            departing: false,
          };
        }
      }
    }

    this.lastTrainDist = currentDist;
    this.lastTrainTrackId = activeTrackId;
    this.lastTrainPos.x = trainPose.locoX;
    this.lastTrainPos.y = trainPose.locoY;

    // Emit locomotive steam puffs directly from the articulated 2.5D smokestack mouth!
    this.steamAcc += dt;
    const steamRate = departure ? 0.055 : 0.21;
    if (this.steamAcc >= steamRate) {
      this.steamAcc = 0;
      this.steam.push({
        x: this.lastSmokeMouth.x + (Math.random() - 0.5) * 4,
        y: this.lastSmokeMouth.y,
        r: departure ? 6 + Math.random() * 3.5 : 4.5 + Math.random() * 2,
        vx: -trainPose.facingDir * (9 + Math.random() * 10),
        vy: -(24 + Math.random() * 14),
        life: 0,
        maxLife: departure ? 1.15 : 0.95,
      });
    }

    // 7. Y-SORTED DYNAMIC HERO ARCHITECTURE, WINDMILL SAILS, STATIONS & TRAIN
    type DrawItem = { sortY: number; draw: () => void };
    const queue: DrawItem[] = [];

    // Spinning windmill sails
    for (const wm of this.anchors.windmills) {
      if (wm.x < minX || wm.x > maxX || wm.y < minY || wm.y > maxY) continue;
      if (wm.regionStage > activeStage && this.cloudOpacity > 0.88) continue;
      queue.push({
        sortY: wm.y + 4,
        draw: () => drawWindmillSails(ctx, wm.hubX, wm.hubY, wm.scale, elapsed * 0.62 + wm.x * 0.01),
      });
    }

    // Grand Royal Toybox Castle (Istana Agung Dedot!)
    const homeSpec = WORLD_STATIONS[HOME_NODE_ID];
    if (
      homeSpec.x >= minX - 180 &&
      homeSpec.x <= maxX + 180 &&
      homeSpec.y >= minY - 240 &&
      homeSpec.y <= maxY + 140
    ) {
      queue.push({
        sortY: homeSpec.y,
        draw: () => {
          drawGrandDedotCastle(
            ctx,
            homeSpec.x,
            homeSpec.y,
            elapsed,
            pointerNormX,
            hoveredId === HOME_NODE_ID,
            selectedId === HOME_NODE_ID,
          );
          ctx.save();
          ctx.translate(homeSpec.x, homeSpec.y + 48);
          ctx.font = '700 15.5px "DynaPuff", sans-serif';
          const txt = 'Istana Agung Dedot';
          const tw = ctx.measureText(txt).width;
          const wPill = tw + 48;
          const activeCastle = hoveredId === HOME_NODE_ID || selectedId === HOME_NODE_ID;
          ctx.fillStyle = activeCastle ? '#fff4b8' : '#4b2d7d';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-wPill * 0.5, 0, wPill, 30, 999);
          ctx.fill();
          ctx.stroke();

          // Custom hand-drawn miniature golden castle turret emblem (ZERO emoji!)
          const ex = -tw * 0.5 - 9;
          ctx.save();
          ctx.translate(ex, 15.5);
          ctx.fillStyle = activeCastle ? '#4b2d7d' : '#ffcf56';
          ctx.strokeStyle = activeCastle ? '#2b163e' : '#2b163e';
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          // Central spire + twin mini turrets
          ctx.beginPath();
          ctx.rect(-7, -2, 14, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = activeCastle ? '#eb324e' : '#ff7b8d';
          ctx.beginPath();
          ctx.moveTo(-8, -2);
          ctx.lineTo(-4.5, -7.5);
          ctx.lineTo(-1, -2);
          ctx.moveTo(1, -2);
          ctx.lineTo(4.5, -7.5);
          ctx.lineTo(8, -2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = activeCastle ? '#ffcf56' : '#fff7cf';
          ctx.beginPath();
          ctx.moveTo(-3.2, -2);
          ctx.lineTo(0, -9.5);
          ctx.lineTo(3.2, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#2b163e';
          ctx.beginPath();
          ctx.arc(0, 7, 2.6, Math.PI, 0);
          ctx.fill();
          ctx.restore();

          ctx.fillStyle = activeCastle ? INK : '#fff8dc';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, ex + 13, 15.5);
          ctx.restore();
        },
      });
    }

    // All 11 Guardian Stations (skipped cleanly when concealed under dense cloud fog!)
    for (const node of map.nodes) {
      const spec = WORLD_STATIONS[node.node_id];
      if (!spec) continue;
      if (spec.x < minX - 170 || spec.x > maxX + 170 || spec.y < minY - 220 || spec.y > maxY + 135) {
        continue;
      }
      if (node.stage > activeStage && this.cloudOpacity > 0.92) continue;

      const status: 'selectable' | 'cleared' | 'skipped' | 'locked' = node.cleared
        ? 'cleared'
        : node.selectable
          ? 'selectable'
          : node.skipped
            ? 'skipped'
            : 'locked';
      const labelAlpha = node.stage > activeStage ? Math.max(0, 1 - this.cloudOpacity * 1.2) : 1;

      const isBoss = node.node_type === 'boss';
      const isLiveStation =
        status === 'selectable' ||
        hoveredId === node.node_id ||
        selectedId === node.node_id ||
        isBoss ||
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

    // Articulated 2-Car Dedot Express Locomotive (hugs curves & updates live smokestack emitter!)
    queue.push({
      sortY: Math.max(trainPose.locoY, trainPose.tenderY) + 14,
      draw: () => {
        const mouth = drawArticulatedDedotTrain(ctx, trainPose, elapsed);
        this.lastSmokeMouth.x = mouth.smokeX;
        this.lastSmokeMouth.y = mouth.smokeY;
      },
    });

    queue.sort((a, b) => a.sortY - b.sortY);
    for (const item of queue) item.draw();

    // 8. LOCOMOTIVE STEAM PUFFS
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

    // 9. LIVING WORLD OVERLAY (chimney smoke, soaring birds + shadows, biome particles, lighthouse beam, sways!)
    this.livingWorld.render(ctx, elapsed, this.anchors, activeStage, this.cloudOpacity, minX, maxX, minY, maxY);

    // 10. LUXURY CONTOUR-STITCHED EMBROIDERED CLOUD FOG (100% FULL COVERAGE OF LOCKED REGIONS!)
    drawLuxuryEmbroideredCloudFog(
      ctx,
      activeStage,
      this.cloudOpacity,
      elapsed,
      pointerNormX,
      minX,
      maxX,
      minY,
      maxY,
    );

    // 11. INTERACTIVE BIOME-THEMED CARTOGRAPHIC PLAQUES ALONG LEFT FLANK OF THE MAP WORLD!
    // (Moves & zooms naturally with the island, hidden & unclickable whenever Cloud Fog covers that stage!)
    for (const plaque of WORLD_BIOME_PLAQUES) {
      const fogAlpha =
        plaque.stage > activeStage ? Math.max(0, 1 - this.cloudOpacity * 1.35) : 1;
      if (fogAlpha <= 0.03) continue;
      if (
        plaque.x + plaque.w < minX - 80 ||
        plaque.x - plaque.w > maxX + 80 ||
        plaque.y + plaque.h < minY - 60 ||
        plaque.y - plaque.h > maxY + 60
      ) {
        continue;
      }
      drawWorldBiomePlaque(
        ctx,
        plaque,
        plaque.stage === activeStage,
        hoveredRegionStage === plaque.stage,
        fogAlpha,
        elapsed,
      );
    }

    ctx.restore();
  }
}
