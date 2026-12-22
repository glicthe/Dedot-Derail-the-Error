/**
 * Katalog Lore Orisinal, Palet 5 Lantai Cerah Bertingkat (Serasi Title Screen!),
 * dan Tata Letak Rel Kereta Vertikal Bebas Tabrakan (Bawah L1 → Puncak L5)
 * DEDOT: DERAIL THE ERROR (Karya Adi · Fauzan · Rangga · 100% Orisinal).
 */

export interface FloorTheme {
  stage: number;
  floorCode: string;
  name: string;
  subtitle: string;
  moduleCategory: string;
  difficultyLabel: string;
  stars: number;
  // Palet cerah dongeng bertingkat (L1 Lembah Hijau Cerah → L5 Istana Awan Senja Emas)
  bgTop: string;
  bgBottom: string;
  wallBand: string;
  trimColor: string;
  accent: string;
  accentSoft: string;
  glowRgba: string;
  railGlow: string;
  badgeBg: string;
  badgeText: string;
  particleKind: 'dust' | 'spark' | 'note' | 'bubble' | 'ember';
}

export interface GuardianLore {
  enemyId: string;
  codename: string;
  epithet: string;
  archetype:
    | 'nutcracker'
    | 'jackspring'
    | 'voltbot'
    | 'carillon'
    | 'tiktokfox'
    | 'owlconductor'
    | 'duckswarm'
    | 'baronblocks'
    | 'quacken'
    | 'prismdoll'
    | 'somnus';
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  quote: string;
  dioramaTitle: string;
}

/**
 * 5 Lantai Ketinggian Cerah dari Bawah (Lantai 1 — Lembah Mainan) ke Atas (Lantai 5 — Istana Awan Senja).
 * Seluruh palet memakai warna dongeng cerah yang menyatu penuh dengan Title Screen & garis tinta #2b163e!
 */
export const FLOOR_THEMES: Record<number, FloorTheme> = {
  1: {
    stage: 1,
    floorCode: 'LANTAI 1',
    name: 'Lembah Padang Mainan',
    subtitle: 'Gerbang Akar Non-Linier',
    moduleCategory: 'Modul III · Pencarian Akar',
    difficultyLabel: 'GERBANG AWAL',
    stars: 1,
    bgTop: '#9ee0ff',
    bgBottom: '#d9f5be',
    wallBand: '#78cc66',
    trimColor: '#d9812b',
    accent: '#e88b23',
    accentSoft: '#fff3c4',
    glowRgba: 'rgba(245, 168, 48, 0.34)',
    railGlow: '#ffcf56',
    badgeBg: '#d9721e',
    badgeText: '#fffdf7',
    particleKind: 'dust',
  },
  2: {
    stage: 2,
    floorCode: 'LANTAI 2',
    name: 'Ngarai Kincir & Jam',
    subtitle: 'Gelombang & Kurva Transenden',
    moduleCategory: 'Modul II & III · Taylor / Akar',
    difficultyLabel: 'MENANTANG',
    stars: 2,
    bgTop: '#7cc6fa',
    bgBottom: '#d8f1ff',
    wallBand: '#4ba3e3',
    trimColor: '#1f70b8',
    accent: '#1d82d6',
    accentSoft: '#d6f0ff',
    glowRgba: 'rgba(52, 164, 245, 0.32)',
    railGlow: '#52c2ff',
    badgeBg: '#1c6ab0',
    badgeText: '#fffdf7',
    particleKind: 'spark',
  },
  3: {
    stage: 3,
    floorCode: 'LANTAI 3',
    name: 'Taman Awan Kotak Musik',
    subtitle: 'Harmonik Fourier & Dinamika',
    moduleCategory: 'Modul II / V / VII · Campuran',
    difficultyLabel: 'MENENGAH',
    stars: 3,
    bgTop: '#c4b0ff',
    bgBottom: '#f6ebff',
    wallBand: '#a484f5',
    trimColor: '#7642c4',
    accent: '#8246d9',
    accentSoft: '#f0e3ff',
    glowRgba: 'rgba(154, 102, 245, 0.34)',
    railGlow: '#c28fff',
    badgeBg: '#6c38ba',
    badgeText: '#fffdf7',
    particleKind: 'note',
  },
  4: {
    stage: 4,
    floorCode: 'LANTAI 4',
    name: 'Laguna Gelembung Zamrud',
    subtitle: 'Badai PDB & Singularitas Curam',
    moduleCategory: 'Modul VI & VII · Zona Elite',
    difficultyLabel: 'ZONA ELITE',
    stars: 4,
    bgTop: '#7ee6dc',
    bgBottom: '#dafcf4',
    wallBand: '#3fc2b5',
    trimColor: '#16857d',
    accent: '#15998e',
    accentSoft: '#d2fff5',
    glowRgba: 'rgba(38, 196, 178, 0.34)',
    railGlow: '#48e6cf',
    badgeBg: '#137870',
    badgeText: '#fffdf7',
    particleKind: 'bubble',
  },
  5: {
    stage: 5,
    floorCode: 'LANTAI 5 · PUNCAK',
    name: 'Istana Awan Senja',
    subtitle: 'Takhta Lembah Ganda Optimasi',
    moduleCategory: 'Modul X · BOSS Optimasi',
    difficultyLabel: 'PUNCAK BOSS',
    stars: 5,
    bgTop: '#5b398f',
    bgBottom: '#ffd6a3',
    wallBand: '#d46b82',
    trimColor: '#e8a728',
    accent: '#d93254',
    accentSoft: '#fff2c2',
    glowRgba: 'rgba(255, 196, 78, 0.42)',
    railGlow: '#ffd45e',
    badgeBg: '#b82548',
    badgeText: '#fff8db',
    particleKind: 'ember',
  },
};

export const GUARDIAN_LORE: Record<string, GuardianLore> = {
  quad_sentinel: {
    enemyId: 'quad_sentinel',
    codename: 'Sir Pendulus',
    epithet: 'Ksatria Nutcracker Akar Kuadrat',
    archetype: 'nutcracker',
    primaryColor: '#d9534f',
    secondaryColor: '#f5c258',
    glowColor: '#ffd46b',
    quote: '“Satu ayunan bandulku akan membelah intervalmu menjadi dua!”',
    dioramaTitle: 'Benteng Parabola √3',
  },
  exp_root: {
    enemyId: 'exp_root',
    codename: 'Jack-o-Spring',
    epithet: 'Kotak Pegas Bulan Eksponensial',
    archetype: 'jackspring',
    primaryColor: '#e87e3c',
    secondaryColor: '#ffdf78',
    glowColor: '#ffb547',
    quote: '“Putar engkolnya sekali lagi—lihat kurvaku melonjak menembus awan!”',
    dioramaTitle: 'Pegas Meroket e^(0.5x)',
  },
  cubic_anomaly: {
    enemyId: 'cubic_anomaly',
    codename: 'Volt-Bot 99',
    epithet: 'Robot Tabung CRT Anomali Kubik',
    archetype: 'voltbot',
    primaryColor: '#3a88e0',
    secondaryColor: '#ff8a47',
    glowColor: '#69d2ff',
    quote: '“BZZT! Salah pilih gradien Newton, dan layarku bakal meledak divergen!”',
    dioramaTitle: 'Osiloskop Kubik Statis',
  },
  harmonic_resonator: {
    enemyId: 'harmonic_resonator',
    codename: 'Madame Carillon',
    epithet: 'Marionet Kotak Musik 3-Harmonik',
    archetype: 'carillon',
    primaryColor: '#9b6ee6',
    secondaryColor: '#ffd26a',
    glowColor: '#82d4ff',
    quote: '“Tiga nada silinder kuninganku berputar serempak—urai dulu spektrumnya!”',
    dioramaTitle: 'Panggung Nada Harmonik',
  },
  trig_root: {
    enemyId: 'trig_root',
    codename: 'Tik-Tok Fox',
    epithet: 'Rubah Metronom Gelombang Sinus',
    archetype: 'tiktokfox',
    primaryColor: '#e66c49',
    secondaryColor: '#56c2ff',
    glowColor: '#87dbff',
    quote: '“Tik... tok... akar sinusku berayun di antara puncak dan lembah!”',
    dioramaTitle: 'Jam Ayun Sinusoidal',
  },
  elite_fourier: {
    enemyId: 'elite_fourier',
    codename: 'Konduktor Lonceng',
    epithet: 'ELITE Burung Hantu Jam 4-Harmonik',
    archetype: 'owlconductor',
    primaryColor: '#7a47cc',
    secondaryColor: '#ffcf56',
    glowColor: '#d29bff',
    quote: '“Empat cincin spektrum bergema di taman awan—hanya Fourier sejati yang menembusnya!”',
    dioramaTitle: 'Menara 4-Cincin Spektrum',
  },
  ode_swarm: {
    enemyId: 'ode_swarm',
    codename: 'Skuadron Bebek Putar',
    epithet: 'Koloni Bebek Pegas Peluruhan PDB',
    archetype: 'duckswarm',
    primaryColor: '#f5be3b',
    secondaryColor: '#55d8c1',
    glowColor: '#7ef5df',
    quote: '“Kwek! Langkah Euler terlalu kasar—kami meluncur lebih cepat dari dugaanmu!”',
    dioramaTitle: 'Arus Vektor Bebek Putar',
  },
  quartic_root: {
    enemyId: 'quartic_root',
    codename: 'Baron Balok IV',
    epithet: 'Ksatria Menara Balok Orde-4',
    archetype: 'baronblocks',
    primaryColor: '#c94c7c',
    secondaryColor: '#ffd266',
    glowColor: '#ff8fb8',
    quote: '“Empat tingkat balokku membentuk dua lembah dan satu bukit—awas tersesat!”',
    dioramaTitle: 'Lintasan Roller Balok W',
  },
  elite_ode: {
    enemyId: 'elite_ode',
    codename: 'Kapten Quacken',
    epithet: 'ELITE Laksamana Kraken Bak Mandi',
    archetype: 'quacken',
    primaryColor: '#21a69e',
    secondaryColor: '#ffd56b',
    glowColor: '#69ffe5',
    quote: '“Buih diferensial meluap dari laguna! Hanya Runge-Kutta RK4 yang mampu meredamku!”',
    dioramaTitle: 'Pusaran Gelembung RK4',
  },
  elite_cubic_steep: {
    enemyId: 'elite_cubic_steep',
    codename: 'Nona Prisma',
    epithet: 'ELITE Lentera Singularitas Kubik',
    archetype: 'prismdoll',
    primaryColor: '#36c2b4',
    secondaryColor: '#ff7096',
    glowColor: '#8cf7ff',
    quote: '“Titik stasionerku adalah cermin jebakan—satu garis singgung datar dan kau terpental!”',
    dioramaTitle: 'Lentera Prisma Singularitas',
  },
  optimization_boss: {
    enemyId: 'optimization_boss',
    codename: 'LORD SOMNUS',
    epithet: 'BOSS · Raja Burung Hantu Istana Awan',
    archetype: 'somnus',
    primaryColor: '#d93258',
    secondaryColor: '#ffcf56',
    glowColor: '#ffbe47',
    quote: '“Lembah lokal begitu nyaman untuk tertidur selamanya... beranikah kau melompat ke Global Minimum?”',
    dioramaTitle: 'Takhta Lembah Ganda',
  },
};

export function getGuardianLore(enemyId: string): GuardianLore {
  return GUARDIAN_LORE[enemyId] ?? GUARDIAN_LORE.quad_sentinel;
}
