// Runs 「한 줄씩 보기」 (src/lib/pythonTracer.ts) in a real Pyodide.
//
//   1. Every Python/algorithm reference solution without NumPy & co. must give
//      the same answer traced as the stored expected value -- a viewer that
//      changes what the code does would teach the wrong thing.
//   2. Specific behaviours: calls, exceptions, generators, limits.
//
//   npm run fetch:pyodide && npm run verify:tracer
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const pyDir = join(ROOT, 'public', 'pyodide');
try {
  await access(join(pyDir, 'pyodide.mjs'));
} catch {
  console.log('public/pyodide/ 가 없습니다. npm run fetch:pyodide 를 먼저 실행하세요.');
  process.exit(0);
}

async function load(rel) {
  const dir = await mkdtemp(join(tmpdir(), 'pyquests-tracer-'));
  const outfile = join(dir, 'mod.mjs');
  await build({ entryPoints: [join(ROOT, rel)], outfile, format: 'esm', platform: 'node', bundle: true, logLevel: 'silent' });
  const mod = await import('file://' + outfile);
  await rm(dir, { recursive: true, force: true });
  return mod;
}
const { problems } = await load('src/data/problems.ts');
const { solutionCode } = await load('src/data/solutionCode.ts');
const { decodeAnswer } = await load('src/utils/answerObfuscation.ts');
const { stdoutMatches, valueMatches } = await load('src/utils/grading.ts');
const { PY_RUNTIME_SETUP, writeDatasets } = await load('src/lib/pythonRuntime.ts');
const { PY_TRACER, TRACE_MAX_STEPS, usesUntraceableLibrary } = await load('src/lib/pythonTracer.ts');

// Node shims for the browser build of pyodide.asm.js (see verify-pyodide-core).
globalThis.require = createRequire(import.meta.url);
globalThis.__dirname = pyDir;
globalThis.__filename = join(pyDir, 'pyodide.asm.js');
const { loadPyodide } = await import('file://' + join(pyDir, 'pyodide.mjs'));
const py = await loadPyodide({ indexURL: pyDir + '/' });
py.runPython(PY_RUNTIME_SETUP);
writeDatasets(py);
py.runPython(PY_TRACER);
const tracer = py.globals.get('_pq_trace');
// A short limit for the endless-loop cases; correct answers get plenty.
const trace = (code, call, { steps = TRACE_MAX_STEPS, seconds = 20 } = {}) => JSON.parse(tracer(code, call, steps, seconds));

let failed = 0;
const check = (name, pass, detail = '') => {
  if (!pass) failed++;
  console.log(`${pass ? '✓' : '✗'} ${name}${pass || !detail ? '' : ' — ' + detail}`);
};

// ── 1. Reference solutions ───────────────────────────────────────────────
let compared = 0;
let cut = 0;
let slowest = { ms: 0 };
for (const p of problems) {
  if (p.type !== 'coding' || !['python', 'algorithm'].includes(p.language ?? 'python')) continue;
  const code = solutionCode[p.id];
  if (!code || usesUntraceableLibrary(code) || p.testRunnerCode === 'figure_check') continue;
  const byOutput = p.testRunnerCode === 'stdout_match';
  for (const tc of byOutput ? p.testCases.slice(0, 1) : p.testCases) {
    const t0 = performance.now();
    const res = trace(code, byOutput ? undefined : tc.input);
    const ms = performance.now() - t0;
    if (ms > slowest.ms) slowest = { ms, id: p.id };
    if (res.stopped) { cut++; continue; }
    compared++;
    const expected = decodeAnswer(tc.expected);
    const ok = !res.error && res.steps.length > 0 &&
      (byOutput ? stdoutMatches(res.output.trim(), expected) : valueMatches(res.result.trim(), expected.trim()));
    if (!ok) check(`${p.id} ${tc.input}`, false, res.error ?? `기대 ${expected} / 실제 ${byOutput ? res.output : res.result} (단계 ${res.steps.length})`);
  }
}
check(`정답 코드 ${compared}건이 추적해도 같은 답 (단계 초과로 비교 제외 ${cut}건, 가장 느린 기록 ${slowest.id} ${Math.round(slowest.ms)}ms)`, compared > 300 && failed === 0);

// ── 2. Behaviours ────────────────────────────────────────────────────────
const vars = (step, frame = -1) => Object.fromEntries(step.frames.at(frame).vars);
const events = (r) => r.steps.map((s) => `${s.event}:${s.line}`).join(' ');

let r = trace('total = 0\nfor i in range(2):\n    total += i\nprint(total)');
check('반복문의 줄 순서', events(r) === 'line:1 line:2 line:3 line:2 line:3 line:2 line:4 end:4', events(r));
check('줄을 실행하기 전 상태를 기록', !('total' in vars(r.steps[0])) && vars(r.steps[1]).total === '0' && vars(r.steps.at(-1)).total === '1');
check('출력이 나온 시점을 기록', r.steps.at(-2).outputLength === 0 && r.steps.at(-1).outputLength === 2);

r = trace('def f(n):\n    if n == 0:\n        return 1\n    return n * f(n - 1)\nprint("파일")', 'f(3)');
check('함수 호출만 기록하고 결과를 돌려줌', r.result === '6' && r.steps[0].line === 2 && r.output === '파일\n', JSON.stringify(r.steps[0]));
check('재귀 호출마다 별도 프레임', Math.max(...r.steps.map((s) => s.frames.length)) === 4 && new Set(r.steps.flatMap((s) => s.frames.map((f) => f.id))).size === 4);
check('반환값', r.steps.filter((s) => s.event === 'return').map((s) => s.value).join() === '1,1,2,6');

r = trace('def f(xs):\n    return xs[5]\ndef g():\n    return f([1])\ng()');
check('예외는 난 곳에서 한 번만', r.steps.filter((s) => s.event === 'exception').length === 1 && r.steps.at(-1).event === 'exception' && r.steps.at(-1).line === 2, events(r));
check('오류 메시지에 줄 번호와 종류', r.error.startsWith('2번째 줄') && /^IndexError:/m.test(r.error), r.error);
r = trace('try:\n    int("a")\nexcept ValueError as e:\n    print("잡음")\nprint("끝")');
check('잡은 예외 뒤에도 계속 기록', !r.error && r.output === '잡음\n끝\n' && r.steps.at(-1).event === 'end', events(r));
r = trace('print("a"');
check('문법 오류', r.steps.length === 0 && /^SyntaxError:/m.test(r.error) && r.error.startsWith('1번째 줄'), r.error);

r = trace('def g():\n    yield 1\n    yield 2\nprint(list(g()))');
check('제너레이터 yield', r.steps.filter((s) => s.event === 'yield').map((s) => s.value).join() === '1,2' && r.output === '[1, 2]\n', events(r));
r = trace('xs = [n * n for n in range(20)]\nprint(sum(xs))');
check('컴프리헨션이 항목마다 단계를 만들지 않음', r.steps.length <= 4, events(r));

r = trace('def sq(n):\n    return n * n\nxs = [\n    sq(n)\n    for n in range(3)\n]\nprint(xs)');
check('컴프리헨션 안의 함수 호출은 기록', r.output === '[0, 1, 4]\n' && r.steps.filter((s) => s.event === 'return').length === 3, events(r));

// Reading frame.f_locals can write back into a running frame (CPython 3.12),
// so tricky scoping must print exactly what an untraced run prints.
const plain = (code) => {
  py.globals.set('_src', code);
  return py.runPython(`
import io, contextlib
_o = io.StringIO()
with contextlib.redirect_stdout(_o), contextlib.redirect_stderr(_o):
    try:
        exec(_src, {'__name__': '__main__'})
    except Exception as e:
        print(type(e).__name__)
_o.getvalue()`);
};
for (const [name, code] of [
  ['컴프리헨션 변수가 밖으로 새지 않음', 'print([x for x in range(3)])\nprint(x)'],
  ['같은 이름의 전역 변수 유지', 'x = 5\nprint([x for x in range(3)])\nprint(x)'],
  ['같은 이름의 지역 변수 유지', 'def f(x):\n    ys = [x for x in range(3)]\n    return x, ys\nprint(f(9))'],
  ['할당 전 지역 변수 오류 유지', 'def f():\n    ys = [x for x in range(3)]\n    print(ys)\n    print(x)\n    x = 1\nf()'],
  ['호출 결과를 같은 변수에 저장', 'def g(n):\n    n += 1\n    return n\ndef f(x):\n    for i in range(4):\n        x = g(x) + g(x)\n    return x\nprint(f(1))'],
  ['컴프리헨션 안에서 호출하며 바깥 변수 갱신', 'def g(n):\n    return n + 1\ndef f():\n    t = 0\n    ys = [(t := g(t) + x) for x in range(5)]\n    return t, ys\nprint(f())'],
  ['여러 줄 컴프리헨션', 'def g(n):\n    return n + 1\ndef f(n):\n    n = [\n        g(n) + g(k)\n        for k in range(3)\n        if g(k) > 1\n    ]\n    return n\nprint(f(3))'],
  ['전역 컴프리헨션에서 함수 호출', 'def g(n):\n    return n + 1\nn = 7\nprint([\n    g(n) * g(m)\n    for n in range(3)\n    for m in range(2)\n])\nprint(n, {k: g(k) for k in range(2)}, {\n    g(k)\n    for k in range(2)\n})'],
  ['클래스 본문 컴프리헨션에서 함수 호출', 'def g(n):\n    return n + 1\nclass A:\n    n = 4\n    k = [\n        g(n)\n        for n in range(3)\n    ]\nprint(A.k, A.n)'],
  ['nonlocal 클로저', 'def outer():\n    n = 0\n    def inc():\n        nonlocal n\n        n += 1\n        return n\n    a = inc(); b = inc() + n\n    return n, a, b\nprint(outer())'],
  ['del 과 global', 'c = 0\ndef f():\n    global c\n    c += 1\n    a = 1\n    del a\n    try:\n        a\n    except NameError as e:\n        print(type(e).__name__)\nf(); f()\nprint(c)'],
  ['제너레이터와 재귀', 'def w(t):\n    if t:\n        yield from w(t[1])\n        yield t[0]\n        yield from w(t[2])\nprint(list(w((2, (1, None, None), (3, None, None)))))\ng = (i * i for i in range(3))\nprint(next(g), sum(g))'],
  ['finally 와 다시 던진 예외', 'def f():\n    for i in range(3):\n        try:\n            if i == 1:\n                continue\n            print(i)\n        finally:\n            print("f", i)\n    raise KeyError("k")\ntry:\n    f()\nexcept KeyError as e:\n    print(e)'],
  ['dataclass 와 클래스 변수', 'from dataclasses import dataclass, field\n@dataclass\nclass A:\n    n: int = 1\n    xs: list = field(default_factory=list)\n    k = [i for i in range(3)]\na = A()\na.xs.append(2)\nprint(a, A.k)'],
]) {
  const got = trace(code);
  const out = got.output + (got.error ? got.error.match(/^(\w+Error)/m)[1] + '\n' : '');
  check(`일반 실행과 같음: ${name}`, out === plain(code), `추적 ${JSON.stringify(out)} / 일반 ${JSON.stringify(plain(code))}`);
}

r = trace('class Dog:\n    def __init__(self, name):\n        self.name = name\n        self.age = 3\n    def __repr__(self):\n        print("부작용")\n        return "x"\nd = Dog("바둑이")\n');
check('객체는 속성으로 보여 주고 __repr__ 을 부르지 않음', vars(r.steps.at(-1)).d === "Dog(name='바둑이', age=3)" && r.output === '', JSON.stringify(vars(r.steps.at(-1))));
r = trace([
  'from collections import deque, Counter, defaultdict, namedtuple', 'import math',
  'a = [1]; a.append(a)', 'q = deque([1, 2])', 'c = Counter("aab")', 'd = defaultdict(list); d["k"].append(1)',
  'P = namedtuple("P", "x y"); p = P(1, 2)', 'big = 10 ** 9000', 'text = "가" * 5000', 'xs = list(range(10000))',
  't = (1,)', 's = set()', 'z = zip(a, a)', 'inf = math.inf', 'key = lambda x: x', 'grid = [[0] * 5 for _ in range(5)]', 'pass'].join('\n'));
const v = vars(r.steps.at(-1));
check('여러 자료형', !r.error && v.q === 'deque([1, 2])' && v.c === "Counter({'a': 2, 'b': 1})" && v.d === "defaultdict({'k': [1]})" && v.p === 'P(x=1, y=2)' && v.t === '(1,)' && v.s === 'set()' && v.z === '<zip>' && v.inf === 'inf' && v.key === '함수 <lambda>' && !('math' in v) && !('deque' in v) && v.grid.split('0').length === 26, r.error ?? JSON.stringify(v));
check('큰 값은 짧게', v.big.includes('자리 정수') && v.text.length < 320 && v.xs.endsWith('총 10000개]') && v.a.length < 320, JSON.stringify(v).slice(0, 300));

r = trace('i = 0\nwhile True:\n    i += 1', undefined, { steps: 100 });
check('단계 상한에서 멈춤', r.stopped === 'steps' && r.steps.length === 100);
for (const [name, code] of [
  ['while True: pass', 'while True:\n    pass'],
  ['모두 삼키는 except', 'while True:\n    try:\n        pass\n    except:\n        pass'],
  ['기록하지 않는 구간', 'while True:\n    pass\ndef f():\n    pass'],
]) {
  const t0 = performance.now();
  r = trace(code, name.startsWith('기록') ? 'f()' : undefined, { seconds: 1 });
  check(`끝나지 않는 코드에서 멈춤: ${name}`, (r.stopped === 'time' || r.stopped === 'steps') && performance.now() - t0 < 4000, r.stopped);
}
r = trace('def f(n):\n    return f(n + 1)\nf(0)', undefined, { steps: 400 });
check('깊은 재귀는 프레임을 줄여서 기록', r.stopped === 'steps' && r.steps.at(-1).frames.length === 7 && r.steps.at(-1).hiddenFrames > 300);
r = trace('import sys\nx = 1\nsys.exit()');
check('exit() 는 오류가 아님', !r.error && !r.stopped);
py.setStdout({ batched: (s) => { r = s; } });
py.runPython('print("복구")');
check('추적 뒤 일반 실행의 출력이 정상', r === '복구');

console.log(failed ? `\n${failed}건 실패` : '\n전부 통과');
process.exit(failed ? 1 : 0);
