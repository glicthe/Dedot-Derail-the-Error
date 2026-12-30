import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gameApi } from './api/client.ts';
import { soundEngine } from './audio/SoundEngine.ts';
import { gameFeel } from './scene/GameFeel.ts';
import type { NightmaryAnimKind } from './scene/NightmaryEntities.ts';
import type {
  HudDomRefs,
  ImpactPopupPayload,
  StageController,
} from './scene/StageController.ts';
import type {
  CardData,
  FloatingLabelItem,
  GameSnapshot,
  HintCardRecommendation,
  HintRecommendationData,
  ScreenMode,
} from './types/game.ts';
import { IconCloseX, IconRewindKey, IconSaveJournal } from './ui/MapCraftIcons.tsx';
import type { BookTurnPhase } from './ui/CardHand.tsx';
import { SceneTransition, type TransitionRequest } from './ui/SceneTransition.tsx';
import { TitleScreen } from './ui/TitleScreen.tsx';
import {
  loadAcademicModal,
  loadCombatOverlay,
  loadHintModal,
  loadLabModal,
  loadSaveLoadModal,
  loadSettingsModal,
  loadStageController,
  loadStageMap,
  prewarmCombatAssets,
  prewarmFromTitle,
} from './utils/preloader.ts';
import { getViewportMetrics } from './utils/viewportScale.ts';
import './ui/save-load.css';

const StageMap = React.lazy(() => loadStageMap().then((m) => ({ default: m.StageMap })));
const CombatOverlay = React.lazy(() =>
  loadCombatOverlay().then((m) => ({ default: m.CombatOverlay })),
);
const AcademicModal = React.lazy(() =>
  loadAcademicModal().then((m) => ({ default: m.AcademicModal })),
);
const HintModal = React.lazy(() => loadHintModal().then((m) => ({ default: m.HintModal })));
const LabModal = React.lazy(() => loadLabModal().then((m) => ({ default: m.LabModal })));
const SaveLoadModal = React.lazy(() =>
  loadSaveLoadModal().then((m) => ({ default: m.SaveLoadModal })),
);
const SettingsModal = React.lazy(() =>
  loadSettingsModal().then((m) => ({ default: m.SettingsModal })),
);

const IDLE_HINT_NUDGE_MS = 8_500;
const IDLE_END_TURN_NUDGE_MS = 4_500;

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
  const [showCombatResetConfirm, setShowCombatResetConfirm] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [cloudFogPref, setCloudFogPref] = useState<boolean>(true);
  const [hintData, setHintData] = useState<HintRecommendationData | null>(null);
  const [hintClosing, setHintClosing] = useState(false);
  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([]);
  const [hoveredCard, setHoveredCard] = useState<CardData | null>(null);
  const [nudgeRecommendation, setNudgeRecommendation] = useState<HintCardRecommendation | null>(null);
  const [hintNudgeSuppressedCycle, setHintNudgeSuppressedCycle] = useState<string | null>(null);
  const [endTurnNudge, setEndTurnNudge] = useState(false);
  const [endTurnNudgeSuppressedCycle, setEndTurnNudgeSuppressedCycle] = useState<string | null>(null);
  const [outcomeModalReady, setOutcomeModalReady] = useState(false);
  const [cardActivityTick, setCardActivityTick] = useState(0);
  const [heroAnim, setHeroAnim] = useState<NightmaryAnimKind>('idle');
  const [heroHitTick, setHeroHitTick] = useState(0);
  const [turnTransitionActive, setTurnTransitionActive] = useState(false);
  const [bookTurnPhase, setBookTurnPhase] = useState<BookTurnPhase>('open');
  const [bookRevealCount, setBookRevealCount] = useState<number | null>(null);
  const [bookForcedSpread, setBookForcedSpread] = useState<number | null>(null);
  const [debugUnlockAll, setDebugUnlockAll] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('dedot_dbg_unlock') === '1';
    } catch {
      return false;
    }
  });
  const snapshotRef = useRef<GameSnapshot | null>(null);
  const nudgeCycleKeyRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const outcomeTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const screenRef = useRef<ScreenMode>('TITLE');
  screenRef.current = screen;
  const hoveredCardRef = useRef<CardData | null>(null);
  hoveredCardRef.current = hoveredCard;
  const hudRefsRef = useRef<HudDomRefs | null>(null);
  const stageInitPromiseRef = useRef<Promise<StageController | null> | null>(null);
  const turnTransitionActiveRef = useRef(false);
  const turnTimersRef = useRef<number[]>([]);
  const turnSeqTokenRef = useRef(0);

  const commitSnapshot = useCallback((snap: GameSnapshot) => {
    snapshotRef.current = snap;
    setSnapshot(snap);
  }, []);

  const clearTurnTransition = useCallback(() => {
    for (const timerId of turnTimersRef.current) {
      window.clearTimeout(timerId);
    }
    turnTimersRef.current = [];
    turnSeqTokenRef.current += 1;
    turnTransitionActiveRef.current = false;
    setTurnTransitionActive(false);
    setBookTurnPhase('open');
    setBookRevealCount(null);
    setBookForcedSpread(null);
  }, []);

  const scheduleTurnTimer = useCallback((delayMs: number, fn: () => void) => {
    const id = window.setTimeout(fn, delayMs);
    turnTimersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearTurnTransition();
    };
  }, [clearTurnTransition]);

  const clearOutcomeTimer = useCallback(() => {
    if (outcomeTimerRef.current !== null) {
      window.clearTimeout(outcomeTimerRef.current);
      outcomeTimerRef.current = null;
    }
  }, []);

  const scheduleOutcomeModal = useCallback(
    (kind: 'victory' | 'defeat') => {
      clearOutcomeTimer();
      setOutcomeModalReady(false);
      const reduceMotion = gameFeel.getSettings().reduceMotion;
      const delayMs =
        kind === 'victory'
          ? (reduceMotion ? 600 : 3200)
          : (reduceMotion ? 450 : 1600);
      outcomeTimerRef.current = window.setTimeout(() => {
        setOutcomeModalReady(true);
        outcomeTimerRef.current = null;
      }, delayMs);
    },
    [clearOutcomeTimer],
  );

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
    const { logicalWidth: vw, logicalHeight: vh } = getViewportMetrics();
    const hPt = anchors?.heroHead ?? { x: vw * 0.22, y: vh * 0.28 };
    const ePt = anchors?.enemyHead ?? { x: vw * 0.78, y: vh * 0.28 };
    const pt = popup.target === 'hero' ? hPt : ePt;
    const id = floatIdRef.current++;
    const jitterX = (Math.random() - 0.5) * 28;
    const isLong = popup.text.length > 26;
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
    hudRefsRef.current = refs;
    stageCtrlRef.current?.bindHudDomRefs(refs);
  }, []);

  const ensureStageController = useCallback(async (): Promise<StageController | null> => {
    if (stageCtrlRef.current) return stageCtrlRef.current;
    if (stageInitPromiseRef.current) return stageInitPromiseRef.current;

    const initPromise = loadStageController()
      .then(({ StageController: StageCtor }) => {
        if (!mountedRef.current) return null;
        if (stageCtrlRef.current) return stageCtrlRef.current;
        const host = stageHostRef.current;
        if (!host) return null;

        const ctrl = new StageCtor(host, handleImpactPopup);
        ctrl.setHeroStateListener((anim, hitTick) => {
          setHeroAnim(anim);
          setHeroHitTick(hitTick);
        });
        stageCtrlRef.current = ctrl;

        if (hudRefsRef.current) {
          ctrl.bindHudDomRefs(hudRefsRef.current);
        }
        ctrl.setMode(screenRef.current);
        if (snapshotRef.current?.combat) {
          ctrl.syncCombat(snapshotRef.current.combat);
        }
        ctrl.setHoverPreview(screenRef.current === 'COMBAT' ? hoveredCardRef.current : null);
        return ctrl;
      })
      .catch((err: unknown) => {
        if (mountedRef.current) {
          setErrorBanner(
            err instanceof Error ? err.message : 'Gagal memuat renderer panggung pertarungan.',
          );
        }
        return null;
      })
      .finally(() => {
        stageInitPromiseRef.current = null;
      });

    stageInitPromiseRef.current = initPromise;
    return initPromise;
  }, [handleImpactPopup]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stageCtrlRef.current?.setHeroStateListener(undefined);
      stageCtrlRef.current?.dispose();
      stageCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (outcomeTimerRef.current !== null) {
        window.clearTimeout(outcomeTimerRef.current);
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
      commitSnapshot(snap);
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
  }, [commitSnapshot]);

  const handleToggleDebugUnlockAll = useCallback(
    async (enabled: boolean) => {
      setDebugUnlockAll(enabled);
      try {
        window.localStorage.setItem('dedot_dbg_unlock', enabled ? '1' : '0');
      } catch {
        // abaikan jika localStorage dibatasi
      }
      try {
        const snap = await gameApi.setDebugUnlockAll(enabled);
        commitSnapshot(snap);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal memperbarui status.');
      }
    },
    [commitSnapshot],
  );

  useEffect(() => {
    let active = true;
    const savedDebug = (() => {
      try {
        return window.localStorage.getItem('dedot_dbg_unlock') === '1';
      } catch {
        return false;
      }
    })();
    const initPromise = savedDebug
      ? gameApi.setDebugUnlockAll(true)
      : gameApi.getState();
    initPromise
      .then((snap) => {
        if (!active) return;
        commitSnapshot(snap);
        if (typeof snap.debug_unlock_all === 'boolean') {
          setDebugUnlockAll(snap.debug_unlock_all);
        }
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
  }, [commitSnapshot]);

  useEffect(() => {
    if (screen === 'COMBAT') {
      void ensureStageController().then((ctrl) => {
        if (!ctrl || screenRef.current !== 'COMBAT') return;
        ctrl.setMode('COMBAT');
        if (snapshotRef.current?.combat) {
          ctrl.syncCombat(snapshotRef.current.combat);
        }
      });
      return;
    }

    stageCtrlRef.current?.setMode(screen);
    clearTurnTransition();
    clearOutcomeTimer();
    setOutcomeModalReady(false);
    setHoveredCard(null);
    setShowCombatResetConfirm(false);
  }, [screen, clearOutcomeTimer, clearTurnTransition, ensureStageController]);

  useEffect(() => {
    if (screen !== 'TITLE') return;
    let cancelPrewarm: (() => void) | null = null;
    const timerId = window.setTimeout(() => {
      cancelPrewarm = prewarmFromTitle();
    }, 320);
    return () => {
      window.clearTimeout(timerId);
      cancelPrewarm?.();
    };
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

  // Item #5: Rekomendasi kartu idle + lonceng hint + highlight otomatis (tetap persisten hingga main/tutup)
  useEffect(() => {
    setNudgeRecommendation(null);
    const canRunIdleNudge =
      screen === 'COMBAT' &&
      isCombatActive &&
      !busy &&
      !turnTransitionActive &&
      transitionReq === null &&
      !hintData &&
      !showAcademic &&
      !showLab &&
      !showSaveModal &&
      !showSettings &&
      !showCombatResetConfirm &&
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
          setHighlightedIndices([top.hand_index]);
          soundEngine.playHintNudge();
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
    turnTransitionActive,
    transitionReq,
    hintData,
    showAcademic,
    showLab,
    showSaveModal,
    showSettings,
    showCombatResetConfirm,
    hasPlayableCard,
    nudgeCycleKey,
    hintNudgeSuppressedCycle,
  ]);

  // Item #5: Hint Akhiri Giliran [E] ketika tidak ada lagi kartu yang dapat dimainkan
  useEffect(() => {
    setEndTurnNudge(false);
    const canRunEndTurnNudge =
      screen === 'COMBAT' &&
      isCombatActive &&
      !busy &&
      !turnTransitionActive &&
      transitionReq === null &&
      !hintData &&
      !showAcademic &&
      !showLab &&
      !showSaveModal &&
      !showSettings &&
      !showCombatResetConfirm &&
      !hasPlayableCard &&
      nudgeCycleKey !== null &&
      endTurnNudgeSuppressedCycle !== nudgeCycleKey;

    if (!canRunEndTurnNudge) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setEndTurnNudge(true);
      soundEngine.playHintNudge();
    }, IDLE_END_TURN_NUDGE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    screen,
    isCombatActive,
    busy,
    turnTransitionActive,
    transitionReq,
    hintData,
    showAcademic,
    showLab,
    showSaveModal,
    showSettings,
    showCombatResetConfirm,
    hasPlayableCard,
    nudgeCycleKey,
    endTurnNudgeSuppressedCycle,
  ]);

  const runAction = useCallback(
    async (task: () => Promise<GameSnapshot>, nextScreen?: ScreenMode) => {
      if (busy || turnTransitionActiveRef.current) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const prevCombat = snapshotRef.current?.combat ?? null;
        const snap = await task();
        const eventType = snap.event?.type ?? '';
        const isCombatActionEvent =
          eventType === 'play_card' ||
          eventType === 'end_turn' ||
          eventType === 'enemy_attack';
        const wasOngoingCombat = Boolean(
          prevCombat && !prevCombat.is_victory && !prevCombat.is_defeat,
        );

        if (snap.combat) {
          if (snap.combat.is_victory || snap.combat.is_defeat) {
            if (wasOngoingCombat || isCombatActionEvent) {
              scheduleOutcomeModal(snap.combat.is_victory ? 'victory' : 'defeat');
            } else if (outcomeTimerRef.current === null) {
              setOutcomeModalReady(true);
            }
          } else {
            clearOutcomeTimer();
            setOutcomeModalReady(false);
          }
        } else {
          clearOutcomeTimer();
          setOutcomeModalReady(false);
        }

        commitSnapshot(snap);
        setNudgeRecommendation(null);
        setEndTurnNudge(false);
        setCardActivityTick((t) => t + 1);
        if (typeof snap.cloud_fog_enabled === 'boolean') {
          setCloudFogPref(snap.cloud_fog_enabled);
        }
        setHighlightedIndices([]);
        setHoveredCard(null);
        if (snap.combat) {
          stageCtrlRef.current?.syncCombat(snap.combat, isCombatActionEvent);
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
    [busy, clearOutcomeTimer, commitSnapshot, scheduleOutcomeModal],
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
      clearTurnTransition();
      // Mulai API + pemuatan modul panggung paralel dengan tirai menutup agar ZERO layar kosong!
      const selectPromise = gameApi.selectNode(nodeId);
      const stagePromise = ensureStageController();
      void prewarmCombatAssets();
      triggerTransition(
        bossTitle ?? 'Stasiun Berikutnya',
        () => {
          void (async () => {
            setBusy(true);
            setErrorBanner(null);
            try {
              const [snap, ctrl] = await Promise.all([selectPromise, stagePromise]);
              clearOutcomeTimer();
              const alreadyEnded = Boolean(
                snap.combat && (snap.combat.is_victory || snap.combat.is_defeat),
              );
              setOutcomeModalReady(alreadyEnded);
              commitSnapshot(snap);
              setNudgeRecommendation(null);
              setEndTurnNudge(false);
              setCardActivityTick((t) => t + 1);
              setHighlightedIndices([]);
              ctrl?.setMode('COMBAT');
              if (snap.combat) {
                ctrl?.syncCombat(snap.combat);
              }
              setScreen('COMBAT');
              if (snap.event) {
                ctrl?.playActionEvent(snap.event);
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
    [clearOutcomeTimer, clearTurnTransition, commitSnapshot, ensureStageController, triggerTransition],
  );

  const handleResumeCombat = useCallback(() => {
    clearTurnTransition();
    const activeNodeId = snapshot?.map.active_node_id;
    if (!activeNodeId) return;
    const activeNode = snapshot.map.nodes.find((n) => n.node_id === activeNodeId);
    const activeLabel = activeNode?.title ?? 'Pertarungan Aktif';
    const activeTag = activeNode?.module_tag
      ? `${activeNode.module_tag} · Melanjutkan Pertarungan!`
      : 'Melanjutkan Pertarungan!';

    if (snapshot.combat && !snapshot.combat.is_victory && !snapshot.combat.is_defeat) {
      const combatSnap = snapshot.combat;
      const stagePromise = ensureStageController();
      void prewarmCombatAssets();
      triggerTransition(
        activeLabel,
        () => {
          void stagePromise.then((ctrl) => {
            clearOutcomeTimer();
            setOutcomeModalReady(false);
            ctrl?.setMode('COMBAT');
            ctrl?.syncCombat(combatSnap);
            setScreen('COMBAT');
          });
        },
        'steam_curtain',
        activeTag,
      );
      return;
    }

    handleSelectNode(activeNodeId, activeLabel, activeNode?.module_tag);
  }, [clearOutcomeTimer, clearTurnTransition, ensureStageController, snapshot, triggerTransition, handleSelectNode]);

  const handleResetMap = useCallback(() => {
    clearTurnTransition();
    void runAction(() => gameApi.resetMap(), 'MAP');
  }, [clearTurnTransition, runAction]);

  const handlePlayCard = useCallback(
    (handIndex: number) => {
      void runAction(() => gameApi.playCard(handIndex));
    },
    [runAction],
  );

  const handleEndTurn = useCallback(async () => {
    if (busy || turnTransitionActiveRef.current) return;
    clearTurnTransition();
    const seqToken = turnSeqTokenRef.current;

    turnTransitionActiveRef.current = true;
    setTurnTransitionActive(true);
    setBusy(true);
    setErrorBanner(null);
    setHoveredCard(null);
    setHighlightedIndices([]);
    setNudgeRecommendation(null);
    setEndTurnNudge(false);

    const reduceMotion = gameFeel.getSettings().reduceMotion;
    const reqStartMs = performance.now();

    if (!reduceMotion) {
      setBookTurnPhase('closing');
      setBookRevealCount(0);
      setBookForcedSpread(null);
      soundEngine.playBookCover(true);
    }

    try {
      const prevCombat = snapshotRef.current?.combat ?? null;
      const snap = await gameApi.endTurn();
      if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;

      const wasOngoingCombat = Boolean(
        prevCombat && !prevCombat.is_victory && !prevCombat.is_defeat,
      );
      if (typeof snap.cloud_fog_enabled === 'boolean') {
        setCloudFogPref(snap.cloud_fog_enabled);
      }
      setCardActivityTick((t) => t + 1);

      if (reduceMotion) {
        if (snap.combat) {
          if (snap.combat.is_victory || snap.combat.is_defeat) {
            if (
              wasOngoingCombat ||
              snap.event?.type === 'end_turn' ||
              snap.event?.type === 'enemy_attack'
            ) {
              scheduleOutcomeModal(snap.combat.is_victory ? 'victory' : 'defeat');
            } else if (outcomeTimerRef.current === null) {
              setOutcomeModalReady(true);
            }
          } else {
            clearOutcomeTimer();
            setOutcomeModalReady(false);
          }
          stageCtrlRef.current?.syncCombat(snap.combat, true);
        }
        commitSnapshot(snap);
        if (snap.event) {
          stageCtrlRef.current?.playActionEvent(snap.event);
        }
        scheduleTurnTimer(550, () => {
          if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
          turnTransitionActiveRef.current = false;
          setTurnTransitionActive(false);
          setBusy(false);
        });
        return;
      }

      // Sinkronkan stage 3D & jalankan animasi serangan musuh sambil buku menutup
      if (snap.combat) {
        stageCtrlRef.current?.syncCombat(snap.combat, true);
      }
      if (snap.event) {
        stageCtrlRef.current?.playActionEvent(snap.event);
      }

      const elapsed = performance.now() - reqStartMs;
      const tCloseDone = Math.max(0, 320 - elapsed);

      scheduleTurnTimer(tCloseDone, () => {
        if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
        commitSnapshot(snap);
        setBookTurnPhase('closed');
        setBookForcedSpread(0);
        setBookRevealCount(0);

        if (snap.combat && (snap.combat.is_victory || snap.combat.is_defeat)) {
          if (
            wasOngoingCombat ||
            snap.event?.type === 'end_turn' ||
            snap.event?.type === 'enemy_attack'
          ) {
            scheduleOutcomeModal(snap.combat.is_victory ? 'victory' : 'defeat');
          } else if (outcomeTimerRef.current === null) {
            setOutcomeModalReady(true);
          }
        } else if (snap.combat) {
          clearOutcomeTimer();
          setOutcomeModalReady(false);
        }
      });

      const isCombatEnded = Boolean(
        snap.combat && (snap.combat.is_victory || snap.combat.is_defeat),
      );
      if (isCombatEnded) {
        scheduleTurnTimer(tCloseDone + 420, () => {
          if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
          turnTransitionActiveRef.current = false;
          setTurnTransitionActive(false);
          setBusy(false);
        });
        return;
      }

      const tSlideStart = Math.max(tCloseDone + 120, 720 - elapsed);
      scheduleTurnTimer(tSlideStart, () => {
        if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
        setBookTurnPhase('positioning');
        setBookRevealCount(0);
        setBookForcedSpread(0);
      });

      const tOpenStart = tSlideStart + 210;
      scheduleTurnTimer(tOpenStart, () => {
        if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
        setBookTurnPhase('opening');
        setBookRevealCount(0);
        setBookForcedSpread(0);
        soundEngine.playBookCover(false);
      });

      const handLen = snap.combat?.hand.length ?? 0;
      let tCursor = tOpenStart + 340;

      if (handLen > 0) {
        for (let i = 0; i < handLen; i++) {
          if (i > 0 && i % 2 === 0) {
            tCursor += 65;
          }
          const revealStep = i + 1;
          const targetSpread = Math.floor(i / 2) * 2;
          scheduleTurnTimer(tCursor, () => {
            if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
            setBookTurnPhase('dealing');
            setBookForcedSpread(targetSpread);
            setBookRevealCount(revealStep);
            soundEngine.playPageFlip();
          });
          tCursor += 135;
        }
      }

      if (handLen > 2) {
        scheduleTurnTimer(tCursor + 120, () => {
          if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
          setBookForcedSpread(0);
          soundEngine.playPageFlip();
        });
        tCursor += 280;
      } else {
        tCursor = handLen === 0 ? tOpenStart + 380 : tCursor + 140;
      }

      const tSettleStart = tCursor;
      scheduleTurnTimer(tSettleStart, () => {
        if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
        setBookTurnPhase('settling');
        setBookForcedSpread(0);
      });

      scheduleTurnTimer(tSettleStart + 260, () => {
        if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
        setBookTurnPhase('open');
        setBookForcedSpread(null);
        setBookRevealCount(null);
        turnTransitionActiveRef.current = false;
        setTurnTransitionActive(false);
        setBusy(false);
      });
    } catch (err: unknown) {
      if (!mountedRef.current || turnSeqTokenRef.current !== seqToken) return;
      clearTurnTransition();
      setBusy(false);
      setErrorBanner(err instanceof Error ? err.message : 'Terjadi kesalahan komunikasi server.');
    }
  }, [
    busy,
    clearOutcomeTimer,
    clearTurnTransition,
    commitSnapshot,
    scheduleOutcomeModal,
    scheduleTurnTimer,
  ]);

  const handleResetCombat = useCallback(() => {
    if (snapshot?.combat?.is_defeat) {
      clearTurnTransition();
      void runAction(() => gameApi.resetMap(), 'MAP');
      return;
    }
    soundEngine.playConfirmPrompt();
    setHoveredCard(null);
    setShowCombatResetConfirm(true);
  }, [clearTurnTransition, runAction, snapshot?.combat?.is_defeat]);

  const handleConfirmResetCombat = useCallback(() => {
    soundEngine.playClick();
    setShowCombatResetConfirm(false);
    clearTurnTransition();
    void runAction(() => gameApi.resetCombat());
  }, [clearTurnTransition, runAction]);

  const handleDefeatRestart = useCallback(() => {
    clearTurnTransition();
    void runAction(() => gameApi.resetMap(), 'MAP');
    flashSaveToast('Ekspedisi dimulai ulang dari Smaragdia (Wilayah 1).');
  }, [clearTurnTransition, runAction, flashSaveToast]);

  const handleNewGameSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      clearTurnTransition();
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.newSave(slotId);
        clearOutcomeTimer();
        setOutcomeModalReady(false);
        commitSnapshot(snap);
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
    [busy, clearOutcomeTimer, clearTurnTransition, commitSnapshot, triggerTransition, flashSaveToast],
  );

  const handleLoadSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      clearTurnTransition();
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.loadSave(slotId);
        const targetScreen: ScreenMode =
          snap.event?.target_screen === 'COMBAT' && snap.combat ? 'COMBAT' : 'MAP';
        const loadedEndedCombat = Boolean(
          targetScreen === 'COMBAT' &&
            snap.combat &&
            (snap.combat.is_victory || snap.combat.is_defeat),
        );
        clearOutcomeTimer();
        setOutcomeModalReady(loadedEndedCombat);
        commitSnapshot(snap);
        setNudgeRecommendation(null);
        setEndTurnNudge(false);
        setCardActivityTick((t) => t + 1);
        setCloudFogPref(snap.cloud_fog_enabled ?? true);
        setHighlightedIndices([]);
        setShowSaveModal(false);
        if (targetScreen === 'COMBAT') {
          const stagePromise = ensureStageController();
          void prewarmCombatAssets();
          triggerTransition(`Melanjutkan Save ${slotId}...`, () => {
            void stagePromise.then((ctrl) => {
              clearOutcomeTimer();
              setOutcomeModalReady(loadedEndedCombat);
              ctrl?.setMode('COMBAT');
              if (snap.combat) ctrl?.syncCombat(snap.combat);
              setScreen('COMBAT');
            });
          });
        } else {
          void loadStageMap();
          triggerTransition(`Memuat Peta Save ${slotId}...`, () => {
            clearOutcomeTimer();
            setOutcomeModalReady(loadedEndedCombat);
            setScreen('MAP');
          });
        }
        if (snap.event?.message) {
          flashSaveToast(snap.event.message);
        }
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat slot save.');
      } finally {
        setBusy(false);
      }
    },
    [busy, clearOutcomeTimer, clearTurnTransition, commitSnapshot, ensureStageController, triggerTransition, flashSaveToast],
  );

  const handleSaveToSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.saveProgress(slotId, cloudFogPref);
        commitSnapshot(snap);
        setShowSaveModal(false);
        flashSaveToast(snap.event?.message ?? `Progres tersimpan di Save ${slotId}!`);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan progres.');
      } finally {
        setBusy(false);
      }
    },
    [busy, cloudFogPref, commitSnapshot, flashSaveToast],
  );

  const handleDeleteSlot = useCallback(
    async (slotId: number) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await gameApi.deleteSave(slotId);
        commitSnapshot(snap);
        flashSaveToast(snap.event?.message ?? `Save ${slotId} dihapus.`);
      } catch (err: unknown) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal menghapus slot save.');
      } finally {
        setBusy(false);
      }
    },
    [busy, commitSnapshot, flashSaveToast],
  );

  const handleOpenHint = useCallback(async () => {
    soundEngine.playClick();
    setNudgeRecommendation(null);
    setEndTurnNudge(false);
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
    setHighlightedIndices([]);
    setHintNudgeSuppressedCycle(nudgeCycleKeyRef.current);
  }, []);

  const handleDismissEndTurnNudge = useCallback(() => {
    setEndTurnNudge(false);
    setEndTurnNudgeSuppressedCycle(nudgeCycleKeyRef.current);
  }, []);

  // Bubble hint tetap persisten saat pemain klik fokus ke kartu; hanya tutup saat main kartu/akhiri giliran/✕
  const handleFocusNudgeCard = useCallback((handIndex: number) => {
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
        if (showCombatResetConfirm) {
          setShowCombatResetConfirm(false);
          return;
        }
        setShowAcademic(false);
        setShowLab(false);
        setShowSaveModal(false);
        setShowSettings(false);
        if (hintData) setHintClosing(true);
        else if (nudgeRecommendation) handleDismissHintNudge();
        else if (endTurnNudge) handleDismissEndTurnNudge();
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
      const isOutcomeTransitioning = Boolean(
        (snapshot.combat.is_victory || snapshot.combat.is_defeat) && !outcomeModalReady,
      );
      if (
        showAcademic ||
        showLab ||
        showSaveModal ||
        showSettings ||
        showCombatResetConfirm ||
        isOutcomeTransitioning ||
        hintData ||
        busy ||
        turnTransitionActive
      ) {
        return;
      }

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
    showCombatResetConfirm,
    outcomeModalReady,
    hintData,
    nudgeRecommendation,
    endTurnNudge,
    busy,
    turnTransitionActive,
    handlePlayCard,
    handleEndTurn,
    handleResetCombat,
    handleDefeatRestart,
    handleOpenHint,
    handleDismissHintNudge,
    handleDismissEndTurnNudge,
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
          <button type="button" onClick={() => setErrorBanner(null)} aria-label="Tutup pesan galat">
            <IconCloseX size={12} />
          </button>
        </div>
      )}

      {saveToast && (
        <div className="save-toast-banner" role="status" aria-live="polite">
          <IconSaveJournal size={16} />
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
              setShowSaveModal(true);
              void loadInitialState();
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

      <React.Suspense fallback={null}>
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
              if (snapshot) {
                setShowSaveModal(true);
                void loadInitialState();
              } else {
                void loadInitialState().then((s) => {
                  if (s) setShowSaveModal(true);
                });
              }
            }}
            onSelectNode={handleSelectNode}
            onResumeCombat={snapshot.map.active_node_id ? handleResumeCombat : undefined}
            onResetRun={handleResetMap}
            onOpenLab={() => setShowLab(true)}
            onBackTitle={() => {
              clearTurnTransition();
              triggerTransition('Kembali ke Langit Dongeng...', () => setScreen('TITLE'));
            }}
          />
        )}

        {screen === 'MAP' && !snapshot && (
          <div className="map-loading-fallback">
            <div className="storybook-modal outcome-storybook">
              <span className="storybook-eyebrow">MENYAMBUNG KE ENGINE NUMERIK</span>
              <h2>Menyiapkan Peta Benua Ludoria...</h2>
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
            heroAnim={heroAnim}
            heroHitTick={heroHitTick}
            highlightedIndices={highlightedIndices}
            hoveredCard={hoveredCard}
            nudgeRecommendation={nudgeRecommendation}
            endTurnNudge={endTurnNudge}
            outcomeModalReady={outcomeModalReady}
            turnTransitioning={turnTransitionActive}
            bookTurnPhase={bookTurnPhase}
            bookRevealCount={bookRevealCount}
            bookForcedSpread={bookForcedSpread}
            onDismissHintNudge={handleDismissHintNudge}
            onDismissEndTurnNudge={handleDismissEndTurnNudge}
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
              if (snapshot) {
                setShowSaveModal(true);
                void loadInitialState();
              } else {
                void loadInitialState().then((s) => {
                  if (s) setShowSaveModal(true);
                });
              }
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
              clearTurnTransition();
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

        {showSettings && (
          <SettingsModal
            debugUnlockAll={debugUnlockAll}
            onToggleDebugUnlockAll={(enabled) => void handleToggleDebugUnlockAll(enabled)}
            onClose={() => setShowSettings(false)}
          />
        )}
      </React.Suspense>

      {/* Modal Konfirmasi Ulang Pertarungan (Item #3) */}
      {showCombatResetConfirm && screen === 'COMBAT' && (
        <div
          className="modal-backdrop confirm-restart-backdrop"
          onClick={() => {
            soundEngine.playClick();
            setShowCombatResetConfirm(false);
          }}
        >
          <div
            className="confirm-restart-modal pop-in-el"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-combat-restart-title"
          >
            <button
              type="button"
              className="confirm-restart-close"
              onClick={() => {
                soundEngine.playClick();
                setShowCombatResetConfirm(false);
              }}
              aria-label="Tutup konfirmasi"
            >
              <IconCloseX size={13} />
            </button>

            <div className="confirm-restart-medallion" aria-hidden="true">
              <IconRewindKey size={26} />
            </div>

            <span className="confirm-restart-eyebrow">KONFIRMASI PERTARUNGAN</span>
            <h2 id="confirm-combat-restart-title" className="confirm-restart-title">
              Ulang Pertarungan?
            </h2>
            <p className="confirm-restart-desc">
              Progres giliran, perisai, dan langkah komputasi numerik di stasiun ini akan
              dikembalikan ke giliran awal. Yakin ingin mengulang pertarungan?
            </p>

            <div className="confirm-restart-actions">
              <button
                type="button"
                className="confirm-btn-cancel"
                onClick={() => {
                  soundEngine.playClick();
                  setShowCombatResetConfirm(false);
                }}
              >
                Batal
              </button>
              <button
                type="button"
                className="confirm-btn-accept"
                onClick={handleConfirmResetCombat}
              >
                <IconRewindKey size={16} />
                <span>Ya, Ulangi!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SceneTransition request={transitionReq} onComplete={handleClearTransition} />
    </div>
  );
};
