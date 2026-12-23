/**
 * 3 Istana 2.5D 6-Lapisan Wilayah Heinos · Dedot: Derail the Error
 *   1. `cubic_anomaly`      - Zephyrion IX  (Hanggar Kincir & Menara Origami Zephyrion)
 *   2. `harmonic_resonator` - Mekatron Kael (Bengkel Pegas & Menara Tesla Kael)
 *   3. `trig_root`          - El Solario    (Teras Ngarai Terakota & Jam Matahari El Solario)
 *
 * Setiap istana dibangun dalam 6 lapisan kedalaman independen dengan perspektif
 * sudut 2-titik serong (`buildAngledCornerWalls`), objek 3D berdiri bebas berbayangan,
 * lantai pijakan terkunci 0.00x, dan bingkai langit-langit depan -0.26x.
 */

import {
  ARENA_INK,
  buildAngledCornerWalls,
  carvePerspectiveArchWindow,
  drawAngledPerspectiveFloor,
  drawBannerFlag,
  drawBossStageSpotlight,
  drawBossThroneDais,
  drawFreestanding3DPillar,
  drawGear,
  drawGodRay,
  drawHangingLantern,
  drawPerspectiveStoneWallTexture,
  drawPerspectiveWoodWainscot,
  drawPoly,
  drawQuad3D,
  drawRadialGlow,
  drawStar4,
  type ArenaCamera,
  type ArenaPainter6Layer,
} from './ArenaCommon.ts';

// ============================================================================
// HELPER LUKIS KHUSUS WILAYAH HEINOS (KINCIR, ORIGAMI, TESLA, KAKTUS, AMFORA)
// ============================================================================

function drawStoryCloud(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  topCol: string,
  midCol: string,
  botCol: string,
): void {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);

  const puffs: Array<[number, number, number, number]> = [
    [-68, 12, 34, 22],
    [-34, -4, 42, 30],
    [8, -14, 48, 34],
    [52, -2, 38, 28],
    [82, 14, 28, 20],
    [0, 14, 88, 20],
  ];

  // Bayangan bawah awan
  c.fillStyle = botCol;
  for (const [x, y, rx, ry] of puffs) {
    c.beginPath();
    c.ellipse(x, y + 6, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Badan awan tengah
  c.fillStyle = midCol;
  for (const [x, y, rx, ry] of puffs) {
    c.beginPath();
    c.ellipse(x, y, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Sorotan hangat puncak awan
  c.fillStyle = topCol;
  for (const [x, y, rx, ry] of puffs.slice(0, 5)) {
    c.beginPath();
    c.ellipse(x - 3, y - 5, rx * 0.72, ry * 0.56, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawHeinosWindmillTower(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
): void {
  c.save();
  c.translate(bx, by);
  c.scale(scale, scale);

  // Menara batu & kayu meruncing dengan sisi terang-gelap 3D
  const bodyG = c.createLinearGradient(-34, 0, 34, 0);
  bodyG.addColorStop(0, '#f4e1b8');
  bodyG.addColorStop(0.58, '#d9b578');
  bodyG.addColorStop(1, '#9c7344');
  drawPoly(
    c,
    [
      [-34, 0],
      [-21, -108],
      [21, -108],
      [34, 0],
    ],
    bodyG,
    ARENA_INK,
    2.2,
  );

  // Pita sabuk kayu melintang & blok batu sudut
  c.strokeStyle = 'rgba(72, 42, 22, 0.35)';
  c.lineWidth = 1.6;
  for (const y of [-28, -56, -82]) {
    const hw = 34 - ((-y) / 108) * 13;
    c.beginPath();
    c.moveTo(-hw, y);
    c.lineTo(hw, y);
    c.stroke();
  }

  // Balkon kayu melingkar dengan pagar mini
  drawPoly(
    c,
    [
      [-30, -76],
      [30, -76],
      [26, -68],
      [-26, -68],
    ],
    '#8c5530',
    ARENA_INK,
    1.8,
  );
  c.strokeStyle = '#5c3318';
  c.lineWidth = 1.6;
  for (let x = -24; x <= 24; x += 8) {
    c.beginPath();
    c.moveTo(x, -76);
    c.lineTo(x, -85);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-28, -85);
  c.lineTo(28, -85);
  c.stroke();

  // Jendela lengkung kecil bercahaya hangat
  c.fillStyle = '#ffe99d';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-8, -52, 16, 20, [8, 8, 2, 2]);
  c.fill();
  c.stroke();

  // Atap kubah kerucut terakota-zaitun bersirap
  const roofG = c.createLinearGradient(-28, -142, 28, -104);
  roofG.addColorStop(0, '#c85a3a');
  roofG.addColorStop(0.55, '#9d3b28');
  roofG.addColorStop(1, '#68221b');
  drawPoly(
    c,
    [
      [-27, -106],
      [0, -146],
      [27, -106],
    ],
    roofG,
    ARENA_INK,
    2.2,
  );
  // Puncak kuningan
  c.fillStyle = '#ffcf56';
  c.beginPath();
  c.arc(0, -147, 4.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

function drawWindmillSails(
  c: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  radius: number,
  rot: number,
): void {
  c.save();
  c.translate(hx, hy);
  c.rotate(rot);
  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);
    // Rangka utama baling-baling kayu
    c.fillStyle = '#704022';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.6;
    c.fillRect(-2.5, -radius, 5, radius);
    c.strokeRect(-2.5, -radius, 5, radius);

    // Layar kain krem-kuning berpita kisi kayu
    const sailW = radius * 0.25;
    c.fillStyle = 'rgba(255, 246, 222, 0.90)';
    c.strokeStyle = '#8b5732';
    c.lineWidth = 1.3;
    c.beginPath();
    c.roundRect(2.5, -radius + 5, sailW, radius * 0.78, 3);
    c.fill();
    c.stroke();

    // Kisi-kisi bilah layar
    for (let k = 1; k <= 4; k++) {
      const sy = -radius + 5 + (radius * 0.78 * k) / 5;
      c.beginPath();
      c.moveTo(2.5, sy);
      c.lineTo(2.5 + sailW, sy);
      c.stroke();
    }
    c.restore();
  }
  // Poros hub kuningan tengah
  c.fillStyle = '#ffcf56';
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, Math.max(5, radius * 0.10), 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

function drawOrigamiCrane(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  colLight: string,
  colShade: string,
  colAccent: string,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);

  // Sayap belakang terbayang
  drawPoly(
    c,
    [
      [-8, -2],
      [6, -30],
      [26, -12],
      [6, 4],
    ],
    colShade,
    ARENA_INK,
    1.8,
  );
  // Badan berlian lipatan
  drawPoly(
    c,
    [
      [-26, 2],
      [-4, -10],
      [18, 2],
      [-2, 14],
    ],
    colLight,
    ARENA_INK,
    1.9,
  );
  // Leher & kepala menunjuk kiri
  drawPoly(
    c,
    [
      [-22, 2],
      [-38, -16],
      [-32, -19],
      [-16, -4],
    ],
    colAccent,
    ARENA_INK,
    1.8,
  );
  drawPoly(
    c,
    [
      [-38, -16],
      [-47, -11],
      [-35, -10],
    ],
    colLight,
    ARENA_INK,
    1.6,
  );
  // Ekor runcing ke kanan atas
  drawPoly(
    c,
    [
      [14, 2],
      [38, -22],
      [28, 4],
    ],
    colAccent,
    ARENA_INK,
    1.8,
  );
  // Sayap depan cerah melintang
  drawPoly(
    c,
    [
      [-10, 4],
      [-2, -26],
      [22, -6],
      [4, 10],
    ],
    colLight,
    ARENA_INK,
    1.9,
  );
  // Garis lipatan origami cyan halus
  c.strokeStyle = 'rgba(42, 162, 218, 0.55)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-2, -25);
  c.lineTo(4, 9);
  c.stroke();
  c.restore();
}

function drawTeslaTower(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  h: number,
  w: number,
): void {
  c.save();
  // Bayangan jatuh menara ke dinding belakang
  c.fillStyle = 'rgba(10, 5, 22, 0.36)';
  c.fillRect(bx - w * 0.45 + 12, by - h + 12, w * 0.95, h - 10);

  // Alas perunggu berpaku keling 2 undakan
  drawPoly(
    c,
    [
      [bx - w * 0.62, by],
      [bx + w * 0.62, by],
      [bx + w * 0.50, by - h * 0.12],
      [bx - w * 0.50, by - h * 0.12],
    ],
    '#6d4834',
    ARENA_INK,
    2.2,
  );
  drawPoly(
    c,
    [
      [bx - w * 0.46, by - h * 0.12],
      [bx + w * 0.46, by - h * 0.12],
      [bx + w * 0.34, by - h * 0.22],
      [bx - w * 0.34, by - h * 0.22],
    ],
    '#a06938',
    ARENA_INK,
    2,
  );

  // Batang kumparan tembaga berlilit kawat rapat
  const coilTop = by - h * 0.78;
  const coilBot = by - h * 0.22;
  const cg = c.createLinearGradient(bx - w * 0.3, coilTop, bx + w * 0.3, coilTop);
  cg.addColorStop(0, '#964c24');
  cg.addColorStop(0.35, '#f2a452');
  cg.addColorStop(0.7, '#c76c2e');
  cg.addColorStop(1, '#5c2a16');
  c.fillStyle = cg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(bx - w * 0.28, coilTop, w * 0.56, coilBot - coilTop, 5);
  c.fill();
  c.stroke();

  // Garis lilitan kawat tembaga mikroskopis
  c.strokeStyle = 'rgba(54, 22, 10, 0.55)';
  c.lineWidth = 1.4;
  for (let y = coilTop + 6; y < coilBot - 4; y += 6.5) {
    c.beginPath();
    c.moveTo(bx - w * 0.28, y);
    c.lineTo(bx + w * 0.28, y);
    c.stroke();
  }

  // 3 Cincin isolator keramik bercahaya biru-sian
  for (let i = 0; i < 3; i++) {
    const iy = coilTop - 4 - i * (h * 0.062);
    const irx = w * (0.44 - i * 0.04);
    drawRadialGlow(c, bx, iy, 2, irx * 1.4, 'rgba(92, 232, 255, 0.38)', 'rgba(92, 232, 255, 0)');
    c.fillStyle = '#8ef0ff';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.ellipse(bx, iy, irx, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Puncak bola toroid kuningan mengilap
  const topY = by - h * 0.94;
  const tg = c.createRadialGradient(bx - w * 0.14, topY - 6, 3, bx, topY, w * 0.52);
  tg.addColorStop(0, '#fff7cf');
  tg.addColorStop(0.42, '#ffcf56');
  tg.addColorStop(0.85, '#b87020');
  tg.addColorStop(1, '#5c3410');
  c.fillStyle = tg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(bx, topY, w * 0.48, h * 0.075, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

function drawBloomingPottedCactus(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale: number,
  bloomColor: string,
): void {
  c.save();
  c.translate(bx, by);
  c.scale(scale, scale);

  // Bayangan kontak pot
  c.fillStyle = 'rgba(20, 8, 12, 0.36)';
  c.beginPath();
  c.ellipse(0, 2, 24, 7, 0, 0, Math.PI * 2);
  c.fill();

  // Batang kaktus hijau zamrud bergaris rusuk + 2 lengan lucu
  const cg = c.createLinearGradient(-16, -68, 16, -24);
  cg.addColorStop(0, '#4be08a');
  cg.addColorStop(0.55, '#25a361');
  cg.addColorStop(1, '#14623d');
  c.fillStyle = cg;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 2.2;

  // Lengan kiri
  c.beginPath();
  c.moveTo(-10, -40);
  c.quadraticCurveTo(-28, -40, -28, -56);
  c.quadraticCurveTo(-28, -66, -20, -66);
  c.quadraticCurveTo(-13, -66, -13, -55);
  c.lineTo(-13, -47);
  c.closePath();
  c.fill();
  c.stroke();

  // Lengan kanan
  c.beginPath();
  c.moveTo(10, -45);
  c.quadraticCurveTo(27, -45, 27, -60);
  c.quadraticCurveTo(27, -70, 19, -70);
  c.quadraticCurveTo(12, -70, 12, -59);
  c.lineTo(12, -52);
  c.closePath();
  c.fill();
  c.stroke();

  // Batang utama
  c.beginPath();
  c.roundRect(-14, -78, 28, 56, [14, 14, 4, 4]);
  c.fill();
  c.stroke();

  // Rusuk vertikal kaktus
  c.strokeStyle = 'rgba(14, 58, 34, 0.45)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-5, -74);
  c.lineTo(-5, -24);
  c.moveTo(5, -74);
  c.lineTo(5, -24);
  c.stroke();

  // Bunga kaktus bermekaran di puncak
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8;
    c.fillStyle = bloomColor;
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(Math.cos(a) * 9, -82 + Math.sin(a) * 6, 7.5, 4.5, a, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#ffe066';
  c.beginPath();
  c.arc(0, -82, 4.8, 0, Math.PI * 2);
  c.fill();

  // Pot terakota bermotif zigzag pirus-emas
  const potG = c.createLinearGradient(-22, -26, 22, 0);
  potG.addColorStop(0, '#e37b4b');
  potG.addColorStop(0.55, '#b84b2c');
  potG.addColorStop(1, '#752919');
  drawPoly(
    c,
    [
      [-21, -26],
      [21, -26],
      [15, 0],
      [-15, 0],
    ],
    potG,
    ARENA_INK,
    2.2,
  );
  // Bibir pot terakota menonjol
  c.fillStyle = '#e88b5a';
  c.beginPath();
  c.roundRect(-24, -32, 48, 8, 3);
  c.fill();
  c.stroke();
  // Motif zigzag pirus pada pot
  c.strokeStyle = '#5ee8d8';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-16, -13);
  c.lineTo(-10, -19);
  c.lineTo(-4, -13);
  c.lineTo(2, -19);
  c.lineTo(8, -13);
  c.lineTo(14, -19);
  c.stroke();
  c.restore();
}

function drawSaguaroSilhouette(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  h: number,
  bodyCol: string,
  rimCol: string,
): void {
  const w = h * 0.16;
  c.save();
  c.fillStyle = bodyCol;
  c.strokeStyle = ARENA_INK;
  c.lineWidth = 1.6;

  // Batang utama + lengan kiri & kanan bertingkat
  c.beginPath();
  c.roundRect(bx - w * 0.5, by - h, w, h, [w * 0.5, w * 0.5, 2, 2]);
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(bx - w * 0.35, by - h * 0.44);
  c.quadraticCurveTo(bx - w * 2.1, by - h * 0.44, bx - w * 2.1, by - h * 0.72);
  c.quadraticCurveTo(bx - w * 2.1, by - h * 0.82, bx - w * 1.55, by - h * 0.82);
  c.quadraticCurveTo(bx - w * 1.1, by - h * 0.82, bx - w * 1.1, by - h * 0.68);
  c.lineTo(bx - w * 1.1, by - h * 0.54);
  c.lineTo(bx - w * 0.35, by - h * 0.54);
  c.closePath();
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(bx + w * 0.35, by - h * 0.56);
  c.quadraticCurveTo(bx + w * 2.0, by - h * 0.56, bx + w * 2.0, by - h * 0.80);
  c.quadraticCurveTo(bx + w * 2.0, by - h * 0.90, bx + w * 1.48, by - h * 0.90);
  c.quadraticCurveTo(bx + w * 1.05, by - h * 0.90, bx + w * 1.05, by - h * 0.76);
  c.lineTo(bx + w * 1.05, by - h * 0.65);
  c.lineTo(bx + w * 0.35, by - h * 0.65);
  c.closePath();
  c.fill();
  c.stroke();

  // Sorotan cahaya matahari gurun di tepi batang
  c.strokeStyle = rimCol;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(bx - w * 0.25, by - h * 0.94);
  c.lineTo(bx - w * 0.25, by - h * 0.12);
  c.stroke();
  c.restore();
}

// ============================================================================
// 1. ZEPHYRION IX · HANGGAR KINCIR & MENARA ORIGAMI ZEPHYRION (HEINOS)
// ============================================================================

const cubic_anomaly: ArenaPainter6Layer = {
  paintFarSky(c, cam) {
    const h = cam.floorHorizonY + 90;
    const skyG = c.createLinearGradient(0, -30, 0, h);
    skyG.addColorStop(0, '#2a6bc4');
    skyG.addColorStop(0.38, '#5ea8eb');
    skyG.addColorStop(0.74, '#a8e0fa');
    skyG.addColorStop(1, '#f8ecc6');
    c.fillStyle = skyG;
    c.fillRect(-70, -30, cam.width + 140, h + 40);

    // Matahari pagi lembut di kiri-tengah langit
    drawRadialGlow(c, cam.width * 0.44, 72, 16, 220, 'rgba(255, 250, 212, 0.92)', 'rgba(255, 232, 168, 0)');
    c.fillStyle = '#fffce2';
    c.beginPath();
    c.arc(cam.width * 0.44, 72, 34, 0, Math.PI * 2);
    c.fill();

    // Pita aliran angin emas-putih tipis di langit tinggi
    c.save();
    c.strokeStyle = 'rgba(255, 252, 235, 0.34)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = 66 + i * 44;
      c.beginPath();
      c.moveTo(-40, y);
      c.bezierCurveTo(cam.width * 0.30, y - 24, cam.width * 0.65, y + 26, cam.width + 60, y - 12);
      c.stroke();
    }
    c.restore();

    // Awan cumulus berlapis volumetrik
    drawStoryCloud(c, cam.width * 0.22, 108, 1.05, '#ffffff', '#edf7ff', '#bfdcf5');
    drawStoryCloud(c, cam.width * 0.56, 86, 1.22, '#fffdf5', '#edf7ff', '#b9d6f2');
    drawStoryCloud(c, cam.width * 0.84, 118, 0.95, '#ffffff', '#e8f4ff', '#b4d1ee');
  },

  paintNearVista(c, cam) {
    // Tinggi horizon pemandangan diselaraskan tepat di dalam lengkungan jendela kolonnade (v = 0.14..0.56)
    const base = cam.floorHorizonY - 32;

    // Lapisan pegunungan & bukit zaitun-biru jauh (aerial perspective)
    c.fillStyle = '#7ba69e';
    c.beginPath();
    c.moveTo(-54, base + 120);
    c.lineTo(-54, base - 26);
    c.quadraticCurveTo(cam.width * 0.16, base - 148, cam.width * 0.36, base - 98);
    c.quadraticCurveTo(cam.width * 0.58, base - 168, cam.width * 0.80, base - 108);
    c.quadraticCurveTo(cam.width * 0.95, base - 138, cam.width + 54, base - 88);
    c.lineTo(cam.width + 54, base + 120);
    c.closePath();
    c.fill();

    // Lapisan perbukitan zaitun-emas Heinos berundak tinggi
    const hillG = c.createLinearGradient(0, base - 125, 0, base + 40);
    hillG.addColorStop(0, '#cfd160');
    hillG.addColorStop(0.42, '#92ab44');
    hillG.addColorStop(1, '#587432');
    c.fillStyle = hillG;
    c.strokeStyle = '#384c24';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-54, base + 120);
    c.lineTo(-54, base - 20);
    c.bezierCurveTo(cam.width * 0.14, base - 96, cam.width * 0.28, base - 108, cam.width * 0.44, base - 64);
    c.bezierCurveTo(cam.width * 0.62, base - 118, cam.width * 0.82, base - 98, cam.width + 54, base - 48);
    c.lineTo(cam.width + 54, base + 120);
    c.closePath();
    c.fill();
    c.stroke();

    // Jalur terasering ladang zaitun & pagar kayu mini di lereng
    c.strokeStyle = 'rgba(246, 236, 156, 0.48)';
    c.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const dy = 14 + i * 20;
      c.beginPath();
      c.moveTo(-30, base - 76 + dy);
      c.quadraticCurveTo(cam.width * 0.42, base - 96 + dy, cam.width + 40, base - 58 + dy);
      c.stroke();
    }

    // 2 Menara Kincir Angin Heinos berdiri megah tepat di bingkai kedua lengkungan jendela!
    drawHeinosWindmillTower(c, cam.width * 0.26, base - 42, 0.86);
    drawHeinosWindmillTower(c, cam.width * 0.56, base - 48, 0.74);

    // Desa rumah kayu terakota mini di lembah antara kincir
    const cottages: Array<[number, number, number]> = [
      [cam.width * 0.37, base - 38, 0.85],
      [cam.width * 0.41, base - 30, 0.72],
      [cam.width * 0.66, base - 44, 0.78],
    ];
    for (const [hx, hy, hs] of cottages) {
      c.save();
      c.translate(hx, hy);
      c.scale(hs, hs);
      c.fillStyle = '#f6ebd2';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.fillRect(-14, -18, 28, 18);
      c.strokeRect(-14, -18, 28, 18);
      drawPoly(c, [[-18, -17], [0, -32], [18, -17]], '#c95a3c', ARENA_INK, 1.6);
      c.fillStyle = '#ffe596';
      c.fillRect(-4, -12, 8, 8);
      c.restore();
    }

    // Gugusan pohon zaitun & cemara berlapis di lereng depan
    const trees = [
      [cam.width * 0.16, base - 18, 26],
      [cam.width * 0.33, base - 24, 22],
      [cam.width * 0.47, base - 22, 26],
      [cam.width * 0.63, base - 26, 24],
      [cam.width * 0.74, base - 22, 22],
    ];
    for (const [tx, ty, r] of trees) {
      c.fillStyle = '#5c3c24';
      c.fillRect(tx - 3.5, ty - 6, 7, 22);
      c.fillStyle = '#4e7532';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(tx - r * 0.42, ty - 10, r * 0.62, 0, Math.PI * 2);
      c.arc(tx + r * 0.42, ty - 8, r * 0.58, 0, Math.PI * 2);
      c.arc(tx, ty - r * 0.62, r * 0.74, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#9ec454';
      c.beginPath();
      c.arc(tx - 4, ty - r * 0.76, r * 0.42, 0, Math.PI * 2);
      c.fill();
    }
  },

  paintBackWall(c, cam) {
    const { leftPts, rightPts, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // Dinding kiri-belakang (kayu cedar hangat bertekstur)
    const lG = c.createLinearGradient(leftPts[0][0], 0, leftPts[1][0], 0);
    lG.addColorStop(0, '#5a3b28');
    lG.addColorStop(0.55, '#8c5e3c');
    lG.addColorStop(1, '#754c30');
    drawPoly(c, leftPts, lG, ARENA_INK, 2.4);

    // Dinding kanan takhta Zephyrion (cedar teduh + panel biru Prussian kontras)
    const rG = c.createLinearGradient(rightPts[0][0], 0, rightPts[1][0], 0);
    rG.addColorStop(0, '#50372b');
    rG.addColorStop(0.5, '#3b2b3d');
    rG.addColorStop(1, '#2a1d32');
    drawPoly(c, rightPts, rG, ARENA_INK, 2.4);

    // Tekstur papan kayu cedar halus pada dinding kiri
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      8,
      7,
      'rgba(48, 24, 14, 0.24)',
      'rgba(255, 224, 168, 0.08)',
      'rgba(36, 16, 10, 0.10)',
    );

    // Wainscoting papan cedar + biru blueprint di dasar kedua dinding (v = 0.14 agar jendela lapang)
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.14, 11, '#69442b', '#4d301d', '#d9a452');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.14, 8, '#22385c', '#172742', '#70c8e8');

    // Balok lis mahkota kayu cedar & paku kuningan di bagian atas dinding terlihat (v = 0.56..0.60)
    const drawCrownTrim = (wp: (u: number, v: number) => { x: number; y: number }) => {
      const c0 = wp(0, 0.555);
      const c1 = wp(1, 0.555);
      const c2 = wp(1, 0.595);
      const c3 = wp(0, 0.595);
      drawPoly(
        c,
        [
          [c0.x, c0.y],
          [c1.x, c1.y],
          [c2.x, c2.y],
          [c3.x, c3.y],
        ],
        '#57341e',
        ARENA_INK,
        2,
      );
      c.strokeStyle = '#e5b85c';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(c0.x, c0.y);
      c.lineTo(c1.x, c1.y);
      c.stroke();
    };
    drawCrownTrim(leftWallPoint);
    drawCrownTrim(rightWallPoint);

    // 2 Lengkungan Panorama Kolonnade Besar di dinding kiri-belakang (puncak lengkung pas di v = 0.54!)
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.21,
      0.56,
      0.14,
      0.54,
      '#4a2e1c',
      '#b67d46',
      '#f2d394',
      'rgba(104, 62, 32, 0.72)',
      2,
      2,
      'left',
    );
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.61,
      0.95,
      0.14,
      0.54,
      '#4a2e1c',
      '#b67d46',
      '#f2d394',
      'rgba(104, 62, 32, 0.72)',
      2,
      2,
      'left',
    );

    // Jendela lengkung langit di sisi kanan takhta
    carvePerspectiveArchWindow(
      c,
      rightWallPoint,
      0.53,
      0.86,
      0.15,
      0.53,
      '#1a2c4a',
      '#b67d46',
      '#7ee0ff',
      'rgba(32, 68, 114, 0.80)',
      2,
      2,
      'right',
    );

    // Relung Takhta Blueprint Biru Prussian tepat di belakang Zephyrion IX (v = 0.12..0.52!)
    const aBL = rightWallPoint(0.06, 0.12);
    const aBR = rightWallPoint(0.50, 0.12);
    const aTR = rightWallPoint(0.50, 0.52);
    const aTL = rightWallPoint(0.06, 0.52);
    const alcG = c.createLinearGradient(aTL.x, aTL.y, aBR.x, aBR.y);
    alcG.addColorStop(0, '#13284d');
    alcG.addColorStop(0.5, '#1d3e72');
    alcG.addColorStop(1, '#0f1e38');
    drawPoly(
      c,
      [
        [aBL.x, aBL.y],
        [aBR.x, aBR.y],
        [aTR.x, aTR.y],
        [aTL.x, aTL.y],
      ],
      alcG,
      '#e5b85c',
      3.2,
    );
    // Kisi kertas blueprint halus & lingkaran diagram aerodinamika di belakang Zephyrion
    c.save();
    c.strokeStyle = 'rgba(130, 224, 255, 0.24)';
    c.lineWidth = 1.2;
    for (let k = 1; k <= 5; k++) {
      const f = k / 6;
      const p0 = rightWallPoint(0.06 + 0.44 * f, 0.13);
      const p1 = rightWallPoint(0.06 + 0.44 * f, 0.51);
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();
    }
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      const q0 = rightWallPoint(0.07, 0.12 + 0.40 * f);
      const q1 = rightWallPoint(0.49, 0.12 + 0.40 * f);
      c.beginPath();
      c.moveTo(q0.x, q0.y);
      c.lineTo(q1.x, q1.y);
      c.stroke();
    }
    const cMid = rightWallPoint(0.28, 0.33);
    c.strokeStyle = 'rgba(138, 230, 255, 0.52)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cMid.x, cMid.y, 46, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(cMid.x, cMid.y, 64, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    // Papan Blueprint Kurva Kubik di dinding kiri depan (v = 0.16..0.48 sepenuhnya terlihat!)
    const bpBL = leftWallPoint(0.03, 0.16);
    const bpBR = leftWallPoint(0.185, 0.16);
    const bpTR = leftWallPoint(0.185, 0.48);
    const bpTL = leftWallPoint(0.03, 0.48);
    drawPoly(
      c,
      [
        [bpBL.x, bpBL.y],
        [bpBR.x, bpBR.y],
        [bpTR.x, bpTR.y],
        [bpTL.x, bpTL.y],
      ],
      '#173566',
      '#e5b85c',
      3,
    );
    // Kisi blueprint + kurva kubik x^3 - 2x - 5 + pin kuning sudut
    c.save();
    c.strokeStyle = 'rgba(130, 224, 255, 0.24)';
    c.lineWidth = 1;
    for (let k = 1; k <= 3; k++) {
      const a0 = leftWallPoint(0.03 + 0.155 * (k / 4), 0.17);
      const a1 = leftWallPoint(0.03 + 0.155 * (k / 4), 0.47);
      c.beginPath();
      c.moveTo(a0.x, a0.y);
      c.lineTo(a1.x, a1.y);
      c.stroke();
    }
    c.strokeStyle = '#92ecff';
    c.lineWidth = 2.4;
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const u = 0.045 + f * 0.125;
      const v = 0.32 + Math.sin((f - 0.5) * Math.PI * 1.45) * 0.095;
      const pt = leftWallPoint(u, v);
      if (i === 0) c.moveTo(pt.x, pt.y);
      else c.lineTo(pt.x, pt.y);
    }
    c.stroke();
    c.fillStyle = '#ffcf56';
    for (const [pu, pv] of [[0.042, 0.46], [0.173, 0.46], [0.042, 0.18], [0.173, 0.18]]) {
      const pin = leftWallPoint(pu, pv);
      c.beginPath();
      c.arc(pin.x, pin.y, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  },

  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // 4 Pilar Kayu Cedar 3D Berdiri Bebas dengan ketebalan, siku kuda-kuda & bayangan jatuh!
    const pillars: Array<[number, number, number, 1 | -1]> = [
      [leftWallPoint(0.195, 0).x, -16, leftWallPoint(0.195, 0).y + 8, 1],
      [leftWallPoint(0.585, 0).x, -16, leftWallPoint(0.585, 0).y + 8, 1],
      [leftWallPoint(0.985, 0).x, -16, leftWallPoint(0.985, 0).y + 8, -1],
      [rightWallPoint(0.515, 0).x, -16, rightWallPoint(0.515, 0).y + 8, -1],
    ];
    for (const [px, topY, botY, dir] of pillars) {
      drawFreestanding3DPillar(c, px, topY, botY, 26, 12, dir, '#d49a5d', '#9e6536', '#613a1e', '#e8be6c', false);
      // Siku penyangga diagonal kayu kuda-kuda (corbel brace) di bagian atas tiap pilar
      drawPoly(
        c,
        [
          [px - 12, topY + 72],
          [px - 44, topY + 20],
          [px - 28, topY + 20],
          [px - 12, topY + 50],
        ],
        '#8b552e',
        ARENA_INK,
        1.8,
      );
      drawPoly(
        c,
        [
          [px + 12, topY + 72],
          [px + 44, topY + 20],
          [px + 28, topY + 20],
          [px + 12, topY + 50],
        ],
        '#8b552e',
        ARENA_INK,
        1.8,
      );
    }

    // Pagar balkon kayu berukir berdiri di sepanjang ambang kolonnade kiri (selaras sill v = 0.14)
    const r0 = leftWallPoint(0.21, 0.185);
    const r1 = leftWallPoint(0.95, 0.185);
    const rb0 = leftWallPoint(0.21, 0.11);
    const rb1 = leftWallPoint(0.95, 0.11);
    c.save();
    c.strokeStyle = '#d49a5d';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(r0.x, r0.y);
    c.lineTo(r1.x, r1.y);
    c.stroke();
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.stroke();
    for (let i = 0; i <= 20; i++) {
      const f = i / 20;
      const tx = r0.x + (r1.x - r0.x) * f;
      const ty = r0.y + (r1.y - r0.y) * f;
      const bx = rb0.x + (rb1.x - rb0.x) * f;
      const by = rb0.y + (rb1.y - rb0.y) * f;
      c.strokeStyle = '#9e6536';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(bx, by);
      c.stroke();
    }
    c.restore();

    // Meja Arsitek 3D berdiri bebas di sisi kiri dengan blueprint, penggaris T & model pesawat kertas
    const deskBase = leftWallPoint(0.105, 0);
    c.save();
    c.fillStyle = 'rgba(14, 6, 22, 0.38)';
    c.beginPath();
    c.ellipse(deskBase.x + 12, deskBase.y + 8, 72, 18, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#6b3f22';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.fillRect(deskBase.x - 50, deskBase.y - 58, 12, 62);
    c.strokeRect(deskBase.x - 50, deskBase.y - 58, 12, 62);
    c.fillRect(deskBase.x + 38, deskBase.y - 58, 12, 62);
    c.strokeRect(deskBase.x + 38, deskBase.y - 58, 12, 62);
    drawPoly(
      c,
      [
        [deskBase.x - 62, deskBase.y - 54],
        [deskBase.x + 62, deskBase.y - 54],
        [deskBase.x + 52, deskBase.y - 84],
        [deskBase.x - 52, deskBase.y - 84],
      ],
      '#e8c488',
      ARENA_INK,
      2.2,
    );
    drawPoly(
      c,
      [
        [deskBase.x - 44, deskBase.y - 58],
        [deskBase.x + 32, deskBase.y - 58],
        [deskBase.x + 26, deskBase.y - 79],
        [deskBase.x - 38, deskBase.y - 79],
      ],
      '#24569e',
      '#a8e8ff',
      1.6,
    );
    // Mini pesawat origami di atas meja arsitek
    drawPoly(
      c,
      [
        [deskBase.x - 24, deskBase.y - 70],
        [deskBase.x + 14, deskBase.y - 78],
        [deskBase.x - 8, deskBase.y - 62],
      ],
      '#ffffff',
      ARENA_INK,
      1.6,
    );
    // Gulungan kertas putih berpita merah
    c.fillStyle = '#fff9ec';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.roundRect(deskBase.x + 30, deskBase.y - 74, 24, 11, 4);
    c.fill();
    c.stroke();
    c.restore();

    // Lentera hanggar kuningan gantung & panji origami biru-emas di dinding kanan (v = 0.50!)
    const banPt = rightWallPoint(0.89, 0.50);
    drawBannerFlag(c, banPt.x, banPt.y, 40, 102, '#2060a8', '#12386b', '#ffcf56', 'star');
    drawHangingLantern(c, leftWallPoint(0.38, 0.54).x, -6, 36, 0.86, '#5c361e', 'rgba(255, 224, 138, 0.45)');
    drawHangingLantern(c, leftWallPoint(0.78, 0.54).x, -6, 42, 0.78, '#5c361e', 'rgba(255, 224, 138, 0.45)');
  },

  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      290,
      '#69462f',
      '#845a3b',
      '#4f3222',
      'rgba(34, 18, 12, 0.34)',
      '#583520',
      '#dfae62',
      16,
      9,
    );

    // Pantulan cahaya biru-emas dari jendela kolonnade jatuh miring di lantai cedar
    drawQuad3D(
      c,
      cam,
      [
        [-420, 0, 720],
        [-80, 0, 790],
        [140, 0, 340],
        [-260, 0, 260],
      ],
      'rgba(186, 236, 255, 0.10)',
      null,
    );
    drawQuad3D(
      c,
      cam,
      [
        [-20, 0, 810],
        [240, 0, 845],
        [460, 0, 410],
        [160, 0, 360],
      ],
      'rgba(255, 244, 198, 0.11)',
      null,
    );

    // Mawar Kompas Angin 16-Arah Raksasa tertanam perspektif di lantai tengah
    const center = cam.proj(120, 0, 440);
    const edgeR = cam.proj(385, 0, 440);
    const edgeF = cam.proj(120, 0, 200);
    const rx = Math.max(80, Math.abs(edgeR.x - center.x));
    const ry = Math.max(26, Math.abs(edgeF.y - center.y));

    c.save();
    c.translate(center.x, center.y);
    c.scale(1, ry / rx);

    const discG = c.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    discG.addColorStop(0, 'rgba(34, 72, 122, 0.88)');
    discG.addColorStop(0.76, 'rgba(22, 44, 78, 0.84)');
    discG.addColorStop(1, 'rgba(16, 28, 52, 0.72)');
    c.fillStyle = discG;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.fill();

    // Cincin kuningan ganda bertakik derajat
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 4.2;
    c.stroke();
    c.strokeStyle = 'rgba(136, 232, 255, 0.65)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, rx * 0.86, 0, Math.PI * 2);
    c.stroke();

    // 16 jarum mawar kompas 2-nada
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const len = i % 4 === 0 ? rx * 0.86 : i % 2 === 0 ? rx * 0.66 : rx * 0.44;
      const wid = i % 4 === 0 ? 18 : i % 2 === 0 ? 11 : 6;
      c.save();
      c.rotate(a);
      drawPoly(
        c,
        [
          [0, 0],
          [len, 0],
          [len * 0.24, -wid],
        ],
        i % 4 === 0 ? '#ffe182' : '#7ae8ff',
        ARENA_INK,
        1.4,
      );
      drawPoly(
        c,
        [
          [0, 0],
          [len, 0],
          [len * 0.24, wid],
        ],
        i % 4 === 0 ? '#c28024' : '#2d7fb8',
        ARENA_INK,
        1.4,
      );
      c.restore();
    }
    // Permata pirus tengah
    c.fillStyle = '#aef6ff';
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, rx * 0.13, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Podium 2-Undakan Langit Kuningan & Cyan untuk Zephyrion IX (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      192,
      104,
      26,
      '#4696cc',
      '#1e487a',
      '#6b4426',
      '#ffcf56',
      'rgba(118, 228, 255, 0.36)',
    );

    // Tong kayu penuh gulungan blueprint berdiri di lantai kiri
    const bPt = cam.proj(-640, 0, 390);
    c.save();
    c.fillStyle = 'rgba(12, 6, 20, 0.36)';
    c.beginPath();
    c.ellipse(bPt.x, bPt.y + 4, 28, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#754629';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bPt.x - 20, bPt.y - 42, 40, 44, 6);
    c.fill();
    c.stroke();
    // Pita besi tong + 3 gulungan kertas mencuat
    c.strokeStyle = '#e5b85c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(bPt.x - 20, bPt.y - 12);
    c.lineTo(bPt.x + 20, bPt.y - 12);
    c.moveTo(bPt.x - 20, bPt.y - 30);
    c.lineTo(bPt.x + 20, bPt.y - 30);
    c.stroke();
    for (const [dx, rot] of [[-8, -0.18], [1, 0.04], [9, 0.22]] as const) {
      c.save();
      c.translate(bPt.x + dx, bPt.y - 44);
      c.rotate(rot);
      c.fillStyle = '#f8f5ea';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.fillRect(-4, -22, 8, 24);
      c.strokeRect(-4, -22, 8, 24);
      c.restore();
    }
    c.restore();
  },

  paintForeFrame(c, cam) {
    // Kuda-kuda balok atap kayu cedar latar depan di sudut kiri atas & kanan atas (-0.26x parallax!)
    drawPoly(
      c,
      [
        [-32, -16],
        [245, -16],
        [170, 56],
        [-32, 134],
      ],
      '#462918',
      ARENA_INK,
      2.6,
    );
    drawPoly(
      c,
      [
        [cam.width + 32, -16],
        [cam.width - 235, -16],
        [cam.width - 155, 52],
        [cam.width + 32, 124],
      ],
      '#462918',
      ARENA_INK,
      2.6,
    );
    // Pelat sambungan kuningan & paku keling pada balok atap
    c.fillStyle = '#d49a42';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(126, 20, 34, 24, 4);
    c.roundRect(cam.width - 158, 18, 34, 24, 4);
    c.fill();
    c.stroke();
  },

  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const base = cam.floorHorizonY - 32;

    // 1. Baling-baling kincir angin berputar di balik jendela (selaras dengan nearVista -px * 34!)
    const { leftWallPoint } = buildAngledCornerWalls(cam, 290, 760);
    const clipWin = (u0: number, u1: number) => {
      const pBL = leftWallPoint(u0, 0.14);
      const pTL = leftWallPoint(u0, 0.54);
      const pTR = leftWallPoint(u1, 0.54);
      const pBR = leftWallPoint(u1, 0.14);
      c.beginPath();
      c.moveTo(pBL.x - px * 20, pBL.y);
      c.lineTo(pTL.x - px * 20, pTL.y);
      c.lineTo(pTR.x - px * 20, pTR.y);
      c.lineTo(pBR.x - px * 20, pBR.y);
      c.closePath();
    };
    c.save();
    clipWin(0.21, 0.95);
    c.clip();
    drawWindmillSails(c, cam.width * 0.26 - px * 34, base - 42 - 110 * 0.86, 58, animT * 0.68);
    drawWindmillSails(c, cam.width * 0.56 - px * 34, base - 48 - 110 * 0.74, 48, -animT * 0.56 + 0.4);

    // 3 pesawat origami mini meluncur melintasi langit jauh
    for (let i = 0; i < 3; i++) {
      const gx = (((animT * (38 + i * 14) + i * 410) % (cam.width + 180)) - 90) - px * 34;
      const gy = 88 + i * 34 + Math.sin(animT * 2.1 + i * 1.9) * 14;
      c.save();
      c.translate(gx, gy);
      c.rotate(Math.cos(animT * 2.1 + i * 1.9) * 0.14);
      drawPoly(
        c,
        [
          [16, 0],
          [-12, -7],
          [-6, 1],
          [-10, 7],
        ],
        '#ffffff',
        ARENA_INK,
        1.4,
      );
      c.restore();
    }
    c.restore();

    // 2. Bangau origami menggantung lembut di ruang tengah (selaras midObjects -px * 10)
    const cranes: Array<[number, number, number, string, string, string]> = [
      [cam.width * 0.46, 118, 0.68, '#ffffff', '#cfe8ff', '#ef476f'],
      [cam.width * 0.57, 148, 0.54, '#fff8e2', '#ffd89a', '#38a6e8'],
    ];
    for (let i = 0; i < cranes.length; i++) {
      const [cx, cy, sc, c1, c2, c3] = cranes[i];
      const sway = Math.sin(animT * 1.6 + i * 2.1) * 10;
      const bx = cx - px * 10 + sway;
      const by = cy + Math.cos(animT * 1.3 + i) * 6;
      c.strokeStyle = 'rgba(255, 224, 140, 0.55)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(cx - px * 10, -10);
      c.lineTo(bx, by - 8);
      c.stroke();
      drawOrigamiCrane(c, bx, by, sc, Math.sin(animT * 1.5 + i) * 0.12, c1, c2, c3);
    }

    // 3. Sorotan teater biru-emas di atas Zephyrion IX
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(176, 240, 255, 0.24)',
      'rgba(176, 240, 255, 0)',
      'rgba(130, 228, 255, 0.30)',
      animT,
      reduceMotion,
    );

    // 4. Berkas cahaya pagi lembut menembus kolonnade
    const rayAlpha = 0.08 + Math.sin(animT * 1.4) * 0.025;
    drawGodRay(
      c,
      cam.width * 0.36 - px * 16,
      40,
      110,
      cam.width * 0.48,
      cam.floorHorizonY + 130,
      240,
      `rgba(255, 250, 214, ${rayAlpha.toFixed(3)})`,
      'rgba(255, 250, 214, 0)',
    );
  },
};

// ============================================================================
// 2. MEKATRON KAEL · BENGKEL PEGAS & MENARA TESLA KAEL (HEINOS)
// ============================================================================

const harmonic_resonator: ArenaPainter6Layer = {
  paintFarSky(c, cam) {
    const h = cam.floorHorizonY + 90;
    const skyG = c.createLinearGradient(0, -30, 0, h);
    skyG.addColorStop(0, '#16112c');
    skyG.addColorStop(0.45, '#3b2452');
    skyG.addColorStop(0.78, '#8a463e');
    skyG.addColorStop(1, '#df8a44');
    c.fillStyle = skyG;
    c.fillRect(-70, -30, cam.width + 140, h + 40);

    // Awan badai bertipe tembaga-emas
    drawStoryCloud(c, cam.width * 0.26, 98, 1.05, '#ffba66', '#6b3b5c', '#2c183c');
    drawStoryCloud(c, cam.width * 0.56, 84, 1.18, '#ffc470', '#5e3458', '#261436');
    drawStoryCloud(c, cam.width * 0.82, 112, 0.92, '#ffae5a', '#64375a', '#291538');
  },

  paintNearVista(c, cam) {
    // Horizon sabana senja & akuaduk tembaga dinaikkan pas sejajar 3 jendela bundar kuningan (v = 0.41..0.44)!
    const base = cam.floorHorizonY - 62;
    // Mesa sabana berundak di kejauhan
    drawPoly(
      c,
      [
        [-50, base + 140],
        [-50, base - 10],
        [40, base - 94],
        [240, base - 94],
        [310, base - 52],
        [520, base - 114],
        [780, base - 114],
        [860, base - 56],
        [1080, base - 102],
        [cam.width + 50, base - 82],
        [cam.width + 50, base + 140],
      ],
      '#583242',
      ARENA_INK,
      1.8,
    );

    // Akuaduk lengkung tembaga & menara jam matahari siluet di lembah senja
    c.save();
    c.fillStyle = '#8b513b';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 1.8;
    const aqY = base - 56;
    c.fillRect(-40, aqY, cam.width + 80, 14);
    c.strokeRect(-40, aqY, cam.width + 80, 14);
    for (let x = 20; x < cam.width + 40; x += 88) {
      c.fillRect(x, aqY + 14, 18, 96);
      c.strokeRect(x, aqY + 14, 18, 96);
      c.beginPath();
      c.arc(x + 53, aqY + 34, 34, Math.PI, 0, false);
      c.lineWidth = 5;
      c.strokeStyle = '#b46e46';
      c.stroke();
      c.lineWidth = 1.8;
      c.strokeStyle = ARENA_INK;
    }
    c.restore();
  },

  paintBackWall(c, cam) {
    const { leftPts, rightPts, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // Dinding bengkel pelat baja-gunmetal berpaku keling
    const lG = c.createLinearGradient(leftPts[0][0], 0, leftPts[1][0], 0);
    lG.addColorStop(0, '#1e2438');
    lG.addColorStop(0.55, '#2b334c');
    lG.addColorStop(1, '#20263b');
    drawPoly(c, leftPts, lG, ARENA_INK, 2.6);

    const rG = c.createLinearGradient(rightPts[0][0], 0, rightPts[1][0], 0);
    rG.addColorStop(0, '#1d2236');
    rG.addColorStop(0.5, '#191d30');
    rG.addColorStop(1, '#121526');
    drawPoly(c, rightPts, rG, ARENA_INK, 2.6);

    // Sambungan pelat baja perspektif bertekstur
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      6,
      8,
      'rgba(12, 16, 30, 0.65)',
      'rgba(120, 168, 224, 0.08)',
      'rgba(8, 10, 20, 0.16)',
    );
    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      6,
      6,
      'rgba(12, 16, 30, 0.65)',
      'rgba(120, 168, 224, 0.06)',
      'rgba(8, 10, 20, 0.18)',
    );

    // Wainscoting pelat tembaga-perunggu bawah (v = 0.15)
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.15, 10, '#5e3b2e', '#3e2522', '#d48d46');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.15, 7, '#50322a', '#351f1e', '#52c8e8');

    // 3 Jendela Bundar Kuningan Berpaku Keling tepat di area dinding yang terlihat (v = 0.42!)
    const portholes: Array<[{ x: number; y: number }, number]> = [
      [leftWallPoint(0.30, 0.42), 54],
      [leftWallPoint(0.70, 0.43), 48],
      [rightWallPoint(0.75, 0.41), 46],
    ];
    for (const [pt, rad] of portholes) {
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      c.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Palang silang & cincin kuningan tebal berpaku keling
      c.save();
      c.strokeStyle = '#c9863a';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(pt.x - rad, pt.y);
      c.lineTo(pt.x + rad, pt.y);
      c.moveTo(pt.x, pt.y - rad);
      c.lineTo(pt.x, pt.y + rad);
      c.stroke();

      c.strokeStyle = '#e0a24a';
      c.lineWidth = 10;
      c.beginPath();
      c.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(pt.x, pt.y, rad + 5, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(pt.x, pt.y, rad - 5, 0, Math.PI * 2);
      c.stroke();

      // 8 paku keling kuningan
      c.fillStyle = '#fff0b2';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        c.beginPath();
        c.arc(pt.x + Math.cos(a) * rad, pt.y + Math.sin(a) * rad, 2.6, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Panel Voltmeter & Pengukur Tekanan Uap Kuningan di dinding kiri-depan (v = 0.34)
    const gaugePt = leftWallPoint(0.11, 0.36);
    c.save();
    c.fillStyle = '#3c4866';
    c.strokeStyle = '#d48d46';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(gaugePt.x - 42, gaugePt.y - 30, 84, 60, 8);
    c.fill();
    c.stroke();
    for (const dx of [-20, 20]) {
      c.fillStyle = '#fff5d8';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(gaugePt.x + dx, gaugePt.y, 16, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Jarum meter merah-biru
      c.strokeStyle = dx < 0 ? '#e63946' : '#268bd2';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(gaugePt.x + dx, gaugePt.y);
      c.lineTo(gaugePt.x + dx + (dx < 0 ? 9 : -8), gaugePt.y - 9);
      c.stroke();
    }
    c.restore();

    // Relung Takhta Dinamo Tesla gelap-sian di dinding kanan belakang Mekatron Kael (v = 0.12..0.52)
    const aBL = rightWallPoint(0.06, 0.12);
    const aBR = rightWallPoint(0.51, 0.12);
    const aTR = rightWallPoint(0.51, 0.52);
    const aTL = rightWallPoint(0.06, 0.52);
    drawPoly(
      c,
      [
        [aBL.x, aBL.y],
        [aBR.x, aBR.y],
        [aTR.x, aTR.y],
        [aTL.x, aTL.y],
      ],
      '#10192b',
      '#e09d44',
      3.4,
    );
    // Cincin magnetik & kumparan sian di belakang Mekatron Kael
    const rMid = rightWallPoint(0.285, 0.33);
    drawRadialGlow(c, rMid.x, rMid.y, 12, 92, 'rgba(62, 212, 255, 0.30)', 'rgba(62, 212, 255, 0)');
    c.strokeStyle = 'rgba(98, 224, 255, 0.48)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(rMid.x, rMid.y, 56, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(rMid.x, rMid.y, 74, 0, Math.PI * 2);
    c.stroke();

    // Pipa manifold tembaga ganda horizontal melintang terlihat penuh di atas jendela (v = 0.54 & 0.57!)
    for (const [vv, lw] of [[0.545, 11], [0.575, 7]] as const) {
      const p0 = leftWallPoint(0.0, vv);
      const p1 = leftWallPoint(1.0, vv);
      const p2 = rightWallPoint(1.0, vv);
      c.save();
      c.strokeStyle = ARENA_INK;
      c.lineWidth = lw + 4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.lineTo(p2.x, p2.y);
      c.stroke();
      c.strokeStyle = '#cf7f3a';
      c.lineWidth = lw;
      c.stroke();
      c.strokeStyle = '#ffe5a2';
      c.lineWidth = 2.2;
      c.stroke();
      c.restore();
    }
  },

  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // 3 Pilar Kolom Baja-Tembaga 3D Berdiri Bebas dengan pipa vertikal
    const pA = leftWallPoint(0.185, 0);
    const pB = leftWallPoint(0.96, 0);
    const pC = rightWallPoint(0.54, 0);
    drawFreestanding3DPillar(c, pA.x, -16, pA.y + 8, 26, 12, 1, '#586688', '#333d58', '#22283c', '#d48d46', false);
    drawFreestanding3DPillar(c, pB.x, -16, pB.y + 8, 24, 12, -1, '#586688', '#333d58', '#22283c', '#d48d46', false);
    drawFreestanding3DPillar(c, pC.x, -16, pC.y + 8, 24, 12, -1, '#586688', '#333d58', '#22283c', '#52d2f4', false);

    // Relung Bay Roda Gigi Terbuka di dinding kiri-tengah bawah porthole (v = 0.14..0.32!)
    const gL = leftWallPoint(0.41, 0.14);
    const gR = leftWallPoint(0.86, 0.14);
    const gTR = leftWallPoint(0.86, 0.32);
    const gTL = leftWallPoint(0.41, 0.32);
    drawPoly(
      c,
      [
        [gL.x, gL.y],
        [gR.x, gR.y],
        [gTR.x, gTR.y],
        [gTL.x, gTL.y],
      ],
      '#111626',
      '#d48d46',
      3.2,
    );

    // Sepasang Menara Kumparan Tesla Raksasa 3D berdiri bebas mengapit Bay Roda Gigi!
    const tL = leftWallPoint(0.46, 0);
    const tR = leftWallPoint(0.87, 0);
    drawTeslaTower(c, tL.x, tL.y + 6, 212, 52);
    drawTeslaTower(c, tR.x, tR.y + 6, 198, 46);

    // Konsol Osiloskop CRT Antik 3D berdiri di kiri (gelombang sinus hidup di drawDynamicLife!)
    const crt = leftWallPoint(0.095, 0);
    c.save();
    c.fillStyle = 'rgba(8, 5, 18, 0.44)';
    c.beginPath();
    c.ellipse(crt.x + 8, crt.y + 6, 58, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#38435e';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.2;
    c.fillRect(crt.x - 42, crt.y - 52, 84, 54);
    c.strokeRect(crt.x - 42, crt.y - 52, 84, 54);
    c.fillStyle = '#4c5a7a';
    c.beginPath();
    c.roundRect(crt.x - 52, crt.y - 134, 104, 86, 10);
    c.fill();
    c.stroke();
    c.fillStyle = '#0c1f2b';
    c.strokeStyle = '#d48d46';
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(crt.x - 42, crt.y - 124, 84, 52, 7);
    c.fill();
    c.stroke();
    for (let k = -1; k <= 1; k++) {
      c.fillStyle = '#ffcf56';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(crt.x + k * 24, crt.y - 60, 6.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // Panji Roda Gigi di dinding kanan & lampu sangkar industri gantung (terlihat jelas di v = 0.50!)
    const ban = rightWallPoint(0.90, 0.50);
    drawBannerFlag(c, ban.x, ban.y, 40, 102, '#264478', '#152548', '#ffcf56', 'gear');
    drawHangingLantern(c, leftWallPoint(0.50, 0.54).x, -8, 34, 0.84, '#2c3650', 'rgba(104, 232, 255, 0.50)');
    drawHangingLantern(c, rightWallPoint(0.30, 0.54).x, -8, 36, 0.80, '#2c3650', 'rgba(104, 232, 255, 0.50)');
  },

  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      290,
      '#1e2438',
      '#28304a',
      '#161b2c',
      'rgba(90, 128, 180, 0.20)',
      '#3a2a2a',
      '#d48d46',
      16,
      9,
    );

    // Jalur Kabel Daya Tembaga Ganda Bercahaya Cyan dari Dedot menuju Dinamo Kael
    const drawConduit = (offX: number) => {
      const p0 = cam.proj(-340 + offX, 0, 20);
      const p1 = cam.proj(430 + offX * 0.7, 0, 620);
      c.save();
      c.strokeStyle = '#a86432';
      c.lineWidth = 12;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.lineTo(p1.x, p1.y);
      c.stroke();

      c.strokeStyle = '#5eeeff';
      c.lineWidth = 4.5;
      c.stroke();

      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    };
    drawConduit(-42);
    drawConduit(42);

    // 3 Cincin Harmonik Konsentris bercahaya di sekitar Podium Kael
    const kc = cam.proj(505, 0, 650);
    for (let i = 1; i <= 3; i++) {
      c.strokeStyle = `rgba(92, 232, 255, ${(0.44 - i * 0.1).toFixed(2)})`;
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(kc.x, kc.y, 130 + i * 54, 34 + i * 16, 0, 0, Math.PI * 2);
      c.stroke();
    }

    // Podium Dinamo Roda Gigi Kuningan 2-Undakan (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      196,
      106,
      28,
      '#304e78',
      '#182742',
      '#8f5728',
      '#5eeeff',
      'rgba(82, 224, 255, 0.42)',
    );
  },

  paintForeFrame(c, cam) {
    // Balok gantry baja berpaku keling miring di sudut atas (-0.26x parallax!)
    drawPoly(
      c,
      [
        [-32, -16],
        [235, -16],
        [152, 54],
        [-32, 128],
      ],
      '#1d2438',
      ARENA_INK,
      2.6,
    );
    drawPoly(
      c,
      [
        [cam.width + 32, -16],
        [cam.width - 230, -16],
        [cam.width - 148, 52],
        [cam.width + 32, 122],
      ],
      '#1d2438',
      ARENA_INK,
      2.6,
    );
    // Paku keling tembaga pada gantry
    c.fillStyle = '#e09a44';
    for (const [rx, ry] of [
      [34, 48],
      [88, 28],
      [142, 16],
      [cam.width - 34, 46],
      [cam.width - 88, 26],
      [cam.width - 142, 14],
    ]) {
      c.beginPath();
      c.arc(rx, ry, 4.2, 0, Math.PI * 2);
      c.fill();
    }
  },

  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const { leftWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // 1. 4 Roda Gigi Saling Bertaut Berputar di Relung Bay Tengah (midObjects -px * 10)
    const bayMid = leftWallPoint(0.635, 0.23);
    const gx = bayMid.x - px * 10;
    const gy = bayMid.y;
    drawGear(c, gx - 58, gy - 4, 28, 12, animT * 0.9, '#e5a944', '#b07020', '#ffe494');
    drawGear(c, gx - 10, gy + 5, 21, 9, -animT * 1.2 + 0.3, '#d47c3c', '#8c4420', '#ffcf86');
    drawGear(c, gx + 34, gy - 4, 26, 12, animT * 0.9 + 0.2, '#6ed8f5', '#2a7ca8', '#e2fbff');
    drawGear(c, gx + 74, gy + 6, 17, 8, -animT * 1.35, '#e5a944', '#9e621c', '#fff0b2');

    // 2. Petir Tesla Biru-Emas berdenyut di antara dua puncak Menara Tesla!
    const tL = leftWallPoint(0.46, 0);
    const tR = leftWallPoint(0.87, 0);
    const x0 = tL.x - px * 10;
    const y0 = tL.y + 6 - 212 * 0.94;
    const x1 = tR.x - px * 10;
    const y1 = tR.y + 6 - 198 * 0.94;
    drawRadialGlow(c, x0, y0, 4, 36, 'rgba(118, 240, 255, 0.72)', 'rgba(118, 240, 255, 0)');
    drawRadialGlow(c, x1, y1, 4, 34, 'rgba(118, 240, 255, 0.72)', 'rgba(118, 240, 255, 0)');

    const boltFlicker = reduceMotion ? 0.65 : 0.45 + 0.55 * Math.sin(animT * 18) * Math.sin(animT * 7.3);
    if (boltFlicker > 0.25) {
      c.save();
      c.globalAlpha = Math.min(1, boltFlicker);
      const segs = 9;
      c.beginPath();
      c.moveTo(x0, y0);
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const jx = x0 + (x1 - x0) * f;
        const jy = y0 + (y1 - y0) * f + Math.sin(animT * 24 + i * 3.7) * 16 * Math.sin(f * Math.PI);
        c.lineTo(jx, jy);
      }
      c.lineTo(x1, y1);
      c.strokeStyle = '#5eeeff';
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();
    }

    // 3. Gelombang 3-Harmonik Hidup pada Layar Osiloskop CRT Kiri
    const crt = leftWallPoint(0.095, 0);
    const sx0 = crt.x - px * 10 - 38;
    const syMid = crt.y - 98;
    c.save();
    c.strokeStyle = '#5effe4';
    c.lineWidth = 2.2;
    c.beginPath();
    for (let i = 0; i <= 28; i++) {
      const f = i / 28;
      const a = f * Math.PI * 2 + animT * 3.2;
      const y = syMid - (Math.sin(a) * 9 + Math.sin(a * 2) * 6 + Math.cos(a * 3) * 4);
      if (i === 0) c.moveTo(sx0 + f * 76, y);
      else c.lineTo(sx0 + f * 76, y);
    }
    c.stroke();
    c.restore();

    // 4. Sorotan Panggung Biru-Elektrik di atas Mekatron Kael
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(104, 230, 255, 0.26)',
      'rgba(104, 230, 255, 0)',
      'rgba(82, 218, 255, 0.34)',
      animT,
      reduceMotion,
    );

    // 5. Pulsa energi meluncur sepanjang kabel daya lantai terkunci (0.00x!)
    const pStart = cam.proj(-340, 0, 20);
    const pEnd = cam.proj(430, 0, 620);
    const pf = (animT * 0.55) % 1;
    const pxGlow = pStart.x + (pEnd.x - pStart.x) * pf;
    const pyGlow = pStart.y + (pEnd.y - pStart.y) * pf;
    drawRadialGlow(c, pxGlow, pyGlow, 3, 28, 'rgba(166, 250, 255, 0.88)', 'rgba(82, 224, 255, 0)');
  },
};

// ============================================================================
// 3. EL SOLARIO · TERAS NGARAI TERAKOTA & JAM MATAHARI EL SOLARIO (HEINOS)
// ============================================================================

const trig_root: ArenaPainter6Layer = {
  paintFarSky(c, cam) {
    const h = cam.floorHorizonY + 90;
    const skyG = c.createLinearGradient(0, -30, 0, h);
    skyG.addColorStop(0, '#6a2448');
    skyG.addColorStop(0.32, '#c74840');
    skyG.addColorStop(0.68, '#f59242');
    skyG.addColorStop(1, '#ffe494');
    c.fillStyle = skyG;
    c.fillRect(-70, -30, cam.width + 140, h + 40);

    // Piringan Matahari Ngarai raksasa bercahaya lembut
    const sunX = cam.width * 0.50;
    const sunY = Math.max(96, cam.floorHorizonY - 122);
    drawRadialGlow(c, sunX, sunY, 24, 240, 'rgba(255, 246, 186, 0.92)', 'rgba(255, 168, 72, 0)');
    c.fillStyle = '#fff8cf';
    c.beginPath();
    c.arc(sunX, sunY, 46, 0, Math.PI * 2);
    c.fill();

    // Awan senja hangat melintang
    drawStoryCloud(c, cam.width * 0.24, 90, 1.0, '#ffe29c', '#f28c5c', '#a33c44');
    drawStoryCloud(c, cam.width * 0.78, 96, 1.08, '#ffe6a6', '#ee8454', '#9a3640');
  },

  paintNearVista(c, cam) {
    // Horizon ngarai batu merah & kaktus saguaro dinaikkan agar membingkai PENUH kedua lengkungan kolonnade!
    const base = cam.floorHorizonY - 46;

    // Lapisan tebing ngarai jauh (berkabut ungu-koral hangat)
    drawPoly(
      c,
      [
        [-54, base + 140],
        [-54, base - 20],
        [30, base - 122],
        [235, base - 122],
        [295, base - 68],
        [430, base - 68],
        [490, base - 134],
        [720, base - 134],
        [790, base - 64],
        [960, base - 118],
        [cam.width + 54, base - 118],
        [cam.width + 54, base + 140],
      ],
      '#a8483c',
      '#612228',
      1.8,
    );

    // Tebing Batu Merah Berstrata Sedimen + Lengkungan Batu Alam (Natural Canyon Arch)
    const mesaG = c.createLinearGradient(0, base - 108, 0, base + 60);
    mesaG.addColorStop(0, '#e37b3f');
    mesaG.addColorStop(0.55, '#b6492a');
    mesaG.addColorStop(1, '#752920');
    drawPoly(
      c,
      [
        [-54, base + 140],
        [-54, base - 16],
        [95, base - 82],
        [295, base - 82],
        [350, base - 36],
        [635, base - 36],
        [695, base - 98],
        [940, base - 98],
        [1010, base - 42],
        [cam.width + 54, base - 74],
        [cam.width + 54, base + 140],
      ],
      mesaG,
      ARENA_INK,
      2,
    );
    // Garis lapisan sedimen batu merah yang hangat
    c.strokeStyle = 'rgba(255, 212, 144, 0.38)';
    c.lineWidth = 2.2;
    for (const dy of [14, 38, 62]) {
      c.beginPath();
      c.moveTo(-40, base - dy);
      c.lineTo(cam.width + 40, base - dy);
      c.stroke();
    }

    // Lengkungan batu alam ngarai raksasa terlihat jelas di jendela kanan-tengah!
    c.save();
    c.strokeStyle = '#c95730';
    c.lineWidth = 18;
    c.beginPath();
    c.arc(cam.width * 0.49, base - 12, 86, Math.PI, 0, false);
    c.stroke();
    c.strokeStyle = '#ffc374';
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(cam.width * 0.49, base - 18, 92, Math.PI * 1.12, Math.PI * 1.88, false);
    c.stroke();
    c.restore();

    // Kaktus saguaro berlengan banyak dengan cahaya pinggir keemasan berdiri jelas di jendela!
    drawSaguaroSilhouette(c, cam.width * 0.23, base + 4, 86, '#2d5c38', '#ffe088');
    drawSaguaroSilhouette(c, cam.width * 0.34, base - 6, 58, '#265032', '#ffe088');
    drawSaguaroSilhouette(c, cam.width * 0.56, base + 2, 76, '#285234', '#ffe088');
    drawSaguaroSilhouette(c, cam.width * 0.65, base - 4, 54, '#305c38', '#ffe088');
  },

  paintBackWall(c, cam) {
    const { leftPts, rightPts, leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // Dinding kuil terakota & batu pasir hangat
    const lG = c.createLinearGradient(leftPts[0][0], 0, leftPts[1][0], 0);
    lG.addColorStop(0, '#8d3c28');
    lG.addColorStop(0.55, '#c4613b');
    lG.addColorStop(1, '#a64c2d');
    drawPoly(c, leftPts, lG, ARENA_INK, 2.4);

    const rG = c.createLinearGradient(rightPts[0][0], 0, rightPts[1][0], 0);
    rG.addColorStop(0, '#8a3d28');
    rG.addColorStop(0.55, '#682a26');
    rG.addColorStop(1, '#4c1d22');
    drawPoly(c, rightPts, rG, ARENA_INK, 2.4);

    // Tekstur blok batu pasir hangat
    drawPerspectiveStoneWallTexture(
      c,
      leftWallPoint,
      8,
      10,
      'rgba(62, 22, 16, 0.34)',
      'rgba(255, 218, 152, 0.12)',
      'rgba(68, 20, 18, 0.14)',
    );
    drawPerspectiveStoneWallTexture(
      c,
      rightWallPoint,
      8,
      6,
      'rgba(52, 18, 16, 0.38)',
      'rgba(255, 206, 138, 0.08)',
      'rgba(48, 14, 18, 0.16)',
    );

    // Wainscoting batu pasir berlis pirus rendah di dasar dinding (v = 0.13)
    drawPerspectiveWoodWainscot(c, leftWallPoint, 0.13, 10, '#8d3b26', '#61251b', '#5ee8d8');
    drawPerspectiveWoodWainscot(c, rightWallPoint, 0.13, 7, '#6b2924', '#4a1a1c', '#ffcf56');

    // 2 Lengkungan Terbuka Kolonnade Ngarai di dinding kiri-belakang (mahkota lengkung pas di v = 0.52!)
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.20,
      0.56,
      0.13,
      0.52,
      '#6b2c1e',
      '#e39652',
      '#5ee8d8',
      'rgba(104, 44, 24, 0.38)',
      1,
      1,
      'left',
    );
    carvePerspectiveArchWindow(
      c,
      leftWallPoint,
      0.60,
      0.94,
      0.13,
      0.52,
      '#6b2c1e',
      '#e39652',
      '#5ee8d8',
      'rgba(104, 44, 24, 0.38)',
      1,
      1,
      'left',
    );

    // Relung Takhta Kuil Matahari di dinding kanan tepat di belakang El Solario (v = 0.12..0.52!)
    const aBL = rightWallPoint(0.06, 0.12);
    const aBR = rightWallPoint(0.51, 0.12);
    const aTR = rightWallPoint(0.51, 0.52);
    const aTL = rightWallPoint(0.06, 0.52);
    const alG = c.createLinearGradient(aTL.x, aTL.y, aBR.x, aBR.y);
    alG.addColorStop(0, '#3e1828');
    alG.addColorStop(0.55, '#58202c');
    alG.addColorStop(1, '#2b1020');
    drawPoly(
      c,
      [
        [aBL.x, aBL.y],
        [aBR.x, aBR.y],
        [aTR.x, aTR.y],
        [aTL.x, aTL.y],
      ],
      alG,
      '#ffcf56',
      3.4,
    );
    // Ukiran Cakram Matahari Emas & Pirus tepat membingkai belakang El Solario (v = 0.33!)
    const sMid = rightWallPoint(0.285, 0.33);
    c.save();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      drawPoly(
        c,
        [
          [sMid.x + Math.cos(a) * 62, sMid.y + Math.sin(a) * 62],
          [sMid.x + Math.cos(a - 0.16) * 32, sMid.y + Math.sin(a - 0.16) * 32],
          [sMid.x + Math.cos(a + 0.16) * 32, sMid.y + Math.sin(a + 0.16) * 32],
        ],
        i % 2 === 0 ? '#ffcf56' : '#f28438',
        ARENA_INK,
        1.4,
      );
    }
    c.fillStyle = '#4ad8cc';
    c.strokeStyle = '#ffcf56';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sMid.x, sMid.y, 24, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Pita Friz Zigzag Navajo Pirus-Emas terlihat utuh di sepanjang bagian atas kedua dinding (v = 0.54..0.59!)
    const drawZigzagFrieze = (wallPt: (u: number, v: number) => { x: number; y: number }, segs: number) => {
      const p0 = wallPt(0, 0.54);
      const p1 = wallPt(1, 0.54);
      const p2 = wallPt(1, 0.59);
      const p3 = wallPt(0, 0.59);
      drawPoly(
        c,
        [
          [p0.x, p0.y],
          [p1.x, p1.y],
          [p2.x, p2.y],
          [p3.x, p3.y],
        ],
        '#4a1f24',
        ARENA_INK,
        2,
      );
      c.strokeStyle = '#5ee8d8';
      c.lineWidth = 2.6;
      c.beginPath();
      for (let i = 0; i <= segs; i++) {
        const pt = wallPt(i / segs, i % 2 === 0 ? 0.55 : 0.58);
        if (i === 0) c.moveTo(pt.x, pt.y);
        else c.lineTo(pt.x, pt.y);
      }
      c.stroke();
    };
    drawZigzagFrieze(leftWallPoint, 24);
    drawZigzagFrieze(rightWallPoint, 16);
  },

  paintMidObjects(c, cam) {
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // 4 Pilar Batu Pasir & Terakota Gemuk 3D Berdiri Bebas berbalut cincin pirus-emas
    const cols: Array<[number, number, number, 1 | -1]> = [
      [leftWallPoint(0.185, 0).x, -16, leftWallPoint(0.185, 0).y + 8, 1],
      [leftWallPoint(0.58, 0).x, -16, leftWallPoint(0.58, 0).y + 8, 1],
      [leftWallPoint(0.96, 0).x, -16, leftWallPoint(0.96, 0).y + 8, -1],
      [rightWallPoint(0.54, 0).x, -16, rightWallPoint(0.54, 0).y + 8, -1],
    ];
    for (const [px, topY, botY, dir] of cols) {
      drawFreestanding3DPillar(c, px, topY, botY, 30, 14, dir, '#e59a58', '#b85c34', '#7a3424', '#52dcd0', false);
      const my = (topY + botY) * 0.54;
      c.fillStyle = '#4ad8cc';
      c.strokeStyle = ARENA_INK;
      c.lineWidth = 1.8;
      c.fillRect(px - 16, my - 7, 32, 14);
      c.strokeRect(px - 16, my - 7, 32, 14);
    }

    // Relung dinding kiri dengan permadani matahari tenun (v = 0.49!), kaktus berbunga & kendi terakota
    const tap = leftWallPoint(0.085, 0.49);
    drawBannerFlag(c, tap.x, tap.y, 44, 108, '#c93c34', '#782026', '#ffcf56', 'sun');
    const cLeft = leftWallPoint(0.085, 0);
    drawBloomingPottedCactus(c, cLeft.x, cLeft.y + 4, 0.92, '#ff6b9d');

    // Sepasang Kendi Amfora Terakota Berpola Pirus di tepi kolom kiri-tengah
    const jugPt = leftWallPoint(0.24, 0);
    c.save();
    c.fillStyle = 'rgba(20, 8, 12, 0.34)';
    c.beginPath();
    c.ellipse(jugPt.x, jugPt.y + 4, 24, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#d86e3c';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(jugPt.x, jugPt.y - 20, 18, 22, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#e58852';
    c.fillRect(jugPt.x - 8, jugPt.y - 46, 16, 12);
    c.strokeRect(jugPt.x - 8, jugPt.y - 46, 16, 12);
    c.strokeStyle = '#5ee8d8';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(jugPt.x - 16, jugPt.y - 20);
    c.lineTo(jugPt.x + 16, jugPt.y - 20);
    c.stroke();
    c.restore();

    // Sepasang Anglo Api Terakota 3D di lantai-dinding tengah & kanan
    const brL = leftWallPoint(0.58, 0);
    const brR = rightWallPoint(0.84, 0);
    for (const bp of [brL, brR]) {
      c.save();
      drawPoly(
        c,
        [
          [bp.x - 22, bp.y + 4],
          [bp.x + 22, bp.y + 4],
          [bp.x + 15, bp.y - 34],
          [bp.x - 15, bp.y - 34],
        ],
        '#9c4028',
        ARENA_INK,
        2.2,
      );
      drawPoly(
        c,
        [
          [bp.x - 28, bp.y - 34],
          [bp.x + 28, bp.y - 34],
          [bp.x + 20, bp.y - 50],
          [bp.x - 20, bp.y - 50],
        ],
        '#d46c38',
        ARENA_INK,
        2.2,
      );
      c.restore();
    }

    const tapR = rightWallPoint(0.84, 0.49);
    drawBannerFlag(c, tapR.x, tapR.y, 40, 102, '#288f8c', '#185458', '#ffcf56', 'sun');
  },

  paintLockedFloor(c, cam) {
    drawAngledPerspectiveFloor(
      c,
      cam,
      290,
      '#9c5032',
      '#b8643c',
      '#703422',
      'rgba(52, 18, 14, 0.34)',
      '#783422',
      '#5ee8d8',
      15,
      9,
    );

    // Pantulan cahaya senja jatuh miring dari kolonnade
    drawQuad3D(
      c,
      cam,
      [
        [-380, 0, 720],
        [40, 0, 810],
        [260, 0, 340],
        [-200, 0, 250],
      ],
      'rgba(255, 224, 142, 0.14)',
      null,
    );

    // Tepian ubin gelombang sinusoid pirus-emas di lantai
    c.save();
    c.strokeStyle = '#5ee8d8';
    c.lineWidth = 3.2;
    c.beginPath();
    for (let i = 0; i <= 26; i++) {
      const f = i / 26;
      const wx = -360 + f * 780;
      const wz = 140 + f * 490 + Math.sin(f * Math.PI * 6) * 28;
      const pt = cam.proj(wx, 0, wz);
      if (i === 0) c.moveTo(pt.x, pt.y);
      else c.lineTo(pt.x, pt.y);
    }
    c.stroke();
    c.restore();

    // Mosaik Jam Matahari Perunggu 12-Sinar Raksasa di tengah lantai perspektif
    const sc = cam.proj(130, 0, 440);
    const se = cam.proj(375, 0, 440);
    const sf = cam.proj(130, 0, 215);
    const rx = Math.max(76, Math.abs(se.x - sc.x));
    const ry = Math.max(24, Math.abs(sf.y - sc.y));
    c.save();
    c.translate(sc.x, sc.y);
    c.scale(1, ry / rx);

    c.strokeStyle = '#ffcf56';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#5ee8d8';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, 0, rx * 0.84, 0, Math.PI * 2);
    c.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rOut = i % 2 === 0 ? rx * 0.84 : rx * 0.62;
      drawPoly(
        c,
        [
          [Math.cos(a) * rOut, Math.sin(a) * rOut],
          [Math.cos(a - 0.14) * rx * 0.28, Math.sin(a - 0.14) * rx * 0.28],
          [Math.cos(a + 0.14) * rx * 0.28, Math.sin(a + 0.14) * rx * 0.28],
        ],
        i % 2 === 0 ? '#ffd86b' : '#f28b3c',
        ARENA_INK,
        1.5,
      );
    }
    c.fillStyle = '#ffe588';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, 0, rx * 0.28, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Podium Terakota-Emas 2-Undakan El Solario (+505, 0, 650)
    drawBossThroneDais(
      c,
      cam,
      505,
      650,
      194,
      104,
      26,
      '#e8984c',
      '#a84828',
      '#702a1d',
      '#5ee8d8',
      'rgba(255, 198, 92, 0.42)',
    );

    // Kaktus pot berbunga mini di sudut kiri lantai
    const potL = cam.proj(-620, 0, 360);
    drawBloomingPottedCactus(c, potL.x, potL.y + 4, 0.78, '#ffd452');
  },

  paintForeFrame(c, cam) {
    // Balok kayu pueblo (vigas) menonjol berjajar di langit-langit sudut atas (-0.26x parallax!)
    drawPoly(
      c,
      [
        [-32, -16],
        [240, -16],
        [165, 50],
        [-32, 118],
      ],
      '#5e281d',
      ARENA_INK,
      2.6,
    );
    drawPoly(
      c,
      [
        [cam.width + 32, -16],
        [cam.width - 230, -16],
        [cam.width - 155, 48],
        [cam.width + 32, 114],
      ],
      '#5e281d',
      ARENA_INK,
      2.6,
    );
    // Ujung bulat kayu vigas + rumbai tenun emas
    c.fillStyle = '#9e5630';
    c.strokeStyle = ARENA_INK;
    c.lineWidth = 2;
    for (const [vx, vy] of [
      [52, 62],
      [118, 38],
      [cam.width - 52, 58],
      [cam.width - 118, 36],
    ]) {
      c.beginPath();
      c.arc(vx, vy, 12, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  },

  drawDynamicLife(c, cam, t, px, _py, reduceMotion) {
    const animT = reduceMotion ? 0 : t;
    const { leftWallPoint, rightWallPoint } = buildAngledCornerWalls(cam, 290, 760);

    // 1. Berkas sinar matahari gurun diagonal menembus kolonnade
    const rayA = 0.11 + Math.sin(animT * 1.6) * 0.03;
    drawGodRay(
      c,
      cam.width * 0.44 - px * 16,
      30,
      130,
      cam.width * 0.56,
      cam.floorHorizonY + 140,
      280,
      `rgba(255, 224, 132, ${rayA.toFixed(3)})`,
      'rgba(255, 198, 92, 0)',
    );

    // 2. Lidah api hidup berkedip pada kedua anglo terakota (midObjects -px * 10)
    const brL = leftWallPoint(0.58, 0);
    const brR = rightWallPoint(0.84, 0);
    for (let i = 0; i < 2; i++) {
      const bp = i === 0 ? brL : brR;
      const fx = bp.x - px * 10;
      const fy = bp.y - 52;
      const flick = Math.sin(animT * 9.5 + i * 2.4) * 5;
      drawRadialGlow(c, fx, fy - 12, 4, 58, 'rgba(255, 186, 68, 0.52)', 'rgba(255, 128, 36, 0)');
      drawPoly(
        c,
        [
          [fx - 13, fy + 2],
          [fx - 6, fy - 18 + flick * 0.4],
          [fx + flick * 0.4, fy - 34 + flick * 0.5],
          [fx + 8, fy - 16 - flick * 0.3],
          [fx + 13, fy + 2],
        ],
        '#ff8826',
        '#782018',
        1.6,
      );
      drawPoly(
        c,
        [
          [fx - 6, fy + 1],
          [fx + flick * 0.25, fy - 20 + flick * 0.4],
          [fx + 6, fy + 1],
        ],
        '#fff5b8',
        null,
      );
    }

    // 3. Lentera gantung bergoyang lembut terlihat jelas di bawah lengkungan kolonnade (v = 0.52!)
    const lanPt = leftWallPoint(0.38, 0.52);
    drawHangingLantern(
      c,
      lanPt.x - px * 10,
      Math.max(-6, lanPt.y - 44),
      32,
      0.86,
      '#9c4228',
      'rgba(255, 214, 118, 0.55)',
      Math.sin(animT * 1.4) * 0.05,
    );
    const lanPt2 = leftWallPoint(0.77, 0.52);
    drawHangingLantern(
      c,
      lanPt2.x - px * 10,
      Math.max(-6, lanPt2.y - 44),
      30,
      0.78,
      '#9c4228',
      'rgba(255, 214, 118, 0.55)',
      Math.sin(animT * 1.4 + 1.5) * 0.05,
    );

    // 4. Sorotan panggung emas hangat di atas El Solario
    drawBossStageSpotlight(
      c,
      cam,
      'rgba(255, 224, 126, 0.28)',
      'rgba(255, 198, 86, 0)',
      'rgba(255, 214, 108, 0.34)',
      animT,
      reduceMotion,
    );

    // 5. Kilau bintang kecil di tengah mosaik jam matahari lantai terkunci (0.00x)
    const sc = cam.proj(130, 0, 440);
    drawStar4(c, sc.x, sc.y, 10 + Math.sin(animT * 3.4) * 3, 'rgba(255, 248, 200, 0.76)');
  },
};

export const ARENAS_HEINOS: Record<string, ArenaPainter6Layer> = {
  cubic_anomaly,
  harmonic_resonator,
  trig_root,
};
