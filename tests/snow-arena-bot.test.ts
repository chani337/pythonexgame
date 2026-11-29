import { describe, expect, it } from 'vitest';
import { botControl, newBrain } from '../src/utils/snowArenaBot';
import type { BotLevel } from '../src/utils/snowArenaBot';
import {
  ballHits,
  damageFor,
  makeMap,
  newFighter,
  outsideZone,
  seededRandom,
  stepBall,
  stepFighter,
  throwWithVelocity,
} from '../src/utils/snowArena';
import type { ArenaMap, Ball, Fighter } from '../src/utils/snowArena';

const open: ArenaMap = { seed: 0, obstacles: [], spawns: [], zoneCenter: { x: 0, z: 0 } };

// A small match between bots (and a dummy), the way SnowArena runs it.
function play(map: ArenaMap, fighters: Fighter[], levels: (BotLevel | null)[], seconds: number, start = 0) {
  const brains = levels.map((lv, i) => (lv ? newBrain(lv, seededRandom(100 + i)) : null));
  const balls: Ball[] = [];
  let thrown = 0;
  let hits = 0;
  const dt = 1 / 60;
  for (let t = start; t < start + seconds; t += dt) {
    fighters.forEach((f, i) => {
      const brain = brains[i];
      if (!brain || !f.alive) return;
      const o = botControl(map, t, f, fighters, brain, dt);
      f.yaw = o.yaw;
      f.crouch = o.crouch;
      stepFighter(map, f, o.move, dt);
      if (o.fire) {
        const b = throwWithVelocity(f, o.fire, `${f.id}-${thrown++}`);
        if (b) balls.push(b);
      }
    });
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (stepBall(map, b, dt)) {
        balls.splice(i, 1);
        continue;
      }
      const victim = fighters.find((f) => f.id !== b.owner && ballHits(b, f));
      if (victim) {
        victim.hp -= damageFor(ballHits(b, victim)!);
        if (victim.hp <= 0) victim.alive = false;
        hits++;
        balls.splice(i, 1);
      }
    }
  }
  return { thrown, hits };
}

describe('AI', () => {
  it('보이는 상대에게 던져서 맞힌다 (어려움)', () => {
    const bot = newFighter('bot', 'bot', '#000', { x: 0, z: 400 });
    const dummy = newFighter('me', 'me', '#000', { x: 0, z: -200 });
    const { thrown, hits } = play(open, [bot, dummy], ['hard', null], 6);
    expect(thrown).toBeGreaterThan(3);
    expect(hits).toBeGreaterThan(1);
  });

  it('쉬움은 어려움보다 덜 맞힌다', () => {
    const score = (lv: BotLevel) => {
      let total = 0;
      for (let seed = 0; seed < 4; seed++) {
        const bot = newFighter('bot', 'bot', '#000', { x: 0, z: 500 });
        const dummy = newFighter('me', 'me', '#000', { x: 0, z: -300 });
        dummy.hp = 10000;
        total += play(open, [bot, dummy], [lv, null], 8).hits;
      }
      return total;
    };
    expect(score('hard')).toBeGreaterThan(score('easy'));
  });

  it('눈보라가 오면 안쪽으로 간다', () => {
    const map = { ...makeMap(3) };
    const bot = newFighter('bot', 'bot', '#000', map.spawns[0]);
    // 120 s in, the safe zone is small and the spawn is far outside it.
    expect(outsideZone(map, 120, bot.x, bot.z)).toBe(true);
    const before = Math.hypot(bot.x - map.zoneCenter.x, bot.z - map.zoneCenter.z);
    play(map, [bot], ['normal'], 4, 120);
    expect(Math.hypot(bot.x - map.zoneCenter.x, bot.z - map.zoneCenter.z)).toBeLessThan(before - 600);
  });

  it('봇끼리 붙이면 승부가 난다', () => {
    const map = makeMap(11);
    const bots = [0, 1, 2].map((i) => newFighter(`b${i}`, `b${i}`, '#000', map.spawns[i * 2]));
    play(map, bots, ['hard', 'hard', 'hard'], 240);
    expect(bots.filter((b) => b.alive).length).toBeLessThanOrEqual(1);
  });
});
