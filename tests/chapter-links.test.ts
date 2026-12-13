import { describe, expect, it } from 'vitest';
import { problems } from '../src/data/problems';
import { docChapters } from '../src/data/docs';
import { DOC_INDEX } from '../src/data/docIndex';
import { chapterForProblem, chapterPosition, relatedProblems } from '../src/utils/chapterLinks';

describe('가이드 ↔ 문제 연결', () => {
  it('docIndex가 가이드 챕터와 같다 (다르면 npm run build:doc-index)', () => {
    expect(DOC_INDEX.map((c) => [c.id, c.title, c.category])).toEqual(
      docChapters.map((c) => [c.id, c.title, c.category ?? 'python']),
    );
  });

  it('거의 모든 문제가 가이드 챕터로 이어진다', () => {
    const unlinked = problems.filter((p) => !chapterForProblem(p, problems)).map((p) => p.id);
    // 종합 문제와 크리스마스 선물 문제만 남는다. 새로 생기면 규칙이나 override를 추가하세요.
    expect(unlinked.length, unlinked.join(', ')).toBeLessThanOrEqual(4);
  });

  it('문제 언어와 챕터 탭이 맞는다', () => {
    const tab = (lang: string) => (lang === 'python' ? 'python' : lang);
    for (const p of problems) {
      const c = chapterForProblem(p, problems);
      if (!c) continue;
      const lang = p.language || 'python';
      // 재귀는 알고리즘 탭의 챕터 하나에서 다룬다
      if (p.category === '재귀') continue;
      expect(c.category, `${p.id} -> ${c.id}`).toBe(tab(lang));
    }
  });

  it('범주 이름이 들어간 챕터를 우선한다', () => {
    const loop = problems.filter((p) => (p.language || 'python') === 'python' && p.category === '반복문');
    for (const p of loop) expect(chapterForProblem(p, problems)?.title).toBe('반복문 정리');
  });

  it('챕터의 관련 문제 목록이 그 문제의 챕터 링크와 어긋나지 않는다', () => {
    for (const p of problems) {
      const c = chapterForProblem(p, problems);
      if (!c || p.id.startsWith('mystery_') || p.category === '재귀') continue;
      expect(relatedProblems(c, problems).map((q) => q.id), `${p.id} -> ${c.id}`).toContain(p.id);
    }
  });

  it('문제의 가이드 링크가 가이드에서 그 챕터를 연다', () => {
    for (const p of problems) {
      const c = chapterForProblem(p, problems);
      if (!c) continue;
      const pos = chapterPosition(docChapters, c.id)!;
      const tab = docChapters.filter((ch) => (ch.category ?? 'python') === pos.category);
      expect(tab[pos.index].id, p.id).toBe(c.id);
    }
  });
});
