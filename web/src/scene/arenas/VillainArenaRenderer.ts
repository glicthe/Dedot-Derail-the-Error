/**
 * Manajer Cache & Kompositor 6-Lapisan Parallax 2.5D Sejati · Dedot: Derail the Error
 *
 * Setiap ruangan di-bake SEKALI ke 6 kanvas offscreen terpisah per (enemy_id, width, height):
 *   1. farSkyCanvas     -> parallax +1.00x (-px * 48, -py * 14)
 *   2. nearVistaCanvas  -> parallax +0.72x (-px * 34, -py * 9)
 *   3. backWallCanvas   -> parallax +0.42x (-px * 20, -py * 5)
 *   4. midObjectsCanvas -> parallax +0.20x (-px * 10, -py * 2)  [Objek 3D berdiri bebas!]
 *   5. lockedFloorCanvas-> parallax  0.00x (0, 0)               [Lantai 100% TERKUNCI MATI!]
 *   6. foreFrameCanvas  -> parallax -0.26x (+px * 15, +py * 4)  [Bingkai langit-langit depan berlawanan!]
 *
 * Hasil: Kedalaman 3D sinematik luar biasa dengan 500+ detail mikroskopis pada 60 FPS ringan!
 */

import {
  createArenaCamera,
  getArenaMeta,
  type ArenaCamera,
  type ArenaPainter6Layer,
  type ArenaThemeMeta,
} from './ArenaCommon.ts';
import { ARENAS_DALAGUNA_BISMUTH } from './ArenasDalagunaBismuth.ts';
import { ARENAS_ELPONCHO } from './ArenasElponcho.ts';
import { ARENAS_HEINOS } from './ArenasHeinos.ts';
import { ARENAS_SMARAGDIA } from './ArenasSmaragdia.ts';

const FAR_PAD_X = 64;
const FAR_PAD_Y = 24;
const NEAR_PAD_X = 46;
const NEAR_PAD_Y = 16;
const WALL_PAD_X = 32;
const WALL_PAD_Y = 12;
const MID_PAD_X = 22;
const MID_PAD_Y = 8;
const FORE_PAD_X = 28;
const FORE_PAD_Y = 12;

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

const ALL_ARENAS: Record<string, ArenaPainter6Layer> = {
  ...ARENAS_SMARAGDIA,
  ...ARENAS_HEINOS,
  ...ARENAS_ELPONCHO,
  ...ARENAS_DALAGUNA_BISMUTH,
};

function getArenaPainter(enemyId: string): ArenaPainter6Layer {
  return ALL_ARENAS[enemyId] ?? ALL_ARENAS.quad_sentinel;
}

function makeLayer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D offscreen untuk arena 6-lapisan tidak tersedia.');
  return { canvas, ctx };
}

function sizeCanvas(canvas: HTMLCanvasElement, w: number, h: number, dpr: number): void {
  const rw = Math.ceil(w * dpr);
  const rh = Math.ceil(h * dpr);
  if (canvas.width !== rw || canvas.height !== rh) {
    canvas.width = rw;
    canvas.height = rh;
  }
}

export class VillainArenaRenderer {
  private readonly farSky = makeLayer();
  private readonly nearVista = makeLayer();
  private readonly backWall = makeLayer();
  private readonly midObjects = makeLayer();
  private readonly lockedFloor = makeLayer();
  private readonly foreFrame = makeLayer();
  private readonly motes: AmbientMote[] = [];

  private bakedKey = '';
  private bakedCam: ArenaCamera | null = null;
  private bakedW = 0;
  private bakedH = 0;

  constructor() {
    for (let i = 0; i < 34; i++) {
      this.motes.push({
        x: ((i * 73.13) % 100) / 100,
        y: ((i * 41.77) % 100) / 100,
        r: 1.8 + (i % 4) * 1.15,
        speed: 0.017 + (i % 5) * 0.008,
        phase: i * 1.17,
      });
    }
  }

  public getMeta(enemyId: string | null | undefined): ArenaThemeMeta {
    return getArenaMeta(enemyId);
  }

  private ensureBaked(
    enemyId: string,
    width: number,
    height: number,
    dpr: number,
    focal: number,
    horizonY: number,
    baseCamX: number,
    baseCamY: number,
    camZ: number,
  ): ArenaCamera {
    const key = `${enemyId}|${width}|${height}|${dpr.toFixed(2)}|${Math.round(focal)}|${Math.round(horizonY)}|${Math.round(baseCamX)}|${Math.round(baseCamY)}`;
    if (this.bakedKey === key && this.bakedCam) {
      return this.bakedCam;
    }

    const cam = createArenaCamera(width, height, focal, horizonY, baseCamX, baseCamY, camZ);
    const painter = getArenaPainter(enemyId);

    // 1. Lapisan Langit Jauh (1.00x)
    sizeCanvas(this.farSky.canvas, width + FAR_PAD_X * 2, height + FAR_PAD_Y * 2, dpr);
    this.farSky.ctx.save();
    this.farSky.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.farSky.ctx.clearRect(0, 0, width + FAR_PAD_X * 2, height + FAR_PAD_Y * 2);
    this.farSky.ctx.translate(FAR_PAD_X, FAR_PAD_Y);
    painter.paintFarSky(this.farSky.ctx, cam);
    this.farSky.ctx.restore();

    // 2. Lapisan Pemandangan Luar Menengah (0.72x)
    sizeCanvas(this.nearVista.canvas, width + NEAR_PAD_X * 2, height + NEAR_PAD_Y * 2, dpr);
    this.nearVista.ctx.save();
    this.nearVista.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.nearVista.ctx.clearRect(0, 0, width + NEAR_PAD_X * 2, height + NEAR_PAD_Y * 2);
    this.nearVista.ctx.translate(NEAR_PAD_X, NEAR_PAD_Y);
    painter.paintNearVista(this.nearVista.ctx, cam);
    this.nearVista.ctx.restore();

    // 3. Lapisan Dinding Sudut 2-Titik Belakang (0.42x)
    sizeCanvas(this.backWall.canvas, width + WALL_PAD_X * 2, height + WALL_PAD_Y * 2, dpr);
    this.backWall.ctx.save();
    this.backWall.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.backWall.ctx.clearRect(0, 0, width + WALL_PAD_X * 2, height + WALL_PAD_Y * 2);
    this.backWall.ctx.translate(WALL_PAD_X, WALL_PAD_Y);
    painter.paintBackWall(this.backWall.ctx, cam);
    this.backWall.ctx.restore();

    // 4. Lapisan Objek 3D Terpisah Berdiri Bebas (0.20x)
    sizeCanvas(this.midObjects.canvas, width + MID_PAD_X * 2, height + MID_PAD_Y * 2, dpr);
    this.midObjects.ctx.save();
    this.midObjects.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.midObjects.ctx.clearRect(0, 0, width + MID_PAD_X * 2, height + MID_PAD_Y * 2);
    this.midObjects.ctx.translate(MID_PAD_X, MID_PAD_Y);
    painter.paintMidObjects(this.midObjects.ctx, cam);
    this.midObjects.ctx.restore();

    // 5. Lapisan Lantai Pijakan & Podium Terkunci (0.00x ZERO PARALLAX!)
    sizeCanvas(this.lockedFloor.canvas, width, height, dpr);
    this.lockedFloor.ctx.save();
    this.lockedFloor.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.lockedFloor.ctx.clearRect(0, 0, width, height);
    painter.paintLockedFloor(this.lockedFloor.ctx, cam);
    this.lockedFloor.ctx.restore();

    // 6. Lapisan Bingkai Langit-Langit & Sudut Depan (-0.26x BERLAWANAN!)
    sizeCanvas(this.foreFrame.canvas, width + FORE_PAD_X * 2, height + FORE_PAD_Y * 2, dpr);
    this.foreFrame.ctx.save();
    this.foreFrame.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.foreFrame.ctx.clearRect(0, 0, width + FORE_PAD_X * 2, height + FORE_PAD_Y * 2);
    this.foreFrame.ctx.translate(FORE_PAD_X, FORE_PAD_Y);
    painter.paintForeFrame(this.foreFrame.ctx, cam);
    this.foreFrame.ctx.restore();

    this.bakedKey = key;
    this.bakedCam = cam;
    this.bakedW = width;
    this.bakedH = height;
    return cam;
  }

  /**
   * Merender Lapisan 1 -> 5 + animasi kehidupan 60 FPS di belakang karakter & papan.
   */
  public renderBackToFloor(
    c: CanvasRenderingContext2D,
    enemyId: string,
    width: number,
    height: number,
    dpr: number,
    focal: number,
    horizonY: number,
    baseCamX: number,
    baseCamY: number,
    camZ: number,
    t: number,
    parallaxX: number,
    parallaxY: number,
    reduceMotion: boolean,
  ): void {
    const cam = this.ensureBaked(
      enemyId,
      width,
      height,
      dpr,
      focal,
      horizonY,
      baseCamX,
      baseCamY,
      camZ,
    );
    const px = reduceMotion ? 0 : Math.max(-1, Math.min(1, parallaxX));
    const py = reduceMotion ? 0 : Math.max(-1, Math.min(1, parallaxY));

    // Lapisan 1: Langit Jauh (1.00x)
    c.drawImage(
      this.farSky.canvas,
      0,
      0,
      this.farSky.canvas.width,
      this.farSky.canvas.height,
      -FAR_PAD_X - px * 48,
      -FAR_PAD_Y - py * 14,
      this.bakedW + FAR_PAD_X * 2,
      this.bakedH + FAR_PAD_Y * 2,
    );

    // Lapisan 2: Pemandangan Luar Menengah (0.72x)
    c.drawImage(
      this.nearVista.canvas,
      0,
      0,
      this.nearVista.canvas.width,
      this.nearVista.canvas.height,
      -NEAR_PAD_X - px * 34,
      -NEAR_PAD_Y - py * 9,
      this.bakedW + NEAR_PAD_X * 2,
      this.bakedH + NEAR_PAD_Y * 2,
    );

    // Lapisan 3: Dinding Sudut 2-Titik Belakang (0.42x)
    c.drawImage(
      this.backWall.canvas,
      0,
      0,
      this.backWall.canvas.width,
      this.backWall.canvas.height,
      -WALL_PAD_X - px * 20,
      -WALL_PAD_Y - py * 5,
      this.bakedW + WALL_PAD_X * 2,
      this.bakedH + WALL_PAD_Y * 2,
    );

    // Lapisan 4: Objek 3D Terpisah Berdiri Bebas (0.20x)
    c.drawImage(
      this.midObjects.canvas,
      0,
      0,
      this.midObjects.canvas.width,
      this.midObjects.canvas.height,
      -MID_PAD_X - px * 10,
      -MID_PAD_Y - py * 2,
      this.bakedW + MID_PAD_X * 2,
      this.bakedH + MID_PAD_Y * 2,
    );

    // Lapisan 5: Lantai Pijakan & Podium Terkunci (0.00x -> ZERO goyang, ZERO melayang!)
    c.drawImage(
      this.lockedFloor.canvas,
      0,
      0,
      this.lockedFloor.canvas.width,
      this.lockedFloor.canvas.height,
      0,
      0,
      this.bakedW,
      this.bakedH,
    );

    // Lapisan Dinamis 60 FPS (sorotan boss, gir, petir, kincir, aurora, riak, konstelasi)
    const painter = getArenaPainter(enemyId);
    painter.drawDynamicLife(c, cam, t, px, py, reduceMotion);

    // Partikel Suasana Istana
    const meta = getArenaMeta(enemyId);
    this.drawAmbientMotes(c, meta, width, height, t, px, reduceMotion);
  }

  /**
   * Merender Lapisan 6 (-0.26x parallax berlawanan arah) di atas panggung
   * untuk bingkai langit-langit & sudut atas teater 3D!
   */
  public renderForeFrame(
    c: CanvasRenderingContext2D,
    parallaxX: number,
    parallaxY: number,
    reduceMotion: boolean,
  ): void {
    if (!this.bakedCam) return;
    const px = reduceMotion ? 0 : Math.max(-1, Math.min(1, parallaxX));
    const py = reduceMotion ? 0 : Math.max(-1, Math.min(1, parallaxY));
    c.drawImage(
      this.foreFrame.canvas,
      0,
      0,
      this.foreFrame.canvas.width,
      this.foreFrame.canvas.height,
      -FORE_PAD_X + px * 15,
      -FORE_PAD_Y + py * 4,
      this.bakedW + FORE_PAD_X * 2,
      this.bakedH + FORE_PAD_Y * 2,
    );
  }

  private drawAmbientMotes(
    c: CanvasRenderingContext2D,
    meta: ArenaThemeMeta,
    width: number,
    height: number,
    t: number,
    px: number,
    reduceMotion: boolean,
  ): void {
    const animT = reduceMotion ? 0 : t;
    c.save();
    for (const m of this.motes) {
      const dirDown = meta.moteKind === 'snow' || meta.moteKind === 'leaf';
      const rawY = dirDown ? (m.y + animT * m.speed * 1.4) % 1 : (((m.y - animT * m.speed) % 1) + 1) % 1;
      const sway = Math.sin(animT * 1.1 + m.phase) * (meta.moteKind === 'leaf' ? 28 : 14);
      const x = ((m.x * width + sway - px * 22) % width + width) % width;
      const y = rawY * height * 0.82;
      const alpha = 0.24 + 0.36 * (0.5 + 0.5 * Math.sin(animT * 2.4 + m.phase));
      c.globalAlpha = alpha;

      if (meta.moteKind === 'bubble') {
        c.strokeStyle = meta.moteColor;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(x, y, m.r * 2.2, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(x - m.r * 0.7, y - m.r * 0.7, m.r * 0.55, 0, Math.PI * 2);
        c.fill();
      } else if (meta.moteKind === 'note') {
        c.fillStyle = meta.moteColor;
        c.font = `700 ${Math.round(11 + m.r * 2.1)}px "DynaPuff", sans-serif`;
        c.fillText(m.phase % 2 > 1 ? '♫' : '♪', x, y);
      } else if (meta.moteKind === 'snow') {
        c.fillStyle = meta.moteColor;
        c.beginPath();
        c.arc(x, y, m.r * 1.15, 0, Math.PI * 2);
        c.fill();
      } else if (meta.moteKind === 'leaf') {
        c.save();
        c.translate(x, y);
        c.rotate(animT * 1.4 + m.phase);
        c.fillStyle = m.phase % 2 > 1 ? '#ff7043' : '#ffbf3f';
        c.beginPath();
        c.ellipse(0, 0, m.r * 2.2, m.r * 1.05, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (meta.moteKind === 'prism' || meta.moteKind === 'star') {
        c.save();
        c.translate(x, y);
        c.rotate(animT * 0.9 + m.phase);
        c.fillStyle = meta.moteColor;
        const r = m.r * 1.8;
        c.beginPath();
        c.moveTo(0, -r);
        c.lineTo(r * 0.32, -r * 0.32);
        c.lineTo(r, 0);
        c.lineTo(r * 0.32, r * 0.32);
        c.lineTo(0, r);
        c.lineTo(-r * 0.32, r * 0.32);
        c.lineTo(-r, 0);
        c.lineTo(-r * 0.32, -r * 0.32);
        c.closePath();
        c.fill();
        c.restore();
      } else {
        c.fillStyle = meta.moteColor;
        c.beginPath();
        c.arc(x, y, m.r, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  public invalidate(): void {
    this.bakedKey = '';
  }
}
