/**
 * Mesin Audio Multi-Bus Adaptif 5-Ruangan "Nightmary Toybox"
 * Sesuai `.agents/skills/audio-design/SKILL.md`:
 * - Bus: Master <- DynamicsCompressor (Limiter) <- [MusicDuck <- Music, SFX, Ambience, UI]
 * - 5 Tema Musik Berbeda untuk Tiap Ruangan Stage (otomatis berganti via `setStageTheme(0..5)`):
 *   0 (Title/Peta): Lullaby Kotak Musik Malam lembut
 *   1 (Stage 1 - Kamar Tidur): Twisted 3/4 Music-Box Waltz
 *   2 (Stage 2 - Ruang TV): Clockwork Toy-March bertempo detak jam
 *   3 (Stage 3 - Loteng Bulan): Carousel Glockenspiel misterius
 *   4 (Stage 4 - Kamar Mandi): Bubble-Pop Marimba sinkopasi
 *   5 (Stage 5 - BOSS KING MONKI): Toybox Soulslike Boss Orchestra (drum mainan cepat + melodi mencekam!)
 * - Foley khusus: tarikan tali busur bintang, hantaman kancing lepas, & desis bara lebur saat musuh mati!
 */

export type SpellSoundKind =
  | 'attack'
  | 'newton'
  | 'bisection'
  | 'fourier'
  | 'shield'
  | 'modifier'
  | 'annealing'
  | 'divergence'
  | 'enemy_hit'
  | 'impact_steel'
  | 'impact_heavy'
  | 'victory'
  | 'defeat';

export interface AudioMixerSettings {
  muted: boolean;
  master: number;
  music: number;
  sfx: number;
}

interface ThemeSequence {
  stepMs: number;
  notes: number[];
  bass: number[];
  wave: OscillatorType;
  tickBeat?: boolean;
  bossDrum?: boolean;
}

const STAGE_THEMES: Record<number, ThemeSequence> = {
  // 0: Title / Peta: Kotak musik malam tenang (D minor / F major)
  0: {
    stepMs: 680,
    notes: [587.33, 698.46, 880.0, 698.46, 659.25, 587.33, 523.25, 659.25],
    bass: [146.83, 0, 0, 0, 130.81, 0, 0, 0],
    wave: 'sine',
  },
  // 1: Stage 1 (Kamar Tidur & Benteng Selimut): Twisted 3/4 Nursery Waltz
  1: {
    stepMs: 470,
    notes: [587.33, 698.46, 880.0, 587.33, 698.46, 932.33, 523.25, 659.25, 783.99, 554.37, 659.25, 880.0],
    bass: [146.83, 0, 0, 116.54, 0, 0, 130.81, 0, 0, 110.0, 0, 0],
    wave: 'sine',
  },
  // 2: Stage 2 (Ruang TV Statis): Clockwork Toy March bertempo tik-tok!
  2: {
    stepMs: 360,
    notes: [523.25, 622.25, 783.99, 622.25, 587.33, 739.99, 698.46, 493.88],
    bass: [130.81, 0, 196.0, 0, 146.83, 0, 123.47, 0],
    wave: 'triangle',
    tickBeat: true,
  },
  // 3: Stage 3 (Loteng Musik Bulan Purnama): Swirling Harmonic Carousel
  3: {
    stepMs: 410,
    notes: [659.25, 783.99, 987.77, 1318.5, 1174.7, 987.77, 880.0, 739.99, 659.25, 880.0, 987.77, 739.99],
    bass: [164.81, 0, 0, 146.83, 0, 0, 130.81, 0, 0, 123.47, 0, 0],
    wave: 'sine',
  },
  // 4: Stage 4 (Kamar Mandi Gelembung): Eerie-Bouncy Bubble Marimba
  4: {
    stepMs: 380,
    notes: [493.88, 587.33, 739.99, 0, 880.0, 739.99, 659.25, 587.33],
    bass: [123.47, 0, 185.0, 146.83, 110.0, 0, 164.81, 146.83],
    wave: 'triangle',
  },
  // 5: Stage 5 (BOSS KING MONKI): Intense Driving Toybox Soulslike Orchestra!
  5: {
    stepMs: 255,
    notes: [587.33, 587.33, 698.46, 880.0, 830.61, 698.46, 659.25, 554.37, 587.33, 880.0, 932.33, 880.0, 783.99, 698.46, 659.25, 554.37],
    bass: [146.83, 0, 146.83, 0, 116.54, 0, 116.54, 0, 130.81, 0, 130.81, 0, 110.0, 110.0, 138.59, 0],
    wave: 'triangle',
    bossDrum: true,
  },
};

const AUDIO_STORAGE_KEY = 'nightmary_toybox_audio_v4';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private musicDuckBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private uiBus: GainNode | null = null;

  private activeThemeId = 0;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private ambienceStarted = false;
  private lastHoverAt = 0;
  private settings: AudioMixerSettings = {
    muted: false,
    master: 0.85,
    music: 0.5,
    sfx: 0.84,
  };
  private listeners = new Set<(s: AudioMixerSettings) => void>();

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as Partial<AudioMixerSettings>;
      this.settings = {
        muted: Boolean(p.muted),
        master: typeof p.master === 'number' ? Math.max(0, Math.min(1, p.master)) : 0.85,
        music: typeof p.music === 'number' ? Math.max(0, Math.min(1, p.music)) : 0.5,
        sfx: typeof p.sfx === 'number' ? Math.max(0, Math.min(1, p.sfx)) : 0.84,
      };
    } catch {
      // Abaikan
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Abaikan
    }
  }

  public getSettings(): AudioMixerSettings {
    return { ...this.settings };
  }

  public subscribe(fn: (s: AudioMixerSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * Mengganti musik ruangan adaptif setiap kali memasuki Stage / Ruangan berbeda (0..5)!
   */
  public setStageTheme(themeId: number): void {
    const clamped = Math.max(0, Math.min(5, Math.floor(themeId)));
    if (this.activeThemeId === clamped && this.musicTimer !== null) return;
    this.activeThemeId = clamped;
    this.musicStep = 0;
    if (this.ctx) {
      this.restartThemeScheduler();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      const ctx = new AudioCtor();
      this.ctx = ctx;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 12;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.18;
      limiter.connect(ctx.destination);
      this.limiter = limiter;

      this.masterBus = ctx.createGain();
      this.masterBus.connect(limiter);

      this.musicDuckBus = ctx.createGain();
      this.musicDuckBus.gain.value = 1.0;
      this.musicDuckBus.connect(this.masterBus);

      this.musicBus = ctx.createGain();
      this.musicBus.connect(this.musicDuckBus);

      this.ambienceBus = ctx.createGain();
      this.ambienceBus.connect(this.musicDuckBus);

      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.masterBus);

      this.uiBus = ctx.createGain();
      this.uiBus.connect(this.masterBus);

      this.applyBusVolumes();
      this.startAmbience(ctx);
      this.restartThemeScheduler();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private restartThemeScheduler(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const seq = STAGE_THEMES[this.activeThemeId] ?? STAGE_THEMES[0];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.ctx.state !== 'running') return;
      const s = STAGE_THEMES[this.activeThemeId] ?? STAGE_THEMES[0];
      const idx = this.musicStep % s.notes.length;
      const note = s.notes[idx];
      const bass = s.bass[idx % s.bass.length];
      this.musicStep++;

      if (note > 0) {
        const dur = s.bossDrum ? 0.24 : 0.65;
        this.playTone(this.musicBus, s.wave, note, note * 0.997, dur, s.bossDrum ? 0.085 : 0.068);
        this.playTone(this.musicBus, 'sine', note * 2, note * 2, 0.14, 0.018);
      }
      if (bass > 0) {
        this.playTone(this.musicBus, s.bossDrum ? 'sawtooth' : 'sine', bass, bass * 0.98, 0.36, s.bossDrum ? 0.065 : 0.052);
      }
      if (s.tickBeat) {
        this.playNoiseBurst(this.musicBus, 0.025, idx % 2 === 0 ? 2800 : 1900, 3.0, 0.04, 'bandpass');
      }
      if (s.bossDrum && idx % 2 === 0) {
        // Drum timpani mainan menghentak di Boss Stage 5!
        this.playTone(this.musicBus, 'sine', 135, 52, 0.16, 0.14);
        if (idx % 4 === 2) {
          this.playNoiseBurst(this.musicBus, 0.055, 1600, 1.4, 0.07, 'bandpass');
        }
      }
    }, seq.stepMs);
  }

  private startAmbience(ctx: AudioContext): void {
    if (this.ambienceStarted || !this.ambienceBus) return;
    this.ambienceStarted = true;
    const bufLen = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      ch[i] = last * 1.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.value = 0.055;
    src.connect(f);
    f.connect(g);
    g.connect(this.ambienceBus);
    src.start(ctx.currentTime);
  }

  private applyBusVolumes(): void {
    if (!this.ctx || !this.masterBus || !this.musicBus || !this.sfxBus || !this.ambienceBus || !this.uiBus) {
      return;
    }
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.master * this.settings.master;
    const mus = this.settings.music * this.settings.music;
    const sfx = this.settings.sfx * this.settings.sfx;
    this.masterBus.gain.setTargetAtTime(m, now, 0.02);
    this.musicBus.gain.setTargetAtTime(mus * 0.48, now, 0.03);
    this.ambienceBus.gain.setTargetAtTime(mus * 0.3, now, 0.03);
    this.sfxBus.gain.setTargetAtTime(sfx, now, 0.02);
    this.uiBus.gain.setTargetAtTime(sfx * 0.85, now, 0.02);
  }

  public updateSettings(patch: Partial<AudioMixerSettings>): void {
    this.settings = {
      ...this.settings,
      ...patch,
      master: patch.master !== undefined ? Math.max(0, Math.min(1, patch.master)) : this.settings.master,
      music: patch.music !== undefined ? Math.max(0, Math.min(1, patch.music)) : this.settings.music,
      sfx: patch.sfx !== undefined ? Math.max(0, Math.min(1, patch.sfx)) : this.settings.sfx,
    };
    this.saveSettings();
    this.applyBusVolumes();
    this.listeners.forEach((fn) => fn(this.getSettings()));
  }

  public toggleMute(): boolean {
    this.updateSettings({ muted: !this.settings.muted });
    return this.settings.muted;
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  private duckMusic(dipLinear = 0.25, holdSec = 0.22, releaseSec = 0.44): void {
    if (!this.ctx || !this.musicDuckBus) return;
    const now = this.ctx.currentTime;
    const g = this.musicDuckBus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(dipLinear, now + 0.02);
    g.setValueAtTime(dipLinear, now + holdSec);
    g.linearRampToValueAtTime(1.0, now + holdSec + releaseSec);
  }

  private randPitch(base: number, semitoneSpread = 0.8): number {
    const semi = (Math.random() * 2 - 1) * semitoneSpread;
    return base * Math.pow(2, semi / 12);
  }

  private randVol(base: number, spread = 0.12): number {
    return base * (1 + (Math.random() * 2 - 1) * spread);
  }

  private playNoiseBurst(
    bus: GainNode,
    dur: number,
    freq: number,
    q: number,
    peak: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const len = Math.max(256, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.5);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = this.randPitch(freq, 1.0);
    f.Q.value = q;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    g.gain.setValueAtTime(this.randVol(peak), t0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t0);
  }

  private playTone(
    bus: GainNode,
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    peak: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(26, f1), t0 + dur);
    g.gain.setValueAtTime(0.0008, t0);
    g.gain.linearRampToValueAtTime(this.randVol(peak, 0.1), t0 + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    osc.connect(g);
    g.connect(bus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  public playCardHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 55) return;
    this.lastHoverAt = now;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiBus) return;
    this.playTone(this.uiBus, 'sine', this.randPitch(640, 0.7), 860, 0.05, 0.052);
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.uiBus) return;
    this.playTone(this.uiBus, 'triangle', this.randPitch(390, 0.6), 720, 0.065, 0.13);
    this.playNoiseBurst(this.uiBus, 0.03, 1950, 1.8, 0.075, 'bandpass');
  }

  /** Bunyi pantul jiggle-squishy lucu yang berbeda untuk setiap tombol Main Menu! */
  public playSquishHover(variant = 0): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 65) return;
    this.lastHoverAt = now;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiBus) return;
    const roots = [523.25, 587.33, 659.25, 783.99, 880.0];
    const base = roots[Math.abs(variant) % roots.length];
    this.playTone(this.uiBus, 'sine', base * 0.84, base * 1.16, 0.095, 0.095);
    this.playTone(this.uiBus, 'triangle', base * 1.5, base * 1.75, 0.065, 0.045, 0.035);
  }

  /** Efek suara swoosh kotak musik + kilau bintang untuk transisi lingkaran 007! */
  public playIrisTransition(phase: 'close' | 'open'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const bus = this.sfxBus;
    if (phase === 'close') {
      this.playNoiseBurst(bus, 0.28, 760, 1.3, 0.14, 'bandpass');
      [880.0, 783.99, 659.25, 523.25].forEach((f, i) => {
        this.playTone(bus, 'sine', f, f * 0.96, 0.22, 0.11, i * 0.055);
      });
    } else {
      this.playNoiseBurst(bus, 0.24, 1380, 1.5, 0.12, 'bandpass');
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(bus, 'sine', f, f * 1.03, 0.3, 0.12, i * 0.05);
      });
    }
  }

  /** Tarikan tali busur bintang proyektor! */
  public playWindup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    this.playTone(this.sfxBus, 'triangle', 260, 620, 0.12, 0.11);
    this.playNoiseBurst(this.sfxBus, 0.09, 2500, 2.0, 0.09, 'bandpass');
  }

  public playSpell(kind: SpellSoundKind): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const bus = this.sfxBus;

    if (kind === 'bisection') {
      this.playTone(bus, 'triangle', 620, 340, 0.08, 0.22);
      this.playTone(bus, 'sine', 960, 640, 0.1, 0.18, 0.07);
      return;
    }

    if (kind === 'newton') {
      this.duckMusic(0.45, 0.12, 0.28);
      this.playTone(bus, 'sawtooth', 420, 1280, 0.14, 0.12);
      this.playTone(bus, 'sine', 1174, 1568, 0.22, 0.14, 0.09);
      return;
    }

    if (kind === 'fourier') {
      [587.33, 698.46, 880.0, 1174.66].forEach((f, idx) => {
        this.playTone(bus, 'sine', f, f, 0.34, 0.13, idx * 0.05);
      });
      return;
    }

    if (kind === 'shield') {
      // Bunyi cincin parry kuning ala Nightmary Rhymes!
      this.playTone(bus, 'sine', 587.33, 880, 0.1, 0.16);
      this.playTone(bus, 'triangle', 880, 1174, 0.32, 0.13, 0.05);
      return;
    }

    if (kind === 'modifier') {
      this.playTone(bus, 'sine', 660, 1046, 0.14, 0.13);
      this.playTone(bus, 'triangle', 1318, 1318, 0.2, 0.09, 0.05);
      return;
    }

    if (kind === 'annealing') {
      this.duckMusic(0.32, 0.22, 0.38);
      this.playNoiseBurst(bus, 0.24, 920, 0.9, 0.22, 'lowpass');
      this.playTone(bus, 'sine', 210, 760, 0.22, 0.22);
      this.playTone(bus, 'sine', 1046.5, 1568, 0.28, 0.14, 0.15);
      return;
    }

    if (kind === 'divergence' || kind === 'enemy_hit') {
      this.duckMusic(0.28, 0.2, 0.36);
      this.playNoiseBurst(bus, 0.22, 520, 0.9, 0.28, 'lowpass');
      this.playTone(bus, 'sawtooth', 195, 68, 0.28, 0.18);
      return;
    }

    if (kind === 'impact_steel' || kind === 'attack') {
      this.playTone(bus, 'triangle', this.randPitch(320, 0.6), 120, 0.12, 0.22);
      this.playTone(bus, 'sine', this.randPitch(1120, 0.6), 780, 0.11, 0.1);
      return;
    }

    if (kind === 'impact_heavy') {
      this.duckMusic(0.28, 0.22, 0.42);
      this.playTone(bus, 'triangle', 220, 62, 0.24, 0.28);
      this.playTone(bus, 'sine', 960, 1640, 0.18, 0.14, 0.02);
      this.playNoiseBurst(bus, 0.18, 1350, 1.1, 0.22, 'bandpass');
      return;
    }

    if (kind === 'victory') {
      // Desis bara efek LEBUR + fanfare kotak musik kemenangan!
      this.duckMusic(0.22, 0.6, 0.7);
      this.playNoiseBurst(bus, 0.65, 1450, 0.8, 0.22, 'bandpass');
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, idx) => {
        this.playTone(bus, 'sine', f, f * 1.002, 0.58, 0.15, 0.1 + idx * 0.085);
      });
      return;
    }

    if (kind === 'defeat') {
      this.duckMusic(0.2, 0.6, 0.75);
      [587.33, 523.25, 466.16, 392.0, 293.66].forEach((f, idx) => {
        this.playTone(bus, 'sine', f, f * 0.98, 0.48, 0.15, idx * 0.14);
      });
    }
  }

  /** Peluit uap ceria Kereta Ekspres Dedot saat berangkat menuju stasiun! */
  public playTrainWhistle(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    // Dua tiupan peluit harmonis (F#5 + A5) + desis uap ringan
    this.playTone(bus, 'triangle', 740, 748, 0.19, 0.13, 0);
    this.playTone(bus, 'sine', 880, 886, 0.19, 0.1, 0);
    this.playTone(bus, 'triangle', 740, 756, 0.34, 0.14, 0.24);
    this.playTone(bus, 'sine', 880, 896, 0.34, 0.11, 0.24);
    this.playNoiseBurst(bus, 0.32, 1800, 1.4, 0.08, 'bandpass');
  }

  /** Gesekan kertas lembut saat membalik halaman atau memilih tab buku kartu. */
  public playPageFlip(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playNoiseBurst(bus, 0.09, this.randPitch(1950, 0.7), 1.6, 0.08, 'bandpass');
    this.playTone(bus, 'sine', 520, 760, 0.07, 0.04);
  }

  /** Bunyi sampul buku kulit menutup mantap atau membuka halus saat pergantian giliran. */
  public playBookCover(closing: boolean): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    if (closing) {
      this.playNoiseBurst(bus, 0.11, 540, 1.1, 0.14, 'lowpass');
      this.playTone(bus, 'triangle', 175, 78, 0.12, 0.13);
    } else {
      this.playNoiseBurst(bus, 0.13, 1450, 1.35, 0.09, 'bandpass');
      this.playTone(bus, 'sine', 260, 480, 0.11, 0.055);
    }
  }

  /** Bunyi robekan halaman buku dongeng saat kartu dimainkan. */
  public playPageRip(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playNoiseBurst(bus, 0.13, 1450, 1.15, 0.16, 'bandpass');
    this.playNoiseBurst(bus, 0.11, 2750, 1.4, 0.13, 'bandpass', 0.045);
    this.playTone(bus, 'triangle', 340, 165, 0.09, 0.09, 0.03);
  }

  /** Desis lembut lembap saat tisu basah ditarik naik atau keluar dari kemasan. */
  public playTissuePull(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playNoiseBurst(bus, 0.18, 2200, 1.2, 0.075, 'bandpass');
    this.playTone(bus, 'sine', 420, 680, 0.16, 0.045);
  }

  /** Suara kerutan kertas/tisu saat diremas menjadi gumpalan. */
  public playTissueCrumple(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playNoiseBurst(bus, 0.07, 2400, 1.5, 0.12, 'bandpass', 0);
    this.playNoiseBurst(bus, 0.08, 3100, 1.7, 0.13, 'bandpass', 0.055);
    this.playNoiseBurst(bus, 0.09, 1950, 1.4, 0.11, 'bandpass', 0.115);
    this.playTone(bus, 'triangle', 520, 240, 0.12, 0.06, 0.04);
  }

  /** Suara poof lembut saat membuka/menutup Kabut Awan di Peta Dunia. */
  public playCloudPoof(opening: boolean): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playNoiseBurst(bus, 0.18, opening ? 1400 : 850, 1.0, 0.08, 'lowpass');
    this.playTone(bus, 'sine', opening ? 360 : 520, opening ? 620 : 320, 0.14, 0.09);
  }

  /** Suara tirai beludru & hembusan uap transisi masuk arena pertarungan! */
  public playSteamCurtain(phase: 'close' | 'open'): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    if (phase === 'close') {
      this.playNoiseBurst(bus, 0.35, 1650, 0.9, 0.14, 'bandpass');
      this.playTone(bus, 'triangle', 440, 659.25, 0.24, 0.13, 0.04);
      this.playTone(bus, 'sine', 880, 1046.5, 0.22, 0.1, 0.16);
    } else {
      this.playNoiseBurst(bus, 0.28, 2100, 1.1, 0.1, 'bandpass');
      this.playTone(bus, 'triangle', 587.33, 880, 0.22, 0.11, 0.02);
    }
  }

  /** Lonceng peri berkilau 4 nada yang khas & jelas saat hint rekomendasi idle muncul! */
  public playHintNudge(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    // Glissando lonceng emas naik (E6 -> G#6 -> B6 -> E7) + shimmer lembut
    const notes = [1318.5, 1661.2, 1975.5, 2637.0];
    notes.forEach((freq, idx) => {
      this.playTone(bus, 'sine', freq, freq * 1.006, 0.26, 0.11, idx * 0.065);
      this.playTone(bus, 'triangle', freq * 0.5, freq * 0.5, 0.16, 0.045, idx * 0.065);
    });
  }

  /** Bunyi jepitan kuningan papan klip + gulungan kertas blueprint saat Bukti Numerik dibuka/ditutup! */
  public playClipboardScroll(opening: boolean): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    if (opening) {
      // Klik jepitan kuningan + manik sempoa kayu + gesekan gulungan perkamen membuka
      this.playTone(bus, 'triangle', 880, 1320, 0.07, 0.11, 0);
      this.playTone(bus, 'sine', 640, 960, 0.06, 0.08, 0.055);
      this.playNoiseBurst(bus, 0.22, 1850, 1.35, 0.09, 'bandpass', 0.08);
      this.playTone(bus, 'sine', 523.25, 783.99, 0.16, 0.06, 0.12);
    } else {
      // Gulungan menutup kembali + klik lembut
      this.playNoiseBurst(bus, 0.16, 1500, 1.2, 0.08, 'bandpass', 0);
      this.playTone(bus, 'triangle', 740, 440, 0.09, 0.08, 0.11);
    }
  }

  /** Suara konfirmasi lembut saat kotak dialog konfirmasi ulang muncul. */
  public playConfirmPrompt(): void {
    const ctx = this.ensureContext();
    const bus = this.uiBus;
    if (!ctx || !bus || this.settings.muted) return;
    this.playTone(bus, 'triangle', 440, 587.33, 0.11, 0.1, 0);
    this.playTone(bus, 'sine', 587.33, 493.88, 0.14, 0.08, 0.08);
  }
}

export const soundEngine = new SoundEngine();
