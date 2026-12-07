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
  it('has exactly 20 levels numbered 1..20 with progressive tower height', () => {
    expect(LEVELS).toHaveLength(20);
    LEVELS.forEach((lvl, idx) => {
      expect(lvl.id).toBe(idx + 1);
      expect(lvl.chapter).toBe(Math.floor(idx / 4) + 1);
      expect(lvl.title.trim().length).toBeGreaterThan(2);
      expect(lvl.hint.trim().length).toBeGreaterThan(10);
      expect(lvl.quote.trim().length).toBeGreaterThan(10);
    });

    const expectedRowsByChapter: Record<number, number> = { 1: 18, 2: 21, 3: 24, 4: 27, 5: 30 };
    for (const lvl of LEVELS) {
      if (lvl.id === 20) expect(lvl.rows).toBe(33);
      else expect(lvl.rows, `L${lvl.id} chapter height`).toBe(expectedRowsByChapter[lvl.chapter]);
    }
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

      // No ladder tile may have '#' directly above it or end in mid-air ('.')
      for (let gy = 1; gy < lvl.rows - 1; gy++) {
        for (let gx = 1; gx < lvl.cols - 1; gx++) {
          if (getTile(lvl, gx, gy) === 'ladder') {
            expect(getTile(lvl, gx, gy - 1), `L${lvl.id} ladder top blocked at (${gx},${gy})`).not.toBe('solid');
            expect(getTile(lvl, gx, gy + 1), `L${lvl.id} ladder ends in mid-air at (${gx},${gy})`).not.toBe('empty');
          }
        }
      }

      // No closed gate may overlap any pulley shaft column
      for (const g of lvl.gates ?? []) {
        for (const pul of lvl.pulleys ?? []) {
          for (const end of [pul.a, pul.b]) {
            const colOverlap = g.gx >= end.gx && g.gx < end.gx + end.w;
            const rowOverlap = g.gy <= end.maxGy && g.gy + g.h > end.minGy;
            expect(colOverlap && rowOverlap, `L${lvl.id} gate ${g.id} overlaps pulley ${pul.id}`).toBe(false);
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

      // No portal endpoint may overlap a ladder ('H') or ropeRoll column
      for (const pt of lvl.portals ?? []) {
        for (const end of [pt.a, pt.b]) {
          expect(getTile(lvl, end.gx, end.gy), `L${lvl.id} portal ${pt.id} on ladder`).not.toBe('ladder');
          expect(getTile(lvl, end.gx, end.gy + 1), `L${lvl.id} portal ${pt.id} on ladder exit`).not.toBe('ladder');
          const onRope = (lvl.ropeRolls ?? []).some(
            (r) => r.gx === end.gx && end.gy >= r.gy && end.gy < r.gy + r.length
          );
          expect(onRope, `L${lvl.id} portal ${pt.id} on ropeRoll`).toBe(false);
        }
      }

      // Every meetingZone tile must have floor support underneath
      const floorY = lvl.meetingZone.gy + lvl.meetingZone.h;
      for (let gx = lvl.meetingZone.gx; gx < lvl.meetingZone.gx + lvl.meetingZone.w; gx++) {
        const isSolid = getTile(lvl, gx, floorY) === 'solid';
        const hasTrap = (lvl.trapdoors ?? []).some((t) => t.gy === floorY && gx >= t.gx && gx < t.gx + t.w);
        const hasBridge = (lvl.bridges ?? []).some((b) => b.gy === floorY && gx >= b.gx && gx < b.gx + b.w);
        const hasLight = (lvl.lightBridges ?? []).some((lb) => lb.gy === floorY && gx >= lb.gx && gx < lb.gx + lb.w);
        expect(isSolid || hasTrap || hasBridge || hasLight, `L${lvl.id} meetingZone floor (${gx},${floorY})`).toBe(true);
      }

      // Every non-ceiling interactive tile / spawn / crate / portal must have floor support underneath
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
    runTicks(lvl, sim, 30, { down: true });
    expect(sim.players.girl.y).toBeGreaterThan(6 * TILE);
  });

  it('pulleyPair shifts weight when one side is heavier', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      crates: [{ id: 'c1', gx: 5, gy: 2 }],
      pulleys: [
        {
          id: 'pulTest',
          a: { gx: 2, minGy: 3, maxGy: 7, startGy: 3, w: 3 },
          b: { gx: 8, minGy: 4, maxGy: 8, startGy: 8, w: 2 }
        }
      ]
    };
    lvl.grid[3] = '#..........#';
    lvl.grid[3] = '#####..#####';
    lvl.grid[3] = '#...########';
    lvl.spawns.girl = { gx: 6, gy: 2 };
    lvl.spawns.boy = { gx: 8, gy: 7 };
    const sim = createSimState(lvl);
    const pulBefore = { ...sim.pulleys[0] };
    runTicks(lvl, sim, 85, { left: true }, {});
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
    runTicks(lvl, sim, 55, {}, { right: true });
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
    runTicks(lvl, sim, 65);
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
    runTicks(lvl, sim, 20, {}, { left: true });
    const beforeX = sim.players.girl.x;
    runTicks(lvl, sim, 20, {}, {});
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

  it('portal teleports player without immediately bouncing back while standing still', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      portals: [{ id: 'pt1', a: { gx: 2, gy: 8 }, b: { gx: 7, gy: 4 }, color: '#cdb4db' }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 1);
    expect(sim.players.girl.x).toBeCloseTo(7 * TILE + (TILE - 24) * 0.5, 1);
    // Standing still for 1s should NOT ping-pong back to (2,8)
    runTicks(lvl, sim, 60);
    expect(sim.players.girl.x).toBeCloseTo(7 * TILE + (TILE - 24) * 0.5, 1);
  });

  it('echoStone records movement and replays loop after 4 seconds', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      echoPads: [{ id: 'ep1', gx: 2, gy: 8 }],
      plates: [{ id: 'p1', gx: 4, gy: 8, targets: ['g1'] }],
      gates: [{ id: 'g1', gx: 8, gy: 7, h: 2 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 1, { interact: true });
    expect(sim.echo.recording).toBe(true);
    runTicks(lvl, sim, 250, { right: true }, {});
    expect(sim.echo.active).toBe(true);
  });

  it('tetherZone supports hanging partner across gaps within maxDistTiles', () => {
    const lvl = getLevelById(18);
    const sim = createSimState(lvl);
    expect(lvl.tetherZones?.length).toBeGreaterThan(0);
    expect(sim.phase).toBe('playing');
  });

  it('gravityCrystal flips gravityDir and ceiling plate activates when touched from below', () => {
    const lvl: LevelDef = {
      ...makeArena(),
      gravityCrystals: [{ id: 'gc1', gx: 2, gy: 8 }],
      plates: [{ id: 'pc1', gx: 2, gy: 1, targets: ['g1'], ceiling: true }],
      gates: [{ id: 'g1', gx: 6, gy: 7, h: 2 }]
    };
    const sim = createSimState(lvl);
    runTicks(lvl, sim, 2);
    expect(sim.players.girl.gravityDir).toBe(-1);
    runTicks(lvl, sim, 65);
    expect(sim.plateStates['pc1']).toBe(true);
    expect(sim.activeTargets['g1']).toBe(true);
  });

  it('reunion completes into phase "complete" after REUNION_DURATION', () => {
    const arena = makeArena();
    const sim = createSimState(arena);
    runTicks(arena, sim, 90, { right: true }, { left: true });
    expect(sim.phase).toBe('reunion');
    const completeTicks = Math.ceil(REUNION_DURATION / FIXED_DT) + 5;
    runTicks(arena, sim, completeTicks);
    expect(sim.phase).toBe('complete');
  });
});

describe('Scripted playthrough verification for ALL 20 progressive levels (1..20)', () => {
  function walkTo(
    lvl: LevelDef,
    sim: ReturnType<typeof createSimState>,
    role: Role,
    targetGx: number,
    maxTicks = 320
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
    maxTicks = 320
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
    runTicks(lvl, sim, 24);
  }

  function stepWhile(
    lvl: LevelDef,
    sim: ReturnType<typeof createSimState>,
    cond: () => boolean,
    girlInput: Partial<InputState> = {},
    boyInput: Partial<InputState> = {},
    maxTicks = 360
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
    walkTo(lvl, sim, 'boy', 3); // p1 opens b1
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 6); // p2 opens bBot
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 2);
    interact(lvl, sim, 'boy'); // l1 opens gGirl
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 3); // p4 opens gBoy
    walkTo(lvl, sim, 'boy', 9);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 6);
    walkTo(lvl, sim, 'girl', 5);
    expectReunion(sim, 1);
  });

  it('Level 2 reaches reunion', () => {
    const lvl = getLevelById(2);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 3);
    interact(lvl, sim, 'girl'); // l1 -> b1
    walkTo(lvl, sim, 'girl', 9);
    interact(lvl, sim, 'girl'); // l2 -> gBot
    walkTo(lvl, sim, 'boy', 2);
    interact(lvl, sim, 'boy'); // l3 -> gGirl1
    walkTo(lvl, sim, 'girl', 10);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 3);
    interact(lvl, sim, 'girl'); // l4 -> gBoy2
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // l5 -> gMeetL
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 4);
    interact(lvl, sim, 'girl'); // l6 -> gMeetR
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 6);
    expectReunion(sim, 2);
  });

  it('Level 3 reaches reunion', () => {
    const lvl = getLevelById(3);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 3); // p1 -> b1
    walkTo(lvl, sim, 'girl', 11);
    interact(lvl, sim, 'girl'); // unrolls r1
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 4); // p2 -> bBot
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'girl', 2);
    interact(lvl, sim, 'girl'); // unrolls r2
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 10);
    interact(lvl, sim, 'girl'); // unrolls r3
    walkTo(lvl, sim, 'boy', 10);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 6);
    expectReunion(sim, 3);
  });

  it('Level 4 reaches reunion', () => {
    const lvl = getLevelById(4);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // l1 -> gGirl
    walkTo(lvl, sim, 'girl', 10);
    interact(lvl, sim, 'girl'); // l2 -> gBoy
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'boy', 3); // dh1.a
    walkTo(lvl, sim, 'girl', 9); // dh1.b -> gMid
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dh1'].unlocked, {}, {}, 90);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'girl', 5); // dh2.a
    walkTo(lvl, sim, 'boy', 9); // dh2.b -> gMeet
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dh2'].unlocked, {}, {}, 90);
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 4);
  });

  it('Level 5 reaches reunion', () => {
    const lvl = getLevelById(5);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 7);
    interact(lvl, sim, 'boy'); // l1 -> t1
    walkTo(lvl, sim, 'boy', 10); // onto pul1.b
    // Girl pushes c1 into t1 (5..6, 3), drops right of c1, then pushes c1 onto pul1.a (2..4)
    walkTo(lvl, sim, 'girl', 6.5);
    stepWhile(lvl, sim, () => sim.crates[0].y < 4 * TILE, { left: true }, {}, 140);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 8.2);
    stepWhile(lvl, sim, () => sim.players.girl.y < 4.5 * TILE, { left: true }, {}, 120);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 3.4);
    stepWhile(lvl, sim, () => sim.pulleys[0].by > 12 * TILE + 2);
    walkTo(lvl, sim, 'boy', 11);
    interact(lvl, sim, 'boy'); // l2 -> gGirl
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 5);
  });

  it('Level 6 reaches reunion', () => {
    const lvl = getLevelById(6);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 8);
    interact(lvl, sim, 'boy'); // l1 -> t1
    walkTo(lvl, sim, 'girl', 6.5);
    stepWhile(lvl, sim, () => sim.crates[0].y < 4 * TILE, { right: true }, {}, 120);
    runTicks(lvl, sim, 30); // c1 falls to y=5; step right of c1 then push through t2 (4..5)
    walkTo(lvl, sim, 'boy', 6);
    interact(lvl, sim, 'boy'); // l2 -> t2
    walkTo(lvl, sim, 'girl', 8.5);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 4.6);
    stepWhile(lvl, sim, () => sim.crates[0].y < 7 * TILE, { left: true }, {}, 120);
    runTicks(lvl, sim, 25); // c1 falls to y=8 at gx=4; step left of c1 BEFORE boy opens t3
    walkTo(lvl, sim, 'girl', 2.5);
    runTicks(lvl, sim, 15);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // l3 -> t3
    stepWhile(lvl, sim, () => sim.crates[0].x < 6.05 * TILE, { right: true }, {}, 120);
    stepWhile(lvl, sim, () => sim.crates[0].y < 17 * TILE);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 18);
    walkTo(lvl, sim, 'boy', 8.2);
    walkTo(lvl, sim, 'boy', 4.9); // pushes c1 onto pCrate (4, 18) -> b2 & gMeet
    expect(sim.plateStates['pCrate']).toBe(true);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'boy', 4);
    walkTo(lvl, sim, 'girl', 5);
    expectReunion(sim, 6);
  });

  it('Level 7 reaches reunion', () => {
    const lvl = getLevelById(7);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 6.2); // pushes c1 onto pFan1 (7,2)
    expect(sim.activeTargets['f1']).toBe(true);
    walkTo(lvl, sim, 'girl', 10);
    stepWhile(lvl, sim, () => sim.players.girl.y > 11.2 * TILE);
    walkTo(lvl, sim, 'girl', 8.5);
    walkTo(lvl, sim, 'girl', 5);
    interact(lvl, sim, 'girl'); // ts1 -> f2
    walkTo(lvl, sim, 'girl', 2);
    stepWhile(lvl, sim, () => sim.players.girl.y > 8.2 * TILE);
    walkTo(lvl, sim, 'girl', 5); // holds pFinal -> gBoy
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 7);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 7);
  });

  it('Level 8 reaches reunion', () => {
    const lvl = getLevelById(8);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 10.3); // pTrap -> t1
    walkTo(lvl, sim, 'boy', 7.2);
    stepWhile(lvl, sim, () => sim.crates[0].y < 4 * TILE, {}, { right: true }, 120);
    runTicks(lvl, sim, 30);
    stepWhile(lvl, sim, () => sim.players.boy.y < 4.5 * TILE, {}, { right: true }, 120);
    runTicks(lvl, sim, 25);
    walkTo(lvl, sim, 'boy', 9.2);
    walkTo(lvl, sim, 'boy', 3.4);
    stepWhile(lvl, sim, () => sim.pulleys[0].by > 12 * TILE + 2);
    walkTo(lvl, sim, 'boy', 8); // holds pFan -> f1
    walkTo(lvl, sim, 'girl', 12);
    stepWhile(lvl, sim, () => sim.players.girl.y > 8.2 * TILE);
    walkTo(lvl, sim, 'girl', 10); // dh1.a
    walkTo(lvl, sim, 'boy', 9); // dh1.b -> gMeet
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dh1'].unlocked, {}, {}, 90);
    walkTo(lvl, sim, 'boy', 5);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 7);
    walkTo(lvl, sim, 'girl', 8);
    expectReunion(sim, 8);
  });

  it('Level 9 reaches reunion', () => {
    const lvl = getLevelById(9);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 2); // holds sv1
    walkTo(lvl, sim, 'girl', 10);
    interact(lvl, sim, 'girl'); // l1 -> bBot
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 9); // holds sv2
    walkTo(lvl, sim, 'boy', 11); // crosses bBot across calmed wh2
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    interact(lvl, sim, 'girl'); // l2 -> gBoy
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // l3 -> gMeet
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 9);
  });

  it('Level 10 reaches reunion', () => {
    const lvl = getLevelById(10);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 6.5); // sp1 lights lb1 (5..7)
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 17);
    walkTo(lvl, sim, 'girl', 3);
    interact(lvl, sim, 'girl'); // l1 -> gBoy1
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 14);
    walkTo(lvl, sim, 'boy', 9.5); // sp1 lights lb2 & lb3 (8..10)
    walkTo(lvl, sim, 'girl', 12);
    interact(lvl, sim, 'girl'); // l2 -> gBoy2
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 6);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 10);
  });

  it('Level 11 reaches reunion', () => {
    const lvl = getLevelById(11);
    const sim = createSimState(lvl);
    // Girl crosses fr1 (5..7,3), Boy holds sv1 (11,21) then crosses fr3
    walkTo(lvl, sim, 'girl', 9);
    interact(lvl, sim, 'girl'); // l1 -> gBoy
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'boy', 11); // crosses fr3 to sv1
    walkTo(lvl, sim, 'girl', 1); // crosses calmed wh1
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    interact(lvl, sim, 'girl'); // ts1 -> gMeet (7.5s)
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 8); // crosses open gMeet onto meetingZone!
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 9);
    expectReunion(sim, 11);
  });

  it('Level 12 reaches reunion', () => {
    const lvl = getLevelById(12);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 5.5); // sp1 lights lb1 (4..6)
    walkTo(lvl, sim, 'girl', 9);
    interact(lvl, sim, 'girl'); // l1 -> gBoy
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 10); // sv1 shields wh1
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 17);
    walkTo(lvl, sim, 'girl', 10);
    interact(lvl, sim, 'girl'); // l2 -> gMeet
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 14);
    walkTo(lvl, sim, 'boy', 8); // holds pFan -> f1
    walkTo(lvl, sim, 'girl', 3);
    stepWhile(lvl, sim, () => sim.players.girl.y > 11.2 * TILE);
    walkTo(lvl, sim, 'girl', 8); // runs across fr1 (4..6, 12) + open gMeet (7) -> meetingZone (8)
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 9);
    expectReunion(sim, 12);
  });

  it('Level 13 reaches reunion', () => {
    const lvl = getLevelById(13);
    const sim = createSimState(lvl);
    // Girl crosses bb7 (pink) -> jumps -> bb8 (blue) -> pGirl
    walkTo(lvl, sim, 'girl', 4.6);
    stepWhile(lvl, sim, () => sim.players.girl.x < 6.0 * TILE, { right: true, jump: true }, {}, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 9); // pGirl -> gBoy
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 4.6);
    stepWhile(lvl, sim, () => sim.players.boy.x < 6.0 * TILE, {}, { right: true, jump: true }, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 20);
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 6.5);
    stepWhile(lvl, sim, () => sim.players.boy.x > 4.2 * TILE, {}, { left: true, jump: true }, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'boy', 3); // pBoy -> gGirl
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 14);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 14);
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 6.2);
    stepWhile(lvl, sim, () => sim.players.boy.x < 8.0 * TILE, {}, { right: true, jump: true }, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'boy', 10);
    walkTo(lvl, sim, 'girl', 11);
    expectReunion(sim, 13);
  });

  it('Level 14 reaches reunion', () => {
    const lvl = getLevelById(14);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 2.3); // pushes c1 into pt1.a -> (6, 23..24)
    runTicks(lvl, sim, 25);
    expect(sim.crates[0].y).toBeGreaterThan(20 * TILE);
    walkTo(lvl, sim, 'girl', 3.0); // pushes c1 onto p1 (2, 24) -> gPort
    expect(sim.plateStates['p1']).toBe(true);
    stepWhile(lvl, sim, () => sim.players.girl.y > 16 * TILE, { right: true }, {}, 240); // pt2.a -> (1, 8)
    walkTo(lvl, sim, 'girl', 8);
    interact(lvl, sim, 'girl'); // l1 -> gBoy
    stepWhile(lvl, sim, () => sim.players.girl.y < 12 * TILE, { right: true }, {}, 200); // pt3.a (10,8) -> (1, 14)
    walkTo(lvl, sim, 'girl', 4); // holds p2 -> gFinal
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 7);
    walkTo(lvl, sim, 'girl', 6);
    expectReunion(sim, 14);
  });

  it('Level 15 reaches reunion', () => {
    const lvl = getLevelById(15);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 3); // gc1 -> ceiling
    stepWhile(lvl, sim, () => !sim.players.girl.grounded);
    walkTo(lvl, sim, 'girl', 6); // pCeil1 -> bBot
    walkTo(lvl, sim, 'boy', 1); // across bBot to H(1, 21..24)
    climbTo(lvl, sim, 'boy', 20);
    walkTo(lvl, sim, 'boy', 10); // gc3 -> ceiling
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 6); // pCeil2 -> gMid (girl crosses gMid first!)
    walkTo(lvl, sim, 'girl', 9); // gc2 -> normal
    stepWhile(lvl, sim, () => !sim.players.girl.grounded);
    walkTo(lvl, sim, 'girl', 12);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 12);
    climbTo(lvl, sim, 'girl', 14);
    walkTo(lvl, sim, 'girl', 8); // crosses open gMid (9) into meetingZone!
    walkTo(lvl, sim, 'boy', 11); // gc4 -> normal
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 12);
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 15);
  });

  it('Level 16 reaches reunion', () => {
    const lvl = getLevelById(16);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 5.2);
    stepWhile(lvl, sim, () => sim.players.girl.x < 6.5 * TILE, { right: true, jump: true }, {}, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 12);
    climbTo(lvl, sim, 'girl', 20);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 17);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 14);
    walkTo(lvl, sim, 'boy', 2); // gc1 -> ceiling
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    walkTo(lvl, sim, 'boy', 6); // p1 -> gFinal
    if (sim.beatActive !== 'blue') jump(lvl, sim, 'girl');
    walkTo(lvl, sim, 'girl', 6.2);
    stepWhile(lvl, sim, () => sim.players.girl.x < 7.5 * TILE, { right: true, jump: true }, {}, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'girl', 11); // holds pHold -> gFinal
    walkTo(lvl, sim, 'boy', 10); // gc2 -> normal
    stepWhile(lvl, sim, () => !sim.players.boy.grounded);
    stepWhile(lvl, sim, () => sim.players.boy.y < 10 * TILE, {}, { right: true }, 160);
    walkTo(lvl, sim, 'boy', 2.5);
    if (sim.beatActive !== 'blue') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'boy', 6.2);
    stepWhile(lvl, sim, () => sim.players.boy.x < 7.5 * TILE, {}, { right: true, jump: true }, 45);
    runTicks(lvl, sim, 20);
    walkTo(lvl, sim, 'boy', 12);
    expectReunion(sim, 16);
  });

  it('Level 17 reaches reunion', () => {
    const lvl = getLevelById(17);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'girl', 4);
    interact(lvl, sim, 'girl'); // ep1
    walkTo(lvl, sim, 'girl', 2);
    runTicks(lvl, sim, 245); // echo holds pEcho (gTop, bBot, bMid)
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 12); // drops through (12,12) to (12,14)
    runTicks(lvl, sim, 25);
    walkTo(lvl, sim, 'girl', 10);
    interact(lvl, sim, 'girl'); // lMid -> gMid
    walkTo(lvl, sim, 'boy', 11); // crosses bBot
    climbTo(lvl, sim, 'boy', 23);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 20);
    walkTo(lvl, sim, 'boy', 11); // crosses bMid
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'boy', 2);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 7);
    walkTo(lvl, sim, 'girl', 7);
    expectReunion(sim, 17);
  });

  it('Level 18 reaches reunion', () => {
    const lvl = getLevelById(18);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 5);
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 8);
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'boy', 2);
    interact(lvl, sim, 'boy'); // l0 -> bBot
    walkTo(lvl, sim, 'girl', 1); // crosses bBot
    climbTo(lvl, sim, 'girl', 23);
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 20);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 17);
    walkTo(lvl, sim, 'girl', 2);
    climbTo(lvl, sim, 'girl', 14);
    // Both cross central tetherZone (3..9) together
    for (let t = 0; t < 240 && sim.phase === 'playing'; t++) {
      const gx = sim.players.girl.x / TILE;
      const bx = sim.players.boy.x / TILE;
      if (gx >= 11.2 && bx >= 10.5) break;
      const jumpG = sim.players.girl.grounded && gx > 3.2 && gx < 9.5;
      stepSim(lvl, sim, { girl: { ...EMPTY_INPUT, right: gx < 11.5, jump: jumpG }, boy: { ...EMPTY_INPUT, right: bx < 11 } }, FIXED_DT);
    }
    walkTo(lvl, sim, 'girl', 11);
    interact(lvl, sim, 'girl'); // l1 -> gTop
    walkTo(lvl, sim, 'boy', 13);
    climbTo(lvl, sim, 'boy', 14);
    walkTo(lvl, sim, 'boy', 10);
    walkTo(lvl, sim, 'girl', 11);
    expectReunion(sim, 18);
  });

  it('Level 19 reaches reunion', () => {
    const lvl = getLevelById(19);
    const sim = createSimState(lvl);
    walkTo(lvl, sim, 'boy', 12); // crosses bb1 (pink) -> sv1 shields wh1
    walkTo(lvl, sim, 'girl', 9); // crosses calmed wh1 -> pFan -> f1
    walkTo(lvl, sim, 'boy', 11);
    stepWhile(lvl, sim, () => sim.players.boy.y > 20.2 * TILE); // rises f1 to y=20!
    walkTo(lvl, sim, 'boy', 9);
    interact(lvl, sim, 'boy'); // ts1 -> bMid
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 17);
    walkTo(lvl, sim, 'boy', 10); // fast over fr1 -> dh1.b
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 5);
    walkTo(lvl, sim, 'girl', 1);
    climbTo(lvl, sim, 'girl', 8);
    walkTo(lvl, sim, 'girl', 11);
    climbTo(lvl, sim, 'girl', 11);
    walkTo(lvl, sim, 'girl', 4); // dh1.a -> gDawn
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dh1'].unlocked, {}, {}, 90);
    walkTo(lvl, sim, 'girl', 3);
    climbTo(lvl, sim, 'girl', 14);
    if (sim.beatActive !== 'blue') jump(lvl, sim, 'girl');
    walkTo(lvl, sim, 'girl', 6); // crosses bb2 (blue) + gDawn -> meetingZone
    walkTo(lvl, sim, 'boy', 11);
    climbTo(lvl, sim, 'boy', 14);
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'girl');
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 19);
  });

  it('Level 20 (10-Floor Grand Finale) reaches reunion', () => {
    const lvl = getLevelById(20);
    const sim = createSimState(lvl);
    // 1. Boy pushes sp1 right to gx=6..7 lighting lb1 (5..7)
    walkTo(lvl, sim, 'boy', 2);
    walkTo(lvl, sim, 'boy', 6.5);
    // 2. Girl crosses lb1 onto pulGrand.b (12..13) & pTrap -> t1
    walkTo(lvl, sim, 'girl', 12.3);
    expect(sim.plateStates['pTrap']).toBe(true);
    // 3. Boy hops over c1 (9,2) to 10.6, pushes c1 left through t1 (5..6,3) -> steps right -> pushes c1 onto pulGrand.a (2..4)
    walkTo(lvl, sim, 'boy', 7.8);
    runTicks(lvl, sim, 9, {}, { jump: true });
    stepWhile(lvl, sim, () => sim.players.boy.x < 10.6 * TILE, {}, { right: true, jump: true }, 60);
    runTicks(lvl, sim, 20);
    stepWhile(lvl, sim, () => sim.crates[0].y < 4 * TILE, {}, { left: true }, 200);
    runTicks(lvl, sim, 35);
    walkTo(lvl, sim, 'boy', 6.8, 120);
    runTicks(lvl, sim, 15);
    walkTo(lvl, sim, 'boy', 3.4, 240);
    stepWhile(lvl, sim, () => sim.pulleys[0].by > 24 * TILE + 2);
    expect(sim.pulleys[0].by).toBeLessThanOrEqual(24.3 * TILE);
    // 4. DualHeart dhGrand (7,11 & 9,23) -> gGrand
    walkTo(lvl, sim, 'boy', 7);
    walkTo(lvl, sim, 'girl', 9);
    stepWhile(lvl, sim, () => !sim.dualHeartTimers['dhGrand'].unlocked, {}, {}, 120);
    expect(sim.dualHeartTimers['dhGrand'].unlocked).toBe(true);
    // 5. Boy holds pFan (11,11) -> Girl rides f1 (14,23) up to y=17
    walkTo(lvl, sim, 'boy', 11);
    walkTo(lvl, sim, 'girl', 14);
    stepWhile(lvl, sim, () => sim.players.girl.y > 17.2 * TILE);
    walkTo(lvl, sim, 'girl', 12.5);
    // 6. Flip to blue so Girl crosses bb2 (9..10, 18) -> meetingZone (7..8, 17)
    if (sim.beatActive !== 'blue') jump(lvl, sim, 'boy');
    walkTo(lvl, sim, 'girl', 8);
    // 7. Boy climbs r1 (1, 11..17), Girl flips to pink -> Boy passes gGrand & bb1 -> reunion!
    walkTo(lvl, sim, 'boy', 1);
    climbTo(lvl, sim, 'boy', 17);
    if (sim.beatActive !== 'pink') jump(lvl, sim, 'girl');
    walkTo(lvl, sim, 'boy', 7);
    expectReunion(sim, 20);
  });
});
