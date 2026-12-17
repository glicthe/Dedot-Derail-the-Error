"""Titik masuk utama game Slay the Error: Numerical Descent.

Menghubungkan layar utama (TitleScreenUI) dengan animasi grafik real-time,
peta ekspedisi 5 tahap bergaya Slay the Spire (StageMapManager & StageMapUI),
CombatState, DeckManager, TurnManager, seluruh solver numerik murni,
MathCanvas (dengan efek getar), CombatHUD (dengan flash damage),
CardHandUI, Mode Akademik [F1/Tab], dan pop-up Petunjuk [I] pada loop 60 FPS.
"""

from __future__ import annotations

import argparse
import math
import random

import pygame

from config import BG_DEEP, FPS, SCREEN_HEIGHT, SCREEN_WIDTH, WINDOW_TITLE
from data.cards import build_deck_for_enemy
from data.enemies import get_enemy_by_id
from engine.combat.deck_manager import DeckManager
from engine.combat.map_manager import StageMapManager
from engine.combat.models import CardType, CombatState, Enemy, EnemyType
from engine.combat.turn_manager import TurnManager
from ui.card_hand import CardHandUI
from ui.combat_hud import CombatHUD
from ui.debug_formula_log import AcademicModeOverlay
from ui.hint_popup import HintPopupOverlay
from ui.math_canvas import MathCanvas
from ui.stage_map import StageMapUI
from ui.title_screen import TitleScreenUI


def _start_encounter(
    enemy: Enemy,
    turn_manager: TurnManager,
    canvas: MathCanvas,
    initial_stability: int | None = None,
) -> tuple[CombatState, str]:
    """Memulai pertarungan baru untuk Enemy terpilih dan memperbarui MathCanvas."""
    deck = build_deck_for_enemy(enemy.enemy_type)
    state = CombatState.from_enemy(enemy, deck=deck)
    if initial_stability is not None:
        state.player_stability = max(1, min(state.max_stability, int(initial_stability)))
    turn_manager.start_combat(state)
    canvas.set_enemy(enemy)
    canvas.set_result(None)
    canvas.clear_shake()
    canvas.set_cursor_x(state.ode_t if enemy.enemy_type == EnemyType.ODE_GROWTH else state.current_x)
    return state, f"Pertarungan dimulai melawan {enemy.name}!"


def _play_card_and_sync(
    turn_manager: TurnManager,
    state: CombatState,
    card_idx: int,
    canvas: MathCanvas,
    hud: CombatHUD,
) -> str:
    """Memainkan kartu, menyinkronkan MathCanvas, serta memicu flash/shake saat relevan."""
    played_card = state.hand[card_idx] if 0 <= card_idx < len(state.hand) else None
    prev_hp = state.player_stability
    prev_error = state.current_error
    prev_shield = state.active_shield
    was_doubled = state.next_attack_multiplier > 1.0

    ok, res, msg = turn_manager.play_card(state, card_idx)
    if state.player_stability < prev_hp:
        hud.trigger_damage_flash(prev_hp - state.player_stability)
    if res is not None:
        canvas.set_result(res)
    if ok:
        canvas.set_cursor_x(
            state.ode_t if state.enemy.enemy_type == EnemyType.ODE_GROWTH else state.current_x
        )
        if res is not None and not res.guard_triggered:
            error_reduced = math.isfinite(prev_error) and state.current_error < prev_error
            shield_hit = state.active_shield < prev_shield
            is_attack = played_card is not None and played_card.card_type == CardType.ATTACK
            if is_attack or shield_hit or error_reduced:
                heavy_method = played_card is not None and played_card.method_key in (
                    "newton_raphson",
                    "rk4_ode",
                    "fourier_decompose",
                )
                intensity = 1.45 if (state.is_victory or was_doubled or heavy_method) else 1.0
                canvas.trigger_shake(intensity)
    return msg


def _end_turn_and_sync(
    turn_manager: TurnManager,
    state: CombatState,
    hud: CombatHUD,
) -> str | None:
    """Mengakhiri giliran pemain, memicu kilatan merah jika Stability berkurang."""
    prev_hp = state.player_stability
    summary = turn_manager.end_player_turn(state)
    if state.player_stability < prev_hp:
        hud.trigger_damage_flash(prev_hp - state.player_stability)
    if summary.get("skipped"):
        return None
    return (
        f"Giliran musuh: {summary['raw_damage']:.1f} dmg "
        f"(ditahan Blok {summary['blocked']:.1f}, "
        f"Stability -{summary['stability_lost']})."
    )


def run_game(smoke_frames: int = 0) -> None:
    """Menjalankan loop utama peta 5 tahap dan pertarungan dek-builder 60 FPS."""
    pygame.init()
    try:
        screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
        pygame.display.set_caption(WINDOW_TITLE)
        clock = pygame.time.Clock()

        rng = random.Random(42) if smoke_frames > 0 else random.Random()
        deck_manager = DeckManager(rng=rng)
        turn_manager = TurnManager(deck_manager=deck_manager, rng=rng)
        map_manager = StageMapManager()

        is_large = SCREEN_WIDTH >= 1450 and SCREEN_HEIGHT >= 800
        top_h = 76 if is_large else 64
        margin_x = 18 if is_large else 16
        mid_y = top_h + (12 if is_large else 10)
        mid_h = 552 if is_large else 426
        right_w = 372 if is_large else 296
        canvas_w = SCREEN_WIDTH - right_w - (3 * margin_x)
        hand_y = mid_y + mid_h + (10 if is_large else 8)
        hand_h = SCREEN_HEIGHT - hand_y - (14 if is_large else 8)

        title_screen_ui = TitleScreenUI(SCREEN_WIDTH, SCREEN_HEIGHT)
        stage_map_ui = StageMapUI(SCREEN_WIDTH, SCREEN_HEIGHT)
        canvas = MathCanvas(canvas_w, mid_h)
        hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)
        card_hand = CardHandUI(pygame.Rect(margin_x, hand_y, SCREEN_WIDTH - 2 * margin_x, hand_h))
        academic_overlay = AcademicModeOverlay(SCREEN_WIDTH, SCREEN_HEIGHT)
        hint_popup = HintPopupOverlay(SCREEN_WIDTH, SCREEN_HEIGHT)

        screen_mode = "TITLE"
        state: CombatState | None = None
        notification = ""
        node_completed_recorded = False
        victory_heal_note = ""

        frame_count = 0
        running = True

        while running:
            dt = clock.tick(FPS) / 1000.0
            mouse_pos = pygame.mouse.get_pos()

            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    running = False
                elif screen_mode == "TITLE":
                    title_action = title_screen_ui.handle_event(event)
                    if title_action == "play":
                        screen_mode = "MAP"
                    elif title_action == "exit":
                        running = False
                elif event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                    running = False
                elif screen_mode == "MAP":
                    action, node_id = stage_map_ui.handle_event(event, map_manager)
                    if action == "open_title":
                        screen_mode = "TITLE"
                    elif action == "reset_map":
                        map_manager.reset_run()
                        state = None
                        node_completed_recorded = False
                        victory_heal_note = ""
                    elif action == "select_node" and node_id is not None:
                        resuming_active = (
                            state is not None
                            and not (state.is_victory or state.is_defeat)
                            and map_manager.active_node_id == node_id
                        )
                        if resuming_active and state is not None:
                            hud.damage_flash.clear()
                            hint_popup.close()
                            notification = (
                                f"Melanjutkan pertarungan vs {state.enemy.name}."
                            )
                            screen_mode = "COMBAT"
                        else:
                            enemy = map_manager.select_node(node_id)
                            state, notification = _start_encounter(
                                enemy,
                                turn_manager,
                                canvas,
                                initial_stability=map_manager.player_stability,
                            )
                            hud.damage_flash.clear()
                            hint_popup.close()
                            node_completed_recorded = False
                            victory_heal_note = ""
                            screen_mode = "COMBAT"
                elif state is not None:
                    if hint_popup.handle_event(event):
                        continue
                    if academic_overlay.handle_event(event):
                        continue

                    hud_action = hud.handle_event(event, state)
                    if hud_action == "toggle_hint":
                        hint_popup.toggle()
                        continue
                    if hud_action == "end_turn":
                        turn_msg = _end_turn_and_sync(turn_manager, state, hud)
                        if turn_msg is not None:
                            notification = turn_msg
                        continue
                    if hud_action == "reset_combat":
                        active_enemy = get_enemy_by_id(state.enemy.enemy_id)
                        state, notification = _start_encounter(
                            active_enemy,
                            turn_manager,
                            canvas,
                            initial_stability=map_manager.player_stability,
                        )
                        hud.damage_flash.clear()
                        hint_popup.close()
                        node_completed_recorded = False
                        victory_heal_note = ""
                        continue
                    if hud_action == "open_map":
                        if state.is_defeat:
                            map_manager.reset_run()
                        hud.damage_flash.clear()
                        canvas.clear_shake()
                        hint_popup.close()
                        screen_mode = "MAP"
                        continue

                    if not hint_popup.visible:
                        card_idx = card_hand.handle_event(event, state)
                        if card_idx is not None:
                            notification = _play_card_and_sync(
                                turn_manager, state, card_idx, canvas, hud
                            )

            # Otomatisasi aksi pada mode smoke-test untuk memverifikasi alur Layar Utama <-> Peta <-> Pertarungan
            if smoke_frames > 0:
                if frame_count == 1 and screen_mode == "TITLE":
                    title_screen_ui.open_about()
                elif frame_count == 2 and screen_mode == "TITLE":
                    title_screen_ui.close_about()
                    screen_mode = "MAP"
                elif frame_count == 3 and screen_mode == "MAP":
                    first_id = map_manager.get_selectable_node_ids()[0]
                    enemy = map_manager.select_node(first_id)
                    state, notification = _start_encounter(
                        enemy,
                        turn_manager,
                        canvas,
                        initial_stability=map_manager.player_stability,
                    )
                    screen_mode = "COMBAT"
                elif screen_mode == "COMBAT" and state is not None:
                    if frame_count in (4, 7, 15) and not (state.is_victory or state.is_defeat):
                        for idx, card in enumerate(state.hand):
                            allowed, _ = turn_manager.can_play_card(state, card)
                            if allowed:
                                notification = _play_card_and_sync(
                                    turn_manager, state, idx, canvas, hud
                                )
                                break
                    elif frame_count == 6:
                        academic_overlay.toggle()
                    elif frame_count == 8:
                        hint_popup.open()
                    elif frame_count == 10 and not (state.is_victory or state.is_defeat):
                        turn_msg = _end_turn_and_sync(turn_manager, state, hud)
                        if turn_msg is not None:
                            notification = turn_msg
                    elif frame_count == 11:
                        hint_popup.close()
                    elif frame_count == 13 and smoke_frames >= 15:
                        academic_overlay.visible = False
                        screen_mode = "MAP"
                elif frame_count == 14 and smoke_frames >= 15:
                    boss = get_enemy_by_id("optimization_boss")
                    state, notification = _start_encounter(boss, turn_manager, canvas)
                    screen_mode = "COMBAT"

            if screen_mode == "TITLE":
                title_screen_ui.update(mouse_pos, dt)
                title_screen_ui.render(screen, mouse_pos)
            elif screen_mode == "MAP":
                stage_map_ui.update(mouse_pos, map_manager, dt)
                stage_map_ui.render(screen, map_manager, mouse_pos)
            elif state is not None:
                if state.is_victory and not node_completed_recorded:
                    comp = map_manager.complete_active_node(state.player_stability)
                    node_completed_recorded = True
                    if not comp.get("skipped"):
                        if comp["is_run_victory"]:
                            victory_heal_note = "Seluruh 5 Tahap & Boss Optimasi Berhasil Ditaklukkan!"
                        else:
                            victory_heal_note = (
                                f"Kalibrasi Sistem: +{comp['healed']} Stability "
                                f"(Total {comp['new_stability']}/{map_manager.max_stability})"
                            )

                card_hand.update(mouse_pos, state, dt)
                hud.update(dt)

                screen.fill(BG_DEEP)
                cursor_val = (
                    state.ode_t if state.enemy.enemy_type == EnemyType.ODE_GROWTH else state.current_x
                )
                canvas_surface = canvas.render(
                    enemy=state.enemy,
                    result=state.last_result,
                    current_x=cursor_val,
                    dt=dt,
                )
                shake_x, shake_y = canvas.get_shake_offset()
                screen.blit(canvas_surface, (margin_x + shake_x, mid_y + shake_y))
                card_hand.render(screen, state, draw_tooltip=False)

                hud.render(
                    screen,
                    state,
                    mouse_pos,
                    notification=notification,
                    stage_label=map_manager.get_stage_label(),
                    heal_note=victory_heal_note,
                )
                academic_overlay.render(screen, state, mouse_pos)
                if not (state.is_victory or state.is_defeat) and not hint_popup.visible:
                    card_hand.render_tooltip(screen, state)
                hint_popup.render(screen, state, mouse_pos)

            pygame.display.flip()
            frame_count += 1
            if smoke_frames > 0 and frame_count >= smoke_frames:
                running = False
    finally:
        pygame.quit()


# Alias kompatibilitas untuk pengujian smoke-run dari Fase 2
run_preview = run_game


def main() -> None:
    """Parser argumen CLI untuk menjalankan game penuh atau smoke-test otomatis."""
    parser = argparse.ArgumentParser(description=WINDOW_TITLE)
    parser.add_argument(
        "--smoke-frames",
        type=int,
        default=0,
        help="Jumlah frame untuk uji smoke otomatis (0 = permainan interaktif penuh).",
    )
    args = parser.parse_args()
    run_game(smoke_frames=max(0, args.smoke_frames))


if __name__ == "__main__":
    main()
