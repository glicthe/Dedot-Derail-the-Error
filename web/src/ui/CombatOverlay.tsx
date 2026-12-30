import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import { getArenaMeta } from '../scene/arenas/ArenaCommon.ts';
import type { NightmaryAnimKind } from '../scene/NightmaryEntities.ts';
import type { HudDomRefs } from '../scene/StageController.ts';
import type {
  CardData,
  CombatPayload,
  FloatingLabelItem,
  HintCardRecommendation,
} from '../types/game.ts';
import { type BookTurnPhase, CardHand } from './CardHand.tsx';
import { DedotLocomotiveHealthBar, DedotOverchargeCrest } from './DedotLocomotiveHealthBar.tsx';
import { EnemyBespokeHealthBar } from './EnemyBespokeHealthBar.tsx';
import { MathInline } from './MathNotation.tsx';
import {
  IconAlchemyFlask,
  IconArrowGo,
  IconCloseX,
  IconCrownBroken,
  IconCrownRoyal,
  IconGearPair,
  IconMusicMuted,
  IconMusicNote,
  IconRewindKey,
  IconSaveJournal,
  IconScrollAbacus,
  IconSparkleBulb,
  IconSparkleStar,
  IconSteamTrain,
  IconStoryHeart,
  IconWorldMap,
} from './MapCraftIcons.tsx';
import './combat-overhaul.css';

interface CombatOverlayProps {
  combat: CombatPayload;
  floatingLabels: FloatingLabelItem[];
  busy: boolean;
  muted: boolean;
  heroAnim?: NightmaryAnimKind;
  heroHitTick?: number;
  highlightedIndices: number[];
  hoveredCard?: CardData | null;
  nudgeRecommendation?: HintCardRecommendation | null;
  outcomeModalReady?: boolean;
  turnTransitioning?: boolean;
  bookTurnPhase?: BookTurnPhase;
  bookRevealCount?: number | null;
  bookForcedSpread?: number | null;
  endTurnNudge?: boolean;
  onDismissEndTurnNudge?: () => void;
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

const VICTORY_CONFETTI = [
  { mx: '10%', my: '18%', mdur: '3.4s', mdelay: '0s', size: 22 },
  { mx: '20%', my: '68%', mdur: '4.1s', mdelay: '0.6s', size: 18 },
  { mx: '28%', my: '26%', mdur: '3.8s', mdelay: '1.1s', size: 16 },
  { mx: '74%', my: '22%', mdur: '3.5s', mdelay: '0.3s', size: 22 },
  { mx: '84%', my: '64%', mdur: '4.2s', mdelay: '0.9s', size: 19 },
  { mx: '90%', my: '30%', mdur: '3.7s', mdelay: '1.4s', size: 16 },
  { mx: '15%', my: '45%', mdur: '4.4s', mdelay: '1.8s', size: 15 },
  { mx: '80%', my: '46%', mdur: '3.9s', mdelay: '0.4s', size: 17 },
];

function getRoomLabel(combat: CombatPayload): string {
  const meta = getArenaMeta(combat.enemy.enemy_id);
  return `${meta.roomTitle} · ${meta.regionName}`;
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
  heroAnim = 'idle',
  heroHitTick = 0,
  highlightedIndices,
  hoveredCard = null,
  nudgeRecommendation = null,
  outcomeModalReady = true,
  turnTransitioning = false,
  bookTurnPhase = 'open',
  bookRevealCount = null,
  bookForcedSpread = null,
  endTurnNudge = false,
  onDismissEndTurnNudge,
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
  const boardParamsRef = useRef<HTMLDivElement | null>(null);

  const insightKey = combat.concept_insight
    ? `${combat.turn_number}:${combat.iteration_count}:${combat.notification}:${combat.concept_insight}`
    : '';
  const [dismissedInsightKey, setDismissedInsightKey] = useState<string | null>(null);
  const showConceptInsight = Boolean(combat.concept_insight && dismissedInsightKey !== insightKey);

  useEffect(() => {
    onBindHudRefs({
      heroFeetEl: heroFeetRef.current,
      heroHeadEl: heroHeadRef.current,
      enemyFeetEl: enemyFeetRef.current,
      enemyHeadEl: enemyHeadRef.current,
      boardParamsEl: boardParamsRef.current,
    });
    return () => {
      onBindHudRefs({
        heroFeetEl: null,
        heroHeadEl: null,
        enemyFeetEl: null,
        enemyHeadEl: null,
        boardParamsEl: null,
      });
    };
  }, [onBindHudRefs, combat.is_victory, combat.next_attack_multiplier]);

  const errVal = combat.current_error;
  let errRatio = 1.0;
  if (combat.is_victory) {
    errRatio = 0;
  } else if (errVal !== null && Number.isFinite(errVal) && errVal > 0) {
    const logEps = Math.log10(Math.max(combat.epsilon, 1e-6));
    const logErr = Math.log10(Math.max(errVal, combat.epsilon * 0.5));
    errRatio = Math.max(0.05, Math.min(1, (logErr - logEps) / (2.0 - logEps)));
  }

  const isCombatActive = !combat.is_victory && !combat.is_defeat;
  const showEndTurnNudge = Boolean(endTurnNudge && isCombatActive);
  const showOutcomeModal = Boolean((combat.is_victory || combat.is_defeat) && outcomeModalReady);
  const showTaylorChip =
    combat.enemy.enemy_type !== 'ODE Growth' &&
    combat.enemy.enemy_type !== 'Optimization Boss';

  return (
    <div className="combat-hud-layer">
      {/* === PITA KAIN JAHIT ATAS + 7 TOMBOL TOPBAR LUXURY ALA MAIN MENU === */}
      <header className="nursery-topbar">
        <div className="nursery-title-pill">
          <span className="nursery-stage-tag">{combat.stage_label}</span>
          <strong>{combat.enemy.name}</strong>
          <span className="pill-sep">·</span>
          <span className="room-badge-txt" title={getRoomLabel(combat)}>
            {getRoomLabel(combat)}
          </span>
          <span className="pill-sep">·</span>
          <span className="pill-metric">
            Giliran <b>{combat.turn_number}</b> · Iter <b>{combat.iteration_count}</b> · Galat{' '}
            <b className="txt-coral">{fmtNum(combat.current_error, 4)}</b>
          </span>
        </div>

        <nav className="nursery-nav-group" aria-label="Navigasi Pertarungan">
          <button
            type="button"
            className="lux-nav-btn nav-scroll-crimson"
            onMouseEnter={() => soundEngine.playSquishHover(0)}
            onClick={onOpenAcademic}
            title="Bukti & Catatan Akademik [F1]"
          >
            <span className="lux-nav-medal" aria-hidden="true">
              <IconScrollAbacus size={17} />
            </span>
            <span className="lux-nav-label">Akademik</span>
            <span className="lux-nav-key">F1</span>
          </button>

          <button
            type="button"
            className="lux-nav-btn nav-flask-cobalt"
            onMouseEnter={() => soundEngine.playSquishHover(1)}
            onClick={onOpenLab}
            title="Laboratorium Parameter Numerik [L]"
          >
            <span className="lux-nav-medal" aria-hidden="true">
              <IconAlchemyFlask size={17} />
            </span>
            <span className="lux-nav-label">Lab</span>
            <span className="lux-nav-key">L</span>
          </button>

          {onOpenSaveLoad && (
            <button
              type="button"
              className="lux-nav-btn nav-journal-emerald"
              onMouseEnter={() => soundEngine.playSquishHover(2)}
              onClick={onOpenSaveLoad}
              title="Simpan & Muat Jurnal Ekspedisi"
            >
              <span className="lux-nav-medal" aria-hidden="true">
                <IconSaveJournal size={17} />
              </span>
              <span className="lux-nav-label">Simpan</span>
            </button>
          )}

          <button
            type="button"
            className="lux-nav-btn nav-rewind-amber"
            onMouseEnter={() => soundEngine.playSquishHover(3)}
            onClick={onResetCombat}
            title="Ulang Pertarungan [R]"
          >
            <span className="lux-nav-medal" aria-hidden="true">
              <IconRewindKey size={17} className="lux-spin-rewind" />
            </span>
            <span className="lux-nav-label">Ulang</span>
            <span className="lux-nav-key">R</span>
          </button>

          <button
            type="button"
            className="lux-nav-btn nav-map-violet"
            onMouseEnter={() => soundEngine.playSquishHover(1)}
            onClick={onBackMap}
            title="Kembali ke Peta Benua [M]"
          >
            <span className="lux-nav-medal" aria-hidden="true">
              <IconWorldMap size={17} />
            </span>
            <span className="lux-nav-label">Peta</span>
            <span className="lux-nav-key">M</span>
          </button>

          <button
            type="button"
            className="lux-nav-btn nav-charm-gears"
            onMouseEnter={() => soundEngine.playSquishHover(3)}
            onClick={onOpenSettings}
            title="Setelan Audio & Aksesibilitas"
            aria-label="Pengaturan Audio dan Aksesibilitas"
          >
            <IconGearPair size={19} className="lux-spin-gears" />
          </button>

          <button
            type="button"
            className={`lux-nav-btn nav-charm-music ${muted ? 'is-muted' : 'is-playing'}`}
            onMouseEnter={() => soundEngine.playSquishHover(4)}
            onClick={onToggleMute}
            title={muted ? 'Nyalakan Musik [S]' : 'Bisukan Musik [S]'}
            aria-label={muted ? 'Nyalakan Musik' : 'Bisukan Musik'}
          >
            {muted ? <IconMusicMuted size={19} /> : <IconMusicNote size={19} />}
          </button>
        </nav>
      </header>

      {/* === CATATAN NARATOR DI TENGAH ATAS === */}
      <div className="chalk-margin-strip">
        {combat.notification && (
          <div className="nursery-toast-pill">{combat.notification}</div>
        )}
      </div>

      {/* === KARTU KONSEP NUMERIK DI KIRI ATAS (TIDAK MENUTUPI NARATOR MAUPUN DEDOT) === */}
      {showConceptInsight && combat.concept_insight && (
        <aside className="concept-insight-dock" aria-label="Catatan Konsep Numerik">
          <div key={insightKey} className="concept-insight-card" role="status" aria-live="polite">
            <div className="concept-insight-head">
              <span className="concept-insight-eyebrow">
                <IconSparkleBulb size={14} />
                <span>KONSEP NUMERIK</span>
              </span>
              <button
                type="button"
                className="concept-insight-close"
                aria-label="Tutup catatan konsep numerik"
                title="Tutup"
                onClick={() => {
                  soundEngine.playClick();
                  setDismissedInsightKey(insightKey);
                }}
              >
                <IconCloseX size={10} />
              </button>
            </div>
            <p className="concept-insight-copy">{combat.concept_insight}</p>
          </div>
        </aside>
      )}

      {/* === OPSI A: STRIP TAG PARAMETER NUMERIK MENEMPEL DI BINGKAI ATAS PAPAN GRAFIK === */}
      <div
        ref={boardParamsRef}
        className="projected-anchor-zero board-param-dock"
        aria-label="Parameter Numerik Aktif"
      >
        <div className="board-param-strip">
          <span className="board-param-tag tag-x" title="Posisi iterasi saat ini (xₙ)">
            <span className="param-k">xₙ</span>
            <code className="param-v">{fmtNum(combat.current_x, 3)}</code>
          </span>

          <span
            className={`board-param-tag ${combat.partition_n % 2 === 0 ? 'tag-part-even' : 'tag-part-odd'}`}
            title="Jumlah partisi integrasi (Simpson 1/3 butuh Genap)"
          >
            <span className="param-k">Partisi</span>
            <code className="param-v">
              n={combat.partition_n} · {combat.partition_n % 2 === 0 ? 'Genap' : 'Ganjil'}
            </code>
          </span>

          {combat.bracket_a !== null && combat.bracket_b !== null && (
            <span className="board-param-tag tag-bracket" title="Interval tertutup [a, b] untuk Bisection">
              <span className="param-k">[a,b]</span>
              <code className="param-v">
                [{fmtNum(combat.bracket_a, 2)}, {fmtNum(combat.bracket_b, 2)}]
              </code>
            </span>
          )}

          {showTaylorChip && (
            <span className="board-param-tag tag-taylor" title="Orde ekspansi Deret Taylor aktif">
              <span className="param-k">Taylor</span>
              <code className="param-v">n={combat.taylor_order}</code>
            </span>
          )}

          {combat.enemy.enemy_type === 'ODE Growth' && (
            <span className="board-param-tag tag-ode" title="Keadaan Persamaan Diferensial Biasa y(t)">
              <span className="param-k">PDB</span>
              <code className="param-v">
                y({fmtNum(combat.ode_t, 2)})={fmtNum(combat.ode_y, 2)}
              </code>
            </span>
          )}

          {combat.enemy.enemy_type === 'Optimization Boss' && (
            <>
              <span className="board-param-tag tag-opt" title="Laju belajar (learning rate α)">
                <span className="param-k">α</span>
                <code className="param-v">{fmtNum(combat.learning_rate, 3)}</code>
              </span>
              <span className="board-param-tag tag-opt" title="Temperatur Simulated Annealing (T)">
                <span className="param-k">T</span>
                <code className="param-v">{fmtNum(combat.temperature, 2)}</code>
              </span>
            </>
          )}

          {combat.peeked_draw_card && (
            <span className="board-param-tag tag-peek" title="Kartu teratas Draw Pile (Beda Maju)">
              <span className="param-k">Intip</span>
              <strong className="param-v">{combat.peeked_draw_card}</strong>
            </span>
          )}
        </div>
      </div>

      {/* === LENCANA 2× ROYAL CREST & BAR LOKOMOTIF + POTRET EKSPRESIF DEDOT === */}
      <div
        ref={heroHeadRef}
        className="projected-anchor-zero"
        style={{ display: combat.next_attack_multiplier > 1 ? 'block' : 'none' }}
      >
        <DedotOverchargeCrest active={combat.next_attack_multiplier > 1} />
      </div>

      <div ref={heroFeetRef} className="projected-anchor-zero">
        <DedotLocomotiveHealthBar
          stability={combat.player_stability}
          maxStability={combat.max_stability}
          block={combat.block}
          overcharge={combat.next_attack_multiplier > 1}
          heroAnim={heroAnim}
          heroHitTick={heroHitTick}
          isVictory={combat.is_victory}
          isDefeat={combat.is_defeat}
        />
      </div>

      {/* === LENCANA INTENT & BAR GALAT UNIK PER MUSUH (11 DESAIN BERBEDA) === */}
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

      <div ref={enemyFeetRef} className="projected-anchor-zero">
        <EnemyBespokeHealthBar
          enemy={combat.enemy}
          currentError={combat.current_error}
          epsilon={combat.epsilon}
          errRatio={errRatio}
          activeShield={combat.active_shield}
          isVictory={combat.is_victory}
          errorLabel={fmtNum(combat.current_error, 3)}
        />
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

      {/* === TOMBOL KANCING BULAT KANAN: AKHIRI GILIRAN & PETUNJUK + END-TURN [E] NUDGE === */}
      {(() => {
        const controlsLocked = busy || Boolean(turnTransitioning);
        return (
          <div className={`combat-right-actions ${showEndTurnNudge && !controlsLocked ? 'has-endturn-nudge' : ''}`}>
            {showEndTurnNudge && !controlsLocked && (
              <div className="endturn-nudge-bubble" role="status" aria-live="polite">
                <button
                  type="button"
                  className="endturn-nudge-close"
                  aria-label="Tutup pengingat akhiri giliran"
                  title="Tutup"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playClick();
                    onDismissEndTurnNudge?.();
                  }}
                >
                  <IconCloseX size={11} />
                </button>
                <button
                  type="button"
                  className="endturn-nudge-body"
                  disabled={controlsLocked}
                  onClick={() => {
                    soundEngine.playClick();
                    onEndTurn();
                  }}
                  title="Klik atau tekan [E] untuk mengakhiri giliran"
                >
                  <span className="endturn-nudge-eyebrow">
                    <IconSparkleBulb size={16} />
                    <span>TIDAK ADA KARTU</span>
                  </span>
                  <span className="endturn-nudge-title">Tekan [E] untuk Akhiri Giliran</span>
                  <span className="endturn-nudge-sub">Tarik kartu &amp; isi ulang FLOPS baru!</span>
                </button>
                <span className="endturn-nudge-pointer" aria-hidden="true" />
              </div>
            )}

            <button
              type="button"
              className={`btn-squishy-endturn ${turnTransitioning ? 'is-turn-waiting' : ''} ${showEndTurnNudge && !controlsLocked ? 'is-endturn-nudged' : ''}`}
              disabled={controlsLocked || !isCombatActive}
              onClick={() => {
                soundEngine.playClick();
                onEndTurn();
              }}
            >
              {turnTransitioning ? (
                bookTurnPhase === 'positioning' ||
                bookTurnPhase === 'opening' ||
                bookTurnPhase === 'dealing' ||
                bookTurnPhase === 'settling' ? (
                  <>
                    <span>TARIK KARTU</span>
                    <small>...</small>
                  </>
                ) : (
                  <>
                    <span>GILIRAN MUSUH</span>
                    <small>...</small>
                  </>
                )
              ) : (
                <>
                  <span>AKHIRI GILIRAN</span>
                  <small>[E]</small>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-squishy-hint"
              disabled={controlsLocked || !isCombatActive}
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
        );
      })()}

      {/* === KIPAS KARTU JAHIT === */}
      <CardHand
        cards={combat.hand}
        flops={combat.flops}
        maxFlops={combat.max_flops}
        drawCount={combat.draw_count}
        discardCount={combat.discard_count}
        exhaustCount={combat.exhaust_count}
        disabled={busy || Boolean(turnTransitioning) || !isCombatActive}
        highlightedIndices={highlightedIndices}
        hoveredCard={isCombatActive && !turnTransitioning ? hoveredCard : null}
        nudgeRecommendation={isCombatActive && !turnTransitioning ? nudgeRecommendation : null}
        bookTurnPhase={bookTurnPhase}
        bookRevealCount={bookRevealCount}
        bookForcedSpread={bookForcedSpread}
        onDismissHintNudge={onDismissHintNudge}
        onFocusNudgeCard={onFocusNudgeCard}
        onPlayCard={onPlayCard}
        onHoverCard={onHoverCard}
      />

      {/* === MODAL ROYAL VICTORY (ALA MAIN MENU) / DRAMATIC GAME OVER === */}
      {showOutcomeModal && combat.is_victory && (
        <div
          className="modal-backdrop outcome-backdrop-victory"
          role="dialog"
          aria-modal="true"
          aria-label="Kemenangan Pertarungan"
        >
          <div className="victory-sunburst-rays" aria-hidden="true" />
          <div className="victory-confetti-field" aria-hidden="true">
            {VICTORY_CONFETTI.map((c, idx) => (
              <span
                key={idx}
                className="victory-sparkle-mote"
                style={
                  {
                    '--mx': c.mx,
                    '--my': c.my,
                    '--mdur': c.mdur,
                    '--mdelay': c.mdelay,
                  } as React.CSSProperties
                }
              >
                <IconSparkleStar size={c.size} />
              </span>
            ))}
          </div>

          <div className="outcome-royal-stage is-victory">
            {/* Title-Screen-Style Cloud Crest + Jeweled Crown + Curved Royal Indigo-Gold Silk Ribbon */}
            <header className="outcome-crest-assembly">
              <div className="victory-cloud-crest">
                <svg
                  className="outcome-crest-svg"
                  viewBox="0 0 500 226"
                  overflow="visible"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern id="vicCorrugated" width="11" height="11" patternUnits="userSpaceOnUse">
                      <rect width="11" height="11" fill="#dfa566" />
                      <rect x="0" y="0" width="4.5" height="11" fill="#c08040" opacity="0.6" />
                    </pattern>
                    <linearGradient id="vicCloudQuilt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="62%" stopColor="#fffbf0" />
                      <stop offset="100%" stopColor="#f0e1cb" />
                    </linearGradient>
                    <linearGradient id="vicCrownGold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fff5b8" />
                      <stop offset="48%" stopColor="#ffd154" />
                      <stop offset="100%" stopColor="#d98918" />
                    </linearGradient>
                    <linearGradient id="vicCrownBand" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#d98918" />
                      <stop offset="50%" stopColor="#ffe88c" />
                      <stop offset="100%" stopColor="#c97810" />
                    </linearGradient>
                    <linearGradient id="vicStarBlue" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#94dbff" />
                      <stop offset="55%" stopColor="#59ace8" />
                      <stop offset="100%" stopColor="#327bbf" />
                    </linearGradient>
                    <linearGradient id="vicBrassBtn" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fff2a6" />
                      <stop offset="50%" stopColor="#f7c443" />
                      <stop offset="100%" stopColor="#c47d14" />
                    </linearGradient>
                  </defs>

                  {/* 3D Corrugated Cardboard Backing */}
                  <path
                    d="M112 88 C126 56, 174 48, 206 66 C234 42, 282 42, 308 66 C342 50, 388 62, 394 94 C428 100, 438 142, 408 168 C414 194, 380 210, 348 202 C320 214, 274 214, 250 202 C224 214, 180 212, 154 200 C116 208, 84 188, 94 162 C64 140, 76 94, 112 88 Z"
                    transform="translate(7, 8)"
                    fill="url(#vicCorrugated)"
                    stroke="#2b163e"
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                  />

                  {/* Fluffy Stitched Cream Cloud */}
                  <path
                    d="M112 88 C126 56, 174 48, 206 66 C234 42, 282 42, 308 66 C342 50, 388 62, 394 94 C428 100, 438 142, 408 168 C414 194, 380 210, 348 202 C320 214, 274 214, 250 202 C224 214, 180 212, 154 200 C116 208, 84 188, 94 162 C64 140, 76 94, 112 88 Z"
                    fill="url(#vicCloudQuilt)"
                    stroke="#2b163e"
                    strokeWidth="6.8"
                    strokeLinejoin="round"
                  />

                  {/* Top Cloud Gloss */}
                  <path
                    d="M126 92 C142 66, 182 60, 208 74 C236 52, 280 52, 306 74 C336 60, 372 70, 378 96"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.9)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />

                  {/* Golden Embroidery Stitches */}
                  <path
                    d="M122 96 C134 72, 174 64, 202 80 C230 58, 276 58, 302 80 C332 66, 372 76, 378 100 C408 106, 416 140, 390 162 C396 184, 366 198, 338 190 C314 202, 272 202, 250 190 C226 202, 186 200, 162 188 C130 194, 102 178, 110 156 C84 138, 94 100, 122 96 Z"
                    fill="none"
                    stroke="#d69c5e"
                    strokeWidth="2.6"
                    strokeDasharray="8 6"
                    strokeLinecap="round"
                  />

                  {/* Gleaming Golden Jeweled Crown */}
                  <g transform="translate(250, 56) rotate(-2)">
                    <path
                      d="M-24 10 L-19 -14 L-6 2 L6 2 L19 -14 L24 10 Z"
                      fill="#b56c10"
                      stroke="#2b163e"
                      strokeWidth="4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M-28 16 Q0 -4 28 16 Z"
                      fill="#b8203c"
                      stroke="#2b163e"
                      strokeWidth="3.4"
                    />
                    <path
                      d="M-33 17 L-40 -17 L-15 -1 L0 -26 L15 -1 L40 -17 L33 17 Z"
                      fill="url(#vicCrownGold)"
                      stroke="#2b163e"
                      strokeWidth="4.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M-34 11 Q0 16 34 11 L32 21 Q0 26 -32 21 Z"
                      fill="url(#vicCrownBand)"
                      stroke="#2b163e"
                      strokeWidth="4.2"
                      strokeLinejoin="round"
                    />
                    <circle cx="0" cy="18" r="4.2" fill="#e83552" stroke="#2b163e" strokeWidth="2.2" />
                    <circle cx="-1.2" cy="16.8" r="1.2" fill="#ffd6de" />
                    <circle cx="-17" cy="17" r="3.2" fill="#44b2f8" stroke="#2b163e" strokeWidth="2" />
                    <circle cx="17" cy="17" r="3.2" fill="#42d6a4" stroke="#2b163e" strokeWidth="2" />
                    <circle cx="0" cy="-28" r="6" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.4" />
                    <circle cx="-1.8" cy="-29.8" r="1.9" fill="#ffffff" />
                    <circle cx="-40" cy="-19" r="5.4" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.2" />
                    <circle cx="-41.6" cy="-20.6" r="1.6" fill="#ffffff" />
                    <circle cx="40" cy="-19" r="5.4" fill="#fff2a8" stroke="#2b163e" strokeWidth="3.2" />
                    <circle cx="38.4" cy="-20.6" r="1.6" fill="#ffffff" />
                  </g>

                  {/* Stitched Star Charm Left */}
                  <g transform="translate(84, 150) rotate(-14)">
                    <path
                      d="M0 -25 L7.5 -8.5 L25 -6 L11.5 5.5 L15.5 23 L0 13.5 L-15.5 23 L-11.5 5.5 L-25 -6 L-7.5 -8.5 Z"
                      fill="url(#vicStarBlue)"
                      stroke="#2b163e"
                      strokeWidth="4.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M0 -15 L4 -5 L13 -3.5"
                      fill="none"
                      stroke="rgba(255,255,255,0.68)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Brass Button & Emerald Ribbon Charm Right */}
                  <g transform="translate(426, 148)">
                    <path
                      d="M-6 10 L26 46 L9 43 L-1 58 L-24 20 Z"
                      fill="#20a876"
                      stroke="#2b163e"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M-14 14 L8 41"
                      stroke="#116948"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="0" cy="0" r="24" fill="url(#vicBrassBtn)" stroke="#2b163e" strokeWidth="5" />
                    <circle cx="0" cy="0" r="16.5" fill="none" stroke="#b8710f" strokeWidth="2.2" />
                    <path
                      d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5"
                      stroke="#4d2612"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <circle cx="-8" cy="-9" r="3.2" fill="rgba(255,255,255,0.58)" />
                  </g>
                </svg>
                <h2 className="victory-wordmark">VICTORY!</h2>
              </div>

              {/* Curved Royal Indigo-Gold Silk Ribbon */}
              <div className="outcome-ribbon-dock">
                <svg
                  className="outcome-ribbon-svg"
                  viewBox="0 0 460 94"
                  overflow="visible"
                  aria-label="Konvergen, Galat Terlebur"
                >
                  <defs>
                    <linearGradient id="vicSilkFront" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#613ba6" />
                      <stop offset="48%" stopColor="#391d6e" />
                      <stop offset="100%" stopColor="#210e45" />
                    </linearGradient>
                    <linearGradient id="vicSilkTail" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#462580" />
                      <stop offset="100%" stopColor="#1e0c3d" />
                    </linearGradient>
                    <linearGradient id="vicGoldTrim" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#e8a728" />
                      <stop offset="50%" stopColor="#fff2a8" />
                      <stop offset="100%" stopColor="#e8a728" />
                    </linearGradient>
                    <path id="vicRibbonTextArc" d="M 74,52 Q 230,69 386,52" />
                  </defs>

                  <path
                    d="M 84,32 L 16,24 L 34,47 L 14,72 L 88,76 Z"
                    fill="url(#vicSilkTail)"
                    stroke="#2b163e"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 84,32 L 62,64 L 88,76 Z"
                    fill="#14072b"
                    stroke="#2b163e"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 376,32 L 444,24 L 426,47 L 446,72 L 372,76 Z"
                    fill="url(#vicSilkTail)"
                    stroke="#2b163e"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 376,32 L 398,64 L 372,76 Z"
                    fill="#14072b"
                    stroke="#2b163e"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 56,19 Q 230,37 404,19 L 398,66 Q 230,84 62,66 Z"
                    fill="url(#vicSilkFront)"
                    stroke="#2b163e"
                    strokeWidth="4.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 64,26 Q 230,43 396,26"
                    fill="none"
                    stroke="url(#vicGoldTrim)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 68,60 Q 230,77 392,60"
                    fill="none"
                    stroke="url(#vicGoldTrim)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <text className="outcome-ribbon-text-shadow">
                    <textPath href="#vicRibbonTextArc" startOffset="50%" textAnchor="middle">
                      ✦ KONVERGEN · GALAT TERLEBUR ✦
                    </textPath>
                  </text>
                  <text className="outcome-ribbon-text">
                    <textPath href="#vicRibbonTextArc" startOffset="50%" textAnchor="middle">
                      ✦ KONVERGEN · GALAT TERLEBUR ✦
                    </textPath>
                  </text>
                  <g transform="translate(230, 17)">
                    <circle cx="0" cy="0" r="13.5" fill="url(#vicCrownGold)" stroke="#2b163e" strokeWidth="3.6" />
                    <circle cx="0" cy="0" r="8.2" fill="#20b981" stroke="#2b163e" strokeWidth="2.2" />
                    <path
                      d="M0 -5.5 L1.7 -1.7 L5.5 0 L1.7 1.7 L0 5.5 L-1.7 1.7 L-5.5 0 L-1.7 -1.7 Z"
                      fill="#fff7cc"
                    />
                  </g>
                </svg>
              </div>
            </header>

            {/* Compact Stitched Cream Storybook Summary Plaque */}
            <section className="outcome-summary-plaque is-victory">
              <p className="outcome-plaque-copy">
                <strong>{combat.enemy.name}</strong> berhasil dilebur dan konvergen oleh ketepatan numerik Dedot!
              </p>

              <div className="outcome-stat-medallions">
                <div className="outcome-stat-medal medal-gold">
                  <span>Giliran</span>
                  <strong>{combat.turn_number}</strong>
                </div>
                <div className="outcome-stat-medal medal-cobalt">
                  <span>Iterasi</span>
                  <strong>{combat.iteration_count}</strong>
                </div>
                <div className="outcome-stat-medal medal-emerald">
                  <span>Galat Akhir</span>
                  <strong>
                    <MathInline text={fmtNum(combat.current_error, 5)} />
                  </strong>
                </div>
              </div>

              {combat.victory_heal_note && (
                <div className="outcome-heal-badge">
                  <IconStoryHeart size={16} />
                  <span>{combat.victory_heal_note}</span>
                </div>
              )}
            </section>

            {/* 3 Completely Distinct, Differently Colored Luxury Action Buttons */}
            <div className="outcome-luxury-actions">
              {/* 1. Primary Vivid Emerald-Gold Express Ticket */}
              <button
                type="button"
                className="lux-outcome-btn lux-outcome-ticket"
                onMouseEnter={() => soundEngine.playSquishHover(0)}
                onClick={onBackMap}
              >
                <span className="lux-outcome-aura aura-emerald-gold" aria-hidden="true" />
                <span className="lux-ticket-body">
                  <svg className="lux-ticket-svg" viewBox="0 0 368 68" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="vicTicketEmerald" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#32d99a" />
                        <stop offset="54%" stopColor="#169c6a" />
                        <stop offset="100%" stopColor="#0e6e4a" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M16 3 H366 V63 H16 Q4 63 4 51 V44 A10 10 0 0 0 4 22 V15 Q4 3 16 3 Z"
                      fill="url(#vicTicketEmerald)"
                      stroke="#2b163e"
                      strokeWidth="3.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M21 9 H359 V57 H21 Q11 57 11 47 V45 A14 14 0 0 0 11 21 V19 Q11 9 21 9 Z"
                      fill="none"
                      stroke="rgba(255, 240, 184, 0.68)"
                      strokeWidth="1.9"
                      strokeDasharray="6 5"
                    />
                  </svg>
                  <span className="lux-ticket-content">
                    <span className="lux-ticket-emblem" aria-hidden="true">
                      <IconSteamTrain size={23} />
                    </span>
                    <span className="lux-ticket-text">
                      <strong>Lanjut ke Benua Ludoria</strong>
                      <small>Teruskan ekspedisi kereta Dedot</small>
                    </span>
                  </span>
                </span>
                <span className="lux-ticket-stub" aria-hidden="true">
                  <svg className="lux-ticket-svg" viewBox="0 0 74 68" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="vicGoldStub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fff2aa" />
                        <stop offset="100%" stopColor="#f5be3e" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M2 3 H58 Q70 3 70 15 V22 A10 10 0 0 0 70 44 V51 Q70 63 58 63 H2 Z"
                      fill="url(#vicGoldStub)"
                      stroke="#2b163e"
                      strokeWidth="3.6"
                      strokeLinejoin="round"
                    />
                    <line x1="2" y1="7" x2="2" y2="59" stroke="#0e6e4a" strokeWidth="2.4" strokeDasharray="4 4" />
                  </svg>
                  <span className="lux-ticket-stub-label">
                    <b>GO</b>
                    <IconArrowGo size={15} />
                  </span>
                </span>
              </button>

              <div className="outcome-secondary-row">
                {/* 2. Rich Cobalt-Sky Calculus Scroll */}
                <button
                  type="button"
                  className="lux-outcome-btn lux-btn-cobalt"
                  onMouseEnter={() => soundEngine.playSquishHover(1)}
                  onClick={onOpenAcademic}
                >
                  <span className="lux-outcome-aura aura-cobalt-sky" aria-hidden="true" />
                  <span className="lux-outcome-plate">
                    <span className="lux-outcome-medal" aria-hidden="true">
                      <IconScrollAbacus size={19} />
                    </span>
                    <span className="lux-outcome-plate-copy">
                      <strong>Bukti Numerik [F1]</strong>
                      <small>Lihat jejak perhitungan</small>
                    </span>
                  </span>
                </button>

                {/* 3. Warm Amber-Terracotta Wind-Up Rewind */}
                <button
                  type="button"
                  className="lux-outcome-btn lux-btn-amber"
                  disabled={busy}
                  onMouseEnter={() => soundEngine.playSquishHover(2)}
                  onClick={() => {
                    soundEngine.playClick();
                    onResetCombat();
                  }}
                >
                  <span className="lux-outcome-aura aura-amber-copper" aria-hidden="true" />
                  <span className="lux-outcome-plate">
                    <span className="lux-outcome-medal" aria-hidden="true">
                      <IconRewindKey size={19} />
                    </span>
                    <span className="lux-outcome-plate-copy">
                      <strong>Ulang Pertarungan [R]</strong>
                      <small>Coba strategi baru</small>
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showOutcomeModal && combat.is_defeat && (
        <div
          className="modal-backdrop outcome-backdrop-defeat"
          role="dialog"
          aria-modal="true"
          aria-label="Kekalahan Pertarungan"
        >
          <div className="defeat-moonlit-backdrop" aria-hidden="true">
            <svg className="defeat-moon-svg" viewBox="0 0 120 120" fill="none">
              <path
                d="M78 16 C48 18 26 42 28 72 C30 98 56 114 86 106 C64 102 52 84 54 62 C56 40 66 26 78 16 Z"
                fill="#ffd89c"
                stroke="#2b163e"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <circle cx="94" cy="36" r="3.5" fill="#ffe6b8" opacity="0.7" />
              <circle cx="24" cy="28" r="2.6" fill="#ffe6b8" opacity="0.6" />
            </svg>
          </div>

          <div className="outcome-royal-stage is-defeat">
            {/* Dramatic Twilight Plum-Crimson Cracked Velvet Crest + Broken Crown */}
            <header className="outcome-crest-assembly">
              <div className="defeat-velvet-crest">
                <span className="defeat-broken-crown-perch" aria-hidden="true">
                  <IconCrownBroken size={66} />
                </span>
                <svg
                  className="outcome-crest-svg"
                  viewBox="0 0 500 224"
                  overflow="visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="defVelvetBack" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#260b1d" />
                      <stop offset="100%" stopColor="#140512" />
                    </linearGradient>
                    <linearGradient id="defVelvetFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#69203d" />
                      <stop offset="52%" stopColor="#46142e" />
                      <stop offset="100%" stopColor="#270a21" />
                    </linearGradient>
                  </defs>

                  {/* Deep Shadow Silhouette */}
                  <path
                    d="M110 92 C126 60, 174 52, 208 68 C236 46, 282 46, 308 68 C342 54, 386 64, 394 96 C426 104, 434 144, 404 170 C408 194, 376 208, 344 200 C318 212, 274 212, 250 200 C224 212, 180 210, 154 198 C118 206, 86 188, 96 164 C68 142, 78 98, 110 92 Z"
                    transform="translate(7, 9)"
                    fill="url(#defVelvetBack)"
                    stroke="#1c0718"
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                  />

                  {/* Cracked Velvet Crest Body */}
                  <path
                    d="M110 92 C126 60, 174 52, 208 68 C236 46, 282 46, 308 68 C342 54, 386 64, 394 96 C426 104, 434 144, 404 170 C408 194, 376 208, 344 200 C318 212, 274 212, 250 200 C224 212, 180 210, 154 198 C118 206, 86 188, 96 164 C68 142, 78 98, 110 92 Z"
                    fill="url(#defVelvetFill)"
                    stroke="#1e0a24"
                    strokeWidth="6.8"
                    strokeLinejoin="round"
                  />

                  {/* Ragged Silver-Crimson Inner Stitch */}
                  <path
                    d="M122 100 C134 76, 174 68, 204 82 C232 62, 276 62, 302 82 C332 70, 370 78, 378 102 C404 108, 412 142, 388 164 C392 184, 364 196, 336 188 C312 198, 272 198, 250 188 C226 198, 186 196, 162 186 C132 192, 104 178, 112 158 C88 140, 96 104, 122 100 Z"
                    fill="none"
                    stroke="rgba(255, 134, 156, 0.56)"
                    strokeWidth="2.5"
                    strokeDasharray="7 7"
                    strokeLinecap="round"
                  />

                  {/* Dramatic Diagonal Velvet Cracks */}
                  <path
                    d="M156 78 L170 100 L158 116 M346 80 L332 102 L344 120"
                    fill="none"
                    stroke="#ff637c"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                </svg>
                <h2 className="defeat-wordmark">GAME OVER</h2>
              </div>

              {/* Torn Twilight Banner */}
              <div className="outcome-ribbon-dock">
                <svg
                  className="outcome-ribbon-svg"
                  viewBox="0 0 460 94"
                  overflow="visible"
                  aria-label="Stability Habis, Kembali ke Smaragdia"
                >
                  <defs>
                    <linearGradient id="defRibbonFront" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#851c39" />
                      <stop offset="52%" stopColor="#541028" />
                      <stop offset="100%" stopColor="#2e0819" />
                    </linearGradient>
                    <linearGradient id="defRibbonTail" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#521026" />
                      <stop offset="100%" stopColor="#210612" />
                    </linearGradient>
                    <path id="defRibbonTextArc" d="M 62,52 Q 230,69 398,52" />
                  </defs>

                  {/* Torn Ragged Left & Right Tails */}
                  <path
                    d="M 80,32 L 16,24 L 32,42 L 20,56 L 36,64 L 14,74 L 84,76 Z"
                    fill="url(#defRibbonTail)"
                    stroke="#1e0a24"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 380,32 L 444,24 L 428,42 L 440,56 L 424,64 L 446,74 L 376,76 Z"
                    fill="url(#defRibbonTail)"
                    stroke="#1e0a24"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 48,19 Q 230,37 412,19 L 406,66 Q 230,84 54,66 Z"
                    fill="url(#defRibbonFront)"
                    stroke="#1e0a24"
                    strokeWidth="4.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 56,26 Q 230,43 404,26"
                    fill="none"
                    stroke="rgba(255, 198, 134, 0.65)"
                    strokeWidth="2.2"
                    strokeDasharray="8 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 60,60 Q 230,77 400,60"
                    fill="none"
                    stroke="rgba(255, 198, 134, 0.55)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <text className="outcome-ribbon-text-shadow is-defeat">
                    <textPath href="#defRibbonTextArc" startOffset="50%" textAnchor="middle">
                      ✦ STABILITY HABIS · KEMBALI KE SMARAGDIA ✦
                    </textPath>
                  </text>
                  <text className="outcome-ribbon-text is-defeat">
                    <textPath href="#defRibbonTextArc" startOffset="50%" textAnchor="middle">
                      ✦ STABILITY HABIS · KEMBALI KE SMARAGDIA ✦
                    </textPath>
                  </text>
                  {/* Cracked Wax Brooch */}
                  <g transform="translate(230, 17)">
                    <circle cx="0" cy="0" r="12.5" fill="#a8203c" stroke="#1e0a24" strokeWidth="3.4" />
                    <path d="M-3 -8 L2 -1 L-2 3 L3 9" stroke="#ffd27d" strokeWidth="2.1" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
            </header>

            {/* Flavorful Twilight Summary Plaque */}
            <section className="outcome-summary-plaque is-defeat">
              <p className="outcome-plaque-copy">
                Dedot kehabisan energi saat menghadapi <strong>{combat.enemy.name}</strong>. Mari kumpulkan bintang dan mulai kembali dari wilayah Smaragdia!
              </p>

              <div className="outcome-stat-medallions">
                <div className="outcome-stat-medal medal-gold">
                  <span>Giliran</span>
                  <strong>{combat.turn_number}</strong>
                </div>
                <div className="outcome-stat-medal medal-cobalt">
                  <span>Iterasi</span>
                  <strong>{combat.iteration_count}</strong>
                </div>
                <div className="outcome-stat-medal medal-crimson">
                  <span>Galat Akhir</span>
                  <strong>
                    <MathInline text={fmtNum(combat.current_error, 4)} />
                  </strong>
                </div>
              </div>
            </section>

            {/* 2 Distinctly Colored Luxury Buttons */}
            <div className="outcome-luxury-actions">
              {/* 1. Vivid Crimson-Gold Royal Ticket */}
              <button
                type="button"
                className="lux-outcome-btn lux-outcome-ticket"
                disabled={busy}
                onMouseEnter={() => soundEngine.playSquishHover(0)}
                onClick={() => {
                  soundEngine.playClick();
                  if (onDefeatRestart) onDefeatRestart();
                  else onBackMap();
                }}
              >
                <span className="lux-outcome-aura aura-crimson-gold" aria-hidden="true" />
                <span className="lux-ticket-body">
                  <svg className="lux-ticket-svg" viewBox="0 0 368 68" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="defTicketCrimson" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f25565" />
                        <stop offset="55%" stopColor="#cf263e" />
                        <stop offset="100%" stopColor="#941328" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M16 3 H366 V63 H16 Q4 63 4 51 V44 A10 10 0 0 0 4 22 V15 Q4 3 16 3 Z"
                      fill="url(#defTicketCrimson)"
                      stroke="#2b163e"
                      strokeWidth="3.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M21 9 H359 V57 H21 Q11 57 11 47 V45 A14 14 0 0 0 11 21 V19 Q11 9 21 9 Z"
                      fill="none"
                      stroke="rgba(255, 236, 184, 0.68)"
                      strokeWidth="1.9"
                      strokeDasharray="6 5"
                    />
                  </svg>
                  <span className="lux-ticket-content">
                    <span className="lux-ticket-emblem" aria-hidden="true">
                      <IconRewindKey size={22} />
                    </span>
                    <span className="lux-ticket-text">
                      <strong>Mulai Ulang dari Smaragdia</strong>
                      <small>Bangkit kembali bersama Dedot!</small>
                    </span>
                  </span>
                </span>
                <span className="lux-ticket-stub" aria-hidden="true">
                  <svg className="lux-ticket-svg" viewBox="0 0 74 68" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="defGoldStub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fff2aa" />
                        <stop offset="100%" stopColor="#f5be3e" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M2 3 H58 Q70 3 70 15 V22 A10 10 0 0 0 70 44 V51 Q70 63 58 63 H2 Z"
                      fill="url(#defGoldStub)"
                      stroke="#2b163e"
                      strokeWidth="3.6"
                      strokeLinejoin="round"
                    />
                    <line x1="2" y1="7" x2="2" y2="59" stroke="#941328" strokeWidth="2.4" strokeDasharray="4 4" />
                  </svg>
                  <span className="lux-ticket-stub-label">
                    <b>GO</b>
                    <IconArrowGo size={15} />
                  </span>
                </span>
              </button>

              {/* 2. Rich Royal-Indigo Blueprint Scroll */}
              <div className="outcome-secondary-row is-single">
                <button
                  type="button"
                  className="lux-outcome-btn lux-btn-indigo"
                  onMouseEnter={() => soundEngine.playSquishHover(1)}
                  onClick={onOpenAcademic}
                >
                  <span className="lux-outcome-aura aura-indigo-royal" aria-hidden="true" />
                  <span className="lux-outcome-plate">
                    <span className="lux-outcome-medal" aria-hidden="true">
                      <IconScrollAbacus size={20} />
                    </span>
                    <span className="lux-outcome-plate-copy">
                      <strong>Bukti Numerik [F1]</strong>
                      <small>Pelajari analisis galat &amp; langkah iterasi terakhir</small>
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
