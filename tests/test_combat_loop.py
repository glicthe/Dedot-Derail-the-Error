"""Pengujian unit terpadu untuk DeckManager, TurnManager, kartu, dan HUD pertarungan."""

from __future__ import annotations

import ast
import math
import os
import random
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame
import pytest

import main as game_main
from config import DIVERGENCE_STABILITY_DAMAGE, INITIAL_HAND_SIZE, MAX_FLOPS_PER_TURN
from data.cards import build_starter_deck, create_card
from engine.combat.deck_manager import DeckManager
from engine.combat.models import CombatState, Enemy, EnemyType
from engine.combat.turn_manager import TurnManager
from ui.card_hand import CardHandUI
from ui.combat_hud import CombatHUD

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


def _make_quad_enemy() -> Enemy:
    return Enemy(
        enemy_id="test_quad",
        name="Kuadrat",
        description="f(x) = x^2 - 2",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x * x - 2.0,
        derivative_func=lambda x: 2.0 * x,
        formula_str="f(x) = x^2 - 2",
        target_x=math.sqrt(2.0),
        target_value=0.0,
        epsilon=0.01,
        x_domain=(-1.0, 3.0),
        y_domain=(-3.0, 6.0),
        initial_x=2.0,
        initial_bracket=(1.0, 2.0),
        attack_interval=(0.0, 3.0),
    )


def test_zero_pygame_imports_in_combat_and_cards() -> None:
    """Memastikan DeckManager, TurnManager, dan data/cards.py murni tanpa Pygame."""
    pure_files = [
        PROJECT_ROOT / "data" / "cards.py",
        PROJECT_ROOT / "engine" / "combat" / "deck_manager.py",
        PROJECT_ROOT / "engine" / "combat" / "turn_manager.py",
    ]
    for f in pure_files:
        assert "pygame" not in _extract_imports(f), f"Import pygame terlarang ditemukan di {f}"


def test_deck_manager_draw_reshuffle_exhaust_and_status_injection() -> None:
    """Memvalidasi tarik kartu, kocok ulang otomatis, exhaust, peek, dan injeksi Status."""
    enemy = _make_quad_enemy()
    cards = [create_card("bisection"), create_card("newton_raphson"), create_card("taylor_series")]
    state = CombatState.from_enemy(enemy, deck=cards)
    dm = DeckManager(rng=random.Random(10))

    # Peek kartu teratas sebelum tarik
    top = dm.peek_top_draw(state)
    assert top is not None and top.card_id == "bisection"

    drawn1 = dm.draw_cards(state, count=2)
    assert len(drawn1) == 2
    assert len(state.hand) == 2
    assert len(state.draw_pile) == 1

    # Buang 1 kartu ke discard, lalu tarik melebihi sisa draw_pile -> memicu reshuffle otomatis
    dm.discard_card(state, state.hand[0])
    assert len(state.discard_pile) == 1
    drawn2 = dm.draw_cards(state, count=2)
    assert len(drawn2) == 2
    assert len(state.hand) == 3
    assert len(state.draw_pile) == 0
    assert len(state.discard_pile) == 0

    # Uji exhaust & penyisipan Status independen
    dm.exhaust_card(state, state.hand[0])
    assert len(state.exhaust_pile) == 1
    injected = dm.inject_status_card(state, "truncation_error", count=2, destination="discard")
    assert len(injected) == 2
    assert injected[0] is not injected[1]
    assert len(state.discard_pile) == 2

    # get_last_playable_discard mengabaikan kartu Status
    assert dm.get_last_playable_discard(state) is None
    state.discard_pile.append(create_card("taylor_series"))
    last_playable = dm.get_last_playable_discard(state)
    assert last_playable is not None and last_playable.card_id == "taylor_series"


def test_turn_manager_root_finding_victory_convergence() -> None:
    """Memainkan kartu Bisection dan Newton-Raphson hingga galat < epsilon memicu kemenangan."""
    enemy = _make_quad_enemy()
    hand = [
        create_card("bisection"),
        create_card("newton_raphson"),
    ]
    state = CombatState.from_enemy(enemy, deck=hand)
    tm = TurnManager(rng=random.Random(1))
    tm.start_combat(state)
    assert len(state.hand) == 2
    assert state.flops == MAX_FLOPS_PER_TURN

    # Langkah 1: Bisection (biaya 1 FLOPS)
    bis_idx = next(i for i, c in enumerate(state.hand) if c.card_id == "bisection")
    ok1, res1, _ = tm.play_card(state, bis_idx)
    assert ok1 is True and res1 is not None
    assert state.flops == 2
    assert state.current_x == pytest.approx(1.5)

    # Langkah 2: Newton-Raphson dari x=1.5 pada x^2 - 2 -> x=1.41667 (f(x) ~ 0.00694 < 0.01!)
    newt_idx = next(i for i, c in enumerate(state.hand) if c.card_id == "newton_raphson")
    ok2, res2, _ = tm.play_card(state, newt_idx)
    assert ok2 is True and res2 is not None
    assert state.flops == 0
    assert state.current_error < state.epsilon
    assert state.is_victory is True


def test_turn_manager_rectangle_penalty_and_simpson_even_guard() -> None:
    """Rectangle menyisipkan Truncation Error; Simpson gagal saat n ganjil dan aktif saat n genap."""
    enemy = _make_quad_enemy()
    deck = [
        create_card("rectangle_block"),
        create_card("simpson_block"),
        create_card("adjust_partition"),
    ]
    state = CombatState.from_enemy(enemy, deck=deck)
    tm = TurnManager(rng=random.Random(2))
    tm.start_combat(state)

    # 1. Mainkan Rectangle -> dapat Block & +1 Truncation Error di discard
    rect_idx = next(i for i, c in enumerate(state.hand) if c.card_id == "rectangle_block")
    ok_rect, res_rect, _ = tm.play_card(state, rect_idx)
    assert ok_rect is True and res_rect is not None
    assert state.block > 0.0
    assert any(c.card_id == "truncation_error" for c in state.discard_pile)

    # 2. Paksa partisi n ganjil (n=3), lalu coba Simpson -> ditolak oleh guard tanpa mengurangi FLOPS
    state.partition_n = 3
    flops_before = state.flops
    block_before = state.block
    simp_idx = next(i for i, c in enumerate(state.hand) if c.card_id == "simpson_block")
    ok_odd, res_odd, msg_odd = tm.play_card(state, simp_idx)
    assert ok_odd is False
    assert res_odd is not None and res_odd.guard_triggered is True
    assert state.flops == flops_before
    assert state.block == block_before
    assert "genap" in msg_odd.lower()
    assert any(c.card_id == "simpson_block" for c in state.hand)

    # 3. Mainkan Adjust Partition (n: 3 -> 4 genap), lalu Simpson berhasil!
    adj_idx = next(i for i, c in enumerate(state.hand) if c.card_id == "adjust_partition")
    ok_adj, _, _ = tm.play_card(state, adj_idx)
    assert ok_adj is True and state.partition_n == 4

    simp_idx2 = next(i for i, c in enumerate(state.hand) if c.card_id == "simpson_block")
    ok_even, res_even, _ = tm.play_card(state, simp_idx2)
    assert ok_even is True and res_even is not None
    assert state.block > block_before


def test_turn_manager_derivative_utilities_forward_backward_central() -> None:
    """Memvalidasi Forward (intip), Central (2x serangan nyata), dan Backward (picu ulang)."""
    enemy = _make_quad_enemy()
    hand = [
        create_card("forward_diff"),
        create_card("central_diff"),
        create_card("bisection"),
        create_card("backward_diff"),
    ]
    draw_extra = [create_card("taylor_series")]
    state = CombatState.from_enemy(enemy, deck=hand + draw_extra)
    # Susun tangan secara deterministik agar ke-4 kartu uji ada di hand dan taylor di draw_pile
    state.hand = list(hand)
    state.draw_pile = list(draw_extra)
    tm = TurnManager()
    tm.prepare_enemy_intent(state)

    # 1. Forward Diff -> mengintip top draw & next intent
    ok_f, _, _ = tm.play_card(state, 0)
    assert ok_f is True
    assert state.peeked_draw_card is not None and state.peeked_draw_card.card_id == "taylor_series"
    assert state.peeked_intent is not None

    # 2. Central Diff -> multiplier 2x untuk Attack berikutnya
    state.flops = 3
    ok_c, _, _ = tm.play_card(state, 0)  # central_diff sekarang di indeks 0
    assert ok_c is True
    assert state.next_attack_multiplier == 2.0

    # 3. Bisection dengan 2x aktif -> menyusutkan interval dua kali (1.0 -> 0.5 -> 0.25!)
    ok_b, _, _ = tm.play_card(state, 0)  # bisection sekarang di indeks 0
    assert ok_b is True
    assert state.next_attack_multiplier == 1.0
    assert state.bracket_b is not None and state.bracket_a is not None
    assert (state.bracket_b - state.bracket_a) == pytest.approx(0.25)

    # 4. Backward Diff -> memicu ulang Bisection terakhir di Discard Pile secara gratis!
    width_before = state.bracket_b - state.bracket_a
    ok_bw, _, _ = tm.play_card(state, 0)  # backward_diff sekarang di indeks 0
    assert ok_bw is True
    assert (state.bracket_b - state.bracket_a) == pytest.approx(width_before * 0.5)


def test_turn_manager_newton_divergence_damages_stability() -> None:
    """Guard divergensi Newton-Raphson pada gradien datar harus mengurangi Stability."""
    enemy = _make_quad_enemy()
    enemy.initial_x = 0.02
    state = CombatState.from_enemy(enemy, deck=[create_card("newton_raphson")])
    state.hand = [create_card("newton_raphson")]
    tm = TurnManager()
    tm.prepare_enemy_intent(state)

    ok, res, _ = tm.play_card(state, 0)
    assert ok is True
    assert res is not None and res.is_divergent is True
    assert state.player_stability == 80 - DIVERGENCE_STABILITY_DAMAGE


def test_turn_manager_enemy_turn_block_absorption_and_flops_reset() -> None:
    """Block menyerap damage musuh berbasis integral, lalu giliran baru mereset FLOPS & menarik 5 kartu."""
    enemy = _make_quad_enemy()
    deck = build_starter_deck()
    state = CombatState.from_enemy(enemy, deck=deck)
    tm = TurnManager(rng=random.Random(3))
    tm.start_combat(state)

    state.block = 5.0
    state.flops = 0
    expected_dmg = float(state.current_intent["damage"])
    expected_hp_loss = int(math.ceil(max(0.0, expected_dmg - 5.0)))

    summary = tm.end_player_turn(state)
    assert summary["blocked"] == pytest.approx(min(5.0, expected_dmg))
    assert summary["stability_lost"] == expected_hp_loss
    assert state.player_stability == 80 - expected_hp_loss
    assert state.turn_number == 2
    assert state.flops == MAX_FLOPS_PER_TURN
    assert state.block == 0.0
    assert len(state.hand) == INITIAL_HAND_SIZE


def test_turn_manager_fourier_ode_and_optimization_cards() -> None:
    """Memvalidasi eksekusi Fourier, Euler/RK4 ODE, dan Gradient Descent/SA via TurnManager."""
    tm = TurnManager(rng=random.Random(7))

    # 1. Wave Shield -> Fourier memecah perisai
    wave_enemy = Enemy(
        enemy_id="w",
        name="Gelombang",
        description="wave",
        enemy_type=EnemyType.WAVE_SHIELD,
        func=lambda x: 3.0 * math.cos(x) + 2.0 * math.sin(2.0 * x),
        x_domain=(0.0, 2.0 * math.pi),
        shield_strength=80.0,
    )
    st_wave = CombatState.from_enemy(wave_enemy)
    st_wave.hand = [create_card("fourier_decompose")]
    ok_w, _, _ = tm.play_card(st_wave, 0)
    assert ok_w is True
    assert st_wave.active_shield == 0.0
    assert st_wave.is_victory is True

    # 2. ODE Growth -> Euler & RK4
    ode_enemy = Enemy(
        enemy_id="ode",
        name="PDB",
        description="dy/dt = -2y",
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: 3.0 * math.exp(-2.0 * t),
        ode_func=lambda t, y: -2.0 * y,
        initial_t=0.0,
        initial_y=3.0,
        target_value=0.0,
        epsilon=0.05,
    )
    st_ode = CombatState.from_enemy(ode_enemy)
    st_ode.hand = [create_card("euler_step"), create_card("rk4_step")]
    st_ode.flops = 4
    ok_e, _, _ = tm.play_card(st_ode, 0)
    ok_r, _, _ = tm.play_card(st_ode, 0)
    assert ok_e is True and ok_r is True
    assert st_ode.ode_y < 3.0

    # 3. Optimization Boss -> tune_alpha, gradient_descent, simulated_annealing
    boss = Enemy(
        enemy_id="boss",
        name="Boss",
        description="(x^2 - 4)^2 + 0.5x",
        enemy_type=EnemyType.OPTIMIZATION_BOSS,
        func=lambda x: (x * x - 4.0) ** 2 + 0.5 * x,
        derivative_func=lambda x: 4.0 * x * (x * x - 4.0) + 0.5,
        x_domain=(-3.2, 3.2),
        initial_x=2.4,
        global_minimum=(-2.0156, -1.0001),
        is_boss=True,
    )
    st_boss = CombatState.from_enemy(boss)
    st_boss.hand = [
        create_card("tune_alpha_down"),
        create_card("gradient_descent"),
        create_card("simulated_annealing"),
    ]
    assert tm.play_card(st_boss, 0)[0] is True
    assert st_boss.learning_rate == pytest.approx(0.05)
    assert tm.play_card(st_boss, 0)[0] is True
    assert tm.play_card(st_boss, 0)[0] is True


def test_ui_card_hand_and_combat_hud_render_and_smoke() -> None:
    """Memvalidasi rendering headless CardHandUI, CombatHUD, serta smoke-run main.py."""
    pygame.init()
    try:
        screen = pygame.Surface((1280, 720))
        enemy = _make_quad_enemy()
        state = CombatState.from_enemy(enemy, deck=build_starter_deck())
        tm = TurnManager(rng=random.Random(5))
        tm.start_combat(state)

        hud = CombatHUD(1280, 720)
        hand_ui = CardHandUI(pygame.Rect(16, 508, 1248, 204))

        hand_ui.update((200, 600), state, 0.016)
        hand_ui.render(screen, state)
        hud.render(screen, state, (200, 600), notification="Uji rendering aktif.")

        # Render state Menang dan Kalah
        state.is_victory = True
        hud.render(screen, state, (640, 420), notification="Menang!")
        state.is_victory = False
        state.is_defeat = True
        hud.render(screen, state, (640, 420), notification="Kalah!")
    finally:
        pygame.quit()

    # Smoke-run terintegrasi penuh selama 15 frame
    game_main.run_game(smoke_frames=15)
