// 눈싸움 배틀 (3D, third person): the rules, with no three.js and no
// network, so they can be tested.
//
// World units: x and z on the ground, y up, the map centred on 0. Every
// player runs their own character and judges the snowballs that reach them
// (online) -- the same map comes from a shared seed, so obstacles stop a
// snowball identically on every screen without being told.

// ---- numbers ------------------------------------------------------------------------

export const MAP_SIZE = 2400; // square, -1200 … 1200
export const HALF = MAP_SIZE / 2;

export const RADIUS = 18;
export const HEIGHT = 82;
export const CROUCH_HEIGHT = 56;
export const HEAD_FROM = 0.78; // share of height above which a hit is a head hit
export const WALK = 260;
export const SPRINT = 420;
export const CROUCH_SPEED = 130;
export const JUMP = 400;
export const GRAVITY = 1200;
export const STEP_UP = 8; // ledges this low are walked onto

export const MAX_HP = 100;
export const BODY_DAMAGE = 25;
export const HEAD_DAMAGE = 50;
export const ZONE_DPS = 10;

export const MAG = 6;
export const RELOAD_SECONDS = 1.3;
export const THROW_COOLDOWN = 0.32;
export const BALL_SPEED = 1150;
export const BALL_GRAVITY = 520;
export const BALL_RADIUS = 7;
export const BALL_LIFE = 2.6;

export const MAX_PLAYERS = 6;
export const STATE_HZ = 8;

// ---- seeded randomness (the same map on every screen) ------------------------------

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- the map ------------------------------------------------------------------------

export type ObstacleKind = 'cabin' | 'wall' | 'crate' | 'rock' | 'tree';

export interface BoxObstacle {
  shape: 'box';
  kind: 'cabin' | 'wall' | 'crate';
  x: number;
  z: number;
  w: number; // along x
  d: number; // along z
  h: number;
}

export interface CylObstacle {
  shape: 'cyl';
  kind: 'rock' | 'tree';
  x: number;
  z: number;
  r: number;
  h: number;
}

export type Obstacle = BoxObstacle | CylObstacle;

export interface ArenaMap {
  seed: number;
  obstacles: Obstacle[];
  spawns: { x: number; z: number }[];
  zoneCenter: { x: number; z: number };
}

const SPAWN_RING = 950;

export function spawnPoints(): { x: number; z: number }[] {
  return Array.from({ length: MAX_PLAYERS }, (_, i) => {
    const a = (i / MAX_PLAYERS) * Math.PI * 2 + Math.PI / 6;
    return { x: Math.round(Math.cos(a) * SPAWN_RING), z: Math.round(Math.sin(a) * SPAWN_RING) };
  });
}

function footprint(o: Obstacle): number {
  return o.shape === 'box' ? Math.hypot(o.w, o.d) / 2 : o.r;
}

/** The map for a match. Same seed, same map. */
export function makeMap(seed: number): ArenaMap {
  const rand = seededRandom(seed);
  const between = (a: number, b: number) => a + rand() * (b - a);
  const spawns = spawnPoints();
  const obstacles: Obstacle[] = [];

  const fits = (o: Obstacle) => {
    const r = footprint(o);
    if (Math.abs(o.x) > HALF - r - 40 || Math.abs(o.z) > HALF - r - 40) return false;
    if (spawns.some((s) => Math.hypot(s.x - o.x, s.z - o.z) < r + 130)) return false;
    return obstacles.every((p) => Math.hypot(p.x - o.x, p.z - o.z) > r + footprint(p) + 50);
  };
  const place = (make: () => Obstacle, count: number) => {
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 40; tries++) {
      const o = make();
      if (fits(o)) {
        obstacles.push(o);
        placed++;
      }
    }
  };
  const anywhere = () => ({ x: Math.round(between(-HALF + 120, HALF - 120)), z: Math.round(between(-HALF + 120, HALF - 120)) });

  place(() => {
    const turned = rand() < 0.5;
    return { shape: 'box', kind: 'cabin', ...anywhere(), w: turned ? 130 : 170, d: turned ? 170 : 130, h: 115 };
  }, 7);
  place(() => ({ shape: 'cyl', kind: 'rock', ...anywhere(), r: Math.round(between(40, 85)), h: Math.round(between(45, 95)) }), 16);
  place(() => {
    const turned = rand() < 0.5;
    return { shape: 'box', kind: 'wall', ...anywhere(), w: turned ? 22 : 130, d: turned ? 130 : 22, h: 62 };
  }, 26);
  place(() => ({ shape: 'box', kind: 'crate', ...anywhere(), w: 44, d: 44, h: 44 }), 22);
  place(() => ({ shape: 'cyl', kind: 'tree', ...anywhere(), r: 16, h: 240 }), 60);

  const zoneCenter = { x: Math.round(between(-300, 300)), z: Math.round(between(-300, 300)) };
  return { seed, obstacles, spawns, zoneCenter };
}

// ---- the storm (shrinking safe zone) --------------------------------------------------

// [seconds since start, radius]: it holds, then shrinks, then holds...
export const ZONE_SCHEDULE: [number, number][] = [
  [0, 1500],
  [40, 1500],
  [65, 800],
  [90, 800],
  [110, 420],
  [135, 420],
  [155, 150],
  [180, 150],
  [210, 0],
];

export function zoneRadius(t: number): number {
  const s = ZONE_SCHEDULE;
  if (t <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) {
    if (t <= s[i][0]) {
      const [t0, r0] = s[i - 1];
      const [t1, r1] = s[i];
      return r0 + ((t - t0) / (t1 - t0)) * (r1 - r0);
    }
  }
  return s[s.length - 1][1];
}

/** Seconds until the storm next starts moving, or null while it moves / at the end. */
export function nextShrinkIn(t: number): number | null {
  const s = ZONE_SCHEDULE;
  for (let i = 1; i < s.length; i++) {
    if (s[i][1] === s[i - 1][1] && t >= s[i - 1][0] && t < s[i][0]) return s[i][0] - t;
  }
  return null;
}

export function outsideZone(map: ArenaMap, t: number, x: number, z: number): boolean {
  return Math.hypot(x - map.zoneCenter.x, z - map.zoneCenter.z) > zoneRadius(t);
}

// ---- collisions ---------------------------------------------------------------------

/** Whether a point is inside an obstacle (trees block with the trunk only). */
export function pointInObstacle(o: Obstacle, x: number, y: number, z: number, pad = 0): boolean {
  if (y > o.h + pad || y < -pad) return false;
  if (o.shape === 'box') return Math.abs(x - o.x) <= o.w / 2 + pad && Math.abs(z - o.z) <= o.d / 2 + pad;
  return Math.hypot(x - o.x, z - o.z) <= o.r + pad;
}

/** The highest top you can stand on at (x, z), from feet at `feetY`. */
export function groundAt(map: ArenaMap, x: number, z: number, feetY: number): number {
  let g = 0;
  for (const o of map.obstacles) {
    if (o.kind === 'tree' || o.h > feetY + STEP_UP) continue;
    const over =
      o.shape === 'box'
        ? Math.abs(x - o.x) <= o.w / 2 && Math.abs(z - o.z) <= o.d / 2
        : Math.hypot(x - o.x, z - o.z) <= o.r * 0.8;
    if (over && o.h > g) g = o.h;
  }
  return g;
}

/** Push a standing circle out of whatever it overlaps at its height. */
export function resolveCollisions(map: ArenaMap, p: { x: number; z: number }, feetY: number): { x: number; z: number } {
  let { x, z } = p;
  for (const o of map.obstacles) {
    if (o.h <= feetY + STEP_UP) continue; // below the feet: stood on, not walked into
    if (o.shape === 'box') {
      const cx = Math.max(o.x - o.w / 2, Math.min(x, o.x + o.w / 2));
      const cz = Math.max(o.z - o.d / 2, Math.min(z, o.z + o.d / 2));
      const dx = x - cx;
      const dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d < RADIUS) {
        if (d > 0.0001) {
          x = cx + (dx / d) * RADIUS;
          z = cz + (dz / d) * RADIUS;
        } else {
          // Centre inside the box: out the nearest face.
          const pushes = [
            { x: o.x - o.w / 2 - RADIUS, z, d: x - (o.x - o.w / 2) },
            { x: o.x + o.w / 2 + RADIUS, z, d: o.x + o.w / 2 - x },
            { x, z: o.z - o.d / 2 - RADIUS, d: z - (o.z - o.d / 2) },
            { x, z: o.z + o.d / 2 + RADIUS, d: o.z + o.d / 2 - z },
          ].sort((a, b) => a.d - b.d);
          x = pushes[0].x;
          z = pushes[0].z;
        }
      }
    } else {
      const dx = x - o.x;
      const dz = z - o.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      if (d < o.r + RADIUS) {
        x = o.x + (dx / d) * (o.r + RADIUS);
        z = o.z + (dz / d) * (o.r + RADIUS);
      }
    }
  }
  return { x: Math.max(-HALF + RADIUS, Math.min(HALF - RADIUS, x)), z: Math.max(-HALF + RADIUS, Math.min(HALF - RADIUS, z)) };
}

// ---- fighters ---------------------------------------------------------------------

export interface Fighter {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number; // feet
  z: number;
  vy: number;
  yaw: number; // 0 faces -z; turning right increases it
  pitch: number; // up is positive
  crouch: boolean;
  hp: number;
  alive: boolean;
  ammo: number;
  reload: number; // seconds left, 0 when not reloading
  cooldown: number;
  kills: number;
  onGround: boolean;
}

export function newFighter(id: string, name: string, color: string, spawn: { x: number; z: number }): Fighter {
  return {
    id,
    name,
    color,
    x: spawn.x,
    y: 0,
    z: spawn.z,
    vy: 0,
    // Facing the middle.
    yaw: Math.atan2(-spawn.x, spawn.z),
    pitch: 0,
    crouch: false,
    hp: MAX_HP,
    alive: true,
    ammo: MAG,
    reload: 0,
    cooldown: 0,
    kills: 0,
    onGround: true,
  };
}

export const forwardOf = (yaw: number) => ({ x: Math.sin(yaw), z: -Math.cos(yaw) });
export const rightOf = (yaw: number) => ({ x: Math.cos(yaw), z: Math.sin(yaw) });

export interface MoveInput {
  // World-space direction to move (length 0..1).
  x: number;
  z: number;
  sprint: boolean;
  jump: boolean;
}

/** WASD (forward/right, each -1..1) turned into a world direction for `yaw`. */
export function relativeMove(yaw: number, forward: number, right: number): { x: number; z: number } {
  const f = forwardOf(yaw);
  const r = rightOf(yaw);
  const x = f.x * forward + r.x * right;
  const z = f.z * forward + r.z * right;
  const len = Math.hypot(x, z);
  return len > 1 ? { x: x / len, z: z / len } : { x, z };
}

export function stepFighter(map: ArenaMap, f: Fighter, input: MoveInput, dt: number): void {
  if (!f.alive) return;
  const speed = f.crouch ? CROUCH_SPEED : input.sprint ? SPRINT : WALK;
  const moved = resolveCollisions(map, { x: f.x + input.x * speed * dt, z: f.z + input.z * speed * dt }, f.y);
  f.x = moved.x;
  f.z = moved.z;

  if (input.jump && f.onGround) {
    f.vy = JUMP;
    f.onGround = false;
    f.crouch = false;
  }
  f.vy -= GRAVITY * dt;
  f.y += f.vy * dt;
  const ground = groundAt(map, f.x, f.z, Math.max(f.y, 0));
  if (f.y <= ground) {
    f.y = ground;
    f.vy = 0;
    f.onGround = true;
  } else {
    f.onGround = false;
  }

  f.cooldown = Math.max(0, f.cooldown - dt);
  if (f.reload > 0) {
    f.reload -= dt;
    if (f.reload <= 0) {
      f.reload = 0;
      f.ammo = MAG;
    }
  }
}

export function startReload(f: Fighter): boolean {
  if (f.reload > 0 || f.ammo === MAG || !f.alive) return false;
  f.reload = RELOAD_SECONDS;
  return true;
}

export function heightOf(f: Pick<Fighter, 'crouch'>): number {
  return f.crouch ? CROUCH_HEIGHT : HEIGHT;
}

/** Where a fighter's snowball leaves the hand. */
export function handOf(f: Fighter): { x: number; y: number; z: number } {
  const r = rightOf(f.yaw);
  return { x: f.x + r.x * 14, y: f.y + heightOf(f) - 18, z: f.z + r.z * 14 };
}

// ---- snowballs ----------------------------------------------------------------------

export interface Ball {
  id: string;
  owner: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
}

/** A snowball from the hand toward a point (straight aim; gravity bends it). */
export function throwBall(f: Fighter, target: { x: number; y: number; z: number }, id: string): Ball | null {
  if (!f.alive || f.cooldown > 0 || f.reload > 0 || f.ammo <= 0) return null;
  const o = handOf(f);
  const dx = target.x - o.x;
  const dy = target.y - o.y;
  const dz = target.z - o.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  f.ammo -= 1;
  f.cooldown = THROW_COOLDOWN;
  if (f.ammo === 0) f.reload = RELOAD_SECONDS;
  return { id, owner: f.id, ...o, vx: (dx / len) * BALL_SPEED, vy: (dy / len) * BALL_SPEED, vz: (dz / len) * BALL_SPEED, age: 0 };
}

/** A snowball with a given velocity (the AI's arcs). Same ammo rules. */
export function throwWithVelocity(f: Fighter, v: { vx: number; vy: number; vz: number }, id: string): Ball | null {
  if (!f.alive || f.cooldown > 0 || f.reload > 0 || f.ammo <= 0) return null;
  f.ammo -= 1;
  f.cooldown = THROW_COOLDOWN;
  if (f.ammo === 0) f.reload = RELOAD_SECONDS;
  return { id, owner: f.id, ...handOf(f), ...v, age: 0 };
}

/** The yaw that faces from a to b. */
export function yawToward(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.atan2(b.x - a.x, -(b.z - a.z));
}

export type BallEnd = 'obstacle' | 'ground' | 'gone' | null;

/** Move a ball; says whether it ended on something. */
export function stepBall(map: ArenaMap, b: Ball, dt: number): BallEnd {
  b.vy -= BALL_GRAVITY * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  b.age += dt;
  if (b.y <= 0) return 'ground';
  if (b.age > BALL_LIFE || Math.abs(b.x) > HALF + 200 || Math.abs(b.z) > HALF + 200) return 'gone';
  for (const o of map.obstacles) {
    if (o.kind === 'tree') {
      if (b.y < 120 && Math.hypot(b.x - o.x, b.z - o.z) <= o.r + BALL_RADIUS) return 'obstacle';
    } else if (pointInObstacle(o, b.x, b.y, b.z, BALL_RADIUS)) {
      return 'obstacle';
    }
  }
  return null;
}

/** Whether a ball is touching a fighter, and where. */
export function ballHits(b: Pick<Ball, 'x' | 'y' | 'z'>, f: Fighter): 'head' | 'body' | null {
  if (!f.alive) return null;
  const h = heightOf(f);
  if (b.y < f.y - BALL_RADIUS || b.y > f.y + h + BALL_RADIUS) return null;
  if (Math.hypot(b.x - f.x, b.z - f.z) > RADIUS + BALL_RADIUS) return null;
  return b.y >= f.y + h * HEAD_FROM ? 'head' : 'body';
}

export const damageFor = (where: 'head' | 'body') => (where === 'head' ? HEAD_DAMAGE : BODY_DAMAGE);

// ---- aiming help for the AI --------------------------------------------------------

/**
 * The velocity that lands a ball thrown at BALL_SPEED from `o` on `p`
 * under BALL_GRAVITY (the flatter of the two arcs), or null if out of reach.
 */
export function ballisticVelocity(o: { x: number; y: number; z: number }, p: { x: number; y: number; z: number }): { vx: number; vy: number; vz: number } | null {
  const dx = p.x - o.x;
  const dz = p.z - o.z;
  const d = Math.hypot(dx, dz);
  const dy = p.y - o.y;
  const v = BALL_SPEED;
  const g = BALL_GRAVITY;
  const disc = v ** 4 - g * (g * d * d + 2 * dy * v * v);
  if (disc < 0 || d < 1) return null;
  const angle = Math.atan2(v * v - Math.sqrt(disc), g * d);
  const h = Math.cos(angle) * v;
  return { vx: (dx / d) * h, vy: Math.sin(angle) * v, vz: (dz / d) * h };
}

/** Whether the straight line between two points clears every obstacle. */
export function lineOfSight(map: ArenaMap, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 25);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    for (const o of map.obstacles) {
      if (o.kind === 'tree') {
        if (y < 120 && Math.hypot(x - o.x, z - o.z) <= o.r) return false;
      } else if (pointInObstacle(o, x, y, z)) {
        return false;
      }
    }
  }
  return true;
}

// ---- rooms --------------------------------------------------------------------------

export const PLAYER_COLORS = ['#e5484d', '#3b82f6', '#22a06b', '#f59e0b', '#8b5cf6', '#ec4899'];

/** Four digits, easy to say across a desk. Not secret. */
export function makeRoomCode(rand: () => number = Math.random): string {
  return String(1000 + Math.floor(rand() * 9000));
}

export function isRoomCode(s: string): boolean {
  return /^\d{4}$/.test(s);
}

export function channelName(code: string): string {
  return `snow-arena-${code}`;
}

/** What one screen tells the others. */
export type ArenaMsg =
  | { t: 'start'; seed: number; order: { id: string; name: string }[] }
  | { t: 's'; id: string; x: number; y: number; z: number; yaw: number; pitch: number; c: 0 | 1; hp: number }
  | { t: 'throw'; b: Omit<Ball, 'age'> }
  | { t: 'hit'; id: string; ball: string; by: string; dmg: number; head: boolean; hp: number }
  | { t: 'dead'; id: string; by: string }
  | { t: 'bye'; id: string };
