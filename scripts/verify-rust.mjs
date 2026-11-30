// Runs every Rust problem's reference solution on the Rust Playground (the
// same service the app uses) and checks it prints the declared output -- and
// that the starter code does NOT already pass. Needs network.
//
//   npm run verify:rust            all
//   npm run verify:rust -- own     only ids containing "own"
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseRust } from './build-rust.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const tmp = await mkdtemp(join(ROOT, 'node_modules', '.vrust-'));
const outfile = join(tmp, 'pg.mjs');
await build({ entryPoints: [join(ROOT, 'src/lib/rustPlayground.ts')], outfile, format: 'esm', platform: 'node', bundle: true, logLevel: 'silent' });
const { runRust } = await import(pathToFileURL(outfile).href);
await rm(tmp, { recursive: true, force: true });

const filter = process.argv[2] ?? '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
let n = 0;
for (const p of parseRust().filter((x) => x.type === 'coding' && x.id.includes(filter))) {
  const cases = [{ input: '코드 실행', expected: p.output }];
  const sol = await runRust(p.solution, cases, 'stdout_match');
  await sleep(600);
  const start = await runRust(p.starter, cases, 'stdout_match');
  await sleep(600);
  n++;
  const problems = [];
  if (!sol.success) problems.push(`모범 답안 실패: ${sol.error ?? `출력 ${JSON.stringify(sol.stdout)}`}`);
  if (start.success) problems.push('시작 코드가 이미 통과함');
  if (problems.length) {
    fails++;
    console.log(`✗ ${p.id}: ${problems.join(' / ')}`);
  } else {
    console.log(`✓ ${p.id}`);
  }
}
console.log(fails ? `${n}개 중 ${fails}개 실패` : `Rust 코딩 문제 ${n}개 모두 통과`);
process.exit(fails ? 1 : 0);
