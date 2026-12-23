/**
 * Wilayah 5 FINAL BOSS · KONDUKTOR ASTRO-POM (`optimization_boss`)
 * Puncak Gunung Kristal Ametis · "Dedot: Derail the Error"
 *
 * Inspired by Alloy Mechatron King Pom-Pom + LIVE Switching 5-Constellation
 * Hologram Projector (ARIES -> LEO -> DRACO -> PEGASUS -> CORONA every 3.8s!)
 * + Live Double-Valley Optimization Balance Astrolabe (Modul X).
 *
 * Renderer vektor Canvas2D ringan tanpa shadowBlur/ctx.filter.
 */

import type { NightmaryEntityState } from '../NightmaryEntities.ts';
import {
  CRIMSON,
  GOLD,
  OUTLINE,
  type VillainMode,
  drawConstellationHologram,
  drawDizzyStars,
  drawStar,
  getActiveConstellation,
} from './VillainCommon.ts';

function resolveMode(st: NightmaryEntityState): VillainMode {
  if (st.anim === 'attack' || st.anim === 'cast') return 'attack';
  if (st.anim === 'hurt') return 'hurt';
  if (st.anim === 'death') return 'death';
  return 'idle';
}

export function drawAstroPomBoss(ctx: CanvasRenderingContext2D, st: NightmaryEntityState): void {
  const mode = resolveMode(st);
  const isCast = st.anim === 'cast';
  const isAtk = st.anim === 'attack';

  // Live switching constellation state (ARIES -> LEO -> DRACO -> PEGASUS -> CORONA every 3.8s!)
  const activeConst = getActiveConstellation(st.time, 3.8);
  const holoTint = activeConst.current.tint;
  const holoGlow = activeConst.current.glow;

  const hoverY =
    mode === 'death'
      ? 16
      : Math.sin(st.time * 2.5) * 5.5 + (isAtk ? -9 : isCast ? -13 : 0);
  const bodyTilt =
    mode === 'death'
      ? 0.24
      : mode === 'hurt'
        ? Math.sin(st.time * 36) * 0.14
        : isAtk
          ? -0.06 + Math.sin(st.time * 12) * 0.04
          : Math.sin(st.time * 1.4) * 0.025;

  // ============================================================================
  // 1. GRAND UNOBSTRUCTED CONSTELLATION HOLOGRAM PROJECTED ABOVE HIS HAT!
  // ============================================================================
  const headlampY = -172 + hoverY;
  const holoCy = -244;
  const holoR = 56;

  // Wide luminous volumetric projector light cone shooting UPWARD from hat crystal into sky dome!
  ctx.save();
  const coneG = ctx.createLinearGradient(0, headlampY, 0, holoCy - holoR);
  coneG.addColorStop(0, holoGlow);
  coneG.addColorStop(0.5, 'rgba(126, 224, 255, 0.24)');
  coneG.addColorStop(1, 'rgba(20, 12, 58, 0)');
  ctx.fillStyle = coneG;
  ctx.beginPath();
  ctx.moveTo(-10, headlampY);
  ctx.lineTo(-holoR * 1.15, holoCy + 6);
  ctx.quadraticCurveTo(0, holoCy - holoR * 0.9, holoR * 1.15, holoCy + 6);
  ctx.lineTo(10, headlampY);
  ctx.closePath();
  ctx.fill();

  // Crisp volumetric projector edge rays
  ctx.strokeStyle = holoTint;
  ctx.globalAlpha = 0.42 + (isCast || isAtk ? 0.24 : 0);
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-8, headlampY);
  ctx.lineTo(-holoR * 0.98, holoCy + 8);
  ctx.moveTo(8, headlampY);
  ctx.lineTo(holoR * 0.98, holoCy + 8);
  ctx.stroke();
  ctx.restore();

  // Grand Live Switching Constellation Hologram Halo cleanly ABOVE Astro-Pom's hat (ZERO body overlap!)
  drawConstellationHologram(ctx, 0, holoCy, holoR, st.time, true, 3.8, 'top');

  // ============================================================================
  // 2. DOUBLE-VALLEY OPTIMIZATION BALANCE ASTROLABE (Modul X Live Visual!)
  // ============================================================================
  const tilt = Math.max(-1, Math.min(1, st.balanceTilt || 0));
  ctx.save();
  ctx.translate(0, -14);

  // Subtle floor amethyst celestial projection glow beneath astrolabe
  const astroBaseGlow = ctx.createRadialGradient(0, 6, 8, 0, 6, 92);
  astroBaseGlow.addColorStop(0, 'rgba(182, 118, 255, 0.36)');
  astroBaseGlow.addColorStop(1, 'rgba(182, 118, 255, 0)');
  ctx.fillStyle = astroBaseGlow;
  ctx.beginPath();
  ctx.ellipse(0, 8, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tilting Celestial Astrolabe Seesaw Arc!
  ctx.save();
  ctx.rotate(tilt * 0.22);

  // Outer golden-and-amethyst double-valley rail curve
  const railG = ctx.createLinearGradient(-84, 0, 84, 0);
  railG.addColorStop(0, '#ff6978');
  railG.addColorStop(0.28, '#9152d9');
  railG.addColorStop(0.5, GOLD);
  railG.addColorStop(0.72, '#5a43b8');
  railG.addColorStop(1, '#5effc9');

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 11.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-80, -4);
  ctx.bezierCurveTo(-48, 10, -24, -10, 0, -4);
  ctx.bezierCurveTo(24, 2, 48, 12, 80, -4);
  ctx.stroke();

  ctx.strokeStyle = railG;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Thin celestial inner degree arc
  ctx.strokeStyle = 'rgba(255, 240, 178, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 14, 54, -Math.PI * 0.78, -Math.PI * 0.22);
  ctx.stroke();

  // Central brass astrolabe fulcrum pivot
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -3, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a266ff';
  ctx.beginPath();
  ctx.arc(0, -3, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Left Node: Local Minimum (Crimson node)
  const localPulse = tilt < -0.15 ? 1.32 : 1;
  const localGlow = ctx.createRadialGradient(-80, -4, 2, -80, -4, 18 * localPulse);
  localGlow.addColorStop(0, 'rgba(255, 84, 106, 0.82)');
  localGlow.addColorStop(1, 'rgba(255, 84, 106, 0)');
  ctx.fillStyle = localGlow;
  ctx.beginPath();
  ctx.arc(-80, -4, 18 * localPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CRIMSON;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-80, -4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Right Node: Global Minimum (Cyan-Emerald node)
  const globalPulse = tilt > 0.15 ? 1.35 : 1;
  const globalGlow = ctx.createRadialGradient(80, -4, 2, 80, -4, 20 * globalPulse);
  globalGlow.addColorStop(0, 'rgba(84, 255, 208, 0.86)');
  globalGlow.addColorStop(1, 'rgba(84, 255, 208, 0)');
  ctx.fillStyle = globalGlow;
  ctx.beginPath();
  ctx.arc(80, -4, 20 * globalPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3ef5b8';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(80, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing sliding star-orb riding smoothly along the double-valley arc!
  const orbX = tilt * 62;
  const orbY = -12 + Math.sin(tilt * Math.PI) * 4;
  const orbHalo = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 20);
  orbHalo.addColorStop(0, '#fffce0');
  orbHalo.addColorStop(0.45, holoGlow);
  orbHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = orbHalo;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  drawStar(ctx, orbX, orbY, 6, 2.3, 4, st.time * 2.4);
  ctx.fill();

  ctx.restore(); // end tilting seesaw
  ctx.restore(); // end astrolabe

  // ============================================================================
  // 3. ALLOY MECHATRON KING POM-POM INSPIRED BODY (y = -205..-28, HOVERING!)
  // ============================================================================
  ctx.save();
  ctx.translate(0, hoverY + 14);
  ctx.rotate(bodyTilt);

  // ---- GIANT SWEEPING KING POM-POM ARMORED MECHA WING-MANTLES (BEHIND TORSO!) ----
  for (const sign of [-1, 1] as const) {
    const floatWave = Math.sin(st.time * 2.8 + sign * 0.9) * 4.5;
    const wingFlare =
      mode === 'death'
        ? 0.26
        : isAtk || isCast
          ? -0.16 + Math.sin(st.time * 12) * 0.05
          : Math.sin(st.time * 2.1 + sign) * 0.04;
    ctx.save();
    ctx.translate(sign * 34, -118 + floatWave * 0.5);
    ctx.rotate(sign * wingFlare);

    // Massive curved gunmetal-charcoal mecha wing-cloak flaring down & outward (matching King Pom-Pom ref!)
    const mantleG = ctx.createLinearGradient(0, -12, sign * 74, 88);
    mantleG.addColorStop(0, '#4f5578');
    mantleG.addColorStop(0.5, '#252942');
    mantleG.addColorStop(1, '#121526');
    ctx.fillStyle = mantleG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(sign * 36, -26, sign * 64, 16, sign * 78, 74);
    ctx.quadraticCurveTo(sign * 48, 86, sign * 24, 68);
    ctx.bezierCurveTo(sign * 18, 38, sign * 12, 10, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner gleaming ivory-silver armor lining along bottom sweep
    const innerG = ctx.createLinearGradient(sign * 16, 12, sign * 68, 76);
    innerG.addColorStop(0, '#ffffff');
    innerG.addColorStop(0.65, '#d7e0f2');
    innerG.addColorStop(1, '#98a3c4');
    ctx.fillStyle = innerG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sign * 14, 10);
    ctx.bezierCurveTo(sign * 40, 2, sign * 58, 34, sign * 66, 68);
    ctx.quadraticCurveTo(sign * 44, 76, sign * 26, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold mechanical shoulder hinge + crimson vent accent + metallic rivets
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(sign * 10, -8, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.roundRect(sign > 0 ? 22 : -36, -4, 14, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dfe7fa';
    for (const [rx, ry] of [
      [sign * 42, 16],
      [sign * 54, 36],
      [sign * 64, 54],
    ] as const) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- HOVERING ARTICULATED MECHA BOOTS WITH SOFT CYAN THRUSTER GLOW ----
  for (const sign of [-1, 1] as const) {
    const bx = sign * 20;
    const bootBob = Math.sin(st.time * 3.8 + sign) * 2.5;
    ctx.save();
    ctx.translate(bx, -36 + bootBob);
    ctx.rotate(sign * 0.08);

    // Soft cyan thruster glow cone beneath boot sole!
    if (mode !== 'death') {
      const thrustLen = (isAtk || isCast ? 24 : 15) + Math.sin(st.time * 24 + sign) * 3;
      const thG = ctx.createRadialGradient(0, 6, 1, 0, 8, thrustLen);
      thG.addColorStop(0, 'rgba(220, 255, 255, 0.92)');
      thG.addColorStop(0.45, 'rgba(72, 232, 255, 0.52)');
      thG.addColorStop(1, 'rgba(72, 232, 255, 0)');
      ctx.fillStyle = thG;
      ctx.beginPath();
      ctx.ellipse(0, 8, 13, thrustLen, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper thigh joint piston
    ctx.fillStyle = '#2d314d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-8, -28, 16, 14, 5);
    ctx.fill();
    ctx.stroke();

    // Crimson ankle cuff
    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.roundRect(-11, -17, 22, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Compact dark-steel armored chibi mecha boot
    const bootG = ctx.createLinearGradient(-13, -12, 13, 6);
    bootG.addColorStop(0, '#62688f');
    bootG.addColorStop(0.55, '#2f334f');
    bootG.addColorStop(1, '#151729');
    ctx.fillStyle = bootG;
    ctx.beginPath();
    ctx.moveTo(-12, -11);
    ctx.lineTo(12, -11);
    ctx.quadraticCurveTo(15, 2, 11, 6);
    ctx.lineTo(-11, 6);
    ctx.quadraticCurveTo(-15, 2, -12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden toe-cap & cyan hover emitter strip
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(-7, -3, 14, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- ARMORED CONDUCTOR COAT TORSO (y = -132..-58) ----
  // Rear flared crimson-lined coat cape tails
  const coatBackG = ctx.createLinearGradient(0, -118, 0, -56);
  coatBackG.addColorStop(0, '#c7263c');
  coatBackG.addColorStop(1, '#590d1f');
  ctx.fillStyle = coatBackG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-32, -112);
  ctx.lineTo(-48, -60);
  ctx.lineTo(-16, -68);
  ctx.lineTo(0, -56);
  ctx.lineTo(16, -68);
  ctx.lineTo(48, -60);
  ctx.lineTo(32, -112);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Segmented dark-charcoal armored conductor coat flanks
  const armorG = ctx.createLinearGradient(-40, -124, 40, -64);
  armorG.addColorStop(0, '#4d5378');
  armorG.addColorStop(0.45, '#282c47');
  armorG.addColorStop(1, '#141629');
  ctx.fillStyle = armorG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.9;
  ctx.beginPath();
  ctx.moveTo(-34, -122);
  ctx.lineTo(34, -122);
  ctx.lineTo(42, -68);
  ctx.lineTo(16, -64);
  ctx.lineTo(0, -76);
  ctx.lineTo(-16, -64);
  ctx.lineTo(-42, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold conductor coat trim edging
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-39, -71);
  ctx.lineTo(-16, -67);
  ctx.lineTo(0, -79);
  ctx.lineTo(16, -67);
  ctx.lineTo(39, -71);
  ctx.stroke();

  // Silver-ivory center waistcoat panels
  const vestG = ctx.createLinearGradient(-18, -122, 18, -74);
  vestG.addColorStop(0, '#ffffff');
  vestG.addColorStop(0.6, '#dde4f5');
  vestG.addColorStop(1, '#9ca7c7');
  ctx.fillStyle = vestG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-20, -121);
  ctx.lineTo(20, -121);
  ctx.lineTo(16, -77);
  ctx.lineTo(0, -71);
  ctx.lineTo(-16, -77);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crimson collar lapels
  ctx.fillStyle = CRIMSON;
  for (const sign of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(0, -114);
    ctx.lineTo(sign * 22, -123);
    ctx.lineTo(sign * 28, -104);
    ctx.lineTo(sign * 13, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Iconic Golden Trefoil (3-lobed clover) Conductor Clasp gleaming on chest!
  ctx.save();
  ctx.translate(0, -104);
  const trefoilG = ctx.createRadialGradient(-3, -4, 1, 0, 0, 14);
  trefoilG.addColorStop(0, '#fff7bf');
  trefoilG.addColorStop(0.55, GOLD);
  trefoilG.addColorStop(1, '#995e10');
  ctx.fillStyle = trefoilG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.1;
  for (const [lx, ly] of [
    [0, -7],
    [-7, 4],
    [7, 4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(lx, ly, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Glowing constellation-synced crystal core at center of trefoil clasp
  ctx.fillStyle = holoTint;
  ctx.beginPath();
  ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- LARGE ARTICULATED WHITE-GLOVED MECHA HANDS REACHING FORWARD IN FRONT OF WING-MANTLES ----
  for (const sign of [-1, 1] as const) {
    const floatWave = Math.sin(st.time * 3.1 + sign * 1.1) * 5.5;
    const handX =
      sign *
      (mode === 'hurt'
        ? 72
        : isAtk
          ? 64 + Math.sin(st.time * 14) * 5
          : isCast
            ? 74
            : 66);
    const handY =
      mode === 'death'
        ? -68
        : isCast
          ? -116 + floatWave * 0.6
          : isAtk
            ? -108 + Math.cos(st.time * 14 + sign) * 7
            : -88 + floatWave;

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(isAtk ? -sign * 0.32 : isCast ? -sign * 0.45 : sign * 0.14);

    // Palm casting glow when conducting/attacking
    if (isAtk || isCast) {
      const pGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
      pGlow.addColorStop(0, '#ffffff');
      pGlow.addColorStop(0.45, holoGlow);
      pGlow.addColorStop(1, 'rgba(126, 246, 255, 0)');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold wrist cuff ring
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-11, -18, 22, 9, 4);
    ctx.fill();
    ctx.stroke();

    const gloveG = ctx.createRadialGradient(-4, -5, 2, 0, 0, 22);
    gloveG.addColorStop(0, '#ffffff');
    gloveG.addColorStop(0.68, '#e6ecfa');
    gloveG.addColorStop(1, '#aeb9d6');
    ctx.fillStyle = gloveG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;

    // 3 spread articulated mecha fingers + opposable thumb (signature King Pom-Pom reach!)
    for (let f = -1; f <= 1; f++) {
      ctx.save();
      ctx.rotate(f * 0.22);
      ctx.beginPath();
      ctx.roundRect(f * 6.5 - 3.8, 3, 7.6, 16, 3.8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(-sign * 14, -1, 8, 4.8, sign * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted white mecha palm
    ctx.beginPath();
    ctx.roundRect(-14, -11, 28, 21, 9);
    ctx.fill();
    ctx.stroke();

    // Constellation emitter core in palm
    ctx.fillStyle = holoTint;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -1, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- ADORABLE EXPRESSIVE ROUND FACE (cy = -146) ----
  ctx.save();
  ctx.translate(0, -146);

  // Side gold metallic ear-bolts on helmet
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(sign * 31 - 5, -9, 10, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Smooth dark-navy upper mask helmet sphere
  const helmG = ctx.createRadialGradient(-10, -12, 6, 0, 0, 38);
  helmG.addColorStop(0, '#444b73');
  helmG.addColorStop(0.6, '#212542');
  helmG.addColorStop(1, '#101224');
  ctx.fillStyle = helmG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 35, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp cream-white lower face muzzle/cheeks mask
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 33.5, 28.5, 0, 0, Math.PI * 2);
  ctx.clip();
  const faceCreamG = ctx.createLinearGradient(0, -2, 0, 29);
  faceCreamG.addColorStop(0, '#fffcf5');
  faceCreamG.addColorStop(0.7, '#f5e6d8');
  faceCreamG.addColorStop(1, '#d9c0b2');
  ctx.fillStyle = faceCreamG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-36, 4);
  ctx.quadraticCurveTo(-18, 12, 0, 3);
  ctx.quadraticCurveTo(18, 12, 36, 4);
  ctx.lineTo(36, 34);
  ctx.lineTo(-36, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Rosy pink anime blush cheeks!
  for (const sign of [-1, 1] as const) {
    const bx = sign * 20;
    const by = 11.5;
    ctx.fillStyle = 'rgba(255, 118, 162, 0.56)';
    ctx.beginPath();
    ctx.ellipse(bx, by, 7.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 232, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - 3, by + 1.8);
    ctx.lineTo(bx - 0.5, by - 1.8);
    ctx.moveTo(bx + 1, by + 1.8);
    ctx.lineTo(bx + 3.5, by - 1.8);
    ctx.stroke();
  }

  // Two large luminous concentric CYAN circular visor-eyes (blazing crimson-gold on attack, X-cracked on hurt/death!)
  for (const sign of [-1, 1] as const) {
    const ex = sign * 14.5;
    const ey = -1.5;
    const er = 10.2;

    if (mode === 'hurt' || mode === 'death') {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(mode === 'death' ? 0.5 : st.time * 9);
      ctx.fillStyle = '#2b2040';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffcf56';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.5, -5.5);
      ctx.lineTo(5.5, 5.5);
      ctx.moveTo(5.5, -5.5);
      ctx.lineTo(-5.5, 5.5);
      ctx.stroke();
      ctx.restore();
    } else {
      const eyePrimary = isAtk ? '#ff3b52' : '#3bf0ff';
      const eyeCore = isAtk ? '#fff29e' : '#e6ffff';
      const eyeAura = isAtk ? 'rgba(255, 78, 86, 0.55)' : 'rgba(84, 244, 255, 0.52)';

      // Soft visor glow (radial gradient, ZERO shadowBlur!)
      const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, er * 1.9);
      eg.addColorStop(0, eyeAura);
      eg.addColorStop(1, 'rgba(84, 244, 255, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Dark visor bezel socket
      ctx.fillStyle = '#0d1429';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Outer concentric luminous ring
      ctx.strokeStyle = eyePrimary;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ex, ey, er * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Inner bright core ring pulsing gently
      const coreR = er * (0.34 + 0.06 * Math.sin(st.time * 6));
      ctx.fillStyle = eyeCore;
      ctx.beginPath();
      ctx.arc(ex, ey, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Specular visor glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 3.4, ey - 3.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp minimalist King Pom-Pom lower face expression
  if (isAtk || isCast) {
    ctx.fillStyle = '#471026';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 16, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mode === 'hurt' || mode === 'death') {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(-2.5, 13);
    ctx.lineTo(0, 16.5);
    ctx.lineTo(2.5, 13);
    ctx.lineTo(6, 16);
    ctx.stroke();
  }

  ctx.restore(); // end round face

  // ---- ICONIC TALL CRIMSON & HAMMERED-GOLD CONDUCTOR HAT (y = -226..-154) ----
  ctx.save();

  // Side metallic ear-fins protruding from conductor hat flanks
  const finFlutter = isAtk || isCast ? Math.sin(st.time * 16) * 0.12 : Math.sin(st.time * 3) * 0.03;
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.translate(sign * 36, -184);
    ctx.rotate(sign * (-0.28 + finFlutter));
    const finG = ctx.createLinearGradient(0, -16, sign * 24, 10);
    finG.addColorStop(0, '#ffffff');
    finG.addColorStop(0.55, '#c8d4f0');
    finG.addColorStop(1, '#687399');
    ctx.fillStyle = finG;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(sign * 26, -22);
    ctx.lineTo(sign * 20, 4);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold fin accent stripe
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sign * 4, -5);
    ctx.lineTo(sign * 19, -12);
    ctx.stroke();
    ctx.restore();
  }

  // Tall flared crimson lacquered conductor hat crown
  const hatG = ctx.createLinearGradient(-44, -226, 44, -166);
  hatG.addColorStop(0, '#ff6171');
  hatG.addColorStop(0.45, '#d12139');
  hatG.addColorStop(0.85, '#8a1126');
  hatG.addColorStop(1, '#4a0817');
  ctx.fillStyle = hatG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -166);
  ctx.lineTo(-46, -214);
  ctx.quadraticCurveTo(0, -230, 46, -214);
  ctx.lineTo(36, -166);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold crown piping ribs
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-43, -213);
  ctx.quadraticCurveTo(0, -226, 43, -213);
  ctx.moveTo(-24, -219);
  ctx.lineTo(-20, -172);
  ctx.moveTo(24, -219);
  ctx.lineTo(20, -172);
  ctx.stroke();

  // Hammered-gold hatband
  const bandG = ctx.createLinearGradient(-38, -174, 38, -162);
  bandG.addColorStop(0, '#a66b16');
  bandG.addColorStop(0.32, '#fff2ad');
  bandG.addColorStop(0.65, GOLD);
  bandG.addColorStop(1, '#7a480d');
  ctx.fillStyle = bandG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-38, -176, 76, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Dark glossy front visor brim with gold trim
  const brimG = ctx.createLinearGradient(0, -168, 0, -152);
  brimG.addColorStop(0, '#41476e');
  brimG.addColorStop(0.55, '#191c33');
  brimG.addColorStop(1, '#0d0f1f');
  ctx.fillStyle = brimG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-42, -165);
  ctx.quadraticCurveTo(0, -150, 42, -165);
  ctx.quadraticCurveTo(0, -160, -42, -165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold brim rim & curved white lacquer highlight
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-39, -164);
  ctx.quadraticCurveTo(0, -152, 39, -164);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -162);
  ctx.quadraticCurveTo(-8, -158, 6, -160);
  ctx.stroke();

  // ---- ORNATE GOLD WINGED HEADLAMP FRAME + GLOWING CRYSTAL PROJECTOR ORB (0, -196) ----
  ctx.save();
  ctx.translate(0, -196);

  // Miniature sculpted golden headlamp wings
  ctx.fillStyle = bandG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  for (const sign of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(sign * 10, -4);
    ctx.lineTo(sign * 30, -13);
    ctx.lineTo(sign * 26, -2);
    ctx.lineTo(sign * 28, 5);
    ctx.lineTo(sign * 10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ornate circular brass lens bezel
  ctx.fillStyle = bandG;
  ctx.beginPath();
  ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pulsing outer crystal halo synced to activeConst.current.tint!
  const orbPulse = 1 + 0.14 * Math.sin(st.time * 6.5) + (isCast || isAtk ? 0.25 : 0);
  const orbGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * orbPulse);
  orbGlow.addColorStop(0, '#ffffff');
  orbGlow.addColorStop(0.38, holoGlow);
  orbGlow.addColorStop(1, 'rgba(126, 246, 255, 0)');
  ctx.fillStyle = orbGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 28 * orbPulse, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Crystal Projector Orb!
  const crystalG = ctx.createRadialGradient(-3, -3, 1.5, 0, 0, 10.5);
  crystalG.addColorStop(0, '#ffffff');
  crystalG.addColorStop(0.55, holoTint);
  crystalG.addColorStop(1, '#26185e');
  ctx.fillStyle = crystalG;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 10.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gleaming 4-point star flare inside crystal orb
  ctx.fillStyle = '#ffffff';
  drawStar(ctx, 0, 0, 8.2 * (0.85 + 0.15 * Math.sin(st.time * 8)), 2.4, 4, st.time * 0.9);
  ctx.fill();

  ctx.restore(); // end headlamp crystal
  ctx.restore(); // end conductor hat
  ctx.restore(); // end hovering body

  // ============================================================================
  // 4. SUBTLE SECONDARY FOREGROUND CONSTELLATION BEAM & DRIFTING STAR PARTICLES
  // ============================================================================
  if (mode !== 'death') {
    ctx.save();
    const fgBeam = ctx.createLinearGradient(0, headlampY, 0, -276);
    fgBeam.addColorStop(0, holoGlow);
    fgBeam.addColorStop(0.35, 'rgba(255, 255, 255, 0.14)');
    fgBeam.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = fgBeam;
    ctx.beginPath();
    ctx.moveTo(-6, headlampY - 2);
    ctx.lineTo(-56, -264);
    ctx.lineTo(56, -264);
    ctx.lineTo(6, headlampY - 2);
    ctx.closePath();
    ctx.fill();

    // Twinkling star particles drifting upward from the projector orb in front!
    for (let i = 0; i < 9; i++) {
      const cycle = (st.time * 0.55 + i / 9) % 1;
      const spread = 16 + cycle * 96;
      const sx = Math.sin(i * 2.1 + st.time * 1.4) * spread;
      const sy = headlampY - 8 - cycle * 92;
      const sr = (1 - cycle) * 4.5 + 1.4;
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.9;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : holoTint;
      drawStar(ctx, sx, sy, sr, sr * 0.35, 4, st.time * 2 + i);
      ctx.fill();
    }
    ctx.restore();
  }

  if (mode === 'hurt' || mode === 'death') {
    drawDizzyStars(ctx, 0, -242, st.time);
  }
}
