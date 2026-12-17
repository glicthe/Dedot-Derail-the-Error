"""Modul 10: Optimasi (murni Python, tanpa Pygame).

Menyediakan Gradient Descent (dengan deteksi overshoot dan jebakan Local
Minimum) serta Simulated Annealing dengan probabilitas Boltzmann P = e^(-dE/T)
untuk meloloskan diri dari jebakan Local Minimum pada pertarungan Boss.
"""

from __future__ import annotations

import math
import random
from typing import Callable

from config import (
    DEFAULT_EPSILON,
    DEFAULT_LEARNING_RATE,
    DEFAULT_SA_COOLING_RATE,
    DEFAULT_SA_TEMPERATURE,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
    INTERNAL_DERIVATIVE_H,
    MAX_SAFE_FLOAT,
    SA_ACCEPT_MINOR_DAMAGE,
)
from engine.combat.models import NumericalResult


def _safe_eval(func: Callable[[float], float], x: float) -> float:
    """Mengevaluasi f(x) secara aman dan memvalidasi hasil berhingga."""
    if not math.isfinite(x):
        raise ValueError(f"Titik x tidak berhingga: {x}")
    val = float(func(x))
    if not math.isfinite(val):
        raise ValueError(f"Nilai fungsi f({x}) tidak berhingga: {val}")
    return val


def _eval_gradient(
    func: Callable[[float], float],
    x: float,
    df: Callable[[float], float] | None,
) -> float:
    """Mengevaluasi gradien analitik atau beda hingga terpusat."""
    if df is not None:
        return _safe_eval(df, x)
    h = INTERNAL_DERIVATIVE_H
    grad = (_safe_eval(func, x + h) - _safe_eval(func, x - h)) / (2.0 * h)
    if not math.isfinite(grad):
        raise OverflowError("Gradien numerik menghasilkan nilai tidak berhingga.")
    return grad


def sa_acceptance_probability(delta_e: float, temperature: float) -> float:
    """Menghitung probabilitas penerimaan Boltzmann P = exp(-delta_E / T)."""
    if not (math.isfinite(delta_e) and math.isfinite(temperature)) or temperature <= 0.0:
        raise ValueError(
            f"Input delta_e={delta_e} atau temperature={temperature} tidak valid (T harus > 0)."
        )
    if delta_e <= 0.0:
        return 1.0
    exponent = -delta_e / temperature
    if exponent < -700.0:
        return 0.0
    return math.exp(exponent)


def gradient_descent_step(
    func: Callable[[float], float],
    x_n: float,
    alpha: float = DEFAULT_LEARNING_RATE,
    df: Callable[[float], float] | None = None,
    global_min_x: float | None = None,
    global_min_val: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
) -> NumericalResult:
    """Melakukan 1 langkah Gradient Descent: x_{n+1} = x_n - alpha * grad f(x_n)."""
    method_name = f"Gradient Descent (alpha={alpha:.3g})"
    formula_display = "x_{n+1} = x_n - alpha * f'(x_n)"

    if (
        not (math.isfinite(x_n) and math.isfinite(alpha) and math.isfinite(epsilon))
        or alpha <= 0.0
    ):
        reason = f"Learning rate alpha={alpha} atau x_n={x_n} tidak valid (alpha harus > 0)."
        return NumericalResult(
            next_x=x_n if math.isfinite(x_n) else 0.0,
            current_error=float("inf"),
            is_divergent=False,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            guard_triggered=True,
            guard_reason=reason,
        )

    try:
        fx_n = _safe_eval(func, x_n)
        grad_n = _eval_gradient(func, x_n, df)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat evaluasi gradien di x={x_n}: {exc}"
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
        reason = f"Evaluasi Gradient Descent di x={x_n} gagal: {exc}"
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

    x_next = x_n - alpha * grad_n
    if (
        not math.isfinite(x_next)
        or abs(x_next) > MAX_SAFE_FLOAT
        or abs(x_next - x_n) > 50.0
    ):
        reason = (
            f"DIVERGENSI Overshoot: langkah Gradient Descent melonjak dari x={x_n:.4f} ke "
            f"{x_next:.4f} akibat learning rate alpha={alpha} terlalu besar!"
        )
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx_n - global_min_val) if global_min_val is not None else abs(grad_n),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx_n)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx_n,
            gradient=grad_n,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
            metadata={"x_n": x_n, "f_x": fx_n, "gradient": grad_n, "alpha": alpha, "overshot": True},
        )

    try:
        fx_next = _safe_eval(func, x_next)
        grad_next = _eval_gradient(func, x_next, df)
        explosion_limit = max(1e4, 100.0 * max(1.0, abs(fx_n)))
        if abs(fx_next) > MAX_SAFE_FLOAT or abs(fx_next) > explosion_limit:
            raise OverflowError(f"f(x_{{n+1}}) = {fx_next:.4f} melonjak ekstrem.")
    except (ZeroDivisionError, OverflowError, ValueError, TypeError) as exc:
        reason = f"DIVERGENSI Overshoot pada titik baru x_{{n+1}}={x_next:.4f}: {exc}"
        return NumericalResult(
            next_x=x_n,
            current_error=abs(fx_n - global_min_val) if global_min_val is not None else abs(grad_n),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            visual_points=[(x_n, fx_n)],
            method_name=method_name,
            formula_display=formula_display,
            computed_value=fx_n,
            gradient=grad_n,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
            metadata={"x_n": x_n, "f_x": fx_n, "gradient": grad_n, "alpha": alpha, "overshot": True},
        )

    overshot = fx_next > fx_n
    trapped = False
    if global_min_val is not None:
        current_error = abs(fx_next - global_min_val)
        trapped = (abs(grad_next) < epsilon) and (current_error >= epsilon)
    else:
        current_error = abs(grad_next)

    is_converged = (current_error < epsilon) and (not trapped)

    steps_log = [
        f"Posisi x_n = {x_n:.6f}, f(x_n) = {fx_n:.6f}, gradien f'(x_n) = {grad_n:.6f}.",
        f"Dengan alpha = {alpha:.4f}, x_{{n+1}} = {x_n:.6f} - {alpha:.4f} * {grad_n:.6f} = {x_next:.6f}.",
        f"Nilai baru f(x_{{n+1}}) = {fx_next:.6f}, galat terhadap target = {current_error:.6f}.",
    ]
    if overshot:
        steps_log.append("[PERINGATAN] f(x_{n+1}) > f(x_n): terjadi overshoot melewati lembah!")
    if trapped:
        steps_log.append(
            "[JEBAKAN] Gradien mendekati nol tetapi nilai belum mencapai Global Minimum (terjebak di Local Minimum)!"
        )

    return NumericalResult(
        next_x=x_next,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=[(x_n, fx_n), (x_next, fx_next)],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=fx_next,
        gradient=grad_next,
        is_converged=is_converged,
        visual_geometry={
            "type": "gradient_descent",
            "x_n": x_n,
            "f_x": fx_n,
            "x_next": x_next,
            "f_next": fx_next,
            "gradient": grad_n,
            "alpha": alpha,
            "global_min_x": global_min_x,
        },
        metadata={
            "x_n": x_n,
            "f_x": fx_n,
            "x_next": x_next,
            "f_next": fx_next,
            "gradient": grad_n,
            "grad_next": grad_next,
            "alpha": alpha,
            "overshot": overshot,
            "trapped_in_local_minimum": trapped,
        },
    )


def gradient_descent_solve(
    func: Callable[[float], float],
    x0: float,
    alpha: float = DEFAULT_LEARNING_RATE,
    df: Callable[[float], float] | None = None,
    global_min_x: float | None = None,
    global_min_val: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
    max_iter: int = 100,
) -> NumericalResult:
    """Menjalankan iterasi Gradient Descent hingga konvergen, divergen, atau terjebak."""
    if max_iter < 1:
        reason = f"Jumlah iterasi maksimum tidak valid: max_iter={max_iter}."
        return NumericalResult(
            next_x=x0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name="Gradient Descent",
            guard_triggered=True,
            guard_reason=reason,
        )

    curr_x = x0
    all_logs: list[str] = []
    path_points: list[tuple[float, float]] = []
    last_res: NumericalResult | None = None
    iterations = 0

    for i in range(1, max_iter + 1):
        res = gradient_descent_step(
            func=func,
            x_n=curr_x,
            alpha=alpha,
            df=df,
            global_min_x=global_min_x,
            global_min_val=global_min_val,
            epsilon=epsilon,
        )
        last_res = res
        iterations = i
        all_logs.append(f"--- Iterasi {i} ---")
        all_logs.extend(res.steps_log)

        if res.visual_points:
            if not path_points:
                path_points.extend(res.visual_points)
            else:
                path_points.append(res.visual_points[-1])

        if (
            res.is_divergent
            or res.guard_triggered
            or res.is_converged
            or res.metadata.get("trapped_in_local_minimum", False)
        ):
            break
        curr_x = res.next_x

    assert last_res is not None
    last_res.steps_log = all_logs
    last_res.visual_points = path_points
    last_res.metadata["iterations"] = iterations
    return last_res


def simulated_annealing_step(
    func: Callable[[float], float],
    x_n: float,
    temperature: float = DEFAULT_SA_TEMPERATURE,
    step_size: float = 1.5,
    cooling_rate: float = DEFAULT_SA_COOLING_RATE,
    candidate_x: float | None = None,
    global_min_val: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
    rng: random.Random | None = None,
    x_bounds: tuple[float, float] | None = None,
) -> NumericalResult:
    """Melakukan 1 langkah Simulated Annealing dengan probabilitas P = exp(-dE / T)."""
    method_name = f"Simulated Annealing (T={temperature:.2f})"
    formula_display = "P(terima) = 1 jika dE <= 0, else exp(-dE / T)"

    if (
        not (
            math.isfinite(x_n)
            and math.isfinite(temperature)
            and math.isfinite(step_size)
            and math.isfinite(cooling_rate)
            and math.isfinite(epsilon)
        )
        or temperature <= 0.0
        or step_size <= 0.0
        or not (0.0 < cooling_rate <= 1.0)
    ):
        reason = (
            f"Parameter Simulated Annealing tidak valid: T={temperature}, "
            f"step_size={step_size}, cooling_rate={cooling_rate}."
        )
        return NumericalResult(
            next_x=x_n if math.isfinite(x_n) else 0.0,
            current_error=float("inf"),
            is_divergent=False,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            guard_triggered=True,
            guard_reason=reason,
        )

    generator = rng if rng is not None else random.Random()

    try:
        fx_n = _safe_eval(func, x_n)
        x_cand = (
            float(candidate_x)
            if candidate_x is not None
            else (x_n + generator.uniform(-step_size, step_size))
        )
        if x_bounds is not None:
            low, high = x_bounds
            x_cand = max(low, min(high, x_cand))
        fx_cand = _safe_eval(func, x_cand)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat evaluasi Simulated Annealing: {exc}"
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
        reason = f"Evaluasi fungsi Simulated Annealing gagal: {exc}"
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

    delta_e = fx_cand - fx_n
    acceptance_prob = sa_acceptance_probability(delta_e, temperature)

    if delta_e <= 0.0:
        accepted = True
        is_uphill_jump = False
        stability_penalty = 0
    else:
        accepted = generator.random() < acceptance_prob
        is_uphill_jump = accepted
        stability_penalty = SA_ACCEPT_MINOR_DAMAGE if is_uphill_jump else 0

    chosen_x = x_cand if accepted else x_n
    chosen_fx = fx_cand if accepted else fx_n
    next_temperature = max(1e-6, temperature * cooling_rate)

    current_error = (
        abs(chosen_fx - global_min_val) if global_min_val is not None else abs(chosen_fx)
    )
    is_converged = math.isfinite(current_error) and current_error < epsilon

    steps_log = [
        f"Posisi x_n = {x_n:.4f} (f={fx_n:.4f}), kandidat x' = {x_cand:.4f} (f={fx_cand:.4f}).",
        f"Delta E = {delta_e:.4f}, Temperatur T = {temperature:.4f}, P(terima) = {acceptance_prob:.4f}.",
    ]
    if is_uphill_jump:
        steps_log.append(
            f"[LOMPATAN UPHILL] Kandidat lebih buruk diterima untuk keluar dari Local Minimum! "
            f"Penalti Stability: -{stability_penalty}."
        )
    elif accepted:
        steps_log.append("[DITERIMA] Kandidat menurunkan energi menuju minimum.")
    else:
        steps_log.append("[DITOLAK] Tetap di posisi x_n saat ini.")
    steps_log.append(
        f"Pendinginan temperatur: {temperature:.4f} -> {next_temperature:.4f}, galat = {current_error:.6f}."
    )

    return NumericalResult(
        next_x=chosen_x,
        current_error=current_error,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=[(x_n, fx_n), (x_cand, fx_cand), (chosen_x, chosen_fx)],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=chosen_fx,
        is_converged=is_converged,
        stability_penalty=stability_penalty,
        visual_geometry={
            "type": "simulated_annealing",
            "x_n": x_n,
            "f_x": fx_n,
            "candidate_x": x_cand,
            "candidate_fx": fx_cand,
            "chosen_x": chosen_x,
            "chosen_fx": chosen_fx,
            "accepted": accepted,
            "is_uphill_jump": is_uphill_jump,
            "temperature": temperature,
        },
        metadata={
            "delta_e": delta_e,
            "acceptance_prob": acceptance_prob,
            "accepted": accepted,
            "is_uphill_jump": is_uphill_jump,
            "temperature": temperature,
            "next_temperature": next_temperature,
            "candidate_x": x_cand,
            "candidate_fx": fx_cand,
        },
    )


def simulated_annealing_solve(
    func: Callable[[float], float],
    x0: float,
    temperature: float = DEFAULT_SA_TEMPERATURE,
    step_size: float = 1.5,
    cooling_rate: float = DEFAULT_SA_COOLING_RATE,
    steps: int = 50,
    global_min_val: float | None = None,
    epsilon: float = DEFAULT_EPSILON,
    rng: random.Random | None = None,
    x_bounds: tuple[float, float] | None = None,
) -> NumericalResult:
    """Menjalankan simulasi multi-langkah Simulated Annealing dengan pelacakan titik terbaik."""
    if steps < 1:
        reason = f"Jumlah langkah Simulated Annealing harus >= 1 (diterima steps={steps})."
        return NumericalResult(
            next_x=x0,
            current_error=float("inf"),
            is_divergent=False,
            steps_log=[f"[GUARD] {reason}"],
            method_name="Simulated Annealing",
            guard_triggered=True,
            guard_reason=reason,
        )

    generator = rng if rng is not None else random.Random()
    curr_x = x0
    curr_temp = temperature
    all_logs: list[str] = []
    path_points: list[tuple[float, float]] = []

    try:
        best_x = x0
        best_fx = _safe_eval(func, x0)
        path_points.append((x0, best_fx))
    except (ZeroDivisionError, OverflowError, ValueError, TypeError) as exc:
        reason = f"Evaluasi titik awal x0={x0} gagal: {exc}"
        return NumericalResult(
            next_x=x0,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name="Simulated Annealing",
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    total_penalty = 0
    uphill_jumps = 0
    executed = 0
    last_res: NumericalResult | None = None

    for i in range(1, steps + 1):
        res = simulated_annealing_step(
            func=func,
            x_n=curr_x,
            temperature=curr_temp,
            step_size=step_size,
            cooling_rate=cooling_rate,
            global_min_val=global_min_val,
            epsilon=epsilon,
            rng=generator,
            x_bounds=x_bounds,
        )
        last_res = res
        executed = i
        all_logs.append(f"--- Langkah {i} ---")
        all_logs.extend(res.steps_log)

        if res.guard_triggered or res.is_divergent:
            break

        curr_x = res.next_x
        curr_fx = res.computed_value
        curr_temp = float(res.metadata["next_temperature"])
        total_penalty += res.stability_penalty
        if res.metadata.get("is_uphill_jump", False):
            uphill_jumps += 1
        path_points.append((curr_x, curr_fx))

        if curr_fx < best_fx:
            best_x = curr_x
            best_fx = curr_fx

    assert last_res is not None
    if last_res.guard_triggered or last_res.is_divergent:
        last_res.steps_log = all_logs
        return last_res

    best_error = (
        abs(best_fx - global_min_val) if global_min_val is not None else abs(best_fx)
    )
    is_converged = math.isfinite(best_error) and best_error < epsilon

    return NumericalResult(
        next_x=best_x,
        current_error=best_error,
        is_divergent=False,
        steps_log=all_logs
        + [
            f"Solusi terbaik ditemukan di x* = {best_x:.6f}, f(x*) = {best_fx:.6f}, "
            f"galat terbaik = {best_error:.6f}."
        ],
        visual_points=path_points,
        method_name=f"Simulated Annealing ({executed} Langkah)",
        formula_display=last_res.formula_display,
        computed_value=best_fx,
        is_converged=is_converged,
        stability_penalty=total_penalty,
        visual_geometry={
            "type": "simulated_annealing",
            "path": path_points,
            "best_x": best_x,
            "best_fx": best_fx,
        },
        metadata={
            "steps_executed": executed,
            "best_x": best_x,
            "best_fx": best_fx,
            "final_x": curr_x,
            "final_temperature": curr_temp,
            "total_stability_penalty": total_penalty,
            "uphill_jumps": uphill_jumps,
        },
    )
