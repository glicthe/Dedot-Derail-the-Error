import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { CardData, HintCardRecommendation } from '../types/game.ts';
import { CardSvgArt } from './CardSvgArt.tsx';
import { IconCloseX, IconSparkleBulb } from './MapCraftIcons.tsx';

interface CardHandProps {
  cards: CardData[];
  flops: number;
  maxFlops: number;
  drawCount: number;
  discardCount: number;
  exhaustCount: number;
  disabled: boolean;
  highlightedIndices: number[];
  hoveredCard?: CardData | null;
  nudgeRecommendation?: HintCardRecommendation | null;
  onDismissHintNudge?: () => void;
  onFocusNudgeCard?: (handIndex: number) => void;
  onPlayCard: (index: number) => void;
  onHoverCard?: (card: CardData | null) => void;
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

const RIP_SCRAPS = [
  { dx: '-28px', dy: '-54px', rot: '-26deg', delay: '0ms' },
  { dx: '22px', dy: '-62px', rot: '34deg', delay: '20ms' },
  { dx: '-18px', dy: '-24px', rot: '-48deg', delay: '35ms' },
  { dx: '34px', dy: '-30px', rot: '52deg', delay: '50ms' },
  { dx: '-8px', dy: '-70px', rot: '18deg', delay: '15ms' },
  { dx: '12px', dy: '-14px', rot: '-19deg', delay: '45ms' },
];

const BookPageCard: React.FC<{
  card: CardData;
  side: 'left' | 'right';
  disabled: boolean;
  isHighlighted: boolean;
  isNudged: boolean;
  isRipping: boolean;
  onPlay: () => void;
  onHoverChange?: (hovering: boolean) => void;
}> = ({ card, side, disabled, isHighlighted, isNudged, isRipping, onPlay, onHoverChange }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
  const style = TYPE_STYLE[card.card_type] ?? TYPE_STYLE.Skill;
  const playable = card.can_play && !disabled && !isRipping;
  const isRecommended = isNudged || isHighlighted;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isRipping) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width);
    const py = (e.clientY - r.top) / Math.max(1, r.height);
    setTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
      hover: true,
    });
  };

  const handleMouseEnter = () => {
    if (isRipping) return;
    soundEngine.playCardHover();
    setTilt((prev) => ({ ...prev, hover: true }));
    onHoverChange?.(true);
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
    onHoverChange?.(false);
  };

  const baseAngle = side === 'left' ? -1.1 : 1.1;
  const transformStyle = isRipping
    ? undefined
    : tilt.hover
      ? `translateY(-22px) scale(1.065) perspective(760px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
      : `rotate(${baseAngle}deg)`;

  return (
    <div
      className={`book-page-slot side-${side} ${isRecommended ? 'has-recommended-card' : ''}`}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className={[
          'book-page-card',
          `side-${side}`,
          `card-kind-${card.card_type.toLowerCase()}`,
          playable ? 'is-playable' : 'is-blocked',
          isHighlighted ? 'is-hinted' : '',
          isNudged ? 'is-nudged-card' : '',
          tilt.hover && !isRipping ? 'is-hovered' : '',
          isRipping ? `is-ripping-${side}` : '',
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
        onFocus={() => onHoverChange?.(true)}
        onBlur={() => onHoverChange?.(false)}
        onClick={() => {
          if (disabled || isRipping) return;
          if (!card.can_play) {
            soundEngine.playSpell('divergence');
            return;
          }
          setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
          onHoverChange?.(false);
          onPlay();
        }}
        title={
          playable
            ? `Sobek & Mainkan [${card.index + 1}] ${card.name}`
            : card.blocked_reason || 'Tidak dapat dimainkan'
        }
      >
        <div className="card-foil-glint" />

        {/* Tag Emas Mengapung SARAN pada kartu yang direkomendasikan */}
        {isRecommended && !isRipping && (
          <span className="card-saran-pill" aria-hidden="true">
            <IconSparkleBulb size={12} />
            <span>SARAN</span>
          </span>
        )}

        {/* Garis gerigi sobekan di sisi lipatan buku */}
        <div className={`book-rip-perforation side-${side}`} aria-hidden="true" />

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
          {card.preview ? (
            <div className={`card-preview-pill status-${card.preview.status}`}>
              {card.preview.impact_badge}
            </div>
          ) : (
            !card.can_play &&
            card.blocked_reason && <div className="card-blocked-note">{card.blocked_reason}</div>
          )}
        </div>
      </button>

      {isRipping && (
        <div className={`book-rip-burst side-${side}`} aria-hidden="true">
          {RIP_SCRAPS.map((s, idx) => (
            <span
              key={idx}
              className="book-rip-scrap"
              style={
                {
                  '--rx': s.dx,
                  '--ry': s.dy,
                  '--rrot': s.rot,
                  '--rdelay': s.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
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
  hoveredCard = null,
  nudgeRecommendation = null,
  onDismissHintNudge,
  onFocusNudgeCard,
  onPlayCard,
  onHoverCard,
}) => {
  const [spreadStart, setSpreadStart] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const [rippingIndex, setRippingIndex] = useState<number | null>(null);

  const flipTimerRef = useRef<number | null>(null);
  const ripTimerRef = useRef<number | null>(null);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const shellRef = useRef<HTMLElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [nudgePos, setNudgePos] = useState<{ left: number; pointerLeft: number } | null>(null);

  const activeNudge =
    !disabled && nudgeRecommendation
      ? cards.find((c) => c.index === nudgeRecommendation.hand_index)
        ? nudgeRecommendation
        : null
      : null;

  const activePreview = hoveredCard?.preview ?? null;

  const activeNudgeHandIndex = activeNudge?.hand_index ?? null;
  const activeNudgeCardId = activeNudge?.card_id ?? null;

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (ripTimerRef.current !== null) window.clearTimeout(ripTimerRef.current);
    };
  }, []);

  // Pastikan halaman aktif tetap valid saat jumlah kartu di tangan berubah
  useEffect(() => {
    const maxStart = Math.max(0, Math.floor(Math.max(0, cards.length - 1) / 2) * 2);
    setSpreadStart((prev) => Math.min(prev, maxStart));
    setRippingIndex(null);
  }, [cards.length]);

  // Lompat otomatis ke halaman kartu yang direkomendasikan saat hint modal diaktifkan
  useEffect(() => {
    if (highlightedIndices.length === 0) return;
    const firstHint = highlightedIndices[0];
    const slotPos = cardsRef.current.findIndex((c) => c.index === firstHint);
    const resolvedPos = slotPos >= 0 ? slotPos : firstHint;
    if (resolvedPos < 0 || resolvedPos >= cardsRef.current.length) return;
    const targetSpread = Math.floor(resolvedPos / 2) * 2;
    setSpreadStart((prev) => {
      const inView = resolvedPos === prev || resolvedPos === prev + 1;
      return inView ? prev : targetSpread;
    });
  }, [highlightedIndices]);

  // Otomatis buka spread kartu yang direkomendasikan ketika nudgeRecommendation baru tiba!
  useEffect(() => {
    if (activeNudgeHandIndex === null) return;
    const slotPos = cardsRef.current.findIndex((c) => c.index === activeNudgeHandIndex);
    const resolvedPos = slotPos >= 0 ? slotPos : activeNudgeHandIndex;
    if (resolvedPos < 0 || resolvedPos >= cardsRef.current.length) return;
    const targetSpread = Math.floor(resolvedPos / 2) * 2;
    setSpreadStart((prev) => {
      const inView = resolvedPos === prev || resolvedPos === prev + 1;
      return inView ? prev : targetSpread;
    });
  }, [activeNudgeHandIndex, activeNudgeCardId]);

  const maxSpreadStart = Math.max(0, Math.floor(Math.max(0, cards.length - 1) / 2) * 2);
  const clampedStart = Math.min(spreadStart, maxSpreadStart);
  const leftCard = cards[clampedStart];
  const rightCard = cards[clampedStart + 1];

  const turnToSpread = (targetStart: number) => {
    const bounded = Math.max(0, Math.min(maxSpreadStart, Math.floor(targetStart / 2) * 2));
    if (bounded === clampedStart) return;
    const dir = bounded > clampedStart ? 'next' : 'prev';
    onHoverCard?.(null);
    soundEngine.playPageFlip();
    setFlipDir(dir);
    setSpreadStart(bounded);
    if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => setFlipDir(null), 220);
  };

  const triggerPlayWithRip = (cardIndex: number) => {
    if (disabled || rippingIndex !== null) return;
    soundEngine.playPageRip();
    setRippingIndex(cardIndex);
    onHoverCard?.(null);
    if (ripTimerRef.current !== null) window.clearTimeout(ripTimerRef.current);
    ripTimerRef.current = window.setTimeout(() => {
      setRippingIndex(null);
      onPlayCard(cardIndex);
    }, 240);
  };

  const totalSpreads = Math.max(1, Math.ceil(cards.length / 2));
  const currentSpreadNo = Math.floor(clampedStart / 2) + 1;

  const measureNudgeAnchor = useCallback(() => {
    if (!activeNudge) {
      setNudgePos(null);
      return;
    }
    const shellEl = shellRef.current;
    const tabEl = tabRefs.current[activeNudge.hand_index];
    if (!shellEl || !tabEl) {
      setNudgePos(null);
      return;
    }
    const shellRect = shellEl.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    if (shellRect.width <= 0 || tabRect.width <= 0) return;

    const bubbleW = Math.min(window.innerWidth <= 1120 ? 256 : 312, shellRect.width - 4);
    const rawCenterX = tabRect.left + tabRect.width / 2 - shellRect.left;
    const tabCenterX = Math.max(18, Math.min(shellRect.width - 18, rawCenterX));
    const maxLeft = Math.max(0, shellRect.width - bubbleW);
    const left = Math.max(0, Math.min(maxLeft, tabCenterX - bubbleW / 2));
    const pointerLeft = Math.max(20, Math.min(bubbleW - 20, tabCenterX - left));

    setNudgePos((prev) =>
      prev && Math.abs(prev.left - left) < 0.5 && Math.abs(prev.pointerLeft - pointerLeft) < 0.5
        ? prev
        : { left, pointerLeft },
    );
  }, [activeNudge]);

  useLayoutEffect(() => {
    if (!activeNudge) {
      setNudgePos(null);
      return;
    }

    const stripEl = stripRef.current;
    const tabEl = tabRefs.current[activeNudge.hand_index];
    let rafId: number | null = null;

    if (stripEl && tabEl) {
      const stripRect = stripEl.getBoundingClientRect();
      const tabRect = tabEl.getBoundingClientRect();
      if (tabRect.left < stripRect.left + 4 || tabRect.right > stripRect.right - 4) {
        tabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        rafId = window.requestAnimationFrame(measureNudgeAnchor);
      }
    }

    measureNudgeAnchor();
    window.addEventListener('resize', measureNudgeAnchor);
    stripEl?.addEventListener('scroll', measureNudgeAnchor, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureNudgeAnchor);
      stripEl?.removeEventListener('scroll', measureNudgeAnchor);
    };
  }, [activeNudge, cards.length, clampedStart, measureNudgeAnchor]);

  return (
    <div className="combat-bottom-dock">
      {/* Klaster FLOPS & Status Tumpukan Dek di kiri buku */}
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

      {/* BUKU TERBUKA 2 HALAMAN + TAB PEMBATAS BERWARNA */}
      <section
        ref={shellRef}
        className="storybook-book-shell"
        aria-label="Buku Dek Kartu di Tangan"
        onWheel={(e) => {
          if (cards.length <= 2) return;
          if (e.deltaY > 8) turnToSpread(clampedStart + 2);
          else if (e.deltaY < -8) turnToSpread(clampedStart - 2);
        }}
      >
        {/* Pratinjau Kartu Langsung Di Atas Buku */}
        {activePreview && hoveredCard && (
          <div className="book-preview-anchor" role="status" aria-live="polite">
            <div className={`live-preview-plaque status-${activePreview.status}`}>
              <div className="preview-plaque-top">
                <span className="preview-tag-eyebrow">PRATINJAU</span>
                <strong className="preview-card-title">{hoveredCard.name}</strong>
                <span className={`preview-impact-pill status-${activePreview.status}`}>
                  {activePreview.impact_badge}
                </span>
                <code className="preview-formula-chip">{activePreview.formula}</code>
              </div>
              <p className="preview-how-copy">{activePreview.how_it_works}</p>
            </div>
          </div>
        )}

        {/* Popup Rekomendasi Kartu Persisten Menunjuk Tab Buku */}
        {activeNudge && !activePreview && nudgePos && (
          <div
            className="hint-nudge-bubble"
            role="status"
            aria-live="polite"
            style={{ left: `${nudgePos.left}px` }}
          >
            <button
              type="button"
              className="hint-nudge-close"
              aria-label="Tutup pengingat rekomendasi kartu"
              title="Tutup"
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playClick();
                onDismissHintNudge?.();
              }}
            >
              <IconCloseX size={11} />
            </button>
            <button
              type="button"
              className="hint-nudge-body"
              onClick={() => {
                soundEngine.playClick();
                const slotPos = cards.findIndex((c) => c.index === activeNudge.hand_index);
                const targetSpread = Math.floor((slotPos >= 0 ? slotPos : activeNudge.hand_index) / 2) * 2;
                turnToSpread(targetSpread);
                onFocusNudgeCard?.(activeNudge.hand_index);
              }}
              title={`${activeNudge.reason} · Klik untuk menyorot kartu [${activeNudge.hand_index + 1}]`}
            >
              <span className="hint-nudge-eyebrow">
                <IconSparkleBulb size={15} />
                <span>REKOMENDASI · {activeNudge.priority_label}</span>
              </span>
              <span className="hint-nudge-copy">
                Tab <strong>[{activeNudge.hand_index + 1}] {activeNudge.card_name}</strong> ({activeNudge.flops_cost} FLOPS)
              </span>
              <span className="hint-nudge-reason">{activeNudge.reason}</span>
            </button>
            <span
              className="hint-nudge-pointer"
              style={{ left: `${nudgePos.pointerLeft}px` }}
              aria-hidden="true"
            />
          </div>
        )}

        {/* Strip Tab Pembatas Berwarna: Selalu Menampilkan Semua Kartu di Tangan */}
        <div
          ref={stripRef}
          className="book-bookmark-strip"
          role="tablist"
          aria-label="Tab Semua Kartu di Tangan"
        >
          {cards.map((card, i) => {
            const style = TYPE_STYLE[card.card_type] ?? TYPE_STYLE.Skill;
            const onOpenSpread = i === clampedStart || i === clampedStart + 1;
            const isHinted = highlightedIndices.includes(card.index);
            const isNudged = activeNudge?.hand_index === card.index;
            return (
              <button
                key={`tab_${card.card_id}_${card.index}`}
                ref={(el) => {
                  tabRefs.current[card.index] = el;
                }}
                type="button"
                role="tab"
                aria-selected={onOpenSpread}
                className={[
                  'bookmark-tab',
                  onOpenSpread ? 'is-active-page' : '',
                  isHinted ? 'is-hinted' : '',
                  isNudged ? 'is-nudged' : '',
                  !card.can_play ? 'is-blocked' : '',
                ].join(' ')}
                style={{ '--tab-color': style.color, '--tab-bg': style.patchBg } as React.CSSProperties}
                onMouseEnter={() => {
                  soundEngine.playCardHover();
                  onHoverCard?.(card);
                }}
                onMouseLeave={() => onHoverCard?.(null)}
                onClick={() => {
                  const targetSpread = Math.floor(i / 2) * 2;
                  turnToSpread(targetSpread);
                  if (isNudged) {
                    onFocusNudgeCard?.(card.index);
                  }
                }}
                title={`[${card.index + 1}] ${card.name} (${card.flops_cost} FLOPS) · Klik untuk buka halaman`}
              >
                <span className="bookmark-key">{card.index + 1}</span>
                <span className="bookmark-name">{card.name}</span>
                <span className="bookmark-cost">{card.unplayable ? '×' : card.flops_cost}</span>
              </button>
            );
          })}
        </div>

        {/* Badan Buku Cerita Terbuka 2 Halaman */}
        <div className="book-cover-frame">
          <div className="book-paper-stack-left" aria-hidden="true" />
          <div className="book-paper-stack-right" aria-hidden="true" />
          <div className="book-spine-crease" aria-hidden="true" />

          <button
            type="button"
            className="book-nav-corner corner-left"
            disabled={clampedStart <= 0}
            onClick={() => turnToSpread(clampedStart - 2)}
            title="Halaman Sebelumnya"
            aria-label="Halaman Sebelumnya"
          >
            ◀
          </button>

          <div className={`book-spread ${flipDir ? `is-flipping-${flipDir}` : ''}`}>
            {leftCard ? (
              <BookPageCard
                key={`page_${leftCard.card_id}_${leftCard.index}`}
                card={leftCard}
                side="left"
                disabled={disabled || rippingIndex !== null}
                isHighlighted={highlightedIndices.includes(leftCard.index)}
                isNudged={activeNudge?.hand_index === leftCard.index}
                isRipping={rippingIndex === leftCard.index}
                onPlay={() => triggerPlayWithRip(leftCard.index)}
                onHoverChange={(hovering) => onHoverCard?.(hovering ? leftCard : null)}
              />
            ) : (
              <div className="book-empty-page">
                <strong>Tangan Kosong</strong>
                <span>Akhiri giliran [E] untuk menarik kartu baru.</span>
              </div>
            )}

            {rightCard ? (
              <BookPageCard
                key={`page_${rightCard.card_id}_${rightCard.index}`}
                card={rightCard}
                side="right"
                disabled={disabled || rippingIndex !== null}
                isHighlighted={highlightedIndices.includes(rightCard.index)}
                isNudged={activeNudge?.hand_index === rightCard.index}
                isRipping={rippingIndex === rightCard.index}
                onPlay={() => triggerPlayWithRip(rightCard.index)}
                onHoverChange={(hovering) => onHoverCard?.(hovering ? rightCard : null)}
              />
            ) : (
              <div className="book-empty-page side-right-note">
                <span className="storybook-eyebrow">CATATAN BUKU DEDOT</span>
                <strong>{cards.length === 0 ? 'Semua Kartu Dimainkan' : 'Halaman Penutup'}</strong>
                <p>
                  Kotak Ambil: <b>{drawCount}</b> · Buang: <b>{discardCount}</b>
                </p>
                <small>Pilih tab warna di atas buku atau tekan [E] akhiri giliran.</small>
              </div>
            )}
          </div>

          <button
            type="button"
            className="book-nav-corner corner-right"
            disabled={clampedStart >= maxSpreadStart}
            onClick={() => turnToSpread(clampedStart + 2)}
            title="Halaman Berikutnya"
            aria-label="Halaman Berikutnya"
          >
            ▶
          </button>

          <div className="book-page-footer">
            <span>
              Spread {currentSpreadNo}/{totalSpreads} · {cards.length} kartu di tangan
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
