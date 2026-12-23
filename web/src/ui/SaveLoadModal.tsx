import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { SaveSlotSummary, SaveStatus } from '../types/game.ts';
import {
  IconAlchemyFlask,
  IconClockMini,
  IconCloseX,
  IconFlagProgress,
  IconFolderLoad,
  IconRewindKey,
  IconSaveJournal,
  IconSparkleStar,
  IconStar,
  IconStatusReady,
  IconStoryHeart,
  IconSwordCross,
  IconTrashBin,
} from './MapCraftIcons.tsx';
import './storybook-controls.css';
import './save-load.css';

interface SaveLoadModalProps {
  mode: 'TITLE' | 'ADVENTURE';
  slots: SaveSlotSummary[];
  activeSlotId: number | null;
  busy: boolean;
  onNewGame: (slotId: number) => Promise<void>;
  onLoadSlot: (slotId: number) => Promise<void>;
  onSaveToSlot?: (slotId: number) => Promise<void>;
  onDeleteSlot: (slotId: number) => Promise<void>;
  onClose: () => void;
}

type JournalPhase = 'opening' | 'open' | 'closing';

type ConfirmAction =
  | { kind: 'delete'; slotId: number }
  | { kind: 'overwrite_new'; slotId: number }
  | { kind: 'overwrite_save'; slotId: number }
  | null;

const OPEN_MS = 380;
const CLOSE_MS = 220;

const STATUS_META: Record<SaveStatus, { label: string; cls: string }> = {
  EMPTY: { label: 'Kosong', cls: '' },
  MAP: { label: 'Di Peta', cls: 'pill-status-map' },
  COMBAT: { label: 'Dalam Pertarungan', cls: 'pill-status-combat' },
  VICTORY: { label: 'Menang Kampanye', cls: 'pill-status-victory' },
  DEFEAT: { label: 'Gugur · Mulai Ulang', cls: 'pill-status-defeat' },
};

function formatTimestamp(iso: string | null): string {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  mode,
  slots,
  activeSlotId,
  busy,
  onNewGame,
  onLoadSlot,
  onSaveToSlot,
  onDeleteSlot,
  onClose,
}) => {
  const [phase, setPhase] = useState<JournalPhase>('opening');
  const [confirm, setConfirm] = useState<ConfirmAction>(null);

  const timerRef = useRef<number | null>(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clearScheduled = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    closingRef.current = false;
    setPhase('opening');
    soundEngine.playPageFlip();

    timerRef.current = window.setTimeout(() => {
      if (!closingRef.current) {
        setPhase('open');
      }
      timerRef.current = null;
    }, OPEN_MS);

    return clearScheduled;
  }, [clearScheduled]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearScheduled();
    soundEngine.playClick();
    setPhase('closing');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onCloseRef.current();
      return;
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onCloseRef.current();
    }, CLOSE_MS);
  }, [clearScheduled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [requestClose]);

  const activeSlot = slots.find((s) => s.slot_id === activeSlotId) ?? null;

  const isConfirming = (kind: NonNullable<ConfirmAction>['kind'], slotId: number): boolean =>
    confirm !== null && confirm.kind === kind && confirm.slotId === slotId;

  return (
    <div
      className={`modal-backdrop save-journal-backdrop phase-${phase}`}
      onClick={requestClose}
    >
      <div
        className={`storybook-modal save-journal-modal phase-${phase}`}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'TITLE' ? 'Pilih Slot Petualangan' : 'Simpan & Muat Progres'}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Emerald Stitched Leather Header (NEVER scrolls away) */}
        <header className="save-journal-header">
          <span className="save-brass-rivet rv-tl" aria-hidden="true" />
          <span className="save-brass-rivet rv-tr" aria-hidden="true" />
          <span className="save-brass-rivet rv-bl" aria-hidden="true" />
          <span className="save-brass-rivet rv-br" aria-hidden="true" />

          {/* Gleaming Brass Clasp Buckle Emblem at top-center */}
          <div className="save-clasp-emblem" aria-hidden="true">
            <svg className="save-clasp-svg" viewBox="0 0 96 24" fill="none">
              <defs>
                <linearGradient id="saveBrassGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff4b4" />
                  <stop offset="52%" stopColor="#f2b838" />
                  <stop offset="100%" stopColor="#a86510" />
                </linearGradient>
              </defs>
              <path
                d="M14 0 H82 L76 15 C74.5 18.5 71 20.5 67 20.5 H29 C25 20.5 21.5 18.5 20 15 Z"
                fill="url(#saveBrassGrad)"
                stroke="#2b163e"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <g className="save-clasp-tongue">
                <rect
                  x="37"
                  y="3"
                  width="22"
                  height="12"
                  rx="4"
                  fill="#145c41"
                  stroke="#2b163e"
                  strokeWidth="2.2"
                />
                <circle cx="48" cy="9" r="3" fill="#ffdf75" stroke="#2b163e" strokeWidth="1.7" />
              </g>
              <circle cx="26" cy="9" r="2.2" fill="#fff7cc" stroke="#2b163e" strokeWidth="1.4" />
              <circle cx="70" cy="9" r="2.2" fill="#fff7cc" stroke="#2b163e" strokeWidth="1.4" />
              <path
                className="save-clasp-glint"
                d="M68 2 L69.8 7.2 L75 9 L69.8 10.8 L68 16 L66.2 10.8 L61 9 L66.2 7.2 Z"
                fill="#fffdf0"
              />
            </svg>
          </div>

          {/* Animated Crimson Silk Bookmark Ribbon with gold trim */}
          <div className="save-bookmark-ribbon" aria-hidden="true">
            <svg className="save-bookmark-svg" viewBox="0 0 30 54" fill="none">
              <defs>
                <linearGradient id="saveRibbonSilk" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#e8405c" />
                  <stop offset="56%" stopColor="#b81d38" />
                  <stop offset="100%" stopColor="#7c0f24" />
                </linearGradient>
              </defs>
              <path
                d="M3 0 H27 V49 L15 40 L3 49 Z"
                fill="url(#saveRibbonSilk)"
                stroke="#2b163e"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M7.5 2 V42 M22.5 2 V42"
                stroke="#ffcf56"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
              <path
                d="M15 16 L19 22 L15 28 L11 22 Z"
                fill="#ffe484"
                stroke="#2b163e"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="save-header-brand">
            <span className="save-emblem-medallion" aria-hidden="true">
              <IconSaveJournal size={26} />
            </span>
            <div className="save-header-text">
              <span className="save-journal-eyebrow">
                BUKU JURNAL EKSPEDISI · SAVE 1 - SAVE {Math.max(5, slots.length)}
              </span>
              <h2>
                {mode === 'TITLE'
                  ? 'Pilih Slot Petualangan'
                  : 'Simpan & Muat Progres Petualangan'}
              </h2>
              <p className="save-journal-subtitle">
                {mode === 'TITLE'
                  ? 'Lanjutkan ekspedisi pada slot tersimpan atau mulai perjalanan baru di slot kosong.'
                  : 'Simpan progres peta & kabut awan ke slot aktif, salin ke slot lain, atau muat slot berbeda.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="save-wax-close"
            onClick={requestClose}
            aria-label="Tutup"
          >
            <IconCloseX size={14} />
          </button>
        </header>

        {/* Clipped Inner Ruled Parchment Scroll Body */}
        <div className="save-journal-scroll-body save-journal-scroll">
          {/* Bar Simpan Cepat saat modal dibuka dari dalam Peta / Pertarungan */}
          {mode === 'ADVENTURE' && onSaveToSlot && (
            <div className="save-quick-strip">
              <div className="save-quick-copy">
                <strong>
                  {activeSlot
                    ? `Slot Aktif: ${activeSlot.label}`
                    : 'Belum ada slot aktif: pilih salah satu slot di bawah untuk menyimpan'}
                </strong>
                <span>
                  Auto-save berjalan otomatis tiap aksi penting, dan Anda juga bisa menyimpan manual kapan saja.
                </span>
              </div>
              {activeSlot && (
                <button
                  type="button"
                  className="save-action-btn btn-save-now"
                  disabled={busy}
                  onClick={() => {
                    soundEngine.playClick();
                    setConfirm(null);
                    void onSaveToSlot(activeSlot.slot_id);
                  }}
                >
                  <IconSaveJournal size={15} />
                  <span>Simpan ke {activeSlot.label}</span>
                </button>
              )}
            </div>
          )}

          {/* Daftar 5 Slot Save (Save 1 .. Save 5) */}
          <div className="save-slot-list">
            {slots.map((slot) => {
              const isActive = activeSlotId === slot.slot_id;
              const statusInfo = STATUS_META[slot.status] ?? STATUS_META.MAP;

              return (
                <div
                  key={slot.slot_id}
                  className={`save-slot-card ${slot.is_empty ? 'is-empty' : ''} ${isActive ? 'is-active' : ''}`}
                  onMouseEnter={() => soundEngine.playSquishHover(slot.slot_id % 5)}
                >
                  <div className="save-slot-main">
                    <div className="save-slot-title-row">
                      <span className="save-slot-badge">{slot.label}</span>
                      {isActive && (
                        <span className="save-pill pill-active">
                          <IconStar size={13} />
                          <span>AKTIF</span>
                        </span>
                      )}
                      {!slot.is_empty && (
                        <>
                          <span className="save-pill pill-stage">
                            Wilayah W{slot.unlocked_stage}
                          </span>
                          <span className={`save-pill ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </>
                      )}
                    </div>

                    {slot.is_empty ? (
                      <p className="save-slot-empty-hint">Slot Kosong...</p>
                    ) : (
                      <div className="save-slot-meta">
                        <span className="save-meta-item">
                          <IconFlagProgress size={15} />
                          <span>
                            {slot.cleared_count}/{slot.total_stages} Tahap Selesai
                          </span>
                        </span>
                        <span className="save-meta-item">
                          <IconStoryHeart size={15} />
                          <span>
                            {slot.player_stability}/{slot.max_stability}
                          </span>
                        </span>
                        {slot.status === 'COMBAT' && slot.active_enemy_name && (
                          <span className="save-meta-item">
                            <IconSwordCross size={15} />
                            <span>
                              {slot.active_enemy_name} (Giliran {slot.active_turn})
                            </span>
                          </span>
                        )}
                        {slot.preset_name && slot.preset_name !== 'Standar (Default)' && (
                          <span className="save-meta-item">
                            <IconAlchemyFlask size={15} />
                            <span>{slot.preset_name}</span>
                          </span>
                        )}
                        <span className="save-meta-item">
                          <IconClockMini size={15} />
                          <span>{formatTimestamp(slot.updated_at)}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Tombol Aksi per Slot */}
                  <div className="save-slot-actions">
                    {slot.is_empty ? (
                      mode === 'TITLE' ? (
                        <button
                          type="button"
                          className="save-action-btn btn-new"
                          disabled={busy}
                          onClick={() => {
                            soundEngine.playClick();
                            setConfirm(null);
                            void onNewGame(slot.slot_id);
                          }}
                        >
                          <IconSparkleStar size={14} />
                          <span>Permainan Baru</span>
                        </button>
                      ) : (
                        <>
                          {onSaveToSlot && (
                            <button
                              type="button"
                              className="save-action-btn btn-save-now"
                              disabled={busy}
                              onClick={() => {
                                soundEngine.playClick();
                                setConfirm(null);
                                void onSaveToSlot(slot.slot_id);
                              }}
                            >
                              <IconSaveJournal size={15} />
                              <span>Simpan di Sini</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="save-action-btn btn-new"
                            disabled={busy}
                            onClick={() => {
                              soundEngine.playClick();
                              setConfirm(null);
                              void onNewGame(slot.slot_id);
                            }}
                          >
                            <IconSparkleStar size={14} />
                            <span>Baru (W1)</span>
                          </button>
                        </>
                      )
                    ) : (
                      <>
                        {/* Aksi Utama saat Mode Peta/Petualangan: Simpan di Slot Ini */}
                        {mode === 'ADVENTURE' && onSaveToSlot && (
                          isConfirming('overwrite_save', slot.slot_id) ? (
                            <>
                              <button
                                type="button"
                                className="save-action-btn btn-confirm"
                                disabled={busy}
                                onClick={() => {
                                  soundEngine.playClick();
                                  setConfirm(null);
                                  void onSaveToSlot(slot.slot_id);
                                }}
                              >
                                Timpa {slot.label}?
                              </button>
                              <button
                                type="button"
                                className="save-action-btn btn-cancel"
                                onClick={() => {
                                  soundEngine.playClick();
                                  setConfirm(null);
                                }}
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="save-action-btn btn-save-now"
                              disabled={busy}
                              onClick={() => {
                                soundEngine.playClick();
                                if (isActive) {
                                  setConfirm(null);
                                  void onSaveToSlot(slot.slot_id);
                                } else {
                                  setConfirm({ kind: 'overwrite_save', slotId: slot.slot_id });
                                }
                              }}
                            >
                              <IconSaveJournal size={15} />
                              <span>{isActive ? 'Simpan' : 'Simpan Sini'}</span>
                            </button>
                          )
                        )}

                        {/* Tombol Muat / Lanjutkan */}
                        <button
                          type="button"
                          className="save-action-btn btn-load"
                          disabled={busy}
                          onClick={() => {
                            soundEngine.playClick();
                            setConfirm(null);
                            void onLoadSlot(slot.slot_id);
                          }}
                        >
                          {slot.status === 'DEFEAT' ? (
                            <>
                              <IconRewindKey size={15} />
                              <span>Mulai Ulang (W1)</span>
                            </>
                          ) : mode === 'TITLE' ? (
                            <>
                              <IconStatusReady size={14} />
                              <span>Lanjutkan</span>
                            </>
                          ) : (
                            <>
                              <IconFolderLoad size={15} />
                              <span>Muat</span>
                            </>
                          )}
                        </button>

                        {/* Tombol Permainan Baru (Timpa) khusus di Menu Utama */}
                        {mode === 'TITLE' &&
                          (isConfirming('overwrite_new', slot.slot_id) ? (
                            <>
                              <button
                                type="button"
                                className="save-action-btn btn-confirm"
                                disabled={busy}
                                onClick={() => {
                                  soundEngine.playClick();
                                  setConfirm(null);
                                  void onNewGame(slot.slot_id);
                                }}
                              >
                                Timpa {slot.label}?
                              </button>
                              <button
                                type="button"
                                className="save-action-btn btn-cancel"
                                onClick={() => {
                                  soundEngine.playClick();
                                  setConfirm(null);
                                }}
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="save-action-btn btn-new"
                              disabled={busy}
                              onClick={() => {
                                soundEngine.playClick();
                                setConfirm({ kind: 'overwrite_new', slotId: slot.slot_id });
                              }}
                            >
                              <IconSparkleStar size={14} />
                              <span>Baru</span>
                            </button>
                          ))}

                        {/* Tombol Hapus dengan konfirmasi 2 langkah */}
                        {isConfirming('delete', slot.slot_id) ? (
                          <>
                            <button
                              type="button"
                              className="save-action-btn btn-confirm"
                              disabled={busy}
                              onClick={() => {
                                soundEngine.playClick();
                                setConfirm(null);
                                void onDeleteSlot(slot.slot_id);
                              }}
                            >
                              Yakin Hapus?
                            </button>
                            <button
                              type="button"
                              className="save-action-btn btn-cancel"
                              onClick={() => {
                                soundEngine.playClick();
                                setConfirm(null);
                              }}
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="save-action-btn btn-danger"
                            disabled={busy}
                            onClick={() => {
                              soundEngine.playClick();
                              setConfirm({ kind: 'delete', slotId: slot.slot_id });
                            }}
                            title={`Hapus ${slot.label}`}
                          >
                            <IconTrashBin size={14} />
                            <span>Hapus</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Slim Emerald Leather Bottom Binding Edge */}
        <div className="save-journal-bottom-edge" aria-hidden="true" />
      </div>
    </div>
  );
};
