"""Komponen antarmuka tangan kartu interaktif berbasis Pygame.

Menampilkan kartu di tangan pemain dengan tata letak otomatis, badge biaya
FLOPS, kode modul, animasi hover 60 FPS, serta tooltip dalam Bahasa Indonesia.
"""

from __future__ import annotations

import pygame

from config import (
    AMBER_WARN,
    BG_CARD,
    BG_CARD_HOVER,
    BG_DEEP,
    BG_PANEL,
    BORDER_DEFAULT,
    CRIMSON_DIVERGE,
    CYAN_GLOW,
    EMERALD_CONVERGE,
    FONT_MONO,
    FONT_SANS,
    FONT_SIZE_BODY,
    FONT_SIZE_SMALL,
    FONT_SIZE_TINY,
    GOLD_ARCANE,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from engine.combat.models import Card, CardType, CombatState, NumericalModule

_TYPE_COLORS: dict[CardType, tuple[int, int, int]] = {
    CardType.ATTACK: CYAN_GLOW,
    CardType.SKILL: EMERALD_CONVERGE,
    CardType.MODIFIER: VIOLET_METHOD,
    CardType.STATUS: CRIMSON_DIVERGE,
}

_TYPE_LABELS: dict[CardType, str] = {
    CardType.ATTACK: "Serangan",
    CardType.SKILL: "Keahlian",
    CardType.MODIFIER: "Modifier",
    CardType.STATUS: "Status",
}

_MODULE_TAGS: dict[NumericalModule, str] = {
    NumericalModule.MOD2_TAYLOR_FOURIER: "M2",
    NumericalModule.MOD3_NONLINEAR: "M3",
    NumericalModule.MOD5_INTEGRATION: "M5",
    NumericalModule.MOD6_DERIVATIVE: "M6",
    NumericalModule.MOD7_ODE: "M7",
    NumericalModule.MOD10_OPTIMIZATION: "M10",
    NumericalModule.STATUS_PENALTY: "ERR",
}


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    """Memecah teks menjadi beberapa baris sesuai lebar maksimum."""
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


class CardHandUI:
    """Merender dan menangani interaksi klik/hover/hotkey kartu di tangan pemain."""

    def __init__(self, area_rect: pygame.Rect) -> None:
        self.area_rect = area_rect
        self._is_large = area_rect.height >= 240
        self.card_width = 198 if self._is_large else 152
        self.card_height = 224 if self._is_large else 176
        self._hovered_index: int | None = None
        self._hover_offsets: list[float] = []
        self._card_rects: list[pygame.Rect] = []
        self._fonts: dict[str, pygame.font.Font] = {}
        self._last_tooltip_rect: pygame.Rect | None = None

    @property
    def last_tooltip_rect(self) -> pygame.Rect | None:
        """Mengembalikan area persegi panjang tooltip kartu terakhir yang dirender."""
        return self._last_tooltip_rect

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        """Menginisialisasi font Pygame secara malas."""
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonts = {
                "title": pygame.font.SysFont(FONT_SANS, FONT_SIZE_BODY, bold=True),
                "small": pygame.font.SysFont(FONT_SANS, FONT_SIZE_SMALL),
                "tiny": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TINY),
                "mono": pygame.font.SysFont(FONT_MONO, FONT_SIZE_SMALL, bold=True),
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY, bold=True),
            }
        return self._fonts

    def _compute_card_rects(self, count: int) -> list[pygame.Rect]:
        """Menghitung posisi persegi panjang terpusat untuk N kartu di area tangan."""
        if count <= 0:
            return []
        max_total_w = self.area_rect.width - 24
        gap = 12
        card_w = self.card_width
        needed = count * card_w + max(0, count - 1) * gap
        if needed > max_total_w:
            step = max(88, (max_total_w - card_w) // max(1, count - 1))
        else:
            step = card_w + gap
        total_w = card_w + max(0, count - 1) * step
        start_x = self.area_rect.centerx - total_w // 2
        base_y = self.area_rect.bottom - self.card_height - 10
        rects: list[pygame.Rect] = []
        for idx in range(count):
            lift = int(round(self._hover_offsets[idx])) if idx < len(self._hover_offsets) else 0
            rects.append(pygame.Rect(start_x + idx * step, base_y - lift, card_w, self.card_height))
        return rects

    def update(
        self,
        mouse_pos: tuple[int, int],
        state: CombatState,
        dt: float,
    ) -> None:
        """Memperbarui deteksi kartu yang disorot dan animasi terangkat 60 FPS."""
        count = len(state.hand)
        while len(self._hover_offsets) < count:
            self._hover_offsets.append(0.0)
        if len(self._hover_offsets) > count:
            self._hover_offsets = self._hover_offsets[:count]

        base_rects = self._compute_card_rects(count)
        hovered: int | None = None
        for idx in range(count - 1, -1, -1):
            if base_rects[idx].collidepoint(mouse_pos):
                hovered = idx
                break
        self._hovered_index = hovered

        speed = min(1.0, max(0.05, dt * 14.0)) if dt > 0.0 else 1.0
        for idx in range(count):
            target = 20.0 if idx == hovered else 0.0
            self._hover_offsets[idx] += (target - self._hover_offsets[idx]) * speed

        self._card_rects = self._compute_card_rects(count)

    def handle_event(self, event: pygame.event.Event, state: CombatState) -> int | None:
        """Mengembalikan indeks kartu yang diklik atau dipilih lewat tombol 1-8."""
        if state.is_victory or state.is_defeat or not state.hand:
            return None

        if event.type == pygame.KEYDOWN and pygame.K_1 <= event.key <= pygame.K_8:
            idx = event.key - pygame.K_1
            return idx if idx < len(state.hand) else None

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            rects = self._card_rects if len(self._card_rects) == len(state.hand) else self._compute_card_rects(len(state.hand))
            for idx in range(len(rects) - 1, -1, -1):
                if rects[idx].collidepoint(event.pos):
                    return idx
        return None

    def render(
        self,
        screen: pygame.Surface,
        state: CombatState,
        draw_tooltip: bool = True,
    ) -> None:
        """Merender seluruh kartu di tangan dan opsional tooltip Bahasa Indonesia."""
        fonts = self._get_fonts()
        self._last_tooltip_rect = None
        pygame.draw.rect(screen, BG_PANEL, self.area_rect, border_radius=8)
        pygame.draw.rect(screen, BORDER_DEFAULT, self.area_rect, 1, border_radius=8)

        if not state.hand:
            empty_surf = fonts["small"].render(
                "Tangan kosong — tekan [E] atau tombol Akhiri Giliran.", True, TEXT_MUTED
            )
            screen.blit(
                empty_surf,
                (
                    self.area_rect.centerx - empty_surf.get_width() // 2,
                    self.area_rect.centery - empty_surf.get_height() // 2,
                ),
            )
            return

        rects = (
            self._card_rects
            if len(self._card_rects) == len(state.hand)
            else self._compute_card_rects(len(state.hand))
        )

        # Render kartu non-hovered dulu, lalu kartu hovered di paling depan
        order = [i for i in range(len(state.hand)) if i != self._hovered_index]
        if self._hovered_index is not None and 0 <= self._hovered_index < len(state.hand):
            order.append(self._hovered_index)

        for idx in order:
            self._draw_single_card(screen, state, state.hand[idx], rects[idx], idx, fonts)

        if draw_tooltip:
            self.render_tooltip(screen, state)

    def render_tooltip(self, screen: pygame.Surface, state: CombatState) -> None:
        """Merender tooltip kartu yang di-hover pada lapisan paling atas."""
        self._last_tooltip_rect = None
        if (
            not state.hand
            or self._hovered_index is None
            or not (0 <= self._hovered_index < len(state.hand))
        ):
            return
        fonts = self._get_fonts()
        rects = (
            self._card_rects
            if len(self._card_rects) == len(state.hand)
            else self._compute_card_rects(len(state.hand))
        )
        self._draw_tooltip(
            screen,
            state,
            state.hand[self._hovered_index],
            rects[self._hovered_index],
            self._hovered_index,
            fonts,
        )

    def _draw_single_card(
        self,
        screen: pygame.Surface,
        state: CombatState,
        card: Card,
        rect: pygame.Rect,
        idx: int,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender satu kartu dengan header tipe, biaya FLOPS, dan deskripsi ringkas."""
        is_hovered = idx == self._hovered_index
        affordable = (not card.unplayable) and (state.flops >= card.flops_cost)
        accent = _TYPE_COLORS.get(card.card_type, CYAN_GLOW)

        bg_col = BG_CARD_HOVER if is_hovered else BG_CARD
        border_col = accent if (is_hovered or affordable) else BORDER_DEFAULT
        if card.unplayable:
            border_col = CRIMSON_DIVERGE

        header_h = 36 if self._is_large else 30
        pygame.draw.rect(screen, bg_col, rect, border_radius=8)
        header_rect = pygame.Rect(rect.left + 2, rect.top + 2, rect.width - 4, header_h)
        pygame.draw.rect(screen, BG_DEEP, header_rect, border_top_left_radius=6, border_top_right_radius=6)
        pygame.draw.rect(screen, border_col, rect, 2 if is_hovered else 1, border_radius=8)

        # Badge biaya FLOPS (lingkaran kiri atas)
        cost_col = TEXT_MUTED if card.unplayable else (GOLD_ARCANE if affordable else CRIMSON_DIVERGE)
        badge_r = 14 if self._is_large else 12
        badge_center = (rect.left + (20 if self._is_large else 18), rect.top + header_h // 2 + 1)
        pygame.draw.circle(screen, BG_PANEL, badge_center, badge_r)
        pygame.draw.circle(screen, cost_col, badge_center, badge_r, 2)
        cost_txt = "-" if card.unplayable else str(card.flops_cost)
        c_surf = fonts["mono"].render(cost_txt, True, cost_col)
        screen.blit(c_surf, (badge_center[0] - c_surf.get_width() // 2, badge_center[1] - c_surf.get_height() // 2))

        # Tag modul (kanan atas)
        mod_tag = _MODULE_TAGS.get(card.module, "NUM")
        m_surf = fonts["mono_tiny"].render(mod_tag, True, accent)
        screen.blit(m_surf, (rect.right - m_surf.get_width() - 8, rect.top + (10 if self._is_large else 9)))

        # Label tipe kartu di header
        t_lbl = _TYPE_LABELS.get(card.card_type, "Kartu")
        t_surf = fonts["tiny"].render(t_lbl, True, accent)
        screen.blit(t_surf, (rect.left + (40 if self._is_large else 35), rect.top + (10 if self._is_large else 9)))

        # Nama kartu
        y = rect.top + (44 if self._is_large else 38)
        title_step = 22 if self._is_large else 18
        for line in _wrap_text(card.name, fonts["title"], rect.width - 16)[:2]:
            name_surf = fonts["title"].render(line, True, TEXT_PRIMARY if affordable else TEXT_SECONDARY)
            screen.blit(name_surf, (rect.left + 8, y))
            y += title_step

        y += 4
        # Deskripsi kartu
        desc_step = 18 if self._is_large else 14
        for line in _wrap_text(card.description, fonts["tiny"], rect.width - 16):
            if y + desc_step > rect.bottom - 24:
                break
            desc_surf = fonts["tiny"].render(line, True, TEXT_SECONDARY if affordable else TEXT_MUTED)
            screen.blit(desc_surf, (rect.left + 8, y))
            y += desc_step

        # Petunjuk tombol angka di bagian bawah kartu
        hotkey_txt = "STATUS" if card.unplayable else f"[{idx + 1}]"
        hk_col = CRIMSON_DIVERGE if card.unplayable else TEXT_MUTED
        hk_surf = fonts["mono_tiny"].render(hotkey_txt, True, hk_col)
        screen.blit(hk_surf, (rect.right - hk_surf.get_width() - 8, rect.bottom - 22))

        if card.method_key == "simpson_integration" and state.partition_n % 2 != 0:
            warn_surf = fonts["tiny"].render(f"n={state.partition_n} Ganjil!", True, AMBER_WARN)
            screen.blit(warn_surf, (rect.left + 8, rect.bottom - 22))

    def _draw_tooltip(
        self,
        screen: pygame.Surface,
        state: CombatState,
        card: Card,
        card_rect: pygame.Rect,
        idx: int,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Menampilkan tooltip kontekstual di atas kartu yang sedang disorot."""
        if card.unplayable or card.card_type == CardType.STATUS:
            hint = "Kartu Status tidak dapat dimainkan."
            hint_col = CRIMSON_DIVERGE
        elif state.flops < card.flops_cost:
            hint = f"FLOPS tidak mencukupi (butuh {card.flops_cost}, tersisa {state.flops})."
            hint_col = CRIMSON_DIVERGE
        elif card.method_key == "simpson_integration" and state.partition_n % 2 != 0:
            hint = f"Peringatan: Partisi n={state.partition_n} ganjil (Simpson butuh genap)."
            hint_col = AMBER_WARN
        else:
            hint = f"Klik atau tekan [{idx + 1}] untuk mainkan ({card.flops_cost} FLOPS)."
            hint_col = EMERALD_CONVERGE

        wrap_w = 350 if self._is_large else 280
        line_h = 20 if self._is_large else 16
        lines = [f"{card.name} — {card.module.value}", *_wrap_text(card.description, fonts["tiny"], wrap_w), hint]
        tip_w = max(wrap_w + 20, max(fonts["tiny"].size(line)[0] for line in lines) + 24)
        tip_h = len(lines) * line_h + 16
        screen_w = screen.get_width() if screen.get_width() > 0 else SCREEN_WIDTH
        tip_x = max(8, min(screen_w - tip_w - 8, card_rect.centerx - tip_w // 2))
        tip_y = max(8, card_rect.top - tip_h - 8)
        tip_rect = pygame.Rect(tip_x, tip_y, tip_w, tip_h)

        pygame.draw.rect(screen, BG_DEEP, tip_rect, border_radius=6)
        pygame.draw.rect(screen, hint_col, tip_rect, 1, border_radius=6)
        for line_idx, line in enumerate(lines):
            col = hint_col if line_idx == len(lines) - 1 else (CYAN_GLOW if line_idx == 0 else TEXT_PRIMARY)
            surf = fonts["tiny"].render(line, True, col)
            screen.blit(surf, (tip_rect.left + 12, tip_rect.top + 8 + line_idx * line_h))
        self._last_tooltip_rect = tip_rect
