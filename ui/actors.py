"""Aktor karakter Hero & Entitas Musuh/Boss artikulasi 100% prosedural 60 FPS.

Terinspirasi estetika siluet vektor gelap-arkana (Hollow Knight / Journey /
Transistor): kurva Bezier halus, shading bidang berlapis, soft radial bloom,
jubah & syal gelombang sinus, tongkat astrolabe 3D, poliedron kristal 3D
berputar, sayap harmonik Fourier, kawanan PDB otonom (20 entitas menyusut
seiring y(t)->0), dan Boss Titan Lembah Ganda bermahkota astrolabe.
"""

from __future__ import annotations

import math

import pygame

from config import (
    AMBER_WARN,
    BG_DEEP,
    CRIMSON_DIVERGE,
    CYAN_GLOW,
    EMERALD_CONVERGE,
    GOLD_ARCANE,
    TEXT_PRIMARY,
    VIOLET_METHOD,
)
from engine.combat.models import Enemy, EnemyType
from ui.assets import blend_rgb, draw_soft_glow


def _quad_bezier(
    p0: tuple[float, float],
    p1: tuple[float, float],
    p2: tuple[float, float],
    steps: int = 10,
) -> list[tuple[int, int]]:
    """Menghasilkan sampel titik kurva Bezier kuadratik yang mulus."""
    pts: list[tuple[int, int]] = []
    for i in range(steps + 1):
        u = i / steps
        inv = 1.0 - u
        x = inv * inv * p0[0] + 2.0 * inv * u * p1[0] + u * u * p2[0]
        y = inv * inv * p0[1] + 2.0 * inv * u * p1[1] + u * u * p2[1]
        pts.append((int(round(x)), int(round(y))))
    return pts


def _rot3d(
    x: float,
    y: float,
    z: float,
    ax: float,
    ay: float,
    az: float,
) -> tuple[float, float, float]:
    """Memutar titik 3D (x, y, z) terhadap sumbu X, Y, dan Z."""
    cy, sy = math.cos(ax), math.sin(ax)
    y, z = y * cy - z * sy, y * sy + z * cy
    cx, sx = math.cos(ay), math.sin(ay)
    x, z = x * cx + z * sx, -x * sx + z * cx
    cz, sz = math.cos(az), math.sin(az)
    x, y = x * cz - y * sz, x * sz + y * cz
    return (x, y, z)


def _draw_polyhedron_3d(
    layer: pygame.Surface,
    center: tuple[float, float],
    scale: float,
    ax: float,
    ay: float,
    az: float,
    face_base: tuple[int, int, int],
    edge_col: tuple[int, int, int],
    core_col: tuple[int, int, int],
    *,
    shape: str = "octahedron",
    explode: float = 0.0,
) -> None:
    """Merender poliedron kristal 3D berputar dengan directional shading & bloom inti."""
    cx, cy = center
    if shape == "octahedron":
        verts = [
            (0.0, -1.32, 0.0),
            (0.95, 0.0, 0.0),
            (0.0, 0.0, 0.95),
            (-0.95, 0.0, 0.0),
            (0.0, 0.0, -0.95),
            (0.0, 1.32, 0.0),
        ]
        faces = [
            (0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1),
            (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4),
        ]
    else:
        phi = (1.0 + math.sqrt(5.0)) * 0.5
        raw = [
            (-1, phi, 0), (1, phi, 0), (-1, -phi, 0), (1, -phi, 0),
            (0, -1, phi), (0, 1, phi), (0, -1, -phi), (0, 1, -phi),
            (phi, 0, -1), (phi, 0, 1), (-phi, 0, -1), (-phi, 0, 1),
        ]
        norm = math.sqrt(1.0 + phi * phi)
        verts = [(x / norm, y / norm, z / norm) for x, y, z in raw]
        faces = [
            (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
            (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
            (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
            (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
        ]

    transformed = [_rot3d(vx, vy, vz, ax, ay, az) for vx, vy, vz in verts]

    # Bloom lembut inti kristal
    draw_soft_glow(layer, (int(cx), int(cy)), int(scale * 0.95), core_col, peak_alpha=120, steps=8)
    pygame.draw.circle(layer, (255, 248, 228, 235), (int(cx), int(cy)), max(3, int(scale * 0.16)))

    light_dir = (-0.52, -0.62, 0.58)
    sorted_faces = []
    for f in faces:
        p0, p1, p2 = transformed[f[0]], transformed[f[1]], transformed[f[2]]
        avg_z = (p0[2] + p1[2] + p2[2]) / 3.0
        ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
        n_len = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
        sorted_faces.append((avg_z, (p0, p1, p2), (nx / n_len, ny / n_len, nz / n_len)))

    sorted_faces.sort(key=lambda item: item[0])

    for avg_z, (p0, p1, p2), (nx, ny, nz) in sorted_faces:
        if avg_z < -0.58 and shape != "octahedron":
            continue
        ndotl = max(0.0, nx * light_dir[0] + ny * light_dir[1] + nz * light_dir[2])
        shade = blend_rgb(face_base, edge_col, 0.08 + 0.58 * ndotl)
        alpha = 200 if avg_z > 0 else 110
        pts = []
        for px, py, pz in (p0, p1, p2):
            ex = px + nx * explode
            ey = py + ny * explode
            persp = 3.2 / (3.2 - pz * 0.45)
            pts.append((int(round(cx + ex * scale * persp)), int(round(cy + ey * scale * persp))))
        pygame.draw.polygon(layer, (*shade, alpha), pts)
        pygame.draw.polygon(layer, (*edge_col, 225 if avg_z > 0 else 100), pts, 2 if avg_z > 0 else 1)


def draw_hero_actor(
    surface: pygame.Surface,
    center: tuple[float, float],
    scale: float,
    anim_time: float,
    *,
    lunge: float = 0.0,
    recoil: float = 0.0,
    hit_flash: float = 0.0,
    overcharged: bool = False,
) -> None:
    """Merender Hero 'Sang Arsitek' bergaya siluet kurva Journey/Hollow Knight + tongkat astrolabe 3D."""
    s = max(0.35, float(scale))
    t = anim_time
    bob = 4.2 * s * math.sin(t * 2.5)
    cx = center[0] + lunge * 34.0 * s - recoil * 22.0 * s
    cy = center[1] + bob

    box = int(round(320 * s))
    layer = pygame.Surface((box, box), pygame.SRCALPHA)
    ox, oy = box * 0.47, box * 0.53
    aura_col = VIOLET_METHOD if overcharged else CYAN_GLOW

    # 1. Bayangan lembut & cahaya dasar kaki
    pygame.draw.ellipse(layer, (0, 0, 0, 130), pygame.Rect(int(ox - 54 * s), int(oy + 84 * s), int(108 * s), int(18 * s)))
    draw_soft_glow(layer, (int(ox), int(oy + 88 * s)), int(48 * s), aura_col, peak_alpha=45, steps=7)

    # 2. Dua Pita Syal Emas-Biru Berkibar di Belakang Punggung (simulasi gelombang sinus)
    for tail_i, (y_off, len_f, col) in enumerate(((0.0, 1.0, (24, 42, 78)), (8.0, 0.78, (32, 54, 96)))):
        top_pts, bot_pts = [], []
        for k in range(11):
            u = k / 10.0
            wx = ox - (12 + 74 * len_f * u) * s - lunge * 16 * u * s
            wy = oy - (34 - y_off) * s + 18 * u * s + math.sin(t * 4.5 - u * 4.2 + tail_i) * (9.0 * u * s)
            thick = (9.0 * (1.0 - 0.65 * u)) * s
            top_pts.append((int(wx), int(wy - thick * 0.5)))
            bot_pts.append((int(wx), int(wy + thick * 0.5)))
        poly = [*top_pts, *reversed(bot_pts)]
        pygame.draw.polygon(layer, (*col, 235), poly)
        pygame.draw.lines(layer, (*GOLD_ARCANE, 185), False, top_pts, max(1, int(1.6 * s)))

    # 3. Jubah Panjang Melengkung (Bezier Sweeping Cloak — bukan kotak lurus!)
    sway = math.sin(t * 3.1) * 6.0 * s - lunge * 14.0 * s
    left_edge = _quad_bezier(
        (ox - 16 * s, oy - 36 * s),
        (ox - 36 * s + sway * 0.4, oy + 26 * s),
        (ox - 50 * s + sway, oy + 86 * s),
        steps=10,
    )
    right_edge = _quad_bezier(
        (ox + 16 * s, oy - 34 * s),
        (ox + 30 * s + lunge * 6 * s, oy + 24 * s),
        (ox + 36 * s + lunge * 10 * s, oy + 84 * s),
        steps=10,
    )
    # Tepi bawah bergelombang alami
    hem = [
        (int(ox + 14 * s), int(oy + 88 * s)),
        (int(ox - 4 * s + sway * 0.3), int(oy + 82 * s)),
        (int(ox - 24 * s + sway * 0.6), int(oy + 89 * s)),
    ]
    cloak_poly = [*left_edge, *reversed(hem), *reversed(right_edge)]
    # Lapis bayangan dasar gelap + lapis tengah biru malam + kilau tepi kiri (rim light)
    pygame.draw.polygon(layer, (11, 18, 36, 255), cloak_poly)

    inner_right = _quad_bezier(
        (ox + 4 * s, oy - 34 * s),
        (ox + 22 * s, oy + 24 * s),
        (ox + 32 * s, oy + 82 * s),
        steps=8,
    )
    mid_cloak = [
        (int(ox - 6 * s), int(oy - 34 * s)),
        *inner_right,
        (int(ox + 8 * s), int(oy + 84 * s)),
        (int(ox - 12 * s + sway * 0.3), int(oy + 80 * s)),
    ]
    pygame.draw.polygon(layer, (20, 34, 66, 255), mid_cloak)

    # Lipatan tengah emas & sulaman berlian di ujung jubah
    pygame.draw.lines(layer, (*GOLD_ARCANE, 200), False, right_edge, max(1, int(2 * s)))
    pygame.draw.lines(layer, (*blend_rgb(CYAN_GLOW, (80, 120, 180), 0.5), 140), False, left_edge, max(1, int(1.5 * s)))
    pygame.draw.line(layer, (*GOLD_ARCANE, 165), (int(ox - 20 * s), int(oy + 12 * s)), (int(ox + 22 * s), int(oy + 10 * s)), max(2, int(2.5 * s)))
    # Sulaman runik vertikal tengah
    for dy in (24, 42, 60):
        rx, ry = int(ox + 2 * s), int(oy + dy * s)
        d = max(3, int(4.5 * s))
        pygame.draw.polygon(layer, (*GOLD_ARCANE, 185), [(rx, ry - d), (rx + d, ry), (rx, ry + d), (rx - d, ry)], 1)

    # 4. Mantel Bahu Berlapis (Sleek Curved Mantle)
    mantle_l = _quad_bezier((ox - 34 * s, oy - 6 * s), (ox - 26 * s, oy - 32 * s), (ox - 4 * s, oy - 38 * s), 6)
    mantle_r = _quad_bezier((ox - 4 * s, oy - 38 * s), (ox + 26 * s, oy - 34 * s), (ox + 32 * s, oy - 8 * s), 6)
    mantle_bot = _quad_bezier((ox + 32 * s, oy - 8 * s), (ox + 2 * s, oy + 6 * s), (ox - 34 * s, oy - 6 * s), 6)
    mantle_poly = [*mantle_l, *mantle_r[1:], *mantle_bot[1:]]
    pygame.draw.polygon(layer, (24, 40, 78, 255), mantle_poly)
    pygame.draw.lines(layer, GOLD_ARCANE, False, mantle_bot, max(2, int(2.5 * s)))
    # Bros emas melingkar di kerah
    pygame.draw.circle(layer, GOLD_ARCANE, (int(ox + 6 * s), int(oy - 22 * s)), max(3, int(5.5 * s)))
    pygame.draw.circle(layer, aura_col, (int(ox + 6 * s), int(oy - 22 * s)), max(2, int(2.8 * s)))

    # 5. Tudung Runcing Elegan + Wajah Bayangan + Sepasang Mata Arkana Menyala
    hood_back = _quad_bezier((ox - 24 * s, oy - 32 * s), (ox - 28 * s, oy - 66 * s), (ox - 4 * s, oy - 84 * s), 7)
    hood_front = _quad_bezier((ox - 4 * s, oy - 84 * s), (ox + 22 * s, oy - 74 * s), (ox + 22 * s, oy - 42 * s), 7)
    hood_poly = [*hood_back, *hood_front[1:], (int(ox + 12 * s), int(oy - 30 * s)), (int(ox - 16 * s), int(oy - 30 * s))]
    pygame.draw.polygon(layer, (18, 30, 60, 255), hood_poly)
    pygame.draw.lines(layer, GOLD_ARCANE, False, hood_front, max(2, int(2.2 * s)))
    pygame.draw.lines(layer, (*CYAN_GLOW, 130), False, hood_back, max(1, int(1.5 * s)))

    # Rongga gelap wajah menghadap kanan
    face = [
        (int(ox - 2 * s), int(oy - 68 * s)),
        (int(ox + 18 * s), int(oy - 60 * s)),
        (int(ox + 17 * s), int(oy - 37 * s)),
        (int(ox - 4 * s), int(oy - 37 * s)),
    ]
    pygame.draw.polygon(layer, (5, 8, 16, 255), face)
    # Pendaran mata halus + bentuk mata tajam bergaya Hollow Knight
    draw_soft_glow(layer, (int(ox + 10 * s), int(oy - 52 * s)), int(14 * s), aura_col, peak_alpha=95, steps=6)
    pygame.draw.polygon(layer, aura_col, [(int(ox + 2 * s), int(oy - 54 * s)), (int(ox + 10 * s), int(oy - 52 * s)), (int(ox + 6 * s), int(oy - 48 * s))])
    pygame.draw.polygon(layer, TEXT_PRIMARY, [(int(ox + 12 * s), int(oy - 52 * s)), (int(ox + 17 * s), int(oy - 53 * s)), (int(ox + 15 * s), int(oy - 49 * s))])

    # 6. Lengan Terulur ke Kanan & Tongkat Astrolabe 3D Miring KELUAR (Bebas Menutupi Wajah!)
    hand_r = (ox + 44 * s + lunge * 16.0 * s, oy - 10 * s - lunge * 10.0 * s)
    sleeve = [
        (int(ox + 16 * s), int(oy - 26 * s)),
        (int(hand_r[0]), int(hand_r[1] - 5 * s)),
        (int(hand_r[0] - 4 * s), int(hand_r[1] + 9 * s)),
        (int(ox + 14 * s), int(oy - 4 * s)),
    ]
    pygame.draw.polygon(layer, (20, 34, 66, 255), sleeve)
    pygame.draw.line(layer, GOLD_ARCANE, (int(ox + 16 * s), int(oy - 26 * s)), (int(hand_r[0]), int(hand_r[1] - 5 * s)), max(1, int(2 * s)))

    # Sudut POSITIF (+0.26 rad) -> ujung atas tongkat menjulur jauh ke kanan depan Hero!
    staff_angle = 0.28 + lunge * 0.25
    stx = hand_r[0] + math.sin(staff_angle) * 76 * s
    sty = hand_r[1] - math.cos(staff_angle) * 76 * s
    sbx = hand_r[0] - math.sin(staff_angle) * 86 * s
    sby = hand_r[1] + math.cos(staff_angle) * 86 * s
    pygame.draw.line(layer, (34, 28, 24, 255), (int(sbx), int(sby)), (int(stx), int(sty)), max(3, int(6 * s)))
    pygame.draw.line(layer, GOLD_ARCANE, (int(sbx), int(sby)), (int(stx), int(sty)), max(1, int(2 * s)))

    # Kepala Tongkat: Soft Bloom + 3 Cincin Gimbal 3D Berputar!
    r_orb = 23.0 * s
    draw_soft_glow(layer, (int(stx), int(sty)), int(r_orb * 1.9), aura_col, peak_alpha=110, steps=8)
    for ring_i, (tilt_x, speed, col) in enumerate(((0.55, 1.8, GOLD_ARCANE), (1.15, -2.3, aura_col), (0.25, 1.3, GOLD_ARCANE))):
        ring_pts = []
        for k in range(25):
            ang = k * math.tau / 24.0
            rx, ry, _ = _rot3d(math.cos(ang), math.sin(ang), 0.0, tilt_x + t * speed * 0.35, t * speed, ring_i * 0.9)
            ring_pts.append((int(stx + rx * r_orb), int(sty + ry * r_orb)))
        pygame.draw.lines(layer, (*col, 230), True, ring_pts, max(1, int(2 * s)))
    pygame.draw.circle(layer, aura_col, (int(stx), int(sty)), max(4, int(6.5 * s)))
    pygame.draw.circle(layer, TEXT_PRIMARY, (int(stx), int(sty)), max(2, int(3.2 * s)))

    # 7. Grimoire Terbuka Melayang Halus di Kiri Bawah
    gx = ox - 56 * s
    gy = oy - 12 * s + 5.5 * s * math.sin(t * 3.2 + 0.7)
    flap = 4.0 * s * math.sin(t * 4.2)
    draw_soft_glow(layer, (int(gx), int(gy - 6 * s)), int(28 * s), CYAN_GLOW, peak_alpha=75, steps=6)
    page_l = [(int(gx), int(gy)), (int(gx - 20 * s), int(gy - 9 * s - flap)), (int(gx - 16 * s), int(gy + 10 * s - flap * 0.5)), (int(gx), int(gy + 15 * s))]
    page_r = [(int(gx), int(gy)), (int(gx + 20 * s), int(gy - 9 * s - flap)), (int(gx + 16 * s), int(gy + 10 * s - flap * 0.5)), (int(gx), int(gy + 15 * s))]
    pygame.draw.polygon(layer, (232, 224, 200, 240), page_l)
    pygame.draw.polygon(layer, (212, 204, 180, 240), page_r)
    pygame.draw.polygon(layer, GOLD_ARCANE, page_l, max(1, int(1.6 * s)))
    pygame.draw.polygon(layer, GOLD_ARCANE, page_r, max(1, int(1.6 * s)))
    pygame.draw.circle(layer, TEXT_PRIMARY, (int(gx), int(gy - 7 * s)), max(2, int(3 * s)))

    if hit_flash > 0.05:
        flash = layer.copy()
        flash.fill((255, 90, 110, int(190 * hit_flash)), special_flags=pygame.BLEND_RGBA_MULT)
        layer.blit(flash, (0, 0), special_flags=pygame.BLEND_RGBA_ADD)

    surface.blit(layer, (int(cx - ox), int(cy - oy)))


def draw_enemy_actor(
    surface: pygame.Surface,
    enemy: Enemy,
    center: tuple[float, float],
    scale: float,
    anim_time: float,
    *,
    lunge: float = 0.0,
    recoil: float = 0.0,
    hit_flash: float = 0.0,
    current_error: float | None = None,
    active_shield: float = 0.0,
    ode_y: float | None = None,
    is_victory: bool = False,
) -> None:
    """Merender entitas Musuh/Boss artikulasi 100% prosedural sesuai tipe matematikanya."""
    s = max(0.32, float(scale))
    t = anim_time
    bob = 5.5 * s * math.sin(t * 2.2 + 1.1)
    cx = center[0] - lunge * 34.0 * s + recoil * 22.0 * s
    cy = center[1] + bob

    box = int(round(340 * s))
    layer = pygame.Surface((box, box), pygame.SRCALPHA)
    ox, oy = box * 0.5, box * 0.53
    is_elite = "ELITE" in enemy.name.upper()

    pygame.draw.ellipse(layer, (0, 0, 0, 130), pygame.Rect(int(ox - 58 * s), int(oy + 88 * s), int(116 * s), int(20 * s)))

    if enemy.enemy_type == EnemyType.OPTIMIZATION_BOSS or enemy.is_boss:
        _draw_boss_architect(layer, ox, oy, s, t, lunge, current_error)
    elif enemy.enemy_type == EnemyType.WAVE_SHIELD:
        _draw_harmonic_seraph(layer, ox, oy, s, t, lunge, active_shield, enemy.shield_wave_harmonics, is_elite)
    elif enemy.enemy_type == EnemyType.ODE_GROWTH:
        _draw_ode_swarm_entity(layer, ox, oy, s, t, lunge, ode_y, enemy.initial_y, is_elite)
    else:
        _draw_root_sentinel(layer, ox, oy, s, t, lunge, current_error, enemy.enemy_id, is_elite)

    if is_victory:
        layer.set_alpha(55)
    elif hit_flash > 0.05:
        fl = layer.copy()
        fl.fill((255, 255, 255, int(185 * hit_flash)), special_flags=pygame.BLEND_RGBA_ADD)
        layer.blit(fl, (0, 0))

    surface.blit(layer, (int(cx - ox), int(cy - oy)))


def _draw_root_sentinel(
    layer: pygame.Surface,
    ox: float,
    oy: float,
    s: float,
    t: float,
    lunge: float,
    current_error: float | None,
    enemy_id: str,
    is_elite: bool,
) -> None:
    """Entitas Modul 3: Penjaga Obelisk Berbilah (Transistor/Spire) + Poliedron Kristal 3D Berputar."""
    primary = VIOLET_METHOD if is_elite else (AMBER_WARN if "exp" in enemy_id else CRIMSON_DIVERGE)
    edge = GOLD_ARCANE if is_elite else blend_rgb(primary, GOLD_ARCANE, 0.52)

    err_norm = 1.0 if (current_error is None or not math.isfinite(current_error)) else max(0.0, min(1.0, current_error / 8.0))
    fracture = (1.0 - err_norm) * 0.28

    draw_soft_glow(layer, (int(ox), int(oy + 2 * s)), int(74 * s), primary, peak_alpha=75, steps=9)

    # 1. Dua Bilah Pilar Obsidian Terapung Mengapit Inti (bergeser menyamping saat galat menyusut!)
    sep = (42 + fracture * 34) * s
    for side in (-1, 1):
        swing = -lunge * 24.0 * s if side == -1 else lunge * 8.0 * s
        px = ox + side * sep + swing
        py = oy + 6.0 * s * math.sin(t * 2.6 + side * 1.4)
        blade_outer = [
            (int(px), int(py - 68 * s)),
            (int(px + side * 24 * s), int(py - 28 * s)),
            (int(px + side * 18 * s), int(py + 46 * s)),
            (int(px), int(py + 70 * s)),
            (int(px - side * 10 * s), int(py + 28 * s)),
            (int(px - side * 8 * s), int(py - 32 * s)),
        ]
        # Bidang gelap + bidang bevel terang
        pygame.draw.polygon(layer, (18, 22, 36, 250), blade_outer)
        bevel = [blade_outer[0], blade_outer[1], blade_outer[2], (int(px), int(py + 12 * s))]
        pygame.draw.polygon(layer, (30, 36, 56, 235), bevel)
        pygame.draw.polygon(layer, (*edge, 210), blade_outer, max(1, int(1.8 * s)))
        # Garis runik menyala di tengah bilah
        pygame.draw.line(layer, primary, (int(px + side * 4 * s), int(py - 34 * s)), (int(px + side * 4 * s), int(py + 30 * s)), max(2, int(2.2 * s)))

    # 2. Inti Poliedron 3D Berputar di Tengah Rongga Obelisk
    _draw_polyhedron_3d(
        layer,
        (ox, oy + 4 * s),
        38.0 * s,
        t * 0.75,
        t * 1.25,
        0.3 * math.sin(t),
        (22, 24, 42),
        edge,
        primary,
        shape="icosahedron" if is_elite else "octahedron",
        explode=fracture,
    )

    # 3. Mahkota Visor Geometris Elegan (bukan kepala bulat kartun!)
    vy = oy - 68 * s + 3.0 * s * math.sin(t * 3.0)
    crown = [
        (int(ox), int(vy - 26 * s)),
        (int(ox + 18 * s), int(vy - 4 * s)),
        (int(ox + 14 * s), int(vy + 14 * s)),
        (int(ox), int(vy + 22 * s)),
        (int(ox - 14 * s), int(vy + 14 * s)),
        (int(ox - 18 * s), int(vy - 4 * s)),
    ]
    pygame.draw.polygon(layer, (16, 20, 34, 255), crown)
    pygame.draw.polygon(layer, (28, 34, 54, 255), [crown[0], crown[1], crown[2], (int(ox), int(vy + 6 * s))])
    pygame.draw.polygon(layer, edge, crown, max(1, int(2 * s)))
    # Mata celah vertikal bercahaya tajam menghadap Hero
    draw_soft_glow(layer, (int(ox - 3 * s), int(vy + 1 * s)), int(15 * s), primary, peak_alpha=125, steps=6)
    slit = [(int(ox - 3 * s), int(vy - 10 * s)), (int(ox + 2 * s), int(vy)), (int(ox - 3 * s), int(vy + 11 * s)), (int(ox - 8 * s), int(vy))]
    pygame.draw.polygon(layer, primary, slit)
    pygame.draw.circle(layer, TEXT_PRIMARY, (int(ox - 3 * s), int(vy)), max(2, int(3.2 * s)))

    # 4. Cincin orbit pecahan batu kecil di bawah
    for k in range(6):
        ang = t * 1.5 + k * (math.tau / 6.0)
        sx = ox + math.cos(ang) * 48 * s
        sy = oy + 68 * s + math.sin(ang) * 11 * s
        shard = [(int(sx), int(sy - 6 * s)), (int(sx + 4 * s), int(sy)), (int(sx), int(sy + 7 * s)), (int(sx - 4 * s), int(sy))]
        pygame.draw.polygon(layer, (30, 36, 56, 235), shard)
        pygame.draw.polygon(layer, edge, shard, 1)


def _draw_harmonic_seraph(
    layer: pygame.Surface,
    ox: float,
    oy: float,
    s: float,
    t: float,
    lunge: float,
    active_shield: float,
    harmonics: list[dict[str, float]],
    is_elite: bool,
) -> None:
    """Entitas Modul 2: Serafim Astrolabe Bersayap Kristal + Gelombang Fourier Hidup."""
    accent = VIOLET_METHOD if is_elite else CYAN_GLOW
    draw_soft_glow(layer, (int(ox), int(oy)), int(76 * s), accent, peak_alpha=70, steps=9)

    flap = 0.24 * math.sin(t * 3.2) + lunge * 0.30
    for side in (-1, 1):
        for feather_i in range(3):
            base_ang = (-0.42 + feather_i * 0.38 + flap * (1.0 - feather_i * 0.2)) * side
            length = (92.0 - feather_i * 12.0) * s
            sx = ox + side * 24 * s
            sy = oy - (14 - feather_i * 14) * s
            tx = sx + side * math.cos(base_ang) * length
            ty = sy + math.sin(base_ang) * length - 18 * s
            mid_x = (sx + tx) * 0.5
            mid_y = (sy + ty) * 0.5 - 9 * s
            wing_poly = [
                (int(sx), int(sy)),
                (int(mid_x), int(mid_y - 10 * s)),
                (int(tx), int(ty)),
                (int(mid_x), int(mid_y + 10 * s)),
            ]
            col = GOLD_ARCANE if feather_i == 0 else accent
            pygame.draw.polygon(layer, (*blend_rgb(BG_DEEP, col, 0.30), 235), wing_poly)
            pygame.draw.polygon(layer, (*blend_rgb(BG_DEEP, col, 0.55), 210), [wing_poly[0], wing_poly[1], wing_poly[2]])
            pygame.draw.polygon(layer, col, wing_poly, max(1, int(1.8 * s)))

    for idx, (rad, speed, col) in enumerate(((56 * s, 1.3, GOLD_ARCANE), (44 * s, -1.9, accent), (34 * s, 2.5, GOLD_ARCANE))):
        pts = []
        for k in range(33):
            a = k * math.tau / 32.0
            rx, ry, _ = _rot3d(math.cos(a), math.sin(a), 0.0, 0.45 + idx * 0.5, t * speed, idx * 0.7)
            pts.append((int(ox + rx * rad), int(oy + ry * rad)))
        pygame.draw.lines(layer, (*col, 235), True, pts, max(2, int(2.6 * s)))

    pygame.draw.circle(layer, (12, 20, 40, 255), (int(ox), int(oy)), int(28 * s))
    draw_soft_glow(layer, (int(ox), int(oy)), int(28 * s), accent, peak_alpha=120, steps=6)
    eye_diamond = [(int(ox), int(oy - 22 * s)), (int(ox + 15 * s), int(oy)), (int(ox), int(oy + 22 * s)), (int(ox - 15 * s), int(oy))]
    pygame.draw.polygon(layer, accent, eye_diamond)
    pygame.draw.polygon(layer, TEXT_PRIMARY, [(int(ox), int(oy - 11 * s)), (int(ox + 6 * s), int(oy)), (int(ox), int(oy + 11 * s)), (int(ox - 6 * s), int(oy))])
    pygame.draw.circle(layer, BG_DEEP, (int(ox - 2 * s), int(oy)), max(2, int(4 * s)))

    if active_shield > 0.0:
        n_rings = max(2, min(4, len(harmonics) or 3))
        ring_cols = (CYAN_GLOW, VIOLET_METHOD, GOLD_ARCANE, EMERALD_CONVERGE)
        for r_i in range(n_rings):
            freq = r_i + 2
            rad_base = (76 + r_i * 10) * s
            pts = []
            for k in range(49):
                a = k * math.tau / 48.0
                mod = 7.0 * s * math.sin(freq * a + t * (4.0 + r_i))
                pts.append((int(ox + (rad_base + mod) * math.cos(a)), int(oy + (rad_base * 0.85 + mod) * math.sin(a))))
            pygame.draw.lines(layer, (*ring_cols[r_i % 4], 185), True, pts, max(1, int(2 * s)))


def _draw_ode_swarm_entity(
    layer: pygame.Surface,
    ox: float,
    oy: float,
    s: float,
    t: float,
    lunge: float,
    ode_y: float | None,
    initial_y: float,
    is_elite: bool,
) -> None:
    """Entitas Modul 7: Sarang Poliedron + 20 Kawanan PDB yang menyusut seiring y(t)->0."""
    y_ratio = 1.0 if (ode_y is None or initial_y <= 0) else max(0.18, min(1.15, abs(ode_y) / initial_y))
    core_col = EMERALD_CONVERGE if not is_elite else CYAN_GLOW
    trim_col = GOLD_ARCANE

    draw_soft_glow(layer, (int(ox), int(oy)), int(74 * y_ratio * s), core_col, peak_alpha=75, steps=8)

    for strand in range(5):
        base_a = strand * (math.tau / 5.0) + t * 0.55
        pts = []
        for step in range(14):
            u = step / 13.0
            rad = (20 + 68 * u * y_ratio) * s
            ang = base_a + u * 2.1 + 0.25 * math.sin(t * 3.0 + strand)
            pts.append((int(ox + math.cos(ang) * rad), int(oy + math.sin(ang) * rad * 0.86)))
        pygame.draw.lines(layer, (*core_col, 130), False, pts, max(1, int(2 * s)))

    _draw_polyhedron_3d(
        layer,
        (ox, oy),
        (36.0 * (0.55 + 0.45 * y_ratio)) * s,
        -t * 0.8,
        t * 1.1,
        t * 0.4,
        (14, 34, 34),
        trim_col,
        core_col,
        shape="icosahedron",
    )

    swarm_count = max(5, int(round(20 * y_ratio)))
    for i in range(swarm_count):
        seed_a = i * 2.39996
        orbit_r = (42.0 + (i % 5) * 11.5) * y_ratio * s
        speed = (1.4 + (i % 4) * 0.45) * (1 if i % 2 == 0 else -1)
        ang = seed_a + t * speed
        bx = ox + math.cos(ang) * orbit_r - lunge * 18.0 * s
        by = oy + math.sin(ang) * orbit_r * 0.78
        heading = ang + (math.pi / 2.0 if speed > 0 else -math.pi / 2.0)
        sz = (5.5 + (i % 3) * 2.2) * s
        tip = (int(bx + math.cos(heading) * sz * 1.4), int(by + math.sin(heading) * sz * 1.4))
        w1 = (int(bx + math.cos(heading + 2.4) * sz), int(by + math.sin(heading + 2.4) * sz))
        w2 = (int(bx + math.cos(heading - 2.4) * sz), int(by + math.sin(heading - 2.4) * sz))
        col = GOLD_ARCANE if i % 5 == 0 else core_col
        pygame.draw.polygon(layer, (*col, 235), [tip, w1, w2])
        pygame.draw.polygon(layer, TEXT_PRIMARY, [tip, w1, w2], 1)


def _draw_boss_architect(
    layer: pygame.Surface,
    ox: float,
    oy: float,
    s: float,
    t: float,
    lunge: float,
    current_error: float | None,
) -> None:
    """Entitas Modul 10 (BOSS): Titan Arsitek Lembah Ganda dengan armor berlapis & kurva Bezier."""
    halo_r = 78.0 * s
    halo_cy = oy - 36 * s

    # 1. Soft radial bloom + Mahkota Astrolabe Raksasa
    draw_soft_glow(layer, (int(ox), int(halo_cy)), int(halo_r * 1.35), GOLD_ARCANE, peak_alpha=68, steps=10)
    pygame.draw.circle(layer, (*GOLD_ARCANE, 195), (int(ox), int(halo_cy)), int(halo_r), max(2, int(2.5 * s)))
    pygame.draw.circle(layer, (*AMBER_WARN, 155), (int(ox), int(halo_cy)), int(halo_r * 0.78), 1)
    for i in range(12):
        ang = t * 0.40 + i * (math.tau / 12.0)
        r_in = halo_r * 0.78
        r_out = halo_r * (1.18 if i % 3 == 0 else 1.04)
        p0 = (int(ox + r_in * math.cos(ang)), int(halo_cy + r_in * math.sin(ang)))
        p1 = (int(ox + r_out * math.cos(ang)), int(halo_cy + r_out * math.sin(ang)))
        pygame.draw.line(layer, GOLD_ARCANE, p0, p1, max(1, int(2.2 * s)))

    # 2. 5 Pita Jubah Void Melengkung Bergelombang di Bawah
    for idx, x_off in enumerate((-38, -20, 0, 20, 38)):
        pts_l, pts_r = [], []
        length = (86.0 if abs(x_off) > 25 else 98.0) * s
        for step in range(9):
            u = step / 8.0
            wave = math.sin(t * 3.4 - u * 3.1 + idx * 0.9) * (9.5 * u * s)
            px = ox + x_off * s * (1.0 + 0.18 * u) + wave
            py = oy + 14 * s + length * u
            wh = (13.0 * (1.0 - 0.62 * u)) * s
            pts_l.append((int(px - wh), int(py)))
            pts_r.append((int(px + wh), int(py)))
        poly = [*pts_l, *reversed(pts_r)]
        col = (14, 16, 32, 240) if idx % 2 == 0 else (20, 24, 44, 245)
        pygame.draw.polygon(layer, col, poly)
        pygame.draw.lines(layer, (*GOLD_ARCANE, 135), False, pts_l, 1)

    # 3. Pauldron Bahu Runcing & Armor Dada Berlapis (sculpted multi-plane obsidian & gold!)
    for side in (-1, 1):
        p_outer = _quad_bezier(
            (ox + side * 20 * s, oy - 44 * s),
            (ox + side * 52 * s, oy - 54 * s),
            (ox + side * 66 * s, oy - 22 * s),
            6,
        )
        p_inner = [
            (int(ox + side * 46 * s), int(oy - 8 * s)),
            (int(ox + side * 22 * s), int(oy - 14 * s)),
        ]
        pauldron = [*p_outer, *p_inner]
        pygame.draw.polygon(layer, (20, 22, 38, 255), pauldron)
        pygame.draw.polygon(layer, (34, 38, 60, 240), [p_outer[0], p_outer[2], p_outer[4], (int(ox + side * 34 * s), int(oy - 22 * s))])
        pygame.draw.lines(layer, GOLD_ARCANE, False, p_outer, max(2, int(2.2 * s)))

    # Pelat dada 3-susun bertingkat (bukan 1 pentagon datar!)
    upper_chest = [
        (int(ox - 42 * s), int(oy - 32 * s)),
        (int(ox), int(oy - 44 * s)),
        (int(ox + 42 * s), int(oy - 32 * s)),
        (int(ox + 30 * s), int(oy + 2 * s)),
        (int(ox), int(oy + 14 * s)),
        (int(ox - 30 * s), int(oy + 2 * s)),
    ]
    pygame.draw.polygon(layer, (18, 20, 36, 255), upper_chest)
    # Bidang kiri terang, bidang kanan gelap (3D rim contrast)
    pygame.draw.polygon(layer, (30, 34, 56, 245), [upper_chest[0], upper_chest[1], upper_chest[4], upper_chest[5]])
    pygame.draw.polygon(layer, GOLD_ARCANE, upper_chest, max(1, int(2 * s)))

    for tier_i, (ty, tw) in enumerate(((12, 26), (26, 20))):
        plate = [
            (int(ox - tw * s), int(oy + ty * s)),
            (int(ox), int(oy + (ty + 8) * s)),
            (int(ox + tw * s), int(oy + ty * s)),
            (int(ox + (tw - 6) * s), int(oy + (ty + 12) * s)),
            (int(ox), int(oy + (ty + 18) * s)),
            (int(ox - (tw - 6) * s), int(oy + (ty + 12) * s)),
        ]
        pygame.draw.polygon(layer, (24, 28, 46, 255), plate)
        pygame.draw.polygon(layer, (*GOLD_ARCANE, 195), plate, 1)

    # Inti energi dada ber-bloom halus
    draw_soft_glow(layer, (int(ox), int(oy - 10 * s)), int(26 * s), CRIMSON_DIVERGE, peak_alpha=125, steps=7)
    core = [(int(ox), int(oy - 24 * s)), (int(ox + 12 * s), int(oy - 10 * s)), (int(ox), int(oy + 6 * s)), (int(ox - 12 * s), int(oy - 10 * s))]
    pygame.draw.polygon(layer, CRIMSON_DIVERGE, core)
    pygame.draw.polygon(layer, GOLD_ARCANE, core, 2)
    pygame.draw.circle(layer, (255, 242, 200, 240), (int(ox), int(oy - 10 * s)), max(3, int(4.5 * s)))

    # 4. Helm & Sepasang Tanduk Lengkung Sabit Bezier Megah
    hy = oy - 64 * s
    for side in (-1, 1):
        h_outer = _quad_bezier(
            (ox + side * 12 * s, hy - 8 * s),
            (ox + side * 42 * s, hy - 18 * s),
            (ox + side * 48 * s, hy - 54 * s),
            8,
        )
        h_inner = _quad_bezier(
            (ox + side * 48 * s, hy - 54 * s),
            (ox + side * 30 * s, hy - 26 * s),
            (ox + side * 10 * s, hy - 20 * s),
            8,
        )
        horn_poly = [*h_outer, *h_inner[1:]]
        pygame.draw.polygon(layer, (26, 28, 44, 255), horn_poly)
        pygame.draw.lines(layer, GOLD_ARCANE, False, h_outer, max(1, int(1.8 * s)))

    helm = [
        (int(ox), int(hy - 30 * s)),
        (int(ox + 17 * s), int(hy - 12 * s)),
        (int(ox + 13 * s), int(hy + 14 * s)),
        (int(ox), int(hy + 22 * s)),
        (int(ox - 13 * s), int(hy + 14 * s)),
        (int(ox - 17 * s), int(hy - 12 * s)),
    ]
    pygame.draw.polygon(layer, (15, 17, 30, 255), helm)
    pygame.draw.polygon(layer, (28, 32, 52, 255), [helm[0], helm[5], helm[4], helm[3]])
    pygame.draw.polygon(layer, GOLD_ARCANE, helm, max(2, int(2 * s)))
    # Garis mahkota hidung + sepasang mata menyala
    pygame.draw.line(layer, GOLD_ARCANE, (int(ox), int(hy - 26 * s)), (int(ox), int(hy + 16 * s)), max(1, int(1.8 * s)))
    draw_soft_glow(layer, (int(ox), int(hy - 1 * s)), int(16 * s), AMBER_WARN, peak_alpha=95, steps=5)
    pygame.draw.line(layer, AMBER_WARN, (int(ox - 10 * s), int(hy - 3 * s)), (int(ox - 3 * s), int(hy + 1 * s)), max(2, int(2.8 * s)))
    pygame.draw.line(layer, AMBER_WARN, (int(ox + 3 * s), int(hy + 1 * s)), (int(ox + 10 * s), int(hy - 3 * s)), max(2, int(2.8 * s)))

    # 5. Dua Bola Energi Kembar ber-Soft Bloom (Local Min Crimson & Global Min Emas!)
    for side, orb_col in ((-1, CRIMSON_DIVERGE), (1, GOLD_ARCANE)):
        orb_x = ox + side * 86 * s - lunge * 22.0 * s
        orb_y = oy - 6 * s + 9.0 * s * math.sin(t * 3.1 + side * 1.5)
        r_orb = 17.0 * s
        draw_soft_glow(layer, (int(orb_x), int(orb_y)), int(r_orb * 2.4), orb_col, peak_alpha=125, steps=10)
        draw_soft_glow(layer, (int(orb_x), int(orb_y)), int(r_orb * 1.15), AMBER_WARN, peak_alpha=180, steps=6)
        pygame.draw.circle(layer, (255, 250, 232, 250), (int(orb_x), int(orb_y)), max(4, int(r_orb * 0.42)))
        # Cincin api kecil mengorbit
        for k in range(3):
            a = t * 4.2 * side + k * (math.tau / 3.0)
            px = int(orb_x + math.cos(a) * r_orb * 1.25)
            py = int(orb_y + math.sin(a) * r_orb * 1.25)
            pygame.draw.circle(layer, GOLD_ARCANE, (px, py), max(2, int(3.0 * s)))


def draw_enemy_portrait(
    surface: pygame.Surface,
    rect: pygame.Rect,
    enemy: Enemy,
    anim_time: float,
) -> None:
    """Merender potret hidup animasi entitas musuh di dalam bingkai briefing peta."""
    prev_clip = surface.get_clip()
    surface.set_clip(rect)
    scale = min(rect.width, rect.height) / 215.0
    draw_enemy_actor(
        surface,
        enemy,
        rect.center,
        scale,
        anim_time,
        active_shield=enemy.shield_strength,
        ode_y=enemy.initial_y,
    )
    surface.set_clip(prev_clip)
