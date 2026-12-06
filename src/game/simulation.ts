import {
  CLIMB_SPEED,
  COYOTE_TIME,
  DUAL_HEART_WINDOW,
  ECHO_RECORD_DURATION,
  FIXED_DT,
  FRAGILE_BREAK_TIME,
  FRAGILE_REGEN_TIME,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_VEL,
  MOVE_SPEED,
  PLAYER_H,
  PLAYER_W,
  RESPAWN_TIME,
  REUNION_DURATION,
  TILE,
  TIMED_SWITCH_DURATION,
  InputState,
  LevelDef,
  PlayerState,
  Role,
  SimState,
  Snapshot
} from './types';
import {
  DynamicSolids,
  Rect,
  getTile,
  isOnLadderRect,
  moveEntityX,
  moveEntityY,
  rectsOverlap,
  touchesHazard
} from './physics';

export const EMPTY_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  interact: false
};

function makePlayer(role: Role, gx: number, gy: number): PlayerState {
  const spawnX = gx * TILE + (TILE - PLAYER_W) * 0.5;
  const spawnY = gy * TILE + (TILE - PLAYER_H);
  return {
    role,
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    w: PLAYER_W,
    h: PLAYER_H,
    facing: role === 'girl' ? 1 : -1,
    grounded: false,
    onLadder: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    gravityDir: 1,
    respawnTimer: 0,
    spawnX,
    spawnY,
    portalCooldown: 0,
    gravityCooldown: 0,
    idleTimer: 0,
    walkCycle: 0,
    prevJump: false,
    prevInteract: false,
    inTether: false
  };
}

export function createSimState(level: LevelDef, swapStartRoles = false): SimState {
  const girlSpawn = swapStartRoles ? level.spawns.boy : level.spawns.girl;
  const boySpawn = swapStartRoles ? level.spawns.girl : level.spawns.boy;

  const leverStates: Record<string, boolean> = {};
  for (const l of level.levers ?? []) {
    leverStates[l.id] = Boolean(l.initialOn);
  }

  const ropeStates: Record<string, boolean> = {};
  for (const r of level.ropeRolls ?? []) {
    ropeStates[r.id] = Boolean(r.initialUnrolled);
  }

  const plateStates: Record<string, boolean> = {};
  for (const p of level.plates ?? []) {
    plateStates[p.id] = false;
  }

  const timedTimers: Record<string, number> = {};
  for (const ts of level.timedSwitches ?? []) {
    timedTimers[ts.id] = 0;
  }

  const dualHeartTimers: Record<string, { a: number; b: number; unlocked: boolean }> = {};
  for (const dh of level.dualHearts ?? []) {
    dualHeartTimers[dh.id] = { a: 0, b: 0, unlocked: false };
  }

  const shieldStates: Record<string, boolean> = {};
  for (const sv of level.shieldValves ?? []) {
    shieldStates[sv.id] = false;
  }

  const lightBridgeLit: Record<string, boolean> = {};
  for (const lb of level.lightBridges ?? []) {
    lightBridgeLit[lb.id] = false;
  }

  const state: SimState = {
    levelId: level.id,
    tick: 0,
    time: 0,
    phase: 'playing',
    reunionTimer: 0,
    swapStartRoles,
    players: {
      girl: makePlayer('girl', girlSpawn.gx, girlSpawn.gy),
      boy: makePlayer('boy', boySpawn.gx, boySpawn.gy)
    },
    crates: (level.crates ?? []).map((c) => ({
      id: c.id,
      x: c.gx * TILE + 4,
      y: c.gy * TILE + 8,
      vx: 0,
      vy: 0,
      w: 32,
      h: 32,
      spawnX: c.gx * TILE + 4,
      spawnY: c.gy * TILE + 8,
      grounded: false,
      portalCooldown: 0
    })),
    pulleys: (level.pulleys ?? []).map((p) => ({
      id: p.id,
      ay: p.a.startGy * TILE,
      by: p.b.startGy * TILE,
      vyA: 0
    })),
    spotlights: (level.spotlights ?? []).map((s) => ({
      id: s.id,
      x: s.gx * TILE + TILE * 0.5,
      y: s.gy * TILE + 8
    })),
    fragiles: (level.fragiles ?? []).map((f) => ({
      id: f.id,
      state: 'intact',
      timer: 0
    })),
    leverStates,
    plateStates,
    ropeStates,
    timedTimers,
    dualHeartTimers,
    shieldStates,
    lightBridgeLit,
    beatActive: 'pink',
    beatCooldown: 0,
    echo: {
      active: false,
      recording: false,
      recordTimer: 0,
      playIndex: 0,
      frames: [],
      x: 0,
      y: 0,
      facing: 1,
      padId: ''
    },
    activeTargets: {},
    particles: [],
    emotes: [],
    events: []
  };

  recomputeTargets(level, state);
  return state;
}

function getTargetInitial(level: LevelDef, id: string): boolean {
  for (const b of level.bridges ?? []) if (b.id === id) return Boolean(b.initialOpen);
  for (const g of level.gates ?? []) if (g.id === id) return Boolean(g.initialOpen);
  for (const t of level.trapdoors ?? []) if (t.id === id) return Boolean(t.initialOpen);
  for (const f of level.fans ?? []) if (f.id === id) return Boolean(f.initialOn);
  return false;
}

export function recomputeTargets(level: LevelDef, sim: SimState): void {
  const signal: Record<string, boolean> = {};

  for (const p of level.plates ?? []) {
    if (sim.plateStates[p.id]) {
      for (const tid of p.targets) signal[tid] = true;
    }
  }
  for (const l of level.levers ?? []) {
    if (sim.leverStates[l.id]) {
      for (const tid of l.targets) signal[tid] = true;
    }
  }
  for (const ts of level.timedSwitches ?? []) {
    if ((sim.timedTimers[ts.id] ?? 0) > 0) {
      for (const tid of ts.targets) signal[tid] = true;
    }
  }
  for (const dh of level.dualHearts ?? []) {
    if (sim.dualHeartTimers[dh.id]?.unlocked) {
      signal[dh.targetGateId] = true;
    }
  }

  const allTargetIds = new Set<string>();
  for (const b of level.bridges ?? []) allTargetIds.add(b.id);
  for (const g of level.gates ?? []) allTargetIds.add(g.id);
  for (const t of level.trapdoors ?? []) allTargetIds.add(t.id);
  for (const f of level.fans ?? []) allTargetIds.add(f.id);

  for (const id of allTargetIds) {
    const initial = getTargetInitial(level, id);
    const sig = Boolean(signal[id]);
    sim.activeTargets[id] = initial !== sig;
  }
}

export function buildDynamicSolids(level: LevelDef, sim: SimState, entity?: Rect): DynamicSolids {
  const solidBoxes: Rect[] = [];
  const onewayBoxes: Rect[] = [];
  const ladders: Rect[] = [];

  for (const b of level.bridges ?? []) {
    if (sim.activeTargets[b.id]) {
      solidBoxes.push({ x: b.gx * TILE, y: b.gy * TILE, w: b.w * TILE, h: 16 });
    }
  }

  for (const g of level.gates ?? []) {
    if (!sim.activeTargets[g.id]) {
      solidBoxes.push({ x: g.gx * TILE + 8, y: g.gy * TILE, w: 24, h: g.h * TILE });
    }
  }

  for (const t of level.trapdoors ?? []) {
    if (!sim.activeTargets[t.id]) {
      solidBoxes.push({ x: t.gx * TILE, y: t.gy * TILE, w: t.w * TILE, h: 14 });
    }
  }

  for (const pDef of level.pulleys ?? []) {
    const pState = sim.pulleys.find((p) => p.id === pDef.id);
    if (!pState) continue;
    solidBoxes.push({ x: pDef.a.gx * TILE, y: pState.ay, w: pDef.a.w * TILE, h: 14 });
    solidBoxes.push({ x: pDef.b.gx * TILE, y: pState.by, w: pDef.b.w * TILE, h: 14 });
  }

  for (const lb of level.lightBridges ?? []) {
    if (sim.lightBridgeLit[lb.id]) {
      solidBoxes.push({ x: lb.gx * TILE, y: lb.gy * TILE, w: lb.w * TILE, h: 14 });
    }
  }

  for (const fDef of level.fragiles ?? []) {
    const fState = sim.fragiles.find((f) => f.id === fDef.id);
    if (fState && fState.state !== 'broken') {
      solidBoxes.push({ x: fDef.gx * TILE, y: fDef.gy * TILE, w: fDef.w * TILE, h: 14 });
    }
  }

  for (const bb of level.beatBlocks ?? []) {
    if (bb.group === sim.beatActive) {
      const box: Rect = { x: bb.gx * TILE, y: bb.gy * TILE, w: bb.w * TILE, h: 18 };
      // If entity is already overlapping when it flips on, treat as one-way to prevent trapping
      if (entity && rectsOverlap(entity, box)) {
        onewayBoxes.push(box);
      } else {
        solidBoxes.push(box);
      }
    }
  }

  for (const r of level.ropeRolls ?? []) {
    if (sim.ropeStates[r.id]) {
      ladders.push({
        x: r.gx * TILE + 8,
        y: r.gy * TILE,
        w: TILE - 16,
        h: r.length * TILE
      });
      if (entity) {
        onewayBoxes.push({
          x: r.gx * TILE,
          y: (r.gy + 1) * TILE,
          w: TILE,
          h: 10
        });
      }
    } else {
      solidBoxes.push({
        x: r.gx * TILE,
        y: (r.gy + 1) * TILE,
        w: TILE,
        h: 12
      });
    }
  }

  if (entity) {
    for (const c of sim.crates) {
      onewayBoxes.push({ x: c.x + 2, y: c.y, w: c.w - 4, h: 10 });
    }
  }

  return { solidBoxes, onewayBoxes, ladders };
}

function spawnParticles(
  sim: SimState,
  x: number,
  y: number,
  count: number,
  kind: 'heart' | 'sparkle' | 'dust' | 'firework',
  color: string
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (sim.tick % 7) * 0.13;
    const speed = kind === 'firework' ? 90 + (i % 5) * 35 : 35 + (i % 4) * 22;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'heart' ? 40 : 15),
      life: kind === 'firework' ? 1.1 : 0.75,
      maxLife: kind === 'firework' ? 1.1 : 0.75,
      size: kind === 'heart' ? 8 + (i % 3) * 2 : 4 + (i % 3),
      color,
      kind
    });
  }
  if (sim.particles.length > 220) {
    sim.particles.splice(0, sim.particles.length - 220);
  }
}

export function stepSim(
  level: LevelDef,
  sim: SimState,
  inputs: Record<Role, InputState>,
  dt = FIXED_DT
): void {
  sim.events = [];
  sim.tick += 1;
  sim.time += dt;

  // Update emotes & particles regardless of phase
  for (let i = sim.emotes.length - 1; i >= 0; i--) {
    sim.emotes[i].timer -= dt;
    if (sim.emotes[i].timer <= 0) sim.emotes.splice(i, 1);
  }
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const pt = sim.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'firework') pt.vy += 120 * dt;
    else if (pt.kind === 'heart') pt.vy -= 22 * dt;
    pt.life -= dt;
    if (pt.life <= 0) sim.particles.splice(i, 1);
  }

  if (sim.phase === 'reunion') {
    sim.reunionTimer += dt;
    const mz = level.meetingZone;
    const cx = (mz.gx + mz.w * 0.5) * TILE;
    const cy = (mz.gy + mz.h) * TILE - PLAYER_H;

    const g = sim.players.girl;
    const b = sim.players.boy;
    g.x += (cx - PLAYER_W + 3 - g.x) * Math.min(1, dt * 7);
    b.x += (cx - 3 - b.x) * Math.min(1, dt * 7);
    g.y += (cy - g.y) * Math.min(1, dt * 8);
    b.y += (cy - b.y) * Math.min(1, dt * 8);
    g.facing = 1;
    b.facing = -1;

    if (sim.tick % 8 === 0) {
      spawnParticles(sim, cx, cy - 10, 3, 'heart', sim.tick % 16 === 0 ? '#ff6b9d' : '#ff9ebb');
    }
    if (level.id === 20 && sim.tick % 18 === 0) {
      const fx = ((sim.tick * 73) % (level.cols - 2) + 1) * TILE;
      const fy = ((sim.tick * 41) % Math.max(4, Math.floor(level.rows * 0.5)) + 1) * TILE;
      const colors = ['#ff6b9d', '#ffd166', '#8ecae6', '#cdb4db'];
      spawnParticles(sim, fx, fy, 14, 'firework', colors[sim.tick % colors.length]);
    }
    if (sim.reunionTimer >= REUNION_DURATION) {
      sim.phase = 'complete';
    }
    return;
  }

  if (sim.phase === 'complete') {
    return;
  }

  if (sim.beatCooldown > 0) sim.beatCooldown = Math.max(0, sim.beatCooldown - dt);

  // 1. Update timed switches
  for (const ts of level.timedSwitches ?? []) {
    if ((sim.timedTimers[ts.id] ?? 0) > 0) {
      sim.timedTimers[ts.id] = Math.max(0, sim.timedTimers[ts.id] - dt);
    }
  }

  // 2. Update fragile platforms
  for (const f of sim.fragiles) {
    if (f.state === 'cracking') {
      f.timer -= dt;
      if (f.timer <= 0) {
        f.state = 'broken';
        f.timer = FRAGILE_REGEN_TIME;
      }
    } else if (f.state === 'broken') {
      f.timer -= dt;
      if (f.timer <= 0) {
        f.state = 'intact';
        f.timer = 0;
      }
    }
  }

  // 3. Update spotlight cones & light bridges
  for (const lb of level.lightBridges ?? []) {
    let lit = false;
    const lbBox: Rect = { x: lb.gx * TILE, y: lb.gy * TILE, w: lb.w * TILE, h: TILE };
    for (const sDef of level.spotlights ?? []) {
      const sState = sim.spotlights.find((s) => s.id === sDef.id);
      if (!sState) continue;
      const coneTop = sDef.gy * TILE;
      const coneBot = (sDef.gy + sDef.range) * TILE;
      const coneBox: Rect = {
        x: sState.x - TILE * 1.35,
        y: coneTop,
        w: TILE * 2.7,
        h: coneBot - coneTop
      };
      if (rectsOverlap(lbBox, coneBox)) {
        lit = true;
        break;
      }
    }
    sim.lightBridgeLit[lb.id] = lit;
  }

  // 4. Update pulleys based on weight on A vs B
  for (const pDef of level.pulleys ?? []) {
    const pState = sim.pulleys.find((p) => p.id === pDef.id);
    if (!pState) continue;

    let weightA = 0;
    let weightB = 0;

    const aTop = pState.ay;
    const bTop = pState.by;
    const aAx = pDef.a.gx * TILE;
    const aAw = pDef.a.w * TILE;
    const bAx = pDef.b.gx * TILE;
    const bAw = pDef.b.w * TILE;

    const weighBody = (body: { x: number; y: number; w: number; h: number }): void => {
      const footY = body.y + body.h;
      const cx = body.x + body.w * 0.5;
      const overlapA = cx >= aAx + 2 && cx <= aAx + aAw - 2;
      const overlapB = cx >= bAx + 2 && cx <= bAx + bAw - 2;
      if (overlapA && Math.abs(footY - aTop) <= 8) weightA += 1;
      if (overlapB && Math.abs(footY - bTop) <= 8) weightB += 1;
    };

    for (const crate of sim.crates) {
      weighBody(crate);
    }
    for (const role of ['girl', 'boy'] as Role[]) {
      const pl = sim.players[role];
      if (pl.respawnTimer > 0) continue;
      weighBody(pl);
      // Also count player standing on top of a crate resting on pulley A or B
      for (const crate of sim.crates) {
        const onCrate =
          pl.x + pl.w > crate.x + 2 &&
          pl.x < crate.x + crate.w - 2 &&
          Math.abs(pl.y + pl.h - crate.y) <= 8;
        if (!onCrate) continue;
        const cFoot = crate.y + crate.h;
        const cCx = crate.x + crate.w * 0.5;
        if (cCx >= aAx + 2 && cCx <= aAx + aAw - 2 && Math.abs(cFoot - aTop) <= 8) {
          weightA += 1;
        }
        if (cCx >= bAx + 2 && cCx <= bAx + bAw - 2 && Math.abs(cFoot - bTop) <= 8) {
          weightB += 1;
        }
      }
    }

    const prevAy = pState.ay;
    const prevBy = pState.by;
    const minAy = pDef.a.minGy * TILE;
    const maxAy = pDef.a.maxGy * TILE;
    const minBy = pDef.b.minGy * TILE;
    const maxBy = pDef.b.maxGy * TILE;
    const spanA = Math.max(1, maxAy - minAy);
    const spanB = Math.max(1, maxBy - minBy);

    const diff = weightA - weightB;
    if (diff !== 0) {
      const targetSpeed = diff > 0 ? 75 : -75;
      pState.ay = Math.max(minAy, Math.min(maxAy, pState.ay + targetSpeed * dt));
      const normA = (pState.ay - minAy) / spanA;
      pState.by = maxBy - normA * spanB;
      pState.by = Math.max(minBy, Math.min(maxBy, pState.by));
    } else if (weightA === 0 && weightB === 0) {
      const startAy = pDef.a.startGy * TILE;
      const dStart = startAy - pState.ay;
      if (Math.abs(dStart) > 0.5) {
        pState.ay += Math.sign(dStart) * Math.min(Math.abs(dStart), 45 * dt);
        const normA = (pState.ay - minAy) / spanA;
        pState.by = maxBy - normA * spanB;
        pState.by = Math.max(minBy, Math.min(maxBy, pState.by));
      }
    }

    const dAy = pState.ay - prevAy;
    const dBy = pState.by - prevBy;

    // Carry passengers vertically with the moving platforms.
    // When moving downward, only pull bodies fully inside the shaft so overhanging
    // bodies are never dragged down into an adjacent solid floor tile.
    const carry = (body: { x: number; y: number; w: number; h: number }): void => {
      const footY = body.y + body.h;
      const cx = body.x + body.w * 0.5;
      const insideA = dAy > 0 ? body.x >= aAx && body.x + body.w <= aAx + aAw : cx >= aAx + 2 && cx <= aAx + aAw - 2;
      const insideB = dBy > 0 ? body.x >= bAx && body.x + body.w <= bAx + bAw : cx >= bAx + 2 && cx <= bAx + bAw - 2;
      if (insideA && Math.abs(footY - prevAy) <= 8) {
        body.y += dAy;
      } else if (insideB && Math.abs(footY - prevBy) <= 8) {
        body.y += dBy;
      }
    };
    if (dAy !== 0 || dBy !== 0) {
      for (const role of ['girl', 'boy'] as Role[]) {
        if (sim.players[role].respawnTimer <= 0) carry(sim.players[role]);
      }
      for (const crate of sim.crates) carry(crate);
    }
  }

  // 5. Update players
  for (const role of ['girl', 'boy'] as Role[]) {
    stepPlayer(level, sim, sim.players[role], inputs[role], dt);
  }

  // 6. Tether physics (elastic heart bond)
  applyTethers(level, sim, dt);

  // 7. Update crates (pushing, gravity, trapdoors, portals)
  stepCrates(level, sim, dt);

  // 8. Update echo recording & playback
  stepEcho(level, sim, dt);

  // 9. Update switches, plates, dual hearts, shield valves, triggers
  updateInteractionsAndSwitches(level, sim, inputs, dt);

  // 10. Check reunion condition
  checkReunion(level, sim);
}

function stepPlayer(
  level: LevelDef,
  sim: SimState,
  p: PlayerState,
  input: InputState,
  dt: number
): void {
  if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - dt);
  if (p.gravityCooldown > 0) p.gravityCooldown = Math.max(0, p.gravityCooldown - dt);

  if (p.respawnTimer > 0) {
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0) {
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
      p.gravityDir = 1;
      p.onLadder = false;
      spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 10, 'sparkle', '#fff1a8');
    }
    p.prevJump = input.jump;
    p.prevInteract = input.interact;
    return;
  }

  const solids = buildDynamicSolids(level, sim, p);

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir as 1 | -1;
    p.idleTimer = 0;
  } else if (input.jump || input.up || input.down || input.interact) {
    p.idleTimer = 0;
  } else {
    p.idleTimer += dt;
  }

  // Push spotlights when walking into their stand OR holding interact near them
  for (const sDef of level.spotlights ?? []) {
    const sState = sim.spotlights.find((s) => s.id === sDef.id);
    if (!sState) continue;
    const handleBox: Rect = {
      x: sState.x - 18,
      y: sDef.gy * TILE,
      w: 36,
      h: TILE
    };
    const pFootFloorY = Math.floor((p.y + p.h) / TILE);
    if (Math.abs(pFootFloorY - (sDef.gy + 1)) <= 1 && rectsOverlap(p, handleBox) && moveDir !== 0) {
      const minX = sDef.minGx * TILE + TILE * 0.5;
      const maxX = sDef.maxGx * TILE + TILE * 0.5;
      sState.x = Math.max(minX, Math.min(maxX, sState.x + moveDir * 185 * dt));
    }
  }

  const jumpPressed = input.jump && !p.prevJump;
  if (jumpPressed) {
    p.jumpBuffer = JUMP_BUFFER;
  } else if (p.jumpBuffer > 0) {
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  }

  const onLad = isOnLadderRect(p, level, solids.ladders, input.down);
  if (onLad && (input.up || input.down)) {
    p.onLadder = true;
  } else if (!onLad) {
    p.onLadder = false;
  }

  // Check if inside an active fan column
  let inFan = false;
  for (const f of level.fans ?? []) {
    if (!sim.activeTargets[f.id]) continue;
    const fanCol: Rect = {
      x: f.gx * TILE + 2,
      y: (f.gy - f.height) * TILE,
      w: TILE - 4,
      h: (f.height + 1) * TILE
    };
    if (rectsOverlap(p, fanCol)) {
      inFan = true;
      break;
    }
  }

  // Check if inside active wind hazard
  let windAccel = 0;
  for (const w of level.windHazards ?? []) {
    if (sim.shieldStates[w.shieldId]) continue;
    const wBox: Rect = { x: w.gx * TILE, y: w.gy * TILE, w: w.w * TILE, h: w.h * TILE };
    if (rectsOverlap(p, wBox)) {
      windAccel = w.dir * 210;
      break;
    }
  }

  // Horizontal velocity (with gentle ladder centering when climbing vertically)
  p.vx = moveDir * MOVE_SPEED + windAccel;
  if (p.onLadder && moveDir === 0 && (input.up || input.down)) {
    const ladCenterX = Math.floor((p.x + p.w * 0.5) / TILE) * TILE + (TILE - p.w) * 0.5;
    const dxCenter = ladCenterX - p.x;
    if (Math.abs(dxCenter) > 0.5) {
      p.vx = Math.sign(dxCenter) * Math.min(160, Math.abs(dxCenter) / dt);
    }
  }

  // Vertical velocity
  if (p.onLadder) {
    p.vy = ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * CLIMB_SPEED;
    if (p.jumpBuffer > 0) {
      p.onLadder = false;
      p.vy = JUMP_VEL * p.gravityDir;
      p.jumpBuffer = 0;
      triggerJumpEffects(level, sim, p);
    }
  } else {
    if (inFan) {
      const targetVy = input.jump || input.up ? -260 : -195;
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 8);
    } else {
      p.vy += GRAVITY * p.gravityDir * dt;
      p.vy = Math.max(-620, Math.min(620, p.vy));
    }

    if (p.grounded) {
      p.coyoteTimer = COYOTE_TIME;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VEL * p.gravityDir;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      triggerJumpEffects(level, sim, p);
    }

    // Variable jump height cut when releasing jump early
    if (!input.jump && !inFan) {
      if (p.gravityDir === 1 && p.vy < -160) p.vy = -160;
      if (p.gravityDir === -1 && p.vy > 160) p.vy = 160;
    }
  }

  // Push crates horizontally before moving into them
  if (moveDir !== 0) {
    const probe: Rect = { x: p.x + p.vx * dt, y: p.y + 2, w: p.w, h: p.h - 4 };
    for (const crate of sim.crates) {
      if (rectsOverlap(probe, crate) && p.y + p.h > crate.y + 8) {
        crate.vx = moveDir * 175;
      }
    }
  }

  const prevPx = p.x;
  const hitX = moveEntityX(p, p.vx * dt, level, solids);
  if (hitX && p.gravityDir === 1 && moveDir !== 0 && (p.onLadder || p.grounded)) {
    const floorBoundary = Math.floor((p.y + p.h) / TILE) * TILE;
    const overhang = p.y + p.h - floorBoundary;
    if (overhang > 0 && overhang <= 12) {
      const testY = floorBoundary - p.h;
      const testRect: Rect = { x: prevPx + moveDir * 4, y: testY, w: p.w, h: p.h };
      const minGx = Math.floor(testRect.x / TILE);
      const maxGx = Math.floor((testRect.x + testRect.w - 0.001) / TILE);
      const minGy = Math.floor(testRect.y / TILE);
      const maxGy = Math.floor((testRect.y + testRect.h - 0.001) / TILE);
      let blocked = false;
      for (let gy = minGy; gy <= maxGy && !blocked; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          if (getTile(level, gx, gy) === 'solid') {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked && !solids.solidBoxes.some((b) => rectsOverlap(testRect, b))) {
        p.y = testY;
        p.vy = 0;
        p.x = prevPx;
        moveEntityX(p, moveDir * MOVE_SPEED * dt, level, solids);
      }
    }
  }

  // Prevent phasing through crates from the side (skip if already past center, e.g. descending a rope onto a crate)
  if (moveDir !== 0) {
    for (const crate of sim.crates) {
      if (rectsOverlap(p, crate) && p.y + p.h > crate.y + 8) {
        crate.vx = moveDir * 175;
        const pCenter = prevPx + p.w * 0.5;
        const cCenter = crate.x + crate.w * 0.5;
        if (moveDir > 0 && pCenter <= cCenter) p.x = Math.min(p.x, crate.x - p.w);
        else if (moveDir < 0 && pCenter >= cCenter) p.x = Math.max(p.x, crate.x + crate.w);
      }
    }
  }

  const dropOneWay = input.down;
  const vert = moveEntityY(p, p.vy * dt, p.gravityDir, level, solids, dropOneWay);
  p.grounded = vert.grounded || p.onLadder;

  if (Math.abs(p.vx) > 20 && p.grounded) {
    p.walkCycle += dt * 11;
  }

  // Trigger fragile platforms when standing on them
  if (p.grounded && p.gravityDir === 1) {
    for (const fDef of level.fragiles ?? []) {
      const fState = sim.fragiles.find((f) => f.id === fDef.id);
      if (!fState || fState.state !== 'intact') continue;
      const fBox: Rect = { x: fDef.gx * TILE, y: fDef.gy * TILE - 4, w: fDef.w * TILE, h: 10 };
      const feet: Rect = { x: p.x + 2, y: p.y + p.h - 2, w: p.w - 4, h: 6 };
      if (rectsOverlap(feet, fBox)) {
        fState.state = 'cracking';
        fState.timer = FRAGILE_BREAK_TIME;
      }
    }
  }

  // Gravity crystals
  if (p.gravityCooldown <= 0) {
    for (const gc of level.gravityCrystals ?? []) {
      const gcBox: Rect = { x: gc.gx * TILE + 6, y: gc.gy * TILE + 6, w: TILE - 12, h: TILE - 12 };
      if (rectsOverlap(p, gcBox)) {
        p.gravityDir = p.gravityDir === 1 ? -1 : 1;
        p.vy = 0;
        p.grounded = false;
        p.gravityCooldown = 0.6;
        sim.events.push({ type: 'gravity_flip' });
        spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 8, 'sparkle', '#cdb4db');
        break;
      }
    }
  }

  // Portals (require stepping off an exit portal before re-entering)
  for (const portal of level.portals ?? []) {
    const boxA: Rect = { x: portal.a.gx * TILE + 6, y: portal.a.gy * TILE + 6, w: TILE - 12, h: TILE - 12 };
    const boxB: Rect = { x: portal.b.gx * TILE + 6, y: portal.b.gy * TILE + 6, w: TILE - 12, h: TILE - 12 };
    const hitA = rectsOverlap(p, boxA);
    const hitB = !hitA && rectsOverlap(p, boxB);
    if (!hitA && !hitB) continue;
    if (p.portalCooldown > 0) {
      p.portalCooldown = Math.max(p.portalCooldown, 0.2);
    } else {
      const dest = hitA ? portal.b : portal.a;
      p.x = dest.gx * TILE + (TILE - p.w) * 0.5;
      p.y = dest.gy * TILE + (TILE - p.h);
      p.portalCooldown = 0.45;
      sim.events.push({ type: 'portal' });
      spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 10, 'sparkle', portal.color);
    }
    break;
  }

  // Hazards or out of bounds
  if (touchesHazard(p, level) || p.y > level.rows * TILE + 40 || p.y < -80) {
    p.respawnTimer = RESPAWN_TIME;
    sim.events.push({ type: 'respawn', role: p.role });
    spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 10, 'sparkle', '#ff9ebb');
  }

  p.prevJump = input.jump;
}

function triggerJumpEffects(level: LevelDef, sim: SimState, p: PlayerState): void {
  sim.events.push({ type: 'jump', role: p.role });
  spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 4, 'dust', '#ffffff');
  if ((level.beatBlocks?.length ?? 0) > 0 && sim.beatCooldown <= 0) {
    sim.beatActive = sim.beatActive === 'pink' ? 'blue' : 'pink';
    sim.beatCooldown = 0.15;
    sim.events.push({ type: 'beat_flip' });
  }
}

function applyTethers(level: LevelDef, sim: SimState, dt: number): void {
  const g = sim.players.girl;
  const b = sim.players.boy;
  g.inTether = false;
  b.inTether = false;
  if (g.respawnTimer > 0 || b.respawnTimer > 0) return;

  for (const tz of level.tetherZones ?? []) {
    const zoneBox: Rect = { x: tz.gx * TILE, y: tz.gy * TILE, w: tz.w * TILE, h: tz.h * TILE };
    if (rectsOverlap(g, zoneBox) && rectsOverlap(b, zoneBox)) {
      g.inTether = true;
      b.inTether = true;
      const maxDist = (tz.maxDistTiles ?? 4.5) * TILE;
      const gx = g.x + g.w * 0.5;
      const gy = g.y + g.h * 0.5;
      const bx = b.x + b.w * 0.5;
      const by = b.y + b.h * 0.5;
      const dx = bx - gx;
      const dy = by - gy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist && dist > 0.001) {
        const excess = dist - maxDist;
        const nx = dx / dist;
        const ny = dy / dist;
        const solidsG = buildDynamicSolids(level, sim, g);
        const solidsB = buildDynamicSolids(level, sim, b);

        // If one player is grounded and the other is airborne, the grounded one anchors the airborne one
        const gWeight = g.grounded && !b.grounded ? 0.12 : !g.grounded && b.grounded ? 0.88 : 0.5;
        const bWeight = 1 - gWeight;
        const clamp8 = (v: number) => Math.max(-8, Math.min(8, v));

        moveEntityX(g, clamp8(nx * excess * gWeight), level, solidsG);
        moveEntityY(g, clamp8(ny * excess * gWeight), g.gravityDir, level, solidsG);
        g.vy = Math.min(g.vy, 90);
        if (ny < -0.25 && !g.grounded) g.vy -= 260 * dt;

        moveEntityX(b, clamp8(-nx * excess * bWeight), level, solidsB);
        moveEntityY(b, clamp8(-ny * excess * bWeight), b.gravityDir, level, solidsB);
        b.vy = Math.min(b.vy, 90);
        if (ny > 0.25 && !b.grounded) b.vy -= 260 * dt;
      }
      break;
    }
  }
}

function stepCrates(level: LevelDef, sim: SimState, dt: number): void {
  const solids = buildDynamicSolids(level, sim);
  for (const crate of sim.crates) {
    if (crate.portalCooldown > 0) crate.portalCooldown = Math.max(0, crate.portalCooldown - dt);
    const wasGrounded = crate.grounded;
    crate.vy = Math.min(540, crate.vy + GRAVITY * dt);

    moveEntityX(crate, crate.vx * dt, level, solids);
    crate.vx *= 0.72;
    if (Math.abs(crate.vx) < 2) crate.vx = 0;

    const vert = moveEntityY(crate, crate.vy * dt, 1, level, solids);
    crate.grounded = vert.grounded;
    if (!wasGrounded && crate.grounded) {
      sim.events.push({ type: 'crate_land' });
    }

    // Crates can go through portals too!
    if (crate.portalCooldown <= 0) {
      for (const portal of level.portals ?? []) {
        const boxA: Rect = { x: portal.a.gx * TILE + 4, y: portal.a.gy * TILE + 4, w: TILE - 8, h: TILE - 8 };
        const boxB: Rect = { x: portal.b.gx * TILE + 4, y: portal.b.gy * TILE + 4, w: TILE - 8, h: TILE - 8 };
        if (rectsOverlap(crate, boxA)) {
          crate.x = portal.b.gx * TILE + 4;
          crate.y = portal.b.gy * TILE + 6;
          crate.portalCooldown = 0.5;
          sim.events.push({ type: 'portal' });
          break;
        } else if (rectsOverlap(crate, boxB)) {
          crate.x = portal.a.gx * TILE + 4;
          crate.y = portal.a.gy * TILE + 6;
          crate.portalCooldown = 0.5;
          sim.events.push({ type: 'portal' });
          break;
        }
      }
    }

    if (touchesHazard(crate, level) || crate.y > level.rows * TILE + 40) {
      crate.x = crate.spawnX;
      crate.y = crate.spawnY;
      crate.vx = 0;
      crate.vy = 0;
      spawnParticles(sim, crate.x + 16, crate.y + 16, 8, 'sparkle', '#ffd166');
    }
  }
}

function stepEcho(level: LevelDef, sim: SimState, dt: number): void {
  const echo = sim.echo;
  if (!echo.recording && !echo.active) return;

  if (echo.recording) {
    // Find who is recording (nearest player to pad or whichever started)
    const pad = (level.echoPads ?? []).find((ep) => ep.id === echo.padId);
    const g = sim.players.girl;
    const b = sim.players.boy;
    let recPlayer = g;
    if (pad) {
      const px = pad.gx * TILE;
      const py = pad.gy * TILE;
      const dg = Math.hypot(g.x - px, g.y - py);
      const db = Math.hypot(b.x - px, b.y - py);
      if (echo.frames.length === 0) {
        recPlayer = dg <= db ? g : b;
      } else {
        const last = echo.frames[echo.frames.length - 1];
        recPlayer = Math.hypot(g.x - last.x, g.y - last.y) <= Math.hypot(b.x - last.x, b.y - last.y) ? g : b;
      }
    }
    echo.frames.push({ x: recPlayer.x, y: recPlayer.y, facing: recPlayer.facing });
    echo.recordTimer -= dt;
    if (echo.recordTimer <= 0 || echo.frames.length >= Math.round(ECHO_RECORD_DURATION / FIXED_DT)) {
      echo.recording = false;
      echo.active = true;
      echo.playIndex = 0;
      if (echo.frames.length > 0) {
        echo.x = echo.frames[0].x;
        echo.y = echo.frames[0].y;
        echo.facing = echo.frames[0].facing;
      }
    }
  } else if (echo.active && echo.frames.length > 0) {
    const f = echo.frames[echo.playIndex % echo.frames.length];
    echo.x = f.x;
    echo.y = f.y;
    echo.facing = f.facing;
    echo.playIndex = (echo.playIndex + 1) % echo.frames.length;
  }
}

function updateInteractionsAndSwitches(
  level: LevelDef,
  sim: SimState,
  inputs: Record<Role, InputState>,
  dt: number
): void {
  // Pressure plates (players, crates, echo)
  for (const p of level.plates ?? []) {
    const plateBox: Rect = p.ceiling
      ? { x: p.gx * TILE + 4, y: p.gy * TILE, w: TILE - 8, h: 14 }
      : { x: p.gx * TILE + 4, y: p.gy * TILE + TILE - 14, w: TILE - 8, h: 14 };

    let pressed = false;
    for (const role of ['girl', 'boy'] as Role[]) {
      const pl = sim.players[role];
      if (pl.respawnTimer <= 0 && rectsOverlap(pl, plateBox)) pressed = true;
    }
    for (const crate of sim.crates) {
      if (rectsOverlap(crate, plateBox)) pressed = true;
    }
    if (sim.echo.active) {
      const echoBox: Rect = { x: sim.echo.x, y: sim.echo.y, w: PLAYER_W, h: PLAYER_H };
      if (rectsOverlap(echoBox, plateBox)) pressed = true;
    }

    if (pressed !== sim.plateStates[p.id]) {
      sim.plateStates[p.id] = pressed;
      sim.events.push({ type: 'switch', active: pressed });
    }
  }

  // Dual heart pads
  for (const dh of level.dualHearts ?? []) {
    const state = sim.dualHeartTimers[dh.id];
    if (state.unlocked) continue;
    const boxA: Rect = { x: dh.a.gx * TILE + 2, y: dh.a.gy * TILE + 6, w: TILE - 4, h: TILE - 6 };
    const boxB: Rect = { x: dh.b.gx * TILE + 2, y: dh.b.gy * TILE + 6, w: TILE - 4, h: TILE - 6 };

    const g = sim.players.girl;
    const b = sim.players.boy;
    const onA = (g.respawnTimer <= 0 && rectsOverlap(g, boxA)) || (b.respawnTimer <= 0 && rectsOverlap(b, boxA));
    const onB = (g.respawnTimer <= 0 && rectsOverlap(g, boxB)) || (b.respawnTimer <= 0 && rectsOverlap(b, boxB));

    state.a = onA ? DUAL_HEART_WINDOW : Math.max(0, state.a - dt);
    state.b = onB ? DUAL_HEART_WINDOW : Math.max(0, state.b - dt);

    if (state.a > 0 && state.b > 0) {
      state.unlocked = true;
      sim.events.push({ type: 'dual_unlock' });
      spawnParticles(sim, dh.a.gx * TILE + 20, dh.a.gy * TILE + 20, 10, 'heart', '#ff6b9d');
      spawnParticles(sim, dh.b.gx * TILE + 20, dh.b.gy * TILE + 20, 10, 'heart', '#ff6b9d');
    }
  }

  // Shield valves (hold-by-standing OR interact)
  for (const sv of level.shieldValves ?? []) {
    const box: Rect = { x: sv.gx * TILE, y: sv.gy * TILE, w: TILE, h: TILE };
    let held = false;
    for (const role of ['girl', 'boy'] as Role[]) {
      const pl = sim.players[role];
      if (pl.respawnTimer <= 0 && rectsOverlap(pl, box)) {
        held = true;
      }
    }
    sim.shieldStates[sv.id] = held;
  }

  // Edge-triggered Interact actions (levers, ropeRolls, timedSwitches, echoPads)
  for (const role of ['girl', 'boy'] as Role[]) {
    const pl = sim.players[role];
    const inp = inputs[role];
    const interactJustPressed = inp.interact && !pl.prevInteract;
    // Also allow stepping on timed switch or pressing interact near lever/rope/echo
    if (pl.respawnTimer > 0) continue;

    // Timed switch activates on touch OR interact
    for (const ts of level.timedSwitches ?? []) {
      const tsBox: Rect = { x: ts.gx * TILE + 2, y: ts.gy * TILE + 4, w: TILE - 4, h: TILE - 4 };
      if (rectsOverlap(pl, tsBox) && (interactJustPressed || (Math.abs(pl.vx) > 5 && (sim.timedTimers[ts.id] ?? 0) <= 0))) {
        const dur = ts.duration ?? TIMED_SWITCH_DURATION;
        sim.timedTimers[ts.id] = dur;
        sim.events.push({ type: 'switch', active: true });
      }
    }

    if (!interactJustPressed) continue;

    for (const l of level.levers ?? []) {
      const lBox: Rect = { x: l.gx * TILE - 8, y: l.gy * TILE - 4, w: TILE + 16, h: TILE + 8 };
      if (rectsOverlap(pl, lBox)) {
        sim.leverStates[l.id] = !sim.leverStates[l.id];
        sim.events.push({ type: 'switch', active: sim.leverStates[l.id] });
      }
    }

    for (const r of level.ropeRolls ?? []) {
      const rBox: Rect = { x: r.gx * TILE - 10, y: r.gy * TILE - 8, w: TILE + 20, h: TILE + 12 };
      if (rectsOverlap(pl, rBox) && !sim.ropeStates[r.id]) {
        sim.ropeStates[r.id] = true;
        sim.events.push({ type: 'switch', active: true });
        spawnParticles(sim, r.gx * TILE + 20, r.gy * TILE + 20, 8, 'sparkle', '#ffe082');
      }
    }

    for (const ep of level.echoPads ?? []) {
      const eBox: Rect = { x: ep.gx * TILE - 6, y: ep.gy * TILE - 4, w: TILE + 12, h: TILE + 8 };
      if (rectsOverlap(pl, eBox)) {
        if (sim.echo.recording && sim.echo.frames.length > 25) {
          sim.echo.recording = false;
          sim.echo.active = true;
          sim.echo.playIndex = 0;
        } else {
          sim.echo = {
            active: false,
            recording: true,
            recordTimer: ECHO_RECORD_DURATION,
            playIndex: 0,
            frames: [{ x: pl.x, y: pl.y, facing: pl.facing }],
            x: pl.x,
            y: pl.y,
            facing: pl.facing,
            padId: ep.id
          };
          sim.events.push({ type: 'switch', active: true });
        }
      }
    }
  }

  // Note: prevInteract is updated at end of stepPlayer; update here safely if needed? Wait: stepPlayer already updated prevInteract BEFORE updateInteractionsAndSwitches!
  // Let's fix that! In stepPlayer, if prevInteract is updated before updateInteractionsAndSwitches, interactJustPressed would always be false!
  // Let's check: yes! Good catch! Let's fix prevInteract update so stepPlayer does NOT overwrite prevInteract until AFTER updateInteractionsAndSwitches, OR update prevInteract inside updateInteractionsAndSwitches!
  for (const role of ['girl', 'boy'] as Role[]) {
    sim.players[role].prevInteract = inputs[role].interact;
  }

  recomputeTargets(level, sim);
}

function checkReunion(level: LevelDef, sim: SimState): void {
  const g = sim.players.girl;
  const b = sim.players.boy;
  if (g.respawnTimer > 0 || b.respawnTimer > 0) return;
  if (level.meetingGateId && !sim.activeTargets[level.meetingGateId]) return;

  const mz = level.meetingZone;
  const zone: Rect = {
    x: mz.gx * TILE + 4,
    y: mz.gy * TILE + 4,
    w: mz.w * TILE - 8,
    h: mz.h * TILE - 4
  };
  if (rectsOverlap(g, zone) && rectsOverlap(b, zone)) {
    sim.phase = 'reunion';
    sim.reunionTimer = 0;
    sim.events.push({ type: 'reunion' });
    const cx = (mz.gx + mz.w * 0.5) * TILE;
    const cy = (mz.gy + mz.h * 0.5) * TILE;
    spawnParticles(sim, cx, cy, 18, 'heart', '#ff6b9d');
  }
}

const round1 = (v: number): number => Math.round(v * 10) / 10;

export function createSnapshot(sim: SimState): Snapshot {
  return {
    levelId: sim.levelId,
    tick: sim.tick,
    time: round1(sim.time),
    phase: sim.phase,
    reunionTimer: round1(sim.reunionTimer),
    swapStartRoles: sim.swapStartRoles,
    players: {
      girl: {
        x: round1(sim.players.girl.x),
        y: round1(sim.players.girl.y),
        vx: round1(sim.players.girl.vx),
        vy: round1(sim.players.girl.vy),
        facing: sim.players.girl.facing,
        grounded: sim.players.girl.grounded,
        onLadder: sim.players.girl.onLadder,
        gravityDir: sim.players.girl.gravityDir,
        respawnTimer: round1(sim.players.girl.respawnTimer),
        idleTimer: round1(sim.players.girl.idleTimer),
        walkCycle: round1(sim.players.girl.walkCycle),
        inTether: sim.players.girl.inTether
      },
      boy: {
        x: round1(sim.players.boy.x),
        y: round1(sim.players.boy.y),
        vx: round1(sim.players.boy.vx),
        vy: round1(sim.players.boy.vy),
        facing: sim.players.boy.facing,
        grounded: sim.players.boy.grounded,
        onLadder: sim.players.boy.onLadder,
        gravityDir: sim.players.boy.gravityDir,
        respawnTimer: round1(sim.players.boy.respawnTimer),
        idleTimer: round1(sim.players.boy.idleTimer),
        walkCycle: round1(sim.players.boy.walkCycle),
        inTether: sim.players.boy.inTether
      }
    },
    crates: sim.crates.map((c) => ({ id: c.id, x: round1(c.x), y: round1(c.y) })),
    pulleys: sim.pulleys.map((p) => ({ id: p.id, ay: round1(p.ay), by: round1(p.by) })),
    spotlights: sim.spotlights.map((s) => ({ id: s.id, x: round1(s.x) })),
    fragiles: sim.fragiles.map((f) => ({ id: f.id, state: f.state, timer: round1(f.timer) })),
    leverStates: { ...sim.leverStates },
    plateStates: { ...sim.plateStates },
    ropeStates: { ...sim.ropeStates },
    timedTimers: Object.fromEntries(
      Object.entries(sim.timedTimers).map(([k, v]) => [k, round1(v)])
    ),
    dualHeartTimers: Object.fromEntries(
      Object.entries(sim.dualHeartTimers).map(([k, v]) => [k, { a: round1(v.a), b: round1(v.b), unlocked: v.unlocked }])
    ),
    shieldStates: { ...sim.shieldStates },
    lightBridgeLit: { ...sim.lightBridgeLit },
    beatActive: sim.beatActive,
    echo: {
      active: sim.echo.active,
      recording: sim.echo.recording,
      recordTimer: round1(sim.echo.recordTimer),
      x: round1(sim.echo.x),
      y: round1(sim.echo.y),
      facing: sim.echo.facing
    },
    activeTargets: { ...sim.activeTargets },
    events: [...sim.events]
  };
}

/**
 * Local client-side prediction for the Guest's own character at 60Hz.
 * Eliminates input feel lag while Host remains authoritative.
 */
export function stepPredictedPlayer(
  level: LevelDef,
  sim: SimState,
  role: Role,
  input: InputState,
  dt = FIXED_DT
): void {
  if (sim.phase !== 'playing') return;
  const p = sim.players[role];
  if (p.respawnTimer > 0) return;

  const solids = buildDynamicSolids(level, sim, p);
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir as 1 | -1;
    p.idleTimer = 0;
  }

  const jumpPressed = input.jump && !p.prevJump;
  if (jumpPressed) {
    p.jumpBuffer = JUMP_BUFFER;
  } else if (p.jumpBuffer > 0) {
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  }

  const onLad = isOnLadderRect(p, level, solids.ladders, input.down);
  if (onLad && (input.up || input.down)) {
    p.onLadder = true;
  } else if (!onLad) {
    p.onLadder = false;
  }

  let inFan = false;
  for (const f of level.fans ?? []) {
    if (!sim.activeTargets[f.id]) continue;
    const fanCol: Rect = {
      x: f.gx * TILE + 2,
      y: (f.gy - f.height) * TILE,
      w: TILE - 4,
      h: (f.height + 1) * TILE
    };
    if (rectsOverlap(p, fanCol)) {
      inFan = true;
      break;
    }
  }

  let windAccel = 0;
  for (const w of level.windHazards ?? []) {
    if (sim.shieldStates[w.shieldId]) continue;
    const wBox: Rect = { x: w.gx * TILE, y: w.gy * TILE, w: w.w * TILE, h: w.h * TILE };
    if (rectsOverlap(p, wBox)) {
      windAccel = w.dir * 210;
      break;
    }
  }

  p.vx = moveDir * MOVE_SPEED + windAccel;
  if (p.onLadder && moveDir === 0 && (input.up || input.down)) {
    const ladCenterX = Math.floor((p.x + p.w * 0.5) / TILE) * TILE + (TILE - p.w) * 0.5;
    const dxCenter = ladCenterX - p.x;
    if (Math.abs(dxCenter) > 0.5) {
      p.vx = Math.sign(dxCenter) * Math.min(160, Math.abs(dxCenter) / dt);
    }
  }

  if (p.onLadder) {
    p.vy = ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * CLIMB_SPEED;
    if (p.jumpBuffer > 0) {
      p.onLadder = false;
      p.vy = JUMP_VEL * p.gravityDir;
      p.jumpBuffer = 0;
    }
  } else {
    if (inFan) {
      const targetVy = input.jump || input.up ? -260 : -195;
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 8);
    } else {
      p.vy += GRAVITY * p.gravityDir * dt;
      p.vy = Math.max(-620, Math.min(620, p.vy));
    }

    if (p.grounded) {
      p.coyoteTimer = COYOTE_TIME;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VEL * p.gravityDir;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
    }

    if (!input.jump && !inFan) {
      if (p.gravityDir === 1 && p.vy < -160) p.vy = -160;
      if (p.gravityDir === -1 && p.vy > 160) p.vy = 160;
    }
  }

  moveEntityX(p, p.vx * dt, level, solids);
  const vert = moveEntityY(p, p.vy * dt, p.gravityDir, level, solids, input.down);
  p.grounded = vert.grounded || p.onLadder;

  if (Math.abs(p.vx) > 20 && p.grounded) {
    p.walkCycle += dt * 11;
  }

  p.prevJump = input.jump;
  p.prevInteract = input.interact;
}

/**
 * Applies discrete state & reconciles the Guest's predicted player smoothly when a snapshot arrives.
 */
export function applyDiscreteSnapshot(sim: SimState, snap: Snapshot, localRole: Role): void {
  sim.tick = snap.tick;
  sim.time = snap.time;
  const prevPhase = sim.phase;
  sim.phase = snap.phase;
  sim.reunionTimer = snap.reunionTimer;
  sim.swapStartRoles = snap.swapStartRoles;

  if (prevPhase !== 'reunion' && snap.phase === 'reunion') {
    const g = sim.players.girl;
    const b = sim.players.boy;
    spawnParticles(sim, (g.x + b.x) * 0.5 + PLAYER_W * 0.5, (g.y + b.y) * 0.5, 18, 'heart', '#ff6b9d');
  }

  // Reconcile local predicted player gently
  const localSrc = snap.players[localRole];
  const localDst = sim.players[localRole];
  const err = Math.hypot(localSrc.x - localDst.x, localSrc.y - localDst.y);
  if (
    sim.phase !== 'playing' ||
    err > 65 ||
    localSrc.respawnTimer > 0 !== localDst.respawnTimer > 0 ||
    localSrc.gravityDir !== localDst.gravityDir
  ) {
    localDst.x = localSrc.x;
    localDst.y = localSrc.y;
    localDst.vx = localSrc.vx;
    localDst.vy = localSrc.vy;
    localDst.grounded = localSrc.grounded;
    localDst.onLadder = localSrc.onLadder;
    localDst.gravityDir = localSrc.gravityDir;
  } else if (err > 4) {
    localDst.x += (localSrc.x - localDst.x) * 0.22;
    localDst.y += (localSrc.y - localDst.y) * 0.22;
  }
  localDst.respawnTimer = localSrc.respawnTimer;
  localDst.idleTimer = localSrc.idleTimer;
  localDst.inTether = localSrc.inTether;

  // Remote player non-positional fields
  const remoteRole: Role = localRole === 'girl' ? 'boy' : 'girl';
  const remSrc = snap.players[remoteRole];
  const remDst = sim.players[remoteRole];
  remDst.vx = remSrc.vx;
  remDst.vy = remSrc.vy;
  remDst.facing = remSrc.facing;
  remDst.grounded = remSrc.grounded;
  remDst.onLadder = remSrc.onLadder;
  remDst.gravityDir = remSrc.gravityDir;
  remDst.respawnTimer = remSrc.respawnTimer;
  remDst.idleTimer = remSrc.idleTimer;
  remDst.walkCycle = remSrc.walkCycle;
  remDst.inTether = remSrc.inTether;

  for (const sf of snap.fragiles) {
    const df = sim.fragiles.find((f) => f.id === sf.id);
    if (df) {
      df.state = sf.state;
      df.timer = sf.timer;
    }
  }
  sim.leverStates = { ...snap.leverStates };
  sim.plateStates = { ...snap.plateStates };
  sim.ropeStates = { ...snap.ropeStates };
  sim.timedTimers = { ...snap.timedTimers };
  sim.dualHeartTimers = snap.dualHeartTimers;
  sim.shieldStates = { ...snap.shieldStates };
  sim.lightBridgeLit = { ...snap.lightBridgeLit };
  sim.beatActive = snap.beatActive;
  sim.echo.active = snap.echo.active;
  sim.echo.recording = snap.echo.recording;
  sim.echo.recordTimer = snap.echo.recordTimer;
  sim.echo.x = snap.echo.x;
  sim.echo.y = snap.echo.y;
  sim.echo.facing = snap.echo.facing;
  sim.activeTargets = { ...snap.activeTargets };
  sim.events = snap.events;
}

/**
 * Runs every 60Hz render frame on Guest to smoothly interpolate remote partner, crates, pulleys, spotlights,
 * and animate particles/emotes.
 */
export function interpolateGuestFrame(
  sim: SimState,
  targetSnap: Snapshot | null,
  localRole: Role,
  dt: number
): void {
  for (let i = sim.emotes.length - 1; i >= 0; i--) {
    sim.emotes[i].timer -= dt;
    if (sim.emotes[i].timer <= 0) sim.emotes.splice(i, 1);
  }
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const pt = sim.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'firework') pt.vy += 120 * dt;
    else if (pt.kind === 'heart') pt.vy -= 22 * dt;
    pt.life -= dt;
    if (pt.life <= 0) sim.particles.splice(i, 1);
  }

  if (!targetSnap) return;
  const alpha = 1 - Math.exp(-18 * dt);

  const remoteRole: Role = localRole === 'girl' ? 'boy' : 'girl';
  const remSrc = targetSnap.players[remoteRole];
  const remDst = sim.players[remoteRole];
  if (Math.hypot(remSrc.x - remDst.x, remSrc.y - remDst.y) > TILE * 2.5) {
    remDst.x = remSrc.x;
    remDst.y = remSrc.y;
  } else {
    remDst.x += (remSrc.x - remDst.x) * alpha;
    remDst.y += (remSrc.y - remDst.y) * alpha;
  }

  for (const sc of targetSnap.crates) {
    const dc = sim.crates.find((c) => c.id === sc.id);
    if (dc) {
      if (Math.hypot(sc.x - dc.x, sc.y - dc.y) > TILE * 2.5) {
        dc.x = sc.x;
        dc.y = sc.y;
      } else {
        dc.x += (sc.x - dc.x) * alpha;
        dc.y += (sc.y - dc.y) * alpha;
      }
    }
  }
  for (const sp of targetSnap.pulleys) {
    const dp = sim.pulleys.find((p) => p.id === sp.id);
    if (dp) {
      dp.ay += (sp.ay - dp.ay) * alpha;
      dp.by += (sp.by - dp.by) * alpha;
    }
  }
  for (const ss of targetSnap.spotlights) {
    const ds = sim.spotlights.find((s) => s.id === ss.id);
    if (ds) {
      ds.x += (ss.x - ds.x) * alpha;
    }
  }
}

export function applySnapshot(sim: SimState, snap: Snapshot, lerpFactor = 0.45): void {
  sim.tick = snap.tick;
  sim.time = snap.time;
  const prevPhase = sim.phase;
  sim.phase = snap.phase;
  sim.reunionTimer = snap.reunionTimer;
  sim.swapStartRoles = snap.swapStartRoles;

  if (prevPhase !== 'reunion' && snap.phase === 'reunion') {
    const g = sim.players.girl;
    const b = sim.players.boy;
    spawnParticles(sim, (g.x + b.x) * 0.5 + PLAYER_W * 0.5, (g.y + b.y) * 0.5, 18, 'heart', '#ff6b9d');
  }

  for (const role of ['girl', 'boy'] as Role[]) {
    const src = snap.players[role];
    const dst = sim.players[role];
    if (Math.hypot(src.x - dst.x, src.y - dst.y) > TILE * 2.5) {
      dst.x = src.x;
      dst.y = src.y;
    } else {
      dst.x += (src.x - dst.x) * lerpFactor;
      dst.y += (src.y - dst.y) * lerpFactor;
    }
    dst.vx = src.vx;
    dst.vy = src.vy;
    dst.facing = src.facing;
    dst.grounded = src.grounded;
    dst.onLadder = src.onLadder;
    dst.gravityDir = src.gravityDir;
    dst.respawnTimer = src.respawnTimer;
    dst.idleTimer = src.idleTimer;
    dst.walkCycle = src.walkCycle;
    dst.inTether = src.inTether;
  }

  for (const sc of snap.crates) {
    const dc = sim.crates.find((c) => c.id === sc.id);
    if (dc) {
      dc.x += (sc.x - dc.x) * lerpFactor;
      dc.y += (sc.y - dc.y) * lerpFactor;
    }
  }
  for (const sp of snap.pulleys) {
    const dp = sim.pulleys.find((p) => p.id === sp.id);
    if (dp) {
      dp.ay = sp.ay;
      dp.by = sp.by;
    }
  }
  for (const ss of snap.spotlights) {
    const ds = sim.spotlights.find((s) => s.id === ss.id);
    if (ds) ds.x = ss.x;
  }
  for (const sf of snap.fragiles) {
    const df = sim.fragiles.find((f) => f.id === sf.id);
    if (df) {
      df.state = sf.state;
      df.timer = sf.timer;
    }
  }
  sim.leverStates = { ...snap.leverStates };
  sim.plateStates = { ...snap.plateStates };
  sim.ropeStates = { ...snap.ropeStates };
  sim.timedTimers = { ...snap.timedTimers };
  sim.dualHeartTimers = snap.dualHeartTimers;
  sim.shieldStates = { ...snap.shieldStates };
  sim.lightBridgeLit = { ...snap.lightBridgeLit };
  sim.beatActive = snap.beatActive;
  sim.echo.active = snap.echo.active;
  sim.echo.recording = snap.echo.recording;
  sim.echo.recordTimer = snap.echo.recordTimer;
  sim.echo.x = snap.echo.x;
  sim.echo.y = snap.echo.y;
  sim.echo.facing = snap.echo.facing;
  sim.activeTargets = { ...snap.activeTargets };
  sim.events = snap.events;
}

// Helper for verifying helper tile queries in tests
export { getTile };
