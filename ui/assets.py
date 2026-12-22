"""Manajer aset sprite & primitif antarmuka bergaya Arcane Grimoire RPG (Slay the Spire).

Menyediakan pemuatan sprite lazy & aman dengan cache skala halus, serta
fungsi penggambaran panel berfiligri emas, tombol metalik, orb energi FLOPS
berputar, ikon intent musuh, dan bar status RPG.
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
    GOLD_ARCANE,
    TEXT_MUTED,
    TEXT_PRIMARY,
    TEXT_SECONDARY,
    VIOLET_METHOD,
)

def clear_asset_cache() -> None:
    """Mengosongkan cache latar belakang prosedural saat display diinisialisasi ulang."""
    from ui.backdrops import clear_backdrop_cache

    clear_backdrop_cache()


def blend_rgb(
    base: tuple[int, int, int],
    accent: tuple[int, int, int],
    weight: float,
) -> tuple[int, int, int]:
    """Mencampurkan dua warna RGB secara linear dengan bobot [0.0, 1.0]."""
    w = max(0.0, min(1.0, float(weight)))
    return (
        int(round(base[0] * (1.0 - w) + accent[0] * w)),
        int(round(base[1] * (1.0 - w) + accent[1] * w)),
        int(round(base[2] * (1.0 - w) + accent[2] * w)),
    )


def draw_soft_glow(
    surface: pygame.Surface,
    center: tuple[int, int],
    radius: int,
    color: tuple[int, int, int],
    peak_alpha: int = 85,
    steps: int = 10,
) -> None:
    """Menggambar pendaran cahaya radial lembut (smooth falloff, tanpa tepi lingkaran keras)."""
    if radius < 4 or peak_alpha <= 0:
        return
    size = radius * 2 + 4
    layer = pygame.Surface((size, size), pygame.SRCALPHA)
    c = size // 2
    n = max(3, int(steps))
    for i in range(n, 0, -1):
        frac = i / n
        r = max(1, int(round(radius * frac)))
        # Peluruhan kuadratik agar tepi luar benar-benar menyatu halus ke latar belakang
        a = max(1, int(round((peak_alpha / n) * ((1.0 - frac * 0.72) ** 1.6) * 2.2)))
        pygame.draw.circle(layer, (*color, min(255, a)), (c, c), r)
    surface.blit(layer, (center[0] - c, center[1] - c))


def draw_corner_filigree(
    surface: pygame.Surface,
    rect: pygame.Rect,
    color: tuple[int, int, int] = GOLD_ARCANE,
    size: int = 10,
) -> None:
    """Menggambar ornamen sudut geometris khas Grimoire / Arcane Blueprint."""
    s = max(4, min(size, rect.width // 4, rect.height // 4))
    l, t, r, b = rect.left + 3, rect.top + 3, rect.right - 4, rect.bottom - 4

    # 4 siku sudut beraksen emas
    corners = (
        ((l, t + s), (l, t), (l + s, t)),
        ((r - s, t), (r, t), (r, t + s)),
        ((l, b - s), (l, b), (l + s, b)),
        ((r - s, b), (r, b), (r, b - s)),
    )
    for p1, p2, p3 in corners:
        pygame.draw.lines(surface, color, False, (p1, p2, p3), 2)

    # Berlian kecil di tiap sudut
    for cx, cy in ((l + 2, t + 2), (r - 2, t + 2), (l + 2, b - 2), (r - 2, b - 2)):
        pygame.draw.circle(surface, color, (cx, cy), 2)


def draw_arcane_panel(
    surface: pygame.Surface,
    rect: pygame.Rect,
    *,
    fill: tuple[int, int, int] = BG_PANEL,
    alpha: int = 236,
    border: tuple[int, int, int] = BORDER_DEFAULT,
    accent: tuple[int, int, int] = GOLD_ARCANE,
    radius: int = 10,
    filigree: bool = True,
    top_highlight: bool = True,
) -> None:
    """Menggambar panel kaca gelap berbingkai ganda & filigri ala Grimoire RPG."""
    if rect.width < 4 or rect.height < 4:
        return

    panel_surf = pygame.Surface(rect.size, pygame.SRCALPHA)
    a = max(0, min(255, int(alpha)))
    pygame.draw.rect(
        panel_surf,
        (*fill, a),
        pygame.Rect(0, 0, rect.width, rect.height),
        border_radius=radius,
    )
    if top_highlight and rect.height >= 24:
        hl_col = blend_rgb(fill, (255, 255, 255), 0.14)
        pygame.draw.rect(
            panel_surf,
            (*hl_col, min(70, a // 3)),
            pygame.Rect(2, 2, rect.width - 4, min(18, rect.height // 4)),
            border_top_left_radius=max(1, radius - 1),
            border_top_right_radius=max(1, radius - 1),
        )
    surface.blit(panel_surf, rect.topleft)

    # Bingkai luar & garis dalam tipis
    pygame.draw.rect(surface, border, rect, 2, border_radius=radius)
    inner = rect.inflate(-6, -6)
    if inner.width > 8 and inner.height > 8:
        inner_col = blend_rgb(fill, accent, 0.35)
        pygame.draw.rect(surface, inner_col, inner, 1, border_radius=max(2, radius - 3))
    if filigree and rect.width >= 48 and rect.height >= 48:
        draw_corner_filigree(surface, rect, accent, size=10)


def draw_ornate_button(
    surface: pygame.Surface,
    rect: pygame.Rect,
    label: str,
    accent: tuple[int, int, int],
    hovered: bool,
    font: pygame.font.Font,
    *,
    selected: bool = False,
    disabled: bool = False,
    radius: int = 8,
    diamonds: bool = True,
) -> None:
    """Menggambar tombol RPG metalik ber-bevel dengan pendaran hover & aksen emas."""
    active = hovered or selected
    if disabled:
        base_fill = BG_DEEP
        rim = BORDER_DEFAULT
        txt_col = TEXT_MUTED
    else:
        base_fill = blend_rgb(BG_CARD_HOVER, accent, 0.22) if active else blend_rgb(BG_CARD, accent, 0.08)
        rim = accent if active else blend_rgb(BORDER_DEFAULT, accent, 0.65)
        txt_col = TEXT_PRIMARY if active else blend_rgb(TEXT_PRIMARY, accent, 0.35)

    # Pendaran lembut di luar tombol saat hover/selected
    if active and not disabled:
        glow = pygame.Surface((rect.width + 12, rect.height + 12), pygame.SRCALPHA)
        pygame.draw.rect(
            glow,
            (*accent, 48),
            pygame.Rect(0, 0, rect.width + 12, rect.height + 12),
            border_radius=radius + 4,
        )
        surface.blit(glow, (rect.left - 6, rect.top - 6))

    pygame.draw.rect(surface, base_fill, rect, border_radius=radius)
    # Kilau tepi atas
    if rect.height >= 20 and not disabled:
        top_band = pygame.Surface((rect.width - 4, rect.height // 2), pygame.SRCALPHA)
        pygame.draw.rect(
            top_band,
            (*blend_rgb(accent, (255, 255, 255), 0.5), 34 if active else 18),
            pygame.Rect(0, 0, rect.width - 4, rect.height // 2),
            border_top_left_radius=max(1, radius - 1),
            border_top_right_radius=max(1, radius - 1),
        )
        surface.blit(top_band, (rect.left + 2, rect.top + 2))

    pygame.draw.rect(surface, rim, rect, 2 if active else 1, border_radius=radius)

    # Aksen titik emas kiri-kanan tombol RPG (hanya jika cukup ruang aman)
    txt = font.render(label, True, txt_col)
    if diamonds and rect.width >= txt.get_width() + 36 and not disabled:
        dot_col = accent if active else blend_rgb(accent, TEXT_MUTED, 0.4)
        for dx in (rect.left + 10, rect.right - 10):
            pts = [(dx, rect.centery - 4), (dx + 4, rect.centery), (dx, rect.centery + 4), (dx - 4, rect.centery)]
            pygame.draw.polygon(surface, dot_col, pts)

    surface.blit(txt, (rect.centerx - txt.get_width() // 2, rect.centery - txt.get_height() // 2))


def draw_rune_ring(
    surface: pygame.Surface,
    center: tuple[int, int],
    radius: int,
    angle: float,
    color: tuple[int, int, int],
    alpha: int = 90,
    ticks: int = 12,
) -> None:
    """Menggambar lingkaran mantra astronomi/geometri suci yang berputar halus."""
    if radius < 12 or alpha <= 0:
        return
    size = radius * 2 + 16
    layer = pygame.Surface((size, size), pygame.SRCALPHA)
    cx = cy = size // 2

    pygame.draw.circle(layer, (*color, alpha), (cx, cy), radius, 1)
    inner_r = max(6, int(radius * 0.84))
    pygame.draw.circle(layer, (*color, int(alpha * 0.65)), (cx, cy), inner_r, 1)

    # Poligon bintang heksagram halus di dalam lingkaran
    hex_a = [
        (
            int(round(cx + inner_r * math.cos(angle + i * math.tau / 3.0))),
            int(round(cy + inner_r * math.sin(angle + i * math.tau / 3.0))),
        )
        for i in range(3)
    ]
    hex_b = [
        (
            int(round(cx + inner_r * math.cos(angle + math.pi / 3.0 + i * math.tau / 3.0))),
            int(round(cy + inner_r * math.sin(angle + math.pi / 3.0 + i * math.tau / 3.0))),
        )
        for i in range(3)
    ]
    pygame.draw.polygon(layer, (*color, int(alpha * 0.45)), hex_a, 1)
    pygame.draw.polygon(layer, (*color, int(alpha * 0.45)), hex_b, 1)

    # Takik kompas & node berlian berputar
    for i in range(ticks):
        ang = angle + (i * math.tau / ticks)
        r0 = inner_r if i % 2 == 0 else int(radius * 0.91)
        p0 = (int(round(cx + r0 * math.cos(ang))), int(round(cy + r0 * math.sin(ang))))
        p1 = (int(round(cx + radius * math.cos(ang))), int(round(cy + radius * math.sin(ang))))
        pygame.draw.line(layer, (*color, alpha), p0, p1, 2 if i % 3 == 0 else 1)
        if i % 3 == 0:
            orb_p = (
                int(round(cx + (radius + 3) * math.cos(ang))),
                int(round(cy + (radius + 3) * math.sin(ang))),
            )
            pygame.draw.circle(layer, (*color, min(255, int(alpha * 1.4))), orb_p, 3)

    surface.blit(layer, (center[0] - cx, center[1] - cy))


def draw_energy_orb(
    surface: pygame.Surface,
    center: tuple[int, int],
    radius: int,
    flops: int,
    max_flops: int,
    anim_time: float,
    font_big: pygame.font.Font,
    font_small: pygame.font.Font,
) -> None:
    """Menggambar Orb Energi FLOPS besar ala Slay the Spire di pojok kiri bawah."""
    cx, cy = center
    has_energy = flops > 0
    core_col = GOLD_ARCANE if has_energy else (70, 82, 110)
    glow_col = AMBER_WARN if has_energy else (50, 60, 86)

    # Cincin aura luar berdenyut
    pulse = 1.0 + (0.06 * math.sin(anim_time * 4.2) if has_energy else 0.0)
    halo_r = int(round(radius * 1.38 * pulse))
    halo = pygame.Surface((halo_r * 2 + 8, halo_r * 2 + 8), pygame.SRCALPHA)
    hc = halo_r + 4
    pygame.draw.circle(halo, (*glow_col, 42 if has_energy else 18), (hc, hc), halo_r)
    pygame.draw.circle(halo, (*core_col, 72 if has_energy else 24), (hc, hc), int(radius * 1.15))
    surface.blit(halo, (cx - hc, cy - hc))

    # Cincin rune berputar di sekeliling orb
    draw_rune_ring(surface, center, radius + 7, anim_time * 0.75, core_col, alpha=130 if has_energy else 55, ticks=12)

    # Badan orb berlapis
    pygame.draw.circle(surface, BG_DEEP, center, radius + 2)
    pygame.draw.circle(surface, blend_rgb(BG_PANEL, core_col, 0.38 if has_energy else 0.12), center, radius)
    pygame.draw.circle(surface, blend_rgb(BG_PANEL, core_col, 0.68 if has_energy else 0.16), (cx, cy - 3), int(radius * 0.78))

    # Pusaran energi di dalam orb
    if has_energy:
        swirl = pygame.Surface((radius * 2, radius * 2), pygame.SRCALPHA)
        for idx in range(3):
            a0 = anim_time * 2.2 + idx * (math.tau / 3.0)
            px = radius + int(round(radius * 0.42 * math.cos(a0)))
            py = radius + int(round(radius * 0.42 * math.sin(a0)))
            pygame.draw.circle(swirl, (255, 245, 200, 120), (px, py), 5)
        # Kilau spekular kaca kiri atas
        pygame.draw.ellipse(
            swirl,
            (255, 255, 255, 78),
            pygame.Rect(int(radius * 0.35), int(radius * 0.22), int(radius * 0.65), int(radius * 0.36)),
        )
        surface.blit(swirl, (cx - radius, cy - radius))

    # Bingkai emas ganda
    pygame.draw.circle(surface, core_col, center, radius, 3)
    pygame.draw.circle(surface, TEXT_PRIMARY if has_energy else BORDER_DEFAULT, center, radius - 4, 1)

    # Angka FLOPS di tengah orb
    val_txt = f"{flops}/{max_flops}"
    shadow = font_big.render(val_txt, True, BG_DEEP)
    main_s = font_big.render(val_txt, True, TEXT_PRIMARY if has_energy else TEXT_MUTED)
    surface.blit(shadow, (cx - main_s.get_width() // 2 + 2, cy - main_s.get_height() // 2 - 4))
    surface.blit(main_s, (cx - main_s.get_width() // 2, cy - main_s.get_height() // 2 - 6))

    sub_sh = font_small.render("FLOPS", True, BG_DEEP)
    sub_s = font_small.render("FLOPS", True, TEXT_PRIMARY if has_energy else TEXT_MUTED)
    sx = cx - sub_s.get_width() // 2
    sy = cy + 12
    surface.blit(sub_sh, (sx + 1, sy + 1))
    surface.blit(sub_s, (sx, sy))


def draw_rpg_bar(
    surface: pygame.Surface,
    rect: pygame.Rect,
    ratio: float,
    fill_color: tuple[int, int, int],
    *,
    bg_color: tuple[int, int, int] = BG_DEEP,
    border_color: tuple[int, int, int] = BORDER_DEFAULT,
    label: str = "",
    font: pygame.font.Font | None = None,
) -> None:
    """Menggambar bar status RPG bergaya glossy dengan bingkai tegas & label tengah."""
    r = max(0.0, min(1.0, float(ratio)))
    pygame.draw.rect(surface, bg_color, rect, border_radius=6)
    if r > 0.0:
        fill_w = max(6, int(round((rect.width - 2) * r)))
        fill_rect = pygame.Rect(rect.left + 1, rect.top + 1, fill_w, max(2, rect.height - 2))
        pygame.draw.rect(surface, fill_color, fill_rect, border_radius=5)
        gloss = pygame.Surface((fill_rect.width, max(2, fill_rect.height // 2)), pygame.SRCALPHA)
        pygame.draw.rect(
            gloss,
            (255, 255, 255, 62),
            pygame.Rect(0, 0, fill_rect.width, max(2, fill_rect.height // 2)),
            border_top_left_radius=4,
            border_top_right_radius=4,
        )
        surface.blit(gloss, fill_rect.topleft)

    pygame.draw.rect(surface, border_color, rect, 1, border_radius=6)
    if label and font is not None:
        sh = font.render(label, True, BG_DEEP)
        fg = font.render(label, True, TEXT_PRIMARY)
        tx = rect.centerx - fg.get_width() // 2
        ty = rect.centery - fg.get_height() // 2
        surface.blit(sh, (tx + 1, ty + 1))
        surface.blit(fg, (tx, ty))


def draw_intent_badge(
    surface: pygame.Surface,
    center: tuple[int, int],
    damage: float,
    anim_time: float,
    font_num: pygame.font.Font,
    font_small: pygame.font.Font,
) -> None:
    """Menggambar ikon Intent serangan musuh ala Slay the Spire melayang di atas musuh."""
    bob = int(round(3.5 * math.sin(anim_time * 3.8)))
    cx, cy = center[0], center[1] + bob

    pill = pygame.Rect(cx - 54, cy - 22, 108, 42)
    glow = pygame.Surface((pill.width + 16, pill.height + 16), pygame.SRCALPHA)
    pygame.draw.rect(glow, (*CRIMSON_DIVERGE, 58), pygame.Rect(0, 0, pill.width + 16, pill.height + 16), border_radius=14)
    surface.blit(glow, (pill.left - 8, pill.top - 8))

    pygame.draw.rect(surface, (28, 12, 24), pill, border_radius=10)
    pygame.draw.rect(surface, CRIMSON_DIVERGE, pill, 2, border_radius=10)

    # Ikon pedang menyilang kiri
    sx, sy = pill.left + 20, pill.centery
    pygame.draw.line(surface, GOLD_ARCANE, (sx - 7, sy + 7), (sx + 7, sy - 7), 3)
    pygame.draw.line(surface, CRIMSON_DIVERGE, (sx - 7, sy - 7), (sx + 7, sy + 7), 3)
    pygame.draw.circle(surface, TEXT_PRIMARY, (sx, sy), 2)

    dmg_s = font_num.render(f"{damage:.0f}", True, CRIMSON_DIVERGE)
    sh_s = font_num.render(f"{damage:.0f}", True, BG_DEEP)
    tag = font_small.render("DMG", True, TEXT_SECONDARY)
    content_w = dmg_s.get_width() + 4 + tag.get_width()
    area_left = pill.left + 34
    area_w = pill.right - 8 - area_left
    tx = area_left + max(0, (area_w - content_w) // 2)
    ty = pill.centery - dmg_s.get_height() // 2 - 1
    surface.blit(sh_s, (tx + 1, ty + 1))
    surface.blit(dmg_s, (tx, ty))
    surface.blit(tag, (tx + dmg_s.get_width() + 4, pill.centery - tag.get_height() // 2 + 1))


def draw_deck_stack_badge(
    surface: pygame.Surface,
    rect: pygame.Rect,
    title: str,
    count: int,
    accent: tuple[int, int, int],
    font_num: pygame.font.Font,
    font_lbl: pygame.font.Font,
) -> None:
    """Menggambar ikon tumpukan kartu (Draw / Discard) bergaya RPG."""
    # Efek kartu bertumpuk di belakang
    for offset in (4, 2):
        back = pygame.Rect(rect.left + offset, rect.top - offset, rect.width, rect.height)
        pygame.draw.rect(surface, BG_DEEP, back, border_radius=7)
        pygame.draw.rect(surface, blend_rgb(BORDER_DEFAULT, accent, 0.35), back, 1, border_radius=7)

    pygame.draw.rect(surface, blend_rgb(BG_CARD, accent, 0.14), rect, border_radius=7)
    pygame.draw.rect(surface, accent, rect, 2, border_radius=7)

    num_s = font_num.render(str(count), True, TEXT_PRIMARY)
    lbl_s = font_lbl.render(title, True, accent)
    surface.blit(num_s, (rect.centerx - num_s.get_width() // 2, rect.top + 8))
    surface.blit(lbl_s, (rect.centerx - lbl_s.get_width() // 2, rect.bottom - lbl_s.get_height() - 6))


def draw_node_rpg_icon(
    surface: pygame.Surface,
    center: tuple[int, int],
    node_type: str,
    color: tuple[int, int, int],
    size: int = 14,
    cleared: bool = False,
) -> None:
    """Menggambar ikon RPG vektor di dalam node peta (pedang, elite, mahkota boss, centang)."""
    cx, cy = center
    s = max(8, int(size))
    if cleared:
        pts = [(cx - s * 0.65, cy + s * 0.05), (cx - s * 0.15, cy + s * 0.55), (cx + s * 0.72, cy - s * 0.55)]
        pygame.draw.lines(surface, color, False, [(int(x), int(y)) for x, y in pts], 4)
        return

    if node_type == "boss":
        # Mahkota Boss berlapis permata
        crown = [
            (cx - s, cy + s // 2),
            (cx - s, cy - s // 3),
            (cx - s // 2, cy),
            (cx, cy - s),
            (cx + s // 2, cy),
            (cx + s, cy - s // 3),
            (cx + s, cy + s // 2),
        ]
        pygame.draw.polygon(surface, color, crown)
        pygame.draw.polygon(surface, BG_DEEP, crown, 2)
        pygame.draw.circle(surface, CRIMSON_DIVERGE, (cx, cy + 1), max(3, s // 4))
    elif node_type == "elite":
        # Bintang bertanduk Elite (octagram)
        pts = []
        for i in range(8):
            r = s if i % 2 == 0 else s * 0.45
            ang = -math.pi / 2 + i * (math.pi / 4)
            pts.append((int(round(cx + r * math.cos(ang))), int(round(cy + r * math.sin(ang)))))
        pygame.draw.polygon(surface, color, pts)
        pygame.draw.circle(surface, BG_DEEP, (cx, cy), max(3, s // 4))
    else:
        # Pedang menyilang untuk pertarungan reguler
        pygame.draw.line(surface, color, (cx - s + 2, cy + s - 2), (cx + s - 2, cy - s + 2), 3)
        pygame.draw.line(surface, color, (cx - s + 2, cy - s + 2), (cx + s - 2, cy + s - 2), 3)
        pygame.draw.line(surface, GOLD_ARCANE, (cx - s + 1, cy + s - 5), (cx - s + 5, cy + s - 1), 3)
        pygame.draw.line(surface, GOLD_ARCANE, (cx + s - 5, cy + s - 1), (cx + s - 1, cy + s - 5), 3)
