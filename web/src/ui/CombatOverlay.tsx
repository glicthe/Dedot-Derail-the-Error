import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import type { HudDomRefs } from '../scene/StageController.ts';
import type {
  CardData,
  CombatPayload,
  FloatingLabelItem,
  HintCardRecommendation,
} from '../types/game.ts';
import { CardHand } from './CardHand.tsx';

interface CombatOverlayProps {
  combat: CombatPayload;
  floatingLabels: FloatingLabelItem[];
  busy: boolean;
  muted: boolean;
  highlightedIndices: number[];
  hoveredCard?: CardData | null;
  nudgeRecommendation?: HintCardRecommendation | null;
  onDismissHintNudge?: () => void;
  onFocusNudgeCard?: (handIndex: number) => void;
  onBindHudRefs: (refs: HudDomRefs) => void;
  onPlayCard: (index: number) => void;
  onHoverCard?: (card: CardData | null) => void;
  onEndTurn: () => void;
  onResetCombat: () => void;
  onOpenAcademic: () => void;
  onOpenHint: () => void;
  onOpenLab: () => void;
  onOpenSaveLoad?: () => void;
  onDefeatRestart?: () => void;
  onOpenSettings: () => void;
  onBackMap: () => void;
  onToggleMute: () => void;
}

const ROOM_LABELS: Record<number, string> = {
  1: 'Kamar Tidur & Benteng Selimut',
  2: 'Ruang TV Statis',
  3: 'Loteng Musik Bulan Purnama',
  4: 'Kamar Mandi Gelembung',
  5: 'Istana Bantal Tengah Malam',
};

function getRoomLabel(combat: CombatPayload): string {
  if (combat.enemy.is_boss) return ROOM_LABELS[5];
  const m = /(\d+)\s*\//.exec(combat.stage_label || '');
  const idx = m ? Number(m[1]) : 1;
  return ROOM_LABELS[idx] ?? ROOM_LABELS[1];
}

function fmtNum(val: number | null | undefined, prec = 4): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '∞';
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val) < 0.001 || Math.abs(val) >= 10000) return val.toExponential(2);
  return Number(val.toFixed(prec)).toString();
}

export const CombatOverlay: React.FC<CombatOverlayProps> = ({
  combat,
  floatingLabels,
  busy,
  muted,
  highlightedIndices,
  hoveredCard = null,
  nudgeRecommendation = null,
  onDismissHintNudge,
  onFocusNudgeCard,
  onBindHudRefs,
  onPlayCard,
  onHoverCard,
  onEndTurn,
  onResetCombat,
  onOpenAcademic,
  onOpenHint,
  onOpenLab,
  onOpenSaveLoad,
  onDefeatRestart,
  onOpenSettings,
  onBackMap,
  onToggleMute,
}) => {
  const heroFeetRef = useRef<HTMLDivElement | null>(null);
  const heroHeadRef = useRef<HTMLDivElement | null>(null);
  const enemyFeetRef = useRef<HTMLDivElement | null>(null);
  const enemyHeadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onBindHudRefs({
      heroFeetEl: heroFeetRef.current,
      heroHeadEl: heroHeadRef.current,
      enemyFeetEl: enemyFeetRef.current,
      enemyHeadEl: enemyHeadRef.current,
    });
    return () => {
      onBindHudRefs({ heroFeetEl: null, heroHeadEl: null, enemyFeetEl: null, enemyHeadEl: null });
    };
  }, [onBindHudRefs, combat.is_victory, combat.next_attack_multiplier]);

  const hpRatio = Math.max(0, Math.min(1, combat.player_stability / Math.max(1, combat.max_stability)));
  const hpFill = hpRatio > 0.5 ? '#42d6a4' : hpRatio > 0.25 ? '#ffcf56' : '#ef476f';

  const errVal = combat.current_error;
  let errRatio = 1.0;
  if (combat.is_victory) {
    errRatio = 0;
  } else if (errVal !== null && Number.isFinite(errVal) && errVal > 0) {
    const logEps = Math.log10(Math.max(combat.epsilon, 1e-6));
    const logErr = Math.log10(Math.max(errVal, combat.epsilon * 0.5));
    errRatio = Math.max(0.05, Math.min(1, (logErr - logEps) / (2.0 - logEps)));
  }

  const activePreview =
    !combat.is_victory && !combat.is_defeat ? hoveredCard?.preview ?? null : null;
  const showTaylorChip =
    combat.enemy.enemy_type !== 'ODE Growth' &&
    combat.enemy.enemy_type !== 'Optimization Boss';

  return (
    <div className="combat-hud-layer">
      {/* === PITA KAIN JAHIT ATAS (Stitched Patch HUD ala Nightmary Rhymes!) === */}
      <header className="nursery-topbar">
        <div className="nursery-title-pill">
          <span className="nursery-stage-tag">{combat.stage_label}</span>
          <strong>{combat.enemy.name}</strong>
          <span className="pill-sep">·</span>
          <span className="room-badge-txt">{getRoomLabel(combat)}</span>
          <span className="pill-sep">·</span>
          <span className="pill-metric">
            Giliran <b>{combat.turn_number}</b> · Iter <b>{combat.iteration_count}</b> · Galat{' '}
            <b className="txt-coral">{fmtNum(combat.current_error, 4)}</b>
          </span>
        </div>

        <nav className="nursery-nav-group" aria-label="Navigasi Nightmary">
          <button type="button" className="toy-nav-btn nav-coral" onClick={onOpenAcademic}>
            Akademik [F1]
          </button>
          <button type="button" className="toy-nav-btn nav-sky" onClick={onOpenLab}>
            Lab [L]
          </button>
          {onOpenSaveLoad && (
            <button type="button" className="toy-nav-btn nav-mint" onClick={onOpenSaveLoad}>
              Simpan
            </button>
          )}
          <button type="button" className="toy-nav-btn nav-cream" onClick={onResetCombat}>
            Ulang [R]
          </button>
          <button type="button" className="toy-nav-btn nav-cream" onClick={onBackMap}>
            Peta [M]
          </button>
          <button type="button" className="toy-nav-btn nav-cream" onClick={onOpenSettings} title="Setelan Audio & Aksesibilitas">
            ⚙
          </button>
          <button type="button" className="toy-nav-btn nav-cream" onClick={onToggleMute} title="Bisukan Suara [S]">
            {muted ? '🔇' : '🔊'}
          </button>
        </nav>
      </header>

      {/* === CATATAN PARAMETER / PRATINJAU LIVE DI ATAS PAPAN PROYEKSI === */}
      <div className="chalk-margin-strip">
        {activePreview && hoveredCard ? (
          <div
            className={`live-preview-plaque status-${activePreview.status}`}
            role="status"
            aria-live="polite"
          >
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
        ) : (
          <>
            <div className="margin-chips">
              <span className="nursery-chip">
                xₙ = <code>{fmtNum(combat.current_x, 3)}</code>
              </span>
              <span className="nursery-chip">
                Partisi{' '}
                <code className={combat.partition_n % 2 === 0 ? 'txt-mint' : 'txt-coral'}>
                  n={combat.partition_n} ({combat.partition_n % 2 === 0 ? 'Genap' : 'Ganjil'})
                </code>
              </span>
              {combat.bracket_a !== null && combat.bracket_b !== null && (
                <span className="nursery-chip">
                  [a,b] = <code>[{fmtNum(combat.bracket_a, 2)}, {fmtNum(combat.bracket_b, 2)}]</code>
                </span>
              )}
              {showTaylorChip && (
                <span className="nursery-chip">
                  Taylor <code>n={combat.taylor_order}</code>
                </span>
              )}
              {combat.enemy.enemy_type === 'ODE Growth' && (
                <span className="nursery-chip">
                  PDB <code>y({fmtNum(combat.ode_t, 2)})={fmtNum(combat.ode_y, 2)}</code>
                </span>
              )}
              {combat.enemy.enemy_type === 'Optimization Boss' && (
                <>
                  <span className="nursery-chip">
                    α = <code>{fmtNum(combat.learning_rate, 3)}</code>
                  </span>
                  <span className="nursery-chip">
                    T = <code>{fmtNum(combat.temperature, 2)}</code>
                  </span>
                </>
              )}
              {combat.peeked_draw_card && (
                <span className="nursery-chip chip-peek">
                  Intip: <strong>{combat.peeked_draw_card}</strong>
                </span>
              )}
            </div>
            {combat.concept_insight ? (
              <div className="nursery-toast-pill is-insight">
                <span aria-hidden="true">💡</span>
                <span>{combat.concept_insight}</span>
              </div>
            ) : (
              combat.notification && (
                <div className="nursery-toast-pill">{combat.notification}</div>
              )
            )}
          </>
        )}
      </div>

      {/* === LENCANA 2× & BAR STABILITY DEDOT === */}
      <div
        ref={heroHeadRef}
        className="projected-anchor-zero"
        style={{ display: combat.next_attack_multiplier > 1 ? 'block' : 'none' }}
      >
        <div className="toy-overcharge-badge">★ 2× PANAH BINTANG</div>
      </div>

      <div ref={heroFeetRef} className="projected-anchor-zero projected-pedestal-bar">
        <div className="stitched-hud-card">
          <div className="toy-gauge">
            <div className="toy-gauge-fill" style={{ width: `${hpRatio * 100}%`, background: hpFill }} />
            <span className="toy-gauge-text">
              STABILITY {combat.player_stability}/{combat.max_stability}
            </span>
          </div>
          <div className="pedestal-subrow">
            <span className="pedestal-name">♛ Dedot</span>
            {combat.block > 0 && <span className="pedestal-shield-pill">★ +{combat.block.toFixed(1)}</span>}
          </div>
        </div>
      </div>

      {/* === LENCANA INTENT & BAR GALAT MAINAN MUSUH === */}
      <div
        ref={enemyHeadRef}
        className="projected-anchor-zero"
        style={{ display: !combat.is_victory ? 'block' : 'none' }}
      >
        <div className="toy-intent-badge" title={combat.current_intent.description}>
          <span className="intent-pop-icon" aria-hidden="true">!</span>
          <div className="intent-text-col">
            <strong>{Math.round(combat.current_intent.damage)}</strong>
            <span>{combat.current_intent.name}</span>
          </div>
        </div>
      </div>

      <div ref={enemyFeetRef} className="projected-anchor-zero projected-pedestal-bar">
        <div className="stitched-hud-card">
          <div className="toy-gauge">
            <div
              className="toy-gauge-fill"
              style={{
                width: `${errRatio * 100}%`,
                background: combat.is_victory ? '#42d6a4' : '#e5455c',
              }}
            />
            <span className="toy-gauge-text">
              {combat.is_victory ? '★ LEBUR · KONVERGEN ★' : `GALAT ${fmtNum(combat.current_error, 3)}`}
            </span>
          </div>
          <div className="pedestal-subrow">
            <span className="pedestal-name">
              {combat.enemy.is_boss ? '♛ KONDUKTOR ASTRO-POM' : `Target < ${combat.epsilon}`}
            </span>
            {combat.active_shield > 0 && (
              <span className="pedestal-ward-pill">♪ Perisai {combat.active_shield.toFixed(0)}</span>
            )}
          </div>
        </div>
      </div>

      {/* === POPUP DAMPAK === */}
      <div className="floating-labels-layer" aria-live="polite">
        {floatingLabels.map((item) => (
          <div
            key={item.id}
            className={`floating-combat-label ${item.large ? 'is-large' : ''} ${item.text.length > 26 ? 'is-long' : ''}`}
            style={{ left: `${item.x}px`, top: `${item.y}px`, color: item.color }}
          >
            {item.text}
          </div>
        ))}
      </div>

      {/* === TOMBOL KANCING BULAT KANAN: AKHIRI GILIRAN & PETUNJUK === */}
      <div className="combat-right-actions">
        <button
          type="button"
          className="btn-squishy-endturn"
          disabled={busy || combat.is_victory || combat.is_defeat}
          onClick={() => {
            soundEngine.playClick();
            onEndTurn();
          }}
        >
          <span>AKHIRI GILIRAN</span>
          <small>[E]</small>
        </button>

        <button
          type="button"
          className="btn-squishy-hint"
          disabled={combat.is_victory || combat.is_defeat}
          onClick={() => {
            soundEngine.playClick();
            onOpenHint();
          }}
          title="Buka Petunjuk Tisu Basah [I]"
        >
          <span className="hint-circle-badge" aria-hidden="true">?</span>
          <span>PETUNJUK</span>
          <small>[I]</small>
        </button>
      </div>

      {/* === KIPAS KARTU JAHIT === */}
      <CardHand
        cards={combat.hand}
        flops={combat.flops}
        maxFlops={combat.max_flops}
        drawCount={combat.draw_count}
        discardCount={combat.discard_count}
        exhaustCount={combat.exhaust_count}
        disabled={busy || combat.is_victory || combat.is_defeat}
        highlightedIndices={highlightedIndices}
        nudgeRecommendation={!combat.is_victory && !combat.is_defeat ? nudgeRecommendation : null}
        onDismissHintNudge={onDismissHintNudge}
        onFocusNudgeCard={onFocusNudgeCard}
        onPlayCard={onPlayCard}
        onHoverCard={onHoverCard}
      />

      {/* === MODAL KEMENANGAN / KEKALAHAN === */}
      {(combat.is_victory || combat.is_defeat) && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={combat.is_victory ? 'Kemenangan Pertarungan' : 'Kekalahan Pertarungan'}
        >
          <div className={`storybook-modal outcome-storybook ${combat.is_victory ? 'is-victory' : 'is-defeat'}`}>
            <span className="storybook-eyebrow">
              {combat.is_victory ? '★ MIMPI BURUK TERLEBUR · KONVERGEN ★' : 'WAKTUNYA KEMBALI KE RANJANG...'}
            </span>
            <h2>{combat.is_victory ? 'MAINAN DITAKLUKKAN!' : 'STABILITY HABIS'}</h2>
            <p className="outcome-summary">
              {combat.is_victory
                ? `${combat.enemy.name} dilebur dalam ${combat.turn_number} giliran (${combat.iteration_count} iterasi) dengan galat akhir ${fmtNum(combat.current_error, 5)}.`
                : `Dedot kelelahan saat menghadapi ${combat.enemy.name}. Sesuai aturan Roguelike, ekspedisi dimulai ulang dari Wilayah W1!`}
            </p>
            {combat.victory_heal_note && (
              <div className="outcome-heal-pill">{combat.victory_heal_note}</div>
            )}
            <div className="outcome-actions">
              {combat.is_victory ? (
                <>
                  <button
                    type="button"
                    className="btn-toy-primary"
                    onClick={onBackMap}
                  >
                    Lanjut ke Ruangan Berikutnya
                  </button>
                  <button
                    type="button"
                    className="btn-wood-secondary"
                    disabled={busy}
                    onClick={() => {
                      soundEngine.playClick();
                      onResetCombat();
                    }}
                  >
                    Ulang Pertarungan [R]
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-toy-primary"
                  disabled={busy}
                  onClick={() => {
                    soundEngine.playClick();
                    if (onDefeatRestart) onDefeatRestart();
                    else onBackMap();
                  }}
                >
                  Mulai Ulang dari Wilayah W1
                </button>
              )}
              <button
                type="button"
                className="btn-wood-secondary"
                onClick={onOpenAcademic}
              >
                Bukti Numerik [F1]
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
