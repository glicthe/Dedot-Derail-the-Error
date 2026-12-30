/**
 * Peta Dunia Papercraft 2.5D Layar Penuh: "Dedot: Derail the Error"
 *
 * Fitur utama sesuai desain:
 *  - Satu benua papercraft 2.5D luas & bebas sekat kotak (ZERO pulau mengapung, ZERO rel kusut!)
 *  - Titik awal ekspedisi di **Istana Mainan Dedot** (Teluk Selatan)
 *  - Kamera close-up bisa di-drag & scroll-zoom mulus + tombol lompat cepat antar wilayah
 *  - Tombol **Kabut Awan** (pop-in / pop-out) untuk menutupi stage yang belum terbuka
 *  - Kartu info stasiun TIDAK langsung muncul: hanya **pop-in** saat node diklik & **pop-out** saat ditutup
 *  - Kereta Ekspres Dedot diam di stasiun aktif (tidak loncat/memotong jalur), dan baru
 *    meluncur mulus MENGIKUTI REL saat pemain menekan "Berangkat ke Stasiun", lalu masuk
 *    transisi Tirai Uap Konduktor menuju layar Combat!
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine.ts';
import { gameFeel } from '../scene/GameFeel.ts';
import {
  DepartureState,
  MapCameraState,
  PapercraftMapRenderer,
} from '../scene/PapercraftMapRenderer.ts';
export { prewarmTiledWorldBoard } from '../scene/PapercraftMapRenderer.ts';
import { FLOOR_THEMES, getGuardianLore } from '../scene/ToyboxLore.ts';
import {
  BIOME_REGIONS,
  HOME_NODE_ID,
  WORLD_BIOME_PLAQUES,
  WORLD_H,
  WORLD_STATIONS,
  WORLD_W,
  evalSplineAtDistance,
  evalTrack,
  getExactTrainRoute,
} from '../scene/WorldMapData.ts';
import { getEffectiveCanvasDpr, getViewportMetrics } from '../utils/viewportScale.ts';
import type { MapNodeData, MapPayload } from '../types/game.ts';
import {
  IconAlchemyFlask,
  IconArrowGo,
  IconBiomeCanyon,
  IconBiomeCrystal,
  IconBiomeLagoon,
  IconBiomeMeadow,
  IconBiomeSnowMaple,
  IconCastle,
  IconCloseX,
  IconCrownRoyal,
  IconGoldCloud,
  IconHomeDoor,
  IconLocateDedot,
  IconRewindKey,
  IconSaveJournal,
  IconSparkleStar,
  IconStar,
  IconStatusCleared,
  IconStatusLocked,
  IconStatusReady,
  IconStatusSkipped,
  IconSteamTrain,
  IconStoryHeart,
  IconWorldMap,
  IconZoomMinus,
  IconZoomPlus,
  MapCompassRose,
} from './MapCraftIcons.tsx';
import { MathInline } from './MathNotation.tsx';
import { ChibiShowcaseCanvas } from './StageMedallion.tsx';
import { prewarmCombatAssets, scheduleIdle } from '../utils/preloader.ts';
import './map-island.css';

type TrainAwareMapRenderer = PapercraftMapRenderer & {
  getTrainWorldPos?: () => { x: number; y: number };
};

interface StageMapProps {
  map: MapPayload;
  configSummary: string;
  activeSaveLabel?: string | null;
  activeCombatTurn?: number | null;
  initialCloudFog?: boolean;
  onCloudFogChange?: (enabled: boolean) => void;
  onOpenSaveLoad?: () => void;
  onSelectNode: (nodeId: string, bossTitle?: string, moduleTag?: string) => void;
  onResumeCombat?: () => void;
  onResetRun: () => void;
  onOpenLab: () => void;
  onBackTitle: () => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function formatPopinModuleBadge(node: MapNodeData): string {
  const prefix = node.node_type.toUpperCase();
  const cleanedTag = node.module_tag
    .replace(new RegExp(`^${prefix}\\s*[·:\\-]?\\s*`, 'i'), '')
    .trim();
  return cleanedTag ? `${prefix} · ${cleanedTag}` : prefix;
}

const MINI_TRAIN_STARS = [
  { x: 18, y: 10, r: 1.35, phase: 0.4, speed: 2.3 },
  { x: 43, y: 8, r: 1.05, phase: 1.8, speed: 3.1 },
  { x: 69, y: 12, r: 1.45, phase: 2.9, speed: 2.0 },
  { x: 96, y: 8, r: 1.1, phase: 4.1, speed: 2.8 },
  { x: 118, y: 13, r: 1.35, phase: 5.2, speed: 2.5 },
  { x: 134, y: 9, r: 1.0, phase: 1.1, speed: 3.4 },
] as const;

interface MiniSmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

/**
 * Kapsul Miniatur Kereta Ekspres Dedot 148x40px untuk Dynamic Island:
 * - Langit senja-malam kerajaan dengan 6 bintang berkedip (TANPA garis gelombang terlihat)
 * - Lokomotif merah-emas + tender batu bara meluncur kiri -> kanan mengikuti gelombang sinus tak kasat mata
 *   dengan kemiringan turunan presisi atan2(dy, dx), terjepit aman di dalam y=[10..30]
 */
const DynamicIslandMiniTrain: React.FC = () => {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 148;
    const H = 40;
    const dpr = getEffectiveCanvasDpr(2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const cy = 22.5;
    const amp = 6.2;
    const freq = 0.044;
    const span = 184;
    const ink = '#2b163e';

    const puffs: MiniSmokePuff[] = [];
    let rafId = 0;
    let alive = true;
    let lastNow = performance.now();
    let elapsed = 0;
    let smokeAccum = 0;
    let prevLocoX = -999;

    const evalWaveY = (x: number, phase: number): number =>
      clamp(cy + Math.sin(x * freq + phase) * amp, 10, 30);

    const evalWaveAngle = (x: number, phase: number): number => {
      const dy = Math.cos(x * freq + phase) * amp * freq;
      return Math.atan2(dy, 1);
    };

    const drawMiniWheel = (
      c: CanvasRenderingContext2D,
      wx: number,
      wy: number,
      r: number,
      angle: number,
    ) => {
      c.save();
      c.translate(wx, wy);
      c.fillStyle = '#d62440';
      c.strokeStyle = ink;
      c.lineWidth = 1.25;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.strokeStyle = '#ffcf56';
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(0, 0, Math.max(1.1, r - 0.8), 0, Math.PI * 2);
      c.stroke();

      c.rotate(angle);
      c.strokeStyle = '#fff0a8';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(-r + 0.9, 0);
      c.lineTo(r - 0.9, 0);
      c.moveTo(0, -r + 0.9);
      c.lineTo(0, r - 0.9);
      c.stroke();

      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(0, 0, 0.9, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const drawMiniTender = (c: CanvasRenderingContext2D, wheelAngle: number) => {
      // Coal mound heaped inside royal indigo tender
      c.fillStyle = '#241538';
      c.strokeStyle = ink;
      c.lineWidth = 1.15;
      c.beginPath();
      c.moveTo(-5.2, -5.2);
      c.quadraticCurveTo(-2.2, -8.3, 0.4, -7.2);
      c.quadraticCurveTo(3.2, -8.2, 5.2, -5.2);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny glowing coal embers
      c.fillStyle = '#ffb84d';
      c.beginPath();
      c.arc(-1.8, -6.2, 0.65, 0, Math.PI * 2);
      c.arc(1.9, -6.0, 0.55, 0, Math.PI * 2);
      c.fill();

      // Indigo tender chassis
      const bodyGrad = c.createLinearGradient(0, -6, 0, 1);
      bodyGrad.addColorStop(0, '#5a38a3');
      bodyGrad.addColorStop(1, '#2c1759');
      c.fillStyle = bodyGrad;
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.beginPath();
      c.roundRect(-6.0, -5.5, 12.0, 6.1, 1.5);
      c.fill();
      c.stroke();

      // Gleaming gold belt stripe
      c.fillStyle = '#ffcf56';
      c.fillRect(-5.0, -3.2, 10.0, 1.3);

      // 2 brass tender wheels
      drawMiniWheel(c, -3.2, 1.4, 2.0, wheelAngle);
      drawMiniWheel(c, 3.2, 1.4, 2.0, wheelAngle);
    };

    const drawMiniLoco = (c: CanvasRenderingContext2D, wheelAngle: number, t: number) => {
      // Warm yellow headlamp light cone fanning forward
      const beam = c.createLinearGradient(11.5, -5.0, 32, -3.5);
      beam.addColorStop(0, 'rgba(255, 246, 178, 0.62)');
      beam.addColorStop(0.55, 'rgba(255, 224, 114, 0.22)');
      beam.addColorStop(1, 'rgba(255, 224, 114, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(11.2, -6.0);
      c.lineTo(31.5, -11.5);
      c.lineTo(31.5, 2.8);
      c.lineTo(11.2, -3.4);
      c.closePath();
      c.fill();

      // Crimson-and-gold cowcatcher at front prow
      c.fillStyle = '#ffcf56';
      c.strokeStyle = ink;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(9.8, -2.5);
      c.lineTo(14.0, 1.4);
      c.lineTo(9.8, 1.4);
      c.closePath();
      c.fill();
      c.stroke();

      // Dark iron running board frame
      c.fillStyle = '#332547';
      c.strokeStyle = ink;
      c.lineWidth = 1.25;
      c.beginPath();
      c.roundRect(-8.8, -2.1, 19.6, 2.5, 0.9);
      c.fill();
      c.stroke();

      // Crimson lacquered boiler barrel
      const boilerGrad = c.createLinearGradient(0, -8.5, 0, -1.6);
      boilerGrad.addColorStop(0, '#ff7d90');
      boilerGrad.addColorStop(0.42, '#eb324e');
      boilerGrad.addColorStop(1, '#94142b');
      c.fillStyle = boilerGrad;
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.beginPath();
      c.roundRect(-1.5, -8.1, 10.4, 6.4, 1.8);
      c.fill();
      c.stroke();

      // Glossy top streak & 2 brass boiler rings
      c.fillStyle = 'rgba(255, 232, 238, 0.45)';
      c.fillRect(-0.4, -7.2, 7.6, 1.1);
      c.fillStyle = '#ffcf56';
      c.fillRect(1.2, -7.8, 1.2, 5.8);
      c.fillRect(4.8, -7.8, 1.2, 5.8);

      // Brass steam dome atop boiler
      c.fillStyle = '#ffd252';
      c.strokeStyle = ink;
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(2.8, -8.1, 2.0, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();

      // Dark smokebox front cap + flared smokestack with golden crown rim
      c.fillStyle = '#291c3d';
      c.strokeStyle = ink;
      c.lineWidth = 1.25;
      c.beginPath();
      c.roundRect(7.4, -8.2, 3.6, 6.5, [1, 2, 2, 1]);
      c.fill();
      c.stroke();

      // Smokestack
      c.fillStyle = '#3a2b54';
      c.strokeStyle = ink;
      c.lineWidth = 1.15;
      c.beginPath();
      c.moveTo(7.8, -7.8);
      c.lineTo(6.9, -11.3);
      c.lineTo(10.7, -11.3);
      c.lineTo(9.8, -7.8);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.roundRect(6.5, -12.0, 4.6, 1.4, 0.6);
      c.fill();
      c.stroke();

      // Glowing yellow brass headlamp
      c.fillStyle = '#fff9be';
      c.strokeStyle = ink;
      c.lineWidth = 1.05;
      c.beginPath();
      c.arc(11.1, -5.2, 1.55 + Math.sin(t * 9) * 0.12, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Carved walnut engineer cab + warm glowing window + scalloped crimson roof
      c.fillStyle = '#a85d28';
      c.strokeStyle = ink;
      c.lineWidth = 1.25;
      c.beginPath();
      c.roundRect(-8.8, -10.5, 7.6, 8.7, 1.2);
      c.fill();
      c.stroke();

      // Glowing golden cab window
      c.fillStyle = '#ffe678';
      c.strokeStyle = ink;
      c.lineWidth = 1.0;
      c.beginPath();
      c.roundRect(-7.2, -9.0, 4.4, 4.0, [1.8, 1.8, 0.6, 0.6]);
      c.fill();
      c.stroke();

      // Crimson cab roof overhang
      c.fillStyle = '#d62440';
      c.strokeStyle = ink;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-9.9, -10.0);
      c.quadraticCurveTo(-5.0, -12.8, -0.2, -10.0);
      c.closePath();
      c.fill();
      c.stroke();

      // 3 spinning driving wheels + reciprocating miniature brass piston side rod
      drawMiniWheel(c, -6.0, 1.4, 2.35, wheelAngle);
      drawMiniWheel(c, 0.6, 1.6, 2.15, wheelAngle);
      drawMiniWheel(c, 6.6, 1.6, 2.15, wheelAngle);

      const px = Math.cos(wheelAngle) * 1.1;
      const py = Math.sin(wheelAngle) * 1.1;
      c.strokeStyle = ink;
      c.lineWidth = 2.1;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-6.0 + px, 1.4 + py);
      c.lineTo(6.6 + px, 1.6 + py);
      c.stroke();

      c.strokeStyle = '#ffdf75';
      c.lineWidth = 1.05;
      c.beginPath();
      c.moveTo(-6.0 + px, 1.4 + py);
      c.lineTo(6.6 + px, 1.6 + py);
      c.stroke();
    };

    const renderFrame = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const reduced = gameFeel.getSettings().reduceMotion;
      elapsed += reduced ? dt * 0.25 : dt;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Dreamy royal night-twilight sky gradient (ZERO visible sine curve!)
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#160b34');
      sky.addColorStop(0.54, '#2d1a60');
      sky.addColorStop(0.86, '#4f2f87');
      sky.addColorStop(1, '#6f4299');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Subtle warm twilight horizon glow
      const duskGlow = ctx.createRadialGradient(W * 0.52, H + 4, 4, W * 0.52, H + 4, 78);
      duskGlow.addColorStop(0, 'rgba(255, 208, 126, 0.24)');
      duskGlow.addColorStop(1, 'rgba(255, 208, 126, 0)');
      ctx.fillStyle = duskGlow;
      ctx.fillRect(0, 0, W, H);

      // 2. Six tiny twinkling stars
      for (const s of MINI_TRAIN_STARS) {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.fillStyle = `rgba(255, 245, 198, ${(tw * 0.95).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * (0.75 + tw * 0.35), 0, Math.PI * 2);
        ctx.fill();

        if (tw > 0.72) {
          ctx.strokeStyle = `rgba(255, 240, 178, ${((tw - 0.5) * 0.9).toFixed(2)})`;
          ctx.lineWidth = 0.7;
          const arm = s.r * 2.1;
          ctx.beginPath();
          ctx.moveTo(-arm, 0);
          ctx.lineTo(arm, 0);
          ctx.moveTo(0, -arm);
          ctx.lineTo(0, arm);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Invisible sine-wave position & exact derivative tangent angle (seamless wrap: ALWAYS visible!)
      const phase = elapsed * 0.75;
      const baseLocoX = reduced ? 78 : ((elapsed * 30) % span) - 10;
      if (baseLocoX < prevLocoX - 40) {
        puffs.length = 0;
      }
      prevLocoX = baseLocoX;

      const wheelAngle = elapsed * 8.2;
      const tenderSpacing = 17.5;

      // Spawn miniature smoke puffs from active visible smokestack mouth (local +8.8, -12.0)
      smokeAccum += dt;
      if (!reduced && smokeAccum >= 0.16) {
        smokeAccum = 0;
        const primaryLocoX = baseLocoX > W + 4 ? baseLocoX - span : baseLocoX;
        const pY = evalWaveY(primaryLocoX, phase);
        const pA = evalWaveAngle(primaryLocoX, phase);
        const cosA = Math.cos(pA);
        const sinA = Math.sin(pA);
        const sx = primaryLocoX + 8.8 * cosA - -12.0 * sinA;
        const sy = clamp(pY + 8.8 * sinA + -12.0 * cosA, 5, 30);
        if (sx > -4 && sx < W + 4) {
          puffs.push({
            x: sx,
            y: sy,
            vx: -11 - Math.random() * 5,
            vy: -4.5 - Math.random() * 3.5,
            r: 1.6 + Math.random() * 0.8,
            age: 0,
            life: 0.75 + Math.random() * 0.35,
          });
          if (puffs.length > 9) puffs.shift();
        }
      }

      // Update & draw miniature cream-white smoke puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        if (p.age >= p.life) {
          puffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y = Math.max(4.2, p.y + p.vy * dt);
        const k = p.age / p.life;
        const alpha = (1 - k) * 0.72;
        ctx.fillStyle = `rgba(255, 250, 236, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + k * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Seamless wrapped draw so as tender exits right, cowcatcher enters left (ZERO empty sky!)
      const drawOffsets = reduced ? [0] : [0, -span];
      for (const offset of drawOffsets) {
        const lx = baseLocoX + offset;
        if (lx + 34 < 0 || lx - 30 > W) continue;
        const ly = evalWaveY(lx, phase);
        const la = evalWaveAngle(lx, phase);

        const tx = lx - Math.cos(la) * tenderSpacing;
        const ty = evalWaveY(tx, phase);
        const ta = evalWaveAngle(tx, phase);

        // Articulated coupling drawbar between tender & locomotive
        const tenderHitchX = tx + Math.cos(ta) * 5.6;
        const tenderHitchY = ty + Math.sin(ta) * 5.6 - 1.2;
        const locoHitchX = lx - Math.cos(la) * 8.2;
        const locoHitchY = ly - Math.sin(la) * 8.2 - 1.2;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tenderHitchX, tenderHitchY);
        ctx.lineTo(locoHitchX, locoHitchY);
        ctx.stroke();
        ctx.strokeStyle = '#ffcf56';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(tenderHitchX, tenderHitchY);
        ctx.lineTo(locoHitchX, locoHitchY);
        ctx.stroke();

        // Tender Car
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ta);
        drawMiniTender(ctx, wheelAngle);
        ctx.restore();

        // Steam Locomotive
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(la);
        drawMiniLoco(ctx, wheelAngle, elapsed);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    renderFrame(performance.now());
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="island-mini-train-capsule" aria-hidden="true">
      <canvas ref={miniCanvasRef} className="island-mini-train-canvas" />
    </div>
  );
};

export const StageMap: React.FC<StageMapProps> = ({
  map,
  configSummary,
  activeSaveLabel,
  activeCombatTurn = null,
  initialCloudFog = true,
  onCloudFogChange,
  onOpenSaveLoad,
  onSelectNode,
  onResumeCombat,
  onResetRun,
  onOpenLab,
  onBackTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PapercraftMapRenderer | null>(null);

  const activeStageNum = useMemo(() => {
    const maxSel = map.nodes.reduce(
      (mx, n) => (n.selectable ? Math.max(mx, n.stage) : mx),
      0,
    );
    return maxSel || (map.is_run_victory ? 5 : 1);
  }, [map.nodes, map.is_run_victory]);
  const parkedStationId = map.last_cleared_node_id ?? HOME_NODE_ID;

  const activeCombatNode = useMemo(
    () =>
      map.active_node_id && !map.is_run_victory
        ? map.nodes.find((n) => n.node_id === map.active_node_id) ?? null
        : null,
    [map.active_node_id, map.is_run_victory, map.nodes],
  );
  const activeCombatLore = useMemo(
    () => (activeCombatNode ? getGuardianLore(activeCombatNode.enemy_id) : null),
    [activeCombatNode],
  );

  const dedotLocationLabel = useMemo(() => {
    if (activeCombatLore) {
      return activeCombatLore.codename;
    }
    if (!map.last_cleared_node_id || map.last_cleared_node_id === HOME_NODE_ID) {
      return 'Istana Agung';
    }
    const parkedNode = map.nodes.find((n) => n.node_id === map.last_cleared_node_id);
    if (!parkedNode) return 'Istana Agung';
    return getGuardianLore(parkedNode.enemy_id).codename;
  }, [activeCombatLore, map.last_cleared_node_id, map.nodes]);

  // Mode Kabut Awan (default ON agar stage belum terbuka tertutup awan papercraft)
  const [cloudFog, setCloudFog] = useState<boolean>(initialCloudFog);
  useEffect(() => {
    setCloudFog(initialCloudFog);
  }, [initialCloudFog]);

  // Info Card hanya pop-in saat pemain mengklik node
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [cardClosing, setCardClosing] = useState(false);
  const [showMapResetConfirm, setShowMapResetConfirm] = useState(false);
  const [showCampaignVictoryModal, setShowCampaignVictoryModal] = useState(false);
  const [trophyModalClosing, setTrophyModalClosing] = useState(false);
  const [trophyNotifSeen, setTrophyNotifSeen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredRegionStage, setHoveredRegionStage] = useState<number | null>(null);
  const [departingInfo, setDepartingInfo] = useState<{
    destination: string;
    regionName: string;
  } | null>(null);
  const [dedotOffscreen, setDedotOffscreen] = useState(false);
  const dedotOffscreenRef = useRef(false);
  const [compassNeedleDeg, setCompassNeedleDeg] = useState(0);
  const compassNeedleDegRef = useRef(0);

  useEffect(() => {
    if (!map.is_run_victory) {
      setShowCampaignVictoryModal(false);
      setTrophyModalClosing(false);
      setTrophyNotifSeen(false);
    }
  }, [map.is_run_victory]);

  const openCampaignTrophyModal = useCallback(() => {
    soundEngine.playHintNudge();
    setTrophyNotifSeen(true);
    setTrophyModalClosing(false);
    setInspectedId(null);
    setCardClosing(false);
    setShowCampaignVictoryModal(true);
  }, []);

  const closeCampaignTrophyModal = useCallback(() => {
    if (!showCampaignVictoryModal || trophyModalClosing) return;
    soundEngine.playClick();
    setTrophyModalClosing(true);
    window.setTimeout(() => {
      setShowCampaignVictoryModal(false);
      setTrophyModalClosing(false);
    }, 220);
  }, [showCampaignVictoryModal, trophyModalClosing]);

  // Smooth camera refs (target + live damped state)
  const initCam = useMemo<MapCameraState>(() => {
    const focusNodeId = map.active_node_id ?? parkedStationId;
    const anchor = WORLD_STATIONS[focusNodeId] ?? WORLD_STATIONS[HOME_NODE_ID];
    return {
      x: anchor.x + 28,
      y: clamp(anchor.y - (map.active_node_id ? 30 : 140), 220, WORLD_H - 180),
      zoom: 1.0,
    };
  }, [map.active_node_id, parkedStationId]);

  const [zoomReadout, setZoomReadout] = useState(() => Math.round(initCam.zoom * 100));

  const camRef = useRef<MapCameraState>({ ...initCam });
  const targetCamRef = useRef<MapCameraState>({ ...initCam });
  const pointerNormRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, camStartX: 0, camStartY: 0 });

  const departureRef = useRef<{
    state: DepartureState;
    startMs: number;
    durationMs: number;
    bossName: string;
    moduleTag: string;
    finished: boolean;
  } | null>(null);

  const stateRef = useRef({
    map,
    inspectedId,
    hoveredId,
    hoveredRegionStage,
    cloudFog,
    onSelectNode,
    onResumeCombat,
  });
  stateRef.current = {
    map,
    inspectedId,
    hoveredId,
    hoveredRegionStage,
    cloudFog,
    onSelectNode,
    onResumeCombat,
  };

  const closeCardSmooth = useCallback(() => {
    if (!stateRef.current.inspectedId) return;
    setCardClosing(true);
    window.setTimeout(() => {
      setInspectedId(null);
      setCardClosing(false);
    }, 200);
  }, []);

  const openCardSmooth = useCallback((id: string) => {
    setCardClosing(false);
    setInspectedId(id);
    const spec = WORLD_STATIONS[id];
    if (spec) {
      // Geser kamera halus agar node tampil lega sedikit ke kiri kartu pop-in!
      const z = Math.max(0.96, targetCamRef.current.zoom);
      targetCamRef.current = {
        x: clamp(spec.x + 140 / z, 260, WORLD_W - 260),
        y: clamp(spec.y - 28, 190, WORLD_H - 170),
        zoom: z,
      };
      setZoomReadout(Math.round(z * 100));
    }
  }, []);

  const focusRegion = useCallback((stage: number) => {
    const reg = BIOME_REGIONS.find((r) => r.stage === stage);
    if (!reg) return;
    const z = stage === 0 ? 1.06 : 0.98;
    targetCamRef.current = {
      x: reg.center.x,
      y: clamp(reg.center.y, 190, WORLD_H - 180),
      zoom: z,
    };
    setZoomReadout(Math.round(z * 100));
  }, []);

  const setZoomStep = useCallback((delta: number) => {
    const nextZ = clamp(targetCamRef.current.zoom + delta, 0.38, 1.45);
    targetCamRef.current = { ...targetCamRef.current, zoom: nextZ };
    setZoomReadout(Math.round(nextZ * 100));
  }, []);

  const resetOverview = useCallback(() => {
    targetCamRef.current = { x: WORLD_W * 0.5, y: WORLD_H * 0.475, zoom: 0.41 };
    setZoomReadout(41);
  }, []);

  /** Ambil koordinat dunia aktual Lokomotif Dedot (live dari renderer atau fallback persis di atas rel) */
  const getLiveTrainWorldPos = useCallback((): { x: number; y: number } => {
    const rendererPos = (rendererRef.current as TrainAwareMapRenderer | null)?.getTrainWorldPos?.();
    if (
      rendererPos &&
      Number.isFinite(rendererPos.x) &&
      Number.isFinite(rendererPos.y) &&
      (rendererPos.x !== 0 || rendererPos.y !== 0)
    ) {
      return rendererPos;
    }

    const dep = departureRef.current;
    if (dep && dep.state.route.length > 0) {
      const segs = dep.state.route;
      const scaled = Math.min(0.9999, Math.max(0, dep.state.progress)) * segs.length;
      const segIdx = Math.min(segs.length - 1, Math.floor(scaled));
      const pose = evalTrack(segs[segIdx], scaled - segIdx);
      return { x: pose.x, y: pose.y };
    }

    const curMap = stateRef.current.map;
    const parkedId = curMap.last_cleared_node_id ?? HOME_NODE_ID;
    if (curMap.active_node_id) {
      const activeRoute = getExactTrainRoute(parkedId, curMap.active_node_id);
      if (activeRoute.length > 0) {
        const tr = activeRoute[activeRoute.length - 1];
        const pose = evalSplineAtDistance(tr.samples, tr.totalLength, Math.max(52, tr.totalLength - 112));
        return { x: pose.x, y: pose.y };
      }
      const aSpec = WORLD_STATIONS[curMap.active_node_id] ?? WORLD_STATIONS[HOME_NODE_ID];
      return { x: aSpec.x - 74, y: aSpec.y + 16 };
    }
    const firstReachable = curMap.nodes.find((n) => n.selectable);
    const parkRoute = firstReachable
      ? getExactTrainRoute(parkedId, firstReachable.node_id)
      : [];
    if (parkRoute.length > 0) {
      const tr = parkRoute[0];
      const restDist = Math.min(tr.totalLength * 0.2, 74);
      const pose = evalSplineAtDistance(tr.samples, tr.totalLength, restDist);
      return { x: pose.x, y: pose.y };
    }

    const pSpec = WORLD_STATIONS[parkedId] ?? WORLD_STATIONS[HOME_NODE_ID];
    return { x: pSpec.x + 84, y: pSpec.y - 22 };
  }, []);

  const focusParkedTrain = useCallback(
    (playSound = true) => {
      if (playSound) {
        soundEngine.playClick();
      }
      const pos = getLiveTrainWorldPos();
      targetCamRef.current = {
        x: clamp(pos.x, 220, WORLD_W - 220),
        y: clamp(pos.y, 170, WORLD_H - 160),
        zoom: 1.04,
      };
      setZoomReadout(104);
    },
    [getLiveTrainWorldPos],
  );

  // Idle-prewarm Combat chunks so entering any station has zero JS loading delay
  useEffect(() => {
    let cancelIdle: (() => void) | null = null;
    const tid = window.setTimeout(() => {
      cancelIdle = scheduleIdle(() => {
        void prewarmCombatAssets();
      }, 1200);
    }, 220);
    return () => {
      window.clearTimeout(tid);
      cancelIdle?.();
    };
  }, []);

  /** Mulai animasi keberangkatan Kereta Ekspres Dedot MENGIKUTI REL PERSIS (atau langsung lanjutkan jika sudah tiba di node aktif)! */
  const handleDepartToNode = useCallback(
    (node: MapNodeData) => {
      if (!node.selectable || departureRef.current) return;
      void prewarmCombatAssets();
      const lore = getGuardianLore(node.enemy_id);

      // Jika kereta sudah parkir di belakang node pertarungan yang sedang berlangsung, langsung lanjutkan tanpa mengulang animasi perjalanan!
      if (stateRef.current.map.active_node_id === node.node_id) {
        soundEngine.playClick();
        if (stateRef.current.onResumeCombat) {
          stateRef.current.onResumeCombat();
        } else {
          onSelectNode(node.node_id, lore.codename, node.module_tag);
        }
        return;
      }

      const route = getExactTrainRoute(parkedStationId, node.node_id);

      // Tutup kartu dengan pop-out halus sebelum kereta melaju!
      setCardClosing(true);
      window.setTimeout(() => {
        setInspectedId(null);
        setCardClosing(false);
      }, 170);

      soundEngine.playTrainWhistle();
      const destTheme = FLOOR_THEMES[node.stage] ?? FLOOR_THEMES[1];
      setDepartingInfo({ destination: lore.codename, regionName: destTheme.name });

      if (route.length === 0 || gameFeel.getSettings().reduceMotion) {
        onSelectNode(node.node_id, lore.codename, node.module_tag);
        return;
      }

      departureRef.current = {
        state: {
          fromId: parkedStationId,
          toId: node.node_id,
          route,
          progress: 0,
        },
        startMs: performance.now(),
        durationMs: route.length > 1 ? 1420 : 1120,
        bossName: lore.codename,
        moduleTag: node.module_tag,
        finished: false,
      };
    },
    [parkedStationId, onSelectNode],
  );

  // Convert viewport client coordinates -> world coordinates
  const clientToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const vp = getViewportMetrics();
    const scaleX = rect.width > 0 ? vp.logicalWidth / rect.width : 1 / (vp.scale || 1);
    const scaleY = rect.height > 0 ? vp.logicalHeight / rect.height : 1 / (vp.scale || 1);
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;
    const cam = camRef.current;
    return {
      x: (sx - vp.logicalWidth * 0.5) / cam.zoom + cam.x,
      y: (sy - vp.logicalHeight * 0.5) / cam.zoom + cam.y,
    };
  }, []);

  // Hit-test station platforms (including Istana Mainan Dedot!)
  const hitTestStation = useCallback(
    (wx: number, wy: number): string | null => {
      const { map: m, cloudFog: fog } = stateRef.current;
      const frontStage =
        m.nodes.reduce((mx, n) => (n.selectable ? Math.max(mx, n.stage) : mx), 0) ||
        (m.is_run_victory ? 5 : 1);

      // Check Home Castle first (Istana Agung Dedot)
      const hs = WORLD_STATIONS[HOME_NODE_ID];
      if (Math.hypot(wx - hs.x, (wy - (hs.y - 46)) * 1.05) < 112) {
        return HOME_NODE_ID;
      }

      // Check all 11 boss stations: stasiun yang tertutup Kabut Awan 100% TIDAK BISA DIHOVER/DIKLIK!
      for (const node of m.nodes) {
        const sp = WORLD_STATIONS[node.node_id];
        if (!sp) continue;
        if (fog && node.stage > frontStage) {
          continue;
        }
        const hitR = node.node_type === 'boss' ? 86 : 68;
        if (Math.hypot(wx - sp.x, wy - (sp.y - 24)) < hitR) {
          return node.node_id;
        }
      }
      return null;
    },
    [],
  );

  // Hit-test 5 plakat wilayah bertema bioma di sisi kiri kanvas peta (tidak bisa diklik jika tertutup Kabut Awan!)
  const hitTestBiomePlaque = useCallback((wx: number, wy: number): number | null => {
    const { map: m, cloudFog: fog } = stateRef.current;
    const frontStage =
      m.nodes.reduce((mx, n) => (n.selectable ? Math.max(mx, n.stage) : mx), 0) ||
      (m.is_run_victory ? 5 : 1);
    for (const pl of WORLD_BIOME_PLAQUES) {
      if (fog && pl.stage > frontStage) continue;
      const hw = pl.w * 0.5 + 16;
      const hh = pl.h * 0.5 + 8;
      if (wx >= pl.x - hw && wx <= pl.x + hw + 18 && wy >= pl.y - hh && wy <= pl.y + hh) {
        return pl.stage;
      }
    }
    return null;
  }, []);

  // Main 60 FPS Canvas Render + Smooth Camera + On-Rail Train Departure Loop!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new PapercraftMapRenderer(ctx);
    }

    let rafId = 0;
    let alive = true;
    let lastTs = performance.now();
    let lastOffscreenCheckMs = 0;
    let elapsed = 0;
    const initVp = getViewportMetrics();
    let vw = initVp.logicalWidth;
    let vh = initVp.logicalHeight;
    let dpr = getEffectiveCanvasDpr(1.85);

    const resize = () => {
      const vp = getViewportMetrics();
      vw = vp.logicalWidth;
      vh = vp.logicalHeight;
      dpr = getEffectiveCanvasDpr(1.85);
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const reduced = gameFeel.getSettings().reduceMotion;
      elapsed += reduced ? dt * 0.2 : dt;

      // Update active on-rail train departure animation!
      const dep = departureRef.current;
      if (dep && !dep.finished) {
        const rawT = clamp((now - dep.startMs) / dep.durationMs, 0, 1);
        dep.state.progress = easeInOutCubic(rawT);

        // Camera smoothly tracks & zooms slightly closer to DEDOT EXPRESS as it cruises along the rails!
        const segs = dep.state.route;
        const scaled = Math.min(0.9999, dep.state.progress) * segs.length;
        const segIdx = Math.min(segs.length - 1, Math.floor(scaled));
        const pose = evalTrack(segs[segIdx], scaled - segIdx);
        targetCamRef.current = {
          x: clamp(pose.x, 240, WORLD_W - 240),
          y: clamp(pose.y - 20, 170, WORLD_H - 160),
          zoom: Math.max(1.16, targetCamRef.current.zoom),
        };

        if (rawT >= 1) {
          dep.finished = true;
          const targetId = dep.state.toId;
          const bossName = dep.bossName;
          const moduleTag = dep.moduleTag;
          window.setTimeout(() => {
            setDepartingInfo(null);
            departureRef.current = null;
            stateRef.current.onSelectNode(targetId, bossName, moduleTag);
          }, 120);
        }
      }

      // Smooth damped camera follow
      const cam = camRef.current;
      const tgt = targetCamRef.current;
      const k = Math.min(1, dt * 8.5);
      cam.x += (tgt.x - cam.x) * k;
      cam.y += (tgt.y - cam.y) * k;
      cam.zoom += (tgt.zoom - cam.zoom) * k;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rendererRef.current?.render(
        ctx,
        vw,
        vh,
        {
          map: stateRef.current.map,
          selectedId: stateRef.current.inspectedId,
          hoveredId: stateRef.current.hoveredId,
          hoveredRegionStage: stateRef.current.hoveredRegionStage,
          cloudFogEnabled: stateRef.current.cloudFog,
          departure: departureRef.current ? departureRef.current.state : null,
          camera: cam,
          pointerNormX: pointerNormRef.current.x,
          pointerNormY: pointerNormRef.current.y,
        },
        elapsed,
        dt,
      );
      ctx.restore();

      // Cek posisi layar Lokomotif Dedot & arah jarum kompas secara hemat (~6 Hz), nol re-render ekstra saat idle 60 FPS!
      if (now - lastOffscreenCheckMs >= 160) {
        lastOffscreenCheckMs = now;
        let nextOffscreen = false;
        let targetNeedleDeg = 0;
        if (!departureRef.current) {
          const trainPos = getLiveTrainWorldPos();
          const sx = vw * 0.5 + (trainPos.x - cam.x) * cam.zoom;
          const sy = vh * 0.5 + (trainPos.y - cam.y) * cam.zoom;
          nextOffscreen = sx < 76 || sx > vw - 76 || sy < 92 || sy > vh - 76;

          const dx = trainPos.x - cam.x;
          const dy = trainPos.y - cam.y;
          if (Math.hypot(dx, dy) > 220) {
            targetNeedleDeg = (Math.atan2(dx, -dy) * 180) / Math.PI;
          }
        }
        if (nextOffscreen !== dedotOffscreenRef.current) {
          dedotOffscreenRef.current = nextOffscreen;
          setDedotOffscreen(nextOffscreen);
        }
        const curNeedle = compassNeedleDegRef.current;
        const needleDelta = (((targetNeedleDeg - curNeedle) % 360) + 540) % 360 - 180;
        if (Math.abs(needleDelta) > 4) {
          const nextNeedle = Math.round((curNeedle + needleDelta) * 10) / 10;
          compassNeedleDegRef.current = nextNeedle;
          setCompassNeedleDeg(nextNeedle);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    // Render Frame 0 synchronously so map is instantaneously visible on mount!
    tick(performance.now());
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [getLiveTrainWorldPos]);

  // Pointer drag-pan, hover hit-test & click-to-pop-in
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (departureRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camStartX: targetCamRef.current.x,
      camStartY: targetCamRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerNormRef.current = {
      x: (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
      y: (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
    };

    if (dragRef.current.active) {
      const vpScale = getViewportMetrics().scale || 1;
      const dx = (e.clientX - dragRef.current.startX) / vpScale;
      const dy = (e.clientY - dragRef.current.startY) / vpScale;
      if (Math.hypot(dx, dy) > 5) {
        dragRef.current.moved = true;
      }
      const z = camRef.current.zoom;
      targetCamRef.current = {
        ...targetCamRef.current,
        x: clamp(dragRef.current.camStartX - dx / z, 180, WORLD_W - 180),
        y: clamp(dragRef.current.camStartY - dy / z, 140, WORLD_H - 140),
      };
      return;
    }

    if (departureRef.current) return;
    const wp = clientToWorld(e.clientX, e.clientY);
    const hit = hitTestStation(wp.x, wp.y);
    const hitRegion = hit ? null : hitTestBiomePlaque(wp.x, wp.y);
    if (hit !== stateRef.current.hoveredId) {
      setHoveredId(hit);
      if (hit) soundEngine.playSquishHover(hit === HOME_NODE_ID ? 0 : 2);
    }
    if (hitRegion !== stateRef.current.hoveredRegionStage) {
      setHoveredRegionStage(hitRegion);
      if (hitRegion !== null) soundEngine.playSquishHover(hitRegion % 4);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const wasDrag = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (wasDrag || departureRef.current) return;

    const wp = clientToWorld(e.clientX, e.clientY);
    const hit = hitTestStation(wp.x, wp.y);
    if (hit) {
      soundEngine.playClick();
      openCardSmooth(hit);
      return;
    }
    const regionHit = hitTestBiomePlaque(wp.x, wp.y);
    if (regionHit !== null) {
      soundEngine.playClick();
      closeCardSmooth();
      focusRegion(regionHit);
      return;
    }
    closeCardSmooth();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (departureRef.current) return;
    const factor = e.deltaY > 0 ? -0.1 : 0.1;
    setZoomStep(factor);
  };

  // Tutup modal konfirmasi / trofi / kartu inspeksi dengan tombol [Esc]
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showMapResetConfirm) {
        e.stopPropagation();
        setShowMapResetConfirm(false);
      } else if (showCampaignVictoryModal) {
        e.stopPropagation();
        closeCampaignTrophyModal();
      } else if (stateRef.current.inspectedId) {
        closeCardSmooth();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showMapResetConfirm, showCampaignVictoryModal, closeCampaignTrophyModal, closeCardSmooth]);

  // Resolve inspected node data (Home Castle OR one of the 11 Boss Stations!)
  const rawInspectedNode: MapNodeData | null =
    inspectedId && inspectedId !== HOME_NODE_ID
      ? map.nodes.find((n) => n.node_id === inspectedId) ?? null
      : null;
  const inspectedNode: MapNodeData | null =
    rawInspectedNode && !(cloudFog && rawInspectedNode.stage > activeStageNum)
      ? rawInspectedNode
      : null;
  const inspectedTheme = inspectedNode
    ? FLOOR_THEMES[inspectedNode.stage] ?? FLOOR_THEMES[1]
    : FLOOR_THEMES[1];
  const activeStageTheme = FLOOR_THEMES[activeStageNum] ?? FLOOR_THEMES[1];
  const inspectedLore = inspectedNode ? getGuardianLore(inspectedNode.enemy_id) : null;
  const hasActiveResume = Boolean(activeCombatNode && activeCombatLore);
  const showDistinctEnemyName = Boolean(
    inspectedNode &&
      inspectedLore &&
      inspectedNode.enemy.name &&
      inspectedNode.enemy.name
        .replace(/^(?:BOSS|ELITE)\s*[:·\-]\s*/i, '')
        .trim()
        .toLowerCase() !== inspectedLore.codename.trim().toLowerCase(),
  );
  const compactSavePip = activeSaveLabel
    ? activeSaveLabel.replace(/^Save\s*/i, 'S').trim()
    : null;

  return (
    <div className="papercraft-world-root">
      {/* =====================================================================
          KANVAS BENUA LUDORIA 2.5D LAYAR PENUH (DRAG PAN + SCROLL ZOOM!)
         ===================================================================== */}
      <canvas
        ref={canvasRef}
        className={`papercraft-world-canvas ${
          hoveredId || hoveredRegionStage !== null ? 'cursor-pointer' : 'cursor-grab'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
      />

      {/* =====================================================================
          COMPACT CENTERED DYNAMIC ISLAND HUD: PETA LUDORIA + MINI KERETA SINUS
         ===================================================================== */}
      <header className="world-floating-topbar ludoria-dynamic-island">
        <div className="ludoria-island-brand">
          <DynamicIslandMiniTrain />
          <h1 className="ludoria-island-title">Peta Ludoria</h1>
        </div>

        <span className="ludoria-island-divider" aria-hidden="true" />

        <div className="ludoria-island-actions">
          {/* 1. Kabut Awan Toggle: Fluffy Sky-Blue / Warm-Gold Stitched Cloud Charm */}
          <button
            type="button"
            className={`island-charm-btn island-btn-fog ${cloudFog ? 'is-on' : 'is-off'}`}
            onMouseEnter={() => soundEngine.playSquishHover(1)}
            onClick={() => {
              const next = !cloudFog;
              setCloudFog(next);
              if (next && rawInspectedNode && rawInspectedNode.stage > activeStageNum) {
                setInspectedId(null);
                setHoveredId(null);
              }
              onCloudFogChange?.(next);
              soundEngine.playCloudPoof(!next);
            }}
            title="Sembunyikan atau tampilkan wilayah Ludoria yang belum terbuka dengan Kabut Awan"
          >
            <span className="island-charm-icon" aria-hidden="true">
              <IconGoldCloud size={17} />
            </span>
            <span>Kabut</span>
            <span className="fog-state-pip">{cloudFog ? 'Nyala' : 'Mati'}</span>
          </button>

          {/* 2. Stability Stat (80/80): Ruby-Cream Enamel Heart Medallion */}
          <div
            className="island-stat-heart"
            title={`Stability Dedot · Konfigurasi aktif: ${configSummary}`}
          >
            <span className="island-heart-gem" aria-hidden="true">
              <IconStoryHeart size={15} />
            </span>
            <strong>
              {map.player_stability}/{map.max_stability}
            </strong>
          </div>

          {/* 3. Simpan: Emerald Stitched Leather Book-Tag + Gold Bookmark Ribbon */}
          {onOpenSaveLoad && (
            <button
              type="button"
              className="island-charm-btn island-btn-save"
              onMouseEnter={() => soundEngine.playSquishHover(2)}
              onClick={() => {
                soundEngine.playClick();
                onOpenSaveLoad();
              }}
              title={
                activeSaveLabel
                  ? `Simpan atau muat progres petualangan (Aktif: ${activeSaveLabel})`
                  : 'Simpan atau muat progres petualangan (Save 1 - Save 5)'
              }
            >
              <span className="island-charm-icon" aria-hidden="true">
                <IconSaveJournal size={16} />
              </span>
              <span>Simpan</span>
              {compactSavePip && <em className="island-save-slot-pip">{compactSavePip}</em>}
            </button>
          )}

          {/* 4. Lab: Cobalt-Teal Alchemy Vial + Glowing Cyan Glass Sheen */}
          <button
            type="button"
            className="island-charm-btn island-btn-lab"
            onMouseEnter={() => soundEngine.playSquishHover(3)}
            onClick={() => {
              soundEngine.playClick();
              onOpenLab();
            }}
            title="Buka Lab Parameter Numerik [L]"
          >
            <span className="island-charm-icon" aria-hidden="true">
              <IconAlchemyFlask size={16} />
            </span>
            <span>Lab</span>
          </button>

          {/* 5. Ulang: Warm Terracotta-Gold Clockwork Wind-Up Key (Confirm Modal!) */}
          <button
            type="button"
            className="island-charm-btn island-btn-reset"
            onMouseEnter={() => soundEngine.playSquishHover(4)}
            onClick={() => {
              soundEngine.playConfirmPrompt();
              setShowMapResetConfirm(true);
            }}
            title="Ulang ekspedisi Benua Ludoria dari awal"
          >
            <span className="island-charm-icon" aria-hidden="true">
              <IconRewindKey size={16} />
            </span>
            <span>Ulang</span>
          </button>

          {/* 6. Menu: Royal Indigo-Plum Storybook Door + Warm Lantern Glow */}
          <button
            type="button"
            className="island-charm-btn island-btn-menu"
            onMouseEnter={() => soundEngine.playSquishHover(0)}
            onClick={() => {
              soundEngine.playClick();
              onBackTitle();
            }}
            title="Kembali ke Menu Utama"
          >
            <span className="island-charm-icon" aria-hidden="true">
              <IconHomeDoor size={16} />
            </span>
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          NOTIFIKASI TROFI KEMENANGAN POJOK KANAN ATAS (KLIK UNTUK BUKA MODAL!)
         ===================================================================== */}
      {map.is_run_victory && (
        <button
          type="button"
          className={`map-trophy-notif-btn ${trophyNotifSeen ? 'is-seen' : 'is-unseen'}`}
          onMouseEnter={() => soundEngine.playSquishHover(2)}
          onClick={openCampaignTrophyModal}
          title="Buka Trofi Kemenangan Seluruh Benua Ludoria"
          aria-label="Ludoria Konvergen! Klik untuk lihat Trofi"
        >
          <span className="trophy-notif-halo" aria-hidden="true" />
          <span className="trophy-notif-medallion" aria-hidden="true">
            <IconCrownRoyal size={22} />
          </span>
          <span className="trophy-notif-copy">
            <span className="trophy-notif-eyebrow">LUDORIA KONVERGEN!</span>
            <span className="trophy-notif-sub">Klik untuk lihat Trofi</span>
          </span>
          {!trophyNotifSeen && <span className="trophy-notif-dot" aria-hidden="true" />}
        </button>
      )}

      {/* =====================================================================
          FLOATING ZOOM & CAMERA CONTROLS (POJOK KIRI BAWAH) + LEGENDA IKON
         ===================================================================== */}
      <div className="world-bottom-left-dock">
        <div className="world-zoom-cluster">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setZoomStep(-0.18);
            }}
            title="Perkecil"
            aria-label="Perkecil peta"
          >
            <IconZoomMinus size={15} />
          </button>
          <span className="zoom-readout">{zoomReadout}%</span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setZoomStep(0.18);
            }}
            title="Perbesar"
            aria-label="Perbesar peta"
          >
            <IconZoomPlus size={15} />
          </button>
          <button
            type="button"
            className="zoom-overview-btn"
            onClick={() => {
              soundEngine.playClick();
              resetOverview();
            }}
            title="Lihat Seluruh Benua Ludoria"
          >
            <IconWorldMap size={16} />
            <span>Peta Penuh</span>
          </button>
        </div>

        <div className="world-legend-pill">
          <span>
            <i className="leg-dot d-ready">
              <IconStatusReady size={11} />
            </i>
            Siap
          </span>
          <span>
            <i className="leg-dot d-skip">
              <IconStatusSkipped size={11} />
            </i>
            Beda Jalur
          </span>
          <span>
            <i className="leg-dot d-lock">
              <IconStatusLocked size={12} />
            </i>
            Terkunci
          </span>
          <span>
            <i className="leg-dot d-done">
              <IconStatusCleared size={12} />
            </i>
            Selesai
          </span>
        </div>
      </div>

      {/* =====================================================================
          POJOK KANAN BAWAH TETAP: KOMPAS BESAR 108px DI ATAS LANJUTKAN & LOKASI DEDOT
          (ROCK-SOLID: TIDAK PERNAH BERGESER SAAT KARTU INFO STASIUN DIBUKA!)
         ===================================================================== */}
      <div className="world-bottom-right-dock">
        <button
          type="button"
          className="world-compass-widget"
          onMouseEnter={() => soundEngine.playSquishHover(3)}
          onClick={() => {
            soundEngine.playClick();
            resetOverview();
          }}
          title="Kompas Penjelajah Ludoria: klik untuk melihat seluruh Benua Ludoria"
          aria-label="Kompas Peta: Reset Tampilan Seluruh Benua Ludoria"
        >
          <span className="world-compass-dial" aria-hidden="true">
            <MapCompassRose size={108} needleDeg={compassNeedleDeg} />
          </span>
          <span className="world-compass-tag">
            <b className="compass-tag-north">N</b>
            <span className="compass-tag-sep" aria-hidden="true">·</span>
            <span>Peta</span>
          </span>
        </button>

        {activeCombatNode && activeCombatLore && (
          <button
            type="button"
            className="world-resume-combat-fab"
            onMouseEnter={() => soundEngine.playSquishHover(1)}
            onClick={() => {
              soundEngine.playClick();
              if (onResumeCombat) {
                onResumeCombat();
              } else {
                onSelectNode(
                  activeCombatNode.node_id,
                  activeCombatLore.codename,
                  activeCombatNode.module_tag,
                );
              }
            }}
            title={`Langsung lanjutkan pertarungan melawan ${activeCombatLore.codename}`}
            aria-label={`Lanjutkan pertarungan melawan ${activeCombatLore.codename}`}
          >
            <span className="resume-combat-medallion" aria-hidden="true">
              <IconStatusReady size={20} />
            </span>
            <span className="find-dedot-copy">
              <strong>Lanjutkan</strong>
              <small>
                {activeCombatLore.codename}
                {activeCombatTurn ? ` · Giliran ${activeCombatTurn}` : ''}
              </small>
            </span>
            <span className="resume-combat-arrow" aria-hidden="true">
              <IconArrowGo size={16} />
            </span>
          </button>
        )}

        <button
          type="button"
          className={`world-find-dedot-fab ${dedotOffscreen ? 'is-offscreen' : ''}`}
          onMouseEnter={() => soundEngine.playSquishHover(0)}
          onClick={() => focusParkedTrain(true)}
          title={`Fokuskan kamera ke Kereta Ekspres Dedot (${dedotLocationLabel})`}
          aria-label={`Lokasi Dedot di ${dedotLocationLabel}`}
        >
          <span className="find-dedot-medallion" aria-hidden="true">
            <IconLocateDedot size={26} />
            {dedotOffscreen && <span className="find-dedot-beacon" />}
          </span>
          <span className="find-dedot-copy">
            <strong>Lokasi Dedot</strong>
            <small>{dedotLocationLabel}</small>
          </span>
        </button>
      </div>

      {/* Pita Marquee Keberangkatan Kereta Ekspres Dedot (Non-Clickable Velvet Ribbon) */}
      {departingInfo && (
        <div className="world-departure-toast" role="status" aria-live="polite">
          <span className="dep-wing dep-wing-left" aria-hidden="true" />
          <span className="dep-train-badge" aria-hidden="true">
            <span className="dep-steam-puffs">
              <i className="dep-steam-ring r1" />
              <i className="dep-steam-ring r2" />
              <i className="dep-steam-ring r3" />
            </span>
            <IconSteamTrain size={18} />
          </span>
          <div className="dep-copy">
            <span className="dep-eyebrow">KEBERANGKATAN EKSPRES</span>
            <strong className="dep-destination">
              Menuju {departingInfo.destination} · {departingInfo.regionName}
            </strong>
          </div>
          <span className="dep-rail-track" aria-hidden="true">
            <span className="dep-rail-shimmer" />
          </span>
          <span className="dep-wing dep-wing-right" aria-hidden="true" />
        </div>
      )}

      {/* =====================================================================
          KARTU INFO STASIUN POP-IN / POP-OUT DINAMIS (HANYA MUNCUL SAAT DIKLIK!)
         ===================================================================== */}
      {inspectedId === HOME_NODE_ID && (
        <aside
          className={`world-popin-card ${hasActiveResume ? 'has-resume-dock' : ''} ${
            cardClosing ? 'is-popping-out' : 'is-popping-in'
          }`}
        >
          <div className="popin-card-header" style={{ background: '#4b2d7d' }}>
            <span className="popin-header-title">
              <IconCastle size={16} />
              <span>MARKAS AWAL · BENUA LUDORIA</span>
            </span>
            <button type="button" className="popin-close-btn" onClick={closeCardSmooth} aria-label="Tutup">
              <IconCloseX size={13} />
            </button>
          </div>
          <div className="popin-card-body">
            <h3 className="showcase-boss-name">Istana Mainan Dedot</h3>
            <p className="showcase-academic-desc">
              Stasiun keberangkatan utama <strong>Kereta Ekspres Dedot</strong> di Teluk Selatan{' '}
              <strong>Benua Ludoria</strong>. Dari gerbang ini, Dedot memulai perjalanan menyusuri 5
              wilayah: <strong>Smaragdia</strong>, <strong>Heinos</strong>, <strong>Elponcho</strong>,{' '}
              <strong>Dalaguna Esteban</strong>, hingga puncak <strong>Bismuth</strong>!
            </p>
            <div className="home-summary-grid">
              <div className="home-stat-box">
                <span>Stability Dedot</span>
                <strong className="inline-icon-row">
                  <IconStoryHeart size={15} />
                  <span>
                    {map.player_stability}/{map.max_stability}
                  </span>
                </strong>
              </div>
              <div className="home-stat-box">
                <span>Wilayah Aktif</span>
                <strong>
                  W{activeStageNum} · {activeStageTheme.name}
                </strong>
              </div>
            </div>
            <div className="home-config-tag">Konfigurasi: {configSummary}</div>
          </div>
          <div className="showcase-action-footer">
            <button
              type="button"
              className="showcase-jump-cta"
              onClick={() => {
                soundEngine.playClick();
                const firstSel = map.nodes.find((n) => n.selectable);
                if (firstSel) openCardSmooth(firstSel.node_id);
                else focusRegion(activeStageNum);
              }}
            >
              <IconSteamTrain size={18} />
              <span>Lihat Stasiun Siap Ditempuh</span>
              <IconArrowGo size={15} />
            </button>
          </div>
        </aside>
      )}

      {inspectedNode && inspectedLore && (
        <aside
          className={`world-popin-card ${hasActiveResume ? 'has-resume-dock' : ''} ${
            cardClosing ? 'is-popping-out' : 'is-popping-in'
          }`}
          style={
            {
              '--floor-accent': inspectedTheme.accent,
              '--floor-badge-bg': inspectedTheme.badgeBg,
              '--floor-badge-txt': inspectedTheme.badgeText,
            } as React.CSSProperties
          }
        >
          <div className="popin-card-header" style={{ background: inspectedTheme.badgeBg }}>
            <span className="popin-header-title">
              <span>
                WILAYAH {inspectedNode.stage} · {inspectedTheme.name.toUpperCase()}
              </span>
              <span className="popin-header-stars" aria-label={`${inspectedTheme.stars} bintang`}>
                {Array.from({ length: inspectedTheme.stars }, (_, i) => (
                  <IconStar key={i} size={12} />
                ))}
              </span>
            </span>
            <button type="button" className="popin-close-btn" onClick={closeCardSmooth} aria-label="Tutup">
              <IconCloseX size={13} />
            </button>
          </div>

          <div className="showcase-portrait-frame">
            <ChibiShowcaseCanvas
              enemyId={inspectedNode.enemy_id}
              stage={inspectedNode.stage}
              cleared={inspectedNode.cleared}
              locked={!inspectedNode.selectable && !inspectedNode.cleared}
            />
            <span
              className={`showcase-status-pill st-${
                inspectedNode.cleared
                  ? 'done'
                  : inspectedNode.selectable
                    ? 'ready'
                    : inspectedNode.skipped
                      ? 'skipped'
                      : 'locked'
              }`}
            >
              {inspectedNode.cleared ? (
                <>
                  <IconStatusCleared size={12} />
                  <span>KONVERGEN</span>
                </>
              ) : inspectedNode.selectable ? (
                <>
                  <IconSparkleStar size={12} />
                  <span>SIAP DITEMPUH</span>
                </>
              ) : inspectedNode.skipped ? (
                <>
                  <IconStatusSkipped size={12} />
                  <span>BEDA JALUR REL</span>
                </>
              ) : (
                <>
                  <IconStatusLocked size={12} />
                  <span>BELUM TERBUKA</span>
                </>
              )}
            </span>
            <span className="showcase-diorama-caption">
              <IconSparkleStar size={12} />
              <span>{inspectedLore.dioramaTitle}</span>
            </span>
          </div>

          <div className="popin-card-body">
            <div className="showcase-module-row">
              <span className={`briefing-pill tag-${inspectedNode.node_type}`}>
                {formatPopinModuleBadge(inspectedNode)}
              </span>
              <span className="showcase-enemy-type">{inspectedNode.enemy.enemy_type}</span>
            </div>

            <h3 className="showcase-boss-name">{inspectedLore.codename}</h3>
            <div className="showcase-boss-epithet">
              {inspectedLore.epithet}
              {showDistinctEnemyName && (
                <>
                  {' '}
                  · <em>{inspectedNode.enemy.name}</em>
                </>
              )}
            </div>
            <blockquote className="showcase-quote">{inspectedLore.quote}</blockquote>

            <div className="showcase-formula-box">
              <span className="formula-label">MODEL NUMERIK</span>
              <code>
                <MathInline text={inspectedNode.enemy.formula_str} />
              </code>
              <small>Toleransi konvergensi ε = {inspectedNode.enemy.epsilon}</small>
            </div>

            {inspectedNode.skipped && (
              <div className="showcase-lock-toast">
                <IconStatusSkipped size={14} className="inline-note-icon" />
                <span>
                  Jalur rel dari stasiun Dedot saat ini tidak terhubung ke cabang ini; pilih stasiun
                  berlencana{' '}
                  <strong className="inline-badge-ref">
                    <IconStatusReady size={11} />
                    <span>Siap</span>
                  </strong>{' '}
                  di rute aktif!
                </span>
              </div>
            )}
          </div>

          <div className="showcase-action-footer">
            {inspectedNode.selectable ? (
              <button
                type="button"
                className="showcase-ticket-cta"
                onMouseEnter={() => soundEngine.playSquishHover(0)}
                onClick={() => handleDepartToNode(inspectedNode)}
              >
                <span className="cta-icon" aria-hidden="true">
                  <IconSteamTrain size={22} />
                </span>
                <span className="cta-copy">
                  <strong>
                    {map.active_node_id === inspectedNode.node_id
                      ? 'LANJUTKAN PERTARUNGAN!'
                      : 'BERANGKAT KE STASIUN!'}
                  </strong>
                  <small>
                    {map.active_node_id === inspectedNode.node_id
                      ? 'Kembali ke medan tempur aktif'
                      : 'Jalankan Kereta Ekspres Dedot'}
                  </small>
                </span>
                <span className="cta-go" aria-hidden="true">
                  <IconArrowGo size={16} />
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="showcase-jump-cta"
                onClick={() => {
                  soundEngine.playClick();
                  const nextSel = map.nodes.find((n) => n.selectable);
                  if (nextSel) openCardSmooth(nextSel.node_id);
                  else focusParkedTrain(false);
                }}
              >
                <IconSteamTrain size={18} />
                <span>
                  Fokus ke Stasiun Siap Ditempuh ({activeStageTheme.name})
                </span>
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Modal Trofi Kemenangan Benua Ludoria (Hanya muncul saat tombol Trofi kanan atas diklik!) */}
      {map.is_run_victory && showCampaignVictoryModal && (
        <div
          className={`modal-backdrop campaign-trophy-backdrop ${
            trophyModalClosing ? 'is-closing' : 'is-opening'
          }`}
          onClick={closeCampaignTrophyModal}
        >
          <div
            className={`campaign-trophy-modal ${
              trophyModalClosing ? 'is-closing' : 'is-opening'
            }`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-trophy-title"
          >
            <button
              type="button"
              className="campaign-trophy-close"
              onClick={closeCampaignTrophyModal}
              aria-label="Tutup trofi kemenangan"
              title="Tutup dan lanjut jelajahi Peta Ludoria"
            >
              <IconCloseX size={13} />
            </button>

            <div className="campaign-trophy-crest" aria-hidden="true">
              <span className="trophy-crest-spark s1">
                <IconSparkleStar size={14} />
              </span>
              <span className="trophy-crest-spark s2">
                <IconSparkleStar size={12} />
              </span>
              <span className="trophy-crest-medallion">
                <IconCrownRoyal size={42} />
              </span>
            </div>

            <div className="campaign-trophy-ribbon-wrap">
              <h2 id="campaign-trophy-title" className="campaign-trophy-ribbon">
                <IconSparkleStar size={14} />
                <span>SELURUH BENUA LUDORIA KONVERGEN!</span>
                <IconSparkleStar size={14} />
              </h2>
            </div>

            <p className="campaign-trophy-desc">
              <strong>Dedot</strong> berhasil menaklukkan <strong>Konduktor Astro-Pom</strong> di
              puncak <strong>Bismuth</strong> dan menenangkan seluruh 5 wilayah{' '}
              <strong>Benua Ludoria</strong> dengan presisi numerik sempurna!
            </p>

            <div
              className="campaign-region-crests"
              aria-label="Lima wilayah Benua Ludoria yang ditaklukkan"
            >
              <div className="region-crest-badge rc-w1">
                <span className="rc-icon-ring" aria-hidden="true">
                  <IconBiomeMeadow size={20} />
                  <i className="rc-check">
                    <IconStatusCleared size={10} />
                  </i>
                </span>
                <strong>Smaragdia</strong>
                <small>Wilayah 1</small>
              </div>
              <div className="region-crest-badge rc-w2">
                <span className="rc-icon-ring" aria-hidden="true">
                  <IconBiomeCanyon size={20} />
                  <i className="rc-check">
                    <IconStatusCleared size={10} />
                  </i>
                </span>
                <strong>Heinos</strong>
                <small>Wilayah 2</small>
              </div>
              <div className="region-crest-badge rc-w3">
                <span className="rc-icon-ring" aria-hidden="true">
                  <IconBiomeSnowMaple size={20} />
                  <i className="rc-check">
                    <IconStatusCleared size={10} />
                  </i>
                </span>
                <strong>Elponcho</strong>
                <small>Wilayah 3</small>
              </div>
              <div className="region-crest-badge rc-w4">
                <span className="rc-icon-ring" aria-hidden="true">
                  <IconBiomeLagoon size={20} />
                  <i className="rc-check">
                    <IconStatusCleared size={10} />
                  </i>
                </span>
                <strong>Dalaguna Esteban</strong>
                <small>Wilayah 4</small>
              </div>
              <div className="region-crest-badge rc-w5">
                <span className="rc-icon-ring" aria-hidden="true">
                  <IconBiomeCrystal size={20} />
                  <i className="rc-check">
                    <IconStatusCleared size={10} />
                  </i>
                </span>
                <strong>Bismuth</strong>
                <small>Wilayah 5</small>
              </div>
            </div>

            <div className="campaign-trophy-actions">
              <button
                type="button"
                className="showcase-ticket-cta campaign-trophy-restart-cta"
                onMouseEnter={() => soundEngine.playSquishHover(0)}
                onClick={() => {
                  soundEngine.playClick();
                  setShowCampaignVictoryModal(false);
                  setTrophyModalClosing(false);
                  onResetRun();
                }}
              >
                <span className="cta-icon" aria-hidden="true">
                  <IconSteamTrain size={22} />
                </span>
                <span className="cta-copy">
                  <strong>MULAI EKSPEDISI BARU</strong>
                  <small>Kembali ke Istana Mainan Dedot (Smaragdia)</small>
                </span>
                <span className="cta-go" aria-hidden="true">
                  <IconArrowGo size={16} />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Ulang Ekspedisi Ludoria (Item #3) */}
      {showMapResetConfirm && (
        <div
          className="modal-backdrop confirm-restart-backdrop"
          onClick={() => {
            soundEngine.playClick();
            setShowMapResetConfirm(false);
          }}
        >
          <div
            className="confirm-restart-modal pop-in-el"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-map-restart-title"
          >
            <button
              type="button"
              className="confirm-restart-close"
              onClick={() => {
                soundEngine.playClick();
                setShowMapResetConfirm(false);
              }}
              aria-label="Tutup konfirmasi"
            >
              <IconCloseX size={13} />
            </button>

            <div className="confirm-restart-medallion" aria-hidden="true">
              <IconRewindKey size={26} />
            </div>

            <span className="confirm-restart-eyebrow">KONFIRMASI EKSPEDISI</span>
            <h2 id="confirm-map-restart-title" className="confirm-restart-title">
              Ulang Ekspedisi Ludoria?
            </h2>
            <p className="confirm-restart-desc">
              Seluruh progres stasiun akan dikembalikan ke awal dan{' '}
              <strong>Kereta Ekspres Dedot</strong> akan kembali ke{' '}
              <strong>Istana Mainan Dedot (Smaragdia)</strong>. Yakin ingin memulai ulang?
            </p>

            <div className="confirm-restart-actions">
              <button
                type="button"
                className="confirm-btn-cancel"
                onClick={() => {
                  soundEngine.playClick();
                  setShowMapResetConfirm(false);
                }}
              >
                Batal
              </button>
              <button
                type="button"
                className="confirm-btn-accept"
                onClick={() => {
                  soundEngine.playClick();
                  setShowMapResetConfirm(false);
                  setInspectedId(null);
                  onResetRun();
                }}
              >
                <IconRewindKey size={16} />
                <span>Ya, Mulai Ulang!</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
