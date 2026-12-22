import { useState, useEffect, useRef, Fragment } from 'react';
import { ChevronLeft, ChevronRight, Play, Send, RefreshCw, FileCode, Eye, CheckSquare, HelpCircle, AlertCircle, CheckCircle, XCircle, Star, BookOpen } from 'lucide-react';
import { problems as allProblems, needsPythonRuntime } from '../data/problems';
import type { Problem } from '../data/problems';
import { chapterForProblem } from '../utils/chapterLinks';
import { solutionExplanations } from '../data/solutionExplanations';
import { solutionCode } from '../data/solutionCode';
import { requiredKeywords, forbiddenKeywords } from '../data/requiredKeywords';
import { checkKeywords } from '../utils/checkKeywords';
import { decodeAnswer } from '../utils/answerObfuscation';
import { explainError } from '../utils/explainError';
import { runWebChecks } from '../utils/webChecks';
import { testLabel } from '../lib/pythonRuntime';
import { optionOrder } from '../utils/optionOrder';
import { sqlOrderMatters } from '../utils/grading';
import { pyDatasetById } from '../data/pyDatasets';
import { runRust } from '../lib/rustPlayground';
import { SQL_DATASETS, DEFAULT_SQL_DATASET } from '../data/sqlSeed';
import type { RunResponse, TestResult, PerfSpec } from '../hooks/usePyodide';
import type { SqlResultTable } from '../hooks/useSqlRunner';
import type { AltSolution } from '../data/altSolutions';
import { celebrate } from '../utils/celebrate';
import { problemXp } from '../utils/levels';
import { useAuth } from '../contexts/AuthContext';
import { loadDraft, saveDraft, clearDraft } from '../utils/codeDrafts';
import CodeEditor from './CodeEditor';
import type { EditorLanguage } from './CodeEditor';
import WebPreview from './WebPreview';
import OutputComparison from './OutputComparison';
import type { WebPreviewHandle } from './WebPreview';

interface ProblemWorkspaceProps {
  problem: Problem;
  onBack: () => void;
  onNextProblem?: () => void;
  onPrevProblem?: () => void;
  runPythonCode: (code: string, testCases?: { input: string; expected: string }[], testRunnerCode?: string, perf?: PerfSpec) => Promise<RunResponse>;
  runJsCode?: (code: string, testCases?: { input: string; expected: string }[], testRunnerCode?: string) => Promise<RunResponse>;
  runSqlCode?: (code: string, testCases?: { input: string; expected: string }[], testRunnerCode?: string, datasetId?: string, checkSql?: string, ignoreRowOrder?: boolean) => Promise<RunResponse>;
  isPyodideLoading: boolean;
  onMarkSolved: (problemId: string) => void;
  // Solved before this attempt: a re-solve earns no XP.
  isSolved?: boolean;
  isBookmarked?: boolean;
  onToggleReview?: (problemId: string) => void;
  onWrongAttempt?: (problemId: string) => void;
  backLabel?: string;
  /** Opens a guide chapter: the one this problem practises. */
  onOpenChapter?: (chapterId: string) => void;
}

export default function ProblemWorkspace({
  problem,
  onBack,
  onNextProblem,
  onPrevProblem,
  runPythonCode,
  runJsCode,
  runSqlCode,
  isPyodideLoading,
  onMarkSolved,
  isSolved = false,
  isBookmarked,
  onToggleReview,
  onWrongAttempt,
  backLabel = '목록으로 돌아가기',
  onOpenChapter,
}: ProblemWorkspaceProps) {
  const problemLanguage = problem.language || 'python';
  // The guide chapter behind this problem, offered up front and again,
  // more loudly, once an attempt has failed.
  const guideChapter = onOpenChapter ? chapterForProblem(problem, allProblems) : undefined;
  const [failedProblemId, setFailedProblemId] = useState<string | null>(null);
  const failedHere = failedProblemId === problem.id;
  const reportWrong = () => {
    setFailedProblemId(problem.id);
    onWrongAttempt?.(problem.id);
  };
  // HTML and CSS problems share one editor: a single index.html with the CSS
  // in its <style>, like a one-file Live Server page.
  const isWeb = problemLanguage === 'html' || problemLanguage === 'css';
  // Checks that describe themselves in words -- web checks, and plot checks
  // written as "<label>|<expression>" -- are listed with their labels
  // instead of as numbered PASS/FAIL tiles.
  const hasLabelledChecks = isWeb || problem.testRunnerCode === 'figure_check';
  const editorFileLabel =
    isWeb ? 'index.html (HTML · CSS 편집기)' :
    problemLanguage === 'sql' ? 'query.sql (SQL 편집기)' :
    problemLanguage === 'java' ? 'Main.java (자바 편집기)' :
    problemLanguage === 'js' ? 'main.js (자바스크립트 편집기)' :
    problemLanguage === 'rust' ? 'main.rs (Rust 편집기)' :
    'main.py (파이썬 편집기)';
  const editorPlaceholder =
    isWeb ? '여기에 HTML · CSS 코드를 직접 타이핑하여 작성하세요...' :
    problemLanguage === 'sql' ? '여기에 SQL 쿼리를 직접 타이핑하여 작성하세요...' :
    problemLanguage === 'java' ? '여기에 자바 코드를 직접 타이핑하여 작성하세요...' :
    problemLanguage === 'js' ? '여기에 자바스크립트 코드를 직접 타이핑하여 작성하세요...' :
    problemLanguage === 'rust' ? '여기에 Rust 코드를 직접 타이핑하여 작성하세요...' :
    '여기에 파이썬 코드를 직접 타이핑하여 작성하세요...';
  // JS runs natively in the browser (Web Worker), so unlike Pyodide it has no loading phase
  // Three runners, picked by the problem's language rather than by sniffing
  // the submitted code. SQL used to be detected with a startsWith() check on
  // the code itself, which mis-routed anything beginning with a comment.
  //
  // java/c problems are quiz/fill only and never reach a runner, so they fall
  // through to the Python one harmlessly.
  const executeCode =
    problemLanguage === 'js' && runJsCode ? runJsCode :
    problemLanguage === 'sql' && runSqlCode ? runSqlCode :
    // Rust runs remotely on the Rust Playground (src/lib/rustPlayground.ts).
    problemLanguage === 'rust' ? runRust :
    runPythonCode;

  // Only the Python runner has a multi-second wasm init to wait on. sql.js
  // loads in well under a second and does it on first run, so blocking the
  // button on it would be worse than letting the run show its own progress.
  // Same test App.tsx uses to decide whether to load Pyodide at all.
  const isRuntimeLoading = needsPythonRuntime(problem) ? isPyodideLoading : false;
  const previewRef = useRef<WebPreviewHandle>(null);

  // Drafts are per account. While the session is still being restored, the
  // last signed-in id stands in, so a refresh doesn't open the guest's copy.
  const { user, loading: isAuthLoading, logQuizMiss, logAnswerView } = useAuth();
  const draftScope = user?.id ?? ((isAuthLoading && localStorage.getItem('pyquests_last_user_id')) || 'guest');
  const [code, setCode] = useState<string>(() => loadDraft(draftScope, problem.id) ?? problem.initialCode ?? '');
  // Read by the problem-change effect below without re-running it: signing
  // in mid-problem must not reset the editor.
  const draftScopeRef = useRef(draftScope);
  draftScopeRef.current = draftScope;
  // True when the editor opened on a saved draft rather than the starter code.
  const [draftRestored, setDraftRestored] = useState(false);
  // Saves are debounced; this holds the one waiting so it can be flushed when
  // the page goes away (refresh, update reload) or the problem changes.
  const pendingDraftRef = useRef<{ scope: string; problemId: string; code: string; initialCode: string } | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushDraft = () => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    const pending = pendingDraftRef.current;
    pendingDraftRef.current = null;
    if (pending) saveDraft(pending.scope, pending.problemId, pending.code, pending.initialCode);
  };
  // Every edit goes through here rather than a [code] effect: the save is
  // tied to the problem the edit was made in, so switching problems can never
  // file one problem's code under the next one's id.
  const updateCode = (next: string) => {
    setCode(next);
    pendingDraftRef.current = { scope: draftScope, problemId: problem.id, code: next, initialCode: problem.initialCode || '' };
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(flushDraft, 400);
  };
  const resetCode = () => {
    const initial = problem.initialCode || '';
    if (code !== initial && code.trim() && !window.confirm('작성한 코드를 지우고 처음 코드로 되돌릴까요?')) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    pendingDraftRef.current = null;
    clearDraft(draftScope, problem.id);
    setCode(initial);
    setDraftRestored(false);
  };
  useEffect(() => {
    window.addEventListener('pagehide', flushDraft);
    return () => {
      window.removeEventListener('pagehide', flushDraft);
      flushDraft();
    };
  }, []);
  const [selectedQuizIndex, setSelectedQuizIndex] = useState<number | null>(null);
  const [fillText, setFillText] = useState<string>('');
  
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [consoleOutput, setConsoleOutput] = useState<string>('');
  // Structured SQL results, rendered as a real table instead of the
  // " | "-joined text. Grading still compares the text form (useSqlRunner's
  // toStdout), so the 36 stored expected outputs are untouched.
  const [sqlTables, setSqlTables] = useState<SqlResultTable[] | null>(null);
  // DDL/DML problems: the check query's result, which is what was graded.
  const [sqlCheckTables, setSqlCheckTables] = useState<SqlResultTable[] | null>(null);
  // Matplotlib figures from the last Python run, as base64 PNGs.
  const [plotImages, setPlotImages] = useState<string[]>([]);
  const [consoleError, setConsoleError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [hasTested, setHasTested] = useState<boolean>(false);
  const [workspaceSuccess, setWorkspaceSuccess] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<'desc' | 'editor'>('desc');
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  // Sticks once true for this problem-workspace session (doesn't reset on
  // toggling the panel closed) -- viewing the answer disqualifies this
  // attempt from counting toward solved/streak/leaderboard, so passing
  // afterward should still work as practice but not credit progress.
  const [viewedAnswer, setViewedAnswer] = useState<boolean>(false);
  // Passed, but after looking at the answer: tell them plainly it didn't count.
  // (Already solved before means it counted back then, so nothing to warn about.)
  const notCounted = viewedAnswer && !isSolved;
  // Passed in this session. workspaceSuccess clears with the toast, this doesn't.
  const [passedHere, setPassedHere] = useState(false);
  const solvedNow = isSolved || passedHere;
  // Advanced and challenge problems don't offer the answer code: at that level
  // it was being read instead of worked out. Once solved it's shown as the
  // model solution to compare against. The explanation stays either way.
  const hardProblem = problem.difficulty === 'advanced' || problem.difficulty === 'expert';
  const shownAnswer = hardProblem && !solvedNow ? undefined : solutionCode[problem.id];
  // "다른 풀이": other verified approaches, unlocked by solving. Loaded lazily
  // (the whole set is ~150KB) the first time a solved problem is open.
  const [alts, setAlts] = useState<AltSolution[] | null>(null);
  const [showAlts, setShowAlts] = useState(false);
  const [keywordWarning, setKeywordWarning] = useState<string | null>(null);
  // XP this success earned, for the toast. Set at the moment of success,
  // while isSolved still says whether it was solved before.
  const [xpGained, setXpGained] = useState(0);

  // Auto-scroll the console to the bottom whenever a run finishes, so the
  // error explanation (rendered last) is visible without the user having to
  // notice the box is scrollable and drag it down themselves.
  const consoleContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (consoleContainerRef.current) {
      consoleContainerRef.current.scrollTop = consoleContainerRef.current.scrollHeight;
    }
  }, [consoleOutput, consoleError, testResults]);

  // Helper to safely render inline code backticks & operators
  const renderFormattedText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            style={{
              fontFamily: 'var(--font-mono)',
              background: '#eef2ff',
              padding: '0.15rem 0.4rem',
              borderRadius: '2px',
              fontSize: '0.84em',
              color: '#0969da',
              fontWeight: '600',
              border: '1px solid #d0d7de',
              fontVariantLigatures: 'none',
              fontFeatureSettings: '"calt" 0, "liga" 0',
            }}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ fontWeight: '700', color: '#1a1a1a' }}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  // Descriptions are plain text with `code` / **bold**, plus markdown-style
  // tables (consecutive lines starting with "|") -- used to spell out column
  // names, types and values in the SQL DDL/DML problems.
  const renderDescription = (text: string) => {
    const blocks: { table: boolean; lines: string[] }[] = [];
    for (const line of text.split('\n')) {
      const table = line.trim().startsWith('|');
      const last = blocks[blocks.length - 1];
      if (last && last.table === table) last.lines.push(line);
      else blocks.push({ table, lines: [line] });
    }
    return blocks.map((b, bi) => {
      if (!b.table) return <Fragment key={bi}>{renderFormattedText(b.lines.join('\n'))}</Fragment>;
      const rows = b.lines
        .filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
        .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      const [head, ...body] = rows;
      return (
        <div key={bi} style={{ overflowX: 'auto', margin: '0.4rem 0', whiteSpace: 'normal' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: '0.8rem', minWidth: '60%' }}>
            <thead>
              <tr>
                {head.map((c, ci) => (
                  <th key={ci} style={{ textAlign: 'left', padding: '0.35rem 0.75rem', background: '#f4f4f6', borderBottom: '2px solid #1a1a1a', color: '#1a1a1a', fontWeight: 700, whiteSpace: 'nowrap' }}>{renderFormattedText(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci} style={{ padding: '0.3rem 0.75rem', borderBottom: '1px solid var(--border-subtle)', color: '#1a1a1a', fontFamily: ci === 0 ? 'var(--font-mono)' : undefined }}>{renderFormattedText(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    });
  };

  // Reset workspace state when problem changes
  useEffect(() => {
    flushDraft();
    const draft = problem.type === 'coding' ? loadDraft(draftScopeRef.current, problem.id) : null;
    setCode(draft ?? problem.initialCode ?? '');
    setDraftRestored(draft !== null);
    setSelectedQuizIndex(null);
    setFillText('');
    setConsoleOutput('');
    setConsoleError(null);
    setTestResults([]);
    setPlotImages([]);
    setSqlCheckTables(null);
    setHasTested(false);
    setWorkspaceSuccess(false);
    setShowExplanation(false);
    setPassedHere(false);
    setShowAlts(false);
  }, [problem]);

  useEffect(() => {
    if (workspaceSuccess) setPassedHere(true);
  }, [workspaceSuccess]);

  useEffect(() => {
    if (!solvedNow) return;
    let alive = true;
    import('../data/altSolutions')
      .then((m) => {
        if (alive) setAlts(m.altSolutions[problem.id] ?? []);
      })
      .catch(() => {
        if (alive) setAlts([]);
      });
    return () => {
      alive = false;
    };
  }, [solvedNow, problem.id]);

  // Auto-dismiss the success toast after a few seconds so it doesn't sit on
  // top of the "해설 보기" button (and other lower controls) indefinitely --
  // previously the only way to clear it was to navigate away entirely.
  useEffect(() => {
    if (!workspaceSuccess) return;
    const timer = setTimeout(() => setWorkspaceSuccess(false), 4500);
    return () => clearTimeout(timer);
  }, [workspaceSuccess]);

  // Quiz/fill problems have no CodeEditor to own a keymap, so once solved we
  // listen globally for the same Ctrl/Cmd+Enter shortcut coding problems use
  // and jump to the next problem. Coding problems handle this themselves via
  // handleEditorShortcut below, so skip here to avoid double-advancing.
  useEffect(() => {
    if (problem.type === 'coding') return;
    if (!workspaceSuccess || !onNextProblem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        onNextProblem();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [problem.type, workspaceSuccess, onNextProblem]);

  // Handle run/test action
  const handleRun = async () => {
    if (isRuntimeLoading) return;
    setIsRunning(true);
    setConsoleOutput(
      isWeb ? '화면을 검사하는 중...' :
      problemLanguage === 'js' ? '자바스크립트 코드를 실행 중...' :
      problemLanguage === 'sql' ? 'SQL 쿼리를 실행 중...' :
      problemLanguage === 'rust' ? 'Rust 실행 서버에서 컴파일하고 실행 중... (몇 초 걸려요)' :
      '파이썬 코드를 컴파일하고 실행 중...'
    );
    setConsoleError(null);
    setWorkspaceSuccess(false);
    setKeywordWarning(null);

    try {
      let codeToExecute = code;

      let res: RunResponse;
      if (isWeb) {
        // Render the exact code being submitted (not whatever the debounced
        // preview last showed), then inspect the page the browser built.
        const doc = await previewRef.current!.render(codeToExecute);
        const results = runWebChecks(doc, problem.webChecks ?? []);
        const passedCount = results.filter((r) => r.passed).length;
        res = {
          success: results.length > 0 && passedCount === results.length,
          stdout: `검사 ${results.length}개 중 ${passedCount}개 통과`,
          testResults: results,
        };
      } else {
        const decodedTestCases = problem.testCases?.map((tc) => ({
          ...tc,
          expected: decodeAnswer(tc.expected),
        }));
        const perfSpec = problem.perfTests?.length && solutionCode[problem.id]
          ? { calls: problem.perfTests, reference: solutionCode[problem.id] }
          : undefined;
        res = perfSpec
          ? await runPythonCode(codeToExecute, decodedTestCases, problem.testRunnerCode, perfSpec)
          : problemLanguage === 'sql' && runSqlCode
          ? await runSqlCode(codeToExecute, decodedTestCases, problem.testRunnerCode, problem.sqlDataset, problem.sqlCheck,
              !problem.sqlCheck && !sqlOrderMatters(solutionCode[problem.id]))
          : await executeCode(codeToExecute, decodedTestCases, problem.testRunnerCode);
      }
      // Only present when the SQL runner handled this problem.
      setSqlTables((res as { tables?: SqlResultTable[] }).tables ?? null);
      setSqlCheckTables((res as { checkTables?: SqlResultTable[] }).checkTables ?? null);
      setPlotImages(res.images ?? []);

      setConsoleOutput(res.stdout || (res.success ? '실행 완료 (출력값 없음)' : ''));
      if (res.error) {
        setConsoleError(res.error);
        setTestResults([]);
        reportWrong();
      } else if (res.testResults) {
        setTestResults(res.testResults);
        setHasTested(true);

        if (res.success) {
          const kwCheck = checkKeywords(codeToExecute, requiredKeywords[problem.id], forbiddenKeywords[problem.id]);
          if (!kwCheck.ok) {
            const bits: string[] = [];
            if (kwCheck.missingRequired.length > 0) {
              bits.push(`이 문제는 ${kwCheck.missingRequired.join(', ')}을(를) 사용해야 해요.`);
            }
            if (kwCheck.presentForbidden.length > 0) {
              bits.push(`이 문제는 ${kwCheck.presentForbidden.join(', ')}을(를) 사용하면 안 돼요.`);
            }
            setKeywordWarning(`출력은 맞았지만, 조건에 명시된 방식을 사용하지 않아서 해결로 인정되지 않았어요. ${bits.join(' ')}`);
          } else {
            setWorkspaceSuccess(true);
            setXpGained(!viewedAnswer && !isSolved ? problemXp(problem) : 0);
            if (!viewedAnswer) {
              onMarkSolved(problem.id);
            }
            // No party for a pass that won't count: the confetti is what
            // students read as "solved", not the toast's fine print.
            if (!viewedAnswer || isSolved) celebrate(100, 70);
          }
        } else {
          reportWrong();
        }
      }
    } catch (err: any) {
      setConsoleError(err.message || '실행 중 오류가 발생했습니다.');
      reportWrong();
    } finally {
      setIsRunning(false);
    }
  };

  // Ctrl/Cmd+Enter and Shift+Enter inside the editor normally (re-)run the
  // code. Once the problem is already solved, re-running is redundant, so
  // the same shortcut instead advances to the next problem.
  const renderSqlTable = (table: SqlResultTable, ti: number) => (
    <div key={ti} style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', minWidth: '100%' }}>
        <thead>
          <tr style={{ background: '#f4f4f6', borderBottom: '2px solid #1a1a1a' }}>
            {table.columns.map((col, ci) => (
              <th key={ci} style={{ padding: '0.4rem 0.75rem', textAlign: 'left', fontWeight: 700, color: '#1a1a1a', whiteSpace: 'nowrap' }}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, ri) => (
            <tr key={ri} style={{ borderBottom: '1px solid var(--border-subtle)', background: ri % 2 === 1 ? '#fafafa' : '#ffffff' }}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  style={{
                    padding: '0.35rem 0.75rem',
                    whiteSpace: 'nowrap',
                    // NULL is a marker, not a value -- dimmed so it
                    // doesn't read as the literal text "NULL".
                    color: cell === 'NULL' ? 'var(--text-muted)' : '#1a1a1a',
                    fontStyle: cell === 'NULL' ? 'italic' : 'normal',
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
        {table.rows.length}행
      </div>
    </div>
  );

  // The expected-vs-actual table needs more room than the 240px console.
  const correctnessResults = testResults.filter((r) => !r.perf);
  const perfResults = testResults.filter((r) => r.perf);
  const showsComparison = !hasLabelledChecks && problem.type === 'coding' && (correctnessResults.some((r) => !r.passed) || perfResults.length > 0);

  const handleEditorShortcut = () => {
    if (workspaceSuccess && onNextProblem) {
      onNextProblem();
    } else {
      handleRun();
    }
  };

  // Handle quiz submission
  const handleSubmitQuiz = () => {
    if (selectedQuizIndex === null) return;
    setHasTested(true);
    
    const correctIndex = problem.correctAnswerIndex ? parseInt(decodeAnswer(problem.correctAnswerIndex), 10) : NaN;
    if (selectedQuizIndex === correctIndex) {
      setWorkspaceSuccess(true);
      setConsoleOutput('정답입니다! 올바른 이론적 추론입니다. 🎉');
      setConsoleError(null);
      setXpGained(isSolved ? 0 : problemXp(problem));
      onMarkSolved(problem.id);
      celebrate(80, 60);
    } else {
      setWorkspaceSuccess(false);
      setConsoleError('오답입니다. 다시 한번 생각해 보세요!');
      reportWrong();
      // 대항전: a quiz only counts when the first pick was right.
      if (!isSolved) logQuizMiss(problem.id);
    }
  };

  // Handle fill-in-the-blank submission
  const handleSubmitFill = () => {
    if (!fillText.trim()) return;
    setHasTested(true);
    
    const decodedAnswerText = problem.correctAnswerText ? decodeAnswer(problem.correctAnswerText) : undefined;
    const isCorrect = fillText.trim().toLowerCase() === decodedAnswerText?.trim().toLowerCase();

    if (isCorrect) {
      setWorkspaceSuccess(true);
      setConsoleOutput(`정답입니다! 빈칸에 들어갈 코드는 '${decodedAnswerText}' 입니다. 🎉`);
      setConsoleError(null);
      setXpGained(isSolved ? 0 : problemXp(problem));
      onMarkSolved(problem.id);
      celebrate(80, 60);
    } else {
      setWorkspaceSuccess(false);
      setConsoleError(`오답입니다. '${fillText}'은(는) 올바른 식별자가 아닙니다. 제약 조건을 확인하세요.`);
      reportWrong();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1, height: '100%' }}>
      {/* Workspace Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <button
          onClick={onBack}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            transition: 'color 0.2s',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#1a1a1a')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ChevronLeft size={15} />
          {backLabel}
        </button>

        {/* Quick Prev / Next Navigation */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {onToggleReview && (
            <button
              onClick={() => onToggleReview(problem.id)}
              title={isBookmarked ? '오답노트에서 제거' : '오답노트에 추가'}
              style={{
                background: isBookmarked ? '#fff8e6' : '#ffffff',
                border: '1px solid',
                borderColor: isBookmarked ? '#e8a90c' : 'var(--border-subtle)',
                color: isBookmarked ? '#a66908' : 'var(--text-secondary)',
                padding: '0.35rem 0.6rem',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <Star size={14} fill={isBookmarked ? '#e8a90c' : 'none'} />
              {isBookmarked ? '복습 표시됨' : '복습 표시'}
            </button>
          )}
          {onPrevProblem && (
            <button
              onClick={onPrevProblem}
              style={{
                background: '#ffffff',
                border: '1px solid var(--border-subtle)',
                color: '#1a1a1a',
                padding: '0.35rem 0.75rem',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
              }}
            >
              <ChevronLeft size={14} /> 이전 문제
            </button>
          )}
          {onNextProblem && (
            <button
              onClick={onNextProblem}
              style={{
                background: '#1a1a1a',
                border: '1px solid #1a1a1a',
                color: '#ffffff',
                padding: '0.35rem 0.75rem',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
              }}
            >
              다음 문제 <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="mobile-workspace-tabs" style={{ display: 'none', marginBottom: '0.75rem', gap: '0.5rem' }}>
        <button
          onClick={() => setMobileTab('desc')}
          style={{
            flex: 1,
            padding: '0.65rem',
            fontSize: '0.8rem',
            fontWeight: '700',
            background: mobileTab === 'desc' ? '#1a1a1a' : '#ffffff',
            color: mobileTab === 'desc' ? '#ffffff' : '#1a1a1a',
            border: '1px solid #1a1a1a',
            borderRadius: '0px',
            cursor: 'pointer',
          }}
        >
          📖 문제 설명
        </button>
        <button
          onClick={() => setMobileTab('editor')}
          style={{
            flex: 1,
            padding: '0.65rem',
            fontSize: '0.8rem',
            fontWeight: '700',
            background: mobileTab === 'editor' ? '#1a1a1a' : '#ffffff',
            color: mobileTab === 'editor' ? '#ffffff' : '#1a1a1a',
            border: '1px solid #1a1a1a',
            borderRadius: '0px',
            cursor: 'pointer',
          }}
        >
          💻 코드 작성 & 실행
        </button>
      </div>

      {/* Main Grid: Description | Editor */}
      <div
        className="problem-workspace-split"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))',
          gap: '1.25rem',
          flex: 1,
          alignItems: 'stretch',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* Left Side: Description Panel */}
        <div
          className={`glass-card ${mobileTab === 'editor' ? 'mobile-tab-desc-hidden' : ''}`}
          style={{
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.75rem',
            overflowY: 'auto',
            height: '100%',
            borderRadius: '0px',
          }}
        >
          {/* Header */}
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span className={`badge badge-${problem.difficulty}`}>
                {problem.difficulty === 'basic' ? '기초' : problem.difficulty === 'intermediate' ? '중급' : problem.difficulty === 'advanced' ? '고급' : '챌린지'}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                {problem.category}
              </span>
              {guideChapter && (
                <button
                  type="button"
                  onClick={() => onOpenChapter?.(guideChapter.id)}
                  title="이 문제에 필요한 개념을 학습 가이드에서 봐요"
                  style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: 'none', padding: '0.2rem 0', fontSize: '0.75rem', fontWeight: 700, color: '#0969da', cursor: 'pointer', minWidth: 0 }}
                >
                  <BookOpen size={13} style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>가이드: {guideChapter.title}</span>
                </button>
              )}
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1a1a1a' }}>{problem.title}</h2>
          </div>

          {/* Problem Description */}
          <div>
            <h3 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#1a1a1a', letterSpacing: '0.05em' }}>
              문제 설명
            </h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
              {renderDescription(problem.description)}
            </div>
          </div>

          {/* SQL table reference: the dataset this problem runs on
              (src/data/sqlSeed.ts), so the columns and rows shown are exactly
              the ones the query sees. */}
          {problemLanguage === 'sql' && (
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#1a1a1a', letterSpacing: '0.05em' }}>
                테이블 구조
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {(SQL_DATASETS[problem.sqlDataset ?? DEFAULT_SQL_DATASET.id] ?? DEFAULT_SQL_DATASET).tables.map((t) => ({
                  name: t.name,
                  columns: t.columns.map((c) => c.split(' ')[0]).join(', '),
                  // "emp_id INT PRIMARY KEY" -> type "INT", key "PK"
                  types: t.columns.map((c) => {
                    const [, type = '', ...rest] = c.split(' ');
                    return rest.join(' ').includes('PRIMARY KEY') ? `${type} · PK` : type;
                  }),
                  // Big tables (the mystery's thousands of rows) show a preview.
                  rows: t.rows.slice(0, t.rows.length > 12 ? 5 : t.rows.length).map((r) => r.map((v) => (v === null ? 'NULL' : String(v)))),
                  hidden: t.rows.length > 12 ? t.rows.length - 5 : 0,
                })).map((table) => (
                  <div key={table.name} style={{ border: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
                    <div style={{ padding: '0.4rem 0.75rem', background: '#f4f4f6', fontSize: '0.75rem', fontWeight: '700', color: '#1a1a1a', fontFamily: 'var(--font-mono)' }}>
                      {table.name} ({table.columns})
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                      <thead>
                        <tr>
                          {table.columns.split(', ').map((col, ci) => (
                            <th key={col} style={{ textAlign: 'left', padding: '0.35rem 0.75rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', fontWeight: '600', whiteSpace: 'nowrap' }}>
                              {col}
                              {table.types[ci] && (
                                <span style={{ display: 'block', fontSize: '0.64rem', fontWeight: 500, color: '#0969da', letterSpacing: '0.02em' }}>{table.types[ci]}</span>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row, i) => (
                          <tr key={i}>
                            {row.map((cell, j) => (
                              <td key={j} style={{ padding: '0.3rem 0.75rem', color: cell === 'NULL' ? 'var(--text-muted)' : '#1a1a1a', fontStyle: cell === 'NULL' ? 'italic' : 'normal', whiteSpace: 'nowrap', borderBottom: i === table.rows.length - 1 ? 'none' : '1px solid var(--border-subtle)' }}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {table.hidden > 0 && (
                      <div style={{ padding: '0.35rem 0.75rem', fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
                        … 외 {table.hidden.toLocaleString()}행 (전체 {(table.hidden + 5).toLocaleString()}행)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CSV files this problem reads (src/data/pyDatasets.ts). Same
              look as the SQL table reference above: first rows, then how
              many more, plus the exact path to pass to read_csv. */}
          {problem.datasets && problem.datasets.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#1a1a1a', letterSpacing: '0.05em' }}>
                제공 데이터
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {problem.datasets.map((id) => {
                  const ds = pyDatasetById(id);
                  if (!ds) return null;
                  const [header, ...rows] = ds.csv.trim().split('\n').map((line) => line.split(','));
                  const shown = rows.slice(0, 5);
                  return (
                    <div key={id} style={{ border: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
                      <div style={{ padding: '0.4rem 0.75rem', background: '#f4f4f6', fontSize: '0.75rem', fontWeight: '700', color: '#1a1a1a', fontFamily: 'var(--font-mono)' }}>
                        {ds.path} <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>· {ds.title} — {ds.description}</span>
                      </div>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                        <thead>
                          <tr>
                            {header.map((col) => (
                              <th key={col} style={{ textAlign: 'left', padding: '0.35rem 0.75rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', fontWeight: '600', whiteSpace: 'nowrap' }}>
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map((row, i) => (
                            <tr key={i}>
                              {row.map((cell, j) => (
                                <td key={j} style={{ padding: '0.3rem 0.75rem', color: cell === '' ? 'var(--text-muted)' : '#1a1a1a', fontStyle: cell === '' ? 'italic' : 'normal', borderBottom: '1px solid var(--border-subtle)', whiteSpace: 'nowrap' }}>
                                  {cell === '' ? '(빈칸)' : cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{ padding: '0.35rem 0.75rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        … 외 {rows.length - shown.length}행 (전체 {rows.length}행) · <code style={{ fontFamily: 'var(--font-mono)' }}>pd.read_csv('{ds.path}')</code>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Constraints/Conditions */}
          <div>
            <h3 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#1a1a1a', letterSpacing: '0.05em' }}>
              제약 조건 (Constraints)
            </h3>
            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {problem.constraints.map((c, i) => (
                <li key={i}>{renderFormattedText(c)}</li>
              ))}
            </ul>
          </div>

          {/* Input/Output Examples */}
          {problem.examples && problem.examples.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.75rem', color: '#1a1a1a', letterSpacing: '0.05em' }}>
                입출력 예시
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {problem.examples.map((example, i) => (
                  <div
                    key={i}
                    style={{
                      background: '#f4f4f6',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '0px',
                      padding: '1rem',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem', fontSize: '0.78rem' }}>
                      <div style={{ flex: 1 }}>
                        <span style={{ color: 'var(--text-muted)', fontWeight: '700' }}>예시 입력:</span>
                        <pre style={{ fontFamily: 'var(--font-mono)', color: '#1a1a1a', marginTop: '0.25rem', whiteSpace: 'pre-wrap' }}>
                          {example.input}
                        </pre>
                      </div>
                      <div style={{ flex: 1 }}>
                        <span style={{ color: 'var(--text-muted)', fontWeight: '700' }}>예시 출력:</span>
                        <pre style={{ fontFamily: 'var(--font-mono)', color: '#0969da', marginTop: '0.25rem', whiteSpace: 'pre-wrap', fontWeight: '600' }}>
                          {example.output}
                        </pre>
                      </div>
                    </div>
                    {example.explanation && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                        <strong style={{ color: '#1a1a1a' }}>설명: </strong>
                        {example.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Action Area */}
        <div className={`problem-workspace-right ${mobileTab === 'desc' ? 'mobile-tab-editor-hidden' : ''}`} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%', minHeight: 0, overflowY: 'auto' }}>
          {/* Coding Challenge View */}
          {problem.type === 'coding' && (
            <div className="editor-frame" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              {/* Editor Header */}
              <div className="editor-tabs">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <FileCode size={14} style={{ color: '#8b5cf6' }} />
                  <span style={{ fontWeight: '600', color: '#ffffff' }}>{editorFileLabel}</span>
                </div>
                {draftRestored && (
                  <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: '#94a3b8' }}>
                    이전에 작성한 코드를 불러왔어요
                  </span>
                )}
                <button
                  onClick={resetCode}
                  title="작성한 코드를 지우고 처음 코드로 되돌려요"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    marginLeft: draftRestored ? '0.75rem' : 'auto',
                  }}
                >
                  <RefreshCw size={11} />
                  초기화
                </button>
              </div>

              {/* Editor Workspace */}
              <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative', background: 'transparent' }}>
                <CodeEditor
                  value={code}
                  onChange={updateCode}
                  language={isWeb ? 'html' : (problemLanguage as EditorLanguage)}
                  placeholder={editorPlaceholder}
                  disabled={isRuntimeLoading}
                  onSubmitShortcut={handleEditorShortcut}
                />
              </div>

              {isWeb && (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '180px', borderTop: '1px solid #1e1b2e' }}>
                  <div className="editor-tabs">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                      <Eye size={14} style={{ color: '#8b5cf6' }} />
                      <span style={{ fontWeight: '600', color: '#ffffff' }}>미리보기</span>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>입력하면 바로 바뀌어요</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, minHeight: 0 }}>
                    <WebPreview ref={previewRef} code={code} />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div
                style={{
                  padding: '0.85rem',
                  borderTop: '1px solid #1e1b2e',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                  background: '#0a080f',
                  flexShrink: 0,
                }}
              >
                <button
                  onClick={() => handleRun()}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1.2rem', fontSize: '0.78rem', background: '#0a080f', color: '#cbd5e1', borderColor: '#2e2d3d' }}
                  disabled={isRunning || isRuntimeLoading}
                  title={workspaceSuccess ? '다음 문제로 이동 (Ctrl + Enter 또는 Shift + Enter)' : '코드 실행 (Ctrl + Enter 또는 Shift + Enter)'}
                >
                  <Play size={14} />
                  코드 실행 <span style={{ fontSize: '0.68rem', opacity: 0.65, marginLeft: '0.2rem' }}>(Ctrl+Enter)</span>
                </button>
                <button
                  onClick={() => handleRun()}
                  className="btn-primary"
                  style={{ padding: '0.6rem 1.4rem', fontSize: '0.78rem', background: '#ffffff', color: '#000000', borderColor: '#ffffff' }}
                  disabled={isRunning || isRuntimeLoading}
                  title={workspaceSuccess ? '다음 문제로 이동 (Ctrl + Enter 또는 Shift + Enter)' : '제출하기 (Ctrl + Enter 또는 Shift + Enter)'}
                >
                  <Send size={14} />
                  제출하기
                </button>
              </div>
            </div>
          )}

          {/* Multiple Choice Quiz View */}
          {problem.type === 'quiz' && (
            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, borderRadius: '0px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                <HelpCircle size={16} style={{ color: '#1a1a1a' }} />
                <span style={{ fontWeight: '700' }}>이론 퀴즈</span>
              </div>

              <div style={{ fontSize: '0.9rem', fontWeight: '500', color: '#1a1a1a', whiteSpace: 'pre-line', lineHeight: '1.5' }}>
                {problem.quizQuestion}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {problem.quizOptions && optionOrder(problem.quizOptions.length, problem.id).map((index, position) => {
                  const option = problem.quizOptions![index];
                  const isSelected = selectedQuizIndex === index;
                  return (
                    <button
                      key={index}
                      onClick={() => {
                        setSelectedQuizIndex(index);
                        setHasTested(false);
                      }}
                      style={{
                        padding: '0.85rem 1rem',
                        textAlign: 'left',
                        fontSize: '0.82rem',
                        background: isSelected ? '#1a1a1a' : '#ffffff',
                        border: '1px solid',
                        borderColor: isSelected ? '#1a1a1a' : '#d9d9d9',
                        borderRadius: '0px',
                        color: isSelected ? '#ffffff' : '#1a1a1a',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <strong style={{ color: isSelected ? '#ffffff' : 'var(--text-secondary)', marginRight: '0.5rem' }}>
                        {position + 1}.
                      </strong>
                      {option}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
                <button
                  className="btn-primary"
                  onClick={handleSubmitQuiz}
                  disabled={selectedQuizIndex === null}
                >
                  <Send size={15} />
                  정답 확인
                </button>
              </div>
            </div>
          )}

          {/* Fill in the Blank View */}
          {problem.type === 'fill' && (
            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, borderRadius: '0px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                <CheckSquare size={16} style={{ color: '#1a1a1a' }} />
                <span style={{ fontWeight: '700' }}>빈칸 완성하기</span>
              </div>

              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                아래 코드 블록의 빈칸에 적절한 코드를 입력하여 전체 프로그램이 정상 동작하도록 하세요.
              </div>

              <pre
                style={{
                  background: '#f4f4f6',
                  padding: '1rem',
                  borderRadius: '0px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.88rem',
                  lineHeight: '1.6',
                  color: '#1a1a1a',
                  border: '1px solid var(--border-subtle)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {problem.fillQuestion?.split('_____').map((part, i, arr) => (
                  <Fragment key={i}>
                    {part}
                    {i < arr.length - 1 && (
                      <span
                        style={{
                          background: 'rgba(0, 0, 0, 0.08)',
                          borderBottom: '2px solid #1a1a1a',
                          padding: '0 0.4rem',
                          color: '#1a1a1a',
                          fontWeight: '700',
                        }}
                      >
                        {fillText || '_____'}
                      </span>
                    )}
                  </Fragment>
                ))}
              </pre>

              {/* Blank input form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>빈칸 입력</label>
                <input
                  type="text"
                  placeholder={problem.placeholderText || '답안 입력...'}
                  value={fillText}
                  onChange={(e) => {
                    setFillText(e.target.value);
                    setHasTested(false);
                  }}
                  className="glass-input"
                  style={{ width: '100%', fontFamily: 'var(--font-mono)', height: '38px', padding: '0 0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
                <button
                  className="btn-primary"
                  onClick={handleSubmitFill}
                  disabled={!fillText.trim()}
                >
                  <Send size={15} />
                  정답 확인
                </button>
              </div>
            </div>
          )}

          {/* Test Case Outputs & Web Console */}
          <div className="terminal-frame" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', minHeight: '120px', maxHeight: plotImages.length > 0 ? '640px' : showsComparison ? '480px' : '240px', flexShrink: 0, overflowY: 'auto' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>실행 콘솔 & 테스트 검증 결과</span>
            
            {/* Terminal Panel */}
            <div ref={consoleContainerRef} className="console-container" style={{ flex: 1, padding: '0.5rem 0' }}>
              {isRuntimeLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-yellow)', fontSize: '0.8rem' }}>
                  <RefreshCw size={12} className="pulse-glow" style={{ animation: 'spin 2s linear infinite' }} />
                  파이썬 WebAssembly 런타임을 로딩 중입니다...
                </div>
              )}
              {!isRuntimeLoading && !hasTested && consoleOutput === '' && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  <span className="console-prompt">&gt;</span> 코드를 실행하면 여기에 출력 및 채점 로그가 나타납니다.
                </div>
              )}
              {sqlTables && sqlTables.length > 0 && (
                <div style={{ marginBottom: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {sqlTables.map((table, ti) => (
                    renderSqlTable(table, ti)
                  ))}
                </div>
              )}
              {sqlCheckTables && problem.sqlCheck && (
                <div style={{ marginBottom: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: sqlTables?.length ? '1px solid var(--border-subtle)' : 'none', paddingTop: sqlTables?.length ? '0.6rem' : 0 }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: '#1a1a1a' }}>확인 쿼리 결과</strong> — 내 코드를 실행한 뒤 이 쿼리로 표를 확인해서 채점해요
                    <code style={{ display: 'block', marginTop: '0.25rem', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#1a1a1a', whiteSpace: 'pre-wrap' }}>{problem.sqlCheck}</code>
                  </div>
                  {sqlCheckTables.length > 0
                    ? sqlCheckTables.map((table, ti) => renderSqlTable(table, ti))
                    : <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>결과가 0줄이에요.</div>}
                </div>
              )}
              {consoleOutput && !sqlTables?.length && !sqlCheckTables && (
                <div className="console-stdout" style={{ fontSize: '0.8rem', color: '#1a1a1a' }}>
                  {consoleOutput.split('\n').map((line, idx) => (
                    <div key={idx}><span className="console-prompt">&gt;</span> {line}</div>
                  ))}
                </div>
              )}
              {plotImages.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: '0.5rem 0' }}>
                  {plotImages.map((b64, i) => (
                    <img
                      key={i}
                      src={`data:image/png;base64,${b64}`}
                      alt={`그래프 ${i + 1}`}
                      style={{ maxWidth: '100%', border: '1px solid var(--border-subtle)', background: '#ffffff' }}
                    />
                  ))}
                </div>
              )}
              {consoleError && (
                <div className="console-error" style={{ whiteSpace: 'pre-wrap', marginTop: '0.35rem', fontSize: '0.8rem' }}>
                  <AlertCircle size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                  {consoleError}
                </div>
              )}
              {consoleError && explainError(consoleError) && (
                <div
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.7rem 0.9rem',
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    fontSize: '0.78rem',
                    color: '#1a1a1a',
                    lineHeight: '1.55',
                  }}
                >
                  💡 {explainError(consoleError)}
                </div>
              )}
              {keywordWarning && (
                <div
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.7rem 0.9rem',
                    background: '#fff5f5',
                    border: '1px solid #f3c6c6',
                    fontSize: '0.78rem',
                    color: '#1a1a1a',
                    lineHeight: '1.55',
                  }}
                >
                  <AlertCircle size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                  {keywordWarning}
                </div>
              )}
            </div>

            {/* Web checks: each one is a requirement in words, so list them
                rather than the numbered PASS/FAIL tiles below. */}
            {hasLabelledChecks && problem.type === 'coding' && testResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.76rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem' }}>
                {testResults.map((tr, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', color: '#1a1a1a' }}>
                    {tr.passed ? (
                      <CheckCircle size={13} style={{ color: '#1a7f37', flexShrink: 0, marginTop: '0.15rem' }} />
                    ) : (
                      <XCircle size={13} style={{ color: '#cf222e', flexShrink: 0, marginTop: '0.15rem' }} />
                    )}
                    <span>
                      {renderFormattedText(testLabel(tr.input))}
                      {!tr.passed && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: '0.4rem' }}>지금: {tr.actual}</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Test Cases Table (only for coding challenges) */}
            {!hasLabelledChecks && problem.type === 'coding' && testResults.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                  gap: '0.4rem',
                  fontSize: '0.72rem',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '0.5rem',
                }}
              >
                {correctnessResults.map((tr, i) => (
                  <div
                    key={i}
                    style={{
                      background: tr.passed ? '#f4fbf7' : '#fff5f5',
                      border: tr.passed ? '1px solid #1a1a1a' : '1px solid #cf222e',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '0px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>TEST {i + 1}</span>
                      <span style={{ fontWeight: '700', color: '#1a1a1a' }}>결과: {tr.passed ? 'PASS' : 'FAIL'}</span>
                    </div>
                    {tr.passed ? (
                      <CheckCircle size={13} style={{ color: '#1a1a1a' }} />
                    ) : (
                      <XCircle size={13} style={{ color: '#cf222e' }} />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 효율성 테스트: shown once correctness passed (they only run
                then), with the time against the device-relative limit. */}
            {perfResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)' }}>효율성 테스트</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem', fontSize: '0.72rem' }}>
                  {perfResults.map((tr, i) => {
                    const p = tr.perf!;
                    const label =
                      p.status === 'ok' ? `통과 (${p.ms.toLocaleString()}ms)` :
                      p.status === 'timeout' ? `시간 초과 (${(p.limitMs / 1000).toFixed(1)}초 넘음)` :
                      p.status === 'wrong' ? '결과가 틀림' : '실행 오류';
                    return (
                      <div key={i} style={{ background: tr.passed ? '#f4fbf7' : '#fff5f5', border: tr.passed ? '1px solid #1a1a1a' : '1px solid #cf222e', padding: '0.35rem 0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>효율성 {i + 1}</span>
                          <span style={{ fontWeight: '700', color: '#1a1a1a' }}>{label}</span>
                        </div>
                        {tr.passed ? <CheckCircle size={13} style={{ color: '#1a1a1a' }} /> : <XCircle size={13} style={{ color: '#cf222e' }} />}
                      </div>
                    );
                  })}
                </div>
                {perfResults.some((r) => r.perf?.status === 'timeout') && (
                  <div style={{ fontSize: '0.76rem', color: '#1a1a1a', lineHeight: 1.55, padding: '0.6rem 0.8rem', background: '#fffbeb', border: '1px solid #fde68a' }}>
                    정답은 맞지만 입력이 커지면 너무 느려요. 반복문 안에서 리스트를 처음부터 다시 훑거나(<code>in</code>, <code>count</code>, 슬라이싱), 이중 반복문을 쓰고 있지 않은지 확인해 보세요. 딕셔너리·집합으로 바꾸거나 한 번 훑으면서 계산하는 방법을 생각해 보세요.
                  </div>
                )}
                {perfResults.some((r) => r.perf?.status === 'error') && (
                  <div style={{ fontSize: '0.76rem', color: '#1a1a1a', lineHeight: 1.55 }}>
                    큰 입력에서 오류가 났어요: <code>{perfResults.find((r) => r.perf?.status === 'error')?.actual}</code>
                    {perfResults.some((r) => r.perf?.status === 'error' && /RecursionError/.test(r.actual)) && ' — 재귀가 너무 깊어요. 반복문으로 바꿔 보세요.'}
                  </div>
                )}
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  시간 제한은 이 기기에서 잰 기준 풀이 시간의 30배예요 (최소 1초, 최대 5초).
                </span>
              </div>
            )}
            {!!problem.perfTests?.length && correctnessResults.length > 0 && perfResults.length === 0 && (
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                정확성 테스트를 모두 통과하면 효율성 테스트(큰 입력, 시간 제한)를 실행해요.
              </span>
            )}

            {/* Where a failed output-graded run went wrong. Labelled checks
                (web, plots) already say which condition failed. */}
            {!hasLabelledChecks && problem.type === 'coding' && correctnessResults.length > 0 && (
              <OutputComparison results={correctnessResults} />
            )}

            {failedHere && guideChapter && !solvedNow && !workspaceSuccess && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', padding: '0.6rem 0.8rem', background: '#f0f6ff', border: '1px solid #b6d4fe', fontSize: '0.78rem', lineHeight: 1.55, color: '#1a1a1a' }}>
                <BookOpen size={15} style={{ color: '#0969da', flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: '12rem' }}>
                  막혔다면 정답을 보기 전에 <b>「{guideChapter.title}」</b> 챕터를 다시 읽어 보세요. 이 문제에 필요한 개념이 있어요.
                </span>
                <button
                  type="button"
                  onClick={() => onOpenChapter?.(guideChapter.id)}
                  style={{ background: '#0969da', color: '#ffffff', border: 'none', padding: '0.4rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  챕터 열기
                </button>
              </div>
            )}

            {(solutionExplanations[problem.id] || shownAnswer || (solvedNow && alts?.length)) && (
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {solutionExplanations[problem.id] && (
                    <button
                      onClick={() => setShowExplanation((prev) => !prev)}
                      style={{
                        background: 'transparent',
                        border: '1px solid #8250df',
                        color: '#8250df',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      💡 {showExplanation ? '해설 접기' : '해설 보기'}
                    </button>
                  )}
                  {shownAnswer && (
                    <button
                      onClick={() => {
                        // Ask before the first look at an unsolved problem: seeing the
                        // answer is what stops the pass from counting, and students
                        // kept finding that out only after they'd passed.
                        if (!showAnswer && !viewedAnswer && !solvedNow && !workspaceSuccess) {
                          const ok = window.confirm(
                            '정답 코드를 보면, 이번에 이 문제를 맞혀도 해결 기록에 반영되지 않아요.\n\n(목록으로 나갔다가 다시 들어와서 정답을 보지 않고 풀면 인정돼요.)\n\n그래도 정답 코드를 볼까요?'
                          );
                          if (!ok) return;
                        }
                        setShowAnswer((prev) => !prev);
                        if (!viewedAnswer && !solvedNow) logAnswerView(problem.id);
                        setViewedAnswer(true);
                      }}
                      style={{
                        background: 'transparent',
                        border: '1px solid #1a7f37',
                        color: '#1a7f37',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      📄 {showAnswer ? '정답 코드 접기' : hardProblem ? '모범 풀이 보기' : '정답 코드 보기'}
                    </button>
                  )}
                  {solvedNow && alts && alts.length > 0 && (
                    <button
                      onClick={() => setShowAlts((prev) => !prev)}
                      style={{
                        background: 'transparent',
                        border: '1px solid #0969da',
                        color: '#0969da',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      🔀 {showAlts ? '다른 풀이 접기' : `다른 풀이 ${alts.length}개`}
                    </button>
                  )}
                </div>
                {showExplanation && solutionExplanations[problem.id] && (
                  <div
                    style={{
                      padding: '0.85rem 1rem',
                      background: '#faf5ff',
                      border: '1px solid #e2d4fb',
                      fontSize: '0.8rem',
                      color: '#1a1a1a',
                      lineHeight: '1.6',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {solutionExplanations[problem.id]}
                  </div>
                )}
                {showAnswer && shownAnswer && (
                  <pre
                    style={{
                      margin: 0,
                      padding: '0.85rem 1rem',
                      background: '#f0fbf4',
                      border: '1px solid #c8e9d3',
                      fontSize: '0.78rem',
                      color: '#1a1a1a',
                      lineHeight: '1.6',
                      overflowX: 'auto',
                      fontFamily: 'var(--font-mono, monospace)',
                      whiteSpace: 'pre',
                    }}
                  >
                    {shownAnswer}
                  </pre>
                )}
                {showAlts && alts && alts.length > 0 && (
                  <div className="alt-solutions">
                    <p className="alt-solutions-lead">
                      맞혔으니 열렸어요. 같은 문제를 다르게 푼 방법이에요 — 모두 이 문제의 채점을 통과한 코드예요.
                    </p>
                    {alts.map((a, i) => (
                      <div key={i} className="alt-solution">
                        <div className="alt-solution-head">
                          <strong>{a.title}</strong>
                          <button
                            type="button"
                            className="alt-solution-try"
                            title="에디터에 이 풀이를 넣어 직접 실행해 봐요 (지금 코드는 바뀌어요)"
                            onClick={() => {
                              if (code.trim() && code !== problem.initialCode && !window.confirm('에디터의 지금 코드를 이 풀이로 바꿀까요?')) return;
                              updateCode(a.code);
                              setMobileTab('editor');
                            }}
                          >
                            에디터로 가져오기
                          </button>
                        </div>
                        <p className="alt-solution-note">{a.note}</p>
                        <pre className="alt-solution-code">{a.code}</pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Success Modal / Banner */}
      {workspaceSuccess && (
        <div className={notCounted ? 'slide-up-toast slide-up-toast-warn' : 'slide-up-toast'}>
          {notCounted ? (
            <>
              <span style={{ fontSize: '1.6rem' }}>⚠️</span>
              <div style={{ color: '#1a1a1a', maxWidth: '460px' }}>
                <strong style={{ display: 'block', fontSize: '1rem', fontWeight: 800, color: '#9a3412', marginBottom: '0.2rem' }}>
                  정답이지만, 해결 기록에는 들어가지 않았어요
                </strong>
                <span style={{ fontSize: '0.84rem', lineHeight: 1.5 }}>
                  정답 코드를 본 뒤에 풀어서 인정되지 않아요. <b>목록으로 나갔다가 이 문제를 다시 열고, 정답을 보지 않고 풀면</b> 인정돼요.
                </span>
              </div>
            </>
          ) : (
            <>
              <span style={{ fontSize: '1.25rem' }}>✨</span>
              <div style={{ color: '#1a1a1a' }}>
                <strong style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                  Congratulations! Clear!
                  {xpGained > 0 && (
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#ffffff', background: '#1a7f37', padding: '0.1rem 0.4rem', textTransform: 'none' }}>
                      +{xpGained} XP
                    </span>
                  )}
                </strong>
                <span style={{ fontSize: '0.75rem', opacity: 0.8, color: 'var(--text-secondary)' }}>
                  해당 문제가 성공적으로 해결되었습니다.
                </span>
              </div>
            </>
          )}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {onNextProblem && (
              <button
                onClick={onNextProblem}
                className="btn-primary"
                title="다음 문제로 이동 (Ctrl + Enter)"
                style={{
                  padding: '0.5rem 1rem',
                  fontSize: '0.75rem',
                }}
              >
                다음 문제 풀기 <span style={{ fontSize: '0.68rem', opacity: 0.65, marginLeft: '0.2rem' }}>(Ctrl+Enter)</span>
              </button>
            )}
            <button
              onClick={onBack}
              className="btn-secondary"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.75rem',
                background: '#ffffff',
                color: '#1a1a1a',
                borderColor: '#1a1a1a',
              }}
            >
              목록으로
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

