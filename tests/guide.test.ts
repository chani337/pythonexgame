import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { docChapters } from '../src/data/docs';
import { chapterQuizzes } from '../src/data/chapterQuizzes';
import { extraChapters } from '../src/data/docsExtra';
import { problems } from '../src/data/problems';

describe('학습 가이드 — guide/*.md 로 추가한 챕터', () => {
  it('src/data/docsExtra.ts 가 guide/*.md 와 같다 (npm run build:guide)', () => {
    expect(() => execFileSync('node', ['scripts/build-guide.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  it('챕터 id 가 겹치지 않는다', () => {
    const ids = docChapters.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('after 로 지정한 자리에 들어간다', () => {
    const order = docChapters.map((c) => c.id);
    for (const ch of extraChapters) {
      if (!ch.after) continue;
      const anchor = order.indexOf(ch.after);
      expect(anchor, `${ch.id} 의 after(${ch.after}) 챕터가 없다`).toBeGreaterThanOrEqual(0);
      // Right after the anchor, or after siblings that share the same anchor.
      const between = order.slice(anchor + 1, order.indexOf(ch.id));
      for (const id of between) expect(extraChapters.find((e) => e.id === id)?.after).toBe(ch.after);
    }
  });

  it('알고리즘 탭: 12챕터, 모두 실행 가능한 예제가 있다', () => {
    const algo = docChapters.filter((c) => c.category === 'algorithm');
    expect(algo).toHaveLength(12);
    for (const c of algo) expect(c.cells.some((x) => x.type === 'code'), c.id).toBe(true);
  });

  it('Rust 12챕터, 모두 실행 가능한 예제가 있다', () => {
    const rust = docChapters.filter((c) => c.category === 'rust');
    expect(rust).toHaveLength(12);
    for (const c of rust) expect(c.cells.some((x) => x.type === 'code'), c.id).toBe(true);
  });

  it('머신러닝 7챕터 · LLM·RAG 5챕터, 순서대로', () => {
    const ml = docChapters.filter((c) => c.category === 'ml').map((c) => c.id);
    const llm = docChapters.filter((c) => c.category === 'llm').map((c) => c.id);
    expect(ml).toEqual(['ML_0_OVERVIEW', 'ML_1_INTRO', 'ML_2_KNN', 'ML_3_TREE', 'ML_4_ENSEMBLE', 'ML_5_LINEAR_REGRESSION', 'ML_6_CLASSIFICATION']);
    expect(llm).toEqual(['LLM_0_OVERVIEW', 'LLM_1_RAG_BUILD', 'LLM_2_STUDY', 'LLM_3_MODELS', 'LLM_4_PAPERS']);
  });

  it('추가 챕터마다 확인 퀴즈가 있고 정답 번호가 보기 안에 있다', () => {
    for (const ch of extraChapters) {
      const quiz = chapterQuizzes.find((q) => q.chapterId === ch.id);
      expect(quiz, ch.id).toBeDefined();
      for (const q of quiz!.questions) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(0);
      }
    }
  });

  it('알고리즘 챕터마다 이어서 풀 문제가 있다', () => {
    const algoCats = new Set(problems.filter((p) => p.language === 'algorithm').map((p) => p.category));
    const map: Record<string, string[]> = {
      ALGO_2_ARRAY_STRING: ['배열', '문자열', '누적합'],
      ALGO_11_GRAPH: ['그래프'],
      ALGO_10_DP: ['DP'],
    };
    for (const cats of Object.values(map)) for (const c of cats) expect(algoCats.has(c), c).toBe(true);
  });
});
