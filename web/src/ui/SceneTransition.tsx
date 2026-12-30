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
import { IconSteamTrain } from './MapCraftIcons.tsx';
import { VelvetBloomCurtainCanvas } from './VelvetBloomCurtainCanvas.tsx';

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

const STEAM_CURTAIN_CLOSE_MS = 520;
const STEAM_CURTAIN_HOLD_MS = 1040;
const STEAM_CURTAIN_TOTAL_MS = 1720;

export const SceneTransition: React.FC<SceneTransitionProps> = ({ request, onComplete }) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [label, setLabel] = useState('');
  const [sublabel, setSublabel] = useState('');
  const [variant, setVariant] = useState<TransitionVariant>('iris');
  const [activeTransitionId, setActiveTransitionId] = useState<number>(0);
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
    setActiveTransitionId(request.id);
    setLabel(request.label);
    setSublabel(request.sublabel ?? '');
    setPhase('closing');

    if (v === 'steam_curtain') {
      soundEngine.playSteamCurtain('close');
    } else {
      soundEngine.playIrisTransition('close');
    }

    const closeMs = v === 'steam_curtain' ? STEAM_CURTAIN_CLOSE_MS : 460;
    const holdMs = v === 'steam_curtain' ? STEAM_CURTAIN_HOLD_MS : 760;
    const totalMs = v === 'steam_curtain' ? STEAM_CURTAIN_TOTAL_MS : 1280;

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
        {/* Tirai Beludru Berombak + Golden Steam Bloom + Pita Sutra + Debu Bintang */}
        <VelvetBloomCurtainCanvas
          key={activeTransitionId}
          transitionId={activeTransitionId}
          closeMs={STEAM_CURTAIN_CLOSE_MS}
          holdMs={STEAM_CURTAIN_HOLD_MS}
          totalMs={STEAM_CURTAIN_TOTAL_MS}
        />

        {/* Stempel Tiket Konduktor Kuningan Bercahaya Hangat (Bloom-In / Bloom-Out!) */}
        <div className="curtain-ticket-stamp">
          <div className="stamp-bloom-halo" aria-hidden="true" />
          <div className="stamp-brass-badge">
            <div className="stamp-sheen" aria-hidden="true" />
            <div className="stamp-train-medallion">
              <IconSteamTrain size={34} />
            </div>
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
