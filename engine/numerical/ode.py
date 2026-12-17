"""Modul 7: Persamaan Diferensial Biasa / PDB (murni Python, tanpa Pygame).

Menyediakan solver Metode Euler (orde-1) dan Runge-Kutta Orde-4 / RK4
untuk simulasi langkah waktu dan penekanan pertumbuhan sistem musuh.
"""

from __future__ import annotations

import math
from typing import Callable

from config import (
    DEFAULT_EPSILON,
    DEFAULT_ODE_STEP_H,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
    MAX_SAFE_FLOAT,
)
from engine.combat.models import NumericalResult


def _safe_eval_ode(g_func: Callable[[float, float], float], t: float, y: float) -> float:
    """Mengevaluasi dy/dt = g(t, y) secara aman dengan pemeriksaan nilai berhingga."""
    if not (math.isfinite(t) and math.isfinite(y)):
        raise ValueError(f"Input ODE (t={t}, y={y}) tidak berhingga.")
    slope = float(g_func(t, y))
    if not math.isfinite(slope) or abs(slope) > MAX_SAFE_FLOAT:
        raise OverflowError(f"Gradien ODE g({t}, {y}) = {slope} divergen atau tidak berhingga.")
    return slope


def _compute_ode_error(
    t_next: float,
    y_next: float,
    exact_y_func: Callable[[float], float] | None,
    target_y: float,
) -> float:
    """Menghitung galat ODE terhadap solusi eksak (jika ada) atau target_y."""
    if exact_y_func is not None:
        exact_val = float(exact_y_func(t_next))
        if not math.isfinite(exact_val):
            raise ValueError(f"Solusi eksak y({t_next}) tidak berhingga.")
        return abs(exact_val - y_next)
    return abs(y_next - target_y)


def _ode_guard_result(
    method_name: str,
    formula_display: str,
    t_n: float,
    reason: str,
    penalty: int = DIVERGENCE_STABILITY_DAMAGE,
) -> NumericalResult:
    """Membentuk hasil divergen terstandar untuk solver PDB."""
    return NumericalResult(
        next_x=t_n if math.isfinite(t_n) else 0.0,
        current_error=float("inf"),
        is_divergent=True,
        steps_log=[f"[GUARD] {reason}"],
        method_name=method_name,
        formula_display=formula_display,
        stability_penalty=penalty,
        guard_triggered=True,
        guard_reason=reason,
    )


def euler_step(
    g_func: Callable[[float, float], float],
    t_n: float,
    y_n: float,
    h: float = DEFAULT_ODE_STEP_H,
    exact_y_func: Callable[[float], float] | None = None,
    target_y: float = 0.0,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Melakukan 1 langkah Metode Euler: y_{n+1} = y_n + h * g(t_n, y_n)."""
    method_name = "Metode Euler (PDB Orde-1)"
    formula_display = "y_{n+1} = y_n + h * g(t_n, y_n)"

    if (
        not (math.isfinite(t_n) and math.isfinite(y_n) and math.isfinite(h) and math.isfinite(target_y) and math.isfinite(epsilon))
        or h <= 0.0
    ):
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Parameter langkah Euler tidak valid (h={h}, t_n={t_n}, y_n={y_n}).",
        )

    try:
        slope = _safe_eval_ode(g_func, t_n, y_n)
        t_next = t_n + h
        y_next = y_n + h * slope
        if not math.isfinite(y_next) or abs(y_next) > MAX_SAFE_FLOAT:
            raise OverflowError(f"Nilai y_{{n+1}} = {y_next} melampaui batas aman.")
        current_error = _compute_ode_error(t_next, y_next, exact_y_func, target_y)
    except ZeroDivisionError as exc:
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Pembagian dengan nol pada langkah Euler: {exc}",
            penalty=DIVISION_BY_ZERO_DAMAGE,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Langkah Euler mengalami divergensi: {exc}",
        )

    # Estimasi galat pemotongan lokal dibandingkan 1 langkah RK4 referensi
    local_truncation_error: float | None = None
    try:
        k1 = slope
        k2 = _safe_eval_ode(g_func, t_n + 0.5 * h, y_n + 0.5 * h * k1)
        k3 = _safe_eval_ode(g_func, t_n + 0.5 * h, y_n + 0.5 * h * k2)
        k4 = _safe_eval_ode(g_func, t_n + h, y_n + h * k3)
        rk4_ref = y_n + (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
        if math.isfinite(rk4_ref):
            local_truncation_error = abs(rk4_ref - y_next)
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        local_truncation_error = None

    is_converged = math.isfinite(current_error) and current_error < epsilon
    trajectory = [(t_n, y_n), (t_next, y_next)]

    steps_log = [
        f"Langkah Euler dari (t={t_n:.4f}, y={y_n:.6f}) dengan h={h:.4f}.",
        f"g(t_n, y_n) = {slope:.6f} -> y_{{n+1}} = {y_n:.6f} + {h:.4f} * {slope:.6f} = {y_next:.6f}.",
        f"Galat saat ini = {current_error:.6f} (Galat lokal vs RK4 = "
        f"{f'{local_truncation_error:.6f}' if local_truncation_error is not None else 'N/A'}).",
    ]

    return NumericalResult(
        next_x=t_next,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=trajectory,
        method_name=method_name,
        formula_display=formula_display,
        computed_value=y_next,
        gradient=slope,
        is_converged=is_converged,
        visual_geometry={"type": "ode", "method": "euler", "trajectory": trajectory},
        metadata={
            "t_n": t_n,
            "y_n": y_n,
            "t_next": t_next,
            "y_next": y_next,
            "h": h,
            "slope": slope,
            "local_truncation_error": local_truncation_error,
        },
    )


def rk4_step(
    g_func: Callable[[float, float], float],
    t_n: float,
    y_n: float,
    h: float = DEFAULT_ODE_STEP_H,
    exact_y_func: Callable[[float], float] | None = None,
    target_y: float = 0.0,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Melakukan 1 langkah Runge-Kutta Orde-4 (RK4) dengan presisi tinggi."""
    method_name = "Metode Runge-Kutta Orde-4 (RK4)"
    formula_display = "y_{n+1} = y_n + (h/6)*(k1 + 2*k2 + 2*k3 + k4)"

    if (
        not (math.isfinite(t_n) and math.isfinite(y_n) and math.isfinite(h) and math.isfinite(target_y) and math.isfinite(epsilon))
        or h <= 0.0
    ):
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Parameter langkah RK4 tidak valid (h={h}, t_n={t_n}, y_n={y_n}).",
        )

    try:
        k1 = _safe_eval_ode(g_func, t_n, y_n)
        k2 = _safe_eval_ode(g_func, t_n + 0.5 * h, y_n + 0.5 * h * k1)
        k3 = _safe_eval_ode(g_func, t_n + 0.5 * h, y_n + 0.5 * h * k2)
        k4 = _safe_eval_ode(g_func, t_n + h, y_n + h * k3)

        weighted_slope = (k1 + 2.0 * k2 + 2.0 * k3 + k4) / 6.0
        t_next = t_n + h
        y_next = y_n + h * weighted_slope
        if not math.isfinite(y_next) or abs(y_next) > MAX_SAFE_FLOAT:
            raise OverflowError(f"Nilai y_{{n+1}} = {y_next} melampaui batas aman.")
        current_error = _compute_ode_error(t_next, y_next, exact_y_func, target_y)
    except ZeroDivisionError as exc:
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Pembagian dengan nol pada langkah RK4: {exc}",
            penalty=DIVISION_BY_ZERO_DAMAGE,
        )
    except (OverflowError, ValueError, TypeError) as exc:
        return _ode_guard_result(
            method_name,
            formula_display,
            t_n,
            f"Langkah RK4 mengalami divergensi: {exc}",
        )

    is_converged = math.isfinite(current_error) and current_error < epsilon
    trajectory = [(t_n, y_n), (t_next, y_next)]

    steps_log = [
        f"Langkah RK4 dari (t={t_n:.4f}, y={y_n:.6f}) dengan h={h:.4f}.",
        f"k1={k1:.6f}, k2={k2:.6f}, k3={k3:.6f}, k4={k4:.6f}.",
        f"y_{{n+1}} = {y_next:.6f} pada t_{{n+1}} = {t_next:.4f}, galat = {current_error:.8f}.",
    ]

    return NumericalResult(
        next_x=t_next,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=trajectory,
        method_name=method_name,
        formula_display=formula_display,
        computed_value=y_next,
        gradient=weighted_slope,
        is_converged=is_converged,
        visual_geometry={"type": "ode", "method": "rk4", "trajectory": trajectory},
        metadata={
            "t_n": t_n,
            "y_n": y_n,
            "t_next": t_next,
            "y_next": y_next,
            "h": h,
            "k1": k1,
            "k2": k2,
            "k3": k3,
            "k4": k4,
        },
    )


def _ode_solve(
    step_fn: Callable[..., NumericalResult],
    method_tag: str,
    g_func: Callable[[float, float], float],
    t0: float,
    y0: float,
    h: float,
    steps: int,
    exact_y_func: Callable[[float], float] | None,
    target_y: float,
    epsilon: float,
) -> NumericalResult:
    """Helper terpadu untuk menjalankan simulasi multi-langkah Euler atau RK4."""
    if steps < 1:
        return _ode_guard_result(
            f"Simulasi {method_tag}",
            "",
            t0,
            f"Jumlah langkah simulasi ODE harus >= 1 (diterima steps={steps}).",
        )

    curr_t, curr_y = t0, y0
    trajectory: list[tuple[float, float]] = [(t0, y0)]
    all_logs: list[str] = []
    last_res: NumericalResult | None = None
    executed = 0

    for i in range(1, steps + 1):
        res = step_fn(
            g_func=g_func,
            t_n=curr_t,
            y_n=curr_y,
            h=h,
            exact_y_func=exact_y_func,
            target_y=target_y,
            epsilon=epsilon,
        )
        last_res = res
        executed = i
        all_logs.append(f"--- Langkah {i} ---")
        all_logs.extend(res.steps_log)

        if res.is_divergent or res.guard_triggered:
            break

        curr_t = res.next_x
        curr_y = res.computed_value
        trajectory.append((curr_t, curr_y))

    assert last_res is not None
    last_res.steps_log = all_logs
    last_res.visual_points = trajectory
    last_res.visual_geometry["trajectory"] = trajectory
    last_res.metadata["steps"] = executed
    last_res.metadata["trajectory"] = trajectory
    return last_res


def euler_solve(
    g_func: Callable[[float, float], float],
    t0: float,
    y0: float,
    h: float = DEFAULT_ODE_STEP_H,
    steps: int = 5,
    exact_y_func: Callable[[float], float] | None = None,
    target_y: float = 0.0,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Menjalankan simulasi Metode Euler sebanyak beberapa langkah waktu."""
    return _ode_solve(
        euler_step, "Euler", g_func, t0, y0, h, steps, exact_y_func, target_y, epsilon
    )


def rk4_solve(
    g_func: Callable[[float, float], float],
    t0: float,
    y0: float,
    h: float = DEFAULT_ODE_STEP_H,
    steps: int = 5,
    exact_y_func: Callable[[float], float] | None = None,
    target_y: float = 0.0,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Menjalankan simulasi Metode Runge-Kutta Orde-4 sebanyak beberapa langkah waktu."""
    return _ode_solve(
        rk4_step, "RK4", g_func, t0, y0, h, steps, exact_y_func, target_y, epsilon
    )
