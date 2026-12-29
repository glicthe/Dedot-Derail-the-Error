"""Server HTTP/JSON lokal murni Python untuk menghubungkan Frontend Storybook 2.5D ke Engine Numerik.

Menggunakan pustaka standar Python (http.server) tanpa ketergantungan tambahan
dan tanpa import Pygame. Seluruh perhitungan numerik dieksekusi langsung oleh
engine/numerical/ dan engine/combat/ yang teruji oleh pytest.
"""

from __future__ import annotations

import gzip
import json
import math
import mimetypes
import random
import sys
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from data.cards import build_deck_for_enemy
from data.enemies import get_enemy_by_id
from engine.combat.deck_manager import DeckManager
from engine.combat.experiment_config import (
    EXPERIMENT_PRESETS,
    ExperimentConfig,
    apply_config_to_combat,
    get_experiment_preset,
)
from engine.combat.card_preview import (
    build_concept_insight,
    build_hand_previews,
    compute_flat_zones,
)
from engine.combat.hint_advisor import generate_combat_hint
from engine.combat.map_manager import MapNode, StageMapManager
from engine.combat.models import Card, CombatState, Enemy, EnemyType, NumericalResult
from engine.combat.turn_manager import TurnManager
from engine.persistence import (
    DEFAULT_MAX_SLOTS,
    InvalidSlotError,
    SaveDataCorruptError,
    SaveRepository,
    SaveSlotNotFoundError,
    SaveSlotSummary,
    SaveStatus,
    deserialize_combat_state,
)

# Pastikan MIME type aset web konsisten di seluruh mesin Windows
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")

PROJECT_ROOT = (
    Path(getattr(sys, "_MEIPASS"))
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS")
    else Path(__file__).resolve().parent
)
WEB_DIST_DIR = PROJECT_ROOT / "web" / "dist"


def _safe_num(val: Any) -> float | None:
    """Mengonversi bilangan ke float aman JSON (NaN/Inf -> None agar JSON selalu valid)."""
    if val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def _sanitize_json(obj: Any) -> Any:
    """Membersihkan struktur bersarang dari NaN/Inf agar serialisasi JSON 100% valid."""
    if isinstance(obj, bool) or obj is None or isinstance(obj, (int, str)):
        return obj
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else None
    if isinstance(obj, dict):
        return {str(k): _sanitize_json(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_sanitize_json(v) for v in obj]
    return str(obj)


def _sample_curve(enemy: Enemy, count: int = 160) -> list[list[list[float]]]:
    """Mengambil sampel kurva f(x) pada domain musuh dan memisah segmen asimtot."""
    x_min, x_max = enemy.x_domain
    y_min, y_max = enemy.y_domain
    y_span = max(1e-6, y_max - y_min)
    soft_lo, soft_hi = y_min - 3.5 * y_span, y_max + 3.5 * y_span
    jump_lim = 3.5 * y_span

    segments: list[list[list[float]]] = []
    cur: list[list[float]] = []
    prev_y: float | None = None
    for i in range(max(2, count)):
        x = x_min + (x_max - x_min) * (i / max(1, count - 1))
        try:
            y = float(enemy.func(x))
        except (ZeroDivisionError, OverflowError, ValueError, TypeError):
            y = float("nan")
        if not math.isfinite(y):
            if len(cur) >= 2:
                segments.append(cur)
            cur = []
            prev_y = None
            continue
        if prev_y is not None and abs(y - prev_y) > jump_lim:
            if len(cur) >= 2:
                segments.append(cur)
            cur = []
        clamped = max(soft_lo, min(soft_hi, y))
        cur.append([round(x, 5), round(clamped, 5)])
        prev_y = y
    if len(cur) >= 2:
        segments.append(cur)
    return segments


def _sample_slope_field(enemy: Enemy) -> list[list[float]]:
    """Menghasilkan sampel medan kemiringan [t, y, slope] untuk musuh PDB."""
    if enemy.enemy_type != EnemyType.ODE_GROWTH or enemy.ode_func is None:
        return []
    x0, x1 = enemy.x_domain
    y0, y1 = enemy.y_domain
    vectors: list[list[float]] = []
    cols, rows = 9, 6
    for ix in range(cols):
        wt = x0 + (x1 - x0) * ((ix + 0.5) / cols)
        for iy in range(rows):
            wy = y0 + (y1 - y0) * ((iy + 0.5) / rows)
            try:
                sl = float(enemy.ode_func(wt, wy))
            except (ZeroDivisionError, OverflowError, ValueError, TypeError):
                continue
            if math.isfinite(sl):
                vectors.append([round(wt, 4), round(wy, 4), round(sl, 4)])
    return vectors


def _serialize_card(
    card: Card,
    index: int = -1,
    *,
    can_play: bool = True,
    reason: str = "",
    preview: dict[str, Any] | None = None,
) -> dict[str, Any]:
    return {
        "index": index,
        "card_id": card.card_id,
        "name": card.name,
        "card_type": card.card_type.value,
        "module": card.module.value,
        "flops_cost": card.flops_cost,
        "description": card.description,
        "method_key": card.method_key,
        "params": _sanitize_json(card.params),
        "unplayable": card.unplayable,
        "can_play": can_play,
        "blocked_reason": reason,
        "preview": _sanitize_json(preview),
    }


def _serialize_result(res: NumericalResult | None) -> dict[str, Any] | None:
    if res is None:
        return None
    return _sanitize_json(
        {
            "next_x": _safe_num(res.next_x),
            "current_error": _safe_num(res.current_error),
            "is_divergent": res.is_divergent,
            "steps_log": list(res.steps_log),
            "visual_points": [[_safe_num(px), _safe_num(py)] for px, py in res.visual_points],
            "method_name": res.method_name,
            "formula_display": res.formula_display,
            "computed_value": _safe_num(res.computed_value),
            "block_area": _safe_num(res.block_area),
            "gradient": _safe_num(res.gradient),
            "is_converged": res.is_converged,
            "stability_penalty": res.stability_penalty,
            "status_cards_to_add": list(res.status_cards_to_add),
            "guard_triggered": res.guard_triggered,
            "guard_reason": res.guard_reason,
            "visual_geometry": res.visual_geometry,
            "metadata": res.metadata,
        }
    )


def _serialize_enemy(enemy: Enemy) -> dict[str, Any]:
    return _sanitize_json(
        {
            "enemy_id": enemy.enemy_id,
            "name": enemy.name,
            "description": enemy.description,
            "enemy_type": enemy.enemy_type.value,
            "formula_str": enemy.formula_str,
            "target_x": _safe_num(enemy.target_x),
            "target_value": _safe_num(enemy.target_value),
            "epsilon": _safe_num(enemy.epsilon),
            "x_domain": [enemy.x_domain[0], enemy.x_domain[1]],
            "y_domain": [enemy.y_domain[0], enemy.y_domain[1]],
            "initial_x": _safe_num(enemy.initial_x),
            "initial_t": _safe_num(enemy.initial_t),
            "initial_y": _safe_num(enemy.initial_y),
            "shield_strength": _safe_num(enemy.shield_strength),
            "shield_wave_harmonics": enemy.shield_wave_harmonics,
            "local_minima": [list(pt) for pt in enemy.local_minima],
            "global_minimum": list(enemy.global_minimum) if enemy.global_minimum else None,
            "is_boss": enemy.is_boss,
            "is_elite": "ELITE" in enemy.name.upper(),
            "curve_segments": _sample_curve(enemy),
            "slope_field": _sample_slope_field(enemy),
            "flat_zones": compute_flat_zones(enemy),
        }
    )


def _serialize_config(cfg: ExperimentConfig) -> dict[str, Any]:
    return {
        "preset_id": cfg.preset_id,
        "preset_name": cfg.preset_name,
        "description": cfg.description,
        "is_default": cfg.is_default(),
        "rng_seed": cfg.rng_seed,
        "fourier_harmonics": cfg.fourier_harmonics,
        "taylor_anchor": cfg.taylor_anchor,
        "epsilon": cfg.epsilon,
        "initial_partition_n": cfg.initial_partition_n,
        "derivative_h": cfg.derivative_h,
        "ode_euler_h": cfg.ode_euler_h,
        "ode_rk4_h": cfg.ode_rk4_h,
        "initial_alpha": cfg.initial_alpha,
        "sa_temperature": cfg.sa_temperature,
    }


class GameSession:
    """Pengelola sesi permainan sisi server yang membungkus StageMapManager & TurnManager."""

    def __init__(
        self,
        *,
        seed: int | None = None,
        preset: str = "default",
        db_path: Path | str | None = None,
        max_slots: int | None = DEFAULT_MAX_SLOTS,
    ) -> None:
        self._lock = threading.Lock()
        self.exp_config: ExperimentConfig = (
            get_experiment_preset(preset) if preset in EXPERIMENT_PRESETS else ExperimentConfig()
        )
        if seed is not None:
            self.exp_config.rng_seed = int(seed)

        self.save_repo = SaveRepository(db_path=db_path, max_slots=max_slots)
        self.active_slot_id: int | None = None
        self.active_save_summary: SaveSlotSummary | None = None
        self.cloud_fog_enabled: bool = True

        self.map_manager = StageMapManager()
        self.turn_manager = self._build_turn_manager()
        self.state: CombatState | None = None
        self.notification: str = ""
        self.concept_insight: str = ""
        self.victory_heal_note: str = ""
        self._node_completed_recorded: bool = False
        self._enemy_preview_cache: dict[str, dict[str, Any]] = {}

    def _autosave_locked(self) -> None:
        """Menyimpan progres ke slot aktif secara otomatis saat berada di dalam petualangan."""
        if self.active_slot_id is None:
            return
        if self.state is not None and self.state.is_defeat:
            # Aturan roguelike: begitu kalah (Stability = 0), progres slot di-reset ke W1.
            rec = self.save_repo.mark_roguelike_defeat(
                self.active_slot_id,
                self.exp_config,
                cloud_fog_enabled=self.cloud_fog_enabled,
            )
            self.map_manager.reset_run()
            self.active_save_summary = rec.summary
            return

        rec = self.save_repo.upsert_slot(
            slot_id=self.active_slot_id,
            map_manager=self.map_manager,
            exp_config=self.exp_config,
            combat_state=self.state,
            cloud_fog_enabled=self.cloud_fog_enabled,
        )
        self.active_save_summary = rec.summary

    def _build_turn_manager(self) -> TurnManager:
        rng = (
            random.Random(self.exp_config.rng_seed)
            if self.exp_config.rng_seed is not None
            else random.Random()
        )
        return TurnManager(deck_manager=DeckManager(rng=rng), rng=rng)

    def _get_enemy_brief(self, enemy_id: str) -> dict[str, Any]:
        if enemy_id not in self._enemy_preview_cache:
            e = get_enemy_by_id(enemy_id)
            self._enemy_preview_cache[enemy_id] = {
                "enemy_id": e.enemy_id,
                "name": e.name,
                "description": e.description,
                "enemy_type": e.enemy_type.value,
                "formula_str": e.formula_str,
                "epsilon": e.epsilon,
                "is_boss": e.is_boss,
                "is_elite": "ELITE" in e.name.upper(),
            }
        return self._enemy_preview_cache[enemy_id]

    def get_map_payload(self) -> dict[str, Any]:
        mm = self.map_manager
        selectable = mm.get_selectable_node_ids()
        nodes_out: list[dict[str, Any]] = []
        for stage in range(1, mm.total_stages + 1):
            for node in mm.nodes_by_stage(stage):
                nodes_out.append(self._serialize_node(node, selectable))
        return {
            "total_stages": mm.total_stages,
            "current_stage": mm.current_stage,
            "player_stability": mm.player_stability,
            "max_stability": mm.max_stability,
            "active_node_id": mm.active_node_id,
            "last_cleared_node_id": mm.last_cleared_node_id,
            "cleared_node_ids": sorted(mm.cleared_node_ids),
            "selectable_node_ids": selectable,
            "visited_path": list(mm.visited_path),
            "is_run_victory": mm.is_run_victory,
            "nodes": nodes_out,
        }

    def _serialize_node(self, node: MapNode, selectable: list[str]) -> dict[str, Any]:
        mm = self.map_manager
        return {
            "node_id": node.node_id,
            "stage": node.stage,
            "lane": node.lane,
            "enemy_id": node.enemy_id,
            "title": node.title,
            "module_tag": node.module_tag,
            "node_type": node.node_type,
            "next_nodes": list(node.next_nodes),
            "norm_x": node.norm_x,
            "norm_y": node.norm_y,
            "selectable": node.node_id in selectable,
            "cleared": mm.is_node_cleared(node.node_id),
            "skipped": mm.is_node_skipped(node.node_id),
            "enemy": self._get_enemy_brief(node.enemy_id),
        }

    def get_combat_payload(self) -> dict[str, Any] | None:
        st = self.state
        if st is None:
            return None
        previews = build_hand_previews(st)
        hand_out = []
        for idx, card in enumerate(st.hand):
            ok, reason = self.turn_manager.can_play_card(st, card)
            preview_dict = previews[idx].to_dict() if idx < len(previews) else None
            hand_out.append(
                _serialize_card(
                    card,
                    index=idx,
                    can_play=ok,
                    reason=reason,
                    preview=preview_dict,
                )
            )

        cursor_x = st.ode_t if st.enemy.enemy_type == EnemyType.ODE_GROWTH else st.current_x
        try:
            cursor_y = st.ode_y if st.enemy.enemy_type == EnemyType.ODE_GROWTH else float(st.enemy.func(cursor_x))
        except (ZeroDivisionError, OverflowError, ValueError, TypeError):
            cursor_y = 0.0

        return _sanitize_json(
            {
                "stage_label": self.map_manager.get_stage_label(),
                "enemy": _serialize_enemy(st.enemy),
                "player_stability": st.player_stability,
                "max_stability": st.max_stability,
                "flops": st.flops,
                "max_flops": st.max_flops,
                "block": _safe_num(st.block) or 0.0,
                "turn_number": st.turn_number,
                "iteration_count": st.iteration_count,
                "current_x": _safe_num(st.current_x) or 0.0,
                "cursor_x": _safe_num(cursor_x) or 0.0,
                "cursor_y": _safe_num(cursor_y) or 0.0,
                "current_error": _safe_num(st.current_error),
                "epsilon": _safe_num(st.epsilon) or 0.01,
                "bracket_a": _safe_num(st.bracket_a),
                "bracket_b": _safe_num(st.bracket_b),
                "taylor_order": st.taylor_order,
                "taylor_anchor": _safe_num(st.taylor_anchor) or 0.0,
                "active_shield": _safe_num(st.active_shield) or 0.0,
                "ode_t": _safe_num(st.ode_t) or 0.0,
                "ode_y": _safe_num(st.ode_y) or 0.0,
                "learning_rate": _safe_num(st.learning_rate) or 0.1,
                "temperature": _safe_num(st.temperature) or 10.0,
                "partition_n": st.partition_n,
                "next_attack_multiplier": _safe_num(st.next_attack_multiplier) or 1.0,
                "peeked_intent": st.peeked_intent,
                "peeked_draw_card": st.peeked_draw_card.name if st.peeked_draw_card else None,
                "draw_count": len(st.draw_pile),
                "discard_count": len(st.discard_pile),
                "exhaust_count": len(st.exhaust_pile),
                "hand": hand_out,
                "current_intent": st.current_intent,
                "last_result": _serialize_result(st.last_result),
                "history_results": [_serialize_result(r) for r in st.history_results[-30:]],
                "academic_log": list(st.academic_log[-30:]),
                "is_victory": st.is_victory,
                "is_defeat": st.is_defeat,
                "notification": self.notification,
                "concept_insight": self.concept_insight,
                "victory_heal_note": self.victory_heal_note,
            }
        )

    def get_full_snapshot(self, extra_event: dict[str, Any] | None = None) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "map": self.get_map_payload(),
            "combat": self.get_combat_payload(),
            "config": _serialize_config(self.exp_config),
            "presets": [_serialize_config(p) for p in EXPERIMENT_PRESETS.values()],
            "active_save": self.active_save_summary.to_dict() if self.active_save_summary else None,
            "saves": [slot.to_dict() for slot in self.save_repo.list_slots()],
            "cloud_fog_enabled": self.cloud_fog_enabled,
            "debug_unlock_all": self.map_manager.debug_unlock_all,
        }
        if extra_event is not None:
            payload["event"] = _sanitize_json(extra_event)
        return payload

    def list_saves(self) -> dict[str, Any]:
        with self._lock:
            return {
                "active_slot_id": self.active_slot_id,
                "max_slots": self.save_repo.max_slots,
                "slots": [slot.to_dict() for slot in self.save_repo.list_slots()],
            }

    def new_game(self, slot_id: int | None = None) -> dict[str, Any]:
        with self._lock:
            sid = (
                self.save_repo.validate_slot_id(slot_id)
                if slot_id is not None
                else self.save_repo.next_available_slot_id()
            )
            self.map_manager.reset_run()
            self.turn_manager = self._build_turn_manager()
            self.state = None
            self._node_completed_recorded = False
            self.victory_heal_note = ""
            self.cloud_fog_enabled = True

            rec = self.save_repo.upsert_slot(
                slot_id=sid,
                map_manager=self.map_manager,
                exp_config=self.exp_config,
                combat_state=None,
                cloud_fog_enabled=self.cloud_fog_enabled,
                reset_created_at=True,
            )
            self.active_slot_id = sid
            self.active_save_summary = rec.summary
            self.concept_insight = ""
            self.notification = f"Ekspedisi baru dimulai di Save {sid} (Wilayah W1)."
            return self.get_full_snapshot(
                {
                    "type": "new_save",
                    "slot_id": sid,
                    "target_screen": "MAP",
                    "message": self.notification,
                }
            )

    def load_save(self, slot_id: int) -> dict[str, Any]:
        with self._lock:
            rec = self.save_repo.require_slot(slot_id)
            sid = rec.summary.slot_id
            self.exp_config = ExperimentConfig.from_dict(rec.config_state)
            self.cloud_fog_enabled = rec.summary.cloud_fog_enabled
            self.active_slot_id = sid
            self._node_completed_recorded = False
            self.victory_heal_note = ""
            self.concept_insight = ""

            if rec.summary.status == SaveStatus.DEFEAT.value:
                self.map_manager.reset_run()
                self.turn_manager = self._build_turn_manager()
                self.state = None
                fresh = self.save_repo.upsert_slot(
                    slot_id=sid,
                    map_manager=self.map_manager,
                    exp_config=self.exp_config,
                    combat_state=None,
                    cloud_fog_enabled=self.cloud_fog_enabled,
                )
                self.active_save_summary = fresh.summary
                self.notification = (
                    f"Save {sid} sebelumnya kalah, ekspedisi dimulai ulang dari Wilayah W1 (Roguelike)."
                )
                return self.get_full_snapshot(
                    {
                        "type": "load_save",
                        "slot_id": sid,
                        "target_screen": "MAP",
                        "message": self.notification,
                    }
                )

            self.map_manager = StageMapManager()
            self.map_manager.load_from_dict(rec.map_state)
            self.turn_manager = self._build_turn_manager()

            restored_combat: CombatState | None = None
            if rec.summary.status == SaveStatus.COMBAT.value and rec.combat_state is not None:
                candidate = deserialize_combat_state(rec.combat_state)
                if candidate is not None and not candidate.is_victory and not candidate.is_defeat:
                    restored_combat = candidate

            if restored_combat is not None:
                self.state = restored_combat
                target_screen = "COMBAT"
                self.notification = (
                    f"Save {sid} dimuat: melanjutkan pertarungan vs {restored_combat.enemy.name} "
                    f"(Giliran {restored_combat.turn_number})."
                )
            else:
                self.state = None
                if rec.summary.status == SaveStatus.COMBAT.value:
                    self.map_manager.active_node_id = None
                target_screen = "MAP"
                self.notification = (
                    f"Save {sid} dimuat: Wilayah W{rec.summary.unlocked_stage} terbuka "
                    f"(Stability {self.map_manager.player_stability}/{self.map_manager.max_stability})."
                )

            self.active_save_summary = rec.summary
            return self.get_full_snapshot(
                {
                    "type": "load_save",
                    "slot_id": sid,
                    "target_screen": target_screen,
                    "message": self.notification,
                }
            )

    def save_progress(
        self,
        slot_id: int | None = None,
        *,
        cloud_fog_enabled: bool | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            if slot_id is not None:
                sid = self.save_repo.validate_slot_id(slot_id)
            elif self.active_slot_id is not None:
                sid = self.active_slot_id
            else:
                sid = self.save_repo.next_available_slot_id()

            if cloud_fog_enabled is not None:
                self.cloud_fog_enabled = bool(cloud_fog_enabled)

            if self.state is not None and self.state.is_defeat:
                rec = self.save_repo.mark_roguelike_defeat(
                    sid,
                    self.exp_config,
                    cloud_fog_enabled=self.cloud_fog_enabled,
                )
                self.map_manager.reset_run()
            else:
                rec = self.save_repo.upsert_slot(
                    slot_id=sid,
                    map_manager=self.map_manager,
                    exp_config=self.exp_config,
                    combat_state=self.state,
                    cloud_fog_enabled=self.cloud_fog_enabled,
                )

            self.active_slot_id = sid
            self.active_save_summary = rec.summary
            self.notification = f"Progres berhasil disimpan ke Save {sid}!"
            return self.get_full_snapshot(
                {
                    "type": "manual_save",
                    "slot_id": sid,
                    "message": self.notification,
                }
            )

    def delete_save(self, slot_id: int) -> dict[str, Any]:
        with self._lock:
            sid = self.save_repo.validate_slot_id(slot_id)
            deleted = self.save_repo.delete_slot(sid)
            if self.active_slot_id == sid:
                self.active_slot_id = None
                self.active_save_summary = None
            self.notification = f"Save {sid} berhasil dihapus." if deleted else f"Save {sid} sudah kosong."
            return self.get_full_snapshot(
                {
                    "type": "delete_save",
                    "slot_id": sid,
                    "deleted": deleted,
                    "message": self.notification,
                }
            )

    def set_debug_unlock_all(self, enabled: bool) -> dict[str, Any]:
        with self._lock:
            self.map_manager.debug_unlock_all = bool(enabled)
            return self.get_full_snapshot(
                {"type": "debug_unlock", "enabled": self.map_manager.debug_unlock_all}
            )

    def select_node(self, node_id: str) -> dict[str, Any]:
        with self._lock:
            resuming = (
                self.state is not None
                and not (self.state.is_victory or self.state.is_defeat)
                and self.map_manager.active_node_id == node_id
            )
            if resuming and self.state is not None:
                self.notification = f"Melanjutkan pertarungan vs {self.state.enemy.name}."
                return self.get_full_snapshot({"type": "resume_combat"})

            enemy = self.map_manager.select_node(node_id)
            self._start_enemy_combat(enemy, initial_stability=self.map_manager.player_stability)
            if not self.map_manager.debug_unlock_all:
                self._autosave_locked()
            return self.get_full_snapshot({"type": "start_combat", "enemy_id": enemy.enemy_id})

    def _start_enemy_combat(self, enemy: Enemy, initial_stability: int | None = None) -> None:
        self.turn_manager = self._build_turn_manager()
        deck = build_deck_for_enemy(enemy.enemy_type)
        state = CombatState.from_enemy(enemy, deck=deck)
        if initial_stability is not None:
            state.player_stability = max(1, min(state.max_stability, int(initial_stability)))
        apply_config_to_combat(self.exp_config, state)
        self.turn_manager.start_combat(state)
        self.state = state
        self._node_completed_recorded = False
        self.victory_heal_note = ""
        self.concept_insight = ""
        tag = f" [{self.exp_config.preset_name}]" if not self.exp_config.is_default() else ""
        self.notification = f"Pertarungan dimulai melawan {enemy.name}!{tag}"

    def play_card(self, hand_index: int) -> dict[str, Any]:
        with self._lock:
            st = self.state
            if st is None:
                raise ValueError("Tidak ada pertarungan aktif.")

            played_card = st.hand[hand_index] if 0 <= hand_index < len(st.hand) else None
            prev_hp = st.player_stability
            prev_err = st.current_error
            prev_shield = st.active_shield
            prev_block = st.block
            was_doubled = st.next_attack_multiplier > 1.0

            ok, res, msg = self.turn_manager.play_card(st, hand_index)
            self.notification = msg
            self.concept_insight = build_concept_insight(played_card, res, st)

            if st.is_victory and not self._node_completed_recorded:
                comp = self.map_manager.complete_active_node(st.player_stability)
                self._node_completed_recorded = True
                if not comp.get("skipped"):
                    if comp["is_run_victory"]:
                        self.victory_heal_note = "Seluruh 5 Tahap & Boss Optimasi Berhasil Ditaklukkan!"
                    else:
                        self.victory_heal_note = (
                            f"Kalibrasi Sistem: +{comp['healed']} Stability "
                            f"(Total {comp['new_stability']}/{self.map_manager.max_stability})"
                        )

            self._autosave_locked()

            event = {
                "type": "play_card",
                "ok": ok,
                "card_id": played_card.card_id if played_card else "",
                "card_name": played_card.name if played_card else "",
                "card_type": played_card.card_type.value if played_card else "",
                "method_key": played_card.method_key if played_card else "",
                "was_doubled": was_doubled,
                "is_divergent": bool(res.is_divergent) if res else False,
                "guard_triggered": bool(res.guard_triggered) if res else False,
                "hp_lost": max(0, prev_hp - st.player_stability),
                "block_gained": max(0.0, st.block - prev_block),
                "shield_broken": prev_shield > 0.0 and st.active_shield <= 0.0,
                "error_reduced": math.isfinite(prev_err) and st.current_error < prev_err,
                "status_added": list(res.status_cards_to_add) if res else [],
                "is_uphill_jump": bool(res.metadata.get("is_uphill_jump", False)) if res else False,
                "trapped_local": bool(res.metadata.get("trapped_in_local_minimum", False)) if res else False,
                "victory": st.is_victory,
                "defeat": st.is_defeat,
                "message": msg,
            }
            return self.get_full_snapshot(event)

    def end_turn(self) -> dict[str, Any]:
        with self._lock:
            st = self.state
            if st is None:
                raise ValueError("Tidak ada pertarungan aktif.")
            summary = self.turn_manager.end_player_turn(st)
            self.concept_insight = ""
            if not summary.get("skipped"):
                self.notification = (
                    f"Giliran musuh: {summary['raw_damage']:.1f} dmg "
                    f"(ditahan Blok {summary['blocked']:.1f}, "
                    f"Stability -{summary['stability_lost']})."
                )
            self._autosave_locked()
            return self.get_full_snapshot({"type": "enemy_attack", **summary})

    def reset_combat(self) -> dict[str, Any]:
        with self._lock:
            if self.state is None:
                raise ValueError("Tidak ada pertarungan aktif untuk diulang.")
            if self.active_slot_id is not None and self.state.is_defeat:
                # Aturan roguelike pada slot tersimpan: setelah kalah, mulai ulang dari W1.
                self.map_manager.reset_run()
                self.state = None
                self._node_completed_recorded = False
                self.victory_heal_note = ""
                self.notification = "Ekspedisi dimulai ulang dari Wilayah W1 sesuai aturan Roguelike."
                self._autosave_locked()
                return self.get_full_snapshot({"type": "reset_map", "target_screen": "MAP"})
            enemy = get_enemy_by_id(self.state.enemy.enemy_id)
            self._start_enemy_combat(enemy, initial_stability=self.map_manager.player_stability)
            self._autosave_locked()
            return self.get_full_snapshot({"type": "reset_combat"})

    def reset_map(self) -> dict[str, Any]:
        with self._lock:
            self.map_manager.reset_run()
            self.state = None
            self._node_completed_recorded = False
            self.victory_heal_note = ""
            self.concept_insight = ""
            self.notification = "Peta ekspedisi dimulai ulang dari Tahap 1."
            self._autosave_locked()
            return self.get_full_snapshot({"type": "reset_map"})

    def get_hint(self) -> dict[str, Any]:
        with self._lock:
            if self.state is None:
                raise ValueError("Tidak ada pertarungan aktif.")
            hint = generate_combat_hint(self.state)
            return {
                "title": hint.title,
                "enemy_analysis": hint.enemy_analysis,
                "live_warnings": list(hint.live_warnings),
                "recommended_cards": [
                    {
                        "hand_index": c.hand_index,
                        "card_id": c.card_id,
                        "card_name": c.card_name,
                        "flops_cost": c.flops_cost,
                        "priority_label": c.priority_label,
                        "reason": c.reason,
                    }
                    for c in hint.recommended_cards
                ],
                "recommended_combos": list(hint.recommended_combos),
                "recommended_hand_indices": list(hint.recommended_hand_indices),
            }

    def apply_lab_config(self, body: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            preset_id = body.get("preset_id")
            if isinstance(preset_id, str) and preset_id in EXPERIMENT_PRESETS:
                cfg = get_experiment_preset(preset_id)
            else:
                cfg = self.exp_config.clone()
                cfg.preset_id = "custom"
                cfg.preset_name = str(body.get("preset_name", "Kustom (Manual)"))

            if "rng_seed" in body:
                raw_seed = body["rng_seed"]
                cfg.rng_seed = None if raw_seed in (None, "", "null") else int(raw_seed)
            if "fourier_harmonics" in body:
                cfg.fourier_harmonics = max(1, min(8, int(body["fourier_harmonics"])))
            if "epsilon" in body:
                cfg.epsilon = max(1e-6, min(1.0, float(body["epsilon"])))
            if "initial_partition_n" in body:
                cfg.initial_partition_n = max(1, min(16, int(body["initial_partition_n"])))
            if "derivative_h" in body:
                cfg.derivative_h = max(0.01, min(2.0, float(body["derivative_h"])))
            if "ode_euler_h" in body:
                cfg.ode_euler_h = max(0.05, min(1.5, float(body["ode_euler_h"])))
            if "ode_rk4_h" in body:
                cfg.ode_rk4_h = max(0.05, min(1.5, float(body["ode_rk4_h"])))
            if "initial_alpha" in body:
                cfg.initial_alpha = max(0.005, min(2.0, float(body["initial_alpha"])))
            if "sa_temperature" in body:
                cfg.sa_temperature = max(0.5, min(50.0, float(body["sa_temperature"])))

            self.exp_config = cfg
            if self.state is not None:
                enemy = get_enemy_by_id(self.state.enemy.enemy_id)
                self._start_enemy_combat(enemy, initial_stability=self.map_manager.player_stability)
            self._autosave_locked()
            return self.get_full_snapshot({"type": "apply_config", "preset_name": cfg.preset_name})


def create_server(
    host: str = "127.0.0.1",
    port: int = 8765,
    *,
    seed: int | None = None,
    preset: str = "default",
    static_dir: Path | None = None,
    db_path: Path | str | None = None,
    max_slots: int | None = DEFAULT_MAX_SLOTS,
) -> ThreadingHTTPServer:
    """Membuat instans ThreadingHTTPServer yang melayani REST API + berkas web statis."""
    session = GameSession(seed=seed, preset=preset, db_path=db_path, max_slots=max_slots)
    dist_root = (static_dir if static_dir is not None else WEB_DIST_DIR).resolve()
    compressible_prefixes = ("text/", "application/javascript", "application/json", "image/svg+xml")
    static_cache: dict[Path, tuple[int, str, bytes, bytes | None]] = {}
    static_cache_lock = threading.Lock()

    class RequestHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:
            return

        def _send_json(self, data: dict[str, Any], status: int = HTTPStatus.OK) -> None:
            raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()
            self.wfile.write(raw)

        def _read_json_body(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0") or 0)
            if length <= 0:
                return {}
            raw = self.rfile.read(length).decode("utf-8")
            return json.loads(raw) if raw.strip() else {}

        def do_OPTIONS(self) -> None:
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            try:
                if path == "/api/health":
                    self._send_json({"status": "ok"})
                    return
                if path == "/api/state":
                    self._send_json(session.get_full_snapshot())
                    return
                if path == "/api/saves":
                    self._send_json(session.list_saves())
                    return
                if path == "/api/combat/hint":
                    self._send_json(session.get_hint())
                    return
            except (KeyError, ValueError) as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
                return

            self._serve_static(path)

        def do_POST(self) -> None:
            path = urlparse(self.path).path
            try:
                body = self._read_json_body()
                if path == "/api/saves/new":
                    raw_slot = body.get("slot_id")
                    slot_id = None if raw_slot is None else int(raw_slot)
                    self._send_json(session.new_game(slot_id=slot_id))
                    return
                if path == "/api/saves/load":
                    slot_id = int(body["slot_id"])
                    self._send_json(session.load_save(slot_id))
                    return
                if path == "/api/saves/save":
                    raw_slot = body.get("slot_id")
                    slot_id = None if raw_slot is None else int(raw_slot)
                    raw_fog = body.get("cloud_fog_enabled")
                    fog = None if raw_fog is None else bool(raw_fog)
                    self._send_json(session.save_progress(slot_id=slot_id, cloud_fog_enabled=fog))
                    return
                if path == "/api/saves/delete":
                    slot_id = int(body["slot_id"])
                    self._send_json(session.delete_save(slot_id))
                    return
                if path == "/api/map/select":
                    node_id = str(body.get("node_id", ""))
                    self._send_json(session.select_node(node_id))
                    return
                if path == "/api/map/reset":
                    self._send_json(session.reset_map())
                    return
                if path == "/api/combat/play-card":
                    idx = int(body.get("hand_index", -1))
                    self._send_json(session.play_card(idx))
                    return
                if path == "/api/combat/end-turn":
                    self._send_json(session.end_turn())
                    return
                if path == "/api/combat/reset":
                    self._send_json(session.reset_combat())
                    return
                if path == "/api/lab/apply":
                    self._send_json(session.apply_lab_config(body))
                    return
                if path == "/api/debug/unlock-all":
                    enabled = bool(body.get("enabled", False))
                    self._send_json(session.set_debug_unlock_all(enabled))
                    return
                self._send_json({"error": f"Endpoint tidak ditemukan: {path}"}, status=HTTPStatus.NOT_FOUND)
            except SaveSlotNotFoundError as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.NOT_FOUND)
            except (InvalidSlotError, SaveDataCorruptError, KeyError, ValueError, TypeError, json.JSONDecodeError) as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)

        def _serve_static(self, req_path: str) -> None:
            if not dist_root.exists():
                self._send_json(
                    {"error": "Frontend web/dist belum di-build. Jalankan 'npm run build' di folder web/."},
                    status=HTTPStatus.SERVICE_UNAVAILABLE,
                )
                return
            rel = req_path.lstrip("/") or "index.html"
            candidate = (dist_root / rel).resolve()
            try:
                candidate.relative_to(dist_root)
            except ValueError:
                self.send_error(HTTPStatus.FORBIDDEN)
                return
            if not candidate.is_file():
                candidate = dist_root / "index.html"
            if not candidate.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return

            mtime_ns = candidate.stat().st_mtime_ns
            with static_cache_lock:
                cached = static_cache.get(candidate)
                if cached is None or cached[0] != mtime_ns:
                    raw = candidate.read_bytes()
                    ctype, _ = mimetypes.guess_type(str(candidate))
                    resolved_type = ctype or "application/octet-stream"
                    if resolved_type.startswith(("text/", "application/javascript")) and "charset=" not in resolved_type:
                        resolved_type = f"{resolved_type}; charset=utf-8"
                    gz: bytes | None = None
                    if len(raw) >= 512 and resolved_type.startswith(compressible_prefixes):
                        gz = gzip.compress(raw, compresslevel=6)
                    cached = (mtime_ns, resolved_type, raw, gz)
                    static_cache[candidate] = cached

            _, resolved_type, raw, gz = cached
            accept_enc = (self.headers.get("Accept-Encoding") or "").lower()
            use_gzip = gz is not None and "gzip" in accept_enc
            payload = gz if use_gzip and gz is not None else raw

            is_hashed_asset = req_path.startswith("/assets/") and candidate.name != "index.html"
            cache_control = "public, max-age=31536000, immutable" if is_hashed_asset else "no-cache"

            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", resolved_type)
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", cache_control)
            if use_gzip:
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
            self.end_headers()
            self.wfile.write(payload)

    httpd = ThreadingHTTPServer((host, port), RequestHandler)
    httpd.session = session  # type: ignore[attr-defined]
    return httpd
