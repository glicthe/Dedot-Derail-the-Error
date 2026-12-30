/**
 * Sistem Skala Viewport Dinamis Full-Bleed · "Dedot: Derail the Error"
 *
 * Acuan desain dasar mengacu pada ukuran jendela standar `1440 × 860`.
 * Saat jendela dibesarkan, fullscreen (1920×1080 / 2560×1440), atau diperkecil,
 * `.game-viewport` diskalakan proporsional tanpa letterbox/garis hitam,
 * sementara rasio layar yang berbeda mengisi penuh area tampilan secara mulus.
 */

export const DESIGN_WIDTH = 1440;
export const DESIGN_HEIGHT = 860;

export interface ViewportMetrics {
  scale: number;
  logicalWidth: number;
  logicalHeight: number;
  physicalWidth: number;
  physicalHeight: number;
}

let initialized = false;
let listenersBound = false;
let cachedMetrics: ViewportMetrics = {
  scale: 1,
  logicalWidth: DESIGN_WIDTH,
  logicalHeight: DESIGN_HEIGHT,
  physicalWidth: DESIGN_WIDTH,
  physicalHeight: DESIGN_HEIGHT,
};

/** Hitung skala dan dimensi logis dari ukuran fisik viewport saat ini. */
export function computeViewportMetrics(physicalW: number, physicalH: number): ViewportMetrics {
  const safeW = Math.max(320, Number.isFinite(physicalW) && physicalW > 0 ? physicalW : DESIGN_WIDTH);
  const safeH = Math.max(240, Number.isFinite(physicalH) && physicalH > 0 ? physicalH : DESIGN_HEIGHT);
  const scale = Math.min(safeW / DESIGN_WIDTH, safeH / DESIGN_HEIGHT);
  return {
    scale,
    logicalWidth: safeW / scale,
    logicalHeight: safeH / scale,
    physicalWidth: safeW,
    physicalHeight: safeH,
  };
}

/** Sinkronkan CSS custom properties (`--vp-scale`, `--vp-w`, `--vp-h`) dengan ukuran window. */
export function syncViewportScale(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return cachedMetrics;
  }
  const next = computeViewportMetrics(window.innerWidth, window.innerHeight);
  cachedMetrics = next;
  initialized = true;

  if (typeof document !== 'undefined' && document.documentElement) {
    const style = document.documentElement.style;
    style.setProperty('--vp-scale', next.scale.toFixed(6));
    style.setProperty('--vp-w', `${next.logicalWidth.toFixed(3)}px`);
    style.setProperty('--vp-h', `${next.logicalHeight.toFixed(3)}px`);
  }
  return next;
}

/** Inisialisasi listener capture-phase resize dan fullscreenchange sebelum React mount. */
export function initViewportScale(): ViewportMetrics {
  const metrics = syncViewportScale();
  if (!listenersBound && typeof window !== 'undefined') {
    listenersBound = true;
    // Capture phase agar CSS vars & metrics logis selalu segar sebelum listener komponen/canvas berjalan
    window.addEventListener(
      'resize',
      () => {
        syncViewportScale();
      },
      true,
    );
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', () => {
        syncViewportScale();
        window.dispatchEvent(new Event('resize'));
      });
    }
  }
  return metrics;
}

/** Ambil metrik viewport terkini; otomatis menyinkronkan jika ukuran window baru berubah. */
export function getViewportMetrics(): ViewportMetrics {
  if (typeof window !== 'undefined') {
    if (
      !initialized ||
      Math.abs(cachedMetrics.physicalWidth - window.innerWidth) > 0.5 ||
      Math.abs(cachedMetrics.physicalHeight - window.innerHeight) > 0.5
    ) {
      return syncViewportScale();
    }
  }
  return cachedMetrics;
}

/** Hitung DPR efektif canvas agar rendering tetap tajam pada mode fullscreen resolusi tinggi. */
export function getEffectiveCanvasDpr(maxDpr = 1.85): number {
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const vpScale = getViewportMetrics().scale;
  return Math.min(Math.max(1, deviceDpr * Math.max(1, vpScale)), maxDpr);
}
