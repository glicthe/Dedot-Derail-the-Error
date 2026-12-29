/**
 * CombatAttackVfx.ts
 * Pure HTML5 Canvas 2D attack & impact VFX controller for Dedot: Derail the Error.
 *
 * Strictly zero canvas shadow blur and zero canvas filter usage for locked 60 FPS
 * performance across WebGL2 + Canvas 2D layers. Uses bold comic-ink (#181026)
 * casings, layered bevels, tapered polygon ribbons, and incandescent (#fffef2) cores.
 */

export interface AttackProjectileOptions {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  color: string;
  methodKey: string;
  doubled?: boolean;
  reduceMotion?: boolean;
  onArrive: () => void;
}

export interface EnemyImpactVfxOptions {
  x: number;
  y: number;
  color: string;
  heavy: boolean;
  doubled?: boolean;
  shieldBroken?: boolean;
  methodKey?: string;
  reduceMotion?: boolean;
}

interface AttackProjectile {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  color: string;
  accentColor: string;
  methodKey: string;
  doubled: boolean;
  reduceMotion: boolean;
  life: number;
  maxLife: number;
  history: Array<[number, number]>;
  wakeAccum: number;
  launchAngle: number;
  arrived: boolean;
  onArrive: () => void;
}

interface MuzzleBlast {
  x: number;
  y: number;
  angle: number;
  color: string;
  accentColor: string;
  doubled: boolean;
  reduceMotion: boolean;
  life: number;
  maxLife: number;
}

interface WakeSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  thickness: number;
  color: string;
  coreColor: string;
  drag: number;
  life: number;
  maxLife: number;
}

interface StarburstSpike {
  angle: number;
  outerScale: number;
  innerScale: number;
}

interface SpeedLine {
  angle: number;
  innerRatio: number;
  outerRatio: number;
  width: number;
}

interface ImpactStarburst {
  x: number;
  y: number;
  color: string;
  accentColor: string;
  radius: number;
  rot: number;
  heavy: boolean;
  doubled: boolean;
  shieldBroken: boolean;
  reduceMotion: boolean;
  life: number;
  maxLife: number;
  spikes: StarburstSpike[];
  speedLines: SpeedLine[];
}

interface ImpactSlash {
  x: number;
  y: number;
  color: string;
  edgeColor: string;
  angle: number;
  radius: number;
  thickness: number;
  sweep: number;
  flip: boolean;
  delay: number;
  reduceMotion: boolean;
  life: number;
  maxLife: number;
}

interface ImpactRing {
  x: number;
  y: number;
  color: string;
  kind: 'outer' | 'jagged' | 'fracture';
  startR: number;
  endR: number;
  startWidth: number;
  rot: number;
  vrot: number;
  reduceMotion: boolean;
  life: number;
  maxLife: number;
  jaggedOffsets: number[];
}

interface ImpactSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  length: number;
  color: string;
  shadeColor: string;
  kind: 'needle' | 'diamond' | 'rivet';
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
}

interface ImpactArc {
  x: number;
  y: number;
  angle: number;
  length: number;
  segments: number;
  color: string;
  reduceMotion: boolean;
  jitterTimer: number;
  offsets: number[];
  life: number;
  maxLife: number;
}

const INK = '#181026';
const CORE_WHITE = '#fffef2';
const GOLD_MID = '#ffcf56';
const FRACTURE_CYAN = '#52e6ff';
const FRACTURE_ICE = '#c2f7ff';

const MAX_PROJECTILES = 12;
const MAX_MUZZLE_BLASTS = 12;
const MAX_WAKE_SPARKS = 140;
const MAX_IMPACTS = 8;
const MAX_IMPACT_SLASHES = 16;
const MAX_IMPACT_RINGS = 16;
const MAX_IMPACT_SPARKS = 150;
const MAX_IMPACT_ARCS = 16;
const MAX_HISTORY_POINTS = 14;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function pushBounded<T>(arr: T[], item: T, cap: number): void {
  if (cap <= 0) return;
  while (arr.length >= cap) {
    arr.shift();
  }
  arr.push(item);
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  if (!clean.startsWith('#')) return null;
  const body = clean.slice(1);
  if (body.length === 3) {
    const r = Number.parseInt(body[0] + body[0], 16);
    const g = Number.parseInt(body[1] + body[1], 16);
    const b = Number.parseInt(body[2] + body[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (body.length === 6 || body.length === 8) {
    const r = Number.parseInt(body.slice(0, 2), 16);
    const g = Number.parseInt(body.slice(2, 4), 16);
    const b = Number.parseInt(body.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function mixHexColor(hexA: string, hexB: string, t: number): string {
  const rgbA = parseHexRgb(hexA);
  const rgbB = parseHexRgb(hexB);
  if (!rgbA || !rgbB) return hexA;
  const u = clamp01(t);
  const r = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * u);
  const g = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * u);
  const b = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * u);
  return `rgb(${r}, ${g}, ${b})`;
}

function resolveMethodAccent(color: string, methodKey?: string): string {
  switch (methodKey) {
    case 'fourier_decompose':
      return '#8cf4ff';
    case 'simulated_annealing':
      return '#ff9642';
    case 'rk4_step':
    case 'euler_step':
      return '#8cffd2';
    case 'newton_raphson':
    case 'secant':
      return '#ffe878';
    case 'bisection':
    case 'regula_falsi':
      return '#ffd369';
    default:
      return mixHexColor(color, GOLD_MID, 0.45);
  }
}

function computeLaunchAngle(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
): number {
  const dx = cx - x0;
  const dy = cy - y0;
  if (dx * dx + dy * dy > 1e-4) {
    return Math.atan2(dy, dx);
  }
  const fdx = x1 - x0;
  const fdy = y1 - y0;
  if (fdx * fdx + fdy * fdy > 1e-4) {
    return Math.atan2(fdy, fdx);
  }
  return 0;
}

function resolveHeadTangentAngle(
  history: ReadonlyArray<[number, number]>,
  fallbackAngle: number,
): number {
  const n = history.length;
  if (n < 2) return fallbackAngle;
  const [hx, hy] = history[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    const dx = hx - history[i][0];
    const dy = hy - history[i][1];
    if (dx * dx + dy * dy > 1e-4) {
      return Math.atan2(dy, dx);
    }
  }
  return fallbackAngle;
}

export class CombatAttackVfxController {
  private projectiles: AttackProjectile[] = [];
  private muzzleBlasts: MuzzleBlast[] = [];
  private wakeSparks: WakeSpark[] = [];
  private impacts: ImpactStarburst[] = [];
  private impactSlashes: ImpactSlash[] = [];
  private impactRings: ImpactRing[] = [];
  private impactSparks: ImpactSpark[] = [];
  private impactArcs: ImpactArc[] = [];
  private seedCounter = 1;

  private nextRand(): number {
    // Deterministic fast LCG so visual jitter stays smooth and reproducible
    this.seedCounter = (this.seedCounter * 1664525 + 1013904223) >>> 0;
    return this.seedCounter / 4294967296;
  }

  public spawnAttackProjectile(opts: AttackProjectileOptions): void {
    const reduceMotion = Boolean(opts.reduceMotion);
    const doubled = Boolean(opts.doubled);
    const maxLife = reduceMotion ? 0.22 : 0.30;
    const accentColor = resolveMethodAccent(opts.color, opts.methodKey);
    const launchAngle = computeLaunchAngle(
      opts.x0,
      opts.y0,
      opts.cx,
      opts.cy,
      opts.x1,
      opts.y1,
    );

    if (this.projectiles.length >= MAX_PROJECTILES) {
      const evicted = this.projectiles.shift();
      if (evicted && !evicted.arrived) {
        evicted.arrived = true;
        evicted.onArrive();
      }
    }

    this.projectiles.push({
      x0: opts.x0,
      y0: opts.y0,
      cx: opts.cx,
      cy: opts.cy,
      x1: opts.x1,
      y1: opts.y1,
      color: opts.color,
      accentColor,
      methodKey: opts.methodKey,
      doubled,
      reduceMotion,
      life: maxLife,
      maxLife,
      history: [[opts.x0, opts.y0]],
      wakeAccum: 0,
      launchAngle,
      arrived: false,
      onArrive: opts.onArrive,
    });

    // Heavy Muzzle Blast & Recoil Shock-Cone at launch point
    const blastLife = reduceMotion ? 0.18 : doubled ? 0.28 : 0.24;
    pushBounded(
      this.muzzleBlasts,
      {
        x: opts.x0,
        y: opts.y0,
        angle: launchAngle,
        color: opts.color,
        accentColor,
        doubled,
        reduceMotion,
        life: blastLife,
        maxLife: blastLife,
      },
      MAX_MUZZLE_BLASTS,
    );

    // 22-30 high-speed forward muzzle sparks shooting out along launch cone
    const muzzleSparkCount = reduceMotion ? 14 : doubled ? 30 : 22;
    const speedScale = reduceMotion ? 0.42 : doubled ? 1.24 : 1.06;
    for (let i = 0; i < muzzleSparkCount; i++) {
      const spread = (this.nextRand() - 0.5) * 0.96;
      const ang = launchAngle + spread;
      const speed = (400 + this.nextRand() * 480) * speedScale;
      const sparkLife = (reduceMotion ? 0.12 : 0.15) + this.nextRand() * 0.14;
      const forwardOffset = 4 + this.nextRand() * 16;
      pushBounded(
        this.wakeSparks,
        {
          x: opts.x0 + Math.cos(ang) * forwardOffset,
          y: opts.y0 + Math.sin(ang) * forwardOffset,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          length: (14 + this.nextRand() * 22) * (doubled ? 1.2 : 1.0),
          thickness: 2.2 + this.nextRand() * 2.0,
          color: i % 3 === 0 ? accentColor : opts.color,
          coreColor: i % 4 === 0 ? GOLD_MID : CORE_WHITE,
          drag: 3.6,
          life: sparkLife,
          maxLife: sparkLife,
        },
        MAX_WAKE_SPARKS,
      );
    }
  }

  public triggerEnemyImpact(opts: EnemyImpactVfxOptions): void {
    const reduceMotion = Boolean(opts.reduceMotion);
    const doubled = Boolean(opts.doubled);
    const shieldBroken = Boolean(opts.shieldBroken);
    const heavy = Boolean(opts.heavy);
    const accentColor = shieldBroken
      ? FRACTURE_CYAN
      : resolveMethodAccent(opts.color, opts.methodKey);

    const scaleMult = Math.min(
      1.54,
      (heavy ? 1.22 : 1.0) * (doubled ? 1.14 : 1.0) * (shieldBroken ? 1.12 : 1.0),
    );

    // a) Giant Jagged Impact Starburst (12-16 sharp asymmetric spikes, enlarged up to 165px)
    const spikeCount = heavy || doubled || shieldBroken ? 16 : 12;
    const baseRadius = Math.min(165, 108 * scaleMult);
    const spikes: StarburstSpike[] = [];
    for (let i = 0; i < spikeCount; i++) {
      const baseAngle = (i / spikeCount) * Math.PI * 2;
      const jitter = (this.nextRand() - 0.5) * (Math.PI / spikeCount) * 0.55;
      const ang = baseAngle + jitter;
      const isMajor = i % 2 === 0;
      // Rightward impact blowout bias (+x) makes hits feel pushed away from Dedot
      const forwardBias = Math.cos(ang) > 0.2 ? 1.14 : 0.94;
      spikes.push({
        angle: ang,
        outerScale:
          (isMajor ? 0.94 + this.nextRand() * 0.24 : 0.60 + this.nextRand() * 0.18) *
          forwardBias,
        innerScale: 0.26 + this.nextRand() * 0.11,
      });
    }

    const speedLines: SpeedLine[] = [];
    if (!reduceMotion) {
      const lineCount = heavy || doubled ? 18 : 13;
      for (let i = 0; i < lineCount; i++) {
        const ang = (i / lineCount) * Math.PI * 2 + (this.nextRand() - 0.5) * 0.16;
        speedLines.push({
          angle: ang,
          innerRatio: 0.52 + this.nextRand() * 0.22,
          outerRatio: 1.18 + this.nextRand() * 0.42,
          width: 1.8 + this.nextRand() * 2.2,
        });
      }
    }

    const burstLife = reduceMotion ? 0.22 : heavy ? 0.34 : 0.28;
    pushBounded(
      this.impacts,
      {
        x: opts.x,
        y: opts.y,
        color: opts.color,
        accentColor,
        radius: baseRadius,
        rot: (this.nextRand() - 0.5) * 0.4,
        heavy,
        doubled,
        shieldBroken,
        reduceMotion,
        life: burstLife,
        maxLife: burstLife,
        spikes,
        speedLines,
      },
      MAX_IMPACTS,
    );

    // b) 2-3 Razor Cross-Slash Cleave Blades
    const slashBaseR = 104 * Math.min(1.42, scaleMult);
    const slashLife = reduceMotion ? 0.24 : 0.34;
    const slashSpecs: Array<{
      angle: number;
      flip: boolean;
      radius: number;
      thickness: number;
      sweep: number;
      color: string;
      edgeColor: string;
      delay: number;
    }> = [
      {
        angle: -0.58,
        flip: false,
        radius: slashBaseR,
        thickness: heavy ? 28 : 22,
        sweep: 1.24,
        color: opts.color,
        edgeColor: CORE_WHITE,
        delay: 0,
      },
      {
        angle: 0.72,
        flip: true,
        radius: slashBaseR * 0.94,
        thickness: heavy ? 26 : 20,
        sweep: 1.18,
        color: doubled ? GOLD_MID : mixHexColor(opts.color, accentColor, 0.45),
        edgeColor: CORE_WHITE,
        delay: reduceMotion ? 0 : 0.025,
      },
    ];

    if (heavy || doubled || shieldBroken) {
      slashSpecs.push({
        angle: -0.12,
        flip: false,
        radius: slashBaseR * 1.16,
        thickness: 34,
        sweep: 1.38,
        color: shieldBroken ? FRACTURE_CYAN : GOLD_MID,
        edgeColor: shieldBroken ? FRACTURE_ICE : CORE_WHITE,
        delay: reduceMotion ? 0 : 0.045,
      });
    }

    for (const s of slashSpecs) {
      pushBounded(
        this.impactSlashes,
        {
          x: opts.x,
          y: opts.y,
          color: s.color,
          edgeColor: s.edgeColor,
          angle: s.angle,
          radius: s.radius,
          thickness: s.thickness,
          sweep: s.sweep,
          flip: s.flip,
          delay: s.delay,
          reduceMotion,
          life: slashLife,
          maxLife: slashLife,
        },
        MAX_IMPACT_SLASHES,
      );
    }

    // c) Twin Kinetic Shockwave Rings (+ icy cyan fracture ring if shieldBroken)
    const ringLife = reduceMotion ? 0.24 : 0.34;
    pushBounded(
      this.impactRings,
      {
        x: opts.x,
        y: opts.y,
        color: opts.color,
        kind: 'outer',
        startR: 18,
        endR: 108 * Math.min(1.4, scaleMult),
        startWidth: 8,
        rot: 0,
        vrot: 0,
        reduceMotion,
        life: ringLife,
        maxLife: ringLife,
        jaggedOffsets: [],
      },
      MAX_IMPACT_RINGS,
    );

    const jagSegs = 20;
    const jaggedOffsets: number[] = [];
    for (let i = 0; i < jagSegs; i++) {
      jaggedOffsets.push(i % 2 === 0 ? 1.0 + this.nextRand() * 0.22 : 0.72 + this.nextRand() * 0.14);
    }
    pushBounded(
      this.impactRings,
      {
        x: opts.x,
        y: opts.y,
        color: GOLD_MID,
        kind: 'jagged',
        startR: 12,
        endR: 78 * Math.min(1.36, scaleMult),
        startWidth: 6.5,
        rot: this.nextRand() * Math.PI,
        vrot: reduceMotion ? 0 : 1.8,
        reduceMotion,
        life: ringLife * 0.88,
        maxLife: ringLife * 0.88,
        jaggedOffsets,
      },
      MAX_IMPACT_RINGS,
    );

    if (shieldBroken) {
      const fracOffsets: number[] = [];
      for (let i = 0; i < 12; i++) {
        fracOffsets.push(i % 2 === 0 ? 1.15 : 0.84);
      }
      pushBounded(
        this.impactRings,
        {
          x: opts.x,
          y: opts.y,
          color: FRACTURE_CYAN,
          kind: 'fracture',
          startR: 20,
          endR: 122 * Math.min(1.36, scaleMult),
          startWidth: 7.5,
          rot: -0.25,
          vrot: reduceMotion ? 0 : -2.4,
          reduceMotion,
          life: ringLife * 1.12,
          maxLife: ringLife * 1.12,
          jaggedOffsets: fracOffsets,
        },
        MAX_IMPACT_RINGS,
      );
    }

    if (heavy || doubled) {
      pushBounded(
        this.impactRings,
        {
          x: opts.x,
          y: opts.y,
          color: accentColor,
          kind: 'outer',
          startR: 24,
          endR: 152 * Math.min(1.38, scaleMult),
          startWidth: 6.0,
          rot: 0,
          vrot: 0,
          reduceMotion,
          life: ringLife * 1.14,
          maxLife: ringLife * 1.14,
          jaggedOffsets: [],
        },
        MAX_IMPACT_RINGS,
      );
    }

    // c2) 5-7 Jagged Electric Lightning Arcs whipping outward on impact
    if (!reduceMotion) {
      const arcCount = heavy || doubled || shieldBroken ? 7 : 5;
      for (let i = 0; i < arcCount; i++) {
        const ang = (i / arcCount) * Math.PI * 2 + (this.nextRand() - 0.5) * 0.4;
        const len = (82 + this.nextRand() * 62) * Math.min(1.36, scaleMult);
        const segs = 5;
        const offsets: number[] = [];
        for (let s = 1; s < segs; s++) {
          offsets.push((this.nextRand() - 0.5) * len * 0.28);
        }
        const arcLife = 0.24 + this.nextRand() * 0.12;
        pushBounded(
          this.impactArcs,
          {
            x: opts.x,
            y: opts.y,
            angle: ang,
            length: len,
            segments: segs,
            color: i % 2 === 0 ? opts.color : GOLD_MID,
            reduceMotion,
            jitterTimer: 0.04,
            offsets,
            life: arcLife,
            maxLife: arcLife,
          },
          MAX_IMPACT_ARCS,
        );
      }
    }

    // d) 44-64 Heavy Directional Shrapnel & Razor Sparks blasting rightward (+x away from Dedot)
    const sparkCount = shieldBroken
      ? 64
      : heavy && doubled
        ? 60
        : heavy || doubled
          ? 54
          : 44;
    const motionScale = reduceMotion ? 0.42 : 1.0;

    for (let i = 0; i < sparkCount; i++) {
      const isForwardCone = i < Math.round(sparkCount * 0.78);
      const ang = isForwardCone
        ? (this.nextRand() - 0.5) * 2.05 // strong +x momentum cone away from Dedot
        : (this.nextRand() < 0.5 ? -1 : 1) * (1.1 + this.nextRand() * 1.25);

      const speed =
        (isForwardCone ? 280 + this.nextRand() * 520 : 180 + this.nextRand() * 280) *
        (heavy ? 1.16 : 1.0) *
        motionScale;

      const roll = i % 10;
      const kind: ImpactSpark['kind'] =
        roll === 0 || roll === 5 ? 'rivet' : roll % 3 === 1 ? 'diamond' : 'needle';

      const sparkLife =
        (kind === 'rivet' ? 0.46 : 0.28) +
        this.nextRand() * (kind === 'rivet' ? 0.22 : 0.18);

      const baseColor =
        shieldBroken && i % 3 === 0
          ? FRACTURE_CYAN
          : kind === 'rivet'
            ? i % 2 === 0
              ? GOLD_MID
              : '#c9d4e8'
            : i % 4 === 0
              ? GOLD_MID
              : i % 4 === 1
                ? CORE_WHITE
                : opts.color;

      pushBounded(
        this.impactSparks,
        {
          x: opts.x + Math.cos(ang) * (4 + this.nextRand() * 10),
          y: opts.y + Math.sin(ang) * (4 + this.nextRand() * 10),
          vx: Math.cos(ang) * speed + (isForwardCone ? 70 * motionScale : 0),
          vy: Math.sin(ang) * speed - (kind === 'rivet' ? 85 * motionScale : 0),
          rot: ang,
          vrot:
            kind === 'needle' || reduceMotion
              ? 0
              : (this.nextRand() - 0.5) * (kind === 'rivet' ? 14 : 18),
          size:
            kind === 'rivet'
              ? 4.2 + this.nextRand() * 2.8
              : kind === 'diamond'
                ? 5.0 + this.nextRand() * 4.5
                : 2.2 + this.nextRand() * 1.8,
          length: 16 + this.nextRand() * 26,
          color: baseColor,
          shadeColor: mixHexColor(baseColor, INK, 0.3),
          kind,
          gravity: (kind === 'rivet' ? 760 : kind === 'diamond' ? 420 : 210) * motionScale,
          drag: kind === 'rivet' ? 1.8 : 3.2,
          life: sparkLife,
          maxLife: sparkLife,
        },
        MAX_IMPACT_SPARKS,
      );
    }
  }

  public hasActiveProjectiles(): boolean {
    return this.projectiles.length > 0;
  }

  public reset(): void {
    this.projectiles = [];
    this.muzzleBlasts = [];
    this.wakeSparks = [];
    this.impacts = [];
    this.impactSlashes = [];
    this.impactRings = [];
    this.impactSparks = [];
    this.impactArcs = [];
  }

  public update(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;

    // 1. Update flying projectiles (snappy acceleration along Bezier curve + guaranteed arrival)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      const t = Math.min(1, 1 - Math.max(0, p.life) / Math.max(1e-5, p.maxLife));
      const u = Math.pow(t, 0.78);
      const inv = 1 - u;
      const px = inv * inv * p.x0 + 2 * inv * u * p.cx + u * u * p.x1;
      const py = inv * inv * p.y0 + 2 * inv * u * p.cy + u * u * p.y1;
      p.history.push([px, py]);
      if (p.history.length > MAX_HISTORY_POINTS) {
        p.history.shift();
      }

      // Optional wake sparks peeling off along quadratic tangent
      if (p.life > 0) {
        const wakeStep = p.reduceMotion ? 0.05 : 0.012;
        p.wakeAccum += dt;
        while (p.wakeAccum >= wakeStep) {
          p.wakeAccum -= wakeStep;
          const dtx = 2 * inv * (p.cx - p.x0) + 2 * u * (p.x1 - p.cx);
          const dty = 2 * inv * (p.cy - p.y0) + 2 * u * (p.y1 - p.cy);
          const tangLen = Math.hypot(dtx, dty);
          const tx = tangLen > 1e-5 ? dtx / tangLen : Math.cos(p.launchAngle);
          const ty = tangLen > 1e-5 ? dty / tangLen : Math.sin(p.launchAngle);
          const nx = -ty;
          const ny = tx;
          const side = this.nextRand() < 0.5 ? -1 : 1;
          const peelSpeed = p.reduceMotion ? 45 : 130 + this.nextRand() * 140;
          const backSpeed = p.reduceMotion ? 55 : 180 + this.nextRand() * 160;
          const sparkLife = p.reduceMotion ? 0.14 : 0.16 + this.nextRand() * 0.1;

          pushBounded(
            this.wakeSparks,
            {
              x: px - tx * 10 + nx * side * (4 + this.nextRand() * 6),
              y: py - ty * 10 + ny * side * (4 + this.nextRand() * 6),
              vx: -tx * backSpeed + nx * side * peelSpeed,
              vy: -ty * backSpeed + ny * side * peelSpeed,
              length: p.reduceMotion ? 8 : 11 + this.nextRand() * 11,
              thickness: 1.8 + this.nextRand() * 1.4,
              color: this.nextRand() < 0.35 ? p.accentColor : p.color,
              coreColor: CORE_WHITE,
              drag: 4.2,
              life: sparkLife,
              maxLife: sparkLife,
            },
            MAX_WAKE_SPARKS,
          );
        }
      }

      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        if (!p.arrived) {
          p.arrived = true;
          p.onArrive();
        }
      }
    }

    // 2. Update muzzle blasts
    for (let i = this.muzzleBlasts.length - 1; i >= 0; i--) {
      this.muzzleBlasts[i].life -= dt;
      if (this.muzzleBlasts[i].life <= 0) {
        this.muzzleBlasts.splice(i, 1);
      }
    }

    // 3. Update wake / muzzle sparks
    for (let i = this.wakeSparks.length - 1; i >= 0; i--) {
      const sp = this.wakeSparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.wakeSparks.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-sp.drag * dt);
      sp.vx *= damp;
      sp.vy *= damp;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
    }

    // 4. Update impact starbursts
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      this.impacts[i].life -= dt;
      if (this.impacts[i].life <= 0) {
        this.impacts.splice(i, 1);
      }
    }

    // 5. Update impact cross-slashes (with optional micro-stagger delay)
    for (let i = this.impactSlashes.length - 1; i >= 0; i--) {
      const sl = this.impactSlashes[i];
      if (sl.delay > 0) {
        sl.delay = Math.max(0, sl.delay - dt);
        continue;
      }
      sl.life -= dt;
      if (sl.life <= 0) {
        this.impactSlashes.splice(i, 1);
      }
    }

    // 6. Update impact rings
    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const r = this.impactRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.impactRings.splice(i, 1);
        continue;
      }
      r.rot += r.vrot * dt;
    }

    // 7. Update impact shrapnel & sparks
    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const pt = this.impactSparks[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.impactSparks.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-pt.drag * dt);
      pt.vx *= damp;
      pt.vy = pt.vy * damp + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'needle') {
        if (pt.vx * pt.vx + pt.vy * pt.vy > 1e-3) {
          pt.rot = Math.atan2(pt.vy, pt.vx);
        }
      } else {
        pt.rot += pt.vrot * dt;
      }
    }

    // 8. Update impact electric lightning arcs
    for (let i = this.impactArcs.length - 1; i >= 0; i--) {
      const arc = this.impactArcs[i];
      arc.life -= dt;
      if (arc.life <= 0) {
        this.impactArcs.splice(i, 1);
        continue;
      }
      arc.jitterTimer -= dt;
      if (arc.jitterTimer <= 0) {
        arc.jitterTimer += 0.04;
        for (let s = 0; s < arc.offsets.length; s++) {
          arc.offsets[s] = (this.nextRand() - 0.5) * arc.length * 0.28;
        }
      }
    }
  }

  public render(c: CanvasRenderingContext2D): void {
    this.renderWakeSparks(c);
    this.renderMuzzleBlasts(c);
    this.renderProjectiles(c);
    this.renderImpactRings(c);
    this.renderImpactStarbursts(c);
    this.renderImpactSlashes(c);
    this.renderImpactArcs(c);
    this.renderImpactSparks(c);
  }

  private renderWakeSparks(c: CanvasRenderingContext2D): void {
    for (const sp of this.wakeSparks) {
      const prog = 1 - Math.max(0, sp.life) / Math.max(1e-5, sp.maxLife);
      const alpha = clamp01((1 - prog) * 1.35);
      const speed = Math.hypot(sp.vx, sp.vy);
      const ang = speed > 1e-4 ? Math.atan2(sp.vy, sp.vx) : 0;
      const len = sp.length * (1 - prog * 0.45);
      const hw = Math.max(0.7, sp.thickness * (1 - prog * 0.55));

      c.save();
      c.globalAlpha = alpha;
      c.translate(sp.x, sp.y);
      c.rotate(ang);

      // Ink casing
      c.fillStyle = INK;
      c.beginPath();
      c.moveTo(len * 0.72 + 2.5, 0);
      c.lineTo(0, -(hw + 1.5));
      c.lineTo(-len * 0.55 - 2.5, 0);
      c.lineTo(0, hw + 1.5);
      c.closePath();
      c.fill();

      // Colored outer spark needle
      c.fillStyle = sp.color;
      c.beginPath();
      c.moveTo(len * 0.7, 0);
      c.lineTo(0, -hw);
      c.lineTo(-len * 0.52, 0);
      c.lineTo(0, hw);
      c.closePath();
      c.fill();

      // Incandescent inner core
      c.fillStyle = sp.coreColor;
      c.beginPath();
      c.moveTo(len * 0.45, 0);
      c.lineTo(0, -hw * 0.48);
      c.lineTo(-len * 0.3, 0);
      c.lineTo(0, hw * 0.48);
      c.closePath();
      c.fill();
      c.restore();
    }
  }

  private renderMuzzleBlasts(c: CanvasRenderingContext2D): void {
    for (const b of this.muzzleBlasts) {
      const prog = 1 - Math.max(0, b.life) / Math.max(1e-5, b.maxLife);
      const ease = 1 - (1 - prog) * (1 - prog);
      const alpha = clamp01(1 - Math.pow(prog, 1.35));
      const scale = (b.doubled ? 1.24 : 1.0) * (b.reduceMotion ? 0.82 : 1.0);

      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.angle);
      c.globalAlpha = alpha;

      // 1) Staggered forward elliptical air-compression rings + comic puff rings
      const ringSpecs = b.reduceMotion
        ? [{ dx: 12 + ease * 20, s: 1.0, lwScale: 1.0, col: b.color }]
        : [
            { dx: 10 + ease * 22, s: 1.08, lwScale: 1.05, col: b.color },
            { dx: 26 + ease * 42, s: 0.78, lwScale: 0.75, col: b.accentColor },
            { dx: 42 + ease * 64, s: 0.54, lwScale: 0.55, col: CORE_WHITE },
          ];
      c.lineCap = 'round';
      for (const rs of ringSpecs) {
        const rx = (8 + ease * 10) * scale * rs.s;
        const ry = (26 + ease * 32) * scale * rs.s;
        const lw = Math.max(1.2, (5.8 * (1 - prog) + 1.5) * scale * rs.lwScale);
        c.strokeStyle = INK;
        c.lineWidth = lw + 3.2;
        c.beginPath();
        c.ellipse(rs.dx * scale, 0, rx, ry, 0, 0, Math.PI * 2);
        c.stroke();

        c.strokeStyle = rs.col;
        c.lineWidth = lw;
        c.beginPath();
        c.ellipse(rs.dx * scale, 0, rx, ry, 0, 0, Math.PI * 2);
        c.stroke();
      }

      // Comic smoke/puff billows curling above & below barrel
      if (!b.reduceMotion) {
        const puffAlpha = alpha * 0.72;
        c.save();
        c.globalAlpha = puffAlpha;
        for (const s of [-1, 1]) {
          const px = (6 - ease * 14) * scale;
          const py = s * (16 + ease * 28) * scale;
          const pr = (7 + ease * 8) * scale;
          c.fillStyle = '#fff9df';
          c.strokeStyle = INK;
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(px, py, pr, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        c.restore();
      }

      // 2) Enlarged 2-stage Forward Blazing Star Blast Cone
      const coneLen = (82 + ease * 34) * scale;
      const wingY = (34 + ease * 14) * scale;
      const finLen = (40 + ease * 16) * scale;
      const backLen = 18 * scale;

      const traceConePath = (): void => {
        c.beginPath();
        c.moveTo(coneLen, 0);
        c.lineTo(14 * scale, -wingY * 0.42);
        c.lineTo(finLen, -wingY * 0.74);
        c.lineTo(4 * scale, -wingY);
        c.lineTo(-backLen, -wingY * 0.28);
        c.lineTo(-backLen * 1.15, 0);
        c.lineTo(-backLen, wingY * 0.28);
        c.lineTo(4 * scale, wingY);
        c.lineTo(finLen, wingY * 0.74);
        c.lineTo(14 * scale, wingY * 0.42);
        c.closePath();
      };

      c.lineJoin = 'round';
      traceConePath();
      c.fillStyle = b.color;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 3.8;
      c.stroke();

      // Inner blazing core cone
      c.beginPath();
      c.moveTo(coneLen * 0.74, 0);
      c.lineTo(10 * scale, -wingY * 0.28);
      c.lineTo(finLen * 0.62, -wingY * 0.44);
      c.lineTo(2 * scale, -wingY * 0.56);
      c.lineTo(-backLen * 0.55, 0);
      c.lineTo(2 * scale, wingY * 0.56);
      c.lineTo(finLen * 0.62, wingY * 0.44);
      c.lineTo(10 * scale, wingY * 0.28);
      c.closePath();
      c.fillStyle = CORE_WHITE;
      c.fill();

      c.restore();
    }
  }

  private renderProjectiles(c: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      const pts = p.history;
      if (pts.length === 0) continue;

      if (pts.length === 1) {
        const [sx, sy] = pts[0];
        c.save();
        c.translate(sx, sy);
        c.rotate(p.launchAngle);
        c.fillStyle = CORE_WHITE;
        c.strokeStyle = INK;
        c.lineWidth = 2.8;
        c.lineJoin = 'miter';
        c.miterLimit = 6;
        c.beginPath();
        c.moveTo(22, 0);
        c.lineTo(-10, -11);
        c.lineTo(-5, 0);
        c.lineTo(-10, 11);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
        continue;
      }

      const n = pts.length;
      const normals: Array<[number, number]> = new Array(n);
      const halfWidths: number[] = new Array(n);
      const maxHalfWidth = p.doubled ? 15.5 : 11.5; // 23px normal (20-26px), 31px doubled (28-34px)

      let prevNx = -Math.sin(p.launchAngle);
      let prevNy = Math.cos(p.launchAngle);

      for (let i = 0; i < n; i++) {
        const pPrev = pts[i > 0 ? i - 1 : i];
        const pNext = pts[i < n - 1 ? i + 1 : i];
        const dx = pNext[0] - pPrev[0];
        const dy = pNext[1] - pPrev[1];
        const len = Math.hypot(dx, dy);
        if (len > 1e-5) {
          prevNx = -dy / len;
          prevNy = dx / len;
        }
        normals[i] = [prevNx, prevNy];
        const frac = n > 1 ? i / (n - 1) : 1;
        halfWidths[i] = 0.5 + (maxHalfWidth - 0.5) * Math.pow(frac, 1.28);
        // Funnel beam head point seamlessly into spearhead notch without blunt protruding corners
        if (i === n - 1 && n >= 2) {
          halfWidths[i] = Math.min(halfWidths[i], p.doubled ? 6.5 : 5.0);
        }
      }

      c.save();

      // 1) Thick Tapered Polygon Beam Ribbon — 3 crisp passes
      // Pass 1: Bold dark #181026 comic ink casing (+6px full width => +3px per side)
      this.traceRibbonPolygon(c, pts, normals, halfWidths, 3.0);
      c.fillStyle = INK;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.lineJoin = 'round';
      c.stroke();

      // Pass 2: Saturated plasma beam body
      this.traceRibbonPolygon(c, pts, normals, halfWidths, 0);
      const tailPt = pts[0];
      const headPt = pts[n - 1];
      const beamDist = Math.hypot(headPt[0] - tailPt[0], headPt[1] - tailPt[1]);
      if (beamDist > 1e-3) {
        const grad = c.createLinearGradient(tailPt[0], tailPt[1], headPt[0], headPt[1]);
        grad.addColorStop(0, mixHexColor(p.color, INK, 0.12));
        grad.addColorStop(0.55, p.color);
        grad.addColorStop(1, p.accentColor);
        c.fillStyle = grad;
      } else {
        c.fillStyle = p.color;
      }
      c.fill();

      // Pass 3: Bright incandescent #fffef2 hot needle core
      const coreHalfWidths = halfWidths.map((hw) => Math.max(0.35, hw * 0.44));
      this.traceRibbonPolygon(c, pts, normals, coreHalfWidths, 0);
      c.fillStyle = CORE_WHITE;
      c.fill();

      // Pass 4: 2 crackling spiral/zigzag energy arcs dancing tightly along the beam
      if (!p.reduceMotion && n >= 4) {
        const age = p.maxLife - p.life;
        for (let strand = 0; strand < 2; strand++) {
          const sign = strand === 0 ? 1 : -1;
          c.beginPath();
          for (let i = 0; i < n; i++) {
            const frac = i / Math.max(1, n - 1);
            const env = Math.sin(frac * Math.PI);
            const wave =
              Math.sin(frac * 14.0 - age * 46.0 + strand * 2.4) *
              (halfWidths[i] * 1.15 + 7.5 * env) *
              sign;
            const ax = pts[i][0] + normals[i][0] * wave;
            const ay = pts[i][1] + normals[i][1] * wave;
            if (i === 0) c.moveTo(ax, ay);
            else c.lineTo(ax, ay);
          }
          c.strokeStyle = strand === 0 ? p.accentColor : CORE_WHITE;
          c.lineWidth = strand === 0 ? (p.doubled ? 3.8 : 2.8) : 1.7;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.globalAlpha = 0.88;
          c.stroke();
        }
        c.globalAlpha = 1;
      }

      // 2) Air-Slicing Shock Chevrons + Twin Barrel Side Tracer Streaks
      const headAngle = resolveHeadTangentAngle(pts, p.launchAngle);
      const chevronCount = p.doubled || n >= 6 ? 3 : 2;
      const headX = headPt[0];
      const headY = headPt[1];
      const cosH = Math.cos(headAngle);
      const sinH = Math.sin(headAngle);
      const nHx = -sinH;
      const nHy = cosH;
      let beamArcLen = 0;
      for (let idx = 1; idx < n; idx++) {
        beamArcLen += Math.hypot(pts[idx][0] - pts[idx - 1][0], pts[idx][1] - pts[idx - 1][1]);
      }

      // Twin tracer streaks behind upper & lower barb fins (mirroring dual barrels)
      if (!p.reduceMotion && beamArcLen > 28) {
        const finOff = p.doubled ? 18 : 14;
        const streakLen = Math.min(72, beamArcLen * 0.72);
        c.lineCap = 'round';
        for (const s of [-1, 1]) {
          const sx0 = headX + nHx * s * finOff - cosH * 8;
          const sy0 = headY + nHy * s * finOff - sinH * 8;
          const sx1 = sx0 - cosH * streakLen;
          const sy1 = sy0 - sinH * streakLen;
          c.strokeStyle = p.accentColor;
          c.lineWidth = p.doubled ? 3.4 : 2.6;
          c.beginPath();
          c.moveTo(sx0, sy0);
          c.lineTo(sx1, sy1);
          c.stroke();
          c.strokeStyle = CORE_WHITE;
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(sx0, sy0);
          c.lineTo(sx0 - cosH * streakLen * 0.55, sy0 - sinH * streakLen * 0.55);
          c.stroke();
        }
      }

      for (let k = 0; k < chevronCount; k++) {
        const targetDist = (k + 1) * (p.doubled ? 25 : 21) + 4;
        if (targetDist > Math.max(26, beamArcLen)) continue;
        let cx = headX - cosH * targetDist;
        let cy = headY - sinH * targetDist;
        let cAng = headAngle;

        // Snap onto curve history when enough samples span targetDist
        let acc = 0;
        for (let idx = n - 1; idx > 0; idx--) {
          const segDx = pts[idx][0] - pts[idx - 1][0];
          const segDy = pts[idx][1] - pts[idx - 1][1];
          const segLen = Math.hypot(segDx, segDy);
          if (segLen > 1e-4 && acc + segLen >= targetDist) {
            const localT = clamp01((targetDist - acc) / segLen);
            cx = pts[idx][0] - segDx * localT;
            cy = pts[idx][1] - segDy * localT;
            cAng = Math.atan2(segDy, segDx);
            break;
          }
          acc += segLen;
        }

        const chevScale = (1 - k * 0.16) * (p.doubled ? 1.18 : 1.0);
        const wingSpan = 20 * chevScale;
        const wingSweep = 15 * chevScale;
        const bladeDepth = 7.5 * chevScale;

        c.save();
        c.translate(cx, cy);
        c.rotate(cAng);

        c.beginPath();
        c.moveTo(bladeDepth, 0);
        c.lineTo(-wingSweep, -wingSpan);
        c.lineTo(-wingSweep - bladeDepth * 0.8, -wingSpan);
        c.lineTo(0, 0);
        c.lineTo(-wingSweep - bladeDepth * 0.8, wingSpan);
        c.lineTo(-wingSweep, wingSpan);
        c.closePath();

        c.fillStyle = k === 0 ? CORE_WHITE : p.color;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.lineJoin = 'miter';
        c.miterLimit = 6;
        c.stroke();

        // Inner bright razor trim
        c.beginPath();
        c.moveTo(bladeDepth * 0.72, 0);
        c.lineTo(-wingSweep * 0.78, -wingSpan * 0.78);
        c.lineTo(-wingSweep * 0.88, -wingSpan * 0.78);
        c.lineTo(bladeDepth * 0.15, 0);
        c.lineTo(-wingSweep * 0.88, wingSpan * 0.78);
        c.lineTo(-wingSweep * 0.78, wingSpan * 0.78);
        c.closePath();
        c.fillStyle = CORE_WHITE;
        c.fill();

        c.restore();
      }

      // 3) Large, Razor-Sharp Faceted Spearhead Tip (~36-46px tip-to-barb, larger when doubled)
      this.drawFacetedSpearhead(
        c,
        headX + cosH * 8,
        headY + sinH * 8,
        headAngle,
        p.color,
        p.accentColor,
        p.doubled,
      );

      c.restore();
    }
  }

  private traceRibbonPolygon(
    c: CanvasRenderingContext2D,
    pts: ReadonlyArray<[number, number]>,
    normals: ReadonlyArray<[number, number]>,
    halfWidths: ReadonlyArray<number>,
    extraHalf: number,
  ): void {
    const n = pts.length;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const w = halfWidths[i] + extraHalf;
      const x = pts[i][0] + normals[i][0] * w;
      const y = pts[i][1] + normals[i][1] * w;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    for (let i = n - 1; i >= 0; i--) {
      const w = halfWidths[i] + extraHalf;
      const x = pts[i][0] - normals[i][0] * w;
      const y = pts[i][1] - normals[i][1] * w;
      c.lineTo(x, y);
    }
    c.closePath();
  }

  private drawFacetedSpearhead(
    c: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    angle: number,
    color: string,
    accentColor: string,
    doubled: boolean,
  ): void {
    const scale = doubled ? 1.2 : 1.0;
    // Tip at +28, rear barbs at -18 => 46px tip-to-barb (55.2px when doubled)
    const tipX = 28 * scale;
    const shoulderX = -2 * scale;
    const shoulderY = 15.5 * scale;
    const barbX = -18 * scale;
    const barbY = 18.5 * scale;
    const notchX = -12 * scale;

    c.save();
    c.translate(hx, hy);
    c.rotate(angle);
    c.lineJoin = 'miter';
    c.miterLimit = 6;

    // Optional twin stabilizer side-blades when doubled
    if (doubled) {
      c.fillStyle = accentColor;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(6 * scale, s * 11 * scale);
        c.lineTo(-22 * scale, s * 25 * scale);
        c.lineTo(-14 * scale, s * 12 * scale);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }

    // Upper metallic-bright bevel facet
    c.beginPath();
    c.moveTo(tipX, 0);
    c.lineTo(shoulderX, -shoulderY);
    c.lineTo(barbX, -barbY);
    c.lineTo(notchX, 0);
    c.closePath();
    c.fillStyle = mixHexColor(color, '#ffffff', 0.68);
    c.fill();

    // Lower saturated colored bevel facet
    c.beginPath();
    c.moveTo(tipX, 0);
    c.lineTo(notchX, 0);
    c.lineTo(barbX, barbY);
    c.lineTo(shoulderX, shoulderY);
    c.closePath();
    c.fillStyle = color;
    c.fill();

    // Inner bright dorsal spine bevel
    c.beginPath();
    c.moveTo(tipX - 3 * scale, 0);
    c.lineTo(-2 * scale, -5.8 * scale);
    c.lineTo(notchX + 1.5 * scale, 0);
    c.lineTo(-2 * scale, 4.2 * scale);
    c.closePath();
    c.fillStyle = CORE_WHITE;
    c.fill();

    // Outer crisp #181026 comic ink perimeter
    c.beginPath();
    c.moveTo(tipX, 0);
    c.lineTo(shoulderX, -shoulderY);
    c.lineTo(barbX, -barbY);
    c.lineTo(notchX, 0);
    c.lineTo(barbX, barbY);
    c.lineTo(shoulderX, shoulderY);
    c.closePath();
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.stroke();

    // Center bevel ridge crease
    c.beginPath();
    c.moveTo(notchX, 0);
    c.lineTo(tipX - 2 * scale, 0);
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();

    // Blazing #ffffff tip glint star flare at piercing point
    const glintX = tipX - 3 * scale;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(glintX + 11 * scale, 0);
    c.lineTo(glintX + 1.8 * scale, -2.2 * scale);
    c.lineTo(glintX, -10.5 * scale);
    c.lineTo(glintX - 1.8 * scale, -2.2 * scale);
    c.lineTo(glintX - 8 * scale, 0);
    c.lineTo(glintX - 1.8 * scale, 2.2 * scale);
    c.lineTo(glintX, 10.5 * scale);
    c.lineTo(glintX + 1.8 * scale, 2.2 * scale);
    c.closePath();
    c.fill();

    c.restore();
  }

  private renderImpactRings(c: CanvasRenderingContext2D): void {
    for (const r of this.impactRings) {
      const prog = 1 - Math.max(0, r.life) / Math.max(1e-5, r.maxLife);
      const ease = 1 - Math.pow(1 - prog, 2.4);
      const alpha = clamp01(1 - Math.pow(prog, 1.25));
      const rad = r.startR + (r.endR - r.startR) * ease;
      const lw = Math.max(1.4, r.startWidth * (1 - prog * 0.82));

      c.save();
      c.translate(r.x, r.y);
      c.rotate(r.rot);
      c.globalAlpha = alpha;

      if (r.kind === 'outer') {
        c.strokeStyle = INK;
        c.lineWidth = lw + 3.6;
        c.beginPath();
        c.arc(0, 0, rad, 0, Math.PI * 2);
        c.stroke();

        c.strokeStyle = r.color;
        c.lineWidth = lw;
        c.beginPath();
        c.arc(0, 0, rad, 0, Math.PI * 2);
        c.stroke();

        c.strokeStyle = CORE_WHITE;
        c.lineWidth = Math.max(1.0, lw * 0.42);
        c.beginPath();
        c.arc(0, 0, rad - lw * 0.16, -0.95, 0.95);
        c.stroke();
      } else {
        // Jagged inner shockwave or icy cyan hexagonal fracture ring
        const count = r.jaggedOffsets.length;
        if (count >= 3) {
          const tracePoly = (scale: number): void => {
            c.beginPath();
            for (let i = 0; i < count; i++) {
              const ang = (i / count) * Math.PI * 2;
              const rr = rad * r.jaggedOffsets[i] * scale;
              const px = Math.cos(ang) * rr;
              const py = Math.sin(ang) * rr;
              if (i === 0) c.moveTo(px, py);
              else c.lineTo(px, py);
            }
            c.closePath();
          };

          c.lineJoin = 'miter';
          c.miterLimit = 5;
          tracePoly(1.0);
          c.strokeStyle = INK;
          c.lineWidth = lw + 3.4;
          c.stroke();

          c.strokeStyle = r.color;
          c.lineWidth = lw;
          c.stroke();

          if (r.kind === 'fracture') {
            tracePoly(0.97);
            c.strokeStyle = FRACTURE_ICE;
            c.lineWidth = Math.max(1.2, lw * 0.42);
            c.stroke();
          }
        }
      }

      c.restore();
    }
  }

  private renderImpactStarbursts(c: CanvasRenderingContext2D): void {
    for (const imp of this.impacts) {
      const prog = 1 - Math.max(0, imp.life) / Math.max(1e-5, imp.maxLife);
      // Fast violent expansion snap followed by razor shrink/fade
      const expand = prog < 0.25 ? 0.65 + (prog / 0.25) * 0.42 : 1.07 - (prog - 0.25) * 0.22;
      const alpha = clamp01(1 - Math.pow(prog, 1.45));
      const r = imp.radius * expand;
      const n = imp.spikes.length;
      if (n < 3) continue;

      c.save();
      c.translate(imp.x, imp.y);
      c.rotate(imp.rot);
      c.lineJoin = 'miter';
      c.miterLimit = 6;

      // Frame-1 blazing radial flash halo lighting up enemy hit point
      if (prog < 0.35) {
        const flashR = r * 1.65;
        const flashA = (1 - prog / 0.35) * (imp.reduceMotion ? 0.42 : 0.78);
        const flashG = c.createRadialGradient(0, 0, flashR * 0.08, 0, 0, flashR);
        flashG.addColorStop(0, `rgba(255, 255, 255, ${flashA.toFixed(3)})`);
        flashG.addColorStop(0.45, imp.color);
        flashG.addColorStop(1, 'rgba(255, 255, 255, 0)');
        c.save();
        c.globalAlpha = flashA;
        c.fillStyle = flashG;
        c.beginPath();
        c.arc(0, 0, flashR, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      c.globalAlpha = alpha;

      // 1) Crisp radial impact speed-lines radiating around impact center
      if (!imp.reduceMotion && imp.speedLines.length > 0) {
        const lineSlide = 0.85 + prog * 0.45;
        for (const sl of imp.speedLines) {
          const r0 = r * sl.innerRatio * lineSlide;
          const r1 = r * sl.outerRatio * lineSlide;
          const cosA = Math.cos(sl.angle);
          const sinA = Math.sin(sl.angle);
          const nx = -sinA;
          const ny = cosA;
          const hw = sl.width * (1 - prog * 0.65);

          c.beginPath();
          c.moveTo(cosA * r1, sinA * r1);
          c.lineTo(cosA * r0 + nx * hw, sinA * r0 + ny * hw);
          c.lineTo(cosA * r0 - nx * hw, sinA * r0 - ny * hw);
          c.closePath();
          c.fillStyle = CORE_WHITE;
          c.fill();
          c.strokeStyle = INK;
          c.lineWidth = 1.6;
          c.stroke();
        }
      }

      const traceBurst = (scale: number, rotShift: number): void => {
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const sp = imp.spikes[i];
          const nextSp = imp.spikes[(i + 1) % n];
          const outerA = sp.angle + rotShift;
          const midA =
            sp.angle +
            rotShift +
            (((nextSp.angle - sp.angle + Math.PI * 2) % (Math.PI * 2)) || (Math.PI * 2) / n) *
              0.5;
          const outR = r * sp.outerScale * scale;
          const inR = r * sp.innerScale * scale;
          const ox = Math.cos(outerA) * outR;
          const oy = Math.sin(outerA) * outR;
          const ix = Math.cos(midA) * inR;
          const iy = Math.sin(midA) * inR;
          if (i === 0) c.moveTo(ox, oy);
          else c.lineTo(ox, oy);
          c.lineTo(ix, iy);
        }
        c.closePath();
      };

      // 2) Outer colored jagged rays + #181026 ink outline
      traceBurst(1.0, 0);
      c.fillStyle = imp.color;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 3.6;
      c.stroke();

      // 3) Mid #ffcf56 golden jagged rays
      traceBurst(0.72, Math.PI / n);
      c.fillStyle = imp.shieldBroken ? FRACTURE_CYAN : GOLD_MID;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.stroke();

      // 4) Blinding #ffffff inner core flash
      traceBurst(0.45, 0.08);
      c.fillStyle = '#ffffff';
      c.fill();

      if (prog < 0.42) {
        const flashScale = 1 - prog / 0.42;
        c.fillStyle = '#ffffff';
        c.strokeStyle = INK;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(0, 0, Math.max(4, r * 0.24 * flashScale), 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      c.restore();
    }
  }

  private renderImpactSlashes(c: CanvasRenderingContext2D): void {
    for (const sl of this.impactSlashes) {
      if (sl.delay > 0) continue;
      const prog = 1 - Math.max(0, sl.life) / Math.max(1e-5, sl.maxLife);
      const ease = 1 - Math.pow(1 - prog, 2.2);
      const alpha = clamp01(1 - Math.pow(prog, 1.35));
      const radius = sl.radius * (sl.reduceMotion ? 0.96 + ease * 0.08 : 0.78 + ease * 0.36);
      const thick = sl.thickness * (1 - prog * 0.48);
      const rotShift = sl.reduceMotion ? 0 : prog * 0.38;

      c.save();
      c.translate(sl.x, sl.y);
      c.scale(sl.flip ? -1 : 1, 1);
      c.rotate(sl.angle + rotShift);
      c.globalAlpha = alpha;

      // Build razor-sharp tapered crescent / sickle blade polygon
      const steps = 16;
      const outerPts: Array<[number, number]> = [];
      const innerPts: Array<[number, number]> = [];

      for (let i = 0; i <= steps; i++) {
        const u = i / steps; // 0..1 along arc
        const theta = -sl.sweep + u * sl.sweep * 2;
        const taper = Math.sin(u * Math.PI); // 0 at tips, 1 at center
        const rOut = radius + thick * 0.42 * taper;
        const rIn = radius - thick * 0.62 * taper;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        outerPts.push([cosT * rOut, sinT * rOut]);
        // Offset inner curve slightly backward so crescent pulls into sickle edge
        innerPts.push([cosT * rIn - thick * 0.16 * taper, sinT * rIn]);
      }

      const traceBlade = (): void => {
        c.beginPath();
        for (let i = 0; i < outerPts.length; i++) {
          if (i === 0) c.moveTo(outerPts[i][0], outerPts[i][1]);
          else c.lineTo(outerPts[i][0], outerPts[i][1]);
        }
        for (let i = innerPts.length - 1; i >= 0; i--) {
          c.lineTo(innerPts[i][0], innerPts[i][1]);
        }
        c.closePath();
      };

      // 1) Bold comic ink outline + saturated blade body
      traceBlade();
      c.fillStyle = sl.color;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 3.2;
      c.lineJoin = 'round';
      c.stroke();

      // 2) Sharp white-hot #fffef2 cutting edge along leading outer crest
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const theta = -sl.sweep + u * sl.sweep * 2;
        const taper = Math.sin(u * Math.PI);
        const rOut = radius + thick * 0.42 * taper;
        const rEdgeIn = radius + thick * 0.08 * taper;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        if (i === 0) c.moveTo(cosT * rOut, sinT * rOut);
        else c.lineTo(cosT * rOut, sinT * rOut);
        innerPts[i] = [cosT * rEdgeIn, sinT * rEdgeIn];
      }
      for (let i = steps; i >= 0; i--) {
        c.lineTo(innerPts[i][0], innerPts[i][1]);
      }
      c.closePath();
      c.fillStyle = sl.edgeColor;
      c.fill();

      // 3) Brief diagonal cleave flash-cut needle right through center on impact frame
      if (prog < 0.45) {
        const streakAlpha = 1 - prog / 0.45;
        const streakLen = radius * (1.28 + prog * 0.32);
        c.globalAlpha = alpha * streakAlpha;
        c.beginPath();
        c.moveTo(0, -streakLen);
        c.lineTo(5.6, 0);
        c.lineTo(0, streakLen);
        c.lineTo(-5.6, 0);
        c.closePath();
        c.fillStyle = '#ffffff';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.stroke();

        c.beginPath();
        c.moveTo(-streakLen * 0.72, 0);
        c.lineTo(0, 4.2);
        c.lineTo(streakLen * 0.72, 0);
        c.lineTo(0, -4.2);
        c.closePath();
        c.fillStyle = GOLD_MID;
        c.fill();
      }

      c.restore();
    }
  }

  private renderImpactArcs(c: CanvasRenderingContext2D): void {
    for (const arc of this.impactArcs) {
      const ratio = clamp01(arc.life / Math.max(1e-5, arc.maxLife));
      const p = 1 - ratio;
      const alpha = clamp01(ratio * 1.5);
      if (alpha <= 0.01) continue;

      const reach = arc.length * (0.84 + p * 0.28);
      const dx = Math.cos(arc.angle);
      const dy = Math.sin(arc.angle);
      const nx = -dy;
      const ny = dx;

      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';

      c.beginPath();
      c.moveTo(arc.x, arc.y);
      for (let s = 1; s < arc.segments; s++) {
        const u = s / arc.segments;
        const off = arc.offsets[s - 1] ?? 0;
        c.lineTo(arc.x + dx * reach * u + nx * off, arc.y + dy * reach * u + ny * off);
      }
      c.lineTo(arc.x + dx * reach, arc.y + dy * reach);

      c.globalAlpha = alpha * 0.92;
      c.strokeStyle = INK;
      c.lineWidth = 6.2 * (0.45 + 0.55 * ratio);
      c.stroke();

      c.strokeStyle = arc.color;
      c.lineWidth = 3.6 * (0.45 + 0.55 * ratio);
      c.stroke();

      c.strokeStyle = CORE_WHITE;
      c.lineWidth = 1.6 * (0.5 + 0.5 * ratio);
      c.stroke();
      c.restore();
    }
  }

  private renderImpactSparks(c: CanvasRenderingContext2D): void {
    for (const pt of this.impactSparks) {
      const prog = 1 - Math.max(0, pt.life) / Math.max(1e-5, pt.maxLife);
      const alpha = clamp01((1 - prog) * 1.4);

      c.save();
      c.globalAlpha = alpha;
      c.translate(pt.x, pt.y);
      c.rotate(pt.rot);

      if (pt.kind === 'needle') {
        const len = pt.length * (1 - prog * 0.35);
        const hw = Math.max(0.9, pt.size * (1 - prog * 0.5));

        c.beginPath();
        c.moveTo(len * 0.65, 0);
        c.lineTo(0, -hw);
        c.lineTo(-len * 0.55, 0);
        c.lineTo(0, hw);
        c.closePath();
        c.fillStyle = pt.color;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.stroke();

        // Hot core line
        c.beginPath();
        c.moveTo(len * 0.42, 0);
        c.lineTo(0, -hw * 0.42);
        c.lineTo(-len * 0.3, 0);
        c.lineTo(0, hw * 0.42);
        c.closePath();
        c.fillStyle = CORE_WHITE;
        c.fill();
      } else if (pt.kind === 'diamond') {
        const s = pt.size * (1 - prog * 0.25);
        // Faceted angular diamond shard
        c.beginPath();
        c.moveTo(s * 1.55, 0);
        c.lineTo(0, -s * 0.85);
        c.lineTo(-s * 1.25, 0);
        c.closePath();
        c.fillStyle = mixHexColor(pt.color, '#ffffff', 0.55);
        c.fill();

        c.beginPath();
        c.moveTo(s * 1.55, 0);
        c.lineTo(-s * 1.25, 0);
        c.lineTo(0, s * 0.85);
        c.closePath();
        c.fillStyle = pt.color;
        c.fill();

        c.beginPath();
        c.moveTo(s * 1.55, 0);
        c.lineTo(0, -s * 0.85);
        c.lineTo(-s * 1.25, 0);
        c.lineTo(0, s * 0.85);
        c.closePath();
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.stroke();
      } else {
        // Knocked-loose toy rivet / button with ink rim and thread holes
        const rad = pt.size;
        c.fillStyle = pt.color;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.beginPath();
        c.arc(0, 0, rad, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Inner recessed ring + two stitch holes
        c.strokeStyle = pt.shadeColor;
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(0, 0, rad * 0.64, 0, Math.PI * 2);
        c.stroke();

        c.fillStyle = INK;
        const holeOff = rad * 0.28;
        c.beginPath();
        c.arc(-holeOff, -holeOff * 0.4, Math.max(0.8, rad * 0.14), 0, Math.PI * 2);
        c.arc(holeOff, holeOff * 0.4, Math.max(0.8, rad * 0.14), 0, Math.PI * 2);
        c.fill();
      }

      c.restore();
    }
  }
}
