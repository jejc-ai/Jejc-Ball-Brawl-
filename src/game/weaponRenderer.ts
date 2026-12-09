import { BallFighterDef } from './types';

export interface BallRenderState {
  x: number;
  y: number;
  radius: number;
  aimAngle: number;
  weaponAngle: number;
  attackAnim: number;
  hitFlash: number;
  shield: number;
  isPhased: boolean;
  isFrozen: boolean;
  isStunned: boolean;
  isFortress: boolean;
  isOverdrive: boolean;
  isBloodlust: boolean;
  isTitan: boolean;
  timeSlowed: boolean;
  spinSpeedBonus: number;
  time: number;
}

export function drawFighterBall(
  ctx: CanvasRenderingContext2D,
  def: BallFighterDef,
  state: BallRenderState
) {
  const { x, y, radius, aimAngle, time } = state;

  ctx.save();
  if (state.isPhased) {
    ctx.globalAlpha = 0.42;
  }

  // Draw weapon first
  drawWeapon(ctx, def, state);

  // Drop shadow
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 4, radius * 1.03, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();
  ctx.restore();

  // Base body shading customized for special fighters (e.g., Boomer bomb black, Gravity void black, Phantom mist)
  const grad = ctx.createRadialGradient(
    x - radius * 0.28,
    y - radius * 0.28,
    radius * 0.12,
    x,
    y,
    radius
  );

  if (state.hitFlash > 0.1) {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.6, '#FCA5A5');
    grad.addColorStop(1, '#7F1D1D');
  } else if (def.id === 'boomer') {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.55, '#1E293B');
    grad.addColorStop(1, '#090D16');
  } else if (def.id === 'gravity') {
    grad.addColorStop(0, '#4C1D95');
    grad.addColorStop(0.55, '#1E1B4B');
    grad.addColorStop(1, '#050314');
  } else if (def.id === 'phantom') {
    grad.addColorStop(0, '#F1F5F9');
    grad.addColorStop(0.6, '#94A3B8');
    grad.addColorStop(1, '#334155');
  } else {
    grad.addColorStop(0, def.accentColor);
    grad.addColorStop(0.55, def.color);
    grad.addColorStop(1, '#0B1410');
  }

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp outer rim
  ctx.lineWidth = state.isBloodlust || state.isOverdrive ? 3 : 2;
  ctx.strokeStyle = state.isBloodlust
    ? '#EF4444'
    : state.isTitan
    ? '#C084FC'
    : def.id === 'aegis' || def.id === 'titan' || def.id === 'nova'
    ? '#FDE68A'
    : 'rgba(255,255,255,0.68)';
  ctx.stroke();

  // Draw the unique icon/appearance representing what each ball's name actually is
  drawIconicAppearance(ctx, def, x, y, radius, aimAngle, time);

  // Status overlays
  if (state.isFrozen) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(96, 165, 250, 0.35)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#93C5FD';
    ctx.stroke();
  }

  if (state.shield > 0 || state.isFortress) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
    ctx.lineWidth = state.isFortress ? 3.5 : 2;
    ctx.strokeStyle = state.isFortress ? '#34D399' : '#FBBF24';
    if (!state.isFortress) ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.isFortress) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fill();
    }
  }

  if (state.isStunned) {
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * (radius + 6);
      const sy = y - radius - 6 + Math.sin(a) * 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawIconicAppearance(
  ctx: CanvasRenderingContext2D,
  def: BallFighterDef,
  x: number,
  y: number,
  r: number,
  aimAngle: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  switch (def.id) {
    case 'blade': {
      // Forged Knight Helm T-visor + crossed sword emblem
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-r * 0.1, -r * 0.65, r * 0.25, r * 1.3);
      ctx.fillRect(-r * 0.1, -r * 0.14, r * 0.72, r * 0.28);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.35);
      ctx.lineTo(-r * 0.25, r * 0.35);
      ctx.moveTo(-r * 0.55, r * 0.35);
      ctx.lineTo(-r * 0.25, -r * 0.35);
      ctx.stroke();
      break;
    }

    case 'viper': {
      // Serpent scales, slit yellow eyes, protruding white fangs
      ctx.rotate(aimAngle);
      // Scales arc
      ctx.strokeStyle = 'rgba(5, 46, 22, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-r * 0.2, 0, r * 0.45, -1.2, 1.2);
      ctx.stroke();
      // Slit eyes
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(r * 0.25, -r * 0.3, r * 0.16, r * 0.08, 0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.25, r * 0.3, r * 0.16, r * 0.08, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Twin fangs protruding forward
      ctx.fillStyle = '#FFFFFF';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.65, side * r * 0.22);
        ctx.lineTo(r * 0.98, side * r * 0.12);
        ctx.lineTo(r * 0.65, side * r * 0.04);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'titan': {
      // Riveted iron armor plates + heavy brow horn crest
      ctx.rotate(aimAngle);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.55);
      ctx.lineTo(r * 0.35, -r * 0.55);
      ctx.moveTo(-r * 0.5, r * 0.55);
      ctx.lineTo(r * 0.35, r * 0.55);
      ctx.stroke();
      // Heavy visor slit
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(r * 0.1, -r * 0.42, r * 0.38, r * 0.84);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(r * 0.22, -r * 0.25, r * 0.15, r * 0.18);
      ctx.fillRect(r * 0.22, r * 0.07, r * 0.15, r * 0.18);
      // Corner rivets
      ctx.fillStyle = '#FEF3C7';
      for (const ry of [-r * 0.45, r * 0.45]) {
        ctx.beginPath();
        ctx.arc(-r * 0.45, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'volt': {
      // Glowing lightning bolt emblem at center + crackling aura
      ctx.beginPath();
      ctx.moveTo(r * 0.12, -r * 0.65);
      ctx.lineTo(-r * 0.32, r * 0.05);
      ctx.lineTo(r * 0.05, r * 0.05);
      ctx.lineTo(-r * 0.15, r * 0.65);
      ctx.lineTo(r * 0.35, -r * 0.08);
      ctx.lineTo(-r * 0.02, -r * 0.08);
      ctx.closePath();
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }

    case 'pyro': {
      // Jagged flame crown / fire emblem inside ball
      const flicker = Math.sin(time * 16) * 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7 - flicker);
      ctx.quadraticCurveTo(r * 0.45, -r * 0.15, r * 0.35, r * 0.45);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.35, r * 0.45);
      ctx.quadraticCurveTo(-r * 0.45, -r * 0.15, 0, -r * 0.7 - flicker);
      ctx.closePath();
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      break;
    }

    case 'frost': {
      // 6-point crystalline snowflake emblem
      ctx.rotate(time * 0.6);
      ctx.strokeStyle = '#EFF6FF';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 0.62, Math.sin(a) * -r * 0.62);
        ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#DBEAFE';
      ctx.fill();
      break;
    }

    case 'reaper': {
      // Hooded dark cowl + glowing violet skull eyes
      ctx.rotate(aimAngle);
      ctx.beginPath();
      ctx.arc(r * 0.08, 0, r * 0.62, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.lineTo(-r * 0.45, 0);
      ctx.closePath();
      ctx.fillStyle = '#0F071A';
      ctx.fill();
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Glowing spectral eyes
      ctx.fillStyle = '#E9D5FF';
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.2, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.25, r * 0.2, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'railgun': {
      // Cobalt optical rangefinder lens + crosshair reticle
      ctx.rotate(aimAngle);
      ctx.beginPath();
      ctx.arc(r * 0.15, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#082F49';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.15, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#BAE6FD';
      ctx.fill();
      break;
    }

    case 'sawtooth': {
      // Industrial bolted gear / hazard core
      ctx.rotate(-time * 3.5);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FACC15';
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      break;
    }

    case 'boomer': {
      // Powder bomb cap, lit sparking fuse, and crimson blast crest
      ctx.fillStyle = '#475569';
      ctx.fillRect(-r * 0.24, -r * 1.06, r * 0.48, r * 0.22);
      // Curved fuse
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.quadraticCurveTo(r * 0.25, -r * 1.35, r * 0.48, -r * 1.22);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Spark at fuse tip
      const sparkR = 3.2 + Math.sin(time * 24) * 1.5;
      ctx.beginPath();
      ctx.arc(r * 0.48, -r * 1.22, sparkR, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      // Bomb emblem inside
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = '#FB7185';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF1F2';
      ctx.fill();
      break;
    }

    case 'aegis': {
      // Royal medieval kite shield emblem + gold crown crest
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.42);
      ctx.lineTo(r * 0.44, -r * 0.42);
      ctx.lineTo(r * 0.44, r * 0.05);
      ctx.quadraticCurveTo(0, r * 0.65, 0, r * 0.65);
      ctx.quadraticCurveTo(0, r * 0.65, -r * 0.44, r * 0.05);
      ctx.closePath();
      ctx.fillStyle = '#064E3B';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FCD34D';
      ctx.stroke();
      // Cross inside crest
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.35);
      ctx.lineTo(0, r * 0.48);
      ctx.moveTo(-r * 0.32, -r * 0.08);
      ctx.lineTo(r * 0.32, -r * 0.08);
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'gravity': {
      // Void black hole core + tilted Saturn accretion ring
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#03010A';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#C4B5FD';
      ctx.stroke();
      ctx.save();
      ctx.rotate(-0.4 + Math.sin(time * 2) * 0.08);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.92, r * 0.25, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#A78BFA';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'phantom': {
      // Ghostly hollow eyes + floating spectral wisps
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(r * 0.22, -r * 0.24, r * 0.16, r * 0.2, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.22, r * 0.24, r * 0.16, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(r * 0.26, -r * 0.24, r * 0.07, 0, Math.PI * 2);
      ctx.arc(r * 0.26, r * 0.24, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'rico': {
      // 4-point brass ricochet star emblem
      ctx.rotate(time * 1.4);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.65 : r * 0.24;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }

    case 'bio': {
      // 5-petal blooming spore flower
      ctx.rotate(time * 0.5);
      ctx.fillStyle = '#ECFCCB';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#3F6212';
      ctx.fill();
      break;
    }

    case 'sniper': {
      // Red precision crosshair reticle
      ctx.strokeStyle = '#FEE2E2';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.moveTo(-r * 0.72, 0);
      ctx.lineTo(r * 0.72, 0);
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(0, r * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      break;
    }

    case 'magnet': {
      // U-shaped horseshoe magnet icon with silver tips
      ctx.rotate(aimAngle);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, Math.PI * 0.5, Math.PI * 1.5);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#EF4444';
      ctx.stroke();
      // Silver pole tips
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-2, -r * 0.58, r * 0.34, r * 0.2);
      ctx.fillRect(-2, r * 0.38, r * 0.34, r * 0.2);
      break;
    }

    case 'berserker': {
      // Horned Viking helm + fierce glowing eyes
      // Curved horns
      ctx.fillStyle = '#FEF3C7';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.45, -r * 0.6);
        ctx.quadraticCurveTo(side * r * 1.15, -r * 0.85, side * r * 0.85, -r * 1.28);
        ctx.quadraticCurveTo(side * r * 0.8, -r * 0.9, side * r * 0.25, -r * 0.72);
        ctx.closePath();
        ctx.fill();
      }
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#450A0A';
      ctx.fillRect(-r * 0.15, -r * 0.45, r * 0.45, r * 0.9);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(r * 0.05, -r * 0.32);
      ctx.lineTo(r * 0.28, -r * 0.14);
      ctx.lineTo(r * 0.05, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.05, r * 0.32);
      ctx.lineTo(r * 0.28, r * 0.14);
      ctx.lineTo(r * 0.05, r * 0.14);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'chrono': {
      // Pocket-watch clock face with rotating hands
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = '#083344';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FDE68A';
      ctx.stroke();
      // Clock hands
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(time * 2) * r * 0.45, Math.sin(time * 2) * r * 0.45);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(time * 0.4) * r * 0.3, Math.sin(time * 0.4) * r * 0.3);
      ctx.stroke();
      break;
    }

    case 'nova': {
      // Blazing 8-ray golden sun emblem
      ctx.rotate(time * 0.8);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rad = i % 2 === 0 ? r * 0.72 : r * 0.35;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = '#FEF9C3';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  def: BallFighterDef,
  state: BallRenderState
) {
  const { x, y, radius, aimAngle, weaponAngle, attackAnim, time } = state;
  const reach = def.weaponRange;

  ctx.save();
  ctx.translate(x, y);

  switch (def.weaponArchetype) {
    case 'ORBIT_SWORD': {
      ctx.rotate(weaponAngle);
      const bladeLen = Math.max(28, reach - radius);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(radius - 2, -6, 6, 12);
      ctx.beginPath();
      ctx.moveTo(radius + 4, -4);
      ctx.lineTo(radius + bladeLen, -2);
      ctx.lineTo(radius + bladeLen + 8, 0);
      ctx.lineTo(radius + bladeLen, 2);
      ctx.lineTo(radius + 4, 4);
      ctx.closePath();
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }

    case 'TWIN_DAGGERS': {
      const thrust = Math.sin(attackAnim * Math.PI) * 14;
      ctx.rotate(aimAngle);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(radius + 2 + thrust, side * (radius * 0.55));
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(22, 0);
        ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fillStyle = '#4ADE80';
        ctx.fill();
        ctx.strokeStyle = '#DCFCE7';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'WAR_HAMMER': {
      const swing =
        (attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 1.4 : 0) - 0.5;
      ctx.rotate(aimAngle + swing);
      const shaftLen = Math.max(24, reach - radius - 4);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(radius - 2, -3, shaftLen, 6);
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(radius + shaftLen - 6, -15, 16, 30, 3);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'ARC_COIL': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(radius - 4, -7, 20, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(radius + 18, 0, 4 + Math.sin(time * 18) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#BAE6FD';
      ctx.fill();
      break;
    }

    case 'FLAME_JET': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#431407';
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(radius - 3, -6, 18, 12, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(radius + 16, -4);
      ctx.lineTo(radius + 26 + Math.sin(time * 24) * 4, 0);
      ctx.lineTo(radius + 16, 4);
      ctx.closePath();
      ctx.fillStyle = '#FB923C';
      ctx.fill();
      break;
    }

    case 'CRYO_LANCE': {
      const thrust = Math.sin(attackAnim * Math.PI) * 20;
      ctx.rotate(aimAngle);
      ctx.translate(thrust, 0);
      ctx.beginPath();
      ctx.moveTo(radius - 2, -5);
      ctx.lineTo(radius + 36, 0);
      ctx.lineTo(radius - 2, 5);
      ctx.closePath();
      ctx.fillStyle = '#93C5FD';
      ctx.fill();
      ctx.strokeStyle = '#EFF6FF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }

    case 'SOUL_SCYTHE': {
      const swing = attackAnim > 0 ? (attackAnim - 0.5) * 2.2 : 0;
      ctx.rotate(weaponAngle + swing);
      const shaft = 34;
      ctx.strokeStyle = '#3B0764';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(radius - 2, 0);
      ctx.lineTo(radius + shaft, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(radius + shaft - 2, -2);
      ctx.quadraticCurveTo(radius + shaft + 16, -14, radius + shaft - 4, -26);
      ctx.quadraticCurveTo(radius + shaft + 4, -12, radius + shaft - 2, 3);
      ctx.closePath();
      ctx.fillStyle = '#D8B4FE';
      ctx.fill();
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }

    case 'RAIL_RIFLE': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.fillRect(radius - 4, -5, 34, 10);
      ctx.strokeRect(radius - 4, -5, 34, 10);
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(radius + 6, -2, 22, 4);
      break;
    }

    case 'BUZZSAW_RIM': {
      const mult = state.isOverdrive ? 1.45 : 1;
      const sawR = (radius + 11) * mult;
      const teeth = 14;
      ctx.rotate(weaponAngle * 2.2);
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? sawR + 6 : sawR - 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(234, 179, 8, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }

    case 'GRENADE_LAUNCHER': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(radius - 4, -8, 24, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(radius + 16, -5, 6, 10);
      break;
    }

    case 'TOWER_SHIELD': {
      ctx.rotate(aimAngle);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 9, -0.95, 0.95);
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#10B981';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#D1FAE5';
      ctx.stroke();
      const bash = Math.sin(attackAnim * Math.PI) * 14;
      ctx.beginPath();
      ctx.arc(radius + 10 + bash, 14, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
      break;
    }

    case 'DARK_ORBS': {
      const orbitR = radius + 22;
      for (let i = 0; i < 3; i++) {
        const a = weaponAngle + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * orbitR;
        const oy = Math.sin(a) * orbitR;
        ctx.beginPath();
        ctx.arc(ox, oy, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#4C1D95';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#C4B5FD';
        ctx.stroke();
      }
      break;
    }

    case 'GHOST_KATANA': {
      const slash = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 1.3 : 0;
      ctx.rotate(aimAngle - 0.5 + slash);
      ctx.beginPath();
      ctx.moveTo(radius, -2);
      ctx.quadraticCurveTo(radius + 26, -6, radius + 44, -1);
      ctx.lineTo(radius + 40, 2);
      ctx.quadraticCurveTo(radius + 22, -2, radius, 2);
      ctx.closePath();
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }

    case 'CHAKRAM_DISC': {
      ctx.rotate(aimAngle);
      ctx.save();
      ctx.translate(radius + 12, 0);
      ctx.rotate(time * 10);
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'THORN_WHIP': {
      const whipExtend =
        attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 44 : 16;
      ctx.rotate(aimAngle);
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.quadraticCurveTo(
        radius + whipExtend * 0.5,
        Math.sin(time * 14) * 10,
        radius + whipExtend + 16,
        0
      );
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#84CC16';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(radius + whipExtend + 16, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#BEF264';
      ctx.fill();
      break;
    }

    case 'HOMING_DARTS': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(radius - 3, -9, 18, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(radius + 12, -5, 8, 3);
      ctx.fillRect(radius + 12, 2, 8, 3);
      break;
    }

    case 'GAUSS_HAMMERS': {
      for (const dir of [0, Math.PI]) {
        const a = weaponAngle + dir;
        const ox = Math.cos(a) * (radius + 24);
        const oy = Math.sin(a) * (radius + 24);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.lineTo(ox, oy);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ox, oy, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0F766E';
        ctx.fill();
        ctx.strokeStyle = '#5EEAD4';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }

    case 'TWIN_AXES': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(weaponAngle * side + (side === 1 ? 0 : Math.PI));
        ctx.fillStyle = '#7F1D1D';
        ctx.fillRect(radius - 2, -2, 24, 4);
        ctx.beginPath();
        ctx.moveTo(radius + 16, -12);
        ctx.quadraticCurveTo(radius + 32, 0, radius + 16, 12);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'CLOCK_HALBERD': {
      ctx.rotate(weaponAngle);
      const len = 36;
      ctx.strokeStyle = '#0E7490';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(radius - 2, 0);
      ctx.lineTo(radius + len, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(radius + len - 6, -11);
      ctx.lineTo(radius + len + 10, 0);
      ctx.lineTo(radius + len - 6, 11);
      ctx.closePath();
      ctx.fillStyle = '#67E8F9';
      ctx.fill();
      break;
    }

    case 'PLASMA_CANNON': {
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(radius - 3, -7, 25, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(radius + 22, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
