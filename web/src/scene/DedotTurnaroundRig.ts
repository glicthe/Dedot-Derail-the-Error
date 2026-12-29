/**
 * Dedot Unified 2.5D Turnaround Rig (Over-the-Shoulder <-> Tampak Depan Master)
 * Port 1:1 penuh dengan seluruh detail mikroskopis:
 *
 * - 100% Canvas 2D murni (ZERO shadowBlur, ZERO ctx.filter, ZERO raster AI).
 * - OTSRig (120+ detail): tampilan belakang 3/4 Over-the-Shoulder selama pertarungan.
 * - FrontRig (152+ detail): tampilan depan penuh saat Dedot berpindah ke tengah
 *   dan melakukan animasi 2.5D turnaround hop + pose selebrasi Victory!
 * - Mendukung seluruh 7 state gameplay: idle, attack, cast, block, hurt, victory, death.
 */

import type { NightmaryAnimKind, NightmaryEntityState } from './NightmaryEntities.ts';

export interface DedotBuffBurstState {
  kind: 'overcharge' | 'shield' | 'modifier';
  /** Progres 0..1 sepanjang durasi ledakan aktivasi buff (~1.05 detik) */
  prog: number;
  accent: string;
  secondary: string;
  glyph: string;
}

export interface DedotPortraitOptions {
  hpRatio: number;
  overcharge: boolean;
  shieldActive: boolean;
  hitFlash: number;
  reduceMotion?: boolean;
}

export interface DedotTurnaroundState extends NightmaryEntityState {
  /** 0.0 = Over-the-Shoulder (tampak belakang), 1.0 = Tampak Depan menghadap kamera */
  turnPos: number;
  /** Waktu selebrasi kontinu (detik) saat Victory agar lompatan looping mulus */
  victoryTime: number;
  /** Posisi kursor vertikal ternormalisasi (-1..+1) untuk gerak mata/kepala halus */
  parallaxY: number;
  /** Mode kurangi gerakan aksesibilitas */
  reduceMotion: boolean;
  /** Intensitas sorotan lantai & konfeti bintang saat Victory tampak depan di tengah panggung (0..1) */
  victorySpotlight: number;
  /** Ledakan visual mewah ("BOOM!") saat buff/perisai/modifier aktif */
  buffBurst?: DedotBuffBurstState | null;
  /** Arah lirikan kursor relatif terhadap kepala Dedot (-1..+1) */
  gazeX?: number;
  gazeY?: number;
  /** Aktifkan tracking mata & kepala FrontRig saat giliran pemain memilih kartu */
  gazeActive?: boolean;
  /** Reaksi ekspresi halus saat pemain menyorot kartu (danger / excited / focus / neutral) */
  hoverMood?: 'neutral' | 'focus' | 'danger' | 'excited';
  /** Warna cahaya sihir palu saat animasi cast SIHIR */
  castGlowColor?: string;
  /** True saat animasi block berasal dari kartu PERISAI pemain (tampak depan merasa aman & kuat) */
  shieldBuffPose?: boolean;
  /** Warna energi tembakan blaster untuk kartu Attack aktif */
  attackColor?: string;
}

interface DedotMotion {
  mode: NightmaryAnimKind;
  bodyX: number;
  bodyY: number;
  bodyRot: number;
  scaleX: number;
  scaleY: number;
  shadowScale: number;
  headX?: number;
  headRot: number;
  headY: number;
  helmetDropY: number;
  plumeRot: number;
  lArmRot: number;
  lArmX: number;
  lArmY: number;
  rArmRot: number;
  rArmX: number;
  rArmY: number;
  lLegRot?: number;
  lLegX?: number;
  lLegY?: number;
  rLegRot?: number;
  rLegX?: number;
  rLegY?: number;
  hammerRot: number;
  hammerY: number;
  hammerMagicGlow?: number;
  hammerMagicColor?: string;
  blasterRot: number;
  blasterKickX: number;
  blasterKickY: number;
  blasterCharge?: number;
  attackAccent?: string;
  isSeatedKO: boolean;
  isSafeStrongShield?: boolean;
  expr: string;
  smashImpact: number;
  muzzleFlash: number;
  dart1Prog: number;
  dart2Prog: number;
  sweatDrop: number;
  showConfetti: boolean;
  _weaponOnly?: boolean;
}

/** Skala normalisasi: 936 unit tinggi rig (y=20..956) -> ~235 unit lokal agar pas dengan skala heroPos NightmaryStage */
export const DEDOT_RIG_NORMALIZED_SCALE = 235 / 936;

let ctx!: CanvasRenderingContext2D;

const state = {
  mode: 'idle' as string,
  staticPose: false,
  mouseX: 0,
  mouseY: 0,
  gazeX: 0,
  gazeY: 0,
  gazeActive: false,
};

const PAL = {
      bg: '#fbfaf6',
      shadow: '#c9b8c7',
      shadowCore: '#b6a1b5',
      ink: '#4d2718',
      inkDark: '#351a12',
      inkSoft: '#9d5d3f',
      inkBlue: '#1a3875',
      inkRed: '#6c1816',
      inkOrange: '#6d2d14',

      skinLight: '#fde0c4',
      skinBase: '#fcd0ac',
      skinShade: '#f2b189',
      skinDeep: '#d48662',
      skinKnee: '#e79875',
      skinEarInner: '#f19c7c',

      blush: '#f57e7a',
      blushLine: '#e06764',

      hairBase: '#422c26',
      hairDark: '#2b1b17',
      hairHi: '#5f433b',

      plumeBright: '#ea3f35',
      plumeMid: '#d5312c',
      plumeDark: '#ad2122',
      plumeOutline: '#6f1817',

      cbLight: '#fbd090',
      cbBase: '#f3b76e',
      cbMid: '#e6a256',
      cbShade: '#cf873f',
      cbUnder: '#8c5328',
      cbSlot: '#3b2016',
      cbTape: '#b57f54',
      cbTapeDark: '#966540',
      tapeGrey: '#b6bcc4',
      tapeGreyHi: '#dfe4eb',
      tapeGreyBorder: '#5d5a58',
      crownRed: '#e13b2d',
      rivetLight: '#eef2f7',
      rivetMid: '#bcc6d4',

      sleeveWhite: '#f9f8f4',
      sleeveShade: '#dce3f0',
      starBlue: '#2c93e8',
      shirtBlue: '#246ad1',

      diaperWhite: '#fcfbf8',
      diaperShade: '#d8d5e1',
      diaperCrease: '#9c94b2',
      diaperBlue: '#2572d6',
      diaperBlueDark: '#1954aa',
      bearTan: '#ebb470',
      bearInner: '#f9dbb2',

      hammerBlueBright: '#2aa0f7',
      hammerBlueMid: '#1d7ee4',
      hammerBlueDark: '#1559ba',
      hammerHighlight: '#8ad8ff',
      hammerChamberTop: '#f4f6fd',
      hammerChamberBot: '#d9e0f5',
      whaleRed: '#ee4b40',
      whaleRedOutline: '#5a1e1a',
      whaleBlue: '#249cf0',
      whaleBlueOutline: '#1a375e',
      whaleYellow: '#fce26e',
      domeGreen: '#63cb7e',
      domePurple: '#d59bf0',
      actionYellow: '#fcc03a',

      blasterBlue: '#2460c6',
      blasterBlueDark: '#173f8c',
      blasterWhite: '#f6f8fc',
      blasterWhiteShade: '#d2dceb',
      blasterOrange: '#f57e27',
      blasterOrangeHi: '#fba14d',
      blasterOrangeDark: '#c95614',
      blasterBore: '#6c2f15'
    };

    

const CONFETTI = Array.from({ length: 34 }, (_, i) => ({
      x: 110 + ((i * 89) % 804),
      yOffset: (i * 137) % 1024,
      speed: 145 + (i % 6) * 32,
      swayAmp: 18 + (i % 5) * 8,
      swayFreq: 2.2 + (i % 4) * 0.7,
      rotSpeed: (i % 2 === 0 ? 1 : -1) * (3.0 + (i % 5) * 0.9),
      w: 12 + (i % 4) * 4,
      h: 7 + (i % 3) * 3,
      color: ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#fb7185'][i % 6],
      isStar: i % 5 === 0
    }));

    

// Shared Primitives
    function paint(pathFn: () => void, fill: string | CanvasGradient | null, stroke: string | null = PAL.ink, lw = 6.2): void {
      pathFn();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (lw > 0 && stroke) {
        ctx.lineWidth = lw; ctx.strokeStyle = stroke;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    function drawStar5(cx: number, cy: number, rOuter: number, rInner: number, rot: number, color: string): void {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawHammerMagicAura(
      rx: number,
      ry: number,
      t: number,
      glow: number,
      color: string,
      anim: number,
      layer: 'back' | 'front',
    ): void {
      if (glow <= 0.02) return;
      const pulse = anim ? 1 + 0.08 * Math.sin(t * 15.0) : 1;
      const rot = anim ? t * 2.6 : 0;

      ctx.save();
      if (layer === 'back') {
        const haloRx = rx * 1.48 * pulse * (0.78 + 0.28 * glow);
        ctx.save();
        ctx.scale(1, ry / Math.max(1, rx));
        const rg = ctx.createRadialGradient(0, 0, rx * 0.22, 0, 0, haloRx);
        rg.addColorStop(0, '#fffbe6');
        rg.addColorStop(0.45, color);
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalAlpha = Math.min(0.92, glow * 0.85);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, haloRx, 0, Math.PI * 2);
        ctx.fill();

        // Cincin sihir berputar mengelilingi kepala palu paus
        ctx.rotate(rot);
        ctx.setLineDash([16, 12]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.min(0.85, glow * 0.72);
        ctx.beginPath();
        ctx.arc(0, 0, rx * 1.18 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = '#fff9df';
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = Math.min(0.7, glow * 0.52);
        ctx.beginPath();
        ctx.arc(0, 0, rx * 1.07 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        const rX = rx * 1.12;
        const rY = ry * 1.16;
        ctx.globalAlpha = Math.min(0.78, glow * 0.58);
        ctx.strokeStyle = color;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = Math.min(0.95, glow * 0.92);
        const orbitRot = anim ? t * 3.8 : 0.4;
        for (let i = 0; i < 5; i++) {
          const a = orbitRot + (i * Math.PI * 2) / 5;
          const sx = Math.cos(a) * rX;
          const sy = Math.sin(a) * rY;
          const sz = (10 + (i % 2) * 4) * (0.65 + 0.45 * glow);
          drawStar5(sx, sy, sz, sz * 0.45, -a * 1.4, i % 2 === 0 ? '#fff9d6' : color);
        }
        for (let j = 0; j < 2; j++) {
          const a = -orbitRot * 1.25 + j * Math.PI;
          const fx = Math.cos(a) * rX * 0.92;
          const fy = Math.sin(a) * rY * 0.94;
          const fSz = (20 + j * 4) * (0.7 + 0.35 * glow);
          drawDiamondFlare(fx, fy, fSz, fSz * 1.35, t * 2.1 * anim, color, '#ffffff');
        }
      }
      ctx.restore();
    }

    function drawCardboardTexture(x0: number, y0: number, x1: number, y1: number, ribStep = 14, tilt = 0): void {
      ctx.save();
      for (let x = x0; x <= x1; x += ribStep) {
        ctx.strokeStyle = 'rgba(136, 72, 26, 0.16)';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + tilt, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 240, 206, 0.24)';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(x + 3.4, y0); ctx.lineTo(x + 3.4 + tilt, y1); ctx.stroke();
      }
      let seed = Math.abs(Math.round(x0 * 13 + y0 * 31)) + 7;
      const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
      const area = Math.max(800, (x1 - x0) * (y1 - y0));
      const count = Math.min(120, Math.max(18, Math.round(area / 750)));
      for (let i = 0; i < count; i++) {
        const fx = x0 + rand() * (x1 - x0), fy = y0 + rand() * (y1 - y0);
        const len = 3 + rand() * 7.5, ang = (rand() - 0.5) * 1.6;
        ctx.strokeStyle = rand() > 0.35 ? 'rgba(122, 60, 18, 0.25)' : 'rgba(255, 244, 218, 0.34)';
        ctx.lineWidth = 1.2 + rand() * 1.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len); ctx.stroke();
      }
      const specks = Math.min(55, Math.max(10, Math.round(area / 1600)));
      for (let i = 0; i < specks; i++) {
        const sx = x0 + rand() * (x1 - x0), sy = y0 + rand() * (y1 - y0);
        ctx.fillStyle = rand() > 0.45 ? 'rgba(118, 58, 20, 0.22)' : 'rgba(255, 246, 224, 0.28)';
        ctx.beginPath(); ctx.arc(sx, sy, 0.8 + rand() * 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    export function drawDedotDuctTape(cx: number, cy: number, w: number, h: number, rot: number): void {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const p = () => {
        ctx.beginPath();
        ctx.moveTo(-w * 0.5, -h * 0.46); ctx.lineTo(w * 0.48, -h * 0.50);
        ctx.lineTo(w * 0.52, -h * 0.14); ctx.lineTo(w * 0.46, h * 0.16);
        ctx.lineTo(w * 0.50, h * 0.48); ctx.lineTo(-w * 0.48, h * 0.50);
        ctx.lineTo(-w * 0.52, h * 0.12); ctx.lineTo(-w * 0.46, -h * 0.16);
        ctx.closePath();
      };
      paint(p, PAL.tapeGrey, PAL.tapeGreyBorder, 3.8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.fillRect(-w * 0.38, -h * 0.24, w * 0.74, h * 0.24);
      ctx.restore();
    }

interface PlumeStrandSpec {
  rootX: number;
  rootY: number;
  tipX: number;
  tipY: number;
  lag: number;
  lenScale: number;
  fillMode: 'dark' | 'grad';
  strokeWidth?: number;
  start: readonly [number, number];
  curves: ReadonlyArray<readonly [number, number, number, number, number, number]>;
  rachis?: {
    start: readonly [number, number];
    curve: readonly [number, number, number, number, number, number];
  };
  highlight?: {
    start: readonly [number, number];
    quad: readonly [number, number, number, number];
    color: string;
    lineWidth?: number;
  };
}

const FRONT_PLUME_STRANDS: ReadonlyArray<PlumeStrandSpec> = [
  // Helai 0a: Lapis bawah gelap kecil di pangkal kanan
  {
    rootX: 8, rootY: 20, tipX: 140, tipY: 36, lag: 0.0, lenScale: 0.72, fillMode: 'dark', strokeWidth: 5.2,
    start: [10, 18],
    curves: [[88, -10, 134, 10, 140, 36], [106, 22, 66, 16, 16, 26]],
  },
  // Helai 0b: Lapis belakang gelap menyapu ke bawah-kanan
  {
    rootX: 4, rootY: 18, tipX: 212, tipY: 46, lag: 0.0, lenScale: 1.0, fillMode: 'dark', strokeWidth: 5.8,
    start: [-2, 14],
    curves: [[74, -44, 168, -28, 212, 46], [156, 36, 108, 10, 22, 24]],
  },
  // Helai 1: Sayap merah bawah-kanan
  {
    rootX: 2, rootY: 17, tipX: 214, tipY: 48, lag: 0.50, lenScale: 1.0, fillMode: 'grad', strokeWidth: 5.8,
    start: [-4, 12],
    curves: [[52, -28, 118, -44, 164, -46], [204, -24, 220, 14, 214, 48], [180, 32, 134, 8, 72, 8], [38, 10, 16, 22, 10, 22]],
    rachis: { start: [8, 10], curve: [68, -22, 142, -12, 188, 22] },
  },
  // Helai 2: Sayap lebar atas-kanan
  {
    rootX: 0, rootY: 16, tipX: 214, tipY: -48, lag: 1.00, lenScale: 0.96, fillMode: 'grad', strokeWidth: 5.8,
    start: [-6, 12],
    curves: [[36, -54, 72, -84, 82, -88], [138, -106, 194, -84, 214, -48], [188, -50, 174, -50, 164, -46], [114, -26, 56, -4, 8, 19]],
    rachis: { start: [6, 6], curve: [58, -50, 126, -68, 172, -52] },
    highlight: { start: [96, -80], quad: [148, -88, 188, -66], color: 'rgba(255, 130, 110, 0.55)', lineWidth: 5.0 },
  },
  // Helai 3: Puncak tengah tinggi
  {
    rootX: -2, rootY: 15, tipX: 104, tipY: -118, lag: 1.50, lenScale: 0.85, fillMode: 'grad', strokeWidth: 5.8,
    start: [-10, 10],
    curves: [[0, -34, 4, -50, 6, -54], [20, -96, 66, -124, 104, -118], [96, -104, 88, -94, 82, -88], [66, -50, 38, -14, 8, 18]],
    rachis: { start: [2, 4], curve: [20, -48, 54, -84, 84, -92] },
    highlight: { start: [30, -86], quad: [64, -108, 92, -110], color: 'rgba(255, 130, 110, 0.55)', lineWidth: 5.0 },
  },
  // Helai 4: Jambul puncak depan kiri
  {
    rootX: -6, rootY: 13, tipX: 2, tipY: -96, lag: 2.00, lenScale: 0.72, fillMode: 'grad', strokeWidth: 5.8,
    start: [-15, 10],
    curves: [[-40, -34, -22, -80, 2, -96], [-4, -76, -2, -62, 6, -54], [12, -28, 10, -4, 4, 17]],
    rachis: { start: [-6, 4], curve: [-16, -34, -12, -64, -2, -84] },
    highlight: { start: [-22, -38], quad: [-20, -68, -5, -86], color: 'rgba(255, 130, 110, 0.48)', lineWidth: 4.2 },
  },
];

const OTS_PLUME_STRANDS: ReadonlyArray<PlumeStrandSpec> = [
  // Helai 0: Lapis bawah gelap belakang menyapu ke kiri-bawah
  {
    rootX: -6, rootY: -4, tipX: -158, tipY: 22, lag: 0.0, lenScale: 0.92, fillMode: 'dark', strokeWidth: 5.8,
    start: [-4, -4],
    curves: [[-56, -42, -130, -34, -158, 22], [-114, 14, -74, -8, -12, 2]],
  },
  // Helai 1: Sayap merah bawah-kiri
  {
    rootX: -4, rootY: -4, tipX: -228, tipY: 6, lag: 0.50, lenScale: 1.0, fillMode: 'grad', strokeWidth: 5.8,
    start: [-2, -6],
    curves: [[-56, -48, -122, -74, -164, -88], [-212, -74, -236, -32, -228, 6], [-188, -18, -132, -32, -62, -18], [-34, -12, -14, 0, -8, 2]],
    rachis: { start: [-14, -4], curve: [-84, -46, -152, -44, -206, -8] },
  },
  // Helai 2: Sayap lebar tengah-kiri
  {
    rootX: 0, rootY: -5, tipX: -222, tipY: -92, lag: 1.00, lenScale: 0.96, fillMode: 'grad', strokeWidth: 5.8,
    start: [2, -6],
    curves: [[-38, -76, -80, -118, -94, -130], [-150, -154, -206, -132, -222, -92], [-194, -96, -176, -94, -164, -88], [-112, -56, -54, -24, -6, 1]],
    rachis: { start: [-8, -8], curve: [-60, -76, -132, -98, -182, -84] },
    highlight: { start: [-116, -130], quad: [-168, -134, -204, -108], color: 'rgba(255, 118, 96, 0.45)', lineWidth: 4.8 },
  },
  // Helai 3: Puncak tinggi atas-tengah
  {
    rootX: 3, rootY: -5, tipX: -118, tipY: -164, lag: 1.50, lenScale: 0.88, fillMode: 'grad', strokeWidth: 5.8,
    start: [8, -5],
    curves: [[0, -48, -6, -80, -14, -96], [-34, -142, -78, -168, -118, -164], [-104, -148, -98, -138, -94, -130], [-62, -90, -28, -42, -4, 0]],
    rachis: { start: [2, -10], curve: [-14, -68, -46, -114, -86, -134] },
    highlight: { start: [-38, -130], quad: [-76, -154, -104, -156], color: 'rgba(255, 118, 96, 0.48)', lineWidth: 4.8 },
  },
  // Helai 4: Jambul puncak depan kanan
  {
    rootX: 5, rootY: -5, tipX: -6, tipY: -140, lag: 2.00, lenScale: 0.72, fillMode: 'grad', strokeWidth: 5.8,
    start: [12, -3],
    curves: [[46, -48, 42, -108, -6, -140], [0, -118, -4, -104, -14, -96], [-24, -60, -16, -24, -2, -1]],
    rachis: { start: [6, -8], curve: [20, -54, 18, -94, -2, -122] },
    highlight: { start: [22, -54], quad: [22, -98, 2, -126], color: 'rgba(255, 118, 96, 0.45)', lineWidth: 4.2 },
  },
];

function drawFlowingPlumeStrand(
  t: number,
  anim: number,
  baseRot: number,
  waveSign: number,
  plG: CanvasGradient,
  s: PlumeStrandSpec,
): void {
  const dx = s.tipX - s.rootX;
  const dy = s.tipY - s.rootY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  let strandRot = baseRot * 0.68;
  let midBend = 0;
  let tipBend = 0;

  if (anim) {
    const primary = Math.sin(t * 2.85 - 0.65 - s.lag);
    const midWave = Math.sin(t * 2.85 - 1.05 - s.lag);
    const tipWave = Math.sin(t * 2.85 - 1.45 - s.lag);
    const rippleRoot = Math.sin(t * 4.8 - s.lag);
    const rippleMid = Math.sin(t * 4.8 - 0.45 - s.lag);
    const rippleTip = Math.sin(t * 4.8 - 0.9 - s.lag);

    strandRot += waveSign * (primary * 0.052 + rippleRoot * 0.020);
    midBend = s.lenScale * (waveSign * (midWave * 7.5 + rippleMid * 3.4) + baseRot * 14);
    tipBend = s.lenScale * (waveSign * (tipWave * 16.5 + rippleTip * 8.2) + baseRot * 30);
  }

  const flex = (x: number, y: number): [number, number] => {
    if (!anim) return [x, y];
    const px = x - s.rootX;
    const py = y - s.rootY;
    const prog = Math.min(1, Math.max(0, (px * ux + py * uy) / len));
    const bend = prog * ((1 - prog) * midBend * 2.2 + prog * tipBend);
    const pull = -Math.abs(bend) * 0.05;
    return [x + nx * bend + ux * pull, y + ny * bend + uy * pull];
  };

  ctx.save();
  ctx.translate(s.rootX, s.rootY);
  ctx.rotate(strandRot);
  ctx.translate(-s.rootX, -s.rootY);

  const strandPath = () => {
    ctx.beginPath();
    const [sx, sy] = flex(s.start[0], s.start[1]);
    ctx.moveTo(sx, sy);
    for (let i = 0; i < s.curves.length; i++) {
      const c = s.curves[i];
      const [c1x, c1y] = flex(c[0], c[1]);
      const [c2x, c2y] = flex(c[2], c[3]);
      const [ex, ey] = flex(c[4], c[5]);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    }
    ctx.closePath();
  };

  paint(
    strandPath,
    s.fillMode === 'dark' ? PAL.plumeDark : plG,
    PAL.plumeOutline,
    s.strokeWidth ?? 5.8,
  );

  if (s.rachis) {
    const [rx0, ry0] = flex(s.rachis.start[0], s.rachis.start[1]);
    const rc = s.rachis.curve;
    const [rc1x, rc1y] = flex(rc[0], rc[1]);
    const [rc2x, rc2y] = flex(rc[2], rc[3]);
    const [rex, rey] = flex(rc[4], rc[5]);
    ctx.strokeStyle = PAL.plumeOutline;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx0, ry0);
    ctx.bezierCurveTo(rc1x, rc1y, rc2x, rc2y, rex, rey);
    ctx.stroke();
  }

  if (s.highlight) {
    const [hx0, hy0] = flex(s.highlight.start[0], s.highlight.start[1]);
    const hq = s.highlight.quad;
    const [hqx, hqy] = flex(hq[0], hq[1]);
    const [hex, hey] = flex(hq[2], hq[3]);
    ctx.strokeStyle = s.highlight.color;
    ctx.lineWidth = s.highlight.lineWidth ?? 5.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx0, hy0);
    ctx.quadraticCurveTo(hqx, hqy, hex, hey);
    ctx.stroke();
  }

  ctx.restore();
}

    
function computeGameplayMotion(st: DedotTurnaroundState, isFront: boolean): DedotMotion {
  const anim = !st.reduceMotion;
  const t = st.time;
  const animT = Math.min(1, Math.max(0, st.animT));
  const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const easeInOut = (x: number) => {
    const c = Math.min(1, Math.max(0, x));
    return c * c * (3 - 2 * c);
  };

  const m: DedotMotion = {
    mode: st.anim,
    bodyX: 0,
    bodyY: 0,
    bodyRot: 0,
    scaleX: 1,
    scaleY: 1,
    shadowScale: 1,
    headRot: 0,
    headY: 0,
    helmetDropY: 0,
    plumeRot: 0,
    lArmRot: 0,
    lArmX: 0,
    lArmY: 0,
    rArmRot: 0,
    rArmX: 0,
    rArmY: 0,
    hammerRot: 0,
    hammerY: 0,
    blasterRot: 0,
    blasterKickX: 0,
    blasterKickY: 0,
    isSeatedKO: false,
    expr: 'happy',
    smashImpact: 0,
    muzzleFlash: 0,
    dart1Prog: -1,
    dart2Prog: -1,
    sweatDrop: 0,
    showConfetti: false,
  };

  if (st.anim === 'idle') {
    const frontGaze = isFront && Boolean(st.gazeActive);
    const gx = anim && frontGaze ? Math.max(-1, Math.min(1, st.gazeX ?? 0)) : 0;
    const gy = anim && frontGaze ? Math.max(-1, Math.min(1, st.gazeY ?? 0)) : 0;

    if (anim) {
      // 1. Napas & Squash-Stretch ritmis (~2.2 detik per siklus)
      const breath = Math.sin(t * 2.85);
      // 2. Goyangan bobot tubuh ringan lebih pelan (~4.4 detik per siklus)
      const sway = Math.sin(t * 1.42);
      // 3. Aksen gerak berkala (heft/flourish ringan palu + anggukan siap siaga setiap ~5.0 detik)
      const flourishPeriod = 5.0;
      const wrappedT = ((t % flourishPeriod) + flourishPeriod) % flourishPeriod;
      const phase = wrappedT / flourishPeriod;
      let flourish = 0;
      let flourishNod = 0;
      if (phase > 0.58 && phase < 0.94) {
        const u = (phase - 0.58) / 0.36;
        // Transisi smooth sinusoidal (C1: nilai & turunan = 0 di tepi jendela)
        flourish = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
        flourishNod = Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI);
      }

      // Pantulan napas (~13-17 unit rig), squash-and-stretch menjaga volume, & bayangan sinkron
      m.bodyY = -breath * 14.5 - flourish * 1.5;
      const squash = breath * 0.024;
      m.scaleX = 1 - squash;
      m.scaleY = 1 + squash;
      m.shadowScale = 1 - breath * 0.042;

      // Goyangan bobot tubuh ringan seperti ksatria kardus siap bertarung + condong halus ke kursor
      m.bodyX = sway * 6.0;
      m.bodyRot = sway * 0.028 + (frontGaze ? gx * 0.018 : 0);

      // Secondary motion kepala, helm, & bulu merah (jeda fase alami + lirikan 2.5D)
      const headLag = Math.sin(t * 2.85 - 0.55);
      m.headX = frontGaze ? gx * 12 : 0;
      m.headY = -headLag * 5.0 + flourishNod * 1.2 + (frontGaze ? gy * 11 : 0);
      m.headRot =
        Math.sin(t * 1.42 - 0.4) * 0.034 +
        Math.sin(t * 2.85 - 0.6) * 0.014 +
        flourishNod * 0.018 +
        (frontGaze ? gx * 0.082 : st.parallaxX * 0.025);
      m.plumeRot =
        Math.sin(t * 2.85 - 0.95) * 0.095 +
        Math.sin(t * 1.42 - 0.85) * 0.045 +
        flourishNod * 0.028 -
        (frontGaze ? gx * 0.055 : 0);

      // Lengan & senjata mainan aktif saat idle (jalur shoulder-locked + follow-through pergelangan)
      m.lArmRot =
        Math.sin(t * 2.85 - 0.45) * 0.036 +
        Math.sin(t * 1.42 - 0.25) * 0.022 +
        flourish * 0.075;
      m.lArmY = -Math.sin(t * 2.85 - 0.35) * 4.5 - flourish * 4.0;
      m.hammerRot = Math.sin(t * 2.85 - 0.85) * 0.042 + flourish * 0.052;
      m.hammerY = -Math.sin(t * 2.85 - 0.7) * 3.0 - flourish * 2.5;

      m.rArmRot =
        -Math.sin(t * 2.85 - 0.55) * 0.034 +
        Math.sin(t * 1.42 - 0.25) * 0.020 -
        flourish * 0.042;
      m.rArmY = -Math.sin(t * 2.85 - 0.42) * 4.5 - flourish * 2.0;
      m.blasterRot = -Math.sin(t * 2.85 - 0.9) * 0.040 - flourish * 0.030;
    }

    if (frontGaze) {
      if (st.hoverMood === 'danger') {
        m.expr = 'worry';
      } else if (st.hoverMood === 'excited') {
        m.expr = 'excited';
      } else if (st.hoverMood === 'focus') {
        m.expr = 'focus';
      } else {
        m.expr = 'happy';
      }
    } else {
      m.expr = 'happy';
    }
    return m;
  }

  // 2. ATTACK (0.66s lively 4-phase: coil & charge -> forward lunge shot -> snappy recoil -> bouncy settle)
  if (st.anim === 'attack') {
    const p = animT;
    const coil =
      p < 0.32
        ? easeOut(Math.min(1, p / 0.22)) *
          (1 - easeInOut(Math.max(0, (p - 0.22) / 0.10)))
        : 0;
    const charge = p < 0.34 ? Math.sin((p / 0.34) * Math.PI * 0.85) : 0;
    const lunge =
      p >= 0.24 && p < 0.46 ? Math.sin(((p - 0.24) / 0.22) * Math.PI) : 0;
    const recoilRaw = p >= 0.34 && p < 0.78 ? (p - 0.34) / 0.44 : 0;
    const kick =
      p >= 0.34 && p < 0.78
        ? Math.sin(Math.pow(recoilRaw, 0.55) * Math.PI)
        : 0;
    const settleBounce =
      p >= 0.62 ? Math.sin(((p - 0.62) / 0.38) * Math.PI) * 0.35 : 0;

    m.bodyX = -26 * coil + 56 * lunge - 36 * kick;
    m.bodyY = 28 * coil - 14 * lunge + 16 * kick - 10 * settleBounce;
    m.bodyRot = -0.075 * coil + 0.13 * lunge - 0.15 * kick;
    m.scaleX = 1 + 0.07 * coil + 0.08 * lunge - 0.06 * kick;
    m.scaleY = 1 - 0.08 * coil - 0.06 * lunge + 0.07 * kick;
    m.shadowScale = 1 + 0.09 * coil - 0.08 * lunge - 0.05 * kick;

    m.lArmRot = -0.45 * coil - 0.18 * lunge - 0.62 * kick;
    m.lArmX = -22 * coil - 10 * kick;
    m.lArmY = 14 * coil - 16 * kick;
    m.hammerRot = -0.20 * coil - 0.28 * kick;

    m.rArmRot = -0.10 * coil + 0.16 * lunge - 0.36 * kick;
    m.rArmX = -18 * coil + 46 * lunge - 22 * kick;
    m.rArmY = 14 * coil - 22 * lunge - 38 * kick;
    m.blasterKickX = -12 * coil - 46 * kick;
    m.blasterKickY = -26 * kick;
    m.blasterRot = 0.08 * lunge - 0.38 * kick + 0.10 * settleBounce;
    m.blasterCharge = charge;
    m.attackAccent = st.attackColor || '#ffcf56';
    m.muzzleFlash =
      p >= 0.33 && p <= 0.58
        ? Math.pow(Math.sin(((p - 0.33) / 0.25) * Math.PI), 0.75)
        : 0;
    m.dart1Prog = p >= 0.34 && p <= 0.62 ? (p - 0.34) / 0.28 : -1;
    m.dart2Prog = p >= 0.38 && p <= 0.66 ? (p - 0.38) / 0.28 : -1;

    m.headRot = -0.09 * coil + 0.10 * lunge - 0.17 * kick;
    m.headY = 12 * coil - 10 * kick;
    m.plumeRot =
      -0.22 * coil - 0.16 * lunge + 0.38 * kick - 0.14 * settleBounce;
    m.expr = 'attack';
    return m;
  }

  // 3. CAST (SIHIR: mengangkat & menyalurkan sihir lewat palu paus bersinar, blaster tetap tenang)
  if (st.anim === 'cast') {
    const p = animT;
    const enter = easeOut(Math.min(1, p / 0.22));
    const exit = p > 0.76 ? 1 - easeInOut((p - 0.76) / 0.24) : 1;
    const lift = enter * exit;
    const castSurge = p >= 0.24 && p <= 0.62 ? Math.sin(((p - 0.24) / 0.38) * Math.PI) : 0;
    const pulse = anim ? Math.sin(t * 11.0) * 0.028 * lift : 0;

    m.bodyY = -10 * lift - 6 * castSurge;
    m.bodyRot = -0.048 * lift;

    m.lArmRot = (isFront ? 0.56 : 0.74) * lift + 0.12 * castSurge + pulse;
    m.lArmX = (isFront ? -22 : -28) * lift;
    m.lArmY = (isFront ? -76 : -98) * lift - 10 * castSurge;
    m.hammerRot = (isFront ? -0.18 : -0.16) * lift - 0.14 * castSurge + pulse * 1.4;
    m.hammerY = -8 * castSurge;
    m.hammerMagicGlow = Math.min(1, lift * 0.82 + castSurge * 0.45);
    m.hammerMagicColor = st.castGlowColor || '#c792ff';

    m.rArmRot = 0.04 * lift;
    m.rArmX = 0;
    m.rArmY = 10 * lift;
    m.blasterRot = 0.05 * lift;
    m.blasterKickX = 0;
    m.blasterKickY = 0;
    m.muzzleFlash = 0;

    m.headRot = -0.055 * lift;
    m.plumeRot = 0.11 * lift + pulse * 2.2;
    m.expr = 'cast';
    return m;
  }

  // 4. BLOCK:
  //    A) Saat kartu PERISAI dimainkan (tampak depan merasa aman & kuat)
  //    B) Saat menahan serangan musuh di OTS (kuda-kuda rendah siap menangkis)
  if (st.anim === 'block') {
    const p = animT;
    if (isFront && st.shieldBuffPose) {
      const dip = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) : 0;
      const proudEnter = easeOut(Math.min(1, Math.max(0, (p - 0.10) / 0.22)));
      const proudExit = p > 0.78 ? 1 - easeInOut((p - 0.78) / 0.22) : 1;
      const proud = proudEnter * proudExit;
      const happyBounce = anim ? Math.sin(t * 9.5) * proud : 0;
      const gx = anim && st.gazeActive ? Math.max(-1, Math.min(1, st.gazeX ?? 0)) : 0;
      const gy = anim && st.gazeActive ? Math.max(-1, Math.min(1, st.gazeY ?? 0)) : 0;

      m.bodyY = 12 * dip - 18 * proud - Math.abs(happyBounce) * 5.0;
      m.scaleX = 1 + 0.045 * dip + 0.052 * proud;
      m.scaleY = 1 - 0.045 * dip + 0.048 * proud;
      m.bodyRot = -0.025 * proud + happyBounce * 0.022 + gx * 0.016;
      m.shadowScale = 1 + 0.05 * dip - 0.04 * proud;

      m.lArmRot = 0.42 * proud + happyBounce * 0.08;
      m.lArmX = 10 * proud;
      m.lArmY = -36 * proud - Math.abs(happyBounce) * 5;
      m.hammerRot = -0.22 * proud + happyBounce * 0.06;

      m.rArmRot = -0.44 * proud - happyBounce * 0.08;
      m.rArmX = -8 * proud;
      m.rArmY = -34 * proud - Math.abs(happyBounce) * 5;
      m.blasterRot = -0.14 * proud - happyBounce * 0.05;

      m.headX = gx * 11;
      m.headY = 4 * dip - 6 * proud + gy * 10;
      m.headRot = -0.055 * proud + happyBounce * 0.032 + gx * 0.075;
      m.plumeRot = 0.14 * proud + happyBounce * 0.06 - gx * 0.045;
      m.expr = 'shield_proud';
      m.isSafeStrongShield = true;
      return m;
    }

    const enter = easeOut(Math.min(1, p / 0.26));
    const exit = p > 0.74 ? 1 - easeInOut((p - 0.74) / 0.26) : 1;
    const brace = enter * exit;
    const breathe = anim ? Math.sin(t * 4.2) * 2.0 * brace : 0;

    m.bodyY = 26 * brace + breathe;
    m.shadowScale = 1 + 0.06 * brace;

    m.lArmRot = (isFront ? 0.24 : 0.20) * brace;
    m.lArmX = 0;
    m.lArmY = 6 * brace;
    m.hammerRot = (isFront ? -0.14 : -0.12) * brace;

    m.rArmRot = 0.16 * brace;
    m.rArmX = 0;
    m.rArmY = 6 * brace;

    m.headRot = 0.03 * brace;
    m.headY = 6 * brace;
    m.plumeRot = -0.05 * brace;
    m.expr = 'block';
    m.isSafeStrongShield = false;
    return m;
  }

  // 5. HURT (0.58s / 0.62s, terpental kuat ke belakang + kaki kanan terangkat + ekspresi > <)
  if (st.anim === 'hurt') {
    const p = animT;
    const enter = easeOut(Math.min(1, p / 0.20));
    const exit = p > 0.72 ? 1 - easeInOut((p - 0.72) / 0.28) : 1;
    const hit = enter * exit;
    const shiver = anim ? Math.sin(t * 28) * 3.0 * (p < 0.55 ? 1 : 0.2) * hit : 0;

    m.bodyX = -32 * hit + shiver * 1.4;
    m.bodyY = -12 * hit;
    m.bodyRot = -0.22 * hit;
    m.scaleX = 1 - 0.07 * hit;
    m.scaleY = 1 + 0.07 * hit;
    m.shadowScale = 1 - 0.12 * hit;

    m.lArmRot = -0.56 * hit;
    m.rArmRot = (isFront ? -0.18 : -0.30) * hit;
    m.rArmX = (isFront ? 14 : 6) * hit;

    m.headRot = -0.15 * hit;
    m.helmetDropY = -8 * hit;
    m.plumeRot = -0.26 * hit;
    m.expr = 'hit';
    return m;
  }

  // 6. VICTORY (melompat gembira kontinu menghadap depan mengangkat kedua senjata!)
  if (st.anim === 'victory') {
    const vt = st.victoryTime;
    const celebrateRamp = easeOut(Math.min(1, Math.max(0, (vt - 0.28) / 0.34)));
    const hop = anim ? Math.abs(Math.sin(Math.max(0, vt - 0.24) * 3.8)) * celebrateRamp : 0.78;
    const land = anim ? Math.pow(Math.max(0, 1 - hop), 3) * celebrateRamp : 0;
    const sway = anim ? Math.sin(vt * 3.8) * 0.048 * celebrateRamp : 0;

    m.bodyY = -92 * hop + land * 8;
    m.bodyRot = sway;
    m.scaleX = 1 - 0.04 * hop + land * 0.07;
    m.scaleY = 1 + 0.05 * hop - land * 0.07;
    m.shadowScale = 1 - 0.26 * hop + land * 0.05;

    m.lLegRot = 0.26 * hop;
    m.lLegX = 10 * hop;
    m.lLegY = -18 * hop;
    m.rLegRot = -0.26 * hop;
    m.rLegX = -10 * hop;
    m.rLegY = -18 * hop;

    const armLift = Math.max(0.45 * celebrateRamp, hop);
    m.lArmRot = 0.36 * armLift + sway;
    m.lArmX = 6 * hop;
    m.lArmY = -28 * armLift;
    m.rArmRot = -0.62 * armLift - sway;
    m.rArmX = 8 * hop;
    m.rArmY = -30 * armLift;

    m.headRot = sway * 1.1;
    m.plumeRot = anim ? Math.sin(vt * 7.6) * 0.14 * celebrateRamp : 0;
    m.expr = 'victory';
    m.showConfetti = isFront && celebrateRamp > 0.35;
    return m;
  }

  // 7. DEATH (1.10s, bayi duduk KO menjatuhkan senjata & menangis tersedu)
  if (st.anim === 'death') {
    const slump = easeOut(Math.min(1, animT / 0.42));
    const sob = anim ? Math.sin(t * 6.5) * 3.0 : 0;

    m.isSeatedKO = true;
    m.bodyY = 78 * slump + Math.abs(sob) * 0.8;
    m.bodyRot = anim ? Math.sin(t * 3.25) * 0.025 : 0;
    m.shadowScale = 1.16;
    m.headRot = anim ? Math.sin(t * 3.25) * 0.045 : 0.02;
    m.headY = 6 * slump + sob * 0.6;
    m.helmetDropY = 0;
    m.plumeRot = -0.08 * slump + (anim ? Math.sin(t * 6.5) * 0.06 : 0);
    m.expr = 'death';
    return m;
  }

  return m;
}

const FrontRig = (() => {
      // LAYER 2: CHUBBY LEGS & ANATOMICALLY ACCURATE 5-TOE FEET
    // -------------------------------------------------------------------------
    function drawLeftLeg() {
      const legPath = () => {
        ctx.beginPath();
        // Upper inner thigh emerging from under diaper
        ctx.moveTo(504, 822);
        // Inner thigh down to ankle
        ctx.bezierCurveTo(482, 856, 466, 882, 452, 916);
        // Inner ankle & heel curve down to big toe (medial/inner side!)
        ctx.bezierCurveTo(454, 944, 444, 960, 422, 960);
        // Big toe (innermost, widest)
        ctx.bezierCurveTo(408, 964, 396, 964, 386, 960);
        // 2nd toe
        ctx.bezierCurveTo(376, 964, 365, 964, 357, 959);
        // 3rd toe
        ctx.bezierCurveTo(348, 962, 340, 960, 336, 955);
        // 4th & pinky toe curving smoothly up into outer instep
        ctx.bezierCurveTo(327, 952, 326, 938, 338, 926);
        ctx.bezierCurveTo(348, 915, 364, 908, 374, 902);
        // Outer calf & chubby thigh curving up into diaper
        ctx.bezierCurveTo(372, 854, 386, 804, 404, 766);
        ctx.closePath();
      };

      const g = ctx.createLinearGradient(390, 770, 445, 965);
      g.addColorStop(0, PAL.skinLight);
      g.addColorStop(0.55, PAL.skinBase);
      g.addColorStop(1, '#f7c29c');

      paint(legPath, g, PAL.ink, 6.2);

      // Clipped interior cel-shading details
      ctx.save();
      legPath();
      ctx.clip();
      // Cast shadow from diaper leg cuff
      ctx.fillStyle = PAL.skinShade;
      ctx.beginPath();
      ctx.ellipse(446, 784, 78, 32, 0.32, 0, Math.PI * 2);
      ctx.fill();
      // Subtle inner thigh warmth
      ctx.fillStyle = 'rgba(231, 152, 117, 0.28)';
      ctx.beginPath();
      ctx.ellipse(488, 868, 22, 44, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Sleeker, softer curved peach-terracotta knee crescent
      ctx.fillStyle = 'rgba(231, 152, 117, 0.78)';
      ctx.beginPath();
      ctx.moveTo(406, 840);
      ctx.quadraticCurveTo(426, 856, 445, 854);
      ctx.quadraticCurveTo(425, 866, 406, 850);
      ctx.closePath();
      ctx.fill();
      // Soft chubby baby ankle-crease shading
      ctx.fillStyle = 'rgba(226, 146, 108, 0.34)';
      ctx.beginPath();
      ctx.ellipse(414, 906, 26, 7.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Soft cream highlight above knee
      ctx.fillStyle = 'rgba(255, 248, 238, 0.45)';
      ctx.beginPath();
      ctx.ellipse(422, 836, 16, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Soft highlight on instep
      ctx.beginPath();
      ctx.ellipse(394, 932, 22, 10, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Re-stroke clean outer ink
      paint(legPath, null, PAL.ink, 6.2);

      // 4 tiny crisp toe divider ticks
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      [
        [394, 949, 391, 960],
        [374, 949, 370, 960],
        [356, 948, 352, 958],
        [342, 944, 338, 953]
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
    }

    function drawRightLeg() {
      const legPath = () => {
        ctx.beginPath();
        // Upper inner thigh emerging from diaper
        ctx.moveTo(584, 832);
        // Inner thigh down to inner ankle
        ctx.bezierCurveTo(596, 862, 604, 892, 610, 922);
        // Inner ankle curving down to medial big toe
        ctx.bezierCurveTo(604, 946, 612, 962, 636, 962);
        // Big toe
        ctx.bezierCurveTo(648, 966, 662, 966, 672, 962);
        // 2nd toe
        ctx.bezierCurveTo(682, 966, 692, 965, 700, 960);
        // 3rd toe
        ctx.bezierCurveTo(708, 963, 718, 960, 722, 954);
        // 4th & pinky toe curving up into outer foot
        ctx.bezierCurveTo(736, 952, 740, 938, 726, 924);
        ctx.bezierCurveTo(716, 914, 706, 908, 698, 902);
        // Outer calf & plump thigh back into diaper
        ctx.bezierCurveTo(708, 856, 704, 804, 690, 768);
        ctx.closePath();
      };

      const g = ctx.createLinearGradient(650, 770, 660, 965);
      g.addColorStop(0, PAL.skinLight);
      g.addColorStop(0.55, PAL.skinBase);
      g.addColorStop(1, '#f7c29c');

      paint(legPath, g, PAL.ink, 6.2);

      ctx.save();
      legPath();
      ctx.clip();
      // Cast shadow from diaper rim
      ctx.fillStyle = PAL.skinShade;
      ctx.beginPath();
      ctx.ellipse(646, 788, 76, 32, -0.32, 0, Math.PI * 2);
      ctx.fill();
      // Inner thigh warmth
      ctx.fillStyle = 'rgba(231, 152, 117, 0.28)';
      ctx.beginPath();
      ctx.ellipse(598, 872, 20, 42, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Sleeker, softer curved peach-terracotta knee crescent
      ctx.fillStyle = 'rgba(231, 152, 117, 0.78)';
      ctx.beginPath();
      ctx.moveTo(686, 844);
      ctx.quadraticCurveTo(667, 860, 646, 859);
      ctx.quadraticCurveTo(665, 870, 686, 854);
      ctx.closePath();
      ctx.fill();
      // Soft chubby baby ankle-crease shading
      ctx.fillStyle = 'rgba(226, 146, 108, 0.34)';
      ctx.beginPath();
      ctx.ellipse(654, 908, 26, 7.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
      // Cream highlight above knee
      ctx.fillStyle = 'rgba(255, 248, 238, 0.45)';
      ctx.beginPath();
      ctx.ellipse(666, 840, 16, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Instep highlight
      ctx.beginPath();
      ctx.ellipse(672, 932, 22, 10, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      paint(legPath, null, PAL.ink, 6.2);

      // 4 crisp toe divider ticks
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      [
        [668, 950, 671, 962],
        [688, 950, 691, 961],
        [705, 948, 709, 958],
        [719, 943, 723, 952]
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
    }

    // -------------------------------------------------------------------------
    // LAYER 3: RUFFLED CLOTH DIAPER, BLUE U-BAND & PRINTED TEDDY BEAR
    // -------------------------------------------------------------------------
    function drawDiaper() {
      const diaperPath = () => {
        ctx.beginPath();
        ctx.moveTo(432, 700);
        ctx.lineTo(682, 700);
        // Right puffed leg-cuff ruffle
        ctx.bezierCurveTo(708, 726, 720, 756, 724, 770);
        ctx.bezierCurveTo(726, 784, 712, 792, 702, 782);
        ctx.quadraticCurveTo(688, 770, 668, 774);
        // Bottom curved crotch
        ctx.bezierCurveTo(632, 818, 594, 845, 554, 845);
        ctx.bezierCurveTo(514, 845, 476, 818, 434, 774);
        // Left puffed leg-cuff ruffle
        ctx.quadraticCurveTo(412, 770, 396, 784);
        ctx.bezierCurveTo(384, 786, 378, 774, 386, 760);
        ctx.bezierCurveTo(396, 740, 412, 720, 432, 700);
        ctx.closePath();
      };

      paint(diaperPath, PAL.diaperWhite, PAL.ink, 6.2);

      // Clipped interior diaper shading + Royal Blue U-Band
      ctx.save();
      diaperPath();
      ctx.clip();

      // Soft cast shadow along top under cardboard breastplate
      ctx.fillStyle = 'rgba(176, 174, 194, 0.42)';
      ctx.fillRect(370, 696, 370, 18);

      // Cool lavender-gray shading inside left & right ruffled leg-cuffs
      ctx.fillStyle = PAL.diaperShade;
      ctx.beginPath();
      ctx.ellipse(404, 772, 34, 14, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(702, 774, 34, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Royal Blue U-Band Trim (filled outer band + inner white cutout)
      const blueOuter = () => {
        ctx.beginPath();
        ctx.moveTo(458, 696);
        ctx.bezierCurveTo(448, 776, 496, 848, 554, 848);
        ctx.bezierCurveTo(614, 848, 666, 776, 658, 696);
        ctx.lineTo(638, 696);
        ctx.bezierCurveTo(644, 764, 604, 822, 554, 822);
        ctx.bezierCurveTo(506, 822, 468, 764, 476, 696);
        ctx.closePath();
      };
      paint(blueOuter, PAL.diaperBlue, PAL.inkBlue, 4.4);

      // Darker blue underside shadow along bottom crotch of U-band
      ctx.fillStyle = PAL.diaperBlueDark;
      ctx.beginPath();
      ctx.ellipse(554, 838, 60, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Clean outer ink pass for diaper
      paint(diaperPath, null, PAL.ink, 6.2);

      // Subtle inner ruffle crease lines on left & right leg-cuffs
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(392, 764); ctx.quadraticCurveTo(410, 756, 424, 764);
      ctx.moveTo(714, 766); ctx.quadraticCurveTo(698, 756, 684, 764);
      ctx.stroke();

      // Printed Cute Golden-Tan Teddy Bear Face (exact match: clean flat graphic, no dark outline!)
      ctx.save();
      ctx.translate(564, 760);

      // Bear ears
      [[-36, -24], [36, -24]].forEach(([ex, ey]) => {
        ctx.fillStyle = PAL.bearTan;
        ctx.beginPath();
        ctx.arc(ex, ey, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.bearInner;
        ctx.beginPath();
        ctx.arc(ex, ey + 1, 8.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Bear head oval
      ctx.fillStyle = PAL.bearTan;
      ctx.beginPath();
      ctx.ellipse(0, 2, 44, 37, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft cream muzzle oval
      ctx.fillStyle = '#f8d5a2';
      ctx.beginPath();
      ctx.ellipse(0, 11, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rosy cheeks on bear
      ctx.fillStyle = 'rgba(240, 125, 110, 0.28)';
      ctx.beginPath(); ctx.ellipse(-24, 9, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(24, 9, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

      // Bear eyes
      ctx.fillStyle = PAL.inkDark;
      ctx.beginPath(); ctx.arc(-18, -1, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(18, -1, 5.2, 0, Math.PI * 2); ctx.fill();
      // Tiny eye glints
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-19.5, -2.5, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16.5, -2.5, 1.5, 0, Math.PI * 2); ctx.fill();

      // Bear nose
      ctx.fillStyle = PAL.inkDark;
      ctx.beginPath();
      ctx.ellipse(0, 6, 7.0, 5.0, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bear "w" smile
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5.5, 13.5, 5.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.5, 13.5, 5.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 4: STAR-PATTERNED SLEEVES, CARDBOARD BREASTPLATE & SIDE FLAPS
    // -------------------------------------------------------------------------
    function drawSleeves() {
      // --- Left sleeve (viewer's left, baby's right arm) - puffy short sleeve exposing chubby forearm ---
      const lSleeve = () => {
        ctx.beginPath();
        ctx.moveTo(470, 514);
        ctx.bezierCurveTo(446, 498, 428, 492, 414, 496);
        ctx.bezierCurveTo(402, 522, 400, 558, 412, 592);
        ctx.bezierCurveTo(426, 604, 444, 606, 456, 600);
        ctx.closePath();
      };
      paint(lSleeve, PAL.sleeveWhite, PAL.ink, 6.0);
      ctx.save();
      lSleeve();
      ctx.clip();
      ctx.fillStyle = PAL.sleeveShade;
      ctx.beginPath();
      ctx.ellipse(432, 596, 40, 16, 0.25, 0, Math.PI * 2);
      ctx.fill();
      drawStar5(438, 524, 23, 10.5, -0.18, PAL.starBlue);
      drawStar5(416, 574, 20, 9.5, 0.25, PAL.starBlue);
      drawStar5(456, 578, 17, 8, -0.35, PAL.starBlue);
      ctx.restore();
      paint(lSleeve, null, PAL.ink, 6.0);

      // --- Right sleeve (viewer's right, baby's left arm) - puffy short sleeve exposing chubby forearm ---
      const rSleeve = () => {
        ctx.beginPath();
        ctx.moveTo(656, 540);
        ctx.bezierCurveTo(680, 542, 698, 550, 710, 562);
        ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
        ctx.bezierCurveTo(676, 648, 666, 642, 660, 634);
        ctx.closePath();
      };
      paint(rSleeve, PAL.sleeveWhite, PAL.ink, 6.0);
      ctx.save();
      rSleeve();
      ctx.clip();
      ctx.fillStyle = PAL.sleeveShade;
      ctx.beginPath();
      ctx.ellipse(682, 638, 36, 15, -0.2, 0, Math.PI * 2);
      ctx.fill();
      drawStar5(682, 586, 22, 10, 0.2, PAL.starBlue);
      drawStar5(698, 630, 18, 8.5, -0.25, PAL.starBlue);
      drawStar5(664, 546, 17, 8, 0.3, PAL.starBlue);
      ctx.restore();
      paint(rSleeve, null, PAL.ink, 6.0);
    }

    // Overlapping front cuff layer drawn AFTER forearms so baby arms visibly emerge FROM INSIDE the sleeves!
    function drawSleeveCuffsOverlay() {
      // Subtle 3D dark inner-cuff depth shadow behind left cuff lip where right forearm emerges
      ctx.save();
      ctx.fillStyle = 'rgba(54, 42, 68, 0.24)';
      ctx.beginPath();
      ctx.ellipse(407, 543, 13, 39, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Left sleeve front cuff (overlaps right forearm base cleanly)
      const lCuff = () => {
        ctx.beginPath();
        ctx.moveTo(458, 514);
        ctx.bezierCurveTo(442, 498, 426, 492, 412, 496);
        ctx.bezierCurveTo(400, 522, 398, 558, 412, 592);
        ctx.bezierCurveTo(426, 604, 442, 604, 452, 598);
        ctx.lineTo(458, 514);
        ctx.closePath();
      };
      paint(lCuff, PAL.sleeveWhite, null, 0);
      ctx.save();
      lCuff();
      ctx.clip();
      ctx.fillStyle = PAL.sleeveShade;
      ctx.beginPath();
      ctx.ellipse(432, 596, 40, 16, 0.25, 0, Math.PI * 2);
      ctx.fill();
      drawStar5(438, 524, 23, 10.5, -0.18, PAL.starBlue);
      drawStar5(416, 574, 20, 9.5, 0.25, PAL.starBlue);
      drawStar5(456, 578, 17, 8, -0.35, PAL.starBlue);
      ctx.restore();
      // Stroke ONLY the outer cuff opening & top/bottom sleeve rims (leaving breastplate side clean!)
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(456, 512);
      ctx.bezierCurveTo(442, 498, 426, 492, 412, 496);
      ctx.bezierCurveTo(400, 522, 398, 558, 412, 592);
      ctx.bezierCurveTo(424, 602, 438, 604, 450, 598);
      ctx.stroke();

      // Subtle 3D dark inner-cuff depth shadow behind right cuff lip where left forearm emerges
      ctx.save();
      ctx.fillStyle = 'rgba(54, 42, 68, 0.24)';
      ctx.beginPath();
      ctx.ellipse(704, 603, 12, 35, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right sleeve front cuff (overlaps left forearm base cleanly)
      const rCuff = () => {
        ctx.beginPath();
        ctx.moveTo(664, 544);
        ctx.bezierCurveTo(682, 544, 698, 550, 710, 562);
        ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
        ctx.bezierCurveTo(676, 648, 668, 642, 664, 634);
        ctx.closePath();
      };
      paint(rCuff, PAL.sleeveWhite, null, 0);
      ctx.save();
      rCuff();
      ctx.clip();
      ctx.fillStyle = PAL.sleeveShade;
      ctx.beginPath();
      ctx.ellipse(682, 638, 36, 15, -0.2, 0, Math.PI * 2);
      ctx.fill();
      drawStar5(682, 586, 22, 10, 0.2, PAL.starBlue);
      drawStar5(698, 630, 18, 8.5, -0.25, PAL.starBlue);
      drawStar5(664, 546, 17, 8, 0.3, PAL.starBlue);
      ctx.restore();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(666, 542);
      ctx.bezierCurveTo(684, 544, 698, 550, 710, 562);
      ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
      ctx.bezierCurveTo(678, 648, 670, 644, 666, 638);
      ctx.stroke();
    }

    function drawCardboardArmor() {
      // Chubby skin-toned baby neck connecting head solidly to torso (zero white gap!)
      const neckPath = () => {
        ctx.beginPath();
        ctx.moveTo(474, 496);
        ctx.lineTo(636, 500);
        ctx.bezierCurveTo(638, 524, 636, 544, 630, 552);
        ctx.lineTo(480, 552);
        ctx.bezierCurveTo(474, 542, 472, 522, 474, 496);
        ctx.closePath();
      };
      paint(neckPath, PAL.skinBase, PAL.ink, 5.4);
      // Warm cast shadow under baby's chin across the neck
      ctx.save();
      neckPath();
      ctx.clip();
      ctx.fillStyle = PAL.skinShade;
      ctx.beginPath();
      ctx.ellipse(554, 514, 78, 22, 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      paint(neckPath, null, PAL.ink, 5.4);

      // Peeking blue undershirt collar neckline hugging the lower neck
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(476, 530);
        ctx.quadraticCurveTo(556, 550, 634, 534);
        ctx.lineTo(634, 556);
        ctx.lineTo(476, 556);
        ctx.closePath();
      }, PAL.shirtBlue, PAL.ink, 5.0);

      // --- Left Flared Hip Flap + Dark Underside + Blue Waist Strap ---
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(366, 724);
        ctx.lineTo(404, 744);
        ctx.lineTo(426, 718);
        ctx.lineTo(396, 712);
        ctx.closePath();
      }, PAL.cbUnder, PAL.ink, 5.6);

      const lFlapPath = () => {
        ctx.beginPath();
        ctx.moveTo(432, 604);
        ctx.lineTo(454, 604);
        ctx.lineTo(436, 718);
        ctx.lineTo(366, 724);
        ctx.closePath();
      };
      paint(lFlapPath, PAL.cbMid, PAL.ink, 6.0);
      ctx.save();
      lFlapPath();
      ctx.clip();
      drawCardboardTexture(364, 602, 456, 726, 12, -22);
      ctx.fillStyle = 'rgba(150, 82, 30, 0.28)';
      ctx.fillRect(362, 710, 96, 16);
      ctx.restore();
      paint(lFlapPath, null, PAL.ink, 6.0);

      // Left royal blue waist strap tucked cleanly between flap & plate
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(418, 656);
        ctx.lineTo(444, 654);
        ctx.lineTo(440, 674);
        ctx.lineTo(412, 676);
        ctx.closePath();
      }, PAL.shirtBlue, PAL.ink, 4.4);

      // --- Right Flared Hip Flap + Dark Underside + Full Cardboard Texture ---
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(746, 724);
        ctx.lineTo(710, 748);
        ctx.lineTo(686, 718);
        ctx.lineTo(718, 712);
        ctx.closePath();
      }, PAL.cbUnder, PAL.ink, 5.6);

      const rFlapPath = () => {
        ctx.beginPath();
        ctx.moveTo(674, 604);
        ctx.lineTo(698, 616);
        ctx.lineTo(746, 724);
        ctx.lineTo(680, 718);
        ctx.closePath();
      };
      paint(rFlapPath, PAL.cbMid, PAL.ink, 6.0);
      ctx.save();
      rFlapPath();
      ctx.clip();
      drawCardboardTexture(672, 602, 750, 726, 12, 24);
      ctx.fillStyle = 'rgba(150, 82, 30, 0.28)';
      ctx.fillRect(672, 710, 80, 16);
      ctx.restore();
      paint(rFlapPath, null, PAL.ink, 6.0);

      // Right royal blue waist strap tucked cleanly
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(672, 654);
        ctx.lineTo(698, 656);
        ctx.lineTo(704, 676);
        ctx.lineTo(678, 674);
        ctx.closePath();
      }, PAL.shirtBlue, PAL.ink, 4.4);

      // --- Main Front Cardboard Breastplate ---
      const platePath = () => {
        ctx.beginPath();
        ctx.moveTo(484, 540);
        ctx.lineTo(632, 542);
        ctx.quadraticCurveTo(644, 542, 648, 554);
        ctx.lineTo(686, 688);
        ctx.quadraticCurveTo(689, 702, 674, 702);
        ctx.lineTo(442, 702);
        ctx.quadraticCurveTo(427, 702, 431, 688);
        ctx.lineTo(470, 554);
        ctx.quadraticCurveTo(474, 540, 484, 540);
        ctx.closePath();
      };

      const plateG = ctx.createLinearGradient(556, 540, 556, 704);
      plateG.addColorStop(0, PAL.cbLight);
      plateG.addColorStop(0.35, PAL.cbBase);
      plateG.addColorStop(0.88, PAL.cbMid);
      plateG.addColorStop(1, PAL.cbShade);

      paint(platePath, plateG, PAL.ink, 6.4);

      // Clipped interior cardboard details (fluting, chin cast shadow, bevels)
      ctx.save();
      platePath();
      ctx.clip();

      // Rich tactile corrugated cardboard fluting & kraft fiber grain
      drawCardboardTexture(430, 538, 690, 706, 14, 0);

      // Top edge bright cardboard cut-edge bevel highlight
      ctx.fillStyle = 'rgba(255, 245, 216, 0.62)';
      ctx.fillRect(464, 540, 190, 9);

      // Cast shadow from baby's chin onto upper center of chest plate
      ctx.fillStyle = 'rgba(155, 84, 34, 0.22)';
      ctx.beginPath();
      ctx.ellipse(556, 544, 68, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bottom corrugated cut-edge thickness shadow + tiny fluted wave notches
      ctx.fillStyle = 'rgba(156, 86, 32, 0.36)';
      ctx.fillRect(424, 688, 270, 18);
      ctx.strokeStyle = 'rgba(110, 56, 18, 0.35)';
      ctx.lineWidth = 2.0;
      for (let x = 442; x <= 674; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 693);
        ctx.lineTo(x, 702);
        ctx.stroke();
      }
      ctx.restore();

      // Re-stroke crisp outer border
      paint(platePath, null, PAL.ink, 6.4);

      // --- Left & Right Textured Cardboard Shoulder Tabs + Metallic Rivets ---
      // Left shoulder tab
      ctx.save();
      ctx.fillStyle = 'rgba(132, 72, 30, 0.25)';
      ctx.beginPath();
      ctx.roundRect(453, 524, 42, 54, 6);
      ctx.fill();
      const lTabPath = () => {
        ctx.beginPath();
        ctx.moveTo(462, 514);
        ctx.lineTo(494, 524);
        ctx.lineTo(486, 570);
        ctx.lineTo(452, 562);
        ctx.closePath();
      };
      paint(lTabPath, PAL.cbBase, PAL.ink, 5.4);
      ctx.save();
      lTabPath();
      ctx.clip();
      drawCardboardTexture(450, 512, 496, 572, 10, -4);
      ctx.fillStyle = 'rgba(255, 245, 216, 0.45)';
      ctx.fillRect(452, 514, 44, 7);
      ctx.fillStyle = 'rgba(150, 82, 30, 0.26)';
      ctx.fillRect(450, 560, 44, 12);
      ctx.restore();
      paint(lTabPath, null, PAL.ink, 5.4);
      // Silver rivet (left)
      paint(() => {
        ctx.beginPath();
        ctx.arc(472, 550, 8.2, 0, Math.PI * 2);
      }, PAL.rivetLight, PAL.ink, 3.6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(470, 547.5, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Right shoulder tab
      ctx.save();
      ctx.fillStyle = 'rgba(132, 72, 30, 0.25)';
      ctx.beginPath();
      ctx.roundRect(624, 538, 48, 52, 6);
      ctx.fill();
      const rTabPath = () => {
        ctx.beginPath();
        ctx.moveTo(626, 534);
        ctx.lineTo(664, 532);
        ctx.lineTo(676, 582);
        ctx.lineTo(632, 584);
        ctx.closePath();
      };
      paint(rTabPath, PAL.cbBase, PAL.ink, 5.4);
      ctx.save();
      rTabPath();
      ctx.clip();
      drawCardboardTexture(624, 530, 678, 586, 10, 5);
      ctx.fillStyle = 'rgba(255, 245, 216, 0.45)';
      ctx.fillRect(624, 532, 52, 7);
      ctx.fillStyle = 'rgba(150, 82, 30, 0.26)';
      ctx.fillRect(624, 574, 56, 12);
      ctx.restore();
      paint(rTabPath, null, PAL.ink, 5.4);
      // Silver rivet (right)
      paint(() => {
        ctx.beginPath();
        ctx.arc(652, 566, 8.2, 0, Math.PI * 2);
      }, PAL.rivetLight, PAL.ink, 3.6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(650, 563.5, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // --- Bold Hand-Drawn Red 3-Peak Crown Emblem ---
      ctx.save();
      ctx.strokeStyle = PAL.crownRed;
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(510, 656);
      ctx.lineTo(503, 592);
      ctx.lineTo(536, 616);
      ctx.lineTo(557, 574);
      ctx.lineTo(578, 616);
      ctx.lineTo(612, 590);
      ctx.lineTo(604, 656);
      ctx.closePath();
      ctx.stroke();

      // Subtle brighter red center stroke for hand-painted marker texture
      ctx.strokeStyle = 'rgba(255, 118, 92, 0.28)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 5: INFLATABLE WHALE HAMMER + 3 COMIC MARKS + RIGHT HAND GRIP
    // -------------------------------------------------------------------------
    function drawHammerAndRightHand(t: number, motion?: DedotMotion) {
      const anim = state.mode !== 'static' ? 1 : 0;
      const swing = motion ? motion.hammerRot : Math.sin(t * 2.6) * 0.025 * anim;
      const hy = motion ? motion.hammerY : 0;
      const beadBob = Math.sin(t * 3.4) * 2.5 * anim;

      ctx.save();
      // Pivot around the baby's right grip (330, 512)
      ctx.translate(330, 512 + hy);
      ctx.rotate(swing);
      ctx.translate(-330, -512);

      // --- 5.2 Blue Inflatable Hammer Handle & Bulbous Pommel ---
      ctx.save();
      ctx.translate(314, 466);
      ctx.rotate(-0.28);

      // Handle shaft + pommel silhouette
      const shaftPath = () => {
        ctx.beginPath();
        ctx.moveTo(-28, -108);
        ctx.lineTo(28, -108);
        ctx.lineTo(34, 86);
        // Bulbous round pommel knob at bottom
        ctx.bezierCurveTo(54, 102, 48, 152, 0, 154);
        ctx.bezierCurveTo(-48, 152, -54, 102, -34, 86);
        ctx.closePath();
      };

      const shaftG = ctx.createLinearGradient(-42, 0, 42, 0);
      shaftG.addColorStop(0, PAL.hammerBlueMid);
      shaftG.addColorStop(0.28, PAL.hammerBlueBright);
      shaftG.addColorStop(0.70, PAL.hammerBlueMid);
      shaftG.addColorStop(1, PAL.hammerBlueDark);

      paint(shaftPath, shaftG, PAL.inkBlue, 6.2);

      // Clipped glossy vertical highlight & pommel reflection
      ctx.save();
      shaftPath();
      ctx.clip();
      ctx.fillStyle = PAL.hammerHighlight;
      ctx.beginPath();
      ctx.roundRect(-14, -96, 15, 198, 7);
      ctx.fill();
      // Pommel crescent shine
      ctx.fillStyle = 'rgba(182, 234, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(-14, 118, 18, 0, Math.PI * 2);
      ctx.fill();
      // Pommel lower deep-blue shadow
      ctx.fillStyle = 'rgba(18, 62, 148, 0.35)';
      ctx.beginPath();
      ctx.ellipse(8, 144, 44, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      paint(shaftPath, null, PAL.inkBlue, 6.2);

      // Top Blue Collar Ring where handle meets inflatable barrel
      const collarPath = () => {
        ctx.beginPath();
        ctx.roundRect(-42, -128, 84, 34, 14);
      };
      const collarG = ctx.createLinearGradient(-42, -128, 42, -94);
      collarG.addColorStop(0, PAL.hammerBlueBright);
      collarG.addColorStop(0.55, PAL.hammerBlueMid);
      collarG.addColorStop(1, PAL.hammerBlueDark);
      paint(collarPath, collarG, PAL.inkBlue, 6.0);

      // Collar highlight bar
      ctx.fillStyle = 'rgba(170, 228, 255, 0.55)';
      ctx.beginPath();
      ctx.roundRect(-24, -121, 34, 9, 4);
      ctx.fill();

      ctx.restore();

      // --- 5.3 Pillowy Translucent Inflatable Hammer Barrel ---
      ctx.save();
      ctx.translate(274, 260);
      ctx.rotate(-0.34);

      const magicGlow = motion?.hammerMagicGlow ?? 0;
      const magicCol = motion?.hammerMagicColor || '#c792ff';
      if (magicGlow > 0.02) {
        drawHammerMagicAura(180, 124, t, magicGlow, magicCol, anim, 'back');
      }

      const barrelPath = () => {
        ctx.beginPath();
        ctx.moveTo(-118, -110);
        ctx.bezierCurveTo(-40, -126, 40, -126, 118, -110);
        ctx.bezierCurveTo(180, -96, 182, 96, 118, 110);
        ctx.bezierCurveTo(40, 126, -40, 126, -118, 110);
        ctx.bezierCurveTo(-182, 96, -180, -96, -118, -110);
        ctx.closePath();
      };

      // Base royal blue inflatable shell
      const shellG = ctx.createLinearGradient(0, -120, 0, 120);
      shellG.addColorStop(0, '#36a6fa');
      shellG.addColorStop(0.45, PAL.hammerBlueBright);
      shellG.addColorStop(0.85, PAL.hammerBlueMid);
      shellG.addColorStop(1, PAL.hammerBlueDark);

      paint(barrelPath, shellG, PAL.inkBlue, 6.6);

      ctx.save();
      barrelPath();
      ctx.clip();

      // Deep blue lower shadow on left & right blue end-caps
      ctx.fillStyle = PAL.hammerBlueDark;
      ctx.beginPath();
      ctx.ellipse(-132, 86, 56, 36, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(132, 86, 56, 36, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Glossy white pill highlight on left blue end-cap
      ctx.fillStyle = 'rgba(235, 248, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-148, -32, 11, 32, 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-154, 16, 6, 0, Math.PI * 2);
      ctx.fill();

      // Bright cyan rim highlight on right blue end-cap
      ctx.fillStyle = 'rgba(182, 234, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(144, -22, 12, 46, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Center Translucent Frosted Chamber
      const chamberPath = () => {
        ctx.beginPath();
        ctx.moveTo(-104, -108);
        ctx.quadraticCurveTo(0, -120, 104, -108);
        ctx.quadraticCurveTo(132, 0, 104, 108);
        ctx.quadraticCurveTo(0, 120, -104, 108);
        ctx.quadraticCurveTo(-132, 0, -104, -108);
        ctx.closePath();
      };
      const chG = ctx.createLinearGradient(0, -112, 0, 112);
      chG.addColorStop(0, '#eef3fc');
      chG.addColorStop(0.42, '#f9faff');
      chG.addColorStop(0.78, '#e3e8f8');
      chG.addColorStop(1, '#c9d4f2');

      paint(chamberPath, chG, '#2466c4', 4.4);

      // Clip interior graphics inside chamber
      ctx.save();
      chamberPath();
      ctx.clip();

      // Bottom-left Green Semi-Circle Dome
      ctx.fillStyle = PAL.domeGreen;
      ctx.beginPath();
      ctx.ellipse(-52, 92 + beadBob * 0.4, 36, 30, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(190, 250, 204, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-58, 76 + beadBob * 0.4, 14, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Bottom-right Lavender-Purple Semi-Circle Dome
      ctx.fillStyle = PAL.domePurple;
      ctx.beginPath();
      ctx.ellipse(44, 92 - beadBob * 0.4, 38, 32, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(246, 224, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(36, 74 - beadBob * 0.4, 16, 8, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // 6 Scattered Pastel Micro-Stars inside chamber
      drawStar5(-14, -74, 12, 5.5, 0.1, '#f46d7a');   // Top-left pink
      drawStar5(74, -76, 11, 5.0, -0.2, '#f47b88');   // Top-right pink
      drawStar5(-82, -62, 10, 4.5, 0.3, '#82c5fa');   // Left sky-blue
      drawStar5(-86, 52, 9, 4.2, -0.2, '#99d3fb');    // Bottom-left sky-blue
      drawStar5(8, 36, 9.5, 4.5, 0.2, '#f9a370');     // Center-low peach
      drawStar5(96, 44, 12, 5.5, -0.1, '#f9ad4d');    // Right golden-orange

      // --- Cute Red Whale (left, facing right) ---
      ctx.save();
      ctx.translate(-52, -4 + beadBob * 0.5);
      ctx.rotate(0.10);
      // Red Whale body + integrated stubby tail fin
      const redWhalePath = () => {
        ctx.beginPath();
        ctx.moveTo(-40, -6);
        // Upper stubby tail lobe
        ctx.bezierCurveTo(-56, -24, -64, -14, -54, 0);
        // Lower stubby tail lobe
        ctx.bezierCurveTo(-64, 12, -52, 26, -38, 12);
        // Plump round lower belly
        ctx.bezierCurveTo(-24, 32, 26, 32, 42, 10);
        // Cute protruding upper lip/snout on right
        ctx.bezierCurveTo(52, 8, 52, -2, 42, -4);
        // High rounded whale forehead & back
        ctx.bezierCurveTo(36, -34, -22, -38, -40, -6);
        ctx.closePath();
      };
      paint(redWhalePath, PAL.whaleRed, PAL.whaleRedOutline, 4.8);
      // White whale belly crescent
      ctx.save();
      redWhalePath();
      ctx.clip();
      ctx.fillStyle = '#fff9f5';
      ctx.beginPath();
      ctx.ellipse(12, 20, 30, 16, -0.15, 0, Math.PI * 2);
      ctx.fill();
      // Belly contour line
      ctx.strokeStyle = PAL.whaleRedOutline;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-12, 22);
      ctx.quadraticCurveTo(10, 2, 44, 4);
      ctx.stroke();
      ctx.restore();
      paint(redWhalePath, null, PAL.whaleRedOutline, 4.8);
      // Red whale eye + glint
      ctx.fillStyle = PAL.whaleRedOutline;
      ctx.beginPath(); ctx.arc(24, -6, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(22.8, -7.2, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // --- Cute Blue Whale (right, facing left) ---
      ctx.save();
      ctx.translate(54, -10 - beadBob * 0.5);
      ctx.rotate(0.06);
      const blueWhalePath = () => {
        ctx.beginPath();
        ctx.moveTo(40, -6);
        // Forked right tail fin
        ctx.bezierCurveTo(54, -26, 66, -16, 54, 0);
        ctx.bezierCurveTo(66, 10, 56, 24, 40, 10);
        // Rounded belly
        ctx.bezierCurveTo(24, 32, -26, 32, -42, 12);
        // Cute mouth notch on left
        ctx.bezierCurveTo(-50, 4, -50, -8, -42, -16);
        // High rounded forehead & back
        ctx.bezierCurveTo(-24, -38, 28, -34, 40, -6);
        ctx.closePath();
      };
      paint(blueWhalePath, PAL.whaleBlue, PAL.whaleBlueOutline, 4.8);
      // Warm butter-yellow belly crescent
      ctx.save();
      blueWhalePath();
      ctx.clip();
      ctx.fillStyle = PAL.whaleYellow;
      ctx.beginPath();
      ctx.ellipse(-8, 22, 34, 16, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.whaleBlueOutline;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-42, 12);
      ctx.quadraticCurveTo(-8, 2, 24, 20);
      ctx.stroke();
      ctx.restore();
      paint(blueWhalePath, null, PAL.whaleBlueOutline, 4.8);
      // Blue whale eye + glint + smile
      ctx.fillStyle = PAL.whaleBlueOutline;
      ctx.beginPath(); ctx.arc(-22, -6, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-23.2, -7.2, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.whaleBlueOutline;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-44, 4); ctx.quadraticCurveTo(-34, 6, -28, 2);
      ctx.stroke();
      ctx.restore();

      if (magicGlow > 0.02) {
        const innerGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, 128);
        innerGlow.addColorStop(0, '#ffffff');
        innerGlow.addColorStop(0.55, magicCol);
        innerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.globalAlpha = 0.48 * magicGlow;
        ctx.fillStyle = innerGlow;
        ctx.fillRect(-136, -124, 272, 248);
        ctx.restore();
      }

      // Top curved glossy glass reflection arc across upper chamber
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-88, -96);
      ctx.quadraticCurveTo(0, -108, 88, -96);
      ctx.stroke();

      ctx.restore(); // end chamber clip
      ctx.restore(); // end barrel clip

      // Crisp final outer ink pass for inflatable barrel
      paint(barrelPath, null, PAL.inkBlue, 6.6);
      if (magicGlow > 0.02) {
        drawHammerMagicAura(180, 124, t, magicGlow, magicCol, anim, 'front');
      }
      ctx.restore(); // end barrel transform

      if (motion && motion._weaponOnly) { ctx.restore(); return; }
      // --- 5.4 Unified Seamless Longer Chubby Baby Right Forearm + Wrist + Thumb ---
      const rightHandUnified = () => {
        ctx.beginPath();
        // Emerges smoothly from inside shortened left sleeve cuff (top forearm)
        ctx.moveTo(418, 514);
        ctx.bezierCurveTo(400, 504, 384, 492, 372, 478);
        // Plump chubby baby thumb curving smoothly over right side of blue handle
        ctx.bezierCurveTo(362, 464, 341, 466, 336, 482);
        ctx.bezierCurveTo(331, 496, 338, 512, 352, 516);
        // Visible chubby baby wrist & plump lower forearm sweeping back into sleeve!
        ctx.bezierCurveTo(356, 538, 372, 566, 396, 574);
        ctx.bezierCurveTo(410, 578, 422, 564, 424, 542);
        ctx.closePath();
      };
      const rhG = ctx.createLinearGradient(334, 470, 424, 574);
      rhG.addColorStop(0, PAL.skinLight);
      rhG.addColorStop(0.62, PAL.skinBase);
      rhG.addColorStop(1, PAL.skinShade);
      paint(rightHandUnified, rhG, PAL.ink, 5.8);

      // Soft sleeve-cuff shadow & chubby baby forearm highlight
      ctx.save();
      rightHandUnified();
      ctx.clip();
      ctx.fillStyle = 'rgba(226, 144, 102, 0.34)';
      ctx.beginPath();
      ctx.ellipse(422, 546, 18, 40, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 236, 0.45)';
      ctx.beginPath();
      ctx.ellipse(382, 522, 16, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(354, 482, 10, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      paint(rightHandUnified, null, PAL.ink, 5.8);

      // Subtle cute baby wrist dimple line
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(382, 558);
      ctx.quadraticCurveTo(388, 550, 384, 542);
      ctx.stroke();

      // Delicate short inner thumb-base crease (leaves thumb connected to palm!)
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(352, 516);
      ctx.quadraticCurveTo(368, 515, 374, 502);
      ctx.stroke();

      // 4 Plump Rounded Chubby Baby Fingers wrapping around LEFT side of handle!
      const fingersPath = () => {
        ctx.beginPath();
        // Index finger (plump rounded baby pad)
        ctx.moveTo(324, 476);
        ctx.bezierCurveTo(302, 468, 274, 478, 278, 498);
        // Soft pinch into middle finger
        ctx.bezierCurveTo(271, 505, 272, 520, 284, 524);
        // Soft pinch into ring finger
        ctx.bezierCurveTo(279, 532, 283, 545, 296, 546);
        // Soft pinch into pinky finger
        ctx.bezierCurveTo(298, 557, 316, 560, 329, 546);
        // Curved inner grip hugging handle shaft
        ctx.bezierCurveTo(339, 530, 338, 494, 324, 476);
        ctx.closePath();
      };
      const fG = ctx.createLinearGradient(274, 474, 338, 556);
      fG.addColorStop(0, PAL.skinLight);
      fG.addColorStop(0.58, PAL.skinBase);
      fG.addColorStop(1, PAL.skinShade);
      paint(fingersPath, fG, PAL.ink, 5.8);

      // Soft knuckle highlights on each chubby baby finger
      ctx.save();
      fingersPath();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 248, 238, 0.45)';
      [488, 510, 532].forEach((fy) => {
        ctx.beginPath();
        ctx.ellipse(296, fy, 11, 5, -0.1, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      paint(fingersPath, null, PAL.ink, 5.8);

      // Soft curved baby finger-fold creases (gentle arcs, not harsh straight bars)
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(281, 499); ctx.quadraticCurveTo(302, 494, 322, 501);
      ctx.moveTo(285, 522); ctx.quadraticCurveTo(304, 517, 324, 523);
      ctx.moveTo(296, 542); ctx.quadraticCurveTo(311, 538, 325, 542);
      ctx.stroke();

      ctx.restore(); // end hammer + right hand
    }

    // -------------------------------------------------------------------------
    // LAYER 6: DOUBLE-BARREL FOAM DART BLASTER + BABY LEFT HAND GRIP
    // -------------------------------------------------------------------------
    function drawBlasterAndLeftHand(t: number, motion?: DedotMotion) {
      const anim = state.mode !== 'static' ? 1 : 0;
      const bob = motion ? motion.blasterRot : Math.cos(t * 2.6) * 0.025 * anim;
      const kx = motion ? motion.blasterKickX : 0;
      const ky = motion ? motion.blasterKickY : 0;

      ctx.save();
      ctx.translate(756 + kx, 588 + ky);
      ctx.rotate(bob);
      ctx.translate(-756, -588);

      if (!(motion && motion._weaponOnly)) {
      // --- 6.1 Longer Chubby Baby Left Forearm + Palm Base (emerging clearly from right sleeve!) ---
      const backPalm = () => {
        ctx.beginPath();
        // Connects cleanly inside shortened right sleeve cuff
        ctx.moveTo(696, 572);
        ctx.bezierCurveTo(716, 568, 736, 568, 756, 574);
        ctx.lineTo(762, 638);
        ctx.bezierCurveTo(744, 648, 718, 646, 694, 632);
        ctx.bezierCurveTo(684, 616, 686, 588, 696, 572);
        ctx.closePath();
      };
      paint(backPalm, PAL.skinBase, PAL.ink, 5.8);

      }
      // --- 6.2 Double-Barrel Nerf Blaster (shifted slightly right so forearm is clearly visible!) ---
      ctx.save();
      ctx.translate(838, 514);
      ctx.rotate(-0.47);

      // Rear small orange tail cap
      paint(() => {
        ctx.beginPath();
        ctx.roundRect(-114, -22, 22, 34, 8);
      }, PAL.blasterOrange, PAL.inkBlue, 5.2);

      // Blue Lower Receiver, Trigger Guard & Properly Angled Pistol Grip (tilting down-left!)
      const gripPath = () => {
        ctx.beginPath();
        ctx.moveTo(-98, -10);
        ctx.lineTo(18, -10);
        ctx.lineTo(18, 34);
        // Trigger guard bottom bar curving back into pistol grip
        ctx.lineTo(-42, 42);
        // Pistol grip extending cleanly down-left (in screen space!)
        ctx.lineTo(-96, 120);
        ctx.quadraticCurveTo(-120, 130, -138, 114);
        ctx.lineTo(-92, 26);
        ctx.closePath();
      };
      paint(gripPath, PAL.blasterBlue, PAL.inkBlue, 6.0);

      // Darker blue cel-shadow along lower edge of pistol grip
      ctx.save();
      gripPath();
      ctx.clip();
      ctx.fillStyle = PAL.blasterBlueDark;
      ctx.beginPath();
      ctx.moveTo(-144, 102);
      ctx.lineTo(-84, 106);
      ctx.lineTo(-94, 134);
      ctx.lineTo(-144, 130);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      paint(gripPath, null, PAL.inkBlue, 6.0);

      // Cutout Trigger Guard Window WITH Baby's Index Finger Clipped INSIDE it!
      const trigWinPath = () => {
        ctx.beginPath();
        ctx.roundRect(-42, 2, 42, 28, 8);
      };
      paint(trigWinPath, 'rgba(26, 20, 44, 0.56)', PAL.inkBlue, 4.8);
      ctx.save();
      trigWinPath();
      ctx.clip();
      // Chubby baby index finger curling naturally INSIDE the trigger guard!
      paint(() => {
        ctx.beginPath();
        ctx.ellipse(-28, 16, 18, 14, 0.2, 0, Math.PI * 2);
      }, PAL.skinLight, PAL.ink, 5.0);
      // Subtle peach inner shadow on trigger finger
      ctx.fillStyle = PAL.skinShade;
      ctx.beginPath();
      ctx.ellipse(-36, 18, 8, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      paint(trigWinPath, null, PAL.inkBlue, 4.8);

      // Plump Rounded Foam-Cylinder Orange Lower Barrel
      const lowerBarrel = () => {
        ctx.beginPath();
        ctx.roundRect(8, -5, 130, 48, 20);
      };
      const obG = ctx.createLinearGradient(0, -6, 0, 44);
      obG.addColorStop(0, '#ffba6b');
      obG.addColorStop(0.28, PAL.blasterOrangeHi);
      obG.addColorStop(0.68, PAL.blasterOrange);
      obG.addColorStop(1, PAL.blasterOrangeDark);
      paint(lowerBarrel, obG, PAL.inkOrange, 5.4);

      // Soft blended cylindrical specular sheen along lower barrel
      const sheenG = ctx.createLinearGradient(20, 1, 20, 14);
      sheenG.addColorStop(0, 'rgba(255, 238, 206, 0.62)');
      sheenG.addColorStop(1, 'rgba(255, 238, 206, 0)');
      ctx.fillStyle = sheenG;
      ctx.beginPath();
      ctx.roundRect(20, 2, 92, 12, 6);
      ctx.fill();

      // Blue Mid-Body Frame
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(-102, -32);
        ctx.lineTo(118, -42);
        ctx.lineTo(124, -4);
        ctx.lineTo(-102, 12);
        ctx.closePath();
      }, PAL.blasterBlue, PAL.inkBlue, 5.8);

      // White Contoured Upper Slide / Shell
      const slidePath = () => {
        ctx.beginPath();
        ctx.moveTo(-94, -34);
        ctx.lineTo(-76, -50);
        ctx.lineTo(28, -54);
        ctx.lineTo(44, -44);
        ctx.lineTo(108, -46);
        ctx.lineTo(114, -26);
        ctx.lineTo(24, -22);
        ctx.lineTo(8, -10);
        ctx.lineTo(-92, -6);
        ctx.closePath();
      };
      paint(slidePath, PAL.blasterWhite, PAL.inkBlue, 5.4);
      ctx.save();
      slidePath();
      ctx.clip();
      ctx.fillStyle = PAL.blasterWhiteShade;
      ctx.fillRect(-100, -18, 220, 16);
      ctx.restore();
      paint(slidePath, null, PAL.inkBlue, 5.4);

      // Blue Top Tactical Rail
      paint(() => {
        ctx.beginPath();
        ctx.roundRect(-72, -60, 122, 12, 4);
      }, PAL.blasterBlue, PAL.inkBlue, 4.6);

      // Plump Rounded Upper Orange Muzzle Cap + Smooth Foam Rim + Concentric Dark Bore
      const topMuzG = ctx.createLinearGradient(100, -58, 100, -10);
      topMuzG.addColorStop(0, '#ffba6b');
      topMuzG.addColorStop(0.5, PAL.blasterOrange);
      topMuzG.addColorStop(1, PAL.blasterOrangeDark);
      paint(() => {
        ctx.beginPath();
        ctx.roundRect(100, -58, 34, 48, 16);
      }, topMuzG, PAL.inkOrange, 5.2);
      const topRimG = ctx.createRadialGradient(126, -42, 3, 131, -34, 24);
      topRimG.addColorStop(0, '#ffc47c');
      topRimG.addColorStop(0.6, PAL.blasterOrangeHi);
      topRimG.addColorStop(1, PAL.blasterOrange);
      paint(() => {
        ctx.beginPath();
        ctx.ellipse(131, -34, 19, 25, 0, 0, Math.PI * 2);
      }, topRimG, PAL.inkOrange, 5.0);
      paint(() => {
        ctx.beginPath();
        ctx.ellipse(132, -34, 9.5, 14, 0, 0, Math.PI * 2);
      }, PAL.blasterBore, PAL.inkOrange, 3.2);

      // Plump Rounded Lower Orange Muzzle Cap + Smooth Foam Rim + Concentric Dark Bore
      const botRimG = ctx.createRadialGradient(130, 10, 3, 135, 19, 25);
      botRimG.addColorStop(0, '#ffc47c');
      botRimG.addColorStop(0.6, PAL.blasterOrangeHi);
      botRimG.addColorStop(1, PAL.blasterOrange);
      paint(() => {
        ctx.beginPath();
        ctx.ellipse(135, 19, 20, 26, 0, 0, Math.PI * 2);
      }, botRimG, PAL.inkOrange, 5.0);
      paint(() => {
        ctx.beginPath();
        ctx.ellipse(136, 19, 10, 14.5, 0, 0, Math.PI * 2);
      }, PAL.blasterBore, PAL.inkOrange, 3.2);

      // Battle Muzzle Flash & Animated Foam Darts (in Blaster Local Space!)
      if (motion && motion.muzzleFlash > 0.02) {
        ctx.save();
        ctx.globalAlpha = motion.muzzleFlash;
        const sc = 0.65 + (1 - motion.muzzleFlash) * 0.6;
        ctx.translate(154, -8);
        ctx.scale(sc, sc);
        drawStar5(0, 0, 52, 20, t * 8, '#fde047');
        drawStar5(4, 0, 30, 12, -t * 6, '#ffffff');
        ctx.restore();
      }
      const drawDart = (prog: number, yLane: number) => {
        if (prog < 0 || prog > 1) return;
        ctx.save();
        const dx = 152 + prog * 280;
        ctx.globalAlpha = prog < 0.8 ? 1 : (1 - prog) / 0.2;
        // Speed trail
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.75)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx - 54, yLane);
        ctx.lineTo(dx - 12, yLane);
        ctx.stroke();
        // Foam dart body (blue) + suction orange tip
        paint(() => { ctx.beginPath(); ctx.roundRect(dx - 18, yLane - 8, 34, 16, 5); }, '#2563eb', PAL.inkBlue, 3.4);
        paint(() => { ctx.beginPath(); ctx.roundRect(dx + 10, yLane - 9, 14, 18, 6); }, '#f97316', PAL.inkOrange, 3.4);
        ctx.restore();
      };
      if (motion) {
        drawDart(motion.dart1Prog, -34);
        drawDart(motion.dart2Prog, 19);
      }

      ctx.restore(); // end blaster

      if (motion && motion._weaponOnly) { ctx.restore(); return; }
      // --- 6.3 Visible Chubby Left Forearm + Wrist + Thumb OVER Grip & 3 Plump Fingers ---
      const frontThumb = () => {
        ctx.beginPath();
        // Smooth chubby forearm emerging from right sleeve cuff (top)
        ctx.moveTo(696, 574);
        ctx.bezierCurveTo(714, 568, 732, 566, 744, 568);
        // Plump baby thumb curving snugly OVER front-left of blue handle!
        ctx.bezierCurveTo(766, 562, 786, 576, 782, 596);
        ctx.bezierCurveTo(778, 612, 760, 614, 750, 602);
        // Smooth lower palm & chubby baby forearm curving back into sleeve!
        ctx.bezierCurveTo(744, 618, 740, 632, 738, 640);
        ctx.bezierCurveTo(720, 642, 702, 636, 692, 624);
        ctx.bezierCurveTo(686, 608, 688, 586, 696, 574);
        ctx.closePath();
      };
      const thG = ctx.createLinearGradient(692, 566, 784, 640);
      thG.addColorStop(0, PAL.skinBase);
      thG.addColorStop(0.55, PAL.skinLight);
      thG.addColorStop(1, PAL.skinBase);
      paint(frontThumb, thG, PAL.ink, 5.8);

      // Soft warm cuff shadow on left forearm + highlight on chubby wrist
      ctx.save();
      frontThumb();
      ctx.clip();
      ctx.fillStyle = 'rgba(226, 144, 102, 0.34)';
      ctx.beginPath();
      ctx.ellipse(694, 604, 15, 36, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 236, 0.45)';
      ctx.beginPath();
      ctx.ellipse(724, 594, 16, 10, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      paint(frontThumb, null, PAL.ink, 5.8);

      // Subtle cute baby wrist dimple crease
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(722, 626);
      ctx.quadraticCurveTo(718, 618, 722, 610);
      ctx.stroke();

      // 3 Super-Cute Plump Curled Baby Fingers Wrapping the RIGHT Side of the Blue Grip!
      const curledFingers = () => {
        ctx.beginPath();
        // Top curled finger (middle finger)
        ctx.moveTo(794, 590);
        ctx.bezierCurveTo(816, 586, 832, 600, 824, 616);
        // Middle curled finger (ring finger)
        ctx.bezierCurveTo(832, 624, 826, 638, 813, 640);
        // Bottom curled finger (pinky finger)
        ctx.bezierCurveTo(816, 654, 800, 664, 784, 654);
        // Rounded inner fingertips hugging the blue grip!
        ctx.bezierCurveTo(774, 650, 772, 638, 780, 632);
        ctx.bezierCurveTo(770, 626, 770, 612, 782, 608);
        ctx.bezierCurveTo(774, 600, 780, 588, 794, 590);
        ctx.closePath();
      };
      const cfG = ctx.createLinearGradient(774, 588, 828, 658);
      cfG.addColorStop(0, PAL.skinLight);
      cfG.addColorStop(0.65, PAL.skinBase);
      cfG.addColorStop(1, PAL.skinShade);
      paint(curledFingers, cfG, PAL.ink, 5.6);

      // Soft curved creases between the 3 plump baby fingers
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(782, 609); ctx.quadraticCurveTo(800, 608, 817, 616);
      ctx.moveTo(780, 632); ctx.quadraticCurveTo(796, 633, 811, 640);
      ctx.stroke();

      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 7: HEAD, EARS, MOCHI FACE, SPARKLING EYES, HAIR, HELMET & PLUME
    // -------------------------------------------------------------------------
    function drawHeadAndHelmet(t: number, motion?: DedotMotion) {
      const anim = state.mode !== 'static' ? 1 : 0;
      const gazeFactor = state.gazeActive && anim ? 1 : 0;
      const gx = state.gazeX * gazeFactor;
      const gy = state.gazeY * gazeFactor;
      const headBob = motion ? motion.headRot : Math.sin(t * 2.2) * 0.016 * anim;
      const plumeWiggle = motion ? motion.plumeRot : Math.sin(t * 3.0) * 0.03 * anim;
      const expr = motion ? motion.expr : 'happy';
      const blinkCycle = (t * 0.36) % 1;
      const isBlinking =
        anim &&
        (expr === 'happy' || expr === 'focus' || expr === 'excited' || expr === 'worry') &&
        blinkCycle > 0.965;

      ctx.save();
      // Head pivot near neck center (554, 520)
      ctx.translate(554 + (motion?.headX ?? 0), 520 + (motion ? motion.headY : 0));
      ctx.rotate(headBob);
      ctx.translate(-554, -520);

      // --- 7.1 SWEEPING FULLER RED FEATHER PLUME (layered flowing strands behind helmet) ---
      ctx.save();
      ctx.translate(-gx * 9, -gy * 6);
      ctx.translate(610, 124);
      ctx.scale(1.10, 1.12);

      const plG = ctx.createLinearGradient(0, -115, 190, 40);
      plG.addColorStop(0, PAL.plumeBright);
      plG.addColorStop(0.55, PAL.plumeMid);
      plG.addColorStop(1, PAL.plumeDark);

      for (let i = 0; i < FRONT_PLUME_STRANDS.length; i++) {
        drawFlowingPlumeStrand(t, anim, plumeWiggle, 1, plG, FRONT_PLUME_STRANDS[i]);
      }
      ctx.restore();

      // --- 7.2 BACK & SIDE MESSY HAIR SPIKES + NAPE SHADOW ---
      ctx.save();
      ctx.translate(-gx * 7, -gy * 4);
      // Left side twin outward-flicking spikes (above left ear)
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(426, 290);
        ctx.bezierCurveTo(392, 326, 384, 348, 362, 344);
        ctx.bezierCurveTo(366, 366, 376, 376, 386, 380);
        ctx.bezierCurveTo(372, 384, 362, 384, 354, 380);
        ctx.bezierCurveTo(360, 408, 378, 422, 402, 422);
        ctx.lineTo(424, 488);
        ctx.quadraticCurveTo(448, 514, 490, 520);
        ctx.lineTo(464, 300);
        ctx.closePath();
      }, PAL.hairBase, PAL.hairDark, 6.0);

      // Right side twin outward-flicking spikes (behind right ear) + nape hair
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(706, 320);
        ctx.lineTo(760, 398);
        // Upper sharp outward spike
        ctx.bezierCurveTo(778, 404, 792, 402, 804, 392);
        ctx.bezierCurveTo(798, 416, 784, 426, 770, 428);
        // Lower sharp outward spike
        ctx.bezierCurveTo(784, 434, 794, 434, 800, 430);
        ctx.bezierCurveTo(790, 452, 772, 460, 750, 454);
        ctx.lineTo(712, 516);
        ctx.quadraticCurveTo(668, 536, 616, 528);
        ctx.lineTo(668, 320);
        ctx.closePath();
      }, PAL.hairBase, PAL.hairDark, 6.0);
      ctx.restore();

      // --- 7.3 + 7.4 UNIFIED SINGLE-SILHOUETTE MOCHI BABY FACE & BOTH EARS (ZERO SEAMS!) ---
      const facePath = () => {
        ctx.beginPath();
        // Start at left temple
        ctx.moveTo(432, 326);
        // Down left upper cheek into top of left ear
        ctx.bezierCurveTo(422, 350, 416, 372, 414, 392);
        // Smooth outer C-curve of left ear
        ctx.bezierCurveTo(380, 386, 368, 420, 384, 446);
        ctx.bezierCurveTo(394, 462, 410, 464, 420, 456);
        // Seamless transition from left ear base into plump mochi cheek & soft rounded chin
        ctx.bezierCurveTo(426, 470, 436, 480, 448, 488);
        ctx.bezierCurveTo(492, 526, 566, 534, 624, 516);
        // Right lower cheek flowing seamlessly into lower lobe of right ear!
        ctx.bezierCurveTo(648, 509, 666, 500, 678, 490);
        // Smooth outer C-curve of right ear
        ctx.bezierCurveTo(696, 510, 732, 512, 746, 490);
        ctx.bezierCurveTo(764, 460, 738, 432, 698, 444);
        // Seamless transition from right ear top up right temple & crown
        ctx.bezierCurveTo(706, 420, 706, 394, 702, 368);
        ctx.bezierCurveTo(690, 290, 622, 240, 552, 244);
        ctx.bezierCurveTo(486, 248, 446, 286, 432, 326);
        ctx.closePath();
      };

      const faceG = ctx.createRadialGradient(548, 392, 24, 554, 406, 205);
      faceG.addColorStop(0, '#ffe8d0');
      faceG.addColorStop(0.72, PAL.skinBase);
      faceG.addColorStop(1, '#f4bc94');

      paint(facePath, faceG, PAL.ink, 6.2);

      // Clipped interior forehead shadow + warm inner ear concha shadows
      ctx.save();
      facePath();
      ctx.clip();
      ctx.fillStyle = 'rgba(216, 134, 92, 0.16)';
      ctx.beginPath();
      ctx.ellipse(566, 304, 146, 36, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm inner ear concha shadows (left & right)
      ctx.fillStyle = PAL.skinEarInner;
      ctx.beginPath(); ctx.ellipse(402, 428, 12, 16, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(714, 474, 15, 16, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Single crisp continuous outer ink stroke around face + both ears!
      paint(facePath, null, PAL.ink, 6.2);

      // Delicate inner ear cartilage hooks (left & right)
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(392, 416); ctx.quadraticCurveTo(408, 412, 408, 434);
      ctx.moveTo(400, 426); ctx.quadraticCurveTo(394, 438, 406, 444);
      ctx.moveTo(732, 462); ctx.quadraticCurveTo(712, 456, 706, 478);
      ctx.moveTo(716, 472); ctx.quadraticCurveTo(724, 484, 708, 488);
      ctx.stroke();

      // --- 7.5 SOFT CORAL-PINK CHEEK BLUSH + 3 SLANTED TICKS (///) ---
      ctx.save();
      ctx.translate(gx * 16, gy * 12);
      const drawBlush = (bx: number, by: number, rot: number) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
        bg.addColorStop(0, 'rgba(245, 118, 114, 0.58)');
        bg.addColorStop(0.6, 'rgba(245, 118, 114, 0.22)');
        bg.addColorStop(1, 'rgba(245, 118, 114, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3 delicate slanted coral-red blush ticks
        ctx.strokeStyle = 'rgba(224, 98, 96, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(k * 12 - 5, 7);
          ctx.lineTo(k * 12 + 5, -7);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawBlush(456, 422, 0.12);
      drawBlush(638, 448, 0.14);

      // --- 7.6 EXPRESSIVE BABY EYES (HAPPY / FOCUS / ATTACK / HIT / VICTORY) ---
      const drawBabyEye = (cx: number, cy: number, side: number, rot: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        // Victory beaming ^ ^ smiling eyes!
        if (expr === 'victory') {
          ctx.strokeStyle = PAL.inkDark;
          ctx.lineWidth = 8.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 14, 28, Math.PI * 1.14, Math.PI * 1.86);
          ctx.stroke();
          // Zero VFX - pure beaming eyes
          ctx.restore();
          return;
        }

        // Cute wincing > < hit eyes!
        if (expr === 'hit') {
          ctx.strokeStyle = PAL.inkDark;
          ctx.lineWidth = 8.0;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          if (side === -1) {
            ctx.moveTo(-22, -16);
            ctx.lineTo(18, 2);
            ctx.lineTo(-22, 20);
          } else {
            ctx.moveTo(22, -16);
            ctx.lineTo(-18, 2);
            ctx.lineTo(22, 20);
          }
          ctx.stroke();
          ctx.restore();
          return;
        }

        if (isBlinking) {
          ctx.strokeStyle = PAL.inkDark;
          ctx.lineWidth = 7.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 8, 28, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          ctx.restore();
          return;
        }

        if (expr === 'death') {
          // Dramatic Emoji 😭 Waterfall Tears gushing straight down from both eyes!
          const flow = anim ? (t * 68) % 28 : 0;
          const sobPulse = anim ? Math.sin(t * 9.0) * 1.8 : 0;

          // Wide translucent aqua-blue waterfall stream cascading down over cheek & jaw!
          ctx.save();
          const streamPath = () => {
            ctx.beginPath();
            ctx.moveTo(-22, 8);
            ctx.bezierCurveTo(-24, 48, -28, 92, -24, 124);
            ctx.quadraticCurveTo(-12, 134, 0, 128);
            ctx.quadraticCurveTo(12, 134, 24, 124);
            ctx.bezierCurveTo(28, 92, 24, 48, 22, 8);
            ctx.closePath();
          };
          const wfG = ctx.createLinearGradient(0, 8, 0, 132);
          wfG.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
          wfG.addColorStop(0.65, 'rgba(125, 211, 252, 0.88)');
          wfG.addColorStop(1, 'rgba(186, 230, 253, 0.62)');
          ctx.fillStyle = wfG;
          streamPath();
          ctx.fill();
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          // Flowing animated white vertical water-streak highlights inside the waterfall!
          ctx.save();
          streamPath();
          ctx.clip();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          for (let wy = -20 + flow; wy < 132; wy += 28) {
            ctx.beginPath();
            ctx.moveTo(-11, wy); ctx.lineTo(-12, wy + 15);
            ctx.moveTo(8, wy + 12); ctx.lineTo(9, wy + 24);
            ctx.stroke();
          }
          ctx.restore();

          // Cute splashing water droplets near the bottom of the waterfall
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2.0;
          [[-28, 108 + (flow * 0.4), 5.5], [27, 114 - (flow * 0.3), 4.8]].forEach(([dx, dy, dr]) => {
            ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
          ctx.restore();

          // Top brimming tear-pool rim right under the squeezed eyelid
          ctx.fillStyle = '#bae6fd';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 10, 26, 8, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          // Tightly squeezed thick crying eyelid bar (emoji 😭 style!)
          ctx.strokeStyle = PAL.inkDark;
          ctx.lineWidth = 8.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          if (side === -1) {
            ctx.moveTo(-25, 4);
            ctx.quadraticCurveTo(0, -10 + sobPulse, 24, 6);
          } else {
            ctx.moveTo(-24, 6);
            ctx.quadraticCurveTo(0, -10 + sobPulse, 25, 4);
          }
          ctx.stroke();

          ctx.restore();
          return;
        }
        const isBattle = (expr === 'focus' || expr === 'attack' || expr === 'block');
        const scleraPath = () => {
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            state.gazeActive && !isBattle ? 33 : 32,
            isBattle ? 30 : state.gazeActive ? 35 : 34,
            0,
            0,
            Math.PI * 2,
          );
        };
        scleraPath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.save();
        scleraPath();
        ctx.clip();

        let lx: number;
        let ly: number;
        if (state.gazeActive && expr !== 'attack') {
          lx = state.gazeX * 13.5 * anim - side * 2.8;
          ly = state.gazeY * 10.5 * anim + (isBattle ? 1.5 : 2.5);
          const eNorm = Math.hypot(lx / 14.5, ly / 11.5);
          if (eNorm > 1) {
            lx /= eNorm;
            ly /= eNorm;
          }
        } else {
          lx = (expr === 'attack' ? 11 : state.mouseX * 3.0 * anim - side * (isBattle ? 4.5 : 6.5));
          ly = state.mouseY * 2.5 * anim + (isBattle ? 2.5 : 4.0);
        }
        const irisR =
          expr === 'attack'
            ? 24.5
            : state.gazeActive
              ? expr === 'worry'
                ? 23.0
                : 24.5
              : 27.5;

        const irisG = ctx.createRadialGradient(lx, ly - 8, 4, lx, ly + 8, 30);
        irisG.addColorStop(0, '#2a1612');
        irisG.addColorStop(0.65, '#462319');
        irisG.addColorStop(1, '#6e3822');
        ctx.fillStyle = irisG;
        ctx.beginPath();
        ctx.ellipse(lx, ly, irisR, irisR + 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm chestnut lower-iris glow crescent
        ctx.fillStyle = 'rgba(184, 112, 62, 0.42)';
        ctx.beginPath();
        ctx.ellipse(lx, ly + 14, 14, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp white catchlights (star sparkle when excited or feeling safe & strong!)
        if (expr === 'excited' || expr === 'shield_proud') {
          drawStar5(
            lx - 7.5,
            ly - 9.5,
            expr === 'shield_proud' ? 10.2 : 9.8,
            expr === 'shield_proud' ? 4.6 : 4.4,
            t * (expr === 'shield_proud' ? 1.8 : 1.6),
            expr === 'shield_proud' ? '#d4fff7' : '#fff8c9',
          );
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(lx - 8.5, ly - 10.5, expr === 'attack' ? 7.8 : 9.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lx + 11, ly + 10, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Determined upper eyelid slant for Focus / Attack
        if (isBattle) {
          ctx.fillStyle = PAL.skinBase;
          ctx.beginPath();
          ctx.moveTo(-40, -40);
          ctx.lineTo(40, -40);
          ctx.lineTo(40, side === -1 ? -10 : -24);
          ctx.lineTo(-40, side === -1 ? -24 : -10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Upper eyelid lash
        ctx.strokeStyle = PAL.inkDark;
        ctx.lineWidth = 7.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isBattle) {
          ctx.moveTo(-32, side === -1 ? -20 : -8);
          ctx.quadraticCurveTo(0, -24, 32, side === -1 ? -8 : -20);
        } else {
          ctx.arc(0, 2, 33, Math.PI * 1.03, Math.PI * 1.97);
        }
        ctx.stroke();

        // Subtle thin lower-rim hint
        ctx.strokeStyle = 'rgba(77, 39, 24, 0.28)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 32, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();

        ctx.restore();
      };

      drawBabyEye(484, 378, -1, 0.14);
      drawBabyEye(620, 398, 1, 0.14);

      // Expressive Eyebrows (adapting dynamically to expression!)
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = expr === 'attack' ? 8.2 : 6.8;
      ctx.lineCap = 'round';
      if (expr === 'death') {
        // Cute sad upturned crying baby eyebrows (/ \)
        ctx.beginPath();
        ctx.moveTo(454, 336);
        ctx.quadraticCurveTo(484, 330, 508, 306);
        ctx.moveTo(614, 318);
        ctx.quadraticCurveTo(644, 342, 670, 358);
        ctx.stroke();
      } else if (expr === 'attack' || expr === 'focus' || expr === 'block') {
        const tilt = (expr === 'attack' || expr === 'block') ? 14 : 8;
        // Sharp determined V-angled battle brows
        ctx.beginPath();
        ctx.moveTo(454, 318 - tilt * 0.3);
        ctx.lineTo(516, 324 + tilt);
        ctx.moveTo(672, 344 - tilt * 0.3);
        ctx.lineTo(608, 334 + tilt);
        ctx.stroke();
      } else if (expr === 'worry') {
        // Cute worried upturned brows when hovering a dangerous card
        ctx.beginPath();
        ctx.moveTo(454, 326);
        ctx.quadraticCurveTo(482, 320, 506, 302);
        ctx.moveTo(616, 316);
        ctx.quadraticCurveTo(644, 332, 670, 346);
        ctx.stroke();

        const dropY = anim ? (t * 22) % 14 : 0;
        ctx.fillStyle = '#7dd3fc';
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(678, 342 + dropY);
        ctx.quadraticCurveTo(691, 366 + dropY, 678, 376 + dropY);
        ctx.quadraticCurveTo(665, 366 + dropY, 678, 342 + dropY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (expr === 'hit') {
        // Worried upward-slanted brows
        ctx.beginPath();
        ctx.moveTo(456, 332);
        ctx.quadraticCurveTo(484, 326, 506, 308);
        ctx.moveTo(616, 322);
        ctx.quadraticCurveTo(644, 338, 668, 354);
        ctx.stroke();
      } else {
        // Cheerful / Excited / Safe-Strong / Victory arched brows
        const lift = expr === 'victory' ? -8 : expr === 'shield_proud' ? -7 : expr === 'excited' ? -5 : 0;
        ctx.beginPath();
        ctx.moveTo(458, 326 + lift);
        ctx.quadraticCurveTo(482, 304 + lift, 508, 314 + lift);
        ctx.moveTo(618, 328 + lift);
        ctx.quadraticCurveTo(648, 326 + lift, 666, 350 + lift);
        ctx.stroke();
      }

      // Zero VFX: sweat drop omitted

      // Cute Soft Rosy Nose Blush Glow + Tiny Curved Baby Button Nose + Micro Highlight
      ctx.save();
      const noseBlush = ctx.createRadialGradient(540, 409, 2, 540, 409, 20);
      noseBlush.addColorStop(0, 'rgba(244, 118, 114, 0.44)');
      noseBlush.addColorStop(0.55, 'rgba(244, 118, 114, 0.16)');
      noseBlush.addColorStop(1, 'rgba(244, 118, 114, 0)');
      ctx.fillStyle = noseBlush;
      ctx.beginPath();
      ctx.ellipse(540, 409, 20, 13, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#a86446';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(532, 408);
      ctx.quadraticCurveTo(540, 400, 548, 408);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 244, 0.72)';
      ctx.beginPath();
      ctx.ellipse(537, 406, 3.6, 2.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // --- 7.7 EXPRESSIVE BABY MOUTH (HAPPY / FOCUS / ATTACK / HIT / VICTORY) ---
      ctx.save();
      ctx.translate(546, 456);
      ctx.rotate(0.11);

      if (expr === 'cast') {
        // Cute small excited "o" casting mouth (exact match to Front Sheet Col 3!)
        const oPath = () => {
          ctx.beginPath();
          ctx.ellipse(0, 4, 17, 23, 0, 0, Math.PI * 2);
        };
        paint(oPath, '#7d2f2b', PAL.inkDark, 5.0);
        ctx.save(); oPath(); ctx.clip();
        ctx.fillStyle = '#f6776c';
        ctx.beginPath(); ctx.ellipse(0, 18, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(oPath, null, PAL.inkDark, 5.0);
      } else if (expr === 'block') {
        // Firm cute determined frowning mouth (exact match to Front Sheet Col 4!)
        ctx.strokeStyle = PAL.inkDark;
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-20, 4);
        ctx.quadraticCurveTo(0, -8, 20, 4);
        ctx.stroke();
      } else if (expr === 'death') {
        // Adorable wide wailing crying baby mouth ("Waaah!")
        const cryPath = () => {
          ctx.beginPath();
          ctx.moveTo(-38, 10);
          ctx.quadraticCurveTo(0, -28, 38, 10);
          ctx.bezierCurveTo(42, 34, 22, 42, 0, 38);
          ctx.bezierCurveTo(-22, 42, -42, 34, -38, 10);
          ctx.closePath();
        };
        paint(cryPath, '#7d2f2b', PAL.inkDark, 5.2);
        ctx.save(); cryPath(); ctx.clip();
        ctx.fillStyle = '#f6776c';
        ctx.beginPath(); ctx.ellipse(0, 26, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 210, 204, 0.42)';
        ctx.beginPath(); ctx.ellipse(-6, 20, 11, 5, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(cryPath, null, PAL.inkDark, 5.2);
      } else if (expr === 'worry') {
        // Cute tense/nervous compact wavy frown when hovering a dangerous card
        const worryPath = () => {
          ctx.beginPath();
          ctx.moveTo(-20, 4);
          ctx.bezierCurveTo(-14, -7, -6, -7, 0, 2);
          ctx.bezierCurveTo(6, -7, 14, -7, 20, 4);
          ctx.bezierCurveTo(19, 15, 7, 17, 0, 12);
          ctx.bezierCurveTo(-7, 17, -19, 15, -20, 4);
          ctx.closePath();
        };
        paint(worryPath, '#8b362e', PAL.inkDark, 5.0);
        ctx.save();
        worryPath();
        ctx.clip();
        ctx.fillStyle = '#f6776c';
        ctx.beginPath();
        ctx.ellipse(0, 9, 15, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        paint(worryPath, null, PAL.inkDark, 5.0);
      } else if (expr === 'focus') {
        // Confident cute determined battle smirk!
        ctx.strokeStyle = PAL.inkDark;
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-26, -6);
        ctx.quadraticCurveTo(4, 4, 28, -12);
        ctx.stroke();
      } else if (expr === 'hit') {
        // 1:1 Filled Wavy Coral-Pink Wincing Mouth (exact match to image_fb78db.png!)
        const wavyHitMouth = () => {
          ctx.beginPath();
          // Left rounded cheek corner rising into 3 soft wavy upper humps
          ctx.moveTo(-36, 6);
          ctx.bezierCurveTo(-40, -10, -24, -20, -14, -10);
          ctx.bezierCurveTo(-6, -18, 6, -18, 12, -10);
          ctx.bezierCurveTo(22, -22, 40, -14, 38, 4);
          // Right rounded corner sweeping into 3 soft wavy lower curves
          ctx.bezierCurveTo(38, 18, 22, 22, 12, 14);
          ctx.bezierCurveTo(4, 22, -8, 22, -16, 14);
          ctx.bezierCurveTo(-24, 22, -36, 18, -36, 6);
          ctx.closePath();
        };
        paint(wavyHitMouth, '#8b362e', PAL.inkDark, 5.2);
        ctx.save();
        wavyHitMouth();
        ctx.clip();
        // Warm coral-pink soft tongue/mouth fill inside the darker maroon rim!
        ctx.fillStyle = '#f6776c';
        ctx.beginPath();
        ctx.moveTo(-32, 8);
        ctx.bezierCurveTo(-34, -4, -22, -12, -14, -4);
        ctx.bezierCurveTo(-6, -12, 6, -12, 12, -4);
        ctx.bezierCurveTo(20, -14, 34, -8, 34, 6);
        ctx.bezierCurveTo(34, 18, 20, 20, 12, 14);
        ctx.bezierCurveTo(4, 22, -8, 22, -16, 14);
        ctx.bezierCurveTo(-24, 20, -32, 16, -32, 8);
        ctx.closePath();
        ctx.fill();
        // Subtle soft pink highlight across lower center
        ctx.fillStyle = 'rgba(255, 212, 206, 0.34)';
        ctx.beginPath(); ctx.ellipse(0, 6, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(wavyHitMouth, null, PAL.inkDark, 5.2);
      } else if (expr === 'attack') {
        // Fierce cute wide battle shout mouth!
        const shoutPath = () => {
          ctx.beginPath();
          ctx.moveTo(-44, -14);
          ctx.quadraticCurveTo(0, -34, 44, -14);
          ctx.bezierCurveTo(48, 22, 24, 40, 0, 38);
          ctx.bezierCurveTo(-24, 40, -48, 22, -44, -14);
          ctx.closePath();
        };
        paint(shoutPath, '#7d2f2b', PAL.inkDark, 5.2);
        ctx.save();
        shoutPath();
        ctx.clip();
        ctx.fillStyle = '#f6776c';
        ctx.beginPath(); ctx.ellipse(0, 22, 36, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(shoutPath, null, PAL.inkDark, 5.2);
      } else {
        // Cheerful 'D' Laughing Mouth (extra wide & beaming in Victory / Perisai!)
        const w = expr === 'victory' ? 48 : expr === 'shield_proud' ? 46 : 42;
        const h = expr === 'victory' ? 44 : expr === 'shield_proud' ? 42 : 38;
        const mouthPath = () => {
          ctx.beginPath();
          ctx.moveTo(-w, -26);
          ctx.quadraticCurveTo(0, -30, w, -24);
          ctx.bezierCurveTo(w + 2, 24, 18, h + 2, -2, h);
          ctx.bezierCurveTo(-28, h - 2, -w - 2, 12, -w, -26);
          ctx.closePath();
        };
        paint(mouthPath, '#7d2f2b', PAL.inkDark, 5.2);
        ctx.save();
        mouthPath();
        ctx.clip();
        ctx.fillStyle = '#fff5ee';
        ctx.beginPath(); ctx.ellipse(0, -28, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f6776c';
        ctx.beginPath(); ctx.ellipse(0, 18, w - 4, 28, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 210, 204, 0.42)';
        ctx.beginPath(); ctx.ellipse(-8, 10, 14, 6, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(mouthPath, null, PAL.inkDark, 5.2);
      }
      ctx.restore();
      ctx.restore(); // end facial feature 2.5D parallax plane

      // --- 7.8 SWEEPING S-CURVED FOREHEAD BANGS & HELMET (supports Death/KO helmet slip!) ---
      ctx.save();
      ctx.translate(gx * 5, gy * 4 + (motion && motion.helmetDropY ? motion.helmetDropY : 0));
      const bangsPath = () => {
        ctx.beginPath();
        // Left curved temple sideburn hugging softly down in front of left ear
        ctx.moveTo(436, 266);
        ctx.bezierCurveTo(412, 304, 398, 352, 408, 394);
        ctx.bezierCurveTo(422, 382, 424, 360, 428, 344);
        ctx.bezierCurveTo(434, 330, 444, 318, 456, 308);
        // Left forehead lock sweeping down-left
        ctx.bezierCurveTo(472, 296, 484, 282, 492, 266);
        // Big lush central-left wave sweeping smoothly across forehead
        ctx.bezierCurveTo(494, 294, 514, 304, 534, 296);
        ctx.bezierCurveTo(516, 316, 536, 332, 578, 322);
        ctx.bezierCurveTo(604, 314, 624, 294, 636, 276);
        // Right forehead curved wisp curving gently toward right eyebrow
        ctx.bezierCurveTo(638, 306, 656, 324, 680, 326);
        // Organic curved right temple lock + soft wavy sideburn curling gracefully above right ear!
        ctx.bezierCurveTo(668, 340, 672, 362, 684, 376);
        ctx.bezierCurveTo(696, 392, 692, 422, 686, 446);
        ctx.bezierCurveTo(702, 440, 714, 420, 718, 398);
        ctx.bezierCurveTo(726, 378, 732, 352, 728, 328);
        ctx.lineTo(680, 244);
        ctx.lineTo(548, 222);
        ctx.closePath();
      };
      paint(bangsPath, PAL.hairBase, PAL.hairDark, 5.8);

      // Warm chestnut-brown highlight ribbons + organic curved temple hair-strand lines
      ctx.strokeStyle = PAL.hairHi;
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(518, 272); ctx.quadraticCurveTo(558, 296, 608, 274);
      ctx.moveTo(454, 282); ctx.quadraticCurveTo(474, 274, 486, 258);
      ctx.moveTo(656, 296); ctx.quadraticCurveTo(676, 316, 696, 324);
      // Curved highlight sheen along right & left temple locks
      ctx.moveTo(704, 344); ctx.quadraticCurveTo(710, 374, 698, 412);
      ctx.moveTo(426, 306); ctx.quadraticCurveTo(416, 336, 416, 364);
      ctx.stroke();

      // --- 7.9 FACETED CARDBOARD KNIGHT HELMET WITH 4 SLOTS & KRAFT TAPE ---
      // Small top-left cardboard crest/ear peek behind main ridge
      paint(() => {
        ctx.beginPath();
        ctx.moveTo(492, 152);
        ctx.lineTo(526, 120);
        ctx.lineTo(552, 134);
        ctx.closePath();
      }, PAL.cbMid, PAL.ink, 5.6);

      // Main Faceted Folded-Cardboard Helmet Dome & Right Cheek Guard (crisp folded box planes!)
      const helmPath = () => {
        ctx.beginPath();
        // Left edge tucked behind hammer
        ctx.moveTo(434, 200);
        // Left-top folded cardboard plane rising to crisp beveled crown peak
        ctx.lineTo(486, 146);
        ctx.quadraticCurveTo(536, 122, 578, 122);
        // Right-top folded cardboard plane angling cleanly to right brow corner
        ctx.lineTo(718, 184);
        ctx.quadraticCurveTo(754, 204, 778, 240);
        // Steep folded right side panel descending to cheek guard
        ctx.bezierCurveTo(796, 276, 796, 328, 780, 376);
        // Right cheek-guard rounded tab with rivet
        ctx.bezierCurveTo(776, 404, 756, 420, 742, 412);
        ctx.bezierCurveTo(730, 404, 728, 384, 736, 362);
        // Curved lower visor brow arch across forehead
        ctx.bezierCurveTo(702, 312, 626, 256, 550, 234);
        ctx.bezierCurveTo(494, 246, 456, 272, 434, 294);
        ctx.closePath();
      };

      const helmG = ctx.createLinearGradient(440, 124, 786, 380);
      helmG.addColorStop(0, PAL.cbLight);
      helmG.addColorStop(0.42, PAL.cbBase);
      helmG.addColorStop(0.78, PAL.cbMid);
      helmG.addColorStop(1, PAL.cbShade);

      paint(helmPath, helmG, PAL.ink, 6.4);

      // Clipped cardboard helmet facets, fluting, bevels & kraft tape
      ctx.save();
      helmPath();
      ctx.clip();

      // Rich tactile corrugated cardboard ribs & kraft fiber flecks across helmet
      drawCardboardTexture(436, 120, 796, 418, 16, -26);

      // Bright top ridge bevel highlight + subtle folded crease sheen
      ctx.fillStyle = 'rgba(255, 246, 218, 0.56)';
      ctx.beginPath();
      ctx.ellipse(578, 146, 98, 24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.48)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(722, 214);
      ctx.lineTo(700, 314);
      ctx.stroke();

      // Shaded right side panel behind the vertical cardboard fold
      ctx.fillStyle = 'rgba(182, 108, 48, 0.22)';
      ctx.beginPath();
      ctx.moveTo(722, 198);
      ctx.lineTo(806, 240);
      ctx.lineTo(790, 424);
      ctx.lineTo(700, 340);
      ctx.closePath();
      ctx.fill();

      // Warm lower rim highlight along brow arch
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
      ctx.lineWidth = 6.0;
      ctx.beginPath();
      ctx.moveTo(440, 278);
      ctx.quadraticCurveTo(550, 224, 728, 334);
      ctx.stroke();

      // Kraft-brown tape patch on right side panel (#b57f54)
      ctx.save();
      ctx.translate(744, 282);
      ctx.rotate(0.40);
      paint(() => {
        ctx.beginPath();
        ctx.roundRect(-16, -24, 32, 48, 3);
      }, PAL.cbTape, PAL.cbTapeDark, 2.2);
      ctx.restore();

      ctx.restore(); // end helmet clip

      // Crisp outer ink pass for helmet
      paint(helmPath, null, PAL.ink, 6.4);

      // Vertical cardboard fold crease line separating front & right panel
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(728, 212);
      ctx.lineTo(706, 314);
      ctx.stroke();

      // Small round rivet on right cheek-guard tab
      paint(() => {
        ctx.beginPath();
        ctx.arc(755, 386, 6.5, 0, Math.PI * 2);
      }, PAL.cbShade, PAL.ink, 3.2);

      // --- 4 Recessed Dark-Brown Rectangular Visor Slots (exact count & angles!) ---
      const slots = [
        { x: 468, y: 210, w: 20, h: 48, rot: 0.28 },
        { x: 522, y: 184, w: 24, h: 54, rot: 0.20 },
        { x: 586, y: 182, w: 26, h: 54, rot: 0.22 },
        { x: 654, y: 210, w: 26, h: 56, rot: 0.28 }
      ];
      slots.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        // Subtle light bevel around slot edge
        ctx.fillStyle = 'rgba(255, 232, 186, 0.45)';
        ctx.beginPath();
        ctx.roundRect(-s.w / 2 - 2, -s.h / 2 - 2, s.w + 4, s.h + 4, 4);
        ctx.fill();
        // Dark recessed slot
        paint(() => {
          ctx.beginPath();
          ctx.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 3);
        }, PAL.cbSlot, PAL.inkDark, 3.0);
        ctx.restore();
      });

      ctx.restore(); // end helmet/bangs slip
      ctx.restore(); // end head + helmet
    }

    
      // Helper: Full 152-detail Left & Right Star Sleeves + Overlapping 3D Front Cuffs
      // so every articulated arm ALWAYS emerges seamlessly FROM INSIDE its puffy star sleeve!
      function drawLeftSleeveOnly() {
        const lSleeve = () => {
          ctx.beginPath();
          ctx.moveTo(482, 522);
          ctx.lineTo(470, 514);
          ctx.bezierCurveTo(446, 498, 428, 492, 414, 496);
          ctx.bezierCurveTo(402, 522, 400, 558, 412, 592);
          ctx.bezierCurveTo(426, 604, 444, 606, 456, 600);
          ctx.quadraticCurveTo(482, 562, 482, 522);
          ctx.closePath();
        };
        paint(lSleeve, PAL.sleeveWhite, PAL.ink, 6.0);
        ctx.save(); lSleeve(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(432, 596, 40, 16, 0.25, 0, Math.PI * 2); ctx.fill();
        drawStar5(438, 524, 23, 10.5, -0.18, PAL.starBlue);
        drawStar5(416, 574, 20, 9.5, 0.25, PAL.starBlue);
        drawStar5(456, 578, 17, 8, -0.35, PAL.starBlue);
        ctx.restore();
        paint(lSleeve, null, PAL.ink, 6.0);
      }

      function drawLeftCuffOverlayOnly() {
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.24)';
        ctx.beginPath(); ctx.ellipse(407, 543, 13, 39, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const lCuff = () => {
          ctx.beginPath();
          ctx.moveTo(472, 520);
          ctx.lineTo(458, 514);
          ctx.bezierCurveTo(442, 498, 426, 492, 412, 496);
          ctx.bezierCurveTo(400, 522, 398, 558, 412, 592);
          ctx.bezierCurveTo(426, 604, 442, 604, 452, 598);
          ctx.lineTo(470, 594);
          ctx.closePath();
        };
        paint(lCuff, PAL.sleeveWhite, null, 0);
        ctx.save(); lCuff(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(432, 596, 40, 16, 0.25, 0, Math.PI * 2); ctx.fill();
        drawStar5(438, 524, 23, 10.5, -0.18, PAL.starBlue);
        drawStar5(416, 574, 20, 9.5, 0.25, PAL.starBlue);
        drawStar5(456, 578, 17, 8, -0.35, PAL.starBlue);
        ctx.restore();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6.0; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(456, 512);
        ctx.bezierCurveTo(442, 498, 426, 492, 412, 496);
        ctx.bezierCurveTo(400, 522, 398, 558, 412, 592);
        ctx.bezierCurveTo(424, 602, 438, 604, 450, 598);
        ctx.stroke();
      }

      function drawRightSleeveOnly() {
        const rSleeve = () => {
          ctx.beginPath();
          ctx.moveTo(640, 542);
          ctx.lineTo(656, 540);
          ctx.bezierCurveTo(680, 542, 698, 550, 710, 562);
          ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
          ctx.bezierCurveTo(676, 648, 666, 642, 660, 634);
          ctx.quadraticCurveTo(638, 588, 640, 542);
          ctx.closePath();
        };
        paint(rSleeve, PAL.sleeveWhite, PAL.ink, 6.0);
        ctx.save(); rSleeve(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(682, 638, 36, 15, -0.2, 0, Math.PI * 2); ctx.fill();
        drawStar5(682, 586, 22, 10, 0.2, PAL.starBlue);
        drawStar5(698, 630, 18, 8.5, -0.25, PAL.starBlue);
        drawStar5(664, 546, 17, 8, 0.3, PAL.starBlue);
        ctx.restore();
        paint(rSleeve, null, PAL.ink, 6.0);
      }

      function drawRightCuffOverlayOnly() {
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.24)';
        ctx.beginPath(); ctx.ellipse(704, 603, 12, 35, 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const rCuff = () => {
          ctx.beginPath();
          ctx.moveTo(644, 544);
          ctx.lineTo(664, 544);
          ctx.bezierCurveTo(682, 544, 698, 550, 710, 562);
          ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
          ctx.bezierCurveTo(676, 648, 668, 642, 664, 634);
          ctx.lineTo(646, 632);
          ctx.closePath();
        };
        paint(rCuff, PAL.sleeveWhite, null, 0);
        ctx.save(); rCuff(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(682, 638, 36, 15, -0.2, 0, Math.PI * 2); ctx.fill();
        drawStar5(682, 586, 22, 10, 0.2, PAL.starBlue);
        drawStar5(698, 630, 18, 8.5, -0.25, PAL.starBlue);
        drawStar5(664, 546, 17, 8, 0.3, PAL.starBlue);
        ctx.restore();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6.0; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(666, 542);
        ctx.bezierCurveTo(684, 544, 698, 550, 710, 562);
        ctx.bezierCurveTo(708, 596, 700, 628, 686, 644);
        ctx.bezierCurveTo(678, 648, 670, 644, 666, 638);
        ctx.stroke();
      }

      // Reusable 152-detail Baby Leg Shading Painter (exact match to Idle drawLeftLeg / drawRightLeg!)
      function paintDetailedBabyLeg(pathFn: () => void, gx0: number, gy0: number, gx1: number, gy1: number, diaperShade: number[] | null, kneeSpec: number[] | null, hiSpec: number[] | null, toeMarks: number[][] | null) {
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, PAL.skinLight);
        g.addColorStop(0.55, PAL.skinBase);
        g.addColorStop(1, '#f7c29c');
        paint(pathFn, g, PAL.ink, 6.2);

        ctx.save(); pathFn(); ctx.clip();
        // Cast shadow from diaper leg cuff
        if (diaperShade) {
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath();
          ctx.ellipse(diaperShade[0], diaperShade[1], diaperShade[2], diaperShade[3], diaperShade[4], 0, Math.PI * 2);
          ctx.fill();
        }
        // Sleek curved peach-terracotta knee crescent (signature Front Master detail!)
        if (kneeSpec) {
          ctx.fillStyle = 'rgba(231, 152, 117, 0.72)';
          ctx.beginPath();
          ctx.ellipse(kneeSpec[0], kneeSpec[1], kneeSpec[2], kneeSpec[3], kneeSpec[4], 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft outer-calf highlight
        if (hiSpec) {
          ctx.fillStyle = 'rgba(255, 248, 238, 0.44)';
          ctx.beginPath();
          ctx.ellipse(hiSpec[0], hiSpec[1], hiSpec[2], hiSpec[3], hiSpec[4], 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        paint(pathFn, null, PAL.ink, 6.2);

        // Delicate toe divider lines
        if (toeMarks && toeMarks.length) {
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath();
          toeMarks.forEach(([x1, y1, x2, y2]) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); });
          ctx.stroke();
        }
      }

      // Dedicated 1:1 Reference-Measured Organic Bezier Legs per Front State!
      function drawFrontLegsForMode(mode?: string) {
        if (mode === 'attack') {
          // 1:1 Front Sheet Col 2 - Long stretched back-left lunge leg + true bent-knee forward-right lunge leg!
          const lLunge = () => {
            ctx.beginPath();
            ctx.moveTo(426, 754);
            // Long diagonal chubby back-left thigh & calf
            ctx.bezierCurveTo(380, 796, 336, 846, 294, 892);
            // Cute rounded baby foot & scalloped 5 toes pointing down-left
            ctx.bezierCurveTo(274, 906, 266, 926, 280, 940);
            ctx.bezierCurveTo(290, 950, 304, 952, 316, 948);
            ctx.bezierCurveTo(328, 952, 342, 950, 352, 944);
            ctx.bezierCurveTo(368, 946, 384, 938, 392, 922);
            ctx.bezierCurveTo(400, 906, 404, 892, 414, 880);
            // Plump inner calf & thigh returning deeply inside diaper
            ctx.bezierCurveTo(446, 850, 478, 822, 508, 788);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            lLunge, 280, 754, 496, 950,
            [452, 778, 76, 30, 0.36],
            [374, 856, 20, 8, -0.46],
            [344, 838, 16, 24, 0.45],
            [[296, 934, 290, 945], [312, 938, 308, 948], [328, 939, 326, 948]]
          );

          const rLunge = () => {
            ctx.beginPath();
            // Deep inside right diaper opening
            ctx.moveTo(586, 792);
            // Inner thigh sloping cleanly to bent right knee crease
            ctx.bezierCurveTo(630, 822, 668, 844, 678, 888);
            // Inner ankle & flat heel
            ctx.bezierCurveTo(664, 908, 656, 930, 670, 946);
            ctx.bezierCurveTo(684, 956, 730, 956, 750, 952);
            // 5 scalloped baby toes pointing right
            ctx.bezierCurveTo(766, 952, 778, 942, 776, 928);
            ctx.bezierCurveTo(774, 916, 760, 906, 746, 902);
            // Vertical front shin up to plump bent forward baby knee at (748, 834)!
            ctx.bezierCurveTo(754, 868, 756, 836, 744, 808);
            // Horizontal upper chubby thigh returning into diaper
            ctx.bezierCurveTo(726, 774, 704, 754, 682, 746);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            rLunge, 586, 746, 774, 954,
            [644, 774, 76, 30, -0.32],
            [718, 836, 20, 10, 0.22],
            [724, 874, 14, 22, 0.08],
            [[760, 938, 765, 948], [744, 942, 748, 952], [728, 944, 731, 953]]
          );
          return;
        }

        if (mode === 'block') {
          // 1:1 Front Sheet Col 4 - Sturdy wide low bent-knee crouch with flat planted 5-toe feet!
          const lBlock = () => {
            ctx.beginPath();
            ctx.moveTo(418, 752);
            ctx.bezierCurveTo(364, 778, 336, 816, 344, 868);
            ctx.bezierCurveTo(324, 884, 314, 908, 328, 924);
            ctx.bezierCurveTo(344, 936, 408, 936, 428, 926);
            ctx.bezierCurveTo(446, 916, 448, 892, 442, 874);
            ctx.bezierCurveTo(466, 850, 488, 824, 514, 790);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            lBlock, 320, 752, 510, 934,
            [448, 774, 76, 30, 0.30],
            [386, 834, 22, 9, 0.16],
            [362, 856, 14, 20, -0.15],
            [[342, 916, 338, 928], [358, 919, 355, 930], [374, 921, 372, 931]]
          );

          const rBlock = () => {
            ctx.beginPath();
            ctx.moveTo(596, 790);
            ctx.bezierCurveTo(622, 824, 644, 850, 668, 874);
            ctx.bezierCurveTo(662, 892, 664, 916, 682, 926);
            ctx.bezierCurveTo(702, 936, 766, 936, 782, 924);
            ctx.bezierCurveTo(796, 908, 786, 884, 766, 868);
            ctx.bezierCurveTo(774, 816, 746, 778, 692, 752);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            rBlock, 598, 752, 790, 934,
            [662, 774, 76, 30, -0.30],
            [724, 834, 22, 9, -0.16],
            [748, 856, 14, 20, 0.15],
            [[768, 916, 772, 928], [752, 919, 755, 930], [736, 921, 738, 931]]
          );
          return;
        }

        if (mode === 'hurt') {
          // 1:1 Front HURT raised right leg - larger & extending cleanly clear of the right white diaper ruffle!
          drawLeftLeg();
          const rKick = () => {
            ctx.beginPath();
            // Deeply anchored inside right diaper opening (behind diaper)
            ctx.moveTo(626, 804);
            // Plump lower baby thigh emerging smoothly past the diaper rim
            ctx.quadraticCurveTo(664, 828, 692, 830);
            ctx.bezierCurveTo(702, 848, 718, 864, 738, 868);
            // Big plump rounded baby heel clear to the right of diaper!
            ctx.bezierCurveTo(750, 886, 778, 888, 798, 868);
            // Smooth outer sole sweeping up-right to compact 5 toes
            ctx.bezierCurveTo(820, 846, 838, 820, 838, 796);
            // 5 COMPACT ROUNDED BABY TOES completely clear of the white diaper ruffle!
            ctx.bezierCurveTo(840, 784, 836, 774, 828, 772);
            ctx.bezierCurveTo(826, 762, 816, 758, 808, 762);
            ctx.bezierCurveTo(802, 754, 792, 752, 784, 760);
            ctx.bezierCurveTo(776, 750, 760, 754, 750, 772);
            // Cute shallow V-notch between big toe & plump baby thigh (well clear of diaper!)
            ctx.quadraticCurveTo(744, 780, 740, 780);
            // Plump upper baby thigh curving cleanly underneath the right diaper ruffle!
            ctx.bezierCurveTo(724, 758, 696, 748, 666, 754);
            ctx.bezierCurveTo(640, 762, 624, 782, 626, 804);
            ctx.closePath();
          };
          const gk = ctx.createLinearGradient(834, 756, 634, 884);
          gk.addColorStop(0, PAL.skinLight);
          gk.addColorStop(0.60, PAL.skinBase);
          gk.addColorStop(1, '#f4bc94');
          paint(rKick, gk, PAL.ink, 6.0);

          ctx.save(); rKick(); ctx.clip();
          // Smooth warm peach outer-bottom sole rim shade
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath();
          ctx.moveTo(840, 794);
          ctx.bezierCurveTo(816, 800, 792, 822, 782, 848);
          ctx.bezierCurveTo(774, 868, 760, 882, 738, 882);
          ctx.lineTo(776, 896);
          ctx.lineTo(846, 842);
          ctx.closePath();
          ctx.fill();
          // Warm peach diaper-edge cast shadow
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath(); ctx.ellipse(656, 790, 32, 48, 0.28, 0, Math.PI * 2); ctx.fill();
          // Soft highlight in center of baby sole
          ctx.fillStyle = 'rgba(255, 248, 238, 0.44)';
          ctx.beginPath(); ctx.ellipse(762, 820, 28, 20, 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          paint(rKick, null, PAL.ink, 6.0);

          // Delicate warm toe-base ticks & shallow V-notch crease
          ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(784, 764); ctx.lineTo(780, 774);
          ctx.moveTo(806, 766); ctx.lineTo(800, 776);
          ctx.moveTo(824, 776); ctx.lineTo(816, 784);
          ctx.moveTo(740, 780); ctx.lineTo(732, 790);
          ctx.stroke();
          return;
        }

        if (false && mode === 'victory') {
          // disabled - Both chubby legs joyfully bent in mid-air with cute baby toes!
          const lJump = () => {
            ctx.beginPath();
            ctx.moveTo(418, 752);
            ctx.bezierCurveTo(372, 796, 364, 842, 396, 878);
            ctx.bezierCurveTo(412, 898, 434, 922, 456, 922);
            ctx.bezierCurveTo(476, 922, 488, 900, 480, 878);
            ctx.bezierCurveTo(474, 860, 466, 844, 474, 826);
            ctx.bezierCurveTo(490, 814, 506, 800, 514, 784);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            lJump, 374, 752, 510, 922,
            [448, 772, 70, 28, 0.30],
            [416, 838, 18, 9, 0.45],
            [404, 862, 12, 18, -0.25],
            [[444, 908, 442, 918], [458, 910, 458, 920], [470, 906, 472, 915]]
          );

          const rJump = () => {
            ctx.beginPath();
            ctx.moveTo(598, 784);
            ctx.bezierCurveTo(606, 800, 622, 814, 638, 826);
            ctx.bezierCurveTo(646, 844, 638, 860, 632, 878);
            ctx.bezierCurveTo(624, 900, 636, 922, 656, 922);
            ctx.bezierCurveTo(678, 922, 700, 898, 716, 878);
            ctx.bezierCurveTo(748, 842, 740, 796, 694, 752);
            ctx.closePath();
          };
          paintDetailedBabyLeg(
            rJump, 600, 752, 738, 922,
            [664, 772, 70, 28, -0.30],
            [696, 838, 18, 9, -0.45],
            [708, 862, 12, 18, 0.25],
            [[668, 908, 670, 918], [654, 910, 654, 920], [642, 906, 640, 915]]
          );
          return;
        }

        // Default (idle & cast)
        drawLeftLeg();
        drawRightLeg();
      }

      // 1:1 EXACT TRACE OF image_fc56b7.png (LEFT) & image_fc56d3.png (RIGHT) SEATED BABY FEET!
      function drawSeatedKOBodyFront() {
        // --- LEFT SEATED BABY LEG & FOOT (exact contour of image_fc56b7.png!) ---
        const lFoot = () => {
          ctx.beginPath();
          // Smooth inner thigh tucked cleanly inside left diaper curve (above diaper bottom!)
          ctx.moveTo(516, 816);
          // Smooth lower inner-thigh edge curving gently into cute upward dimple pinch!
          ctx.quadraticCurveTo(470, 838, 432, 844);
          ctx.quadraticCurveTo(426, 844, 418, 846);
          // Big plump rounded baby heel resting on ground
          ctx.bezierCurveTo(396, 872, 362, 874, 340, 852);
          // Smooth sweeping outer sole curving cleanly up-left to tiny compact toes!
          ctx.bezierCurveTo(312, 828, 294, 796, 292, 768);
          // 5 TINY COMPACT ROUNDED BABY TOES clustered tightly at top-left arch!
          ctx.bezierCurveTo(288, 754, 294, 742, 304, 740); // pinky toe
          ctx.bezierCurveTo(306, 730, 316, 724, 324, 728); // 4th toe
          ctx.bezierCurveTo(328, 718, 340, 716, 348, 724); // 3rd & 2nd toe
          ctx.bezierCurveTo(356, 714, 374, 718, 384, 736); // plump big toe (inner-top!)
          // Cute shallow V-notch between big toe & plump chubby thigh mound!
          ctx.quadraticCurveTo(390, 748, 396, 750);
          // High round chubby baby thigh/knee mound curving right into cardboard hip flap!
          ctx.bezierCurveTo(422, 734, 466, 742, 502, 774);
          ctx.bezierCurveTo(518, 790, 524, 804, 516, 816);
          ctx.closePath();
        };
        const gL = ctx.createLinearGradient(296, 720, 486, 872);
        gL.addColorStop(0, PAL.skinLight);
        gL.addColorStop(0.62, PAL.skinBase);
        gL.addColorStop(1, '#f4bc94');
        paint(lFoot, gL, PAL.ink, 6.0);

        ctx.save(); lFoot(); ctx.clip();
        // Smooth warm peach shading along outer-left sole rim (exact image_fc56b7.png shape!)
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath();
        ctx.moveTo(290, 764);
        ctx.bezierCurveTo(314, 768, 344, 788, 356, 816);
        ctx.bezierCurveTo(348, 836, 356, 856, 382, 864);
        ctx.lineTo(356, 880);
        ctx.lineTo(282, 820);
        ctx.closePath();
        ctx.fill();
        // Warm peach inner-thigh shade hugging diaper edge
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath(); ctx.ellipse(474, 818, 28, 56, 0.14, 0, Math.PI * 2); ctx.fill();
        // Soft warm bottom-heel contour shade
        ctx.fillStyle = 'rgba(232, 160, 122, 0.45)';
        ctx.beginPath(); ctx.ellipse(422, 858, 48, 14, 0.04, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(lFoot, null, PAL.ink, 6.0);

        // Short delicate warm toe-base ticks (NO long spiky lines - exact image_fc56b7.png!)
        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(348, 728); ctx.lineTo(354, 738);
        ctx.moveTo(324, 732); ctx.lineTo(332, 742);
        ctx.moveTo(306, 744); ctx.lineTo(314, 752);
        ctx.moveTo(396, 750); ctx.lineTo(404, 760);
        ctx.stroke();

        // --- RIGHT SEATED BABY LEG & FOOT (exact mirror contour of image_fc56d3.png!) ---
        const rFoot = () => {
          ctx.beginPath();
          ctx.moveTo(596, 816);
          ctx.quadraticCurveTo(642, 838, 680, 844);
          ctx.quadraticCurveTo(686, 844, 694, 846);
          // Big plump rounded baby heel resting on ground
          ctx.bezierCurveTo(716, 872, 750, 874, 772, 852);
          // Smooth sweeping outer sole curving cleanly up-right to tiny compact toes!
          ctx.bezierCurveTo(800, 828, 818, 796, 820, 768);
          // 5 TINY COMPACT ROUNDED BABY TOES clustered tightly at top-right arch!
          ctx.bezierCurveTo(824, 754, 818, 742, 808, 740);
          ctx.bezierCurveTo(806, 730, 796, 724, 788, 728);
          ctx.bezierCurveTo(784, 718, 772, 716, 764, 724);
          ctx.bezierCurveTo(756, 714, 738, 718, 728, 736);
          // Cute shallow V-notch between big toe & plump chubby thigh mound!
          ctx.quadraticCurveTo(722, 748, 716, 750);
          // High round chubby baby thigh/knee mound curving left into cardboard hip flap!
          ctx.bezierCurveTo(690, 734, 646, 742, 610, 774);
          ctx.bezierCurveTo(594, 790, 588, 804, 596, 816);
          ctx.closePath();
        };
        const gR = ctx.createLinearGradient(816, 720, 626, 872);
        gR.addColorStop(0, PAL.skinLight);
        gR.addColorStop(0.62, PAL.skinBase);
        gR.addColorStop(1, '#f4bc94');
        paint(rFoot, gR, PAL.ink, 6.0);

        ctx.save(); rFoot(); ctx.clip();
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath();
        ctx.moveTo(822, 764);
        ctx.bezierCurveTo(798, 768, 768, 788, 756, 816);
        ctx.bezierCurveTo(764, 836, 756, 856, 730, 864);
        ctx.lineTo(756, 880);
        ctx.lineTo(830, 820);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath(); ctx.ellipse(638, 818, 28, 56, -0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(232, 160, 122, 0.45)';
        ctx.beginPath(); ctx.ellipse(690, 858, 48, 14, -0.04, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(rFoot, null, PAL.ink, 6.0);

        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(764, 728); ctx.lineTo(758, 738);
        ctx.moveTo(788, 732); ctx.lineTo(780, 742);
        ctx.moveTo(806, 744); ctx.lineTo(798, 752);
        ctx.moveTo(716, 750); ctx.lineTo(708, 760);
        ctx.stroke();
      }

      // Undone arms: clean chubby tucked baby arms resting neatly beside thighs!
      function drawLimpKOArmsFront() {
        const lArm = () => {
          ctx.beginPath();
          ctx.moveTo(418, 584);
          ctx.bezierCurveTo(398, 624, 392, 668, 404, 704);
          ctx.bezierCurveTo(412, 722, 434, 724, 444, 708);
          ctx.bezierCurveTo(454, 690, 450, 642, 456, 594);
          ctx.closePath();
        };
        const rArm = () => {
          ctx.beginPath();
          ctx.moveTo(692, 614);
          ctx.bezierCurveTo(712, 650, 718, 690, 706, 720);
          ctx.bezierCurveTo(698, 736, 676, 738, 666, 722);
          ctx.bezierCurveTo(656, 704, 662, 660, 656, 624);
          ctx.closePath();
        };
        paintDetailedBabyLeg(lArm, 396, 584, 456, 722, [430, 602, 26, 14, 0.1], null, [418, 664, 10, 22, 0.1], null);
        paintDetailedBabyLeg(rArm, 656, 614, 716, 736, [682, 630, 26, 14, -0.1], null, [694, 682, 10, 22, -0.1], null);
      }

      function drawDroppedWeaponsFloorFront(t: number, motion: DedotMotion) {
        ctx.save();
        ctx.translate(206, 818);
        ctx.rotate(-1.32);
        ctx.scale(0.74, 0.74);
        ctx.translate(-304, -400);
        drawHammerAndRightHand(t, { ...motion, hammerRot: 0, hammerY: 0, _weaponOnly: true });
        ctx.restore();

        ctx.save();
        ctx.translate(874, 812);
        ctx.rotate(0.42);
        ctx.scale(0.72, 0.72);
        ctx.translate(-816, -540);
        drawBlasterAndLeftHand(t, { ...motion, blasterRot: 0, blasterKickX: 0, blasterKickY: 0, _weaponOnly: true });
        ctx.restore();
      }

      return {
        render(t: number, motion: DedotMotion) {
          const m = motion;
          if (m.isSeatedKO) {
            drawDroppedWeaponsFloorFront(t, m);
            drawSeatedKOBodyFront();
            drawDiaper();
            drawLimpKOArmsFront();
            drawSleeves();
            drawCardboardArmor();
            drawHeadAndHelmet(t, m);
            return;
          }

          if (m.mode === 'victory') {
            ctx.save();
            ctx.translate(440 + (m.lLegX || 0), 784 + (m.lLegY || 0));
            ctx.rotate(m.lLegRot || 0);
            ctx.translate(-440, -784);
            drawLeftLeg();
            ctx.restore();
            ctx.save();
            ctx.translate(666 + (m.rLegX || 0), 784 + (m.rLegY || 0));
            ctx.rotate(m.rLegRot || 0);
            ctx.translate(-666, -784);
            drawRightLeg();
            ctx.restore();
          } else {
            drawFrontLegsForMode(
              m.mode === 'block' && m.isSafeStrongShield ? 'idle' : m.mode,
            );
          }
          drawDiaper();

          // Shoulder-locked seamless Left Sleeve + Arm + Hammer + 3D Front Cuff Overlay!
          const drawSeamlessLeftArm = () => {
            ctx.save();
            ctx.translate(454 + (m.lArmX || 0), 548 + (m.lArmY || 0));
            ctx.rotate(m.lArmRot || 0);
            ctx.translate(-454, -548);
            drawLeftSleeveOnly();
            drawHammerAndRightHand(t, m);
            drawLeftCuffOverlayOnly();
            ctx.restore();
          };

          // Shoulder-locked seamless Right Sleeve + Arm + Blaster + 3D Front Cuff Overlay!
          const drawSeamlessRightArm = () => {
            ctx.save();
            ctx.translate(664 + (m.rArmX || 0), 578 + (m.rArmY || 0));
            ctx.rotate(m.rArmRot || 0);
            ctx.translate(-664, -578);
            drawRightSleeveOnly();
            drawBlasterAndLeftHand(t, m);
            drawRightCuffOverlayOnly();
            ctx.restore();
          };

          drawSeamlessLeftArm();
          drawSeamlessRightArm();
          drawCardboardArmor();
          drawHeadAndHelmet(t, m);
        },
        renderHead(t: number, m: DedotMotion) {
          drawHeadAndHelmet(t, m);
        }
      };
    })();

    

const OTSRig = (() => {
      // -----------------------------------------------------------------------
      // LAYER 1: WIDE HEROIC CHUBBY BABY LEGS & BARE FEET (1:1 Rear Stance)
      // -----------------------------------------------------------------------
      function drawRearLeftLeg() {
        const legPath = () => {
          ctx.beginPath();
          // Outer left chubby thigh emerging under diaper ruffle (x=374..496, y=756..952)
          ctx.moveTo(392, 760);
          ctx.bezierCurveTo(378, 796, 366, 822, 354, 844);
          // Plump outer calf curving down to wide baby foot
          ctx.bezierCurveTo(338, 868, 336, 896, 334, 912);
          // Outer baby toes peeking slightly left
          ctx.bezierCurveTo(312, 922, 304, 938, 314, 948);
          ctx.bezierCurveTo(324, 956, 384, 956, 404, 950);
          // Rounded inner baby heel
          ctx.bezierCurveTo(420, 944, 422, 924, 418, 906);
          // Plump inner calf & inner thigh sweeping up into diaper
          ctx.bezierCurveTo(440, 882, 466, 846, 492, 804);
          ctx.closePath();
        };
        const g = ctx.createLinearGradient(310, 760, 488, 954);
        g.addColorStop(0, PAL.skinLight);
        g.addColorStop(0.56, PAL.skinBase);
        g.addColorStop(1, '#f4bc94');
        paint(legPath, g, PAL.ink, 6.0);

        ctx.save(); legPath(); ctx.clip();
        // Soft warm cast shadow directly under diaper leg opening
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath(); ctx.ellipse(438, 784, 72, 26, 0.28, 0, Math.PI * 2); ctx.fill();
        // Gentle warm shading along inner thigh/calf
        ctx.fillStyle = 'rgba(232, 162, 128, 0.26)';
        ctx.beginPath(); ctx.ellipse(446, 862, 26, 62, 0.36, 0, Math.PI * 2); ctx.fill();
        // Subtle soft highlight on outer baby calf
        ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
        ctx.beginPath(); ctx.ellipse(362, 876, 15, 32, 0.22, 0, Math.PI * 2); ctx.fill();
        // Warm sole rim shadow
        ctx.fillStyle = 'rgba(218, 144, 108, 0.28)';
        ctx.fillRect(306, 940, 120, 16);
        ctx.restore();
        paint(legPath, null, PAL.ink, 6.0);

        // Cute soft back-of-knee crease (exact signature baby fold!)
        ctx.strokeStyle = PAL.skinDeep; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(388, 842); ctx.quadraticCurveTo(404, 854, 422, 856);
        ctx.stroke();

        // Tiny subtle outer toe separation marks
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(328, 944); ctx.lineTo(324, 952);
        ctx.moveTo(342, 946); ctx.lineTo(339, 953);
        ctx.stroke();
      }

      function drawRearRightLeg() {
        const legPath = () => {
          ctx.beginPath();
          // Plump inner right thigh emerging under diaper (x=548..744, y=756..954)
          ctx.moveTo(552, 804);
          ctx.bezierCurveTo(578, 844, 604, 882, 620, 908);
          // Soft rounded inner baby heel
          ctx.bezierCurveTo(616, 926, 616, 946, 634, 952);
          // Flat chubby sole
          ctx.bezierCurveTo(656, 958, 720, 958, 738, 948);
          // Cute scalloped outer baby toes peeking right!
          ctx.bezierCurveTo(750, 940, 746, 924, 728, 914);
          ctx.bezierCurveTo(718, 908, 712, 898, 706, 882);
          // Plump outer right calf & thigh curving cleanly up into diaper
          ctx.bezierCurveTo(698, 854, 682, 822, 668, 796);
          ctx.bezierCurveTo(662, 778, 654, 764, 646, 756);
          ctx.closePath();
        };
        const g = ctx.createLinearGradient(552, 756, 744, 956);
        g.addColorStop(0, PAL.skinLight);
        g.addColorStop(0.56, PAL.skinBase);
        g.addColorStop(1, '#f4bc94');
        paint(legPath, g, PAL.ink, 6.0);

        ctx.save(); legPath(); ctx.clip();
        // Soft diaper rim cast shadow
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath(); ctx.ellipse(598, 782, 72, 26, -0.26, 0, Math.PI * 2); ctx.fill();
        // Gentle warm shading along inner thigh/calf
        ctx.fillStyle = 'rgba(232, 162, 128, 0.26)';
        ctx.beginPath(); ctx.ellipse(596, 862, 24, 58, -0.34, 0, Math.PI * 2); ctx.fill();
        // Subtle soft highlight on outer baby calf
        ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
        ctx.beginPath(); ctx.ellipse(678, 872, 15, 32, -0.22, 0, Math.PI * 2); ctx.fill();
        // Warm sole rim shadow
        ctx.fillStyle = 'rgba(218, 144, 108, 0.28)';
        ctx.fillRect(616, 942, 130, 16);
        ctx.restore();
        paint(legPath, null, PAL.ink, 6.0);

        // Cute soft back-of-knee crease
        ctx.strokeStyle = PAL.skinDeep; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(622, 854); ctx.quadraticCurveTo(640, 852, 654, 840);
        ctx.stroke();

        // Tiny subtle outer toe separation marks
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
        [
          [726, 942, 730, 951],
          [712, 945, 715, 953],
          [698, 946, 700, 954]
        ].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
      }

      // -----------------------------------------------------------------------
      // LAYER 2: PLUMP WHITE BABY DIAPER + DUAL ROYAL-BLUE ELASTIC BANDS
      // -----------------------------------------------------------------------
      function drawRearDiaper() {
        const diaperPath = () => {
          ctx.beginPath();
          ctx.moveTo(392, 694);
          ctx.lineTo(640, 692);
          // Puffy right hip ruffle
          ctx.bezierCurveTo(664, 718, 672, 750, 660, 770);
          ctx.quadraticCurveTo(644, 774, 622, 776);
          // Smooth lower-right thigh arch
          ctx.bezierCurveTo(598, 788, 576, 804, 554, 818);
          // Plump rounded bottom center curve
          ctx.bezierCurveTo(526, 824, 488, 822, 464, 814);
          // Smooth lower-left thigh arch
          ctx.bezierCurveTo(442, 802, 418, 786, 396, 776);
          // Puffy left hip ruffle
          ctx.quadraticCurveTo(378, 776, 372, 766);
          ctx.bezierCurveTo(366, 746, 374, 718, 392, 694);
          ctx.closePath();
        };
        paint(diaperPath, PAL.diaperWhite, PAL.ink, 5.8);

        ctx.save(); diaperPath(); ctx.clip();
        // Soft cast shadow directly under cardboard back armor
        ctx.fillStyle = 'rgba(176, 174, 194, 0.44)';
        ctx.fillRect(360, 690, 316, 20);
        // Gentle cool lavender-grey lower diaper rounding shade
        ctx.fillStyle = PAL.diaperShade;
        ctx.beginPath(); ctx.ellipse(518, 812, 138, 30, 0, 0, Math.PI * 2); ctx.fill();
        // Soft side ruffle shadow accents
        ctx.fillStyle = 'rgba(196, 202, 224, 0.45)';
        ctx.beginPath(); ctx.ellipse(386, 768, 22, 10, 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(648, 766, 22, 10, -0.15, 0, Math.PI * 2); ctx.fill();

        // --- DUAL ROYAL-BLUE ELASTIC BANDS (1:1 Signature Back Diaper Detail!) ---
        // Left curved blue elastic band
        const lBand = () => {
          ctx.beginPath();
          ctx.moveTo(418, 696);
          ctx.bezierCurveTo(414, 742, 428, 784, 464, 816);
          ctx.lineTo(486, 820);
          ctx.bezierCurveTo(450, 788, 434, 746, 438, 696);
          ctx.closePath();
        };
        paint(lBand, PAL.diaperBlue, PAL.diaperBlueDark, 3.4);

        // Right curved blue elastic band
        const rBand = () => {
          ctx.beginPath();
          ctx.moveTo(568, 692);
          ctx.bezierCurveTo(562, 738, 548, 782, 538, 820);
          ctx.lineTo(558, 816);
          ctx.bezierCurveTo(568, 780, 582, 738, 588, 692);
          ctx.closePath();
        };
        paint(rBand, PAL.diaperBlue, PAL.diaperBlueDark, 3.4);

        // Subtle brighter blue sheen strips down the center of each elastic band
        ctx.strokeStyle = 'rgba(130, 198, 255, 0.45)'; ctx.lineWidth = 4.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(427, 704); ctx.bezierCurveTo(424, 742, 436, 780, 468, 810);
        ctx.moveTo(577, 700); ctx.bezierCurveTo(571, 738, 558, 778, 548, 810);
        ctx.stroke();

        ctx.restore();
        paint(diaperPath, null, PAL.ink, 5.8);

        // Crisp subtle gather creases on hip ruffles
        ctx.strokeStyle = PAL.diaperCrease; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(380, 756); ctx.quadraticCurveTo(394, 748, 408, 756);
        ctx.moveTo(656, 754); ctx.quadraticCurveTo(642, 746, 626, 754);
        ctx.stroke();
      }

      // -----------------------------------------------------------------------
      // LAYER 3: STAR-PATTERNED PUFFY SHORT SLEEVES
      // -----------------------------------------------------------------------
      function drawRearSleeves() {
        // Left puffy star-patterned sleeve (viewer's left)
        const lSl = () => {
          ctx.beginPath();
          ctx.moveTo(428, 532);
          ctx.bezierCurveTo(396, 538, 370, 548, 356, 566);
          ctx.bezierCurveTo(348, 592, 356, 622, 376, 632);
          ctx.bezierCurveTo(394, 638, 412, 628, 424, 614);
          ctx.closePath();
        };
        paint(lSl, PAL.sleeveWhite, PAL.ink, 5.8);
        ctx.save(); lSl(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(390, 624, 42, 16, 0.16, 0, Math.PI * 2); ctx.fill();
        drawStar5(380, 568, 19, 8.8, -0.22, PAL.starBlue);
        drawStar5(366, 608, 16, 7.6, 0.25, PAL.starBlue);
        drawStar5(414, 586, 18, 8.4, 0.12, PAL.starBlue);
        ctx.restore();
        paint(lSl, null, PAL.ink, 5.8);

        // Right puffy star-patterned sleeve (viewer's right)
        const rSl = () => {
          ctx.beginPath();
          ctx.moveTo(584, 512);
          ctx.bezierCurveTo(616, 502, 650, 504, 672, 520);
          ctx.bezierCurveTo(688, 544, 686, 578, 668, 594);
          ctx.bezierCurveTo(648, 604, 616, 602, 596, 590);
          ctx.closePath();
        };
        paint(rSl, PAL.sleeveWhite, PAL.ink, 5.8);
        ctx.save(); rSl(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(638, 590, 48, 16, -0.14, 0, Math.PI * 2); ctx.fill();
        drawStar5(646, 542, 22, 10.0, 0.14, PAL.starBlue);
        drawStar5(602, 566, 20, 9.2, -0.22, PAL.starBlue);
        drawStar5(672, 576, 16, 7.6, 0.30, PAL.starBlue);
        ctx.restore();
        paint(rSl, null, PAL.ink, 5.8);
      }

      // Cuff overlays drawn AFTER forearms so baby arms emerge cleanly FROM INSIDE sleeves
      function drawRearSleeveCuffsOverlay() {
        // Left sleeve cuff rim over left forearm
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.20)';
        ctx.beginPath(); ctx.ellipse(358, 592, 10, 26, -0.18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const lCuff = () => {
          ctx.beginPath();
          ctx.moveTo(414, 536);
          ctx.bezierCurveTo(392, 542, 370, 550, 356, 566);
          ctx.bezierCurveTo(348, 592, 356, 622, 376, 632);
          ctx.bezierCurveTo(390, 636, 404, 630, 414, 620);
          ctx.closePath();
        };
        paint(lCuff, PAL.sleeveWhite, null, 0);
        ctx.save(); lCuff(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(390, 624, 42, 16, 0.16, 0, Math.PI * 2); ctx.fill();
        drawStar5(380, 568, 19, 8.8, -0.22, PAL.starBlue);
        drawStar5(366, 608, 16, 7.6, 0.25, PAL.starBlue);
        ctx.restore();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(412, 536);
        ctx.bezierCurveTo(392, 542, 370, 550, 356, 566);
        ctx.bezierCurveTo(348, 592, 356, 622, 376, 632);
        ctx.bezierCurveTo(388, 636, 400, 632, 410, 624);
        ctx.stroke();

        // Right sleeve cuff rim over right forearm
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.20)';
        ctx.beginPath(); ctx.ellipse(676, 554, 10, 28, 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const rCuff = () => {
          ctx.beginPath();
          ctx.moveTo(596, 512);
          ctx.bezierCurveTo(622, 504, 650, 506, 672, 520);
          ctx.bezierCurveTo(688, 544, 686, 578, 668, 594);
          ctx.bezierCurveTo(652, 602, 626, 602, 606, 594);
          ctx.closePath();
        };
        paint(rCuff, PAL.sleeveWhite, null, 0);
        ctx.save(); rCuff(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(638, 590, 48, 16, -0.14, 0, Math.PI * 2); ctx.fill();
        drawStar5(646, 542, 22, 10.0, 0.14, PAL.starBlue);
        drawStar5(602, 566, 20, 9.2, -0.22, PAL.starBlue);
        drawStar5(672, 576, 16, 7.6, 0.30, PAL.starBlue);
        ctx.restore();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(600, 510);
        ctx.bezierCurveTo(626, 504, 652, 506, 672, 520);
        ctx.bezierCurveTo(688, 544, 686, 578, 668, 594);
        ctx.bezierCurveTo(654, 602, 632, 602, 612, 596);
        ctx.stroke();
      }

      // -----------------------------------------------------------------------
      // LAYER 4: CARDBOARD BACK ARMOR (1:1 Reference Match!)
      // Clean warm corrugated cardboard + center seam + 1 kraft-brown tape +
      // 2 shoulder tabs with silver rivets + flared side hip flaps + blue straps
      // -----------------------------------------------------------------------
      function drawCardboardBackArmor() {
        // Chubby rear baby neck connecting head seamlessly to backplate (zero gap during headY/headRot)
        const rearNeck = () => {
          ctx.beginPath();
          ctx.moveTo(466, 494);
          ctx.lineTo(564, 492);
          ctx.bezierCurveTo(568, 514, 566, 532, 560, 540);
          ctx.lineTo(468, 542);
          ctx.bezierCurveTo(464, 532, 464, 512, 466, 494);
          ctx.closePath();
        };
        paint(rearNeck, PAL.skinShade, PAL.ink, 5.0);

        // --- Left Flared Cardboard Hip Flap + Dark Underside + Blue Waist Strap ---
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(348, 722); ctx.lineTo(382, 744); ctx.lineTo(408, 718); ctx.lineTo(376, 710);
          ctx.closePath();
        }, PAL.cbUnder, PAL.ink, 5.4);

        const lFlap = () => {
          ctx.beginPath();
          ctx.moveTo(410, 616); ctx.lineTo(426, 616); ctx.lineTo(408, 718); ctx.lineTo(348, 722);
          ctx.closePath();
        };
        paint(lFlap, PAL.cbMid, PAL.ink, 5.8);
        ctx.save(); lFlap(); ctx.clip();
        drawCardboardTexture(346, 614, 428, 724, 12, -22);
        ctx.fillStyle = 'rgba(150, 82, 30, 0.28)';
        ctx.fillRect(346, 708, 84, 16);
        ctx.restore();
        paint(lFlap, null, PAL.ink, 5.8);

        // Left royal-blue side strap peeking between flap & backplate
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(398, 646); ctx.lineTo(418, 644); ctx.lineTo(414, 674); ctx.lineTo(392, 676);
          ctx.closePath();
        }, PAL.shirtBlue, PAL.ink, 4.4);

        // --- Right Side Armor Tiered Step + Blue Waist Strap + Flared Hip Flap ---
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(686, 718); ctx.lineTo(650, 740); ctx.lineTo(622, 714); ctx.lineTo(652, 706);
          ctx.closePath();
        }, PAL.cbUnder, PAL.ink, 5.4);

        // Right lower flared hip flap
        const rFlap = () => {
          ctx.beginPath();
          ctx.moveTo(590, 640); ctx.lineTo(644, 642); ctx.lineTo(686, 718); ctx.lineTo(596, 712);
          ctx.closePath();
        };
        paint(rFlap, PAL.cbMid, PAL.ink, 5.8);
        ctx.save(); rFlap(); ctx.clip();
        drawCardboardTexture(588, 638, 688, 720, 12, 22);
        ctx.fillStyle = 'rgba(150, 82, 30, 0.28)';
        ctx.fillRect(588, 704, 102, 16);
        ctx.restore();
        paint(rFlap, null, PAL.ink, 5.8);

        // Right royal-blue waist strap cleanly visible at side notch!
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(586, 636); ctx.lineTo(622, 638); ctx.lineTo(626, 666); ctx.lineTo(590, 664);
          ctx.closePath();
        }, PAL.shirtBlue, PAL.ink, 4.4);

        // Right upper side armor wrap panel (matches reference's tiered side fold!)
        const rSideUpper = () => {
          ctx.beginPath();
          ctx.moveTo(576, 566); ctx.lineTo(618, 592); ctx.lineTo(642, 640); ctx.lineTo(584, 638);
          ctx.closePath();
        };
        paint(rSideUpper, PAL.cbBase, PAL.ink, 5.4);
        ctx.save(); rSideUpper(); ctx.clip();
        drawCardboardTexture(574, 564, 644, 642, 12, 14);
        ctx.restore();
        paint(rSideUpper, null, PAL.ink, 5.4);

        // --- Main Back Cardboard Plate (exact 1:1 silhouette from reference!) ---
        const backPlate = () => {
          ctx.beginPath();
          ctx.moveTo(432, 526);
          ctx.lineTo(570, 514);
          ctx.quadraticCurveTo(582, 514, 584, 526);
          ctx.lineTo(600, 682);
          ctx.quadraticCurveTo(602, 694, 588, 696);
          ctx.lineTo(420, 706);
          ctx.quadraticCurveTo(406, 706, 408, 692);
          ctx.lineTo(424, 538);
          ctx.quadraticCurveTo(426, 526, 432, 526);
          ctx.closePath();
        };
        const plateG = ctx.createLinearGradient(496, 514, 504, 706);
        plateG.addColorStop(0, PAL.cbLight);
        plateG.addColorStop(0.35, PAL.cbBase);
        plateG.addColorStop(0.88, PAL.cbMid);
        plateG.addColorStop(1, PAL.cbShade);
        paint(backPlate, plateG, PAL.ink, 6.2);

        ctx.save(); backPlate(); ctx.clip();
        // Tactile corrugated cardboard ribs & subtle grain
        drawCardboardTexture(406, 512, 604, 708, 14, -4);
        // Top cut-edge bright bevel highlight
        ctx.fillStyle = 'rgba(255, 245, 216, 0.56)';
        ctx.fillRect(422, 514, 166, 12);
        // Soft shadow cast by hair onto upper rim of armor
        ctx.fillStyle = 'rgba(155, 84, 34, 0.20)';
        ctx.beginPath(); ctx.ellipse(498, 522, 66, 16, -0.08, 0, Math.PI * 2); ctx.fill();
        // Bottom corrugated cut-edge thickness shadow + fluted notches
        ctx.fillStyle = 'rgba(156, 86, 32, 0.34)';
        ctx.fillRect(404, 688, 202, 20);
        ctx.strokeStyle = 'rgba(110, 56, 18, 0.32)'; ctx.lineWidth = 2.0;
        for (let x = 420; x <= 588; x += 12) {
          ctx.beginPath(); ctx.moveTo(x, 694); ctx.lineTo(x, 705); ctx.stroke();
        }

        // Single clean vertical center seam line (exact 1:1 reference!)
        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(494, 524); ctx.lineTo(478, 702); ctx.stroke();

        // ONE warm kraft-brown horizontal tape patch centered across the seam (NO heavy outline!)
        ctx.save();
        ctx.translate(486, 616); ctx.rotate(-0.07);
        paint(() => {
          ctx.beginPath(); ctx.roundRect(-36, -22, 72, 44, 3);
        }, PAL.cbTape, PAL.cbTapeDark, 1.8);
        // Subtle kraft fiber highlight across tape
        ctx.fillStyle = 'rgba(255, 238, 210, 0.14)';
        ctx.fillRect(-34, -20, 68, 8);
        ctx.restore();

        ctx.restore();
        paint(backPlate, null, PAL.ink, 6.2);

        // --- TWO CARDBOARD SHOULDER TABS + SILVER RIVETS (1:1 with Front & Reference!) ---
        // Left shoulder tab
        ctx.save();
        const lTab = () => {
          ctx.beginPath();
          ctx.moveTo(426, 514); ctx.lineTo(456, 512); ctx.lineTo(448, 568); ctx.lineTo(416, 570);
          ctx.closePath();
        };
        paint(lTab, PAL.cbBase, PAL.ink, 5.2);
        ctx.save(); lTab(); ctx.clip();
        drawCardboardTexture(414, 510, 458, 572, 10, -4);
        ctx.fillStyle = 'rgba(255, 245, 216, 0.45)'; ctx.fillRect(418, 512, 38, 7);
        ctx.restore();
        paint(lTab, null, PAL.ink, 5.2);
        paint(() => { ctx.beginPath(); ctx.arc(433, 552, 7.6, 0, Math.PI * 2); }, PAL.rivetLight, PAL.ink, 3.4);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(431, 550, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Right shoulder tab
        ctx.save();
        const rTab = () => {
          ctx.beginPath();
          ctx.moveTo(548, 502); ctx.lineTo(582, 498); ctx.lineTo(580, 556); ctx.lineTo(544, 558);
          ctx.closePath();
        };
        paint(rTab, PAL.cbBase, PAL.ink, 5.2);
        ctx.save(); rTab(); ctx.clip();
        drawCardboardTexture(542, 496, 584, 560, 10, 5);
        ctx.fillStyle = 'rgba(255, 245, 216, 0.45)'; ctx.fillRect(546, 498, 36, 7);
        ctx.restore();
        paint(rTab, null, PAL.ink, 5.2);
        paint(() => { ctx.beginPath(); ctx.arc(563, 538, 7.6, 0, Math.PI * 2); }, PAL.rivetLight, PAL.ink, 3.4);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(561, 536, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // LAYER 5: CHUBBY LEFT ARM + GLOSSY BLUE INFLATABLE WHALE HAMMER
      // -----------------------------------------------------------------------
      function drawHammerAndLeftHand(t: number, motion?: DedotMotion) {
        const anim = state.mode !== 'static' ? 1 : 0;
        const swing = motion ? motion.hammerRot : Math.sin(t * 2.6) * 0.025 * anim;
        const hy = motion ? motion.hammerY : 0;
        const beadBob = Math.sin(t * 3.4) * 2.5 * anim;

        ctx.save();
        // Pivot around left baby fist gripping hammer shaft at (306, 566)
        ctx.translate(306, 566 + hy);
        ctx.rotate(swing);
        ctx.translate(-306, -566);

        // --- 5.1 Glossy Blue Inflatable Handle & Bulbous Pommel ---
        ctx.save();
        ctx.translate(278, 532);
        ctx.rotate(-0.50);

        const shaftPath = () => {
          ctx.beginPath();
          ctx.moveTo(-24, -104); ctx.lineTo(24, -104); ctx.lineTo(29, 76);
          ctx.bezierCurveTo(46, 92, 42, 136, 0, 138);
          ctx.bezierCurveTo(-42, 136, -46, 92, -29, 76);
          ctx.closePath();
        };
        const shaftG = ctx.createLinearGradient(-36, 0, 36, 0);
        shaftG.addColorStop(0, PAL.hammerBlueMid); shaftG.addColorStop(0.28, PAL.hammerBlueBright);
        shaftG.addColorStop(0.70, PAL.hammerBlueMid); shaftG.addColorStop(1, PAL.hammerBlueDark);
        paint(shaftPath, shaftG, PAL.inkBlue, 5.8);

        ctx.save(); shaftPath(); ctx.clip();
        ctx.fillStyle = PAL.hammerHighlight;
        ctx.beginPath(); ctx.roundRect(-12, -92, 13, 178, 6); ctx.fill();
        ctx.fillStyle = 'rgba(182, 234, 255, 0.72)';
        ctx.beginPath(); ctx.arc(-12, 104, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(18, 62, 148, 0.34)';
        ctx.beginPath(); ctx.ellipse(8, 128, 38, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(shaftPath, null, PAL.inkBlue, 5.8);

        // Blue collar ring where handle meets inflatable barrel
        paint(() => { ctx.beginPath(); ctx.roundRect(-38, -122, 76, 30, 13); }, PAL.hammerBlueBright, PAL.inkBlue, 5.6);
        ctx.fillStyle = 'rgba(170, 228, 255, 0.55)';
        ctx.beginPath(); ctx.roundRect(-22, -115, 32, 8, 4); ctx.fill();
        ctx.restore();

        // --- 5.2 Pillowy Translucent Inflatable Barrel (exact x=84..310, y=268..469!) ---
        ctx.save();
        ctx.translate(198, 366);
        ctx.rotate(-0.52);

        const magicGlow = motion?.hammerMagicGlow ?? 0;
        const magicCol = motion?.hammerMagicColor || '#c792ff';
        if (magicGlow > 0.02) {
          drawHammerMagicAura(138, 96, t, magicGlow, magicCol, anim, 'back');
        }

        const barrelPath = () => {
          ctx.beginPath();
          ctx.moveTo(-90, -82);
          ctx.bezierCurveTo(-30, -96, 30, -96, 90, -82);
          ctx.bezierCurveTo(136, -72, 138, 72, 90, 82);
          ctx.bezierCurveTo(30, 96, -30, 96, -90, 82);
          ctx.bezierCurveTo(-138, 72, -136, -72, -90, -82);
          ctx.closePath();
        };
        const shellG = ctx.createLinearGradient(0, -94, 0, 94);
        shellG.addColorStop(0, '#36a6fa'); shellG.addColorStop(0.45, PAL.hammerBlueBright);
        shellG.addColorStop(0.85, PAL.hammerBlueMid); shellG.addColorStop(1, PAL.hammerBlueDark);
        paint(barrelPath, shellG, PAL.inkBlue, 6.0);

        ctx.save(); barrelPath(); ctx.clip();
        ctx.fillStyle = PAL.hammerBlueDark;
        ctx.beginPath(); ctx.ellipse(-100, 66, 42, 26, 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(100, 66, 42, 26, -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(235, 248, 255, 0.85)';
        ctx.beginPath(); ctx.ellipse(-110, -24, 9, 24, 0.24, 0, Math.PI * 2); ctx.fill();

        const chamberPath = () => {
          ctx.beginPath();
          ctx.moveTo(-78, -82); ctx.quadraticCurveTo(0, -92, 78, -82);
          ctx.quadraticCurveTo(98, 0, 78, 82); ctx.quadraticCurveTo(0, 92, -78, 82);
          ctx.quadraticCurveTo(-98, 0, -78, -82); ctx.closePath();
        };
        const chG = ctx.createLinearGradient(0, -86, 0, 86);
        chG.addColorStop(0, '#eef3fc'); chG.addColorStop(0.42, '#f9faff');
        chG.addColorStop(0.78, '#e3e8f8'); chG.addColorStop(1, '#c9d4f2');
        paint(chamberPath, chG, '#2466c4', 3.8);

        ctx.save(); chamberPath(); ctx.clip();
        // Green & purple inner domes
        ctx.fillStyle = PAL.domeGreen;
        ctx.beginPath(); ctx.ellipse(-38, 68 + beadBob * 0.4, 28, 22, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = PAL.domePurple;
        ctx.beginPath(); ctx.ellipse(34, 68 - beadBob * 0.4, 29, 24, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
        // Floating micro stars
        drawStar5(-10, -56, 9, 4.2, 0.1, '#f46d7a');
        drawStar5(56, -56, 8, 3.8, -0.2, '#f47b88');
        drawStar5(-62, -44, 7.5, 3.4, 0.3, '#82c5fa');
        drawStar5(68, 24, 7.5, 3.4, -0.1, '#f6a844');
        drawStar5(6, 12, 6.5, 3.0, 0.2, '#f46d7a');

        // Cute Red Whale (left)
        ctx.save(); ctx.translate(-38, -2 + beadBob * 0.4); ctx.rotate(0.10); ctx.scale(0.84, 0.84);
        const rw = () => {
          ctx.beginPath();
          ctx.moveTo(-36, -6); ctx.bezierCurveTo(-50, -21, -58, -12, -48, 0);
          ctx.bezierCurveTo(-58, 10, -46, 23, -34, 10); ctx.bezierCurveTo(-21, 29, 23, 29, 37, 8);
          ctx.bezierCurveTo(46, 6, 46, -2, 37, -4); ctx.bezierCurveTo(31, -30, -19, -34, -36, -6);
          ctx.closePath();
        };
        paint(rw, PAL.whaleRed, PAL.whaleRedOutline, 4.4);
        ctx.save(); rw(); ctx.clip();
        ctx.fillStyle = '#fff9f5'; ctx.beginPath(); ctx.ellipse(10, 17, 26, 14, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); paint(rw, null, PAL.whaleRedOutline, 4.4);
        ctx.fillStyle = PAL.whaleRedOutline; ctx.beginPath(); ctx.arc(21, -5, 4.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Cute Blue Whale (right)
        ctx.save(); ctx.translate(40, -8 - beadBob * 0.4); ctx.rotate(0.06); ctx.scale(0.84, 0.84);
        const bw = () => {
          ctx.beginPath();
          ctx.moveTo(36, -6); ctx.bezierCurveTo(48, -23, 60, -14, 48, 0);
          ctx.bezierCurveTo(60, 9, 50, 21, 36, 9); ctx.bezierCurveTo(21, 29, -23, 29, -37, 10);
          ctx.bezierCurveTo(-44, 4, -44, -8, -37, -14); ctx.bezierCurveTo(-21, -34, 25, -30, 36, -6);
          ctx.closePath();
        };
        paint(bw, PAL.whaleBlue, PAL.whaleBlueOutline, 4.4);
        ctx.save(); bw(); ctx.clip();
        ctx.fillStyle = PAL.whaleYellow; ctx.beginPath(); ctx.ellipse(-7, 19, 30, 14, 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); paint(bw, null, PAL.whaleBlueOutline, 4.4);
        ctx.fillStyle = PAL.whaleBlueOutline; ctx.beginPath(); ctx.arc(-19, -5, 4.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (magicGlow > 0.02) {
          const innerGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 98);
          innerGlow.addColorStop(0, '#ffffff');
          innerGlow.addColorStop(0.55, magicCol);
          innerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.save();
          ctx.globalAlpha = 0.48 * magicGlow;
          ctx.fillStyle = innerGlow;
          ctx.fillRect(-104, -94, 208, 188);
          ctx.restore();
        }

        // Glossy top plastic sheen
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-64, -72); ctx.quadraticCurveTo(0, -82, 64, -72); ctx.stroke();
        ctx.restore();
        ctx.restore();
        paint(barrelPath, null, PAL.inkBlue, 6.0);
        if (magicGlow > 0.02) {
          drawHammerMagicAura(138, 96, t, magicGlow, magicCol, anim, 'front');
        }
        ctx.restore();

        if (motion && motion._weaponOnly) { ctx.restore(); return; }
        // --- 5.3 Exact Back-POV Chubby Baby Left Hand & Wrist (1:1 trace of reference!) ---
        // Soft contact shadow cast onto blue hammer shaft where hand grips it
        ctx.save();
        ctx.translate(296, 566); ctx.rotate(-0.50);
        ctx.fillStyle = 'rgba(18, 52, 132, 0.24)';
        ctx.beginPath(); ctx.ellipse(0, -34, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 34, 28, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Single seamless Back-POV forearm + back-of-hand silhouette (NO front-POV finger lines!)
        const lHandBackPOV = () => {
          ctx.beginPath();
          // Emerges smoothly from inside left star sleeve cuff (top forearm)
          ctx.moveTo(372, 558);
          ctx.lineTo(334, 552);
          // Cute plump upper thumb-side wrist arch curving over inner edge of blue shaft
          ctx.bezierCurveTo(330, 534, 314, 522, 300, 528);
          ctx.bezierCurveTo(294, 531, 290, 536, 288, 540);
          // Smooth arched back of hand sweeping over the shaft to outer-left knuckle curves
          ctx.bezierCurveTo(268, 542, 254, 556, 258, 572);
          // Gentle scalloped outer knuckle contour 1 (back-POV silhouette only!)
          ctx.bezierCurveTo(260, 578, 264, 581, 267, 583);
          // Gentle scalloped outer knuckle contour 2
          ctx.bezierCurveTo(263, 594, 270, 604, 278, 608);
          // Gentle scalloped lower knuckle / pinky heel curve
          ctx.bezierCurveTo(282, 619, 302, 624, 320, 616);
          // Soft baby wrist crease indentation & plump lower forearm sweeping back into sleeve!
          ctx.bezierCurveTo(332, 622, 352, 620, 376, 606);
          ctx.closePath();
        };

        const lhG = ctx.createLinearGradient(256, 526, 374, 622);
        lhG.addColorStop(0, PAL.skinLight);
        lhG.addColorStop(0.62, PAL.skinBase);
        lhG.addColorStop(1, PAL.skinShade);
        paint(lHandBackPOV, lhG, PAL.ink, 5.8);

        // Soft Back-POV anatomical shading (clipped cleanly inside silhouette!)
        ctx.save(); lHandBackPOV(); ctx.clip();
        // Warm lower wrist & palm-heel shadow band (matches reference's soft peach shade!)
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath();
        ctx.moveTo(268, 616);
        ctx.bezierCurveTo(296, 614, 318, 606, 336, 604);
        ctx.bezierCurveTo(352, 602, 366, 600, 378, 594);
        ctx.lineTo(382, 628);
        ctx.lineTo(266, 628);
        ctx.closePath();
        ctx.fill();
        // Subtle sleeve-cuff inner shadow on forearm
        ctx.fillStyle = 'rgba(226, 144, 102, 0.28)';
        ctx.beginPath(); ctx.ellipse(374, 584, 14, 34, 0.14, 0, Math.PI * 2); ctx.fill();
        // Delicate warm peach shadow at top thumb-wrist dimple (exact reference detail!)
        ctx.fillStyle = 'rgba(216, 128, 92, 0.58)';
        ctx.beginPath(); ctx.ellipse(330, 553, 10, 5.5, 0.12, 0, Math.PI * 2); ctx.fill();
        // Tiny warm peach shadow notch where thumb meets index ridge over shaft
        ctx.fillStyle = 'rgba(216, 128, 92, 0.45)';
        ctx.beginPath(); ctx.ellipse(294, 540, 7, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();
        // Soft natural highlight across the smooth back of baby's chubby hand
        ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
        ctx.beginPath(); ctx.ellipse(306, 568, 22, 14, -0.22, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(lHandBackPOV, null, PAL.ink, 5.8);

        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // LAYER 6: CHUBBY RIGHT ARM + COMPACT DOUBLE-BARREL FOAM BLASTER
      // -----------------------------------------------------------------------
      function drawBlasterAndRightHand(t: number, motion?: DedotMotion) {
        const anim = state.mode !== 'static' ? 1 : 0;
        const bob = motion ? motion.blasterRot : Math.cos(t * 2.6) * 0.022 * anim;
        const kx = motion ? motion.blasterKickX : 0;
        const ky = motion ? motion.blasterKickY : 0;

        ctx.save();
        ctx.translate(696 + kx, 536 + ky);
        ctx.rotate(bob);
        ctx.translate(-696, -536);

        // Compact Foam Blaster (exact x=661..879, y=401..603!)
        ctx.save();
        ctx.translate(770, 492);
        ctx.rotate(-0.22);
        ctx.scale(0.84, 0.84);

        // Main blue grip & trigger guard
        const gripPath = () => {
          ctx.beginPath();
          ctx.moveTo(-98, -10); ctx.lineTo(18, -10); ctx.lineTo(18, 34); ctx.lineTo(-42, 42);
          ctx.lineTo(-82, 124); ctx.quadraticCurveTo(-108, 134, -126, 118); ctx.lineTo(-92, 26);
          ctx.closePath();
        };
        paint(gripPath, PAL.blasterBlue, PAL.inkBlue, 6.4);

        // Lower smooth glossy orange cylinder (100% consistent with Front Master - NO gerigi!)
        const obG = ctx.createLinearGradient(0, -6, 0, 44);
        obG.addColorStop(0, '#ffba6b'); obG.addColorStop(0.30, PAL.blasterOrangeHi);
        obG.addColorStop(0.72, PAL.blasterOrange); obG.addColorStop(1, PAL.blasterOrangeDark);
        const orangeBarrel = () => { ctx.beginPath(); ctx.roundRect(4, -4, 128, 48, 20); };
        paint(orangeBarrel, obG, PAL.inkOrange, 5.8);
        ctx.save(); orangeBarrel(); ctx.clip();
        // Smooth top glossy highlight bar & clean lower cylinder shade (exact match to Front!)
        ctx.fillStyle = 'rgba(255, 224, 168, 0.48)';
        ctx.fillRect(10, 0, 114, 11);
        ctx.fillStyle = 'rgba(154, 52, 18, 0.24)';
        ctx.fillRect(6, 30, 122, 16);
        ctx.restore();
        paint(orangeBarrel, null, PAL.inkOrange, 5.8);

        // Upper blue receiver
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(-104, -36); ctx.lineTo(116, -42); ctx.lineTo(122, -2); ctx.lineTo(-104, 14);
          ctx.closePath();
        }, PAL.blasterBlue, PAL.inkBlue, 6.2);

        // Crisp white side slide panel
        const slidePath = () => {
          ctx.beginPath();
          ctx.moveTo(-74, -42); ctx.lineTo(36, -48); ctx.lineTo(52, -38);
          ctx.lineTo(106, -40); ctx.lineTo(110, -22); ctx.lineTo(28, -18); ctx.lineTo(12, -8); ctx.lineTo(-76, -8);
          ctx.closePath();
        };
        paint(slidePath, PAL.blasterWhite, PAL.inkBlue, 5.6);
        ctx.save(); slidePath(); ctx.clip();
        ctx.fillStyle = PAL.blasterWhiteShade; ctx.fillRect(-80, -16, 196, 12);
        ctx.restore(); paint(slidePath, null, PAL.inkBlue, 5.6);

        // Top tactical blue rail
        paint(() => { ctx.beginPath(); ctx.roundRect(-84, -58, 124, 14, 5); }, PAL.blasterBlue, PAL.inkBlue, 5.0);

        // Dual orange front muzzles with dark recessed bores
        paint(() => { ctx.beginPath(); ctx.roundRect(96, -56, 36, 48, 16); }, obG, PAL.inkOrange, 5.6);
        paint(() => { ctx.beginPath(); ctx.ellipse(128, -32, 19, 24, 0, 0, Math.PI * 2); }, PAL.blasterOrangeHi, PAL.inkOrange, 5.0);
        paint(() => { ctx.beginPath(); ctx.ellipse(129, -32, 9.5, 13, 0, 0, Math.PI * 2); }, PAL.blasterBore, PAL.inkOrange, 3.2);
        paint(() => { ctx.beginPath(); ctx.ellipse(131, 20, 20, 25, 0, 0, Math.PI * 2); }, PAL.blasterOrangeHi, PAL.inkOrange, 5.0);
        paint(() => { ctx.beginPath(); ctx.ellipse(132, 20, 10, 14, 0, 0, Math.PI * 2); }, PAL.blasterBore, PAL.inkOrange, 3.2);

        // Pre-fire converging energy charge right at barrels before launch
        if (
          motion &&
          motion.blasterCharge &&
          motion.blasterCharge > 0.04 &&
          (!motion.muzzleFlash || motion.muzzleFlash <= 0.02)
        ) {
          const cg = motion.blasterCharge;
          const accent = motion.attackAccent || '#ffcf56';
          ctx.save();
          ctx.translate(142, -6);
          const ringR = 34 * (1.28 - cg * 0.52);
          ctx.globalAlpha = Math.min(0.95, cg * 0.88);
          ctx.save();
          ctx.rotate(t * 7.5);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4.5 + cg * 2.5;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          drawDiamondFlare(0, 0, 28 * cg + 8, 28 * cg + 8, -t * 5, accent, '#fffef2');
          for (let i = 0; i < 4; i++) {
            const a = t * 6.5 + (i * Math.PI) / 2;
            const d = ringR * 0.92;
            drawStar5(Math.cos(a) * d, Math.sin(a) * d, 9 * cg + 3, 4 * cg + 1.5, a, '#fff9d6');
          }
          ctx.restore();
        }

        // Flashy multi-layer comic muzzle blast + shock ring + twin flying foam darts
        if (motion && motion.muzzleFlash > 0.02) {
          const mf = motion.muzzleFlash;
          const accent = motion.attackAccent || '#ffcf56';
          const sc = 0.72 + (1 - mf) * 0.68;
          ctx.save();
          ctx.globalAlpha = Math.min(1, mf * 1.15);
          ctx.translate(154, -6);

          const halo = ctx.createRadialGradient(8, 0, 8, 8, 0, 125 * sc);
          halo.addColorStop(0, 'rgba(255, 254, 240, 0.92)');
          halo.addColorStop(0.45, accent);
          halo.addColorStop(1, 'rgba(255, 207, 86, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(8, 0, 125 * sc, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.scale(sc, sc);
          ctx.rotate(-0.08);
          ctx.beginPath();
          const burstPts: Array<[number, number]> = [
            [116, 0],
            [42, -24],
            [72, -62],
            [16, -34],
            [4, -84],
            [-14, -30],
            [-36, -42],
            [-20, 0],
            [-36, 42],
            [-14, 30],
            [4, 84],
            [16, 34],
            [72, 62],
            [42, 24],
          ];
          burstPts.forEach(([bx, by], idx) => {
            if (idx === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          });
          ctx.closePath();
          ctx.fillStyle = accent;
          ctx.fill();
          ctx.lineJoin = 'miter';
          ctx.miterLimit = 6;
          ctx.lineWidth = 4.5;
          ctx.strokeStyle = '#181026';
          ctx.stroke();

          drawStar5(8, 0, 88, 34, t * 8, '#fde047');
          drawStar5(14, 0, 52, 20, -t * 6, '#ffffff');
          ctx.restore();

          const ringX = 24 + (1 - mf) * 58;
          ctx.strokeStyle = '#181026';
          ctx.lineWidth = 6.5 * mf + 2.5;
          ctx.beginPath();
          ctx.ellipse(ringX, 0, 14 + (1 - mf) * 18, 42 + (1 - mf) * 34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fff9d6';
          ctx.lineWidth = 3.6 * mf + 1.4;
          ctx.stroke();

          ctx.restore();
        }
        const drawDart = (prog: number, yLane: number) => {
          if (prog < 0 || prog > 1) return;
          ctx.save();
          const dx = 152 + prog * 310;
          ctx.globalAlpha = prog < 0.8 ? 1 : (1 - prog) / 0.2;
          ctx.strokeStyle = motion?.attackAccent || 'rgba(255, 224, 102, 0.86)';
          ctx.lineWidth = 7.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(dx - 68, yLane);
          ctx.lineTo(dx - 10, yLane);
          ctx.stroke();
          ctx.strokeStyle = '#fffef2';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(dx - 48, yLane);
          ctx.lineTo(dx - 8, yLane);
          ctx.stroke();
          paint(() => { ctx.beginPath(); ctx.roundRect(dx - 18, yLane - 8, 34, 16, 5); }, '#2563eb', PAL.inkBlue, 3.4);
          paint(() => { ctx.beginPath(); ctx.roundRect(dx + 10, yLane - 9, 14, 18, 6); }, '#f97316', PAL.inkOrange, 3.4);
          ctx.restore();
        };
        if (motion) { drawDart(motion.dart1Prog, -32); drawDart(motion.dart2Prog, 20); }
        ctx.restore();

        if (motion && motion._weaponOnly) { ctx.restore(); return; }
        // --- 6.2 Exact Back-POV Chubby Baby Right Hand & Wrist (1:1 trace of reference!) ---
        // Soft contact shadow cast onto blue blaster grip where hand clasps it
        ctx.save();
        ctx.translate(722, 558); ctx.rotate(0.24);
        ctx.fillStyle = 'rgba(18, 48, 124, 0.24)';
        ctx.beginPath(); ctx.ellipse(-8, 22, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Single seamless Back-POV forearm + smooth back-of-hand silhouette (NO front-POV fingers!)
        const rHandBackPOV = () => {
          ctx.beginPath();
          // Emerges cleanly from inside right star sleeve cuff (top forearm)
          ctx.moveTo(656, 522);
          ctx.lineTo(680, 520);
          // Tiny cute top wrist-to-hand arch curving smoothly over top of hand
          ctx.bezierCurveTo(690, 508, 718, 504, 738, 512);
          // Gentle scalloped outer-right knuckle contour 1 hugging front-back of blaster grip
          ctx.bezierCurveTo(752, 518, 754, 530, 746, 536);
          // Gentle scalloped outer-right knuckle contour 2
          ctx.bezierCurveTo(752, 546, 748, 560, 736, 568);
          // Plump rounded baby lower palm heel
          ctx.bezierCurveTo(724, 578, 704, 580, 690, 572);
          // Soft baby wrist crease curving smoothly back into star sleeve!
          ctx.bezierCurveTo(678, 580, 666, 582, 654, 578);
          ctx.closePath();
        };

        const rhG = ctx.createLinearGradient(654, 506, 752, 582);
        rhG.addColorStop(0, PAL.skinBase);
        rhG.addColorStop(0.42, PAL.skinLight);
        rhG.addColorStop(1, PAL.skinShade);
        paint(rHandBackPOV, rhG, PAL.ink, 5.8);

        // Soft Back-POV anatomical shading (clipped cleanly inside silhouette!)
        ctx.save(); rHandBackPOV(); ctx.clip();
        // Warm peach lower wrist & palm-heel shadow band (matches reference 1:1!)
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath();
        ctx.moveTo(654, 566);
        ctx.bezierCurveTo(674, 566, 690, 562, 708, 564);
        ctx.bezierCurveTo(726, 566, 740, 562, 750, 554);
        ctx.lineTo(756, 586);
        ctx.lineTo(650, 586);
        ctx.closePath();
        ctx.fill();
        // Subtle sleeve-cuff inner shadow on right forearm
        ctx.fillStyle = 'rgba(226, 144, 102, 0.28)';
        ctx.beginPath(); ctx.ellipse(656, 550, 14, 32, -0.14, 0, Math.PI * 2); ctx.fill();
        // Tiny warm peach shadow at top wrist dimple (exact reference detail!)
        ctx.fillStyle = 'rgba(216, 128, 92, 0.56)';
        ctx.beginPath(); ctx.ellipse(684, 521, 9, 4.8, -0.10, 0, Math.PI * 2); ctx.fill();
        // Tiny soft shadow at outer knuckle wave indent
        ctx.fillStyle = 'rgba(216, 128, 92, 0.42)';
        ctx.beginPath(); ctx.ellipse(744, 536, 5, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();
        // Soft natural highlight across the smooth back of baby's chubby hand
        ctx.fillStyle = 'rgba(255, 248, 238, 0.44)';
        ctx.beginPath(); ctx.ellipse(712, 534, 20, 12, 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(rHandBackPOV, null, PAL.ink, 5.8);

        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // LAYER 7: 3/4 REAR HEAD, CHUBBY RIGHT CHEEK, EAR, LAYERED HAIR,
      //          FACETED CARDBOARD HELMET (2 SLOTS + KRAFT TAPE) & RED PLUME
      // -----------------------------------------------------------------------
      function drawRearHeadAndHelmet(t: number, motion?: DedotMotion) {
        const anim = state.mode !== 'static' ? 1 : 0;
        const headBob = motion ? motion.headRot : Math.sin(t * 2.2) * 0.015 * anim;
        const plumeWiggle = motion ? motion.plumeRot : Math.sin(t * 3.0) * 0.028 * anim;

        ctx.save();
        ctx.translate(494, 506 + (motion ? motion.headY : 0));
        ctx.rotate(headBob);
        ctx.translate(-494, -506);

        // --- 7.1 BIG SWEEPING RED FEATHER PLUME (layered flowing strands welded to socket) ---
        ctx.save();
        ctx.translate(454, 184 + (motion && motion.helmetDropY ? motion.helmetDropY * 0.6 : 0));

        const plG = ctx.createLinearGradient(-220, -156, 20, 10);
        plG.addColorStop(0, PAL.plumeBright);
        plG.addColorStop(0.55, PAL.plumeMid);
        plG.addColorStop(1, PAL.plumeDark);

        for (let i = 0; i < OTS_PLUME_STRANDS.length; i++) {
          drawFlowingPlumeStrand(t, anim, -plumeWiggle, -1, plG, OTS_PLUME_STRANDS[i]);
        }
        ctx.restore();

        // --- 7.2 CHUBBY 3/4 RIGHT CHEEK PROFILE (NO eye - true rear OTS angle!) ---
        const cheekPath = () => {
          ctx.beginPath();
          ctx.moveTo(548, 370);
          ctx.bezierCurveTo(618, 366, 656, 408, 650, 456);
          ctx.bezierCurveTo(644, 492, 608, 514, 560, 514);
          ctx.bezierCurveTo(526, 514, 516, 488, 520, 450);
          ctx.closePath();
        };
        const chG = ctx.createRadialGradient(618, 444, 12, 594, 446, 86);
        chG.addColorStop(0, '#ffe8d0'); chG.addColorStop(0.68, PAL.skinBase); chG.addColorStop(1, '#f4bc94');
        paint(cheekPath, chG, PAL.ink, 5.8);

        // Soft warm rosy cheek glow on the chubby baby cheek profile
        ctx.save(); cheekPath(); ctx.clip();
        const blushG = ctx.createRadialGradient(628, 454, 4, 628, 454, 34);
        blushG.addColorStop(0, 'rgba(245, 122, 118, 0.45)');
        blushG.addColorStop(1, 'rgba(245, 122, 118, 0)');
        ctx.fillStyle = blushG;
        ctx.beginPath(); ctx.ellipse(628, 454, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
        // Warm shadow cast under hair tufts
        ctx.fillStyle = PAL.skinShade;
        ctx.beginPath(); ctx.ellipse(588, 396, 46, 22, 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        paint(cheekPath, null, PAL.ink, 5.8);

        // --- 7.3 LUSH LAYERED DARK-BROWN BABY HAIR WITH POINTED TUFTS (exact x=306..689!) ---
        const hairPath = () => {
          ctx.beginPath();
          // Back-left upper tuft peeking under helmet rim
          ctx.moveTo(332, 396);
          ctx.bezierCurveTo(324, 416, 314, 418, 304, 414);
          // Pointed sweeping left-side hair tuft 1
          ctx.bezierCurveTo(306, 444, 326, 462, 346, 464);
          // Pointed sweeping left-side hair tuft 2
          ctx.bezierCurveTo(334, 474, 328, 476, 322, 476);
          ctx.bezierCurveTo(336, 494, 360, 502, 382, 500);
          // Pointed lower-left nape tuft
          ctx.bezierCurveTo(368, 512, 362, 516, 360, 518);
          ctx.bezierCurveTo(392, 530, 428, 526, 456, 516);
          // Center-right nape locks
          ctx.bezierCurveTo(476, 528, 510, 522, 530, 506);
          ctx.bezierCurveTo(554, 512, 582, 500, 594, 478);
          // Swooping right cheek/ear framing hair lock
          ctx.bezierCurveTo(604, 468, 610, 446, 616, 428);
          ctx.bezierCurveTo(626, 434, 636, 422, 642, 404);
          // Right-side pointed outer hair tuft 1 (sweeping right)
          ctx.bezierCurveTo(664, 404, 678, 392, 684, 376);
          ctx.quadraticCurveTo(670, 380, 662, 372);
          // Right-side upper pointed tuft 2 under visor
          ctx.bezierCurveTo(682, 362, 692, 346, 692, 330);
          ctx.quadraticCurveTo(674, 338, 662, 330);
          ctx.lineTo(654, 306);
          ctx.lineTo(548, 302);
          ctx.lineTo(352, 344);
          ctx.closePath();
        };
        paint(hairPath, PAL.hairBase, PAL.hairDark, 6.0);

        // Clipped multi-layered hair locks, deep shadows & warm chestnut shine ribbons!
        ctx.save(); hairPath(); ctx.clip();
        // Lower nape depth shadow
        ctx.fillStyle = PAL.hairDark;
        ctx.beginPath(); ctx.ellipse(470, 514, 146, 36, -0.06, 0, Math.PI * 2); ctx.fill();
        // Cast shadow directly under helmet rim
        ctx.fillStyle = 'rgba(32, 18, 14, 0.42)';
        ctx.beginPath(); ctx.ellipse(486, 372, 188, 32, -0.10, 0, Math.PI * 2); ctx.fill();

        // Warm chestnut highlight arcs across upper-mid hair volume
        ctx.fillStyle = PAL.hairHi;
        ctx.beginPath(); ctx.ellipse(430, 426, 54, 18, 0.24, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(534, 412, 48, 16, -0.22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(638, 362, 30, 12, -0.35, 0, Math.PI * 2); ctx.fill();

        // Crisp layered internal hair lock curve lines (gives lush anime/storybook hair volume!)
        ctx.strokeStyle = PAL.hairDark; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        ctx.beginPath();
        // Left sweeping lock
        ctx.moveTo(386, 388); ctx.bezierCurveTo(388, 434, 410, 464, 444, 474);
        // Center overlapping curls/locks
        ctx.moveTo(466, 378); ctx.bezierCurveTo(462, 414, 448, 438, 426, 446);
        ctx.moveTo(506, 376); ctx.bezierCurveTo(498, 420, 476, 446, 452, 456);
        ctx.moveTo(548, 380); ctx.bezierCurveTo(544, 422, 526, 452, 500, 468);
        // Lower-left tuft divider
        ctx.moveTo(350, 462); ctx.quadraticCurveTo(378, 474, 404, 468);
        // Right temple lock divider
        ctx.moveTo(616, 356); ctx.quadraticCurveTo(638, 376, 662, 376);
        ctx.stroke();
        ctx.restore();
        paint(hairPath, null, PAL.hairDark, 6.0);

        // --- 7.4 CUTE ROUNDED RIGHT BABY EAR nestled in hair at (606, 434)! ---
        paint(() => {
          ctx.beginPath();
          ctx.moveTo(604, 404);
          ctx.bezierCurveTo(582, 404, 576, 438, 594, 458);
          ctx.bezierCurveTo(610, 472, 628, 460, 628, 438);
          ctx.bezierCurveTo(628, 418, 618, 404, 604, 404);
          ctx.closePath();
        }, PAL.skinBase, PAL.ink, 5.4);
        ctx.fillStyle = PAL.skinEarInner;
        ctx.beginPath(); ctx.ellipse(604, 436, 10, 14, -0.10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(596, 424); ctx.quadraticCurveTo(610, 420, 610, 440); ctx.stroke();

        ctx.save();
        if (motion && motion.helmetDropY) ctx.translate(0, motion.helmetDropY * 0.6);
        // --- 7.5 FACETED CARDBOARD KNIGHT HELMET (1:1 Reference: Dome + Fold + 2 Visor Slots + Kraft Tape!) ---
        const helmFull = () => {
          ctx.beginPath();
          // Back-left lower rim
          ctx.moveTo(318, 398);
          // Smooth rounded dome rising to crown
          ctx.bezierCurveTo(306, 320, 326, 224, 416, 182);
          ctx.bezierCurveTo(454, 166, 492, 162, 520, 166);
          // Angled right-front visor top & steep right front edge
          ctx.bezierCurveTo(574, 174, 622, 198, 646, 232);
          ctx.lineTo(676, 294);
          ctx.quadraticCurveTo(680, 304, 670, 312);
          // Lower visor brow sweeping back to cheek-guard tab
          ctx.lineTo(584, 362);
          // Rounded cheek-guard tab with rivet!
          ctx.bezierCurveTo(584, 386, 566, 402, 548, 398);
          ctx.bezierCurveTo(532, 394, 528, 378, 530, 364);
          // Gently arched back helmet lower rim sweeping cleanly back to left!
          ctx.bezierCurveTo(466, 362, 390, 376, 328, 404);
          ctx.quadraticCurveTo(320, 408, 318, 398);
          ctx.closePath();
        };

        const domeG = ctx.createLinearGradient(320, 166, 668, 396);
        domeG.addColorStop(0, PAL.cbLight);
        domeG.addColorStop(0.42, PAL.cbBase);
        domeG.addColorStop(0.78, PAL.cbMid);
        domeG.addColorStop(1, PAL.cbShade);
        paint(helmFull, domeG, PAL.ink, 6.4);

        ctx.save(); helmFull(); ctx.clip();
        // Rich corrugated cardboard ribs across helmet
        drawCardboardTexture(310, 160, 682, 410, 16, -18);

        // Lighter angled right-front visor facet (creates authentic 3D folded cardboard plane!)
        ctx.fillStyle = 'rgba(255, 240, 204, 0.14)';
        ctx.beginPath();
        ctx.moveTo(516, 162); ctx.lineTo(684, 210); ctx.lineTo(684, 320); ctx.lineTo(580, 368);
        ctx.bezierCurveTo(566, 290, 548, 224, 516, 162);
        ctx.closePath();
        ctx.fill();

        // Bright crown bevel highlight along upper-left dome & fold ridge
        ctx.fillStyle = 'rgba(255, 248, 224, 0.56)';
        ctx.beginPath();
        ctx.moveTo(356, 232);
        ctx.bezierCurveTo(400, 184, 466, 168, 514, 174);
        ctx.bezierCurveTo(476, 188, 418, 206, 368, 244);
        ctx.closePath();
        ctx.fill();

        // Warm lower rim shading along back edge
        ctx.fillStyle = 'rgba(150, 82, 30, 0.20)';
        ctx.beginPath(); ctx.ellipse(422, 388, 128, 20, -0.10, 0, Math.PI * 2); ctx.fill();

        // ONE warm kraft-brown rectangular tape patch on back-left dome (exact 1:1 reference!)
        ctx.save();
        ctx.translate(350, 334); ctx.rotate(-0.04);
        paint(() => {
          ctx.beginPath(); ctx.roundRect(-20, -32, 40, 64, 3);
        }, PAL.cbTape, PAL.cbTapeDark, 1.8);
        ctx.restore();

        ctx.restore(); // end helmet clip

        // Crisp outer ink border
        paint(helmFull, null, PAL.ink, 6.4);

        // Cardboard oval crown socket sitting cleanly ON TOP of helmet rim where plume emerges!
        ctx.save();
        ctx.translate(454, 178);
        paint(() => {
          ctx.beginPath(); ctx.ellipse(0, 0, 27, 11, -0.24, 0, Math.PI * 2);
        }, PAL.cbBase, PAL.ink, 5.2);
        ctx.fillStyle = 'rgba(255, 246, 220, 0.55)';
        ctx.beginPath(); ctx.ellipse(-2, -2.5, 14, 4, -0.24, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Crisp vertical cardboard fold crease separating back dome & angled front visor!
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(512, 166);
        ctx.bezierCurveTo(548, 218, 566, 286, 578, 362);
        ctx.stroke();
        // Subtle bright cardboard highlight right beside the fold crease
        ctx.strokeStyle = 'rgba(255, 246, 218, 0.55)'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(522, 172);
        ctx.bezierCurveTo(556, 220, 574, 286, 585, 354);
        ctx.stroke();

        // Small round cardboard rivet on cheek-guard tab at (558, 376)!
        paint(() => {
          ctx.beginPath(); ctx.arc(558, 376, 7.8, 0, Math.PI * 2);
        }, PAL.cbShade, PAL.ink, 3.6);
        ctx.fillStyle = 'rgba(255, 246, 224, 0.55)';
        ctx.beginPath(); ctx.arc(556, 374, 2.2, 0, Math.PI * 2); ctx.fill();

        // --- TWO (2) RECESSED DARK-BROWN RECTANGULAR VISOR SLOTS (exact 1:1 reference!) ---
        [
          { x: 600, y: 270, w: 21, h: 62, rot: -0.34 },
          { x: 636, y: 254, w: 19, h: 58, rot: -0.38 }
        ].forEach((sl) => {
          ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.rot);
          ctx.fillStyle = 'rgba(255, 232, 186, 0.48)';
          ctx.beginPath(); ctx.roundRect(-sl.w / 2 - 2, -sl.h / 2 - 2, sl.w + 4, sl.h + 4, 4); ctx.fill();
          paint(() => {
            ctx.beginPath(); ctx.roundRect(-sl.w / 2, -sl.h / 2, sl.w, sl.h, 3);
          }, PAL.cbSlot, PAL.inkDark, 3.0);
          ctx.restore();
        });

        ctx.restore(); // end helmet slip
        ctx.restore(); // end head + helmet
      }

      // Reusable 120-detail Rear Baby Leg Shading Painter (matches OTS Idle legs 1:1!)
      function paintDetailedRearLeg(pathFn: () => void, gx0: number, gy0: number, gx1: number, gy1: number, diaperShade: number[] | null, kneeCrease: number[] | null, hiSpec: number[] | null, toeMarks: number[][] | null) {
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, PAL.skinLight);
        g.addColorStop(0.56, PAL.skinBase);
        g.addColorStop(1, '#f4bc94');
        paint(pathFn, g, PAL.ink, 6.0);

        ctx.save(); pathFn(); ctx.clip();
        if (diaperShade) {
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath();
          ctx.ellipse(diaperShade[0], diaperShade[1], diaperShade[2], diaperShade[3], diaperShade[4], 0, Math.PI * 2);
          ctx.fill();
        }
        if (hiSpec) {
          ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
          ctx.beginPath();
          ctx.ellipse(hiSpec[0], hiSpec[1], hiSpec[2], hiSpec[3], hiSpec[4], 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        paint(pathFn, null, PAL.ink, 6.0);

        if (kneeCrease) {
          ctx.strokeStyle = PAL.skinDeep; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(kneeCrease[0], kneeCrease[1]);
          ctx.quadraticCurveTo(kneeCrease[2], kneeCrease[3], kneeCrease[4], kneeCrease[5]);
          ctx.stroke();
        }
        if (toeMarks && toeMarks.length) {
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
          ctx.beginPath();
          toeMarks.forEach(([x1, y1, x2, y2]) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); });
          ctx.stroke();
        }
      }

      // Individual Rear Sleeves + 3D Cuff Overlays so each rotates SEAMLESSLY with its own arm!
      function drawRearLeftSleeveOnly() {
        // Subtle 3D inner-cuff depth shadow where left forearm emerges
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.20)';
        ctx.beginPath(); ctx.ellipse(358, 592, 10, 26, -0.18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const lSl = () => {
          ctx.beginPath();
          ctx.moveTo(438, 530);
          ctx.lineTo(428, 532);
          ctx.bezierCurveTo(396, 538, 370, 548, 356, 566);
          ctx.bezierCurveTo(348, 592, 356, 622, 376, 632);
          ctx.bezierCurveTo(394, 638, 412, 628, 424, 614);
          ctx.quadraticCurveTo(448, 572, 438, 530);
          ctx.closePath();
        };
        paint(lSl, PAL.sleeveWhite, PAL.ink, 5.8);
        ctx.save(); lSl(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(390, 624, 42, 16, 0.16, 0, Math.PI * 2); ctx.fill();
        drawStar5(380, 568, 19, 8.8, -0.22, PAL.starBlue);
        drawStar5(366, 608, 16, 7.6, 0.25, PAL.starBlue);
        drawStar5(414, 586, 18, 8.4, 0.12, PAL.starBlue);
        ctx.restore();
        paint(lSl, null, PAL.ink, 5.8);
      }

      function drawRearRightSleeveOnly() {
        // Subtle 3D inner-cuff depth shadow where right forearm emerges
        ctx.save();
        ctx.fillStyle = 'rgba(54, 42, 68, 0.20)';
        ctx.beginPath(); ctx.ellipse(676, 554, 10, 28, 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const rSl = () => {
          ctx.beginPath();
          ctx.moveTo(568, 517);
          ctx.lineTo(584, 512);
          ctx.bezierCurveTo(616, 502, 650, 504, 672, 520);
          ctx.bezierCurveTo(688, 544, 686, 578, 668, 594);
          ctx.bezierCurveTo(648, 604, 616, 602, 596, 590);
          ctx.quadraticCurveTo(568, 554, 568, 517);
          ctx.closePath();
        };
        paint(rSl, PAL.sleeveWhite, PAL.ink, 5.8);
        ctx.save(); rSl(); ctx.clip();
        ctx.fillStyle = PAL.sleeveShade;
        ctx.beginPath(); ctx.ellipse(638, 590, 48, 16, -0.14, 0, Math.PI * 2); ctx.fill();
        drawStar5(646, 542, 22, 10.0, 0.14, PAL.starBlue);
        drawStar5(602, 566, 20, 9.2, -0.22, PAL.starBlue);
        drawStar5(672, 576, 16, 7.6, 0.30, PAL.starBlue);
        ctx.restore();
        paint(rSl, null, PAL.ink, 5.8);
      }

      // Dedicated 1:1 Reference-Measured Organic Bezier Rear Legs per OTS State!
      function drawRearLegsForMode(mode?: string) {
        if (mode === 'attack') {
          // 1:1 Back Sheet Col 2 - Stretched back-left leg + bent forward-right lunge leg!
          const lLunge = () => {
            ctx.beginPath();
            ctx.moveTo(418, 750);
            ctx.bezierCurveTo(372, 796, 330, 846, 286, 894);
            ctx.bezierCurveTo(266, 912, 260, 934, 278, 946);
            ctx.bezierCurveTo(298, 956, 354, 954, 374, 942);
            ctx.bezierCurveTo(390, 932, 396, 912, 398, 896);
            ctx.bezierCurveTo(432, 866, 466, 830, 498, 788);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            lLunge, 274, 750, 492, 952,
            [442, 774, 74, 28, 0.34],
            [362, 850, 380, 860, 396, 862],
            [338, 842, 16, 24, 0.45],
            [[292, 936, 288, 946], [308, 940, 305, 949]]
          );

          const rLunge = () => {
            ctx.beginPath();
            ctx.moveTo(558, 790);
            ctx.bezierCurveTo(604, 820, 640, 846, 650, 892);
            ctx.bezierCurveTo(636, 912, 628, 932, 642, 948);
            ctx.bezierCurveTo(658, 958, 718, 958, 740, 948);
            ctx.bezierCurveTo(754, 938, 748, 918, 726, 906);
            ctx.bezierCurveTo(732, 868, 734, 836, 720, 808);
            ctx.bezierCurveTo(700, 774, 676, 754, 652, 746);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            rLunge, 558, 746, 748, 956,
            [616, 774, 74, 28, -0.30],
            [642, 852, 662, 848, 678, 838],
            [700, 868, 14, 22, 0.08],
            [[728, 940, 732, 950], [714, 943, 717, 952]]
          );
          return;
        }

        if (mode === 'block') {
          const lBlock = () => {
            ctx.beginPath();
            ctx.moveTo(408, 748);
            ctx.bezierCurveTo(358, 782, 330, 822, 338, 874);
            ctx.bezierCurveTo(318, 894, 308, 918, 326, 928);
            ctx.bezierCurveTo(348, 938, 404, 938, 424, 926);
            ctx.bezierCurveTo(440, 916, 440, 894, 434, 878);
            ctx.bezierCurveTo(456, 852, 476, 824, 498, 788);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            lBlock, 316, 748, 494, 936,
            [438, 772, 74, 28, 0.28],
            [374, 842, 390, 852, 406, 852],
            [356, 860, 14, 20, -0.15],
            [[336, 920, 332, 930], [352, 922, 349, 932]]
          );

          const rBlock = () => {
            ctx.beginPath();
            ctx.moveTo(548, 788);
            ctx.bezierCurveTo(570, 824, 592, 852, 614, 878);
            ctx.bezierCurveTo(608, 894, 608, 916, 624, 926);
            ctx.bezierCurveTo(646, 938, 704, 938, 726, 928);
            ctx.bezierCurveTo(744, 918, 734, 894, 714, 874);
            ctx.bezierCurveTo(722, 822, 692, 782, 642, 748);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            rBlock, 550, 748, 738, 936,
            [610, 772, 74, 28, -0.28],
            [642, 852, 658, 852, 674, 842],
            [694, 860, 14, 20, 0.15],
            [[714, 920, 718, 930], [698, 922, 701, 932]]
          );
          return;
        }

        if (mode === 'hurt') {
          // 1:1 Compact Trace of image_fbf15c.png - tucked strictly BELOW rear diaper ruffle, cute baby scale!
          drawRearLeftLeg();
          const rKick = () => {
            ctx.beginPath();
            // Anchored cleanly inside lower-right rear diaper opening (y=758..812 - ZERO poke above diaper!)
            ctx.moveTo(570, 802);
            ctx.quadraticCurveTo(598, 820, 618, 822);
            ctx.bezierCurveTo(626, 836, 640, 848, 656, 852);
            // Cute compact rounded baby heel
            ctx.bezierCurveTo(666, 868, 690, 870, 708, 852);
            // Smooth outer sole curving up-right to compact baby toes
            ctx.bezierCurveTo(726, 834, 742, 812, 742, 792);
            // 5 TINY COMPACT ROUNDED BABY TOES along upper-right arch
            ctx.bezierCurveTo(744, 782, 740, 774, 733, 772);
            ctx.bezierCurveTo(731, 764, 723, 760, 716, 764);
            ctx.bezierCurveTo(711, 757, 702, 756, 696, 762);
            ctx.bezierCurveTo(689, 754, 676, 758, 668, 772);
            // Cute shallow V-notch between big toe & plump baby knee/thigh
            ctx.quadraticCurveTo(663, 780, 660, 780);
            // Smooth upper thigh sloping cleanly BACK into diaper BELOW the ruffle (y=758!)
            ctx.bezierCurveTo(644, 758, 620, 750, 594, 756);
            ctx.bezierCurveTo(576, 764, 568, 782, 570, 802);
            ctx.closePath();
          };
          const gk = ctx.createLinearGradient(738, 758, 576, 866);
          gk.addColorStop(0, PAL.skinLight);
          gk.addColorStop(0.60, PAL.skinBase);
          gk.addColorStop(1, '#f4bc94');
          paint(rKick, gk, PAL.ink, 5.8);

          ctx.save(); rKick(); ctx.clip();
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath();
          ctx.moveTo(744, 790);
          ctx.bezierCurveTo(724, 796, 702, 814, 694, 836);
          ctx.bezierCurveTo(686, 852, 674, 864, 656, 864);
          ctx.lineTo(690, 876);
          ctx.lineTo(750, 830);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = PAL.skinShade;
          ctx.beginPath(); ctx.ellipse(588, 786, 26, 42, 0.28, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
          ctx.beginPath(); ctx.ellipse(674, 812, 24, 16, 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          paint(rKick, null, PAL.ink, 5.8);

          ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(696, 765); ctx.lineTo(692, 773);
          ctx.moveTo(715, 767); ctx.lineTo(709, 775);
          ctx.moveTo(730, 775); ctx.lineTo(724, 782);
          ctx.moveTo(660, 780); ctx.lineTo(652, 788);
          ctx.stroke();
          return;
        }

        if (false && mode === 'victory') {
          const lJump = () => {
            ctx.beginPath();
            ctx.moveTo(408, 752);
            ctx.bezierCurveTo(368, 796, 358, 842, 388, 878);
            ctx.bezierCurveTo(404, 898, 424, 922, 446, 922);
            ctx.bezierCurveTo(466, 922, 478, 900, 470, 878);
            ctx.bezierCurveTo(464, 860, 456, 844, 464, 826);
            ctx.bezierCurveTo(480, 814, 496, 800, 502, 784);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            lJump, 366, 752, 500, 922,
            [438, 772, 68, 26, 0.28],
            [406, 838, 422, 848, 436, 848],
            [396, 862, 12, 18, -0.25],
            [[434, 908, 432, 918], [448, 910, 448, 920]]
          );

          const rJump = () => {
            ctx.beginPath();
            ctx.moveTo(552, 784);
            ctx.bezierCurveTo(560, 800, 576, 814, 592, 826);
            ctx.bezierCurveTo(600, 844, 592, 860, 586, 878);
            ctx.bezierCurveTo(578, 900, 590, 922, 610, 922);
            ctx.bezierCurveTo(632, 922, 654, 898, 670, 878);
            ctx.bezierCurveTo(700, 842, 690, 796, 648, 752);
            ctx.closePath();
          };
          paintDetailedRearLeg(
            rJump, 554, 752, 692, 922,
            [616, 772, 68, 26, -0.28],
            [620, 848, 634, 848, 650, 838],
            [662, 862, 12, 18, 0.25],
            [[622, 908, 624, 918], [608, 910, 608, 920]]
          );
          return;
        }

        // Default (idle & cast)
        drawRearLeftLeg();
        drawRearRightLeg();
      }

      // 1:1 Exact Trace of image_fc56b7.png & image_fc56d3.png Seated Baby Feet + Undone Limp Arms!
      function drawSeatedKOBodyOTS() {
        const lFoot = () => {
          ctx.beginPath();
          ctx.moveTo(494, 804);
          ctx.quadraticCurveTo(448, 826, 410, 842);
          ctx.quadraticCurveTo(404, 844, 396, 846);
          ctx.bezierCurveTo(374, 872, 340, 874, 318, 852);
          ctx.bezierCurveTo(290, 828, 272, 796, 270, 768);
          ctx.bezierCurveTo(266, 754, 272, 742, 282, 740);
          ctx.bezierCurveTo(284, 730, 294, 724, 302, 728);
          ctx.bezierCurveTo(306, 718, 318, 716, 326, 724);
          ctx.bezierCurveTo(334, 714, 352, 718, 362, 736);
          ctx.quadraticCurveTo(368, 748, 374, 750);
          ctx.bezierCurveTo(400, 734, 444, 742, 480, 774);
          ctx.bezierCurveTo(496, 788, 500, 796, 494, 804);
          ctx.closePath();
        };
        paintDetailedRearLeg(lFoot, 274, 720, 464, 872, [452, 818, 28, 56, 0.14], null, [356, 804, 30, 22, -0.35], null);
        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(326, 728); ctx.lineTo(332, 738);
        ctx.moveTo(302, 732); ctx.lineTo(310, 742);
        ctx.moveTo(284, 744); ctx.lineTo(292, 752);
        ctx.moveTo(374, 750); ctx.lineTo(382, 760);
        ctx.stroke();

        const rFoot = () => {
          ctx.beginPath();
          ctx.moveTo(546, 804);
          ctx.quadraticCurveTo(592, 826, 630, 842);
          ctx.quadraticCurveTo(636, 844, 644, 846);
          ctx.bezierCurveTo(666, 872, 700, 874, 722, 852);
          ctx.bezierCurveTo(750, 828, 768, 796, 770, 768);
          ctx.bezierCurveTo(774, 754, 768, 742, 758, 740);
          ctx.bezierCurveTo(756, 730, 746, 724, 738, 728);
          ctx.bezierCurveTo(734, 718, 722, 716, 714, 724);
          ctx.bezierCurveTo(706, 714, 688, 718, 678, 736);
          ctx.quadraticCurveTo(672, 748, 666, 750);
          ctx.bezierCurveTo(640, 734, 596, 742, 560, 774);
          ctx.bezierCurveTo(544, 788, 540, 796, 546, 804);
          ctx.closePath();
        };
        paintDetailedRearLeg(rFoot, 766, 720, 576, 872, [588, 818, 28, 56, -0.14], null, [684, 804, 30, 22, 0.35], null);
        ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(714, 728); ctx.lineTo(708, 738);
        ctx.moveTo(738, 732); ctx.lineTo(730, 742);
        ctx.moveTo(756, 744); ctx.lineTo(748, 752);
        ctx.moveTo(666, 750); ctx.lineTo(658, 760);
        ctx.stroke();
      }

      // Undone arms: clean chubby tucked baby arms seen from behind!
      function drawLimpKOArmsOTS() {
        const lArm = () => {
          ctx.beginPath();
          ctx.moveTo(372, 600);
          ctx.bezierCurveTo(358, 636, 356, 674, 370, 706);
          ctx.bezierCurveTo(378, 722, 398, 722, 408, 706);
          ctx.bezierCurveTo(416, 688, 412, 646, 416, 610);
          ctx.closePath();
        };
        const rArm = () => {
          ctx.beginPath();
          ctx.moveTo(656, 582);
          ctx.bezierCurveTo(672, 620, 676, 662, 662, 696);
          ctx.bezierCurveTo(654, 712, 634, 714, 624, 698);
          ctx.bezierCurveTo(616, 680, 622, 636, 616, 594);
          ctx.closePath();
        };
        paintDetailedRearLeg(lArm, 358, 600, 416, 722, [392, 618, 24, 14, 0.1], null, [378, 666, 10, 20, 0.1], null);
        paintDetailedRearLeg(rArm, 616, 582, 674, 714, [640, 600, 24, 14, -0.1], null, [652, 654, 10, 20, -0.1], null);
      }

      function drawDroppedWeaponsFloorOTS(t: number, motion: DedotMotion) {
        ctx.save();
        ctx.translate(186, 816);
        ctx.rotate(-1.34);
        ctx.scale(0.78, 0.78);
        ctx.translate(-232, -452);
        drawHammerAndLeftHand(t, { ...motion, hammerRot: 0, hammerY: 0, _weaponOnly: true });
        ctx.restore();

        ctx.save();
        ctx.translate(818, 808);
        ctx.rotate(0.42);
        ctx.scale(0.76, 0.76);
        ctx.translate(-770, -492);
        drawBlasterAndRightHand(t, { ...motion, blasterRot: 0, blasterKickX: 0, blasterKickY: 0, _weaponOnly: true });
        ctx.restore();
      }

      return {
        render(t: number, motion: DedotMotion) {
          const m = motion;
          if (m.isSeatedKO) {
            drawDroppedWeaponsFloorOTS(t, m);
            drawSeatedKOBodyOTS();
            drawRearDiaper();
            drawLimpKOArmsOTS();
            drawRearSleeves();
            drawCardboardBackArmor();
            drawRearHeadAndHelmet(t, m);
            return;
          }

          if (m.mode === 'victory') {
            ctx.save();
            ctx.translate(436 + (m.lLegX || 0), 782 + (m.lLegY || 0));
            ctx.rotate(m.lLegRot || 0);
            ctx.translate(-436, -782);
            drawRearLeftLeg();
            ctx.restore();
            ctx.save();
            ctx.translate(604 + (m.rLegX || 0), 782 + (m.rLegY || 0));
            ctx.rotate(m.rLegRot || 0);
            ctx.translate(-604, -782);
            drawRearRightLeg();
            ctx.restore();
          } else {
            drawRearLegsForMode(m.mode);
          }
          drawRearDiaper();

          // Shoulder-locked seamless Left Sleeve + Arm + Hammer group (pivot 412, 576)
          ctx.save();
          ctx.translate(412 + (m.lArmX || 0), 576 + (m.lArmY || 0));
          ctx.rotate(m.lArmRot || 0);
          ctx.translate(-412, -576);
          drawHammerAndLeftHand(t, m);
          drawRearLeftSleeveOnly();
          ctx.restore();

          // Shoulder-locked seamless Right Sleeve + Arm + Blaster group (pivot 602, 550)
          ctx.save();
          ctx.translate(602 + (m.rArmX || 0), 550 + (m.rArmY || 0));
          ctx.rotate(m.rArmRot || 0);
          ctx.translate(-602, -550);
          drawBlasterAndRightHand(t, m);
          drawRearRightSleeveOnly();
          ctx.restore();

          drawCardboardBackArmor();
          drawRearHeadAndHelmet(t, m);
        }
      };
    })();

    

function drawCombatGroundShadow(sc: number, isFront: boolean, spotlight: number): void {
  const cx = isFront ? 534 : 516;
  const rx = 310;
  ctx.save();
  ctx.translate(cx, 956);
  ctx.scale(sc, sc);
  ctx.translate(-cx, -956);

  // Sorotan emas hangat di lantai panggung saat Dedot merayakan kemenangan di tengah
  if (spotlight > 0.02) {
    const sg = ctx.createRadialGradient(cx, 956, 40, cx, 956, 400);
    sg.addColorStop(0, `rgba(255, 226, 128, ${(0.54 * spotlight).toFixed(2)})`);
    sg.addColorStop(0.55, `rgba(255, 200, 84, ${(0.24 * spotlight).toFixed(2)})`);
    sg.addColorStop(1, 'rgba(255, 200, 84, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, 956, 400, 76, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const g = ctx.createRadialGradient(cx, 956, 34, cx, 956, rx);
  g.addColorStop(0, 'rgba(14, 8, 28, 0.54)');
  g.addColorStop(0.65, 'rgba(14, 8, 28, 0.28)');
  g.addColorStop(1, 'rgba(14, 8, 28, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, 956, rx, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLocalVictoryConfetti(t: number, alpha: number): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < CONFETTI.length; i++) {
    const c = CONFETTI[i];
    const y = ((c.yOffset + t * c.speed) % 1020) - 60;
    const x = c.x + Math.sin(t * c.swayFreq + c.yOffset) * c.swayAmp;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * c.rotSpeed + c.yOffset);
    if (c.isStar) {
      drawStar5(0, 0, 13, 5.8, 0, c.color);
    } else {
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawDiamondFlare(cx: number, cy: number, rx: number, ry: number, rot: number, fill: string, core = '#ffffff'): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.quadraticCurveTo(rx * 0.16, -ry * 0.16, rx, 0);
  ctx.quadraticCurveTo(rx * 0.16, ry * 0.16, 0, ry);
  ctx.quadraticCurveTo(-rx * 0.16, ry * 0.16, -rx, 0);
  ctx.quadraticCurveTo(-rx * 0.16, -ry * 0.16, 0, -ry);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(0, -ry * 0.52);
  ctx.quadraticCurveTo(rx * 0.09, -ry * 0.09, rx * 0.52, 0);
  ctx.quadraticCurveTo(rx * 0.09, ry * 0.09, 0, ry * 0.52);
  ctx.quadraticCurveTo(-rx * 0.09, ry * 0.09, -rx * 0.52, 0);
  ctx.quadraticCurveTo(-rx * 0.09, -ry * 0.09, 0, -ry * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPerspectiveAstrolabeSeal(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  t: number,
  primary: string,
  secondary: string,
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));

  // Cahaya dasar lingkaran sihir astrolab
  const bg = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.12);
  bg.addColorStop(0, secondary);
  bg.addColorStop(0.55, primary);
  bg.addColorStop(1, 'rgba(255, 207, 86, 0)');
  ctx.save();
  ctx.globalAlpha = alpha * 0.36;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cincin kuningan luar berputar searah jarum jam dengan 24 takik derajat
  ctx.save();
  ctx.rotate(t * 0.55);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fff8dc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.87, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = primary;
  ctx.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    const len = i % 3 === 0 ? 0.13 : 0.07;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rx * (1 - len), Math.sin(a) * rx * (1 - len));
    ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * rx);
    ctx.stroke();
  }
  ctx.restore();

  // Bintang oktagram (2 persegi berlawanan) berputar berlawanan arah
  ctx.save();
  ctx.rotate(-t * 0.72);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 7.5;
  for (let sq = 0; sq < 2; sq++) {
    ctx.save();
    ctx.rotate((sq * Math.PI) / 4);
    const s = rx * 0.62;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
  }
  // 8 permata kardinal di tepi cincin dalam
  ctx.fillStyle = '#fff9df';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rx * 0.87, Math.sin(a) * rx * 0.87, i % 2 === 0 ? 11 : 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function drawHelicalSilkRibbon(
  cx: number,
  baseY: number,
  height: number,
  radius: number,
  phase: number,
  t: number,
  colorOuter: string,
  colorCore: string,
  frontHalf: boolean,
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  const steps = 42;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps;
    const u1 = (i + 1) / steps;
    const midU = (u0 + u1) * 0.5;
    const ang0 = phase + u0 * Math.PI * 3.1 - t * 3.4;
    const ang1 = phase + u1 * Math.PI * 3.1 - t * 3.4;
    const depth = Math.sin((ang0 + ang1) * 0.5);
    if (frontHalf ? depth < 0 : depth >= 0) continue;

    const r0 = radius * (1.06 - u0 * 0.36);
    const r1 = radius * (1.06 - u1 * 0.36);
    const x0 = cx + Math.cos(ang0) * r0;
    const y0 = baseY - u0 * height + Math.sin(ang0) * 38;
    const x1 = cx + Math.cos(ang1) * r1;
    const y1 = baseY - u1 * height + Math.sin(ang1) * 38;

    const taper = Math.sin(midU * Math.PI);
    const segAlpha = alpha * taper * (frontHalf ? 0.92 : 0.44);
    const w = (frontHalf ? 18 : 13) * taper + 3;

    ctx.globalAlpha = segAlpha;
    ctx.strokeStyle = colorOuter;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.globalAlpha = segAlpha * 0.9;
    ctx.strokeStyle = colorCore;
    ctx.lineWidth = w * 0.44;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverchargeBackLayer(t: number): void {
  const pulse = 0.88 + Math.sin(t * 4.4) * 0.12;
  // 1. Segel Lantai Astrolab Emas-Ametis Berputar
  drawPerspectiveAstrolabeSeal(520, 956, 405, 92, t, '#ffcf56', '#c792ff', 0.9 * pulse);

  // 2. Tirai Pilar Cahaya Katedral di Belakang Dedot
  ctx.save();
  const beams = [
    { x: 356, w: 92, h: 780, col: 'rgba(199, 146, 255, 0.22)', ph: 0.4 },
    { x: 520, w: 230, h: 920, col: 'rgba(255, 212, 102, 0.26)', ph: 1.5 },
    { x: 688, w: 96, h: 760, col: 'rgba(199, 146, 255, 0.22)', ph: 2.7 },
  ];
  for (const b of beams) {
    const sway = Math.sin(t * 2.1 + b.ph) * 18;
    const bh = b.h * (0.9 + Math.sin(t * 3.1 + b.ph) * 0.1);
    const g = ctx.createLinearGradient(b.x, 956, b.x, 956 - bh);
    g.addColorStop(0, b.col);
    g.addColorStop(0.55, b.col);
    g.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w * 0.56, 956);
    ctx.lineTo(b.x + b.w * 0.56, 956);
    ctx.lineTo(b.x + b.w * 0.24 + sway, 956 - bh);
    ctx.lineTo(b.x - b.w * 0.24 + sway, 956 - bh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Paruh Belakang Pita Sutra Energi Heliks 3D
  drawHelicalSilkRibbon(520, 930, 740, 340, 0, t, '#a86bff', '#ffe89e', false, 0.85);
  drawHelicalSilkRibbon(520, 930, 740, 340, Math.PI, t, '#ffbf3f', '#fff8d6', false, 0.85);
}

function drawOverchargeFrontLayer(
  t: number,
  showingFront: boolean,
  showBlasterGlow = true,
): void {
  // 1. Paruh Depan Pita Sutra Energi Heliks 3D melingkari tubuh Dedot
  drawHelicalSilkRibbon(520, 930, 740, 340, 0, t, '#b67bff', '#fff6cf', true, 0.92);
  drawHelicalSilkRibbon(520, 930, 740, 340, Math.PI, t, '#ffcf56', '#ffffff', true, 0.92);

  // 2. Partikel Berlian Starfire & Kilat 4-Sudut melayang naik elegan
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const cycle = (t * (0.42 + (i % 4) * 0.08) + i * 0.19) % 1;
    const sx = 240 + ((i * 157) % 560) + Math.sin(t * 2.6 + i * 1.4) * 34;
    const sy = 935 - cycle * 810;
    const fade = Math.sin(cycle * Math.PI);
    ctx.globalAlpha = fade * 0.94;
    const sz = 14 + (i % 3) * 7;
    drawDiamondFlare(
      sx,
      sy,
      sz,
      sz * 1.55,
      (i % 2 === 0 ? 1 : -1) * t * 1.2,
      i % 2 === 0 ? '#ffcf56' : '#c994ff',
      '#ffffff',
    );
  }
  ctx.restore();

  // 3. Kilatan Supercharge 2x tepat di moncong Blaster Busa saat tampak belakang (bukan saat cast palu SIHIR)
  if (!showingFront && showBlasterGlow) {
    const mx = 846;
    const my = 486;
    const pulse = 0.82 + Math.sin(t * 9.5) * 0.18;
    ctx.save();
    const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 88 * pulse);
    glow.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
    glow.addColorStop(0.42, 'rgba(255, 207, 86, 0.56)');
    glow.addColorStop(1, 'rgba(182, 118, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 88 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(mx, my);
    ctx.rotate(t * 3.8);
    ctx.strokeStyle = '#ffdf78';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawDiamondFlare(mx, my, 52 * pulse, 52 * pulse, t * 2.2, '#ffcf56', '#ffffff');
    drawDiamondFlare(mx - 22, my - 26, 22, 22, -t * 3.1, '#d2a2ff', '#ffffff');
  }
}

function drawShieldBackLayer(t: number): void {
  // Segel Lantai Integrasi Riemann (Turquoise & Kuningan)
  drawPerspectiveAstrolabeSeal(524, 956, 378, 84, -t * 0.8, '#4be8c8', '#ffcf56', 0.82);

  // Kubah Belakang Kristal Lembut
  ctx.save();
  const r = 458 + Math.sin(t * 3.8) * 7;
  const g = ctx.createRadialGradient(526, 540, 140, 526, 540, r);
  g.addColorStop(0, 'rgba(75, 232, 200, 0.02)');
  g.addColorStop(0.75, 'rgba(72, 198, 255, 0.13)');
  g.addColorStop(1, 'rgba(130, 245, 228, 0.34)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(526, 540, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShieldFrontLayer(t: number): void {
  const cx = 532;
  const cy = 536;
  const r = 462 + Math.sin(t * 4.2) * 8;

  ctx.save();
  // 1. Cangkang Kaca Kristal Iridescent dengan faset heksagonal & sapuan kilap diagonal
  const domePath = () => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.94, Math.PI * 0.30);
    ctx.quadraticCurveTo(cx + 120, cy + 280, cx - r * 0.94, cy - 86);
    ctx.closePath();
  };

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Sapuan kilap kaca diagonal setiap 2.6 detik
  const sweepCycle = (t * 0.38) % 1;
  const sweepX = cx - 640 + sweepCycle * 1280;
  ctx.save();
  ctx.translate(sweepX, cy);
  ctx.rotate(-0.48);
  const sheenG = ctx.createLinearGradient(-90, 0, 90, 0);
  sheenG.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheenG.addColorStop(0.5, 'rgba(218, 252, 255, 0.24)');
  sheenG.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheenG;
  ctx.fillRect(-90, -560, 180, 1120);
  ctx.restore();

  // Faset sarang lebah heksagonal lembut di tepi atas-kanan kubah
  ctx.strokeStyle = 'rgba(176, 252, 245, 0.36)';
  ctx.lineWidth = 3.4;
  const hexR = 64;
  const hexCenters = [
    [cx + 225, cy - 265],
    [cx + 325, cy - 175],
    [cx + 365, cy - 55],
    [cx + 295, cy + 55],
    [cx + 115, cy - 335],
    [cx - 10, cy - 355],
  ];
  for (const [hx, hy] of hexCenters) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6;
      const px = hx + Math.cos(a) * hexR;
      const py = hy + Math.sin(a) * hexR;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // Lengkungan tepi kristal + pita kuningan ganda
  const rimG = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rimG.addColorStop(0, 'rgba(255, 232, 138, 0.92)');
  rimG.addColorStop(0.45, 'rgba(82, 238, 212, 0.94)');
  rimG.addColorStop(1, 'rgba(92, 184, 255, 0.88)');
  ctx.strokeStyle = rimG;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.90, Math.PI * 0.24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 14, -Math.PI * 0.84, Math.PI * 0.16);
  ctx.stroke();

  // 2. Tiga Lencana Kristal Perisai Mengorbit 3D di Sekeliling Kubah
  for (let i = 0; i < 3; i++) {
    const a = t * 1.65 + (i * Math.PI * 2) / 3;
    const ox = cx + Math.cos(a) * (r * 0.94);
    const oy = cy + Math.sin(a) * 140 - 40;
    if (Math.sin(a) < -0.15) continue;
    const sc = 0.76 + (Math.sin(a) + 1) * 0.24;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#52f0d4';
    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(22, -6);
    ctx.lineTo(0, 32);
    ctx.lineTo(-22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawDiamondFlare(0, -4, 24, 24, t * 2, '#ffdf78', '#ffffff');
    ctx.restore();
  }

  void domePath;
  ctx.restore();
}

function drawSafeShieldAuraPulse(t: number, prog: number, anim: number): void {
  const p = Math.max(0, Math.min(1, prog));
  const fade =
    p < 0.18
      ? p / 0.18
      : Math.max(0, Math.sin(((p - 0.18) / 0.82) * Math.PI * 0.5 + Math.PI * 0.5));
  const expand = 1 - Math.pow(1 - p, 2);
  const cx = 532;
  const cy = 548;

  ctx.save();
  // Denyut cincin perlindungan hangat turquoise-emas di sekitar Dedot
  ctx.globalAlpha = fade * 0.82;
  ctx.strokeStyle = '#6cf7de';
  ctx.lineWidth = Math.max(3, 12 * (1 - p * 0.45));
  ctx.beginPath();
  ctx.ellipse(cx, cy, 320 + expand * 115, 360 + expand * 95, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = fade * 0.72;
  ctx.strokeStyle = '#ffe585';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 292 + expand * 92, 336 + expand * 78, anim ? t * 0.55 : 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kilau bintang lembut mengelilingi Dedot saat merasa aman & kuat
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.92 + (i / 7) * Math.PI * 1.84 + (anim ? t * 0.85 : 0);
    const rx = 250 + expand * 90 + (i % 2) * 38;
    const sy = cy - expand * 88 + Math.sin(a) * 195;
    const sx = cx + Math.cos(a) * rx;
    const col = i % 2 === 0 ? '#8cfce8' : '#ffe88c';
    drawStar5(sx, sy, 14 - expand * 4, 6.2 - expand * 1.5, a, col);
  }
  ctx.restore();
}

function drawBuffActivationBoomBack(burst: DedotBuffBurstState, t: number): void {
  const p = Math.max(0, Math.min(1, burst.prog));
  const easeOut = 1 - Math.pow(1 - p, 3);
  const fade = p < 0.16 ? p / 0.16 : Math.max(0, 1 - (p - 0.16) / 0.84);

  // 1. Pilar Cahaya Katedral Meledak Menjulang ke Langit!
  const beamW = 290 * (1 - p * 0.62) * (0.45 + Math.sin(Math.min(1, p * 3.5) * Math.PI * 0.5) * 0.55);
  ctx.save();
  ctx.globalAlpha = fade * 0.92;
  const colG = ctx.createLinearGradient(520 - beamW, 500, 520 + beamW, 500);
  colG.addColorStop(0, 'rgba(255, 255, 255, 0)');
  colG.addColorStop(0.24, burst.secondary);
  colG.addColorStop(0.5, '#fffdf2');
  colG.addColorStop(0.76, burst.secondary);
  colG.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = colG;
  ctx.fillRect(520 - beamW, -160, beamW * 2, 1140);
  ctx.restore();

  // 2. Cincin Gelombang Lantai Astrolab Ganda Melebar Cepat
  const ringRx = 140 + easeOut * 560;
  drawPerspectiveAstrolabeSeal(520, 956, ringRx, ringRx * 0.23, t * 2.4, burst.accent, burst.secondary, fade * 0.95);

  // 3. Paruh Belakang Pita Sutra Boom
  drawHelicalSilkRibbon(520, 960, 860 * easeOut + 120, 260 + easeOut * 210, p * 4, t * 2.2, burst.secondary, '#ffffff', false, fade);
}

function drawBuffActivationBoomFront(burst: DedotBuffBurstState, t: number): void {
  const p = Math.max(0, Math.min(1, burst.prog));
  const easeOut = 1 - Math.pow(1 - p, 3);
  const fade = p < 0.14 ? p / 0.14 : Math.max(0, 1 - (p - 0.14) / 0.86);
  const cx = 524;
  const cy = 530;

  ctx.save();

  // 1. Cincin Halo Oktagonal & 8 Tombak Cahaya Berlian Meledak Radial
  const haloR = 90 + easeOut * 520;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(easeOut * 0.95);
  ctx.globalAlpha = fade * 0.95;
  ctx.strokeStyle = burst.accent;
  ctx.lineWidth = Math.max(3, 22 * (1 - p));
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.stroke();

  // Cincin oktagram kedua yang sedikit tertinggal
  ctx.strokeStyle = '#fff9df';
  ctx.lineWidth = Math.max(2, 11 * (1 - p));
  const octR = haloR * 0.84;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * octR;
    const py = Math.sin(a) * octR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // 8 sinar kilat memancar keluar
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    const rIn = haloR * 0.56;
    const rOut = haloR * 1.16;
    ctx.strokeStyle = i % 2 === 0 ? burst.accent : '#ffffff';
    ctx.lineWidth = Math.max(2, 12 * (1 - p));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Kilat Bintang 4-Sudut Anamorfik di Puncak Ledakan (fase awal 0..0.48)
  if (p < 0.52) {
    const flashFade = Math.sin((p / 0.52) * Math.PI);
    ctx.save();
    ctx.globalAlpha = flashFade * 0.95;
    drawDiamondFlare(cx, cy - 40, 420 * flashFade + 80, 150 * flashFade + 30, 0, burst.accent, '#ffffff');
    drawDiamondFlare(cx, cy - 40, 160 * flashFade + 30, 320 * flashFade + 60, 0, burst.secondary, '#ffffff');
    ctx.restore();
  }

  // 3. Paruh Depan Pita Sutra Boom melingkari Dedot
  drawHelicalSilkRibbon(520, 960, 860 * easeOut + 120, 260 + easeOut * 210, p * 4, t * 2.2, burst.accent, '#ffffff', true, fade);

  // 4. Rune Matematika Emas Melayang Naik (2x, Δ, ∫, ∂, α, ✦)
  const glyphs = [burst.glyph, '✦', burst.glyph, '★', burst.glyph, '✦'];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < glyphs.length; i++) {
    const a = -Math.PI * 0.85 + (i / (glyphs.length - 1)) * Math.PI * 0.7;
    const dist = 160 + easeOut * (280 + (i % 2) * 90);
    const gx = cx + Math.cos(a) * dist;
    const gy = cy + Math.sin(a) * dist * 0.86 - easeOut * 95;
    const gScale = (0.72 + (i % 3) * 0.16) * (0.6 + fade * 0.5);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(gx, gy);
    ctx.scale(gScale, gScale);
    ctx.font = '900 54px "Fredoka", "Nunito", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#2b163e';
    ctx.strokeText(glyphs[i], 0, 0);
    ctx.fillStyle = i % 2 === 0 ? '#ffe585' : '#ffffff';
    ctx.fillText(glyphs[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
}

function drawCombatDizzyStars(t: number, intensity: number): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = t * 5.2 + (i * Math.PI * 2) / 3;
    const sx = 516 + Math.cos(a) * 168 * intensity;
    const sy = 152 + Math.sin(a) * 52 * intensity;
    drawStar5(sx, sy, 26, 11.5, a, i % 2 === 0 ? '#ffcf56' : '#ffffff');
  }
  ctx.restore();
}

/**
 * Menggambar potret kepala Dedot hidup (152-detail FrontRig) di dalam jendela kabin lokomotif
 * di samping Health Bar, dengan ekspresi real-time yang mengikuti kondisi pertarungan!
 */
export function drawDedotHeadPortrait(
  renderCtx: CanvasRenderingContext2D,
  size: number,
  anim: NightmaryAnimKind,
  time: number,
  opts: DedotPortraitOptions,
): void {
  ctx = renderCtx;
  const rm = Boolean(opts.reduceMotion);
  state.mode = rm ? 'static' : anim;
  state.staticPose = rm;
  state.gazeActive = false;
  state.gazeX = 0;
  state.gazeY = 0;
  state.mouseX = anim === 'attack' ? 0.65 : anim === 'hurt' ? -0.4 : 0.25;
  state.mouseY = 0;

  let expr = 'happy';
  if (anim === 'victory') expr = 'victory';
  else if (anim === 'death') expr = 'death';
  else if (anim === 'hurt') expr = 'hit';
  else if (anim === 'attack') expr = 'attack';
  else if (anim === 'block') expr = 'block';
  else if (anim === 'cast') expr = 'cast';
  else if (opts.overcharge) expr = 'focus';
  else if (opts.hpRatio <= 0.30) expr = 'hit';

  const wobble = rm ? 0 : anim === 'hurt' ? Math.sin(time * 28) * 0.065 : anim === 'death' ? Math.sin(time * 12) * 0.04 : Math.sin(time * 2.4) * 0.028;
  const plumeWiggle = rm ? 0 : Math.sin(time * (opts.overcharge ? 6.5 : 3.2)) * (opts.overcharge ? 0.075 : 0.036);
  const bobY = rm ? 0 : anim === 'victory' ? -Math.abs(Math.sin(time * 7.2)) * 22 : anim === 'attack' ? -8 : Math.sin(time * 2.4) * 6;

  const portraitMotion: DedotMotion = {
    mode: anim,
    bodyX: 0,
    bodyY: 0,
    bodyRot: 0,
    scaleX: 1,
    scaleY: 1,
    shadowScale: 1,
    headRot: wobble,
    headY: 0,
    helmetDropY: anim === 'death' ? 22 : 0,
    plumeRot: plumeWiggle,
    lArmRot: 0,
    lArmX: 0,
    lArmY: 0,
    rArmRot: 0,
    rArmX: 0,
    rArmY: 0,
    hammerRot: 0,
    hammerY: 0,
    blasterRot: 0,
    blasterKickX: 0,
    blasterKickY: 0,
    isSeatedKO: anim === 'death',
    expr,
    smashImpact: 0,
    muzzleFlash: 0,
    dart1Prog: 0,
    dart2Prog: 0,
    sweatDrop: opts.hpRatio <= 0.30 && anim === 'idle' ? 1 : 0,
    showConfetti: false,
  };

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  // Latar hangat jendela kabin lokomotif yang merespons kondisi
  const bg = ctx.createRadialGradient(size * 0.46, size * 0.40, size * 0.08, size * 0.5, size * 0.5, size * 0.55);
  if (anim === 'death') {
    bg.addColorStop(0, '#5a4d78');
    bg.addColorStop(1, '#261d3a');
  } else if (anim === 'hurt' || opts.hitFlash > 0.08) {
    bg.addColorStop(0, '#ff9aa8');
    bg.addColorStop(1, '#7a1c33');
  } else if (anim === 'victory') {
    bg.addColorStop(0, '#fff7c8');
    bg.addColorStop(0.58, '#ffd460');
    bg.addColorStop(1, '#d97e24');
  } else if (opts.overcharge) {
    bg.addColorStop(0, '#fff2b8');
    bg.addColorStop(0.52, '#a774f5');
    bg.addColorStop(1, '#4a2180');
  } else if (opts.shieldActive) {
    bg.addColorStop(0, '#d8fff8');
    bg.addColorStop(0.58, '#4ac4d8');
    bg.addColorStop(1, '#1a5678');
  } else if (opts.hpRatio <= 0.30) {
    bg.addColorStop(0, '#ffe3bd');
    bg.addColorStop(0.65, '#d96a52');
    bg.addColorStop(1, '#6e212e');
  } else {
    bg.addColorStop(0, '#fff4dc');
    bg.addColorStop(0.62, '#f2c48c');
    bg.addColorStop(1, '#8c4e38');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Sinar latar berputar tipis saat Overcharge atau Victory
  if (opts.overcharge || anim === 'victory') {
    ctx.save();
    ctx.translate(size * 0.5, size * 0.52);
    ctx.rotate(rm ? 0 : time * 0.8);
    ctx.fillStyle = anim === 'victory' ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 224, 122, 0.24)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-size * 0.11, -size * 0.65);
      ctx.lineTo(size * 0.11, -size * 0.65);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Petakan kepala FrontRig (pusat wajah + helm + bulu merah di ~576, 336) agar pas penuh di medali
  const headScale = size / 495;
  ctx.save();
  ctx.translate(size * 0.5, size * 0.58 + bobY * headScale);
  ctx.scale(headScale, headScale);
  ctx.translate(-576, -338);
  FrontRig.renderHead(time, portraitMotion);

  // Tetes keringat gugup saat Stability kritis (<= 30%)
  if (opts.hpRatio <= 0.30 && anim === 'idle') {
    const dropY = rm ? 0 : (time * 24) % 16;
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(416, 314 + dropY);
    ctx.quadraticCurveTo(432, 344 + dropY, 416, 356 + dropY);
    ctx.quadraticCurveTo(400, 344 + dropY, 416, 314 + dropY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Kilau perisai kristal atau kilat hurt di kaca jendela kabin
  if (opts.shieldActive && anim !== 'death') {
    ctx.strokeStyle = 'rgba(130, 250, 236, 0.85)';
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.45, -Math.PI * 0.8, Math.PI * 0.25);
    ctx.stroke();
  }
  if (opts.hitFlash > 0.02) {
    ctx.fillStyle = `rgba(255, 82, 108, ${(opts.hitFlash * 0.42).toFixed(2)})`;
    ctx.fillRect(0, 0, size, size);
  }
  ctx.restore();
}

/**
 * Menggambar Dedot 2.5D terpadu pada posisi kaki (x, y) dengan skala NightmaryStage.
 * - turnPos = 0.0 -> OTSRig (tampak belakang 3/4 selama pertarungan)
 * - turnPos = 1.0 -> FrontRig (tampak depan penuh saat Victory di tengah panggung)
 * - 0.0 < turnPos < 1.0 -> Animasi 2.5D cosine foreshortening + turn-hop mulus!
 */
export function drawDedotUnified25D(
  renderCtx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  st: DedotTurnaroundState,
): void {
  ctx = renderCtx;
  state.mode = st.reduceMotion ? 'static' : st.anim;
  state.staticPose = st.reduceMotion;
  state.mouseX = st.parallaxX;
  state.mouseY = st.parallaxY;
  state.gazeActive = Boolean(st.gazeActive && !st.reduceMotion);
  state.gazeX = state.gazeActive ? (st.gazeX ?? 0) : 0;
  state.gazeY = state.gazeActive ? (st.gazeY ?? 0) : 0;

  const p = Math.max(0, Math.min(1, st.turnPos));
  const showingFront = p >= 0.5;
  const motion = computeGameplayMotion(st, showingFront);

  // 2.5D Turn-Hop & Cosine Foreshortening Math (Paper-Mario / Live2D style)
  const turnAngle = p * Math.PI;
  const rawCos = Math.abs(Math.cos(turnAngle));
  const turnScaleX = 0.14 + 0.86 * Math.pow(rawCos, 0.78);
  const midTurn = Math.sin(turnAngle);
  const isVictoryTurn = st.anim === 'victory';
  const turnHopY = -midTurn * (isVictoryTurn ? 62 : 16);
  const turnSkewX = Math.sin(turnAngle * 2) * (isVictoryTurn ? 0.07 : 0.045);
  const turnStretchY = 1 + midTurn * (isVictoryTurn ? 0.06 : 0.025);

  const rigScale = scale * DEDOT_RIG_NORMALIZED_SCALE;
  const pivotX = showingFront ? 534 : 516;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rigScale, rigScale);
  ctx.translate(-pivotX, -956);

  // === LAPISAN BELAKANG VFX MEWAH (Segel Lantai Astrolab, Pilar Cahaya, Pita 3D Belakang) ===
  if (st.anim !== 'victory' && st.anim !== 'death') {
    if (st.shieldActive) {
      drawShieldBackLayer(st.time);
    }
    if (st.overcharge) {
      drawOverchargeBackLayer(st.time);
    }
    if (st.buffBurst && st.buffBurst.prog < 1) {
      drawBuffActivationBoomBack(st.buffBurst, st.time);
    }
  }

  // Bayangan lantai + sorotan emas Victory
  drawCombatGroundShadow(
    motion.shadowScale * (1 - midTurn * 0.22),
    showingFront,
    st.victorySpotlight,
  );

  // Transformasi tubuh + turnaround 2.5D pada poros kaki
  ctx.save();
  ctx.translate(pivotX + motion.bodyX, 956 + motion.bodyY + turnHopY);
  ctx.rotate(motion.bodyRot);
  ctx.transform(1, 0, turnSkewX, 1, 0, 0);
  ctx.scale(motion.scaleX * turnScaleX, motion.scaleY * turnStretchY);
  ctx.translate(-pivotX, -956);

  if (showingFront) {
    FrontRig.render(st.anim === 'victory' ? st.victoryTime : st.time, motion);
  } else {
    OTSRig.render(st.anim === 'victory' ? st.victoryTime : st.time, motion);
  }
  ctx.restore();

  // Konfeti bintang ceria di sekeliling Dedot saat Victory tampak depan
  if (motion.showConfetti && st.victorySpotlight > 0.15) {
    drawLocalVictoryConfetti(st.victoryTime, Math.min(1, st.victorySpotlight));
  }

  // === LAPISAN DEPAN VFX MEWAH (Pita Sutra Depan, Kubah Kristal Faset, Kilat Blaster, Ledakan Boom!) ===
  if (st.anim !== 'victory' && st.anim !== 'death') {
    if (st.shieldActive) {
      drawShieldFrontLayer(st.time);
    }
    if (st.anim === 'block' && st.shieldBuffPose && showingFront) {
      drawSafeShieldAuraPulse(st.time, Math.min(1, st.animT), st.reduceMotion ? 0 : 1);
    }
    if (st.overcharge) {
      drawOverchargeFrontLayer(st.time, showingFront, st.anim !== 'cast');
    }
    if (st.buffBurst && st.buffBurst.prog < 1) {
      drawBuffActivationBoomFront(st.buffBurst, st.time);
    }
  }

  // Bintang pusing saat Hurt atau Death
  if (st.anim === 'hurt' || st.anim === 'death') {
    drawCombatDizzyStars(st.time, st.anim === 'death' ? 1.1 : 0.88);
  }

  // Kilat merah radial lembut menyelimuti seluruh tubuh saat terkena serangan
  if (st.hitFlash > 0.02) {
    const hfG = ctx.createRadialGradient(pivotX, 520, 44, pivotX, 520, 380);
    hfG.addColorStop(0, `rgba(255, 130, 148, ${(st.hitFlash * 0.66).toFixed(2)})`);
    hfG.addColorStop(0.58, `rgba(255, 86, 112, ${(st.hitFlash * 0.34).toFixed(2)})`);
    hfG.addColorStop(1, 'rgba(255, 86, 112, 0)');
    ctx.fillStyle = hfG;
    ctx.beginPath();
    ctx.arc(pivotX, 520, 380, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
