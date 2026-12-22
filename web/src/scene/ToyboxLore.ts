/**
 * Katalog Lore Orisinal 11 Villain Berbasis Bioma — "Dedot: Derail the Error"
 *
 * Setiap villain disesuaikan 100% dengan 5 Wilayah Bioma Benua Papercraft:
 *  - Wilayah 1 (Padang Rumput Zamrud & Kebun Semanggi):
 *      1. Choo-Choo Grim (Mainan Kereta Kayu Jahat Bermuka)
 *      2. Kapten Nutcracker (Tentara Kayu Nutcracker Berahang Engsel)
 *  - Wilayah 2 (Bukit Kincir Zaitun · Sabana Jam Matahari · Gurun Ngarai Merah):
 *      3. Aero-Lipat IX (Skuadron Pesawat Kertas Matematika di Bukit Kincir Berangin)
 *      4. Kunci-Bot 99 (Robot Kaleng Putar Kunci Pegas / Wind-Up Tin Robot)
 *      5. Kaktus Boogie (Kaktus Goyang-Goyang Bergelombang Sinus di Gurun)
 *  - Wilayah 3 (Pegunungan Salju Alpin · Lembah Hutan Maple · Tebing Amber):
 *      6. Frosty Globe (ELITE Snow Globe Kaca Berisi Manusia Salju Hidup)
 *      7. Matryoshka Trio (Boneka Kayu Susun Rusia yang Membelah Koloni PDB)
 *      8. Tangram Morf (Puzzle 7 Keping Tangram yang Berubah-Ubah Bentuk)
 *  - Wilayah 4 (Teluk Laguna Koral · Teras Lavender Senja):
 *      9. Kapal Otok-Otok (ELITE Perahu Kaleng Etek-Etek Uap Nostalgia)
 *     10. Kotak Melodi (ELITE Kotak Musik Lavender Berengsel & Balerina Muter)
 *  - Wilayah 5 (Puncak Gunung Kristal Ametis — BOSS FINAL):
 *     11. KONDUKTOR ASTRO-POM (Mecha Konduktor Proyektor Rasi Bintang Dinamis!)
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
    name: 'Padang Rumput Zamrud & Kebun Semanggi',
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
    floorCode: 'WILAYAH 2',
    name: 'Bukit Kincir, Sabana & Gurun Ngarai',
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
    name: 'Salju Alpin, Hutan Maple & Tebing Amber',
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
    name: 'Laguna Koral & Teras Lavender Senja',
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
    name: 'Puncak Gunung Kristal Ametis',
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
  // === WILAYAH 1: Padang Rumput Zamrud & Kebun Semanggi ===
  quad_sentinel: {
    enemyId: 'quad_sentinel',
    codename: 'Choo-Choo Grim',
    epithet: 'Mainan Kereta Kayu Jahat Bermuka',
    archetype: 'woodtrain',
    primaryColor: '#d9483b',
    secondaryColor: '#f5c258',
    glowColor: '#ffae47',
    quote: '“CHOO-CHOO! Rel parabolaku tak pernah berhenti—coba jepit akarku kalau berani!”',
    dioramaTitle: 'Rel Kayu Parabola √3',
  },
  exp_root: {
    enemyId: 'exp_root',
    codename: 'Kapten Nutcracker',
    epithet: 'Ksatria Kayu Pemecah Kenari',
    archetype: 'nutcracker',
    primaryColor: '#c93244',
    secondaryColor: '#ffcf56',
    glowColor: '#ffd46b',
    quote: '“KLAK-KLAK! Rahang kayuku akan meremukkan tebakanmu jika kurvaku melonjak!”',
    dioramaTitle: 'Gardu Kenari e^(0.5x)',
  },

  // === WILAYAH 2: Bukit Kincir Zaitun · Sabana Jam Matahari · Gurun Ngarai Merah ===
  cubic_anomaly: {
    enemyId: 'cubic_anomaly',
    codename: 'Aero-Lipat IX',
    epithet: 'Skuadron Pesawat Kertas Bukit Kincir',
    archetype: 'paperplane',
    primaryColor: '#4c94e8',
    secondaryColor: '#ff6e54',
    glowColor: '#7ad4ff',
    quote: '“WUUUSH! Angin kincir membawaku menukik tajam mengikuti kemiringan kurva kubik!”',
    dioramaTitle: 'Angin Kertas x³ - 2x - 5',
  },
  harmonic_resonator: {
    enemyId: 'harmonic_resonator',
    codename: 'Kunci-Bot 99',
    epithet: 'Robot Kaleng Putar Kunci Pegas',
    archetype: 'windupbot',
    primaryColor: '#2d8ac4',
    secondaryColor: '#ffcf56',
    glowColor: '#69e2ff',
    quote: '“KREK-KREK-TIK! Kunci putar di punggungku menyetel 3 cincin harmonik serempak!”',
    dioramaTitle: 'Pegas Jam 3-Harmonik',
  },
  trig_root: {
    enemyId: 'trig_root',
    codename: 'Kaktus Boogie',
    epithet: 'Kaktus Goyang-Goyang Gurun Sinus',
    archetype: 'boogiecactus',
    primaryColor: '#3ea859',
    secondaryColor: '#ff7062',
    glowColor: '#8cf29e',
    quote: '“Goyang kiri, goyang kanan! Lengkung duriku menari persis seperti sin(x)!”',
    dioramaTitle: 'Pot Terakota Sinusoidal',
  },

  // === WILAYAH 3: Pegunungan Salju Alpin · Lembah Hutan Maple · Tebing Amber ===
  elite_fourier: {
    enemyId: 'elite_fourier',
    codename: 'Frosty Globe',
    epithet: 'ELITE Bola Salju Manusia Salju 4-Harmonik',
    archetype: 'snowglobe',
    primaryColor: '#4da8e8',
    secondaryColor: '#ffffff',
    glowColor: '#9cecff',
    quote: '“Brrr! Sekali kubah kacaku kuguncang, badai salju 4-harmonik akan membekukanmu!”',
    dioramaTitle: 'Kubah Badai Salju 4H',
  },
  ode_swarm: {
    enemyId: 'ode_swarm',
    codename: 'Matryoshka Trio',
    epithet: 'Boneka Susun Kayu Koloni PDB',
    archetype: 'matryoshka',
    primaryColor: '#d94552',
    secondaryColor: '#ffcf56',
    glowColor: '#ffb257',
    quote: '“Buka satu, muncul dua lagi! Hanya Runge-Kutta RK4 yang mampu meredam susunanku!”',
    dioramaTitle: 'Lembah Maple Susun PDB',
  },
  quartic_root: {
    enemyId: 'quartic_root',
    codename: 'Tangram Morf',
    epithet: 'Puzzle 7 Keping Pengubah Bentuk',
    archetype: 'tangram',
    primaryColor: '#eb6c44',
    secondaryColor: '#56c2a8',
    glowColor: '#ffd466',
    quote: '“Rubah, burung, kucing, atau roket? Tujuh kepingku bergeser menyembunyikan akar orde-4!”',
    dioramaTitle: 'Monumen Tangram Orde-4',
  },

  // === WILAYAH 4: Teluk Laguna Koral · Teras Lavender Senja ===
  elite_ode: {
    enemyId: 'elite_ode',
    codename: 'Kapal Otok-Otok',
    epithet: 'ELITE Perahu Kaleng Etek-Etek Laguna',
    archetype: 'otokboat',
    primaryColor: '#e0424f',
    secondaryColor: '#36c2cf',
    glowColor: '#69ffe5',
    quote: '“ETEK-ETEK-ETEK! Api lilinku mendidih kencang—kejar laju diferensialku dengan RK4!”',
    dioramaTitle: 'Dermaga Etek-Etek RK4',
  },
  elite_cubic_steep: {
    enemyId: 'elite_cubic_steep',
    codename: 'Kotak Melodi',
    epithet: 'ELITE Kotak Musik Putar Balerina Senja',
    archetype: 'musicbox',
    primaryColor: '#8d56d4',
    secondaryColor: '#ffd26a',
    glowColor: '#d9a6ff',
    quote: '“Begitu tutup cerminku terbuka, putaranku akan memantulkan garis singgung datarmu!”',
    dioramaTitle: 'Kotak Cermin Singularitas',
  },

  // === WILAYAH 5 (BOSS FINAL): Puncak Gunung Kristal Ametis ===
  optimization_boss: {
    enemyId: 'optimization_boss',
    codename: 'KONDUKTOR ASTRO-POM',
    epithet: 'BOSS · Mechatron Proyektor Rasi Bintang',
    archetype: 'astropom',
    primaryColor: '#d42c44',
    secondaryColor: '#ffcf56',
    glowColor: '#7ef6ff',
    quote: '“Semua penumpang harap duduk! Rasi bintangku terus berganti—mampukah kau melompat ke Global Minimum?”',
    dioramaTitle: 'Observatorium Rasi Bintang',
  },
};

export function getGuardianLore(enemyId: string): GuardianLore {
  return GUARDIAN_LORE[enemyId] ?? GUARDIAN_LORE.quad_sentinel;
}
