"""Sintesis efek suara arkana prosedural murni Python (tanpa berkas WAV eksternal).

Aman sepenuhnya pada mode headless (SDL_AUDIODRIVER=dummy) atau perangkat
tanpa kartu suara; mendukung tombol senyap (mute) melalui hotkey [S].
"""

from __future__ import annotations

import array
import math
import os

import pygame


class SoundFX:
    """Pemutar efek suara ringan berbasis sintesis PCM 16-bit Pygame Mixer."""

    _SAMPLE_RATE: int = 22050

    def __init__(self, enabled: bool = True) -> None:
        self.muted: bool = not enabled
        self._available: bool = False
        self._sounds: dict[str, pygame.mixer.Sound] = {}

        if not enabled or os.environ.get("SDL_AUDIODRIVER") == "dummy":
            return

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self._SAMPLE_RATE, size=-16, channels=1, buffer=512)
            self._build_bank()
            self._available = True
        except pygame.error:
            self._available = False

    def _synth_tone(
        self,
        freqs: tuple[float, ...],
        duration: float,
        volume: float = 0.22,
        *,
        wave: str = "sine",
        sweep_end: float | None = None,
    ) -> pygame.mixer.Sound:
        """Menghasilkan sampel PCM 16-bit mono dengan amplop attack-decay halus."""
        n_samples = max(64, int(self._SAMPLE_RATE * duration))
        buf = array.array("h", [0] * n_samples)
        f0 = freqs[0]
        for i in range(n_samples):
            t = i / self._SAMPLE_RATE
            frac = i / max(1, n_samples - 1)
            env = min(1.0, frac * 14.0) * ((1.0 - frac) ** 1.6)
            val = 0.0
            if sweep_end is not None:
                f_cur = f0 + (sweep_end - f0) * frac
                phase = math.tau * (f0 * t + 0.5 * (sweep_end - f0) * t * frac)
                val = math.sin(phase)
                if wave == "saw":
                    val = 0.6 * val + 0.4 * math.sin(2.0 * phase)
            else:
                for f in freqs:
                    if wave == "tri":
                        val += (2.0 / math.pi) * math.asin(math.sin(math.tau * f * t))
                    else:
                        val += math.sin(math.tau * f * t)
                val /= max(1, len(freqs))
            sample = int(max(-32767, min(32767, val * env * volume * 32767)))
            buf[i] = sample
        return pygame.mixer.Sound(buffer=buf.tobytes())

    def _build_bank(self) -> None:
        """Membangun bank efek suara arkana pada memori."""
        self._sounds = {
            "click": self._synth_tone((540.0, 810.0), 0.06, 0.14),
            "attack": self._synth_tone((420.0,), 0.18, 0.22, sweep_end=190.0, wave="saw"),
            "newton": self._synth_tone((880.0,), 0.22, 0.24, sweep_end=260.0, wave="saw"),
            "shield": self._synth_tone((523.25, 659.25, 783.99), 0.24, 0.20),
            "fourier": self._synth_tone((587.33, 880.0, 1174.66), 0.30, 0.22),
            "modifier": self._synth_tone((660.0,), 0.16, 0.18, sweep_end=990.0),
            "divergence": self._synth_tone((190.0,), 0.32, 0.26, sweep_end=82.0, wave="saw"),
            "enemy_hit": self._synth_tone((220.0,), 0.20, 0.24, sweep_end=95.0, wave="saw"),
            "victory": self._synth_tone((523.25, 659.25, 783.99, 1046.5), 0.45, 0.24),
            "defeat": self._synth_tone((261.63, 233.08, 174.61), 0.45, 0.24, wave="tri"),
        }

    def toggle_mute(self) -> bool:
        """Membalik status mute dan mengembalikan status barunya."""
        self.muted = not self.muted
        return self.muted

    def play(self, name: str) -> None:
        """Memutar efek suara jika tersedia dan tidak sedang di-mute."""
        if self.muted or not self._available:
            return
        snd = self._sounds.get(name)
        if snd is not None:
            try:
                snd.play()
            except pygame.error:
                pass
