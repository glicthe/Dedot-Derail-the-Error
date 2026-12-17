"""Pengujian arsitektur murni-engine dan dataclass inti pada models.py."""

from __future__ import annotations

import ast
import math
from pathlib import Path

from config import DEFAULT_EPSILON, MAX_FLOPS_PER_TURN, MAX_PLAYER_STABILITY
from engine.combat.models import (
    Card,
    CardType,
    CombatState,
    Enemy,
    EnemyType,
    NumericalModule,
    NumericalResult,
)

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def _extract_imported_modules(file_path: Path) -> set[str]:
    """Mengambil semua nama modul top-level yang di-import dalam sebuah file Python."""
    tree = ast.parse(file_path.read_text(encoding="utf-8"), filename=str(file_path))
    imported: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imported.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported.add(node.module.split(".")[0])
    return imported


def test_zero_pygame_imports_in_pure_modules() -> None:
    """Memastikan tidak ada import pygame pada config.py, models.py, dan engine/numerical/."""
    files_to_check = [
        PROJECT_ROOT / "config.py",
        PROJECT_ROOT / "engine" / "combat" / "models.py",
        *sorted((PROJECT_ROOT / "engine" / "numerical").glob("*.py")),
    ]
    assert len(files_to_check) >= 8
    for py_file in files_to_check:
        imports = _extract_imported_modules(py_file)
        assert "pygame" not in imports, f"Terdeteksi import pygame terlarang di {py_file}"


def test_combat_state_defaults_and_convergence() -> None:
    """Memvalidasi nilai default CombatState dan aturan ketat check_convergence."""
    enemy = Enemy(
        enemy_id="test_quad",
        name="Kuadratik Penguji",
        description="f(x) = x^2 - 4",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x * x - 4.0,
        initial_x=3.0,
        initial_bracket=(1.0, 3.0),
    )
    state = CombatState.from_enemy(enemy)

    assert state.max_stability == MAX_PLAYER_STABILITY == 80
    assert state.player_stability == 80
    assert state.max_flops == MAX_FLOPS_PER_TURN == 3
    assert state.flops == 3
    assert state.epsilon == DEFAULT_EPSILON == 0.01
    assert state.current_x == 3.0
    assert state.current_error == 5.0
    assert state.bracket_a == 1.0
    assert state.bracket_b == 3.0

    assert state.check_convergence(0.0099) is True
    assert state.check_convergence(0.01) is False
    assert state.check_convergence(float("nan")) is False
    assert state.check_convergence(float("inf")) is False


def test_stability_damage_and_turn_reset() -> None:
    """Memvalidasi pengurangan Stability, flag kekalahan, dan reset awal giliran."""
    enemy = Enemy(
        enemy_id="test_ode",
        name="Sistem PDB",
        description="dy/dt = -y",
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: t,
        ode_func=lambda t, y: -y,
        enemy_type_unused=None,  # type: ignore[call-arg]
    ) if False else Enemy(
        enemy_id="test_ode",
        name="Sistem PDB",
        description="dy/dt = -y",
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: t,
        ode_func=lambda t, y: -y,
        initial_t=0.0,
        initial_y=4.0,
        target_value=0.0,
    )
    state = CombatState.from_enemy(enemy)
    assert state.current_error == 4.0

    lost = state.apply_stability_damage(15)
    assert lost == 15
    assert state.player_stability == 65
    assert state.is_defeat is False

    assert state.apply_stability_damage(-5) == 0
    assert state.player_stability == 65

    state.flops = 0
    state.taylor_order = 4
    state.next_attack_multiplier = 2.0
    state.block = 10.0
    state.reset_turn_modifiers()
    assert state.flops == 3
    assert state.taylor_order == 1
    assert state.next_attack_multiplier == 1.0
    assert state.block == 0.0

    final_lost = state.apply_stability_damage(200)
    assert final_lost == 65
    assert state.player_stability == 0
    assert state.is_defeat is True


def test_from_enemy_handles_singular_initial_x_and_card_model() -> None:
    """Memastikan CombatState.from_enemy aman terhadap pembagian nol awal."""
    singular_enemy = Enemy(
        enemy_id="singular",
        name="Singularitas",
        description="f(x) = 1 / x",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: 1.0 / x,
        initial_x=0.0,
    )
    state = CombatState.from_enemy(singular_enemy)
    assert math.isinf(state.current_error)

    card = Card(
        card_id="bisection_1",
        name="Bisection",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD3_NONLINEAR,
        flops_cost=1,
        description="Membagi interval [a, b].",
        method_key="bisection",
    )
    res = NumericalResult(next_x=1.5, current_error=0.005, is_divergent=False)
    assert card.flops_cost == 1
    assert res.next_x == 1.5
