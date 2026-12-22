/**
 * Peta Dunia Papercraft 2.5D Layar Penuh — "Dedot: Derail the Error"
 *
 * Fitur utama sesuai desain:
 *  - Satu benua papercraft 2.5D luas & bebas sekat kotak (ZERO pulau mengapung, ZERO rel kusut!)
 *  - Titik awal ekspedisi di **Istana Mainan Dedot** (Teluk Selatan)
 *  - Kamera close-up bisa di-drag & scroll-zoom mulus + tombol lompat cepat antar wilayah
 *  - Tombol **☁ Kabut Awan** (pop-in / pop-out) untuk menutupi stage yang belum terbuka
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
  WORLD_H,
  WORLD_STATIONS,
  WORLD_W,
  evalTrack,
  getExactTrainRoute,
} from '../scene/WorldMapData.ts';
import type { MapNodeData, MapPayload } from '../types/game.ts';
import { ChibiShowcaseCanvas } from './StageMedallion.tsx';

interface StageMapProps {
  map: MapPayload;
  configSummary: string;
  activeSaveLabel?: string | null;
  initialCloudFog?: boolean;
  onCloudFogChange?: (enabled: boolean) => void;
  onOpenSaveLoad?: () => void;
  onSelectNode: (nodeId: string, bossTitle?: string, moduleTag?: string) => void;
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
  initialCloudFog = true,
  onCloudFogChange,
  onOpenSaveLoad,
  onSelectNode,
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

  // Mode Kabut Awan (default ON agar stage belum terbuka tertutup awan papercraft)
  const [cloudFog, setCloudFog] = useState<boolean>(initialCloudFog);
  useEffect(() => {
    setCloudFog(initialCloudFog);
  }, [initialCloudFog]);

  // Info Card hanya pop-in saat pemain mengklik node
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [cardClosing, setCardClosing] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [departingLabel, setDepartingLabel] = useState<string | null>(null);
  // Smooth camera refs (target + live damped state)
  const initCam = useMemo<MapCameraState>(() => {
    const anchor = WORLD_STATIONS[parkedStationId] ?? WORLD_STATIONS[HOME_NODE_ID];
    return {
      x: anchor.x + 38,
      y: clamp(anchor.y - 140, 220, WORLD_H - 180),
      zoom: 1.0,
    };
  }, [parkedStationId]);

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
    cloudFog,
    onSelectNode,
  });
  stateRef.current = { map, inspectedId, hoveredId, cloudFog, onSelectNode };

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

  const focusParkedTrain = useCallback(() => {
    const spec = WORLD_STATIONS[parkedStationId] ?? WORLD_STATIONS[HOME_NODE_ID];
    targetCamRef.current = {
      x: spec.x + 38,
      y: clamp(spec.y - 140, 190, WORLD_H - 170),
      zoom: 1.0,
    };
    setZoomReadout(100);
  }, [parkedStationId]);

  /** Mulai animasi keberangkatan Kereta Ekspres Dedot MENGIKUTI REL PERSIS lalu masuk transisi Combat! */
  const handleDepartToNode = useCallback(
    (node: MapNodeData) => {
      if (!node.selectable || departureRef.current) return;
      const route = getExactTrainRoute(parkedStationId, node.node_id);
      const lore = getGuardianLore(node.enemy_id);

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

      // Check Home Castle first
      const hs = WORLD_STATIONS[HOME_NODE_ID];
      if (Math.hypot(wx - hs.x, (wy - (hs.y - 38)) * 1.1) < 88) {
        return HOME_NODE_ID;
      }

      // Check all 11 boss stations
      for (const node of m.nodes) {
        const sp = WORLD_STATIONS[node.node_id];
        if (!sp) continue;
        // Jika tertutup kabut awan rapat, klik tetap bisa membuka info atau beri tahu tertutup awan
        if (fog && node.stage > frontStage) {
          if (Math.hypot(wx - sp.x, wy - (sp.y - 16)) < 68) {
            return node.node_id;
          }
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

      rafId = requestAnimationFrame(tick);
    };

    // Render Frame 0 synchronously so map is instantaneously visible on mount!
    tick(performance.now());
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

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
    if (hit !== stateRef.current.hoveredId) {
      setHoveredId(hit);
      if (hit) soundEngine.playSquishHover(hit === HOME_NODE_ID ? 0 : 2);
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
    } else {
      closeCardSmooth();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (departureRef.current) return;
    const factor = e.deltaY > 0 ? -0.1 : 0.1;
    setZoomStep(factor);
  };

  // Resolve inspected node data (Home Castle OR one of the 11 Boss Stations!)
  const inspectedNode: MapNodeData | null =
    inspectedId && inspectedId !== HOME_NODE_ID
      ? map.nodes.find((n) => n.node_id === inspectedId) ?? null
      : null;
  const inspectedTheme = inspectedNode
    ? FLOOR_THEMES[inspectedNode.stage] ?? FLOOR_THEMES[1]
    : FLOOR_THEMES[1];
  const inspectedLore = inspectedNode ? getGuardianLore(inspectedNode.enemy_id) : null;
  const isInspectingClouded = Boolean(inspectedNode && cloudFog && inspectedNode.stage > activeStageNum);

  return (
    <div className="papercraft-world-root">
      {/* =====================================================================
          KANVAS BENUA PAPERCRAFT 2.5D LAYAR PENUH (DRAG PAN + SCROLL ZOOM!)
         ===================================================================== */}
      <canvas
        ref={canvasRef}
        className={`papercraft-world-canvas ${hoveredId ? 'cursor-pointer' : 'cursor-grab'}`}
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
          <span className="tower-brand-badge">🚂 DEDOT EXPRESS</span>
          <div className="world-brand-copy">
            <strong>Peta Benua Papercraft</strong>
            <small>Mulai dari Istana Mainan Dedot</small>
          </div>
        </div>

        {/* Lompat Cepat Wilayah (Istana + 5 Wilayah Bioma) */}
        <nav className="world-region-pills" aria-label="Lompat Cepat Wilayah">
          {BIOME_REGIONS.slice()
            .reverse()
            .map((reg) => {
              const isCurrent = reg.stage === activeStageNum;
              return (
                <button
                  key={reg.id}
                  type="button"
                  className={`region-jump-btn ${isCurrent ? 'is-current' : ''}`}
                  style={{ '--reg-color': reg.badgeColor } as React.CSSProperties}
                  onMouseEnter={() => soundEngine.playSquishHover(reg.stage % 4)}
                  onClick={() => {
                    soundEngine.playClick();
                    focusRegion(reg.stage);
                  }}
                  title={`${reg.name} (${reg.moduleSummary})`}
                >
                  {reg.stage === 0 ? '🏰' : reg.stage === 5 ? '♛ W5' : `W${reg.stage}`}
                </button>
              );
            })}
        </nav>

        {/* Tombol Toggle Mode Kabut Awan + Aksi */}
        <div className="world-actions-group">
          <button
            type="button"
            className={`cloud-fog-toggle-btn ${cloudFog ? 'is-on' : 'is-off'}`}
            onMouseEnter={() => soundEngine.playSquishHover(1)}
            onClick={() => {
              const next = !cloudFog;
              setCloudFog(next);
              onCloudFogChange?.(next);
              soundEngine.playCloudPoof(!next);
            }}
            title="Sembunyikan atau tampilkan stage belum terbuka dengan awan papercraft"
          >
            <span className="fog-icon" aria-hidden="true">☁</span>
            <span>Kabut Awan: <b>{cloudFog ? 'Nyala' : 'Mati'}</b></span>
          </button>

          <div className="storybook-stat-chip chip-hp" title={`Konfigurasi aktif: ${configSummary}`}>
            <span>❤</span>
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
              💾 {activeSaveLabel ? `Simpan (${activeSaveLabel})` : 'Simpan'}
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
            ⚗ Lab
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
            ↺ Ulang
          </button>
          <button
            type="button"
            className="map-toy-btn btn-map-home"
            onClick={() => {
              soundEngine.playClick();
              onBackTitle();
            }}
          >
            ⌂ Menu
          </button>
        </div>
      </header>

      {/* =====================================================================
          FLOATING ZOOM & CAMERA CONTROLS (POJOK KIRI BAWAH) + LEGENDA IKON
         ===================================================================== */}
      <div className="world-bottom-left-dock">
        <div className="world-zoom-cluster">
          <button type="button" onClick={() => setZoomStep(-0.18)} title="Perkecil">−</button>
          <span className="zoom-readout">{zoomReadout}%</span>
          <button type="button" onClick={() => setZoomStep(0.18)} title="Perbesar">+</button>
          <button type="button" onClick={focusParkedTrain} title="Fokus ke Kereta Dedot">🚂</button>
          <button type="button" onClick={resetOverview} title="Lihat Seluruh Benua">🗺</button>
        </div>

        <div className="world-legend-pill">
          <span><i className="leg-dot d-ready">▶</i> Siap</span>
          <span><i className="leg-dot d-skip">✕</i> Beda Jalur</span>
          <span><i className="leg-dot d-lock">🔒</i> Terkunci</span>
          <span><i className="leg-dot d-done">✓</i> Selesai</span>
        </div>
      </div>

      {/* Petunjuk Interaksi Ringkas di Bawah Tengah (hilang saat kereta berangkat) */}
      {!departingLabel && !inspectedId && (
        <div className="world-floating-hint pop-in-el">
          🖱 Seret peta untuk menjelajah · Scroll untuk zoom · <strong>Klik stasiun atau Istana Mainan</strong> untuk melihat info!
        </div>
      )}

      {/* Banner Animasi Keberangkatan Kereta Ekspres Dedot di Atas Rel */}
      {departingLabel && (
        <div className="world-departure-toast pop-in-el">
          <span className="dep-wheel" aria-hidden="true">🚂</span>
          <strong>{departingLabel}</strong>
        </div>
      )}

      {/* =====================================================================
          KARTU INFO STASIUN POP-IN / POP-OUT (HANYA MUNCUL KETIKA DIKLIK!)
         ===================================================================== */}
      {inspectedId === HOME_NODE_ID && (
        <aside className={`world-popin-card ${cardClosing ? 'is-popping-out' : 'is-popping-in'}`}>
          <div className="popin-card-header" style={{ background: '#4b2d7d' }}>
            <span>🏰 MARKAS AWAL EKSPEDISI</span>
            <button type="button" className="popin-close-btn" onClick={closeCardSmooth} aria-label="Tutup">
              ✕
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
                <strong>❤ {map.player_stability}/{map.max_stability}</strong>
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
              🚂 Lihat Stasiun Siap Ditempuh →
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
            <span>
              WILAYAH {inspectedNode.stage} · {'★'.repeat(inspectedTheme.stars)}
            </span>
            <button type="button" className="popin-close-btn" onClick={closeCardSmooth} aria-label="Tutup">
              ✕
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
              {inspectedNode.cleared
                ? '✓ KONVERGEN'
                : inspectedNode.selectable
                  ? '✦ SIAP DITEMPUH'
                  : inspectedNode.skipped
                    ? '✕ BEDA JALUR REL'
                    : '🔒 BELUM TERBUKA'}
            </span>
            <span className="showcase-diorama-caption">✦ {inspectedLore.dioramaTitle}</span>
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
                ☁ Wilayah ini masih diselimuti <strong>Kabut Awan</strong>. Matikan tombol Kabut Awan di atas
                untuk mengintip petanya atau taklukkan Wilayah {activeStageNum} dahulu!
              </div>
            )}

            {inspectedNode.skipped && (
              <div className="showcase-lock-toast">
                ✕ Jalur rel dari stasiun Dedot saat ini tidak terhubung ke cabang ini — pilih stasiun
                berlencana <strong>▶ Siap</strong> di rute aktif!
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
                <span className="cta-icon" aria-hidden="true">🚂</span>
                <span className="cta-copy">
                  <strong>BERANGKAT KE STASIUN!</strong>
                  <small>Jalankan Kereta Ekspres Dedot</small>
                </span>
                <span className="cta-go" aria-hidden="true">➜</span>
              </button>
            ) : (
              <button
                type="button"
                className="showcase-jump-cta"
                onClick={() => {
                  soundEngine.playClick();
                  const nextSel = map.nodes.find((n) => n.selectable);
                  if (nextSel) openCardSmooth(nextSel.node_id);
                  else focusParkedTrain();
                }}
              >
                🚂 Fokus ke Stasiun Siap Ditempuh (Wilayah {activeStageNum})
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Papan Kemenangan Penuh Pop-In */}
      {map.is_run_victory && (
        <div className="map-victory-card pop-in-el">
          <h3>★ SELURUH BENUA KONVERGEN! ★</h3>
          <p>
            <strong>Dedot</strong> berhasil menidurkan <strong>Lord Somnus</strong> di puncak
            Benteng Kristal Senja dan menenangkan seluruh 5 wilayah benua!
          </p>
          <button
            type="button"
            className="showcase-ticket-cta"
            onClick={() => {
              soundEngine.playClick();
              onResetRun();
            }}
          >
            <span className="cta-icon" aria-hidden="true">🚂</span>
            <span className="cta-copy">
              <strong>MULAI EKSPEDISI BARU</strong>
              <small>Kembali ke Istana Mainan Dedot</small>
            </span>
            <span className="cta-go" aria-hidden="true">➜</span>
          </button>
        </div>
      )}
    </div>
  );
};
