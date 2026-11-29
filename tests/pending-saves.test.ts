import { beforeEach, describe, expect, it } from 'vitest';

// Minimal browser stand-ins: the module only needs localStorage and events.
const store = new Map<string, string>();
const events: string[] = [];
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
(globalThis as Record<string, unknown>).window = { dispatchEvent: (e: Event) => events.push(e.type) };

const { addPending, readPending, removePending, PENDING_SAVES_EVENT } = await import('../src/utils/pendingSaves');

describe('저장 대기 목록', () => {
  beforeEach(() => {
    store.clear();
    events.length = 0;
  });

  it('계정별로 따로 쌓인다', () => {
    addPending('u1', 'p1');
    addPending('u1', 'p2');
    addPending('u2', 'p9');
    expect(readPending('u1')).toEqual(['p1', 'p2']);
    expect(readPending('u2')).toEqual(['p9']);
  });

  it('같은 문제는 한 번만', () => {
    addPending('u1', 'p1');
    addPending('u1', 'p1');
    expect(readPending('u1')).toEqual(['p1']);
  });

  it('저장되면 빠지고, 다 빠지면 키도 지운다', () => {
    addPending('u1', 'p1');
    addPending('u1', 'p2');
    removePending('u1', ['p1']);
    expect(readPending('u1')).toEqual(['p2']);
    removePending('u1', ['p2']);
    expect(store.has('pyquests_pending_solves_u1')).toBe(false);
  });

  it('바뀔 때마다 알린다 (안 바뀌면 조용히)', () => {
    addPending('u1', 'p1');
    removePending('u1', ['zzz']);
    expect(events).toEqual([PENDING_SAVES_EVENT]);
  });

  it('깨진 값은 빈 목록으로', () => {
    store.set('pyquests_pending_solves_u1', '{not json');
    expect(readPending('u1')).toEqual([]);
    store.set('pyquests_pending_solves_u1', JSON.stringify(['a', 3, null, 'b']));
    expect(readPending('u1')).toEqual(['a', 'b']);
  });
});
