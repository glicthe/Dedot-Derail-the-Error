import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gameApi } from './api/client.ts';
import { soundEngine } from './audio/SoundEngine.ts';
import {
  StageController,
  type HudDomRefs,
  type ImpactPopupPayload,
} from './scene/StageController.ts';
import type {
  FloatingLabelItem,
  GameSnapshot,
  HintRecommendationData,
  ScreenMode,
} from './types/game.ts';
import { AcademicModal } from './ui/AcademicModal.tsx';
import { CombatOverlay } from './ui/CombatOverlay.tsx';
import { HintModal } from './ui/HintModal.tsx';
import { LabModal } from './ui/LabModal.tsx';
import { SceneTransition, type TransitionRequest } from './ui/SceneTransition.tsx';
import { SettingsModal } from './ui/SettingsModal.tsx';
import { StageMap } from './ui/StageMap.tsx';
import { TitleScreen } from './ui/TitleScreen.tsx';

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
  const [showSettings, setShowSettings] = useState(false);
  const [hintData, setHintData] = useState<HintRecommendationData | null>(null);
  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([]);

  const handleImpactPopup = useCallback((popup: ImpactPopupPayload) => {
    const anchors = stageCtrlRef.current?.latestAnchors;
    const hPt = anchors?.heroHead ?? { x: window.innerWidth * 0.22, y: window.innerHeight * 0.28 };
    const ePt = anchors?.enemyHead ?? { x: window.innerWidth * 0.78, y: window.innerHeight * 0.28 };
    const pt = popup.target === 'hero' ? hPt : ePt;
    const id = floatIdRef.current++;
    const jitterX = (Math.random() - 0.5) * 28;
    setFloatingLabels((prev) => [
      ...prev.slice(-8),
      { id, text: popup.text, color: popup.color, x: pt.x + jitterX, y: pt.y, large: popup.large },
    ]);
    window.setTimeout(() => {
      setFloatingLabels((prev) => prev.filter((item) => item.id !== id));
    }, 1150);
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
    const unsub = soundEngine.subscribe((s) => setMuted(s.muted));
    return unsub;
  }, []);

  const loadInitialState = useCallback(async () => {
    setErrorBanner(null);
    try {
      const snap = await gameApi.getState();
      setSnapshot(snap);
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
    if (screen === 'COMBAT' && snapshot?.combat) {
      stageCtrlRef.current?.syncCombat(snapshot.combat);
    }
  }, [screen, snapshot?.combat]);

  const runAction = useCallback(
    async (task: () => Promise<GameSnapshot>, nextScreen?: ScreenMode) => {
      if (busy) return;
      setBusy(true);
      setErrorBanner(null);
      try {
        const snap = await task();
        setSnapshot(snap);
        setHighlightedIndices([]);
        if (snap.combat) {
          stageCtrlRef.current?.syncCombat(snap.combat);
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
    void runAction(() => gameApi.resetCombat());
  }, [runAction]);

  const handleOpenHint = useCallback(async () => {
    soundEngine.playClick();
    try {
      const hint = await gameApi.getHint();
      setHintData(hint);
      setHighlightedIndices(hint.recommended_hand_indices);
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat petunjuk.');
    }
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
        setShowSettings(false);
        setHintData(null);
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
        setShowAcademic((v) => !v);
        return;
      }
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        if (hintData) setHintData(null);
        else void handleOpenHint();
        return;
      }
      if (showAcademic || showLab || showSettings || hintData || busy) return;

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
        setScreen('MAP');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    snapshot,
    showAcademic,
    showLab,
    showSettings,
    hintData,
    busy,
    handlePlayCard,
    handleEndTurn,
    handleResetCombat,
    handleOpenHint,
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

      {screen === 'TITLE' && (
        <TitleScreen
          onStart={() => {
            if (!snapshot) void loadInitialState();
            triggerTransition('Membuka Peta Rel Menara...', () => setScreen('MAP'));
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
          onSelectNode={handleSelectNode}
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
          onBindHudRefs={handleBindHudRefs}
          onPlayCard={handlePlayCard}
          onEndTurn={handleEndTurn}
          onResetCombat={handleResetCombat}
          onOpenAcademic={() => {
            soundEngine.playClick();
            setShowAcademic(true);
          }}
          onOpenHint={() => void handleOpenHint()}
          onOpenLab={() => {
            soundEngine.playClick();
            setShowLab(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setShowSettings(true);
          }}
          onBackMap={() => {
            soundEngine.playClick();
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
          onPlayCard={handlePlayCard}
          onClose={() => setHintData(null)}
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

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}

      <SceneTransition request={transitionReq} onComplete={handleClearTransition} />
    </div>
  );
};
