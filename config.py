"""Konfigurasi global dan konstanta untuk Slay the Error: Numerical Descent.

File ini murni Python tanpa import Pygame agar dapat digunakan bersama oleh
lapisan mesin numerik, sistem pertarungan, dan antarmuka pengguna.
"""

from __future__ import annotations

# --- Pengaturan Jendela & Loop Utama ---
WINDOW_TITLE: str = "Slay the Error: Numerical Descent"
SCREEN_WIDTH: int = 1600
SCREEN_HEIGHT: int = 920
FPS: int = 60

# --- Palet Tema: Dark Sci-Fi / Arcane Blueprint ---
BG_DEEP: tuple[int, int, int] = (10, 14, 26)
BG_PANEL: tuple[int, int, int] = (17, 24, 42)
BG_CARD: tuple[int, int, int] = (23, 33, 58)
BG_CARD_HOVER: tuple[int, int, int] = (34, 49, 84)

GRID_MINOR: tuple[int, int, int] = (24, 35, 60)
GRID_MAJOR: tuple[int, int, int] = (38, 56, 92)
AXIS_COLOR: tuple[int, int, int] = (130, 166, 216)

CYAN_GLOW: tuple[int, int, int] = (0, 229, 255)
GOLD_ARCANE: tuple[int, int, int] = (255, 204, 77)
EMERALD_CONVERGE: tuple[int, int, int] = (46, 230, 168)
CRIMSON_DIVERGE: tuple[int, int, int] = (255, 77, 109)
VIOLET_METHOD: tuple[int, int, int] = (176, 122, 255)
AMBER_WARN: tuple[int, int, int] = (255, 166, 43)

TEXT_PRIMARY: tuple[int, int, int] = (244, 248, 255)
TEXT_SECONDARY: tuple[int, int, int] = (200, 216, 238)
TEXT_MUTED: tuple[int, int, int] = (156, 178, 208)

BORDER_DEFAULT: tuple[int, int, int] = (52, 76, 118)
BORDER_ACTIVE: tuple[int, int, int] = (0, 229, 255)

COLORS: dict[str, tuple[int, int, int]] = {
    "BG_DEEP": BG_DEEP,
    "BG_PANEL": BG_PANEL,
    "BG_CARD": BG_CARD,
    "BG_CARD_HOVER": BG_CARD_HOVER,
    "GRID_MINOR": GRID_MINOR,
    "GRID_MAJOR": GRID_MAJOR,
    "AXIS_COLOR": AXIS_COLOR,
    "CYAN_GLOW": CYAN_GLOW,
    "GOLD_ARCANE": GOLD_ARCANE,
    "EMERALD_CONVERGE": EMERALD_CONVERGE,
    "CRIMSON_DIVERGE": CRIMSON_DIVERGE,
    "VIOLET_METHOD": VIOLET_METHOD,
    "AMBER_WARN": AMBER_WARN,
    "TEXT_PRIMARY": TEXT_PRIMARY,
    "TEXT_SECONDARY": TEXT_SECONDARY,
    "TEXT_MUTED": TEXT_MUTED,
    "BORDER_DEFAULT": BORDER_DEFAULT,
    "BORDER_ACTIVE": BORDER_ACTIVE,
}

# --- Tipografi ---
FONT_MONO: str = "consolas"
FONT_SANS: str = "segoeui"
FONT_SIZE_TITLE: int = 34
FONT_SIZE_HEADING: int = 24
FONT_SIZE_BODY: int = 18
FONT_SIZE_SMALL: int = 16
FONT_SIZE_TINY: int = 14

FONT_SIZES: dict[str, int] = {
    "TITLE": FONT_SIZE_TITLE,
    "HEADING": FONT_SIZE_HEADING,
    "BODY": FONT_SIZE_BODY,
    "SMALL": FONT_SIZE_SMALL,
    "TINY": FONT_SIZE_TINY,
}

# --- Konstanta Pertarungan Inti ---
MAX_PLAYER_STABILITY: int = 80
MAX_FLOPS_PER_TURN: int = 3
DEFAULT_EPSILON: float = 0.01
INITIAL_HAND_SIZE: int = 5

DIVERGENCE_STABILITY_DAMAGE: int = 12
DIVISION_BY_ZERO_DAMAGE: int = 15
SA_ACCEPT_MINOR_DAMAGE: int = 4

# --- Konstanta Guard Numerik & Keamanan Rendering ---
NEWTON_DERIVATIVE_MIN: float = 0.05
DEFAULT_FINITE_DIFF_H: float = 0.1
INTERNAL_DERIVATIVE_H: float = 1e-5
DEFAULT_ODE_STEP_H: float = 0.2
DEFAULT_LEARNING_RATE: float = 0.1
DEFAULT_SA_TEMPERATURE: float = 10.0
DEFAULT_SA_COOLING_RATE: float = 0.85

MAX_SAFE_FLOAT: float = 1e6
PIXEL_CLAMP_MIN: int = -4000
PIXEL_CLAMP_MAX: int = 4000

# --- Efek Visual Kilatan Damage & Getar Grafik ---
DAMAGE_FLASH_COLOR: tuple[int, int, int] = (235, 35, 60)
DAMAGE_FLASH_DURATION: float = 0.45
DAMAGE_FLASH_MAX_ALPHA: int = 125
DAMAGE_FLASH_BORDER_ALPHA: int = 200
GRAPH_SHAKE_DURATION: float = 0.28
GRAPH_SHAKE_MAX_OFFSET: int = 10
