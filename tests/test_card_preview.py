"""Pengujian unit dan integrasi untuk Live Dry-Run Card Preview, Flat Zones, dan Concept Insight."""

from __future__ import annotations

import ast
import json
import math
import random
import threading
import urllib.request
from pathlib import Path

from data.cards import CARD_CATALOG, build_deck_for_enemy, create_card
from data.enemies import get_enemy_by_id
from engine.combat.card_preview import (
    build_concept_insight,
    build_hand_previews,
    compute_flat_zones,
    simulate_card_preview,
)
from engine.combat.models import CombatState
from engine.combat.turn_manager import TurnManager
from server import create_server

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


def test_zero_pygame_import_in_card_preview() -> None:
    """engine/combat/card_preview.py wajib murni Python tanpa ketergantungan Pygame."""
    assert "pygame" not in _extract_imports(PROJECT_ROOT / "engine" / "combat" / "card_preview.py")


def test_zero_mutation_invariant_and_all_19_cards() -> None:
    """Simulasi preview semua 19 kartu di seluruh tipe musuh tidak pernah memutasi state."""
    enemy_ids = ("quad_sentinel", "harmonic_resonator", "ode_swarm", "optimization_boss")
    all_card_ids = list(CARD_CATALOG.keys())

    for eid in enemy_ids:
        enemy = get_enemy_by_id(eid)
        state = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
        TurnManager(rng=random.Random(7)).start_combat(state)
        state.discard_pile.append(create_card("bisection"))

        # Uji dalam batch 5 kartu agar mencakup seluruh 19 kartu katalog
        for start in range(0, len(all_card_ids), 5):
            batch = all_card_ids[start : start + 5]
            state.hand = [create_card(cid) for cid in batch]

            snapshot_before = (
                state.current_x,
                state.current_error,
                state.flops,
                state.block,
                state.player_stability,
                [c.card_id for c in state.hand],
                [c.card_id for c in state.draw_pile],
                [c.card_id for c in state.discard_pile],
                [c.card_id for c in state.exhaust_pile],
                state.iteration_count,
                state.temperature,
                state.partition_n,
                state.learning_rate,
                state.active_shield,
                state.ode_t,
                state.ode_y,
                state.taylor_order,
                state.next_attack_multiplier,
            )

            previews = build_hand_previews(state)
            assert len(previews) == len(state.hand)
            for idx, pv in enumerate(previews):
                d = pv.to_dict()
                assert d["hand_index"] == idx
                assert d["card_id"] == state.hand[idx].card_id
                assert d["impact_badge"]
                assert d["how_it_works"]
                json.dumps(d)

            snapshot_after = (
                state.current_x,
                state.current_error,
                state.flops,
                state.block,
                state.player_stability,
                [c.card_id for c in state.hand],
                [c.card_id for c in state.draw_pile],
                [c.card_id for c in state.discard_pile],
                [c.card_id for c in state.exhaust_pile],
                state.iteration_count,
                state.temperature,
                state.partition_n,
                state.learning_rate,
                state.active_shield,
                state.ode_t,
                state.ode_y,
                state.taylor_order,
                state.next_attack_multiplier,
            )
            assert snapshot_after == snapshot_before


def test_newton_danger_and_simpson_guard_and_rectangle_truncation() -> None:
    """Memvalidasi deteksi bahaya Newton datar, guard Simpson ganjil, dan truncation Persegi."""
    # 1. Newton-Raphson di titik stasioner x=0 pada quad_sentinel
    quad = get_enemy_by_id("quad_sentinel")
    s1 = CombatState.from_enemy(quad, deck=build_deck_for_enemy(quad.enemy_type))
    TurnManager(rng=random.Random(1)).start_combat(s1)
    s1.current_x = 0.0
    s1.hand = [create_card("newton_raphson")]
    pv_quad = simulate_card_preview(s1, 0)
    assert pv_quad.status == "danger"
    assert pv_quad.stability_penalty > 0

    # 2. Newton-Raphson di titik stasioner x=sqrt(2/3) pada cubic_anomaly
    cubic = get_enemy_by_id("cubic_anomaly")
    s2 = CombatState.from_enemy(cubic, deck=build_deck_for_enemy(cubic.enemy_type))
    TurnManager(rng=random.Random(1)).start_combat(s2)
    s2.current_x = math.sqrt(2.0 / 3.0)
    s2.hand = [create_card("newton_raphson"), create_card("simpson_block"), create_card("rectangle_block")]
    pv_cubic = simulate_card_preview(s2, 0)
    assert pv_cubic.status == "danger"

    # 3. Simpson saat partition_n=3 (ganjil) memicu guard
    s2.partition_n = 3
    pv_simp = simulate_card_preview(s2, 1)
    assert pv_simp.status == "guard"
    assert "Ganjil" in pv_simp.impact_badge

    # 4. Rectangle menambah status truncation_error & menyediakan sample_curve
    pv_rect = simulate_card_preview(s2, 2)
    assert "truncation_error" in pv_rect.status_cards_added
    assert pv_rect.ghost_geometry.get("type") == "rectangle"
    assert len(pv_rect.ghost_geometry.get("sample_curve", [])) >= 10


def test_simulated_annealing_preview_and_flat_zones() -> None:
    """Memvalidasi preview analitik SA pada Boss dan deteksi pita zona datar."""
    boss = get_enemy_by_id("optimization_boss")
    sb = CombatState.from_enemy(boss, deck=build_deck_for_enemy(boss.enemy_type))
    TurnManager(rng=random.Random(5)).start_combat(sb)
    sb.hand = [create_card("simulated_annealing")]
    pv_sa = simulate_card_preview(sb, 0)
    assert pv_sa.ghost_geometry.get("type") == "simulated_annealing_preview"
    prob = float(pv_sa.ghost_geometry.get("escape_prob", 0.0))
    assert 0.0 < prob <= 1.0

    cubic = get_enemy_by_id("cubic_anomaly")
    zones_cubic = compute_flat_zones(cubic)
    assert len(zones_cubic) >= 1
    assert any(z0 <= 0.82 <= z1 for z0, z1 in zones_cubic)

    ode = get_enemy_by_id("ode_swarm")
    assert compute_flat_zones(ode) == []


def test_concept_insight_and_server_payload_integration() -> None:
    """Server menyertakan preview di hand, flat_zones di enemy, dan concept_insight pasca kartu."""
    httpd = create_server("127.0.0.1", 0, seed=42)
    port = httpd.server_address[1]
    base = f"http://127.0.0.1:{port}"
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    def _req(method: str, path: str, body: dict | None = None) -> dict:
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(
            f"{base}{path}",
            data=data,
            method=method,
            headers={"Content-Type": "application/json"} if data is not None else {},
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.loads(resp.read().decode("utf-8"))

    try:
        # Buka W1 -> selesaikan agar s2_cubic terbuka, lalu pilih s2_cubic via API
        s_w1 = _req("POST", "/api/map/select", {"node_id": "s1_quad"})
        assert s_w1["combat"] is not None
        for card in s_w1["combat"]["hand"]:
            assert card["preview"] is not None

        session = httpd.session  # type: ignore[attr-defined]
        session.map_manager.complete_active_node(75)
        session.state = None

        s_combat = _req("POST", "/api/map/select", {"node_id": "s2_cubic"})
        combat = s_combat["combat"]
        assert combat is not None
        assert len(combat["enemy"]["flat_zones"]) >= 1
        assert len(combat["hand"]) == 5
        for card in combat["hand"]:
            assert card["preview"] is not None
            assert card["preview"]["impact_badge"]
            assert card["preview"]["how_it_works"]

        idx = next(c["index"] for c in combat["hand"] if c["can_play"])
        after = _req("POST", "/api/combat/play-card", {"hand_index": idx})
        assert after["combat"]["concept_insight"]
        assert isinstance(build_concept_insight(create_card("bisection"), None, CombatState.from_enemy(get_enemy_by_id("quad_sentinel"))), str)
    finally:
        httpd.shutdown()
        httpd.server_close()
