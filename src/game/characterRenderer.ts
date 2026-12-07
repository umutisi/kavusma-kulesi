import {
  EmoteType,
  PLAYER_H,
  PLAYER_W,
  PlayerAppearance,
  Role
} from './types';

export interface ChibiDrawOpts {
  role: Role;
  x: number;
  y: number;
  facing: 1 | -1;
  gravityDir?: 1 | -1;
  walkCycle?: number;
  grounded?: boolean;
  time: number;
  appearance: PlayerAppearance;
  closeToPartner?: boolean;
  idleTimer?: number;
  isGhost?: boolean;
  showName?: boolean;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawChibiCharacter(
  ctx: CanvasRenderingContext2D,
  opts: ChibiDrawOpts
): void {
  const {
    role,
    x,
    y,
    facing,
    gravityDir = 1,
    walkCycle = 0,
    grounded = true,
    time,
    appearance,
    closeToPartner = false,
    idleTimer = 0,
    isGhost = false,
    showName = true
  } = opts;

  const cx = x + PLAYER_W * 0.5;
  const cy = y + PLAYER_H * 0.5;
  const bob = grounded ? Math.abs(Math.sin(walkCycle)) * 2.2 : 0;

  ctx.save();
  if (isGhost) {
    ctx.globalAlpha = 0.58;
  }

  ctx.translate(cx, cy);
  if (gravityDir === -1) {
    ctx.scale(1, -1);
  }

  // Soft shadow on ground
  if (!isGhost) {
    ctx.fillStyle = 'rgba(40, 20, 45, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, PLAYER_H * 0.5 - 1, 10, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, -bob);

  // Feet / shoes
  const stride = grounded ? Math.sin(walkCycle) * 3.5 : 2;
  ctx.fillStyle = '#4a3548';
  ctx.beginPath();
  ctx.ellipse(-4.5 + stride * 0.6, 14.5, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(4.5 - stride * 0.6, 14.5, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back hair for girl (flows gently)
  if (role === 'girl') {
    const sway = Math.sin(time * 4 + walkCycle * 0.4) * 2;
    ctx.fillStyle = appearance.hairColor;
    ctx.beginPath();
    ctx.ellipse(-facing * 5 + sway * 0.4, -2, 7.5, 11, facing * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outfit body
  ctx.fillStyle = appearance.outfitColor;
  if (role === 'girl') {
    // Cute flared dress
    ctx.beginPath();
    ctx.moveTo(-6.5, 1);
    ctx.lineTo(6.5, 1);
    ctx.lineTo(10, 13.5);
    ctx.lineTo(-10, 13.5);
    ctx.closePath();
    ctx.fill();
    // White collar detail
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(0, 2, 3.5, 0, Math.PI);
    ctx.fill();
  } else {
    // Cozy sweater/hoodie
    roundRect(ctx, -8, 1, 16, 12.5, 5);
    ctx.fill();
    // Sweater pocket stripe
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, -5, 7, 10, 3.5, 1.5);
    ctx.fill();
  }

  // Scarf accessory (drawn around neck)
  if (appearance.accessory === 'scarf') {
    ctx.fillStyle = role === 'girl' ? '#ffe066' : '#ff8fab';
    roundRect(ctx, -8.5, -0.5, 17, 4.5, 2.2);
    ctx.fill();
    const tailSway = Math.sin(time * 4.5) * 2.5;
    roundRect(ctx, -facing * 7 - 2, 2.5, 5, 8 + Math.abs(tailSway) * 0.3, 2);
    ctx.fill();
  }

  // Cute arms
  ctx.fillStyle = appearance.skinColor;
  const armSwing = grounded ? Math.sin(walkCycle) * 2.5 : -3;
  ctx.beginPath();
  ctx.arc(-8.5, 5.5 + armSwing * 0.4, 2.6, 0, Math.PI * 2);
  ctx.arc(8.5, 5.5 - armSwing * 0.4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = appearance.skinColor;
  ctx.beginPath();
  ctx.arc(0, -7.5, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks (brighter when near partner!)
  ctx.fillStyle = closeToPartner ? 'rgba(255, 92, 138, 0.72)' : 'rgba(255, 138, 171, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-5.2 + facing * 1.2, -5.2, 2.6, 1.6, 0, 0, Math.PI * 2);
  ctx.ellipse(5.2 + facing * 1.2, -5.2, 2.6, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blinking shiny eyes
  const blink = Math.sin(time * 1.7 + (role === 'girl' ? 0 : 2.1)) > 0.96;
  const eyeX1 = -3.4 + facing * 1.6;
  const eyeX2 = 3.4 + facing * 1.6;
  const eyeY = -7.6;

  if (blink) {
    ctx.strokeStyle = '#3b2838';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(eyeX1 - 1.8, eyeY);
    ctx.lineTo(eyeX1 + 1.8, eyeY);
    ctx.moveTo(eyeX2 - 1.8, eyeY);
    ctx.lineTo(eyeX2 + 1.8, eyeY);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#332030';
    ctx.beginPath();
    ctx.ellipse(eyeX1, eyeY, 1.9, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeX2, eyeY, 1.9, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX1 - 0.5, eyeY - 0.8, 0.85, 0, Math.PI * 2);
    ctx.arc(eyeX2 - 0.5, eyeY - 0.8, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny happy mouth
  ctx.strokeStyle = '#8b4f62';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(facing * 1.5, -4.6, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Glasses accessory
  if (appearance.accessory === 'glasses') {
    ctx.strokeStyle = '#5c4b51';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(eyeX1, eyeY, 3.2, 0, Math.PI * 2);
    ctx.moveTo(eyeX1 + 3.2, eyeY);
    ctx.lineTo(eyeX2 - 3.2, eyeY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeX2, eyeY, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Front hair bangs
  ctx.fillStyle = appearance.hairColor;
  ctx.beginPath();
  ctx.arc(0, -10.5, 10.6, Math.PI, Math.PI * 2);
  ctx.fill();
  if (role === 'girl') {
    // Cute curved bangs & side locks
    ctx.beginPath();
    ctx.arc(-6, -10, 4.5, 0, Math.PI);
    ctx.arc(0, -10.5, 4.5, 0, Math.PI);
    ctx.arc(6, -10, 4.5, 0, Math.PI);
    ctx.fill();
  } else {
    // Fluffy boy tuft
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo(-4, -15.5);
    ctx.lineTo(0, -11);
    ctx.lineTo(4, -16);
    ctx.lineTo(9, -11);
    ctx.closePath();
    ctx.fill();
  }

  // Head accessories
  drawHeadAccessory(ctx, appearance.accessory, role);

  // Echo glow ring
  if (isGhost) {
    ctx.strokeStyle = '#b8e0d2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Unflipped overlays: Name tag & Idle thought bubble
  if (showName && !isGhost) {
    const tagY = gravityDir === 1 ? y - 10 : y + PLAYER_H + 15;
    ctx.save();
    ctx.font = '700 10px "Nunito", "Segoe UI", sans-serif';
    const label = appearance.name || (role === 'girl' ? 'Kız' : 'Erkek');
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    roundRect(ctx, cx - tw * 0.5, tagY - 10, tw, 14, 7);
    ctx.fill();
    ctx.strokeStyle = role === 'girl' ? '#ff8fab' : '#8ecae6';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4a3548';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, tagY - 2.5);
    ctx.restore();
  }

  if (idleTimer > 5 && !isGhost) {
    const pulse = Math.sin(time * 4) * 2;
    ctx.save();
    ctx.translate(cx + facing * 12, y - 22 + pulse);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6b9d';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♥', 0, 0.5);
    ctx.restore();
  }
}

function drawHeadAccessory(ctx: CanvasRenderingContext2D, acc: PlayerAppearance['accessory'], role: Role): void {
  switch (acc) {
    case 'bow': {
      ctx.fillStyle = '#ff5d8f';
      ctx.beginPath();
      ctx.ellipse(-3.5, -18, 4.2, 2.8, -0.35, 0, Math.PI * 2);
      ctx.ellipse(3.5, -18, 4.2, 2.8, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe5ec';
      ctx.beginPath();
      ctx.arc(0, -18, 2.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'catEars': {
      ctx.fillStyle = role === 'girl' ? '#ffb3c6' : '#a2d2ff';
      ctx.beginPath();
      ctx.moveTo(-8, -15);
      ctx.lineTo(-10, -23);
      ctx.lineTo(-3, -18);
      ctx.closePath();
      ctx.moveTo(8, -15);
      ctx.lineTo(10, -23);
      ctx.lineTo(3, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'flowerCrown': {
      const cols = ['#ff8fab', '#ffd166', '#cdb4db'];
      [-6, 0, 6].forEach((fx, i) => {
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.arc(fx, -17.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(fx, -17.5, 1, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'beret': {
      ctx.fillStyle = '#e07a5f';
      ctx.beginPath();
      ctx.ellipse(1, -18, 10, 4.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-1, -23, 2, 2.5);
      break;
    }
    case 'beanie': {
      ctx.fillStyle = '#5e60ce';
      ctx.beginPath();
      ctx.arc(0, -14, 10, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, -24.5, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'headphones': {
      ctx.strokeStyle = '#4ea8de';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -10, 12.2, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4ea8de';
      roundRect(ctx, -13, -11, 4, 7, 2);
      ctx.fill();
      roundRect(ctx, 9, -11, 4, 7, 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

export function drawEmoteBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: EmoteType,
  timer: number
): void {
  const alpha = Math.min(1, timer * 2);
  const floatY = (2.4 - timer) * 10;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - 26 - floatY);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -14, -12, 28, 22, 10);
  ctx.fill();
  ctx.strokeStyle = '#ff8fab';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const symbol = type === 'heart' ? '❤️' : type === 'wave' ? '👋' : '⏳';
  ctx.fillText(symbol, 0, -0.5);
  ctx.restore();
}

export function drawReunionHug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  reunionTimer: number,
  girlApp: PlayerAppearance,
  boyApp: PlayerAppearance
): void {
  const pulse = Math.sin(reunionTimer * 5) * 1.4;
  const kissRamp = Math.max(0, Math.min(1, (reunionTimer - 0.65) / 0.45));
  const kissAmount = kissRamp * (0.88 + 0.12 * Math.sin(reunionTimer * 3.2));
  const offset = 7.2 - kissAmount * 2.0;
  const tilt = 0.08 + kissAmount * 0.12;

  ctx.save();
  ctx.translate(cx, floorY - 17 + Math.abs(pulse) * 0.4);

  // Warm heart halo behind hugging couple
  const haloR = 34 + Math.sin(reunionTimer * 4) * 4 + kissAmount * 4;
  const grad = ctx.createRadialGradient(0, -4, 4, 0, -4, haloR);
  grad.addColorStop(0, `rgba(255, 143, 171, ${0.58 + kissAmount * 0.16})`);
  grad.addColorStop(1, 'rgba(255, 143, 171, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -4, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Draw Girl on left leaning in
  ctx.save();
  ctx.translate(-offset, 0);
  ctx.rotate(tilt);
  drawHugHalf(ctx, 'girl', 1, girlApp, kissAmount);
  ctx.restore();

  // Draw Boy on right leaning in
  ctx.save();
  ctx.translate(offset, 0);
  ctx.rotate(-tilt);
  drawHugHalf(ctx, 'boy', -1, boyApp, kissAmount);
  ctx.restore();

  // Interlocked hugging arms across center
  ctx.fillStyle = girlApp.skinColor;
  roundRect(ctx, -5, 3, 12, 4, 2);
  ctx.fill();
  ctx.fillStyle = boyApp.skinColor;
  roundRect(ctx, -7, 6, 12, 4, 2);
  ctx.fill();

  // Soft pink kiss glow & rising mini hearts when kissing
  if (kissAmount > 0.45) {
    const kissStrength = (kissAmount - 0.45) / 0.55;
    const kissGlow = ctx.createRadialGradient(0, -4.5, 1, 0, -4.5, 11 * kissStrength);
    kissGlow.addColorStop(0, `rgba(255, 77, 121, ${0.55 * kissStrength})`);
    kissGlow.addColorStop(1, 'rgba(255, 77, 121, 0)');
    ctx.fillStyle = kissGlow;
    ctx.beginPath();
    ctx.arc(0, -4.5, 11 * kissStrength, 0, Math.PI * 2);
    ctx.fill();

    // Cute tiny kiss heart spark at lips meeting point
    ctx.save();
    ctx.translate(0, -4.5);
    ctx.scale(0.55 * kissStrength, 0.55 * kissStrength);
    ctx.fillStyle = '#ff4d79';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-6, -1, -6, -7, 0, -3);
    ctx.bezierCurveTo(6, -7, 6, -1, 0, 4);
    ctx.fill();
    ctx.restore();

    // 3 rising mini pink hearts + sparkle dots
    for (let i = 0; i < 3; i++) {
      const cycle = ((reunionTimer * 0.9 + i * 0.34) % 1);
      const hx = Math.sin(reunionTimer * 2.4 + i * 2.1) * (5 + i * 2.5);
      const hy = -16 - cycle * 24;
      const alpha = (1 - cycle) * kissStrength;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(hx, hy);
      ctx.scale(0.42 + i * 0.06, 0.42 + i * 0.06);
      ctx.fillStyle = i === 1 ? '#ff8fab' : '#ff4d79';
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(-8, -1, -8, -8, 0, -4);
      ctx.bezierCurveTo(8, -8, 8, -1, 0, 5);
      ctx.fill();
      ctx.restore();

      // Tiny sparkle dot
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(-hx * 0.85, hy + 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Floating big heart above heads
  const hScale = 1 + Math.sin(reunionTimer * 6) * 0.14 + kissAmount * 0.1;
  ctx.save();
  ctx.translate(0, -34 - Math.sin(reunionTimer * 3) * 3);
  ctx.scale(hScale, hScale);
  ctx.fillStyle = '#ff4d79';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-10, -2, -10, -10, 0, -5);
  ctx.bezierCurveTo(10, -10, 10, -2, 0, 6);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawHugHalf(
  ctx: CanvasRenderingContext2D,
  role: Role,
  facing: 1 | -1,
  app: PlayerAppearance,
  kissAmount = 0
): void {
  // Shoes
  ctx.fillStyle = '#4a3548';
  ctx.beginPath();
  ctx.ellipse(-3, 15, 3.3, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(3, 15, 3.3, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (role === 'girl') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.ellipse(-facing * 5, -2, 7, 10.5, facing * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = app.outfitColor;
    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.lineTo(6, 1);
    ctx.lineTo(9, 14);
    ctx.lineTo(-9, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = app.outfitColor;
    roundRect(ctx, -7.5, 1, 15, 12.5, 5);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = app.skinColor;
  ctx.beginPath();
  ctx.arc(0, -7.5, 10.2, 0, Math.PI * 2);
  ctx.fill();

  // Extra rosy cheeks (deeper blush during kiss)
  ctx.fillStyle = `rgba(255, 62, 118, ${(0.78 + 0.18 * kissAmount).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(-4 + facing * 1.5, -5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + facing * 1.5, -5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy closed ^ ^ eyes
  ctx.strokeStyle = '#3b2838';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(-3 + facing * 1.5, -7.5, 2.1, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(3 + facing * 1.5, -7.5, 2.1, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Tiny puckered kiss lips meeting at center
  if (kissAmount > 0.35) {
    ctx.fillStyle = '#ff4d79';
    ctx.beginPath();
    ctx.ellipse(facing * 7.8, -4.1, 1.8, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hair front
  ctx.fillStyle = app.hairColor;
  ctx.beginPath();
  ctx.arc(0, -10.5, 10.3, Math.PI, Math.PI * 2);
  ctx.fill();
  drawHeadAccessory(ctx, app.accessory, role);
}
