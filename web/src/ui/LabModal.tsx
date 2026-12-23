import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { ExperimentConfigData } from '../types/game.ts';
import './storybook-controls.css';
import './lab-workbench.css';

interface LabModalProps {
  config: ExperimentConfigData;
  presets: ExperimentConfigData[];
  onApply: (payload: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

type WorkbenchPhase = 'slide-in' | 'latch' | 'open' | 'closing';

type NumericConfigKey =
  | 'fourier_harmonics'
  | 'epsilon'
  | 'initial_partition_n'
  | 'derivative_h'
  | 'ode_euler_h'
  | 'ode_rk4_h'
  | 'initial_alpha'
  | 'sa_temperature';

type ModuleTone = 'mod2' | 'mod3' | 'mod5' | 'mod6' | 'mod7' | 'mod10';

interface LabParamSpec {
  key: NumericConfigKey;
  label: string;
  moduleTag: string;
  tone: ModuleTone;
  min: number;
  max: number;
  step: number;
  isInt?: boolean;
  isLog?: boolean;
  decimals: number;
  minLabel: string;
  maxLabel: string;
}

const SLIDE_IN_MS = 230;
const LATCH_MS = 170;
const CLOSE_MS = 220;
const INK = '#2b163e';

const LAB_PARAM_SPECS: LabParamSpec[] = [
  {
    key: 'fourier_harmonics',
    label: 'Harmonik Fourier N',
    moduleTag: 'Mod 2',
    tone: 'mod2',
    min: 1,
    max: 8,
    step: 1,
    isInt: true,
    decimals: 0,
    minLabel: '1',
    maxLabel: '8',
  },
  {
    key: 'epsilon',
    label: 'Toleransi \u03b5',
    moduleTag: 'Mod 3',
    tone: 'mod3',
    min: 0.00001,
    max: 0.5,
    step: 0.005,
    isLog: true,
    decimals: 5,
    minLabel: '1e-5',
    maxLabel: '0.5',
  },
  {
    key: 'initial_partition_n',
    label: 'Partisi Awal n',
    moduleTag: 'Mod 5',
    tone: 'mod5',
    min: 1,
    max: 16,
    step: 1,
    isInt: true,
    decimals: 0,
    minLabel: '1',
    maxLabel: '16',
  },
  {
    key: 'derivative_h',
    label: 'Langkah Turunan h',
    moduleTag: 'Mod 6',
    tone: 'mod6',
    min: 0.01,
    max: 2.0,
    step: 0.05,
    decimals: 2,
    minLabel: '0.01',
    maxLabel: '2.0',
  },
  {
    key: 'ode_euler_h',
    label: 'Langkah Euler h',
    moduleTag: 'Mod 7',
    tone: 'mod7',
    min: 0.05,
    max: 1.5,
    step: 0.05,
    decimals: 2,
    minLabel: '0.05',
    maxLabel: '1.5',
  },
  {
    key: 'ode_rk4_h',
    label: 'Langkah RK4 h',
    moduleTag: 'Mod 7',
    tone: 'mod7',
    min: 0.05,
    max: 1.5,
    step: 0.05,
    decimals: 2,
    minLabel: '0.05',
    maxLabel: '1.5',
  },
  {
    key: 'initial_alpha',
    label: 'Learning Rate \u03b1',
    moduleTag: 'Mod 10',
    tone: 'mod10',
    min: 0.01,
    max: 1.5,
    step: 0.02,
    decimals: 2,
    minLabel: '0.01',
    maxLabel: '1.5',
  },
  {
    key: 'sa_temperature',
    label: 'Suhu Awal SA T\u2080',
    moduleTag: 'Mod 10',
    tone: 'mod10',
    min: 0.5,
    max: 50,
    step: 1.0,
    decimals: 1,
    minLabel: '0.5',
    maxLabel: '50',
  },
];

function clampNumeric(spec: LabParamSpec, raw: number): number {
  const safe = Number.isFinite(raw) ? raw : spec.min;
  const bounded = Math.max(spec.min, Math.min(spec.max, safe));
  if (spec.isInt) return Math.round(bounded);
  const factor = Math.pow(10, spec.decimals);
  return Math.round(bounded * factor) / factor;
}

function paramToPercent(spec: LabParamSpec, value: number): number {
  const clamped = Math.max(spec.min, Math.min(spec.max, value));
  if (spec.isLog) {
    const logMin = Math.log10(spec.min);
    const logMax = Math.log10(spec.max);
    const logVal = Math.log10(Math.max(spec.min, clamped));
    return Math.max(0, Math.min(100, ((logVal - logMin) / (logMax - logMin)) * 100));
  }
  return Math.max(0, Math.min(100, ((clamped - spec.min) / (spec.max - spec.min)) * 100));
}

function sliderPercentToParam(spec: LabParamSpec, pct: number): number {
  const norm = Math.max(0, Math.min(1, pct / 100));
  if (spec.isLog) {
    const logMin = Math.log10(spec.min);
    const logMax = Math.log10(spec.max);
    const raw = Math.pow(10, logMin + norm * (logMax - logMin));
    const rounded = Number(raw.toPrecision(2));
    return clampNumeric(spec, rounded);
  }
  const raw = spec.min + norm * (spec.max - spec.min);
  const snapped = Math.round(raw / spec.step) * spec.step;
  return clampNumeric(spec, snapped);
}

function stepParameterValue(spec: LabParamSpec, current: number, dir: -1 | 1): number {
  if (spec.isLog) {
    let delta = 0.005;
    if (current < 0.0002 || (dir < 0 && current <= 0.0002)) delta = 0.00005;
    else if (current < 0.001 || (dir < 0 && current <= 0.001)) delta = 0.0001;
    else if (current < 0.01 || (dir < 0 && current <= 0.01)) delta = 0.001;
    else if (current < 0.1 || (dir < 0 && current <= 0.1)) delta = 0.005;
    else delta = 0.02;
    return clampNumeric(spec, current + dir * delta);
  }
  return clampNumeric(spec, current + dir * spec.step);
}

function formatParamValue(spec: LabParamSpec, value: number): string {
  if (spec.isInt) return String(Math.round(value));
  const fixed = value.toFixed(spec.decimals);
  return fixed.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
}

function getPresetBadge(preset: ExperimentConfigData): { tag: string; tone: string } {
  const id = preset.preset_id.toLowerCase();
  const variant = id.endsWith('_a') ? ' · A' : id.endsWith('_b') ? ' · B' : '';
  if (id === 'default') return { tag: 'BAWAAN', tone: 'gold' };
  if (id.startsWith('m2')) return { tag: `MOD 2${variant}`, tone: 'mod2' };
  if (id.startsWith('m3')) return { tag: `MOD 3${variant}`, tone: 'mod3' };
  if (id.startsWith('m5')) return { tag: `MOD 5${variant}`, tone: 'mod5' };
  if (id.startsWith('m6')) return { tag: `MOD 6${variant}`, tone: 'mod6' };
  if (id.startsWith('m7')) return { tag: `MOD 7${variant}`, tone: 'mod7' };
  if (id.startsWith('m10')) return { tag: `MOD 10${variant}`, tone: 'mod10' };
  return { tag: 'PRESET', tone: 'gold' };
}

function computeLabTelemetry(draft: ExperimentConfigData): {
  rigorPct: number;
  needleDeg: number;
  tierClass: 'tier-calm' | 'tier-balanced' | 'tier-intense';
  tierLabel: string;
  precisionFill: number;
  thermalFill: number;
  bubbleDurationLeft: number;
  bubbleDurationRight: number;
  leftLiquidTop: string;
  leftLiquidBot: string;
  rightLiquidTop: string;
  rightLiquidBot: string;
} {
  const epsTight =
    1 -
    (Math.log10(Math.max(0.00001, Math.min(0.5, draft.epsilon))) - Math.log10(0.00001)) /
      (Math.log10(0.5) - Math.log10(0.00001));
  const fourierNorm = Math.max(0, Math.min(1, (draft.fourier_harmonics - 1) / 7));
  const partNorm = Math.max(0, Math.min(1, (draft.initial_partition_n - 1) / 15));
  const derivNorm = Math.max(0, Math.min(1, (draft.derivative_h - 0.01) / 1.99));
  const odeNorm = Math.max(0, Math.min(1, ((draft.ode_euler_h + draft.ode_rk4_h) * 0.5 - 0.05) / 1.45));
  const alphaNorm = Math.max(0, Math.min(1, (draft.initial_alpha - 0.01) / 1.49));
  const tempNorm = Math.max(0, Math.min(1, (draft.sa_temperature - 0.5) / 49.5));

  const rigorRaw =
    epsTight * 0.24 +
    fourierNorm * 0.14 +
    partNorm * 0.14 +
    derivNorm * 0.14 +
    odeNorm * 0.13 +
    alphaNorm * 0.12 +
    tempNorm * 0.09;

  const rigorPct = Math.round(Math.max(6, Math.min(98, rigorRaw * 100)));
  const needleDeg = -108 + (rigorPct / 100) * 216;

  let tierClass: 'tier-calm' | 'tier-balanced' | 'tier-intense' = 'tier-balanced';
  let tierLabel = 'Presisi';
  if (rigorPct < 36) {
    tierClass = 'tier-calm';
    tierLabel = 'Ringan';
  } else if (rigorPct >= 58) {
    tierClass = 'tier-intense';
    tierLabel = 'Ketat';
  }

  const precisionFill = Math.max(0.32, Math.min(0.9, 0.35 + epsTight * 0.3 + fourierNorm * 0.15 + partNorm * 0.12));
  const thermalFill = Math.max(0.3, Math.min(0.92, 0.32 + tempNorm * 0.28 + alphaNorm * 0.2 + odeNorm * 0.12));

  const bubbleDurationLeft = Number((2.25 - precisionFill * 1.15).toFixed(2));
  const bubbleDurationRight = Number((2.2 - thermalFill * 1.25).toFixed(2));

  const leftLiquidTop = epsTight > 0.58 ? '#6efce0' : '#6be8ff';
  const leftLiquidBot = epsTight > 0.58 ? '#109c7e' : '#1b89b8';
  const rightLiquidTop = thermalFill > 0.58 ? '#ffbe4f' : '#ffe378';
  const rightLiquidBot = thermalFill > 0.58 ? '#d64b1e' : '#cf7f14';

  return {
    rigorPct,
    needleDeg,
    tierClass,
    tierLabel,
    precisionFill,
    thermalFill,
    bubbleDurationLeft,
    bubbleDurationRight,
    leftLiquidTop,
    leftLiquidBot,
    rightLiquidTop,
    rightLiquidBot,
  };
}

/* ==================== IKON & PROP SVG KERAJINAN TANGAN ==================== */

const IconLabCrest: React.FC = () => (
  <svg width={28} height={28} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path
      d="M12.2 5.2 H19.8 V11.4 L25.6 22.8 C26.4 24.4 25.3 26.4 23.4 26.4 H8.6 C6.7 26.4 5.6 24.4 6.4 22.8 L12.2 11.4 Z"
      fill="#eefbff"
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 18.2 C12.4 17.1 14.8 19.3 17.4 18.3 C19.5 17.5 21.1 17.9 22.4 18.4 L24.5 22.6 C25.0 23.6 24.3 24.8 23.1 24.8 H8.9 C7.7 24.8 7.0 23.6 7.5 22.6 Z"
      fill="#38ddb0"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <rect x="10.8" y="3.8" width="10.4" height="2.8" rx="1.4" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />
    <circle cx="14.2" cy="21.5" r="1.4" fill="#fffdf6" />
    <circle cx="18.2" cy="20.4" r="1.1" fill="#fff4ad" />
    <circle cx="16.0" cy="14.4" r="1.1" fill="#5ce8d4" stroke={INK} strokeWidth="1" />
  </svg>
);

const IconRubyCloseX: React.FC = () => (
  <svg width={16} height={16} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path
      d="M4.2 4.2 L13.8 13.8 M13.8 4.2 L4.2 13.8"
      stroke="#fff9eb"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

const IconSwitchboard: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <rect x="2.2" y="3.2" width="17.6" height="15.6" rx="3.4" fill="#3a527a" stroke={INK} strokeWidth="2" />
    <circle cx="7.4" cy="8.4" r="2.2" fill="#52ebb4" stroke={INK} strokeWidth="1.5" />
    <circle cx="14.6" cy="8.4" r="2.2" fill="#ffcf56" stroke={INK} strokeWidth="1.5" />
    <rect x="5.4" y="13.2" width="11.2" height="2.8" rx="1.4" fill="#ffe6a0" stroke={INK} strokeWidth="1.4" />
  </svg>
);

const IconVernierDial: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <rect x="2.2" y="7.5" width="17.6" height="7" rx="3" fill="#ffcf56" stroke={INK} strokeWidth="2" />
    <path d="M6 8 V11.2 M9.5 8 V10.2 M13 8 V11.2 M16.5 8 V10.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    <rect x="8.8" y="4.2" width="4.4" height="13.6" rx="2" fill="#52d2f8" stroke={INK} strokeWidth="1.8" />
  </svg>
);

const IconOdometerCog: React.FC = () => (
  <svg width={15} height={15} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle cx="10" cy="10" r="6.4" fill="#ffcf56" stroke={INK} strokeWidth="1.8" />
    <circle cx="10" cy="10" r="2.5" fill="#2b163e" />
    <path d="M10 1.6 V4 M10 16 V18.4 M1.6 10 H4 M16 10 H18.4" stroke="#ffdf8a" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const IconApplySpark: React.FC = () => (
  <svg width={17} height={17} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <path
      d="M11 2.2 L13.4 8.6 L19.8 11 L13.4 13.4 L11 19.8 L8.6 13.4 L2.2 11 L8.6 8.6 Z"
      fill="#ffe887"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

const IconCancelBack: React.FC = () => (
  <svg width={15} height={15} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      d="M14.5 10 H5.5 M9.2 6.2 L5.2 10 L9.2 13.8"
      stroke="#3a2114"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface AlchemyFlasksProps {
  uid: string;
  precisionFill: number;
  thermalFill: number;
  bubbleDurationLeft: number;
  bubbleDurationRight: number;
  leftLiquidTop: string;
  leftLiquidBot: string;
  rightLiquidTop: string;
  rightLiquidBot: string;
}

const AlchemyFlasksSvg: React.FC<AlchemyFlasksProps> = ({
  uid,
  precisionFill,
  thermalFill,
  bubbleDurationLeft,
  bubbleDurationRight,
  leftLiquidTop,
  leftLiquidBot,
  rightLiquidTop,
  rightLiquidBot,
}) => {
  const leftGradId = `labLiqL-${uid}`;
  const rightGradId = `labLiqR-${uid}`;
  const brassId = `labBrassPipe-${uid}`;
  const leftClipId = `labClipL-${uid}`;
  const rightClipId = `labClipR-${uid}`;

  // Tinggi cairan dari dasar labu (y=50) ke leher (y=24)
  const leftY = Number((50 - precisionFill * 23).toFixed(1));
  const rightY = Number((50 - thermalFill * 23).toFixed(1));

  return (
    <svg className="lab-flasks-svg" viewBox="0 0 124 58" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={leftGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={leftLiquidTop} />
          <stop offset="100%" stopColor={leftLiquidBot} />
        </linearGradient>
        <linearGradient id={rightGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={rightLiquidTop} />
          <stop offset="100%" stopColor={rightLiquidBot} />
        </linearGradient>
        <linearGradient id={brassId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3b5" />
          <stop offset="50%" stopColor="#f0b63a" />
          <stop offset="100%" stopColor="#945a10" />
        </linearGradient>
        <clipPath id={leftClipId}>
          <path d="M27.5 16 H36.5 V23 L48.5 45.5 C49.6 47.7 48.0 50.2 45.4 50.2 H18.6 C16.0 50.2 14.4 47.7 15.5 45.5 L27.5 23 Z" />
        </clipPath>
        <clipPath id={rightClipId}>
          <path d="M87.5 16 H96.5 V23 L108.5 45.5 C109.6 47.7 108.0 50.2 105.4 50.2 H78.6 C76.0 50.2 74.4 47.7 75.5 45.5 L87.5 23 Z" />
        </clipPath>
      </defs>

      {/* Pipa tembaga penghubung kedua labu */}
      <path
        d="M32 14 V8.5 C32 5.8 34.4 4.2 37.5 4.2 H86.5 C89.6 4.2 92 5.8 92 8.5 V14"
        stroke={INK}
        strokeWidth="6.4"
        strokeLinecap="round"
      />
      <path
        d="M32 14 V8.5 C32 5.8 34.4 4.2 37.5 4.2 H86.5 C89.6 4.2 92 5.8 92 8.5 V14"
        stroke={`url(#${brassId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Katup kuningan kecil di tengah pipa */}
      <rect x="56" y="1.6" width="12" height="5.4" rx="2.5" fill={`url(#${brassId})`} stroke={INK} strokeWidth="1.6" />

      {/* Alas rak kuningan */}
      <rect x="8" y="50.5" width="108" height="5.2" rx="2.6" fill={`url(#${brassId})`} stroke={INK} strokeWidth="2" />

      {/* LABU KIRI: Reagen Presisi (Cyan / Emerald) */}
      <path
        d="M27.5 16 H36.5 V23 L48.5 45.5 C49.6 47.7 48.0 50.2 45.4 50.2 H18.6 C16.0 50.2 14.4 47.7 15.5 45.5 L27.5 23 Z"
        fill="rgba(224, 248, 255, 0.2)"
      />
      <g clipPath={`url(#${leftClipId})`}>
        <rect
          className="lab-liquid-fill"
          x="12"
          y={leftY}
          width="40"
          height={54 - leftY}
          fill={`url(#${leftGradId})`}
        />
        <ellipse cx="32" cy={leftY} rx="18" ry="2.6" fill="rgba(255, 255, 255, 0.42)" />
        <circle
          className="lab-bubble"
          cx="25"
          cy="44"
          r="2.2"
          fill="#e6fffa"
          style={{ animationDuration: `${bubbleDurationLeft}s`, animationDelay: '0s' }}
        />
        <circle
          className="lab-bubble"
          cx="34"
          cy="46"
          r="1.7"
          fill="#ffffff"
          style={{ animationDuration: `${(bubbleDurationLeft * 1.18).toFixed(2)}s`, animationDelay: '0.45s' }}
        />
        <circle
          className="lab-bubble"
          cx="39"
          cy="43"
          r="2.4"
          fill="#b8fff1"
          style={{ animationDuration: `${(bubbleDurationLeft * 0.92).toFixed(2)}s`, animationDelay: '0.88s' }}
        />
      </g>
      <path
        d="M27.5 16 H36.5 V23 L48.5 45.5 C49.6 47.7 48.0 50.2 45.4 50.2 H18.6 C16.0 50.2 14.4 47.7 15.5 45.5 L27.5 23 Z"
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M24 30 L19.5 41" stroke="rgba(255,255,255,0.65)" strokeWidth="2.1" strokeLinecap="round" />
      <rect x="25.2" y="12.5" width="13.6" height="4.4" rx="2.1" fill={`url(#${brassId})`} stroke={INK} strokeWidth="1.9" />

      {/* LABU KANAN: Reagen Termal (Amber / Emas) */}
      <path
        d="M87.5 16 H96.5 V23 L108.5 45.5 C109.6 47.7 108.0 50.2 105.4 50.2 H78.6 C76.0 50.2 74.4 47.7 75.5 45.5 L87.5 23 Z"
        fill="rgba(255, 245, 224, 0.2)"
      />
      <g clipPath={`url(#${rightClipId})`}>
        <rect
          className="lab-liquid-fill"
          x="72"
          y={rightY}
          width="40"
          height={54 - rightY}
          fill={`url(#${rightGradId})`}
        />
        <ellipse cx="92" cy={rightY} rx="18" ry="2.6" fill="rgba(255, 250, 215, 0.48)" />
        <circle
          className="lab-bubble"
          cx="86"
          cy="45"
          r="2.3"
          fill="#fff5c4"
          style={{ animationDuration: `${bubbleDurationRight}s`, animationDelay: '0.2s' }}
        />
        <circle
          className="lab-bubble"
          cx="94"
          cy="46"
          r="1.8"
          fill="#ffffff"
          style={{ animationDuration: `${(bubbleDurationRight * 1.15).toFixed(2)}s`, animationDelay: '0.68s' }}
        />
        <circle
          className="lab-bubble"
          cx="99"
          cy="43"
          r="2.1"
          fill="#ffe082"
          style={{ animationDuration: `${(bubbleDurationRight * 0.88).toFixed(2)}s`, animationDelay: '1.05s' }}
        />
      </g>
      <path
        d="M87.5 16 H96.5 V23 L108.5 45.5 C109.6 47.7 108.0 50.2 105.4 50.2 H78.6 C76.0 50.2 74.4 47.7 75.5 45.5 L87.5 23 Z"
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M84 30 L79.5 41" stroke="rgba(255,255,255,0.65)" strokeWidth="2.1" strokeLinecap="round" />
      <rect x="85.2" y="12.5" width="13.6" height="4.4" rx="2.1" fill={`url(#${brassId})`} stroke={INK} strokeWidth="1.9" />
    </svg>
  );
};

interface BrassPressureGaugeProps {
  uid: string;
  needleDeg: number;
}

const BrassPressureGaugeSvg: React.FC<BrassPressureGaugeProps> = ({ uid, needleDeg }) => {
  const bezelId = `labGaugeBezel-${uid}`;
  const ticks = [-108, -81, -54, -27, 0, 27, 54, 81, 108];

  return (
    <svg className="lab-gauge-svg" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={bezelId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff4b8" />
          <stop offset="48%" stopColor="#f2b83b" />
          <stop offset="100%" stopColor="#8d530e" />
        </linearGradient>
      </defs>

      {/* Bezel luar kuningan */}
      <circle cx="36" cy="38" r="30" fill={`url(#${bezelId})`} stroke={INK} strokeWidth="2.8" />
      {/* Permukaan dial perkamen krem */}
      <circle cx="36" cy="38" r="24" fill="#fffaf0" stroke={INK} strokeWidth="2.1" />

      {/* Zona busur warna (Hijau Tenang -> Emas Kalibrasi -> Merah Ketat) */}
      <path d="M17.6 46 A20 20 0 0 1 25 21.3" stroke="#36c993" strokeWidth="4.2" strokeLinecap="round" fill="none" />
      <path d="M27.8 20.1 A20 20 0 0 1 44.2 20.1" stroke="#f7b931" strokeWidth="4.2" strokeLinecap="round" fill="none" />
      <path d="M47 21.3 A20 20 0 0 1 54.4 46" stroke="#e03951" strokeWidth="4.2" strokeLinecap="round" fill="none" />

      {/* Garis skala radial */}
      {ticks.map((angle, idx) => {
        const rad = ((angle - 90) * Math.PI) / 180;
        const inner = idx % 2 === 0 ? 15.2 : 17.5;
        const outer = 21.5;
        const x1 = 36 + Math.cos(rad) * inner;
        const y1 = 38 + Math.sin(rad) * inner;
        const x2 = 36 + Math.cos(rad) * outer;
        const y2 = 38 + Math.sin(rad) * outer;
        return (
          <line
            key={angle}
            x1={x1.toFixed(1)}
            y1={y1.toFixed(1)}
            x2={x2.toFixed(1)}
            y2={y2.toFixed(1)}
            stroke={INK}
            strokeWidth={idx % 2 === 0 ? 1.8 : 1.2}
            strokeLinecap="round"
          />
        );
      })}

      {/* Jarum merah-emas analog berputar mulus dengan spring CSS */}
      <g
        className="lab-gauge-needle"
        style={{ transform: `rotate(${needleDeg.toFixed(1)}deg)` }}
      >
        <path
          d="M36 42 L33.5 38 L36 18.5 L38.5 38 Z"
          fill="#dc2e48"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="36" cy="38" r="4.6" fill={`url(#${bezelId})`} stroke={INK} strokeWidth="1.8" />
        <circle cx="36" cy="38" r="1.5" fill="#fff7cc" />
      </g>

      {/* Kilau kaca lengkung */}
      <path
        d="M21 28 C24 22 30 19 37 19"
        stroke="rgba(255, 255, 255, 0.72)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

/* ==================== KARTU KALIBRASI VERNIER (INPUT PRESISI MULUS) ==================== */

interface VernierParamCardProps {
  spec: LabParamSpec;
  uid: string;
  currentVal: number;
  onChangeValue: (nextVal: number) => void;
}

const VernierParamCard: React.FC<VernierParamCardProps> = ({
  spec,
  uid,
  currentVal,
  onChangeValue,
}) => {
  const [editingText, setEditingText] = useState<string | null>(null);
  const pct = paramToPercent(spec, currentVal);
  const sliderId = `lab-slider-${spec.key}-${uid}`;
  const atMin = currentVal <= spec.min + 1e-12;
  const atMax = currentVal >= spec.max - 1e-12;

  const commitText = () => {
    if (editingText === null) return;
    const trimmed = editingText.trim();
    if (trimmed !== '') {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) {
        onChangeValue(clampNumeric(spec, parsed));
      }
    }
    setEditingText(null);
  };

  return (
    <div className="lab-vernier-card">
      <div className="lab-vernier-head">
        <div className="lab-vernier-title-wrap">
          <span className={`lab-mod-badge tone-${spec.tone}`}>{spec.moduleTag}</span>
          <label className="lab-vernier-label" htmlFor={sliderId}>
            {spec.label}
          </label>
        </div>
        <input
          type="number"
          className="lab-value-input"
          aria-label={`Nilai angka ${spec.label}`}
          min={spec.min}
          max={spec.max}
          step={spec.isLog ? 'any' : spec.step}
          value={editingText ?? formatParamValue(spec, currentVal)}
          onFocus={() => setEditingText(formatParamValue(spec, currentVal))}
          onBlur={commitText}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitText();
              e.currentTarget.blur();
            }
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setEditingText(raw);
            const parsed = Number(raw);
            if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= spec.min && parsed <= spec.max) {
              onChangeValue(clampNumeric(spec, parsed));
            }
          }}
        />
      </div>

      <div className="lab-vernier-control-row">
        <button
          type="button"
          className="lab-step-btn"
          disabled={atMin}
          aria-label={`Kurangi ${spec.label}`}
          onClick={() => {
            soundEngine.playCardHover();
            setEditingText(null);
            onChangeValue(stepParameterValue(spec, currentVal, -1));
          }}
        >
          -
        </button>

        <div className="lab-rail-wrap">
          <input
            id={sliderId}
            type="range"
            className="lab-range-input"
            min={0}
            max={100}
            step={spec.isInt ? 100 / (spec.max - spec.min) : 0.5}
            value={Number(pct.toFixed(2))}
            style={{ '--pct': `${pct.toFixed(1)}%` } as React.CSSProperties}
            onChange={(e) => {
              setEditingText(null);
              const nextPct = Number(e.target.value);
              onChangeValue(sliderPercentToParam(spec, nextPct));
            }}
          />
          <span className="lab-rail-ticks" aria-hidden="true" />
        </div>

        <button
          type="button"
          className="lab-step-btn"
          disabled={atMax}
          aria-label={`Tambah ${spec.label}`}
          onClick={() => {
            soundEngine.playCardHover();
            setEditingText(null);
            onChangeValue(stepParameterValue(spec, currentVal, 1));
          }}
        >
          +
        </button>
      </div>

      <div className="lab-vernier-scale">
        <span>{spec.minLabel}</span>
        {spec.isLog && <span className="lab-scale-tag">Skala Log</span>}
        <span>{spec.maxLabel}</span>
      </div>
    </div>
  );
};

/* ==================== KOMPONEN UTAMA LAB MODAL ==================== */

export const LabModal: React.FC<LabModalProps> = ({ config, presets, onApply, onClose }) => {
  const uid = useId().replace(/:/g, '');
  const [draft, setDraft] = useState<ExperimentConfigData>({ ...config });
  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState<WorkbenchPhase>('slide-in');
  const [flaskSurging, setFlaskSurging] = useState(false);
  const [gaugeTapped, setGaugeTapped] = useState(false);

  const timerRef = useRef<number | null>(null);
  const surgeTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const closeTriggeredRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  onCloseRef.current = onClose;

  const clearPhaseTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Sekuens animasi masuk: slide-in -> latch -> open
  useEffect(() => {
    closeTriggeredRef.current = false;
    setPhase('slide-in');
    soundEngine.playClipboardScroll(true);

    timerRef.current = window.setTimeout(() => {
      if (closeTriggeredRef.current) return;
      setPhase('latch');
      timerRef.current = window.setTimeout(() => {
        if (closeTriggeredRef.current) return;
        setPhase('open');
        closeBtnRef.current?.focus({ preventScroll: true });
      }, LATCH_MS);
    }, SLIDE_IN_MS);

    return () => {
      clearPhaseTimer();
      if (surgeTimerRef.current !== null) window.clearTimeout(surgeTimerRef.current);
      if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    };
  }, [clearPhaseTimer]);

  const requestClose = useCallback(() => {
    if (closeTriggeredRef.current) return;
    closeTriggeredRef.current = true;
    clearPhaseTimer();
    soundEngine.playClipboardScroll(false);
    setPhase('closing');

    timerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, CLOSE_MS);
  }, [clearPhaseTimer]);

  // Tangkap [Esc] (dan [L] di luar input) pada fase capture agar animasi menutup mulus
  useEffect(() => {
    const onCaptureKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'));
      if (!inInput && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [requestClose]);

  const triggerFlaskSurge = useCallback(() => {
    soundEngine.playSquishHover(2);
    setFlaskSurging(true);
    if (surgeTimerRef.current !== null) window.clearTimeout(surgeTimerRef.current);
    surgeTimerRef.current = window.setTimeout(() => setFlaskSurging(false), 520);
  }, []);

  const triggerGaugeTap = useCallback(() => {
    soundEngine.playClick();
    setGaugeTapped(true);
    if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => setGaugeTapped(false), 380);
  }, []);

  const selectPreset = (p: ExperimentConfigData) => {
    soundEngine.playClick();
    setDraft({ ...p, rng_seed: draft.rng_seed });
    setFlaskSurging(true);
    if (surgeTimerRef.current !== null) window.clearTimeout(surgeTimerRef.current);
    surgeTimerRef.current = window.setTimeout(() => setFlaskSurging(false), 420);
  };

  const setManualField = <K extends NumericConfigKey>(key: K, val: ExperimentConfigData[K]) => {
    setDraft((prev) => ({
      ...prev,
      preset_id: 'custom',
      preset_name: 'Kustom (Manual)',
      [key]: val,
    }));
  };

  const handleApply = async () => {
    if (saving) return;
    soundEngine.playClick();
    setSaving(true);
    try {
      await onApply({
        preset_id: draft.preset_id,
        preset_name: draft.preset_name,
        rng_seed: draft.rng_seed,
        fourier_harmonics: draft.fourier_harmonics,
        epsilon: draft.epsilon,
        initial_partition_n: draft.initial_partition_n,
        derivative_h: draft.derivative_h,
        ode_euler_h: draft.ode_euler_h,
        ode_rk4_h: draft.ode_rk4_h,
        initial_alpha: draft.initial_alpha,
        sa_temperature: draft.sa_temperature,
      });
      requestClose();
    } finally {
      setSaving(false);
    }
  };

  const telemetry = useMemo(() => computeLabTelemetry(draft), [draft]);

  return (
    <div
      className={`lab-backdrop phase-${phase}`}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-label="Laboratorium Parameter A vs B"
    >
      <div className={`lab-workbench phase-${phase}`} onClick={(e) => e.stopPropagation()}>
        {/* HEADER BESI ENAMEL KOBALT & KUNINGAN (PINNED, TIDAK IKUT SCROLL) */}
        <header className="lab-header">
          <span className="lab-rivet r-tl" aria-hidden="true" />
          <span className="lab-rivet r-tr" aria-hidden="true" />
          <span className="lab-rivet r-bl" aria-hidden="true" />
          <span className="lab-rivet r-br" aria-hidden="true" />

          <div className="lab-brand">
            <div className="lab-emblem">
              <IconLabCrest />
            </div>
            <div className="lab-title-group">
              <span className="lab-eyebrow">MEJA ALKIMIA NUMERIK · [L]</span>
              <h2>Laboratorium Parameter A vs B</h2>
              <p className="lab-header-sub">
                Uji sensitivitas satu parameter sekaligus pada 6 modul Komputasi Numerik
              </p>
            </div>
          </div>

          {/* INSTRUMEN ALKIMIA HIDUP: LABU ERLENMEYER BERGELEMBUNG + GAUGE KUNINGAN */}
          <div className="lab-instruments-dock">
            <button
              type="button"
              className={`lab-flask-pod ${flaskSurging ? 'is-surging' : ''}`}
              onClick={triggerFlaskSurge}
              title="Klik untuk mengaduk reagen alkimia numerik"
              aria-label="Labu Erlenmeyer reagen numerik animasi"
            >
              <AlchemyFlasksSvg
                uid={uid}
                precisionFill={telemetry.precisionFill}
                thermalFill={telemetry.thermalFill}
                bubbleDurationLeft={telemetry.bubbleDurationLeft}
                bubbleDurationRight={telemetry.bubbleDurationRight}
                leftLiquidTop={telemetry.leftLiquidTop}
                leftLiquidBot={telemetry.leftLiquidBot}
                rightLiquidTop={telemetry.rightLiquidTop}
                rightLiquidBot={telemetry.rightLiquidBot}
              />
            </button>

            <button
              type="button"
              className={`lab-gauge-pod ${gaugeTapped ? 'is-tapped' : ''}`}
              onClick={triggerGaugeTap}
              title="Indeks intensitas & ketelitian konfigurasi aktif"
              aria-label={`Indeks intensitas parameter ${telemetry.rigorPct} persen`}
            >
              <BrassPressureGaugeSvg uid={uid} needleDeg={telemetry.needleDeg} />
              <div className="lab-gauge-readout">
                <span className="lab-gauge-label">Indeks</span>
                <span className="lab-gauge-val">{telemetry.rigorPct}%</span>
                <span className={`lab-gauge-tier ${telemetry.tierClass}`}>{telemetry.tierLabel}</span>
              </div>
            </button>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="lab-close-btn"
            onClick={requestClose}
            aria-label="Tutup Laboratorium Parameter"
            title="Tutup [Esc]"
          >
            <IconRubyCloseX />
          </button>
        </header>

        {/* BADAN WORKBENCH 2-KOLOM (CLIPPED SCROLL + CUSTOM SCROLLBAR) */}
        <div className="lab-body lab-scroll-body">
          <div className="lab-spread">
            {/* PANEL KIRI: PAPAN SAKELAR PRESET (1-KLIK) */}
            <section className="lab-panel lab-panel-presets" aria-label="Papan Sakelar Preset">
              <div className="lab-panel-head">
                <h3 className="lab-panel-title">
                  <IconSwitchboard />
                  Papan Sakelar Preset (1-Klik)
                </h3>
                <span className="lab-count-badge">{presets.length} preset</span>
              </div>

              <div className="lab-preset-list">
                {presets.map((p, idx) => {
                  const active = draft.preset_id === p.preset_id;
                  const badge = getPresetBadge(p);
                  return (
                    <button
                      key={p.preset_id}
                      type="button"
                      className={`lab-preset-plate ${active ? 'is-active' : ''}`}
                      onMouseEnter={() => soundEngine.playSquishHover(idx % 5)}
                      onClick={() => selectPreset(p)}
                      aria-pressed={active}
                    >
                      <span className="lab-bulb-socket" aria-hidden="true">
                        <span className="lab-bulb-core" />
                      </span>
                      <span className="lab-preset-copy">
                        <span className="lab-preset-top">
                          <span className={`lab-preset-tag tone-${badge.tone}`}>{badge.tag}</span>
                          <span className="lab-preset-name">{p.preset_name}</span>
                        </span>
                        <span className="lab-preset-desc">{p.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* PANEL KANAN: KALIBRASI VERNIER GRANULAR */}
            <section className="lab-panel lab-panel-vernier" aria-label="Panel Kalibrasi Vernier Granular">
              <div className="lab-panel-head">
                <h3 className="lab-panel-title">
                  <IconVernierDial />
                  Panel Kalibrasi Vernier Granular
                </h3>
                <span className="lab-count-badge">8 parameter</span>
              </div>

              {/* Strip Konfigurasi Aktif & Odometer RNG Seed */}
              <div className="lab-active-strip">
                <div className="lab-active-pill-group">
                  <span className="lab-active-caption">Konfigurasi Aktif:</span>
                  <span
                    className={`lab-active-name-pill ${draft.preset_id === 'custom' ? 'is-custom' : ''}`}
                  >
                    {draft.preset_name}
                  </span>
                </div>

                <div className="lab-seed-odometer">
                  <label className="lab-seed-label" htmlFor={`lab-seed-${uid}`}>
                    <IconOdometerCog />
                    RNG Seed
                  </label>
                  <input
                    id={`lab-seed-${uid}`}
                    type="number"
                    className="lab-seed-input"
                    placeholder="Acak"
                    value={draft.rng_seed ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        rng_seed: e.target.value === '' ? null : Math.trunc(Number(e.target.value)),
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="lab-seed-clear-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      setDraft((prev) => ({ ...prev, rng_seed: null }));
                    }}
                    title="Kosongkan seed agar acak otomatis"
                  >
                    Acak
                  </button>
                </div>
              </div>

              {/* 8 Kartu Kalibrasi Vernier Kuningan */}
              <div className="lab-vernier-grid">
                {LAB_PARAM_SPECS.map((spec) => (
                  <VernierParamCard
                    key={spec.key}
                    spec={spec}
                    uid={uid}
                    currentVal={draft[spec.key]}
                    onChangeValue={(nextVal) => setManualField(spec.key, nextVal)}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* FOOTER AKSI TERKUNCI DI BAWAH (PINNED) */}
        <footer className="lab-footer">
          <span className="lab-footer-note">
            Tekan <kbd className="lab-kbd">Esc</kbd> atau <kbd className="lab-kbd">L</kbd> untuk menutup ·
            Menerapkan konfigurasi akan memuat ulang sesi aktif
          </span>
          <div className="lab-footer-actions">
            <button
              type="button"
              className="lab-btn-cancel"
              onMouseEnter={() => soundEngine.playSquishHover(0)}
              onClick={requestClose}
            >
              <IconCancelBack />
              Batal
            </button>
            <button
              type="button"
              className="lab-btn-apply"
              disabled={saving}
              onMouseEnter={() => soundEngine.playSquishHover(3)}
              onClick={handleApply}
            >
              <IconApplySpark />
              {saving ? 'Menerapkan...' : 'Terapkan & Muat Ulang'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
