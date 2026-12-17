"""Pengujian unit untuk Modul 2: Deret Taylor & Dekomposisi Fourier."""

from __future__ import annotations

import math

import pytest

from engine.numerical.taylor_fourier import (
    fourier_decompose,
    numerical_nth_derivative,
    taylor_approximation,
)


def test_taylor_exp_analytical_and_numerical_convergence() -> None:
    """Deret Taylor untuk e^x harus akurat dan error menyusut seiring naiknya orde n."""
    x_eval = 1.0
    exact_e = math.e
    exp_derivs = [math.exp for _ in range(8)]

    remainders: list[float] = []
    for n in range(1, 7):
        res = taylor_approximation(
            math.exp, x=x_eval, a=0.0, order=n, derivatives=exp_derivs, epsilon=0.01
        )
        assert res.is_divergent is False
        assert res.guard_triggered is False
        remainders.append(res.current_error)

    # Sisa R_n(x) harus menurun secara monoton
    for i in range(1, len(remainders)):
        assert remainders[i] < remainders[i - 1]

    # Pada orde n=5 untuk e^1, P_5(1) = 1 + 1 + 1/2 + 1/6 + 1/24 + 1/120 = 2.71666... -> R_5 ~ 0.00161 < 0.01
    res_n5 = taylor_approximation(math.exp, x=x_eval, a=0.0, order=5, epsilon=0.01)
    assert res_n5.is_converged is True
    assert res_n5.current_error < 0.01
    assert res_n5.computed_value == pytest.approx(exact_e, abs=0.01)
    assert res_n5.metadata["next_order"] == 6
    assert res_n5.metadata["error_reduction"] > 0.0
    assert len(res_n5.visual_geometry["taylor_curve"]) >= 10


def test_taylor_sin_numerical_nth_derivative() -> None:
    """Turunan numerik ke-k dan aproksimasi Taylor untuk sin(x) di sekitar a=0."""
    assert numerical_nth_derivative(math.sin, 0.0, 1) == pytest.approx(1.0, abs=1e-6)
    assert numerical_nth_derivative(math.sin, 0.0, 2) == pytest.approx(0.0, abs=1e-5)
    assert numerical_nth_derivative(math.sin, 0.0, 3) == pytest.approx(-1.0, abs=1e-4)

    res = taylor_approximation(math.sin, x=0.5, a=0.0, order=3, epsilon=0.001)
    assert res.is_divergent is False
    assert res.current_error < 0.001
    assert res.is_converged is True


def test_taylor_guards_invalid_order_and_singularity() -> None:
    """Memastikan guard Taylor menangkap orde ilegal dan singularitas pembagian nol."""
    res_bad_order = taylor_approximation(math.sin, x=0.5, a=0.0, order=-1)
    assert res_bad_order.guard_triggered is True
    assert res_bad_order.is_divergent is True
    assert res_bad_order.stability_penalty > 0

    res_singular = taylor_approximation(lambda x: 1.0 / x, x=1.0, a=0.0, order=2)
    assert res_singular.guard_triggered is True
    assert res_singular.is_divergent is True
    assert res_singular.stability_penalty > 0


def test_fourier_decompose_exact_harmonics_and_shield_break() -> None:
    """Dekomposisi Fourier harus merekonstruksi gelombang periodik dan menghancurkan perisai."""
    wave = lambda x: 3.0 * math.cos(x) + 2.0 * math.sin(2.0 * x)

    # Dengan >= 2 harmonik, seluruh energi gelombang tertangkap dan perisai hancur total
    res_full = fourier_decompose(
        wave_func=wave,
        num_harmonics=3,
        period=2.0 * math.pi,
        eval_x=0.5,
        shield_strength=60.0,
        epsilon=0.01,
    )
    assert res_full.is_divergent is False
    assert res_full.is_converged is True
    assert res_full.current_error < 1e-4
    assert res_full.metadata["a0"] == pytest.approx(0.0, abs=1e-5)

    harmonics = {int(h["k"]): h for h in res_full.metadata["harmonics"]}
    assert harmonics[1]["a_k"] == pytest.approx(3.0, abs=1e-4)
    assert harmonics[1]["b_k"] == pytest.approx(0.0, abs=1e-4)
    assert harmonics[2]["a_k"] == pytest.approx(0.0, abs=1e-4)
    assert harmonics[2]["b_k"] == pytest.approx(2.0, abs=1e-4)
    assert res_full.metadata["energy_captured_ratio"] == pytest.approx(1.0, abs=1e-4)
    assert res_full.metadata["remaining_shield"] == pytest.approx(0.0, abs=1e-3)

    # Dengan hanya 1 harmonik, energi tersisa dari komponen sin(2x) tidak ikut terpecah
    # Energi total = (3^2)/2 + (2^2)/2 = 4.5 + 2.0 = 6.5; 1 harmonik menangkap 4.5 / 6.5
    res_partial = fourier_decompose(
        wave_func=wave,
        num_harmonics=1,
        period=2.0 * math.pi,
        shield_strength=65.0,
        epsilon=0.01,
    )
    assert res_partial.is_converged is False
    assert res_partial.metadata["energy_captured_ratio"] == pytest.approx(4.5 / 6.5, abs=1e-3)
    assert res_partial.metadata["remaining_shield"] == pytest.approx(20.0, abs=0.2)


def test_fourier_guards_invalid_parameters() -> None:
    """Guard Fourier harus menolak periode <= 0 atau jumlah harmonik < 1."""
    res = fourier_decompose(math.sin, num_harmonics=0, period=-1.0)
    assert res.guard_triggered is True
    assert res.is_divergent is True
