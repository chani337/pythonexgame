import { describe, expect, it } from 'vitest';
import { problems, needsPythonRuntime } from '../src/data/problems';

describe('Pyodide를 불러올 문제', () => {
  it('Python·알고리즘 코딩 문제만 해당한다', () => {
    expect(needsPythonRuntime({ language: 'python', type: 'coding' })).toBe(true);
    expect(needsPythonRuntime({ language: undefined, type: 'coding' })).toBe(true);
    expect(needsPythonRuntime({ language: 'algorithm', type: 'coding' })).toBe(true);
    expect(needsPythonRuntime({ language: 'python', type: 'quiz' })).toBe(false);
    expect(needsPythonRuntime({ language: 'python', type: 'fill' })).toBe(false);
    for (const language of ['sql', 'java', 'c', 'js', 'html', 'css', 'rust'] as const) {
      expect(needsPythonRuntime({ language, type: 'coding' })).toBe(false);
    }
  });

  // ProblemWorkspace sends every coding problem that isn't JS/SQL/Rust/web to
  // the Python runner. A Java or C coding problem would land there with no
  // runtime loaded, so the data must not contain one.
  it('Python 런타임으로 실행되는 코딩 문제는 모두 Pyodide를 불러온다', () => {
    const runsOnPython = problems.filter(
      (p) => p.type === 'coding' && !['js', 'sql', 'rust', 'html', 'css'].includes(p.language || 'python')
    );
    expect(runsOnPython.length).toBeGreaterThan(0);
    expect(runsOnPython.filter((p) => !needsPythonRuntime(p)).map((p) => p.id)).toEqual([]);
  });

  it('SQL·Java·C·Rust 문제는 Pyodide를 불러오지 않는다', () => {
    const others = problems.filter((p) => ['sql', 'java', 'c', 'rust'].includes(p.language || 'python'));
    expect(others.length).toBeGreaterThan(0);
    expect(others.filter(needsPythonRuntime).map((p) => p.id)).toEqual([]);
  });
});
