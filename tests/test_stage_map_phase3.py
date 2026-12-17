"""Pengujian unit Fase 3 baru: peta bercabang 5 tahap bergaya Slay the Spire."""

from __future__ import annotations

import ast
import os
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame
import pytest

import main as game_main
from config import SCREEN_HEIGHT, SCREEN_WIDTH
from data.enemies import get_enemy_by_id
from engine.combat.map_manager import StageMapManager
from engine.combat.models import EnemyType
from ui.stage_map import StageMapUI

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


def test_zero_pygame_imports_in_map_manager_and_enemies() -> None:
    """Memastikan map_manager.py dan data/enemies.py murni Python tanpa Pygame."""
    for f in (
        PROJECT_ROOT / "engine" / "combat" / "map_manager.py",
        PROJECT_ROOT / "data" / "enemies.py",
    ):
        assert "pygame" not in _extract_imports(f)


def test_all_map_node_enemies_are_mathematically_valid() -> None:
    """Setiap node di peta 5 tahap harus memetakan fungsi musuh yang valid secara matematis."""
    mm = StageMapManager()
    assert mm.total_stages == 5
    assert len(mm.nodes) == 11

    for node in mm.nodes.values():
        enemy = get_enemy_by_id(node.enemy_id)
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
        elif enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS:
            assert enemy.is_boss is True
            assert enemy.global_minimum is not None
            assert len(enemy.local_minima) >= 1
            assert enemy.derivative_func is not None
            lx, ly = enemy.local_minima[0]
            gx, gy = enemy.global_minimum
            assert abs(enemy.derivative_func(lx)) < 1e-3
            assert abs(enemy.derivative_func(gx)) < 1e-3
            assert gy < ly


def test_stage_map_branching_progression_locks_and_boss_victory() -> None:
    """Memvalidasi kunci tahap, pembukaan jalur bercabang, heal kalibrasi, & kemenangan Boss."""
    mm = StageMapManager()

    # Tahap 5 wajib berisi tepat 1 node Boss
    stage5_nodes = mm.nodes_by_stage(5)
    assert len(stage5_nodes) == 1
    assert stage5_nodes[0].node_type == "boss"
    assert stage5_nodes[0].enemy_id == "optimization_boss"

    # Awalnya hanya Tahap 1 yang terbuka; Tahap 2 & Tahap 5 terkunci
    sel_s1 = mm.get_selectable_node_ids()
    assert set(sel_s1) == {"s1_quad", "s1_trans"}
    with pytest.raises(ValueError):
        mm.select_node("s2_cubic")
    with pytest.raises(ValueError):
        mm.select_node("s5_boss")

    # Pilih s1_quad -> selesaikan dengan sisa Stability 50 -> kalibrasi +18 = 68
    enemy1 = mm.select_node("s1_quad")
    assert enemy1.enemy_id == "quad_sentinel"
    res1 = mm.complete_active_node(50)
    assert res1["healed"] == 18
    assert res1["new_stability"] == 68
    assert mm.player_stability == 68
    assert mm.is_node_cleared("s1_quad") is True
    assert mm.is_node_skipped("s1_trans") is True

    # Hanya cabang keluar dari s1_quad yang terbuka (s2_cubic & s2_wave), s2_trig tetap terkunci
    sel_s2 = mm.get_selectable_node_ids()
    assert set(sel_s2) == {"s2_cubic", "s2_wave"}
    assert mm.is_node_selectable("s2_trig") is False

    # Lanjutkan jalur 2 -> 3 (Elite) -> 4 (Elite) -> 5 (Boss)
    mm.select_node("s2_wave")
    mm.complete_active_node(75)  # +18 capped ke 80
    assert mm.player_stability == 80

    mm.select_node("s3_harmonic")  # Node Elite (+24 kalibrasi)
    res3 = mm.complete_active_node(40)
    assert res3["healed"] == 24
    assert res3["new_stability"] == 64

    mm.select_node("s4_ode")
    mm.complete_active_node(55)
    assert mm.get_selectable_node_ids() == ["s5_boss"]

    boss_enemy = mm.select_node("s5_boss")
    assert boss_enemy.is_boss is True
    res5 = mm.complete_active_node(45)
    assert res5["is_run_victory"] is True
    assert mm.is_run_victory is True
    assert len(mm.visited_path) == 5
    assert mm.get_selectable_node_ids() == []

    # Reset run mengembalikan peta ke awal Tahap 1
    mm.reset_run()
    assert mm.current_stage == 0
    assert mm.is_run_victory is False
    assert mm.player_stability == mm.max_stability
    assert set(mm.get_selectable_node_ids()) == {"s1_quad", "s1_trans"}


def test_stage_map_ui_interaction_and_headless_render() -> None:
    """Memvalidasi klik node terbuka/terkunci, hotkey, serta rendering di 1600x920 & 1280x720."""
    pygame.init()
    try:
        for width, height in ((SCREEN_WIDTH, SCREEN_HEIGHT), (1280, 720)):
            screen = pygame.Surface((width, height))
            mm = StageMapManager()
            ui = StageMapUI(width, height)

            ui.update((200, 200), mm, 0.016)
            ui.render(screen, mm, (200, 200))

            # Klik node terbuka Tahap 1 -> ("select_node", "s1_quad")
            pos_s1 = ui.get_node_screen_pos(mm.get_node("s1_quad"))
            act1, nid1 = ui.handle_event(
                pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=pos_s1), mm
            )
            assert act1 == "select_node" and nid1 == "s1_quad"

            # Klik node terkunci Tahap 5 -> ("", None)
            pos_boss = ui.get_node_screen_pos(mm.get_node("s5_boss"))
            act_locked, nid_locked = ui.handle_event(
                pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=pos_boss), mm
            )
            assert act_locked == "" and nid_locked is None

            # Hotkey [1] memilih node terbuka pertama, [R] mereset peta
            act_key, nid_key = ui.handle_event(
                pygame.event.Event(pygame.KEYDOWN, key=pygame.K_1), mm
            )
            assert act_key == "select_node" and nid_key == "s1_quad"
            act_r, _ = ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_r), mm)
            assert act_r == "reset_map"

            # Render kondisi pertengahan dan kemenangan penuh
            mm.select_node("s1_quad")
            mm.complete_active_node(70)
            ui.render(screen, mm, ui.get_node_screen_pos(mm.get_node("s2_wave")))
            mm.is_run_victory = True
            ui.render(screen, mm, (width // 2, height // 2))
    finally:
        pygame.quit()


def test_cannot_choose_another_node_in_same_stage_once_chosen() -> None:
    """Setelah memilih satu node di suatu tahap, node lain di tahap sama terkunci."""
    import pygame
    import pytest

    from config import SCREEN_HEIGHT, SCREEN_WIDTH
    from engine.combat.map_manager import StageMapManager
    from ui.stage_map import StageMapUI

    pygame.init()
    screen = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
    mm = StageMapManager()
    ui = StageMapUI(SCREEN_WIDTH, SCREEN_HEIGHT)

    stage1_nodes = mm.get_selectable_node_ids()
    assert len(stage1_nodes) >= 2
    chosen_s1, sibling_s1 = stage1_nodes[0], stage1_nodes[1]

    # Pilih node pertama pada Tahap 1
    mm.select_node(chosen_s1)
    assert mm.active_node_id == chosen_s1
    assert mm.get_selectable_node_ids() == [chosen_s1]
    assert mm.is_node_selectable(chosen_s1) is True
    assert mm.is_node_selectable(sibling_s1) is False
    assert mm.is_node_skipped(sibling_s1) is True
    assert mm.is_node_skipped(chosen_s1) is False

    # Mencoba memilih node lain di Tahap 1 lewat engine harus ditolak
    with pytest.raises(ValueError):
        mm.select_node(sibling_s1)

    # Melalui UI peta: tombol [2] tidak lagi memicu node saudara, hanya [1] yang aktif
    ui.render(screen, mm, (0, 0))
    act_block, nid_block = ui.handle_event(
        pygame.event.Event(pygame.KEYDOWN, key=pygame.K_2),
        mm,
    )
    assert (act_block, nid_block) == ("", None)
    act_resume, nid_resume = ui.handle_event(
        pygame.event.Event(pygame.KEYDOWN, key=pygame.K_1),
        mm,
    )
    assert (act_resume, nid_resume) == ("select_node", chosen_s1)

    # Selesaikan node Tahap 1 -> masuk Tahap 2 dan uji penguncian saudara di Tahap 2
    mm.complete_active_node(72)
    stage2_nodes = mm.get_selectable_node_ids()
    assert len(stage2_nodes) >= 2
    chosen_s2, sibling_s2 = stage2_nodes[0], stage2_nodes[1]

    mm.select_node(chosen_s2)
    assert mm.get_selectable_node_ids() == [chosen_s2]
    assert mm.is_node_selectable(sibling_s2) is False
    assert mm.is_node_skipped(sibling_s2) is True
    with pytest.raises(ValueError):
        mm.select_node(sibling_s2)


def test_card_tooltip_renders_above_combat_hud_right_panel() -> None:
    """Tooltip kartu paling kanan harus dirender di atas panel kanan CombatHUD."""
    import pygame

    from config import BG_DEEP, SCREEN_HEIGHT, SCREEN_WIDTH
    from data.cards import build_deck_for_enemy
    from engine.combat.map_manager import StageMapManager
    from engine.combat.models import CombatState
    from engine.combat.turn_manager import TurnManager
    from ui.card_hand import CardHandUI
    from ui.combat_hud import CombatHUD

    pygame.init()
    screen = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
    is_large = SCREEN_WIDTH >= 1450 and SCREEN_HEIGHT >= 800
    top_h = 76 if is_large else 64
    margin_x = 18 if is_large else 16
    mid_y = top_h + (12 if is_large else 10)
    mid_h = 552 if is_large else 426
    hand_y = mid_y + mid_h + (10 if is_large else 8)
    hand_h = SCREEN_HEIGHT - hand_y - (14 if is_large else 8)

    hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)
    card_hand = CardHandUI(pygame.Rect(margin_x, hand_y, SCREEN_WIDTH - 2 * margin_x, hand_h))
    mm = StageMapManager()
    enemy = mm.select_node(mm.get_selectable_node_ids()[0])
    state = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
    tm = TurnManager()
    tm.start_combat(state)
    assert len(state.hand) >= 3

    rects = card_hand._compute_card_rects(len(state.hand))
    hover_pos = rects[-1].center
    card_hand.update(hover_pos, state, 0.05)

    screen.fill(BG_DEEP)
    card_hand.render(screen, state, draw_tooltip=False)
    hud.render(
        screen,
        state,
        hover_pos,
        notification="Pertarungan dimulai melawan Akar Transenden!",
        stage_label="Tahap 1/5",
    )
    hud_only = screen.copy()

    card_hand.render_tooltip(screen, state)
    tip_rect = card_hand.last_tooltip_rect
    assert tip_rect is not None

    overlap = tip_rect.clip(hud.panel_rect)
    assert overlap.width > 40 and overlap.height > 20

    sample_y = tip_rect.top + 4
    assert overlap.top <= sample_y < overlap.bottom
    sample_xs = [
        x
        for x in range(
            max(overlap.left + 8, tip_rect.left + 12),
            min(overlap.right - 8, tip_rect.right - 12),
            8,
        )
    ]
    assert len(sample_xs) >= 1
    assert any(hud_only.get_at((x, sample_y))[:3] != BG_DEEP for x in sample_xs)
    assert all(screen.get_at((x, sample_y))[:3] == BG_DEEP for x in sample_xs)


def test_full_game_smoke_with_map_and_combat() -> None:
    """Smoke-run lengkap dari Peta 5 Tahap menuju Pertarungan, Petunjuk [I], & Boss."""
    game_main.run_game(smoke_frames=18)
