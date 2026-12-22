import React from 'react';
import type { CombatPayload } from '../types/game.ts';

interface AcademicModalProps {
  combat: CombatPayload;
  onClose: () => void;
}

function fmt(v: number | null | undefined, prec = 6): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '∞';
  return Number(v.toFixed(prec)).toString();
}

export const AcademicModal: React.FC<AcademicModalProps> = ({ combat, onClose }) => {
  const last = combat.last_result;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="storybook-modal storybook-spread" onClick={(e) => e.stopPropagation()}>
        <div className="storybook-modal-header">
          <div>
            <span className="storybook-eyebrow">MODE AKADEMIK [F1 / TAB] · BUKU CATATAN HITUNGAN</span>
            <h2>Jejak Rumus &amp; Iterasi Komputasi Numerik</h2>
          </div>
          <button type="button" className="btn-bubble-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="codex-two-pages">
          {/* Halaman Kiri: Rumus & Langkah Terakhir */}
          <div className="codex-page">
            <h3>Hasil Solver Terakhir</h3>
            {last ? (
              <>
                <div className="codex-method-heading">{last.method_name}</div>
                <div className="codex-formula-box">{last.formula_display}</div>
                <div className="codex-kv-row">
                  <span>xₙ₊₁ = <code>{fmt(last.next_x, 5)}</code></span>
                  <span>Galat = <code>{fmt(last.current_error, 6)}</code></span>
                  {last.computed_value !== null && (
                    <span>Nilai = <code>{fmt(last.computed_value, 5)}</code></span>
                  )}
                  {(last.block_area ?? 0) > 0 && (
                    <span>Luas Perisai = <code>{fmt(last.block_area, 3)}</code></span>
                  )}
                </div>
                <ol className="codex-steps-list">
                  {last.steps_log.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="codex-muted">
                Belum ada kartu yang dimainkan. Mainkan kartu numerik untuk memeriksa rumus dan jejak iterasi secara langsung.
              </p>
            )}
          </div>

          {/* Halaman Kanan: Log Riwayat Iterasi */}
          <div className="codex-page codex-page-right">
            <h3>Riwayat Catatan Pertarungan ({combat.academic_log.length} baris)</h3>
            <div className="codex-log-scroll">
              {combat.academic_log.length === 0 ? (
                <p className="codex-muted">Catatan masih kosong.</p>
              ) : (
                combat.academic_log.slice(-40).map((entry, idx) => (
                  <div key={idx} className="codex-log-entry">
                    {entry}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
