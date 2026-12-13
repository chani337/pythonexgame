import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Cctv, DoorOpen, Footprints, Gavel, Heart, NotebookPen, Play, Receipt, RotateCcw, Wifi,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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
import {
  ACCOMPLICE, CHAPTERS, COCOA_SUSPECTS, CONFESS, CULPRIT, ENDING, GUARD, INTRO, MAX_HEARTS,
  STAIR_SUSPECTS, SUSPECT_BY_ID,
} from '../data/mysteryStory';
import type { Line } from '../data/mysteryStory';

// Detective game over the SQL mystery. Each chapter is one mystery_N
// problem, graded the same way as its problem page and recorded as solved
// through onMarkSolved; the interrogation and the final accusation are the
// game around them. The only character drawn is the player's own.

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

const EVIDENCE_ICONS: Record<string, LucideIcon> = { cctv: Cctv, stairs: DoorOpen, cocoa: Receipt, wifi: Wifi, follow: Footprints };

const storageKey = (userId?: string) => `pyquests_mystery_star_${userId || 'guest'}`;

function load(userId?: string): Progress {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? { ...FRESH, ...JSON.parse(raw) } : FRESH;
  } catch {
    return FRESH;
  }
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
      {table.rows.length > limit && <div className="mg-result-more">외 {table.rows.length - limit}행 (전체 {table.rows.length}행)</div>}
    </div>
  );
}

function Trust({ hearts }: { hearts: number }) {
  return (
    <div className="mg-trust" role="img" aria-label={`신뢰도 ${hearts}/${MAX_HEARTS}`} title="신뢰도: 틀린 증거를 내밀면 줄어요">
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <Heart key={i} size={15} className={i < hearts ? '' : 'off'} fill="currentColor" strokeWidth={0} />
      ))}
    </div>
  );
}

export default function MysteryGame({ runSqlCode, onMarkSolved, onBack }: Props) {
  const { user, profile } = useAuth();
  const myLook = useSelfEquipped();
  const myName = profile?.display_name || user?.email?.split('@')[0] || '게스트 탐정';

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

  // The statement record: the current conversation, revealed a line at a time.
  const [queue, setQueue] = useState<Line[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const say = (lines: Line[]) => {
    setQueue(lines);
    setLineIndex(0);
  };
  const talking = lineIndex < queue.length;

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

  const visible = progress.solved >= 2 ? [...STAIR_SUSPECTS, ...(progress.solved >= 5 ? [ACCOMPLICE] : [])] : [];
  const cleared = (id: string) => progress.solved >= 3 && STAIR_SUSPECTS.includes(id) && !COCOA_SUSPECTS.includes(id);
  const evidenceOwned = CHAPTERS.slice(0, progress.solved).map((c) => c.evidence);
  const nameOf = (who: string) => (who === 'guard' ? GUARD.name : who === 'me' ? myName : SUSPECT_BY_ID.get(who)?.name ?? who);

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
        // The answer lives on the evidence card now; the next clue starts clean.
        setLastTable(null);
        setStatus({ ok: true, text: `단서를 확보했어요. 결과는 증거 「${ev.name}」에서 다시 볼 수 있어요.` });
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
      loseHeart([{ who: selected, text: s.shrug }, { who: 'guard', text: '이 증거로는 흔들리지 않네요. 신뢰도가 떨어졌어요.' }]);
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
    loseHeart([{ who: 'guard', text: hint }]);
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

  const idleText =
    stage === 'confront' ? '거짓말한 사람의 이름을 고르고 「증거 제시」로 말을 뒤집으세요.'
      : stage === 'accuse' ? '최종 추리예요. 범인과 공범, 각자의 결정적 증거를 고르세요.'
        : stage === 'done' ? '별은 무사히 제자리로 돌아왔어요. 메리 크리스마스, 탐정님.'
          : visible.length && !selected ? '용의자 이름을 눌러 진술을 듣거나, 단말기로 다음 단서를 찾으세요.'
            : `다음 단서는 「${chapter.title}」예요. 단말기에서 SQL을 실행하세요.`;

  if (stage === 'title') {
    return (
      <div className="mg-root">
        <div className="mg-head">
          <button className="mg-btn mg-back" onClick={onBack}><ArrowLeft size={16} />나가기</button>
        </div>
        <div className="mg-cover">
          <div className="mg-cover-text">
            <span className="mg-label">사건 기록 1224 · PYQUESTS 코딩학원</span>
            <h1 className="mg-cover-title">사라진<br />트리의 <em>별</em></h1>
            <p className="mg-cover-lead">
              12월 24일 밤 9시 47분, 로비 트리 꼭대기의 별이 사라졌다. 남은 건 건물이 기억하는 기록뿐이다.
              SQL로 단서를 캐고, 진술을 듣고, 거짓말을 무너뜨려라.
            </p>
            <div className="mg-cover-facts">
              <div><b>14,000</b><span>줄의 건물 기록</span></div>
              <div><b>8</b><span>명의 용의자</span></div>
              <div><b>5</b><span>개의 단서</span></div>
            </div>
            <div className="mg-cover-cta">
              <button className="mg-btn mg-btn-primary" onClick={() => { update({ started: true }); say(INTRO); }}>
                수사 시작
              </button>
              <span className="mg-cover-note">단서를 찾으면 SQL 추리 사건 문제도 푼 걸로 기록돼요.</span>
            </div>
          </div>
          <div className="mg-cover-figure" aria-hidden="true"><ChibiPaperDoll equipped={myLook} /></div>
        </div>
      </div>
    );
  }

  const shown = talking ? queue.slice(0, lineIndex + 1) : queue;

  return (
    <div className="mg-root">
      <div className="mg-head">
        <button className="mg-btn mg-back" onClick={onBack}><ArrowLeft size={16} />나가기</button>
        <div className="mg-case">
          <span className="mg-label">사건 기록 1224</span>
          <h2 className="mg-case-title">사라진 트리의 별</h2>
        </div>
        <div className="mg-progress">
          <div className="mg-clues">
            <span>단서 {progress.solved}/5</span>
            <span className="mg-clue-bar" aria-hidden="true">
              {CHAPTERS.map((c, i) => <span key={c.problemId} className={i < progress.solved ? 'on' : ''} />)}
            </span>
          </div>
          <Trust hearts={progress.hearts} />
        </div>
      </div>

      <div className="mg-body">
        {/* The detective (you) and the statement record */}
        <section className="mg-scene" aria-label="진술 기록">
          <div className="mg-detective">
            <div className="mg-detective-doll" aria-hidden="true"><ChibiPaperDoll equipped={myLook} /></div>
            <div className="mg-detective-meta">
              <span className="mg-label">담당 탐정</span>
              <div className="mg-detective-name">{myName}</div>
              <div className="mg-detective-note">{idleText}</div>
            </div>
          </div>
          <div className="mg-record">
            <div className="mg-record-log" aria-live="polite">
              {shown.length === 0 && <p className="mg-empty">아직 기록된 진술이 없어요.</p>}
              {shown.map((l, i) => (
                <div key={i} className={`mg-say ${talking && i === lineIndex ? 'now' : ''} ${l.who === CULPRIT && progress.confronted ? 'lie' : ''}`}>
                  <span className="mg-say-who">{nameOf(l.who)}</span>
                  <span className="mg-say-text">{l.text}</span>
                </div>
              ))}
            </div>
            {talking && (
              <button className="mg-btn mg-record-next" onClick={() => setLineIndex((i) => i + 1)}>
                {lineIndex < queue.length - 1 ? '다음 진술' : '기록 덮기'}
              </button>
            )}
          </div>
        </section>

        {/* Terminal / interrogation / accusation */}
        <section className="mg-desk">
          {stage === 'query' && (
            <>
              <div className="mg-desk-head">
                <span className="mg-label">단서 {progress.solved + 1}</span>
                <h3 className="mg-desk-title">{chapter.title}</h3>
              </div>
              <div className="mg-desk-body">
                <p className="mg-goal">{chapter.goal}</p>
                <div className="mg-tables">
                  {TABLES.map(([t, cols]) => <span key={t}><b>{t}</b>({cols})</span>)}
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
                <div className="mg-actions">
                  <button className="mg-btn mg-btn-primary" onClick={run} disabled={running || !code.trim()}>
                    <Play size={14} />{running ? '조회 중' : '조회하기'}
                  </button>
                  <button className="mg-btn" onClick={() => setShowHints((v) => !v)} aria-expanded={showHints}>
                    <NotebookPen size={14} />수사 메모
                  </button>
                  <span className="mg-cover-note">Ctrl+Enter로도 조회돼요.</span>
                </div>
                {showHints && <ul className="mg-hints">{problem.constraints.map((c) => <li key={c}>{c}</li>)}</ul>}
                {status && <p className={`mg-status ${status.ok ? 'ok' : 'bad'}`}>{status.text}</p>}
                {lastTable && <ResultTable table={lastTable} />}
              </div>
            </>
          )}

          {stage === 'confront' && (
            <>
              <div className="mg-desk-head">
                <span className="mg-label">심문</span>
                <h3 className="mg-desk-title">거짓말을 무너뜨려라</h3>
              </div>
              <div className="mg-desk-body">
                <p className="mg-goal">
                  세 사람 모두 “21시 30분부터 2층 자습실에 있었다”고 했어요. 아래 용의자 중 거짓말한 사람을 고르고,
                  그 말을 뒤집을 증거를 내미세요. 틀리면 신뢰도가 하나 줄어요.
                </p>
                <div className="mg-actions">
                  <button className="mg-btn mg-btn-primary" disabled={!selected || cleared(selected)} onClick={() => setPresenting(true)}>
                    <Gavel size={14} />{selected ? `${SUSPECT_BY_ID.get(selected)?.name}에게 증거 제시` : '용의자를 먼저 고르세요'}
                  </button>
                </div>
                {progress.results.wifi && <ResultTable table={progress.results.wifi} />}
              </div>
            </>
          )}

          {stage === 'accuse' && (
            <>
              <div className="mg-desk-head">
                <span className="mg-label">최종 추리</span>
                <h3 className="mg-desk-title">범인과 증거를 짝지어라</h3>
              </div>
              <div className="mg-desk-body">
                {([['culprit', 'culpritEv', '범인'], ['partner', 'partnerEv', '공범']] as const).map(([who, ev, label]) => (
                  <div key={who} className="mg-choice-group">
                    <span className="mg-label">{label}</span>
                    <div className="mg-choices">
                      {visible.filter((id) => !cleared(id)).map((id) => (
                        <button key={id} className={`mg-choice ${accuse[who] === id ? 'on' : ''}`} aria-pressed={accuse[who] === id}
                          onClick={() => setAccuse((a) => ({ ...a, [who]: id }))}>{SUSPECT_BY_ID.get(id)!.name}</button>
                      ))}
                    </div>
                    <span className="mg-label">{label}의 결정적 증거</span>
                    <div className="mg-choices">
                      {evidenceOwned.map((e) => {
                        const Icon = EVIDENCE_ICONS[e.id];
                        return (
                          <button key={e.id} className={`mg-choice ${accuse[ev] === e.id ? 'on' : ''}`} aria-pressed={accuse[ev] === e.id}
                            onClick={() => setAccuse((a) => ({ ...a, [ev]: e.id }))}><Icon size={14} />{e.name}</button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="mg-actions">
                  <button className="mg-btn mg-btn-accuse"
                    disabled={!accuse.culprit || !accuse.culpritEv || !accuse.partner || !accuse.partnerEv}
                    onClick={submitAccusation}>
                    범인을 지목한다
                  </button>
                </div>
              </div>
            </>
          )}

          {stage === 'done' && (
            <>
              <div className="mg-desk-head">
                <span className="mg-label">사건 종결</span>
                <h3 className="mg-desk-title">별은 제자리로 돌아왔다</h3>
              </div>
              <div className="mg-desk-body">
                <p className="mg-goal">
                  1만 4천 줄의 기록 속에서 WHERE, JOIN, 서브쿼리, LEFT JOIN, 셀프 조인으로 진실을 찾아냈어요.
                  추리 사건 5문제가 모두 푼 문제로 기록됐어요.
                </p>
                <div className="mg-actions">
                  <span className="mg-label">남은 신뢰도</span>
                  <Trust hearts={progress.hearts} />
                </div>
                <div className="mg-actions">
                  <button className="mg-btn" onClick={restart}><RotateCcw size={14} />처음부터 다시</button>
                  <button className="mg-btn mg-btn-primary" onClick={onBack}>나가기</button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Suspects and evidence */}
      <div className="mg-files">
        <div className="mg-file-row">
          <span className="mg-label">용의자</span>
          {visible.length === 0 ? (
            <span className="mg-empty">3층 출입 기록을 찾으면 용의자가 드러나요.</span>
          ) : (
            <div className="mg-chips">
              {visible.map((id) => {
                const s = SUSPECT_BY_ID.get(id)!;
                const off = cleared(id);
                const liar = id === CULPRIT && progress.confronted;
                return (
                  <button key={id} className={`mg-suspect ${selected === id ? 'on' : ''} ${off ? 'cleared' : ''} ${liar ? 'liar' : ''}`}
                    onClick={() => talkTo(id)} aria-pressed={selected === id}
                    aria-label={`${s.name}, ${s.className}${off ? ', 혐의 없음' : ''}${liar ? ', 거짓 진술' : ''}`}>
                    {s.name}<small>{s.className}</small>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="mg-file-row">
          <span className="mg-label">증거</span>
          <div className="mg-chips">
            {CHAPTERS.map((c, i) => {
              const Icon = EVIDENCE_ICONS[c.evidence.id];
              const no = String(i + 1).padStart(2, '0');
              return i < progress.solved ? (
                <button key={c.evidence.id} className={`mg-evidence ${newEvidence === c.evidence.id ? 'new' : ''}`}
                  onClick={() => setViewEvidence(c.evidence.id)}>
                  <span className="mg-evidence-no">{no}</span><Icon size={14} />{c.evidence.name}
                </button>
              ) : (
                <span key={c.evidence.id} className="mg-evidence locked"><span className="mg-evidence-no">{no}</span>미확보</span>
              );
            })}
          </div>
        </div>
      </div>

      {viewEvidence && (() => {
        const ev = CHAPTERS.find((c) => c.evidence.id === viewEvidence)!.evidence;
        const table = progress.results[ev.id];
        return (
          <div className="mg-overlay" onClick={() => setViewEvidence(null)}>
            <div className="mg-modal" role="dialog" aria-modal="true" aria-label={ev.name} onClick={(e) => e.stopPropagation()}>
              <span className="mg-label">증거</span>
              <h3>{ev.name}</h3>
              <p>{ev.summary}</p>
              {table && <ResultTable table={table} />}
              <div className="mg-modal-actions"><button className="mg-btn" onClick={() => setViewEvidence(null)}>닫기</button></div>
            </div>
          </div>
        );
      })()}

      {presenting && (
        <div className="mg-overlay" onClick={() => setPresenting(false)}>
          <div className="mg-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <span className="mg-label">증거 제시</span>
            <h3>{selected && SUSPECT_BY_ID.get(selected)?.name}에게 무엇을 보여 줄까요?</h3>
            <div className="mg-choices">
              {evidenceOwned.map((e) => {
                const Icon = EVIDENCE_ICONS[e.id];
                return <button key={e.id} className="mg-choice" onClick={() => present(e.id)}><Icon size={14} />{e.name}</button>;
              })}
            </div>
            <div className="mg-modal-actions"><button className="mg-btn" onClick={() => setPresenting(false)}>취소</button></div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="mg-overlay">
          <div className="mg-modal" role="alertdialog" aria-modal="true">
            <span className="mg-label">신뢰도 0</span>
            <h3>아무도 탐정의 말을 믿지 않아요</h3>
            <p>증거를 다시 정리하고 이 장면부터 다시 해 봐요. 모은 단서는 그대로 남아 있어요.</p>
            <div className="mg-modal-actions">
              <button className="mg-btn mg-btn-primary" onClick={() => { setGameOver(false); update({ hearts: MAX_HEARTS }); }}>다시 도전</button>
            </div>
          </div>
        </div>
      )}

      {climax && (
        <div className="mg-climax" onClick={endClimax} role="button" tabIndex={0} aria-label="계속하기"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') endClimax(); }}>
          <div className="mg-climax-me" aria-hidden="true"><ChibiPaperDoll equipped={myLook} /></div>
          <div className="mg-climax-words">
            <p className="mg-climax-line">범인은<br />바로 너야.</p>
            <div className="mg-climax-rule" />
            <div className="mg-climax-name">
              <strong>{SUSPECT_BY_ID.get(CULPRIT)!.name}</strong>
              <span className="mg-climax-stamp">범인</span>
              <strong>{SUSPECT_BY_ID.get(ACCOMPLICE)!.name}</strong>
              <span className="mg-climax-stamp">공범</span>
            </div>
          </div>
          <div className="mg-climax-tip">눌러서 계속</div>
        </div>
      )}
    </div>
  );
}
