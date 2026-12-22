"""Titik masuk utama game Slay the Error: Numerical Descent (Arcane Grimoire RPG).

Menghubungkan layar utama Menara Konvergensi (TitleScreenUI), peta ekspedisi
5 tahap bergaya Slay the Spire (StageMapUI), Living Math Battlefield (MathCanvas
+ Hero/Boss + BattleVFXManager), CombatHUD, Tangan Kartu Grimoire (CardHandUI),
Mode Akademik [F1/Tab], Petunjuk [I], Lab Parameter [L], audio prosedural [S],
serta penskalaan jendela adaptif [F11] pada loop 60 FPS.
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
from engine.combat.experiment_config import (
    EXPERIMENT_PRESETS,
    ExperimentConfig,
    apply_config_to_combat,
    get_experiment_preset,
)
from engine.combat.map_manager import StageMapManager
from engine.combat.models import CardType, CombatState, Enemy, EnemyType
from engine.combat.turn_manager import TurnManager
from ui.assets import clear_asset_cache
from ui.card_hand import CardHandUI
from ui.combat_hud import CombatHUD
from ui.debug_formula_log import AcademicModeOverlay
from ui.experiment_lab import ExperimentLabOverlay
from ui.hint_popup import HintPopupOverlay
from ui.math_canvas import MathCanvas
from ui.sfx import SoundFX
from ui.stage_map import StageMapUI
from ui.title_screen import TitleScreenUI
from ui.vfx import BattleVFXManager


def _compute_viewport(win_w: int, win_h: int) -> pygame.Rect:
    """Menghitung area tampilan berasio 1600:920 terpusat di dalam jendela aktual."""
    if win_w <= 0 or win_h <= 0:
        return pygame.Rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)
    scale = min(win_w / SCREEN_WIDTH, win_h / SCREEN_HEIGHT)
    vw = max(1, int(round(SCREEN_WIDTH * scale)))
    vh = max(1, int(round(SCREEN_HEIGHT * scale)))
    vx = (win_w - vw) // 2
    vy = (win_h - vh) // 2
    return pygame.Rect(vx, vy, vw, vh)


def _map_window_to_logical(pos: tuple[int, int], viewport: pygame.Rect) -> tuple[int, int]:
    """Memetakan koordinat tetikus jendela aktual ke koordinat logis (1600x920)."""
    if viewport.width <= 0 or viewport.height <= 0:
        return pos
    lx = int(round((pos[0] - viewport.left) * (SCREEN_WIDTH / viewport.width)))
    ly = int(round((pos[1] - viewport.top) * (SCREEN_HEIGHT / viewport.height)))
    return (max(0, min(SCREEN_WIDTH - 1, lx)), max(0, min(SCREEN_HEIGHT - 1, ly)))


def _remap_event(event: pygame.event.Event, viewport: pygame.Rect) -> pygame.event.Event:
    """Membuat salinan event mouse dengan posisi yang telah dipetakan ke kanvas logis."""
    if hasattr(event, "pos") and event.type in (
        pygame.MOUSEMOTION,
        pygame.MOUSEBUTTONDOWN,
        pygame.MOUSEBUTTONUP,
    ):
        attrs = dict(event.dict)
        attrs["pos"] = _map_window_to_logical(event.pos, viewport)
        return pygame.event.Event(event.type, attrs)
    return event


def _initial_window_size(smoke_frames: int) -> tuple[int, int]:
    """Memilih ukuran jendela awal agar pas ~90% layar laptop tanpa pernah terpotong."""
    if smoke_frames > 0:
        return (SCREEN_WIDTH, SCREEN_HEIGHT)
    try:
        info = pygame.display.Info()
        dw, dh = int(info.current_w), int(info.current_h)
        if dw >= 640 and dh >= 480:
            max_w = int(dw * 0.90)
            max_h = int(dh * 0.88)
            scale = min(1.0, max_w / SCREEN_WIDTH, max_h / SCREEN_HEIGHT)
            return (
                max(800, int(round(SCREEN_WIDTH * scale))),
                max(460, int(round(SCREEN_HEIGHT * scale))),
            )
    except pygame.error:
        pass
    return (min(1280, SCREEN_WIDTH), min(736, SCREEN_HEIGHT))


def _start_encounter(
    enemy: Enemy,
    turn_manager: TurnManager,
    canvas: MathCanvas,
    initial_stability: int | None = None,
    *,
    exp_config: ExperimentConfig | None = None,
    vfx: BattleVFXManager | None = None,
) -> tuple[CombatState, str]:
    """Memulai pertarungan baru untuk Enemy terpilih, menerapkan konfigurasi Lab, & reset VFX."""
    deck = build_deck_for_enemy(enemy.enemy_type)
    state = CombatState.from_enemy(enemy, deck=deck)
    if initial_stability is not None:
        state.player_stability = max(1, min(state.max_stability, int(initial_stability)))
    if exp_config is not None:
        apply_config_to_combat(exp_config, state)
    turn_manager.start_combat(state)
    canvas.set_enemy(enemy)
    canvas.set_result(None)
    canvas.clear_shake()
    canvas.set_cursor_x(state.ode_t if enemy.enemy_type == EnemyType.ODE_GROWTH else state.current_x)
    if vfx is not None:
        vfx.clear()
    preset_tag = (
        f" [{exp_config.preset_name}]"
        if (exp_config is not None and not exp_config.is_default())
        else ""
    )
    return state, f"Pertarungan dimulai melawan {enemy.name}!{preset_tag}"


def _play_card_and_sync(
    turn_manager: TurnManager,
    state: CombatState,
    card_idx: int,
    canvas: MathCanvas,
    hud: CombatHUD,
    *,
    vfx: BattleVFXManager | None = None,
    sfx: SoundFX | None = None,
) -> str:
    """Memainkan kartu, menyinkronkan MathCanvas, memicu VFX sihir, SFX, flash & shake."""
    played_card = state.hand[card_idx] if 0 <= card_idx < len(state.hand) else None
    prev_hp = state.player_stability
    prev_error = state.current_error
    prev_shield = state.active_shield
    prev_block = state.block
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
        if vfx is not None and played_card is not None:
            hero_pos, enemy_pos = canvas.get_actor_positions()
            vfx.trigger_card_vfx(
                card=played_card,
                result=res,
                state=state,
                hero_pos=hero_pos,
                enemy_pos=enemy_pos,
                prev_error=prev_error,
                prev_shield=prev_shield,
                prev_block=prev_block,
            )
        if sfx is not None and played_card is not None:
            if res is not None and res.is_divergent:
                sfx.play("divergence")
            elif state.is_victory:
                sfx.play("victory")
            elif played_card.method_key == "newton_raphson":
                sfx.play("newton")
            elif played_card.method_key == "fourier_decompose":
                sfx.play("fourier")
            elif played_card.card_type == CardType.SKILL:
                sfx.play("shield")
            elif played_card.card_type == CardType.MODIFIER:
                sfx.play("modifier")
            else:
                sfx.play("attack")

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
    *,
    canvas: MathCanvas | None = None,
    vfx: BattleVFXManager | None = None,
    sfx: SoundFX | None = None,
) -> str | None:
    """Mengakhiri giliran pemain, memicu VFX serangan musuh, kilatan merah, & SFX."""
    prev_hp = state.player_stability
    summary = turn_manager.end_player_turn(state)
    if state.player_stability < prev_hp:
        hud.trigger_damage_flash(prev_hp - state.player_stability)
    if summary.get("skipped"):
        return None
    if vfx is not None and canvas is not None:
        hero_pos, enemy_pos = canvas.get_actor_positions()
        vfx.trigger_enemy_attack_vfx(
            damage=float(summary["raw_damage"]),
            blocked=float(summary["blocked"]),
            stability_lost=int(summary["stability_lost"]),
            enemy_pos=enemy_pos,
            hero_pos=hero_pos,
        )
    if sfx is not None:
        if state.is_defeat:
            sfx.play("defeat")
        elif int(summary["stability_lost"]) > 0:
            sfx.play("enemy_hit")
        else:
            sfx.play("shield")
    return (
        f"Giliran musuh: {summary['raw_damage']:.1f} dmg "
        f"(ditahan Blok {summary['blocked']:.1f}, "
        f"Stability -{summary['stability_lost']})."
    )


def run_game(
    smoke_frames: int = 0,
    seed: int | None = None,
    preset: str = "default",
) -> None:
    """Menjalankan loop utama 60 FPS dengan jendela adaptif dan VFX Arcane Grimoire RPG."""
    pygame.init()
    clear_asset_cache()
    try:
        win_w, win_h = _initial_window_size(smoke_frames)
        flags = 0 if smoke_frames > 0 else pygame.RESIZABLE
        display_screen = pygame.display.set_mode((win_w, win_h), flags)
        pygame.display.set_caption(WINDOW_TITLE)
        clock = pygame.time.Clock()
        is_fullscreen = False
        windowed_size = (win_w, win_h)

        # Kanvas logis tetap 1600x920 agar tata letak selalu konsisten & tajam
        screen = (
            display_screen
            if smoke_frames > 0
            else pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
        )
        viewport = _compute_viewport(*display_screen.get_size())

        exp_config = get_experiment_preset(preset) if preset in EXPERIMENT_PRESETS else ExperimentConfig()
        if seed is not None:
            exp_config.rng_seed = int(seed)

        def _make_rng() -> random.Random:
            if smoke_frames > 0:
                return random.Random(42)
            if exp_config.rng_seed is not None:
                return random.Random(exp_config.rng_seed)
            return random.Random()

        rng = _make_rng()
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
        vfx = BattleVFXManager(canvas_w, mid_h)
        sfx = SoundFX(enabled=(smoke_frames == 0))
        hud = CombatHUD(SCREEN_WIDTH, SCREEN_HEIGHT)
        card_hand = CardHandUI(pygame.Rect(margin_x, hand_y, SCREEN_WIDTH - 2 * margin_x, hand_h))
        academic_overlay = AcademicModeOverlay(SCREEN_WIDTH, SCREEN_HEIGHT)
        hint_popup = HintPopupOverlay(SCREEN_WIDTH, SCREEN_HEIGHT)
        lab_overlay = ExperimentLabOverlay(SCREEN_WIDTH, SCREEN_HEIGHT, config=exp_config)

        screen_mode = "TITLE"
        state: CombatState | None = None
        notification = ""
        node_completed_recorded = False
        victory_heal_note = ""

        frame_count = 0
        running = True

        while running:
            dt = clock.tick(FPS) / 1000.0
            raw_mouse = pygame.mouse.get_pos()
            mouse_pos = raw_mouse if smoke_frames > 0 else _map_window_to_logical(raw_mouse, viewport)

            for raw_event in pygame.event.get():
                if raw_event.type == pygame.QUIT:
                    running = False
                    continue

                if smoke_frames == 0 and raw_event.type == pygame.VIDEORESIZE and not is_fullscreen:
                    nw = max(640, int(raw_event.w))
                    nh = max(380, int(raw_event.h))
                    windowed_size = (nw, nh)
                    display_screen = pygame.display.set_mode((nw, nh), pygame.RESIZABLE)
                    viewport = _compute_viewport(*display_screen.get_size())
                    continue

                if raw_event.type == pygame.KEYDOWN:
                    if raw_event.key == pygame.K_F11 and smoke_frames == 0:
                        is_fullscreen = not is_fullscreen
                        if is_fullscreen:
                            display_screen = pygame.display.set_mode((0, 0), pygame.FULLSCREEN)
                        else:
                            display_screen = pygame.display.set_mode(windowed_size, pygame.RESIZABLE)
                        viewport = _compute_viewport(*display_screen.get_size())
                        continue
                    if raw_event.key == pygame.K_s and screen_mode != "TITLE":
                        muted = sfx.toggle_mute()
                        notification = "Audio efek dimatikan [S]." if muted else "Audio efek diaktifkan [S]."
                        continue

                event = raw_event if smoke_frames > 0 else _remap_event(raw_event, viewport)

                if screen_mode == "TITLE":
                    title_action = title_screen_ui.handle_event(event)
                    if title_action == "play":
                        sfx.play("click")
                        screen_mode = "MAP"
                    elif title_action == "exit":
                        running = False
                elif event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                    if lab_overlay.visible:
                        lab_overlay.close()
                    elif hint_popup.visible:
                        hint_popup.close()
                    elif academic_overlay.visible:
                        academic_overlay.visible = False
                    else:
                        running = False
                elif screen_mode == "MAP":
                    action, node_id = stage_map_ui.handle_event(event, map_manager)
                    if action == "open_title":
                        sfx.play("click")
                        screen_mode = "TITLE"
                    elif action == "reset_map":
                        sfx.play("click")
                        map_manager.reset_run()
                        state = None
                        node_completed_recorded = False
                        victory_heal_note = ""
                    elif action == "select_node" and node_id is not None:
                        sfx.play("click")
                        resuming_active = (
                            state is not None
                            and not (state.is_victory or state.is_defeat)
                            and map_manager.active_node_id == node_id
                        )
                        if resuming_active and state is not None:
                            hud.damage_flash.clear()
                            hint_popup.close()
                            lab_overlay.close()
                            notification = f"Melanjutkan pertarungan vs {state.enemy.name}."
                            screen_mode = "COMBAT"
                        else:
                            rng = _make_rng()
                            deck_manager = DeckManager(rng=rng)
                            turn_manager = TurnManager(deck_manager=deck_manager, rng=rng)
                            enemy = map_manager.select_node(node_id)
                            state, notification = _start_encounter(
                                enemy,
                                turn_manager,
                                canvas,
                                initial_stability=map_manager.player_stability,
                                exp_config=exp_config,
                                vfx=vfx,
                            )
                            hud.damage_flash.clear()
                            hint_popup.close()
                            lab_overlay.close()
                            node_completed_recorded = False
                            victory_heal_note = ""
                            screen_mode = "COMBAT"
                elif state is not None:
                    lab_act = lab_overlay.handle_event(event)
                    if lab_act == "apply":
                        sfx.play("click")
                        exp_config = lab_overlay.config.clone()
                        rng = _make_rng()
                        deck_manager = DeckManager(rng=rng)
                        turn_manager = TurnManager(deck_manager=deck_manager, rng=rng)
                        active_enemy = get_enemy_by_id(state.enemy.enemy_id)
                        state, notification = _start_encounter(
                            active_enemy,
                            turn_manager,
                            canvas,
                            initial_stability=map_manager.player_stability,
                            exp_config=exp_config,
                            vfx=vfx,
                        )
                        hud.damage_flash.clear()
                        hint_popup.close()
                        node_completed_recorded = False
                        victory_heal_note = ""
                        continue
                    if lab_act == "consumed":
                        continue

                    if hint_popup.handle_event(event):
                        continue
                    if academic_overlay.handle_event(event):
                        continue

                    hud_action = hud.handle_event(event, state)
                    if hud_action == "toggle_hint":
                        sfx.play("click")
                        hint_popup.toggle()
                        continue
                    if hud_action == "toggle_lab":
                        sfx.play("click")
                        lab_overlay.toggle()
                        continue
                    if hud_action == "end_turn":
                        turn_msg = _end_turn_and_sync(
                            turn_manager, state, hud, canvas=canvas, vfx=vfx, sfx=sfx
                        )
                        if turn_msg is not None:
                            notification = turn_msg
                        continue
                    if hud_action == "reset_combat":
                        sfx.play("click")
                        rng = _make_rng()
                        deck_manager = DeckManager(rng=rng)
                        turn_manager = TurnManager(deck_manager=deck_manager, rng=rng)
                        active_enemy = get_enemy_by_id(state.enemy.enemy_id)
                        state, notification = _start_encounter(
                            active_enemy,
                            turn_manager,
                            canvas,
                            initial_stability=map_manager.player_stability,
                            exp_config=exp_config,
                            vfx=vfx,
                        )
                        hud.damage_flash.clear()
                        hint_popup.close()
                        node_completed_recorded = False
                        victory_heal_note = ""
                        continue
                    if hud_action == "open_map":
                        sfx.play("click")
                        if state.is_defeat:
                            map_manager.reset_run()
                        hud.damage_flash.clear()
                        canvas.clear_shake()
                        vfx.clear()
                        hint_popup.close()
                        lab_overlay.close()
                        screen_mode = "MAP"
                        continue

                    if not hint_popup.visible and not lab_overlay.visible:
                        card_idx = card_hand.handle_event(event, state)
                        if card_idx is not None:
                            notification = _play_card_and_sync(
                                turn_manager, state, card_idx, canvas, hud, vfx=vfx, sfx=sfx
                            )

            # Otomatisasi aksi pada mode smoke-test untuk memverifikasi alur penuh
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
                        exp_config=exp_config,
                        vfx=vfx,
                    )
                    screen_mode = "COMBAT"
                elif screen_mode == "COMBAT" and state is not None:
                    if frame_count in (4, 7, 15) and not (state.is_victory or state.is_defeat):
                        for idx, card in enumerate(state.hand):
                            allowed, _ = turn_manager.can_play_card(state, card)
                            if allowed:
                                notification = _play_card_and_sync(
                                    turn_manager, state, idx, canvas, hud, vfx=vfx, sfx=sfx
                                )
                                break
                    elif frame_count == 6:
                        academic_overlay.toggle()
                    elif frame_count == 8:
                        hint_popup.open()
                    elif frame_count == 10 and not (state.is_victory or state.is_defeat):
                        turn_msg = _end_turn_and_sync(
                            turn_manager, state, hud, canvas=canvas, vfx=vfx, sfx=sfx
                        )
                        if turn_msg is not None:
                            notification = turn_msg
                    elif frame_count == 11:
                        hint_popup.close()
                    elif frame_count == 13 and smoke_frames >= 15:
                        academic_overlay.visible = False
                        screen_mode = "MAP"
                elif frame_count == 14 and smoke_frames >= 15:
                    boss = get_enemy_by_id("optimization_boss")
                    state, notification = _start_encounter(
                        boss, turn_manager, canvas, exp_config=exp_config, vfx=vfx
                    )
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
                vfx.update(dt)

                screen.fill(BG_DEEP)
                cursor_val = (
                    state.ode_t if state.enemy.enemy_type == EnemyType.ODE_GROWTH else state.current_x
                )
                canvas_surface = canvas.render(
                    enemy=state.enemy,
                    result=state.last_result,
                    current_x=cursor_val,
                    dt=dt,
                    state=state,
                    vfx=vfx,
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
                    preset_label=exp_config.preset_name,
                )
                academic_overlay.render(screen, state, mouse_pos)
                if not (state.is_victory or state.is_defeat) and not hint_popup.visible and not lab_overlay.visible:
                    card_hand.render_tooltip(screen, state)
                hint_popup.render(screen, state, mouse_pos)
                lab_overlay.render(screen, mouse_pos)

            # Presentasi kanvas logis ke jendela aktual secara halus & proporsional
            if smoke_frames == 0:
                if display_screen.get_size() == (SCREEN_WIDTH, SCREEN_HEIGHT):
                    display_screen.blit(screen, (0, 0))
                else:
                    display_screen.fill(BG_DEEP)
                    scaled = pygame.transform.smoothscale(screen, viewport.size)
                    display_screen.blit(scaled, viewport.topleft)

            pygame.display.flip()
            frame_count += 1
            if smoke_frames > 0 and frame_count >= smoke_frames:
                running = False
    finally:
        clear_asset_cache()
        pygame.quit()


# Alias kompatibilitas untuk pengujian smoke-run dari Fase 2
run_preview = run_game


def main() -> None:
    """Parser argumen CLI untuk game penuh, percobaan deterministik, atau smoke-test."""
    parser = argparse.ArgumentParser(description=WINDOW_TITLE)
    parser.add_argument(
        "--smoke-frames",
        type=int,
        default=0,
        help="Jumlah frame untuk uji smoke otomatis (0 = permainan interaktif penuh).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=None,
        help="RNG seed deterministik untuk mengulang percobaan secara identik.",
    )
    parser.add_argument(
        "--preset",
        type=str,
        default="default",
        choices=sorted(EXPERIMENT_PRESETS.keys()),
        help="Preset konfigurasi percobaan (Konfigurasi A vs B) untuk 6 modul numerik.",
    )
    args = parser.parse_args()
    run_game(smoke_frames=max(0, args.smoke_frames), seed=args.seed, preset=args.preset)


if __name__ == "__main__":
    main()
