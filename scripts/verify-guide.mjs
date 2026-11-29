// Runs the examples in guide/*.md so a chapter can't ship code that fails.
//
//   npm run verify:guide            all chapters
//   npm run verify:guide -- algo    only files whose name contains "algo"
//
// - ```run cells: run with python3 (the browser runs them with Pyodide).
// - ```java blocks with a main method: compiled with javac and run.
// - ```c blocks with int main: compiled with cc -Wall -Wextra -Werror and run,
//   except blocks fenced as ```c-ub (undefined-behaviour examples, shown, not run).
// - ```js blocks: run with node.
// Prints each failure with its output; exits 1 if any failed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'guide');
const filter = process.argv[2] ?? '';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));

const run = (cmd, args, cwd, input = '') =>
  spawnSync(cmd, args, { cwd, input, encoding: 'utf8', timeout: 20000 });

let ok = 0;
const failures = [];
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f.includes(filter)).sort()) {
  const md = fs.readFileSync(path.join(dir, file), 'utf8');
  const blocks = [...md.matchAll(/```([\w-]+)\n([\s\S]*?)```/g)].map((m) => ({ lang: m[1], code: m[2] }));
  blocks.forEach(({ lang, code }, i) => {
    const label = `${file} #${i} (${lang})`;
    let r = null;
    const work = fs.mkdtempSync(path.join(tmp, 'b-'));
    if (lang === 'run') {
      fs.writeFileSync(path.join(work, 'cell.py'), code);
      r = run('python3', ['-I', 'cell.py'], work);
    } else if (lang === 'java' && /static void main/.test(code)) {
      const cls = code.match(/public\s+class\s+(\w+)/)?.[1] ?? 'Main';
      fs.writeFileSync(path.join(work, `${cls}.java`), code);
      r = run('javac', ['-Xlint:unchecked', `${cls}.java`], work);
      if (r.status === 0) r = run('java', ['-cp', '.', cls], work);
    } else if (lang === 'c' && /int\s+main\s*\(/.test(code)) {
      fs.writeFileSync(path.join(work, 'main.c'), code);
      r = run('cc', ['-std=c11', '-Wall', '-Wextra', '-Werror', '-o', 'main', 'main.c'], work);
      if (r.status === 0) r = run('./main', [], work);
    } else if (lang === 'js') {
      fs.writeFileSync(path.join(work, 'main.mjs'), code);
      r = run('node', ['main.mjs'], work);
    } else {
      return;
    }
    if (r.status === 0 && !r.error) ok++;
    else failures.push(`✗ ${label}\n${(r.stdout || '').slice(-800)}${(r.stderr || '').slice(-1500)}${r.error ? String(r.error) : ''}`);
  });
}

fs.rmSync(tmp, { recursive: true, force: true });
for (const f of failures) console.log(f + '\n');
console.log(`가이드 예제 ${ok + failures.length}개 중 ${ok}개 통과${failures.length ? `, ${failures.length}개 실패` : ''}`);
process.exit(failures.length ? 1 : 0);
