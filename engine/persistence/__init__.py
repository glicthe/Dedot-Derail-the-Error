"""Paket persistensi Save & Load berbasis SQLite untuk Dedot: Derail the Error."""

from __future__ import annotations

from engine.persistence.models import (
    DEFAULT_MAX_SLOTS,
    SAVE_SCHEMA_VERSION,
    InvalidSlotError,
    PersistenceError,
    SaveDataCorruptError,
    SaveRecord,
    SaveSlotNotFoundError,
    SaveSlotSummary,
    SaveStatus,
)
from engine.persistence.repository import SaveRepository, get_default_db_path
from engine.persistence.serializer import (
    compute_unlocked_stage,
    deserialize_card,
    deserialize_combat_state,
    deserialize_numerical_result,
    serialize_card,
    serialize_combat_state,
    serialize_numerical_result,
)

__all__ = [
    "DEFAULT_MAX_SLOTS",
    "SAVE_SCHEMA_VERSION",
    "InvalidSlotError",
    "PersistenceError",
    "SaveDataCorruptError",
    "SaveRecord",
    "SaveRepository",
    "SaveSlotNotFoundError",
    "SaveSlotSummary",
    "SaveStatus",
    "compute_unlocked_stage",
    "deserialize_card",
    "deserialize_combat_state",
    "deserialize_numerical_result",
    "get_default_db_path",
    "serialize_card",
    "serialize_combat_state",
    "serialize_numerical_result",
]
