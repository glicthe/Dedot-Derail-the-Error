"""Modul 6: Turunan Numerik (murni Python, tanpa Pygame).

Menyediakan metode Beda Hingga Maju (Forward), Mundur (Backward), dan Terpusat
(Central Difference) untuk utilitas kartu, manipulasi dek, dan pengali serangan.
"""

from __future__ import annotations

import math
from typing import Any, Callable

from config import (
    DEFAULT_EPSILON,
    DEFAULT_FINITE_DIFF_H,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
    INTERNAL_DERIVATIVE_H,
)
from engine.combat.models import NumericalResult


def _safe_eval(func: Callable[[float], float], x: float) -> float:
    """Mengevaluasi f(x) secara aman dan memastikan hasil bernilai berhingga."""
    if not math.isfinite(x):
        raise ValueError(f"Titik evaluasi x tidak berhingga: {x}")
    val = float(func(x))
    if not math.isfinite(val):
        raise ValueError(f"Hasil f({x}) tidak berhingga: {val}")
    return val


def _compute_finite_difference(
    func: Callable[[float], float],
    x: float,
    h: float,
    mode: str,
    method_name: str,
    formula_display: str,
    utility_action: str,
    order_of_accuracy: str,
    exact_derivative: Callable[[float], float] | float | None = None,
    epsilon: float = DEFAULT_EPSILON,
    extra_metadata: dict[str, Any] | None = None,
) -> NumericalResult:
    """Helper terpadu untuk menghitung beda hingga maju, mundur, atau terpusat."""
    if (
        not (math.isfinite(x) and math.isfinite(h) and math.isfinite(epsilon))
        or h <= 0.0
        or abs(h) < 1e-12
    ):
        reason = f"Ukuran langkah diferensiasi h={h} tidak valid (harus berhingga dan > 0)."
        return NumericalResult(
            next_x=x if math.isfinite(x) else 0.0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVISION_BY_ZERO_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    try:
        if mode == "forward":
            x1, x2 = x, x + h
            y1, y2 = _safe_eval(func, x1), _safe_eval(func, x2)
            slope = (y2 - y1) / h
        elif mode == "backward":
            x1, x2 = x - h, x
            y1, y2 = _safe_eval(func, x1), _safe_eval(func, x2)
            slope = (y2 - y1) / h
        elif mode == "central":
            x1, x2 = x - h, x + h
            y1, y2 = _safe_eval(func, x1), _safe_eval(func, x2)
            slope = (y2 - y1) / (2.0 * h)
        else:
            raise ValueError(f"Mode beda hingga tidak dikenal: {mode}")

        if not math.isfinite(slope):
            raise OverflowError("Kemiringan turunan numerik menghasilkan nilai tidak berhingga.")

        if exact_derivative is not None:
            ref = (
                _safe_eval(exact_derivative, x)
                if callable(exact_derivative)
                else float(exact_derivative)
            )
            if not math.isfinite(ref):
                raise ValueError("Turunan eksak referensi tidak berhingga.")
        else:
            ref_h = INTERNAL_DERIVATIVE_H
            ref = (_safe_eval(func, x + ref_h) - _safe_eval(func, x - ref_h)) / (2.0 * ref_h)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat menghitung {method_name}: {exc}"
        return NumericalResult(
            next_x=x,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVISION_BY_ZERO_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        reason = f"Evaluasi {method_name} pada x={x} gagal: {exc}"
        return NumericalResult(
            next_x=x,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    current_error = abs(ref - slope)
    is_converged = math.isfinite(current_error) and current_error < epsilon
    secant_points = [(x1, y1), (x2, y2)]

    metadata: dict[str, Any] = {
        "x": x,
        "h": h,
        "mode": mode,
        "slope": slope,
        "reference_derivative": ref,
        "order_of_accuracy": order_of_accuracy,
        "utility_action": utility_action,
    }
    if extra_metadata:
        metadata.update(extra_metadata)

    steps_log = [
        f"{method_name} di x = {x:.4f} dengan h = {h:.4f} (akurasi {order_of_accuracy}).",
        f"f({x1:.4f}) = {y1:.6f}, f({x2:.4f}) = {y2:.6f} -> f'(x) ~ {slope:.6f}.",
        f"Nilai referensi f'(x) = {ref:.6f}, galat aproksimasi = {current_error:.6f}.",
    ]

    return NumericalResult(
        next_x=x,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=secant_points,
        method_name=method_name,
        formula_display=formula_display,
        computed_value=slope,
        gradient=slope,
        is_converged=is_converged,
        visual_geometry={
            "type": "derivative",
            "mode": mode,
            "x": x,
            "h": h,
            "slope": slope,
            "secant_points": secant_points,
        },
        metadata=metadata,
    )


def forward_difference(
    func: Callable[[float], float],
    x: float,
    h: float = DEFAULT_FINITE_DIFF_H,
    exact_derivative: Callable[[float], float] | float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Beda Hingga Maju O(h) — mengintip kartu teratas Draw Pile dan Intent musuh."""
    return _compute_finite_difference(
        func=func,
        x=x,
        h=h,
        mode="forward",
        method_name="Beda Hingga Maju (Forward Difference)",
        formula_display="f'(x) ~ (f(x + h) - f(x)) / h",
        utility_action="peek_draw_and_intent",
        order_of_accuracy="O(h)",
        exact_derivative=exact_derivative,
        epsilon=epsilon,
    )


def backward_difference(
    func: Callable[[float], float],
    x: float,
    h: float = DEFAULT_FINITE_DIFF_H,
    exact_derivative: Callable[[float], float] | float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Beda Hingga Mundur O(h) — memicu kembali efek kartu terakhir di Discard Pile."""
    return _compute_finite_difference(
        func=func,
        x=x,
        h=h,
        mode="backward",
        method_name="Beda Hingga Mundur (Backward Difference)",
        formula_display="f'(x) ~ (f(x) - f(x - h)) / h",
        utility_action="replay_last_discard",
        order_of_accuracy="O(h)",
        exact_derivative=exact_derivative,
        epsilon=epsilon,
    )


def central_difference(
    func: Callable[[float], float],
    x: float,
    h: float = DEFAULT_FINITE_DIFF_H,
    exact_derivative: Callable[[float], float] | float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Beda Hingga Terpusat O(h^2) — akurasi tertinggi, menggandakan efek Attack berikutnya."""
    return _compute_finite_difference(
        func=func,
        x=x,
        h=h,
        mode="central",
        method_name="Beda Hingga Terpusat (Central Difference)",
        formula_display="f'(x) ~ (f(x + h) - f(x - h)) / (2h)",
        utility_action="double_next_attack",
        order_of_accuracy="O(h^2)",
        exact_derivative=exact_derivative,
        epsilon=epsilon,
        extra_metadata={"attack_multiplier": 2.0},
    )
