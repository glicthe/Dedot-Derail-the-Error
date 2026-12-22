"""Pengujian unit untuk perombakan visual Arcane Grimoire RPG, VFX, Card Art, & Lab Parameter."""

from __future__ import annotations

import ast
import os
import random
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")

import pygame
import pytest

from config import SCREEN_HEIGHT, SCREEN_WIDTH
from data.cards import CARD_CATALOG, build_deck_for_enemy, create_card
from data.enemies import ENEMY_BUILDERS, get_enemy_by_id
from engine.combat.experiment_config import (
    EXPERIMENT_PRESETS,
    ExperimentConfig,
    apply_config_to_combat,
    get_experiment_preset,
)
from engine.combat.models import CombatState
from engine.combat.turn_manager import TurnManager
from ui.actors import draw_enemy_actor, draw_enemy_portrait, draw_hero_actor
from ui.assets import clear_asset_cache
from ui.backdrops import get_arena_backdrop, get_map_backdrop, get_title_backdrop
from ui.card_art import draw_card_artwork
from ui.experiment_lab import ExperimentLabOverlay
from ui.math_canvas import MathCanvas
from ui.sfx import SoundFX
from ui.vfx import BattleVFXManager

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


def test_zero_pygame_imports_in_experiment_config() -> None:
    """Memastikan engine/combat/experiment_config.py murni Python tanpa Pygame."""
    path = PROJECT_ROOT / "engine" / "combat" / "experiment_config.py"
    assert "pygame" not in _extract_imports(path)


def test_procedural_actors_and_backdrops_render_without_raster_assets() -> None:
    """Seluruh latar belakang & aktor karakter dirender 100% prosedural tanpa gambar eksternal."""
    assert not (PROJECT_ROOT / "assets").exists()

    pygame.init()
    clear_asset_cache()
    try:
        for fn in (get_title_backdrop, get_arena_backdrop, get_map_backdrop):
            bg = fn(640, 360)
            assert bg.get_size() == (640, 360)

        stage = pygame.Surface((320, 320), pygame.SRCALPHA)
        draw_hero_actor(stage, (160, 160), 1.0, 0.5, lunge=0.4, overcharged=True)
        assert stage.get_bounding_rect(min_alpha=20).width > 80

        for eid in ENEMY_BUILDERS:
            enemy = get_enemy_by_id(eid)
            stage.fill((0, 0, 0, 0))
            draw_enemy_actor(
                stage,
                enemy,
                (160, 160),
                0.95,
                0.7,
                current_error=2.5,
                active_shield=enemy.shield_strength,
                ode_y=enemy.initial_y,
            )
            assert stage.get_bounding_rect(min_alpha=20).width > 70

            portrait = pygame.Surface((140, 140), pygame.SRCALPHA)
            draw_enemy_portrait(portrait, pygame.Rect(6, 6, 128, 128), enemy, 0.4)
            assert portrait.get_bounding_rect(min_alpha=20).width > 40
    finally:
        clear_asset_cache()
        pygame.quit()


def test_all_19_card_artworks_render_cleanly() -> None:
    """Setiap kartu dalam CARD_CATALOG memiliki ilustrasi vektor yang merender tanpa error."""
    pygame.init()
    try:
        surf = pygame.Surface((220, 120), pygame.SRCALPHA)
        rect = pygame.Rect(10, 10, 180, 80)
        for cid in CARD_CATALOG:
            surf.fill((0, 0, 0, 0))
            draw_card_artwork(surf, rect, cid, (0, 229, 255), anim_time=0.5)
            # Pastikan jendela ilustrasi terisi piksel non-hitam
            assert surf.get_at(rect.center).a > 0
    finally:
        pygame.quit()


def test_living_math_battlefield_and_vfx_across_all_enemy_types() -> None:
    """Memvalidasi Living Math Battlefield + Hero/Boss actors + VFX lintas semua tipe musuh."""
    pygame.init()
    try:
        canvas = MathCanvas(1174, 552)
        vfx = BattleVFXManager(1174, 552)
        tm = TurnManager(rng=random.Random(11))

        for eid, card_id in (
            ("quad_sentinel", "newton_raphson"),
            ("harmonic_resonator", "fourier_decompose"),
            ("ode_swarm", "rk4_step"),
            ("optimization_boss", "simulated_annealing"),
        ):
            enemy = get_enemy_by_id(eid)
            state = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
            tm.start_combat(state)
            state.hand = [create_card(card_id)]
            state.flops = 3

            prev_err, prev_sh, prev_blk = state.current_error, state.active_shield, state.block
            card = state.hand[0]
            ok, res, _ = tm.play_card(state, 0)
            assert ok is True and res is not None

            hero_pos, enemy_pos = canvas.get_actor_positions()
            vfx.trigger_card_vfx(card, res, state, hero_pos, enemy_pos, prev_err, prev_sh, prev_blk)
            assert len(vfx.particles) > 0 or len(vfx.beams) > 0
            assert len(vfx.floating_texts) > 0

            vfx.update(0.05)
            rendered = canvas.render(enemy=enemy, result=res, current_x=state.current_x, dt=0.05, state=state, vfx=vfx)
            assert rendered.get_size() == (1174, 552)

        # Uji VFX serangan musuh & SFX aman pada mode headless
        hero_pos, enemy_pos = canvas.get_actor_positions()
        vfx.trigger_enemy_attack_vfx(14.0, 6.0, 8, enemy_pos, hero_pos)
        vfx.update(0.1)
        sfx = SoundFX(enabled=True)
        sfx.play("attack")
        assert sfx.toggle_mute() is True
    finally:
        pygame.quit()


def test_experiment_config_presets_and_lab_overlay_ui() -> None:
    """Memvalidasi preset A vs B mengubah tepat parameter target & Lab Overlay merender bersih."""
    assert len(EXPERIMENT_PRESETS) >= 13

    enemy = get_enemy_by_id("harmonic_resonator")
    state_a = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
    cfg_a = get_experiment_preset("m2_fourier_a")
    apply_config_to_combat(cfg_a, state_a)
    f_card_a = next(c for c in state_a.draw_pile if c.method_key == "fourier_decompose")
    assert f_card_a.params["num_harmonics"] == 2

    state_b = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
    cfg_b = get_experiment_preset("m2_fourier_b")
    apply_config_to_combat(cfg_b, state_b)
    f_card_b = next(c for c in state_b.draw_pile if c.method_key == "fourier_decompose")
    assert f_card_b.params["num_harmonics"] == 4
    assert state_a.epsilon == pytest.approx(state_b.epsilon)

    pygame.init()
    try:
        for width, height in ((SCREEN_WIDTH, SCREEN_HEIGHT), (1280, 720)):
            screen = pygame.Surface((width, height))
            lab = ExperimentLabOverlay(width, height, config=ExperimentConfig())
            assert lab.visible is False

            # Buka lewat [L]
            assert lab.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_l)) == "consumed"
            assert lab.visible is True

            # Klik preset M5-B dan terapkan
            m5b_rect = lab._preset_rects["m5_part_b"]
            assert lab.handle_event(pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=m5b_rect.center)) == "consumed"
            lab.render(screen, m5b_rect.center)
            assert lab.handle_event(pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=lab.apply_button_rect.center)) == "apply"
            assert lab.visible is False
            assert lab.config.initial_partition_n == 8
    finally:
        pygame.quit()
