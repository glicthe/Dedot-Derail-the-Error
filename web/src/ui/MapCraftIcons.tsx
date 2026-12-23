/**
 * Koleksi Ikon Vektor Storybook Enamel-Pin 100% Buatan Kode · "Dedot: Derail the Error"
 *
 * ZERO emoji / ZERO dingbat sistem! Seluruh ikon memakai garis tinta `#2b163e` tegas
 * dengan isian multi-tona emas hangat (`#ffcf56`), merah kerajaan (`#eb324e`),
 * indigo (`#4b2d7d`), zamrud (`#48db9e`), krem (`#fffdf7`), dan langit (`#5ad2f8`).
 */

import React from 'react';

export interface CraftIconProps {
  size?: number;
  className?: string;
}

const INK = '#2b163e';

function iconClass(className?: string): string {
  return className ? `craft-svg-icon ${className}` : 'craft-svg-icon';
}

/** Lokomotif uap 2.5D merah-emas lengkap dengan cerobong, kepulan uap, kabin & 2 roda kuningan */
export const IconSteamTrain: React.FC<CraftIconProps> = ({ size = 18, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Kepulan uap kecil */}
    <path
      d="M4.3 7.2 C3.4 5.5 4.8 3.9 6.5 4.4 C7.3 3.0 9.8 3.1 10.4 4.8 C11.7 5.2 11.5 7.2 10.0 7.4 L5.0 7.4 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Cerobong asap */}
    <path
      d="M6.4 13.0 L5.8 8.6 L9.6 8.6 L9.0 13.0 Z"
      fill="#4b2d7d"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <rect
      x="5.1"
      y="7.3"
      width="5.2"
      height="1.9"
      rx="0.95"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.6"
    />
    {/* Kubah uap kuningan */}
    <path
      d="M11.2 12.6 C11.2 9.8 14.8 9.8 14.8 12.6 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Ketel uap merah kerajaan */}
    <rect
      x="4.8"
      y="12.2"
      width="12.2"
      height="7.3"
      rx="2.4"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.9"
    />
    <rect x="6.4" y="13.5" width="8.6" height="1.6" rx="0.8" fill="#ff8ea0" />
    <line x1="10.4" y1="12.8" x2="10.4" y2="19.0" stroke="#ffcf56" strokeWidth="1.5" />
    {/* Lampu depan & penghalau rel emas */}
    <circle cx="4.6" cy="14.7" r="1.55" fill="#fff3ad" stroke={INK} strokeWidth="1.5" />
    <polygon
      points="4.8,17.2 2.2,21.0 5.4,21.0"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Kabin masinis & atap indigo */}
    <rect
      x="15.4"
      y="8.8"
      width="8.4"
      height="10.8"
      rx="1.4"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.9"
    />
    <path
      d="M14.2 9.2 Q19.6 6.2 25.0 9.2 L24.2 10.6 L15.0 10.6 Z"
      fill="#4b2d7d"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Jendela kaca langit */}
    <rect
      x="17.5"
      y="11.3"
      width="4.2"
      height="3.8"
      rx="0.9"
      fill="#5ad2f8"
      stroke={INK}
      strokeWidth="1.5"
    />
    <path d="M18.4 14.2 L20.4 12.1" stroke="#fffdf7" strokeWidth="1.2" strokeLinecap="round" />
    {/* Rangka bawah */}
    <rect
      x="4.4"
      y="18.7"
      width="20.4"
      height="2.5"
      rx="1.1"
      fill="#4b2d7d"
      stroke={INK}
      strokeWidth="1.8"
    />
    {/* Dua roda kuningan + batang penggerak */}
    <circle cx="9.2" cy="21.9" r="3.1" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />
    <circle cx="19.3" cy="21.4" r="3.6" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />
    <line x1="9.2" y1="21.9" x2="19.3" y2="21.4" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    <line x1="9.2" y1="21.9" x2="19.3" y2="21.4" stroke="#fff4bd" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="9.2" cy="21.9" r="1.05" fill="#fffdf7" stroke={INK} strokeWidth="1.1" />
    <circle cx="19.3" cy="21.4" r="1.25" fill="#eb324e" stroke={INK} strokeWidth="1.1" />
  </svg>
);

/** Istana kerajaan mini dengan menara tengah indigo, menara kembar merah & gerbang lengkung */
export const IconCastle: React.FC<CraftIconProps> = ({ size = 18, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Panji emas di puncak */}
    <path
      d="M14.0 2.4 L18.6 3.7 L14.0 5.1 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Menara utama tengah */}
    <rect
      x="10.2"
      y="9.6"
      width="7.6"
      height="14.8"
      fill="#f5e6cb"
      stroke={INK}
      strokeWidth="1.9"
    />
    {/* Atap runcing tengah indigo */}
    <polygon
      points="9.0,10.2 14.0,3.4 19.0,10.2"
      fill="#4b2d7d"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <polygon points="10.7,9.4 14.0,4.9 14.0,9.4" fill="#764dc2" />
    {/* Jendela langit menara tengah */}
    <path
      d="M12.6 13.8 L12.6 12.1 A1.4 1.4 0 0 1 15.4 12.1 L15.4 13.8 Z"
      fill="#5ad2f8"
      stroke={INK}
      strokeWidth="1.3"
    />
    {/* Menara kembar kiri & kanan */}
    <rect x="4.0" y="12.6" width="4.8" height="11.8" fill="#fffdf7" stroke={INK} strokeWidth="1.9" />
    <rect x="19.2" y="12.6" width="4.8" height="11.8" fill="#fffdf7" stroke={INK} strokeWidth="1.9" />
    <polygon
      points="2.8,13.0 6.4,7.0 10.0,13.0"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <polygon
      points="18.0,13.0 21.6,7.0 25.2,13.0"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {/* Dinding penghubung + benteng kecil */}
    <path
      d="M8.0 16.4 L8.0 14.8 L10.3 14.8 L10.3 16.2 L12.7 16.2 L12.7 14.8 L15.3 14.8 L15.3 16.2 L17.7 16.2 L17.7 14.8 L20.0 14.8 L20.0 24.4 L8.0 24.4 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {/* Gerbang lengkung emas-kayu */}
    <path
      d="M11.3 24.4 L11.3 19.8 A2.7 2.7 0 0 1 16.7 19.8 L16.7 24.4 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <line x1="14.0" y1="17.4" x2="14.0" y2="24.2" stroke={INK} strokeWidth="1.4" />
    {/* Pondasi dasar */}
    <rect x="2.8" y="23.6" width="22.4" height="2.2" rx="1.1" fill="#ffcf56" stroke={INK} strokeWidth="1.7" />
  </svg>
);

/** Mahkota emas 3 puncak bertatahkan batu rubi & kecubung */
export const IconRoyalCrown: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4.4 20.6 L3.2 10.6 L9.4 14.8 L14.0 7.0 L18.6 14.8 L24.8 10.6 L23.6 20.6 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M5.4 19.4 L4.7 12.6 L9.5 16.0 L14.0 8.9 L14.0 19.4 Z" fill="#fff3ad" opacity="0.7" />
    <rect
      x="4.2"
      y="19.2"
      width="19.6"
      height="4.4"
      rx="1.8"
      fill="#e59b1d"
      stroke={INK}
      strokeWidth="2"
    />
    {/* Mutiara ujung */}
    <circle cx="3.3" cy="9.3" r="1.9" fill="#fff6be" stroke={INK} strokeWidth="1.7" />
    <circle cx="14.0" cy="5.8" r="2.1" fill="#fff6be" stroke={INK} strokeWidth="1.7" />
    <circle cx="24.7" cy="9.3" r="1.9" fill="#fff6be" stroke={INK} strokeWidth="1.7" />
    {/* Permata rubi tengah & kecubung sisi */}
    <polygon
      points="14.0,12.2 16.4,15.2 14.0,18.0 11.6,15.2"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="8.6" cy="21.4" r="1.45" fill="#764dc2" stroke={INK} strokeWidth="1.3" />
    <circle cx="14.0" cy="21.4" r="1.55" fill="#48db9e" stroke={INK} strokeWidth="1.3" />
    <circle cx="19.4" cy="21.4" r="1.45" fill="#764dc2" stroke={INK} strokeWidth="1.3" />
  </svg>
);

/** Awan krem lembut berjahit benang emas putus-putus dengan kilau bintang */
export const IconGoldCloud: React.FC<CraftIconProps> = ({ size = 18, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Siluet awan krem */}
    <path
      d="M7.2 22.0 C4.3 22.0 2.4 19.9 2.4 17.2 C2.4 14.9 4.0 13.0 6.2 12.6 C6.7 9.3 9.5 6.8 12.9 6.8 C15.8 6.8 18.2 8.6 19.0 11.2 C19.6 11.0 20.2 10.9 20.8 10.9 C23.5 10.9 25.6 13.1 25.6 15.8 C25.6 19.1 23.2 22.0 19.8 22.0 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Bayangan langit lembut di bawah awan */}
    <path
      d="M4.8 18.6 C5.8 20.1 7.3 20.7 9.4 20.7 L19.4 20.7 C21.8 20.7 23.4 19.4 24.0 17.6 C22.5 18.7 20.8 19.2 18.8 19.2 L8.8 19.2 C7.2 19.2 5.9 19.0 4.8 18.6 Z"
      fill="#c9ecff"
    />
    {/* Jahitan bordir emas putus-putus di dalam lekukan awan */}
    <path
      d="M7.7 19.6 C5.8 19.6 4.7 18.4 4.7 16.9 C4.7 15.6 5.8 14.5 7.4 14.4 C8.0 11.4 10.2 9.2 12.9 9.2 C15.1 9.2 16.9 10.6 17.5 12.8 C18.5 12.6 19.6 12.7 20.6 13.0 C22.3 13.3 23.3 14.6 23.3 16.0 C23.3 18.1 21.7 19.6 19.4 19.6 Z"
      stroke="#e59c1a"
      strokeWidth="1.5"
      strokeDasharray="2.4 2.2"
      strokeLinecap="round"
    />
    {/* Kilau bintang emas kecil */}
    <path
      d="M22.5 3.6 L23.4 5.7 L25.5 6.6 L23.4 7.5 L22.5 9.6 L21.6 7.5 L19.5 6.6 L21.6 5.7 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

/** Hati dongeng merah-koral berfaset dengan kilap & pinggiran jahit emas */
export const IconStoryHeart: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M14.0 24.4 C14.0 24.4 3.4 17.6 3.4 10.4 C3.4 6.6 6.3 4.0 9.6 4.0 C11.7 4.0 13.3 5.2 14.0 6.8 C14.7 5.2 16.3 4.0 18.4 4.0 C21.7 4.0 24.6 6.6 24.6 10.4 C24.6 17.6 14.0 24.4 14.0 24.4 Z"
      fill="#eb324e"
    />
    {/* Faset bayangan sisi kanan */}
    <path
      d="M14.0 6.8 C14.7 5.2 16.3 4.0 18.4 4.0 C21.7 4.0 24.6 6.6 24.6 10.4 C24.6 17.6 14.0 24.4 14.0 24.4 Z"
      fill="#c91d3b"
      opacity="0.55"
    />
    {/* Faset terang sisi kiri atas */}
    <path
      d="M5.2 10.3 C5.2 7.6 7.3 5.7 9.6 5.7 C11.3 5.7 12.6 6.6 13.4 8.0 C11.2 9.4 9.0 12.8 8.4 16.6 C6.4 14.6 5.2 12.5 5.2 10.3 Z"
      fill="#ff7288"
      opacity="0.7"
    />
    {/* Jahitan tepi emas lembut */}
    <path
      d="M14.0 21.7 C14.0 21.7 5.8 16.3 5.8 10.5 C5.8 8.0 7.6 6.2 9.7 6.2 C11.4 6.2 12.9 7.3 14.0 9.0 C15.1 7.3 16.6 6.2 18.3 6.2 C20.4 6.2 22.2 8.0 22.2 10.5 C22.2 16.3 14.0 21.7 14.0 21.7 Z"
      stroke="#ffe699"
      strokeWidth="1.25"
      strokeDasharray="2.2 2.2"
      strokeLinecap="round"
    />
    {/* Garis tinta luar */}
    <path
      d="M14.0 24.4 C14.0 24.4 3.4 17.6 3.4 10.4 C3.4 6.6 6.3 4.0 9.6 4.0 C11.7 4.0 13.3 5.2 14.0 6.8 C14.7 5.2 16.3 4.0 18.4 4.0 C21.7 4.0 24.6 6.6 24.6 10.4 C24.6 17.6 14.0 24.4 14.0 24.4 Z"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Kilau kaca */}
    <ellipse
      cx="8.6"
      cy="9.2"
      rx="2.1"
      ry="1.15"
      transform="rotate(-32 8.6 9.2)"
      fill="#fffdf7"
    />
  </svg>
);

/** Jurnal kulit petualangan zamrud-emas dengan pita pembatas merah & pengait kuningan */
export const IconSaveJournal: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Pita pembatas merah */}
    <path
      d="M13.8 21.2 L13.8 26.2 L15.8 24.7 L17.8 26.2 L17.8 21.2 Z"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Blok halaman krem */}
    <rect
      x="6.4"
      y="4.8"
      width="16.4"
      height="18.6"
      rx="2.2"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.9"
    />
    {/* Sampul kulit zamrud */}
    <rect
      x="4.8"
      y="3.4"
      width="16.4"
      height="18.2"
      rx="2.1"
      fill="#39cb8e"
      stroke={INK}
      strokeWidth="2"
    />
    {/* Punggung buku zamrud gelap */}
    <path
      d="M6.9 3.4 L8.6 3.4 L8.6 21.6 L6.9 21.6 C5.7 21.6 4.8 20.7 4.8 19.5 L4.8 5.5 C4.8 4.3 5.7 3.4 6.9 3.4 Z"
      fill="#1b8259"
      stroke={INK}
      strokeWidth="1.9"
    />
    {/* Cap bintang emas di sampul */}
    <path
      d="M14.3 8.4 L15.3 10.9 L17.8 11.9 L15.3 12.9 L14.3 15.4 L13.3 12.9 L10.8 11.9 L13.3 10.9 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Pengait kuningan sisi kanan */}
    <rect
      x="18.0"
      y="10.2"
      width="5.6"
      height="4.4"
      rx="1.6"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.8"
    />
    <circle cx="21.0" cy="12.4" r="0.95" fill={INK} />
  </svg>
);

/** Labu kaca alkimia berisi ramuan toska bercahaya & gelembung */
export const IconAlchemyFlask: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Gelembung melayang di atas bibir labu */}
    <circle cx="17.2" cy="3.2" r="1.45" fill="#5ad2f8" stroke={INK} strokeWidth="1.4" />
    {/* Badan kaca labu bulat */}
    <path
      d="M11.2 6.2 L11.2 10.8 C7.6 12.0 5.4 14.9 5.4 18.2 C5.4 22.5 9.0 25.0 14.0 25.0 C19.0 25.0 22.6 22.5 22.6 18.2 C22.6 14.9 20.4 12.0 16.8 10.8 L16.8 6.2 Z"
      fill="#e5f8ff"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Cairan eliksir toska-zamrud */}
    <path
      d="M6.8 17.5 Q10.4 15.8 14.0 17.5 Q17.6 19.2 21.2 17.5 C21.5 21.2 18.3 23.6 14.0 23.6 C9.7 23.6 6.5 21.2 6.8 17.5 Z"
      fill="#48db9e"
    />
    <path
      d="M7.0 17.6 Q10.4 15.9 14.0 17.5 Q17.6 19.1 21.0 17.6"
      stroke="#5ad2f8"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Gelembung di dalam cairan */}
    <circle cx="11.6" cy="20.7" r="1.35" fill="#d9fff4" />
    <circle cx="16.0" cy="19.6" r="1.05" fill="#fffdf7" />
    <circle cx="14.2" cy="14.6" r="1.0" fill="#5ad2f8" />
    {/* Kilau kaca sisi kiri */}
    <path
      d="M8.3 15.4 C7.7 17.0 7.9 19.0 9.0 20.4"
      stroke="#fffdf7"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    {/* Garis tinta ulang agar kontur cairan rapi */}
    <path
      d="M11.2 6.2 L11.2 10.8 C7.6 12.0 5.4 14.9 5.4 18.2 C5.4 22.5 9.0 25.0 14.0 25.0 C19.0 25.0 22.6 22.5 22.6 18.2 C22.6 14.9 20.4 12.0 16.8 10.8 L16.8 6.2 Z"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Bibir tutup emas */}
    <rect
      x="9.5"
      y="4.2"
      width="9.0"
      height="2.7"
      rx="1.35"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.8"
    />
  </svg>
);

/** Panah putar balik kompas emas dengan paku keling kuningan di tengah */
export const IconCompassRewind: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Pita panah melingkar emas */}
    <path
      d="M8.4 19.9 A8.8 8.8 0 1 0 7.7 8.4 L5.5 6.4 L4.4 13.6 L11.5 12.1 L9.8 10.5 A5.5 5.5 0 1 1 10.5 17.7 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.95"
      strokeLinejoin="round"
    />
    {/* Kilap emas bagian kanan atas */}
    <path
      d="M15.4 6.5 A7.1 7.1 0 0 1 21.5 12.6"
      stroke="#fff6c7"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {/* Paku keling kompas di tengah */}
    <circle cx="14.6" cy="14.2" r="3.1" fill="#eb324e" stroke={INK} strokeWidth="1.8" />
    <circle cx="14.6" cy="14.2" r="1.15" fill="#fff4bd" />
  </svg>
);

/** Pintu pondok dongeng kayu melengkung dengan gagang emas */
export const IconHomeDoor: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Dinding pondok krem */}
    <rect
      x="5.6"
      y="11.6"
      width="16.8"
      height="12.6"
      rx="1.6"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="2"
    />
    {/* Atap miring merah dongeng */}
    <path
      d="M2.6 13.4 L14.0 3.8 L25.4 13.4 Z"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Jendela loteng bulat */}
    <circle cx="14.0" cy="9.4" r="1.65" fill="#5ad2f8" stroke={INK} strokeWidth="1.4" />
    {/* Pintu kayu melengkung */}
    <path
      d="M9.6 24.2 L9.6 17.6 A4.4 4.4 0 0 1 18.4 17.6 L18.4 24.2 Z"
      fill="#e3973b"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <line x1="14.0" y1="13.5" x2="14.0" y2="24.0" stroke="#995816" strokeWidth="1.2" />
    {/* Gagang emas */}
    <circle cx="16.2" cy="19.3" r="1.35" fill="#ffcf56" stroke={INK} strokeWidth="1.3" />
    {/* Undakan batu depan */}
    <rect
      x="4.2"
      y="23.4"
      width="19.6"
      height="2.4"
      rx="1.2"
      fill="#e8d6b8"
      stroke={INK}
      strokeWidth="1.7"
    />
  </svg>
);

/** Tanda kurang tebal bergaya enamel */
export const IconZoomMinus: React.FC<CraftIconProps> = ({ size = 15, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <rect
      x="4.4"
      y="11.1"
      width="19.2"
      height="5.8"
      rx="2.9"
      fill={INK}
    />
    <rect x="6.9" y="13.0" width="14.2" height="2.0" rx="1.0" fill="#ffcf56" />
  </svg>
);

/** Tanda tambah tebal bergaya enamel */
export const IconZoomPlus: React.FC<CraftIconProps> = ({ size = 15, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M11.1 7.3 C11.1 5.7 12.4 4.4 14.0 4.4 C15.6 4.4 16.9 5.7 16.9 7.3 L16.9 11.1 L20.7 11.1 C22.3 11.1 23.6 12.4 23.6 14.0 C23.6 15.6 22.3 16.9 20.7 16.9 L16.9 16.9 L16.9 20.7 C16.9 22.3 15.6 23.6 14.0 23.6 C12.4 23.6 11.1 22.3 11.1 20.7 L11.1 16.9 L7.3 16.9 C5.7 16.9 4.4 15.6 4.4 14.0 C4.4 12.4 5.7 11.1 7.3 11.1 L11.1 11.1 Z"
      fill={INK}
    />
    <path
      d="M13.0 7.0 L15.0 7.0 L15.0 13.0 L21.0 13.0 L21.0 15.0 L15.0 15.0 L15.0 21.0 L13.0 21.0 L13.0 15.0 L7.0 15.0 L7.0 13.0 L13.0 13.0 Z"
      fill="#ffcf56"
    />
  </svg>
);

/** Peta pulau perkamen lipat 3 panel dengan jalur emas mini */
export const IconWorldMap: React.FC<CraftIconProps> = ({ size = 17, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Tiga panel perkamen lipat */}
    <polygon
      points="3.0,7.2 10.4,4.8 10.4,21.2 3.0,23.6"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <polygon
      points="10.4,4.8 17.6,7.2 17.6,23.6 10.4,21.2"
      fill="#f2e0ba"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <polygon
      points="17.6,7.2 25.0,4.8 25.0,21.2 17.6,23.6"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {/* Laut biru muda & pulau zamrud mini */}
    <path
      d="M4.8 14.8 C6.4 11.2 9.4 10.2 12.2 11.6 C14.6 12.8 16.0 10.2 18.8 10.8 C21.2 11.4 23.0 13.8 22.8 16.6 C20.4 18.6 16.8 18.8 14.0 17.4 C11.4 16.2 7.8 18.6 4.8 17.4 Z"
      fill="#48db9e"
      opacity="0.82"
    />
    <ellipse cx="7.4" cy="18.6" rx="2.0" ry="1.1" fill="#5ad2f8" />
    <ellipse cx="21.0" cy="17.2" rx="1.8" ry="1.1" fill="#5ad2f8" />
    {/* Garis lipatan ulang ringan */}
    <line x1="10.4" y1="5.3" x2="10.4" y2="20.7" stroke={INK} strokeWidth="1.5" />
    <line x1="17.6" y1="7.7" x2="17.6" y2="23.1" stroke={INK} strokeWidth="1.5" />
    {/* Jalur emas-merah menuju tujuan */}
    <path
      d="M6.4 16.4 Q11.4 11.8 14.8 14.8 T21.2 11.4"
      stroke="#eb324e"
      strokeWidth="1.7"
      strokeDasharray="2.3 1.8"
      strokeLinecap="round"
    />
    <circle cx="21.4" cy="11.2" r="1.9" fill="#ffcf56" stroke={INK} strokeWidth="1.4" />
  </svg>
);

/** Lencana andalan Lokasi Dedot: kompas kuningan berbidik membingkai siluet lokomotif merah */
export const IconLocateDedot: React.FC<CraftIconProps> = ({ size = 26, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Penunjuk arah mata angin & garis bidik kompas */}
    <polygon
      points="16.0,1.4 18.7,6.2 13.3,6.2"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <rect x="14.5" y="25.8" width="3.0" height="4.4" rx="1.3" fill="#ffcf56" stroke={INK} strokeWidth="1.6" />
    <rect x="1.8" y="14.5" width="4.4" height="3.0" rx="1.3" fill="#ffcf56" stroke={INK} strokeWidth="1.6" />
    <rect x="25.8" y="14.5" width="4.4" height="3.0" rx="1.3" fill="#ffcf56" stroke={INK} strokeWidth="1.6" />

    {/* Cincin kuningan kompas */}
    <circle cx="16" cy="16" r="11.0" fill="#ffcf56" stroke={INK} strokeWidth="2.1" />
    <circle cx="16" cy="16" r="8.4" fill="#e6f7ff" stroke={INK} strokeWidth="1.6" />

    {/* Tanda bidik tipis di dalam kaca kompas */}
    <line x1="16" y1="8.2" x2="16" y2="10.2" stroke="#218cc4" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="16" y1="21.8" x2="16" y2="23.8" stroke="#218cc4" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="8.2" y1="16" x2="9.6" y2="16" stroke="#218cc4" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="22.4" y1="16" x2="23.8" y2="16" stroke="#218cc4" strokeWidth="1.4" strokeLinecap="round" />

    {/* Siluet miniatur Kereta Ekspres Dedot di pusat bidikan */}
    <circle cx="12.2" cy="11.2" r="1.2" fill="#fffdf7" stroke={INK} strokeWidth="1.0" />
    <rect x="11.4" y="12.2" width="2.1" height="3.0" rx="0.5" fill="#4b2d7d" stroke={INK} strokeWidth="1.2" />
    <rect x="10.6" y="14.5" width="6.8" height="4.4" rx="1.2" fill="#eb324e" stroke={INK} strokeWidth="1.35" />
    <rect x="16.4" y="12.4" width="5.2" height="6.5" rx="1.0" fill="#eb324e" stroke={INK} strokeWidth="1.35" />
    <path
      d="M15.8 12.6 Q19.0 10.8 22.2 12.6 Z"
      fill="#4b2d7d"
      stroke={INK}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect x="17.7" y="13.8" width="2.5" height="2.2" rx="0.5" fill="#ffcf56" stroke={INK} strokeWidth="1.0" />
    <polygon points="10.6,17.2 9.1,19.4 11.1,19.4" fill="#ffcf56" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
    <circle cx="13.2" cy="19.8" r="1.9" fill="#ffcf56" stroke={INK} strokeWidth="1.3" />
    <circle cx="19.2" cy="19.6" r="2.2" fill="#ffcf56" stroke={INK} strokeWidth="1.3" />
    <circle cx="19.2" cy="19.6" r="0.7" fill="#eb324e" />
  </svg>
);

/** Segitiga panji siap tempuh (status selectable) */
export const IconStatusReady: React.FC<CraftIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M7.6 5.2 L23.4 14.0 L7.6 22.8 Z"
      fill="#fff6cc"
      stroke={INK}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M9.4 14.0 L20.2 14.0 L9.4 20.0 Z" fill="#ffcf56" />
  </svg>
);

/** Silang rel besi (status berbeda jalur / skipped) */
export const IconStatusSkipped: React.FC<CraftIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M7.8 4.8 L14.0 11.0 L20.2 4.8 L23.2 7.8 L17.0 14.0 L23.2 20.2 L20.2 23.2 L14.0 17.0 L7.8 23.2 L4.8 20.2 L11.0 14.0 L4.8 7.8 Z"
      fill="#fff4de"
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M8.0 8.0 L20.0 20.0 M20.0 8.0 L8.0 20.0" stroke="#eb324e" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Gembok kuningan ukir (status terkunci) */
export const IconStatusLocked: React.FC<CraftIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Busur besi gembok */}
    <path
      d="M9.4 12.6 L9.4 9.2 A4.6 4.6 0 0 1 18.6 9.2 L18.6 12.6"
      stroke={INK}
      strokeWidth="5.0"
      strokeLinecap="round"
    />
    <path
      d="M9.4 12.6 L9.4 9.2 A4.6 4.6 0 0 1 18.6 9.2 L18.6 12.6"
      stroke="#dbe8f5"
      strokeWidth="2.0"
      strokeLinecap="round"
    />
    {/* Badan gembok kuningan */}
    <rect
      x="5.6"
      y="12.0"
      width="16.8"
      height="12.4"
      rx="3.2"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="2.1"
    />
    <rect x="8.0" y="13.7" width="12.0" height="1.8" rx="0.9" fill="#fff4be" />
    {/* Lubang kunci */}
    <circle cx="14.0" cy="17.2" r="1.75" fill={INK} />
    <path d="M13.1 18.4 L12.5 21.5 L15.5 21.5 L14.9 18.4 Z" fill={INK} />
  </svg>
);

/** Centang tebal zamrud-krem (status selesai / konvergen) */
export const IconStatusCleared: React.FC<CraftIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4.6 14.8 L11.2 21.8 L23.8 8.2 L20.6 5.2 L11.2 15.2 L7.8 11.8 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M11.3 17.5 L20.8 7.5" stroke="#48db9e" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Bintang kilau 4 sudut emas */
export const IconSparkleStar: React.FC<CraftIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M14.0 2.4 C15.4 9.2 18.8 12.6 25.6 14.0 C18.8 15.4 15.4 18.8 14.0 25.6 C12.6 18.8 9.2 15.4 2.4 14.0 C9.2 12.6 12.6 9.2 14.0 2.4 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M14.0 5.8 C14.6 10.0 13.0 12.2 6.8 14.0 C11.4 13.6 13.4 11.6 14.0 5.8 Z"
      fill="#fff8cc"
    />
    <circle cx="14.0" cy="14.0" r="1.4" fill="#fffdf7" />
  </svg>
);

/** Bintang tingkat kesulitan 5 sudut emas */
export const IconStar: React.FC<CraftIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M14.0 3.0 L17.4 9.8 L24.8 10.9 L19.4 16.1 L20.7 23.5 L14.0 20.0 L7.3 23.5 L8.6 16.1 L3.2 10.9 L10.6 9.8 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="14.0,6.0 16.0,10.6 14.0,15.6 10.0,12.0" fill="#fff6c7" opacity="0.75" />
  </svg>
);

/** Silang tutup membulat tegas */
export const IconCloseX: React.FC<CraftIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M7.6 5.2 L14.0 11.6 L20.4 5.2 L22.8 7.6 L16.4 14.0 L22.8 20.4 L20.4 22.8 L14.0 16.4 L7.6 22.8 L5.2 20.4 L11.6 14.0 L5.2 7.6 Z"
      fill={INK}
    />
    <path d="M8.6 8.6 L19.4 19.4 M19.4 8.6 L8.6 19.4" stroke="#eb324e" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Panah berangkat tegas mengarah ke kanan */
export const IconArrowGo: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4.2 11.0 L14.4 11.0 L14.4 6.4 L24.2 14.0 L14.4 21.6 L14.4 17.0 L4.2 17.0 Z"
      fill={INK}
      stroke={INK}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M6.4 13.4 L16.2 13.4 L16.2 10.4 L20.8 14.0 L16.2 17.6 L16.2 14.6 L6.4 14.6 Z"
      fill="#fff3b5"
    />
  </svg>
);

/** Bioma W1 · Padang Mainan: bukit zamrud cerah, matahari emas, pohon dongeng & pondok merah mini */
export const IconBiomeMeadow: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Matahari pagi emas + sinar pendek */}
    <line x1="20.4" y1="2.2" x2="20.4" y2="3.7" stroke="#e59a18" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="25.2" y1="7.2" x2="23.8" y2="7.2" stroke="#e59a18" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="24.0" y1="3.6" x2="22.9" y2="4.7" stroke="#e59a18" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="20.2" cy="7.4" r="3.2" fill="#ffcf56" stroke={INK} strokeWidth="1.7" />
    <circle cx="19.3" cy="6.6" r="1.0" fill="#fff8cc" />
    {/* Bukit padang rumput belakang */}
    <path
      d="M2.6 21.2 Q9.0 13.4 16.6 17.4 Q21.2 19.6 25.4 16.2 L25.4 24.4 L2.6 24.4 Z"
      fill="#74c944"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Bukit zamrud depan */}
    <path
      d="M2.6 24.4 L2.6 20.2 Q10.2 16.6 18.2 20.4 Q22.0 22.0 25.4 20.0 L25.4 24.4 Z"
      fill="#278a42"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Pohon mainan rimbun di bukit kiri */}
    <rect x="7.5" y="13.8" width="2.4" height="5.2" rx="0.8" fill="#8f5122" stroke={INK} strokeWidth="1.5" />
    <path
      d="M8.7 5.6 C5.7 5.6 4.0 8.1 4.8 10.6 C4.1 12.6 5.8 14.8 8.7 14.8 C11.6 14.8 13.3 12.6 12.6 10.6 C13.4 8.1 11.7 5.6 8.7 5.6 Z"
      fill="#38b24c"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M6.8 8.6 C7.2 7.4 8.2 7.0 9.4 7.3" stroke="#b3f783" strokeWidth="1.5" strokeLinecap="round" />
    {/* Pondok dongeng mini atap merah di bukit kanan */}
    <rect x="16.4" y="15.4" width="6.2" height="5.0" rx="0.8" fill="#fffdf7" stroke={INK} strokeWidth="1.6" />
    <polygon
      points="15.2,16.0 19.5,11.6 23.8,16.0"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <rect x="18.6" y="17.6" width="1.8" height="2.8" rx="0.5" fill="#ffcf56" stroke={INK} strokeWidth="1.1" />
    {/* Bunga daisy kecil di padang depan */}
    <circle cx="12.6" cy="21.4" r="1.4" fill="#fffdf7" stroke={INK} strokeWidth="1.0" />
    <circle cx="12.6" cy="21.4" r="0.6" fill="#ffcf56" />
  </svg>
);

/** Bioma W2 · Kincir & Gurun: kincir angin kayu berlayar emas, tebing ngarai merah & kaktus sabana */
export const IconBiomeCanyon: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Tebing meja ngarai terakota di latar kanan */}
    <path
      d="M14.2 22.8 L15.8 13.6 L18.2 12.2 L23.4 12.2 L25.4 22.8 Z"
      fill="#c76824"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M16.4 14.0 L22.8 14.0" stroke="#f5b462" strokeWidth="1.6" strokeLinecap="round" />
    {/* Gumuk sabana keemasan depan */}
    <path
      d="M2.4 24.4 L2.4 20.6 Q10.6 17.6 18.2 20.4 Q22.0 21.8 25.6 19.8 L25.6 24.4 Z"
      fill="#e6ae3c"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Menara kincir angin kayu di sisi kiri */}
    <path
      d="M7.0 21.6 L8.4 11.4 L12.4 11.4 L13.8 21.6 Z"
      fill="#fff6df"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M7.6 11.8 Q10.4 8.0 13.2 11.8 Z"
      fill="#eb324e"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <rect x="9.6" y="17.2" width="1.8" height="3.8" rx="0.7" fill="#9c4c1c" stroke={INK} strokeWidth="1.1" />
    {/* 4 Bilah kipas kincir angin kuningan */}
    <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
      <polygon points="10.4,11.0 5.4,4.6 7.4,3.4 11.2,10.2" fill="#ffcf56" />
      <polygon points="10.4,11.0 16.6,5.8 17.8,7.6 11.2,11.8" fill="#fff4bd" />
      <polygon points="10.4,11.0 15.6,17.2 13.8,18.4 9.6,11.8" fill="#ffcf56" />
      <polygon points="10.4,11.0 4.2,16.0 3.0,14.2 9.6,10.2" fill="#fff4bd" />
    </g>
    <circle cx="10.4" cy="11.0" r="1.9" fill="#eb324e" stroke={INK} strokeWidth="1.5" />
    {/* Kaktus gurun mungil di sisi kanan */}
    <path
      d="M20.6 21.4 L20.6 15.8 M20.6 18.6 L18.8 18.6 L18.8 17.0 M20.6 17.6 L22.4 17.6 L22.4 16.0"
      stroke={INK}
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20.6 21.4 L20.6 15.8 M20.6 18.6 L18.8 18.6 L18.8 17.0 M20.6 17.6 L22.4 17.6 L22.4 16.0"
      stroke="#58b85a"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Bioma W3 · Salju & Maple: puncak gunung salju biru-es berdampingan dengan daun maple gugur */
export const IconBiomeSnowMaple: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Puncak gunung alpen biru-frost di kiri */}
    <polygon
      points="2.6,23.8 10.6,5.8 18.6,23.8"
      fill="#3f85c4"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {/* Faset bayangan biru tua sisi kanan gunung */}
    <polygon points="10.6,6.8 10.6,23.0 17.6,23.0" fill="#2c639c" opacity="0.55" />
    {/* Tudung salju putih berkilau */}
    <path
      d="M10.6 5.8 L7.0 13.8 L9.1 12.6 L10.6 14.3 L12.2 12.5 L14.2 13.8 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Kristal salju mungil di kiri atas */}
    <path
      d="M4.8 4.4 L4.8 8.4 M2.8 6.4 L6.8 6.4 M3.5 5.1 L6.1 7.7 M6.1 5.1 L3.5 7.7"
      stroke="#5ad2f8"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Daun Maple musim gugur jingga-merah di kanan depan */}
    <path
      d="M19.0 24.4 L19.0 21.0"
      stroke={INK}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M19.0 8.8 L20.6 12.2 L23.8 11.2 L22.4 14.4 L25.4 15.8 L22.2 17.8 L23.0 20.6 L19.0 19.4 L15.0 20.6 L15.8 17.8 L12.6 15.8 L15.6 14.4 L14.2 11.2 L17.4 12.2 Z"
      fill="#d96b27"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Kilau kuning-jingga tulang daun maple */}
    <path
      d="M19.0 11.8 L19.0 18.6 M19.0 16.0 L16.2 14.8 M19.0 16.0 L21.8 14.8"
      stroke="#ffdf75"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

/** Bioma W4 · Laguna & Senja: mentari senja ungu-koral, ombak toska bergulung & kipas karang */
export const IconBiomeLagoon: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Cakrawala senja lavender */}
    <path
      d="M4.0 15.2 A10.2 10.2 0 0 1 24.0 15.2 Z"
      fill="#764ec2"
      stroke={INK}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Matahari senja hangat di atas cakrawala */}
    <circle cx="14.0" cy="11.8" r="4.1" fill="#ffcf56" stroke={INK} strokeWidth="1.7" />
    <path d="M11.6 11.2 A2.6 2.6 0 0 1 15.6 9.5" stroke="#fff9d6" strokeWidth="1.3" strokeLinecap="round" />
    {/* Bintang senja kecil */}
    <circle cx="21.6" cy="6.2" r="1.3" fill="#ffdf75" stroke={INK} strokeWidth="1.1" />
    {/* Cabang karang koral merah-muda di kanan */}
    <path
      d="M21.4 20.6 L21.4 14.4 M21.4 17.6 L19.4 15.6 M21.4 16.6 L23.6 14.8"
      stroke={INK}
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M21.4 20.6 L21.4 14.4 M21.4 17.6 L19.4 15.6 M21.4 16.6 L23.6 14.8"
      stroke="#ff7890"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Ombak laguna toska bergulung */}
    <path
      d="M2.6 23.6 L2.6 18.2 C5.2 14.2 10.8 13.6 13.2 16.6 C11.4 16.4 10.2 17.4 10.8 18.8 C13.2 19.6 16.8 18.4 20.2 19.6 C22.4 20.4 24.2 19.4 25.4 18.4 L25.4 23.6 Z"
      fill="#158580"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Puncak buih ombak zamrud-krem */}
    <path
      d="M4.6 18.8 C6.8 16.0 9.6 15.5 11.4 16.4"
      stroke="#96fff2"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M6.4 21.5 Q11.4 20.2 16.4 21.6 Q20.4 22.6 23.6 21.2"
      stroke="#48db9e"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** Bioma W5 · Puncak Kristal: gugusan tiga menara kristal kecubung berfaset & bintang emas */
export const IconBiomeCrystal: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Kristal samping kiri */}
    <polygon
      points="6.2,10.6 9.8,12.8 11.4,23.6 5.4,23.6 3.6,15.6"
      fill="#6b38b8"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon points="6.2,11.6 7.8,14.8 7.8,22.6 6.0,22.6 4.6,15.8" fill="#b485ff" opacity="0.7" />
    {/* Kristal samping kanan */}
    <polygon
      points="21.8,11.2 24.4,16.0 22.6,23.6 16.6,23.6 18.0,13.4"
      fill="#7f4ad1"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon points="21.4,12.4 23.2,16.2 21.6,22.6 19.6,22.6 20.0,15.0" fill="#4d2587" opacity="0.6" />
    {/* Menara kristal utama tengah */}
    <polygon
      points="14.0,3.4 18.6,10.6 17.4,24.0 10.6,24.0 9.4,10.6"
      fill="#7f4ad1"
      stroke={INK}
      strokeWidth="2.0"
      strokeLinejoin="round"
    />
    {/* Faset terang kiri & gelap kanan */}
    <polygon points="14.0,4.8 14.0,23.0 11.4,23.0 10.4,10.8" fill="#cba6ff" />
    <polygon points="14.0,4.8 17.5,10.8 16.5,23.0 14.0,23.0" fill="#4d2587" opacity="0.72" />
    <line x1="14.0" y1="4.4" x2="14.0" y2="23.2" stroke="#f7eaff" strokeWidth="1.15" />
    {/* Kilau bintang emas puncak */}
    <path
      d="M22.2 3.2 L23.1 5.4 L25.3 6.3 L23.1 7.2 L22.2 9.4 L21.3 7.2 L19.1 6.3 L21.3 5.4 Z"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

/** Gembok Awan: awan mutiara lembut memeluk gembok kuningan untuk wilayah yang tertutup Kabut Awan */
export const IconCloudPadlock: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={iconClass(className)}
    aria-hidden="true"
    focusable="false"
  >
    {/* Awan mutiara empuk di latar */}
    <path
      d="M6.0 19.0 C3.5 19.0 2.0 17.3 2.0 15.1 C2.0 13.1 3.4 11.5 5.4 11.2 C5.9 8.1 8.6 5.8 12.0 5.8 C14.6 5.8 16.8 7.3 17.7 9.5 C18.4 9.3 19.1 9.2 19.8 9.2 C22.7 9.2 25.0 11.4 25.0 14.2 C25.0 17.0 22.8 19.0 19.8 19.0 Z"
      fill="#fffdf7"
      stroke={INK}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M4.6 16.4 C5.6 17.6 7.0 18.0 8.8 18.0 L19.2 18.0 C21.2 18.0 22.8 17.0 23.4 15.6 C21.8 16.5 20.2 16.8 18.4 16.8 L8.4 16.8 C6.8 16.8 5.6 16.7 4.6 16.4 Z"
      fill="#d1e3fb"
    />
    {/* Busur gembok baja */}
    <path
      d="M10.8 15.8 L10.8 13.4 A3.2 3.2 0 0 1 17.2 13.4 L17.2 15.8"
      stroke={INK}
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M10.8 15.8 L10.8 13.4 A3.2 3.2 0 0 1 17.2 13.4 L17.2 15.8"
      stroke="#dce8f8"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Badan gembok kuningan hangat */}
    <rect
      x="8.2"
      y="15.2"
      width="11.6"
      height="9.4"
      rx="2.6"
      fill="#ffcf56"
      stroke={INK}
      strokeWidth="1.9"
    />
    <rect x="10.0" y="16.6" width="8.0" height="1.4" rx="0.7" fill="#fff5c4" />
    {/* Lubang kunci */}
    <circle cx="14.0" cy="19.3" r="1.35" fill={INK} />
    <path d="M13.3 20.2 L12.9 22.5 L15.1 22.5 L14.7 20.2 Z" fill={INK} />
  </svg>
);

export interface MapCompassRoseProps {
  size?: number;
  needleDeg?: number;
  className?: string;
}

const COMPASS_TICKS = Array.from({ length: 16 }, (_, idx) => {
  const deg = idx * 22.5;
  const rad = ((deg - 90) * Math.PI) / 180;
  const isCardinal = idx % 4 === 0;
  const isIntercardinal = idx % 2 === 0 && !isCardinal;
  const rOuter = 31.6;
  const rInner = isCardinal ? 27.0 : isIntercardinal ? 28.4 : 29.6;
  return {
    idx,
    isCardinal,
    isNorth: idx === 0,
    x1: 48 + Math.cos(rad) * rInner,
    y1: 48 + Math.sin(rad) * rInner,
    x2: 48 + Math.cos(rad) * rOuter,
    y2: 48 + Math.sin(rad) * rOuter,
  };
});

/** Kompas Kartografi Kuningan & Gading Interaktif dengan Jarum Magnetik Merah-Emas */
export const MapCompassRose: React.FC<MapCompassRoseProps> = ({
  size = 80,
  needleDeg = 0,
  className,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const brassGradId = `compass-brass-${uid}`;
  const faceGradId = `compass-face-${uid}`;
  const glassGradId = `compass-glass-${uid}`;
  const safeDeg = Number.isFinite(needleDeg) ? Number(needleDeg.toFixed(1)) : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={iconClass(className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={brassGradId} x1="14" y1="10" x2="82" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff4b8" />
          <stop offset="32%" stopColor="#f8c84b" />
          <stop offset="68%" stopColor="#d99420" />
          <stop offset="100%" stopColor="#9c5e0f" />
        </linearGradient>
        <radialGradient id={faceGradId} cx="42%" cy="34%" r="65%">
          <stop offset="0%" stopColor="#fffef9" />
          <stop offset="62%" stopColor="#f8edd4" />
          <stop offset="100%" stopColor="#e5cd9f" />
        </radialGradient>
        <linearGradient id={glassGradId} x1="20" y1="18" x2="62" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Cincin gantungan kuningan di puncak (12 jam) & ujung hias selatan */}
      <circle cx="48" cy="6.4" r="4.0" fill="#ffcf56" stroke={INK} strokeWidth="2.2" />
      <circle cx="48" cy="6.4" r="1.5" fill="#fffdf7" stroke={INK} strokeWidth="1.2" />
      <rect x="44.4" y="8.2" width="7.2" height="4.2" rx="1.6" fill="#e2a029" stroke={INK} strokeWidth="1.9" />
      <circle cx="48" cy="89.4" r="2.7" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />

      {/* Bezel kuningan antik luar */}
      <circle cx="48" cy="48" r="38.2" fill={`url(#${brassGradId})`} stroke={INK} strokeWidth="2.8" />
      <circle cx="48" cy="48" r="34.2" stroke="rgba(43, 22, 62, 0.32)" strokeWidth="1.1" />

      {/* 4 Paku keling kuningan dekoratif di bingkai diagonal */}
      <circle cx="72.4" cy="23.6" r="1.7" fill="#fff4bd" stroke={INK} strokeWidth="1.2" />
      <circle cx="72.4" cy="72.4" r="1.7" fill="#fff4bd" stroke={INK} strokeWidth="1.2" />
      <circle cx="23.6" cy="72.4" r="1.7" fill="#fff4bd" stroke={INK} strokeWidth="1.2" />
      <circle cx="23.6" cy="23.6" r="1.7" fill="#fff4bd" stroke={INK} strokeWidth="1.2" />

      {/* Permukaan gading krem kompas */}
      <circle cx="48" cy="48" r="32.2" fill={`url(#${faceGradId})`} stroke={INK} strokeWidth="2.0" />

      {/* Lingkaran astrolab halus di dalam dial */}
      <circle
        cx="48"
        cy="48"
        r="24.2"
        stroke="rgba(75, 45, 125, 0.28)"
        strokeWidth="1.1"
        strokeDasharray="2.5 2.4"
      />
      <circle cx="48" cy="48" r="14.5" stroke="rgba(168, 108, 20, 0.34)" strokeWidth="1.0" />

      {/* 16 Garis ukur arah mata angin terukir */}
      {COMPASS_TICKS.map((t) => (
        <line
          key={t.idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.isNorth ? '#d6203e' : INK}
          strokeWidth={t.isCardinal ? 2.1 : 1.25}
          strokeLinecap="round"
        />
      ))}

      {/* Bintang mawar kompas 8-sudut dua-tona (4 sudut interkardinal di belakang) */}
      <g stroke={INK} strokeWidth="1.25" strokeLinejoin="round">
        {/* NE */}
        <polygon points="48,48 59.6,36.4 51.6,48" fill="#ffdf75" />
        <polygon points="48,48 59.6,36.4 48,44.4" fill="#6f4aa8" />
        {/* SE */}
        <polygon points="48,48 59.6,59.6 48,51.6" fill="#ffdf75" />
        <polygon points="48,48 59.6,59.6 51.6,48" fill="#6f4aa8" />
        {/* SW */}
        <polygon points="48,48 36.4,59.6 44.4,48" fill="#ffdf75" />
        <polygon points="48,48 36.4,59.6 48,51.6" fill="#6f4aa8" />
        {/* NW */}
        <polygon points="48,48 36.4,36.4 48,44.4" fill="#ffdf75" />
        <polygon points="48,48 36.4,36.4 44.4,48" fill="#6f4aa8" />
      </g>

      {/* 4 Sudut kardinal utama mawar kompas */}
      <g stroke={INK} strokeWidth="1.45" strokeLinejoin="round">
        {/* Utara (aksen merah-koral) */}
        <polygon points="48,27.5 48,48 43.8,44.2" fill="#ff788d" />
        <polygon points="48,27.5 52.2,44.2 48,48" fill="#d6203e" />
        {/* Timur */}
        <polygon points="68.5,48 48,48 51.8,43.8" fill="#ffe694" />
        <polygon points="68.5,48 51.8,52.2 48,48" fill="#cf891a" />
        {/* Selatan */}
        <polygon points="48,68.5 48,48 52.2,51.8" fill="#ffe694" />
        <polygon points="48,68.5 43.8,51.8 48,48" fill="#cf891a" />
        {/* Barat */}
        <polygon points="27.5,48 48,48 44.2,52.2" fill="#ffe694" />
        <polygon points="27.5,48 44.2,43.8 48,48" fill="#cf891a" />
      </g>

      {/* Penanda huruf arah mata angin N / E / S / W */}
      <text
        x="48"
        y="25.2"
        textAnchor="middle"
        fill="#d6203e"
        stroke="#fffdf7"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize="10.8"
        fontWeight="900"
        fontFamily="var(--font-display), sans-serif"
      >
        N
      </text>
      <text
        x="48"
        y="78.2"
        textAnchor="middle"
        fill={INK}
        stroke="#fffdf7"
        strokeWidth="2.2"
        paintOrder="stroke"
        fontSize="9.2"
        fontWeight="800"
        fontFamily="var(--font-display), sans-serif"
      >
        S
      </text>
      <text
        x="73.6"
        y="51.2"
        textAnchor="middle"
        fill={INK}
        stroke="#fffdf7"
        strokeWidth="2.2"
        paintOrder="stroke"
        fontSize="9.2"
        fontWeight="800"
        fontFamily="var(--font-display), sans-serif"
      >
        E
      </text>
      <text
        x="22.4"
        y="51.2"
        textAnchor="middle"
        fill={INK}
        stroke="#fffdf7"
        strokeWidth="2.2"
        paintOrder="stroke"
        fontSize="9.2"
        fontWeight="800"
        fontFamily="var(--font-display), sans-serif"
      >
        W
      </text>

      {/* Jarum Magnetik Merah-Emas berputar mulus menunjuk arah Dedot / Utara */}
      <g
        className="compass-needle-group"
        transform={`rotate(${safeDeg} 48 48)`}
        style={{
          transform: `rotate(${safeDeg}deg)`,
          transformOrigin: '50% 50%',
          transformBox: 'view-box',
        }}
      >
        {/* Bayangan lembut jarum */}
        <polygon points="49.2,20.4 53.0,49.2 49.2,77.6 45.4,49.2" fill="rgba(43, 22, 62, 0.22)" />
        {/* Belahan Utara (merah kerajaan berfaset) */}
        <polygon
          points="48,18.2 48,48 44.0,48"
          fill="#ff6e84"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <polygon
          points="48,18.2 52.0,48 48,48"
          fill="#eb324e"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Belahan Selatan (emas kuningan berfaset) */}
        <polygon
          points="48,77.8 48,48 44.0,48"
          fill="#fff0a6"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <polygon
          points="48,77.8 52.0,48 48,48"
          fill="#e2a024"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Poros kuningan pusat */}
        <circle cx="48" cy="48" r="5.0" fill="#ffcf56" stroke={INK} strokeWidth="2.0" />
        <circle cx="48" cy="48" r="2.1" fill="#fff9d6" stroke={INK} strokeWidth="1.2" />
      </g>

      {/* Kilau lengkung kaca kristal di kuadran kiri atas */}
      <path
        d="M20.4 42.0 C21.8 27.6 33.4 17.8 48.0 17.8 C53.4 17.8 58.4 19.2 62.4 21.6 C50.4 22.8 34.0 30.8 23.6 46.8 C21.4 45.6 20.2 43.8 20.4 42.0 Z"
        fill={`url(#${glassGradId})`}
      />
      <ellipse
        cx="31.0"
        cy="29.4"
        rx="4.2"
        ry="1.8"
        transform="rotate(-38 31.0 29.4)"
        fill="rgba(255, 255, 255, 0.72)"
      />
    </svg>
  );
};

// ============================================================================
// IKON KUSTOM TAMBAHAN UNTUK COMBAT TOPBAR, SAVE MODAL, HINT & OUTCOME (ZERO EMOJI!)
// ============================================================================

/** Gulungan perkamen kalkulus & sempoa kuningan: tombol Akademik / Bukti Numerik */
export const IconScrollAbacus: React.FC<CraftIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <rect x="4" y="5" width="20" height="18" rx="4" fill="#fff6de" stroke={INK} strokeWidth="2.1" />
    <rect x="3" y="4" width="22" height="4.8" rx="2.4" fill="#ffcf56" stroke={INK} strokeWidth="1.9" />
    <circle cx="9.5" cy="6.4" r="1.7" fill="#e84a5f" stroke={INK} strokeWidth="1.1" />
    <circle cx="14" cy="6.4" r="1.7" fill="#46b5f5" stroke={INK} strokeWidth="1.1" />
    <circle cx="18.5" cy="6.4" r="1.7" fill="#42d69a" stroke={INK} strokeWidth="1.1" />
    <path d="M9.5 12.2 H18.5 L13.2 16 L18.5 19.6 H9.5" stroke="#c92e4b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Roda gigi kembar emas & merah muda: tombol Pengaturan */
export const IconGearPair: React.FC<CraftIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M10.5 4.2 L12.3 4.2 L12.8 6.3 A5.3 5.3 0 0 1 14.5 7 L16.3 5.8 L17.6 7.1 L16.4 8.9 A5.3 5.3 0 0 1 17.1 10.6 L19.2 11.1 L19.2 12.9 L17.1 13.4 A5.3 5.3 0 0 1 16.4 15.1 L17.6 16.9 L16.3 18.2 L14.5 17 A5.3 5.3 0 0 1 12.8 17.7 L12.3 19.8 L10.5 19.8 L10 17.7 A5.3 5.3 0 0 1 8.3 17 L6.5 18.2 L5.2 16.9 L6.4 15.1 A5.3 5.3 0 0 1 5.7 13.4 L3.6 12.9 L3.6 11.1 L5.7 10.6 A5.3 5.3 0 0 1 6.4 8.9 L5.2 7.1 L6.5 5.8 L8.3 7 A5.3 5.3 0 0 1 10 6.3 Z" fill="#ffcf56" />
      <circle cx="11.4" cy="12" r="2.7" fill="#fffdf7" />
      <circle cx="20.4" cy="19.6" r="4.6" fill="#ff85a8" />
      <circle cx="20.4" cy="19.6" r="1.8" fill="#fffdf7" />
    </g>
  </svg>
);

/** Not musik madu-emas berkilau: tombol Musik Nyala */
export const IconMusicNote: React.FC<CraftIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M12 20 V7.2 L22.5 5.2 V17.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 10.6 L22.5 8.6" stroke="#ffcf56" strokeWidth="2.4" strokeLinecap="round" />
    <ellipse cx="9.2" cy="20.2" rx="4.2" ry="3.2" transform="rotate(-16 9.2 20.2)" fill="#ffcf56" stroke={INK} strokeWidth="2" />
    <ellipse cx="19.7" cy="17.8" rx="4.2" ry="3.2" transform="rotate(-16 19.7 17.8)" fill="#ff85a8" stroke={INK} strokeWidth="2" />
  </svg>
);

/** Not musik dibisukan dengan palang merah tegas: tombol Musik Bisu */
export const IconMusicMuted: React.FC<CraftIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M12 19.5 V7.5 L21.5 5.8 V17.2" stroke="#7d6e96" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="9.4" cy="19.8" rx="3.8" ry="2.9" transform="rotate(-16 9.4 19.8)" fill="#c9bfd8" stroke={INK} strokeWidth="1.9" />
    <ellipse cx="19" cy="17.5" rx="3.8" ry="2.9" transform="rotate(-16 19 17.5)" fill="#c9bfd8" stroke={INK} strokeWidth="1.9" />
    <line x1="5" y1="5" x2="23" y2="23" stroke="#e0314b" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="5" y1="5" x2="23" y2="23" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);

/** Kunci putar kuningan melingkar: tombol Ulang Pertarungan / Ekspedisi */
export const IconRewindKey: React.FC<CraftIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M8 10.5 A7.8 7.8 0 1 1 7.2 17.8" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
    <path d="M8 10.5 A7.8 7.8 0 1 1 7.2 17.8" stroke="#ffcf56" strokeWidth="2.4" strokeLinecap="round" />
    <polygon points="4.5,6.2 12.2,9.8 6.4,14.2" fill="#ffcf56" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="15" cy="14" r="3" fill="#fff4c4" stroke={INK} strokeWidth="1.7" />
  </svg>
);

/** Bendera progres penjelajah merah-emas: Save Modal */
export const IconFlagProgress: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <line x1="6" y1="3.5" x2="6" y2="20.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M6.8 4.8 L19.5 8.5 L6.8 13.4 Z" fill="#ee4b62" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
    <circle cx="6" cy="3.5" r="2" fill="#ffcf56" stroke={INK} strokeWidth="1.4" />
  </svg>
);

/** Pedang mainan kayu bersilang: status Pertarungan Aktif di Save Modal */
export const IconSwordCross: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M5 19 L18.5 5.5 M19 19 L5.5 5.5" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
    <path d="M5 19 L18.5 5.5 M19 19 L5.5 5.5" stroke="#d9e8ff" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M7.5 14 L10 16.5 M16.5 14 L14 16.5" stroke="#ffcf56" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

/** Jam saku kuningan mungil: stempel waktu Save Modal */
export const IconClockMini: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <circle cx="12" cy="13" r="8.2" fill="#fff6da" stroke={INK} strokeWidth="2" />
    <rect x="10" y="2.5" width="4" height="2.6" rx="1" fill="#ffcf56" stroke={INK} strokeWidth="1.5" />
    <path d="M12 13 V8.8 M12 13 L15.4 14.8" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="12" cy="13" r="1.4" fill="#e03b54" />
  </svg>
);

/** Map folio krem terbuka: tombol Muat di Save Modal */
export const IconFolderLoad: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M3 7.5 C3 6.2 4 5.2 5.3 5.2 H9.6 L11.4 7.4 H18.7 C20 7.4 21 8.4 21 9.7 V17.5 C21 18.8 20 19.8 18.7 19.8 H5.3 C4 19.8 3 18.8 3 17.5 Z" fill="#ffd96e" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M3.5 11.2 H20.5" stroke={INK} strokeWidth="1.7" />
  </svg>
);

/** Ikon tempat sampah mini: tombol Hapus Save */
export const IconTrashBin: React.FC<CraftIconProps> = ({ size = 15, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M5.5 7.5 H18.5 L17.3 19.5 C17.2 20.4 16.4 21 15.5 21 H8.5 C7.6 21 6.8 20.4 6.7 19.5 Z" fill="#ffb8c4" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M4 7.5 H20 M9.2 4.5 H14.8" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
    <path d="M10 11 V17.5 M14 11 V17.5" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Mahkota emas kerajaan: Victory / Boss / Hero badge */
export const IconCrownRoyal: React.FC<CraftIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 28" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M4 22 L2.5 8.5 L10.5 14 L16 4.5 L21.5 14 L29.5 8.5 L28 22 Z" fill="#ffcf56" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
    <rect x="4" y="21.5" width="24" height="4" rx="2" fill="#e89e24" stroke={INK} strokeWidth="2" />
    <circle cx="16" cy="15.8" r="2.6" fill="#e03150" stroke={INK} strokeWidth="1.4" />
    <circle cx="8.6" cy="17" r="1.8" fill="#52c2ff" stroke={INK} strokeWidth="1.2" />
    <circle cx="23.4" cy="17" r="1.8" fill="#4ee2b0" stroke={INK} strokeWidth="1.2" />
  </svg>
);

/** Mahkota kardus retak miring: Game Over badge */
export const IconCrownBroken: React.FC<CraftIconProps> = ({ size = 26, className }) => (
  <svg width={size} height={size} viewBox="0 0 36 30" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M5 24 L3 10 L11.5 15 L15.5 6 L17.5 14 L15 24 Z" fill="#cfa072" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M19.5 24 L21 15 L23 7.5 L26.5 15.5 L33 11.5 L30.5 24 Z" fill="#b37f52" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M16.5 6 L19.2 13 L16.2 17.5 L19.5 25" stroke="#ff5c72" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Bohlam lentera bintang hangat: Hint Rekomendasi */
export const IconSparkleBulb: React.FC<CraftIconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 26 26" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M13 3.5 C8.8 3.5 5.8 6.6 5.8 10.6 C5.8 13.1 7.2 15.1 9 16.5 V18.8 H17 V16.5 C18.8 15.1 20.2 13.1 20.2 10.6 C20.2 6.6 17.2 3.5 13 3.5 Z" fill="#ffe478" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <rect x="9.5" y="18.8" width="7" height="3.8" rx="1.6" fill="#d99626" stroke={INK} strokeWidth="1.8" />
    <path d="M13 7.2 L14.1 10 L16.8 10.6 L14.1 11.4 L13 14.2 L11.9 11.4 L9.2 10.6 L11.9 10 Z" fill="#fffef5" />
  </svg>
);

/** Perisai bintang kecil: badge Block / Perisai */
export const IconShieldStar: React.FC<CraftIconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={iconClass(className)} aria-hidden="true">
    <path d="M12 3 L19.5 6.2 V12.4 C19.5 16.8 16.2 20.2 12 21.6 C7.8 20.2 4.5 16.8 4.5 12.4 V6.2 Z" fill="#52c2ff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M12 7.5 L13.4 10.8 L16.8 11.2 L14.1 13.4 L14.9 16.8 L12 14.9 L9.1 16.8 L9.9 13.4 L7.2 11.2 L10.6 10.8 Z" fill="#ffdf70" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);
