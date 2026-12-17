"""Pengujian unit untuk visualisasi 2D Pygame pada ui/math_canvas.py dan main.py."""

from __future__ import annotations

import math
import os
import random

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame
import pytest

import main as preview_main
from config import BG_DEEP, PIXEL_CLAMP_MAX, PIXEL_CLAMP_MIN
from engine.combat.models import Enemy, EnemyType, NumericalResult
from engine.numerical.derivative import (
    backward_difference,
    central_difference,
    forward_difference,
)
from engine.numerical.integration import (
    rectangle_rule,
    simpson_one_third,
    trapezoid_rule,
)
from engine.numerical.nonlinear import bisection_step, newton_raphson_step
from engine.numerical.ode import euler_solve, rk4_solve
from engine.numerical.optimization import (
    gradient_descent_solve,
    simulated_annealing_step,
)
from engine.numerical.taylor_fourier import fourier_decompose, taylor_approximation
from ui.math_canvas import CoordinateTransform, MathCanvas, sample_function_segments


@pytest.fixture(autouse=True)
def _pygame_headless_lifecycle():
    """Memastikan Pygame terinisialisasi bersih untuk setiap test visualisasi."""
    pygame.init()
    yield
    pygame.quit()


def _assert_surface_rendered(surface: pygame.Surface, width: int, height: int) -> None:
    """Memastikan ukuran surface tepat dan mengandung piksel selain latar polos."""
    assert surface.get_size() == (width, height)
    # Cek titik pusat area plot dan beberapa titik lain tidak semuanya identik dengan BG_DEEP
    samples = {
        surface.get_at((width // 2, height // 2))[:3],
        surface.get_at((120, 120))[:3],
        surface.get_at((width - 100, 100))[:3],
        surface.get_at((width // 2, 20))[:3],
    }
    assert any(color != BG_DEEP for color in samples)


def test_coordinate_transform_projection_and_clamping() -> None:
    """Memvalidasi proyeksi linear, inversi koordinat, NaN/Inf, dan clamping nilai ekstrem."""
    tf = CoordinateTransform(
        width=800,
        height=600,
        x_min=-4.0,
        x_max=4.0,
        y_min=-10.0,
        y_max=10.0,
    )
    rect = tf.plot_rect
    center = tf.world_to_screen(0.0, 0.0)
    assert center is not None
    assert center[0] == pytest.approx(rect.centerx, abs=1)
    assert center[1] == pytest.approx(rect.centery, abs=1)

    # Sumbu Y terbalik: +y di dunia mengarah ke atas (sy lebih kecil)
    top_pt = tf.world_to_screen(0.0, 5.0)
    bot_pt = tf.world_to_screen(0.0, -5.0)
    assert top_pt is not None and bot_pt is not None
    assert top_pt[1] < bot_pt[1]

    # Uji proyeksi balik screen_to_world
    wx, wy = tf.screen_to_world(float(center[0]), float(center[1]))
    assert wx == pytest.approx(0.0, abs=0.05)
    assert wy == pytest.approx(0.0, abs=0.05)

    # NaN / Inf wajib menghasilkan None
    assert tf.world_to_screen(float("nan"), 0.0) is None
    assert tf.world_to_screen(0.0, float("inf")) is None
    assert tf.world_to_screen(float("-inf"), float("nan")) is None

    # Nilai ekstrem harus ter-clamp di dalam [PIXEL_CLAMP_MIN, PIXEL_CLAMP_MAX]
    for extreme_x, extreme_y in ((1e12, -1e12), (-1e12, 1e12), (1e300, -1e300)):
        proj = tf.world_to_screen(extreme_x, extreme_y)
        assert proj is not None
        assert PIXEL_CLAMP_MIN <= proj[0] <= PIXEL_CLAMP_MAX
        assert PIXEL_CLAMP_MIN <= proj[1] <= PIXEL_CLAMP_MAX


def test_canvas_handles_singular_and_divergent_results_safely() -> None:
    """Kanvas wajib aman merender f(x) = 1/x dan NumericalResult dengan NaN/Inf/divergensi."""
    segments = sample_function_segments(lambda x: 1.0 / x, -3.0, 3.0, -5.0, 5.0, num_samples=120)
    # Kurva 1/x melintasi 0 harus terpecah menjadi >= 2 segmen terpisah
    assert len(segments) >= 2

    singular_enemy = Enemy(
        enemy_id="singular_test",
        name="Singularitas 1/x",
        description="Fungsi hiperbolik dengan asimtot di x = 0.",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: 1.0 / x,
        formula_str="f(x) = 1 / x",
        target_x=0.0,
        target_value=0.0,
        x_domain=(-3.0, 3.0),
        y_domain=(-5.0, 5.0),
        initial_x=0.0,
    )
    divergent_result = NumericalResult(
        next_x=float("inf"),
        current_error=float("nan"),
        is_divergent=True,
        steps_log=["[GUARD] Divergensi ekstrem."],
        visual_points=[(0.0, float("nan")), (1e15, -1e15)],
        method_name="Newton-Raphson (Divergen)",
        guard_triggered=True,
        guard_reason="Turunan nol",
        visual_geometry={
            "type": "newton",
            "x_n": 0.0,
            "f_x": float("inf"),
            "df_x": 0.0,
            "x_next": float("nan"),
        },
    )

    canvas = MathCanvas(640, 400)
    surface = canvas.render(enemy=singular_enemy, result=divergent_result, current_x=float("inf"), dt=0.016)
    _assert_surface_rendered(surface, 640, 400)


def test_canvas_renders_all_six_numerical_modules() -> None:
    """Merender seluruh hasil solver asli dari Modul 2, 3, 5, 6, 7, dan 10 ke MathCanvas."""
    canvas = MathCanvas(940, 560)

    # Modul 2: Taylor & Fourier
    e_taylor = Enemy(
        enemy_id="t",
        name="Taylor",
        description="sin(x)",
        enemy_type=EnemyType.ROOT_FINDING,
        func=math.sin,
        formula_str="f(x) = sin(x)",
        x_domain=(-3.0, 3.5),
        y_domain=(-2.5, 2.5),
        initial_x=1.5,
    )
    res_taylor = taylor_approximation(math.sin, x=1.5, a=0.0, order=3, x_domain=e_taylor.x_domain)
    _assert_surface_rendered(canvas.render(e_taylor, res_taylor, current_x=1.5, dt=0.016), 940, 560)

    wave = lambda x: 3.0 * math.cos(x) + 2.0 * math.sin(2.0 * x)
    e_fourier = Enemy(
        enemy_id="f",
        name="Fourier",
        description="wave",
        enemy_type=EnemyType.WAVE_SHIELD,
        func=wave,
        formula_str="f(x) = 3cos(x) + 2sin(2x)",
        x_domain=(0.0, 2.0 * math.pi),
        y_domain=(-5.5, 5.5),
        initial_x=0.0,
        shield_strength=80.0,
    )
    res_fourier = fourier_decompose(wave, num_harmonics=3, shield_strength=80.0)
    _assert_surface_rendered(canvas.render(e_fourier, res_fourier, current_x=0.0), 940, 560)

    # Modul 3: Bisection & Newton-Raphson (termasuk kasus divergen)
    e_nonlin = Enemy(
        enemy_id="nl",
        name="NonLinier",
        description="x^2 - 2",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x * x - 2.0,
        derivative_func=lambda x: 2.0 * x,
        formula_str="f(x) = x^2 - 2",
        target_x=math.sqrt(2.0),
        x_domain=(-1.0, 3.0),
        y_domain=(-3.0, 6.0),
        initial_x=2.0,
        initial_bracket=(1.0, 2.0),
    )
    res_bisect = bisection_step(e_nonlin.func, 1.0, 2.0)
    _assert_surface_rendered(canvas.render(e_nonlin, res_bisect, current_x=res_bisect.next_x), 940, 560)

    res_newton = newton_raphson_step(e_nonlin.func, 2.0, df=e_nonlin.derivative_func)
    _assert_surface_rendered(canvas.render(e_nonlin, res_newton, current_x=res_newton.next_x), 940, 560)

    res_newton_div = newton_raphson_step(e_nonlin.func, 0.02, df=e_nonlin.derivative_func)
    _assert_surface_rendered(canvas.render(e_nonlin, res_newton_div, current_x=0.02), 940, 560)

    # Modul 5: Rectangle, Trapezoid, Simpson 1/3
    e_integ = Enemy(
        enemy_id="int",
        name="Integrasi",
        description="x^2 + 1",
        enemy_type=EnemyType.ROOT_FINDING,
        func=lambda x: x * x + 1.0,
        formula_str="f(x) = x^2 + 1",
        x_domain=(-0.5, 3.5),
        y_domain=(-0.5, 11.0),
        initial_x=0.0,
    )
    for res_int in (
        rectangle_rule(e_integ.func, 0.0, 3.0, n=4),
        trapezoid_rule(e_integ.func, 0.0, 3.0, n=4),
        simpson_one_third(e_integ.func, 0.0, 3.0, n=4),
    ):
        _assert_surface_rendered(canvas.render(e_integ, res_int, current_x=0.0), 940, 560)

    # Modul 6: Forward, Backward, Central Difference
    for res_deriv in (
        forward_difference(math.sin, 1.0, h=0.4),
        backward_difference(math.sin, 1.0, h=0.4),
        central_difference(math.sin, 1.0, h=0.4),
    ):
        _assert_surface_rendered(canvas.render(e_taylor, res_deriv, current_x=1.0), 940, 560)

    # Modul 7: ODE Euler vs RK4
    e_ode = Enemy(
        enemy_id="ode",
        name="ODE",
        description="dy/dt = -1.5y",
        enemy_type=EnemyType.ODE_GROWTH,
        func=lambda t: 4.0 * math.exp(-1.5 * t),
        ode_func=lambda t, y: -1.5 * y,
        formula_str="dy/dt = -1.5y",
        x_domain=(0.0, 2.5),
        y_domain=(-0.5, 4.5),
        initial_t=0.0,
        initial_y=4.0,
    )
    res_euler = euler_solve(e_ode.ode_func, 0.0, 4.0, h=0.4, steps=4, exact_y_func=e_ode.func)
    res_rk4 = rk4_solve(e_ode.ode_func, 0.0, 4.0, h=0.4, steps=4, exact_y_func=e_ode.func)
    _assert_surface_rendered(
        canvas.render(e_ode, res_rk4, secondary_results=[res_euler], current_x=res_rk4.next_x),
        940,
        560,
    )

    # Modul 10: Optimization Boss (Gradient Descent & Simulated Annealing)
    e_boss = Enemy(
        enemy_id="boss",
        name="Boss Optimasi",
        description="(x^2-4)^2 + 0.5x",
        enemy_type=EnemyType.OPTIMIZATION_BOSS,
        func=lambda x: (x * x - 4.0) ** 2 + 0.5 * x,
        derivative_func=lambda x: 4.0 * x * (x * x - 4.0) + 0.5,
        formula_str="f(x) = (x^2 - 4)^2 + 0.5x",
        x_domain=(-3.2, 3.2),
        y_domain=(-2.5, 18.0),
        initial_x=2.5,
        local_minima=[(1.9843, 0.9961)],
        global_minimum=(-2.0156, -1.0001),
        is_boss=True,
    )
    res_gd = gradient_descent_solve(
        e_boss.func,
        2.5,
        alpha=0.02,
        df=e_boss.derivative_func,
        global_min_x=-2.0156,
        global_min_val=-1.0001,
        max_iter=20,
    )
    _assert_surface_rendered(canvas.render(e_boss, res_gd, current_x=res_gd.next_x), 940, 560)

    res_sa = simulated_annealing_step(
        e_boss.func,
        1.98,
        temperature=15.0,
        global_min_val=-1.0001,
        rng=random.Random(123),
    )
    _assert_surface_rendered(canvas.render(e_boss, res_sa, current_x=res_sa.next_x), 940, 560)


def test_main_preview_smoke_run() -> None:
    """Memastikan loop utama main.run_preview(smoke_frames=12) berjalan lancar lintas 6 modul."""
    preview_main.run_preview(smoke_frames=12)
