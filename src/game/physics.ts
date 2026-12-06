import { LevelDef, TileKind, TILE } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getTile(level: LevelDef, gx: number, gy: number): TileKind {
  if (gx < 0 || gx >= level.cols || gy < 0 || gy >= level.rows) {
    return 'solid';
  }
  const row = level.grid[gy];
  if (!row) return 'solid';
  const ch = row[gx] ?? '.';
  switch (ch) {
    case '#':
      return 'solid';
    case 'H':
      return 'ladder';
    case '^':
      return 'hazard';
    case '-':
      return 'oneway';
    default:
      return 'empty';
  }
}

export interface DynamicSolids {
  solidBoxes: Rect[];
  onewayBoxes: Rect[];
  ladders: Rect[];
}

export function moveEntityX(
  entity: { x: number; y: number; w: number; h: number; vx: number },
  dx: number,
  level: LevelDef,
  solids: DynamicSolids
): boolean {
  entity.x += dx;
  let hit = false;

  const minGx = Math.floor(entity.x / TILE);
  const maxGx = Math.floor((entity.x + entity.w - 0.001) / TILE);
  const minGy = Math.floor(entity.y / TILE);
  const maxGy = Math.floor((entity.y + entity.h - 0.001) / TILE);

  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      if (getTile(level, gx, gy) === 'solid') {
        const tx = gx * TILE;
        if (dx > 0) {
          entity.x = tx - entity.w;
          entity.vx = 0;
          hit = true;
        } else if (dx < 0) {
          entity.x = tx + TILE;
          entity.vx = 0;
          hit = true;
        }
      }
    }
  }

  for (const box of solids.solidBoxes) {
    if (rectsOverlap(entity, box)) {
      if (dx > 0) {
        entity.x = box.x - entity.w;
        entity.vx = 0;
        hit = true;
      } else if (dx < 0) {
        entity.x = box.x + box.w;
        entity.vx = 0;
        hit = true;
      }
    }
  }

  return hit;
}

export function moveEntityY(
  entity: { x: number; y: number; w: number; h: number; vy: number },
  dy: number,
  gravityDir: 1 | -1,
  level: LevelDef,
  solids: DynamicSolids,
  dropThroughOneway = false
): { grounded: boolean; hitHead: boolean } {
  const prevY = entity.y;
  entity.y += dy;
  let grounded = false;
  let hitHead = false;

  const minGx = Math.floor(entity.x / TILE);
  const maxGx = Math.floor((entity.x + entity.w - 0.001) / TILE);
  const minGy = Math.floor(entity.y / TILE);
  const maxGy = Math.floor((entity.y + entity.h - 0.001) / TILE);

  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      const kind = getTile(level, gx, gy);
      const ty = gy * TILE;
      if (kind === 'solid') {
        if (dy > 0) {
          entity.y = ty - entity.h;
          entity.vy = 0;
          if (gravityDir === 1) grounded = true;
          else hitHead = true;
        } else if (dy < 0) {
          entity.y = ty + TILE;
          entity.vy = 0;
          if (gravityDir === 1) hitHead = true;
          else grounded = true;
        }
      } else if (
        (kind === 'oneway' || (kind === 'ladder' && getTile(level, gx, gy - 1) !== 'ladder')) &&
        !dropThroughOneway &&
        gravityDir === 1 &&
        dy > 0
      ) {
        if (prevY + entity.h <= ty + 4) {
          entity.y = ty - entity.h;
          entity.vy = 0;
          grounded = true;
        }
      }
    }
  }

  for (const box of solids.solidBoxes) {
    if (rectsOverlap(entity, box)) {
      if (dy > 0) {
        entity.y = box.y - entity.h;
        entity.vy = 0;
        if (gravityDir === 1) grounded = true;
        else hitHead = true;
      } else if (dy < 0) {
        entity.y = box.y + box.h;
        entity.vy = 0;
        if (gravityDir === 1) hitHead = true;
        else grounded = true;
      }
    }
  }

  if (!dropThroughOneway && gravityDir === 1 && dy > 0) {
    for (const box of solids.onewayBoxes) {
      if (rectsOverlap(entity, box) && prevY + entity.h <= box.y + 6) {
        entity.y = box.y - entity.h;
        entity.vy = 0;
        grounded = true;
      }
    }
  }

  return { grounded, hitHead };
}

export function isOnLadderRect(
  entity: Rect,
  level: LevelDef,
  extraLadders: Rect[],
  checkBelow = false
): boolean {
  const cx = entity.x + entity.w * 0.5;
  const cy = entity.y + entity.h * 0.5;
  const gx = Math.floor(cx / TILE);
  const gyTop = Math.floor((entity.y + 4) / TILE);
  const gyBot = Math.floor((entity.y + entity.h - 2) / TILE);
  const gyBelow = Math.floor((entity.y + entity.h + 4) / TILE);

  if (
    getTile(level, gx, gyTop) === 'ladder' ||
    getTile(level, gx, gyBot) === 'ladder' ||
    (checkBelow && getTile(level, gx, gyBelow) === 'ladder')
  ) {
    return true;
  }

  const probe: Rect = {
    x: cx - 5,
    y: cy - entity.h * 0.35,
    w: 10,
    h: entity.h * 0.75 + (checkBelow ? 8 : 0)
  };
  for (const lad of extraLadders) {
    if (rectsOverlap(probe, lad)) return true;
  }
  return false;
}

export function touchesHazard(entity: Rect, level: LevelDef): boolean {
  const inset: Rect = {
    x: entity.x + 4,
    y: entity.y + 4,
    w: Math.max(1, entity.w - 8),
    h: Math.max(1, entity.h - 6)
  };
  const minGx = Math.floor(inset.x / TILE);
  const maxGx = Math.floor((inset.x + inset.w - 0.001) / TILE);
  const minGy = Math.floor(inset.y / TILE);
  const maxGy = Math.floor((inset.y + inset.h - 0.001) / TILE);

  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      if (getTile(level, gx, gy) === 'hazard') {
        const spikeBox: Rect = {
          x: gx * TILE + 5,
          y: gy * TILE + TILE - 14,
          w: TILE - 10,
          h: 14
        };
        if (rectsOverlap(inset, spikeBox)) return true;
      }
    }
  }
  return false;
}
