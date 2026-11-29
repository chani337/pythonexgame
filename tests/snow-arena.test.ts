import { describe, expect, it } from 'vitest';
import {
  ballHits,
  ballisticVelocity,
  BALL_GRAVITY,
  BALL_SPEED,
  groundAt,
  HALF,
  HEIGHT,
  isRoomCode,
  lineOfSight,
  makeMap,
  makeRoomCode,
  MAG,
  newFighter,
  nextShrinkIn,
  outsideZone,
  RADIUS,
  relativeMove,
  resolveCollisions,
  seededRandom,
  stepBall,
  stepFighter,
  throwBall,
  zoneRadius,
} from '../src/utils/snowArena';
import type { ArenaMap, Ball, Fighter } from '../src/utils/snowArena';

const empty: ArenaMap = { seed: 0, obstacles: [], spawns: [{ x: 0, z: 0 }], zoneCenter: { x: 0, z: 0 } };
const withBox = (o: Partial<ArenaMap['obstacles'][number]>): ArenaMap => ({
  ...empty,
  obstacles: [{ shape: 'box', kind: 'crate', x: 0, z: 0, w: 44, d: 44, h: 44, ...o } as ArenaMap['obstacles'][number]],
});
const still = { x: 0, z: 0, sprint: false, jump: false };
const run = (map: ArenaMap, f: Fighter, input: typeof still, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepFighter(map, f, input, 1 / 60);
};

describe('맵', () => {
  it('같은 시드는 같은 맵', () => {
    expect(makeMap(42)).toEqual(makeMap(42));
    expect(makeMap(42)).not.toEqual(makeMap(43));
  });

  it('장애물은 맵 안에, 출발 지점은 비어 있다', () => {
    const map = makeMap(7);
    expect(map.obstacles.length).toBeGreaterThan(80);
    for (const o of map.obstacles) {
      expect(Math.abs(o.x)).toBeLessThan(HALF);
      expect(Math.abs(o.z)).toBeLessThan(HALF);
    }
    for (const s of map.spawns) {
      const p = resolveCollisions(map, s, 0);
      expect(p).toEqual(s);
    }
  });

  it('시드 난수는 0 이상 1 미만', () => {
    const r = seededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('움직임', () => {
  it('W 는 바라보는 쪽, D 는 오른쪽', () => {
    expect(relativeMove(0, 1, 0)).toEqual({ x: 0, z: -1 });
    const r = relativeMove(0, 0, 1);
    expect(r.x).toBeCloseTo(1);
    expect(r.z).toBeCloseTo(0);
    const turned = relativeMove(Math.PI / 2, 1, 0);
    expect(turned.x).toBeCloseTo(1);
    expect(turned.z).toBeCloseTo(0);
  });

  it('대각선이 더 빠르지 않다', () => {
    const d = relativeMove(0.3, 1, 1);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1);
  });

  it('상자를 뚫고 지나가지 못한다', () => {
    const map = withBox({ h: 115, kind: 'cabin', w: 100, d: 100 });
    const f = newFighter('a', 'a', '#000', { x: -200, z: 0 });
    run(map, f, { ...still, x: 1 }, 2);
    expect(f.x).toBeLessThanOrEqual(-50 - RADIUS + 0.01);
  });

  it('점프해서 상자 위에 올라선다', () => {
    const map = withBox({});
    const f = newFighter('a', 'a', '#000', { x: -60, z: 0 });
    stepFighter(map, f, { ...still, jump: true }, 1 / 60);
    run(map, f, { ...still, x: 1 }, 0.22); // blocked until high enough, then over the edge
    run(map, f, still, 1);
    expect(f.y).toBe(44);
    expect(groundAt(map, f.x, f.z, f.y)).toBe(44);
  });

  it('땅에서는 떨어지지 않는다', () => {
    const f = newFighter('a', 'a', '#000', { x: 0, z: 0 });
    run(empty, f, still, 1);
    expect(f.y).toBe(0);
    expect(f.onGround).toBe(true);
  });
});

describe('눈덩이', () => {
  it('탄창이 비면 재장전', () => {
    const f = newFighter('a', 'a', '#000', { x: 0, z: 0 });
    let thrown = 0;
    for (let i = 0; i < 20; i++) {
      if (throwBall(f, { x: 0, y: 50, z: -500 }, `b${i}`)) thrown++;
      run(empty, f, still, 0.4);
    }
    expect(thrown).toBeGreaterThan(MAG);
    const g = newFighter('b', 'b', '#000', { x: 0, z: 0 });
    for (let i = 0; i < MAG; i++) {
      expect(throwBall(g, { x: 0, y: 50, z: -500 }, `c${i}`)).not.toBeNull();
      g.cooldown = 0;
    }
    expect(g.ammo).toBe(0);
    expect(g.reload).toBeGreaterThan(0);
    expect(throwBall(g, { x: 0, y: 50, z: -500 }, 'x')).toBeNull();
  });

  it('조준한 곳으로, 정해진 속도로', () => {
    const f = newFighter('a', 'a', '#000', { x: 0, z: 0 });
    const b = throwBall(f, { x: 0, y: 64, z: -1000 }, 'b')!;
    expect(Math.hypot(b.vx, b.vy, b.vz)).toBeCloseTo(BALL_SPEED);
    expect(b.vz).toBeLessThan(0);
  });

  it('벽에 막히고, 땅에 떨어진다', () => {
    const map = withBox({ z: -300, w: 200, d: 22, h: 62, kind: 'wall' });
    const f = newFighter('a', 'a', '#000', { x: 0, z: 0 });
    const b = throwBall(f, { x: 0, y: 30, z: -1000 }, 'b')!;
    let end = null;
    for (let i = 0; i < 300 && !end; i++) end = stepBall(map, b, 1 / 60);
    expect(end).toBe('obstacle');
    expect(b.z).toBeGreaterThan(-320);
    const c: Ball = { id: 'c', owner: 'a', x: 0, y: 5, z: 0, vx: 0, vy: -100, vz: 0, age: 0 };
    expect(stepBall(empty, c, 0.1)).toBe('ground');
  });

  it('머리와 몸', () => {
    const f = newFighter('a', 'a', '#000', { x: 0, z: 0 });
    expect(ballHits({ x: 5, y: HEIGHT - 5, z: 0 }, f)).toBe('head');
    expect(ballHits({ x: 5, y: 30, z: 0 }, f)).toBe('body');
    expect(ballHits({ x: 60, y: 30, z: 0 }, f)).toBeNull();
    f.crouch = true;
    expect(ballHits({ x: 5, y: HEIGHT - 5, z: 0 }, f)).toBeNull();
  });

  it('AI 조준: 계산한 속도로 던지면 목표 근처에 떨어진다', () => {
    const o = { x: 0, y: 60, z: 0 };
    const p = { x: 300, y: 40, z: -800 };
    const v = ballisticVelocity(o, p)!;
    expect(Math.hypot(v.vx, v.vy, v.vz)).toBeCloseTo(BALL_SPEED);
    const b: Ball = { id: 'b', owner: 'a', ...o, ...v, age: 0 };
    let best = Infinity;
    for (let i = 0; i < 240; i++) {
      stepBall(empty, b, 1 / 120);
      best = Math.min(best, Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z));
    }
    expect(best).toBeLessThan(15);
    expect(ballisticVelocity(o, { x: 0, y: 0, z: -(BALL_SPEED ** 2 / BALL_GRAVITY) * 1.2 })).toBeNull();
  });

  it('시야: 오두막 뒤는 안 보인다', () => {
    const map = withBox({ kind: 'cabin', w: 100, d: 100, h: 115 });
    expect(lineOfSight(map, { x: -200, y: 60, z: 0 }, { x: 200, y: 60, z: 0 })).toBe(false);
    expect(lineOfSight(map, { x: -200, y: 60, z: 200 }, { x: 200, y: 60, z: 200 })).toBe(true);
  });
});

describe('눈보라 구역', () => {
  it('머물다가 줄어든다', () => {
    expect(zoneRadius(0)).toBe(zoneRadius(40));
    expect(zoneRadius(52.5)).toBeLessThan(zoneRadius(40));
    expect(zoneRadius(52.5)).toBeGreaterThan(zoneRadius(65));
    expect(zoneRadius(999)).toBe(0);
  });

  it('다음 수축까지 남은 시간', () => {
    expect(nextShrinkIn(10)).toBe(30);
    expect(nextShrinkIn(50)).toBeNull();
  });

  it('밖에 있는지', () => {
    expect(outsideZone(empty, 0, 100, 0)).toBe(false);
    expect(outsideZone(empty, 999, 100, 0)).toBe(true);
  });
});

describe('방 코드', () => {
  it('네 자리 숫자', () => {
    expect(makeRoomCode(() => 0)).toBe('1000');
    expect(isRoomCode('0427')).toBe(true);
    expect(isRoomCode('12a4')).toBe(false);
  });
});
