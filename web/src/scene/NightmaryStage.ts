/**
 * Panggung 2.5D "Nightmary Toybox": 5 Ruangan Pseudo-3D Berbeda untuk Setiap Stage!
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
  CardData,
  CardPreviewData,
  CombatActionEvent,
  CombatPayload,
  EnemyData,
  NumericalResultData,
  ProjectedAnchors,
  ScreenMode,
} from '../types/game.ts';
import { soundEngine } from '../audio/SoundEngine.ts';
import { CombatAttackVfxController } from './CombatAttackVfx.ts';
import { CombatHurtVfxController } from './CombatHurtVfx.ts';
import { drawBossAuraBack, drawBossAuraFront } from './arenas/BossAuras.ts';
import { VillainArenaRenderer } from './arenas/VillainArenaRenderer.ts';
import { gameFeel } from './GameFeel.ts';
import {
  DEDOT_RIG_NORMALIZED_SCALE,
  drawDedotUnified25D,
  type DedotBuffBurstState,
  type DedotTurnaroundState,
} from './DedotTurnaroundRig.ts';
import {
  drawNightmaryEnemy,
  type NightmaryAnimKind,
  type NightmaryEntityState,
} from './NightmaryEntities.ts';
import { NightmaryPostRenderer } from './NightmaryShader.ts';
import { getEffectiveCanvasDpr, getViewportMetrics } from '../utils/viewportScale.ts';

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
  boardParamsEl?: HTMLElement | null;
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
  private readonly arenaRenderer: VillainArenaRenderer;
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
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private hasPointerPos = false;
  private heroGazeX = 0;
  private heroGazeY = 0;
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
  private victoryMeltTriggered = false;
  private heroTurnPos = 0;
  private heroTurnLinear = 0;
  private heroTurnComboTimer = 0;
  private enemyTurnHoldTimer = 0;
  private heroVictoryStartTurnPos = 0;
  private heroBlockIsSelfBuff = false;
  private heroCastGlowColor = '#c792ff';
  private heroAttackColor = '#ffcf56';
  private heroVictoryMoveT = 0;
  private heroVictoryLoopT = 0;
  private heroTurnBurstFired = false;
  private heroBuffBurst: {
    kind: 'overcharge' | 'shield' | 'modifier';
    t: number;
    dur: number;
    accent: string;
    secondary: string;
    glyph: string;
  } | null = null;
  private onHeroStateChange?: (anim: NightmaryAnimKind, hitTick: number) => void;
  private lastReportedHeroAnim: NightmaryAnimKind = 'idle';
  private heroHitTick = 0;

  // Shockwave optis WebGL2
  private shockCenter: [number, number] = [0.5, 0.5];
  private shockProgress = 0;
  private shockStrength = 0;

  // VFX & partikel suasana ruangan
  private particles: ParticleFx[] = [];
  private slashes: SlashArc[] = [];
  private bolts: StarBolt[] = [];
  private readonly hurtVfx = new CombatHurtVfxController();
  private readonly attackVfx = new CombatAttackVfxController();
  private caliperFx: CaliperFx | null = null;
  private tangentFx: TangentBeamFx | null = null;
  private ambientMotes: AmbientMote[] = [];
  private hoveredCard: CardData | null = null;
  private plotAnim = { active: false, t: 1, dur: 0.72, methodType: '' };
  private lastTrackedIter = -1;
  private lastTrackedTurn = -1;
  private cursorFromX = 0;
  private cursorFromY = 0;
  private cursorVisualX = 0;
  private cursorVisualY = 0;

  private hudRefs: HudDomRefs = {
    heroFeetEl: null,
    heroHeadEl: null,
    enemyFeetEl: null,
    enemyHeadEl: null,
    boardParamsEl: null,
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
    this.arenaRenderer = new VillainArenaRenderer();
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

  public setHeroStateListener(cb?: (anim: NightmaryAnimKind, hitTick: number) => void): void {
    this.onHeroStateChange = cb;
    if (cb) {
      this.lastReportedHeroAnim = this.heroAnim.kind;
      cb(this.heroAnim.kind, this.heroHitTick);
    }
  }

  private reportHeroState(forceHit = false): void {
    if (forceHit) {
      this.heroHitTick += 1;
    }
    if (forceHit || this.heroAnim.kind !== this.lastReportedHeroAnim) {
      this.lastReportedHeroAnim = this.heroAnim.kind;
      this.onHeroStateChange?.(this.heroAnim.kind, this.heroHitTick);
    }
  }

  private triggerBuffBoom(
    kind: 'overcharge' | 'shield' | 'modifier',
    accent: string,
    secondary: string,
    glyph: string,
    heavy = false,
  ): void {
    const rm = gameFeel.getSettings().reduceMotion;
    this.heroBuffBurst = {
      kind,
      t: 0,
      dur: rm ? 0.42 : heavy ? 1.18 : 0.96,
      accent,
      secondary,
      glyph,
    };
    const isHammerCast = kind === 'modifier' || kind === 'overcharge';
    const cx = isHammerCast ? this.heroPos.x - 42 * this.heroPos.scale : this.heroPos.x;
    const cy = isHammerCast
      ? this.heroPos.y - 178 * this.heroPos.scale
      : this.heroPos.y - 108 * this.heroPos.scale;
    this.triggerShockwave(cx, cy, heavy ? 0.78 : 0.48);
    const flashColor: [number, number, number] =
      kind === 'overcharge'
        ? [1.0, 0.80, 0.36]
        : kind === 'shield'
          ? [0.32, 0.92, 0.84]
          : [0.76, 0.56, 1.0];
    gameFeel.feedback(heavy ? 'medium' : 'small', { flashColor });
    this.spawnBurst(cx, cy, heavy ? 34 : 24, heavy ? 285 : 215, 'star');
  }

  public setHoverPreview(card: CardData | null): void {
    this.hoveredCard = card;
  }

  private getDesiredCombatTurnPos(): number {
    if (
      this.combat &&
      !this.combat.is_defeat &&
      this.heroAnim.kind === 'block' &&
      this.heroBlockIsSelfBuff
    ) {
      return 1;
    }
    if (
      !this.combat ||
      this.combat.is_defeat ||
      this.heroAnim.kind === 'death' ||
      this.heroAnim.kind !== 'idle' ||
      this.enemyAnim.kind !== 'idle' ||
      this.bolts.length > 0 ||
      this.attackVfx.hasActiveProjectiles() ||
      this.heroTurnComboTimer > 0 ||
      this.enemyTurnHoldTimer > 0 ||
      !this.combat.hand.some((c) => c.can_play)
    ) {
      return 0;
    }
    return 1;
  }

  private getHoverMood(): 'neutral' | 'focus' | 'danger' | 'excited' {
    if (!this.combat) return 'neutral';
    if (this.hoveredCard) {
      const st = this.hoveredCard.preview?.status;
      if (st === 'danger') return 'danger';
      if (this.hoveredCard.preview?.will_win || st === 'victory') return 'excited';
      if (
        st === 'guard' ||
        this.hoveredCard.card_type === 'Attack' ||
        this.hoveredCard.card_type === 'Modifier'
      ) {
        return 'focus';
      }
    }
    if (this.combat.next_attack_multiplier > 1) return 'excited';
    return 'neutral';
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
      this.victoryMeltTriggered = false;
      this.heroTurnPos = 0;
      this.heroTurnLinear = 0;
      this.heroTurnComboTimer = 0;
      this.enemyTurnHoldTimer = 0;
      this.heroVictoryStartTurnPos = 0;
      this.heroBlockIsSelfBuff = false;
      this.heroCastGlowColor = '#c792ff';
      this.heroAttackColor = '#ffcf56';
      this.heroGazeX = 0;
      this.heroGazeY = 0;
      this.heroVictoryMoveT = 0;
      this.heroVictoryLoopT = 0;
      this.heroTurnBurstFired = false;
      this.heroBuffBurst = null;
      this.slashes = [];
      this.bolts = [];
      this.hurtVfx.reset();
      this.attackVfx.reset();
      this.caliperFx = null;
      this.tangentFx = null;
      this.hoveredCard = null;
      this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      this.enemyAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
    } else if (mode === 'MAP') {
      this.container.style.display = 'none';
      this.stopLoop();
      this.hoveredCard = null;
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

  public syncCombat(combat: CombatPayload, deferOutcomeAnim = false): void {
    const isNewEnemy = this.combat?.enemy.enemy_id !== combat.enemy.enemy_id;
    const isCombatReset =
      Boolean(this.combat?.is_victory && !combat.is_victory) ||
      Boolean(this.combat?.is_defeat && !combat.is_defeat) ||
      (!isNewEnemy &&
        combat.iteration_count === 0 &&
        (this.lastTrackedIter > 0 || combat.turn_number < this.lastTrackedTurn));
    const nextRoom = parseStageIndex(combat);
    this.combat = combat;
    if (isNewEnemy || isCombatReset || !combat.is_victory) {
      this.activeRoomId = nextRoom;
    }
    if (this.mode === 'COMBAT') {
      soundEngine.setStageTheme(this.activeRoomId);
    }

    if (isNewEnemy || isCombatReset) {
      this.enemyBurning = false;
      this.enemyBurnProgress = 0;
      this.victoryMeltTriggered = false;
      this.heroTurnComboTimer = 0;
      this.enemyTurnHoldTimer = 0;
      this.heroVictoryStartTurnPos = 0;
      this.heroBlockIsSelfBuff = false;
      this.heroCastGlowColor = '#c792ff';
      this.heroAttackColor = '#ffcf56';
      this.heroVictoryMoveT = 0;
      this.heroVictoryLoopT = 0;
      this.heroTurnBurstFired = false;
      this.heroBuffBurst = null;
      this.bolts = [];
      this.slashes = [];
      this.hurtVfx.reset();
      this.attackVfx.reset();
      this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      this.enemyAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      const initialTurn = gameFeel.getSettings().reduceMotion ? this.getDesiredCombatTurnPos() : 0;
      this.heroTurnLinear = initialTurn;
      this.heroTurnPos = initialTurn;
      this.caliperFx = null;
      this.tangentFx = null;
      this.hoveredCard = null;
      this.lastTrackedIter = combat.iteration_count;
      this.cursorFromX = combat.cursor_x;
      this.cursorFromY = combat.cursor_y;
      this.cursorVisualX = combat.cursor_x;
      this.cursorVisualY = combat.cursor_y;
      this.plotAnim = { active: false, t: 1, dur: 0.72, methodType: '' };
    } else if (combat.iteration_count !== this.lastTrackedIter && combat.last_result) {
      this.cursorFromX = this.cursorVisualX;
      this.cursorFromY = this.cursorVisualY;
      this.lastTrackedIter = combat.iteration_count;
      const rm = gameFeel.getSettings().reduceMotion;
      const mType = String(combat.last_result.visual_geometry?.type ?? '');
      this.plotAnim = { active: !rm, t: rm ? 1 : 0, dur: 0.72, methodType: mType };
    }
    if (!combat.is_victory) {
      this.victoryMeltTriggered = false;
      this.heroVictoryMoveT = 0;
      this.heroVictoryLoopT = 0;
      this.heroTurnBurstFired = false;
    }
    this.lastTrackedTurn = combat.turn_number;

    if (combat.is_victory && !this.enemyBurning && !deferOutcomeAnim) {
      this.triggerEnemyVictoryMelt(false, true);
    }
    if (combat.is_defeat && this.heroAnim.kind !== 'death' && !deferOutcomeAnim) {
      this.heroAnim = { kind: 'death', t: 0, dur: 1.1, fired: true };
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.width <= 0 || this.height <= 0) return;
    const rect = this.container.getBoundingClientRect();
    const vpScale = getViewportMetrics().scale || 1;
    const scaleX = rect.width > 0 ? this.width / rect.width : 1 / vpScale;
    const scaleY = rect.height > 0 ? this.height / rect.height : 1 / vpScale;
    this.pointerScreenX = (e.clientX - rect.left) * scaleX;
    this.pointerScreenY = (e.clientY - rect.top) * scaleY;
    this.hasPointerPos = true;
    this.mouseTargetX = Math.max(-1, Math.min(1, (this.pointerScreenX / Math.max(1, this.width)) * 2 - 1));
    this.mouseTargetY = Math.max(-1, Math.min(1, (this.pointerScreenY / Math.max(1, this.height)) * 2 - 1));
  }

  private handleResize(): void {
    const vp = getViewportMetrics();
    this.width = Math.max(320, vp.logicalWidth);
    this.height = Math.max(240, vp.logicalHeight);
    this.dpr = getEffectiveCanvasDpr(1.85);

    const rw = Math.floor(this.width * this.dpr);
    const rh = Math.floor(this.height * this.dpr);
    if (this.sceneCanvas.width !== rw || this.sceneCanvas.height !== rh) {
      this.sceneCanvas.width = rw;
      this.sceneCanvas.height = rh;
    }
    if (this.enemyCanvas.width !== rw || this.enemyCanvas.height !== rh) {
      this.enemyCanvas.width = rw;
      this.enemyCanvas.height = rh;
    }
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
    this.horizonY = isCombat ? this.height * 0.20 : this.height * 0.46;

    const reduceMotion = gameFeel.getSettings().reduceMotion;
    const px = reduceMotion ? 0 : this.parallaxX;
    const py = reduceMotion ? 0 : this.parallaxY;

    if (isCombat) {
      // Kamera dasar 2.5D serong TERKUNCI (ZERO parallax di lantai agar Dedot & Musuh menapak 100% mantap!)
      this.camX = -36;
      this.camY = 236;

      // Kalkulasi sejajar kiri-kanan antara Papan Grafik (kiri bawah) & Buku Dek (kanan bawah)
      const isCompact = this.width <= 1120;
      const dockRight = isCompact ? 114 : Math.max(132, Math.min(184, this.width * 0.115));
      const bookW = isCompact ? 396 : Math.max(418, Math.min(504, this.width * 0.335));
      const flopsReserve = 108;
      const dockLeftX = this.width - dockRight - bookW - flopsReserve;

      const ex = Math.max(24, this.width * 0.022);
      const ew = Math.max(340, Math.min(this.width * 0.48, dockLeftX - ex - 22));
      const eh = Math.max(
        200,
        Math.min(254, (isCompact ? 220 : 238) + Math.max(0, (this.height - 760) * 0.06)),
      );
      const ey = Math.max(290, this.height - eh - 26);
      this.boardRect = { x: ex, y: ey, w: ew, h: eh };

      // Dedot Over-the-Shoulder 2.5D berdiri penuh di lantai panggung, digeser sedikit ke kanan
      // agar Health Bar Lokomotif + Potret Ekspresif di SAMPING KIRI Dedot punya ruang lega & tidak padat!
      const heroY = Math.max(348, ey - 22);
      const heroScale = Math.max(
        1.12,
        Math.min(1.68, (heroY - 144) / (940 * DEDOT_RIG_NORMALIZED_SCALE)),
      );
      const heroX = Math.max(
        426,
        Math.min(this.width * 0.345, ex + 448),
      );
      this.heroPos = {
        x: heroX,
        y: heroY,
        scale: heroScale,
      };

      // Musuh diperbesar (~1.26x lebih gagah) berdiri kokoh di atas podium takhta 3D kanan-tengah
      const enemyScale = Math.max(0.62, Math.min(0.84, baseUnit * 0.74));
      this.enemyPos = {
        x: Math.min(this.width - 162, Math.max(heroX + 410, this.width * 0.788)),
        y: Math.max(242, Math.min(ey - 134, this.height * 0.422)),
        scale: enemyScale,
      };

      // Bar Lokomotif Dedot (284px) ditempatkan di SAMPING KIRI Dedot dengan margin tepi aman & ruang lega dari kaki
      const leftBarCenterX = Math.max(
        156,
        Math.min(heroX - Math.max(198, 178 * Math.min(1.15, heroScale * 0.72)), ex + 146),
      );

      this.latestAnchors = {
        heroFeet: {
          x: leftBarCenterX,
          y: Math.min(ey - 104, heroY - 88),
        },
        heroHead: {
          x: this.heroPos.x + 14,
          y: Math.max(82, this.heroPos.y - 215 * heroScale),
        },
        enemyFeet: {
          x: Math.min(this.width - 158, this.enemyPos.x),
          y: this.enemyPos.y + 12,
        },
        enemyHead: {
          x: Math.min(this.width - 158, this.enemyPos.x),
          y: Math.max(84, this.enemyPos.y - 238 * enemyScale - 14),
        },
      };
      this.syncHudDomPositions();
      return;
    }

    this.camX = px * 58;
    this.camY = 172 - py * 16;

    // Papan Proyeksi Malam di tengah (z = 445) pada Layar Judul
    const pTL = this.project3D(-270, 300, 445);
    const pBR = this.project3D(270, 42, 445);
    const minTop = Math.max(70, this.height * 0.12);
    const maxBot = this.height - 96;
    const ey = Math.max(minTop, Math.min(pTL.y, maxBot - 148));
    const eh = Math.max(142, Math.min(pBR.y, maxBot) - ey);
    const ew = Math.max(260, Math.min(this.width * 0.48, pBR.x - pTL.x));
    const ex = (pTL.x + pBR.x) * 0.5 - ew * 0.5;
    this.boardRect = { x: ex, y: ey, w: ew, h: eh };

    const actorSpanX = Math.max(365, Math.min(475, (this.width * 0.355) / (this.focal / (335 - this.camZ))));
    const hProj = this.project3D(-actorSpanX, 0, 335);
    const eProj = this.project3D(actorSpanX, 0, 335);
    const actorFloorY = Math.min(hProj.y, this.height - 76);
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
      this.hudRefs.heroFeetEl.style.opacity = this.heroVictoryMoveT > 0.15 ? '0' : '1';
      this.hudRefs.heroFeetEl.style.transition = 'opacity 0.24s ease';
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
    if (this.hudRefs.boardParamsEl) {
      const bx = this.boardRect.x + 8;
      const by = this.boardRect.y - 17;
      const bw = Math.max(260, this.boardRect.w - 16);
      this.hudRefs.boardParamsEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
      this.hudRefs.boardParamsEl.style.width = `${bw.toFixed(1)}px`;
    }
  }

  private mapMathToBoard(mx: number, my: number, enemy: EnemyData): [number, number] {
    const padLeft = 44;
    const padRight = 22;
    const padTop = 26;
    const padBot = 34;
    const innerX = this.boardRect.x + padLeft;
    const innerY = this.boardRect.y + padTop;
    const innerW = Math.max(80, this.boardRect.w - padLeft - padRight);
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
    const heroMuzzle =
      this.mode === 'COMBAT'
        ? { x: this.heroPos.x + 83 * this.heroPos.scale, y: this.heroPos.y - 118 * this.heroPos.scale }
        : { x: this.heroPos.x + 28, y: this.heroPos.y - 98 * this.heroPos.scale };
    const heroHurtMid =
      this.mode === 'COMBAT'
        ? { x: this.heroPos.x, y: this.heroPos.y - 115 * this.heroPos.scale }
        : { x: this.heroPos.x + 12, y: this.heroPos.y - 96 * this.heroPos.scale };
    const enemyMid = { x: this.enemyPos.x - 10, y: this.enemyPos.y - 96 * this.enemyPos.scale };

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

      // Selesaikan callback animasi sebelumnya jika kartu berikutnya dimainkan sangat cepat
      if (!this.heroAnim.fired && this.heroAnim.onAct) {
        this.heroAnim.fired = true;
        this.heroAnim.onAct();
      }
      if (this.caliperFx && !this.caliperFx.clamped && this.caliperFx.onClamp) {
        this.caliperFx.clamped = true;
        this.caliperFx.onClamp();
      }

      if (event.is_divergent) {
        const feelCfg = gameFeel.getSettings();
        this.heroBlockIsSelfBuff = false;
        this.heroTurnComboTimer = 1.25;
        this.enemyTurnHoldTimer = 0;
        soundEngine.playSpell('divergence');
        this.heroAnim = { kind: 'hurt', t: 0, dur: 0.62, fired: true };
        this.heroHitFlash = 1;
        this.reportHeroState(true);
        gameFeel.feedback('large', { flashColor: [0.98, 0.22, 0.34] });
        this.triggerShockwave(heroHurtMid.x, heroHurtMid.y, 0.94);
        this.hurtVfx.triggerHeroHurt(heroHurtMid.x, heroHurtMid.y, {
          damage: event.hp_lost ?? 15,
          heavy: true,
          divergent: true,
          bodyRadius: Math.round(118 * this.heroPos.scale),
          reduceMotion: feelCfg.reduceMotion,
          reduceFlashing: feelCfg.reduceFlashing,
        });
        this.onImpactPopup?.({
          target: 'hero',
          text: `DIVERGENSI! -${event.hp_lost ?? 15}`,
          color: '#ff4d63',
          large: true,
        });
        if (event.victory || this.combat?.is_victory) {
          this.triggerEnemyVictoryMelt(true);
        }
        return;
      }

      if (isIntegration) {
        // PERISAI: Dedot tetap menghadap pemain (tanpa berbalik ke musuh) & merayakan rasa aman/kuat!
        this.heroBlockIsSelfBuff = true;
        this.heroTurnComboTimer = 0;
        this.enemyTurnHoldTimer = 0;
        soundEngine.playWindup();
        this.heroAnim = {
          kind: 'block',
          t: 0,
          dur: 0.90,
          fired: false,
          onAct: () => {
            soundEngine.playSpell('shield');
            const gained = event.block_gained ?? 0;
            this.triggerBuffBoom('shield', '#52f0d4', '#ffcf56', '∫', gained >= 8);
            this.onImpactPopup?.({
              target: 'hero',
              text: `+${gained.toFixed(1)} PERISAI BINTANG`,
              color: '#52e8bc',
              large: gained >= 8,
            });
            if (event.victory || this.combat?.is_victory) {
              this.triggerEnemyVictoryMelt(true);
            }
          },
        };
        this.reportHeroState();
        return;
      }

      if (isModifier) {
        // SIHIR: Dedot berbalik & menyalurkan sihir dengan palu paus bersinar (bukan blaster)
        this.heroBlockIsSelfBuff = false;
        this.heroTurnComboTimer = 1.25;
        this.enemyTurnHoldTimer = 0;
        this.heroCastGlowColor =
          mk === 'central_diff'
            ? '#ffcf56'
            : mk === 'adjust_partition'
              ? '#4ce6b0'
              : mk === 'tune_alpha'
                ? '#ffb347'
                : mk === 'forward_diff'
                  ? '#52b8ff'
                  : '#c792ff';
        soundEngine.playWindup();
        this.heroAnim = {
          kind: 'cast',
          t: 0,
          dur: 0.78,
          fired: false,
          onAct: () => {
            soundEngine.playSpell('modifier');
            if (mk === 'central_diff') {
              this.triggerBuffBoom('overcharge', '#ffcf56', '#b87cff', '2×', true);
            } else if (mk === 'adjust_partition') {
              this.triggerBuffBoom('modifier', '#4ce6b0', '#ffcf56', 'n', false);
            } else if (mk === 'tune_alpha') {
              this.triggerBuffBoom('modifier', '#ffb347', '#ffe27a', 'α', false);
            } else if (mk === 'forward_diff') {
              this.triggerBuffBoom('modifier', '#52b8ff', '#a8e6ff', 'Δ+', false);
            } else {
              this.triggerBuffBoom('modifier', '#c792ff', '#ffcf56', 'Δ-', false);
            }
            this.onImpactPopup?.({
              target: 'hero',
              text: mk === 'central_diff' ? '★ 2× PANAH BINTANG!' : event.card_name || 'SIAPKAN!',
              color: mk === 'central_diff' ? '#ffcf56' : '#c792ff',
              large: mk === 'central_diff',
            });
            if (event.victory || this.combat?.is_victory) {
              this.triggerEnemyVictoryMelt(true);
            }
          },
        };
        this.reportHeroState();
        return;
      }

      this.heroBlockIsSelfBuff = false;
      this.heroTurnComboTimer = 1.25;
      this.enemyTurnHoldTimer = 0;

      const boltCol =
        mk === 'fourier_decompose'
          ? '#52b2ff'
          : mk === 'simulated_annealing'
            ? '#ffad42'
            : mk === 'rk4_step'
              ? '#4de3a7'
              : '#ffcf56';

      this.heroAttackColor = boltCol;
      soundEngine.playWindup();
      this.heroAnim = {
        kind: 'attack',
        t: 0,
        dur: 0.66,
        fired: false,
        onAct: () => {
          const enemy = this.combat?.enemy;
          const geom = this.combat?.last_result?.visual_geometry ?? {};

          if (mk === 'bisection' && enemy) {
            const aVal = Number(geom.a ?? this.combat?.bracket_a ?? enemy.x_domain[0]);
            const bVal = Number(geom.b ?? this.combat?.bracket_b ?? enemy.x_domain[1]);
            const mVal = Number(geom.c ?? geom.mid ?? (aVal + bVal) * 0.5);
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
            };
          } else if (mk === 'newton_raphson' && enemy) {
            const x0 = Number(geom.x_n ?? geom.x0 ?? this.combat?.current_x ?? 0);
            const y0 = Number(geom.f_x ?? geom.y0 ?? 0);
            const x1 = Number(geom.x_next ?? geom.x1 ?? x0);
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

          gameFeel.addTrauma(event.was_doubled ? 0.38 : 0.26);
          gameFeel.triggerZoomPunch(event.was_doubled ? 0.020 : 0.013);
          const muzzleX =
            this.mode === 'COMBAT' ? heroMuzzle.x + 12 * this.heroPos.scale : heroMuzzle.x;
          const muzzleY =
            this.mode === 'COMBAT' ? heroMuzzle.y - 4 * this.heroPos.scale : heroMuzzle.y;

          // Tombak Energi Bintang Berat meluncur tajam dari moncong Blaster Dedot ke Mainan Musuh!
          this.attackVfx.spawnAttackProjectile({
            x0: muzzleX,
            y0: muzzleY,
            cx: (muzzleX + enemyMid.x) * 0.5,
            cy: Math.min(muzzleY, enemyMid.y) - 56,
            x1: enemyMid.x,
            y1: enemyMid.y,
            color: boltCol,
            methodKey: mk,
            doubled: Boolean(event.was_doubled),
            reduceMotion: gameFeel.getSettings().reduceMotion,
            onArrive: () => this.hitEnemy(event, enemyMid, boltCol),
          });
        },
      };
      return;
    }

    if (event.type === 'enemy_attack' || event.type === 'end_turn') {
      this.heroTurnComboTimer = 0;
      this.enemyTurnHoldTimer = event.skipped ? 0.35 : 0.45;
      if (event.skipped) {
        if (event.victory || this.combat?.is_victory) {
          this.triggerEnemyVictoryMelt(true);
        }
        return;
      }
      if (!this.heroAnim.fired && this.heroAnim.onAct) {
        this.heroAnim.fired = true;
        this.heroAnim.onAct();
      }
      if (!this.enemyAnim.fired && this.enemyAnim.onAct) {
        this.enemyAnim.fired = true;
        this.enemyAnim.onAct();
      }
      const dmg = event.stability_lost ?? 0;
      const blocked = event.blocked ?? 0;
      this.enemyAnim = {
        kind: 'attack',
        t: 0,
        dur: 0.62,
        fired: false,
        onAct: () => {
          const enemyArcMidX = (heroHurtMid.x + enemyMid.x) * 0.5;
          this.bolts.push({
            x0: enemyMid.x - 24,
            y0: enemyMid.y - 12,
            cx: enemyArcMidX,
            cy: Math.min(heroHurtMid.y, enemyMid.y) - 52,
            x1: heroHurtMid.x,
            y1: heroHurtMid.y,
            color: '#ff4259',
            life: 0.32,
            maxLife: 0.32,
            history: [],
            onArrive: () => {
              this.heroBlockIsSelfBuff = false;
              if (dmg > 0) {
                const feelCfg = gameFeel.getSettings();
                const isHeavyHit = dmg >= 10;
                soundEngine.playSpell('enemy_hit');
                this.heroAnim = {
                  kind: event.defeat || event.is_defeat ? 'death' : 'hurt',
                  t: 0,
                  dur: event.defeat || event.is_defeat ? 1.1 : 0.58,
                  fired: true,
                };
                this.heroHitFlash = 1;
                this.reportHeroState(true);
                gameFeel.feedback(isHeavyHit ? 'large' : 'medium', {
                  flashColor: [0.98, 0.22, 0.34],
                });
                this.triggerShockwave(heroHurtMid.x, heroHurtMid.y, isHeavyHit ? 0.94 : 0.64);
                this.hurtVfx.triggerHeroHurt(heroHurtMid.x, heroHurtMid.y, {
                  damage: dmg,
                  heavy: isHeavyHit,
                  bodyRadius: Math.round(118 * this.heroPos.scale),
                  reduceMotion: feelCfg.reduceMotion,
                  reduceFlashing: feelCfg.reduceFlashing,
                });
                this.onImpactPopup?.({
                  target: 'hero',
                  text: `-${dmg} STABILITY`,
                  color: '#ff5964',
                  large: dmg >= 14,
                });
              } else {
                soundEngine.playSpell('shield');
                this.heroAnim = { kind: 'block', t: 0, dur: 0.46, fired: true };
                this.reportHeroState();
                this.triggerBuffBoom('shield', '#52f0d4', '#85d6ff', '✦', false);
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
              if (event.victory || this.combat?.is_victory) {
                this.triggerEnemyVictoryMelt(true);
              }
            },
          });
        },
      };
    }
  }

  private triggerEnemyVictoryMelt(withImpactBurst = true, instantSnap = false): void {
    if (this.victoryMeltTriggered) return;
    this.victoryMeltTriggered = true;
    this.heroBlockIsSelfBuff = false;
    this.enemyAnim = { kind: 'death', t: 0, dur: 1.5, fired: true };
    this.enemyBurning = true;
    this.enemyBurnProgress = Math.max(0.002, this.enemyBurnProgress);
    this.heroAnim = { kind: 'victory', t: 0, dur: 1.05, fired: true };
    if (instantSnap) {
      // Snapshot kemenangan yang sudah selesai langsung menempatkan Dedot di tengah menghadap depan
      this.heroVictoryMoveT = 1;
      this.heroVictoryStartTurnPos = 1;
      this.heroTurnLinear = 1;
      this.heroTurnPos = 1;
      this.heroVictoryLoopT = 0.92;
      this.heroTurnBurstFired = true;
    } else {
      this.heroVictoryMoveT = 0;
      this.heroVictoryStartTurnPos = this.heroTurnPos;
      this.heroVictoryLoopT = 0;
      this.heroTurnBurstFired = false;
    }
    soundEngine.playSpell('victory');
    gameFeel.feedback('large', { flashColor: [1.0, 0.82, 0.38] });
    if (withImpactBurst) {
      const enemyMid = { x: this.enemyPos.x - 10, y: this.enemyPos.y - 96 * this.enemyPos.scale };
      this.triggerShockwave(enemyMid.x, enemyMid.y, 0.94);
      this.spawnBurst(enemyMid.x, enemyMid.y, 30, 280, 'ember');
    }
    this.onImpactPopup?.({
      target: 'enemy',
      text: '★ KONVERGEN · LEBUR! ★',
      color: '#ffcf56',
      large: true,
    });
  }

  private hitEnemy(
    event: CombatActionEvent,
    enemyMid: { x: number; y: number },
    color: string,
  ): void {
    const isVictoryHit = Boolean(event.victory || this.combat?.is_victory);
    const heavy = Boolean(event.was_doubled || isVictoryHit || event.shield_broken || event.is_uphill_jump);
    this.enemyHitFlash = 1;

    this.attackVfx.triggerEnemyImpact({
      x: enemyMid.x,
      y: enemyMid.y,
      color,
      heavy,
      doubled: Boolean(event.was_doubled),
      shieldBroken: Boolean(event.shield_broken),
      methodKey: event.method_key,
      reduceMotion: gameFeel.getSettings().reduceMotion,
    });
    this.triggerShockwave(enemyMid.x, enemyMid.y, heavy ? 0.96 : 0.62);

    if (isVictoryHit) {
      this.triggerEnemyVictoryMelt(false, false);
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
        c.font = `700 ${Math.round(11 + m.r * 2)}px "DynaPuff", sans-serif`;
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
   * Papan Proyeksi Numerik Berbingkai Kayu & Lampu Peri (Kontras Tinggi > 12:1 di Semua Ruangan!)
   */
  private drawNightlightMathBoard(c: CanvasRenderingContext2D): void {
    const { x, y, w, h } = this.boardRect;
    const reduceMotion = gameFeel.getSettings().reduceMotion;
    const shift = reduceMotion ? 0 : -this.parallaxX * 6;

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

    // Permukaan Slate Malam Dalam (`#1a2138 -> #121628`), menjamin keterbacaan kurva f(x) maksimal!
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
      const pulse = reduceMotion ? 1 : 0.88 + 0.14 * Math.sin(this.elapsed * 3.2 + i);
      const gg = c.createRadialGradient(bx, by, 1, bx, by, 13 * pulse);
      gg.addColorStop(0, '#fffce0');
      gg.addColorStop(0.45, '#ffcf56');
      gg.addColorStop(1, 'rgba(255, 207, 86, 0)');
      c.fillStyle = gg;
      c.beginPath();
      c.arc(bx, by, 13 * pulse, 0, Math.PI * 2);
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

    // Tag Kain Jahit Rumus f(x) + Domain + Toleransi tersemat di rel kayu bawah papan
    if (this.mode === 'COMBAT' && this.combat) {
      const [dx0, dx1] = this.combat.enemy.x_domain;
      const pillTxt = `${this.combat.enemy.formula_str}   ·   Domain [${dx0.toFixed(1)}, ${dx1.toFixed(1)}]   ·   ε = ${this.combat.epsilon}`;
      c.font = '700 12px "JetBrains Mono", monospace';
      const maxPillW = Math.max(240, w - 28);
      const pillH = 24;
      const pillW = Math.min(maxPillW, Math.max(280, c.measureText(pillTxt).width + 30));
      const pillX = Math.max(x + 14, Math.min(x + w - pillW - 14, x + (w - pillW) * 0.5));
      const pillY = y + h - 9;
      c.fillStyle = '#241c33';
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(pillX, pillY, pillW, pillH, 12);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff5d6';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(pillTxt, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5, pillW - 18);
    }
    c.restore();
  }

  private static easeOutCubic(t: number): number {
    const k = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - k, 3);
  }

  private drawBoardCallout(
    c: CanvasRenderingContext2D,
    px: number,
    py: number,
    text: string,
    accent: string,
    align: 'center' | 'left' | 'right' = 'center',
  ): void {
    const { x, y, w, h } = this.boardRect;
    c.save();
    c.font = '700 10.5px "DynaPuff", sans-serif';
    const textW = c.measureText(text).width;
    const pillW = Math.min(w - 16, Math.ceil(textW + 14));
    const pillH = 19;
    let bx = align === 'left' ? px : align === 'right' ? px - pillW : px - pillW * 0.5;
    let by = py - pillH * 0.5;
    bx = Math.max(x + 6, Math.min(x + w - pillW - 6, bx));
    by = Math.max(y + 6, Math.min(y + h - pillH - 6, by));

    c.fillStyle = 'rgba(22, 16, 36, 0.92)';
    c.strokeStyle = '#181026';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx, by, pillW, pillH, 9);
    c.fill();
    c.stroke();

    c.strokeStyle = accent;
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(bx + 1, by + 1, pillW - 2, pillH - 2, 8);
    c.stroke();

    c.fillStyle = accent;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, bx + pillW * 0.5, by + pillH * 0.5 + 0.5, pillW - 10);
    c.restore();
  }

  private drawArrowHead(
    c: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    size: number,
    color: string,
  ): void {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    c.save();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x1 - size * Math.cos(ang - 0.45), y1 - size * Math.sin(ang - 0.45));
    c.lineTo(x1 - size * Math.cos(ang + 0.45), y1 - size * Math.sin(ang + 0.45));
    c.closePath();
    c.fill();
    c.restore();
  }

  private drawStaticEnemyAnnotations(c: CanvasRenderingContext2D, combat: CombatPayload): void {
    const enemy = combat.enemy;
    const { x, y, w, h } = this.boardRect;

    // Pita toleransi epsilon horizontal
    const targetY =
      enemy.enemy_type === 'Optimization Boss' && enemy.global_minimum
        ? enemy.global_minimum[1]
        : (enemy.target_value ?? 0);
    const eps = Math.max(0.01, combat.epsilon);
    const [, tolTop] = this.mapMathToBoard(enemy.x_domain[0], targetY + eps, enemy);
    const [, tolBot] = this.mapMathToBoard(enemy.x_domain[0], targetY - eps, enemy);
    const [, tolMid] = this.mapMathToBoard(enemy.x_domain[0], targetY, enemy);
    const bandTop = Math.min(tolTop, tolBot);
    const bandH = Math.max(4, Math.abs(tolBot - tolTop));
    c.save();
    c.fillStyle = 'rgba(82, 232, 188, 0.11)';
    c.fillRect(x + 8, bandTop, w - 16, bandH);
    c.strokeStyle = 'rgba(82, 232, 188, 0.45)';
    c.lineWidth = 1.2;
    c.setLineDash([5, 5]);
    c.beginPath();
    c.moveTo(x + 8, tolMid);
    c.lineTo(x + w - 8, tolMid);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(130, 245, 221, 0.85)';
    c.font = '700 10px "JetBrains Mono", monospace';
    c.textAlign = 'right';
    c.fillText(`ε=${eps}`, x + w - 10, Math.max(y + 16, tolMid - 5));
    c.restore();

    // Modul 3 Root Finding: Pita Zona Datar (bahaya Newton-Raphson) & label Akar Target
    const hoveringNewton = this.hoveredCard?.method_key === 'newton_raphson';
    if (enemy.enemy_type === 'Root Finding' && Array.isArray(enemy.flat_zones)) {
      let labeledZone = false;
      for (const [z0, z1] of enemy.flat_zones) {
        const [sx0] = this.mapMathToBoard(z0, 0, enemy);
        const [sx1] = this.mapMathToBoard(z1, 0, enemy);
        const zx = Math.min(sx0, sx1);
        const zw = Math.max(8, Math.abs(sx1 - sx0));
        const nearCursor = combat.cursor_x >= z0 - 0.35 && combat.cursor_x <= z1 + 0.35;
        const activeZone = hoveringNewton || nearCursor;

        c.save();
        c.fillStyle = activeZone ? 'rgba(255, 89, 100, 0.24)' : 'rgba(255, 89, 100, 0.11)';
        c.fillRect(zx, y + 10, zw, h - 20);
        if (activeZone) {
          c.strokeStyle = 'rgba(255, 117, 136, 0.72)';
          c.lineWidth = 1.4;
          c.setLineDash([4, 4]);
          c.strokeRect(zx, y + 10, zw, h - 20);
          c.setLineDash([]);
        }
        c.restore();

        if (activeZone && !labeledZone) {
          labeledZone = true;
          this.drawBoardCallout(c, zx + zw * 0.5, y + 24, '⚠ Zona Datar', '#ff7588');
        }
      }
    }

    // Modul 7 ODE: Medan lereng hijau zamrud bercahaya
    if (enemy.slope_field && enemy.slope_field.length > 0) {
      c.save();
      c.strokeStyle = 'rgba(82, 232, 188, 0.52)';
      c.lineWidth = 1.8;
      for (const [st, sy, slope] of enemy.slope_field) {
        const [px, py] = this.mapMathToBoard(st, sy, enemy);
        const ang = Math.atan(-slope * 0.45);
        c.beginPath();
        c.moveTo(px - Math.cos(ang) * 8, py - Math.sin(ang) * 8);
        c.lineTo(px + Math.cos(ang) * 8, py + Math.sin(ang) * 8);
        c.stroke();
      }
      c.restore();
    }

    // Modul 3: Bracket [a, b] aktif
    if (combat.bracket_a !== null && combat.bracket_b !== null) {
      const [bxA] = this.mapMathToBoard(combat.bracket_a, 0, enemy);
      const [bxB] = this.mapMathToBoard(combat.bracket_b, 0, enemy);
      const left = Math.min(bxA, bxB);
      const span = Math.max(4, Math.abs(bxB - bxA));
      c.save();
      c.fillStyle = 'rgba(255, 207, 86, 0.11)';
      c.fillRect(left, y + 10, span, h - 20);
      c.strokeStyle = 'rgba(255, 207, 86, 0.72)';
      c.lineWidth = 1.8;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.moveTo(bxA, y + 10);
      c.lineTo(bxA, y + h - 10);
      c.moveTo(bxB, y + 10);
      c.lineTo(bxB, y + h - 10);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    if (enemy.enemy_type === 'Wave Shield' && combat.active_shield > 0) {
      this.drawBoardCallout(c, x + 10, y + 20, `Perisai Gelombang (${combat.active_shield.toFixed(0)})`, '#52b2ff', 'left');
    }

    // Modul 10 Optimization Boss: panah kecil arah turun lereng di kursor aktif
    if (enemy.enemy_type === 'Optimization Boss') {
      const pts = enemy.curve_segments.flat();
      let leftPt: [number, number] | null = null;
      let rightPt: [number, number] | null = null;
      for (const pt of pts) {
        if (pt[0] <= combat.cursor_x) leftPt = pt;
        else {
          rightPt = pt;
          break;
        }
      }
      if (leftPt && rightPt && rightPt[0] > leftPt[0]) {
        const slope = (rightPt[1] - leftPt[1]) / (rightPt[0] - leftPt[0]);
        if (Math.abs(slope) > 0.12) {
          const dir = slope > 0 ? -1 : 1;
          const [kx, ky] = this.mapMathToBoard(this.cursorVisualX, this.cursorVisualY, enemy);
          const ax = kx + dir * 24;
          c.save();
          c.strokeStyle = '#52e8bc';
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(kx, ky);
          c.lineTo(ax, ky);
          c.stroke();
          this.drawArrowHead(c, kx, ky, ax, ky, 6, '#52e8bc');
          c.restore();
        }
      }
    }
  }

  private drawMethodResultLayer(
    c: CanvasRenderingContext2D,
    combat: CombatPayload,
    res: NumericalResultData,
    animP: number,
  ): void {
    const enemy = combat.enemy;
    const geom = res.visual_geometry ?? {};
    const gtype = typeof geom.type === 'string' ? geom.type : '';
    const { x, y, w, h } = this.boardRect;

    // 1. Modul 5: Integrasi (Persegi, Trapesium, Simpson)
    if (gtype === 'rectangle' || gtype === 'trapezoid' || gtype === 'simpson') {
      const a = Number(geom.a ?? 0);
      const b = Number(geom.b ?? 2);
      const [, syBase] = this.mapMathToBoard(a, 0, enemy);

      if (gtype === 'rectangle') {
        const bars = Array.isArray(geom.bars) ? (geom.bars as Array<Record<string, unknown>>) : [];
        const total = Math.max(1, bars.length);
        bars.forEach((bar, i) => {
          const x0 = Number(bar.x0 ?? 0);
          const x1 = Number(bar.x1 ?? 0);
          const hv = Number(bar.height ?? 0);
          const localP = Math.max(0, Math.min(1, animP * total - i * 0.65));
          if (localP <= 0) return;
          const [sxL] = this.mapMathToBoard(x0, 0, enemy);
          const [sxR] = this.mapMathToBoard(x1, 0, enemy);
          const [, syTop] = this.mapMathToBoard(x0, hv * localP, enemy);
          const rw = Math.max(2, sxR - sxL);
          const rh = syTop - syBase;

          c.save();
          c.fillStyle = 'rgba(255, 173, 66, 0.36)';
          c.strokeStyle = '#ffad42';
          c.lineWidth = 1.6;
          c.fillRect(sxL, syBase, rw, rh);
          c.strokeRect(sxL, syBase, rw, rh);

          // Arsiran koral tipis menunjukkan celah atap kotak vs kurva asli = Truncation Error!
          if (localP > 0.7) {
            const sxMid = (x0 + x1) * 0.5;
            const segPts = enemy.curve_segments.flat().filter(([wx]) => wx >= x0 && wx <= x1);
            if (segPts.length >= 2) {
              const avgAbsY =
                segPts.reduce((acc, [, wy]) => acc + Math.abs(wy), 0) / segPts.length;
              const [, syCurve] = this.mapMathToBoard(sxMid, avgAbsY, enemy);
              const gapTop = Math.min(syTop, syCurve);
              const gapH = Math.abs(syTop - syCurve);
              if (gapH > 3) {
                c.fillStyle = 'rgba(255, 89, 100, 0.38)';
                c.fillRect(sxL + 1, gapTop, Math.max(1, rw - 2), gapH);
              }
            }
          }
          c.restore();
        });
        if (animP > 0.6) {
          const [mx] = this.mapMathToBoard((a + b) * 0.5, 0, enemy);
          this.drawBoardCallout(c, mx, y + 22, 'Celah = Galat Pemotongan', '#ffad42');
        }
        return;
      }

      if (gtype === 'trapezoid') {
        const traps = Array.isArray(geom.trapezoids)
          ? (geom.trapezoids as Array<Record<string, unknown>>)
          : [];
        const total = Math.max(1, traps.length);
        traps.forEach((tr, i) => {
          const x0 = Number(tr.x0 ?? 0);
          const x1 = Number(tr.x1 ?? 0);
          const y0 = Number(tr.y0 ?? 0);
          const y1 = Number(tr.y1 ?? 0);
          const localP = Math.max(0, Math.min(1, animP * total - i * 0.65));
          if (localP <= 0) return;
          const [sxL] = this.mapMathToBoard(x0, 0, enemy);
          const [sxR] = this.mapMathToBoard(x1, 0, enemy);
          const [, syL] = this.mapMathToBoard(x0, y0 * localP, enemy);
          const [, syR] = this.mapMathToBoard(x1, y1 * localP, enemy);
          c.save();
          c.fillStyle = 'rgba(82, 178, 255, 0.38)';
          c.strokeStyle = '#78c6ff';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(sxL, syBase);
          c.lineTo(sxL, syL);
          c.lineTo(sxR, syR);
          c.lineTo(sxR, syBase);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        });
        if (animP > 0.6) {
          const [mx] = this.mapMathToBoard((a + b) * 0.5, 0, enemy);
          this.drawBoardCallout(c, mx, y + 22, 'Trapesium · Tanpa Penalti', '#78c6ff');
        }
        return;
      }

      if (gtype === 'simpson') {
        const parabolas = Array.isArray(geom.parabolas)
          ? (geom.parabolas as Array<Array<[number, number]>>)
          : [];
        const total = Math.max(1, parabolas.length);
        parabolas.forEach((curve, i) => {
          if (!Array.isArray(curve) || curve.length < 2) return;
          const localP = Math.max(0, Math.min(1, animP * total - i * 0.55));
          if (localP <= 0) return;
          const [sxStart] = this.mapMathToBoard(curve[0][0], 0, enemy);
          const [sxEnd] = this.mapMathToBoard(curve[curve.length - 1][0], 0, enemy);
          c.save();
          c.fillStyle = 'rgba(82, 232, 188, 0.38)';
          c.strokeStyle = '#52e8bc';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(sxStart, syBase);
          curve.forEach(([wx, wy]) => {
            const [px, py] = this.mapMathToBoard(wx, wy * localP, enemy);
            c.lineTo(px, py);
          });
          c.lineTo(sxEnd, syBase);
          c.closePath();
          c.fill();
          c.stroke();

          // Titik ikat pasangan 2-petak
          const midPt = curve[Math.floor(curve.length * 0.5)];
          const [mx, my] = this.mapMathToBoard(midPt[0], midPt[1] * localP, enemy);
          c.fillStyle = '#fff5d6';
          c.beginPath();
          c.arc(sxStart, syBase, 3, 0, Math.PI * 2);
          c.arc(mx, my, 3.2, 0, Math.PI * 2);
          c.arc(sxEnd, syBase, 3, 0, Math.PI * 2);
          c.fill();
          c.restore();
        });
        if (animP > 0.6) {
          const [mx] = this.mapMathToBoard((a + b) * 0.5, 0, enemy);
          this.drawBoardCallout(c, mx, y + 22, 'Parabola 2-Petak · O(h⁴)', '#52e8bc');
        }
        return;
      }
    }

    // 2. Modul 3: Bisection
    if (gtype === 'bisection') {
      const a = Number(geom.a ?? combat.bracket_a ?? enemy.x_domain[0]);
      const b = Number(geom.b ?? combat.bracket_b ?? enemy.x_domain[1]);
      const newA = Number(geom.new_a ?? a);
      const newB = Number(geom.new_b ?? b);
      const cVal = Number(geom.c ?? (a + b) * 0.5);
      const fcVal = typeof geom.f_c === 'number' ? geom.f_c : null;

      const [sxA] = this.mapMathToBoard(a, 0, enemy);
      const [sxB] = this.mapMathToBoard(b, 0, enemy);
      const [sxNA] = this.mapMathToBoard(newA, 0, enemy);
      const [sxNB] = this.mapMathToBoard(newB, 0, enemy);
      const [sxC, syAxis] = this.mapMathToBoard(cVal, 0, enemy);

      c.save();
      if (!res.guard_triggered) {
        const keepAlpha = Math.min(0.26, animP * 0.28);
        c.fillStyle = `rgba(82, 232, 188, ${keepAlpha.toFixed(2)})`;
        c.fillRect(Math.min(sxNA, sxNB), y + 10, Math.max(4, Math.abs(sxNB - sxNA)), h - 20);
      }

      // Garis potong c meluncur dari atas ke bawah
      const cutProg = Math.min(1, animP * 1.8);
      const cutEndY = y + 10 + (h - 20) * cutProg;
      c.strokeStyle = res.guard_triggered ? '#ff5964' : '#ffcf56';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(sxC, y + 10);
      c.lineTo(sxC, cutEndY);
      c.stroke();

      if (fcVal !== null && cutProg > 0.7) {
        const [, syFC] = this.mapMathToBoard(cVal, fcVal, enemy);
        c.fillStyle = '#ffcf56';
        c.strokeStyle = '#181026';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(sxC, syFC, 6, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();

      const fa = typeof res.metadata?.f_a === 'number' ? res.metadata.f_a : null;
      const fb = typeof res.metadata?.f_b === 'number' ? res.metadata.f_b : null;
      if (fa !== null) {
        this.drawBoardCallout(c, sxA, Math.max(y + 24, syAxis - 16), `a (${fa >= 0 ? '+' : '-'})`, '#ffcf56');
      }
      if (fb !== null) {
        this.drawBoardCallout(c, sxB, Math.max(y + 24, syAxis - 16), `b (${fb >= 0 ? '+' : '-'})`, '#ffcf56');
      }

      if (res.guard_triggered) {
        this.drawBoardCallout(c, sxC, y + 22, 'Syarat f(a)·f(b)<0 Gagal!', '#ff5964');
      } else if (animP > 0.45) {
        this.drawBoardCallout(c, (sxNA + sxNB) * 0.5, y + 22, '-50% Interval', '#52e8bc');
      }
      return;
    }

    // 3. Modul 3: Newton-Raphson
    if (gtype === 'newton') {
      const xn = Number(geom.x_n ?? combat.current_x);
      const fx = Number(geom.f_x ?? 0);
      if (geom.divergent || res.is_divergent) {
        const dfx = Number(geom.df_x ?? 0);
        const [pL_x, pL_y] = this.mapMathToBoard(xn - 1.4, fx - 1.4 * dfx, enemy);
        const [pR_x, pR_y] = this.mapMathToBoard(xn + 1.4, fx + 1.4 * dfx, enemy);
        const [px, py] = this.mapMathToBoard(xn, fx, enemy);
        c.save();
        c.strokeStyle = '#ff5964';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(pL_x, pL_y);
        c.lineTo(pR_x, pR_y);
        c.stroke();
        c.fillStyle = '#ff5964';
        c.beginPath();
        c.arc(px, py, 7, 0, Math.PI * 2);
        c.fill();
        c.restore();
        this.drawBoardCallout(c, px, py - 24, "DIVERGEN! |f'| < 0.05", '#ff5964');
        return;
      }

      const xNext = Number(geom.x_next ?? xn);
      const fNext = Number(geom.f_next ?? 0);
      const [sx0, sy0] = this.mapMathToBoard(xn, fx, enemy);
      const [sx1, syAxis] = this.mapMathToBoard(xNext, 0, enemy);
      const [, sy1] = this.mapMathToBoard(xNext, fNext, enemy);

      const tanP = Math.min(1, animP / 0.58);
      const dropP = Math.max(0, Math.min(1, (animP - 0.55) / 0.45));
      const tx = sx0 + (sx1 - sx0) * tanP;
      const ty = sy0 + (syAxis - sy0) * tanP;

      c.save();
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(sx0, sy0);
      c.lineTo(tx, ty);
      c.stroke();
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(sx0, sy0, 4.5, 0, Math.PI * 2);
      c.fill();

      if (dropP > 0) {
        c.fillStyle = '#52e8bc';
        c.beginPath();
        c.arc(sx1, syAxis, 5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#ffad42';
        c.lineWidth = 2;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.moveTo(sx1, syAxis);
        c.lineTo(sx1, syAxis + (sy1 - syAxis) * dropP);
        c.stroke();
        c.setLineDash([]);
      }
      c.restore();
      if (tanP > 0.35) {
        this.drawBoardCallout(c, (sx0 + sx1) * 0.5, (sy0 + syAxis) * 0.5 - 16, 'Garis Singgung', '#ffcf56');
      }
      if (dropP > 0.5) {
        this.drawBoardCallout(c, sx1, syAxis + 16, 'xₙ₊₁', '#52e8bc');
      }
      return;
    }

    // 4. Modul 2: Deret Taylor
    if (gtype === 'taylor') {
      // Jejak tipis hingga 2 kurva Taylor orde sebelumnya agar progres terlihat
      const prevTaylors = combat.history_results
        .filter((r) => r !== res && r.visual_geometry?.type === 'taylor')
        .slice(-2);
      prevTaylors.forEach((prev, idx) => {
        const prevCurve = Array.isArray(prev.visual_geometry?.taylor_curve)
          ? (prev.visual_geometry.taylor_curve as Array<[number, number]>)
          : [];
        if (prevCurve.length < 2) return;
        c.save();
        c.strokeStyle = idx === 0 ? 'rgba(199, 146, 255, 0.22)' : 'rgba(199, 146, 255, 0.36)';
        c.lineWidth = 1.6;
        c.setLineDash([5, 5]);
        c.beginPath();
        prevCurve.forEach(([wx, wy], pIdx) => {
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (pIdx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
        c.restore();
      });

      const curve = Array.isArray(geom.taylor_curve)
        ? (geom.taylor_curve as Array<[number, number]>)
        : [];
      const anchor = Number(geom.anchor ?? 0);
      const halfSpan = (enemy.x_domain[1] - enemy.x_domain[0]) * Math.max(0.15, animP);

      if (curve.length >= 2) {
        c.save();
        c.strokeStyle = '#c792ff';
        c.lineWidth = 2.6;
        c.beginPath();
        let started = false;
        curve.forEach(([wx, wy]) => {
          if (Math.abs(wx - anchor) > halfSpan) return;
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (!started) {
            c.moveTo(px, py);
            started = true;
          } else {
            c.lineTo(px, py);
          }
        });
        c.stroke();
        c.restore();
      }

      if (res.visual_points.length >= 3 && animP > 0.55) {
        const [, pApprox, pExact] = res.visual_points;
        if (pApprox[0] !== null && pApprox[1] !== null && pExact[0] !== null && pExact[1] !== null) {
          const [ax, ay] = this.mapMathToBoard(pApprox[0], pApprox[1], enemy);
          const [ex, ey] = this.mapMathToBoard(pExact[0], pExact[1], enemy);
          c.save();
          c.strokeStyle = '#ff5964';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(ax, ay);
          c.lineTo(ex, ey);
          c.stroke();
          c.restore();
          this.drawBoardCallout(c, ax + 14, (ay + ey) * 0.5, 'Sisa Rₙ', '#ff7588', 'left');
        }
      }
      const order = Number(geom.order ?? combat.taylor_order);
      this.drawBoardCallout(c, x + w - 10, y + 22, `Pₙ Orde-${order}`, '#c792ff', 'right');
      return;
    }

    // 5. Modul 2: Dekomposisi Fourier
    if (gtype === 'fourier') {
      const omega0 = Number(geom.omega0 ?? 1);
      const comps = Array.isArray(geom.components)
        ? (geom.components as Array<Record<string, unknown>>).slice(0, 4)
        : [];
      const hCols = ['#c792ff', '#52e8bc', '#ffad42', '#ff7588'];

      comps.forEach((comp, idx) => {
        const compP = Math.max(0, Math.min(1, animP * 2 - idx * 0.25));
        if (compP <= 0) return;
        const kVal = Number(comp.k ?? 1);
        const ak = Number(comp.a_k ?? 0);
        const bk = Number(comp.b_k ?? 0);
        if (Math.hypot(ak, bk) < 1e-4) return;
        c.save();
        c.strokeStyle = hCols[idx % hCols.length];
        c.globalAlpha = 0.72 * compP;
        c.lineWidth = 1.6;
        c.beginPath();
        const samples = 64;
        for (let i = 0; i <= samples; i++) {
          const wx = enemy.x_domain[0] + (enemy.x_domain[1] - enemy.x_domain[0]) * (i / samples);
          const wy = ak * Math.cos(kVal * omega0 * wx) + bk * Math.sin(kVal * omega0 * wx);
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.stroke();
        c.restore();
      });

      const rec = Array.isArray(geom.reconstructed_curve)
        ? (geom.reconstructed_curve as Array<[number, number]>)
        : [];
      const maxIdx = Math.max(2, Math.floor(rec.length * animP));
      if (rec.length >= 2) {
        c.save();
        c.strokeStyle = '#ffcf56';
        c.lineWidth = 2.4;
        c.beginPath();
        rec.slice(0, maxIdx).forEach(([wx, wy], idx) => {
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (idx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
        c.restore();
      }
      if (animP > 0.35) {
        this.drawBoardCallout(c, x + w * 0.5, y + 22, `${comps.length} Harmonik Fourier`, '#52b2ff');
      }
      return;
    }

    // 6. Modul 6: Turunan Numerik
    if (gtype === 'derivative') {
      const mode = String(geom.mode ?? 'forward');
      const slope = Number(geom.slope ?? 0);
      const pts = Array.isArray(geom.secant_points) ? (geom.secant_points as Array<[number, number]>) : [];
      if (pts.length === 2) {
        const [x1, y1] = pts[0];
        const [x2, y2] = pts[1];
        const [p1x, p1y] = this.mapMathToBoard(x1, y1, enemy);
        const [p2x, p2y] = this.mapMathToBoard(x2, y2, enemy);
        const [cx, cy] = this.mapMathToBoard(x2, y1, enemy);

        c.save();
        c.strokeStyle = '#c792ff';
        c.lineWidth = 2;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(p1x, p1y);
        c.lineTo(cx, cy);
        c.lineTo(p2x, p2y);
        c.stroke();
        c.setLineDash([]);

        c.strokeStyle = '#ffcf56';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(p1x, p1y);
        c.lineTo(p1x + (p2x - p1x) * animP, p1y + (p2y - p1y) * animP);
        c.stroke();

        // Panah arah langkah h di atas titik
        const arrowY = Math.max(y + 34, Math.min(p1y, p2y) - 18);
        c.strokeStyle = '#c792ff';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(p1x, arrowY);
        c.lineTo(p2x, arrowY);
        c.stroke();
        if (mode === 'forward') {
          this.drawArrowHead(c, p1x, arrowY, p2x, arrowY, 7, '#c792ff');
        } else if (mode === 'backward') {
          this.drawArrowHead(c, p2x, arrowY, p1x, arrowY, 7, '#c792ff');
        } else {
          this.drawArrowHead(c, p1x, arrowY, p2x, arrowY, 6, '#c792ff');
          this.drawArrowHead(c, p2x, arrowY, p1x, arrowY, 6, '#c792ff');
        }
        c.restore();

        const lbl =
          mode === 'forward'
            ? `Maju (x+h) → f'≈${slope.toFixed(2)}`
            : mode === 'backward'
              ? `Mundur (x-h) ← f'≈${slope.toFixed(2)}`
              : `Terpusat (x±h) · 2×!`;
        this.drawBoardCallout(c, (p1x + p2x) * 0.5, y + 22, lbl, '#c792ff');
      }
      return;
    }

    // 7. Modul 7: Persamaan Diferensial Biasa (Euler vs RK4)
    if (gtype === 'ode') {
      const prevOdes = combat.history_results.filter((r) => r !== res && r.visual_geometry?.type === 'ode');
      for (const prev of prevOdes) {
        const pGeom = prev.visual_geometry ?? {};
        const traj = Array.isArray(pGeom.trajectory) ? (pGeom.trajectory as Array<[number, number]>) : [];
        if (traj.length < 2) continue;
        const pCol = pGeom.method === 'euler' ? '#ffad42' : '#52e8bc';
        c.save();
        c.strokeStyle = pCol;
        c.globalAlpha = 0.65;
        c.lineWidth = 2.2;
        c.beginPath();
        traj.forEach(([wt, wy], idx) => {
          const [px, py] = this.mapMathToBoard(wt, wy, enemy);
          if (idx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
        c.restore();
      }

      const traj = Array.isArray(geom.trajectory) ? (geom.trajectory as Array<[number, number]>) : [];
      const methodTag = String(geom.method ?? 'rk4');
      const col = methodTag === 'euler' ? '#ffad42' : '#52e8bc';
      if (traj.length >= 2) {
        const segFloat = (traj.length - 1) * animP;
        const fullSegs = Math.floor(segFloat);
        const frac = segFloat - fullSegs;
        c.save();
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.beginPath();
        const [s0x, s0y] = this.mapMathToBoard(traj[0][0], traj[0][1], enemy);
        c.moveTo(s0x, s0y);
        for (let i = 1; i <= fullSegs && i < traj.length; i++) {
          const [px, py] = this.mapMathToBoard(traj[i][0], traj[i][1], enemy);
          c.lineTo(px, py);
        }
        if (fullSegs + 1 < traj.length && frac > 0) {
          const [ax, ay] = this.mapMathToBoard(traj[fullSegs][0], traj[fullSegs][1], enemy);
          const [bx, by] = this.mapMathToBoard(traj[fullSegs + 1][0], traj[fullSegs + 1][1], enemy);
          c.lineTo(ax + (bx - ax) * frac, ay + (by - ay) * frac);
        }
        c.stroke();
        traj.slice(0, fullSegs + 1).forEach(([wt, wy]) => {
          const [px, py] = this.mapMathToBoard(wt, wy, enemy);
          c.fillStyle = col;
          c.beginPath();
          c.arc(px, py, 3.8, 0, Math.PI * 2);
          c.fill();
        });
        c.restore();

        const lastPt = traj[traj.length - 1];
        const [lx, ly] = this.mapMathToBoard(lastPt[0], lastPt[1], enemy);
        if (methodTag === 'euler') {
          const exactPt = enemy.curve_segments.flat().find(([wx]) => Math.abs(wx - lastPt[0]) < 0.12);
          if (exactPt && animP > 0.7) {
            const [, ey] = this.mapMathToBoard(lastPt[0], exactPt[1], enemy);
            if (Math.abs(ey - ly) > 4) {
              c.save();
              c.strokeStyle = '#ff5964';
              c.lineWidth = 2;
              c.setLineDash([4, 3]);
              c.beginPath();
              c.moveTo(lx, ly);
              c.lineTo(lx, ey);
              c.stroke();
              c.restore();
            }
          }
          this.drawBoardCallout(c, lx, Math.max(y + 24, ly - 22), 'Euler (Galat Lokal)', '#ffad42');
        } else {
          this.drawBoardCallout(c, lx, Math.min(y + h - 20, ly + 22), 'RK4 (k1..k4)', '#52e8bc');
        }
      }
      return;
    }

    // 8. Modul 10: Gradient Descent
    if (gtype === 'gradient_descent') {
      const prevGds = combat.history_results.filter(
        (r) => r !== res && r.visual_geometry?.type === 'gradient_descent',
      );
      c.save();
      c.strokeStyle = 'rgba(199, 146, 255, 0.45)';
      c.lineWidth = 1.8;
      for (const prev of prevGds) {
        if (prev.visual_points.length >= 2) {
          const [p0, p1] = prev.visual_points;
          if (p0[0] !== null && p0[1] !== null && p1[0] !== null && p1[1] !== null) {
            const [ax, ay] = this.mapMathToBoard(p0[0], p0[1], enemy);
            const [bx, by] = this.mapMathToBoard(p1[0], p1[1], enemy);
            c.beginPath();
            c.moveTo(ax, ay);
            c.lineTo(bx, by);
            c.stroke();
          }
        }
      }

      const xn = Number(geom.x_n ?? combat.current_x);
      const fx = Number(geom.f_x ?? 0);
      const xNext = Number(geom.x_next ?? xn);
      const fNext = Number(geom.f_next ?? fx);
      const [sx0, sy0] = this.mapMathToBoard(xn, fx, enemy);
      const [sx1, sy1] = this.mapMathToBoard(xNext, fNext, enemy);
      const tx = sx0 + (sx1 - sx0) * animP;
      const ty = sy0 + (sy1 - sy0) * animP;
      const isBad = res.is_divergent || Boolean(res.metadata?.overshot);
      const col = isBad ? '#ff5964' : '#c792ff';
      c.strokeStyle = col;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(sx0, sy0);
      c.lineTo(tx, ty);
      c.stroke();
      if (animP > 0.25) {
        this.drawArrowHead(c, sx0, sy0, tx, ty, 7, col);
      }
      c.restore();

      if (res.metadata?.trapped_in_local_minimum) {
        this.drawBoardCallout(c, sx1, Math.max(y + 24, sy1 - 24), 'Mentok Min Lokal!', '#ffad42');
      } else if (isBad) {
        this.drawBoardCallout(c, sx1, Math.max(y + 24, sy1 - 24), 'Overshoot!', '#ff5964');
      } else if (animP > 0.45) {
        this.drawBoardCallout(c, (sx0 + sx1) * 0.5, Math.max(y + 24, Math.min(sy0, sy1) - 18), 'Turun Lereng', '#c792ff');
      }
      return;
    }

    // 9. Modul 10: Simulated Annealing
    if (gtype === 'simulated_annealing') {
      const xn = Number(geom.x_n ?? combat.current_x);
      const fx = Number(geom.f_x ?? 0);
      const cx = Number(geom.candidate_x ?? xn);
      const cfx = Number(geom.candidate_fx ?? fx);
      const [sx0, sy0] = this.mapMathToBoard(xn, fx, enemy);
      const [sx1, sy1] = this.mapMathToBoard(cx, cfx, enemy);
      const arcPeakY = Math.max(y + 18, Math.min(sy0, sy1) - 42);
      const midX = (sx0 + sx1) * 0.5;
      const uphill = Boolean(geom.is_uphill_jump);
      const accepted = Boolean(geom.accepted);
      const col = uphill ? '#ffad42' : accepted ? '#52e8bc' : '#a8bee5';

      c.save();
      c.strokeStyle = col;
      c.lineWidth = 2.6;
      c.beginPath();
      const steps = 20;
      const maxStep = Math.max(1, Math.round(steps * animP));
      for (let i = 0; i <= maxStep; i++) {
        const t = i / steps;
        const inv = 1 - t;
        const bx = inv * inv * sx0 + 2 * inv * t * midX + t * t * sx1;
        const by = inv * inv * sy0 + 2 * inv * t * arcPeakY + t * t * sy1;
        if (i === 0) c.moveTo(bx, by);
        else c.lineTo(bx, by);
      }
      c.stroke();
      c.restore();

      const lbl = uphill ? 'Lompat Naik Bukit!' : accepted ? 'Kandidat Diterima' : 'Ditolak (Tetap)';
      this.drawBoardCallout(c, midX, Math.max(y + 22, arcPeakY - 12), lbl, col);
    }
  }

  private drawHoverGhostLayer(
    c: CanvasRenderingContext2D,
    combat: CombatPayload,
    preview: CardPreviewData,
  ): void {
    const enemy = combat.enemy;
    const geom = preview.ghost_geometry ?? {};
    const gtype = typeof geom.type === 'string' ? geom.type : '';
    const { x, y, w, h } = this.boardRect;
    const rm = gameFeel.getSettings().reduceMotion;
    const pulse = rm ? 0.82 : 0.68 + 0.24 * Math.sin(this.elapsed * 5.2);
    const dashOffset = rm ? 0 : -this.elapsed * 28;

    const statusCol =
      preview.status === 'victory'
        ? '#ffcf56'
        : preview.status === 'safe'
          ? '#52e8bc'
          : preview.status === 'warning'
            ? '#ffad42'
            : preview.status === 'danger' || preview.status === 'guard'
              ? '#ff5964'
              : '#a8bee5';

    c.save();
    c.globalAlpha = pulse;
    c.setLineDash([7, 5]);
    c.lineDashOffset = dashOffset;

    if (gtype === 'bisection') {
      const na = Number(geom.new_a ?? geom.a ?? enemy.x_domain[0]);
      const nb = Number(geom.new_b ?? geom.b ?? enemy.x_domain[1]);
      const cVal = Number(geom.c ?? (na + nb) * 0.5);
      const [sxNA] = this.mapMathToBoard(na, 0, enemy);
      const [sxNB] = this.mapMathToBoard(nb, 0, enemy);
      const [sxC, syAxis] = this.mapMathToBoard(cVal, 0, enemy);
      const guard = Boolean(geom.guard_triggered);
      if (!guard) {
        c.fillStyle = 'rgba(82, 232, 188, 0.22)';
        c.fillRect(Math.min(sxNA, sxNB), y + 10, Math.max(4, Math.abs(sxNB - sxNA)), h - 20);
      }
      c.strokeStyle = statusCol;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(sxC, y + 10);
      c.lineTo(sxC, y + h - 10);
      c.stroke();
      c.beginPath();
      c.arc(sxC, syAxis, 7.5, 0, Math.PI * 2);
      c.stroke();
    } else if (gtype === 'newton') {
      const xn = Number(geom.x_n ?? combat.current_x);
      const fx = Number(geom.f_x ?? 0);
      const [sx0, sy0] = this.mapMathToBoard(xn, fx, enemy);
      if (geom.divergent) {
        const dfx = Number(geom.df_x ?? 0);
        const [pLx, pLy] = this.mapMathToBoard(xn - 1.6, fx - 1.6 * dfx, enemy);
        const [pRx, pRy] = this.mapMathToBoard(xn + 1.6, fx + 1.6 * dfx, enemy);
        c.strokeStyle = '#ff5964';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(pLx, pLy);
        c.lineTo(pRx, pRy);
        c.stroke();
      } else {
        const xNext = Number(geom.x_next ?? xn);
        const fNext = Number(geom.f_next ?? 0);
        const [sx1, syAxis] = this.mapMathToBoard(xNext, 0, enemy);
        const [, sy1] = this.mapMathToBoard(xNext, fNext, enemy);
        c.strokeStyle = statusCol;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(sx0, sy0);
        c.lineTo(sx1, syAxis);
        c.lineTo(sx1, sy1);
        c.stroke();
        c.beginPath();
        c.arc(sx1, sy1, 7, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (gtype === 'rectangle' || gtype === 'trapezoid' || gtype === 'simpson') {
      const [, syBase] = this.mapMathToBoard(0, 0, enemy);
      c.strokeStyle = statusCol;
      c.lineWidth = 2;
      if (gtype === 'rectangle' && Array.isArray(geom.bars)) {
        const sampleCurve = Array.isArray(geom.sample_curve)
          ? (geom.sample_curve as Array<[number, number]>)
          : [];
        for (const bar of geom.bars as Array<Record<string, unknown>>) {
          const bx0 = Number(bar.x0 ?? 0);
          const bx1 = Number(bar.x1 ?? 0);
          const bh = Number(bar.height ?? 0);
          const [sxL] = this.mapMathToBoard(bx0, 0, enemy);
          const [sxR] = this.mapMathToBoard(bx1, 0, enemy);
          const [, syTop] = this.mapMathToBoard(bx0, bh, enemy);
          const rw = Math.max(2, sxR - sxL);
          c.fillStyle = 'rgba(255, 173, 66, 0.25)';
          c.fillRect(sxL, syBase, rw, syTop - syBase);
          c.strokeRect(sxL, syBase, rw, syTop - syBase);

          if (sampleCurve.length >= 2) {
            const inBar = sampleCurve.filter(([wx]) => wx >= bx0 && wx <= bx1);
            if (inBar.length > 0) {
              const avgY = inBar.reduce((s, [, wy]) => s + wy, 0) / inBar.length;
              const [, syCurve] = this.mapMathToBoard((bx0 + bx1) * 0.5, avgY, enemy);
              const gapH = Math.abs(syTop - syCurve);
              if (gapH > 3) {
                c.fillStyle = 'rgba(255, 89, 100, 0.36)';
                c.fillRect(sxL + 1, Math.min(syTop, syCurve), Math.max(1, rw - 2), gapH);
              }
            }
          }
        }
      } else if (gtype === 'trapezoid' && Array.isArray(geom.trapezoids)) {
        for (const tr of geom.trapezoids as Array<Record<string, unknown>>) {
          const [sxL] = this.mapMathToBoard(Number(tr.x0 ?? 0), 0, enemy);
          const [sxR] = this.mapMathToBoard(Number(tr.x1 ?? 0), 0, enemy);
          const [, syL] = this.mapMathToBoard(Number(tr.x0 ?? 0), Number(tr.y0 ?? 0), enemy);
          const [, syR] = this.mapMathToBoard(Number(tr.x1 ?? 0), Number(tr.y1 ?? 0), enemy);
          c.fillStyle = 'rgba(82, 232, 188, 0.22)';
          c.beginPath();
          c.moveTo(sxL, syBase);
          c.lineTo(sxL, syL);
          c.lineTo(sxR, syR);
          c.lineTo(sxR, syBase);
          c.closePath();
          c.fill();
          c.stroke();
        }
      } else if (gtype === 'simpson' && Array.isArray(geom.parabolas)) {
        for (const curve of geom.parabolas as Array<Array<[number, number]>>) {
          if (!Array.isArray(curve) || curve.length < 2) continue;
          const [sx0] = this.mapMathToBoard(curve[0][0], 0, enemy);
          const [sx1] = this.mapMathToBoard(curve[curve.length - 1][0], 0, enemy);
          c.fillStyle = 'rgba(82, 232, 188, 0.24)';
          c.beginPath();
          c.moveTo(sx0, syBase);
          curve.forEach(([wx, wy]) => {
            const [px, py] = this.mapMathToBoard(wx, wy, enemy);
            c.lineTo(px, py);
          });
          c.lineTo(sx1, syBase);
          c.closePath();
          c.fill();
          c.stroke();
        }
      }
    } else if (gtype === 'taylor') {
      const curve = Array.isArray(geom.taylor_curve) ? (geom.taylor_curve as Array<[number, number]>) : [];
      if (curve.length >= 2) {
        c.strokeStyle = '#c792ff';
        c.lineWidth = 2.4;
        c.beginPath();
        curve.forEach(([wx, wy], idx) => {
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (idx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
      }
      if (typeof geom.next_x === 'number' && typeof geom.next_fx === 'number') {
        const [nx, ny] = this.mapMathToBoard(geom.next_x, geom.next_fx, enemy);
        c.strokeStyle = statusCol;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(nx, ny, 7.5, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (gtype === 'fourier') {
      const rec = Array.isArray(geom.reconstructed_curve)
        ? (geom.reconstructed_curve as Array<[number, number]>)
        : [];
      if (rec.length >= 2) {
        c.strokeStyle = '#52b2ff';
        c.lineWidth = 2.4;
        c.beginPath();
        rec.forEach(([wx, wy], idx) => {
          const [px, py] = this.mapMathToBoard(wx, wy, enemy);
          if (idx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
      }
    } else if (gtype === 'derivative') {
      const pts = Array.isArray(geom.secant_points) ? (geom.secant_points as Array<[number, number]>) : [];
      if (pts.length === 2) {
        const [p0x, p0y] = this.mapMathToBoard(pts[0][0], pts[0][1], enemy);
        const [p1x, p1y] = this.mapMathToBoard(pts[1][0], pts[1][1], enemy);
        c.strokeStyle = statusCol;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(p0x, p0y);
        c.lineTo(p1x, p1y);
        c.stroke();
      }
    } else if (gtype === 'ode') {
      const traj = Array.isArray(geom.trajectory) ? (geom.trajectory as Array<[number, number]>) : [];
      if (traj.length >= 2) {
        c.strokeStyle = statusCol;
        c.lineWidth = 2.8;
        c.beginPath();
        traj.forEach(([wt, wy], idx) => {
          const [px, py] = this.mapMathToBoard(wt, wy, enemy);
          if (idx === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        });
        c.stroke();
        const last = traj[traj.length - 1];
        const [lx, ly] = this.mapMathToBoard(last[0], last[1], enemy);
        c.beginPath();
        c.arc(lx, ly, 7, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (gtype === 'gradient_descent') {
      const [sx0, sy0] = this.mapMathToBoard(Number(geom.x_n ?? combat.current_x), Number(geom.f_x ?? 0), enemy);
      const [sx1, sy1] = this.mapMathToBoard(Number(geom.x_next ?? combat.current_x), Number(geom.f_next ?? 0), enemy);
      c.strokeStyle = statusCol;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(sx0, sy0);
      c.lineTo(sx1, sy1);
      c.stroke();
      this.drawArrowHead(c, sx0, sy0, sx1, sy1, 8, statusCol);
      c.beginPath();
      c.arc(sx1, sy1, 7, 0, Math.PI * 2);
      c.stroke();
    } else if (gtype === 'simulated_annealing_preview') {
      const rMin = Number(geom.range_min ?? enemy.x_domain[0]);
      const rMax = Number(geom.range_max ?? enemy.x_domain[1]);
      const xn = Number(geom.x_n ?? combat.current_x);
      const fx = Number(geom.f_x ?? 0);
      const [sxL] = this.mapMathToBoard(rMin, 0, enemy);
      const [sxR] = this.mapMathToBoard(rMax, 0, enemy);
      const [sx0, sy0] = this.mapMathToBoard(xn, fx, enemy);
      c.fillStyle = 'rgba(255, 207, 86, 0.16)';
      c.fillRect(Math.min(sxL, sxR), y + 10, Math.max(8, Math.abs(sxR - sxL)), h - 20);
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2;
      c.strokeRect(Math.min(sxL, sxR), y + 10, Math.max(8, Math.abs(sxR - sxL)), h - 20);

      // Busur lompatan kiri & kanan melintasi puncak bukit
      const [lx, ly] = this.mapMathToBoard(rMin, fx, enemy);
      const [rx, ry] = this.mapMathToBoard(rMax, fx, enemy);
      const archY = Math.max(y + 18, sy0 - 52);
      c.beginPath();
      c.moveTo(sx0, sy0);
      c.quadraticCurveTo((sx0 + lx) * 0.5, archY, lx, ly);
      c.moveTo(sx0, sy0);
      c.quadraticCurveTo((sx0 + rx) * 0.5, archY, rx, ry);
      c.stroke();

      const probPct = Math.round(Number(geom.escape_prob ?? 0) * 100);
      c.setLineDash([]);
      c.globalAlpha = 1;
      this.drawBoardCallout(c, sx0, Math.max(y + 24, archY - 12), `P(lompat) ≈ ${probPct}%`, '#ffcf56');
    } else if (gtype === 'modifier_delta' && typeof geom.label === 'string') {
      c.setLineDash([]);
      c.globalAlpha = 1;
      this.drawBoardCallout(c, x + w * 0.5, y + 26, geom.label, '#c792ff');
    }

    c.setLineDash([]);
    c.globalAlpha = 1;
    c.restore();

    // Pil status PRATINJAU di pojok kanan atas papan
    this.drawBoardCallout(c, x + w - 10, y + 20, `PRATINJAU · ${preview.impact_badge}`, statusCol, 'right');
  }

  private static niceStep(span: number, targetTicks = 6): number {
    const raw = Math.max(1e-6, span) / Math.max(2, targetTicks);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    const mult = n <= 1.2 ? 1 : n <= 2.4 ? 2 : n <= 5.5 ? 5 : 10;
    return mult * pow;
  }

  private static fmtTick(v: number): string {
    if (Math.abs(v) < 1e-9) return '0';
    return Math.abs(v) >= 10 || Number.isInteger(v) ? String(Number(v.toFixed(1))) : String(Number(v.toFixed(2)));
  }

  private drawMathPlot(c: CanvasRenderingContext2D, combat: CombatPayload): void {
    const enemy = combat.enemy;
    const { x, y, w, h } = this.boardRect;
    const [xMin, xMax] = enemy.x_domain;
    const [yMin, yMax] = enemy.y_domain;
    const padLeft = 44;
    const padRight = 22;
    const padTop = 26;
    const padBot = 34;
    const plotLeft = x + padLeft;
    const plotRight = x + w - padRight;
    const plotTop = y + padTop;
    const plotBot = y + h - padBot;

    // Grid Minor & Mayor Matematis Sejati berdasarkan domain [xMin, xMax] & [yMin, yMax]
    const stepX = NightmaryStage.niceStep(xMax - xMin, 6);
    const stepY = NightmaryStage.niceStep(yMax - yMin, 5);
    const minorX = stepX * 0.5;
    const minorY = stepY * 0.5;

    c.save();
    c.strokeStyle = 'rgba(168, 196, 255, 0.06)';
    c.lineWidth = 1;
    for (let vx = Math.ceil(xMin / minorX) * minorX; vx <= xMax + 1e-6; vx += minorX) {
      const [gx] = this.mapMathToBoard(vx, 0, enemy);
      c.beginPath();
      c.moveTo(gx, plotTop);
      c.lineTo(gx, plotBot);
      c.stroke();
    }
    for (let vy = Math.ceil(yMin / minorY) * minorY; vy <= yMax + 1e-6; vy += minorY) {
      const [, gy] = this.mapMathToBoard(0, vy, enemy);
      c.beginPath();
      c.moveTo(plotLeft, gy);
      c.lineTo(plotRight, gy);
      c.stroke();
    }

    c.strokeStyle = 'rgba(168, 196, 255, 0.16)';
    c.lineWidth = 1.1;
    for (let vx = Math.ceil(xMin / stepX) * stepX; vx <= xMax + 1e-6; vx += stepX) {
      const [gx] = this.mapMathToBoard(vx, 0, enemy);
      c.beginPath();
      c.moveTo(gx, plotTop);
      c.lineTo(gx, plotBot);
      c.stroke();
    }
    for (let vy = Math.ceil(yMin / stepY) * stepY; vy <= yMax + 1e-6; vy += stepY) {
      const [, gy] = this.mapMathToBoard(0, vy, enemy);
      c.beginPath();
      c.moveTo(plotLeft, gy);
      c.lineTo(plotRight, gy);
      c.stroke();
    }

    // Garis Bingkai Area Plot Halus + Sumbu Utama X & Y + Tick Angka Monospace
    c.strokeStyle = 'rgba(255, 240, 210, 0.16)';
    c.strokeRect(plotLeft, plotTop, plotRight - plotLeft, plotBot - plotTop);

    const [ax0, rawAy0] = this.mapMathToBoard(xMin, 0, enemy);
    const [ax1] = this.mapMathToBoard(xMax, 0, enemy);
    const [rawYx, yy0] = this.mapMathToBoard(0, yMin, enemy);
    const [, yy1] = this.mapMathToBoard(0, yMax, enemy);
    const ay0 = Math.max(plotTop, Math.min(plotBot, rawAy0));
    const yx = Math.max(plotLeft, Math.min(plotRight, rawYx));

    c.strokeStyle = 'rgba(255, 240, 210, 0.48)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(ax0, ay0);
    c.lineTo(ax1, ay0);
    c.moveTo(yx, yy0);
    c.lineTo(yx, yy1);
    c.stroke();

    // Ticks & Angka Sumbu X dan Y
    c.font = '700 10px "JetBrains Mono", monospace';
    c.fillStyle = 'rgba(220, 232, 255, 0.72)';
    const xLabelY = ay0 > plotBot - 16 ? plotBot + 13 : ay0 + 13;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let vx = Math.ceil(xMin / stepX) * stepX; vx <= xMax + 1e-6; vx += stepX) {
      const [gx] = this.mapMathToBoard(vx, 0, enemy);
      c.strokeStyle = 'rgba(255, 240, 210, 0.48)';
      c.beginPath();
      c.moveTo(gx, ay0 - 3.5);
      c.lineTo(gx, ay0 + 3.5);
      c.stroke();
      if (gx >= plotLeft + 10 && gx <= plotRight - 14) {
        c.fillText(NightmaryStage.fmtTick(vx), gx, xLabelY);
      }
    }

    c.textAlign = 'right';
    for (let vy = Math.ceil(yMin / stepY) * stepY; vy <= yMax + 1e-6; vy += stepY) {
      const [, gy] = this.mapMathToBoard(0, vy, enemy);
      c.strokeStyle = 'rgba(255, 240, 210, 0.48)';
      c.beginPath();
      c.moveTo(yx - 3.5, gy);
      c.lineTo(yx + 3.5, gy);
      c.stroke();
      if (gy >= plotTop + 8 && gy <= plotBot - 8) {
        c.fillText(NightmaryStage.fmtTick(vy), plotLeft - 6, gy);
      }
    }

    // Label Nama Sumbu (x/t dan f(x)/y(t))
    c.fillStyle = 'rgba(255, 207, 86, 0.85)';
    c.font = '700 10.5px "JetBrains Mono", monospace';
    c.textAlign = 'right';
    c.fillText(enemy.enemy_type === 'ODE Growth' ? 't' : 'x', plotRight - 4, ay0 - 11);
    c.textAlign = 'left';
    c.fillText(enemy.enemy_type === 'ODE Growth' ? 'y(t)' : 'f(x)', Math.min(plotRight - 42, yx + 8), plotTop + 10);
    c.restore();

    // Lapisan kontekstual statis (Toleransi ε, Zona Datar, Slope Field, Bracket, Perisai)
    this.drawStaticEnemyAnnotations(c, combat);

    // Hasil eksekusi metode terakhir dengan animasi cepat
    const animP = this.plotAnim.active ? NightmaryStage.easeOutCubic(this.plotAnim.t) : 1;
    if (combat.last_result) {
      this.drawMethodResultLayer(c, combat, combat.last_result, animP);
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
      this.drawBoardCallout(c, gx, Math.min(y + h - 18, gy + 18), '★ Min Global', '#ffcf56');
    }
    for (const [lx, ly] of enemy.local_minima ?? []) {
      const [px, py] = this.mapMathToBoard(lx, ly, enemy);
      c.fillStyle = '#ff5964';
      c.beginPath();
      c.arc(px, py, 5.5, 0, Math.PI * 2);
      c.fill();
      this.drawBoardCallout(c, px, Math.min(y + h - 18, py + 18), 'Min Lokal', '#ff7588');
    }

    if (enemy.target_x !== null && enemy.enemy_type !== 'ODE Growth' && enemy.enemy_type !== 'Optimization Boss') {
      const [tx, ty] = this.mapMathToBoard(enemy.target_x, 0, enemy);
      c.strokeStyle = '#52e8bc';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(tx, ty, 9 + Math.sin(this.elapsed * 4.2) * 1.6, 0, Math.PI * 2);
      c.stroke();
      this.drawBoardCallout(c, tx, Math.min(y + h - 16, ty + 18), 'Akar', '#52e8bc');
    }

    // Garis Crosshair Proyeksi Kursor ke Sumbu X & Y + Kursor Bintang Emas + Koordinat Live
    const [cx, cy] = this.mapMathToBoard(this.cursorVisualX, this.cursorVisualY, enemy);
    c.save();
    c.strokeStyle = 'rgba(255, 207, 86, 0.48)';
    c.lineWidth = 1.4;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx, ay0);
    c.moveTo(cx, cy);
    c.lineTo(yx, cy);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    const pulse = 8.5 + Math.sin(this.elapsed * 5.2) * 1.4;
    c.fillStyle = '#ffcf56';
    c.strokeStyle = '#181026';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, pulse, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    const coordAlign = cx > x + w - 160 ? 'right' : 'left';
    const coordOx = coordAlign === 'right' ? cx - 14 : cx + 14;
    const coordY = cy < y + 40 ? cy + 20 : cy - 18;
    const coordLabel = `(${this.cursorVisualX.toFixed(2)}, ${this.cursorVisualY.toFixed(2)})`;
    this.drawBoardCallout(c, coordOx, coordY, coordLabel, '#ffcf56', coordAlign);

    // Lapisan Live Hover Ghost Preview di paling atas papan
    if (this.hoveredCard?.preview && !combat.is_victory && !combat.is_defeat) {
      this.drawHoverGhostLayer(c, combat, this.hoveredCard.preview);
    }
  }

  /**
   * Lapisan Latar Depan Parallax Cepat (z = 175), berbeda sesuai ruangan!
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
      c.font = `700 ${Math.max(18, Math.abs(fTR.x - fTL.x) * 0.5).toFixed(0)}px "DynaPuff", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(ch, (fTL.x + fBR.x) * 0.5, (fTL.y + fBR.y) * 0.5 + 2);
      c.restore();
    };

    if (this.mode === 'COMBAT') {
      return;
    }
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
  }

  private drawForegroundVfx(c: CanvasRenderingContext2D): void {
    for (const p of this.bolts) {
      if (p.history.length < 2) continue;
      c.save();
      c.lineCap = 'round';
      for (let i = 1; i < p.history.length; i++) {
        const frac = i / p.history.length;
        c.strokeStyle = p.color;
        c.globalAlpha = frac * 0.96;
        c.lineWidth = 4 + frac * 11;
        c.beginPath();
        c.moveTo(p.history[i - 1][0], p.history[i - 1][1]);
        c.lineTo(p.history[i][0], p.history[i][1]);
        c.stroke();
      }
      const [px, py] = p.history[p.history.length - 2];
      const [hx, hy] = p.history[p.history.length - 1];
      const ang = Math.atan2(hy - py, hx - px);
      c.globalAlpha = 1;
      c.translate(hx, hy);
      c.rotate(ang);
      c.fillStyle = '#fff9d6';
      c.strokeStyle = '#181026';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(18, 0);
      c.lineTo(-10, -10);
      c.lineTo(-5, 0);
      c.lineTo(-10, 10);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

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

    if (gameFeel.getSettings().reduceMotion) {
      this.heroGazeX = 0;
      this.heroGazeY = 0;
    } else {
      const rigScale = this.heroPos.scale * DEDOT_RIG_NORMALIZED_SCALE;
      const headScreenX = this.heroPos.x + (554 - 534) * rigScale;
      const headScreenY = this.heroPos.y - (956 - 388) * rigScale;
      let targetGX = 0.18;
      let targetGY = 0.14;
      if (this.hasPointerPos) {
        const rx = Math.max(240, this.width * 0.34);
        const ry = Math.max(175, this.height * 0.30);
        targetGX = Math.tanh(((this.pointerScreenX - headScreenX) / rx) * 1.15);
        targetGY = Math.tanh(((this.pointerScreenY - headScreenY) / ry) * 1.15);
      }
      const gazeLerp = Math.min(1, realDt * 11.5);
      this.heroGazeX += (targetGX - this.heroGazeX) * gazeLerp;
      this.heroGazeY += (targetGY - this.heroGazeY) * gazeLerp;
    }

    if (this.plotAnim.active) {
      this.plotAnim.t = Math.min(1, this.plotAnim.t + dt / Math.max(0.1, this.plotAnim.dur));
      if (this.plotAnim.t >= 1) this.plotAnim.active = false;
    }
    if (this.combat) {
      const p = this.plotAnim.t >= 1 ? 1 : NightmaryStage.easeOutCubic(this.plotAnim.t);
      this.cursorVisualX = this.cursorFromX + (this.combat.cursor_x - this.cursorFromX) * p;
      this.cursorVisualY = this.cursorFromY + (this.combat.cursor_y - this.cursorFromY) * p;
    }

    if (this.heroAnim.kind !== 'idle') {
      this.heroAnim.t += dt / Math.max(0.05, this.heroAnim.dur);
      if (!this.heroAnim.fired && this.heroAnim.t >= 0.34) {
        this.heroAnim.fired = true;
        this.heroAnim.onAct?.();
      }
      if (this.heroAnim.kind === 'victory' && this.combat?.is_victory) {
        // Pertahankan pose Victory terus menerus selama pertarungan sudah dimenangkan
        this.heroAnim.t = Math.min(1, this.heroAnim.t);
      } else if (this.heroAnim.t >= 1 && this.heroAnim.kind !== 'death') {
        this.heroBlockIsSelfBuff = false;
        this.heroAnim = { kind: 'idle', t: 0, dur: 1, fired: true };
      }
    }
    this.reportHeroState();

    if (this.heroBuffBurst) {
      this.heroBuffBurst.t += dt / Math.max(0.1, this.heroBuffBurst.dur);
      if (this.heroBuffBurst.t >= 1) {
        this.heroBuffBurst = null;
      }
    }

    if (this.combat?.is_victory && this.victoryMeltTriggered) {
      this.heroVictoryLoopT += dt;
      if (gameFeel.getSettings().reduceMotion) {
        this.heroVictoryMoveT = 1;
        this.heroTurnLinear = 1;
        this.heroTurnPos = 1;
        this.heroTurnBurstFired = true;
      } else {
        const moveRaw = Math.max(0, Math.min(1, (this.heroVictoryLoopT - 0.08) / 0.64));
        this.heroVictoryMoveT = moveRaw;
        const turnRaw = Math.max(0, Math.min(1, (this.heroVictoryLoopT - 0.24) / 0.64));
        const easeTurn = turnRaw * turnRaw * (3 - 2 * turnRaw);
        this.heroTurnPos =
          this.heroVictoryStartTurnPos + (1 - this.heroVictoryStartTurnPos) * easeTurn;
        this.heroTurnLinear = this.heroTurnPos;
        if (this.heroTurnPos >= 0.5 && !this.heroTurnBurstFired) {
          this.heroTurnBurstFired = true;
          this.spawnBurst(this.width * 0.5, Math.max(220, this.boardRect.y - 165), 26, 220, 'star');
        }
      }
    } else if (this.mode === 'COMBAT' && this.combat) {
      const settled =
        this.heroAnim.kind === 'idle' &&
        this.enemyAnim.kind === 'idle' &&
        this.bolts.length === 0 &&
        !this.attackVfx.hasActiveProjectiles();
      if (settled) {
        if (this.heroTurnComboTimer > 0) {
          this.heroTurnComboTimer = Math.max(0, this.heroTurnComboTimer - realDt);
        }
        if (this.enemyTurnHoldTimer > 0) {
          this.enemyTurnHoldTimer = Math.max(0, this.enemyTurnHoldTimer - realDt);
        }
      }
      const targetTurn = this.getDesiredCombatTurnPos();
      if (gameFeel.getSettings().reduceMotion) {
        this.heroTurnLinear = targetTurn;
        this.heroTurnPos = targetTurn;
      } else {
        if (targetTurn < this.heroTurnLinear) {
          this.heroTurnLinear = Math.max(targetTurn, this.heroTurnLinear - realDt * 5.88);
        } else if (targetTurn > this.heroTurnLinear) {
          this.heroTurnLinear = Math.min(targetTurn, this.heroTurnLinear + realDt * 3.57);
        }
        this.heroTurnPos =
          this.heroTurnLinear * this.heroTurnLinear * (3 - 2 * this.heroTurnLinear);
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

    if (
      this.combat?.is_victory &&
      !this.enemyBurning &&
      this.bolts.length === 0 &&
      !this.attackVfx.hasActiveProjectiles() &&
      (this.heroAnim.fired || this.heroAnim.kind === 'idle')
    ) {
      this.triggerEnemyVictoryMelt(true);
    }

    if (this.enemyBurning && this.enemyBurnProgress < 1) {
      const burnRate = gameFeel.getSettings().reduceMotion ? 2.1 : 0.54;
      this.enemyBurnProgress = Math.min(1, this.enemyBurnProgress + dt * burnRate);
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

    this.attackVfx.update(dt);
    this.hurtVfx.update(dt, realDt);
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

    const reduceMotion = gameFeel.getSettings().reduceMotion;
    const px = reduceMotion ? 0 : this.parallaxX;
    const py = reduceMotion ? 0 : this.parallaxY;

    const activeMeta =
      this.mode === 'COMBAT' && this.combat
        ? this.arenaRenderer.getMeta(this.combat.enemy.enemy_id)
        : null;
    const spec = activeMeta ?? ROOM_THEMES[this.activeRoomId] ?? ROOM_THEMES[1];

    if (this.mode === 'COMBAT' && this.combat) {
      // 11 Istana 2.5D Unik per Villain dengan 6-Lapisan Parallax Sejati (Lapisan 1..5 + Lantai 0.00x terkunci!)
      this.arenaRenderer.renderBackToFloor(
        sc,
        this.combat.enemy.enemy_id,
        this.width,
        this.height,
        this.dpr,
        this.focal,
        this.horizonY,
        this.camX,
        this.camY,
        this.camZ,
        this.elapsed,
        px,
        py,
        reduceMotion,
      );
    } else {
      this.drawActiveRoom(sc);
    }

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

      const moveT = this.heroVictoryMoveT;
      const moveEase =
        moveT < 0.5 ? 4 * moveT * moveT * moveT : 1 - Math.pow(-2 * moveT + 2, 3) / 2;

      const vicX = this.width * 0.5;
      const vicY = Math.max(348, this.boardRect.y - 22);
      const vicScale = Math.max(
        1.12,
        Math.min(1.66, (vicY - 146) / (1040 * DEDOT_RIG_NORMALIZED_SCALE)),
      );

      const dedotX = this.heroPos.x + (vicX - this.heroPos.x) * moveEase;
      const dedotY = this.heroPos.y + (vicY - this.heroPos.y) * moveEase;
      const dedotScale = this.heroPos.scale + (vicScale - this.heroPos.scale) * moveEase;

      const buffBurstState: DedotBuffBurstState | null = this.heroBuffBurst
        ? {
            kind: this.heroBuffBurst.kind,
            prog: Math.min(1, this.heroBuffBurst.t),
            accent: this.heroBuffBurst.accent,
            secondary: this.heroBuffBurst.secondary,
            glyph: this.heroBuffBurst.glyph,
          }
        : null;

      const isVictorySequence = Boolean(this.combat.is_victory && this.victoryMeltTriggered);
      const isFrontShieldPose =
        !isVictorySequence &&
        !this.combat.is_defeat &&
        this.heroAnim.kind === 'block' &&
        this.heroBlockIsSelfBuff &&
        this.heroTurnPos >= 0.5;
      const isFrontGazeActive =
        !isVictorySequence &&
        !this.combat.is_defeat &&
        this.heroTurnPos >= 0.5 &&
        (this.heroAnim.kind === 'idle' || isFrontShieldPose);

      const heroSt: DedotTurnaroundState = {
        time: this.elapsed,
        anim: this.heroAnim.kind,
        animT: Math.min(1, this.heroAnim.t),
        hitFlash: this.heroHitFlash,
        parallaxX: px,
        parallaxY: py,
        shieldActive: this.combat.block > 0,
        blockValue: this.combat.block,
        overcharge: this.combat.next_attack_multiplier > 1,
        activeWaveShield: 0,
        odeRatio: 1,
        bracketSpanNorm: 0.5,
        errorNorm: 0,
        balanceTilt: 0,
        rimColor: spec.rimColor,
        turnPos: this.heroTurnPos,
        victoryTime: this.heroVictoryLoopT,
        reduceMotion: gameFeel.getSettings().reduceMotion,
        victorySpotlight: isVictorySequence
          ? Math.max(0, Math.min(1, (this.heroTurnPos - 0.35) / 0.65))
          : 0,
        buffBurst: buffBurstState,
        gazeX: this.heroGazeX,
        gazeY: this.heroGazeY,
        gazeActive: isFrontGazeActive,
        hoverMood: isFrontGazeActive ? this.getHoverMood() : 'neutral',
        castGlowColor: this.heroCastGlowColor,
        shieldBuffPose: this.heroBlockIsSelfBuff,
        attackColor: this.heroAttackColor,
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

      const auraAlpha = this.enemyBurning ? Math.max(0, 1 - this.enemyBurnProgress * 1.65) : 1;
      // Lapisan Aura Boss Belakang (di belakang siluet musuh agar Boss sangat menonjol!)
      drawBossAuraBack(
        sc,
        enemy.enemy_id,
        this.enemyPos.x,
        this.enemyPos.y,
        this.enemyPos.scale,
        this.elapsed,
        reduceMotion,
        auraAlpha,
      );
      drawNightmaryEnemy(ec, enemy, this.enemyPos.x, this.enemyPos.y, this.enemyPos.scale, enemySt);
      // Lapisan Aura Boss Depan (pita 3D, serpihan kristal, petir & partikel melingkari musuh!)
      drawBossAuraFront(
        ec,
        enemy.enemy_id,
        this.enemyPos.x,
        this.enemyPos.y,
        this.enemyPos.scale,
        this.elapsed,
        reduceMotion,
        auraAlpha,
      );

      const drawDedotInFront = this.heroVictoryMoveT > 0.12 || this.heroAnim.kind === 'death';
      if (!drawDedotInFront) {
        drawDedotUnified25D(sc, dedotX, dedotY, dedotScale, heroSt);
      }
      // Lapisan 6 (-0.26x parallax berlawanan): Bingkai langit-langit & sudut atas teater 3D!
      this.arenaRenderer.renderForeFrame(sc, px, py, reduceMotion);
      this.drawNightlightMathBoard(sc);
      this.drawBoardVfx(sc);
      if (drawDedotInFront) {
        drawDedotUnified25D(sc, dedotX, dedotY, dedotScale, heroSt);
      }
      const vfxCtx = this.enemyBurning ? sc : ec;
      this.drawForegroundVfx(vfxCtx);
      this.attackVfx.render(vfxCtx);
      this.hurtVfx.renderWorld(vfxCtx);
    } else {
      this.drawNightlightMathBoard(sc);
    }

    this.drawForegroundProps(sc);

    sc.restore();
    ec.restore();

    sc.save();
    sc.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.hurtVfx.renderScreenOverlay(sc, this.width, this.height);
    sc.restore();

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
