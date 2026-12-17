"""Pop-up petunjuk strategi dan rekomendasi kartu (dibuka via tombol [I] / HUD)."""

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
from engine.combat.hint_advisor import generate_combat_hint
from engine.combat.models import CombatState

_PRIORITY_COLORS: dict[str, tuple[int, int, int]] = {
    "PRIORITAS": GOLD_ARCANE,
    "BERTAHAN": EMERALD_CONVERGE,
    "MODIFIER": VIOLET_METHOD,
    "DISARANKAN": CYAN_GLOW,
}


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    """Memecah teks panjang menjadi baris-baris yang muat di dalam modal."""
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


class HintPopupOverlay:
    """Modal pop-up interaktif berisi analisis musuh, kartu disarankan, dan kombo."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800
        self.visible: bool = False

        modal_w = 920 if self._is_large else 760
        modal_h = 640 if self._is_large else 515
        self.modal_rect = pygame.Rect(
            screen_width // 2 - modal_w // 2,
            screen_height // 2 - modal_h // 2,
            modal_w,
            modal_h,
        )
        close_w = 122 if self._is_large else 104
        close_h = 34 if self._is_large else 28
        self.close_button_rect = pygame.Rect(
            self.modal_rect.right - close_w - 18,
            self.modal_rect.top + 14,
            close_w,
            close_h,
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
        """Membuka atau menutup pop-up petunjuk dan mengembalikan status barunya."""
        self.visible = not self.visible
        return self.visible

    def open(self) -> None:
        """Membuka pop-up petunjuk."""
        self.visible = True

    def close(self) -> None:
        """Menutup pop-up petunjuk."""
        self.visible = False

    def handle_event(self, event: pygame.event.Event) -> bool:
        """Menangani tombol [I], tombol tutup, dan klik di luar modal saat terbuka."""
        if event.type == pygame.KEYDOWN and event.key == pygame.K_i:
            self.toggle()
            return True

        if not self.visible:
            return False

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self.close_button_rect.collidepoint(event.pos) or not self.modal_rect.collidepoint(
                event.pos
            ):
                self.visible = False
            return True

        return False

    def render(
        self,
        screen: pygame.Surface,
        state: CombatState,
        mouse_pos: tuple[int, int],
    ) -> None:
        """Merender pop-up rekomendasi kartu dan kombinasi serangan di atas layar."""
        if not self.visible:
            return

        fonts = self._get_fonts()
        hint = generate_combat_hint(state)

        # Lapisan redup di belakang modal
        dim = pygame.Surface((self.screen_width, self.screen_height), pygame.SRCALPHA)
        dim.fill((8, 12, 22, 185))
        screen.blit(dim, (0, 0))

        m = self.modal_rect
        pygame.draw.rect(screen, BG_PANEL, m, border_radius=12)
        pygame.draw.rect(screen, GOLD_ARCANE, m, 2, border_radius=12)
        self._draw_corner_accents(screen, m)

        x = m.left + 22
        max_w = m.width - 44

        # 1. Header
        title_surf = fonts["heading"].render(
            "[ i ] PETUNJUK STRATEGI & REKOMENDASI KARTU", True, GOLD_ARCANE
        )
        screen.blit(title_surf, (x, m.top + 14))
        sub_txt = f"{state.enemy.name}  |  {state.enemy.formula_str}"
        screen.blit(fonts["mono_tiny"].render(sub_txt, True, CYAN_GLOW), (x, m.top + 44))

        close_hover = self.close_button_rect.collidepoint(mouse_pos)
        pygame.draw.rect(
            screen, BG_CARD_HOVER if close_hover else BG_CARD, self.close_button_rect, border_radius=6
        )
        pygame.draw.rect(screen, CRIMSON_DIVERGE, self.close_button_rect, 1, border_radius=6)
        c_surf = fonts["small"].render(
            "Tutup [I]", True, TEXT_PRIMARY if close_hover else CRIMSON_DIVERGE
        )
        screen.blit(
            c_surf,
            (
                self.close_button_rect.centerx - c_surf.get_width() // 2,
                self.close_button_rect.centery - c_surf.get_height() // 2,
            ),
        )

        # 2. Analisis & Peringatan Kondisi Saat Ini
        sec_y = m.top + (74 if self._is_large else 68)
        line_h = 20 if self._is_large else 17
        analysis_lines = _wrap_text(hint.enemy_analysis, fonts["small"], max_w - 24)[:2]
        warn_lines: list[tuple[str, tuple[int, int, int]]] = []
        for warn in hint.live_warnings[:2]:
            col = CRIMSON_DIVERGE if ("BAHAYA" in warn or "FLOPS" in warn) else AMBER_WARN
            for wline in _wrap_text(f"! {warn}", fonts["tiny"], max_w - 24)[:2]:
                warn_lines.append((wline, col))

        box1_h = 18 + len(analysis_lines) * (line_h + 2) + len(warn_lines) * line_h
        box1_rect = pygame.Rect(x, sec_y, max_w, max(64, box1_h))
        pygame.draw.rect(screen, BG_DEEP, box1_rect, border_radius=8)
        pygame.draw.rect(
            screen,
            AMBER_WARN if warn_lines else BORDER_DEFAULT,
            box1_rect,
            1,
            border_radius=8,
        )
        cy = box1_rect.top + 8
        for line in analysis_lines:
            screen.blit(fonts["small"].render(line, True, TEXT_PRIMARY), (box1_rect.left + 12, cy))
            cy += line_h + 2
        for wline, wcol in warn_lines:
            screen.blit(fonts["tiny"].render(wline, True, wcol), (box1_rect.left + 12, cy))
            cy += line_h

        # 3. Kartu Disarankan di Tangan Sekarang
        cards_title_y = box1_rect.bottom + (14 if self._is_large else 10)
        screen.blit(
            fonts["body"].render("Kartu Disarankan di Tangan Sekarang:", True, EMERALD_CONVERGE),
            (x, cards_title_y),
        )
        cy = cards_title_y + (28 if self._is_large else 24)
        card_row_h = 56 if self._is_large else 46

        if not hint.recommended_cards:
            empty_rect = pygame.Rect(x, cy, max_w, 46)
            pygame.draw.rect(screen, BG_CARD, empty_rect, border_radius=6)
            pygame.draw.rect(screen, BORDER_DEFAULT, empty_rect, 1, border_radius=6)
            screen.blit(
                fonts["small"].render(
                    "Tidak ada kartu yang cukup FLOPS di tangan. Tekan [E] untuk giliran berikutnya.",
                    True,
                    TEXT_SECONDARY,
                ),
                (empty_rect.left + 12, empty_rect.top + 13),
            )
            cy = empty_rect.bottom + 8
        else:
            for item in hint.recommended_cards:
                row_rect = pygame.Rect(x, cy, max_w, card_row_h)
                pcol = _PRIORITY_COLORS.get(item.priority_label, CYAN_GLOW)
                pygame.draw.rect(screen, BG_CARD, row_rect, border_radius=7)
                pygame.draw.rect(screen, pcol, row_rect, 1, border_radius=7)

                name_txt = f"[{item.hand_index + 1}] {item.card_name}  ({item.flops_cost} FLOPS)"
                screen.blit(
                    fonts["body"].render(name_txt, True, TEXT_PRIMARY),
                    (row_rect.left + 12, row_rect.top + 6),
                )

                badge_surf = fonts["mono_tiny"].render(item.priority_label, True, pcol)
                bw = badge_surf.get_width() + 16
                b_rect = pygame.Rect(row_rect.right - bw - 10, row_rect.top + 6, bw, 22)
                pygame.draw.rect(screen, BG_DEEP, b_rect, border_radius=5)
                pygame.draw.rect(screen, pcol, b_rect, 1, border_radius=5)
                screen.blit(
                    badge_surf,
                    (b_rect.centerx - badge_surf.get_width() // 2, b_rect.centery - badge_surf.get_height() // 2),
                )

                reason_lines = _wrap_text(item.reason, fonts["tiny"], max_w - 28)[:1]
                if reason_lines:
                    screen.blit(
                        fonts["tiny"].render(reason_lines[0], True, TEXT_SECONDARY),
                        (row_rect.left + 12, row_rect.top + (30 if self._is_large else 25)),
                    )
                cy += card_row_h + (8 if self._is_large else 6)

        # 4. Kombinasi Kartu (Kombo Efektif)
        combo_title_y = cy + (6 if self._is_large else 4)
        screen.blit(
            fonts["body"].render("Kombinasi Kartu (Kombo Efektif):", True, CYAN_GLOW),
            (x, combo_title_y),
        )
        combo_y = combo_title_y + (28 if self._is_large else 24)
        max_bottom = m.bottom - 36
        for idx, combo in enumerate(hint.recommended_combos[:3]):
            c_lines = _wrap_text(f"{idx + 1}. {combo}", fonts["tiny"], max_w - 24)[:2]
            c_h = len(c_lines) * line_h + 12
            if combo_y + c_h > max_bottom:
                break
            c_rect = pygame.Rect(x, combo_y, max_w, c_h)
            pygame.draw.rect(screen, BG_DEEP, c_rect, border_radius=6)
            pygame.draw.rect(screen, BORDER_DEFAULT, c_rect, 1, border_radius=6)
            for l_idx, line in enumerate(c_lines):
                col = GOLD_ARCANE if l_idx == 0 else TEXT_SECONDARY
                screen.blit(
                    fonts["tiny"].render(line, True, col),
                    (c_rect.left + 12, c_rect.top + 6 + l_idx * line_h),
                )
            combo_y += c_h + 6

        # 5. Footer
        footer = fonts["tiny"].render(
            "Tekan [I] atau klik di luar kotak untuk menutup petunjuk dan lanjut bermain.",
            True,
            TEXT_MUTED,
        )
        screen.blit(footer, (m.centerx - footer.get_width() // 2, m.bottom - 26))

    @staticmethod
    def _draw_corner_accents(screen: pygame.Surface, rect: pygame.Rect) -> None:
        """Menggambar aksen sudut sci-fi pada bingkai pop-up."""
        clen = 14
        corners = [
            ((rect.left, rect.top + clen), (rect.left, rect.top), (rect.left + clen, rect.top)),
            ((rect.right - clen, rect.top), (rect.right, rect.top), (rect.right, rect.top + clen)),
            ((rect.left, rect.bottom - clen), (rect.left, rect.bottom), (rect.left + clen, rect.bottom)),
            ((rect.right - clen, rect.bottom), (rect.right, rect.bottom), (rect.right, rect.bottom - clen)),
        ]
        for pts in corners:
            pygame.draw.lines(screen, BORDER_ACTIVE, False, list(pts), 2)
