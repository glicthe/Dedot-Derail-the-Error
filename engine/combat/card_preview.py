"""Mesin dry-run preview kartu dan insight konsep Komputasi Numerik (murni Python).

Menjalankan simulasi salinan state pertarungan (tanpa mengubah state asli maupun RNG)
untuk memprediksi hasil kartu saat hover, menghasilkan geometri hantu pada grafik,
menghitung zona datar berisiko divergensi, dan merangkum alasan matematis 1 kalimat.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field, replace
from typing import Any

from config import NEWTON_DERIVATIVE_MIN
from engine.combat.deck_manager import DeckManager
from engine.combat.models import (
    Card,
    CardType,
    CombatState,
    Enemy,
    EnemyType,
    NumericalResult,
)
from engine.combat.turn_manager import TurnManager
from engine.numerical.derivative import forward_difference
from engine.numerical.optimization import sa_acceptance_probability


def _safe_float(val: Any) -> float | None:
    """Mengonversi nilai numerik menjadi float berhingga atau None."""
    if val is None:
        return None
    try:
        num = float(val)
    except (TypeError, ValueError):
        return None
    return num if math.isfinite(num) else None


def _sanitize_value(obj: Any) -> Any:
    """Membersihkan struktur bersarang dari NaN/Inf agar aman untuk serialisasi JSON."""
    if obj is None or isinstance(obj, (bool, int, str)):
        return obj
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else None
    if isinstance(obj, dict):
        return {str(k): _sanitize_value(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_sanitize_value(v) for v in obj]
    return str(obj)


def _fmt_short(val: float | None, precision: int = 2) -> str:
    """Memformat bilangan ringkas untuk pil pratinjau kartu."""
    if val is None or not math.isfinite(val):
        return "∞"
    if abs(val) < 1e-12:
        return "0"
    if 0.0 < abs(val) < 0.01:
        return f"{val:.3f}".rstrip("0").rstrip(".")
    if abs(val) >= 1000.0:
        return f"{val:.1e}"
    txt = f"{val:.{precision}f}".rstrip("0").rstrip(".")
    return "0" if txt == "-0" else txt


def _safe_eval(func: Any, x: float) -> float | None:
    """Mengevaluasi f(x) secara aman tanpa melempar pengecualian."""
    if not math.isfinite(x):
        return None
    try:
        val = float(func(x))
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        return None
    return val if math.isfinite(val) else None


def _estimate_derivative(enemy: Enemy, x: float) -> float | None:
    """Mengestimasi f'(x) secara aman memakai turunan analitik atau beda pusat."""
    if not math.isfinite(x):
        return None
    if enemy.derivative_func is not None:
        return _safe_eval(enemy.derivative_func, x)
    h = 1e-4
    fp = _safe_eval(enemy.func, x + h)
    fm = _safe_eval(enemy.func, x - h)
    if fp is None or fm is None:
        return None
    slope = (fp - fm) / (2.0 * h)
    return slope if math.isfinite(slope) else None


@dataclass
class CardPreview:
    """Hasil simulasi dry-run untuk satu kartu di tangan pemain."""

    hand_index: int
    card_id: str
    status: str  # "victory" | "safe" | "warning" | "danger" | "guard" | "blocked" | "insufficient_flops"
    impact_badge: str
    headline: str
    how_it_works: str
    formula: str
    next_x: float | None = None
    next_y: float | None = None
    error_before: float | None = None
    error_after: float | None = None
    block_gain: float = 0.0
    will_cover_intent: bool = False
    shield_before: float = 0.0
    shield_after: float = 0.0
    stability_penalty: int = 0
    will_win: bool = False
    status_cards_added: list[str] = field(default_factory=list)
    ghost_geometry: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        """Mengonversi preview menjadi dictionary JSON-safe."""
        return _sanitize_value(
            {
                "hand_index": int(self.hand_index),
                "card_id": self.card_id,
                "status": self.status,
                "impact_badge": self.impact_badge,
                "headline": self.headline,
                "how_it_works": self.how_it_works,
                "formula": self.formula,
                "next_x": _safe_float(self.next_x),
                "next_y": _safe_float(self.next_y),
                "error_before": _safe_float(self.error_before),
                "error_after": _safe_float(self.error_after),
                "block_gain": _safe_float(self.block_gain) or 0.0,
                "will_cover_intent": bool(self.will_cover_intent),
                "shield_before": _safe_float(self.shield_before) or 0.0,
                "shield_after": _safe_float(self.shield_after) or 0.0,
                "stability_penalty": int(self.stability_penalty),
                "will_win": bool(self.will_win),
                "status_cards_added": list(self.status_cards_added),
                "ghost_geometry": self.ghost_geometry,
            }
        )


def _clone_card(card: Card) -> Card:
    """Menyalin objek Card secara dangkal tanpa berbagi dict params."""
    return replace(card, params=dict(card.params))


def _clone_combat_state_for_preview(state: CombatState) -> CombatState:
    """Menyalin CombatState secara ringan tanpa menduplikasi lambda Enemy."""
    return CombatState(
        enemy=state.enemy,
        player_stability=int(state.player_stability),
        max_stability=int(state.max_stability),
        flops=int(state.flops),
        max_flops=int(state.max_flops),
        block=float(state.block),
        turn_number=int(state.turn_number),
        iteration_count=int(state.iteration_count),
        current_x=float(state.current_x),
        current_error=float(state.current_error),
        epsilon=float(state.epsilon),
        bracket_a=state.bracket_a,
        bracket_b=state.bracket_b,
        taylor_order=int(state.taylor_order),
        taylor_anchor=float(state.taylor_anchor),
        active_shield=float(state.active_shield),
        ode_t=float(state.ode_t),
        ode_y=float(state.ode_y),
        learning_rate=float(state.learning_rate),
        temperature=float(state.temperature),
        partition_n=int(state.partition_n),
        next_attack_multiplier=float(state.next_attack_multiplier),
        peeked_intent=state.peeked_intent,
        peeked_draw_card=_clone_card(state.peeked_draw_card) if state.peeked_draw_card else None,
        draw_pile=[_clone_card(c) for c in state.draw_pile],
        hand=[_clone_card(c) for c in state.hand],
        discard_pile=[_clone_card(c) for c in state.discard_pile],
        exhaust_pile=[_clone_card(c) for c in state.exhaust_pile],
        last_result=state.last_result,
        history_results=list(state.history_results),
        academic_log=list(state.academic_log),
        x_history=list(state.x_history),
        current_intent=dict(state.current_intent),
        is_victory=bool(state.is_victory),
        is_defeat=bool(state.is_defeat),
    )


def compute_flat_zones(
    enemy: Enemy,
    samples: int = 120,
    slope_threshold: float = 0.28,
) -> list[list[float]]:
    """Menghitung rentang x datar (|f'(x)| kecil) untuk musuh pencarian akar."""
    if enemy.enemy_type != EnemyType.ROOT_FINDING:
        return []
    x_min, x_max = enemy.x_domain
    if not (math.isfinite(x_min) and math.isfinite(x_max)) or x_max <= x_min or samples < 4:
        return []

    step = (x_max - x_min) / (samples - 1)
    zones: list[list[float]] = []
    zone_start: float | None = None
    last_flat_x: float | None = None

    for idx in range(samples):
        x = x_min + idx * step
        slope = _estimate_derivative(enemy, x)
        is_flat = (slope is not None) and (abs(slope) < slope_threshold)
        if is_flat:
            if zone_start is None:
                zone_start = max(x_min, x - 0.5 * step)
            last_flat_x = min(x_max, x + 0.5 * step)
        elif zone_start is not None and last_flat_x is not None:
            zones.append([round(zone_start, 4), round(last_flat_x, 4)])
            zone_start = None
            last_flat_x = None

    if zone_start is not None and last_flat_x is not None:
        zones.append([round(zone_start, 4), round(last_flat_x, 4)])

    # Gabungkan zona yang sangat berdekatan agar visual pita tetap bersih
    merged: list[list[float]] = []
    min_gap = step * 1.5
    for start, end in zones:
        if merged and (start - merged[-1][1]) <= min_gap:
            merged[-1][1] = end
        else:
            merged.append([start, end])
    return merged


def _build_status_card_preview(state: CombatState, card: Card, hand_index: int) -> CardPreview:
    """Membangun preview untuk kartu Status penalti yang tidak dapat dimainkan."""
    if card.card_id == "truncation_error":
        how = (
            "Galat pemotongan muncul dari metode kasar (Integrasi Persegi). "
            "Kartu ini memenuhi tangan sampai giliran selesai."
        )
    else:
        how = (
            "Galat pembulatan/langkah muncul saat galat lokal Euler terlalu besar. "
            "Kartu ini menghambat tangan hingga akhir giliran."
        )
    return CardPreview(
        hand_index=hand_index,
        card_id=card.card_id,
        status="blocked",
        impact_badge="Kartu Penalti",
        headline=f"{card.name}: tidak dapat dimainkan",
        how_it_works=how,
        formula="Status • Penalti Galat Numerik",
        error_before=_safe_float(state.current_error),
        shield_before=float(state.active_shield),
        shield_after=float(state.active_shield),
        ghost_geometry={},
    )


def _build_sa_preview(state: CombatState, card: Card, hand_index: int) -> CardPreview:
    """Membangun preview analitik Simulated Annealing tanpa mengonsumsi RNG asli."""
    enemy = state.enemy
    step_size = float(card.params.get("step_size", 2.6))
    x_n = float(state.current_x)
    fx_n = _safe_eval(enemy.func, x_n)
    d0, d1 = enemy.x_domain
    range_min = max(float(d0), x_n - step_size)
    range_max = min(float(d1), x_n + step_size)

    barrier_x: float | None = None
    barrier_fx: float | None = None
    escape_prob = 1.0
    if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS and x_n > 0.0:
        barrier_x = 0.0
        barrier_fx = _safe_eval(enemy.func, 0.0)
        if barrier_fx is not None and fx_n is not None:
            delta_e = max(0.0, barrier_fx - fx_n)
            escape_prob = sa_acceptance_probability(delta_e, max(1e-6, float(state.temperature)))

    insufficient = state.flops < card.flops_cost
    in_global_valley = enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS and x_n <= 0.0

    if insufficient:
        status = "insufficient_flops"
        impact_badge = f"Butuh {card.flops_cost} FLOPS"
    elif in_global_valley:
        status = "warning"
        impact_badge = f"Lompat ±{step_size:.1f} (Risiko)"
    else:
        status = "safe"
        impact_badge = f"Lompat ±{step_size:.1f} (T={state.temperature:.1f})"

    if in_global_valley:
        how = (
            f"Sudah di lembah Min Global (x={x_n:.2f}). Lompatan acak ±{step_size:.1f} bisa menjauh; "
            "utamakan Gradient Descent untuk memoles ke dasar!"
        )
    else:
        pct = int(round(escape_prob * 100.0))
        how = (
            f"Dengan suhu T={state.temperature:.1f}, peluang Boltzmann P = exp(-ΔE/T) ≈ {pct}% "
            f"mengizinkan lompatan naik bukit dalam rentang [{range_min:.2f}, {range_max:.2f}]."
        )

    return CardPreview(
        hand_index=hand_index,
        card_id=card.card_id,
        status=status,
        impact_badge=impact_badge,
        headline=f"Jangkauan lompatan [{range_min:.2f}, {range_max:.2f}] (T={state.temperature:.1f})",
        how_it_works=how,
        formula="P(terima) = exp(-ΔE / T)",
        next_x=x_n,
        next_y=fx_n,
        error_before=_safe_float(state.current_error),
        error_after=_safe_float(state.current_error),
        shield_before=float(state.active_shield),
        shield_after=float(state.active_shield),
        ghost_geometry={
            "type": "simulated_annealing_preview",
            "x_n": x_n,
            "f_x": fx_n,
            "range_min": range_min,
            "range_max": range_max,
            "temperature": float(state.temperature),
            "escape_prob": float(escape_prob),
            "barrier_x": barrier_x,
            "barrier_fx": barrier_fx,
        },
    )


def _build_forward_diff_preview(state: CombatState, card: Card, hand_index: int) -> CardPreview:
    """Membangun preview Beda Maju tanpa membocorkan nama kartu Draw Pile teratas."""
    enemy = state.enemy
    h = float(card.params.get("h", 0.2))
    res = forward_difference(
        enemy.func,
        state.current_x,
        h=h,
        exact_derivative=enemy.derivative_func,
        epsilon=state.epsilon,
    )
    slope = _safe_float(res.computed_value)
    slope_str = f"{slope:.2f}" if slope is not None else "?"
    insufficient = state.flops < card.flops_cost
    status = "insufficient_flops" if insufficient else "safe"
    badge = f"Butuh {card.flops_cost} FLOPS" if insufficient else "Intip Draw & Intent"
    return CardPreview(
        hand_index=hand_index,
        card_id=card.card_id,
        status=status,
        impact_badge=badge,
        headline=f"Kemiringan ke depan f'(x) ≈ {slope_str} (h={h:.2f})",
        how_it_works=(
            f"Ukur lereng ke depan [x, x+h] (f'≈{slope_str}) → "
            "intip kartu teratas Draw Pile & rencana serangan berikutnya."
        ),
        formula="f'(x) ≈ (f(x + h) - f(x)) / h",
        next_x=state.current_x,
        next_y=_safe_eval(enemy.func, state.current_x),
        error_before=_safe_float(state.current_error),
        error_after=_safe_float(state.current_error),
        shield_before=float(state.active_shield),
        shield_after=float(state.active_shield),
        ghost_geometry=dict(res.visual_geometry),
    )


def _enrich_ghost_geometry(
    state: CombatState,
    shadow: CombatState,
    card: Card,
    res: NumericalResult | None,
    intent_damage: float,
    old_alpha: float,
    old_partition: int,
) -> dict[str, Any]:
    """Menambahkan metadata visual yang dibutuhkan kanvas untuk ghost preview akurat."""
    enemy = state.enemy
    key = card.method_key
    if key == "tune_alpha":
        return {
            "type": "modifier_delta",
            "kind": "alpha",
            "label": f"α: {old_alpha:.3f} → {shadow.learning_rate:.3f}",
            "old_val": old_alpha,
            "new_val": shadow.learning_rate,
        }
    if key == "adjust_partition":
        parity = "GENAP" if shadow.partition_n % 2 == 0 else "GANJIL"
        return {
            "type": "modifier_delta",
            "kind": "partition",
            "label": f"Partisi n: {old_partition} → {shadow.partition_n} ({parity})",
            "old_val": old_partition,
            "new_val": shadow.partition_n,
        }

    if res is None:
        return {}

    geom = dict(res.visual_geometry)
    gtype = geom.get("type")

    if gtype == "bisection":
        geom["f_a"] = res.metadata.get("f_a")
        geom["f_b"] = res.metadata.get("f_b")
        geom["bracket_width"] = res.metadata.get("bracket_width")
        geom["guard_triggered"] = res.guard_triggered

    elif gtype == "newton":
        geom["multiplier"] = state.next_attack_multiplier

    elif gtype == "taylor":
        geom["next_x"] = shadow.current_x
        geom["next_fx"] = _safe_eval(enemy.func, shadow.current_x)

    elif gtype == "fourier":
        geom["energy_pct"] = float(res.metadata.get("energy_captured_ratio", 0.0)) * 100.0
        geom["remaining_shield"] = float(res.metadata.get("remaining_shield", shadow.active_shield))
        geom["shield_broken_amount"] = float(res.metadata.get("shield_broken_amount", 0.0))

    elif gtype in ("rectangle", "trapezoid", "simpson"):
        geom["block_area"] = float(res.block_area)
        geom["will_cover_intent"] = (shadow.block >= intent_damage) if intent_damage > 0.0 else True
        geom["intent_damage"] = intent_damage
        geom["n"] = int(res.metadata.get("n", state.partition_n))
        geom["guard_triggered"] = res.guard_triggered
        if gtype == "rectangle":
            a = _safe_float(geom.get("a"))
            b = _safe_float(geom.get("b"))
            if a is not None and b is not None and b > a:
                sample_curve: list[list[float]] = []
                for idx in range(48):
                    wx = a + (b - a) * (idx / 47.0)
                    wy = _safe_eval(enemy.func, wx)
                    if wy is not None:
                        sample_curve.append([round(wx, 5), round(abs(wy), 5)])
                geom["sample_curve"] = sample_curve

    elif gtype == "ode":
        geom["exact_y"] = _safe_eval(enemy.func, shadow.ode_t)
        geom["local_truncation_error"] = res.metadata.get("local_truncation_error")

    elif gtype == "gradient_descent":
        geom["overshot"] = bool(res.metadata.get("overshot", False))
        geom["trapped_in_local_minimum"] = bool(res.metadata.get("trapped_in_local_minimum", False))

    return geom


def _build_how_it_works(
    state: CombatState,
    shadow: CombatState,
    card: Card,
    res: NumericalResult | None,
    ok: bool,
    replay_target: Card | None,
) -> str:
    """Menghasilkan 1 kalimat penjelasan konsep Komnum yang langsung mudah dipahami."""
    key = card.method_key
    enemy = state.enemy

    if key == "bisection":
        if not ok or (res is not None and res.guard_triggered):
            return (
                "Syarat Bisection f(a)·f(b) < 0 gagal karena kedua ujung bracket bertanda sama — "
                "akar belum terjepit di antara a dan b."
            )
        fa = _safe_float(res.metadata.get("f_a") if res else None)
        fb = _safe_float(res.metadata.get("f_b") if res else None)
        sign_a = "+" if (fa is not None and fa >= 0.0) else "-"
        sign_b = "+" if (fb is not None and fb >= 0.0) else "-"
        return (
            f"Karena f(a) ({sign_a}) dan f(b) ({sign_b}) berlawanan tanda, akar pasti di tengahnya — "
            "lebar interval dipangkas 50% secara aman."
        )

    if key == "newton_raphson":
        if res is not None and res.is_divergent:
            slope = abs(float(res.gradient)) if res.gradient is not None else 0.0
            return (
                f"WASPADA: lereng kurva |f'(x)| = {slope:.3f} < {NEWTON_DERIVATIVE_MIN:.2f}! "
                "Garis singgung yang terlalu datar membuat titik melesat jauh (Divergen)."
            )
        if state.active_shield > 0.0:
            return (
                "Garis singgung menembak perpotongan sumbu-X, namun Perisai Gelombang masih menahan "
                "serangan — pecahkan dulu dengan Fourier!"
            )
        return (
            "Menarik garis singgung dari posisi sekarang hingga memotong sumbu-X untuk lompatan "
            "konvergensi kuadratik yang super cepat."
        )

    if key == "taylor_series":
        order = state.taylor_order
        if state.active_shield > 0.0:
            return (
                f"Membangun polinomial Taylor P_{order}(x), namun Perisai Gelombang harus dipecahkan "
                "lebih dulu dengan Dekomposisi Fourier."
            )
        return (
            f"Polinomial Taylor orde-{order} meniru lengkungan fungsi di sekitar a={state.taylor_anchor:.1f} "
            "agar sisa pendekatan R_n makin mengecil."
        )

    if key == "fourier_decompose":
        harmonics = int(card.params.get("num_harmonics", 4))
        rem = float(res.metadata.get("remaining_shield", shadow.active_shield)) if res else shadow.active_shield
        if rem <= 1e-6:
            return (
                f"Mengurai gelombang perisai menjadi {harmonics} komponen sinus/cosinus (100% energi tertangkap) "
                "hingga perisai langsung pecah!"
            )
        return (
            f"Mengurai gelombang menjadi {harmonics} harmonik; sisa energi gelombang masih menyisakan perisai {rem:.1f}."
        )

    if key == "rectangle_integration":
        return (
            f"Menjumlahkan luas {state.partition_n} kotak datar sebagai Blok cepat, tapi atap rata "
            "menyisakan celah kurva → menyisipkan 1 Truncation Error."
        )

    if key == "trapezoid_integration":
        return (
            f"Menghubungkan titik kurva dengan {state.partition_n} trapesium miring — "
            "celah error jauh lebih kecil dari Persegi dan bebas kartu penalti!"
        )

    if key == "simpson_integration":
        if not ok or (res is not None and res.guard_triggered):
            return (
                f"Partisi saat ini n={state.partition_n} GANJIL! Simpson 1/3 memasangkan 2 sub-interval "
                "untuk 1 parabola — pakai Atur Partisi n dulu."
            )
        return (
            f"Mengikat {state.partition_n // 2} pasang interval dengan lengkung parabola O(h⁴) — "
            "menghasilkan Blok presisi tinggi tanpa kartu penalti."
        )

    if key == "adjust_partition":
        next_n = shadow.partition_n
        if next_n % 2 == 0:
            return (
                f"Mengubah jumlah partisi n dari {state.partition_n} ke {next_n} (GENAP) "
                "sehingga syarat wajib Simpson 1/3 langsung terpenuhi."
            )
        return (
            f"Mengubah jumlah partisi n dari {state.partition_n} ke {next_n} (GANJIL); "
            "gunakan sekali lagi jika ingin membuat n genap untuk Simpson 1/3."
        )

    if key == "backward_diff":
        if replay_target is not None:
            return (
                f"Mengukur lereng ke belakang [x-h, x] dan memicu ulang kartu terakhir "
                f"di Discard Pile ('{replay_target.name}') secara gratis!"
            )
        return (
            "Mengukur lereng ke belakang [x-h, x], namun Discard Pile masih kosong "
            "sehingga belum ada kartu yang bisa dipicu ulang."
        )

    if key == "central_diff":
        return (
            "Mengukur kemiringan seimbang dari kiri & kanan [x-h, x+h] berakurasi O(h²) — "
            "menggandakan efek kartu Serangan berikutnya menjadi 2×!"
        )

    if key == "euler_ode":
        lte = _safe_float(res.metadata.get("local_truncation_error") if res else None)
        if lte is not None and lte > 0.05:
            return (
                f"Euler orde-1 melangkah lurus mengikuti lereng awal (galat lokal ≈ {lte:.3f} > 0.05) "
                "sehingga menyisipkan 1 Round-off Error ke Discard."
            )
        return (
            "Euler orde-1 melangkah lurus sejauh h mengikuti kemiringan dy/dt di titik awal "
            "untuk menurunkan y(t) menuju 0."
        )

    if key == "rk4_ode":
        return (
            "Runge-Kutta Orde-4 merata-ratakan 4 titik lereng (k1..k4) di tiap langkah "
            "sehingga lintasan menempel rapat ke kurva tanpa penalti error."
        )

    if key == "gradient_descent":
        overshot = bool(res.metadata.get("overshot", False)) if res else False
        trapped = bool(res.metadata.get("trapped_in_local_minimum", False)) if res else False
        if (res is not None and res.is_divergent) or overshot:
            return (
                f"Dengan α={state.learning_rate:.3f}, langkah -α·f'(x) terlalu jauh dan melampaui dasar lembah (Overshoot)! "
                "Turunkan α dulu."
            )
        if trapped:
            return (
                "Lereng di lembah kanan mendekati nol, sehingga Gradient Descent mentok di Min Lokal — "
                "gunakan Simulated Annealing untuk melompat ke lembah kiri!"
            )
        if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS and state.current_x > 0.0:
            return (
                "Meluncur turun mengikuti arah lereng negatif di lembah kanan; hati-hati akan berhenti "
                "di jebakan Min Lokal sekitar x ≈ 1.95."
            )
        return (
            f"Melangkah turun sejauh α={state.learning_rate:.3f} berlawanan arah gradien menuju dasar Min Global."
        )

    if key == "tune_alpha":
        factor = float(card.params.get("factor", 1.5))
        if factor < 1.0:
            return (
                f"Memperkecil learning rate α ({state.learning_rate:.3f} → {shadow.learning_rate:.3f}) "
                "agar Gradient Descent lebih halus dan tidak overshoot."
            )
        return (
            f"Memperbesar learning rate α ({state.learning_rate:.3f} → {shadow.learning_rate:.3f}) "
            "agar langkah penurunan gradien lebih cepat saat lembah masih landai."
        )

    return card.description


def simulate_card_preview(state: CombatState, hand_index: int) -> CardPreview:
    """Mensimulasikan 1 kartu di tangan secara dry-run tanpa memutasi CombatState."""
    if hand_index < 0 or hand_index >= len(state.hand):
        raise IndexError(f"Indeks kartu {hand_index} di luar jangkauan tangan ({len(state.hand)}).")

    card = state.hand[hand_index]
    if card.unplayable or card.card_type == CardType.STATUS:
        return _build_status_card_preview(state, card, hand_index)

    if card.method_key == "simulated_annealing":
        return _build_sa_preview(state, card, hand_index)

    if card.method_key == "forward_diff":
        return _build_forward_diff_preview(state, card, hand_index)

    shadow = _clone_combat_state_for_preview(state)
    replay_target: Card | None = None
    if card.method_key == "backward_diff":
        replay_target = DeckManager().get_last_playable_discard(state)

    old_alpha = float(state.learning_rate)
    old_partition = int(state.partition_n)
    err_before = _safe_float(state.current_error)
    shield_before = float(state.active_shield)
    block_before = float(state.block)
    intent_damage = float(state.current_intent.get("damage", 0.0))

    # Jika Beda Mundur memicu ulang Simulated Annealing, hindari hasil acak dengan menjaga preview aman
    if card.method_key == "backward_diff" and replay_target is not None and replay_target.method_key == "simulated_annealing":
        insufficient = state.flops < card.flops_cost
        sa_p = _build_sa_preview(state, replay_target, hand_index)
        return CardPreview(
            hand_index=hand_index,
            card_id=card.card_id,
            status="insufficient_flops" if insufficient else "safe",
            impact_badge=f"Butuh {card.flops_cost} FLOPS" if insufficient else f"Ulang: {replay_target.name}",
            headline=f"Picu ulang {replay_target.name}: {sa_p.headline}",
            how_it_works=(
                f"Mengukur lereng ke belakang [x-h, x] dan memicu ulang '{replay_target.name}' "
                "secara gratis untuk lompatan probabilistik!"
            ),
            formula="f'(x) ≈ (f(x) - f(x - h)) / h",
            next_x=sa_p.next_x,
            next_y=sa_p.next_y,
            error_before=err_before,
            error_after=err_before,
            shield_before=shield_before,
            shield_after=shield_before,
            ghost_geometry=sa_p.ghost_geometry,
        )

    tm = TurnManager(rng=random.Random(0))
    ok, res, msg = tm.play_card(shadow, hand_index, free_cast=True)

    err_after = _safe_float(shadow.current_error)
    shield_after = float(shadow.active_shield)
    block_gain = max(0.0, float(shadow.block) - block_before)
    will_cover_intent = (shadow.block >= intent_damage) if intent_damage > 0.0 else (block_gain > 0.0)
    status_added = list(res.status_cards_to_add) if res is not None else []
    penalty = max(0, int(state.player_stability - shadow.player_stability))
    if res is not None and res.stability_penalty > penalty:
        penalty = int(res.stability_penalty)

    overshot = bool(res is not None and res.metadata.get("overshot", False))
    trapped = bool(res is not None and res.metadata.get("trapped_in_local_minimum", False))
    is_guard = (not ok) or (res is not None and res.guard_triggered and not res.is_divergent)
    insufficient_flops = state.flops < card.flops_cost

    # Apakah serangan tertahan perisai?
    attack_blocked_by_shield = (
        card.card_type == CardType.ATTACK
        and card.method_key in ("bisection", "newton_raphson", "taylor_series")
        and state.active_shield > 0.0
    )

    if insufficient_flops and not is_guard:
        status = "insufficient_flops"
    elif is_guard:
        status = "guard"
    elif (res is not None and res.is_divergent) or overshot:
        status = "danger"
    elif shadow.is_victory:
        status = "victory"
    elif (
        trapped
        or bool(status_added)
        or attack_blocked_by_shield
        or (card.method_key == "backward_diff" and replay_target is None)
    ):
        status = "warning"
    else:
        status = "safe"

    # Susun badge singkat & headline
    key = card.method_key
    if status == "insufficient_flops":
        impact_badge = f"Butuh {card.flops_cost} FLOPS"
        headline = f"Energi tidak cukup (tersisa {state.flops} FLOPS) — pratinjau simulasi:"
    elif status == "guard":
        if key == "simpson_integration":
            impact_badge = f"n={state.partition_n} Ganjil!"
            headline = f"Terkunci: Simpson 1/3 butuh partisi n genap (saat ini n={state.partition_n})"
        elif key == "bisection":
            impact_badge = "Bracket Gagal"
            headline = "Guard: syarat f(a)·f(b) < 0 belum terpenuhi pada bracket saat ini"
        else:
            impact_badge = "Guard Aktif"
            headline = res.guard_reason if (res and res.guard_reason) else msg
    elif status == "danger":
        if penalty > 0:
            impact_badge = f"⚠ DIVERGEN -{penalty}"
            headline = f"Bahaya Divergensi! Stability berkurang -{penalty} HP"
        else:
            impact_badge = "⚠ OVERSHOOT!"
            headline = "Langkah terlalu jauh melewati dasar lembah (Overshoot)!"
    elif status == "victory":
        impact_badge = "★ MENANG!"
        headline = f"Konvergensi tercapai! Galat {_fmt_short(err_before)} → {_fmt_short(err_after)} (< {state.epsilon})"
    elif key in ("rectangle_integration", "trapezoid_integration", "simpson_integration"):
        if key == "rectangle_integration":
            impact_badge = f"+{block_gain:.1f} Blok +Err"
            headline = f"+{block_gain:.1f} Blok (total {shadow.block:.1f}) + 1 Truncation Error"
        elif will_cover_intent:
            impact_badge = f"+{block_gain:.1f} Blok ✓"
            headline = f"+{block_gain:.1f} Blok — cukup menahan serangan {intent_damage:.0f} dmg!"
        else:
            impact_badge = f"+{block_gain:.1f} Blok (Parsial)"
            headline = f"+{block_gain:.1f} Blok (total {shadow.block:.1f} / ancaman {intent_damage:.0f} dmg)"
    elif key == "fourier_decompose":
        impact_badge = f"Perisai {shield_before:.0f} → {shield_after:.0f}"
        headline = (
            f"Perisai gelombang pecah ({shield_before:.0f} → 0)!"
            if shield_after <= 0.0
            else f"Perisai menyusut {shield_before:.0f} → {shield_after:.0f}"
        )
    elif key == "central_diff":
        impact_badge = "2× Serangan"
        headline = "Kartu Serangan berikutnya aktif 2×!"
    elif key == "backward_diff":
        if replay_target is not None:
            impact_badge = f"Ulang: {replay_target.name}"
            headline = f"Picu ulang '{replay_target.name}' gratis (Galat → {_fmt_short(err_after)})"
        else:
            impact_badge = "Discard Kosong"
            headline = "Belum ada kartu di Discard Pile untuk dipicu ulang"
    elif key == "tune_alpha":
        impact_badge = f"α {old_alpha:.2f} → {shadow.learning_rate:.2f}"
        headline = f"Learning rate α diubah: {old_alpha:.3f} → {shadow.learning_rate:.3f}"
    elif key == "adjust_partition":
        parity = "Genap" if shadow.partition_n % 2 == 0 else "Ganjil"
        impact_badge = f"n={shadow.partition_n} ({parity})"
        headline = f"Partisi integrasi menjadi n={shadow.partition_n} ({parity})"
    elif attack_blocked_by_shield:
        impact_badge = "Tertahan Perisai"
        headline = "Perisai Gelombang masih aktif — pecahkan dulu dengan Dekomposisi Fourier"
    elif trapped:
        impact_badge = "Mentok Min Lokal"
        headline = "Terjebak di Min Lokal! Gunakan Simulated Annealing untuk melompat"
    else:
        impact_badge = f"Galat {_fmt_short(err_before)} → {_fmt_short(err_after)}"
        headline = f"Galat {_fmt_short(err_before, 3)} → {_fmt_short(err_after, 3)}"

    next_x = float(shadow.ode_t if state.enemy.enemy_type == EnemyType.ODE_GROWTH else shadow.current_x)
    next_y = (
        float(shadow.ode_y)
        if state.enemy.enemy_type == EnemyType.ODE_GROWTH
        else _safe_eval(state.enemy.func, next_x)
    )
    formula = (res.formula_display if res and res.formula_display else card.module.value)
    how = _build_how_it_works(state, shadow, card, res, ok, replay_target)
    ghost = _enrich_ghost_geometry(state, shadow, card, res, intent_damage, old_alpha, old_partition)

    return CardPreview(
        hand_index=hand_index,
        card_id=card.card_id,
        status=status,
        impact_badge=impact_badge,
        headline=headline,
        how_it_works=how,
        formula=formula,
        next_x=next_x,
        next_y=next_y,
        error_before=err_before,
        error_after=err_after,
        block_gain=block_gain,
        will_cover_intent=will_cover_intent,
        shield_before=shield_before,
        shield_after=shield_after,
        stability_penalty=penalty,
        will_win=bool(shadow.is_victory),
        status_cards_added=status_added,
        ghost_geometry=ghost,
    )


def build_hand_previews(state: CombatState) -> list[CardPreview]:
    """Menghasilkan daftar dry-run CardPreview untuk seluruh kartu di tangan."""
    return [simulate_card_preview(state, idx) for idx in range(len(state.hand))]


def build_concept_insight(
    card: Card | None,
    res: NumericalResult | None,
    state: CombatState,
) -> str:
    """Menyusun 1 kalimat sebab-akibat Bahasa Indonesia setelah kartu dimainkan."""
    if card is None:
        return ""
    key = card.method_key

    if res is not None and res.is_divergent:
        if key == "newton_raphson":
            return (
                "Kenapa divergen? Karena lereng f'(x) mendekati 0 (kurva datar), "
                "garis singgung melesat jauh dari akar dan merusak Stability."
            )
        if key == "gradient_descent":
            return (
                "Kenapa overshoot? Karena α terlalu besar sehingga langkah -α·f'(x) "
                "melompati dasar lembah ke lereng yang lebih curam."
            )
        return res.guard_reason or "Langkah numerik melampaui batas aman (Divergen)."

    if res is not None and res.guard_triggered:
        if key == "simpson_integration":
            return (
                f"Kenapa tertahan? Karena partisi n={state.partition_n} ganjil — "
                "Simpson 1/3 butuh pasangan 2 petak (n genap) untuk membentuk 1 parabola."
            )
        return res.guard_reason or "Guard numerik mencegah eksekusi yang melanggar syarat metode."

    if key == "bisection":
        return (
            "Bisection: f(a) dan f(b) berlawanan tanda sehingga akar pasti terjepit di tengah — "
            "interval pencarian selalu menyusut 50% secara aman."
        )
    if key == "newton_raphson":
        return (
            "Newton-Raphson mengikuti garis singgung f'(x) ke sumbu-X untuk konvergensi kuadratik "
            "(galat menyusut berlipat setiap langkah)."
        )
    if key == "taylor_series":
        order = int(res.metadata.get("order", max(1, state.taylor_order - 1))) if res else max(1, state.taylor_order - 1)
        return (
            f"Deret Taylor orde-{order}: menambah suku pangkat membuat polinomial makin menempel ke kurva "
            "dan memperkecil sisa R_n."
        )
    if key == "fourier_decompose":
        return (
            "Dekomposisi Fourier memecah gelombang kompleks menjadi sinus/cosinus sederhana "
            "untuk menyerap energi perisai."
        )
    if key == "rectangle_integration":
        return (
            "Integrasi Persegi: cepat dan murah (1 FLOPS), tetapi atap datar menyisakan celah kurva "
            "yang memunculkan Truncation Error."
        )
    if key == "trapezoid_integration":
        return (
            "Integrasi Trapesium mengikuti kemiringan antar titik sehingga jauh lebih rapat dari Persegi "
            "dan bebas penalti kartu Status."
        )
    if key == "simpson_integration":
        return (
            "Simpson 1/3 mencocokkan parabola ke setiap 2 petak (n genap) — akurasi O(h⁴) memberi Blok tinggi "
            "tanpa penalti galat."
        )
    if key == "adjust_partition":
        parity = "genap (Simpson aktif!)" if state.partition_n % 2 == 0 else "ganjil"
        return f"Partisi integrasi diatur menjadi n={state.partition_n} — sekarang berjumlah {parity}."
    if key == "forward_diff":
        return (
            "Beda Maju O(h) menaksir lereng ke depan [x, x+h] sehingga membuka intipan kartu Draw & niat musuh."
        )
    if key == "backward_diff":
        return (
            "Beda Mundur O(h) menoleh ke langkah sebelumnya [x-h, x] untuk memicu ulang kartu terakhir di Discard Pile."
        )
    if key == "central_diff":
        return (
            "Beda Terpusat O(h²) mengukur kemiringan seimbang dari kiri & kanan — akurasi kuadratik menggandakan Serangan 2×!"
        )
    if key == "euler_ode":
        if res is not None and isinstance(res.metadata.get("local_truncation_error"), (int, float)) and float(res.metadata["local_truncation_error"]) > 0.05:
            return (
                "Euler melangkah lurus hanya dengan 1 kemiringan awal sehingga menyimpang dari lengkungan kurva (+1 Round-off Error)."
            )
        return "Euler orde-1 memperkirakan nilai y(t+h) secara linear memakai lereng awal g(t, y)."
    if key == "rk4_ode":
        return (
            "Runge-Kutta RK4 memadukan 4 sampel kemiringan (k1..k4) sehingga lintasan menempel akurat pada kurva peluruhan PDB."
        )
    if key == "gradient_descent":
        if res is not None and res.metadata.get("trapped_in_local_minimum"):
            return (
                "Terjebak Min Lokal! Lereng lembah kanan sudah ~0 sehingga Gradient Descent berhenti — lompat dengan Simulated Annealing."
            )
        if res is not None and res.metadata.get("overshot"):
            return (
                "Overshoot! Langkah terlalu besar melewati dasar lembah — perkecil learning rate α terlebih dahulu."
            )
        return (
            f"Gradient Descent menuruni lereng berlawanan arah f'(x) dengan laju α={state.learning_rate:.3f}."
        )
    if key == "simulated_annealing":
        if res is not None and res.metadata.get("is_uphill_jump"):
            return (
                "Lompatan Uphill berhasil! Suhu T masih cukup tinggi agar Boltzmann P=exp(-ΔE/T) berani melewati bukit penghalang."
            )
        return (
            f"Simulated Annealing menjelajah kandidat baru lalu mendinginkan suhu ke T={state.temperature:.2f}."
        )
    if key == "tune_alpha":
        return (
            f"Learning rate α disesuaikan ke {state.learning_rate:.3f} untuk menyeimbangkan kecepatan turun dan risiko overshoot."
        )
    return ""
