"""Model data inti (dataclass & enum) untuk Slay the Error: Numerical Descent.

Seluruh definisi di sini murni Python tanpa import Pygame agar dapat dipakai
bersama oleh modul numerik, pengelola pertarungan, dan antarmuka pengguna.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable

from config import (
    DEFAULT_EPSILON,
    DEFAULT_LEARNING_RATE,
    DEFAULT_SA_TEMPERATURE,
    MAX_FLOPS_PER_TURN,
    MAX_PLAYER_STABILITY,
)


class CardType(str, Enum):
    """Kategori kartu dalam dek pertarungan."""

    ATTACK = "Attack"
    SKILL = "Skill"
    MODIFIER = "Modifier"
    STATUS = "Status"


class NumericalModule(str, Enum):
    """Pemetaan modul Komputasi Numerik untuk kartu dan log akademik."""

    MOD2_TAYLOR_FOURIER = "Modul 2: Deret Taylor & Fourier"
    MOD3_NONLINEAR = "Modul 3: Persamaan Non-Linier"
    MOD5_INTEGRATION = "Modul 5: Integrasi Numerik"
    MOD6_DERIVATIVE = "Modul 6: Turunan Numerik"
    MOD7_ODE = "Modul 7: Persamaan Diferensial Biasa"
    MOD10_OPTIMIZATION = "Modul 10: Optimasi"
    STATUS_PENALTY = "Penalti Galat Numerik"


class EnemyType(str, Enum):
    """Jenis sistem matematika yang direpresentasikan oleh musuh."""

    ROOT_FINDING = "Root Finding"
    WAVE_SHIELD = "Wave Shield"
    ODE_GROWTH = "ODE Growth"
    OPTIMIZATION_BOSS = "Optimization Boss"


@dataclass
class NumericalResult:
    """Hasil terstruktur dari setiap eksekusi fungsi solver numerik."""

    next_x: float
    current_error: float
    is_divergent: bool
    steps_log: list[str] = field(default_factory=list)
    visual_points: list[tuple[float, float]] = field(default_factory=list)

    method_name: str = ""
    formula_display: str = ""
    computed_value: float = 0.0
    block_area: float = 0.0
    gradient: float | None = None
    is_converged: bool = False
    stability_penalty: int = 0
    status_cards_to_add: list[str] = field(default_factory=list)
    guard_triggered: bool = False
    guard_reason: str = ""
    visual_geometry: dict[str, Any] = field(default_factory=dict)
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class Card:
    """Representasi satu kartu komputasi numerik di dalam dek pemain."""

    card_id: str
    name: str
    card_type: CardType
    module: NumericalModule
    flops_cost: int
    description: str
    method_key: str
    params: dict[str, Any] = field(default_factory=dict)
    exhaust: bool = False
    unplayable: bool = False


@dataclass
class Enemy:
    """Representasi musuh berupa fungsi matematika f(x) atau sistem PDB."""

    enemy_id: str
    name: str
    description: str
    enemy_type: EnemyType
    func: Callable[[float], float]
    derivative_func: Callable[[float], float] | None = None
    ode_func: Callable[[float, float], float] | None = None
    formula_str: str = ""
    target_x: float = 0.0
    target_value: float = 0.0
    epsilon: float = DEFAULT_EPSILON
    x_domain: tuple[float, float] = (-5.0, 5.0)
    y_domain: tuple[float, float] = (-10.0, 10.0)
    initial_x: float = 2.0
    initial_bracket: tuple[float, float] | None = None
    initial_t: float = 0.0
    initial_y: float = 1.0
    shield_wave_harmonics: list[dict[str, float]] = field(default_factory=list)
    shield_strength: float = 0.0
    local_minima: list[tuple[float, float]] = field(default_factory=list)
    global_minimum: tuple[float, float] | None = None
    attack_interval: tuple[float, float] = (0.0, 2.0)
    attack_intents: list[dict[str, Any]] = field(default_factory=list)
    is_boss: bool = False


@dataclass
class CombatState:
    """Keadaan lengkap pertarungan antara pemain dan sistem fungsi musuh."""

    enemy: Enemy
    player_stability: int = MAX_PLAYER_STABILITY
    max_stability: int = MAX_PLAYER_STABILITY
    flops: int = MAX_FLOPS_PER_TURN
    max_flops: int = MAX_FLOPS_PER_TURN
    block: float = 0.0
    turn_number: int = 1
    iteration_count: int = 0

    current_x: float = 0.0
    current_error: float = float("inf")
    epsilon: float = DEFAULT_EPSILON
    bracket_a: float | None = None
    bracket_b: float | None = None
    taylor_order: int = 1
    taylor_anchor: float = 0.0
    active_shield: float = 0.0
    ode_t: float = 0.0
    ode_y: float = 0.0
    learning_rate: float = DEFAULT_LEARNING_RATE
    temperature: float = DEFAULT_SA_TEMPERATURE
    partition_n: int = 4
    next_attack_multiplier: float = 1.0
    peeked_intent: str | None = None
    peeked_draw_card: Card | None = None

    draw_pile: list[Card] = field(default_factory=list)
    hand: list[Card] = field(default_factory=list)
    discard_pile: list[Card] = field(default_factory=list)
    exhaust_pile: list[Card] = field(default_factory=list)

    last_result: NumericalResult | None = None
    history_results: list[NumericalResult] = field(default_factory=list)
    academic_log: list[str] = field(default_factory=list)
    x_history: list[float] = field(default_factory=list)
    current_intent: dict[str, Any] = field(default_factory=dict)
    is_victory: bool = False
    is_defeat: bool = False

    def check_convergence(self, error: float | None = None) -> bool:
        """Memeriksa konvergensi secara ketat: error harus finite dan < epsilon."""
        err = self.current_error if error is None else error
        return math.isfinite(err) and err < self.epsilon

    def apply_stability_damage(self, amount: int) -> int:
        """Mengurangi Stability pemain secara aman dan mengembalikan damage aktual."""
        if amount <= 0 or self.player_stability <= 0:
            return 0
        previous = self.player_stability
        self.player_stability = max(0, min(self.max_stability, previous - amount))
        if self.player_stability <= 0:
            self.is_defeat = True
        return previous - self.player_stability

    def reset_turn_modifiers(self) -> None:
        """Mereset FLOPS, modifier kombo, dan Block pada awal giliran pemain."""
        self.flops = self.max_flops
        self.taylor_order = 1
        self.next_attack_multiplier = 1.0
        self.block = 0.0

    @classmethod
    def from_enemy(
        cls,
        enemy: Enemy,
        deck: list[Card] | None = None,
    ) -> CombatState:
        """Membuat CombatState awal dari objek Enemy dengan evaluasi galat yang aman."""
        bracket_a: float | None = None
        bracket_b: float | None = None
        if enemy.initial_bracket is not None:
            bracket_a, bracket_b = enemy.initial_bracket

        initial_error = float("inf")
        try:
            if enemy.enemy_type == EnemyType.ODE_GROWTH:
                candidate_err = abs(enemy.initial_y - enemy.target_value)
            elif (
                enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS
                and enemy.global_minimum is not None
            ):
                fx = enemy.func(enemy.initial_x)
                candidate_err = abs(fx - enemy.global_minimum[1])
            else:
                fx = enemy.func(enemy.initial_x)
                candidate_err = abs(fx - enemy.target_value)

            if math.isfinite(candidate_err):
                initial_error = float(candidate_err)
        except (ZeroDivisionError, OverflowError, ValueError, TypeError):
            initial_error = float("inf")

        return cls(
            enemy=enemy,
            current_x=enemy.initial_x,
            current_error=initial_error,
            epsilon=enemy.epsilon,
            bracket_a=bracket_a,
            bracket_b=bracket_b,
            active_shield=enemy.shield_strength,
            ode_t=enemy.initial_t,
            ode_y=enemy.initial_y,
            draw_pile=list(deck) if deck is not None else [],
            x_history=[enemy.initial_x],
        )
