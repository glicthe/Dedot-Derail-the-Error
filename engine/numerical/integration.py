"""Modul 5: Integrasi Numerik (murni Python, tanpa Pygame).

Menghitung luas area di bawah kurva untuk pertahanan (Block) menggunakan
Aturan Persegi Panjang (Rectangle), Trapesium (Trapezoid), dan Simpson 1/3.
"""

from __future__ import annotations

import math
from typing import Callable

from config import (
    DEFAULT_EPSILON,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
)
from engine.combat.models import NumericalResult


def _safe_eval(func: Callable[[float], float], x: float) -> float:
    """Mengevaluasi f(x) secara aman dan memvalidasi hasil berhingga."""
    if not math.isfinite(x):
        raise ValueError(f"Titik evaluasi x tidak berhingga: {x}")
    val = float(func(x))
    if not math.isfinite(val):
        raise ValueError(f"Nilai f({x}) tidak berhingga: {val}")
    return val


def _reference_integral(
    func: Callable[[float], float],
    a: float,
    b: float,
    ref_n: int = 200,
) -> float | None:
    """Menghitung integral referensi berpresisi tinggi dengan Simpson komposit."""
    n = ref_n if ref_n % 2 == 0 else ref_n + 1
    h = (b - a) / n
    try:
        ys = [_safe_eval(func, a + i * h) for i in range(n + 1)]
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        return None
    odd_sum = sum(ys[i] for i in range(1, n, 2))
    even_sum = sum(ys[i] for i in range(2, n, 2))
    return (h / 3.0) * (ys[0] + 4.0 * odd_sum + 2.0 * even_sum + ys[n])


def _invalid_integration_result(
    method_name: str,
    formula_display: str,
    b: float,
    reason: str,
    is_divergent: bool = True,
    penalty: int = DIVERGENCE_STABILITY_DAMAGE,
) -> NumericalResult:
    """Membentuk hasil gagal yang seragam untuk guard integrasi."""
    return NumericalResult(
        next_x=b if math.isfinite(b) else 0.0,
        current_error=float("inf"),
        is_divergent=is_divergent,
        steps_log=[f"[GUARD] {reason}"],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=0.0,
        block_area=0.0,
        is_converged=False,
        stability_penalty=penalty if is_divergent else 0,
        guard_triggered=True,
        guard_reason=reason,
    )


def rectangle_rule(
    func: Callable[[float], float],
    a: float,
    b: float,
    n: int = 4,
    mode: str = "left",
    exact_integral: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Aturan Persegi Panjang (Riemann) — murah, kasar, dan menyisipkan Truncation Error."""
    method_name = f"Integrasi Persegi Panjang ({mode}, n={n})"
    formula_display = "I_rect = h * sum_{i=0..n-1} f(x_i)"

    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(epsilon)):
        return _invalid_integration_result(
            method_name, formula_display, b, "Batas integrasi a, b, atau epsilon tidak berhingga."
        )
    if n < 1 or a == b or mode not in ("left", "right", "midpoint"):
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            f"Parameter persegi panjang tidak valid: a={a}, b={b}, n={n}, mode='{mode}'.",
        )

    h = (b - a) / n
    bars: list[dict[str, float]] = []
    visual_points: list[tuple[float, float]] = []
    total = 0.0

    try:
        for i in range(n):
            x0 = a + i * h
            x1 = a + (i + 1) * h
            if mode == "left":
                sample_x = x0
            elif mode == "right":
                sample_x = x1
            else:
                sample_x = 0.5 * (x0 + x1)
            height = _safe_eval(func, sample_x)
            total += height
            bars.append({"x0": x0, "x1": x1, "sample_x": sample_x, "height": height})
            visual_points.append((sample_x, height))
    except ZeroDivisionError as exc:
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            f"Pembagian dengan nol pada integrasi persegi panjang: {exc}",
            penalty=DIVISION_BY_ZERO_DAMAGE,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            f"Evaluasi fungsi pada integrasi persegi panjang gagal: {exc}",
        )

    integral = h * total
    ref = exact_integral if exact_integral is not None else _reference_integral(func, a, b)
    current_error = abs(ref - integral) if ref is not None else float("inf")
    block_area = abs(integral)
    is_converged = math.isfinite(current_error) and current_error < epsilon

    steps_log = [
        f"Integrasi Persegi Panjang ({mode}) pada [{a:.4f}, {b:.4f}] dengan n={n}, h={h:.4f}.",
        f"Hasil aproksimasi I = {integral:.6f}, Block diperoleh = {block_area:.2f}.",
        f"Galat pemotongan (truncation error) = {current_error:.6f}.",
        "[PENALTI] Metode kasar menyisipkan 1 kartu Status 'Truncation Error' ke Discard Pile!",
    ]

    return NumericalResult(
        next_x=b,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=visual_points,
        method_name=method_name,
        formula_display=formula_display,
        computed_value=integral,
        block_area=block_area,
        is_converged=is_converged,
        status_cards_to_add=["truncation_error"],
        visual_geometry={"type": "rectangle", "a": a, "b": b, "n": n, "h": h, "bars": bars},
        metadata={"a": a, "b": b, "n": n, "h": h, "mode": mode, "integral": integral, "reference": ref},
    )


def trapezoid_rule(
    func: Callable[[float], float],
    a: float,
    b: float,
    n: int = 4,
    exact_integral: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Aturan Trapesium Komposit — akurasi menengah tanpa penalti kartu Status."""
    method_name = f"Integrasi Trapesium (n={n})"
    formula_display = "I_trap = (h/2) * [f(x_0) + 2*sum(f(x_i)) + f(x_n)]"

    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(epsilon)):
        return _invalid_integration_result(
            method_name, formula_display, b, "Batas integrasi a, b, atau epsilon tidak berhingga."
        )
    if n < 1 or a == b:
        return _invalid_integration_result(
            method_name, formula_display, b, f"Parameter Trapesium tidak valid: a={a}, b={b}, n={n}."
        )

    h = (b - a) / n
    xs = [a + i * h for i in range(n + 1)]
    try:
        ys = [_safe_eval(func, x) for x in xs]
    except ZeroDivisionError as exc:
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            f"Pembagian dengan nol pada integrasi Trapesium: {exc}",
            penalty=DIVISION_BY_ZERO_DAMAGE,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        return _invalid_integration_result(
            method_name, formula_display, b, f"Evaluasi integrasi Trapesium gagal: {exc}"
        )

    interior_sum = sum(ys[1:-1])
    integral = (h / 2.0) * (ys[0] + 2.0 * interior_sum + ys[-1])
    ref = exact_integral if exact_integral is not None else _reference_integral(func, a, b)
    current_error = abs(ref - integral) if ref is not None else float("inf")
    block_area = abs(integral)
    is_converged = math.isfinite(current_error) and current_error < epsilon

    trapezoids = [
        {"x0": xs[i], "x1": xs[i + 1], "y0": ys[i], "y1": ys[i + 1]} for i in range(n)
    ]

    steps_log = [
        f"Integrasi Trapesium pada [{a:.4f}, {b:.4f}] dengan n={n}, h={h:.4f}.",
        f"Hasil aproksimasi I = {integral:.6f}, Block diperoleh = {block_area:.2f}.",
        f"Galat pemotongan = {current_error:.6f} (tanpa penalti kartu Status).",
    ]

    return NumericalResult(
        next_x=b,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=list(zip(xs, ys)),
        method_name=method_name,
        formula_display=formula_display,
        computed_value=integral,
        block_area=block_area,
        is_converged=is_converged,
        status_cards_to_add=[],
        visual_geometry={"type": "trapezoid", "a": a, "b": b, "n": n, "h": h, "trapezoids": trapezoids},
        metadata={"a": a, "b": b, "n": n, "h": h, "integral": integral, "reference": ref},
    )


def simpson_one_third(
    func: Callable[[float], float],
    a: float,
    b: float,
    n: int = 4,
    exact_integral: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Aturan Simpson 1/3 Komposit — hanya aktif jika jumlah partisi n genap."""
    method_name = f"Integrasi Simpson 1/3 (n={n})"
    formula_display = "I_simpson = (h/3) * [f(x_0) + 4*sum_ganjil + 2*sum_genap + f(x_n)]"

    # Guard wajib Simpson 1/3: n harus bilangan genap >= 2
    if n < 2 or n % 2 != 0:
        reason = (
            f"Aturan Simpson 1/3 membutuhkan jumlah partisi n genap (>= 2), namun diterima n={n}."
        )
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            reason,
            is_divergent=False,
            penalty=0,
        )

    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(epsilon)):
        return _invalid_integration_result(
            method_name, formula_display, b, "Batas integrasi a, b, atau epsilon tidak berhingga."
        )
    if a == b:
        return _invalid_integration_result(
            method_name, formula_display, b, f"Interval integrasi tidak valid karena a == b ({a:.4f})."
        )

    h = (b - a) / n
    xs = [a + i * h for i in range(n + 1)]
    try:
        ys = [_safe_eval(func, x) for x in xs]
    except ZeroDivisionError as exc:
        return _invalid_integration_result(
            method_name,
            formula_display,
            b,
            f"Pembagian dengan nol pada integrasi Simpson 1/3: {exc}",
            penalty=DIVISION_BY_ZERO_DAMAGE,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        return _invalid_integration_result(
            method_name, formula_display, b, f"Evaluasi integrasi Simpson 1/3 gagal: {exc}"
        )

    odd_sum = sum(ys[i] for i in range(1, n, 2))
    even_sum = sum(ys[i] for i in range(2, n, 2))
    integral = (h / 3.0) * (ys[0] + 4.0 * odd_sum + 2.0 * even_sum + ys[n])

    ref = exact_integral if exact_integral is not None else _reference_integral(func, a, b)
    current_error = abs(ref - integral) if ref is not None else float("inf")
    block_area = abs(integral)
    is_converged = math.isfinite(current_error) and current_error < epsilon

    # Konstruksi kurva parabola kuadratik Lagrange tiap pasangan subinterval
    parabolas: list[list[tuple[float, float]]] = []
    for k in range(0, n, 2):
        x0, x1, x2 = xs[k], xs[k + 1], xs[k + 2]
        y0, y1, y2 = ys[k], ys[k + 1], ys[k + 2]
        curve: list[tuple[float, float]] = []
        for step_idx in range(13):
            sx = x0 + (x2 - x0) * (step_idx / 12.0)
            l0 = ((sx - x1) * (sx - x2)) / ((x0 - x1) * (x0 - x2))
            l1 = ((sx - x0) * (sx - x2)) / ((x1 - x0) * (x1 - x2))
            l2 = ((sx - x0) * (sx - x1)) / ((x2 - x0) * (x2 - x1))
            curve.append((sx, y0 * l0 + y1 * l1 + y2 * l2))
        parabolas.append(curve)

    steps_log = [
        f"Integrasi Simpson 1/3 pada [{a:.4f}, {b:.4f}] dengan partisi genap n={n}, h={h:.4f}.",
        f"Hasil presisi tinggi I = {integral:.6f}, Block diperoleh = {block_area:.2f}.",
        f"Galat pemotongan = {current_error:.8f} (akurasi O(h^4), tanpa penalti).",
    ]

    return NumericalResult(
        next_x=b,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=list(zip(xs, ys)),
        method_name=method_name,
        formula_display=formula_display,
        computed_value=integral,
        block_area=block_area,
        is_converged=is_converged,
        status_cards_to_add=[],
        visual_geometry={"type": "simpson", "a": a, "b": b, "n": n, "h": h, "parabolas": parabolas},
        metadata={"a": a, "b": b, "n": n, "h": h, "integral": integral, "reference": ref},
    )
