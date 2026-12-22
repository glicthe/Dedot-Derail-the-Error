"""Pengujian unit untuk lapisan persistensi SQLite (engine/persistence/)."""

from __future__ import annotations

import ast
import random
import sqlite3
from pathlib import Path

import pytest

from data.cards import build_deck_for_enemy
from data.enemies import get_enemy_by_id
from engine.combat.deck_manager import DeckManager
from engine.combat.experiment_config import ExperimentConfig, get_experiment_preset
from engine.combat.map_manager import StageMapManager
from engine.combat.models import CombatState
from engine.combat.turn_manager import TurnManager
from engine.persistence import (
    DEFAULT_MAX_SLOTS,
    InvalidSlotError,
    SaveDataCorruptError,
    SaveRepository,
    SaveSlotNotFoundError,
    SaveStatus,
    deserialize_combat_state,
    serialize_combat_state,
)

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


def test_persistence_modules_have_zero_pygame_imports() -> None:
    """Seluruh modul di engine/persistence/ wajib murni Python tanpa Pygame."""
    pdir = PROJECT_ROOT / "engine" / "persistence"
    for py_file in pdir.glob("*.py"):
        assert "pygame" not in _extract_imports(py_file)


def test_list_slots_returns_five_empty_slots_initially(tmp_path: Path) -> None:
    """Awal mula menampilkan 5 slot kosong bernomor Save 1..Save 5."""
    repo = SaveRepository(tmp_path / "saves.db")
    slots = repo.list_slots()
    assert len(slots) == DEFAULT_MAX_SLOTS == 5
    assert [s.slot_id for s in slots] == [1, 2, 3, 4, 5]
    assert [s.label for s in slots] == ["Save 1", "Save 2", "Save 3", "Save 4", "Save 5"]
    assert all(s.is_empty and s.status == SaveStatus.EMPTY.value for s in slots)


def test_save_and_restore_map_progress_unlocks_cloud_stage(tmp_path: Path) -> None:
    """Menyimpan dan memulihkan progres Peta menjaga kabut awan, jalur rel, dan Stability."""
    db_path = tmp_path / "saves.db"
    repo = SaveRepository(db_path)

    mm = StageMapManager()
    mm.select_node("s1_quad")
    mm.complete_active_node(remaining_stability=54)  # +18 heal -> 72
    cfg = get_experiment_preset("m5_part_b")

    saved = repo.upsert_slot(1, mm, cfg, combat_state=None, cloud_fog_enabled=True)
    assert saved.summary.slot_id == 1
    assert saved.summary.status == SaveStatus.MAP.value
    assert saved.summary.current_stage == 1
    assert saved.summary.unlocked_stage == 2
    assert saved.summary.cleared_count == 1
    assert saved.summary.player_stability == 72
    assert saved.summary.last_cleared_node_id == "s1_quad"

    # Buka ulang repositori pada berkas SQLite yang sama (simulasi restart)
    repo2 = SaveRepository(db_path)
    loaded = repo2.require_slot(1)
    mm2 = StageMapManager()
    mm2.load_from_dict(loaded.map_state)
    cfg2 = ExperimentConfig.from_dict(loaded.config_state)

    assert mm2.current_stage == 1
    assert mm2.cleared_node_ids == {"s1_quad"}
    assert mm2.visited_path == ["s1_quad"]
    assert mm2.last_cleared_node_id == "s1_quad"
    assert mm2.player_stability == 72
    assert mm2.get_selectable_node_ids() == ["s2_cubic", "s2_wave"]
    assert cfg2.preset_id == "m5_part_b"
    assert cfg2.initial_partition_n == 8


def test_combat_state_round_trip_preserves_hand_deck_and_numerical_values(tmp_path: Path) -> None:
    """Snapshot tengah pertarungan memulihkan kartu, FLOPS, x_n, galat, dan hasil solver."""
    rng = random.Random(42)
    tm = TurnManager(deck_manager=DeckManager(rng), rng=rng)
    enemy = get_enemy_by_id("quad_sentinel")
    state = CombatState.from_enemy(enemy, deck=build_deck_for_enemy(enemy.enemy_type))
    tm.start_combat(state)

    # Mainkan 1 kartu agar x_n, hand, discard_pile, dan last_result terisi
    playable_idx = next(i for i, c in enumerate(state.hand) if tm.can_play_card(state, c)[0])
    ok, _, _ = tm.play_card(state, playable_idx)
    assert ok is True

    raw = serialize_combat_state(state)
    assert raw is not None
    restored = deserialize_combat_state(raw)
    assert restored is not None

    assert restored.enemy.enemy_id == "quad_sentinel"
    assert restored.flops == state.flops
    assert restored.turn_number == state.turn_number
    assert restored.iteration_count == state.iteration_count
    assert restored.current_x == pytest.approx(state.current_x)
    assert restored.current_error == pytest.approx(state.current_error)
    assert [c.card_id for c in restored.hand] == [c.card_id for c in state.hand]
    assert [c.card_id for c in restored.draw_pile] == [c.card_id for c in state.draw_pile]
    assert [c.card_id for c in restored.discard_pile] == [c.card_id for c in state.discard_pile]
    assert restored.last_result is not None
    assert restored.last_result.method_name == state.last_result.method_name  # type: ignore[union-attr]

    # Simpan ke SQLite sebagai Save 2 dan muat kembali
    repo = SaveRepository(tmp_path / "combat.db")
    mm = StageMapManager()
    mm.select_node("s1_quad")
    rec = repo.upsert_slot(2, mm, ExperimentConfig(), combat_state=state)
    assert rec.summary.status == SaveStatus.COMBAT.value
    assert rec.summary.active_enemy_name == enemy.name
    assert rec.summary.active_turn == state.turn_number
    assert rec.combat_state is not None


def test_roguelike_defeat_clears_combat_and_resets_map_to_w1(tmp_path: Path) -> None:
    """Saat kalah (Stability = 0), aturan roguelike menghapus snapshot combat dan mereset ke W1."""
    repo = SaveRepository(tmp_path / "roguelike.db")
    mm = StageMapManager()
    mm.select_node("s1_quad")
    mm.complete_active_node(60)
    mm.select_node("s2_cubic")
    repo.upsert_slot(3, mm, ExperimentConfig(), combat_state=None)

    defeated = repo.mark_roguelike_defeat(3, ExperimentConfig())
    assert defeated.summary.status == SaveStatus.DEFEAT.value
    assert defeated.summary.current_stage == 0
    assert defeated.summary.unlocked_stage == 1
    assert defeated.summary.cleared_count == 0
    assert defeated.summary.player_stability == 80
    assert defeated.combat_state is None


def test_slot_validation_delete_and_dynamic_expansion(tmp_path: Path) -> None:
    """Memvalidasi rentang slot 1..5, hapus slot, serta perluasan dinamis tanpa migrasi tabel."""
    db_path = tmp_path / "slots.db"
    repo = SaveRepository(db_path, max_slots=5)

    with pytest.raises(InvalidSlotError):
        repo.get_slot(0)
    with pytest.raises(InvalidSlotError):
        repo.get_slot(6)
    with pytest.raises(SaveSlotNotFoundError):
        repo.require_slot(1)

    mm = StageMapManager()
    repo.upsert_slot(1, mm, ExperimentConfig())
    assert repo.next_available_slot_id() == 2
    assert repo.delete_slot(1) is True
    assert repo.delete_slot(1) is False
    assert repo.get_slot(1) is None

    # Uji perluasan dinamis (max_slots=None) di atas tabel SQLite yang sama persis
    dyn_repo = SaveRepository(db_path, max_slots=None)
    dyn_repo.upsert_slot(8, mm, ExperimentConfig())
    loaded_8 = dyn_repo.require_slot(8)
    assert loaded_8.summary.label == "Save 8"


def test_corrupt_json_raises_clear_domain_error(tmp_path: Path) -> None:
    """Payload JSON rusak di database harus memunculkan SaveDataCorruptError secara eksplisit."""
    db_path = tmp_path / "corrupt.db"
    repo = SaveRepository(db_path)
    repo.upsert_slot(1, StageMapManager(), ExperimentConfig())

    with sqlite3.connect(str(db_path)) as conn:
        conn.execute("UPDATE save_slots SET map_state_json = '{rusak' WHERE slot_id = 1")

    with pytest.raises(SaveDataCorruptError):
        repo.get_slot(1)
