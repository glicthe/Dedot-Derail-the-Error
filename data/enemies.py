"""Katalog musuh kampanye bertahap dan Boss Optimasi (murni Python, tanpa Pygame).

Berisi 4 musuh reguler yang menyoroti Modul 2, 3, 5, 6, dan 7 serta 1 Boss
Optimasi (Modul 10) dengan lanskap multi-lembah (Local & Global Minimum).
"""

from __future__ import annotations

import math
from typing import Callable

from config import DEFAULT_EPSILON
from engine.combat.models import Enemy, EnemyType


def _build_quad_sentinel() -> Enemy:
    """Tahap 1: Pengenalan pencarian akar tertutup & terbuka (Modul 3)."""
    return Enemy(
        enemy_id="quad_sentinel",
        name="Choo-Choo Grim · Kereta Kayu",
        description=(
            "Mainan kereta kayu bermuka ganas di Padang Rumput Zamrud dengan fungsi parabola "
            "f(x) = x^2 - 3 (akar sqrt(3)). Ideal membandingkan Bisection [1, 3] vs Newton-Raphson."
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x * x - 3.0,
        derivative_func=lambda x: 2.0 * x,
        formula_str="f(x) = x^2 - 3",
        target_x=math.sqrt(3.0),
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-1.5, 3.6),
        y_domain=(-4.0, 10.0),
        initial_x=3.0,
        initial_bracket=(1.0, 3.0),
        attack_interval=(1.5, 3.3),
        attack_intents=[
            {"name": "Tubrukan Lokomotif Kayu", "interval": (1.5, 3.3), "scale": 1.0},
            {"name": "Semburan Uap Parabola", "interval": (1.8, 3.4), "scale": 0.95},
        ],
    )


def _build_cubic_anomaly() -> Enemy:
    """Tahap 2: Polinomial kubik klasik untuk kombo Taylor, Turunan, & Non-Linier."""
    return Enemy(
        enemy_id="cubic_anomaly",
        name="Aero-Lipat IX · Pesawat Kertas",
        description=(
            "Pesawat kertas origami di Bukit Kincir Zaitun dengan kurva f(x) = x^3 - 2x - 5. "
            "Memiliki gradien tukikan curam & titik stasioner di x = +/-0.816 (awas divergensi Newton!)."
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x**3 - 2.0 * x - 5.0,
        derivative_func=lambda x: 3.0 * x * x - 2.0,
        formula_str="f(x) = x^3 - 2x - 5",
        target_x=2.0945514815,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-1.5, 3.6),
        y_domain=(-8.0, 18.0),
        initial_x=3.0,
        initial_bracket=(1.0, 3.0),
        attack_interval=(0.0, 2.0),
        attack_intents=[
            {"name": "Tukikan Lipatan Kubik", "interval": (0.0, 2.0), "scale": 1.0},
            {"name": "Pusaran Angin Kertas", "interval": (0.5, 2.5), "scale": 1.0},
        ],
    )


def _build_harmonic_resonator() -> Enemy:
    """Tahap 3: Musuh berperisai gelombang periodik (Modul 2: Fourier & Taylor)."""
    return Enemy(
        enemy_id="harmonic_resonator",
        name="Kunci-Bot 99 · Robot Putar",
        description=(
            "Robot kaleng berkunci putar pegas di Sabana Jam Matahari yang dilindungi Perisai Gelombang 3 frekuensi. "
            "Gunakan Dekomposisi Fourier untuk memecah perisainya sebelum menyerang!"
        ),
        enemy_type=EnemyType.WAVE_SHIELD,
        func=lambda x: 2.5 * math.cos(x) + 1.8 * math.sin(2.0 * x) + 1.2 * math.cos(3.0 * x),
        derivative_func=lambda x: (
            -2.5 * math.sin(x) + 3.6 * math.cos(2.0 * x) - 3.6 * math.sin(3.0 * x)
        ),
        formula_str="f(x) = 2.5cos(x) + 1.8sin(2x) + 1.2cos(3x)",
        target_x=0.0,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(0.0, 2.0 * math.pi),
        y_domain=(-6.0, 6.0),
        initial_x=0.6,
        shield_wave_harmonics=[
            {"k": 1.0, "a_k": 2.5, "b_k": 0.0},
            {"k": 2.0, "a_k": 0.0, "b_k": 1.8},
            {"k": 3.0, "a_k": 1.2, "b_k": 0.0},
        ],
        shield_strength=80.0,
        attack_interval=(0.0, 3.5),
        attack_intents=[
            {"name": "Putaran Pegas Harmonik", "interval": (0.0, 3.5), "scale": 1.0},
            {"name": "Jepitan Gir Periodik", "interval": (1.0, 4.5), "scale": 1.05},
        ],
    )


def _build_ode_swarm() -> Enemy:
    """Tahap 4: Sistem Persamaan Diferensial Biasa (Modul 7: Euler vs RK4)."""
    return Enemy(
        enemy_id="ode_swarm",
        name="Matryoshka Trio · Koloni PDB",
        description=(
            "Boneka susun kayu di Lembah Hutan Maple dengan dinamika dy/dt = -1.5y dari y(0) = 6.0. "
            "Bandingkan langkah kasar Euler dengan presisi tinggi RK4 (k1..k4) untuk meredam koloninya."
        ),
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: 6.0 * math.exp(-1.5 * t),
        derivative_func=lambda t: -9.0 * math.exp(-1.5 * t),
        ode_func=lambda t, y: -1.5 * y,
        formula_str="dy/dt = -1.5y, y(0) = 6.0",
        target_x=4.3,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(0.0, 4.6),
        y_domain=(-0.5, 6.8),
        initial_t=0.0,
        initial_y=6.0,
        attack_interval=(0.0, 3.5),
        attack_intents=[
            {"name": "Lompatan Boneka Susun", "interval": (0.0, 3.5), "scale": 2.2},
            {"name": "Serbuan Matryoshka", "interval": (0.0, 2.5), "scale": 2.4},
        ],
    )


def _build_optimization_boss() -> Enemy:
    """Tahap 5 (BOSS): Lanskap multi-lembah dengan jebakan Local Minimum (Modul 10)."""
    local_min = (1.95472418, 0.69216849)
    global_min = (-2.04239263, -0.70749570)
    return Enemy(
        enemy_id="optimization_boss",
        name="BOSS: Konduktor Astro-Pom",
        description=(
            "Mechatron Konduktor Proyektor Rasi Bintang di Puncak Kristal Ametis dengan lanskap "
            "f(x) = 0.25(x^2 - 4)^2 + 0.35x. Gradient Descent dari kanan terjebak di Min Lokal — pakai Simulated Annealing!"
        ),
        enemy_type=EnemyType.OPTIMIZATION_BOSS,
        func=lambda x: 0.25 * ((x * x - 4.0) ** 2) + 0.35 * x,
        derivative_func=lambda x: x * (x * x - 4.0) + 0.35,
        formula_str="f(x) = 0.25(x^2 - 4)^2 + 0.35x",
        target_x=global_min[0],
        target_value=global_min[1],
        epsilon=DEFAULT_EPSILON,
        x_domain=(-3.2, 3.2),
        y_domain=(-2.0, 8.5),
        initial_x=2.55,
        local_minima=[local_min],
        global_minimum=global_min,
        attack_interval=(-2.5, 2.5),
        attack_intents=[
            {"name": "Proyeksi Rasi Gradien", "interval": (-2.5, 2.5), "scale": 1.0},
            {"name": "Peluit Bintang Kembar", "interval": (-2.8, 2.2), "scale": 1.1},
            {"name": "Badai Konstelasi Kosmik", "interval": (-2.2, 2.8), "scale": 1.15},
        ],
        is_boss=True,
    )


def _build_exp_root() -> Enemy:
    """Tahap 1 Cabang B: Persamaan transenden eksponensial f(x) = e^(0.5x) - 3."""
    return Enemy(
        enemy_id="exp_root",
        name="Kapten Nutcracker · Ksatria Kayu",
        description=(
            "Tentara kayu Nutcracker di Kebun Semanggi dengan persamaan f(x) = e^(0.5x) - 3 "
            "yang tumbuh tajam di sisi kanan. Cocok ditaklukkan dengan Bisection [0, 3] atau Newton-Raphson."
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: math.exp(0.5 * x) - 3.0,
        derivative_func=lambda x: 0.5 * math.exp(0.5 * x),
        formula_str="f(x) = e^(0.5x) - 3",
        target_x=2.0 * math.log(3.0),
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-1.0, 4.0),
        y_domain=(-3.0, 6.0),
        initial_x=0.5,
        initial_bracket=(0.0, 3.0),
        attack_interval=(0.0, 3.2),
        attack_intents=[
            {"name": "Gigitan Rahang Kenari", "interval": (0.0, 3.2), "scale": 1.0},
            {"name": "Derap Baris Eksponensial", "interval": (0.5, 3.5), "scale": 0.95},
        ],
    )


def _build_trig_root() -> Enemy:
    """Tahap 2 Cabang C: Fungsi campuran trigonometri-linier sin(x) + 0.5x - 1.2."""
    return Enemy(
        enemy_id="trig_root",
        name="Kaktus Boogie · Gurun Sinus",
        description=(
            "Kaktus goyang-goyang di Gurun Ngarai Merah dengan persamaan f(x) = sin(x) + 0.5x - 1.2. "
            "Manfaatkan Deret Taylor atau Bisection untuk menghentikan goyangan akarnya."
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: math.sin(x) + 0.5 * x - 1.2,
        derivative_func=lambda x: math.cos(x) + 0.5,
        formula_str="f(x) = sin(x) + 0.5x - 1.2",
        target_x=0.87058628,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-1.0, 3.5),
        y_domain=(-2.5, 3.0),
        initial_x=1.9,
        initial_bracket=(0.0, 2.0),
        attack_interval=(0.0, 3.5),
        attack_intents=[
            {"name": "Goyangan Duri Sinus", "interval": (0.0, 3.5), "scale": 1.2},
            {"name": "Lambaian Pot Terakota", "interval": (0.5, 3.2), "scale": 1.15},
        ],
    )


def _build_elite_fourier() -> Enemy:
    """Tahap 3 ELITE: Perisai spektrum 4 harmonik berenergi tinggi."""
    return Enemy(
        enemy_id="elite_fourier",
        name="ELITE: Frosty Globe · Bola Salju",
        description=(
            "Snow Globe berisi Manusia Salju di Pegunungan Salju Alpin berperisai 100 dengan 4 harmonik! "
            "Pecahkan kubah badainya dengan Dekomposisi Fourier lalu habisi dengan Deret Taylor."
        ),
        enemy_type=EnemyType.WAVE_SHIELD,
        func=lambda x: (
            3.0 * math.cos(x)
            + 2.0 * math.sin(2.0 * x)
            + 1.5 * math.cos(3.0 * x)
            + 0.8 * math.sin(4.0 * x)
        ),
        derivative_func=lambda x: (
            -3.0 * math.sin(x)
            + 4.0 * math.cos(2.0 * x)
            - 4.5 * math.sin(3.0 * x)
            + 3.2 * math.cos(4.0 * x)
        ),
        formula_str="f(x) = 3cos(x) + 2sin(2x) + 1.5cos(3x) + 0.8sin(4x)",
        target_x=0.0,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(0.0, 2.0 * math.pi),
        y_domain=(-7.0, 7.0),
        initial_x=0.8,
        shield_wave_harmonics=[
            {"k": 1.0, "a_k": 3.0, "b_k": 0.0},
            {"k": 2.0, "a_k": 0.0, "b_k": 2.0},
            {"k": 3.0, "a_k": 1.5, "b_k": 0.0},
            {"k": 4.0, "a_k": 0.0, "b_k": 0.8},
        ],
        shield_strength=100.0,
        attack_interval=(0.0, 3.5),
        attack_intents=[
            {"name": "Guncangan Badai Salju", "interval": (0.0, 3.5), "scale": 1.15},
            {"name": "Pusaran Kristal 4H", "interval": (1.0, 4.5), "scale": 1.2},
        ],
    )


def _build_quartic_root() -> Enemy:
    """Tahap 3 Cabang C: Polinomial derajat-4 dengan beberapa akar dan lembah."""
    return Enemy(
        enemy_id="quartic_root",
        name="Tangram Morf · Puzzle Hidup",
        description=(
            "Puzzle 7 keping Tangram yang terus berubah bentuk di Tebing Amber (f(x) = x^4 - 5x^2 + 3). "
            "Jaga bracket [1.8, 2.5] atau gunakan Beda Terpusat + Newton-Raphson."
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: (x**4) - 5.0 * (x * x) + 3.0,
        derivative_func=lambda x: 4.0 * (x**3) - 10.0 * x,
        formula_str="f(x) = x^4 - 5x^2 + 3",
        target_x=2.07431329,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-2.6, 2.8),
        y_domain=(-4.0, 12.0),
        initial_x=2.45,
        initial_bracket=(1.8, 2.5),
        attack_interval=(0.0, 2.2),
        attack_intents=[
            {"name": "Transformasi 7 Keping", "interval": (0.0, 2.2), "scale": 1.2},
            {"name": "Sabetan Geometri Orde-4", "interval": (0.5, 2.5), "scale": 1.1},
        ],
    )


def _build_elite_ode() -> Enemy:
    """Tahap 4 ELITE: Sistem PDB awal lebih besar untuk menguji kestabilan RK4."""
    return Enemy(
        enemy_id="elite_ode",
        name="ELITE: Kapal Otok-Otok · Laguna",
        description=(
            "Perahu kaleng etek-etek bertenaga lilin di Teluk Laguna Koral dengan dy/dt = -1.4y, y(0) = 7.5. "
            "Euler menyisakan galat akumulatif tinggi — utamakan Runge-Kutta RK4!"
        ),
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: 7.5 * math.exp(-1.4 * t),
        derivative_func=lambda t: -10.5 * math.exp(-1.4 * t),
        ode_func=lambda t, y: -1.4 * y,
        formula_str="dy/dt = -1.4y, y(0) = 7.5",
        target_x=4.8,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(0.0, 5.2),
        y_domain=(-0.5, 8.2),
        initial_t=0.0,
        initial_y=7.5,
        attack_interval=(0.0, 3.8),
        attack_intents=[
            {"name": "Semburan Etek-Etek", "interval": (0.0, 3.8), "scale": 2.3},
            {"name": "Ombak Uap Diferensial", "interval": (0.0, 3.0), "scale": 2.5},
        ],
    )


def _build_elite_cubic_steep() -> Enemy:
    """Tahap 4 ELITE: Kubik dengan titik stasioner berisiko divergensi."""
    return Enemy(
        enemy_id="elite_cubic_steep",
        name="ELITE: Kotak Melodi · Balerina",
        description=(
            "Kotak musik cermin putar di Teras Lavender Senja dengan f(x) = 0.5x^3 - 3x + 1 "
            "dan titik datar berbahaya di x = +/-1.414. Waspadai divergensi Newton dan jaga Block Integrasi!"
        ),
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: 0.5 * (x**3) - 3.0 * x + 1.0,
        derivative_func=lambda x: 1.5 * (x * x) - 3.0,
        formula_str="f(x) = 0.5x^3 - 3x + 1",
        target_x=2.26180225,
        target_value=0.0,
        epsilon=DEFAULT_EPSILON,
        x_domain=(-3.0, 3.2),
        y_domain=(-4.0, 8.0),
        initial_x=2.75,
        initial_bracket=(1.8, 2.8),
        attack_interval=(0.0, 2.6),
        attack_intents=[
            {"name": "Putaran Balerina Cermin", "interval": (0.0, 2.6), "scale": 1.35},
            {"name": "Dentingan Gradien Senja", "interval": (0.5, 2.8), "scale": 1.25},
        ],
    )


_CORE_CAMPAIGN_IDS: tuple[str, ...] = (
    "quad_sentinel",
    "cubic_anomaly",
    "harmonic_resonator",
    "ode_swarm",
    "optimization_boss",
)

ENEMY_BUILDERS: dict[str, Callable[[], Enemy]] = {
    "quad_sentinel": _build_quad_sentinel,
    "exp_root": _build_exp_root,
    "cubic_anomaly": _build_cubic_anomaly,
    "harmonic_resonator": _build_harmonic_resonator,
    "trig_root": _build_trig_root,
    "elite_fourier": _build_elite_fourier,
    "ode_swarm": _build_ode_swarm,
    "quartic_root": _build_quartic_root,
    "elite_ode": _build_elite_ode,
    "elite_cubic_steep": _build_elite_cubic_steep,
    "optimization_boss": _build_optimization_boss,
}


def build_campaign_enemies() -> list[Enemy]:
    """Membangun 5 musuh kampanye inti (4 reguler + 1 Boss Optimasi)."""
    return [ENEMY_BUILDERS[eid]() for eid in _CORE_CAMPAIGN_IDS]


def get_enemy_by_id(enemy_id: str) -> Enemy:
    """Mengambil instans Enemy baru berdasarkan ID musuh."""
    if enemy_id not in ENEMY_BUILDERS:
        raise KeyError(f"Musuh dengan ID '{enemy_id}' tidak ditemukan di ENEMY_BUILDERS.")
    return ENEMY_BUILDERS[enemy_id]()
