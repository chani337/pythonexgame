import React, { useState, useEffect, useRef } from 'react';
import { docChapters } from '../data/docs';
import type { DocCategory } from '../data/docs';
import { runRust } from '../lib/rustPlayground';
import type { DocChapter } from '../data/docs';
import type { RunResponse } from '../hooks/usePyodide';
import type { SqlResultTable } from '../hooks/useSqlRunner';
import { optionOrder } from '../utils/optionOrder';
import { BookOpen, Play, Share2, AlertCircle, RefreshCw, PanelLeftClose, PanelLeftOpen, Maximize2, Minimize2, Sparkles, CheckCircle2, Circle, HelpCircle, X, Search, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { chapterQuizzes, quizAnswerId } from '../data/chapterQuizzes';
import type { Problem } from '../data/problems';

interface DocsViewerProps {
  runPythonCode: (code: string) => Promise<RunResponse>;
  /** SQL chapters' example cells run here (sql.js), not through Python. */
  runSqlCode?: (code: string) => Promise<RunResponse & { tables?: SqlResultTable[] }>;
  isPyodideLoading: boolean;
  onExportToSandbox: (code: string) => void;
  problems: Problem[];
  onSelectProblem: (problem: Problem) => void;
  /**
   * Which language tab to open, from the URL (/docs/css). Undefined means
   * "whatever was last open", which is what this component did on its own
   * before routing existed.
   */
  category?: DocCategory;
  /** Reports a tab change up so the address bar follows it. */
  onCategoryChange?: (category: DocCategory) => void;
}

// Re-exported so existing imports from this module keep working; the type is
// defined alongside the chapter data in src/data/docs.ts.
export type { DocCategory };

// Category tabs for the 학습 가이드. `label` is shown in the normal layout's tab
// row, `shortLabel` in focus mode and the TOC heading, and the colors theme the
// tab when it's the active one.
const DOC_CATEGORIES: {
  key: DocCategory;
  label: string;
  shortLabel: string;
  accent: string;
  border: string;
  activeText: string;
  shadow: string;
}[] = [
  { key: 'python', label: '파이썬 (Python)', shortLabel: '파이썬', accent: '#1a1a1a', border: '#1a1a1a', activeText: '#ffffff', shadow: 'rgba(0,0,0,0.15)' },
  { key: 'sql', label: 'SQL 데이터베이스 (Database)', shortLabel: 'SQL', accent: '#0969da', border: '#0969da', activeText: '#ffffff', shadow: 'rgba(9,105,218,0.2)' },
  { key: 'algorithm', label: '알고리즘 (코딩테스트)', shortLabel: '알고리즘', accent: '#1a7f37', border: '#1a7f37', activeText: '#ffffff', shadow: 'rgba(26,127,55,0.2)' },
  { key: 'ml', label: '머신러닝 (복습)', shortLabel: '머신러닝', accent: '#c2410c', border: '#c2410c', activeText: '#ffffff', shadow: 'rgba(194,65,12,0.2)' },
  { key: 'rust', label: 'Rust', shortLabel: 'Rust', accent: '#b23a17', border: '#b23a17', activeText: '#ffffff', shadow: 'rgba(178,58,23,0.2)' },
  { key: 'llm', label: 'LLM · RAG', shortLabel: 'LLM·RAG', accent: '#7c3aed', border: '#7c3aed', activeText: '#ffffff', shadow: 'rgba(124,58,237,0.2)' },
  { key: 'java', label: '자바 (Java)', shortLabel: 'Java', accent: '#b07219', border: '#b07219', activeText: '#ffffff', shadow: 'rgba(176,114,25,0.2)' },
  { key: 'c', label: 'C 언어', shortLabel: 'C', accent: '#5c6bc0', border: '#5c6bc0', activeText: '#ffffff', shadow: 'rgba(92,107,192,0.25)' },
  { key: 'html', label: 'HTML', shortLabel: 'HTML', accent: '#e34f26', border: '#e34f26', activeText: '#ffffff', shadow: 'rgba(227,79,38,0.25)' },
  { key: 'css', label: 'CSS & Tailwind', shortLabel: 'CSS', accent: '#1572b6', border: '#1572b6', activeText: '#ffffff', shadow: 'rgba(21,114,182,0.25)' },
  { key: 'js', label: '자바스크립트 (JS)', shortLabel: 'JS', accent: '#f0db4f', border: '#d4b83a', activeText: '#1a1a1a', shadow: 'rgba(212,184,58,0.3)' },
];

const DOC_CATEGORY_TITLES: Record<DocCategory, string> = {
  python: '파이썬 학습 가이드',
  sql: 'SQL 데이터베이스 학습 가이드',
  algorithm: '알고리즘 학습 가이드',
  ml: '머신러닝 복습 가이드',
  rust: 'Rust 학습 가이드',
  llm: 'LLM · RAG 학습 가이드',
  java: 'Java 학습 가이드',
  js: '자바스크립트 학습 가이드',
  c: 'C 언어 학습 가이드',
  html: 'HTML 학습 가이드',
  css: 'CSS 학습 가이드',
};

const DOC_CATEGORY_DESCRIPTIONS: Record<DocCategory, string> = {
  python: 'Jupyter Notebook 기반 핵심 파트별 문서를 열람하고 파이썬 & SQL 예제 코드를 즉석에서 실행해 보세요.',
  sql: 'Jupyter Notebook 기반 핵심 파트별 문서를 열람하고 파이썬 & SQL 예제 코드를 즉석에서 실행해 보세요.',
  algorithm: '시간복잡도부터 정렬, 해시, 스택·큐, 이분탐색, 재귀, 그리디, DP, 그래프까지 코딩테스트에 나오는 순서대로 정리했어요. 예제는 파이썬으로, 바로 실행해 볼 수 있어요.',
  rust: '설치와 cargo부터 변수, 함수, 소유권과 빌림, 구조체, enum과 match, 에러 처리, 컬렉션, 트레이트, 반복자, 수명까지 정리했어요. 예제는 「실행하기」로 Rust 공식 온라인 실행기에서 바로 돌려 볼 수 있어요(인터넷 연결 필요).',
  ml: '머신러닝 개요부터 KNN, 결정 트리, 앙상블, 선형 회귀, 선형 분류와 평가 지표까지 복습용으로 정리했어요. sklearn 코드는 읽기용이고, 거리·지니 지수·경사하강법·정밀도 같은 계산은 「실행하기」로 직접 해 볼 수 있어요.',
  llm: 'LLM이 무엇인지부터 RAG 구축(청킹·임베딩·하이브리드 검색·리랭킹·평가), 공부 순서, 모델별 특징, 꼭 읽을 논문까지 정리했어요. 코사인 유사도·RRF·어텐션 같은 핵심 계산은 바로 실행해 볼 수 있어요.',
  java: '자바 기초 문법부터 객체지향까지 핵심 파트별 문서를 열람해 보세요. (자바는 예제 코드 실행 없이 읽기 전용으로 제공됩니다.)',
  js: '변수부터 비동기까지 핵심 파트별 문서를 열람해 보세요. (자바스크립트도 "문제 학습" 페이지에서 실제로 실행 및 채점할 수 있어요!)',
  c: '변수와 자료형부터 포인터, 구조체, 파일 입출력까지 핵심 파트별 문서를 열람해 보세요. (C는 예제 코드 실행 없이 읽기 전용으로 제공됩니다.)',
  html: '문서 구조부터 텍스트, 목록/표, 링크/미디어, 폼, 시맨틱 태그까지 역할별로 정리했어요. 각 챕터의 실습 코드를 .html 파일로 저장해 브라우저에서 바로 확인해 보세요.',
  css: '선택자와 박스 모델부터 Flexbox, Grid, 애니메이션까지의 기본기와 Tailwind CSS, Sass, CSS Modules, Bootstrap 같은 여러 CSS 작성 방식을 정리했어요.',
};

// Suggests practice problems related to a chapter by matching keywords extracted
// from the chapter title against each problem's category/title, scoped to the
// same language. Best-effort: chapters with no matching problems (e.g. the
// NumPy/Pandas/ML chapters) simply show no related-problems section.
const ALGO_CHAPTER_PROBLEM_CATEGORIES: Record<string, string[]> = {
  ALGO_1_BASICS: ['실전'],
  ALGO_2_ARRAY_STRING: ['배열', '문자열', '누적합'],
  ALGO_3_SORT: ['정렬'],
  ALGO_4_HASH: ['해시맵'],
  ALGO_5_STACK_QUEUE: ['스택', '큐'],
  ALGO_6_TWO_POINTER: ['투포인터', '슬라이딩윈도우'],
  ALGO_7_BINARY_SEARCH: ['이분탐색'],
  ALGO_8_RECURSION: ['재귀', '백트래킹'],
  ALGO_9_GREEDY: ['그리디'],
  ALGO_10_DP: ['DP'],
  ALGO_11_GRAPH: ['그래프'],
  ALGO_12_EXTRA: ['트라이', '비트조작', '실전'],
};

const SQL_CHAPTER_PROBLEM_CATEGORIES: Record<string, string[]> = {
  SQL_1_SELECT: ['SELECT'],
  SQL_2_WHERE: ['WHERE', 'CASE WHEN'],
  SQL_4_ORDER_BY: ['ORDER BY', 'ORDER BY/FETCH FIRST'],
  SQL_3_SELECT_NULL: ['NULL 처리'],
  SQL_5_GROUP_BY: ['GROUP BY', '집계함수'],
  SQL_7_JOIN: ['JOIN'],
  SQL_8_SUBQUERY: ['서브쿼리'],
  SQL_9_SET_OPERATOR: ['집합연산자'],
  SQL_10_WINDOW_FUNCTION: ['윈도우함수'],
  SQL_12_DDL_DML: ['DML', 'DDL'],
  SQL_13_CTE_TCL_DCL: ['재귀CTE'],
};

// Rust: by the problem categories in rust/problems.md.
const RUST_CHAPTER_PROBLEM_CATEGORIES: Record<string, string[]> = {
  RUST_1_START: ['Rust 소개', '변수와 출력'],
  RUST_2_VARIABLES: ['변수와 가변성', '자료형'],
  RUST_3_FUNCTIONS: ['함수', '제어문', '반복문'],
  RUST_4_OWNERSHIP: ['소유권'],
  RUST_5_BORROWING: ['빌림과 참조'],
  RUST_6_STRUCTS: ['구조체'],
  RUST_7_ENUMS: ['enum과 match', 'Option과 Result'],
  RUST_8_ERRORS: ['Option과 Result'],
  RUST_9_COLLECTIONS: ['컬렉션'],
  RUST_10_TRAITS: ['트레이트'],
  RUST_11_ITERATORS: ['반복자와 클로저'],
  RUST_12_LIFETIMES: ['수명', '챌린지'],
};

function getRelatedProblems(chapter: DocChapter, allProblems: Problem[]): Problem[] {
  // HTML/CSS problem categories are written to appear verbatim in their
  // chapter's title ('폼' in "HTML 5. 폼(Form) 태그 총정리"), because the
  // keyword split below drops one-syllable words and every title shares the
  // "HTML"/"CSS" prefix, which would match all of them.
  if (chapter.category === 'html' || chapter.category === 'css') {
    return allProblems
      .filter((p) => p.language === chapter.category && chapter.title.includes(p.category))
      .slice(0, 4);
  }

  // SQL: explicit, because the title keyword match below is noisy for SQL
  // ("BY" in "ORDER BY" also matches GROUP BY problems).
  if (chapter.category === 'sql') {
    const cats = SQL_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'sql' && cats.includes(p.category)).slice(0, 4);
  }

  // Algorithm: explicit, like SQL -- '배열' and '문자열' are also Python's.
  if (chapter.category === 'algorithm') {
    const cats = ALGO_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'algorithm' && cats.includes(p.category)).slice(0, 4);
  }

  if (chapter.category === 'rust') {
    const cats = RUST_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'rust' && cats.includes(p.category)).slice(0, 4);
  }

  // Theory tabs: no problem set of their own yet.
  if (chapter.category === 'ml' || chapter.category === 'llm') return [];

  const lang = chapter.category === 'java' ? 'java' : chapter.category === 'js' ? 'js' : chapter.category === 'c' ? 'c' : 'python';

  const cleanTitle = chapter.title
    .replace(/^(SQL|Java|JS|C)\s*\d+\.\s*/i, '')
    .replace(/^\d+[.\-]\s*/, '')
    .replace(/[()&/,]/g, ' ')
    .replace(/(정리|기초|입문|마스터|핵심)/g, '')
    .trim();

  const keywords = Array.from(new Set(cleanTitle.split(/[\s_]+/).filter((w) => w.length >= 2)));
  if (keywords.length === 0) return [];

  return allProblems
    .filter((p) => (p.language || 'python') === lang)
    .filter((p) => keywords.some((kw) => p.category.includes(kw) || p.title.includes(kw) || kw.includes(p.category)))
    .slice(0, 4);
}

export default function DocsViewer({
  runPythonCode,
  runSqlCode,
  isPyodideLoading,
  onExportToSandbox,
  problems,
  onSelectProblem,
  category,
  onCategoryChange,
}: DocsViewerProps) {
  // Remember the last-viewed category/chapter so returning here (e.g. via a
  // related-problem's "back" button, which unmounts this component) restores
  // where the reader left off instead of resetting to Python chapter 1.
  const [selectedCategory, setSelectedCategory] = useState<DocCategory>(() => {
    // The URL wins when it names a category, so /docs/css opens CSS even if
    // the reader was last in Python.
    if (category) return category;
    const saved = localStorage.getItem('pyquests_docs_last_category');
    return DOC_CATEGORIES.some((cat) => cat.key === saved) ? (saved as DocCategory) : 'python';
  });
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(() => {
    const saved = localStorage.getItem('pyquests_docs_last_chapter_idx');
    return saved !== null ? JSON.parse(saved) : 0;
  });
  const [codeOutputs, setCodeOutputs] = useState<Record<string, { stdout: string; error: string | null; isRunning: boolean; images?: string[]; tables?: SqlResultTable[] }>>({});
  const [isTocOpen, setIsTocOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('pyquests_docs_toc_open');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [fontSizeScale, setFontSizeScale] = useState<number>(100);
  const [chapterSearchQuery, setChapterSearchQuery] = useState<string>('');

  const { user, syncReadChapterToSupabase, fetchUserReadChapterIds, syncQuizAnswerToSupabase, fetchUserQuizAnswers } = useAuth();

  const [readChapterIds, setReadChapterIds] = useState<string[]>(() => {
    const lastId = localStorage.getItem('pyquests_last_user_id') || 'guest';
    const saved = localStorage.getItem(`pyquests_read_chapters_${lastId}`);
    return saved ? JSON.parse(saved) : [];
  });

  // Reload read-chapter progress when the logged-in user changes (login/logout/guest).
  // Once logged in, Supabase is the source of truth -- local storage just mirrors
  // it (overwritten, not merged), so a stale/leaked local id can't resurrect itself
  // after being cleaned up server-side. Guest progress still reaches the account via
  // AuthContext's mergeLocalStorageProgress push on login.
  useEffect(() => {
    if (user) {
      const localKey = `pyquests_read_chapters_${user.id}`;
      fetchUserReadChapterIds().then((remoteIds) => {
        setReadChapterIds(remoteIds);
        localStorage.setItem(localKey, JSON.stringify(remoteIds));
      });
    } else {
      const localSaved = localStorage.getItem('pyquests_read_chapters_guest');
      setReadChapterIds(localSaved ? JSON.parse(localSaved) : []);
    }
  }, [user]);

  const toggleChapterRead = (chapterId: string) => {
    setReadChapterIds((prev) => {
      const willBeRead = !prev.includes(chapterId);
      const next = willBeRead
        ? [...prev, chapterId]
        : prev.filter((id) => id !== chapterId);
      const activeUserId = user?.id || 'guest';
      localStorage.setItem(`pyquests_read_chapters_${activeUserId}`, JSON.stringify(next));
      syncReadChapterToSupabase(chapterId, willBeRead);
      return next;
    });
  };

  const markChapterRead = (chapterId: string) => {
    setReadChapterIds((prev) => {
      if (prev.includes(chapterId)) return prev;
      const next = [...prev, chapterId];
      const activeUserId = user?.id || 'guest';
      localStorage.setItem(`pyquests_read_chapters_${activeUserId}`, JSON.stringify(next));
      syncReadChapterToSupabase(chapterId, true);
      return next;
    });
  };

  // Chapter comprehension-check quiz: answers keyed by `${chapterId}_${questionIndex}`
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>(() => {
    const lastId = localStorage.getItem('pyquests_last_user_id') || 'guest';
    const saved = localStorage.getItem(`pyquests_docs_quiz_answers_${lastId}`);
    return saved ? JSON.parse(saved) : {};
  });

  // Reload quiz-answer progress when the logged-in user changes (login/logout/guest).
  // Once logged in, Supabase is the source of truth -- local storage just mirrors it
  // (overwritten, not merged). Guest progress still reaches the account via
  // AuthContext's mergeLocalStorageProgress push on login.
  useEffect(() => {
    if (user) {
      const localKey = `pyquests_docs_quiz_answers_${user.id}`;
      fetchUserQuizAnswers().then((remoteAnswers) => {
        setQuizAnswers(remoteAnswers);
        localStorage.setItem(localKey, JSON.stringify(remoteAnswers));
      });
    } else {
      const localSaved = localStorage.getItem('pyquests_docs_quiz_answers_guest');
      setQuizAnswers(localSaved ? JSON.parse(localSaved) : {});
    }
  }, [user]);

  const selectQuizAnswer = (chapterId: string, qIndex: number, optionIndex: number) => {
    setQuizAnswers((prev) => {
      const key = `${chapterId}_${qIndex}`;
      if (prev[key] !== undefined) return prev; // already answered, keep first answer
      const next = { ...prev, [key]: optionIndex };
      const activeUserId = user?.id || 'guest';
      localStorage.setItem(`pyquests_docs_quiz_answers_${activeUserId}`, JSON.stringify(next));
      return next;
    });
    syncQuizAnswerToSupabase(chapterId, qIndex, optionIndex);
  };

  const viewerRef = useRef<HTMLDivElement>(null);
  const focusViewerRef = useRef<HTMLDivElement>(null);

  // The Python chapters predate the `category` field, so a missing category means Python.
  const filteredChapters = docChapters.filter((ch) =>
    selectedCategory === 'python'
      ? ch.category === undefined || ch.category === 'python'
      : ch.category === selectedCategory
  );

  const selectCategory = (next: DocCategory) => {
    setSelectedCategory(next);
    setSelectedChapterIdx(0);
    setCodeOutputs({});
    setChapterSearchQuery('');
    onCategoryChange?.(next);
  };

  // Back/forward can change the category under us. Reset the chapter too, or
  // the reader lands on chapter 7 of a language that has four.
  useEffect(() => {
    if (!category || category === selectedCategory) return;
    setSelectedCategory(category);
    setSelectedChapterIdx(0);
    setCodeOutputs({});
    setChapterSearchQuery('');
    // selectedCategory is deliberately not a dependency: this should run when
    // the prop changes, not when a click changes local state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // Chapter TOC search: matches by title or cell content, but keeps each entry's
  // original index within filteredChapters so selection stays correct after filtering.
  const chapterEntries = filteredChapters.map((chapter, idx) => ({ chapter, idx }));
  const searchedChapterEntries = (() => {
    const q = chapterSearchQuery.trim().toLowerCase();
    if (!q) return chapterEntries;
    return chapterEntries.filter(({ chapter }) => {
      if (chapter.title.toLowerCase().includes(q)) return true;
      return chapter.cells.some((cell) => cell.content.toLowerCase().includes(q));
    });
  })();

  const activeChapter = filteredChapters[selectedChapterIdx] || filteredChapters[0] || docChapters[0];
  const readCountInCategory = filteredChapters.filter((ch) => readChapterIds.includes(ch.id)).length;
  const isActiveChapterRead = readChapterIds.includes(activeChapter.id);
  const activeQuiz = chapterQuizzes.find((q) => q.chapterId === activeChapter.id);
  const activeQuizId = activeQuiz ? quizAnswerId(activeQuiz) : activeChapter.id;
  const relatedProblems = getRelatedProblems(activeChapter, problems);

  // Auto-mark the chapter as read once every quiz question is answered correctly
  useEffect(() => {
    if (!activeQuiz) return;
    const allCorrect = activeQuiz.questions.every((q, qIdx) => {
      const key = `${activeQuizId}_${qIdx}`;
      return quizAnswers[key] === q.correctIndex;
    });
    if (allCorrect) {
      markChapterRead(activeChapter.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizAnswers, activeChapter.id]);

  const renderChapterQuiz = () => {
    if (!activeQuiz) return null;
    return (
      <div style={{ marginTop: '2.5rem', paddingTop: '1.75rem', borderTop: '2px solid #1a1a1a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <HelpCircle size={18} color="#1a1a1a" />
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#1a1a1a' }}>이해도 체크</h3>
        </div>
        {activeQuiz.questions.map((q, qIdx) => {
          const key = `${activeQuizId}_${qIdx}`;
          const answered = quizAnswers[key];
          return (
            <div key={key} style={{ marginBottom: '1.5rem', padding: '1.1rem 1.25rem', background: 'var(--bg-dark)', border: '1px solid var(--border-subtle)' }}>
              <p style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a', marginBottom: '0.85rem' }}>
                Q{qIdx + 1}. {q.question}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {optionOrder(q.options.length, `${activeQuizId}:${qIdx}`).map((optIdx) => {
                  const opt = q.options[optIdx];
                  const isSelected = answered === optIdx;
                  const isCorrectOption = optIdx === q.correctIndex;
                  let bg = '#ffffff';
                  let border = '1px solid var(--border-subtle)';
                  let color = 'var(--text-secondary)';
                  if (answered !== undefined) {
                    if (isCorrectOption) {
                      bg = '#dcfce7';
                      border = '1px solid #16a34a';
                      color = '#15803d';
                    } else if (isSelected && !isCorrectOption) {
                      bg = '#fee2e2';
                      border = '1px solid #dc2626';
                      color = '#b91c1c';
                    }
                  }
                  return (
                    <button
                      key={optIdx}
                      onClick={() => selectQuizAnswer(activeQuizId, qIdx, optIdx)}
                      disabled={answered !== undefined}
                      style={{
                        textAlign: 'left',
                        padding: '0.6rem 0.9rem',
                        fontSize: '0.8rem',
                        fontWeight: isSelected || (answered !== undefined && isCorrectOption) ? '700' : '500',
                        background: bg,
                        border,
                        color,
                        cursor: answered !== undefined ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      {answered !== undefined && isCorrectOption && <CheckCircle2 size={14} color="#16a34a" style={{ flexShrink: 0 }} />}
                      {answered !== undefined && isSelected && !isCorrectOption && <X size={14} color="#dc2626" style={{ flexShrink: 0 }} />}
                      {opt}
                    </button>
                  );
                })}
              </div>
              {answered !== undefined && (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.75rem', lineHeight: '1.5' }}>
                  {answered === q.correctIndex ? '✅ 정답입니다! ' : '❌ 오답입니다. '}
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Shared cell renderer for both focus mode and the normal split-view layout.
  // 'focus' uses the dark terminal-style output console; 'normal' uses the light card style.
  const renderChapterCells = (variant: 'focus' | 'normal') => {
    const codeFontSize = variant === 'focus' ? '0.88rem' : '0.82rem';
    const handleExport = (code: string) => {
      if (variant === 'focus') toggleFocusMode();
      onExportToSandbox(code);
    };

    return (
      <>
        {activeChapter.cells.map((cell) => {
          if (!cell.content.trim()) return null;
          if (cell.type === 'markdown') {
            return (
              <div key={cell.id} style={{ marginBottom: '1.5rem' }}>
                {renderMarkdownBlock(cell.content)}
              </div>
            );
          } else if (cell.type === 'code') {
            const outputState = codeOutputs[cell.id] || { stdout: '', error: null, isRunning: false };
            return (
              <div key={cell.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '2rem' }}>
                <div className="editor-frame">
                  <div className="editor-tabs" style={{ height: '36px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#94a3b8' }}>
                      {activeChapter.category === 'sql' ? 'SQL 예제 코드 · users · orders 테이블' : activeChapter.category === 'rust' ? 'Rust 예제 코드 · Rust Playground에서 실행' : 'Python 예제 코드'}
                    </span>
                  </div>
                  <pre
                    className="docs-code-block"
                    style={{
                      padding: '1.25rem',
                      margin: 0,
                      background: 'transparent',
                      fontFamily: 'var(--font-mono)',
                      fontSize: codeFontSize,
                      lineHeight: '1.6',
                      color: '#f8fafc',
                      overflowX: 'auto',
                    }}
                  >
                    {cell.content}
                  </pre>
                  <div style={{ padding: '0.6rem 1rem', background: '#0a080f', borderTop: '1px solid #1e1b2e', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    {activeChapter.category !== 'sql' && activeChapter.category !== 'rust' && <button
                      className="btn-secondary"
                      onClick={() => handleExport(cell.content)}
                      style={{
                        padding: '0.45rem 1rem',
                        fontSize: '0.72rem',
                        background: 'transparent',
                        color: '#cbd5e1',
                        borderColor: '#2e2d3d',
                        textTransform: variant === 'normal' ? 'uppercase' : undefined,
                      }}
                    >
                      <Share2 size={12} /> 샌드박스 전송
                    </button>}
                    <button
                      className="btn-primary"
                      onClick={() => handleRunCellCode(cell.id, cell.content)}
                      disabled={outputState.isRunning || (isPyodideLoading && activeChapter.category !== 'sql' && activeChapter.category !== 'rust')}
                      style={{
                        padding: '0.45rem 1rem',
                        fontSize: '0.72rem',
                        background: '#ffffff',
                        color: '#000000',
                        borderColor: '#ffffff',
                        textTransform: variant === 'normal' ? 'uppercase' : undefined,
                      }}
                    >
                      {outputState.isRunning ? (
                        <RefreshCw size={11} className="pulse-glow" style={{ animation: 'spin 2s linear infinite' }} />
                      ) : (
                        <Play size={12} />
                      )}
                      실행하기
                    </button>
                  </div>
                </div>
                {outputState.tables && outputState.tables.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {outputState.tables.map((t, ti) => (
                      <div key={ti} style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', background: '#ffffff' }}>
                        <table style={{ borderCollapse: 'collapse', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', minWidth: '100%' }}>
                          <thead>
                            <tr style={{ background: '#f4f4f6', borderBottom: '2px solid #1a1a1a' }}>
                              {t.columns.map((c, ci) => (
                                <th key={ci} style={{ padding: '0.4rem 0.75rem', textAlign: 'left', fontWeight: 700, color: '#1a1a1a', whiteSpace: 'nowrap' }}>{c}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {t.rows.map((row, ri) => (
                              <tr key={ri} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                {row.map((cell, ci) => (
                                  <td key={ci} style={{ padding: '0.35rem 0.75rem', whiteSpace: 'nowrap', color: cell === 'NULL' ? 'var(--text-muted)' : '#1a1a1a', fontStyle: cell === 'NULL' ? 'italic' : 'normal' }}>{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', padding: '0.25rem 0.75rem' }}>{t.rows.length}행</div>
                      </div>
                    ))}
                  </div>
                )}
                {outputState.images && outputState.images.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {outputState.images.map((b64, i) => (
                      <img key={i} src={`data:image/png;base64,${b64}`} alt={`그래프 ${i + 1}`} style={{ maxWidth: '100%', border: '1px solid var(--border-subtle)', background: '#ffffff' }} />
                    ))}
                  </div>
                )}
                {(outputState.stdout || outputState.error) && (
                  variant === 'focus' ? (
                    <div style={{ padding: '1rem', background: '#0a080f', border: '1px solid #1e1b2e', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: outputState.error ? '#ef4444' : '#10b981' }}>
                      <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{outputState.error || outputState.stdout}</pre>
                    </div>
                  ) : (
                    <div className="terminal-frame" style={{ borderRadius: '0px', padding: '1rem', background: '#fafafa', border: '1px solid #eaeaea' }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                        실행 결과 출력 (Stdout)
                      </span>
                      <pre
                        style={{
                          margin: 0,
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          color: outputState.error ? '#cf222e' : '#1a1a1a',
                          whiteSpace: 'pre-wrap',
                          lineHeight: '1.5',
                        }}
                      >
                        {outputState.error ? (
                          <span>
                            <AlertCircle size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                            {outputState.error}
                          </span>
                        ) : (
                          outputState.stdout
                        )}
                      </pre>
                    </div>
                  )
                )}
              </div>
            );
          }
          return null;
        })}
        {renderChapterQuiz()}
        {relatedProblems.length > 0 && (
          <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              🎯 관련 문제 풀어보기
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {relatedProblems.map((problem) => (
                <button
                  key={problem.id}
                  onClick={() => onSelectProblem(problem)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    background: variant === 'focus' ? '#161520' : '#ffffff',
                    border: variant === 'focus' ? '1px solid #2e2d3d' : '1px solid var(--border-subtle)',
                    color: variant === 'focus' ? '#e2e8f0' : '#1a1a1a',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: '600',
                    width: '100%',
                  }}
                >
                  <span>{problem.title}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: variant === 'focus' ? '#94a3b8' : 'var(--text-secondary)', flexShrink: 0 }}>
                    {problem.difficulty === 'basic' ? '기초' : problem.difficulty === 'intermediate' ? '중급' : '고급'}
                    <ChevronRight size={14} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.scrollTop = 0;
    }
    if (focusViewerRef.current) {
      focusViewerRef.current.scrollTop = 0;
    }
  }, [selectedChapterIdx, selectedCategory]);

  useEffect(() => {
    localStorage.setItem('pyquests_docs_toc_open', JSON.stringify(isTocOpen));
  }, [isTocOpen]);

  useEffect(() => {
    localStorage.setItem('pyquests_docs_last_category', selectedCategory);
  }, [selectedCategory]);

  useEffect(() => {
    localStorage.setItem('pyquests_docs_last_chapter_idx', JSON.stringify(selectedChapterIdx));
  }, [selectedChapterIdx]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFocusMode) {
        setIsFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocusMode]);

  // Ctrl + Mouse Wheel Zoom Handler (like VS Code / Chrome)
  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          setFontSizeScale((prev) => Math.min(180, prev + 5));
        } else if (e.deltaY > 0) {
          setFontSizeScale((prev) => Math.max(70, prev - 5));
        }
      }
    };

    window.addEventListener('wheel', handleGlobalWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleGlobalWheel);
  }, []);

  const toggleFocusMode = () => {
    const nextMode = !isFocusMode;
    setIsFocusMode(nextMode);
    if (nextMode) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const handleRunCellCode = async (cellId: string, rawCode: string) => {
    const isSql = activeChapter.category === 'sql';
    const isRust = activeChapter.category === 'rust';
    if (isPyodideLoading && !isSql && !isRust) return;

    // Set running state
    setCodeOutputs(prev => ({
      ...prev,
      [cellId]: { stdout: '실행 중...', error: null, isRunning: true }
    }));

    try {
      // SQL chapters run on sql.js against the same users/orders seed the SQL
      // problems use (a fresh database per run). This used to go to Python,
      // whose SQL auto-detection was removed when useSqlRunner took over.
      const res = isSql && runSqlCode ? await runSqlCode(rawCode) : isRust ? await runRust(rawCode) : await runPythonCode(rawCode);
      const tables = (res as { tables?: SqlResultTable[] }).tables;
      setCodeOutputs(prev => ({
        ...prev,
        [cellId]: {
          tables: tables?.length ? tables : undefined,
          stdout: tables?.length ? '' : res.stdout || (res.images?.length ? '' : isSql ? '실행 완료 — 결과가 0줄이에요. (조건에 맞는 행이 없거나, INSERT·UPDATE처럼 조회하지 않는 문장이에요)' : '실행 성공 (출력 결과 없음)'),
          error: res.error || null,
          isRunning: false,
          images: res.images,
        }
      }));
    } catch (err: any) {
      setCodeOutputs(prev => ({
        ...prev,
        [cellId]: { stdout: '', error: String(err), isRunning: false }
      }));
    }
  };

  // Helper to parse inline styles (**bold**, `code`)
  const parseInline = (text: string): React.ReactNode => {
    // [text](https://…) links too: the reading lists in the LLM·RAG tab.
    const regex = /(\*\*.*?\*\*|`.*?`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
    const splitParts = text.split(regex);

    return splitParts.map((part, i) => {
      const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (link) {
        return (
          <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" style={{ color: '#0969da', fontWeight: 600 }}>
            {link[1]}
          </a>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ color: '#1a1a1a', fontWeight: '700' }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            style={{
              fontFamily: 'var(--font-mono)',
              background: 'var(--bg-dark)',
              padding: '0.15rem 0.35rem',
              fontSize: '0.78rem',
              color: '#cf222e',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Helper to parse structured Markdown block elements (Headings, Tables, Lists, Codeblocks)
  const renderMarkdownBlock = (markdownText: string) => {
    const lines = markdownText.split('\n');
    const elements: React.ReactNode[] = [];
    
    let tableRows: string[][] = [];
    let inTable = false;
    let listItems: string[] = [];
    let inList = false;
    
    let codeBlockLines: string[] = [];
    let inCodeBlock = false;
    let codeLanguage = 'python';

    const flushList = (key: string | number) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} style={{ paddingLeft: '1.5rem', marginBottom: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            {listItems.map((item, idx) => (
              <li key={idx} style={{ marginBottom: '0.35rem' }}>{parseInline(item)}</li>
            ))}
          </ul>
        );
        listItems = [];
        inList = false;
      }
    };

    const flushTable = (key: string | number) => {
      if (tableRows.length > 0) {
        const headers = tableRows[0].map(h => h.trim());
        const bodyRows = tableRows.slice(2);

        elements.push(
          <div key={`table-wrapper-${key}`} style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left', border: '1px solid var(--border-subtle)' }}>
              <thead>
                <tr style={{ background: '#f4f4f6', borderBottom: '1px solid #1a1a1a' }}>
                  {headers.map((header, idx) => (
                    <th key={idx} style={{ padding: '0.75rem 1rem', fontWeight: '700', color: '#1a1a1a' }}>
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rowIdx) => (
                  <tr key={rowIdx} style={{ borderBottom: '1px solid var(--border-subtle)', background: rowIdx % 2 === 1 ? '#fafafa' : '#ffffff' }}>
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>
                        {parseInline(cell.trim())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableRows = [];
        inTable = false;
      }
    };

    const flushCodeBlock = (key: string | number) => {
      if (codeBlockLines.length > 0) {
        elements.push(
          <div key={`embedded-code-${key}`} className="editor-frame" style={{ margin: '1rem 0 1.5rem 0' }}>
            <div className="editor-tabs" style={{ height: '32px', background: '#161520' }}>
              <span style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '600' }}>
                {codeLanguage} 예제
              </span>
            </div>
            <pre
              className="docs-code-block"
              style={{
                padding: '1.25rem',
                margin: 0,
                background: '#0f0e15',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                color: '#f8fafc',
                overflowX: 'auto',
                lineHeight: '1.6',
              }}
            >
              {codeBlockLines.join('\n')}
            </pre>
          </div>
        );
        codeBlockLines = [];
        inCodeBlock = false;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Handle Markdown Code Block Toggle
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          flushCodeBlock(i);
        } else {
          flushList(i);
          flushTable(i);
          inCodeBlock = true;
          codeLanguage = line.trim().substring(3) || 'python';
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockLines.push(line);
        continue;
      }

      // Handle table
      if (line.trim().startsWith('|')) {
        flushList(i);
        inTable = true;
        // \| inside a cell is a literal pipe (e.g. the `a \| b` operator).
        const cells = line.replace(/\\\|/g, '\uE000').split('|').slice(1, -1).map((c) => c.replace(/\uE000/g, '|'));
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable(i);
      }

      // Handle list
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        flushTable(i);
        inList = true;
        listItems.push(line.replace(/^[\-\*]\s+/, ''));
        continue;
      } else if (inList) {
        if (line.trim() === '' || (!line.trim().startsWith('- ') && !line.trim().startsWith('* '))) {
          flushList(i);
        }
      }

      // Skip empty lines (unless inside table/list)
      if (line.trim() === '') {
        continue;
      }

      // Handle Headings
      if (line.startsWith('# ')) {
        elements.push(
          <h2 key={i} style={{ fontSize: '1.4rem', fontWeight: '700', borderBottom: '2px solid #1a1a1a', paddingBottom: '0.5rem', marginTop: '2.5rem', marginBottom: '1.25rem', color: '#1a1a1a' }}>
            {line.replace('# ', '')}
          </h2>
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <h3 key={i} style={{ fontSize: '1.15rem', fontWeight: '700', marginTop: '2rem', marginBottom: '0.85rem', color: '#1a1a1a' }}>
            {line.replace('## ', '')}
          </h3>
        );
      } else if (line.startsWith('### ')) {
        elements.push(
          <h4 key={i} style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '1.5rem', marginBottom: '0.65rem', color: '#1a1a1a' }}>
            {line.replace('### ', '')}
          </h4>
        );
      }
      // Handle Blockquotes
      else if (line.startsWith('> ')) {
        elements.push(
          <div key={i} style={{ borderLeft: '3px solid #1a1a1a', padding: '0.5rem 1rem', background: '#f4f4f6', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', fontStyle: 'normal' }}>
            {parseInline(line.replace('> ', ''))}
          </div>
        );
      }
      // Horizontal Line
      else if (line.trim() === '---') {
        elements.push(
          <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '2rem 0' }} />
        );
      }
      // Standard Paragraph
      else {
        elements.push(
          <p key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '1.25rem' }}>
            {parseInline(line)}
          </p>
        );
      }
    }

    // Flush any remaining elements
    flushList('final');
    flushTable('final');
    flushCodeBlock('final');

    return elements;
  };

  if (isFocusMode) {
    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 999999,
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Fullscreen Focus Mode Top Bar */}
        <div
          style={{
            padding: '0.85rem 2rem',
            background: '#1a1a1a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #2e2d3d',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} color="#38bdf8" />
              <span style={{ fontWeight: '700', fontSize: '0.95rem', letterSpacing: '0.03em' }}>집중 학습 모드</span>
            </div>

            {/* Category Selector */}
            <div style={{ display: 'flex', gap: '0.25rem', background: '#0a080f', padding: '0.2rem', border: '1px solid #334155' }}>
              {DOC_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => selectCategory(cat.key)}
                  style={{
                    background: selectedCategory === cat.key ? '#38bdf8' : 'transparent',
                    color: selectedCategory === cat.key ? '#000000' : '#cbd5e1',
                    border: 'none',
                    padding: '0.3rem 0.6rem',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {cat.shortLabel.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Chapter Selection Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>목차:</span>
              <select
                value={selectedChapterIdx}
                onChange={(e) => {
                  setSelectedChapterIdx(Number(e.target.value));
                  setCodeOutputs({});
                }}
                style={{
                  background: '#0a080f',
                  color: '#ffffff',
                  border: '1px solid #334155',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  borderRadius: '0px',
                }}
              >
                {filteredChapters.map((ch, idx) => (
                  <option key={ch.id} value={idx}>
                    {readChapterIds.includes(ch.id) ? '✓ ' : ''}{idx + 1}. {ch.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Font Size Zoom Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#0a080f', padding: '0.25rem 0.65rem', border: '1px solid #334155' }}>
              <button
                onClick={() => setFontSizeScale((prev) => Math.max(80, prev - 10))}
                title="글자 크기 축소"
                style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontWeight: '700', fontSize: '0.75rem', padding: '0 0.3rem' }}
              >
                가-
              </button>
              <button
                onClick={() => setFontSizeScale(100)}
                title="글자 크기 초기화 (100%)"
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.72rem', minWidth: '42px', textAlign: 'center' }}
              >
                {fontSizeScale}%
              </button>
              <button
                onClick={() => setFontSizeScale((prev) => Math.min(150, prev + 10))}
                title="글자 크기 확대"
                style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontWeight: '700', fontSize: '0.75rem', padding: '0 0.3rem' }}
              >
                가+
              </button>
            </div>

            <button
              onClick={toggleFocusMode}
              style={{
                background: '#ffffff',
                color: '#000000',
                border: 'none',
                padding: '0.45rem 1rem',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Minimize2 size={15} />
              집중 모드 종료 (ESC)
            </button>
          </div>
        </div>

        {/* Fullscreen Reading Area */}
        <div
          ref={focusViewerRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '3rem 18%',
            zoom: fontSizeScale / 100,
            fontSize: `${0.9 * (fontSizeScale / 100)}rem`,
            background: '#ffffff',
            transition: 'zoom 0.2s ease, font-size 0.2s ease',
          }}
        >
          <div style={{ marginBottom: '2.5rem', borderBottom: '2px solid #1a1a1a', paddingBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', color: '#0969da', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                제 {selectedChapterIdx + 1} 장 / 총 {filteredChapters.length} 장
              </span>
              <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#1a1a1a', marginTop: '0.2rem' }}>
                {activeChapter.title}
              </h1>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => toggleChapterRead(activeChapter.id)}
                style={{
                  padding: '0.5rem 1rem',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  border: isActiveChapterRead ? '1px solid #16a34a' : '1px solid #334155',
                  background: isActiveChapterRead ? '#16a34a' : 'transparent',
                  color: isActiveChapterRead ? '#ffffff' : '#cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                {isActiveChapterRead ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                {isActiveChapterRead ? '완료됨' : '완료로 표시'}
              </button>
              <button
                disabled={selectedChapterIdx === 0}
                onClick={() => {
                  setSelectedChapterIdx((prev) => prev - 1);
                  setCodeOutputs({});
                }}
                className="btn-secondary"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                ◀ 이전 챕터
              </button>
              <button
                disabled={selectedChapterIdx >= filteredChapters.length - 1}
                onClick={() => {
                  setSelectedChapterIdx((prev) => prev + 1);
                  setCodeOutputs({});
                }}
                className="btn-primary"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                다음 챕터 ▶
              </button>
            </div>
          </div>

          {renderChapterCells('focus')}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, height: '100%' }}>
      {/* Title Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', fontFamily: 'var(--font-display)', marginBottom: '0.25rem', color: '#1a1a1a' }}>
            {DOC_CATEGORY_TITLES[selectedCategory]}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {DOC_CATEGORY_DESCRIPTIONS[selectedCategory]}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={toggleFocusMode}
            style={{
              background: '#1a1a1a',
              color: '#ffffff',
              border: '1px solid #1a1a1a',
              padding: '0.55rem 0.95rem',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.2s ease',
            }}
            title="전체 보기 집중 모드 (ESC로 해제)"
          >
            <Maximize2 size={15} />
            전체 보기 (집중 모드)
          </button>
          <button
            onClick={() => setIsTocOpen(!isTocOpen)}
            style={{
              background: isTocOpen ? '#ffffff' : '#1a1a1a',
              color: isTocOpen ? '#1a1a1a' : '#ffffff',
              border: '1px solid #1a1a1a',
              padding: '0.55rem 0.95rem',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.2s ease',
            }}
          >
            {isTocOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
            {isTocOpen ? '학습 목차 접기' : '학습 목차 열기'}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="docs-category-tabs" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {DOC_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              onClick={() => selectCategory(cat.key)}
              style={{
                padding: '0.65rem 1.4rem',
                fontSize: '0.85rem',
                fontWeight: '700',
                background: isActive ? cat.accent : '#ffffff',
                color: isActive ? cat.activeText : 'var(--text-secondary)',
                border: `1px solid ${cat.border}`,
                borderRadius: '0px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                boxShadow: isActive ? `0 2px 8px ${cat.shadow}` : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main split layout */}
      <div className="docs-main-split" style={{ display: 'flex', gap: '1.25rem', flex: 1, height: 'calc(100vh - 180px)', minHeight: '500px', transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        {/* Left Side: Chapter Navigation (Fixed Independent Pane) */}
        {isTocOpen && (
          <div
            className="glass-card docs-chapter-nav"
            style={{
              width: '260px',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              flexShrink: 0,
              borderRadius: '0px',
              height: '100%',
              overflow: 'hidden',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: '700', letterSpacing: '0.05em' }}>
                {DOC_CATEGORIES.find((cat) => cat.key === selectedCategory)?.shortLabel} 학습 목차
              </h3>
              <button
                onClick={() => setIsTocOpen(false)}
                title="목차 접기"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <PanelLeftClose size={16} />
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                value={chapterSearchQuery}
                onChange={(e) => setChapterSearchQuery(e.target.value)}
                placeholder="목차/내용 검색..."
                className="glass-input"
                style={{
                  width: '100%',
                  paddingLeft: '1.9rem',
                  fontSize: '0.75rem',
                  boxSizing: 'border-box',
                  height: '32px',
                }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                <span>진행률</span>
                <span style={{ fontWeight: '700', color: '#1a1a1a' }}>{readCountInCategory} / {filteredChapters.length}</span>
              </div>
              <div style={{ height: '4px', background: '#eaeaea', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${filteredChapters.length ? Math.round((readCountInCategory / filteredChapters.length) * 100) : 0}%`,
                    background: '#1a1a1a',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
              {searchedChapterEntries.length === 0 && (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '0.75rem 0.25rem' }}>
                  "{chapterSearchQuery}"에 대한 검색 결과가 없습니다.
                </p>
              )}
              {searchedChapterEntries.map(({ chapter, idx }) => (
                <button
                  key={chapter.id}
                  onClick={() => {
                    setSelectedChapterIdx(idx);
                    setCodeOutputs({});
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.8rem 1rem',
                    textAlign: 'left',
                    borderRadius: '0px',
                    background: selectedChapterIdx === idx ? '#1a1a1a' : 'transparent',
                    border: 'none',
                    color: selectedChapterIdx === idx ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: selectedChapterIdx === idx ? '700' : '500',
                    transition: 'all 0.2s ease',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => {
                    if (selectedChapterIdx !== idx) {
                      e.currentTarget.style.background = 'var(--bg-dark)';
                      e.currentTarget.style.color = '#1a1a1a';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedChapterIdx !== idx) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }
                  }}
                >
                  {readChapterIds.includes(chapter.id) ? (
                    <CheckCircle2
                      size={15}
                      style={{ flexShrink: 0, width: '15px', height: '15px', minWidth: '15px', minHeight: '15px', color: selectedChapterIdx === idx ? '#4ade80' : '#16a34a' }}
                    />
                  ) : (
                    <BookOpen size={15} style={{ flexShrink: 0, width: '15px', height: '15px', minWidth: '15px', minHeight: '15px' }} />
                  )}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }}>
                    {chapter.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Right Side: Chapter Document Viewer (Independent Internal Scroll) */}
        <div
          ref={viewerRef}
          className="glass-card docs-content-viewer"
          style={{
            flex: 1,
            padding: isTocOpen ? '2.5rem 3rem' : '2.5rem 4rem',
            height: '100%',
            overflowY: 'auto',
            borderRadius: '0px',
            background: '#ffffff',
            minWidth: 0,
            zoom: fontSizeScale / 100,
            transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1), zoom 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button
              onClick={() => toggleChapterRead(activeChapter.id)}
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer',
                border: isActiveChapterRead ? '1px solid #16a34a' : '1px solid #1a1a1a',
                background: isActiveChapterRead ? '#16a34a' : '#ffffff',
                color: isActiveChapterRead ? '#ffffff' : '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s ease',
              }}
            >
              {isActiveChapterRead ? <CheckCircle2 size={15} /> : <Circle size={15} />}
              {isActiveChapterRead ? '완료됨' : '완료로 표시'}
            </button>
          </div>
          {renderChapterCells('normal')}
        </div>
      </div>
    </div>
  );
}
