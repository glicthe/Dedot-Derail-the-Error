"""Modul 3: Persamaan Non-Linier (murni Python, tanpa Pygame).

Mengimplementasikan Metode Tertutup (Bisection / Bagi Dua) dengan jaminan
konvergensi serta Metode Terbuka (Newton-Raphson) dengan guard divergensi.
"""

from __future__ import annotations

import math
from typing import Callable

from config import (
    DEFAULT_EPSILON,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
    INTERNAL_DERIVATIVE_H,
    MAX_SAFE_FLOAT,
    NEWTON_DERIVATIVE_MIN,
)
from engine.combat.models import NumericalResult


def _safe_eval(func: Callable[[float], float], x: float) -> float:
    """Mengevaluasi f(x) secara aman dan memastikan hasil berhingga."""
    if not math.isfinite(x):
        raise ValueError(f"Input x tidak berhingga: {x}")
    val = float(func(x))
    if not math.isfinite(val):
        raise ValueError(f"Evaluasi f({x}) menghasilkan nilai tidak berhingga: {val}")
    return val


def bisection_step(
    func: Callable[[float], float],
    a: float,
    b: float,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Melakukan 1 langkah Metode Bisection pada interval tertutup [a, b]."""
    method_name = "Metode Bisection (Tertutup)"
    formula_display = "c = (a + b) / 2, syarat f(a) * f(b) < 0"

    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(epsilon)):
        reason = "Batas interval a, b, atau toleransi epsilon tidak berhingga."
        return NumericalResult(
            next_x=0.0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    if a == b:
        reason = f"Interval Bisection tidak valid karena a == b ({a:.4f})."
        return NumericalResult(
            next_x=a,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    if a > b:
        a, b = b, a

    try:
        fa = _safe_eval(func, a)
        fb = _safe_eval(func, b)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat mengevaluasi ujung interval [{a}, {b}]: {exc}"
        return NumericalResult(
            next_x=0.5 * (a + b),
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
        reason = f"Evaluasi fungsi pada interval [{a}, {b}] gagal: {exc}"
        return NumericalResult(
            next_x=0.5 * (a + b),
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    if fa == 0.0 or fb == 0.0:
        exact_root = a if fa == 0.0 else b
        return NumericalResult(
            next_x=exact_root,
            current_error=0.0,
            is_divergent=False,
            steps_log=[f"Akar eksak ditemukan pada batas interval x = {exact_root:.6f} (f(x) = 0)."],
            visual_points=[(a, fa), (exact_root, 0.0), (b, fb)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=0.0,
            is_converged=True,
            visual_geometry={
                "type": "bisection",
                "a": a,
                "b": b,
                "new_a": exact_root,
                "new_b": exact_root,
                "c": exact_root,
                "f_c": 0.0,
            },
            metadata={
                "a": exact_root,
                "b": exact_root,
                "prev_a": a,
                "prev_b": b,
                "midpoint": exact_root,
                "f_a": fa,
                "f_b": fb,
                "f_c": 0.0,
                "residual": 0.0,
                "bracket_width": 0.0,
                "prev_bracket_width": abs(b - a),
            },
        )

    # Guard wajib Bisection: harus f(a) * f(b) < 0
    if fa * fb > 0.0:
        reason = (
            f"Syarat Bisection f(a)*f(b) < 0 tidak terpenuhi pada [{a:.4f}, {b:.4f}] "
            f"(f(a)={fa:.4f}, f(b)={fb:.4f})."
        )
        return NumericalResult(
            next_x=0.5 * (a + b),
            current_error=min(abs(fa), abs(fb)),
            is_divergent=False,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(a, fa), (b, fb)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fa,
            is_converged=False,
            guard_triggered=True,
            guard_reason=reason,
            visual_geometry={
                "type": "bisection",
                "a": a,
                "b": b,
                "new_a": a,
                "new_b": b,
                "c": 0.5 * (a + b),
                "f_c": None,
            },
            metadata={
                "a": a,
                "b": b,
                "prev_a": a,
                "prev_b": b,
                "f_a": fa,
                "f_b": fb,
                "bracket_width": abs(b - a),
            },
        )

    c = 0.5 * (a + b)
    try:
        fc = _safe_eval(func, c)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol pada titik tengah c={c:.6f}: {exc}"
        return NumericalResult(
            next_x=c,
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
        reason = f"Evaluasi titik tengah c={c:.6f} gagal: {exc}"
        return NumericalResult(
            next_x=c,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    if fc == 0.0:
        new_a = c
        new_b = c
        current_error = 0.0
    elif fa * fc < 0.0:
        new_a = a
        new_b = c
        current_error = abs(new_b - new_a) / 2.0
    else:
        new_a = c
        new_b = b
        current_error = abs(new_b - new_a) / 2.0

    is_converged = current_error < epsilon
    steps_log = [
        f"Interval [{a:.6f}, {b:.6f}]: f(a)={fa:.6f}, f(b)={fb:.6f}, f(a)*f(b) < 0 terpenuhi.",
        f"Titik tengah c = ({a:.6f} + {b:.6f}) / 2 = {c:.6f}, f(c) = {fc:.6f}.",
        f"Interval baru [{new_a:.6f}, {new_b:.6f}], lebar menyusut 50% menjadi {abs(new_b - new_a):.6f}, "
        f"galat batas = {current_error:.6f}.",
    ]

    return NumericalResult(
        next_x=c,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=[(a, fa), (c, fc), (b, fb)],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=fc,
        is_converged=is_converged,
        visual_geometry={
            "type": "bisection",
            "a": a,
            "b": b,
            "new_a": new_a,
            "new_b": new_b,
            "c": c,
            "f_c": fc,
        },
        metadata={
            "a": new_a,
            "b": new_b,
            "prev_a": a,
            "prev_b": b,
            "midpoint": c,
            "f_a": fa,
            "f_b": fb,
            "f_c": fc,
            "residual": abs(fc),
            "bracket_width": abs(new_b - new_a),
            "prev_bracket_width": abs(b - a),
        },
    )


def bisection_solve(
    func: Callable[[float], float],
    a: float,
    b: float,
    epsilon: float = DEFAULT_EPSILON,
    max_iter: int = 100,
) -> NumericalResult:
    """Menjalankan iterasi Metode Bisection hingga konvergen atau mencapai max_iter."""
    if max_iter < 1:
        reason = f"Jumlah iterasi maksimum tidak valid: max_iter={max_iter}."
        return NumericalResult(
            next_x=0.5 * (a + b),
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name="Metode Bisection (Tertutup)",
            guard_triggered=True,
            guard_reason=reason,
        )

    curr_a, curr_b = a, b
    all_logs: list[str] = []
    all_points: list[tuple[float, float]] = []
    last_res: NumericalResult | None = None
    iterations = 0

    for i in range(1, max_iter + 1):
        res = bisection_step(func, curr_a, curr_b, epsilon=epsilon)
        last_res = res
        iterations = i
        all_logs.append(f"--- Iterasi {i} ---")
        all_logs.extend(res.steps_log)
        all_points.extend(res.visual_points)

        if res.guard_triggered or res.is_divergent or res.is_converged:
            break
        curr_a = float(res.metadata["a"])
        curr_b = float(res.metadata["b"])

    assert last_res is not None
    last_res.steps_log = all_logs
    last_res.visual_points = all_points
    last_res.metadata["iterations"] = iterations
    return last_res


def newton_raphson_step(
    func: Callable[[float], float],
    x_n: float,
    df: Callable[[float], float] | None = None,
    epsilon: float = DEFAULT_EPSILON,
    h: float = INTERNAL_DERIVATIVE_H,
) -> NumericalResult:
    """Melakukan 1 langkah Metode Newton-Raphson dengan guard turunan datar."""
    method_name = "Metode Newton-Raphson (Terbuka)"
    formula_display = "x_{n+1} = x_n - f(x_n) / f'(x_n)"

    if not (math.isfinite(x_n) and math.isfinite(epsilon) and math.isfinite(h) and h > 0.0):
        reason = "Input x_n, epsilon, atau langkah diferensiasi h tidak valid."
        return NumericalResult(
            next_x=0.0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    try:
        fx = _safe_eval(func, x_n)
        if abs(fx) > MAX_SAFE_FLOAT:
            raise OverflowError(f"|f(x_n)|={abs(fx)} melampaui batas aman.")
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat mengevaluasi f({x_n}): {exc}"
        return NumericalResult(
            next_x=x_n,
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
        reason = f"Evaluasi f({x_n}) gagal atau divergen: {exc}"
        return NumericalResult(
            next_x=x_n,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    try:
        if df is not None:
            dfx = _safe_eval(df, x_n)
        else:
            f_plus = _safe_eval(func, x_n + h)
            f_minus = _safe_eval(func, x_n - h)
            dfx = (f_plus - f_minus) / (2.0 * h)
            if not math.isfinite(dfx):
                raise ValueError("Turunan numerik menghasilkan nilai tidak berhingga.")
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat menghitung f'({x_n}): {exc}"
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx,
            stability_penalty=DIVISION_BY_ZERO_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        reason = f"Evaluasi turunan f'({x_n}) gagal: {exc}"
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    # Guard wajib Newton-Raphson: |f'(x_n)| < 0.05 atau tepat 0 memicu divergensi
    if abs(dfx) < NEWTON_DERIVATIVE_MIN:
        is_zero = dfx == 0.0
        penalty = DIVISION_BY_ZERO_DAMAGE if is_zero else DIVERGENCE_STABILITY_DAMAGE
        reason = (
            f"DIVERGENSI Newton-Raphson: |f'({x_n:.4f})| = {abs(dfx):.6f} < {NEWTON_DERIVATIVE_MIN} "
            f"(gradien terlalu datar / mendekati pembagian nol)."
        )
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx),
            is_divergent=True,
            steps_log=[
                f"x_n = {x_n:.6f}, f(x_n) = {fx:.6f}, f'(x_n) = {dfx:.6f}.",
                f"[GUARD] {reason} Penalti Stability: -{penalty}.",
            ],
            visual_points=[(x_n, fx)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx,
            gradient=dfx,
            is_converged=False,
            stability_penalty=penalty,
            guard_triggered=True,
            guard_reason=reason,
            visual_geometry={
                "type": "newton",
                "x_n": x_n,
                "f_x": fx,
                "df_x": dfx,
                "x_next": x_n,
                "divergent": True,
            },
            metadata={"x_n": x_n, "f_x": fx, "df_x": dfx},
        )

    x_next = x_n - (fx / dfx)
    if not math.isfinite(x_next) or abs(x_next) > MAX_SAFE_FLOAT:
        reason = f"Lonjakan Newton-Raphson x_{{n+1}} = {x_next} melampaui batas aman (divergen)."
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx,
            gradient=dfx,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    try:
        f_next = _safe_eval(func, x_next)
        if abs(f_next) > MAX_SAFE_FLOAT:
            raise OverflowError(f"|f(x_{{n+1}})|={abs(f_next)} melampaui batas aman.")
    except (ZeroDivisionError, OverflowError, ValueError, TypeError) as exc:
        reason = f"Evaluasi titik baru x_{{n+1}}={x_next:.4f} menghasilkan divergensi: {exc}"
        return NumericalResult(
            next_x=x_next,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx), (x_next, 0.0)],
            method_name=method_name,
            formula_display=formula_display,
            gradient=dfx,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    current_error = abs(f_next)
    is_converged = current_error < epsilon
    steps_log = [
        f"Titik awal x_n = {x_n:.6f}, f(x_n) = {fx:.6f}, f'(x_n) = {dfx:.6f}.",
        f"Garis singgung memotong sumbu-x di x_{{n+1}} = {x_n:.6f} - ({fx:.6f} / {dfx:.6f}) = {x_next:.6f}.",
        f"Residual baru |f(x_{{n+1}})| = {current_error:.6f} (Target < {epsilon}).",
    ]

    return NumericalResult(
        next_x=x_next,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=[(x_n, fx), (x_next, 0.0), (x_next, f_next)],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=f_next,
        gradient=dfx,
        is_converged=is_converged,
        visual_geometry={
            "type": "newton",
            "x_n": x_n,
            "f_x": fx,
            "df_x": dfx,
            "x_next": x_next,
            "f_next": f_next,
            "tangent_segment": [(x_n, fx), (x_next, 0.0)],
            "vertical_drop": [(x_next, 0.0), (x_next, f_next)],
        },
        metadata={
            "x_n": x_n,
            "f_x": fx,
            "df_x": dfx,
            "x_next": x_next,
            "f_next": f_next,
            "step_size": abs(x_next - x_n),
        },
    )


def newton_raphson_solve(
    func: Callable[[float], float],
    x0: float,
    df: Callable[[float], float] | None = None,
    epsilon: float = DEFAULT_EPSILON,
    max_iter: int = 50,
) -> NumericalResult:
    """Menjalankan iterasi Newton-Raphson hingga konvergen, divergen, atau max_iter."""
    if max_iter < 1:
        reason = f"Jumlah iterasi maksimum tidak valid: max_iter={max_iter}."
        return NumericalResult(
            next_x=x0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name="Metode Newton-Raphson (Terbuka)",
            guard_triggered=True,
            guard_reason=reason,
        )

    curr_x = x0
    all_logs: list[str] = []
    all_points: list[tuple[float, float]] = []
    last_res: NumericalResult | None = None
    iterations = 0

    for i in range(1, max_iter + 1):
        res = newton_raphson_step(func, curr_x, df=df, epsilon=epsilon)
        last_res = res
        iterations = i
        all_logs.append(f"--- Iterasi {i} ---")
        all_logs.extend(res.steps_log)
        all_points.extend(res.visual_points)

        if res.is_divergent or res.guard_triggered or res.is_converged:
            break
        curr_x = res.next_x

    assert last_res is not None
    last_res.steps_log = all_logs
    last_res.visual_points = all_points
    last_res.metadata["iterations"] = iterations
    return last_res
