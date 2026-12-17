"""Pengelola dek kartu (murni Python, tanpa import Pygame).

Mengatur Draw Pile, Hand, Discard Pile, Exhaust Pile, kocok ulang otomatis,
pengintipan kartu teratas, serta penyisipan kartu Status penalti galat.
"""

from __future__ import annotations

import random

from config import INITIAL_HAND_SIZE
from data.cards import create_card
from engine.combat.models import Card, CardType, CombatState


class DeckManager:
    """Mengelola siklus hidup kartu di dalam CombatState."""

    def __init__(self, rng: random.Random | None = None) -> None:
        self._rng = rng if rng is not None else random.Random()

    def shuffle_draw_pile(self, state: CombatState) -> None:
        """Mengocok urutan kartu di dalam Draw Pile."""
        self._rng.shuffle(state.draw_pile)

    def reshuffle_discard_into_draw(self, state: CombatState) -> int:
        """Memindahkan seluruh Discard Pile ke Draw Pile lalu mengocoknya."""
        if not state.discard_pile:
            return 0
        moved = len(state.discard_pile)
        state.draw_pile.extend(state.discard_pile)
        state.discard_pile.clear()
        self.shuffle_draw_pile(state)
        return moved

    def draw_cards(
        self,
        state: CombatState,
        count: int = INITIAL_HAND_SIZE,
        max_hand_size: int = 8,
    ) -> list[Card]:
        """Menarik hingga `count` kartu dari Draw Pile ke Hand dengan kocok ulang otomatis."""
        drawn: list[Card] = []
        for _ in range(max(0, count)):
            if len(state.hand) >= max_hand_size:
                break
            if not state.draw_pile:
                if not state.discard_pile:
                    break
                self.reshuffle_discard_into_draw(state)
            if not state.draw_pile:
                break
            card = state.draw_pile.pop(0)
            state.hand.append(card)
            drawn.append(card)
        return drawn

    def discard_card(self, state: CombatState, card: Card) -> bool:
        """Memindahkan satu kartu dari Hand ke Exhaust (jika exhaust=True) atau Discard Pile."""
        idx = self._find_card_index(state.hand, card)
        if idx is None:
            return False
        removed = state.hand.pop(idx)
        if removed.exhaust:
            state.exhaust_pile.append(removed)
        else:
            state.discard_pile.append(removed)
        return True

    def exhaust_card(self, state: CombatState, card: Card) -> bool:
        """Memindahkan satu kartu dari Hand atau Discard Pile ke Exhaust Pile."""
        idx = self._find_card_index(state.hand, card)
        if idx is not None:
            state.exhaust_pile.append(state.hand.pop(idx))
            return True
        idx_d = self._find_card_index(state.discard_pile, card)
        if idx_d is not None:
            state.exhaust_pile.append(state.discard_pile.pop(idx_d))
            return True
        return False

    def discard_hand(self, state: CombatState) -> int:
        """Membuang seluruh kartu tersisa di Hand ke Discard Pile pada akhir giliran."""
        count = len(state.hand)
        if count == 0:
            return 0
        state.discard_pile.extend(state.hand)
        state.hand.clear()
        return count

    def inject_status_card(
        self,
        state: CombatState,
        status_card_id: str,
        count: int = 1,
        destination: str = "discard",
    ) -> list[Card]:
        """Menyisipkan kartu Status (mis. Truncation Error) ke tumpukan target."""
        inserted: list[Card] = []
        for _ in range(max(0, count)):
            card = create_card(status_card_id)
            if destination == "draw":
                state.draw_pile.append(card)
            elif destination == "hand":
                state.hand.append(card)
            else:
                state.discard_pile.append(card)
            inserted.append(card)
        return inserted

    def peek_top_draw(self, state: CombatState) -> Card | None:
        """Mengintip kartu paling atas di Draw Pile tanpa menariknya."""
        if not state.draw_pile:
            return None
        return state.draw_pile[0]

    def get_last_playable_discard(
        self,
        state: CombatState,
        exclude_method_keys: tuple[str, ...] = ("backward_diff",),
    ) -> Card | None:
        """Mencari kartu terbaru di Discard Pile yang bisa dipicu ulang."""
        for card in reversed(state.discard_pile):
            if (
                not card.unplayable
                and card.card_type != CardType.STATUS
                and card.method_key not in exclude_method_keys
            ):
                return card
        return None

    @staticmethod
    def _find_card_index(pile: list[Card], card: Card) -> int | None:
        """Mencari indeks kartu berdasarkan identitas objek terlebih dahulu."""
        for idx, item in enumerate(pile):
            if item is card:
                return idx
        for idx, item in enumerate(pile):
            if item == card:
                return idx
        return None
