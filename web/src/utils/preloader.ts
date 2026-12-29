/**
 * Lazy-chunk loader cache & idle background prewarmer for Dedot: Derail the Error.
 *
 * Ensures initial startup only downloads and parses what TitleScreen needs,
 * then silently preloads SaveLoadModal, World Map chunks + pre-baked 2048x2048
 * map tiles, and Combat chunks while the player browses Title or World Map.
 */

type StageMapModule = typeof import('../ui/StageMap.tsx');
type CombatOverlayModule = typeof import('../ui/CombatOverlay.tsx');
type StageControllerModule = typeof import('../scene/StageController.ts');
type SaveLoadModalModule = typeof import('../ui/SaveLoadModal.tsx');
type LabModalModule = typeof import('../ui/LabModal.tsx');
type SettingsModalModule = typeof import('../ui/SettingsModal.tsx');
type AcademicModalModule = typeof import('../ui/AcademicModal.tsx');
type HintModalModule = typeof import('../ui/HintModal.tsx');

let stageMapPromise: Promise<StageMapModule> | null = null;
let combatOverlayPromise: Promise<CombatOverlayModule> | null = null;
let stageControllerPromise: Promise<StageControllerModule> | null = null;
let saveLoadModalPromise: Promise<SaveLoadModalModule> | null = null;
let labModalPromise: Promise<LabModalModule> | null = null;
let settingsModalPromise: Promise<SettingsModalModule> | null = null;
let academicModalPromise: Promise<AcademicModalModule> | null = null;
let hintModalPromise: Promise<HintModalModule> | null = null;

export function loadStageMap(): Promise<StageMapModule> {
  if (!stageMapPromise) {
    stageMapPromise = import('../ui/StageMap.tsx').catch((err) => {
      stageMapPromise = null;
      throw err;
    });
  }
  return stageMapPromise;
}

export function loadCombatOverlay(): Promise<CombatOverlayModule> {
  if (!combatOverlayPromise) {
    combatOverlayPromise = import('../ui/CombatOverlay.tsx').catch((err) => {
      combatOverlayPromise = null;
      throw err;
    });
  }
  return combatOverlayPromise;
}

export function loadStageController(): Promise<StageControllerModule> {
  if (!stageControllerPromise) {
    stageControllerPromise = import('../scene/StageController.ts').catch((err) => {
      stageControllerPromise = null;
      throw err;
    });
  }
  return stageControllerPromise;
}

export function loadSaveLoadModal(): Promise<SaveLoadModalModule> {
  if (!saveLoadModalPromise) {
    saveLoadModalPromise = import('../ui/SaveLoadModal.tsx').catch((err) => {
      saveLoadModalPromise = null;
      throw err;
    });
  }
  return saveLoadModalPromise;
}

export function loadLabModal(): Promise<LabModalModule> {
  if (!labModalPromise) {
    labModalPromise = import('../ui/LabModal.tsx').catch((err) => {
      labModalPromise = null;
      throw err;
    });
  }
  return labModalPromise;
}

export function loadSettingsModal(): Promise<SettingsModalModule> {
  if (!settingsModalPromise) {
    settingsModalPromise = import('../ui/SettingsModal.tsx').catch((err) => {
      settingsModalPromise = null;
      throw err;
    });
  }
  return settingsModalPromise;
}

export function loadAcademicModal(): Promise<AcademicModalModule> {
  if (!academicModalPromise) {
    academicModalPromise = import('../ui/AcademicModal.tsx').catch((err) => {
      academicModalPromise = null;
      throw err;
    });
  }
  return academicModalPromise;
}

export function loadHintModal(): Promise<HintModalModule> {
  if (!hintModalPromise) {
    hintModalPromise = import('../ui/HintModal.tsx').catch((err) => {
      hintModalPromise = null;
      throw err;
    });
  }
  return hintModalPromise;
}

/** Schedules non-urgent work on idle time with safe fallback for webviews without requestIdleCallback. */
export function scheduleIdle(fn: () => void, timeoutMs = 1400): () => void {
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(fn, { timeout: timeoutMs });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(fn, 180);
  return () => window.clearTimeout(timer);
}

/**
 * Phased idle prewarmer while player is on TitleScreen:
 * 1) Save/Load modal (most common first click)
 * 2) World Map chunk + incremental 2048x2048 papercraft board pre-baking
 * 3) Settings & Lab modals
 */
export function prewarmFromTitle(): () => void {
  let cancelled = false;
  let cancelStep: (() => void) | null = null;

  const scheduleNext = (delayMs: number, task: () => void) => {
    const tid = window.setTimeout(() => {
      if (cancelled) return;
      cancelStep = scheduleIdle(() => {
        if (!cancelled) task();
      });
    }, delayMs);
    return () => {
      window.clearTimeout(tid);
      cancelStep?.();
    };
  };

  let cancelChain = scheduleNext(180, () => {
    void loadSaveLoadModal()
      .then(() => {
        if (cancelled) return;
        cancelChain = scheduleNext(120, () => {
          void loadStageMap()
            .then(({ prewarmTiledWorldBoard }) => prewarmTiledWorldBoard())
            .then(() => {
              if (cancelled) return;
              cancelChain = scheduleNext(220, () => {
                void loadSettingsModal();
                void loadLabModal();
              });
            })
            .catch(() => {
              // Abaikan diam-diam saat idle prewarm gagal
            });
        });
      })
      .catch(() => {
        // Abaikan diam-diam
      });
  });

  return () => {
    cancelled = true;
    cancelChain?.();
    cancelStep?.();
  };
}

/** Preloads Combat stage & overlay chunks (plus Academic/Hint modals during idle). */
export function prewarmCombatAssets(): Promise<void> {
  return Promise.all([loadStageController(), loadCombatOverlay()])
    .then(() => {
      scheduleIdle(() => {
        void loadAcademicModal();
        void loadHintModal();
      }, 2000);
    })
    .catch(() => {
      // Biarkan lazy route menangani retry saat benar-benar dibutuhkan
    });
}
