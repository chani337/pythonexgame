import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { problems } from '../src/data/problems';
import { solutionCode } from '../src/data/solutionCode';
import { solutionExplanations } from '../src/data/solutionExplanations';
import { decodeAnswer } from '../src/utils/answerObfuscation';
import { cleanStderr, explainRustError } from '../src/lib/rustPlayground';

const rust = problems.filter((p) => p.language === 'rust');

describe('Rust 문제', () => {
  it('src/data/rustProblems.ts 가 rust/problems.md 와 같다 (npm run build:rust)', () => {
    expect(() => execFileSync('node', ['scripts/build-rust.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  it('40문제 이상, 네 난이도가 모두 있다', () => {
    expect(rust.length).toBeGreaterThanOrEqual(40);
    expect(new Set(rust.map((p) => p.difficulty))).toEqual(new Set(['basic', 'intermediate', 'advanced', 'expert']));
  });

  it('코딩 문제는 모범 답안·해설·기대 출력이 있고, 시작 코드와 답안이 다르다', () => {
    for (const p of rust.filter((x) => x.type === 'coding')) {
      expect(solutionCode[p.id], p.id).toBeTruthy();
      expect(solutionExplanations[p.id], p.id).toBeTruthy();
      expect(p.testRunnerCode).toBe('stdout_match');
      expect(decodeAnswer(p.testCases![0].expected).length, p.id).toBeGreaterThan(0);
      expect(p.initialCode!.trim()).not.toBe(solutionCode[p.id].trim());
    }
  });

  it('컴파일러 메시지를 정리하고 흔한 오류를 한국어로 풀어 준다', () => {
    const stderr = '   Compiling playground v0.0.1 (/playground)\nerror[E0382]: borrow of moved value: `s1`\n --> src/main.rs:4:20\n';
    expect(cleanStderr(stderr)).not.toMatch(/Compiling/);
    expect(explainRustError(stderr)).toMatch(/이동/);
    expect(explainRustError("thread 'main' panicked at src/main.rs:3:5:\nindex out of bounds: the len is 3 but the index is 10")).toMatch(/범위/);
    expect(explainRustError('error: something new')).toBeNull();
  });
});
