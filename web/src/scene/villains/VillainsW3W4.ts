/**
 * Full-Size 2.5D Animated Combat Villains — Wilayah 3 & Wilayah 4
 * "Dedot: Derail the Error"
 *
 * 1. Frosty Globe        (`elite_fourier`,     Wilayah 3 Pegunungan Salju Alpin)
 * 2. Matryoshka Trio     (`ode_swarm`,         Wilayah 3 Lembah Hutan Maple)
 * 3. Tangram Morf        (`quartic_root`,      Wilayah 3 Tebing Amber)
 * 4. Kapal Otok-Otok     (`elite_ode`,         Wilayah 4 Teluk Laguna Koral)
 * 5. Kotak Melodi        (`elite_cubic_steep`, Wilayah 4 Teras Lavender Senja)
 *
 * Renderer vektor Canvas2D ringan tanpa shadowBlur/ctx.filter.
 */

import type { NightmaryEntityState } from '../NightmaryEntities.ts';
import {
  CRIMSON,
  GOLD,
  OUTLINE,
  TANGRAM_PIECES,
  type VillainMode,
  drawDizzyStars,
  drawGlowingButtonEye,
  drawStar,
  getTangramMorphState,
  subCircle,
  subEllipse,
  traceTangramPiecePath,
} from './VillainCommon.ts';

function resolveMode(st: NightmaryEntityState): VillainMode {
  if (st.anim === 'attack' || st.anim === 'cast') return 'attack';
  if (st.anim === 'hurt') return 'hurt';
  if (st.anim === 'death') return 'death';
  return 'idle';
}

function drawMapleLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.6);
  ctx.lineTo(-r * 0.25, r * 0.25);
  ctx.lineTo(-r * 0.9, r * 0.2);
  ctx.lineTo(-r * 0.52, -r * 0.08);
  ctx.lineTo(-r * 0.78, -r * 0.55);
  ctx.lineTo(-r * 0.22, -r * 0.32);
  ctx.lineTo(0, -r);
  ctx.lineTo(r * 0.22, -r * 0.32);
  ctx.lineTo(r * 0.78, -r * 0.55);
  ctx.lineTo(r * 0.52, -r * 0.08);
  ctx.lineTo(r * 0.9, r * 0.2);
  ctx.lineTo(r * 0.25, r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 1. ELITE: FROSTY GLOBE (`elite_fourier` — Wilayah 3 Pegunungan Salju Alpin)
// ============================================================================

export function drawSnowGlobeBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';
  const hasShield = st.activeWaveShield > 0;

  // Vigorously shake globe during 'attack' to whip up an alpine blizzard!
  const shakeX = isAtk
    ? Math.sin(st.time * 42) * 8.5
    : mode === 'hurt'
      ? Math.sin(st.time * 46) * 7
      : 0;
  const shakeY = isAtk ? Math.abs(Math.sin(st.time * 28)) * -6 : isCast ? -5 + Math.sin(st.time * 6) * 3 : 0;
  const shakeTilt = isAtk
    ? Math.sin(st.time * 34) * 0.13
    : isCast
      ? Math.sin(st.time * 8) * 0.06
      : mode === 'hurt'
        ? Math.sin(st.time * 38) * 0.11
        : mode === 'death'
          ? 0.22
          : Math.sin(st.time * 2.1) * 0.025;

  const globeCx = 0;
  const globeCy = -134;
  const globeR = 82;

  // Helper: draw 4-Harmonic Frost Rings (split into back half & front half for true 2.5D orbiting!)
  const harmonicSpecs = [
    { k: 2, rx: 102, ry: 34, tilt: -0.26, col: '#6cf0ff', glow: 'rgba(108, 240, 255, 0.34)', spd: 1.45 },
    { k: 4, rx: 108, ry: 38, tilt: 0.22, col: '#e6f6ff', glow: 'rgba(220, 244, 255, 0.30)', spd: -1.85 },
    { k: 6, rx: 112, ry: 42, tilt: -0.09, col: GOLD, glow: 'rgba(255, 207, 86, 0.28)', spd: 2.15 },
    { k: 8, rx: 116, ry: 46, tilt: 0.36, col: '#c99bff', glow: 'rgba(201, 155, 255, 0.30)', spd: -2.45 },
  ] as const;

  const drawHarmonicPass = (frontHalf: boolean) => {
    const activeAlpha = hasShield ? 0.92 : isCast || isAtk ? 0.45 : 0.16;
    const waveBoost = hasShield ? 1 : isCast || isAtk ? 0.65 : 0.25;
    const startA = frontHalf ? 0 : Math.PI;
    const endA = frontHalf ? Math.PI : Math.PI * 2;
    const steps = 44;

    ctx.save();
    ctx.translate(globeCx + shakeX * 0.35, globeCy + shakeY * 0.35);
    for (let idx = 0; idx < harmonicSpecs.length; idx++) {
      const h = harmonicSpecs[idx];
      const amp = (hasShield ? 6.5 : 3.2) * waveBoost + st.errorNorm * 2.5;
      ctx.save();
      ctx.rotate(h.tilt + Math.sin(st.time * 1.1 + idx) * 0.04);

      const traceArc = () => {
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const a = startA + ((endA - startA) * s) / steps;
          const ripple = Math.sin(h.k * a + st.time * h.spd * 2.2) * amp;
          const px = Math.cos(a) * (h.rx + ripple);
          const py = Math.sin(a) * (h.ry + ripple * 0.48);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      };

      // Wide luminous frost halo stroke (no shadowBlur!)
      ctx.globalAlpha = activeAlpha * 0.65;
      ctx.strokeStyle = h.glow;
      ctx.lineWidth = hasShield ? 7.5 : 4.2;
      ctx.lineCap = 'round';
      traceArc();
      ctx.stroke();

      // Crisp inner frost harmonic wire
      ctx.globalAlpha = activeAlpha;
      ctx.strokeStyle = h.col;
      ctx.lineWidth = hasShield ? 2.6 : 1.5;
      traceArc();
      ctx.stroke();

      // Orbiting ice-crystal node when shield is active
      if (hasShield || isCast) {
        const nodeA = ((st.time * h.spd + idx * 1.6) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const onThisHalf = frontHalf ? nodeA < Math.PI : nodeA >= Math.PI;
        if (onThisHalf) {
          const ripple = Math.sin(h.k * nodeA + st.time * h.spd * 2.2) * amp;
          const nx = Math.cos(nodeA) * (h.rx + ripple);
          const ny = Math.sin(nodeA) * (h.ry + ripple * 0.48);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = h.col;
          ctx.lineWidth = 1.6;
          drawStar(ctx, nx, ny, 7.5, 3, 4, st.time * 2.5 + idx);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  };

  // Back half of 4-Harmonic Frost Rings
  drawHarmonicPass(false);

  // Main Snow Globe body transform (shaken vigorously during attack!)
  ctx.save();
  ctx.translate(shakeX, shakeY + (mode === 'death' ? 6 : 0));
  ctx.rotate(shakeTilt);

  // Subtle icy back aura around globe
  const aura = ctx.createRadialGradient(globeCx, globeCy, globeR * 0.55, globeCx, globeCy, globeR + 26);
  aura.addColorStop(0, hasShield ? 'rgba(130, 236, 255, 0.36)' : 'rgba(130, 210, 255, 0.16)');
  aura.addColorStop(1, 'rgba(130, 210, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR + 26, 0, Math.PI * 2);
  ctx.fill();

  // ---- GIANT VOLUMETRIC CRYSTAL GLASS GLOBE (cx = 0, cy = -134, r = 82) ----
  ctx.save();
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR - 1.5, 0, Math.PI * 2);
  ctx.clip();

  // Winter twilight alpine sky gradient
  const skyG = ctx.createLinearGradient(0, globeCy - globeR, 0, globeCy + globeR * 0.72);
  skyG.addColorStop(0, '#132452');
  skyG.addColorStop(0.42, '#2864ad');
  skyG.addColorStop(0.76, '#6bc8f5');
  skyG.addColorStop(1, '#daf5ff');
  ctx.fillStyle = skyG;
  ctx.fillRect(globeCx - globeR - 4, globeCy - globeR - 4, globeR * 2 + 8, globeR * 2 + 8);

  // Soft twilight aurora ribbon curving across the alpine dome sky
  const auroraG = ctx.createLinearGradient(-64, globeCy - 60, 66, globeCy - 20);
  auroraG.addColorStop(0, 'rgba(104, 245, 224, 0)');
  auroraG.addColorStop(0.35, 'rgba(104, 245, 224, 0.28)');
  auroraG.addColorStop(0.68, 'rgba(192, 146, 255, 0.26)');
  auroraG.addColorStop(1, 'rgba(192, 146, 255, 0)');
  ctx.fillStyle = auroraG;
  ctx.beginPath();
  ctx.moveTo(-78, globeCy - 38);
  ctx.quadraticCurveTo(-18, globeCy - 68 + Math.sin(st.time * 1.8) * 6, 30, globeCy - 46);
  ctx.quadraticCurveTo(60, globeCy - 34, 82, globeCy - 56);
  ctx.lineTo(82, globeCy - 28);
  ctx.quadraticCurveTo(18, globeCy - 18, -78, globeCy - 14);
  ctx.closePath();
  ctx.fill();

  // Tiny twinkling winter stars in dome sky
  ctx.fillStyle = '#fffce0';
  const domeStars = [
    [-46, -184, 2.2],
    [-18, -196, 1.8],
    [24, -192, 2.5],
    [52, -174, 2.0],
    [-60, -158, 1.6],
    [40, -152, 1.7],
  ] as const;
  for (let i = 0; i < domeStars.length; i++) {
    const [sx, sy, sr] = domeStars[i];
    const tw = 0.65 + 0.35 * Math.sin(st.time * 4.5 + i * 1.9);
    drawStar(ctx, sx, sy, sr * 1.8 * tw, sr * 0.65 * tw, 4, 0);
    ctx.fill();
  }

  // Distant snowy alpine mountain silhouettes
  ctx.fillStyle = '#3a6ba3';
  ctx.beginPath();
  ctx.moveTo(-84, -84);
  ctx.lineTo(-48, -138);
  ctx.lineTo(-16, -102);
  ctx.lineTo(22, -142);
  ctx.lineTo(54, -110);
  ctx.lineTo(86, -130);
  ctx.lineTo(86, -72);
  ctx.lineTo(-84, -72);
  ctx.closePath();
  ctx.fill();

  // Mountain snow caps
  ctx.fillStyle = '#d9f2ff';
  ctx.beginPath();
  ctx.moveTo(-48, -138);
  ctx.lineTo(-37, -122);
  ctx.lineTo(-46, -126);
  ctx.lineTo(-55, -119);
  ctx.closePath();
  ctx.moveTo(22, -142);
  ctx.lineTo(34, -124);
  ctx.lineTo(24, -129);
  ctx.lineTo(13, -121);
  ctx.closePath();
  ctx.fill();

  // Tiny snow-dusted alpine pine silhouettes in back
  const pines = [
    [-58, -86, 0.85],
    [-42, -88, 1.05],
    [-26, -84, 0.72],
    [34, -85, 0.78],
    [52, -88, 1.02],
  ] as const;
  for (const [px, py, ps] of pines) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(ps, ps);
    ctx.fillStyle = '#1b4757';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(11, -15);
    ctx.lineTo(6, -15);
    ctx.lineTo(14, 0);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-6, -15);
    ctx.lineTo(-11, -15);
    ctx.closePath();
    ctx.fill();
    // Snow dusting on pine top
    ctx.fillStyle = '#ebf8ff';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(6, -23);
    ctx.lineTo(0, -25);
    ctx.lineTo(-6, -23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Snowy ground mound inside globe
  const snowGroundG = ctx.createLinearGradient(0, -94, 0, -50);
  snowGroundG.addColorStop(0, '#ffffff');
  snowGroundG.addColorStop(0.55, '#d9f0ff');
  snowGroundG.addColorStop(1, '#9ac4eb');
  ctx.fillStyle = snowGroundG;
  ctx.strokeStyle = '#6da0d4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -68, 86, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ---- EXPRESSIVE CHUBBY SNOWMAN CENTERED INSIDE ----
  const manBob = Math.sin(st.time * 3.4) * 2.2;
  const manLean = isAtk
    ? Math.sin(st.time * 24) * 0.1
    : mode === 'hurt'
      ? -0.14
      : mode === 'death'
        ? 0.24
        : Math.sin(st.time * 2.2) * 0.035;

  ctx.save();
  ctx.translate(0, -76 + manBob);
  ctx.rotate(manLean);

  // Subtle cool snow contact shadow under snowman
  ctx.fillStyle = 'rgba(72, 118, 178, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated waving wooden twig arms!
  const armWave = isAtk
    ? Math.sin(st.time * 22) * 0.55 - 0.35
    : isCast
      ? -0.45 + Math.sin(st.time * 10) * 0.22
      : mode === 'death'
        ? 0.65
        : Math.sin(st.time * 4.2) * 0.28;
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * 20, -40);
    ctx.rotate(sign * (armWave * (sign < 0 ? 1 : -0.85) - 0.15));
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sign * 26, -12);
    ctx.lineTo(sign * 34, -22);
    ctx.moveTo(sign * 21, -10);
    ctx.lineTo(sign * 30, -4);
    ctx.moveTo(sign * 25, -12);
    ctx.lineTo(sign * 24, -23);
    ctx.stroke();

    ctx.strokeStyle = '#7d4a26';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Helper for volumetric blue-white snowball
  const drawSnowball = (bx: number, by: number, rx: number, ry: number) => {
    const sg = ctx.createRadialGradient(bx - rx * 0.32, by - ry * 0.32, rx * 0.12, bx + rx * 0.1, by + ry * 0.1, Math.max(rx, ry) * 1.15);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.58, '#edf7ff');
    sg.addColorStop(0.86, '#badbff');
    sg.addColorStop(1, '#84b1e3');
    ctx.fillStyle = sg;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  // Bottom & Middle Snowballs
  drawSnowball(0, -10, 31, 24);
  drawSnowball(0, -39, 24, 20);

  // 3 glossy coal buttons on snowman belly
  ctx.fillStyle = '#252136';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  for (const by of [-45, -34, -22]) {
    ctx.beginPath();
    ctx.arc(0, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Fluttering Red-and-Cream Striped Scarf
  const scarfFlutter = Math.sin(st.time * (isAtk ? 20 : 6.5)) * (isAtk ? 7 : 3.5);
  ctx.save();
  // Trailing fluttering scarf tail (left-front)
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(12, -55);
  ctx.quadraticCurveTo(26, -46 + scarfFlutter * 0.4, 34 + scarfFlutter * 0.5, -32 + scarfFlutter);
  ctx.lineTo(24 + scarfFlutter * 0.4, -27 + scarfFlutter);
  ctx.quadraticCurveTo(16, -40 + scarfFlutter * 0.3, 6, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cream stripes on scarf tail
  ctx.strokeStyle = '#fff5dc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, -45 + scarfFlutter * 0.25);
  ctx.lineTo(24, -49 + scarfFlutter * 0.25);
  ctx.moveTo(22 + scarfFlutter * 0.25, -36 + scarfFlutter * 0.65);
  ctx.lineTo(30 + scarfFlutter * 0.3, -40 + scarfFlutter * 0.65);
  ctx.stroke();

  // Neck wrap band
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-22, -59, 44, 11, 5.5);
  ctx.fill();
  ctx.stroke();
  // Cream stripes on neck wrap
  ctx.fillStyle = '#fff5dc';
  for (const sx of [-13, -1, 11]) {
    ctx.fillRect(sx, -57.5, 4.5, 8);
  }
  ctx.restore();

  // Head Snowball
  drawSnowball(0, -70, 19.5, 18.5);

  // Rosy cold cheeks
  ctx.fillStyle = 'rgba(255, 130, 152, 0.42)';
  ctx.beginPath();
  subEllipse(ctx, -12, -66, 4.5, 2.8);
  subEllipse(ctx, 12, -66, 4.5, 2.8);
  ctx.fill();

  // Glowing frosty-cyan button eyes!
  drawGlowingButtonEye(ctx, -7.8, -73, 5.5, mode, '#76f2ff', st.time);
  drawGlowingButtonEye(ctx, 7.8, -73, 5.5, mode, '#76f2ff', st.time);

  // Bold volumetric carrot nose!
  const noseG = ctx.createLinearGradient(-15, -67, 2, -63);
  noseG.addColorStop(0, '#ffae3b');
  noseG.addColorStop(0.65, '#f2651d');
  noseG.addColorStop(1, '#a8330c');
  ctx.fillStyle = noseG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -69.5);
  ctx.lineTo(-17, -64.5);
  ctx.lineTo(2, -62.5);
  ctx.quadraticCurveTo(5, -66, 2, -69.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Coal pebble grin (or fierce blizzard O-mouth on attack!)
  ctx.fillStyle = '#201a2e';
  if (isAtk) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -58, 6.2, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const pebbles = [
      [-8, -60.5],
      [-4, -58.5],
      [0, -57.8],
      [4, -58.5],
      [8, -60.5],
    ] as const;
    for (const [px, py] of pebbles) {
      ctx.beginPath();
      ctx.arc(px, mode === 'hurt' ? py + (px === 0 ? -2 : 1) : py, 1.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crooked Velvet Black Top Hat with Crimson Ribbon & Holly Berry!
  ctx.save();
  ctx.translate(2, -85);
  ctx.rotate(-0.18 + (isAtk ? Math.sin(st.time * 24) * 0.1 : 0));

  const hatG = ctx.createLinearGradient(-16, -28, 16, 0);
  hatG.addColorStop(0, '#4a4866');
  hatG.addColorStop(0.5, '#252138');
  hatG.addColorStop(1, '#100d1c');
  ctx.fillStyle = hatG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.3;

  // Crown
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-17, -27);
  ctx.quadraticCurveTo(0, -32, 17, -27);
  ctx.lineTo(14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crimson silk ribbon band
  ctx.fillStyle = CRIMSON;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 8, 2);
  ctx.fill();
  ctx.stroke();

  // Hat brim
  ctx.fillStyle = '#28243d';
  ctx.beginPath();
  ctx.ellipse(0, -1, 25, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Holly leaf & crimson berry sprig!
  ctx.fillStyle = '#3cb863';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(11, -10, 7, 3.2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(16, -6, 6, 2.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff3850';
  for (const [hx, hy] of [
    [10, -7],
    [13.5, -5.5],
    [12.5, -9.2],
  ] as const) {
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore(); // end hat
  ctx.restore(); // end snowman

  // ---- 22 ANIMATED SWIRLING SNOWFLAKES INSIDE THE DOME ----
  const vortexSpeed = isAtk ? 4.8 : isCast ? 2.6 : 1.15;
  for (let i = 0; i < 22; i++) {
    const seed = i * 2.39996;
    const baseOrb = 16 + ((i * 29) % 58);
    const angle = seed + st.time * vortexSpeed * (i % 2 === 0 ? 1 : 0.72);
    const fallY = ((st.time * (isAtk ? 46 : 18) + i * 19) % 154) - 77;
    const vortexMix = isAtk ? 0.85 : isCast ? 0.55 : 0.25;
    const sx =
      globeCx +
      Math.cos(angle) * baseOrb * (0.65 + vortexMix * 0.45) +
      Math.sin(st.time * 2.1 + seed) * 14 * (1 - vortexMix);
    const sy =
      globeCy +
      fallY * (1 - vortexMix * 0.58) +
      Math.sin(angle) * (baseOrb * 0.52) * vortexMix;
    const r = 1.8 + (i % 4) * 0.85;

    ctx.fillStyle = i % 3 === 0 ? '#d2f7ff' : '#ffffff';
    ctx.globalAlpha = 0.72 + 0.25 * Math.sin(st.time * 5 + i);
    if (i % 4 === 0) {
      // Tiny sparkling crystal flake
      drawStar(ctx, sx, sy, r * 1.6, r * 0.55, 6, st.time * 1.5 + i);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Inner spherical Fresnel rim vignette for volumetric glass depth
  const glassInner = ctx.createRadialGradient(globeCx - 16, globeCy - 20, globeR * 0.46, globeCx, globeCy, globeR);
  glassInner.addColorStop(0, 'rgba(255, 255, 255, 0)');
  glassInner.addColorStop(0.74, 'rgba(170, 232, 255, 0.08)');
  glassInner.addColorStop(0.92, 'rgba(198, 245, 255, 0.36)');
  glassInner.addColorStop(1, 'rgba(84, 150, 224, 0.52)');
  ctx.fillStyle = glassInner;
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end glass dome clip

  // ---- OUTER CRYSTAL GLASS OUTLINE, SPECULAR HIGHLIGHTS & HURT FROST CRACKS ----
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR, 0, Math.PI * 2);
  ctx.stroke();

  // Curved glass specular crescent (upper-left)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR - 11, -Math.PI * 0.84, -Math.PI * 0.56);
  ctx.stroke();

  // Secondary lower-right rim reflection
  ctx.strokeStyle = 'rgba(190, 244, 255, 0.52)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(globeCx, globeCy, globeR - 9, Math.PI * 0.14, Math.PI * 0.34);
  ctx.stroke();

  // Crisp upper-left glass star glint
  ctx.fillStyle = '#ffffff';
  drawStar(ctx, globeCx - 48, globeCy - 52, 8.5, 2.5, 4, 0.3);
  ctx.fill();

  // Crisp frost crack lines on 'hurt' / 'death'
  if (mode === 'hurt' || mode === 'death') {
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(46, -182);
    ctx.lineTo(28, -162);
    ctx.lineTo(36, -142);
    ctx.lineTo(14, -124);
    ctx.moveTo(28, -162);
    ctx.lineTo(6, -158);
    ctx.moveTo(36, -142);
    ctx.lineTo(56, -132);
    if (mode === 'death') {
      ctx.moveTo(-42, -166);
      ctx.lineTo(-18, -148);
      ctx.lineTo(-26, -118);
      ctx.moveTo(-18, -148);
      ctx.lineTo(14, -124);
    }
    ctx.stroke();
  }
  ctx.restore();

  // ---- ORNATE TURNED WALNUT & GOLD WOODEN SNOW GLOBE PEDESTAL (y = -58..0) ----
  const woodG = ctx.createLinearGradient(-68, -32, 68, -32);
  woodG.addColorStop(0, '#995c34');
  woodG.addColorStop(0.28, '#733e1f');
  woodG.addColorStop(0.72, '#4a2312');
  woodG.addColorStop(1, '#261009');
  ctx.fillStyle = woodG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-54, -56);
  ctx.quadraticCurveTo(-50, -34, -62, -18);
  ctx.quadraticCurveTo(-74, -10, -72, 0);
  ctx.lineTo(72, 0);
  ctx.quadraticCurveTo(74, -10, 62, -18);
  ctx.quadraticCurveTo(50, -34, 54, -56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vertical walnut lacquer sheen on left curve
  ctx.fillStyle = 'rgba(255, 224, 184, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-44, -52);
  ctx.quadraticCurveTo(-40, -32, -52, -8);
  ctx.lineTo(-42, -8);
  ctx.quadraticCurveTo(-31, -32, -35, -52);
  ctx.closePath();
  ctx.fill();

  // Gilded brass molding rings (top cradle collar & lower foot molding)
  const goldTrimG = ctx.createLinearGradient(-66, 0, 66, 0);
  goldTrimG.addColorStop(0, '#a86b18');
  goldTrimG.addColorStop(0.28, '#fff1a8');
  goldTrimG.addColorStop(0.55, GOLD);
  goldTrimG.addColorStop(1, '#7a480d');
  ctx.fillStyle = goldTrimG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  ctx.roundRect(-58, -60, 116, 12, 6);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-72, -11, 144, 9, 4.5);
  ctx.fill();
  ctx.stroke();

  // Frost icicles clinging softly beneath upper brass collar
  ctx.fillStyle = '#dff7ff';
  ctx.strokeStyle = '#5ca3d9';
  ctx.lineWidth = 1.2;
  for (const [ix, ih] of [
    [-46, 9],
    [-34, 6],
    [32, 7],
    [45, 11],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(ix - 4, -49);
    ctx.lineTo(ix, -49 + ih);
    ctx.lineTo(ix + 4, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Brass Nameplate ("4H")
  const plateG = ctx.createLinearGradient(-26, -42, 26, -18);
  plateG.addColorStop(0, '#fff2b0');
  plateG.addColorStop(0.5, '#e8ad2e');
  plateG.addColorStop(1, '#965d14');
  ctx.fillStyle = plateG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-27, -42, 54, 24, 7);
  ctx.fill();
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = '#5c3309';
  for (const [rx, ry] of [
    [-21, -37],
    [21, -37],
    [-21, -23],
    [21, -23],
  ] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = hasShield ? '#12294a' : '#2c170b';
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('4H', 0, -29.5);

  ctx.restore(); // end snow globe body transform

  // Front half of 4-Harmonic Frost Rings
  drawHarmonicPass(true);

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -230, st.time);
  }
}

// ============================================================================
// 2. MATRYOSHKA TRIO (`ode_swarm` — Wilayah 3 Lembah Hutan Maple)
// ============================================================================

interface MiniDollPalette {
  bodyHi: string;
  bodyMid: string;
  bodyDk: string;
  scarf: string;
  apron: string;
  eyeGlow: string;
}

const MINI_MATRYOSHKA_PALETTES: MiniDollPalette[] = [
  { bodyHi: '#ffc85c', bodyMid: '#e08924', bodyDk: '#8a450b', scarf: '#d94c26', apron: '#fff4d6', eyeGlow: '#ffe066' }, // Amber
  { bodyHi: '#ff969e', bodyMid: '#de4d63', bodyDk: '#7d1c30', scarf: '#f08238', apron: '#ffefd9', eyeGlow: '#ffd166' }, // Coral
  { bodyHi: '#7ae8d5', bodyMid: '#2da399', bodyDk: '#135957', scarf: '#e3a634', apron: '#ecfffc', eyeGlow: '#7ff7e8' }, // Teal
  { bodyHi: '#c88cff', bodyMid: '#7d44ba', bodyDk: '#3d1969', scarf: '#e6557e', apron: '#f6e8ff', eyeGlow: '#e1a8ff' }, // Plum
  { bodyHi: '#fff08a', bodyMid: '#e0a928', bodyDk: '#7d520c', scarf: '#c92e40', apron: '#fffbe6', eyeGlow: GOLD },      // Gold
];

function drawMiniMatryoshka(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  pal: MiniDollPalette,
  mode: VillainMode,
  time: number,
  tilt: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Hourglass wooden doll silhouette
  const bg = ctx.createRadialGradient(-10, -56, 6, 0, -48, 52);
  bg.addColorStop(0, pal.bodyHi);
  bg.addColorStop(0.65, pal.bodyMid);
  bg.addColorStop(1, pal.bodyDk);
  ctx.fillStyle = bg;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.bezierCurveTo(-38, -22, -34, -52, -20, -64);
  ctx.bezierCurveTo(-26, -78, -20, -98, 0, -98);
  ctx.bezierCurveTo(20, -98, 26, -78, 20, -64);
  ctx.bezierCurveTo(34, -52, 38, -22, 24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Apron panel with cute maple dot motif
  ctx.fillStyle = pal.apron;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -30, 17, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawMapleLeaf(ctx, 0, -30, 9.5, 0, pal.scarf);

  // Babushka scarf wrap
  ctx.fillStyle = pal.scarf;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -76, 21, Math.PI * 0.85, Math.PI * 2.15);
  ctx.quadraticCurveTo(14, -58, 0, -54);
  ctx.quadraticCurveTo(-14, -58, -19, -66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream painted face oval
  ctx.fillStyle = '#fff2dd';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -75, 14, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks + expressive eyes
  ctx.fillStyle = 'rgba(242, 102, 118, 0.48)';
  ctx.beginPath();
  subCircle(ctx, -8.5, -71, 2.8);
  subCircle(ctx, 8.5, -71, 2.8);
  ctx.fill();

  drawGlowingButtonEye(ctx, -5.8, -76.5, 4.2, mode, pal.eyeGlow, time);
  drawGlowingButtonEye(ctx, 5.8, -76.5, 4.2, mode, pal.eyeGlow, time);

  // Tiny painted smile
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mode === 'attack') {
    ctx.arc(0, -68, 3.6, 0, Math.PI * 2);
  } else {
    ctx.arc(0, -70, 4.2, 0.2, Math.PI - 0.2);
  }
  ctx.stroke();

  // Glossy varnish shine arc
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-12, -84, 4.2, 8.5, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawMatryoshkaBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';

  const ratio = Math.max(1, st.odeRatio || 1);
  const odeFactor = Math.min(1, Math.max(0, (ratio - 1) / 3.0));
  const miniCount = Math.max(1, Math.min(5, Math.round(1 + odeFactor * 4)));

  // Upper half separation along the golden waist seam (grows with odeRatio & attack!)
  const splitGap =
    mode === 'death'
      ? 24
      : isAtk
        ? 38 + odeFactor * 12 + Math.sin(st.time * 16) * 5
        : isCast
          ? 30 + odeFactor * 12 + Math.sin(st.time * 9) * 4
          : mode === 'hurt'
            ? 20 + Math.abs(Math.sin(st.time * 28)) * 10
            : 6 + odeFactor * 24 + Math.sin(st.time * 3.1) * 3;

  const topTilt =
    mode === 'death'
      ? 0.42
      : isAtk
        ? Math.sin(st.time * 12) * 0.09
        : mode === 'hurt'
          ? Math.sin(st.time * 36) * 0.14
          : Math.sin(st.time * 2.4) * 0.035;

  const bodySway = Math.sin(st.time * 2.2) * 0.03;

  // Background mini-dolls (indices 2, 3 — outer flank behind Mother's skirt)
  const miniSlots = [
    { x: -64, scale: 0.56, bg: false }, // 1: Left mid-front (always present!)
    { x: 66, scale: 0.52, bg: false },  // 2: Right mid-front
    { x: -91, scale: 0.44, bg: true },  // 3: Far left
    { x: 91, scale: 0.42, bg: true },   // 4: Far right
    { x: -34, scale: 0.38, bg: false }, // 5: Foreground mini baby!
  ] as const;

  const renderMinis = (bgPass: boolean) => {
    for (let i = 0; i < miniCount; i++) {
      const slot = miniSlots[i];
      if (slot.bg !== bgPass) continue;
      const hopRate = isAtk ? 8.2 : 4.2 + i * 0.55;
      const hopAmp = mode === 'death' ? 0 : isAtk ? 18 : 8 + odeFactor * 5;
      const hop = Math.abs(Math.sin(st.time * hopRate + i * 1.35)) * hopAmp;
      const tilt =
        mode === 'death'
          ? (i % 2 === 0 ? -0.45 : 0.45)
          : Math.sin(st.time * hopRate + i * 1.35) * (isAtk ? 0.16 : 0.09);
      drawMiniMatryoshka(
        ctx,
        slot.x,
        -2 - hop,
        slot.scale,
        MINI_MATRYOSHKA_PALETTES[i],
        mode,
        st.time,
        tilt,
      );
    }
  };

  renderMinis(true);

  // ---- GRAND MOTHER MATRYOSHKA WOODEN DOLL (y = -195..0) ----
  ctx.save();
  ctx.rotate(bodySway);

  // Turned wooden maple base plinth
  const baseG = ctx.createLinearGradient(-44, 0, 44, 0);
  baseG.addColorStop(0, '#9e5d2c');
  baseG.addColorStop(0.5, '#663414');
  baseG.addColorStop(1, '#361808');
  ctx.fillStyle = baseG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -4, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ---- MOTHER LOWER HALF (y = -98..-6) ----
  const lowerG = ctx.createRadialGradient(-18, -54, 10, 0, -48, 68);
  lowerG.addColorStop(0, '#f56058');
  lowerG.addColorStop(0.55, '#cc2938');
  lowerG.addColorStop(1, '#690f20');
  ctx.fillStyle = lowerG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-44, -96);
  ctx.bezierCurveTo(-59, -68, -58, -28, -38, -6);
  ctx.quadraticCurveTo(0, 2, 38, -6);
  ctx.bezierCurveTo(58, -28, 59, -68, 44, -96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Autumn maple-leaf floral apron art on lower belly
  const apronG = ctx.createRadialGradient(-6, -54, 6, 0, -48, 36);
  apronG.addColorStop(0, '#fff9e6');
  apronG.addColorStop(0.7, '#f7dca4');
  apronG.addColorStop(1, '#d49d4c');
  ctx.fillStyle = apronG;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -48, 31, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Scalloped crimson inner apron border dots
  ctx.fillStyle = CRIMSON;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26.5, -48 + Math.sin(a) * 30.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-painted autumn maple leaf cluster on Mother's apron
  drawMapleLeaf(ctx, 0, -54, 14, 0, '#d9384a');
  drawMapleLeaf(ctx, -14, -40, 9.5, -0.45, '#f08a24');
  drawMapleLeaf(ctx, 14, -40, 9.5, 0.45, '#e6a825');

  // Glossy lacquered left curve highlight
  ctx.fillStyle = 'rgba(255, 232, 210, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-36, -54, 7, 26, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // ODE Tag Badge on wooden pedestal ribbon ("y=...×")
  ctx.fillStyle = '#291736';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-34, -27, 68, 21, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 11.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`y=${ratio.toFixed(1)}×`, 0, -16.5);

  // ---- GOLDEN HOLLOW WAIST SEAM & PEEKING INNER MATRYOSHKA! ----
  // Outer golden wood rim of lower half
  ctx.fillStyle = '#5c2e0e';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -96, 44, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Luminous golden aura spilling out of the hollow interior!
  if (splitGap > 3) {
    const innerGlow = ctx.createRadialGradient(0, -98, 4, 0, -98 - splitGap * 0.35, 52);
    innerGlow.addColorStop(0, 'rgba(255, 244, 176, 0.92)');
    innerGlow.addColorStop(0.55, 'rgba(255, 196, 74, 0.48)');
    innerGlow.addColorStop(1, 'rgba(255, 170, 50, 0)');
    ctx.fillStyle = innerGlow;
    ctx.beginPath();
    ctx.arc(0, -98 - splitGap * 0.3, 52, 0, Math.PI * 2);
    ctx.fill();

    // Inner peeking mini Matryoshka emerging straight out of Mother's belly!
    ctx.save();
    ctx.beginPath();
    ctx.rect(-56, -210, 112, 118); // clip cleanly at the lower golden rim!
    ctx.clip();
    const peekBaseY = -49.5 - splitGap * 0.45;
    const peekWiggle = Math.sin(st.time * 6.5) * 0.08;
    drawMiniMatryoshka(
      ctx,
      0,
      peekBaseY,
      0.62,
      MINI_MATRYOSHKA_PALETTES[2],
      mode,
      st.time,
      peekWiggle,
    );
    ctx.restore();

    // Rising golden ODE sparkles inside gap
    ctx.fillStyle = '#fff8c7';
    for (let s = 0; s < 5; s++) {
      const spX = Math.sin(st.time * 3.5 + s * 1.4) * 26;
      const spY = -98 - ((st.time * 28 + s * 11) % Math.max(12, splitGap + 12));
      drawStar(ctx, spX, spY, 4.2, 1.6, 4, st.time * 2 + s);
      ctx.fill();
    }
  }

  // Front lip of lower golden waist seam (so peeking doll sits INSIDE the cup!)
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -96, 44, 10.5, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -96, 44, 10.5, 0, 0.08, Math.PI - 0.08);
  ctx.stroke();

  // ---- MOTHER UPPER HALF (lifted dynamically by -splitGap!) ----
  ctx.save();
  ctx.translate(mode === 'death' ? 16 : 0, -splitGap);
  ctx.rotate(topTilt);

  // Upper lacquered crimson hood & sloping shoulders
  const upperG = ctx.createRadialGradient(-14, -158, 10, 0, -142, 66);
  upperG.addColorStop(0, '#ff6e66');
  upperG.addColorStop(0.55, '#cf2939');
  upperG.addColorStop(1, '#6b1020');
  ctx.fillStyle = upperG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-44, -96);
  ctx.bezierCurveTo(-48, -116, -42, -134, -36, -148);
  ctx.bezierCurveTo(-40, -178, -24, -196, 0, -196);
  ctx.bezierCurveTo(24, -196, 40, -178, 36, -148);
  ctx.bezierCurveTo(42, -134, 48, -116, 44, -96);
  ctx.quadraticCurveTo(0, -88, -44, -96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden waist mating band on bottom of upper half
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, -97);
  ctx.quadraticCurveTo(0, -89, 42, -97);
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-43, -95);
  ctx.quadraticCurveTo(0, -87, 43, -95);
  ctx.stroke();

  // Golden scalloped babushka shoulder trim + decorative floral dots
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.arc(i * 11, -109 + Math.abs(i) * 1.4, 5.5, 0, Math.PI);
  }
  ctx.stroke();

  // Golden maple shoulder accents
  drawMapleLeaf(ctx, -29, -116, 8, -0.4, GOLD);
  drawMapleLeaf(ctx, 29, -116, 8, 0.4, GOLD);

  // Scalloped golden headscarf frame around face
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -153, 30, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hand-painted cream oval face
  const faceG = ctx.createRadialGradient(-6, -158, 4, 0, -153, 28);
  faceG.addColorStop(0, '#fffaf0');
  faceG.addColorStop(0.75, '#f7dec0');
  faceG.addColorStop(1, '#deb58c');
  ctx.fillStyle = faceG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -153, 25.5, 22.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Painted auburn parted bangs under babushka arch
  ctx.fillStyle = '#5e2c1c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-22, -162);
  ctx.quadraticCurveTo(-10, -176, 0, -168);
  ctx.quadraticCurveTo(10, -176, 22, -162);
  ctx.quadraticCurveTo(10, -165, 0, -161);
  ctx.quadraticCurveTo(-10, -165, -22, -162);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rosy painted cheeks
  ctx.fillStyle = 'rgba(240, 92, 108, 0.44)';
  ctx.beginPath();
  subEllipse(ctx, -16, -146, 5.2, 3.6);
  subEllipse(ctx, 16, -146, 5.2, 3.6);
  ctx.fill();

  // Glowing golden button eyes!
  drawGlowingButtonEye(ctx, -11, -153, 7.6, mode, GOLD, st.time);
  drawGlowingButtonEye(ctx, 11, -153, 7.6, mode, GOLD, st.time);

  // Expressive painted brows
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const browSlope = isAtk ? 3.5 : mode === 'hurt' ? -3 : 0;
  ctx.beginPath();
  ctx.moveTo(-17, -163 - browSlope * 0.4);
  ctx.lineTo(-6, -163 + browSlope);
  ctx.moveTo(17, -163 - browSlope * 0.4);
  ctx.lineTo(6, -163 + browSlope);
  ctx.stroke();

  // Painted rosebud smile / attack exclamation
  if (isAtk) {
    ctx.fillStyle = '#5e1125';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -139, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e03e52';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -141, 5.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Tied babushka scarf knot under chin
  ctx.fillStyle = '#f2b838';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-2, -128);
  ctx.lineTo(-15, -120);
  ctx.lineTo(-10, -112);
  ctx.lineTo(0, -122);
  ctx.lineTo(10, -112);
  ctx.lineTo(15, -120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -126, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glossy lacquer dome highlight on top of head
  ctx.fillStyle = 'rgba(255, 240, 224, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-14, -181, 8, 4.5, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end upper half
  ctx.restore(); // end mother sway

  // Foreground hopping mini-Matryoshkas!
  renderMinis(false);

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -214 - splitGap * 0.5, st.time);
  }
}

// ============================================================================
// 3. TANGRAM MORF (`quartic_root` — Wilayah 3 Tebing Amber)
// ============================================================================

export function drawTangramMorphBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';

  const morph = getTangramMorphState(st.time, isAtk || isCast);
  const u = 92;
  const hoverY =
    mode === 'death'
      ? 42
      : Math.sin(st.time * 2.9) * 6.5 + (isAtk ? -10 : isCast ? -14 : 0);
  const cy = -126 + hoverY;
  const cx = mode === 'hurt' ? Math.sin(st.time * 44) * 6 : 0;

  // ---- GLOWING GEOMETRIC AMBER RUNES RING ON THE FLOOR (y = -8) ----
  ctx.save();
  ctx.translate(0, -8);
  ctx.scale(1, 0.28);

  const floorGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, 96);
  floorGlow.addColorStop(0, 'rgba(255, 206, 84, 0.44)');
  floorGlow.addColorStop(0.65, 'rgba(235, 114, 52, 0.22)');
  floorGlow.addColorStop(1, 'rgba(235, 114, 52, 0)');
  ctx.fillStyle = floorGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.fill();

  // Rotating quartic 4-point rune ring
  ctx.rotate(st.time * (0.75 + morph.morphProgress * 2.2));
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ff9d42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(-51, -51, 102, 102);
  ctx.stroke();

  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#fff0a8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.rect(-51, -51, 102, 102);
  ctx.stroke();
  ctx.restore();

  // Compute live world position & rotation for all 7 Tangram pieces
  const hurtScatter = mode === 'hurt' ? 0.16 * Math.abs(Math.sin(st.time * 28)) : 0;
  const worldPieces = morph.poses.map((p, idx) => {
    const deathDrop = mode === 'death' ? 28 + (idx % 3) * 16 : 0;
    const deathTilt = mode === 'death' ? (idx - 3) * 0.42 : 0;
    const breath = 1 + Math.sin(st.time * 3.2 + idx * 0.7) * 0.025 + hurtScatter;
    return {
      idx,
      x: cx + p.x * u * breath,
      y: cy + p.y * u * breath + deathDrop,
      rot: p.rot + deathTilt + (isAtk ? Math.sin(st.time * 18 + idx) * 0.06 : 0),
    };
  });

  // ---- GOLDEN GEOMETRIC ENERGY CONNECTOR THREADS & POLYGON DUST WHEN MORPHING! ----
  const energyAlpha =
    morph.morphProgress > 0.04
      ? Math.min(1, morph.morphProgress * 1.15)
      : isAtk || isCast
        ? 0.55
        : 0;

  if (energyAlpha > 0.02 && mode !== 'death') {
    ctx.save();
    const headP = worldPieces[5];

    // Luminous golden geometric threads connecting pieces into a live morphing lattice
    ctx.strokeStyle = `rgba(255, 207, 86, ${(energyAlpha * 0.45).toFixed(2)})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < worldPieces.length; i++) {
      const a = worldPieces[i];
      const b = worldPieces[(i + 1) % worldPieces.length];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      if (i !== 5) {
        ctx.moveTo(headP.x, headP.y);
        ctx.lineTo(a.x, a.y);
      }
    }
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 248, 206, ${(energyAlpha * 0.92).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sparkling geometric polygon dust motes swirling between pieces
    for (let d = 0; d < 12; d++) {
      const a = st.time * 3.4 + (d * Math.PI * 2) / 12;
      const dist = 42 + ((d * 17) % 48) + morph.morphProgress * 22;
      const dx = cx + Math.cos(a) * dist;
      const dy = cy + Math.sin(a) * dist * 0.85;
      const sz = (3.5 + (d % 3) * 1.8) * energyAlpha;
      ctx.fillStyle = d % 2 === 0 ? '#fff5b8' : TANGRAM_PIECES[d % 7].hi;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a * 2);
      ctx.beginPath();
      if (d % 2 === 0) {
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.85, sz * 0.75);
        ctx.lineTo(-sz * 0.85, sz * 0.75);
      } else {
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.7, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.7, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- DRAW ALL 7 BEVELED GLOSSY LACQUERED-WOOD/ACRYLIC TANGRAM PIECES ----
  // Draw piece 5 (Golden Head Square) last so expressive face stays crisp & foregrounded!
  const drawOrder = [0, 1, 2, 3, 4, 6, 5];

  for (const idx of drawOrder) {
    const wp = worldPieces[idx];
    const spec = TANGRAM_PIECES[idx];

    ctx.save();
    ctx.translate(wp.x, wp.y);
    ctx.rotate(wp.rot);

    // Subtle crisp 2.5D bevel drop thickness offset (no shadowBlur!)
    ctx.save();
    ctx.translate(3, 5);
    traceTangramPiecePath(ctx, spec.kind, u);
    ctx.fillStyle = 'rgba(27, 20, 41, 0.30)';
    ctx.fill();
    ctx.restore();

    // Directional rich glossy gradient fill (hi -> fill)
    traceTangramPiecePath(ctx, spec.kind, u);
    const pg = ctx.createLinearGradient(-0.42 * u, -0.45 * u, 0.45 * u, 0.42 * u);
    pg.addColorStop(0, spec.hi);
    pg.addColorStop(0.58, spec.fill);
    pg.addColorStop(1, '#3d2140');
    ctx.fillStyle = pg;
    ctx.fill();

    // Inner bevel highlight & glossy acrylic sheen clipped inside piece
    ctx.save();
    ctx.clip();
    // Slanted glossy sheen stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-0.7 * u, -0.48 * u);
    ctx.lineTo(0.7 * u, -0.18 * u);
    ctx.lineTo(0.7 * u, -0.02 * u);
    ctx.lineTo(-0.7 * u, -0.32 * u);
    ctx.closePath();
    ctx.fill();

    // Crisp inner highlight bevel rim
    traceTangramPiecePath(ctx, spec.kind, u * 0.91);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Crisp storybook ink outline
    traceTangramPiecePath(ctx, spec.kind, u);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.9;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // ---- EXPRESSIVE FACE ON GOLDEN HEAD SQUARE (poses[5]) ----
    if (idx === 5) {
      // Glowing mischievous button eyes rotating & traveling seamlessly with the square head!
      drawGlowingButtonEye(ctx, -10.5, -4, 6.2, mode, '#fff08a', st.time);
      drawGlowingButtonEye(ctx, 10.5, -4, 6.2, mode, '#fff08a', st.time);

      // Sharp playful geometric eyebrows
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      const browTilt = isAtk ? 3.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(-16.5, -13.5 - browTilt * 0.3);
      ctx.lineTo(-5.5, -11.5 + browTilt);
      ctx.moveTo(16.5, -13.5 - browTilt * 0.3);
      ctx.lineTo(5.5, -11.5 + browTilt);
      ctx.stroke();

      // Mischievous geometric smirk (jagged glowing grin on attack!)
      if (isAtk) {
        ctx.fillStyle = '#360d24';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(-11, 7);
        ctx.lineTo(11, 7);
        ctx.lineTo(6, 16);
        ctx.lineTo(0, 12);
        ctx.lineTo(-6, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 8.5);
        ctx.lineTo(-2, 13.5);
        ctx.lineTo(9, 7.5);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ---- FLOATING NAMEPLATE PILL NEAR BOTTOM ("◈ RUBAH / BURUNG / KUCING / ROKET") ----
  ctx.save();
  const pillY = -20;
  const label = `◈ ${morph.activeName}`;
  ctx.font = '700 13px "DynaPuff", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width;
  const pw = Math.max(94, tw + 24);
  const pulse = 1 + morph.morphProgress * 0.08;
  ctx.translate(0, pillY);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(32, 18, 52, 0.90)';
  ctx.strokeStyle = morph.morphProgress > 0.08 ? '#fff2a6' : GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-pw * 0.5, -12, pw, 24, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5cf';
  ctx.fillText(label, 0, 0.5);
  ctx.restore();

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -222, st.time);
  }
}

// ============================================================================
// 4. ELITE: KAPAL OTOK-OTOK (`elite_ode` — Wilayah 4 Teluk Laguna Koral)
// ============================================================================

export function drawOtokBoatBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';

  const ratio = Math.max(1, st.odeRatio || 1);
  const steamPower = Math.min(1, Math.max(0, (ratio - 1) / 3.0)) + (isAtk || isCast ? 0.5 : 0);

  // Lively rapid "etek-etek" tinplate engine chug vibration + buoyant wave rocking!
  const chugFreq = 26 + steamPower * 16;
  const chugY = mode === 'death' ? 0 : Math.sin(st.time * chugFreq) * (1.7 + steamPower * 1.4);
  const bobY = mode === 'death' ? 14 : Math.sin(st.time * 3.4) * 5.2;
  const boatRock =
    mode === 'death'
      ? 0.24
      : mode === 'hurt'
        ? 0.16 + Math.sin(st.time * 32) * 0.09
        : isAtk
          ? -0.11 + Math.sin(st.time * 16) * 0.06
          : Math.sin(st.time * 2.9) * 0.065;

  // ---- ANIMATED GLOWING CORAL-TURQUOISE SPLASH RING (y = -24..0) ----
  ctx.save();
  const lagoonG = ctx.createRadialGradient(0, -10, 14, 0, -10, 108);
  lagoonG.addColorStop(0, 'rgba(105, 255, 229, 0.62)');
  lagoonG.addColorStop(0.55, 'rgba(42, 198, 212, 0.44)');
  lagoonG.addColorStop(0.85, 'rgba(255, 128, 128, 0.22)');
  lagoonG.addColorStop(1, 'rgba(42, 198, 212, 0)');
  ctx.fillStyle = lagoonG;
  ctx.beginPath();
  ctx.ellipse(0, -10, 108, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric expanding lagoon ripples
  for (let r = 0; r < 2; r++) {
    const prog = (st.time * 0.85 + r * 0.5) % 1;
    ctx.strokeStyle = r === 0 ? '#9efeff' : '#ffb8b8';
    ctx.globalAlpha = (1 - prog) * 0.65;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -10, 62 + prog * 44, 10 + prog * 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ---- BOAT BODY TRANSFORM ----
  ctx.save();
  ctx.translate(isAtk ? -8 : mode === 'hurt' ? 8 : 0, bobY + chugY);
  ctx.rotate(boatRock);

  // ---- TWIN BRASS EXHAUST PIPES AT STERN (x = +78..+102) + BUBBLING WATER PLUMES ----
  const pipeG = ctx.createLinearGradient(74, -52, 104, -26);
  pipeG.addColorStop(0, '#fff0a6');
  pipeG.addColorStop(0.5, '#de9e2a');
  pipeG.addColorStop(1, '#75470c');
  ctx.fillStyle = pipeG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;

  for (const py of [-47, -37]) {
    ctx.beginPath();
    ctx.moveTo(74, py);
    ctx.quadraticCurveTo(96, py + 2, 101, py + 16);
    ctx.lineTo(93, py + 18);
    ctx.quadraticCurveTo(89, py + 9, 73, py + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Bubbling water plumes & rhythmic popping steam rings scaling with st.odeRatio!
  if (mode !== 'death') {
    const bubbleCount = Math.min(11, Math.round(5 + steamPower * 6));
    for (let b = 0; b < bubbleCount; b++) {
      const cycle = (st.time * (2.6 + steamPower * 1.9) + b / bubbleCount) % 1;
      const bx = 98 + cycle * (32 + steamPower * 22);
      const by = -24 - Math.sin(cycle * Math.PI) * (16 + (b % 3) * 7) + (b % 2) * 6;
      const br = 3.5 + cycle * (5.5 + steamPower * 2.5);

      ctx.strokeStyle = b % 2 === 0 ? '#b2fff2' : '#ffffff';
      ctx.fillStyle = 'rgba(196, 255, 248, 0.45)';
      ctx.globalAlpha = (1 - cycle) * 0.88;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ---- CURVED TIN MAST, FLUTTERING RED-GOLD PENNANT FLAG & SMOKESTACK ----
  // Curved mast pole
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -124);
  ctx.quadraticCurveTo(-30, -158, -22, -182);
  ctx.stroke();
  ctx.strokeStyle = '#ffd56b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fluttering red-gold pennant flag
  const flagWave = Math.sin(st.time * (isAtk ? 18 : 8.5)) * 6;
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-22, -180);
  ctx.quadraticCurveTo(2, -184 + flagWave * 0.5, 22, -172 + flagWave);
  ctx.quadraticCurveTo(0, -166 + flagWave * 0.4, -24, -163);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Gold pennant stripe
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-21, -172);
  ctx.quadraticCurveTo(0, -175 + flagWave * 0.45, 16, -172 + flagWave * 0.85);
  ctx.stroke();

  // Miniature tin funnel smokestack behind cabin + rising steam rings
  const stackG = ctx.createLinearGradient(28, -164, 48, -124);
  stackG.addColorStop(0, '#ff6978');
  stackG.addColorStop(0.55, '#c72638');
  stackG.addColorStop(1, '#6e101e');
  ctx.fillStyle = stackG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(28, -164, 20, 42, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(25, -168, 26, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Rhythmic popping steam rings rising from funnel
  for (let p = 0; p < 4; p++) {
    const cycle = (st.time * (1.8 + steamPower * 1.4) + p * 0.25) % 1;
    const px = 38 + cycle * 24 + Math.sin(st.time * 5 + p) * 4;
    const py = -172 - cycle * 44;
    ctx.strokeStyle = mode === 'death' ? '#6a6178' : '#f2fdff';
    ctx.globalAlpha = (1 - cycle) * 0.8;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(px, py, 6 + cycle * 11, 3 + cycle * 4.5, -0.15, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // ---- TURQUOISE-AND-CREAM PAINTED TIN DECKHOUSE & LIVE CANDLE BOILER ----
  // Cabin cream upper + turquoise lower shell
  const cabinG = ctx.createLinearGradient(-34, -130, 62, -68);
  cabinG.addColorStop(0, '#fffaf0');
  cabinG.addColorStop(0.46, '#f0dfc0');
  cabinG.addColorStop(0.48, '#52e6f0');
  cabinG.addColorStop(0.85, '#259ca8');
  cabinG.addColorStop(1, '#145a66');
  ctx.fillStyle = cabinG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -68);
  ctx.lineTo(-28, -124);
  ctx.lineTo(54, -124);
  ctx.lineTo(64, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Yellow roof stripe & overhanging painted tin roof
  const roofG = ctx.createLinearGradient(-36, -136, 62, -120);
  roofG.addColorStop(0, '#fff29c');
  roofG.addColorStop(0.55, '#f5bc2c');
  roofG.addColorStop(1, '#b57410');
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.roundRect(-38, -134, 98, 13, 6);
  ctx.fill();
  ctx.stroke();

  // Brass Portholes on cabin flanks
  for (const [px, py] of [
    [-16, -103],
    [47, -103],
  ] as const) {
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const glassG = ctx.createRadialGradient(px - 2, py - 2, 1, px, py, 6);
    glassG.addColorStop(0, '#dcfcff');
    glassG.addColorStop(0.65, '#3daee8');
    glassG.addColorStop(1, '#184273');
    ctx.fillStyle = glassG;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Open central firebox hatch with live flickering candle flame & miniature brass boiler!
  ctx.fillStyle = '#241426';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-2, -112, 34, 42, [14, 14, 4, 4]);
  ctx.fill();
  ctx.stroke();

  // Miniature hammered-brass boiler drum inside upper firebox
  const boilerG = ctx.createLinearGradient(0, -106, 30, -90);
  boilerG.addColorStop(0, '#fff0a6');
  boilerG.addColorStop(0.5, '#e09d24');
  boilerG.addColorStop(1, '#7a450b');
  ctx.fillStyle = boilerG;
  ctx.beginPath();
  ctx.roundRect(2, -105, 26, 14, 6);
  ctx.fill();
  ctx.stroke();

  // Flickering live orange-yellow candle flame heating the brass boiler!
  if (mode !== 'death') {
    const fl = Math.sin(st.time * 22) * 2.2 + Math.cos(st.time * 35) * 1.4;
    const fScale = 1 + steamPower * 0.28;
    // Warm firebox glow (radial gradient, ZERO shadowBlur!)
    const fGlow = ctx.createRadialGradient(15, -80, 2, 15, -82, 24 * fScale);
    fGlow.addColorStop(0, 'rgba(255, 232, 128, 0.72)');
    fGlow.addColorStop(0.55, 'rgba(255, 114, 38, 0.34)');
    fGlow.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fGlow;
    ctx.beginPath();
    ctx.arc(15, -82, 24 * fScale, 0, Math.PI * 2);
    ctx.fill();

    // Wax stub
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(11.5, -76, 7, 6);

    // Outer vermilion flame
    ctx.fillStyle = '#ff4f24';
    ctx.beginPath();
    ctx.moveTo(15, -75);
    ctx.quadraticCurveTo(6, -81, 15 + fl * 0.6, -93 - steamPower * 5);
    ctx.quadraticCurveTo(24, -81, 15, -75);
    ctx.closePath();
    ctx.fill();

    // Inner bright yellow-white core flame
    ctx.fillStyle = '#fff7b2';
    ctx.beginPath();
    ctx.moveTo(15, -76);
    ctx.quadraticCurveTo(10.5, -80, 15 + fl * 0.35, -88 - steamPower * 3);
    ctx.quadraticCurveTo(19.5, -80, 15, -76);
    ctx.closePath();
    ctx.fill();
  }

  // Brass boiler gauge (`y=...×`) mounted on stern deckhouse corner
  ctx.save();
  ctx.translate(68, -94);
  ctx.fillStyle = '#251733';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Gauge needle driven by st.odeRatio!
  const needleA = -Math.PI * 0.85 + Math.min(1, steamPower * 0.85) * Math.PI * 1.45 + Math.sin(st.time * 18) * 0.08;
  ctx.strokeStyle = '#ff5468';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(needleA) * 9, Math.sin(needleA) * 9);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ---- SLEEK PAINTED TINPLATE HULL (x = [-92..+96], pointed bow facing LEFT!) ----
  // Upper Crimson-Red Tin Deck & Bulwark + Lower Cobalt-Blue Waterline Hull
  ctx.save();
  const hullPath = () => {
    ctx.beginPath();
    ctx.moveTo(-92, -74); // Sharp upturned tinplate prow facing Hero!
    ctx.quadraticCurveTo(-50, -64, 86, -68);
    ctx.lineTo(94, -36);
    ctx.quadraticCurveTo(64, -18, 0, -18);
    ctx.quadraticCurveTo(-62, -18, -80, -40);
    ctx.quadraticCurveTo(-88, -55, -92, -74);
    ctx.closePath();
  };

  // Fill crimson upper hull first
  hullPath();
  const deckG = ctx.createLinearGradient(-88, -74, 84, -38);
  deckG.addColorStop(0, '#ff6975');
  deckG.addColorStop(0.45, '#e03546');
  deckG.addColorStop(1, '#8c1525');
  ctx.fillStyle = deckG;
  ctx.fill();

  // Clip cobalt-blue waterline hull + metallic highlights inside hull silhouette
  ctx.save();
  hullPath();
  ctx.clip();

  const waterHullG = ctx.createLinearGradient(0, -46, 0, -16);
  waterHullG.addColorStop(0, '#469bf7');
  waterHullG.addColorStop(0.55, '#2159ba');
  waterHullG.addColorStop(1, '#0f285e');
  ctx.fillStyle = waterHullG;
  ctx.fillRect(-100, -44, 204, 34);

  // Gleaming metallic horizontal highlight bands (tinplate toy sheen!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(-94, -64, 192, 6);
  ctx.fillStyle = 'rgba(180, 232, 255, 0.25)';
  ctx.fillRect(-94, -40, 192, 4.5);

  // Golden trim belt separating crimson deck & cobalt waterline
  ctx.fillStyle = GOLD;
  ctx.fillRect(-96, -46.5, 196, 5);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-96, -46.5);
  ctx.lineTo(100, -46.5);
  ctx.moveTo(-96, -41.5);
  ctx.lineTo(100, -41.5);
  ctx.stroke();

  // Golden pressed-tin rivets along trim belt
  ctx.fillStyle = '#fff5bd';
  for (let rx = -76; rx <= 82; rx += 16) {
    ctx.beginPath();
    ctx.arc(rx, -44, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore(); // end hull clip

  // Crisp outer hull ink outline
  hullPath();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.1;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // ---- CHEEKY PAINTED CAPTAIN FACE RIGHT ON THE PROW! ----
  drawGlowingButtonEye(ctx, -60, -56, 7.6, mode, '#69ffe5', st.time);
  drawGlowingButtonEye(ctx, -37, -55, 7.0, mode, '#69ffe5', st.time);

  // Toothy metal bow grin curving along the prow cheek!
  ctx.save();
  ctx.fillStyle = mode === 'attack' ? '#360d20' : '#f0f7ff';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-73, -41);
  ctx.quadraticCurveTo(-50, -34, -27, -38);
  ctx.quadraticCurveTo(-48, -23 - (isAtk ? 4 : 0), -73, -41);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Painted metal teeth bars
  ctx.strokeStyle = mode === 'attack' ? '#fff8eb' : OUTLINE;
  ctx.lineWidth = 1.8;
  for (const tx of [-63, -55, -47, -39]) {
    ctx.beginPath();
    ctx.moveTo(tx, -38);
    ctx.lineTo(tx - 1, -30);
    ctx.stroke();
  }
  ctx.restore();

  // Small brass ODE plaque on rear hull flank ("y=...×")
  ctx.fillStyle = '#251733';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(14, -39, 54, 17, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8efce8';
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`y=${ratio.toFixed(1)}×`, 41, -30.5);

  ctx.restore(); // end hull
  ctx.restore(); // end boat body transform

  // Foreground foamy lagoon splash crests lapping against the hull!
  ctx.save();
  ctx.fillStyle = 'rgba(210, 255, 252, 0.85)';
  ctx.strokeStyle = '#298fa3';
  ctx.lineWidth = 1.8;
  const waveShift = Math.sin(st.time * 5.2) * 5;
  ctx.beginPath();
  ctx.moveTo(-88, -15);
  ctx.quadraticCurveTo(-72 + waveShift, -26, -54, -14);
  ctx.quadraticCurveTo(-30 - waveShift, -23, -6, -13);
  ctx.quadraticCurveTo(22 + waveShift, -24, 48, -13);
  ctx.quadraticCurveTo(72 - waveShift, -22, 88, -15);
  ctx.quadraticCurveTo(44, -6, 0, -7);
  ctx.quadraticCurveTo(-44, -6, -88, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, -12, -196, st.time);
  }
}

// ============================================================================
// 5. ELITE: KOTAK MELODI (`elite_cubic_steep` — Wilayah 4 Teras Lavender Senja)
// ============================================================================

export function drawSpinningMusicBoxBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';

  // Hinged lid opens dramatically on idle/attack/cast, slams partly shut rattled on hurt/death!
  const lidOpen =
    mode === 'death'
      ? 0.22
      : mode === 'hurt'
        ? 0.42 + Math.sin(st.time * 34) * 0.1
        : isAtk || isCast
          ? 1.04 + Math.sin(st.time * 8) * 0.03
          : 0.96 + Math.sin(st.time * 2.2) * 0.03;

  const spinSpeed =
    mode === 'death'
      ? 0.45
      : mode === 'hurt'
        ? 1.6
        : isAtk || isCast
          ? 7.2 + st.errorNorm * 3.2
          : 2.7;
  const spinAngle = st.time * spinSpeed;
  const cosSpin = Math.cos(spinAngle);
  const sinSpin = Math.sin(spinAngle);
  const keySpin = st.time * (spinSpeed * 1.15);

  // Orbiting golden musical notes & twilight shimmer rings (back & front 2.5D passes!)
  const notes = [0, 1, 2, 3, 4].map((i) => {
    const a = st.time * (isAtk ? 2.8 : 1.45) + (i * Math.PI * 2) / 5;
    const rad = isAtk || isCast ? 88 : 74;
    return {
      x: Math.cos(a) * rad,
      y: -136 + Math.sin(a) * 20 + Math.sin(st.time * 3.5 + i) * 7,
      z: Math.sin(a),
      glyph: i % 2 === 0 ? '♪' : '♫',
      col: i % 2 === 0 ? GOLD : '#f5a8ff',
    };
  });

  const drawNote = (n: (typeof notes)[number]) => {
    ctx.save();
    ctx.translate(n.x, n.y);
    const sc = 0.72 + (n.z + 1) * 0.22;
    ctx.scale(sc, sc);
    ctx.font = '800 20px "DynaPuff", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.strokeText(n.glyph, 0, 0);
    ctx.fillStyle = n.col;
    ctx.fillText(n.glyph, 0, 0);
    ctx.restore();
  };

  // Twilight shimmer halo behind open music box
  const halo = ctx.createRadialGradient(0, -138, 16, 0, -138, 108);
  halo.addColorStop(0, 'rgba(217, 166, 255, 0.36)');
  halo.addColorStop(0.6, 'rgba(141, 86, 212, 0.16)');
  halo.addColorStop(1, 'rgba(141, 86, 212, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -138, 108, 0, Math.PI * 2);
  ctx.fill();

  // Back twilight shimmer ring
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 214, 120, 0.36)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -134, 84, 24, -0.14, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  notes.filter((n) => n.z <= 0).forEach(drawNote);

  // ---- HINGED OVAL-MIRROR LID (y = -76..-210) ----
  ctx.save();
  ctx.translate(0, -76);
  ctx.scale(1, Math.max(0.24, lidOpen));

  // Ornate gilded & royal-lavender arched lid frame
  const lidFrameG = ctx.createLinearGradient(-68, -132, 68, 0);
  lidFrameG.addColorStop(0, '#fff0a6');
  lidFrameG.addColorStop(0.35, '#e8ae38');
  lidFrameG.addColorStop(0.7, '#995cd4');
  lidFrameG.addColorStop(1, '#4c217d');
  ctx.fillStyle = lidFrameG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-72, 0);
  ctx.lineTo(-70, -64);
  ctx.bezierCurveTo(-70, -122, -26, -134, 0, -134);
  ctx.bezierCurveTo(26, -134, 70, -122, 70, -64);
  ctx.lineTo(72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner plush lavender-velvet backing around mirror
  ctx.fillStyle = '#5c2c91';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-63, -4);
  ctx.lineTo(-61, -62);
  ctx.bezierCurveTo(-61, -112, -22, -123, 0, -123);
  ctx.bezierCurveTo(22, -123, 61, -112, 61, -62);
  ctx.lineTo(63, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crown filigree crest at top of lid
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  drawStar(ctx, 0, -133, 12, 5.2, 5, -Math.PI / 2);
  ctx.fill();
  ctx.stroke();

  // Gleaming pale-lavender beveled oval mirror
  const mirrorG = ctx.createLinearGradient(-44, -112, 44, -14);
  mirrorG.addColorStop(0, '#fbf5ff');
  mirrorG.addColorStop(0.45, '#e3d0fa');
  mirrorG.addColorStop(0.85, '#b699e3');
  mirrorG.addColorStop(1, '#8464b8');
  ctx.fillStyle = mirrorG;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -64, 48, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Diagonal glass reflections clipped inside oval mirror
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -64, 45, 47, 0, 0, Math.PI * 2);
  ctx.clip();

  const glareShift = Math.sin(st.time * 1.4) * 6 + st.parallaxX * 8;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.beginPath();
  ctx.moveTo(-48 + glareShift, -116);
  ctx.lineTo(-26 + glareShift, -116);
  ctx.lineTo(-64 + glareShift, -12);
  ctx.lineTo(-86 + glareShift, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(4 + glareShift, -116);
  ctx.lineTo(15 + glareShift, -116);
  ctx.lineTo(-23 + glareShift, -12);
  ctx.lineTo(-34 + glareShift, -12);
  ctx.closePath();
  ctx.fill();

  if (mode === 'hurt' || mode === 'death') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, -98);
    ctx.lineTo(6, -72);
    ctx.lineTo(16, -48);
    ctx.moveTo(6, -72);
    ctx.lineTo(-16, -64);
    ctx.stroke();
  }
  ctx.restore(); // end mirror clip
  ctx.restore(); // end hinged lid

  // ---- VISIBLE INTERIOR MECHANISM DECK (y = -88..-66) ----
  // Plush twilight-plum velvet deck
  ctx.fillStyle = '#3c185e';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-72, -74);
  ctx.lineTo(-64, -90);
  ctx.lineTo(64, -90);
  ctx.lineTo(72, -74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rotating pinned brass cylinder drum (left deck)
  const drumG = ctx.createLinearGradient(0, -87, 0, -73);
  drumG.addColorStop(0, '#fff3b0');
  drumG.addColorStop(0.5, '#de9e26');
  drumG.addColorStop(1, '#7a490c');
  ctx.fillStyle = drumG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-56, -86, 36, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Scrolling pins on rotating brass drum
  ctx.fillStyle = '#5c3108';
  for (let p = 0; p < 7; p++) {
    const px = -51 + p * 4.6;
    const py = -84 + (((st.time * 16 + p * 3.1) % 8));
    ctx.fillRect(px, py, 2, 2);
  }

  // Gleaming silver steel music-comb teeth (front of drum)
  const combG = ctx.createLinearGradient(-56, -74, -20, -70);
  combG.addColorStop(0, '#ffffff');
  combG.addColorStop(0.5, '#c7d3e8');
  combG.addColorStop(1, '#7a87a6');
  ctx.fillStyle = combG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.rect(-55, -75, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#3b435c';
  ctx.lineWidth = 1.1;
  for (let t = -51; t <= -24; t += 3.3) {
    ctx.beginPath();
    ctx.moveTo(t, -75);
    ctx.lineTo(t, -69);
    ctx.stroke();
  }

  // Right-side brass clockwork gear peeking out
  ctx.save();
  ctx.translate(44, -81);
  ctx.scale(1, 0.48);
  ctx.rotate(st.time * 3.2);
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  drawStar(ctx, 0, 0, 14, 10, 8, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Golden ballerina turntable spindle disc
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(2, -77, 19, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ---- SPINNING PORCELAIN BALLERINA FIGURINE (y = -76..-188, 360° Pirouette!) ----
  const balBob = Math.sin(st.time * 4.2) * 2.2;
  const balTilt =
    mode === 'death'
      ? 0.42
      : mode === 'hurt'
        ? Math.sin(st.time * 30) * 0.16
        : Math.sin(spinAngle) * 0.04;

  ctx.save();
  ctx.translate(2, -77 + balBob);
  ctx.rotate(balTilt);

  // Standing en pointe porcelain leg + raised passé leg orbiting smoothly in 3D via sinSpin
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Standing leg
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -1);
  ctx.stroke();
  ctx.strokeStyle = '#fff3e8';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Raised passé knee swinging smoothly around with sinSpin
  const kneeX = sinSpin * 13;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(0, -33);
  ctx.lineTo(kneeX, -22);
  ctx.lineTo(kneeX * 0.18, -14);
  ctx.stroke();
  ctx.strokeStyle = '#fff3e8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Tiny pink pointe shoe ribbons
  ctx.fillStyle = '#f279a8';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Back raised arm (drawn behind bodice when sinSpin < 0)
  const drawArm = (side: -1 | 1) => {
    const spread = isAtk || isCast ? 24 : 17;
    const reachY = isAtk || isCast ? -92 : -102;
    const ax = side * (7 + Math.abs(cosSpin) * 4);
    const ex = side * (spread * (0.45 + Math.abs(cosSpin) * 0.55));
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, -58);
    ctx.quadraticCurveTo(ex * 1.15, -78, side * 5 * Math.abs(cosSpin), reachY);
    ctx.stroke();
    ctx.strokeStyle = '#fff5eb';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  };

  if (sinSpin < 0) drawArm(-1);
  else drawArm(1);

  // Corset Bodice (foreshortens cleanly across 360° turn)
  const bodyRx = 7.5 + Math.abs(cosSpin) * 4.5;
  const bodiceG = ctx.createLinearGradient(-bodyRx, -62, bodyRx, -34);
  bodiceG.addColorStop(0, '#b57af5');
  bodiceG.addColorStop(0.6, '#6e36b0');
  bodiceG.addColorStop(1, '#3b1769');
  ctx.fillStyle = bodiceG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-bodyRx, -61);
  ctx.lineTo(bodyRx, -61);
  ctx.lineTo(bodyRx * 0.62, -37);
  ctx.lineTo(-bodyRx * 0.62, -37);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold bodice V-lacing (front) or velvet ribbon bow (back)
  if (cosSpin > -0.1) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-bodyRx * 0.5, -58);
    ctx.lineTo(0, -40);
    ctx.lineTo(bodyRx * 0.5, -58);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f584c4';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    subEllipse(ctx, -5, -42, 5, 3, -0.3);
    subEllipse(ctx, 5, -42, 5, 3, 0.3);
    ctx.fill();
    ctx.stroke();
  }

  // Flared Pleated Tutu Skirt (with rotating pleat highlights!)
  const tutuG = ctx.createRadialGradient(-6, -40, 4, 0, -37, 34);
  tutuG.addColorStop(0, '#fff7ff');
  tutuG.addColorStop(0.5, '#e8b3ff');
  tutuG.addColorStop(1, '#9859db');
  ctx.fillStyle = tutuG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -37, 31, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating tutu pleats & golden star hem dots
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 1.4;
  for (let p = 0; p < 8; p++) {
    const pa = spinAngle + (p * Math.PI * 2) / 8;
    if (Math.sin(pa) > -0.25) {
      const px = Math.cos(pa) * 28;
      const py = -37 + Math.sin(pa) * 8.5;
      ctx.beginPath();
      ctx.moveTo(px * 0.25, -39);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
  }

  // Front raised arm
  if (sinSpin < 0) drawArm(1);
  else drawArm(-1);

  // Porcelain Ballerina Head (y = -76)
  ctx.save();
  ctx.translate(0, -76);

  // Back chignon hair bun (visible cleanly on side/back half of 360° pirouette!)
  const bunX = -sinSpin * 12;
  if (cosSpin < 0.45) {
    ctx.fillStyle = '#4e2678';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bunX, -3, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Smooth porcelain head
  const headG = ctx.createRadialGradient(-4, -5, 2, 0, 0, 16);
  headG.addColorStop(0, '#ffffff');
  headG.addColorStop(0.72, '#fcebe3');
  headG.addColorStop(1, '#dfbfd6');
  ctx.fillStyle = headG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sculpted twilight-plum hair cap
  ctx.fillStyle = '#5a2b8a';
  ctx.beginPath();
  if (cosSpin <= -0.1) {
    // Back of head covered smoothly in hair + pearl pin
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5d1';
    ctx.beginPath();
    ctx.arc(bunX * 0.6, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Swept parted hair arch on front face
    ctx.arc(0, -2, 14.6, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(sinSpin * 6, -4, -14.2, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front-facing glowing lavender-rose button eyes (shifting smoothly across 3D head turn!)
    const faceShift = sinSpin * 7.5;
    const eyeSpan = 5.4 * Math.max(0.32, cosSpin);
    const eyeR = 3.9 * Math.max(0.55, cosSpin);

    ctx.fillStyle = 'rgba(245, 130, 190, 0.42)';
    ctx.beginPath();
    subEllipse(ctx, faceShift - eyeSpan * 1.25, 4.5, 3, 2);
    subEllipse(ctx, faceShift + eyeSpan * 1.25, 4.5, 3, 2);
    ctx.fill();

    drawGlowingButtonEye(ctx, faceShift - eyeSpan, 0.5, eyeR, mode, '#f78fff', st.time);
    drawGlowingButtonEye(ctx, faceShift + eyeSpan, 0.5, eyeR, mode, '#f78fff', st.time);

    // Delicate painted smile
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(faceShift, 5.2, 3.2 * Math.max(0.35, cosSpin), 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Tiny golden tiara crown on top of head
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(-9, -20);
  ctx.lineTo(-3, -16.5);
  ctx.lineTo(0, -23);
  ctx.lineTo(3, -16.5);
  ctx.lineTo(9, -20);
  ctx.lineTo(7, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end ballerina head
  ctx.restore(); // end ballerina figurine

  // ---- LARGE SPINNING GOLDEN BUTTERFLY WIND-UP KEY ON RIGHT SIDE ----
  ctx.save();
  ctx.translate(74, -40);
  // Key stem
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-4, -5, 22, 10, 4);
  ctx.fill();
  ctx.stroke();
  // Spinning butterfly bow loops
  ctx.translate(18, 0);
  ctx.scale(1, Math.max(0.24, Math.abs(Math.cos(keySpin))));
  const keyG = ctx.createLinearGradient(-8, -22, 14, 22);
  keyG.addColorStop(0, '#fff5b8');
  keyG.addColorStop(0.55, GOLD);
  keyG.addColorStop(1, '#9e6312');
  ctx.fillStyle = keyG;
  ctx.beginPath();
  subEllipse(ctx, 6, -13, 13, 11, -0.2);
  subEllipse(ctx, 6, 13, 13, 11, 0.2);
  ctx.fill();
  ctx.stroke();
  // Inner cutouts
  ctx.fillStyle = '#2d1845';
  ctx.beginPath();
  subEllipse(ctx, 7, -13, 5.5, 4.5, -0.2);
  subEllipse(ctx, 7, 13, 5.5, 4.5, 0.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- 4 CARVED GOLDEN SCROLL FEET (y = -14..0) ----
  const footG = ctx.createLinearGradient(0, -14, 0, 0);
  footG.addColorStop(0, '#fff0a6');
  footG.addColorStop(0.55, '#dfa128');
  footG.addColorStop(1, '#7a490c');
  ctx.fillStyle = footG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  for (const fx of [-60, -28, 28, 60]) {
    ctx.beginPath();
    ctx.moveTo(fx - 9, -12);
    ctx.quadraticCurveTo(fx - 12, -2, fx - 5, 0);
    ctx.lineTo(fx + 5, 0);
    ctx.quadraticCurveTo(fx + 12, -2, fx + 9, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // ---- LUXURIOUS LAVENDER-VELVET & HAMMERED-GOLD MUSIC BOX BODY (y = -76..-10, width 148px) ----
  const boxG = ctx.createLinearGradient(-74, -74, 74, -10);
  boxG.addColorStop(0, '#ae7af0');
  boxG.addColorStop(0.42, '#7b43bf');
  boxG.addColorStop(0.82, '#4d2085');
  boxG.addColorStop(1, '#2d1054');
  ctx.fillStyle = boxG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-74, -76, 148, 66, 9);
  ctx.fill();
  ctx.stroke();

  // Hammered-gold upper & lower molding rails
  const railG = ctx.createLinearGradient(-76, 0, 76, 0);
  railG.addColorStop(0, '#a66b16');
  railG.addColorStop(0.3, '#fff1ab');
  railG.addColorStop(0.65, GOLD);
  railG.addColorStop(1, '#7a480d');
  ctx.fillStyle = railG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-77, -77, 154, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-76, -18, 152, 9, 4.5);
  ctx.fill();
  ctx.stroke();

  // Filigree heart/star scroll panels embossed on left & right face
  for (const side of [-1, 1] as const) {
    const px = side * 44;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 22, -60, 44, 35, 8);
    ctx.stroke();

    // Embossed scroll heart & tiny star inside filigree panel
    ctx.fillStyle = 'rgba(255, 214, 102, 0.22)';
    ctx.fill();
    ctx.fillStyle = GOLD;
    drawStar(ctx, px, -42.5, 9, 4, 4, Math.PI / 4);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // Ornate Brass Keyhole Clasp centered at (0, -44)
  ctx.fillStyle = railG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(0, -61);
  ctx.quadraticCurveTo(17, -58, 15, -42);
  ctx.quadraticCurveTo(13, -28, 0, -24);
  ctx.quadraticCurveTo(-13, -28, -15, -42);
  ctx.quadraticCurveTo(-17, -58, 0, -61);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Keyhole aperture
  ctx.fillStyle = '#1f1033';
  ctx.beginPath();
  ctx.arc(0, -46, 3.8, 0, Math.PI * 2);
  ctx.moveTo(-2.2, -44);
  ctx.lineTo(-4, -34);
  ctx.lineTo(4, -34);
  ctx.lineTo(2.2, -44);
  ctx.closePath();
  ctx.fill();

  // Front twilight shimmer ring & foreground orbiting musical notes
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 214, 120, 0.45)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -134, 84, 24, -0.14, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  notes.filter((n) => n.z > 0).forEach(drawNote);

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -222, st.time);
  }
}
