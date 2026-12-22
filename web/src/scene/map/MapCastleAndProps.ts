/**
 * Grand Toybox Royal Castle, Water-Anchored Coastal Harbors & 52 Bespoke Biome Props
 * "Dedot: Derail the Error"
 *
 * 100% pure procedural Canvas2D storybook art:
 *  - Canvas2D vektor prosedural ringan (tanpa shadowBlur/ctx.filter agar stabil 60 FPS)
 *  - Consistent top-left warm sunlight & dual-layer lower-right cast shadows
 *  - Crisp #2b163e storybook ink contours & warm craft-cardboard/royal palette
 *  - Completely standalone alongside WorldMapData.ts
 */

import type { CoastalHarbor, WorldProp } from '../WorldMapData.ts';

const INK = '#2b163e';

// ============================================================================
// PUBLIC ANCHOR CONTRACTS FOR LIVING WORLD OVERLAYS
// ============================================================================

export interface WindmillAnchor {
  x: number;
  y: number;
  hubX: number;
  hubY: number;
  scale: number;
  regionStage: number;
}

export interface ChimneyAnchor {
  x: number;
  y: number;
  regionStage: number;
}

export interface LighthouseAnchor {
  x: number;
  y: number;
  beamX: number;
  beamY: number;
  scale: number;
  regionStage: number;
}

export interface SwayAnchor {
  x: number;
  y: number;
  scale: number;
  kind: 'palm' | 'flag' | 'tree';
  color: string;
  regionStage: number;
  phase: number;
}

export interface BakedPropAnchors {
  windmills: WindmillAnchor[];
  chimneys: ChimneyAnchor[];
  lighthouses: LighthouseAnchor[];
  sways: SwayAnchor[];
}

// ============================================================================
// LOCAL GROUNDING & STORYBOOK MICRO-PRIMITIVES
// ============================================================================

/** Consistent dual-layer lower-right cast shadow matching sunlit upper-left illumination. */
function drawGroundedShadow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  c.fillStyle = 'rgba(26, 12, 48, 0.13)';
  c.beginPath();
  c.ellipse(x + rx * 0.58, y + ry * 0.48, rx * 1.24, ry * 1.06, 0.23, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(26, 12, 48, 0.29)';
  c.beginPath();
  c.ellipse(x + rx * 0.42, y + ry * 0.33, rx * 1.04, ry * 0.86, 0.21, 0, Math.PI * 2);
  c.fill();
}

/** Draw a smoothly undulating split-tail silk pennant atop a gilded mast. */
function drawSilkPennant(
  c: CanvasRenderingContext2D,
  poleX: number,
  poleBaseY: number,
  poleHeight: number,
  flagLen: number,
  flagH: number,
  colLight: string,
  colDark: string,
  wavePhase: number,
  dir: 1 | -1 = 1,
): void {
  const topY = poleBaseY - poleHeight;
  const w1 = Math.sin(wavePhase) * 2.8;
  const w2 = Math.sin(wavePhase - 1.15) * 4.0;

  // Pole mast
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(poleX, poleBaseY);
  c.lineTo(poleX, topY - 2);
  c.stroke();

  // Flowing swallowtail silk flag
  const fg = c.createLinearGradient(poleX, topY, poleX + dir * flagLen, topY + flagH);
  fg.addColorStop(0, colLight);
  fg.addColorStop(1, colDark);
  c.fillStyle = fg;
  c.strokeStyle = INK;
  c.lineWidth = 1.9;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(poleX, topY + 1);
  c.quadraticCurveTo(
    poleX + dir * flagLen * 0.52,
    topY - 2 + w1,
    poleX + dir * flagLen,
    topY + 2 + w2,
  );
  c.lineTo(poleX + dir * flagLen * 0.78, topY + flagH * 0.52 + w2 * 0.7);
  c.lineTo(poleX + dir * flagLen * 0.96, topY + flagH + w2);
  c.quadraticCurveTo(
    poleX + dir * flagLen * 0.48,
    topY + flagH - 1 + w1,
    poleX,
    topY + flagH,
  );
  c.closePath();
  c.fill();
  c.stroke();

  // Subtle gilded hem highlight
  c.strokeStyle = 'rgba(255, 246, 200, 0.55)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(poleX + dir * 2, topY + 3.2);
  c.quadraticCurveTo(
    poleX + dir * flagLen * 0.46,
    topY + 1 + w1,
    poleX + dir * flagLen * 0.84,
    topY + 3.6 + w2 * 0.85,
  );
  c.stroke();

  // Golden finial bead on pole tip
  c.fillStyle = '#ffe066';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(poleX, topY - 2.5, 2.7, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

/** Bare gilded mast + finial bead used when live wind-sway overlay draws the fluttering pennant. */
function drawBareFlagpole(
  c: CanvasRenderingContext2D,
  poleX: number,
  poleBaseY: number,
  poleHeight: number,
): void {
  const topY = poleBaseY - poleHeight;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(poleX, poleBaseY);
  c.lineTo(poleX, topY - 2);
  c.stroke();

  c.fillStyle = '#ffe066';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(poleX, topY - 2.5, 2.7, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

/** Tiny 4-point storybook sparkle star (zero shadowBlur). */
function drawSparkleStar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  c.closePath();
  c.fill();
}

// ============================================================================
// 1. GRAND MULTI-TIERED STORYBOOK ROYAL CASTLE ("ISTANA MAINAN DEDOT")
// ============================================================================

function drawCastleRailwayPortal(
  c: CanvasRenderingContext2D,
  side: -1 | 1,
  t: number,
): void {
  const px = side * 96;
  const py = -3;
  const flicker = 0.86 + Math.sin(t * 7.8 + side * 2.3) * 0.14;

  c.save();

  // Connecting stepped stone curtain wing linking main bastion to viaduct gatehouse
  const wingX0 = side === -1 ? -96 : 44;
  const wingW = 52;
  const wingG = c.createLinearGradient(wingX0, -36, wingX0 + wingW, 12);
  wingG.addColorStop(0, side === -1 ? '#f8ecd4' : '#e8d2ac');
  wingG.addColorStop(1, side === -1 ? '#d8ba8d' : '#be9b6c');
  c.fillStyle = wingG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(wingX0, -34, wingW, 42, 4);
  c.fill();
  c.stroke();

  // Subtle ashlar stone seams on curtain wall
  c.strokeStyle = 'rgba(43, 22, 62, 0.22)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(wingX0 + 2, -20);
  c.lineTo(wingX0 + wingW - 2, -20);
  c.moveTo(wingX0 + 2, -7);
  c.lineTo(wingX0 + wingW - 2, -7);
  c.stroke();

  // Merlon crenellations along curtain parapet
  c.fillStyle = '#fff5e0';
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  for (let i = 0; i < 3; i++) {
    const mx = wingX0 + 5 + i * 16;
    c.beginPath();
    c.roundRect(mx, -42, 10, 9, 2);
    c.fill();
    c.stroke();
  }

  // Projecting Royal Viaduct Gatehouse Portal centered at (px, py) = (±96, -3)
  const gateG = c.createLinearGradient(px - 20, py - 34, px + 20, py + 14);
  gateG.addColorStop(0, '#fff9ec');
  gateG.addColorStop(0.55, '#ead4ae');
  gateG.addColorStop(1, '#c39f72');
  c.fillStyle = gateG;
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(px - 20, py + 13);
  c.lineTo(px - 19, py - 24);
  c.lineTo(px - 22, py - 24);
  c.lineTo(px - 22, py - 32);
  c.lineTo(px + 22, py - 32);
  c.lineTo(px + 22, py - 24);
  c.lineTo(px + 19, py - 24);
  c.lineTo(px + 20, py + 13);
  c.closePath();
  c.fill();
  c.stroke();

  // Decorative top cornice & gilded royal trim bar on portal roof
  c.fillStyle = '#ffcf56';
  c.fillRect(px - 20, py - 31, 40, 4.2);
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.strokeRect(px - 20, py - 31, 40, 4.2);

  // Dark recessed railway tunnel bore
  const boreG = c.createRadialGradient(px, py - 1, 2, px, py + 2, 18);
  boreG.addColorStop(0, '#361a56');
  boreG.addColorStop(0.65, '#1e0e32');
  boreG.addColorStop(1, '#120720');
  c.fillStyle = boreG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(px - 12.5, py + 13);
  c.lineTo(px - 12.5, py - 3);
  c.arc(px, py - 3, 12.5, Math.PI, 0);
  c.lineTo(px + 12.5, py + 13);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner vaulted stone ring & glinting emerging railway track lines inside tunnel mouth
  c.strokeStyle = 'rgba(255, 224, 138, 0.34)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(px, py - 2, 9.2, Math.PI * 1.06, Math.PI * 1.94);
  c.stroke();

  c.strokeStyle = '#ffdf78';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(px - 4.5, py + 12);
  c.lineTo(px - 2.2, py + 1);
  c.moveTo(px + 4.5, py + 12);
  c.lineTo(px + 2.2, py + 1);
  c.stroke();

  // Carved stone voussoirs around the railway tunnel arch
  c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
  c.lineWidth = 1.6;
  for (let k = 1; k <= 5; k++) {
    const a = Math.PI + (k * Math.PI) / 6;
    c.beginPath();
    c.moveTo(px + Math.cos(a) * 12.5, py - 3 + Math.sin(a) * 12.5);
    c.lineTo(px + Math.cos(a) * 17.2, py - 3 + Math.sin(a) * 17.2);
    c.stroke();
  }

  // Forged Iron & Brass Arch Keystone crowning the tunnel portal
  c.fillStyle = '#483862';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(px - 4.6, py - 21);
  c.lineTo(px + 4.6, py - 21);
  c.lineTo(px + 3.2, py - 12.5);
  c.lineTo(px - 3.2, py - 12.5);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ffdf6b';
  c.beginPath();
  c.arc(px, py - 17, 2.0, 0, Math.PI * 2);
  c.fill();

  // Glowing golden iron lantern sconce mounted beside the tunnel mouth
  const sconceX = px + side * 16;
  const sconceY = py - 9;
  const haloR = 14.5 * flicker;
  const lg = c.createRadialGradient(sconceX, sconceY, 1.5, sconceX, sconceY, haloR);
  lg.addColorStop(0, 'rgba(255, 248, 180, 0.92)');
  lg.addColorStop(0.5, 'rgba(255, 198, 66, 0.42)');
  lg.addColorStop(1, 'rgba(255, 178, 42, 0)');
  c.fillStyle = lg;
  c.beginPath();
  c.arc(sconceX, sconceY, haloR, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(px + side * 12.5, sconceY + 2);
  c.lineTo(sconceX, sconceY + 2);
  c.stroke();

  c.fillStyle = '#fff5a8';
  c.beginPath();
  c.roundRect(sconceX - 3.2, sconceY - 4.5, 6.4, 8, 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#533b6b';
  c.beginPath();
  c.moveTo(sconceX - 4.5, sconceY - 4.2);
  c.lineTo(sconceX, sconceY - 8.2);
  c.lineTo(sconceX + 4.5, sconceY - 4.2);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore();
}

export function drawGrandDedotCastle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  tiltX: number,
  hovered: boolean,
  selected: boolean,
): void {
  c.save();
  c.translate(x, y);

  const hoverBoost = hovered || selected ? 1.045 : 1.0;
  c.scale(hoverBoost, hoverBoost);

  // 1. Warm radiant golden backlight aura on hover or selection (ZERO shadowBlur!)
  if (hovered || selected) {
    const pulse = 1 + Math.sin(t * 3.8) * 0.04;
    const auraR = 166 * pulse;
    const hg = c.createRadialGradient(0, -64, 24, 0, -64, auraR);
    hg.addColorStop(0, 'rgba(255, 244, 168, 0.92)');
    hg.addColorStop(0.45, 'rgba(255, 212, 86, 0.56)');
    hg.addColorStop(0.78, 'rgba(255, 190, 62, 0.16)');
    hg.addColorStop(1, 'rgba(255, 190, 62, 0)');
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, -64, auraR, 0, Math.PI * 2);
    c.fill();

    // Subtle twinkling golden star glints around crown when hovered/selected
    for (let i = 0; i < 4; i++) {
      const ang = t * 0.8 + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * 92;
      const sy = -108 + Math.sin(ang) * 44;
      const sr = 5.5 + Math.sin(t * 6 + i * 1.7) * 2.2;
      drawSparkleStar(c, sx, sy, sr, '#fff8c4');
    }
  }

  // 2. Grounded Dual Cast Shadow + Broad Sunlit Terraced Royal Stone Plinth (rx=122, ry=38)
  drawGroundedShadow(c, 0, 18, 128, 39);

  // Extruded stone plinth vertical cliff lip
  const cliffG = c.createLinearGradient(-122, 6, 122, 48);
  cliffG.addColorStop(0, '#d9c096');
  cliffG.addColorStop(0.55, '#b8986b');
  cliffG.addColorStop(1, '#856744');
  c.fillStyle = cliffG;
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.beginPath();
  c.ellipse(0, 14, 122, 38, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Vertical ashlar joint lines along curved stone plinth rim
  c.strokeStyle = 'rgba(43, 22, 62, 0.30)';
  c.lineWidth = 1.6;
  for (let a = 0.14 * Math.PI; a <= 0.86 * Math.PI; a += 0.12 * Math.PI) {
    const bx = Math.cos(a) * 120;
    const by = Math.sin(a) * 37;
    c.beginPath();
    c.moveTo(bx, 5 + by);
    c.lineTo(bx, 14 + by);
    c.stroke();
  }

  // Sunlit golden cobblestone courtyard top surface
  const courtG = c.createRadialGradient(-28, -4, 10, 0, 6, 124);
  courtG.addColorStop(0, '#fffdf4');
  courtG.addColorStop(0.55, '#f5e4be');
  courtG.addColorStop(0.88, '#e0c492');
  courtG.addColorStop(1, '#caa673');
  c.fillStyle = courtG;
  c.strokeStyle = INK;
  c.lineWidth = 3.1;
  c.beginPath();
  c.ellipse(0, 5, 122, 38, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Subtle decorative courtyard stone ring & gold inlay paving
  c.strokeStyle = 'rgba(186, 134, 62, 0.45)';
  c.lineWidth = 2.0;
  c.setLineDash([7, 6]);
  c.beginPath();
  c.ellipse(0, 5, 112, 32, 0, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);

  // Cobblestone pavers scattered softly across courtyard forecourt
  c.fillStyle = 'rgba(255, 252, 238, 0.55)';
  for (const [cx, cy, cw, ch] of [
    [-58, 12, 12, 4.5],
    [-38, 22, 11, 4],
    [42, 20, 12, 4],
    [64, 11, 10, 4.2],
    [-16, 16, 10, 3.8],
    [18, 15, 11, 3.8],
  ]) {
    c.beginPath();
    c.ellipse(cx, cy, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2);
    c.fill();
  }

  // 3. Manicured Emerald Garden Hedges & Blooming Royal Flower Beds (flanking front terrace!)
  for (const side of [-1, 1] as const) {
    // Low sculpted hedge curve
    const puffs: Array<[number, number, number]> = [
      [side * 86, 15, 11.5],
      [side * 73, 21, 12.5],
      [side * 58, 25, 11.5],
      [side * 44, 27, 9.5],
    ];
    c.fillStyle = INK;
    for (const [hx, hy, hr] of puffs) {
      c.beginPath();
      c.arc(hx, hy, hr + 2.3, 0, Math.PI * 2);
      c.fill();
    }
    for (const [hx, hy, hr] of puffs) {
      const hg = c.createRadialGradient(hx - 3, hy - 4, 1, hx, hy, hr * 1.15);
      hg.addColorStop(0, '#96eb6e');
      hg.addColorStop(0.58, '#4ba84c');
      hg.addColorStop(1, '#246338');
      c.fillStyle = hg;
      c.beginPath();
      c.arc(hx, hy, hr, 0, Math.PI * 2);
      c.fill();
    }

    // Blooming flower clusters nested along hedge rim
    const flowerCols = ['#ff6b8b', '#ffe45e', '#70d6ff', '#fff9e6'];
    const blooms: Array<[number, number]> = [
      [side * 82, 13],
      [side * 71, 19],
      [side * 63, 24],
      [side * 51, 26],
      [side * 42, 24],
    ];
    blooms.forEach(([fx, fy], idx) => {
      c.fillStyle = flowerCols[(idx + (side === 1 ? 1 : 0)) % flowerCols.length];
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(fx, fy, 3.1, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });
  }

  // 4. Stepped Curved Front Grand Marble Staircase + Royal Crimson Carpet Cascade
  for (let step = 4; step >= 0; step--) {
    const sw = 24 + step * 5.2;
    const sy = 10 + step * 7.2;
    // Cool marble riser face
    c.fillStyle = '#c8baa6';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(-sw, sy + 2.5, sw * 2, 7.5, [2, 2, 5, 5]);
    c.fill();
    c.stroke();
    // Sunlit ivory marble tread top
    c.fillStyle = step % 2 === 0 ? '#fffdf8' : '#f7eedc';
    c.beginPath();
    c.roundRect(-sw, sy, sw * 2, 5.2, [3, 3, 2, 2]);
    c.fill();
    c.stroke();
  }

  // Rolled-out Royal Crimson Welcome Carpet flowing down the marble steps!
  const carpetG = c.createLinearGradient(0, 2, 0, 44);
  carpetG.addColorStop(0, '#f24460');
  carpetG.addColorStop(0.55, '#d1203d');
  carpetG.addColorStop(1, '#9c142c');
  c.fillStyle = carpetG;
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-12.5, 4);
  c.lineTo(12.5, 4);
  c.lineTo(18.5, 44);
  c.lineTo(-18.5, 44);
  c.closePath();
  c.fill();
  c.stroke();
  // Gold embroidered border lines & tassels on carpet
  c.strokeStyle = '#ffdf66';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-9.2, 5);
  c.lineTo(-14.2, 42);
  c.moveTo(9.2, 5);
  c.lineTo(14.2, 42);
  c.stroke();

  // Miniature carved marble staircase cheek-walls with gleaming golden orb finials
  for (const side of [-1, 1] as const) {
    c.fillStyle = '#f5e8cf';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(side * 23, 8);
    c.lineTo(side * 33, 8);
    c.lineTo(side * 46, 38);
    c.lineTo(side * 37, 42);
    c.closePath();
    c.fill();
    c.stroke();
    // Golden balustrade orbs
    for (const [ox, oy] of [
      [side * 27, 7],
      [side * 42, 37],
    ]) {
      c.fillStyle = '#ffd659';
      c.beginPath();
      c.arc(ox, oy, 4.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }

  // Apply gentle 2.5D vertical parallax shear around y=0 so base portals stay locked on tracks!
  c.save();
  if (tiltX !== 0) {
    c.transform(1, 0, tiltX * 0.032, 1, 0, 0);
  }

  // 5. Twin West & East Arched Stone Railway Tunnel Portals (x = -96 & +96, y = -3)
  drawCastleRailwayPortal(c, -1, t);
  drawCastleRailwayPortal(c, 1, t);

  // 6A. LEFT ASYMMETRIC BASTION: TALL ROYAL OBSERVATORY TOWER (tx = -62)
  {
    const tx = -62;
    // Tapered creamy ashlar masonry tower shaft
    const obsG = c.createLinearGradient(tx - 21, -98, tx + 21, 8);
    obsG.addColorStop(0, '#fffdf5');
    obsG.addColorStop(0.58, '#eee0c4');
    obsG.addColorStop(1, '#c7a474');
    c.fillStyle = obsG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(tx - 20, 8);
    c.lineTo(tx - 17, -98);
    c.lineTo(tx + 17, -98);
    c.lineTo(tx + 20, 8);
    c.closePath();
    c.fill();
    c.stroke();

    // Ashlar courses & subtle shadowed ivy vine on lower left base
    c.strokeStyle = 'rgba(43, 22, 62, 0.22)';
    c.lineWidth = 1.3;
    for (const sy of [-76, -54, -32, -12]) {
      c.beginPath();
      c.moveTo(tx - 17.5, sy);
      c.lineTo(tx + 17.5, sy);
      c.stroke();
    }

    // Stacked glowing observatory lancet windows
    for (const wy of [-72, -38]) {
      const wg = c.createRadialGradient(tx, wy, 1, tx, wy, 11);
      wg.addColorStop(0, '#fff9c4');
      wg.addColorStop(0.65, '#ffcf54');
      wg.addColorStop(1, '#db8924');
      c.fillStyle = wg;
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.roundRect(tx - 5.8, wy - 9, 11.6, 17, [6, 6, 2, 2]);
      c.fill();
      c.stroke();
      // Window sill
      c.fillStyle = '#e8d4b0';
      c.fillRect(tx - 8, wy + 7, 16, 3.5);
      c.strokeRect(tx - 8, wy + 7, 16, 3.5);
    }

    // Carved stone corbel observatory ring gallery
    c.fillStyle = '#f5e7cc';
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(tx - 22, -104, 44, 10, 3);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffcf56';
    c.fillRect(tx - 20, -102, 40, 3);

    // Tall Sapphire Conical Observatory Roof Dome
    const sapG = c.createLinearGradient(tx - 25, -154, tx + 25, -100);
    sapG.addColorStop(0, '#6bb0ff');
    sapG.addColorStop(0.45, '#3468d6');
    sapG.addColorStop(1, '#19327d');
    c.fillStyle = sapG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(tx - 25, -102);
    c.quadraticCurveTo(tx - 20, -138, tx, -156);
    c.quadraticCurveTo(tx + 20, -138, tx + 25, -102);
    c.closePath();
    c.fill();
    c.stroke();

    // Gilded brass observatory dome slit opening
    c.fillStyle = '#1c1238';
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(tx - 15, -110);
    c.quadraticCurveTo(tx - 13, -134, tx - 3, -145);
    c.lineTo(tx + 3, -142);
    c.quadraticCurveTo(tx - 6, -130, tx - 7, -108);
    c.closePath();
    c.fill();
    c.stroke();

    // Gently bobbing tiny brass telescope peeking out of the observatory slit!
    const scopeTilt = -0.58 + Math.sin(t * 1.55) * 0.085;
    c.save();
    c.translate(tx - 9, -124);
    c.rotate(scopeTilt);
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 1.9;
    c.beginPath();
    c.roundRect(-20, -4.2, 24, 8.4, 2.5);
    c.fill();
    c.stroke();
    // Flared brass objective rim + cyan star-lens glint
    c.fillStyle = '#ffe994';
    c.beginPath();
    c.roundRect(-24, -5.8, 6, 11.6, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#8ef5ff';
    c.beginPath();
    c.ellipse(-24, 0, 2.0, 4.6, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Pennant #1: Royal Sapphire silk fluttering from Observatory Spire!
    drawSilkPennant(
      c,
      tx,
      -156,
      19,
      23,
      9.5,
      '#68b8ff',
      '#2456c4',
      t * 4.5 + 0.4,
      1,
    );
  }

  // 6B. RIGHT ASYMMETRIC BASTION: CRIMSON ROYAL BELL TURRET (tx = +62)
  {
    const tx = 62;
    // Warm ivory stone lower turret shaft
    const bellWallG = c.createLinearGradient(tx - 20, -64, tx + 20, 8);
    bellWallG.addColorStop(0, '#fffcf2');
    bellWallG.addColorStop(0.55, '#eddac0');
    bellWallG.addColorStop(1, '#c49d70');
    c.fillStyle = bellWallG;
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.beginPath();
    c.roundRect(tx - 19, -62, 38, 70, 5);
    c.fill();
    c.stroke();

    // Mid-level glowing window + charming blooming wooden flower box!
    c.fillStyle = '#ffe074';
    c.strokeStyle = INK;
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(tx - 6.5, -42, 13, 17, [6.5, 6.5, 2, 2]);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(tx, -42);
    c.lineTo(tx, -25);
    c.moveTo(tx - 6.5, -33);
    c.lineTo(tx + 6.5, -33);
    c.stroke();

    // Wooden flower box with emerald foliage & blossoms
    c.fillStyle = '#854c24';
    c.beginPath();
    c.roundRect(tx - 10, -25, 20, 5.5, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#52b850';
    c.beginPath();
    c.arc(tx - 5, -26, 3.6, 0, Math.PI * 2);
    c.arc(tx, -27, 4.0, 0, Math.PI * 2);
    c.arc(tx + 5, -26, 3.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ff7294';
    c.beginPath();
    c.arc(tx - 4, -27, 2.1, 0, Math.PI * 2);
    c.arc(tx + 4, -27, 2.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffe666';
    c.beginPath();
    c.arc(tx, -28.5, 2.2, 0, Math.PI * 2);
    c.fill();

    // Arched Upper Open Gallery Balcony & Belfry (y = -88..-60)
    c.fillStyle = '#331954';
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.roundRect(tx - 15, -88, 30, 28, 3);
    c.fill();
    c.stroke();

    // Gently swinging tiny golden royal bell inside open belfry arch!
    const bellSwing = Math.sin(t * 2.5) * 0.16;
    c.save();
    c.translate(tx, -84);
    c.rotate(bellSwing);
    c.fillStyle = '#ffd95e';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-4, 2);
    c.quadraticCurveTo(-5, 11, -8, 14);
    c.lineTo(8, 14);
    c.quadraticCurveTo(5, 11, 4, 2);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#e89d24';
    c.beginPath();
    c.arc(0, 15.5, 2.4, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Slim stone belfry columns + projecting carved balcony balustrade
    c.fillStyle = '#fff5e0';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.fillRect(tx - 18, -88, 5.5, 26);
    c.strokeRect(tx - 18, -88, 5.5, 26);
    c.fillRect(tx + 12.5, -88, 5.5, 26);
    c.strokeRect(tx + 12.5, -88, 5.5, 26);

    // Balcony floor lip & tiny railing spindles
    c.fillStyle = '#f5e4c2';
    c.beginPath();
    c.roundRect(tx - 23, -64, 46, 7.5, 3);
    c.fill();
    c.stroke();
    c.fillStyle = '#fffaf0';
    c.fillRect(tx - 21, -72, 42, 3);
    c.strokeRect(tx - 21, -72, 42, 3);
    c.lineWidth = 1.6;
    for (let bx = tx - 17; bx <= tx + 17; bx += 8.5) {
      c.beginPath();
      c.moveTo(bx, -69);
      c.lineTo(bx, -64);
      c.stroke();
    }

    // Scalloped Crimson Tiled Bell Turret Spire
    const crimG = c.createLinearGradient(tx - 26, -138, tx + 26, -86);
    crimG.addColorStop(0, '#ff7382');
    crimG.addColorStop(0.5, '#d92944');
    crimG.addColorStop(1, '#87142a');
    const traceSpire = () => {
      c.beginPath();
      c.moveTo(tx - 26, -86);
      c.quadraticCurveTo(tx - 14, -112, tx, -138);
      c.quadraticCurveTo(tx + 14, -112, tx + 26, -86);
      c.closePath();
    };
    c.save();
    traceSpire();
    c.fillStyle = crimG;
    c.fill();
    c.clip();
    // Overlapping scalloped crimson shingle rows
    c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
    c.lineWidth = 1.4;
    for (let row = 0; row < 5; row++) {
      const ry = -126 + row * 9;
      const rw = 6 + row * 4.8;
      for (let sx = -rw; sx <= rw; sx += 7) {
        c.beginPath();
        c.arc(tx + sx + (row % 2) * 3.5, ry, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
        c.stroke();
      }
    }
    c.restore();
    traceSpire();
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.lineJoin = 'round';
    c.stroke();

    // Pennant #2: Royal Crimson silk fluttering from Bell Turret!
    drawSilkPennant(
      c,
      tx,
      -138,
      19,
      22,
      9.2,
      '#ff6e7e',
      '#b81c36',
      t * 4.5 + 1.9,
      1,
    );
  }

  // 7. GRAND CENTRAL MULTI-STORY ROYAL PALACE KEEP
  {
    // Main ivory stone facade body
    const keepG = c.createLinearGradient(-48, -104, 48, 10);
    keepG.addColorStop(0, '#fffef7');
    keepG.addColorStop(0.55, '#f2e1be');
    keepG.addColorStop(1, '#cda772');
    c.fillStyle = keepG;
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.beginPath();
    c.roundRect(-48, -104, 96, 114, 6);
    c.fill();
    c.stroke();

    // Subtle ashlar stone horizontal masonry courses
    c.strokeStyle = 'rgba(43, 22, 62, 0.18)';
    c.lineWidth = 1.3;
    for (const sy of [-84, -64, -46, -24]) {
      c.beginPath();
      c.moveTo(-46, sy);
      c.lineTo(46, sy);
      c.stroke();
    }

    // Stitched Cardboard-Gold Corner Quoins (homage to Dedot's craft-cardboard knight!)
    for (const side of [-1, 1] as const) {
      for (let row = 0; row < 7; row++) {
        const qy = -98 + row * 14.5;
        const qw = row % 2 === 0 ? 11.5 : 7.8;
        const qx = side === -1 ? -48 : 48 - qw;
        c.fillStyle = row % 2 === 0 ? '#f0be59' : '#df9f3c';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.roundRect(qx, qy, qw, 11, 2);
        c.fill();
        c.stroke();
        // Tiny craft stitch tick inside each gold quoin
        c.strokeStyle = 'rgba(255, 250, 224, 0.72)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(qx + 2.5, qy + 5.5);
        c.lineTo(qx + qw - 2.5, qy + 5.5);
        c.stroke();
      }
    }

    // Carved stringcourse molding separating upper & lower palace stories
    c.fillStyle = '#fff3d6';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(-51, -50, 102, 7.5, 3);
    c.fill();
    c.stroke();

    // Flanking upper royal mullioned windows with golden accent lintels
    for (const wx of [-31, 31]) {
      c.fillStyle = '#ffe37a';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(wx - 5.5, -83, 11, 18, [5.5, 5.5, 2, 2]);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(wx, -83);
      c.lineTo(wx, -65);
      c.moveTo(wx - 5.5, -74);
      c.lineTo(wx + 5.5, -74);
      c.stroke();
    }

    // Grand Recessed Gothic-Storybook Archway with Warm Amber Interior Lantern Glow
    c.fillStyle = '#e5cba0';
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-26, 10);
    c.lineTo(-26, -24);
    c.quadraticCurveTo(-26, -45, 0, -49);
    c.quadraticCurveTo(26, -45, 26, -24);
    c.lineTo(26, 10);
    c.closePath();
    c.fill();
    c.stroke();

    // Warm interior golden-amber lantern hall glow
    const hallPulse = 0.92 + Math.sin(t * 5.2) * 0.08;
    const gateG = c.createRadialGradient(0, -14, 2, 0, -12, 29 * hallPulse);
    gateG.addColorStop(0, '#fffce0');
    gateG.addColorStop(0.35, '#ffd05c');
    gateG.addColorStop(0.72, '#b85328');
    gateG.addColorStop(1, '#3b1745');
    c.fillStyle = gateG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-20.5, 10);
    c.lineTo(-20.5, -22);
    c.quadraticCurveTo(-20.5, -39, 0, -43);
    c.quadraticCurveTo(20.5, -39, 20.5, -22);
    c.lineTo(20.5, 10);
    c.closePath();
    c.fill();
    c.stroke();

    // Swung-open oak palace door leaves flanking the warm doorway
    c.fillStyle = '#733f20';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-20.5, 10);
    c.lineTo(-20.5, -24);
    c.lineTo(-13.5, -21);
    c.lineTo(-13.5, 10);
    c.closePath();
    c.moveTo(20.5, 10);
    c.lineTo(20.5, -24);
    c.lineTo(13.5, -21);
    c.lineTo(13.5, 10);
    c.closePath();
    c.fill();
    c.stroke();

    // Crimson welcome carpet threshold connecting smoothly out of palace interior
    c.fillStyle = '#d92644';
    c.beginPath();
    c.moveTo(-11, 2);
    c.lineTo(11, 2);
    c.lineTo(13, 10);
    c.lineTo(-13, 10);
    c.closePath();
    c.fill();

    // Gilded archway keystone crest
    c.fillStyle = '#ffd65c';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(0, -52);
    c.lineTo(5, -45);
    c.lineTo(0, -40);
    c.lineTo(-5, -45);
    c.closePath();
    c.fill();
    c.stroke();

    // Twin Animated Flickering Wall Sconces beside the Grand Gate
    for (const side of [-1, 1] as const) {
      const sx = side * 31;
      const sy = -21;
      const flk = 0.84 + Math.sin(t * 9.6 + side * 2.7) * 0.16;
      const sg = c.createRadialGradient(sx, sy - 2, 1, sx, sy - 2, 14 * flk);
      sg.addColorStop(0, 'rgba(255, 250, 190, 0.94)');
      sg.addColorStop(0.52, 'rgba(255, 192, 58, 0.45)');
      sg.addColorStop(1, 'rgba(255, 168, 32, 0)');
      c.fillStyle = sg;
      c.beginPath();
      c.arc(sx, sy - 2, 14 * flk, 0, Math.PI * 2);
      c.fill();

      // Iron sconce bracket & warm torch lantern
      c.fillStyle = '#47335e';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(sx - 2.6, sy + 1, 5.2, 6.5, 1.5);
      c.fill();
      c.stroke();

      c.fillStyle = '#ffaa2b';
      c.beginPath();
      c.moveTo(sx - 3.2, sy + 1);
      c.quadraticCurveTo(sx, sy - 7.5 * flk, sx + 3.2, sy + 1);
      c.closePath();
      c.fill();
      c.fillStyle = '#fffce0';
      c.beginPath();
      c.arc(sx, sy - 1.2, 1.8 * flk, 0, Math.PI * 2);
      c.fill();
    }

    // Glowing Multicolor Stained-Glass Circular Rose Window above the Gate (cx=0, cy=-74, r=16.5)
    {
      const rx = 0;
      const ry = -74;
      const rr = 16.5;

      // Soft warm stained-glass glow aura
      const rg = c.createRadialGradient(rx, ry, 2, rx, ry, 25);
      rg.addColorStop(0, 'rgba(255, 240, 170, 0.65)');
      rg.addColorStop(1, 'rgba(255, 210, 120, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(rx, ry, 25, 0, Math.PI * 2);
      c.fill();

      // Carved outer stone & gold rose frame
      c.fillStyle = '#f5d26e';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(rx, ry, rr + 2.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // 8 Jewel-toned stained glass petal segments
      const jewelCols = [
        '#ff4d6d', // ruby
        '#ffcf48', // amber
        '#38d996', // emerald
        '#4aa8ff', // sapphire
        '#b46bff', // amethyst
        '#ff6e9c', // rose
        '#5be8e0', // aqua
        '#ffa83d', // marigold
      ];
      for (let i = 0; i < 8; i++) {
        const a0 = (i * Math.PI) / 4 - Math.PI / 8;
        const a1 = a0 + Math.PI / 4;
        c.fillStyle = jewelCols[i];
        c.beginPath();
        c.moveTo(rx, ry);
        c.arc(rx, ry, rr - 0.8, a0, a1);
        c.closePath();
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.stroke();
      }

      // Inner scalloped golden tracery ring & bright sunlit star medallion
      c.strokeStyle = '#ffea8a';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(rx, ry, rr * 0.56, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = '#fff9c4';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(rx, ry, 5.0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Miniature Battlement Merlons crowning Central Keep Roofline
    c.fillStyle = '#fff4da';
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.beginPath();
    c.roundRect(-52, -108, 104, 8, 3);
    c.fill();
    c.stroke();

    for (let mx = -46; mx <= 36; mx += 16.4) {
      c.fillStyle = '#fffbf0';
      c.beginPath();
      c.roundRect(mx, -116, 10.5, 9.5, 2);
      c.fill();
      c.stroke();
    }

    // Pennant #3 (Sunlit Gold) & Pennant #4 (Royal Violet) fluttering from Keep Shoulders!
    drawSilkPennant(
      c,
      -40,
      -116,
      20,
      20,
      8.8,
      '#ffe975',
      '#d9901c',
      t * 4.5 + 3.2,
      -1,
    );
    drawSilkPennant(
      c,
      40,
      -116,
      20,
      20,
      8.8,
      '#c88aff',
      '#6b32b8',
      t * 4.5 + 4.7,
      1,
    );

    // 8. TOWERING CENTRAL RIBBED ROYAL INDIGO CATHEDRAL DOME SPIRE
    // Upper octagonal stone drum supporting dome
    const drumG = c.createLinearGradient(-32, -126, 32, -108);
    drumG.addColorStop(0, '#fffaf0');
    drumG.addColorStop(0.6, '#ead5b0');
    drumG.addColorStop(1, '#c49d70');
    c.fillStyle = drumG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-31, -126, 62, 18, 4);
    c.fill();
    c.stroke();

    // Miniature lancet clerestory arches on drum
    c.fillStyle = '#ffe378';
    c.lineWidth = 1.6;
    for (const dx of [-19, -6.5, 6.5, 19]) {
      c.beginPath();
      c.roundRect(dx - 3.5, -122, 7, 10, [3.5, 3.5, 1, 1]);
      c.fill();
      c.stroke();
    }

    // Ribbed Royal Indigo Cathedral Dome Spire (y = -124..-182)
    const domeG = c.createLinearGradient(-36, -180, 36, -122);
    domeG.addColorStop(0, '#9668ed');
    domeG.addColorStop(0.42, '#5a2ea8');
    domeG.addColorStop(0.82, '#34166e');
    domeG.addColorStop(1, '#200c4a');
    const traceDome = () => {
      c.beginPath();
      c.moveTo(-36, -124);
      c.bezierCurveTo(-38, -152, -14, -166, 0, -183);
      c.bezierCurveTo(14, -166, 38, -152, 36, -124);
      c.closePath();
    };
    c.save();
    traceDome();
    c.fillStyle = domeG;
    c.fill();
    c.clip();

    // Sunlit left dome specular crescent highlight
    c.fillStyle = 'rgba(218, 196, 255, 0.28)';
    c.beginPath();
    c.ellipse(-15, -146, 12, 24, 0.28, 0, Math.PI * 2);
    c.fill();

    // 5 Curved Gilded Brass Meridian Ribs converging cleanly to dome summit!
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 2.2;
    for (const ribX of [-24, -12, 0, 12, 24]) {
      c.beginPath();
      c.moveTo(ribX * 1.4, -124);
      c.bezierCurveTo(ribX * 1.35, -148, ribX * 0.45, -164, 0, -182);
      c.stroke();
    }
    c.restore();

    traceDome();
    c.strokeStyle = INK;
    c.lineWidth = 3.0;
    c.lineJoin = 'round';
    c.stroke();

    // Gilded scalloped collar rim at base of indigo dome
    c.fillStyle = '#ffcf56';
    c.strokeStyle = INK;
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(-38, -128, 76, 6, 3);
    c.fill();
    c.stroke();

    // 9. GLEAMING GOLDEN ROYAL CROWN + GENTLY ROTATING ASTROLABE STAR WEATHERVANE!
    // Royal Crown perched on spire cupola
    const crownG = c.createLinearGradient(-15, -196, 15, -180);
    crownG.addColorStop(0, '#fff5a6');
    crownG.addColorStop(0.55, '#f5bc38');
    crownG.addColorStop(1, '#b87214');
    c.fillStyle = crownG;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-13, -181);
    c.lineTo(-16, -195);
    c.lineTo(-6.5, -188);
    c.lineTo(0, -199);
    c.lineTo(6.5, -188);
    c.lineTo(16, -195);
    c.lineTo(13, -181);
    c.closePath();
    c.fill();
    c.stroke();

    // Tiny crown jewels (ruby, emerald, sapphire)
    for (const [jx, jy, jc] of [
      [-8, -185, '#ff4d6d'],
      [0, -186, '#38e09e'],
      [8, -185, '#52b2ff'],
    ] as const) {
      c.fillStyle = jc;
      c.beginPath();
      c.arc(jx, jy, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    // Gently Rotating Golden Astrolabe Star Weathervane at the Citadel Apex!
    const vaneY = -214;
    // Brass spire shaft connecting crown to astrolabe
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, -198);
    c.lineTo(0, vaneY + 11);
    c.stroke();

    // Subtle warm sunlit halo around the astrolabe star
    const ag = c.createRadialGradient(0, vaneY, 1.5, 0, vaneY, 20);
    ag.addColorStop(0, 'rgba(255, 250, 186, 0.82)');
    ag.addColorStop(0.6, 'rgba(255, 214, 72, 0.28)');
    ag.addColorStop(1, 'rgba(255, 214, 72, 0)');
    c.fillStyle = ag;
    c.beginPath();
    c.arc(0, vaneY, 20, 0, Math.PI * 2);
    c.fill();

    // Outer precessing brass astrolabe meridian ring (3D perspective spin!)
    c.save();
    c.translate(0, vaneY);
    const ringScaleX = Math.max(0.24, Math.abs(Math.cos(t * 1.15)));
    c.strokeStyle = INK;
    c.lineWidth = 3.8;
    c.beginPath();
    c.ellipse(0, 0, 12.5 * ringScaleX, 12.5, 0.22, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#ffdf6b';
    c.lineWidth = 2.0;
    c.stroke();

    // Secondary equatorial brass ring
    const ringScaleY = Math.max(0.25, Math.abs(Math.sin(t * 0.9 + 0.6)));
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.beginPath();
    c.ellipse(0, 0, 12.5, 11.5 * ringScaleY, -0.25, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#ffe994';
    c.lineWidth = 1.6;
    c.stroke();

    // Rotating gleaming 4-point Golden Astrolabe Star core
    c.rotate(t * 0.85);
    c.fillStyle = '#fff5a6';
    c.strokeStyle = INK;
    c.lineWidth = 1.9;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 10.5 : 3.8;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, 0, 2.3, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  c.restore(); // end parallax tilt
  c.restore();
}

// ============================================================================
// 2. WATER-ANCHORED COASTAL HARBOR PIERS WITH SUBMERGED PILINGS & MOORED BOATS
// ============================================================================

export function drawCoastalHarborPier(
  c: CanvasRenderingContext2D,
  harbor: CoastalHarbor,
  t: number,
  animated = true,
): void {
  const ux = Math.cos(harbor.outAngle);
  const uy = Math.sin(harbor.outAngle);
  // Perpendicular unit vector across deck width
  const nx = -uy;
  const ny = ux;
  const len = harbor.length;
  const halfW = 13.5;

  const pt = (d: number, lat: number): [number, number] => [
    harbor.shoreX + ux * d + nx * lat,
    harbor.shoreY + uy * d + ny * lat,
  ];

  const time = animated ? t : 0;

  c.save();

  // 1. Soft underwater deck shadow cast on turquoise ocean water beneath the pier
  c.fillStyle = 'rgba(10, 48, 86, 0.28)';
  c.beginPath();
  const [sh0x, sh0y] = pt(4, -halfW - 2);
  const [sh1x, sh1y] = pt(len + 4, -halfW - 2);
  const [sh2x, sh2y] = pt(len + 4, halfW + 2);
  const [sh3x, sh3y] = pt(4, halfW + 2);
  c.moveTo(sh0x + 7, sh0y + 16);
  c.lineTo(sh1x + 7, sh1y + 16);
  c.lineTo(sh2x + 7, sh2y + 16);
  c.lineTo(sh3x + 7, sh3y + 16);
  c.closePath();
  c.fill();

  // 2. Submerged dark timber pier pilings extending vertically downward (+Y) into ocean water
  //    with crisp animated white circular water-lap ripples around EVERY piling!
  const pilingDists: number[] = [];
  const stepCount = Math.max(2, Math.round(len / 24));
  for (let i = 1; i <= stepCount; i++) {
    pilingDists.push((i / stepCount) * (len - 4));
  }

  for (let i = 0; i < pilingDists.length; i++) {
    const d = pilingDists[i];
    for (const side of [-1, 1] as const) {
      const [px, py] = pt(d, side * (halfW - 1.5));
      const waterY = py + 15.5;

      // Animated pulsing concentric white water-lap ripples around piling waterline
      const phase = (time * 0.9 + i * 0.37 + (side === 1 ? 0.5 : 0)) % 1;
      const r1 = 5.5 + phase * 8.5;
      const a1 = animated ? (1 - phase) * 0.72 : 0.48;
      c.strokeStyle = `rgba(255, 255, 255, ${a1.toFixed(3)})`;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(px, waterY, r1, r1 * 0.44, 0, 0, Math.PI * 2);
      c.stroke();

      // Inner bright foam collar hugging the wet piling base
      c.strokeStyle = 'rgba(220, 252, 255, 0.75)';
      c.lineWidth = 2.0;
      c.beginPath();
      c.ellipse(px, waterY, 5.2, 2.4, 0, 0, Math.PI * 2);
      c.stroke();

      // Dark wet timber piling shaft going straight down into ocean water
      const pileG = c.createLinearGradient(px - 3.2, py, px + 3.2, waterY);
      pileG.addColorStop(0, '#7d4d2a');
      pileG.addColorStop(0.55, '#59331a');
      pileG.addColorStop(1, '#361f14');
      c.fillStyle = pileG;
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(px - 3.2, py + 1, 6.4, 15.5, 2);
      c.fill();
      c.stroke();
    }
  }

  // 3. Stone-and-Timber Beachhead Abutment firmly embedded into the sandy shore (d = -12..+8)
  {
    const [a0x, a0y] = pt(-12, -halfW - 4);
    const [a1x, a1y] = pt(8, -halfW - 3);
    const [a2x, a2y] = pt(8, halfW + 3);
    const [a3x, a3y] = pt(-12, halfW + 4);

    // 3D beveled stone abutment underside
    c.fillStyle = '#9c8364';
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(a0x, a0y + 6);
    c.lineTo(a1x, a1y + 6);
    c.lineTo(a2x, a2y + 6);
    c.lineTo(a3x, a3y + 6);
    c.closePath();
    c.fill();
    c.stroke();

    // Sunlit carved sandstone abutment cap
    const abG = c.createLinearGradient(a0x, a0y, a2x, a2y);
    abG.addColorStop(0, '#eee0c2');
    abG.addColorStop(0.6, '#d6bf96');
    abG.addColorStop(1, '#b59870');
    c.fillStyle = abG;
    c.beginPath();
    c.moveTo(a0x, a0y);
    c.lineTo(a1x, a1y);
    c.lineTo(a2x, a2y);
    c.lineTo(a3x, a3y);
    c.closePath();
    c.fill();
    c.stroke();

    // Stone masonry block lines on abutment
    c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
    c.lineWidth = 1.4;
    const [m0x, m0y] = pt(-2, -halfW - 3.5);
    const [m1x, m1y] = pt(-2, halfW + 3.5);
    c.beginPath();
    c.moveTo(m0x, m0y);
    c.lineTo(m1x, m1y);
    c.stroke();

    // Shore sand pebbles nestling the landward abutment edge onto beach
    for (const lat of [-14, -5, 6, 15]) {
      const [px, py] = pt(-13, lat);
      c.fillStyle = lat % 2 === 0 ? '#ebd39a' : '#d4b47a';
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(px, py + 1.5, 4.2, 2.6, harbor.outAngle, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }

  // 4. Weathered Warm Oak Pier Deck Planks & Heavy Side Timber Stringers (d = 0..harbor.length)
  {
    const [d0x, d0y] = pt(0, -halfW);
    const [d1x, d1y] = pt(len, -halfW);
    const [d2x, d2y] = pt(len, halfW);
    const [d3x, d3y] = pt(0, halfW);

    // 2.5D thick oak beam underside edge (+4.5px world Y)
    c.fillStyle = '#7c4b27';
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(d0x, d0y + 4.5);
    c.lineTo(d1x, d1y + 4.5);
    c.lineTo(d2x, d2y + 4.5);
    c.lineTo(d3x, d3y + 4.5);
    c.closePath();
    c.fill();
    c.stroke();

    // Base pier deck surface
    const deckG = c.createLinearGradient(d0x, d0y, d2x, d2y);
    deckG.addColorStop(0, '#e3ad6e');
    deckG.addColorStop(0.55, '#cf9254');
    deckG.addColorStop(1, '#b3743b');
    c.fillStyle = deckG;
    c.beginPath();
    c.moveTo(d0x, d0y);
    c.lineTo(d1x, d1y);
    c.lineTo(d2x, d2y);
    c.lineTo(d3x, d3y);
    c.closePath();
    c.fill();
    c.stroke();

    // Individual weathered oak planks across the pier length
    const plankStep = 6.2;
    const plankTones = ['#dfa666', '#d19252', '#e8b778', '#c78748'];
    let pIdx = 0;
    for (let d = 1; d < len - 1.5; d += plankStep) {
      const dNext = Math.min(len - 0.5, d + plankStep - 0.6);
      const [p0x, p0y] = pt(d, -halfW + 2.2);
      const [p1x, p1y] = pt(dNext, -halfW + 2.2);
      const [p2x, p2y] = pt(dNext, halfW - 2.2);
      const [p3x, p3y] = pt(d, halfW - 2.2);
      c.fillStyle = plankTones[pIdx % plankTones.length];
      c.beginPath();
      c.moveTo(p0x, p0y);
      c.lineTo(p1x, p1y);
      c.lineTo(p2x, p2y);
      c.lineTo(p3x, p3y);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(43, 22, 62, 0.42)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(p0x, p0y);
      c.lineTo(p3x, p3y);
      c.stroke();
      pIdx++;
    }

    // Heavy side timber stringer curbs running cleanly down both pier edges
    for (const side of [-1, 1] as const) {
      const [s0x, s0y] = pt(0, side * (halfW - 1.4));
      const [s1x, s1y] = pt(len, side * (halfW - 1.4));
      c.strokeStyle = INK;
      c.lineWidth = 4.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(s0x, s0y);
      c.lineTo(s1x, s1y);
      c.stroke();
      c.strokeStyle = side === -1 ? '#e8b674' : '#b5743c';
      c.lineWidth = 2.4;
      c.stroke();
    }
  }

  // 5. Vertical Mooring Bollards along pier edges (standing upright in world -Y!)
  for (const d of pilingDists) {
    for (const side of [-1, 1] as const) {
      const [bx, by] = pt(d, side * (halfW - 1.6));
      c.fillStyle = '#6e4022';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(bx - 3.2, by - 7.5, 6.4, 8.5, 2);
      c.fill();
      c.stroke();
      // Brass cap on bollard top
      c.fillStyle = '#f2c252';
      c.beginPath();
      c.ellipse(bx, by - 7.5, 3.6, 1.9, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }

  // 6. Stacked Wooden Cargo Crates & Coiled Hemp Rope on the Pier Deck
  {
    const [cx, cy] = pt(Math.min(24, len * 0.34), -4.5);
    // Larger bottom wooden crate
    c.fillStyle = '#d49550';
    c.strokeStyle = INK;
    c.lineWidth = 1.9;
    c.beginPath();
    c.roundRect(cx - 6.5, cy - 10, 13, 10.5, 2);
    c.fill();
    c.stroke();
    // Diagonal crate brace
    c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(cx - 5, cy - 8.5);
    c.lineTo(cx + 5, cy - 1);
    c.stroke();

    // Smaller stacked top crate
    c.fillStyle = '#e8b46e';
    c.strokeStyle = INK;
    c.lineWidth = 1.7;
    c.beginPath();
    c.roundRect(cx - 2.5, cy - 16.5, 9, 7.5, 1.5);
    c.fill();
    c.stroke();

    // Coiled cream hemp rope beside seaward bollard
    const [rx, ry] = pt(len * 0.54, 4.5);
    c.fillStyle = '#f2dfb8';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(rx, ry, 5.4, 3.6, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#b58d58';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(rx, ry, 3.1, 2.0, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // 7. Warm Glowing Brass Harbor Lantern Post at the Seaward Tip of the Pier
  {
    const [lx, ly] = pt(len - 4, -halfW + 3.5);
    const flicker = 0.88 + Math.sin(time * 6.4 + harbor.shoreX) * 0.12;

    // Warm golden reflection shimmer on ocean water beneath the lantern tip
    const waterRef = c.createRadialGradient(lx + 4, ly + 17, 1, lx + 4, ly + 17, 18 * flicker);
    waterRef.addColorStop(0, 'rgba(255, 240, 150, 0.56)');
    waterRef.addColorStop(1, 'rgba(255, 210, 82, 0)');
    c.fillStyle = waterRef;
    c.beginPath();
    c.ellipse(lx + 4, ly + 17, 18 * flicker, 8 * flicker, 0, 0, Math.PI * 2);
    c.fill();

    // Timber harbor lantern post rising vertically (-Y)
    c.fillStyle = '#5e361d';
    c.strokeStyle = INK;
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(lx - 2.4, ly - 26, 4.8, 27, 2);
    c.fill();
    c.stroke();

    // Curved brass lantern arm
    const armDir = ux >= 0 ? 1 : -1;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(lx, ly - 24);
    c.quadraticCurveTo(lx + armDir * 6, ly - 29, lx + armDir * 9, ly - 23);
    c.stroke();

    // Warm glowing lantern housing + soft pulsing golden aura (ZERO shadowBlur!)
    const lcx = lx + armDir * 9;
    const lcy = ly - 19;
    const glowR = 20 * flicker;
    const lg = c.createRadialGradient(lcx, lcy, 1.5, lcx, lcy, glowR);
    lg.addColorStop(0, 'rgba(255, 252, 198, 0.95)');
    lg.addColorStop(0.45, 'rgba(255, 208, 72, 0.45)');
    lg.addColorStop(1, 'rgba(255, 188, 46, 0)');
    c.fillStyle = lg;
    c.beginPath();
    c.arc(lcx, lcy, glowR, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#fff5a6';
    c.strokeStyle = INK;
    c.lineWidth = 1.7;
    c.beginPath();
    c.roundRect(lcx - 3.6, lcy - 4, 7.2, 8.2, 2);
    c.fill();
    c.stroke();
    // Brass lantern cap
    c.fillStyle = '#e8a832';
    c.beginPath();
    c.moveTo(lcx - 5, lcy - 4);
    c.lineTo(lcx, lcy - 8.5);
    c.lineTo(lcx + 5, lcy - 4);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // 8. Moored Wooden Rowboat floating beside the pier with slack mooring rope & bobbing ripples!
  if (harbor.hasBoat) {
    // Pick lateral side pointing slightly more southward/seaward so the boat ALWAYS floats in deep water
    const boatSide: 1 | -1 = ny >= 0 ? 1 : -1;
    const [baseBx, baseBy] = pt(len * 0.72, boatSide * 35);
    const bobY = animated ? Math.sin(time * 2.4 + harbor.shoreX * 0.04) * 2.8 : 0;
    const bobRot = animated ? Math.sin(time * 1.85 + harbor.shoreY * 0.03) * 0.055 : 0;
    const bx = baseBx;
    const by = baseBy + bobY;

    // Animated pulsing water ripples hugging the bobbing boat hull
    const ripPhase = (time * 0.75 + harbor.shoreX * 0.01) % 1;
    const ripScale = 1 + ripPhase * 0.36;
    const ripAlpha = animated ? (1 - ripPhase) * 0.65 : 0.45;
    c.strokeStyle = `rgba(255, 255, 255, ${ripAlpha.toFixed(3)})`;
    c.lineWidth = 2.0;
    c.beginPath();
    c.ellipse(bx, by + 5, 22 * ripScale, 8.5 * ripScale, 0, 0, Math.PI * 2);
    c.stroke();

    // Inner bright foam ring right around hull waterline
    c.strokeStyle = 'rgba(224, 252, 255, 0.72)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.ellipse(bx, by + 4.5, 19.5, 7.2, 0, 0, Math.PI * 2);
    c.stroke();

    // Underwater hull shadow
    c.fillStyle = 'rgba(12, 46, 86, 0.28)';
    c.beginPath();
    c.ellipse(bx + 3, by + 7, 17, 6.2, 0, 0, Math.PI * 2);
    c.fill();

    // Charming clinker-built painted wooden rowboat
    c.save();
    c.translate(bx, by);
    c.rotate(bobRot);

    // Lower keel / painted hull body
    c.fillStyle = harbor.boatColor;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-18, -2);
    c.quadraticCurveTo(-13, 8, 0, 8.5);
    c.quadraticCurveTo(13, 8, 18, -2);
    c.quadraticCurveTo(10, -7, 0, -7.2);
    c.quadraticCurveTo(-10, -7, -18, -2);
    c.closePath();
    c.fill();
    c.stroke();

    // Warm cream interior deck hollow & floorboards
    c.fillStyle = '#c4864a';
    c.beginPath();
    c.ellipse(0, -1.5, 13.2, 4.4, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();

    // Two crosswise rowing benches (thwarts)
    c.fillStyle = '#f0cb8c';
    c.fillRect(-6.5, -5.2, 3.6, 7.4);
    c.strokeRect(-6.5, -5.2, 3.6, 7.4);
    c.fillRect(3.2, -5.2, 3.6, 7.4);
    c.strokeRect(3.2, -5.2, 3.6, 7.4);

    // Pair of miniature wooden oars resting neatly across thwarts
    c.strokeStyle = '#754420';
    c.lineWidth = 2.0;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-10, -3.5);
    c.lineTo(10, -0.5);
    c.moveTo(-9, 1.0);
    c.lineTo(9, -3.2);
    c.stroke();

    // Crisp sunlit white-cream hull trim stripe along gunwale
    c.strokeStyle = 'rgba(255, 250, 232, 0.85)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-14, 1.5);
    c.quadraticCurveTo(0, 5.2, 14, 1.5);
    c.stroke();

    c.restore();

    // Slack curved hemp mooring rope tying the boat bow to the nearest pier bollard!
    const [bolX, bolY] = pt(len * 0.62, boatSide * (halfW - 1.6));
    const bowDir = bolX >= bx ? 1 : -1;
    const bowX = bx + bowDir * 15;
    const bowY = by - 2;
    const midX = (bolX + bowX) * 0.5;
    const midY = Math.max(bolY - 5, bowY) + 8 + (animated ? Math.sin(time * 2.4) * 1.4 : 0);

    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bolX, bolY - 5);
    c.quadraticCurveTo(midX, midY, bowX, bowY);
    c.stroke();
    c.strokeStyle = '#f0dbb0';
    c.lineWidth = 1.6;
    c.stroke();
  }

  c.restore();
}

// ============================================================================
// 3. ROTATING WINDMILL LATTICE SAILS (EXPORTED FOR LIVE 60 FPS LAYER)
// ============================================================================

export function drawWindmillSails(
  c: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  scale: number,
  angle: number,
): void {
  c.save();
  c.translate(hubX, hubY);
  c.scale(scale, scale);
  c.rotate(angle);

  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);

    // Warm stitched cream canvas lattice sail panel
    const sailG = c.createLinearGradient(0, -18, 22, -84);
    sailG.addColorStop(0, '#fffcf2');
    sailG.addColorStop(0.6, '#f2e0be');
    sailG.addColorStop(1, '#d8bc90');
    c.fillStyle = sailG;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(3.2, -84, 19.5, 61, 3);
    c.fill();
    c.stroke();

    // Wooden lattice cross-slats & vertical spar
    c.strokeStyle = '#7c4824';
    c.lineWidth = 1.6;
    for (let sy = -74; sy <= -30; sy += 10.5) {
      c.beginPath();
      c.moveTo(3.5, sy);
      c.lineTo(22.5, sy);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(13, -84);
    c.lineTo(13, -23);
    c.stroke();

    // Stout walnut-oak primary spar beam
    c.fillStyle = '#734423';
    c.strokeStyle = INK;
    c.lineWidth = 2.3;
    c.beginPath();
    c.roundRect(-3.4, -88, 6.8, 88, 2);
    c.fill();
    c.stroke();

    // Brass tip cap
    c.fillStyle = '#ffcf56';
    c.fillRect(-3.4, -88, 6.8, 5);
    c.strokeRect(-3.4, -88, 6.8, 5);

    c.restore();
  }

  // Central riveted brass-and-oak hub medallion
  const hubG = c.createRadialGradient(-3, -3, 1, 0, 0, 12);
  hubG.addColorStop(0, '#fff5b0');
  hubG.addColorStop(0.55, '#ebaa34');
  hubG.addColorStop(1, '#995e14');
  c.fillStyle = hubG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, 10.8, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#fffce0';
  c.beginPath();
  c.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

// ============================================================================
// 4. INTERNAL HELPER RENDERERS FOR BESPOKE BIOME PROPS
// ============================================================================

function drawStorybookConifer(
  c: CanvasRenderingContext2D,
  scale: number,
  variant: number,
  snowy: boolean,
): void {
  c.save();
  c.scale(scale, scale);

  // Flared bark trunk
  const trG = c.createLinearGradient(-6, 0, 6, 0);
  trG.addColorStop(0, '#a36b3c');
  trG.addColorStop(0.55, '#6e4022');
  trG.addColorStop(1, '#472615');
  c.fillStyle = trG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-6, 3);
  c.quadraticCurveTo(-4, -10, -4, -22);
  c.lineTo(4, -22);
  c.quadraticCurveTo(4, -10, 6.8, 3);
  c.closePath();
  c.fill();
  c.stroke();

  const tiers = [
    { y: -15, w: 31, h: 24 },
    { y: -31, w: 26, h: 23 },
    { y: -46, w: 21, h: 21 },
    { y: -60, w: 16, h: 19 },
    { y: -73, w: 11, h: 16 },
  ];

  const lightC = snowy ? '#5fa392' : variant === 0 ? '#79cc6e' : '#64ba64';
  const midC = snowy ? '#34736c' : variant === 0 ? '#409450' : '#2f8047';
  const darkC = snowy ? '#1d474d' : variant === 0 ? '#235c3b' : '#1a4a33';

  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i];
    const g = c.createLinearGradient(-tier.w, tier.y - tier.h, tier.w, tier.y);
    g.addColorStop(0, lightC);
    g.addColorStop(0.46, midC);
    g.addColorStop(1, darkC);

    c.beginPath();
    c.moveTo(0, tier.y - tier.h);
    c.quadraticCurveTo(tier.w * 0.52, tier.y - tier.h * 0.45, tier.w, tier.y);
    c.quadraticCurveTo(tier.w * 0.65, tier.y + 6, tier.w * 0.34, tier.y + 1);
    c.quadraticCurveTo(0, tier.y + 7.5, -tier.w * 0.34, tier.y + 1);
    c.quadraticCurveTo(-tier.w * 0.65, tier.y + 6, -tier.w, tier.y);
    c.quadraticCurveTo(-tier.w * 0.52, tier.y - tier.h * 0.45, 0, tier.y - tier.h);
    c.closePath();
    c.fillStyle = g;
    c.fill();

    // Sunlit top-left bough rim highlight
    c.save();
    c.clip();
    c.strokeStyle = snowy ? 'rgba(186, 240, 248, 0.52)' : 'rgba(210, 250, 138, 0.48)';
    c.lineWidth = 3.0;
    c.beginPath();
    c.moveTo(-2, tier.y - tier.h + 2);
    c.quadraticCurveTo(-tier.w * 0.54, tier.y - tier.h * 0.45, -tier.w + 3, tier.y - 2);
    c.stroke();
    c.restore();

    c.strokeStyle = INK;
    c.lineWidth = 2.1;
    c.lineJoin = 'round';
    c.stroke();

    // Plush scalloped alpine snow pillows resting atop each bough tier
    if (snowy && i >= 1) {
      const sg = c.createLinearGradient(-tier.w, tier.y - tier.h, tier.w, tier.y);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.65, '#eef7ff');
      sg.addColorStop(1, '#c8e0f7');
      c.fillStyle = sg;
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      const sw = tier.w * 0.82;
      const sy = tier.y - tier.h * 0.28;
      c.beginPath();
      c.moveTo(0, tier.y - tier.h - 1);
      c.quadraticCurveTo(sw * 0.55, tier.y - tier.h * 0.55, sw, sy);
      c.quadraticCurveTo(sw * 0.45, sy + 5.5, 0, sy + 2.5);
      c.quadraticCurveTo(-sw * 0.45, sy + 5.5, -sw, sy);
      c.quadraticCurveTo(-sw * 0.55, tier.y - tier.h * 0.55, 0, tier.y - tier.h - 1);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }

  // Basal ground grass tuft or snow drift cushion
  c.fillStyle = snowy ? '#f0f8ff' : '#5cb655';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  if (snowy) {
    c.beginPath();
    c.ellipse(0, 3, 13, 4.6, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(-10, 3);
    c.quadraticCurveTo(-6, -5, -2, 2);
    c.quadraticCurveTo(2, -6, 6, 2);
    c.quadraticCurveTo(9, -3, 11, 3);
    c.closePath();
    c.fill();
    c.stroke();
  }

  c.restore();
}

function drawBroadleafCanopyTree(
  c: CanvasRenderingContext2D,
  scale: number,
  trunkColors: [string, string],
  canopyColors: [string, string, string],
  accentColor: string,
  kind: 'oak' | 'autumn_tree' | 'lavender_tree' | 'fairy_tree',
): void {
  c.save();
  c.scale(scale, scale);

  // Flared gnarled storybook bark trunk + peeking upper fork
  const trG = c.createLinearGradient(-8, 0, 8, 0);
  trG.addColorStop(0, trunkColors[0]);
  trG.addColorStop(1, trunkColors[1]);
  c.fillStyle = trG;
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-7.5, 3);
  c.quadraticCurveTo(-4.5, -13, -5.5, -29);
  c.lineTo(-12, -37);
  c.lineTo(-7, -38);
  c.lineTo(-1, -30);
  c.lineTo(8, -37);
  c.lineTo(12, -34);
  c.lineTo(5, -27);
  c.quadraticCurveTo(4.5, -13, 8.2, 3);
  c.closePath();
  c.fill();
  c.stroke();

  // 5-lobe rich radial-shaded leafy crown
  const puffs = [
    { x: -18, y: -38, r: 16.5 },
    { x: 18, y: -36, r: 15.5 },
    { x: -9, y: -52, r: 17.5 },
    { x: 10, y: -50, r: 16.5 },
    { x: 0, y: -40, r: 19.5 },
  ];
  for (const p of puffs) {
    const g = c.createRadialGradient(
      p.x - p.r * 0.36,
      p.y - p.r * 0.36,
      2,
      p.x,
      p.y,
      p.r * 1.15,
    );
    g.addColorStop(0, canopyColors[0]);
    g.addColorStop(0.58, canopyColors[1]);
    g.addColorStop(1, canopyColors[2]);
    c.fillStyle = g;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Sunlit dappled top-left leaf specular spots
  c.fillStyle = accentColor;
  c.beginPath();
  c.arc(-12, -58, 5.2, 0, Math.PI * 2);
  c.arc(-23, -43, 3.8, 0, Math.PI * 2);
  c.arc(4, -55, 4.0, 0, Math.PI * 2);
  c.fill();

  // Biome-specific storytelling flourishes
  if (kind === 'autumn_tree') {
    // Fallen colorful autumn leaves nestled on the ground around roots
    for (const [lx, ly, rot] of [
      [-15, 3, 0.3],
      [14, 4, -0.4],
      [-5, 6, 0.8],
    ]) {
      c.fillStyle = canopyColors[0];
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      c.beginPath();
      c.ellipse(lx, ly, 4.2, 2.2, rot, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  } else if (kind === 'fairy_tree') {
    // Glowing hanging dewdrop lantern fruits!
    for (const [fx, fy] of [
      [-16, -22],
      [15, -21],
      [2, -23],
    ]) {
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(fx, fy - 7);
      c.lineTo(fx, fy);
      c.stroke();
      c.fillStyle = '#fff9b8';
      c.beginPath();
      c.arc(fx, fy + 2, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  } else if (kind === 'lavender_tree') {
    // Tiny sparkling blossom petals
    drawSparkleStar(c, -8, -46, 3.8, '#fff7ff');
    drawSparkleStar(c, 12, -41, 3.2, '#ffe9ff');
  }

  c.restore();
}

function drawStorybookCottage(
  c: CanvasRenderingContext2D,
  scale: number,
  roofHue: 'terracotta' | 'crimson' | 'ochre',
  autumnTheme: boolean,
  flip: boolean,
): { chimneyX: number; chimneyY: number } {
  c.save();
  c.scale(flip ? -scale : scale, scale);

  // Brick/stone hearth chimney rising behind roof
  const chimG = c.createLinearGradient(14, -84, 28, -84);
  chimG.addColorStop(0, '#dfd0b8');
  chimG.addColorStop(1, '#9e846a');
  c.fillStyle = chimG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(14, -84, 13.5, 32, 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#efe0c8';
  c.beginPath();
  c.roundRect(11.5, -87, 18.5, 5.5, 2);
  c.fill();
  c.stroke();

  // Main plaster or warm honey-timber cottage walls
  const wallG = c.createLinearGradient(-34, -44, 34, 2);
  wallG.addColorStop(0, autumnTheme ? '#fff4dc' : '#fffaf0');
  wallG.addColorStop(0.65, autumnTheme ? '#eccca0' : '#f2e0c4');
  wallG.addColorStop(1, autumnTheme ? '#cca070' : '#d6b998');
  c.fillStyle = wallG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-34, 2);
  c.lineTo(-32, -44);
  c.lineTo(32, -44);
  c.lineTo(34, 2);
  c.closePath();
  c.fill();
  c.stroke();

  // Cobblestone base foundation plinth
  c.fillStyle = '#a89b8d';
  c.beginPath();
  c.roundRect(-36, -9, 72, 11.5, 3);
  c.fill();
  c.stroke();

  // Dark walnut half-timber beams & diagonal corner braces
  c.fillStyle = '#6c4024';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.fillRect(-33, -27, 66, 4.8);
  c.strokeRect(-33, -27, 66, 4.8);
  c.fillRect(-33, -44, 5.2, 36);
  c.fillRect(27.8, -44, 5.2, 36);
  c.fillRect(-2.5, -44, 4.8, 36);

  c.strokeStyle = '#6c4024';
  c.lineWidth = 3.6;
  c.beginPath();
  c.moveTo(-28, -27);
  c.lineTo(-16, -42);
  c.moveTo(28, -27);
  c.lineTo(16, -42);
  c.stroke();

  // Arched plank wooden door with brass knob
  const doorG = c.createLinearGradient(-22, -24, -8, 2);
  doorG.addColorStop(0, '#9e6234');
  doorG.addColorStop(1, '#5e3418');
  c.fillStyle = doorG;
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-22, 2);
  c.lineTo(-22, -16);
  c.arc(-14.5, -16, 7.5, Math.PI, 0);
  c.lineTo(-7, 2);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(-10.2, -9, 1.8, 0, Math.PI * 2);
  c.fill();

  // Warm glowing shuttered mullioned window + blooming flowerbox
  c.fillStyle = autumnTheme ? '#3f8a78' : '#5aa6de';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.fillRect(4, -22, 5.2, 13.5);
  c.strokeRect(4, -22, 5.2, 13.5);
  c.fillRect(21.5, -22, 5.2, 13.5);
  c.strokeRect(21.5, -22, 5.2, 13.5);

  const winG = c.createRadialGradient(15.5, -15, 1, 15.5, -15, 10);
  winG.addColorStop(0, '#fff9c4');
  winG.addColorStop(0.6, '#ffcf58');
  winG.addColorStop(1, '#e68e28');
  c.fillStyle = winG;
  c.fillRect(9.2, -22, 12.3, 13.5);
  c.strokeRect(9.2, -22, 12.3, 13.5);
  c.beginPath();
  c.moveTo(15.3, -22);
  c.lineTo(15.3, -8.5);
  c.moveTo(9.2, -15.2);
  c.lineTo(21.5, -15.2);
  c.stroke();

  c.fillStyle = '#7c4824';
  c.fillRect(7.5, -8.5, 16, 4.2);
  c.strokeRect(7.5, -8.5, 16, 4.2);
  c.fillStyle = autumnTheme ? '#e8782c' : '#56b854';
  c.beginPath();
  c.arc(11.5, -9.5, 2.8, 0, Math.PI * 2);
  c.arc(19.5, -9.5, 2.8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffe466';
  c.beginPath();
  c.arc(15.5, -10.5, 2.2, 0, Math.PI * 2);
  c.fill();

  // Steep pitched scalloped shingle roof
  const roofPal: Record<typeof roofHue, [string, string, string]> = {
    terracotta: ['#eb7a48', '#c9522c', '#923218'],
    crimson: ['#e65462', '#b8283c', '#821828'],
    ochre: ['#f0b446', '#cc8424', '#945814'],
  };
  const [rc1, rc2, rc3] = roofPal[roofHue];
  const roofG = c.createLinearGradient(-42, -80, 42, -38);
  roofG.addColorStop(0, rc1);
  roofG.addColorStop(0.55, rc2);
  roofG.addColorStop(1, rc3);

  const traceRoof = () => {
    c.beginPath();
    c.moveTo(-43, -38);
    c.quadraticCurveTo(-21, -59, 0, -81);
    c.quadraticCurveTo(21, -59, 43, -38);
    c.lineTo(38, -34);
    c.quadraticCurveTo(0, -40, -38, -34);
    c.closePath();
  };

  c.save();
  traceRoof();
  c.fillStyle = roofG;
  c.fill();
  c.clip();
  c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
  c.lineWidth = 1.3;
  for (let row = 0; row < 5; row++) {
    const ry = -72 + row * 8;
    const hw = 9 + row * 8.2;
    for (let sx = -hw; sx <= hw; sx += 8.4) {
      c.beginPath();
      c.arc(sx + (row % 2) * 4.2, ry, 4.6, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
  }
  c.restore();
  traceRoof();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.stroke();

  // Round attic dormer window
  c.fillStyle = '#fff5b8';
  c.strokeStyle = INK;
  c.lineWidth = 1.9;
  c.beginPath();
  c.arc(0, -52, 5.8, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(0, -57.8);
  c.lineTo(0, -46.2);
  c.moveTo(-5.8, -52);
  c.lineTo(5.8, -52);
  c.stroke();

  // Autumn pumpkin or meadow corner bushes anchoring cottage to earth
  if (autumnTheme) {
    // Cozy harvest pumpkin by doorstep & golden bush
    c.fillStyle = '#d96e26';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(-33, 0, 8.5, Math.PI, 0);
    c.fill();
    c.stroke();

    c.fillStyle = '#ff8c2e';
    c.beginPath();
    c.ellipse(31, 0, 6.2, 5.0, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#489642';
    c.fillRect(30, -6.5, 2.2, 3);
  } else {
    c.fillStyle = '#4ca64f';
    c.strokeStyle = INK;
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(-34, 0, 8.5, Math.PI, 0);
    c.arc(34, 0, 9.2, Math.PI, 0);
    c.fill();
    c.stroke();
  }

  c.restore();

  return {
    chimneyX: (flip ? -20.8 : 20.8) * scale,
    chimneyY: -87 * scale,
  };
}

function drawWindmillTowerBody(
  c: CanvasRenderingContext2D,
  scale: number,
  variant: number,
  woodPattern: CanvasPattern | null,
): { hubX: number; hubY: number } {
  c.save();
  c.scale(scale, scale);

  // Tapered timber upper tower
  const towerG = c.createLinearGradient(-32, -110, 32, 0);
  towerG.addColorStop(0, variant === 0 ? '#cf9256' : '#d8a66c');
  towerG.addColorStop(0.55, variant === 0 ? '#9e6434' : '#ab723e');
  towerG.addColorStop(1, '#683c1c');
  c.beginPath();
  c.moveTo(-32, 2);
  c.lineTo(-21, -100);
  c.lineTo(21, -100);
  c.lineTo(32, 2);
  c.closePath();
  c.fillStyle = towerG;
  c.fill();
  if (woodPattern) {
    c.save();
    c.clip();
    c.fillStyle = woodPattern;
    c.fillRect(-36, -106, 72, 112);
    c.restore();
  }
  c.strokeStyle = INK;
  c.lineWidth = 2.7;
  c.stroke();

  // Vertical plank grooves
  c.strokeStyle = 'rgba(43, 22, 62, 0.32)';
  c.lineWidth = 1.3;
  for (let px = -14; px <= 14; px += 7) {
    c.beginPath();
    c.moveTo(px * 0.72, -98);
    c.lineTo(px * 1.12, -28);
    c.stroke();
  }

  // Grounded ashlar stone masonry base
  const stoneG = c.createLinearGradient(-36, -30, 36, 4);
  stoneG.addColorStop(0, '#ece0c6');
  stoneG.addColorStop(0.6, '#c9b396');
  stoneG.addColorStop(1, '#947e65');
  c.fillStyle = stoneG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-36, 4);
  c.lineTo(-32, -29);
  c.lineTo(32, -29);
  c.lineTo(36, 4);
  c.closePath();
  c.fill();
  c.stroke();

  // Stone block seams
  c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-34, -17);
  c.lineTo(34, -17);
  c.moveTo(-35, -6);
  c.lineTo(35, -6);
  for (let sx = -22; sx <= 22; sx += 15) {
    c.moveTo(sx, -29);
    c.lineTo(sx, -17);
    c.moveTo(sx + 7, -17);
    c.lineTo(sx + 7, -6);
  }
  c.stroke();

  // Wrap-around wooden catwalk gallery deck & railing spindles
  c.fillStyle = '#854e26';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(-39, -35, 78, 6.8, 3);
  c.fill();
  c.stroke();
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-37, -43.5);
  c.lineTo(37, -43.5);
  for (let rx = -35; rx <= 35; rx += 8.75) {
    c.moveTo(rx, -43.5);
    c.lineTo(rx, -35);
  }
  c.stroke();

  // Arched wooden mill door
  c.fillStyle = '#63371b';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-9.5, 4);
  c.lineTo(-9.5, -13.5);
  c.arc(0, -13.5, 9.5, Math.PI, 0);
  c.lineTo(9.5, 4);
  c.closePath();
  c.fill();
  c.stroke();

  // Glowing loft window
  c.fillStyle = '#ffe078';
  c.beginPath();
  c.roundRect(-6.5, -73, 13, 17, [6.5, 6.5, 2, 2]);
  c.fill();
  c.stroke();

  // Curved shingled mill dome cap
  const capG = c.createLinearGradient(-26, -136, 26, -98);
  if (variant === 0) {
    capG.addColorStop(0, '#e87346');
    capG.addColorStop(0.55, '#ba4429');
    capG.addColorStop(1, '#7d2618');
  } else {
    capG.addColorStop(0, '#628ee6');
    capG.addColorStop(0.55, '#3b5eb5');
    capG.addColorStop(1, '#223878');
  }
  c.fillStyle = capG;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-27, -99);
  c.quadraticCurveTo(-23, -132, 0, -138);
  c.quadraticCurveTo(23, -132, 27, -99);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore();
  return { hubX: 0, hubY: -110 * scale };
}

// ============================================================================
// 5. BESPOKE HAND-CRAFTED WORLD PROP RENDERER (ALL 52 PropKind VALUES!)
// ============================================================================

export function drawLuxuryWorldProp(
  c: CanvasRenderingContext2D,
  prop: WorldProp,
  t: number,
  woodPattern: CanvasPattern | null,
  anchorsOut?: BakedPropAnchors,
): void {
  const { kind, x, y, scale, variant, flip, regionStage } = prop;
  const phase = (x * 0.013 + y * 0.009) % (Math.PI * 2);

  c.save();
  c.translate(x, y);

  switch (kind) {
    // ------------------------------------------------------------------------
    // 4 DISTINCT SCULPTED GEOLOGICAL ROCK FAMILIES (ZERO GENERIC GREY TRIANGLES!)
    // ------------------------------------------------------------------------

    case 'moss_crag': {
      // Family 1: 3 genuinely distinct mossy boulder formations (twin crags, flower-decked ledge, jagged slate outcrop)
      const s = scale * 1.04;
      const v = ((variant % 3) + 3) % 3;
      drawGroundedShadow(c, 0, 2, (v === 1 ? 37 : 34) * s, 11 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      if (v === 0) {
        // Variant 0: Mossy twin crags with deep crevices & scalloped moss crowns
        const rearG = c.createLinearGradient(-30, -30, -6, 2);
        rearG.addColorStop(0, '#dedbd0');
        rearG.addColorStop(0.6, '#b0ada4');
        rearG.addColorStop(1, '#78757a');
        c.fillStyle = rearG;
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-34, 3);
        c.lineTo(-30, -16);
        c.lineTo(-16, -27);
        c.lineTo(-3, -19);
        c.lineTo(-2, 3);
        c.closePath();
        c.fill();
        c.stroke();

        const mainG = c.createLinearGradient(-16, -42, 26, 4);
        mainG.addColorStop(0, '#eae6da');
        mainG.addColorStop(0.55, '#c2bdb4');
        mainG.addColorStop(1, '#848086');
        c.fillStyle = mainG;
        c.beginPath();
        c.moveTo(-20, 4);
        c.lineTo(-15, -24);
        c.lineTo(-2, -38);
        c.lineTo(14, -33);
        c.lineTo(25, -16);
        c.lineTo(29, 4);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = 'rgba(43, 22, 62, 0.16)';
        c.beginPath();
        c.moveTo(4, -36);
        c.lineTo(14, -33);
        c.lineTo(25, -16);
        c.lineTo(29, 4);
        c.lineTo(8, 4);
        c.closePath();
        c.fill();

        c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-3, -24);
        c.lineTo(3, -14);
        c.lineTo(-1, -4);
        c.moveTo(3, -14);
        c.lineTo(11, -11);
        c.stroke();

        c.fillStyle = '#cfcabf';
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.beginPath();
        c.ellipse(16, 2, 10, 6.2, 0.12, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        const mossG = c.createLinearGradient(-18, -40, 18, -18);
        mossG.addColorStop(0, '#9ef06c');
        mossG.addColorStop(0.55, '#52b04c');
        mossG.addColorStop(1, '#2b6e3c');
        c.fillStyle = mossG;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(-16, -22);
        c.quadraticCurveTo(-11, -36, -1, -39);
        c.quadraticCurveTo(10, -40, 17, -28);
        c.quadraticCurveTo(12, -20, 6, -24);
        c.quadraticCurveTo(0, -17, -6, -23);
        c.quadraticCurveTo(-12, -18, -16, -22);
        c.closePath();
        c.fill();
        c.stroke();

        c.beginPath();
        c.ellipse(-20, -23, 9.5, 4.8, -0.22, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = '#ffe566';
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(-14, -27, 2.8, 0, Math.PI * 2);
        c.arc(8, -29, 2.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else if (v === 1) {
        // Variant 1: Low stepped mossy stone ledge blanketed with blooming meadow flowers
        const ledgeG = c.createLinearGradient(-36, -24, 34, 4);
        ledgeG.addColorStop(0, '#ebe4d4');
        ledgeG.addColorStop(0.55, '#c4baaa');
        ledgeG.addColorStop(1, '#877f80');
        c.fillStyle = ledgeG;
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-37, 3);
        c.lineTo(-34, -14);
        c.lineTo(-14, -22);
        c.lineTo(14, -24);
        c.lineTo(31, -15);
        c.lineTo(36, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Stepped front rock shelf
        const shelfG = c.createLinearGradient(-22, -12, 24, 5);
        shelfG.addColorStop(0, '#dcd5c6');
        shelfG.addColorStop(1, '#9c9490');
        c.fillStyle = shelfG;
        c.beginPath();
        c.moveTo(-24, 4);
        c.lineTo(-20, -9);
        c.lineTo(16, -10);
        c.lineTo(25, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Horizontal sedimentary fracture lines
        c.strokeStyle = 'rgba(43, 22, 62, 0.36)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(-31, -7);
        c.lineTo(-21, -7);
        c.moveTo(19, -6);
        c.lineTo(32, -6);
        c.stroke();

        // Thick scalloped emerald moss carpet draped over upper & lower ledges
        const mossG = c.createLinearGradient(-32, -26, 30, -8);
        mossG.addColorStop(0, '#a6f56e');
        mossG.addColorStop(0.55, '#54b84e');
        mossG.addColorStop(1, '#2b733c');
        c.fillStyle = mossG;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(-33, -13);
        c.quadraticCurveTo(-18, -26, 0, -26);
        c.quadraticCurveTo(20, -27, 31, -14);
        c.quadraticCurveTo(24, -7, 15, -13);
        c.quadraticCurveTo(6, -6, -4, -12);
        c.quadraticCurveTo(-15, -6, -24, -12);
        c.quadraticCurveTo(-29, -9, -33, -13);
        c.closePath();
        c.fill();
        c.stroke();

        // Moss lip on front step
        c.beginPath();
        c.ellipse(-4, -9, 13, 3.6, 0.04, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Blooming wildflower cluster adorning the mossy ledge!
        const blooms: Array<[number, number, string]> = [
          [-21, -18, '#ff7ca8'],
          [-10, -21, '#ffe866'],
          [3, -19, '#ffffff'],
          [16, -20, '#ff7ca8'],
          [24, -15, '#8ee0ff'],
          [-12, -10, '#ffe866'],
        ];
        for (const [fx, fy, fc] of blooms) {
          c.fillStyle = fc;
          c.strokeStyle = INK;
          c.lineWidth = 1.25;
          c.beginPath();
          c.arc(fx, fy, 3.1, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = '#ffbe2e';
          c.beginPath();
          c.arc(fx, fy, 1.1, 0, Math.PI * 2);
          c.fill();
        }

        // Small mossy stepping pebble on lower right
        c.fillStyle = '#d4cdc0';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(29, 3, 7.5, 4.2, -0.1, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else {
        // Variant 2: Jagged cool slate outcrop with lush emerald fern tufts
        const slateRearG = c.createLinearGradient(-28, -34, 0, 4);
        slateRearG.addColorStop(0, '#9faec4');
        slateRearG.addColorStop(0.55, '#6d7c94');
        slateRearG.addColorStop(1, '#434d66');
        c.fillStyle = slateRearG;
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-32, 3);
        c.lineTo(-28, -22);
        c.lineTo(-14, -36);
        c.lineTo(-3, -16);
        c.lineTo(-2, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Tall slanted central slate spire shard
        const slateMainG = c.createLinearGradient(-12, -46, 20, 4);
        slateMainG.addColorStop(0, '#b5c4d6');
        slateMainG.addColorStop(0.5, '#77879e');
        slateMainG.addColorStop(1, '#47536b');
        c.fillStyle = slateMainG;
        c.beginPath();
        c.moveTo(-16, 4);
        c.lineTo(-8, -32);
        c.lineTo(7, -45);
        c.lineTo(17, -28);
        c.lineTo(22, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Crisp angular dark slate facet plane
        c.fillStyle = 'rgba(34, 24, 58, 0.28)';
        c.beginPath();
        c.moveTo(7, -45);
        c.lineTo(17, -28);
        c.lineTo(22, 4);
        c.lineTo(4, 4);
        c.lineTo(2, -26);
        c.closePath();
        c.fill();

        // Secondary sharp angled right slate slab
        c.fillStyle = '#8b9ab0';
        c.beginPath();
        c.moveTo(10, 4);
        c.lineTo(20, -21);
        c.lineTo(31, -17);
        c.lineTo(33, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Moss cushion tucked in rock saddle
        c.fillStyle = '#5ac252';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(-10, -20, 8.5, 4.4, -0.35, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Arching lush storybook emerald fern fronds fanning from outcrop base!
        const drawFernFrond = (ox: number, oy: number, dir: number, len: number, lift: number) => {
          c.strokeStyle = INK;
          c.lineWidth = 3.8;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(ox, oy);
          c.quadraticCurveTo(ox + dir * len * 0.45, oy - lift, ox + dir * len, oy - lift * 0.45);
          c.stroke();
          c.strokeStyle = '#62d156';
          c.lineWidth = 2.0;
          c.stroke();
          // Tiny fern leaflet ticks along arc
          c.fillStyle = '#8ef070';
          c.strokeStyle = INK;
          c.lineWidth = 1.0;
          for (let f = 0.28; f <= 0.85; f += 0.26) {
            const lx = ox + dir * len * f;
            const ly = oy - lift * (1.25 * f - 0.65 * f * f);
            c.beginPath();
            c.ellipse(lx, ly - 1.5, 3.8, 1.9, dir * -0.45, 0, Math.PI * 2);
            c.fill();
            c.stroke();
          }
        };
        drawFernFrond(-18, 3, -1, 18, 15);
        drawFernFrond(-14, 2, -1, 13, 21);
        drawFernFrond(16, 3, 1, 17, 14);
        drawFernFrond(12, 2, 1, 12, 19);
      }

      c.restore();
      break;
    }

    case 'rock_mesa': {
      // Family 2: 3 genuinely distinct terracotta desert silhouettes (stepped plateau, twin hoodoo pillars, tilted eroded bluff)
      const s = scale * 1.08;
      const v = ((variant % 3) + 3) % 3;
      drawGroundedShadow(c, 0, 2, (v === 1 ? 38 : 44) * s, 14 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      if (v === 0) {
        // Variant 0: Broad flat-top stepped red-sandstone desert plateau
        const mesaG = c.createLinearGradient(-38, -52, 38, 4);
        mesaG.addColorStop(0, '#f7b270');
        mesaG.addColorStop(0.48, '#d46c36');
        mesaG.addColorStop(1, '#8c371c');
        c.fillStyle = mesaG;
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-42, 4);
        c.lineTo(-33, -24);
        c.lineTo(-27, -28);
        c.lineTo(-22, -48);
        c.lineTo(16, -48);
        c.lineTo(23, -28);
        c.lineTo(31, -22);
        c.lineTo(41, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Warm sunlit flat sandstone cap ledge
        c.fillStyle = '#ffd494';
        c.beginPath();
        c.ellipse(-3, -48, 19, 4.8, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Stratified geological canyon color bands
        c.strokeStyle = 'rgba(255, 224, 170, 0.56)';
        c.lineWidth = 3.0;
        c.beginPath();
        c.moveTo(-25, -34);
        c.lineTo(19, -34);
        c.moveTo(-32, -18);
        c.lineTo(29, -18);
        c.stroke();

        c.strokeStyle = 'rgba(116, 36, 18, 0.45)';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-29, -26);
        c.lineTo(24, -26);
        c.moveTo(-36, -9);
        c.lineTo(35, -9);
        c.stroke();

        // Right-hand shadowed canyon cliff plane & vertical erosion fissures
        c.fillStyle = 'rgba(66, 20, 42, 0.22)';
        c.beginPath();
        c.moveTo(6, -44);
        c.lineTo(16, -48);
        c.lineTo(23, -28);
        c.lineTo(31, -22);
        c.lineTo(41, 4);
        c.lineTo(12, 4);
        c.closePath();
        c.fill();

        c.strokeStyle = 'rgba(43, 22, 62, 0.42)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-8, -42);
        c.lineTo(-10, -16);
        c.moveTo(8, -36);
        c.lineTo(11, -12);
        c.stroke();

        // Tiny sagebrush shrub at canyon foot
        c.fillStyle = '#88b35e';
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(-32, 3, 5.2, Math.PI, 0);
        c.arc(-26, 3, 4.0, Math.PI, 0);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (v === 1) {
        // Variant 1: Slender tall double-hoodoo pillar formation!
        // Secondary shorter companion hoodoo spire on right
        const secG = c.createLinearGradient(8, -42, 34, 4);
        secG.addColorStop(0, '#f7be80');
        secG.addColorStop(0.55, '#cf6a34');
        secG.addColorStop(1, '#853318');
        c.fillStyle = secG;
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(6, 4);
        c.lineTo(11, -14);
        c.lineTo(14, -27);
        c.lineTo(8, -34);
        c.lineTo(12, -41);
        c.lineTo(27, -41);
        c.lineTo(31, -33);
        c.lineTo(24, -26);
        c.lineTo(27, -14);
        c.lineTo(34, 4);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = '#ffd9a0';
        c.beginPath();
        c.ellipse(19.5, -40.5, 8.2, 2.8, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Primary tall slender desert hoodoo chimney pillar on left-center
        const priG = c.createLinearGradient(-30, -64, 16, 4);
        priG.addColorStop(0, '#f9c284');
        priG.addColorStop(0.52, '#d66e36');
        priG.addColorStop(1, '#8a341a');
        c.fillStyle = priG;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-33, 4);
        c.lineTo(-24, -18);
        c.lineTo(-15, -24);
        c.lineTo(-13, -44);
        c.lineTo(-22, -52);
        c.lineTo(-17, -62);
        c.lineTo(4, -62);
        c.lineTo(10, -52);
        c.lineTo(1, -43);
        c.lineTo(4, -22);
        c.lineTo(15, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Sunlit flat sandstone cap slab balancing on tall hoodoo
        c.fillStyle = '#ffdea6';
        c.beginPath();
        c.ellipse(-6.5, -61.5, 11.5, 3.6, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Shaded right neck & horizontal wind-carved neck bands
        c.fillStyle = 'rgba(66, 20, 42, 0.22)';
        c.beginPath();
        c.moveTo(-3, -58);
        c.lineTo(4, -62);
        c.lineTo(10, -52);
        c.lineTo(1, -43);
        c.lineTo(4, -22);
        c.lineTo(15, 4);
        c.lineTo(-2, 4);
        c.closePath();
        c.fill();

        c.strokeStyle = 'rgba(255, 228, 178, 0.56)';
        c.lineWidth = 2.3;
        c.beginPath();
        c.moveTo(-14, -36);
        c.lineTo(2, -36);
        c.moveTo(-22, -14);
        c.lineTo(6, -14);
        c.moveTo(12, -20);
        c.lineTo(26, -20);
        c.stroke();
      } else {
        // Variant 2: Eroded tilted desert sandstone bluff with sweeping diagonal strata & wind-carved undercut!
        const bluffG = c.createLinearGradient(-40, -56, 38, 4);
        bluffG.addColorStop(0, '#f8ba7a');
        bluffG.addColorStop(0.5, '#d16532');
        bluffG.addColorStop(1, '#823018');
        c.fillStyle = bluffG;
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-43, 4);
        c.lineTo(-32, -12);
        c.lineTo(-14, -23);
        c.lineTo(4, -39);
        c.lineTo(23, -54);
        c.lineTo(35, -48);
        c.lineTo(31, -30);
        // Wind-carved undercut overhang on right cliff face
        c.quadraticCurveTo(22, -18, 30, -8);
        c.lineTo(36, 4);
        c.closePath();
        c.fill();
        c.stroke();

        // Deep shaded cliff face under the tilted bluff overhang
        c.fillStyle = 'rgba(58, 18, 40, 0.28)';
        c.beginPath();
        c.moveTo(23, -54);
        c.lineTo(35, -48);
        c.lineTo(31, -30);
        c.quadraticCurveTo(22, -18, 30, -8);
        c.lineTo(36, 4);
        c.lineTo(13, 4);
        c.lineTo(18, -26);
        c.closePath();
        c.fill();

        // Sweeping tilted diagonal strata stripes following the geological uplift!
        c.strokeStyle = 'rgba(255, 224, 168, 0.58)';
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(-24, -10);
        c.lineTo(27, -42);
        c.moveTo(-34, -1);
        c.lineTo(24, -29);
        c.stroke();

        c.strokeStyle = 'rgba(112, 34, 18, 0.45)';
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(-14, -2);
        c.lineTo(23, -19);
        c.stroke();

        // Sunlit rim highlight along the ascending left bluff spine
        c.strokeStyle = '#ffdfa6';
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-28, -12);
        c.lineTo(4, -38);
        c.lineTo(22, -52);
        c.stroke();

        // Scattered red sandstone talus pebbles & tiny golden desert bloom at base
        c.fillStyle = '#c96234';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(-26, 3, 7.2, 4.0, -0.1, 0, Math.PI * 2);
        c.ellipse(4, 3.5, 5.8, 3.4, 0.14, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = '#ffe052';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(-14, 2, 2.8, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      c.restore();
      break;
    }

    case 'alpine_boulder': {
      // Family 3: Glacial slate-blue rugged granite rock cluster draped in sparkling white snowdrifts!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 2, 34 * s, 11 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Left jagged granite crag
      const leftG = c.createLinearGradient(-32, -32, 0, 4);
      leftG.addColorStop(0, '#a6bad1');
      leftG.addColorStop(0.55, '#6c83a0');
      leftG.addColorStop(1, '#3e516b');
      c.fillStyle = leftG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-34, 3);
      c.lineTo(-27, -20);
      c.lineTo(-11, -33);
      c.lineTo(4, -22);
      c.lineTo(6, 3);
      c.closePath();
      c.fill();
      c.stroke();

      // Main tall glacial boulder
      const mainG = c.createLinearGradient(-8, -42, 30, 4);
      mainG.addColorStop(0, '#b5c9de');
      mainG.addColorStop(0.55, '#7289a6');
      mainG.addColorStop(1, '#41536e');
      c.fillStyle = mainG;
      c.beginPath();
      c.moveTo(-12, 4);
      c.lineTo(-6, -26);
      c.lineTo(8, -40);
      c.lineTo(23, -29);
      c.lineTo(32, -10);
      c.lineTo(30, 4);
      c.closePath();
      c.fill();
      c.stroke();

      // Faceted cold indigo right-hand shadow plane
      c.fillStyle = 'rgba(30, 44, 78, 0.30)';
      c.beginPath();
      c.moveTo(8, -40);
      c.lineTo(23, -29);
      c.lineTo(32, -10);
      c.lineTo(30, 4);
      c.lineTo(10, 4);
      c.closePath();
      c.fill();

      // Thick pillowy sparkling white snowdrifts draped over granite ledges!
      const snowG = c.createLinearGradient(-24, -40, 22, -12);
      snowG.addColorStop(0, '#ffffff');
      snowG.addColorStop(0.68, '#e8f4ff');
      snowG.addColorStop(1, '#c2dcf5');
      c.fillStyle = snowG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;

      // Snow cap on primary boulder
      c.beginPath();
      c.moveTo(-6, -24);
      c.quadraticCurveTo(0, -39, 8, -41);
      c.quadraticCurveTo(18, -38, 25, -26);
      c.quadraticCurveTo(18, -19, 11, -24);
      c.quadraticCurveTo(4, -17, -2, -23);
      c.closePath();
      c.fill();
      c.stroke();

      // Snow cap on left boulder
      c.beginPath();
      c.moveTo(-26, -19);
      c.quadraticCurveTo(-18, -33, -10, -34);
      c.quadraticCurveTo(-3, -31, 0, -23);
      c.quadraticCurveTo(-8, -19, -15, -22);
      c.quadraticCurveTo(-21, -17, -26, -19);
      c.closePath();
      c.fill();
      c.stroke();

      // Snowdrift mound hugging the ground base + sparkle glints
      c.beginPath();
      c.ellipse(-18, 3, 14, 4.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      drawSparkleStar(c, 5, -35, 3.6, '#ffffff');
      drawSparkleStar(c, -14, -28, 2.8, '#ffffff');

      c.restore();
      break;
    }

    case 'crystal_monolith': {
      // Family 4: Carved lavender-obsidian standing menhir inlaid with glowing cyan/violet rune crystal veins!
      const s = scale * 1.04;
      const isCyan = variant === 0;
      const runeHi = isCyan ? '#b8fffc' : '#f2c4ff';
      const runeMid = isCyan ? '#3ae8e0' : '#c068ff';
      drawGroundedShadow(c, 0, 2, 26 * s, 9.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Subtle glowing ambient rune aura behind standing stone (ZERO shadowBlur!)
      const auraG = c.createRadialGradient(0, -30, 4, 0, -30, 34);
      auraG.addColorStop(0, isCyan ? 'rgba(96, 248, 240, 0.42)' : 'rgba(204, 128, 255, 0.42)');
      auraG.addColorStop(1, 'rgba(96, 248, 240, 0)');
      c.fillStyle = auraG;
      c.beginPath();
      c.arc(0, -30, 34, 0, Math.PI * 2);
      c.fill();

      // Grounded carved stone pedestal ring
      c.fillStyle = '#4e3375';
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.ellipse(0, 2, 22, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Tall beveled lavender-obsidian standing monolith slab
      const monoG = c.createLinearGradient(-16, -62, 16, 2);
      monoG.addColorStop(0, '#6a4a9c');
      monoG.addColorStop(0.5, '#3f246b');
      monoG.addColorStop(1, '#231142');
      c.fillStyle = monoG;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-15, 2);
      c.lineTo(-17, -26);
      c.lineTo(-11, -54);
      c.lineTo(1, -64);
      c.lineTo(13, -52);
      c.lineTo(16, -24);
      c.lineTo(14, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Sunlit left beveled obsidian facet
      c.fillStyle = 'rgba(182, 146, 238, 0.25)';
      c.beginPath();
      c.moveTo(-15, 2);
      c.lineTo(-17, -26);
      c.lineTo(-11, -54);
      c.lineTo(1, -64);
      c.lineTo(-2, 2);
      c.closePath();
      c.fill();

      // Glowing inlaid geometric rune crystal veins etched down the monolith face!
      c.strokeStyle = runeMid;
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const traceRunes = () => {
        c.beginPath();
        // Top diamond rune
        c.moveTo(0, -52);
        c.lineTo(-6, -42);
        c.lineTo(0, -32);
        c.lineTo(6, -42);
        c.closePath();
        // Central stem & branching rune chevrons
        c.moveTo(0, -32);
        c.lineTo(0, -8);
        c.moveTo(-7, -24);
        c.lineTo(0, -18);
        c.lineTo(7, -24);
        c.moveTo(-5, -13);
        c.lineTo(0, -9);
        c.lineTo(5, -13);
      };
      traceRunes();
      c.stroke();
      c.strokeStyle = runeHi;
      c.lineWidth = 1.5;
      traceRunes();
      c.stroke();

      // Small glowing crystal shards sprouting from the monolith pedestal
      for (const [cx, h, rot] of [
        [-17, 16, -0.35],
        [16, 14, 0.38],
      ]) {
        c.save();
        c.translate(cx, 2);
        c.rotate(rot);
        c.fillStyle = runeMid;
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-4, 0);
        c.lineTo(0, -h);
        c.lineTo(4, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }

      c.restore();
      break;
    }

    // ------------------------------------------------------------------------
    // VILLAGES, WINDMILLS & LIGHTHOUSES (WITH LIVE ANCHOR REGISTRATION!)
    // ------------------------------------------------------------------------

    case 'cottage': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 35 * s, 11 * s);
      const hue = variant === 0 ? 'terracotta' : variant === 1 ? 'crimson' : 'ochre';
      const chim = drawStorybookCottage(c, s, hue, false, Boolean(flip));
      if (anchorsOut) {
        anchorsOut.chimneys.push({
          x: x + chim.chimneyX,
          y: y + chim.chimneyY,
          regionStage,
        });
      }
      break;
    }

    case 'autumn_cottage': {
      const s = scale * 0.95;
      drawGroundedShadow(c, 0, 0, 35 * s, 11 * s);
      const hue = variant === 0 ? 'crimson' : 'ochre';
      const chim = drawStorybookCottage(c, s, hue, true, Boolean(flip));
      if (anchorsOut) {
        anchorsOut.chimneys.push({
          x: x + chim.chimneyX,
          y: y + chim.chimneyY,
          regionStage,
        });
      }
      break;
    }

    case 'snow_cabin': {
      const s = scale * 0.98;
      drawGroundedShadow(c, 0, 0, 34 * s, 10.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Stone fireplace chimney with thick snow rim
      c.fillStyle = '#9e4749';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(11, -56, 10, 22, 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.roundRect(9, -58, 14, 4.5, 2);
      c.fill();
      c.stroke();

      // Rounded horizontal honey-cedar log cabin walls
      const logG = c.createLinearGradient(-26, -32, 26, 2);
      logG.addColorStop(0, '#c98648');
      logG.addColorStop(0.6, '#9c5d2c');
      logG.addColorStop(1, '#6e3d1a');
      c.fillStyle = logG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(-26, -32, 52, 34, 4);
      c.fill();
      c.stroke();

      // Horizontal log grooves & notched log ends
      c.strokeStyle = 'rgba(43, 22, 62, 0.36)';
      c.lineWidth = 1.4;
      for (let ly = -25; ly <= -5; ly += 6.5) {
        c.beginPath();
        c.moveTo(-25, ly);
        c.lineTo(25, ly);
        c.stroke();
      }
      // Corner log ends
      c.fillStyle = '#e0ab6c';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      for (const side of [-27, 27]) {
        for (let ly = -28; ly <= -4; ly += 8) {
          c.beginPath();
          c.arc(side, ly, 2.8, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      }

      // Arched timber door & twin warm glowing snow-framed windows
      c.fillStyle = '#633519';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-5.5, 2);
      c.lineTo(-5.5, -13);
      c.arc(0, -13, 5.5, Math.PI, 0);
      c.lineTo(5.5, 2);
      c.closePath();
      c.fill();
      c.stroke();

      for (const wx of [-16, 16]) {
        const wg = c.createRadialGradient(wx, -17, 1, wx, -17, 8);
        wg.addColorStop(0, '#fff9c4');
        wg.addColorStop(0.65, '#ffcf54');
        wg.addColorStop(1, '#e08622');
        c.fillStyle = wg;
        c.fillRect(wx - 5.5, -22, 11, 10.5);
        c.strokeRect(wx - 5.5, -22, 11, 10.5);
        c.beginPath();
        c.moveTo(wx, -22);
        c.lineTo(wx, -11.5);
        c.moveTo(wx - 5.5, -16.8);
        c.lineTo(wx + 5.5, -16.8);
        c.stroke();
      }

      // Thick heavy snow-blanket overhanging roof + tiny icicles!
      const roofG = c.createLinearGradient(-34, -56, 34, -24);
      roofG.addColorStop(0, '#ffffff');
      roofG.addColorStop(0.65, '#edf6ff');
      roofG.addColorStop(1, '#c5dff7');
      c.fillStyle = roofG;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-34, -26);
      c.lineTo(0, -56);
      c.lineTo(34, -26);
      c.quadraticCurveTo(22, -18, 12, -25);
      c.quadraticCurveTo(0, -18, -12, -25);
      c.quadraticCurveTo(-22, -18, -34, -26);
      c.closePath();
      c.fill();
      c.stroke();

      // Snowdrifts hugging cabin base
      c.fillStyle = '#f2f9ff';
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(-22, 2, 10, 4.2, 0, 0, Math.PI * 2);
      c.ellipse(22, 2, 10, 4.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();

      if (anchorsOut) {
        anchorsOut.chimneys.push({
          x: x + (flip ? -16 : 16) * s,
          y: y - 58 * s,
          regionStage,
        });
      }
      break;
    }

    case 'windmill': {
      const s = scale * 0.84;
      drawGroundedShadow(c, 0, 0, 34 * scale, 11 * scale);
      const hub = drawWindmillTowerBody(c, s, variant, woodPattern);
      const worldHubX = x + hub.hubX;
      const worldHubY = y + hub.hubY;
      if (anchorsOut) {
        anchorsOut.windmills.push({
          x,
          y,
          hubX: worldHubX,
          hubY: worldHubY,
          scale: s,
          regionStage,
        });
      } else {
        drawWindmillSails(c, hub.hubX, hub.hubY, s, t * 0.62 + x * 0.01);
      }
      break;
    }

    case 'lighthouse': {
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 31 * s, 10.5 * s);
      c.save();
      c.scale(s, s);

      // Wave-washed carved stone bastion pedestal
      const baseG = c.createLinearGradient(-24, -12, 24, 4);
      baseG.addColorStop(0, '#d9d4cb');
      baseG.addColorStop(0.6, '#aba6a0');
      baseG.addColorStop(1, '#757174');
      c.fillStyle = baseG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(-23, -11, 46, 14, 4);
      c.fill();
      c.stroke();

      // Tapered red-and-white striped coastal lighthouse tower
      const traceTower = () => {
        c.beginPath();
        c.moveTo(-18.5, -7);
        c.lineTo(-11.2, -74);
        c.lineTo(11.2, -74);
        c.lineTo(18.5, -7);
        c.closePath();
      };
      traceTower();
      const twG = c.createLinearGradient(-18, -74, 18, -7);
      twG.addColorStop(0, '#fffdf6');
      twG.addColorStop(0.65, '#f2e8d8');
      twG.addColorStop(1, '#cfc0ad');
      c.fillStyle = twG;
      c.fill();

      c.save();
      traceTower();
      c.clip();
      // Signal crimson stripes
      const stG = c.createLinearGradient(-18, 0, 18, 0);
      stG.addColorStop(0, '#f5566b');
      stG.addColorStop(0.55, '#db334a');
      stG.addColorStop(1, '#991b30');
      c.fillStyle = stG;
      c.fillRect(-22, -61, 44, 15.5);
      c.fillRect(-22, -31, 44, 15.5);
      c.restore();

      traceTower();
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.stroke();

      // Tiny recessed staircase windows & iron keeper's door
      c.fillStyle = '#3c2554';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(-5, -20, 10, 13, [5, 5, 1, 1]);
      c.fill();
      c.stroke();

      c.fillStyle = '#ffe57a';
      for (const wy of [-52, -37]) {
        c.beginPath();
        c.roundRect(-3.2, wy - 4, 6.4, 8, 2);
        c.fill();
        c.stroke();
      }

      // Projecting circular iron gallery walkway & railing
      c.fillStyle = '#402c5c';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-16.5, -76, 33, 5.5, 2.5);
      c.fill();
      c.stroke();
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-15.5, -83);
      c.lineTo(15.5, -83);
      for (let gx = -14; gx <= 14; gx += 7) {
        c.moveTo(gx, -83);
        c.lineTo(gx, -76);
      }
      c.stroke();

      // Warm lantern glass chamber + Fresnel beacon glow
      if (!anchorsOut) {
        const pulse = 0.85 + Math.sin(t * 3.4) * 0.15;
        const bg = c.createRadialGradient(0, -84, 2, 0, -84, 38 * pulse);
        bg.addColorStop(0, 'rgba(255, 250, 184, 0.94)');
        bg.addColorStop(0.5, 'rgba(255, 224, 104, 0.35)');
        bg.addColorStop(1, 'rgba(255, 224, 104, 0)');
        c.fillStyle = bg;
        c.beginPath();
        c.arc(0, -84, 38 * pulse, 0, Math.PI * 2);
        c.fill();
      } else {
        const sg = c.createRadialGradient(0, -84, 2, 0, -84, 20);
        sg.addColorStop(0, 'rgba(255, 252, 198, 0.88)');
        sg.addColorStop(1, 'rgba(255, 224, 110, 0)');
        c.fillStyle = sg;
        c.beginPath();
        c.arc(0, -84, 20, 0, Math.PI * 2);
        c.fill();
      }

      c.fillStyle = '#fff6a8';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-10, -92, 20, 16, 2);
      c.fill();
      c.stroke();
      // Glass mullions
      c.strokeStyle = 'rgba(43, 22, 62, 0.45)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-3.5, -92);
      c.lineTo(-3.5, -76);
      c.moveTo(3.5, -92);
      c.lineTo(3.5, -76);
      c.stroke();

      // Crimson cupola dome & brass spire finial
      c.fillStyle = '#d62b44';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, -92, 12.2, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = '#ffd659';
      c.beginPath();
      c.arc(0, -106, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();

      if (anchorsOut) {
        anchorsOut.lighthouses.push({
          x,
          y,
          beamX: x,
          beamY: y - 84 * s,
          scale: s,
          regionStage,
        });
      }
      break;
    }

    // ------------------------------------------------------------------------
    // LIVING FORESTS, PALMS, CARNIVAL TENTS & OASIS (WITH SWAY ANCHORS!)
    // ------------------------------------------------------------------------

    case 'pine': {
      const s = scale * 0.96;
      drawGroundedShadow(c, 0, 0, 22 * s, 7.5 * s);
      drawStorybookConifer(c, s, variant, false);
      if (anchorsOut && (scale >= 1.04 || Math.round(x + y) % 2 === 0)) {
        anchorsOut.sways.push({
          x,
          y: y - 48 * s,
          scale: s,
          kind: 'tree',
          color: '#5cc464',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'snow_pine': {
      const s = scale * 0.98;
      drawGroundedShadow(c, 0, 0, 23 * s, 7.8 * s);
      drawStorybookConifer(c, s, variant, true);
      if (anchorsOut && (scale >= 1.05 || Math.round(x + y) % 2 === 0)) {
        anchorsOut.sways.push({
          x,
          y: y - 48 * s,
          scale: s,
          kind: 'tree',
          color: '#dceeff',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'oak': {
      // 3 distinct oak personalities: lush apple-dotted canopy, tall twin-crown oak, golden-green blossom tree
      const s = scale * 1.02;
      const v = ((variant % 3) + 3) % 3;
      drawGroundedShadow(c, 0, 0, (v === 2 ? 29 : 27) * s, 9 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      if (v === 0) {
        // Variant 0: Lush round storybook apple-dotted oak canopy
        const trG = c.createLinearGradient(-8, 0, 8, 0);
        trG.addColorStop(0, '#9e653a');
        trG.addColorStop(1, '#5a321a');
        c.fillStyle = trG;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-8, 3);
        c.quadraticCurveTo(-5, -13, -5.5, -29);
        c.lineTo(-12, -37);
        c.lineTo(-7, -38);
        c.lineTo(-1, -30);
        c.lineTo(8, -37);
        c.lineTo(12, -34);
        c.lineTo(5, -27);
        c.quadraticCurveTo(4.5, -13, 8.5, 3);
        c.closePath();
        c.fill();
        c.stroke();

        const puffs = [
          { x: -19, y: -38, r: 16.5 },
          { x: 19, y: -36, r: 15.8 },
          { x: -9, y: -53, r: 17.8 },
          { x: 10, y: -51, r: 16.5 },
          { x: 0, y: -41, r: 20.0 },
        ];
        for (const p of puffs) {
          const g = c.createRadialGradient(p.x - p.r * 0.36, p.y - p.r * 0.36, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#aceb78');
          g.addColorStop(0.58, '#4ba84d');
          g.addColorStop(1, '#1f5735');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }

        // Sunlit dappled highlights
        c.fillStyle = 'rgba(232, 255, 152, 0.56)';
        c.beginPath();
        c.arc(-13, -58, 5.2, 0, Math.PI * 2);
        c.arc(-24, -42, 3.8, 0, Math.PI * 2);
        c.arc(4, -56, 4.0, 0, Math.PI * 2);
        c.fill();

        // Glossy crimson orchard apples dotted across the canopy & 1 fallen at the roots!
        for (const [ax, ay] of [
          [-16, -42],
          [-4, -52],
          [11, -47],
          [17, -34],
          [-2, -34],
          [11, 2],
        ]) {
          c.fillStyle = '#f24256';
          c.strokeStyle = INK;
          c.lineWidth = 1.3;
          c.beginPath();
          c.arc(ax, ay, 3.4, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = '#ffd4da';
          c.beginPath();
          c.arc(ax - 1.1, ay - 1.1, 1.0, 0, Math.PI * 2);
          c.fill();
        }
      } else if (v === 1) {
        // Variant 1: Tall twin-crown sunlit storybook oak with graceful forked trunk
        const trG = c.createLinearGradient(-8, 0, 9, 0);
        trG.addColorStop(0, '#a66d3e');
        trG.addColorStop(1, '#5e351a');
        c.fillStyle = trG;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-7.5, 3);
        c.quadraticCurveTo(-4, -18, -5, -42);
        c.lineTo(-14, -51);
        c.lineTo(-9, -54);
        c.lineTo(-1, -43);
        c.lineTo(14, -36);
        c.lineTo(16, -32);
        c.lineTo(4, -34);
        c.quadraticCurveTo(4.5, -15, 7.8, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Lower right side bough crown
        const lowPuffs = [
          { x: 16, y: -33, r: 13.5 },
          { x: 24, y: -28, r: 10.5 },
          { x: 10, y: -27, r: 11.2 },
        ];
        // Upper soaring main sunlit crown
        const hiPuffs = [
          { x: -16, y: -52, r: 14.2 },
          { x: 6, y: -56, r: 14.8 },
          { x: -6, y: -67, r: 16.5 },
          { x: -5, y: -51, r: 16.2 },
        ];
        for (const p of [...lowPuffs, ...hiPuffs]) {
          const g = c.createRadialGradient(p.x - p.r * 0.36, p.y - p.r * 0.36, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#9be86e');
          g.addColorStop(0.56, '#3e994c');
          g.addColorStop(1, '#1a4f33');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.1;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        // Dappled golden sunlight spots
        c.fillStyle = 'rgba(226, 255, 148, 0.6)';
        c.beginPath();
        c.arc(-10, -72, 4.8, 0, Math.PI * 2);
        c.arc(14, -37, 3.8, 0, Math.PI * 2);
        c.arc(-19, -56, 3.4, 0, Math.PI * 2);
        c.fill();
      } else {
        // Variant 2: Wide golden-green spring blossom canopy tree
        const trG = c.createLinearGradient(-8, 0, 8, 0);
        trG.addColorStop(0, '#a87549');
        trG.addColorStop(1, '#633c22');
        c.fillStyle = trG;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-7.5, 3);
        c.quadraticCurveTo(-6, -15, -3, -28);
        c.lineTo(-14, -35);
        c.lineTo(-10, -39);
        c.lineTo(1, -31);
        c.lineTo(13, -38);
        c.lineTo(16, -34);
        c.lineTo(4, -27);
        c.quadraticCurveTo(5, -14, 8, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Sweeping broad umbrella-like chartreuse-gold canopy
        const puffs = [
          { x: -24, y: -36, r: 14.5 },
          { x: 24, y: -35, r: 14.5 },
          { x: -13, y: -49, r: 16.5 },
          { x: 13, y: -48, r: 16.5 },
          { x: 0, y: -56, r: 15.5 },
          { x: 0, y: -39, r: 18.0 },
        ];
        for (const p of puffs) {
          const g = c.createRadialGradient(p.x - p.r * 0.36, p.y - p.r * 0.36, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#e3f77e');
          g.addColorStop(0.55, '#86cc52');
          g.addColorStop(1, '#3b823c');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.1;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }

        // Cream & blush spring blossom tufts nestled across canopy + fallen petals
        const blossoms: Array<[number, number, string]> = [
          [-21, -38, '#fffaf0'],
          [-9, -53, '#ffb3cd'],
          [3, -59, '#fff7c2'],
          [15, -49, '#fffaf0'],
          [23, -36, '#ffb3cd'],
          [-3, -38, '#fff7c2'],
          [11, -35, '#ffb3cd'],
        ];
        for (const [bx, by, bc] of blossoms) {
          c.fillStyle = bc;
          c.strokeStyle = INK;
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(bx, by, 3.6, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = '#ffcf48';
          c.beginPath();
          c.arc(bx, by, 1.2, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#ffc2d6';
        c.beginPath();
        c.ellipse(-13, 3, 3.2, 1.8, 0.3, 0, Math.PI * 2);
        c.ellipse(12, 4, 3.0, 1.6, -0.4, 0, Math.PI * 2);
        c.fill();
      }

      c.restore();
      if (anchorsOut && (scale >= 1.0 || Math.round(x) % 2 === 0)) {
        anchorsOut.sways.push({
          x,
          y: y - (v === 1 ? 56 : 45) * s,
          scale: s,
          kind: 'tree',
          color: v === 2 ? '#d6f57a' : '#7fe06c',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'autumn_tree': {
      // 3 richly distinct autumn silhouettes: fiery crimson maple, bright amber-gold birch, coral-plum storybook tree
      const s = scale * 1.0;
      const v = ((variant % 3) + 3) % 3;
      drawGroundedShadow(c, 0, 0, (v === 1 ? 22 : 27) * s, 8.8 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      if (v === 0) {
        // Variant 0: Fiery crimson maple with broad scalloped tiered flame silhouette
        const trG = c.createLinearGradient(-8, 0, 8, 0);
        trG.addColorStop(0, '#965432');
        trG.addColorStop(1, '#522516');
        c.fillStyle = trG;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.beginPath();
        c.moveTo(-8, 3);
        c.quadraticCurveTo(-5, -14, -5.5, -28);
        c.lineTo(5.5, -28);
        c.quadraticCurveTo(5, -14, 8.5, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Scalloped maple-crown lobes (wide lower shoulders + pointed crown crest!)
        const maplePuffs = [
          { x: -23, y: -33, r: 14.5 },
          { x: 23, y: -33, r: 14.5 },
          { x: -13, y: -47, r: 15.8 },
          { x: 13, y: -47, r: 15.8 },
          { x: 0, y: -60, r: 15.0 },
          { x: 0, y: -38, r: 18.8 },
        ];
        for (const p of maplePuffs) {
          const g = c.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#ff8f54');
          g.addColorStop(0.5, '#e0353e');
          g.addColorStop(1, '#85182c');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.1;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        // Glowing fiery tangerine sunlit leaf flecks
        c.fillStyle = 'rgba(255, 224, 122, 0.62)';
        c.beginPath();
        c.arc(-5, -64, 4.8, 0, Math.PI * 2);
        c.arc(-19, -46, 4.0, 0, Math.PI * 2);
        c.arc(7, -51, 3.6, 0, Math.PI * 2);
        c.fill();

        // Fallen scarlet maple leaves around roots
        for (const [lx, ly, rot] of [
          [-16, 3, 0.3],
          [14, 4, -0.4],
          [-4, 6, 0.8],
        ]) {
          c.fillStyle = '#e83e44';
          c.strokeStyle = INK;
          c.lineWidth = 1.1;
          c.beginPath();
          c.ellipse(lx, ly, 4.4, 2.3, rot, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      } else if (v === 1) {
        // Variant 1: Bright amber-gold slender silver birch with tall oval teardrop canopy!
        const birchG = c.createLinearGradient(-5, 0, 5, 0);
        birchG.addColorStop(0, '#ffffff');
        birchG.addColorStop(0.65, '#ece4d8');
        birchG.addColorStop(1, '#c4b8ad');
        c.fillStyle = birchG;
        c.strokeStyle = INK;
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(-5.5, 3);
        c.quadraticCurveTo(-3.5, -18, -4, -36);
        c.lineTo(4, -36);
        c.quadraticCurveTo(3.5, -18, 5.8, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Crisp dark horizontal birch bark lenticel dashes
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        for (const [bx, by, bw] of [
          [-3.2, -6, 3.5],
          [0.2, -13, 3.2],
          [-3.0, -21, 3.8],
          [-0.4, -29, 3.0],
        ]) {
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(bx + bw, by);
          c.stroke();
        }

        // Tall graceful oval golden-amber birch foliage tiers
        const birchPuffs = [
          { x: -12, y: -38, r: 12.5 },
          { x: 12, y: -39, r: 12.2 },
          { x: -9, y: -54, r: 13.5 },
          { x: 9, y: -55, r: 13.2 },
          { x: 0, y: -69, r: 13.8 },
          { x: 0, y: -46, r: 16.2 },
        ];
        for (const p of birchPuffs) {
          const g = c.createRadialGradient(p.x - p.r * 0.36, p.y - p.r * 0.36, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#fff280');
          g.addColorStop(0.55, '#f2aa2c');
          g.addColorStop(1, '#ba5e14');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.0;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        c.fillStyle = 'rgba(255, 252, 194, 0.72)';
        c.beginPath();
        c.arc(-4, -73, 4.6, 0, Math.PI * 2);
        c.arc(-13, -55, 3.6, 0, Math.PI * 2);
        c.fill();

        // Scattered bright gold birch leaves below
        for (const [lx, ly, rot] of [
          [-12, 3, -0.3],
          [11, 4, 0.4],
          [2, 5.5, 0.1],
        ]) {
          c.fillStyle = '#ffda54';
          c.strokeStyle = INK;
          c.lineWidth = 1.0;
          c.beginPath();
          c.ellipse(lx, ly, 3.8, 2.0, rot, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      } else {
        // Variant 2: Whimsical curved coral-plum storybook autumn tree!
        const plumTrG = c.createLinearGradient(-8, 0, 8, 0);
        plumTrG.addColorStop(0, '#784866');
        plumTrG.addColorStop(1, '#3e203d');
        c.fillStyle = plumTrG;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.beginPath();
        c.moveTo(-7.5, 3);
        c.quadraticCurveTo(-8, -14, -2, -29);
        c.lineTo(-14, -37);
        c.lineTo(-10, -40);
        c.lineTo(3, -31);
        c.quadraticCurveTo(9, -18, 7.5, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Lush billowing asymmetric cloud-like coral-rose-plum crown
        const coralPuffs = [
          { x: -19, y: -42, r: 15.8 },
          { x: 16, y: -36, r: 14.2 },
          { x: -7, y: -56, r: 16.2 },
          { x: 12, y: -51, r: 15.5 },
          { x: -2, y: -42, r: 17.5 },
        ];
        for (const p of coralPuffs) {
          const g = c.createRadialGradient(p.x - p.r * 0.36, p.y - p.r * 0.36, 2, p.x, p.y, p.r * 1.15);
          g.addColorStop(0, '#ffb48a');
          g.addColorStop(0.48, '#e35c7c');
          g.addColorStop(1, '#78265c');
          c.fillStyle = g;
          c.strokeStyle = INK;
          c.lineWidth = 2.1;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        // Warm golden-peach shimmer specks
        c.fillStyle = 'rgba(255, 232, 186, 0.62)';
        c.beginPath();
        c.arc(-12, -59, 4.8, 0, Math.PI * 2);
        c.arc(-24, -45, 3.6, 0, Math.PI * 2);
        c.arc(8, -55, 3.8, 0, Math.PI * 2);
        c.fill();

        // Fallen coral petals around trunk
        for (const [lx, ly, rot] of [
          [-14, 3, 0.4],
          [13, 3.5, -0.5],
          [-2, 5.5, 0.2],
        ]) {
          c.fillStyle = '#ff9884';
          c.strokeStyle = INK;
          c.lineWidth = 1.0;
          c.beginPath();
          c.ellipse(lx, ly, 3.8, 2.0, rot, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      }

      c.restore();
      if (anchorsOut && (scale >= 1.05 || Math.round(x + y) % 2 === 0)) {
        anchorsOut.sways.push({
          x,
          y: y - (v === 1 ? 54 : 45) * s,
          scale: s,
          kind: 'tree',
          color: v === 0 ? '#f05a54' : v === 1 ? '#ffd04d' : '#f2829a',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'lavender_tree': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 0, 26 * s, 8.8 * s);
      const pal: [string, string, string] =
        variant === 0 ? ['#ebd1ff', '#9c64e8', '#562c9e'] : ['#ffc4ec', '#d65cb0', '#80296c'];
      drawBroadleafCanopyTree(
        c,
        s,
        ['#80628a', '#4a325c'],
        pal,
        'rgba(255, 238, 255, 0.55)',
        'lavender_tree',
      );
      if (anchorsOut && (scale >= 1.04 || Math.round(x) % 2 === 0)) {
        anchorsOut.sways.push({
          x,
          y: y - 45 * s,
          scale: s,
          kind: 'tree',
          color: variant === 0 ? '#c490ff' : '#f28cd4',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'fairy_tree': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 0, 26 * s, 8.8 * s);
      const pal: [string, string, string] =
        variant === 0 ? ['#a8fff9', '#36c7d4', '#187285'] : ['#ffc4ec', '#eb66b8', '#942c72'];
      drawBroadleafCanopyTree(
        c,
        s,
        ['#e6dce8', '#9e8ea8'],
        pal,
        'rgba(232, 255, 255, 0.62)',
        'fairy_tree',
      );
      if (anchorsOut) {
        anchorsOut.sways.push({
          x,
          y: y - 45 * s,
          scale: s,
          kind: 'tree',
          color: variant === 0 ? '#6ef2ec' : '#ff9ad6',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'palm': {
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 1, 25 * s, 8.2 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Curved tapered ringed tropical coconut palm trunk
      const trunkG = c.createLinearGradient(-4, 0, 14, -46);
      trunkG.addColorStop(0, '#d99952');
      trunkG.addColorStop(0.6, '#b37034');
      trunkG.addColorStop(1, '#7a451d');
      c.fillStyle = trunkG;
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.moveTo(-4.5, 3);
      c.quadraticCurveTo(8, -22, 5.5, -47);
      c.lineTo(10.5, -46);
      c.quadraticCurveTo(15, -20, 4.2, 3);
      c.closePath();
      c.fill();
      c.stroke();

      // Bark rings along trunk
      c.strokeStyle = 'rgba(43, 22, 62, 0.42)';
      c.lineWidth = 1.4;
      for (const [rx, ry] of [
        [2, -8],
        [5, -17],
        [7, -27],
        [7.5, -36],
      ]) {
        c.beginPath();
        c.moveTo(rx - 3.5, ry);
        c.lineTo(rx + 3.5, ry + 1.5);
        c.stroke();
      }

      // 6 Sweeping arched tropical palm fronds with central ribs
      const crownX = 8;
      const crownY = -47;
      const fronds: Array<{ ang: number; len: number; col: string }> = [
        { ang: -2.65, len: 28, col: '#389948' },
        { ang: -1.85, len: 29, col: '#56c254' },
        { ang: -1.0, len: 27, col: '#78de5c' },
        { ang: -0.25, len: 30, col: '#58c456' },
        { ang: 0.48, len: 28, col: '#3ca34b' },
        { ang: 2.55, len: 24, col: '#48b050' },
      ];
      for (const fr of fronds) {
        c.save();
        c.translate(crownX, crownY);
        const breeze = anchorsOut ? 0 : Math.sin(t * 2.1 + phase + fr.ang) * 0.05;
        c.rotate(fr.ang + breeze);
        c.fillStyle = fr.col;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(fr.len * 0.48, -10.5, fr.len, 2.5);
        c.quadraticCurveTo(fr.len * 0.55, 3.8, fr.len * 0.32, 0.8);
        c.quadraticCurveTo(fr.len * 0.16, 4.2, 0, 0);
        c.closePath();
        c.fill();
        c.stroke();
        // Sunlit central frond rib
        c.strokeStyle = 'rgba(222, 255, 148, 0.65)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(2, -1);
        c.quadraticCurveTo(fr.len * 0.5, -5.5, fr.len * 0.85, 0.5);
        c.stroke();
        c.restore();
      }

      // Cluster of 3 shaded coconuts nestled under palm crown
      c.fillStyle = '#733e1c';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      for (const [cx, cy] of [
        [5.5, -43],
        [10.5, -42.5],
        [8, -40],
      ]) {
        c.beginPath();
        c.arc(cx, cy, 3.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x: x + (flip ? -8 : 8) * s,
          y: y - 47 * s,
          scale: s,
          kind: 'palm',
          color: '#5ec958',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'carnival_tent': {
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 2, 42 * s, 14 * s);
      c.save();
      c.scale(s, s);

      // Striped cream-and-gold music-box carnival pavilion walls
      const wallG = c.createLinearGradient(-30, -28, 30, 2);
      wallG.addColorStop(0, '#fffbf0');
      wallG.addColorStop(0.65, '#f2e2c2');
      wallG.addColorStop(1, '#d4b588');
      c.fillStyle = wallG;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(-29, -28, 58, 30, 5);
      c.fill();
      c.stroke();

      // Subtle vertical tent wall stripes
      c.fillStyle = 'rgba(232, 68, 92, 0.22)';
      c.fillRect(-23, -27, 7, 28);
      c.fillRect(16, -27, 7, 28);

      // Warm lantern-lit arched pavilion interior + draped crimson velvet curtains
      const intG = c.createRadialGradient(0, -10, 1, 0, -10, 14);
      intG.addColorStop(0, '#fff5b0');
      intG.addColorStop(0.6, '#eb9234');
      intG.addColorStop(1, '#4b1f5e');
      c.fillStyle = intG;
      c.beginPath();
      c.moveTo(-11, 2);
      c.lineTo(-11, -14);
      c.arc(0, -14, 11, Math.PI, 0);
      c.lineTo(11, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Tied-back velvet curtain swoops
      c.fillStyle = '#c42442';
      c.beginPath();
      c.moveTo(-11, 2);
      c.quadraticCurveTo(-5, -8, -11, -18);
      c.lineTo(-11, 2);
      c.moveTo(11, 2);
      c.quadraticCurveTo(5, -8, 11, -18);
      c.lineTo(11, 2);
      c.fill();

      // Conical striped circus roof (crimson + warm cream)
      const roofG = c.createLinearGradient(-37, -64, 37, -24);
      roofG.addColorStop(0, '#ff6478');
      roofG.addColorStop(0.55, '#de2e48');
      roofG.addColorStop(1, '#94192e');
      c.fillStyle = roofG;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-37, -25);
      c.quadraticCurveTo(-12, -46, 0, -66);
      c.quadraticCurveTo(12, -46, 37, -25);
      c.closePath();
      c.fill();
      c.stroke();

      // Cream marquee center stripe
      c.fillStyle = '#fff6d8';
      c.beginPath();
      c.moveTo(-15, -25);
      c.lineTo(0, -65);
      c.lineTo(15, -25);
      c.closePath();
      c.fill();
      c.stroke();

      // Gilded scalloped valence tassels along roof eaves
      for (let vx = -30; vx <= 30; vx += 12) {
        c.fillStyle = Math.abs(vx) % 24 === 0 ? '#ffd659' : '#e83c54';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(vx, -25, 6, 0, Math.PI);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Golden apex finial & silk pennant
      drawSilkPennant(
        c,
        0,
        -66,
        16,
        20,
        8.5,
        '#ffe66e',
        '#d98c1c',
        anchorsOut ? 0.5 : t * 4.5 + phase,
        1,
      );

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x,
          y: y - 78 * s,
          scale: s,
          kind: 'flag',
          color: '#ffcf56',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'desert_oasis': {
      const s = scale * 1.06;
      c.save();
      c.scale(flip ? -s : s, s);

      // Sun-warmed sand berm cradling lush emerald oasis collar
      c.fillStyle = '#ebd08a';
      c.beginPath();
      c.ellipse(0, 3, 54, 27, -0.08, 0, Math.PI * 2);
      c.fill();

      const grassG = c.createRadialGradient(-8, -2, 6, 0, 2, 50);
      grassG.addColorStop(0, '#9ae668');
      grassG.addColorStop(0.7, '#64bf50');
      grassG.addColorStop(1, '#3d8f40');
      c.fillStyle = grassG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(0, 2, 48, 24, -0.08, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Multi-tiered sparkling turquoise spring pool
      c.fillStyle = '#6ce8f5';
      c.strokeStyle = '#e0fdff';
      c.lineWidth = 3.0;
      c.beginPath();
      c.ellipse(-2, 3, 36, 16.5, -0.08, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#28b8db';
      c.beginPath();
      c.ellipse(-3, 4, 25, 10.5, -0.08, 0, Math.PI * 2);
      c.fill();

      // Water sun-shimmer streaks & tiny lily pad
      c.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-16, 1);
      c.lineTo(4, 0.5);
      c.moveTo(-8, 6.5);
      c.lineTo(8, 6.5);
      c.stroke();

      c.fillStyle = '#52c456';
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(-18, 8, 4.2, 0.3, Math.PI * 1.9);
      c.lineTo(-18, 8);
      c.closePath();
      c.fill();
      c.stroke();

      // Warm sandstone boulders & reed grass tufts by shore
      c.fillStyle = '#deb47c';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.ellipse(-33, 8, 10.5, 6.5, 0.14, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#c99860';
      c.beginPath();
      c.ellipse(-24, 13, 6.5, 4.2, -0.1, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Miniature leaning date palm standing on the oasis bank
      c.fillStyle = '#b5743c';
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.moveTo(22, -3);
      c.quadraticCurveTo(30, -24, 34, -41);
      c.lineTo(39.5, -39.5);
      c.quadraticCurveTo(35, -22, 28, -2);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = '#52c254';
      for (const ang of [-2.5, -1.6, -0.6, 0.25, 2.2]) {
        c.save();
        c.translate(36, -40);
        c.rotate(ang);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(10, -7, 22, 2);
        c.quadraticCurveTo(10, 3, 0, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
      // Mini coconuts
      c.fillStyle = '#733e1c';
      c.beginPath();
      c.arc(34.5, -37, 2.5, 0, Math.PI * 2);
      c.arc(38, -37, 2.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x: x + (flip ? -36 : 36) * s,
          y: y - 40 * s,
          scale: s * 0.78,
          kind: 'palm',
          color: '#52c254',
          regionStage,
          phase,
        });
      }
      break;
    }

    // ------------------------------------------------------------------------
    // MOUNTAINS, CRYSTALS, RUINS & DETAIL BIOME PROPS
    // ------------------------------------------------------------------------

    case 'snow_peak':
    case 'amethyst_peak': {
      const s = scale * 1.06;
      const isSnow = kind === 'snow_peak';
      drawGroundedShadow(c, 0, 4, 60 * s, 18.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Secondary rear-left shoulder ridge for sculpted mountain depth
      c.fillStyle = isSnow ? '#88a4c2' : '#583194';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-66, 6);
      c.lineTo(-38, -46);
      c.lineTo(-14, -22);
      c.lineTo(-10, 6);
      c.closePath();
      c.fill();
      c.stroke();

      // Sunlit left primary origami mountain slope
      const leftG = c.createLinearGradient(-56, -86, 8, 6);
      leftG.addColorStop(0, isSnow ? '#b2cae0' : '#8556cc');
      leftG.addColorStop(1, isSnow ? '#7d9ab8' : '#5a2e9e');
      c.fillStyle = leftG;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-58, 6);
      c.lineTo(-22, -48);
      c.lineTo(0, -88);
      c.lineTo(9, 6);
      c.closePath();
      c.fill();
      c.stroke();

      // Cool shadowed right primary slope
      const rightG = c.createLinearGradient(0, -88, 62, 6);
      rightG.addColorStop(0, isSnow ? '#7390b0' : '#4a2485');
      rightG.addColorStop(1, isSnow ? '#4f6a8c' : '#2c1259');
      c.fillStyle = rightG;
      c.beginPath();
      c.moveTo(0, -88);
      c.lineTo(28, -44);
      c.lineTo(62, 6);
      c.lineTo(9, 6);
      c.closePath();
      c.fill();
      c.stroke();

      // Jagged Snow Blanket OR Glowing Faceted Amethyst Crown!
      c.fillStyle = isSnow ? '#ffffff' : '#deb2ff';
      c.beginPath();
      c.moveTo(0, -88);
      c.lineTo(-19, -50);
      c.lineTo(-8, -45);
      c.lineTo(3, -54);
      c.lineTo(4, -54);
      c.closePath();
      c.fill();

      c.fillStyle = isSnow ? '#d4e8fc' : '#a864f0';
      c.beginPath();
      c.moveTo(0, -88);
      c.lineTo(21, -48);
      c.lineTo(10, -43);
      c.lineTo(2, -54);
      c.closePath();
      c.fill();

      // Secondary snow/crystal cap on left shoulder
      c.fillStyle = isSnow ? '#f5faff' : '#cfa0ff';
      c.beginPath();
      c.moveTo(-38, -46);
      c.lineTo(-48, -28);
      c.lineTo(-37, -25);
      c.lineTo(-29, -32);
      c.closePath();
      c.fill();

      // Crisp contour outline along cap ridges
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-19, -50);
      c.lineTo(0, -88);
      c.lineTo(21, -48);
      c.stroke();

      if (!isSnow) {
        // Luminous amethyst crystal ridge glint
        drawSparkleStar(c, -2, -74, 4.5, '#fff5ff');
      }

      c.restore();
      break;
    }

    case 'crystal_purple':
    case 'crystal_aqua': {
      const s = scale * 1.06;
      const isPurple = kind === 'crystal_purple';
      drawGroundedShadow(c, 0, 1, 29 * s, 9.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Soft ambient ground crystal glow (ZERO shadowBlur!)
      const glow = c.createRadialGradient(0, -18, 3, 0, -18, 32);
      glow.addColorStop(
        0,
        isPurple ? 'rgba(202, 134, 255, 0.45)' : 'rgba(98, 248, 240, 0.45)',
      );
      glow.addColorStop(1, 'rgba(202, 134, 255, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, -18, 32, 0, Math.PI * 2);
      c.fill();

      const cHi = isPurple ? '#efd4ff' : '#d2fffc';
      const cMid = isPurple ? '#9652f0' : '#32d1c9';
      const cLo = isPurple ? '#481b8f' : '#16707a';

      const shards = [
        { ox: -16, h: 32, w: 9.0, rot: -0.34 },
        { ox: 15, h: 30, w: 8.8, rot: 0.34 },
        { ox: -7, h: 46, w: 11.0, rot: -0.14 },
        { ox: 8, h: 42, w: 10.2, rot: 0.16 },
        { ox: 0, h: 63, w: 13.5, rot: 0.02 },
      ];
      for (const sh of shards) {
        c.save();
        c.translate(sh.ox, 2);
        c.rotate(sh.rot);
        const g = c.createLinearGradient(-sh.w, -sh.h, sh.w, 0);
        g.addColorStop(0, cHi);
        g.addColorStop(0.48, cMid);
        g.addColorStop(1, cLo);
        c.fillStyle = g;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-sh.w, 0);
        c.lineTo(-sh.w * 0.74, -sh.h * 0.72);
        c.lineTo(0, -sh.h);
        c.lineTo(sh.w * 0.74, -sh.h * 0.72);
        c.lineTo(sh.w, 0);
        c.closePath();
        c.fill();
        c.stroke();

        // Crisp internal faceted highlight ridge
        c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        c.lineWidth = 1.7;
        c.beginPath();
        c.moveTo(0, -sh.h + 3);
        c.lineTo(-sh.w * 0.24, -4);
        c.stroke();
        c.restore();
      }

      drawSparkleStar(c, -2, -55, 4.2, '#ffffff');
      c.restore();
      break;
    }

    case 'cactus': {
      // 3 distinct desert cacti: classic twin-arm saguaro w/ pink blossom, asymmetric 3-arm tall saguaro, plump flowering barrel cluster
      const s = scale * 0.98;
      const v = ((variant % 3) + 3) % 3;
      drawGroundedShadow(c, 0, 1, (v === 2 ? 21 : 16) * s, 5.8 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      const cacG = c.createLinearGradient(-16, -42, 16, 4);
      cacG.addColorStop(0, '#72d46e');
      cacG.addColorStop(0.55, '#46a854');
      cacG.addColorStop(1, '#29703c');
      c.fillStyle = cacG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;

      if (v === 0) {
        // Variant 0: Classic twin-arm saguaro with coral-pink desert blossom
        c.beginPath();
        c.roundRect(-18, -28, 9.5, 16, 4.8);
        c.fill();
        c.stroke();
        c.fillRect(-11, -17, 7, 6.5);
        c.strokeRect(-11, -17, 7, 6.5);

        c.beginPath();
        c.roundRect(8.5, -24, 9.5, 14, 4.8);
        c.fill();
        c.stroke();
        c.fillRect(4, -15, 7, 6);
        c.strokeRect(4, -15, 7, 6);

        c.beginPath();
        c.roundRect(-6.5, -37, 13, 39, 6.5);
        c.fill();
        c.stroke();

        c.strokeStyle = 'rgba(202, 250, 146, 0.55)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-2, -33);
        c.lineTo(-2, -2);
        c.moveTo(2.5, -31);
        c.lineTo(2.5, -2);
        c.stroke();

        // Pink desert blossom crown
        c.fillStyle = '#ff6e9c';
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(0, -38.5, 4.8, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#fff5a6';
        c.beginPath();
        c.arc(0, -38.5, 1.9, 0, Math.PI * 2);
        c.fill();
      } else if (v === 1) {
        // Variant 1: Tall asymmetric three-arm saguaro!
        // High left arm
        c.beginPath();
        c.roundRect(-19, -38, 8.8, 17, 4.4);
        c.fill();
        c.stroke();
        c.fillRect(-12, -26, 7.5, 6);
        c.strokeRect(-12, -26, 7.5, 6);

        // Low sweeping right arm
        c.beginPath();
        c.roundRect(9.5, -22, 8.8, 13.5, 4.4);
        c.fill();
        c.stroke();
        c.fillRect(4, -13.5, 7.5, 5.8);
        c.strokeRect(4, -13.5, 7.5, 5.8);

        // High miniature third sprout arm on upper right
        c.beginPath();
        c.roundRect(8, -36, 7.5, 10, 3.8);
        c.fill();
        c.stroke();
        c.fillRect(4, -30, 5.8, 4.8);
        c.strokeRect(4, -30, 5.8, 4.8);

        // Tall lean central column
        c.beginPath();
        c.roundRect(-6, -44, 12, 46, 6);
        c.fill();
        c.stroke();

        // Sunlit cactus ribs
        c.strokeStyle = 'rgba(202, 250, 146, 0.56)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(-1.8, -40);
        c.lineTo(-1.8, -2);
        c.moveTo(2.2, -39);
        c.lineTo(2.2, -2);
        c.stroke();

        // Sunny yellow top bloom + tiny coral bud on high left arm
        c.fillStyle = '#ffe052';
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(0, -45.5, 4.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ff7ca8';
        c.beginPath();
        c.arc(-14.6, -39, 3.0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else {
        // Variant 2: Plump flowering barrel-cactus cluster!
        const barrels: Array<{ x: number; y: number; rx: number; ry: number; col: [string, string] }> = [
          { x: -12, y: -7, rx: 9.2, ry: 8.6, col: ['#6ed478', '#2a7542'] },
          { x: 11, y: -6, rx: 8.4, ry: 7.8, col: ['#7ce07c', '#2f7d48'] },
          { x: 0, y: -11, rx: 12.2, ry: 12.5, col: ['#7be078', '#276e3e'] },
        ];
        for (const b of barrels) {
          const bg = c.createRadialGradient(b.x - b.rx * 0.35, b.y - b.ry * 0.35, 1.5, b.x, b.y, b.rx * 1.25);
          bg.addColorStop(0, b.col[0]);
          bg.addColorStop(1, b.col[1]);
          c.fillStyle = bg;
          c.strokeStyle = INK;
          c.lineWidth = 2.1;
          c.beginPath();
          c.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();

          // Curved vertical barrel cactus ribs
          c.strokeStyle = 'rgba(218, 255, 168, 0.48)';
          c.lineWidth = 1.3;
          c.beginPath();
          c.ellipse(b.x, b.y, b.rx * 0.45, b.ry * 0.92, 0, 0, Math.PI * 2);
          c.stroke();
        }

        // Cheerful ring of yellow & magenta barrel blossoms atop the cluster!
        for (const [fx, fy, fc] of [
          [-12, -15.5, '#ffe659'],
          [-3.8, -22.5, '#ff6496'],
          [3.6, -22.5, '#ffe659'],
          [0, -24.5, '#ff8eb8'],
          [11, -13.8, '#ff729c'],
        ] as const) {
          c.fillStyle = fc;
          c.strokeStyle = INK;
          c.lineWidth = 1.3;
          c.beginPath();
          c.arc(fx, fy, 3.2, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      }

      c.restore();
      break;
    }

    case 'mushroom': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 1, 18 * s, 6.2 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Small companion sprout mushroom on the right
      c.fillStyle = '#fff5df';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(9, -8, 6, 10, 2);
      c.fill();
      c.stroke();
      c.fillStyle = variant === 0 ? '#f05468' : '#a46cf0';
      c.beginPath();
      c.arc(12, -8, 8.5, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();

      // Hero storybook toadstool stem
      const stemG = c.createLinearGradient(-7, -16, 7, 2);
      stemG.addColorStop(0, '#fffdf5');
      stemG.addColorStop(0.7, '#f2e2c4');
      stemG.addColorStop(1, '#d1ba96');
      c.fillStyle = stemG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-6.5, 2);
      c.quadraticCurveTo(-5, -8, -5.5, -16);
      c.lineTo(5.5, -16);
      c.quadraticCurveTo(5, -8, 6.8, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Plump shaded toadstool cap
      const capG = c.createRadialGradient(-5, -24, 2, 0, -16, 19);
      if (variant === 0) {
        capG.addColorStop(0, '#ff7385');
        capG.addColorStop(0.55, '#e83d56');
        capG.addColorStop(1, '#9e1c36');
      } else {
        capG.addColorStop(0, '#cca0ff');
        capG.addColorStop(0.55, '#8f52e8');
        capG.addColorStop(1, '#522296');
      }
      c.fillStyle = capG;
      c.beginPath();
      c.arc(0, -16, 16.5, Math.PI, 0);
      c.quadraticCurveTo(8, -12.5, 0, -13.5);
      c.quadraticCurveTo(-8, -12.5, -16.5, -16);
      c.closePath();
      c.fill();
      c.stroke();

      // Cream polka dots on mushroom cap
      c.fillStyle = variant === 0 ? '#fffaf0' : '#fff5b8';
      for (const [dx, dy, dr] of [
        [-6.5, -22, 3.2],
        [5.8, -20, 2.8],
        [0, -26.5, 2.5],
        [-11, -18, 1.8],
      ]) {
        c.beginPath();
        c.arc(dx, dy, dr, 0, Math.PI * 2);
        c.fill();
      }

      c.restore();
      break;
    }

    case 'bush': {
      const s = scale * 0.98;
      drawGroundedShadow(c, 0, 1, 21 * s, 7 * s);
      c.save();
      c.scale(s, s);
      const blobs = [
        { x: -10.5, y: -5, r: 10.5 },
        { x: 10.5, y: -5, r: 10.5 },
        { x: 0, y: -12, r: 12.8 },
        { x: 0, y: -3, r: 10.2 },
      ];
      // Shared storybook ink silhouette
      c.fillStyle = INK;
      for (const b of blobs) {
        c.beginPath();
        c.arc(b.x, b.y, b.r + 2.4, 0, Math.PI * 2);
        c.fill();
      }
      // Mid foliage base
      c.fillStyle = variant === 0 ? '#429e47' : '#52b04d';
      for (const b of blobs) {
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        c.fill();
      }
      // Sunlit upper-left foliage highlights
      c.fillStyle = variant === 0 ? '#82e36d' : '#98f078';
      c.beginPath();
      c.arc(-3.5, -13.5, 7.6, 0, Math.PI * 2);
      c.arc(-10.5, -7.5, 5.4, 0, Math.PI * 2);
      c.fill();
      // Blossoms or berries
      c.fillStyle = variant === 0 ? '#ffe566' : '#ff5978';
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      for (const [fx, fy] of [
        [-6.5, -10],
        [6.5, -7],
        [1, -15.5],
      ]) {
        c.beginPath();
        c.arc(fx, fy, 2.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
      break;
    }

    case 'flower_patch': {
      const s = scale * 1.02;
      c.save();
      c.scale(s, s);
      // Low lush clover leaf mat
      c.fillStyle = '#52b550';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      for (const [gx, gy] of [
        [-12, -2],
        [0, -6],
        [11, -3],
        [-3, 3],
        [8, 3],
      ]) {
        c.beginPath();
        c.ellipse(gx, gy, 6.2, 3.2, 0.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      // Multi-hue storybook wildflowers with golden centers
      const cols =
        variant === 0
          ? ['#fff275', '#ff7da4', '#ffffff']
          : ['#8ee0ff', '#ffdf66', '#e0a6ff'];
      const pts: Array<[number, number]> = [
        [-14, -4],
        [-4, -10],
        [8, -6],
        [15, 2],
        [-6, 4],
        [4, 3],
      ];
      pts.forEach(([fx, fy], idx) => {
        c.fillStyle = cols[idx % cols.length];
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(fx, fy, 3.9, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffbf36';
        c.beginPath();
        c.arc(fx, fy, 1.4, 0, Math.PI * 2);
        c.fill();
      });
      c.restore();
      break;
    }

    case 'fence': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 1, 26 * s, 4.5 * s);
      c.save();
      c.scale(s, s);
      // Two horizontal weathered cedar rails
      c.fillStyle = '#d49856';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(-27, -13, 54, 4.4, 1.5);
      c.roundRect(-27, -6.5, 54, 4.4, 1.5);
      c.fill();
      c.stroke();
      // Four chamfered fence posts with nail dots
      for (const px of [-22, -7.5, 7.5, 22]) {
        c.fillStyle = '#e8b874';
        c.beginPath();
        c.roundRect(px - 3.2, -18, 6.4, 19.5, [2.5, 2.5, 1, 1]);
        c.fill();
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(px, -10.8, 1.0, 0, Math.PI * 2);
        c.arc(px, -4.3, 1.0, 0, Math.PI * 2);
        c.fill();
      }
      // Small grass blades at post feet
      c.fillStyle = '#5eb854';
      c.beginPath();
      c.arc(-22, 2, 3.6, Math.PI, 0);
      c.arc(22, 2, 3.4, Math.PI, 0);
      c.fill();
      c.restore();
      break;
    }

    case 'hay_bale': {
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 1, 18 * s, 6.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);
      // Golden cylindrical rolled hay bale
      const hayG = c.createLinearGradient(-15, -16, 15, 2);
      hayG.addColorStop(0, '#ffe878');
      hayG.addColorStop(0.55, '#e8b138');
      hayG.addColorStop(1, '#b57618');
      c.fillStyle = hayG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-15, -15, 30, 17, 7);
      c.fill();
      c.stroke();
      // Spiral straw end face on left
      c.fillStyle = '#f5cb52';
      c.beginPath();
      c.ellipse(-10, -6.5, 5.2, 8.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#9c6214';
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(-10, -6.5, 2.5, 4.2, 0, 0, Math.PI * 2);
      c.stroke();
      // Twin dark hemp twine straps
      c.strokeStyle = '#874c14';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-1, -15);
      c.lineTo(-1, 2);
      c.moveTo(7, -15);
      c.lineTo(7, 2);
      c.stroke();
      c.restore();
      break;
    }

    case 'ruin_arch': {
      const s = scale * 1.0;
      drawGroundedShadow(c, 0, 1, 32 * s, 10 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      const stoneG = c.createLinearGradient(-28, -48, 28, 4);
      stoneG.addColorStop(0, '#f8eed9');
      stoneG.addColorStop(0.6, '#d9c9ac');
      stoneG.addColorStop(1, '#a8967c');
      c.fillStyle = stoneG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';

      // Twin stepped stone column plinths & fluted pillars
      c.beginPath();
      c.roundRect(-27, -4, 17, 6.5, 2);
      c.roundRect(10, -4, 17, 6.5, 2);
      c.fill();
      c.stroke();

      c.fillRect(-24, -36, 11, 32);
      c.strokeRect(-24, -36, 11, 32);
      c.fillRect(13, -36, 11, 32);
      c.strokeRect(13, -36, 11, 32);

      // Column fluting grooves
      c.strokeStyle = 'rgba(43, 22, 62, 0.28)';
      c.lineWidth = 1.2;
      for (const fx of [-20.5, -16.5, 16.5, 20.5]) {
        c.beginPath();
        c.moveTo(fx, -34);
        c.lineTo(fx, -6);
        c.stroke();
      }

      // Carved weathered arch lintel with chipped corner & keystone
      c.fillStyle = stoneG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-29, -35);
      c.lineTo(-29, -46);
      c.lineTo(-4, -46);
      c.lineTo(0, -49);
      c.lineTo(6, -46);
      c.lineTo(29, -46);
      c.lineTo(29, -35);
      c.lineTo(13, -35);
      c.arc(0, -35, 13, 0, Math.PI, true);
      c.closePath();
      c.fill();
      c.stroke();

      // Trailing emerald ivy vine draping gracefully down left ruin pillar!
      c.strokeStyle = '#3b8c44';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-21, -46);
      c.quadraticCurveTo(-15, -34, -22, -22);
      c.quadraticCurveTo(-26, -14, -18, -7);
      c.stroke();
      c.fillStyle = '#62c456';
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      for (const [ix, iy] of [
        [-19, -42],
        [-17, -33],
        [-22, -24],
        [-21, -14],
      ]) {
        c.beginPath();
        c.arc(ix, iy, 3.0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Fallen carved stone block resting beside the right column
      c.fillStyle = '#d4c4a8';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(24, -5, 11, 7.5, 2);
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    case 'starfish': {
      c.save();
      // Subtle contact shadow on warm beach sand
      c.fillStyle = 'rgba(43, 22, 62, 0.22)';
      c.beginPath();
      c.ellipse(1.5 * scale, 2 * scale, 9.5 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
      c.fill();

      c.scale(scale, scale * 0.68);
      const starG = c.createRadialGradient(-2, -2, 1, 0, 0, 12);
      if (variant === 0) {
        starG.addColorStop(0, '#ff8870');
        starG.addColorStop(0.6, '#f05646');
        starG.addColorStop(1, '#ba2c2c');
      } else {
        starG.addColorStop(0, '#ffc466');
        starG.addColorStop(0.6, '#ff9436');
        starG.addColorStop(1, '#c95c16');
      }
      c.fillStyle = starG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 11.5 : 4.8;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny pale dorsal texture dots along each arm
      c.fillStyle = '#fff3d6';
      c.beginPath();
      c.arc(0, 0, 1.8, 0, Math.PI * 2);
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        c.arc(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 1.1, 0, Math.PI * 2);
      }
      c.fill();
      c.restore();
      break;
    }

    // ------------------------------------------------------------------------
    // W0 / W1 LANDMARK KHAS BIOMA (5 PROP)
    // ------------------------------------------------------------------------

    case 'wooden_well': {
      // Storybook cobblestone circular wishing well with wooden crossbeam, shingle roof, bucket & sparkling water
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 27 * s, 9.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Circular cobblestone well drum base
      const drumG = c.createLinearGradient(-20, -16, 20, 4);
      drumG.addColorStop(0, '#eee6d6');
      drumG.addColorStop(0.55, '#c4baab');
      drumG.addColorStop(1, '#8c8282');
      c.fillStyle = drumG;
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.moveTo(-20, -14);
      c.lineTo(-21, 0);
      c.ellipse(0, 0, 21, 7.5, 0, Math.PI, 0, true);
      c.lineTo(20, -14);
      c.closePath();
      c.fill();
      c.stroke();

      // Cobblestone masonry courses & vertical seams around curved well drum
      c.strokeStyle = 'rgba(43, 22, 62, 0.36)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(0, -7, 20.5, 6.2, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      c.stroke();
      for (const sx of [-13, -4, 5, 14]) {
        c.beginPath();
        c.moveTo(sx, -13);
        c.lineTo(sx, -4);
        c.stroke();
      }
      for (const sx of [-9, 1, 10]) {
        c.beginPath();
        c.moveTo(sx, -4);
        c.lineTo(sx, 5);
        c.stroke();
      }

      // Carved circular stone coping rim top
      c.fillStyle = '#e5dccb';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, -14, 21.5, 7.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Sparkling turquoise-blue well water peeking inside the stone rim!
      const waterG = c.createRadialGradient(-3, -14.5, 1, 0, -14, 15.5);
      waterG.addColorStop(0, '#96f2ff');
      waterG.addColorStop(0.55, '#34b8e8');
      waterG.addColorStop(1, '#1b6ca8');
      c.fillStyle = waterG;
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(0, -14, 15.2, 4.6, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Crisp sunlit water shimmer arc & tiny sparkle glint
      c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      c.lineWidth = 1.5;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(-3, -13.8, 7.5, Math.PI * 1.15, Math.PI * 1.75);
      c.stroke();

      // Twin sturdy upright oak timber roof support posts
      const postG = c.createLinearGradient(-18, -42, 18, -14);
      postG.addColorStop(0, '#b5743c');
      postG.addColorStop(1, '#6c3e1e');
      c.fillStyle = postG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(-18.5, -42, 5.2, 29, 1.5);
      c.roundRect(13.3, -42, 5.2, 29, 1.5);
      c.fill();
      c.stroke();

      // Horizontal wooden windlass axle & iron crank handle on right post
      c.fillStyle = '#8c5228';
      c.beginPath();
      c.roundRect(-16, -32, 32, 4.4, 1.5);
      c.fill();
      c.stroke();

      // Iron crank handle
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(18.5, -29.8);
      c.lineTo(23.5, -29.8);
      c.lineTo(23.5, -23.5);
      c.lineTo(26.5, -23.5);
      c.stroke();

      // Coiled hemp rope around windlass dropping cleanly to the suspended oak bucket
      c.strokeStyle = '#f2dcb2';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(-4, -32.2);
      c.lineTo(-4, -27.4);
      c.moveTo(0, -32.2);
      c.lineTo(0, -27.4);
      c.moveTo(4, -32.2);
      c.lineTo(4, -27.4);
      c.stroke();

      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, -28);
      c.lineTo(0, -19.5);
      c.stroke();
      c.strokeStyle = '#f2dcb2';
      c.lineWidth = 1.3;
      c.stroke();

      // Miniature iron-banded oak wooden bucket hovering over sparkling water!
      c.fillStyle = '#c98646';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(-5.8, -21);
      c.lineTo(-4.6, -12.8);
      c.lineTo(4.6, -12.8);
      c.lineTo(5.8, -21);
      c.closePath();
      c.fill();
      c.stroke();
      // Bucket iron hoop & arched handle bail
      c.strokeStyle = '#4c3a62';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-5.2, -16.8);
      c.lineTo(5.2, -16.8);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(0, -21, 5.2, Math.PI, 0);
      c.stroke();

      // Miniature pitched shingled storybook well roof
      const roofG = c.createLinearGradient(-26, -57, 26, -37);
      if (variant === 0) {
        roofG.addColorStop(0, '#eb7848');
        roofG.addColorStop(0.55, '#c44d2a');
        roofG.addColorStop(1, '#872e18');
      } else {
        roofG.addColorStop(0, '#72c27e');
        roofG.addColorStop(0.55, '#468f5d');
        roofG.addColorStop(1, '#285942');
      }
      const traceWellRoof = () => {
        c.beginPath();
        c.moveTo(-26, -37);
        c.lineTo(0, -57);
        c.lineTo(26, -37);
        c.lineTo(22, -34);
        c.lineTo(0, -49);
        c.lineTo(-22, -34);
        c.closePath();
      };
      c.save();
      traceWellRoof();
      c.fillStyle = roofG;
      c.fill();
      c.clip();
      // Shingle rows
      c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
      c.lineWidth = 1.3;
      for (const ry of [-50, -44, -39]) {
        c.beginPath();
        c.moveTo(-24, ry);
        c.lineTo(24, ry);
        c.stroke();
      }
      c.restore();
      traceWellRoof();
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.stroke();

      // Small mossy pebbles & meadow wildflowers hugging the well base
      c.fillStyle = '#5eb854';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(-19, 4, 4.5, Math.PI, 0);
      c.arc(19, 4, 4.2, Math.PI, 0);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffe566';
      c.beginPath();
      c.arc(-18, 1.5, 2.2, 0, Math.PI * 2);
      c.arc(17, 2.0, 2.0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    case 'market_stall': {
      // Charming toybox village wooden stall with scalloped striped awning, fruit/toy baskets & corner pennant
      const s = scale * 1.02;
      const isTeal = variant === 1;
      drawGroundedShadow(c, 0, 2, 35 * s, 11 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Rear shadowed stall interior backdrop
      c.fillStyle = '#54302a';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.fillRect(-26, -38, 52, 24);
      c.strokeRect(-26, -38, 52, 24);

      // Twin upright wooden stall corner posts
      c.fillStyle = '#9c5e2c';
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.roundRect(-28, -42, 5.4, 44, 1.5);
      c.roundRect(22.6, -42, 5.4, 44, 1.5);
      c.fill();
      c.stroke();

      // Sturdy oak market counter base with vertical wood planks
      const cntG = c.createLinearGradient(-30, -18, 30, 3);
      cntG.addColorStop(0, '#e3ad68');
      cntG.addColorStop(0.55, '#c28040');
      cntG.addColorStop(1, '#8c5324');
      c.fillStyle = cntG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(-29, -18, 58, 20.5, 3);
      c.fill();
      c.stroke();

      // Counter vertical plank lines
      c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
      c.lineWidth = 1.3;
      for (let px = -19; px <= 19; px += 9.5) {
        c.beginPath();
        c.moveTo(px, -17);
        c.lineTo(px, 2);
        c.stroke();
      }

      // Overhanging wooden counter shelf lip
      c.fillStyle = '#f2c480';
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.roundRect(-32, -21.5, 64, 5.2, 2);
      c.fill();
      c.stroke();

      // Decorative front painted market emblem plaque
      c.fillStyle = '#fff5d6';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(-10, -13, 20, 11, 2.5);
      c.fill();
      c.stroke();
      drawSparkleStar(c, 0, -7.5, 4.2, isTeal ? '#2ca8a8' : '#e63950');

      // Wicker baskets & ribbon toy boxes displayed cheerfully on counter!
      // Left basket of glossy red apples
      c.fillStyle = '#d9984e';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(-23, -27.5, 16, 7.5, 2.5);
      c.fill();
      c.stroke();
      for (const [ax, ay, ac] of [
        [-20, -28.5, '#f24256'],
        [-15, -30, '#ff5c6c'],
        [-10, -28.5, '#f24256'],
        [-15, -26.5, '#d9263c'],
      ] as const) {
        c.fillStyle = ac;
        c.beginPath();
        c.arc(ax, ay, 3.1, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Middle basket of sunny golden pears/oranges
      c.fillStyle = '#d49048';
      c.beginPath();
      c.roundRect(-5, -27.5, 13, 7.5, 2.5);
      c.fill();
      c.stroke();
      for (const [ox, oy] of [
        [-1.5, -28.5],
        [3.5, -29.2],
        [1, -26.5],
      ]) {
        c.fillStyle = '#ffc942';
        c.beginPath();
        c.arc(ox, oy, 2.9, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Right stack of wrapped ribbon toy boxes!
      c.fillStyle = isTeal ? '#ff7d96' : '#5cb8ff';
      c.fillRect(11, -29.5, 11, 8.5);
      c.strokeRect(11, -29.5, 11, 8.5);
      c.fillStyle = '#ffe059';
      c.fillRect(15.2, -29.5, 2.6, 8.5);
      c.fillRect(11, -26.5, 11, 2.4);

      // Sloped striped canvas awning with scalloped valance!
      const stripeA = isTeal ? '#2eb5b0' : '#e83e52';
      const stripeB = '#fff7e0';
      const stripeCount = 6;
      const awL = -34;
      const awR = 34;
      const awW = awR - awL;
      const topL = -29;
      const topR = 29;
      const topW = topR - topL;

      for (let i = 0; i < stripeCount; i++) {
        const u0 = i / stripeCount;
        const u1 = (i + 1) / stripeCount;
        const col = i % 2 === 0 ? stripeA : stripeB;
        c.fillStyle = col;
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(topL + topW * u0, -52);
        c.lineTo(topL + topW * u1, -52);
        c.lineTo(awL + awW * u1, -36);
        c.lineTo(awL + awW * u0, -36);
        c.closePath();
        c.fill();
        c.stroke();

        // Scalloped hanging valance lobe below each stripe
        const cx = awL + awW * (u0 + u1) * 0.5;
        const rx = (awW / stripeCount) * 0.5;
        c.beginPath();
        c.arc(cx, -36, rx, 0, Math.PI);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Tiny wooden corner goods crate resting beside left post
      c.fillStyle = '#d99a52';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.roundRect(-37, -10, 10, 12, 1.5);
      c.fill();
      c.stroke();

      // Tiny corner pennant mast on upper-right awning eaves!
      const poleX = 26;
      const poleBaseY = -51;
      const poleH = 14;
      if (anchorsOut) {
        drawBareFlagpole(c, poleX, poleBaseY, poleH);
      } else {
        drawSilkPennant(
          c,
          poleX,
          poleBaseY,
          poleH,
          14,
          6.2,
          isTeal ? '#64e6df' : '#ff6b7e',
          isTeal ? '#1f8a88' : '#b82038',
          t * 4.2 + phase,
          1,
        );
      }

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x: x + (flip ? -26 : 26) * s,
          y: y - 62.2 * s,
          scale: s * 0.58,
          kind: 'flag',
          color: isTeal ? '#46d1cb' : '#ff596e',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'orchard_wagon': {
      // Quaint rustic wooden farm cart with spoked wheels, wooden pull handles, golden hay & apples/toy crates
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 34 * s, 9.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Far-side rear wooden spoked wheel peeking behind cart bed
      c.fillStyle = '#5c331a';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(10, -8, 10, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Twin projecting wooden pull handles resting forward to the left + resting leg peg
      c.strokeStyle = INK;
      c.lineWidth = 4.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-18, -11);
      c.lineTo(-35, -7);
      c.moveTo(-18, -15);
      c.lineTo(-33, -12);
      c.stroke();
      c.strokeStyle = '#c48344';
      c.lineWidth = 2.2;
      c.stroke();

      // Wooden front rest prop peg
      c.fillStyle = '#874f24';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.fillRect(-23, -10, 3.8, 11.5);
      c.strokeRect(-23, -10, 3.8, 11.5);

      // Heaped cargo tucked inside cart bed before front side wall!
      // Fluffy golden hay mound
      const hayG = c.createRadialGradient(-2, -28, 3, 2, -24, 24);
      hayG.addColorStop(0, '#fff08a');
      hayG.addColorStop(0.55, '#ebba40');
      hayG.addColorStop(1, '#ba7d1c');
      c.fillStyle = hayG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-18, -21);
      c.quadraticCurveTo(-12, -37, 2, -35);
      c.quadraticCurveTo(15, -39, 24, -22);
      c.closePath();
      c.fill();
      c.stroke();

      if (variant === 0) {
        // Heaped bright glossy red orchard apples crowning the hay!
        for (const [ax, ay] of [
          [-9, -28],
          [-2, -34],
          [6, -31],
          [14, -29],
          [2, -26],
          [10, -25],
          [-6, -24],
        ]) {
          c.fillStyle = '#f23d52';
          c.strokeStyle = INK;
          c.lineWidth = 1.4;
          c.beginPath();
          c.arc(ax, ay, 3.7, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = '#ffd4dc';
          c.beginPath();
          c.arc(ax - 1.1, ay - 1.1, 1.1, 0, Math.PI * 2);
          c.fill();
        }
      } else {
        // Painted storybook toy crates stacked cheerfully on golden hay!
        c.fillStyle = '#5eb8ff';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.roundRect(-12, -36, 13, 13, 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ff6b7e';
        c.beginPath();
        c.roundRect(2, -39, 13, 15, 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffe566';
        c.beginPath();
        c.roundRect(12, -32, 10, 10, 2);
        c.fill();
        c.stroke();
        drawSparkleStar(c, 8.5, -31.5, 3.8, '#fff7c2');
      }

      // Rustic slatted oak wooden cart body with iron corner straps
      const bedG = c.createLinearGradient(-20, -24, 26, -8);
      bedG.addColorStop(0, '#d99954');
      bedG.addColorStop(0.55, '#ad6d34');
      bedG.addColorStop(1, '#78441e');
      c.fillStyle = bedG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-21, -24);
      c.lineTo(27, -24);
      c.lineTo(24, -8);
      c.lineTo(-18, -8);
      c.closePath();
      c.fill();
      c.stroke();

      // Horizontal wooden slat grooves & upright side stakes
      c.strokeStyle = 'rgba(43, 22, 62, 0.36)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-19.5, -18.5);
      c.lineTo(25.5, -18.5);
      c.moveTo(-19, -13);
      c.lineTo(25, -13);
      c.stroke();

      c.fillStyle = '#6c3e1e';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      for (const sx of [-16, -2, 12, 22]) {
        c.fillRect(sx - 1.8, -25, 3.6, 17);
        c.strokeRect(sx - 1.8, -25, 3.6, 17);
      }

      // Prominent foreground spoked wooden wagon wheel with iron rim & brass hub
      const wx = 4;
      const wy = -7;
      const wr = 12.2;
      c.strokeStyle = INK;
      c.lineWidth = 5.4;
      c.beginPath();
      c.arc(wx, wy, wr, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#c48140';
      c.lineWidth = 2.8;
      c.stroke();

      // 8 radial wooden spokes
      c.strokeStyle = '#824b22';
      c.lineWidth = 1.9;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        c.beginPath();
        c.moveTo(wx, wy);
        c.lineTo(wx + Math.cos(a) * (wr - 1.5), wy + Math.sin(a) * (wr - 1.5));
        c.stroke();
      }
      // Brass wheel hubcap
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(wx, wy, 3.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    case 'beach_umbrella': {
      // Vibrant sunlit striped coastal beach parasol, woven beach towel underneath & tiny beach ball!
      const s = scale * 1.04;
      const isSky = variant === 1;
      c.save();
      c.scale(flip ? -s : s, s);

      // Woven striped rectangular beach towel laid flat in perspective on warm sand!
      c.save();
      c.translate(2, 4);
      c.rotate(0.14);
      c.fillStyle = isSky ? '#ffcf86' : '#8ae8e0';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-24, -7);
      c.lineTo(22, -7);
      c.lineTo(26, 7);
      c.lineTo(-20, 7);
      c.closePath();
      c.fill();
      c.stroke();

      // Towel decorative woven bands
      c.fillStyle = isSky ? '#ff7c6e' : '#fff8e0';
      c.fillRect(-16, -6, 6, 12);
      c.fillRect(10, -6, 6, 12);
      c.fillStyle = isSky ? '#fff6d8' : '#ff8c78';
      c.fillRect(-5, -6, 9, 12);

      // Tiny towel fringe tassels along left & right edges
      c.strokeStyle = '#fff9e6';
      c.lineWidth = 1.4;
      for (const fy of [-4, 0, 4]) {
        c.beginPath();
        c.moveTo(-22 + fy * 0.25, fy);
        c.lineTo(-26 + fy * 0.25, fy);
        c.moveTo(24 + fy * 0.25, fy);
        c.lineTo(28 + fy * 0.25, fy);
        c.stroke();
      }
      c.restore();

      // Angled parasol shadow cast cleanly onto sand & towel
      c.fillStyle = 'rgba(26, 12, 48, 0.24)';
      c.beginPath();
      c.ellipse(10, 4, 24, 9.5, 0.12, 0, Math.PI * 2);
      c.fill();

      // Cute 6-panel striped beach ball resting beside the towel!
      const bx = -19;
      const by = 4;
      c.fillStyle = '#ffffff';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(bx, by, 6.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.save();
      c.beginPath();
      c.arc(bx, by, 5.6, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = '#ff596e';
      c.beginPath();
      c.ellipse(bx - 3.5, by, 3.2, 6, 0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#48b8ff';
      c.beginPath();
      c.ellipse(bx + 3.5, by, 3.2, 6, -0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe052';
      c.beginPath();
      c.arc(bx, by - 2.2, 2.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.arc(bx, by, 6.2, 0, Math.PI * 2);
      c.stroke();

      // Slightly tilted wooden umbrella pole planted in warm beach sand
      c.strokeStyle = INK;
      c.lineWidth = 4.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(4, 2);
      c.lineTo(-4, -39);
      c.stroke();
      c.strokeStyle = '#e0a968';
      c.lineWidth = 2.2;
      c.stroke();

      // Sunlit scalloped striped beach parasol dome tilted gracefully!
      c.save();
      c.translate(-4, -36);
      c.rotate(-0.18);

      const col1 = isSky ? '#4cb8ff' : '#ff635e';
      const col2 = isSky ? '#ffe566' : '#fffdf5';

      // Dark parasol underside peek
      c.fillStyle = '#4a294d';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.ellipse(0, 4, 24.5, 6.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // 5 Alternating curved dome gores from left to right
      const goreXs = [-26, -16, -5.5, 5.5, 16, 26];
      for (let i = 0; i < 5; i++) {
        const x0 = goreXs[i];
        const x1 = goreXs[i + 1];
        const xm = (x0 + x1) * 0.5;
        c.fillStyle = i % 2 === 0 ? col1 : col2;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(0, -15);
        c.quadraticCurveTo(x0 * 0.78, -10, x0, 4);
        c.quadraticCurveTo(xm, 8.2, x1, 4);
        c.quadraticCurveTo(x1 * 0.78, -10, 0, -15);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Top-left sunlit specular sheen on umbrella dome
      c.fillStyle = 'rgba(255, 255, 255, 0.34)';
      c.beginPath();
      c.ellipse(-8, -7, 8, 3.8, -0.35, 0, Math.PI * 2);
      c.fill();

      // Golden wooden finial knob on parasol apex
      c.fillStyle = '#ffd659';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(0, -16.5, 3.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x: x + (flip ? 4 : -4) * s,
          y: y - 38 * s,
          scale: s * 0.7,
          kind: 'tree',
          color: isSky ? '#fff088' : '#ff9c8a',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'sandcastle': {
      // Adorable miniature multi-turret sculpted golden sandcastle with moat ring, arches & waving paper toothpick flag!
      const s = scale * 1.04;
      c.save();
      c.scale(flip ? -s : s, s);

      // Wet golden-tan sand moat depression & glistening shallow aqua moat ring!
      c.fillStyle = '#cfab6c';
      c.strokeStyle = 'rgba(43, 22, 62, 0.28)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 3, 29, 11.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.strokeStyle = '#5cd8ed';
      c.lineWidth = 3.2;
      c.beginPath();
      c.ellipse(0, 3.5, 24.5, 8.8, 0, 0.15 * Math.PI, 0.92 * Math.PI);
      c.stroke();

      // Soft contact shadow around sandcastle walls
      c.fillStyle = 'rgba(26, 12, 48, 0.24)';
      c.beginPath();
      c.ellipse(3, 3, 22, 7.6, 0, 0, Math.PI * 2);
      c.fill();

      // Sculpted sandcastle keep curtain wall
      const wallG = c.createLinearGradient(-18, -22, 18, 4);
      wallG.addColorStop(0, '#ffecb0');
      wallG.addColorStop(0.55, '#ecc478');
      wallG.addColorStop(1, '#c49048');
      c.fillStyle = wallG;
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-18, 2);
      c.lineTo(-16, -15);
      c.lineTo(16, -15);
      c.lineTo(18, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Central taller sand-bucket keep turret
      const keepG = c.createLinearGradient(-10, -32, 10, -10);
      keepG.addColorStop(0, '#fff2be');
      keepG.addColorStop(0.55, '#f0ca80');
      keepG.addColorStop(1, '#c7934a');
      c.fillStyle = keepG;
      c.beginPath();
      c.moveTo(-10.5, -11);
      c.lineTo(-9, -31);
      c.lineTo(9, -31);
      c.lineTo(10.5, -11);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny sand battlements on central keep
      for (const mx of [-8.8, -2.6, 3.6]) {
        c.fillStyle = '#ffefba';
        c.fillRect(mx, -35, 5.2, 4.5);
        c.strokeRect(mx, -35, 5.2, 4.5);
      }

      // Twin flanking bucket-molded corner turrets
      for (const side of [-1, 1] as const) {
        const tx = side * 15.5;
        const th = variant === 1 && side === 1 ? -26 : -22;
        c.fillStyle = wallG;
        c.beginPath();
        c.moveTo(tx - 6.5, 3);
        c.lineTo(tx - 5.4, th);
        c.lineTo(tx + 5.4, th);
        c.lineTo(tx + 6.5, 3);
        c.closePath();
        c.fill();
        c.stroke();

        // Conical sand-mold cap or battlements
        if (variant === 1 && side === 1) {
          c.fillStyle = '#ffeeb8';
          c.beginPath();
          c.moveTo(tx - 6.8, th);
          c.lineTo(tx, th - 9);
          c.lineTo(tx + 6.8, th);
          c.closePath();
          c.fill();
          c.stroke();
        } else {
          c.fillStyle = '#fff0bc';
          c.fillRect(tx - 5.2, th - 3.6, 4.2, 3.8);
          c.strokeRect(tx - 5.2, th - 3.6, 4.2, 3.8);
          c.fillRect(tx + 1.0, th - 3.6, 4.2, 3.8);
          c.strokeRect(tx + 1.0, th - 3.6, 4.2, 3.8);
        }
      }

      // Dark shadowed carved sandy arched doorway & tiny turret slit windows!
      c.fillStyle = '#5c3824';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-4.8, 2);
      c.lineTo(-4.8, -6.5);
      c.arc(0, -6.5, 4.8, Math.PI, 0);
      c.lineTo(4.8, 2);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = '#6e452d';
      c.beginPath();
      c.roundRect(-2.2, -25, 4.4, 6.2, [2.2, 2.2, 1, 1]);
      c.fill();
      c.stroke();

      // Tiny seashells & colorful sand-shaper toy accent beside moat
      c.fillStyle = '#ff98b2';
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(-20, 6.5, 3.2, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#4cb8ff';
      c.beginPath();
      c.roundRect(19, 1, 6.2, 6.2, 1.5);
      c.fill();
      c.stroke();

      // Waving crimson paper toothpick flag crowning the central sand turret!
      drawSilkPennant(
        c,
        0,
        -35,
        14,
        15,
        6.5,
        '#ff6678',
        '#c42038',
        anchorsOut ? 0.55 : t * 4.5 + phase,
        1,
      );

      c.restore();
      break;
    }

    // ------------------------------------------------------------------------
    // W2 LANDMARK KHAS GURUN & REL (5 PROP)
    // ------------------------------------------------------------------------

    case 'water_tower': {
      // Vintage storybook timber railway water tower on criss-cross stilts, hooped cedar tank, ladder & brass spout!
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 31 * s, 10.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Stone footing blocks anchoring timber stilts to earth
      c.fillStyle = '#b5a795';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      for (const fx of [-19, -7, 7, 19]) {
        c.beginPath();
        c.roundRect(fx - 3.6, -2, 7.2, 5, 1.5);
        c.fill();
        c.stroke();
      }

      // 4 Sturdy splayed dark-walnut trestle stilts & diagonal X-bracing!
      c.strokeStyle = INK;
      c.lineWidth = 5.4;
      c.lineCap = 'round';
      const traceStilts = () => {
        c.beginPath();
        c.moveTo(-19, 0);
        c.lineTo(-14, -42);
        c.moveTo(-7, 0);
        c.lineTo(-5, -42);
        c.moveTo(7, 0);
        c.lineTo(5, -42);
        c.moveTo(19, 0);
        c.lineTo(14, -42);
      };
      traceStilts();
      c.stroke();
      c.strokeStyle = '#9e6234';
      c.lineWidth = 2.6;
      traceStilts();
      c.stroke();

      // Criss-cross timber X-bracing & horizontal tie-beam
      c.strokeStyle = INK;
      c.lineWidth = 3.6;
      const traceBraces = () => {
        c.beginPath();
        c.moveTo(-17, -18);
        c.lineTo(17, -18);
        c.moveTo(-18, -4);
        c.lineTo(-5, -18);
        c.moveTo(-7, -4);
        c.lineTo(-16, -18);
        c.moveTo(18, -4);
        c.lineTo(5, -18);
        c.moveTo(7, -4);
        c.lineTo(16, -18);
        c.moveTo(-15, -20);
        c.lineTo(14, -39);
        c.moveTo(15, -20);
        c.lineTo(-14, -39);
      };
      traceBraces();
      c.stroke();
      c.strokeStyle = '#b87640';
      c.lineWidth = 1.6;
      traceBraces();
      c.stroke();

      // Central vertical cast-iron water supply riser pipe
      c.fillStyle = '#4e4266';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.fillRect(-3.2, -41, 6.4, 41);
      c.strokeRect(-3.2, -41, 6.4, 41);

      // Heavy timber platform deck supporting the cedar barrel
      c.fillStyle = '#7d4b24';
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.roundRect(-24, -45, 48, 6.5, 2.5);
      c.fill();
      c.stroke();

      // Hooped cedar barrel water tank
      const tankG = c.createLinearGradient(-20, -76, 20, -44);
      tankG.addColorStop(0, '#e3a664');
      tankG.addColorStop(0.55, '#b8743c');
      tankG.addColorStop(1, '#7a451e');
      c.fillStyle = tankG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(-19.5, -75, 39, 31, 4);
      c.fill();
      c.stroke();

      // Vertical wooden barrel stave seams
      c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
      c.lineWidth = 1.2;
      for (let sx = -13; sx <= 13; sx += 6.5) {
        c.beginPath();
        c.moveTo(sx, -74);
        c.lineTo(sx, -45);
        c.stroke();
      }

      // 3 Riveted iron & brass tension hoops encircling cedar barrel!
      for (const hy of [-68, -59, -50]) {
        c.fillStyle = '#4a3d61';
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.fillRect(-20.2, hy, 40.4, 3.2);
        c.strokeRect(-20.2, hy, 40.4, 3.2);
      }

      // Conical shingled wooden cap roof + brass spire finial
      const capG = c.createLinearGradient(-25, -94, 25, -73);
      if (variant === 0) {
        capG.addColorStop(0, '#e07246');
        capG.addColorStop(0.55, '#b34628');
        capG.addColorStop(1, '#752716');
      } else {
        capG.addColorStop(0, '#6dc2ba');
        capG.addColorStop(0.55, '#3b8c8e');
        capG.addColorStop(1, '#225861');
      }
      c.fillStyle = capG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-25, -73);
      c.lineTo(0, -93);
      c.lineTo(25, -73);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(0, -95, 2.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Iron side maintenance ladder climbing the left side to the tank rim!
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(-23.5, 0);
      c.lineTo(-23.5, -72);
      c.moveTo(-18.5, 0);
      c.lineTo(-18.5, -72);
      for (let ly = -6; ly >= -68; ly -= 7.5) {
        c.moveTo(-23.5, ly);
        c.lineTo(-18.5, ly);
      }
      c.stroke();

      // Hinged gleaming brass & iron railway water spout angling out right + hanging pull-chain!
      c.save();
      c.translate(18.5, -51);
      c.rotate(-0.48);
      const spoutG = c.createLinearGradient(0, -4, 22, 4);
      spoutG.addColorStop(0, '#ffe278');
      spoutG.addColorStop(0.55, '#d9982c');
      spoutG.addColorStop(1, '#8c5414');
      c.fillStyle = spoutG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(0, -4.2);
      c.lineTo(20, -2.5);
      c.lineTo(20, 2.8);
      c.lineTo(0, 4.2);
      c.closePath();
      c.fill();
      c.stroke();
      // Flared pouring lip
      c.fillStyle = '#ffe994';
      c.beginPath();
      c.roundRect(18.5, -4, 4.2, 8.2, 1.5);
      c.fill();
      c.stroke();
      c.restore();

      // Hanging brass pull-chain & counterweight orb
      c.strokeStyle = '#f5cf5e';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(31, -56);
      c.lineTo(31, -36);
      c.stroke();
      c.fillStyle = '#4a3d61';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(31, -35, 2.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    case 'sundial_plaza': {
      // Ornate circular carved sandstone & inlaid golden brass astronomical sundial plaza with gnomon & shadow!
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 5, 42 * s, 16 * s);
      c.save();
      c.scale(s, s);

      // Lower outer stepped carved sandstone terrace riser
      c.fillStyle = '#b58d5c';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.ellipse(0, 6.5, 41, 17, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Outer stepped sandstone terrace top surface
      const outerG = c.createRadialGradient(-10, -2, 4, 0, 2, 42);
      outerG.addColorStop(0, '#fff5db');
      outerG.addColorStop(0.65, '#ebd09e');
      outerG.addColorStop(1, '#cfa468');
      c.fillStyle = outerG;
      c.beginPath();
      c.ellipse(0, 2, 41, 17, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Inner raised carved circular dial drum
      c.fillStyle = '#c49862';
      c.beginPath();
      c.ellipse(0, 2.5, 31, 13, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      const dialG = c.createRadialGradient(-8, -4, 3, 0, -1, 32);
      dialG.addColorStop(0, '#fffcf0');
      dialG.addColorStop(0.62, '#f5e1b5');
      dialG.addColorStop(1, '#d9b578');
      c.fillStyle = dialG;
      c.beginPath();
      c.ellipse(0, -1, 31, 13, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Inlaid gleaming golden brass outer astronomical ring & inner compass ring
      c.strokeStyle = '#d9931c';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(0, -1, 26.5, 10.6, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#ffe066';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(0, -1, 16.5, 6.6, 0, 0, Math.PI * 2);
      c.stroke();

      // 12 Crisp radial Roman-style gold dial hour ticks around the sundial face!
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const isCardinal = i % 3 === 0;
        const r0 = isCardinal ? 17 : 20.5;
        const r1 = 25.5;
        c.strokeStyle = isCardinal ? '#9e5810' : '#c98218';
        c.lineWidth = isCardinal ? 2.1 : 1.3;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, -1 + Math.sin(a) * r0 * 0.4);
        c.lineTo(Math.cos(a) * r1, -1 + Math.sin(a) * r1 * 0.4);
        c.stroke();
      }

      // Crisp directional triangular gnomon shadow cast toward lower-right (matching top-left sunlight!)
      c.fillStyle = 'rgba(43, 22, 62, 0.32)';
      c.beginPath();
      c.moveTo(-1, -1);
      c.lineTo(22, 3.5);
      c.lineTo(13, 8.2);
      c.closePath();
      c.fill();

      // Central circular bronze mounting boss
      c.fillStyle = '#e8a832';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(0, -1, 6.2, 2.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Sculpted bronze astronomical triangular gnomon fin with decorative astrolabe cutout!
      const gnoG = c.createLinearGradient(-4, -27, 12, -1);
      gnoG.addColorStop(0, '#fff29c');
      gnoG.addColorStop(0.5, '#e8a42c');
      gnoG.addColorStop(1, '#8c4c12');
      c.fillStyle = gnoG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-4, -1);
      c.lineTo(2, -28);
      c.quadraticCurveTo(10, -15, 11, -1);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny cutout astrolabe star-hole inside gnomon fin
      c.fillStyle = '#fff5d8';
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(3.5, -10.5, 2.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // 4 Tiny carved sandstone cardinal bollards framing the plaza rim!
      for (const [bx, by] of [
        [-36, 1],
        [36, 1],
        [0, -14],
        [0, 15],
      ]) {
        c.fillStyle = '#f2dcb2';
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.roundRect(bx - 3, by - 5.5, 6, 7.5, 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffd659';
        c.beginPath();
        c.arc(bx, by - 6, 2.0, 0, Math.PI * 2);
        c.fill();
      }

      c.restore();
      break;
    }

    case 'canyon_arch': {
      // Dramatic sculpted natural terracotta red-sandstone desert rock arch spanning cleanly over sunlit sand!
      const s = scale * 1.06;
      c.save();
      c.scale(flip ? -s : s, s);

      // Soft warm sunlit sand patch beneath the arch + dual pillar ground shadows!
      c.fillStyle = 'rgba(26, 12, 48, 0.25)';
      c.beginPath();
      c.ellipse(-25, 4, 17, 6.2, 0.14, 0, Math.PI * 2);
      c.ellipse(27, 4, 18, 6.5, 0.16, 0, Math.PI * 2);
      c.fill();
      // Overhead arch bridge shadow cast diagonally onto sand behind/right of opening
      c.fillStyle = 'rgba(26, 12, 48, 0.16)';
      c.beginPath();
      c.ellipse(6, 5, 24, 5.8, 0.1, 0, Math.PI * 2);
      c.fill();

      // Shaded recessed inner vault soffit (gives unmistakable 3D depth to the sandstone bridge!)
      c.fillStyle = '#732716';
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-22, 3);
      c.quadraticCurveTo(-18, -32, 0, -34);
      c.quadraticCurveTo(18, -32, 22, 3);
      c.lineTo(14, 3);
      c.quadraticCurveTo(13, -24, 0, -26);
      c.quadraticCurveTo(-13, -24, -14, 3);
      c.closePath();
      c.fill();
      c.stroke();

      // Primary sculpted terracotta natural arch mass (with clean transparent daylight span underneath!)
      const archG = c.createLinearGradient(-40, -60, 40, 4);
      archG.addColorStop(0, '#f8b976');
      archG.addColorStop(0.48, '#d46834');
      archG.addColorStop(1, '#853118');
      const traceArch = () => {
        c.beginPath();
        if (variant === 0) {
          c.moveTo(-42, 4);
          c.lineTo(-37, -18);
          c.lineTo(-30, -36);
          c.lineTo(-17, -53);
          c.lineTo(3, -58);
          c.lineTo(24, -50);
          c.lineTo(36, -30);
          c.lineTo(42, 4);
          c.lineTo(19, 4);
          c.quadraticCurveTo(16, -29, 0, -31);
          c.quadraticCurveTo(-16, -29, -19, 4);
          c.closePath();
        } else {
          // Variant 1: Taller asymmetric sweeping slender canyon arch with stepped left shoulder!
          c.moveTo(-40, 4);
          c.lineTo(-35, -24);
          c.lineTo(-24, -30);
          c.lineTo(-14, -56);
          c.lineTo(9, -62);
          c.lineTo(27, -46);
          c.lineTo(34, -22);
          c.lineTo(39, 4);
          c.lineTo(18, 4);
          c.quadraticCurveTo(17, -34, 1, -37);
          c.quadraticCurveTo(-14, -34, -18, 4);
          c.closePath();
        }
      };

      c.save();
      traceArch();
      c.fillStyle = archG;
      c.fill();
      c.clip();

      // Eroded horizontal desert sandstone strata bands across the arch span!
      c.strokeStyle = 'rgba(255, 224, 170, 0.56)';
      c.lineWidth = 3.0;
      for (const sy of [-48, -36, -22, -10]) {
        c.beginPath();
        c.moveTo(-44, sy);
        c.lineTo(44, sy);
        c.stroke();
      }
      c.strokeStyle = 'rgba(116, 34, 18, 0.42)';
      c.lineWidth = 2.2;
      for (const sy of [-42, -28, -15]) {
        c.beginPath();
        c.moveTo(-44, sy);
        c.lineTo(44, sy);
        c.stroke();
      }

      // Cool shaded right pillar face
      c.fillStyle = 'rgba(60, 18, 38, 0.22)';
      c.fillRect(14, -64, 34, 72);

      // Sunlit golden highlight rim along upper-left arch spine
      c.strokeStyle = '#ffdfa6';
      c.lineWidth = 3.0;
      c.beginPath();
      c.moveTo(-31, -34);
      c.lineTo(-15, -52);
      c.lineTo(5, -57);
      c.stroke();
      c.restore();

      traceArch();
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      c.stroke();

      // Tiny blooming desert flowers & sagebrush tufts nestled at the arch feet!
      c.fillStyle = '#7cb356';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(-32, 3, 5.2, Math.PI, 0);
      c.arc(28, 3, 4.8, Math.PI, 0);
      c.fill();
      c.stroke();

      for (const [fx, fy, fc] of [
        [-34, 1, '#ff72a4'],
        [-29, 2, '#ffe052'],
        [26, 1.5, '#ffe052'],
        [31, 2, '#ff72a4'],
      ] as const) {
        c.fillStyle = fc;
        c.beginPath();
        c.arc(fx, fy, 2.3, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      c.restore();
      break;
    }

    case 'nomad_camp': {
      // Warm storybook desert merchant pavilion tent with patterned Persian rug, spice amphorae & lantern glow!
      const s = scale * 1.04;
      const isTurq = variant === 1;
      drawGroundedShadow(c, 0, 3, 39 * s, 13 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Woven patterned Persian-style rug laid outside in front of tent entrance!
      c.fillStyle = isTurq ? '#2ca8a8' : '#c92e46';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(-18, 0);
      c.lineTo(18, 0);
      c.lineTo(24, 13);
      c.lineTo(-24, 13);
      c.closePath();
      c.fill();
      c.stroke();

      // Rug golden border & central geometric diamond medallion
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-14, 2.5);
      c.lineTo(14, 2.5);
      c.lineTo(18.5, 10.5);
      c.lineTo(-18.5, 10.5);
      c.closePath();
      c.stroke();
      c.fillStyle = isTurq ? '#ffd25a' : '#fff2b8';
      c.beginPath();
      c.moveTo(0, 3.5);
      c.lineTo(7, 6.5);
      c.lineTo(0, 9.5);
      c.lineTo(-7, 6.5);
      c.closePath();
      c.fill();

      // Guy-ropes & wooden tent stakes pegged into golden desert sand
      c.strokeStyle = 'rgba(43, 22, 62, 0.55)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-29, -22);
      c.lineTo(-37, 2);
      c.moveTo(29, -22);
      c.lineTo(37, 2);
      c.stroke();

      // Draped desert merchant pavilion lower tent walls
      const wallG = c.createLinearGradient(-30, -26, 30, 2);
      wallG.addColorStop(0, isTurq ? '#e8fcf9' : '#fff5dc');
      wallG.addColorStop(0.6, isTurq ? '#bfe8e4' : '#edd5a6');
      wallG.addColorStop(1, isTurq ? '#83bab8' : '#c9a36c');
      c.fillStyle = wallG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-30, 2);
      c.lineTo(-27, -24);
      c.lineTo(27, -24);
      c.lineTo(30, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Parted archway entrance with cozy glowing golden merchant lantern inside (ZERO shadowBlur!)
      const glowG = c.createRadialGradient(0, -10, 2, 0, -10, 17);
      glowG.addColorStop(0, '#fffce0');
      glowG.addColorStop(0.45, '#ffca52');
      glowG.addColorStop(0.82, '#c45b28');
      glowG.addColorStop(1, '#3d1948');
      c.fillStyle = glowG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-11.5, 2);
      c.quadraticCurveTo(-9, -15, 0, -21);
      c.quadraticCurveTo(9, -15, 11.5, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny hanging brass oil lantern inside tent apex
      c.fillStyle = '#fff9b8';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(0, -13, 3.0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Draped peaked desert merchant canopy (saffron-crimson or turquoise-gold!)
      const colMain = isTurq ? '#26a8ad' : '#f29e2e';
      const colAccent = isTurq ? '#ffca48' : '#cf2a42';
      const canopyG = c.createLinearGradient(-34, -56, 34, -20);
      canopyG.addColorStop(0, isTurq ? '#5ee0dc' : '#ffc857');
      canopyG.addColorStop(0.55, colMain);
      canopyG.addColorStop(1, isTurq ? '#186675' : '#9c4e14');

      c.fillStyle = canopyG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-34, -22);
      c.quadraticCurveTo(-15, -32, 0, -56);
      c.quadraticCurveTo(15, -32, 34, -22);
      c.closePath();
      c.fill();
      c.stroke();

      // Patterned central stripe & decorative triangular scalloped desert trim
      c.fillStyle = colAccent;
      c.beginPath();
      c.moveTo(-13, -22);
      c.quadraticCurveTo(-5, -34, 0, -55);
      c.quadraticCurveTo(5, -34, 13, -22);
      c.closePath();
      c.fill();
      c.stroke();

      for (let tx = -28; tx <= 28; tx += 11.2) {
        c.fillStyle = Math.round(tx) % 2 === 0 ? '#ffe066' : colAccent;
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(tx - 5.6, -22);
        c.lineTo(tx, -16.5);
        c.lineTo(tx + 5.6, -22);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Stacked clay spice amphorae & glazed merchant jars beside tent!
      const drawAmphora = (ax: number, ay: number, r: number, col: string) => {
        c.fillStyle = col;
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(ax, ay, r, r * 1.25, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillRect(ax - r * 0.45, ay - r * 1.65, r * 0.9, r * 0.55);
        c.strokeRect(ax - r * 0.45, ay - r * 1.65, r * 0.9, r * 0.55);
      };
      drawAmphora(-25, -2, 4.4, '#d96b38');
      drawAmphora(-19, 0.5, 3.4, '#42c4c4');
      drawAmphora(24, -1.5, 4.2, '#e68c3a');

      // Peaked brass spire finial + waving merchant pennant!
      if (anchorsOut) {
        drawBareFlagpole(c, 0, -56, 15);
      } else {
        drawSilkPennant(
          c,
          0,
          -56,
          15,
          18,
          7.5,
          isTurq ? '#64f0e8' : '#ffe66e',
          isTurq ? '#1e8c96' : '#c97814',
          t * 4.2 + phase,
          1,
        );
      }

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x,
          y: y - 66.8 * s,
          scale: s * 0.74,
          kind: 'flag',
          color: isTurq ? '#4ee0d6' : '#ffcf56',
          regionStage,
          phase,
        });
      }
      break;
    }

    case 'fossil_rib': {
      // Whimsical miniature storybook giant clay-toy dinosaur fossil ribcage & curved spine emerging from desert sand!
      const s = scale * 1.06;
      c.save();
      c.scale(flip ? -s : s, s);

      // Soft warm shadow cast on desert sand beneath arching rib bones
      c.fillStyle = 'rgba(26, 12, 48, 0.22)';
      c.beginPath();
      c.ellipse(2, 4, 34, 11, -0.06, 0, Math.PI * 2);
      c.fill();

      // Far-side ivory ribs arching behind spine (slightly warmer shaded parchment bone tone!)
      const backRibs: Array<[number, number, number, number]> = [
        [-22, 0, -24, -22],
        [-11, -2, -13, -31],
        [1, -3, 0, -34],
        [13, -1, 14, -27],
        [24, 1, 26, -18],
      ];
      for (const [bx, by, tx, ty] of backRibs) {
        c.fillStyle = '#e3d0a8';
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(bx - 3, by);
        c.quadraticCurveTo(bx - 7, (by + ty) * 0.55, tx, ty);
        c.quadraticCurveTo(tx + 4, ty - 2, tx + 4.5, ty + 2);
        c.quadraticCurveTo(bx - 1, (by + ty) * 0.55, bx + 2.5, by);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Curved segmented dinosaur spinal vertebrae column sweeping across the sand!
      const spinePts: Array<[number, number, number]> = [
        [-27, 2, 0.2],
        [-17, -4, 0.14],
        [-6, -7, 0.04],
        [5, -7, -0.06],
        [16, -4, -0.15],
        [26, 1, -0.24],
      ];
      for (const [vx, vy, rot] of spinePts) {
        c.save();
        c.translate(vx, vy);
        c.rotate(rot);
        const boneG = c.createLinearGradient(-5, -6, 5, 5);
        boneG.addColorStop(0, '#fffdf5');
        boneG.addColorStop(0.6, '#f0e1be');
        boneG.addColorStop(1, '#c9b086');
        c.fillStyle = boneG;
        c.strokeStyle = INK;
        c.lineWidth = 2.0;
        c.beginPath();
        c.roundRect(-5.5, -5.2, 11, 9.5, 3);
        c.fill();
        c.stroke();
        // Cute sculpted vertebra dorsal crest nub
        c.fillStyle = '#f5e7c8';
        c.beginPath();
        c.roundRect(-2.4, -8.5, 4.8, 4.2, 1.5);
        c.fill();
        c.stroke();
        c.restore();
      }

      // Foreground giant sunlit ivory fossil ribs curving up & forward into drifted sand!
      const frontRibs: Array<{ sx: number; sy: number; cx: number; cy: number; ex: number; ey: number; w: number }> = [
        { sx: -17, sy: -3, cx: -27, cy: -22, ex: -14, ey: -32, w: 3.4 },
        { sx: -6, sy: -6, cx: -14, cy: -30, ex: 1, ey: -39, w: 3.9 },
        { sx: 5, sy: -6, cx: 1, cy: -31, ex: 15, ey: -36, w: 3.8 },
        { sx: 16, sy: -3, cx: 16, cy: -24, ex: 27, ey: -26, w: 3.2 },
      ];
      for (const rb of frontRibs) {
        const ribG = c.createLinearGradient(rb.cx, rb.ey, rb.sx, rb.sy);
        ribG.addColorStop(0, '#fffef8');
        ribG.addColorStop(0.55, '#f5e8ca');
        ribG.addColorStop(1, '#d6bf96');
        c.fillStyle = ribG;
        c.strokeStyle = INK;
        c.lineWidth = 2.1;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(rb.sx - rb.w * 0.7, rb.sy);
        c.quadraticCurveTo(rb.cx - rb.w, rb.cy, rb.ex, rb.ey);
        c.quadraticCurveTo(rb.cx + rb.w * 0.9, rb.cy + 3, rb.sx + rb.w * 0.8, rb.sy + 1);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Variant 1 extra storytelling flair: whimsical curling clay-toy tail-tip bones emerging on right!
      if (variant === 1) {
        c.fillStyle = '#fff9e8';
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(27, 2);
        c.quadraticCurveTo(36, -6, 33, -14);
        c.quadraticCurveTo(38, -7, 32, 3);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Warm golden drifted sand mound partially burying the fossil's lower bones!
      const sandG = c.createLinearGradient(-34, -2, 34, 10);
      sandG.addColorStop(0, '#f7dd94');
      sandG.addColorStop(0.6, '#e3ba68');
      sandG.addColorStop(1, '#c49246');
      c.fillStyle = sandG;
      c.strokeStyle = 'rgba(43, 22, 62, 0.35)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-34, 6);
      c.quadraticCurveTo(-18, -3, -4, 3);
      c.quadraticCurveTo(12, -2, 33, 5);
      c.quadraticCurveTo(8, 10, -34, 6);
      c.closePath();
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    // ------------------------------------------------------------------------
    // W3 LANDMARK KHAS SALJU, MAPLE & TEBING (6 PROP)
    // ------------------------------------------------------------------------

    case 'snowman': {
      // Adorable storybook snowman with 3 snowballs, carrot nose, coal smile, scarf, twig arms & cardboard knight bucket hat!
      const s = scale * 1.04;
      const isBlueScarf = variant === 1;
      drawGroundedShadow(c, 0, 2, 18 * s, 6.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Cute forked brown twig arms sticking cheerfully outward from middle snowball
      c.strokeStyle = INK;
      c.lineWidth = 3.8;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const traceTwigs = () => {
        c.beginPath();
        // Left raised waving twig arm
        c.moveTo(-8, -21);
        c.lineTo(-20, -29);
        c.moveTo(-16, -26);
        c.lineTo(-19, -33);
        c.moveTo(-17, -27);
        c.lineTo(-23, -27);
        // Right cheerful twig arm
        c.moveTo(8, -21);
        c.lineTo(20, -26);
        c.moveTo(16, -24);
        c.lineTo(21, -30);
      };
      traceTwigs();
      c.stroke();
      c.strokeStyle = '#7c4824';
      c.lineWidth = 1.9;
      traceTwigs();
      c.stroke();

      // 3 Stacked shaded snowballs (bottom, middle torso, plump head!)
      const balls: Array<{ y: number; r: number }> = [
        { y: -8, r: 12.2 },
        { y: -22, r: 9.2 },
        { y: -33.5, r: 7.0 },
      ];
      for (const b of balls) {
        const sg = c.createRadialGradient(-b.r * 0.35, b.y - b.r * 0.35, 1.5, 0, b.y, b.r * 1.18);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.68, '#ecf6ff');
        sg.addColorStop(1, '#b6d4f2');
        c.fillStyle = sg;
        c.strokeStyle = INK;
        c.lineWidth = 2.1;
        c.beginPath();
        c.arc(0, b.y, b.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // 2 Cute coal belly buttons on middle snowball
      c.fillStyle = INK;
      c.beginPath();
      c.arc(0, -23.5, 1.5, 0, Math.PI * 2);
      c.arc(0, -18.8, 1.5, 0, Math.PI * 2);
      c.fill();

      // Cozy wrapped fluttering knitted scarf (crimson-gold or royal blue-cream!)
      const scarfMain = isBlueScarf ? '#3478e0' : '#e8384f';
      const scarfStripe = isBlueScarf ? '#fff3c4' : '#ffe059';
      c.fillStyle = scarfMain;
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.lineJoin = 'round';
      // Fluttering scarf tail trailing right
      c.beginPath();
      c.moveTo(4, -27.5);
      c.quadraticCurveTo(13, -28, 17, -23.5);
      c.lineTo(13.5, -19.5);
      c.quadraticCurveTo(9, -23, 3.5, -24.5);
      c.closePath();
      c.fill();
      c.stroke();
      // Scarf neck band
      c.beginPath();
      c.roundRect(-7.5, -29.2, 15, 4.5, 2.2);
      c.fill();
      c.stroke();
      // Festive scarf stripes
      c.fillStyle = scarfStripe;
      c.fillRect(-3.5, -28.6, 2.6, 3.3);
      c.fillRect(2.0, -28.6, 2.6, 3.3);

      // Adorable face: coal bead eyes, rosy cheeks, bright orange carrot nose & coal smile!
      c.fillStyle = '#ff9eb8';
      c.beginPath();
      c.arc(-3.6, -33.2, 1.4, 0, Math.PI * 2);
      c.arc(3.6, -33.2, 1.4, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = INK;
      c.beginPath();
      c.arc(-2.6, -35.2, 1.3, 0, Math.PI * 2);
      c.arc(2.6, -35.2, 1.3, 0, Math.PI * 2);
      c.fill();
      // Tiny coal dot smile
      for (const [sx, sy] of [
        [-2.8, -31.2],
        [-1.0, -30.5],
        [1.0, -30.5],
        [2.8, -31.2],
      ]) {
        c.beginPath();
        c.arc(sx, sy, 0.85, 0, Math.PI * 2);
        c.fill();
      }
      // Bright orange carrot nose!
      c.fillStyle = '#ff7b24';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, -34.2);
      c.lineTo(7.8, -32.8);
      c.lineTo(0, -31.8);
      c.closePath();
      c.fill();
      c.stroke();

      // Signature Dedot Homemade Cardboard Knight Bucket Hat tilted jauntily on its head!
      c.save();
      c.translate(0, -39.5);
      c.rotate(-0.14);
      // Crimson cardboard helmet plume crest!
      c.fillStyle = '#e8384f';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-2, -10);
      c.quadraticCurveTo(2, -16, 8, -11.5);
      c.quadraticCurveTo(4, -8.5, -2, -8.5);
      c.closePath();
      c.fill();
      c.stroke();

      // Cardboard bucket helmet body
      const helmG = c.createLinearGradient(-8, -11, 8, 2);
      helmG.addColorStop(0, '#f2c478');
      helmG.addColorStop(0.6, '#d99e4e');
      helmG.addColorStop(1, '#a86e2c');
      c.fillStyle = helmG;
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(-7.2, 1.2);
      c.lineTo(-6.2, -10.5);
      c.lineTo(6.2, -10.5);
      c.lineTo(7.2, 1.2);
      c.closePath();
      c.fill();
      c.stroke();

      // Cute visor eye-slit & stitched cardboard craft tape band
      c.fillStyle = '#3b1e4d';
      c.fillRect(-4.5, -5.2, 9.0, 2.3);
      c.strokeStyle = '#fff5d8';
      c.lineWidth = 1.1;
      c.setLineDash([2.2, 1.8]);
      c.beginPath();
      c.moveTo(-5.5, -8.2);
      c.lineTo(5.5, -8.2);
      c.stroke();
      c.setLineDash([]);
      c.restore();

      c.restore();
      break;
    }

    case 'ice_igloo': {
      // Sculpted translucent pale-ice & snow-block domed igloo with warm golden-orange hearth glow!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 2, 34 * s, 11.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Warm golden hearth light spilling softly onto the snow threshold outside the tunnel! (ZERO shadowBlur!)
      const spillG = c.createRadialGradient(21, 1, 2, 22, 2, 22);
      spillG.addColorStop(0, 'rgba(255, 224, 118, 0.72)');
      spillG.addColorStop(0.55, 'rgba(255, 168, 56, 0.30)');
      spillG.addColorStop(1, 'rgba(255, 168, 56, 0)');
      c.fillStyle = spillG;
      c.beginPath();
      c.ellipse(22, 2, 22, 9.5, 0, 0, Math.PI * 2);
      c.fill();

      // Primary sculpted pale-ice & snow dome body
      const domeG = c.createRadialGradient(-12, -26, 4, -2, -12, 36);
      domeG.addColorStop(0, '#ffffff');
      domeG.addColorStop(0.45, '#e2f5ff');
      domeG.addColorStop(0.78, '#b4def7');
      domeG.addColorStop(1, '#7bb4db');

      const traceIglooDome = () => {
        c.beginPath();
        c.moveTo(-31, 2);
        c.bezierCurveTo(-33, -24, -18, -42, -1, -42);
        c.bezierCurveTo(17, -42, 30, -24, 29, 2);
        c.quadraticCurveTo(0, 6.5, -31, 2);
        c.closePath();
      };

      c.save();
      traceIglooDome();
      c.fillStyle = domeG;
      c.fill();
      c.clip();

      // Curved horizontal ice-block course seams & staggered brick joints!
      c.strokeStyle = 'rgba(54, 108, 158, 0.45)';
      c.lineWidth = 1.4;
      for (const cy of [-31, -21, -11, -2]) {
        c.beginPath();
        c.moveTo(-34, cy);
        c.quadraticCurveTo(0, cy + 5.5, 34, cy);
        c.stroke();
      }
      const brickRows: Array<{ y0: number; y1: number; xs: number[] }> = [
        { y0: -40, y1: -29, xs: [-8, 6] },
        { y0: -29, y1: -19, xs: [-18, -3, 12] },
        { y0: -19, y1: -9, xs: [-24, -10, 4, 18] },
        { y0: -9, y1: 4, xs: [-18, -4, 10] },
      ];
      for (const row of brickRows) {
        for (const bx of row.xs) {
          c.beginPath();
          c.moveTo(bx, row.y0);
          c.lineTo(bx + (bx < 0 ? -1.5 : 1.5), row.y1);
          c.stroke();
        }
      }

      // Crisp pale-ice specular highlight crescent on sunlit top-left dome!
      c.fillStyle = 'rgba(255, 255, 255, 0.65)';
      c.beginPath();
      c.ellipse(-13, -25, 9.5, 4.8, -0.58, 0, Math.PI * 2);
      c.fill();
      c.restore();

      traceIglooDome();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.stroke();

      // Projecting arched ice tunnel entrance jutting out on the right side!
      const tunG = c.createLinearGradient(8, -22, 34, 4);
      tunG.addColorStop(0, '#f5fbff');
      tunG.addColorStop(0.55, '#c4e6fa');
      tunG.addColorStop(1, '#82b8de');
      c.fillStyle = tunG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(8, 3);
      c.lineTo(8, -16);
      c.quadraticCurveTo(16, -24, 28, -20);
      c.quadraticCurveTo(35, -16, 35, 3);
      c.closePath();
      c.fill();
      c.stroke();

      // Tunnel ice arch ring rim & cozy glowing golden-orange hearth doorway!
      c.fillStyle = '#e0f4ff';
      c.beginPath();
      c.moveTo(16, 3);
      c.lineTo(16, -9);
      c.arc(25.5, -9, 9.5, Math.PI, 0);
      c.lineTo(35, 3);
      c.closePath();
      c.fill();
      c.stroke();

      const hearthG = c.createRadialGradient(25.5, -4, 1.5, 25.5, -5, 11.5);
      hearthG.addColorStop(0, '#fffce0');
      hearthG.addColorStop(0.4, '#ffca48');
      hearthG.addColorStop(0.75, '#e86820');
      hearthG.addColorStop(1, '#6e211c');
      c.fillStyle = hearthG;
      c.beginPath();
      c.moveTo(19, 3);
      c.lineTo(19, -8);
      c.arc(25.5, -8, 6.5, Math.PI, 0);
      c.lineTo(32, 3);
      c.closePath();
      c.fill();
      c.stroke();

      // Snowdrifts & tiny ice-crystal glints hugging the igloo!
      c.fillStyle = '#f2faff';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.ellipse(-25, 3, 10, 4.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      drawSparkleStar(c, -15, -31, 3.8, '#ffffff');
      drawSparkleStar(c, 5, -34, 2.8, '#e0f9ff');

      c.restore();
      break;
    }

    case 'alpine_lodge': {
      // Cozy Swiss-style two-story timber & stone ski chalet with snow-laden gable roof, balcony, logs & smoking chimney!
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 43 * s, 13.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Tall alpine cobblestone hearth chimney rising behind right gable slope!
      const chimG = c.createLinearGradient(14, -84, 28, -50);
      chimG.addColorStop(0, '#dcd4c8');
      chimG.addColorStop(0.6, '#aba39c');
      chimG.addColorStop(1, '#756e70');
      c.fillStyle = chimG;
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.roundRect(14, -82, 13, 32, 2);
      c.fill();
      c.stroke();
      // Snowy chimney cap rim
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.roundRect(11.5, -85, 18, 5.5, 2.5);
      c.fill();
      c.stroke();

      // Ground-floor alpine stone foundation story
      const baseG = c.createLinearGradient(-34, -24, 34, 3);
      baseG.addColorStop(0, '#e6dfd4');
      baseG.addColorStop(0.55, '#bdb5ab');
      baseG.addColorStop(1, '#877f80');
      c.fillStyle = baseG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(-34, -24, 68, 27, 3);
      c.fill();
      c.stroke();

      // Stone masonry joint accents on lower story
      c.strokeStyle = 'rgba(43, 22, 62, 0.30)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-33, -12);
      c.lineTo(33, -12);
      for (const sx of [-20, 14, 24]) {
        c.moveTo(sx, -24);
        c.lineTo(sx, -12);
      }
      c.stroke();

      // Stacked firewood log pile tucked neatly against left lower stone wall!
      c.fillStyle = '#633519';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(-38, -11, 14, 13, 2);
      c.fill();
      c.stroke();
      for (const [lx, ly] of [
        [-34.5, -1.5],
        [-30.5, -1.5],
        [-26.5, -1.5],
        [-32.5, -5.2],
        [-28.5, -5.2],
        [-30.5, -8.5],
      ]) {
        c.fillStyle = '#e8b674';
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(lx, ly, 2.1, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Cozy arched wooden chalet front door + leaning colorful alpine skis!
      c.fillStyle = '#733e1e';
      c.strokeStyle = INK;
      c.lineWidth = 2.1;
      c.beginPath();
      c.moveTo(-7.5, 3);
      c.lineTo(-7.5, -13);
      c.arc(0, -13, 7.5, Math.PI, 0);
      c.lineTo(7.5, 3);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ffcf56';
      c.beginPath();
      c.arc(3.8, -6.5, 1.5, 0, Math.PI * 2);
      c.fill();

      // Pair of miniature alpine skis leaning beside doorway
      c.strokeStyle = INK;
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(13, 3);
      c.lineTo(10, -17);
      c.moveTo(17, 3);
      c.lineTo(14, -17);
      c.stroke();
      c.strokeStyle = '#ff5268';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(13, 3);
      c.lineTo(10, -17);
      c.stroke();
      c.strokeStyle = '#48b8ff';
      c.beginPath();
      c.moveTo(17, 3);
      c.lineTo(14, -17);
      c.stroke();

      // Warm glowing ground-floor right window
      const gWin = c.createRadialGradient(24, -12, 1, 24, -12, 8);
      gWin.addColorStop(0, '#fff9c4');
      gWin.addColorStop(0.65, '#ffcb4d');
      gWin.addColorStop(1, '#d97e20');
      c.fillStyle = gWin;
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.fillRect(19, -18, 10, 11);
      c.strokeRect(19, -18, 10, 11);

      // Second-story cantilevered honey-cedar timber chalet wall
      const upG = c.createLinearGradient(-36, -54, 36, -24);
      upG.addColorStop(0, '#d99852');
      upG.addColorStop(0.55, '#ad6a32');
      upG.addColorStop(1, '#75411c');
      c.fillStyle = upG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-36, -24);
      c.lineTo(-36, -46);
      c.lineTo(0, -76);
      c.lineTo(36, -46);
      c.lineTo(36, -24);
      c.closePath();
      c.fill();
      c.stroke();

      // Horizontal Swiss timber plank lines on upper facade
      c.strokeStyle = 'rgba(43, 22, 62, 0.28)';
      c.lineWidth = 1.2;
      for (const py of [-42, -35, -29]) {
        c.beginPath();
        c.moveTo(-35, py);
        c.lineTo(35, py);
        c.stroke();
      }

      // Twin glowing second-story chalet windows + attic gable window!
      for (const [wx, wy, ww, wh] of [
        [-21, -43, 12, 13],
        [9, -43, 12, 13],
        [-5, -62, 10, 10],
      ]) {
        const wg = c.createRadialGradient(wx + ww * 0.5, wy + wh * 0.5, 1, wx + ww * 0.5, wy + wh * 0.5, 10);
        wg.addColorStop(0, '#fffce0');
        wg.addColorStop(0.6, '#ffcf54');
        wg.addColorStop(1, '#de8222');
        c.fillStyle = wg;
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.roundRect(wx, wy, ww, wh, 2);
        c.fill();
        c.stroke();
        // Window cross mullions
        c.beginPath();
        c.moveTo(wx + ww * 0.5, wy);
        c.lineTo(wx + ww * 0.5, wy + wh);
        c.moveTo(wx, wy + wh * 0.5);
        c.lineTo(wx + ww, wy + wh * 0.5);
        c.stroke();
      }

      // Carved Swiss wooden second-story balcony deck & decorative scalloped picket railing!
      c.fillStyle = '#854c24';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(-39, -27, 78, 5.2, 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#c48140';
      c.beginPath();
      c.roundRect(-37, -34, 74, 3.0, 1.2);
      c.fill();
      c.stroke();
      c.lineWidth = 1.7;
      for (let rx = -34; rx <= 34; rx += 8.5) {
        c.beginPath();
        c.moveTo(rx, -31);
        c.lineTo(rx, -27);
        c.stroke();
      }
      // Fresh snow sitting along the balcony handrail
      c.fillStyle = '#ffffff';
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.beginPath();
      c.roundRect(-36, -36.5, 72, 3.2, 1.6);
      c.fill();
      c.stroke();

      // Steep wide Swiss A-frame roof buried in plush overhanging white snow pillows!
      // Dark timber under-eaves showing beneath snow blanket
      c.fillStyle = '#633519';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-45, -40);
      c.lineTo(0, -78);
      c.lineTo(45, -40);
      c.lineTo(40, -37);
      c.lineTo(0, -71);
      c.lineTo(-40, -37);
      c.closePath();
      c.fill();
      c.stroke();

      // Thick plush scalloped snow roof blanket!
      const snowRoofG = c.createLinearGradient(-46, -82, 46, -38);
      snowRoofG.addColorStop(0, '#ffffff');
      snowRoofG.addColorStop(0.65, '#ebf6ff');
      snowRoofG.addColorStop(1, '#c0dcf7');
      c.fillStyle = snowRoofG;
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-46, -42);
      c.lineTo(0, -83);
      c.lineTo(46, -42);
      c.quadraticCurveTo(36, -34, 26, -44);
      c.quadraticCurveTo(13, -53, 0, -68);
      c.quadraticCurveTo(-13, -53, -26, -44);
      c.quadraticCurveTo(-36, -34, -46, -42);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny pale-aqua icicles dangling from chalet roof eaves
      c.fillStyle = '#ccf2ff';
      c.strokeStyle = INK;
      c.lineWidth = 1.1;
      for (const [ix, iy] of [
        [-41, -39],
        [-34, -38],
        [34, -38],
        [41, -39],
      ]) {
        c.beginPath();
        c.moveTo(ix - 2, iy);
        c.lineTo(ix, iy + 6.5);
        c.lineTo(ix + 2, iy);
        c.closePath();
        c.fill();
        c.stroke();
      }

      c.restore();

      if (anchorsOut) {
        anchorsOut.chimneys.push({
          x: x + (flip ? -20.5 : 20.5) * s,
          y: y - 85 * s,
          regionStage,
        });
      }
      break;
    }

    case 'pumpkin_patch': {
      // Lush autumn garden bed with 4 varied plump orange/golden pumpkins, curling vines, wooden signpost & harvest lantern!
      const s = scale * 1.04;
      c.save();
      c.scale(flip ? -s : s, s);

      // Rich tilled dark-earth garden bed bordered by tiny autumn stones
      const soilG = c.createRadialGradient(-4, 0, 4, 0, 2, 34);
      soilG.addColorStop(0, '#8f5938');
      soilG.addColorStop(0.7, '#6b3e26');
      soilG.addColorStop(1, '#4c2a1c');
      c.fillStyle = soilG;
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, 2, 33, 14.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Cozy warm glowing radial aura from the harvest lantern spilling across the pumpkins! (ZERO shadowBlur!)
      const lantX = -13;
      const lantY = -20;
      const haloG = c.createRadialGradient(lantX, lantY, 1.5, lantX, lantY, 24);
      haloG.addColorStop(0, 'rgba(255, 250, 184, 0.92)');
      haloG.addColorStop(0.45, 'rgba(255, 198, 66, 0.38)');
      haloG.addColorStop(1, 'rgba(255, 178, 42, 0)');
      c.fillStyle = haloG;
      c.beginPath();
      c.arc(lantX, lantY, 24, 0, Math.PI * 2);
      c.fill();

      // Twining emerald-olive pumpkin vines & broad garden leaves weaving across the soil
      c.strokeStyle = '#3b8c42';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-24, 2);
      c.bezierCurveTo(-12, -8, 6, 9, 25, -1);
      c.moveTo(-6, -4);
      c.quadraticCurveTo(4, -12, 16, -6);
      c.stroke();

      for (const [lx, ly, rot] of [
        [-21, 5, -0.3],
        [-2, -7, 0.2],
        [15, -7, -0.25],
        [24, 4, 0.35],
        [6, 9, 0.15],
      ]) {
        c.fillStyle = '#52ad4a';
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.beginPath();
        c.ellipse(lx, ly, 5.8, 3.2, rot, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Helper to draw a sculpted ribbed storybook pumpkin!
      const drawPumpkin = (
        px: number,
        py: number,
        rx: number,
        ry: number,
        cHi: string,
        cMid: string,
        cLo: string,
      ) => {
        const pg = c.createRadialGradient(px - rx * 0.3, py - ry * 0.35, 1.5, px, py, rx * 1.25);
        pg.addColorStop(0, cHi);
        pg.addColorStop(0.55, cMid);
        pg.addColorStop(1, cLo);
        c.fillStyle = pg;
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        // Side lobes + center rib for authentic plump pumpkin silhouette
        c.beginPath();
        c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(43, 22, 62, 0.42)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.ellipse(px, py, rx * 0.48, ry * 0.96, 0, 0, Math.PI * 2);
        c.stroke();
        // Curly green-brown pumpkin stem
        c.strokeStyle = INK;
        c.lineWidth = 3.0;
        c.beginPath();
        c.moveTo(px, py - ry + 1);
        c.quadraticCurveTo(px + 1, py - ry - 4.5, px + 4, py - ry - 4);
        c.stroke();
        c.strokeStyle = '#5ca844';
        c.lineWidth = 1.4;
        c.stroke();
      };

      // 4 Varied plump pumpkins across the garden bed!
      // 1. Rear tall heirloom squash-orange pumpkin
      drawPumpkin(10, -4, 8.2, 9.2, '#ffb554', '#eb7626', '#9e3e12');
      // 2. Right plump golden-butter pumpkin
      drawPumpkin(20, 2, 9.5, 7.6, '#fff08a', '#f2b830', '#b56e14');
      // 3. Center hero big bright tangerine pumpkin
      drawPumpkin(-1, 3, 12.2, 9.8, '#ffa84c', '#f0661f', '#a63410');
      // 4. Front-left cute baby cream-apricot pumpkin
      drawPumpkin(-17, 5, 6.8, 5.5, '#fff5d4', '#f2c88c', '#ba8048');

      // Cute rustic wooden garden signpost on the left with hanging brass harvest lantern!
      c.fillStyle = '#854e26';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(-25, -31, 4.4, 33, 1.5);
      c.fill();
      c.stroke();

      // Tilted wooden garden sign plank + hanging lantern arm
      c.save();
      c.translate(-22.8, -26);
      c.rotate(-0.08);
      c.fillStyle = '#e0aa68';
      c.beginPath();
      c.roundRect(-9, -4.5, 22, 8.2, 2);
      c.fill();
      c.stroke();
      // Tiny scribbled wood-grain line on signpost
      c.strokeStyle = 'rgba(43, 22, 62, 0.5)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-5, -0.5);
      c.lineTo(8, -0.5);
      c.stroke();
      c.restore();

      // Warm glowing harvest lantern hooked cleanly beneath signpost arm!
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(lantX, -25);
      c.lineTo(lantX, lantY - 3.5);
      c.stroke();

      c.fillStyle = '#fff5a6';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(lantX - 3.4, lantY - 3.5, 6.8, 7.5, 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#5c3c68';
      c.beginPath();
      c.moveTo(lantX - 4.8, lantY - 3.5);
      c.lineTo(lantX, lantY - 7.5);
      c.lineTo(lantX + 4.8, lantY - 3.5);
      c.closePath();
      c.fill();
      c.stroke();

      c.restore();
      break;
    }

    case 'maple_gazebo': {
      // Graceful octagonal crimson-and-gold autumn tea pavilion with curved pagoda eaves, hanging lantern & maple leaves!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 4, 38 * s, 13 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Raised octagonal warm-stone stepped pavilion plinth
      c.fillStyle = '#9c8672';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(0, 5.5, 34, 12.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      const plinthG = c.createRadialGradient(-8, -1, 4, 0, 1, 34);
      plinthG.addColorStop(0, '#fff7e6');
      plinthG.addColorStop(0.65, '#e8d2b0');
      plinthG.addColorStop(1, '#c29f78');
      c.fillStyle = plinthG;
      c.beginPath();
      c.ellipse(0, 1, 34, 12.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Rear low carved wooden lattice balustrade railings
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.fillStyle = '#a82c3a';
      c.beginPath();
      c.roundRect(-24, -13, 48, 4.0, 1.5);
      c.fill();
      c.stroke();
      c.strokeStyle = '#7c3f22';
      c.lineWidth = 1.6;
      for (let bx = -20; bx <= 20; bx += 8) {
        c.beginPath();
        c.moveTo(bx, -9);
        c.lineTo(bx, -1);
        c.stroke();
      }

      // 4 Slender lacquered crimson-and-cedar octagonal pavilion pillars
      for (const [px, py, h] of [
        [-23, -1, 33],
        [23, -1, 33],
        [-11, 4, 37],
        [11, 4, 37],
      ]) {
        const colG = c.createLinearGradient(px - 2.5, 0, px + 2.5, 0);
        colG.addColorStop(0, '#eb545e');
        colG.addColorStop(0.55, '#b82538');
        colG.addColorStop(1, '#781426');
        c.fillStyle = colG;
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        c.roundRect(px - 2.5, py - h, 5.0, h, 1.5);
        c.fill();
        c.stroke();
      }

      // Glowing spherical warm golden-cream paper tea lantern hanging in center! (ZERO shadowBlur!)
      const lcx = 0;
      const lcy = -21;
      const haloG = c.createRadialGradient(lcx, lcy, 2, lcx, lcy, 22);
      haloG.addColorStop(0, 'rgba(255, 250, 186, 0.94)');
      haloG.addColorStop(0.5, 'rgba(255, 194, 72, 0.40)');
      haloG.addColorStop(1, 'rgba(255, 174, 48, 0)');
      c.fillStyle = haloG;
      c.beginPath();
      c.arc(lcx, lcy, 22, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, -34);
      c.lineTo(0, lcy - 6);
      c.stroke();

      c.fillStyle = '#fff5ad';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.ellipse(lcx, lcy, 5.4, 6.4, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Tiny crimson lantern tassel
      c.strokeStyle = '#e03148';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(lcx, lcy + 6.4);
      c.lineTo(lcx, lcy + 10.5);
      c.stroke();

      // Graceful sweeping curved crimson-and-gold pagoda roof eaves!
      const roofG = c.createLinearGradient(-38, -68, 38, -32);
      roofG.addColorStop(0, '#ff6866');
      roofG.addColorStop(0.5, '#cf2438');
      roofG.addColorStop(1, '#7d1226');

      // Lower sweeping pagoda eave skirt
      c.fillStyle = roofG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-40, -34);
      c.quadraticCurveTo(-20, -37, -14, -50);
      c.lineTo(14, -50);
      c.quadraticCurveTo(20, -37, 40, -34);
      c.quadraticCurveTo(22, -28, 0, -29);
      c.quadraticCurveTo(-22, -28, -40, -34);
      c.closePath();
      c.fill();
      c.stroke();

      // Upper graceful curved pagoda cupola tier
      c.beginPath();
      c.moveTo(-25, -49);
      c.quadraticCurveTo(-11, -54, 0, -68);
      c.quadraticCurveTo(11, -54, 25, -49);
      c.quadraticCurveTo(0, -45, -25, -49);
      c.closePath();
      c.fill();
      c.stroke();

      // Gilded gold curved roof ribs & finial lotus orb!
      c.strokeStyle = '#ffda66';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-36, -34);
      c.quadraticCurveTo(-18, -37, -12, -49);
      c.moveTo(36, -34);
      c.quadraticCurveTo(18, -37, 12, -49);
      c.moveTo(0, -67);
      c.lineTo(0, -31);
      c.stroke();

      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(0, -71, 3.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Scattered fallen scarlet & amber maple leaves framing the stone plinth!
      for (const [lx, ly, col, rot] of [
        [-28, 10, '#e83c44', 0.4],
        [-12, 13.5, '#ffaa38', -0.3],
        [14, 13, '#e83c44', 0.6],
        [29, 9.5, '#ffbe42', -0.5],
        [2, 14.5, '#ff6a4d', 0.1],
      ] as const) {
        c.fillStyle = col;
        c.strokeStyle = INK;
        c.lineWidth = 1.0;
        c.beginPath();
        c.ellipse(lx, ly, 4.2, 2.2, rot, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      c.restore();
      break;
    }

    case 'timber_watchtower': {
      // Tall rustic amber-wood cliff lookout tower on braced legs with observation deck, railing & golden-crimson banner!
      const s = scale * 1.02;
      drawGroundedShadow(c, 0, 2, 30 * s, 10 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Mossy cliff stone footings anchoring the 4 timber stilts
      c.fillStyle = '#aba093';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      for (const fx of [-20, -7, 7, 20]) {
        c.beginPath();
        c.roundRect(fx - 3.8, -2, 7.6, 5.2, 2);
        c.fill();
        c.stroke();
      }

      // Tall splayed amber-wood legs
      c.strokeStyle = INK;
      c.lineWidth = 5.4;
      c.lineCap = 'round';
      const traceLegs = () => {
        c.beginPath();
        c.moveTo(-20, 0);
        c.lineTo(-14, -52);
        c.moveTo(-7, 0);
        c.lineTo(-5, -52);
        c.moveTo(7, 0);
        c.lineTo(5, -52);
        c.moveTo(20, 0);
        c.lineTo(14, -52);
      };
      traceLegs();
      c.stroke();
      c.strokeStyle = '#c47c38';
      c.lineWidth = 2.6;
      traceLegs();
      c.stroke();

      // Two-tier diagonal timber X-braces & center ladder rungs!
      c.strokeStyle = INK;
      c.lineWidth = 3.5;
      const traceX = () => {
        c.beginPath();
        c.moveTo(-17, -25);
        c.lineTo(17, -25);
        c.moveTo(-19, -3);
        c.lineTo(16, -24);
        c.moveTo(19, -3);
        c.lineTo(-16, -24);
        c.moveTo(-16, -26);
        c.lineTo(14, -50);
        c.moveTo(16, -26);
        c.lineTo(-14, -50);
      };
      traceX();
      c.stroke();
      c.strokeStyle = '#d9934c';
      c.lineWidth = 1.6;
      traceX();
      c.stroke();

      // Central wooden climbing ladder
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-3.2, 0);
      c.lineTo(-3.2, -52);
      c.moveTo(3.2, 0);
      c.lineTo(3.2, -52);
      for (let ly = -5; ly >= -47; ly -= 7) {
        c.moveTo(-3.2, ly);
        c.lineTo(3.2, ly);
      }
      c.stroke();

      // Sheltered lookout cabin backdrop & warm beacon glow inside observation deck
      const deckG = c.createRadialGradient(0, -61, 2, 0, -61, 16);
      deckG.addColorStop(0, '#fff7b8');
      deckG.addColorStop(0.55, '#eb9d38');
      deckG.addColorStop(1, '#522938');
      c.fillStyle = deckG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.fillRect(-16, -70, 32, 18);
      c.strokeRect(-16, -70, 32, 18);

      // Corner lookout deck roof support posts
      c.fillStyle = '#9c5a26';
      c.fillRect(-20, -71, 4.8, 20);
      c.strokeRect(-20, -71, 4.8, 20);
      c.fillRect(15.2, -71, 4.8, 20);
      c.strokeRect(15.2, -71, 4.8, 20);

      // Elevated overhanging plank observation deck floor & wooden railing!
      c.fillStyle = '#b56d32';
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.roundRect(-24, -55, 48, 6.2, 2.5);
      c.fill();
      c.stroke();

      c.fillStyle = '#e0a058';
      c.beginPath();
      c.roundRect(-23, -63, 46, 3.0, 1.2);
      c.fill();
      c.stroke();
      c.lineWidth = 1.7;
      for (let rx = -20; rx <= 20; rx += 8) {
        c.beginPath();
        c.moveTo(rx, -60);
        c.lineTo(rx, -55);
        c.stroke();
      }

      // Tiny gleaming brass lookout spyglass mounted on the right railing!
      c.save();
      c.translate(16, -64);
      c.rotate(-0.22);
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(-2, -2.2, 11, 4.4, 1.5);
      c.fill();
      c.stroke();
      c.restore();

      // Steep pitched amber-shingle lookout roof sheltering observation deck!
      const roofG = c.createLinearGradient(-28, -87, 28, -68);
      roofG.addColorStop(0, '#f29346');
      roofG.addColorStop(0.55, '#c75626');
      roofG.addColorStop(1, '#822c16');
      c.fillStyle = roofG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-28, -68);
      c.lineTo(0, -86);
      c.lineTo(28, -68);
      c.closePath();
      c.fill();
      c.stroke();

      // Tall banner flagpole atop watchtower crest!
      if (anchorsOut) {
        drawBareFlagpole(c, 0, -86, 20);
      } else {
        drawSilkPennant(
          c,
          0,
          -86,
          20,
          23,
          9.2,
          '#ff6b6e',
          '#b81c30',
          t * 4.5 + phase,
          1,
        );
      }

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x,
          y: y - 101.2 * s,
          scale: s * 0.94,
          kind: 'flag',
          color: '#eb3d50',
          regionStage,
          phase,
        });
      }
      break;
    }

    // ------------------------------------------------------------------------
    // W4 LANDMARK KHAS LAGUNA KORAL & LAVENDER (4 PROP)
    // ------------------------------------------------------------------------

    case 'coral_gazebo': {
      // Dreamy lagoon pavilion with pearlescent scalloped seashell dome roof, mint-coral columns, mosaic base & pearl chime!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 4, 37 * s, 13 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Circular stepped turquoise mosaic lagoon plinth
      c.fillStyle = '#248c94';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(0, 5.5, 34, 12.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      const mosG = c.createRadialGradient(-8, -1, 4, 0, 1, 34);
      mosG.addColorStop(0, '#c2fff8');
      mosG.addColorStop(0.55, '#58d4d0');
      mosG.addColorStop(1, '#2ca3ab');
      c.fillStyle = mosG;
      c.beginPath();
      c.ellipse(0, 1, 34, 12.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Inlaid pearlescent mosaic ring pattern
      c.strokeStyle = 'rgba(255, 250, 245, 0.72)';
      c.lineWidth = 1.8;
      c.setLineDash([5, 4]);
      c.beginPath();
      c.ellipse(0, 1, 25, 8.8, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      // 4 Graceful carved mint-coral & ivory-pearl pavilion columns!
      for (const [px, py, h, colA, colB] of [
        [-22, -1, 34, '#ffbfa8', '#e07a7a'],
        [22, -1, 34, '#a6f2e8', '#4cb8b8'],
        [-10, 4, 37, '#fff7f2', '#d4a6b8'],
        [10, 4, 37, '#fff7f2', '#9cd4d6'],
      ] as const) {
        const colG = c.createLinearGradient(px - 3, 0, px + 3, 0);
        colG.addColorStop(0, colA);
        colG.addColorStop(1, colB);
        c.fillStyle = colG;
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        c.roundRect(px - 2.8, py - h, 5.6, h, 2);
        c.fill();
        c.stroke();
        // Column capital pearl bead
        c.fillStyle = '#fff5e0';
        c.beginPath();
        c.roundRect(px - 4.2, py - h - 2, 8.4, 3.6, 1.5);
        c.fill();
        c.stroke();
      }

      // Floating luminous iridescent pearl wind-chime dangling in center! (ZERO shadowBlur!)
      const chimeG = c.createRadialGradient(0, -18, 1.5, 0, -18, 17);
      chimeG.addColorStop(0, 'rgba(255, 252, 232, 0.88)');
      chimeG.addColorStop(0.55, 'rgba(130, 248, 244, 0.34)');
      chimeG.addColorStop(1, 'rgba(130, 248, 244, 0)');
      c.fillStyle = chimeG;
      c.beginPath();
      c.arc(0, -18, 17, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -34);
      c.lineTo(0, -25);
      c.ellipse(0, -24, 6.2, 2.2, 0, 0, Math.PI * 2);
      c.stroke();

      for (const [cx, cy, r, pc] of [
        [-4.5, -16, 2.5, '#fffcf2'],
        [0, -13, 3.2, '#ffeef7'],
        [4.5, -17, 2.5, '#c4fffb'],
      ] as const) {
        c.strokeStyle = 'rgba(255, 232, 168, 0.8)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(cx, -23);
        c.lineTo(cx, cy);
        c.stroke();
        c.fillStyle = pc;
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(cx, cy, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Pearlescent scalloped giant-seashell dome roof!
      const shellRoofG = c.createLinearGradient(-34, -68, 34, -32);
      shellRoofG.addColorStop(0, '#fff7f2');
      shellRoofG.addColorStop(0.38, '#ffc2cf');
      shellRoofG.addColorStop(0.72, '#a8ebe8');
      shellRoofG.addColorStop(1, '#68b5c9');

      const traceShellDome = () => {
        c.beginPath();
        c.moveTo(-36, -33);
        c.bezierCurveTo(-36, -54, -14, -67, 0, -68);
        c.bezierCurveTo(14, -67, 36, -54, 36, -33);
        // Scalloped seashell eave rim!
        c.quadraticCurveTo(27, -27, 18, -32);
        c.quadraticCurveTo(9, -26, 0, -31);
        c.quadraticCurveTo(-9, -26, -18, -32);
        c.quadraticCurveTo(-27, -27, -36, -33);
        c.closePath();
      };

      c.save();
      traceShellDome();
      c.fillStyle = shellRoofG;
      c.fill();
      c.clip();

      // Radial seashell flutes curving gracefully from dome crown to scalloped eaves!
      c.strokeStyle = 'rgba(43, 22, 62, 0.34)';
      c.lineWidth = 1.5;
      for (const rx of [-24, -12, 0, 12, 24]) {
        c.beginPath();
        c.moveTo(0, -68);
        c.quadraticCurveTo(rx * 1.15, -50, rx * 1.2, -30);
        c.stroke();
      }
      // Iridescent top-left pearl sheen highlight
      c.fillStyle = 'rgba(255, 255, 255, 0.45)';
      c.beginPath();
      c.ellipse(-12, -52, 9, 5, -0.4, 0, Math.PI * 2);
      c.fill();
      c.restore();

      traceShellDome();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.lineJoin = 'round';
      c.stroke();

      // Radiant golden-pearl dome spire finial
      c.fillStyle = '#fff5b8';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(0, -71, 4.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Tiny pastel coral branches sprouting beside the mosaic plinth
      c.strokeStyle = '#ff7d8a';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-31, 6);
      c.lineTo(-34, -2);
      c.moveTo(-33, 2);
      c.lineTo(-38, 0);
      c.moveTo(31, 6);
      c.lineTo(35, -1);
      c.stroke();

      c.restore();
      break;
    }

    case 'giant_seashell': {
      // Iridescent pastel coral-pink/aqua giant open scallop shell on wet lagoon sand cradling a glowing giant pearl!
      const s = scale * 1.06;
      const isAqua = variant === 1;
      c.save();
      c.scale(flip ? -s : s, s);

      // Glistening wet lagoon turquoise-sand puddle beneath the giant shell!
      c.fillStyle = 'rgba(48, 198, 206, 0.34)';
      c.beginPath();
      c.ellipse(0, 4, 34, 13, 0, 0, Math.PI * 2);
      c.fill();
      drawGroundedShadow(c, 0, 2, 28, 9.5);

      // Upper hinged open scalloped shell fan rising behind the giant pearl!
      const upperG = c.createRadialGradient(-8, -28, 4, 0, -14, 34);
      if (isAqua) {
        upperG.addColorStop(0, '#f0fffe');
        upperG.addColorStop(0.45, '#8ef0e4');
        upperG.addColorStop(0.8, '#c4a6f2');
        upperG.addColorStop(1, '#5882b8');
      } else {
        upperG.addColorStop(0, '#fff7f2');
        upperG.addColorStop(0.45, '#ffafc2');
        upperG.addColorStop(0.8, '#f0829e');
        upperG.addColorStop(1, '#8c4b85');
      }

      const traceUpperShell = () => {
        c.beginPath();
        c.moveTo(-10, -2);
        c.quadraticCurveTo(-30, -14, -29, -28);
        // 5 Scalloped fan crest lobes across upper rim!
        c.quadraticCurveTo(-22, -41, -13, -36);
        c.quadraticCurveTo(-5, -46, 2, -39);
        c.quadraticCurveTo(10, -45, 17, -36);
        c.quadraticCurveTo(26, -39, 29, -26);
        c.quadraticCurveTo(28, -12, 10, -2);
        c.closePath();
      };

      c.save();
      traceUpperShell();
      c.fillStyle = upperG;
      c.fill();
      c.clip();
      // Fluted mother-of-pearl radial ridges fanning out from hinge
      c.strokeStyle = 'rgba(43, 22, 62, 0.30)';
      c.lineWidth = 1.5;
      for (const [rx, ry] of [
        [-22, -34],
        [-11, -39],
        [0, -42],
        [12, -39],
        [22, -32],
      ]) {
        c.beginPath();
        c.moveTo(0, -4);
        c.lineTo(rx, ry);
        c.stroke();
      }
      c.restore();
      traceUpperShell();
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.stroke();

      // Lower open scalloped shell valve resting flat on wet lagoon sand!
      const lowG = c.createRadialGradient(-5, -2, 3, 0, 2, 28);
      lowG.addColorStop(0, '#fffcf5');
      lowG.addColorStop(0.6, isAqua ? '#b8f5ee' : '#ffd1dc');
      lowG.addColorStop(1, isAqua ? '#56b5be' : '#d6748e');
      c.fillStyle = lowG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-27, -2);
      c.quadraticCurveTo(-16, 11, 0, 11);
      c.quadraticCurveTo(16, 11, 27, -2);
      c.quadraticCurveTo(14, -7, 0, -7);
      c.quadraticCurveTo(-14, -7, -27, -2);
      c.closePath();
      c.fill();
      c.stroke();

      // Radiant glowing golden-white giant pearl aura! (ZERO shadowBlur!)
      const pearlX = 0;
      const pearlY = -9;
      const auraG = c.createRadialGradient(pearlX, pearlY, 3, pearlX, pearlY, 27);
      auraG.addColorStop(0, 'rgba(255, 254, 222, 0.96)');
      auraG.addColorStop(0.45, 'rgba(255, 232, 134, 0.50)');
      auraG.addColorStop(0.78, 'rgba(154, 248, 245, 0.18)');
      auraG.addColorStop(1, 'rgba(154, 248, 245, 0)');
      c.fillStyle = auraG;
      c.beginPath();
      c.arc(pearlX, pearlY, 27, 0, Math.PI * 2);
      c.fill();

      // Giant radiant lustrous golden-white pearl nestled inside the scallop!
      const pearlG = c.createRadialGradient(pearlX - 4.5, pearlY - 4.5, 1.5, pearlX, pearlY, 13.5);
      pearlG.addColorStop(0, '#ffffff');
      pearlG.addColorStop(0.45, '#fff9d6');
      pearlG.addColorStop(0.82, '#f5db96');
      pearlG.addColorStop(1, '#c998b8');
      c.fillStyle = pearlG;
      c.strokeStyle = INK;
      c.lineWidth = 2.3;
      c.beginPath();
      c.arc(pearlX, pearlY, 11.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Crisp glossy pearl specular crescent & twinkling sparkles!
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(pearlX - 4.2, pearlY - 4.5, 3.8, 2.2, -0.55, 0, Math.PI * 2);
      c.fill();
      drawSparkleStar(c, -11, -21, 4.2, '#ffffff');
      drawSparkleStar(c, 13, -18, 3.4, '#fff8c4');

      c.restore();
      break;
    }

    case 'star_observatory': {
      // Enchanting twilight lavender-stone miniature observatory tower with ribbed violet-and-brass dome, peeking telescope & crescent finial!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 2, 34 * s, 11.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Stepped circular lavender-stone observatory foundation plinth
      c.fillStyle = '#755e9c';
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(-27, -7, 54, 10, 4);
      c.fill();
      c.stroke();

      // Tapered twilight lavender-stone masonry tower shaft
      const towerG = c.createLinearGradient(-23, -52, 23, -4);
      towerG.addColorStop(0, '#e3d4f8');
      towerG.addColorStop(0.55, '#b294dc');
      towerG.addColorStop(1, '#6c4e9e');
      c.fillStyle = towerG;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-23, -4);
      c.lineTo(-19.5, -50);
      c.lineTo(19.5, -50);
      c.lineTo(23, -4);
      c.closePath();
      c.fill();
      c.stroke();

      // Subtle masonry seams
      c.strokeStyle = 'rgba(43, 22, 62, 0.24)';
      c.lineWidth = 1.2;
      for (const sy of [-38, -25, -14]) {
        c.beginPath();
        c.moveTo(-20.5, sy);
        c.lineTo(20.5, sy);
        c.stroke();
      }

      // Arched twilight timber doorway + warm glowing arched astronomy window!
      c.fillStyle = '#4c2c70';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-6.5, -4);
      c.lineTo(-6.5, -17);
      c.arc(0, -17, 6.5, Math.PI, 0);
      c.lineTo(6.5, -4);
      c.closePath();
      c.fill();
      c.stroke();

      const winG = c.createRadialGradient(0, -35, 1, 0, -35, 8);
      winG.addColorStop(0, '#fffce0');
      winG.addColorStop(0.6, '#ffcf54');
      winG.addColorStop(1, '#d98426');
      c.fillStyle = winG;
      c.beginPath();
      c.roundRect(-5.2, -41, 10.4, 12.5, [5.2, 5.2, 2, 2]);
      c.fill();
      c.stroke();

      // Projecting gilded brass astronomical cornice ring & circular observation gallery
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.roundRect(-24.5, -54, 49, 6.2, 2.5);
      c.fill();
      c.stroke();

      // Ribbed rotating royal-violet & brass hemispherical observatory dome!
      const domeG = c.createRadialGradient(-9, -70, 3, 0, -56, 28);
      domeG.addColorStop(0, '#9d6df2');
      domeG.addColorStop(0.5, '#5e32b5');
      domeG.addColorStop(1, '#2a1263');
      const traceObsDome = () => {
        c.beginPath();
        c.arc(0, -53, 23.5, Math.PI, 0);
        c.closePath();
      };
      c.save();
      traceObsDome();
      c.fillStyle = domeG;
      c.fill();
      c.clip();

      // Curved gilded brass meridian dome ribs
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 1.9;
      for (const rx of [-12, 0, 12]) {
        c.beginPath();
        c.moveTo(rx * 1.4, -53);
        c.quadraticCurveTo(rx * 1.1, -68, 0, -76.5);
        c.stroke();
      }
      c.restore();

      traceObsDome();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.stroke();

      // Golden-rimmed open viewing slit on left side of rotating dome!
      c.fillStyle = '#1b0d38';
      c.strokeStyle = '#ffcf56';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-15.5, -55);
      c.quadraticCurveTo(-13.5, -69, -4, -74.5);
      c.lineTo(1, -72.5);
      c.quadraticCurveTo(-6.5, -66, -7.5, -55);
      c.closePath();
      c.fill();
      c.stroke();

      // Peeking gleaming brass refractor telescope tube with cyan star-lens!
      c.save();
      c.translate(-10, -64);
      c.rotate(-0.56);
      c.fillStyle = '#ffd25a';
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(-20, -3.8, 22, 7.6, 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffe996';
      c.beginPath();
      c.roundRect(-24, -5.2, 5.5, 10.4, 1.8);
      c.fill();
      c.stroke();
      c.fillStyle = '#8ef5ff';
      c.beginPath();
      c.ellipse(-24, 0, 1.8, 4.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      // Gleaming sculpted golden crescent-moon roof finial crowning the dome apex!
      c.strokeStyle = INK;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(0, -76.5);
      c.lineTo(0, -84);
      c.stroke();

      c.fillStyle = '#ffe570';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(0, -88, 6.2, 0.35 * Math.PI, 1.75 * Math.PI);
      c.arc(2.8, -88.5, 4.8, 1.55 * Math.PI, 0.52 * Math.PI, true);
      c.closePath();
      c.fill();
      c.stroke();

      drawSparkleStar(c, 15, -82, 3.6, '#fff8c4');
      drawSparkleStar(c, -22, -78, 3.0, '#d8f8ff');

      c.restore();
      break;
    }

    case 'lavender_lantern': {
      // Graceful curved wrought-iron twilight storybook streetlamp with glowing amethyst-gold lantern orb & crisp radial halo!
      const s = scale * 1.04;
      const isAmethyst = variant === 1;
      drawGroundedShadow(c, 0, 1, 13 * s, 4.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Soft warm pool of twilight glow cast onto the ground beneath the lantern! (ZERO shadowBlur!)
      const groundGlow = c.createRadialGradient(8, 2, 1.5, 8, 2, 18);
      groundGlow.addColorStop(0, isAmethyst ? 'rgba(226, 172, 255, 0.44)' : 'rgba(255, 224, 126, 0.44)');
      groundGlow.addColorStop(1, 'rgba(226, 172, 255, 0)');
      c.fillStyle = groundGlow;
      c.beginPath();
      c.ellipse(8, 2, 18, 7.5, 0, 0, Math.PI * 2);
      c.fill();

      // Ornate dark-indigo wrought-iron stepped pedestal base
      c.fillStyle = '#3d2859';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-7.5, 2);
      c.lineTo(-4.8, -9);
      c.lineTo(4.8, -9);
      c.lineTo(7.5, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Graceful curved shepherd's-crook wrought-iron lamp post & decorative scroll filigree!
      c.strokeStyle = INK;
      c.lineWidth = 4.2;
      c.lineCap = 'round';
      const tracePost = () => {
        c.beginPath();
        c.moveTo(0, -9);
        c.lineTo(0, -52);
        c.bezierCurveTo(0, -64, 15, -64, 15, -52);
      };
      tracePost();
      c.stroke();
      c.strokeStyle = '#62488a';
      c.lineWidth = 1.8;
      tracePost();
      c.stroke();

      // Filigree iron scroll bracket beneath curve
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, -44);
      c.quadraticCurveTo(9, -46, 9, -53);
      c.stroke();

      // Soft layered crisp radial twilight halo radiating around the suspended lantern orb! (ZERO shadowBlur!)
      const ox = 15;
      const oy = -42;
      const haloG = c.createRadialGradient(ox, oy, 2, ox, oy, 26);
      if (isAmethyst) {
        haloG.addColorStop(0, 'rgba(255, 246, 255, 0.96)');
        haloG.addColorStop(0.35, 'rgba(218, 148, 255, 0.56)');
        haloG.addColorStop(0.7, 'rgba(154, 92, 238, 0.20)');
        haloG.addColorStop(1, 'rgba(154, 92, 238, 0)');
      } else {
        haloG.addColorStop(0, 'rgba(255, 252, 206, 0.96)');
        haloG.addColorStop(0.35, 'rgba(255, 208, 92, 0.54)');
        haloG.addColorStop(0.7, 'rgba(210, 138, 242, 0.20)');
        haloG.addColorStop(1, 'rgba(210, 138, 242, 0)');
      }
      c.fillStyle = haloG;
      c.beginPath();
      c.arc(ox, oy, 26, 0, Math.PI * 2);
      c.fill();

      // Hanging brass chain + wrought-iron cap + glowing faceted amethyst-gold lantern orb!
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(ox, -52);
      c.lineTo(ox, oy - 6);
      c.stroke();

      const orbG = c.createRadialGradient(ox - 1.5, oy - 1.5, 1, ox, oy, 7.5);
      orbG.addColorStop(0, '#ffffff');
      orbG.addColorStop(0.5, isAmethyst ? '#e6b8ff' : '#fff099');
      orbG.addColorStop(1, isAmethyst ? '#9b52e8' : '#e8962e');
      c.fillStyle = orbG;
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(ox, oy, 6.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Iron lantern crown cap & pointed bottom finial
      c.fillStyle = '#472e6b';
      c.beginPath();
      c.moveTo(ox - 5.8, oy - 4.8);
      c.lineTo(ox, oy - 9.5);
      c.lineTo(ox + 5.8, oy - 4.8);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(ox - 2.4, oy + 5.8);
      c.lineTo(ox, oy + 9.5);
      c.lineTo(ox + 2.4, oy + 5.8);
      c.closePath();
      c.fill();
      c.stroke();

      // Tiny lavender blossom sprigs nestled around the wrought-iron base + twilight sparkle motes!
      c.fillStyle = '#c48aff';
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(-7, 1, 2.5, 0, Math.PI * 2);
      c.arc(6.5, 1.5, 2.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      drawSparkleStar(c, ox + 11, oy - 9, 3.0, '#fff9d6');
      drawSparkleStar(c, ox - 10, oy + 7, 2.4, '#f2d4ff');

      c.restore();
      break;
    }

    // ------------------------------------------------------------------------
    // W5 LANDMARK KHAS PUNCAK AMETIS (2 PROP)
    // ------------------------------------------------------------------------

    case 'amethyst_spire': {
      // Towering dramatic multifaceted translucent-style crystalline amethyst cathedral spire cluster with gilded rune base & floating shards!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 3, 36 * s, 12.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Luminous violet-orchid ambient crystal glow behind the cathedral cluster! (ZERO shadowBlur!)
      const auraG = c.createRadialGradient(0, -44, 6, 0, -44, 52);
      auraG.addColorStop(0, 'rgba(222, 152, 255, 0.56)');
      auraG.addColorStop(0.5, 'rgba(148, 72, 238, 0.24)');
      auraG.addColorStop(1, 'rgba(148, 72, 238, 0)');
      c.fillStyle = auraG;
      c.beginPath();
      c.arc(0, -44, 52, 0, Math.PI * 2);
      c.fill();

      // Helper to render a dramatic multifaceted translucent-style amethyst cathedral prism crystal!
      const drawPrism = (
        ox: number,
        oy: number,
        w: number,
        h: number,
        rot: number,
        hi: string,
        mid: string,
        lo: string,
      ) => {
        c.save();
        c.translate(ox, oy);
        c.rotate(rot);

        // Main crystal body gradient
        const g = c.createLinearGradient(-w, -h, w, 0);
        g.addColorStop(0, hi);
        g.addColorStop(0.45, mid);
        g.addColorStop(1, lo);
        c.fillStyle = g;
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-w, 0);
        c.lineTo(-w * 0.82, -h * 0.72);
        c.lineTo(0, -h);
        c.lineTo(w * 0.82, -h * 0.72);
        c.lineTo(w, 0);
        c.closePath();
        c.fill();
        c.stroke();

        // Translucent-style sunlit left prism bevel plane
        c.fillStyle = 'rgba(255, 240, 255, 0.34)';
        c.beginPath();
        c.moveTo(-w * 0.82, -h * 0.72);
        c.lineTo(0, -h);
        c.lineTo(-w * 0.16, -h * 0.68);
        c.lineTo(-w * 0.34, 0);
        c.lineTo(-w, 0);
        c.closePath();
        c.fill();

        // Deep royal-indigo right prism shadow bevel plane
        c.fillStyle = 'rgba(32, 10, 74, 0.32)';
        c.beginPath();
        c.moveTo(0, -h);
        c.lineTo(w * 0.82, -h * 0.72);
        c.lineTo(w, 0);
        c.lineTo(w * 0.24, 0);
        c.lineTo(w * 0.16, -h * 0.68);
        c.closePath();
        c.fill();

        // Crisp gleaming white-orchid internal prism facet ridge lines!
        c.strokeStyle = 'rgba(255, 250, 255, 0.82)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, -h + 2);
        c.lineTo(-w * 0.16, -h * 0.68);
        c.lineTo(-w * 0.34, -2);
        c.moveTo(-w * 0.16, -h * 0.68);
        c.lineTo(w * 0.16, -h * 0.68);
        c.stroke();

        c.restore();
      };

      // Sculpted spire cluster geometry (2 dramatic cathedral arrangements!)
      if (variant === 0) {
        drawPrism(-21, -2, 10.5, 48, -0.34, '#f0ccff', '#9c52f0', '#441888');
        drawPrism(21, -2, 10.2, 44, 0.36, '#eabfff', '#8e45e6', '#3d147c');
        drawPrism(-11, -3, 12.2, 68, -0.14, '#f5d6ff', '#a85ef5', '#4b1a92');
        drawPrism(12, -3, 11.4, 62, 0.18, '#f0ccff', '#964ce8', '#431685');
        drawPrism(0, -4, 15.2, 92, 0.02, '#ffe0ff', '#b56aff', '#4d1996');
      } else {
        drawPrism(-23, -2, 9.8, 42, -0.4, '#f0ccff', '#984eed', '#421682');
        drawPrism(22, -2, 10.4, 52, 0.32, '#f4d4ff', '#a65cf2', '#49198e');
        drawPrism(-9, -4, 13.8, 86, -0.09, '#ffe0ff', '#b56aff', '#4d1996');
        drawPrism(9, -4, 13.0, 78, 0.11, '#f5d6ff', '#a254f0', '#45178a');
        drawPrism(0, -2, 11.2, 54, 0.0, '#ffd8ff', '#c47dff', '#5822a6');
      }

      // Carved dark-obsidian pedestal base encircled with gleaming gilded gold rune bands!
      const baseG = c.createLinearGradient(-28, -12, 28, 5);
      baseG.addColorStop(0, '#5a3a8c');
      baseG.addColorStop(0.55, '#371d61');
      baseG.addColorStop(1, '#1f0d3d');
      c.fillStyle = baseG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-27, 4);
      c.lineTo(-24, -10);
      c.lineTo(24, -10);
      c.lineTo(27, 4);
      c.closePath();
      c.fill();
      c.stroke();

      // Gilded gold rune band collar + glowing engraved sigil ticks!
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      c.beginPath();
      c.roundRect(-25.5, -12, 51, 5.2, 2);
      c.fill();
      c.stroke();

      c.strokeStyle = '#ffdf78';
      c.lineWidth = 1.6;
      for (const rx of [-15, -5, 5, 15]) {
        c.beginPath();
        c.moveTo(rx, -4.5);
        c.lineTo(rx - 2.2, -1);
        c.lineTo(rx, 2.2);
        c.lineTo(rx + 2.2, -1);
        c.closePath();
        c.stroke();
      }

      // Floating crystalline amethyst shards levitating around the cathedral apex!
      for (const [fx, fy, fw, fh, rot] of [
        [-22, -68, 4.2, 13, -0.35],
        [23, -64, 3.8, 12, 0.4],
        [15, -84, 3.2, 10, 0.22],
      ]) {
        c.save();
        c.translate(fx, fy);
        c.rotate(rot);
        c.fillStyle = '#e8b8ff';
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, -fh * 0.55);
        c.lineTo(fw, 0);
        c.lineTo(0, fh * 0.55);
        c.lineTo(-fw, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }

      drawSparkleStar(c, -2, -88, 5.0, '#ffffff');
      drawSparkleStar(c, 18, -74, 3.6, '#ffe899');
      drawSparkleStar(c, -18, -56, 3.2, '#f5d4ff');

      c.restore();
      break;
    }

    case 'celestial_orrery': {
      // Ornate royal indigo-and-brass miniature mechanical planetary orrery plinth with concentric gilded rings & glowing sun/moon spheres!
      const s = scale * 1.04;
      drawGroundedShadow(c, 0, 3, 30 * s, 10.5 * s);
      c.save();
      c.scale(flip ? -s : s, s);

      // Stepped royal indigo marble & gilded-brass architectural plinth
      const plinthG = c.createLinearGradient(-25, -24, 25, 4);
      plinthG.addColorStop(0, '#6a46a8');
      plinthG.addColorStop(0.55, '#3e2073');
      plinthG.addColorStop(1, '#200e47');
      c.fillStyle = plinthG;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(-25, -7, 50, 10, 3.5);
      c.fill();
      c.stroke();

      c.beginPath();
      c.moveTo(-18, -7);
      c.lineTo(-15, -25);
      c.lineTo(15, -25);
      c.lineTo(18, -7);
      c.closePath();
      c.fill();
      c.stroke();

      // Gilded brass plinth molding, decorative celestial star inlay & exposed mechanical gear collar!
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(-19, -28.5, 38, 4.8, 2);
      c.fill();
      c.stroke();

      // Tiny mechanical brass gear teeth peeking beneath the plinth collar
      c.fillStyle = '#e8a228';
      for (let gx = -13; gx <= 13; gx += 6.5) {
        c.fillRect(gx - 1.8, -23.7, 3.6, 2.8);
      }

      drawSparkleStar(c, 0, -15.5, 4.6, '#ffe57a');

      // Central brass astronomical spindle supporting the armillary mechanism
      c.fillStyle = '#f5be3d';
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.roundRect(-2.6, -49, 5.2, 21.5, 1.5);
      c.fill();
      c.stroke();

      // Radiant warm golden Sun & celestial armillary aura! (ZERO shadowBlur!)
      const cx = 0;
      const cy = -49;
      const sunHalo = c.createRadialGradient(cx, cy, 3, cx, cy, 32);
      sunHalo.addColorStop(0, 'rgba(255, 252, 200, 0.92)');
      sunHalo.addColorStop(0.4, 'rgba(255, 208, 86, 0.42)');
      sunHalo.addColorStop(0.75, 'rgba(176, 114, 255, 0.16)');
      sunHalo.addColorStop(1, 'rgba(176, 114, 255, 0)');
      c.fillStyle = sunHalo;
      c.beginPath();
      c.arc(cx, cy, 32, 0, Math.PI * 2);
      c.fill();

      // 3 Concentric intersecting gilded-brass planetary armillary rings!
      const drawBrassRing = (rx: number, ry: number, rot: number, width: number) => {
        c.save();
        c.translate(cx, cy);
        c.rotate(rot);
        c.strokeStyle = INK;
        c.lineWidth = width + 2.2;
        c.beginPath();
        c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = '#ffda66';
        c.lineWidth = width;
        c.stroke();
        c.restore();
      };

      // Outer vertical meridian brass ring
      drawBrassRing(25, 25, 0, 2.4);
      // Tilted equatorial brass orbit ring
      drawBrassRing(27, 10.5, -0.34, 2.2);
      // Inner counter-tilted ecliptic brass ring
      drawBrassRing(17, 7.5, 0.48, 1.9);

      // Glowing golden central Sun sphere!
      const sunG = c.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, 9.5);
      sunG.addColorStop(0, '#ffffff');
      sunG.addColorStop(0.45, '#fff08a');
      sunG.addColorStop(0.85, '#f29e24');
      sunG.addColorStop(1, '#b85414');
      c.fillStyle = sunG;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(cx, cy, 8.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Orbiting miniature celestial spheres mounted cleanly along the brass rings!
      // 1. Glowing pearl-silver Moon sphere (upper-left)
      c.fillStyle = '#f2f7ff';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(-18, -58, 4.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // 2. Turquoise jewel planet (lower-right)
      c.fillStyle = '#52e8e0';
      c.beginPath();
      c.arc(21, -43, 4.0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // 3. Miniature ringed amethyst Saturn (upper-right)
      c.save();
      c.translate(14, -66);
      c.rotate(-0.32);
      c.fillStyle = '#c47dff';
      c.beginPath();
      c.arc(0, 0, 3.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#ffe57a';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 0, 7.4, 2.0, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // Brass apex finial star atop outer meridian ring!
      drawSparkleStar(c, 0, -76, 4.6, '#fff7b8');

      c.restore();

      if (anchorsOut) {
        anchorsOut.sways.push({
          x,
          y: y - 49 * s,
          scale: s * 0.78,
          kind: 'tree',
          color: variant === 0 ? '#ffe885' : '#ddb8ff',
          regionStage,
          phase,
        });
      }
      break;
    }

    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }

  c.restore();
}
