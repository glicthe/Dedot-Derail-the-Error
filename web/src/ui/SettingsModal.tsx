import React, { useEffect, useRef, useState } from 'react';
import { soundEngine, type AudioMixerSettings } from '../audio/SoundEngine.ts';
import { gameFeel, type AccessibilitySettings } from '../scene/GameFeel.ts';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const [audio, setAudio] = useState<AudioMixerSettings>(() => soundEngine.getSettings());
  const [access, setAccess] = useState<AccessibilitySettings>(() => gameFeel.getSettings());
  const firstFocusRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    firstFocusRef.current?.focus();
    const unsubA = soundEngine.subscribe(setAudio);
    const unsubF = gameFeel.subscribe(setAccess);
    return () => {
      unsubA();
      unsubF();
    };
  }, []);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Setelan Audio dan Aksesibilitas">
      <div className="storybook-modal settings-storybook" onClick={(e) => e.stopPropagation()}>
        <div className="storybook-modal-header">
          <div>
            <span className="storybook-eyebrow">SETELAN NIGHTMARY TOYBOX</span>
            <h2>Musik 5-Ruangan &amp; Aksesibilitas</h2>
            <p className="storybook-subtitle">
              Mixer multi-bus kuadrat (Master / Musik Adaptif per Stage / Efek Mainan) &amp; kontrol gerak (WCAG 2.3.1).
            </p>
          </div>
          <button type="button" className="btn-bubble-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>

        <div className="settings-columns">
          <section className="settings-section">
            <h3>Mixer Audio Multi-Bus</h3>

            <label className="settings-slider-row">
              <span>Volume Utama ({Math.round(audio.master * 100)}%)</span>
              <input
                ref={firstFocusRef}
                type="range"
                min={0}
                max={100}
                value={Math.round(audio.master * 100)}
                onChange={(e) => soundEngine.updateSettings({ master: Number(e.target.value) / 100, muted: false })}
              />
            </label>

            <label className="settings-slider-row">
              <span>Musik Ruangan ({Math.round(audio.music * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audio.music * 100)}
                onChange={(e) => soundEngine.updateSettings({ music: Number(e.target.value) / 100 })}
              />
            </label>

            <label className="settings-slider-row">
              <span>Efek Suara &amp; Lebur ({Math.round(audio.sfx * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audio.sfx * 100)}
                onChange={(e) => {
                  soundEngine.updateSettings({ sfx: Number(e.target.value) / 100 });
                  soundEngine.playCardHover();
                }}
              />
            </label>

            <label className="settings-check-row">
              <input
                type="checkbox"
                checked={audio.muted}
                onChange={(e) => soundEngine.updateSettings({ muted: e.target.checked })}
              />
              <span>Bisukan seluruh suara [S]</span>
            </label>
          </section>

          <section className="settings-section">
            <h3>Kenyamanan Visual &amp; Kamera 2.5D</h3>

            <label className="settings-slider-row">
              <span>Kekuatan Getaran Layar ({Math.round(access.shakeStrength * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(access.shakeStrength * 100)}
                onChange={(e) => gameFeel.updateSettings({ shakeStrength: Number(e.target.value) / 100 })}
              />
            </label>

            <label className="settings-check-row">
              <input
                type="checkbox"
                checked={access.reduceFlashing}
                onChange={(e) => gameFeel.updateSettings({ reduceFlashing: e.target.checked })}
              />
              <span>Kurangi Kilatan Hantaman (tint malam lembut)</span>
            </label>

            <label className="settings-check-row">
              <input
                type="checkbox"
                checked={access.reduceMotion}
                onChange={(e) => gameFeel.updateSettings({ reduceMotion: e.target.checked })}
              />
              <span>Matikan Parallax Kursor, Shockwave &amp; Hit-Stop</span>
            </label>
          </section>
        </div>

        <div className="outcome-actions">
          <button type="button" className="btn-toy-primary" onClick={onClose}>
            Simpan &amp; Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
};
