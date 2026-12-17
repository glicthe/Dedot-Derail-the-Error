"""Pengujian unit Fase 2 baru: penasihat rekomendasi kartu & pop-up Petunjuk [I]."""

from __future__ import annotations

import ast
import os
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

from config import SCREEN_HEIGHT, SCREEN_WIDTH
from data.cards import create_card
from data.enemies import get_enemy_by_id
from engine.combat.hint_advisor import generate_combat_hint
from engine.combat.models import CombatState
from ui.combat_hud import CombatHUD
from ui.hint_popup import HintPopupOverlay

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


def test_zero_pygame_imports_in_hint_advisor() -> None:
    """Memastikan engine/combat/hint_advisor.py murni Python tanpa import Pygame."""
    path = PROJECT_ROOT / "engine" / "combat" / "hint_advisor.py"
    assert "pygame" not in _extract_imports(path)


def test_hint_recommends_fourier_for_active_wave_shield() -> None:
    """Saat Perisai Gelombang aktif, Dekomposisi Fourier wajib menjadi prioritas utama."""
    enemy = get_enemy_by_id("harmonic_resonator")
    state = CombatState.from_enemy(enemy)
    state.hand = [
        create_card("bisection"),
        create_card("taylor_series"),
        create_card("fourier_decompose"),
    ]
    hint = generate_combat_hint(state)

    assert len(hint.recommended_cards) >= 1
    assert hint.recommended_cards[0].card_id == "fourier_decompose"
    assert hint.recommended_cards[0].priority_label == "PRIORITAS"
    assert any("Fourier" in c for c in hint.recommended_combos)
    assert any("Perisai Gelombang" in w for w in hint.live_warnings)


def test_hint_warns_newton_flat_slope_and_recommends_bisection() -> None:
    """Gradien datar memicu peringatan divergensi Newton dan memprioritaskan Bisection."""
    enemy = get_enemy_by_id("quad_sentinel")
    state = CombatState.from_enemy(enemy)
    state.current_x = 0.02  # |f'(0.02)| = 0.04 < 0.15
    state.hand = [
        create_card("newton_raphson"),
        create_card("bisection"),
        create_card("trapezoid_block"),
    ]
    hint = generate_combat_hint(state)

    assert any("Newton-Raphson" in w for w in hint.live_warnings)
    assert hint.recommended_cards[0].card_id == "bisection"
    assert hint.recommended_cards[0].priority_label == "PRIORITAS"


def test_hint_boss_local_minimum_trap_vs_global_valley() -> None:
    """Pada Boss Optimasi: sisi kanan sarankan SA; lembah kiri sarankan Gradient Descent."""
    boss = get_enemy_by_id("optimization_boss")
    state = CombatState.from_enemy(boss)
    state.hand = [
        create_card("gradient_descent"),
        create_card("simulated_annealing"),
        create_card("tune_alpha_down"),
    ]

    # Sisi kanan (jebakan Local Minimum) -> Simulated Annealing prioritas utama
    state.current_x = 1.95
    hint_right = generate_combat_hint(state)
    assert hint_right.recommended_cards[0].card_id == "simulated_annealing"
    assert any("Local Minimum" in w for w in hint_right.live_warnings)

    # Lembah kiri (Global Minimum) -> Gradient Descent prioritas utama
    state.current_x = -1.8
    state.learning_rate = 0.1
    hint_left = generate_combat_hint(state)
    assert hint_left.recommended_cards[0].card_id == "gradient_descent"
    assert hint_left.recommended_cards[0].priority_label == "PRIORITAS"


def test_hint_odd_partition_simpson_and_ode_recommendations() -> None:
    """Partisi ganjil dengan Simpson sarankan Atur Partisi; musuh ODE utamakan RK4."""
    ode_enemy = get_enemy_by_id("ode_swarm")
    state = CombatState.from_enemy(ode_enemy)
    state.partition_n = 3
    state.flops = 3
    state.hand = [
        create_card("simpson_block"),
        create_card("adjust_partition"),
        create_card("euler_step"),
        create_card("rk4_step"),
    ]
    hint = generate_combat_hint(state)

    assert any("GANJIL" in w for w in hint.live_warnings)
    rec_ids = [c.card_id for c in hint.recommended_cards]
    assert rec_ids[0] == "rk4_step"
    assert "adjust_partition" in rec_ids


def test_hint_popup_toggle_hotkey_button_and_headless_render() -> None:
    """Memvalidasi tombol HUD [I], hotkey K_i, tutup/klik luar, dan render 1600x920 & 1280x720."""
    pygame.init()
    try:
        enemy = get_enemy_by_id("cubic_anomaly")
        state = CombatState.from_enemy(enemy)
        state.hand = [
            create_card("central_diff"),
            create_card("newton_raphson"),
            create_card("bisection"),
        ]

        for width, height in ((SCREEN_WIDTH, SCREEN_HEIGHT), (1280, 720)):
            screen = pygame.Surface((width, height))
            hud = CombatHUD(width, height)
            popup = HintPopupOverlay(width, height)
            assert popup.visible is False

            # Klik tombol Petunjuk [I] di HUD -> CombatHUD kembalikan "toggle_hint"
            ev_hud = pygame.event.Event(
                pygame.MOUSEBUTTONDOWN, button=1, pos=hud.hint_button_rect.center
            )
            assert hud.handle_event(ev_hud, state) == "toggle_hint"
            popup.toggle()
            assert popup.visible is True

            # Render saat terbuka penuh
            popup.render(screen, state, popup.modal_rect.center)

            # Klik di dalam modal tidak menutup pop-up dan tetap menyerap event
            ev_inside = pygame.event.Event(
                pygame.MOUSEBUTTONDOWN, button=1, pos=popup.modal_rect.center
            )
            assert popup.handle_event(ev_inside) is True
            assert popup.visible is True

            # Klik tombol tutup menutup pop-up
            ev_close = pygame.event.Event(
                pygame.MOUSEBUTTONDOWN, button=1, pos=popup.close_button_rect.center
            )
            assert popup.handle_event(ev_close) is True
            assert popup.visible is False

            # Hotkey [I] membuka lagi, lalu klik luar kotak menutupnya
            ev_key = pygame.event.Event(pygame.KEYDOWN, key=pygame.K_i)
            assert popup.handle_event(ev_key) is True
            assert popup.visible is True
            ev_outside = pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=(5, 5))
            assert popup.handle_event(ev_outside) is True
            assert popup.visible is False
    finally:
        pygame.quit()
