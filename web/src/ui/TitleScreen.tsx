import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import {
  loadLabModal,
  loadSaveLoadModal,
  loadSettingsModal,
} from '../utils/preloader.ts';
import {
  IconCloseX,
  IconMusicMuted,
  IconMusicNote,
  IconSteamTrain,
} from './MapCraftIcons.tsx';
import { MenuParallaxBg } from './MenuParallaxBg.tsx';
import './storybook-controls.css';
import './title-codex.css';

interface TitleScreenProps {
  onStart: () => void;
  onOpenLab: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  muted: boolean;
  serverReady: boolean;
}

type CodexPhase = 'closed' | 'opening' | 'open' | 'closing';
type ModuleEmblemId = 'mod2' | 'mod3' | 'mod5' | 'mod6' | 'mod7' | 'mod10';

interface ModuleCodexEntry {
  id: ModuleEmblemId;
  mod: string;
  floor: string;
  name: string;
  theme: string;
  impact: string;
}

const CODEX_OPEN_MS = 420;
const CODEX_CLOSE_MS = 220;

const MODULES_OVERVIEW: ModuleCodexEntry[] = [
  {
    id: 'mod2',
    mod: 'Modul II',
    floor: 'Heinos & Elponcho',
    name: 'Deret Taylor & Fourier',
    theme: 'theme-emerald',
    impact:
      'Memperkecil galat sisa Rₙ(x) dan mengurai 3 hingga 4 cincin harmonik Mekatron Kael serta ELITE Baron Glacius.',
  },
  {
    id: 'mod3',
    mod: 'Modul III',
    floor: 'Smaragdia & Heinos',
    name: 'Bisection & Newton-Raphson',
    theme: 'theme-crimson',
    impact:
      'Menjepit akar Ironbark Vex dan Jenderal Valen serta menukik kurva Zephyrion IX dan El Solario.',
  },
  {
    id: 'mod5',
    mod: 'Modul V',
    floor: 'Seluruh Ludoria',
    name: 'Integrasi Numerik',
    theme: 'theme-sapphire',
    impact:
      'Menumpuk blok luas (Persegi, Trapesium, Simpson 1/3) menjadi Perisai Parry Bintang Dedot.',
  },
  {
    id: 'mod6',
    mod: 'Modul VI',
    floor: 'Elponcho & Dalaguna Esteban',
    name: 'Turunan Numerik',
    theme: 'theme-violet',
    impact:
      'Beda Maju (Intip), Beda Mundur (Ulang), dan Beda Terpusat menghadapi Polygra Hex serta ELITE Lady Nocturne.',
  },
  {
    id: 'mod7',
    mod: 'Modul VII',
    floor: 'Elponcho & Dalaguna Esteban',
    name: 'PDB Euler & RK4',
    theme: 'theme-amber',
    impact:
      'Meredam koloni Soraia Vosh dan laju gelembung uap ELITE Laksamana Koral di Dalaguna Esteban.',
  },
  {
    id: 'mod10',
    mod: 'Modul X',
    floor: 'Bismuth · BOSS',
    name: 'GD & Simulated Annealing',
    theme: 'theme-bismuth',
    impact:
      'Menaklukkan BOSS Konduktor Astro-Pom di puncak Bismuth dan melompati jebakan Minimum Lokal menuju Global Minimum.',
  },
];

const CodexModuleEmblem: React.FC<{ id: ModuleEmblemId }> = ({ id }) => {
  switch (id) {
    case 'mod2':
      /* Harmonic Wave & Emerald Prism */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M4 21 C8 11, 13 11, 16 21 C19 31, 24 31, 28 21 C31 13, 34 13, 36 19"
            stroke="#fff7d4"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <polygon
            points="20,6 30,20 20,34 10,20"
            fill="#ffe588"
            fillOpacity="0.92"
            stroke="#2b163e"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <polygon points="20,9 26,20 20,20" fill="#fffdf2" opacity="0.7" />
          <path
            d="M12 20 Q16 14 20 20 T28 20"
            stroke="#146b4b"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'mod3':
      /* Caliper & Root Crosshair */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <line x1="5" y1="22" x2="35" y2="22" stroke="#fff7d4" strokeWidth="2.1" strokeLinecap="round" />
          <path
            d="M7 32 C13 28, 17 18, 22 14 C27 10, 31 8, 34 7"
            stroke="#ffe27a"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="19" cy="22" r="7" fill="#fff8e0" fillOpacity="0.22" stroke="#2b163e" strokeWidth="2.2" />
          <circle cx="19" cy="22" r="3.4" fill="#ffcf56" stroke="#2b163e" strokeWidth="1.9" />
          <path
            d="M10 12 L14 16 M28 32 L24 28 M19 11 V14 M19 30 V33"
            stroke="#fffdf2"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'mod5':
      /* Riemann Integral Blocks & Star Shield */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="6" y="23" width="6.5" height="11" rx="1.4" fill="#ffdf75" stroke="#2b163e" strokeWidth="1.9" />
          <rect x="13" y="17" width="6.5" height="17" rx="1.4" fill="#fff3b5" stroke="#2b163e" strokeWidth="1.9" />
          <rect x="20" y="13" width="6.5" height="21" rx="1.4" fill="#ffdf75" stroke="#2b163e" strokeWidth="1.9" />
          <path
            d="M6 23 Q18 9 33 13"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M27.5 17 L34.5 19.6 V25.2 C34.5 29.4 31.4 32.4 27.5 33.8 C23.6 32.4 20.5 29.4 20.5 25.2 V19.6 Z"
            fill="#52c6ff"
            stroke="#2b163e"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 21.5 L28.7 24.3 L31.6 24.6 L29.4 26.5 L30 29.3 L27.5 27.8 L25 29.3 L25.6 26.5 L23.4 24.6 L26.3 24.3 Z"
            fill="#fff5b8"
          />
        </svg>
      );
    case 'mod6':
      /* Tangent Slope Bow */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M6 31 Q18 28 32 9"
            stroke="#fff7d4"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line x1="8" y1="24" x2="31" y2="11" stroke="#ffcf56" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="34,9.5 27.5,9.5 30.8,15" fill="#ffcf56" stroke="#2b163e" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="20" cy="17.2" r="3.8" fill="#ffe688" stroke="#2b163e" strokeWidth="2.1" />
          <path d="M10 31 H20 V21" stroke="#e4d0ff" strokeWidth="1.8" strokeDasharray="3 3" strokeLinecap="round" />
        </svg>
      );
    case 'mod7':
      /* Spiral ODE Trajectory */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M9 30 C7 18, 16 8, 26 10 C34 12, 34 24, 25 27 C19 29, 15 24, 18 19 C20 16, 24 17, 24 20"
            stroke="#fff7d4"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="10.5" cy="24" r="3" fill="#ffdf75" stroke="#2b163e" strokeWidth="1.8" />
          <circle cx="22.5" cy="10" r="3" fill="#ffe896" stroke="#2b163e" strokeWidth="1.8" />
          <circle cx="31.5" cy="20" r="3" fill="#ffdf75" stroke="#2b163e" strokeWidth="1.8" />
          <circle cx="22.5" cy="20" r="3.4" fill="#ff6e82" stroke="#2b163e" strokeWidth="1.9" />
        </svg>
      );
    case 'mod10':
      /* Starry Mountain Peak & Global Minimum */
      return (
        <svg className="codex-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M4 22 L10 27 L17 16 L27 32 L36 14"
            stroke="#fff8e0"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 23 Q19 6 26.5 27"
            stroke="#ffcf56"
            strokeWidth="2.2"
            strokeDasharray="3.5 3"
            strokeLinecap="round"
          />
          <circle cx="10" cy="27" r="2.6" fill="#e0b8ff" stroke="#2b163e" strokeWidth="1.6" />
          <path
            d="M27 24.5 L28.7 28.4 L32.8 28.9 L29.6 31.6 L30.5 35.6 L27 33.5 L23.5 35.6 L24.4 31.6 L21.2 28.9 L25.3 28.4 Z"
            fill="#ffcf56"
            stroke="#2b163e"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="31" cy="8.5" r="2" fill="#fff5b8" />
          <circle cx="10" cy="10" r="1.5" fill="#fff5b8" />
        </svg>
      );
  }
};

const CodexCornerFiligree: React.FC<{ cls: string }> = ({ cls }) => (
  <svg
    className={`codex-filigree-corner ${cls}`}
    viewBox="0 0 18 18"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M9 1.5 L11 7 L16.5 9 L11 11 L9 16.5 L7 11 L1.5 9 L7 7 Z"
      fill="#ffe488"
      stroke="#2b163e"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenLab,
  onOpenSettings,
  onToggleMute,
  muted,
  serverReady,
}) => {
  const [codexPhase, setCodexPhase] = useState<CodexPhase>('closed');
  const [showCredits, setShowCredits] = useState(false);

  const codexTimerRef = useRef<number | null>(null);

  const clearCodexTimer = useCallback(() => {
    if (codexTimerRef.current !== null) {
      window.clearTimeout(codexTimerRef.current);
      codexTimerRef.current = null;
    }
  }, []);

  const openCodex = useCallback(() => {
    clearCodexTimer();
    soundEngine.playPageFlip();
    setCodexPhase('opening');
    codexTimerRef.current = window.setTimeout(() => {
      setCodexPhase('open');
      codexTimerRef.current = null;
    }, CODEX_OPEN_MS);
  }, [clearCodexTimer]);

  const closeCodex = useCallback(() => {
    if (codexPhase === 'closed' || codexPhase === 'closing') return;
    clearCodexTimer();
    soundEngine.playClick();
    setCodexPhase('closing');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setCodexPhase('closed');
      return;
    }

    codexTimerRef.current = window.setTimeout(() => {
      setCodexPhase('closed');
      codexTimerRef.current = null;
    }, CODEX_CLOSE_MS);
  }, [codexPhase, clearCodexTimer]);

  useEffect(() => {
    return clearCodexTimer;
  }, [clearCodexTimer]);

  useEffect(() => {
    if (codexPhase === 'closed' && !showCredits) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (codexPhase !== 'closed') {
        closeCodex();
      } else if (showCredits) {
        soundEngine.playClick();
        setShowCredits(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [codexPhase, showCredits, closeCodex]);

  return (
    <div className="title-storybook-root">
      {/* Diorama Lanskap Berpijak Kokoh + Pelangi Cerah + Kereta Uap 5 Bos! */}
      <MenuParallaxBg />

      {/* =====================================================================
          POJOK KANAN ATAS: TOMBOL MUSIK KANCING JAHIT SQUISHY BERCAHAYA
         ===================================================================== */}
      <div className="top-right-music-dock">
        <button
          type="button"
          className={`music-charm-btn ${muted ? 'is-muted' : 'is-playing'}`}
          onMouseEnter={() => soundEngine.playSquishHover(4)}
          onClick={() => {
            soundEngine.playClick();
            onToggleMute();
          }}
          aria-label={muted ? 'Nyalakan Musik' : 'Bisukan Musik'}
          title={muted ? 'Nyalakan Musik [S]' : 'Bisukan Musik [S]'}
        >
          <span className="music-tape-strip" aria-hidden="true" />
          <span className="music-button-face" aria-hidden="true">
            {muted ? <IconMusicMuted size={22} /> : <IconMusicNote size={22} />}
          </span>
          {!muted && (
            <>
              <span className="music-float-note n1" aria-hidden="true">♪</span>
              <span className="music-float-note n2" aria-hidden="true">♫</span>
            </>
          )}
          <span className="music-pill-label">{muted ? 'Suara Mati' : 'Musik Nyala'}</span>
        </button>
      </div>

      {/* =====================================================================
          TENGAH LAYAR: KESATUAN EMBLEM ROYAL STORYBOOK "Dedot" + PITA SUTRA
          LENGKUNG 3D "DERAIL THE ERROR" (ZERO MAHKOTA TERPOTONG, ZERO TALI ANEH!)
         ===================================================================== */}
      <main className="title-center-stage">
        <header className="dedot-title-assembly">
          {/* BAGIAN ATAS EMBLEM: Awan Krim Jahit Bertekstur & Mahkota Permata 3D Utuh */}
          <div
            className="dedot-cloud-crest"
            onMouseEnter={() => soundEngine.playSquishHover(2)}
          >
            <svg className="cloud-crest-svg" viewBox="0 0 500 226" overflow="visible" aria-hidden="true">
              <defs>
                <pattern id="corrugatedDedot" width="11" height="11" patternUnits="userSpaceOnUse">
                  <rect width="11" height="11" fill="#dfa566" />
                  <rect x="0" y="0" width="4.5" height="11" fill="#c08040" opacity="0.6" />
                </pattern>
                <linearGradient id="cloudQuiltFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="62%" stopColor="#fffbf0" />
                  <stop offset="100%" stopColor="#f0e1cb" />
                </linearGradient>
                <linearGradient id="crownGoldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff5b8" />
                  <stop offset="48%" stopColor="#ffd154" />
                  <stop offset="100%" stopColor="#d98918" />
                </linearGradient>
                <linearGradient id="crownBandGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#d98918" />
                  <stop offset="50%" stopColor="#ffe88c" />
                  <stop offset="100%" stopColor="#c97810" />
                </linearGradient>
                <linearGradient id="starBlueGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#94dbff" />
                  <stop offset="55%" stopColor="#59ace8" />
                  <stop offset="100%" stopColor="#327bbf" />
                </linearGradient>
                <linearGradient id="brassBtnGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fff2a6" />
                  <stop offset="50%" stopColor="#f7c443" />
                  <stop offset="100%" stopColor="#c47d14" />
                </linearGradient>
              </defs>

              {/* Lapisan ekstrusi kardus 3D di belakang awan */}
              <path
                d="M112 88 C126 56, 174 48, 206 66 C234 42, 282 42, 308 66 C342 50, 388 62, 394 94 C428 100, 438 142, 408 168 C414 194, 380 210, 348 202 C320 214, 274 214, 250 202 C224 214, 180 212, 154 200 C116 208, 84 188, 94 162 C64 140, 76 94, 112 88 Z"
                transform="translate(7, 8)"
                fill="url(#corrugatedDedot)"
                stroke="#2b163e"
                strokeWidth="6.5"
                strokeLinejoin="round"
              />

              {/* Badan awan krim jahit berlapis gradasi lembut */}
              <path
                d="M112 88 C126 56, 174 48, 206 66 C234 42, 282 42, 308 66 C342 50, 388 62, 394 94 C428 100, 438 142, 408 168 C414 194, 380 210, 348 202 C320 214, 274 214, 250 202 C224 214, 180 212, 154 200 C116 208, 84 188, 94 162 C64 140, 76 94, 112 88 Z"
                fill="url(#cloudQuiltFill)"
                stroke="#2b163e"
                strokeWidth="6.8"
                strokeLinejoin="round"
              />

              {/* Kilau hangat lembut di bagian atas awan */}
              <path
                d="M126 92 C142 66, 182 60, 208 74 C236 52, 280 52, 306 74 C336 60, 372 70, 378 96"
                fill="none"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Garis jahitan benang emas-karamel di dalam awan */}
              <path
                d="M122 96 C134 72, 174 64, 202 80 C230 58, 276 58, 302 80 C332 66, 372 76, 378 100 C408 106, 416 140, 390 162 C396 184, 366 198, 338 190 C314 202, 272 202, 250 190 C226 202, 186 200, 162 188 C130 194, 102 178, 110 156 C84 138, 94 100, 122 96 Z"
                fill="none"
                stroke="#d69c5e"
                strokeWidth="2.6"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />

              {/* Selotip biru langit dengan kilap kertas */}
              <g transform="translate(132, 68) rotate(-26)">
                <rect x="-20" y="-7.5" width="40" height="15" rx="3" fill="#8fd2f8" stroke="#2b163e" strokeWidth="3.2" />
                <line x1="-14" y1="-2.5" x2="14" y2="-2.5" stroke="rgba(255,255,255,0.7)" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* MAHKOTA PERMATA ROYAL 3D: 100% UTUH (24px ruang lega di atas mutiara tengah!) */}
              <g transform="translate(250, 56) rotate(-2.5)">
                {/* Lapisan belakang mahkota & beludru merah dalam */}
                <path
                  d="M-24 10 L-19 -14 L-6 2 L6 2 L19 -14 L24 10 Z"
                  fill="#b56c10"
                  stroke="#2b163e"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M-28 16 Q0 -4 28 16 Z"
                  fill="#b8203c"
                  stroke="#2b163e"
                  strokeWidth="3.4"
                />
                {/* Badan mahkota emas utama */}
                <path
                  d="M-33 17 L-40 -17 L-15 -1 L0 -26 L15 -1 L40 -17 L33 17 Z"
                  fill="url(#crownGoldGrad)"
                  stroke="#2b163e"
                  strokeWidth="4.8"
                  strokeLinejoin="round"
                />
                {/* Pita dasar mahkota & 3 permata */}
                <path
                  d="M-34 11 Q0 16 34 11 L32 21 Q0 26 -32 21 Z"
                  fill="url(#crownBandGrad)"
                  stroke="#2b163e"
                  strokeWidth="4.2"
                  strokeLinejoin="round"
                />
                <circle cx="0" cy="18" r="4.2" fill="#e83552" stroke="#2b163e" strokeWidth="2.2" />
                <circle cx="-1.2" cy="16.8" r="1.2" fill="#ffd6de" />
                <circle cx="-17" cy="17" r="3.2" fill="#44b2f8" stroke="#2b163e" strokeWidth="2" />
                <circle cx="17" cy="17" r="3.2" fill="#44b2f8" stroke="#2b163e" strokeWidth="2" />
                {/* 3 Mutiara puncak mahkota 100% bulat utuh & berkilau */}
                <circle cx="0" cy="-28" r="6" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.4" />
                <circle cx="-1.8" cy="-29.8" r="1.9" fill="#ffffff" />
                <circle cx="-40" cy="-19" r="5.4" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.2" />
                <circle cx="-41.6" cy="-20.6" r="1.6" fill="#ffffff" />
                <circle cx="40" cy="-19" r="5.4" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.2" />
                <circle cx="38.4" cy="-20.6" r="1.6" fill="#ffffff" />
              </g>

              {/* Bintang Kain Biru Berdimensi di sisi kiri awan */}
              <g transform="translate(84, 152) rotate(-14)">
                <path
                  d="M0 -25 L7.5 -8.5 L25 -6 L11.5 5.5 L15.5 23 L0 13.5 L-15.5 23 L-11.5 5.5 L-25 -6 L-7.5 -8.5 Z"
                  fill="url(#starBlueGrad)"
                  stroke="#2b163e"
                  strokeWidth="4.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M0 -15 L4 -5 L13 -3.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.68)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>

              {/* Kancing Kuningan Timbul & Pita Beludru Merah di sisi kanan awan */}
              <g transform="translate(414, 146)">
                <path
                  d="M-6 10 L26 46 L9 43 L-1 58 L-24 20 Z"
                  fill="#cf3246"
                  stroke="#2b163e"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M-14 14 L8 41"
                  stroke="#991a2e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="0" r="24" fill="url(#brassBtnGrad)" stroke="#2b163e" strokeWidth="5" />
                <circle cx="0" cy="0" r="16.5" fill="none" stroke="#b8710f" strokeWidth="2.2" />
                <path
                  d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5"
                  stroke="#4d2612"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="-8" cy="-9" r="3.2" fill="rgba(255,255,255,0.58)" />
              </g>
            </svg>

            <h1 className="dedot-wordmark">Dedot</h1>
          </div>

          {/* BAGIAN BAWAH EMBLEM: Pita Sutra Lengkung 3D Royal Indigo-Emas + Bros Bintang Emas
              (Menyatu anggun sebagai satu lambang kerajaan dongeng, ZERO tali kaku, tetap hover mandiri!) */}
          <div
            className="derail-ribbon-dock"
            onMouseEnter={() => soundEngine.playSquishHover(1)}
          >
            <span className="derail-ribbon-aura" aria-hidden="true" />
            <svg className="derail-scroll-svg" viewBox="0 0 460 94" overflow="visible" aria-label="Derail the Error">
              <defs>
                <linearGradient id="royalSilkFront" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#613ba6" />
                  <stop offset="48%" stopColor="#391d6e" />
                  <stop offset="100%" stopColor="#210e45" />
                </linearGradient>
                <linearGradient id="royalSilkTail" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#462580" />
                  <stop offset="100%" stopColor="#1e0c3d" />
                </linearGradient>
                <linearGradient id="goldTrimRibbon" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#e8a728" />
                  <stop offset="50%" stopColor="#fff2a8" />
                  <stop offset="100%" stopColor="#e8a728" />
                </linearGradient>
                <path id="derailTextArc" d="M 88,52 Q 230,68 372,52" />
              </defs>

              {/* Ekor pita swallowtail kiri (melengkung ke belakang dengan lipatan 3D) */}
              <path
                d="M 84,32 L 16,24 L 34,47 L 14,72 L 88,76 Z"
                fill="url(#royalSilkTail)"
                stroke="#2b163e"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path
                d="M 27,31 L 80,38 M 25,65 L 82,69"
                fill="none"
                stroke="rgba(255, 214, 102, 0.55)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Lipatan bayangan gelap 3D kiri */}
              <path
                d="M 84,32 L 62,64 L 88,76 Z"
                fill="#14072b"
                stroke="#2b163e"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />

              {/* Ekor pita swallowtail kanan (melengkung ke belakang dengan lipatan 3D) */}
              <path
                d="M 376,32 L 444,24 L 426,47 L 446,72 L 372,76 Z"
                fill="url(#royalSilkTail)"
                stroke="#2b163e"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path
                d="M 433,31 L 380,38 M 435,65 L 378,69"
                fill="none"
                stroke="rgba(255, 214, 102, 0.55)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Lipatan bayangan gelap 3D kanan */}
              <path
                d="M 376,32 L 398,64 L 372,76 Z"
                fill="#14072b"
                stroke="#2b163e"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />

              {/* Badan utama pita sutra lengkung Royal Indigo-Emas */}
              <path
                d="M 62,19 Q 230,37 398,19 L 392,66 Q 230,84 68,66 Z"
                fill="url(#royalSilkFront)"
                stroke="#2b163e"
                strokeWidth="4.6"
                strokeLinejoin="round"
              />
              {/* Lis benang emas atas & bawah mengikuti lengkungan pita */}
              <path
                d="M 69,26 Q 230,43 391,26"
                fill="none"
                stroke="url(#goldTrimRibbon)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M 73,60 Q 230,77 387,60"
                fill="none"
                stroke="url(#goldTrimRibbon)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              {/* Kilap sutra halus di bagian atas pita */}
              <path
                d="M 118,32 Q 230,44 342,32"
                fill="none"
                stroke="rgba(255, 255, 255, 0.24)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Teks DERAIL THE ERROR melengkung sempurna mengikuti lekukan pita */}
              <text className="derail-svg-text-shadow">
                <textPath href="#derailTextArc" startOffset="50%" textAnchor="middle">
                  ✦  DERAIL THE ERROR  ✦
                </textPath>
              </text>
              <text className="derail-svg-text">
                <textPath href="#derailTextArc" startOffset="50%" textAnchor="middle">
                  ✦  DERAIL THE ERROR  ✦
                </textPath>
              </text>

              {/* Bros Bintang Emas Penyatuan di titik tengah atas: menyemat pita langsung ke bawah awan Dedot! */}
              <g transform="translate(230, 17)">
                <circle cx="0" cy="0" r="13.5" fill="url(#crownGoldGrad)" stroke="#2b163e" strokeWidth="3.6" />
                <circle cx="0" cy="0" r="8.2" fill="#e83552" stroke="#2b163e" strokeWidth="2.2" />
                <path
                  d="M0 -5.5 L1.7 -1.7 L5.5 0 L1.7 1.7 L0 5.5 L-1.7 1.7 L-5.5 0 L-1.7 -1.7 Z"
                  fill="#fff7cc"
                />
              </g>
            </svg>
          </div>
        </header>

        {/* ===================================================================
            4 TOMBOL MAIN MENU: LEBAR SAMA PERSIS (368px), 4 WARNA & BENTUK UNIK,
            ZERO KLIPING, DAN CAHAYA AURA BELAKANG TERANG SAAT DI-HOVER!
           =================================================================== */}
        <nav className="squishy-menu-vertical" aria-label="Menu Utama">
          {/* 1. MULAI PETUALANGAN: Tiket Kereta Konduktor SVG Utuh (Merah-Krimson & Emas) */}
          <button
            type="button"
            className="sq-btn sq-ticket-play"
            onPointerEnter={() => {
              void loadSaveLoadModal();
            }}
            onMouseEnter={() => {
              void loadSaveLoadModal();
              soundEngine.playSquishHover(0);
            }}
            onFocus={() => void loadSaveLoadModal()}
            onClick={() => {
              soundEngine.playClick();
              onStart();
            }}
          >
            <span className="btn-hover-aura aura-crimson" aria-hidden="true" />
            <span className="play-burst-stars" aria-hidden="true">
              <i className="bs s1">✦</i>
              <i className="bs s2">★</i>
              <i className="bs s3">★</i>
              <i className="bs s4">✦</i>
            </span>

            <span className="ticket-left-piece">
              {/* Bentuk tiket berlekuk kiri SVG murni, ZERO terpotong! */}
              <svg className="ticket-piece-svg" viewBox="0 0 296 68" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="crimsonTicketG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f25565" />
                    <stop offset="55%" stopColor="#cf263e" />
                    <stop offset="100%" stopColor="#9c162d" />
                  </linearGradient>
                </defs>
                <path
                  d="M16 3 H294 V63 H16 Q4 63 4 51 V44 A10 10 0 0 0 4 22 V15 Q4 3 16 3 Z"
                  fill="url(#crimsonTicketG)"
                  stroke="#2b163e"
                  strokeWidth="3.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 9 H288 V57 H21 Q11 57 11 47 V45 A14 14 0 0 0 11 21 V19 Q11 9 21 9 Z"
                  fill="none"
                  stroke="rgba(255, 236, 184, 0.65)"
                  strokeWidth="1.9"
                  strokeDasharray="6 5"
                />
              </svg>
              <span className="ticket-left-content">
                <span className="play-crown-orb" aria-hidden="true">
                  <IconSteamTrain size={25} />
                </span>
                <span className="play-text-group">
                  <strong>{serverReady ? 'MULAI PETUALANGAN' : 'MENYIAPKAN KERETA...'}</strong>
                  <small>Kejar &amp; Hentikan Kereta 5 Bos!</small>
                </span>
              </span>
            </span>

            <span className="ticket-right-stub" aria-hidden="true">
              {/* Potongan stub emas berlekuk kanan SVG murni, miring lepas elegan saat hover! */}
              <svg className="ticket-piece-svg" viewBox="0 0 74 68" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="goldStubG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff0a6" />
                    <stop offset="100%" stopColor="#f5be3e" />
                  </linearGradient>
                </defs>
                <path
                  d="M2 3 H58 Q70 3 70 15 V22 A10 10 0 0 0 70 44 V51 Q70 63 58 63 H2 Z"
                  fill="url(#goldStubG)"
                  stroke="#2b163e"
                  strokeWidth="3.6"
                  strokeLinejoin="round"
                />
                <line x1="2" y1="7" x2="2" y2="59" stroke="#9c162d" strokeWidth="2.4" strokeDasharray="4 4" />
              </svg>
              <span className="ticket-stub-label">
                <b>GO</b>
                <i>➜</i>
              </span>
            </span>
          </button>

          {/* 2. LAB PARAMETER: Konsol Alkimia Kobalt-Turkuois (368px utuh) + Labu Berbusa + Dial Jarum! */}
          <button
            type="button"
            className="sq-btn sq-flask-lab"
            onPointerEnter={() => {
              void loadLabModal();
            }}
            onMouseEnter={() => {
              void loadLabModal();
              soundEngine.playSquishHover(1);
            }}
            onFocus={() => void loadLabModal()}
            onClick={() => {
              soundEngine.playClick();
              onOpenLab();
            }}
          >
            <span className="btn-hover-aura aura-teal" aria-hidden="true" />
            <span className="lab-math-bubbles" aria-hidden="true">
              <i>ε</i>
              <i>α</i>
              <i>h</i>
            </span>

            <span className="flask-gauge-plate">
              {/* Labu kaca bulat berbusa menempel utuh di sisi kiri bodi 368px */}
              <span className="flask-orb-housing" aria-hidden="true">
                <span className="flask-cork" />
                <span className="flask-neck" />
                <span className="flask-glass-sphere">
                  <span className="flask-liquid-wave" />
                  <span className="flask-bubble b1" />
                  <span className="flask-bubble b2" />
                  <span className="flask-gloss" />
                </span>
              </span>

              <span className="lab-inlay-label">
                <strong>Lab Parameter</strong>
                <small>Uji Konfigurasi A vs B [L]</small>
              </span>

              {/* Dial meter tekanan berjarum bergerak di sisi kanan bodi 368px */}
              <span className="flask-pressure-dial" aria-hidden="true">
                <span className="dial-ticks" />
                <span className="dial-needle" />
                <span className="dial-center-pin" />
              </span>
            </span>
          </button>

          {/* 3. BUKU 6 MODUL: Buku Dongeng Sampul Kardus Karamel (368px utuh) + Halaman Kipas! */}
          <button
            type="button"
            className="sq-btn sq-btn-book"
            onMouseEnter={() => soundEngine.playSquishHover(2)}
            onClick={() => {
              soundEngine.playClick();
              openCodex();
            }}
          >
            <span className="btn-hover-aura aura-amber" aria-hidden="true" />
            <span className="book-pages-fan" aria-hidden="true" />
            <span className="book-ribbon-side" aria-hidden="true" />
            <span className="book-cover-shell">
              <span className="book-spine-rib" aria-hidden="true" />
              <span className="book-button-clasp" aria-hidden="true">✦</span>
              <span className="book-paper-plate">
                <strong>Buku 6 Modul</strong>
                <small>Ensiklopedia Rumus &amp; Kisah</small>
              </span>
            </span>
          </button>

          {/* 4. PENGATURAN: Kotak Musik Ametis-Lavender (368px utuh) + 2 Roda Gigi + Kunci Putar SVG Utuh! */}
          <button
            type="button"
            className="sq-btn sq-clockwork-settings"
            onPointerEnter={() => {
              void loadSettingsModal();
            }}
            onMouseEnter={() => {
              void loadSettingsModal();
              soundEngine.playSquishHover(3);
            }}
            onFocus={() => void loadSettingsModal()}
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
          >
            <span className="btn-hover-aura aura-amethyst" aria-hidden="true" />
            <span className="cushion-notes" aria-hidden="true">
              <i>♪</i>
              <i>♫</i>
            </span>

            {/* Kunci Putar Kupu-Kupu Emas SVG Utuh menonjol mulus dari sisi kanan! */}
            <svg className="cw-windup-key-svg" viewBox="0 0 56 54" aria-hidden="true">
              <rect x="0" y="21" width="22" height="12" rx="3" fill="#ffcf56" stroke="#2b163e" strokeWidth="3.2" />
              <circle cx="33" cy="15" r="12" fill="#ffe68c" stroke="#2b163e" strokeWidth="3.4" />
              <circle cx="33" cy="15" r="4.5" fill="#2b163e" />
              <circle cx="33" cy="39" r="12" fill="#ffcf56" stroke="#2b163e" strokeWidth="3.4" />
              <circle cx="33" cy="39" r="4.5" fill="#2b163e" />
            </svg>

            <span className="cw-musicbox-body">
              {/* 2 Roda Gigi Kuningan & Koral saling bertaut di sisi kiri */}
              <span className="cw-gears-cluster" aria-hidden="true">
                <svg className="cw-gear cw-gear-big" viewBox="0 0 48 48">
                  <path
                    d="M21 3h6l2 5 5 2 5-2 4 4-2 5 2 5 5 2v6l-5 2-2 5 2 5-4 4-5-2-5 2-2 5h-6l-2-5-5-2-5 2-4-4 2-5-2-5-5-2v-6l5-2 2-5-2-5 4-4 5 2 5-2z"
                    fill="#ffcf56"
                    stroke="#2b163e"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <circle cx="24" cy="24" r="8" fill="#fff8e0" stroke="#2b163e" strokeWidth="3" />
                </svg>
                <svg className="cw-gear cw-gear-small" viewBox="0 0 40 40">
                  <path
                    d="M17 3h6l1.5 4 4 1.5 4-1.5 3.5 3.5-1.5 4 1.5 4 4 1.5v6l-4 1.5-1.5 4 1.5 4-3.5 3.5-4-1.5-4 1.5-1.5 4h-6l-1.5-4-4-1.5-4 1.5-3.5-3.5 1.5-4-1.5-4-4-1.5v-6l4-1.5 1.5-4-1.5-4 3.5-3.5 4 1.5 4-1.5z"
                    fill="#ff9bb4"
                    stroke="#2b163e"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <circle cx="20" cy="20" r="6" fill="#fff8e0" stroke="#2b163e" strokeWidth="2.8" />
                </svg>
              </span>

              <span className="cw-cream-inlay">
                <strong>Pengaturan</strong>
                <small>Audio 5-Lantai &amp; Kenyamanan</small>
              </span>
            </span>
          </button>
        </nav>
      </main>

      {/* =====================================================================
          POJOK KIRI BAWAH: TOMBOL CREDIT SQUISHY STORYBOOK (BUKA MODAL KREDIT!)
         ===================================================================== */}
      <div className="title-credits-dock">
        <button
          type="button"
          className="credits-charm-btn"
          onMouseEnter={() => soundEngine.playSquishHover(2)}
          onClick={() => {
            soundEngine.playClick();
            setShowCredits(true);
          }}
          aria-label="Buka Credit Tim Pengembang"
          title="Lihat Credit Tim Pengembang"
        >
          <span className="credits-tape-strip" aria-hidden="true" />
          <span className="credits-medal-face" aria-hidden="true">★</span>
          <span className="credits-pill-label">Credit</span>
        </button>
      </div>

      {/* Modal Credit Unik: Papan Playbill Dongeng Berbingkai & 3 Plakat Vertikal Berikon Seragam */}
      {showCredits && (
        <div
          className="modal-backdrop credits-backdrop"
          onClick={() => {
            soundEngine.playClick();
            setShowCredits(false);
          }}
        >
          <div
            className="credits-playbill-frame pop-in-el"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Credit"
          >
            {/* Ornamen Sudut Kuningan Bingkai Papan */}
            <span className="frame-corner-pin fc-tl" aria-hidden="true" />
            <span className="frame-corner-pin fc-bl" aria-hidden="true" />
            <span className="frame-corner-pin fc-br" aria-hidden="true" />

            {/* Tombol Tutup Segel Lilin Menempel Kokoh di Sudut Kanan Atas Bingkai! */}
            <button
              type="button"
              className="credits-wax-close"
              onClick={() => {
                soundEngine.playClick();
                setShowCredits(false);
              }}
              aria-label="Tutup Credit"
            >
              <IconCloseX size={15} />
            </button>

            {/* Mahkota Emas & Pita Lengkung Royal "CREDIT" Bertengger di Atas Bingkai */}
            <div className="credits-crown-banner">
              <svg className="credits-banner-svg" viewBox="0 0 420 124" overflow="visible" aria-hidden="true">
                <defs>
                  <linearGradient id="crBannerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#563096" />
                    <stop offset="55%" stopColor="#351968" />
                    <stop offset="100%" stopColor="#1e0c42" />
                  </linearGradient>
                  <linearGradient id="crCrownGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff6bd" />
                    <stop offset="55%" stopColor="#ffd252" />
                    <stop offset="100%" stopColor="#cc7e14" />
                  </linearGradient>
                </defs>

                {/* Mahkota Permata */}
                <path
                  d="M174 52 L166 20 L191 34 L210 10 L229 34 L254 20 L246 52 Z"
                  fill="url(#crCrownGrad)"
                  stroke="#2b163e"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <circle cx="166" cy="18" r="5.5" fill="#fff5b8" stroke="#2b163e" strokeWidth="3" />
                <circle cx="210" cy="8" r="6.5" fill="#fff5b8" stroke="#2b163e" strokeWidth="3.2" />
                <circle cx="254" cy="18" r="5.5" fill="#fff5b8" stroke="#2b163e" strokeWidth="3" />
                <circle cx="210" cy="37" r="5" fill="#f0415c" stroke="#2b163e" strokeWidth="2.4" />

                {/* Ekor Pita Kiri & Kanan */}
                <path
                  d="M22 68 L84 62 L84 108 L22 114 L42 91 Z"
                  fill="#291252"
                  stroke="#2b163e"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M398 68 L336 62 L336 108 L398 114 L378 91 Z"
                  fill="#291252"
                  stroke="#2b163e"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />

                {/* Badan Pita Lengkung Utama */}
                <path
                  d="M66 64 Q210 42 354 64 L344 108 Q210 88 76 108 Z"
                  fill="url(#crBannerGrad)"
                  stroke="#2b163e"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <path
                  d="M78 70 Q210 50 342 70"
                  fill="none"
                  stroke="#ffdf78"
                  strokeWidth="2.4"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                />
                <path
                  d="M84 100 Q210 82 336 100"
                  fill="none"
                  stroke="#ffdf78"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.82"
                />

                <text x="210" y="88" textAnchor="middle" className="credits-banner-title-shadow">
                  ✦ CREDIT ✦
                </text>
                <text x="210" y="85.5" textAnchor="middle" className="credits-banner-title">
                  ✦ CREDIT ✦
                </text>
              </svg>
            </div>

            {/* Panel Dalam Kertas Jahit Hangat + 3 Plakat Nama Bertumpuk Vertikal Berikon Seragam */}
            <div className="credits-parchment-well">
              <div className="credits-hanging-stack">
                <div className="credits-chains-row is-top" aria-hidden="true">
                  <span className="credits-brass-chain" />
                  <span className="credits-brass-chain" />
                </div>

                {[
                  { name: 'Adi Rafi Chaerufarizki', theme: 'plaque-crimson' },
                  { name: 'Fauzan Juniar Mulyana', theme: 'plaque-sapphire' },
                  { name: 'Rangga Muhamad Fajar', theme: 'plaque-amethyst' },
                ].map((person, idx) => (
                  <React.Fragment key={person.name}>
                    <div
                      className={`credits-name-plaque ${person.theme}`}
                      style={{ '--stagger': `${idx * 0.08}s` } as React.CSSProperties}
                      onMouseEnter={() => soundEngine.playSquishHover(idx)}
                    >
                      <span className="plaque-notch notch-l" aria-hidden="true" />
                      <span className="plaque-notch notch-r" aria-hidden="true" />
                      <span className="plaque-rivet r-tl" aria-hidden="true" />
                      <span className="plaque-rivet r-tr" aria-hidden="true" />
                      <span className="plaque-rivet r-bl" aria-hidden="true" />
                      <span className="plaque-rivet r-br" aria-hidden="true" />

                      {/* Ikon Medali Bintang SVG 100% Seragam di Kiri */}
                      <span className="plaque-seal" aria-hidden="true">
                        <svg viewBox="0 0 28 28" className="plaque-uniform-svg">
                          <path
                            d="M14 2.5 L17.3 9.5 L25 10.5 L19.4 15.8 L20.8 23.4 L14 19.7 L7.2 23.4 L8.6 15.8 L3 10.5 L10.7 9.5 Z"
                            fill="#fff6c2"
                            stroke="#2b163e"
                            strokeWidth="2.2"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>

                      <span className="plaque-name-plate">
                        <strong>{person.name}</strong>
                      </span>

                      {/* Ikon Pin Bintang SVG 100% Seragam di Kanan */}
                      <span className="plaque-charm" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="plaque-charm-svg">
                          <path
                            d="M12 2.5 L14.4 9.6 L21.5 12 L14.4 14.4 L12 21.5 L9.6 14.4 L2.5 12 L9.6 9.6 Z"
                            fill="#fff6c2"
                            stroke="#2b163e"
                            strokeWidth="1.9"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </div>

                    {idx < 2 && (
                      <div className="credits-chains-row is-short" aria-hidden="true">
                        <span className="credits-brass-chain" />
                        <span className="credits-brass-chain" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ensiklopedia Royal Pop-Up Codex: Buku 6 Modul */}
      {codexPhase !== 'closed' && (
        <div
          className={`modal-backdrop codex-royal-backdrop phase-${codexPhase}`}
          onClick={closeCodex}
        >
          <div
            className={`storybook-modal royal-codex-modal phase-${codexPhase}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Enam Modul Metode Numerik dan Penjaga Kereta"
          >
            {/* Pinned Deep-Plum & Gold-Embossed Codex Header (NEVER scrolls away) */}
            <header className="codex-royal-header">
              <CodexCornerFiligree cls="cf-tl" />
              <CodexCornerFiligree cls="cf-tr" />
              <CodexCornerFiligree cls="cf-bl" />
              <CodexCornerFiligree cls="cf-br" />

              <div className="codex-header-brand">
                {/* Animated Rotating Miniature Golden Astrolabe Star Crest */}
                <span className="codex-astrolabe-crest" aria-hidden="true">
                  <svg className="codex-astrolabe-svg" viewBox="0 0 48 48" fill="none">
                    <g className="codex-astro-ring-outer">
                      <circle cx="24" cy="24" r="19" stroke="#ffcf56" strokeWidth="2.2" strokeDasharray="6 4" />
                      <circle cx="24" cy="5" r="2.2" fill="#fff5b8" stroke="#2b163e" strokeWidth="1.1" />
                      <circle cx="24" cy="43" r="2.2" fill="#fff5b8" stroke="#2b163e" strokeWidth="1.1" />
                    </g>
                    <g className="codex-astro-ring-inner">
                      <ellipse cx="24" cy="24" rx="14" ry="8.5" transform="rotate(-30 24 24)" stroke="#ffe58c" strokeWidth="1.8" />
                      <ellipse cx="24" cy="24" rx="14" ry="8.5" transform="rotate(30 24 24)" stroke="#d7b3ff" strokeWidth="1.5" opacity="0.85" />
                    </g>
                    <path
                      className="codex-astro-star"
                      d="M24 13 L26.9 21.1 L35 24 L26.9 26.9 L24 35 L21.1 26.9 L13 24 L21.1 21.1 Z"
                      fill="#ffdf72"
                      stroke="#2b163e"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <circle cx="24" cy="24" r="2.6" fill="#fffef4" />
                  </svg>
                </span>

                <div className="codex-header-titles">
                  <span className="codex-eyebrow-badge">ENSIKLOPEDIA BENUA LUDORIA</span>
                  <h2>Enam Modul Metode Numerik &amp; Penjaga Kereta</h2>
                </div>
              </div>

              <button
                type="button"
                className="codex-wax-close"
                onClick={closeCodex}
                aria-label="Tutup Ensiklopedia"
              >
                <IconCloseX size={14} />
              </button>
            </header>

            {/* Clipped Illustrated Book Spread Scroll Body */}
            <div className="codex-scroll-body">
              <div className="codex-modules-grid">
                {MODULES_OVERVIEW.map((m, idx) => (
                  <article
                    key={m.id}
                    className={`codex-module-card ${m.theme}`}
                    style={{ '--card-i': idx } as React.CSSProperties}
                    onMouseEnter={() => soundEngine.playSquishHover(idx % 5)}
                  >
                    <div className="codex-card-band" aria-hidden="true" />
                    <div className="codex-card-inner">
                      <div className="codex-card-top">
                        <span className="codex-emblem-frame" aria-hidden="true">
                          <CodexModuleEmblem id={m.id} />
                        </span>
                        <div className="codex-card-heading">
                          <div className="codex-card-pills">
                            <span className="codex-mod-pill">{m.mod}</span>
                            <span className="codex-floor-pill">{m.floor}</span>
                          </div>
                          <h3>{m.name}</h3>
                        </div>
                      </div>
                      <p>{m.impact}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Slim Gilded Plum Bottom Binding Edge */}
            <div className="codex-bottom-binding" aria-hidden="true" />
          </div>
        </div>
      )}
    </div>
  );
};
