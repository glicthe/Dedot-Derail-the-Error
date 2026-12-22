/**
 * Sistem Game Feel (Juice) sesuai `.agents/skills/game-feel/SKILL.md`:
 * - Trauma-based screen shake kuadrat (trauma^2) berbasis sinus berlapis (bukan rand() berisik)
 * - Single-owner real-time Hit-Stop dengan penggabungan deadline untuk hantaman tumpang-tindih
 * - Kurva Easing standar (Back ease-out untuk pop, Cubic ease-in untuk antisipasi, ease-out settle)
 * - Pengaturan aksesibilitas: Reduce Shake (0-100%), Reduce Flashing (WCAG 2.3.1), Reduce Motion
 */

export type FeedbackTier = 'small' | 'medium' | 'large';

export interface AccessibilitySettings {
  shakeStrength: number; // 0..1 (default 0.75)
  reduceFlashing: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = 'codex_errorum_accessibility_v1';

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const m = Math.max(0, Math.min(1, t)) - 1;
  return 1 + c3 * m * m * m + c1 * m * m;
}

export function easeOutCubic(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u;
}

export function easeInCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * u;
}

export function easeInOutSine(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * u) - 1) / 2;
}

function shakeAxis(seed: number, t: number): number {
  return 0.6 * Math.sin(t * 11.0 + seed) + 0.4 * Math.sin(t * 23.0 + seed * 2.0);
}

export class GameFeelController {
  private trauma = 0;
  private shakeClock = 0;
  private readonly decay = 1.45; // trauma/detik pada waktu nyata (real time)
  private readonly maxOffsetX = 14;
  private readonly maxOffsetY = 9;
  private readonly maxRollRad = 0.016;

  // Single-owner real-time Hit-Stop
  private hitStopUntilMs = 0;
  private hitStopSlowScale = 0.04;

  // Screen flash (maksimal <= 3 kilatan/detik sesuai WCAG 2.3.1)
  private flashAmount = 0;
  private flashColor: [number, number, number] = [0.95, 0.78, 0.42];
  private recentFlashTimes: number[] = [];

  // Camera zoom punch lembut (terhenti otomatis bila reduceMotion aktif)
  private zoomPunch = 0;
  private zoomTarget = 0;

  private settings: AccessibilitySettings = {
    shakeStrength: 0.75,
    reduceFlashing: false,
    reduceMotion: false,
  };
  private listeners = new Set<(s: AccessibilitySettings) => void>();

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
      this.settings = {
        shakeStrength:
          typeof parsed.shakeStrength === 'number'
            ? Math.max(0, Math.min(1, parsed.shakeStrength))
            : 0.75,
        reduceFlashing: Boolean(parsed.reduceFlashing),
        reduceMotion: Boolean(parsed.reduceMotion),
      };
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Abaikan
    }
  }

  public getSettings(): AccessibilitySettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<AccessibilitySettings>): void {
    this.settings = {
      ...this.settings,
      ...patch,
      shakeStrength:
        patch.shakeStrength !== undefined
          ? Math.max(0, Math.min(1, patch.shakeStrength))
          : this.settings.shakeStrength,
    };
    this.saveSettings();
    this.listeners.forEach((fn) => fn(this.getSettings()));
  }

  public subscribe(fn: (s: AccessibilitySettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public addTrauma(amount: number): void {
    this.trauma = Math.min(1.0, this.trauma + Math.max(0, amount));
  }

  /**
   * Single-owner Hit-Stop real-time: hantaman berdekatan memperpanjang deadline tanpa reset prematur.
   */
  public triggerHitStop(durationSec: number, slowScale = 0.04): void {
    if (durationSec <= 0 || this.settings.reduceMotion) return;
    const clamped = Math.min(0.15, durationSec);
    const now = performance.now();
    const targetUntil = now + clamped * 1000;
    this.hitStopUntilMs = Math.max(this.hitStopUntilMs, targetUntil);
    this.hitStopSlowScale = Math.min(this.hitStopSlowScale, Math.max(0.0, slowScale));
  }

  public triggerFlash(rgb: [number, number, number], intensity = 0.42): void {
    const now = performance.now();
    this.recentFlashTimes = this.recentFlashTimes.filter((t) => now - t < 1000);
    // Patuhi batas WCAG 2.3.1 (maksimal 3 kilatan area luas per detik)
    if (this.recentFlashTimes.length >= 3) {
      return;
    }
    this.recentFlashTimes.push(now);
    this.flashColor = this.settings.reduceFlashing ? [0.96, 0.90, 0.78] : rgb;
    this.flashAmount = Math.min(
      this.settings.reduceFlashing ? 0.16 : 0.45,
      Math.max(this.flashAmount, intensity * (this.settings.reduceFlashing ? 0.35 : 1.0)),
    );
  }

  public triggerZoomPunch(amount = 0.025): void {
    if (this.settings.reduceMotion) return;
    this.zoomTarget = Math.min(0.045, Math.max(this.zoomTarget, amount));
  }

  /**
   * API bundel terpadu `feedback(tier)` sesuai tabel Tiers `game-feel/SKILL.md`.
   */
  public feedback(
    tier: FeedbackTier,
    opts?: { flashColor?: [number, number, number] },
  ): void {
    if (tier === 'small') {
      this.addTrauma(0.14);
      return;
    }
    if (tier === 'medium') {
      this.addTrauma(0.40);
      this.triggerHitStop(0.052, 0.05);
      this.triggerZoomPunch(0.016);
      this.triggerFlash(opts?.flashColor ?? [0.92, 0.72, 0.34], 0.22);
      return;
    }
    // large tier: crit, divergensi, boss hit, konvergensi/kematian
    this.addTrauma(0.82);
    this.triggerHitStop(0.115, 0.03);
    this.triggerZoomPunch(0.034);
    this.triggerFlash(opts?.flashColor ?? [0.96, 0.56, 0.26], 0.38);
  }

  public reset(): void {
    this.trauma = 0;
    this.hitStopUntilMs = 0;
    this.hitStopSlowScale = 1.0;
    this.flashAmount = 0;
    this.zoomPunch = 0;
    this.zoomTarget = 0;
  }

  /**
   * Memperbarui seluruh efek pada waktu nyata (realDt) dan mengembalikan:
   * - simDt: delta simulasi yang melambat saat Hit-Stop
   * - offsetX / offsetY / rollRad / zoom: transformasi kamera yang selalu kembali tepat ke 0
   */
  public step(realDt: number): {
    simDt: number;
    offsetX: number;
    offsetY: number;
    rollRad: number;
    zoom: number;
    flashAmount: number;
    flashColor: [number, number, number];
  } {
    const now = performance.now();
    let timeScale = 1.0;
    if (this.hitStopUntilMs > 0) {
      if (now >= this.hitStopUntilMs) {
        this.hitStopUntilMs = 0;
        this.hitStopSlowScale = 1.0;
      } else {
        timeScale = this.hitStopSlowScale;
      }
    }

    // Trauma meluruh pada waktu nyata agar kamera tidak membeku miring saat Hit-Stop!
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - this.decay * realDt);
      this.shakeClock += realDt * 2.4;
    }
    const strength = this.settings.reduceMotion ? 0 : this.settings.shakeStrength;
    const shake = this.trauma * this.trauma * strength;
    const offsetX = shake > 0.0005 ? this.maxOffsetX * shake * shakeAxis(1.3, this.shakeClock) : 0;
    const offsetY = shake > 0.0005 ? this.maxOffsetY * shake * shakeAxis(4.7, this.shakeClock) : 0;
    const rollRad =
      shake > 0.0005 && !this.settings.reduceMotion
        ? this.maxRollRad * shake * shakeAxis(9.1, this.shakeClock)
        : 0;

    // Zoom punch cepat keluar lalu pulih halus
    this.zoomPunch += (this.zoomTarget - this.zoomPunch) * Math.min(1, realDt * 18);
    this.zoomTarget = Math.max(0, this.zoomTarget - realDt * 0.12);
    if (this.zoomTarget === 0 && Math.abs(this.zoomPunch) < 0.0004) {
      this.zoomPunch = 0;
    }

    // Flash decay halus
    if (this.flashAmount > 0) {
      this.flashAmount = Math.max(0, this.flashAmount - realDt * 2.6);
    }

    return {
      simDt: realDt * timeScale,
      offsetX,
      offsetY,
      rollRad,
      zoom: 1.0 + this.zoomPunch,
      flashAmount: this.flashAmount,
      flashColor: this.flashColor,
    };
  }
}

export const gameFeel = new GameFeelController();
