// Links between guide chapters and practice problems, both ways:
//   relatedProblems(chapter)  -> the guide's "관련 문제" list
//   chapterForProblem(problem) -> the problem page's "막히면 이 챕터"
// Both use the same rules, so a problem always points back at a chapter
// that lists it. Chapters come from docIndex.ts (titles only), so the
// problem page doesn't pull in the guide's text.
import type { Problem } from '../data/problems';
import { DOC_INDEX } from '../data/docIndex';
import type { DocChapterMeta } from '../data/docIndex';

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

/** Every problem that practises this chapter, in problem-list order. */
export function relatedProblems(chapter: Pick<DocChapterMeta, 'id' | 'title'> & { category?: string }, allProblems: Problem[]): Problem[] {
  const category = chapter.category ?? 'python';

  // HTML/CSS problem categories are written to appear verbatim in their
  // chapter's title ('폼' in "HTML 5. 폼(Form) 태그 총정리"), because the
  // keyword split below drops one-syllable words and every title shares the
  // "HTML"/"CSS" prefix, which would match all of them.
  if (category === 'html' || category === 'css') {
    return allProblems.filter((p) => p.language === category && chapter.title.includes(p.category));
  }

  // SQL: explicit, because the title keyword match below is noisy for SQL
  // ("BY" in "ORDER BY" also matches GROUP BY problems).
  if (category === 'sql') {
    const cats = SQL_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'sql' && cats.includes(p.category));
  }

  // Algorithm: explicit, like SQL -- '배열' and '문자열' are also Python's.
  if (category === 'algorithm') {
    const cats = ALGO_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'algorithm' && cats.includes(p.category));
  }

  if (category === 'rust') {
    const cats = RUST_CHAPTER_PROBLEM_CATEGORIES[chapter.id] ?? [];
    return allProblems.filter((p) => p.language === 'rust' && cats.includes(p.category));
  }

  // Theory tabs: no problem set of their own yet.
  if (category === 'ml' || category === 'llm') return [];

  const lang = category === 'java' || category === 'js' || category === 'c' ? category : 'python';

  const cleanTitle = chapter.title
    .replace(/^(SQL|Java|JS|C)\s*\d+\.\s*/i, '')
    .replace(/^\d+[.-]\s*/, '')
    .replace(/[()&/,]/g, ' ')
    .replace(/(정리|기초|입문|마스터|핵심)/g, '')
    .trim();

  const keywords = Array.from(new Set(cleanTitle.split(/[\s_]+/).filter((w) => w.length >= 2)));
  if (keywords.length === 0) return [];

  return allProblems
    .filter((p) => (p.language || 'python') === lang)
    .filter((p) => keywords.some((kw) => p.category.includes(kw) || p.title.includes(kw) || kw.includes(p.category)));
}

// Problems no chapter's rule picks up, or that one concept chapter teaches
// better than the title match would find.
const PROBLEM_CHAPTER_OVERRIDES: Record<string, string> = {
  mystery_1: 'SQL_2_WHERE',
  mystery_2: 'SQL_7_JOIN',
  mystery_3: 'SQL_8_SUBQUERY',
  mystery_4: 'SQL_7_JOIN',
  mystery_5: 'SQL_7_JOIN',
};
// By language|category: recursion has one chapter, in the algorithm tab.
const CATEGORY_CHAPTER_OVERRIDES: Record<string, string> = {
  'python|재귀': 'ALGO_8_RECURSION',
  'js|재귀': 'ALGO_8_RECURSION',
};

let reverse: Map<string, DocChapterMeta[]> | null = null;
let reverseFor: Problem[] | null = null;

/**
 * The guide chapter to read when stuck on this problem. Of the chapters that
 * list it, the one whose title names the problem's category wins (a 반복문
 * problem whose title mentions 문자열 still goes to 반복문); otherwise the
 * first in guide order. Undefined when no chapter covers it.
 */
export function chapterForProblem(problem: Problem, allProblems: Problem[]): DocChapterMeta | undefined {
  const pinned = PROBLEM_CHAPTER_OVERRIDES[problem.id] ?? CATEGORY_CHAPTER_OVERRIDES[`${problem.language || 'python'}|${problem.category}`];
  if (pinned) return DOC_INDEX.find((c) => c.id === pinned);
  if (!reverse || reverseFor !== allProblems) {
    reverse = new Map();
    reverseFor = allProblems;
    for (const chapter of DOC_INDEX) {
      for (const p of relatedProblems(chapter, allProblems)) {
        const list = reverse.get(p.id);
        if (list) list.push(chapter);
        else reverse.set(p.id, [chapter]);
      }
    }
  }
  const candidates = reverse.get(problem.id) ?? [];
  return candidates.find((c) => c.title.includes(problem.category)) ?? candidates[0];
}

/**
 * Where the guide should open for a chapter: its tab, and its index within
 * that tab's chapter list (the guide keeps its place as an index per tab).
 */
export function chapterPosition<C extends { id: string; category?: string }>(
  chapters: C[],
  chapterId: string,
): { category: string; index: number } | undefined {
  const chapter = chapters.find((c) => c.id === chapterId);
  if (!chapter) return undefined;
  const category = chapter.category ?? 'python';
  const index = chapters.filter((c) => (c.category ?? 'python') === category).findIndex((c) => c.id === chapterId);
  return { category, index };
}
