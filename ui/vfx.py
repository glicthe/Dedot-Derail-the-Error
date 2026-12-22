"""Mesin efek visual (VFX), partikel 60 FPS, animasi aktor, & teks melayang.

Menghubungkan setiap eksekusi metode numerik (Modul 2, 3, 5, 6, 7, 10) dengan
efek sihir sinematik di atas Living Math Battlefield antara Hero dan Musuh.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field

import pygame

from config import (
    AMBER_WARN,
    BG_DEEP,
    CRIMSON_DIVERGE,
    CYAN_GLOW,
    EMERALD_CONVERGE,
    FONT_MONO,
    FONT_SANS,
    GOLD_ARCANE,
    TEXT_PRIMARY,
    VIOLET_METHOD,
)
from engine.combat.models import Card, CombatState, NumericalResult


@dataclass
class Particle:
    """Satu partikel cahaya arkana dengan kecepatan, gravitasi lembut, dan peluruhan."""

    x: float
    y: float
    vx: float
    vy: float
    color: tuple[int, int, int]
    radius: float
    life: float
    max_life: float
    gravity: float = 0.0
    drag: float = 0.96


@dataclass
class SpellBeam:
    """Sinar mantra / busur parabola / gelombang proyektil antara dua titik."""

    kind: str  # "laser", "arc", "ring", "clamp"
    start: tuple[float, float]
    end: tuple[float, float]
    color: tuple[int, int, int]
    life: float
    max_life: float
    width: int = 5
    extra: dict[str, float] = field(default_factory=dict)


@dataclass
class FloatingText:
    """Teks angka damage/block/status melayang ala game RPG."""

    text: str
    x: float
    y: float
    color: tuple[int, int, int]
    life: float = 1.25
    max_life: float = 1.25
    vy: float = -48.0
    large: bool = False


class BattleVFXManager:
    """Mengelola seluruh animasi karakter, partikel ambient, sinar mantra, & teks melayang."""

    def __init__(self, width: int = 1174, height: int = 552) -> None:
        self.width = max(200, int(width))
        self.height = max(200, int(height))
        self._rng = random.Random(1337)

        self.particles: list[Particle] = []
        self.beams: list[SpellBeam] = []
        self.floating_texts: list[FloatingText] = []

        # Status animasi kinematik Hero & Musuh
        self.anim_time: float = 0.0
        self.hero_lunge: float = 0.0
        self.hero_recoil: float = 0.0
        self.hero_flash: float = 0.0
        self.enemy_lunge: float = 0.0
        self.enemy_recoil: float = 0.0
        self.enemy_flash: float = 0.0
        self.shield_pulse: float = 0.0

        # Partikel debu cahaya latar belakang (ambient motes)
        self._ambient: list[list[float]] = []
        self._init_ambient(28)
        self._fonts: dict[str, pygame.font.Font] = {}

    def _init_ambient(self, count: int) -> None:
        self._ambient.clear()
        for _ in range(count):
            self._ambient.append([
                self._rng.uniform(16.0, self.width - 16.0),
                self._rng.uniform(16.0, self.height - 16.0),
                self._rng.uniform(-10.0, 10.0),
                self._rng.uniform(-18.0, -5.0),
                self._rng.uniform(1.5, 3.6),
                self._rng.uniform(0.0, math.tau),
                float(self._rng.choice((0, 1, 2))),
            ])

    def _get_fonts(self) -> dict[str, pygame.font.Font]:
        if not self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonts = {
                "big": pygame.font.SysFont(FONT_SANS, 26, bold=True),
                "med": pygame.font.SysFont(FONT_MONO, 19, bold=True),
            }
        return self._fonts

    def clear(self) -> None:
        """Mereset efek aktif saat berpindah pertarungan."""
        self.particles.clear()
        self.beams.clear()
        self.floating_texts.clear()
        self.hero_lunge = 0.0
        self.hero_recoil = 0.0
        self.hero_flash = 0.0
        self.enemy_lunge = 0.0
        self.enemy_recoil = 0.0
        self.enemy_flash = 0.0
        self.shield_pulse = 0.0

    def spawn_burst(
        self,
        pos: tuple[float, float],
        color: tuple[int, int, int],
        count: int = 18,
        speed: float = 160.0,
        life: float = 0.65,
        gravity: float = 90.0,
    ) -> None:
        """Memunculkan ledakan percikan partikel di titik pos."""
        px, py = pos
        for _ in range(count):
            ang = self._rng.uniform(0.0, math.tau)
            spd = self._rng.uniform(speed * 0.28, speed)
            self.particles.append(
                Particle(
                    x=px,
                    y=py,
                    vx=math.cos(ang) * spd,
                    vy=math.sin(ang) * spd - 20.0,
                    color=color,
                    radius=self._rng.uniform(2.2, 5.2),
                    life=life * self._rng.uniform(0.65, 1.15),
                    max_life=life,
                    gravity=gravity,
                )
            )

    def spawn_text(
        self,
        text: str,
        pos: tuple[float, float],
        color: tuple[int, int, int],
        *,
        large: bool = False,
    ) -> None:
        """Menambahkan angka / pesan melayang di posisi arena."""
        jitter = self._rng.uniform(-14.0, 14.0)
        self.floating_texts.append(
            FloatingText(
                text=text,
                x=pos[0] + jitter,
                y=pos[1],
                color=color,
                large=large,
            )
        )

    def trigger_card_vfx(
        self,
        card: Card,
        result: NumericalResult | None,
        state: CombatState,
        hero_pos: tuple[float, float],
        enemy_pos: tuple[float, float],
        prev_error: float,
        prev_shield: float,
        prev_block: float,
    ) -> None:
        """Memicu efek sihir khas sesuai metode kartu numerik yang baru dimainkan."""
        if result is None:
            return
        mid = ((hero_pos[0] + enemy_pos[0]) * 0.5, (hero_pos[1] + enemy_pos[1]) * 0.48)
        key = card.method_key

        # 1. Kasus Divergensi / Guard Berbahaya -> Ledakan balik ke Hero!
        if result.is_divergent:
            self.hero_recoil = 1.0
            self.hero_flash = 1.0
            self.beams.append(
                SpellBeam(
                    kind="laser",
                    start=mid,
                    end=hero_pos,
                    color=CRIMSON_DIVERGE,
                    life=0.55,
                    max_life=0.55,
                    width=8,
                )
            )
            self.spawn_burst(hero_pos, CRIMSON_DIVERGE, count=28, speed=210.0, life=0.75)
            if result.stability_penalty > 0:
                self.spawn_text(
                    f"DIVERGEN! -{result.stability_penalty} HP",
                    (hero_pos[0], hero_pos[1] - 58),
                    CRIMSON_DIVERGE,
                    large=True,
                )
            return

        # 2. Modul 3: Bisection & Newton-Raphson
        if key == "bisection":
            self.hero_lunge = 0.8
            self.enemy_recoil = 0.75
            self.enemy_flash = 0.75
            self.beams.append(
                SpellBeam(
                    kind="clamp",
                    start=(mid[0] - 180, mid[1]),
                    end=(mid[0] + 180, mid[1]),
                    color=GOLD_ARCANE,
                    life=0.55,
                    max_life=0.55,
                    width=4,
                )
            )
            self.spawn_burst(enemy_pos, GOLD_ARCANE, count=20, speed=175.0)
            self.spawn_text("INTERVAL -50%", (enemy_pos[0], enemy_pos[1] - 54), GOLD_ARCANE)

        elif key == "newton_raphson":
            self.hero_lunge = 1.0
            self.enemy_recoil = 1.0
            self.enemy_flash = 1.0
            self.beams.append(
                SpellBeam(
                    kind="laser",
                    start=(hero_pos[0] + 40, hero_pos[1] - 18),
                    end=enemy_pos,
                    color=CYAN_GLOW,
                    life=0.50,
                    max_life=0.50,
                    width=9,
                )
            )
            self.spawn_burst(enemy_pos, CYAN_GLOW, count=30, speed=230.0, life=0.75)
            self.spawn_burst(enemy_pos, GOLD_ARCANE, count=14, speed=150.0, life=0.6)
            self.spawn_text(
                f"TANGENT! e={state.current_error:.3f}",
                (enemy_pos[0], enemy_pos[1] - 60),
                CYAN_GLOW,
                large=True,
            )

        # 3. Modul 2: Taylor & Fourier
        elif key == "taylor_series":
            self.hero_lunge = 0.75
            self.enemy_recoil = 0.7
            self.enemy_flash = 0.65
            self.beams.append(
                SpellBeam(
                    kind="ring",
                    start=mid,
                    end=enemy_pos,
                    color=GOLD_ARCANE,
                    life=0.60,
                    max_life=0.60,
                    extra={"max_r": 160.0},
                )
            )
            self.spawn_burst(enemy_pos, GOLD_ARCANE, count=22, speed=180.0)
            order = result.metadata.get("order", state.taylor_order)
            self.spawn_text(f"TAYLOR P_{order}(x)", (enemy_pos[0], enemy_pos[1] - 54), GOLD_ARCANE)

        elif key == "fourier_decompose":
            self.hero_lunge = 0.9
            self.enemy_recoil = 1.0
            self.enemy_flash = 0.95
            for idx, col in enumerate((CYAN_GLOW, VIOLET_METHOD, EMERALD_CONVERGE, GOLD_ARCANE)):
                self.beams.append(
                    SpellBeam(
                        kind="ring",
                        start=enemy_pos,
                        end=enemy_pos,
                        color=col,
                        life=0.65 - idx * 0.08,
                        max_life=0.65,
                        extra={"max_r": 135.0 + idx * 24.0},
                    )
                )
            self.spawn_burst(enemy_pos, CYAN_GLOW, count=32, speed=240.0, life=0.85)
            if prev_shield > 0.0 and state.active_shield <= 0.0:
                self.spawn_text("PERISAI PECAH!", (enemy_pos[0], enemy_pos[1] - 68), EMERALD_CONVERGE, large=True)
            else:
                self.spawn_text("FOURIER SPEKTRUM", (enemy_pos[0], enemy_pos[1] - 56), CYAN_GLOW)

        # 4. Modul 5: Integrasi Numerik -> Perisai Block
        elif key in ("rectangle_integration", "trapezoid_integration", "simpson_integration"):
            self.shield_pulse = 1.0
            gained = max(0.0, state.block - prev_block)
            col = GOLD_ARCANE if key == "simpson_integration" else EMERALD_CONVERGE
            self.beams.append(
                SpellBeam(
                    kind="arc",
                    start=mid,
                    end=(hero_pos[0] + 28, hero_pos[1]),
                    color=col,
                    life=0.55,
                    max_life=0.55,
                    width=6,
                    extra={"height": 70.0},
                )
            )
            self.spawn_burst((hero_pos[0] + 28, hero_pos[1]), col, count=24, speed=150.0, gravity=25.0)
            self.spawn_text(f"+{gained:.1f} BLOK", (hero_pos[0] + 10, hero_pos[1] - 58), EMERALD_CONVERGE, large=True)
            if result.status_cards_to_add:
                self.spawn_burst((hero_pos[0], hero_pos[1] + 24), CRIMSON_DIVERGE, count=12, speed=110.0)
                self.spawn_text("+TRUNCATION ERR", (hero_pos[0] + 15, hero_pos[1] - 26), CRIMSON_DIVERGE)

        # 5. Modul 6: Turunan Numerik
        elif key in ("forward_diff", "backward_diff", "central_diff"):
            self.beams.append(
                SpellBeam(
                    kind="ring",
                    start=hero_pos,
                    end=hero_pos,
                    color=VIOLET_METHOD,
                    life=0.55,
                    max_life=0.55,
                    extra={"max_r": 120.0},
                )
            )
            self.spawn_burst(hero_pos, VIOLET_METHOD, count=20, speed=145.0, gravity=0.0)
            if key == "central_diff":
                self.spawn_text("2x OVERCHARGE!", (hero_pos[0], hero_pos[1] - 62), VIOLET_METHOD, large=True)
            elif key == "forward_diff":
                self.spawn_text("INTIP MASA DEPAN", (hero_pos[0], hero_pos[1] - 54), CYAN_GLOW)
            else:
                self.spawn_text("REPLAY DISCARD!", (hero_pos[0], hero_pos[1] - 54), VIOLET_METHOD)

        # 6. Modul 7: PDB (Euler / RK4)
        elif key in ("euler_ode", "rk4_ode"):
            self.hero_lunge = 0.9 if key == "rk4_ode" else 0.65
            self.enemy_recoil = 0.9 if key == "rk4_ode" else 0.6
            self.enemy_flash = 0.85
            col = EMERALD_CONVERGE if key == "rk4_ode" else AMBER_WARN
            self.beams.append(
                SpellBeam(
                    kind="arc",
                    start=(hero_pos[0] + 35, hero_pos[1] - 10),
                    end=enemy_pos,
                    color=col,
                    life=0.55,
                    max_life=0.55,
                    width=8 if key == "rk4_ode" else 5,
                    extra={"height": 55.0},
                )
            )
            self.spawn_burst(enemy_pos, col, count=28 if key == "rk4_ode" else 16, speed=200.0)
            tag = "RK4 ORDE-4!" if key == "rk4_ode" else "LANGKAH EULER"
            self.spawn_text(tag, (enemy_pos[0], enemy_pos[1] - 58), col, large=(key == "rk4_ode"))

        # 7. Modul 10: Optimasi (Gradient Descent & Simulated Annealing)
        elif key == "gradient_descent":
            self.hero_lunge = 0.8
            self.enemy_recoil = 0.75
            self.enemy_flash = 0.7
            self.beams.append(
                SpellBeam(
                    kind="laser",
                    start=(hero_pos[0] + 36, hero_pos[1]),
                    end=enemy_pos,
                    color=CYAN_GLOW,
                    life=0.45,
                    max_life=0.45,
                    width=6,
                )
            )
            self.spawn_burst(enemy_pos, CYAN_GLOW, count=20, speed=175.0)
            if result.metadata.get("trapped_in_local_minimum"):
                self.spawn_text("TERJEBAK MIN LOKAL!", (mid[0], mid[1] - 42), AMBER_WARN, large=True)
            else:
                self.spawn_text(f"GRADIEN -> x={state.current_x:.2f}", (enemy_pos[0], enemy_pos[1] - 52), CYAN_GLOW)

        elif key == "simulated_annealing":
            # Busur lompatan api phoenix-emas melintasi arena!
            self.hero_lunge = 0.7
            self.beams.append(
                SpellBeam(
                    kind="arc",
                    start=(mid[0] + 130, mid[1] + 24),
                    end=(mid[0] - 130, mid[1] + 24),
                    color=GOLD_ARCANE,
                    life=0.80,
                    max_life=0.80,
                    width=8,
                    extra={"height": 145.0},
                )
            )
            self.spawn_burst(mid, AMBER_WARN, count=30, speed=210.0, life=0.85, gravity=110.0)
            if result.metadata.get("is_uphill_jump"):
                self.hero_recoil = 0.45
                self.spawn_text("LOMPAT UPHILL! -4 HP", (mid[0], mid[1] - 72), AMBER_WARN, large=True)
            else:
                self.spawn_text(f"ANNEALING T={state.temperature:.1f}", (mid[0], mid[1] - 64), GOLD_ARCANE)

        else:
            # Modifier (tune_alpha / adjust_partition)
            self.spawn_burst(hero_pos, GOLD_ARCANE, count=14, speed=110.0, gravity=0.0)
            self.spawn_text(card.name.upper(), (hero_pos[0], hero_pos[1] - 50), GOLD_ARCANE)

        # Supernova kemenangan saat galat konvergen!
        if state.is_victory:
            self.spawn_burst(enemy_pos, EMERALD_CONVERGE, count=48, speed=280.0, life=1.15, gravity=60.0)
            self.spawn_burst(enemy_pos, GOLD_ARCANE, count=32, speed=220.0, life=1.0, gravity=40.0)
            self.spawn_text("KONVERGENSI TERCAPAI!", (mid[0], mid[1] - 35), EMERALD_CONVERGE, large=True)

    def trigger_enemy_attack_vfx(
        self,
        damage: float,
        blocked: float,
        stability_lost: int,
        enemy_pos: tuple[float, float],
        hero_pos: tuple[float, float],
    ) -> None:
        """Memicu efek tebasan/serangan musuh dari kanan ke Hero di kiri."""
        self.enemy_lunge = 1.0
        self.beams.append(
            SpellBeam(
                kind="laser",
                start=(enemy_pos[0] - 42, enemy_pos[1] - 10),
                end=(hero_pos[0] + 24, hero_pos[1]),
                color=CRIMSON_DIVERGE,
                life=0.45,
                max_life=0.45,
                width=8,
            )
        )
        if blocked > 0.0:
            self.shield_pulse = 1.0
            self.spawn_burst((hero_pos[0] + 34, hero_pos[1]), CYAN_GLOW, count=22, speed=175.0)
            self.spawn_text(f"DITAHAN {blocked:.0f}", (hero_pos[0] + 24, hero_pos[1] - 74), CYAN_GLOW)
        if stability_lost > 0:
            self.hero_recoil = 1.0
            self.hero_flash = 1.0
            self.spawn_burst(hero_pos, CRIMSON_DIVERGE, count=26, speed=195.0)
            self.spawn_text(f"-{stability_lost} STABILITY", (hero_pos[0], hero_pos[1] - 44), CRIMSON_DIVERGE, large=True)
        elif damage > 0:
            self.spawn_text("BLOK SEMPURNA!", (hero_pos[0] + 10, hero_pos[1] - 46), EMERALD_CONVERGE, large=True)

    def update(self, dt: float) -> None:
        """Memperbarui semua partikel, sinar mantra, kinematika aktor, dan teks melayang."""
        if not math.isfinite(dt) or dt <= 0.0:
            return
        step = min(0.05, dt)
        self.anim_time += step

        decay = max(0.0, 1.0 - step * 5.2)
        self.hero_lunge *= decay
        self.hero_recoil *= decay
        self.hero_flash = max(0.0, self.hero_flash - step * 3.5)
        self.enemy_lunge *= decay
        self.enemy_recoil *= decay
        self.enemy_flash = max(0.0, self.enemy_flash - step * 3.5)
        self.shield_pulse = max(0.0, self.shield_pulse - step * 2.4)

        # Ambient dust motes
        for mote in self._ambient:
            mote[0] += (mote[2] + 6.0 * math.sin(self.anim_time * 0.9 + mote[5])) * step
            mote[1] += mote[3] * step
            if mote[1] < -10:
                mote[1] = self.height + 8
                mote[0] = self._rng.uniform(16.0, self.width - 16.0)
            if mote[0] < -10:
                mote[0] = self.width + 8
            elif mote[0] > self.width + 10:
                mote[0] = -8

        # Partikel aktif
        alive_p: list[Particle] = []
        for p in self.particles:
            p.life -= step
            if p.life <= 0.0:
                continue
            p.vx *= p.drag
            p.vy = p.vy * p.drag + p.gravity * step
            p.x += p.vx * step
            p.y += p.vy * step
            alive_p.append(p)
        self.particles = alive_p

        # Sinar mantra
        alive_b: list[SpellBeam] = []
        for b in self.beams:
            b.life -= step
            if b.life > 0.0:
                alive_b.append(b)
        self.beams = alive_b

        # Teks melayang
        alive_t: list[FloatingText] = []
        for ft in self.floating_texts:
            ft.life -= step
            if ft.life <= 0.0:
                continue
            ft.y += ft.vy * step
            ft.vy *= 0.94
            alive_t.append(ft)
        self.floating_texts = alive_t

    def render_ambient(self, surface: pygame.Surface) -> None:
        """Merender debu cahaya arkana latar belakang."""
        palette = (GOLD_ARCANE, CYAN_GLOW, VIOLET_METHOD)
        layer = pygame.Surface(surface.get_size(), pygame.SRCALPHA)
        for mote in self._ambient:
            col = palette[int(mote[6]) % 3]
            twinkle = 0.45 + 0.55 * math.sin(self.anim_time * 2.3 + mote[5])
            alpha = int(35 + 75 * twinkle)
            r = max(1, int(round(mote[4])))
            pygame.draw.circle(layer, (*col, alpha), (int(mote[0]), int(mote[1])), r)
        surface.blit(layer, (0, 0))

    def render_foreground(self, surface: pygame.Surface) -> None:
        """Merender sinar mantra, partikel, dan teks combat melayang di lapisan atas."""
        if not self.beams and not self.particles and not self.floating_texts:
            return

        layer = pygame.Surface(surface.get_size(), pygame.SRCALPHA)

        # 1. Sinar mantra & gelombang
        for b in self.beams:
            t = max(0.0, min(1.0, b.life / max(1e-4, b.max_life)))
            alpha = int(round(235 * (t**0.7)))
            if b.kind == "laser":
                p0 = (int(b.start[0]), int(b.start[1]))
                p1 = (int(b.end[0]), int(b.end[1]))
                pygame.draw.line(layer, (*b.color, alpha // 3), p0, p1, b.width * 3)
                pygame.draw.line(layer, (*b.color, alpha), p0, p1, max(2, int(b.width * t)))
                pygame.draw.line(layer, (255, 255, 255, alpha), p0, p1, max(1, b.width // 3))
            elif b.kind == "arc":
                arc_h = b.extra.get("height", 80.0)
                pts = []
                for i in range(21):
                    f = i / 20.0
                    ax = b.start[0] + (b.end[0] - b.start[0]) * f
                    ay = b.start[1] + (b.end[1] - b.start[1]) * f - arc_h * math.sin(math.pi * f)
                    pts.append((int(ax), int(ay)))
                pygame.draw.lines(layer, (*b.color, alpha // 3), False, pts, b.width * 2 + 4)
                pygame.draw.lines(layer, (*b.color, alpha), False, pts, max(2, b.width))
                pygame.draw.lines(layer, (255, 255, 255, alpha), False, pts, 2)
            elif b.kind == "ring":
                prog = 1.0 - t
                max_r = b.extra.get("max_r", 140.0)
                rad = max(8, int(round(18 + prog * max_r)))
                pygame.draw.circle(layer, (*b.color, alpha), (int(b.start[0]), int(b.start[1])), rad, max(2, int(5 * t)))
            elif b.kind == "clamp":
                prog = 1.0 - t
                mid_x = 0.5 * (b.start[0] + b.end[0])
                lx = int(b.start[0] + (mid_x - b.start[0]) * 0.52 * prog)
                rx = int(b.end[0] - (b.end[0] - mid_x) * 0.52 * prog)
                top_y = max(24, int(b.start[1] - 170))
                bot_y = min(self.height - 24, int(b.start[1] + 170))
                pygame.draw.line(layer, (*b.color, alpha // 3), (lx, top_y), (lx, bot_y), 14)
                pygame.draw.line(layer, (*b.color, alpha), (lx, top_y), (lx, bot_y), 4)
                pygame.draw.line(layer, (*b.color, alpha // 3), (rx, top_y), (rx, bot_y), 14)
                pygame.draw.line(layer, (*b.color, alpha), (rx, top_y), (rx, bot_y), 4)

        # 2. Partikel berkilau
        for p in self.particles:
            ratio = max(0.0, min(1.0, p.life / max(1e-4, p.max_life)))
            r = max(1, int(round(p.radius * (0.4 + 0.6 * ratio))))
            alpha = int(round(230 * ratio))
            pygame.draw.circle(layer, (*p.color, alpha // 3), (int(p.x), int(p.y)), r + 3)
            pygame.draw.circle(layer, (*p.color, alpha), (int(p.x), int(p.y)), r)

        surface.blit(layer, (0, 0))

        # 3. Teks combat melayang
        if self.floating_texts:
            fonts = self._get_fonts()
            for ft in self.floating_texts:
                ratio = max(0.0, min(1.0, ft.life / max(1e-4, ft.max_life)))
                alpha = int(round(255 * min(1.0, ratio * 2.2)))
                fnt = fonts["big"] if ft.large else fonts["med"]
                sh = fnt.render(ft.text, True, BG_DEEP)
                fg = fnt.render(ft.text, True, ft.color)
                sh.set_alpha(alpha)
                fg.set_alpha(alpha)
                tx = int(ft.x - fg.get_width() // 2)
                ty = int(ft.y - fg.get_height() // 2)
                surface.blit(sh, (tx + 2, ty + 2))
                surface.blit(fg, (tx, ty))
