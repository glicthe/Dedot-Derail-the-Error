/**
 * Panggung Pratinjau Chibi Guardian Storybook Cerah
 * Menampilkan animasi penuh penjaga stasiun di dalam kartu inspeksi Peta Pulau Papercraft.
 */

import React, { useEffect, useRef } from 'react';
import { INK, drawCachedVolumetricCloud } from '../scene/MenuCraftTextures.ts';
import { drawChibiGuardian } from '../scene/MenuDioramaArt.ts';
import { FLOOR_THEMES } from '../scene/ToyboxLore.ts';
import { getEffectiveCanvasDpr } from '../utils/viewportScale.ts';

interface ChibiShowcaseCanvasProps {
  enemyId: string;
  stage: number;
  cleared: boolean;
  locked: boolean;
}

export const ChibiShowcaseCanvas: React.FC<ChibiShowcaseCanvasProps> = ({
  enemyId,
  stage,
  cleared,
  locked,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 310;
    const h = 178;
    const dpr = getEffectiveCanvasDpr(2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    let rafId = 0;
    let lastDraw = 0;
    const theme = FLOOR_THEMES[stage] ?? FLOOR_THEMES[1];

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (lastDraw !== 0 && now - lastDraw < 32) return;
      lastDraw = now;
      const t = now * 0.001;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Latar langit panggung dongeng cerah sesuai warna wilayah
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, theme.bgTop);
      bg.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sorotan hangat lembut di belakang Chibi Bos
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, 115);
      glow.addColorStop(0, 'rgba(255, 252, 224, 0.85)');
      glow.addColorStop(1, 'rgba(255, 252, 224, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Awan lembut di belakang panggung
      drawCachedVolumetricCloud(ctx, 48 + Math.sin(t * 0.5) * 6, 46, 0.34, 0.85, false);
      drawCachedVolumetricCloud(ctx, w - 46 - Math.sin(t * 0.45) * 6, 56, 0.38, 0.85, false);

      // Panggung kayu-kuningan melingkar tempat Chibi Bos berdiri
      const pedG = ctx.createLinearGradient(w * 0.5 - 78, h * 0.72, w * 0.5 + 78, h * 0.9);
      pedG.addColorStop(0, '#f2c166');
      pedG.addColorStop(0.55, '#c98034');
      pedG.addColorStop(1, '#854918');
      ctx.fillStyle = pedG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.82, 76, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5d1';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.785, 70, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bintang kecil berkilau lembut
      ctx.fillStyle = '#fff6b8';
      for (let i = 0; i < 6; i++) {
        const sx = 32 + ((i * 52) % (w - 64));
        const sy = 22 + ((i * 29) % 58) + Math.sin(t * 2.2 + i) * 3.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chibi Bos ukuran besar beranimasi penuh
      drawChibiGuardian(ctx, enemyId, w * 0.5, h * 0.52, 1.92, {
        time: t,
        hovered: !cleared && !locked,
        selected: true,
        cleared,
        locked,
        facing: 1,
      });

      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [enemyId, stage, cleared, locked]);

  return <canvas ref={ref} className="showcase-chibi-canvas" />;
};
