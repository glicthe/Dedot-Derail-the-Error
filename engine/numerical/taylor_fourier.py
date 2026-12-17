"""Modul 2: Deret Taylor & Dekomposisi Fourier (murni Python, tanpa Pygame).

Menyediakan aproksimasi Deret Taylor orde-n untuk kombo penskalaan galat sisa
dan Dekomposisi Fourier untuk memecah perisai gelombang periodik musuh.
"""

from __future__ import annotations

import math
from typing import Callable, Sequence

from config import (
    DEFAULT_EPSILON,
    DIVERGENCE_STABILITY_DAMAGE,
    DIVISION_BY_ZERO_DAMAGE,
    MAX_SAFE_FLOAT,
)
from engine.combat.models import NumericalResult

_MACHINE_EPS: float = 2.220446049250313e-16


def _safe_eval(func: Callable[[float], float], x: float) -> float:
    """Mengevaluasi f(x) dan memvalidasi hasilnya bernilai berhingga."""
    if not math.isfinite(x):
        raise ValueError(f"Nilai input x tidak berhingga: {x}")
    val = float(func(x))
    if not math.isfinite(val):
        raise ValueError(f"Hasil evaluasi f({x}) tidak berhingga: {val}")
    return val


def _simpson_integrate_samples(y_values: list[float], h: float) -> float:
    """Menghitung integral komposit Simpson 1/3 dari sampel berjarak h."""
    n = len(y_values) - 1
    if n < 2 or n % 2 != 0:
        raise ValueError("Jumlah subinterval Simpson harus genap dan >= 2.")
    odd_sum = sum(y_values[i] for i in range(1, n, 2))
    even_sum = sum(y_values[i] for i in range(2, n, 2))
    return (h / 3.0) * (y_values[0] + 4.0 * odd_sum + 2.0 * even_sum + y_values[n])


def numerical_nth_derivative(
    func: Callable[[float], float],
    a: float,
    k: int,
    h: float | None = None,
) -> float:
    """Menghitung turunan numerik ke-k di titik a menggunakan beda hingga terpusat."""
    if k < 0:
        raise ValueError(f"Orde turunan k tidak boleh negatif: {k}")
    if k == 0:
        return _safe_eval(func, a)

    step = (_MACHINE_EPS ** (1.0 / (k + 2))) if h is None else float(h)
    if not math.isfinite(step) or step <= 0.0:
        raise ValueError(f"Ukuran langkah h tidak valid: {step}")

    total = 0.0
    for j in range(k + 1):
        sign = -1.0 if (j % 2 == 1) else 1.0
        coeff = math.comb(k, j)
        point = a + (0.5 * k - j) * step
        total += sign * coeff * _safe_eval(func, point)

    result = total / (step**k)
    if not math.isfinite(result):
        raise OverflowError(f"Turunan ke-{k} menghasilkan nilai tidak berhingga.")
    return result


def taylor_approximation(
    func: Callable[[float], float],
    x: float,
    a: float = 0.0,
    order: int = 1,
    derivatives: Sequence[Callable[[float], float] | None] | None = None,
    epsilon: float = DEFAULT_EPSILON,
    x_domain: tuple[float, float] = (-4.0, 4.0),
    sample_count: int = 80,
) -> NumericalResult:
    """Menghitung aproksimasi Deret Taylor P_n(x) di sekitar titik ekspansi a."""
    method_name = f"Deret Taylor (Orde n={order})"
    formula_display = "P_n(x) = sum_{k=0..n} [f^(k)(a) / k!] * (x - a)^k"

    if not (math.isfinite(x) and math.isfinite(a) and math.isfinite(epsilon)):
        reason = "Input x, titik ekspansi a, atau epsilon harus bernilai berhingga."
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

    if order < 0 or order > 15:
        reason = f"Orde Deret Taylor n={order} berada di luar batas aman [0, 15]."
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

    try:
        exact_fx = _safe_eval(func, x)
        fa = _safe_eval(func, a)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat mengevaluasi fungsi Taylor: {exc}"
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
        reason = f"Evaluasi fungsi Taylor gagal atau divergen: {exc}"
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

    coefficients: list[float] = []
    partial_sums: list[float] = []
    running_sum = 0.0
    dx = x - a

    steps_log: list[str] = [
        f"Ekspansi Deret Taylor di sekitar a = {a:.4f}, target evaluasi x = {x:.4f}, orde n = {order}."
    ]

    for k in range(order + 1):
        try:
            if derivatives is not None and k < len(derivatives) and derivatives[k] is not None:
                deriv_val = _safe_eval(derivatives[k], a)  # type: ignore[arg-type]
            else:
                deriv_val = numerical_nth_derivative(func, a, k)
            coeff = deriv_val / math.factorial(k)
            term = coeff * (dx**k)
            if not (math.isfinite(coeff) and math.isfinite(term)):
                raise OverflowError(f"Suku ke-{k} melampaui batas numerik.")
        except ZeroDivisionError as exc:
            reason = f"Pembagian dengan nol pada turunan ke-{k} di a={a}: {exc}"
            return NumericalResult(
                next_x=x,
                current_error=float("inf"),
                is_divergent=True,
                steps_log=steps_log + [f"[GUARD] {reason}"],
                method_name=method_name,
                formula_display=formula_display,
                stability_penalty=DIVISION_BY_ZERO_DAMAGE,
                guard_triggered=True,
                guard_reason=reason,
            )
        except (OverflowError, ValueError, TypeError) as exc:
            reason = f"Gagal menghitung suku Taylor ke-{k}: {exc}"
            return NumericalResult(
                next_x=x,
                current_error=float("inf"),
                is_divergent=True,
                steps_log=steps_log + [f"[GUARD] {reason}"],
                method_name=method_name,
                formula_display=formula_display,
                stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
                guard_triggered=True,
                guard_reason=reason,
            )

        coefficients.append(coeff)
        running_sum += term
        partial_sums.append(running_sum)
        steps_log.append(
            f"k={k}: f^({k})({a:.2f}) = {deriv_val:.6f}, c_{k} = {coeff:.6f}, P_{k}(x) = {running_sum:.6f}"
        )

    p_n = partial_sums[-1]
    if not math.isfinite(p_n) or abs(p_n) > MAX_SAFE_FLOAT:
        reason = f"Nilai aproksimasi P_{order}({x}) = {p_n} melampaui batas stabilitas."
        return NumericalResult(
            next_x=x,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=steps_log + [f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    remainder = abs(exact_fx - p_n)
    prev_remainder = abs(exact_fx - partial_sums[-2]) if order >= 1 else None
    error_reduction = max(0.0, prev_remainder - remainder) if prev_remainder is not None else 0.0
    is_converged = math.isfinite(remainder) and remainder < epsilon

    # Sampel kurva polinomial Taylor di sepanjang x_domain untuk visualisasi Pygame
    count = max(2, sample_count)
    d_min, d_max = x_domain
    taylor_curve: list[tuple[float, float]] = []
    for i in range(count):
        sx = d_min + (d_max - d_min) * (i / (count - 1))
        sdx = sx - a
        sy = sum(c * (sdx**k) for k, c in enumerate(coefficients))
        if math.isfinite(sy):
            clamped_y = max(-MAX_SAFE_FLOAT, min(MAX_SAFE_FLOAT, sy))
            taylor_curve.append((sx, clamped_y))

    steps_log.append(
        f"Hasil: P_{order}({x:.4f}) = {p_n:.6f}, f({x:.4f}) = {exact_fx:.6f}, "
        f"Sisa R_{order}(x) = {remainder:.6f} (Target < {epsilon})."
    )

    return NumericalResult(
        next_x=x,
        current_error=remainder,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=[(a, fa), (x, p_n), (x, exact_fx)],
        method_name=method_name,
        formula_display=formula_display,
        computed_value=p_n,
        is_converged=is_converged,
        visual_geometry={
            "type": "taylor",
            "anchor": a,
            "eval_x": x,
            "order": order,
            "taylor_curve": taylor_curve,
            "coefficients": coefficients,
        },
        metadata={
            "order": order,
            "next_order": order + 1,
            "anchor": a,
            "approx_value": p_n,
            "exact_value": exact_fx,
            "remainder": remainder,
            "prev_remainder": prev_remainder,
            "error_reduction": error_reduction,
            "coefficients": coefficients,
        },
    )


def fourier_decompose(
    wave_func: Callable[[float], float],
    num_harmonics: int = 5,
    period: float = 2.0 * math.pi,
    x_start: float = 0.0,
    eval_x: float = 0.0,
    shield_strength: float = 100.0,
    epsilon: float = DEFAULT_EPSILON,
    integration_steps: int = 200,
) -> NumericalResult:
    """Menguraikan fungsi perisai periodik menjadi komponen Deret Fourier."""
    method_name = f"Dekomposisi Fourier (N={num_harmonics} Harmonik)"
    formula_display = "S_N(x) = a_0 + sum_{k=1..N} [a_k cos(k*w_0*x) + b_k sin(k*w_0*x)]"

    if (
        not (
            math.isfinite(period)
            and math.isfinite(x_start)
            and math.isfinite(eval_x)
            and math.isfinite(shield_strength)
            and math.isfinite(epsilon)
        )
        or period <= 0.0
        or num_harmonics < 1
    ):
        reason = (
            f"Parameter Fourier tidak valid: period={period}, num_harmonics={num_harmonics}."
        )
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

    steps = max(20, int(integration_steps))
    if steps % 2 != 0:
        steps += 1
    h = period / steps
    omega0 = (2.0 * math.pi) / period

    grid_xs: list[float] = [x_start + i * h for i in range(steps + 1)]
    try:
        wave_samples: list[float] = [_safe_eval(wave_func, xi) for xi in grid_xs]
        _ = _safe_eval(wave_func, eval_x)
    except ZeroDivisionError as exc:
        reason = f"Pembagian dengan nol saat mengevaluasi gelombang perisai: {exc}"
        return NumericalResult(
            next_x=eval_x,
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
        reason = f"Evaluasi gelombang periodik gagal atau tidak berhingga: {exc}"
        return NumericalResult(
            next_x=eval_x,
            current_error=float("inf"),
            is_divergent=True,
            steps_log=[f"[GUARD] {reason}"],
            method_name=method_name,
            formula_display=formula_display,
            stability_penalty=DIVERGENCE_STABILITY_DAMAGE,
            guard_triggered=True,
            guard_reason=reason,
        )

    a0 = _simpson_integrate_samples(wave_samples, h) / period
    harmonics: list[dict[str, float]] = []

    steps_log: list[str] = [
        f"Dekomposisi Fourier pada periode T = {period:.4f} (w_0 = {omega0:.4f}) dengan {num_harmonics} harmonik.",
        f"Komponen DC a_0 = {a0:.6f}",
    ]

    for k in range(1, num_harmonics + 1):
        cos_samples = [y * math.cos(k * omega0 * xi) for xi, y in zip(grid_xs, wave_samples)]
        sin_samples = [y * math.sin(k * omega0 * xi) for xi, y in zip(grid_xs, wave_samples)]
        a_k = (2.0 / period) * _simpson_integrate_samples(cos_samples, h)
        b_k = (2.0 / period) * _simpson_integrate_samples(sin_samples, h)
        amp = math.hypot(a_k, b_k)
        harmonics.append({"k": float(k), "a_k": a_k, "b_k": b_k, "amplitude": amp})
        steps_log.append(f"Harmonik k={k}: a_{k} = {a_k:.6f}, b_{k} = {b_k:.6f}, |c_{k}| = {amp:.6f}")

    def _reconstruct(xv: float) -> float:
        val = a0
        for item in harmonics:
            k_int = int(item["k"])
            val += item["a_k"] * math.cos(k_int * omega0 * xv)
            val += item["b_k"] * math.sin(k_int * omega0 * xv)
        return val

    reconstructed_samples = [_reconstruct(xi) for xi in grid_xs]
    sq_errors = [(orig - rec) ** 2 for orig, rec in zip(wave_samples, reconstructed_samples)]
    rmse = math.sqrt(sum(sq_errors) / len(sq_errors))

    total_energy = _simpson_integrate_samples([y * y for y in wave_samples], h) / period
    captured_energy = (a0**2) + 0.5 * sum(
        (item["a_k"] ** 2) + (item["b_k"] ** 2) for item in harmonics
    )

    if total_energy <= 1e-12:
        energy_ratio = 1.0
    else:
        energy_ratio = min(1.0, max(0.0, captured_energy / total_energy))

    shield_broken = max(0.0, shield_strength) * energy_ratio
    remaining_shield = max(0.0, max(0.0, shield_strength) * (1.0 - energy_ratio))
    eval_val = _reconstruct(eval_x)

    # Pilih sampel kurva agar rapi untuk visualisasi Pygame
    stride = max(1, len(grid_xs) // 80)
    reconstructed_curve = list(zip(grid_xs[::stride], reconstructed_samples[::stride]))
    if reconstructed_curve[-1][0] != grid_xs[-1]:
        reconstructed_curve.append((grid_xs[-1], reconstructed_samples[-1]))

    is_converged = math.isfinite(rmse) and rmse < epsilon
    steps_log.append(
        f"RMSE rekonstruksi = {rmse:.6f}, Energi gelombang tertangkap = {energy_ratio * 100:.2f}%, "
        f"Perisai hancur = {shield_broken:.2f}, Sisa perisai = {remaining_shield:.2f}."
    )

    return NumericalResult(
        next_x=eval_x,
        current_error=rmse,
        is_divergent=False,
        steps_log=steps_log,
        visual_points=reconstructed_curve,
        method_name=method_name,
        formula_display=formula_display,
        computed_value=eval_val,
        is_converged=is_converged,
        visual_geometry={
            "type": "fourier",
            "period": period,
            "omega0": omega0,
            "reconstructed_curve": reconstructed_curve,
            "components": harmonics,
        },
        metadata={
            "a0": a0,
            "harmonics": harmonics,
            "num_harmonics": num_harmonics,
            "rmse": rmse,
            "total_energy": total_energy,
            "captured_energy": captured_energy,
            "energy_captured_ratio": energy_ratio,
            "shield_broken_amount": shield_broken,
            "remaining_shield": remaining_shield,
        },
    )
