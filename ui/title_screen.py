"""Layar utama sinematik (The Convergence Spire) dengan animasi grafik & aktor RPG.

Memadukan latar belakang observatorium gothic bergaya dark fantasy, animasi
superposisi Fourier, pita integrasi trapesium, garis singgung Newton-Raphson,
lingkaran astrolabe emas, siluet Hero vs Boss di sisi kiri/kanan, serta modal
Tentang Game (penjelasan permainan & 6 modul numerik).
"""

from __future__ import annotations

import math

import pygame

from config import (
    AXIS_COLOR,
    BG_CARD,
    BG_CARD_HOVER,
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
    FONT_SIZE_TITLE,
    GOLD_ARCANE,
    GRID_MAJOR,
    GRID_MINOR,
    PIXEL_CLAMP_MAX,
    PIXEL_CLAMP_MIN,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from data.enemies import get_enemy_by_id
from ui.actors import draw_enemy_actor, draw_hero_actor
from ui.assets import (
    blend_rgb,
    draw_arcane_panel,
    draw_ornate_button,
    draw_rune_ring,
)
from ui.backdrops import get_title_backdrop

_CORE_RULES: tuple[tuple[str, str, tuple[int, int, int]], ...] = (
    (
        "Konvergensi |Galat| < ε",
        "Kemenangan diraih dengan menurunkan galat di bawah toleransi ε (default 0.01).",
        EMERALD_CONVERGE,
    ),
    (
        "System Stability (80 HP)",
        "Berkurang akibat serangan musuh, Divergensi Newton, atau Pembagian Nol.",
        CRIMSON_DIVERGE,
    ),
    (
        "3 FLOPS / Giliran",
        "Metode presisi tinggi butuh FLOPS lebih besar; metode kasar menambah Status Galat.",
        GOLD_ARCANE,
    ),
)

_MODULE_SUMMARIES: tuple[tuple[str, str, tuple[int, int, int]], ...] = (
    (
        "Modul 2 — Deret Taylor & Fourier",
        "Kombo polinomial P_n(x) dan dekomposisi gelombang Fourier untuk memecah perisai.",
        CYAN_GLOW,
    ),
    (
        "Modul 3 — Persamaan Non-Linier",
        "Bisection tertutup (aman membelah 50%) vs Newton-Raphson cepat (waspada |f'(x)| < 0.05).",
        GOLD_ARCANE,
    ),
    (
        "Modul 5 — Integrasi Numerik",
        "Rectangle, Trapezoid, dan Simpson 1/3 (partisi n genap) untuk menghitung Block pertahanan.",
        EMERALD_CONVERGE,
    ),
    (
        "Modul 6 — Turunan Numerik",
        "Beda Maju, Mundur, dan Pusat untuk melihat kartu/niat musuh dan menggandakan serangan.",
        VIOLET_METHOD,
    ),
    (
        "Modul 7 — Persamaan Diferensial (ODE)",
        "Euler vs Runge-Kutta Orde 4 (RK4) untuk meredam pertumbuhan musuh dinamis.",
        CYAN_GLOW,
    ),
    (
        "Modul 10 — Optimasi (Boss Akhir)",
        "Gradient Descent dengan laju α dan Simulated Annealing untuk lolos dari Minimum Lokal.",
        CRIMSON_DIVERGE,
    ),
)


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        candidate = f"{current} {word}"
        if font.size(candidate)[0] <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


class AnimatedMathGraphBackground:
    """Latar belakang Menara Konvergensi + animasi grafik komputasi numerik 60 FPS."""

    _X_MIN: float = -6.2
    _X_MAX: float = 6.2
    _Y_MIN: float = -3.2
    _Y_MAX: float = 3.2

    def __init__(
        self,
        width: int = SCREEN_WIDTH,
        height: int = SCREEN_HEIGHT,
    ) -> None:
        self.width = max(320, int(width))
        self.height = max(240, int(height))
        self.time: float = 0.0
        self._trail: list[tuple[float, float]] = []

        self._backdrop_surface = self._build_backdrop_surface(self.width, self.height)
        self._fx_surface = pygame.Surface((self.width, self.height), pygame.SRCALPHA)

    @staticmethod
    def _build_backdrop_surface(width: int, height: int) -> pygame.Surface:
        return get_title_backdrop(width, height).copy()

    @staticmethod
    def _clamp_px(val: float) -> int:
        if not math.isfinite(val):
            return 0
        return max(PIXEL_CLAMP_MIN, min(PIXEL_CLAMP_MAX, int(round(val))))

    def _world_to_screen(self, wx: float, wy: float) -> tuple[int, int]:
        if not (math.isfinite(wx) and math.isfinite(wy)):
            return (self.width // 2, self.height // 2)
        u = (wx - self._X_MIN) / (self._X_MAX - self._X_MIN)
        v = (self._Y_MAX - wy) / (self._Y_MAX - self._Y_MIN)
        return (self._clamp_px(u * self.width), self._clamp_px(v * self.height))

    @staticmethod
    def _eval_harmonic_1(x: float, t: float) -> float:
        return 1.05 * math.sin(x - 0.85 * t)

    @staticmethod
    def _eval_harmonic_2(x: float, t: float) -> float:
        return 0.52 * math.sin(2.0 * x + 1.15 * t)

    @staticmethod
    def _eval_harmonic_3(x: float, t: float) -> float:
        return 0.30 * math.cos(3.0 * x - 0.75 * t)

    @classmethod
    def _eval_primary(cls, x: float, t: float) -> float:
        return (
            cls._eval_harmonic_1(x, t)
            + cls._eval_harmonic_2(x, t)
            + cls._eval_harmonic_3(x, t)
        )

    @classmethod
    def _eval_derivative(cls, x: float, t: float) -> float:
        h = 1e-4
        return (cls._eval_primary(x + h, t) - cls._eval_primary(x - h, t)) / (2.0 * h)

    def _current_probe_x(self) -> float:
        return 3.9 * math.sin(0.42 * self.time)

    def update(self, dt: float) -> None:
        if math.isfinite(dt) and dt > 0.0:
            self.time += min(dt, 0.1)

        probe_x = self._current_probe_x()
        probe_y = self._eval_primary(probe_x, self.time)
        if math.isfinite(probe_x) and math.isfinite(probe_y):
            self._trail.append((probe_x, probe_y))
            if len(self._trail) > 22:
                self._trail = self._trail[-22:]

    def get_live_metrics(self) -> dict[str, float]:
        x_n = self._current_probe_x()
        fx = self._eval_primary(x_n, self.time)
        dfx = self._eval_derivative(x_n, self.time)

        a = max(self._X_MIN, x_n - 1.4)
        b = min(self._X_MAX, x_n + 1.4)
        n = 10
        integral_area = 0.0
        if b > a:
            h = (b - a) / n
            inner_sum = sum(self._eval_primary(a + i * h, self.time) for i in range(1, n))
            integral_area = (h / 2.0) * (
                self._eval_primary(a, self.time)
                + 2.0 * inner_sum
                + self._eval_primary(b, self.time)
            )

        def _safe(val: float) -> float:
            return val if math.isfinite(val) else 0.0

        return {
            "time": _safe(self.time),
            "x_n": _safe(x_n),
            "f_x": _safe(fx),
            "df_x": _safe(dfx),
            "integral_area": _safe(integral_area),
        }

    def _draw_grid_and_axes(
        self,
        screen: pygame.Surface,
        fonts: dict[str, pygame.font.Font] | None,
    ) -> None:
        grid_layer = pygame.Surface((self.width, self.height), pygame.SRCALPHA)
        phase_shift = (0.14 * self.time) % 0.5
        gx = math.floor(self._X_MIN / 0.5) * 0.5 - phase_shift
        while gx <= self._X_MAX + 0.5:
            px, _ = self._world_to_screen(gx, 0.0)
            if 0 <= px <= self.width:
                is_major = abs((gx + phase_shift) - round(gx + phase_shift)) < 0.05
                pygame.draw.line(grid_layer, (*CYAN_GLOW, 26 if is_major else 12), (px, 0), (px, self.height), 1)
            gx += 0.5

        gy = math.floor(self._Y_MIN / 0.5) * 0.5
        while gy <= self._Y_MAX + 0.5:
            _, py = self._world_to_screen(0.0, gy)
            if 0 <= py <= self.height:
                is_major = abs(gy - round(gy)) < 0.05
                pygame.draw.line(grid_layer, (*CYAN_GLOW, 26 if is_major else 12), (0, py), (self.width, py), 1)
            gy += 0.5

        axis_x, axis_y = self._world_to_screen(0.0, 0.0)
        pygame.draw.line(grid_layer, (*AXIS_COLOR, 75), (0, axis_y), (self.width, axis_y), 1)
        pygame.draw.line(grid_layer, (*AXIS_COLOR, 75), (axis_x, 0), (axis_x, self.height), 1)
        screen.blit(grid_layer, (0, 0))

    def _draw_dashed_line(
        self,
        screen: pygame.Surface,
        color: tuple[int, int, int],
        p1: tuple[int, int],
        p2: tuple[int, int],
        dash_len: int = 7,
    ) -> None:
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        dist = math.hypot(dx, dy)
        if dist < 2.0 or not math.isfinite(dist):
            return
        steps = max(1, int(dist // (dash_len * 2)))
        for idx in range(steps):
            t0 = (idx * 2 * dash_len) / dist
            t1 = min(1.0, ((idx * 2 + 1) * dash_len) / dist)
            s = (self._clamp_px(p1[0] + dx * t0), self._clamp_px(p1[1] + dy * t0))
            e = (self._clamp_px(p1[0] + dx * t1), self._clamp_px(p1[1] + dy * t1))
            pygame.draw.line(screen, color, s, e, 1)

    def render(
        self,
        screen: pygame.Surface,
        fonts: dict[str, pygame.font.Font] | None = None,
    ) -> None:
        screen.blit(self._backdrop_surface, (0, 0))
        self._draw_grid_and_axes(screen, fonts)

        # Lingkaran astrolabe emas raksasa berputar lembut di tengah menara
        draw_rune_ring(
            screen,
            (self.width // 2, self.height // 2 - 20),
            min(self.width, self.height) // 2 - 48,
            self.time * 0.12,
            GOLD_ARCANE,
            alpha=52,
            ticks=24,
        )

        self._fx_surface.fill((0, 0, 0, 0))

        probe_x = self._current_probe_x()
        probe_y = self._eval_primary(probe_x, self.time)
        slope = self._eval_derivative(probe_x, self.time)

        # Pita integrasi trapesium bercahaya
        a = max(self._X_MIN, probe_x - 1.4)
        b = min(self._X_MAX, probe_x + 1.4)
        n_trap = 10
        if b > a:
            h = (b - a) / n_trap
            for i in range(n_trap):
                x0 = a + i * h
                x1 = x0 + h
                y0 = self._eval_primary(x0, self.time)
                y1 = self._eval_primary(x1, self.time)
                if not (math.isfinite(y0) and math.isfinite(y1)):
                    continue
                p_top0 = self._world_to_screen(x0, y0)
                p_top1 = self._world_to_screen(x1, y1)
                p_bot1 = self._world_to_screen(x1, 0.0)
                p_bot0 = self._world_to_screen(x0, 0.0)
                pygame.draw.polygon(self._fx_surface, (*EMERALD_CONVERGE, 38), [p_top0, p_top1, p_bot1, p_bot0])
                pygame.draw.line(self._fx_surface, (*EMERALD_CONVERGE, 95), p_bot0, p_top0, 1)

        # Kurva superposisi Fourier
        num_samples = 220
        step_x = (self._X_MAX - self._X_MIN) / (num_samples - 1)
        h1_pts, h2_pts, main_pts = [], [], []
        for idx in range(num_samples):
            wx = self._X_MIN + idx * step_x
            y1 = self._eval_harmonic_1(wx, self.time)
            y2 = self._eval_harmonic_2(wx, self.time)
            ym = y1 + y2 + self._eval_harmonic_3(wx, self.time)
            if math.isfinite(y1):
                h1_pts.append(self._world_to_screen(wx, y1))
            if math.isfinite(y2):
                h2_pts.append(self._world_to_screen(wx, y2))
            if math.isfinite(ym):
                main_pts.append(self._world_to_screen(wx, ym))

        if len(h1_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*VIOLET_METHOD, 72), False, h1_pts, 2)
        if len(h2_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*GOLD_ARCANE, 62), False, h2_pts, 2)
        if len(main_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*CYAN_GLOW, 48), False, main_pts, 9)
            pygame.draw.lines(self._fx_surface, (*CYAN_GLOW, 130), False, main_pts, 4)

        trail_len = len(self._trail)
        for idx, (tx_w, ty_w) in enumerate(self._trail):
            frac = (idx + 1) / max(1, trail_len)
            pt = self._world_to_screen(tx_w, ty_w)
            pygame.draw.circle(self._fx_surface, (*GOLD_ARCANE, max(18, int(175 * (frac**1.6)))), pt, max(2, int(2 + 5 * frac)))

        screen.blit(self._fx_surface, (0, 0))
        if len(main_pts) >= 2:
            pygame.draw.aalines(screen, CYAN_GLOW, False, main_pts)

        if math.isfinite(probe_y) and math.isfinite(slope):
            t_x0 = max(self._X_MIN, probe_x - 1.8)
            t_x1 = min(self._X_MAX, probe_x + 1.8)
            t_y0 = probe_y + slope * (t_x0 - probe_x)
            t_y1 = probe_y + slope * (t_x1 - probe_x)
            if math.isfinite(t_y0) and math.isfinite(t_y1):
                pygame.draw.line(screen, GOLD_ARCANE, self._world_to_screen(t_x0, t_y0), self._world_to_screen(t_x1, t_y1), 2)
            probe_px = self._world_to_screen(probe_x, probe_y)
            self._draw_dashed_line(screen, TEXT_MUTED, probe_px, self._world_to_screen(probe_x, 0.0))
            pygame.draw.circle(screen, GOLD_ARCANE, probe_px, 8)
            pygame.draw.circle(screen, TEXT_PRIMARY, probe_px, 4)


class TitleScreenUI:
    """Antarmuka layar menu utama bergaya Dark-Arcane RPG + Hero & Boss flanking."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800

        self.background = AnimatedMathGraphBackground(screen_width, screen_height)
        self.about_visible: bool = False
        self._selected_index: int = 0
        self._hovered_index: int | None = None
        self._fonts: dict[str, pygame.font.Font] = {}

        card_w = 576 if self._is_large else 490
        card_h = 548 if self._is_large else 470
        telemetry_h = 56 if self._is_large else 48
        card_y = max(24, (screen_height - telemetry_h - card_h) // 2)
        self.menu_card_rect = pygame.Rect(
            screen_width // 2 - card_w // 2,
            card_y,
            card_w,
            card_h,
        )

        btn_w = card_w - (88 if self._is_large else 72)
        btn_h = 74 if self._is_large else 64
        btn_gap = 18 if self._is_large else 14
        btn_x = self.menu_card_rect.centerx - btn_w // 2
        first_btn_y = self.menu_card_rect.top + (222 if self._is_large else 186)

        self.play_button_rect = pygame.Rect(btn_x, first_btn_y, btn_w, btn_h)
        self.about_button_rect = pygame.Rect(btn_x, first_btn_y + btn_h + btn_gap, btn_w, btn_h)
        self.exit_button_rect = pygame.Rect(btn_x, first_btn_y + 2 * (btn_h + btn_gap), btn_w, btn_h)
        self._button_rects = [self.play_button_rect, self.about_button_rect, self.exit_button_rect]

        self.telemetry_rect = pygame.Rect(0, screen_height - telemetry_h, screen_width, telemetry_h)

        modal_w = 960 if self._is_large else 820
        modal_h = 680 if self._is_large else 560
        self.about_modal_rect = pygame.Rect(
            screen_width // 2 - modal_w // 2,
            screen_height // 2 - modal_h // 2,
            modal_w,
            modal_h,
        )
        close_w = 132 if self._is_large else 118
        close_h = 36 if self._is_large else 32
        self.about_close_rect = pygame.Rect(
            self.about_modal_rect.right - close_w - 20,
            self.about_modal_rect.top + 16,
            close_w,
            close_h,
        )
        back_w = 220 if self._is_large else 190
        back_h = 40 if self._is_large else 34
        self._about_back_rect = pygame.Rect(
            self.about_modal_rect.right - back_w - 22,
            self.about_modal_rect.bottom - back_h - 14,
            back_w,
            back_h,
        )

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            hero_size = 46 if self._is_large else 36
            self._fonts = {
                "hero": pygame.font.SysFont(FONT_SANS, hero_size, bold=True),
                "title": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TITLE, bold=True),
                "heading": pygame.font.SysFont(FONT_SANS, FONT_SIZE_HEADING, bold=True),
                "body": pygame.font.SysFont(FONT_SANS, FONT_SIZE_BODY, bold=True),
                "small": pygame.font.SysFont(FONT_SANS, FONT_SIZE_SMALL),
                "tiny": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TINY),
                "mono": pygame.font.SysFont(FONT_MONO, FONT_SIZE_SMALL, bold=True),
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY),
            }
        return self._fonts

    def open_about(self) -> None:
        self.about_visible = True

    def close_about(self) -> None:
        self.about_visible = False

    def toggle_about(self) -> bool:
        self.about_visible = not self.about_visible
        return self.about_visible

    def update(self, mouse_pos: tuple[int, int], dt: float) -> None:
        self.background.update(dt)
        if self.about_visible:
            self._hovered_index = None
            return
        hovered: int | None = None
        for idx, rect in enumerate(self._button_rects):
            if rect.collidepoint(mouse_pos):
                hovered = idx
                self._selected_index = idx
                break
        self._hovered_index = hovered

    def _activate_index(self, idx: int) -> str:
        if idx == 0:
            return "play"
        if idx == 1:
            self.open_about()
            return ""
        if idx == 2:
            return "exit"
        return ""

    def handle_event(self, event: pygame.event.Event) -> str:
        if self.about_visible:
            if event.type == pygame.KEYDOWN and event.key in (
                pygame.K_ESCAPE,
                pygame.K_RETURN,
                pygame.K_SPACE,
                pygame.K_a,
            ):
                self.close_about()
                return ""
            if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
                if (
                    self.about_close_rect.collidepoint(event.pos)
                    or self._about_back_rect.collidepoint(event.pos)
                    or not self.about_modal_rect.collidepoint(event.pos)
                ):
                    self.close_about()
                return ""
            return ""

        if event.type == pygame.KEYDOWN:
            if event.key in (pygame.K_UP, pygame.K_w):
                self._selected_index = (self._selected_index - 1) % 3
                return ""
            if event.key in (pygame.K_DOWN, pygame.K_s):
                self._selected_index = (self._selected_index + 1) % 3
                return ""
            if event.key == pygame.K_1:
                self._selected_index = 0
                return "play"
            if event.key in (pygame.K_2, pygame.K_a):
                self._selected_index = 1
                self.open_about()
                return ""
            if event.key in (pygame.K_3, pygame.K_ESCAPE):
                self._selected_index = 2
                return "exit"
            if event.key in (pygame.K_RETURN, pygame.K_SPACE):
                return self._activate_index(self._selected_index)

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self.play_button_rect.collidepoint(event.pos):
                self._selected_index = 0
                return "play"
            if self.about_button_rect.collidepoint(event.pos):
                self._selected_index = 1
                self.open_about()
                return ""
            if self.exit_button_rect.collidepoint(event.pos):
                self._selected_index = 2
                return "exit"

        return ""

    def render(self, screen: pygame.Surface, mouse_pos: tuple[int, int]) -> None:
        fonts = self._get_fonts()
        self.background.render(screen, fonts)
        self._draw_flanking_characters(screen)
        self._draw_telemetry_bar(screen, fonts)
        self._draw_menu_card(screen, mouse_pos, fonts)
        if self.about_visible:
            self._draw_about_modal(screen, mouse_pos, fonts)

    def _draw_flanking_characters(self, screen: pygame.Surface) -> None:
        """Menampilkan Hero (kiri) & Boss Akhir (kanan) artikulasi prosedural hidup."""
        t = self.background.time
        left_cx = self.menu_card_rect.left // 2
        right_cx = self.menu_card_rect.right + (self.screen_width - self.menu_card_rect.right) // 2
        base_cy = self.screen_height // 2 + 12
        actor_scale = 1.55 if self._is_large else 1.15

        if left_cx > 120:
            draw_rune_ring(screen, (left_cx, base_cy), 145 if self._is_large else 108, t * 0.35, CYAN_GLOW, alpha=68, ticks=12)
            draw_hero_actor(screen, (left_cx, base_cy), actor_scale, t)

        if (self.screen_width - self.menu_card_rect.right) > 240:
            if not hasattr(self, "_boss_preview"):
                self._boss_preview = get_enemy_by_id("optimization_boss")
            draw_rune_ring(screen, (right_cx, base_cy - 10), 160 if self._is_large else 118, -t * 0.30, GOLD_ARCANE, alpha=78, ticks=16)
            draw_enemy_actor(screen, self._boss_preview, (right_cx, base_cy - 6), actor_scale, t)

    def _draw_menu_card(
        self,
        screen: pygame.Surface,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        c = self.menu_card_rect
        draw_arcane_panel(
            screen,
            c,
            fill=(12, 18, 34),
            alpha=226,
            border=GOLD_ARCANE,
            accent=CYAN_GLOW,
            radius=16,
            filigree=True,
        )

        # Lencana kategori
        badge_txt = "ARCANE GRIMOIRE  •  KOMPUTASI NUMERIK RPG"
        badge_surf = fonts["mono_tiny"].render(badge_txt, True, GOLD_ARCANE)
        badge_w = badge_surf.get_width() + 28
        badge_rect = pygame.Rect(c.centerx - badge_w // 2, c.top + 22, badge_w, 26)
        pygame.draw.rect(screen, BG_DEEP, badge_rect, border_radius=13)
        pygame.draw.rect(screen, GOLD_ARCANE, badge_rect, 1, border_radius=13)
        screen.blit(badge_surf, (badge_rect.centerx - badge_surf.get_width() // 2, badge_rect.centery - badge_surf.get_height() // 2))

        # Judul Utama berkilau emas-putih
        title_y = badge_rect.bottom + (16 if self._is_large else 12)
        glow_surf = fonts["hero"].render("SLAY THE ERROR", True, CYAN_GLOW)
        glow_surf.set_alpha(75)
        shadow_surf = fonts["hero"].render("SLAY THE ERROR", True, BG_DEEP)
        title_surf = fonts["hero"].render("SLAY THE ERROR", True, TEXT_PRIMARY)
        tx = c.centerx - title_surf.get_width() // 2
        screen.blit(glow_surf, (tx, title_y + 1))
        screen.blit(shadow_surf, (tx + 2, title_y + 3))
        screen.blit(title_surf, (tx, title_y))

        sub_surf = fonts["heading"].render("— NUMERICAL DESCENT —", True, GOLD_ARCANE)
        sub_y = title_y + title_surf.get_height() + 4
        screen.blit(sub_surf, (c.centerx - sub_surf.get_width() // 2, sub_y))

        tag_txt = "Taklukkan kurva fungsi & raih konvergensi menuju galat < ε"
        tag_surf = fonts["small" if self._is_large else "tiny"].render(tag_txt, True, TEXT_SECONDARY)
        screen.blit(tag_surf, (c.centerx - tag_surf.get_width() // 2, sub_y + sub_surf.get_height() + 8))

        pygame.draw.line(
            screen,
            blend_rgb(BORDER_DEFAULT, GOLD_ARCANE, 0.5),
            (c.left + 34, self.play_button_rect.top - 16),
            (c.right - 34, self.play_button_rect.top - 16),
            1,
        )

        buttons = (
            (self.play_button_rect, "MULAI EKSPEDISI", "Masuk ke Peta 5 Tahap Menuju Boss Optimasi", EMERALD_CONVERGE, "[1]"),
            (self.about_button_rect, "TENTANG GAME", "Panduan Permainan & 6 Modul Komputasi Numerik", GOLD_ARCANE, "[2]"),
            (self.exit_button_rect, "KELUAR", "Tutup Aplikasi", CRIMSON_DIVERGE, "[3]"),
        )

        for idx, (rect, title_lbl, desc_lbl, accent, hotkey_lbl) in enumerate(buttons):
            is_hovered = not self.about_visible and rect.collidepoint(mouse_pos)
            is_selected = not self.about_visible and self._selected_index == idx
            active = is_hovered or is_selected

            if active:
                g = pygame.Surface((rect.width + 14, rect.height + 14), pygame.SRCALPHA)
                pygame.draw.rect(g, (*accent, 52), g.get_rect(), border_radius=13)
                screen.blit(g, (rect.left - 7, rect.top - 7))

            fill = blend_rgb(BG_CARD_HOVER, accent, 0.22) if is_hovered else (blend_rgb(BG_CARD, accent, 0.14) if is_selected else BG_CARD)
            border = accent if active else BORDER_DEFAULT
            pygame.draw.rect(screen, fill, rect, border_radius=10)
            pygame.draw.rect(screen, border, rect, 2 if active else 1, border_radius=10)

            accent_bar = pygame.Rect(rect.left + 6, rect.top + 8, 5, rect.height - 16)
            pygame.draw.rect(screen, accent, accent_bar, border_radius=3)

            t_surf = fonts["body"].render(title_lbl, True, TEXT_PRIMARY if active else accent)
            d_surf = fonts["tiny"].render(desc_lbl, True, TEXT_SECONDARY if active else TEXT_MUTED)
            screen.blit(t_surf, (rect.left + 22, rect.top + (12 if self._is_large else 9)))
            screen.blit(d_surf, (rect.left + 22, rect.top + (40 if self._is_large else 34)))

            hk_surf = fonts["mono"].render(hotkey_lbl, True, accent if active else TEXT_MUTED)
            hk_box = pygame.Rect(rect.right - 54, rect.centery - 15, 40, 30)
            pygame.draw.rect(screen, BG_DEEP, hk_box, border_radius=6)
            pygame.draw.rect(screen, accent if active else BORDER_DEFAULT, hk_box, 1, border_radius=6)
            screen.blit(hk_surf, (hk_box.centerx - hk_surf.get_width() // 2, hk_box.centery - hk_surf.get_height() // 2))

    def _draw_telemetry_bar(
        self,
        screen: pygame.Surface,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        bar = self.telemetry_rect
        bar_surf = pygame.Surface((bar.width, bar.height), pygame.SRCALPHA)
        pygame.draw.rect(bar_surf, (10, 15, 28, 224), bar_surf.get_rect())
        screen.blit(bar_surf, bar.topleft)
        pygame.draw.line(screen, GOLD_ARCANE, (0, bar.top), (bar.right, bar.top), 1)

        m = self.background.get_live_metrics()
        telemetry_txt = (
            f"Simulasi Real-Time:  t={m['time']:.1f}s   "
            f"x_n={m['x_n']:+.2f}   "
            f"f(x_n)={m['f_x']:+.3f}   "
            f"f'(x_n)={m['df_x']:+.3f}   "
            f"∫f(x)dx={m['integral_area']:+.3f}"
        )
        t_surf = fonts["mono_tiny" if not self._is_large else "mono"].render(telemetry_txt, True, CYAN_GLOW)
        screen.blit(t_surf, (22, bar.centery - t_surf.get_height() // 2))

        nav_txt = "[↑/↓] Pilih   [Enter] Mulai   [A] Tentang   [F11] Layar Penuh   [Esc] Keluar"
        n_surf = fonts["tiny"].render(nav_txt, True, TEXT_SECONDARY)
        screen.blit(n_surf, (bar.right - n_surf.get_width() - 22, bar.centery - n_surf.get_height() // 2))

    def _draw_about_modal(
        self,
        screen: pygame.Surface,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        dim = pygame.Surface((self.screen_width, self.screen_height), pygame.SRCALPHA)
        dim.fill((6, 9, 18, 196))
        screen.blit(dim, (0, 0))

        m = self.about_modal_rect
        draw_arcane_panel(
            screen,
            m,
            fill=(14, 20, 36),
            alpha=250,
            border=GOLD_ARCANE,
            accent=CYAN_GLOW,
            radius=14,
        )

        header = fonts["heading"].render("TENTANG SLAY THE ERROR: NUMERICAL DESCENT", True, GOLD_ARCANE)
        screen.blit(header, (m.left + 22, m.top + 16))

        draw_ornate_button(
            screen,
            self.about_close_rect,
            "Tutup [Esc]",
            CRIMSON_DIVERGE,
            self.about_close_rect.collidepoint(mouse_pos),
            fonts["small"],
            radius=6,
        )

        div_y = m.top + 60
        pygame.draw.line(screen, BORDER_DEFAULT, (m.left + 20, div_y), (m.right - 20, div_y), 1)

        pad_x = 24
        inner_w = m.width - 2 * pad_x
        y = div_y + 12

        intro_title = fonts["body"].render("Apa Itu Slay the Error?", True, GOLD_ARCANE)
        screen.blit(intro_title, (m.left + pad_x, y))
        y += intro_title.get_height() + 4

        intro_text = (
            "Slay the Error: Numerical Descent adalah game RPG roguelike deck-builder bertema "
            "Komputasi Numerik terinspirasi Slay the Spire. Setiap musuh merupakan entitas fungsi "
            "matematika f(x) atau sistem PDB yang bertarung di atas Living Math Battlefield. "
            "Setiap kartu mengeksekusi algoritma numerik asli untuk menekan galat < ε dan membangun perisai."
        )
        line_font = fonts["small"] if self._is_large else fonts["tiny"]
        line_h = 21 if self._is_large else 18
        for line in _wrap_text(intro_text, line_font, inner_w):
            screen.blit(line_font.render(line, True, TEXT_PRIMARY), (m.left + pad_x, y))
            y += line_h

        y += 10
        col3_gap = 12
        col3_w = (inner_w - 2 * col3_gap) // 3
        rule_h = 82 if self._is_large else 70
        for idx, (r_title, r_desc, r_col) in enumerate(_CORE_RULES):
            rx = m.left + pad_x + idx * (col3_w + col3_gap)
            r_rect = pygame.Rect(rx, y, col3_w, rule_h)
            pygame.draw.rect(screen, BG_CARD, r_rect, border_radius=8)
            pygame.draw.rect(screen, r_col, r_rect, 1, border_radius=8)
            screen.blit(fonts["small" if self._is_large else "tiny"].render(r_title, True, r_col), (rx + 10, y + 8))
            ry = y + (32 if self._is_large else 27)
            for ln in _wrap_text(r_desc, fonts["tiny"], col3_w - 20)[:2]:
                screen.blit(fonts["tiny"].render(ln, True, TEXT_SECONDARY), (rx + 10, ry))
                ry += 17 if self._is_large else 15

        y += rule_h + 14
        mod_hdr = fonts["body"].render("6 Modul Komputasi Numerik dalam Kartu", True, CYAN_GLOW)
        screen.blit(mod_hdr, (m.left + pad_x, y))
        y += mod_hdr.get_height() + 8

        col2_gap = 14
        col2_w = (inner_w - col2_gap) // 2
        mod_h = 74 if self._is_large else 58
        mod_gap_y = 10 if self._is_large else 8
        for idx, (m_title, m_desc, m_col) in enumerate(_MODULE_SUMMARIES):
            row, col = idx // 2, idx % 2
            mx = m.left + pad_x + col * (col2_w + col2_gap)
            my = y + row * (mod_h + mod_gap_y)
            m_rect = pygame.Rect(mx, my, col2_w, mod_h)
            pygame.draw.rect(screen, BG_CARD, m_rect, border_radius=7)
            pygame.draw.rect(screen, BORDER_DEFAULT, m_rect, 1, border_radius=7)
            pygame.draw.rect(screen, m_col, pygame.Rect(mx + 4, my + 6, 4, mod_h - 12), border_radius=2)
            title_f = fonts["small"] if self._is_large else fonts["tiny"]
            screen.blit(title_f.render(m_title, True, m_col), (mx + 14, my + 6))
            dy = my + (28 if self._is_large else 23)
            for ln in _wrap_text(m_desc, fonts["tiny"], col2_w - 22)[:2]:
                screen.blit(fonts["tiny"].render(ln, True, TEXT_SECONDARY), (mx + 14, dy))
                dy += 17 if self._is_large else 15

        ctrl_txt = (
            "Kontrol: [I] Petunjuk  •  [F1/Tab] Mode Akademik  •  [L] Lab Parameter  •  "
            "[E] Akhiri Giliran  •  [S] Mute SFX  •  [F11] Layar Penuh"
        )
        ctrl_max_w = max(200, self._about_back_rect.left - (m.left + pad_x) - 16)
        ctrl_lines = _wrap_text(ctrl_txt, fonts["tiny"], ctrl_max_w)[:2]
        ctrl_h_each = 16 if not self._is_large else 18
        ctrl_start_y = self._about_back_rect.centery - (len(ctrl_lines) * ctrl_h_each) // 2
        for idx_c, ctrl_ln in enumerate(ctrl_lines):
            screen.blit(fonts["tiny"].render(ctrl_ln, True, TEXT_MUTED), (m.left + pad_x, ctrl_start_y + idx_c * ctrl_h_each))

        draw_ornate_button(
            screen,
            self._about_back_rect,
            "Kembali ke Menu",
            CYAN_GLOW,
            self._about_back_rect.collidepoint(mouse_pos),
            fonts["small"],
            radius=7,
        )
