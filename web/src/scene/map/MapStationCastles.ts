/**
 * 11 Bespoke Miniature Villain Castles, Spotlight Alcoves & Themed Nameplates
 * · "Dedot: Derail the Error" (Benua Ludoria)
 *
 * Pure procedural Canvas2D vector storybook art:
 *  - Crisp `#2b163e` (`INK`) outlines & volumetric gradients
 *  - ZERO `shadowBlur`, ZERO `ctx.filter` (locked 60 FPS!)
 *  - Every castle frames its Chibi Guardian with iconic thematic architecture
 *    AND paints a soft glowing radial spotlight directly behind the Chibi
 *    (`cy = -36` normal / `-54` boss) so every villain pops with 100% visibility.
 *  - ZERO plain white pill nameplates: all 11 villains own a unique sculpted
 *    plaque silhouette, palette, border trim, and miniature left vector emblem.
 */

const INK = '#2b163e';

export type StationCastleStatus = 'selectable' | 'cleared' | 'skipped' | 'locked';

// ============================================================================
// SHARED PROCEDURAL VECTOR HELPERS (ZERO shadowBlur, ZERO ctx.filter)
// ============================================================================

function drawStarPoly(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  rot = -Math.PI * 0.5,
): void {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function drawSparkle4(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke?: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
  c.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
  c.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
  c.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
  c.closePath();
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 1.0;
    c.stroke();
  }
  c.restore();
}

function drawGearWheel(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  rot: number,
  fill: string,
  hubFill: string,
): void {
  const innerR = outerR * 0.74;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.9;
  c.lineJoin = 'round';
  c.stroke();

  c.fillStyle = hubFill;
  c.beginPath();
  c.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#fff8d4';
  c.beginPath();
  c.arc(-outerR * 0.1, -outerR * 0.1, Math.max(1.2, outerR * 0.12), 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawMiniMapleLeaf(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  fill: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, 8.5);
  c.lineTo(0, 4.2);
  c.lineTo(-6.5, 3.6);
  c.lineTo(-3.8, -0.5);
  c.lineTo(-7.2, -3.5);
  c.lineTo(-2.6, -3.5);
  c.lineTo(0, -9.5);
  c.lineTo(2.6, -3.5);
  c.lineTo(7.2, -3.5);
  c.lineTo(3.8, -0.5);
  c.lineTo(6.5, 3.6);
  c.lineTo(0, 4.2);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function drawOnionDome(
  c: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  stripeColor: string,
): void {
  c.save();
  c.translate(cx, baseY);

  // Spire tip & finial bead
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(0, -h);
  c.lineTo(0, -h - 8);
  c.stroke();
  c.fillStyle = '#ffdf5c';
  c.beginPath();
  c.arc(0, -h - 7.5, 2.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Onion dome body
  const g = c.createLinearGradient(-w, -h * 0.5, w, -h * 0.5);
  g.addColorStop(0, c1);
  g.addColorStop(0.55, c2);
  g.addColorStop(1, c1);
  c.fillStyle = g;
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-w * 0.62, 0);
  c.bezierCurveTo(-w * 1.15, -h * 0.34, -w * 0.65, -h * 0.72, 0, -h);
  c.bezierCurveTo(w * 0.65, -h * 0.72, w * 1.15, -h * 0.34, w * 0.62, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Decorative folk-art swirl ribs
  c.strokeStyle = stripeColor;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-w * 0.35, -1);
  c.quadraticCurveTo(-w * 0.45, -h * 0.45, 0, -h + 2);
  c.moveTo(w * 0.35, -1);
  c.quadraticCurveTo(w * 0.45, -h * 0.45, 0, -h + 2);
  c.stroke();

  // Gold collar ring at dome base
  c.fillStyle = '#ffd454';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-w * 0.72, -2.5, w * 1.44, 4.5, 2);
  c.fill();
  c.stroke();
  c.restore();
}

/**
 * CRITICAL SPOTLIGHT RULE:
 * Soft luminous radial spotlight halo painted directly behind the Chibi Guardian
 * so the villain ALWAYS pops with 100% visibility against any castle backdrop!
 */
function drawChibiSpotlight(
  c: CanvasRenderingContext2D,
  cy: number,
  radius: number,
  tintMid: string,
  tintOuter: string,
  status: StationCastleStatus,
  t: number,
): void {
  const pulse =
    status === 'selectable'
      ? 0.94 + 0.08 * Math.sin(t * 3.8)
      : status === 'cleared'
        ? 0.92 + 0.04 * Math.sin(t * 2.2)
        : 0.78;
  const r = radius * pulse;

  c.save();
  const sg = c.createRadialGradient(0, cy, r * 0.08, 0, cy, r);
  sg.addColorStop(0, status === 'skipped' ? 'rgba(255, 250, 236, 0.78)' : 'rgba(255, 255, 244, 0.96)');
  sg.addColorStop(0.46, tintMid);
  sg.addColorStop(0.78, tintOuter);
  sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = sg;
  c.beginPath();
  c.arc(0, cy, r, 0, Math.PI * 2);
  c.fill();

  // Subtle upward stage-rim illumination crescent behind the villain's boots
  const rimG = c.createRadialGradient(0, cy + radius * 0.56, 2, 0, cy + radius * 0.56, radius * 0.72);
  rimG.addColorStop(0, 'rgba(255, 252, 224, 0.62)');
  rimG.addColorStop(1, 'rgba(255, 252, 224, 0)');
  c.fillStyle = rimG;
  c.beginPath();
  c.ellipse(0, cy + radius * 0.56, radius * 0.74, radius * 0.28, 0, 0, Math.PI * 2);
  c.fill();

  // Subtle emerald victory glint when cleared
  if (status === 'cleared') {
    const cg = c.createRadialGradient(0, cy, r * 0.35, 0, cy, r * 1.06);
    cg.addColorStop(0, 'rgba(84, 255, 162, 0)');
    cg.addColorStop(0.72, 'rgba(84, 255, 162, 0.22)');
    cg.addColorStop(1, 'rgba(84, 255, 162, 0)');
    c.fillStyle = cg;
    c.beginPath();
    c.arc(0, cy, r * 1.06, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

// ============================================================================
// 11 BESPOKE VILLAIN CASTLE BACKDROPS (DRAWN BEHIND EACH CHIBI GUARDIAN)
// ============================================================================

/** 1. Ironbark Vex: Depot Terowongan Kayu & Menara Cerobong */
function drawCastleIronbarkVex(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Twin wooden semaphore signal posts on left & right shoulders
  for (const side of [-1, 1] as const) {
    const px = side * 43;
    const armTilt = side * (0.28 + Math.sin(t * 2.3 + (side > 0 ? 1.4 : 0)) * 0.22);

    c.fillStyle = '#8b542b';
    c.strokeStyle = INK;
    c.lineWidth = 2.0;
    c.fillRect(px - 2.4, -76, 4.8, 66);
    c.strokeRect(px - 2.4, -76, 4.8, 66);

    // Finial ball on post
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.arc(px, -78, 3.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Gently bobbing red-and-white striped semaphore blade
    c.save();
    c.translate(px, -67);
    c.rotate(armTilt);
    c.fillStyle = '#e03e36';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.roundRect(side > 0 ? -1 : -16, -3.5, 17, 7, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff9e8';
    c.fillRect(side > 0 ? 5 : -11, -2.5, 4.5, 5);
    c.restore();
  }

  // Miniature smoking iron chimney stack on roof ridge (back-right)
  const chimX = 21;
  const chimTopY = -98;
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.55 + i * 0.33) % 1);
    const sx = chimX + Math.sin(u * 4 + i) * 4 + u * 8;
    const sy = chimTopY - 4 - u * 18;
    const sr = 3.2 + u * 4.5;
    c.save();
    c.globalAlpha *= (1 - u) * 0.72;
    c.fillStyle = '#fff8eb';
    c.strokeStyle = INK;
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  c.fillStyle = '#4c3e5e';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.fillRect(chimX - 5.5, chimTopY, 11, 22);
  c.strokeRect(chimX - 5.5, chimTopY, 11, 22);
  c.fillStyle = '#d48d2a';
  c.beginPath();
  c.roundRect(chimX - 7.5, chimTopY - 3, 15, 5, 2);
  c.fill();
  c.stroke();

  // Pitched oak-and-slate railway depot roof
  const roofG = c.createLinearGradient(0, -86, 0, -64);
  roofG.addColorStop(0, '#a83630');
  roofG.addColorStop(1, '#6e2124');
  c.fillStyle = roofG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-46, -63);
  c.lineTo(-32, -84);
  c.lineTo(32, -84);
  c.lineTo(46, -63);
  c.closePath();
  c.fill();
  c.stroke();

  // Oak ridge beam trim
  c.fillStyle = '#f2b84b';
  c.fillRect(-33, -86, 66, 4.5);
  c.strokeRect(-33, -86, 66, 4.5);

  // Crimson-brick roundhouse wall & oak timber pillars
  const brickG = c.createLinearGradient(-38, -64, 38, -4);
  brickG.addColorStop(0, '#c9493b');
  brickG.addColorStop(0.5, '#b23b32');
  brickG.addColorStop(1, '#8c2a28');
  c.fillStyle = brickG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.roundRect(-38, -64, 76, 62, [4, 4, 2, 2]);
  c.fill();
  c.stroke();

  // Crisp brick mortar accents on side piers
  c.strokeStyle = 'rgba(255, 232, 198, 0.32)';
  c.lineWidth = 1.2;
  for (const bx of [-34, 24]) {
    for (let by = -54; by <= -14; by += 10) {
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx + 10, by);
      c.stroke();
    }
  }

  // Oak timber vertical frame posts
  c.fillStyle = '#8b5228';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.fillRect(-39, -64, 7.5, 62);
  c.strokeRect(-39, -64, 7.5, 62);
  c.fillRect(31.5, -64, 7.5, 62);
  c.strokeRect(31.5, -64, 7.5, 62);

  // Recessed warm amber railway tunnel arch behind Ironbark Vex
  const archG = c.createRadialGradient(0, -34, 4, 0, -34, 32);
  archG.addColorStop(0, '#fff7dc');
  archG.addColorStop(0.62, '#ffd68c');
  archG.addColorStop(1, '#7a3a2c');
  c.fillStyle = archG;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-26, -2);
  c.lineTo(-26, -34);
  c.arc(0, -34, 26, Math.PI, 0);
  c.lineTo(26, -2);
  c.closePath();
  c.fill();
  c.stroke();

  // Radiating sandstone keystone voussoirs along the roundhouse arch
  c.fillStyle = '#f2d091';
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + ((i + 0.5) * Math.PI) / 7;
    const vx = Math.cos(a) * 28.5;
    const vy = -34 + Math.sin(a) * 28.5;
    c.save();
    c.translate(vx, vy);
    c.rotate(a + Math.PI * 0.5);
    c.fillRect(-3.6, -3.2, 7.2, 6.4);
    c.strokeRect(-3.6, -3.2, 7.2, 6.4);
    c.restore();
  }

  // Brass locomotive headlamp crest at arch apex
  c.fillStyle = '#e89d28';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.arc(0, -68, 9.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff9c4';
  c.beginPath();
  c.arc(0, -68, 5.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(-1.8, -69.8, 2.0, 0, Math.PI * 2);
  c.fill();

  drawChibiSpotlight(c, -36, 35, 'rgba(255, 224, 148, 0.72)', 'rgba(255, 174, 71, 0.28)', status, t);
}

/** 2. Jenderal Valen: Benteng Menara Gendang Kerajaan */
function drawCastleJenderalValen(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Twin crenellated crimson-and-gold toy-soldier turrets with fluttering pennants
  for (const side of [-1, 1] as const) {
    const tx = side * 35;

    // Turret tower shaft
    const twG = c.createLinearGradient(tx - 11, -78, tx + 11, -4);
    twG.addColorStop(0, '#d93649');
    twG.addColorStop(0.55, '#b8253a');
    twG.addColorStop(1, '#7d182b');
    c.fillStyle = twG;
    c.strokeStyle = INK;
    c.lineWidth = 2.3;
    c.fillRect(tx - 10.5, -74, 21, 70);
    c.strokeRect(tx - 10.5, -74, 21, 70);

    // Gold marching sash band around turret
    c.fillStyle = '#ffcf56';
    c.fillRect(tx - 10.5, -48, 21, 5.5);
    c.strokeRect(tx - 10.5, -48, 21, 5.5);

    // Tiny arched arrow slit window
    c.fillStyle = '#fff3c4';
    c.beginPath();
    c.roundRect(tx - 2.5, -36, 5, 11, [3, 3, 1, 1]);
    c.fill();
    c.stroke();

    // Crenellated gold-trimmed battlement crown
    c.fillStyle = '#f2c144';
    c.beginPath();
    c.roundRect(tx - 13, -81, 26, 8, 2);
    c.fill();
    c.stroke();

    // Conical royal crimson spire cap
    c.fillStyle = '#c92a42';
    c.beginPath();
    c.moveTo(tx - 11.5, -81);
    c.lineTo(tx, -101);
    c.lineTo(tx + 11.5, -81);
    c.closePath();
    c.fill();
    c.stroke();

    // Fluttering royal swallowtail pennant
    const wave = Math.sin(t * 4.4 + side) * 2.6;
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(tx, -101);
    c.lineTo(tx, -112);
    c.stroke();

    c.fillStyle = '#ffd75e';
    c.beginPath();
    c.moveTo(tx, -112);
    c.quadraticCurveTo(tx + side * 8, -113 + wave * 0.5, tx + side * 16, -109 + wave);
    c.lineTo(tx + side * 12, -106 + wave * 0.7);
    c.lineTo(tx + side * 16, -103 + wave);
    c.quadraticCurveTo(tx + side * 8, -105 + wave * 0.5, tx, -104);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Grand connecting marching-drum chevron arch bridge
  c.fillStyle = '#fff5db';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.fillRect(-26, -70, 52, 66);
  c.strokeRect(-26, -70, 52, 66);

  // Marching-drum crimson & gold chevron header band
  c.fillStyle = '#c92e44';
  c.fillRect(-27, -76, 54, 15);
  c.strokeRect(-27, -76, 54, 15);

  c.strokeStyle = '#ffdf66';
  c.lineWidth = 2.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-25, -62);
  for (let i = 0; i < 6; i++) {
    const x1 = -25 + i * 8.33 + 4.16;
    const x2 = -25 + (i + 1) * 8.33;
    c.lineTo(x1, -74.5);
    c.lineTo(x2, -62);
  }
  c.stroke();

  // Glowing golden inner archway
  const archG = c.createRadialGradient(0, -34, 4, 0, -34, 30);
  archG.addColorStop(0, '#fffce8');
  archG.addColorStop(0.65, '#ffe294');
  archG.addColorStop(1, '#d69938');
  c.fillStyle = archG;
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-21, -4);
  c.lineTo(-21, -35);
  c.arc(0, -35, 21, Math.PI, 0);
  c.lineTo(21, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Gleaming golden star pediment crowning the center
  c.fillStyle = '#d93248';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-22, -76);
  c.lineTo(0, -96);
  c.lineTo(22, -76);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffe052';
  c.strokeStyle = INK;
  c.lineWidth = 1.7;
  drawStarPoly(c, 0, -83.5, 5, 8.2, 3.6);
  c.fill();
  c.stroke();

  drawChibiSpotlight(c, -36, 36, 'rgba(255, 232, 150, 0.76)', 'rgba(255, 198, 72, 0.28)', status, t);
}

/** 3. Zephyrion IX: Hanggar Kincir Origami */
function drawCastleZephyrion(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Twin slender windsock masts flanking the paper hangar
  for (const side of [-1, 1] as const) {
    const mx = side * 44;
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(mx, -8);
    c.lineTo(mx, -72);
    c.stroke();

    // Fluttering red-and-white striped windsock
    const flap = Math.sin(t * 5.2 + side * 1.3) * 2.5;
    c.save();
    c.translate(mx, -68);
    c.fillStyle = '#ff5747';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -3.5);
    c.quadraticCurveTo(side * 8, -4 + flap * 0.4, side * 16, -2 + flap);
    c.lineTo(side * 15, 2.5 + flap);
    c.quadraticCurveTo(side * 7, 3 + flap * 0.4, 0, 3.5);
    c.closePath();
    c.fill();
    c.stroke();

    // White center band on windsock
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(side * 5, -3.1 + flap * 0.25);
    c.lineTo(side * 10.5, -2.5 + flap * 0.6);
    c.lineTo(side * 10, 2.6 + flap * 0.6);
    c.lineTo(side * 4.5, 3.0 + flap * 0.25);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Folded crisp white-and-sky-blue paper hangar walls
  c.save();
  c.beginPath();
  c.moveTo(-40, -6);
  c.lineTo(-34, -58);
  c.lineTo(0, -88);
  c.lineTo(34, -58);
  c.lineTo(40, -6);
  c.closePath();

  const paperG = c.createLinearGradient(-38, -88, 38, -6);
  paperG.addColorStop(0, '#ffffff');
  paperG.addColorStop(0.55, '#ebf5ff');
  paperG.addColorStop(1, '#c8e3ff');
  c.fillStyle = paperG;
  c.fill();

  // Clip faint math graph-grid lines inside folded paper walls!
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(72, 142, 232, 0.25)';
  c.lineWidth = 1.0;
  for (let gx = -36; gx <= 36; gx += 8) {
    c.beginPath();
    c.moveTo(gx, -90);
    c.lineTo(gx, -4);
    c.stroke();
  }
  for (let gy = -84; gy <= -6; gy += 8) {
    c.beginPath();
    c.moveTo(-42, gy);
    c.lineTo(42, gy);
    c.stroke();
  }
  c.restore();

  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.lineJoin = 'round';
  c.stroke();
  c.restore();

  // Folded paper-plane triangular delta wings projecting from the hangar roof!
  c.fillStyle = '#ffffff';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.lineJoin = 'round';
  // Left origami wing
  c.beginPath();
  c.moveTo(0, -88);
  c.lineTo(-47, -53);
  c.lineTo(-27, -56);
  c.closePath();
  c.fill();
  c.stroke();
  // Right origami wing (slightly cooler folded shade)
  c.fillStyle = '#d4eaff';
  c.beginPath();
  c.moveTo(0, -88);
  c.lineTo(47, -53);
  c.lineTo(27, -56);
  c.closePath();
  c.fill();
  c.stroke();

  // Central origami fold crease ridge
  c.strokeStyle = '#6da7eb';
  c.lineWidth = 1.6;
  c.setLineDash([4, 3]);
  c.beginPath();
  c.moveTo(0, -86);
  c.lineTo(0, -56);
  c.stroke();
  c.setLineDash([]);

  // Cute diagonal red washi-tape corners securing the hangar roof!
  for (const [wx, wy, ang] of [
    [-34, -56, -0.62],
    [34, -56, 0.62],
    [-36, -12, 0.3],
    [36, -12, -0.3],
  ] as const) {
    c.save();
    c.translate(wx, wy);
    c.rotate(ang);
    c.fillStyle = 'rgba(255, 102, 86, 0.88)';
    c.strokeStyle = INK;
    c.lineWidth = 1.2;
    c.fillRect(-7, -2.8, 14, 5.6);
    c.strokeRect(-7, -2.8, 14, 5.6);
    c.restore();
  }

  // Origami diamond portal alcove
  c.fillStyle = '#e8f6ff';
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-24, -6);
  c.lineTo(-22, -46);
  c.lineTo(0, -64);
  c.lineTo(22, -46);
  c.lineTo(24, -6);
  c.closePath();
  c.fill();
  c.stroke();

  // Miniature spinning wooden wind-vane at apex!
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(0, -88);
  c.lineTo(0, -98);
  c.stroke();

  c.save();
  c.translate(0, -98);
  c.rotate(t * 2.2);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI * 0.5);
    c.fillStyle = i % 2 === 0 ? '#f5b85c' : '#fff5db';
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(-2.2, -12, 4.4, 11, 1.5);
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#ff6352';
  c.beginPath();
  c.arc(0, 0, 2.8, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();

  drawChibiSpotlight(c, -36, 36, 'rgba(196, 238, 255, 0.78)', 'rgba(104, 198, 255, 0.28)', status, t);
}

/** 4. Mekatron Kael: Kubah Menara Gir & Kunci Pegas */
function drawCastleMekatronKael(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // TWO visibly rotating interlocking golden gears flanking the dome
  drawGearWheel(c, -38, -42, 16.5, 9, t * 1.15, '#ffcf54', '#c96f2d');
  drawGearWheel(c, 38, -42, 16.5, 9, -t * 1.15 + 0.35, '#ffcf54', '#c96f2d');
  drawGearWheel(c, -31, -66, 9.5, 7, -t * 1.8, '#e38c3e', '#265c94');
  drawGearWheel(c, 31, -66, 9.5, 7, t * 1.8, '#e38c3e', '#265c94');

  // Giant turning brass wind-up key finial on top of the clockwork dome!
  const keyTurn = Math.cos(t * 2.2);
  const keyScaleX = Math.max(0.24, Math.abs(keyTurn));
  c.fillStyle = '#e89d2a';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.fillRect(-3.2, -96, 6.4, 15);
  c.strokeRect(-3.2, -96, 6.4, 15);

  c.save();
  c.translate(0, -101);
  c.scale(keyScaleX, 1);
  c.fillStyle = '#ffda5c';
  c.strokeStyle = INK;
  c.lineWidth = 2.2 / Math.sqrt(keyScaleX);
  for (const side of [-1, 1] as const) {
    c.beginPath();
    c.ellipse(side * 9.5, 0, 9.5, 7.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#2b163e';
    c.beginPath();
    c.ellipse(side * 9.5, 0, 4.0, 3.2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffda5c';
  }
  c.restore();

  // Riveted cobalt-steel & hammered-copper clockwork dome
  const domeG = c.createLinearGradient(-34, -84, 34, -36);
  domeG.addColorStop(0, '#5bb4e8');
  domeG.addColorStop(0.5, '#2b73b0');
  domeG.addColorStop(1, '#1a4270');
  c.fillStyle = domeG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(0, -48, 34, Math.PI, 0);
  c.lineTo(34, -5);
  c.lineTo(-34, -5);
  c.closePath();
  c.fill();
  c.stroke();

  // Hammered-copper vertical seam ribs & dome collar band
  c.strokeStyle = '#f2a14a';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-14, -79);
  c.quadraticCurveTo(-18, -62, -18, -48);
  c.moveTo(14, -79);
  c.quadraticCurveTo(18, -62, 18, -48);
  c.stroke();

  const bandG = c.createLinearGradient(-36, -52, 36, -44);
  bandG.addColorStop(0, '#f5a956');
  bandG.addColorStop(0.5, '#d6742b');
  bandG.addColorStop(1, '#9e4c1a');
  c.fillStyle = bandG;
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.roundRect(-36, -51, 72, 7.5, 3);
  c.fill();
  c.stroke();

  // Tiny gleaming brass rivets along the copper collar
  c.fillStyle = '#fff5b8';
  for (let rx = -28; rx <= 28; rx += 11.2) {
    c.beginPath();
    c.arc(rx, -47.2, 1.8, 0, Math.PI * 2);
    c.fill();
  }

  // Glowing cyan-gold inner clockwork archway
  const alcoveG = c.createRadialGradient(0, -34, 4, 0, -34, 28);
  alcoveG.addColorStop(0, '#ffffff');
  alcoveG.addColorStop(0.55, '#b8f4ff');
  alcoveG.addColorStop(1, '#3176a8');
  c.fillStyle = alcoveG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-23, -5);
  c.lineTo(-23, -32);
  c.arc(0, -32, 23, Math.PI, 0);
  c.lineTo(23, -5);
  c.closePath();
  c.fill();
  c.stroke();

  drawChibiSpotlight(c, -36, 36, 'rgba(170, 242, 255, 0.78)', 'rgba(92, 212, 255, 0.30)', status, t);
}

/** 5. El Solario: Piramida Matahari Terakota */
function drawCastleElSolario(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Glowing golden solar disc arch & radiating sunbeams rising behind pyramid peak!
  const sunRot = t * 0.28;
  c.save();
  c.translate(0, -76);
  c.rotate(sunRot);
  c.fillStyle = '#ffd54a';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  drawStarPoly(c, 0, 0, 12, 28, 19);
  c.fill();
  c.stroke();
  c.restore();

  c.fillStyle = '#fff5bd';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.arc(0, -76, 17, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Stepped red-sandstone & terracotta 3-tier desert temple pyramid
  const tiers: Array<[number, number, number, number, string]> = [
    [-46, -28, 92, 24, '#d97236'],
    [-38, -52, 76, 26, '#e6833e'],
    [-28, -72, 56, 22, '#f09848'],
  ];
  for (const [x, y, w, h, col] of tiers) {
    c.fillStyle = col;
    c.strokeStyle = INK;
    c.lineWidth = 2.3;
    c.beginPath();
    c.roundRect(x, y, w, h, 3);
    c.fill();
    c.stroke();

    // Sunlit ochre bevel along top ledge of each sandstone step
    c.fillStyle = '#ffda8c';
    c.fillRect(x + 2, y + 1.5, w - 4, 3.8);
  }

  // Southwestern turquoise, ivory & crimson zigzag mosaic frieze across mid-tier
  c.fillStyle = '#1f9e99';
  c.fillRect(-35, -45, 70, 9);
  c.strokeStyle = '#fff3c4';
  c.lineWidth = 2.0;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-34, -37.5);
  for (let i = 0; i < 10; i++) {
    c.lineTo(-34 + i * 6.8 + 3.4, -43.5);
    c.lineTo(-34 + (i + 1) * 6.8, -37.5);
  }
  c.stroke();

  // Blooming coral cactus flowers & mini saguaro pads sprouting on temple ledges!
  for (const [fx, fy] of [
    [-41, -30],
    [41, -30],
    [-32, -54],
    [32, -54],
  ] as const) {
    c.fillStyle = '#3ea859';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(fx, fy - 4, 4.5, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Coral flower blossom on top
    c.fillStyle = '#ff6961';
    c.beginPath();
    c.arc(fx, fy - 11, 4.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffe566';
    c.beginPath();
    c.arc(fx, fy - 11, 1.7, 0, Math.PI * 2);
    c.fill();
  }

  // Sunlit golden portal alcove behind El Solario
  const portalG = c.createRadialGradient(0, -34, 4, 0, -34, 29);
  portalG.addColorStop(0, '#fffdf0');
  portalG.addColorStop(0.65, '#ffe69e');
  portalG.addColorStop(1, '#d97a30');
  c.fillStyle = portalG;
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-22, -4);
  c.lineTo(-22, -38);
  c.arc(0, -38, 22, Math.PI, 0);
  c.lineTo(22, -4);
  c.closePath();
  c.fill();
  c.stroke();

  drawChibiSpotlight(c, -36, 36, 'rgba(255, 240, 166, 0.78)', 'rgba(154, 242, 148, 0.28)', status, t);
}

/** 6. Baron Glacius: Kastel Es Kristal Alpin (ELITE) */
function drawCastleBaronGlacius(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Faceted frosted-ice cathedral spires (5 crystalline towers)
  const spires: Array<[number, number, number, number]> = [
    [-39, -12, 16, 68],
    [39, -12, 16, 68],
    [-22, -16, 18, 82],
    [22, -16, 18, 82],
    [0, -24, 22, 84],
  ];

  for (const [sx, sy, w, h] of spires) {
    const hw = w * 0.5;
    // Left sunlit facet
    c.fillStyle = '#e8fbff';
    c.strokeStyle = INK;
    c.lineWidth = 2.1;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(sx - hw, sy);
    c.lineTo(sx - hw * 0.85, sy - h * 0.65);
    c.lineTo(sx, sy - h);
    c.lineTo(sx, sy);
    c.closePath();
    c.fill();
    c.stroke();

    // Right cool cyan-blue shadow facet
    const fg = c.createLinearGradient(sx, sy - h, sx + hw, sy);
    fg.addColorStop(0, '#a6ecff');
    fg.addColorStop(1, '#4ba8e6');
    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx, sy - h);
    c.lineTo(sx + hw * 0.85, sy - h * 0.65);
    c.lineTo(sx + hw, sy);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Gothic glistening ice archway framing Baron Glacius
  const iceG = c.createRadialGradient(0, -36, 4, 0, -36, 32);
  iceG.addColorStop(0, '#ffffff');
  iceG.addColorStop(0.58, '#cbf6ff');
  iceG.addColorStop(1, '#58b4eb');
  c.fillStyle = iceG;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-27, -4);
  c.lineTo(-27, -38);
  c.quadraticCurveTo(-24, -64, 0, -76);
  c.quadraticCurveTo(24, -64, 27, -38);
  c.lineTo(27, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Glistening icicle stalactites hanging inside the gothic arch crest
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#3885c4';
  c.lineWidth = 1.3;
  for (const [ix, iy, len] of [
    [-16, -54, 11],
    [-8, -64, 13],
    [0, -72, 14],
    [8, -64, 13],
    [16, -54, 11],
  ] as const) {
    c.beginPath();
    c.moveTo(ix - 2.6, iy);
    c.lineTo(ix, iy + len);
    c.lineTo(ix + 2.6, iy);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Floating frost sparkles drifting gently around the spires
  for (let i = 0; i < 5; i++) {
    const fx = -34 + i * 17 + Math.sin(t * 2.1 + i * 1.4) * 3.5;
    const fy = -82 - (i % 2) * 14 + Math.cos(t * 2.6 + i) * 4;
    const sr = 3.2 + Math.sin(t * 4 + i) * 1.1;
    drawSparkle4(c, fx, fy, sr, '#ffffff', '#5bb8f5');
  }

  drawChibiSpotlight(c, -36, 37, 'rgba(218, 252, 255, 0.84)', 'rgba(116, 224, 255, 0.34)', status, t);
}

/** 7. Soraia Vosh: Istana Kubah Bawang Maple */
function drawCastleSoraiaVosh(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Twin side painted wooden turrets
  for (const side of [-1, 1] as const) {
    const tx = side * 34;
    c.fillStyle = '#d93d4c';
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.fillRect(tx - 9.5, -62, 19, 58);
    c.strokeRect(tx - 9.5, -62, 19, 58);

    // Cream & gold folk panel detail
    c.fillStyle = '#fff3d4';
    c.fillRect(tx - 6, -54, 12, 18);
    c.strokeRect(tx - 6, -54, 12, 18);
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.arc(tx, -45, 3, 0, Math.PI * 2);
    c.fill();

    // Petite flanking teal-and-gold onion dome
    drawOnionDome(c, tx, -62, 11.5, 22, '#289994', '#5cd6cc', '#ffe06b');
  }

  // Central lacquered crimson-and-gold wooden palace facade
  const wallG = c.createLinearGradient(-28, -74, 28, -4);
  wallG.addColorStop(0, '#e84852');
  wallG.addColorStop(0.55, '#c92e40');
  wallG.addColorStop(1, '#961e30');
  c.fillStyle = wallG;
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(-27, -72, 54, 68, [8, 8, 2, 2]);
  c.fill();
  c.stroke();

  // Tall central swirled crimson-and-gold onion dome!
  drawOnionDome(c, 0, -72, 17, 30, '#d42c3e', '#ff6959', '#ffe169');

  // Golden Russian kokoshnik scalloped gable arch trim
  c.fillStyle = '#ffcf56';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-25, -4);
  c.lineTo(-25, -42);
  c.quadraticCurveTo(-24, -64, 0, -70);
  c.quadraticCurveTo(24, -64, 25, -42);
  c.lineTo(25, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Warm honey-gold archway alcove
  const alcG = c.createRadialGradient(0, -34, 4, 0, -34, 26);
  alcG.addColorStop(0, '#fffdf0');
  alcG.addColorStop(0.65, '#ffe6a6');
  alcG.addColorStop(1, '#e08b36');
  c.fillStyle = alcG;
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-20, -4);
  c.lineTo(-20, -40);
  c.quadraticCurveTo(-19, -58, 0, -64);
  c.quadraticCurveTo(19, -58, 20, -40);
  c.lineTo(20, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Golden maple-leaf filigree crest at arch apex
  drawMiniMapleLeaf(c, 0, -67, 0.72, '#ffae3b');

  drawChibiSpotlight(c, -36, 36, 'rgba(255, 224, 152, 0.76)', 'rgba(255, 166, 78, 0.30)', status, t);
}

/** 8. Polygra Hex: Monumen Prisma Melayang */
function drawCastlePolygraHex(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Grounded octagonal amber-stone plinth base
  c.fillStyle = '#8c698c';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-40, -4);
  c.lineTo(-34, -20);
  c.lineTo(34, -20);
  c.lineTo(40, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Glowing geometric amber octagonal portal frame behind Polygra Hex
  const portG = c.createRadialGradient(0, -38, 4, 0, -38, 34);
  portG.addColorStop(0, '#fffef0');
  portG.addColorStop(0.55, '#ffe078');
  portG.addColorStop(1, '#eb7838');
  c.fillStyle = portG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-20, -6);
  c.lineTo(-30, -24);
  c.lineTo(-30, -54);
  c.lineTo(-14, -72);
  c.lineTo(14, -72);
  c.lineTo(30, -54);
  c.lineTo(30, -24);
  c.lineTo(20, -6);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner geometric wireframe portal accent
  c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-24, -26);
  c.lineTo(-24, -52);
  c.lineTo(-11, -66);
  c.lineTo(11, -66);
  c.lineTo(24, -52);
  c.lineTo(24, -26);
  c.stroke();

  // Hovering multicolored geometric monolith obelisks flanking the portal!
  const bobL = Math.sin(t * 2.4) * 3.5;
  const bobR = Math.sin(t * 2.4 + 2.1) * 3.5;

  // Left teal-coral floating obelisk
  c.save();
  c.translate(-40, -46 + bobL);
  c.fillStyle = '#48c4ad';
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -32);
  c.lineTo(9, -12);
  c.lineTo(6, 22);
  c.lineTo(-7, 16);
  c.lineTo(-9, -14);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ff7252';
  c.beginPath();
  c.moveTo(0, -32);
  c.lineTo(9, -12);
  c.lineTo(-1, -6);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();

  // Right gold-violet floating obelisk
  c.save();
  c.translate(40, -46 + bobR);
  c.fillStyle = '#f5b83d';
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -32);
  c.lineTo(9, -14);
  c.lineTo(7, 16);
  c.lineTo(-6, 22);
  c.lineTo(-9, -12);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#7e5ad4';
  c.beginPath();
  c.moveTo(0, -32);
  c.lineTo(-9, -12);
  c.lineTo(1, -6);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();

  // Floating faceted diamond prism keystone bobbing at the apex!
  const bobTop = Math.sin(t * 2.9 + 1.1) * 3.2;
  c.save();
  c.translate(0, -90 + bobTop);
  c.fillStyle = '#ff6d4f';
  c.strokeStyle = INK;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(0, -14);
  c.lineTo(-12, 0);
  c.lineTo(0, 12);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#58d4bc';
  c.beginPath();
  c.moveTo(0, -14);
  c.lineTo(12, 0);
  c.lineTo(0, 12);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#fff5bd';
  c.beginPath();
  c.moveTo(0, -7);
  c.lineTo(5, 0);
  c.lineTo(0, 5);
  c.lineTo(-5, 0);
  c.closePath();
  c.fill();
  c.restore();

  drawChibiSpotlight(c, -36, 36, 'rgba(255, 232, 140, 0.78)', 'rgba(255, 178, 72, 0.30)', status, t);
}

/** 9. Laksamana Koral: Benteng Mercusuar & Dermaga Koral (ELITE) */
function drawCastleLaksamanaKoral(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Subtle rotating lighthouse light beam sweeping behind the fortress!
  const lx = -34;
  const ly = -82;
  const sweep = Math.sin(t * 1.45) * 0.45;
  c.save();
  c.translate(lx, ly);
  c.rotate(sweep);
  const beamG = c.createLinearGradient(0, 0, 76, 0);
  beamG.addColorStop(0, 'rgba(255, 244, 150, 0.56)');
  beamG.addColorStop(1, 'rgba(255, 244, 150, 0)');
  c.fillStyle = beamG;
  c.beginPath();
  c.moveTo(0, -3);
  c.lineTo(74, -22);
  c.lineTo(74, 16);
  c.lineTo(0, 3);
  c.closePath();
  c.fill();
  c.restore();

  // Candy-striped (red & white) miniature lighthouse turret on left shoulder
  c.fillStyle = '#ffffff';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(lx - 10, -4);
  c.lineTo(lx - 6.5, -74);
  c.lineTo(lx + 6.5, -74);
  c.lineTo(lx + 10, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Crisp coral-red candy stripes clipped to lighthouse tower
  c.save();
  c.beginPath();
  c.moveTo(lx - 9.5, -5);
  c.lineTo(lx - 6.2, -73);
  c.lineTo(lx + 6.2, -73);
  c.lineTo(lx + 9.5, -5);
  c.closePath();
  c.clip();
  c.fillStyle = '#e84351';
  c.fillRect(lx - 12, -62, 24, 11);
  c.fillRect(lx - 12, -38, 24, 11);
  c.fillRect(lx - 12, -16, 24, 11);
  c.restore();

  // Lighthouse lantern room + crimson cupola cap
  c.fillStyle = '#fff59c';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.fillRect(lx - 6, -87, 12, 11);
  c.strokeRect(lx - 6, -87, 12, 11);
  c.fillStyle = '#24a6ad';
  c.fillRect(lx - 9, -76, 18, 3.8);
  c.strokeRect(lx - 9, -76, 18, 3.8);
  c.fillStyle = '#d93848';
  c.beginPath();
  c.moveTo(lx - 8, -87);
  c.lineTo(lx, -99);
  c.lineTo(lx + 8, -87);
  c.closePath();
  c.fill();
  c.stroke();

  // Right turquoise-coral sea-fortress bastion with scalloped coral rampart
  c.fillStyle = '#2cbab8';
  c.strokeStyle = INK;
  c.lineWidth = 2.3;
  c.beginPath();
  c.roundRect(-24, -64, 64, 60, [6, 10, 2, 2]);
  c.fill();
  c.stroke();

  // Scalloped coral-pink reef cornice along top of sea fortress
  c.fillStyle = '#ff7d8d';
  c.strokeStyle = INK;
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-25, -62);
  for (let i = 0; i < 6; i++) {
    const sx = -20 + i * 11;
    c.arc(sx, -64, 5.8, Math.PI, 0);
  }
  c.lineTo(42, -59);
  c.lineTo(-25, -59);
  c.closePath();
  c.fill();
  c.stroke();

  // Brass porthole window on right fortress pier
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(31, -34, 5.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#e0fff9';
  c.beginPath();
  c.arc(31, -34, 3.0, 0, Math.PI * 2);
  c.fill();

  // Sea-gate arch alcove
  const gateG = c.createRadialGradient(0, -34, 4, 0, -34, 28);
  gateG.addColorStop(0, '#ffffff');
  gateG.addColorStop(0.62, '#b8fff3');
  gateG.addColorStop(1, '#198b94');
  c.fillStyle = gateG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-20, -4);
  c.lineTo(-20, -34);
  c.arc(2, -34, 22, Math.PI, 0);
  c.lineTo(24, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Crossed golden naval anchors crest at top of sea-gate arch!
  c.save();
  c.translate(3, -67);
  for (const ang of [-0.55, 0.55] as const) {
    c.save();
    c.rotate(ang);
    c.strokeStyle = INK;
    c.lineWidth = 3.8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(0, 7);
    c.moveTo(-4, -4.5);
    c.lineTo(4, -4.5);
    c.stroke();
    c.beginPath();
    c.arc(0, 3, 5.5, 0.25, Math.PI - 0.25);
    c.stroke();

    c.strokeStyle = '#ffdf64';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(0, 7);
    c.moveTo(-4, -4.5);
    c.lineTo(4, -4.5);
    c.stroke();
    c.beginPath();
    c.arc(0, 3, 5.5, 0.25, Math.PI - 0.25);
    c.stroke();
    c.restore();
  }
  c.restore();

  drawChibiSpotlight(c, -36, 36, 'rgba(182, 255, 242, 0.80)', 'rgba(64, 224, 208, 0.30)', status, t);
}

/** 10. Lady Nocturne: Paviliun Teater Cermin & Organ Senja (ELITE) */
function drawCastleLadyNocturne(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Gleaming golden cathedral organ pipes fanning behind the opera arch!
  const pipeCount = 9;
  for (let i = 0; i < pipeCount; i++) {
    const u = i - (pipeCount - 1) * 0.5;
    const px = u * 7.6;
    const h = 88 - Math.abs(u) * 6.5;
    const pg = c.createLinearGradient(px - 3, -h, px + 3, -h);
    pg.addColorStop(0, '#fff2b0');
    pg.addColorStop(0.55, '#f2ba3d');
    pg.addColorStop(1, '#a86b1a');
    c.fillStyle = pg;
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(px - 3.3, -h - 10, 6.6, h - 18, [3, 3, 0, 0]);
    c.fill();
    c.stroke();
  }

  // Regal twilight-lavender opera pavilion frame
  const velG = c.createLinearGradient(-40, -76, 40, -4);
  velG.addColorStop(0, '#8d52d4');
  velG.addColorStop(0.55, '#6834ad');
  velG.addColorStop(1, '#431d7a');
  c.fillStyle = velG;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-40, -4);
  c.lineTo(-40, -64);
  c.quadraticCurveTo(0, -88, 40, -64);
  c.lineTo(40, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Gilded filigree proscenium arch rim
  c.strokeStyle = '#ffda66';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(-36, -6);
  c.lineTo(-36, -61);
  c.quadraticCurveTo(0, -82, 36, -61);
  c.lineTo(36, -6);
  c.stroke();

  // Luminous twilight mirror inner alcove
  const mirG = c.createRadialGradient(0, -35, 4, 0, -35, 31);
  mirG.addColorStop(0, '#ffffff');
  mirG.addColorStop(0.55, '#eed9ff');
  mirG.addColorStop(1, '#8450c4');
  c.fillStyle = mirG;
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-26, -4);
  c.lineTo(-26, -42);
  c.quadraticCurveTo(-24, -66, 0, -70);
  c.quadraticCurveTo(24, -66, 26, -42);
  c.lineTo(26, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Draped plum-velvet stage curtains tied back with golden tassels
  for (const side of [-1, 1] as const) {
    c.fillStyle = '#992c68';
    c.strokeStyle = INK;
    c.lineWidth = 1.9;
    c.beginPath();
    c.moveTo(side * 28, -54);
    c.quadraticCurveTo(side * 16, -46, side * 24, -26);
    c.lineTo(side * 33, -4);
    c.lineTo(side * 36, -4);
    c.lineTo(side * 36, -58);
    c.closePath();
    c.fill();
    c.stroke();

    // Gold curtain tie-back tassel
    c.fillStyle = '#ffdf66';
    c.beginPath();
    c.arc(side * 26, -28, 3.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Hanging golden crescent chandelier gently swaying at top of arch!
  const sway = Math.sin(t * 2.0) * 0.1;
  c.save();
  c.translate(0, -70);
  c.rotate(sway);
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 8);
  c.stroke();

  c.fillStyle = '#ffe169';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 12, 6.8, 0.35, Math.PI * 1.85);
  c.quadraticCurveTo(-1, 12, 6.2, 14.5);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();

  drawChibiSpotlight(c, -36, 36, 'rgba(234, 206, 255, 0.82)', 'rgba(182, 118, 255, 0.32)', status, t);
}

/** 11. Konduktor Astro-Pom (BOSS): Observatorium Kristal Bismuth & Gerbang Rasi */
function drawCastleAstroPomBoss(c: CanvasRenderingContext2D, status: StationCastleStatus, t: number): void {
  // Glowing iridescent cyan-gold crystal spires shooting skyward behind the cathedral!
  const backSpires: Array<[number, number, number, number, string, string]> = [
    [-40, -56, 16, 78, '#7cf6ff', '#3c8fe6'],
    [40, -56, 16, 78, '#7cf6ff', '#3c8fe6'],
    [-22, -72, 18, 76, '#ffdf6e', '#d65ca8'],
    [22, -72, 18, 76, '#ffdf6e', '#d65ca8'],
    [0, -82, 24, 72, '#e8b5ff', '#7436cc'],
  ];
  for (const [sx, sy, w, h, c1, c2] of backSpires) {
    const hw = w * 0.5;
    const g = c.createLinearGradient(sx - hw, sy - h, sx + hw, sy);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    c.fillStyle = g;
    c.strokeStyle = INK;
    c.lineWidth = 2.3;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(sx - hw, sy);
    c.lineTo(sx - hw * 0.65, sy - h * 0.7);
    c.lineTo(sx, sy - h);
    c.lineTo(sx + hw * 0.65, sy - h * 0.7);
    c.lineTo(sx + hw, sy);
    c.closePath();
    c.fill();
    c.stroke();

    // Central crystal ridge glint
    c.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx, sy - h + 3);
    c.lineTo(sx, sy - 6);
    c.stroke();
  }

  // Slowly rotating golden zodiac astrolabe ring framing Astro-Pom majestically!
  c.save();
  c.translate(0, -68);
  c.rotate(t * 0.34);

  // Outer brass astrolabe ring
  c.strokeStyle = INK;
  c.lineWidth = 8.4;
  c.beginPath();
  c.arc(0, 0, 62, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = '#ffcf54';
  c.lineWidth = 4.6;
  c.beginPath();
  c.arc(0, 0, 62, 0, Math.PI * 2);
  c.stroke();

  // Inner dashed zodiac degree ring
  c.strokeStyle = '#82f7ff';
  c.lineWidth = 2.0;
  c.setLineDash([8, 6]);
  c.beginPath();
  c.arc(0, 0, 52, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);

  // 8 golden star-nodes & cardinal compass spikes around the ring
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const nx = Math.cos(a) * 62;
    const ny = Math.sin(a) * 62;
    c.fillStyle = i % 2 === 0 ? '#7ef6ff' : '#fff3b0';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    drawStarPoly(c, nx, ny, 4, i % 2 === 0 ? 7.5 : 5.2, 2.5, a);
    c.fill();
    c.stroke();
  }
  c.restore();

  // Colossal stepped iridescent amethyst-gold bismuth crystal cathedral base!
  const steps: Array<[number, number, number, number, string, string]> = [
    [-68, -28, 136, 26, '#5c2c9e', '#38186b'],
    [-56, -54, 112, 28, '#7a3cc2', '#4c208c'],
    [-44, -76, 88, 24, '#9a4cd9', '#6128a8'],
  ];
  for (const [x, y, w, h, c1, c2] of steps) {
    const sg = c.createLinearGradient(x, y, x + w, y + h);
    sg.addColorStop(0, c1);
    sg.addColorStop(0.5, c2);
    sg.addColorStop(1, '#c9386b');
    c.fillStyle = sg;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(x, y, w, h, 3);
    c.fill();
    c.stroke();

    // Iridescent hammered-gold & cyan hopper-crystal stair rim
    c.fillStyle = '#ffcf56';
    c.fillRect(x + 2, y + 1.5, w - 4, 3.6);
    c.fillStyle = 'rgba(126, 246, 255, 0.55)';
    c.fillRect(x + 6, y + 6, w - 12, 2.0);
  }

  // Twin domed astral observatory towers flanking the cathedral
  for (const side of [-1, 1] as const) {
    const tx = side * 56;
    const twG = c.createLinearGradient(tx - 15, -104, tx + 15, -4);
    twG.addColorStop(0, '#6c38ba');
    twG.addColorStop(0.55, '#461e82');
    twG.addColorStop(1, '#2b1257');
    c.fillStyle = twG;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.fillRect(tx - 14, -96, 28, 92);
    c.strokeRect(tx - 14, -96, 28, 92);

    // Gold parapet balcony
    c.fillStyle = '#ffcf56';
    c.beginPath();
    c.roundRect(tx - 17, -101, 34, 7.5, 2.5);
    c.fill();
    c.stroke();

    // Slotted brass astral observatory dome
    const dG = c.createRadialGradient(tx - 4, -110, 2, tx, -101, 17);
    dG.addColorStop(0, '#fff5b8');
    dG.addColorStop(0.5, '#f2b83d');
    dG.addColorStop(1, '#9c5a18');
    c.fillStyle = dG;
    c.beginPath();
    c.arc(tx, -101, 15.5, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Observatory telescope slot stripe
    c.strokeStyle = INK;
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(tx + side * 3, -101);
    c.lineTo(tx + side * 1, -115);
    c.stroke();

    // Star spire finial atop each dome
    c.strokeStyle = INK;
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(tx, -116.5);
    c.lineTo(tx, -128);
    c.stroke();
    drawSparkle4(c, tx, -130, 6.2, '#7ef6ff', INK);

    // Glowing cyan star-etched tower window
    c.fillStyle = '#8af7ff';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.roundRect(tx - 4.5, -74, 9, 18, [5, 5, 1, 1]);
    c.fill();
    c.stroke();
  }

  // Grand central bismuth star-gate portal behind Konduktor Astro-Pom
  const gateG = c.createRadialGradient(0, -54, 6, 0, -54, 48);
  gateG.addColorStop(0, '#ffffff');
  gateG.addColorStop(0.45, '#fff0b8');
  gateG.addColorStop(0.78, '#8ae8ff');
  gateG.addColorStop(1, '#4c208c');
  c.fillStyle = gateG;
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(-36, -4);
  c.lineTo(-36, -54);
  c.arc(0, -54, 36, Math.PI, 0);
  c.lineTo(36, -4);
  c.closePath();
  c.fill();
  c.stroke();

  // Dazzling celestial gold-cyan spotlight directly behind Astro-Pom (cy = -54)
  drawChibiSpotlight(c, -54, 58, 'rgba(255, 240, 178, 0.86)', 'rgba(126, 246, 255, 0.36)', status, t);
}

/**
 * Render the bespoke miniature villain fortress / castle backdrop BEHIND the Chibi Guardian,
 * including a glowing radial spotlight directly behind the villain so they ALWAYS pop!
 */
export function drawVillainCastleBackdrop(
  c: CanvasRenderingContext2D,
  enemyId: string,
  status: StationCastleStatus,
  t: number,
): void {
  c.save();
  switch (enemyId) {
    case 'quad_sentinel':
      drawCastleIronbarkVex(c, status, t);
      break;
    case 'exp_root':
      drawCastleJenderalValen(c, status, t);
      break;
    case 'cubic_anomaly':
      drawCastleZephyrion(c, status, t);
      break;
    case 'harmonic_resonator':
      drawCastleMekatronKael(c, status, t);
      break;
    case 'trig_root':
      drawCastleElSolario(c, status, t);
      break;
    case 'elite_fourier':
      drawCastleBaronGlacius(c, status, t);
      break;
    case 'ode_swarm':
      drawCastleSoraiaVosh(c, status, t);
      break;
    case 'quartic_root':
      drawCastlePolygraHex(c, status, t);
      break;
    case 'elite_ode':
      drawCastleLaksamanaKoral(c, status, t);
      break;
    case 'elite_cubic_steep':
      drawCastleLadyNocturne(c, status, t);
      break;
    case 'optimization_boss':
      drawCastleAstroPomBoss(c, status, t);
      break;
    default:
      drawCastleIronbarkVex(c, status, t);
      break;
  }
  c.restore();
}

// ============================================================================
// 11 BESPOKE THEMED VILLAIN NAMEPLATE BADGES (ZERO PLAIN WHITE PILLS!)
// ============================================================================

type NameplateShape =
  | 'ticket'
  | 'swallowtail'
  | 'origami'
  | 'gearplate'
  | 'adobe'
  | 'crystalhex'
  | 'scroll'
  | 'tangram'
  | 'nautical'
  | 'opera'
  | 'royalboss';

interface NameplateTheme {
  shape: NameplateShape;
  gradA: string;
  gradB: string;
  hoverA: string;
  hoverB: string;
  trim: string;
  textColor: string;
  textStroke?: string;
}

const NAMEPLATE_THEMES: Record<string, NameplateTheme> = {
  quad_sentinel: {
    shape: 'ticket',
    gradA: '#8f3929',
    gradB: '#592023',
    hoverA: '#b54631',
    hoverB: '#73282a',
    trim: '#ffcf56',
    textColor: '#fff8db',
    textStroke: '#2b163e',
  },
  exp_root: {
    shape: 'swallowtail',
    gradA: '#d42e45',
    gradB: '#8c1730',
    hoverA: '#ed3b54',
    hoverB: '#a81e3b',
    trim: '#ffdf66',
    textColor: '#fffdf2',
    textStroke: '#2b163e',
  },
  cubic_anomaly: {
    shape: 'origami',
    gradA: '#f2f9ff',
    gradB: '#c2e2ff',
    hoverA: '#ffffff',
    hoverB: '#d6edff',
    trim: '#4b92e3',
    textColor: '#193261',
  },
  harmonic_resonator: {
    shape: 'gearplate',
    gradA: '#2f6ea8',
    gradB: '#1c426e',
    hoverA: '#3d86c7',
    hoverB: '#25558a',
    trim: '#f5a84c',
    textColor: '#fff7d4',
    textStroke: '#172342',
  },
  trig_root: {
    shape: 'adobe',
    gradA: '#ffefc7',
    gradB: '#f2bf7c',
    hoverA: '#fff8de',
    hoverB: '#ffd08f',
    trim: '#cc5629',
    textColor: '#3d1912',
  },
  elite_fourier: {
    shape: 'crystalhex',
    gradA: '#eefcff',
    gradB: '#9edfff',
    hoverA: '#ffffff',
    hoverB: '#bdf0ff',
    trim: '#3a90d4',
    textColor: '#123257',
  },
  ode_swarm: {
    shape: 'scroll',
    gradA: '#d43343',
    gradB: '#961c30',
    hoverA: '#eb4252',
    hoverB: '#b3243b',
    trim: '#ffd75e',
    textColor: '#fffbe6',
    textStroke: '#2b163e',
  },
  quartic_root: {
    shape: 'tangram',
    gradA: '#fff3c9',
    gradB: '#ffd375',
    hoverA: '#fff9de',
    hoverB: '#ffe094',
    trim: '#eb653b',
    textColor: '#2b163e',
  },
  elite_ode: {
    shape: 'nautical',
    gradA: '#1ea3a6',
    gradB: '#12697a',
    hoverA: '#28bfc2',
    hoverB: '#188296',
    trim: '#ff8a96',
    textColor: '#fffdf2',
    textStroke: '#10303d',
  },
  elite_cubic_steep: {
    shape: 'opera',
    gradA: '#824bc9',
    gradB: '#4e248a',
    hoverA: '#995ee3',
    hoverB: '#6230a8',
    trim: '#ffda66',
    textColor: '#fff8db',
    textStroke: '#24113d',
  },
  optimization_boss: {
    shape: 'royalboss',
    gradA: '#4f208c',
    gradB: '#a81e46',
    hoverA: '#642bad',
    hoverB: '#c42754',
    trim: '#ffcf54',
    textColor: '#fff8d4',
    textStroke: '#2b163e',
  },
};

function traceNameplateShape(
  c: CanvasRenderingContext2D,
  shape: NameplateShape,
  hw: number,
  hh: number,
  oy = 0,
): void {
  const t = -hh + oy;
  const b = hh + oy;
  c.beginPath();
  switch (shape) {
    case 'ticket': {
      // Railway ticket with semicircular notched left & right ends
      const r = 5.5;
      c.moveTo(-hw + 4, t);
      c.lineTo(hw - 4, t);
      c.lineTo(hw, t + 4);
      c.lineTo(hw, oy - r);
      c.arc(hw, oy, r, -Math.PI * 0.5, Math.PI * 0.5, true);
      c.lineTo(hw, b - 4);
      c.lineTo(hw - 4, b);
      c.lineTo(-hw + 4, b);
      c.lineTo(-hw, b - 4);
      c.lineTo(-hw, oy + r);
      c.arc(-hw, oy, r, Math.PI * 0.5, -Math.PI * 0.5, true);
      c.lineTo(-hw, t + 4);
      c.closePath();
      break;
    }
    case 'swallowtail': {
      // Royal heraldic swallowtail banner with twin V-notched ribbon tails
      const tail = 9;
      c.moveTo(-hw - tail, t);
      c.lineTo(hw + tail, t);
      c.lineTo(hw + 2, oy);
      c.lineTo(hw + tail, b);
      c.lineTo(-hw - tail, b);
      c.lineTo(-hw - 2, oy);
      c.closePath();
      break;
    }
    case 'origami': {
      // Folded blueprint tag with dog-eared top-right origami corner
      const fold = 9;
      c.moveTo(-hw + 4, t);
      c.lineTo(hw - fold, t);
      c.lineTo(hw, t + fold);
      c.lineTo(hw, b - 4);
      c.lineTo(hw - 4, b);
      c.lineTo(-hw + 4, b);
      c.lineTo(-hw, b - 4);
      c.lineTo(-hw, t + 4);
      c.closePath();
      break;
    }
    case 'gearplate': {
      // Stepped riveted steel & copper plate with chamfered industrial corners
      const ch = 6.5;
      c.moveTo(-hw + ch, t);
      c.lineTo(hw - ch, t);
      c.lineTo(hw, t + ch);
      c.lineTo(hw, b - ch);
      c.lineTo(hw - ch, b);
      c.lineTo(-hw + ch, b);
      c.lineTo(-hw, b - ch);
      c.lineTo(-hw, t + ch);
      c.closePath();
      break;
    }
    case 'adobe': {
      // Scalloped desert terracotta adobe plaque
      c.moveTo(-hw + 8, t);
      c.quadraticCurveTo(0, t - 4, hw - 8, t);
      c.quadraticCurveTo(hw + 3, t, hw + 2, oy);
      c.quadraticCurveTo(hw + 3, b, hw - 8, b);
      c.quadraticCurveTo(0, b + 4, -hw + 8, b);
      c.quadraticCurveTo(-hw - 3, b, -hw - 2, oy);
      c.quadraticCurveTo(-hw - 3, t, -hw + 8, t);
      c.closePath();
      break;
    }
    case 'crystalhex': {
      // Faceted hexagonal ice crystal plaque with pointed diamond tips
      const tip = 11;
      c.moveTo(-hw + 3, t);
      c.lineTo(hw - 3, t);
      c.lineTo(hw + tip, oy);
      c.lineTo(hw - 3, b);
      c.lineTo(-hw + 3, b);
      c.lineTo(-hw - tip, oy);
      c.closePath();
      break;
    }
    case 'scroll': {
      // Scalloped Russian babushka scroll plaque with rounded scroll end-ears
      c.moveTo(-hw + 6, t);
      c.quadraticCurveTo(0, t - 3, hw - 6, t);
      c.arc(hw - 2, oy, hh + 1, -Math.PI * 0.45, Math.PI * 0.45);
      c.quadraticCurveTo(0, b + 3, -hw + 6, b);
      c.arc(-hw + 2, oy, hh + 1, Math.PI * 0.55, Math.PI * 1.45);
      c.closePath();
      break;
    }
    case 'tangram': {
      // Crisp asymmetric chamfered angular tangram mosaic plate
      c.moveTo(-hw + 9, t);
      c.lineTo(hw - 4, t);
      c.lineTo(hw + 6, oy - 2);
      c.lineTo(hw - 9, b);
      c.lineTo(-hw + 4, b);
      c.lineTo(-hw - 6, oy + 2);
      c.closePath();
      break;
    }
    case 'nautical': {
      // Gently arched nautical ship-nameboard plank with concave brass endcaps
      c.moveTo(-hw + 5, t + 1);
      c.quadraticCurveTo(0, t - 4, hw - 5, t + 1);
      c.lineTo(hw + 4, oy);
      c.lineTo(hw - 5, b - 1);
      c.quadraticCurveTo(0, b + 4, -hw + 5, b - 1);
      c.lineTo(-hw - 4, oy);
      c.closePath();
      break;
    }
    case 'opera': {
      // Ornate baroque scalloped opera-box plaque
      c.moveTo(-hw + 10, t + 1);
      c.quadraticCurveTo(-hw * 0.45, t - 4, 0, t - 2);
      c.quadraticCurveTo(hw * 0.45, t - 4, hw - 10, t + 1);
      c.quadraticCurveTo(hw + 4, oy, hw - 10, b - 1);
      c.quadraticCurveTo(hw * 0.45, b + 4, 0, b + 2);
      c.quadraticCurveTo(-hw * 0.45, b + 4, -hw + 10, b - 1);
      c.quadraticCurveTo(-hw - 4, oy, -hw + 10, t + 1);
      c.closePath();
      break;
    }
    case 'royalboss': {
      // Grand double-notched royal astral express crest banner
      const ear = 13;
      c.moveTo(-hw - ear, t + 2);
      c.lineTo(-hw + 2, t - 1);
      c.quadraticCurveTo(0, t - 5.5, hw - 2, t - 1);
      c.lineTo(hw + ear, t + 2);
      c.lineTo(hw + 5, oy);
      c.lineTo(hw + ear, b - 2);
      c.lineTo(hw - 2, b + 1);
      c.quadraticCurveTo(0, b + 5.5, -hw + 2, b + 1);
      c.lineTo(-hw - ear, b - 2);
      c.lineTo(-hw - 5, oy);
      c.closePath();
      break;
    }
  }
}

/** Crisp miniature thematic vector emblem inside the left side of each villain nameplate! */
function drawNameplateEmblem(
  c: CanvasRenderingContext2D,
  enemyId: string,
  cx: number,
  cy: number,
  t: number,
): void {
  c.save();
  c.translate(cx, cy);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  switch (enemyId) {
    case 'quad_sentinel': {
      // Mini brass smokestack + tiny white steam puff
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.fillRect(-3.2, -2, 6.4, 8.5);
      c.strokeRect(-3.2, -2, 6.4, 8.5);
      c.fillStyle = '#e89828';
      c.beginPath();
      c.roundRect(-5.2, -4.5, 10.4, 3.2, 1.5);
      c.fill();
      c.stroke();
      c.fillStyle = '#fffdf2';
      c.beginPath();
      c.arc(2.5, -7.2, 2.6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      break;
    }
    case 'exp_root': {
      // Golden epaulette 5-point star + crimson gem center
      c.fillStyle = '#ffe052';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      drawStarPoly(c, 0, 0, 5, 8.2, 3.7);
      c.fill();
      c.stroke();
      c.fillStyle = '#d42e45';
      c.beginPath();
      c.arc(0, 0.3, 2.0, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'cubic_anomaly': {
      // Red paper-dart origami wing crest
      c.fillStyle = '#ff5747';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(8.5, -1);
      c.lineTo(-7.5, -6.8);
      c.lineTo(-3.5, 0);
      c.lineTo(-6.8, 6.5);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(6, -0.8);
      c.lineTo(-3.2, 0);
      c.stroke();
      break;
    }
    case 'harmonic_resonator': {
      // Mini brass wind-up key emblem
      c.fillStyle = '#ffd95c';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.fillRect(-1.8, -1, 3.6, 8);
      c.strokeRect(-1.8, -1, 3.6, 8);
      for (const side of [-1, 1] as const) {
        c.beginPath();
        c.arc(side * 4.2, -3.5, 3.8, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#1c426e';
        c.beginPath();
        c.arc(side * 4.2, -3.5, 1.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffd95c';
      }
      break;
    }
    case 'trig_root': {
      // Blooming coral cactus flower crest
      c.fillStyle = '#3ea859';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 3.5, 4.8, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ff6359';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        c.beginPath();
        c.arc(Math.cos(a) * 3.6, -1.5 + Math.sin(a) * 3.6, 2.7, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.fillStyle = '#ffe55c';
      c.beginPath();
      c.arc(0, -1.5, 2.3, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'elite_fourier': {
      // Glowing 6-arm white snowflake crest
      c.strokeStyle = '#1d69ad';
      c.lineWidth = 3.2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        c.beginPath();
        c.moveTo(Math.cos(a) * -7.5, Math.sin(a) * -7.5);
        c.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5);
        c.stroke();
      }
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        c.beginPath();
        c.moveTo(Math.cos(a) * -7.2, Math.sin(a) * -7.2);
        c.lineTo(Math.cos(a) * 7.2, Math.sin(a) * 7.2);
        c.stroke();
      }
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(0, 0, 2.3, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'ode_swarm': {
      // Autumn golden-orange maple leaf crest
      drawMiniMapleLeaf(c, 0, 0.5, 0.82, '#ffcf56');
      break;
    }
    case 'quartic_root': {
      // Colored tangram triangle jewel emblem
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.fillStyle = '#eb5e42';
      c.beginPath();
      c.moveTo(-7, 6);
      c.lineTo(0, -7);
      c.lineTo(0, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#38bda8';
      c.beginPath();
      c.moveTo(0, -7);
      c.lineTo(7, 6);
      c.lineTo(0, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ffdf5c';
      c.beginPath();
      c.moveTo(-3.5, 0);
      c.lineTo(3.5, 0);
      c.lineTo(0, 6);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'elite_ode': {
      // Mini golden naval anchor + wave crest
      c.strokeStyle = INK;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(0, -7);
      c.lineTo(0, 6.5);
      c.moveTo(-4, -3.5);
      c.lineTo(4, -3.5);
      c.stroke();
      c.beginPath();
      c.arc(0, 2.2, 5.4, 0.22, Math.PI - 0.22);
      c.stroke();

      c.strokeStyle = '#ffdf66';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, -7);
      c.lineTo(0, 6.5);
      c.moveTo(-4, -3.5);
      c.lineTo(4, -3.5);
      c.stroke();
      c.beginPath();
      c.arc(0, 2.2, 5.4, 0.22, Math.PI - 0.22);
      c.stroke();
      break;
    }
    case 'elite_cubic_steep': {
      // Golden eighth musical note crest
      c.fillStyle = '#ffe066';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(-2.5, 4.5, 3.8, 2.7, -0.35, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 3.0;
      c.beginPath();
      c.moveTo(0.8, 3.5);
      c.lineTo(0.8, -6.5);
      c.quadraticCurveTo(6.8, -5.5, 5.5, -0.8);
      c.stroke();
      c.strokeStyle = '#ffe066';
      c.lineWidth = 1.6;
      c.stroke();
      break;
    }
    case 'optimization_boss': {
      // Jeweled royal crown emblem
      c.fillStyle = '#ffcf54';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-8, 5.5);
      c.lineTo(-9.2, -4);
      c.lineTo(-3.8, 0.5);
      c.lineTo(0, -7.2);
      c.lineTo(3.8, 0.5);
      c.lineTo(9.2, -4);
      c.lineTo(8, 5.5);
      c.closePath();
      c.fill();
      c.stroke();
      // Twinkling cyan center gem
      const gemR = 2.0 + Math.sin(t * 5) * 0.3;
      c.fillStyle = '#7ef6ff';
      c.beginPath();
      c.arc(0, 2.0, gemR, 0, Math.PI * 2);
      c.fill();
      break;
    }
    default: {
      c.fillStyle = '#ffcf56';
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      drawStarPoly(c, 0, 0, 5, 7, 3.2);
      c.fill();
      c.stroke();
      break;
    }
  }
  c.restore();
}

/**
 * Render a bespoke sculpted, color-themed storybook nameplate plaque beneath a station.
 * ZERO plain white pills: all 11 villains have their own silhouette, decorative trim,
 * miniature left vector emblem, and crisp high-contrast DynaPuff typography!
 */
export function drawVillainNameplate(
  c: CanvasRenderingContext2D,
  enemyId: string,
  labelText: string,
  py: number,
  hovered: boolean,
  selected: boolean,
  isBoss: boolean,
  t: number,
): void {
  const theme = NAMEPLATE_THEMES[enemyId] ?? NAMEPLATE_THEMES.quad_sentinel;
  const active = hovered || selected;

  c.save();
  const fontSize = isBoss ? 15.5 : 13.5;
  c.font = `700 ${fontSize}px "DynaPuff", sans-serif`;
  const tw = c.measureText(labelText).width;

  const emblemSlot = isBoss ? 25 : 22;
  const padX = isBoss ? 34 : 28;
  const plateW = tw + emblemSlot + padX;
  const plateH = isBoss ? 32 : 27;
  const hw = plateW * 0.5;
  const hh = plateH * 0.5;
  const cy = py + hh;

  c.translate(0, cy);
  if (active) {
    const s = 1.055;
    c.scale(s, s);
  }

  // 1. Tactile 3D dark-ink bottom extrusion lip (ZERO shadowBlur!)
  c.fillStyle = INK;
  traceNameplateShape(c, theme.shape, hw, hh, 3.0);
  c.fill();

  // 2. Rich thematic linear gradient fill + crisp outer outline
  const bg = c.createLinearGradient(-hw, -hh, hw, hh);
  bg.addColorStop(0, active ? theme.hoverA : theme.gradA);
  bg.addColorStop(1, active ? theme.hoverB : theme.gradB);
  c.fillStyle = bg;
  c.strokeStyle = active ? '#ffe852' : INK;
  c.lineWidth = isBoss ? 3.2 : 2.7;
  c.lineJoin = 'round';
  traceNameplateShape(c, theme.shape, hw, hh, 0);
  c.fill();
  c.stroke();

  // If hovered/selected, re-ink outer edge thinly for storybook crispness
  if (active) {
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    traceNameplateShape(c, theme.shape, hw + 1.2, hh + 1.2, 0);
    c.stroke();
  }

  // 3. Bespoke interior surface detailing per villain archetype!
  c.save();
  traceNameplateShape(c, theme.shape, hw - 1.5, hh - 1.5, 0);
  c.clip();

  // Soft sunlit top sheen
  const sheen = c.createLinearGradient(0, -hh, 0, 2);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = sheen;
  c.fillRect(-hw - 16, -hh - 6, plateW + 32, hh + 6);

  if (theme.shape === 'origami') {
    // Faint blue graph-grid hairlines + folded corner triangle
    c.strokeStyle = 'rgba(72, 142, 232, 0.22)';
    c.lineWidth = 0.9;
    for (let gx = -hw; gx <= hw; gx += 9) {
      c.beginPath();
      c.moveTo(gx, -hh);
      c.lineTo(gx, hh);
      c.stroke();
    }
    c.fillStyle = '#9ecaf7';
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(hw - 10, -hh);
    c.lineTo(hw - 10, -hh + 10);
    c.lineTo(hw, -hh + 10);
    c.closePath();
    c.fill();
    c.stroke();
  } else if (theme.shape === 'tangram') {
    // Colorful geometric tangram corner facets!
    c.fillStyle = '#48c4ad';
    c.beginPath();
    c.moveTo(hw - 18, -hh);
    c.lineTo(hw + 8, -hh);
    c.lineTo(hw + 8, hh);
    c.closePath();
    c.fill();
    c.fillStyle = '#eb5e42';
    c.beginPath();
    c.moveTo(-hw - 8, -hh);
    c.lineTo(-hw + 14, -hh);
    c.lineTo(-hw - 8, hh);
    c.closePath();
    c.fill();
  } else if (theme.shape === 'adobe') {
    // Southwestern turquoise accent bar along bottom rim
    c.strokeStyle = '#1f9e99';
    c.lineWidth = 2.4;
    c.setLineDash([5, 4]);
    c.beginPath();
    c.moveTo(-hw + 10, hh - 3);
    c.lineTo(hw - 10, hh - 3);
    c.stroke();
    c.setLineDash([]);
  } else if (theme.shape === 'crystalhex') {
    // Faceted diagonal specular ice band
    c.fillStyle = 'rgba(255, 255, 255, 0.45)';
    c.beginPath();
    c.moveTo(-hw * 0.45, -hh);
    c.lineTo(-hw * 0.15, -hh);
    c.lineTo(-hw * 0.35, hh);
    c.lineTo(-hw * 0.65, hh);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Inner gilded / thematic trim border
  c.strokeStyle = theme.trim;
  c.lineWidth = isBoss ? 1.8 : 1.35;
  traceNameplateShape(c, theme.shape, hw - 3.6, hh - 3.2, 0);
  c.stroke();

  // Corner brass rivets / folk dots / twinkling cyan star pins
  if (theme.shape === 'ticket' || theme.shape === 'gearplate') {
    c.fillStyle = '#ffe06b';
    c.strokeStyle = INK;
    c.lineWidth = 1.0;
    for (const [rx, ry] of [
      [-hw + 7, -hh + 6],
      [hw - 7, -hh + 6],
      [-hw + 7, hh - 6],
      [hw - 7, hh - 6],
    ] as const) {
      c.beginPath();
      c.arc(rx, ry, 1.9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  } else if (theme.shape === 'royalboss') {
    // Twinkling cyan 4-point star pins flanking both ends of Boss banner!
    const sp = 4.8 + Math.sin(t * 5.2) * 0.9;
    drawSparkle4(c, -hw - 3, 0, sp, '#82f7ff', INK);
    drawSparkle4(c, hw + 3, 0, sp, '#82f7ff', INK);
  }

  // 4. Crisp Miniature Thematic Left Emblem + High-Contrast DynaPuff Text
  const contentW = emblemSlot + tw;
  const startX = -contentW * 0.5;
  const emblemX = startX + emblemSlot * 0.42;
  const textX = startX + emblemSlot;

  drawNameplateEmblem(c, enemyId, emblemX, 0, t);

  c.font = `700 ${fontSize}px "DynaPuff", sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  if (theme.textStroke) {
    c.strokeStyle = theme.textStroke;
    c.lineWidth = isBoss ? 4.0 : 3.4;
    c.lineJoin = 'round';
    c.strokeText(labelText, textX, 0.8);
  }
  c.fillStyle = theme.textColor;
  c.fillText(labelText, textX, 0.8);

  c.restore();
}
