import { describe, expect, it } from 'vitest';
import { problems, problemTrack } from '../src/data/problems';
import { moodFor, petLine, petState, pickFood, stageFor, PET_STAGES } from '../src/utils/codePet';

const NOW = new Date('2026-11-30T03:00:00Z'); // 12:00 KST
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString();
const ofTrack = (track: string, n: number) => problems.filter((p) => problemTrack(p) === track).slice(0, n).map((p) => p.id);

describe('코딩 펫', () => {
  it('푼 문제 수로 자란다', () => {
    expect(stageFor(0).id).toBe('egg');
    expect(stageFor(1).id).toBe('baby');
    expect(stageFor(29).id).toBe('kid');
    expect(stageFor(30).id).toBe('teen');
    expect(stageFor(300).id).toBe('legend');
    expect(PET_STAGES.map((s) => s.min)).toEqual([...PET_STAGES.map((s) => s.min)].sort((a, b) => a - b));
  });

  it('가장 많이 푼 분야가 속성, 절반 이상 푼 두 번째 분야는 보조 속성', () => {
    const s = petState(problems, [...ofTrack('sql', 10), ...ofTrack('python', 6)], [], NOW);
    expect(s.element.name).toBe('물결');
    expect(s.second?.name).toBe('불꽃');
    const t = petState(problems, [...ofTrack('sql', 10), ...ofTrack('python', 4)], [], NOW);
    expect(t.second).toBeNull();
  });

  it('html 과 css 는 같은 무지개 속성으로 합쳐 센다', () => {
    const s = petState(problems, [...ofTrack('html', 3), ...ofTrack('css', 3), ...ofTrack('python', 5)], [], NOW);
    expect(s.element.name).toBe('무지개');
  });

  it('마지막으로 푼 날(KST)로 배고픔이 정해진다', () => {
    expect(moodFor(0)).toBe('full');
    expect(moodFor(1)).toBe('ok');
    expect(moodFor(3)).toBe('hungry');
    expect(moodFor(5)).toBe('starving');
    expect(moodFor(7)).toBe('asleep');
    const ids = ofTrack('python', 3);
    expect(petState(problems, ids, [daysAgo(0)], NOW).mood).toBe('full');
    expect(petState(problems, ids, [daysAgo(9), daysAgo(2)], NOW).mood).toBe('hungry');
    expect(petState(problems, ids, [], NOW).mood).toBe('unknown');
    expect(petState(problems, [], [], NOW).stage.id).toBe('egg');
  });

  it('최근 7일 밥 먹은 날', () => {
    const s = petState(problems, ofTrack('python', 3), [daysAgo(0), daysAgo(0), daysAgo(3)], NOW);
    expect(s.week.map((d) => d.fed)).toEqual([false, false, false, true, false, false, true]);
    expect(s.mealsToday).toBe(2);
  });

  it('밥은 자기 속성의 안 푼 문제 중 가장 쉬운 것, 알은 파이썬부터', () => {
    const solved = ofTrack('sql', 5);
    const food = pickFood(problems, solved, 'sql', NOW)!;
    expect(problemTrack(food)).toBe('sql');
    expect(solved).not.toContain(food.id);
    expect(food.difficulty).toBe('basic');
    expect(problemTrack(pickFood(problems, [], null, NOW)!)).toBe('python');
  });

  it('말풍선은 항상 뭔가 말한다', () => {
    for (const ids of [[], ofTrack('python', 3)]) {
      const s = petState(problems, ids, [daysAgo(8)], NOW);
      for (let i = 0; i < 4; i++) expect(petLine(s, i).length).toBeGreaterThan(0);
    }
  });
});
