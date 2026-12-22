"""Repositori SQLite untuk penyimpanan progres multi-slot Save 1..Save N.

Menggunakan sqlite3 pustaka standar Python (tanpa dependensi eksternal),
transaksi ACID dalam mode WAL, serta parameterized queries untuk keamanan.
Skema database tidak mengunci batas jumlah slot sehingga mudah diperluas ke
mode dinamis di masa depan tanpa migrasi tabel.
"""

from __future__ import annotations

import json
import os
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import MAX_PLAYER_STABILITY
from engine.combat.experiment_config import ExperimentConfig
from engine.combat.map_manager import StageMapManager
from engine.combat.models import CombatState
from engine.persistence.models import (
    DEFAULT_MAX_SLOTS,
    SAVE_SCHEMA_VERSION,
    InvalidSlotError,
    SaveDataCorruptError,
    SaveRecord,
    SaveSlotNotFoundError,
    SaveSlotSummary,
    SaveStatus,
)
from engine.persistence.serializer import (
    compute_unlocked_stage,
    serialize_combat_state,
)

_CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS save_slots (
    slot_id INTEGER PRIMARY KEY,
    schema_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL,
    current_stage INTEGER NOT NULL DEFAULT 0,
    unlocked_stage INTEGER NOT NULL DEFAULT 1,
    cleared_count INTEGER NOT NULL DEFAULT 0,
    total_stages INTEGER NOT NULL DEFAULT 5,
    player_stability INTEGER NOT NULL DEFAULT 80,
    max_stability INTEGER NOT NULL DEFAULT 80,
    active_node_id TEXT,
    active_enemy_name TEXT,
    active_turn INTEGER NOT NULL DEFAULT 0,
    last_cleared_node_id TEXT,
    preset_name TEXT NOT NULL DEFAULT 'Standar (Default)',
    map_state_json TEXT NOT NULL,
    config_json TEXT NOT NULL,
    combat_state_json TEXT,
    cloud_fog_enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
)
"""


def get_default_db_path() -> Path:
    """Menentukan lokasi berkas SQLite yang aman untuk mode dev maupun bundle .exe."""
    if getattr(sys, "frozen", False):
        local_app_data = os.environ.get("LOCALAPPDATA")
        if local_app_data:
            base = Path(local_app_data) / "DedotDerailTheError" / "saves"
        else:
            base = Path(sys.executable).resolve().parent / "saves"
    else:
        base = Path(__file__).resolve().parents[2] / "saves"
    return base / "dedot_saves.db"


def _utc_now_iso() -> str:
    """Mengembalikan stempel waktu ISO-8601 UTC yang terurut secara leksikografis."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


class SaveRepository:
    """Repositori CRUD berbasis SQLite untuk progres Peta dan Pertarungan."""

    def __init__(
        self,
        db_path: Path | str | None = None,
        *,
        max_slots: int | None = DEFAULT_MAX_SLOTS,
    ) -> None:
        self.db_path: Path = Path(db_path) if db_path is not None else get_default_db_path()
        if max_slots is not None and max_slots < 1:
            raise InvalidSlotError("max_slots harus >= 1 atau None untuk mode dinamis.")
        self.max_slots: int | None = max_slots
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=5.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(_CREATE_TABLE_SQL)

    def validate_slot_id(self, slot_id: int) -> int:
        """Memvalidasi nomor slot agar selalu integer positif dalam batas max_slots."""
        if isinstance(slot_id, bool) or not isinstance(slot_id, int):
            raise InvalidSlotError(f"Nomor slot harus berupa bilangan bulat, diterima: {slot_id!r}")
        if slot_id < 1:
            raise InvalidSlotError(f"Nomor slot minimal 1, diterima: {slot_id}")
        if self.max_slots is not None and slot_id > self.max_slots:
            raise InvalidSlotError(
                f"Nomor slot {slot_id} melebihi batas {self.max_slots} slot (Save 1 - Save {self.max_slots})."
            )
        return slot_id

    @staticmethod
    def _row_to_summary(row: sqlite3.Row) -> SaveSlotSummary:
        slot_id = int(row["slot_id"])
        return SaveSlotSummary(
            slot_id=slot_id,
            label=f"Save {slot_id}",
            is_empty=False,
            status=str(row["status"]),
            current_stage=int(row["current_stage"]),
            unlocked_stage=int(row["unlocked_stage"]),
            cleared_count=int(row["cleared_count"]),
            total_stages=int(row["total_stages"]),
            player_stability=int(row["player_stability"]),
            max_stability=int(row["max_stability"]),
            active_node_id=row["active_node_id"],
            active_enemy_name=row["active_enemy_name"],
            active_turn=int(row["active_turn"]),
            last_cleared_node_id=row["last_cleared_node_id"],
            preset_name=str(row["preset_name"]),
            cloud_fog_enabled=bool(row["cloud_fog_enabled"]),
            created_at=str(row["created_at"]),
            updated_at=str(row["updated_at"]),
        )

    @classmethod
    def _row_to_record(cls, row: sqlite3.Row) -> SaveRecord:
        try:
            map_state = json.loads(row["map_state_json"])
            config_state = json.loads(row["config_json"])
            combat_raw = row["combat_state_json"]
            combat_state = json.loads(combat_raw) if combat_raw is not None else None
        except (TypeError, json.JSONDecodeError) as exc:
            raise SaveDataCorruptError(
                f"Data JSON pada Save {row['slot_id']} rusak: {exc}"
            ) from exc

        if not isinstance(map_state, dict) or not isinstance(config_state, dict):
            raise SaveDataCorruptError(f"Struktur JSON pada Save {row['slot_id']} tidak valid.")
        if combat_state is not None and not isinstance(combat_state, dict):
            combat_state = None

        return SaveRecord(
            summary=cls._row_to_summary(row),
            schema_version=int(row["schema_version"]),
            map_state=map_state,
            config_state=config_state,
            combat_state=combat_state,
        )

    def list_slots(self) -> list[SaveSlotSummary]:
        """Mengembalikan daftar seluruh slot (termasuk slot kosong saat max_slots aktif)."""
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM save_slots ORDER BY slot_id ASC"
            ).fetchall()

        existing = {int(r["slot_id"]): self._row_to_summary(r) for r in rows}
        if self.max_slots is None:
            return [existing[sid] for sid in sorted(existing.keys())]

        result: list[SaveSlotSummary] = []
        for sid in range(1, self.max_slots + 1):
            result.append(existing.get(sid, SaveSlotSummary.empty(sid)))
        for extra_sid in sorted(sid for sid in existing if sid > self.max_slots):
            result.append(existing[extra_sid])
        return result

    def get_slot(self, slot_id: int) -> SaveRecord | None:
        """Mengambil rekaman lengkap satu slot; mengembalikan None jika slot kosong."""
        sid = self.validate_slot_id(slot_id)
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM save_slots WHERE slot_id = ?",
                (sid,),
            ).fetchone()
        if row is None:
            return None
        return self._row_to_record(row)

    def require_slot(self, slot_id: int) -> SaveRecord:
        """Mengambil slot atau melempar SaveSlotNotFoundError bila slot kosong."""
        rec = self.get_slot(slot_id)
        if rec is None:
            raise SaveSlotNotFoundError(f"Save {slot_id} masih kosong.")
        return rec

    def next_available_slot_id(self) -> int:
        """Mencari nomor slot kosong terkecil untuk Permainan Baru."""
        with self._connect() as conn:
            rows = conn.execute("SELECT slot_id FROM save_slots").fetchall()
        used = {int(r["slot_id"]) for r in rows}
        if self.max_slots is None:
            sid = 1
            while sid in used:
                sid += 1
            return sid
        for sid in range(1, self.max_slots + 1):
            if sid not in used:
                return sid
        raise InvalidSlotError(
            f"Seluruh {self.max_slots} slot sudah terisi. Pilih slot untuk ditimpa atau hapus salah satu slot."
        )

    def upsert_slot(
        self,
        slot_id: int,
        map_manager: StageMapManager,
        exp_config: ExperimentConfig,
        combat_state: CombatState | None = None,
        *,
        status_override: SaveStatus | None = None,
        cloud_fog_enabled: bool = True,
        reset_created_at: bool = False,
    ) -> SaveRecord:
        """Menyimpan atau memperbarui state Peta, Konfigurasi Lab, dan Pertarungan ke SQLite."""
        sid = self.validate_slot_id(slot_id)
        now = _utc_now_iso()

        # Tentukan status & payload pertarungan berdasarkan kondisi sesi
        in_live_combat = (
            combat_state is not None
            and not combat_state.is_victory
            and not combat_state.is_defeat
        )
        if status_override is not None:
            status = status_override.value
        elif combat_state is not None and combat_state.is_defeat:
            status = SaveStatus.DEFEAT.value
        elif map_manager.is_run_victory:
            status = SaveStatus.VICTORY.value
        elif in_live_combat:
            status = SaveStatus.COMBAT.value
        else:
            status = SaveStatus.MAP.value

        persist_combat = combat_state if (status == SaveStatus.COMBAT.value and in_live_combat) else None
        combat_dict = serialize_combat_state(persist_combat)

        map_dict = map_manager.to_dict()
        config_dict = exp_config.to_dict()
        unlocked_stage = compute_unlocked_stage(map_manager)
        stability = (
            int(persist_combat.player_stability)
            if persist_combat is not None
            else int(map_manager.player_stability)
        )
        max_stab = (
            int(persist_combat.max_stability)
            if persist_combat is not None
            else int(map_manager.max_stability)
        )
        active_enemy_name = persist_combat.enemy.name if persist_combat is not None else None
        active_turn = int(persist_combat.turn_number) if persist_combat is not None else 0

        map_json = json.dumps(map_dict, ensure_ascii=False)
        config_json = json.dumps(config_dict, ensure_ascii=False)
        combat_json = json.dumps(combat_dict, ensure_ascii=False) if combat_dict is not None else None

        with self._connect() as conn:
            created_at = now
            if not reset_created_at:
                existing = conn.execute(
                    "SELECT created_at FROM save_slots WHERE slot_id = ?",
                    (sid,),
                ).fetchone()
                if existing is not None and existing["created_at"]:
                    created_at = str(existing["created_at"])

            conn.execute(
                """
                INSERT INTO save_slots (
                    slot_id, schema_version, status, current_stage, unlocked_stage,
                    cleared_count, total_stages, player_stability, max_stability,
                    active_node_id, active_enemy_name, active_turn, last_cleared_node_id,
                    preset_name, map_state_json, config_json, combat_state_json,
                    cloud_fog_enabled, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(slot_id) DO UPDATE SET
                    schema_version = excluded.schema_version,
                    status = excluded.status,
                    current_stage = excluded.current_stage,
                    unlocked_stage = excluded.unlocked_stage,
                    cleared_count = excluded.cleared_count,
                    total_stages = excluded.total_stages,
                    player_stability = excluded.player_stability,
                    max_stability = excluded.max_stability,
                    active_node_id = excluded.active_node_id,
                    active_enemy_name = excluded.active_enemy_name,
                    active_turn = excluded.active_turn,
                    last_cleared_node_id = excluded.last_cleared_node_id,
                    preset_name = excluded.preset_name,
                    map_state_json = excluded.map_state_json,
                    config_json = excluded.config_json,
                    combat_state_json = excluded.combat_state_json,
                    cloud_fog_enabled = excluded.cloud_fog_enabled,
                    created_at = excluded.created_at,
                    updated_at = excluded.updated_at
                """,
                (
                    sid,
                    SAVE_SCHEMA_VERSION,
                    status,
                    int(map_manager.current_stage),
                    int(unlocked_stage),
                    len(map_manager.cleared_node_ids),
                    int(map_manager.total_stages),
                    stability,
                    max_stab,
                    map_manager.active_node_id,
                    active_enemy_name,
                    active_turn,
                    map_manager.last_cleared_node_id,
                    exp_config.preset_name,
                    map_json,
                    config_json,
                    combat_json,
                    1 if cloud_fog_enabled else 0,
                    created_at,
                    now,
                ),
            )
            row = conn.execute(
                "SELECT * FROM save_slots WHERE slot_id = ?",
                (sid,),
            ).fetchone()

        assert row is not None
        return self._row_to_record(row)

    def mark_roguelike_defeat(
        self,
        slot_id: int,
        exp_config: ExperimentConfig,
        *,
        cloud_fog_enabled: bool = True,
    ) -> SaveRecord:
        """Menerapkan aturan roguelike saat kalah: hapus snapshot pertarungan & reset progres ke W1."""
        fresh_map = StageMapManager(max_stability=MAX_PLAYER_STABILITY)
        return self.upsert_slot(
            slot_id=slot_id,
            map_manager=fresh_map,
            exp_config=exp_config,
            combat_state=None,
            status_override=SaveStatus.DEFEAT,
            cloud_fog_enabled=cloud_fog_enabled,
            reset_created_at=False,
        )

    def delete_slot(self, slot_id: int) -> bool:
        """Menghapus data pada slot tertentu; mengembalikan True jika sebelumnya terisi."""
        sid = self.validate_slot_id(slot_id)
        with self._connect() as conn:
            cursor = conn.execute(
                "DELETE FROM save_slots WHERE slot_id = ?",
                (sid,),
            )
            return cursor.rowcount > 0
