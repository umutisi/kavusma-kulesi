import { describe, expect, it } from 'vitest';
import { LEVELS, getLevelById } from '../src/levels/levels';
import { EMPTY_INPUT, createSimState, stepSim } from '../src/game/simulation';
import { getTile } from '../src/game/physics';
import { FIXED_DT, InputState, LevelDef, REUNION_DURATION, Role, TILE } from '../src/game/types';

function runTicks(
  level: LevelDef,
  sim: ReturnType<typeof createSimState>,
  ticks: number,
  girlInput: Partial<InputState> = {},
  boyInput: Partial<InputState> = {}
) {
  const gIn: InputState = { ...EMPTY_INPUT, ...girlInput };
  const bIn: InputState = { ...EMPTY_INPUT, ...boyInput };
  for (let i = 0; i < ticks; i++) {
    stepSim(level, sim, { girl: gIn, boy: bIn }, FIXED_DT);
  }
}

describe('All 20 levels structural & geometric integrity', () => {
  it('has exactly 20 levels numbered 1..20 with 4 levels per chapter', () => {
    expect(LEVELS).toHaveLength(20);
    LEVELS.forEach((lvl, idx) => {
      expect(lvl.id).toBe(idx + 1);
      expect(lvl.chapter).toBe(Math.floor(idx / 4) + 1);
      expect(lvl.title.trim().length).toBeGreaterThan(2);
      expect(lvl.hint.trim().length).toBeGreaterThan(10);
      expect(lvl.quote.trim().length).toBeGreaterThan(10);
    });
  });

  it('validates every level grid dimensions, spawns, meetingZone, and link IDs', () => {
    for (const lvl of LEVELS) {
      expect(lvl.grid).toHaveLength(lvl.rows);
      for (let r = 0; r < lvl.rows; r++) {
        expect(lvl.grid[r], `Level ${lvl.id} row ${r}`).toHaveLength(lvl.cols);
      }

      // Spawns must be empty/ladder tiles (not solid or hazard)
      for (const role of ['girl', 'boy'] as Role[]) {
        const sp = lvl.spawns[role];
        const t = getTile(lvl, sp.gx, sp.gy);
        expect(['empty', 'ladder'], `Level ${lvl.id} ${role} spawn`).toContain(t);
      }

      // Meeting zone must be unobstructed
      for (let gy = lvl.meetingZone.gy; gy < lvl.meetingZone.gy + lvl.meetingZone.h; gy++) {
        for (let gx = lvl.meetingZone.gx; gx < lvl.meetingZone.gx + lvl.meetingZone.w; gx++) {
          expect(getTile(lvl, gx, gy), `Level ${lvl.id} meetingZone (${gx},${gy})`).not.toBe('solid');
        }
      }

      // Target IDs referenced by triggers must exist
      const targetIds = new Set<string>([
        ...(lvl.bridges ?? []).map((b) => b.id),
        ...(lvl.gates ?? []).map((g) => g.id),
        ...(lvl.trapdoors ?? []).map((t) => t.id),
        ...(lvl.fans ?? []).map((f) => f.id)
      ]);

      for (const p of lvl.plates ?? []) {
        expect(getTile(lvl, p.gx, p.gy), `L${lvl.id} plate ${p.id}`).toBe('empty');
        for (const tid of p.targets) expect(targetIds.has(tid), `L${lvl.id} target ${tid}`).toBe(true);
      }
      for (const l of lvl.levers ?? []) {
        expect(getTile(lvl, l.gx, l.gy), `L${lvl.id} lever ${l.id}`).toBe('empty');
        for (const tid of l.targets) expect(targetIds.has(tid), `L${lvl.id} target ${tid}`).toBe(true);
      }
      for (const ts of lvl.timedSwitches ?? []) {
        expect(getTile(lvl, ts.gx, ts.gy), `L${lvl.id} timed ${ts.id}`).toBe('empty');
        for (const tid of ts.targets) expect(targetIds.has(tid), `L${lvl.id} target ${tid}`).toBe(true);
      }
      for (const dh of lvl.dualHearts ?? []) {
        expect(getTile(lvl, dh.a.gx, dh.a.gy), `L${lvl.id} dh.a`).toBe('empty');
        expect(getTile(lvl, dh.b.gx, dh.b.gy), `L${lvl.id} dh.b`).toBe('empty');
        expect(targetIds.has(dh.targetGateId), `L${lvl.id} dh target`).toBe(true);
      }
      if (lvl.meetingGateId) {
        expect(targetIds.has(lvl.meetingGateId), `L${lvl.id} meetingGateId`).toBe(true);
      }
      const shieldIds = new Set((lvl.shieldValves ?? []).map((s) => s.id));
      for (const wh of lvl.windHazards ?? []) {
        expect(shieldIds.has(wh.shieldId), `L${lvl.id} shieldId ${wh.shieldId}`).toBe(true);
      }

      // Pulley shafts must stay free of solid tiles across vertical travel
      for (const pul of lvl.pulleys ?? []) {
        for (const end of [pul.a, pul.b]) {
          for (let gy = end.minGy; gy <= end.maxGy; gy++) {
            for (let gx = end.gx; gx < end.gx + end.w; gx++) {
              expect(getTile(lvl, gx, gy), `L${lvl.id} pulley shaft (${gx},${gy})`).toBe('empty');
            }
          }
        }
      }

      // No ladder tile may have '#' directly above it
      for (let gy = 1; gy < lvl.rows - 1; gy++) {
        for (let gx = 1; gx < lvl.cols - 1; gx++) {
          if (getTile(lvl, gx, gy) === 'ladder') {
            expect(getTile(lvl, gx, gy - 1), `L${lvl.id} ladder top blocked at (${gx},${gy})`).not.toBe('solid');
          }
        }
      }

      // No ropeRoll may pass through '#' tiles
      for (const r of lvl.ropeRolls ?? []) {
        for (let gy = r.gy; gy < r.gy + r.length; gy++) {
          expect(getTile(lvl, r.gx, gy), `L${lvl.id} rope ${r.id} blocked at (${r.gx},${gy})`).not.toBe('solid');
        }
      }

      // No fan column may pass through '#' tiles
      for (const f of lvl.fans ?? []) {
        for (let gy = f.gy - f.height; gy <= f.gy; gy++) {
          expect(getTile(lvl, f.gx, gy), `L${lvl.id} fan ${f.id} blocked at (${f.gx},${gy})`).not.toBe('solid');
        }
      }

      // Every meetingZone tile must have floor support underneath (solid, trapdoor, bridge, or lightBridge)
      const floorY = lvl.meetingZone.gy + lvl.meetingZone.h;
      for (let gx = lvl.meetingZone.gx; gx < lvl.meetingZone.gx + lvl.meetingZone.w; gx++) {
        const isSolid = getTile(lvl, gx, floorY) === 'solid';
        const hasTrap = (lvl.trapdoors ?? []).some((t) => t.gy === floorY && gx >= t.gx && gx < t.gx + t.w);
        const hasBridge = (lvl.bridges ?? []).some((b) => b.gy === floorY && gx >= b.gx && gx < b.gx + b.w);
        const hasLight = (lvl.lightBridges ?? []).some((lb) => lb.gy === floorY && gx >= lb.gx && gx < lb.gx + lb.w);
        expect(isSolid || hasTrap || hasBridge || hasLight, `L${lvl.id} meetingZone floor (${gx},${floorY})`).toBe(true);
      }

      // Every non-ceiling interactive tile / spawn / crate must have floor support underneath
      const hasFloorAt = (gx: number, gy: number): boolean => {
        const below = gy + 1;
        if (getTile(lvl, gx, below) === 'solid') return true;
        if ((lvl.pulleys ?? []).some((p) => (p.a.startGy === below && gx >= p.a.gx && gx < p.a.gx + p.a.w) || (p.b.startGy === below && gx >= p.b.gx && gx < p.b.gx + p.b.w))) return true;
        if ((lvl.trapdoors ?? []).some((t) => t.gy === below && gx >= t.gx && gx < t.gx + t.w)) return true;
        if ((lvl.bridges ?? []).some((b) => b.gy === below && gx >= b.gx && gx < b.gx + b.w)) return true;
        if ((lvl.lightBridges ?? []).some((lb) => lb.gy === below && gx >= lb.gx && gx < lb.gx + lb.w)) return true;
        if ((lvl.fragiles ?? []).some((f) => f.gy === below && gx >= f.gx && gx < f.gx + f.w)) return true;
        return false;
      };
      for (const sp of [lvl.spawns.girl, lvl.spawns.boy]) {
        expect(hasFloorAt(sp.gx, sp.gy), `L${lvl.id} spawn floor (${sp.gx},${sp.gy})`).toBe(true);
      }
      for (const p of lvl.plates ?? []) {
        if (!p.ceiling) expect(hasFloorAt(p.gx, p.gy), `L${lvl.id} plate ${p.id} floor`).toBe(true);
      }
      for (const l of lvl.levers ?? []) expect(hasFloorAt(l.gx, l.gy), `L${lvl.id} lever ${l.id} floor`).toBe(true);
      for (const ts of lvl.timedSwitches ?? []) expect(hasFloorAt(ts.gx, ts.gy), `L${lvl.id} ts ${ts.id} floor`).toBe(true);
      for (const dh of lvl.dualHearts ?? []) {
        expect(hasFloorAt(dh.a.gx, dh.a.gy), `L${lvl.id} dh.a floor`).toBe(true);
        expect(hasFloorAt(dh.b.gx, dh.b.gy), `L${lvl.id} dh.b floor`).toBe(true);
      }
      for (const c of lvl.crates ?? []) expect(hasFloorAt(c.gx, c.gy), `L${lvl.id} crate ${c.id} floor`).toBe(true);
      for (const sv of lvl.shieldValves ?? []) expect(hasFloorAt(sv.gx, sv.gy), `L${lvl.id} sv ${sv.id} floor`).toBe(true);
      for (const ep of lvl.echoPads ?? []) expect(hasFloorAt(ep.gx, ep.gy), `L${lvl.id} ep ${ep.id} floor`).toBe(true);
    }
  });
});

describe('Core physics & all 12 cooperative mechanics', () => {
  function makeArena(): LevelDef {
    return {
      id: 99,
      chapter: 1,
      chapterTitle: 'Test',
      title: 'Arena',
      hint: 'Test arena hint string',
      quote: 'Test quote string',
      cols: 12,
      rows: 10,
      grid: [
        '############',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '############'
      ],
      spawns: { girl: { gx: 2, gy: 8 }, boy: { gx: 9, gy: 8 } },
      meetingZone: { gx: 5, gy: 8, w: 2, h: 1 }
    };
  }

  it('jump height clears 2 tiles (80px) but cannot reach 3 tiles (120px)', () => {
    const arena = makeArena();
    const sim = createSimState(arena);
    runTicks(arena, sim, 10);
    const startY = sim.players.girl.y;
    runTicks(arena, sim, 1, { jump: true });
    let minY = startY;
    for (let i = 0; i < 40; i++) {
      stepSim(arena, sim, { girl: { ...EMPTY_INPUT, jump: true }, boy: EMPTY_INPUT }, FIXED_DT);
      if (sim.players.girl.y < minY) minY = sim.players.girl.y;
    }
    const maxRise = startY - minY;
    expect(maxRise).toBeGreaterThan(80);
    expect(maxRise).toBeLessThan(118);
  });

  it('plate + bridge and lever + gate work deterministically', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      plates: [{ id: 'p1', gx: 2, gy: 8, targets: ['b1'] }],
      bridges: [{ id: 'b1', gx: 5, gy: 6, w: 2 }],
      levers: [{ id: 'l1', gx: 9, gy: 8, targets: ['g1'] }],
      gates: [{ id: 'g1', gx: 4, gy: 7, h: 2 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 2);
    expect(sim.plateStates['p1']).toBe(true);
    expect(sim.activeTargets['b1']).toBe(true);
    expect(sim.activeTargets['g1']).toBe(false);

    // Toggle lever with interact edge
    runTicks(lvl, sim, 1, {}, { interact: true });
    expect(sim.leverStates['l1']).toBe(true);
    expect(sim.activeTargets['g1']).toBe(true);
  });

  it('ropeRoll unrolls when interacted and becomes climbable', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      ropeRolls: [{ id: 'r1', gx: 2, gy: 5, length: 4 }]
    };
    lvl.spawns.girl = { gx: 2, gy: 5 };
    lvl.grid[6] = '##.#########';
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 2);
    expect(sim.ropeStates['r1']).toBe(false);
    runTicks(lvl, sim, 1, { interact: true });
    expect(sim.ropeStates['r1']).toBe(true);
    // Climb down
    runTicks(lvl, sim, 30, { down: true });
    expect(sim.players.girl.y).toBeGreaterThan(6 * TILE);
  });

  it('pulleyPair shifts weight when one side is heavier', () => {
    const lvl = getLevelById(5);
    const sim = createSimState(lvl);
    // Boy starts on pulley B (gx=8..9); capture baseline before Girl pushes crate onto pulley A
    const pulBefore = { ...sim.pulleys[0] };
    // Girl pushes crate onto pulley A (gx=2..4) and rides it down (weightA=2 > weightB=1)
    runTicks(lvl, sim, 90, { left: true }, {});
    runTicks(lvl, sim, 80, {}, {});
    expect(sim.pulleys[0].ay).toBeGreaterThan(pulBefore.ay);
    expect(sim.pulleys[0].by).toBeLessThan(pulBefore.by);
  });

  it('crate falls through open trapdoor onto lower floor', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      crates: [{ id: 'c1', gx: 5, gy: 3 }],
      trapdoors: [{ id: 't1', gx: 5, gy: 4, w: 2 }],
      levers: [{ id: 'l1', gx: 9, gy: 8, targets: ['t1'] }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 30);
    expect(sim.crates[0].y).toBeLessThan(4 * TILE);
    runTicks(lvl, sim, 1, {}, { interact: true });
    expect(sim.activeTargets['t1']).toBe(true);
    runTicks(lvl, sim, 60);
    expect(sim.crates[0].y).toBeGreaterThan(7 * TILE);
  });

  it('timedSwitch stays active for duration and auto-expires', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      timedSwitches: [{ id: 'ts1', gx: 2, gy: 8, targets: ['g1'], duration: 1.0 }],
      gates: [{ id: 'g1', gx: 5, gy: 7, h: 2 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 2, { interact: true });
    expect(sim.activeTargets['g1']).toBe(true);
    runTicks(lvl, sim, 70);
    expect(sim.activeTargets['g1']).toBe(false);
  });

  it('fan lifts player upward when active', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      fans: [{ id: 'f1', gx: 2, gy: 8, height: 6, initialOn: true }]
    };
    const sim = createSimState(lvl);
    const startY = sim.players.girl.y;
    runTicks(lvl, sim, 50);
    expect(sim.players.girl.y).toBeLessThan(startY - TILE * 2);
  });

  it('spotlight illuminates lightBridge when pushed over it', () => {
    const lvl = getLevelById(10);
    const sim = createSimState(lvl);
    expect(sim.lightBridgeLit['lb1']).toBe(false);
    runTicks(lvl, sim, 35, {}, { right: true });
    expect(sim.lightBridgeLit['lb1']).toBe(true);
  });

  it('fragile platform cracks, breaks, and regenerates', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      fragiles: [{ id: 'fr1', gx: 2, gy: 7, w: 2 }]
    };
    lvl.spawns.girl = { gx: 2, gy: 6 };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 10);
    expect(sim.fragiles[0].state).toBe('cracking');
    runTicks(lvl, sim, 55);
    expect(sim.fragiles[0].state).toBe('broken');
    runTicks(lvl, sim, 160);
    expect(sim.fragiles[0].state).toBe('intact');
  });

  it('windHazard pushes player back unless partner holds shieldValve', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      windHazards: [{ id: 'wh1', gx: 3, gy: 7, w: 4, h: 2, dir: -1, shieldId: 'sv1' }],
      shieldValves: [{ id: 'sv1', gx: 9, gy: 8 }]
    };
    lvl.spawns.girl = { gx: 4, gy: 8 };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 20, {}, { left: true }); // boy leaves sv1
    const beforeX = sim.players.girl.x;
    runTicks(lvl, sim, 20, {}, {}); // wind blows girl left
    expect(sim.players.girl.x).toBeLessThan(beforeX);
  });

  it('beatBlock flips active color on jump', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      beatBlocks: [{ id: 'bb1', gx: 4, gy: 7, w: 2, group: 'pink' }]
    };
    const sim = createSimState(lvl);
    expect(sim.beatActive).toBe('pink');
    runTicks(lvl, sim, 2);
    runTicks(lvl, sim, 1, { jump: true });
    expect(sim.beatActive).toBe('blue');
  });

  it('portal teleports player and crate', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      portals: [{ id: 'pt1', a: { gx: 2, gy: 8 }, b: { gx: 7, gy: 4 }, color: '#cdb4db' }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 1);
    expect(sim.players.girl.x).toBeCloseTo(7 * TILE + (TILE - 24) * 0.5, 1);
    expect(sim.players.girl.y).toBeCloseTo(4 * TILE + (TILE - 34), 0);
  });

  it('gravityCrystal flips gravity upside down for ceiling walking', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      gravityCrystals: [{ id: 'gc1', gx: 2, gy: 8 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 5);
    expect(sim.players.girl.gravityDir).toBe(-1);
    runTicks(lvl, sim, 60);
    expect(sim.players.girl.y).toBeLessThan(2 * TILE);
  });

  it('echoPad records 4s path and loops ghost holding plate', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      echoPads: [{ id: 'ep1', gx: 2, gy: 8 }],
      plates: [{ id: 'p1', gx: 4, gy: 8, targets: ['g1'] }],
      gates: [{ id: 'g1', gx: 7, gy: 7, h: 2 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 2);
    runTicks(lvl, sim, 1, { interact: true }); // start recording
    expect(sim.echo.recording).toBe(true);
    // Walk right onto plate p1 (x=160..200) and wait out recording
    runTicks(lvl, sim, 28, { right: true });
    runTicks(lvl, sim, 232, {});
    expect(sim.echo.recording).toBe(false);
    expect(sim.echo.active).toBe(true);
    // Girl walks away from plate; echo keeps replaying onto plate!
    runTicks(lvl, sim, 60, { left: true });
    expect(sim.plateStates['p1']).toBe(true);
  });

  it('tetherZone binds players within max distance', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      tetherZones: [{ gx: 1, gy: 1, w: 10, h: 8, maxDistTiles: 3.0 }]
    };
    lvl.spawns.girl = { gx: 4, gy: 8 };
    lvl.spawns.boy = { gx: 6, gy: 8 };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 90, { left: true }, { right: true });
    const dist = Math.hypot(sim.players.girl.x - sim.players.boy.x, sim.players.girl.y - sim.players.boy.y);
    expect(dist).toBeLessThanOrEqual(3.3 * TILE);
  });

  it('dualHeart unlocks meetingGate and completes reunion hug', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      meetingGateId: 'gMeet',
      gates: [{ id: 'gMeet', gx: 4, gy: 7, h: 2 }],
      dualHearts: [{ id: 'dh1', a: { gx: 2, gy: 8 }, b: { gx: 9, gy: 8 }, targetGateId: 'gMeet' }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 5);
    expect(sim.dualHeartTimers['dh1'].unlocked).toBe(true);
    expect(sim.activeTargets['gMeet']).toBe(true);

    // Both walk into meetingZone (gx=5..6)
    runTicks(lvl, sim, 90, { right: true }, { left: true });
    expect(sim.phase === 'reunion' || sim.phase === 'complete').toBe(true);

    runTicks(lvl, sim, Math.ceil(REUNION_DURATION / FIXED_DT) + 10);
    expect(sim.phase).toBe('complete');
  });

  it('completes Level 1 end-to-end via real cooperative scripted inputs', () => {
    const lvl1 = getLevelById(1);
    const sim = createSimState(lvl1);

    // 1. Boy walks right onto p1 (gx=2, gy=15) while Girl walks right across b1 to ladder at x=9
    runTicks(lvl1, sim, 14, {}, { right: true });
    expect(sim.plateStates['p1']).toBe(true);
    runTicks(lvl1, sim, 105, { right: true }, {});
    expect(sim.players.girl.x).toBeGreaterThan(8 * TILE);

    // 2. Girl climbs down ladder at x=9 to middle floor (gy=8), then walks left onto p2 (gx=8, gy=8)
    runTicks(lvl1, sim, 130, { down: true }, {});
    runTicks(lvl1, sim, 18, { left: true }, {});
    expect(
      sim.plateStates['p2'],
      `girl=(${sim.players.girl.x.toFixed(1)},${sim.players.girl.y.toFixed(1)},respawn=${sim.players.girl.respawnTimer}) boy=(${sim.players.boy.x.toFixed(1)},${sim.players.boy.y.toFixed(1)})`
    ).toBe(true);
    expect(sim.activeTargets['b2']).toBe(true);

    // 3. Boy walks right across b2 to ladder at x=10, climbs up to middle floor (gy=8)
    runTicks(lvl1, sim, 140, {}, { right: true });
    runTicks(lvl1, sim, 150, {}, { up: true });

    // 4. Both walk into center meetingZone (gx=4..6, gy=8) and hug!
    runTicks(lvl1, sim, 130, { left: true }, { left: true });
    expect(sim.phase === 'reunion' || sim.phase === 'complete').toBe(true);
  });
});

describe('Scripted playthrough verification for ALL 20 levels (1..20)', () => {
  function walkTo(
    lvl: LevelDef,
    sim: ReturnType<typeof createSimState>,
    role: Role,
    targetGx: number,
    maxTicks = 280
  ) {
    const targetX = targetGx * TILE + (TILE - 24) * 0.5;
    for (let i = 0; i < maxTicks; i++) {
      if (sim.phase !== 'playing') return;
      const p = sim.players[role];
      const dx = targetX - p.x;
      if (Math.abs(dx) <= 4) return;
      const inp: InputState = { ...EMPTY_INPUT, left: dx < 0, right: dx > 0 };
      stepSim(lvl, sim, role === 'girl' ? { girl: inp, boy: EMPTY_INPUT } : { girl: EMPTY_INPUT, boy: inp }, FIXED_DT);
    }
  }

  function climbTo(
    lvl: LevelDef,
    sim: ReturnType<typeof createSimState>,
    role: Role,
    targetGy: number,
    maxTicks = 280
  ) {
    const targetY = targetGy * TILE + (TILE - 34);
    for (let i = 0; i < maxTicks; i++) {
      if (sim.phase !== 'playing') return;
      const p = sim.players[role];
      const dy = targetY - p.y;
      if (Math.abs(dy) <= 4) return;
      const inp: InputState = { ...EMPTY_INPUT, up: dy < 0, down: dy > 0 };
      stepSim(lvl, sim, role === 'girl' ? { girl: inp, boy: EMPTY_INPUT } : { girl: EMPTY_INPUT, boy: inp }, FIXED_DT);
    }
  }

  function interact(lvl: LevelDef, sim: ReturnType<typeof createSimState>, role: Role) {
    runTicks(lvl, sim, 1, role === 'girl' ? { interact: true } : {}, role === 'boy' ? { interact: true } : {});
    runTicks(lvl, sim, 2);
  }

  function jump(lvl: LevelDef, sim: ReturnType<typeof createSimState>, role: Role) {
    runTicks(lvl, sim, 1, role === 'girl' ? { jump: true } : {}, role === 'boy' ? { jump: true } : {});
    runTicks(lvl, sim, 2);
  }

  function stepWhile(
    lvl: LevelDef,
    sim: ReturnType<typeof createSimState>,
    cond: () => boolean,
    girlInput: Partial<InputState> = {},
    boyInput: Partial<InputState> = {},
    maxTicks = 300
  ) {
    for (let i = 0; i < maxTicks && cond() && sim.phase === 'playing'; i++) {
      stepSim(lvl, sim, { girl: { ...EMPTY_INPUT, ...girlInput }, boy: { ...EMPTY_INPUT, ...boyInput } }, FIXED_DT);
    }
  }

  function expectReunion(sim: ReturnType<typeof createSimState>, id: number) {
    expect(
      sim.phase === 'reunion' || sim.phase === 'complete',
      `L${id} failed to reach reunion! phase=${sim.phase}, girl=(${(sim.players.girl.x / TILE).toFixed(1)},${(sim.players.girl.y / TILE).toFixed(1)}), boy=(${(sim.players.boy.x / TILE).toFixed(1)},${(sim.players.boy.y / TILE).toFixed(1)})`
    ).toBe(true);
  }

  it('Level 1 reaches reunion', () => {
    const lvl = getLevelById(1);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 2);
    walkTo(lvl, sim, 'girl', 9);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 5);
    expectReunion(sim, 1);
  });

  it('Level 2 reaches reunion', () => {
    const lvl = getLevelById(2);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 3);
    interact(lvl, sim, 'boy'); // l1 opens g1
    walkTo(lvl, sim, 'girl', 3);
    interact(lvl, sim, 'girl'); // l2 opens g2
    walkTo(lvl, sim, 'boy', 9);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 8);
    interact(lvl, sim, 'boy'); // l3 opens g3
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    interact(lvl, sim, 'girl'); // l4 opens g4
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 5);
    expectReunion(sim, 2);
  });

  it('Level 3 reaches reunion', () => {
    const lvl = getLevelById(3);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 8); // p1 -> b1
    walkTo(lvl, sim, 'girl', 9);
    interact(lvl, sim, 'girl'); // r1 unrolls
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    interact(lvl, sim, 'girl'); // r2 unrolls
    walkTo(lvl, sim, 'girl', 7); // p2 -> b2
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 5);
    expectReunion(sim, 3);
  });

  it('Level 4 reaches reunion', () => {
    const lvl = getLevelById(4);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 7);
    interact(lvl, sim, 'boy'); // l1 -> gGirl
    walkTo(lvl, sim, 'girl', 8);
    interact(lvl, sim, 'girl'); // l2 -> gBoy
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'boy', 3); // dh1.a
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 8); // dh1.b -> gMeet opens
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 4);
  });

  it('Level 5 reaches reunion', () => {
    const lvl = getLevelById(5);
    const sim = createSimState(lvl);
    // Boy starts on pul1.b (gx=8). Girl pushes c1 onto pul1.a and stands on pul1.a too.
    walkTo(lvl, sim, 'girl', 2.6, 260);
    stepWhile(lvl, sim, () => sim.pulleys[0].ay < 9 * TILE - 2);
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 6);
    expectReunion(sim, 5);
  });

  it('Level 6 reaches reunion', () => {
    const lvl = getLevelById(6);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 1);
    interact(lvl, sim, 'girl'); // l1 opens t1, t2
    walkTo(lvl, sim, 'boy', 4.35); // pushes crate through t1 & t2 onto t3 without falling in
    walkTo(lvl, sim, 'girl', 8); // pDrop opens t3, t4 -> crate drops to y=15 (gx=5)
    stepWhile(lvl, sim, () => sim.crates[0].y < 14 * TILE);
    walkTo(lvl, sim, 'girl', 7.2); // move right of crate
    walkTo(lvl, sim, 'girl', 4.1); // push crate left onto pGate (gx=3)
    expect(sim.plateStates['pGate']).toBe(true);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 6);
  });

  it('Level 7 reaches reunion', () => {
    const lvl = getLevelById(7);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 4); // ts1 opens bBot
    interact(lvl, sim, 'girl');
    walkTo(lvl, sim, 'boy', 10); // crosses bBot to ladder x=10
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 9);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 6); // ts2 opens gMid
    interact(lvl, sim, 'boy');
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 3);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    expectReunion(sim, 7);
  });

  it('Level 8 reaches reunion', () => {
    const lvl = getLevelById(8);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 8); // pTrap opens t1
    walkTo(lvl, sim, 'boy', 3.8); // push c1 through t1 onto pulClock.a (x=2..3)
    walkTo(lvl, sim, 'boy', 4.3); // step beside/onto pulClock.a
    stepWhile(lvl, sim, () => sim.pulleys[0].by > 9 * TILE + 2);
    walkTo(lvl, sim, 'girl', 10); // ts1 opens gClock
    interact(lvl, sim, 'girl');
    walkTo(lvl, sim, 'boy', 6);
    walkTo(lvl, sim, 'girl', 7);
    expectReunion(sim, 8);
  });

  it('Level 9 reaches reunion', () => {
    const lvl = getLevelById(9);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 3); // pFan turns on fan1
    walkTo(lvl, sim, 'boy', 2);
    stepWhile(lvl, sim, () => sim.players.boy.y > 7.6 * TILE);
    walkTo(lvl, sim, 'boy', 4); // pGate opens gTop & gMid
    walkTo(lvl, sim, 'girl', 9);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 5);
    expectReunion(sim, 9);
  });

  it('Level 10 reaches reunion', () => {
    const lvl = getLevelById(10);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 3.2); // pushes spotlight over lb1
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 6.2); // pushes spotlight over lb2
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 8);
    interact(lvl, sim, 'girl'); // l1 opens gBoy
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 6);
    expectReunion(sim, 10);
  });

  it('Level 11 reaches reunion', () => {
    const lvl = getLevelById(11);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 8); // crosses fr1 fast to sv1!
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // l1 opens gGirl
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    runTicks(lvl, sim, 160); // wait for fragile glass fr2 to regenerate after boy crossed
    walkTo(lvl, sim, 'girl', 9);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 5);
    expectReunion(sim, 11);
  });

  it('Level 12 reaches reunion', () => {
    const lvl = getLevelById(12);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 3.6); // lights lb1 (gx=3..5)
    walkTo(lvl, sim, 'girl', 5.2); // steps onto lb1 while lit
    walkTo(lvl, sim, 'boy', 4.8); // shifts light right to finish lb1
    walkTo(lvl, sim, 'girl', 7);
    walkTo(lvl, sim, 'boy', 8);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'boy', 9); // holds pFan -> turns on f1
    walkTo(lvl, sim, 'girl', 9); // steps onto f1 -> floats to y=11
    stepWhile(lvl, sim, () => sim.players.girl.y > 11.2 * TILE);
    walkTo(lvl, sim, 'girl', 8); // steps off fan onto solid floor (8,11) before boy leaves pFan!
    walkTo(lvl, sim, 'boy', 5); // crosses fr1 onto sv1 -> stops wind
    walkTo(lvl, sim, 'girl', 4);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 5);
    interact(lvl, sim, 'girl'); // l1 opens g1
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 12);
  });

  it('Level 13 reaches reunion', () => {
    const lvl = getLevelById(13);
    const sim = createSimState(lvl);
    // Girl crosses top beatBlocks (pink -> blue) to r1 (x=10)
    walkTo(lvl, sim, 'girl', 4.5);
    jump(lvl, sim, 'girl'); // pink -> blue
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 8);
    // Boy crosses bottom beatBlocks (currently blue, so jump once -> pink)
    jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 4.5);
    jump(lvl, sim, 'boy'); // pink -> blue
    walkTo(lvl, sim, 'boy', 6.5);
    jump(lvl, sim, 'boy'); // blue -> pink
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 8);
    // Middle beatBlocks: bb6 pink (3..5), bb7 blue (6..8)
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 5.5);
    jump(lvl, sim, 'boy'); // pink -> blue
    walkTo(lvl, sim, 'boy', 9);
    expectReunion(sim, 13);
  });

  it('Level 14 reaches reunion', () => {
    const lvl = getLevelById(14);
    const sim = createSimState(lvl);
    // Boy pushes crate c1 (4,2) left into pt1.a (1,2) -> teleports to (5,14) and drops to (5,15)
    walkTo(lvl, sim, 'boy', 2.3);
    runTicks(lvl, sim, 25);
    expect(sim.crates[0].y).toBeGreaterThan(12 * TILE);
    // Girl pushes crate from (5,15) left onto p1 (2,15) -> opens gPort
    walkTo(lvl, sim, 'girl', 3.0);
    expect(sim.plateStates['p1']).toBe(true);
    stepWhile(lvl, sim, () => sim.players.girl.y > 10 * TILE, { right: true }, {}, 200);
    walkTo(lvl, sim, 'girl', 3); // p2 -> opens gBoy
    walkTo(lvl, sim, 'boy', 9);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 14);
  });

  it('Level 15 reaches reunion', () => {
    const lvl = getLevelById(15);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 3); // gc1 flips ceiling
    stepWhile(lvl, sim, () => !sim.players.girl.grounded);
    walkTo(lvl, sim, 'girl', 6); // pCeil1 opens bBot
    walkTo(lvl, sim, 'boy', 10); // crosses bBot to ladder x=10
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'girl', 8); // gc2 flips normal
    stepWhile(lvl, sim, () => !sim.players.girl.grounded);
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 7); // gc3 flips ceiling
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 5); // pCeil2 opens gMid (7,7..8)
    walkTo(lvl, sim, 'girl', 5); // crosses gMid to meetingZone!
    walkTo(lvl, sim, 'boy', 1); // floats up (1,9) to ceiling y=7
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 2); // gc4 flips normal -> drops to (2,8)
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 6);
    expectReunion(sim, 15);
  });

  it('Level 16 reaches reunion', () => {
    const lvl = getLevelById(16);
    const sim = createSimState(lvl);
    // Girl crosses bottom beatBlocks (bb1 pink -> bb2 blue) to x=10 -> y=11 -> x=1 -> y=8
    walkTo(lvl, sim, 'girl', 5.2);
    stepWhile(lvl, sim, () => sim.players.girl.x < 6.5 * TILE, { right: true, jump: true }, {}, 45);
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 8);
    // Boy flips to ceiling (gc1 at 2,2) -> stands on p1 (5,1) opening gFinal
    walkTo(lvl, sim, 'boy', 2);
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 5);
    // Girl crosses middle beatBlocks (bb3 blue, bb4 pink) through open gFinal onto pHold (9,8)
    if (sim.beatActive !== 'blue') {
      jump(lvl, sim, 'girl');
      runTicks(lvl, sim, 24);
    }
    walkTo(lvl, sim, 'girl', 5.2);
    stepWhile(lvl, sim, () => sim.players.girl.x < 6.4 * TILE, { right: true, jump: true }, {}, 40);
    walkTo(lvl, sim, 'girl', 9);
    expect(
      sim.plateStates['pHold'],
      `girl=(${(sim.players.girl.x / TILE).toFixed(1)},${(sim.players.girl.y / TILE).toFixed(1)}) boy=(${(sim.players.boy.x / TILE).toFixed(1)},${(sim.players.boy.y / TILE).toFixed(1)}) gFinal=${sim.activeTargets['gFinal']} beat=${sim.beatActive}`
    ).toBe(true);
    // Boy hits gc2 (8,1) -> drops -> enters pt1.a (10,2) -> arrives (1,8) -> crosses to (9,8)
    walkTo(lvl, sim, 'boy', 8);
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    stepWhile(lvl, sim, () => sim.players.boy.y < 5 * TILE, {}, { right: true }, 120);
    expect(sim.players.boy.y).toBeGreaterThan(7 * TILE);
    walkTo(lvl, sim, 'boy', 2.2);
    if (sim.beatActive !== 'blue') {
      jump(lvl, sim, 'boy');
      runTicks(lvl, sim, 26);
    }
    walkTo(lvl, sim, 'boy', 5.2);
    stepWhile(lvl, sim, () => sim.players.boy.x < 6.4 * TILE, {}, { right: true, jump: true }, 40);
    runTicks(lvl, sim, 24);
    walkTo(lvl, sim, 'boy', 9);
    expectReunion(sim, 16);
  });

  it('Level 17 reaches reunion', () => {
    const lvl = getLevelById(17);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 3);
    interact(lvl, sim, 'girl'); // start echo recording
    walkTo(lvl, sim, 'girl', 2); // stand on pEcho
    runTicks(lvl, sim, 240); // finish 4s recording -> echo plays back holding pEcho!
    walkTo(lvl, sim, 'girl', 9); // passes open gTop!
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 8); // pMid opens gMid
    walkTo(lvl, sim, 'boy', 7); // crosses bBot while echo holds pEcho
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 17);
  });

  it('Level 18 reaches reunion', () => {
    const lvl = getLevelById(18);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    // Both move right together inside tetherZone across the y=9 chasm!
    for (let t = 0; t < 200 && sim.phase === 'playing'; t++) {
      const gx = sim.players.girl.x / TILE;
      const bx = sim.players.boy.x / TILE;
      if (gx >= 8.2 && bx >= 8.2) break;
      const jumpG = sim.players.girl.grounded && gx > 3.1 && gx < 7.8;
      stepSim(
        lvl,
        sim,
        {
          girl: { ...EMPTY_INPUT, right: gx < 8.4, jump: jumpG },
          boy: { ...EMPTY_INPUT, right: bx < 8.4 }
        },
        FIXED_DT
      );
    }
    walkTo(lvl, sim, 'girl', 8);
    expect(
      sim.leverStates['l1'] || sim.players.girl.y < 10 * TILE,
      `after_tether girl=(${(sim.players.girl.x / TILE).toFixed(1)},${(sim.players.girl.y / TILE).toFixed(1)}) boy=(${(sim.players.boy.x / TILE).toFixed(1)},${(sim.players.boy.y / TILE).toFixed(1)})`
    ).toBe(true);
    interact(lvl, sim, 'girl'); // l1 opens gTop
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 9);
    walkTo(lvl, sim, 'girl', 9);
    expectReunion(sim, 18);
  });

  it('Level 19 reaches reunion', () => {
    const lvl = getLevelById(19);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 8); // pFan turns on f1
    walkTo(lvl, sim, 'boy', 9); // crosses bb1 (pink) to f1
    stepWhile(lvl, sim, () => sim.players.boy.y > 11.2 * TILE);
    walkTo(lvl, sim, 'boy', 7); // ts1 opens bMid
    interact(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 8); // stands on dh1.b
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 3); // dh1.a -> gDawn opens!
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 9);
    climbTo(lvl, sim, 'boy', 8);
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 6); // crosses bb3 (pink) to meetingZone!
    if (sim.beatActive !== 'blue') jump(lvl, sim, 'girl');
    walkTo(lvl, sim, 'girl', 5);
    expectReunion(sim, 19);
  });

  it('Level 20 reaches reunion', () => {
    const lvl = getLevelById(20);
    const sim = createSimState(lvl);
    // 1. Boy pushes sp1 right to light lb1 (gx=5..6) without touching c1 (gx=8)
    walkTo(lvl, sim, 'boy', 2);
    walkTo(lvl, sim, 'boy', 5.5);
    // 2. Girl crosses lb1 onto pulGrand.b (gx=8..9) pressing pTrap (8,19) -> t1 opens!
    walkTo(lvl, sim, 'girl', 8.3);
    expect(sim.plateStates['pTrap']).toBe(true);
    // 3. Boy jumps ON/OVER c1 (8,2) to x=9.5, then pushes c1 left through t1 (4..5, 3) onto y=5 and drops onto pulGrand.a
    walkTo(lvl, sim, 'boy', 6.8);
    runTicks(lvl, sim, 9, {}, { jump: true });
    stepWhile(lvl, sim, () => sim.players.boy.x < 9.5 * TILE, {}, { right: true, jump: true }, 55);
    runTicks(lvl, sim, 20);
    stepWhile(lvl, sim, () => sim.crates[0].y < 4 * TILE, {}, { left: true }, 180);
    runTicks(lvl, sim, 35);
    walkTo(lvl, sim, 'boy', 5.6, 120);
    runTicks(lvl, sim, 15);
    walkTo(lvl, sim, 'boy', 3.1, 220);
    stepWhile(lvl, sim, () => sim.pulleys[0].by > 15 * TILE + 2);
    expect(sim.pulleys[0].by).toBeLessThanOrEqual(15.2 * TILE);
    // 4. Boy walks to dhGrand.a (5,8), Girl walks to dhGrand.b (7,14) -> gGrand opens!
    walkTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 7);
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dhGrand'].unlocked, {}, {}, 120);
    expect(sim.dualHeartTimers['dhGrand'].unlocked).toBe(true);
    // 5. Boy holds pFan (9,8) -> Girl rides f1 (10,14) up to (10,11)
    walkTo(lvl, sim, 'boy', 9);
    walkTo(lvl, sim, 'girl', 10);
    stepWhile(lvl, sim, () => sim.players.girl.y > 11.2 * TILE);
    walkTo(lvl, sim, 'girl', 8.8);
    // 6. Flip to blue so Girl crosses bb2 (7,12) into meetingZone (6,11)
    if (sim.beatActive !== 'blue') {
      jump(lvl, sim, 'boy');
      runTicks(lvl, sim, 24);
    }
    walkTo(lvl, sim, 'girl', 6);
    // 7. Girl jumps inside meetingZone to flip blue -> pink, Boy climbs r1 (1,8..11) and crosses bb1 (3,12) into (5,11)!
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 11);
    if (sim.beatActive !== 'pink') {
      jump(lvl, sim, 'girl');
      runTicks(lvl, sim, 24);
    }
    walkTo(lvl, sim, 'boy', 5);
    expectReunion(sim, 20);
  });
});
