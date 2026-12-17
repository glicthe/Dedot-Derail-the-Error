"""Layar utama (Title / Start Screen) dengan animasi grafik numerik real-time.

Menampilkan animasi superposisi Fourier, pita integrasi trapesium, garis singgung
Newton-Raphson, dan jejak komet pada grid blueprint 60 FPS, serta tombol Mulai
Bermain, Tentang Game (penjelasan game & 6 modul numerik), dan Keluar.
"""

from __future__ import annotations

import math

import pygame

from config import (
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
    AXIS_COLOR,
    PIXEL_CLAMP_MAX,
    PIXEL_CLAMP_MIN,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)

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
    """Memecah teks panjang menjadi beberapa baris sesuai batas lebar piksel."""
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


def _blend_rgb(
    base: tuple[int, int, int],
    accent: tuple[int, int, int],
    weight: float,
) -> tuple[int, int, int]:
    """Mencampurkan dua warna RGB secara linear dengan bobot [0.0, 1.0]."""
    w = max(0.0, min(1.0, weight))
    return (
        int(round(base[0] * (1.0 - w) + accent[0] * w)),
        int(round(base[1] * (1.0 - w) + accent[1] * w)),
        int(round(base[2] * (1.0 - w) + accent[2] * w)),
    )


class AnimatedMathGraphBackground:
    """Latar belakang animasi grafik komputasi numerik real-time pada 60 FPS."""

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
        """Menghasilkan cache permukaan latar belakang gradien dan pendaran blueprint."""
        surf = pygame.Surface((width, height))
        top_col = BG_DEEP
        mid_col = _blend_rgb(BG_DEEP, BG_PANEL, 0.55)
        for y in range(height):
            t = y / max(1, height - 1)
            wave_t = math.sin(math.pi * t)
            col = _blend_rgb(top_col, mid_col, 0.65 * wave_t)
            pygame.draw.line(surf, col, (0, y), (width, y))

        glow = pygame.Surface((width, height), pygame.SRCALPHA)
        pygame.draw.circle(
            glow,
            (*CYAN_GLOW, 16),
            (int(width * 0.22), int(height * 0.28)),
            int(min(width, height) * 0.36),
        )
        pygame.draw.circle(
            glow,
            (*VIOLET_METHOD, 16),
            (int(width * 0.80), int(height * 0.72)),
            int(min(width, height) * 0.40),
        )
        pygame.draw.circle(
            glow,
            (*CYAN_GLOW, 12),
            (width // 2, height // 2),
            int(min(width, height) * 0.48),
        )
        surf.blit(glow, (0, 0))
        return surf

    @staticmethod
    def _clamp_px(val: float) -> int:
        """Menjepit koordinat piksel ke rentang aman agar pygame.draw tidak error."""
        if not math.isfinite(val):
            return 0
        return max(PIXEL_CLAMP_MIN, min(PIXEL_CLAMP_MAX, int(round(val))))

    def _world_to_screen(self, wx: float, wy: float) -> tuple[int, int]:
        """Memproyeksikan koordinat matematika (wx, wy) ke koordinat piksel layar."""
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
        """Mengevaluasi gelombang superposisi Fourier aktif pada posisi x dan waktu t."""
        return (
            cls._eval_harmonic_1(x, t)
            + cls._eval_harmonic_2(x, t)
            + cls._eval_harmonic_3(x, t)
        )

    @classmethod
    def _eval_derivative(cls, x: float, t: float) -> float:
        """Menghitung turunan numerik beda pusat f'(x) untuk garis singgung Newton."""
        h = 1e-4
        return (cls._eval_primary(x + h, t) - cls._eval_primary(x - h, t)) / (2.0 * h)

    def _current_probe_x(self) -> float:
        """Mengembalikan absis x_n probe komet yang berosilasi halus."""
        return 3.9 * math.sin(0.42 * self.time)

    def update(self, dt: float) -> None:
        """Memajukan waktu animasi dan merekam jejak partikel komet."""
        if math.isfinite(dt) and dt > 0.0:
            self.time += min(dt, 0.1)

        probe_x = self._current_probe_x()
        probe_y = self._eval_primary(probe_x, self.time)
        if math.isfinite(probe_x) and math.isfinite(probe_y):
            self._trail.append((probe_x, probe_y))
            if len(self._trail) > 22:
                self._trail = self._trail[-22:]

    def get_live_metrics(self) -> dict[str, float]:
        """Menghitung metrik numerik langsung (x_n, f(x_n), f'(x_n), integral trapesium)."""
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
        """Merender grid Cartesian blueprint, sumbu koordinat, dan tick angka halus."""
        phase_shift = (0.14 * self.time) % 0.5
        start_x = math.floor(self._X_MIN / 0.5) * 0.5 - phase_shift
        gx = start_x
        while gx <= self._X_MAX + 0.5:
            px, _ = self._world_to_screen(gx, 0.0)
            if 0 <= px <= self.width:
                is_major = abs((gx + phase_shift) - round(gx + phase_shift)) < 0.05
                col = GRID_MAJOR if is_major else GRID_MINOR
                pygame.draw.line(screen, col, (px, 0), (px, self.height), 1)
            gx += 0.5

        gy = math.floor(self._Y_MIN / 0.5) * 0.5
        while gy <= self._Y_MAX + 0.5:
            _, py = self._world_to_screen(0.0, gy)
            if 0 <= py <= self.height:
                is_major = abs(gy - round(gy)) < 0.05
                col = GRID_MAJOR if is_major else GRID_MINOR
                pygame.draw.line(screen, col, (0, py), (self.width, py), 1)
            gy += 0.5

        # Sumbu X dan Y utama
        _, axis_y = self._world_to_screen(0.0, 0.0)
        axis_x, _ = self._world_to_screen(0.0, 0.0)
        pygame.draw.line(screen, AXIS_COLOR, (0, axis_y), (self.width, axis_y), 1)
        pygame.draw.line(screen, AXIS_COLOR, (axis_x, 0), (axis_x, self.height), 1)

        label_font = fonts.get("mono_tiny") if fonts else None
        for ix in range(-6, 7):
            tx, _ = self._world_to_screen(float(ix), 0.0)
            pygame.draw.line(screen, AXIS_COLOR, (tx, axis_y - 4), (tx, axis_y + 4), 1)
            if label_font is not None and ix != 0 and ix % 2 == 0 and 24 < tx < self.width - 24:
                lbl = label_font.render(str(ix), True, TEXT_MUTED)
                screen.blit(lbl, (tx - lbl.get_width() // 2, axis_y + 6))

        for iy in range(-3, 4):
            if iy == 0:
                continue
            _, ty = self._world_to_screen(0.0, float(iy))
            pygame.draw.line(screen, AXIS_COLOR, (axis_x - 4, ty), (axis_x + 4, ty), 1)
            if label_font is not None and 20 < ty < self.height - 70:
                lbl = label_font.render(str(iy), True, TEXT_MUTED)
                screen.blit(lbl, (axis_x + 8, ty - lbl.get_height() // 2))

    def _draw_dashed_line(
        self,
        screen: pygame.Surface,
        color: tuple[int, int, int],
        p1: tuple[int, int],
        p2: tuple[int, int],
        dash_len: int = 7,
    ) -> None:
        """Menggambar garis putus-putus secara aman di antara dua titik layar."""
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
        """Merender keempat lapisan animasi grafik matematika ke screen."""
        screen.blit(self._backdrop_surface, (0, 0))
        self._draw_grid_and_axes(screen, fonts)

        self._fx_surface.fill((0, 0, 0, 0))

        # Layer 1B: Sapuan scanner horizontal blueprint
        scan_y = int(((self.time * 95.0) % (self.height + 120)) - 60)
        for offset, alpha in ((-18, 8), (-8, 16), (0, 36), (6, 14)):
            sy = scan_y + offset
            if 0 <= sy < self.height:
                pygame.draw.line(self._fx_surface, (*CYAN_GLOW, alpha), (0, sy), (self.width, sy), 2)

        probe_x = self._current_probe_x()
        probe_y = self._eval_primary(probe_x, self.time)
        slope = self._eval_derivative(probe_x, self.time)

        # Layer 2: Pita integrasi numerik trapesium bergerak (10 partisi)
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
                poly = [p_top0, p_top1, p_bot1, p_bot0]
                pygame.draw.polygon(self._fx_surface, (*EMERALD_CONVERGE, 38), poly)
                pygame.draw.line(self._fx_surface, (*EMERALD_CONVERGE, 90), p_bot0, p_top0, 1)
                pygame.draw.line(self._fx_surface, (*EMERALD_CONVERGE, 105), p_top0, p_top1, 1)
            x_end_top = self._world_to_screen(b, self._eval_primary(b, self.time))
            x_end_bot = self._world_to_screen(b, 0.0)
            pygame.draw.line(self._fx_surface, (*EMERALD_CONVERGE, 90), x_end_bot, x_end_top, 1)

        # Layer 3: Gelombang harmonik Fourier & kurva superposisi utama dengan efek glow
        num_samples = 220
        step_x = (self._X_MAX - self._X_MIN) / (num_samples - 1)
        h1_pts: list[tuple[int, int]] = []
        h2_pts: list[tuple[int, int]] = []
        h3_pts: list[tuple[int, int]] = []
        main_pts: list[tuple[int, int]] = []

        for idx in range(num_samples):
            wx = self._X_MIN + idx * step_x
            y1 = self._eval_harmonic_1(wx, self.time)
            y2 = self._eval_harmonic_2(wx, self.time)
            y3 = self._eval_harmonic_3(wx, self.time)
            ym = y1 + y2 + y3
            if math.isfinite(y1):
                h1_pts.append(self._world_to_screen(wx, y1))
            if math.isfinite(y2):
                h2_pts.append(self._world_to_screen(wx, y2))
            if math.isfinite(y3):
                h3_pts.append(self._world_to_screen(wx, y3))
            if math.isfinite(ym):
                main_pts.append(self._world_to_screen(wx, ym))

        if len(h1_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*VIOLET_METHOD, 85), False, h1_pts, 2)
        if len(h2_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*GOLD_ARCANE, 65), False, h2_pts, 2)
        if len(h3_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*EMERALD_CONVERGE, 75), False, h3_pts, 1)

        if len(main_pts) >= 2:
            pygame.draw.lines(self._fx_surface, (*CYAN_GLOW, 45), False, main_pts, 8)
            pygame.draw.lines(self._fx_surface, (*CYAN_GLOW, 115), False, main_pts, 4)

        # Jejak komet partikel pada _fx_surface
        trail_len = len(self._trail)
        for idx, (tx_w, ty_w) in enumerate(self._trail):
            frac = (idx + 1) / max(1, trail_len)
            pt = self._world_to_screen(tx_w, ty_w)
            radius = max(2, int(round(2 + 5 * frac)))
            alpha = max(18, int(round(170 * (frac**1.6))))
            pygame.draw.circle(self._fx_surface, (*GOLD_ARCANE, alpha), pt, radius)

        # Titik simpul grid berpendar lembut
        for gx_node in (-4.0, -2.0, 0.0, 2.0, 4.0):
            for gy_node in (-2.0, 2.0):
                pulse = 0.5 + 0.5 * math.sin(self.time * 2.1 + gx_node + gy_node)
                np_pt = self._world_to_screen(gx_node, gy_node)
                pygame.draw.circle(
                    self._fx_surface,
                    (*CYAN_GLOW, int(35 + 55 * pulse)),
                    np_pt,
                    3,
                )

        screen.blit(self._fx_surface, (0, 0))

        # Inti kurva utama anti-aliased tajam di atas lapisan FX
        if len(main_pts) >= 2:
            pygame.draw.aalines(screen, CYAN_GLOW, False, main_pts)

        # Layer 4: Garis singgung Newton-Raphson, proyeksi akar, dan titik komet utama
        if math.isfinite(probe_y) and math.isfinite(slope):
            t_x0 = max(self._X_MIN, probe_x - 1.8)
            t_x1 = min(self._X_MAX, probe_x + 1.8)
            t_y0 = probe_y + slope * (t_x0 - probe_x)
            t_y1 = probe_y + slope * (t_x1 - probe_x)
            if math.isfinite(t_y0) and math.isfinite(t_y1):
                pygame.draw.line(
                    screen,
                    GOLD_ARCANE,
                    self._world_to_screen(t_x0, t_y0),
                    self._world_to_screen(t_x1, t_y1),
                    2,
                )

            probe_px = self._world_to_screen(probe_x, probe_y)
            axis_proj_px = self._world_to_screen(probe_x, 0.0)
            self._draw_dashed_line(screen, TEXT_MUTED, probe_px, axis_proj_px)

            # Proyeksi titik potong sumbu-X Newton: x_{n+1} = x_n - f(x_n)/f'(x_n)
            if abs(slope) >= 0.25:
                x_next = probe_x - probe_y / slope
                if math.isfinite(x_next) and self._X_MIN <= x_next <= self._X_MAX:
                    root_px = self._world_to_screen(x_next, 0.0)
                    ring_r = 7 + int(round(3 * math.sin(self.time * 4.5)))
                    pygame.draw.circle(screen, EMERALD_CONVERGE, root_px, ring_r, 2)
                    pygame.draw.circle(screen, EMERALD_CONVERGE, root_px, 3)

            pygame.draw.circle(screen, GOLD_ARCANE, probe_px, 8)
            pygame.draw.circle(screen, TEXT_PRIMARY, probe_px, 4)

            if fonts is not None:
                lbl_font = fonts.get("mono_tiny") or fonts.get("tiny")
                if lbl_font is not None:
                    coord_txt = f"x_n={probe_x:+.2f} | f(x)={probe_y:+.2f}"
                    coord_surf = lbl_font.render(coord_txt, True, GOLD_ARCANE)
                    lx = min(self.width - coord_surf.get_width() - 12, max(12, probe_px[0] + 14))
                    ly = max(12, min(self.height - 90, probe_px[1] - 24))
                    screen.blit(coord_surf, (lx, ly))


class TitleScreenUI:
    """Antarmuka layar menu utama (Play / About / Exit) dan modal Tentang Game."""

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

        # Panel tengah menu
        card_w = 560 if self._is_large else 490
        card_h = 540 if self._is_large else 470
        telemetry_h = 56 if self._is_large else 48
        card_y = max(24, (screen_height - telemetry_h - card_h) // 2)
        self.menu_card_rect = pygame.Rect(
            screen_width // 2 - card_w // 2,
            card_y,
            card_w,
            card_h,
        )

        # Tiga tombol utama tersusun vertikal
        btn_w = card_w - (88 if self._is_large else 72)
        btn_h = 74 if self._is_large else 64
        btn_gap = 18 if self._is_large else 14
        btn_x = self.menu_card_rect.centerx - btn_w // 2
        first_btn_y = self.menu_card_rect.top + (216 if self._is_large else 186)

        self.play_button_rect = pygame.Rect(btn_x, first_btn_y, btn_w, btn_h)
        self.about_button_rect = pygame.Rect(btn_x, first_btn_y + btn_h + btn_gap, btn_w, btn_h)
        self.exit_button_rect = pygame.Rect(
            btn_x,
            first_btn_y + 2 * (btn_h + btn_gap),
            btn_w,
            btn_h,
        )
        self._button_rects = [
            self.play_button_rect,
            self.about_button_rect,
            self.exit_button_rect,
        ]

        # Pita telemetri numerik langsung di bawah layar
        self.telemetry_rect = pygame.Rect(0, screen_height - telemetry_h, screen_width, telemetry_h)

        # Modal Tentang Game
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
        """Menginisialisasi font Pygame secara malas."""
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            hero_size = 44 if self._is_large else 36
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
        """Membuka modal penjelasan Tentang Game."""
        self.about_visible = True

    def close_about(self) -> None:
        """Menutup modal Tentang Game."""
        self.about_visible = False

    def toggle_about(self) -> bool:
        """Mengubah status tampil modal Tentang Game dan mengembalikan status barunya."""
        self.about_visible = not self.about_visible
        return self.about_visible

    def update(self, mouse_pos: tuple[int, int], dt: float) -> None:
        """Memperbarui animasi latar belakang dan sorotan tombol yang di-hover."""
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
        """Mengeksekusi aksi tombol menu berdasarkan indeks [0..2]."""
        if idx == 0:
            return "play"
        if idx == 1:
            self.open_about()
            return ""
        if idx == 2:
            return "exit"
        return ""

    def handle_event(self, event: pygame.event.Event) -> str:
        """Menangani event klik dan keyboard pada layar menu utama & modal Tentang."""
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
        """Merender animasi grafik, kartu menu utama, pita telemetri, & modal Tentang."""
        fonts = self._get_fonts()
        self.background.render(screen, fonts)
        self._draw_telemetry_bar(screen, fonts)
        self._draw_menu_card(screen, mouse_pos, fonts)
        if self.about_visible:
            self._draw_about_modal(screen, mouse_pos, fonts)

    def _draw_menu_card(
        self,
        screen: pygame.Surface,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender panel kaca tengah dengan judul game dan 3 tombol aksi utama."""
        c = self.menu_card_rect

        # Panel kaca gelap semi-transparan agar graf animasi di belakang tetap terlihat
        card_surf = pygame.Surface((c.width, c.height), pygame.SRCALPHA)
        pygame.draw.rect(card_surf, (*BG_PANEL, 212), card_surf.get_rect(), border_radius=14)
        pygame.draw.rect(card_surf, (*BORDER_DEFAULT, 230), card_surf.get_rect(), 1, border_radius=14)
        screen.blit(card_surf, c.topleft)

        # Aksen sudut arcane blueprint
        corner = 20
        for (px, py), (dx, dy) in (
            ((c.left, c.top), (1, 1)),
            ((c.right - 1, c.top), (-1, 1)),
            ((c.left, c.bottom - 1), (1, -1)),
            ((c.right - 1, c.bottom - 1), (-1, -1)),
        ):
            pygame.draw.line(screen, CYAN_GLOW, (px, py), (px + dx * corner, py), 2)
            pygame.draw.line(screen, CYAN_GLOW, (px, py), (px, py + dy * corner), 2)

        # Lencana kategori di bagian atas kartu
        badge_txt = "KOMPUTASI NUMERIK  •  ROGUELIKE DECK-BUILDER"
        badge_surf = fonts["mono_tiny"].render(badge_txt, True, CYAN_GLOW)
        badge_w = badge_surf.get_width() + 28
        badge_h = 26
        badge_rect = pygame.Rect(c.centerx - badge_w // 2, c.top + 22, badge_w, badge_h)
        pygame.draw.rect(screen, BG_CARD, badge_rect, border_radius=13)
        pygame.draw.rect(screen, BORDER_ACTIVE, badge_rect, 1, border_radius=13)
        screen.blit(
            badge_surf,
            (badge_rect.centerx - badge_surf.get_width() // 2, badge_rect.centery - badge_surf.get_height() // 2),
        )

        # Judul utama dengan efek bayangan tipis
        title_y = badge_rect.bottom + (16 if self._is_large else 12)
        shadow_surf = fonts["hero"].render("SLAY THE ERROR", True, BG_DEEP)
        title_surf = fonts["hero"].render("SLAY THE ERROR", True, TEXT_PRIMARY)
        screen.blit(shadow_surf, (c.centerx - shadow_surf.get_width() // 2 + 2, title_y + 2))
        screen.blit(title_surf, (c.centerx - title_surf.get_width() // 2, title_y))

        sub_surf = fonts["heading"].render("NUMERICAL DESCENT", True, GOLD_ARCANE)
        sub_y = title_y + title_surf.get_height() + 2
        screen.blit(sub_surf, (c.centerx - sub_surf.get_width() // 2, sub_y))

        tag_txt = "Taklukkan kurva fungsi & raih konvergensi menuju galat < ε"
        tag_surf = fonts["small" if self._is_large else "tiny"].render(tag_txt, True, TEXT_SECONDARY)
        screen.blit(tag_surf, (c.centerx - tag_surf.get_width() // 2, sub_y + sub_surf.get_height() + 8))

        pygame.draw.line(
            screen,
            BORDER_DEFAULT,
            (c.left + 32, self.play_button_rect.top - 16),
            (c.right - 32, self.play_button_rect.top - 16),
            1,
        )

        buttons = (
            (
                self.play_button_rect,
                "MULAI BERMAIN",
                "Masuk ke Peta Ekspedisi 5 Tahap",
                EMERALD_CONVERGE,
                "[1]",
            ),
            (
                self.about_button_rect,
                "TENTANG GAME",
                "Penjelasan Permainan & 6 Modul Numerik",
                GOLD_ARCANE,
                "[2]",
            ),
            (
                self.exit_button_rect,
                "KELUAR",
                "Tutup Aplikasi",
                CRIMSON_DIVERGE,
                "[3]",
            ),
        )

        for idx, (rect, title_lbl, desc_lbl, accent, hotkey_lbl) in enumerate(buttons):
            is_hovered = not self.about_visible and rect.collidepoint(mouse_pos)
            is_selected = not self.about_visible and self._selected_index == idx
            active = is_hovered or is_selected

            fill = BG_CARD_HOVER if is_hovered else (_blend_rgb(BG_CARD, accent, 0.14) if is_selected else BG_CARD)
            border = accent if active else BORDER_DEFAULT
            pygame.draw.rect(screen, fill, rect, border_radius=9)
            pygame.draw.rect(screen, border, rect, 2 if active else 1, border_radius=9)

            # Bar aksen kiri
            accent_bar = pygame.Rect(rect.left + 6, rect.top + 8, 5, rect.height - 16)
            pygame.draw.rect(screen, accent, accent_bar, border_radius=3)

            t_surf = fonts["body"].render(title_lbl, True, TEXT_PRIMARY if active else accent)
            d_surf = fonts["tiny"].render(desc_lbl, True, TEXT_SECONDARY if active else TEXT_MUTED)
            screen.blit(t_surf, (rect.left + 22, rect.top + (12 if self._is_large else 9)))
            screen.blit(d_surf, (rect.left + 22, rect.top + (40 if self._is_large else 34)))

            # Badge hotkey di sisi kanan tombol
            hk_surf = fonts["mono"].render(hotkey_lbl, True, accent if active else TEXT_MUTED)
            hk_box = pygame.Rect(rect.right - 52, rect.centery - 15, 38, 30)
            pygame.draw.rect(screen, BG_DEEP, hk_box, border_radius=6)
            pygame.draw.rect(screen, accent if active else BORDER_DEFAULT, hk_box, 1, border_radius=6)
            screen.blit(
                hk_surf,
                (hk_box.centerx - hk_surf.get_width() // 2, hk_box.centery - hk_surf.get_height() // 2),
            )

    def _draw_telemetry_bar(
        self,
        screen: pygame.Surface,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender pita telemetri numerik real-time di bagian bawah layar utama."""
        bar = self.telemetry_rect
        bar_surf = pygame.Surface((bar.width, bar.height), pygame.SRCALPHA)
        pygame.draw.rect(bar_surf, (*BG_PANEL, 215), bar_surf.get_rect())
        screen.blit(bar_surf, bar.topleft)
        pygame.draw.line(screen, BORDER_DEFAULT, (0, bar.top), (bar.right, bar.top), 1)

        m = self.background.get_live_metrics()
        telemetry_txt = (
            f"Simulasi Real-Time:  t={m['time']:.1f}s   "
            f"x_n={m['x_n']:+.2f}   "
            f"f(x_n)={m['f_x']:+.3f}   "
            f"f'(x_n)={m['df_x']:+.3f}   "
            f"∫f(x)dx={m['integral_area']:+.3f}"
        )
        t_surf = fonts["mono_tiny" if not self._is_large else "mono"].render(
            telemetry_txt, True, CYAN_GLOW
        )
        screen.blit(t_surf, (22, bar.centery - t_surf.get_height() // 2))

        nav_txt = "[↑/↓] Pilih   [Enter] Konfirmasi   [A] Tentang   [Esc] Keluar"
        n_surf = fonts["tiny"].render(nav_txt, True, TEXT_SECONDARY)
        screen.blit(
            n_surf,
            (bar.right - n_surf.get_width() - 22, bar.centery - n_surf.get_height() // 2),
        )

    def _draw_about_modal(
        self,
        screen: pygame.Surface,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender modal penjelasan permainan, aturan inti, & 6 modul komputasi numerik."""
        dim = pygame.Surface((self.screen_width, self.screen_height), pygame.SRCALPHA)
        dim.fill((6, 9, 18, 188))
        screen.blit(dim, (0, 0))

        m = self.about_modal_rect
        pygame.draw.rect(screen, BG_PANEL, m, border_radius=12)
        pygame.draw.rect(screen, BORDER_ACTIVE, m, 2, border_radius=12)

        # Header modal
        header = fonts["heading"].render(
            "TENTANG SLAY THE ERROR: NUMERICAL DESCENT",
            True,
            CYAN_GLOW,
        )
        screen.blit(header, (m.left + 22, m.top + 16))

        close_hover = self.about_close_rect.collidepoint(mouse_pos)
        pygame.draw.rect(
            screen,
            BG_CARD_HOVER if close_hover else BG_CARD,
            self.about_close_rect,
            border_radius=6,
        )
        pygame.draw.rect(screen, CRIMSON_DIVERGE, self.about_close_rect, 1, border_radius=6)
        close_lbl = fonts["small"].render("Tutup [Esc]", True, TEXT_PRIMARY)
        screen.blit(
            close_lbl,
            (
                self.about_close_rect.centerx - close_lbl.get_width() // 2,
                self.about_close_rect.centery - close_lbl.get_height() // 2,
            ),
        )

        div_y = m.top + 60
        pygame.draw.line(screen, BORDER_DEFAULT, (m.left + 20, div_y), (m.right - 20, div_y), 1)

        pad_x = 24
        inner_w = m.width - 2 * pad_x
        y = div_y + 12

        # Seksi 1: Apa yang dilakukan game ini
        intro_title = fonts["body"].render("Apa Itu Slay the Error?", True, GOLD_ARCANE)
        screen.blit(intro_title, (m.left + pad_x, y))
        y += intro_title.get_height() + 4

        intro_text = (
            "Slay the Error: Numerical Descent adalah game roguelike deck-builder bertema "
            "Komputasi Numerik. Setiap musuh merupakan fungsi matematika f(x) atau sistem "
            "persamaan diferensial yang digambar langsung pada grafik 2D. Setiap kartu yang "
            "Anda mainkan mengeksekusi algoritma numerik asli untuk memperkecil galat hingga "
            "mencapai konvergensi (|Galat| < ε) serta membangun perisai pertahanan."
        )
        line_font = fonts["small"] if self._is_large else fonts["tiny"]
        line_h = 21 if self._is_large else 18
        for line in _wrap_text(intro_text, line_font, inner_w):
            surf = line_font.render(line, True, TEXT_PRIMARY)
            screen.blit(surf, (m.left + pad_x, y))
            y += line_h

        y += 10

        # Seksi 2: 3 Aturan Inti (grid 3 kolom ringkas)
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

        # Seksi 3: 6 Modul Komputasi Numerik (grid 2 kolom x 3 baris)
        mod_hdr = fonts["body"].render("6 Modul Komputasi Numerik dalam Kartu", True, CYAN_GLOW)
        screen.blit(mod_hdr, (m.left + pad_x, y))
        y += mod_hdr.get_height() + 8

        col2_gap = 14
        col2_w = (inner_w - col2_gap) // 2
        mod_h = 74 if self._is_large else 58
        mod_gap_y = 10 if self._is_large else 8
        for idx, (m_title, m_desc, m_col) in enumerate(_MODULE_SUMMARIES):
            row = idx // 2
            col = idx % 2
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

        # Footer: Kontrol cepat + tombol Kembali ke Menu
        ctrl_txt = (
            "Kontrol: [I] Petunjuk Kartu  •  [F1/Tab] Mode Akademik  •  "
            "[E] Akhiri Giliran  •  Peta 5 Tahap menuju Boss"
        )
        ctrl_max_w = max(200, self._about_back_rect.left - (m.left + pad_x) - 16)
        ctrl_lines = _wrap_text(ctrl_txt, fonts["tiny"], ctrl_max_w)[:2]
        ctrl_h_each = 16 if not self._is_large else 18
        ctrl_start_y = self._about_back_rect.centery - (len(ctrl_lines) * ctrl_h_each) // 2
        for idx_c, ctrl_ln in enumerate(ctrl_lines):
            ctrl_surf = fonts["tiny"].render(ctrl_ln, True, TEXT_MUTED)
            screen.blit(ctrl_surf, (m.left + pad_x, ctrl_start_y + idx_c * ctrl_h_each))

        back_hover = self._about_back_rect.collidepoint(mouse_pos)
        pygame.draw.rect(
            screen,
            BG_CARD_HOVER if back_hover else BG_CARD,
            self._about_back_rect,
            border_radius=7,
        )
        pygame.draw.rect(screen, CYAN_GLOW, self._about_back_rect, 1, border_radius=7)
        back_lbl = fonts["small"].render("Kembali ke Menu", True, TEXT_PRIMARY)
        screen.blit(
            back_lbl,
            (
                self._about_back_rect.centerx - back_lbl.get_width() // 2,
                self._about_back_rect.centery - back_lbl.get_height() // 2,
            ),
        )
