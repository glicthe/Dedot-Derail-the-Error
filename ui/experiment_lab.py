"""Overlay Lab Parameter [L] untuk eksperimen Konfigurasi A vs B di dalam game.

Memungkinkan pemain dan dosen memilih preset 1-klik per modul (Modul 2, 3, 5, 6,
7, 10) atau mengubah satu parameter pada satu waktu beserta RNG seed deterministik,
lalu langsung menerapkannya ke pertarungan aktif.
"""

from __future__ import annotations

import pygame

from config import (
    AMBER_WARN,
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
    GOLD_ARCANE,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from engine.combat.experiment_config import (
    EXPERIMENT_PRESETS,
    ExperimentConfig,
    get_experiment_preset,
)
from ui.assets import draw_arcane_panel, draw_ornate_button

_PRESET_ORDER: tuple[str, ...] = (
    "default",
    "m2_fourier_a",
    "m2_fourier_b",
    "m3_eps_a",
    "m3_eps_b",
    "m5_part_a",
    "m5_part_b",
    "m6_deriv_a",
    "m6_deriv_b",
    "m7_ode_a",
    "m7_ode_b",
    "m10_opt_a",
    "m10_opt_b",
)

_EPSILON_STEPS: tuple[float, ...] = (0.05, 0.01, 0.005, 0.001, 0.0005, 0.0001)


class ExperimentLabOverlay:
    """Modal interaktif untuk memilih & menguji konfigurasi parameter percobaan."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
        config: ExperimentConfig | None = None,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800
        self.visible: bool = False
        self.config: ExperimentConfig = config.clone() if config is not None else ExperimentConfig()
        self._draft: ExperimentConfig = self.config.clone()

        modal_w = 1040 if self._is_large else 920
        modal_h = 680 if self._is_large else 576
        self.modal_rect = pygame.Rect(
            screen_width // 2 - modal_w // 2,
            screen_height // 2 - modal_h // 2,
            modal_w,
            modal_h,
        )
        self.close_button_rect = pygame.Rect(
            self.modal_rect.right - 134, self.modal_rect.top + 16, 116, 34
        )
        self.apply_button_rect = pygame.Rect(
            self.modal_rect.right - 294, self.modal_rect.bottom - 56, 274, 42
        )
        self.reset_button_rect = pygame.Rect(
            self.modal_rect.left + 20, self.modal_rect.bottom - 56, 210, 42
        )

        self._preset_rects: dict[str, pygame.Rect] = {}
        self._stepper_rects: dict[tuple[str, int], pygame.Rect] = {}
        self._fonts: dict[str, pygame.font.Font] = {}
        self._build_layout()

    def _build_layout(self) -> None:
        """Menghitung tata letak tombol preset (kiri) dan kontrol parameter (kanan)."""
        m = self.modal_rect
        left_x = m.left + 20
        left_w = int(m.width * 0.45)
        top_y = m.top + 96

        # 13 tombol preset disusun 2 kolom rapi (default penuh di atas, lalu 6 pasang A/B)
        self._preset_rects.clear()
        btn_h = 34 if self._is_large else 28
        gap = 8 if self._is_large else 6
        self._preset_rects["default"] = pygame.Rect(left_x, top_y, left_w, btn_h)
        col_w = (left_w - 8) // 2
        y = top_y + btn_h + gap + 4
        pairs = _PRESET_ORDER[1:]
        for idx, pid in enumerate(pairs):
            row = idx // 2
            col = idx % 2
            rx = left_x + col * (col_w + 8)
            ry = y + row * (btn_h + gap)
            self._preset_rects[pid] = pygame.Rect(rx, ry, col_w, btn_h)

        # Panel kanan: 8 baris stepper parameter (ubah 1 parameter pada 1 waktu)
        right_x = left_x + left_w + 22
        right_w = m.right - right_x - 20
        self._param_rows = (
            ("fourier_harmonics", "M2: Harmonik Fourier (N)"),
            ("epsilon", "M3: Toleransi Galat (eps)"),
            ("initial_partition_n", "M5: Partisi Integrasi (n)"),
            ("derivative_h", "M6: Langkah Turunan (h)"),
            ("ode_euler_h", "M7: Langkah Euler PDB (h)"),
            ("initial_alpha", "M10: Learning Rate (alpha)"),
            ("sa_temperature", "M10: Temperatur SA (T_0)"),
            ("rng_seed", "RNG Seed (Deterministik)"),
        )
        self._stepper_rects.clear()
        row_h = 46 if self._is_large else 38
        row_gap = 7 if self._is_large else 5
        btn_sz = 32 if self._is_large else 28
        for idx, (field_key, _) in enumerate(self._param_rows):
            ry = top_y + idx * (row_h + row_gap)
            minus_r = pygame.Rect(right_x + right_w - btn_sz * 2 - 96, ry + (row_h - btn_sz) // 2, btn_sz, btn_sz)
            plus_r = pygame.Rect(right_x + right_w - btn_sz - 6, ry + (row_h - btn_sz) // 2, btn_sz, btn_sz)
            self._stepper_rects[(field_key, -1)] = minus_r
            self._stepper_rects[(field_key, 1)] = plus_r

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
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY, bold=True),
            }
        return self._fonts

    def open(self) -> None:
        """Membuka modal dan menyalin konfigurasi aktif ke draf."""
        self._draft = self.config.clone()
        self.visible = True

    def close(self) -> None:
        """Menutup modal tanpa mengubah konfigurasi aktif."""
        self.visible = False

    def toggle(self) -> bool:
        """Membalik status tampil modal Lab Parameter."""
        if self.visible:
            self.close()
        else:
            self.open()
        return self.visible

    def _adjust_param(self, field_key: str, direction: int) -> None:
        """Mengubah tepat 1 parameter numerik pada draf percobaan."""
        d = self._draft
        d.preset_id = "custom"
        d.preset_name = "Kustom (Manual)"
        if field_key == "fourier_harmonics":
            d.fourier_harmonics = max(1, min(8, d.fourier_harmonics + direction))
        elif field_key == "epsilon":
            # Cari indeks terdekat di _EPSILON_STEPS
            closest = min(range(len(_EPSILON_STEPS)), key=lambda i: abs(_EPSILON_STEPS[i] - d.epsilon))
            nxt = max(0, min(len(_EPSILON_STEPS) - 1, closest + direction))
            d.epsilon = _EPSILON_STEPS[nxt]
        elif field_key == "initial_partition_n":
            d.initial_partition_n = max(1, min(12, d.initial_partition_n + direction))
        elif field_key == "derivative_h":
            d.derivative_h = round(max(0.05, min(1.2, d.derivative_h + 0.1 * direction)), 2)
        elif field_key == "ode_euler_h":
            d.ode_euler_h = round(max(0.1, min(1.0, d.ode_euler_h + 0.1 * direction)), 2)
        elif field_key == "initial_alpha":
            d.initial_alpha = round(max(0.02, min(0.8, d.initial_alpha + 0.05 * direction)), 2)
        elif field_key == "sa_temperature":
            d.sa_temperature = round(max(1.0, min(30.0, d.sa_temperature + 2.0 * direction)), 1)
        elif field_key == "rng_seed":
            if d.rng_seed is None:
                d.rng_seed = 42
            elif direction < 0 and d.rng_seed <= 1:
                d.rng_seed = None
            else:
                d.rng_seed = max(1, d.rng_seed + direction * 10)

    def _format_value(self, field_key: str) -> str:
        d = self._draft
        if field_key == "fourier_harmonics":
            return f"N = {d.fourier_harmonics}"
        if field_key == "epsilon":
            return f"{d.epsilon:g}"
        if field_key == "initial_partition_n":
            par = "Gnp" if d.initial_partition_n % 2 == 0 else "Gnj"
            return f"{d.initial_partition_n} ({par})"
        if field_key == "derivative_h":
            return f"{d.derivative_h:.2f}"
        if field_key == "ode_euler_h":
            return f"{d.ode_euler_h:.2f}"
        if field_key == "initial_alpha":
            return f"{d.initial_alpha:.2f}"
        if field_key == "sa_temperature":
            return f"{d.sa_temperature:.1f}"
        if field_key == "rng_seed":
            return "Acak" if d.rng_seed is None else f"#{d.rng_seed}"
        return "-"

    def handle_event(self, event: pygame.event.Event) -> str:
        """Menangani hotkey [L] dan interaksi modal. Mengembalikan 'apply', 'consumed', atau ''."""
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_l:
                self.toggle()
                return "consumed"
            if self.visible and event.key == pygame.K_ESCAPE:
                self.close()
                return "consumed"

        if not self.visible:
            return ""

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            pos = event.pos
            if self.close_button_rect.collidepoint(pos) or not self.modal_rect.collidepoint(pos):
                self.close()
                return "consumed"
            if self.reset_button_rect.collidepoint(pos):
                self._draft = ExperimentConfig()
                return "consumed"
            if self.apply_button_rect.collidepoint(pos):
                self.config = self._draft.clone()
                self.visible = False
                return "apply"

            for pid, rect in self._preset_rects.items():
                if rect.collidepoint(pos):
                    self._draft = get_experiment_preset(pid)
                    return "consumed"

            for (field_key, direction), rect in self._stepper_rects.items():
                if rect.collidepoint(pos):
                    self._adjust_param(field_key, direction)
                    return "consumed"

            return "consumed"

        return ""

    def render(self, screen: pygame.Surface, mouse_pos: tuple[int, int]) -> None:
        """Merender modal Lab Parameter di lapisan paling atas."""
        if not self.visible:
            return
        fonts = self._get_fonts()
        dim = pygame.Surface(screen.get_size(), pygame.SRCALPHA)
        dim.fill((6, 9, 18, 195))
        screen.blit(dim, (0, 0))

        m = self.modal_rect
        draw_arcane_panel(
            screen,
            m,
            fill=(14, 20, 36),
            alpha=250,
            border=GOLD_ARCANE,
            accent=CYAN_GLOW,
            radius=12,
        )

        # Header
        screen.blit(
            fonts["heading"].render("LAB PARAMETER & PERCOBAAN (KONFIGURASI A vs B)", True, GOLD_ARCANE),
            (m.left + 22, m.top + 16),
        )
        screen.blit(
            fonts["tiny"].render(
                "Pilih preset A/B atau ubah 1 parameter untuk mengamati dampak langsung ke grafik & gameplay.",
                True,
                TEXT_SECONDARY,
            ),
            (m.left + 22, m.top + 48),
        )
        draw_ornate_button(
            screen,
            self.close_button_rect,
            "Tutup [L]",
            CRIMSON_DIVERGE,
            self.close_button_rect.collidepoint(mouse_pos),
            fonts["tiny"],
            radius=6,
        )

        # Sub-judul kolom
        left_x = m.left + 20
        left_w = int(m.width * 0.45)
        right_x = left_x + left_w + 22
        screen.blit(
            fonts["small"].render("Preset Konfigurasi A vs B (1-Klik)", True, CYAN_GLOW),
            (left_x, m.top + 72),
        )
        screen.blit(
            fonts["small"].render("Penyetelan Parameter Individu", True, VIOLET_METHOD),
            (right_x, m.top + 72),
        )

        # Tombol preset
        for pid in _PRESET_ORDER:
            rect = self._preset_rects[pid]
            preset = EXPERIMENT_PRESETS[pid]
            is_sel = self._draft.preset_id == pid
            is_hov = rect.collidepoint(mouse_pos)
            accent = GOLD_ARCANE if pid == "default" else (CYAN_GLOW if pid.endswith("_a") else AMBER_WARN)
            draw_ornate_button(
                screen,
                rect,
                preset.preset_name,
                accent,
                is_hov,
                fonts["tiny"],
                selected=is_sel,
                radius=6,
                diamonds=(pid == "default"),
            )

        # Deskripsi preset aktif di bawah kolom kiri (word-wrap 2 baris rapi)
        desc_rect = pygame.Rect(left_x, m.bottom - 138, left_w, 68)
        pygame.draw.rect(screen, BG_DEEP, desc_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, desc_rect, 1, border_radius=6)
        screen.blit(
            fonts["mono_tiny"].render(f"Aktif: {self._draft.preset_name}", True, GOLD_ARCANE),
            (desc_rect.left + 10, desc_rect.top + 7),
        )
        words = self._draft.description.split()
        d_lines: list[str] = []
        cur_ln = ""
        for w in words:
            cand = f"{cur_ln} {w}".strip()
            if fonts["tiny"].size(cand)[0] <= desc_rect.width - 20:
                cur_ln = cand
            else:
                if cur_ln:
                    d_lines.append(cur_ln)
                cur_ln = w
        if cur_ln:
            d_lines.append(cur_ln)
        for idx_l, d_ln in enumerate(d_lines[:2]):
            screen.blit(
                fonts["tiny"].render(d_ln, True, TEXT_SECONDARY),
                (desc_rect.left + 10, desc_rect.top + 28 + idx_l * 17),
            )

        # Baris stepper parameter di kanan
        right_w = m.right - right_x - 20
        top_y = m.top + 96
        row_h = 46 if self._is_large else 38
        row_gap = 7 if self._is_large else 5
        for idx, (field_key, label) in enumerate(self._param_rows):
            ry = top_y + idx * (row_h + row_gap)
            row_rect = pygame.Rect(right_x, ry, right_w, row_h)
            pygame.draw.rect(screen, BG_CARD, row_rect, border_radius=6)
            pygame.draw.rect(screen, BORDER_DEFAULT, row_rect, 1, border_radius=6)

            lbl_s = fonts["tiny"].render(label, True, TEXT_PRIMARY)
            screen.blit(lbl_s, (row_rect.left + 12, row_rect.centery - lbl_s.get_height() // 2))

            m_rect = self._stepper_rects[(field_key, -1)]
            p_rect = self._stepper_rects[(field_key, 1)]
            draw_ornate_button(
                screen, m_rect, "-", CYAN_GLOW, m_rect.collidepoint(mouse_pos), fonts["mono"], radius=5
            )
            draw_ornate_button(
                screen, p_rect, "+", GOLD_ARCANE, p_rect.collidepoint(mouse_pos), fonts["mono"], radius=5
            )

            val_s = fonts["mono_tiny"].render(self._format_value(field_key), True, EMERALD_CONVERGE)
            val_cx = (m_rect.right + p_rect.left) // 2
            screen.blit(val_s, (val_cx - val_s.get_width() // 2, row_rect.centery - val_s.get_height() // 2))

        # Footer tombol aksi
        draw_ornate_button(
            screen,
            self.reset_button_rect,
            "Reset ke Standar",
            TEXT_SECONDARY,
            self.reset_button_rect.collidepoint(mouse_pos),
            fonts["small"],
            radius=8,
        )
        draw_ornate_button(
            screen,
            self.apply_button_rect,
            "Terapkan & Ulang Duel",
            EMERALD_CONVERGE,
            self.apply_button_rect.collidepoint(mouse_pos),
            fonts["body"],
            radius=8,
        )
