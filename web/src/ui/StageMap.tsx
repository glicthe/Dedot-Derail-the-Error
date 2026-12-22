/**
 * Peta Dunia Papercraft 2.5D Layar Penuh — "Dedot: Derail the Error"
 *
 * Fitur utama sesuai desain:
 *  - Satu benua papercraft 2.5D luas & bebas sekat kotak (ZERO pulau mengapung, ZERO rel kusut!)
 *  - Titik awal ekspedisi di **Istana Mainan Dedot** (Teluk Selatan)
 *  - Kamera close-up bisa di-drag & scroll-zoom mulus + tombol lompat cepat antar wilayah
 *  - Tombol **Kabut Awan** (pop-in / pop-out) untuk menutupi stage yang belum terbuka
 *  - Kartu info stasiun TIDAK langsung muncul — hanya **pop-in** saat node diklik & **pop-out** saat ditutup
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
import type { MapNodeData, MapPayload } from '../types/game.ts';
import {
  IconAlchemyFlask,
  IconArrowGo,
  IconCastle,
  IconCloseX,
  IconCompassRewind,
  IconGoldCloud,
  IconHomeDoor,
  IconLocateDedot,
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
import { ChibiShowcaseCanvas } from './StageMedallion.tsx';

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

  const activeStageNum = useMemo(
    () => map.nodes.find((n) => n.selectable)?.stage ?? (map.is_run_victory ? 5 : 1),
    [map.nodes, map.is_run_victory],
  );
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
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredRegionStage, setHoveredRegionStage] = useState<number | null>(null);
  const [departingLabel, setDepartingLabel] = useState<string | null>(null);
  const [dedotOffscreen, setDedotOffscreen] = useState(false);
  const dedotOffscreenRef = useRef(false);
  const [compassNeedleDeg, setCompassNeedleDeg] = useState(0);
  const compassNeedleDegRef = useRef(0);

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

  /** Mulai animasi keberangkatan Kereta Ekspres Dedot MENGIKUTI REL PERSIS (atau langsung lanjutkan jika sudah tiba di node aktif)! */
  const handleDepartToNode = useCallback(
    (node: MapNodeData) => {
      if (!node.selectable || departureRef.current) return;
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
      setDepartingLabel(`Kereta Ekspres Dedot meluncur menuju ${lore.codename}...`);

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
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = camRef.current;
    return {
      x: (sx - rect.width * 0.5) / cam.zoom + cam.x,
      y: (sy - rect.height * 0.5) / cam.zoom + cam.y,
    };
  }, []);

  // Hit-test station platforms (including Istana Mainan Dedot!)
  const hitTestStation = useCallback(
    (wx: number, wy: number): string | null => {
      const { map: m, cloudFog: fog } = stateRef.current;
      const frontStage = m.nodes.find((n) => n.selectable)?.stage ?? (m.is_run_victory ? 5 : 1);

      // Check Home Castle first (Istana Agung Dedot)
      const hs = WORLD_STATIONS[HOME_NODE_ID];
      if (Math.hypot(wx - hs.x, (wy - (hs.y - 46)) * 1.05) < 112) {
        return HOME_NODE_ID;
      }

      // Check all 11 boss stations — stasiun yang tertutup Kabut Awan 100% TIDAK BISA DIHOVER/DIKLIK!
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
    const frontStage = m.nodes.find((n) => n.selectable)?.stage ?? (m.is_run_victory ? 5 : 1);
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
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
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
            setDepartingLabel(null);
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

      // Cek posisi layar Lokomotif Dedot & arah jarum kompas secara hemat (~6 Hz) — nol re-render ekstra saat idle 60 FPS!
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
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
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
  const inspectedLore = inspectedNode ? getGuardianLore(inspectedNode.enemy_id) : null;
  const isInspectingClouded = false;
  const isPopinCardVisible =
    !cardClosing && (inspectedId === HOME_NODE_ID || Boolean(inspectedNode && inspectedLore));

  return (
    <div className="papercraft-world-root">
      {/* =====================================================================
          KANVAS BENUA PAPERCRAFT 2.5D LAYAR PENUH (DRAG PAN + SCROLL ZOOM!)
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
          FLOATING TOP STORYBOOK HUD BAR (RINGKAS, CERAH, SERASI TITLE SCREEN!)
         ===================================================================== */}
      <header className="world-floating-topbar">
        <div className="world-brand-group">
          <span className="tower-brand-badge">
            <IconSteamTrain size={18} />
            <span>DEDOT EXPRESS</span>
          </span>
          <div className="world-brand-copy">
            <strong>Peta Benua Papercraft</strong>
            <small>Mulai dari Istana Mainan Dedot</small>
          </div>
        </div>

        {/* Tombol Toggle Mode Kabut Awan + Aksi */}
        <div className="world-actions-group">
          <button
            type="button"
            className={`cloud-fog-toggle-btn ${cloudFog ? 'is-on' : 'is-off'}`}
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
            title="Sembunyikan atau tampilkan stage belum terbuka dengan awan papercraft"
          >
            <span className="fog-icon" aria-hidden="true">
              <IconGoldCloud size={18} />
            </span>
            <span>Kabut Awan: <b>{cloudFog ? 'Nyala' : 'Mati'}</b></span>
          </button>

          <div className="storybook-stat-chip chip-hp" title={`Konfigurasi aktif: ${configSummary}`}>
            <span className="chip-icon" aria-hidden="true">
              <IconStoryHeart size={16} />
            </span>
            <strong>
              {map.player_stability}/{map.max_stability}
            </strong>
          </div>

          {onOpenSaveLoad && (
            <button
              type="button"
              className="map-toy-btn btn-map-save"
              onClick={() => {
                soundEngine.playClick();
                onOpenSaveLoad();
              }}
              title="Simpan atau muat progres petualangan (Save 1 - Save 5)"
            >
              <IconSaveJournal size={16} />
              <span>{activeSaveLabel ? `Simpan (${activeSaveLabel})` : 'Simpan'}</span>
            </button>
          )}

          <button
            type="button"
            className="map-toy-btn btn-map-lab"
            onClick={() => {
              soundEngine.playClick();
              onOpenLab();
            }}
          >
            <IconAlchemyFlask size={16} />
            <span>Lab</span>
          </button>
          <button
            type="button"
            className="map-toy-btn btn-map-reset"
            onClick={() => {
              soundEngine.playClick();
              setInspectedId(null);
              onResetRun();
            }}
          >
            <IconCompassRewind size={16} />
            <span>Ulang</span>
          </button>
          <button
            type="button"
            className="map-toy-btn btn-map-home"
            onClick={() => {
              soundEngine.playClick();
              onBackTitle();
            }}
          >
            <IconHomeDoor size={16} />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          KOMPAS KARTOGRAFI UI INTERAKTIF (POJOK KANAN ATAS DI BAWAH TOPBAR!)
         ===================================================================== */}
      <button
        type="button"
        className={`world-compass-widget ${isPopinCardVisible ? 'is-card-open' : ''}`}
        onMouseEnter={() => soundEngine.playSquishHover(3)}
        onClick={() => {
          soundEngine.playClick();
          resetOverview();
        }}
        title="Kompas Penjelajah — klik untuk melihat seluruh peta benua"
        aria-label="Kompas Peta — Reset Tampilan Seluruh Benua"
      >
        <span className="world-compass-dial" aria-hidden="true">
          <MapCompassRose size={80} needleDeg={compassNeedleDeg} />
        </span>
        <span className="world-compass-tag">
          <b className="compass-tag-north">N</b>
          <span className="compass-tag-sep" aria-hidden="true">·</span>
          <span>Peta</span>
        </span>
      </button>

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
            title="Lihat Seluruh Benua"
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
          POJOK KANAN BAWAH — TOMBOL LANJUTKAN PERTARUNGAN + LOKASI DEDOT
         ===================================================================== */}
      <div className={`world-bottom-right-dock ${isPopinCardVisible ? 'is-card-open' : ''}`}>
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

      {/* Banner Animasi Keberangkatan Kereta Ekspres Dedot di Atas Rel */}
      {departingLabel && (
        <div className="world-departure-toast pop-in-el">
          <span className="dep-wheel" aria-hidden="true">
            <IconSteamTrain size={22} />
          </span>
          <strong>{departingLabel}</strong>
        </div>
      )}

      {/* =====================================================================
          KARTU INFO STASIUN POP-IN / POP-OUT (HANYA MUNCUL KETIKA DIKLIK!)
         ===================================================================== */}
      {inspectedId === HOME_NODE_ID && (
        <aside className={`world-popin-card ${cardClosing ? 'is-popping-out' : 'is-popping-in'}`}>
          <div className="popin-card-header" style={{ background: '#4b2d7d' }}>
            <span className="popin-header-title">
              <IconCastle size={16} />
              <span>MARKAS AWAL EKSPEDISI</span>
            </span>
            <button type="button" className="popin-close-btn" onClick={closeCardSmooth} aria-label="Tutup">
              <IconCloseX size={13} />
            </button>
          </div>
          <div className="popin-card-body">
            <h3 className="showcase-boss-name">Istana Mainan Dedot</h3>
            <p className="showcase-academic-desc">
              Stasiun keberangkatan utama <strong>Kereta Ekspres Dedot</strong> di Teluk Selatan.
              Dari gerbang ini, Dedot memulai perjalanan menyusuri 5 wilayah benua untuk meredam galat
              numerik hingga puncak <strong>Benteng Kristal Senja</strong>!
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
                <strong>Wilayah {activeStageNum} / 5</strong>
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
          className={`world-popin-card ${cardClosing ? 'is-popping-out' : 'is-popping-in'}`}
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
              <span>WILAYAH {inspectedNode.stage} ·</span>
              <span className="popin-header-stars" aria-label={`${inspectedTheme.stars} bintang`}>
                {Array.from({ length: inspectedTheme.stars }, (_, i) => (
                  <IconStar key={i} size={13} />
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
                {inspectedNode.node_type.toUpperCase()} · {inspectedNode.module_tag}
              </span>
              <span className="showcase-enemy-type">{inspectedNode.enemy.enemy_type}</span>
            </div>

            <h3 className="showcase-boss-name">{inspectedLore.codename}</h3>
            <div className="showcase-boss-epithet">
              {inspectedLore.epithet} · <em>{inspectedNode.enemy.name}</em>
            </div>
            <blockquote className="showcase-quote">{inspectedLore.quote}</blockquote>

            <div className="showcase-formula-box">
              <span className="formula-label">MODEL NUMERIK</span>
              <code>{inspectedNode.enemy.formula_str}</code>
              <small>Toleransi konvergensi ε = {inspectedNode.enemy.epsilon}</small>
            </div>

            {isInspectingClouded && (
              <div className="showcase-cloud-note">
                <IconGoldCloud size={16} className="inline-note-icon" />
                <span>
                  Wilayah ini masih diselimuti <strong>Kabut Awan</strong>. Matikan tombol Kabut Awan di atas
                  untuk mengintip petanya atau taklukkan Wilayah {activeStageNum} dahulu!
                </span>
              </div>
            )}

            {inspectedNode.skipped && (
              <div className="showcase-lock-toast">
                <IconStatusSkipped size={14} className="inline-note-icon" />
                <span>
                  Jalur rel dari stasiun Dedot saat ini tidak terhubung ke cabang ini — pilih stasiun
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
                <span>Fokus ke Stasiun Siap Ditempuh (Wilayah {activeStageNum})</span>
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Papan Kemenangan Penuh Pop-In */}
      {map.is_run_victory && (
        <div className="map-victory-card pop-in-el">
          <h3 className="victory-heading">
            <IconSparkleStar size={20} />
            <span>SELURUH BENUA KONVERGEN!</span>
            <IconSparkleStar size={20} />
          </h3>
          <p>
            <strong>Dedot</strong> berhasil menaklukkan <strong>Konduktor Astro-Pom</strong> di
            Puncak Gunung Kristal Ametis dan menenangkan seluruh 5 wilayah benua!
          </p>
          <button
            type="button"
            className="showcase-ticket-cta"
            onClick={() => {
              soundEngine.playClick();
              onResetRun();
            }}
          >
            <span className="cta-icon" aria-hidden="true">
              <IconSteamTrain size={22} />
            </span>
            <span className="cta-copy">
              <strong>MULAI EKSPEDISI BARU</strong>
              <small>Kembali ke Istana Mainan Dedot</small>
            </span>
            <span className="cta-go" aria-hidden="true">
              <IconArrowGo size={16} />
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
