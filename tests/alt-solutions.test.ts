import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { altSolutions } from '../src/data/altSolutions';
import { problems } from '../src/data/problems';
import { solutionCode } from '../src/data/solutionCode';

describe('다른 풀이 — alt/*.md', () => {
  it('src/data/altSolutions.ts 가 alt/*.md 와 같다 (npm run build:alt)', () => {
    expect(() => execFileSync('node', ['scripts/build-alt.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  it('모두 있는 문제에 붙어 있고, 문제 언어로 쓰여 있다', () => {
    const byId = new Map(problems.map((p) => [p.id, p]));
    for (const [id, entries] of Object.entries(altSolutions)) {
      const p = byId.get(id);
      expect(p, `${id} 문제가 없다`).toBeDefined();
      const lang = p!.language === 'algorithm' || !p!.language ? 'python' : p!.language;
      for (const e of entries) {
        expect(e.lang, `${id} "${e.title}"`).toBe(lang);
        expect(e.note.length, `${id} "${e.title}" 설명`).toBeGreaterThan(10);
        expect(e.code.trim(), `${id} "${e.title}" 이 모범 풀이와 같다`).not.toBe((solutionCode[id] ?? '').trim());
      }
    }
  });

  it('알고리즘 문제는 전부 다른 풀이가 있다', () => {
    const missing = problems.filter((p) => p.language === 'algorithm' && !altSolutions[p.id]).map((p) => p.id);
    expect(missing).toEqual([]);
  });
});
