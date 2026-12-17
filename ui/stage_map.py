"""Antarmuka peta ekspedisi 5 tahap bergaya Slay the Spire berbasis Pygame.

Menampilkan graf node bercabang dari Tahap 1 hingga Tahap 5 (Boss Optimasi),
jalur terbuka/selesai/terkunci, ringkasan musuh aktif, dan kontrol pemilihan node.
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
from engine.combat.models import Enemy


def _wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    """Memecah teks panjang menjadi baris-baris yang muat di kotak briefing."""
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
        brief_h = 176 if self._is_large else 142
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
            self.brief_rect.right - (220 if self._is_large else 180) - 18,
            self.brief_rect.bottom - (46 if self._is_large else 38) - 14,
            220 if self._is_large else 180,
            46 if self._is_large else 38,
        )

        self._hovered_node_id: str | None = None
        self._anim_time: float = 0.0
        self._enemy_cache: dict[str, Enemy] = {}
        self._fonts: dict[str, pygame.font.Font] = {}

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

    def _get_enemy_info(self, enemy_id: str) -> Enemy:
        """Mengambil dan menyimpan sementara metadata musuh untuk briefing UI."""
        if enemy_id not in self._enemy_cache:
            self._enemy_cache[enemy_id] = get_enemy_by_id(enemy_id)
        return self._enemy_cache[enemy_id]

    def _node_radius(self, node: MapNode) -> int:
        """Menghitung radius visual node berdasarkan tingkatannya."""
        if node.node_type == "boss":
            return 40 if self._is_large else 31
        if node.node_type == "elite":
            return 32 if self._is_large else 25
        return 28 if self._is_large else 22

    def get_node_screen_pos(self, node: MapNode) -> tuple[int, int]:
        """Memproyeksikan koordinat normalisasi node ke posisi piksel di dalam map_rect."""
        pad_x = 56 if self._is_large else 42
        top_header_space = 74 if self._is_large else 56
        pad_bottom = 68 if self._is_large else 54
        inner_x = self.map_rect.left + pad_x
        inner_w = max(120, self.map_rect.width - 2 * pad_x)
        inner_y = self.map_rect.top + top_header_space
        inner_h = max(120, self.map_rect.height - top_header_space - pad_bottom)

        sx = int(round(inner_x + node.norm_x * inner_w))
        sy = int(round(inner_y + node.norm_y * inner_h))
        return (sx, sy)

    def update(
        self,
        mouse_pos: tuple[int, int],
        map_manager: StageMapManager,
        dt: float,
    ) -> None:
        """Memperbarui animasi denyut node terbuka dan deteksi hover."""
        if math.isfinite(dt) and dt > 0.0:
            self._anim_time += dt

        hovered: str | None = None
        for node in map_manager.nodes.values():
            nx, ny = self.get_node_screen_pos(node)
            radius = self._node_radius(node) + 10
            if math.hypot(mouse_pos[0] - nx, mouse_pos[1] - ny) <= radius:
                hovered = node.node_id
                break
        self._hovered_node_id = hovered

    def handle_event(
        self,
        event: pygame.event.Event,
        map_manager: StageMapManager,
    ) -> tuple[str, str | None]:
        """Menangani klik node, tombol aksi peta, serta pintasan [1]-[3] dan [R]."""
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
        """Merender seluruh layar peta ekspedisi 5 tahap ke screen."""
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
        """Merender bilah atas peta: judul, Stability, progres tahap, dan tombol reset."""
        bar = pygame.Rect(0, 0, self.screen_width, self.top_bar_height)
        pygame.draw.rect(screen, BG_PANEL, bar)
        pygame.draw.line(screen, BORDER_DEFAULT, (0, self.top_bar_height), (self.screen_width, self.top_bar_height), 1)

        title = "SLAY THE ERROR — PETA EKSPEDISI NUMERIK (5 TAHAP)"
        t_surf = fonts["heading"].render(title, True, CYAN_GLOW)
        screen.blit(t_surf, (22, 10))
        sub = "Pilih jalur node fungsi matematika dari Tahap 1 hingga menaklukkan Boss Optimasi."
        screen.blit(fonts["tiny"].render(sub, True, TEXT_SECONDARY), (22, 42 if self._is_large else 38))

        # Stability tersisa
        hp_x = 760 if self._is_large else 620
        hp_w = 210 if self._is_large else 170
        hp_ratio = map_manager.player_stability / max(1, map_manager.max_stability)
        hp_col = EMERALD_CONVERGE if hp_ratio > 0.5 else (AMBER_WARN if hp_ratio > 0.25 else CRIMSON_DIVERGE)
        screen.blit(
            fonts["small"].render(
                f"Stability: {map_manager.player_stability} / {map_manager.max_stability}",
                True,
                TEXT_PRIMARY,
            ),
            (hp_x, 12),
        )
        hp_bg = pygame.Rect(hp_x, 40 if self._is_large else 36, hp_w, 18)
        pygame.draw.rect(screen, BG_DEEP, hp_bg, border_radius=5)
        if hp_ratio > 0.0:
            pygame.draw.rect(
                screen,
                hp_col,
                pygame.Rect(hp_x, hp_bg.top, max(4, int(hp_w * hp_ratio)), 18),
                border_radius=5,
            )
        pygame.draw.rect(screen, BORDER_DEFAULT, hp_bg, 1, border_radius=5)

        # Progres tahap selesai
        prog_x = hp_x + hp_w + (26 if self._is_large else 18)
        prog_w = 190 if self._is_large else 160
        prog_rect = pygame.Rect(prog_x, 14, prog_w, self.top_bar_height - 28)
        pygame.draw.rect(screen, BG_CARD, prog_rect, border_radius=6)
        pygame.draw.rect(screen, GOLD_ARCANE if map_manager.is_run_victory else BORDER_DEFAULT, prog_rect, 1, border_radius=6)
        prog_txt = f"Tahap: {map_manager.current_stage} / {map_manager.total_stages}"
        p_surf = fonts["mono"].render(prog_txt, True, GOLD_ARCANE if map_manager.is_run_victory else TEXT_PRIMARY)
        screen.blit(
            p_surf,
            (prog_rect.centerx - p_surf.get_width() // 2, prog_rect.centery - p_surf.get_height() // 2),
        )

        self._draw_button(
            screen,
            self.menu_button_rect,
            "Menu Utama",
            CYAN_GLOW,
            mouse_pos,
            fonts["small"] if self._is_large else fonts["tiny"],
        )

        self._draw_button(
            screen,
            self.reset_button_rect,
            "Mulai Ulang Peta [R]",
            GOLD_ARCANE,
            mouse_pos,
            fonts["small"],
        )

    def _draw_map_area(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        mouse_pos: tuple[int, int],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender latar blueprint, pembatas 5 tahap, garis jalur, dan node interaktif."""
        m = self.map_rect
        pygame.draw.rect(screen, BG_PANEL, m, border_radius=10)

        # Grid blueprint halus di belakang peta
        step_grid = 48
        for gx in range(m.left + step_grid, m.right, step_grid):
            pygame.draw.line(screen, GRID_MINOR, (gx, m.top + 8), (gx, m.bottom - 8), 1)
        for gy in range(m.top + step_grid, m.bottom, step_grid):
            pygame.draw.line(screen, GRID_MINOR, (m.left + 8, gy), (m.right - 8, gy), 1)

        # Header kolom 5 tahap
        stage_names = ("TAHAP 1", "TAHAP 2", "TAHAP 3", "TAHAP 4", "TAHAP 5: BOSS")
        for idx, name in enumerate(stage_names):
            stage_num = idx + 1
            sample_nodes = map_manager.nodes_by_stage(stage_num)
            col_x = self.get_node_screen_pos(sample_nodes[0])[0] if sample_nodes else m.left + 100
            if idx > 0:
                prev_nodes = map_manager.nodes_by_stage(stage_num - 1)
                prev_x = self.get_node_screen_pos(prev_nodes[0])[0]
                div_x = (prev_x + col_x) // 2
                pygame.draw.line(screen, GRID_MAJOR, (div_x, m.top + 14), (div_x, m.bottom - 14), 1)

            col = GOLD_ARCANE if stage_num == 5 else (EMERALD_CONVERGE if stage_num <= map_manager.current_stage else TEXT_SECONDARY)
            h_surf = fonts["mono"].render(name, True, col)
            screen.blit(h_surf, (col_x - h_surf.get_width() // 2, m.top + 14))

        # 1. Garis penghubung antar node
        selectable_set = set(map_manager.get_selectable_node_ids())
        for node in map_manager.nodes.values():
            p1 = self.get_node_screen_pos(node)
            for next_id in node.next_nodes:
                nxt = map_manager.get_node(next_id)
                p2 = self.get_node_screen_pos(nxt)
                if map_manager.is_node_cleared(node.node_id) and map_manager.is_node_cleared(next_id):
                    line_col = EMERALD_CONVERGE
                    width = 4
                elif node.node_id == map_manager.last_cleared_node_id and next_id in selectable_set:
                    line_col = GOLD_ARCANE
                    width = 3
                else:
                    line_col = BORDER_DEFAULT
                    width = 2
                pygame.draw.line(screen, line_col, p1, p2, width)

        # 2. Node pertarungan
        selectable_list = map_manager.get_selectable_node_ids()
        for node in map_manager.nodes.values():
            self._draw_single_node(screen, map_manager, node, selectable_list, fonts)

        # 3. Banner kemenangan kampanye penuh
        if map_manager.is_run_victory:
            banner = pygame.Rect(m.left + 80, m.top + 40, m.width - 160, 82 if self._is_large else 68)
            pygame.draw.rect(screen, BG_DEEP, banner, border_radius=10)
            pygame.draw.rect(screen, EMERALD_CONVERGE, banner, 2, border_radius=10)
            win_txt = "EKSPEDISI SELESAI! SELURUH 5 TAHAP & BOSS OPTIMASI BERHASIL DITAKLUKKAN!"
            w_surf = fonts["heading"].render(win_txt, True, EMERALD_CONVERGE)
            screen.blit(w_surf, (banner.centerx - w_surf.get_width() // 2, banner.top + 10))
            self.victory_reset_rect = pygame.Rect(
                banner.centerx - 125, banner.bottom - 38, 250, 32
            )
            self._draw_button(
                screen,
                self.victory_reset_rect,
                "Mulai Ekspedisi Baru [R]",
                GOLD_ARCANE,
                mouse_pos,
                fonts["small"],
            )

        pygame.draw.rect(screen, BORDER_DEFAULT, m, 1, border_radius=10)

    def _draw_single_node(
        self,
        screen: pygame.Surface,
        map_manager: StageMapManager,
        node: MapNode,
        selectable_list: list[str],
        fonts: dict[str, pygame.font.Font],
    ) -> None:
        """Merender satu node peta beserta status terbuka/selesai/terkunci dan labelnya."""
        pos = self.get_node_screen_pos(node)
        base_r = self._node_radius(node)
        is_sel = node.node_id in selectable_list
        is_cleared = map_manager.is_node_cleared(node.node_id)
        is_skipped = map_manager.is_node_skipped(node.node_id)
        is_hovered = self._hovered_node_id == node.node_id

        r = base_r + (4 if is_hovered else 0)

        if is_cleared:
            fill_col = BG_CARD_HOVER
            ring_col = EMERALD_CONVERGE
            text_col = EMERALD_CONVERGE
        elif is_sel:
            fill_col = BG_CARD_HOVER if is_hovered else BG_CARD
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

        # Denyut lingkaran luar untuk node yang terbuka
        if is_sel:
            pulse = r + 7 + int(round(3.5 * math.sin(4.5 * self._anim_time)))
            halo = pygame.Surface((pulse * 2 + 6, pulse * 2 + 6), pygame.SRCALPHA)
            pygame.draw.circle(
                halo,
                (*ring_col, 70),
                (pulse + 3, pulse + 3),
                pulse,
                3,
            )
            screen.blit(halo, (pos[0] - pulse - 3, pos[1] - pulse - 3))

        pygame.draw.circle(screen, fill_col, pos, r)
        pygame.draw.circle(screen, ring_col, pos, r, 3 if (is_sel or is_cleared) else 2)

        if node.node_type in ("elite", "boss"):
            inner_col = GOLD_ARCANE if node.node_type == "boss" else VIOLET_METHOD
            pygame.draw.circle(screen, inner_col, pos, max(8, r - 6), 1)

        # Ikon tengah node
        if is_cleared:
            icon = "OK"
            icon_col = EMERALD_CONVERGE
        elif node.node_type == "boss":
            icon = "BOSS"
            icon_col = GOLD_ARCANE if is_sel else CRIMSON_DIVERGE
        elif node.node_type == "elite":
            icon = "ELT"
            icon_col = GOLD_ARCANE if is_sel else VIOLET_METHOD
        else:
            icon = f"T{node.stage}"
            icon_col = CYAN_GLOW if is_sel else text_col

        i_surf = fonts["mono"].render(icon, True, icon_col)
        screen.blit(i_surf, (pos[0] - i_surf.get_width() // 2, pos[1] - i_surf.get_height() // 2))

        # Badge hotkey [1], [2], [3] di atas node yang dapat dipilih
        if is_sel:
            hk_idx = selectable_list.index(node.node_id) + 1
            hk_surf = fonts["mono_tiny"].render(f"[{hk_idx}]", True, GOLD_ARCANE)
            screen.blit(hk_surf, (pos[0] - hk_surf.get_width() // 2, pos[1] - r - 20))

        # Judul & modul di bawah node
        lbl_surf = fonts["tiny"].render(node.title, True, text_col)
        screen.blit(lbl_surf, (pos[0] - lbl_surf.get_width() // 2, pos[1] + r + 6))
        mod_surf = fonts["mono_tiny"].render(node.module_tag, True, ring_col if is_sel else TEXT_MUTED)
        screen.blit(mod_surf, (pos[0] - mod_surf.get_width() // 2, pos[1] + r + 24))

    def _resolve_preview_node_id(self, map_manager: StageMapManager) -> str | None:
        """Menentukan node yang ditampilkan di panel briefing bawah."""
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
        """Merender panel informasi musuh dan aksi node pada bagian bawah peta."""
        b = self.brief_rect
        pygame.draw.rect(screen, BG_PANEL, b, border_radius=10)

        node_id = self._resolve_preview_node_id(map_manager)
        if node_id is None:
            pygame.draw.rect(screen, BORDER_DEFAULT, b, 1, border_radius=10)
            return

        node = map_manager.get_node(node_id)
        enemy = self._get_enemy_info(node.enemy_id)
        is_sel = map_manager.is_node_selectable(node_id)
        is_cleared = map_manager.is_node_cleared(node_id)

        border_col = (
            GOLD_ARCANE
            if is_sel
            else (EMERALD_CONVERGE if is_cleared else BORDER_DEFAULT)
        )
        pygame.draw.rect(screen, border_col, b, 2 if is_sel else 1, border_radius=10)

        x = b.left + 20
        text_max_w = b.width - 280

        # Tier pill + Nama musuh
        tier_txt, tier_col = (
            ("BOSS FINAL", CRIMSON_DIVERGE)
            if node.node_type == "boss"
            else (("ELITE", VIOLET_METHOD) if node.node_type == "elite" else ("PERTARUNGAN", CYAN_GLOW))
        )
        t_surf = fonts["mono_tiny"].render(f"TAHAP {node.stage}/5  |  {tier_txt}", True, tier_col)
        t_rect = pygame.Rect(x, b.top + 12, t_surf.get_width() + 16, 24)
        pygame.draw.rect(screen, BG_DEEP, t_rect, border_radius=5)
        pygame.draw.rect(screen, tier_col, t_rect, 1, border_radius=5)
        screen.blit(t_surf, (t_rect.left + 8, t_rect.centery - t_surf.get_height() // 2))

        name_surf = fonts["heading"].render(enemy.name, True, TEXT_PRIMARY)
        screen.blit(name_surf, (t_rect.right + 14, b.top + 10))

        # Rumus matematika & deskripsi musuh
        screen.blit(
            fonts["mono"].render(f"Sistem: {enemy.formula_str}   |   Target galat < {enemy.epsilon}", True, CYAN_GLOW),
            (x, b.top + (46 if self._is_large else 42)),
        )

        dy = b.top + (74 if self._is_large else 66)
        line_h = 21 if self._is_large else 18
        for line in _wrap_text(enemy.description, fonts["small"], text_max_w)[:3]:
            screen.blit(fonts["small"].render(line, True, TEXT_SECONDARY), (x, dy))
            dy += line_h

        # Status & tombol Bertarung di sisi kanan panel briefing
        active_id = map_manager.active_node_id
        active_node = map_manager.nodes.get(active_id) if active_id is not None else None
        target_node = map_manager.nodes.get(node_id)
        same_stage_locked = (
            not is_sel
            and not is_cleared
            and active_node is not None
            and target_node is not None
            and target_node.stage == active_node.stage
        )

        if is_sel:
            sel_list = map_manager.get_selectable_node_ids()
            idx_num = sel_list.index(node_id) + 1
            if active_id == node_id:
                status_lbl = f"SEDANG BERTARUNG — Lanjutkan Node Ini [{idx_num}]!"
                btn_lbl = f"Lanjutkan [{idx_num}]"
            else:
                status_lbl = f"TERBUKA — Klik Node atau Tekan [{idx_num}]!"
                btn_lbl = f"Bertarung [{idx_num}]"
            status_col = GOLD_ARCANE
            self._draw_button(
                screen,
                self._fight_button_rect,
                btn_lbl,
                EMERALD_CONVERGE,
                mouse_pos,
                fonts["body"],
            )
        elif is_cleared:
            status_lbl = "SUDAH DITAKLUKKAN (Kalibrasi Selesai)"
            status_col = EMERALD_CONVERGE
        elif same_stage_locked:
            status_lbl = "TERKUNCI — Sudah memilih jalur lain di tahap ini"
            status_col = TEXT_MUTED
        else:
            status_lbl = "TERKUNCI — Selesaikan tahap sebelumnya"
            status_col = TEXT_MUTED

        st_surf = fonts["small"].render(status_lbl, True, status_col)
        screen.blit(st_surf, (b.right - st_surf.get_width() - 20, b.top + 18))

    @staticmethod
    def _draw_button(
        screen: pygame.Surface,
        rect: pygame.Rect,
        text: str,
        accent: tuple[int, int, int],
        mouse_pos: tuple[int, int],
        font: pygame.font.Font,
    ) -> None:
        """Menggambar tombol peta dengan efek hover."""
        hovered = rect.collidepoint(mouse_pos)
        pygame.draw.rect(screen, BG_CARD_HOVER if hovered else BG_CARD, rect, border_radius=6)
        pygame.draw.rect(screen, accent, rect, 2 if hovered else 1, border_radius=6)
        surf = font.render(text, True, TEXT_PRIMARY if hovered else accent)
        screen.blit(surf, (rect.centerx - surf.get_width() // 2, rect.centery - surf.get_height() // 2))
