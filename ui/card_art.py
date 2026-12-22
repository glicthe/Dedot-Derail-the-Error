"""Ilustrasi vektor arkana kustom untuk seluruh 19 kartu Slay the Error.

Setiap kartu memiliki emblem/karya seni geometris bercahaya yang unik di dalam
jendela ilustrasi kartu bergaya Grimoire RPG sehingga pemain langsung mengenali
fungsi metode numeriknya hanya dari gambarnya.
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
from ui.assets import blend_rgb


def draw_card_artwork(
    surface: pygame.Surface,
    rect: pygame.Rect,
    card_id: str,
    accent: tuple[int, int, int],
    anim_time: float = 0.0,
) -> None:
    """Merender jendela ilustrasi arkana unik untuk card_id di dalam rect."""
    if rect.width < 20 or rect.height < 20:
        return

    # 1. Latar gradien atmosferik di dalam bingkai gambar kartu
    art_surf = pygame.Surface(rect.size, pygame.SRCALPHA)
    w, h = rect.size
    top_c = blend_rgb(BG_DEEP, accent, 0.22)
    bot_c = blend_rgb(BG_DEEP, (4, 6, 14), 0.7)
    for row in range(0, h, 2):
        t = row / max(1, h - 1)
        col = blend_rgb(top_c, bot_c, t)
        pygame.draw.line(art_surf, (*col, 255), (0, row), (w, row), 2)

    # Halo radial lembut di tengah karya seni
    cx, cy = w // 2, h // 2
    pygame.draw.circle(art_surf, (*accent, 34), (cx, cy), min(w, h) // 2)
    pygame.draw.circle(art_surf, (*accent, 18), (cx, cy), int(min(w, h) * 0.72))

    # Grid samar di latar ilustrasi
    for gx in range(12, w, 18):
        pygame.draw.line(art_surf, (*accent, 18), (gx, 0), (gx, h), 1)
    for gy in range(10, h, 18):
        pygame.draw.line(art_surf, (*accent, 18), (0, gy), (w, gy), 1)

    # 2. Dispatch ilustrasi khas tiap metode numerik
    _draw_motif(art_surf, w, h, card_id, accent, anim_time)

    # 3. Tempel ke permukaan utama dengan bingkai emas tipis
    surface.blit(art_surf, rect.topleft)
    pygame.draw.rect(surface, blend_rgb(accent, GOLD_ARCANE, 0.4), rect, 1, border_radius=5)


def _draw_motif(
    s: pygame.Surface,
    w: int,
    h: int,
    card_id: str,
    accent: tuple[int, int, int],
    t: float,
) -> None:
    cx, cy = w // 2, h // 2

    if card_id == "bisection":
        # Gerbang cahaya [a, b] menjepit kurva parabola + garis potong titik tengah emas
        pts = [
            (int(w * (0.1 + 0.8 * i / 20)), int(h * (0.82 - 0.65 * ((i / 20) ** 2))))
            for i in range(21)
        ]
        pygame.draw.line(s, (160, 190, 230, 130), (6, cy + 4), (w - 6, cy + 4), 1)
        pygame.draw.lines(s, CYAN_GLOW, False, pts, 2)
        # Dinding braket kiri & kanan
        lx, rx = int(w * 0.22), int(w * 0.78)
        pygame.draw.line(s, GOLD_ARCANE, (lx, 8), (lx, h - 8), 3)
        pygame.draw.line(s, GOLD_ARCANE, (rx, 8), (rx, h - 8), 3)
        # Panah menjepit ke titik tengah
        pygame.draw.polygon(s, GOLD_ARCANE, [(lx + 10, cy), (lx + 3, cy - 5), (lx + 3, cy + 5)])
        pygame.draw.polygon(s, GOLD_ARCANE, [(rx - 10, cy), (rx - 3, cy - 5), (rx - 3, cy + 5)])
        pygame.draw.line(s, EMERALD_CONVERGE, (cx, 10), (cx, h - 10), 2)
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, cy + 4), 5)

    elif card_id == "newton_raphson":
        # Kurva curam + sinar laser garis singgung emas-cyan memotong sumbu-x
        pts = [
            (int(w * (0.12 + 0.78 * i / 20)), int(h * (0.84 - 0.72 * ((i / 20) ** 2.1))))
            for i in range(21)
        ]
        pygame.draw.line(s, (160, 190, 230, 140), (6, int(h * 0.76)), (w - 6, int(h * 0.76)), 1)
        pygame.draw.lines(s, CYAN_GLOW, False, pts, 2)
        p_top = pts[17]
        p_hit = (int(w * 0.44), int(h * 0.76))
        # Glow laser garis singgung
        pygame.draw.line(s, (*GOLD_ARCANE, 110), p_top, p_hit, 7)
        pygame.draw.line(s, GOLD_ARCANE, p_top, p_hit, 3)
        pygame.draw.line(s, TEXT_PRIMARY, p_top, p_hit, 1)
        pygame.draw.circle(s, GOLD_ARCANE, p_top, 5)
        # Percikan tumbukan di akar
        pygame.draw.circle(s, CYAN_GLOW, p_hit, 7)
        pygame.draw.circle(s, TEXT_PRIMARY, p_hit, 3)

    elif card_id == "taylor_series":
        # Gelombang sinus + polinomial emas bertingkat (P1, P3, P5) dari titik pusat a
        base_pts, poly_pts = [], []
        for i in range(25):
            u = (i / 24.0) * 2.0 - 1.0
            px = int(w * (0.08 + 0.84 * (i / 24.0)))
            y_sin = cy - int(h * 0.34 * math.sin(u * 2.6))
            y_poly = cy - int(h * 0.34 * max(-1.2, min(1.2, u * 2.6 - ((u * 2.6) ** 3) / 6.0)))
            base_pts.append((px, y_sin))
            poly_pts.append((px, y_poly))
        pygame.draw.lines(s, (*CYAN_GLOW, 170), False, base_pts, 2)
        pygame.draw.lines(s, GOLD_ARCANE, False, poly_pts, 3)
        # Lingkaran ekspansi pusat a
        pygame.draw.circle(s, (*GOLD_ARCANE, 110), (cx, cy), 14, 1)
        pygame.draw.circle(s, (*GOLD_ARCANE, 180), (cx, cy), 8, 1)
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, cy), 4)

    elif card_id == "fourier_decompose":
        # Prisma arkana memecah 1 gelombang gabungan menjadi 3 pita harmonik pelangi
        colors = (CYAN_GLOW, VIOLET_METHOD, EMERALD_CONVERGE, GOLD_ARCANE)
        for k_idx, col in enumerate(colors):
            freq = k_idx + 1
            amp = max(4, int(h * (0.28 / freq + 0.06)))
            y_off = int(h * (0.24 + 0.18 * k_idx))
            pts = [
                (
                    int(w * (0.08 + 0.84 * i / 28)),
                    y_off + int(amp * math.sin(freq * (i / 28.0) * math.tau + t * 2.5)),
                )
                for i in range(29)
            ]
            pygame.draw.lines(s, col, False, pts, 2)
        # Prisma berlian di tengah
        prism = [(cx, 10), (cx + 14, cy), (cx, h - 10), (cx - 14, cy)]
        pygame.draw.polygon(s, (*BG_DEEP, 180), prism)
        pygame.draw.polygon(s, TEXT_PRIMARY, prism, 2)

    elif card_id == "rectangle_block":
        # 4 balok Riemann hijau + kilatan retakan merah kecil (penalti truncation)
        base_y = h - 10
        heights = (0.35, 0.56, 0.72, 0.48)
        bar_w = int((w - 26) / 4)
        for i, hf in enumerate(heights):
            bh = int((h - 22) * hf)
            r = pygame.Rect(13 + i * bar_w, base_y - bh, bar_w - 3, bh)
            pygame.draw.rect(s, (*EMERALD_CONVERGE, 90), r)
            pygame.draw.rect(s, EMERALD_CONVERGE, r, 2)
        # Simbol percikan truncation error di pojok kanan atas
        pygame.draw.line(s, CRIMSON_DIVERGE, (w - 22, 10), (w - 10, 22), 2)
        pygame.draw.line(s, CRIMSON_DIVERGE, (w - 10, 10), (w - 22, 22), 2)

    elif card_id == "trapezoid_block":
        # 3 trapesium zamrud rapi membentuk perisai kurva
        base_y = h - 10
        ys = [int(h * f) for f in (0.62, 0.36, 0.24, 0.48)]
        xs = [int(14 + (w - 28) * i / 3) for i in range(4)]
        for i in range(3):
            poly = [(xs[i], base_y), (xs[i], ys[i]), (xs[i + 1], ys[i + 1]), (xs[i + 1], base_y)]
            pygame.draw.polygon(s, (*EMERALD_CONVERGE, 105), poly)
            pygame.draw.polygon(s, EMERALD_CONVERGE, poly, 2)
        pygame.draw.lines(s, CYAN_GLOW, False, list(zip(xs, ys)), 3)

    elif card_id == "simpson_block":
        # Kubah parabola Lagrange bercahaya tinggi + emblem perisai emas
        base_y = h - 10
        curve = []
        for i in range(25):
            u = (i / 24.0) * 2.0 - 1.0
            px = int(12 + (w - 24) * (i / 24.0))
            py = int(h * 0.22 + (h * 0.44) * (u * u))
            curve.append((px, py))
        fill_poly = [(curve[0][0], base_y), *curve, (curve[-1][0], base_y)]
        pygame.draw.polygon(s, (*EMERALD_CONVERGE, 115), fill_poly)
        pygame.draw.lines(s, GOLD_ARCANE, False, curve, 3)
        # Garis partisi genap (n=4)
        for frac in (0.25, 0.5, 0.75):
            px = int(12 + (w - 24) * frac)
            pygame.draw.line(s, (*GOLD_ARCANE, 140), (px, base_y), (px, int(h * 0.26)), 1)
        # Bintang kilau di puncak kubah
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, int(h * 0.22)), 4)

    elif card_id == "adjust_partition":
        # Cakram/dial partisi emas dengan pembagian grid genap menyala
        r = min(w, h) // 2 - 8
        pygame.draw.circle(s, (*VIOLET_METHOD, 80), (cx, cy), r)
        pygame.draw.circle(s, GOLD_ARCANE, (cx, cy), r, 2)
        for i in range(6):
            ang = i * (math.tau / 6.0) + t * 0.8
            p1 = (cx + int(r * math.cos(ang)), cy + int(r * math.sin(ang)))
            pygame.draw.line(s, CYAN_GLOW, (cx, cy), p1, 2)
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, cy), 4)

    elif card_id == "forward_diff":
        # Mata kronomansi (intip masa depan) + panah sekan maju (x -> x+h)
        eye_top = [(cx - 32, cy), (cx - 14, cy - 16), (cx + 14, cy - 16), (cx + 32, cy)]
        eye_bot = [(cx - 32, cy), (cx - 14, cy + 16), (cx + 14, cy + 16), (cx + 32, cy)]
        pygame.draw.lines(s, VIOLET_METHOD, False, eye_top, 3)
        pygame.draw.lines(s, VIOLET_METHOD, False, eye_bot, 3)
        pygame.draw.circle(s, CYAN_GLOW, (cx, cy), 9)
        pygame.draw.circle(s, BG_DEEP, (cx, cy), 4)
        pygame.draw.line(s, GOLD_ARCANE, (cx + 16, cy), (w - 10, cy - 14), 3)
        pygame.draw.polygon(s, GOLD_ARCANE, [(w - 8, cy - 15), (w - 18, cy - 14), (w - 13, cy - 6)])

    elif card_id == "backward_diff":
        # Lingkaran putar balik waktu (replay discard) dengan panah berlawanan jarum jam
        r = min(w, h) // 2 - 9
        rect_arc = pygame.Rect(cx - r, cy - r, r * 2, r * 2)
        pygame.draw.arc(s, VIOLET_METHOD, rect_arc, 0.4, math.pi * 1.85, 4)
        pygame.draw.arc(s, CYAN_GLOW, rect_arc.inflate(-10, -10), 0.7, math.pi * 1.7, 2)
        # Kepala panah mundur
        pygame.draw.polygon(s, GOLD_ARCANE, [(cx - r - 2, cy - 2), (cx - r + 10, cy - 10), (cx - r + 10, cy + 6)])
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, cy), 4)

    elif card_id == "central_diff":
        # Bintang ganda resonansi 2x di antara (x-h) dan (x+h)
        pygame.draw.line(s, (*CYAN_GLOW, 170), (14, h - 14), (w - 14, 14), 3)
        for ox in (-18, 18):
            pts = []
            for i in range(8):
                rr = 14 if i % 2 == 0 else 6
                ang = i * math.pi / 4 + t
                pts.append((cx + ox + int(rr * math.cos(ang)), cy + int(rr * math.sin(ang))))
            pygame.draw.polygon(s, GOLD_ARCANE if ox > 0 else VIOLET_METHOD, pts)
        pygame.draw.circle(s, TEXT_PRIMARY, (cx, cy), 5)

    elif card_id == "euler_step":
        # Vektor kemiringan patah-patah (langkah Euler tangga kasar)
        pts = [(12, 16), (int(w * 0.36), int(h * 0.42)), (int(w * 0.64), int(h * 0.58)), (w - 14, h - 14)]
        pygame.draw.lines(s, AMBER_WARN, False, pts, 3)
        for p in pts:
            pygame.draw.circle(s, TEXT_PRIMARY, p, 4)
        # Garis peluruhan eksak pembanding di belakang
        exact = [(int(12 + (w - 26) * i / 16), int(16 + (h - 30) * (1.0 - math.exp(-2.2 * i / 16)))) for i in range(17)]
        pygame.draw.lines(s, (*CYAN_GLOW, 120), False, exact, 1)

    elif card_id == "rk4_step":
        # Komet bercahaya 4-sayap (k1, k2, k3, k4) melengkung mulus emas-zamrud
        curve = [(int(12 + (w - 24) * i / 22), int(14 + (h - 26) * (1.0 - math.exp(-2.6 * i / 22)))) for i in range(23)]
        pygame.draw.lines(s, (*GOLD_ARCANE, 110), False, curve, 7)
        pygame.draw.lines(s, EMERALD_CONVERGE, False, curve, 3)
        # 4 titik vektor k1..k4 bercahaya emas
        for idx in (3, 9, 15, 21):
            px, py = curve[idx]
            pygame.draw.circle(s, GOLD_ARCANE, (px, py), 5)
            pygame.draw.circle(s, TEXT_PRIMARY, (px, py), 2)

    elif card_id == "gradient_descent":
        # Lembah energi curam + bola cahaya meluncur menuruni gradien
        curve = [
            (int(10 + (w - 20) * i / 24), int(h * 0.22 + (h * 0.62) * (1.0 - ((i / 24.0 * 2.0 - 1.0) ** 2)) * -0.9 + h * 0.56))
            for i in range(25)
        ]
        # U-valley parabola
        valley = [
            (int(10 + (w - 20) * i / 24), int(h * 0.84 - (h * 0.66) * ((i / 24.0 * 2.0 - 1.0) ** 2)))
            for i in range(25)
        ]
        pygame.draw.lines(s, CYAN_GLOW, False, valley, 2)
        ball = valley[5]
        target = valley[12]
        pygame.draw.line(s, GOLD_ARCANE, ball, target, 3)
        pygame.draw.circle(s, GOLD_ARCANE, ball, 6)
        pygame.draw.circle(s, EMERALD_CONVERGE, target, 6)

    elif card_id == "simulated_annealing":
        # Lanskap 2 lembah + busur lompatan api emas melompati puncak bukit!
        double_v = []
        for i in range(29):
            u = (i / 28.0) * 2.4 - 1.2
            val = 0.55 * ((u * u - 0.72) ** 2) + 0.12 * u
            px = int(8 + (w - 16) * (i / 28.0))
            py = int(h * 0.84 - val * h * 1.15)
            double_v.append((px, max(12, min(h - 8, py))))
        pygame.draw.lines(s, (*CYAN_GLOW, 175), False, double_v, 2)
        # Busur lompatan phoenix dari lembah kanan ke lembah kiri
        arc_pts = []
        for i in range(19):
            f = i / 18.0
            px = int(w * (0.76 - 0.54 * f))
            py = int(h * (0.64 - 0.48 * math.sin(math.pi * f)))
            arc_pts.append((px, py))
        pygame.draw.lines(s, (*CRIMSON_DIVERGE, 120), False, arc_pts, 6)
        pygame.draw.lines(s, GOLD_ARCANE, False, arc_pts, 3)
        pygame.draw.circle(s, AMBER_WARN, arc_pts[-1], 6)
        pygame.draw.circle(s, TEXT_PRIMARY, arc_pts[-1], 3)

    elif card_id in ("tune_alpha_up", "tune_alpha_down"):
        # Panah energi skala alpha naik/turun dalam lingkaran emas
        is_up = card_id == "tune_alpha_up"
        col = GOLD_ARCANE if is_up else CYAN_GLOW
        pygame.draw.circle(s, (*col, 70), (cx, cy), min(w, h) // 2 - 8, 2)
        if is_up:
            pts = [(cx, 12), (cx + 18, cy + 4), (cx + 7, cy + 4), (cx + 7, h - 12), (cx - 7, h - 12), (cx - 7, cy + 4), (cx - 18, cy + 4)]
        else:
            pts = [(cx, h - 12), (cx + 18, cy - 4), (cx + 7, cy - 4), (cx + 7, 12), (cx - 7, 12), (cx - 7, cy - 4), (cx - 18, cy - 4)]
        pygame.draw.polygon(s, col, pts)
        pygame.draw.polygon(s, TEXT_PRIMARY, pts, 1)

    else:
        # Kartu Status (Truncation Error / Round-off Error): kristal retak merah korup
        diamond = [(cx, 10), (cx + 22, cy), (cx, h - 10), (cx - 22, cy)]
        pygame.draw.polygon(s, (*CRIMSON_DIVERGE, 105), diamond)
        pygame.draw.polygon(s, CRIMSON_DIVERGE, diamond, 2)
        # Garis retakan petir glitch
        crack = [(cx - 5, 14), (cx + 4, cy - 6), (cx - 6, cy + 4), (cx + 5, h - 14)]
        pygame.draw.lines(s, TEXT_PRIMARY, False, crack, 2)
        pygame.draw.line(s, AMBER_WARN, (12, cy - 6), (cx - 14, cy - 6), 2)
        pygame.draw.line(s, AMBER_WARN, (cx + 14, cy + 7), (w - 12, cy + 7), 2)
