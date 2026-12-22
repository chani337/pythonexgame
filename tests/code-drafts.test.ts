import { beforeEach, describe, expect, it } from 'vitest';

// Minimal browser stand-in: the module only needs localStorage.
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const { loadDraft, saveDraft, clearDraft, DRAFT_KEY_PREFIX, MAX_DRAFTS, MAX_DRAFT_CHARS } = await import('../src/utils/codeDrafts');

describe('에디터 코드 초안', () => {
  beforeEach(() => store.clear());

  it('저장한 코드를 다시 불러온다', () => {
    saveDraft('u1', 'p1', 'print(1)', '# 시작');
    expect(loadDraft('u1', 'p1')).toBe('print(1)');
    expect(loadDraft('u1', 'p2')).toBeNull();
  });

  it('계정별로 따로 저장된다', () => {
    saveDraft('u1', 'p1', 'a = 1', '');
    saveDraft('guest', 'p1', 'b = 2', '');
    expect(loadDraft('u1', 'p1')).toBe('a = 1');
    expect(loadDraft('guest', 'p1')).toBe('b = 2');
    expect(loadDraft('u2', 'p1')).toBeNull();
    // One key per account, so AuthContext's per-account cleanup covers it.
    expect([...store.keys()].sort()).toEqual([DRAFT_KEY_PREFIX + 'guest', DRAFT_KEY_PREFIX + 'u1']);
  });

  it('처음 코드와 같거나 비어 있으면 초안을 지운다', () => {
    saveDraft('u1', 'p1', 'x = 1', 'x = 0');
    saveDraft('u1', 'p1', 'x = 0', 'x = 0');
    expect(loadDraft('u1', 'p1')).toBeNull();
    saveDraft('u1', 'p1', 'x = 1', 'x = 0');
    saveDraft('u1', 'p1', '   \n', 'x = 0');
    expect(loadDraft('u1', 'p1')).toBeNull();
    expect(store.size).toBe(0);
  });

  it('clearDraft는 그 문제만 지운다', () => {
    saveDraft('u1', 'p1', 'a', '');
    saveDraft('u1', 'p2', 'b', '');
    clearDraft('u1', 'p1');
    expect(loadDraft('u1', 'p1')).toBeNull();
    expect(loadDraft('u1', 'p2')).toBe('b');
  });

  it(`${MAX_DRAFTS}개를 넘으면 가장 오래된 초안부터 지운다`, () => {
    for (let i = 0; i <= MAX_DRAFTS; i++) saveDraft('u1', `p${i}`, `code ${i}`, '', 1000 + i);
    expect(loadDraft('u1', 'p0')).toBeNull();
    expect(loadDraft('u1', 'p1')).toBe('code 1');
    expect(loadDraft('u1', `p${MAX_DRAFTS}`)).toBe(`code ${MAX_DRAFTS}`);
  });

  it('너무 긴 코드는 저장하지 않는다', () => {
    saveDraft('u1', 'p1', 'x'.repeat(MAX_DRAFT_CHARS + 1), '');
    expect(loadDraft('u1', 'p1')).toBeNull();
  });

  it('깨진 저장값은 무시한다', () => {
    store.set(DRAFT_KEY_PREFIX + 'u1', '{not json');
    expect(loadDraft('u1', 'p1')).toBeNull();
    store.set(DRAFT_KEY_PREFIX + 'u1', JSON.stringify({ p1: { code: 5 }, p2: { code: 'ok', savedAt: 1 } }));
    expect(loadDraft('u1', 'p1')).toBeNull();
    expect(loadDraft('u1', 'p2')).toBe('ok');
    saveDraft('u1', 'p3', 'new', '');
    expect(loadDraft('u1', 'p3')).toBe('new');
  });

  it('저장소가 막혀 있어도 예외를 던지지 않는다', () => {
    const ls = globalThis.localStorage as unknown as Record<string, unknown>;
    const original = ls.setItem;
    ls.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    try {
      expect(() => saveDraft('u1', 'p1', 'a', '')).not.toThrow();
    } finally {
      ls.setItem = original;
    }
  });
});
