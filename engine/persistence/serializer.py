"""Serialisasi dan deserialisasi JSON murni untuk state Peta dan Pertarungan.

Seluruh fungsi di modul ini bersifat murni (tanpa I/O dan tanpa pickle) agar
data save aman, portabel, mudah diperiksa, dan tahan perubahan katalog ringan.
"""

from __future__ import annotations

import math
from typing import Any

from config import (
    DEFAULT_EPSILON,
    DEFAULT_LEARNING_RATE,
    DEFAULT_SA_TEMPERATURE,
    MAX_FLOPS_PER_TURN,
    MAX_PLAYER_STABILITY,
)
from data.cards import CARD_CATALOG, create_card
from data.enemies import ENEMY_BUILDERS, get_enemy_by_id
from engine.combat.map_manager import StageMapManager
from engine.combat.models import Card, CombatState, NumericalResult

MAX_SAVED_LOG_ENTRIES: int = 50
MAX_SAVED_HISTORY_RESULTS: int = 30
MAX_SAVED_X_HISTORY: int = 120


def _encode_float(val: Any) -> float | None:
    """Mengubah float ke angka berhingga aman JSON (NaN/Inf -> None)."""
    if val is None:
        return None
    try:
        num = float(val)
    except (TypeError, ValueError):
        return None
    return num if math.isfinite(num) else None


def _decode_float(val: Any, default: float = 0.0) -> float:
    """Mengubah nilai JSON ke float berhingga atau nilai default."""
    if val is None:
        return default
    try:
        num = float(val)
    except (TypeError, ValueError):
        return default
    return num if math.isfinite(num) else default


def _sanitize_nested(obj: Any) -> Any:
    """Membersihkan struktur bersarang dari NaN/Inf agar serialisasi JSON selalu sah."""
    if obj is None or isinstance(obj, (bool, int, str)):
        return obj
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else None
    if isinstance(obj, dict):
        return {str(k): _sanitize_nested(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_sanitize_nested(v) for v in obj]
    return str(obj)


def compute_unlocked_stage(map_manager: StageMapManager) -> int:
    """Menghitung nomor wilayah (1..5) yang terbuka dari kabut awan pada Peta."""
    selectable = map_manager.get_selectable_node_ids()
    if selectable:
        stages = [
            map_manager.nodes[nid].stage
            for nid in selectable
            if nid in map_manager.nodes
        ]
        if stages:
            return max(1, min(map_manager.total_stages, min(stages)))
    if map_manager.is_run_victory:
        return map_manager.total_stages
    return max(1, min(map_manager.total_stages, map_manager.current_stage + 1))


def serialize_card(card: Card) -> dict[str, Any]:
    """Menyimpan referensi ID kartu beserta parameter dinamisnya."""
    return {
        "card_id": card.card_id,
        "params": _sanitize_nested(card.params),
        "exhaust": bool(card.exhaust),
    }


def deserialize_card(data: Any) -> Card | None:
    """Merekonstruksi objek Card dari katalog aktif secara aman."""
    if not isinstance(data, dict):
        return None
    card_id = data.get("card_id")
    if not isinstance(card_id, str) or card_id not in CARD_CATALOG:
        return None
    card = create_card(card_id)
    raw_params = data.get("params")
    if isinstance(raw_params, dict):
        card.params = dict(raw_params)
    if "exhaust" in data:
        card.exhaust = bool(data["exhaust"])
    return card


def serialize_numerical_result(res: NumericalResult | None) -> dict[str, Any] | None:
    """Mengekspor NumericalResult menjadi dictionary JSON-safe."""
    if res is None:
        return None
    return _sanitize_nested(
        {
            "next_x": _encode_float(res.next_x),
            "current_error": _encode_float(res.current_error),
            "is_divergent": bool(res.is_divergent),
            "steps_log": list(res.steps_log),
            "visual_points": [
                [_encode_float(px), _encode_float(py)] for px, py in res.visual_points
            ],
            "method_name": res.method_name,
            "formula_display": res.formula_display,
            "computed_value": _encode_float(res.computed_value),
            "block_area": _encode_float(res.block_area),
            "gradient": _encode_float(res.gradient),
            "is_converged": bool(res.is_converged),
            "stability_penalty": int(res.stability_penalty),
            "status_cards_to_add": list(res.status_cards_to_add),
            "guard_triggered": bool(res.guard_triggered),
            "guard_reason": res.guard_reason,
            "visual_geometry": res.visual_geometry,
            "metadata": res.metadata,
        }
    )


def deserialize_numerical_result(data: Any) -> NumericalResult | None:
    """Memulihkan NumericalResult dari dictionary tersimpan."""
    if not isinstance(data, dict):
        return None
    raw_points = data.get("visual_points", [])
    points: list[tuple[float, float]] = []
    if isinstance(raw_points, list):
        for pt in raw_points:
            if isinstance(pt, (list, tuple)) and len(pt) == 2:
                px = _decode_float(pt[0], 0.0)
                py = _decode_float(pt[1], 0.0)
                points.append((px, py))

    raw_err = data.get("current_error")
    current_error = float("inf") if raw_err is None else _decode_float(raw_err, float("inf"))
    raw_grad = data.get("gradient")
    gradient = None if raw_grad is None else _decode_float(raw_grad, 0.0)

    return NumericalResult(
        next_x=_decode_float(data.get("next_x"), 0.0),
        current_error=current_error,
        is_divergent=bool(data.get("is_divergent", False)),
        steps_log=[str(s) for s in data.get("steps_log", [])]
        if isinstance(data.get("steps_log"), list)
        else [],
        visual_points=points,
        method_name=str(data.get("method_name", "")),
        formula_display=str(data.get("formula_display", "")),
        computed_value=_decode_float(data.get("computed_value"), 0.0),
        block_area=_decode_float(data.get("block_area"), 0.0),
        gradient=gradient,
        is_converged=bool(data.get("is_converged", False)),
        stability_penalty=int(data.get("stability_penalty", 0)),
        status_cards_to_add=[str(s) for s in data.get("status_cards_to_add", [])]
        if isinstance(data.get("status_cards_to_add"), list)
        else [],
        guard_triggered=bool(data.get("guard_triggered", False)),
        guard_reason=str(data.get("guard_reason", "")),
        visual_geometry=dict(data["visual_geometry"])
        if isinstance(data.get("visual_geometry"), dict)
        else {},
        metadata=dict(data["metadata"]) if isinstance(data.get("metadata"), dict) else {},
    )


def serialize_combat_state(state: CombatState | None) -> dict[str, Any] | None:
    """Mengekspor CombatState aktif menjadi snapshot JSON-safe tanpa pickle."""
    if state is None:
        return None
    return _sanitize_nested(
        {
            "enemy_id": state.enemy.enemy_id,
            "enemy_epsilon": _encode_float(state.enemy.epsilon),
            "player_stability": int(state.player_stability),
            "max_stability": int(state.max_stability),
            "flops": int(state.flops),
            "max_flops": int(state.max_flops),
            "block": _encode_float(state.block),
            "turn_number": int(state.turn_number),
            "iteration_count": int(state.iteration_count),
            "current_x": _encode_float(state.current_x),
            "current_error": _encode_float(state.current_error),
            "epsilon": _encode_float(state.epsilon),
            "bracket_a": _encode_float(state.bracket_a),
            "bracket_b": _encode_float(state.bracket_b),
            "taylor_order": int(state.taylor_order),
            "taylor_anchor": _encode_float(state.taylor_anchor),
            "active_shield": _encode_float(state.active_shield),
            "ode_t": _encode_float(state.ode_t),
            "ode_y": _encode_float(state.ode_y),
            "learning_rate": _encode_float(state.learning_rate),
            "temperature": _encode_float(state.temperature),
            "partition_n": int(state.partition_n),
            "next_attack_multiplier": _encode_float(state.next_attack_multiplier),
            "peeked_intent": state.peeked_intent,
            "peeked_draw_card": serialize_card(state.peeked_draw_card)
            if state.peeked_draw_card is not None
            else None,
            "draw_pile": [serialize_card(c) for c in state.draw_pile],
            "hand": [serialize_card(c) for c in state.hand],
            "discard_pile": [serialize_card(c) for c in state.discard_pile],
            "exhaust_pile": [serialize_card(c) for c in state.exhaust_pile],
            "last_result": serialize_numerical_result(state.last_result),
            "history_results": [
                serialize_numerical_result(r)
                for r in state.history_results[-MAX_SAVED_HISTORY_RESULTS:]
            ],
            "academic_log": list(state.academic_log[-MAX_SAVED_LOG_ENTRIES:]),
            "x_history": [_encode_float(x) for x in state.x_history[-MAX_SAVED_X_HISTORY:]],
            "current_intent": state.current_intent,
            "is_victory": bool(state.is_victory),
            "is_defeat": bool(state.is_defeat),
        }
    )


def deserialize_combat_state(data: Any) -> CombatState | None:
    """Memulihkan CombatState aktif dari dictionary; mengembalikan None bila musuh tidak valid."""
    if not isinstance(data, dict):
        return None
    enemy_id = data.get("enemy_id")
    if not isinstance(enemy_id, str) or enemy_id not in ENEMY_BUILDERS:
        return None

    enemy = get_enemy_by_id(enemy_id)
    epsilon = _decode_float(data.get("epsilon"), enemy.epsilon or DEFAULT_EPSILON)
    enemy.epsilon = _decode_float(data.get("enemy_epsilon"), epsilon)

    max_stab = max(1, int(data.get("max_stability", MAX_PLAYER_STABILITY)))
    player_stab = max(0, min(max_stab, int(data.get("player_stability", max_stab))))
    max_flops = max(1, int(data.get("max_flops", MAX_FLOPS_PER_TURN)))
    flops = max(0, min(max_flops, int(data.get("flops", max_flops))))

    def _restore_pile(key: str) -> list[Card]:
        raw = data.get(key, [])
        if not isinstance(raw, list):
            return []
        cards: list[Card] = []
        for item in raw:
            restored = deserialize_card(item)
            if restored is not None:
                cards.append(restored)
        return cards

    raw_intent = data.get("current_intent")
    intent: dict[str, Any] = {}
    if isinstance(raw_intent, dict):
        intent = dict(raw_intent)
        raw_iv = intent.get("interval")
        if isinstance(raw_iv, list) and len(raw_iv) == 2:
            intent["interval"] = (_decode_float(raw_iv[0], 0.0), _decode_float(raw_iv[1], 2.0))

    raw_err = data.get("current_error")
    current_error = float("inf") if raw_err is None else _decode_float(raw_err, float("inf"))
    raw_ba = data.get("bracket_a")
    raw_bb = data.get("bracket_b")

    raw_history = data.get("history_results", [])
    history_results: list[NumericalResult] = []
    if isinstance(raw_history, list):
        for item in raw_history:
            parsed = deserialize_numerical_result(item)
            if parsed is not None:
                history_results.append(parsed)

    raw_x_hist = data.get("x_history", [])
    x_history = (
        [_decode_float(v, enemy.initial_x) for v in raw_x_hist if v is not None]
        if isinstance(raw_x_hist, list)
        else [enemy.initial_x]
    )

    return CombatState(
        enemy=enemy,
        player_stability=player_stab,
        max_stability=max_stab,
        flops=flops,
        max_flops=max_flops,
        block=max(0.0, _decode_float(data.get("block"), 0.0)),
        turn_number=max(1, int(data.get("turn_number", 1))),
        iteration_count=max(0, int(data.get("iteration_count", 0))),
        current_x=_decode_float(data.get("current_x"), enemy.initial_x),
        current_error=current_error,
        epsilon=max(1e-6, min(1.0, epsilon)),
        bracket_a=None if raw_ba is None else _decode_float(raw_ba, 0.0),
        bracket_b=None if raw_bb is None else _decode_float(raw_bb, 0.0),
        taylor_order=max(1, min(15, int(data.get("taylor_order", 1)))),
        taylor_anchor=_decode_float(data.get("taylor_anchor"), 0.0),
        active_shield=max(0.0, _decode_float(data.get("active_shield"), enemy.shield_strength)),
        ode_t=_decode_float(data.get("ode_t"), enemy.initial_t),
        ode_y=_decode_float(data.get("ode_y"), enemy.initial_y),
        learning_rate=_decode_float(data.get("learning_rate"), DEFAULT_LEARNING_RATE),
        temperature=_decode_float(data.get("temperature"), DEFAULT_SA_TEMPERATURE),
        partition_n=max(1, min(16, int(data.get("partition_n", 4)))),
        next_attack_multiplier=max(1.0, _decode_float(data.get("next_attack_multiplier"), 1.0)),
        peeked_intent=str(data["peeked_intent"])
        if data.get("peeked_intent") is not None
        else None,
        peeked_draw_card=deserialize_card(data.get("peeked_draw_card")),
        draw_pile=_restore_pile("draw_pile"),
        hand=_restore_pile("hand"),
        discard_pile=_restore_pile("discard_pile"),
        exhaust_pile=_restore_pile("exhaust_pile"),
        last_result=deserialize_numerical_result(data.get("last_result")),
        history_results=history_results,
        academic_log=[str(line) for line in data.get("academic_log", [])]
        if isinstance(data.get("academic_log"), list)
        else [],
        x_history=x_history or [enemy.initial_x],
        current_intent=intent,
        is_victory=bool(data.get("is_victory", False)),
        is_defeat=bool(data.get("is_defeat", False)),
    )
