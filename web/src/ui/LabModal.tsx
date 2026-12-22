import React, { useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { ExperimentConfigData } from '../types/game.ts';

interface LabModalProps {
  config: ExperimentConfigData;
  presets: ExperimentConfigData[];
  onApply: (payload: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

export const LabModal: React.FC<LabModalProps> = ({ config, presets, onApply, onClose }) => {
  const [draft, setDraft] = useState<ExperimentConfigData>({ ...config });
  const [saving, setSaving] = useState(false);

  const selectPreset = (p: ExperimentConfigData) => {
    soundEngine.playClick();
    setDraft({ ...p, rng_seed: draft.rng_seed });
  };

  const handleApply = async () => {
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
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const setManualField = <K extends keyof ExperimentConfigData>(key: K, val: ExperimentConfigData[K]) => {
    setDraft((prev) => ({
      ...prev,
      preset_id: 'custom',
      preset_name: 'Kustom (Manual)',
      [key]: val,
    }));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="storybook-modal storybook-spread" onClick={(e) => e.stopPropagation()}>
        <div className="storybook-modal-header">
          <div>
            <span className="storybook-eyebrow">LAB PARAMETER [L] · PERBANDINGAN KONFIGURASI A vs B</span>
            <h2>Uji Sensitivitas Satu Parameter Sekaligus</h2>
          </div>
          <button type="button" className="btn-bubble-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="codex-two-pages">
          {/* Halaman Kiri: Daftar Preset 1-Klik */}
          <div className="codex-page">
            <h3>Preset Pengujian (1-Klik)</h3>
            <div className="codex-preset-list">
              {presets.map((p) => (
                <button
                  key={p.preset_id}
                  type="button"
                  className={`codex-preset-btn ${draft.preset_id === p.preset_id ? 'is-active' : ''}`}
                  onClick={() => selectPreset(p)}
                >
                  <strong>{p.preset_name}</strong>
                  <span>{p.description}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Halaman Kanan: Kontrol Parameter Granular */}
          <div className="codex-page codex-page-right">
            <h3>
              Konfigurasi Terpilih: <span className="codex-crimson-text">{draft.preset_name}</span>
            </h3>
            <div className="codex-fields-grid">
              <label className="codex-field">
                <span>RNG Seed (Reproducible)</span>
                <input
                  type="number"
                  placeholder="Acak"
                  value={draft.rng_seed ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      rng_seed: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                />
              </label>

              <label className="codex-field">
                <span>Harmonik Fourier N (Mod 2)</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  step={1}
                  value={draft.fourier_harmonics}
                  onChange={(e) => setManualField('fourier_harmonics', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Toleransi ε (Mod 3)</span>
                <input
                  type="number"
                  min={0.00001}
                  max={0.5}
                  step={0.005}
                  value={draft.epsilon}
                  onChange={(e) => setManualField('epsilon', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Partisi Awal n (Mod 5)</span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  step={1}
                  value={draft.initial_partition_n}
                  onChange={(e) => setManualField('initial_partition_n', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Langkah Turunan h (Mod 6)</span>
                <input
                  type="number"
                  min={0.01}
                  max={2.0}
                  step={0.05}
                  value={draft.derivative_h}
                  onChange={(e) => setManualField('derivative_h', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Langkah Euler h (Mod 7)</span>
                <input
                  type="number"
                  min={0.05}
                  max={1.5}
                  step={0.05}
                  value={draft.ode_euler_h}
                  onChange={(e) => setManualField('ode_euler_h', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Langkah RK4 h (Mod 7)</span>
                <input
                  type="number"
                  min={0.05}
                  max={1.5}
                  step={0.05}
                  value={draft.ode_rk4_h}
                  onChange={(e) => setManualField('ode_rk4_h', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Learning Rate α (Mod 10)</span>
                <input
                  type="number"
                  min={0.01}
                  max={1.5}
                  step={0.02}
                  value={draft.initial_alpha}
                  onChange={(e) => setManualField('initial_alpha', Number(e.target.value))}
                />
              </label>

              <label className="codex-field">
                <span>Suhu Awal SA T₀ (Mod 10)</span>
                <input
                  type="number"
                  min={0.5}
                  max={50}
                  step={1.0}
                  value={draft.sa_temperature}
                  onChange={(e) => setManualField('sa_temperature', Number(e.target.value))}
                />
              </label>
            </div>

            <div className="codex-lab-footer">
              <button type="button" className="btn-wood-secondary" onClick={onClose}>
                Batal
              </button>
              <button
                type="button"
                className="btn-toy-primary"
                disabled={saving}
                onClick={handleApply}
              >
                {saving ? 'Menerapkan...' : 'Terapkan & Muat Ulang'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
