/**
 * Arc-Length Scenic Railway & Dedot Express Locomotive Renderer
 * "Dedot: Derail the Error"
 *
 * Pure Canvas2D (ZERO shadowBlur, ZERO ctx.filter -> locked 60 FPS):
 *  - 100% uniform 18px railway sleeper spacing via true arc-length evaluation
 *  - Ultra-smooth roadbed & twin rails traced along every 2nd spline sample
 *  - Short carved sandstone arch bridges strictly on river crossings (tr.bridgeSpans)
 *  - Crisp visual hierarchy: static vs cleared vs highlighted (with constant-speed spark motes)
 *  - 2.5D three-quarter storybook Dedot Express Locomotive + upright bobbing DEDOT beacon
 */

import { evalSplineAtDistance, type ScenicTrack, type SplinePose } from '../WorldMapData';

const MAP_INK = '#2b163e';

/** Uniform physical spacing (in world pixels) between adjacent railway sleepers across all tracks. */
export const SLEEPER_SPACING_PX = 18;

// ============================================================================
// SMOOTH SPLINE PATH TRACING HELPERS (EVERY 2ND SAMPLE -> ZERO POLYGONAL KINKS)
// ============================================================================

function traceSplineCenterline(
  c: CanvasRenderingContext2D,
  samples: SplinePose[],
  offsetX = 0,
  offsetY = 0,
): void {
  const n = samples.length;
  if (n === 0) return;
  c.beginPath();
  c.moveTo(samples[0].x + offsetX, samples[0].y + offsetY);
  for (let i = 2; i < n; i += 2) {
    const s = samples[i];
    c.lineTo(s.x + offsetX, s.y + offsetY);
  }
  if ((n - 1) % 2 !== 0) {
    const last = samples[n - 1];
    c.lineTo(last.x + offsetX, last.y + offsetY);
  }
}

function traceSplineOffsetRail(
  c: CanvasRenderingContext2D,
  samples: SplinePose[],
  lateralOffset: number,
): void {
  const n = samples.length;
  if (n === 0) return;
  c.beginPath();
  const s0 = samples[0];
  c.moveTo(s0.x - s0.ty * lateralOffset, s0.y + s0.tx * lateralOffset);
  for (let i = 2; i < n; i += 2) {
    const s = samples[i];
    c.lineTo(s.x - s.ty * lateralOffset, s.y + s.tx * lateralOffset);
  }
  if ((n - 1) % 2 !== 0) {
    const last = samples[n - 1];
    c.lineTo(last.x - last.ty * lateralOffset, last.y + last.tx * lateralOffset);
  }
}

function traceSplineDistanceSpan(
  c: CanvasRenderingContext2D,
  samples: SplinePose[],
  totalLength: number,
  startD: number,
  endD: number,
  offsetX = 0,
  offsetY = 0,
): void {
  const startPose = evalSplineAtDistance(samples, totalLength, startD);
  const endPose = evalSplineAtDistance(samples, totalLength, endD);
  c.beginPath();
  c.moveTo(startPose.x + offsetX, startPose.y + offsetY);
  const n = samples.length;
  for (let i = 0; i < n; i += 2) {
    const s = samples[i];
    if (s.dist > startD && s.dist < endD) {
      c.lineTo(s.x + offsetX, s.y + offsetY);
    }
  }
  c.lineTo(endPose.x + offsetX, endPose.y + offsetY);
}

function traceSplineOffsetSpan(
  c: CanvasRenderingContext2D,
  samples: SplinePose[],
  totalLength: number,
  startD: number,
  endD: number,
  lateralOffset: number,
): void {
  const startPose = evalSplineAtDistance(samples, totalLength, startD);
  const endPose = evalSplineAtDistance(samples, totalLength, endD);
  c.beginPath();
  c.moveTo(
    startPose.x - startPose.ty * lateralOffset,
    startPose.y + startPose.tx * lateralOffset,
  );
  const n = samples.length;
  for (let i = 0; i < n; i += 2) {
    const s = samples[i];
    if (s.dist > startD && s.dist < endD) {
      c.lineTo(s.x - s.ty * lateralOffset, s.y + s.tx * lateralOffset);
    }
  }
  c.lineTo(
    endPose.x - endPose.ty * lateralOffset,
    endPose.y + endPose.tx * lateralOffset,
  );
}

// ============================================================================
// SHORT CARVED SANDSTONE ARCH BRIDGES (STRICTLY ON tr.bridgeSpans OVER WATER)
// ============================================================================

function drawSandstoneArchBridgeSpan(
  c: CanvasRenderingContext2D,
  tr: ScenicTrack,
  rawStartD: number,
  rawEndD: number,
  mode: 'static' | 'highlighted' | 'cleared',
  elapsed = 0,
): void {
  const startD = Math.max(0, rawStartD);
  const endD = Math.min(tr.totalLength, rawEndD);
  const spanLen = endD - startD;
  if (spanLen < 12) return;

  const isHi = mode === 'highlighted';
  const isCl = mode === 'cleared';
  const pulse = isHi ? 0.9 + 0.1 * Math.sin(elapsed * 4.8) : 1;
  const deckColor = isHi ? '#fff29e' : isCl ? '#b6ffda' : '#ebd9b4';
  const parapetTrimColor = isHi ? '#fffce0' : isCl ? '#e6fff2' : '#f7ebd0';
  const bollardColor = isHi ? '#ffe140' : isCl ? '#3cf08c' : '#dbc297';

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // 1. Soft layered bridge drop shadow cast onto river water below (ZERO shadowBlur!)
  c.lineCap = 'butt';
  c.strokeStyle = 'rgba(15, 42, 76, 0.24)';
  c.lineWidth = 42;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD, 8, 12);
  c.stroke();

  c.strokeStyle = 'rgba(15, 42, 76, 0.16)';
  c.lineWidth = 34;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD, 6, 9);
  c.stroke();

  // 2. Grounded sandstone masonry bridge piers spaced evenly along the span
  const pierMargin = Math.min(18, spanLen * 0.24);
  const innerSpan = Math.max(0, spanLen - pierMargin * 2);
  const pierCount = Math.max(2, Math.floor(innerSpan / 34) + 1);
  const pierPoses: SplinePose[] = [];
  for (let i = 0; i < pierCount; i++) {
    const u = pierCount === 1 ? 0.5 : i / (pierCount - 1);
    const d = startD + pierMargin + innerSpan * u;
    pierPoses.push(evalSplineAtDistance(tr.samples, tr.totalLength, d));
  }

  // Subtle submerged arch fascia lip directly underneath the viaduct deck
  c.lineCap = 'butt';
  c.strokeStyle = isCl ? '#143b25' : MAP_INK;
  c.lineWidth = 33;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD, 1.5, 5.5);
  c.stroke();
  c.strokeStyle = isHi ? '#e8b620' : isCl ? '#22ad62' : '#bf9f70';
  c.lineWidth = 28;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD, 1.5, 5.5);
  c.stroke();

  // Draw central arch piers AND flanking cutwater stone buttresses (clearly visible at EVERY bridge angle!)
  for (const p of pierPoses) {
    const nx = -p.ty;
    const ny = p.tx;

    // Central underside pier shaft (prominent on horizontal/diagonal crossings)
    c.fillStyle = 'rgba(222, 198, 152, 0.24)';
    c.beginPath();
    c.ellipse(p.x + 1, p.y + 27, 11, 4.4, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = 'rgba(16, 44, 78, 0.24)';
    c.beginPath();
    c.ellipse(p.x + 2.5, p.y + 23.5, 14, 4.8, 0, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(226, 252, 255, 0.58)';
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(p.x, p.y + 22.5, 15, 5.0, 0, 0.14, Math.PI - 0.14);
    c.stroke();

    c.fillStyle = '#cfa976';
    c.strokeStyle = MAP_INK;
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(p.x - 8, p.y + 5, 16, 14.5, 2.5);
    c.fill();
    c.stroke();

    c.fillStyle = '#b48f5f';
    c.beginPath();
    c.roundRect(p.x - 10.5, p.y + 17.5, 21, 5.8, 2.4);
    c.fill();
    c.stroke();

    // Flanking carved sandstone cutwater piers (starlings) jutting into the river on both sides
    for (const side of [-1, 1] as const) {
      const px = p.x + nx * side * 17.2;
      const py = p.y + ny * side * 17.2;

      // Subtle inverted sandstone water-line reflection beneath pier footing
      c.fillStyle = 'rgba(226, 204, 158, 0.28)';
      c.beginPath();
      c.ellipse(px + 0.8, py + 17.5, 7.6, 3.3, 0, 0, Math.PI * 2);
      c.fill();

      // Grounded water contact shadow
      c.fillStyle = 'rgba(16, 44, 78, 0.25)';
      c.beginPath();
      c.ellipse(px + 1.8, py + 14.2, 9.2, 3.6, 0, 0, Math.PI * 2);
      c.fill();

      // Sparkling turquoise-white river ripple arc wrapping around the stone cutwater base
      c.strokeStyle = 'rgba(228, 252, 255, 0.68)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(px, py + 13.2, 10.2, 4.0, 0, 0.12, Math.PI - 0.12);
      c.stroke();

      // Vertical carved sandstone masonry shaft
      c.fillStyle = side < 0 ? '#d9b785' : '#c69f6c';
      c.strokeStyle = MAP_INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(px - 5.4, py - 2.5, 10.8, 12.2, 2.6);
      c.fill();
      c.stroke();

      // Subtle masonry mortar line
      c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(px - 4.4, py + 3.5);
      c.lineTo(px + 4.4, py + 3.5);
      c.stroke();

      // Stepped carved stone footing plinth
      c.fillStyle = '#b48f5f';
      c.strokeStyle = MAP_INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(px - 7.2, py + 8.0, 14.4, 5.2, 2.2);
      c.fill();
      c.stroke();

      // Sunlit bevel highlight on plinth lip
      c.fillStyle = '#f2e0ba';
      c.fillRect(px - 5.5, py + 8.8, 7.6, 1.5);
    }
  }

  // 3. Optional unmistakable radiant halo along bridge deck when highlighted or cleared
  if (isHi) {
    c.lineCap = 'round';
    c.strokeStyle = `rgba(255, 184, 0, ${(0.48 * pulse).toFixed(3)})`;
    c.lineWidth = 56;
    traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
    c.stroke();

    c.strokeStyle = `rgba(255, 232, 26, ${(0.82 * pulse).toFixed(3)})`;
    c.lineWidth = 44;
    traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
    c.stroke();
  } else if (isCl) {
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(24, 218, 110, 0.42)';
    c.lineWidth = 54;
    traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
    c.stroke();

    c.strokeStyle = 'rgba(48, 242, 132, 0.74)';
    c.lineWidth = 42;
    traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
    c.stroke();
  }

  // 4. Warm sandstone / tinted viaduct deck with crisp dark outline
  c.lineCap = 'butt';
  c.strokeStyle = isCl ? '#143b25' : MAP_INK;
  c.lineWidth = 35;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
  c.stroke();

  c.strokeStyle = deckColor;
  c.lineWidth = 29;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
  c.stroke();

  // Recessed central stone trough where sleepers nestle (strongly tinted for selectable/cleared!)
  c.strokeStyle = isHi
    ? 'rgba(255, 224, 34, 0.78)'
    : isCl
      ? 'rgba(48, 242, 132, 0.68)'
      : 'rgba(164, 134, 96, 0.24)';
  c.lineWidth = 20;
  traceSplineDistanceSpan(c, tr.samples, tr.totalLength, startD, endD);
  c.stroke();

  // Sunlit stone parapet wall curbs along both edges of the viaduct
  c.lineCap = 'butt';
  c.strokeStyle = parapetTrimColor;
  c.lineWidth = 2.4;
  for (const side of [-1, 1] as const) {
    traceSplineOffsetSpan(c, tr.samples, tr.totalLength, startD, endD, side * 13.4);
    c.stroke();
  }

  // Subtle carved stone abutment caps at both ends of the bridge span
  for (const endDist of [startD, endD]) {
    const ep = evalSplineAtDistance(tr.samples, tr.totalLength, endDist);
    const nx = -ep.ty;
    const ny = ep.tx;
    c.strokeStyle = MAP_INK;
    c.lineWidth = 5.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ep.x - nx * 16.2, ep.y - ny * 16.2);
    c.lineTo(ep.x + nx * 16.2, ep.y + ny * 16.2);
    c.stroke();

    c.strokeStyle = deckColor;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(ep.x - nx * 15.2, ep.y - ny * 15.2);
    c.lineTo(ep.x + nx * 15.2, ep.y + ny * 15.2);
    c.stroke();
  }

  // 5. Carved stone parapet bollards spaced evenly along both sides
  const bollardMargin = Math.min(4, spanLen * 0.1);
  const bollardSpan = Math.max(0, spanLen - bollardMargin * 2);
  const bollardCount = Math.max(2, Math.round(bollardSpan / 22) + 1);

  for (let i = 0; i < bollardCount; i++) {
    const u = bollardCount === 1 ? 0.5 : i / (bollardCount - 1);
    const bd = startD + bollardMargin + bollardSpan * u;
    const p = evalSplineAtDistance(tr.samples, tr.totalLength, bd);
    const nx = -p.ty;
    const ny = p.tx;
    const isEndPost = i === 0 || i === bollardCount - 1;
    const radius = isEndPost ? 4.3 : 3.3;

    for (const side of [-1, 1] as const) {
      const bx = p.x + nx * side * 15.4;
      const by = p.y + ny * side * 15.4;

      c.fillStyle = bollardColor;
      c.strokeStyle = MAP_INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.arc(bx, by, radius, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Sunlit stone cap highlight dot
      c.fillStyle = '#fff9e6';
      c.beginPath();
      c.arc(bx - radius * 0.28, by - radius * 0.28, radius * 0.36, 0, Math.PI * 2);
      c.fill();
    }
  }

  c.restore();
}

// ============================================================================
// MAIN SCENIC RAILWAY TRACK RENDERER (UNIFORM 18PX ARC-LENGTH SLEEPERS)
// ============================================================================

export function drawScenicTrack(
  c: CanvasRenderingContext2D,
  tr: ScenicTrack,
  mode: 'static' | 'highlighted' | 'cleared',
  elapsed = 0,
): void {
  if (!tr.samples.length || tr.totalLength <= 1) return;

  const isHi = mode === 'highlighted';
  const isCl = mode === 'cleared';
  const isStatic = mode === 'static';

  const trackHalfW = isStatic ? 6.6 : 7.4;
  const sleeperHalfW = isStatic ? 10.8 : 12.4;

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // --------------------------------------------------------------------------
  // 1. ROADBED / BALLAST LAYER (UNMISTAKABLE ZOOMED-OUT HIERARCHY)
  // --------------------------------------------------------------------------
  if (isHi) {
    const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.8);

    // Outer glowing amber-gold halo
    c.strokeStyle = `rgba(255, 184, 0, ${(0.44 * pulse).toFixed(3)})`;
    c.lineWidth = 48;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    // Vibrant canary-yellow inner roadbed glow
    c.strokeStyle = `rgba(255, 232, 26, ${(0.84 * pulse).toFixed(3)})`;
    c.lineWidth = 34;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    // Bright golden core bed
    c.strokeStyle = 'rgba(255, 250, 170, 0.96)';
    c.lineWidth = 22;
    traceSplineCenterline(c, tr.samples);
    c.stroke();
  } else if (isCl) {
    // Outer bright emerald glow
    c.strokeStyle = 'rgba(24, 218, 110, 0.36)';
    c.lineWidth = 44;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    // Vivid lime-emerald ballast bed
    c.strokeStyle = 'rgba(48, 242, 132, 0.78)';
    c.lineWidth = 28;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    // Bright mint core
    c.strokeStyle = 'rgba(204, 255, 224, 0.92)';
    c.lineWidth = 17;
    traceSplineCenterline(c, tr.samples);
    c.stroke();
  } else {
    // Static: tastefully embedded warm gravel/timber bed blending naturally into terrain
    c.strokeStyle = 'rgba(126, 102, 74, 0.16)';
    c.lineWidth = 20;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    c.strokeStyle = 'rgba(218, 198, 166, 0.56)';
    c.lineWidth = 15.5;
    traceSplineCenterline(c, tr.samples);
    c.stroke();

    c.strokeStyle = 'rgba(242, 228, 200, 0.26)';
    c.lineWidth = 7;
    traceSplineCenterline(c, tr.samples);
    c.stroke();
  }

  // --------------------------------------------------------------------------
  // 2. SHORT CARVED SANDSTONE ARCH BRIDGES STRICTLY ON RIVER CROSSINGS
  // --------------------------------------------------------------------------
  if (tr.bridgeSpans.length > 0) {
    for (const [startD, endD] of tr.bridgeSpans) {
      drawSandstoneArchBridgeSpan(c, tr, startD, endD, mode, elapsed);
    }
  }

  // --------------------------------------------------------------------------
  // 3. 100% UNIFORM ARC-LENGTH RAILWAY SLEEPERS (SLEEPER_SPACING_PX = 18)
  // --------------------------------------------------------------------------
  const count = Math.max(2, Math.floor((tr.totalLength - 28) / SLEEPER_SPACING_PX));
  const sleeperPoses: SplinePose[] = [];
  for (let i = 0; i <= count; i++) {
    const d = 14 + i * SLEEPER_SPACING_PX;
    if (d > tr.totalLength - 8) break;
    sleeperPoses.push(evalSplineAtDistance(tr.samples, tr.totalLength, d));
  }

  // Batched Pass A: Ink outline & grounded timber seat
  c.lineCap = 'round';
  c.strokeStyle = isStatic ? 'rgba(43, 22, 62, 0.62)' : isCl ? '#143b25' : MAP_INK;
  c.lineWidth = isStatic ? 4.8 : 6.0;
  c.beginPath();
  for (let i = 0; i < sleeperPoses.length; i++) {
    const pose = sleeperPoses[i];
    const nx = -pose.ty;
    const ny = pose.tx;
    c.moveTo(pose.x - nx * sleeperHalfW, pose.y - ny * sleeperHalfW);
    c.lineTo(pose.x + nx * sleeperHalfW, pose.y + ny * sleeperHalfW);
  }
  c.stroke();

  // Batched Pass B: Rich golden-amber / emerald-tinted / warm cedar sleeper body
  c.strokeStyle = isHi ? '#f09418' : isCl ? '#1c9e56' : '#946d4c';
  c.lineWidth = isStatic ? 2.6 : 3.5;
  const innerHalfW = sleeperHalfW - 0.7;
  c.beginPath();
  for (let i = 0; i < sleeperPoses.length; i++) {
    const pose = sleeperPoses[i];
    const nx = -pose.ty;
    const ny = pose.tx;
    c.moveTo(pose.x - nx * innerHalfW, pose.y - ny * innerHalfW);
    c.lineTo(pose.x + nx * innerHalfW, pose.y + ny * innerHalfW);
  }
  c.stroke();

  // Batched Pass C: Sunlit bevel ridge along upper edge
  c.strokeStyle = isHi ? '#ffe775' : isCl ? '#86ffba' : '#ba926a';
  c.lineWidth = isStatic ? 1.1 : 1.4;
  const bevelHalfW = sleeperHalfW - 1.9;
  c.beginPath();
  for (let i = 0; i < sleeperPoses.length; i++) {
    const pose = sleeperPoses[i];
    const nx = -pose.ty;
    const ny = pose.tx;
    const bx = pose.x - 0.55;
    const by = pose.y - 0.75;
    c.moveTo(bx - nx * bevelHalfW, by - ny * bevelHalfW);
    c.lineTo(bx + nx * bevelHalfW, by + ny * bevelHalfW);
  }
  c.stroke();

  // --------------------------------------------------------------------------
  // 4. TWIN PARALLEL RAILS TRACED SMOOTHLY ALONG EVERY 2ND SAMPLE
  // --------------------------------------------------------------------------
  const railColor = isHi ? '#ffe600' : isCl ? '#42ff8e' : '#b7b2c4';
  const railInk = isStatic ? 'rgba(43, 22, 62, 0.72)' : isCl ? '#143b25' : MAP_INK;
  const railSpec = isHi
    ? '#ffffff'
    : isCl
      ? '#eafff3'
      : 'rgba(244, 241, 252, 0.36)';

  const inkWidth = isHi ? 5.8 : isCl ? 5.6 : 3.8;
  const crownWidth = isHi ? 3.4 : isCl ? 3.2 : 1.9;
  const specWidth = isHi ? 1.3 : isCl ? 1.2 : 0.7;

  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const offset = side * trackHalfW;

    // Dark ink rail framing
    c.strokeStyle = railInk;
    c.lineWidth = inkWidth;
    traceSplineOffsetRail(c, tr.samples, offset);
    c.stroke();

    // Primary luminous rail crown
    c.strokeStyle = railColor;
    c.lineWidth = crownWidth;
    traceSplineOffsetRail(c, tr.samples, offset);
    c.stroke();

    // Specular sunlit sheen along rail top
    c.strokeStyle = railSpec;
    c.lineWidth = specWidth;
    traceSplineOffsetRail(c, tr.samples, offset - 0.45);
    c.stroke();
  }

  // --------------------------------------------------------------------------
  // 5. ANIMATED GLOWING GOLDEN CHEVRON-SPARKLE MOTES (HIGHLIGHTED ACTIVE ROUTE)
  // --------------------------------------------------------------------------
  if (isHi && tr.totalLength > 24) {
    const spacing = 94;
    const moteCount = Math.max(2, Math.floor(tr.totalLength / spacing));
    const len = tr.totalLength;

    for (let k = 0; k < moteCount; k++) {
      const rawD = (elapsed * 150 + k * spacing) % len;
      const d = rawD < 0 ? rawD + len : rawD;
      const edgeFade = Math.min(1, d / 24, (len - d) / 24);
      if (edgeFade <= 0.02) continue;

      const head = evalSplineAtDistance(tr.samples, len, d);

      // Trailing golden comet droplets showing unmistakable travel direction (start -> end)
      for (let tailIdx = 1; tailIdx <= 4; tailIdx++) {
        const td = d - tailIdx * 10.5;
        if (td <= 2) continue;
        const tp = evalSplineAtDistance(tr.samples, len, td);
        const fade = edgeFade * (1 - tailIdx * 0.21);
        const trRad = 5.6 - tailIdx * 1.05;
        c.fillStyle = `rgba(255, 224, 48, ${(0.72 * fade).toFixed(3)})`;
        c.beginPath();
        c.arc(tp.x, tp.y, trRad, 0, Math.PI * 2);
        c.fill();
      }

      // Soft multi-ring amber-gold halo (ZERO shadowBlur!)
      c.fillStyle = `rgba(255, 190, 0, ${(0.34 * edgeFade).toFixed(3)})`;
      c.beginPath();
      c.arc(head.x, head.y, 18.5, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = `rgba(255, 238, 92, ${(0.64 * edgeFade).toFixed(3)})`;
      c.beginPath();
      c.arc(head.x, head.y, 10.8, 0, Math.PI * 2);
      c.fill();

      // Bold directional glowing golden chevron + crisp 4-point star sparkle aligned to travel tangent
      c.save();
      c.translate(head.x, head.y);
      c.rotate(Math.atan2(head.ty, head.tx));
      const motePulse = (0.94 + 0.14 * Math.sin(elapsed * 8.5 + k * 2.1)) * edgeFade;
      c.scale(motePulse, motePulse);

      // Glowing directional chevron arrow (`>`)
      c.fillStyle = '#ffe93b';
      c.strokeStyle = MAP_INK;
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(11.5, 0);
      c.lineTo(-4.5, -10.2);
      c.lineTo(-9.5, -7.2);
      c.lineTo(1.2, 0);
      c.lineTo(-9.5, 7.2);
      c.lineTo(-4.5, 10.2);
      c.closePath();
      c.fill();
      c.stroke();

      // Inner sunlit specular bevel on chevron
      c.fillStyle = '#fffef0';
      c.beginPath();
      c.moveTo(8.5, 0);
      c.lineTo(-3.4, -7.2);
      c.lineTo(-5.8, -5.8);
      c.lineTo(3.4, 0);
      c.lineTo(-5.8, 5.8);
      c.lineTo(-3.4, 7.2);
      c.closePath();
      c.fill();

      // Blazing 4-point white-gold star sparkle right on the chevron nose!
      c.fillStyle = '#ffffff';
      c.strokeStyle = 'rgba(224, 134, 0, 0.9)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(15.5, 0);
      c.quadraticCurveTo(9.4, -1.6, 7.5, -7.4);
      c.quadraticCurveTo(5.6, -1.6, 0.5, 0);
      c.quadraticCurveTo(5.6, 1.6, 7.5, 7.4);
      c.quadraticCurveTo(9.4, 1.6, 15.5, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  // --------------------------------------------------------------------------
  // 6. GENTLE SHIMMERING EMERALD DIAMOND GLINTS (CLEARED ROUTE ONLY)
  // --------------------------------------------------------------------------
  if (isCl && tr.totalLength > 28) {
    const spacing = 122;
    const glintCount = Math.max(2, Math.floor(tr.totalLength / spacing));
    const len = tr.totalLength;

    for (let k = 0; k < glintCount; k++) {
      const rawD = (elapsed * 52 + k * spacing) % len;
      const d = rawD < 0 ? rawD + len : rawD;
      const edgeFade = Math.min(1, d / 24, (len - d) / 24);
      if (edgeFade <= 0.02) continue;

      const gp = evalSplineAtDistance(tr.samples, len, d);
      const shimmer = (0.82 + 0.24 * Math.sin(elapsed * 4.4 + k * 1.9)) * edgeFade;

      // Soft emerald outer halo disc (ZERO shadowBlur!)
      c.fillStyle = `rgba(48, 242, 132, ${(0.34 * shimmer).toFixed(3)})`;
      c.beginPath();
      c.arc(gp.x, gp.y, 12.2, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = `rgba(182, 255, 214, ${(0.62 * shimmer).toFixed(3)})`;
      c.beginPath();
      c.arc(gp.x, gp.y, 6.4, 0, Math.PI * 2);
      c.fill();

      // Faceted bright emerald-mint diamond glint oriented along cleared track
      c.save();
      c.translate(gp.x, gp.y);
      c.rotate(Math.atan2(gp.ty, gp.tx));
      c.scale(shimmer, shimmer);

      c.fillStyle = '#eafff3';
      c.strokeStyle = '#145c36';
      c.lineWidth = 1.6;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(9.2, 0);
      c.lineTo(0, -5.6);
      c.lineTo(-9.2, 0);
      c.lineTo(0, 5.6);
      c.closePath();
      c.fill();
      c.stroke();

      // Inner crisp emerald jewel facet
      c.fillStyle = '#42ff8e';
      c.beginPath();
      c.moveTo(5.2, 0);
      c.lineTo(0, -2.8);
      c.lineTo(-5.2, 0);
      c.lineTo(0, 2.8);
      c.closePath();
      c.fill();

      // Tiny pure-white specular gleam
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-1.2, -0.8, 1.4, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  c.restore();
}

// ============================================================================
// ARTICULATED 2-CAR 2.5D STORYBOOK DEDOT EXPRESS + UPRIGHT DEDOT BEACON
// ============================================================================

export interface ArticulatedTrainPose {
  locoX: number;
  locoY: number;
  locoAngle: number;
  tenderX: number;
  tenderY: number;
  tenderAngle: number;
  facingDir: 1 | -1;
  wheelAngle: number;
  departing: boolean;
}

/**
 * Convert any world track tangent angle into a natural 2.5D upright local slope rotation
 * applied AFTER `c.scale(facingDir, 1)`, so both right-facing and left-facing cars tilt
 * faithfully along climbs, descents, and curves without ever flipping upside-down.
 */
function computeUprightSlope(ang: number): number {
  const tx = Math.cos(ang);
  const ty = Math.sin(ang);
  const raw = Math.atan2(ty, Math.abs(tx) * 0.72 + 0.34);
  return Math.max(-0.62, Math.min(0.62, raw));
}

/** Transform a car-local point `(lx, ly)` through `translate(ox, oy) * scale(dir, 1) * rotate(slope)`. */
function localToWorld(
  ox: number,
  oy: number,
  dir: 1 | -1,
  slope: number,
  lx: number,
  ly: number,
): { x: number; y: number } {
  const cos = Math.cos(slope);
  const sin = Math.sin(slope);
  const rx = lx * cos - ly * sin;
  const ry = lx * sin + ly * cos;
  return {
    x: ox + dir * rx,
    y: oy + ry,
  };
}

/** Draw a rotating 2.5D spoked steam-train wheel with counterweight & brass hub. */
function drawSpokedWheel(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  ang: number,
  rimFill: string,
  spokeCount: number,
  withCounterweight: boolean,
): void {
  // Outer steel tire
  c.fillStyle = '#3a2c4f';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.85;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Inner painted wheel rim band
  const innerR = r - 1.75;
  c.fillStyle = rimFill;
  c.beginPath();
  c.arc(cx, cy, innerR, 0, Math.PI * 2);
  c.fill();

  // Deep shadow recess behind spokes
  const holeR = Math.max(2.0, r - 2.9);
  c.fillStyle = '#241736';
  c.beginPath();
  c.arc(cx, cy, holeR, 0, Math.PI * 2);
  c.fill();

  // Subtle metallic counterweight crescent (makes wheel spin super legible even at 41% zoom!)
  if (withCounterweight) {
    c.fillStyle = '#a81832';
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, innerR - 0.25, ang + Math.PI - 0.62, ang + Math.PI + 0.62);
    c.closePath();
    c.fill();
  }

  // Animated rotating gleaming brass spokes
  c.strokeStyle = '#ffd766';
  c.lineWidth = r >= 6.9 ? 1.45 : 1.3;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < spokeCount; i++) {
    const a = ang + (i * Math.PI * 2) / spokeCount;
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * (innerR - 0.2), cy + Math.sin(a) * (innerR - 0.2));
  }
  c.stroke();

  // Inner rim ring outline for crispness
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.05;
  c.beginPath();
  c.arc(cx, cy, innerR, 0, Math.PI * 2);
  c.stroke();

  // Gleaming brass hub cap
  const hubR = r >= 6.9 ? 2.55 : 2.15;
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(cx, cy, hubR, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Tiny sunlit specular dot on hub
  c.fillStyle = '#fff9d6';
  c.beginPath();
  c.arc(cx - hubR * 0.28, cy - hubR * 0.3, Math.max(0.75, hubR * 0.32), 0, Math.PI * 2);
  c.fill();
}

/** Tiny cardboard-helmet Dedot peeking proudly out of the warm golden cab window. */
function drawTinyCardboardDedotInCab(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  departing: boolean,
): void {
  const bob = Math.sin(t * (departing ? 18 : 4.5)) * 0.55;
  c.save();
  c.translate(cx, cy + bob);

  // Cute crimson feather plume curving cheerfully from helmet top
  const plumeSway = Math.sin(t * (departing ? 16 : 5.2)) * 1.1;
  c.fillStyle = '#ff445e';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.25;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-0.5, -6.5);
  c.quadraticCurveTo(-5.8, -10.5 + plumeSway * 0.4, -7.2, -5.8 + plumeSway);
  c.quadraticCurveTo(-3.4, -6.2 + plumeSway * 0.3, 1.2, -6.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Tiny shoulders in blue-indigo tunic + cardboard collar
  c.fillStyle = '#4e3594';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(-4.6, 2.2, 9.2, 4.6, 2.2);
  c.fill();
  c.stroke();

  // Warm peach face peeking beneath cardboard visor
  c.fillStyle = '#ffdcb8';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(0.4, -0.3, 3.9, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Happy dark-ink eyes & cheerful rosy cheek
  c.fillStyle = MAP_INK;
  c.beginPath();
  c.arc(1.9, -0.5, 0.85, 0, Math.PI * 2);
  c.arc(-0.4, -0.5, 0.8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255, 118, 134, 0.65)';
  c.beginPath();
  c.arc(2.7, 0.9, 0.9, 0, Math.PI * 2);
  c.fill();

  // Homemade cardboard knight helmet crown & side cheek-guard
  const helmGrad = c.createLinearGradient(-4.5, -7, 5, -1);
  helmGrad.addColorStop(0, '#f0c98d');
  helmGrad.addColorStop(0.55, '#d6a05c');
  helmGrad.addColorStop(1, '#a87136');
  c.fillStyle = helmGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-4.6, -1.0);
  c.lineTo(-4.6, -5.6);
  c.quadraticCurveTo(0.2, -7.8, 5.2, -5.0);
  c.lineTo(5.6, -2.0);
  c.lineTo(-1.4, -2.1);
  c.lineTo(-2.6, 1.8);
  c.lineTo(-4.6, 1.5);
  c.closePath();
  c.fill();
  c.stroke();

  // Tiny golden brow star rivet on the cardboard helmet
  c.fillStyle = '#ffe57a';
  c.beginPath();
  c.arc(2.1, -4.1, 1.05, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

/** Crisp hand-drawn Canvas2D miniature golden-and-cream steam locomotive emblem for DEDOT pill. */
function drawMiniLocomotiveEmblem(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
): void {
  c.save();
  c.translate(cx, cy);

  // Tiny curling cream steam puffs rising from the mini chimney
  c.fillStyle = '#fff9df';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.25;
  c.beginPath();
  c.arc(5.4, -8.3, 1.6, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.beginPath();
  c.arc(1.9, -9.8, 2.1, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Mini cowcatcher nose
  c.fillStyle = '#ffd55e';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.45;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(7.4, -1.2);
  c.lineTo(11.3, 3.2);
  c.lineTo(7.0, 3.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Mini flared chimney
  c.fillStyle = '#ffe078';
  c.beginPath();
  c.moveTo(3.8, -3.2);
  c.lineTo(2.8, -6.9);
  c.lineTo(7.4, -6.9);
  c.lineTo(6.4, -3.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Mini horizontal boiler barrel
  const bGrad = c.createLinearGradient(0, -3.8, 0, 3.2);
  bGrad.addColorStop(0, '#fff8d4');
  bGrad.addColorStop(0.55, '#ffd762');
  bGrad.addColorStop(1, '#d99a26');
  c.fillStyle = bGrad;
  c.beginPath();
  c.roundRect(-2.6, -3.4, 10.6, 6.4, 2.0);
  c.fill();
  c.stroke();

  // Mini cab body + overhanging roof
  c.fillStyle = '#ffdf78';
  c.beginPath();
  c.roundRect(-9.2, -6.2, 7.2, 9.2, 1.5);
  c.fill();
  c.stroke();

  c.fillStyle = '#fff8dc';
  c.beginPath();
  c.roundRect(-10.4, -7.6, 9.2, 2.3, 1.1);
  c.fill();
  c.stroke();

  // Tiny crimson window cutout on mini cab
  c.fillStyle = '#b81834';
  c.beginPath();
  c.roundRect(-7.5, -4.5, 3.8, 3.2, 0.9);
  c.fill();

  // Two crisp mini circular driving wheels
  for (const wx of [-5.8, 4.0]) {
    c.fillStyle = '#fff5cc';
    c.strokeStyle = MAP_INK;
    c.lineWidth = 1.45;
    c.beginPath();
    c.arc(wx, 4.1, 2.65, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#c4203c';
    c.beginPath();
    c.arc(wx, 4.1, 1.0, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

/** Draw the Royal Indigo-and-Gold Coal Tender Car in its own articulated local frame (`x = -16..+16`). */
function drawTenderCar(
  c: CanvasRenderingContext2D,
  wheelAngle: number,
  tenderBounce: number,
  departing: boolean,
  t: number,
): void {
  // Subtle far-side background wheels (2.5D three-quarter depth)
  c.fillStyle = '#251938';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.5;
  for (const [bx, by, br] of [
    [-4.8, -5.0, 5.7],
    [11.2, -5.0, 5.7],
  ] as const) {
    c.beginPath();
    c.arc(bx, by, br, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Suspended tender body group
  c.save();
  c.translate(0, tenderBounce);

  // Fluttering crimson tail flag mounted at rear-left corner of tender
  const flagWave1 = Math.sin(t * (departing ? 15 : 5.4)) * 2.2;
  const flagWave2 = Math.sin(t * (departing ? 15 : 5.4) - 1.3) * 3.2;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.1;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-14.5, -26.5);
  c.lineTo(-15.5, -40.5);
  c.stroke();

  const flagGrad = c.createLinearGradient(-15.5, -40, -29, -34);
  flagGrad.addColorStop(0, '#ff5c74');
  flagGrad.addColorStop(1, '#c41634');
  c.fillStyle = flagGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.65;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-15.5, -39.8);
  c.quadraticCurveTo(-21.5, -41.5 + flagWave1, -28.0, -39.2 + flagWave2);
  c.lineTo(-25.0, -35.8 + flagWave2 * 0.7);
  c.lineTo(-27.5, -32.6 + flagWave2);
  c.quadraticCurveTo(-21.2, -34.2 + flagWave1, -15.2, -33.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Gold finial ball atop tail-flag mast
  c.fillStyle = '#ffdf75';
  c.beginPath();
  c.arc(-15.5, -41.0, 1.8, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Heaped glowing dark-indigo & starry gold coal nuggets piled on top of tender
  c.fillStyle = '#24163d';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-13.5, -26.5);
  c.quadraticCurveTo(-9.0, -35.5, -1.0, -36.5);
  c.quadraticCurveTo(8.0, -36.0, 13.5, -26.5);
  c.closePath();
  c.fill();
  c.stroke();

  for (const [cx, cy, cr, fill] of [
    [-7.5, -29.2, 4.2, '#352259'],
    [-1.2, -31.8, 4.9, '#432b70'],
    [5.8, -30.0, 4.4, '#321e54'],
    [10.2, -28.0, 3.4, '#472f75'],
    [-3.8, -27.8, 4.0, '#2c1b4a'],
  ] as const) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(cx, cy, cr, 0, Math.PI * 2);
    c.fill();
  }

  // Glowing starry gold coal nuggets nestled in the coal pile
  const coalGlowA = 0.65 + 0.35 * Math.sin(t * 6.2);
  const coalGlowB = 0.65 + 0.35 * Math.sin(t * 6.2 + 2.1);
  c.fillStyle = `rgba(255, 228, 102, ${coalGlowA.toFixed(2)})`;
  c.beginPath();
  c.arc(-4.2, -31.4, 2.2, 0, Math.PI * 2);
  c.arc(6.2, -31.2, 2.0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = `rgba(255, 249, 198, ${coalGlowB.toFixed(2)})`;
  c.beginPath();
  c.arc(0.8, -33.4, 1.8, 0, Math.PI * 2);
  c.arc(3.6, -28.6, 1.4, 0, Math.PI * 2);
  c.fill();

  // Royal indigo ribbed wood tender car body (x = -16..+16)
  const tenderBodyGrad = c.createLinearGradient(0, -28, 0, -6);
  tenderBodyGrad.addColorStop(0, '#6a44bd');
  tenderBodyGrad.addColorStop(0.45, '#4a2d8c');
  tenderBodyGrad.addColorStop(1, '#2f1864');
  c.fillStyle = tenderBodyGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(-16.0, -27.0, 32.0, 20.0, [3, 3, 2, 2]);
  c.fill();
  c.stroke();

  // Vertical ribbed timber planks on tender wall
  c.strokeStyle = 'rgba(26, 12, 52, 0.45)';
  c.lineWidth = 1.25;
  c.beginPath();
  for (const rx of [-10.5, -5.0, 5.0, 10.5]) {
    c.moveTo(rx, -25.5);
    c.lineTo(rx, -8.5);
  }
  c.stroke();

  // Flared upper gilded crown rim lip along top of tender
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.9;
  c.beginPath();
  c.roundRect(-17.6, -29.2, 35.2, 3.6, 1.6);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff4ba';
  c.fillRect(-16.2, -28.4, 32.4, 1.1);

  // Horizontal golden trim band across middle of tender
  c.fillStyle = '#ffcf56';
  c.fillRect(-14.8, -18.6, 29.6, 3.2);
  c.fillStyle = '#fff5bd';
  c.fillRect(-14.8, -18.3, 29.6, 1.0);

  // Gilded star crest medallion on tender side
  c.fillStyle = '#d62440';
  c.strokeStyle = '#ffdf75';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, -17.0, 5.4, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // 5-point gilded star inside crest
  c.fillStyle = '#fff5b8';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const sr = i % 2 === 0 ? 3.8 : 1.7;
    const sa = -Math.PI / 2 + (i * Math.PI) / 5;
    const sx = Math.cos(sa) * sr;
    const sy = -17.0 + Math.sin(sa) * sr;
    if (i === 0) c.moveTo(sx, sy);
    else c.lineTo(sx, sy);
  }
  c.closePath();
  c.fill();

  // Heavy dark-iron lower tender chassis beam
  c.fillStyle = '#2d1f42';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.9;
  c.beginPath();
  c.roundRect(-17.2, -11.4, 34.0, 4.6, 1.6);
  c.fill();
  c.stroke();

  // Front brass hitch clevis rivet at local (+16, -10)
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(16.0, -10.0, 2.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Tiny rear ruby tail lamp with subtle concentric lantern glow
  c.fillStyle = departing ? 'rgba(255, 84, 114, 0.34)' : 'rgba(255, 84, 114, 0.22)';
  c.beginPath();
  c.arc(-17.4, -11.8, departing ? 5.2 : 4.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ff4d66';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(-17.2, -11.8, 2.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffd8df';
  c.beginPath();
  c.arc(-17.7, -12.3, 0.75, 0, Math.PI * 2);
  c.fill();

  c.restore();

  // Subtle kinetic golden wheel spark glints when departing
  if (departing) {
    for (let i = 0; i < 2; i++) {
      const spPhase = (t * 4.8 + i * 0.48 + 0.15) % 1;
      const sx = 9 - spPhase * 26;
      const sy = 3.2 - Math.sin(spPhase * Math.PI) * 4.4;
      const sr = (1 - spPhase) * 2.1;
      c.fillStyle = `rgba(255, 242, 148, ${((1 - spPhase) * 0.85).toFixed(2)})`;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Two rotating spoked wheels at x = -8, +8, y = -3 (flush on rail at y = +3.3)
  drawSpokedWheel(c, -8.0, -3.0, 6.3, wheelAngle, '#5d3ba8', 6, false);
  drawSpokedWheel(c, 8.0, -3.0, 6.3, wheelAngle + 0.5, '#5d3ba8', 6, false);
}

/** Draw the Crimson-and-Brass Victorian Steam Locomotive in its own articulated local frame (`x = -16..+36`). */
function drawLocomotiveEngine(
  c: CanvasRenderingContext2D,
  wheelAngle: number,
  bodyBounce: number,
  departing: boolean,
  t: number,
): void {
  // Subtle far-side background wheels (2.5D three-quarter depth)
  c.fillStyle = '#251938';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.5;
  for (const [bx, by, br] of [
    [-6.8, -5.8, 6.4],
    [8.2, -5.0, 5.6],
    [22.0, -5.0, 5.6],
  ] as const) {
    c.beginPath();
    c.arc(bx, by, br, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Warm golden headlamp beam cone fanning forward along track direction
  const beamY = -28.0 + bodyBounce;
  const beamReach = departing ? 108 : 90;
  const beamGrad = c.createRadialGradient(30, beamY, 3, 64, beamY + 10, beamReach * 0.62);
  beamGrad.addColorStop(
    0,
    departing ? 'rgba(255, 250, 192, 0.78)' : 'rgba(255, 246, 178, 0.60)',
  );
  beamGrad.addColorStop(
    0.52,
    departing ? 'rgba(255, 232, 128, 0.32)' : 'rgba(255, 228, 120, 0.22)',
  );
  beamGrad.addColorStop(1, 'rgba(255, 224, 108, 0)');
  c.fillStyle = beamGrad;
  c.beginPath();
  c.moveTo(29.5, beamY - 4);
  c.lineTo(beamReach, beamY - 22);
  c.lineTo(beamReach, beamY + 32);
  c.lineTo(29.5, beamY + 4);
  c.closePath();
  c.fill();

  const innerBeam = c.createLinearGradient(29.5, beamY, beamReach * 0.84, beamY + 8);
  innerBeam.addColorStop(0, 'rgba(255, 255, 230, 0.56)');
  innerBeam.addColorStop(1, 'rgba(255, 248, 190, 0)');
  c.fillStyle = innerBeam;
  c.beginPath();
  c.moveTo(29.5, beamY - 2);
  c.lineTo(beamReach * 0.84, beamY - 9);
  c.lineTo(beamReach * 0.84, beamY + 19);
  c.lineTo(29.5, beamY + 2);
  c.closePath();
  c.fill();

  // Suspended locomotive body group
  c.save();
  c.translate(0, bodyBounce);

  // A. Striped Gold-and-Crimson Slanted Cowcatcher at the prow (x = +26.5..+38.5, y = -11.8..+1.0)
  c.save();
  c.beginPath();
  c.moveTo(26.5, -11.8);
  c.lineTo(31.8, -10.4);
  c.lineTo(38.6, 1.0);
  c.lineTo(26.5, 1.0);
  c.closePath();
  c.fillStyle = '#d62440';
  c.fill();

  c.save();
  c.clip();
  c.fillStyle = '#ffd252';
  for (let i = 0; i < 4; i++) {
    const sx = 26.5 + i * 3.4;
    c.beginPath();
    c.moveTo(sx, -13);
    c.lineTo(sx + 1.8, -13);
    c.lineTo(sx + 5.2, 2);
    c.lineTo(sx + 3.4, 2);
    c.closePath();
    c.fill();
  }
  c.fillStyle = 'rgba(255, 250, 214, 0.42)';
  c.beginPath();
  c.moveTo(30.8, -10.7);
  c.lineTo(33.0, -10.0);
  c.lineTo(39.0, 1.2);
  c.lineTo(36.8, 1.2);
  c.closePath();
  c.fill();
  c.restore();

  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(26.5, -11.8);
  c.lineTo(31.8, -10.4);
  c.lineTo(38.6, 1.0);
  c.lineTo(26.5, 1.0);
  c.closePath();
  c.stroke();
  c.restore();

  // B. Lower Dark-Iron Running Board Frame & Front Steam Cylinder Chest
  c.fillStyle = '#332547';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.roundRect(-15.5, -11.6, 45.2, 5.2, 2.0);
  c.fill();
  c.stroke();

  // Gold trim stripe along the running board
  c.fillStyle = '#ffcf56';
  c.fillRect(-14.2, -10.6, 42.6, 1.6);

  // Rear brass hitch clevis rivet at local (-14, -10)
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(-14.0, -10.0, 2.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Brass-capped front steam piston cylinder chest
  c.fillStyle = '#2d2042';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.85;
  c.beginPath();
  c.roundRect(19.0, -10.0, 8.8, 7.2, 2.2);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.fillRect(25.6, -9.0, 1.9, 5.2);

  // C. Cylindrical Crimson Lacquered Iron Boiler (x = +2.2..+25.5, y = -31.8..-9.2)
  const boilerGrad = c.createLinearGradient(0, -32.0, 0, -9.0);
  boilerGrad.addColorStop(0, '#ff8090');
  boilerGrad.addColorStop(0.26, '#eb324e');
  boilerGrad.addColorStop(0.62, '#d62440');
  boilerGrad.addColorStop(1, '#821024');
  c.fillStyle = boilerGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(2.2, -31.8, 23.4, 22.6, [5, 4, 3, 3]);
  c.fill();
  c.stroke();

  // Glossy lacquered sunlight streak along upper barrel curve
  c.fillStyle = 'rgba(255, 232, 238, 0.44)';
  c.beginPath();
  c.roundRect(4.0, -29.4, 18.2, 3.6, 1.8);
  c.fill();

  // Three gleaming curved vertical brass boiler bands (3/4 cylindrical curve)
  for (const bx of [7.2, 13.0, 18.8]) {
    c.strokeStyle = MAP_INK;
    c.lineWidth = 4.0;
    c.beginPath();
    c.moveTo(bx, -31.4);
    c.quadraticCurveTo(bx + 2.4, -20.5, bx, -9.6);
    c.stroke();

    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(bx, -31.2);
    c.quadraticCurveTo(bx + 2.4, -20.5, bx, -9.8);
    c.stroke();

    c.strokeStyle = '#fff8c8';
    c.lineWidth = 1.05;
    c.beginPath();
    c.moveTo(bx + 0.4, -29.8);
    c.quadraticCurveTo(bx + 1.7, -26.0, bx + 1.3, -22.6);
    c.stroke();
  }

  // Polished brass boiler handrail
  c.strokeStyle = '#ffe588';
  c.lineWidth = 1.45;
  c.beginPath();
  c.moveTo(3.4, -23.8);
  c.lineTo(22.4, -23.8);
  c.stroke();

  // D. Brass Whistle, Round Steam Dome & Swinging Brass Bell atop Boiler
  c.fillStyle = '#ffe078';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.45;
  c.beginPath();
  c.roundRect(4.6, -38.2, 2.6, 6.8, 1.1);
  c.fill();
  c.stroke();

  // Round brass steam dome (centered at x = +9.8)
  const domeGrad = c.createRadialGradient(8.4, -38.4, 1.1, 9.8, -35.2, 6.8);
  domeGrad.addColorStop(0, '#fff9cc');
  domeGrad.addColorStop(0.5, '#ffd052');
  domeGrad.addColorStop(1, '#b57416');
  c.fillStyle = domeGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.9;
  c.beginPath();
  c.moveTo(5.6, -31.2);
  c.lineTo(5.6, -35.8);
  c.arc(9.8, -35.8, 4.2, Math.PI, 0);
  c.lineTo(14.0, -31.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Flared dome base collar
  c.fillStyle = '#e8a82e';
  c.beginPath();
  c.roundRect(4.9, -32.2, 9.8, 2.1, 1.0);
  c.fill();
  c.stroke();

  // Mounted golden brass bell with swinging clapper (centered at x = +16.2)
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(14.0, -31.2);
  c.lineTo(14.0, -37.6);
  c.lineTo(18.6, -37.6);
  c.lineTo(18.6, -31.2);
  c.stroke();

  const bellSwing = departing ? Math.sin(t * 14) * 0.26 : Math.sin(t * 3.1) * 0.06;
  c.save();
  c.translate(16.3, -37.2);
  c.rotate(bellSwing);
  const bellGrad = c.createLinearGradient(-3.2, 0, 3.2, 5.2);
  bellGrad.addColorStop(0, '#fff7c4');
  bellGrad.addColorStop(0.55, '#ffd052');
  bellGrad.addColorStop(1, '#b87616');
  c.fillStyle = bellGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.45;
  c.beginPath();
  c.moveTo(-1.6, 0);
  c.lineTo(1.6, 0);
  c.quadraticCurveTo(2.2, 3.0, 3.3, 4.9);
  c.lineTo(-3.3, 4.9);
  c.quadraticCurveTo(-2.2, 3.0, -1.6, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();

  // E. Dark Smokebox Front Cap (x = +20.4..+28.0) with Riveted Brass Face Plate
  const smokeGrad = c.createLinearGradient(0, -32.0, 0, -9.0);
  smokeGrad.addColorStop(0, '#53456b');
  smokeGrad.addColorStop(0.35, '#342847');
  smokeGrad.addColorStop(1, '#1a1229');
  c.fillStyle = smokeGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(20.4, -32.0, 7.6, 22.8, [3, 5, 5, 3]);
  c.fill();
  c.stroke();

  // 3/4 oval front smokebox door with gleaming riveted brass face plate
  c.fillStyle = '#241a36';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.ellipse(27.0, -20.5, 4.0, 10.2, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = '#ffcf56';
  c.lineWidth = 1.55;
  c.beginPath();
  c.ellipse(27.2, -20.5, 2.6, 7.5, 0, 0, Math.PI * 2);
  c.stroke();

  c.fillStyle = '#fff2b0';
  for (const ry of [-26.0, -23.0, -18.0, -15.0]) {
    c.beginPath();
    c.arc(28.0, ry, 0.72, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.25;
  c.beginPath();
  c.arc(27.7, -20.5, 2.0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // F. Tall Flared Victorian Smokestack centered at local (x = +23, y = -46)
  const stackGrad = c.createLinearGradient(17, -38, 29, -38);
  stackGrad.addColorStop(0, '#5a4b75');
  stackGrad.addColorStop(0.42, '#342847');
  stackGrad.addColorStop(1, '#1a1229');
  c.fillStyle = stackGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(20.0, -29.2);
  c.quadraticCurveTo(20.2, -37.2, 16.8, -46.2);
  c.lineTo(29.2, -46.2);
  c.quadraticCurveTo(25.8, -37.2, 26.0, -29.2);
  c.closePath();
  c.fill();
  c.stroke();

  // Brass collar band around lower chimney neck
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.45;
  c.beginPath();
  c.roundRect(19.2, -33.0, 7.6, 2.7, 1.1);
  c.fill();
  c.stroke();

  // Wide gleaming golden brass crown rim at smokestack top (centered at x = +23, y = -46.6)
  const crownGrad = c.createLinearGradient(16.0, -47.0, 30.0, -47.0);
  crownGrad.addColorStop(0, '#fff7c4');
  crownGrad.addColorStop(0.5, '#ffd052');
  crownGrad.addColorStop(1, '#b87616');
  c.fillStyle = crownGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.95;
  c.beginPath();
  c.ellipse(23.0, -46.6, 7.2, 2.6, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Inner chimney flue opening (warm ember glow when departing)
  c.fillStyle = departing ? '#ff943b' : '#211633';
  c.beginPath();
  c.ellipse(23.0, -46.6, 4.1, 1.3, 0, 0, Math.PI * 2);
  c.fill();

  // G. Bright Glowing Brass Headlamp mounted on Front Smokebox (x = +29.5, y = -28)
  c.fillStyle = departing ? 'rgba(255, 236, 132, 0.42)' : 'rgba(255, 236, 132, 0.28)';
  c.beginPath();
  c.arc(29.8, -28.0, departing ? 8.2 : 6.6, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.75;
  c.beginPath();
  c.roundRect(25.2, -31.6, 5.2, 6.6, 1.7);
  c.fill();
  c.stroke();

  c.fillStyle = '#fffef0';
  c.strokeStyle = '#ffcf56';
  c.lineWidth = 1.35;
  c.beginPath();
  c.ellipse(30.4, -28.3, 2.0, 3.0, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // H. Carved Walnut & Gold Engineer Cab (x = -16.0..+3.6, y = -42..-8.5)
  const cabWallGrad = c.createLinearGradient(-16, -42, 4, -8);
  cabWallGrad.addColorStop(0, '#cc7f3b');
  cabWallGrad.addColorStop(0.5, '#995422');
  cabWallGrad.addColorStop(1, '#5e2e0f');
  c.fillStyle = cabWallGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(-16.0, -42.0, 19.6, 33.4, [3, 3, 2, 2]);
  c.fill();
  c.stroke();

  // Lower crimson-and-gold cab wainscot trim panel
  c.fillStyle = '#b81a34';
  c.fillRect(-14.8, -16.8, 17.2, 7.0);
  c.fillStyle = '#ffcf56';
  c.fillRect(-14.8, -18.1, 17.2, 2.1);
  c.fillStyle = '#fff5bd';
  c.fillRect(-14.8, -17.8, 17.2, 0.8);

  // Subtle carved walnut panel bevel lines
  c.strokeStyle = 'rgba(255, 222, 172, 0.34)';
  c.lineWidth = 1.15;
  c.beginPath();
  c.moveTo(-13.8, -39.2);
  c.lineTo(-13.8, -19.2);
  c.moveTo(1.5, -39.2);
  c.lineTo(1.5, -19.2);
  c.stroke();

  // Arched glowing warm golden cab window (centered at x = -6.2)
  const winCx = -6.2;
  const winR = 6.0;
  const winGrad = c.createLinearGradient(winCx, -36, winCx, -20);
  winGrad.addColorStop(0, '#fffce0');
  winGrad.addColorStop(0.55, '#ffe070');
  winGrad.addColorStop(1, '#f29e24');
  c.fillStyle = winGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(winCx - winR, -20.0);
  c.lineTo(winCx - winR, -30.8);
  c.arc(winCx, -30.8, winR, Math.PI, 0);
  c.lineTo(winCx + winR, -20.0);
  c.closePath();
  c.fill();
  c.stroke();

  // Gilded arch trim frame around cab window
  c.strokeStyle = '#ffdf75';
  c.lineWidth = 1.15;
  c.beginPath();
  c.moveTo(winCx - (winR - 1.1), -21.2);
  c.lineTo(winCx - (winR - 1.1), -30.8);
  c.arc(winCx, -30.8, winR - 1.1, Math.PI, 0);
  c.lineTo(winCx + (winR - 1.1), -21.2);
  c.stroke();

  // Tiny cardboard-helmet Dedot peeking proudly out the cab window
  c.save();
  c.beginPath();
  c.moveTo(winCx - (winR - 0.7), -20.6);
  c.lineTo(winCx - (winR - 0.7), -30.8);
  c.arc(winCx, -30.8, winR - 0.7, Math.PI, 0);
  c.lineTo(winCx + (winR - 0.7), -20.6);
  c.closePath();
  c.clip();
  drawTinyCardboardDedotInCab(c, winCx, -25.4, t, departing);
  c.restore();

  // Golden window sill ledge beneath Dedot
  c.fillStyle = '#ffcf56';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.45;
  c.beginPath();
  c.roundRect(winCx - 7.0, -20.8, 14.0, 2.6, 1.1);
  c.fill();
  c.stroke();

  // Scalloped royal-crimson & gold cab roof canopy overhang
  const roofGrad = c.createLinearGradient(winCx, -47.0, winCx, -39.0);
  roofGrad.addColorStop(0, '#ff6a80');
  roofGrad.addColorStop(0.5, '#d62440');
  roofGrad.addColorStop(1, '#8c1127');
  c.fillStyle = roofGrad;
  c.strokeStyle = MAP_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-18.4, -40.2);
  c.quadraticCurveTo(winCx, -48.6, 6.2, -40.2);
  c.lineTo(6.2, -38.5);
  c.lineTo(-18.4, -38.5);
  c.closePath();
  c.fill();
  c.stroke();

  // Gleaming golden scalloped eaves trim along cab roof overhang
  c.fillStyle = '#ffdf75';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const scx = -15.8 + i * 4.8;
    c.beginPath();
    c.arc(scx, -38.5, 2.45, 0, Math.PI);
    c.fill();
    c.stroke();
  }

  // Little gilded finial knob atop the cab canopy crown
  c.fillStyle = '#ffe57a';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(winCx, -45.6, 2.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.restore();

  // Subtle kinetic golden wheel spark glints when departing
  if (departing) {
    for (let i = 0; i < 3; i++) {
      const spPhase = (t * 4.5 + i * 0.33) % 1;
      const sx = 22 - spPhase * 38;
      const sy = 3.2 - Math.sin(spPhase * Math.PI) * 5.0;
      const sr = (1 - spPhase) * 2.3;
      c.fillStyle = `rgba(255, 242, 148, ${((1 - spPhase) * 0.9).toFixed(2)})`;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }

  // 3 spinning spoked driving wheels (x = -10, +5, +19, y = -3; rear driver slightly taller & flush at y = +3.3)
  const rearWheelX = -10.0;
  const rearWheelY = -3.7;
  const midWheelX = 5.0;
  const midWheelY = -3.0;
  const frontWheelX = 19.0;
  const frontWheelY = -3.0;

  drawSpokedWheel(c, rearWheelX, rearWheelY, 7.0, wheelAngle, '#d62440', 8, true);
  drawSpokedWheel(c, midWheelX, midWheelY, 6.3, wheelAngle, '#d62440', 6, true);
  drawSpokedWheel(c, frontWheelX, frontWheelY, 6.3, wheelAngle, '#d62440', 6, true);

  // Gleaming steel & brass animated reciprocating side piston connecting rod
  const px = Math.cos(wheelAngle) * 2.65;
  const py = Math.sin(wheelAngle) * 2.65;
  const rx1 = rearWheelX + px;
  const ry1 = rearWheelY + py;
  const rx2 = midWheelX + px;
  const ry2 = midWheelY + py;
  const rx3 = frontWheelX + px;
  const ry3 = frontWheelY + py;

  // Main steel drive rod from front steam cylinder chest to middle crankpin
  const cylX = 23.6;
  const cylY = -6.4 + bodyBounce;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(cylX, cylY);
  c.lineTo(rx2, ry2);
  c.stroke();

  c.strokeStyle = '#e6eaf2';
  c.lineWidth = 1.9;
  c.beginPath();
  c.moveTo(cylX, cylY);
  c.lineTo(rx2, ry2);
  c.stroke();

  // Horizontal brass coupling side rod linking all 3 driving wheel crankpins
  c.strokeStyle = MAP_INK;
  c.lineWidth = 4.6;
  c.beginPath();
  c.moveTo(rx1, ry1);
  c.lineTo(rx2, ry2);
  c.lineTo(rx3, ry3);
  c.stroke();

  c.strokeStyle = departing ? '#ffe882' : '#f2c95c';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(rx1, ry1);
  c.lineTo(rx2, ry2);
  c.lineTo(rx3, ry3);
  c.stroke();

  c.strokeStyle = '#fffbe0';
  c.lineWidth = 0.85;
  c.beginPath();
  c.moveTo(rx1, ry1 - 0.45);
  c.lineTo(rx2, ry2 - 0.45);
  c.lineTo(rx3, ry3 - 0.45);
  c.stroke();

  // Gleaming brass crankpin bosses on all 3 driving wheels
  for (const [cx, cy] of [
    [rx1, ry1],
    [rx2, ry2],
    [rx3, ry3],
  ] as const) {
    c.fillStyle = '#ffe57a';
    c.strokeStyle = MAP_INK;
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(cx, cy, 2.0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}

/**
 * Draw the articulated 2-car 2.5D Dedot Express (Coal Tender + Steam Locomotive)
 * bending smoothly along any railway curve and slope, and return the exact world
 * coordinates of the moving smokestack mouth for steam particle spawning.
 */
export function drawArticulatedDedotTrain(
  c: CanvasRenderingContext2D,
  pose: ArticulatedTrainPose,
  t: number,
): { smokeX: number; smokeY: number } {
  const dir = pose.facingDir;
  const locoSlope = computeUprightSlope(pose.locoAngle);
  const tenderSlope = computeUprightSlope(pose.tenderAngle);

  const bodyBounce = pose.departing ? Math.sin(t * 24) * 1.4 : Math.sin(t * 4.2) * 0.7;
  const tenderBounce = bodyBounce * 0.82;

  // Exact world hitch points connecting Tender (+16, -10) to Locomotive (-14, -10)
  const locoHitch = localToWorld(
    pose.locoX,
    pose.locoY,
    dir,
    locoSlope,
    -14,
    -10 + bodyBounce,
  );
  const tenderHitch = localToWorld(
    pose.tenderX,
    pose.tenderY,
    dir,
    tenderSlope,
    16,
    -10 + tenderBounce,
  );

  // --------------------------------------------------------------------------
  // STEP A. WARM GOLDEN BACKLIGHT HALO + INDEPENDENT GROUNDED CAR SHADOWS
  // --------------------------------------------------------------------------
  const midX = (pose.locoX + pose.tenderX) * 0.5;
  const midY = (pose.locoY + pose.tenderY) * 0.5;
  const haloR = pose.departing ? 74 : 65 + Math.sin(t * 3.5) * 4.5;
  const haloGrad = c.createRadialGradient(midX, midY - 18, 10, midX, midY - 18, haloR);
  haloGrad.addColorStop(
    0,
    pose.departing ? 'rgba(255, 236, 128, 0.62)' : 'rgba(255, 238, 138, 0.54)',
  );
  haloGrad.addColorStop(0.58, 'rgba(255, 214, 86, 0.22)');
  haloGrad.addColorStop(1, 'rgba(255, 214, 86, 0)');
  c.fillStyle = haloGrad;
  c.beginPath();
  c.arc(midX, midY - 18, haloR, 0, Math.PI * 2);
  c.fill();

  // Independent grounded directional shadow under Tender (aligned with tenderSlope)
  c.save();
  c.translate(pose.tenderX, pose.tenderY);
  c.scale(dir, 1);
  c.rotate(tenderSlope);
  c.fillStyle = 'rgba(32, 16, 52, 0.16)';
  c.beginPath();
  c.ellipse(0, 5.2, 22.5, 6.4, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(32, 16, 52, 0.34)';
  c.beginPath();
  c.ellipse(0, 3.8, 18.8, 4.4, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Independent grounded directional shadow under Locomotive (aligned with locoSlope)
  c.save();
  c.translate(pose.locoX, pose.locoY);
  c.scale(dir, 1);
  c.rotate(locoSlope);
  c.fillStyle = 'rgba(32, 16, 52, 0.16)';
  c.beginPath();
  c.ellipse(9, 5.4, 33.5, 7.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(32, 16, 52, 0.34)';
  c.beginPath();
  c.ellipse(9, 4.0, 28.5, 5.0, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // --------------------------------------------------------------------------
  // STEP B. DYNAMIC ARTICULATED FORGED IRON COUPLING DRAWBAR IN WORLD SPACE
  // --------------------------------------------------------------------------
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Dark ink casing of the coupling drawbar
  c.strokeStyle = MAP_INK;
  c.lineWidth = 7.4;
  c.beginPath();
  c.moveTo(tenderHitch.x, tenderHitch.y);
  c.lineTo(locoHitch.x, locoHitch.y);
  c.stroke();

  // Forged dark-iron drawbar beam core
  c.strokeStyle = '#3c2c54';
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(tenderHitch.x, tenderHitch.y);
  c.lineTo(locoHitch.x, locoHitch.y);
  c.stroke();

  // Sunlit steel bevel glint along the drawbar
  c.strokeStyle = '#a896c4';
  c.lineWidth = 1.35;
  c.beginPath();
  c.moveTo(tenderHitch.x, tenderHitch.y - 0.6);
  c.lineTo(locoHitch.x, locoHitch.y - 0.6);
  c.stroke();

  // Central articulated brass swivel knuckle at drawbar midpoint
  const hitchMidX = (tenderHitch.x + locoHitch.x) * 0.5;
  const hitchMidY = (tenderHitch.y + locoHitch.y) * 0.5;
  c.fillStyle = '#e8b33c';
  c.strokeStyle = MAP_INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(hitchMidX, hitchMidY, 2.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Gleaming brass coupling pins at BOTH ends
  for (const pin of [tenderHitch, locoHitch]) {
    c.fillStyle = '#ffcf56';
    c.strokeStyle = MAP_INK;
    c.lineWidth = 1.45;
    c.beginPath();
    c.arc(pin.x, pin.y, 2.7, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#fff9d6';
    c.beginPath();
    c.arc(pin.x - 0.7, pin.y - 0.7, 0.85, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // --------------------------------------------------------------------------
  // STEP C. ROYAL INDIGO-AND-GOLD COAL TENDER CAR (ARTICULATED ON tenderSlope)
  // --------------------------------------------------------------------------
  c.save();
  c.translate(pose.tenderX, pose.tenderY);
  c.scale(dir, 1);
  c.rotate(tenderSlope);
  drawTenderCar(c, pose.wheelAngle, tenderBounce, pose.departing, t);
  c.restore();

  // --------------------------------------------------------------------------
  // STEP D. CRIMSON-AND-BRASS STEAM LOCOMOTIVE (ARTICULATED ON locoSlope)
  // --------------------------------------------------------------------------
  c.save();
  c.translate(pose.locoX, pose.locoY);
  c.scale(dir, 1);
  c.rotate(locoSlope);
  drawLocomotiveEngine(c, pose.wheelAngle, bodyBounce, pose.departing, t);
  c.restore();

  // --------------------------------------------------------------------------
  // STEP E. EXACT WORLD COORDINATES OF MOVING SMOKESTACK MOUTH (+23, -47)
  // --------------------------------------------------------------------------
  const smokeWorld = localToWorld(
    pose.locoX,
    pose.locoY,
    dir,
    locoSlope,
    23,
    -47 + bodyBounce,
  );

  // --------------------------------------------------------------------------
  // STEP F. UPRIGHT BOBBING CRIMSON-GOLD "DEDOT" POINTER PENNANT (ZERO EMOJI!)
  // --------------------------------------------------------------------------
  if (!pose.departing) {
    c.save();
    const bob = Math.sin(t * 3.6) * 4.2;
    c.translate(pose.locoX, pose.locoY - 88 + bob);

    const hw = 54;
    const hh = 15.5;
    const r = hh;
    const tipY = hh + 8.5;

    // Grounded drop silhouette beneath pennant for crisp contrast over snow/sand/sky
    c.fillStyle = 'rgba(28, 14, 48, 0.28)';
    c.beginPath();
    c.moveTo(-hw + r, -hh + 3.5);
    c.lineTo(hw - r, -hh + 3.5);
    c.arc(hw - r, 3.5, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(8.5, hh + 3.5);
    c.lineTo(0, tipY + 3.5);
    c.lineTo(-8.5, hh + 3.5);
    c.lineTo(-hw + r, hh + 3.5);
    c.arc(-hw + r, 3.5, r, Math.PI / 2, (Math.PI * 3) / 2);
    c.closePath();
    c.fill();

    // Unified seamless capsule + downward pointer silhouette (ZERO internal seam!)
    const badgeGrad = c.createLinearGradient(0, -hh, 0, tipY);
    badgeGrad.addColorStop(0, '#f7435f');
    badgeGrad.addColorStop(0.58, '#de2342');
    badgeGrad.addColorStop(1, '#ad1430');

    c.fillStyle = badgeGrad;
    c.strokeStyle = MAP_INK;
    c.lineWidth = 3.2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-hw + r, -hh);
    c.lineTo(hw - r, -hh);
    c.arc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(8.5, hh);
    c.lineTo(0, tipY);
    c.lineTo(-8.5, hh);
    c.lineTo(-hw + r, hh);
    c.arc(-hw + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2);
    c.closePath();
    c.fill();
    c.stroke();

    // Subtle top glossy rim highlight
    c.fillStyle = 'rgba(255, 224, 230, 0.26)';
    c.beginPath();
    c.roundRect(-hw + 12, -hh + 2.8, (hw - 12) * 2, 7.0, 999);
    c.fill();

    // Inner stitched golden border trim
    c.strokeStyle = '#ffdf75';
    c.lineWidth = 1.65;
    c.beginPath();
    c.roundRect(-hw + 4.0, -hh + 3.4, (hw - 4.0) * 2, (hh - 3.4) * 2, 999);
    c.stroke();

    // Hand-drawn Canvas2D miniature golden-and-cream steam locomotive emblem on the left
    drawMiniLocomotiveEmblem(c, -27.5, 1.5);

    // Crisp bold "DEDOT" text beside the emblem (ZERO emoji!)
    c.font = '700 15px "DynaPuff", "Mali", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.lineWidth = 3.2;
    c.strokeStyle = 'rgba(43, 22, 62, 0.85)';
    c.strokeText('DEDOT', -10.5, 0.8);
    c.fillStyle = '#fff9e0';
    c.fillText('DEDOT', -10.5, 0.8);

    c.restore();
  }

  return { smokeX: smokeWorld.x, smokeY: smokeWorld.y };
}

/**
 * Backward-compatible wrapper calling `drawArticulatedDedotTrain` with a synthetic
 * trailing tender car behind `(x, y)` along `-angle`.
 */
export function drawMapDedotLocomotive(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  departing: boolean,
  t: number,
): void {
  const facingDir: 1 | -1 = Math.cos(angle) < -0.18 ? -1 : 1;
  const carSpacing = 39;
  drawArticulatedDedotTrain(
    c,
    {
      locoX: x,
      locoY: y,
      locoAngle: angle,
      tenderX: x - Math.cos(angle) * carSpacing,
      tenderY: y - Math.sin(angle) * carSpacing,
      tenderAngle: angle,
      facingDir,
      wheelAngle: t * (departing ? 16 : 2.2),
      departing,
    },
    t,
  );
}
