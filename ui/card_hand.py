"""Komponen tangan kartu Grimoire RPG ala Slay the Spire berbasis Pygame.

Menampilkan Orb Energi FLOPS berputar di sayap kiri, tumpukan Draw & Discard
bergaya dek RPG, kartu berilustrasi vektor kustom untuk seluruh 19 metode,
lengkung kipas halus (fan arch), animasi hover 60 FPS, dan tooltip Bahasa Indonesia.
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
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from engine.combat.models import Card, CardType, CombatState, NumericalModule
from ui.assets import (
    blend_rgb,
    draw_arcane_panel,
    draw_deck_stack_badge,
    draw_energy_orb,
)
from ui.card_art import draw_card_artwork

_TYPE_COLORS: dict[CardType, tuple[int, int, int]] = {
    CardType.ATTACK: CYAN_GLOW,
    CardType.SKILL: EMERALD_CONVERGE,
    CardType.MODIFIER: VIOLET_METHOD,
    CardType.STATUS: CRIMSON_DIVERGE,
}

_TYPE_LABELS: dict[CardType, str] = {
    CardType.ATTACK: "SERANGAN",
    CardType.SKILL: "KEAHLIAN",
    CardType.MODIFIER: "MODIFIER",
    CardType.STATUS: "STATUS",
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
    """Merender dan menangani interaksi klik/hover/hotkey tangan kartu Grimoire RPG."""

    def __init__(self, area_rect: pygame.Rect) -> None:
        self.area_rect = area_rect
        self._is_large = area_rect.height >= 240
        self.card_width = 198 if self._is_large else 152
        self.card_height = 228 if self._is_large else 178
        self._hovered_index: int | None = None
        self._hover_offsets: list[float] = []
        self._card_rects: list[pygame.Rect] = []
        self._anim_time: float = 0.0
        self._fonts: dict[str, pygame.font.Font] = {}
        self._last_tooltip_rect: pygame.Rect | None = None

    @property
    def last_tooltip_rect(self) -> pygame.Rect | None:
        return self._last_tooltip_rect

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonts = {
                "orb": pygame.font.SysFont(FONT_MONO, 24 if self._is_large else 20, bold=True),
                "heading": pygame.font.SysFont(FONT_SANS, FONT_SIZE_HEADING, bold=True),
                "title": pygame.font.SysFont(FONT_SANS, FONT_SIZE_BODY if self._is_large else FONT_SIZE_SMALL, bold=True),
                "small": pygame.font.SysFont(FONT_SANS, FONT_SIZE_SMALL),
                "tiny": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TINY),
                "micro": pygame.font.SysFont(FONT_SANS, 13 if self._is_large else 12),
                "mono": pygame.font.SysFont(FONT_MONO, FONT_SIZE_SMALL, bold=True),
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY, bold=True),
            }
        return self._fonts

    def _compute_card_rects(self, count: int) -> list[pygame.Rect]:
        """Menghitung posisi kartu terpusat dengan sedikit lengkungan kipas ala Slay the Spire."""
        if count <= 0:
            return []
        side_reserve = 220 if (self._is_large and count <= 5) else 24
        max_total_w = self.area_rect.width - side_reserve
        gap = 12
        card_w = self.card_width
        needed = count * card_w + max(0, count - 1) * gap
        if needed > max_total_w:
            step = max(88, (max_total_w - card_w) // max(1, count - 1))
        else:
            step = card_w + gap
        total_w = card_w + max(0, count - 1) * step
        start_x = self.area_rect.centerx - total_w // 2
        base_y = self.area_rect.bottom - self.card_height - 8
        mid = (count - 1) * 0.5
        rects: list[pygame.Rect] = []
        for idx in range(count):
            # Kartu tengah terangkat halus membentuk lengkungan kipas
            dist_norm = abs(idx - mid) / max(1.0, mid) if count > 2 else 0.0
            arch_drop = int(round(8.0 * (dist_norm * dist_norm)))
            lift = int(round(self._hover_offsets[idx])) if idx < len(self._hover_offsets) else 0
            rects.append(pygame.Rect(start_x + idx * step, base_y + arch_drop - lift, card_w, self.card_height))
        return rects

    def update(
        self,
        mouse_pos: tuple[int, int],
        state: CombatState,
        dt: float,
    ) -> None:
        if math.isfinite(dt) and dt > 0.0:
            self._anim_time += dt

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

        speed = min(1.0, max(0.05, dt * 15.0)) if dt > 0.0 else 1.0
        for idx in range(count):
            target = 24.0 if idx == hovered else 0.0
            self._hover_offsets[idx] += (target - self._hover_offsets[idx]) * speed

        self._card_rects = self._compute_card_rects(count)

    def handle_event(self, event: pygame.event.Event, state: CombatState) -> int | None:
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
        fonts = self._get_fonts()
        self._last_tooltip_rect = None

        draw_arcane_panel(
            screen,
            self.area_rect,
            fill=(13, 19, 35),
            alpha=238,
            border=BORDER_DEFAULT,
            accent=GOLD_ARCANE,
            radius=10,
            filigree=True,
        )

        # Sayap kiri & kanan ala Slay the Spire (Orb Energi FLOPS + Draw/Discard Stack)
        if self._is_large and self.area_rect.width >= 1360:
            orb_center = (self.area_rect.left + 74, self.area_rect.centery - 22)
            draw_energy_orb(
                screen,
                orb_center,
                40,
                state.flops,
                state.max_flops,
                self._anim_time,
                fonts["orb"],
                fonts["micro"],
            )
            draw_rect = pygame.Rect(self.area_rect.left + 36, self.area_rect.bottom - 72, 76, 56)
            draw_deck_stack_badge(
                screen, draw_rect, "DRAW", len(state.draw_pile), CYAN_GLOW, fonts["heading"], fonts["micro"]
            )

            disc_rect = pygame.Rect(self.area_rect.right - 114, self.area_rect.bottom - 72, 76, 56)
            draw_deck_stack_badge(
                screen, disc_rect, "DISCARD", len(state.discard_pile), GOLD_ARCANE, fonts["heading"], fonts["micro"]
            )
            if state.exhaust_pile:
                ex_s = fonts["mono_tiny"].render(f"Exhaust: {len(state.exhaust_pile)}", True, VIOLET_METHOD)
                screen.blit(ex_s, (disc_rect.centerx - ex_s.get_width() // 2, disc_rect.top - 26))
            hk_hint = fonts["micro"].render("[1-5] Mainkan", True, TEXT_MUTED)
            screen.blit(hk_hint, (disc_rect.centerx - hk_hint.get_width() // 2, self.area_rect.top + 18))
            hk_hint2 = fonts["micro"].render("[F11] Layar Penuh", True, TEXT_MUTED)
            screen.blit(hk_hint2, (disc_rect.centerx - hk_hint2.get_width() // 2, self.area_rect.top + 36))

        if not state.hand:
            empty_surf = fonts["small"].render(
                "Tangan kosong — tekan [E] atau tombol Akhiri Giliran untuk menarik 5 kartu baru.",
                True,
                TEXT_MUTED,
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

        order = [i for i in range(len(state.hand)) if i != self._hovered_index]
        if self._hovered_index is not None and 0 <= self._hovered_index < len(state.hand):
            order.append(self._hovered_index)

        for idx in order:
            self._draw_single_card(screen, state, state.hand[idx], rects[idx], idx, fonts)

        if draw_tooltip:
            self.render_tooltip(screen, state)

    def render_tooltip(self, screen: pygame.Surface, state: CombatState) -> None:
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
        """Merender 1 kartu Grimoire bergaya RPG lengkap dengan jendela ilustrasi vektor."""
        is_hovered = idx == self._hovered_index
        affordable = (not card.unplayable) and (state.flops >= card.flops_cost)
        accent = _TYPE_COLORS.get(card.card_type, CYAN_GLOW)
        if card.unplayable:
            accent = CRIMSON_DIVERGE

        # Pendaran lembut di balik kartu yang disorot atau siap main
        if is_hovered:
            glow = pygame.Surface((rect.width + 18, rect.height + 18), pygame.SRCALPHA)
            pygame.draw.rect(
                glow,
                (*accent, 95),
                pygame.Rect(0, 0, rect.width + 18, rect.height + 18),
                border_radius=13,
            )
            screen.blit(glow, (rect.left - 9, rect.top - 9))

        # Badan kartu dengan gradien halus
        body_col = blend_rgb(BG_CARD_HOVER, accent, 0.14) if is_hovered else blend_rgb(BG_CARD, accent, 0.06 if affordable else 0.0)
        border_col = GOLD_ARCANE if is_hovered else (accent if affordable else BORDER_DEFAULT)
        if card.unplayable:
            border_col = CRIMSON_DIVERGE

        pygame.draw.rect(screen, body_col, rect, border_radius=10)
        # Bingkai dalam bergaya Grimoire
        inner = rect.inflate(-6, -6)
        pygame.draw.rect(screen, blend_rgb(BG_DEEP, accent, 0.25), inner, 1, border_radius=7)
        pygame.draw.rect(screen, border_col, rect, 2 if (is_hovered or affordable) else 1, border_radius=10)

        # Header gelap kartu
        header_h = 30 if self._is_large else 24
        header_rect = pygame.Rect(rect.left + 3, rect.top + 3, rect.width - 6, header_h)
        pygame.draw.rect(
            screen,
            blend_rgb(BG_DEEP, accent, 0.16),
            header_rect,
            border_top_left_radius=7,
            border_top_right_radius=7,
        )

        # Permata biaya FLOPS kiri atas
        cost_col = TEXT_MUTED if card.unplayable else (GOLD_ARCANE if affordable else CRIMSON_DIVERGE)
        badge_r = 14 if self._is_large else 11
        badge_center = (rect.left + 17, rect.top + header_h // 2 + 2)
        pygame.draw.circle(screen, BG_DEEP, badge_center, badge_r + 1)
        pygame.draw.circle(screen, blend_rgb(BG_PANEL, cost_col, 0.28), badge_center, badge_r)
        pygame.draw.circle(screen, cost_col, badge_center, badge_r, 2)
        cost_txt = "X" if card.unplayable else str(card.flops_cost)
        c_surf = fonts["mono"].render(cost_txt, True, cost_col)
        screen.blit(c_surf, (badge_center[0] - c_surf.get_width() // 2, badge_center[1] - c_surf.get_height() // 2))

        # Label tipe & tag modul
        t_surf = fonts["micro"].render(_TYPE_LABELS.get(card.card_type, "KARTU"), True, accent)
        screen.blit(t_surf, (rect.left + 36, rect.top + (8 if self._is_large else 6)))

        mod_tag = _MODULE_TAGS.get(card.module, "NUM")
        m_surf = fonts["mono_tiny"].render(mod_tag, True, GOLD_ARCANE if not card.unplayable else CRIMSON_DIVERGE)
        screen.blit(m_surf, (rect.right - m_surf.get_width() - 8, rect.top + (7 if self._is_large else 5)))

        # Jendela Ilustrasi Vektor Unik Kartu!
        art_h = 72 if self._is_large else 48
        art_rect = pygame.Rect(rect.left + 9, rect.top + header_h + 6, rect.width - 18, art_h)
        draw_card_artwork(screen, art_rect, card.card_id, accent, self._anim_time)

        # Nama kartu (tebal, rata tengah di pita emas tipis)
        name_y = art_rect.bottom + 5
        title_lines = _wrap_text(card.name, fonts["title"], rect.width - 14)[:1]
        for ln in title_lines:
            n_surf = fonts["title"].render(ln, True, TEXT_PRIMARY if affordable else TEXT_SECONDARY)
            screen.blit(n_surf, (rect.centerx - n_surf.get_width() // 2, name_y))
        pygame.draw.line(
            screen,
            blend_rgb(BORDER_DEFAULT, GOLD_ARCANE, 0.45),
            (rect.left + 14, name_y + (22 if self._is_large else 18)),
            (rect.right - 14, name_y + (22 if self._is_large else 18)),
            1,
        )

        # Deskripsi ringkas efek kartu
        desc_y = name_y + (26 if self._is_large else 21)
        desc_font = fonts["micro"]
        desc_step = 15 if self._is_large else 13
        for line in _wrap_text(card.description, desc_font, rect.width - 16):
            if desc_y + desc_step > rect.bottom - 20:
                break
            d_surf = desc_font.render(line, True, TEXT_SECONDARY if affordable else TEXT_MUTED)
            screen.blit(d_surf, (rect.left + 8, desc_y))
            desc_y += desc_step

        # Indikator bawah (peringatan Simpson ganjil + hotkey)
        hotkey_txt = "STATUS" if card.unplayable else f"[{idx + 1}]"
        hk_col = CRIMSON_DIVERGE if card.unplayable else (GOLD_ARCANE if is_hovered else TEXT_MUTED)
        hk_surf = fonts["mono_tiny"].render(hotkey_txt, True, hk_col)
        screen.blit(hk_surf, (rect.right - hk_surf.get_width() - 8, rect.bottom - 20))

        if card.method_key == "simpson_integration" and state.partition_n % 2 != 0:
            warn_surf = fonts["micro"].render(f"n={state.partition_n} Ganjil!", True, AMBER_WARN)
            screen.blit(warn_surf, (rect.left + 8, rect.bottom - 19))
        elif card.card_type == CardType.ATTACK and state.next_attack_multiplier > 1.0 and affordable:
            boost_surf = fonts["micro"].render("2x AKTIF!", True, VIOLET_METHOD)
            screen.blit(boost_surf, (rect.left + 8, rect.bottom - 19))

    def _draw_tooltip(
        self,
        screen: pygame.Surface,
        state: CombatState,
        card: Card,
        card_rect: pygame.Rect,
        idx: int,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Menampilkan tooltip Grimoire di atas kartu (menggunakan isian BG_DEEP solid)."""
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

        # Isian solid BG_DEEP dipertahankan agar kontras tinggi & lulus uji overlap HUD
        pygame.draw.rect(screen, BG_DEEP, tip_rect, border_radius=7)
        pygame.draw.rect(screen, hint_col, tip_rect, 2, border_radius=7)
        for line_idx, line in enumerate(lines):
            col = hint_col if line_idx == len(lines) - 1 else (GOLD_ARCANE if line_idx == 0 else TEXT_PRIMARY)
            surf = fonts["tiny"].render(line, True, col)
            screen.blit(surf, (tip_rect.left + 12, tip_rect.top + 8 + line_idx * line_h))
        self._last_tooltip_rect = tip_rect
