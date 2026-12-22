"""Latar belakang arsitektur gelap-arkana 100% prosedural (tanpa gambar eksternal/AI).

Menggambar Katedral Menara Konvergensi, Arena Duel Sanctum dengan pedestal
batu runik perspektif & sorot cahaya volumetrik, serta Peta Bintang Kompas Emas
dengan cache Surface agar berjalan mulus 60 FPS.
"""

from __future__ import annotations

import math
import random

import pygame

from config import (
    BG_DEEP,
    BG_PANEL,
    BORDER_DEFAULT,
    CRIMSON_DIVERGE,
    CYAN_GLOW,
    EMERALD_CONVERGE,
    GOLD_ARCANE,
    GRID_MAJOR,
    GRID_MINOR,
    VIOLET_METHOD,
)
from ui.assets import blend_rgb, draw_soft_glow

_BACKDROP_CACHE: dict[tuple[str, int, int], pygame.Surface] = {}


def clear_backdrop_cache() -> None:
    """Mengosongkan cache latar belakang prosedural."""
    _BACKDROP_CACHE.clear()


def _vertical_gradient(
    width: int,
    height: int,
    top_col: tuple[int, int, int],
    mid_col: tuple[int, int, int],
    bot_col: tuple[int, int, int],
) -> pygame.Surface:
    surf = pygame.Surface((width, height))
    for y in range(0, height, 2):
        t = y / max(1, height - 1)
        if t < 0.55:
            col = blend_rgb(top_col, mid_col, t / 0.55)
        else:
            col = blend_rgb(mid_col, bot_col, (t - 0.55) / 0.45)
        pygame.draw.line(surf, col, (0, y), (width, y), 2)
    return surf


def _draw_pointed_arch(
    surf: pygame.Surface,
    cx: int,
    top_y: int,
    width: int,
    height: int,
    fill_col: tuple[int, int, int, int],
    rim_col: tuple[int, int, int, int],
    rim_width: int = 2,
) -> None:
    """Menggambar lengkung gotik runcing (pointed gothic arch) bergaya Hollow Knight."""
    hw = width // 2
    spring_y = top_y + int(height * 0.36)
    bot_y = top_y + height
    left_pts: list[tuple[int, int]] = []
    right_pts: list[tuple[int, int]] = []
    steps = 12
    for i in range(steps + 1):
        u = i / steps
        # Kurva gotik runcing halus dari puncak (cx, top_y) ke bahu (cx +/- hw, spring_y)
        dx = hw * (1.0 - (1.0 - u) ** 1.65)
        dy = (spring_y - top_y) * (u**1.35)
        left_pts.append((int(cx - dx), int(top_y + dy)))
        right_pts.append((int(cx + dx), int(top_y + dy)))

    poly = [
        (cx - hw, bot_y),
        *reversed(left_pts),
        *right_pts[1:],
        (cx + hw, bot_y),
    ]
    pygame.draw.polygon(surf, fill_col, poly)
    pygame.draw.lines(surf, rim_col, False, poly, rim_width)


def _draw_compass_rose(
    surf: pygame.Surface,
    center: tuple[int, int],
    radius: int,
    color: tuple[int, int, int],
    alpha: int = 85,
) -> None:
    """Menggambar mawar kompas astronomi matematis di sudut peta."""
    cx, cy = center
    pygame.draw.circle(surf, (*color, alpha), (cx, cy), radius, 1)
    pygame.draw.circle(surf, (*color, int(alpha * 0.6)), (cx, cy), int(radius * 0.72), 1)
    pygame.draw.circle(surf, (*color, int(alpha * 0.5)), (cx, cy), int(radius * 0.30), 1)

    for i in range(8):
        ang = i * (math.pi / 4.0)
        tip_r = radius if i % 2 == 0 else int(radius * 0.68)
        side_r = int(radius * 0.16)
        tip = (int(cx + tip_r * math.cos(ang)), int(cy + tip_r * math.sin(ang)))
        left = (
            int(cx + side_r * math.cos(ang + math.pi / 2.0)),
            int(cy + side_r * math.sin(ang + math.pi / 2.0)),
        )
        right = (
            int(cx + side_r * math.cos(ang - math.pi / 2.0)),
            int(cy + side_r * math.sin(ang - math.pi / 2.0)),
        )
        pygame.draw.polygon(surf, (*color, alpha), [(cx, cy), left, tip])
        pygame.draw.polygon(surf, (*color, int(alpha * 0.45)), [(cx, cy), right, tip])

    for i in range(24):
        ang = i * (math.tau / 24.0)
        p0 = (int(cx + radius * 0.88 * math.cos(ang)), int(cy + radius * 0.88 * math.sin(ang)))
        p1 = (int(cx + radius * math.cos(ang)), int(cy + radius * math.sin(ang)))
        pygame.draw.line(surf, (*color, int(alpha * 0.7)), p0, p1, 1)


def _draw_runic_pedestal(
    layer: pygame.Surface,
    cx: int,
    top_y: int,
    width: int,
    height: int,
    accent: tuple[int, int, int],
    cracked: bool = False,
) -> None:
    """Menggambar pedestal batu runik 3D-isometrik yang tajam untuk Hero/Musuh."""
    hw = width // 2
    cap_h = max(14, int(height * 0.24))

    # Permukaan atas elips/heksagon perspektif
    top_poly = [
        (cx - hw, top_y + cap_h // 2),
        (cx - int(hw * 0.72), top_y),
        (cx + int(hw * 0.72), top_y),
        (cx + hw, top_y + cap_h // 2),
        (cx + int(hw * 0.78), top_y + cap_h),
        (cx - int(hw * 0.78), top_y + cap_h),
    ]
    # Badan pilar bawah pedestal
    body_poly = [
        (cx - int(hw * 0.84), top_y + cap_h),
        (cx + int(hw * 0.84), top_y + cap_h),
        (cx + int(hw * 0.94), top_y + height),
        (cx - int(hw * 0.94), top_y + height),
    ]

    # Pendaran lembut dari celah lantai di bawah pedestal
    pygame.draw.ellipse(
        layer,
        (*accent, 34),
        pygame.Rect(cx - hw - 18, top_y - 10, width + 36, cap_h + 26),
    )

    pygame.draw.polygon(layer, (18, 24, 42, 245), body_poly)
    pygame.draw.polygon(layer, (12, 16, 30, 230), [
        (cx, top_y + cap_h),
        (cx + int(hw * 0.84), top_y + cap_h),
        (cx + int(hw * 0.94), top_y + height),
        (cx, top_y + height),
    ])
    pygame.draw.polygon(layer, (26, 35, 58, 250), top_poly)

    # Garis pahatan runik berpendar di tepi atas pedestal
    pygame.draw.polygon(layer, (*accent, 185), top_poly, 2)
    pygame.draw.polygon(layer, (62, 82, 122, 210), body_poly, 2)

    # Ukiran geometris vertikal di sisi pedestal
    inner_y0 = top_y + cap_h + 10
    inner_y1 = top_y + height - 10
    if inner_y1 > inner_y0 + 8:
        for frac in (-0.52, 0.0, 0.52):
            rx = int(cx + hw * frac)
            pygame.draw.line(layer, (*accent, 110), (rx, inner_y0), (rx, inner_y1), 2)
            # Berlian runik kecil di tengah tiap panel
            mid_y = (inner_y0 + inner_y1) // 2
            d = 5
            pygame.draw.polygon(
                layer,
                (*accent, 175),
                [(rx, mid_y - d), (rx + d, mid_y), (rx, mid_y + d), (rx - d, mid_y)],
                1,
            )

    if cracked:
        # Retakan cahaya magma pada pedestal musuh
        crack_a = [
            (cx - int(hw * 0.35), top_y + cap_h),
            (cx - int(hw * 0.22), top_y + cap_h + 14),
            (cx - int(hw * 0.30), top_y + cap_h + 28),
            (cx - int(hw * 0.14), top_y + height - 6),
        ]
        crack_b = [
            (cx + int(hw * 0.38), top_y + cap_h + 4),
            (cx + int(hw * 0.25), top_y + cap_h + 22),
            (cx + int(hw * 0.32), top_y + height - 10),
        ]
        pygame.draw.lines(layer, (*accent, 180), False, crack_a, 2)
        pygame.draw.lines(layer, (*accent, 150), False, crack_b, 2)


def get_arena_backdrop(width: int, height: int) -> pygame.Surface:
    """Menghasilkan latar Katedral Sanctum & dua pedestal runik 100% prosedural."""
    key = ("arena", width, height)
    if key in _BACKDROP_CACHE:
        return _BACKDROP_CACHE[key]

    surf = _vertical_gradient(width, height, (7, 10, 22), (13, 20, 38), (9, 13, 26))
    layer = pygame.Surface((width, height), pygame.SRCALPHA)

    # 1. Bintang kosmik samar di bagian atas kubah
    rng = random.Random(2026)
    for _ in range(70):
        sx = rng.randint(10, max(11, width - 10))
        sy = rng.randint(10, max(11, int(height * 0.58)))
        sr = rng.choice((1, 1, 1, 2))
        col = rng.choice((CYAN_GLOW, GOLD_ARCANE, (220, 232, 255)))
        pygame.draw.circle(layer, (*col, rng.randint(35, 115)), (sx, sy), sr)

    # 2. Sorot cahaya volumetrik diagonal dari atas katedral
    for bx, bw, col, alpha in (
        (int(width * 0.12), 160, CYAN_GLOW, 16),
        (int(width * 0.50), 260, GOLD_ARCANE, 12),
        (int(width * 0.88), 160, CRIMSON_DIVERGE, 15),
    ):
        beam = [
            (bx - bw // 3, 0),
            (bx + bw // 3, 0),
            (bx + bw, height),
            (bx - bw, height),
        ]
        pygame.draw.polygon(layer, (*col, alpha), beam)

    # 3. Siluet lengkung gotik & pilar arsitektur berjenjang
    horizon_y = int(height * 0.72)
    num_arches = 5
    arch_w = width // num_arches
    for i in range(num_arches):
        acx = int((i + 0.5) * arch_w)
        _draw_pointed_arch(
            layer,
            acx,
            int(height * 0.08),
            int(arch_w * 0.84),
            horizon_y - int(height * 0.08),
            (10, 15, 29, 165),
            (46, 66, 104, 120),
            rim_width=2,
        )

    # Pilar siluet depan kiri & kanan dengan lis emas tipis
    for px in (int(width * 0.02), int(width * 0.21), int(width * 0.77), int(width * 0.96)):
        pw = max(14, int(width * 0.024))
        pillar = pygame.Rect(px - pw // 2, 0, pw, horizon_y + 18)
        pygame.draw.rect(layer, (14, 20, 36, 235), pillar)
        pygame.draw.line(layer, (*GOLD_ARCANE, 80), (pillar.left + 3, 0), (pillar.left + 3, pillar.bottom), 1)
        pygame.draw.line(layer, (*GOLD_ARCANE, 55), (pillar.right - 3, 0), (pillar.right - 3, pillar.bottom), 1)

    # 4. Lantai Sanctum berperspektif (garis menghilang ke titik pusat cakrawala)
    floor_rect = pygame.Rect(0, horizon_y, width, height - horizon_y)
    pygame.draw.rect(layer, (11, 16, 30, 235), floor_rect)
    pygame.draw.line(layer, (*GOLD_ARCANE, 90), (0, horizon_y), (width, horizon_y), 2)

    vp_x, vp_y = width // 2, int(height * 0.42)
    for i in range(-7, 8):
        bx = width // 2 + i * int(width * 0.11)
        # Hitung titik potong pada garis horizon_y
        t_h = (horizon_y - vp_y) / max(1, height - vp_y)
        hx = int(vp_x + (bx - vp_x) * t_h)
        pygame.draw.line(layer, (*CYAN_GLOW, 26), (hx, horizon_y), (bx, height), 1)

    for row_frac in (0.14, 0.34, 0.60, 0.88):
        fy = int(horizon_y + (height - horizon_y) * row_frac)
        pygame.draw.line(layer, (*CYAN_GLOW, 24), (0, fy), (width, fy), 1)

    # Cincin lantai elips runik di tengah arena
    pygame.draw.ellipse(
        layer,
        (*GOLD_ARCANE, 55),
        pygame.Rect(int(width * 0.24), horizon_y + 18, int(width * 0.52), int((height - horizon_y) * 0.68)),
        2,
    )

    # 5. Dua Pedestal Batu Runik (Kiri: Hero Cyan-Emas, Kanan: Musuh Crimson-Emas)
    ped_w = max(130, int(width * 0.165))
    ped_h = max(62, int(height * 0.16))
    ped_top = int(height * 0.72)
    _draw_runic_pedestal(layer, int(width * 0.108), ped_top, ped_w, ped_h, CYAN_GLOW, cracked=False)
    _draw_runic_pedestal(layer, int(width * 0.892), ped_top, ped_w, ped_h, CRIMSON_DIVERGE, cracked=True)

    surf.blit(layer, (0, 0))
    _BACKDROP_CACHE[key] = surf
    return surf


def get_title_backdrop(width: int, height: int) -> pygame.Surface:
    """Menghasilkan latar Menara Konvergensi (observatorium gotik) 100% prosedural."""
    key = ("title", width, height)
    if key in _BACKDROP_CACHE:
        return _BACKDROP_CACHE[key]

    surf = _vertical_gradient(width, height, (6, 9, 20), (14, 22, 42), (8, 12, 24))
    layer = pygame.Surface((width, height), pygame.SRCALPHA)

    # Bintang nebula langit malam
    rng = random.Random(777)
    for _ in range(130):
        sx = rng.randint(6, max(7, width - 6))
        sy = rng.randint(6, max(7, int(height * 0.75)))
        sr = rng.choice((1, 1, 1, 2))
        col = rng.choice((CYAN_GLOW, GOLD_ARCANE, VIOLET_METHOD, (235, 242, 255)))
        pygame.draw.circle(layer, (*col, rng.randint(45, 165)), (sx, sy), sr)

    # Kubah astronomi & rusuk lengkung emas di bagian atas
    cx = width // 2
    dome_r = int(min(width, height) * 0.56)
    for scale in (1.0, 0.82, 0.62):
        r = int(dome_r * scale)
        pygame.draw.circle(layer, (*GOLD_ARCANE, 38), (cx, int(height * 0.44)), r, 1)

    # Jajaran menara/lengkung siluet kiri-kanan
    for frac, w_frac, h_frac in (
        (0.08, 0.16, 0.86),
        (0.24, 0.18, 0.76),
        (0.50, 0.28, 0.82),
        (0.76, 0.18, 0.76),
        (0.92, 0.16, 0.86),
    ):
        aw = int(width * w_frac)
        ah = int(height * h_frac)
        _draw_pointed_arch(
            layer,
            int(width * frac),
            height - ah,
            aw,
            ah,
            (9, 14, 28, 155),
            (64, 86, 128, 105),
            rim_width=2,
        )

    # Cahaya nebula lembut ber-falloff halus (tanpa lingkaran keras!)
    draw_soft_glow(layer, (int(width * 0.16), int(height * 0.54)), int(height * 0.38), CYAN_GLOW, peak_alpha=46, steps=14)
    draw_soft_glow(layer, (int(width * 0.84), int(height * 0.52)), int(height * 0.38), GOLD_ARCANE, peak_alpha=42, steps=14)
    draw_soft_glow(layer, (int(width * 0.84), int(height * 0.56)), int(height * 0.25), CRIMSON_DIVERGE, peak_alpha=34, steps=10)

    surf.blit(layer, (0, 0))
    _BACKDROP_CACHE[key] = surf
    return surf


def get_map_backdrop(width: int, height: int) -> pygame.Surface:
    """Menghasilkan latar perkamen peta bintang astral + kompas emas 100% prosedural."""
    key = ("map", width, height)
    if key in _BACKDROP_CACHE:
        return _BACKDROP_CACHE[key]

    surf = _vertical_gradient(width, height, (12, 18, 34), (16, 25, 46), (11, 16, 30))
    layer = pygame.Surface((width, height), pygame.SRCALPHA)

    # Garis kontur topografi lembut & grid konstelasi
    cx, cy = width // 2, height // 2
    for r in range(110, max(width, height), 130):
        pygame.draw.circle(layer, (*GOLD_ARCANE, 22), (cx, cy), r, 1)

    step = 54
    for gx in range(step, width, step):
        pygame.draw.line(layer, (*GRID_MAJOR, 70), (gx, 12), (gx, height - 12), 1)
    for gy in range(step, height, step):
        pygame.draw.line(layer, (*GRID_MAJOR, 70), (12, gy), (width - 12, gy), 1)

    # Rasi bintang (constellation lines) halus di latar belakang
    rng = random.Random(505)
    stars = [(rng.randint(48, max(49, width - 48)), rng.randint(48, max(49, height - 48))) for _ in range(38)]
    for i, p1 in enumerate(stars):
        pygame.draw.circle(layer, (*GOLD_ARCANE, 110), p1, 2)
        for p2 in stars[i + 1 :]:
            if math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < 155:
                pygame.draw.line(layer, (*CYAN_GLOW, 30), p1, p2, 1)

    # 4 Mawar Kompas Astronomi di tiap sudut peta
    cr = max(32, min(58, min(width, height) // 7))
    pad = cr + 20
    for c_pos in ((pad, pad), (width - pad, pad), (pad, height - pad), (width - pad, height - pad)):
        _draw_compass_rose(layer, c_pos, cr, GOLD_ARCANE, alpha=88)

    # Vignette tepi perkamen agar fokus jatuh ke graf node
    pygame.draw.rect(layer, (*BG_DEEP, 115), pygame.Rect(0, 0, width, height), 16)
    pygame.draw.rect(layer, (*GOLD_ARCANE, 110), pygame.Rect(10, 10, width - 20, height - 20), 1, border_radius=8)

    surf.blit(layer, (0, 0))
    _BACKDROP_CACHE[key] = surf
    return surf
