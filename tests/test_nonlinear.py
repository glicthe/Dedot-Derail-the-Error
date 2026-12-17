"""Pengujian unit untuk Modul 3: Persamaan Non-Linier (Bisection & Newton-Raphson)."""

from __future__ import annotations

import math

import pytest

from config import DIVERGENCE_STABILITY_DAMAGE, DIVISION_BY_ZERO_DAMAGE
from engine.numerical.nonlinear import (
    bisection_solve,
    bisection_step,
    newton_raphson_solve,
    newton_raphson_step,
)


def test_bisection_step_halves_bracket_and_converges() -> None:
    """Setiap langkah Bisection harus memangkas lebar interval tepat 50%."""
    func = lambda x: x * x - 2.0
    step1 = bisection_step(func, 1.0, 2.0, epsilon=0.01)

    assert step1.is_divergent is False
    assert step1.guard_triggered is False
    assert step1.next_x == pytest.approx(1.5)
    assert step1.metadata["prev_bracket_width"] == pytest.approx(1.0)
    assert step1.metadata["bracket_width"] == pytest.approx(0.5)
    assert step1.current_error == pytest.approx(0.25)

    solved = bisection_solve(func, 1.0, 2.0, epsilon=0.01)
    assert solved.is_converged is True
    assert solved.current_error < 0.01
    assert solved.next_x == pytest.approx(math.sqrt(2.0), abs=0.02)
    assert solved.metadata["iterations"] <= 10


def test_bisection_exact_roots_and_bracket_guard() -> None:
    """Guard Bisection wajib menolak [a, b] bila f(a) * f(b) > 0."""
    func = lambda x: x * x + 1.0  # Tidak memiliki akar real
    res_guard = bisection_step(func, -2.0, 2.0)
    assert res_guard.guard_triggered is True
    assert res_guard.is_divergent is False
    assert res_guard.is_converged is False
    assert "f(a)*f(b)" in res_guard.guard_reason

    # Akar tepat di ujung dan titik tengah
    linear = lambda x: x - 2.0
    res_endpoint = bisection_step(linear, 2.0, 5.0)
    assert res_endpoint.is_converged is True
    assert res_endpoint.current_error == 0.0
    assert res_endpoint.next_x == 2.0

    res_midpoint = bisection_step(linear, 0.0, 4.0)
    assert res_midpoint.is_converged is True
    assert res_midpoint.current_error == 0.0
    assert res_midpoint.next_x == 2.0

    # Guard interval a == b
    res_zero_width = bisection_step(linear, 1.0, 1.0)
    assert res_zero_width.guard_triggered is True
    assert res_zero_width.is_divergent is True


def test_newton_raphson_quadratic_convergence() -> None:
    """Newton-Raphson harus berkonvergensi cepat baik dengan turunan analitik maupun numerik."""
    func = lambda x: x * x - 2.0
    df = lambda x: 2.0 * x

    step1 = newton_raphson_step(func, 2.0, df=df, epsilon=0.01)
    assert step1.is_divergent is False
    assert step1.next_x == pytest.approx(1.5)
    assert step1.gradient == pytest.approx(4.0)

    solved_analytical = newton_raphson_solve(func, 2.0, df=df, epsilon=1e-6)
    assert solved_analytical.is_converged is True
    assert solved_analytical.next_x == pytest.approx(math.sqrt(2.0), abs=1e-6)
    assert solved_analytical.metadata["iterations"] <= 5

    solved_numerical = newton_raphson_solve(func, 2.0, df=None, epsilon=1e-6)
    assert solved_numerical.is_converged is True
    assert solved_numerical.next_x == pytest.approx(math.sqrt(2.0), abs=1e-6)


def test_newton_raphson_divergence_guard_near_flat_derivative_and_zero() -> None:
    """Guard Newton-Raphson wajib memicu divergensi saat |f'(x_n)| < 0.05 atau 0."""
    func = lambda x: x * x - 4.0
    df = lambda x: 2.0 * x

    # Tepat di x=0 -> f'(0) = 0 (pembagian dengan nol)
    res_zero = newton_raphson_step(func, 0.0, df=df)
    assert res_zero.is_divergent is True
    assert res_zero.guard_triggered is True
    assert res_zero.stability_penalty == DIVISION_BY_ZERO_DAMAGE

    # Di x=0.02 -> |f'(0.02)| = 0.04 < 0.05
    res_flat = newton_raphson_step(func, 0.02, df=df)
    assert res_flat.is_divergent is True
    assert res_flat.guard_triggered is True
    assert res_flat.stability_penalty == DIVERGENCE_STABILITY_DAMAGE

    # Domain error saat evaluasi fungsi (log dari bilangan negatif)
    res_domain = newton_raphson_step(math.log, -1.0)
    assert res_domain.is_divergent is True
    assert res_domain.guard_triggered is True
    assert res_domain.stability_penalty > 0
