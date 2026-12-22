import React, { useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { CardData } from '../types/game.ts';
import { CardSvgArt } from './CardSvgArt.tsx';

interface CardHandProps {
  cards: CardData[];
  flops: number;
  maxFlops: number;
  drawCount: number;
  discardCount: number;
  exhaustCount: number;
  disabled: boolean;
  highlightedIndices: number[];
  onPlayCard: (index: number) => void;
}

const TYPE_STYLE: Record<
  CardData['card_type'],
  { color: string; sealBg: string; patchBg: string; badge: string }
> = {
  Attack: { color: '#d9384a', sealBg: '#b82538', patchBg: '#fde8eb', badge: 'PANAH' },
  Skill: { color: '#3b82d6', sealBg: '#255da6', patchBg: '#e8f3fe', badge: 'PERISAI' },
  Modifier: { color: '#8652cc', sealBg: '#6234a3', patchBg: '#f2eafd', badge: 'SIHIR' },
  Status: { color: '#a82a44', sealBg: '#7a192e', patchBg: '#fae6ea', badge: 'MIMPI' },
};

const StitchedCard: React.FC<{
  card: CardData;
  fanAngle: number;
  fanY: number;
  disabled: boolean;
  isHighlighted: boolean;
  onPlay: () => void;
}> = ({ card, fanAngle, fanY, disabled, isHighlighted, onPlay }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
  const style = TYPE_STYLE[card.card_type] ?? TYPE_STYLE.Skill;
  const playable = card.can_play && !disabled;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width);
    const py = (e.clientY - r.top) / Math.max(1, r.height);
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 20,
      gx: px * 100,
      gy: py * 100,
      hover: true,
    });
  };

  const handleMouseEnter = () => {
    soundEngine.playCardHover();
    setTilt((prev) => ({ ...prev, hover: true }));
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
  };

  const transformStyle = tilt.hover
    ? `translateY(-44px) scale(1.13) perspective(760px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
    : `translateY(${fanY}px) rotate(${fanAngle}deg)`;

  return (
    <button
      type="button"
      className={[
        'flashcard-item',
        `card-kind-${card.card_type.toLowerCase()}`,
        playable ? 'is-playable' : 'is-blocked',
        isHighlighted ? 'is-hinted' : '',
        tilt.hover ? 'is-hovered' : '',
      ].join(' ')}
      style={
        {
          transform: transformStyle,
          '--card-pigment': style.color,
          '--seal-bg': style.sealBg,
          '--patch-bg': style.patchBg,
          '--glare-x': `${tilt.gx}%`,
          '--glare-y': `${tilt.gy}%`,
        } as React.CSSProperties
      }
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        if (disabled) return;
        if (!card.can_play) {
          soundEngine.playSpell('divergence');
          return;
        }
        onPlay();
      }}
      title={playable ? `Mainkan [${card.index + 1}] ${card.name}` : card.blocked_reason || 'Tidak dapat dimainkan'}
    >
      <div className="card-foil-glint" />

      {/* Kancing Jahit Biaya FLOPS */}
      <div className="card-cost-pip" title={`Biaya ${card.flops_cost} FLOPS`}>
        <span>{card.unplayable ? '×' : card.flops_cost}</span>
      </div>

      <div className="card-key-num">{card.index + 1}</div>

      <div className="card-plate-window">
        <CardSvgArt cardId={card.card_id} accent={style.color} />
      </div>

      <div className="card-rubric-title">{card.name}</div>

      <div className="card-rubric-meta">
        <span>{style.badge}</span>
        <span>·</span>
        <span>{card.module.split(':')[0]}</span>
      </div>

      <div className="card-vellum-copy">
        <p>{card.description}</p>
        {!card.can_play && card.blocked_reason && (
          <div className="card-blocked-note">{card.blocked_reason}</div>
        )}
      </div>
    </button>
  );
};

export const CardHand: React.FC<CardHandProps> = ({
  cards,
  flops,
  maxFlops,
  drawCount,
  discardCount,
  exhaustCount,
  disabled,
  highlightedIndices,
  onPlayCard,
}) => {
  const n = cards.length;
  return (
    <div className="combat-bottom-dock">
      <div className="flops-cluster">
        <div className="star-energy-badge" title="Energi Komputasi (FLOPS)">
          <div className="star-energy-ring" />
          <div className="star-energy-value">
            <strong>{flops}</strong>
            <span>/{maxFlops}</span>
          </div>
          <div className="star-energy-label">FLOPS</div>
        </div>

        <div className="toy-pile-tag" title="Kantong Kartu Ambil (Draw)">
          <span>Kotak</span>
          <strong>{drawCount}</strong>
        </div>
      </div>

      <div className="card-fan" role="list" aria-label="Kartu di Tangan">
        {cards.map((card, i) => {
          const mid = (n - 1) / 2;
          const offset = i - mid;
          const fanAngle = n <= 1 ? 0 : offset * Math.min(3.6, 18 / Math.max(1, n));
          const fanY = Math.abs(offset) * Math.abs(offset) * 2.5;
          return (
            <StitchedCard
              key={`${card.card_id}_${card.index}`}
              card={card}
              fanAngle={fanAngle}
              fanY={fanY}
              disabled={disabled}
              isHighlighted={highlightedIndices.includes(card.index)}
              onPlay={() => onPlayCard(card.index)}
            />
          );
        })}
      </div>

      <div className="discard-cluster">
        <div className="toy-pile-tag" title="Keranjang Kartu Selesai (Discard)">
          <span>Buang</span>
          <strong>{discardCount}</strong>
        </div>
        {exhaustCount > 0 && (
          <div className="toy-pile-tag tag-exhaust" title="Kartu Terlebur">
            <span>Lebur</span>
            <strong>{exhaustCount}</strong>
          </div>
        )}
      </div>
    </div>
  );
};
