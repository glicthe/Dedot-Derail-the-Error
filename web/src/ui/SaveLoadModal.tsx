import React, { useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { SaveSlotSummary, SaveStatus } from '../types/game.ts';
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

type ConfirmAction =
  | { kind: 'delete'; slotId: number }
  | { kind: 'overwrite_new'; slotId: number }
  | { kind: 'overwrite_save'; slotId: number }
  | null;

const STATUS_META: Record<SaveStatus, { label: string; cls: string }> = {
  EMPTY: { label: 'Kosong', cls: '' },
  MAP: { label: 'Di Peta', cls: 'pill-status-map' },
  COMBAT: { label: 'Dalam Pertarungan', cls: 'pill-status-combat' },
  VICTORY: { label: 'Menang Kampanye', cls: 'pill-status-victory' },
  DEFEAT: { label: 'Kalah · Reset W1', cls: 'pill-status-defeat' },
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
  const [confirm, setConfirm] = useState<ConfirmAction>(null);

  const activeSlot = slots.find((s) => s.slot_id === activeSlotId) ?? null;

  const isConfirming = (kind: NonNullable<ConfirmAction>['kind'], slotId: number): boolean =>
    confirm !== null && confirm.kind === kind && confirm.slotId === slotId;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="storybook-modal save-journal-modal"
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'TITLE' ? 'Pilih Slot Petualangan' : 'Simpan & Muat Progres'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="storybook-modal-header">
          <div>
            <span className="storybook-eyebrow">
              BUKU JURNAL EKSPEDISI · SAVE 1 – SAVE {Math.max(5, slots.length)}
            </span>
            <h2>
              {mode === 'TITLE'
                ? 'Pilih Slot Petualangan'
                : 'Simpan & Muat Progres Petualangan'}
            </h2>
            <p className="storybook-subtitle">
              {mode === 'TITLE'
                ? 'Lanjutkan ekspedisi pada slot tersimpan atau mulai perjalanan baru di slot kosong.'
                : 'Simpan progres peta & kabut awan ke slot aktif, salin ke slot lain, atau muat slot berbeda.'}
            </p>
          </div>
          <button
            type="button"
            className="btn-bubble-close"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        {/* Bar Simpan Cepat saat modal dibuka dari dalam Peta / Pertarungan */}
        {mode === 'ADVENTURE' && onSaveToSlot && (
          <div className="save-quick-strip">
            <div className="save-quick-copy">
              <strong>
                {activeSlot
                  ? `Slot Aktif: ${activeSlot.label}`
                  : 'Belum ada slot aktif — pilih salah satu slot di bawah untuk menyimpan'}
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
                💾 Simpan ke {activeSlot.label}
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
              >
                <div className="save-slot-main">
                  <div className="save-slot-title-row">
                    <span className="save-slot-badge">{slot.label}</span>
                    {isActive && <span className="save-pill pill-active">★ AKTIF</span>}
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
                    <p className="save-slot-empty-hint">
                      Slot kosong — siap memulai ekspedisi baru dari Istana Mainan Dedot (Wilayah W1).
                    </p>
                  ) : (
                    <div className="save-slot-meta">
                      <span>
                        🚩 {slot.cleared_count}/{slot.total_stages} Tahap Selesai
                      </span>
                      <span>
                        ❤ {slot.player_stability}/{slot.max_stability}
                      </span>
                      {slot.status === 'COMBAT' && slot.active_enemy_name && (
                        <span>
                          ⚔ {slot.active_enemy_name} (Giliran {slot.active_turn})
                        </span>
                      )}
                      {slot.preset_name && slot.preset_name !== 'Standar (Default)' && (
                        <span>⚗ {slot.preset_name}</span>
                      )}
                      <span>🕒 {formatTimestamp(slot.updated_at)}</span>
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
                        ✦ Permainan Baru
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
                            💾 Simpan di Sini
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
                          ✦ Baru (W1)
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
                              onClick={() => setConfirm(null)}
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
                            💾 {isActive ? 'Simpan' : 'Simpan Sini'}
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
                        {slot.status === 'DEFEAT'
                          ? '↺ Mulai Ulang (W1)'
                          : mode === 'TITLE'
                            ? '▶ Lanjutkan'
                            : '📂 Muat'}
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
                              onClick={() => setConfirm(null)}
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
                            Baru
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
                            onClick={() => setConfirm(null)}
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
                          Hapus
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="save-modal-footer-note">
          <strong>Aturan Roguelike:</strong> Progres wilayah (kabut awan W1–W5) dan kondisi tengah
          pertarungan tersimpan otomatis di database lokal SQLite. Apabila <em>System Stability</em>{' '}
          turun ke 0 saat bertarungan, ekspedisi pada slot tersebut gugur dan dimulai ulang dari Wilayah W1.
        </div>
      </div>
    </div>
  );
};
