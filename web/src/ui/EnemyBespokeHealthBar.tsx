import React, { useEffect, useRef, useState } from 'react';
import type { EnemyData } from '../types/game.ts';
import './enemy-bespoke-bars.css';

export interface EnemyBespokeHealthBarProps {
  enemy: EnemyData;
  currentError: number | null;
  epsilon: number;
  errRatio: number; // 0..1
  activeShield: number;
  isVictory: boolean;
  errorLabel: string;
}

interface BarDynamics {
  fillPct: number;
  trailPct: number;
  joltClass: string;
  shieldPct: number;
  epsLabel: string;
  readoutText: string;
  cleanName: string;
}

const VICTORY_LABEL = '\u2605 LEBUR \u00B7 KONVERGEN \u2605';

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.max(0, Math.min(1, val));
}

function formatEpsilon(eps: number): string {
  if (!Number.isFinite(eps)) return '0.001';
  if (eps < 0.0001) return eps.toExponential(0);
  return Number(eps.toFixed(5)).toString();
}

function stripPrefix(name: string): string {
  return name.replace(/^(ELITE|BOSS)\s*:\s*/i, '').trim() || name;
}

function useBarDynamics(props: EnemyBespokeHealthBarProps): BarDynamics {
  const { enemy, epsilon, errRatio, activeShield, isVictory, errorLabel } = props;
  const safeRatio = isVictory ? 0 : clamp01(errRatio);

  const [trailRatio, setTrailRatio] = useState<number>(safeRatio);
  const [hitJolt, setHitJolt] = useState<boolean>(false);
  const [joltParity, setJoltParity] = useState<boolean>(false);

  const prevRatioRef = useRef<number>(safeRatio);
  const prevEnemyRef = useRef<string>(enemy.enemy_id);
  const trailTimerRef = useRef<number | null>(null);
  const joltTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (trailTimerRef.current !== null) {
        window.clearTimeout(trailTimerRef.current);
        trailTimerRef.current = null;
      }
      if (joltTimerRef.current !== null) {
        window.clearTimeout(joltTimerRef.current);
        joltTimerRef.current = null;
      }
    };

    if (prevEnemyRef.current !== enemy.enemy_id) {
      clearTimers();
      prevEnemyRef.current = enemy.enemy_id;
      prevRatioRef.current = safeRatio;
      setTrailRatio(safeRatio);
      setHitJolt(false);
      return;
    }

    const prev = prevRatioRef.current;
    prevRatioRef.current = safeRatio;

    if (safeRatio < prev - 0.003) {
      // Hold previous high watermark briefly, then smoothly drain over 650ms in CSS
      setTrailRatio((curr) => Math.max(curr, prev));
      setHitJolt(true);
      setJoltParity((p) => !p);

      if (trailTimerRef.current !== null) {
        window.clearTimeout(trailTimerRef.current);
      }
      if (joltTimerRef.current !== null) {
        window.clearTimeout(joltTimerRef.current);
      }

      trailTimerRef.current = window.setTimeout(() => {
        setTrailRatio(safeRatio);
        trailTimerRef.current = null;
      }, 95);

      joltTimerRef.current = window.setTimeout(() => {
        setHitJolt(false);
        joltTimerRef.current = null;
      }, 400);
    } else if (safeRatio > prev + 0.003) {
      clearTimers();
      setTrailRatio(safeRatio);
      setHitJolt(false);
    }
  }, [enemy.enemy_id, safeRatio]);

  useEffect(() => {
    return () => {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (joltTimerRef.current !== null) window.clearTimeout(joltTimerRef.current);
    };
  }, []);

  const maxShield = Math.max(enemy.shield_strength ?? 0, activeShield, 1);
  const shieldPct =
    activeShield > 0 ? Math.max(5, Math.min(100, (activeShield / maxShield) * 100)) : 0;

  return {
    fillPct: safeRatio * 100,
    trailPct: Math.max(safeRatio, trailRatio) * 100,
    joltClass: hitJolt ? (joltParity ? 'is-hit-jolt is-hit-jolt-a' : 'is-hit-jolt is-hit-jolt-b') : '',
    shieldPct,
    epsLabel: formatEpsilon(epsilon),
    readoutText: isVictory ? VICTORY_LABEL : `GALAT ${errorLabel}`,
    cleanName: stripPrefix(enemy.name),
  };
}

interface BespokeBarInnerProps {
  props: EnemyBespokeHealthBarProps;
  dyn: BarDynamics;
}

/* ==========================================================================
   1. QUAD_SENTINEL · IRONBARK VEX (Evil Wooden Toy Train, Smaragdia)
   ========================================================================== */
const BarQuadSentinel: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;
  const caliperBPos = Math.max(15, Math.min(93, dyn.fillPct));

  return (
    <div
      className={`eb-rig eb-theme-quad ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Crooked Cast-Iron Smokestack + Rising Ember Soot + Brass Boiler Whistle */}
      <svg className="eb-quad-top-svg" viewBox="0 0 238 28" aria-hidden="true">
        <defs>
          <linearGradient id="eb-quad-stack" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#463a3e" />
            <stop offset="45%" stopColor="#261e22" />
            <stop offset="100%" stopColor="#140e12" />
          </linearGradient>
          <linearGradient id="eb-quad-brass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe082" />
            <stop offset="55%" stopColor="#d9932c" />
            <stop offset="100%" stopColor="#854c12" />
          </linearGradient>
        </defs>
        {/* Animated Soot Ember Puffs */}
        <g>
          <circle className="eb-quad-puff-1" cx="25" cy="2" r="4.5" fill="#2c1d24" stroke="#f0722c" strokeWidth="1" />
          <circle className="eb-quad-puff-2" cx="29" cy="1" r="3.6" fill="#3a2326" stroke="#ffad42" strokeWidth="0.9" />
          <circle className="eb-quad-puff-3" cx="22" cy="3" r="3.2" fill="#22161b" stroke="#e84a22" strokeWidth="0.9" />
        </g>
        {/* Crooked Smokestack */}
        <path
          d="M17 21 L14 6 L37 4 L32 21 Z"
          fill="url(#eb-quad-stack)"
          stroke="#150a08"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="13" y="4" width="25" height="4.2" rx="2" fill="url(#eb-quad-brass)" stroke="#150a08" strokeWidth="1.5" />
        <rect x="17" y="17.5" width="16" height="3.5" rx="1.2" fill="url(#eb-quad-brass)" stroke="#150a08" strokeWidth="1.3" />
        {/* Miniature Brass Steam Dome & Whistle */}
        <path d="M98 21 C98 11, 136 11, 136 21 Z" fill="url(#eb-quad-brass)" stroke="#1a0b07" strokeWidth="1.8" />
        <circle cx="117" cy="15.5" r="2.2" fill="#fff3c4" opacity="0.7" />
        <rect x="150" y="12" width="6" height="9" rx="2" fill="url(#eb-quad-brass)" stroke="#1a0b07" strokeWidth="1.4" />
        <path d="M150 14 L156 14" stroke="#1a0b07" strokeWidth="1.3" />
      </svg>

      {/* Main Oak Mahogany Timber Boiler Chassis */}
      <div className="eb-quad-chassis">
        {/* Corner Brass Rivets & Oak Grain Highlights */}
        <svg className="eb-quad-rivets-svg" viewBox="0 0 238 62" preserveAspectRatio="none" aria-hidden="true">
          <circle cx="7" cy="7" r="2.6" fill="#f3c158" stroke="#1a0a06" strokeWidth="1.2" />
          <circle cx="222" cy="7" r="2.6" fill="#f3c158" stroke="#1a0a06" strokeWidth="1.2" />
          <circle cx="7" cy="54" r="2.6" fill="#f3c158" stroke="#1a0a06" strokeWidth="1.2" />
          <circle cx="222" cy="54" r="2.6" fill="#f3c158" stroke="#1a0a06" strokeWidth="1.2" />
          <line x1="16" y1="3" x2="212" y2="3" stroke="rgba(255,212,140,0.28)" strokeWidth="1.2" />
        </svg>

        {/* Glowing Angry Brass Train-Headlamp on Right Nose */}
        <svg className="eb-quad-headlamp-svg" viewBox="0 0 24 36" aria-hidden="true">
          <defs>
            <radialGradient id="eb-quad-lamp-rad" cx="40%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#fff9cc" />
              <stop offset="48%" stopColor="#ffae2e" />
              <stop offset="100%" stopColor="#d63218" />
            </radialGradient>
          </defs>
          {/* Outer Pulsing Glow Beam */}
          <path
            className="eb-quad-lamp-glow"
            d="M15 9 L24 3 L24 33 L15 27 Z"
            fill="rgba(255, 174, 48, 0.34)"
          />
          {/* Brass Lamp Barrel */}
          <rect x="0" y="9" width="12" height="18" rx="3" fill="#b87624" stroke="#1a0a06" strokeWidth="1.8" />
          {/* Glowing Lens */}
          <ellipse cx="13" cy="18" rx="5.5" ry="8.5" fill="url(#eb-quad-lamp-rad)" stroke="#1a0a06" strokeWidth="1.8" />
          {/* Angry Slanted Iron Eyebrow Hood */}
          <path d="M5 8 L19 14 L18 17 L6 12 Z" fill="#2a1d1f" stroke="#140907" strokeWidth="1.3" />
          <circle cx="11.5" cy="18" r="1.8" fill="#ffffff" opacity="0.88" />
        </svg>

        {/* Fiery Coal-Ember Gauge + Sliding Wooden Caliper Pins [a] and [b] */}
        <div
          className="eb-gauge-well eb-quad-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-quad-well-clip">
            <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
            {isVictory ? (
              <div className="eb-victory-fill" />
            ) : (
              <div className="eb-fill eb-quad-fill" style={{ width: `${dyn.fillPct}%` }} />
            )}
            <div className="eb-readout-wrap">
              <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
                {dyn.readoutText}
              </span>
            </div>
          </div>

          {/* Sliding Wooden Caliper Pins [a] & [b] */}
          {!isVictory && (
            <>
              <div className="eb-quad-caliper eb-quad-caliper-a" aria-hidden="true">
                <span className="eb-quad-caliper-pin">a</span>
                <span className="eb-quad-caliper-stem" />
              </div>
              <div
                className="eb-quad-caliper eb-quad-caliper-b"
                style={{ left: `${caliperBPos}%` }}
                aria-hidden="true"
              >
                <span className="eb-quad-caliper-pin">b</span>
                <span className="eb-quad-caliper-stem" />
              </div>
            </>
          )}
        </div>

        {/* Integrated Wave-Shield Sub-Meter (if active) */}
        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        {/* Riveted Oak Nameplate */}
        <div className="eb-quad-subrow">
          <span className="eb-quad-name">{dyn.cleanName}</span>
          <span className="eb-quad-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>

      {/* Bottom Wooden Railway Ties & Cast-Iron Bogie Wheels */}
      <svg className="eb-quad-bogie-svg" viewBox="0 0 238 16" aria-hidden="true">
        {/* Iron Rail */}
        <rect x="10" y="10.5" width="218" height="2.6" rx="1.2" fill="#8b95a5" stroke="#180d0b" strokeWidth="1" />
        {/* Wooden Ties */}
        {[20, 44, 68, 92, 116, 140, 164, 188, 212].map((tx) => (
          <rect key={tx} x={tx} y="12.2" width="10" height="3.2" rx="1" fill="#6b341c" stroke="#1a0b07" strokeWidth="1" />
        ))}
        {/* 3 Spoked Bogie Wheels */}
        {[38, 118, 198].map((wx) => (
          <g key={wx} className="eb-quad-wheel">
            <circle cx={wx} cy="7.5" r="6.2" fill="#3a2d33" stroke="#150908" strokeWidth="1.6" />
            <circle cx={wx} cy="7.5" r="3.6" fill="#7c281c" stroke="#f0be58" strokeWidth="1.1" />
            <line x1={wx - 4.5} y1="7.5" x2={wx + 4.5} y2="7.5" stroke="#e4b04e" strokeWidth="1.1" />
            <line x1={wx} y1="3" x2={wx} y2="12" stroke="#e4b04e" strokeWidth="1.1" />
            <circle cx={wx} cy="7.5" r="1.5" fill="#ffe18c" />
          </g>
        ))}
      </svg>
    </div>
  );
};

/* ==========================================================================
   2. EXP_ROOT · JENDERAL VALEN (Wooden Nutcracker General, Smaragdia)
   ========================================================================== */
const BarExpRoot: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-exp ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Top Centerpiece: Sculpted Shako Helmet Crest + Carved White Handlebar Moustache */}
      <svg className="eb-exp-crest-svg" viewBox="0 0 112 34" aria-hidden="true">
        <defs>
          <linearGradient id="eb-exp-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1a6" />
            <stop offset="55%" stopColor="#e8ae38" />
            <stop offset="100%" stopColor="#945d14" />
          </linearGradient>
          <linearGradient id="eb-exp-shako" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#352546" />
            <stop offset="100%" stopColor="#140c20" />
          </linearGradient>
        </defs>
        {/* Crimson Plume Pom */}
        <g className="eb-exp-plume">
          <ellipse cx="56" cy="5.5" rx="6.5" ry="4.5" fill="#e6304c" stroke="#1f0a16" strokeWidth="1.5" />
          <circle cx="54" cy="4.2" r="1.6" fill="#ffadb8" />
        </g>
        {/* Tall Military Shako Crown */}
        <path
          d="M40 9 L72 9 L69 24 L43 24 Z"
          fill="url(#eb-exp-shako)"
          stroke="#1b0914"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Gold Shako Trim Band & Star */}
        <rect x="41" y="10" width="30" height="3" fill="url(#eb-exp-gold)" />
        <path d="M43 18 Q56 23 69 18" fill="none" stroke="#ffd870" strokeWidth="1.6" strokeDasharray="2 1.5" />
        <polygon points="56,12.5 57.6,15.8 61.2,16.2 58.4,18.4 59.2,21.6 56,19.8 52.8,21.6 53.6,18.4 50.8,16.2 54.4,15.8" fill="#ffe17d" stroke="#220c14" strokeWidth="0.9" />
        {/* Iconic Carved Snow-White Handlebar Moustache */}
        <path
          d="M56 24.5 C50 21, 36 22, 26 28.5 C23 30.5, 29 33, 36 30.5 C44 28, 51 28.5, 56 26.5 C61 28.5, 68 28, 76 30.5 C83 33, 89 30.5, 86 28.5 C76 22, 62 21, 56 24.5 Z"
          fill="#fffaf0"
          stroke="#210b16"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="56" cy="25.5" r="2" fill="#e8ae38" stroke="#210b16" strokeWidth="1" />
      </svg>

      {/* Left Flaring Golden Fringed Epaulette */}
      <svg className="eb-exp-epaulette eb-exp-epaulette-l" viewBox="0 0 24 36" aria-hidden="true">
        <defs>
          <linearGradient id="eb-exp-ep-l-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1a6" />
            <stop offset="55%" stopColor="#e8ae38" />
            <stop offset="100%" stopColor="#945d14" />
          </linearGradient>
        </defs>
        <path d="M22 4 C10 2, 2 7, 3 14 C4 18, 12 19, 22 17 Z" fill="url(#eb-exp-ep-l-gold)" stroke="#210a14" strokeWidth="1.7" />
        <path d="M19 7 C11 6, 6 9, 7 13" fill="none" stroke="#fff4c4" strokeWidth="1.3" />
        <g className="eb-exp-tassel-l">
          <line x1="6" y1="16" x2="4" y2="30" stroke="#ffd86e" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="10" y1="17" x2="8.5" y2="32" stroke="#e4a530" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="14" y1="17.5" x2="13.5" y2="31" stroke="#ffd86e" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="18" y1="17" x2="18.5" y2="29" stroke="#d48e1c" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>

      {/* Right Flaring Golden Fringed Epaulette */}
      <svg className="eb-exp-epaulette eb-exp-epaulette-r" viewBox="0 0 24 36" aria-hidden="true">
        <defs>
          <linearGradient id="eb-exp-ep-r-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1a6" />
            <stop offset="55%" stopColor="#e8ae38" />
            <stop offset="100%" stopColor="#945d14" />
          </linearGradient>
        </defs>
        <path d="M2 4 C14 2, 22 7, 21 14 C20 18, 12 19, 2 17 Z" fill="url(#eb-exp-ep-r-gold)" stroke="#210a14" strokeWidth="1.7" />
        <path d="M5 7 C13 6, 18 9, 17 13" fill="none" stroke="#fff4c4" strokeWidth="1.3" />
        <g className="eb-exp-tassel-r">
          <line x1="18" y1="16" x2="20" y2="30" stroke="#ffd86e" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="14" y1="17" x2="15.5" y2="32" stroke="#e4a530" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="10" y1="17.5" x2="10.5" y2="31" stroke="#ffd86e" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6" y1="17" x2="5.5" y2="29" stroke="#d48e1c" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>

      {/* Scarlet Ceremonial Tunic Frame */}
      <div className="eb-exp-tunic">
        {/* Brass Frog-Buttons & Snare-Drum Cords */}
        <svg className="eb-exp-braid-svg" viewBox="0 0 238 66" preserveAspectRatio="none" aria-hidden="true">
          {/* Left & Right Frog Buttons */}
          <line x1="4" y1="15" x2="11" y2="15" stroke="#ffd86e" strokeWidth="2" />
          <circle cx="7" cy="15" r="2.6" fill="#ffe17d" stroke="#260912" strokeWidth="1.1" />
          <line x1="4" y1="27" x2="11" y2="27" stroke="#ffd86e" strokeWidth="2" />
          <circle cx="7" cy="27" r="2.6" fill="#ffe17d" stroke="#260912" strokeWidth="1.1" />
          <line x1="227" y1="15" x2="234" y2="15" stroke="#ffd86e" strokeWidth="2" />
          <circle cx="231" cy="15" r="2.6" fill="#ffe17d" stroke="#260912" strokeWidth="1.1" />
          <line x1="227" y1="27" x2="234" y2="27" stroke="#ffd86e" strokeWidth="2" />
          <circle cx="231" cy="27" r="2.6" fill="#ffe17d" stroke="#260912" strokeWidth="1.1" />
          {/* Crossed Vertical Snare-Drum Cords along Bottom Rim */}
          <path d="M18 62 L32 54 L46 62 M192 62 L206 54 L220 62" fill="none" stroke="#ffd976" strokeWidth="1.5" opacity="0.85" />
          {/* Center Brass Belt Buckle */}
          <rect x="112" y="57" width="14" height="9" rx="2" fill="#f5c24c" stroke="#240812" strokeWidth="1.4" />
          <rect x="115" y="59.5" width="8" height="4" rx="1" fill="#2c0914" />
        </svg>

        <div
          className="eb-gauge-well eb-exp-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-exp-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-exp-subrow">
          <span className="eb-exp-name">{dyn.cleanName}</span>
          <span className="eb-exp-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   3. CUBIC_ANOMALY · ZEPHYRION IX (Origami Paper Airplane Baron, Heinos)
   ========================================================================== */
const BarCubicAnomaly: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;
  const dartLeft = Math.max(8, Math.min(95, dyn.fillPct));

  return (
    <div
      className={`eb-rig eb-theme-cubic ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Left Folded Origami Paper-Wing Flap with Realistic Shadow-Fold Triangles */}
      <svg className="eb-cubic-wing-svg eb-cubic-wing-l" viewBox="0 0 28 52" aria-hidden="true">
        <polygon points="27,6 1,22 25,31" fill="#fdf6e7" stroke="#18273c" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="27,18 6,25 25,31" fill="#d8cbb2" stroke="#18273c" strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="25,31 10,45 27,42" fill="#5e87a8" stroke="#18273c" strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="25" y1="12" x2="7" y2="23" stroke="#3bc8e6" strokeWidth="1.1" strokeDasharray="3 2" />
      </svg>

      {/* Right Folded Origami Paper-Wing Flap */}
      <svg className="eb-cubic-wing-svg eb-cubic-wing-r" viewBox="0 0 28 52" aria-hidden="true">
        <polygon points="1,6 27,22 3,31" fill="#fdf6e7" stroke="#18273c" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="1,18 22,25 3,31" fill="#d8cbb2" stroke="#18273c" strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="3,31 18,45 1,42" fill="#5e87a8" stroke="#18273c" strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="3" y1="12" x2="21" y2="23" stroke="#3bc8e6" strokeWidth="1.1" strokeDasharray="3 2" />
      </svg>

      {/* Architectural Origami Blueprint Body */}
      <div className="eb-cubic-body">
        {/* Cyan Blueprint Crease Dashes & Fold Triangles */}
        <svg className="eb-cubic-blueprint-svg" viewBox="0 0 238 64" preserveAspectRatio="none" aria-hidden="true">
          <line x1="8" y1="4" x2="230" y2="4" stroke="#6ce8ff" strokeWidth="1" strokeDasharray="5 4" opacity="0.55" />
          <line x1="12" y1="60" x2="226" y2="60" stroke="#6ce8ff" strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />
          <polygon points="0,0 16,0 0,14" fill="#f2e6cf" opacity="0.92" />
          <polygon points="238,64 222,64 238,50" fill="#e87964" opacity="0.88" />
        </svg>

        <div
          className="eb-gauge-well eb-cubic-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-cubic-well-clip">
            <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
            {isVictory ? (
              <div className="eb-victory-fill" />
            ) : (
              <div className="eb-fill eb-cubic-fill" style={{ width: `${dyn.fillPct}%` }} />
            )}
            <div className="eb-readout-wrap">
              <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
                {dyn.readoutText}
              </span>
            </div>
          </div>

          {/* Miniature Gliding Origami Dart-Plane at Fill Tip */}
          {!isVictory && (
            <svg
              className="eb-cubic-dart"
              style={{ left: `${dartLeft}%` }}
              viewBox="0 0 24 16"
              aria-hidden="true"
            >
              <polygon points="23,8 2,1 6,8" fill="#fffdf6" stroke="#142336" strokeWidth="1.4" strokeLinejoin="round" />
              <polygon points="23,8 6,8 4,15" fill="#d9cab2" stroke="#142336" strokeWidth="1.4" strokeLinejoin="round" />
              <polygon points="23,8 6,8 9,10.5" fill="#f06f5c" />
            </svg>
          )}
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-cubic-subrow">
          <span className="eb-cubic-name">{dyn.cleanName}</span>
          <span className="eb-cubic-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   4. HARMONIC_RESONATOR · MEKATRON KAEL (Clockwork Wind-Up Key Robot)
   ========================================================================== */
const BarHarmonicResonator: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-harmonic ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Twin Meshing Spinning Copper & Brass Gears (Top-Left Corner) */}
      <svg className="eb-harm-gears-svg" viewBox="0 0 44 36" aria-hidden="true">
        <defs>
          <linearGradient id="eb-harm-copper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffca84" />
            <stop offset="55%" stopColor="#d47636" />
            <stop offset="100%" stopColor="#7d3b14" />
          </linearGradient>
          <linearGradient id="eb-harm-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff1a6" />
            <stop offset="60%" stopColor="#dca02a" />
            <stop offset="100%" stopColor="#825312" />
          </linearGradient>
        </defs>
        {/* Larger Copper Gear A */}
        <g className="eb-harm-gear-a">
          <path
            d="M15 3 L18 3 L19 6.2 L22 7.4 L25 5.4 L27.2 7.6 L25.2 10.6 L26.4 13.6 L29.6 14.6 L29.6 17.6 L26.4 18.6 L25.2 21.6 L27.2 24.6 L25 26.8 L22 24.8 L19 26 L18 29.2 L15 29.2 L14 26 L11 24.8 L8 26.8 L5.8 24.6 L7.8 21.6 L6.6 18.6 L3.4 17.6 L3.4 14.6 L6.6 13.6 L7.8 10.6 L5.8 7.6 L8 5.4 L11 7.4 L14 6.2 Z"
            fill="url(#eb-harm-copper)"
            stroke="#141822"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="16.5" cy="16.1" r="4.8" fill="#182030" stroke="#141822" strokeWidth="1.4" />
          <circle cx="16.5" cy="16.1" r="1.8" fill="#ffd894" />
        </g>
        {/* Smaller Meshing Brass Gear B */}
        <g className="eb-harm-gear-b">
          <path
            d="M32 6 L34.2 6 L34.8 8.3 L37 9.2 L39 7.8 L40.5 9.3 L39.1 11.3 L40 13.5 L42.3 14.1 L42.3 16.3 L40 16.9 L39.1 19.1 L40.5 21.1 L39 22.6 L37 21.2 L34.8 22.1 L34.2 24.4 L32 24.4 L31.4 22.1 L29.2 21.2 L27.2 22.6 L25.7 21.1 L27.1 19.1 L26.2 16.9 L23.9 16.3 L23.9 14.1 L26.2 13.5 L27.1 11.3 L25.7 9.3 L27.2 7.8 L29.2 9.2 L31.4 8.3 Z"
            fill="url(#eb-harm-brass)"
            stroke="#141822"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="33.1" cy="15.2" r="3.2" fill="#182030" stroke="#141822" strokeWidth="1.2" />
          <circle cx="33.1" cy="15.2" r="1.2" fill="#fff2b4" />
        </g>
      </svg>

      {/* Giant Continuously-Spinning Brass Butterfly Wind-Up Key on Right Flank */}
      <svg className="eb-harm-windup-wrap" viewBox="0 0 28 44" aria-hidden="true">
        <defs>
          <linearGradient id="eb-harm-key-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff1a6" />
            <stop offset="60%" stopColor="#dca02a" />
            <stop offset="100%" stopColor="#825312" />
          </linearGradient>
        </defs>
        {/* Horizontal Axle Shaft */}
        <rect x="0" y="19" width="11" height="6" rx="2" fill="url(#eb-harm-key-brass)" stroke="#141822" strokeWidth="1.6" />
        <rect x="2" y="16" width="4" height="12" rx="1.5" fill="#b86c2d" stroke="#141822" strokeWidth="1.4" />
        {/* Spinning Butterfly Bow */}
        <g className="eb-harm-windup-blades">
          <path
            d="M10 19 C11 6, 25 4, 25 13 C25 19, 17 20, 12 22 C17 24, 25 25, 25 31 C25 40, 11 38, 10 25 Z"
            fill="url(#eb-harm-key-brass)"
            stroke="#141822"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="18.2" cy="13.2" rx="3.4" ry="3.2" fill="#141b29" stroke="#141822" strokeWidth="1.2" />
          <ellipse cx="18.2" cy="30.8" rx="3.4" ry="3.2" fill="#141b29" stroke="#141822" strokeWidth="1.2" />
          <path d="M13 10 Q18 7 22 10" fill="none" stroke="#fff9d6" strokeWidth="1.2" opacity="0.8" />
        </g>
      </svg>

      {/* Riveted Copper-Steel Automaton Casing */}
      <div className="eb-harm-casing">
        {/* Top LED Status Lamp & Rivet Strip */}
        <svg
          style={{ position: 'absolute', top: '-4px', right: '14px', width: '48px', height: '10px', overflow: 'visible', zIndex: 7 }}
          viewBox="0 0 48 10"
          aria-hidden="true"
        >
          <rect x="2" y="3" width="44" height="6" rx="2.5" fill="#2c3547" stroke="#121620" strokeWidth="1.3" />
          <circle className="eb-harm-led" cx="12" cy="6" r="2.2" fill="#4cf5ff" />
          <circle cx="24" cy="6" r="1.9" fill="#ffd05c" />
          <circle cx="36" cy="6" r="1.9" fill="#ff5a6e" />
        </svg>

        {/* Oscilloscope Error Gauge + Live Glowing SVG Sine-Wave Trace */}
        <div
          className="eb-gauge-well eb-harm-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-harm-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}

          {/* Live Animated Glowing SVG Sine-Wave Oscilloscope Trace */}
          <svg className="eb-harm-osc-svg" viewBox="0 0 214 23" preserveAspectRatio="none" aria-hidden="true">
            <g className="eb-harm-osc-wave">
              <path
                d="M0 11.5 Q7 2, 14 11.5 T28 11.5 T42 11.5 T56 11.5 T70 11.5 T84 11.5 T98 11.5 T112 11.5 T126 11.5 T140 11.5 T154 11.5 T168 11.5 T182 11.5 T196 11.5 T210 11.5 T224 11.5 T238 11.5 T252 11.5 T266 11.5 T280 11.5"
                fill="none"
                stroke="#64f8ff"
                strokeWidth="2"
                opacity="0.86"
              />
              <path
                d="M0 11.5 Q14 18, 28 11.5 T56 11.5 T84 11.5 T112 11.5 T140 11.5 T168 11.5 T196 11.5 T224 11.5 T252 11.5 T280 11.5"
                fill="none"
                stroke="#fff49a"
                strokeWidth="1.2"
                opacity="0.65"
              />
            </g>
          </svg>

          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {/* Dedicated 3-Frequency Electric-Cyan Harmonic Wave Shield Bar */}
        {activeShield > 0 && (
          <div className="eb-harm-shield">
            <div className="eb-harm-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <svg className="eb-harm-shield-wave-svg" viewBox="0 0 214 16" preserveAspectRatio="none" aria-hidden="true">
              <path
                className="eb-harm-shield-wave"
                d="M0 8 Q7 2, 14 8 T28 8 T42 8 T56 8 T70 8 T84 8 T98 8 T112 8 T126 8 T140 8 T154 8 T168 8 T182 8 T196 8 T210 8 T224 8 T238 8 T252 8 T266 8 T280 8"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.5"
                opacity="0.72"
              />
            </svg>
            <div className="eb-harm-shield-inner">
              <span className="eb-harm-freq-pips">1f·2f·3f</span>
              <span>Perisai {activeShield.toFixed(0)}</span>
            </div>
          </div>
        )}

        <div className="eb-harm-subrow">
          <span className="eb-harm-name">{dyn.cleanName}</span>
          <span className="eb-harm-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   5. TRIG_ROOT · EL SOLARIO (Dancing Terracotta Pot Cactus, Heinos)
   ========================================================================== */
const BarTrigRoot: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-trig ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Top Rim: Bobbing Coral-Pink & Yellow Cactus Blossom + Notched Emerald Cactus Spines */}
      <svg className="eb-trig-top-svg" viewBox="0 0 238 30" aria-hidden="true">
        <defs>
          <linearGradient id="eb-trig-cactus" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ad888" />
            <stop offset="65%" stopColor="#1e9c58" />
            <stop offset="100%" stopColor="#12683a" />
          </linearGradient>
        </defs>
        {/* 3 Notched Emerald Cactus Crest Lobes */}
        <path
          d="M58 24 C58 10, 74 10, 74 24 Z M92 24 C92 6, 118 6, 118 24 Z M136 24 C136 11, 154 11, 154 24 Z M172 24 C172 13, 188 13, 188 24 Z"
          fill="url(#eb-trig-cactus)"
          stroke="#19341e"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Rib Highlights & Tiny Cream Cactus Needles */}
        <path d="M105 9 L105 22 M66 13 L66 22 M145 14 L145 22" stroke="#98f5be" strokeWidth="1.1" opacity="0.65" />
        <path
          d="M64 11 L61 7 M70 11 L73 7 M98 10 L94 6 M105 7 L105 2.5 M112 10 L116 6 M145 11 L145 7 M180 13 L183 9"
          stroke="#fff6d4"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Adorable Bobbing Coral-Pink & Golden Cactus Flower on Top-Left */}
        <g className="eb-trig-flower">
          <ellipse cx="28" cy="14" rx="7" ry="4.2" transform="rotate(-35 28 14)" fill="#ff5d82" stroke="#2c0d18" strokeWidth="1.4" />
          <ellipse cx="42" cy="14" rx="7" ry="4.2" transform="rotate(35 42 14)" fill="#ff5d82" stroke="#2c0d18" strokeWidth="1.4" />
          <ellipse cx="35" cy="9" rx="5.5" ry="7" fill="#ff7896" stroke="#2c0d18" strokeWidth="1.4" />
          <ellipse cx="30" cy="19" rx="6" ry="3.8" fill="#ff8ca6" stroke="#2c0d18" strokeWidth="1.3" />
          <ellipse cx="40" cy="19" rx="6" ry="3.8" fill="#ff8ca6" stroke="#2c0d18" strokeWidth="1.3" />
          <circle cx="35" cy="15.5" r="4.6" fill="#ffd84d" stroke="#361a08" strokeWidth="1.4" />
          <circle cx="33.8" cy="14.2" r="1.4" fill="#fff9d4" />
        </g>
      </svg>

      {/* Spinning Golden Canyon Sun Medallion on Right Cheek */}
      <svg className="eb-trig-sun-svg" viewBox="0 0 30 30" aria-hidden="true">
        <defs>
          <radialGradient id="eb-trig-sun-grad" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fff8c4" />
            <stop offset="55%" stopColor="#ffc83b" />
            <stop offset="100%" stopColor="#d96b18" />
          </radialGradient>
        </defs>
        <g className="eb-trig-sun-spin">
          <polygon
            points="15,1 17.6,6.8 23.8,3.6 22.4,9.8 29,11.2 24.4,15.8 28.8,21.2 22.2,21.8 22.6,28.4 16.8,24.8 13.4,29.4 11.4,23.2 4.8,25.2 6.8,18.8 1,16.2 6.2,12.2 2.4,6.4 9,6.8 9.8,0.8"
            fill="url(#eb-trig-sun-grad)"
            stroke="#361408"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>
        <circle cx="15" cy="15" r="6.8" fill="url(#eb-trig-sun-grad)" stroke="#361408" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="3" fill="#fff7cc" opacity="0.72" />
      </svg>

      {/* Sun-Baked Terracotta Pot Frame with Painted Navajo Zigzag Trim */}
      <div className="eb-trig-pot">
        <svg className="eb-trig-zigzag-svg" viewBox="0 0 212 7" preserveAspectRatio="none" aria-hidden="true">
          <rect x="0" y="0" width="212" height="7" rx="2" fill="#3a1610" />
          <polyline
            points="0,5.5 10,1.5 20,5.5 30,1.5 40,5.5 50,1.5 60,5.5 70,1.5 80,5.5 90,1.5 100,5.5 110,1.5 120,5.5 130,1.5 140,5.5 150,1.5 160,5.5 170,1.5 180,5.5 190,1.5 200,5.5 212,1.5"
            fill="none"
            stroke="#fce7be"
            strokeWidth="1.7"
            strokeLinejoin="miter"
          />
          {[10, 30, 50, 70, 90, 110, 130, 150, 170, 190].map((cx) => (
            <circle key={cx} cx={cx} cy="5" r="1.2" fill="#46e0d4" />
          ))}
        </svg>

        <div
          className="eb-gauge-well eb-trig-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-trig-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-trig-subrow">
          <span className="eb-trig-name">{dyn.cleanName}</span>
          <span className="eb-trig-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   6. ELITE_FOURIER · ELITE: BARON GLACIUS (Snow Globe Snowman Lord, 248px)
   ========================================================================== */
const BarEliteFourier: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-fourier ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Frosted Crystal Glass Snow-Globe Arch + Drifting Snowflakes Inside */}
      <svg className="eb-fourier-dome-svg" viewBox="0 0 228 36" aria-hidden="true">
        <defs>
          <linearGradient id="eb-fourier-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(218, 247, 255, 0.56)" />
            <stop offset="65%" stopColor="rgba(96, 194, 248, 0.24)" />
            <stop offset="100%" stopColor="rgba(22, 68, 128, 0.45)" />
          </linearGradient>
        </defs>
        <path
          d="M12 28 C28 1, 200 1, 216 28 Z"
          fill="url(#eb-fourier-glass)"
          stroke="#bceeff"
          strokeWidth="2"
        />
        {/* Specular Curved Glass Highlight */}
        <path
          d="M36 22 C54 7, 108 5, 134 9"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Trapped Animated Snowflakes */}
        <circle className="eb-snow-1" cx="46" cy="14" r="2.1" fill="#ffffff" />
        <circle className="eb-snow-2" cx="76" cy="9" r="1.7" fill="#d8f6ff" />
        <circle className="eb-snow-3" cx="106" cy="12" r="2.3" fill="#ffffff" />
        <circle className="eb-snow-4" cx="134" cy="8" r="1.8" fill="#c8f2ff" />
        <circle className="eb-snow-5" cx="160" cy="13" r="2.1" fill="#ffffff" />
        <circle className="eb-snow-6" cx="184" cy="15" r="1.6" fill="#e0f8ff" />
        <circle className="eb-snow-7" cx="118" cy="16" r="1.5" fill="#ffffff" />
      </svg>

      {/* Glacial Crystal Housing */}
      <div className="eb-fourier-housing">
        <div
          className="eb-gauge-well eb-fourier-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-fourier-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {/* Shimmering 4-Harmonic Aurora Crystal Shield Bar */}
        {activeShield > 0 && (
          <div className="eb-fourier-aurora-shield">
            <div className="eb-fourier-aurora-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <div className="eb-fourier-aurora-inner">
              <span>1H·2H·3H·4H</span>
              <span>Perisai {activeShield.toFixed(0)}</span>
            </div>
          </div>
        )}

        {/* Sculpted Antique Bronze Snow-Globe Pedestal Base with ELITE Crest */}
        <div className="eb-fourier-pedestal">
          <span className="eb-fourier-elite-tag">ELITE</span>
          <span className="eb-fourier-name">{dyn.cleanName}</span>
          <span className="eb-fourier-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>

      {/* Glistening Hanging Crystal Icicles along Lower Corners */}
      <svg className="eb-fourier-icicles-svg" viewBox="0 0 248 16" aria-hidden="true">
        <defs>
          <linearGradient id="eb-icicle-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e8faff" />
            <stop offset="60%" stopColor="#7ad4ff" />
            <stop offset="100%" stopColor="#2a7ec2" />
          </linearGradient>
        </defs>
        <polygon points="8,1 16,1 12,15" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1.2" />
        <polygon points="18,1 24,1 21,11" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1.1" />
        <polygon points="27,1 32,1 29.5,8" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1" />
        <polygon points="216,1 221,1 218.5,8" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1" />
        <polygon points="224,1 230,1 227,11" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1.1" />
        <polygon points="232,1 240,1 236,15" fill="url(#eb-icicle-grad)" stroke="#11345c" strokeWidth="1.2" />
      </svg>
    </div>
  );
};

/* ==========================================================================
   7. ODE_SWARM · SORAIA VOSH (Nested Russian Matryoshka Queen, Elponcho)
   ========================================================================== */
const BarOdeSwarm: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-ode ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* 3 Cascading Matryoshka Doll Silhouettes Stepping Down (ODE Decay!) */}
      <svg className="eb-ode-dolls-svg" viewBox="0 0 238 34" aria-hidden="true">
        {/* Exponential Decay Dotted Arc Connecting the 3 Dolls */}
        <path
          d="M90 12 Q122 14, 152 22"
          fill="none"
          stroke="#ffd976"
          strokeWidth="1.4"
          strokeDasharray="2.5 2.5"
          opacity="0.78"
        />
        {/* Doll 1: Queen (Largest) */}
        <g className="eb-ode-doll-1">
          <path
            d="M84 26 C77 26, 76 16, 80 12 C79 6, 83 2, 89 2 C95 2, 99 6, 98 12 C102 16, 101 26, 94 26 Z"
            fill="#d9223a"
            stroke="#24070f"
            strokeWidth="1.7"
          />
          <circle cx="89" cy="9.5" r="4.4" fill="#ffe7cc" stroke="#24070f" strokeWidth="1.1" />
          <circle cx="87.4" cy="9.4" r="0.8" fill="#24070f" />
          <circle cx="90.6" cy="9.4" r="0.8" fill="#24070f" />
          <ellipse cx="89" cy="19.5" rx="5.5" ry="4.5" fill="#ffd25c" stroke="#24070f" strokeWidth="1" />
          <circle cx="89" cy="19.5" r="1.8" fill="#d9223a" />
        </g>
        {/* Doll 2: Middle Sister */}
        <g className="eb-ode-doll-2">
          <path
            d="M119 26 C114 26, 113 18, 116 15 C115.5 10.5, 118.5 7.5, 123 7.5 C127.5 7.5, 130.5 10.5, 130 15 C133 18, 132 26, 127 26 Z"
            fill="#e64e2a"
            stroke="#24070f"
            strokeWidth="1.6"
          />
          <circle cx="123" cy="13.2" r="3.4" fill="#ffe7cc" stroke="#24070f" strokeWidth="1" />
          <ellipse cx="123" cy="21" rx="4.2" ry="3.3" fill="#ffcf56" stroke="#24070f" strokeWidth="0.9" />
        </g>
        {/* Doll 3: Tiny Baby Doll */}
        <g className="eb-ode-doll-3">
          <path
            d="M148 26 C144.5 26, 144 20.5, 146 18.2 C145.5 15, 147.8 13, 151 13 C154.2 13, 156.5 15, 156 18.2 C158 20.5, 157.5 26, 154 26 Z"
            fill="#f29c2b"
            stroke="#24070f"
            strokeWidth="1.5"
          />
          <circle cx="151" cy="17.2" r="2.4" fill="#ffe7cc" stroke="#24070f" strokeWidth="0.9" />
          <circle cx="151" cy="22.4" r="2.2" fill="#d9223a" />
        </g>
      </svg>

      {/* Ornate Lacquered Crimson-and-Gold Babushka Scalloped Frame */}
      <div className="eb-ode-casket">
        {/* Painted Golden Floral Filigree Curls & Braided Headscarf Trim */}
        <svg className="eb-ode-filigree-svg" viewBox="0 0 246 72" preserveAspectRatio="none" aria-hidden="true">
          {/* Corner Golden Khokhloma Curls */}
          <path d="M10 16 C4 12, 5 4, 14 5 C19 6, 19 12, 14 12" fill="none" stroke="#ffd86e" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M236 16 C242 12, 241 4, 232 5 C227 6, 227 12, 232 12" fill="none" stroke="#ffd86e" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="11" cy="58" r="2.6" fill="#ffd86e" stroke="#2a0710" strokeWidth="1" />
          <circle cx="235" cy="58" r="2.6" fill="#ffd86e" stroke="#2a0710" strokeWidth="1" />
          {/* Braided Headscarf Bottom Scallop Trim */}
          <path
            d="M20 68 Q32 73 44 68 T68 68 T92 68 T116 68 T140 68 T164 68 T188 68 T212 68 T226 68"
            fill="none"
            stroke="#f7c858"
            strokeWidth="2.1"
          />
        </svg>

        <div
          className="eb-gauge-well eb-ode-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-ode-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-ode-subrow">
          <span className="eb-ode-name">{dyn.cleanName}</span>
          <span className="eb-ode-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   8. QUARTIC_ROOT · POLYGRA HEX (7-Piece Shapeshifting Tangram Architect)
   ========================================================================== */
const BarQuarticRoot: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-quartic ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* 7 Hovering Interlocking Colorful Tangram Tiles */}
      <svg className="eb-quartic-tiles-svg" viewBox="0 0 266 88" aria-hidden="true">
        {/* 1. Crimson Large Triangle (Top-Left) */}
        <polygon className="eb-tan-tl" points="4,22 28,6 22,30" fill="#e63b54" stroke="#151226" strokeWidth="1.8" strokeLinejoin="round" />
        {/* 2. Amber Parallelogram (Top-Right) */}
        <polygon className="eb-tan-tr" points="236,10 256,6 262,20 242,24" fill="#f7a824" stroke="#151226" strokeWidth="1.8" strokeLinejoin="round" />
        {/* 3. Cobalt Diamond (Bottom-Left) */}
        <polygon className="eb-tan-bl" points="16,58 26,68 16,78 6,68" fill="#2e82f6" stroke="#151226" strokeWidth="1.8" strokeLinejoin="round" />
        {/* 4. Emerald Square (Bottom-Right) */}
        <polygon className="eb-tan-br" points="242,58 258,58 258,74 242,74" fill="#1fc48c" stroke="#151226" strokeWidth="1.8" strokeLinejoin="round" />
        {/* 5, 6, 7. Top Center Interlocking Crown Triad (Violet, Coral, Teal Triangles) */}
        <g className="eb-tan-top">
          <polygon points="118,18 133,2 148,18" fill="#9254ee" stroke="#151226" strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="103,18 117,8 118,18" fill="#ff6b5c" stroke="#151226" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="148,18 149,8 163,18" fill="#20c0cf" stroke="#151226" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </svg>

      {/* Sharp Faceted Geometric Mosaic Frame */}
      <div className="eb-quartic-frame">
        <svg className="eb-quartic-border-svg" viewBox="0 0 238 66" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            points="10,1.5 228,1.5 236.5,10 236.5,56 228,64.5 10,64.5 1.5,56 1.5,10"
            fill="none"
            stroke="#f5c962"
            strokeWidth="2.2"
          />
        </svg>

        <div
          className="eb-gauge-well eb-quartic-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-quartic-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-quartic-subrow">
          <span className="eb-quartic-name">{dyn.cleanName}</span>
          <span className="eb-quartic-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   9. ELITE_ODE · ELITE: LAKSAMANA KORAL (Putt-Putt Steam Tin Boat, 248px)
   ========================================================================== */
const BarEliteOde: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-elite-ode ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Dual Mini Steaming Brass Chimneys Puffing Tiny Bubbles */}
      <svg className="eb-boat-chimneys-svg" viewBox="0 0 248 32" aria-hidden="true">
        <defs>
          <linearGradient id="eb-boat-brass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffe694" />
            <stop offset="55%" stopColor="#d99a32" />
            <stop offset="100%" stopColor="#8a5614" />
          </linearGradient>
        </defs>
        {/* Rising Tiny Steam Bubbles */}
        <circle className="eb-boat-bub-1" cx="76" cy="5" r="3" fill="rgba(220,252,255,0.75)" stroke="#7ceeff" strokeWidth="1" />
        <circle className="eb-boat-bub-2" cx="82" cy="4" r="2.2" fill="rgba(255,255,255,0.85)" stroke="#7ceeff" strokeWidth="0.9" />
        <circle className="eb-boat-bub-3" cx="166" cy="5" r="3" fill="rgba(220,252,255,0.75)" stroke="#7ceeff" strokeWidth="1" />
        <circle className="eb-boat-bub-4" cx="172" cy="4" r="2.2" fill="rgba(255,255,255,0.85)" stroke="#7ceeff" strokeWidth="0.9" />
        {/* Left Chimney */}
        <rect x="70" y="9" width="16" height="17" rx="2" fill="url(#eb-boat-brass)" stroke="#0d1b30" strokeWidth="1.7" />
        <rect x="70" y="14" width="16" height="4" fill="#d9463e" stroke="#0d1b30" strokeWidth="1" />
        <rect x="68" y="7" width="20" height="3.6" rx="1.5" fill="#183a64" stroke="#0d1b30" strokeWidth="1.3" />
        {/* Right Chimney */}
        <rect x="162" y="9" width="16" height="17" rx="2" fill="url(#eb-boat-brass)" stroke="#0d1b30" strokeWidth="1.7" />
        <rect x="162" y="14" width="16" height="4" fill="#d9463e" stroke="#0d1b30" strokeWidth="1" />
        <rect x="160" y="7" width="20" height="3.6" rx="1.5" fill="#183a64" stroke="#0d1b30" strokeWidth="1.3" />
        {/* Center Admiral Brass Compass Star */}
        <polygon points="124,9 126.5,14.5 132.5,15.2 128,19 129.4,24.5 124,21.5 118.6,24.5 120,19 115.5,15.2 121.5,14.5" fill="#ffd968" stroke="#0d1b30" strokeWidth="1.3" />
      </svg>

      {/* Miniature Brass Anchor on Left Bow */}
      <svg className="eb-boat-anchor-svg" viewBox="0 0 24 36" aria-hidden="true">
        <g className="eb-boat-anchor-body">
          <circle cx="12" cy="5" r="3" fill="none" stroke="#ffd86b" strokeWidth="2.2" />
          <line x1="12" y1="8" x2="12" y2="29" stroke="#e4a836" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="6" y1="13" x2="18" y2="13" stroke="#ffd86b" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M4 22 C4 30, 20 30, 20 22" fill="none" stroke="#f0bb48" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="2,22 6,19 6,25" fill="#ffd86b" />
          <polygon points="22,22 18,19 18,25" fill="#ffd86b" />
        </g>
      </svg>

      {/* Gently Rotating Brass Ship's Helm Wheel on Right Stern */}
      <svg className="eb-boat-helm-svg" viewBox="0 0 30 30" aria-hidden="true">
        <g className="eb-boat-helm-wheel">
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="15"
              y1="2"
              x2="15"
              y2="28"
              transform={`rotate(${deg} 15 15)`}
              stroke="#ffd468"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
          <circle cx="15" cy="15" r="8.8" fill="none" stroke="#c98424" strokeWidth="3.2" />
          <circle cx="15" cy="15" r="8.8" fill="none" stroke="#122138" strokeWidth="1" />
          <circle cx="15" cy="15" r="3.4" fill="#ffe28c" stroke="#122138" strokeWidth="1.4" />
        </g>
      </svg>

      {/* Painted Maritime Navy, Cream & Coral Tin Hull Bezel */}
      <div className="eb-boat-hull">
        <div
          className="eb-gauge-well eb-boat-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-boat-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-boat-subrow">
          <span className="eb-boat-elite-pill">ELITE</span>
          <span className="eb-boat-name">{dyn.cleanName}</span>
          <span className="eb-boat-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>

      {/* Animated Scalloped Turquoise Lagoon Wave Crest & Miniature Pink Coral Sprigs */}
      <svg className="eb-boat-waves-svg" viewBox="0 0 256 18" aria-hidden="true">
        {/* Miniature Pink Coral Sprigs at Left & Right Corners */}
        <path
          d="M12 14 L12 6 M12 10 L7 6 M12 9 L17 5"
          fill="none"
          stroke="#ff789c"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M244 14 L244 6 M244 10 L239 6 M244 9 L249 5"
          fill="none"
          stroke="#ff789c"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Animated Scalloped Lagoon Waves */}
        <g className="eb-boat-wave-strip">
          <path
            d="M18 11 Q26 4 34 11 T50 11 T66 11 T82 11 T98 11 T114 11 T130 11 T146 11 T162 11 T178 11 T194 11 T210 11 T226 11 T238 11 L238 16 L18 16 Z"
            fill="#27d2d4"
            stroke="#0b243c"
            strokeWidth="1.5"
          />
          <path
            d="M24 11 Q32 6 40 11 T56 11 T72 11 T88 11 T104 11 T120 11 T136 11 T152 11 T168 11 T184 11 T200 11 T216 11 T232 11"
            fill="none"
            stroke="#d8ffff"
            strokeWidth="1.4"
            opacity="0.82"
          />
        </g>
      </svg>
    </div>
  );
};

/* ==========================================================================
   10. ELITE_CUBIC_STEEP · ELITE: LADY NOCTURNE (Music-Box Ballerina, 248px)
   ========================================================================== */
const BarEliteCubicSteep: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-nocturne ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Top Rim: Glowing Golden Crescent Moon & Floating Drifting Eighth-Notes */}
      <svg className="eb-noc-top-svg" viewBox="0 0 248 36" aria-hidden="true">
        <defs>
          <linearGradient id="eb-noc-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff6c4" />
            <stop offset="55%" stopColor="#f2c45a" />
            <stop offset="100%" stopColor="#a8701c" />
          </linearGradient>
        </defs>
        {/* Baroque Filigree Crest Arch */}
        <path
          d="M84 28 C96 15, 152 15, 164 28"
          fill="#2d0f40"
          stroke="#f0c464"
          strokeWidth="1.8"
        />
        {/* Glowing Golden Crescent Moon */}
        <g className="eb-noc-moon">
          <path
            d="M128 4 C119 5, 114 14, 119 22 C123 27, 132 27, 136 22 C130 23, 125 19, 125 13 C125 9, 126.5 6, 128 4 Z"
            fill="url(#eb-noc-gold)"
            stroke="#240826"
            strokeWidth="1.4"
          />
          <circle cx="132" cy="11" r="1.4" fill="#fff8d4" />
        </g>
        {/* Floating Drifting Eighth-Notes */}
        <g className="eb-noc-note-1">
          <ellipse cx="64" cy="19" rx="3.2" ry="2.3" transform="rotate(-18 64 19)" fill="#ffd87a" stroke="#220726" strokeWidth="1" />
          <path d="M66.8 18 L66.8 7 L73 10" fill="none" stroke="#ffd87a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g className="eb-noc-note-2">
          <ellipse cx="176" cy="18" rx="3.2" ry="2.3" transform="rotate(-18 176 18)" fill="#ff96cc" stroke="#220726" strokeWidth="1" />
          <path d="M178.8 17 L178.8 6 L185 9" fill="none" stroke="#ff96cc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g className="eb-noc-note-3">
          <ellipse cx="196" cy="23" rx="2.6" ry="1.9" transform="rotate(-18 196 23)" fill="#ffe49e" stroke="#220726" strokeWidth="0.9" />
          <path d="M198.2 22 L198.2 13 L203 15.5" fill="none" stroke="#ffe49e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>

      {/* Miniature Brass Music-Box Pinned Cylinder Drum Turning on Left */}
      <svg className="eb-noc-drum-svg" viewBox="0 0 22 38" aria-hidden="true">
        <defs>
          <clipPath id="eb-noc-drum-clip">
            <rect x="4" y="5" width="13" height="28" rx="3" />
          </clipPath>
          <linearGradient id="eb-noc-brass-cyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#945e16" />
            <stop offset="45%" stopColor="#ffe896" />
            <stop offset="100%" stopColor="#a66b1c" />
          </linearGradient>
        </defs>
        {/* Top & Bottom Cradle Brackets */}
        <rect x="8" y="1" width="6" height="4" rx="1" fill="#e5b854" stroke="#180522" strokeWidth="1.2" />
        <rect x="8" y="33" width="6" height="4" rx="1" fill="#e5b854" stroke="#180522" strokeWidth="1.2" />
        {/* Brass Drum Body */}
        <rect x="4" y="5" width="13" height="28" rx="3" fill="url(#eb-noc-brass-cyl)" stroke="#180522" strokeWidth="1.6" />
        {/* Animated Rolling Brass Melody Pins */}
        <g clipPath="url(#eb-noc-drum-clip)">
          <g className="eb-noc-pins">
            <circle cx="8" cy="2" r="1.2" fill="#2c0b2e" />
            <circle cx="13" cy="5" r="1.2" fill="#2c0b2e" />
            <circle cx="9.5" cy="9" r="1.2" fill="#2c0b2e" />
            <circle cx="14" cy="12" r="1.2" fill="#2c0b2e" />
            <circle cx="7.5" cy="16" r="1.2" fill="#2c0b2e" />
            <circle cx="12.5" cy="19" r="1.2" fill="#2c0b2e" />
            <circle cx="9" cy="23" r="1.2" fill="#2c0b2e" />
            <circle cx="14" cy="26" r="1.2" fill="#2c0b2e" />
            <circle cx="8" cy="30" r="1.2" fill="#2c0b2e" />
          </g>
        </g>
      </svg>

      {/* Velvet Deep-Plum Baroque Music-Box Jewelry Casket Frame */}
      <div className="eb-noc-casket">
        {/* Gilded Filigree Scrollwork Corners */}
        <svg className="eb-noc-scrollwork-svg" viewBox="0 0 256 72" preserveAspectRatio="none" aria-hidden="true">
          <path d="M12 16 C4 12, 5 4, 16 5 M244 16 C252 12, 251 4, 240 5 M12 56 C4 60, 5 68, 16 67 M244 56 C252 60, 251 68, 240 67" fill="none" stroke="#f7cf74" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="5.5" r="2.1" fill="#fff2b8" />
          <circle cx="240" cy="5.5" r="2.1" fill="#fff2b8" />
          <circle cx="16" cy="66.5" r="2.1" fill="#fff2b8" />
          <circle cx="240" cy="66.5" r="2.1" fill="#fff2b8" />
        </svg>

        <div
          className="eb-gauge-well eb-noc-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-noc-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}
          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        <div className="eb-noc-subrow">
          <span className="eb-noc-elite-gem">ELITE</span>
          <span className="eb-noc-name">{dyn.cleanName}</span>
          <span className="eb-noc-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   11. OPTIMIZATION_BOSS · BOSS: KONDUKTOR ASTRO-POM (274px Celestial Crest)
   ========================================================================== */
const BarOptimizationBoss: React.FC<BespokeBarInnerProps> = ({ props, dyn }) => {
  const { activeShield, isVictory } = props;

  return (
    <div
      className={`eb-rig eb-theme-boss ${dyn.joltClass} ${isVictory ? 'is-victory' : ''}`}
    >
      {/* Top Centerpiece: Pulsing Golden Zodiac Rings + Conductor Hat & 8-Point Star Crown */}
      <svg className="eb-boss-crest-svg" viewBox="0 0 156 44" aria-hidden="true">
        <defs>
          <linearGradient id="eb-boss-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7c4" />
            <stop offset="50%" stopColor="#f2bf48" />
            <stop offset="100%" stopColor="#9c6216" />
          </linearGradient>
          <linearGradient id="eb-boss-hat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4c2085" />
            <stop offset="100%" stopColor="#1b0936" />
          </linearGradient>
        </defs>
        {/* Concentric Rotating Golden Zodiac Astrolabe Rings */}
        <g className="eb-boss-ring-outer">
          <circle cx="78" cy="24" r="20" fill="none" stroke="#ffd870" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.78" />
          <circle cx="78" cy="4" r="2" fill="#ffe694" />
          <circle cx="98" cy="24" r="2" fill="#ffe694" />
          <circle cx="58" cy="24" r="2" fill="#ffe694" />
        </g>
        <g className="eb-boss-ring-inner">
          <circle cx="78" cy="24" r="14.5" fill="none" stroke="#c88eff" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.82" />
        </g>
        {/* Golden Conductor Hat Silhouette */}
        <path
          d="M52 24 L56 11 C64 8, 92 8, 100 11 L104 24 Z"
          fill="url(#eb-boss-hat)"
          stroke="#ffd56b"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Hat Band & Visor */}
        <rect x="54" y="21" width="48" height="4.2" rx="1.5" fill="url(#eb-boss-gold)" stroke="#1a0830" strokeWidth="1.2" />
        <path d="M47 26 Q78 33 109 26 L104 24 L52 24 Z" fill="#18072e" stroke="#f2c456" strokeWidth="1.4" />
        {/* Radiant 8-Point Celestial Star Crown Centerpiece */}
        <g className="eb-boss-crown-star">
          <polygon
            points="78,2 80.6,10.5 88.5,7 84.2,14.5 92.5,17 84.2,19.5 88.5,26.5 80.6,23 78,31.5 75.4,23 67.5,26.5 71.8,19.5 63.5,17 71.8,14.5 67.5,7 75.4,10.5"
            fill="url(#eb-boss-gold)"
            stroke="#1e0936"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="78" cy="17" r="3" fill="#ffffff" />
        </g>
      </svg>

      {/* Left Sweeping Starry Constellation Wing */}
      <svg className="eb-boss-wing-svg eb-boss-wing-l" viewBox="0 0 34 58" aria-hidden="true">
        <path
          d="M33 12 C20 6, 6 12, 2 22 C8 25, 13 24, 18 23 C11 29, 5 35, 8 44 C15 44, 23 39, 33 34 Z"
          fill="#220c42"
          stroke="#f2c254"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Connected Constellation Lines */}
        <polyline points="8,20 19,17 14,34 25,29" fill="none" stroke="#9be4ff" strokeWidth="1.1" opacity="0.82" />
        <circle className="eb-boss-node-1" cx="8" cy="20" r="2.2" fill="#fff3b0" />
        <circle className="eb-boss-node-2" cx="19" cy="17" r="2.1" fill="#82eeff" />
        <circle className="eb-boss-node-3" cx="14" cy="34" r="2.2" fill="#ffd86e" />
        <circle className="eb-boss-node-4" cx="25" cy="29" r="1.9" fill="#ff9ee0" />
      </svg>

      {/* Right Sweeping Starry Constellation Wing */}
      <svg className="eb-boss-wing-svg eb-boss-wing-r" viewBox="0 0 34 58" aria-hidden="true">
        <path
          d="M1 12 C14 6, 28 12, 32 22 C26 25, 21 24, 16 23 C23 29, 29 35, 26 44 C19 44, 11 39, 1 34 Z"
          fill="#220c42"
          stroke="#f2c254"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polyline points="26,20 15,17 20,34 9,29" fill="none" stroke="#9be4ff" strokeWidth="1.1" opacity="0.82" />
        <circle className="eb-boss-node-2" cx="26" cy="20" r="2.2" fill="#fff3b0" />
        <circle className="eb-boss-node-3" cx="15" cy="17" r="2.1" fill="#82eeff" />
        <circle className="eb-boss-node-4" cx="20" cy="34" r="2.2" fill="#ffd86e" />
        <circle className="eb-boss-node-1" cx="9" cy="29" r="1.9" fill="#ff9ee0" />
      </svg>

      {/* Obsidian-Amethyst & Burnished-Gold Royal Boss Chassis */}
      <div className="eb-boss-chassis">
        <div
          className="eb-gauge-well eb-boss-well"
          role="progressbar"
          aria-valuenow={Math.round(dyn.fillPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="eb-drain-trail" style={{ width: `${dyn.trailPct}%` }} />
          {isVictory ? (
            <div className="eb-victory-fill" />
          ) : (
            <div className="eb-fill eb-boss-fill" style={{ width: `${dyn.fillPct}%` }} />
          )}

          {/* Shimmering Dual-Valley Optimization Curve Gleam (Global Min vs Local Min) */}
          <svg className="eb-boss-valley-svg" viewBox="0 0 248 24" preserveAspectRatio="none" aria-hidden="true">
            <path
              className="eb-boss-valley-gleam"
              d="M6 5 C28 5, 42 21, 74 21 C104 21, 114 9, 134 9 C154 9, 168 17, 192 17 C216 17, 226 5, 242 5"
              fill="none"
              stroke="#fff4b8"
              strokeWidth="1.5"
              strokeDasharray="4 2"
            />
            <circle cx="74" cy="20.5" r="2.2" fill="#7cffcb" />
            <circle cx="192" cy="16.5" r="2" fill="#ff7c94" />
          </svg>

          <div className="eb-readout-wrap">
            <span className={`eb-readout-pill ${isVictory ? 'is-victory' : ''}`}>
              {dyn.readoutText}
            </span>
          </div>
        </div>

        {activeShield > 0 && (
          <div className="eb-shield-row">
            <div className="eb-shield-fill" style={{ width: `${dyn.shieldPct}%` }} />
            <span className="eb-shield-label">Perisai {activeShield.toFixed(0)}</span>
          </div>
        )}

        {/* Regal KONDUKTOR ASTRO-POM Plaque */}
        <div className="eb-boss-plaque">
          <span className="eb-boss-title">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <polygon points="6,0.5 7.4,4.2 11.4,4.6 8.3,7.2 9.2,11.2 6,9.1 2.8,11.2 3.7,7.2 0.6,4.6 4.6,4.2" fill="#ffd968" />
            </svg>
            <span>KONDUKTOR ASTRO-POM</span>
          </span>
          <span className="eb-boss-target">Target &lt; {dyn.epsLabel}</span>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   MAIN EXPORTED DISPATCHER COMPONENT
   ========================================================================== */

function getSizeClass(enemy: EnemyData): string {
  if (enemy.enemy_id === 'optimization_boss' || enemy.is_boss) {
    return 'eb-size-boss';
  }
  if (
    enemy.enemy_id === 'elite_fourier' ||
    enemy.enemy_id === 'elite_ode' ||
    enemy.enemy_id === 'elite_cubic_steep' ||
    enemy.is_elite
  ) {
    return 'eb-size-elite';
  }
  return 'eb-size-regular';
}

export const EnemyBespokeHealthBar: React.FC<EnemyBespokeHealthBarProps> = (props) => {
  const { enemy, currentError, activeShield, isVictory, errorLabel } = props;
  const dyn = useBarDynamics(props);
  const sizeClass = getSizeClass(enemy);

  const ariaSummary = isVictory
    ? `${dyn.cleanName}: Konvergen dan lebur`
    : `${dyn.cleanName}: Galat ${errorLabel}, target kurang dari ${dyn.epsLabel}${
        activeShield > 0 ? `, perisai ${activeShield.toFixed(0)}` : ''
      }`;

  const renderBespokeBar = () => {
    switch (enemy.enemy_id) {
      case 'quad_sentinel':
        return <BarQuadSentinel props={props} dyn={dyn} />;
      case 'exp_root':
        return <BarExpRoot props={props} dyn={dyn} />;
      case 'cubic_anomaly':
        return <BarCubicAnomaly props={props} dyn={dyn} />;
      case 'harmonic_resonator':
        return <BarHarmonicResonator props={props} dyn={dyn} />;
      case 'trig_root':
        return <BarTrigRoot props={props} dyn={dyn} />;
      case 'elite_fourier':
        return <BarEliteFourier props={props} dyn={dyn} />;
      case 'ode_swarm':
        return <BarOdeSwarm props={props} dyn={dyn} />;
      case 'quartic_root':
        return <BarQuarticRoot props={props} dyn={dyn} />;
      case 'elite_ode':
        return <BarEliteOde props={props} dyn={dyn} />;
      case 'elite_cubic_steep':
        return <BarEliteCubicSteep props={props} dyn={dyn} />;
      case 'optimization_boss':
        return <BarOptimizationBoss props={props} dyn={dyn} />;
      default:
        return <BarQuadSentinel props={props} dyn={dyn} />;
    }
  };

  return (
    <div
      className={`eb-root ${sizeClass}`}
      role="region"
      aria-label={ariaSummary}
      data-enemy-id={enemy.enemy_id}
      data-current-error={currentError !== null && Number.isFinite(currentError) ? currentError : 'inf'}
    >
      {renderBespokeBar()}
    </div>
  );
};
