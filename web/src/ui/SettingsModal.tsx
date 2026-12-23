import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { soundEngine, type AudioMixerSettings } from '../audio/SoundEngine.ts';
import { gameFeel, type AccessibilitySettings } from '../scene/GameFeel.ts';
import './storybook-controls.css';
import './settings-musicbox.css';

interface SettingsModalProps {
  onClose: () => void;
  debugUnlockAll?: boolean;
  onToggleDebugUnlockAll?: (enabled: boolean) => void;
}

type MusicBoxPhase = 'hinge-open' | 'open' | 'hinge-close';

const HINGE_OPEN_MS = 300;
const HINGE_CLOSE_MS = 220;
const INK = '#2b163e';

/**
 * Membangun path SVG roda gigi mekanik bergigi simetris agar 3 roda gigi
 * benar-benar saling mengait rapi secara geometris.
 */
function buildGearPath(
  cx: number,
  cy: number,
  teeth: number,
  outerR: number,
  rootR: number,
  angleOffsetDeg = 0,
): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  const offset = (angleOffsetDeg * Math.PI) / 180;

  for (let i = 0; i < teeth; i++) {
    const base = offset + i * step;
    const a0 = base;
    const a1 = base + step * 0.22;
    const a2 = base + step * 0.34;
    const a3 = base + step * 0.62;
    const a4 = base + step * 0.74;

    const coords: Array<[number, number]> = [
      [cx + Math.cos(a0) * rootR, cy + Math.sin(a0) * rootR],
      [cx + Math.cos(a1) * rootR, cy + Math.sin(a1) * rootR],
      [cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR],
      [cx + Math.cos(a3) * outerR, cy + Math.sin(a3) * outerR],
      [cx + Math.cos(a4) * rootR, cy + Math.sin(a4) * rootR],
    ];
    for (const [x, y] of coords) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  pts.push('Z');
  return pts.join(' ');
}

function getShakeDescriptor(pct: number): { label: string; cls: string } {
  if (pct <= 0) return { label: 'Mati', cls: 'lvl-off' };
  if (pct <= 40) return { label: 'Halus', cls: 'lvl-soft' };
  if (pct <= 85) return { label: 'Standar', cls: 'lvl-std' };
  return { label: 'Penuh', cls: 'lvl-full' };
}

/* ==================== IKON & PROP SVG KERAJINAN TANGAN ==================== */

const IconWaxSealClose: React.FC<{ uid: string }> = ({ uid }) => {
  const sealGradId = `mbWaxGrad-${uid}`;
  return (
    <svg width={44} height={44} viewBox="0 0 46 46" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={sealGradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ff7b8e" />
          <stop offset="56%" stopColor="#d42744" />
          <stop offset="100%" stopColor="#851125" />
        </radialGradient>
      </defs>
      {/* Tepi stempel lilin bergelombang */}
      <path
        d="M23 2.5 C26 2.5 27.5 4.8 30.2 5.7 C32.9 6.6 35.6 5.6 37.8 7.8 C40 10 39 12.7 39.9 15.4 C40.8 18.1 43.2 19.8 43.2 23 C43.2 26.2 40.8 27.9 39.9 30.6 C39 33.3 40 36 37.8 38.2 C35.6 40.4 32.9 39.4 30.2 40.3 C27.5 41.2 26 43.5 23 43.5 C20 43.5 18.5 41.2 15.8 40.3 C13.1 39.4 10.4 40.4 8.2 38.2 C6 36 7 33.3 6.1 30.6 C5.2 27.9 2.8 26.2 2.8 23 C2.8 19.8 5.2 18.1 6.1 15.4 C7 12.7 6 10 8.2 7.8 C10.4 5.6 13.1 6.6 15.8 5.7 C18.5 4.8 20 2.5 23 2.5 Z"
        fill={`url(#${sealGradId})`}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Cincin kuningan timbul di dalam stempel */}
      <circle cx="23" cy="23" r="14.2" stroke="#ffcf56" strokeWidth="2.2" fill="none" opacity="0.92" />
      <path
        d="M17.2 17.2 L28.8 28.8 M28.8 17.2 L17.2 28.8"
        stroke="#fff8eb"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

const IconGramophoneHorn: React.FC = () => (
  <svg width={19} height={19} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 17.5 H19 L20.4 20.5 H3.6 Z"
      fill="#b56c2a"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 17.5 C8.5 13 11.5 10.8 15 8.5 L19.6 4.2 C21.2 6.8 20.2 11.4 16.5 13.2 L12 14.5 V17.5"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <ellipse cx="17.8" cy="7.6" rx="2.4" ry="4.2" transform="rotate(-38 17.8 7.6)" fill="#fff4c4" stroke={INK} strokeWidth="1.5" />
  </svg>
);

const IconCameraLens: React.FC = () => (
  <svg width={19} height={19} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3.2" y="6.8" width="17.6" height="12.6" rx="3.4" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />
    <path d="M8.2 6.8 L9.8 4.4 H14.2 L15.8 6.8" fill="#d99226" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="12" cy="13.1" r="4.2" fill="#52d2f8" stroke={INK} strokeWidth="1.9" />
    <circle cx="10.8" cy="11.9" r="1.2" fill="#ffffff" />
  </svg>
);

const IconMasterSpeaker: React.FC = () => (
  <svg width={16} height={16} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      d="M3.2 7.5 H6.4 L11.2 4 V16 L6.4 12.5 H3.2 Z"
      fill="#ffcf56"
      stroke="#fff8e8"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M13.8 7.2 C15.2 8.6 15.2 11.4 13.8 12.8" stroke="#78f2cc" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16.1 5.2 C18.3 7.6 18.3 12.4 16.1 14.8" stroke="#ffdf7a" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const IconMusicNoteGold: React.FC = () => (
  <svg width={16} height={16} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M7.6 14.2 V5.4 L16 3.8 V12.4" stroke="#ffcf56" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="5.8" cy="14.5" rx="2.4" ry="1.8" fill="#ffdf7a" />
    <ellipse cx="14.2" cy="12.8" rx="2.4" ry="1.8" fill="#79f2ce" />
  </svg>
);

const IconSparkleSfx: React.FC = () => (
  <svg width={16} height={16} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      d="M10 2.2 L12.1 7.9 L17.8 10 L12.1 12.1 L10 17.8 L7.9 12.1 L2.2 10 L7.9 7.9 Z"
      fill="#ffcf56"
      stroke="#fff9ea"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

const IconShakeWave: React.FC = () => (
  <svg width={16} height={16} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect x="6" y="4.5" width="8" height="11" rx="2" fill="#ffcf56" stroke="#fff8ea" strokeWidth="1.3" />
    <path d="M3.2 6.8 L2 10 L3.2 13.2" stroke="#79f2ce" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16.8 6.8 L18 10 L16.8 13.2" stroke="#79f2ce" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconMuteBell: React.FC<{ muted: boolean }> = ({ muted }) => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <path
      d="M4.2 8.2 H7.5 L12.6 4.4 V17.6 L7.5 13.8 H4.2 Z"
      fill={muted ? '#f27c8f' : '#ffcf56'}
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M14.8 8.4 L19.2 13.6 M19.2 8.4 L14.8 13.6" stroke="#b31b35" strokeWidth="2.2" strokeLinecap="round" />
    ) : (
      <path d="M15.4 7.6 C17.4 9.5 17.4 12.5 15.4 14.4" stroke="#188c65" strokeWidth="2.1" strokeLinecap="round" />
    )}
  </svg>
);

const IconSoftMoon: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <path
      d="M14.4 4.2 C10.4 4.6 7.5 8 7.8 12.1 C8.1 15.8 11.4 18.6 15.2 18.2 C16.6 18 17.8 17.4 18.8 16.5 C16.5 16.8 14.3 15.6 13.2 13.5 C12 11.2 12.6 8.3 14.6 6.6 C15.2 6 15.8 5.6 16.5 5.3 C15.8 4.5 15.1 4.1 14.4 4.2 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <circle cx="6.2" cy="6.2" r="1.4" fill="#7752c7" />
  </svg>
);

const IconSteadyCompass: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="7.6" fill="#e6f7ff" stroke={INK} strokeWidth="1.8" />
    <polygon points="11,5.4 13.1,11 11,16.6 8.9,11" fill="#46c99a" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    <circle cx="11" cy="11" r="1.5" fill="#ffcf56" stroke={INK} strokeWidth="1.2" />
  </svg>
);

const IconSaveCheckSparkle: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="8.6" fill="#ffcf56" stroke={INK} strokeWidth="2" />
    <path
      d="M7.2 11.2 L9.8 13.8 L15.2 8.2"
      stroke={INK}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface ClockworkGearsSvgProps {
  uid: string;
}

const ClockworkGearsSvg: React.FC<ClockworkGearsSvgProps> = ({ uid }) => {
  const goldId = `mbGearGold-${uid}`;
  const roseId = `mbGearRose-${uid}`;
  const copperId = `mbGearCopper-${uid}`;

  // 3 roda gigi dengan rasio gigi tepat (12 : 8 : 8) dan jarak pusat pitch presisi
  const paths = useMemo(
    () => ({
      g1: buildGearPath(26, 30, 12, 18.2, 13.4, 0),
      g2: buildGearPath(50.2, 19.6, 8, 12.6, 8.3, 20),
      g3: buildGearPath(60.5, 38.2, 8, 12.2, 8.0, 2),
    }),
    [],
  );

  return (
    <svg className="mb-gears-svg" viewBox="0 0 78 54" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff5ba" />
          <stop offset="50%" stopColor="#f5be3e" />
          <stop offset="100%" stopColor="#a46412" />
        </linearGradient>
        <linearGradient id={roseId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe1cc" />
          <stop offset="52%" stopColor="#e58c76" />
          <stop offset="100%" stopColor="#944234" />
        </linearGradient>
        <linearGradient id={copperId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffdca8" />
          <stop offset="52%" stopColor="#d47d34" />
          <stop offset="100%" stopColor="#7a3e10" />
        </linearGradient>
      </defs>

      {/* Roda Gigi 1: Emas Besar (Berputar Searah Jarum Jam / CW) */}
      <g
        className="mb-gear-spin mb-gear-cw"
        style={{ transformOrigin: '26px 30px', animationDuration: '9.6s' }}
      >
        <path d={paths.g1} fill={`url(#${goldId})`} stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
        <circle cx="26" cy="30" r="8.6" fill="#2c1340" stroke={INK} strokeWidth="1.6" />
        <path d="M26 21.4 V38.6 M17.4 30 H34.6" stroke={`url(#${goldId})`} strokeWidth="2.4" />
        <circle cx="26" cy="30" r="3.6" fill="#ffdf7a" stroke={INK} strokeWidth="1.6" />
      </g>

      {/* Roda Gigi 2: Rose-Gold Menengah (Berlawanan Jarum Jam / CCW) */}
      <g
        className="mb-gear-spin mb-gear-ccw"
        style={{ transformOrigin: '50.2px 19.6px', animationDuration: '6.4s' }}
      >
        <path d={paths.g2} fill={`url(#${roseId})`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="50.2" cy="19.6" r="4.6" fill="#2c1340" stroke={INK} strokeWidth="1.4" />
        <circle cx="50.2" cy="19.6" r="2.2" fill="#ffe4b8" stroke={INK} strokeWidth="1.3" />
      </g>

      {/* Roda Gigi 3: Tembaga Kecil (Searah Jarum Jam / CW) */}
      <g
        className="mb-gear-spin mb-gear-cw"
        style={{ transformOrigin: '60.5px 38.2px', animationDuration: '6.4s' }}
      >
        <path d={paths.g3} fill={`url(#${copperId})`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="60.5" cy="38.2" r="4.2" fill="#2c1340" stroke={INK} strokeWidth="1.4" />
        <circle cx="60.5" cy="38.2" r="2" fill="#ffd99e" stroke={INK} strokeWidth="1.2" />
      </g>
    </svg>
  );
};

/* ==================== KOMPONEN UTAMA SETTINGS MODAL ==================== */

const VU_BAR_SPECS = [
  { id: 'v1', weight: 0.72, duration: '0.72s', delay: '0s' },
  { id: 'v2', weight: 1.0, duration: '0.56s', delay: '0.14s' },
  { id: 'v3', weight: 0.86, duration: '0.68s', delay: '0.28s' },
  { id: 'v4', weight: 0.94, duration: '0.61s', delay: '0.09s' },
  { id: 'v5', weight: 0.64, duration: '0.77s', delay: '0.22s' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  debugUnlockAll = false,
  onToggleDebugUnlockAll,
}) => {
  const uid = useId().replace(/:/g, '');
  const [audio, setAudio] = useState<AudioMixerSettings>(() => soundEngine.getSettings());
  const [access, setAccess] = useState<AccessibilitySettings>(() => gameFeel.getSettings());
  const [phase, setPhase] = useState<MusicBoxPhase>('hinge-open');

  const firstFocusRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const closeTriggeredRef = useRef(false);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  const clearPhaseTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const unsubA = soundEngine.subscribe(setAudio);
    const unsubF = gameFeel.subscribe(setAccess);
    return () => {
      unsubA();
      unsubF();
    };
  }, []);

  // Sekuens buka tutup kotak musik: hinge-open -> open
  useEffect(() => {
    closeTriggeredRef.current = false;
    setPhase('hinge-open');
    soundEngine.playClipboardScroll(true);

    timerRef.current = window.setTimeout(() => {
      if (closeTriggeredRef.current) return;
      setPhase('open');
      firstFocusRef.current?.focus({ preventScroll: true });
    }, HINGE_OPEN_MS);

    return clearPhaseTimer;
  }, [clearPhaseTimer]);

  const requestClose = useCallback(() => {
    if (closeTriggeredRef.current) return;
    closeTriggeredRef.current = true;
    clearPhaseTimer();
    soundEngine.playClipboardScroll(false);
    setPhase('hinge-close');

    timerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, HINGE_CLOSE_MS);
  }, [clearPhaseTimer]);

  // Tangkap [Esc] pada fase capture agar animasi hinge-close tetap berjalan mulus,
  // serta [S] agar bisukan suara tetap bekerja saat fader range sedang fokus
  useEffect(() => {
    const onCaptureKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestClose();
        return;
      }
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const current = soundEngine.getSettings();
        if (current.muted) {
          soundEngine.updateSettings({ muted: false });
          soundEngine.playClick();
        } else {
          soundEngine.playClick();
          soundEngine.updateSettings({ muted: true });
        }
      }
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [requestClose]);

  const masterPct = Math.round(audio.master * 100);
  const musicPct = Math.round(audio.music * 100);
  const sfxPct = Math.round(audio.sfx * 100);
  const shakePct = Math.round(access.shakeStrength * 100);
  const shakeDesc = getShakeDescriptor(shakePct);

  const vuLevel = audio.muted ? 0 : Math.max(0, Math.min(1, audio.master * audio.music));
  const clockworkPaused = audio.muted || access.reduceMotion || audio.master <= 0.005;
  const vuSilent = vuLevel <= 0.01;

  const handleToggleMute = () => {
    if (audio.muted) {
      soundEngine.updateSettings({ muted: false });
      soundEngine.playClick();
    } else {
      soundEngine.playClick();
      soundEngine.updateSettings({ muted: true });
    }
  };

  const handleToggleReduceFlashing = () => {
    soundEngine.playClick();
    gameFeel.updateSettings({ reduceFlashing: !access.reduceFlashing });
  };

  const handleToggleReduceMotion = () => {
    soundEngine.playClick();
    gameFeel.updateSettings({ reduceMotion: !access.reduceMotion });
  };

  return (
    <div
      className={`mb-backdrop phase-${phase}`}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-label="Kotak Musik Ludoria Pengaturan Audio dan Kenyamanan"
    >
      <div
        className={`mb-deck phase-${phase} ${access.reduceMotion ? 'is-reduced-motion' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER MAHONI-PLUM & RODA GIGI KUNINGAN (PINNED, TIDAK IKUT SCROLL) */}
        <header className="mb-header">
          <span className="mb-hinge-pin h-left" aria-hidden="true" />
          <span className="mb-hinge-pin h-right" aria-hidden="true" />
          <span className="mb-rivet r-tl" aria-hidden="true" />
          <span className="mb-rivet r-tr" aria-hidden="true" />
          <span className="mb-rivet r-bl" aria-hidden="true" />
          <span className="mb-rivet r-br" aria-hidden="true" />

          <div className="mb-brand">
            <span className="mb-eyebrow">KOTAK MUSIK LUDORIA · PENGATURAN</span>
            <h2>Audio 5-Wilayah &amp; Kenyamanan</h2>
            <p className="mb-subtitle">
              Mixer multi-bus kuadrat (Utama / Musik Adaptif / Efek) &amp; kontrol gerak ramah mata.
            </p>
          </div>

          {/* RODA GIGI KUNINGAN SALING KAIT + VU METER GRAMOFON 5-BATANG */}
          <div
            className={`mb-clockwork-window ${clockworkPaused ? 'is-paused' : ''} ${vuSilent ? 'is-silent' : ''}`}
            style={{ '--vu-level': vuLevel.toFixed(3) } as React.CSSProperties}
            aria-hidden="true"
          >
            <ClockworkGearsSvg uid={uid} />
            <div className="mb-vu-frame">
              <div className="mb-vu-bars">
                {VU_BAR_SPECS.map((bar) => (
                  <span key={bar.id} className="mb-vu-bar-slot">
                    <span
                      className="mb-vu-bar-fill"
                      style={
                        {
                          '--bar-weight': bar.weight,
                          animationDuration: bar.duration,
                          animationDelay: bar.delay,
                        } as React.CSSProperties
                      }
                    />
                  </span>
                ))}
              </div>
              <span className="mb-vu-caption">{audio.muted ? 'BISU' : 'VU LIVE'}</span>
            </div>
          </div>

          <button
            type="button"
            className="mb-close-btn"
            onClick={requestClose}
            aria-label="Tutup Pengaturan"
            title="Tutup [Esc]"
          >
            <IconWaxSealClose uid={uid} />
          </button>
        </header>

        {/* DEK BELUDRU 2-KOLOM (CLIPPED SCROLL + CUSTOM SCROLLBAR) */}
        <div className="mb-body settings-scroll-body">
          <div className="mb-columns">
            {/* KOLOM KIRI: MEJA MIXER GRAMOFON (AUDIO MULTI-BUS) */}
            <section className="mb-section" aria-label="Meja Mixer Gramofon Audio Multi-Bus">
              <div className="mb-section-head">
                <h3 className="mb-section-title">
                  <IconGramophoneHorn />
                  Meja Mixer Gramofon
                </h3>
                <span className={`mb-status-pill ${audio.muted ? 'is-muted' : 'is-live'}`}>
                  {audio.muted ? 'BISU' : 'AKTIF'}
                </span>
              </div>

              {/* Fader 1: Volume Utama */}
              <div className={`mb-fader-card ${audio.muted ? 'is-dimmed' : ''}`}>
                <div className="mb-fader-head">
                  <div className="mb-fader-label-wrap">
                    <span className="mb-fader-icon-badge">
                      <IconMasterSpeaker />
                    </span>
                    <label className="mb-fader-label" htmlFor={`mb-master-${uid}`}>
                      Volume Utama
                    </label>
                  </div>
                  <span className="mb-pct-medallion">{masterPct}%</span>
                </div>
                <div className="mb-fader-slot">
                  <input
                    id={`mb-master-${uid}`}
                    ref={firstFocusRef}
                    type="range"
                    className="mb-range-input"
                    min={0}
                    max={100}
                    value={masterPct}
                    style={{ '--pct': `${masterPct}%` } as React.CSSProperties}
                    onChange={(e) =>
                      soundEngine.updateSettings({
                        master: Number(e.target.value) / 100,
                        muted: false,
                      })
                    }
                  />
                  <span className="mb-wood-ticks" aria-hidden="true" />
                </div>
              </div>

              {/* Fader 2: Musik Ruangan */}
              <div className={`mb-fader-card ${audio.muted ? 'is-dimmed' : ''}`}>
                <div className="mb-fader-head">
                  <div className="mb-fader-label-wrap">
                    <span className="mb-fader-icon-badge">
                      <IconMusicNoteGold />
                    </span>
                    <label className="mb-fader-label" htmlFor={`mb-music-${uid}`}>
                      Musik Ruangan
                    </label>
                  </div>
                  <span className="mb-pct-medallion">{musicPct}%</span>
                </div>
                <div className="mb-fader-slot">
                  <input
                    id={`mb-music-${uid}`}
                    type="range"
                    className="mb-range-input"
                    min={0}
                    max={100}
                    value={musicPct}
                    style={{ '--pct': `${musicPct}%` } as React.CSSProperties}
                    onChange={(e) =>
                      soundEngine.updateSettings({
                        music: Number(e.target.value) / 100,
                      })
                    }
                  />
                  <span className="mb-wood-ticks" aria-hidden="true" />
                </div>
              </div>

              {/* Fader 3: Efek Suara & Lebur */}
              <div className={`mb-fader-card ${audio.muted ? 'is-dimmed' : ''}`}>
                <div className="mb-fader-head">
                  <div className="mb-fader-label-wrap">
                    <span className="mb-fader-icon-badge">
                      <IconSparkleSfx />
                    </span>
                    <label className="mb-fader-label" htmlFor={`mb-sfx-${uid}`}>
                      Efek Suara &amp; Lebur
                    </label>
                  </div>
                  <span className="mb-pct-medallion">{sfxPct}%</span>
                </div>
                <div className="mb-fader-slot">
                  <input
                    id={`mb-sfx-${uid}`}
                    type="range"
                    className="mb-range-input"
                    min={0}
                    max={100}
                    value={sfxPct}
                    style={{ '--pct': `${sfxPct}%` } as React.CSSProperties}
                    onChange={(e) => {
                      soundEngine.updateSettings({
                        sfx: Number(e.target.value) / 100,
                      });
                      soundEngine.playCardHover();
                    }}
                  />
                  <span className="mb-wood-ticks" aria-hidden="true" />
                </div>
              </div>

              {/* Sakelar Rocker Mekanik: Bisukan seluruh suara [S] */}
              <button
                type="button"
                role="switch"
                aria-checked={audio.muted}
                className={`mb-rocker-row ${audio.muted ? 'is-alert-on' : ''}`}
                onClick={handleToggleMute}
              >
                <span className="mb-rocker-icon">
                  <IconMuteBell muted={audio.muted} />
                </span>
                <span className="mb-rocker-copy">
                  <span className="mb-rocker-title">Bisukan seluruh suara [S]</span>
                  <span className="mb-rocker-sub">
                    {audio.muted
                      ? 'Seluruh kanal musik dan efek suara sedang dibisukan'
                      : 'Tekan tombol atau [S] kapan saja untuk membisukan cepat'}
                  </span>
                </span>
                <span className="mb-rocker-mech" aria-hidden="true">
                  <span className={`mb-jewel ${audio.muted ? 'jewel-ruby' : 'jewel-emerald'}`} />
                  <span className="mb-lever-track">
                    <span className="mb-lever-knob" />
                  </span>
                </span>
              </button>
            </section>

            {/* KOLOM KANAN: PANEL KENYAMANAN VISUAL & KAMERA 2.5D */}
            <section className="mb-section" aria-label="Panel Kenyamanan Visual dan Kamera 2.5D">
              <div className="mb-section-head">
                <h3 className="mb-section-title">
                  <IconCameraLens />
                  Kenyamanan Visual &amp; Kamera 2.5D
                </h3>
                <span className="mb-status-pill is-wcag">WCAG 2.3.1</span>
              </div>

              {/* Fader Getaran Layar */}
              <div className="mb-fader-card">
                <div className="mb-fader-head">
                  <div className="mb-fader-label-wrap">
                    <span className="mb-fader-icon-badge">
                      <IconShakeWave />
                    </span>
                    <label className="mb-fader-label" htmlFor={`mb-shake-${uid}`}>
                      Kekuatan Getaran Layar
                    </label>
                  </div>
                  <div className="mb-medallion-group">
                    <span className={`mb-intensity-pill ${shakeDesc.cls}`}>{shakeDesc.label}</span>
                    <span className="mb-pct-medallion">{shakePct}%</span>
                  </div>
                </div>
                <div className="mb-fader-slot">
                  <input
                    id={`mb-shake-${uid}`}
                    type="range"
                    className="mb-range-input"
                    min={0}
                    max={100}
                    value={shakePct}
                    style={{ '--pct': `${shakePct}%` } as React.CSSProperties}
                    onChange={(e) =>
                      gameFeel.updateSettings({
                        shakeStrength: Number(e.target.value) / 100,
                      })
                    }
                  />
                  <span className="mb-wood-ticks" aria-hidden="true" />
                </div>
              </div>

              {/* Sakelar Rocker: Kurangi Kilatan Hantaman */}
              <button
                type="button"
                role="switch"
                aria-checked={access.reduceFlashing}
                className={`mb-rocker-row ${access.reduceFlashing ? 'is-on' : ''}`}
                onClick={handleToggleReduceFlashing}
              >
                <span className="mb-rocker-icon">
                  <IconSoftMoon />
                </span>
                <span className="mb-rocker-copy">
                  <span className="mb-rocker-title">Kurangi Kilatan Hantaman</span>
                  <span className="mb-rocker-sub">
                    Ganti kilatan terang dengan cahaya malam lembut
                  </span>
                </span>
                <span className="mb-rocker-mech" aria-hidden="true">
                  <span className={`mb-jewel ${access.reduceFlashing ? 'jewel-emerald' : ''}`} />
                  <span className="mb-lever-track">
                    <span className="mb-lever-knob" />
                  </span>
                </span>
              </button>

              {/* Sakelar Rocker: Kurangi Gerakan & Parallax */}
              <button
                type="button"
                role="switch"
                aria-checked={access.reduceMotion}
                className={`mb-rocker-row ${access.reduceMotion ? 'is-on' : ''}`}
                onClick={handleToggleReduceMotion}
              >
                <span className="mb-rocker-icon">
                  <IconSteadyCompass />
                </span>
                <span className="mb-rocker-copy">
                  <span className="mb-rocker-title">Kurangi Gerakan &amp; Parallax</span>
                  <span className="mb-rocker-sub">
                    Matikan parallax kursor, shockwave, dan hit-stop
                  </span>
                </span>
                <span className="mb-rocker-mech" aria-hidden="true">
                  <span className={`mb-jewel ${access.reduceMotion ? 'jewel-emerald' : ''}`} />
                  <span className="mb-lever-track">
                    <span className="mb-lever-knob" />
                  </span>
                </span>
              </button>
            </section>
          </div>
        </div>

        {/* FOOTER AKSI TERKUNCI DI BAWAH (PINNED) */}
        <footer className="mb-footer">
          <div className="mb-footer-left">
            {onToggleDebugUnlockAll && (
              <button
                type="button"
                role="switch"
                aria-checked={debugUnlockAll}
                aria-label="Toggle"
                className={`mb-secret-switch ${debugUnlockAll ? 'is-on' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  onToggleDebugUnlockAll(!debugUnlockAll);
                }}
              >
                <svg width={13} height={13} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="7.2" cy="10" r="4" stroke="currentColor" strokeWidth="2.1" />
                  <path
                    d="M11 10 H18 M15.2 10 V13.2 M17.6 10 V12.4"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="mb-secret-track" aria-hidden="true">
                  <span className="mb-secret-knob" />
                </span>
              </button>
            )}
            <span className="mb-footer-note">
              Perubahan disimpan otomatis · Tekan <kbd className="mb-kbd">Esc</kbd> untuk menutup
            </span>
          </div>
          <button
            type="button"
            className="mb-btn-save"
            onMouseEnter={() => soundEngine.playSquishHover(3)}
            onClick={requestClose}
          >
            <IconSaveCheckSparkle />
            Simpan &amp; Lanjutkan
          </button>
        </footer>
      </div>
    </div>
  );
};
