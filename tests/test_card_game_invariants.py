"""Pengujian invarian & keseimbangan deckbuilder sesuai skill `card-game`.

Menerapkan seluruh syarat verifikasi Workflow Step 6 pada `.agents/skills/card-game/SKILL.md`:
1. Konservasi zona 10.000 aksi acak legal: setiap instance kartu selalu berada di tepat satu zona
   (draw_pile, hand, discard_pile, exhaust_pile) tanpa pernah hilang atau terduplikasi.
2. Uji keseragaman pengocokan Fisher-Yates (24.000 kocokan dek 4 kartu -> chi-square < 41.6, df=23, p>0.01).
3. Determinisme seed replay: seed sama + urutan aksi sama -> hash state akhir identik 100%.
4. Simulasi greedy bot pada musuh tahap awal untuk memverifikasi keseimbangan giliran & blok.
"""

from __future__ import annotations

import hashlib
import itertools
import json
import random
from collections import Counter

from data.cards import build_deck_for_enemy, create_card
from data.enemies import get_enemy_by_id
from engine.combat.deck_manager import DeckManager
from engine.combat.models import CardType, CombatState
from engine.combat.turn_manager import TurnManager


def _collect_zone_ids(state: CombatState) -> list[int]:
    return (
        [id(c) for c in state.draw_pile]
        + [id(c) for c in state.hand]
        + [id(c) for c in state.discard_pile]
        + [id(c) for c in state.exhaust_pile]
    )


def test_zone_conservation_10000_random_legal_actions() -> None:
    """Setelah 10.000 aksi legal acak, tiap instance kartu berada di tepat 1 zona (tanpa duplikat/hilang)."""
    rng = random.Random(20261221)
    enemy = get_enemy_by_id("quad_sentinel")
    deck = build_deck_for_enemy(enemy)
    state = CombatState(enemy=enemy, draw_pile=list(deck))
    dm = DeckManager(rng=rng)
    dm.shuffle_draw_pile(state)
    dm.draw_cards(state, 5)

    tracked_ids = set(_collect_zone_ids(state))
    assert len(tracked_ids) == len(deck)

    for step in range(10_000):
        roll = rng.random()
        if roll < 0.45 and state.hand:
            card = rng.choice(state.hand)
            assert dm.discard_card(state, card)
        elif roll < 0.72:
            dm.draw_cards(state, rng.randint(1, 3))
        elif roll < 0.90:
            dm.discard_hand(state)
            dm.draw_cards(state, 5)
        elif roll < 0.96 and state.exhaust_pile:
            # Simulasi pemulihan antar-pertarungan sambil tetap menjaga keunikan instance
            recycled = state.exhaust_pile.pop()
            state.discard_pile.append(recycled)
        else:
            dm.reshuffle_discard_into_draw(state)

        all_ids = _collect_zone_ids(state)
        assert len(all_ids) == len(tracked_ids), f"Jumlah kartu berubah pada langkah {step}"
        assert len(set(all_ids)) == len(all_ids), f"Duplikasi instance kartu pada langkah {step}"
        assert set(all_ids) == tracked_ids, f"Identitas kartu melenceng pada langkah {step}"


def test_shuffle_uniformity_chi_square_24000_runs() -> None:
    """24.000 kocokan Fisher-Yates pada 4 kartu harus seragam (chi-square < 41.6 pada df=23, p>0.01)."""
    rng = random.Random(42069)
    dm = DeckManager(rng=rng)
    enemy = get_enemy_by_id("quad_sentinel")
    base_ids = ["bisection", "newton_raphson", "trapezoid_block", "central_diff"]
    counts: Counter[tuple[str, ...]] = Counter()

    for _ in range(24_000):
        cards = [create_card(cid) for cid in base_ids]
        st = CombatState(enemy=enemy, draw_pile=cards)
        dm.shuffle_draw_pile(st)
        counts[tuple(c.card_id for c in st.draw_pile)] += 1

    all_perms = list(itertools.permutations(base_ids))
    assert len(all_perms) == 24
    expected = 24_000 / 24.0  # 1000.0
    chi_sq = sum(((counts[p] - expected) ** 2) / expected for p in all_perms)
    assert chi_sq < 41.6, f"Shuffle bias terdeteksi: chi_sq={chi_sq:.2f} >= 41.6"


def test_deterministic_seeded_replay_hash() -> None:
    """Seed dan urutan aksi identik harus menghasilkan hash CombatState akhir yang identik."""

    def run_trace(seed: int) -> str:
        rng = random.Random(seed)
        enemy = get_enemy_by_id("optimization_boss")
        state = CombatState(enemy=enemy, draw_pile=build_deck_for_enemy(enemy))
        tm = TurnManager(deck_manager=DeckManager(rng=rng), rng=rng)
        tm.start_combat(state)

        for _ in range(6):
            if state.is_victory or state.is_defeat:
                break
            for idx in range(len(state.hand) - 1, -1, -1):
                if idx < len(state.hand):
                    card = state.hand[idx]
                    ok, _ = tm.can_play_card(state, card)
                    if ok:
                        tm.play_card(state, idx)
            if not state.is_victory and not state.is_defeat:
                tm.end_player_turn(state)

        payload = {
            "turn": state.turn_number,
            "iter": state.iteration_count,
            "stability": state.player_stability,
            "x": round(state.current_x, 8),
            "err": round(state.current_error, 8),
            "temp": round(state.temperature, 8),
            "hand": [c.card_id for c in state.hand],
            "discard": [c.card_id for c in state.discard_pile],
            "draw": [c.card_id for c in state.draw_pile],
        }
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()

    h1 = run_trace(1337)
    h2 = run_trace(1337)
    assert h1 == h2


def test_starter_deck_bot_pacing_root_enemy() -> None:
    """Bot taktis sederhana pada dek starter dapat menaklukkan musuh tahap 1 tanpa kehabisan Stability."""
    rng = random.Random(77)
    enemy = get_enemy_by_id("quad_sentinel")
    state = CombatState(enemy=enemy, draw_pile=build_deck_for_enemy(enemy))
    tm = TurnManager(deck_manager=DeckManager(rng=rng), rng=rng)
    tm.start_combat(state)

    for _ in range(18):
        if state.is_victory or state.is_defeat:
            break
        # Prioritaskan pertahanan bila block < intent, lalu serangan root-finding akurat
        for _play in range(5):
            if state.is_victory or state.is_defeat:
                break
            intent_dmg = float((state.current_intent or {}).get("damage", 8.0))
            picked: int | None = None
            for i, c in enumerate(state.hand):
                ok, _ = tm.can_play_card(state, c)
                if not ok:
                    continue
                if state.block < intent_dmg and c.method_key in ("simpson_integration", "trapezoid_integration"):
                    picked = i
                    break
            if picked is None:
                for i, c in enumerate(state.hand):
                    ok, _ = tm.can_play_card(state, c)
                    if ok and c.card_type in (CardType.ATTACK, CardType.MODIFIER):
                        picked = i
                        break
            if picked is None:
                break
            tm.play_card(state, picked)
        if not state.is_victory and not state.is_defeat:
            tm.end_player_turn(state)

    assert state.is_victory, f"Bot gagal menaklukkan musuh tahap 1 (err={state.current_error}, hp={state.player_stability})"
    assert state.turn_number <= 15
    assert state.player_stability > 0
