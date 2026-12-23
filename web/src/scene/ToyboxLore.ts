/**
 * Katalog Lore Orisinal 11 Villain & 5 Wilayah Benua Ludoria · "Dedot: Derail the Error"
 *
 * Benua: Ludoria
 *  - Wilayah 1: Smaragdia
 *      1. Ironbark Vex   (Mainan Kereta Kayu Berwajah)
 *      2. Jenderal Valen (Ksatria Nutcracker Kayu)
 *  - Wilayah 2: Heinos
 *      3. Zephyrion IX   (Pesawat Kertas Matematika)
 *      4. Mekatron Kael  (Robot Kaleng Putar Kunci)
 *      5. El Solario     (Kaktus Goyang Gurun)
 *  - Wilayah 3: Elponcho
 *      6. Baron Glacius  (ELITE Bola Salju Manusia Salju)
 *      7. Soraia Vosh    (Boneka Susun Matryoshka)
 *      8. Polygra Hex    (Puzzle 7 Keping Tangram Berubah Bentuk)
 *  - Wilayah 4: Dalaguna Esteban
 *      9. Laksamana Koral (ELITE Perahu Kaleng Otok-Otok)
 *     10. Lady Nocturne   (ELITE Kotak Musik Cermin Balerina)
 *  - Wilayah 5 (BOSS): Bismuth
 *     11. Konduktor Astro-Pom (BOSS Mechatron Proyektor Rasi Bintang Dinamis)
 */

export interface FloorTheme {
  stage: number;
  floorCode: string;
  name: string;
  subtitle: string;
  moduleCategory: string;
  difficultyLabel: string;
  stars: number;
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

export type GuardianArchetype =
  | 'woodtrain'
  | 'nutcracker'
  | 'paperplane'
  | 'windupbot'
  | 'boogiecactus'
  | 'snowglobe'
  | 'matryoshka'
  | 'tangram'
  | 'otokboat'
  | 'musicbox'
  | 'astropom';

export interface GuardianLore {
  enemyId: string;
  codename: string;
  epithet: string;
  archetype: GuardianArchetype;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  quote: string;
  dioramaTitle: string;
}

export const FLOOR_THEMES: Record<number, FloorTheme> = {
  1: {
    stage: 1,
    floorCode: 'WILAYAH 1',
    name: 'Smaragdia',
    subtitle: 'Gerbang Akar Non-Linier',
    moduleCategory: 'Modul III · Pencarian Akar',
    difficultyLabel: 'GERBANG AWAL',
    stars: 1,
    bgTop: '#9ee0ff',
    bgBottom: '#d9f5be',
    wallBand: '#78cc66',
    trimColor: '#d9812b',
    accent: '#28a85c',
    accentSoft: '#e4fce8',
    glowRgba: 'rgba(64, 212, 118, 0.34)',
    railGlow: '#ffe600',
    badgeBg: '#1e8a4c',
    badgeText: '#fffdf7',
    particleKind: 'dust',
  },
  2: {
    stage: 2,
    floorCode: 'WILAYAH 2',
    name: 'Heinos',
    subtitle: 'Gelombang & Kurva Transenden',
    moduleCategory: 'Modul II & III · Taylor / Akar',
    difficultyLabel: 'MENANTANG',
    stars: 2,
    bgTop: '#7cc6fa',
    bgBottom: '#f7e5be',
    wallBand: '#d98c3a',
    trimColor: '#a65322',
    accent: '#d96b27',
    accentSoft: '#ffedd6',
    glowRgba: 'rgba(235, 134, 52, 0.34)',
    railGlow: '#ffbb52',
    badgeBg: '#b85a1c',
    badgeText: '#fffdf7',
    particleKind: 'spark',
  },
  3: {
    stage: 3,
    floorCode: 'WILAYAH 3',
    name: 'Elponcho',
    subtitle: 'Harmonik Fourier, PDB & Orde-4',
    moduleCategory: 'Modul II / V / VII · Campuran',
    difficultyLabel: 'MENENGAH',
    stars: 3,
    bgTop: '#b8e0ff',
    bgBottom: '#ffe7cc',
    wallBand: '#6ba8e5',
    trimColor: '#4c67b8',
    accent: '#4a7bd9',
    accentSoft: '#e3f1ff',
    glowRgba: 'rgba(116, 174, 245, 0.35)',
    railGlow: '#82d4ff',
    badgeBg: '#3c62b5',
    badgeText: '#fffdf7',
    particleKind: 'note',
  },
  4: {
    stage: 4,
    floorCode: 'WILAYAH 4',
    name: 'Dalaguna Esteban',
    subtitle: 'Badai PDB & Singularitas Curam',
    moduleCategory: 'Modul VI & VII · Zona Elite',
    difficultyLabel: 'ZONA ELITE',
    stars: 4,
    bgTop: '#7ee6dc',
    bgBottom: '#eadbff',
    wallBand: '#3fc2b5',
    trimColor: '#6b47b8',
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
    floorCode: 'WILAYAH 5 · BOSS',
    name: 'Bismuth',
    subtitle: 'Observatorium Rasi Bintang & Lembah Ganda',
    moduleCategory: 'Modul X · BOSS Optimasi',
    difficultyLabel: 'PUNCAK BOSS',
    stars: 5,
    bgTop: '#3e2273',
    bgBottom: '#d8b2ff',
    wallBand: '#8c4cd9',
    trimColor: '#ffcf56',
    accent: '#c92e54',
    accentSoft: '#fff2c2',
    glowRgba: 'rgba(255, 207, 86, 0.45)',
    railGlow: '#7ef6ff',
    badgeBg: '#a62244',
    badgeText: '#fff8db',
    particleKind: 'ember',
  },
};

export const GUARDIAN_LORE: Record<string, GuardianLore> = {
  // === WILAYAH 1: Smaragdia ===
  quad_sentinel: {
    enemyId: 'quad_sentinel',
    codename: 'Ironbark Vex',
    epithet: 'Tiran Rel Kayu Smaragdia',
    archetype: 'woodtrain',
    primaryColor: '#d9483b',
    secondaryColor: '#f5c258',
    glowColor: '#ffae47',
    quote: '“Rel parabolaku melaju tanpa rem, coba jepit akarku kalau berani!”',
    dioramaTitle: 'Depot Terowongan Kayu',
  },
  exp_root: {
    enemyId: 'exp_root',
    codename: 'Jenderal Valen',
    epithet: 'Panglima Rahang Kenari',
    archetype: 'nutcracker',
    primaryColor: '#c93244',
    secondaryColor: '#ffcf56',
    glowColor: '#ffd46b',
    quote: '“KLAK-KLAK! Barisan eksponensialku akan melahap setiap tebakan meleset!”',
    dioramaTitle: 'Benteng Menara Gendang',
  },

  // === WILAYAH 2: Heinos ===
  cubic_anomaly: {
    enemyId: 'cubic_anomaly',
    codename: 'Zephyrion IX',
    epithet: 'Baron Lipatan Angin Heinos',
    archetype: 'paperplane',
    primaryColor: '#4c94e8',
    secondaryColor: '#ff6e54',
    glowColor: '#7ad4ff',
    quote: '“Angin kincir membawaku menukik tajam mengikuti kemiringan kurva kubik!”',
    dioramaTitle: 'Hanggar Kincir Origami',
  },
  harmonic_resonator: {
    enemyId: 'harmonic_resonator',
    codename: 'Mekatron Kael',
    epithet: 'Automaton Pegas 3-Harmonik',
    archetype: 'windupbot',
    primaryColor: '#2d8ac4',
    secondaryColor: '#ffcf56',
    glowColor: '#69e2ff',
    quote: '“KREK-TIK! Putaran kunci pegas di punggungku menyetel 3 cincin harmonik serempak!”',
    dioramaTitle: 'Kubah Menara Gir Pegas',
  },
  trig_root: {
    enemyId: 'trig_root',
    codename: 'El Solario',
    epithet: 'Penari Duri Ngarai Sinus',
    archetype: 'boogiecactus',
    primaryColor: '#3ea859',
    secondaryColor: '#ff7062',
    glowColor: '#8cf29e',
    quote: '“Goyang kiri, goyang kanan! Irama duriku meliuk persis mengikuti gelombang sinus!”',
    dioramaTitle: 'Piramida Matahari Heinos',
  },

  // === WILAYAH 3: Elponcho ===
  elite_fourier: {
    enemyId: 'elite_fourier',
    codename: 'Baron Glacius',
    epithet: 'ELITE Penguasa Kubah Salju 4H',
    archetype: 'snowglobe',
    primaryColor: '#4da8e8',
    secondaryColor: '#ffffff',
    glowColor: '#9cecff',
    quote: '“Sekali kubah kacaku kuguncang, badai salju 4-harmonik akan membekukan langkahmu!”',
    dioramaTitle: 'Kastel Es Kristal Alpin',
  },
  ode_swarm: {
    enemyId: 'ode_swarm',
    codename: 'Soraia Vosh',
    epithet: 'Ratu Susun Lembah Maple',
    archetype: 'matryoshka',
    primaryColor: '#d94552',
    secondaryColor: '#ffcf56',
    glowColor: '#ffb257',
    quote: '“Buka satu, melompat dua lagi! Hanya Runge-Kutta RK4 yang mampu meredam koloniku!”',
    dioramaTitle: 'Istana Kubah Maple',
  },
  quartic_root: {
    enemyId: 'quartic_root',
    codename: 'Polygra Hex',
    epithet: 'Arsitek 7 Keping Pengubah Bentuk',
    archetype: 'tangram',
    primaryColor: '#eb6c44',
    secondaryColor: '#56c2a8',
    glowColor: '#ffd466',
    quote: '“Rubah, burung, kucing, atau roket? Tujuh kepingku bergeser menyembunyikan akar orde-4!”',
    dioramaTitle: 'Monumen Prisma Elponcho',
  },

  // === WILAYAH 4: Dalaguna Esteban ===
  elite_ode: {
    enemyId: 'elite_ode',
    codename: 'Laksamana Koral',
    epithet: 'ELITE Nakhoda Uap Dalaguna',
    archetype: 'otokboat',
    primaryColor: '#e0424f',
    secondaryColor: '#36c2cf',
    glowColor: '#69ffe5',
    quote: '“Api lilinku mendidih kencang, kejar laju diferensial ombakku dengan RK4!”',
    dioramaTitle: 'Benteng Mercusuar Koral',
  },
  elite_cubic_steep: {
    enemyId: 'elite_cubic_steep',
    codename: 'Lady Nocturne',
    epithet: 'ELITE Prima Donna Cermin Senja',
    archetype: 'musicbox',
    primaryColor: '#8d56d4',
    secondaryColor: '#ffd26a',
    glowColor: '#d9a6ff',
    quote: '“Begitu tutup cerminku terbuka, putaranku akan memantulkan garis singgung datarmu!”',
    dioramaTitle: 'Paviliun Organ Senja',
  },

  // === WILAYAH 5 (BOSS): Bismuth ===
  optimization_boss: {
    enemyId: 'optimization_boss',
    codename: 'Konduktor Astro-Pom',
    epithet: 'BOSS · Mechatron Proyektor Rasi Bintang',
    archetype: 'astropom',
    primaryColor: '#d42c44',
    secondaryColor: '#ffcf56',
    glowColor: '#7ef6ff',
    quote: '“Semua penumpang harap duduk! Rasi bintangku terus berganti, mampukah kau melompat ke Global Minimum?”',
    dioramaTitle: 'Observatorium Kristal Bismuth',
  },
};

export function getGuardianLore(enemyId: string): GuardianLore {
  return GUARDIAN_LORE[enemyId] ?? GUARDIAN_LORE.quad_sentinel;
}
