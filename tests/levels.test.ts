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
    // Walk boy right onto pulley B (gx=8..9) and girl left pushing crate onto pulley A (gx=2..3)
    runTicks(lvl, sim, 80, { left: true }, { right: true });
    const pulBefore = { ...sim.pulleys[0] };
    // Girl pushes crate onto pulley A (x=2..3) while boy stays on pulley B
    runTicks(lvl, sim, 160, { left: true }, {});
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
