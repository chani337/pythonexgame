import type { CodeTrace, TraceFrame, TraceStep } from '../lib/pythonTracer';

/** Variables in `frame` that differ from the previous step: name -> old value (null = new). */
export function changedVars(frame: TraceFrame, previous: TraceStep | undefined): Map<string, string | null> {
  const changes = new Map<string, string | null>();
  if (!previous) return changes;
  const before = new Map(previous.frames.find((f) => f.id === frame.id)?.vars);
  for (const [name, value] of frame.vars) {
    const old = before.get(name);
    if (old !== value) changes.set(name, old ?? null);
  }
  return changes;
}

/** What the highlighted line means at this step. */
export function describeStep(step: TraceStep): string {
  switch (step.event) {
    case 'line':
      return `${step.line}번째 줄을 실행할 차례예요.`;
    case 'return':
      return `${step.frames.at(-1)?.name ?? '함수'} 호출이 끝났어요. 반환값: ${step.value}`;
    case 'yield':
      return `${step.frames.at(-1)?.name ?? '제너레이터'} 가 값을 하나 내보내고 잠시 멈춰요: ${step.value}`;
    case 'exception':
      return `${step.line}번째 줄에서 예외가 발생했어요: ${step.value}`;
    case 'end':
      return '마지막 줄까지 실행했어요.';
  }
}

interface TraceTarget {
  call?: string;
  expected?: string;
}

/**
 * What to trace for a problem. Function problems start from the test that
 * failed, or the first one before any run; output problems trace the file.
 */
export function pickTraceTarget(
  testRunnerCode: string | undefined,
  testCases: { input: string; expected: string }[] | undefined,
  results: { input: string; expected: string; passed: boolean; perf?: unknown }[],
): TraceTarget {
  if (!testRunnerCode || testRunnerCode === 'stdout_match' || testRunnerCode === 'figure_check') return {};
  // Efficiency tests are labelled, not callable, and far too long to step through.
  const test = results.find((r) => !r.passed && !r.perf) ?? testCases?.[0];
  return test ? { call: test.input, expected: test.expected } : {};
}

export function stoppedMessage(trace: CodeTrace): string | null {
  if (!trace.stopped) return null;
  const where = trace.stopped === 'steps' ? `${trace.steps.length.toLocaleString()}단계까지만` : '시간이 오래 걸려 여기까지만';
  return `${where} 기록했어요. 끝나지 않는 반복이 아닌지 확인하거나, 더 작은 입력으로 살펴보세요.`;
}
