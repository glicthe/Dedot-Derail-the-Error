/**
 * Kanvas Transisi Velvet Drape & Golden Steam Bloom · "Dedot: Derail the Error"
 *
 * Menggantikan tirai kotak & 6 bulatan uap kaku dengan:
 *  - Tirai beludru merah marun melengkung & berombak organik (billowing wave) saat menutup,
 *    lalu tersingkap diagonal melengkung ke sudut atas (tie-back sweep) saat membuka arena
 *  - Lipatan kain beludru dinamis ber-rim emas + jahitan pita emas + bandul rumbai mengayun
 *  - Valance (pelmet) bergelombang di sisi atas dengan rumbai emas halus
 *  - Kabut Golden Steam Bloom aditif berlapis (ZERO shadowBlur / ZERO filter -> mulus 60 FPS)
 *  - 8 pita cahaya sutra (flowing light-ribbons) & 44 partikel debu bintang mengapung
 */

import React, { useEffect, useRef } from 'react';
import { getEffectiveCanvasDpr, getViewportMetrics } from '../utils/viewportScale.ts';

interface VelvetBloomCurtainCanvasProps {
  transitionId: number;
  closeMs: number;
  holdMs: number;
  totalMs: number;
}

interface SteamCloud {
  angle: number;
  radiusFrac: number;
  driftSpeed: number;
  swirlSpeed: number;
  phase: number;
  baseSizeFrac: number;
  buoyancy: number;
  tier: 0 | 1 | 2;
}

interface SilkRibbon {
  baseAngle: number;
  arcSpan: number;
  radiusFrac: number;
  swellAmp: number;
  width: number;
  phase: number;
  speed: number;
  tone: 'gold' | 'cream' | 'rose';
}

interface StardustMote {
  offsetXFrac: number;
  offsetYFrac: number;
  vx: number;
  vy: number;
  swirlAmp: number;
  twinkleFreq: number;
  phase: number;
  size: number;
  tint: 'gold' | 'cream' | 'peach';
  isStar: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const u = clamp(t, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

function easeInOutQuart(t: number): number {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) * 0.5;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParticles(transitionId: number): {
  clouds: SteamCloud[];
  ribbons: SilkRibbon[];
  motes: StardustMote[];
} {
  const rng = mulberry32((transitionId + 1) * 2654435761);

  const clouds: SteamCloud[] = Array.from({ length: 18 }, (_, i) => {
    const tier = (i < 6 ? 0 : i < 13 ? 1 : 2) as 0 | 1 | 2;
    return {
      angle: (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.42,
      radiusFrac:
        tier === 0
          ? 0.05 + rng() * 0.12
          : tier === 1
            ? 0.13 + rng() * 0.18
            : 0.22 + rng() * 0.22,
      driftSpeed: 0.08 + rng() * 0.14,
      swirlSpeed: (rng() < 0.5 ? -1 : 1) * (0.28 + rng() * 0.45),
      phase: rng() * Math.PI * 2,
      baseSizeFrac:
        tier === 0
          ? 0.13 + rng() * 0.06
          : tier === 1
            ? 0.17 + rng() * 0.08
            : 0.21 + rng() * 0.09,
      buoyancy: -(0.04 + rng() * 0.08),
      tier,
    };
  });

  const tones: Array<'gold' | 'cream' | 'rose'> = ['gold', 'cream', 'rose'];
  const ribbons: SilkRibbon[] = Array.from({ length: 8 }, (_, i) => ({
    baseAngle: (i / 8) * Math.PI * 2 + (rng() - 0.5) * 0.35,
    arcSpan: 1.05 + rng() * 0.95,
    radiusFrac: 0.16 + (i % 4) * 0.065 + rng() * 0.04,
    swellAmp: 16 + rng() * 24,
    width: 3.2 + rng() * 4.2,
    phase: rng() * Math.PI * 2,
    speed: (rng() < 0.5 ? -1 : 1) * (0.65 + rng() * 0.65),
    tone: tones[i % tones.length],
  }));

  const tints: Array<'gold' | 'cream' | 'peach'> = ['gold', 'cream', 'peach'];
  const motes: StardustMote[] = Array.from({ length: 44 }, (_, i) => {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    return {
      offsetXFrac: Math.cos(a) * rad * 0.34,
      offsetYFrac: Math.sin(a) * rad * 0.31,
      vx: Math.cos(a) * (18 + rng() * 54),
      vy: -(16 + rng() * 52) + Math.sin(a) * 18,
      swirlAmp: 8 + rng() * 18,
      twinkleFreq: 3.2 + rng() * 5.8,
      phase: rng() * Math.PI * 2,
      size: 2.6 + rng() * 4.6,
      tint: tints[i % tints.length],
      isStar: i % 3 === 0,
    };
  });

  return { clouds, ribbons, motes };
}

function sampleCurtainHem(
  side: -1 | 1,
  w: number,
  h: number,
  closeP: number,
  openP: number,
  holdSec: number,
  steps: number,
): Array<{ x: number; y: number }> {
  const dirIn = -side; // +1 untuk kiri (gerak ke kanan), -1 untuk kanan (gerak ke kiri)
  const startX = side === -1 ? -0.08 * w : 1.08 * w;
  const midX = w * 0.5 - side * 24;
  const outTargetX = side === -1 ? -0.14 * w : 1.14 * w;

  const p = easeOutCubic(closeP);
  const op = openP > 0 ? easeInOutQuart(openP) : 0;
  const holdSettle = smoothstep(0.82, 1.0, closeP);
  const closeWaveScale = 26 * (1 - p) + 7 * Math.sin(Math.min(1, closeP) * Math.PI);
  const sidePhase = side === -1 ? 0 : 0.9;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = u * h;

    const breathe =
      holdSettle * Math.sin(u * 2.8 - holdSec * 3.1 + sidePhase) * 3.5;

    let x: number;
    if (op <= 0) {
      const base = startX + (midX - startX) * p;
      const belly = dirIn * Math.sin(u * Math.PI) * 38 * (1 - p);
      const bottomTrail = -dirIn * 44 * u * u * (1 - p);
      const travelWave =
        dirIn * Math.sin(u * 4.4 - holdSec * 7.5 + sidePhase) * closeWaveScale;
      x = base + belly + bottomTrail + travelWave + breathe;
    } else {
      const archPull = Math.pow(u, 0.85) * 0.24 * Math.sin(op * Math.PI);
      const effOp = clamp(op + archPull, 0, 1);
      const openWave =
        dirIn *
        Math.sin(u * 3.8 - holdSec * 6.5 + sidePhase) *
        18 *
        Math.sin(op * Math.PI);
      x = midX + (outTargetX - midX) * effOp + breathe * (1 - op) + openWave;
    }

    pts.push({ x, y });
  }
  return pts;
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rot: number,
  alpha: number,
  color: string,
): void {
  if (alpha <= 0.01 || radius <= 0.4) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const inner = radius * 0.24;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(inner * 0.65, -inner * 0.65, radius, 0);
  ctx.quadraticCurveTo(inner * 0.65, inner * 0.65, 0, radius);
  ctx.quadraticCurveTo(-inner * 0.65, inner * 0.65, -radius, 0);
  ctx.quadraticCurveTo(-inner * 0.65, -inner * 0.65, 0, -radius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export const VelvetBloomCurtainCanvas: React.FC<VelvetBloomCurtainCanvasProps> = ({
  transitionId,
  closeMs,
  holdMs,
  totalMs,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { clouds, ribbons, motes } = buildParticles(transitionId);

    let vw = 1440;
    let vh = 860;
    let dpr = 1;

    const syncSize = () => {
      const vp = getViewportMetrics();
      vw = Math.max(320, vp.logicalWidth);
      vh = Math.max(240, vp.logicalHeight);
      dpr = getEffectiveCanvasDpr(1.75);
      const rw = Math.max(1, Math.floor(vw * dpr));
      const rh = Math.max(1, Math.floor(vh * dpr));
      if (canvas.width !== rw || canvas.height !== rh) {
        canvas.width = rw;
        canvas.height = rh;
      }
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    const startMs = performance.now();
    let rafId = 0;
    let alive = true;

    const drawCurtainWing = (
      side: -1 | 1,
      closeP: number,
      openP: number,
      holdSec: number,
      bloomPulse: number,
    ) => {
      const steps = 28;
      const hem = sampleCurtainHem(side, vw, vh, closeP, openP, holdSec, steps);
      const outerX = side === -1 ? -40 : vw + 40;
      const dirIn = -side;

      // Skip draw if entirely off-screen after opening
      const minX = hem.reduce((m, pt) => Math.min(m, pt.x), Infinity);
      const maxX = hem.reduce((m, pt) => Math.max(m, pt.x), -Infinity);
      if (side === -1 && maxX <= -8) return;
      if (side === 1 && minX >= vw + 8) return;

      // 1. Klip poligon tirai melengkung dan gambar lipatan beludru dinamis
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(outerX, -20);
      ctx.lineTo(hem[0].x, -20);
      for (let i = 0; i < hem.length; i++) {
        ctx.lineTo(hem[i].x, hem[i].y);
      }
      ctx.lineTo(hem[hem.length - 1].x, vh + 24);
      ctx.lineTo(outerX, vh + 24);
      ctx.closePath();
      ctx.clip();

      // Dasar beludru merah marun kerajaan lembut
      const baseGrad =
        side === -1
          ? ctx.createLinearGradient(0, 0, Math.max(80, maxX), 0)
          : ctx.createLinearGradient(vw, 0, Math.min(vw - 80, minX), 0);
      baseGrad.addColorStop(0, '#46091b');
      baseGrad.addColorStop(0.52, '#7b132b');
      baseGrad.addColorStop(0.88, '#9e1c38');
      baseGrad.addColorStop(1, '#b62845');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(-40, -20, vw + 80, vh + 44);

      // 10 lipatan beludru vertikal yang melengkung mengikuti profil ujung tirai
      const numPleats = 10;
      for (let pIdx = 0; pIdx < numPleats; pIdx++) {
        const t0 = pIdx / numPleats;
        const t1 = (pIdx + 1) / numPleats;
        const tMid = (t0 + t1) * 0.5;
        const ripple = Math.sin(holdSec * 2.6 + pIdx * 0.85 + (side === -1 ? 0 : 1.5)) * 0.006;

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const xFold = outerX + (hem[i].x - outerX) * clamp(t0 + ripple * Math.sin(u * Math.PI), 0, 1);
          if (i === 0) ctx.moveTo(xFold, -20);
          else ctx.lineTo(xFold, hem[i].y);
        }
        for (let i = steps; i >= 0; i--) {
          const u = i / steps;
          const xFold = outerX + (hem[i].x - outerX) * clamp(t1 + ripple * Math.sin(u * Math.PI), 0, 1);
          ctx.lineTo(xFold, i === 0 ? -20 : hem[i].y);
        }
        ctx.closePath();

        // Gradien lipatan 3D halus: lembah gelap -> puncak satin merah terang -> bayangan lembut
        const refHemX = hem[Math.floor(steps * 0.5)].x;
        const fx0 = outerX + (refHemX - outerX) * t0;
        const fx1 = outerX + (refHemX - outerX) * t1;
        const pleatGrad = ctx.createLinearGradient(fx0, 0, fx1, 0);
        const crestGlow = 0.25 + 0.55 * tMid;
        pleatGrad.addColorStop(0, 'rgba(38, 4, 16, 0.58)');
        pleatGrad.addColorStop(0.38, `rgba(202, 54, 84, ${(0.22 + crestGlow * 0.24).toFixed(3)})`);
        pleatGrad.addColorStop(0.66, `rgba(255, 198, 138, ${(0.05 + tMid * 0.1).toFixed(3)})`);
        pleatGrad.addColorStop(1, 'rgba(46, 6, 20, 0.52)');
        ctx.fillStyle = pleatGrad;
        ctx.fill();
      }

      // Pantulan cahaya emas lembut di bagian dalam tepi kain akibat Golden Steam Bloom
      if (bloomPulse > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const xBack = hem[i].x - dirIn * 115;
          if (i === 0) ctx.moveTo(xBack, -20);
          else ctx.lineTo(xBack, hem[i].y);
        }
        for (let i = steps; i >= 0; i--) {
          ctx.lineTo(hem[i].x + dirIn * 6, i === 0 ? -20 : hem[i].y);
        }
        ctx.closePath();
        const midRimX = hem[Math.floor(steps * 0.5)].x;
        const rimGrad = ctx.createLinearGradient(midRimX - dirIn * 115, 0, midRimX, 0);
        rimGrad.addColorStop(0, 'rgba(255, 200, 96, 0)');
        rimGrad.addColorStop(1, `rgba(255, 214, 118, ${(0.34 * bloomPulse).toFixed(3)})`);
        ctx.fillStyle = rimGrad;
        ctx.fill();
        ctx.restore();
      }

      // Bayangan vertikal halus di bawah pelmet atas
      const topShade = ctx.createLinearGradient(0, 0, 0, 74);
      topShade.addColorStop(0, 'rgba(20, 4, 14, 0.56)');
      topShade.addColorStop(1, 'rgba(20, 4, 14, 0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(-40, 0, vw + 80, 74);

      ctx.restore();

      // 2. Lis Pita Emas Kepang & Jahitan Halus sepanjang tepi melengkung tirai
      ctx.save();
      const buildHemPath = (offsetX = 0) => {
        ctx.beginPath();
        ctx.moveTo(hem[0].x + offsetX, -12);
        for (let i = 1; i < hem.length - 1; i++) {
          const xc = (hem[i].x + hem[i + 1].x) * 0.5 + offsetX;
          const yc = (hem[i].y + hem[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(hem[i].x + offsetX, hem[i].y, xc, yc);
        }
        const last = hem[hem.length - 1];
        ctx.lineTo(last.x + offsetX, vh + 12);
      };

      // Outline tinta hangat tipis agar kontras tetap jelas tanpa kaku
      buildHemPath(0);
      ctx.strokeStyle = 'rgba(43, 22, 62, 0.72)';
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Pita sutra emas metalik mengikuti lengkung tirai
      const trimGrad = ctx.createLinearGradient(0, 0, 0, vh);
      trimGrad.addColorStop(0, '#fff4b8');
      trimGrad.addColorStop(0.32, '#eab134');
      trimGrad.addColorStop(0.55, '#fff8d4');
      trimGrad.addColorStop(0.82, '#df9922');
      trimGrad.addColorStop(1, '#fff1b0');
      buildHemPath(0);
      ctx.strokeStyle = trimGrad;
      ctx.lineWidth = 7.5;
      ctx.stroke();

      // Garis jahitan benang emas berkilau agak masuk ke dalam kain
      buildHemPath(-dirIn * 11);
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(255, 232, 152, 0.55)';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.setLineDash([]);

      // Bandul tali emas teater yang mengayun lembut ketika tirai tersingkap (tie-back charm!)
      if (openP > 0.02 && openP < 0.96) {
        const tieU = 0.54;
        const idx = clamp(Math.round(tieU * steps), 0, hem.length - 1);
        const anchorX = hem[idx].x;
        const anchorY = hem[idx].y;
        const swing =
          Math.sin(openP * Math.PI) * side * 0.42 +
          Math.sin(holdSec * 8.2 + side) * 0.14;
        const fadeTie = Math.sin(clamp(openP / 0.95, 0, 1) * Math.PI);
        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.rotate(swing);
        ctx.globalAlpha = clamp(fadeTie * 1.35, 0, 1);

        // Tali pengikat
        ctx.fillStyle = '#ffcf56';
        ctx.strokeStyle = '#2b163e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rumbai gantung
        const tasselGrad = ctx.createLinearGradient(0, 5, 0, 34);
        tasselGrad.addColorStop(0, '#ffe896');
        tasselGrad.addColorStop(1, '#d88b18');
        ctx.beginPath();
        ctx.moveTo(-3, 5);
        ctx.quadraticCurveTo(-7, 24, -8, 34);
        ctx.lineTo(8, 34);
        ctx.quadraticCurveTo(7, 24, 3, 5);
        ctx.closePath();
        ctx.fillStyle = tasselGrad;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    const drawTopValance = (closeP: number, openP: number, holdSec: number) => {
      const drop = easeOutCubic(closeP);
      const lift = openP > 0 ? easeInOutQuart(openP) : 0;
      const valanceY = -74 * (1 - drop) - 82 * lift;
      if (valanceY <= -76) return;

      const swags = 10;
      const swagW = (vw + 32) / swags;
      const startX = -16;

      ctx.save();
      ctx.translate(0, valanceY);

      ctx.beginPath();
      ctx.moveTo(startX, -24);
      ctx.lineTo(vw + 16, -24);
      ctx.lineTo(vw + 16, 26);
      for (let i = swags - 1; i >= 0; i--) {
        const x1 = startX + (i + 1) * swagW;
        const x0 = startX + i * swagW;
        const xm = (x0 + x1) * 0.5;
        const sway = Math.sin(holdSec * 2.5 + i * 0.9) * 2.5;
        const depth = 46 + (i % 2 === 0 ? 5 : 0) + sway;
        ctx.quadraticCurveTo(xm, depth, x0, 26);
      }
      ctx.closePath();

      const valGrad = ctx.createLinearGradient(0, 0, 0, 52);
      valGrad.addColorStop(0, '#5a0c20');
      valGrad.addColorStop(0.65, '#9d1b37');
      valGrad.addColorStop(1, '#711026');
      ctx.fillStyle = valGrad;
      ctx.fill();

      // Lipatan radial halus per lengkungan pelmet
      for (let i = 0; i < swags; i++) {
        const x0 = startX + i * swagW;
        const xm = x0 + swagW * 0.5;
        const sway = Math.sin(holdSec * 2.5 + i * 0.9) * 2.5;
        const swG = ctx.createRadialGradient(xm, 6, 4, xm, 22, swagW * 0.55);
        swG.addColorStop(0, 'rgba(255, 198, 130, 0.16)');
        swG.addColorStop(1, 'rgba(34, 4, 14, 0.34)');
        ctx.fillStyle = swG;
        ctx.beginPath();
        ctx.moveTo(x0, 26);
        ctx.quadraticCurveTo(xm, 46 + (i % 2 === 0 ? 5 : 0) + sway, x0 + swagW, 26);
        ctx.lineTo(x0 + swagW, 0);
        ctx.lineTo(x0, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Garis lis emas tepi bawah pelmet + rumbai halus
      ctx.beginPath();
      for (let i = 0; i < swags; i++) {
        const x0 = startX + i * swagW;
        const xm = x0 + swagW * 0.5;
        const sway = Math.sin(holdSec * 2.5 + i * 0.9) * 2.5;
        const depth = 46 + (i % 2 === 0 ? 5 : 0) + sway;
        if (i === 0) ctx.moveTo(x0, 26);
        ctx.quadraticCurveTo(xm, depth, x0 + swagW, 26);
      }
      ctx.strokeStyle = '#ffcf56';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      ctx.strokeStyle = '#2b163e';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    };

    const drawSteamAndRibbons = (
      bloomIn: number,
      bloomFade: number,
      openP: number,
      holdSec: number,
    ) => {
      const bloomPower = bloomIn * bloomFade;
      if (bloomPower <= 0.005) return;

      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const minDim = Math.min(vw, vh);

      // 1. Halo Golden Bloom Utama (cahaya hangat aditif memekar dari pusat)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const expandR =
        minDim *
        (0.28 + 0.34 * bloomIn + 0.28 * easeOutCubic(openP)) *
        (1 + 0.055 * Math.sin(holdSec * 4.2));
      const haloGrad = ctx.createRadialGradient(cx, cy, expandR * 0.04, cx, cy, expandR);
      haloGrad.addColorStop(0, `rgba(255, 248, 214, ${(0.56 * bloomPower).toFixed(3)})`);
      haloGrad.addColorStop(0.28, `rgba(255, 212, 108, ${(0.42 * bloomPower).toFixed(3)})`);
      haloGrad.addColorStop(0.62, `rgba(255, 166, 118, ${(0.18 * bloomPower).toFixed(3)})`);
      haloGrad.addColorStop(1, 'rgba(255, 146, 120, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, expandR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. 18 Awan Kabut Uap Berlapis Semi-Transparan (ZERO outline, melayang mengalir!)
      const mistAge = clamp((holdSec - (closeMs * 0.62) / 1000) / Math.max(0.4, (totalMs - closeMs * 0.62) / 1000), 0, 1.5);
      for (const cloud of clouds) {
        const swellOpen = 1 + 0.72 * easeInOutQuart(openP);
        const curAngle = cloud.angle + holdSec * cloud.swirlSpeed;
        const dist =
          minDim *
          cloud.radiusFrac *
          (0.32 + 0.85 * Math.min(1.2, bloomIn + mistAge * 0.35)) *
          swellOpen;
        const floatY =
          cloud.buoyancy * minDim * mistAge * (1 + openP * 0.6) +
          Math.sin(holdSec * 2.4 + cloud.phase) * 9;
        const px = cx + Math.cos(curAngle) * dist;
        const py = cy + Math.sin(curAngle) * dist * 0.78 + floatY;
        const r =
          minDim *
          cloud.baseSizeFrac *
          (0.55 + 0.55 * bloomIn + 0.42 * easeOutCubic(openP)) *
          (1 + 0.08 * Math.sin(holdSec * 3.1 + cloud.phase));

        if (cloud.tier === 0) {
          // Lapisan inti uap krem hangat
          const g = ctx.createRadialGradient(px, py, r * 0.06, px, py, r);
          g.addColorStop(0, `rgba(255, 250, 236, ${(0.42 * bloomPower).toFixed(3)})`);
          g.addColorStop(0.52, `rgba(255, 236, 198, ${(0.22 * bloomPower).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 224, 178, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (cloud.tier === 1) {
          // Lapisan kabut golden-amber bercahaya aditif
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(px, py, r * 0.05, px, py, r);
          g.addColorStop(0, `rgba(255, 228, 152, ${(0.26 * bloomPower).toFixed(3)})`);
          g.addColorStop(0.55, `rgba(255, 196, 112, ${(0.14 * bloomPower).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 176, 98, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Kabut luar champagne-rose halus agar menyatu mulus dengan tirai beludru
          const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
          g.addColorStop(0, `rgba(255, 220, 210, ${(0.22 * bloomPower).toFixed(3)})`);
          g.addColorStop(0.58, `rgba(246, 186, 182, ${(0.11 * bloomPower).toFixed(3)})`);
          g.addColorStop(1, 'rgba(246, 186, 182, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. 8 Pita Cahaya Sutra Mengalir (Flowing Silk Light-Ribbons)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const ribbonSegs = 20;

      for (const rib of ribbons) {
        const flowOffset = holdSec * rib.speed + rib.phase;
        const baseRadius =
          minDim * rib.radiusFrac * (0.65 + 0.55 * bloomIn + 0.48 * easeOutCubic(openP));
        const rgb =
          rib.tone === 'gold'
            ? '255, 216, 108'
            : rib.tone === 'cream'
              ? '255, 246, 220'
              : '255, 194, 186';

        // Gambar 2 sub-pass untuk inti tipis terang + halo lembut di sekelilingnya (ZERO shadowBlur)
        const arcPts: Array<{ x: number; y: number }> = [];
        for (let s = 0; s <= ribbonSegs; s++) {
          const t = s / ribbonSegs;
          const theta = rib.baseAngle + flowOffset * 0.72 + (t - 0.5) * rib.arcSpan;
          const rMod =
            baseRadius +
            Math.sin(t * Math.PI * 2 + flowOffset * 1.35) * rib.swellAmp +
            Math.cos(t * Math.PI + rib.phase) * (rib.swellAmp * 0.5);
          arcPts.push({
            x: cx + Math.cos(theta) * rMod * 1.18,
            y: cy + Math.sin(theta) * rMod * 0.86,
          });
        }

        for (let s = 0; s < ribbonSegs; s++) {
          const tMid = (s + 0.5) / ribbonSegs;
          const taper = Math.sin(tMid * Math.PI);
          const alpha = 0.44 * taper * bloomPower;
          if (alpha <= 0.01) continue;

          // Pita halo lembut
          ctx.beginPath();
          ctx.moveTo(arcPts[s].x, arcPts[s].y);
          ctx.lineTo(arcPts[s + 1].x, arcPts[s + 1].y);
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`;
          ctx.lineWidth = rib.width * (2.2 + taper * 1.4);
          ctx.stroke();

          // Pita inti sutra bercahaya
          ctx.beginPath();
          ctx.moveTo(arcPts[s].x, arcPts[s].y);
          ctx.lineTo(arcPts[s + 1].x, arcPts[s + 1].y);
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.92).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, rib.width * 0.72 * taper);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    const drawStardust = (bloomIn: number, openP: number, holdSec: number) => {
      // Sisa debu bintang tetap mengapung sebentar saat tirai terbuka membelah arena
      const dustFade = 1 - smoothstep(0.45, 1.0, openP);
      const dustPower = bloomIn * dustFade;
      if (dustPower <= 0.01) return;

      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const elapsedAfterBloom = Math.max(0, holdSec - (closeMs * 0.62) / 1000);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const m of motes) {
        const px =
          cx +
          m.offsetXFrac * vw +
          m.vx * elapsedAfterBloom * (1 + openP * 0.8) +
          Math.sin(holdSec * 3.1 + m.phase) * m.swirlAmp;
        const py =
          cy +
          m.offsetYFrac * vh +
          m.vy * elapsedAfterBloom * (1 + openP * 0.5) +
          Math.cos(holdSec * 2.5 + m.phase) * (m.swirlAmp * 0.55);

        const twinkle = 0.55 + 0.45 * Math.sin(holdSec * m.twinkleFreq + m.phase);
        const a = dustPower * twinkle;
        if (a <= 0.015) continue;

        const rgb =
          m.tint === 'gold'
            ? '255, 224, 118'
            : m.tint === 'cream'
              ? '255, 250, 234'
              : '255, 198, 166';

        // Halo lembut
        const glowR = m.size * (m.isStar ? 3.2 : 2.8);
        const dg = ctx.createRadialGradient(px, py, 0.2, px, py, glowR);
        dg.addColorStop(0, `rgba(${rgb}, ${(0.75 * a).toFixed(3)})`);
        dg.addColorStop(0.45, `rgba(${rgb}, ${(0.28 * a).toFixed(3)})`);
        dg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();

        if (m.isStar) {
          drawFourPointSparkle(
            ctx,
            px,
            py,
            m.size * 1.9,
            holdSec * 1.4 + m.phase,
            0.95 * a,
            `rgba(${rgb}, ${(0.95 * a).toFixed(3)})`,
          );
        } else {
          ctx.fillStyle = `rgba(255, 254, 246, ${(0.92 * a).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (!alive) return;
      const elapsedMs = now - startMs;
      const closeP = clamp(elapsedMs / Math.max(1, closeMs), 0, 1);
      const openP =
        elapsedMs <= holdMs
          ? 0
          : clamp((elapsedMs - holdMs) / Math.max(1, totalMs - holdMs), 0, 1);
      const bloomIn = smoothstep(0.62, 1.0, closeP);
      const bloomFade = 1 - smoothstep(0.18, 0.92, openP);
      const holdSec = elapsedMs * 0.001;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      // Layer 1: Soft Ambient Backdrop Veil (menyatukan transisi peta -> tirai)
      const veilAlpha = easeOutCubic(closeP) * (1 - smoothstep(0.0, 0.72, openP)) * 0.42;
      if (veilAlpha > 0.005) {
        const bgGrad = ctx.createRadialGradient(
          vw * 0.5,
          vh * 0.5,
          Math.min(vw, vh) * 0.1,
          vw * 0.5,
          vh * 0.5,
          Math.hypot(vw, vh) * 0.58,
        );
        bgGrad.addColorStop(0, `rgba(48, 18, 44, ${(veilAlpha * 0.8).toFixed(3)})`);
        bgGrad.addColorStop(1, `rgba(18, 8, 28, ${(veilAlpha * 1.15).toFixed(3)})`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, vw, vh);
      }

      // Layer 2: Tirai Beludru Kiri & Kanan Berombak + Pelmet Atas
      const bloomPulse = bloomIn * bloomFade;
      drawCurtainWing(-1, closeP, openP, holdSec, bloomPulse);
      drawCurtainWing(1, closeP, openP, holdSec, bloomPulse);
      drawTopValance(closeP, openP, holdSec);

      // Layer 3 & 4: Golden Steam Bloom, Awan Kabut Lembut & Pita Sutra Bercahaya
      drawSteamAndRibbons(bloomIn, bloomFade, openP, holdSec);

      // Layer 5: Debu Bintang & Sparkle 4-Titik Mengalir
      drawStardust(bloomIn, openP, holdSec);

      ctx.restore();

      if (elapsedMs < totalMs + 120) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Frame 0 sinkron agar tirai tidak berkedip telat
    tick(startMs);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [transitionId, closeMs, holdMs, totalMs]);

  return <canvas ref={canvasRef} className="steam-curtain-canvas" aria-hidden="true" />;
};
