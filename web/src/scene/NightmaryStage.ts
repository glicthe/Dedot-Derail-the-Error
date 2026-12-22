/**
 * Panggung 2.5D "Nightmary Toybox" — 5 Ruangan Pseudo-3D Berbeda untuk Setiap Stage!
 * Terinspirasi langsung dari Nightmary Rhymes:
 *   - Stage 1 (dan Title): Kamar Tidur Utama & Benteng Selimut (lampu peri, rak buku + sulur, sofa ungu, karpet bintang)
 *   - Stage 2: Ruang TV Statis (layar TV biru berkedip, keranjang rotan, pintu roket kuning)
 *   - Stage 3: Loteng Musik Bulan Purnama (jendela bulan perak, jam bandul kayu, peti tua, not melayang)
 *   - Stage 4: Kamar Mandi Gelembung (ubin biru malam, lampu tidur bebek, bak mandi berbusa, keranjang cucian)
 *   - Stage 5 (BOSS): Istana Bantal Tengah Malam (pilar balok bercahaya, kanopi benteng selimut, pesawat mainan merah!)
 * - Otomatis mengganti tema musik adaptif per ruangan melalui `soundEngine.setStageTheme(...)`
 * - Animasi penuh saat kena hit & mati + efek LEBUR bara-emas pixel-accurate (`NightmaryPostRenderer`).
 */

import type {
  CombatActionEvent,
  CombatPayload,
  EnemyData,
  ProjectedAnchors,
  ScreenMode,
} from '../types/game.ts';
import { soundEngine } from '../audio/SoundEngine.ts';
import { gameFeel } from './GameFeel.ts';
import {
  drawCardboardKnightBaby,
  drawNightmaryEnemy,
  type NightmaryAnimKind,
  type NightmaryEntityState,
} from './NightmaryEntities.ts';
import { NightmaryPostRenderer } from './NightmaryShader.ts';

export interface ImpactPopupPayload {
  target: 'hero' | 'enemy';
  text: string;
  color: string;
  large?: boolean;
}

export interface HudDomRefs {
  heroFeetEl: HTMLElement | null;
  heroHeadEl: HTMLElement | null;
  enemyFeetEl: HTMLElement | null;
  enemyHeadEl: HTMLElement | null;
}

interface RoomThemeSpec {
  id: number;
  name: string;
  lightUv: [number, number];
  lightColor: [number, number, number];
  ambientTint: [number, number, number];
  rimColor: string;
  moteColor: string;
  moteKind: 'dust' | 'spark' | 'note' | 'bubble' | 'ember';
}

const ROOM_THEMES: Record<number, RoomThemeSpec> = {
  1: {
    id: 1,
    name: 'Kamar Tidur & Benteng Selimut',
    lightUv: [0.84, 0.72],
    lightColor: [1.0, 0.78, 0.42],
    ambientTint: [0.82, 0.78, 0.96],
    rimColor: '#ffd67d',
    moteColor: '#ffe69c',
    moteKind: 'dust',
  },
  2: {
    id: 2,
    name: 'Ruang TV Statis',
    lightUv: [0.24, 0.74],
    lightColor: [0.46, 0.74, 1.0],
    ambientTint: [0.76, 0.82, 0.98],
    rimColor: '#78c6ff',
    moteColor: '#a8dcff',
    moteKind: 'spark',
  },
  3: {
    id: 3,
    name: 'Loteng Musik Bulan Purnama',
    lightUv: [0.5, 0.84],
    lightColor: [0.68, 0.92, 0.96],
    ambientTint: [0.74, 0.82, 0.94],
    rimColor: '#a8f0eb',
    moteColor: '#ffe082',
    moteKind: 'note',
  },
  4: {
    id: 4,
    name: 'Kamar Mandi Gelembung Bintang',
    lightUv: [0.76, 0.68],
    lightColor: [0.52, 0.96, 0.88],
    ambientTint: [0.74, 0.88, 0.94],
    rimColor: '#88f5e0',
    moteColor: '#c9f6ff',
    moteKind: 'bubble',
  },
  5: {
    id: 5,
    name: 'Istana Bantal Tengah Malam',
    lightUv: [0.5, 0.82],
    lightColor: [1.0, 0.64, 0.34],
    ambientTint: [0.84, 0.72, 0.92],
    rimColor: '#ffad5c',
    moteColor: '#ffbe55',
    moteKind: 'ember',
  },
};

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  shape: 'star' | 'ember' | 'button' | 'bubble';
  life: number;
  maxLife: number;
  gravity: number;
}

interface SlashArc {
  x: number;
  y: number;
  radius: number;
  color: string;
  angle: number;
  life: number;
  maxLife: number;
  flip: boolean;
}

interface StarBolt {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  color: string;
  life: number;
  maxLife: number;
  history: Array<[number, number]>;
  onArrive?: () => void;
}

interface AmbientMote {
  x: number; // 0..1
  y: number; // 0..1
  r: number;
  speed: number;
  phase: number;
}

interface CaliperFx {
  aScreen: number;
  bScreen: number;
  midScreen: number;
  topY: number;
  botY: number;
  life: number;
  maxLife: number;
  clamped: boolean;
  onClamp?: () => void;
}

interface TangentBeamFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
}

function parseStageIndex(combat: CombatPayload | null): number {
  if (!combat) return 1;
  if (combat.enemy.is_boss || combat.enemy.enemy_type === 'Optimization Boss') return 5;
  const m = /(\d+)\s*\//.exec(combat.stage_label || '');
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 5) return n;
  }
  if (combat.enemy.enemy_type === 'ODE Growth') return 4;
  if (combat.enemy.enemy_type === 'Wave Shield') return 3;
  return 1;
}

export class NightmaryStage {
  private readonly container: HTMLElement;
  private readonly postRenderer: NightmaryPostRenderer;
  private readonly sceneCanvas: HTMLCanvasElement;
  private readonly sceneCtx: CanvasRenderingContext2D;
  private readonly enemyCanvas: HTMLCanvasElement;
  private readonly enemyCtx: CanvasRenderingContext2D;
  private readonly onImpactPopup?: (popup: ImpactPopupPayload) => void;

  private mode: ScreenMode = 'TITLE';
  private combat: CombatPayload | null = null;
  private activeRoomId = 1;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;
  private lastNow = 0;
  private rafId = 0;
  private destroyed = false;

  // Kamera Pseudo-3D & Parallax Kursor
  private mouseTargetX = 0;
  private mouseTargetY = 0;
  private parallaxX = 0;
  private parallaxY = 0;
  private camX = 0;
  private camY = 172;
  private readonly camZ = -345;
  private focal = 685;
  private horizonY = 295;

  // Geometri terproyeksi
  private boardRect = { x: 340, y: 112, w: 600, h: 270 };
  private heroPos = { x: 225, y: 472, scale: 0.94 };
  private enemyPos = { x: 1055, y: 472, scale: 0.94 };

  // Animasi karakter
  private heroAnim: { kind: NightmaryAnimKind; t: number; dur: number; fired: boolean; onAct?: () => void } = {
    kind: 'idle',
    t: 0,
    dur: 1,
    fired: true,
  };
  private enemyAnim: { kind: NightmaryAnimKind; t: number; dur: number; fired: boolean; onAct?: () => void } = {
    kind: 'idle',
    t: 0,
    dur: 1,
    fired: true,
  };
  private heroHitFlash = 0;
  private enemyHitFlash = 0;
  private enemyBurnProgress = 0;
  private enemyBurning = false;

  // Shockwave optis WebGL2
  private shockCenter: [number, number] = [0.5, 0.5];
  private shockProgress = 0;
  private shockStrength = 0;

  // VFX & partikel suasana ruangan
  private particles: ParticleFx[] = [];
  private slashes: SlashArc[] = [];
  private bolts: StarBolt[] = [];
  private caliperFx: CaliperFx | null = null;
  private tangentFx: TangentBeamFx | null = null;
  private ambientMotes: AmbientMote[] = [];

  private hudRefs: HudDomRefs = {
    heroFeetEl: null,
    heroHeadEl: null,
    enemyFeetEl: null,
    enemyHeadEl: null,
  };
  public latestAnchors: ProjectedAnchors = {
    heroFeet: { x: 225, y: 476 },
    heroHead: { x: 225, y: 245 },
    enemyFeet: { x: 1055, y: 476 },
    enemyHead: { x: 1055, y: 245 },
  };

  private readonly onResizeBound: () => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;

  constructor(container: HTMLElement, onImpactPopup?: (popup: ImpactPopupPayload) => void) {
    this.container = container;
    this.onImpactPopup = onImpactPopup;

    this.postRenderer = new NightmaryPostRenderer(container);
    this.sceneCanvas = document.createElement('canvas');
    this.enemyCanvas = document.createElement('canvas');
    const sCtx = this.sceneCanvas.getContext('2d');
    const eCtx = this.enemyCanvas.getContext('2d');
    if (!sCtx || !eCtx) throw new Error('Canvas 2D offscreen tidak tersedia.');
    this.sceneCtx = sCtx;
    this.enemyCtx = eCtx;

    // Seed 28 partikel suasana ruangan
    for (let i = 0; i < 28; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 2 + Math.random() * 4,
        speed: 0.02 + Math.random() * 0.045,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.onResizeBound = this.handleResize.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('mousemove', this.onMouseMoveBound, { passive: true });
    this.container.style.display = 'none';
    this.handleResize();
    this.lastNow = performance.now();
  }

  private startLoopIfNeeded(): void {
    if (this.destroyed || this.rafId !== 0) return;
    this.lastNow = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private stopLoop(): void {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public bindHudDomRefs(refs: HudDomRefs): void {
    this.hudRefs = refs;
    this.syncHudDomPositions();
  }

  public setMode(mode: ScreenMode): void {
    this.mode = mode;
    if (mode === 'TITLE') {
      this.container.style.display = 'none';
      this.stopLoop();
      this.activeRoomId = 1;
      soundEngine.setStageTheme(0);
      this.enemyBurning = false;
      this.enemyBurnProgress = 0;
      this.slashes = [];
      this.bolts = [];
      this.caliperFx = null;
      this.tangentFx = null;
      this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      this.enemyAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
    } else if (mode === 'MAP') {
      this.container.style.display = 'none';
      this.stopLoop();
      soundEngine.setStageTheme(0);
    } else if (mode === 'COMBAT') {
      this.container.style.display = 'block';
      if (this.combat) {
        this.activeRoomId = parseStageIndex(this.combat);
        soundEngine.setStageTheme(this.activeRoomId);
      }
      this.handleResize();
      this.startLoopIfNeeded();
    }
    this.updateCameraMetrics();
  }

  public syncCombat(combat: CombatPayload): void {
    const isNewEnemy = this.combat?.enemy.enemy_id !== combat.enemy.enemy_id;
    const nextRoom = parseStageIndex(combat);
    this.combat = combat;
    this.activeRoomId = nextRoom;
    if (this.mode === 'COMBAT') {
      soundEngine.setStageTheme(nextRoom);
    }

    if (isNewEnemy || (combat.iteration_count === 0 && !combat.is_victory)) {
      this.enemyBurning = false;
      this.enemyBurnProgress = 0;
      this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      this.enemyAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      this.caliperFx = null;
      this.tangentFx = null;
    }
    if (combat.is_victory && !this.enemyBurning) {
      this.enemyBurning = true;
      this.enemyAnim = { kind: 'death', t: 0, dur: 1.4, fired: true };
    }
    if (combat.is_defeat && this.heroAnim.kind !== 'death') {
      this.heroAnim = { kind: 'death', t: 0, dur: 1.1, fired: true };
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.width <= 0 || this.height <= 0) return;
    this.mouseTargetX = Math.max(-1, Math.min(1, (e.clientX / this.width) * 2 - 1));
    this.mouseTargetY = Math.max(-1, Math.min(1, (e.clientY / this.height) * 2 - 1));
  }

  private handleResize(): void {
    this.width = Math.max(320, this.container.clientWidth || window.innerWidth);
    this.height = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const rw = Math.floor(this.width * this.dpr);
    const rh = Math.floor(this.height * this.dpr);
    this.sceneCanvas.width = rw;
    this.sceneCanvas.height = rh;
    this.enemyCanvas.width = rw;
    this.enemyCanvas.height = rh;
    this.postRenderer.resize(this.width, this.height, this.dpr);
    this.updateCameraMetrics();
  }

  private project3D(wx: number, wy: number, wz: number): { x: number; y: number; s: number } {
    const dz = Math.max(80, wz - this.camZ);
    const s = this.focal / dz;
    return {
      x: this.width * 0.5 + (wx - this.camX) * s,
      y: this.horizonY - (wy - this.camY) * s,
      s,
    };
  }

  private updateCameraMetrics(): void {
    const isCombat = this.mode === 'COMBAT';
    const baseUnit = Math.min(this.width / 1280, this.height / 720);
    this.focal = Math.max(460, 690 * Math.max(0.75, baseUnit));
    this.horizonY = isCombat ? this.height * 0.37 : this.height * 0.46;

    const reduceMotion = gameFeel.getSettings().reduceMotion;
    const px = reduceMotion ? 0 : this.parallaxX;
    const py = reduceMotion ? 0 : this.parallaxY;
    this.camX = px * 58;
    this.camY = 172 - py * 16;

    // Papan Proyeksi Malam di tengah (z = 445)
    const pTL = this.project3D(isCombat ? -315 : -270, isCombat ? 336 : 300, 445);
    const pBR = this.project3D(isCombat ? 315 : 270, isCombat ? 56 : 42, 445);
    const minTop = isCombat ? Math.max(96, this.height * 0.138) : Math.max(70, this.height * 0.12);
    const maxBot = isCombat ? this.height - Math.max(244, this.height * 0.328) : this.height - 96;
    const ey = Math.max(minTop, Math.min(pTL.y, maxBot - 148));
    const eh = Math.max(142, Math.min(pBR.y, maxBot) - ey);
    const ew = Math.max(260, Math.min(this.width * 0.48, pBR.x - pTL.x));
    const ex = (pTL.x + pBR.x) * 0.5 - ew * 0.5;
    this.boardRect = { x: ex, y: ey, w: ew, h: eh };

    // Aktor berdiri di lantai ruangan (z = 335)
    const actorSpanX = Math.max(365, Math.min(475, (this.width * 0.355) / (this.focal / (335 - this.camZ))));
    const hProj = this.project3D(-actorSpanX, 0, 335);
    const eProj = this.project3D(actorSpanX, 0, 335);
    const actorFloorY = isCombat
      ? Math.min(hProj.y, this.height - Math.max(236, this.height * 0.315))
      : Math.min(hProj.y, this.height - 76);
    const artScale = Math.max(0.68, Math.min(1.06, (eh / 264) * 0.94));

    this.heroPos = { x: Math.max(112, hProj.x), y: actorFloorY, scale: artScale };
    this.enemyPos = { x: Math.min(this.width - 112, eProj.x), y: actorFloorY, scale: artScale };

    const headOffset = 196 * artScale;
    this.latestAnchors = {
      heroFeet: { x: this.heroPos.x, y: this.heroPos.y + 8 },
      heroHead: { x: this.heroPos.x, y: this.heroPos.y - headOffset },
      enemyFeet: { x: this.enemyPos.x, y: this.enemyPos.y + 8 },
      enemyHead: { x: this.enemyPos.x, y: this.enemyPos.y - headOffset - 16 },
    };
    this.syncHudDomPositions();
  }

  private syncHudDomPositions(): void {
    const { heroFeet, heroHead, enemyFeet, enemyHead } = this.latestAnchors;
    if (this.hudRefs.heroFeetEl) {
      this.hudRefs.heroFeetEl.style.transform = `translate3d(${heroFeet.x.toFixed(1)}px, ${(heroFeet.y + 4).toFixed(1)}px, 0) translateX(-50%)`;
    }
    if (this.hudRefs.heroHeadEl) {
      this.hudRefs.heroHeadEl.style.transform = `translate3d(${heroHead.x.toFixed(1)}px, ${Math.max(60, heroHead.y - 6).toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
    if (this.hudRefs.enemyFeetEl) {
      this.hudRefs.enemyFeetEl.style.transform = `translate3d(${enemyFeet.x.toFixed(1)}px, ${(enemyFeet.y + 4).toFixed(1)}px, 0) translateX(-50%)`;
    }
    if (this.hudRefs.enemyHeadEl) {
      this.hudRefs.enemyHeadEl.style.transform = `translate3d(${enemyHead.x.toFixed(1)}px, ${Math.max(60, enemyHead.y - 6).toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  private mapMathToBoard(mx: number, my: number, enemy: EnemyData): [number, number] {
    const padX = 24;
    const padTop = 24;
    const padBot = 30;
    const innerX = this.boardRect.x + padX;
    const innerY = this.boardRect.y + padTop;
    const innerW = Math.max(80, this.boardRect.w - padX * 2);
    const innerH = Math.max(60, this.boardRect.h - padTop - padBot);
    const [x0, x1] = enemy.x_domain;
    const [y0, y1] = enemy.y_domain;
    const tx = (mx - x0) / Math.max(1e-6, x1 - x0);
    const ty = (my - y0) / Math.max(1e-6, y1 - y0);
    return [
      innerX + Math.max(-0.04, Math.min(1.04, tx)) * innerW,
      innerY + (1 - Math.max(-0.08, Math.min(1.08, ty))) * innerH,
    ];
  }

  // ==================== VFX DRAMATIS & KOREOGRAFI ====================

  private triggerShockwave(screenX: number, screenY: number, strength = 0.88): void {
    if (gameFeel.getSettings().reduceMotion) return;
    this.shockCenter = [screenX / Math.max(1, this.width), 1.0 - screenY / Math.max(1, this.height)];
    this.shockProgress = 0.01;
    this.shockStrength = strength;
  }

  private spawnBurst(
    x: number,
    y: number,
    count = 24,
    speed = 250,
    shapeBias?: 'star' | 'ember' | 'button' | 'bubble',
  ): void {
    const cols = ['#ffcf56', '#ff5964', '#52b2ff', '#a87bff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.28 + Math.random() * 0.88);
      const shape = shapeBias ?? (i % 4 === 0 ? 'button' : i % 2 === 0 ? 'star' : 'ember');
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (shape === 'ember' || shape === 'bubble' ? 90 : 120),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        size: shape === 'button' ? 5.5 : 3 + Math.random() * 4.5,
        color: shape === 'ember' ? (i % 2 === 0 ? '#ff6338' : '#ffd55a') : cols[i % cols.length],
        shape,
        life: 0.52 + Math.random() * 0.58,
        maxLife: 1.1,
        gravity: shape === 'ember' || shape === 'bubble' ? -60 : 390,
      });
    }
    if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180);
  }

  public playActionEvent(event: CombatActionEvent): void {
    const heroMid = { x: this.heroPos.x + 20, y: this.heroPos.y - 96 * this.heroPos.scale };
    const enemyMid = { x: this.enemyPos.x - 16, y: this.enemyPos.y - 118 * this.enemyPos.scale };
    const boardMid = {
      x: this.boardRect.x + this.boardRect.w * 0.5,
      y: this.boardRect.y + this.boardRect.h * 0.5,
    };

    if (event.type === 'play_card') {
      if (!event.ok) {
        soundEngine.playSpell('divergence');
        gameFeel.feedback('small');
        this.onImpactPopup?.({ target: 'hero', text: event.message || 'Kartu Tertahan', color: '#ff6b7a' });
        return;
      }

      const mk = event.method_key ?? '';
      const isIntegration =
        mk === 'rectangle_integration' ||
        mk === 'trapezoid_integration' ||
        mk === 'simpson_integration';
      const isModifier =
        event.card_type === 'Modifier' ||
        mk === 'adjust_partition' ||
        mk === 'tune_alpha' ||
        mk === 'forward_diff' ||
        mk === 'backward_diff' ||
        mk === 'central_diff';

      if (event.is_divergent) {
        soundEngine.playSpell('divergence');
        this.heroAnim = { kind: 'hurt', t: 0, dur: 0.62, fired: true };
        this.heroHitFlash = 1;
        gameFeel.feedback('large', { flashColor: [0.95, 0.25, 0.35] });
        this.triggerShockwave(heroMid.x, heroMid.y, 0.92);
        this.spawnBurst(heroMid.x, heroMid.y, 26, 260, 'ember');
        this.onImpactPopup?.({
          target: 'hero',
          text: `DIVERGENSI! -${event.hp_lost ?? 15}`,
          color: '#ff4d63',
          large: true,
        });
        return;
      }

      if (isIntegration) {
        soundEngine.playWindup();
        this.heroAnim = {
          kind: 'block',
          t: 0,
          dur: 0.52,
          fired: false,
          onAct: () => {
            soundEngine.playSpell('shield');
            gameFeel.feedback('small');
            this.spawnBurst(heroMid.x, heroMid.y, 22, 180, 'star');
            this.onImpactPopup?.({
              target: 'hero',
              text: `+${(event.block_gained ?? 0).toFixed(1)} PERISAI BINTANG`,
              color: '#52e8bc',
              large: (event.block_gained ?? 0) >= 8,
            });
          },
        };
        return;
      }

      if (isModifier) {
        soundEngine.playWindup();
        this.heroAnim = {
          kind: 'cast',
          t: 0,
          dur: 0.45,
          fired: false,
          onAct: () => {
            soundEngine.playSpell('modifier');
            gameFeel.feedback('small');
            this.spawnBurst(heroMid.x, heroMid.y - 16, 18, 175, 'star');
            this.onImpactPopup?.({
              target: 'hero',
              text: mk === 'central_diff' ? '★ 2× PANAH BINTANG!' : event.card_name || 'SIAPKAN!',
              color: '#c792ff',
              large: mk === 'central_diff',
            });
          },
        };
        return;
      }

      const boltCol =
        mk === 'fourier_decompose'
          ? '#52b2ff'
          : mk === 'simulated_annealing'
            ? '#ffad42'
            : mk === 'rk4_step'
              ? '#4de3a7'
              : '#ffcf56';

      soundEngine.playWindup();
      this.heroAnim = {
        kind: 'attack',
        t: 0,
        dur: 0.56,
        fired: false,
        onAct: () => {
          const enemy = this.combat?.enemy;
          const geom = this.combat?.last_result?.visual_geometry ?? {};

          if (mk === 'bisection' && enemy) {
            const aVal = Number(geom.a ?? this.combat?.bracket_a ?? enemy.x_domain[0]);
            const bVal = Number(geom.b ?? this.combat?.bracket_b ?? enemy.x_domain[1]);
            const mVal = Number(geom.mid ?? (aVal + bVal) * 0.5);
            const [ax] = this.mapMathToBoard(aVal, 0, enemy);
            const [bx] = this.mapMathToBoard(bVal, 0, enemy);
            const [mx] = this.mapMathToBoard(mVal, 0, enemy);
            soundEngine.playSpell('bisection');
            this.caliperFx = {
              aScreen: ax,
              bScreen: bx,
              midScreen: mx,
              topY: this.boardRect.y + 18,
              botY: this.boardRect.y + this.boardRect.h - 24,
              life: 0.85,
              maxLife: 0.85,
              clamped: false,
              onClamp: () => this.hitEnemy(event, enemyMid, boltCol),
            };
            return;
          }

          if (mk === 'newton_raphson' && enemy) {
            const x0 = Number(geom.x0 ?? this.combat?.current_x ?? 0);
            const y0 = Number(geom.y0 ?? 0);
            const x1 = Number(geom.x1 ?? x0);
            const [sx0, sy0] = this.mapMathToBoard(x0, y0, enemy);
            const [sx1, sy1] = this.mapMathToBoard(x1, 0, enemy);
            soundEngine.playSpell('newton');
            this.tangentFx = { x0: sx0, y0: sy0, x1: sx1, y1: sy1, life: 0.72, maxLife: 0.72 };
            this.spawnBurst(sx1, sy1, 16, 175, 'star');
          } else if (mk === 'fourier_decompose') {
            soundEngine.playSpell('fourier');
          } else if (mk === 'simulated_annealing') {
            soundEngine.playSpell('annealing');
          } else {
            soundEngine.playSpell('attack');
          }

          // Panah Bintang Bercahaya meluncur dari Busur Bayi Calx ke Mainan Musuh!
          this.bolts.push({
            x0: heroMid.x + 36,
            y0: heroMid.y - 6,
            cx: boardMid.x,
            cy: Math.min(heroMid.y, enemyMid.y) - 72,
            x1: enemyMid.x,
            y1: enemyMid.y,
            color: boltCol,
            life: 0.24,
            maxLife: 0.24,
            history: [],
            onArrive: () => this.hitEnemy(event, enemyMid, boltCol),
          });
        },
      };
      return;
    }

    if (event.type === 'enemy_attack' || event.type === 'end_turn') {
      if (event.skipped) return;
      const dmg = event.stability_lost ?? 0;
      const blocked = event.blocked ?? 0;
      this.enemyAnim = {
        kind: 'attack',
        t: 0,
        dur: 0.62,
        fired: false,
        onAct: () => {
          this.bolts.push({
            x0: enemyMid.x - 24,
            y0: enemyMid.y - 12,
            cx: boardMid.x,
            cy: Math.min(heroMid.y, enemyMid.y) - 56,
            x1: heroMid.x,
            y1: heroMid.y,
            color: '#ff4259',
            life: 0.26,
            maxLife: 0.26,
            history: [],
            onArrive: () => {
              if (dmg > 0) {
                soundEngine.playSpell('enemy_hit');
                this.heroAnim = {
                  kind: event.defeat || event.is_defeat ? 'death' : 'hurt',
                  t: 0,
                  dur: event.defeat || event.is_defeat ? 1.1 : 0.58,
                  fired: true,
                };
                this.heroHitFlash = 1;
                gameFeel.feedback(dmg >= 14 ? 'large' : 'medium', { flashColor: [0.96, 0.25, 0.35] });
                this.triggerShockwave(heroMid.x, heroMid.y, dmg >= 14 ? 0.88 : 0.48);
                this.slashes.push({
                  x: heroMid.x,
                  y: heroMid.y,
                  radius: 74,
                  color: '#ff4259',
                  angle: 0.35,
                  life: 0.36,
                  maxLife: 0.36,
                  flip: true,
                });
                this.spawnBurst(heroMid.x, heroMid.y, 22, 240, 'ember');
                this.onImpactPopup?.({
                  target: 'hero',
                  text: `-${dmg} STABILITY`,
                  color: '#ff5964',
                  large: dmg >= 14,
                });
              } else {
                soundEngine.playSpell('shield');
                this.heroAnim = { kind: 'block', t: 0, dur: 0.46, fired: true };
                gameFeel.feedback('small');
                this.spawnBurst(heroMid.x, heroMid.y, 20, 175, 'star');
                this.onImpactPopup?.({
                  target: 'hero',
                  text: `PARRY BINTANG (${blocked.toFixed(1)})!`,
                  color: '#52e8bc',
                  large: true,
                });
              }
              if (event.defeat || event.is_defeat) {
                soundEngine.playSpell('defeat');
              }
            },
          });
        },
      };
    }
  }

  private hitEnemy(
    event: CombatActionEvent,
    enemyMid: { x: number; y: number },
    color: string,
  ): void {
    const heavy = Boolean(event.was_doubled || event.victory || event.shield_broken || event.is_uphill_jump);
    this.enemyHitFlash = 1;

    this.slashes.push({
      x: enemyMid.x,
      y: enemyMid.y,
      radius: heavy ? 94 : 68,
      color,
      angle: -0.45,
      life: 0.38,
      maxLife: 0.38,
      flip: false,
    });
    if (heavy) {
      this.slashes.push({
        x: enemyMid.x,
        y: enemyMid.y,
        radius: 74,
        color: '#ffcf56',
        angle: 0.85,
        life: 0.36,
        maxLife: 0.36,
        flip: true,
      });
    }

    // Kancing lepas & percikan bintang beterbangan saat musuh kena hit!
    this.spawnBurst(enemyMid.x, enemyMid.y, heavy ? 36 : 22, heavy ? 300 : 225);
    if (heavy) this.triggerShockwave(enemyMid.x, enemyMid.y, 0.94);

    if (event.victory) {
      // Animasi MATI ambruk + EFEK LEBUR WebGL2 Bara-Emas!
      this.enemyAnim = { kind: 'death', t: 0, dur: 1.45, fired: true };
      this.enemyBurning = true;
      this.heroAnim = { kind: 'victory', t: 0, dur: 1.05, fired: true };
      soundEngine.playSpell('victory');
      gameFeel.feedback('large', { flashColor: [1.0, 0.82, 0.38] });
      this.onImpactPopup?.({ target: 'enemy', text: '★ KONVERGEN · LEBUR! ★', color: '#ffcf56', large: true });
      return;
    }

    this.enemyAnim = { kind: 'hurt', t: 0, dur: 0.62, fired: true };
    soundEngine.playSpell(heavy ? 'impact_heavy' : 'impact_steel');
    gameFeel.feedback(heavy ? 'large' : 'medium', {
      flashColor: [1.0, 0.72, 0.42],
    });

    if (event.shield_broken) {
      this.onImpactPopup?.({ target: 'enemy', text: 'PERISAI PECAH!', color: '#52b2ff', large: true });
    } else if (event.is_uphill_jump) {
      this.onImpactPopup?.({ target: 'enemy', text: 'LOMPATAN BUKIT!', color: '#ffad42', large: true });
    } else if (event.trapped_local) {
      this.onImpactPopup?.({ target: 'enemy', text: 'JEBAKAN LOKAL!', color: '#ff5964' });
    } else if (event.was_doubled) {
      this.onImpactPopup?.({ target: 'enemy', text: '★ 2× KRITIKAL!', color: '#c792ff', large: true });
    } else {
      this.onImpactPopup?.({ target: 'enemy', text: 'GALAT MENYUSUT!', color: '#52e8bc' });
    }
  }

  // ==================== 5 RUANGAN PSEUDO-3D UNIK PER STAGE ====================

  private drawQuad3D(
    c: CanvasRenderingContext2D,
    pts: Array<[number, number, number]>,
    fill: string | CanvasGradient,
    stroke?: string,
    lineWidth = 1.4,
  ): void {
    const p = pts.map(([wx, wy, wz]) => this.project3D(wx, wy, wz));
    c.beginPath();
    c.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lineWidth;
      c.stroke();
    }
  }

  private drawFairyStringLights(
    c: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    bulbs: number,
    color = '#ffd56b',
  ): void {
    c.save();
    c.strokeStyle = 'rgba(20, 14, 34, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) * 0.5, Math.max(y0, y1) + 28, x1, y1);
    c.stroke();

    for (let i = 1; i < bulbs; i++) {
      const t = i / bulbs;
      const inv = 1 - t;
      const bx = inv * inv * x0 + 2 * inv * t * ((x0 + x1) * 0.5) + t * t * x1;
      const by = inv * inv * y0 + 2 * inv * t * (Math.max(y0, y1) + 28) + t * t * y1;
      const pulse = 0.8 + 0.25 * Math.sin(this.elapsed * 3.8 + i * 1.3);
      const g = c.createRadialGradient(bx, by, 1, bx, by, 18 * pulse);
      g.addColorStop(0, '#fffce6');
      g.addColorStop(0.35, color);
      g.addColorStop(1, 'rgba(255, 200, 80, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(bx, by, 18 * pulse, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9d6';
      c.beginPath();
      c.arc(bx, by, 3.8, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  private drawBookshelfProp(c: CanvasRenderingContext2D, wx0: number, wx1: number, topY: number, z: number): void {
    const tl = this.project3D(wx0, topY, z);
    const br = this.project3D(wx1, 0, z);
    const w = br.x - tl.x;
    const h = br.y - tl.y;
    if (w < 30 || h < 40) return;

    c.save();
    c.fillStyle = '#5c3c3a';
    c.strokeStyle = '#1b1429';
    c.lineWidth = 2.2;
    c.fillRect(tl.x, tl.y, w, h);
    c.strokeRect(tl.x, tl.y, w, h);

    const rows = 4;
    const bookCols = ['#7e5bef', '#ef476f', '#ffcf56', '#38b6ff', '#42c48c', '#f28482'];
    for (let r = 0; r < rows; r++) {
      const sy = tl.y + (r + 1) * (h / (rows + 0.5));
      c.fillStyle = '#33202e';
      c.fillRect(tl.x + 6, sy - h / (rows + 1.2), w - 12, h / (rows + 1.4));
      // Deretan buku warna-warni
      const count = Math.max(4, Math.floor((w - 16) / 11));
      for (let b = 0; b < count; b++) {
        const bx = tl.x + 9 + b * ((w - 18) / count);
        const bh = (h / (rows + 1.8)) * (0.68 + ((b * 7 + r * 3) % 5) * 0.08);
        c.fillStyle = bookCols[(b + r * 2) % bookCols.length];
        c.fillRect(bx, sy - bh - 3, Math.max(5, (w - 22) / count - 2), bh);
      }
      c.fillStyle = '#734b44';
      c.fillRect(tl.x + 3, sy - 3, w - 6, 5);
    }

    // Sulur tanaman hijau menggantung di sisi rak (persis orig_15.jpg!)
    c.fillStyle = '#39a857';
    for (let i = 0; i < 8; i++) {
      const vx = tl.x + w * 0.82 + Math.sin(this.elapsed * 1.4 + i) * 3;
      const vy = tl.y + 8 + i * (h * 0.095);
      c.beginPath();
      c.ellipse(vx, vy, 7, 4.5, i % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /**
   * Menggambar Lantai Kayu / Ubin + Dinding & Aset Unik untuk Masing-Masing dari 5 Ruangan!
   */
  private drawActiveRoom(c: CanvasRenderingContext2D): void {
    const room = this.activeRoomId;
    const floorY = this.project3D(0, 0, 745).y;

    // 1. Dinding Ruangan sesuai Stage (1..5)
    const wallGrad = c.createLinearGradient(0, 0, 0, floorY);
    if (room === 1) {
      wallGrad.addColorStop(0, '#22173a');
      wallGrad.addColorStop(1, '#3b2863');
    } else if (room === 2) {
      wallGrad.addColorStop(0, '#181838');
      wallGrad.addColorStop(1, '#2b2d63');
    } else if (room === 3) {
      wallGrad.addColorStop(0, '#111a30');
      wallGrad.addColorStop(1, '#223656');
    } else if (room === 4) {
      wallGrad.addColorStop(0, '#112736');
      wallGrad.addColorStop(1, '#1c4257');
    } else {
      wallGrad.addColorStop(0, '#1d102b');
      wallGrad.addColorStop(0.6, '#391b4c');
      wallGrad.addColorStop(1, '#4c2046');
    }
    c.fillStyle = wallGrad;
    c.fillRect(0, 0, this.width, floorY + 8);

    // 2. Lantai Perspektif 3D (Kayu Oak Gelap / Ubin Kamar Mandi)
    const floorGrad = c.createLinearGradient(0, floorY, 0, this.height);
    if (room === 4) {
      floorGrad.addColorStop(0, '#173747');
      floorGrad.addColorStop(1, '#0e2330');
    } else {
      floorGrad.addColorStop(0, '#3a2229');
      floorGrad.addColorStop(0.55, '#4c2c2c');
      floorGrad.addColorStop(1, '#261419');
    }
    c.fillStyle = floorGrad;
    c.fillRect(0, floorY, this.width, this.height - floorY + 4);

    // Garis papan kayu / ubin perspektif memancar 3D!
    c.strokeStyle = room === 4 ? 'rgba(130, 232, 240, 0.16)' : 'rgba(15, 7, 16, 0.42)';
    c.lineWidth = 1.6;
    for (let x = -1200; x <= 1200; x += 130) {
      const pFar = this.project3D(x, 0, 745);
      const pNear = this.project3D(x, 0, 120);
      c.beginPath();
      c.moveTo(pFar.x, pFar.y);
      c.lineTo(pNear.x, pNear.y);
      c.stroke();
    }
    if (room === 4) {
      for (let z = 180; z <= 740; z += 75) {
        const l = this.project3D(-1200, 0, z);
        const r = this.project3D(1200, 0, z);
        c.beginPath();
        c.moveTo(l.x, l.y);
        c.lineTo(r.x, r.y);
        c.stroke();
      }
    }

    // ---- 3. ASET ARSITEKTUR & PROPERTI KHAS TIAP RUANGAN ----
    if (room === 1) {
      // === STAGE 1: KAMAR TIDUR UTAMA & BENTENG SELIMUT (Nightmary Rhymes Signature!) ===
      this.drawBookshelfProp(c, -680, -390, 450, 735);
      this.drawBookshelfProp(c, -360, -110, 450, 735);

      // Sofa Ungu Besar + Bantal Bintang Kuning (persis orig_15.jpg!)
      const sTL = this.project3D(-340, 155, 680);
      const sBR = this.project3D(190, 0, 680);
      c.fillStyle = '#4f3a87';
      c.strokeStyle = '#1b1429';
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(sTL.x, sTL.y, sBR.x - sTL.x, sBR.y - sTL.y, 18);
      c.fill();
      c.stroke();
      // Bantal bintang kuning di sofa
      const pilP = this.project3D(-220, 105, 665);
      c.fillStyle = '#f5c249';
      c.beginPath();
      c.arc(pilP.x, pilP.y, 24 * pilP.s, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Benteng Selimut Kotak-Kotak Merah-Ungu di Kanan (persis orig_15.jpg & ref_0.png!)
      this.drawQuad3D(
        c,
        [
          [320, 0, 560],
          [720, 0, 560],
          [720, 490, 720],
          [490, 490, 660],
        ],
        '#a8245c',
        '#1b1429',
        2.6,
      );
      // Garis kotak-kotak selimut
      c.strokeStyle = 'rgba(72, 24, 104, 0.45)';
      c.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const p1 = this.project3D(350 + i * 75, 0, 560);
        const p2 = this.project3D(500 + i * 50, 480, 680);
        c.beginPath();
        c.moveTo(p1.x, p1.y);
        c.lineTo(p2.x, p2.y);
        c.stroke();
      }
      const fl1 = this.project3D(490, 460, 650);
      const fl2 = this.project3D(330, 40, 550);
      this.drawFairyStringLights(c, fl1.x, fl1.y, fl2.x, fl2.y, 6, '#ffd56b');

      // Karpet Bintang Bulat Ungu di Tengah Lantai (persis orig_15.jpg!)
      const rugC = this.project3D(0, 0, 355);
      c.save();
      c.fillStyle = '#533991';
      c.strokeStyle = '#332063';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(rugC.x, rugC.y, 440 * rugC.s, 96 * rugC.s, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Pola bintang lembut di karpet
      c.fillStyle = 'rgba(176, 152, 240, 0.25)';
      for (const ox of [-220, 0, 220]) {
        const sp = this.project3D(ox, 0, 355);
        c.beginPath();
        c.ellipse(sp.x, sp.y, 32 * sp.s, 12 * sp.s, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      // Menara Balok Mainan Bercahaya di Kanan Belakang!
      const blkCols = ['#ef476f', '#1d78e6', '#ffd166', '#06c28e'];
      blkCols.forEach((col, idx) => {
        this.drawQuad3D(
          c,
          [
            [210, idx * 54, 645],
            [295, idx * 54, 645],
            [295, (idx + 1) * 54, 645],
            [210, (idx + 1) * 54, 645],
          ],
          col,
          '#1b1429',
          2,
        );
      });
    } else if (room === 2) {
      // === STAGE 2: RUANG TV STATIS & PINTU ROKET KUNING (Inspirasi orig_11 & orig_13.jpg!) ===
      // TV Raksasa Berkebul Statis Biru di Kiri!
      const tvTL = this.project3D(-630, 420, 730);
      const tvBR = this.project3D(-110, 155, 730);
      const tw = tvBR.x - tvTL.x;
      const th = tvBR.y - tvTL.y;
      c.save();
      c.fillStyle = '#181a2b';
      c.strokeStyle = '#0e0f1a';
      c.lineWidth = 6;
      c.beginPath();
      c.roundRect(tvTL.x, tvTL.y, tw, th, 10);
      c.fill();
      c.stroke();
      // Layar statis biru berkedip ala orig_11.jpg!
      const staticSeed = Math.floor(this.elapsed * 10);
      const cols = 18;
      const rows = 10;
      const cw = (tw - 14) / cols;
      const ch = (th - 14) / rows;
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) {
          const v = Math.sin(k * 12.7 + r * 31.1 + staticSeed * 4.3) * 0.5 + 0.5;
          c.fillStyle = v > 0.65 ? '#96c2ff' : v > 0.35 ? '#4c73cf' : '#294085';
          c.fillRect(tvTL.x + 7 + k * cw, tvTL.y + 7 + r * ch, cw + 0.6, ch + 0.6);
        }
      }
      c.restore();

      // Meja Konsol Kayu + Keranjang Rotan di Bawah TV
      this.drawQuad3D(
        c,
        [
          [-660, 0, 700],
          [-80, 0, 700],
          [-80, 140, 700],
          [-660, 140, 700],
        ],
        '#6e453b',
        '#1b1429',
        2.4,
      );

      // Pintu Kamar Melengkung Kuning Roket di Kanan (persis orig_13.jpg!)
      const dC = this.project3D(450, 0, 730);
      const dTop = this.project3D(450, 350, 730);
      const dw = 180 * dC.s;
      const dh = dC.y - dTop.y;
      c.save();
      c.fillStyle = '#f2ede0';
      c.strokeStyle = '#1b1429';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(dC.x - dw * 0.58, dTop.y - 12, dw * 1.16, dh + 12, [dw * 0.58, dw * 0.58, 0, 0]);
      c.fill();
      c.stroke();
      c.fillStyle = '#d9a426';
      c.beginPath();
      c.roundRect(dC.x - dw * 0.46, dTop.y + 6, dw * 0.92, dh - 6, [dw * 0.46, dw * 0.46, 0, 0]);
      c.fill();
      c.stroke();
      // Jendela bundar kapal roket
      c.fillStyle = '#7bb8e8';
      c.beginPath();
      c.arc(dC.x, dTop.y + dh * 0.36, dw * 0.22, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      const sl1 = this.project3D(-620, 470, 700);
      const sl2 = this.project3D(580, 450, 700);
      this.drawFairyStringLights(c, sl1.x, sl1.y, sl2.x, sl2.y, 9, '#ffd56b');
    } else if (room === 3) {
      // === STAGE 3: LOTENG MUSIK BULAN PURNAMA ===
      // Jendela Bundar Bulan Purnama Raksasa di Tengah Belakang!
      const moonP = this.project3D(0, 315, 735);
      const mr = 148 * moonP.s;
      c.save();
      const mg = c.createRadialGradient(moonP.x, moonP.y, mr * 0.2, moonP.x, moonP.y, mr * 2.2);
      mg.addColorStop(0, 'rgba(186, 245, 248, 0.55)');
      mg.addColorStop(0.5, 'rgba(92, 180, 210, 0.22)');
      mg.addColorStop(1, 'rgba(20, 40, 72, 0)');
      c.fillStyle = mg;
      c.beginPath();
      c.arc(moonP.x, moonP.y, mr * 2.2, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#dffaff';
      c.strokeStyle = '#25354f';
      c.lineWidth = 8;
      c.beginPath();
      c.arc(moonP.x, moonP.y, mr, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Palang jendela loteng
      c.beginPath();
      c.moveTo(moonP.x - mr, moonP.y);
      c.lineTo(moonP.x + mr, moonP.y);
      c.moveTo(moonP.x, moonP.y - mr);
      c.lineTo(moonP.x, moonP.y + mr);
      c.stroke();
      c.restore();

      // Balok Kaso Atap Loteng Miring Kiri & Kanan
      c.strokeStyle = '#151e33';
      c.lineWidth = 18;
      c.beginPath();
      c.moveTo(0, 190);
      c.lineTo(this.width * 0.5, -20);
      c.lineTo(this.width, 190);
      c.stroke();

      // Jam Bandul Mainan Raksasa di Kiri
      const clkTL = this.project3D(-560, 400, 690);
      const clkBR = this.project3D(-420, 0, 690);
      c.fillStyle = '#4c3242';
      c.strokeStyle = '#1b1429';
      c.lineWidth = 2.6;
      c.fillRect(clkTL.x, clkTL.y, clkBR.x - clkTL.x, clkBR.y - clkTL.y);
      c.strokeRect(clkTL.x, clkTL.y, clkBR.x - clkTL.x, clkBR.y - clkTL.y);
      const cx = (clkTL.x + clkBR.x) * 0.5;
      c.fillStyle = '#fff3cf';
      c.beginPath();
      c.arc(cx, clkTL.y + 42, 26, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Bandul kuningan berayun!
      const pAng = Math.sin(this.elapsed * 2.4) * 0.35;
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx, clkTL.y + 72);
      c.lineTo(cx + Math.sin(pAng) * 44, clkTL.y + 150);
      c.stroke();
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(cx + Math.sin(pAng) * 44, clkTL.y + 152, 10, 0, Math.PI * 2);
      c.fill();

      // Peti Mainan Tua di Kanan
      this.drawQuad3D(
        c,
        [
          [380, 0, 680],
          [640, 0, 680],
          [640, 145, 680],
          [380, 145, 680],
        ],
        '#5a3d3c',
        '#1b1429',
        2.6,
      );
    } else if (room === 4) {
      // === STAGE 4: KAMAR MANDI GELEMBUNG BINTANG ===
      // Ubin Dinding Keramik Biru Malam
      c.strokeStyle = 'rgba(130, 224, 232, 0.12)';
      c.lineWidth = 1.2;
      for (let gx = 0; gx < this.width; gx += 46) {
        c.beginPath();
        c.moveTo(gx, 0);
        c.lineTo(gx, floorY);
        c.stroke();
      }
      for (let gy = 0; gy < floorY; gy += 46) {
        c.beginPath();
        c.moveTo(0, gy);
        c.lineTo(this.width, gy);
        c.stroke();
      }

      // Bak Mandi Porselen Berkaki di Kiri Belakang + Busa Bercahaya!
      const tubL = this.project3D(-640, 150, 690);
      const tubR = this.project3D(-220, 0, 690);
      c.fillStyle = '#dceff7';
      c.strokeStyle = '#142a38';
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(tubL.x, tubL.y, tubR.x - tubL.x, tubR.y - tubL.y, [10, 10, 38, 38]);
      c.fill();
      c.stroke();
      // Busa sabun menggunung di bak!
      c.fillStyle = 'rgba(218, 250, 255, 0.85)';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(tubL.x + 28 + i * ((tubR.x - tubL.x - 56) / 5), tubL.y - 4 + Math.sin(this.elapsed * 2 + i) * 4, 24, 0, Math.PI * 2);
        c.fill();
      }

      // Lampu Tidur Bebek Kuning Menyala di Kanan Belakang!
      const duckP = this.project3D(490, 185, 700);
      const dg = c.createRadialGradient(duckP.x, duckP.y, 4, duckP.x, duckP.y, 78);
      dg.addColorStop(0, 'rgba(255, 240, 130, 0.85)');
      dg.addColorStop(1, 'rgba(255, 220, 90, 0)');
      c.fillStyle = dg;
      c.beginPath();
      c.arc(duckP.x, duckP.y, 78, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe052';
      c.strokeStyle = '#1b1429';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(duckP.x, duckP.y, 20, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      // === STAGE 5 (FINAL BOSS): ISTANA BANTAL TENGAH MALAM ===
      // Konstelasi Proyektor Bintang Berputar di Langit-Langit!
      c.save();
      c.fillStyle = 'rgba(255, 218, 118, 0.55)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 137.5 + this.elapsed * 12) % this.width);
        const sy = 24 + ((i * 53) % Math.max(80, floorY - 40));
        const r = 1.5 + (i % 3) * 1.4;
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      // Tirai Kanopi Benteng Selimut Kerajaan Kiri & Kanan!
      this.drawQuad3D(
        c,
        [
          [-780, 0, 620],
          [-430, 0, 620],
          [-520, 520, 710],
          [-780, 520, 710],
        ],
        '#8f1d45',
        '#1b1429',
        2.6,
      );
      this.drawQuad3D(
        c,
        [
          [430, 0, 620],
          [780, 0, 620],
          [780, 520, 710],
          [520, 520, 710],
        ],
        '#8f1d45',
        '#1b1429',
        2.6,
      );

      // Menara Pilar Balok Raksasa Bercahaya Kiri & Kanan
      const towerCols = ['#ef476f', '#ffcf56', '#1d78e6', '#06c28e'];
      for (const side of [-410, 340] as const) {
        towerCols.forEach((col, i) => {
          this.drawQuad3D(
            c,
            [
              [side, i * 68, 660],
              [side + 85, i * 68, 660],
              [side + 85, (i + 1) * 68, 660],
              [side, (i + 1) * 68, 660],
            ],
            col,
            '#1b1429',
            2.2,
          );
        });
      }

      // Pesawat Mainan Merah Gantung Raksasa di Langit-Langit (Homage orig_19.png!)
      const plP = this.project3D(Math.sin(this.elapsed * 0.7) * 160, 445, 510);
      c.save();
      c.translate(plP.x, plP.y);
      c.rotate(Math.cos(this.elapsed * 0.7) * 0.14);
      c.scale(plP.s, plP.s);
      c.fillStyle = '#cf2e44';
      c.strokeStyle = '#1b1429';
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(-84, -14, 168, 22, 10); // Sayap atas biplane merah!
      c.fill();
      c.stroke();
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.ellipse(0, 8, 24, 15, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      // Karpet Merah Kerajaan + Rangkaian Lampu Peri Emas!
      this.drawQuad3D(
        c,
        [
          [-340, 0, 180],
          [340, 0, 180],
          [260, 0, 720],
          [-260, 0, 720],
        ],
        '#6e1a3d',
        '#ffcf56',
        2.5,
      );
      const bl1 = this.project3D(-560, 460, 650);
      const bl2 = this.project3D(560, 460, 650);
      this.drawFairyStringLights(c, bl1.x, bl1.y, bl2.x, bl2.y, 11, '#ffad42');
    }

    // 4. Partikel Suasana Ruangan (Debu Lampu Peri / Statis TV / Not Musik / Gelembung / Bara!)
    const spec = ROOM_THEMES[room] ?? ROOM_THEMES[1];
    c.save();
    for (const m of this.ambientMotes) {
      const mx = m.x * this.width + Math.sin(this.elapsed * 0.9 + m.phase) * 14;
      const my = ((m.y - this.elapsed * m.speed) % 1 + 1) % 1 * this.height;
      c.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.5 + m.phase));
      if (spec.moteKind === 'bubble') {
        c.strokeStyle = spec.moteColor;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(mx, my, m.r * 2.1, 0, Math.PI * 2);
        c.stroke();
      } else if (spec.moteKind === 'note') {
        c.fillStyle = spec.moteColor;
        c.font = `700 ${Math.round(11 + m.r * 2)}px "Fredoka", sans-serif`;
        c.fillText('♪', mx, my);
      } else {
        c.fillStyle = spec.moteColor;
        c.beginPath();
        c.arc(mx, my, m.r, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  /**
   * Papan Proyeksi Numerik Tengah Berbingkai Kayu & Lampu Peri (Kontras Tinggi > 12:1 di Semua Ruangan!)
   */
  private drawNightlightMathBoard(c: CanvasRenderingContext2D): void {
    const { x, y, w, h } = this.boardRect;
    const shift = -this.parallaxX * 6;

    c.save();
    // Bayangan papan jatuh ke dinding belakang
    c.fillStyle = 'rgba(10, 6, 20, 0.45)';
    c.beginPath();
    c.roundRect(x - 10 + shift * 0.5, y - 6, w + 24, h + 24, 18);
    c.fill();

    // Bingkai Kayu Gelap Hangat + Jahitan Emas Halus
    const frG = c.createLinearGradient(x, y - 10, x, y + h + 12);
    frG.addColorStop(0, '#784e3d');
    frG.addColorStop(1, '#422728');
    c.fillStyle = frG;
    c.strokeStyle = '#181026';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(x - 11, y - 11, w + 22, h + 22, 18);
    c.fill();
    c.stroke();

    // Permukaan Slate Malam Dalam (`#161c2e`) — menjamin keterbacaan kurva f(x) maksimal!
    const bgG = c.createLinearGradient(x, y, x + w, y + h);
    bgG.addColorStop(0, '#1a2138');
    bgG.addColorStop(1, '#121628');
    c.fillStyle = bgG;
    c.beginPath();
    c.roundRect(x, y, w, h, 10);
    c.fill();
    c.strokeStyle = 'rgba(255, 207, 86, 0.35)';
    c.lineWidth = 1.6;
    c.stroke();

    // 5 Bohlam Lampu Peri Kecil di Tepi Atas Bingkai Papan!
    for (let i = 0; i < 5; i++) {
      const bx = x + 28 + (i * (w - 56)) / 4;
      const by = y - 10;
      const gg = c.createRadialGradient(bx, by, 1, bx, by, 13);
      gg.addColorStop(0, '#fffce0');
      gg.addColorStop(0.45, '#ffcf56');
      gg.addColorStop(1, 'rgba(255, 207, 86, 0)');
      c.fillStyle = gg;
      c.beginPath();
      c.arc(bx, by, 13, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9d6';
      c.beginPath();
      c.arc(bx, by, 3.2, 0, Math.PI * 2);
      c.fill();
    }

    // Isi Papan Matematika (Clipped)
    c.save();
    c.beginPath();
    c.roundRect(x + 2, y + 2, w - 4, h - 4, 9);
    c.clip();

    if (this.mode === 'COMBAT' && this.combat) {
      this.drawMathPlot(c, this.combat);
    } else {
      // Sketsa konstelasi gelombang bintang di Title Screen
      c.strokeStyle = 'rgba(255, 207, 86, 0.36)';
      c.lineWidth = 2.6;
      c.setLineDash([7, 5]);
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const px = x + 24 + t * (w - 48);
        const py = y + h * 0.54 - Math.sin(t * Math.PI * 2.5 + this.elapsed * 0.85) * (h * 0.22);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();

    // Tag Kain Jahit Rumus f(x) + Nama Ruangan di Bawah Papan!
    if (this.mode === 'COMBAT' && this.combat) {
      const pillW = Math.min(w - 18, 370);
      const pillX = x + (w - pillW) * 0.5;
      const pillY = y + h + 15;
      c.fillStyle = '#241c33';
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(pillX, pillY, pillW, 25, 12);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff5d6';
      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(this.combat.enemy.formula_str, x + w * 0.5, pillY + 13);
    }
    c.restore();
  }

  private drawMathPlot(c: CanvasRenderingContext2D, combat: CombatPayload): void {
    const enemy = combat.enemy;
    const { x, y, w, h } = this.boardRect;

    // Grid bintang halus
    c.strokeStyle = 'rgba(168, 196, 255, 0.11)';
    c.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const gx = x + (w * i) / 6;
      c.beginPath();
      c.moveTo(gx, y + 10);
      c.lineTo(gx, y + h - 10);
      c.stroke();
    }
    for (let j = 1; j <= 3; j++) {
      const gy = y + (h * j) / 4;
      c.beginPath();
      c.moveTo(x + 10, gy);
      c.lineTo(x + w - 10, gy);
      c.stroke();
    }

    // Sumbu X & Y
    const [ax0, ay0] = this.mapMathToBoard(enemy.x_domain[0], 0, enemy);
    const [ax1] = this.mapMathToBoard(enemy.x_domain[1], 0, enemy);
    const [yx, yy0] = this.mapMathToBoard(0, enemy.y_domain[0], enemy);
    const [, yy1] = this.mapMathToBoard(0, enemy.y_domain[1], enemy);
    c.strokeStyle = 'rgba(255, 240, 210, 0.36)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(ax0, ay0);
    c.lineTo(ax1, ay0);
    c.moveTo(yx, yy0);
    c.lineTo(yx, yy1);
    c.stroke();

    // Modul 7 ODE: Medan lereng hijau zamrud bercahaya
    if (enemy.slope_field && enemy.slope_field.length > 0) {
      c.strokeStyle = 'rgba(82, 232, 188, 0.55)';
      c.lineWidth = 1.8;
      for (const [st, sy, slope] of enemy.slope_field) {
        const [px, py] = this.mapMathToBoard(st, sy, enemy);
        const ang = Math.atan(-slope * 0.45);
        c.beginPath();
        c.moveTo(px - Math.cos(ang) * 8, py - Math.sin(ang) * 8);
        c.lineTo(px + Math.cos(ang) * 8, py + Math.sin(ang) * 8);
        c.stroke();
      }
    }

    // Modul 3: Bracket [a, b]
    if (combat.bracket_a !== null && combat.bracket_b !== null) {
      const [bxA] = this.mapMathToBoard(combat.bracket_a, 0, enemy);
      const [bxB] = this.mapMathToBoard(combat.bracket_b, 0, enemy);
      const left = Math.min(bxA, bxB);
      const span = Math.max(4, Math.abs(bxB - bxA));
      c.fillStyle = 'rgba(255, 207, 86, 0.14)';
      c.fillRect(left, y + 10, span, h - 20);
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.2;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.moveTo(bxA, y + 10);
      c.lineTo(bxA, y + h - 10);
      c.moveTo(bxB, y + 10);
      c.lineTo(bxB, y + h - 10);
      c.stroke();
      c.setLineDash([]);
    }

    // Modul 5: Balok Integrasi 3D Palsu Bercahaya!
    const lastGeom = combat.last_result?.visual_geometry;
    const geomType = typeof lastGeom?.type === 'string' ? lastGeom.type : '';
    if (
      lastGeom &&
      (geomType === 'rectangle_integration' ||
        geomType === 'trapezoid_integration' ||
        geomType === 'simpson_integration')
    ) {
      const xs = Array.isArray(lastGeom.xs) ? (lastGeom.xs as number[]) : [];
      const ys = Array.isArray(lastGeom.ys) ? (lastGeom.ys as number[]) : [];
      const cols = ['rgba(82,178,255,0.48)', 'rgba(255,207,86,0.48)', 'rgba(82,232,188,0.48)', 'rgba(199,146,255,0.48)'];
      for (let i = 0; i < xs.length - 1; i++) {
        const [sxL, syBase] = this.mapMathToBoard(xs[i], 0, enemy);
        const [sxR] = this.mapMathToBoard(xs[i + 1], 0, enemy);
        const [, syL] = this.mapMathToBoard(xs[i], ys[i] ?? 0, enemy);
        const [, syR] = this.mapMathToBoard(
          xs[i + 1],
          geomType === 'rectangle_integration' ? (ys[i] ?? 0) : (ys[i + 1] ?? ys[i] ?? 0),
          enemy,
        );
        c.fillStyle = cols[i % cols.length];
        c.strokeStyle = '#fff5d6';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(sxL, syBase);
        c.lineTo(sxL, syL);
        c.lineTo(sxR, syR);
        c.lineTo(sxR, syBase);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }

    // Kurva Utama f(x) Bercahaya Hangat (Kontras tinggi & super tajam!)
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const seg of enemy.curve_segments) {
      if (seg.length < 2) continue;
      c.strokeStyle = 'rgba(255, 207, 86, 0.28)';
      c.lineWidth = 8;
      c.beginPath();
      seg.forEach(([mx, my], idx) => {
        const [px, py] = this.mapMathToBoard(mx, my, enemy);
        if (idx === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      });
      c.stroke();
      c.strokeStyle = '#fff8e2';
      c.lineWidth = 3.2;
      c.stroke();
    }
    c.restore();

    // Target Minimum Global & Jebakan Lokal
    if (enemy.global_minimum) {
      const [gx, gy] = this.mapMathToBoard(enemy.global_minimum[0], enemy.global_minimum[1], enemy);
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(gx, gy, 8, 0, Math.PI * 2);
      c.fill();
    }
    for (const [lx, ly] of enemy.local_minima ?? []) {
      const [px, py] = this.mapMathToBoard(lx, ly, enemy);
      c.fillStyle = '#ff5964';
      c.beginPath();
      c.arc(px, py, 5.5, 0, Math.PI * 2);
      c.fill();
    }

    if (enemy.target_x !== null && enemy.enemy_type !== 'ODE Growth' && enemy.enemy_type !== 'Optimization Boss') {
      const [tx, ty] = this.mapMathToBoard(enemy.target_x, 0, enemy);
      c.strokeStyle = '#52e8bc';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(tx, ty, 9 + Math.sin(this.elapsed * 4.2) * 1.6, 0, Math.PI * 2);
      c.stroke();
    }

    // Kursor Bintang Emas di (cursor_x, cursor_y)
    const [cx, cy] = this.mapMathToBoard(combat.cursor_x, combat.cursor_y, enemy);
    const pulse = 8.5 + Math.sin(this.elapsed * 5.2) * 1.4;
    c.fillStyle = '#ffcf56';
    c.strokeStyle = '#181026';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, pulse, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  /**
   * Lapisan Latar Depan Parallax Cepat (z = 175) — berbeda sesuai ruangan!
   */
  private drawForegroundProps(c: CanvasRenderingContext2D): void {
    const drawBlock = (wx: number, wz: number, sz: number, col: string, ch: string) => {
      const fBL = this.project3D(wx - sz * 0.5, 0, wz);
      const fBR = this.project3D(wx + sz * 0.5, 0, wz);
      const fTL = this.project3D(wx - sz * 0.5, sz, wz);
      const fTR = this.project3D(wx + sz * 0.5, sz, wz);
      const bTL = this.project3D(wx - sz * 0.5, sz, wz + sz);
      const bTR = this.project3D(wx + sz * 0.5, sz, wz + sz);
      c.save();
      c.strokeStyle = '#181026';
      c.lineWidth = 2.4;
      c.fillStyle = '#ffe599';
      c.beginPath();
      c.moveTo(fTL.x, fTL.y);
      c.lineTo(bTL.x, bTL.y);
      c.lineTo(bTR.x, bTR.y);
      c.lineTo(fTR.x, fTR.y);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(fTL.x, fTL.y);
      c.lineTo(fTR.x, fTR.y);
      c.lineTo(fBR.x, fBR.y);
      c.lineTo(fBL.x, fBL.y);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff9e6';
      c.font = `700 ${Math.max(18, Math.abs(fTR.x - fTL.x) * 0.5).toFixed(0)}px "Fredoka", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(ch, (fTL.x + fBR.x) * 0.5, (fTL.y + fBR.y) * 0.5 + 2);
      c.restore();
    };

    if (this.mode === 'TITLE') {
      drawBlock(-430, 195, 74, '#d9384a', '★');
      drawBlock(430, 195, 74, '#2d68c4', 'π');
    } else if (this.activeRoomId === 4) {
      // Gelembung sabun besar latar depan di Kamar Mandi!
      for (const [wx, wy, r] of [
        [-540, 62, 42],
        [545, 75, 48],
      ] as const) {
        const p = this.project3D(wx, wy + Math.sin(this.elapsed * 2 + wx) * 10, 185);
        c.save();
        c.fillStyle = 'rgba(136, 245, 224, 0.16)';
        c.strokeStyle = 'rgba(220, 252, 255, 0.55)';
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(p.x, p.y, r * p.s, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }
    } else {
      drawBlock(-575, 200, 62, this.activeRoomId === 5 ? '#d9384a' : '#4f3a87', 'A');
      drawBlock(575, 200, 62, this.activeRoomId === 5 ? '#e09f1f' : '#2d68c4', '∑');
    }
  }

  private drawBoardVfx(c: CanvasRenderingContext2D): void {
    if (this.caliperFx) {
      const ca = this.caliperFx;
      const prog = 1 - Math.max(0, ca.life) / ca.maxLife;
      const pinch = Math.min(1, prog / 0.45);
      const curA = ca.aScreen + (ca.midScreen - ca.aScreen) * pinch * 0.48;
      const curB = ca.bScreen + (ca.midScreen - ca.bScreen) * pinch * 0.48;
      c.save();
      c.fillStyle = '#ffcf56';
      c.strokeStyle = '#181026';
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(curA - 10, ca.topY, 10, ca.botY - ca.topY, 4);
      c.roundRect(curB, ca.topY, 10, ca.botY - ca.topY, 4);
      c.fill();
      c.stroke();
      c.strokeStyle = '#ff5964';
      c.lineWidth = 3;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.moveTo(ca.midScreen, ca.topY);
      c.lineTo(ca.midScreen, ca.botY);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    if (this.tangentFx) {
      const tf = this.tangentFx;
      const a = Math.min(1, (tf.life / tf.maxLife) * 2.1);
      c.save();
      c.globalAlpha = a;
      c.strokeStyle = '#ff5964';
      c.lineWidth = 4.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(tf.x0, tf.y0);
      c.lineTo(tf.x1, tf.y1);
      c.stroke();
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(tf.x1, tf.y1, 7.5, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    for (const p of this.bolts) {
      if (p.history.length < 2) continue;
      c.save();
      c.lineCap = 'round';
      for (let i = 1; i < p.history.length; i++) {
        const frac = i / p.history.length;
        c.strokeStyle = p.color;
        c.globalAlpha = frac * 0.94;
        c.lineWidth = 3.5 + frac * 10;
        c.beginPath();
        c.moveTo(p.history[i - 1][0], p.history[i - 1][1]);
        c.lineTo(p.history[i][0], p.history[i][1]);
        c.stroke();
      }
      const [hx, hy] = p.history[p.history.length - 1];
      c.globalAlpha = 1;
      c.fillStyle = '#fff9d6';
      c.beginPath();
      c.arc(hx, hy, 10, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  private drawForegroundVfx(c: CanvasRenderingContext2D): void {
    for (const sl of this.slashes) {
      const prog = 1 - sl.life / sl.maxLife;
      const a = Math.max(0, 1 - prog);
      c.save();
      c.translate(sl.x, sl.y);
      c.scale(sl.flip ? -1 : 1, 1);
      c.rotate(sl.angle + prog * 0.55);
      c.globalAlpha = a * 0.95;
      const r = sl.radius * (0.76 + prog * 0.34);
      c.beginPath();
      c.arc(0, 0, r + 10 * (1 - prog * 0.4), -1.22, 1.22, false);
      c.arc(-9, 0, r - 6 * (1 - prog * 0.3), 1.2, -1.2, true);
      c.closePath();
      c.fillStyle = sl.color;
      c.fill();
      c.strokeStyle = '#181026';
      c.lineWidth = 2.2;
      c.stroke();
      c.restore();
    }

    for (const pt of this.particles) {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, (pt.life / pt.maxLife) * 1.4));
      c.translate(pt.x, pt.y);
      c.rotate(pt.rot);
      if (pt.shape === 'button') {
        // Kancing mainan lepas melayang saat kena hit!
        c.fillStyle = pt.color;
        c.strokeStyle = '#181026';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(0, 0, pt.size, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else if (pt.shape === 'star') {
        c.fillStyle = pt.color;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? pt.size * 1.35 : pt.size * 0.6;
          const ang = (i * Math.PI) / 5;
          if (i === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        c.closePath();
        c.fill();
      } else {
        c.fillStyle = pt.color;
        c.beginPath();
        c.arc(0, 0, pt.size, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  private updateSim(dt: number, realDt: number): void {
    this.elapsed += dt;

    const lerp = Math.min(1, realDt * 5.6);
    this.parallaxX += (this.mouseTargetX - this.parallaxX) * lerp;
    this.parallaxY += (this.mouseTargetY - this.parallaxY) * lerp;
    this.updateCameraMetrics();

    if (this.heroAnim.kind !== 'idle') {
      this.heroAnim.t += dt / Math.max(0.05, this.heroAnim.dur);
      if (!this.heroAnim.fired && this.heroAnim.t >= 0.34) {
        this.heroAnim.fired = true;
        this.heroAnim.onAct?.();
      }
      if (this.heroAnim.t >= 1 && this.heroAnim.kind !== 'death') {
        this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      }
    }

    if (this.enemyAnim.kind !== 'idle') {
      this.enemyAnim.t += dt / Math.max(0.05, this.enemyAnim.dur);
      if (!this.enemyAnim.fired && this.enemyAnim.t >= 0.36) {
        this.enemyAnim.fired = true;
        this.enemyAnim.onAct?.();
      }
      if (this.enemyAnim.t >= 1 && this.enemyAnim.kind !== 'death') {
        this.enemyAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      }
    }

    this.heroHitFlash = Math.max(0, this.heroHitFlash - dt * 3.8);
    this.enemyHitFlash = Math.max(0, this.enemyHitFlash - dt * 3.8);

    if (this.shockProgress > 0) {
      this.shockProgress += dt * 1.9;
      if (this.shockProgress >= 1) {
        this.shockProgress = 0;
        this.shockStrength = 0;
      }
    }

    if (this.enemyBurning && this.enemyBurnProgress < 1) {
      this.enemyBurnProgress = Math.min(1, this.enemyBurnProgress + dt * 0.68);
      if (Math.random() < 0.72) {
        this.spawnBurst(
          this.enemyPos.x + (Math.random() - 0.5) * 95,
          this.enemyPos.y - 30 - Math.random() * 165,
          2,
          95,
          'ember',
        );
      }
    }

    if (this.caliperFx) {
      this.caliperFx.life -= dt;
      const prog = 1 - Math.max(0, this.caliperFx.life) / this.caliperFx.maxLife;
      if (!this.caliperFx.clamped && prog >= 0.45) {
        this.caliperFx.clamped = true;
        this.spawnBurst(this.caliperFx.midScreen, this.boardRect.y + this.boardRect.h * 0.5, 22, 220, 'star');
        this.caliperFx.onClamp?.();
      }
      if (this.caliperFx.life <= 0) this.caliperFx = null;
    }

    if (this.tangentFx) {
      this.tangentFx.life -= dt;
      if (this.tangentFx.life <= 0) this.tangentFx = null;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const p = this.bolts[i];
      p.life -= dt;
      const t = Math.min(1, 1 - Math.max(0, p.life) / p.maxLife);
      const inv = 1 - t;
      const px = inv * inv * p.x0 + 2 * inv * t * p.cx + t * t * p.x1;
      const py = inv * inv * p.y0 + 2 * inv * t * p.cy + t * t * p.y1;
      p.history.push([px, py]);
      if (p.history.length > 10) p.history.shift();
      if (p.life <= 0) {
        p.onArrive?.();
        this.bolts.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  private loop = (now: number): void => {
    if (this.destroyed || this.mode !== 'COMBAT') {
      this.rafId = 0;
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);

    const realDt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;

    const feel = gameFeel.step(realDt);
    this.updateSim(feel.simDt, realDt);

    const sc = this.sceneCtx;
    const ec = this.enemyCtx;

    sc.save();
    sc.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    sc.clearRect(0, 0, this.width, this.height);

    ec.save();
    ec.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ec.clearRect(0, 0, this.width, this.height);

    const applyCam = (ctx: CanvasRenderingContext2D) => {
      ctx.translate(this.width * 0.5 + feel.offsetX, this.height * 0.5 + feel.offsetY);
      if (feel.rollRad !== 0) ctx.rotate(feel.rollRad);
      if (feel.zoom !== 1) ctx.scale(feel.zoom, feel.zoom);
      ctx.translate(-this.width * 0.5, -this.height * 0.5);
    };
    applyCam(sc);
    applyCam(ec);

    const spec = ROOM_THEMES[this.activeRoomId] ?? ROOM_THEMES[1];
    this.drawActiveRoom(sc);
    this.drawNightlightMathBoard(sc);

    const px = gameFeel.getSettings().reduceMotion ? 0 : this.parallaxX;

    if (this.mode === 'COMBAT' && this.combat) {
      const enemy = this.combat.enemy;
      const odeRatio = enemy.initial_y ? this.combat.ode_y / Math.max(0.01, enemy.initial_y) : 1;
      const domSpan = Math.max(0.5, enemy.x_domain[1] - enemy.x_domain[0]);
      const brSpan =
        this.combat.bracket_a !== null && this.combat.bracket_b !== null
          ? Math.min(1, Math.abs(this.combat.bracket_b - this.combat.bracket_a) / domSpan)
          : 0.7;
      const errVal = this.combat.current_error ?? 1.0;
      const errNorm = Number.isFinite(errVal)
        ? Math.min(1, Math.max(0, Math.log10(Math.max(errVal, 0.001) * 100) / 3))
        : 1;
      const gMinX = enemy.global_minimum ? enemy.global_minimum[0] : 0;
      const balanceTilt = Math.max(-1, Math.min(1, (this.combat.current_x - gMinX) / (domSpan * 0.5)));

      const heroSt: NightmaryEntityState = {
        time: this.elapsed,
        anim: this.heroAnim.kind,
        animT: Math.min(1, this.heroAnim.t),
        hitFlash: this.heroHitFlash,
        parallaxX: px,
        shieldActive: this.combat.block > 0,
        blockValue: this.combat.block,
        overcharge: this.combat.next_attack_multiplier > 1,
        activeWaveShield: 0,
        odeRatio: 1,
        bracketSpanNorm: 0.5,
        errorNorm: 0,
        balanceTilt: 0,
        rimColor: spec.rimColor,
      };
      const enemySt: NightmaryEntityState = {
        time: this.elapsed,
        anim: this.enemyAnim.kind,
        animT: Math.min(1, this.enemyAnim.t),
        hitFlash: this.enemyHitFlash,
        parallaxX: px,
        shieldActive: false,
        blockValue: 0,
        overcharge: false,
        activeWaveShield: this.combat.active_shield,
        odeRatio,
        bracketSpanNorm: brSpan,
        errorNorm: errNorm,
        balanceTilt,
        rimColor: spec.rimColor,
      };

      drawCardboardKnightBaby(sc, this.heroPos.x, this.heroPos.y, this.heroPos.scale, heroSt);
      drawNightmaryEnemy(ec, enemy, this.enemyPos.x, this.enemyPos.y, this.enemyPos.scale, enemySt);
      this.drawBoardVfx(sc);
      this.drawForegroundVfx(this.enemyBurning ? sc : ec);
    }

    this.drawForegroundProps(sc);

    sc.restore();
    ec.restore();

    this.postRenderer.render(this.sceneCanvas, this.enemyCanvas, {
      time: this.elapsed,
      lightUv: spec.lightUv,
      lightColor: spec.lightColor,
      ambientTint: spec.ambientTint,
      flashAmount: feel.flashAmount,
      flashColor: feel.flashColor,
      burnAmount: this.enemyBurning ? this.enemyBurnProgress : 0,
      shockCenter: this.shockCenter,
      shockProgress: this.shockProgress,
      shockStrength: this.shockStrength,
    });
  };

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    this.postRenderer.dispose();
  }
}
