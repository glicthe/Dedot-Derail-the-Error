"""Model data dan exception domain untuk sistem persistensi Save & Load.

Murni Python tanpa dependensi Pygame/Web agar dapat dipakai bersama oleh
server API, antarmuka 2.5D, maupun antarmuka klasik bila dibutuhkan.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any

from config import MAX_PLAYER_STABILITY

DEFAULT_MAX_SLOTS: int = 5
SAVE_SCHEMA_VERSION: int = 1


class SaveStatus(str, Enum):
    """Status terakhir progres yang tersimpan pada sebuah slot."""

    EMPTY = "EMPTY"
    MAP = "MAP"
    COMBAT = "COMBAT"
    VICTORY = "VICTORY"
    DEFEAT = "DEFEAT"


class PersistenceError(Exception):
    """Basis seluruh galat pada lapisan persistensi Save/Load."""


class InvalidSlotError(PersistenceError, ValueError):
    """Slot save yang diminta berada di luar rentang valid atau tidak sah."""


class SaveSlotNotFoundError(PersistenceError, KeyError):
    """Slot save belum memiliki data untuk dimuat atau dihapus."""


class SaveDataCorruptError(PersistenceError, ValueError):
    """Payload JSON tersimpan rusak dan tidak dapat dipulihkan."""


@dataclass(frozen=True)
class SaveSlotSummary:
    """Ringkasan slot save (Save 1 .. Save N) untuk ditampilkan pada antarmuka."""

    slot_id: int
    label: str
    is_empty: bool
    status: str = SaveStatus.EMPTY.value
    current_stage: int = 0
    unlocked_stage: int = 1
    cleared_count: int = 0
    total_stages: int = 5
    player_stability: int = MAX_PLAYER_STABILITY
    max_stability: int = MAX_PLAYER_STABILITY
    active_node_id: str | None = None
    active_enemy_name: str | None = None
    active_turn: int = 0
    last_cleared_node_id: str | None = None
    preset_name: str = "Standar (Default)"
    cloud_fog_enabled: bool = True
    created_at: str | None = None
    updated_at: str | None = None

    @classmethod
    def empty(cls, slot_id: int) -> SaveSlotSummary:
        """Membuat ringkasan slot kosong bernomor Save 1..N."""
        return cls(
            slot_id=slot_id,
            label=f"Save {slot_id}",
            is_empty=True,
            status=SaveStatus.EMPTY.value,
        )

    def to_dict(self) -> dict[str, Any]:
        """Mengonversi ringkasan slot ke dictionary JSON-safe."""
        return {
            "slot_id": self.slot_id,
            "label": self.label,
            "is_empty": self.is_empty,
            "status": self.status,
            "current_stage": self.current_stage,
            "unlocked_stage": self.unlocked_stage,
            "cleared_count": self.cleared_count,
            "total_stages": self.total_stages,
            "player_stability": self.player_stability,
            "max_stability": self.max_stability,
            "active_node_id": self.active_node_id,
            "active_enemy_name": self.active_enemy_name,
            "active_turn": self.active_turn,
            "last_cleared_node_id": self.last_cleared_node_id,
            "preset_name": self.preset_name,
            "cloud_fog_enabled": self.cloud_fog_enabled,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


@dataclass(frozen=True)
class SaveRecord:
    """Rekaman lengkap 1 slot save berisi ringkasan beserta payload state."""

    summary: SaveSlotSummary
    schema_version: int
    map_state: dict[str, Any]
    config_state: dict[str, Any]
    combat_state: dict[str, Any] | None = None
