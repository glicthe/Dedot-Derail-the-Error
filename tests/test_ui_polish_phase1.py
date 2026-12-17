"""Pengujian unit Fase 1 baru: layar besar 1600x920, tipografi jelas, & flash merah transparan."""

from __future__ import annotations

import os
import random

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

import main as game_main
from config import (
    DAMAGE_FLASH_DURATION,
    FONT_SIZE_BODY,
    FONT_SIZE_HEADING,
    FONT_SIZE_SMALL,
    FONT_SIZE_TINY,
    FONT_SIZE_TITLE,
    GRAPH_SHAKE_DURATION,
    GRAPH_SHAKE_MAX_OFFSET,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
)
from data.cards import build_deck_for_enemy, create_card
from data.enemies import get_enemy_by_id
from engine.combat.models import CombatState
from engine.combat.turn_manager import TurnManager
from ui.card_hand import CardHandUI
from ui.combat_hud import CombatHUD, DamageFlashEffect
from ui.debug_formula_log import AcademicModeOverlay
from ui.math_canvas import GraphShakeEffect, MathCanvas


def test_bigger_screen_and_readable_typography_config() -> None:
    """Memastikan ukuran layar 1600x920, ukuran font lebih besar, dan kontras teks tinggi."""
    assert SCREEN_WIDTH == 1600
    assert SCREEN_HEIGHT == 920
    assert FONT_SIZE_TINY >= 14
    assert FONT_SIZE_SMALL >= 16
    assert FONT_SIZE_BODY >= 18
    assert FONT_SIZE_HEADING >= 24
    assert FONT_SIZE_TITLE >= 32

    assert sum(TEXT_PRIMARY) / 3.0 >= 240.0
    assert sum(TEXT_SECONDARY) / 3.0 >= 200.0
    assert sum(TEXT_MUTED) / 3.0 >= 160.0


def test_damage_flash_effect_lifecycle_and_transparent_red_render() -> None:
    """Memvalidasi siklus hidup DamageFlashEffect dan sifat merah transparannya."""
    pygame.init()
    try:
        flash = DamageFlashEffect()
        assert flash.active is False
        assert flash.current_alpha == 0

        # Damage <= 0 tidak memicu kilatan
        flash.trigger(0)
        assert flash.active is False
        flash.trigger(-5)
        assert flash.active is False

        # Damage > 0 memicu kilatan merah transparan
        flash.trigger(12)
        assert flash.active is True
        alpha_initial = flash.current_alpha
        assert 0 < alpha_initial < 255

        # Render di atas latar biru; piksel harus bertambah merah namun tetap mempertahankan komponen biru
        surface = pygame.Surface((400, 300))
        surface.fill((0, 90, 200))
        flash.render(surface)
        r, g, b = surface.get_at((200, 150))[:3]
        assert r > 40
        assert b > 60  # Menunjukkan transparansi (tidak buram menutupi latar)

        # Peluruhan halus seiring berjalannya dt
        flash.update(DAMAGE_FLASH_DURATION * 0.5)
        assert flash.active is True
        assert 0 < flash.current_alpha < alpha_initial

        # Habis sempurna setelah durasi berlalu
        flash.update(DAMAGE_FLASH_DURATION)
        assert flash.active is False
        assert flash.current_alpha == 0
    finally:
        pygame.quit()


def test_bigger_screen_layout_non_overlapping_and_renders_cleanly() -> None:
    """Memvalidasi seluruh area UI 1600x920 bebas tumpang tindih dan merender bersih."""
    pygame.init()
    try:
        screen = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
        enemy = get_enemy_by_id("cubic_anomaly")
        state = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
        tm = TurnManager(rng=random.Random(9))
        tm.start_combat(state)

        top_h = 76
        margin_x = 18
        mid_y = top_h + 12
        mid_h = 552
        right_w = 372
        canvas_w = SCREEN_WIDTH - right_w - (3 * margin_x)
        hand_y = mid_y + mid_h + 10
        hand_h = SCREEN_HEIGHT - hand_y - 14

        canvas = MathCanvas(canvas_w, mid_h)
        hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)
        hand_ui = CardHandUI(pygame.Rect(margin_x, hand_y, SCREEN_WIDTH - 2 * margin_x, hand_h))
        academic = AcademicModeOverlay(SCREEN_WIDTH, SCREEN_HEIGHT)

        canvas_rect = pygame.Rect(margin_x, mid_y, canvas_w, mid_h)
        assert not canvas_rect.colliderect(hud.panel_rect)
        assert not canvas_rect.colliderect(hand_ui.area_rect)
        assert not hud.panel_rect.colliderect(hand_ui.area_rect)
        assert academic.toggle_button_rect.left > 1350

        hud.trigger_damage_flash(12)
        academic.toggle()
        hand_ui.update((400, hand_y + 80), state, 0.016)
        hud.update(0.016)

        canvas_surf = canvas.render(enemy=enemy, result=state.last_result, current_x=state.current_x, dt=0.016)
        screen.blit(canvas_surf, canvas_rect.topleft)
        hand_ui.render(screen, state)
        hud.render(screen, state, (400, hand_y + 80), notification="Uji layar besar", stage_label="Tahap 2/5")
        academic.render(screen, state, (400, hand_y + 80))
    finally:
        pygame.quit()


def test_damage_flash_triggers_on_enemy_attack_and_divergence() -> None:
    """Memastikan serangan musuh dan divergensi Newton mengaktifkan DamageFlashEffect."""
    pygame.init()
    try:
        enemy = get_enemy_by_id("quad_sentinel")
        enemy.initial_x = 0.02  # Memicu guard divergensi Newton |f'(0.02)| = 0.04 < 0.05
        state = CombatState.from_enemy(enemy, deck=[create_card("newton_raphson")])
        tm = TurnManager(rng=random.Random(1))
        tm.start_combat(state)
        canvas = MathCanvas(1180, 552)
        hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)

        # 1. Divergensi Newton mengurangi Stability dan memicu flash
        game_main._play_card_and_sync(tm, state, 0, canvas, hud)
        assert hud.damage_flash.active is True
        hp_after_div = state.player_stability
        assert hp_after_div < 80

        # 2. Akhiri giliran -> serangan musuh kembali memicu flash
        hud.damage_flash.clear()
        assert hud.damage_flash.active is False
        game_main._end_turn_and_sync(tm, state, hud)
        assert state.player_stability < hp_after_div
        assert hud.damage_flash.active is True
    finally:
        pygame.quit()


def test_graph_shake_effect_lifecycle_and_decay() -> None:
    """Memvalidasi siklus hidup, amplitudo, peluruhan, dan reset GraphShakeEffect."""
    shake = GraphShakeEffect()
    assert shake.active is False
    assert shake.get_offset() == (0, 0)

    # Intensitas <= 0 tidak memicu getaran
    shake.trigger(0.0)
    assert shake.active is False
    shake.trigger(-1.0)
    assert shake.active is False

    # Trigger intensitas 1.5 -> offset awal non-nol dan berada di batas maks
    shake.trigger(1.5)
    assert shake.active is True
    dx0, dy0 = shake.get_offset()
    assert (dx0, dy0) != (0, 0)
    max_bound = round(GRAPH_SHAKE_MAX_OFFSET * 1.5)
    assert abs(dx0) <= max_bound
    assert abs(dy0) <= max_bound

    # Peluruhan seiring dt dan berhenti setelah GRAPH_SHAKE_DURATION
    shake.update(GRAPH_SHAKE_DURATION * 0.5)
    assert shake.active is True
    shake.update(GRAPH_SHAKE_DURATION)
    assert shake.active is False
    assert shake.get_offset() == (0, 0)

    # Uji clear() langsung menghentikan getaran
    shake.trigger(1.0)
    assert shake.active is True
    shake.clear()
    assert shake.active is False
    assert shake.get_offset() == (0, 0)


def test_attack_card_triggers_graph_shake_while_block_card_does_not() -> None:
    """Kartu Attack memicu getaran grafik, sedangkan kartu Block tidak memicunya."""
    pygame.init()
    try:
        enemy = get_enemy_by_id("quad_sentinel")
        state = CombatState.from_enemy(
            enemy, deck=[create_card("bisection"), create_card("trapezoid_block")]
        )
        state.hand = [create_card("bisection"), create_card("trapezoid_block")]
        tm = TurnManager(rng=random.Random(3))
        tm.prepare_enemy_intent(state)
        canvas = MathCanvas(1180, 552)
        hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)

        # 1. Mainkan kartu Attack (Bisection) -> grafik bergetar
        game_main._play_card_and_sync(tm, state, 0, canvas, hud)
        assert canvas.shake.active is True
        assert canvas.get_shake_offset() != (0, 0)

        # 2. Reset getaran lalu mainkan kartu Skill/Block (Trapezoid) -> grafik tetap tenang
        canvas.clear_shake()
        assert canvas.shake.active is False
        game_main._play_card_and_sync(tm, state, 0, canvas, hud)
        assert canvas.shake.active is False
        assert canvas.get_shake_offset() == (0, 0)
    finally:
        pygame.quit()
