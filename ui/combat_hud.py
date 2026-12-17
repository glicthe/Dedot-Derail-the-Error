"""HUD Pertarungan Pygame: Stability, FLOPS, Block, Error Meter, Intent, Flash, dan Overlay.

Menampilkan seluruh metrik pertarungan, efek kilatan merah transparan saat
menerima damage, dan status komputasi numerik dalam Bahasa Indonesia bertema
Dark Sci-Fi / Arcane Blueprint.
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
    DAMAGE_FLASH_BORDER_ALPHA,
    DAMAGE_FLASH_COLOR,
    DAMAGE_FLASH_DURATION,
    DAMAGE_FLASH_MAX_ALPHA,
    EMERALD_CONVERGE,
    FONT_MONO,
    FONT_SANS,
    FONT_SIZE_BODY,
    FONT_SIZE_HEADING,
    FONT_SIZE_SMALL,
    FONT_SIZE_TINY,
    FONT_SIZE_TITLE,
    GOLD_ARCANE,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from engine.combat.models import CombatState


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    """Memecah teks agar rapi di dalam kotak HUD."""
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


class DamageFlashEffect:
    """Efek kilatan layar merah transparan dengan peluruhan halus saat menerima damage."""

    def __init__(
        self,
        duration: float = DAMAGE_FLASH_DURATION,
        max_alpha: int = DAMAGE_FLASH_MAX_ALPHA,
        border_alpha: int = DAMAGE_FLASH_BORDER_ALPHA,
    ) -> None:
        self.duration = max(0.05, float(duration))
        self.max_alpha = max(1, min(255, int(max_alpha)))
        self.border_alpha = max(1, min(255, int(border_alpha)))
        self._timer: float = 0.0
        self._peak_alpha: int = self.max_alpha
        self._peak_border: int = self.border_alpha
        self._cached_surface: pygame.Surface | None = None
        self._cached_size: tuple[int, int] = (0, 0)

    @property
    def active(self) -> bool:
        """Bernilai True selama animasi kilatan merah masih berjalan."""
        return self._timer > 0.0

    @property
    def current_alpha(self) -> int:
        """Nilai alpha transparan saat ini dengan kurva ease-out."""
        if not self.active:
            return 0
        ratio = max(0.0, min(1.0, self._timer / self.duration))
        return max(0, min(255, int(round(self._peak_alpha * (ratio**1.5)))))

    def trigger(self, damage: int = 10) -> None:
        """Memicu kilatan merah sesuai besar damage Stability yang diterima."""
        if damage <= 0:
            return
        scale = 0.75 + 0.25 * min(1.0, damage / 12.0)
        self._peak_alpha = max(1, min(255, int(round(self.max_alpha * scale))))
        self._peak_border = max(1, min(255, int(round(self.border_alpha * scale))))
        self._timer = self.duration

    def update(self, dt: float) -> None:
        """Mengurangi timer animasi kilatan setiap frame."""
        if self._timer > 0.0 and math.isfinite(dt) and dt > 0.0:
            self._timer = max(0.0, self._timer - dt)

    def clear(self) -> None:
        """Menghentikan efek kilatan seketika (mis. saat reset pertarungan)."""
        self._timer = 0.0

    def render(self, screen: pygame.Surface) -> None:
        """Merender lapisan merah transparan dan vignette tepi di atas layar."""
        if not self.active:
            return
        size = screen.get_size()
        if self._cached_surface is None or self._cached_size != size:
            self._cached_surface = pygame.Surface(size, pygame.SRCALPHA)
            self._cached_size = size

        ratio = max(0.0, min(1.0, self._timer / self.duration))
        fill_alpha = self.current_alpha
        b_alpha = max(0, min(255, int(round(self._peak_border * (ratio**1.5)))))

        surf = self._cached_surface
        surf.fill((*DAMAGE_FLASH_COLOR, fill_alpha))

        w, h = size
        for idx, border_w in enumerate((14, 8, 3)):
            ring_alpha = min(255, int(b_alpha * (0.55 + 0.15 * idx)))
            inset = idx * 3
            rect = pygame.Rect(inset, inset, max(2, w - 2 * inset), max(2, h - 2 * inset))
            pygame.draw.rect(surf, (*DAMAGE_FLASH_COLOR, ring_alpha), rect, width=border_w)

        screen.blit(surf, (0, 0))


class CombatHUD:
    """Merender bilah status atas, panel kontrol kanan, flash damage, dan overlay."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800

        self.top_bar_height = 76 if self._is_large else 64
        panel_w = 372 if self._is_large else 296
        margin_x = 18 if self._is_large else 16
        panel_x = screen_width - panel_w - margin_x
        panel_y = self.top_bar_height + (12 if self._is_large else 10)
        panel_h = 552 if self._is_large else 426
        self.panel_rect = pygame.Rect(panel_x, panel_y, panel_w, panel_h)

        pad_x = 14
        btn_w = panel_w - 2 * pad_x
        end_h = 40 if self._is_large else 34
        sub_h = 36 if self._is_large else 32
        sub_y = self.panel_rect.bottom - sub_h - 12
        end_y = sub_y - end_h - 8
        half_w = (btn_w - 8) // 2
        hint_w = 122 if self._is_large else 98
        end_w = btn_w - hint_w - 8

        self._end_turn_rect = pygame.Rect(panel_x + pad_x, end_y, end_w, end_h)
        self._hint_rect = pygame.Rect(panel_x + pad_x + end_w + 8, end_y, hint_w, end_h)
        self._next_enemy_rect = pygame.Rect(panel_x + pad_x, sub_y, half_w, sub_h)
        self._reset_rect = pygame.Rect(panel_x + pad_x + half_w + 8, sub_y, btn_w - half_w - 8, sub_h)
        self._modal_reset_rect = pygame.Rect(0, 0, 0, 0)
        self._modal_next_rect = pygame.Rect(0, 0, 0, 0)

        self.damage_flash = DamageFlashEffect()
        self._fonts: dict[str, pygame.font.Font] = {}

    @property
    def hint_button_rect(self) -> pygame.Rect:
        """Persegi panjang tombol Petunjuk [I] pada panel kanan HUD."""
        return self._hint_rect

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        """Menginisialisasi font Pygame secara malas."""
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonts = {
                "title": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TITLE, bold=True),
                "heading": pygame.font.SysFont(FONT_SANS, FONT_SIZE_HEADING, bold=True),
                "body": pygame.font.SysFont(FONT_SANS, FONT_SIZE_BODY, bold=True),
                "small": pygame.font.SysFont(FONT_SANS, FONT_SIZE_SMALL),
                "tiny": pygame.font.SysFont(FONT_SANS, FONT_SIZE_TINY),
                "mono": pygame.font.SysFont(FONT_MONO, FONT_SIZE_SMALL, bold=True),
                "mono_tiny": pygame.font.SysFont(FONT_MONO, FONT_SIZE_TINY),
            }
        return self._fonts

    def trigger_damage_flash(self, damage: int = 10) -> None:
        """Memicu efek kilatan layar merah ketika Stability pemain berkurang."""
        self.damage_flash.trigger(damage)

    def update(self, dt: float) -> None:
        """Memperbarui animasi HUD (kilatan merah transparan) tiap frame."""
        self.damage_flash.update(dt)

    def handle_event(self, event: pygame.event.Event, state: CombatState) -> str | None:
        """Menangani klik tombol HUD dan pintasan keyboard E, R, dan N."""
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_r:
                return "reset_combat"
            if event.key in (pygame.K_m, pygame.K_n):
                return "open_map"
            if event.key == pygame.K_e and not (state.is_victory or state.is_defeat):
                return "end_turn"

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if state.is_victory or state.is_defeat:
                if self._modal_reset_rect.collidepoint(event.pos):
                    return "reset_combat"
                if self._modal_next_rect.collidepoint(event.pos):
                    return "open_map"
                return None

            if self._end_turn_rect.collidepoint(event.pos):
                return "end_turn"
            if self._hint_rect.collidepoint(event.pos):
                return "toggle_hint"
            if self._reset_rect.collidepoint(event.pos):
                return "reset_combat"
            if self._next_enemy_rect.collidepoint(event.pos):
                return "open_map"

        return None

    def render(
        self,
        screen: pygame.Surface,
        state: CombatState,
        mouse_pos: tuple[int, int],
        notification: str = "",
        stage_label: str = "",
        heal_note: str = "",
    ) -> None:
        """Merender bilah atas, panel kanan, kilatan damage, dan modal Menang/Kalah."""
        fonts = self._get_fonts()
        self._draw_top_bar(screen, state, fonts)
        self._draw_right_panel(screen, state, mouse_pos, notification, stage_label, fonts)
        self.damage_flash.render(screen)
        if state.is_victory or state.is_defeat:
            self._draw_end_modal(screen, state, mouse_pos, fonts, heal_note=heal_note)

    def _draw_top_bar(
        self,
        screen: pygame.Surface,
        state: CombatState,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender Stability, Block, FLOPS, Error Meter, dan penghitung giliran."""
        bar_h = self.top_bar_height
        bar = pygame.Rect(0, 0, self.screen_width, bar_h)
        pygame.draw.rect(screen, BG_PANEL, bar)
        pygame.draw.line(screen, BORDER_DEFAULT, (0, bar_h), (self.screen_width, bar_h), 1)

        if self._is_large:
            hp_x, hp_w = 18, 250
            blk_x, blk_w = 282, 146
            flops_x, flops_w, pip_x0, pip_step = 442, 220, 588, 24
            err_x, err_w = 678, 474
            turn_x, turn_w = 1168, 182
            card_y, card_h = 12, 52
            bar_y, bar_inner_h = 40, 22
        else:
            hp_x, hp_w = 18, 210
            blk_x, blk_w = 240, 120
            flops_x, flops_w, pip_x0, pip_step = 370, 190, 500, 20
            err_x, err_w = 574, 326
            turn_x, turn_w = 912, 162
            card_y, card_h = 12, 40
            bar_y, bar_inner_h = 34, 18

        # 1. System Stability Bar (HP)
        hp_ratio = state.player_stability / max(1, state.max_stability)
        hp_col = (
            EMERALD_CONVERGE
            if hp_ratio > 0.5
            else (AMBER_WARN if hp_ratio > 0.25 else CRIMSON_DIVERGE)
        )
        screen.blit(
            fonts["small"].render(
                f"Stability: {state.player_stability} / {state.max_stability}",
                True,
                TEXT_PRIMARY,
            ),
            (hp_x, 10),
        )
        hp_bg = pygame.Rect(hp_x, bar_y, hp_w, bar_inner_h)
        pygame.draw.rect(screen, BG_DEEP, hp_bg, border_radius=5)
        if hp_ratio > 0:
            pygame.draw.rect(
                screen,
                hp_col,
                pygame.Rect(hp_x, bar_y, max(4, int(hp_w * hp_ratio)), bar_inner_h),
                border_radius=5,
            )
        pygame.draw.rect(screen, BORDER_DEFAULT, hp_bg, 1, border_radius=5)

        # 2. Block Shield Badge
        blk_rect = pygame.Rect(blk_x, card_y, blk_w, card_h)
        pygame.draw.rect(screen, BG_CARD, blk_rect, border_radius=6)
        blk_col = CYAN_GLOW if state.block > 0 else BORDER_DEFAULT
        pygame.draw.rect(screen, blk_col, blk_rect, 1, border_radius=6)
        screen.blit(fonts["tiny"].render("Pertahanan", True, TEXT_MUTED), (blk_x + 10, card_y + 4))
        screen.blit(
            fonts["mono"].render(
                f"Blok: {state.block:.1f}",
                True,
                CYAN_GLOW if state.block > 0 else TEXT_SECONDARY,
            ),
            (blk_x + 10, card_y + (26 if self._is_large else 20)),
        )

        # 3. Compute Capacity (FLOPS)
        flops_rect = pygame.Rect(flops_x, card_y, flops_w, card_h)
        pygame.draw.rect(screen, BG_CARD, flops_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, flops_rect, 1, border_radius=6)
        flops_txt = fonts["mono"].render(
            f"FLOPS: {state.flops} / {state.max_flops}", True, GOLD_ARCANE
        )
        screen.blit(
            flops_txt,
            (flops_x + 12, flops_rect.centery - flops_txt.get_height() // 2),
        )
        for i in range(state.max_flops):
            cx = pip_x0 + i * pip_step
            cy = flops_rect.centery
            r = 8 if self._is_large else 7
            if i < state.flops:
                pygame.draw.circle(screen, GOLD_ARCANE, (cx, cy), r)
            else:
                pygame.draw.circle(screen, BG_DEEP, (cx, cy), r)
                pygame.draw.circle(screen, TEXT_MUTED, (cx, cy), r, 1)

        # 4. Enemy Error Meter (vs epsilon)
        err_val = state.current_error
        err_txt = f"{err_val:.5f}" if math.isfinite(err_val) else "Inf"
        if math.isfinite(err_val) and err_val > 0.0:
            progress = max(
                0.0,
                min(
                    1.0,
                    (2.0 - math.log10(max(err_val, state.epsilon * 0.5)))
                    / (2.0 - math.log10(state.epsilon)),
                ),
            )
        elif err_val == 0.0:
            progress = 1.0
        else:
            progress = 0.0

        err_col = EMERALD_CONVERGE if state.check_convergence() else AMBER_WARN
        screen.blit(
            fonts["mono"].render(f"Galat: {err_txt} | Target < {state.epsilon}", True, err_col),
            (err_x, 10),
        )
        err_bg = pygame.Rect(err_x, bar_y, err_w, bar_inner_h)
        pygame.draw.rect(screen, BG_DEEP, err_bg, border_radius=5)
        if progress > 0.0:
            pygame.draw.rect(
                screen,
                EMERALD_CONVERGE if progress > 0.8 else CYAN_GLOW,
                pygame.Rect(err_x, bar_y, max(4, int(err_w * progress)), bar_inner_h),
                border_radius=5,
            )
        pygame.draw.rect(screen, BORDER_DEFAULT, err_bg, 1, border_radius=5)

        if state.active_shield > 0.0:
            sh_surf = fonts["tiny"].render(
                f"Perisai: {state.active_shield:.0f}", True, GOLD_ARCANE
            )
            screen.blit(sh_surf, (err_x + err_w - sh_surf.get_width(), 12))

        # 5. Turn & Iteration Counter (menyisakan ruang kanan untuk tombol Mode Akademik)
        turn_rect = pygame.Rect(turn_x, card_y, turn_w, card_h)
        pygame.draw.rect(screen, BG_CARD, turn_rect, border_radius=6)
        pygame.draw.rect(screen, BORDER_DEFAULT, turn_rect, 1, border_radius=6)
        t_surf = fonts["mono"].render(
            f"Gil. {state.turn_number} | Iter. {state.iteration_count}", True, TEXT_PRIMARY
        )
        screen.blit(
            t_surf,
            (turn_rect.centerx - t_surf.get_width() // 2, turn_rect.centery - t_surf.get_height() // 2),
        )

    def _draw_right_panel(
        self,
        screen: pygame.Surface,
        state: CombatState,
        mouse_pos: tuple[int, int],
        notification: str,
        stage_label: str,
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender panel intent musuh, status numerik, tumpukan dek, dan tombol aksi."""
        p = self.panel_rect
        pygame.draw.rect(screen, BG_PANEL, p, border_radius=8)
        pygame.draw.rect(screen, BORDER_DEFAULT, p, 1, border_radius=8)

        x = p.left + 14
        max_w = p.width - 28

        # 1. Intent Musuh
        intent_h = 74 if self._is_large else 56
        intent_rect = pygame.Rect(x, p.top + 12, max_w, intent_h)
        pygame.draw.rect(screen, BG_DEEP, intent_rect, border_radius=6)
        pygame.draw.rect(screen, CRIMSON_DIVERGE, intent_rect, 1, border_radius=6)
        intent_dmg = float(state.current_intent.get("damage", 0.0))
        intent_name = str(state.current_intent.get("name", "Serangan Area"))
        interval = state.current_intent.get("interval", state.enemy.attack_interval)
        screen.blit(
            fonts["tiny"].render("Rencana Musuh Giliran Ini:", True, TEXT_MUTED),
            (intent_rect.left + 10, intent_rect.top + 6),
        )
        if stage_label:
            st_col = GOLD_ARCANE if state.enemy.is_boss else CYAN_GLOW
            st_lbl = fonts["mono_tiny"].render(stage_label, True, st_col)
            screen.blit(st_lbl, (intent_rect.right - st_lbl.get_width() - 10, intent_rect.top + 6))
        screen.blit(
            fonts["body"].render(f"{intent_name}: ~{intent_dmg:.1f} dmg", True, CRIMSON_DIVERGE),
            (intent_rect.left + 10, intent_rect.top + (27 if self._is_large else 22)),
        )
        screen.blit(
            fonts["mono_tiny"].render(
                f"Interval Luas [{interval[0]:.1f}, {interval[1]:.1f}]", True, TEXT_SECONDARY
            ),
            (intent_rect.left + 10, intent_rect.top + (50 if self._is_large else 40)),
        )

        # 2. Status Parameter Numerik Aktif
        y = intent_rect.bottom + (14 if self._is_large else 10)
        screen.blit(fonts["small"].render("Parameter Numerik Aktif:", True, GOLD_ARCANE), (x, y))
        y += 24 if self._is_large else 20

        parity = "GENAP" if state.partition_n % 2 == 0 else "GANJIL"
        parity_col = EMERALD_CONVERGE if state.partition_n % 2 == 0 else AMBER_WARN
        bracket_str = (
            f"[{state.bracket_a:.3f}, {state.bracket_b:.3f}]"
            if (state.bracket_a is not None and state.bracket_b is not None)
            else "-"
        )
        rows = [
            ("Posisi x_n", f"{state.current_x:.4f}", CYAN_GLOW),
            ("Bracket [a, b]", bracket_str, TEXT_PRIMARY),
            ("Orde Taylor n", f"{state.taylor_order}", VIOLET_METHOD),
            ("Partisi n", f"{state.partition_n} ({parity})", parity_col),
            ("Alpha / Temp", f"a={state.learning_rate:.3f} | T={state.temperature:.1f}", TEXT_SECONDARY),
        ]
        row_step = 23 if self._is_large else 18
        for lbl, val, col in rows:
            screen.blit(fonts["tiny"].render(lbl, True, TEXT_MUTED), (x, y))
            v_surf = fonts["mono_tiny"].render(val, True, col)
            screen.blit(v_surf, (p.right - 14 - v_surf.get_width(), y))
            y += row_step

        # Pill Modifier / Intip aktif
        y += 4
        pills: list[tuple[str, tuple[int, int, int]]] = []
        if state.next_attack_multiplier > 1.0:
            pills.append((f"{state.next_attack_multiplier:.0f}x Attack AKTIF", EMERALD_CONVERGE))
        if state.peeked_draw_card is not None:
            pills.append((f"Draw: {state.peeked_draw_card.name}", CYAN_GLOW))
        if state.peeked_intent is not None:
            pills.append((f"Next: {state.peeked_intent}", AMBER_WARN))
        pill_step = 19 if self._is_large else 15
        for pill_txt, pill_col in pills[:2]:
            for line in _wrap_text(pill_txt, fonts["tiny"], max_w)[:1]:
                screen.blit(fonts["tiny"].render(line, True, pill_col), (x, y))
                y += pill_step

        # 3. Penghitung Tumpukan Dek
        pile_y = max(y + 6, p.top + (332 if self._is_large else 270))
        pygame.draw.line(screen, BORDER_DEFAULT, (x, pile_y - 8), (p.right - 14, pile_y - 8), 1)
        pile_txt = (
            f"Draw: {len(state.draw_pile)}   |   "
            f"Discard: {len(state.discard_pile)}   |   "
            f"Exhaust: {len(state.exhaust_pile)}"
        )
        p_surf = fonts["mono_tiny"].render(pile_txt, True, TEXT_SECONDARY)
        screen.blit(p_surf, (p.centerx - p_surf.get_width() // 2, pile_y))

        # 4. Banner Umpan Balik / Guard
        notif_top = pile_y + (24 if self._is_large else 20)
        notif_h = max(60, self._end_turn_rect.top - notif_top - 10)
        notif_rect = pygame.Rect(x, notif_top, max_w, notif_h)
        pygame.draw.rect(screen, BG_DEEP, notif_rect, border_radius=6)
        notif_col = BORDER_DEFAULT
        if state.last_result is not None:
            if state.last_result.is_divergent:
                notif_col = CRIMSON_DIVERGE
            elif state.last_result.guard_triggered:
                notif_col = AMBER_WARN
            elif state.last_result.is_converged:
                notif_col = EMERALD_CONVERGE
        pygame.draw.rect(screen, notif_col, notif_rect, 1, border_radius=6)

        msg = notification or "Pilih kartu di bawah untuk mengeksekusi metode numerik."
        ny = notif_rect.top + 8
        line_h = 18 if self._is_large else 15
        for line in _wrap_text(msg, fonts["tiny"], max_w - 18):
            if ny + line_h > notif_rect.bottom - 4:
                break
            screen.blit(fonts["tiny"].render(line, True, TEXT_PRIMARY), (notif_rect.left + 9, ny))
            ny += line_h

        # 5. Tombol Aksi
        self._draw_button(
            screen,
            self._end_turn_rect,
            "Akhiri Giliran [E]",
            EMERALD_CONVERGE,
            mouse_pos,
            fonts["body"] if self._is_large else fonts["small"],
        )
        self._draw_button(
            screen,
            self._hint_rect,
            "Petunjuk [I]",
            GOLD_ARCANE,
            mouse_pos,
            fonts["small"] if self._is_large else fonts["tiny"],
        )
        self._draw_button(
            screen,
            self._next_enemy_rect,
            "Peta [M]",
            CYAN_GLOW,
            mouse_pos,
            fonts["small"],
        )
        self._draw_button(
            screen,
            self._reset_rect,
            "Ulangi [R]",
            GOLD_ARCANE,
            mouse_pos,
            fonts["small"],
        )

    @staticmethod
    def _draw_button(
        screen: pygame.Surface,
        rect: pygame.Rect,
        text: str,
        accent: tuple[int, int, int],
        mouse_pos: tuple[int, int],
        font: pygame.font.Font,
    ) -> None:
        """Menggambar tombol interaktif dengan highlight hover."""
        hovered = rect.collidepoint(mouse_pos)
        pygame.draw.rect(screen, BG_CARD_HOVER if hovered else BG_CARD, rect, border_radius=6)
        pygame.draw.rect(screen, accent, rect, 2 if hovered else 1, border_radius=6)
        surf = font.render(text, True, TEXT_PRIMARY if hovered else accent)
        screen.blit(surf, (rect.centerx - surf.get_width() // 2, rect.centery - surf.get_height() // 2))

    def _draw_end_modal(
        self,
        screen: pygame.Surface,
        state: CombatState,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
        heal_note: str = "",
    ) -> None:
        """Merender overlay modal saat pertarungan berakhir Menang atau Kalah."""
        dim = pygame.Surface((self.screen_width, self.screen_height), pygame.SRCALPHA)
        dim.fill((8, 12, 22, 185))
        screen.blit(dim, (0, 0))

        box_w = 640 if self._is_large else 520
        box_h = 330 if self._is_large else 280
        box = pygame.Rect(
            self.screen_width // 2 - box_w // 2,
            self.screen_height // 2 - box_h // 2,
            box_w,
            box_h,
        )
        accent = EMERALD_CONVERGE if state.is_victory else CRIMSON_DIVERGE
        pygame.draw.rect(screen, BG_PANEL, box, border_radius=12)
        pygame.draw.rect(screen, accent, box, 2, border_radius=12)

        if state.is_victory and state.enemy.is_boss:
            title = "KAMPANYE SELESAI! BOSS TAKLUK!"
            subtitle = (
                f"Berhasil meloloskan diri dari Local Minimum dan mencapai Global Minimum "
                f"(galat {state.current_error:.6f} < {state.epsilon})!"
            )
        elif state.is_victory:
            title = "KONVERGENSI TERCAPAI!"
            subtitle = (
                f"Galat {state.current_error:.6f} < toleransi {state.epsilon}. Musuh berhasil ditaklukkan!"
            )
        else:
            title = "SISTEM DIVERGEN!"
            subtitle = "Stability sistem mencapai 0 akibat serangan musuh atau divergensi."

        t_surf = fonts["title"].render(title, True, accent)
        screen.blit(t_surf, (box.centerx - t_surf.get_width() // 2, box.top + 28))

        sy = box.top + (86 if self._is_large else 78)
        for line in _wrap_text(subtitle, fonts["small"], box.width - 56):
            s_surf = fonts["small"].render(line, True, TEXT_PRIMARY)
            screen.blit(s_surf, (box.centerx - s_surf.get_width() // 2, sy))
            sy += 24 if self._is_large else 20

        stats = (
            f"Giliran: {state.turn_number}   |   Iterasi: {state.iteration_count}   |   "
            f"Stability: {state.player_stability}/{state.max_stability}"
        )
        st_surf = fonts["mono"].render(stats, True, GOLD_ARCANE)
        screen.blit(st_surf, (box.centerx - st_surf.get_width() // 2, box.top + (176 if self._is_large else 144)))

        if state.is_victory and heal_note:
            h_surf = fonts["small"].render(heal_note, True, EMERALD_CONVERGE)
            screen.blit(h_surf, (box.centerx - h_surf.get_width() // 2, box.top + (210 if self._is_large else 174)))

        btn_w = 246 if self._is_large else 204
        btn_h = 46 if self._is_large else 42
        self._modal_reset_rect = pygame.Rect(box.left + 40, box.bottom - btn_h - 24, btn_w, btn_h)
        self._modal_next_rect = pygame.Rect(box.right - btn_w - 40, box.bottom - btn_h - 24, btn_w, btn_h)
        self._draw_button(screen, self._modal_reset_rect, "Main Lagi [R]", GOLD_ARCANE, mouse_pos, fonts["body"])
        self._draw_button(
            screen, self._modal_next_rect, "Kembali ke Peta [M]", CYAN_GLOW, mouse_pos, fonts["body"] if self._is_large else fonts["small"]
        )
