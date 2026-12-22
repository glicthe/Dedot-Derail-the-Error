import React from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { HintRecommendationData } from '../types/game.ts';

interface HintModalProps {
  hint: HintRecommendationData;
  onPlayCard: (handIndex: number) => void;
  onClose: () => void;
}

export const HintModal: React.FC<HintModalProps> = ({ hint, onPlayCard, onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="storybook-modal" onClick={(e) => e.stopPropagation()}>
        <div className="storybook-modal-header">
          <div>
            <span className="storybook-eyebrow">PETUNJUK STRATEGI DEDOT [I]</span>
            <h2>{hint.title}</h2>
          </div>
          <button type="button" className="btn-bubble-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="codex-analysis-copy">{hint.enemy_analysis}</p>

        {hint.live_warnings.length > 0 && (
          <div className="codex-warnings">
            {hint.live_warnings.map((w, i) => (
              <div key={i} className="codex-warning-entry">
                ⚠ {w}
              </div>
            ))}
          </div>
        )}

        <div className="codex-section">
          <h3>Rekomendasi Kartu di Tangan</h3>
          {hint.recommended_cards.length === 0 ? (
            <p className="codex-muted">
              Tidak ada kartu yang dapat dimainkan saat ini. Pertimbangkan untuk mengakhiri giliran [E].
            </p>
          ) : (
            <div className="codex-hint-list">
              {hint.recommended_cards.map((rec) => (
                <div key={`${rec.card_id}_${rec.hand_index}`} className="codex-hint-row">
                  <div className="codex-hint-meta">
                    <span className="codex-prio-seal">{rec.priority_label}</span>
                    <strong>
                      [{rec.hand_index + 1}] {rec.card_name}
                    </strong>
                    <span className="codex-cost-tag">{rec.flops_cost} FLOPS</span>
                    <p>{rec.reason}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-toy-primary btn-compact"
                    onClick={() => {
                      soundEngine.playClick();
                      onClose();
                      onPlayCard(rec.hand_index);
                    }}
                  >
                    Mainkan
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {hint.recommended_combos.length > 0 && (
          <div className="codex-section">
            <h3>Rangkaian Kombo Disarankan</h3>
            <ul className="codex-combo-list">
              {hint.recommended_combos.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
