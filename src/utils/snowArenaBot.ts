// The AI for 눈싸움 배틀 when playing alone. A bot sees what a player could
// see (line of sight), keeps its distance and strafes when it has a target,
// runs for cover to reload or when hurt, stays ahead of the storm, and
// throws with a real arc -- off by an amount that depends on the level.
import {
  ballisticVelocity,
  HALF,
  handOf,
  heightOf,
  lineOfSight,
  outsideZone,
  RADIUS,
  zoneRadius,
  yawToward,
} from './snowArena';
import type { ArenaMap, Fighter, MoveInput } from './snowArena';

export type BotLevel = 'easy' | 'normal' | 'hard';

export const BOT_LEVELS: Record<BotLevel, { label: string; react: number; spread: number; gap: [number, number]; sight: number; cover: number }> = {
  // react: seconds before firing at someone newly seen · spread: aim error
  // as a share of the distance · gap: seconds between throws · sight: how
  // far it notices people · cover: below this hp it goes to hide.
  easy: { label: '쉬움', react: 1.1, spread: 0.12, gap: [1.0, 1.8], sight: 800, cover: 25 },
  normal: { label: '보통', react: 0.6, spread: 0.06, gap: [0.6, 1.1], sight: 1000, cover: 40 },
  hard: { label: '어려움', react: 0.3, spread: 0.025, gap: [0.35, 0.7], sight: 1300, cover: 50 },
};

export interface Brain {
  level: BotLevel;
  goal: { x: number; z: number } | null;
  thinkIn: number;
  strafe: 1 | -1;
  strafeIn: number;
  targetId: string | null;
  seenFor: number;
  fireIn: number;
  lastSeen: { x: number; z: number } | null;
  stuckFor: number;
  lastPos: { x: number; z: number };
  rand: () => number;
}

export function newBrain(level: BotLevel, rand: () => number = Math.random): Brain {
  return {
    level,
    goal: null,
    thinkIn: 0,
    strafe: 1,
    strafeIn: 0,
    targetId: null,
    seenFor: 0,
    fireIn: 0.8,
    lastSeen: null,
    stuckFor: 0,
    lastPos: { x: 0, z: 0 },
    rand,
  };
}

export interface BotOrders {
  move: MoveInput;
  yaw: number;
  crouch: boolean;
  // Throw now with this velocity (null: don't).
  fire: { vx: number; vy: number; vz: number } | null;
}

const eye = (f: Fighter) => ({ x: f.x, y: f.y + heightOf(f) - 12, z: f.z });

/** A random point inside the safe zone a little ahead in time. */
function pointInZone(map: ArenaMap, t: number, rand: () => number) {
  const r = Math.max(zoneRadius(t + 20) * 0.7, 40);
  const a = rand() * Math.PI * 2;
  const d = Math.sqrt(rand()) * r;
  const x = map.zoneCenter.x + Math.cos(a) * d;
  const z = map.zoneCenter.z + Math.sin(a) * d;
  return { x: Math.max(-HALF + 60, Math.min(HALF - 60, x)), z: Math.max(-HALF + 60, Math.min(HALF - 60, z)) };
}

/** Behind the nearest solid obstacle, as seen from `threat`. */
function coverFrom(map: ArenaMap, me: Fighter, threat: { x: number; z: number }) {
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (const o of map.obstacles) {
    if (o.kind === 'tree' || o.kind === 'crate' || o.h < 60) continue;
    const d = Math.hypot(o.x - me.x, o.z - me.z);
    if (d > 600 || d >= bestD) continue;
    const away = Math.hypot(o.x - threat.x, o.z - threat.z) || 1;
    const size = o.shape === 'box' ? Math.max(o.w, o.d) / 2 : o.r;
    best = { x: o.x + ((o.x - threat.x) / away) * (size + RADIUS + 14), z: o.z + ((o.z - threat.z) / away) * (size + RADIUS + 14) };
    bestD = d;
  }
  return best;
}

function towards(from: { x: number; z: number }, to: { x: number; z: number }) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dz);
  return d < 1 ? { x: 0, z: 0, d } : { x: dx / d, z: dz / d, d };
}

/** One decision for one bot. `t` is seconds since the match began. */
export function botControl(map: ArenaMap, t: number, me: Fighter, others: Fighter[], brain: Brain, dt: number): BotOrders {
  const cfg = BOT_LEVELS[brain.level];
  const r = brain.rand;
  const between = (a: number, b: number) => a + r() * (b - a);

  // Stuck against something? Try elsewhere (and hop).
  const movedBy = Math.hypot(me.x - brain.lastPos.x, me.z - brain.lastPos.z);
  brain.lastPos = { x: me.x, z: me.z };
  brain.stuckFor = movedBy < 40 * dt ? brain.stuckFor + dt : 0;
  let jump = false;
  if (brain.stuckFor > 0.6) {
    brain.goal = pointInZone(map, t, r);
    brain.stuckFor = 0;
    jump = r() < 0.5;
  }

  // Who can I see?
  const myEye = eye(me);
  let target: Fighter | null = null;
  let targetD = Infinity;
  for (const o of others) {
    if (!o.alive || o.id === me.id) continue;
    const d = Math.hypot(o.x - me.x, o.z - me.z);
    if (d < cfg.sight && d < targetD && lineOfSight(map, myEye, eye(o))) {
      target = o;
      targetD = d;
    }
  }
  if (target) {
    if (target.id !== brain.targetId) {
      brain.targetId = target.id;
      brain.seenFor = 0;
    }
    brain.seenFor += dt;
    brain.lastSeen = { x: target.x, z: target.z };
  } else {
    brain.targetId = null;
  }

  // Where to go.
  const stormSoon = outsideZone(map, t + 8, me.x, me.z);
  let dir = { x: 0, z: 0 };
  let sprint = false;
  let crouch = false;
  brain.thinkIn -= dt;

  if (stormSoon) {
    if (!brain.goal || outsideZone(map, t + 8, brain.goal.x, brain.goal.z)) brain.goal = pointInZone(map, t, r);
    dir = towards(me, brain.goal);
    sprint = true;
  } else if (target && (me.reload > 0 || me.hp < cfg.cover)) {
    const cover = coverFrom(map, me, target);
    if (cover) {
      const to = towards(me, cover);
      dir = to;
      sprint = to.d > 60;
      crouch = to.d <= 60 && brain.level !== 'easy';
    } else {
      const away = towards(target, me);
      dir = { x: away.x, z: away.z };
      sprint = true;
    }
  } else if (target) {
    brain.strafeIn -= dt;
    if (brain.strafeIn <= 0) {
      brain.strafe = r() < 0.5 ? 1 : -1;
      brain.strafeIn = between(0.6, 1.4);
    }
    const to = towards(me, target);
    const side = { x: -to.z * brain.strafe, z: to.x * brain.strafe };
    const close = targetD > 650 ? 1 : targetD < 300 ? -1 : 0;
    const x = to.x * close + side.x * 0.8;
    const z = to.z * close + side.z * 0.8;
    const len = Math.hypot(x, z) || 1;
    dir = { x: x / len, z: z / len };
  } else {
    if (!brain.goal || brain.thinkIn <= 0 || Math.hypot(brain.goal.x - me.x, brain.goal.z - me.z) < 40) {
      brain.goal = brain.lastSeen && r() < 0.6 ? brain.lastSeen : pointInZone(map, t, r);
      brain.lastSeen = null;
      brain.thinkIn = between(3, 5);
    }
    dir = towards(me, brain.goal);
    sprint = r() < 0.02 ? !sprint : Math.hypot(brain.goal.x - me.x, brain.goal.z - me.z) > 500;
  }

  // Face the target, else where it's walking.
  const yaw = target ? yawToward(me, target) : dir.x || dir.z ? Math.atan2(dir.x, -dir.z) : me.yaw;

  // Throw.
  brain.fireIn -= dt;
  let fire: BotOrders['fire'] = null;
  if (target && brain.seenFor >= cfg.react && brain.fireIn <= 0 && me.ammo > 0 && me.reload === 0 && me.cooldown === 0) {
    const miss = targetD * cfg.spread;
    const aim = {
      x: target.x + between(-miss, miss),
      y: target.y + heightOf(target) * 0.6 + between(-miss, miss) * 0.4,
      z: target.z + between(-miss, miss),
    };
    fire = ballisticVelocity(handOf({ ...me, yaw }), aim);
    brain.fireIn = between(cfg.gap[0], cfg.gap[1]);
  }

  return { move: { x: dir.x, z: dir.z, sprint, jump }, yaw, crouch, fire };
}
