"""Pengujian unit untuk Modul 5: Integrasi Numerik (Rectangle, Trapezoid, Simpson 1/3)."""

from __future__ import annotations

import math

import pytest

from engine.numerical.integration import (
    rectangle_rule,
    simpson_one_third,
    trapezoid_rule,
)


def test_rectangle_rule_formula_and_mandatory_status_penalty() -> None:
    """Aturan Persegi Panjang harus selalu menambahkan kartu Truncation Error."""
    func = lambda x: x * x
    # Integral eksak x^2 pada [0, 2] adalah 8/3
    exact = 8.0 / 3.0

    res_left = rectangle_rule(func, 0.0, 2.0, n=4, mode="left", exact_integral=exact)
    # h = 0.5 -> 0.5 * (0^2 + 0.5^2 + 1^2 + 1.5^2) = 0.5 * 3.5 = 1.75
    assert res_left.is_divergent is False
    assert res_left.computed_value == pytest.approx(1.75)
    assert res_left.block_area == pytest.approx(1.75)
    assert res_left.current_error == pytest.approx(abs(exact - 1.75))
    assert res_left.status_cards_to_add == ["truncation_error"]

    res_mid = rectangle_rule(func, 0.0, 2.0, n=4, mode="midpoint", exact_integral=exact)
    assert res_mid.status_cards_to_add == ["truncation_error"]
    assert res_mid.current_error < res_left.current_error


def test_trapezoid_rule_accuracy_and_no_status_penalty() -> None:
    """Aturan Trapesium harus menghitung rumus komposit tanpa menyisipkan kartu Status."""
    func = lambda x: x * x
    exact = 8.0 / 3.0

    res = trapezoid_rule(func, 0.0, 2.0, n=4, exact_integral=exact)
    # h = 0.5 -> (0.5/2) * (0 + 2*(0.25 + 1 + 2.25) + 4) = 0.25 * 11 = 2.75
    assert res.is_divergent is False
    assert res.computed_value == pytest.approx(2.75)
    assert res.block_area == pytest.approx(2.75)
    assert res.current_error == pytest.approx(abs(exact - 2.75))
    assert res.status_cards_to_add == []
    assert len(res.visual_geometry["trapezoids"]) == 4


def test_simpson_one_third_exact_on_cubic_and_accurate_on_sin() -> None:
    """Simpson 1/3 harus eksak untuk polinomial berderajat <= 3 tanpa penalti Status."""
    cubic = lambda x: x**3 + 2.0 * x**2 - x + 1.0
    # Antiturunan: x^4/4 + 2x^3/3 - x^2/2 + x pada [0, 3] = 81/4 + 18 - 9/2 + 3 = 36.75
    exact_cubic = 36.75

    res_cubic = simpson_one_third(cubic, 0.0, 3.0, n=4, exact_integral=exact_cubic)
    assert res_cubic.guard_triggered is False
    assert res_cubic.is_divergent is False
    assert res_cubic.computed_value == pytest.approx(exact_cubic, abs=1e-10)
    assert res_cubic.current_error < 1e-9
    assert res_cubic.is_converged is True
    assert res_cubic.status_cards_to_add == []
    assert len(res_cubic.visual_geometry["parabolas"]) == 2

    res_sin = simpson_one_third(math.sin, 0.0, math.pi, n=6, exact_integral=2.0, epsilon=0.01)
    assert res_sin.is_converged is True
    assert res_sin.current_error < 0.01


def test_simpson_even_partition_guard_and_domain_guards() -> None:
    """Guard Simpson 1/3 wajib menolak jumlah partisi ganjil."""
    for odd_n in (1, 3, 5):
        res = simpson_one_third(math.sin, 0.0, math.pi, n=odd_n)
        assert res.guard_triggered is True
        assert res.is_divergent is False
        assert res.is_converged is False
        assert res.block_area == 0.0
        assert "genap" in res.guard_reason.lower()

    res_bad_n = rectangle_rule(math.sin, 0.0, 1.0, n=0)
    assert res_bad_n.guard_triggered is True
    assert res_bad_n.is_divergent is True

    res_singular = trapezoid_rule(lambda x: 1.0 / x, -1.0, 1.0, n=2)
    assert res_singular.guard_triggered is True
    assert res_singular.is_divergent is True
