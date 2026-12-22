import { describe, expect, it } from 'vitest';
import { changedVars, describeStep, pickTraceTarget, stoppedMessage } from '../src/utils/codeTrace';
import { usesUntraceableLibrary } from '../src/lib/pythonTracer';
import type { TraceStep } from '../src/lib/pythonTracer';

const step = (frames: TraceStep['frames'], extra: Partial<TraceStep> = {}): TraceStep => ({ event: 'line', line: 1, frames, hiddenFrames: 0, outputLength: 0, ...extra });

describe('changedVars', () => {
  const frame = { id: 1, name: 'f()', vars: [['i', '2'], ['n', '5'], ['xs', '[]']] as [string, string][] };

  it('바뀐 값은 이전 값을, 새 변수는 null 을 준다', () => {
    const changes = changedVars(frame, step([{ id: 1, name: 'f()', vars: [['i', '1'], ['n', '5']] }]));
    expect([...changes]).toEqual([['i', '1'], ['xs', null]]);
  });

  it('재귀처럼 이름만 같은 다른 호출과는 비교하지 않는다', () => {
    const changes = changedVars(frame, step([{ id: 7, name: 'f()', vars: [['i', '1'], ['n', '5']] }]));
    expect([...changes.values()]).toEqual([null, null, null]);
  });

  it('첫 단계에는 바뀐 변수가 없다', () => {
    expect(changedVars(frame, undefined).size).toBe(0);
  });
});

describe('pickTraceTarget', () => {
  const cases = [{ input: 'f(1)', expected: '1' }, { input: 'f(2)', expected: '2' }];

  it('출력으로 채점하는 문제는 파일 전체를 본다', () => {
    expect(pickTraceTarget('stdout_match', cases, [])).toEqual({});
  });

  it('실행 전에는 첫 테스트, 틀린 뒤에는 처음 틀린 테스트', () => {
    expect(pickTraceTarget('harness', cases, [])).toEqual({ call: 'f(1)', expected: '1' });
    const results = cases.map((c, i) => ({ ...c, passed: i === 0 }));
    expect(pickTraceTarget('harness', cases, results)).toEqual({ call: 'f(2)', expected: '2' });
  });

  it('효율성 테스트는 고르지 않는다', () => {
    const results = [{ ...cases[0], passed: true }, { input: '효율성 테스트 1', expected: '', passed: false, perf: {} }];
    expect(pickTraceTarget('harness', cases, results).call).toBe('f(1)');
  });
});

describe('usesUntraceableLibrary', () => {
  it.each(['import numpy as np', 'from pandas import DataFrame', 'x = np.array([1])', 'plt.show()'])('막는다: %s', (code) => {
    expect(usesUntraceableLibrary(code)).toBe(true);
  });
  it.each(['inp.split()', 'import math', '# numpy 없이 풀기\nprint(1)'])('막지 않는다: %s', (code) => {
    expect(usesUntraceableLibrary(code)).toBe(false);
  });
});

it('단계와 중단 이유를 설명한다', () => {
  expect(describeStep(step([], { line: 3 }))).toContain('3번째 줄');
  expect(describeStep(step([{ id: 1, name: 'f()', vars: [] }], { event: 'return', value: '6' }))).toContain('반환값: 6');
  expect(stoppedMessage({ code: '', steps: [step([])], output: '' })).toBeNull();
  expect(stoppedMessage({ code: '', steps: [step([])], output: '', stopped: 'steps' })).toContain('1단계');
});
