import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gameApi } from './api/client.ts';
import { soundEngine } from './audio/SoundEngine.ts';
import {
  StageController,
  type HudDomRefs,
  type ImpactPopupPayload,
} from './scene/StageController.ts';
import type {
  CardData,
  FloatingLabelItem,
  GameSnapshot,
  HintCardRecommendation,
  HintRecommendationData,
  ScreenMode,
} from './types/game.ts';
import { AcademicModal } from './ui/AcademicModal.tsx';
import { CombatOverlay } from './ui/CombatOverlay.tsx';
import { HintModal } from './ui/HintModal.tsx';
import { LabModal } from './ui/LabModal.tsx';
import { SaveLoadModal } from './ui/SaveLoadModal.tsx';
import { SceneTransition, type TransitionRequest } from './ui/SceneTransition.tsx';
import { SettingsModal } from './ui/SettingsModal.tsx';
import { StageMap } from './ui/StageMap.tsx';
import { TitleScreen } from './ui/TitleScreen.tsx';
import './ui/save-load.css';

const IDLE_HINT_NUDGE_MS = 10_000;

export const App: React.FC = () => {
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const stageCtrlRef = useRef<StageController | null>(null);
  const floatIdRef = useRef(1);
  const transitionIdRef = useRef(1);

  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [transitionReq, setTransitionReq] = useState<TransitionRequest | null>(null);
  const [floatingLabels, setFloatingLabels] = useState<FloatingLabelItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const [showAcademic, setShowAcademic] = useState(false);
  const [showLab, setShowLab] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [cloudFogPref, setCloudFogPref] = useState<boolean>(true);
  const [hintData, setHintData] = useState<HintRecommendationData | null>(null);
  const [hintClosing, setHintClosing] = useState(false);
  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([]);
  const [hoveredCard, setHoveredCard] = useState<CardData | null>(null);
  const [nudgeRecommendation, setNudgeRecommendation] = useState<HintCardRecommendation | null>(null);
  const [hintNudgeSuppressedCycle, setHintNudgeSuppressedCycle] = useState<string | null>(null);
  const [cardActivityTick, setCardActivityTick] = useState(0);
  const nudgeCycleKeyRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const flashSaveToast = useCallback((msg: string) => {
    setSaveToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSaveToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const handleImpactPopup = useCallback((popup: ImpactPopupPayload) => {
    const anchors = stageCtrlRef.current?.latestAnchors;
    const hPt = anchors?.heroHead ?? { x: window.innerWidth * 0.22, y: window.innerHeight * 0.28 };
    const ePt = anchors?.enemyHead ?? { x: window.innerWidth * 0.78, y: window.innerHeight * 0.28 };
    const pt = popup.target === 'hero' ? hPt : ePt;
    const id = floatIdRef.current++;
    const jitterX = (Math.random() - 0.5) * 28;
    const isLong = popup.text.length > 26;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padX = isLong ? Math.min(240, vw * 0.28) : Math.min(170, vw * 0.18);
    const safeX = Math.max(padX, Math.min(vw - padX, pt.x + jitterX));
    const targetY = isLong && popup.target === 'hero' ? pt.y - 44 : pt.y;
    const safeY = Math.max(118, Math.min(vh - 170, targetY));
    const ttl = isLong ? 2150 : 1150;

    setFloatingLabels((prev) => [
      ...prev.slice(-8),
      { id, text: popup.text, color: popup.color, x: safeX, y: safeY, large: popup.large },
    ]);
    window.setTimeout(() => {
      setFloatingLabels((prev) => prev.filter((item) => item.id !== id));
    }, ttl);
  }, []);

  const handleBindHudRefs = useCallback((refs: HudDomRefs) => {
    stageCtrlRef.current?.bindHudDomRefs(refs);
  }, []);

  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;
    const ctrl = new StageController(host, handleImpactPopup);
    stageCtrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      stageCtrlRef.current = null;
    };
  }, [handleImpactPopup]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsub = soundEngine.subscribe((s) => setMuted(s.muted));
    return unsub;
  }, []);

  const loadInitialState = useCallback(async () => {
    setErrorBanner(null);
    try {
      const snap = await gameApi.getState();
      setSnapshot(snap);
      if (typeof snap.cloud_fog_enabled === 'boolean') {
        setCloudFogPref(snap.cloud_fog_enabled);
      }
      if (snap.combat) {
        stageCtrlRef.current?.syncCombat(snap.combat);
      }
      return snap;
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal terhubung ke server Python.');
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    gameApi
      .getState()
      .then((snap) => {
        if (!active) return;
        setSnapshot(snap);
        if (snap.combat) {
          stageCtrlRef.current?.syncCombat(snap.combat);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorBanner(err instanceof Error ? err.message : 'Gagal terhubung ke server Python.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    stageCtrlRef.current?.setMode(screen);
    if (screen !== 'COMBAT') {
      setHoveredCard(null);
    }
  }, [screen]);

  useEffect(() => {
    stageCtrlRef.current?.setHoverPreview(screen === 'COMBAT' ? hoveredCard : null);
  }, [screen, hoveredCard]);

  const activeCombat = snapshot?.combat ?? null;
  const isCombatActive = Boolean(
    activeCombat && !activeCombat.is_victory && !activeCombat.is_defeat,
  );
  const hasPlayableCard = Boolean(
    activeCombat && activeCombat.hand.some((c) => c.can_play),
  );
  const nudgeCycleKey =
    screen === 'COMBAT' && activeCombat
      ? `${activeCombat.enemy.enemy_id}|${activeCombat.stage_label}|${activeCombat.turn_number}|${cardActivityTick}`
      : null;
  nudgeCycleKeyRef.current = nudgeCycleKey;

  useEffect(() => {
    setNudgeRecommendation(null);
    const canRunIdleNudge =
      screen === 'COMBAT' &&
      isCombatActive &&
      !busy &&
      transitionReq === null &&
      !hintData &&
      !showAcademic &&
      !showLab &&
      !showSaveModal &&
      !showSettings &&
      hasPlayableCard &&
      nudgeCycleKey !== null &&
      hintNudgeSuppressedCycle !== nudgeCycleKey;

    if (!canRunIdleNudge) {
      return;
    }

    let aborted = false;
    const timerId = window.setTimeout(() => {
      void gameApi
        .getHint()
        .then((hint) => {
          if (aborted) return;
          const top = hint.recommended_cards[0] ?? null;
          if (!top) return;
          setNudgeRecommendation(top);
          soundEngine.playCardHover();
        })
        .catch(() => {
          // Abaikan diam-diam bila request hint gagal saat idle
        });
    }, IDLE_HINT_NUDGE_MS);

    return () => {
      aborted = true;
      window.clearTimeout(timerId);
    };
  }, [
    screen,
    isCombatActive,
    busy,
    transitionReq,
    hintData,
    showAcademic,
    showLab,
    showSaveModal,
    showSettings,
    hasPlayableCard,
    nudgeCycleKey,
    hintNudgeSuppressedCycle,
  ]);

  const runAction = useCallback(
    async (task: () => Promise<GameSnapshot>, nextScreen?: ScreenMode) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await task();
        setSnapshot(snap);
        setNudgeRecommendation(null);
        setCardActivityTick((t) => t + 1);
        if (typeof snap.cloud_fog_enabled === 'boolean') {
          setCloudFogPref(snap.cloud_fog_enabled);
        }
        setHighlightedIndices([]);
        setHoveredCard(null);
        if (snap.combat) {
          const deferOutcomeAnim = Boolean(
            snap.event &&
              (snap.event.type === 'play_card' ||
                snap.event.type === 'enemy_attack' ||
                snap.event.type === 'end_turn'),
          );
          stageCtrlRef.current?.syncCombat(snap.combat, deferOutcomeAnim);
        }
        if (nextScreen) {
          setScreen(nextScreen);
        }
        if (snap.event) {
          stageCtrlRef.current?.playActionEvent(snap.event);
        }
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Terjadi kesalahan komunikasi server.');
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  const triggerTransition = useCallback(
    (
      label: string,
      onMidpoint: () => void,
      variant: 'iris' | 'steam_curtain' = 'iris',
      sublabel?: string,
    ) => {
      const id = transitionIdRef.current++;
      setTransitionReq({ id, label, sublabel, variant, onMidpoint });
    },
    [],
  );

  const handleClearTransition = useCallback(() => {
    setTransitionReq(null);
  }, []);

  const handleSelectNode = useCallback(
    (nodeId: string, bossTitle?: string, moduleTag?: string) => {
      // Mulai pemanggilan API segera paralel dengan animasi tirai menutup agar ZERO race/layar kosong!
      const selectPromise = gameApi.selectNode(nodeId);
      triggerTransition(
        bossTitle ?? 'Stasiun Berikutnya',
        () => {
          void (async () => {
            setBusy(true);
            setErrorBanner(null);
            try {
              const snap = await selectPromise;
              setSnapshot(snap);
              setNudgeRecommendation(null);
              setCardActivityTick((t) => t + 1);
              setHighlightedIndices([]);
              if (snap.combat) {
                stageCtrlRef.current?.syncCombat(snap.combat);
              }
              setScreen('COMBAT');
              if (snap.event) {
                stageCtrlRef.current?.playActionEvent(snap.event);
              }
            } catch (err: unknown) {
              setErrorBanner(err instanceof Error ? err.message : 'Gagal memasuki stasiun pertarungan.');
            } finally {
              setBusy(false);
            }
          })();
        },
        'steam_curtain',
        moduleTag ? `${moduleTag} · Bersiap Memutar Rel!` : 'Kereta Ekspres Dedot Tiba!',
      );
    },
    [triggerTransition],
  );

  const handleResumeCombat = useCallback(() => {
    const activeNodeId = snapshot?.map.active_node_id;
    if (!activeNodeId) return;
    const activeNode = snapshot.map.nodes.find((n) => n.node_id === activeNodeId);
    const activeLabel = activeNode?.title ?? 'Pertarungan Aktif';
    const activeTag = activeNode?.module_tag
      ? `${activeNode.module_tag} · Melanjutkan Pertarungan!`
      : 'Melanjutkan Pertarungan!';

    if (snapshot.combat && !snapshot.combat.is_victory && !snapshot.combat.is_defeat) {
      const combatSnap = snapshot.combat;
      triggerTransition(
        activeLabel,
        () => {
          stageCtrlRef.current?.syncCombat(combatSnap);
          setScreen('COMBAT');
        },
        'steam_curtain',
        activeTag,
      );
      return;
    }

    handleSelectNode(activeNodeId, activeLabel, activeNode?.module_tag);
  }, [snapshot, triggerTransition, handleSelectNode]);

  const handleResetMap = useCallback(() => {
    void runAction(() => gameApi.resetMap(), 'MAP');
  }, [runAction]);

  const handlePlayCard = useCallback(
    (handIndex: number) => {
      void runAction(() => gameApi.playCard(handIndex));
    },
    [runAction],
  );

  const handleEndTurn = useCallback(() => {
    void runAction(() => gameApi.endTurn());
  }, [runAction]);

  const handleResetCombat = useCallback(() => {
    if (snapshot?.combat?.is_defeat) {
      void runAction(() => gameApi.resetMap(), 'MAP');
      return;
    }
    void runAction(() => gameApi.resetCombat());
  }, [runAction, snapshot?.combat?.is_defeat]);

  const handleDefeatRestart = useCallback(() => {
    void runAction(() => gameApi.resetMap(), 'MAP');
    flashSaveToast('Ekspedisi Roguelike dimulai ulang dari Wilayah W1.');
  }, [runAction, flashSaveToast]);

  const handleNewGameSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.newSave(slotId);
        setSnapshot(snap);
        setCloudFogPref(snap.cloud_fog_enabled ?? true);
        setHighlightedIndices([]);
        setShowSaveModal(false);
        triggerTransition(`Memulai Save ${slotId}...`, () => setScreen('MAP'));
        flashSaveToast(`Ekspedisi baru dimulai di Save ${slotId}.`);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal membuat permainan baru.');
      } finally {
        setBusy(false);
      }
    },
    [busy, triggerTransition, flashSaveToast],
  );

  const handleLoadSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.loadSave(slotId);
        setSnapshot(snap);
        setNudgeRecommendation(null);
        setCardActivityTick((t) => t + 1);
        setCloudFogPref(snap.cloud_fog_enabled ?? true);
        setHighlightedIndices([]);
        setShowSaveModal(false);
        const targetScreen: ScreenMode =
          snap.event?.target_screen === 'COMBAT' && snap.combat ? 'COMBAT' : 'MAP';
        if (snap.combat) {
          stageCtrlRef.current?.syncCombat(snap.combat);
        }
        triggerTransition(
          targetScreen === 'COMBAT' ? `Melanjutkan Save ${slotId}...` : `Memuat Peta Save ${slotId}...`,
          () => setScreen(targetScreen),
        );
        if (snap.event?.message) {
          flashSaveToast(snap.event.message);
        }
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat slot save.');
      } finally {
        setBusy(false);
      }
    },
    [busy, triggerTransition, flashSaveToast],
  );

  const handleSaveToSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.saveProgress(slotId, cloudFogPref);
        setSnapshot(snap);
        setShowSaveModal(false);
        flashSaveToast(snap.event?.message ?? `Progres tersimpan di Save ${slotId}!`);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan progres.');
      } finally {
        setBusy(false);
      }
    },
    [busy, cloudFogPref, flashSaveToast],
  );

  const handleDeleteSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.deleteSave(slotId);
        setSnapshot(snap);
        flashSaveToast(snap.event?.message ?? `Save ${slotId} dihapus.`);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal menghapus slot save.');
      } finally {
        setBusy(false);
      }
    },
    [busy, flashSaveToast],
  );

  const handleOpenHint = useCallback(async () => {
    soundEngine.playClick();
    setNudgeRecommendation(null);
    setHintNudgeSuppressedCycle(nudgeCycleKeyRef.current);
    try {
      const hint = await gameApi.getHint();
      setHintClosing(false);
      setHintData(hint);
      setHighlightedIndices(hint.recommended_hand_indices);
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat petunjuk.');
    }
  }, []);

  const handleDismissHintNudge = useCallback(() => {
    setNudgeRecommendation(null);
    setHintNudgeSuppressedCycle(nudgeCycleKeyRef.current);
  }, []);

  const handleFocusNudgeCard = useCallback((handIndex: number) => {
    setNudgeRecommendation(null);
    setHintNudgeSuppressedCycle(nudgeCycleKeyRef.current);
    setHighlightedIndices([handIndex]);
  }, []);

  const handleApplyLab = useCallback(
    async (payload: Record<string, unknown>) => {
      await runAction(() => gameApi.applyLabConfig(payload));
    },
    [runAction],
  );

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        setShowAcademic(false);
        setShowLab(false);
        setShowSaveModal(false);
        setShowSettings(false);
        if (hintData) setHintClosing(true);
        else if (nudgeRecommendation) handleDismissHintNudge();
        return;
      }

      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setShowLab((v) => !v);
        return;
      }

      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (screen !== 'COMBAT' || !snapshot?.combat) return;

      if (e.key === 'F1' || e.key === 'Tab') {
        e.preventDefault();
        setHoveredCard(null);
        setShowAcademic((v) => !v);
        return;
      }
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setHoveredCard(null);
        if (hintData) setHintClosing(true);
        else void handleOpenHint();
        return;
      }
      if (showAcademic || showLab || showSaveModal || showSettings || hintData || busy) return;

      if (e.key >= '1' && e.key <= '8') {
        const idx = Number(e.key) - 1;
        if (idx < snapshot.combat.hand.length) {
          e.preventDefault();
          handlePlayCard(idx);
        }
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        handleEndTurn();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetCombat();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        if (snapshot.combat.is_defeat) {
          handleDefeatRestart();
        } else {
          setScreen('MAP');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    snapshot,
    showAcademic,
    showLab,
    showSaveModal,
    showSettings,
    hintData,
    nudgeRecommendation,
    busy,
    handlePlayCard,
    handleEndTurn,
    handleResetCombat,
    handleDefeatRestart,
    handleOpenHint,
    handleDismissHintNudge,
    handleToggleMute,
  ]);

  const configSummary = snapshot
    ? `${snapshot.config.preset_name}${snapshot.config.rng_seed !== null ? ` (Seed ${snapshot.config.rng_seed})` : ''}`
    : 'Memuat...';

  return (
    <div className="game-viewport">
      <div ref={stageHostRef} className="codex-stage-host" />

      {errorBanner && (
        <div className="error-toast" role="alert">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)}>✕</button>
        </div>
      )}

      {saveToast && (
        <div className="save-toast-banner" role="status" aria-live="polite">
          <span>💾</span>
          <span>{saveToast}</span>
        </div>
      )}

      {screen === 'TITLE' && (
        <TitleScreen
          onStart={() => {
            if (!snapshot) {
              void loadInitialState().then((s) => {
                if (s) setShowSaveModal(true);
              });
            } else {
              void loadInitialState().then(() => setShowSaveModal(true));
            }
          }}
          onOpenLab={() => {
            if (!snapshot) {
              void loadInitialState().then((s) => {
                if (s) setShowLab(true);
              });
            } else {
              setShowLab(true);
            }
          }}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMute={handleToggleMute}
          muted={muted}
          serverReady={snapshot !== null}
        />
      )}

      {screen === 'MAP' && snapshot && (
        <StageMap
          map={snapshot.map}
          configSummary={configSummary}
          activeSaveLabel={snapshot.active_save?.label ?? null}
          activeCombatTurn={
            snapshot.combat && !snapshot.combat.is_victory && !snapshot.combat.is_defeat
              ? snapshot.combat.turn_number
              : null
          }
          initialCloudFog={cloudFogPref}
          onCloudFogChange={setCloudFogPref}
          onOpenSaveLoad={() => {
            void loadInitialState().then(() => setShowSaveModal(true));
          }}
          onSelectNode={handleSelectNode}
          onResumeCombat={snapshot.map.active_node_id ? handleResumeCombat : undefined}
          onResetRun={handleResetMap}
          onOpenLab={() => setShowLab(true)}
          onBackTitle={() => triggerTransition('Kembali ke Langit Dongeng...', () => setScreen('TITLE'))}
        />
      )}

      {screen === 'MAP' && !snapshot && (
        <div className="map-loading-fallback">
          <div className="storybook-modal outcome-storybook">
            <span className="storybook-eyebrow">MENYAMBUNG KE ENGINE NUMERIK</span>
            <h2>Menyiapkan Menara 5 Lantai...</h2>
            <p className="outcome-summary">
              Sedang mengambil status peta dari server Python lokal. Pastikan <code>play.py</code> aktif.
            </p>
            <div className="outcome-actions">
              <button
                type="button"
                className="btn-toy-primary"
                onClick={() => void loadInitialState()}
              >
                Coba Muat Ulang
              </button>
              <button
                type="button"
                className="btn-wood-secondary"
                onClick={() => setScreen('TITLE')}
              >
                Kembali ke Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'COMBAT' && snapshot?.combat && (
        <CombatOverlay
          combat={snapshot.combat}
          floatingLabels={floatingLabels}
          busy={busy}
          muted={muted}
          highlightedIndices={highlightedIndices}
          hoveredCard={hoveredCard}
          nudgeRecommendation={nudgeRecommendation}
          onDismissHintNudge={handleDismissHintNudge}
          onFocusNudgeCard={handleFocusNudgeCard}
          onBindHudRefs={handleBindHudRefs}
          onPlayCard={handlePlayCard}
          onHoverCard={setHoveredCard}
          onEndTurn={handleEndTurn}
          onResetCombat={handleResetCombat}
          onOpenAcademic={() => {
            soundEngine.playClick();
            setHoveredCard(null);
            setShowAcademic(true);
          }}
          onOpenHint={() => {
            setHoveredCard(null);
            void handleOpenHint();
          }}
          onOpenLab={() => {
            soundEngine.playClick();
            setHoveredCard(null);
            setShowLab(true);
          }}
          onOpenSaveLoad={() => {
            soundEngine.playClick();
            setHoveredCard(null);
            void loadInitialState().then(() => setShowSaveModal(true));
          }}
          onDefeatRestart={handleDefeatRestart}
          onOpenSettings={() => {
            soundEngine.playClick();
            setHoveredCard(null);
            setShowSettings(true);
          }}
          onBackMap={() => {
            soundEngine.playClick();
            setHoveredCard(null);
            if (snapshot.combat?.is_defeat) {
              handleDefeatRestart();
              return;
            }
            setScreen('MAP');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {showAcademic && snapshot?.combat && (
        <AcademicModal combat={snapshot.combat} onClose={() => setShowAcademic(false)} />
      )}

      {hintData && (
        <HintModal
          hint={hintData}
          closing={hintClosing}
          onPlayCard={handlePlayCard}
          onClose={() => {
            setHintData(null);
            setHintClosing(false);
          }}
        />
      )}

      {showLab && snapshot && (
        <LabModal
          config={snapshot.config}
          presets={snapshot.presets}
          onApply={handleApplyLab}
          onClose={() => setShowLab(false)}
        />
      )}

      {showSaveModal && snapshot && (
        <SaveLoadModal
          mode={screen === 'TITLE' ? 'TITLE' : 'ADVENTURE'}
          slots={snapshot.saves ?? []}
          activeSlotId={snapshot.active_save?.slot_id ?? null}
          busy={busy}
          onNewGame={handleNewGameSlot}
          onLoadSlot={handleLoadSlot}
          onSaveToSlot={screen === 'TITLE' ? undefined : handleSaveToSlot}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setShowSaveModal(false)}
        />
      )}

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}

      <SceneTransition request={transitionReq} onComplete={handleClearTransition} />
    </div>
  );
};
