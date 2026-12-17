"""Pengujian unit layar utama (Title Screen), animasi grafik, modal Tentang, & navigasi."""

from __future__ import annotations

import math
import os

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

import main as game_main
from config import SCREEN_HEIGHT, SCREEN_WIDTH
from engine.combat.map_manager import StageMapManager
from ui.stage_map import StageMapUI
from ui.title_screen import AnimatedMathGraphBackground, TitleScreenUI


def test_animated_math_graph_background_advances_and_renders_cleanly() -> None:
    """Memastikan animasi grafik latar bergerak antartik waktu, finite, & tahan dt invalid."""
    pygame.init()
    try:
        screen_a = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
        screen_b = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
        bg = AnimatedMathGraphBackground(SCREEN_WIDTH, SCREEN_HEIGHT)

        bg.update(0.0)
        bg.render(screen_a)
        bytes_a = pygame.image.tobytes(screen_a, "RGB")

        for _ in range(5):
            bg.update(0.1)
        assert math.isclose(bg.time, 0.5, rel_tol=1e-6)

        bg.render(screen_b)
        bytes_b = pygame.image.tobytes(screen_b, "RGB")
        assert bytes_a != bytes_b

        metrics = bg.get_live_metrics()
        assert {"time", "x_n", "f_x", "df_x", "integral_area"} <= metrics.keys()
        assert all(math.isfinite(v) for v in metrics.values())

        # Guard terhadap dt invalid (NaN / Inf / negatif)
        prev_time = bg.time
        bg.update(float("nan"))
        bg.update(float("inf"))
        bg.update(-0.5)
        assert bg.time == prev_time
        bg.render(screen_b)
    finally:
        pygame.quit()


def test_title_screen_play_about_exit_and_modal_guards() -> None:
    """Memvalidasi klik/hotkey Play, About (termasuk blok klik tembus), & Exit."""
    pygame.init()
    try:
        for width, height in ((SCREEN_WIDTH, SCREEN_HEIGHT), (1280, 720)):
            screen = pygame.Surface((width, height))
            ui = TitleScreenUI(width, height)

            assert not ui.play_button_rect.colliderect(ui.about_button_rect)
            assert not ui.about_button_rect.colliderect(ui.exit_button_rect)

            ui.update((0, 0), 0.016)
            ui.render(screen, (0, 0))

            # Klik Mulai Bermain -> "play"
            act_play = ui.handle_event(
                pygame.event.Event(
                    pygame.MOUSEBUTTONDOWN, button=1, pos=ui.play_button_rect.center
                )
            )
            assert act_play == "play"

            # Klik Tentang Game -> membuka modal
            act_about = ui.handle_event(
                pygame.event.Event(
                    pygame.MOUSEBUTTONDOWN, button=1, pos=ui.about_button_rect.center
                )
            )
            assert act_about == ""
            assert ui.about_visible is True
            ui.update((0, 0), 0.016)
            ui.render(screen, (0, 0))

            # Klik di area play_button_rect saat modal Tentang terbuka wajib terblokir
            assert ui.about_modal_rect.collidepoint(ui.play_button_rect.center)
            act_blocked = ui.handle_event(
                pygame.event.Event(
                    pygame.MOUSEBUTTONDOWN, button=1, pos=ui.play_button_rect.center
                )
            )
            assert act_blocked == ""
            assert ui.about_visible is True

            # Tekan [Esc] saat modal terbuka hanya menutup modal, bukan keluar game
            act_esc_modal = ui.handle_event(
                pygame.event.Event(pygame.KEYDOWN, key=pygame.K_ESCAPE)
            )
            assert act_esc_modal == ""
            assert ui.about_visible is False

            # Buka kembali dengan [A] lalu tutup lewat tombol Tutup modal
            ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_a))
            assert ui.about_visible is True
            act_close_btn = ui.handle_event(
                pygame.event.Event(
                    pygame.MOUSEBUTTONDOWN, button=1, pos=ui.about_close_rect.center
                )
            )
            assert act_close_btn == ""
            assert ui.about_visible is False

            # Navigasi keyboard [DOWN] + [RETURN] serta klik Keluar
            ui._selected_index = 0
            ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_DOWN))
            assert ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_RETURN)) == ""
            assert ui.about_visible is True
            ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_ESCAPE))

            ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_DOWN))
            assert (
                ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_RETURN))
                == "exit"
            )
            assert (
                ui.handle_event(
                    pygame.event.Event(
                        pygame.MOUSEBUTTONDOWN, button=1, pos=ui.exit_button_rect.center
                    )
                )
                == "exit"
            )
            assert ui.handle_event(pygame.event.Event(pygame.KEYDOWN, key=pygame.K_ESCAPE)) == "exit"
    finally:
        pygame.quit()


def test_stage_map_menu_button_opens_title_without_overlap() -> None:
    """Memastikan tombol Menu Utama pada peta tidak tumpang tindih dan kembali ke Title."""
    pygame.init()
    try:
        mm = StageMapManager()
        for width, height in ((SCREEN_WIDTH, SCREEN_HEIGHT), (1280, 720)):
            screen = pygame.Surface((width, height))
            map_ui = StageMapUI(width, height)
            assert not map_ui.menu_button_rect.colliderect(map_ui.reset_button_rect)

            map_ui.render(screen, mm, (0, 0))
            action, node_id = map_ui.handle_event(
                pygame.event.Event(
                    pygame.MOUSEBUTTONDOWN,
                    button=1,
                    pos=map_ui.menu_button_rect.center,
                ),
                mm,
            )
            assert (action, node_id) == ("open_title", None)
    finally:
        pygame.quit()


def test_full_game_smoke_starts_at_title_and_flows_to_map_and_combat() -> None:
    """Smoke-run lengkap dari Layar Utama -> Modal Tentang -> Peta 5 Tahap -> Pertarungan."""
    game_main.run_game(smoke_frames=18)
