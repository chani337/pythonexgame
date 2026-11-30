// Builds the Rust problem set from rust/problems.md:
//   src/data/rustProblems.ts   problems + required keywords (main bundle)
//   src/data/rustSolutions.ts  reference solutions + explanations (lazy, like solutionCode.ts)
//
//   npm run build:rust            regenerate
//   npm run build:rust -- --check fail if the generated files are stale
//
// The format is described at the top of rust/problems.md.
// npm run verify:rust runs every solution on the Rust Playground.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, 'rust/problems.md');
const outProblems = path.join(root, 'src/data/rustProblems.ts');
const outSolutions = path.join(root, 'src/data/rustSolutions.ts');
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

export function parseRust() {
  const md = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  for (const section of md.split(/^## /m).slice(1)) {
    const head = section.slice(0, section.indexOf('\n'));
    const [id, difficulty, type, category] = head.split('|').map((x) => x.trim());
    const where = `rust/problems.md ${id}`;
    if (!['basic', 'intermediate', 'advanced', 'expert'].includes(difficulty)) throw new Error(`${where}: 난이도 ${difficulty}`);
    if (!['coding', 'quiz', 'fill'].includes(type)) throw new Error(`${where}: 유형 ${type}`);
    const body = section.slice(section.indexOf('\n') + 1);
    const title = body.match(/^### (.+)$/m)?.[1]?.trim();
    if (!title) throw new Error(`${where}: ### 제목이 없어요`);
    const block = (name) => body.match(new RegExp('```' + name + '\\n([\\s\\S]*?)```'))?.[1];
    const explanation = (body.match(/^> (.+)$/m) ?? [])[1];
    if (!explanation) throw new Error(`${where}: > 해설이 없어요`);
    // The prose between the title and the first list/code/answer line.
    const afterTitle = body.slice(body.indexOf('\n', body.indexOf('### ')) + 1);
    const lines = afterTitle.split('\n');
    const descLines = [];
    for (const l of lines) {
      if (/^(- |\* |= |> |keywords:|```)/.test(l)) break;
      descLines.push(l);
    }
    const description = descLines.join('\n').trim();
    if (!description) throw new Error(`${where}: 설명이 없어요`);
    const constraints = [...afterTitle.matchAll(/^- (.+)$/gm)].map((m) => m[1]);
    const keywords = (afterTitle.match(/^keywords: (.+)$/m)?.[1] ?? '').split(',').map((k) => k.trim()).filter(Boolean);
    const p = { id, difficulty, type, category, title, description, explanation };
    if (type === 'coding') {
      p.starter = block('rust starter');
      p.solution = block('rust solution');
      p.output = block('output')?.replace(/\n$/, '');
      if (!p.starter || !p.solution || p.output === undefined) throw new Error(`${where}: starter/solution/output 블록이 필요해요`);
      p.constraints = constraints;
      p.keywords = keywords;
    } else if (type === 'quiz') {
      const options = [];
      let correct = -1;
      for (const l of afterTitle.split('\n')) {
        if (l.startsWith('* ')) { correct = options.length; options.push(l.slice(2)); }
        else if (l.startsWith('- ')) options.push(l.slice(2));
      }
      if (correct < 0 || options.length < 2) throw new Error(`${where}: 보기(* 정답, - 오답)가 필요해요`);
      p.options = options;
      p.correct = correct;
    } else {
      const answer = afterTitle.match(/^= (.+)$/m)?.[1]?.trim();
      if (!answer) throw new Error(`${where}: = 정답이 필요해요`);
      if (!description.includes('_____')) throw new Error(`${where}: 질문에 빈칸(_____)이 없어요`);
      p.answer = answer;
    }
    out.push(p);
  }
  const ids = out.map((p) => p.id);
  const dup = ids.find((x, i) => ids.indexOf(x) !== i);
  if (dup) throw new Error(`rust/problems.md: ${dup} 가 두 번 나와요`);
  return out;
}

function toProblem(p, n) {
  const base = { id: p.id, title: `Rust ${n}. ${p.title}`, category: p.category, difficulty: p.difficulty, type: p.type, language: 'rust' };
  if (p.type === 'coding') {
    return {
      ...base,
      description: p.description,
      constraints: p.constraints,
      examples: [{ input: '코드 출력 예시', output: p.output }],
      initialCode: p.starter,
      testCases: [{ input: '코드 실행', expected: b64(p.output) }],
      testRunnerCode: 'stdout_match',
    };
  }
  if (p.type === 'quiz') {
    return {
      ...base,
      description: p.description,
      constraints: ['보기 중 정답 하나를 선택하세요.'],
      examples: [{ input: '보기 중 선택', output: '선택 즉시 정답/오답 확인' }],
      quizQuestion: p.description,
      quizOptions: p.options,
      correctAnswerIndex: b64(String(p.correct)),
    };
  }
  return {
    ...base,
    description: '빈칸에 들어갈 정확한 키워드를 입력하세요.',
    constraints: ['대소문자를 정확히 입력하세요.'],
    examples: [{ input: '빈칸 입력', output: '입력 즉시 정답/오답 확인' }],
    fillQuestion: p.description,
    correctAnswerText: b64(p.answer),
    placeholderText: '정답 입력...',
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const parsed = parseRust();
  const problems = parsed.map((p, i) => toProblem(p, i + 1));
  const keywords = Object.fromEntries(parsed.filter((p) => p.keywords?.length).map((p) => [p.id, p.keywords]));
  const solutions = Object.fromEntries(parsed.filter((p) => p.solution).map((p) => [p.id, p.solution]));
  const explanations = Object.fromEntries(parsed.map((p) => [p.id, p.explanation]));
  const header = '// GENERATED by scripts/build-rust.mjs from rust/problems.md -- do not edit by hand.\n// Edit the Markdown, then: npm run build:rust\n';
  const problemsText = `${header}import type { Problem } from './problems';

export const rustProblems: Problem[] = ${JSON.stringify(problems, null, 2)};

export const rustRequiredKeywords: Record<string, string[]> = ${JSON.stringify(keywords, null, 2)};
`;
  const solutionsText = `${header}export const rustSolutionCode: Record<string, string> = ${JSON.stringify(solutions, null, 2)};

export const rustExplanations: Record<string, string> = ${JSON.stringify(explanations, null, 2)};
`;
  const summary = `문제 ${problems.length}개 (코딩 ${parsed.filter((p) => p.type === 'coding').length}, 퀴즈 ${parsed.filter((p) => p.type === 'quiz').length}, 빈칸 ${parsed.filter((p) => p.type === 'fill').length})`;
  if (process.argv.includes('--check')) {
    const stale = [[outProblems, problemsText], [outSolutions, solutionsText]].filter(([f, t]) => !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== t);
    if (stale.length) {
      console.error('src/data/rustProblems.ts / rustSolutions.ts 가 rust/problems.md 와 달라요. npm run build:rust 로 갱신하세요.');
      process.exit(1);
    }
    console.log(`Rust 문제 데이터 최신 상태 — ${summary}`);
  } else {
    fs.writeFileSync(outProblems, problemsText);
    fs.writeFileSync(outSolutions, solutionsText);
    console.log(`src/data/rustProblems.ts, rustSolutions.ts — ${summary}`);
  }
}
