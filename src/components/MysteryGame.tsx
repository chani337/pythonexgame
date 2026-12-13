import { useEffect, useMemo, useState } from 'react';
import './MysteryGame.css';
import CodeEditor from './CodeEditor';
import { ChibiPaperDoll } from './AvatarRig';
import { useSelfEquipped } from './AvatarShowcase';
import { useAuth } from '../contexts/AuthContext';
import { problems } from '../data/problems';
import { solutionCode } from '../data/solutionCode';
import { decodeAnswer } from '../utils/answerObfuscation';
import { sqlOrderMatters } from '../utils/grading';
import type { SqlResultTable, SqlRunResult } from '../hooks/useSqlRunner';
import type { EquippedWardrobe } from '../utils/petWardrobe';
import {
  ACCOMPLICE, CHAPTERS, COCOA_SUSPECTS, CONFESS, CULPRIT, ENDING, GUARD, INTRO, MAX_HEARTS,
  STAIR_SUSPECTS, SUSPECT_BY_ID,
} from '../data/mysteryStory';
import type { Line } from '../data/mysteryStory';

// Detective game over the SQL mystery. Each chapter is one mystery_N
// problem, graded the same way as its problem page and recorded as solved
// through onMarkSolved; the interrogation and the final accusation are the
// game around them.

type RunSql = (code: string, testCases?: { input: string; expected: string }[], testRunnerCode?: string,
  datasetId?: string, checkSql?: string, ignoreRowOrder?: boolean) => Promise<unknown>;

interface Props {
  runSqlCode: RunSql;
  onMarkSolved: (problemId: string) => void;
  onBack: () => void;
}

interface Progress {
  started: boolean;
  /** Chapters solved, in order (0..5). */
  solved: number;
  confronted: boolean;
  done: boolean;
  hearts: number;
  /** What the student's query returned for each evidence id. */
  results: Record<string, SqlResultTable>;
  drafts: Record<string, string>;
}

const FRESH: Progress = { started: false, solved: 0, confronted: false, done: false, hearts: MAX_HEARTS, results: {}, drafts: {} };

const TABLES: [string, string][] = [
  ['people', 'person_id, name, role, class_name'],
  ['door_logs', 'log_id, person_id, door, direction, logged_at'],
  ['wifi_logs', 'wifi_id, person_id, ap, connected_at'],
  ['purchases', 'receipt_id, person_id, machine, item, price, paid_at'],
  ['cctv_notes', 'note_id, camera, noted_at, note'],
];

const storageKey = (userId?: string) => `pyquests_mystery_star_${userId || 'guest'}`;

function load(userId?: string): Progress {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? { ...FRESH, ...JSON.parse(raw) } : FRESH;
  } catch {
    return FRESH;
  }
}

function Doll({ look }: { look: EquippedWardrobe }) {
  return <ChibiPaperDoll equipped={look} />;
}

function ResultTable({ table, limit = 50 }: { table: SqlResultTable; limit?: number }) {
  return (
    <div className="mg-result">
      <table>
        <thead>
          <tr>{table.columns.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.slice(0, limit).map((r, i) => (
            <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {table.rows.length > limit && <div className="mg-result-more">… 외 {table.rows.length - limit}행 (전체 {table.rows.length}행)</div>}
    </div>
  );
}

export default function MysteryGame({ runSqlCode, onMarkSolved, onBack }: Props) {
  const { user } = useAuth();
  const myLook = useSelfEquipped();
  // Progress is per account. Kept with the key it was loaded for, so signing
  // in or out swaps it before anything is saved under the wrong key.
  const key = storageKey(user?.id);
  const [saved, setSaved] = useState(() => ({ key, progress: load(user?.id) }));
  if (saved.key !== key) setSaved({ key, progress: load(user?.id) });
  const progress = saved.key === key ? saved.progress : load(user?.id);
  const setProgress = (fn: (p: Progress) => Progress) => setSaved((s) => ({ ...s, progress: fn(s.progress) }));
  useEffect(() => {
    try {
      localStorage.setItem(saved.key, JSON.stringify(saved.progress));
    } catch {
      // private mode: the game still works, it just won't resume
    }
  }, [saved]);
  const update = (patch: Partial<Progress>) => setProgress((p) => ({ ...p, ...patch }));

  // Dialogue: a queue of lines, advanced by clicking.
  const [queue, setQueue] = useState<Line[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const say = (lines: Line[]) => {
    setQueue(lines);
    setLineIndex(0);
  };
  const line = queue[lineIndex];

  const [selected, setSelected] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [lastTable, setLastTable] = useState<SqlResultTable | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [newEvidence, setNewEvidence] = useState<string | null>(null);
  const [viewEvidence, setViewEvidence] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [accuse, setAccuse] = useState({ culprit: '', culpritEv: '', partner: '', partnerEv: '' });
  const [climax, setClimax] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const stage: 'title' | 'query' | 'confront' | 'accuse' | 'done' = !progress.started
    ? 'title'
    : progress.done
      ? 'done'
      : progress.solved >= 5
        ? 'accuse'
        : progress.solved === 4 && !progress.confronted
          ? 'confront'
          : 'query';
  const chapter = CHAPTERS[Math.min(progress.solved, CHAPTERS.length - 1)];
  const problem = useMemo(() => problems.find((p) => p.id === chapter.problemId)!, [chapter.problemId]);
  const code = progress.drafts[chapter.problemId] ?? '';

  // Who's on the badge row.
  const visible = progress.solved >= 2 ? [...STAIR_SUSPECTS, ...(progress.solved >= 5 ? [ACCOMPLICE] : [])] : [];
  const cleared = (id: string) => progress.solved >= 3 && STAIR_SUSPECTS.includes(id) && !COCOA_SUSPECTS.includes(id);
  const evidenceOwned = CHAPTERS.slice(0, progress.solved).map((c) => c.evidence);

  const loseHeart = (lines: Line[]) => {
    const hearts = progress.hearts - 1;
    update({ hearts: Math.max(0, hearts) });
    say(lines);
    if (hearts <= 0) setGameOver(true);
  };

  const run = async () => {
    if (running || !code.trim()) return;
    setRunning(true);
    setStatus(null);
    try {
      const expected = decodeAnswer(problem.testCases![0].expected);
      const res = (await runSqlCode(code, [{ input: '코드 실행', expected }], problem.testRunnerCode, problem.sqlDataset,
        undefined, !sqlOrderMatters(solutionCode[problem.id]))) as SqlRunResult;
      const table = res.tables?.[0] ?? null;
      setLastTable(table);
      if (res.testResults?.[0]?.passed) {
        onMarkSolved(problem.id);
        const ev = chapter.evidence;
        setProgress((p) => ({
          ...p,
          solved: p.solved + 1,
          results: table ? { ...p.results, [ev.id]: { ...table, rows: table.rows.slice(0, 30) } } : p.results,
        }));
        setStatus({ ok: true, text: `🔎 단서 확보! 「${ev.name}」을(를) 증거품에 추가했어요.` });
        setNewEvidence(ev.id);
        setShowHints(false);
        say(chapter.after);
      } else if (res.error) {
        setStatus({ ok: false, text: res.error.split('\n')[0] });
      } else {
        setStatus({ ok: false, text: '결과는 나왔지만 아직 단서와 맞지 않아요. 조건, 열 순서, 정렬을 다시 확인해 보세요.' });
      }
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setRunning(false);
    }
  };

  const talkTo = (id: string) => {
    setSelected(id);
    const s = SUSPECT_BY_ID.get(id)!;
    if (cleared(id)) {
      say([{ who: 'guard', text: `${s.name} 학생은 핫초코를 사지 않아서 돌려보냈어요.` }]);
    } else if (progress.solved >= 3 && s.alibi) {
      say(s.alibi);
    } else {
      say(s.first);
    }
  };

  const present = (evidenceId: string) => {
    setPresenting(false);
    if (!selected) return;
    const s = SUSPECT_BY_ID.get(selected)!;
    if (selected === CULPRIT && evidenceId === 'wifi') {
      update({ confronted: true });
      setStatus(null);
      setLastTable(null);
      say(CONFESS);
    } else {
      loseHeart([{ who: selected, text: s.shrug }, { who: 'guard', text: '이 증거로는 흔들리지 않네요… 신뢰도가 떨어졌어요.' }]);
    }
  };

  const submitAccusation = () => {
    const { culprit, culpritEv, partner, partnerEv } = accuse;
    if (culprit === CULPRIT && culpritEv === 'wifi' && partner === ACCOMPLICE && partnerEv === 'follow') {
      setClimax(true);
      return;
    }
    const hint =
      culprit !== CULPRIT ? '그 사람이 범인이라기엔 알리바이가 너무 탄탄해요.'
        : partner !== ACCOMPLICE ? '범인은 맞는 것 같은데, 공범은 다른 사람 같아요.'
          : culpritEv !== 'wifi' ? '범인의 거짓말을 직접 무너뜨린 증거가 뭐였죠?'
            : '공범이 늘 곁에 있었다는 걸 보여 주는 증거가 필요해요.';
    loseHeart([{ who: 'guard', text: `음… ${hint}` }]);
  };

  const endClimax = () => {
    setClimax(false);
    update({ done: true });
    say(ENDING);
  };

  const restart = () => {
    setProgress((p) => ({ ...FRESH, started: true, drafts: p.drafts }));
    setSelected(null);
    setStatus(null);
    setLastTable(null);
    setAccuse({ culprit: '', culpritEv: '', partner: '', partnerEv: '' });
    say(INTRO);
  };

  // Who stands in the scene: the speaker, else whoever was last questioned.
  const speakerId = line?.who ?? selected ?? 'guard';
  const speakerLook = (() => {
    if (speakerId === 'guard') return GUARD.look;
    if (speakerId === 'me') return myLook;
    const s = SUSPECT_BY_ID.get(speakerId);
    if (!s) return GUARD.look;
    return line?.expr ? { ...s.look, expr: line.expr } : s.look;
  })();
  const speakerName = speakerId === 'guard' ? GUARD.name : speakerId === 'me' ? '나 (탐정)' : SUSPECT_BY_ID.get(speakerId)?.name;
  const idleText =
    stage === 'confront' ? '거짓말한 사람의 출입증을 누르고, 「증거 제시」로 증거를 들이밀어 보세요.'
      : stage === 'accuse' ? '최종 추리 시간이에요. 오른쪽에서 범인과 공범, 결정적 증거를 골라 주세요.'
        : stage === 'done' ? '별은 무사히 돌아왔어요. 메리 크리스마스, 탐정님! 🎄'
          : selected && line === undefined ? '다른 사람에게도 물어보거나, 단말기로 다음 단서를 찾아보세요.'
            : `다음 단서: ${chapter.title}. 오른쪽 수사 단말기에서 SQL을 실행해 보세요.`;

  if (stage === 'title') {
    return (
      <div className="mg-root">
        <div className="mg-top"><button className="mg-btn" onClick={onBack}>← 나가기</button></div>
        <div className="mg-title-card">
          <div className="mg-star">⭐</div>
          <h2>사라진 트리의 별</h2>
          <p>
            12월 24일 밤, 학원 로비 트리의 별이 사라졌다. 남은 건 1만 4천 줄의 건물 기록뿐.
            SQL로 단서를 모으고, 용의자를 심문하고, 범인을 지목하라.
          </p>
          <p style={{ fontSize: '0.76rem' }}>SQL 추리 사건 5문제를 게임으로 풀어요. 단서를 찾으면 문제도 푼 걸로 기록돼요.</p>
          <button className="mg-btn mg-btn-gold" style={{ fontSize: '0.95rem', padding: '0.7rem 1.6rem' }}
            onClick={() => { update({ started: true }); say(INTRO); }}>
            🕵️ 수사 시작
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mg-root">
      <div className="mg-top">
        <button className="mg-btn" onClick={onBack}>← 나가기</button>
        <h2 className="mg-title">사라진 트리의 별<small>PyQuests 코딩학원 경비실 · 12월 24일 밤</small></h2>
        <div className="mg-steps" aria-label={`단서 ${progress.solved}/5`}>
          {CHAPTERS.map((c, i) => <span key={c.problemId} className={`mg-step ${i < progress.solved ? 'mg-step-on' : ''}`} />)}
        </div>
        <div className="mg-hearts" aria-label={`신뢰도 ${progress.hearts}/${MAX_HEARTS}`} title="신뢰도: 틀린 증거를 내밀면 줄어요">
          {Array.from({ length: MAX_HEARTS }, (_, i) => <span key={i} className={i < progress.hearts ? '' : 'mg-heart-off'}>❤️</span>)}
        </div>
      </div>

      <div className="mg-main">
        {/* Scene */}
        <div className="mg-scene">
          <div className="mg-sign">PYQUESTS ACADEMY · 경비실</div>
          <div className="mg-window" />
          <div key={speakerId + (line?.expr ?? '')} className="mg-speaker mg-speaker-enter"><Doll look={speakerLook} /></div>
          <div className="mg-desk"><div className="mg-desk-lamp" /></div>
          <div className="mg-bubble" aria-live="polite">
            <span className="mg-bubble-name">{line ? speakerName : GUARD.name}</span>
            <div>{line ? line.text : idleText}</div>
            {line && (
              <div className="mg-bubble-next">
                <button onClick={() => setLineIndex((i) => i + 1)}>{lineIndex < queue.length - 1 ? '다음 ▶' : '닫기 ▶'}</button>
              </div>
            )}
          </div>
        </div>

        {/* Terminal / accusation */}
        <div className="mg-term">
          {stage === 'query' && (
            <>
              <div className="mg-term-head">💻 수사 단말기 <b>단서 {progress.solved + 1}. {chapter.title}</b></div>
              <div className="mg-term-body">
                <div className="mg-goal">{chapter.goal}</div>
                <div className="mg-tables">
                  {TABLES.map(([t, cols]) => <span key={t} className="mg-chip"><b>{t}</b> ({cols})</span>)}
                </div>
                <div className="mg-editor">
                  <CodeEditor
                    value={code}
                    onChange={(v) => setProgress((p) => ({ ...p, drafts: { ...p.drafts, [chapter.problemId]: v } }))}
                    language="sql"
                    placeholder="SELECT ... FROM ... WHERE ..."
                    onSubmitShortcut={run}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button className="mg-btn mg-btn-gold" onClick={run} disabled={running || !code.trim()}>
                    {running ? '조회 중…' : '▶ 조회 (Ctrl+Enter)'}
                  </button>
                  <button className="mg-btn" onClick={() => setShowHints((v) => !v)}>💡 수사 메모 {showHints ? '접기' : '보기'}</button>
                </div>
                {showHints && <ul className="mg-hints">{problem.constraints.map((c) => <li key={c}>{c}</li>)}</ul>}
                {status && <div className={`mg-status ${status.ok ? 'mg-status-ok' : 'mg-status-bad'}`}>{status.text}</div>}
                {lastTable && <ResultTable table={lastTable} />}
              </div>
            </>
          )}

          {stage === 'confront' && (
            <>
              <div className="mg-term-head">🗣️ 심문 <b>거짓말을 무너뜨려라</b></div>
              <div className="mg-term-body">
                <div className="mg-goal">
                  세 사람 모두 "21시 30분부터 2층 자습실에 있었다"고 했어요. 거짓말한 사람의 출입증을 고르고, 그 말을 뒤집을 증거를 제시하세요.
                </div>
                <div className="mg-status">지금 고른 사람: {selected ? SUSPECT_BY_ID.get(selected)?.name : '없음 (아래 출입증을 눌러 주세요)'}</div>
                <button className="mg-btn mg-btn-gold" disabled={!selected || cleared(selected)} onClick={() => setPresenting(true)}>
                  📂 증거 제시
                </button>
                {progress.results.wifi && <ResultTable table={progress.results.wifi} />}
              </div>
            </>
          )}

          {stage === 'accuse' && (
            <>
              <div className="mg-term-head">⚖️ 최종 추리 <b>범인과 증거를 짝지어라</b></div>
              <div className="mg-term-body">
                {([['culprit', 'culpritEv', '범인'], ['partner', 'partnerEv', '공범']] as const).map(([who, ev, label]) => (
                  <div key={who}>
                    <div className="mg-row-title">{label}</div>
                    <div className="mg-pick-grid">
                      {visible.filter((id) => !cleared(id)).map((id) => (
                        <button key={id} className={`mg-pick ${accuse[who] === id ? 'mg-pick-on' : ''}`}
                          onClick={() => setAccuse((a) => ({ ...a, [who]: id }))}>{SUSPECT_BY_ID.get(id)!.name}</button>
                      ))}
                    </div>
                    <div className="mg-row-title">{label}의 결정적 증거</div>
                    <div className="mg-pick-grid">
                      {evidenceOwned.map((e) => (
                        <button key={e.id} className={`mg-pick ${accuse[ev] === e.id ? 'mg-pick-on' : ''}`}
                          onClick={() => setAccuse((a) => ({ ...a, [ev]: e.id }))}>{e.icon} {e.name}</button>
                      ))}
                    </div>
                  </div>
                ))}
                <button className="mg-btn mg-btn-gold" style={{ fontSize: '0.95rem' }}
                  disabled={!accuse.culprit || !accuse.culpritEv || !accuse.partner || !accuse.partnerEv}
                  onClick={submitAccusation}>
                  👉 범인은 바로 너야!
                </button>
              </div>
            </>
          )}

          {stage === 'done' && (
            <>
              <div className="mg-term-head">✅ 사건 해결 <b>사라진 트리의 별</b></div>
              <div className="mg-term-body" style={{ alignItems: 'flex-start' }}>
                <div className="mg-goal">
                  1만 4천 줄의 기록 속에서 WHERE, JOIN, 서브쿼리, LEFT JOIN, 셀프 조인으로 진실을 찾아냈어요.
                  남은 신뢰도 {'❤️'.repeat(progress.hearts)}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--mg-dim)' }}>추리 사건 5문제가 모두 푼 문제로 기록됐어요.</div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="mg-btn" onClick={restart}>🔁 처음부터 다시</button>
                  <button className="mg-btn mg-btn-gold" onClick={onBack}>나가기</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Badges */}
      <div>
        <div className="mg-row-title">용의자 출입증 {visible.length === 0 ? <em>3층 출입 기록을 찾으면 나타나요</em> : <em>눌러서 이야기 듣기</em>}</div>
        <div className="mg-badges">
          {visible.map((id) => {
            const s = SUSPECT_BY_ID.get(id)!;
            const off = cleared(id);
            return (
              <button key={id} className={`mg-badge ${selected === id ? 'mg-badge-on' : ''} ${off ? 'mg-badge-cleared' : ''}`}
                onClick={() => talkTo(id)} aria-label={`${s.name} 이야기 듣기`}>
                <div className="mg-badge-strap" />
                <div className="mg-badge-photo"><div><Doll look={s.look} /></div></div>
                <div className="mg-badge-name">{s.name}</div>
                <div className="mg-badge-class">{s.className}</div>
                {off && <span className="mg-stamp">혐의 없음</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Evidence */}
      <div>
        <div className="mg-row-title">증거품 <em>눌러서 자세히 보기</em></div>
        <div className="mg-evidence">
          {CHAPTERS.map((c, i) =>
            i < progress.solved ? (
              <button key={c.evidence.id} className={`mg-card ${newEvidence === c.evidence.id ? 'mg-card-new' : ''}`}
                onClick={() => setViewEvidence(c.evidence.id)}>
                <span className="mg-card-icon">{c.evidence.icon}</span>
                <span className="mg-card-name">{c.evidence.name}</span>
              </button>
            ) : (
              <div key={c.evidence.id} className="mg-card mg-card-empty">? 단서 {i + 1}</div>
            ),
          )}
        </div>
      </div>

      {viewEvidence && (() => {
        const ev = CHAPTERS.find((c) => c.evidence.id === viewEvidence)!.evidence;
        const table = progress.results[ev.id];
        return (
          <div className="mg-overlay" onClick={() => setViewEvidence(null)}>
            <div className="mg-modal" onClick={(e) => e.stopPropagation()}>
              <h3>{ev.icon} {ev.name}</h3>
              <p style={{ fontSize: '0.84rem', lineHeight: 1.6, marginTop: 0 }}>{ev.summary}</p>
              {table && <ResultTable table={table} />}
              <div style={{ textAlign: 'right', marginTop: '0.8rem' }}><button className="mg-btn" onClick={() => setViewEvidence(null)}>닫기</button></div>
            </div>
          </div>
        );
      })()}

      {presenting && (
        <div className="mg-overlay" onClick={() => setPresenting(false)}>
          <div className="mg-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{selected && SUSPECT_BY_ID.get(selected)?.name}에게 어떤 증거를 보여 줄까요?</h3>
            <div className="mg-evidence">
              {evidenceOwned.map((e) => (
                <button key={e.id} className="mg-card" onClick={() => present(e.id)}>
                  <span className="mg-card-icon">{e.icon}</span>
                  <span className="mg-card-name">{e.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="mg-overlay">
          <div className="mg-modal" style={{ textAlign: 'center' }}>
            <h3>💔 신뢰도가 바닥났어요</h3>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.6 }}>용의자들이 탐정을 믿지 않아요. 증거를 다시 정리하고 이 장면부터 다시 해 봐요. 모은 단서는 그대로예요.</p>
            <button className="mg-btn mg-btn-gold" onClick={() => { setGameOver(false); update({ hearts: MAX_HEARTS }); }}>다시 도전</button>
          </div>
        </div>
      )}

      {climax && (
        <div className="mg-climax" onClick={endClimax} role="button" aria-label="계속하기">
          <div className="mg-climax-me"><Doll look={{ ...myLook, expr: 'expr_cool' }} /></div>
          <div className="mg-climax-them"><Doll look={{ ...SUSPECT_BY_ID.get(CULPRIT)!.look, expr: 'expr_sweat' }} /></div>
          <div className="mg-climax-text">범인은 바로 너야!</div>
          <div className="mg-climax-tip">눌러서 계속 ▶</div>
        </div>
      )}
    </div>
  );
}
