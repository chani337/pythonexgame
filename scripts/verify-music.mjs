// Runs every 코드 음악 mission through python3 with the real `music` module:
// the reference solution must pass its check, the starter must not (so the
// mission can't be "done" by pressing run). The free-play example must play.
//
//   npm run verify:music
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = resolve(import.meta.dirname, '..');
const tmp = await mkdtemp(join(ROOT, 'node_modules', '.vmusic-'));
const outfile = join(tmp, 'missions.mjs');
await build({ entryPoints: [join(ROOT, 'src/data/musicMissions.ts')], outfile, format: 'esm', platform: 'node', bundle: true, logLevel: 'silent' });
const { MUSIC_MISSIONS } = await import(pathToFileURL(outfile).href);
const runtime = join(tmp, 'runtime.mjs');
await build({ entryPoints: [join(ROOT, 'src/lib/musicRuntime.ts')], outfile: runtime, format: 'esm', platform: 'node', bundle: true, logLevel: 'silent' });
const { MUSIC_BEFORE_RUN, MUSIC_AFTER_RUN, parseSong } = await import(pathToFileURL(runtime).href);
await rm(tmp, { recursive: true, force: true });

function play(code) {
  const r = spawnSync('python3', ['-c', `${MUSIC_BEFORE_RUN}\n${code}\n${MUSIC_AFTER_RUN}`], { encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return { error: (r.stderr || 'timeout').trim().split('\n').pop() };
  return { song: parseSong(r.stdout) };
}

let failures = 0;
for (const m of MUSIC_MISSIONS) {
  const sol = play(m.solution);
  const start = play(m.starter);
  const problems = [];
  if (sol.error) problems.push(`모범 답안 오류: ${sol.error}`);
  else if (!sol.song?.events.length) problems.push('모범 답안이 소리를 안 냄');
  else if (m.check && m.check(sol.song, m.solution) !== null) problems.push(`모범 답안이 체크 실패: ${m.check(sol.song, m.solution)}`);
  if (start.error) problems.push(`시작 코드 오류: ${start.error}`);
  else if (m.check && m.check(start.song, m.starter) === null) problems.push('시작 코드가 이미 통과함');
  if (!m.check && !start.song?.events.length) problems.push('자유 작곡 예시가 소리를 안 냄');
  if (problems.length) {
    failures++;
    console.log(`✗ ${m.id}: ${problems.join(' / ')}`);
  } else {
    console.log(`✓ ${m.id} (${sol.song.events.length}음${m.check ? '' : `, 예시 ${start.song.events.length}음`})`);
  }
}
console.log(failures ? `${failures}개 미션 실패` : `미션 ${MUSIC_MISSIONS.length}개 모두 통과`);
process.exit(failures ? 1 : 0);
