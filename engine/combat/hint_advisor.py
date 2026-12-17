"""Penasihat taktis murni Python untuk fitur Petunjuk Kartu [I] (tanpa Pygame).

Menganalisis tipe musuh, posisi x_n, kemiringan gradien, perisai gelombang,
paritas partisi integrasi, dan kartu di tangan untuk memberi rekomendasi kartu
serta kombinasi serangan yang akurat secara matematis.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from config import NEWTON_DERIVATIVE_MIN
from engine.combat.models import Card, CardType, CombatState, EnemyType


@dataclass
class CardHint:
    """Rekomendasi satu kartu yang saat ini tersedia dan dapat dimainkan di tangan."""

    hand_index: int
    card_id: str
    card_name: str
    flops_cost: int
    priority_label: str
    reason: str


@dataclass
class HintRecommendation:
    """Paket lengkap analisis strategi, peringatan guard, kartu, dan kombo."""

    title: str
    enemy_analysis: str
    live_warnings: list[str] = field(default_factory=list)
    recommended_cards: list[CardHint] = field(default_factory=list)
    recommended_combos: list[str] = field(default_factory=list)
    recommended_hand_indices: list[int] = field(default_factory=list)


def _estimate_slope(state: CombatState) -> float | None:
    """Mengestimasi f'(x_n) secara aman dari turunan analitik atau beda terpusat."""
    enemy = state.enemy
    x = state.current_x
    if not math.isfinite(x):
        return None
    try:
        if enemy.derivative_func is not None:
            val = float(enemy.derivative_func(x))
            return val if math.isfinite(val) else None
        h = 1e-4
        val = (float(enemy.func(x + h)) - float(enemy.func(x - h))) / (2.0 * h)
        return val if math.isfinite(val) else None
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        return None


def _safe_bracket_valid(state: CombatState) -> bool:
    """Memeriksa apakah bracket [a, b] memenuhi syarat Bisection f(a)*f(b) <= 0."""
    if state.bracket_a is None or state.bracket_b is None:
        return False
    try:
        fa = float(state.enemy.func(state.bracket_a))
        fb = float(state.enemy.func(state.bracket_b))
        return math.isfinite(fa) and math.isfinite(fb) and (fa * fb <= 0.0)
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        return False


def _last_playable_discard(state: CombatState) -> Card | None:
    """Mencari kartu terbaru di Discard Pile selain Status dan Beda Mundur."""
    for card in reversed(state.discard_pile):
        if (
            not card.unplayable
            and card.card_type != CardType.STATUS
            and card.method_key != "backward_diff"
        ):
            return card
    return None


def generate_combat_hint(state: CombatState) -> HintRecommendation:
    """Menghasilkan rekomendasi kartu dan kombo kontekstual berdasarkan state terkini."""
    enemy = state.enemy
    slope = _estimate_slope(state)
    slope_flat = (slope is not None) and (abs(slope) < max(0.15, NEWTON_DERIVATIVE_MIN * 3.0))

    incoming_dmg = float(state.current_intent.get("damage", 0.0))
    unblocked_dmg = max(0.0, incoming_dmg - state.block)
    needs_defense = (unblocked_dmg >= 8.0 and state.block == 0.0) or (
        state.player_stability <= 40 and unblocked_dmg > 2.0
    )

    has_simpson = any(c.method_key == "simpson_integration" and not c.unplayable for c in state.hand)
    has_attack_after_central = any(
        c.card_type == CardType.ATTACK and not c.unplayable and c.flops_cost <= max(0, state.flops - 1)
        for c in state.hand
    )
    last_discard = _last_playable_discard(state)

    warnings: list[str] = []
    combos: list[str] = []

    if enemy.enemy_type == EnemyType.WAVE_SHIELD:
        if state.active_shield > 0.0:
            analysis = (
                f"Musuh dilindungi Perisai Gelombang ({state.active_shield:.0f}). "
                "Serangan akar tidak akan mengurangi galat sebelum perisai dipecah!"
            )
            warnings.append(
                "Perisai Gelombang aktif: utamakan Dekomposisi Fourier (2 FLOPS) terlebih dahulu."
            )
            combos = [
                "Dekomposisi Fourier (2 FLOPS) -> Deret Taylor (1 FLOPS) untuk menekan galat sisa.",
                "Integrasi Trapesium / Simpson 1/3 (2 FLOPS) + Beda Maju (1 FLOPS) untuk bertahan.",
            ]
        else:
            analysis = (
                "Perisai Gelombang sudah hancur! Naikkan orde Deret Taylor atau gunakan "
                "pencarian akar hingga galat < epsilon."
            )
            combos = [
                "Deret Taylor (1 FLOPS) -> Deret Taylor (1 FLOPS) -> Beda Mundur (1 FLOPS).",
                "Beda Terpusat (1 FLOPS) -> Newton-Raphson (2 FLOPS) untuk penutupan cepat.",
            ]

    elif enemy.enemy_type == EnemyType.ROOT_FINDING:
        analysis = (
            f"Targetnya adalah mencari akar f(x) = 0 pada {enemy.formula_str} "
            f"(posisi x_n = {state.current_x:.4f}, galat = {state.current_error:.4f})."
        )
        if slope_flat and slope is not None:
            warnings.append(
                f"BAHAYA DIVERGENSI: Gradien |f'(x_n)| = {abs(slope):.4f} sangat datar! "
                "Hindari Newton-Raphson dan pilih Metode Bisection."
            )
        combos = [
            "Beda Terpusat (1 FLOPS) -> Newton-Raphson (2 FLOPS) untuk 2x lompatan kuadratik.",
            "Metode Bisection (1 FLOPS) -> Newton-Raphson (2 FLOPS) agar aman lalu cepat.",
            "Metode Bisection (1 FLOPS) -> Beda Mundur (1 FLOPS) untuk menyusutkan interval dua kali.",
        ]

    elif enemy.enemy_type == EnemyType.ODE_GROWTH:
        analysis = (
            f"Sistem PDB {enemy.formula_str} berada di t={state.ode_t:.2f}, y={state.ode_y:.4f}. "
            "Tekan nilai y(t) menuju 0 di bawah toleransi epsilon."
        )
        combos = [
            "Runge-Kutta RK4 (3 FLOPS) untuk penurunan presisi tinggi O(h^4) bebas Round-off Error.",
            "Beda Terpusat (1 FLOPS) -> Langkah Euler (1 FLOPS) -> Beda Mundur (1 FLOPS).",
            "Integrasi Trapesium / Simpson 1/3 (2 FLOPS) untuk menahan serangan laju pertumbuhan.",
        ]

    else:  # OPTIMIZATION_BOSS
        if state.current_x > 0.0:
            analysis = (
                f"Boss Multi-Lembah! Posisi x_n = {state.current_x:.4f} berada di lembah kanan "
                "(jebakan Local Minimum ~1.955). Anda harus melompat ke lembah kiri!"
            )
            warnings.append(
                "Gradient Descent saja di sisi kanan akan terjebak di Local Minimum. Gunakan Simulated Annealing!"
            )
            combos = [
                "Simulated Annealing (2 FLOPS) -> Gradient Descent (1 FLOPS) setelah masuk lembah kiri.",
                "Turunkan Alpha (0 FLOPS) + Integrasi Simpson 1/3 (2 FLOPS) untuk bertahan aman.",
            ]
        else:
            analysis = (
                f"Berhasil masuk lembah kiri (Global Minimum ~-2.042, posisi x_n = {state.current_x:.4f})! "
                "Gunakan Gradient Descent dengan alpha terkendali untuk menuntaskan Boss."
            )
            combos = [
                "Beda Terpusat (1 FLOPS) -> Gradient Descent (1 FLOPS) -> Beda Mundur (1 FLOPS).",
                "Turunkan Alpha (0 FLOPS) -> Gradient Descent (1 FLOPS) untuk presisi akhir < 0.01.",
            ]
        if state.learning_rate >= 0.25:
            warnings.append(
                f"Learning rate alpha={state.learning_rate:.3f} terlalu besar! "
                "Pakai Turunkan Alpha (0 FLOPS) agar tidak overshoot."
            )

    if has_simpson and state.partition_n % 2 != 0:
        warnings.append(
            f"Partisi saat ini n={state.partition_n} (GANJIL): mainkan Atur Partisi n (0 FLOPS) "
            "agar Simpson 1/3 aktif."
        )
    if needs_defense:
        warnings.append(
            f"Ancaman musuh ~{incoming_dmg:.1f} dmg belum tertutup Blok! "
            "Pertimbangkan kartu Integrasi Numerik."
        )

    scored: list[tuple[int, CardHint]] = []
    for idx, card in enumerate(state.hand):
        if card.unplayable or card.card_type == CardType.STATUS or card.flops_cost > state.flops:
            continue

        score, label, reason = _score_card(
            state=state,
            card=card,
            slope_flat=slope_flat,
            needs_defense=needs_defense,
            has_simpson=has_simpson,
            has_attack_after_central=has_attack_after_central,
            last_discard=last_discard,
        )
        scored.append(
            (
                score,
                CardHint(
                    hand_index=idx,
                    card_id=card.card_id,
                    card_name=card.name,
                    flops_cost=card.flops_cost,
                    priority_label=label,
                    reason=reason,
                ),
            )
        )

    scored.sort(key=lambda item: (-item[0], item[1].flops_cost, item[1].hand_index))
    top_cards = [item[1] for item in scored[:3]]

    if not top_cards:
        warnings.append(
            "FLOPS tersisa tidak cukup untuk memainkan kartu di tangan — tekan [E] (Akhiri Giliran) "
            "untuk mengisi ulang 3 FLOPS."
        )

    return HintRecommendation(
        title=f"Petunjuk Strategi — {enemy.name}",
        enemy_analysis=analysis,
        live_warnings=warnings,
        recommended_cards=top_cards,
        recommended_combos=combos,
        recommended_hand_indices=[c.hand_index for c in top_cards],
    )


def _score_card(
    state: CombatState,
    card: Card,
    slope_flat: bool,
    needs_defense: bool,
    has_simpson: bool,
    has_attack_after_central: bool,
    last_discard: Card | None,
) -> tuple[int, str, str]:
    """Menghitung skor prioritas dan alasan Bahasa Indonesia untuk satu kartu di tangan."""
    enemy = state.enemy
    key = card.method_key

    # 1. Perisai Gelombang aktif
    if enemy.enemy_type == EnemyType.WAVE_SHIELD and state.active_shield > 0.0:
        if key == "fourier_decompose":
            return (
                100,
                "PRIORITAS",
                "Urai dan hancurkan Perisai Gelombang musuh agar galat dapat diserang.",
            )
        if key in ("bisection", "newton_raphson", "taylor_series"):
            return (
                18,
                "DISARANKAN",
                "Perisai Gelombang masih aktif; pecahkan dulu dengan Dekomposisi Fourier.",
            )

    # 2. Modul 3 & Modul 2 (Pencarian Akar / Sisa Taylor)
    if key == "bisection":
        if _safe_bracket_valid(state):
            score = 96 if slope_flat else 84
            label = "PRIORITAS" if slope_flat else "DISARANKAN"
            return (
                score,
                label,
                "Aman dan pasti konvergen: memangkas lebar bracket [a, b] sebesar 50%.",
            )
        return (15, "DISARANKAN", "Syarat f(a)*f(b) < 0 belum terpenuhi pada bracket saat ini.")

    if key == "newton_raphson":
        if slope_flat:
            return (
                5,
                "DISARANKAN",
                "HINDARI! Gradien f'(x_n) terlalu datar (< 0.15) dan memicu Divergensi (-12 Stability).",
            )
        score = 98 if state.next_attack_multiplier > 1.0 else 91
        return (
            score,
            "PRIORITAS",
            "Konvergensi kuadratik sangat cepat untuk memangkas galat di bawah epsilon.",
        )

    if key == "taylor_series":
        if enemy.enemy_type == EnemyType.WAVE_SHIELD and state.active_shield <= 0.0:
            return (
                93,
                "PRIORITAS",
                f"Perisai sudah pecah! Tingkatkan Deret Taylor ke orde n={state.taylor_order}.",
            )
        return (
            76,
            "DISARANKAN",
            f"Menghitung aproksimasi P_{state.taylor_order}(x) dan memandu langkah menuju akar.",
        )

    if key == "fourier_decompose":
        return (
            80 if state.active_shield > 0.0 else 50,
            "PRIORITAS" if state.active_shield > 0.0 else "DISARANKAN",
            "Menguraikan gelombang periodik musuh menjadi 4 komponen harmonik.",
        )

    # 3. Modul 7 (PDB / ODE)
    if key == "rk4_ode":
        score = 97 if enemy.enemy_type == EnemyType.ODE_GROWTH else 55
        return (
            score,
            "PRIORITAS" if enemy.enemy_type == EnemyType.ODE_GROWTH else "DISARANKAN",
            "Simulasi RK4 orde-4 menekan sistem PDB secara akurat tanpa penalti Round-off Error.",
        )

    if key == "euler_ode":
        score = 80 if enemy.enemy_type == EnemyType.ODE_GROWTH else 45
        return (
            score,
            "DISARANKAN",
            "Langkah PDB cepat 1 FLOPS menuju target 0 (waspadai galat pemotongan lokal).",
        )

    # 4. Modul 10 (Optimasi Boss)
    if key == "simulated_annealing":
        if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS and state.current_x > 0.0:
            return (
                98,
                "PRIORITAS",
                "Lompatan probabilistik untuk kabur dari jebakan Local Minimum ke lembah kiri!",
            )
        return (
            35,
            "DISARANKAN",
            "Sudah di lembah Global Minimum; utamakan Gradient Descent agar tidak melompat menjauh.",
        )

    if key == "gradient_descent":
        if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS:
            if state.current_x > 0.0:
                return (
                    48,
                    "DISARANKAN",
                    "Di lembah kanan, Gradient Descent akan berhenti di Local Minimum; gunakan SA.",
                )
            if state.learning_rate >= 0.25:
                return (
                    62,
                    "DISARANKAN",
                    "Alpha saat ini terlalu besar; turunkan alpha dulu sebelum menuruni gradien.",
                )
            return (
                98,
                "PRIORITAS",
                "Posisi sudah di lembah Global Minimum! Turuni gradien langsung ke titik optimum.",
            )
        return (55, "DISARANKAN", "Menuruni gradien fungsi dengan learning rate alpha aktif.")

    if key == "tune_alpha":
        factor = float(card.params.get("factor", 1.0))
        if factor < 1.0 and state.learning_rate >= 0.25:
            return (95, "PRIORITAS", "Perkecil alpha agar langkah Gradient Descent tidak overshoot.")
        if factor > 1.0 and state.learning_rate < 0.05:
            return (74, "MODIFIER", "Naikkan alpha agar pergerakan menuruni gradien lebih cepat.")
        return (44, "MODIFIER", "Menyesuaikan ukuran langkah learning rate alpha.")

    # 5. Modul 5 (Integrasi — Block)
    if key == "adjust_partition":
        if has_simpson and state.partition_n % 2 != 0:
            return (
                90 if needs_defense else 79,
                "MODIFIER",
                f"Ubah partisi n={state.partition_n} menjadi genap agar Simpson 1/3 dapat aktif.",
            )
        return (36, "MODIFIER", "Mengubah jumlah partisi integrasi n (+1).")

    if key == "simpson_integration":
        if state.partition_n % 2 != 0:
            return (
                5,
                "BERTAHAN",
                f"TERKUNCI: partisi n={state.partition_n} ganjil! Pakai Atur Partisi n terlebih dahulu.",
            )
        return (
            89 if needs_defense else 68,
            "BERTAHAN",
            "Memberikan Block presisi tinggi dari kurva parabola tanpa kartu penalti.",
        )

    if key == "trapezoid_integration":
        return (
            84 if needs_defense else 64,
            "BERTAHAN",
            "Memberikan Block stabil dari aturan Trapesium tanpa penalti Truncation Error.",
        )

    if key == "rectangle_integration":
        return (
            70 if (needs_defense and state.flops == 1) else 38,
            "BERTAHAN",
            "Block murah 1 FLOPS, namun selalu menyisipkan 1 Truncation Error ke Discard Pile.",
        )

    # 6. Modul 6 (Turunan — Utility & Modifier)
    if key == "central_diff":
        score = 88 if (state.next_attack_multiplier <= 1.0 and has_attack_after_central) else 56
        return (
            score,
            "MODIFIER",
            "Akurasi O(h^2): menggandakan efek kartu Attack berikutnya menjadi 2x.",
        )

    if key == "backward_diff":
        if last_discard is not None:
            return (
                85,
                "MODIFIER",
                f"Memicu ulang kartu terakhir di Discard Pile ('{last_discard.name}') secara gratis!",
            )
        return (28, "MODIFIER", "Discard Pile belum berisi kartu yang bisa dipicu ulang.")

    if key == "forward_diff":
        return (
            62,
            "MODIFIER",
            "Mengintip kartu teratas Draw Pile & rencana serangan musuh giliran berikutnya.",
        )

    return (30, "DISARANKAN", "Gunakan sesuai kebutuhan komputasi numerik.")
