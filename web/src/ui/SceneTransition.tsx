/**
 * Sistem Transisi Layar Storybook · "Dedot: Derail the Error"
 *
 * 2 Varian Berbeda:
 *   1. `iris` (Main Menu -> Peta Dunia):
 *      Lingkaran 007 Iris Wipe berbingkai jahit emas + segel mahkota kardus memantul elastis.
 *   2. `steam_curtain` (Peta Dunia pasca Kereta Tiba -> Arena Combat):
 *      Tirai Beludru Stasiun Kereta ber-rumbai emas + Semburan Awan Uap Storybook berlapis
 *      menyapu masuk dari kiri & kanan, mengecap Stempel Tiket Konduktor Kuningan
 *      (`🚂 TIBA DI STASIUN`), lalu tersingkap megah membuka Arena Pertarungan!
 */

import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import { gameFeel } from '../scene/GameFeel.ts';

export type TransitionVariant = 'iris' | 'steam_curtain';

export interface TransitionRequest {
  id: number;
  label: string;
  sublabel?: string;
  variant?: TransitionVariant;
  onMidpoint: () => void;
}

interface SceneTransitionProps {
  request: TransitionRequest | null;
  onComplete: () => void;
}

type Phase = 'idle' | 'closing' | 'hold' | 'opening';

export const SceneTransition: React.FC<SceneTransitionProps> = ({ request, onComplete }) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [label, setLabel] = useState('');
  const [sublabel, setSublabel] = useState('');
  const [variant, setVariant] = useState<TransitionVariant>('iris');
  const activeIdRef = useRef<number>(0);

  useEffect(() => {
    if (!request || request.id === activeIdRef.current) return;
    activeIdRef.current = request.id;

    if (gameFeel.getSettings().reduceMotion) {
      request.onMidpoint();
      onComplete();
      return;
    }

    const v: TransitionVariant = request.variant ?? 'iris';
    setVariant(v);
    setLabel(request.label);
    setSublabel(request.sublabel ?? '');
    setPhase('closing');

    if (v === 'steam_curtain') {
      soundEngine.playSteamCurtain('close');
    } else {
      soundEngine.playIrisTransition('close');
    }

    const closeMs = v === 'steam_curtain' ? 480 : 460;
    const holdMs = v === 'steam_curtain' ? 920 : 760;
    const totalMs = v === 'steam_curtain' ? 1480 : 1280;

    const tHold = window.setTimeout(() => {
      setPhase('hold');
      request.onMidpoint();
    }, closeMs);

    const tOpen = window.setTimeout(() => {
      setPhase('opening');
      if (v === 'steam_curtain') {
        soundEngine.playSteamCurtain('open');
      } else {
        soundEngine.playIrisTransition('open');
      }
    }, holdMs);

    const tDone = window.setTimeout(() => {
      setPhase('idle');
      onComplete();
    }, totalMs);

    return () => {
      window.clearTimeout(tHold);
      window.clearTimeout(tOpen);
      window.clearTimeout(tDone);
    };
  }, [request, onComplete]);

  if (phase === 'idle') return null;

  if (variant === 'steam_curtain') {
    return (
      <div className={`steam-curtain-layer phase-${phase}`} aria-hidden="true">
        {/* Tirai Beludru Stasiun Kiri & Kanan ber-lis emas jahit */}
        <div className="curtain-wing wing-left">
          <div className="curtain-gold-trim" />
          <div className="curtain-tassel-strip" />
        </div>
        <div className="curtain-wing wing-right">
          <div className="curtain-gold-trim" />
          <div className="curtain-tassel-strip" />
        </div>

        {/* Semburan Awan Uap Storybook berlapis */}
        <div className="curtain-steam-ring">
          <span className="c-puff p1" />
          <span className="c-puff p2" />
          <span className="c-puff p3" />
          <span className="c-puff p4" />
          <span className="c-puff p5" />
          <span className="c-puff p6" />
        </div>

        {/* Stempel Tiket Konduktor Kuningan Memantul Elastis (Pop-In / Pop-Out!) */}
        <div className="curtain-ticket-stamp">
          <div className="stamp-brass-badge">
            <span className="stamp-train-icon">🚂</span>
            <span className="stamp-eyebrow">TIBA DI STASIUN</span>
            <strong>{label}</strong>
            {sublabel && <small>{sublabel}</small>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`iris-transition-layer phase-${phase}`} aria-hidden="true">
      {/* Lubang Lingkaran 007 sejati (Main Menu -> Peta Dunia) */}
      <div className="iris-aperture-hole">
        <div className="iris-aperture-stitch" />
      </div>

      {/* Segel Kardus & Mahkota Emas memantul elastis di tengah */}
      <div className="iris-center-emblem">
        <div className="iris-cardboard-seal">
          <span className="iris-crown-icon">♛</span>
        </div>
        {label && <div className="iris-caption-pill">{label}</div>}
      </div>
    </div>
  );
};
