import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { HintRecommendationData } from '../types/game.ts';

type TissuePhase = 'fly-in' | 'pull-up' | 'open' | 'pull-out' | 'crumple' | 'fly-out';

interface HintModalProps {
  hint: HintRecommendationData;
  closing?: boolean;
  onPlayCard: (handIndex: number) => void;
  onClose: () => void;
}

const FLY_IN_MS = 340;
const PULL_UP_MS = 440;
const PULL_OUT_MS = 240;
const CRUMPLE_MS = 680;
const FLY_OUT_MS = 320;

export const HintModal: React.FC<HintModalProps> = ({
  hint,
  closing = false,
  onPlayCard,
  onClose,
}) => {
  const [phase, setPhase] = useState<TissuePhase>('fly-in');

  const timerRef = useRef<number | null>(null);
  const closeTriggeredRef = useRef(false);
  const pendingPlayRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const onPlayRef = useRef(onPlayCard);

  onCloseRef.current = onClose;
  onPlayRef.current = onPlayCard;

  const clearScheduled = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Sekuens masuk: Kemasan terbang masuk -> berhenti di tengah agak bawah -> tarik 1 lembar tisu
  useEffect(() => {
    closeTriggeredRef.current = false;
    pendingPlayRef.current = null;
    setPhase('fly-in');

    timerRef.current = window.setTimeout(() => {
      if (closeTriggeredRef.current) return;
      soundEngine.playTissuePull();
      setPhase('pull-up');
      timerRef.current = window.setTimeout(() => {
        if (closeTriggeredRef.current) return;
        setPhase('open');
      }, PULL_UP_MS);
    }, FLY_IN_MS);

    return clearScheduled;
  }, [hint, clearScheduled]);

  const requestClose = useCallback(
    (playIndex?: number) => {
      if (closeTriggeredRef.current) return;
      closeTriggeredRef.current = true;
      pendingPlayRef.current = playIndex ?? null;
      clearScheduled();

      soundEngine.playTissuePull();
      setPhase('pull-out');

      timerRef.current = window.setTimeout(() => {
        soundEngine.playTissueCrumple();
        setPhase('crumple');
        timerRef.current = window.setTimeout(() => {
          setPhase('fly-out');
          timerRef.current = window.setTimeout(() => {
            const cardIdx = pendingPlayRef.current;
            onCloseRef.current();
            if (cardIdx !== null) {
              onPlayRef.current(cardIdx);
            }
          }, FLY_OUT_MS);
        }, CRUMPLE_MS);
      }, PULL_OUT_MS);
    },
    [clearScheduled],
  );

  // Sinkronkan penutupan lewat hotkey [I] / [Esc] dari App.tsx
  useEffect(() => {
    if (closing) {
      requestClose();
    }
  }, [closing, requestClose]);

  const lidOpen = phase === 'pull-up' || phase === 'open';
  const showWarning = hint.live_warnings[0];
  const visibleRecs = hint.recommended_cards.slice(0, 3);
  const topCombo = hint.recommended_combos[0];

  return (
    <div
      className={`modal-backdrop tissue-backdrop phase-${phase}`}
      onClick={() => requestClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Petunjuk Strategi Tisu Basah"
    >
      <div
        className={`tissue-pouch-assembly phase-${phase}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Lapisan Tengah (z-index 5): Tisu ditarik keluar dan menggantung dari celah kemasan */}
        <div className="tissue-pull-stage">
          <div className={`tissue-sheet phase-${phase}`}>
            {/* 3 Tahap Progresif Tisu (Lebar Berlipat <-> Setengah Remas <-> Bola Ketat) */}
            <div className="tissue-crumple-stage" aria-hidden="true">
              {/* Tahap A: Lembaran Lebar Mulai Tertekuk & Berkerut */}
              <svg
                className="tissue-stage-svg stage-wide"
                viewBox="0 0 460 280"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <polygon
                  points="26,22 148,10 296,18 434,26 446,128 424,232 308,248 256,272 204,272 152,248 34,230 16,126"
                  fill="#f5faff"
                  stroke="#1f1630"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <polygon points="26,22 148,10 176,128 42,134 16,126" fill="#ffffff" />
                <polygon points="148,10 296,18 268,144 176,128" fill="#d7e9fc" />
                <polygon points="296,18 434,26 446,128 332,146 268,144" fill="#bed9f7" />
                <polygon points="42,134 176,128 204,272 152,248 34,230" fill="#d7e9fc" />
                <polygon points="268,144 446,128 424,232 308,248 256,272" fill="#ffffff" opacity="0.88" />
                <path
                  d="M26 22 L176 128 L308 248 M296 18 L268 144 L152 248 M434 26 L268 144 L204 272 M16 126 L176 128 L332 146"
                  stroke="#5074a3"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Tahap B: Tisu Setengah Teremas / Setengah Mengembang */}
              <svg
                className="tissue-stage-svg stage-mid"
                viewBox="0 0 300 240"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <polygon
                  points="146,18 228,36 274,94 260,168 206,216 122,222 52,188 26,118 58,52"
                  fill="#f7fbff"
                  stroke="#1f1630"
                  strokeWidth="4.2"
                  strokeLinejoin="round"
                />
                <polygon points="146,18 228,36 182,108 118,86" fill="#ffffff" />
                <polygon points="228,36 274,94 212,132 182,108" fill="#d3e6fb" />
                <polygon points="274,94 260,168 192,168 212,132" fill="#b3d1f4" />
                <polygon points="260,168 206,216 144,178 192,168" fill="#9bc0eb" />
                <polygon points="206,216 122,222 114,162 144,178" fill="#d3e6fb" />
                <polygon points="122,222 52,188 86,136 114,162" fill="#b3d1f4" />
                <polygon points="52,188 26,118 82,98 86,136" fill="#9bc0eb" />
                <polygon points="26,118 58,52 118,86 82,98" fill="#ffffff" />
                <path
                  d="M58 52 L118 86 L182 108 L260 168 M146 18 L118 86 L86 136 L52 188 M228 36 L182 108 L144 178 L122 222 M26 118 L82 98 L144 178 L206 216"
                  stroke="#3e6290"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Tahap C: Gumpalan Tisu Padat Ketat */}
              <svg
                className="tissue-stage-svg stage-tight"
                viewBox="0 0 180 180"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Efek kilat kartun saat diremas / ditarik */}
                <path
                  className="wad-crunch-rays"
                  d="M20 44 L36 52 M152 36 L138 48 M160 112 L144 106 M22 126 L38 114 M90 12 L90 28"
                  stroke="#ffcf56"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <text
                  className="wad-sfx-tag"
                  x="130"
                  y="32"
                  fill="#ffdf75"
                  stroke="#1f1630"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                  fontSize="15"
                  fontWeight="900"
                >
                  KREK!
                </text>
                {/* Siluet utama gumpalan tisu bergerigi */}
                <polygon
                  points="92,28 122,38 144,58 150,92 136,124 108,144 72,148 42,130 28,96 36,62 62,36"
                  fill="#f7fbff"
                  stroke="#1f1630"
                  strokeWidth="4.2"
                  strokeLinejoin="round"
                />
                {/* Faset lipatan bayangan & terang */}
                <polygon points="92,28 122,38 106,72 78,66" fill="#ffffff" />
                <polygon points="122,38 144,58 120,86 106,72" fill="#d3e6fb" />
                <polygon points="144,58 150,92 124,108 120,86" fill="#b7d4f5" />
                <polygon points="150,92 136,124 106,118 124,108" fill="#9cc0ea" />
                <polygon points="136,124 108,144 88,112 106,118" fill="#c7dff9" />
                <polygon points="108,144 72,148 76,108 88,112" fill="#9fbfe6" />
                <polygon points="72,148 42,130 62,98 76,108" fill="#c8e1fa" />
                <polygon points="42,130 28,96 58,84 62,98" fill="#b0d0f2" />
                <polygon points="28,96 36,62 68,72 58,84" fill="#e5f2ff" />
                <polygon points="36,62 62,36 78,66 68,72" fill="#d7e9fc" />
                <polygon points="78,66 106,72 120,86 106,118 76,108 62,98 68,72" fill="#ffffff" />
                {/* Garis lipatan remas tajam */}
                <path
                  d="M62 36 L78 66 L120 86 L150 92 M92 28 L78 66 L58 84 L28 96 M122 38 L106 72 L106 118 L108 144 M36 62 L68 72 L76 108 L72 148 M144 58 L120 86 L88 112 L42 130"
                  stroke="#3b5e8c"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Highlight kelembapan kecil */}
                <path
                  d="M84 44 L98 48 M54 78 L64 82 M96 92 L108 98"
                  stroke="#ffffff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="tissue-sheet-body">
              <div className="tissue-sheet-card">
                <div className="tissue-sheet-inner">
                  <header className="tissue-sheet-header">
                    <div>
                      <span className="tissue-eyebrow">PETUNJUK 1 LEMBAR DEDOT [I]</span>
                      <h2>{hint.title}</h2>
                    </div>
                    <button
                      type="button"
                      className="btn-bubble-close"
                      onClick={() => {
                        soundEngine.playClick();
                        requestClose();
                      }}
                      title="Tarik, Remas & Tutup [I / Esc]"
                    >
                      ✕
                    </button>
                  </header>

                  <p className="tissue-analysis-copy">{hint.enemy_analysis}</p>

                  {showWarning && (
                    <div className="tissue-warning-banner">⚠ {showWarning}</div>
                  )}

                  <div className="tissue-rec-section">
                    <h3>Rekomendasi Kartu Saat Ini</h3>
                    {visibleRecs.length === 0 ? (
                      <p className="tissue-empty-note">
                        Belum ada kartu yang bisa dimainkan. Tekan [E] untuk mengakhiri giliran.
                      </p>
                    ) : (
                      <div className="tissue-rec-list">
                        {visibleRecs.map((rec) => (
                          <div key={`${rec.card_id}_${rec.hand_index}`} className="tissue-rec-row">
                            <div className="tissue-rec-info">
                              <div className="tissue-rec-titleline">
                                <span className="codex-prio-seal">{rec.priority_label}</span>
                                <strong>
                                  [{rec.hand_index + 1}] {rec.card_name}
                                </strong>
                                <span className="codex-cost-tag">{rec.flops_cost} FLOPS</span>
                              </div>
                              <p>{rec.reason}</p>
                            </div>
                            <button
                              type="button"
                              className="btn-toy-primary btn-compact"
                              onClick={() => {
                                soundEngine.playClick();
                                requestClose(rec.hand_index);
                              }}
                            >
                              Mainkan
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {topCombo && (
                    <div className="tissue-combo-foot">
                      <strong>Kombo Kunci:</strong> <span>{topCombo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Leher tisu mengerucut berlipat yang terhubung mulus masuk ke celah kemasan */}
              <svg
                className="tissue-drape-neck"
                viewBox="0 0 560 54"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M1.5,-1 L1.5,1 C1.5,16 154,24 214,54 L346,54 C406,24 558.5,16 558.5,1 L558.5,-1 Z"
                  fill="#e2f0fd"
                />
                <path
                  d="M46,6 C118,16 204,28 226,54 L254,54 C242,28 196,14 144,6 Z"
                  fill="#ffffff"
                  opacity="0.62"
                />
                <path
                  d="M398,6 C346,16 312,28 304,54 L334,54 C356,28 436,16 504,6 Z"
                  fill="#cfe4fa"
                />
                {/* Lipatan serat lembut tisu */}
                <path
                  d="M152,8 C202,20 230,32 242,54 M280,8 C280,22 280,36 280,54 M408,8 C358,20 330,32 318,54"
                  fill="none"
                  stroke="#93bce4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.8"
                />
                {/* Garis tepi kartun mulus menyambung dengan tepi 3px kartu */}
                <path
                  d="M1.5,-1 L1.5,1 C1.5,16 154,24 214,54 M558.5,-1 L558.5,1 C558.5,16 406,24 346,54"
                  fill="none"
                  stroke="#1f1630"
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* KEMASAN TISU BASAH 2 LAPISAN (Belakang z-2, Depan z-8 -> tisu menjuntai keluar dari dalam) */}
        <div className="tissue-pouch">
          {/* Lapisan Belakang (z-index 2): Tutup flip & bagian atas rongga lubang */}
          <div className="tissue-pouch-back" aria-hidden="true">
            <div className="tissue-slot-collar-back">
              <div className="tissue-dispense-slot" />
              <div className={`tissue-pouch-lid ${lidOpen ? 'is-open' : ''}`} />
            </div>
          </div>

          {/* Lapisan Depan (z-index 8): Bibir depan celah oval & bodi kemasan utama */}
          <div className="tissue-pouch-front">
            <div className="tissue-slot-front-lip" aria-hidden="true" />
            <div className="tissue-crimp crimp-left" aria-hidden="true" />
            <div className="tissue-crimp crimp-right" aria-hidden="true" />

            <div className="tissue-pouch-label">
              <span className="pouch-star">★</span>
              <div>
                <strong>TISU PETUNJUK DEDOT</strong>
                <small>1 Lembar · Keluar dari Kemasan</small>
              </div>
              <span className="pouch-key-pill">[I]</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
