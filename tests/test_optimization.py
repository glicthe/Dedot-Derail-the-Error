"""Pengujian unit untuk Modul 10: Optimasi (Gradient Descent & Simulated Annealing)."""

from __future__ import annotations

import math
import random

import pytest

from config import DIVERGENCE_STABILITY_DAMAGE, SA_ACCEPT_MINOR_DAMAGE
from engine.numerical.optimization import (
    gradient_descent_solve,
    gradient_descent_step,
    sa_acceptance_probability,
    simulated_annealing_solve,
    simulated_annealing_step,
)


def _double_well(x: float) -> float:
    """Lanskap multi-lembah untuk Boss Optimasi: f(x) = (x^2 - 4)^2 + 0.5x."""
    return (x * x - 4.0) ** 2 + 0.5 * x


def _double_well_grad(x: float) -> float:
    """Gradien eksak f'(x) = 4x(x^2 - 4) + 0.5."""
    return 4.0 * x * (x * x - 4.0) + 0.5


def _find_global_min_double_well() -> tuple[float, float]:
    """Menghitung posisi dan nilai Global Minimum di lembah kiri secara eksak."""
    res = gradient_descent_solve(_double_well, x0=-2.2, alpha=0.02, df=_double_well_grad, epsilon=1e-9, max_iter=200)
    return res.next_x, res.computed_value


def test_gradient_descent_step_trapped_in_local_minimum_and_overshoot() -> None:
    """Gradient Descent cepat menemukan minimum, tetapi terjebak di Local Minimum atau overshoot."""
    global_x, global_val = _find_global_min_double_well()
    assert global_x < -2.0
    assert global_val < -0.9

    # Langkah tunggal Gradient Descent pada kurva kuadratik sederhana
    quad = lambda x: (x - 3.0) ** 2
    step1 = gradient_descent_step(quad, x_n=5.0, alpha=0.25, df=lambda x: 2.0 * (x - 3.0), global_min_val=0.0)
    # x_1 = 5 - 0.25 * 4 = 4.0 -> f(4.0) = 1.0
    assert step1.is_divergent is False
    assert step1.next_x == pytest.approx(4.0)
    assert step1.computed_value == pytest.approx(1.0)

    # Memulai dari lembah kanan (x0=2.3) -> terjebak di Local Minimum (~1.984, f ~ 0.996)
    trapped = gradient_descent_solve(
        _double_well,
        x0=2.3,
        alpha=0.02,
        df=_double_well_grad,
        global_min_x=global_x,
        global_min_val=global_val,
        epsilon=0.01,
        max_iter=100,
    )
    assert trapped.is_converged is False
    assert trapped.metadata["trapped_in_local_minimum"] is True
    assert trapped.next_x > 1.5

    # Learning rate alpha terlalu besar memicu overshoot & divergensi
    overshoot_res = gradient_descent_step(
        _double_well, x_n=3.0, alpha=2.5, df=_double_well_grad, global_min_val=global_val
    )
    assert overshoot_res.is_divergent is True
    assert overshoot_res.guard_triggered is True
    assert overshoot_res.stability_penalty == DIVERGENCE_STABILITY_DAMAGE

    # Guard alpha <= 0
    invalid_alpha = gradient_descent_step(_double_well, x_n=1.0, alpha=0.0)
    assert invalid_alpha.guard_triggered is True
    assert invalid_alpha.is_divergent is False


def test_simulated_annealing_acceptance_probability_and_cooling() -> None:
    """Memvalidasi rumus Boltzmann P = exp(-dE / T), penalti lompatan naik, dan guard T."""
    assert sa_acceptance_probability(-2.5, 10.0) == 1.0
    assert sa_acceptance_probability(0.0, 5.0) == 1.0

    p_high_t = sa_acceptance_probability(4.0, 10.0)
    p_low_t = sa_acceptance_probability(4.0, 2.0)
    assert p_high_t == pytest.approx(math.exp(-0.4))
    assert p_low_t == pytest.approx(math.exp(-2.0))
    assert p_high_t > p_low_t

    with pytest.raises(ValueError):
        sa_acceptance_probability(1.0, 0.0)

    # Uji lompatan uphill yang diterima: kandidat lebih buruk dari x_n, T sangat tinggi -> diterima + penalti minor
    res_uphill = simulated_annealing_step(
        _double_well,
        x_n=1.984,
        temperature=1000.0,
        cooling_rate=0.85,
        candidate_x=0.0,  # f(0) = 16 >> f(1.984) ~ 1.0
        global_min_val=_find_global_min_double_well()[1],
        rng=random.Random(42),
    )
    assert res_uphill.guard_triggered is False
    assert res_uphill.metadata["accepted"] is True
    assert res_uphill.metadata["is_uphill_jump"] is True
    assert res_uphill.stability_penalty == SA_ACCEPT_MINOR_DAMAGE
    assert res_uphill.metadata["next_temperature"] == pytest.approx(850.0)

    # Guard T <= 0
    res_bad_temp = simulated_annealing_step(_double_well, x_n=1.5, temperature=-1.0)
    assert res_bad_temp.guard_triggered is True


def test_simulated_annealing_escapes_local_minimum_to_global_minimum() -> None:
    """Simulated Annealing dengan seed deterministik dapat kabur dari Local Minimum menuju Global Minimum."""
    global_x, global_val = _find_global_min_double_well()

    # Mulai tepat di dekat Local Minimum (x0 = 1.98) dengan temperatur awal tinggi
    res = simulated_annealing_solve(
        _double_well,
        x0=1.98,
        temperature=25.0,
        step_size=2.5,
        cooling_rate=0.92,
        steps=120,
        global_min_val=global_val,
        epsilon=0.05,
        rng=random.Random(7),
        x_bounds=(-3.0, 3.0),
    )
    assert res.guard_triggered is False
    assert res.is_converged is True
    assert res.current_error < 0.05
    assert res.metadata["best_x"] == pytest.approx(global_x, abs=0.1)
    assert res.metadata["uphill_jumps"] >= 1
