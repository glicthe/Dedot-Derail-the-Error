"""Overlay Mode Akademik / Log Perhitungan real-time untuk demonstrasi dosen.

Menampilkan rumus aktif, nilai x_n, f(x_n), galat, status divergensi/guard,
tabel riwayat iterasi yang dapat digulir, serta log langkah perhitungan rinci.
"""

from __future__ import annotations

import math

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
from engine.combat.models import CombatState, NumericalResult


def _fmt(val: float | None, precision: int = 5) -> str:
    """Memformat bilangan float secara ringkas untuk tabel log akademik."""
    if val is None:
        return "-"
    if not math.isfinite(val):
        return "NaN" if math.isnan(val) else ("+Inf" if val > 0 else "-Inf")
    if abs(val) < 1e-12:
        return "0"
    if 0.0 < abs(val) < 1e-4 or abs(val) >= 1e5:
        return f"{val:.2e}"
    txt = f"{val:.{precision}f}".rstrip("0").rstrip(".")
    return "0" if txt == "-0" else txt


def _truncate(text: str, max_chars: int) -> str:
    """Memotong string panjang agar kolom tabel tetap sejajar."""
    if len(text) <= max_chars:
        return text
    return f"{text[: max(1, max_chars - 2)]}.."


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    """Memecah teks panjang agar muat di kotak log langkah."""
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


class AcademicModeOverlay:
    """Overlay transparan 'Mode Akademik / Log Perhitungan' (toggle Tab / F1 / Tombol)."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800
        self.visible: bool = False
        self.scroll_offset: int = 0

        if self._is_large:
            self.toggle_button_rect = pygame.Rect(screen_width - 236, 14, 218, 48)
            self.panel_rect = pygame.Rect(22, 88, screen_width - 426, 552)
            self.close_button_rect = pygame.Rect(
                self.panel_rect.right - 154, self.panel_rect.top + 12, 138, 30
            )
        else:
            self.toggle_button_rect = pygame.Rect(1086, 12, 178, 40)
            self.panel_rect = pygame.Rect(24, 74, 928, 426)
            self.close_button_rect = pygame.Rect(
                self.panel_rect.right - 128, self.panel_rect.top + 10, 114, 26
            )
        self._fonts: dict[str, pygame.font.Font] = {}

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        """Menginisialisasi font Pygame secara malas."""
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

    def toggle(self) -> bool:
        """Membalik status aktif Mode Akademik dan mengembalikan status terbarunya."""
        self.visible = not self.visible
        if self.visible:
            self.scroll_offset = 0
        return self.visible

    def handle_event(self, event: pygame.event.Event) -> bool:
        """Menangani tombol toggle, hotkey Tab/F1, dan gulir riwayat iterasi."""
        if event.type == pygame.KEYDOWN:
            if event.key in (pygame.K_TAB, pygame.K_F1):
                self.toggle()
                return True
            if self.visible:
                if event.key == pygame.K_UP:
                    self.scroll_offset += 1
                    return True
                if event.key == pygame.K_DOWN:
                    self.scroll_offset = max(0, self.scroll_offset - 1)
                    return True

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self.toggle_button_rect.collidepoint(event.pos):
                self.toggle()
                return True
            if self.visible and self.close_button_rect.collidepoint(event.pos):
                self.visible = False
                return True

        if event.type == pygame.MOUSEWHEEL and self.visible:
            self.scroll_offset = max(0, self.scroll_offset + int(event.y))
            return True

        return False

    def render(
        self,
        screen: pygame.Surface,
        state: CombatState,
        mouse_pos: tuple[int, int],
    ) -> None:
        """Merender tombol Mode Akademik di bilah atas serta overlay jika aktif."""
        fonts = self._get_fonts()
        self._draw_toggle_button(screen, mouse_pos, fonts)
        if not self.visible:
            return

        # Latar panel semi-transparan di atas MathCanvas
        panel_surf = pygame.Surface(self.panel_rect.size, pygame.SRCALPHA)
        panel_surf.fill((10, 15, 29, 238))
        screen.blit(panel_surf, self.panel_rect.topleft)
        pygame.draw.rect(screen, VIOLET_METHOD, self.panel_rect, 2, border_radius=8)

        p = self.panel_rect
        x = p.left + 16
        max_w = p.width - 32

        # 1. Header & Pil Status
        header_txt = "MODE AKADEMIK / LOG PERHITUNGAN REAL-TIME"
        screen.blit(fonts["heading"].render(header_txt, True, GOLD_ARCANE), (x, p.top + 10))
        formula_lbl = f"Fungsi Musuh: {state.enemy.formula_str}"
        screen.blit(
            fonts["mono_tiny"].render(formula_lbl, True, CYAN_GLOW),
            (x, p.top + (42 if self._is_large else 36)),
        )

        # Tombol Tutup di sudut kanan atas overlay
        close_hover = self.close_button_rect.collidepoint(mouse_pos)
        pygame.draw.rect(
            screen, BG_CARD_HOVER if close_hover else BG_CARD, self.close_button_rect, border_radius=5
        )
        pygame.draw.rect(screen, CRIMSON_DIVERGE, self.close_button_rect, 1, border_radius=5)
        c_surf = fonts["tiny"].render("Tutup [Tab/F1]", True, TEXT_PRIMARY if close_hover else CRIMSON_DIVERGE)
        screen.blit(
            c_surf,
            (
                self.close_button_rect.centerx - c_surf.get_width() // 2,
                self.close_button_rect.centery - c_surf.get_height() // 2,
            ),
        )

        # Pil status di sebelah tombol tutup
        status_txt, status_col = self._resolve_status_badge(state)
        st_surf = fonts["mono_tiny"].render(status_txt, True, status_col)
        st_h = 28 if self._is_large else 24
        st_rect = pygame.Rect(
            self.close_button_rect.left - st_surf.get_width() - 28,
            p.top + 12,
            st_surf.get_width() + 18,
            st_h,
        )
        pygame.draw.rect(screen, BG_DEEP, st_rect, border_radius=5)
        pygame.draw.rect(screen, status_col, st_rect, 1, border_radius=5)
        screen.blit(st_surf, (st_rect.left + 9, st_rect.centery - st_surf.get_height() // 2))

        # 2. Ringkasan Formula & Variabel Aktif
        sum_top = p.top + (68 if self._is_large else 58)
        sum_h = 104 if self._is_large else 84
        summary_rect = pygame.Rect(x, sum_top, max_w, sum_h)
        pygame.draw.rect(screen, BG_PANEL, summary_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, summary_rect, 1, border_radius=6)

        last = state.last_result
        if last is not None:
            screen.blit(
                fonts["body"].render(f"Metode Aktif: {last.method_name}", True, TEXT_PRIMARY),
                (summary_rect.left + 12, summary_rect.top + 8),
            )
            screen.blit(
                fonts["mono_tiny"].render(f"Rumus: {last.formula_display or '-'}", True, CYAN_GLOW),
                (summary_rect.left + 12, summary_rect.top + (34 if self._is_large else 30)),
            )
            var_line = (
                f"Iterasi: {state.iteration_count}  |  x_n: {_fmt(last.next_x)}  |  "
                f"Nilai/f(x): {_fmt(last.computed_value)}  |  Galat: {_fmt(state.current_error)} "
                f"(Target < {_fmt(state.epsilon, 3)})  |  Divergen: {'YA' if last.is_divergent else 'TIDAK'}"
            )
            screen.blit(
                fonts["mono_tiny"].render(var_line, True, TEXT_SECONDARY),
                (summary_rect.left + 12, summary_rect.top + (56 if self._is_large else 48)),
            )
            if last.guard_triggered:
                g_txt = _truncate(f"Guard Aktif: {last.guard_reason}", 120 if self._is_large else 105)
                screen.blit(
                    fonts["tiny"].render(g_txt, True, AMBER_WARN),
                    (summary_rect.left + 12, summary_rect.top + (78 if self._is_large else 65)),
                )
        else:
            screen.blit(
                fonts["small"].render(
                    "Belum ada iterasi yang dijalankan. Mainkan kartu di bawah untuk melihat perhitungan nyata!",
                    True,
                    TEXT_SECONDARY,
                ),
                (summary_rect.left + 14, summary_rect.top + (38 if self._is_large else 30)),
            )

        # 3. Tabel Riwayat Iterasi
        table_h = 204 if self._is_large else 152
        table_rect = pygame.Rect(x, summary_rect.bottom + 10, max_w, table_h)
        pygame.draw.rect(screen, BG_DEEP, table_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, table_rect, 1, border_radius=6)

        m_col_w = 38 if self._is_large else 30
        hdr_line = (
            f"{'Iter':>4} | {'Metode':<{m_col_w}} | {'x_n':>11} | {'Nilai/f(x)':>12} | "
            f"{'Galat':>11} | {'Status':<11}"
        )
        screen.blit(
            fonts["mono_tiny"].render(hdr_line, True, GOLD_ARCANE),
            (table_rect.left + 12, table_rect.top + 8),
        )
        pygame.draw.line(
            screen,
            BORDER_DEFAULT,
            (table_rect.left + 8, table_rect.top + 28),
            (table_rect.right - 8, table_rect.top + 28),
            1,
        )

        history = state.history_results
        max_rows = 7
        max_scroll = max(0, len(history) - max_rows)
        self.scroll_offset = min(self.scroll_offset, max_scroll)
        end_idx = len(history) - self.scroll_offset
        start_idx = max(0, end_idx - max_rows)

        if not history:
            screen.blit(
                fonts["tiny"].render("Riwayat iterasi masih kosong.", True, TEXT_MUTED),
                (table_rect.left + 14, table_rect.top + 42),
            )
        else:
            row_y = table_rect.top + 33
            row_step = 23 if self._is_large else 17
            for idx in range(start_idx, end_idx):
                item = history[idx]
                row_col, status_str = self._row_style(item)
                row_str = (
                    f"{idx + 1:>4} | {_truncate(item.method_name or '-', m_col_w):<{m_col_w}} | "
                    f"{_fmt(item.next_x, 4):>11} | {_fmt(item.computed_value, 4):>12} | "
                    f"{_fmt(item.current_error, 4):>11} | {status_str:<11}"
                )
                screen.blit(fonts["mono_tiny"].render(row_str, True, row_col), (table_rect.left + 12, row_y))
                row_y += row_step

        # 4. Jejak Langkah Rinci (steps_log)
        steps_top = table_rect.bottom + 10
        steps_h = max(86, p.bottom - steps_top - 34)
        steps_rect = pygame.Rect(x, steps_top, max_w, steps_h)
        pygame.draw.rect(screen, BG_PANEL, steps_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, steps_rect, 1, border_radius=6)
        screen.blit(
            fonts["tiny"].render("Detail Langkah Numerik Terakhir (steps_log):", True, VIOLET_METHOD),
            (steps_rect.left + 12, steps_rect.top + 8),
        )
        step_lines = last.steps_log[-4:] if (last is not None and last.steps_log) else [
            "Menunggu eksekusi kartu numerik pertama..."
        ]
        sy = steps_rect.top + (28 if self._is_large else 22)
        step_lh = 19 if self._is_large else 15
        for entry in step_lines:
            for wrapped in _wrap_text(entry, fonts["tiny"], max_w - 24)[:1]:
                if sy + step_lh > steps_rect.bottom - 4:
                    break
                col = CRIMSON_DIVERGE if "[GUARD]" in entry else TEXT_PRIMARY
                screen.blit(fonts["tiny"].render(wrapped, True, col), (steps_rect.left + 12, sy))
                sy += step_lh

        # 5. Footer
        footer_txt = (
            "[Tab / F1] Tutup  |  [Scroll / Panah Atas-Bawah] Gulir Riwayat  |  "
            "Kartu di bawah tetap aktif dimainkan secara langsung!"
        )
        screen.blit(fonts["tiny"].render(footer_txt, True, TEXT_MUTED), (x, p.bottom - 24))

    def _draw_toggle_button(
        self,
        screen: pygame.Surface,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender tombol permanen Mode Akademik di pojok kanan bilah atas."""
        hovered = self.toggle_button_rect.collidepoint(mouse_pos)
        if self.visible:
            border_col = GOLD_ARCANE
            fill_col = BG_CARD_HOVER
            txt_col = GOLD_ARCANE
        else:
            border_col = BORDER_ACTIVE if hovered else CYAN_GLOW
            fill_col = BG_CARD_HOVER if hovered else BG_CARD
            txt_col = TEXT_PRIMARY if hovered else CYAN_GLOW

        pygame.draw.rect(screen, fill_col, self.toggle_button_rect, border_radius=6)
        pygame.draw.rect(
            screen, border_col, self.toggle_button_rect, 2 if (self.visible or hovered) else 1, border_radius=6
        )

        dot_col = EMERALD_CONVERGE if self.visible else TEXT_MUTED
        pygame.draw.circle(
            screen, dot_col, (self.toggle_button_rect.left + 14, self.toggle_button_rect.centery), 4
        )
        lbl = fonts["small"].render("Mode Akademik [F1]", True, txt_col)
        screen.blit(
            lbl,
            (
                self.toggle_button_rect.left + 25,
                self.toggle_button_rect.centery - lbl.get_height() // 2,
            ),
        )

    @staticmethod
    def _resolve_status_badge(state: CombatState) -> tuple[str, tuple[int, int, int]]:
        """Menentukan teks dan warna pil status pada header overlay."""
        if state.is_victory:
            return ("KONVERGEN (MENANG)", EMERALD_CONVERGE)
        if state.last_result is not None:
            if state.last_result.is_divergent:
                return ("DIVERGENSI!", CRIMSON_DIVERGE)
            if state.last_result.guard_triggered:
                return ("GUARD AKTIF", AMBER_WARN)
            if state.last_result.is_converged:
                return ("KONVERGEN", EMERALD_CONVERGE)
        return ("AKTIF", CYAN_GLOW)

    @staticmethod
    def _row_style(item: NumericalResult) -> tuple[tuple[int, int, int], str]:
        """Menentukan warna dan label status untuk satu baris riwayat iterasi."""
        if item.is_divergent:
            return (CRIMSON_DIVERGE, "DIVERGEN")
        if item.guard_triggered:
            return (AMBER_WARN, "GUARD")
        if item.is_converged:
            return (EMERALD_CONVERGE, "KONVERGEN")
        return (TEXT_PRIMARY, "OK")
