import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { CombatPayload, NumericalResultData } from '../types/game.ts';
import {
  IconClockMini,
  IconCloseX,
  IconFlagProgress,
  IconScrollAbacus,
  IconShieldStar,
  IconSparkleStar,
  IconStatusCleared,
} from './MapCraftIcons.tsx';
import {
  formatPrettyNumber,
  MathInline,
  PrettyFormulaDisplay,
} from './MathNotation.tsx';
import './academic-clipboard.css';

type ClipboardPhase = 'fly-in' | 'clip-snap' | 'unroll' | 'open' | 'roll-up' | 'fly-out';
type StudyViewMode = 'split' | 'proof' | 'log';

interface AcademicModalProps {
  combat: CombatPayload;
  onClose: () => void;
}

const FLY_IN_MS = 260;
const CLIP_SNAP_MS = 180;
const UNROLL_MS = 360;
const ROLL_UP_MS = 250;
const FLY_OUT_MS = 220;

interface AbacusBeadDef {
  id: string;
  color: 'crimson' | 'gold' | 'sky' | 'mint' | 'violet';
  restLeft: number;
  shiftedLeft: number;
  delayMs: number;
}

const TOP_ROD_BEADS: AbacusBeadDef[] = [
  { id: 't1', color: 'crimson', restLeft: 6, shiftedLeft: 32, delayMs: 0 },
  { id: 't2', color: 'gold', restLeft: 28, shiftedLeft: 54, delayMs: 38 },
  { id: 't3', color: 'sky', restLeft: 50, shiftedLeft: 136, delayMs: 76 },
  { id: 't4', color: 'mint', restLeft: 158, shiftedLeft: 162, delayMs: 112 },
  { id: 't5', color: 'violet', restLeft: 182, shiftedLeft: 186, delayMs: 148 },
];

const BOT_ROD_BEADS: AbacusBeadDef[] = [
  { id: 'b1', color: 'gold', restLeft: 8, shiftedLeft: 14, delayMs: 24 },
  { id: 'b2', color: 'mint', restLeft: 32, shiftedLeft: 110, delayMs: 62 },
  { id: 'b3', color: 'crimson', restLeft: 126, shiftedLeft: 134, delayMs: 100 },
  { id: 'b4', color: 'sky', restLeft: 150, shiftedLeft: 160, delayMs: 136 },
];

type MethodTone = 'root' | 'series' | 'integ' | 'deriv' | 'ode' | 'optim' | 'mod';
type LogCategory =
  | 'root'
  | 'series'
  | 'integ'
  | 'deriv'
  | 'ode'
  | 'optim'
  | 'turn'
  | 'guard'
  | 'win'
  | 'start';

function getMethodTone(methodName: string): MethodTone {
  const m = methodName.toLowerCase();
  if (m.includes('newton') || m.includes('bisection')) return 'root';
  if (m.includes('taylor') || m.includes('fourier')) return 'series';
  if (m.includes('simpson') || m.includes('trapesium') || m.includes('persegi')) return 'integ';
  if (m.includes('beda')) return 'deriv';
  if (m.includes('euler') || m.includes('rk4') || m.includes('runge')) return 'ode';
  if (m.includes('gradient') || m.includes('annealing')) return 'optim';
  return 'mod';
}

function classifyLogEntry(raw: string): { tag: string; body: string; cat: LogCategory } {
  const bracketMatch = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!bracketMatch) {
    if (raw.toLowerCase().startsWith('pertarungan dimulai')) {
      return { tag: 'MULAI', body: raw, cat: 'start' };
    }
    return { tag: 'CATATAN', body: raw, cat: 'start' };
  }
  const [, tag, body] = bracketMatch;
  const lt = tag.toLowerCase();
  if (lt === 'menang') return { tag: 'KONVERGEN', body, cat: 'win' };
  if (lt === 'guard') return { tag: 'GUARD', body, cat: 'guard' };
  if (lt.startsWith('giliran')) return { tag, body, cat: 'turn' };
  if (lt.includes('newton') || lt.includes('bisection')) return { tag, body, cat: 'root' };
  if (lt.includes('taylor') || lt.includes('fourier')) return { tag, body, cat: 'series' };
  if (lt.includes('simpson') || lt.includes('trapesium') || lt.includes('persegi') || lt.includes('riemann')) {
    return { tag, body, cat: 'integ' };
  }
  if (lt.includes('beda') || lt.includes('turunan') || lt.includes('central') || lt.includes('forward') || lt.includes('backward')) {
    return { tag, body, cat: 'deriv' };
  }
  if (lt.includes('euler') || lt.includes('rk4') || lt.includes('runge')) return { tag, body, cat: 'ode' };
  if (lt.includes('gradient') || lt.includes('annealing') || lt.includes('alpha') || lt.includes('partisi')) {
    return { tag, body, cat: 'optim' };
  }
  return { tag, body, cat: 'series' };
}

function computeConvergenceMeter(
  err: number | null | undefined,
  epsilon: number,
  isConverged: boolean,
): { pct: number; tone: 'is-converged' | 'is-approaching' | 'is-far'; label: string } {
  const safeEps = Math.max(1e-12, Number.isFinite(epsilon) ? epsilon : 0.01);
  if (isConverged || (err !== null && err !== undefined && Number.isFinite(err) && err < safeEps)) {
    return { pct: 100, tone: 'is-converged', label: 'KONVERGEN!' };
  }
  if (err === null || err === undefined || !Number.isFinite(err)) {
    return { pct: 6, tone: 'is-far', label: 'BELUM KONVERGEN' };
  }
  const upperAnchor = Math.max(10, safeEps * 1000);
  const logMax = Math.log10(upperAnchor);
  const logMin = Math.log10(safeEps);
  const logErr = Math.log10(Math.max(safeEps, Math.min(upperAnchor, err)));
  const ratio = (logMax - logErr) / Math.max(0.001, logMax - logMin);
  const pct = Math.round(Math.max(8, Math.min(95, ratio * 100)));
  if (pct >= 62) {
    return { pct, tone: 'is-approaching', label: 'MENDEKATI TARGET' };
  }
  return { pct, tone: 'is-far', label: 'MASIH JAUH' };
}

interface ParsedStep {
  kind: 'divider' | 'step';
  stepNumber: number;
  badgeText?: string;
  badgeTone?: 'danger' | 'warn' | 'success' | 'neutral';
  body: string;
}

function parseStepsLog(lines: string[]): ParsedStep[] {
  const out: ParsedStep[] = [];
  let num = 0;

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    if (/^---\s*.+\s*---$/.test(trimmed)) {
      out.push({
        kind: 'divider',
        stepNumber: num,
        body: trimmed.replace(/^---\s*|\s*---$/g, ''),
      });
      continue;
    }
    if (/^\[2x Central Diff\]/i.test(trimmed)) {
      out.push({
        kind: 'divider',
        stepNumber: num,
        body: trimmed.replace(/^\[2x Central Diff\]\s*/i, '2× Beda Terpusat · '),
      });
      continue;
    }

    num += 1;
    const tagMatch = trimmed.match(/^\[(GUARD|PERINGATAN|JEBAKAN|PENALTI|LOMPATAN UPHILL|DITERIMA|DITOLAK)\]\s*(.*)$/i);
    if (tagMatch) {
      const badge = tagMatch[1].toUpperCase();
      const body = tagMatch[2];
      let badgeTone: ParsedStep['badgeTone'] = 'neutral';
      if (badge === 'GUARD' || badge === 'PENALTI' || badge === 'JEBAKAN') badgeTone = 'danger';
      else if (badge === 'PERINGATAN' || badge === 'LOMPATAN UPHILL') badgeTone = 'warn';
      else if (badge === 'DITERIMA') badgeTone = 'success';
      out.push({ kind: 'step', stepNumber: num, badgeText: badge, badgeTone, body });
    } else {
      out.push({ kind: 'step', stepNumber: num, body: trimmed });
    }
  }
  return out;
}

/** Ikon peringatan segitiga kecil buatan SVG (ZERO emoji sistem!) */
const GuardTriangleSvg: React.FC = () => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" className="ac-guard-icon" aria-hidden="true">
    <path
      d="M12 3.2 L21.4 19.6 C21.9 20.5 21.3 21.5 20.2 21.5 H3.8 C2.7 21.5 2.1 20.5 2.6 19.6 Z"
      fill="#ffcf56"
      stroke="#1f1630"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M12 9.2 V14.2" stroke="#b31d35" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="12" cy="17.5" r="1.4" fill="#b31d35" />
  </svg>
);

export const AcademicModal: React.FC<AcademicModalProps> = ({ combat, onClose }) => {
  const uid = React.useId().replace(/:/g, '');
  const brassTopId = `acBrassTop-${uid}`;
  const brassDarkId = `acBrassDark-${uid}`;

  const [phase, setPhase] = useState<ClipboardPhase>('fly-in');
  const [viewMode, setViewMode] = useState<StudyViewMode>('split');
  const [abacusToggled, setAbacusToggled] = useState(false);

  const timerRef = useRef<number | null>(null);
  const closeTriggeredRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const logScrollRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  onCloseRef.current = onClose;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Sekuens masuk multi-fase: fly-in -> clip-snap -> unroll -> open
  useEffect(() => {
    closeTriggeredRef.current = false;
    setPhase('fly-in');
    soundEngine.playClipboardScroll(true);

    timerRef.current = window.setTimeout(() => {
      if (closeTriggeredRef.current) return;
      setPhase('clip-snap');
      timerRef.current = window.setTimeout(() => {
        if (closeTriggeredRef.current) return;
        setPhase('unroll');
        timerRef.current = window.setTimeout(() => {
          if (closeTriggeredRef.current) return;
          setPhase('open');
          closeBtnRef.current?.focus({ preventScroll: true });
        }, UNROLL_MS);
      }, CLIP_SNAP_MS);
    }, FLY_IN_MS);

    return clearTimer;
  }, [clearTimer]);

  // Gulir otomatis kronologi ke catatan terbaru setelah gulungan terbuka
  useEffect(() => {
    if (phase === 'unroll' || phase === 'open') {
      const el = logScrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, [phase, combat.academic_log.length, viewMode]);

  const requestClose = useCallback(() => {
    if (closeTriggeredRef.current) return;
    closeTriggeredRef.current = true;
    clearTimer();
    soundEngine.playClipboardScroll(false);
    setPhase('roll-up');

    timerRef.current = window.setTimeout(() => {
      setPhase('fly-out');
      timerRef.current = window.setTimeout(() => {
        onCloseRef.current();
      }, FLY_OUT_MS);
    }, ROLL_UP_MS);
  }, [clearTimer]);

  // Tangkap [Esc], [F1], dan [Tab] di fase capture agar animasi menggulung menutup tetap tampil mulus!
  useEffect(() => {
    const onCaptureKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'F1' || e.key === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [requestClose]);

  const handleSwitchView = (next: StudyViewMode) => {
    if (next === viewMode) return;
    soundEngine.playClick();
    setViewMode(next);
    setAbacusToggled((v) => !v);
  };

  const handleClickAbacus = () => {
    soundEngine.playClick();
    setAbacusToggled((v) => !v);
  };

  const last: NumericalResultData | null = combat.last_result;
  const isOdeMethod = Boolean(
    last &&
      (last.method_name.toLowerCase().includes('euler') ||
        last.method_name.toLowerCase().includes('rk4') ||
        last.method_name.toLowerCase().includes('runge')),
  );
  const methodTone = last ? getMethodTone(last.method_name) : 'mod';

  const activeError = last ? last.current_error : combat.current_error;
  const meter = useMemo(
    () => computeConvergenceMeter(activeError, combat.epsilon, Boolean(last?.is_converged || combat.is_victory)),
    [activeError, combat.epsilon, last?.is_converged, combat.is_victory],
  );

  const parsedSteps = useMemo(() => (last ? parseStepsLog(last.steps_log) : []), [last]);

  const logItems = useMemo(() => {
    const slice = combat.academic_log.slice(-60);
    const offset = Math.max(0, combat.academic_log.length - slice.length);
    return slice.map((raw, i) => ({
      idx: offset + i + 1,
      ...classifyLogEntry(raw),
    }));
  }, [combat.academic_log]);

  const beadsActive =
    phase === 'unroll' || phase === 'open' ? (abacusToggled ? false : true) : false;

  const showProofPanel = viewMode === 'split' || viewMode === 'proof';
  const showLogPanel = viewMode === 'split' || viewMode === 'log';

  return (
    <div
      className={`ac-backdrop phase-${phase}`}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-label="Papan Klip Bukti Numerik"
    >
      <div
        className={`ac-clipboard-rig phase-${phase}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* JEPITAN KUNINGAN PEGAS DI PUNCAK PAPAN KLIP */}
        <div className="ac-brass-clip-wrap" aria-hidden="true">
          <svg className="ac-brass-clip-svg" viewBox="0 0 158 54" fill="none">
            <defs>
              <linearGradient id={brassTopId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff4b8" />
                <stop offset="45%" stopColor="#f5c042" />
                <stop offset="100%" stopColor="#ad6d14" />
              </linearGradient>
              <linearGradient id={brassDarkId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e3a42a" />
                <stop offset="100%" stopColor="#7c4a0a" />
              </linearGradient>
            </defs>

            {/* Pegangan pegas atas & lubang gantungan */}
            <g className="ac-clip-handle">
              <path
                d="M54 24 C54 11 64 4 79 4 C94 4 104 11 104 24 L112 31 H46 Z"
                fill={`url(#${brassTopId})`}
                stroke="#1f1630"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <ellipse cx="79" cy="14" rx="11" ry="5.5" fill="#24193d" stroke="#1f1630" strokeWidth="2.4" />
              <path d="M62 21 H96" stroke="#fff9d6" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </g>

            {/* Batang engsel pegas */}
            <rect
              x="26"
              y="26"
              width="106"
              height="10"
              rx="5"
              fill={`url(#${brassDarkId})`}
              stroke="#1f1630"
              strokeWidth="2.8"
            />

            {/* Rahang penjepit kuningan lebar yang menggigit tepi atas papan */}
            <g className="ac-clip-jaw">
              <rect
                x="14"
                y="32"
                width="130"
                height="18"
                rx="6"
                fill={`url(#${brassTopId})`}
                stroke="#1f1630"
                strokeWidth="3"
              />
              <rect x="26" y="36" width="106" height="3.2" rx="1.6" fill="#fff7cc" opacity="0.75" />
              <circle cx="28" cy="41" r="2.6" fill="#7c4a0a" stroke="#1f1630" strokeWidth="1.5" />
              <circle cx="130" cy="41" r="2.6" fill="#7c4a0a" stroke="#1f1630" strokeWidth="1.5" />
            </g>

            {/* Bintang kilau emas saat jepitan berbunyi KLIK */}
            <path
              className="ac-clip-glint"
              d="M112 6 L114.6 13.4 L122 16 L114.6 18.6 L112 26 L109.4 18.6 L102 16 L109.4 13.4 Z"
              fill="#fff7bf"
              stroke="#1f1630"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* BILAH KAYU KENARI + SEMPOA 2 BATANG KUNINGAN */}
        <header className="ac-wood-bar">
          <span className="ac-rivet r-tl" aria-hidden="true" />
          <span className="ac-rivet r-tr" aria-hidden="true" />
          <span className="ac-rivet r-bl" aria-hidden="true" />
          <span className="ac-rivet r-br" aria-hidden="true" />

          <div className="ac-header-brand">
            <div className="ac-emblem-disc">
              <IconScrollAbacus size={26} />
            </div>
            <div className="ac-title-stack">
              <span className="ac-eyebrow-pill">
                <IconSparkleStar size={11} />
                PAPAN KLIP KALKULUS · [F1 / TAB]
              </span>
              <h2>Bukti Numerik &amp; Jejak Iterasi</h2>
            </div>
          </div>

          {/* Sempoa Kayu & Kuningan Interaktif (Manik bergeser mulus saat dibuka / diklik!) */}
          <button
            type="button"
            className="ac-abacus-rack"
            onClick={handleClickAbacus}
            title="Klik sempoa untuk menggeser manik!"
            aria-label="Sempoa interaktif, klik untuk menggeser manik"
          >
            <div className="ac-abacus-rod" aria-hidden="true">
              <span className="ac-rod-bar" />
              {TOP_ROD_BEADS.map((b) => (
                <span
                  key={b.id}
                  className={`ac-bead bead-${b.color}`}
                  style={{
                    transform: `translateX(${beadsActive ? b.shiftedLeft : b.restLeft}px)`,
                    transitionDelay: `${b.delayMs}ms`,
                  }}
                />
              ))}
            </div>
            <div className="ac-abacus-rod" aria-hidden="true">
              <span className="ac-rod-bar" />
              {BOT_ROD_BEADS.map((b) => (
                <span
                  key={b.id}
                  className={`ac-bead bead-${b.color}`}
                  style={{
                    transform: `translateX(${beadsActive ? b.shiftedLeft : b.restLeft}px)`,
                    transitionDelay: `${b.delayMs}ms`,
                  }}
                />
              ))}
            </div>
          </button>

          <div className="ac-header-actions">
            <button
              ref={closeBtnRef}
              type="button"
              className="ac-close-btn"
              onClick={requestClose}
              title="Gulung & Tutup [Esc / F1]"
              aria-label="Tutup Papan Klip Bukti Numerik"
            >
              <IconCloseX size={16} />
            </button>
          </div>
        </header>

        {/* GULUNGAN PERKAMEN BLUEPRINT KALKULUS */}
        <div className={`ac-scroll-shell phase-${phase}`}>
          <div className="ac-parchment">
            {/* Watermark Matematika Halus */}
            <div className="ac-watermark-layer" aria-hidden="true">
              <span className="ac-wm wm-int">∫</span>
              <span className="ac-wm wm-sigma">Σ</span>
              <span className="ac-wm wm-delta">Δ</span>
              <span className="ac-wm wm-pi">π</span>
            </div>

            {/* PITA KONTEKS MUSUH & PENGALIH MODE */}
            <div className="ac-context-strip">
              <div className="ac-enemy-summary">
                <span className="ac-stage-chip">{combat.stage_label}</span>
                <span className="ac-enemy-name">{combat.enemy.name}</span>
                <span className="ac-enemy-eq-badge">
                  <MathInline text={combat.enemy.formula_str} />
                </span>
                <span className="ac-meta-counters">
                  <span className="ac-mini-pill">
                    <IconClockMini size={13} />
                    Giliran {combat.turn_number} · Iterasi {combat.iteration_count}
                  </span>
                </span>
              </div>

              <div className="ac-view-tabs" role="tablist" aria-label="Mode Tampilan Bukti Numerik">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'split'}
                  className={`ac-tab-btn ${viewMode === 'split' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchView('split')}
                >
                  2 Kolom
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'proof'}
                  className={`ac-tab-btn ${viewMode === 'proof' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchView('proof')}
                >
                  Bukti Terakhir
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'log'}
                  className={`ac-tab-btn ${viewMode === 'log' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchView('log')}
                >
                  Kronologi ({combat.academic_log.length})
                </button>
              </div>
            </div>

            {/* DUA PANEL BELAJAR: BUKTI TERAKHIR & KRONOLOGI */}
            <div className={`ac-study-grid ${viewMode !== 'split' ? 'mode-single' : ''}`}>
              {showProofPanel && (
                <section className="ac-panel" aria-label="Bukti Perhitungan Terakhir">
                  <div className="ac-panel-head">
                    <h3 className="ac-panel-title">
                      <IconSparkleStar size={16} />
                      Bukti Perhitungan Terakhir
                    </h3>
                    {last && (
                      <span className={`ac-method-pill tone-${methodTone}`}>
                        <MathInline text={last.method_name} />
                      </span>
                    )}
                  </div>

                  {last ? (
                    <>
                      {(last.is_divergent || last.guard_triggered) && (
                        <div className="ac-guard-banner" role="alert">
                          <GuardTriangleSvg />
                          <span>
                            <MathInline
                              text={
                                last.guard_reason ||
                                'Pelindung numerik aktif karena langkah divergen atau tidak terdefinisi.'
                              }
                            />
                          </span>
                        </div>
                      )}

                      {/* PAPAN TULIS RUMUS UTAMA BUKU TEKS */}
                      <PrettyFormulaDisplay
                        methodName={last.method_name}
                        rawFormula={last.formula_display}
                      />

                      {/* UBIN STATISTIK HASIL BERKODE WARNA */}
                      <div className="ac-stat-grid">
                        <div className="ac-stat-tile tile-x">
                          <span className="ac-stat-label">
                            <MathInline text={isOdeMethod ? 'Waktu Baru t_{n+1}' : 'Titik Baru x_{n+1}'} />
                          </span>
                          <span className="ac-stat-value">
                            <MathInline text={formatPrettyNumber(last.next_x, 5)} />
                          </span>
                        </div>

                        <div
                          className={`ac-stat-tile tile-err ${
                            meter.tone === 'is-converged' ? 'is-ok' : ''
                          }`}
                        >
                          <span className="ac-stat-label">
                            <MathInline text="Galat Akhir |f(x)|" />
                          </span>
                          <span className="ac-stat-value">
                            <MathInline text={formatPrettyNumber(last.current_error, 6)} />
                          </span>
                        </div>

                        <div className="ac-stat-tile tile-eps">
                          <span className="ac-stat-label">
                            <MathInline text="Target epsilon" />
                          </span>
                          <span className="ac-stat-value">
                            <MathInline text={`< ${formatPrettyNumber(combat.epsilon, 6)}`} />
                          </span>
                        </div>

                        {last.computed_value !== null && (
                          <div className="ac-stat-tile tile-val">
                            <span className="ac-stat-label">
                              <MathInline text={isOdeMethod ? 'Nilai y_{n+1}' : 'Hasil Hitung'} />
                            </span>
                            <span className="ac-stat-value">
                              <MathInline text={formatPrettyNumber(last.computed_value, 5)} />
                            </span>
                          </div>
                        )}

                        {(last.block_area ?? 0) > 0 && (
                          <div className="ac-stat-tile tile-shield">
                            <span className="ac-stat-label">
                              <IconShieldStar size={13} />
                              Luas Perisai
                            </span>
                            <span className="ac-stat-value">
                              <MathInline text={formatPrettyNumber(last.block_area, 3)} />
                            </span>
                          </div>
                        )}
                      </div>

                      {/* METER PROGRES KONVERGENSI */}
                      <div className="ac-conv-card">
                        <div className="ac-conv-head">
                          <span>Kedekatan Menuju Konvergensi</span>
                          <span className={`ac-conv-badge ${meter.tone}`}>
                            {meter.tone === 'is-converged' && <IconStatusCleared size={12} />}
                            {meter.label}
                          </span>
                        </div>
                        <div
                          className="ac-conv-track"
                          role="progressbar"
                          aria-valuenow={meter.pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className={`ac-conv-fill ${meter.tone}`}
                            style={{ width: `${meter.pct}%` }}
                          />
                        </div>
                        <div className="ac-conv-scale">
                          <span>
                            Galat saat ini:{' '}
                            <MathInline text={formatPrettyNumber(activeError, 6)} />
                          </span>
                          <span>
                            Target: <MathInline text={`< ${formatPrettyNumber(combat.epsilon, 6)}`} />
                          </span>
                        </div>
                      </div>

                      {/* KARTU LANGKAH PERHITUNGAN BERNOMOR */}
                      <div className="ac-steps-block">
                        <p className="ac-steps-caption">Rincian Langkah Solver:</p>
                        <ol className="ac-step-list">
                          {parsedSteps.map((step, i) =>
                            step.kind === 'divider' ? (
                              <li key={`div-${i}`} className="ac-step-divider">
                                <MathInline text={step.body} />
                              </li>
                            ) : (
                              <li
                                key={`step-${i}`}
                                className={`ac-step-card ${
                                  step.badgeTone === 'danger'
                                    ? 'is-alert'
                                    : step.badgeTone === 'success'
                                      ? 'is-positive'
                                      : ''
                                }`}
                              >
                                <span className="ac-step-num">Langkah {step.stepNumber}</span>
                                <span className="ac-step-body">
                                  {step.badgeText && (
                                    <span className={`ac-inline-tag tag-${step.badgeTone ?? 'neutral'}`}>
                                      {step.badgeText}
                                    </span>
                                  )}
                                  <MathInline text={step.body} />
                                </span>
                              </li>
                            ),
                          )}
                        </ol>
                      </div>
                    </>
                  ) : (
                    <div className="ac-empty-state">
                      <PrettyFormulaDisplay
                        methodName={combat.enemy.enemy_type}
                        rawFormula={combat.enemy.formula_str}
                        legendOverride="Persamaan sistem musuh aktif · Mainkan kartu numerik untuk melihat penurunan langkah demi langkah!"
                      />
                      <p>
                        Belum ada kartu numerik yang dimainkan pada pertarungan ini. Mainkan kartu
                        untuk melihat penurunan rumus lengkap dan meter konvergensi menuju{' '}
                        <MathInline text={`epsilon < ${formatPrettyNumber(combat.epsilon, 6)}`} />!
                      </p>
                    </div>
                  )}
                </section>
              )}

              {showLogPanel && (
                <section className="ac-panel" aria-label="Kronologi Iterasi Pertarungan">
                  <div className="ac-panel-head">
                    <h3 className="ac-panel-title">
                      <IconFlagProgress size={16} />
                      Kronologi Iterasi Pertarungan
                    </h3>
                    <span className="ac-log-count-pill">{combat.academic_log.length} baris</span>
                  </div>

                  {logItems.length === 0 ? (
                    <div className="ac-empty-state">
                      <p>Buku catatan iterasi masih kosong. Langkah pertarungan akan tercatat otomatis di sini.</p>
                    </div>
                  ) : (
                    <div ref={logScrollRef} className="ac-timeline-scroll">
                      {logItems.map((item, idx) => {
                        const isLatest = idx === logItems.length - 1;
                        return (
                          <article
                            key={`${item.idx}-${idx}`}
                            className={`ac-timeline-item cat-${item.cat} ${isLatest ? 'is-latest' : ''}`}
                          >
                            <span className="ac-tl-index" aria-hidden="true">
                              {item.idx}
                            </span>
                            <div className="ac-tl-content">
                              <div className="ac-tl-header">
                                <span className={`ac-tl-chip cat-${item.cat}`}>
                                  {item.cat === 'win' && <IconStatusCleared size={11} />}
                                  <MathInline text={item.tag} />
                                </span>
                                {isLatest && <span className="ac-latest-tag">Terbaru</span>}
                              </div>
                              <div className="ac-tl-body">
                                <MathInline text={item.body} />
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>

            <footer className="ac-parchment-foot">
              <span>Seluruh perhitungan dijalankan langsung oleh modul Python Komputasi Numerik.</span>
              <span>
                Tekan <kbd className="ac-kbd">Esc</kbd> atau <kbd className="ac-kbd">F1</kbd> untuk
                menggulung papan klip
              </span>
            </footer>
          </div>
        </div>

        {/* TABUNG GULUNGAN PERKAMEN BAWAH BERUJUNG KUNINGAN (Ikut turun/naik saat membuka & menggulung!) */}
        <div className={`ac-bottom-roller phase-${phase}`} aria-hidden="true">
          <span className="ac-roller-cap cap-left" />
          <div className="ac-roller-tube" />
          <span className="ac-roller-cap cap-right" />
        </div>
      </div>
    </div>
  );
};
