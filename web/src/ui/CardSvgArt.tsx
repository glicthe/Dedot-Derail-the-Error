import React from 'react';

interface CardSvgArtProps {
  cardId: string;
  accent: string;
}

/**
 * Ilustrasi Kartu Kain Jahit "Nightmary Toybox" (100% Vektor Original)
 * Nuansa malam dongeng penuh cahaya hangat lampu peri & simbol ksatria kardus.
 */
export const CardSvgArt: React.FC<CardSvgArtProps> = ({ cardId, accent }) => {
  const INK = '#1b1429';
  const CRIMSON = '#e5455c';
  const SKY = '#52b2ff';
  const GOLD = '#ffcf56';
  const MINT = '#42d6a4';
  const PURPLE = '#a87bff';
  const ORANGE = '#ff9f43';

  const MidnightBackdrop: React.FC<{ bg?: string }> = ({ bg = '#231c36' }) => (
    <>
      <rect width="130" height="84" rx="8" fill={bg} />
      <rect
        x="4"
        y="4"
        width="122"
        height="76"
        rx="6"
        fill="none"
        stroke="rgba(255, 224, 150, 0.34)"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <circle cx="15" cy="14" r="1.5" fill="rgba(255,240,190,0.65)" />
      <circle cx="114" cy="18" r="1.8" fill="rgba(255,240,190,0.6)" />
      <circle cx="104" cy="68" r="1.3" fill="rgba(255,240,190,0.5)" />
    </>
  );

  switch (cardId) {
    case 'taylor_series':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#241c3b" />
          <path d="M14 64 Q 48 60 66 40 T 116 18" fill="none" stroke={ORANGE} strokeWidth="2.5" strokeDasharray="5 4" />
          <path d="M14 66 C 42 62, 54 46, 66 40 C 82 32, 98 22, 116 18" fill="none" stroke={GOLD} strokeWidth="3.8" strokeLinecap="round" />
          <polygon points="66,24 72,35 84,36 75,44 77,56 66,50 55,56 57,44 48,36 60,35" fill={GOLD} stroke={INK} strokeWidth="2" />
        </svg>
      );

    case 'fourier_decompose':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#1a2440" />
          {/* 3 Cincin Ritme Nightmary Rhymes */}
          <path d="M10 32 Q 28 10 46 32 T 82 32 T 118 32" fill="none" stroke={GOLD} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M10 46 Q 28 24 46 46 T 82 46 T 118 46" fill="none" stroke={SKY} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M10 60 Q 28 40 46 60 T 82 60 T 118 60" fill="none" stroke={CRIMSON} strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );

    case 'bisection':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#2d1930" />
          <rect x="16" y="24" width="26" height="36" rx="6" fill={CRIMSON} stroke={INK} strokeWidth="2.2" />
          <text x="29" y="48" textAnchor="middle" fill="#fff" fontSize="18" fontFamily="DynaPuff, sans-serif" fontWeight="700">a</text>
          <rect x="88" y="24" width="26" height="36" rx="6" fill={SKY} stroke={INK} strokeWidth="2.2" />
          <text x="101" y="48" textAnchor="middle" fill="#fff" fontSize="18" fontFamily="DynaPuff, sans-serif" fontWeight="700">b</text>
          <line x1="65" y1="10" x2="65" y2="74" stroke={GOLD} strokeWidth="2.8" strokeDasharray="5 4" />
          <polygon points="65,28 70,38 81,39 73,46 75,57 65,51 55,57 57,46 49,39 60,38" fill={GOLD} stroke={INK} strokeWidth="2" />
        </svg>
      );

    case 'newton_raphson':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#2d1930" />
          <line x1="12" y1="66" x2="118" y2="66" stroke="rgba(255,255,255,0.4)" strokeWidth="1.8" />
          <path d="M18 14 Q 56 72 114 66" fill="none" stroke="#fff6de" strokeWidth="3" strokeLinecap="round" />
          <line x1="24" y1="16" x2="100" y2="66" stroke={CRIMSON} strokeWidth="4.8" strokeLinecap="round" />
          <polygon points="105,68 90,66 96,54" fill={GOLD} stroke={INK} strokeWidth="1.6" />
          <circle cx="42" cy="28" r="5.5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="98" cy="66" r="5.5" fill={MINT} stroke={INK} strokeWidth="1.8" />
        </svg>
      );

    case 'rectangle_block':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#1c2740" />
          <rect x="18" y="42" width="22" height="28" rx="3" fill={CRIMSON} stroke={INK} strokeWidth="2" />
          <rect x="41" y="28" width="22" height="42" rx="3" fill={GOLD} stroke={INK} strokeWidth="2" />
          <rect x="64" y="20" width="22" height="50" rx="3" fill={MINT} stroke={INK} strokeWidth="2" />
          <rect x="87" y="34" width="22" height="36" rx="3" fill={SKY} stroke={INK} strokeWidth="2" />
          <path d="M14 48 Q 64 4 116 40" fill="none" stroke="#fff8e0" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'trapezoid_block':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#1a2642" />
          <polygon points="18,70 18,46 49,24 49,70" fill="rgba(82,178,255,0.55)" stroke="#fff" strokeWidth="1.8" />
          <polygon points="49,70 49,24 81,20 81,70" fill="rgba(82,178,255,0.75)" stroke="#fff" strokeWidth="1.8" />
          <polygon points="81,70 81,20 112,44 112,70" fill="rgba(82,178,255,0.55)" stroke="#fff" strokeWidth="1.8" />
          <path d="M14 48 Q 65 8 116 46" fill="none" stroke={GOLD} strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );

    case 'simpson_block':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#152e36" />
          <path d="M18 70 L18 44 Q 65 4 112 44 L112 70 Z" fill="rgba(66,214,164,0.42)" stroke="#fff" strokeWidth="2" />
          <path d="M18 44 Q 65 4 112 44" fill="none" stroke={MINT} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="18" cy="44" r="5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="65" cy="24" r="6" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="112" cy="44" r="5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
        </svg>
      );

    case 'adjust_partition':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#26203b" />
          <circle cx="46" cy="42" r="23" fill={GOLD} stroke={INK} strokeWidth="2.4" />
          <line x1="36" y1="42" x2="56" y2="42" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <line x1="46" y1="32" x2="46" y2="52" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <text x="96" y="49" textAnchor="middle" fill={GOLD} fontSize="22" fontFamily="DynaPuff, sans-serif" fontWeight="700">n+1</text>
        </svg>
      );

    case 'forward_diff':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#281d40" />
          <path d="M16 64 Q 64 46 112 18" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.4" />
          <line x1="34" y1="54" x2="96" y2="26" stroke={PURPLE} strokeWidth="4.6" strokeLinecap="round" />
          <polygon points="90,18 106,22 98,35" fill={GOLD} stroke={INK} strokeWidth="1.6" />
          <circle cx="34" cy="54" r="6" fill={GOLD} stroke={INK} strokeWidth="1.8" />
        </svg>
      );

    case 'backward_diff':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#281d40" />
          <path d="M40 22 A 24 24 0 1 0 88 26" fill="none" stroke={PURPLE} strokeWidth="4.6" strokeLinecap="round" />
          <polygon points="34,13 32,31 49,24" fill={GOLD} stroke={INK} strokeWidth="1.6" />
          <circle cx="65" cy="44" r="9" fill={GOLD} stroke={INK} strokeWidth="2" />
        </svg>
      );

    case 'central_diff':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#2b1c45" />
          <polygon points="46,12 55,30 74,32 60,46 64,65 46,56 28,65 32,46 18,32 37,30" fill={GOLD} stroke={INK} strokeWidth="2.2" />
          <text x="98" y="54" textAnchor="middle" fill={PURPLE} fontSize="28" fontFamily="DynaPuff, sans-serif" fontWeight="700">2×</text>
        </svg>
      );

    case 'euler_step':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#292038" />
          <polyline points="16,20 48,28 80,44 112,62" fill="none" stroke={ORANGE} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="20" r="5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="48" cy="28" r="5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="80" cy="44" r="5" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="112" cy="62" r="6" fill={CRIMSON} stroke={INK} strokeWidth="1.8" />
        </svg>
      );

    case 'rk4_step':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#152e36" />
          <path d="M14 20 C 48 26, 78 48, 114 64" fill="none" stroke={MINT} strokeWidth="4.6" strokeLinecap="round" />
          <polygon points="84,30 88,39 98,40 90,46 93,56 84,51 75,56 78,46 70,40 80,39" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <text x="28" y="68" fill={MINT} fontSize="16" fontFamily="DynaPuff, sans-serif" fontWeight="700">RK4</text>
        </svg>
      );

    case 'gradient_descent':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#2d1930" />
          <path d="M12 18 Q 40 72 65 36 T 118 64" fill="none" stroke="#fff6de" strokeWidth="2.8" strokeLinecap="round" />
          <polyline points="22,28 32,48 44,58 53,60" fill="none" stroke={CRIMSON} strokeWidth="4" strokeLinecap="round" />
          <circle cx="53" cy="60" r="7" fill={GOLD} stroke={INK} strokeWidth="2" />
          <text x="92" y="25" textAnchor="middle" fill={GOLD} fontSize="13.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">-α∇f</text>
        </svg>
      );

    case 'simulated_annealing':
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#2e1b30" />
          <path d="M10 48 Q 30 70 48 44 T 92 66 T 120 26" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.4" />
          <path d="M30 56 Q 64 4 94 62" fill="none" stroke={ORANGE} strokeWidth="4.2" strokeLinecap="round" strokeDasharray="7 4" />
          <polygon points="64,10 69,20 80,21 72,28 74,39 64,34 54,39 56,28 48,21 59,20" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          <circle cx="94" cy="62" r="6.5" fill={MINT} stroke={INK} strokeWidth="2" />
        </svg>
      );

    case 'tune_alpha_up':
    case 'tune_alpha_down': {
      const isUp = cardId === 'tune_alpha_up';
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#251d3a" />
          <circle cx="48" cy="42" r="23" fill={GOLD} stroke={accent} strokeWidth="3" />
          <text x="48" y="51" textAnchor="middle" fill={INK} fontSize="28" fontFamily="DynaPuff, sans-serif" fontWeight="700">α</text>
          <path
            d={isUp ? 'M94 62 L94 22 M82 34 L94 20 L106 34' : 'M94 22 L94 62 M82 50 L94 64 L106 50'}
            fill="none"
            stroke={isUp ? CRIMSON : MINT}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    default:
      return (
        <svg viewBox="0 0 130 84" className="card-art-svg" aria-hidden="true">
          <MidnightBackdrop bg="#331729" />
          <polygon points="65,12 108,68 22,68" fill={GOLD} stroke={CRIMSON} strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="65" y1="29" x2="65" y2="50" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="65" cy="59" r="3.8" fill={INK} />
        </svg>
      );
  }
};
