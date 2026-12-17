"""Pengujian unit Fase 4: kampanye 5 musuh, Boss Optimasi, & Mode Akademik."""

from __future__ import annotations

import ast
import os
import random
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

import main as game_main
from data.cards import build_deck_for_enemy, create_card
from data.enemies import build_campaign_enemies, get_enemy_by_id
from engine.combat.models import CombatState, EnemyType
from engine.combat.turn_manager import TurnManager
from engine.numerical.nonlinear import newton_raphson_step
from engine.numerical.optimization import gradient_descent_step
from ui.debug_formula_log import AcademicModeOverlay

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def _extract_imports(path: Path) -> set[str]:
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    mods: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                mods.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module:
            mods.add(node.module.split(".")[0])
    return mods


def test_zero_pygame_imports_in_enemies() -> None:
    """Memastikan data/enemies.py murni Python tanpa import Pygame."""
    enemies_path = PROJECT_ROOT / "data" / "enemies.py"
    assert "pygame" not in _extract_imports(enemies_path)


def test_campaign_enemies_roster_and_math_validity() -> None:
    """Memvalidasi 4 musuh reguler + 1 Boss Optimasi beserta sifat matematisnya."""
    enemies = build_campaign_enemies()
    assert len(enemies) == 5

    bosses = [e for e in enemies if e.is_boss]
    assert len(bosses) == 1
    boss = bosses[0]
    assert boss.enemy_type == EnemyType.OPTIMIZATION_BOSS
    assert boss.global_minimum is not None and len(boss.local_minima) >= 1
    assert boss.derivative_func is not None

    # Validasi titik stasioner Boss & Global < Local Minimum
    lx, ly = boss.local_minima[0]
    gx, gy = boss.global_minimum
    assert abs(boss.derivative_func(lx)) < 1e-3
    assert abs(boss.derivative_func(gx)) < 1e-3
    assert gy < ly

    for enemy in enemies:
        if enemy.enemy_type == EnemyType.ROOT_FINDING:
            assert abs(enemy.func(enemy.target_x) - enemy.target_value) < 1e-3
            assert enemy.initial_bracket is not None
            a, b = enemy.initial_bracket
            assert enemy.func(a) * enemy.func(b) < 0.0
        elif enemy.enemy_type == EnemyType.WAVE_SHIELD:
            assert enemy.shield_strength > 0.0
            assert len(enemy.shield_wave_harmonics) >= 2
        elif enemy.enemy_type == EnemyType.ODE_GROWTH:
            assert enemy.ode_func is not None
            assert enemy.ode_func(enemy.initial_t, enemy.initial_y) < 0.0


def test_optimization_boss_local_trap_escape_and_victory() -> None:
    """GD dari kanan terjebak di Min Lokal, lalu SA meloloskannya menuju Global Minimum."""
    boss = get_enemy_by_id("optimization_boss")
    state = CombatState.from_enemy(boss)
    tm = TurnManager(rng=random.Random(101))
    tm.prepare_enemy_intent(state)

    # 1. Jalankan Gradient Descent dari sisi kanan (x0 = 2.55) hingga terjebak di Min Lokal
    for _ in range(8):
        state.flops = 3
        state.hand = [create_card("gradient_descent")]
        ok, res, _ = tm.play_card(state, 0)
        assert ok is True and res is not None
        if res.metadata.get("trapped_in_local_minimum"):
            break

    assert state.last_result is not None
    assert state.last_result.metadata.get("trapped_in_local_minimum") is True
    assert state.is_victory is False
    assert state.current_x > 1.5

    # 2. Gunakan Simulated Annealing untuk melompat melewati puncak ke lembah kiri (x < -0.5)
    escaped = False
    for _ in range(25):
        state.flops = 3
        state.hand = [create_card("simulated_annealing")]
        ok_sa, _, _ = tm.play_card(state, 0)
        assert ok_sa is True
        if state.current_x < -0.5:
            escaped = True
            break
    assert escaped is True

    # 3. Setelah masuk lembah Global Minimum, Gradient Descent membawa error < epsilon (Menang!)
    for _ in range(10):
        if state.is_victory:
            break
        state.flops = 3
        state.hand = [create_card("gradient_descent")]
        ok_gd, _, _ = tm.play_card(state, 0)
        assert ok_gd is True

    assert state.is_victory is True
    assert state.current_error < boss.epsilon


def test_balanced_decks_for_all_campaign_enemies() -> None:
    """Memastikan setiap musuh kampanye mendapat dek seimbang dengan kartu modul relevan."""
    for enemy in build_campaign_enemies():
        deck = build_deck_for_enemy(enemy.enemy_type)
        assert 10 <= len(deck) <= 15
        keys = {c.method_key for c in deck}
        if enemy.enemy_type == EnemyType.WAVE_SHIELD:
            assert "fourier_decompose" in keys and "taylor_series" in keys
        elif enemy.enemy_type == EnemyType.ODE_GROWTH:
            assert "euler_ode" in keys and "rk4_ode" in keys
        elif enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS:
            assert "gradient_descent" in keys and "simulated_annealing" in keys
        else:
            assert "bisection" in keys and "newton_raphson" in keys


def test_academic_mode_overlay_toggle_scroll_and_render() -> None:
    """Memvalidasi tombol toggle, hotkey Tab/F1, scroll, dan rendering Mode Akademik."""
    pygame.init()
    try:
        screen = pygame.Surface((1280, 720))
        overlay = AcademicModeOverlay(1280, 720)
        assert overlay.visible is False

        # Toggle lewat F1 dan Tab
        ev_f1 = pygame.event.Event(pygame.KEYDOWN, key=pygame.K_F1)
        assert overlay.handle_event(ev_f1) is True
        assert overlay.visible is True

        ev_tab = pygame.event.Event(pygame.KEYDOWN, key=pygame.K_TAB)
        assert overlay.handle_event(ev_tab) is True
        assert overlay.visible is False

        # Toggle lewat klik tombol
        ev_click = pygame.event.Event(
            pygame.MOUSEBUTTONDOWN, button=1, pos=overlay.toggle_button_rect.center
        )
        assert overlay.handle_event(ev_click) is True
        assert overlay.visible is True

        # Uji scroll & render pada state berisi hasil normal dan divergen
        boss = get_enemy_by_id("optimization_boss")
        state = CombatState.from_enemy(boss)
        res_gd = gradient_descent_step(
            boss.func,
            boss.initial_x,
            alpha=0.1,
            df=boss.derivative_func,
            global_min_val=boss.global_minimum[1],  # type: ignore[index]
        )
        res_div = newton_raphson_step(lambda x: x * x - 4.0, 0.01, df=lambda x: 2.0 * x)
        state.history_results.extend([res_gd] * 9 + [res_div])
        state.last_result = res_div
        state.iteration_count = len(state.history_results)

        ev_scroll = pygame.event.Event(pygame.MOUSEWHEEL, y=2)
        assert overlay.handle_event(ev_scroll) is True
        overlay.render(screen, state, overlay.toggle_button_rect.center)
        assert overlay.scroll_offset >= 0

        # Tutup lewat tombol tutup overlay
        ev_close = pygame.event.Event(
            pygame.MOUSEBUTTONDOWN, button=1, pos=overlay.close_button_rect.center
        )
        assert overlay.handle_event(ev_close) is True
        assert overlay.visible is False
    finally:
        pygame.quit()


def test_full_campaign_smoke_run_with_academic_mode() -> None:
    """Smoke-run kampanye penuh termasuk Mode Akademik dan Boss Optimasi."""
    game_main.run_game(smoke_frames=18)
