"""Antarmuka peta ekspedisi 5 tahap bergaya Slay the Spire (Astral Parchment RPG).

Menampilkan latar perkamen bintang (bg_map.png), graf jalur bercabang bercahaya,
ikon RPG vektor pada setiap node (pedang, bintang Elite, mahkota Boss, centang),
cincin rune berdenyut, serta panel briefing bawah dengan potret sprite musuh.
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
    FONT_SIZE_TITLE,
    GOLD_ARCANE,
    GRID_MAJOR,
    GRID_MINOR,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)
from data.enemies import get_enemy_by_id
from engine.combat.map_manager import MapNode, StageMapManager
from engine.combat.models import Enemy, EnemyType
from ui.actors import draw_enemy_portrait
from ui.assets import (
    blend_rgb,
    draw_arcane_panel,
    draw_corner_filigree,
    draw_node_rpg_icon,
    draw_ornate_button,
    draw_rpg_bar,
    draw_rune_ring,
)
from ui.backdrops import get_map_backdrop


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


def _draw_animated_path(
    surface: pygame.Surface,
    p1: tuple[int, int],
    p2: tuple[int, int],
    color: tuple[int, int, int],
    width: int,
    anim_time: float,
    *,
    animated: bool = False,
) -> None:
    """Menggambar jalur penghubung bergaya garis rute perkamen / energi emas."""
    dx, dy = p2[0] - p1[0], p2[1] - p1[1]
    dist = math.hypot(dx, dy)
    if dist < 2.0:
        return
    ux, uy = dx / dist, dy / dist
    if not animated:
        dash, gap = 10, 8
        pos = 0.0
        while pos < dist:
            end = min(dist, pos + dash)
            s = (int(p1[0] + ux * pos), int(p1[1] + uy * pos))
            e = (int(p1[0] + ux * end), int(p1[1] + uy * end))
            pygame.draw.line(surface, color, s, e, width)
            pos += dash + gap
        return

    # Jalur aktif menyala + kilau titik bergerak menuju node terbuka
    glow = pygame.Surface(surface.get_size(), pygame.SRCALPHA)
    pygame.draw.line(glow, (*color, 72), p1, p2, width + 6)
    surface.blit(glow, (0, 0))
    pygame.draw.line(surface, color, p1, p2, width)
    phase = (anim_time * 0.55) % 1.0
    for k in range(3):
        frac = (phase + k / 3.0) % 1.0
        px = int(p1[0] + dx * frac)
        py = int(p1[1] + dy * frac)
        pygame.draw.circle(surface, TEXT_PRIMARY, (px, py), 3)


class StageMapUI:
    """Merender dan menangani pemilihan node 5 tahap bergaya Slay the Spire."""

    def __init__(
        self,
        screen_width: int = SCREEN_WIDTH,
        screen_height: int = SCREEN_HEIGHT,
    ) -> None:
        self.screen_width = screen_width
        self.screen_height = screen_height
        self._is_large = screen_width >= 1450 and screen_height >= 800

        self.top_bar_height = 76 if self._is_large else 64
        margin_x = 22 if self._is_large else 18
        brief_h = 182 if self._is_large else 148
        self.brief_rect = pygame.Rect(
            margin_x,
            screen_height - brief_h - 14,
            screen_width - 2 * margin_x,
            brief_h,
        )
        map_top = self.top_bar_height + 14
        map_h = max(240, self.brief_rect.top - map_top - 14)
        self.map_rect = pygame.Rect(margin_x, map_top, screen_width - 2 * margin_x, map_h)

        rst_w = 216 if self._is_large else 176
        rst_h = 44 if self._is_large else 38
        self.reset_button_rect = pygame.Rect(
            screen_width - rst_w - margin_x,
            (self.top_bar_height - rst_h) // 2,
            rst_w,
            rst_h,
        )
        menu_w = 136 if self._is_large else 104
        self.menu_button_rect = pygame.Rect(
            self.reset_button_rect.left - menu_w - 12,
            self.reset_button_rect.top,
            menu_w,
            self.reset_button_rect.height,
        )
        self.victory_reset_rect = pygame.Rect(
            self.map_rect.centerx - 130,
            self.map_rect.top + (68 if self._is_large else 52),
            260,
            40,
        )
        self._fight_button_rect = pygame.Rect(
            self.brief_rect.right - (228 if self._is_large else 184) - 18,
            self.brief_rect.bottom - (48 if self._is_large else 38) - 16,
            228 if self._is_large else 184,
            48 if self._is_large else 38,
        )

        self._hovered_node_id: str | None = None
        self._anim_time: float = 0.0
        self._enemy_cache: dict[str, Enemy] = {}
        self._fonts: dict[str, pygame.font.Font] = {}

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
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

    def _get_enemy_info(self, enemy_id: str) -> Enemy:
        if enemy_id not in self._enemy_cache:
            self._enemy_cache[enemy_id] = get_enemy_by_id(enemy_id)
        return self._enemy_cache[enemy_id]

    def _node_radius(self, node: MapNode) -> int:
        if node.node_type == "boss":
            return 42 if self._is_large else 32
        if node.node_type == "elite":
            return 33 if self._is_large else 26
        return 29 if self._is_large else 23

    def get_node_screen_pos(self, node: MapNode) -> tuple[int, int]:
        pad_x = 58 if self._is_large else 42
        top_header_space = 74 if self._is_large else 56
        pad_bottom = 68 if self._is_large else 54
        inner_x = self.map_rect.left + pad_x
        inner_w = max(120, self.map_rect.width - 2 * pad_x)
        inner_y = self.map_rect.top + top_header_space
        inner_h = max(120, self.map_rect.height - top_header_space - pad_bottom)
        return (
            int(round(inner_x + node.norm_x * inner_w)),
            int(round(inner_y + node.norm_y * inner_h)),
        )

    def update(
        self,
        mouse_pos: tuple[int, int],
        map_manager: StageMapManager,
        dt: float,
    ) -> None:
        if math.isfinite(dt) and dt > 0.0:
            self._anim_time += dt

        hovered: str | None = None
        for node in map_manager.nodes.values():
            nx, ny = self.get_node_screen_pos(node)
            if math.hypot(mouse_pos[0] - nx, mouse_pos[1] - ny) <= self._node_radius(node) + 10:
                hovered = node.node_id
                break
        self._hovered_node_id = hovered

    def handle_event(
        self,
        event: pygame.event.Event,
        map_manager: StageMapManager,
    ) -> tuple[str, str | None]:
        selectable = map_manager.get_selectable_node_ids()

        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_r:
                return ("reset_map", None)
            if pygame.K_1 <= event.key <= pygame.K_3:
                idx = event.key - pygame.K_1
                if idx < len(selectable):
                    return ("select_node", selectable[idx])
            if event.key in (pygame.K_RETURN, pygame.K_SPACE) and selectable:
                return ("select_node", selectable[0])

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self.menu_button_rect.collidepoint(event.pos):
                return ("open_title", None)
            if self.reset_button_rect.collidepoint(event.pos):
                return ("reset_map", None)
            if map_manager.is_run_victory and self.victory_reset_rect.collidepoint(event.pos):
                return ("reset_map", None)

            for nid in selectable:
                node = map_manager.get_node(nid)
                nx, ny = self.get_node_screen_pos(node)
                if math.hypot(event.pos[0] - nx, event.pos[1] - ny) <= self._node_radius(node) + 10:
                    return ("select_node", nid)

            preview_id = self._resolve_preview_node_id(map_manager)
            if (
                preview_id is not None
                and map_manager.is_node_selectable(preview_id)
                and self._fight_button_rect.collidepoint(event.pos)
            ):
                return ("select_node", preview_id)

        return ("", None)

    def render(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        mouse_pos: tuple[int, int],
    ) -> None:
        fonts = self._get_fonts()
        screen.fill(BG_DEEP)
        self._draw_top_bar(screen, map_manager, mouse_pos, fonts)
        self._draw_map_area(screen, map_manager, mouse_pos, fonts)
        self._draw_briefing_panel(screen, map_manager, mouse_pos, fonts)

    def _draw_top_bar(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        bar = pygame.Rect(0, 0, self.screen_width, self.top_bar_height)
        pygame.draw.rect(screen, (13, 19, 36), bar)
        pygame.draw.line(screen, GOLD_ARCANE, (0, self.top_bar_height - 1), (self.screen_width, self.top_bar_height - 1), 1)

        title = "PETA EKSPEDISI MENARA KONVERGENSI (5 TAHAP)"
        screen.blit(fonts["heading"].render(title, True, GOLD_ARCANE), (22, 10))
        sub = "Pilih jalur anomali dari Tahap 1 hingga menaklukkan Boss Optimasi Lembah Ganda."
        screen.blit(fonts["tiny"].render(sub, True, TEXT_SECONDARY), (22, 42 if self._is_large else 38))

        hp_x = 760 if self._is_large else 620
        hp_w = 210 if self._is_large else 170
        hp_ratio = map_manager.player_stability / max(1, map_manager.max_stability)
        hp_col = EMERALD_CONVERGE if hp_ratio > 0.5 else (AMBER_WARN if hp_ratio > 0.25 else CRIMSON_DIVERGE)
        screen.blit(
            fonts["small"].render(f"Stability: {map_manager.player_stability} / {map_manager.max_stability}", True, TEXT_PRIMARY),
            (hp_x, 12),
        )
        draw_rpg_bar(screen, pygame.Rect(hp_x, 40 if self._is_large else 36, hp_w, 18), hp_ratio, hp_col, border_color=hp_col)

        prog_x = hp_x + hp_w + (26 if self._is_large else 18)
        prog_w = 190 if self._is_large else 160
        prog_rect = pygame.Rect(prog_x, 14, prog_w, self.top_bar_height - 28)
        pygame.draw.rect(screen, BG_CARD, prog_rect, border_radius=7)
        pygame.draw.rect(screen, GOLD_ARCANE if map_manager.is_run_victory else BORDER_DEFAULT, prog_rect, 1, border_radius=7)
        p_surf = fonts["mono"].render(
            f"Tahap: {map_manager.current_stage} / {map_manager.total_stages}",
            True,
            GOLD_ARCANE if map_manager.is_run_victory else TEXT_PRIMARY,
        )
        screen.blit(p_surf, (prog_rect.centerx - p_surf.get_width() // 2, prog_rect.centery - p_surf.get_height() // 2))

        draw_ornate_button(
            screen,
            self.menu_button_rect,
            "Menu Utama",
            CYAN_GLOW,
            self.menu_button_rect.collidepoint(mouse_pos),
            fonts["small"] if self._is_large else fonts["tiny"],
            radius=7,
        )
        draw_ornate_button(
            screen,
            self.reset_button_rect,
            "Mulai Ulang Peta [R]",
            GOLD_ARCANE,
            self.reset_button_rect.collidepoint(mouse_pos),
            fonts["small"],
            radius=7,
        )

    def _draw_map_area(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        m = self.map_rect
        map_art = get_map_backdrop(m.width, m.height)
        screen.blit(map_art, m.topleft)

        # Header kolom 5 tahap
        stage_names = ("TAHAP I", "TAHAP II", "TAHAP III", "TAHAP IV", "TAHAP V • BOSS")
        for idx, name in enumerate(stage_names):
            stage_num = idx + 1
            sample_nodes = map_manager.nodes_by_stage(stage_num)
            col_x = self.get_node_screen_pos(sample_nodes[0])[0] if sample_nodes else m.left + 100
            if idx > 0:
                prev_nodes = map_manager.nodes_by_stage(stage_num - 1)
                prev_x = self.get_node_screen_pos(prev_nodes[0])[0]
                div_x = (prev_x + col_x) // 2
                pygame.draw.line(screen, GRID_MAJOR, (div_x, m.top + 18), (div_x, m.bottom - 18), 1)

            col = GOLD_ARCANE if stage_num == 5 else (EMERALD_CONVERGE if stage_num <= map_manager.current_stage else TEXT_SECONDARY)
            h_surf = fonts["mono"].render(name, True, col)
            pill = pygame.Rect(col_x - h_surf.get_width() // 2 - 12, m.top + 12, h_surf.get_width() + 24, 26)
            pygame.draw.rect(screen, BG_DEEP, pill, border_radius=13)
            pygame.draw.rect(screen, col, pill, 1, border_radius=13)
            screen.blit(h_surf, (pill.centerx - h_surf.get_width() // 2, pill.centery - h_surf.get_height() // 2))

        # 1. Jalur penghubung antar node
        selectable_set = set(map_manager.get_selectable_node_ids())
        for node in map_manager.nodes.values():
            p1 = self.get_node_screen_pos(node)
            for next_id in node.next_nodes:
                nxt = map_manager.get_node(next_id)
                p2 = self.get_node_screen_pos(nxt)
                if map_manager.is_node_cleared(node.node_id) and map_manager.is_node_cleared(next_id):
                    _draw_animated_path(screen, p1, p2, EMERALD_CONVERGE, 4, self._anim_time, animated=True)
                elif node.node_id == map_manager.last_cleared_node_id and next_id in selectable_set:
                    _draw_animated_path(screen, p1, p2, GOLD_ARCANE, 3, self._anim_time, animated=True)
                else:
                    _draw_animated_path(screen, p1, p2, BORDER_DEFAULT, 2, self._anim_time, animated=False)

        # 2. Node pertarungan dengan ikon RPG vektor
        selectable_list = map_manager.get_selectable_node_ids()
        for node in map_manager.nodes.values():
            self._draw_single_node(screen, map_manager, node, selectable_list, fonts)

        # 3. Banner kemenangan kampanye penuh
        if map_manager.is_run_victory:
            banner = pygame.Rect(m.left + 80, m.top + 48, m.width - 160, 88 if self._is_large else 72)
            draw_arcane_panel(screen, banner, fill=(14, 24, 34), alpha=245, border=EMERALD_CONVERGE, accent=GOLD_ARCANE, radius=12)
            win_txt = "EKSPEDISI SELESAI! SELURUH 5 TAHAP & BOSS OPTIMASI DITAKLUKKAN!"
            w_surf = fonts["heading"].render(win_txt, True, EMERALD_CONVERGE)
            screen.blit(w_surf, (banner.centerx - w_surf.get_width() // 2, banner.top + 12))
            self.victory_reset_rect = pygame.Rect(banner.centerx - 130, banner.bottom - 42, 260, 34)
            draw_ornate_button(
                screen,
                self.victory_reset_rect,
                "Mulai Ekspedisi Baru [R]",
                GOLD_ARCANE,
                self.victory_reset_rect.collidepoint(mouse_pos),
                fonts["small"],
                radius=7,
            )

        pygame.draw.rect(screen, GOLD_ARCANE, m, 2, border_radius=12)
        draw_corner_filigree(screen, m, GOLD_ARCANE, size=14)

    def _draw_single_node(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        node: MapNode,
        selectable_list: list[str],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        pos = self.get_node_screen_pos(node)
        base_r = self._node_radius(node)
        is_sel = node.node_id in selectable_list
        is_cleared = map_manager.is_node_cleared(node.node_id)
        is_skipped = map_manager.is_node_skipped(node.node_id)
        is_hovered = self._hovered_node_id == node.node_id

        r = base_r + (5 if is_hovered else 0)

        if is_cleared:
            fill_col = blend_rgb(BG_CARD, EMERALD_CONVERGE, 0.24)
            ring_col = EMERALD_CONVERGE
            text_col = EMERALD_CONVERGE
        elif is_sel:
            fill_col = blend_rgb(BG_CARD_HOVER, GOLD_ARCANE if node.node_type != "combat" else CYAN_GLOW, 0.22 if is_hovered else 0.12)
            ring_col = GOLD_ARCANE if node.node_type in ("elite", "boss") else CYAN_GLOW
            text_col = TEXT_PRIMARY
        elif is_skipped:
            fill_col = BG_DEEP
            ring_col = GRID_MAJOR
            text_col = TEXT_MUTED
        else:
            fill_col = BG_DEEP
            ring_col = VIOLET_METHOD if node.node_type == "elite" else (CRIMSON_DIVERGE if node.node_type == "boss" else BORDER_DEFAULT)
            text_col = TEXT_SECONDARY

        if is_sel:
            draw_rune_ring(screen, pos, r + 13, self._anim_time * 1.1, ring_col, alpha=145, ticks=12)

        pygame.draw.circle(screen, BG_DEEP, pos, r + 3)
        pygame.draw.circle(screen, fill_col, pos, r)
        pygame.draw.circle(screen, ring_col, pos, r, 3 if (is_sel or is_cleared) else 2)

        icon_col = (
            EMERALD_CONVERGE
            if is_cleared
            else (GOLD_ARCANE if node.node_type == "boss" else (VIOLET_METHOD if node.node_type == "elite" else (CYAN_GLOW if is_sel else text_col)))
        )
        draw_node_rpg_icon(screen, pos, node.node_type, icon_col, size=int(r * 0.48), cleared=is_cleared)

        if is_sel:
            hk_idx = selectable_list.index(node.node_id) + 1
            hk_surf = fonts["mono_tiny"].render(f"[{hk_idx}]", True, GOLD_ARCANE)
            hk_bg = pygame.Rect(pos[0] - hk_surf.get_width() // 2 - 6, pos[1] - r - 26, hk_surf.get_width() + 12, 20)
            pygame.draw.rect(screen, BG_DEEP, hk_bg, border_radius=5)
            pygame.draw.rect(screen, GOLD_ARCANE, hk_bg, 1, border_radius=5)
            screen.blit(hk_surf, (hk_bg.left + 6, hk_bg.top + 2))

        lbl_surf = fonts["tiny"].render(node.title, True, text_col)
        lbl_bg = pygame.Rect(pos[0] - lbl_surf.get_width() // 2 - 6, pos[1] + r + 5, lbl_surf.get_width() + 12, 19)
        pygame.draw.rect(screen, (10, 14, 26), lbl_bg, border_radius=4)
        screen.blit(lbl_surf, (pos[0] - lbl_surf.get_width() // 2, pos[1] + r + 6))

        mod_surf = fonts["mono_tiny"].render(node.module_tag, True, ring_col if is_sel else TEXT_MUTED)
        screen.blit(mod_surf, (pos[0] - mod_surf.get_width() // 2, pos[1] + r + 25))

    def _resolve_preview_node_id(self, map_manager: StageMapManager) -> str | None:
        if self._hovered_node_id is not None and self._hovered_node_id in map_manager.nodes:
            return self._hovered_node_id
        selectable = map_manager.get_selectable_node_ids()
        if selectable:
            return selectable[0]
        if map_manager.is_run_victory:
            return "s5_boss"
        return map_manager.last_cleared_node_id

    def _draw_briefing_panel(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        b = self.brief_rect
        node_id = self._resolve_preview_node_id(map_manager)
        if node_id is None:
            draw_arcane_panel(screen, b, fill=(14, 20, 36), alpha=244, border=BORDER_DEFAULT, accent=GOLD_ARCANE, radius=10)
            return

        node = map_manager.get_node(node_id)
        enemy = self._get_enemy_info(node.enemy_id)
        is_sel = map_manager.is_node_selectable(node_id)
        is_cleared = map_manager.is_node_cleared(node_id)
        border_col = GOLD_ARCANE if is_sel else (EMERALD_CONVERGE if is_cleared else BORDER_DEFAULT)
        draw_arcane_panel(screen, b, fill=(14, 20, 36), alpha=244, border=border_col, accent=GOLD_ARCANE, radius=10)

        # Medallion Potret Hidup Entitas Musuh (100% prosedural beranimasi!)
        portrait_sz = 134 if self._is_large else 108
        portrait_rect = pygame.Rect(b.left + 18, b.centery - portrait_sz // 2, portrait_sz, portrait_sz)
        pygame.draw.rect(screen, BG_DEEP, portrait_rect, border_radius=10)
        tier_col = (
            CRIMSON_DIVERGE
            if node.node_type == "boss"
            else (VIOLET_METHOD if node.node_type == "elite" else CYAN_GLOW)
        )
        draw_enemy_portrait(screen, portrait_rect.inflate(-6, -6), enemy, self._anim_time)
        pygame.draw.rect(screen, tier_col, portrait_rect, 2, border_radius=10)

        x = portrait_rect.right + 18
        text_max_w = max(240, self._fight_button_rect.left - x - 20)

        tier_txt = "BOSS FINAL" if node.node_type == "boss" else ("ELITE" if node.node_type == "elite" else "PERTARUNGAN")
        t_surf = fonts["mono_tiny"].render(f"TAHAP {node.stage}/5  |  {tier_txt}", True, tier_col)
        t_rect = pygame.Rect(x, b.top + 14, t_surf.get_width() + 16, 24)
        pygame.draw.rect(screen, BG_DEEP, t_rect, border_radius=5)
        pygame.draw.rect(screen, tier_col, t_rect, 1, border_radius=5)
        screen.blit(t_surf, (t_rect.left + 8, t_rect.centery - t_surf.get_height() // 2))

        name_surf = fonts["heading"].render(enemy.name, True, GOLD_ARCANE if enemy.is_boss else TEXT_PRIMARY)
        screen.blit(name_surf, (t_rect.right + 14, b.top + 12))

        screen.blit(
            fonts["mono"].render(f"Sistem: {enemy.formula_str}   |   Target galat < {enemy.epsilon:g}", True, CYAN_GLOW),
            (x, b.top + (48 if self._is_large else 44)),
        )

        dy = b.top + (78 if self._is_large else 68)
        line_h = 22 if self._is_large else 18
        for line in _wrap_text(enemy.description, fonts["small"], text_max_w)[:3]:
            screen.blit(fonts["small"].render(line, True, TEXT_SECONDARY), (x, dy))
            dy += line_h

        active_id = map_manager.active_node_id
        active_node = map_manager.nodes.get(active_id) if active_id is not None else None
        same_stage_locked = (
            not is_sel
            and not is_cleared
            and active_node is not None
            and node.stage == active_node.stage
        )

        if is_sel:
            sel_list = map_manager.get_selectable_node_ids()
            idx_num = sel_list.index(node_id) + 1
            if active_id == node_id:
                status_lbl = f"SEDANG BERTARUNG — Lanjutkan [{idx_num}]!"
                btn_lbl = f"Lanjutkan [{idx_num}]"
            else:
                status_lbl = f"TERBUKA — Klik Node / Tekan [{idx_num}]!"
                btn_lbl = f"Masuk Duel [{idx_num}]"
            status_col = GOLD_ARCANE
            draw_ornate_button(
                screen,
                self._fight_button_rect,
                btn_lbl,
                EMERALD_CONVERGE,
                self._fight_button_rect.collidepoint(mouse_pos),
                fonts["body"],
                radius=8,
            )
        elif is_cleared:
            status_lbl = "SUDAH DITAKLUKKAN"
            status_col = EMERALD_CONVERGE
        elif same_stage_locked:
            status_lbl = "TERKUNCI — Jalur lain dipilih"
            status_col = TEXT_MUTED
        else:
            status_lbl = "TERKUNCI — Selesaikan tahap sebelumnya"
            status_col = TEXT_MUTED

        st_surf = fonts["small"].render(status_lbl, True, status_col)
        screen.blit(st_surf, (b.right - st_surf.get_width() - 20, b.top + 18))
