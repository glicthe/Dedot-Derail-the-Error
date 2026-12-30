import React, { useEffect, useId, useRef, useState } from 'react';
import {
  drawDedotHeadPortrait,
  type DedotPortraitOptions,
} from '../scene/DedotTurnaroundRig.ts';
import { gameFeel } from '../scene/GameFeel.ts';
import type { NightmaryAnimKind } from '../scene/NightmaryEntities.ts';
import { getEffectiveCanvasDpr } from '../utils/viewportScale.ts';
import './dedot-locomotive-bar.css';

export interface DedotLocomotiveHealthBarProps {
  stability: number;
  maxStability: number;
  block: number;
  overcharge: boolean;
  heroAnim: NightmaryAnimKind;
  heroHitTick: number;
  isVictory: boolean;
  isDefeat: boolean;
}

const PORTRAIT_CSS_SIZE = 70;
const HIT_FLASH_DURATION_MS = 380;
const HURT_SHAKE_DURATION_MS = 420;
const GHOST_HOLD_DELAY_MS = 130;

const BEZEL_RIVET_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

type MoodTone = 'ready' | 'attack' | 'overcharge' | 'shield' | 'hurt' | 'victory' | 'danger';

interface MoodDescriptor {
  label: string;
  tone: MoodTone;
}

function formatStabilityNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function resolveMoodDescriptor(
  effectiveAnim: NightmaryAnimKind,
  hpRatio: number,
  block: number,
  overcharge: boolean,
  isVictory: boolean,
  isDefeat: boolean,
  isHurtActive: boolean,
): MoodDescriptor {
  if (isVictory || effectiveAnim === 'victory') {
    return { label: 'MENANG!', tone: 'victory' };
  }
  if (isDefeat || effectiveAnim === 'death') {
    return { label: 'HIKS...', tone: 'hurt' };
  }
  if (effectiveAnim === 'hurt' || isHurtActive) {
    return { label: 'ADUH!', tone: 'hurt' };
  }
  if (effectiveAnim === 'attack') {
    return { label: 'SERANG!', tone: 'attack' };
  }
  if (effectiveAnim === 'cast') {
    return overcharge
      ? { label: '2× BINTANG!', tone: 'overcharge' }
      : { label: 'SIHIR!', tone: 'overcharge' };
  }
  if (overcharge) {
    return { label: '2× BINTANG!', tone: 'overcharge' };
  }
  if (block > 0 || effectiveAnim === 'block') {
    return { label: 'PERISAI!', tone: 'shield' };
  }
  if (hpRatio <= 0.3) {
    return { label: 'GUGUP!', tone: 'danger' };
  }
  return { label: 'SIAP!', tone: 'ready' };
}

function readReduceMotionPreference(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bodyClass =
    typeof document !== 'undefined' &&
    document.body?.classList.contains('reduce-motion');
  const feelSetting = gameFeel.getSettings().reduceMotion;
  return Boolean(mediaMatch || bodyClass || feelSetting);
}

function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState<boolean>(readReduceMotionPreference);

  useEffect(() => {
    const sync = (): void => {
      setReduceMotion(readReduceMotionPreference());
    };

    const unsubFeel = gameFeel.subscribe(sync);

    let mediaQuery: MediaQueryList | null = null;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', sync);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(sync);
      }
    }

    let bodyObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
      bodyObserver = new MutationObserver(sync);
      bodyObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    sync();

    return () => {
      unsubFeel();
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', sync);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(sync);
        }
      }
      bodyObserver?.disconnect();
    };
  }, []);

  return reduceMotion;
}

export const DedotLocomotiveHealthBar: React.FC<DedotLocomotiveHealthBarProps> = ({
  stability,
  maxStability,
  block,
  overcharge,
  heroAnim,
  heroHitTick,
  isVictory,
  isDefeat,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const reduceMotion = useReduceMotion();
  const safeMax = Math.max(1, maxStability);
  const clampedStability = Math.max(0, Math.min(safeMax, stability));
  const hpRatio = Math.max(0, Math.min(1, clampedStability / safeMax));
  const hpPct = hpRatio * 100;

  const effectiveAnim: NightmaryAnimKind = isVictory
    ? 'victory'
    : isDefeat
      ? 'death'
      : heroAnim;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cabRef = useRef<HTMLDivElement | null>(null);

  const prevHitTickRef = useRef<number>(heroHitTick);
  const hitFlashStartRef = useRef<number>(-1);
  const hurtTimerRef = useRef<number | null>(null);
  const [isHurtActive, setIsHurtActive] = useState<boolean>(false);

  // Delayed white/gold damage-drain ghost bar
  const [ghostRatio, setGhostRatio] = useState<number>(hpRatio);
  const prevHpRatioRef = useRef<number>(hpRatio);
  const ghostHoldTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevHpRatioRef.current;
    prevHpRatioRef.current = hpRatio;

    if (ghostHoldTimerRef.current !== null) {
      window.clearTimeout(ghostHoldTimerRef.current);
      ghostHoldTimerRef.current = null;
    }

    if (reduceMotion || hpRatio >= prev) {
      setGhostRatio(hpRatio);
      return;
    }

    // Keep previous ratio visible briefly, then drain smoothly via CSS transition
    setGhostRatio((current) => Math.max(current, prev));
    ghostHoldTimerRef.current = window.setTimeout(() => {
      ghostHoldTimerRef.current = null;
      setGhostRatio(hpRatio);
    }, GHOST_HOLD_DELAY_MS);

    return () => {
      if (ghostHoldTimerRef.current !== null) {
        window.clearTimeout(ghostHoldTimerRef.current);
        ghostHoldTimerRef.current = null;
      }
    };
  }, [hpRatio, reduceMotion]);

  // Trigger crisp portrait hitFlash + juicy cab recoil shake on heroHitTick increments
  useEffect(() => {
    if (heroHitTick === prevHitTickRef.current) return;
    const isFreshHit = heroHitTick > prevHitTickRef.current;
    prevHitTickRef.current = heroHitTick;
    if (!isFreshHit) return;

    hitFlashStartRef.current = performance.now();
    setIsHurtActive(true);

    if (!reduceMotion && cabRef.current) {
      cabRef.current.classList.remove('is-hurt-shake');
      // Force synchronous reflow so consecutive hits replay the recoil cleanly
      void cabRef.current.offsetWidth;
      cabRef.current.classList.add('is-hurt-shake');
    }

    if (hurtTimerRef.current !== null) {
      window.clearTimeout(hurtTimerRef.current);
    }
    hurtTimerRef.current = window.setTimeout(() => {
      hurtTimerRef.current = null;
      setIsHurtActive(false);
      cabRef.current?.classList.remove('is-hurt-shake');
    }, HURT_SHAKE_DURATION_MS);
  }, [heroHitTick, reduceMotion]);

  useEffect(() => {
    return () => {
      if (hurtTimerRef.current !== null) {
        window.clearTimeout(hurtTimerRef.current);
      }
    };
  }, []);

  // Keep latest portrait parameters in a ref so the rAF loop runs seamlessly without restarts
  const portraitStateRef = useRef<{
    anim: NightmaryAnimKind;
    hpRatio: number;
    overcharge: boolean;
    shieldActive: boolean;
    reduceMotion: boolean;
  }>({
    anim: effectiveAnim,
    hpRatio,
    overcharge,
    shieldActive: block > 0,
    reduceMotion,
  });

  portraitStateRef.current = {
    anim: effectiveAnim,
    hpRatio,
    overcharge,
    shieldActive: block > 0,
    reduceMotion,
  };

  // Live HiDPI Canvas2D portrait render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderCtx = canvas.getContext('2d');
    if (!renderCtx) return;

    const drawPortraitFrame = (nowMs: number, startMs: number): void => {
      const dpr = getEffectiveCanvasDpr(2.5);
      const targetPx = Math.round(PORTRAIT_CSS_SIZE * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }

      const st = portraitStateRef.current;
      let hitFlash = 0;
      if (hitFlashStartRef.current >= 0) {
        const elapsed = nowMs - hitFlashStartRef.current;
        if (elapsed >= 0 && elapsed < HIT_FLASH_DURATION_MS) {
          const remaining = 1 - elapsed / HIT_FLASH_DURATION_MS;
          hitFlash = remaining * remaining;
        } else {
          hitFlashStartRef.current = -1;
        }
      }

      const opts: DedotPortraitOptions = {
        hpRatio: st.hpRatio,
        overcharge: st.overcharge,
        shieldActive: st.shieldActive,
        hitFlash: st.reduceMotion ? 0 : hitFlash,
        reduceMotion: st.reduceMotion,
      };

      const elapsedSec = st.reduceMotion ? 0 : (nowMs - startMs) * 0.001;

      renderCtx.save();
      renderCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderCtx.clearRect(0, 0, PORTRAIT_CSS_SIZE, PORTRAIT_CSS_SIZE);
      drawDedotHeadPortrait(renderCtx, PORTRAIT_CSS_SIZE, st.anim, elapsedSec, opts);
      renderCtx.restore();
    };

    const startMs = performance.now();

    if (reduceMotion) {
      drawPortraitFrame(startMs, startMs);
      return;
    }

    let rafId = 0;
    const tick = (nowMs: number): void => {
      if (typeof document === 'undefined' || !document.hidden) {
        drawPortraitFrame(nowMs, startMs);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    drawPortraitFrame(startMs, startMs);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [reduceMotion]);

  // Redraw immediately on state changes when in reduced-motion static mode
  useEffect(() => {
    if (!reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderCtx = canvas.getContext('2d');
    if (!renderCtx) return;

    const dpr = getEffectiveCanvasDpr(2.5);
    const targetPx = Math.round(PORTRAIT_CSS_SIZE * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    renderCtx.save();
    renderCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderCtx.clearRect(0, 0, PORTRAIT_CSS_SIZE, PORTRAIT_CSS_SIZE);
    drawDedotHeadPortrait(renderCtx, PORTRAIT_CSS_SIZE, effectiveAnim, 0, {
      hpRatio,
      overcharge,
      shieldActive: block > 0,
      hitFlash: 0,
      reduceMotion: true,
    });
    renderCtx.restore();
  }, [reduceMotion, effectiveAnim, hpRatio, overcharge, block]);

  const hpTier = hpRatio > 0.5 ? 'healthy' : hpRatio > 0.25 ? 'caution' : 'critical';
  const isLowAlarm = !isVictory && !isDefeat && hpRatio <= 0.3;
  const hasShield = block > 0;

  const cabAura = isDefeat
    ? 'defeat'
    : isVictory
      ? 'victory'
      : isHurtActive || isLowAlarm
        ? 'alarm'
        : overcharge
          ? 'overcharge'
          : hasShield
            ? 'shield'
            : 'normal';

  const steamMode =
    isDefeat || effectiveAnim === 'death' || hpRatio <= 0.3
      ? 'smoke'
      : overcharge
        ? 'starlight'
        : 'warm';

  const wheelSpeed =
    isDefeat || effectiveAnim === 'death'
      ? 'halted'
      : overcharge || effectiveAnim === 'attack' || effectiveAnim === 'cast'
        ? 'fast'
        : isVictory || effectiveAnim === 'victory'
          ? 'victory'
          : 'cruise';

  const mood = resolveMoodDescriptor(
    effectiveAnim,
    hpRatio,
    block,
    overcharge,
    isVictory,
    isDefeat,
    isHurtActive,
  );

  const stabilityLabel = `${formatStabilityNumber(Math.max(0, stability))}/${formatStabilityNumber(safeMax)}`;

  return (
    <div
      className={[
        'dlb-root',
        `dlb-aura-${cabAura}`,
        `dlb-wheels-${wheelSpeed}`,
        `dlb-steam-${steamMode}`,
        overcharge ? 'is-overcharge' : '',
        hasShield ? 'is-shielded' : '',
        isLowAlarm ? 'is-low-alarm' : '',
        isVictory ? 'is-victory' : '',
        isDefeat ? 'is-defeat' : '',
        reduceMotion ? 'is-reduce-motion' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="group"
      aria-label={`Dedot Express Stability ${stabilityLabel}${hasShield ? `, Perisai +${block.toFixed(1)}` : ''}`}
    >
      {/* Track bed: miniature wooden railway ties and twin steel rails */}
      <svg
        className="dlb-track-bed"
        viewBox="0 0 284 12"
        width="284"
        height="12"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-rail-steel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#edf6ff" />
            <stop offset="48%" stopColor="#9fb7d6" />
            <stop offset="100%" stopColor="#4f6484" />
          </linearGradient>
          <linearGradient id={`${uid}-tie-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9d643d" />
            <stop offset="100%" stopColor="#56301b" />
          </linearGradient>
        </defs>
        <ellipse cx="144" cy="9.5" rx="136" ry="2.5" fill="rgba(14, 7, 28, 0.56)" />
        {/* Wooden railway cross-ties */}
        {[12, 30, 48, 66, 84, 102, 120, 138, 156, 174, 192, 210, 228, 246, 264].map((x) => (
          <rect
            key={x}
            x={x}
            y="5.5"
            width="10"
            height="4.4"
            rx="1.2"
            fill={`url(#${uid}-tie-wood)`}
            stroke="#2b163e"
            strokeWidth="1.1"
          />
        ))}
        {/* Back steel rail */}
        <rect
          x="6"
          y="3"
          width="272"
          height="2.2"
          rx="1"
          fill="#758baa"
          stroke="#2b163e"
          strokeWidth="0.9"
        />
        {/* Front gleaming steel rail */}
        <rect
          x="4"
          y="5.4"
          width="276"
          height="2.8"
          rx="1.2"
          fill={`url(#${uid}-rail-steel)`}
          stroke="#2b163e"
          strokeWidth="1.1"
        />
      </svg>

      {/* RIGHT: Miniature Victorian Toy Steam Locomotive Boiler Stability Gauge */}
      <div className="dlb-loco-body">
        {/* Miniature rounded Brass Steam Dome and Whistle */}
        <svg
          className="dlb-steam-dome"
          viewBox="0 0 40 24"
          width="38"
          height="23"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-dome-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff6c4" />
              <stop offset="42%" stopColor="#f5c244" />
              <stop offset="82%" stopColor="#c47e14" />
              <stop offset="100%" stopColor="#7a4608" />
            </linearGradient>
          </defs>
          {/* Twin-pipe miniature brass whistle */}
          <rect
            x="27"
            y="6"
            width="4.2"
            height="14"
            rx="1.8"
            fill={`url(#${uid}-dome-brass)`}
            stroke="#2b163e"
            strokeWidth="1.5"
          />
          <rect
            x="32"
            y="9"
            width="3.6"
            height="11"
            rx="1.5"
            fill={`url(#${uid}-dome-brass)`}
            stroke="#2b163e"
            strokeWidth="1.4"
          />
          <path
            d="M27.5 8.5 L30.8 8.5"
            stroke="#2b163e"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Rounded Victorian brass steam dome */}
          <path
            d="M5 21 L5 13 C5 6.5 10 3.5 14.5 3.5 C19 3.5 24 6.5 24 13 L24 21 Z"
            fill={`url(#${uid}-dome-brass)`}
            stroke="#2b163e"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Specular dome highlight */}
          <path
            d="M9.5 15.5 C9.5 10.2 11.4 7.4 13.6 6.8"
            fill="none"
            stroke="#fffdf0"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Dome finial knob */}
          <circle
            cx="14.5"
            cy="3.2"
            r="2.1"
            fill="#ffe68a"
            stroke="#2b163e"
            strokeWidth="1.3"
          />
          {/* Bolted collar flange */}
          <rect
            x="3"
            y="18.6"
            width="23"
            height="3.8"
            rx="1.6"
            fill="#d99622"
            stroke="#2b163e"
            strokeWidth="1.4"
          />
        </svg>

        {/* Gleaming Crystal Star-Parry Armor Clasp Pill (shown when block > 0) */}
        {hasShield && (
          <div className="dlb-shield-clasp" title={`Perisai Bintang aktif: +${block.toFixed(1)}`}>
            <svg
              className="dlb-shield-wing is-left"
              viewBox="0 0 14 16"
              width="12"
              height="14"
              aria-hidden="true"
            >
              <path
                d="M13 3 L3 1.5 L6.5 6.2 L1.5 8.2 L6.5 10.6 L4 14.5 L13 12.5 Z"
                fill="#8ff7ff"
                stroke="#163556"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M12 5 L5.5 4.2 L8.5 7.5 Z" fill="#ffffff" opacity="0.72" />
            </svg>
            <span className="dlb-shield-core">
              <svg
                className="dlb-shield-star"
                viewBox="0 0 16 16"
                width="11"
                height="11"
                aria-hidden="true"
              >
                <path
                  d="M8 1 L10.1 5.6 L15 6.5 L11.1 9.8 L12 14.8 L8 12.2 L4 14.8 L4.9 9.8 L1 6.5 L5.9 5.6 Z"
                  fill="#ffffff"
                  stroke="#133d63"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="dlb-shield-val">+{block.toFixed(1)}</span>
            </span>
            <svg
              className="dlb-shield-wing is-right"
              viewBox="0 0 14 16"
              width="12"
              height="14"
              aria-hidden="true"
            >
              <path
                d="M1 3 L11 1.5 L7.5 6.2 L12.5 8.2 L7.5 10.6 L10 14.5 L1 12.5 Z"
                fill="#8ff7ff"
                stroke="#163556"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M2 5 L8.5 4.2 L5.5 7.5 Z" fill="#ffffff" opacity="0.72" />
            </svg>
          </div>
        )}

        {/* Brass-rimmed Chimney Smokestack with 3 animated floating soft steam rings */}
        <div className="dlb-chimney-wrap" aria-hidden="true">
          <div className="dlb-steam-emitter">
            <span className="dlb-steam-ring ring-1" />
            <span className="dlb-steam-ring ring-2" />
            <span className="dlb-steam-ring ring-3" />
          </div>
          <svg
            className="dlb-chimney-svg"
            viewBox="0 0 32 28"
            width="30"
            height="26"
          >
            <defs>
              <linearGradient id={`${uid}-stack-iron`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#5a3456" />
                <stop offset="38%" stopColor="#8d2744" />
                <stop offset="76%" stopColor="#4c1831" />
                <stop offset="100%" stopColor="#2c122d" />
              </linearGradient>
              <linearGradient id={`${uid}-stack-brass`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ffe89c" />
                <stop offset="45%" stopColor="#f5be40" />
                <stop offset="100%" stopColor="#9c5e0e" />
              </linearGradient>
            </defs>
            {/* Flared funnel body */}
            <path
              d="M6.5 6.5 L25.5 6.5 L22.2 14.5 L22.8 25.5 L9.2 25.5 L9.8 14.5 Z"
              fill={`url(#${uid}-stack-iron)`}
              stroke="#2b163e"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Highlight strip */}
            <path
              d="M11.8 10 L13.4 23.5"
              stroke="rgba(255, 224, 212, 0.36)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Flared brass crown lip */}
            <rect
              x="4.2"
              y="3"
              width="23.6"
              height="4.8"
              rx="2.3"
              fill={`url(#${uid}-stack-brass)`}
              stroke="#2b163e"
              strokeWidth="1.7"
            />
            {/* Brass neck band */}
            <rect
              x="8.2"
              y="14"
              width="15.6"
              height="3.2"
              rx="1.2"
              fill={`url(#${uid}-stack-brass)`}
              stroke="#2b163e"
              strokeWidth="1.3"
            />
            {/* Base collar */}
            <rect
              x="7.2"
              y="22.8"
              width="17.6"
              height="3.6"
              rx="1.4"
              fill="#d99622"
              stroke="#2b163e"
              strokeWidth="1.4"
            />
          </svg>
        </div>

        {/* Riveted Royal-Crimson & Burnished-Brass Boiler Shell */}
        <div className="dlb-boiler-shell">
          <span className="dlb-boiler-strap strap-left" aria-hidden="true" />
          <span className="dlb-boiler-strap strap-right" aria-hidden="true" />

          {/* Recessed Liquid Steam Pressure Stability Glass Tube */}
          <div
            className={`dlb-gauge-tube tier-${hpTier}`}
            role="progressbar"
            aria-label="Stability Dedot"
            aria-valuemin={0}
            aria-valuemax={safeMax}
            aria-valuenow={Math.round(clampedStability * 10) / 10}
          >
            {/* Delayed white/gold damage-drain ghost bar */}
            <div
              className="dlb-gauge-ghost"
              style={{ width: `${Math.max(hpPct, ghostRatio * 100)}%` }}
              aria-hidden="true"
            />

            {/* Live liquid stability fill with flowing glossy bubbles */}
            <div
              className={`dlb-gauge-fill tier-${hpTier}`}
              style={{ width: `${hpPct}%` }}
              aria-hidden="true"
            >
              <span className="dlb-liquid-bubbles" />
              <span className="dlb-liquid-meniscus" />
            </div>

            {/* Subtle brass pressure tick marks at 25%, 50%, 75% */}
            <span className="dlb-tick tick-25" aria-hidden="true" />
            <span className="dlb-tick tick-50" aria-hidden="true" />
            <span className="dlb-tick tick-75" aria-hidden="true" />

            {/* Curved top glass highlight */}
            <span className="dlb-glass-gloss" aria-hidden="true" />

            {/* Crisp high-contrast tube readout */}
            <span className="dlb-gauge-text">
              <span className="dlb-gauge-label">STABILITY</span>{' '}
              <span className="dlb-gauge-nums">{stabilityLabel}</span>
            </span>
          </div>
        </div>

        {/* Front Nose: Riveted Smokebox Cap, Headlamp Jewel, and Golden Brass Cowcatcher */}
        <svg
          className="dlb-front-nose"
          viewBox="0 0 36 62"
          width="34"
          height="59"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-nose-brass`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff4be" />
              <stop offset="40%" stopColor="#f2ba3d" />
              <stop offset="82%" stopColor="#b87314" />
              <stop offset="100%" stopColor="#70410a" />
            </linearGradient>
            <linearGradient id={`${uid}-smokebox`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#653c6e" />
              <stop offset="55%" stopColor="#381d4a" />
              <stop offset="100%" stopColor="#211030" />
            </linearGradient>
            <radialGradient id={`${uid}-lamp-glow`} cx="45%" cy="40%" r="55%">
              <stop offset="0%" stopColor={overcharge ? '#ffffff' : '#fffdf0'} />
              <stop offset="48%" stopColor={overcharge ? '#e0b0ff' : '#ffe066'} />
              <stop offset="100%" stopColor={overcharge ? '#8b46eb' : '#e68c19'} />
            </radialGradient>
          </defs>

          {/* Rounded Victorian smokebox nose cap */}
          <path
            d="M1 7 L10 7 C18.5 7 22 14.5 22 23.5 C22 32.5 18.5 40 10 40 L1 40 Z"
            fill={`url(#${uid}-smokebox)`}
            stroke="#2b163e"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Brass nose trim ring */}
          <path
            d="M4 9.5 L9.5 9.5 C15.2 9.5 18.2 15.6 18.2 23.5 C18.2 31.4 15.2 37.5 9.5 37.5 L4 37.5"
            fill="none"
            stroke="#f5c244"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Tiny center brass nose knob */}
          <circle cx="18.2" cy="23.5" r="2.6" fill="#ffdf7a" stroke="#2b163e" strokeWidth="1.3" />

          {/* Glowing Brass Front Headlamp Jewel */}
          <g className="dlb-headlamp-group">
            <rect
              x="12"
              y="1.8"
              width="9.5"
              height="8.4"
              rx="2.4"
              fill={`url(#${uid}-nose-brass)`}
              stroke="#2b163e"
              strokeWidth="1.6"
            />
            <ellipse
              className="dlb-headlamp-jewel"
              cx="21.6"
              cy="6"
              rx="3.4"
              ry="4.2"
              fill={isDefeat ? '#5b526e' : `url(#${uid}-lamp-glow)`}
              stroke="#2b163e"
              strokeWidth="1.4"
            />
          </g>

          {/* Front buffer beam */}
          <rect
            x="2"
            y="38.5"
            width="16.5"
            height="5.5"
            rx="1.6"
            fill={`url(#${uid}-nose-brass)`}
            stroke="#2b163e"
            strokeWidth="1.6"
          />

          {/* Sculpted Golden Brass Cowcatcher (slatted triangular bumper) */}
          <path
            d="M4 43.5 L18.5 43.5 L33.5 57.5 L4 57.5 Z"
            fill={`url(#${uid}-nose-brass)`}
            stroke="#2b163e"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Cowcatcher slatted bars */}
          <path
            d="M9 44 L17 57 M14 44 L23.5 57 M18 45.2 L29.2 57"
            stroke="#2b163e"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M5.5 50.8 L25.8 50.8"
            stroke="#fff3bc"
            strokeWidth="1.2"
            opacity="0.72"
          />
        </svg>

        {/* Compact engraved brass nameplate tucked neatly above the wheels */}
        <div className="dlb-nameplate">
          <span className="dlb-plate-rivet" aria-hidden="true" />
          <span className="dlb-plate-text">DEDOT EXPRESS</span>
          <span className="dlb-plate-rivet" aria-hidden="true" />
        </div>

        {/* Undercarriage: 3 Spoked Brass Locomotive Wheels + Animated Horizontal Connecting Side-Rod */}
        <svg
          className="dlb-undercarriage"
          viewBox="0 0 176 24"
          width="176"
          height="24"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-wheel-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff4be" />
              <stop offset="50%" stopColor="#f0b637" />
              <stop offset="100%" stopColor="#9e5e0e" />
            </linearGradient>
            <linearGradient id={`${uid}-rod-brass`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff8d6" />
              <stop offset="50%" stopColor="#ffd059" />
              <stop offset="100%" stopColor="#b06b12" />
            </linearGradient>
          </defs>

          {/* Dark chassis bar behind wheels */}
          <rect
            x="16"
            y="4"
            width="142"
            height="6.5"
            rx="2.5"
            fill="#2b163e"
          />

          {/* 3 Spoked Brass Locomotive Driving Wheels */}
          {[36, 86, 136].map((cx) => (
            <g key={cx} className="dlb-wheel-rotor" style={{ transformOrigin: `${cx}px 12px` }}>
              {/* Outer brass tire */}
              <circle
                cx={cx}
                cy="12"
                r="9.6"
                fill={`url(#${uid}-wheel-brass)`}
                stroke="#2b163e"
                strokeWidth="1.9"
              />
              {/* Inner crimson wheel rim cavity */}
              <circle
                cx={cx}
                cy="12"
                r="6.8"
                fill="#591532"
                stroke="#2b163e"
                strokeWidth="1.1"
              />
              {/* 6 brass spokes */}
              <g stroke="#ffd970" strokeWidth="1.35" strokeLinecap="round">
                <line x1={cx - 6.4} y1="12" x2={cx + 6.4} y2="12" />
                <line x1={cx} y1="5.6" x2={cx} y2="18.4" />
                <line x1={cx - 4.5} y1="7.5" x2={cx + 4.5} y2="16.5" />
                <line x1={cx - 4.5} y1="16.5" x2={cx + 4.5} y2="7.5" />
              </g>
              {/* Center hub cap */}
              <circle
                cx={cx}
                cy="12"
                r="2.6"
                fill="#ffe999"
                stroke="#2b163e"
                strokeWidth="1.1"
              />
              {/* Offset crankpin boss */}
              <circle
                cx={cx + 4}
                cy="12"
                r="1.45"
                fill="#ffffff"
                stroke="#2b163e"
                strokeWidth="0.9"
              />
            </g>
          ))}

          {/* Animated Horizontal Connecting Side-Rod synced to wheel crankpin orbit */}
          <g className="dlb-side-rod-orbit">
            <rect
              x="36"
              y="10.2"
              width="108"
              height="3.6"
              rx="1.8"
              fill={`url(#${uid}-rod-brass)`}
              stroke="#2b163e"
              strokeWidth="1.25"
            />
            {[40, 90, 140].map((px) => (
              <circle
                key={px}
                cx={px}
                cy="12"
                r="2.1"
                fill="#fff4c4"
                stroke="#2b163e"
                strokeWidth="1.1"
              />
            ))}
          </g>
        </svg>
      </div>

      {/* LEFT: Live Expressive Dedot Portrait inside a Sculpted Brass Locomotive Cab Window */}
      <div ref={cabRef} className="dlb-cab-medallion">
        {/* Miniature Red Cardboard Crown perched cleanly on top of the medallion rim */}
        <svg
          className="dlb-mini-crown"
          viewBox="0 0 34 18"
          width="32"
          height="17"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-crown-red`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff5b6f" />
              <stop offset="55%" stopColor="#d92b43" />
              <stop offset="100%" stopColor="#94152a" />
            </linearGradient>
          </defs>
          <path
            d="M4 15 L2.2 5.4 L10.2 9.4 L17 2.2 L23.8 9.4 L31.8 5.4 L30 15 Z"
            fill={`url(#${uid}-crown-red)`}
            stroke="#2b163e"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Cardboard corrugation notch lines */}
          <path
            d="M9 12.2 L10.2 10.6 M25 12.2 L23.8 10.6"
            stroke="rgba(255, 224, 178, 0.55)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Gold headband trim */}
          <rect
            x="4.2"
            y="12.6"
            width="25.6"
            height="3.4"
            rx="1.4"
            fill="#ffd452"
            stroke="#2b163e"
            strokeWidth="1.3"
          />
          {/* Center tiny star gem */}
          <circle cx="17" cy="9.2" r="2.1" fill="#fff6b8" stroke="#2b163e" strokeWidth="1.1" />
        </svg>

        {/* Outer reactive cab halo glow */}
        <div className="dlb-cab-halo" aria-hidden="true" />

        {/* Circular porthole housing the HiDPI live Canvas2D portrait */}
        <div className="dlb-porthole-window">
          <canvas
            ref={canvasRef}
            className="dlb-portrait-canvas"
            width={PORTRAIT_CSS_SIZE}
            height={PORTRAIT_CSS_SIZE}
            aria-label={`Ekspresi Dedot: ${mood.label}`}
          />
          <span className="dlb-porthole-vignette" aria-hidden="true" />
          <span className="dlb-porthole-glass" aria-hidden="true" />
        </div>

        {/* Sculpted Brass Cab Bezel with 8 tiny brass rivets */}
        <svg
          className="dlb-cab-bezel"
          viewBox="0 0 76 76"
          width="76"
          height="76"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bezel-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff4be" />
              <stop offset="30%" stopColor="#f5c042" />
              <stop offset="68%" stopColor="#c97f14" />
              <stop offset="100%" stopColor="#854b09" />
            </linearGradient>
          </defs>
          {/* Outer ink outline */}
          <circle cx="38" cy="38" r="36.2" fill="none" stroke="#2b163e" strokeWidth="3.2" />
          {/* Sculpted brass ring */}
          <circle
            cx="38"
            cy="38"
            r="34.2"
            fill="none"
            stroke={`url(#${uid}-bezel-brass)`}
            strokeWidth="4.6"
          />
          {/* Inner brass bevel highlight */}
          <circle
            cx="38"
            cy="38"
            r="31.8"
            fill="none"
            stroke="#2b163e"
            strokeWidth="1.6"
          />
          <circle
            cx="38"
            cy="38"
            r="35.6"
            fill="none"
            stroke="rgba(255, 250, 224, 0.56)"
            strokeWidth="0.9"
            strokeDasharray="36 188"
            strokeDashoffset="-16"
          />
          {/* 8 tiny brass rivets around the cab bezel */}
          {BEZEL_RIVET_ANGLES.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const rx = 38 + Math.cos(rad) * 34.2;
            const ry = 38 + Math.sin(rad) * 34.2;
            return (
              <g key={deg}>
                <circle
                  cx={rx}
                  cy={ry}
                  r="1.9"
                  fill="#ffe799"
                  stroke="#2b163e"
                  strokeWidth="0.95"
                />
                <circle cx={rx - 0.5} cy={ry - 0.5} r="0.55" fill="#ffffff" />
              </g>
            );
          })}
        </svg>

        {/* Tiny dynamic mood ribbon chip right below Dedot's chin */}
        <div className={`dlb-mood-ribbon tone-${mood.tone}`} aria-live="polite">
          <span>{mood.label}</span>
        </div>
      </div>
    </div>
  );
};

export const DedotOverchargeCrest: React.FC<{ active: boolean }> = ({ active }) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const reduceMotion = useReduceMotion();

  if (!active) return null;

  return (
    <div
      className={`doc-overcharge-crest${reduceMotion ? ' is-reduce-motion' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Buff aktif: 2 kali Panah Bintang"
    >
      {/* Left flared brass wing tip */}
      <svg
        className="doc-wing is-left"
        viewBox="0 0 28 24"
        width="26"
        height="22"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-wing-gold-l`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff6c4" />
            <stop offset="48%" stopColor="#f7c143" />
            <stop offset="100%" stopColor="#a8620c" />
          </linearGradient>
        </defs>
        <path
          d="M27 5 L2.5 2.5 L9 9 L4.5 12 L11.5 15 L8 19.5 L27 18.5 Z"
          fill={`url(#${uid}-wing-gold-l)`}
          stroke="#2b163e"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M25 8 L7.5 6.2 M25 12 L10.5 11.4 M25 15.8 L13.5 16"
          stroke="#fff6cc"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.78"
        />
      </svg>

      {/* Left glowing golden 2x crystal star medallion */}
      <div className="doc-star-medallion" aria-hidden="true">
        <svg
          className="doc-star-svg"
          viewBox="0 0 36 36"
          width="34"
          height="34"
        >
          <defs>
            <radialGradient id={`${uid}-star-core`} cx="40%" cy="35%" r="62%">
              <stop offset="0%" stopColor="#fffef2" />
              <stop offset="42%" stopColor="#ffe169" />
              <stop offset="82%" stopColor="#e59a1a" />
              <stop offset="100%" stopColor="#a85e08" />
            </radialGradient>
          </defs>
          {/* Outer faceted 8-point golden crystal star */}
          <path
            d="M18 1.5 L21.8 10.2 L30.8 7.4 L26.4 15.4 L34.5 18 L26.4 20.6 L30.8 28.6 L21.8 25.8 L18 34.5 L14.2 25.8 L5.2 28.6 L9.6 20.6 L1.5 18 L9.6 15.4 L5.2 7.4 L14.2 10.2 Z"
            fill={`url(#${uid}-star-core)`}
            stroke="#2b163e"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Inner jewel ring */}
          <circle
            cx="18"
            cy="18"
            r="10.2"
            fill="#ffdc66"
            stroke="#2b163e"
            strokeWidth="1.4"
          />
          <circle
            cx="18"
            cy="18"
            r="8.4"
            fill="none"
            stroke="#fffdf0"
            strokeWidth="1"
            opacity="0.85"
          />
        </svg>
        <span className="doc-star-mult">2×</span>
      </div>

      {/* Royal amethyst & burnished-gold enamel banner */}
      <div className="doc-enamel-banner">
        <span className="doc-banner-rivet is-tl" aria-hidden="true" />
        <span className="doc-banner-rivet is-tr" aria-hidden="true" />
        <span className="doc-banner-rivet is-bl" aria-hidden="true" />
        <span className="doc-banner-rivet is-br" aria-hidden="true" />
        <span className="doc-banner-text">2× PANAH BINTANG</span>
      </div>

      {/* Right flared brass wing tip */}
      <svg
        className="doc-wing is-right"
        viewBox="0 0 28 24"
        width="26"
        height="22"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-wing-gold-r`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff6c4" />
            <stop offset="48%" stopColor="#f7c143" />
            <stop offset="100%" stopColor="#a8620c" />
          </linearGradient>
        </defs>
        <path
          d="M1 5 L25.5 2.5 L19 9 L23.5 12 L16.5 15 L20 19.5 L1 18.5 Z"
          fill={`url(#${uid}-wing-gold-r)`}
          stroke="#2b163e"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M3 8 L20.5 6.2 M3 12 L17.5 11.4 M3 15.8 L14.5 16"
          stroke="#fff6cc"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.78"
        />
      </svg>
    </div>
  );
};
