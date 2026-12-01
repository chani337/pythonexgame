// 코딩 펫 "비트": grows with the problems you solve, gets hungry when you stop.
//
// Everything is derived from data the site already has -- the solved ids and
// their solved_at times -- so there's nothing new to store and nothing to
// cheat: the pet is a picture of your solving record.
//
//   stage    total solved (알 → 전설)
//   element  the track you've solved most (불꽃 = Python, 물결 = SQL, ...)
//   hunger   KST days since the last solve
import { problemTrack, isProblemOpen } from '../data/problems';
import type { Problem, ProblemTrack } from '../data/problems';
import { kstDate } from './winterEvent';
import { addDays, daysBetween } from './contest';

export interface PetStage {
  id: 'egg' | 'baby' | 'kid' | 'teen' | 'adult' | 'master' | 'legend';
  name: string;
  /** Solves needed to reach this stage. */
  min: number;
}

export const PET_STAGES: PetStage[] = [
  { id: 'egg', name: '알', min: 0 },
  { id: 'baby', name: '아기', min: 1 },
  { id: 'kid', name: '꼬마', min: 10 },
  { id: 'teen', name: '청소년', min: 30 },
  { id: 'adult', name: '어른', min: 70 },
  { id: 'master', name: '마스터', min: 150 },
  { id: 'legend', name: '전설', min: 300 },
];

export interface PetElement {
  id: string;
  name: string;
  icon: string;
  /** Body, darker outline/shade, and belly. */
  color: string;
  shade: string;
  belly: string;
  /** What it likes to eat, for the speech bubble. */
  food: string;
}

const ELEMENTS: Record<ProblemTrack, PetElement> = {
  python: { id: 'fire', name: '불꽃', icon: '🔥', color: '#ff8a3d', shade: '#d9601a', belly: '#ffd9b8', food: '파이썬 문제' },
  pylib: { id: 'leaf', name: '숲', icon: '🌿', color: '#5cbf6a', shade: '#38904a', belly: '#d4f1d6', food: '데이터 분석 문제' },
  sql: { id: 'water', name: '물결', icon: '💧', color: '#3d9bff', shade: '#1f6fcc', belly: '#cfe6ff', food: 'SQL 문제' },
  js: { id: 'thunder', name: '번개', icon: '⚡', color: '#f5c518', shade: '#c79a00', belly: '#fff1b3', food: 'JS 문제' },
  algorithm: { id: 'star', name: '별빛', icon: '🔮', color: '#9b6dff', shade: '#6d42d6', belly: '#e6dcff', food: '알고리즘 문제' },
  java: { id: 'earth', name: '대지', icon: '🪨', color: '#b48058', shade: '#87593a', belly: '#f0dcc8', food: 'Java 문제' },
  rust: { id: 'shell', name: '갑각', icon: '🦀', color: '#e2552d', shade: '#b23a17', belly: '#ffd8c7', food: 'Rust 문제' },
  c: { id: 'steel', name: '강철', icon: '⚙️', color: '#8a9bb0', shade: '#5f6f84', belly: '#e2e8ef', food: 'C 문제' },
  html: { id: 'rainbow', name: '무지개', icon: '🌈', color: '#ff7eb6', shade: '#d6508c', belly: '#ffe0ee', food: '웹 문제' },
  css: { id: 'rainbow', name: '무지개', icon: '🌈', color: '#ff7eb6', shade: '#d6508c', belly: '#ffe0ee', food: '웹 문제' },
};

export const PET_ELEMENT_UNLOCK_SOLVES = 20;

export interface PetElementChoice {
  track: ProblemTrack;
  element: PetElement;
}

export const PET_ELEMENT_CHOICES: PetElementChoice[] = [
  { track: 'python', element: ELEMENTS.python },
  { track: 'pylib', element: ELEMENTS.pylib },
  { track: 'sql', element: ELEMENTS.sql },
  { track: 'js', element: ELEMENTS.js },
  { track: 'algorithm', element: ELEMENTS.algorithm },
  { track: 'java', element: ELEMENTS.java },
  { track: 'rust', element: ELEMENTS.rust },
  { track: 'c', element: ELEMENTS.c },
  { track: 'html', element: ELEMENTS.html },
];

export function isValidPetTrack(value: string | null): value is ProblemTrack {
  return value !== null && PET_ELEMENT_CHOICES.some((c) => c.track === value);
}

/** Before the first solve: no element yet. */
export const NEUTRAL_ELEMENT: PetElement = {
  id: 'none', name: '없음', icon: '🥚', color: '#f3efe6', shade: '#cbbfa6', belly: '#ffffff', food: '아무 문제',
};

export type PetMood = 'full' | 'ok' | 'hungry' | 'starving' | 'asleep' | 'unknown';

export interface PetState {
  stage: PetStage;
  next: PetStage | null;
  solved: number;
  element: PetElement;
  /** Its main track, for picking food. null before the first solve. */
  track: ProblemTrack | null;
  /** A second track with at least half the main one's solves -- shown as a mark. */
  second: PetElement | null;
  /** True when the user has unlocked custom element selection (20+ solves). */
  canChooseElement: boolean;
  /** True when the active element comes from the user's manual choice rather than auto. */
  isCustomElement: boolean;
  mood: PetMood;
  /** Days since the last solve, null without dates (guests). */
  daysSinceMeal: number | null;
  mealsToday: number;
  /** The last 7 KST days, oldest first: did it eat that day. */
  week: { day: string; fed: boolean }[];
}

export function stageFor(solved: number): PetStage {
  let stage = PET_STAGES[0];
  for (const s of PET_STAGES) if (solved >= s.min) stage = s;
  return stage;
}

export function moodFor(daysSinceMeal: number | null): PetMood {
  if (daysSinceMeal === null) return 'unknown';
  if (daysSinceMeal <= 0) return 'full';
  if (daysSinceMeal === 1) return 'ok';
  if (daysSinceMeal <= 3) return 'hungry';
  if (daysSinceMeal <= 6) return 'starving';
  return 'asleep';
}

/**
 * The pet for a solving record. `solvedAt` is the solved_at of each solve the
 * server has (empty for guests, which leaves the mood 'unknown').
 */
export function petState(
  problems: Problem[],
  solvedIds: string[],
  solvedAt: string[],
  now: Date = new Date(),
  chosenTrack: ProblemTrack | null = null,
): PetState {
  const byId = new Map(problems.map((p) => [p.id, p]));
  const counts = new Map<ProblemTrack, number>();
  let solved = 0;
  for (const id of new Set(solvedIds)) {
    const p = byId.get(id);
    if (!p) continue;
    solved++;
    const t = problemTrack(p);
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  // html and css are one element; count them together.
  const web = (counts.get('html') ?? 0) + (counts.get('css') ?? 0);
  if (web) {
    counts.delete('css');
    counts.set('html', web);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const autoTrack = ranked[0]?.[0] ?? null;
  const canChooseElement = solved >= PET_ELEMENT_UNLOCK_SOLVES;
  const isCustomElement = Boolean(canChooseElement && chosenTrack && ELEMENTS[chosenTrack]);
  const track = isCustomElement ? chosenTrack : autoTrack;
  const second = ranked[1] && ranked[1][1] * 2 >= ranked[0][1] ? ELEMENTS[ranked[1][0]] : null;

  const stage = stageFor(solved);
  const next = PET_STAGES[PET_STAGES.indexOf(stage) + 1] ?? null;

  const today = kstDate(now);
  const days = solvedAt.map((t) => kstDate(new Date(t)));
  const last = days.length ? days.reduce((a, b) => (a > b ? a : b)) : null;
  const daysSinceMeal = last ? Math.max(0, daysBetween(last, today)) : null;
  const fedDays = new Set(days);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, fed: fedDays.has(day) };
  });

  return {
    stage,
    next,
    solved,
    element: track ? ELEMENTS[track] : NEUTRAL_ELEMENT,
    track,
    second: second && track && second.id !== ELEMENTS[track].id ? second : null,
    canChooseElement,
    isCustomElement,
    mood: solved === 0 ? 'unknown' : moodFor(daysSinceMeal),
    daysSinceMeal,
    mealsToday: days.filter((d) => d === today).length,
    week,
  };
}

const DIFFICULTY_ORDER = ['basic', 'intermediate', 'advanced', 'expert'];

/**
 * Something to feed it: the easiest unsolved problem in its own track,
 * falling back to any track. Rotates by day so the button isn't always the
 * same problem when there are several of equal difficulty.
 */
export function pickFood(problems: Problem[], solvedIds: string[], petTrack: ProblemTrack | null, now: Date = new Date()): Problem | null {
  // An egg hasn't picked an element yet: start where the site starts, Python.
  const track = petTrack ?? 'python';
  const solved = new Set(solvedIds);
  const open = problems.filter((p) => !solved.has(p.id) && isProblemOpen(p, now));
  const inTrack = open.filter((p) => {
    const t = problemTrack(p);
    return t === track || (track === 'html' && t === 'css');
  });
  const pool = inTrack.length ? inTrack : open;
  if (!pool.length) return null;
  const easiest = Math.min(...pool.map((p) => DIFFICULTY_ORDER.indexOf(p.difficulty)));
  const candidates = pool.filter((p) => DIFFICULTY_ORDER.indexOf(p.difficulty) === easiest);
  const dayIndex = Math.floor(Date.parse(`${kstDate(now)}T00:00:00Z`) / 86400000);
  return candidates[dayIndex % candidates.length];
}

/** What it says when tapped. */
export function petLine(state: PetState, tap: number): string {
  const { mood, stage, element, next, solved } = state;
  if (stage.id === 'egg') {
    return ['알 속에서 뭔가 꿈틀거려요…', '문제를 하나 풀면 깨어날 것 같아요!', '똑똑… 누가 밖에 있나요?'][tap % 3];
  }
  const toNext = next ? `${next.min - solved}문제만 더 먹으면 ${next.name}로 자라요!` : '나는 이제 전설이야. 함께해 줘서 고마워!';
  const lines: Record<PetMood, string[]> = {
    full: ['오늘 밥 잘 먹었어요! 냠냠 😋', `${element.food}가 제일 맛있어요!`, toNext],
    ok: ['어제 먹은 게 아직 든든해요.', `오늘도 ${element.food} 하나 어때요?`, toNext],
    hungry: ['배가 꼬르륵… 문제 하나만 주세요 🥺', '며칠째 기다렸어요…', toNext],
    starving: ['너무 배고파서 힘이 없어요… 😢', '문제 딱 하나면 기운이 날 것 같아요!', toNext],
    asleep: ['Zzz… (배고파서 잠들었어요. 문제를 풀면 깨어나요)', 'Zzz… 음냐… 반복문…', 'Zzz…'],
    unknown: ['로그인하면 밥 먹은 날을 기억할 수 있어요!', `${element.food}가 좋아요!`, toNext],
  };
  const list = lines[mood];
  return list[tap % list.length];
}

export const MOOD_LABEL: Record<PetMood, string> = {
  full: '배불러요',
  ok: '든든해요',
  hungry: '배고파요',
  starving: '많이 배고파요',
  asleep: '지쳐서 잠들었어요',
  unknown: '',
};
