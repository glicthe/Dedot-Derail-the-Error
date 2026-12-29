export interface HeroHurtVfxOptions {
  damage: number;
  heavy: boolean;
  divergent?: boolean;
  bodyRadius?: number;
  reduceMotion?: boolean;
  reduceFlashing?: boolean;
}

interface ImpactBurst {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  baseRadius: number;
  rot: number;
  rotSpeed: number;
  outerRadii: number[];
  outerAngles: number[];
  midRadii: number[];
  coreRadii: number[];
  flashScale: number;
  reduceMotion: boolean;
}

interface HurtArc {
  x: number;
  y: number;
  angle: number;
  length: number;
  segments: number;
  life: number;
  maxLife: number;
  jitterTimer: number;
  jitterInterval: number;
  offsets: number[];
  branchIndex: number;
  branchAngleOffset: number;
  branchLengthRatio: number;
  branchOffsets: number[];
  flashScale: number;
  intensity: number;
}

interface HurtSpark {
  kind: 'needle' | 'shard';
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  size: number;
  rot: number;
  rotSpeed: number;
  lastAngle: number;
  life: number;
  maxLife: number;
  colorTone: 'crimson' | 'amber';
  flashScale: number;
}

interface HurtSlash {
  x: number;
  y: number;
  radius: number;
  angle: number;
  flip: 1 | -1;
  sweep: number;
  thickness: number;
  life: number;
  maxLife: number;
  flashScale: number;
  reduceMotion: boolean;
}

interface HurtRing {
  x: number;
  y: number;
  startRadius: number;
  maxRadius: number;
  rot: number;
  rotSpeed: number;
  thickness: number;
  life: number;
  maxLife: number;
  flashScale: number;
  reduceMotion: boolean;
}

interface RecoilStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  width: number;
  tilt: number;
  life: number;
  maxLife: number;
  flashScale: number;
}

interface ScreenPainSpike {
  corner: 0 | 1 | 2 | 3;
  edgeOffset: number;
  angleOffset: number;
  lengthRatio: number;
  widthRatio: number;
  hasCoreRidge: boolean;
}

const MAX_IMPACT_BURSTS = 4;
const MAX_HURT_ARCS = 24;
const MAX_HURT_SPARKS = 140;
const MAX_HURT_SLASHES = 14;
const MAX_HURT_RINGS = 10;
const MAX_RECOIL_STREAKS = 28;

const PALETTE = {
  ink: '#181026',
  coreBright: '#fff9d6',
  coreStar: '#fff9df',
  coreArc: '#fff9cc',
  coreSlash: '#fff8dc',
  amberLight: '#ff9e3b',
  amberMid: '#ff8c32',
  amberSpark: '#ff8c2e',
  crimsonBright: '#ff2a4b',
  crimsonStar: '#ff2647',
  crimsonArc: '#ff3858',
  crimsonTail: '#ff2e4c',
  crimsonSlash: '#ff2e4d',
} as const;

function capArray<T>(arr: T[], maxLen: number): void {
  if (arr.length > maxLen) {
    arr.splice(0, arr.length - maxLen);
  }
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function buildArcOffsets(segments: number, length: number): number[] {
  const offsets: number[] = [];
  const interior = Math.max(1, segments - 1);
  const maxAmp = Math.max(8, length * 0.2);
  for (let i = 0; i < interior; i++) {
    const t = (i + 1) / (interior + 1);
    const envelope = Math.sin(t * Math.PI);
    const sign = i % 2 === 0 ? 1 : -1;
    const jitter = randRange(0.45, 1.15) * (Math.random() < 0.2 ? -sign : sign);
    offsets.push(jitter * maxAmp * (0.45 + 0.55 * envelope));
  }
  return offsets;
}

function buildBranchOffsets(length: number): number[] {
  const amp = Math.max(4, length * 0.16);
  return [
    randRange(-amp, amp),
    randRange(-amp * 0.75, amp * 0.75),
  ];
}

function buildCornerPainSpikes(): ScreenPainSpike[] {
  const spikes: ScreenPainSpike[] = [];
  for (let c = 0; c < 4; c++) {
    const corner = c as 0 | 1 | 2 | 3;
    const count = 6;
    for (let i = 0; i < count; i++) {
      const frac = i / Math.max(1, count - 1);
      spikes.push({
        corner,
        edgeOffset: frac * 0.22 + randRange(-0.012, 0.012),
        angleOffset: (frac - 0.5) * 0.78 + randRange(-0.08, 0.08),
        lengthRatio: randRange(0.085, 0.195),
        widthRatio: randRange(0.085, 0.145),
        hasCoreRidge: i % 2 === 0,
      });
    }
  }
  return spikes;
}

export class CombatHurtVfxController {
  private impactBursts: ImpactBurst[] = [];
  private hurtArcs: HurtArc[] = [];
  private hurtSparks: HurtSpark[] = [];
  private hurtSlashes: HurtSlash[] = [];
  private hurtRings: HurtRing[] = [];
  private recoilStreaks: RecoilStreak[] = [];

  private screenVignette = 0;
  private screenVignetteMaxLife = 0.52;
  private screenVignettePeakAlpha = 0;
  private screenPainSpikesActive = false;
  private screenPainSpikes: ScreenPainSpike[] = [];
  private reduceFlashingActive = false;

  public triggerHeroHurt(x: number, y: number, opts: HeroHurtVfxOptions): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    const heavy = Boolean(opts.heavy);
    const divergent = Boolean(opts.divergent);
    const reduceMotion = Boolean(opts.reduceMotion);
    const reduceFlashing = Boolean(opts.reduceFlashing);
    const safeDamage = Number.isFinite(opts.damage) ? Math.max(0, opts.damage) : 0;

    const intensity = heavy || divergent ? 1.0 : Math.min(1, 0.72 + safeDamage / 40);
    const flashScale = reduceFlashing ? 0.58 : 1.0;
    const bodyR = Math.max(
      96,
      Math.min(208, Number.isFinite(opts.bodyRadius) ? (opts.bodyRadius as number) : 144),
    );

    this.spawnImpactBurst(x, y, intensity, divergent, reduceMotion, flashScale, bodyR);
    if (reduceMotion) {
      this.hurtArcs.length = 0;
    } else {
      this.spawnHurtArcs(x, y, intensity, divergent, flashScale, bodyR);
    }
    this.spawnHurtSparks(x, y, intensity, divergent, reduceMotion, flashScale, bodyR);
    this.spawnHurtSlashes(x, y, intensity, divergent, heavy || divergent, reduceMotion, flashScale, bodyR);
    this.spawnHurtRings(x, y, intensity, heavy || divergent, reduceMotion, flashScale, bodyR);
    this.spawnRecoilStreaks(x, y, intensity, reduceMotion, flashScale, bodyR);

    const vigLife = heavy || divergent ? randRange(0.52, 0.58) : randRange(0.46, 0.54);
    const rawPeak = (heavy ? 0.62 : 0.46 + intensity * 0.14) * (divergent ? 1.1 : 1.0);
    const maxCap = reduceFlashing ? (divergent ? 0.28 : 0.26) : (divergent ? 0.68 : 0.62);
    const cappedPeak = Math.min(maxCap, reduceFlashing ? rawPeak * 0.44 : rawPeak);

    const prevRatio =
      this.screenVignette > 0
        ? clamp01(this.screenVignette / Math.max(1e-5, this.screenVignetteMaxLife))
        : 0;
    const prevEffectiveAlpha = this.screenVignettePeakAlpha * prevRatio;

    this.screenVignette = Math.max(this.screenVignette, vigLife);
    this.screenVignetteMaxLife = Math.max(1e-5, this.screenVignette);
    this.screenVignettePeakAlpha = Math.min(maxCap, Math.max(prevEffectiveAlpha, cappedPeak));
    this.reduceFlashingActive = reduceFlashing;

    if (reduceMotion) {
      this.screenPainSpikesActive = false;
      this.screenPainSpikes = [];
    } else if (heavy || divergent) {
      this.screenPainSpikesActive = true;
      this.screenPainSpikes = buildCornerPainSpikes();
    }
  }

  public update(dt: number, realDt: number): void {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    const safeRealDt = Number.isFinite(realDt) && realDt > 0 ? Math.min(realDt, 0.25) : 0;

    if (safeDt > 0) {
      for (let i = this.impactBursts.length - 1; i >= 0; i--) {
        const b = this.impactBursts[i];
        b.life -= safeDt;
        b.rot += b.rotSpeed * safeDt;
        if (b.life <= 0) {
          this.impactBursts.splice(i, 1);
        }
      }

      for (let i = this.hurtArcs.length - 1; i >= 0; i--) {
        const arc = this.hurtArcs[i];
        arc.life -= safeDt;
        if (arc.life <= 0) {
          this.hurtArcs.splice(i, 1);
          continue;
        }
        arc.jitterTimer -= safeDt;
        const interval = Math.max(0.015, arc.jitterInterval);
        while (arc.jitterTimer <= 0) {
          arc.jitterTimer += interval;
          arc.offsets = buildArcOffsets(arc.segments, arc.length);
          arc.branchOffsets = buildBranchOffsets(arc.length * arc.branchLengthRatio);
        }
      }

      for (let i = this.hurtSparks.length - 1; i >= 0; i--) {
        const sp = this.hurtSparks[i];
        sp.life -= safeDt;
        if (sp.life <= 0) {
          this.hurtSparks.splice(i, 1);
          continue;
        }
        const dragDecay = Math.exp(-sp.drag * safeDt);
        sp.vx *= dragDecay;
        sp.vy = sp.vy * dragDecay + sp.gravity * safeDt;
        sp.x += sp.vx * safeDt;
        sp.y += sp.vy * safeDt;
        sp.rot += sp.rotSpeed * safeDt;
        const speed = Math.hypot(sp.vx, sp.vy);
        if (speed > 1e-4) {
          sp.lastAngle = Math.atan2(sp.vy, sp.vx);
        }
      }

      for (let i = this.hurtSlashes.length - 1; i >= 0; i--) {
        const sl = this.hurtSlashes[i];
        sl.life -= safeDt;
        if (sl.life <= 0) {
          this.hurtSlashes.splice(i, 1);
        }
      }

      for (let i = this.hurtRings.length - 1; i >= 0; i--) {
        const rg = this.hurtRings[i];
        rg.life -= safeDt;
        rg.rot += rg.rotSpeed * safeDt;
        if (rg.life <= 0) {
          this.hurtRings.splice(i, 1);
        }
      }

      for (let i = this.recoilStreaks.length - 1; i >= 0; i--) {
        const rs = this.recoilStreaks[i];
        rs.life -= safeDt;
        if (rs.life <= 0) {
          this.recoilStreaks.splice(i, 1);
          continue;
        }
        rs.x += rs.vx * safeDt;
        rs.y += rs.vy * safeDt;
      }
    }

    if (safeRealDt > 0 && this.screenVignette > 0) {
      this.screenVignette = Math.max(0, this.screenVignette - safeRealDt);
      if (this.screenVignette <= 0.005) {
        this.screenVignette = 0;
        this.screenPainSpikesActive = false;
        this.screenPainSpikes.length = 0;
      }
    }
  }

  public renderWorld(c: CanvasRenderingContext2D): void {
    this.renderRecoilStreaks(c);
    this.renderHurtRings(c);
    this.renderImpactBursts(c);
    this.renderHurtSlashes(c);
    this.renderHurtArcs(c);
    this.renderHurtSparks(c);
  }

  public renderScreenOverlay(c: CanvasRenderingContext2D, width: number, height: number): void {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0 ||
      this.screenVignette <= 0.005
    ) {
      return;
    }

    const ratio = clamp01(this.screenVignette / Math.max(1e-5, this.screenVignetteMaxLife));
    const fade = Math.pow(ratio, 0.72);
    const alpha = clamp01(this.screenVignettePeakAlpha * fade);
    if (alpha <= 0.002) return;

    c.save();

    // Elliptical radial crimson vignette centered on viewport so center board/HUD remains readable.
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = Math.max(1, cx);
    const ry = Math.max(1, cy);

    c.save();
    c.translate(cx, cy);
    c.scale(rx, ry);
    const grad = c.createRadialGradient(0, 0, 0.44, 0, 0, Math.SQRT2);
    grad.addColorStop(0, 'rgba(180, 10, 36, 0)');
    grad.addColorStop(0.58, `rgba(218, 22, 52, ${(alpha * 0.24).toFixed(4)})`);
    grad.addColorStop(0.84, `rgba(184, 10, 38, ${(alpha * 0.72).toFixed(4)})`);
    grad.addColorStop(1, `rgba(102, 4, 22, ${alpha.toFixed(4)})`);
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();

    if (this.screenPainSpikesActive && this.screenPainSpikes.length > 0) {
      this.renderCornerPainSpikes(c, width, height, alpha, fade);
    }

    c.restore();
  }

  public reset(): void {
    this.impactBursts.length = 0;
    this.hurtArcs.length = 0;
    this.hurtSparks.length = 0;
    this.hurtSlashes.length = 0;
    this.hurtRings.length = 0;
    this.recoilStreaks.length = 0;
    this.screenVignette = 0;
    this.screenVignetteMaxLife = 0.52;
    this.screenVignettePeakAlpha = 0;
    this.screenPainSpikesActive = false;
    this.screenPainSpikes.length = 0;
    this.reduceFlashingActive = false;
  }

  private spawnImpactBurst(
    x: number,
    y: number,
    intensity: number,
    divergent: boolean,
    reduceMotion: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const spikeCount = 12 + Math.floor(Math.random() * 5);
    const vertexCount = spikeCount * 2;
    const outerRadii: number[] = [];
    const outerAngles: number[] = [];
    const midRadii: number[] = [];
    const coreRadii: number[] = [];

    const baseStep = (Math.PI * 2) / vertexCount;
    for (let i = 0; i < vertexCount; i++) {
      const ang = i * baseStep + randRange(-baseStep * 0.16, baseStep * 0.16);
      outerAngles.push(ang);
      if (i % 2 === 0) {
        const leftBias = Math.cos(ang) < -0.25 ? 1.14 : 1.0;
        const tipRatio = randRange(0.76, 1.32) * leftBias;
        outerRadii.push(tipRatio);
        midRadii.push(tipRatio * randRange(0.62, 0.72));
        coreRadii.push(tipRatio * randRange(0.36, 0.44));
      } else {
        const valley = randRange(0.24, 0.39);
        outerRadii.push(valley);
        midRadii.push(valley * randRange(0.66, 0.8));
        coreRadii.push(valley * randRange(0.45, 0.6));
      }
    }

    const life = 0.32 + intensity * 0.08;
    this.impactBursts.push({
      x,
      y,
      life,
      maxLife: life,
      baseRadius: bodyR * (0.86 + intensity * 0.24) * (divergent ? 1.12 : 1.0),
      rot: randRange(0, Math.PI * 2),
      rotSpeed: reduceMotion ? 0 : randRange(-1.4, 1.4),
      outerRadii,
      outerAngles,
      midRadii,
      coreRadii,
      flashScale,
      reduceMotion,
    });
    capArray(this.impactBursts, MAX_IMPACT_BURSTS);
  }

  private spawnHurtArcs(
    x: number,
    y: number,
    intensity: number,
    divergent: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const count = Math.min(12, Math.max(8, Math.round(8 + intensity * 4) + (divergent ? 1 : 0)));
    const baseRot = randRange(0, Math.PI * 2);

    for (let i = 0; i < count; i++) {
      const sector = (i / Math.max(1, count)) * Math.PI * 2;
      const angle = baseRot + sector + randRange(-0.28, 0.28);
      const length = bodyR * randRange(0.76, 1.26) * (divergent ? 1.08 : 1.0);
      const segments = 5 + Math.floor(Math.random() * 3);
      const life = randRange(0.36, 0.48);
      const jitterInterval = randRange(0.041, 0.049);
      const branchLengthRatio = randRange(0.36, 0.56);

      this.hurtArcs.push({
        x: x + randRange(-bodyR * 0.28, bodyR * 0.28),
        y: y + randRange(-bodyR * 0.35, bodyR * 0.35),
        angle,
        length,
        segments,
        life,
        maxLife: life,
        jitterTimer: jitterInterval,
        jitterInterval,
        offsets: buildArcOffsets(segments, length),
        branchIndex: 1 + Math.floor(Math.random() * Math.max(1, segments - 2)),
        branchAngleOffset: (Math.random() < 0.5 ? -1 : 1) * randRange(0.45, 0.85),
        branchLengthRatio,
        branchOffsets: buildBranchOffsets(length * branchLengthRatio),
        flashScale,
        intensity,
      });
    }
    capArray(this.hurtArcs, MAX_HURT_ARCS);
  }

  private spawnHurtSparks(
    x: number,
    y: number,
    intensity: number,
    divergent: boolean,
    reduceMotion: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const rawCount = Math.round(42 + intensity * 18);
    const totalCount = reduceMotion ? Math.max(26, Math.round(rawCount * 0.6)) : rawCount;
    const speedScale = (reduceMotion ? 0.38 : 1.0) * (divergent ? 1.14 : 1.0);

    for (let i = 0; i < totalCount; i++) {
      const ox = randRange(-bodyR * 0.40, bodyR * 0.40);
      const oy = randRange(-bodyR * 0.54, bodyR * 0.54);
      const isShard = i % 3 === 0;
      if (isShard) {
        const angle = Math.PI + randRange(-0.82, 0.82);
        const speed = randRange(310, 680) * (0.84 + intensity * 0.3) * speedScale;
        const life = randRange(0.32, 0.54);
        this.hurtSparks.push({
          kind: 'shard',
          x: x + ox,
          y: y + oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randRange(40, 150) * speedScale,
          drag: reduceMotion ? 3.5 : randRange(1.8, 2.7),
          gravity: reduceMotion ? 220 : randRange(760, 1020),
          size: randRange(5.5, 11.0) * (0.88 + intensity * 0.22),
          rot: randRange(0, Math.PI * 2),
          rotSpeed: reduceMotion ? 0 : randRange(-11, 11),
          lastAngle: angle,
          life,
          maxLife: life,
          colorTone: i % 2 === 0 ? 'crimson' : 'amber',
          flashScale,
        });
      } else {
        const leftward = Math.random() < 0.62;
        const angle = leftward
          ? Math.PI + randRange(-1.05, 1.05)
          : randRange(-Math.PI, Math.PI);
        const speed = randRange(460, 960) * (0.86 + intensity * 0.28) * speedScale;
        const life = randRange(0.26, 0.46);
        this.hurtSparks.push({
          kind: 'needle',
          x: x + ox,
          y: y + oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: reduceMotion ? 4.4 : randRange(2.9, 4.2),
          gravity: reduceMotion ? 160 : randRange(460, 720),
          size: randRange(3.0, 5.2) * (0.9 + intensity * 0.2),
          rot: 0,
          rotSpeed: 0,
          lastAngle: angle,
          life,
          maxLife: life,
          colorTone: 'amber',
          flashScale,
        });
      }
    }
    capArray(this.hurtSparks, MAX_HURT_SPARKS);
  }

  private spawnHurtSlashes(
    x: number,
    y: number,
    intensity: number,
    divergent: boolean,
    heavyOrDivergent: boolean,
    reduceMotion: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const baseRadius = bodyR * (0.82 + intensity * 0.20) * (divergent ? 1.10 : 1.0);
    const configs: Array<{ angle: number; flip: 1 | -1; ox: number; oy: number; sweepScale: number }> = [
      { angle: -0.58 + randRange(-0.14, 0.14), flip: 1, ox: randRange(-12, 8), oy: randRange(-14, 8), sweepScale: 1.0 },
      { angle: 0.72 + randRange(-0.14, 0.14), flip: -1, ox: randRange(-8, 12), oy: randRange(-8, 14), sweepScale: 1.0 },
    ];
    if (heavyOrDivergent) {
      configs.push({
        angle: randRange(-0.16, 0.16),
        flip: 1,
        ox: randRange(-10, 10),
        oy: randRange(-16, 16),
        sweepScale: 1.12,
      });
    }

    for (const cfg of configs) {
      const life = randRange(0.30, 0.38);
      this.hurtSlashes.push({
        x: x + cfg.ox,
        y: y + cfg.oy,
        radius: baseRadius * randRange(0.94, 1.08),
        angle: cfg.angle,
        flip: cfg.flip,
        sweep: randRange(1.08, 1.24) * cfg.sweepScale,
        thickness: 22 + intensity * 12,
        life,
        maxLife: life,
        flashScale,
        reduceMotion,
      });
    }
    capArray(this.hurtSlashes, MAX_HURT_SLASHES);
  }

  private spawnHurtRings(
    x: number,
    y: number,
    intensity: number,
    heavyOrDivergent: boolean,
    reduceMotion: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const count = heavyOrDivergent ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const life = (i === 0 ? 0.34 : 0.44) + intensity * 0.05;
      this.hurtRings.push({
        x,
        y,
        startRadius: bodyR * 0.26,
        maxRadius: bodyR * (i === 0 ? 1.28 : 1.72),
        rot: randRange(0, Math.PI * 2),
        rotSpeed: reduceMotion ? 0 : (i === 0 ? 1.8 : -1.2),
        thickness: i === 0 ? 7.0 + intensity * 2.5 : 5.0 + intensity * 2.0,
        life,
        maxLife: life,
        flashScale,
        reduceMotion,
      });
    }
    capArray(this.hurtRings, MAX_HURT_RINGS);
  }

  private spawnRecoilStreaks(
    x: number,
    y: number,
    intensity: number,
    reduceMotion: boolean,
    flashScale: number,
    bodyR: number,
  ): void {
    const count = reduceMotion ? 4 : 7 + Math.round(intensity * 4);
    for (let i = 0; i < count; i++) {
      const life = randRange(0.22, 0.32);
      const speed = reduceMotion ? 0 : randRange(460, 840) * (0.85 + intensity * 0.25);
      const tilt = randRange(-0.1, 0.1);
      this.recoilStreaks.push({
        x: x + randRange(-bodyR * 0.28, bodyR * 0.28),
        y: y + randRange(-bodyR * 0.72, bodyR * 0.72),
        vx: -Math.cos(tilt) * speed,
        vy: -Math.sin(tilt) * speed,
        length: randRange(72, 132) * (0.86 + intensity * 0.24),
        width: randRange(3.4, 6.2),
        tilt,
        life,
        maxLife: life,
        flashScale,
      });
    }
    capArray(this.recoilStreaks, MAX_RECOIL_STREAKS);
  }

  private renderImpactBursts(c: CanvasRenderingContext2D): void {
    for (const b of this.impactBursts) {
      const ratio = clamp01(b.life / Math.max(1e-5, b.maxLife));
      const p = 1 - ratio;
      const pop = b.reduceMotion
        ? 1.0 - p * 0.12
        : p < 0.18
          ? 0.84 + (p / 0.18) * 0.34
          : 1.18 - ((p - 0.18) / 0.82) * 0.34;
      const alpha = clamp01(ratio * 1.65);
      if (alpha <= 0.01) continue;

      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.rot);
      c.lineJoin = 'miter';
      c.miterLimit = 4;

      // 0. Full-body crimson-amber radial impact flash behind starburst (first 45% of life)
      if (p < 0.45) {
        const domeR = b.baseRadius * 1.25;
        const domeAlpha = (1 - p / 0.45) * b.flashScale * 0.72;
        const domeGrad = c.createRadialGradient(0, 0, domeR * 0.1, 0, 0, domeR);
        domeGrad.addColorStop(0, `rgba(255, 249, 214, ${domeAlpha.toFixed(3)})`);
        domeGrad.addColorStop(0.45, `rgba(255, 58, 78, ${(domeAlpha * 0.78).toFixed(3)})`);
        domeGrad.addColorStop(1, 'rgba(255, 42, 75, 0)');
        c.fillStyle = domeGrad;
        c.beginPath();
        c.arc(0, 0, domeR, 0, Math.PI * 2);
        c.fill();
      }

      // 1. Outer bright crimson starburst + crisp dark comic ink rim
      c.globalAlpha = alpha;
      this.traceStarPath(c, b.outerAngles, b.outerRadii, b.baseRadius * pop);
      c.fillStyle = PALETTE.crimsonStar;
      c.fill();
      c.lineWidth = 3.2;
      c.strokeStyle = PALETTE.ink;
      c.stroke();

      // 2. Fiery orange-amber mid star slightly rotated for extra jagged silhouette
      c.save();
      c.rotate(0.09);
      c.globalAlpha = alpha * 0.96;
      this.traceStarPath(c, b.outerAngles, b.midRadii, b.baseRadius * pop);
      c.fillStyle = PALETTE.amberMid;
      c.fill();
      c.restore();

      // 3. Sharp white-hot core in initial burst
      const coreFade = clamp01(1 - p * 1.35) * b.flashScale;
      if (coreFade > 0.02) {
        c.globalAlpha = alpha * coreFade;
        this.traceStarPath(c, b.outerAngles, b.coreRadii, b.baseRadius * pop);
        c.fillStyle = PALETTE.coreStar;
        c.fill();

        c.beginPath();
        c.arc(0, 0, Math.max(4, b.baseRadius * 0.16 * pop), 0, Math.PI * 2);
        c.fillStyle = PALETTE.coreBright;
        c.fill();
      }

      c.restore();
    }
  }

  private traceStarPath(
    c: CanvasRenderingContext2D,
    angles: number[],
    radii: number[],
    scale: number,
  ): void {
    const len = Math.min(angles.length, radii.length);
    c.beginPath();
    for (let i = 0; i < len; i++) {
      const ang = angles[i];
      const rad = radii[i] * scale;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  private renderHurtArcs(c: CanvasRenderingContext2D): void {
    for (const arc of this.hurtArcs) {
      const ratio = clamp01(arc.life / Math.max(1e-5, arc.maxLife));
      const p = 1 - ratio;
      const alpha = clamp01(ratio * 1.5);
      if (alpha <= 0.01) continue;

      const reach = arc.length * (0.86 + p * 0.24);
      const dx = Math.cos(arc.angle);
      const dy = Math.sin(arc.angle);
      const nx = -dy;
      const ny = dx;

      const pts: Array<{ x: number; y: number }> = [{ x: arc.x, y: arc.y }];
      const segs = Math.max(2, arc.segments);
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const off = arc.offsets[i - 1] ?? 0;
        pts.push({
          x: arc.x + dx * (reach * t) + nx * off,
          y: arc.y + dy * (reach * t) + ny * off,
        });
      }
      pts.push({
        x: arc.x + dx * reach,
        y: arc.y + dy * reach,
      });

      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';

      // Outer crimson glow stroke (layered stroke only)
      c.globalAlpha = alpha * 0.42;
      c.strokeStyle = PALETTE.crimsonArc;
      c.lineWidth = (7.5 + arc.intensity * 2.6) * (0.45 + 0.55 * ratio);
      this.strokePolyline(c, pts);

      // Mid saturated spark stroke
      c.globalAlpha = alpha * 0.92;
      c.strokeStyle = PALETTE.crimsonBright;
      c.lineWidth = (4.2 + arc.intensity * 1.3) * (0.45 + 0.55 * ratio);
      this.strokePolyline(c, pts);

      // Hot electric pale-yellow core stroke
      c.globalAlpha = alpha * (0.98 * arc.flashScale);
      c.strokeStyle = PALETTE.coreArc;
      c.lineWidth = Math.max(1.4, (2.0 + arc.intensity * 0.65) * (0.5 + 0.5 * ratio));
      this.strokePolyline(c, pts);

      // Crackling electric mini fork
      const forkAnchor = pts[Math.min(pts.length - 2, Math.max(1, arc.branchIndex))];
      if (forkAnchor) {
        const bAng = arc.angle + arc.branchAngleOffset;
        const bLen = reach * arc.branchLengthRatio;
        const bDx = Math.cos(bAng);
        const bDy = Math.sin(bAng);
        const bNx = -bDy;
        const bNy = bDx;
        const bPts: Array<{ x: number; y: number }> = [
          forkAnchor,
          {
            x: forkAnchor.x + bDx * (bLen * 0.36) + bNx * (arc.branchOffsets[0] ?? 0),
            y: forkAnchor.y + bDy * (bLen * 0.36) + bNy * (arc.branchOffsets[0] ?? 0),
          },
          {
            x: forkAnchor.x + bDx * (bLen * 0.72) + bNx * (arc.branchOffsets[1] ?? 0),
            y: forkAnchor.y + bDy * (bLen * 0.72) + bNy * (arc.branchOffsets[1] ?? 0),
          },
          {
            x: forkAnchor.x + bDx * bLen,
            y: forkAnchor.y + bDy * bLen,
          },
        ];

        c.globalAlpha = alpha * 0.36;
        c.strokeStyle = PALETTE.crimsonArc;
        c.lineWidth = 4.0 * (0.45 + 0.55 * ratio);
        this.strokePolyline(c, bPts);

        c.globalAlpha = alpha * (0.92 * arc.flashScale);
        c.strokeStyle = PALETTE.coreArc;
        c.lineWidth = 1.3 * (0.5 + 0.5 * ratio);
        this.strokePolyline(c, bPts);
      }

      c.restore();
    }
  }

  private strokePolyline(
    c: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
  ): void {
    if (pts.length < 2) return;
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      c.lineTo(pts[i].x, pts[i].y);
    }
    c.stroke();
  }

  private renderHurtSparks(c: CanvasRenderingContext2D): void {
    for (const sp of this.hurtSparks) {
      const ratio = clamp01(sp.life / Math.max(1e-5, sp.maxLife));
      const alpha = clamp01(ratio * 1.6);
      if (alpha <= 0.01) continue;

      if (sp.kind === 'needle') {
        const speed = Math.hypot(sp.vx, sp.vy);
        const angle = speed > 1e-4 ? Math.atan2(sp.vy, sp.vx) : sp.lastAngle;
        const len = Math.max(
          sp.size * 2.4,
          Math.min(54, speed * 0.055 * (0.55 + 0.45 * ratio)),
        );
        const halfW = Math.max(1.0, sp.size * (0.38 + 0.62 * ratio));

        c.save();
        c.translate(sp.x, sp.y);
        c.rotate(angle);
        c.globalAlpha = alpha;

        const tailX = -len * 0.78;
        const wingX = -len * 0.08;
        const tipX = len * 0.36;

        const grad = c.createLinearGradient(tailX, 0, tipX, 0);
        grad.addColorStop(0, PALETTE.crimsonTail);
        grad.addColorStop(0.55, PALETTE.amberSpark);
        grad.addColorStop(1, PALETTE.coreBright);

        c.beginPath();
        c.moveTo(tipX, 0);
        c.lineTo(wingX, halfW);
        c.lineTo(tailX, 0);
        c.lineTo(wingX, -halfW);
        c.closePath();
        c.fillStyle = grad;
        c.fill();

        // Sharp blinding tip core
        c.globalAlpha = alpha * (0.95 * sp.flashScale);
        c.beginPath();
        c.moveTo(tipX, 0);
        c.lineTo(wingX * 0.5, halfW * 0.42);
        c.lineTo(-len * 0.28, 0);
        c.lineTo(wingX * 0.5, -halfW * 0.42);
        c.closePath();
        c.fillStyle = PALETTE.coreBright;
        c.fill();

        c.restore();
      } else {
        // Sharp diamond knockback shard with crisp comic ink outline
        const s = sp.size * (0.62 + 0.38 * ratio);
        c.save();
        c.translate(sp.x, sp.y);
        c.rotate(sp.rot);
        c.globalAlpha = alpha;

        c.beginPath();
        c.moveTo(s * 1.38, 0);
        c.lineTo(0, s * 0.64);
        c.lineTo(-s * 1.12, 0);
        c.lineTo(0, -s * 0.56);
        c.closePath();
        c.fillStyle = sp.colorTone === 'crimson' ? PALETTE.crimsonTail : PALETTE.amberSpark;
        c.fill();
        c.lineWidth = 1.6;
        c.strokeStyle = PALETTE.ink;
        c.stroke();

        // Specular hot facet
        c.globalAlpha = alpha * (0.85 * sp.flashScale);
        c.beginPath();
        c.moveTo(s * 1.12, 0);
        c.lineTo(0, -s * 0.38);
        c.lineTo(-s * 0.42, 0);
        c.closePath();
        c.fillStyle = PALETTE.coreBright;
        c.fill();

        c.restore();
      }
    }
  }

  private renderHurtSlashes(c: CanvasRenderingContext2D): void {
    for (const sl of this.hurtSlashes) {
      const ratio = clamp01(sl.life / Math.max(1e-5, sl.maxLife));
      const p = 1 - ratio;
      const alpha = clamp01(ratio * 1.65);
      if (alpha <= 0.01) continue;

      const r = sl.radius * (sl.reduceMotion ? 0.94 + p * 0.1 : 0.78 + p * 0.34);
      const thick = sl.thickness * (1 - p * 0.45);
      const rotDelta = sl.reduceMotion ? 0 : p * 0.44;
      const startA = -sl.sweep;
      const endA = sl.sweep;

      c.save();
      c.translate(sl.x, sl.y);
      c.scale(sl.flip, 1);
      c.rotate(sl.angle + rotDelta);
      c.globalAlpha = alpha;
      c.lineJoin = 'round';

      // Outer crimson crescent gash blade tapering cleanly to razor points at both ends
      const outerSteps = 12;
      c.beginPath();
      for (let i = 0; i <= outerSteps; i++) {
        const t = i / outerSteps;
        const a = startA + (endA - startA) * t;
        const bulge = Math.sin(t * Math.PI);
        const cr = r + thick * 0.42 * bulge;
        const px = Math.cos(a) * cr;
        const py = Math.sin(a) * cr;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      const innerSteps = 10;
      for (let i = 1; i < innerSteps; i++) {
        const t = 1 - i / innerSteps;
        const a = startA + (endA - startA) * t;
        const bulge = Math.sin(t * Math.PI);
        const notch = i % 2 === 1 ? thick * 0.24 * bulge : 0;
        const cr = Math.max(4, r - thick * 0.72 * bulge - notch);
        c.lineTo(Math.cos(a) * cr, Math.sin(a) * cr);
      }
      c.closePath();
      c.fillStyle = PALETTE.crimsonSlash;
      c.fill();
      c.lineWidth = 2.4;
      c.strokeStyle = PALETTE.ink;
      c.stroke();

      // Bright razor leading highlight edge along outer spine
      c.globalAlpha = alpha * (0.95 * sl.flashScale);
      c.beginPath();
      for (let i = 1; i < outerSteps; i++) {
        const t = i / outerSteps;
        const a = startA + (endA - startA) * t;
        const bulge = Math.sin(t * Math.PI);
        const cr = r + thick * 0.24 * bulge;
        const px = Math.cos(a) * cr;
        const py = Math.sin(a) * cr;
        if (i === 1) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.strokeStyle = PALETTE.coreSlash;
      c.lineWidth = Math.max(1.4, thick * 0.22);
      c.lineCap = 'round';
      c.stroke();

      c.restore();
    }
  }

  private renderHurtRings(c: CanvasRenderingContext2D): void {
    for (const rg of this.hurtRings) {
      const ratio = clamp01(rg.life / Math.max(1e-5, rg.maxLife));
      const p = 1 - ratio;
      const easeOut = 1 - (1 - p) * (1 - p);
      const alpha = clamp01(ratio * 1.45);
      if (alpha <= 0.01) continue;

      const span = rg.reduceMotion ? 0.55 : 1.0;
      const outerR = rg.startRadius + (rg.maxRadius - rg.startRadius) * easeOut * span;
      const innerR = Math.max(6, outerR * 0.72);
      const outerLw = Math.max(1.4, rg.thickness * (1 - p * 0.7));
      const innerLw = Math.max(1.2, outerLw * 0.78);

      c.save();
      c.translate(rg.x, rg.y);

      // Soft coral-crimson outer halo ring (layered stroke only)
      c.globalAlpha = alpha * 0.34;
      c.strokeStyle = PALETTE.crimsonBright;
      c.lineWidth = outerLw * 2.1;
      c.beginPath();
      c.arc(0, 0, outerR, 0, Math.PI * 2);
      c.stroke();

      // Outer bright coral-amber circle
      c.globalAlpha = alpha * 0.92;
      c.strokeStyle = PALETTE.amberLight;
      c.lineWidth = outerLw;
      c.beginPath();
      c.arc(0, 0, outerR, 0, Math.PI * 2);
      c.stroke();

      // Crisp hot rim inside outer ring on early frames
      if (ratio > 0.35) {
        c.globalAlpha = alpha * 0.72 * rg.flashScale;
        c.strokeStyle = PALETTE.coreBright;
        c.lineWidth = Math.max(1, outerLw * 0.38);
        c.beginPath();
        c.arc(0, 0, Math.max(2, outerR - outerLw * 0.25), 0, Math.PI * 2);
        c.stroke();
      }

      // Inner dashed/cracked crimson ring
      c.rotate(rg.rot);
      c.lineCap = 'butt';
      c.setLineDash([14, 7, 6, 10]);
      c.globalAlpha = alpha * 0.92;
      c.strokeStyle = PALETTE.crimsonBright;
      c.lineWidth = innerLw;
      c.beginPath();
      c.arc(0, 0, innerR, 0, Math.PI * 2);
      c.stroke();

      // Dark comic ink crack backing dashes for extra contrast
      c.lineDashOffset = 4;
      c.setLineDash([4, 16, 3, 14]);
      c.globalAlpha = alpha * 0.72;
      c.strokeStyle = PALETTE.ink;
      c.lineWidth = Math.max(1.1, innerLw * 0.45);
      c.beginPath();
      c.arc(0, 0, innerR, 0, Math.PI * 2);
      c.stroke();

      c.restore();
    }
  }

  private renderRecoilStreaks(c: CanvasRenderingContext2D): void {
    for (const rs of this.recoilStreaks) {
      const ratio = clamp01(rs.life / Math.max(1e-5, rs.maxLife));
      const alpha = clamp01(ratio * 1.5);
      if (alpha <= 0.01) continue;

      const len = rs.length * (0.65 + 0.35 * ratio);
      const halfW = Math.max(0.9, rs.width * 0.5 * ratio);

      c.save();
      c.translate(rs.x, rs.y);
      c.rotate(rs.tilt);

      // Fiery crimson-amber recoil speed-line body
      c.globalAlpha = alpha * 0.78;
      c.beginPath();
      c.moveTo(-len * 0.68, 0);
      c.lineTo(0, -halfW);
      c.lineTo(len * 0.32, 0);
      c.lineTo(0, halfW);
      c.closePath();
      c.fillStyle = PALETTE.crimsonArc;
      c.fill();

      // Bright core filament
      c.globalAlpha = alpha * (0.9 * rs.flashScale);
      c.beginPath();
      c.moveTo(-len * 0.48, 0);
      c.lineTo(0, -halfW * 0.42);
      c.lineTo(len * 0.24, 0);
      c.lineTo(0, halfW * 0.42);
      c.closePath();
      c.fillStyle = PALETTE.coreBright;
      c.fill();

      c.restore();
    }
  }

  private renderCornerPainSpikes(
    c: CanvasRenderingContext2D,
    width: number,
    height: number,
    alpha: number,
    fade: number,
  ): void {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);
    const lenScale = 0.72 + 0.28 * fade;

    c.save();
    c.lineJoin = 'miter';

    for (const sp of this.screenPainSpikes) {
      let ax = 0;
      let ay = 0;
      const offsetAlongX = sp.edgeOffset * width;
      const offsetAlongY = sp.edgeOffset * height;

      if (sp.corner === 0) {
        ax = sp.hasCoreRidge ? offsetAlongX : -8;
        ay = sp.hasCoreRidge ? -8 : offsetAlongY;
      } else if (sp.corner === 1) {
        ax = sp.hasCoreRidge ? width - offsetAlongX : width + 8;
        ay = sp.hasCoreRidge ? -8 : offsetAlongY;
      } else if (sp.corner === 2) {
        ax = sp.hasCoreRidge ? offsetAlongX : -8;
        ay = sp.hasCoreRidge ? height + 8 : height - offsetAlongY;
      } else {
        ax = sp.hasCoreRidge ? width - offsetAlongX : width + 8;
        ay = sp.hasCoreRidge ? height + 8 : height - offsetAlongY;
      }

      const baseAngle = Math.atan2(cy - ay, cx - ax);
      const dirAngle = baseAngle + sp.angleOffset;
      const dx = Math.cos(dirAngle);
      const dy = Math.sin(dirAngle);
      const px = -dy;
      const py = dx;

      const spikeLen = sp.lengthRatio * minDim * lenScale;
      const baseHalfW = spikeLen * sp.widthRatio;
      const tipX = ax + dx * spikeLen;
      const tipY = ay + dy * spikeLen;

      c.globalAlpha = alpha * 0.88;
      c.beginPath();
      c.moveTo(ax - px * baseHalfW, ay - py * baseHalfW);
      c.lineTo(tipX, tipY);
      c.lineTo(ax + px * baseHalfW, ay + py * baseHalfW);
      c.closePath();
      c.fillStyle = PALETTE.crimsonStar;
      c.fill();
      c.lineWidth = 1.8;
      c.strokeStyle = PALETTE.ink;
      c.stroke();

      if (sp.hasCoreRidge) {
        const coreScale = this.reduceFlashingActive ? 0.36 : 0.72;
        c.globalAlpha = alpha * coreScale;
        const innerHalfW = baseHalfW * 0.34;
        const innerLen = spikeLen * 0.78;
        c.beginPath();
        c.moveTo(ax - px * innerHalfW, ay - py * innerHalfW);
        c.lineTo(ax + dx * innerLen, ay + dy * innerLen);
        c.lineTo(ax + px * innerHalfW, ay + py * innerHalfW);
        c.closePath();
        c.fillStyle = PALETTE.coreBright;
        c.fill();
      }
    }

    c.restore();
  }
}
