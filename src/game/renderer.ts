import {
  ChapterId,
  LevelDef,
  PLAYER_H,
  PLAYER_W,
  PlayerAppearance,
  Role,
  SimState,
  TILE,
  TIMED_SWITCH_DURATION
} from './types';
import { getTile } from './physics';
import {
  drawChibiCharacter,
  drawEmoteBubble,
  drawReunionHug
} from './characterRenderer';

interface ChapterPalette {
  skyTop: string;
  skyBot: string;
  wallBg: string;
  tileTop: string;
  tileBody: string;
  tileStroke: string;
  accent: string;
}

const PALETTES: Record<ChapterId, ChapterPalette> = {
  1: {
    skyTop: '#ffcdb2',
    skyBot: '#ffb4a2',
    wallBg: 'rgba(255, 245, 238, 0.42)',
    tileTop: '#e5989b',
    tileBody: '#b5838d',
    tileStroke: '#6d6875',
    accent: '#ff8fab'
  },
  2: {
    skyTop: '#fde4cf',
    skyBot: '#f8c89c',
    wallBg: 'rgba(255, 248, 228, 0.38)',
    tileTop: '#d4a373',
    tileBody: '#9c6644',
    tileStroke: '#582f0e',
    accent: '#ffd166'
  },
  3: {
    skyTop: '#264653',
    skyBot: '#2a9d8f',
    wallBg: 'rgba(220, 248, 245, 0.14)',
    tileTop: '#52b788',
    tileBody: '#2d6a4f',
    tileStroke: '#1b4332',
    accent: '#8ecae6'
  },
  4: {
    skyTop: '#3c2a6e',
    skyBot: '#7b5ea7',
    wallBg: 'rgba(240, 228, 255, 0.16)',
    tileTop: '#cdb4db',
    tileBody: '#7f6a93',
    tileStroke: '#3c2a6e',
    accent: '#e0aaff'
  },
  5: {
    skyTop: '#fbc2eb',
    skyBot: '#a6c1ee',
    wallBg: 'rgba(255, 255, 255, 0.34)',
    tileTop: '#ffafcc',
    tileBody: '#bde0fe',
    tileStroke: '#7f7caf',
    accent: '#ff6b9d'
  }
};

function drawHeartIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 10;
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -1, -8, -9, 0, -4);
  ctx.bezierCurveTo(8, -9, 8, -1, 0, 5);
  ctx.fill();
  ctx.restore();
}

function drawLockIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#6d6875';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -3, 4, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(-5.5, -2, 11, 8, 2);
  ctx.fill();
  ctx.restore();
}

function drawFlowerIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ff8fab';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 3.5, Math.sin(a) * 3.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkleIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.3, -r * 0.3);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.3, r * 0.3);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.3, r * 0.3);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.3, -r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class GameRenderer {
  private maskCanvas: HTMLCanvasElement | null = null;
  private maskCtx: CanvasRenderingContext2D | null = null;
  private staticCanvas: HTMLCanvasElement | null = null;
  private staticLevelId = -1;

  private ensureStaticLayer(level: LevelDef, pal: ChapterPalette): void {
    const w = level.cols * TILE;
    const h = level.rows * TILE;
    if (!this.staticCanvas) {
      this.staticCanvas = document.createElement('canvas');
    }
    if (this.staticLevelId === level.id && this.staticCanvas.width === w && this.staticCanvas.height === h) {
      return;
    }
    this.staticLevelId = level.id;
    this.staticCanvas.width = w;
    this.staticCanvas.height = h;
    const sctx = this.staticCanvas.getContext('2d');
    if (!sctx) return;

    sctx.clearRect(0, 0, w, h);
    sctx.fillStyle = pal.wallBg;
    sctx.fillRect(TILE, TILE, w - TILE * 2, h - TILE * 2);

    if (level.chapter === 1) {
      sctx.fillStyle = 'rgba(255, 229, 217, 0.36)';
      for (let row = 1; row < level.rows - 2; row += 3) {
        for (const col of [3, 8]) {
          sctx.beginPath();
          sctx.roundRect(col * TILE, row * TILE + 8, TILE * 1.4, TILE * 1.6, [24, 24, 4, 4]);
          sctx.fill();
        }
      }
    }

    for (let gy = 0; gy < level.rows; gy++) {
      for (let gx = 0; gx < level.cols; gx++) {
        const kind = getTile(level, gx, gy);
        const px = gx * TILE;
        const py = gy * TILE;
        if (kind === 'solid') {
          sctx.fillStyle = pal.tileBody;
          sctx.fillRect(px, py, TILE, TILE);
          if (getTile(level, gx, gy - 1) !== 'solid') {
            sctx.fillStyle = pal.tileTop;
            sctx.fillRect(px, py, TILE, 9);
          }
          sctx.strokeStyle = pal.tileStroke;
          sctx.lineWidth = 0.8;
          sctx.strokeRect(px + 0.4, py + 0.4, TILE - 0.8, TILE - 0.8);
        } else if (kind === 'oneway') {
          sctx.fillStyle = pal.tileTop;
          sctx.beginPath();
          sctx.roundRect(px + 2, py, TILE - 4, 10, 4);
          sctx.fill();
        } else if (kind === 'ladder') {
          sctx.strokeStyle = '#d4a373';
          sctx.lineWidth = 3.2;
          sctx.beginPath();
          sctx.moveTo(px + 10, py);
          sctx.lineTo(px + 10, py + TILE);
          sctx.moveTo(px + TILE - 10, py);
          sctx.lineTo(px + TILE - 10, py + TILE);
          for (let ry = 7; ry < TILE; ry += 11) {
            sctx.moveTo(px + 10, py + ry);
            sctx.lineTo(px + TILE - 10, py + ry);
          }
          sctx.stroke();
        } else if (kind === 'hazard') {
          sctx.fillStyle = '#e63946';
          for (let i = 0; i < 3; i++) {
            const sx = px + 4 + i * 11;
            sctx.beginPath();
            sctx.moveTo(sx, py + TILE);
            sctx.lineTo(sx + 5.5, py + TILE - 14);
            sctx.lineTo(sx + 11, py + TILE);
            sctx.closePath();
            sctx.fill();
          }
        }
      }
    }
  }

  render(
    canvas: HTMLCanvasElement,
    level: LevelDef,
    sim: SimState,
    profiles: Record<Role, PlayerAppearance>
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const worldW = level.cols * TILE;
    const worldH = level.rows * TILE;
    // Cap DPR at 1.5 for smooth 60 FPS mobile fill rate
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cssW = canvas.clientWidth || worldW;
    const cssH = canvas.clientHeight || worldH;

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const fitScale = Math.min(cssW / worldW, cssH / worldH);
    let zoom = 1;
    let focusX = worldW * 0.5;
    let focusY = worldH * 0.5;

    if (sim.phase === 'reunion' || sim.phase === 'complete') {
      const t = Math.min(1, sim.reunionTimer / 1.4);
      const ease = 1 - Math.pow(1 - t, 3);
      zoom = 1 + ease * 0.42;
      const mz = level.meetingZone;
      focusX = (mz.gx + mz.w * 0.5) * TILE;
      focusY = (mz.gy + mz.h * 0.5) * TILE;
    }

    const pal = PALETTES[level.chapter];
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    bgGrad.addColorStop(0, pal.skyTop);
    bgGrad.addColorStop(1, pal.skyBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.translate(cssW * 0.5, cssH * 0.5);
    ctx.scale(fitScale * zoom, fitScale * zoom);
    ctx.translate(-focusX, -focusY);

    // 1. Cached static walls + grid (1 drawImage per frame)
    this.ensureStaticLayer(level, pal);
    if (this.staticCanvas) {
      ctx.drawImage(this.staticCanvas, 0, 0);
    }

    // 2. Animated chapter ambiance (gears, rain, stars, clouds)
    this.drawAnimatedAmbiance(ctx, level, sim.time);

    // 3. Conduit wires connecting triggers to targets
    this.drawConduitWires(ctx, level, sim);

    // 4. Tether zones & Meeting zone arch
    this.drawTetherZones(ctx, level, sim);
    this.drawMeetingZone(ctx, level, sim);

    // 5. Dynamic puzzle mechanisms
    this.drawMechanics(ctx, level, sim);

    // 6. Crates
    this.drawCrates(ctx, sim);

    // 7. Echo Ghost
    if (sim.echo.active) {
      drawChibiCharacter(ctx, {
        role: 'girl',
        x: sim.echo.x,
        y: sim.echo.y,
        facing: sim.echo.facing,
        time: sim.time,
        appearance: {
          name: 'Yankı',
          hairColor: '#a8e6cf',
          outfitColor: '#80ed99',
          skinColor: '#eafff5',
          accessory: 'none'
        },
        isGhost: true,
        showName: false
      });
    }

    // 8. Players or Reunion Hug
    const g = sim.players.girl;
    const b = sim.players.boy;
    const dist = Math.hypot(g.x - b.x, g.y - b.y);
    const close = dist < 130;

    if (sim.phase === 'reunion' || sim.phase === 'complete') {
      const mz = level.meetingZone;
      const hugX = (mz.gx + mz.w * 0.5) * TILE;
      const hugFloorY = (mz.gy + mz.h) * TILE;
      drawReunionHug(ctx, hugX, hugFloorY, sim.reunionTimer, profiles.girl, profiles.boy);
    } else {
      if (g.respawnTimer <= 0) {
        drawChibiCharacter(ctx, {
          role: 'girl',
          x: g.x,
          y: g.y,
          facing: g.facing,
          gravityDir: g.gravityDir,
          walkCycle: g.walkCycle,
          grounded: g.grounded,
          time: sim.time,
          appearance: profiles.girl,
          closeToPartner: close,
          idleTimer: g.idleTimer
        });
      }
      if (b.respawnTimer <= 0) {
        drawChibiCharacter(ctx, {
          role: 'boy',
          x: b.x,
          y: b.y,
          facing: b.facing,
          gravityDir: b.gravityDir,
          walkCycle: b.walkCycle,
          grounded: b.grounded,
          time: sim.time,
          appearance: profiles.boy,
          closeToPartner: close,
          idleTimer: b.idleTimer
        });
      }
    }

    // 9. Dark zones + Spotlight beam cutout (half-resolution offscreen mask)
    this.drawDarkZones(ctx, level, sim);

    // 10. Emotes & Particles
    for (const em of sim.emotes) {
      const target = sim.players[em.role];
      drawEmoteBubble(ctx, target.x + PLAYER_W * 0.5, target.y, em.type, em.timer);
    }
    this.drawParticles(ctx, sim);

    ctx.restore();
  }

  private drawAnimatedAmbiance(
    ctx: CanvasRenderingContext2D,
    level: LevelDef,
    time: number
  ): void {
    const w = level.cols * TILE;
    const h = level.rows * TILE;
    if (level.chapter === 1) return;

    ctx.save();
    if (level.chapter === 2) {
      ctx.strokeStyle = 'rgba(156, 102, 68, 0.16)';
      ctx.lineWidth = 4;
      for (const [gx, gy, r, spd] of [
        [3.5, 5, 42, 0.3],
        [8.5, 11, 50, -0.22],
        [4, 14, 34, 0.4]
      ]) {
        ctx.save();
        ctx.translate(gx * TILE, gy * TILE);
        ctx.rotate(time * spd);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = 'rgba(156, 102, 68, 0.16)';
          ctx.fillRect(-4, -r - 7, 8, 9);
        }
        ctx.restore();
      }
    } else if (level.chapter === 3) {
      ctx.strokeStyle = 'rgba(180, 235, 255, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 67 + time * 55) % (w - TILE * 2)) + TILE;
        const ry = ((i * 97 + time * 260) % (h - TILE * 2)) + TILE;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 14);
      }
      ctx.stroke();
    } else if (level.chapter === 4) {
      ctx.fillStyle = 'rgba(255, 248, 220, 0.45)';
      ctx.beginPath();
      ctx.arc(w - 2.3 * TILE, 2.2 * TILE, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e3883';
      ctx.beginPath();
      ctx.arc(w - 2.1 * TILE, 2.05 * TILE, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 16; i++) {
        const sx = ((i * 79) % (w - TILE * 2)) + TILE;
        const sy = ((i * 103) % (h - TILE * 2)) + TILE;
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }
    } else if (level.chapter === 5) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 120 + time * 12) % (w - 40)) + 20;
        const cy = (i * 115 + 65) % (h - 60);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 34, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 16, cy + 3, 18, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 16, cy + 3, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawConduitWires(ctx: CanvasRenderingContext2D, level: LevelDef, sim: SimState): void {
    const targetPos = new Map<string, { x: number; y: number }>();
    for (const b of level.bridges ?? []) targetPos.set(b.id, { x: (b.gx + b.w * 0.5) * TILE, y: b.gy * TILE + 8 });
    for (const g of level.gates ?? []) targetPos.set(g.id, { x: g.gx * TILE + 20, y: (g.gy + g.h * 0.5) * TILE });
    for (const t of level.trapdoors ?? []) targetPos.set(t.id, { x: (t.gx + t.w * 0.5) * TILE, y: t.gy * TILE + 8 });
    for (const f of level.fans ?? []) targetPos.set(f.id, { x: f.gx * TILE + 20, y: f.gy * TILE + 20 });

    const drawWire = (sx: number, sy: number, targets: string[], active: boolean, color: string): void => {
      for (const tid of targets) {
        const dst = targetPos.get(tid);
        if (!dst) continue;
        ctx.save();
        ctx.strokeStyle = active ? color : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = active ? 2.5 : 1.5;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = active ? -sim.time * 24 : 0;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, dst.y);
        ctx.lineTo(dst.x, dst.y);
        ctx.stroke();
        ctx.restore();
      }
    };

    for (const p of level.plates ?? []) {
      drawWire(p.gx * TILE + 20, p.gy * TILE + 20, p.targets, Boolean(sim.plateStates[p.id]), p.color ?? '#ff8fab');
    }
    for (const l of level.levers ?? []) {
      drawWire(l.gx * TILE + 20, l.gy * TILE + 20, l.targets, Boolean(sim.leverStates[l.id]), l.color ?? '#ffd166');
    }
    for (const ts of level.timedSwitches ?? []) {
      drawWire(
        ts.gx * TILE + 20,
        ts.gy * TILE + 20,
        ts.targets,
        (sim.timedTimers[ts.id] ?? 0) > 0,
        ts.color ?? '#ffd166'
      );
    }
    for (const dh of level.dualHearts ?? []) {
      const unlocked = Boolean(sim.dualHeartTimers[dh.id]?.unlocked);
      drawWire(dh.a.gx * TILE + 20, dh.a.gy * TILE + 20, [dh.targetGateId], unlocked, '#ff6b9d');
      drawWire(dh.b.gx * TILE + 20, dh.b.gy * TILE + 20, [dh.targetGateId], unlocked, '#ff6b9d');
    }
  }

  private drawTetherZones(ctx: CanvasRenderingContext2D, level: LevelDef, sim: SimState): void {
    for (const tz of level.tetherZones ?? []) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 143, 171, 0.08)';
      ctx.strokeStyle = 'rgba(255, 143, 171, 0.3)';
      ctx.setLineDash([6, 6]);
      ctx.fillRect(tz.gx * TILE, tz.gy * TILE, tz.w * TILE, tz.h * TILE);
      ctx.strokeRect(tz.gx * TILE, tz.gy * TILE, tz.w * TILE, tz.h * TILE);
      ctx.restore();
    }

    const g = sim.players.girl;
    const b = sim.players.boy;
    if (g.inTether && b.inTether) {
      ctx.save();
      const gx = g.x + PLAYER_W * 0.5;
      const gy = g.y + PLAYER_H * 0.5;
      const bx = b.x + PLAYER_W * 0.5;
      const by = b.y + PLAYER_H * 0.5;
      const midX = (gx + bx) * 0.5;
      const midY = (gy + by) * 0.5 + 14;
      // Soft outer glow stroke + crisp inner line (no shadowBlur!)
      ctx.strokeStyle = 'rgba(255, 143, 171, 0.38)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(midX, midY, bx, by);
      ctx.stroke();

      ctx.strokeStyle = '#ff6b9d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(midX, midY, bx, by);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawMeetingZone(ctx: CanvasRenderingContext2D, level: LevelDef, sim: SimState): void {
    const mz = level.meetingZone;
    const x = mz.gx * TILE;
    const y = mz.gy * TILE;
    const w = mz.w * TILE;
    const h = mz.h * TILE;
    const locked = Boolean(level.meetingGateId && !sim.activeTargets[level.meetingGateId]);

    ctx.save();
    const pulse = 0.85 + Math.sin(sim.time * 3.5) * 0.15;
    ctx.fillStyle = locked ? 'rgba(200, 180, 210, 0.2)' : `rgba(255, 107, 157, ${0.26 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 8, w + 8, h + 8, [26, 26, 4, 4]);
    ctx.fill();

    ctx.strokeStyle = locked ? 'rgba(255,255,255,0.45)' : '#ff6b9d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 4, y - 4, w - 8, h + 4, [24, 24, 4, 4]);
    ctx.stroke();

    const iconY = y - 14 + Math.sin(sim.time * 3) * 2.5;
    if (locked) {
      drawLockIcon(ctx, x + w * 0.5, iconY);
    } else {
      drawHeartIcon(ctx, x + w * 0.5 - 4, iconY, 10, '#ff4d79');
      drawHeartIcon(ctx, x + w * 0.5 + 5, iconY - 2, 8, '#ff8fab');
    }
    ctx.restore();
  }

  private drawMechanics(ctx: CanvasRenderingContext2D, level: LevelDef, sim: SimState): void {
    for (const b of level.bridges ?? []) {
      const open = Boolean(sim.activeTargets[b.id]);
      const x = b.gx * TILE;
      const y = b.gy * TILE;
      const w = b.w * TILE;
      ctx.save();
      if (open) {
        ctx.fillStyle = b.color ?? '#ff8fab';
        ctx.beginPath();
        ctx.roundRect(x, y, w, 15, 5);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.strokeStyle = b.color ?? '#ff8fab';
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x + 2, y + 2, w - 4, 11);
      }
      ctx.restore();
    }

    for (const lb of level.lightBridges ?? []) {
      const lit = Boolean(sim.lightBridgeLit[lb.id]);
      const x = lb.gx * TILE;
      const y = lb.gy * TILE;
      const w = lb.w * TILE;
      ctx.save();
      if (lit) {
        ctx.fillStyle = 'rgba(110, 231, 183, 0.35)';
        ctx.beginPath();
        ctx.roundRect(x - 3, y - 3, w + 6, 20, 9);
        ctx.fill();
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.roundRect(x, y, w, 14, 7);
        ctx.fill();
        drawFlowerIcon(ctx, x + w * 0.28, y + 7);
        drawFlowerIcon(ctx, x + w * 0.72, y + 7);
      } else {
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x + 2, y + 2, w - 4, 10);
      }
      ctx.restore();
    }

    for (const g of level.gates ?? []) {
      const open = Boolean(sim.activeTargets[g.id]);
      const x = g.gx * TILE + 10;
      const y = g.gy * TILE;
      const h = g.h * TILE;
      ctx.save();
      if (!open) {
        ctx.fillStyle = g.color ?? '#ffd166';
        ctx.beginPath();
        ctx.roundRect(x, y, 20, h, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = g.color ?? '#ffd166';
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x, y, 20, 8);
      }
      ctx.restore();
    }

    for (const t of level.trapdoors ?? []) {
      const open = Boolean(sim.activeTargets[t.id]);
      const x = t.gx * TILE;
      const y = t.gy * TILE;
      const w = t.w * TILE;
      ctx.save();
      ctx.fillStyle = '#e9c46a';
      if (!open) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, 13, 4);
        ctx.fill();
        ctx.strokeStyle = '#6c584c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillRect(x, y, 8, 22);
        ctx.fillRect(x + w - 8, y, 8, 22);
      }
      ctx.restore();
    }

    for (const pDef of level.pulleys ?? []) {
      const pState = sim.pulleys.find((p) => p.id === pDef.id);
      if (!pState) continue;
      const ax = pDef.a.gx * TILE;
      const aw = pDef.a.w * TILE;
      const bx = pDef.b.gx * TILE;
      const bw = pDef.b.w * TILE;

      ctx.save();
      ctx.strokeStyle = '#6d6875';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax + aw * 0.5, TILE);
      ctx.lineTo(ax + aw * 0.5, pState.ay);
      ctx.moveTo(bx + bw * 0.5, TILE);
      ctx.lineTo(bx + bw * 0.5, pState.by);
      ctx.stroke();

      for (const [px, py, pw] of [
        [ax, pState.ay, aw],
        [bx, pState.by, bw]
      ]) {
        ctx.fillStyle = '#f4a261';
        ctx.beginPath();
        ctx.roundRect(px, py, pw, 14, 5);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const fDef of level.fragiles ?? []) {
      const fState = sim.fragiles.find((f) => f.id === fDef.id);
      if (!fState || fState.state === 'broken') continue;
      const shake = fState.state === 'cracking' ? Math.sin(sim.time * 48) * 2.5 : 0;
      const x = fDef.gx * TILE + shake;
      const y = fDef.gy * TILE;
      const w = fDef.w * TILE;
      ctx.save();
      ctx.fillStyle = fState.state === 'cracking' ? 'rgba(255, 180, 190, 0.85)' : 'rgba(190, 235, 255, 0.85)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, 13, 4);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (fState.state === 'cracking') {
        ctx.strokeStyle = '#e63946';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.3, y);
        ctx.lineTo(x + w * 0.45, y + 12);
        ctx.moveTo(x + w * 0.65, y);
        ctx.lineTo(x + w * 0.55, y + 12);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const bb of level.beatBlocks ?? []) {
      const solid = bb.group === sim.beatActive;
      const color = bb.group === 'pink' ? '#ff70a6' : '#4ea8de';
      const x = bb.gx * TILE;
      const y = bb.gy * TILE;
      const w = bb.w * TILE;
      ctx.save();
      if (solid) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x + 1, y, w - 2, 16, 6);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.42;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, w - 4, 12);
      }
      ctx.restore();
    }

    for (const r of level.ropeRolls ?? []) {
      const unrolled = Boolean(sim.ropeStates[r.id]);
      const x = r.gx * TILE;
      const y = r.gy * TILE;
      ctx.save();
      if (unrolled) {
        ctx.strokeStyle = '#e9c46a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 20, y + 6);
        ctx.lineTo(x + 20, y + r.length * TILE);
        ctx.stroke();
        ctx.fillStyle = '#f4a261';
        for (let ky = y + 16; ky < y + r.length * TILE; ky += 18) {
          ctx.beginPath();
          ctx.arc(x + 20, ky, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#e9c46a';
        ctx.beginPath();
        ctx.arc(x + 20, y + 18, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6c584c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const f of level.fans ?? []) {
      const on = Boolean(sim.activeTargets[f.id]);
      const x = f.gx * TILE;
      const y = f.gy * TILE;
      ctx.save();
      if (on) {
        ctx.fillStyle = 'rgba(180, 240, 255, 0.22)';
        ctx.fillRect(x + 4, (f.gy - f.height) * TILE, TILE - 8, (f.height + 1) * TILE);

        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const wy = y + TILE - ((sim.time * 130 + i * 55) % (f.height * TILE));
          const wx = x + 10 + (i % 3) * 10;
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx, wy - 16);
        }
        ctx.stroke();
      }
      ctx.fillStyle = on ? '#48cae4' : '#8d99ae';
      ctx.beginPath();
      ctx.roundRect(x + 4, y + TILE - 12, TILE - 8, 12, 4);
      ctx.fill();
      ctx.restore();
    }

    for (const wh of level.windHazards ?? []) {
      const blocked = Boolean(sim.shieldStates[wh.shieldId]);
      if (!blocked) {
        ctx.save();
        ctx.fillStyle = 'rgba(168, 218, 220, 0.2)';
        ctx.fillRect(wh.gx * TILE, wh.gy * TILE, wh.w * TILE, wh.h * TILE);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const prog = (sim.time * 2.2 + i * 0.3) % 1;
          const lx = wh.dir === -1
            ? (wh.gx + wh.w * (1 - prog)) * TILE
            : (wh.gx + wh.w * prog) * TILE;
          const ly = (wh.gy + 0.3 + (i % 3) * 0.6) * TILE;
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + wh.dir * 22, ly);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const sv of level.shieldValves ?? []) {
      const active = Boolean(sim.shieldStates[sv.id]);
      const x = sv.gx * TILE;
      const y = sv.gy * TILE;
      ctx.save();
      ctx.fillStyle = active ? '#52b788' : '#adb5bd';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + TILE - 12, TILE - 12, 12, 5);
      ctx.fill();
      // Vector umbrella canopy icon
      ctx.fillStyle = active ? '#ff8fab' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(x + 20, y + 18, 9, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 20, y + 18);
      ctx.lineTo(x + 20, y + 26);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of level.plates ?? []) {
      const pressed = Boolean(sim.plateStates[p.id]);
      const x = p.gx * TILE + 5;
      const y = p.ceiling
        ? p.gy * TILE
        : p.gy * TILE + TILE - (pressed ? 5 : 10);
      ctx.fillStyle = p.color ?? '#ff8fab';
      ctx.beginPath();
      ctx.roundRect(x, y, TILE - 10, pressed ? 5 : 10, 3);
      ctx.fill();
    }

    for (const l of level.levers ?? []) {
      const on = Boolean(sim.leverStates[l.id]);
      const x = l.gx * TILE + 20;
      const y = l.gy * TILE + TILE;
      ctx.save();
      ctx.fillStyle = '#6d6875';
      ctx.fillRect(x - 10, y - 6, 20, 6);
      ctx.strokeStyle = l.color ?? '#ffd166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x + (on ? 10 : -10), y - 24);
      ctx.stroke();
      ctx.fillStyle = l.color ?? '#ffd166';
      ctx.beginPath();
      ctx.arc(x + (on ? 10 : -10), y - 24, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ts of level.timedSwitches ?? []) {
      const rem = sim.timedTimers[ts.id] ?? 0;
      const dur = ts.duration ?? TIMED_SWITCH_DURATION;
      const x = ts.gx * TILE + 20;
      const y = ts.gy * TILE + 20;
      ctx.save();
      ctx.fillStyle = ts.color ?? '#ffd166';
      ctx.beginPath();
      ctx.arc(x, y + 6, 12, 0, Math.PI * 2);
      ctx.fill();
      if (rem > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(x, y + 6, 15, -Math.PI * 0.5, -Math.PI * 0.5 + (rem / dur) * Math.PI * 2);
        ctx.stroke();
      } else {
        // Simple clock hands vector
        ctx.strokeStyle = '#3d2c3e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x, y + 1);
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x + 4, y + 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const dh of level.dualHearts ?? []) {
      const st = sim.dualHeartTimers[dh.id];
      for (const [pt, t] of [
        [dh.a, st?.a ?? 0],
        [dh.b, st?.b ?? 0]
      ] as const) {
        const cx = pt.gx * TILE + 20;
        const cy = pt.gy * TILE + 24;
        const active = st?.unlocked || t > 0;
        drawHeartIcon(ctx, cx, cy, active ? 13 : 10, active ? '#ff4d79' : 'rgba(255, 143, 171, 0.55)');
      }
    }

    for (const sDef of level.spotlights ?? []) {
      const sState = sim.spotlights.find((s) => s.id === sDef.id);
      if (!sState) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sDef.minGx * TILE + 10, sDef.gy * TILE + 4);
      ctx.lineTo(sDef.maxGx * TILE + 30, sDef.gy * TILE + 4);
      ctx.stroke();

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(sState.x - 13, sDef.gy * TILE + 4, 26, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(sState.x, sDef.gy * TILE + 20, 6, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    }

    for (const pt of level.portals ?? []) {
      for (const pos of [pt.a, pt.b]) {
        const cx = pos.gx * TILE + 20;
        const cy = pos.gy * TILE + 20;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sim.time * 2.5);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const gc of level.gravityCrystals ?? []) {
      const cx = gc.gx * TILE + 20;
      const cy = gc.gy * TILE + 20 + Math.sin(sim.time * 3.5) * 3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const ep of level.echoPads ?? []) {
      const cx = ep.gx * TILE + 20;
      const cy = ep.gy * TILE + 28;
      ctx.save();
      ctx.fillStyle = sim.echo.recording ? '#ff6b9d' : '#80ed99';
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy, 28, 10, 4);
      ctx.fill();
      if (sim.echo.recording) {
        ctx.fillStyle = '#ff4d79';
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawSparkleIcon(ctx, cx, cy - 8, 6.5, '#b8e0d2');
      }
      ctx.restore();
    }
  }

  private drawCrates(ctx: CanvasRenderingContext2D, sim: SimState): void {
    for (const c of sim.crates) {
      ctx.save();
      ctx.fillStyle = '#dda15e';
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#6c584c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ff8fab';
      ctx.fillRect(c.x + c.w * 0.5 - 3, c.y, 6, c.h);
      ctx.fillRect(c.x, c.y + c.h * 0.5 - 3, c.w, 6);
      ctx.restore();
    }
  }

  private drawDarkZones(ctx: CanvasRenderingContext2D, level: LevelDef, sim: SimState): void {
    const zones = level.darkZones ?? [];
    if (zones.length === 0) return;

    const worldW = level.cols * TILE;
    const worldH = level.rows * TILE;
    // Half-resolution mask (4x faster on mobile)
    const maskW = Math.round(worldW * 0.5);
    const maskH = Math.round(worldH * 0.5);
    if (!this.maskCanvas) {
      this.maskCanvas = document.createElement('canvas');
      this.maskCtx = this.maskCanvas.getContext('2d');
    }
    if (!this.maskCanvas || !this.maskCtx) return;

    if (this.maskCanvas.width !== maskW || this.maskCanvas.height !== maskH) {
      this.maskCanvas.width = maskW;
      this.maskCanvas.height = maskH;
    }

    const mctx = this.maskCtx;
    mctx.save();
    mctx.clearRect(0, 0, maskW, maskH);
    mctx.scale(0.5, 0.5);
    mctx.fillStyle = 'rgba(12, 16, 36, 0.9)';
    for (const dz of zones) {
      mctx.fillRect(dz.gx * TILE, dz.gy * TILE, dz.w * TILE, dz.h * TILE);
    }

    mctx.globalCompositeOperation = 'destination-out';

    for (const role of ['girl', 'boy'] as Role[]) {
      const p = sim.players[role];
      const px = p.x + PLAYER_W * 0.5;
      const py = p.y + PLAYER_H * 0.5;
      const g = mctx.createRadialGradient(px, py, 10, px, py, 56);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(px, py, 56, 0, Math.PI * 2);
      mctx.fill();
    }

    for (const sDef of level.spotlights ?? []) {
      const sState = sim.spotlights.find((s) => s.id === sDef.id);
      if (!sState) continue;
      const topY = sDef.gy * TILE + 12;
      const botY = (sDef.gy + sDef.range) * TILE;
      mctx.fillStyle = 'rgba(0,0,0,0.96)';
      mctx.beginPath();
      mctx.moveTo(sState.x - 14, topY);
      mctx.lineTo(sState.x + 14, topY);
      mctx.lineTo(sState.x + TILE * 1.55, botY);
      mctx.lineTo(sState.x - TILE * 1.55, botY);
      mctx.closePath();
      mctx.fill();
    }
    mctx.restore();

    ctx.drawImage(this.maskCanvas, 0, 0, worldW, worldH);

    for (const sDef of level.spotlights ?? []) {
      const sState = sim.spotlights.find((s) => s.id === sDef.id);
      if (!sState) continue;
      const topY = sDef.gy * TILE + 12;
      const botY = (sDef.gy + sDef.range) * TILE;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
      ctx.beginPath();
      ctx.moveTo(sState.x - 12, topY);
      ctx.lineTo(sState.x + 12, topY);
      ctx.lineTo(sState.x + TILE * 1.45, botY);
      ctx.lineTo(sState.x - TILE * 1.45, botY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, sim: SimState): void {
    for (const pt of sim.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'heart') {
        ctx.translate(pt.x, pt.y);
        const s = pt.size / 10;
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-7, -2, -7, -8, 0, -4);
        ctx.bezierCurveTo(7, -8, 7, -2, 0, 4);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
