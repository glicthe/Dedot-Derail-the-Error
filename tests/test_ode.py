"""Pengujian unit untuk Modul 7: Persamaan Diferensial Biasa (Euler & RK4)."""

from __future__ import annotations

import math

import pytest

from engine.numerical.ode import euler_solve, euler_step, rk4_solve, rk4_step


def test_euler_and_rk4_single_step_formulas() -> None:
    """Memvalidasi perhitungan 1 langkah Euler dan koefisien k1..k4 pada RK4."""
    g_func = lambda t, y: -2.0 * y
    exact = lambda t: 4.0 * math.exp(-2.0 * t)

    res_euler = euler_step(g_func, t_n=0.0, y_n=4.0, h=0.2, exact_y_func=exact)
    # y_1 = 4 + 0.2 * (-8) = 2.4
    assert res_euler.is_divergent is False
    assert res_euler.next_x == pytest.approx(0.2)
    assert res_euler.computed_value == pytest.approx(2.4)
    assert res_euler.metadata["local_truncation_error"] > 0.0

    res_rk4 = rk4_step(g_func, t_n=0.0, y_n=4.0, h=0.2, exact_y_func=exact)
    assert res_rk4.is_divergent is False
    assert res_rk4.metadata["k1"] == pytest.approx(-8.0)
    assert res_rk4.metadata["k2"] == pytest.approx(-6.4)
    assert res_rk4.metadata["k3"] == pytest.approx(-6.72)
    assert res_rk4.metadata["k4"] == pytest.approx(-5.312)
    assert res_rk4.current_error < res_euler.current_error


def test_rk4_far_more_accurate_than_euler_multistep() -> None:
    """RK4 harus jauh lebih presisi dibanding Euler pada simulasi multi-langkah."""
    # Uji 1: Peluruhan eksponensial dy/dt = -2y, y(0) = 1
    g_decay = lambda t, y: -2.0 * y
    exact_decay = lambda t: math.exp(-2.0 * t)

    euler_res = euler_solve(g_decay, t0=0.0, y0=1.0, h=0.2, steps=5, exact_y_func=exact_decay)
    rk4_res = rk4_solve(g_decay, t0=0.0, y0=1.0, h=0.2, steps=5, exact_y_func=exact_decay)

    assert len(euler_res.visual_points) == 6
    assert len(rk4_res.visual_points) == 6
    assert rk4_res.current_error < 1e-4
    assert euler_res.current_error > 0.05
    assert rk4_res.current_error < euler_res.current_error * 0.01

    # Uji 2: Pertumbuhan dy/dt = y, y(0) = 1 -> y(1) = e
    g_growth = lambda t, y: y
    exact_growth = math.exp
    euler_g = euler_solve(g_growth, t0=0.0, y0=1.0, h=0.2, steps=5, exact_y_func=exact_growth)
    rk4_g = rk4_solve(g_growth, t0=0.0, y0=1.0, h=0.2, steps=5, exact_y_func=exact_growth)
    assert rk4_g.current_error < 1e-4
    assert rk4_g.current_error < euler_g.current_error * 0.01


def test_ode_combat_suppression_convergence_and_guards() -> None:
    """Simulasi PDB dapat menundukkan ancaman menuju target_y=0 dan menjaga batas divergensi."""
    g_suppress = lambda t, y: -3.0 * y
    res = rk4_solve(
        g_suppress,
        t0=0.0,
        y0=5.0,
        h=0.25,
        steps=9,
        target_y=0.0,
        epsilon=0.01,
    )
    assert res.is_converged is True
    assert res.current_error < 0.01

    # Guard langkah h <= 0 dan steps < 1
    res_bad_h = euler_step(g_suppress, 0.0, 1.0, h=-0.1)
    assert res_bad_h.guard_triggered is True
    assert res_bad_h.is_divergent is True

    res_bad_steps = rk4_solve(g_suppress, 0.0, 1.0, h=0.1, steps=0)
    assert res_bad_steps.guard_triggered is True
    assert res_bad_steps.is_divergent is True

    # Guard sistem eksplosif / overflow
    explosive = lambda t, y: y**3
    res_blowup = euler_solve(explosive, t0=0.0, y0=100.0, h=1.0, steps=4)
    assert res_blowup.is_divergent is True
    assert res_blowup.guard_triggered is True
    assert res_blowup.stability_penalty > 0
