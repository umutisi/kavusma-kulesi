export const TILE = 40;
export const FIXED_DT = 1 / 60;

export const PLAYER_W = 24;
export const PLAYER_H = 34;
export const MOVE_SPEED = 190;
export const CLIMB_SPEED = 135;
export const GRAVITY = 960;
export const JUMP_VEL = -430;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER = 0.11;
export const RESPAWN_TIME = 0.45;
export const TIMED_SWITCH_DURATION = 5.5;
export const FRAGILE_BREAK_TIME = 1.05;
export const FRAGILE_REGEN_TIME = 2.5;
export const ECHO_RECORD_DURATION = 4.0;
export const DUAL_HEART_WINDOW = 0.65;
export const REUNION_DURATION = 3.4;

export type Role = 'girl' | 'boy';

export type ChapterId = 1 | 2 | 3 | 4 | 5;

export type AccessoryType =
  | 'none'
  | 'bow'
  | 'catEars'
  | 'flowerCrown'
  | 'beret'
  | 'beanie'
  | 'glasses'
  | 'scarf'
  | 'headphones';

export interface PlayerAppearance {
  name: string;
  hairColor: string;
  outfitColor: string;
  skinColor: string;
  accessory: AccessoryType;
}

export type EmoteType = 'heart' | 'wave' | 'wait';

export interface EmoteBubble {
  id: number;
  role: Role;
  type: EmoteType;
  timer: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  interact: boolean;
}

export type TileKind =
  | 'empty'
  | 'solid'
  | 'ladder'
  | 'hazard'
  | 'oneway';

export interface PlateDef {
  id: string;
  gx: number;
  gy: number;
  targets: string[];
  color?: string;
  ceiling?: boolean;
}

export interface LeverDef {
  id: string;
  gx: number;
  gy: number;
  targets: string[];
  initialOn?: boolean;
  color?: string;
}

export interface BridgeDef {
  id: string;
  gx: number;
  gy: number;
  w: number; // width in tiles
  initialOpen?: boolean;
  color?: string;
}

export interface GateDef {
  id: string;
  gx: number;
  gy: number;
  h: number; // height in tiles
  initialOpen?: boolean;
  color?: string;
}

export interface RopeRollDef {
  id: string;
  gx: number;
  gy: number; // top anchor tile
  length: number; // tiles downward
  initialUnrolled?: boolean;
}

export interface DualHeartDef {
  id: string;
  a: { gx: number; gy: number };
  b: { gx: number; gy: number };
  targetGateId: string;
}

export interface PulleyPairDef {
  id: string;
  a: { gx: number; minGy: number; maxGy: number; startGy: number; w: number };
  b: { gx: number; minGy: number; maxGy: number; startGy: number; w: number };
}

export interface CrateDef {
  id: string;
  gx: number;
  gy: number;
}

export interface TrapdoorDef {
  id: string;
  gx: number;
  gy: number;
  w: number;
  initialOpen?: boolean;
}

export interface TimedSwitchDef {
  id: string;
  gx: number;
  gy: number;
  targets: string[];
  duration?: number;
  color?: string;
}

export interface FanDef {
  id: string;
  gx: number;
  gy: number; // fan base tile
  height: number; // tiles upward
  initialOn?: boolean;
}

export interface DarkZoneDef {
  gx: number;
  gy: number;
  w: number;
  h: number;
}

export interface SpotlightDef {
  id: string;
  gx: number;
  gy: number; // rail y tile
  minGx: number;
  maxGx: number;
  range: number; // tiles downward
}

export interface LightBridgeDef {
  id: string;
  gx: number;
  gy: number;
  w: number;
}

export interface FragileDef {
  id: string;
  gx: number;
  gy: number;
  w: number;
}

export interface WindHazardDef {
  id: string;
  gx: number;
  gy: number;
  w: number;
  h: number;
  dir: 1 | -1; // 1 = blows right, -1 = blows left
  shieldId: string;
}

export interface ShieldValveDef {
  id: string;
  gx: number;
  gy: number;
  holdMode?: boolean;
}

export interface BeatBlockDef {
  id: string;
  gx: number;
  gy: number;
  w: number;
  group: 'pink' | 'blue';
}

export interface PortalPairDef {
  id: string;
  a: { gx: number; gy: number };
  b: { gx: number; gy: number };
  color: string;
}

export interface GravityCrystalDef {
  id: string;
  gx: number;
  gy: number;
}

export interface EchoPadDef {
  id: string;
  gx: number;
  gy: number;
}

export interface TetherZoneDef {
  gx: number;
  gy: number;
  w: number;
  h: number;
  maxDistTiles?: number;
}

export interface LevelDef {
  id: number;
  chapter: ChapterId;
  chapterTitle: string;
  title: string;
  hint: string;
  quote: string;
  cols: number;
  rows: number;
  // ASCII grid: '#' solid, 'H' ladder, '^' spike/hazard, '-' oneway, '.' empty
  grid: string[];
  spawns: {
    girl: { gx: number; gy: number };
    boy: { gx: number; gy: number };
  };
  meetingZone: { gx: number; gy: number; w: number; h: number };
  meetingGateId?: string;
  plates?: PlateDef[];
  levers?: LeverDef[];
  bridges?: BridgeDef[];
  gates?: GateDef[];
  ropeRolls?: RopeRollDef[];
  dualHearts?: DualHeartDef[];
  pulleys?: PulleyPairDef[];
  crates?: CrateDef[];
  trapdoors?: TrapdoorDef[];
  timedSwitches?: TimedSwitchDef[];
  fans?: FanDef[];
  darkZones?: DarkZoneDef[];
  spotlights?: SpotlightDef[];
  lightBridges?: LightBridgeDef[];
  fragiles?: FragileDef[];
  windHazards?: WindHazardDef[];
  shieldValves?: ShieldValveDef[];
  beatBlocks?: BeatBlockDef[];
  portals?: PortalPairDef[];
  gravityCrystals?: GravityCrystalDef[];
  echoPads?: EchoPadDef[];
  tetherZones?: TetherZoneDef[];
}

export interface PlayerState {
  role: Role;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  onLadder: boolean;
  coyoteTimer: number;
  jumpBuffer: number;
  gravityDir: 1 | -1;
  respawnTimer: number;
  spawnX: number;
  spawnY: number;
  portalCooldown: number;
  gravityCooldown: number;
  idleTimer: number;
  walkCycle: number;
  prevJump: boolean;
  prevInteract: boolean;
  inTether: boolean;
}

export interface CrateState {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  spawnX: number;
  spawnY: number;
  grounded: boolean;
  portalCooldown: number;
}

export interface PulleyState {
  id: string;
  ay: number; // pixel y of platform A
  by: number; // pixel y of platform B
  vyA: number;
}

export interface SpotlightState {
  id: string;
  x: number; // pixel center x
  y: number; // pixel y
}

export interface FragileState {
  id: string;
  state: 'intact' | 'cracking' | 'broken';
  timer: number;
}

export interface EchoGhostState {
  active: boolean;
  recording: boolean;
  recordTimer: number;
  playIndex: number;
  frames: Array<{ x: number; y: number; facing: 1 | -1 }>;
  x: number;
  y: number;
  facing: 1 | -1;
  padId: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'heart' | 'sparkle' | 'dust' | 'rain' | 'petal' | 'firework';
}

export type SimEvent =
  | { type: 'jump'; role: Role }
  | { type: 'switch'; active: boolean }
  | { type: 'crate_land' }
  | { type: 'portal' }
  | { type: 'beat_flip' }
  | { type: 'gravity_flip' }
  | { type: 'respawn'; role: Role }
  | { type: 'dual_unlock' }
  | { type: 'reunion' };

export interface SimState {
  levelId: number;
  tick: number;
  time: number;
  phase: 'playing' | 'reunion' | 'complete';
  reunionTimer: number;
  swapStartRoles: boolean;
  players: Record<Role, PlayerState>;
  crates: CrateState[];
  pulleys: PulleyState[];
  spotlights: SpotlightState[];
  fragiles: FragileState[];
  leverStates: Record<string, boolean>;
  plateStates: Record<string, boolean>;
  ropeStates: Record<string, boolean>;
  timedTimers: Record<string, number>;
  dualHeartTimers: Record<string, { a: number; b: number; unlocked: boolean }>;
  shieldStates: Record<string, boolean>;
  lightBridgeLit: Record<string, boolean>;
  beatActive: 'pink' | 'blue';
  beatCooldown: number;
  echo: EchoGhostState;
  activeTargets: Record<string, boolean>;
  particles: Particle[];
  emotes: EmoteBubble[];
  events: SimEvent[];
}

export interface Snapshot {
  levelId: number;
  tick: number;
  time: number;
  phase: 'playing' | 'reunion' | 'complete';
  reunionTimer: number;
  swapStartRoles: boolean;
  players: Record<Role, Pick<PlayerState, 'x' | 'y' | 'vx' | 'vy' | 'facing' | 'grounded' | 'onLadder' | 'gravityDir' | 'respawnTimer' | 'idleTimer' | 'walkCycle' | 'inTether'>>;
  crates: Array<{ id: string; x: number; y: number }>;
  pulleys: Array<{ id: string; ay: number; by: number }>;
  spotlights: Array<{ id: string; x: number }>;
  fragiles: Array<{ id: string; state: 'intact' | 'cracking' | 'broken'; timer: number }>;
  leverStates: Record<string, boolean>;
  plateStates: Record<string, boolean>;
  ropeStates: Record<string, boolean>;
  timedTimers: Record<string, number>;
  dualHeartTimers: Record<string, { a: number; b: number; unlocked: boolean }>;
  shieldStates: Record<string, boolean>;
  lightBridgeLit: Record<string, boolean>;
  beatActive: 'pink' | 'blue';
  echo: {
    active: boolean;
    recording: boolean;
    recordTimer: number;
    x: number;
    y: number;
    facing: 1 | -1;
  };
  activeTargets: Record<string, boolean>;
  events: SimEvent[];
}
