"""Konfigurasi percobaan parameter (Konfigurasi A vs B) untuk 6 modul numerik.

File ini murni Python tanpa import Pygame agar dapat digunakan oleh engine,
unit test, CLI (--seed / --preset), dan overlay Lab Parameter [L].
"""

from __future__ import annotations

from dataclasses import dataclass, replace

from config import (
    DEFAULT_EPSILON,
    DEFAULT_LEARNING_RATE,
    DEFAULT_SA_TEMPERATURE,
)
from engine.combat.models import CombatState


@dataclass
class ExperimentConfig:
    """Parameter numerik yang dapat disesuaikan untuk percobaan Konfigurasi A vs B."""

    preset_id: str = "default"
    preset_name: str = "Standar (Default)"
    description: str = "Konfigurasi bawaan permainan untuk seluruh 6 modul komputasi numerik."
    rng_seed: int | None = None

    # Modul 2: Taylor & Fourier
    fourier_harmonics: int = 4
    taylor_anchor: float = 0.0

    # Modul 3: Persamaan Nirlanjar
    epsilon: float = DEFAULT_EPSILON

    # Modul 5: Integrasi Numerik
    initial_partition_n: int = 4

    # Modul 6: Turunan Numerik
    derivative_h: float = 0.2

    # Modul 7: PDB (Euler & RK4)
    ode_euler_h: float = 0.25
    ode_rk4_h: float = 0.35

    # Modul 10: Optimasi
    initial_alpha: float = DEFAULT_LEARNING_RATE
    sa_temperature: float = DEFAULT_SA_TEMPERATURE

    def clone(self) -> ExperimentConfig:
        """Membuat salinan independen konfigurasi percobaan."""
        return replace(self)

    def is_default(self) -> bool:
        """Mengembalikan True jika semua parameter sama dengan nilai bawaan."""
        return (
            self.rng_seed is None
            and self.fourier_harmonics == 4
            and abs(self.taylor_anchor - 0.0) < 1e-9
            and abs(self.epsilon - DEFAULT_EPSILON) < 1e-12
            and self.initial_partition_n == 4
            and abs(self.derivative_h - 0.2) < 1e-9
            and abs(self.ode_euler_h - 0.25) < 1e-9
            and abs(self.ode_rk4_h - 0.35) < 1e-9
            and abs(self.initial_alpha - DEFAULT_LEARNING_RATE) < 1e-9
            and abs(self.sa_temperature - DEFAULT_SA_TEMPERATURE) < 1e-9
        )

    def to_dict(self) -> dict[str, object]:
        """Mengekspor seluruh parameter konfigurasi percobaan ke dictionary JSON-safe."""
        return {
            "preset_id": self.preset_id,
            "preset_name": self.preset_name,
            "description": self.description,
            "rng_seed": self.rng_seed,
            "fourier_harmonics": int(self.fourier_harmonics),
            "taylor_anchor": float(self.taylor_anchor),
            "epsilon": float(self.epsilon),
            "initial_partition_n": int(self.initial_partition_n),
            "derivative_h": float(self.derivative_h),
            "ode_euler_h": float(self.ode_euler_h),
            "ode_rk4_h": float(self.ode_rk4_h),
            "initial_alpha": float(self.initial_alpha),
            "sa_temperature": float(self.sa_temperature),
        }

    @classmethod
    def from_dict(cls, data: dict[str, object] | None) -> ExperimentConfig:
        """Membuat ExperimentConfig baru dari dictionary hasil deserialisasi secara aman."""
        if not isinstance(data, dict):
            return cls()
        raw_preset_id = str(data.get("preset_id", "default"))
        base = EXPERIMENT_PRESETS[raw_preset_id].clone() if raw_preset_id in EXPERIMENT_PRESETS else cls()
        raw_seed = data.get("rng_seed", base.rng_seed)
        seed_val: int | None = None
        if raw_seed not in (None, "", "null"):
            try:
                seed_val = int(raw_seed)  # type: ignore[arg-type]
            except (TypeError, ValueError):
                seed_val = None

        def _f(key: str, default: float, lo: float, hi: float) -> float:
            try:
                val = float(data.get(key, default))  # type: ignore[arg-type]
            except (TypeError, ValueError):
                return default
            return max(lo, min(hi, val))

        def _i(key: str, default: int, lo: int, hi: int) -> int:
            try:
                val = int(data.get(key, default))  # type: ignore[arg-type]
            except (TypeError, ValueError):
                return default
            return max(lo, min(hi, val))

        return cls(
            preset_id=raw_preset_id,
            preset_name=str(data.get("preset_name", base.preset_name)),
            description=str(data.get("description", base.description)),
            rng_seed=seed_val,
            fourier_harmonics=_i("fourier_harmonics", base.fourier_harmonics, 1, 8),
            taylor_anchor=_f("taylor_anchor", base.taylor_anchor, -10.0, 10.0),
            epsilon=_f("epsilon", base.epsilon, 1e-6, 1.0),
            initial_partition_n=_i("initial_partition_n", base.initial_partition_n, 1, 16),
            derivative_h=_f("derivative_h", base.derivative_h, 0.01, 2.0),
            ode_euler_h=_f("ode_euler_h", base.ode_euler_h, 0.05, 1.5),
            ode_rk4_h=_f("ode_rk4_h", base.ode_rk4_h, 0.05, 1.5),
            initial_alpha=_f("initial_alpha", base.initial_alpha, 0.005, 2.0),
            sa_temperature=_f("sa_temperature", base.sa_temperature, 0.5, 50.0),
        )


EXPERIMENT_PRESETS: dict[str, ExperimentConfig] = {
    "default": ExperimentConfig(),
    "m2_fourier_a": ExperimentConfig(
        preset_id="m2_fourier_a",
        preset_name="M2-A: Fourier N=2 (Parsial)",
        description="Ubah 1 parameter: jumlah harmonik Fourier = 2 (perisai belum pecah penuh).",
        rng_seed=42,
        fourier_harmonics=2,
    ),
    "m2_fourier_b": ExperimentConfig(
        preset_id="m2_fourier_b",
        preset_name="M2-B: Fourier N=4 (Penuh)",
        description="Ubah 1 parameter: jumlah harmonik Fourier = 4 (menangkap seluruh energi perisai).",
        rng_seed=42,
        fourier_harmonics=4,
    ),
    "m3_eps_a": ExperimentConfig(
        preset_id="m3_eps_a",
        preset_name="M3-A: Toleransi eps=0.01",
        description="Ubah 1 parameter: toleransi konvergensi epsilon = 0.01 (acuan).",
        rng_seed=42,
        epsilon=0.01,
    ),
    "m3_eps_b": ExperimentConfig(
        preset_id="m3_eps_b",
        preset_name="M3-B: Toleransi Ketat eps=0.0005",
        description="Ubah 1 parameter: epsilon = 0.0005 (butuh iterasi ekstra; Newton jauh unggul).",
        rng_seed=42,
        epsilon=0.0005,
    ),
    "m5_part_a": ExperimentConfig(
        preset_id="m5_part_a",
        preset_name="M5-A: Partisi n=2 (Kasar)",
        description="Ubah 1 parameter: partisi integrasi awal n = 2 (galat pemotongan lebih besar).",
        rng_seed=42,
        initial_partition_n=2,
    ),
    "m5_part_b": ExperimentConfig(
        preset_id="m5_part_b",
        preset_name="M5-B: Partisi n=8 (Presisi)",
        description="Ubah 1 parameter: partisi integrasi awal n = 8 (Block akurat & stabil).",
        rng_seed=42,
        initial_partition_n=8,
    ),
    "m6_deriv_a": ExperimentConfig(
        preset_id="m6_deriv_a",
        preset_name="M6-A: Turunan h=0.2",
        description="Ubah 1 parameter: langkah beda hingga h = 0.2 (galat kecil).",
        rng_seed=42,
        derivative_h=0.2,
    ),
    "m6_deriv_b": ExperimentConfig(
        preset_id="m6_deriv_b",
        preset_name="M6-B: Turunan h=0.8",
        description="Ubah 1 parameter: langkah beda hingga h = 0.8 (galat Beda Maju/Mundur melonjak).",
        rng_seed=42,
        derivative_h=0.8,
    ),
    "m7_ode_a": ExperimentConfig(
        preset_id="m7_ode_a",
        preset_name="M7-A: Euler h=0.25 (Stabil)",
        description="Ubah 1 parameter: langkah PDB Euler h = 0.25 (galat lokal terkendali).",
        rng_seed=42,
        ode_euler_h=0.25,
    ),
    "m7_ode_b": ExperimentConfig(
        preset_id="m7_ode_b",
        preset_name="M7-B: Euler h=0.75 (Kasar)",
        description="Ubah 1 parameter: langkah PDB Euler h = 0.75 (memicu galat lokal tinggi & Round-off).",
        rng_seed=42,
        ode_euler_h=0.75,
    ),
    "m10_opt_a": ExperimentConfig(
        preset_id="m10_opt_a",
        preset_name="M10-A: Alpha=0.08, T=12",
        description="Ubah 1 parameter: alpha kecil stabil (0.08) & temperatur SA tinggi (T=12).",
        rng_seed=42,
        initial_alpha=0.08,
        sa_temperature=12.0,
    ),
    "m10_opt_b": ExperimentConfig(
        preset_id="m10_opt_b",
        preset_name="M10-B: Alpha=0.45 (Overshoot)",
        description="Ubah 1 parameter: alpha besar (0.45) untuk mengamati overshoot/divergensi GD.",
        rng_seed=42,
        initial_alpha=0.45,
        sa_temperature=12.0,
    ),
}


def get_experiment_preset(preset_id: str) -> ExperimentConfig:
    """Mengambil salinan konfigurasi preset berdasarkan ID."""
    if preset_id not in EXPERIMENT_PRESETS:
        raise KeyError(f"Preset percobaan '{preset_id}' tidak ditemukan.")
    return EXPERIMENT_PRESETS[preset_id].clone()


def apply_config_to_combat(config: ExperimentConfig, state: CombatState) -> None:
    """Menerapkan parameter ExperimentConfig ke CombatState dan seluruh kartu di dek/tangan."""
    state.epsilon = max(1e-6, min(1.0, float(config.epsilon)))
    state.enemy.epsilon = state.epsilon
    state.partition_n = max(1, min(16, int(config.initial_partition_n)))
    state.taylor_anchor = float(config.taylor_anchor)
    state.learning_rate = max(0.005, min(2.0, float(config.initial_alpha)))
    state.temperature = max(0.5, min(50.0, float(config.sa_temperature)))

    all_cards = [*state.draw_pile, *state.hand, *state.discard_pile, *state.exhaust_pile]
    for card in all_cards:
        if card.method_key == "fourier_decompose":
            card.params["num_harmonics"] = max(1, min(8, int(config.fourier_harmonics)))
        elif card.method_key in ("forward_diff", "backward_diff", "central_diff"):
            card.params["h"] = max(0.01, min(2.0, float(config.derivative_h)))
        elif card.method_key == "euler_ode":
            card.params["h"] = max(0.05, min(1.5, float(config.ode_euler_h)))
        elif card.method_key == "rk4_ode":
            card.params["h"] = max(0.05, min(1.5, float(config.ode_rk4_h)))
