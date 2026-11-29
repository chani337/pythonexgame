// Runs every "다른 풀이" (alt/*.md) through its problem's grader, the same
// comparison the app uses, so a shown alternative can't be wrong.
//
//   npm run verify:alt            all
//   npm run verify:alt -- algo_   only problem ids containing "algo_"
//
// Python / algorithm: python3 (the app runs Pyodide); stdout_match problems
// compare printed output, function problems go through the stored harness.
// JS: node, printed output. SQL: sql.js with the problem's dataset, the same
// formatting and translation as useSqlRunner.
// Also warns when an alternative skips a keyword the problem requires.
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import fs from 'node:fs';
import os from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseAlt } from './build-alt.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const filter = process.argv[2] ?? '';
const tmpBuild = await mkdtemp(join(ROOT, 'node_modules', '.valt-'));
async function load(rel, name) {
  const outfile = join(tmpBuild, name + '.mjs');
  await build({ entryPoints: [join(ROOT, rel)], outfile, format: 'esm', platform: 'node', bundle: true, logLevel: 'silent', external: ['react'] });
  return import(pathToFileURL(outfile).href);
}
const { problems } = await load('src/data/problems.ts', 'problems');
const { solutionCode } = await load('src/data/solutionCode.ts', 'solutions');
const { decodeAnswer } = await load('src/utils/answerObfuscation.ts', 'obf');
const { stdoutMatches, valueMatches, sqlOutputMatches, sqlOrderMatters } = await load('src/utils/grading.ts', 'grading');
const { requiredKeywords } = await load('src/data/requiredKeywords.ts', 'kw');
const { checkKeywords } = await load('src/utils/checkKeywords.ts', 'ck');
const { translateOracleSqlToSqlite } = await load('src/utils/oracleToSqlite.ts', 'oracle');
const { buildSeedSql, DEFAULT_SQL_DATASET, SQL_DATASETS } = await load('src/data/sqlSeed.ts', 'seed');
const { PY_DATASETS } = await load('src/data/pyDatasets.ts', 'pyds');
await rm(tmpBuild, { recursive: true, force: true });

const initSqlJs = (await import('sql.js')).default;
const SQL = await initSqlJs({ locateFile: () => join(ROOT, 'node_modules/sql.js/dist/sql-wasm.wasm') });
const work = fs.mkdtempSync(join(os.tmpdir(), 'alt-'));
const byId = new Map(problems.map((p) => [p.id, p]));
// Every CSV the browser puts in Pyodide's working directory.
fs.mkdirSync(join(work, 'data'), { recursive: true });
for (const d of PY_DATASETS) fs.writeFileSync(join(work, d.path), d.csv);

function runPython(code, p) {
  let script = code;
  if (p.testRunnerCode !== 'stdout_match') {
    script += `\ntest_cases = ${JSON.stringify(p.testCases.map((t) => t.input))}\n${p.testRunnerCode}\n`;
  }
  fs.writeFileSync(join(work, 'main.py'), script);
  // No -I: NumPy and Pandas usually live in the user site-packages.
  const r = spawnSync('python3', ['main.py'], { cwd: work, encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return { ok: false, why: (r.stderr || 'timeout').trim().split('\n').slice(-2).join(' / ') };
  const stdout = r.stdout;
  if (p.testRunnerCode === 'stdout_match') {
    const expected = decodeAnswer(p.testCases[0].expected);
    return stdoutMatches(stdout.trim(), expected) ? { ok: true } : { ok: false, why: `출력 ${JSON.stringify(stdout.trim().slice(0, 120))} ≠ ${JSON.stringify(expected.slice(0, 120))}` };
  }
  const i = stdout.indexOf('###TEST_OUT###');
  if (i < 0) return { ok: false, why: '테스트 결과가 없음' };
  const actual = JSON.parse(stdout.slice(i + 14).trim());
  for (const [k, t] of p.testCases.entries()) {
    const exp = decodeAnswer(t.expected).trim();
    if (!valueMatches(String(actual[k] ?? '').trim(), exp)) return { ok: false, why: `${t.input} → ${actual[k]} (기대 ${exp})` };
  }
  return { ok: true };
}

function runJs(code, p) {
  // console.log formatted like useJsRunner's worker (JSON for arrays and
  // objects, args joined by a space), and run as a module so top-level
  // await works there too.
  const prelude = `const __s = (a) => typeof a === 'string' ? a : a === undefined ? 'undefined' : a === null ? 'null' : a instanceof Error ? a.message : (() => { try { return JSON.stringify(a); } catch { return String(a); } })();
console.log = (...args) => process.stdout.write(args.map(__s).join(' ') + '\\n');
`;
  fs.writeFileSync(join(work, 'main.mjs'), prelude + code);
  const r = spawnSync('node', ['main.mjs'], { cwd: work, encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return { ok: false, why: (r.stderr || 'timeout').trim().split('\n').slice(0, 2).join(' / ') };
  const expected = decodeAnswer(p.testCases[0].expected);
  return stdoutMatches(r.stdout.trim(), expected) ? { ok: true } : { ok: false, why: `출력 ${JSON.stringify(r.stdout.trim().slice(0, 120))} ≠ ${JSON.stringify(expected.slice(0, 120))}` };
}

// Mirrors useSqlRunner (see scripts/verify-sql-runner.mjs).
function columnTypes(db, sql, columns) {
  const body = sql.trim().replace(/;\s*$/, '');
  if (!body) return null;
  const sel = columns.map((c, i) => `typeof("${c.replace(/"/g, '""')}") AS t${i}`).join(', ');
  try {
    return db.exec(`SELECT ${sel} FROM (${body}) LIMIT 1`)[0]?.values?.[0]?.map(String) ?? null;
  } catch {
    return null;
  }
}
function formatValue(v, type) {
  if (v === null) return 'NULL';
  if (type === 'real' && typeof v === 'number' && Number.isInteger(v)) return v.toFixed(1);
  return String(v);
}
function runSql(code, p) {
  const db = new SQL.Database();
  try {
    db.run(buildSeedSql(SQL_DATASETS[p.sqlDataset ?? DEFAULT_SQL_DATASET.id] ?? DEFAULT_SQL_DATASET));
    const translated = translateOracleSqlToSqlite(code);
    let raw = db.exec(translated);
    let typeSql = translated;
    if (p.sqlCheck) {
      raw = db.exec(p.sqlCheck);
      typeSql = p.sqlCheck;
    }
    const lines = [];
    for (const r of raw) {
      const types = columnTypes(db, typeSql, r.columns);
      lines.push(r.columns.join(' | '), '-'.repeat(40));
      for (const row of r.values) lines.push(row.map((v, i) => formatValue(v, types?.[i])).join(' | '));
    }
    const actual = raw.length ? lines.join('\n') : 'SQL 쿼리가 성공적으로 실행되었습니다.';
    const expected = decodeAnswer(p.testCases[0].expected).replace(/\r\n/g, '\n').trim();
    // Row order counts when the reference solution sorts -- the alternative must sort the same way.
    const ok = sqlOutputMatches(actual, expected, !p.sqlCheck && !sqlOrderMatters(solutionCode[p.id]));
    return ok ? { ok: true } : { ok: false, why: `\n      실제 ${JSON.stringify(actual.slice(0, 200))}\n      기대 ${JSON.stringify(expected.slice(0, 200))}` };
  } catch (e) {
    return { ok: false, why: e.message };
  } finally {
    db.close();
  }
}

const data = parseAlt();
let pass = 0;
const fails = [];
const warns = [];
for (const [id, entries] of Object.entries(data)) {
  if (!id.includes(filter)) continue;
  const p = byId.get(id);
  if (!p) {
    fails.push(`${id}: 그런 문제가 없어요`);
    continue;
  }
  const lang = p.language ?? 'python';
  for (const e of entries) {
    const expectLang = lang === 'algorithm' ? 'python' : lang;
    if (e.lang !== expectLang) {
      fails.push(`${id} "${e.title}": 코드 블록 언어가 ${e.lang} (문제는 ${expectLang})`);
      continue;
    }
    if (e.code.trim() === (solutionCode[id] ?? '').trim()) {
      fails.push(`${id} "${e.title}": 모범 풀이와 똑같아요`);
      continue;
    }
    const r = lang === 'sql' ? runSql(e.code, p) : lang === 'js' ? runJs(e.code, p) : runPython(e.code, p);
    if (r.ok) pass++;
    else fails.push(`${id} "${e.title}": ${r.why}`);
    const kw = checkKeywords(e.code, requiredKeywords[id] ?? []);
    if (!kw.ok && !e.note.includes('참고')) warns.push(`${id} "${e.title}": 문제의 필수 키워드 ${kw.missingRequired.join(', ')} 를 안 씀 — 설명에 "참고"와 함께 그 점을 적어 두세요`);
  }
}
fs.rmSync(work, { recursive: true, force: true });
for (const f of fails) console.log('✗', f);
for (const w of warns) console.log('△', w);
console.log(`다른 풀이 ${pass + fails.length}개 중 ${pass}개 통과${fails.length ? `, ${fails.length}개 실패` : ''}${warns.length ? ` (키워드 안내 ${warns.length}개)` : ''}`);
process.exit(fails.length ? 1 : 0);
