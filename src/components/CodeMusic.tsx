import { useEffect, useMemo, useRef, useState } from 'react';
import type { RunResponse } from '../hooks/usePyodide';
import CodeEditor from './CodeEditor';
import { explainError } from '../utils/explainError';
import { MUSIC_MISSIONS } from '../data/musicMissions';
import { EMPTY_SONG, MUSIC_AFTER_RUN, MUSIC_BEFORE_RUN, parseSong, pitchName, songLength } from '../lib/musicRuntime';
import type { DrumName, Song } from '../lib/musicRuntime';
import { playSong } from '../lib/musicPlayer';
import type { Playback } from '../lib/musicPlayer';
import { celebrate } from '../utils/celebrate';

interface CodeMusicProps {
  runPythonCode: (code: string) => Promise<RunResponse>;
  isPyodideLoading: boolean;
}

// Per browser, like the sandbox draft: which missions are done and what was
// typed for each. Practice, not records -- nothing here counts for XP.
const DONE_KEY = 'pyquests_music_done';
const CODE_KEY = 'pyquests_music_code';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: progress just isn't remembered
  }
}

type Result = { kind: 'pass' | 'fail' | 'error' | 'played'; text: string } | null;

export default function CodeMusic({ runPythonCode, isPyodideLoading }: CodeMusicProps) {
  const [missionIdx, setMissionIdx] = useState(() => {
    const done = readJson<string[]>(DONE_KEY, []);
    const first = MUSIC_MISSIONS.findIndex((m) => m.check && !done.includes(m.id));
    return first < 0 ? MUSIC_MISSIONS.length - 1 : first;
  });
  const mission = MUSIC_MISSIONS[missionIdx];
  const [codes, setCodes] = useState<Record<string, string>>(() => readJson(CODE_KEY, {}));
  const code = codes[mission.id] ?? mission.starter;
  const [done, setDone] = useState<string[]>(() => readJson(DONE_KEY, []));
  const [running, setRunning] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [song, setSong] = useState<Song>(EMPTY_SONG);
  const [result, setResult] = useState<Result>(null);
  const [output, setOutput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const playbackRef = useRef<Playback | null>(null);

  const setCode = (value: string) => {
    setCodes((prev) => {
      const next = { ...prev, [mission.id]: value };
      writeJson(CODE_KEY, next);
      return next;
    });
  };

  const stop = () => {
    playbackRef.current?.stop();
    playbackRef.current = null;
    setPlaying(false);
  };

  useEffect(() => stop, []);

  const selectMission = (i: number) => {
    stop();
    setMissionIdx(i);
    setResult(null);
    setOutput('');
    setSong(EMPTY_SONG);
    setShowHint(false);
  };

  const run = async () => {
    if (running || isPyodideLoading) return;
    stop();
    setRunning(true);
    setResult(null);
    try {
      await runPythonCode(MUSIC_BEFORE_RUN);
      const res = await runPythonCode(code);
      const after = await runPythonCode(MUSIC_AFTER_RUN);
      const played = parseSong(after.stdout) ?? EMPTY_SONG;
      setOutput(res.stdout.trim());
      setSong(played);
      if (res.error) {
        // Pyodide's traceback runs through its own frames; the line in the
        // student's code and the message are what matter.
        const line = [...res.error.matchAll(/File "<exec>", line (\d+)/g)].pop()?.[1];
        const message = res.error.trim().split('\n').pop() ?? res.error;
        // The music module's own errors are already in Korean and specific.
        const tip = /[가-힣]/.test(message) ? null : explainError(res.error);
        setResult({ kind: 'error', text: `${line ? `${line}번째 줄 — ` : ''}${message}${tip ? `\n💡 ${tip}` : ''}` });
        return;
      }
      if (mission.check) {
        const why = mission.check(played, code);
        if (why === null) {
          setResult({ kind: 'pass', text: '미션 성공!' });
          if (!done.includes(mission.id)) {
            const next = [...done, mission.id];
            setDone(next);
            writeJson(DONE_KEY, next);
            celebrate(80, 60);
          }
        } else {
          setResult({ kind: 'fail', text: why });
        }
      } else {
        setResult(played.events.length ? { kind: 'played', text: `${played.events.length}개의 소리를 연주해요.` } : { kind: 'fail', text: '소리가 하나도 없어요. note(...) 나 drum(...) 을 써 보세요.' });
      }
      if (played.events.length) {
        playbackRef.current = playSong(played, () => setPlaying(false));
        setPlaying(true);
      }
    } finally {
      setRunning(false);
    }
  };

  const replay = () => {
    if (!song.events.length) return;
    stop();
    playbackRef.current = playSong(song, () => setPlaying(false));
    setPlaying(true);
  };

  const missionsWithCheck = MUSIC_MISSIONS.filter((m) => m.check);
  const doneCount = missionsWithCheck.filter((m) => done.includes(m.id)).length;
  const nextIdx = missionIdx + 1 < MUSIC_MISSIONS.length ? missionIdx + 1 : null;

  return (
    <div className="code-music">
      <header className="code-music-head">
        <div>
          <h2>🎵 코드 음악</h2>
          <p>파이썬으로 음과 드럼을 쌓으면 바로 소리가 나요. 반복문·리스트·함수를 귀로 배워 보세요.</p>
        </div>
        <span className="code-music-progress">미션 {doneCount}/{missionsWithCheck.length}</span>
      </header>

      <nav className="code-music-missions" aria-label="미션 목록">
        {MUSIC_MISSIONS.map((m, i) => (
          <button
            key={m.id}
            type="button"
            className={`${i === missionIdx ? 'active' : ''}${done.includes(m.id) ? ' done' : ''}`}
            onClick={() => selectMission(i)}
          >
            <span>{done.includes(m.id) ? '✓' : m.check ? i + 1 : '♪'}</span>
            {m.title}
          </button>
        ))}
      </nav>

      <section className="code-music-mission">
        <div className="code-music-mission-top">
          <h3>{mission.title}</h3>
          <span className="code-music-concept">{mission.concept}</span>
        </div>
        <p className="code-music-goal">{mission.goal}</p>
        <button type="button" className="code-music-link" onClick={() => setShowHint((v) => !v)}>
          {showHint ? '힌트 접기' : '💡 힌트 보기'}
        </button>
        {showHint && <p className="code-music-hint">{mission.hint}</p>}
      </section>

      <div className="code-music-editor">
        <CodeEditor value={code} onChange={setCode} language="python" onSubmitShortcut={run} fontSize="14px" />
      </div>

      <div className="code-music-actions">
        <button type="button" className="code-music-run" onClick={run} disabled={running || isPyodideLoading}>
          {isPyodideLoading ? '파이썬 준비 중…' : running ? '실행 중…' : '▶ 실행하고 듣기'}
        </button>
        {playing ? (
          <button type="button" onClick={stop}>■ 멈추기</button>
        ) : (
          <button type="button" onClick={replay} disabled={!song.events.length}>↻ 다시 듣기</button>
        )}
        <button
          type="button"
          onClick={() => {
            if (code !== mission.starter && !window.confirm('이 미션의 코드를 처음 상태로 되돌릴까요?')) return;
            setCode(mission.starter);
          }}
        >
          처음 코드로
        </button>
        <span className="code-music-shortcut">Ctrl + Enter</span>
      </div>

      {result && (
        <div className={`code-music-result ${result.kind}`}>
          {result.kind === 'pass' ? '🎉 ' : result.kind === 'error' ? '⚠️ ' : result.kind === 'played' ? '🎶 ' : '🤔 '}
          <span>{result.text}</span>
          {result.kind === 'pass' && nextIdx !== null && (
            <button type="button" onClick={() => selectMission(nextIdx)}>다음 미션: {MUSIC_MISSIONS[nextIdx].title} →</button>
          )}
        </div>
      )}

      <PianoRoll song={song} playbackRef={playbackRef} playing={playing} />

      {output && <pre className="code-music-output">{output}</pre>}

      <details className="code-music-help">
        <summary>쓸 수 있는 함수</summary>
        <dl>
          <dt>note("도", 1)</dt>
          <dd>음 하나를 1박. 도 레 미 파 솔 라 시, 옥타브는 "솔5"처럼 숫자, 반음은 "도#". "C4"처럼 영어도 돼요.</dd>
          <dt>rest(1)</dt>
          <dd>1박 쉬기</dd>
          <dt>chord(["도", "미", "솔"], 2)</dt>
          <dd>여러 음을 동시에</dd>
          <dt>drum("쿵", 0.5)</dt>
          <dd>쿵(킥) 짝(스네어) 치(하이햇) 탁(박수). 기본 0.5박</dd>
          <dt>tempo(120)</dt>
          <dd>빠르기: 1분에 몇 박 (40~240)</dd>
          <dt>track(2, "베이스")</dt>
          <dd>다른 트랙으로. 트랙마다 0박부터 따로 쌓여서 함께 울려요 (1~8)</dd>
          <dt>instrument("벨")</dt>
          <dd>악기: 피아노, 삑삑, 플루트, 베이스, 벨</dd>
        </dl>
      </details>
    </div>
  );
}

const TRACK_COLORS = ['#3d7cff', '#ff8a3d', '#2fb36b', '#b35cff', '#e0447c', '#00a6b3', '#c79a00', '#6b7a8f'];
const DRUM_LANES: DrumName[] = ['hihat', 'clap', 'snare', 'kick'];
const DRUM_LABEL: Record<DrumName, string> = { kick: '쿵', snare: '짝', hihat: '치', clap: '탁' };
const PX_PER_BEAT = 28;
const ROW = 7;
const LANE = 12;
const LABEL_W = 34;

function PianoRoll({ song, playbackRef, playing }: { song: Song; playbackRef: React.MutableRefObject<Playback | null>; playing: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => {
    const notes = song.events.filter((e) => e.k === 'n');
    const drums = song.events.filter((e) => e.k === 'd');
    const pitches = notes.map((e) => e.v as number);
    let lo = pitches.length ? Math.min(...pitches) - 2 : 58;
    let hi = pitches.length ? Math.max(...pitches) + 2 : 74;
    if (hi - lo < 14) {
      const mid = Math.round((hi + lo) / 2);
      lo = mid - 7;
      hi = mid + 7;
    }
    const beats = Math.max(8, Math.ceil(songLength(song)) + 1);
    const noteH = (hi - lo + 1) * ROW;
    return { notes, drums, lo, hi, beats, noteH, height: noteH + (drums.length ? DRUM_LANES.length * LANE + 6 : 0), width: LABEL_W + beats * PX_PER_BEAT };
  }, [song]);

  useEffect(() => {
    const head = headRef.current;
    const box = scrollRef.current;
    if (!head || !box) return;
    if (!playing) {
      head.style.display = 'none';
      return;
    }
    head.style.display = 'block';
    let raf = 0;
    const tick = () => {
      const pb = playbackRef.current;
      if (pb) {
        const beat = Math.max(0, pb.beatNow());
        const x = LABEL_W + beat * PX_PER_BEAT;
        head.style.transform = `translateX(${x}px)`;
        if (x > box.scrollLeft + box.clientWidth - 60 || x < box.scrollLeft) box.scrollLeft = x - 60;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, playbackRef]);

  if (!song.events.length) {
    return <div className="code-music-roll empty">실행하면 여기에 악보가 그려져요.</div>;
  }
  const { notes, drums, lo, hi, beats, noteH, height, width } = layout;
  const y = (midi: number) => (hi - midi) * ROW;
  const tracks = [...new Set(song.events.map((e) => e.t))].sort((a, b) => a - b);

  return (
    <div className="code-music-roll-wrap">
      <div className="code-music-legend">
        {tracks.map((t) => (
          <span key={t}>
            <i style={{ background: TRACK_COLORS[(t - 1) % TRACK_COLORS.length] }} /> 트랙 {t}
          </span>
        ))}
        <span className="code-music-legend-meta">{song.bpm} BPM · {Math.ceil(songLength(song))}박</span>
      </div>
      <div className="code-music-roll" ref={scrollRef}>
        <div style={{ position: 'relative', width, height }}>
          <svg width={width} height={height} aria-label="연주한 음 그림">
            {Array.from({ length: hi - lo + 1 }, (_, i) => {
              const midi = hi - i;
              const black = [1, 3, 6, 8, 10].includes(midi % 12);
              return (
                <g key={midi}>
                  <rect x={LABEL_W} y={i * ROW} width={width - LABEL_W} height={ROW} fill={black ? '#f1f3f6' : '#ffffff'} />
                  {midi % 12 === 0 && (
                    <text x={2} y={i * ROW + ROW} fontSize="8" fill="#8c959f">{pitchName(midi)}</text>
                  )}
                </g>
              );
            })}
            {Array.from({ length: beats + 1 }, (_, b) => (
              <line key={b} x1={LABEL_W + b * PX_PER_BEAT} x2={LABEL_W + b * PX_PER_BEAT} y1={0} y2={height} stroke={b % 4 === 0 ? '#c9d1d9' : '#eceff3'} />
            ))}
            {notes.map((e, i) => (
              <rect
                key={i}
                x={LABEL_W + e.at * PX_PER_BEAT + 1}
                y={y(e.v as number) + 0.5}
                width={Math.max(3, e.d * PX_PER_BEAT - 2)}
                height={ROW - 1}
                rx="1.5"
                fill={TRACK_COLORS[(e.t - 1) % TRACK_COLORS.length]}
              >
                <title>{`${pitchName(e.v as number)} · ${e.d}박 · 트랙 ${e.t}`}</title>
              </rect>
            ))}
            {drums.length > 0 &&
              DRUM_LANES.map((d, lane) => (
                <text key={d} x={4} y={noteH + 6 + lane * LANE + 9} fontSize="9" fill="#57606a">{DRUM_LABEL[d]}</text>
              ))}
            {drums.map((e, i) => (
              <circle
                key={`d${i}`}
                cx={LABEL_W + e.at * PX_PER_BEAT + 5}
                cy={noteH + 6 + DRUM_LANES.indexOf(e.v as DrumName) * LANE + 6}
                r="4"
                fill={TRACK_COLORS[(e.t - 1) % TRACK_COLORS.length]}
              />
            ))}
          </svg>
          <div ref={headRef} className="code-music-playhead" style={{ height }} />
        </div>
      </div>
    </div>
  );
}
