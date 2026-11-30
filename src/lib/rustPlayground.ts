// Runs Rust on the official Rust Playground (play.rust-lang.org), which
// accepts cross-origin requests. rustc is far too large to ship to the
// browser, so this is the one runner that leaves the device: only the code
// is sent, never anything about the student.
//
// A class shares one public IP, and the playground rate-limits by IP, so:
// identical code is answered from a small in-memory cache, and only one
// request is in flight per tab (the buttons are disabled while it runs).
import { cleanOutput, stdoutMatches } from '../utils/grading';
import type { RunResponse } from '../hooks/usePyodide';

export const PLAYGROUND_URL = 'https://play.rust-lang.org/execute';
const TIMEOUT_MS = 25000;
const CACHE_LIMIT = 50;

interface PlaygroundResponse {
  success: boolean;
  exitDetail?: string;
  stdout: string;
  stderr: string;
}

const cache = new Map<string, PlaygroundResponse>();

async function execute(code: string): Promise<PlaygroundResponse> {
  const hit = cache.get(code);
  if (hit) return hit;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(PLAYGROUND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'stable', mode: 'debug', edition: '2021', crateType: 'bin', tests: false, code, backtrace: false }),
      signal: controller.signal,
    });
    if (res.status === 429) throw new RunnerBusy();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as PlaygroundResponse;
    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
    cache.set(code, body);
    return body;
  } finally {
    clearTimeout(timer);
  }
}

class RunnerBusy extends Error {}

// rustc's own progress lines, which aren't the student's concern.
const CARGO_NOISE = /^\s*(Compiling|Finished|Running|warning: unused manifest key)\b.*$/gm;

/** Strips cargo's progress lines; keeps rustc's diagnostics. */
export function cleanStderr(stderr: string): string {
  return stderr.replace(CARGO_NOISE, '').replace(/\n{3,}/g, '\n\n').trim();
}

// The errors beginners actually hit, in Korean. Keyed by rustc's error code.
const ERROR_HINTS: Record<string, string> = {
  E0382: '이미 다른 변수로 "이동(move)"된 값을 다시 썼어요. 값을 복사하려면 .clone()을, 빌려 쓰려면 &를 붙여 보세요.',
  E0499: '같은 값을 동시에 두 번 &mut로 빌렸어요. 가변 참조는 한 번에 하나만 있을 수 있어요.',
  E0502: '불변 참조(&)로 빌려 둔 동안 같은 값을 가변(&mut)으로 바꾸려 했어요. 빌린 값의 사용이 끝난 뒤에 바꿔 보세요.',
  E0384: 'let으로 만든 변수는 기본적으로 바꿀 수 없어요. 값을 바꾸려면 let mut로 선언하세요.',
  E0308: '타입이 맞지 않아요. 예상한 타입(expected)과 실제 타입(found)을 확인해 보세요.',
  E0425: '그런 이름의 변수나 함수가 없어요. 철자와 선언 위치(스코프)를 확인해 보세요.',
  E0599: '그 타입에는 그런 메서드가 없어요. 메서드 이름이나 값의 타입을 확인해 보세요.',
  E0106: '참조를 돌려주는 함수에는 수명(lifetime) 표시가 필요할 수 있어요. 값을 그대로(String 등) 돌려주는 방법도 있어요.',
  E0596: '불변 변수를 &mut로 빌리려 했어요. 변수를 let mut로 선언하세요.',
  E0277: '이 타입은 그 기능(트레이트)을 구현하지 않았어요. 예: {}로 출력하려면 Display, {:?}로 출력하려면 Debug가 필요해요.',
  E0369: '이 타입끼리는 그 연산자를 쓸 수 없어요. 타입을 맞추거나 변환해 보세요.',
  E0432: 'use로 가져오려는 경로를 찾을 수 없어요. 철자와 경로를 확인하세요.',
  E0061: '함수에 넘긴 인자의 개수가 정의와 달라요.',
  E0004: 'match가 모든 경우를 다루지 않았어요. 빠진 경우를 추가하거나 _ => 를 넣으세요.',
};

/** A short Korean explanation for the first rustc error code in stderr, if we know it. */
export function explainRustError(stderr: string): string | null {
  const code = stderr.match(/error\[(E\d{4})\]/)?.[1];
  if (code && ERROR_HINTS[code]) return `${code}: ${ERROR_HINTS[code]}`;
  if (/panicked at/.test(stderr)) {
    if (/index out of bounds/.test(stderr)) return '실행 중 멈췄어요(panic): 벡터나 배열의 범위를 벗어난 인덱스를 썼어요.';
    if (/unwrap\(\)` on (a|an) `(None|Err)/.test(stderr)) return '실행 중 멈췄어요(panic): None이나 Err에 .unwrap()을 썼어요. match나 if let으로 먼저 확인해 보세요.';
    if (/attempt to (add|subtract|multiply) with overflow/.test(stderr)) return '실행 중 멈췄어요(panic): 정수 범위를 넘었어요(오버플로). 더 큰 타입(i64 등)을 써 보세요.';
    if (/divide by zero/.test(stderr)) return '실행 중 멈췄어요(panic): 0으로 나눴어요.';
    return '실행 중 멈췄어요(panic). 아래 메시지에서 원인을 확인해 보세요.';
  }
  return null;
}

/**
 * Same contract as the other runners: stdout, an error for the console, and
 * for stdout_match problems a single PASS/FAIL test result.
 */
export async function runRust(
  code: string,
  testCases?: { input: string; expected: string }[],
  testRunnerCode?: string
): Promise<RunResponse> {
  let res: PlaygroundResponse;
  try {
    res = await execute(code);
  } catch (err) {
    const busy = err instanceof RunnerBusy;
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    return {
      success: false,
      stdout: '',
      error: busy
        ? 'Rust 실행 서버가 바빠요(요청이 너무 많아요). 10초쯤 뒤에 다시 실행해 주세요.'
        : aborted
          ? 'Rust 실행 서버가 응답하지 않아요. 잠시 후 다시 실행해 주세요.'
          : 'Rust 실행 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요.',
    };
  }

  const stdout = res.stdout ?? '';
  if (!res.success) {
    const stderr = cleanStderr(res.stderr ?? '');
    const hint = explainRustError(stderr);
    // The hint goes last: the console scrolls to the bottom, so that's what's on screen.
    return { success: false, stdout, error: (stderr || res.exitDetail || '실행에 실패했어요.') + (hint ? `\n\n💡 ${hint}` : '') };
  }

  if (testRunnerCode === 'stdout_match') {
    const expected = testCases?.[0] ? String(testCases[0].expected) : '';
    const passed = stdoutMatches(stdout, expected);
    return {
      success: passed,
      stdout,
      testResults: [{ input: '전체 코드 출력', expected: cleanOutput(expected), actual: cleanOutput(stdout), passed }],
    };
  }
  return { success: true, stdout };
}
