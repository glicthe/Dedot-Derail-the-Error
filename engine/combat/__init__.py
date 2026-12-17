"""Ekspor model data inti, pengelola dek, giliran, peta tahap, dan penasihat petunjuk."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from engine.combat.models import (
    Card,
    CardType,
    CombatState,
    Enemy,
    EnemyType,
    NumericalModule,
    NumericalResult,
)

if TYPE_CHECKING:
    from engine.combat.deck_manager import DeckManager
    from engine.combat.hint_advisor import (
        CardHint,
        HintRecommendation,
        generate_combat_hint,
    )
    from engine.combat.map_manager import MapNode, StageMapManager
    from engine.combat.turn_manager import TurnManager

__all__ = [
    "Card",
    "CardHint",
    "CardType",
    "CombatState",
    "DeckManager",
    "Enemy",
    "EnemyType",
    "HintRecommendation",
    "MapNode",
    "NumericalModule",
    "NumericalResult",
    "StageMapManager",
    "TurnManager",
    "generate_combat_hint",
]


def __getattr__(name: str) -> Any:
    """Memuat DeckManager, TurnManager, hint_advisor, dan map_manager secara malas."""
    if name == "DeckManager":
        from engine.combat.deck_manager import DeckManager

        return DeckManager
    if name == "TurnManager":
        from engine.combat.turn_manager import TurnManager

        return TurnManager
    if name in ("CardHint", "HintRecommendation", "generate_combat_hint"):
        from engine.combat import hint_advisor

        return getattr(hint_advisor, name)
    if name in ("MapNode", "StageMapManager"):
        from engine.combat import map_manager

        return getattr(map_manager, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
