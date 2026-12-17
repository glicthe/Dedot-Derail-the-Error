"""Pengujian unit untuk Modul 6: Turunan Numerik (Forward, Backward, Central)."""

from __future__ import annotations

import math

import pytest

from config import DIVISION_BY_ZERO_DAMAGE
from engine.numerical.derivative import (
    backward_difference,
    central_difference,
    forward_difference,
)


def test_finite_difference_formulas_and_accuracy_hierarchy() -> None:
    """Central Difference O(h^2) harus jauh lebih akurat daripada Forward/Backward O(h)."""
    func = math.sin
    exact_df = math.cos
    x = 1.0
    h = 0.1

    res_fwd = forward_difference(func, x, h=h, exact_derivative=exact_df)
    res_bwd = backward_difference(func, x, h=h, exact_derivative=exact_df)
    res_ctr = central_difference(func, x, h=h, exact_derivative=exact_df)

    expected_fwd = (math.sin(1.1) - math.sin(1.0)) / 0.1
    expected_bwd = (math.sin(1.0) - math.sin(0.9)) / 0.1
    expected_ctr = (math.sin(1.1) - math.sin(0.9)) / 0.2

    assert res_fwd.computed_value == pytest.approx(expected_fwd)
    assert res_bwd.computed_value == pytest.approx(expected_bwd)
    assert res_ctr.computed_value == pytest.approx(expected_ctr)
    assert res_ctr.gradient == pytest.approx(expected_ctr)

    # Akurasi Central O(h^2) harus mengalahkan Forward dan Backward O(h)
    assert res_ctr.current_error < res_fwd.current_error
    assert res_ctr.current_error < res_bwd.current_error
    assert res_ctr.current_error < 0.002


def test_finite_difference_utility_metadata_and_numerical_reference() -> None:
    """Memastikan metadata utilitas dek dan referensi internal (tanpa exact_derivative) akurat."""
    cubic = lambda x: x**3
    x = 2.0
    h = 0.05

    res_fwd = forward_difference(cubic, x, h=h)
    res_bwd = backward_difference(cubic, x, h=h)
    res_ctr = central_difference(cubic, x, h=h)

    assert res_fwd.metadata["utility_action"] == "peek_draw_and_intent"
    assert res_fwd.metadata["order_of_accuracy"] == "O(h)"

    assert res_bwd.metadata["utility_action"] == "replay_last_discard"
    assert res_bwd.metadata["order_of_accuracy"] == "O(h)"

    assert res_ctr.metadata["utility_action"] == "double_next_attack"
    assert res_ctr.metadata["attack_multiplier"] == 2.0
    assert res_ctr.metadata["order_of_accuracy"] == "O(h^2)"

    # Turunan eksak x^3 di x=2 adalah 12
    assert res_ctr.computed_value == pytest.approx(12.0 + h * h)
    assert res_ctr.metadata["reference_derivative"] == pytest.approx(12.0, abs=1e-6)


def test_finite_difference_guards_zero_and_negative_step() -> None:
    """Guard beda hingga wajib mencegah pembagian dengan nol ketika h <= 0."""
    for bad_h in (0.0, -0.1):
        res = central_difference(math.sin, 1.0, h=bad_h)
        assert res.guard_triggered is True
        assert res.is_divergent is True
        assert res.stability_penalty == DIVISION_BY_ZERO_DAMAGE

    res_domain = forward_difference(math.sqrt, -1.0, h=0.1)
    assert res_domain.guard_triggered is True
    assert res_domain.is_divergent is True
