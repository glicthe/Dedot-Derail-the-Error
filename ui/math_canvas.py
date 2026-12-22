"""Living Math Battlefield & Kanvas Visualisasi Matematika 2D berbasis Pygame.

Menyatukan arena duel RPG bergaya Slay the Spire (latar katedral arkana, Hero
di pedestal kiri, Musuh/Boss di pedestal kanan, cincin perisai gelombang hidup,
ikon Intent melayang, & efek sihir VFX 60 FPS) dengan proyeksi holografik
grafik fungsi f(x) serta seluruh 6 modul komputasi numerik di tengah arena.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Callable, Sequence

import pygame

from config import (
    AMBER_WARN,
    AXIS_COLOR,
    BG_DEEP,
    BG_PANEL,
    BORDER_ACTIVE,
    BORDER_DEFAULT,
    CRIMSON_DIVERGE,
    CYAN_GLOW,
    EMERALD_CONVERGE,
    FONT_MONO,
    FONT_SANS,
    FONT_SIZE_BODY,
    FONT_SIZE_HEADING,
    FONT_SIZE_SMALL,
    FONT_SIZE_TINY,
    GOLD_ARCANE,
    GRAPH_SHAKE_DURATION,
    GRAPH_SHAKE_MAX_OFFSET,
    GRID_MAJOR,
    GRID_MINOR,
    PIXEL_CLAMP_MAX,
    PIXEL_CLAMP_MIN,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from engine.combat.models import CombatState, Enemy, EnemyType, NumericalResult
from ui.actors import draw_enemy_actor, draw_hero_actor
from ui.assets import (
    draw_corner_filigree,
    draw_intent_badge,
    draw_rpg_bar,
    draw_rune_ring,
)
from ui.backdrops import get_arena_backdrop

if TYPE_CHECKING:
    from ui.vfx import BattleVFXManager

_HARMONIC_COLORS: tuple[tuple[int, int, int], ...] = (
    (176, 122, 255),
    (46, 230, 168),
    (255, 166, 43),
    (255, 107, 157),
)


def _format_num(value: float, precision: int = 3) -> str:
    """Memformat angka float secara ringkas dan aman untuk label sumbu & HUD."""
    if not math.isfinite(value):
        return "NaN" if math.isnan(value) else ("+Inf" if value > 0 else "-Inf")
    if abs(value) < 1e-12:
        return "0"
    if 0.0 < abs(value) < 0.001 or abs(value) >= 10000.0:
        return f"{value:.2e}"
    formatted = f"{value:.{precision}f}".rstrip("0").rstrip(".")
    return "0" if formatted == "-0" else formatted


def _nice_grid_step(span: float, target_ticks: int = 8) -> float:
    """Memilih interval grid rapi (kelipatan 1, 2, atau 5 * 10^k)."""
    if not math.isfinite(span) or span <= 0.0:
        return 1.0
    raw_step = span / max(2, target_ticks)
    exponent = math.floor(math.log10(raw_step))
    fraction = raw_step / (10.0**exponent)
    if fraction <= 1.5:
        nice_frac = 1.0
    elif fraction <= 3.5:
        nice_frac = 2.0
    elif fraction <= 7.5:
        nice_frac = 5.0
    else:
        nice_frac = 10.0
    return nice_frac * (10.0**exponent)


def _safe_eval(func: Callable[[float], float], x: float) -> float | None:
    """Mengevaluasi f(x) secara aman; mengembalikan None bila gagal/tak berhingga."""
    if not math.isfinite(x):
        return None
    try:
        val = float(func(x))
    except (ZeroDivisionError, OverflowError, ValueError, TypeError):
        return None
    return val if math.isfinite(val) else None


def sample_function_segments(
    func: Callable[[float], float],
    x_min: float,
    x_max: float,
    y_min: float,
    y_max: float,
    num_samples: int = 260,
) -> list[list[tuple[float, float]]]:
    """Mengambil sampel kurva f(x) dan memisahkannya saat ada asimtot/diskontinuitas."""
    if not (
        math.isfinite(x_min)
        and math.isfinite(x_max)
        and math.isfinite(y_min)
        and math.isfinite(y_max)
    ):
        return []
    if x_max <= x_min or num_samples < 2:
        return []

    y_span = max(1e-6, y_max - y_min)
    soft_low = y_min - 5.0 * y_span
    soft_high = y_max + 5.0 * y_span
    jump_threshold = 4.0 * y_span

    segments: list[list[tuple[float, float]]] = []
    current: list[tuple[float, float]] = []
    prev_raw_y: float | None = None

    for idx in range(num_samples):
        x = x_min + (x_max - x_min) * (idx / (num_samples - 1))
        y = _safe_eval(func, x)
        if y is None:
            if len(current) >= 2:
                segments.append(current)
            current = []
            prev_raw_y = None
            continue

        if prev_raw_y is not None and abs(y - prev_raw_y) > jump_threshold:
            if len(current) >= 2:
                segments.append(current)
            current = []

        clamped_y = max(soft_low, min(soft_high, y))
        current.append((x, clamped_y))
        prev_raw_y = y

    if len(current) >= 2:
        segments.append(current)
    return segments


def _draw_dashed_line(
    surface: pygame.Surface,
    color: tuple[int, int, int],
    start_pos: tuple[int, int],
    end_pos: tuple[int, int],
    dash_len: int = 8,
    gap_len: int = 5,
    width: int = 1,
) -> None:
    """Menggambar garis putus-putus antara dua koordinat layar."""
    x1, y1 = start_pos
    x2, y2 = end_pos
    dx = x2 - x1
    dy = y2 - y1
    dist = math.hypot(dx, dy)
    if dist < 1.0:
        return
    ux = dx / dist
    uy = dy / dist
    step = max(2, dash_len + gap_len)
    pos = 0.0
    while pos < dist:
        seg_end = min(dist, pos + dash_len)
        p_start = (int(round(x1 + ux * pos)), int(round(y1 + uy * pos)))
        p_end = (int(round(x1 + ux * seg_end)), int(round(y1 + uy * seg_end)))
        pygame.draw.line(surface, color, p_start, p_end, width)
        pos += step


def _draw_glow_polyline(
    surface: pygame.Surface,
    overlay: pygame.Surface,
    points: Sequence[tuple[int, int]],
    color: tuple[int, int, int],
    width: int = 2,
    glow_alpha: int = 62,
) -> None:
    """Menggambar garis kurva bercahaya dengan lapisan halo pada overlay SRCALPHA."""
    if len(points) < 2:
        return
    glow_color = (color[0], color[1], color[2], max(0, min(255, glow_alpha)))
    pygame.draw.lines(overlay, glow_color, False, points, width + 5)
    pygame.draw.lines(surface, color, False, points, width)


@dataclass
class CoordinateTransform:
    """Transformasi koordinat dunia matematika <-> layar Pygame dengan clamping aman."""

    width: int
    height: int
    x_min: float = -5.0
    x_max: float = 5.0
    y_min: float = -10.0
    y_max: float = 10.0
    padding: tuple[int, int, int, int] = (72, 60, 28, 54)

    def __post_init__(self) -> None:
        self.width = max(120, int(self.width))
        self.height = max(120, int(self.height))
        self.set_domain((self.x_min, self.x_max), (self.y_min, self.y_max))

    def set_domain(
        self,
        x_domain: tuple[float, float],
        y_domain: tuple[float, float],
    ) -> None:
        xmin, xmax = float(x_domain[0]), float(x_domain[1])
        ymin, ymax = float(y_domain[0]), float(y_domain[1])
        if not (math.isfinite(xmin) and math.isfinite(xmax)) or xmax <= xmin:
            center_x = xmin if math.isfinite(xmin) else 0.0
            xmin, xmax = center_x - 2.0, center_x + 2.0
        if not (math.isfinite(ymin) and math.isfinite(ymax)) or ymax <= ymin:
            center_y = ymin if math.isfinite(ymin) else 0.0
            ymin, ymax = center_y - 2.0, center_y + 2.0
        self.x_min, self.x_max = xmin, xmax
        self.y_min, self.y_max = ymin, ymax

    @property
    def plot_rect(self) -> pygame.Rect:
        left, top, right, bottom = self.padding
        plot_w = max(20, self.width - left - right)
        plot_h = max(20, self.height - top - bottom)
        return pygame.Rect(left, top, plot_w, plot_h)

    @staticmethod
    def clamp_pixel(value: float) -> int:
        if math.isnan(value):
            return 0
        if math.isinf(value):
            return PIXEL_CLAMP_MAX if value > 0 else PIXEL_CLAMP_MIN
        return max(PIXEL_CLAMP_MIN, min(PIXEL_CLAMP_MAX, int(round(value))))

    def world_to_screen(self, x: float, y: float) -> tuple[int, int] | None:
        if not (math.isfinite(x) and math.isfinite(y)):
            return None
        rect = self.plot_rect
        nx = (x - self.x_min) / (self.x_max - self.x_min)
        ny = (y - self.y_min) / (self.y_max - self.y_min)
        sx = rect.left + nx * rect.width
        sy = rect.bottom - ny * rect.height
        return (self.clamp_pixel(sx), self.clamp_pixel(sy))

    def screen_to_world(self, sx: float, sy: float) -> tuple[float, float]:
        rect = self.plot_rect
        nx = (sx - rect.left) / max(1, rect.width)
        ny = (rect.bottom - sy) / max(1, rect.height)
        wx = self.x_min + nx * (self.x_max - self.x_min)
        wy = self.y_min + ny * (self.y_max - self.y_min)
        return (wx, wy)


class GraphShakeEffect:
    """Efek getaran teredam (damped shake) pada kanvas grafik saat serangan mengenai musuh."""

    def __init__(
        self,
        duration: float = GRAPH_SHAKE_DURATION,
        max_offset: int = GRAPH_SHAKE_MAX_OFFSET,
    ) -> None:
        self.duration = max(0.05, float(duration))
        self.max_offset = max(1, int(max_offset))
        self._timer: float = 0.0
        self._elapsed: float = 0.0
        self._amplitude: float = float(self.max_offset)

    @property
    def active(self) -> bool:
        return self._timer > 0.0

    def trigger(self, intensity: float = 1.0) -> None:
        if not math.isfinite(intensity) or intensity <= 0.0:
            return
        clamped = max(0.3, min(1.6, float(intensity)))
        self._amplitude = self.max_offset * clamped
        self._timer = self.duration
        self._elapsed = 0.0

    def update(self, dt: float) -> None:
        if self._timer > 0.0 and math.isfinite(dt) and dt > 0.0:
            self._elapsed += dt
            self._timer = max(0.0, self._timer - dt)

    def clear(self) -> None:
        self._timer = 0.0
        self._elapsed = 0.0

    def get_offset(self) -> tuple[int, int]:
        if not self.active:
            return (0, 0)
        decay = max(0.0, min(1.0, self._timer / self.duration)) ** 1.5
        dx = int(round(self._amplitude * decay * math.sin(58.0 * self._elapsed + math.pi / 2.0)))
        dy = int(round(self._amplitude * 0.7 * decay * math.cos(73.0 * self._elapsed + 0.4)))
        return (dx, dy)


class MathCanvas:
    """Komponen Arena Duel RPG & Grafik Holografik Matematika 2D real-time."""

    def __init__(
        self,
        width: int,
        height: int,
        x_domain: tuple[float, float] = (-5.0, 5.0),
        y_domain: tuple[float, float] = (-10.0, 10.0),
    ) -> None:
        self.width = max(200, int(width))
        self.height = max(200, int(height))
        self.surface = pygame.Surface((self.width, self.height))
        self._overlay = pygame.Surface((self.width, self.height), pygame.SRCALPHA)
        self.transform = CoordinateTransform(
            width=self.width,
            height=self.height,
            x_min=x_domain[0],
            x_max=x_domain[1],
            y_min=y_domain[0],
            y_max=y_domain[1],
        )

        self._enemy: Enemy | None = None
        self._result: NumericalResult | None = None
        self._secondary_results: list[NumericalResult] = []
        self._cursor_x: float | None = None
        self._anim_time: float = 0.0
        self.shake = GraphShakeEffect()
        self._fonts: dict[str, pygame.font.Font] = {}

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonts = {
                "heading": pygame.font.SysFont(FONT_SANS, FONT_SIZE_HEADING, bold=True),
                "body": pygame.font.SysFont(FONT_SANS, FONT_SIZE_BODY, bold=True),
                "small": pygame.font.SysFont(FONT_SANS, FONT_SIZE_SMALL),
                "tiny": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TINY),
                "mono": pygame.font.SysFont(FONT_MONO, FONT_SIZE_SMALL, bold=True),
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY),
            }
        return self._fonts

    def get_actor_positions(self) -> tuple[tuple[float, float], tuple[float, float]]:
        """Mengembalikan titik tengah Hero (kiri) dan Musuh (kanan) dalam koordinat kanvas."""
        hero_pos = (self.width * 0.108, self.height * 0.54)
        enemy_pos = (self.width * 0.892, self.height * 0.51)
        return (hero_pos, enemy_pos)

    def set_domain(
        self,
        x_domain: tuple[float, float],
        y_domain: tuple[float, float],
    ) -> None:
        self.transform.set_domain(x_domain, y_domain)

    def set_enemy(self, enemy: Enemy) -> None:
        self._enemy = enemy
        self.set_domain(enemy.x_domain, enemy.y_domain)
        if self._cursor_x is None:
            self._cursor_x = enemy.initial_t if enemy.enemy_type == EnemyType.ODE_GROWTH else enemy.initial_x

    def set_result(
        self,
        result: NumericalResult | None,
        secondary_results: list[NumericalResult] | None = None,
    ) -> None:
        self._result = result
        self._secondary_results = list(secondary_results) if secondary_results else []

    def set_cursor_x(self, x: float | None) -> None:
        self._cursor_x = x

    def trigger_shake(self, intensity: float = 1.0) -> None:
        self.shake.trigger(intensity)

    def update_shake(self, dt: float) -> None:
        self.shake.update(dt)

    def get_shake_offset(self) -> tuple[int, int]:
        return self.shake.get_offset()

    def clear_shake(self) -> None:
        self.shake.clear()

    def render(
        self,
        enemy: Enemy | None = None,
        result: NumericalResult | None = None,
        secondary_results: list[NumericalResult] | None = None,
        current_x: float | None = None,
        dt: float = 0.0,
        state: CombatState | None = None,
        vfx: BattleVFXManager | None = None,
    ) -> pygame.Surface:
        """Merender Living Math Battlefield (Arena + Hero/Boss + Grafik + VFX)."""
        if enemy is not None:
            self.set_enemy(enemy)
        if result is not None or secondary_results is not None:
            self.set_result(result, secondary_results)
        if current_x is not None:
            self.set_cursor_x(current_x)
        if math.isfinite(dt) and dt > 0.0:
            self._anim_time += dt
            self.shake.update(dt)

        # Aktifkan layout Arena RPG (Hero kiri + Grafik tengah + Musuh kanan) saat duel aktif
        rpg_arena_mode = state is not None and self.width >= 820
        if rpg_arena_mode:
            side_pad = int(round(self.width * 0.215))
            self.transform.padding = (side_pad, 62, side_pad, 58)
        else:
            self.transform.padding = (72, 60, 28, 54)

        fonts = self._get_fonts()
        rect = self.transform.plot_rect

        # 1. Latar Belakang Katedral Arkana / Sanctum 100% prosedural
        self.surface.fill(BG_DEEP)
        self._overlay.fill((0, 0, 0, 0))
        arena_bg = get_arena_backdrop(self.width, self.height)
        self.surface.blit(arena_bg, (0, 0))
        if not rpg_arena_mode:
            veil = pygame.Surface((self.width, self.height), pygame.SRCALPHA)
            veil.fill((8, 12, 24, 130))
            self.surface.blit(veil, (0, 0))

        # Cincin mantra astronomi berputar sangat halus di tengah ruang arena
        draw_rune_ring(
            self.surface,
            rect.center,
            min(rect.width, rect.height) // 2 - 12,
            self._anim_time * 0.14,
            GOLD_ARCANE,
            alpha=36,
            ticks=16,
        )

        # Partikel debu cahaya ambient di latar belakang
        if vfx is not None:
            vfx.render_ambient(self.surface)

        # Panel kaca holografik transparan di area plot grafik
        holo_pane = pygame.Surface(rect.size, pygame.SRCALPHA)
        pygame.draw.rect(
            holo_pane,
            (11, 17, 34, 178 if rpg_arena_mode else 224),
            holo_pane.get_rect(),
            border_radius=8,
        )
        self.surface.blit(holo_pane, rect.topleft)

        self._draw_grid_and_axes(rect, fonts)

        # Klip semua elemen geometri di dalam area plot_rect
        self.surface.set_clip(rect)
        self._overlay.set_clip(rect)

        if self._enemy is not None:
            self._draw_tolerance_band(self._enemy, rect, fonts)
            if self._enemy.enemy_type == EnemyType.ODE_GROWTH and self._enemy.ode_func is not None:
                self._draw_ode_slope_field(self._enemy.ode_func)

        for sec in self._secondary_results:
            self._draw_background_method_layer(sec, rect)
        if self._result is not None:
            self._draw_background_method_layer(self._result, rect)

        if self._enemy is not None:
            self._draw_enemy_curve(self._enemy)
            self._draw_enemy_markers(self._enemy, fonts)

        for sec in self._secondary_results:
            self._draw_foreground_method_layer(sec, fonts, is_secondary=True)
        if self._result is not None:
            self._draw_foreground_method_layer(self._result, fonts, is_secondary=False)

        self._draw_active_cursor(fonts)

        self.surface.set_clip(None)
        self._overlay.set_clip(None)
        self.surface.blit(self._overlay, (0, 0))

        # Bingkai holografik & ornamen sudut emas
        self._draw_blueprint_frame(rect)

        # 2. Aktor RPG Hidup di Pedestal Kiri (Hero) & Kanan (Musuh/Boss)
        if rpg_arena_mode and state is not None and self._enemy is not None:
            self._draw_rpg_actors(state, self._enemy, vfx, fonts)

        # 3. Header atas & legenda metrik bawah
        self._draw_header(fonts)
        self._draw_footer_legend(fonts)

        # 4. Lapisan VFX Sihir, Proyektil, Partikel, & Teks Combat Melayang
        if vfx is not None:
            vfx.render_foreground(self.surface)

        # Bingkai luar kanvas bergaya Grimoire
        pygame.draw.rect(self.surface, BORDER_DEFAULT, pygame.Rect(0, 0, self.width, self.height), 2, border_radius=10)
        draw_corner_filigree(self.surface, pygame.Rect(0, 0, self.width, self.height), GOLD_ARCANE, size=14)
        return self.surface

    def _draw_rpg_actors(
        self,
        state: CombatState,
        enemy: Enemy,
        vfx: BattleVFXManager | None,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender Hero & Musuh/Boss di pedestal kiri/kanan lengkap dengan aura, perisai, Intent, & bar."""
        hero_base, enemy_base = self.get_actor_positions()
        hx, hy = hero_base
        ex, ey = enemy_base

        hero_bob = 5.0 * math.sin(self._anim_time * 2.6)
        enemy_bob = 6.5 * math.sin(self._anim_time * 2.2 + 1.3)

        h_lunge = (vfx.hero_lunge * 36.0 - vfx.hero_recoil * 22.0) if vfx else 0.0
        e_lunge = (-vfx.enemy_lunge * 36.0 + vfx.enemy_recoil * 22.0) if vfx else 0.0
        h_flash = vfx.hero_flash if vfx else 0.0
        e_flash = vfx.enemy_flash if vfx else 0.0

        hero_cx = int(round(hx + h_lunge))
        hero_cy = int(round(hy + hero_bob))
        enemy_cx = int(round(ex + e_lunge))
        enemy_cy = int(round(ey + enemy_bob))

        # --- HERO (Kiri) ---
        if state.next_attack_multiplier > 1.0:
            draw_rune_ring(self.surface, (hero_cx, hero_cy), 96, self._anim_time * 1.8, VIOLET_METHOD, alpha=165, ticks=12)
            ov_s = fonts["mono_tiny"].render("2x OVERCHARGE", True, VIOLET_METHOD)
            ov_r = pygame.Rect(hero_cx - ov_s.get_width() // 2 - 8, hero_cy - 126, ov_s.get_width() + 16, 22)
            pygame.draw.rect(self.surface, BG_DEEP, ov_r, border_radius=6)
            pygame.draw.rect(self.surface, VIOLET_METHOD, ov_r, 1, border_radius=6)
            self.surface.blit(ov_s, (ov_r.left + 8, ov_r.top + 3))

        draw_hero_actor(
            self.surface,
            (hx, hy),
            1.02,
            self._anim_time,
            lunge=vfx.hero_lunge if vfx else 0.0,
            recoil=vfx.hero_recoil if vfx else 0.0,
            hit_flash=h_flash,
            overcharged=(state.next_attack_multiplier > 1.0),
        )

        # Perisai Energi Heksagonal di depan Hero saat Block > 0
        if state.block > 0.0:
            pulse = 1.0 + (0.14 * vfx.shield_pulse if vfx else 0.0) + 0.03 * math.sin(self._anim_time * 4.5)
            sr = int(round(92 * pulse))
            sh_layer = pygame.Surface((sr * 2 + 16, sr * 2 + 16), pygame.SRCALPHA)
            sc = sr + 8
            hex_pts = [
                (
                    int(round(sc + sr * math.cos(i * math.pi / 3.0 + math.pi / 6.0))),
                    int(round(sc + sr * math.sin(i * math.pi / 3.0 + math.pi / 6.0))),
                )
                for i in range(6)
            ]
            pygame.draw.polygon(sh_layer, (*CYAN_GLOW, 38), hex_pts)
            pygame.draw.polygon(sh_layer, (*EMERALD_CONVERGE, 185), hex_pts, 3)
            self.surface.blit(sh_layer, (hero_cx + 12 - sc, hero_cy - sc))

        # Bar Stability & Label Hero di bawah pedestal kiri
        bar_w = 186
        hp_rect = pygame.Rect(int(hx) - bar_w // 2, int(hy + 126), bar_w, 22)
        hp_ratio = state.player_stability / max(1, state.max_stability)
        hp_col = EMERALD_CONVERGE if hp_ratio > 0.5 else (AMBER_WARN if hp_ratio > 0.25 else CRIMSON_DIVERGE)
        draw_rpg_bar(
            self.surface,
            hp_rect,
            hp_ratio,
            hp_col,
            border_color=GOLD_ARCANE if state.block > 0 else BORDER_DEFAULT,
            label=f"HP {state.player_stability}/{state.max_stability}",
            font=fonts["mono_tiny"],
        )
        if state.block > 0.0:
            blk_s = fonts["mono_tiny"].render(f"BLOK +{state.block:.1f}", True, CYAN_GLOW)
            blk_r = pygame.Rect(int(hx) - blk_s.get_width() // 2 - 8, hp_rect.bottom + 5, blk_s.get_width() + 16, 20)
            pygame.draw.rect(self.surface, BG_DEEP, blk_r, border_radius=5)
            pygame.draw.rect(self.surface, CYAN_GLOW, blk_r, 1, border_radius=5)
            self.surface.blit(blk_s, (blk_r.left + 8, blk_r.top + 2))
        else:
            role_s = fonts["tiny"].render("Sang Arsitek Numerik", True, TEXT_SECONDARY)
            self.surface.blit(role_s, (int(hx) - role_s.get_width() // 2, hp_rect.bottom + 4))

        # --- MUSUH / BOSS (Kanan) ---
        is_elite = "ELITE" in enemy.name.upper()
        if enemy.is_boss:
            draw_rune_ring(self.surface, (enemy_cx, enemy_cy - 10), 112, -self._anim_time * 0.65, GOLD_ARCANE, alpha=130, ticks=16)
        elif is_elite:
            draw_rune_ring(self.surface, (enemy_cx, enemy_cy), 102, -self._anim_time * 0.9, VIOLET_METHOD, alpha=130, ticks=12)

        draw_enemy_actor(
            self.surface,
            enemy,
            (ex, ey),
            1.06 if enemy.is_boss else 0.96,
            self._anim_time,
            lunge=vfx.enemy_lunge if vfx else 0.0,
            recoil=vfx.enemy_recoil if vfx else 0.0,
            hit_flash=e_flash,
            current_error=state.current_error,
            active_shield=state.active_shield,
            ode_y=state.ode_y,
            is_victory=state.is_victory,
        )

        # Ikon Intent Serangan melayang di atas kepala musuh ala Slay the Spire
        if not state.is_victory:
            intent_dmg = float(state.current_intent.get("damage", 0.0))
            draw_intent_badge(
                self.surface,
                (enemy_cx, max(82, enemy_cy - (136 if enemy.is_boss else 118))),
                intent_dmg,
                self._anim_time,
                fonts["body"],
                fonts["tiny"],
            )

        # Bar Konvergensi Galat di bawah pedestal kanan
        err_rect = pygame.Rect(int(ex) - bar_w // 2, int(hy + 126), bar_w, 22)
        err_val = state.current_error
        if math.isfinite(err_val) and err_val > 0.0:
            # Makin kecil galat makin pendek bar anomali (seperti HP musuh menyusut ke 0!)
            anom_ratio = max(
                0.0,
                min(
                    1.0,
                    (math.log10(max(err_val, state.epsilon * 0.5)) - math.log10(state.epsilon))
                    / (2.0 - math.log10(state.epsilon)),
                ),
            )
        elif err_val == 0.0:
            anom_ratio = 0.0
        else:
            anom_ratio = 1.0

        err_lbl = "KONVERGEN!" if state.is_victory else f"Galat {_format_num(err_val, 3)}"
        draw_rpg_bar(
            self.surface,
            err_rect,
            0.0 if state.is_victory else max(0.06, anom_ratio),
            EMERALD_CONVERGE if state.is_victory else ((218, 86, 52) if enemy.is_boss else CRIMSON_DIVERGE),
            border_color=GOLD_ARCANE if enemy.is_boss else CRIMSON_DIVERGE,
            label=err_lbl,
            font=fonts["mono_tiny"],
        )
        if state.active_shield > 0.0:
            sh_s = fonts["mono_tiny"].render(f"PERISAI {state.active_shield:.0f}", True, GOLD_ARCANE)
            sh_r = pygame.Rect(int(ex) - sh_s.get_width() // 2 - 8, err_rect.bottom + 5, sh_s.get_width() + 16, 20)
            pygame.draw.rect(self.surface, BG_DEEP, sh_r, border_radius=5)
            pygame.draw.rect(self.surface, GOLD_ARCANE, sh_r, 1, border_radius=5)
            self.surface.blit(sh_s, (sh_r.left + 8, sh_r.top + 2))
        else:
            e_tag = "BOSS AKHIR" if enemy.is_boss else ("ELITE" if is_elite else f"Target < {state.epsilon:g}")
            et_s = fonts["tiny"].render(e_tag, True, GOLD_ARCANE if enemy.is_boss else TEXT_SECONDARY)
            self.surface.blit(et_s, (int(ex) - et_s.get_width() // 2, err_rect.bottom + 4))

    def _draw_grid_and_axes(
        self,
        rect: pygame.Rect,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        x_span = self.transform.x_max - self.transform.x_min
        y_span = self.transform.y_max - self.transform.y_min
        x_step = _nice_grid_step(x_span, target_ticks=7)
        y_step = _nice_grid_step(y_span, target_ticks=5)

        self.surface.set_clip(rect)

        minor_x = x_step / 2.0
        start_kx = math.floor(self.transform.x_min / minor_x)
        end_kx = math.ceil(self.transform.x_max / minor_x)
        for k in range(start_kx, end_kx + 1):
            wx = k * minor_x
            pt = self.transform.world_to_screen(wx, self.transform.y_min)
            if pt is not None:
                is_major = (k % 2 == 0)
                col = GRID_MAJOR if is_major else GRID_MINOR
                pygame.draw.line(self.surface, col, (pt[0], rect.top), (pt[0], rect.bottom), 1)

        minor_y = y_step / 2.0
        start_ky = math.floor(self.transform.y_min / minor_y)
        end_ky = math.ceil(self.transform.y_max / minor_y)
        for k in range(start_ky, end_ky + 1):
            wy = k * minor_y
            pt = self.transform.world_to_screen(self.transform.x_min, wy)
            if pt is not None:
                is_major = (k % 2 == 0)
                col = GRID_MAJOR if is_major else GRID_MINOR
                pygame.draw.line(self.surface, col, (rect.left, pt[1]), (rect.right, pt[1]), 1)

        origin = self.transform.world_to_screen(0.0, 0.0)
        if origin is not None:
            ox, oy = origin
            if rect.left <= ox <= rect.right:
                pygame.draw.line(self.surface, AXIS_COLOR, (ox, rect.top), (ox, rect.bottom), 2)
            if rect.top <= oy <= rect.bottom:
                pygame.draw.line(self.surface, AXIS_COLOR, (rect.left, oy), (rect.right, oy), 2)

        self.surface.set_clip(None)

        tick_font = fonts["mono_tiny"]
        start_tx = math.ceil(self.transform.x_min / x_step)
        end_tx = math.floor(self.transform.x_max / x_step)
        for k in range(start_tx, end_tx + 1):
            wx = k * x_step
            pt = self.transform.world_to_screen(wx, self.transform.y_min)
            if pt is not None and rect.left <= pt[0] <= rect.right:
                pygame.draw.line(self.surface, AXIS_COLOR, (pt[0], rect.bottom), (pt[0], rect.bottom + 4), 1)
                lbl = tick_font.render(_format_num(wx), True, TEXT_MUTED)
                self.surface.blit(lbl, (pt[0] - lbl.get_width() // 2, rect.bottom + 6))

        start_ty = math.ceil(self.transform.y_min / y_step)
        end_ty = math.floor(self.transform.y_max / y_step)
        for k in range(start_ty, end_ty + 1):
            wy = k * y_step
            pt = self.transform.world_to_screen(self.transform.x_min, wy)
            if pt is not None and rect.top <= pt[1] <= rect.bottom:
                pygame.draw.line(self.surface, AXIS_COLOR, (rect.left - 4, pt[1]), (rect.left, pt[1]), 1)
                lbl = tick_font.render(_format_num(wy), True, TEXT_MUTED)
                self.surface.blit(lbl, (rect.left - lbl.get_width() - 7, pt[1] - lbl.get_height() // 2))

    def _draw_tolerance_band(
        self,
        enemy: Enemy,
        rect: pygame.Rect,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        target_y = (
            enemy.global_minimum[1]
            if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS and enemy.global_minimum is not None
            else enemy.target_value
        )
        eps = max(0.0, enemy.epsilon)
        center_pt = self.transform.world_to_screen(self.transform.x_min, target_y)
        top_pt = self.transform.world_to_screen(self.transform.x_min, target_y + eps)
        bot_pt = self.transform.world_to_screen(self.transform.x_min, target_y - eps)
        if center_pt is None or top_pt is None or bot_pt is None:
            return

        y_top = min(top_pt[1], bot_pt[1])
        y_bot = max(top_pt[1], bot_pt[1])
        if (y_bot - y_top) < 4:
            y_top = center_pt[1] - 2
            y_bot = center_pt[1] + 2

        band_rect = pygame.Rect(rect.left, y_top, rect.width, max(4, y_bot - y_top))
        pygame.draw.rect(self._overlay, (46, 230, 168, 40), band_rect)
        _draw_dashed_line(
            self.surface,
            EMERALD_CONVERGE,
            (rect.left, center_pt[1]),
            (rect.right, center_pt[1]),
            dash_len=6,
            gap_len=5,
            width=1,
        )
        lbl = fonts["mono_tiny"].render(f"eps={_format_num(eps, 4)}", True, EMERALD_CONVERGE)
        lbl_y = max(rect.top + 4, min(rect.bottom - 18, center_pt[1] - 16))
        self.surface.blit(lbl, (rect.right - lbl.get_width() - 8, lbl_y))

    def _draw_ode_slope_field(self, ode_func: Callable[[float, float], float]) -> None:
        rect = self.transform.plot_rect
        x_span = self.transform.x_max - self.transform.x_min
        y_span = self.transform.y_max - self.transform.y_min
        px_per_x = rect.width / x_span
        px_per_y = rect.height / y_span

        cols, rows = 11, 7
        for ix in range(cols):
            wt = self.transform.x_min + x_span * ((ix + 0.5) / cols)
            for iy in range(rows):
                wy = self.transform.y_min + y_span * ((iy + 0.5) / rows)
                try:
                    slope = float(ode_func(wt, wy))
                except (ZeroDivisionError, OverflowError, ValueError, TypeError):
                    continue
                if not math.isfinite(slope):
                    continue
                center = self.transform.world_to_screen(wt, wy)
                if center is None:
                    continue
                dx_px = px_per_x
                dy_px = -slope * px_per_y
                norm = math.hypot(dx_px, dy_px)
                if norm <= 1e-9:
                    continue
                half_len = 7.0
                ux = (dx_px / norm) * half_len
                uy = (dy_px / norm) * half_len
                p1 = (self.transform.clamp_pixel(center[0] - ux), self.transform.clamp_pixel(center[1] - uy))
                p2 = (self.transform.clamp_pixel(center[0] + ux), self.transform.clamp_pixel(center[1] + uy))
                pygame.draw.line(self.surface, (52, 118, 152), p1, p2, 1)

    def _draw_background_method_layer(self, result: NumericalResult, rect: pygame.Rect) -> None:
        geom = result.visual_geometry
        gtype = geom.get("type")

        if gtype == "bisection":
            a = geom.get("a")
            b = geom.get("b")
            if isinstance(a, (int, float)) and isinstance(b, (int, float)):
                pa = self.transform.world_to_screen(float(a), 0.0)
                pb = self.transform.world_to_screen(float(b), 0.0)
                if pa is not None and pb is not None:
                    left_x = min(pa[0], pb[0])
                    width_x = max(2, abs(pb[0] - pa[0]))
                    fill_col = (255, 77, 109, 44) if result.guard_triggered else (0, 229, 255, 24)
                    pygame.draw.rect(
                        self._overlay,
                        fill_col,
                        pygame.Rect(left_x, rect.top, width_x, rect.height),
                    )
            if not result.guard_triggered:
                na = geom.get("new_a")
                nb = geom.get("new_b")
                if isinstance(na, (int, float)) and isinstance(nb, (int, float)):
                    pna = self.transform.world_to_screen(float(na), 0.0)
                    pnb = self.transform.world_to_screen(float(nb), 0.0)
                    if pna is not None and pnb is not None:
                        pygame.draw.rect(
                            self._overlay,
                            (46, 230, 168, 42),
                            pygame.Rect(min(pna[0], pnb[0]), rect.top, max(2, abs(pnb[0] - pna[0])), rect.height),
                        )

        elif gtype == "rectangle":
            for bar in geom.get("bars", []):
                x0, x1, h_val, sx = bar.get("x0"), bar.get("x1"), bar.get("height"), bar.get("sample_x")
                if not all(isinstance(v, (int, float)) and math.isfinite(float(v)) for v in (x0, x1, h_val)):
                    continue
                p_bl = self.transform.world_to_screen(float(x0), 0.0)
                p_tr = self.transform.world_to_screen(float(x1), float(h_val))
                if p_bl is None or p_tr is None:
                    continue
                bar_rect = pygame.Rect(
                    min(p_bl[0], p_tr[0]),
                    min(p_bl[1], p_tr[1]),
                    max(2, abs(p_tr[0] - p_bl[0])),
                    max(2, abs(p_tr[1] - p_bl[1])),
                )
                pygame.draw.rect(self._overlay, (255, 166, 43, 72), bar_rect)
                pygame.draw.rect(self.surface, AMBER_WARN, bar_rect, 1)
                if isinstance(sx, (int, float)):
                    sp = self.transform.world_to_screen(float(sx), float(h_val))
                    if sp is not None:
                        pygame.draw.circle(self.surface, AMBER_WARN, sp, 4)

        elif gtype == "trapezoid":
            for trap in geom.get("trapezoids", []):
                x0, x1, y0, y1 = trap.get("x0"), trap.get("x1"), trap.get("y0"), trap.get("y1")
                if not all(isinstance(v, (int, float)) and math.isfinite(float(v)) for v in (x0, x1, y0, y1)):
                    continue
                pts = [
                    self.transform.world_to_screen(float(x0), 0.0),
                    self.transform.world_to_screen(float(x0), float(y0)),
                    self.transform.world_to_screen(float(x1), float(y1)),
                    self.transform.world_to_screen(float(x1), 0.0),
                ]
                valid = [p for p in pts if p is not None]
                if len(valid) == 4:
                    pygame.draw.polygon(self._overlay, (0, 229, 255, 68), valid)
                    pygame.draw.polygon(self.surface, CYAN_GLOW, valid, 1)
                    pygame.draw.circle(self.surface, CYAN_GLOW, valid[1], 3)
                    pygame.draw.circle(self.surface, CYAN_GLOW, valid[2], 3)

        elif gtype == "simpson":
            for curve in geom.get("parabolas", []):
                if not isinstance(curve, Sequence) or len(curve) < 2:
                    continue
                poly_world = [(curve[0][0], 0.0), *curve, (curve[-1][0], 0.0)]
                poly_pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in poly_world]
                valid_poly = [p for p in poly_pts if p is not None]
                if len(valid_poly) >= 3:
                    pygame.draw.polygon(self._overlay, (46, 230, 168, 76), valid_poly)
                arc_pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in curve]
                valid_arc = [p for p in arc_pts if p is not None]
                if len(valid_arc) >= 2:
                    pygame.draw.lines(self.surface, EMERALD_CONVERGE, False, valid_arc, 2)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, valid_arc[0], 4)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, valid_arc[len(valid_arc) // 2], 4)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, valid_arc[-1], 4)

    def _draw_enemy_curve(self, enemy: Enemy) -> None:
        segments = sample_function_segments(
            enemy.func,
            self.transform.x_min,
            self.transform.x_max,
            self.transform.y_min,
            self.transform.y_max,
        )
        for seg in segments:
            pts = [self.transform.world_to_screen(wx, wy) for wx, wy in seg]
            valid = [p for p in pts if p is not None]
            if len(valid) < 2:
                continue
            if enemy.enemy_type == EnemyType.ODE_GROWTH:
                pygame.draw.lines(self.surface, (82, 168, 204), False, valid, 2)
            else:
                _draw_glow_polyline(self.surface, self._overlay, valid, CYAN_GLOW, width=3, glow_alpha=68)

    def _draw_enemy_markers(
        self,
        enemy: Enemy,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        lbl_font = fonts["tiny"]
        if enemy.enemy_type == EnemyType.ROOT_FINDING:
            pt = self.transform.world_to_screen(enemy.target_x, enemy.target_value)
            if pt is not None:
                pygame.draw.circle(self._overlay, (*GOLD_ARCANE, 72), pt, 12)
                pygame.draw.circle(self.surface, GOLD_ARCANE, pt, 7, 2)
                pygame.draw.line(self.surface, GOLD_ARCANE, (pt[0] - 11, pt[1]), (pt[0] + 11, pt[1]), 1)
                pygame.draw.line(self.surface, GOLD_ARCANE, (pt[0], pt[1] - 11), (pt[0], pt[1] + 11), 1)
                lbl = lbl_font.render("Akar Target", True, GOLD_ARCANE)
                self.surface.blit(lbl, (pt[0] + 10, pt[1] - 18))

        elif enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS:
            for idx, (lx, ly) in enumerate(enemy.local_minima):
                pt = self.transform.world_to_screen(lx, ly)
                if pt is not None:
                    pygame.draw.circle(self.surface, CRIMSON_DIVERGE, pt, 8, 2)
                    pygame.draw.circle(self.surface, CRIMSON_DIVERGE, pt, 3)
                    suffix = f" #{idx + 1}" if len(enemy.local_minima) > 1 else ""
                    lbl = lbl_font.render(f"Min Lokal{suffix}", True, CRIMSON_DIVERGE)
                    self.surface.blit(lbl, (pt[0] - lbl.get_width() // 2, pt[1] + 10))

            if enemy.global_minimum is not None:
                gx, gy = enemy.global_minimum
                pt = self.transform.world_to_screen(gx, gy)
                if pt is not None:
                    pygame.draw.circle(self._overlay, (255, 204, 77, 82), pt, 15)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, pt, 9, 2)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, pt, 4)
                    lbl = lbl_font.render("Min Global", True, GOLD_ARCANE)
                    self.surface.blit(lbl, (pt[0] - lbl.get_width() // 2, pt[1] + 12))

    def _draw_foreground_method_layer(
        self,
        result: NumericalResult,
        fonts: dict[str, pygame.font.Font],
        is_secondary: bool = False,
    ) -> None:
        geom = result.visual_geometry
        gtype = geom.get("type")
        lbl_font = fonts["tiny"]
        rect = self.transform.plot_rect

        if gtype == "taylor":
            curve = geom.get("taylor_curve", [])
            pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in curve]
            valid = [p for p in pts if p is not None]
            if len(valid) >= 2:
                _draw_glow_polyline(self.surface, self._overlay, valid, VIOLET_METHOD, width=2, glow_alpha=55)
            anchor = geom.get("anchor")
            eval_x = geom.get("eval_x")
            if isinstance(anchor, (int, float)) and len(result.visual_points) >= 1:
                ap = self.transform.world_to_screen(float(result.visual_points[0][0]), float(result.visual_points[0][1]))
                if ap is not None:
                    pygame.draw.circle(self.surface, GOLD_ARCANE, ap, 5)
                    self.surface.blit(lbl_font.render("Titik a", True, GOLD_ARCANE), (ap[0] + 7, ap[1] - 14))
            if isinstance(eval_x, (int, float)) and len(result.visual_points) >= 3:
                p_approx = self.transform.world_to_screen(float(result.visual_points[1][0]), float(result.visual_points[1][1]))
                p_exact = self.transform.world_to_screen(float(result.visual_points[2][0]), float(result.visual_points[2][1]))
                if p_approx is not None and p_exact is not None:
                    err_col = EMERALD_CONVERGE if result.is_converged else AMBER_WARN
                    pygame.draw.line(self.surface, err_col, p_approx, p_exact, 3)
                    pygame.draw.circle(self.surface, VIOLET_METHOD, p_approx, 5)
                    pygame.draw.circle(self.surface, CYAN_GLOW, p_exact, 5)
                    self.surface.blit(lbl_font.render("Sisa R_n", True, err_col), (p_approx[0] + 8, (p_approx[1] + p_exact[1]) // 2 - 8))

        elif gtype == "fourier":
            omega0 = float(geom.get("omega0", 1.0))
            components = sorted(
                geom.get("components", []),
                key=lambda item: float(item.get("amplitude", 0.0)),
                reverse=True,
            )[:4]
            for idx, comp in enumerate(components):
                k_val = int(comp.get("k", 1))
                ak = float(comp.get("a_k", 0.0))
                bk = float(comp.get("b_k", 0.0))
                if math.hypot(ak, bk) < 1e-4:
                    continue
                comp_col = _HARMONIC_COLORS[idx % len(_HARMONIC_COLORS)]
                comp_pts: list[tuple[int, int]] = []
                for s_i in range(90):
                    wx = self.transform.x_min + (self.transform.x_max - self.transform.x_min) * (s_i / 89.0)
                    wy = ak * math.cos(k_val * omega0 * wx) + bk * math.sin(k_val * omega0 * wx)
                    sp = self.transform.world_to_screen(wx, wy)
                    if sp is not None:
                        comp_pts.append(sp)
                if len(comp_pts) >= 2:
                    pygame.draw.lines(self._overlay, (*comp_col, 155), False, comp_pts, 1)

            rec_curve = geom.get("reconstructed_curve", [])
            pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in rec_curve]
            valid = [p for p in pts if p is not None]
            if len(valid) >= 2:
                _draw_glow_polyline(self.surface, self._overlay, valid, GOLD_ARCANE, width=2, glow_alpha=65)

        elif gtype == "bisection":
            na = geom.get("new_a", geom.get("a"))
            nb = geom.get("new_b", geom.get("b"))
            c = geom.get("c")
            fc = geom.get("f_c")
            for bound_val, label_txt, col in ((na, "a", CYAN_GLOW), (nb, "b", CYAN_GLOW)):
                if isinstance(bound_val, (int, float)):
                    bp = self.transform.world_to_screen(float(bound_val), 0.0)
                    if bp is not None:
                        _draw_dashed_line(self.surface, col, (bp[0], rect.top), (bp[0], rect.bottom), width=2)
                        self.surface.blit(lbl_font.render(label_txt, True, col), (bp[0] + 4, rect.top + 6))
            if result.guard_triggered:
                warn_lbl = fonts["small"].render("Guard Bisection: f(a)*f(b) >= 0!", True, CRIMSON_DIVERGE)
                self.surface.blit(warn_lbl, (rect.left + 12, rect.top + 10))
            elif isinstance(c, (int, float)):
                cp_axis = self.transform.world_to_screen(float(c), 0.0)
                if cp_axis is not None:
                    pygame.draw.line(self.surface, GOLD_ARCANE, (cp_axis[0], rect.top), (cp_axis[0], rect.bottom), 2)
                if isinstance(fc, (int, float)):
                    cp = self.transform.world_to_screen(float(c), float(fc))
                    if cp is not None:
                        pygame.draw.circle(self.surface, GOLD_ARCANE, cp, 6)
                        self.surface.blit(lbl_font.render("c", True, GOLD_ARCANE), (cp[0] + 7, cp[1] - 14))

        elif gtype == "newton":
            xn = geom.get("x_n")
            fx = geom.get("f_x")
            if result.is_divergent:
                if isinstance(xn, (int, float)) and isinstance(fx, (int, float)):
                    pt = self.transform.world_to_screen(float(xn), float(fx))
                    if pt is not None:
                        pygame.draw.circle(self._overlay, (255, 77, 109, 105), pt, 18)
                        pygame.draw.circle(self.surface, CRIMSON_DIVERGE, pt, 8, 2)
                        dfx = float(geom.get("df_x", 0.0))
                        p_l = self.transform.world_to_screen(float(xn) - 1.2, float(fx) - 1.2 * dfx)
                        p_r = self.transform.world_to_screen(float(xn) + 1.2, float(fx) + 1.2 * dfx)
                        if p_l is not None and p_r is not None:
                            pygame.draw.line(self.surface, CRIMSON_DIVERGE, p_l, p_r, 3)
                        warn = fonts["small"].render("DIVERGENSI! |f'(x)| < 0.05", True, CRIMSON_DIVERGE)
                        self.surface.blit(warn, (max(rect.left + 8, pt[0] - 60), max(rect.top + 8, pt[1] - 28)))
                return

            tangent_seg = geom.get("tangent_segment", [])
            drop_seg = geom.get("vertical_drop", [])
            if len(tangent_seg) == 2:
                p1 = self.transform.world_to_screen(float(tangent_seg[0][0]), float(tangent_seg[0][1]))
                p2 = self.transform.world_to_screen(float(tangent_seg[1][0]), float(tangent_seg[1][1]))
                if p1 is not None and p2 is not None:
                    pygame.draw.line(self._overlay, (*GOLD_ARCANE, 110), p1, p2, 7)
                    pygame.draw.line(self.surface, GOLD_ARCANE, p1, p2, 3)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, p1, 5)
                    pygame.draw.circle(self.surface, EMERALD_CONVERGE, p2, 5)
                    self.surface.blit(lbl_font.render("x_n", True, GOLD_ARCANE), (p1[0] + 6, p1[1] - 14))
                    self.surface.blit(lbl_font.render("x_{n+1}", True, EMERALD_CONVERGE), (p2[0] + 5, p2[1] + 5))
            if len(drop_seg) == 2:
                d1 = self.transform.world_to_screen(float(drop_seg[0][0]), float(drop_seg[0][1]))
                d2 = self.transform.world_to_screen(float(drop_seg[1][0]), float(drop_seg[1][1]))
                if d1 is not None and d2 is not None:
                    _draw_dashed_line(self.surface, AMBER_WARN, d1, d2, width=2)
                    pygame.draw.circle(self.surface, EMERALD_CONVERGE, d2, 4)

        elif gtype == "derivative":
            sec_pts = geom.get("secant_points", [])
            if len(sec_pts) == 2:
                x1, y1 = float(sec_pts[0][0]), float(sec_pts[0][1])
                x2, y2 = float(sec_pts[1][0]), float(sec_pts[1][1])
                dx = x2 - x1
                slope = float(geom.get("slope", 0.0))
                ep1 = self.transform.world_to_screen(x1 - 0.8 * abs(dx), y1 + slope * (-0.8 * abs(dx)))
                ep2 = self.transform.world_to_screen(x2 + 0.8 * abs(dx), y1 + slope * (dx + 0.8 * abs(dx)))
                p1 = self.transform.world_to_screen(x1, y1)
                p2 = self.transform.world_to_screen(x2, y2)
                corner = self.transform.world_to_screen(x2, y1)
                if ep1 is not None and ep2 is not None:
                    pygame.draw.line(self.surface, GOLD_ARCANE, ep1, ep2, 2)
                if p1 is not None and corner is not None and p2 is not None:
                    _draw_dashed_line(self.surface, VIOLET_METHOD, p1, corner, width=2)
                    _draw_dashed_line(self.surface, VIOLET_METHOD, corner, p2, width=2)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, p1, 5)
                    pygame.draw.circle(self.surface, GOLD_ARCANE, p2, 5)
                    badge = fonts["mono_tiny"].render(f"f'(x)~{_format_num(slope)}", True, GOLD_ARCANE)
                    self.surface.blit(badge, (p2[0] + 8, p2[1] - 16))

        elif gtype == "ode":
            traj = geom.get("trajectory", [])
            method_tag = str(geom.get("method", "ode"))
            col = AMBER_WARN if method_tag == "euler" else EMERALD_CONVERGE
            pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in traj]
            valid = [p for p in pts if p is not None]
            if len(valid) >= 2:
                _draw_glow_polyline(self.surface, self._overlay, valid, col, width=3, glow_alpha=40 if is_secondary else 68)
                for p in valid:
                    pygame.draw.circle(self.surface, col, p, 4)
                tag_txt = "Euler (Orde-1)" if method_tag == "euler" else "RK4 (Orde-4)"
                last_p = valid[-1]
                y_off = -18 if method_tag == "euler" else 8
                self.surface.blit(lbl_font.render(tag_txt, True, col), (max(rect.left + 6, last_p[0] - 50), last_p[1] + y_off))

        elif gtype == "gradient_descent":
            col = CRIMSON_DIVERGE if (result.is_divergent or result.metadata.get("overshot")) else VIOLET_METHOD
            pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in result.visual_points]
            valid = [p for p in pts if p is not None]
            if len(valid) >= 2:
                _draw_glow_polyline(self.surface, self._overlay, valid, col, width=3, glow_alpha=55)
                for idx, p in enumerate(valid):
                    pygame.draw.circle(self.surface, col, p, 6 if idx == len(valid) - 1 else 3)
            if valid:
                last_p = valid[-1]
                if result.metadata.get("trapped_in_local_minimum"):
                    warn = fonts["small"].render("Jebakan Min Lokal!", True, AMBER_WARN)
                    self.surface.blit(warn, (max(rect.left + 8, last_p[0] - 55), max(rect.top + 8, last_p[1] - 26)))
                elif result.is_divergent or result.metadata.get("overshot"):
                    warn = fonts["small"].render("Overshoot!", True, CRIMSON_DIVERGE)
                    self.surface.blit(warn, (max(rect.left + 8, last_p[0] - 35), max(rect.top + 8, last_p[1] - 26)))

        elif gtype == "simulated_annealing":
            path = geom.get("path")
            if isinstance(path, Sequence) and len(path) >= 2:
                pts = [self.transform.world_to_screen(float(wx), float(wy)) for wx, wy in path]
                valid = [p for p in pts if p is not None]
                if len(valid) >= 2:
                    _draw_glow_polyline(self.surface, self._overlay, valid, VIOLET_METHOD, width=2, glow_alpha=45)
                bx, bfx = geom.get("best_x"), geom.get("best_fx")
                if isinstance(bx, (int, float)) and isinstance(bfx, (int, float)):
                    bp = self.transform.world_to_screen(float(bx), float(bfx))
                    if bp is not None:
                        pygame.draw.circle(self.surface, GOLD_ARCANE, bp, 7, 2)
                        self.surface.blit(lbl_font.render("Terbaik SA", True, GOLD_ARCANE), (bp[0] + 8, bp[1] - 14))
            else:
                xn, fx = geom.get("x_n"), geom.get("f_x")
                cx, cfx = geom.get("candidate_x"), geom.get("candidate_fx")
                if all(isinstance(v, (int, float)) for v in (xn, fx, cx, cfx)):
                    p_cur = self.transform.world_to_screen(float(xn), float(fx))
                    p_cand = self.transform.world_to_screen(float(cx), float(cfx))
                    if p_cur is not None and p_cand is not None:
                        is_uphill = bool(geom.get("is_uphill_jump"))
                        accepted = bool(geom.get("accepted"))
                        jump_col = GOLD_ARCANE if is_uphill else (EMERALD_CONVERGE if accepted else TEXT_MUTED)
                        _draw_dashed_line(self.surface, jump_col, p_cur, p_cand, width=2)
                        pygame.draw.circle(self.surface, CYAN_GLOW, p_cur, 5)
                        pygame.draw.circle(self.surface, jump_col, p_cand, 6, 2)
                        tag = "Lompat Uphill!" if is_uphill else ("Diterima" if accepted else "Ditolak")
                        self.surface.blit(lbl_font.render(tag, True, jump_col), (p_cand[0] + 7, p_cand[1] - 14))

    def _draw_active_cursor(self, fonts: dict[str, pygame.font.Font]) -> None:
        if self._enemy is None or self._cursor_x is None or not math.isfinite(self._cursor_x):
            return
        if self._enemy.enemy_type == EnemyType.ODE_GROWTH and self._result is not None:
            wx = self._result.next_x
            wy = self._result.computed_value
        else:
            wx = self._cursor_x
            y_val = _safe_eval(self._enemy.func, wx)
            if y_val is None:
                return
            wy = y_val
        pt = self.transform.world_to_screen(wx, wy)
        if pt is None:
            return
        pulse = 8 + int(round(2.8 * math.sin(4.4 * self._anim_time)))
        pygame.draw.circle(self._overlay, (0, 229, 255, 85), pt, pulse + 4)
        pygame.draw.circle(self.surface, TEXT_PRIMARY, pt, 5)
        pygame.draw.circle(self.surface, CYAN_GLOW, pt, pulse, 2)
        lbl = fonts["mono_tiny"].render(f"x={_format_num(wx)}", True, TEXT_PRIMARY)
        self.surface.blit(lbl, (pt[0] + 10, pt[1] + 6))

    def _draw_blueprint_frame(self, rect: pygame.Rect) -> None:
        pygame.draw.rect(self.surface, BORDER_DEFAULT, rect, 1, border_radius=6)
        draw_corner_filigree(self.surface, rect, CYAN_GLOW, size=11)

    def _draw_header(self, fonts: dict[str, pygame.font.Font]) -> None:
        bar = pygame.Surface((self.width, 48), pygame.SRCALPHA)
        pygame.draw.rect(bar, (10, 14, 28, 195), bar.get_rect())
        self.surface.blit(bar, (0, 0))
        pygame.draw.line(self.surface, BORDER_DEFAULT, (12, 48), (self.width - 12, 48), 1)

        title = self._enemy.name if self._enemy is not None else "Living Math Battlefield"
        formula = self._enemy.formula_str if (self._enemy is not None and self._enemy.formula_str) else ""
        header_txt = f"{title}   •   {formula}" if formula else title
        title_col = GOLD_ARCANE if (self._enemy and self._enemy.is_boss) else TEXT_PRIMARY
        title_surf = fonts["heading"].render(header_txt, True, title_col)

        right_cursor = self.width - 18
        if self._result is not None:
            if self._result.is_divergent:
                pill_text, pill_col = "DIVERGENSI!", CRIMSON_DIVERGE
            elif self._result.guard_triggered:
                pill_text, pill_col = "GUARD AKTIF", AMBER_WARN
            elif self._result.block_area > 0.0:
                pill_text, pill_col = f"BLOK +{_format_num(self._result.block_area, 1)}", EMERALD_CONVERGE
            elif self._result.is_converged:
                pill_text, pill_col = "KONVERGEN!", EMERALD_CONVERGE
            else:
                pill_text, pill_col = f"Galat: {_format_num(self._result.current_error, 4)}", CYAN_GLOW

            pill_surf = fonts["mono"].render(pill_text, True, pill_col)
            pw = pill_surf.get_width() + 20
            px = right_cursor - pw
            pill_rect = pygame.Rect(px, 10, pw, 28)
            pygame.draw.rect(self.surface, BG_DEEP, pill_rect, border_radius=6)
            pygame.draw.rect(self.surface, pill_col, pill_rect, 1, border_radius=6)
            self.surface.blit(pill_surf, (px + 10, pill_rect.centery - pill_surf.get_height() // 2))
            right_cursor = px - 8

            if self._result.method_name:
                m_surf = fonts["tiny"].render(self._result.method_name, True, GOLD_ARCANE)
                mw = m_surf.get_width() + 16
                mx = right_cursor - mw
                if mx > 20 + title_surf.get_width() + 12:
                    m_rect = pygame.Rect(mx, 11, mw, 26)
                    pygame.draw.rect(self.surface, BG_PANEL, m_rect, border_radius=5)
                    pygame.draw.rect(self.surface, GOLD_ARCANE, m_rect, 1, border_radius=5)
                    self.surface.blit(m_surf, (mx + 8, m_rect.centery - m_surf.get_height() // 2))
                    right_cursor = mx - 10

        max_title_w = max(80, right_cursor - 20)
        self.surface.blit(
            title_surf,
            (18, 10),
            area=pygame.Rect(0, 0, min(title_surf.get_width(), max_title_w), title_surf.get_height()),
        )

    def _draw_footer_legend(self, fonts: dict[str, pygame.font.Font]) -> None:
        footer_h = 30
        bar = pygame.Surface((self.width, footer_h), pygame.SRCALPHA)
        pygame.draw.rect(bar, (10, 14, 28, 195), bar.get_rect())
        self.surface.blit(bar, (0, self.height - footer_h))
        y_pos = self.height - 24

        items: list[tuple[tuple[int, int, int], str]] = [
            (CYAN_GLOW, "Kurva f(x)"),
            (EMERALD_CONVERGE, "Zona Konvergensi"),
        ]
        gtype = self._result.visual_geometry.get("type") if self._result else None
        if gtype == "taylor":
            items.append((VIOLET_METHOD, "Taylor P_n"))
        elif gtype == "fourier":
            items.append((GOLD_ARCANE, "Harmonik S_N"))
        elif gtype in ("bisection", "newton", "derivative"):
            items.append((GOLD_ARCANE, "Garis / Braket"))
        elif gtype in ("rectangle", "trapezoid", "simpson"):
            items.append((AMBER_WARN if gtype == "rectangle" else EMERALD_CONVERGE, "Luas Blok"))
        elif gtype == "ode":
            items.append((AMBER_WARN, "Euler"))
            items.append((EMERALD_CONVERGE, "RK4"))
        elif gtype in ("gradient_descent", "simulated_annealing"):
            items.append((VIOLET_METHOD, "Jejak Optimasi"))

        cursor_x = 18
        for col, label in items:
            pygame.draw.circle(self.surface, col, (cursor_x + 5, y_pos + 8), 4)
            txt = fonts["tiny"].render(label, True, TEXT_SECONDARY)
            self.surface.blit(txt, (cursor_x + 14, y_pos))
            cursor_x += 24 + txt.get_width()

        if self._result is not None:
            metrics = [
                f"x_n={_format_num(self._result.next_x, 4)}",
                f"Galat={_format_num(self._result.current_error, 4)}",
            ]
            if self._result.block_area > 0.0:
                metrics.append(f"Blok={_format_num(self._result.block_area, 2)}")
            if "remaining_shield" in self._result.metadata:
                metrics.append(f"Perisai={_format_num(float(self._result.metadata['remaining_shield']), 1)}")
            if "temperature" in self._result.metadata:
                metrics.append(f"T={_format_num(float(self._result.metadata['temperature']), 2)}")
            metric_str = "  |  ".join(metrics)
            m_surf = fonts["mono_tiny"].render(metric_str, True, GOLD_ARCANE)
            self.surface.blit(m_surf, (self.width - m_surf.get_width() - 18, y_pos + 1))
