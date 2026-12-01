import { useEffect, useMemo, useState } from 'react';
import type { Problem, ProblemTrack } from '../data/problems';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  isValidPetTrack,
  MOOD_LABEL,
  PET_ELEMENT_CHOICES,
  PET_ELEMENT_UNLOCK_SOLVES,
  petLine,
  petState,
  pickFood,
} from '../utils/codePet';
import type { PetMood, PetState } from '../utils/codePet';

interface CodePetProps {
  problems: Problem[];
  solvedIds: string[];
  onSelectProblem: (problem: Problem) => void;
}

function petElementStorageKey(userId?: string | null): string {
  return `pyquests_pet_element_${userId || 'guest'}`;
}

function readStoredPetTrack(userId?: string | null): ProblemTrack | null {
  try {
    const raw = localStorage.getItem(petElementStorageKey(userId));
    return isValidPetTrack(raw) ? raw : null;
  } catch {
    return null;
  }
}

// 코딩 펫 "비트" on the dashboard. The record behind it is the user's own
// solved_at times; guests get the pet without the hunger (no dates).
export default function CodePet({ problems, solvedIds, onSelectProblem }: CodePetProps) {
  const { user } = useAuth();
  const [solvedAt, setSolvedAt] = useState<string[]>([]);
  const [tap, setTap] = useState(0);
  const [hop, setHop] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [chosenTrack, setChosenTrack] = useState<ProblemTrack | null>(() => readStoredPetTrack(user?.id));
  const [pickerOpen, setPickerOpen] = useState(false);

  // Reload per-account element preference when signing in/out.
  useEffect(() => {
    setChosenTrack(readStoredPetTrack(user?.id));
    setPickerOpen(false);
  }, [user?.id]);

  // Refetched when the solved count changes, so a solve feeds it right away.
  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setSolvedAt([]);
      return;
    }
    let alive = true;
    supabase
      .from('user_solved_problems')
      .select('solved_at')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (alive && data) setSolvedAt(data.map((r) => r.solved_at as string));
      });
    return () => {
      alive = false;
    };
  }, [user, solvedIds.length]);

  const state = useMemo(
    () => petState(problems, solvedIds, user ? solvedAt : [], new Date(), chosenTrack),
    [problems, solvedIds, solvedAt, user, chosenTrack],
  );
  const food = useMemo(() => pickFood(problems, solvedIds, state.track), [problems, solvedIds, state.track]);

  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(null), 3500);
    return () => clearTimeout(t);
  }, [bubble]);

  const triggerHop = () => {
    setHop(false);
    requestAnimationFrame(() => setHop(true));
  };

  const poke = () => {
    setBubble(petLine(state, tap));
    setTap((n) => n + 1);
    triggerHop();
  };

  const handleSelectTrack = (track: ProblemTrack | null, label: string) => {
    setChosenTrack(track);
    setPickerOpen(false);
    try {
      const key = petElementStorageKey(user?.id);
      if (track) localStorage.setItem(key, track);
      else localStorage.removeItem(key);
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
    setBubble(track ? `${label} 속성으로 변신했어요! ✨` : '가장 많이 푼 과목 속성으로 돌아왔어요! 🔄');
    triggerHop();
  };

  const { stage, next, element, second, mood, canChooseElement, isCustomElement } = state;
  const toNextPct = next ? ((state.solved - stage.min) / (next.min - stage.min)) * 100 : 100;
  const solvesToUnlock = Math.max(0, PET_ELEMENT_UNLOCK_SOLVES - state.solved);

  return (
    <div
      className="glass-card code-pet-card"
      style={{
        borderLeft: `5px solid ${element.shade}`,
        background: `linear-gradient(135deg, ${element.belly}44 0%, #ffffff 55%)`,
      }}
    >
      <div
        className="code-pet-stage"
        style={{
          background: `radial-gradient(circle at 50% 54%, ${element.belly}cc 0%, ${element.belly}33 58%, transparent 72%)`,
        }}
      >
        {bubble && <div className="code-pet-bubble">{bubble}</div>}
        <button
          type="button"
          className={`code-pet-art mood-${mood}${hop ? ' hop' : ''}`}
          onClick={poke}
          onAnimationEnd={() => setHop(false)}
          aria-label="펫 쓰다듬기"
          title="눌러서 말 걸기"
        >
          <PetSvg state={state} />
        </button>
      </div>

      <div className="code-pet-info">
        <div className="code-pet-title">
          <strong>비트</strong>
          <span className="code-pet-chip" style={{ background: element.belly, color: element.shade }}>
            {element.icon} {stage.id === 'egg' ? '아직 알이에요' : `${element.name} 속성`}
          </span>
          {second && (
            <span className="code-pet-chip" style={{ background: second.belly, color: second.shade }} title="두 번째로 많이 푼 분야">
              + {second.icon} {second.name}
            </span>
          )}
          {stage.id !== 'egg' &&
            (canChooseElement ? (
              <button
                type="button"
                className={`code-pet-type-btn${pickerOpen ? ' open' : ''}`}
                onClick={() => setPickerOpen((prev) => !prev)}
                aria-expanded={pickerOpen}
                title="원하는 속성으로 바꿀 수 있어요"
              >
                ✨ {pickerOpen ? '닫기' : '속성 바꾸기'}
              </button>
            ) : (
              <button
                type="button"
                className="code-pet-type-btn locked"
                onClick={() => {
                  setBubble(`${solvesToUnlock}문제만 더 풀면 원하는 속성을 고를 수 있어요! ✨`);
                  triggerHop();
                }}
                title={`${PET_ELEMENT_UNLOCK_SOLVES}문제를 풀면 속성을 자유롭게 고를 수 있어요`}
              >
                🔒 속성 선택 ({state.solved}/{PET_ELEMENT_UNLOCK_SOLVES})
              </button>
            ))}
          <span className="code-pet-stage-name">{stage.name}</span>
        </div>

        {canChooseElement && pickerOpen && (
          <div className="code-pet-picker" role="region" aria-label="펫 속성 선택">
            <div className="code-pet-picker-head">
              <span>✨ 원하는 속성을 골라 주세요</span>
              <button
                type="button"
                className={`code-pet-picker-auto${!isCustomElement ? ' active' : ''}`}
                onClick={() => handleSelectTrack(null, '자동')}
              >
                🔄 자동 (많이 푼 과목)
              </button>
            </div>
            <div className="code-pet-picker-grid">
              {PET_ELEMENT_CHOICES.map(({ track, element: opt }) => {
                const selected = isCustomElement && state.track === track;
                return (
                  <button
                    key={track}
                    type="button"
                    className={`code-pet-picker-item${selected ? ' selected' : ''}`}
                    style={{
                      background: selected ? opt.color : opt.belly,
                      color: selected ? '#ffffff' : opt.shade,
                      borderColor: selected ? opt.shade : `${opt.shade}44`,
                    }}
                    onClick={() => handleSelectTrack(track, `${opt.icon} ${opt.name}`)}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <p className="code-pet-desc">
          {stage.id === 'egg'
            ? '문제를 하나 풀면 알이 깨어나요. 많이 푼 분야에 따라 속성이 정해져요.'
            : mood === 'unknown'
              ? '문제를 풀수록 자라요. 로그인하면 밥 먹은 날도 기억해요.'
              : `${MOOD_LABEL[mood]}${state.mealsToday ? ` · 오늘 ${state.mealsToday}번 먹었어요` : ''}`}
        </p>

        <div>
          <div className="code-pet-bar">
            <div style={{ width: `${toNextPct}%`, background: element.id === 'none' ? '#cbbfa6' : element.color }} />
          </div>
          <div className="code-pet-bar-label">
            {next ? `${next.name}까지 ${next.min - state.solved}문제 (지금 ${state.solved}문제)` : `전설 달성! ${state.solved}문제`}
          </div>
        </div>

        {user && stage.id !== 'egg' && (
          <div className="code-pet-week" aria-label="최근 7일 밥 먹은 날">
            {state.week.map((d) => (
              <span key={d.day} className={d.fed ? 'fed' : ''} title={`${d.day.slice(5).replace('-', '/')} ${d.fed ? '먹었어요' : '굶었어요'}`}>
                {d.fed ? '🍚' : '·'}
              </span>
            ))}
            <em>최근 7일</em>
          </div>
        )}

        {food && (
          <button type="button" className="code-pet-feed" onClick={() => onSelectProblem(food)}>
            🍚 {mood === 'asleep' ? '깨우기' : '밥 주기'}: <span>{food.title}</span>
          </button>
        )}
      </div>
    </div>
  );
}

const STAGE_SIZE: Record<string, number> = { baby: 40, kid: 46, teen: 50, adult: 54, master: 56, legend: 58 };

function Eyes({ mood }: { mood: PetMood }) {
  const L = 83;
  const R = 117;
  const Y = 110;
  if (mood === 'full') {
    return (
      <g stroke="#2b2b2b" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={`M${L - 8} ${Y + 2} Q${L} ${Y - 9} ${L + 8} ${Y + 2}`} />
        <path d={`M${R - 8} ${Y + 2} Q${R} ${Y - 9} ${R + 8} ${Y + 2}`} />
      </g>
    );
  }
  if (mood === 'asleep') {
    return (
      <g stroke="#2b2b2b" strokeWidth="3.8" strokeLinecap="round" fill="none">
        <path d={`M${L - 8} ${Y + 1} Q${L} ${Y + 7} ${L + 8} ${Y + 1}`} />
        <path d={`M${R - 8} ${Y + 1} Q${R} ${Y + 7} ${R + 8} ${Y + 1}`} />
      </g>
    );
  }
  return (
    <g>
      {[L, R].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={Y} rx="7.8" ry={mood === 'starving' ? 7.5 : 9.8} fill="#2b2b2b" />
          <circle cx={x + 2.6} cy={Y - 3.4} r="3.1" fill="#ffffff" />
          <circle cx={x - 2.3} cy={Y + 2.8} r="1.4" fill="#ffffff" opacity="0.9" />
        </g>
      ))}
      {(mood === 'hungry' || mood === 'starving') && (
        <g stroke="#2b2b2b" strokeWidth="2.8" strokeLinecap="round">
          <line x1={L - 9} y1={Y - 12} x2={L + 6} y2={Y - 16} />
          <line x1={R + 9} y1={Y - 12} x2={R - 6} y2={Y - 16} />
        </g>
      )}
      {mood === 'starving' && <path d={`M${L - 5} ${Y + 10} q-3 7 0 10 q3 -3 0 -10z`} fill="#6ec3ff" />}
    </g>
  );
}

function Mouth({ mood }: { mood: PetMood }) {
  const common = { stroke: '#2b2b2b', strokeWidth: 3.2, strokeLinecap: 'round' as const, fill: 'none' };
  switch (mood) {
    case 'full':
      return (
        <g>
          <path d="M91 124 Q100 137 109 124 Z" fill="#ff7b8a" stroke="#2b2b2b" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M95 130 Q100 134 105 130" stroke="#ffd1d8" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'hungry':
      return <path d="M91 128 q4.5 -4.5 9 0 q4.5 4.5 9 0" {...common} />;
    case 'starving':
      return <path d="M92 132 Q100 124 108 132" {...common} />;
    case 'asleep':
      return <ellipse cx="100" cy="128" rx="3.8" ry="2.8" fill="#2b2b2b" />;
    default:
      // Cute ":3" cat-like smile
      return <path d="M91 125 Q95.5 131 100 126 Q104.5 131 109 125" {...common} />;
  }
}

function PetSvg({ state }: { state: PetState }) {
  const { stage, element, second, mood } = state;
  if (stage.id === 'egg') {
    return (
      <svg viewBox="0 0 200 200" width="150" height="150" aria-hidden="true">
        <ellipse cx="100" cy="176" rx="40" ry="7" fill="rgba(0,0,0,0.1)" />
        <g className="code-pet-egg">
          <path
            d="M100 42 C138 42 154 110 148 138 C142 162 124 174 100 174 C76 174 58 162 52 138 C46 110 62 42 100 42 Z"
            fill="#fffaf0"
            stroke="#d4c3a3"
            strokeWidth="4"
          />
          <ellipse cx="82" cy="74" rx="10" ry="18" transform="rotate(-18 82 74)" fill="#ffffff" opacity="0.85" />
          <circle cx="80" cy="100" r="8.5" fill="#ffd97d" opacity="0.85" />
          <circle cx="122" cy="122" r="11.5" fill="#9ed8ff" opacity="0.85" />
          <circle cx="92" cy="148" r="7" fill="#ffabc6" opacity="0.85" />
          <circle cx="122" cy="78" r="6" fill="#a8e6a3" opacity="0.85" />
          <path d="M148 56 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="#ffd34d" opacity="0.9" />
        </g>
      </svg>
    );
  }
  const r = STAGE_SIZE[stage.id] ?? 44;
  const at = (s: string) => ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(stage.id) >= ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(s);
  const cy = 120;
  const top = cy - r;
  return (
    <svg viewBox="0 0 200 200" width="150" height="150" aria-hidden="true">
      <defs>
        <radialGradient id="pet-aura">
          <stop offset="0%" stopColor={element.color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={element.color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {stage.id === 'legend' && <circle className="code-pet-aura" cx="100" cy={cy} r={r + 34} fill="url(#pet-aura)" />}
      <ellipse cx="100" cy="179" rx={r * 0.82} ry="7" fill="rgba(0,0,0,0.1)" />
      <g className="code-pet-body">
        {at('master') && (
          <g fill={element.belly} stroke={element.shade} strokeWidth="3" strokeLinejoin="round" opacity="0.95">
            <path d={`M${100 - r + 6} ${cy - 4} q-32 -28 -36 8 q14 -3 19 8 q6 -9 17 -4z`} />
            <path d={`M${100 + r - 6} ${cy - 4} q32 -28 36 8 q-14 -3 -19 8 q-6 -9 -17 -4z`} />
          </g>
        )}
        {at('teen') && (
          <path d={`M${100 + r - 6} ${cy + 16} q28 2 24 -24 q-2 -8 6 -10`} fill="none" stroke={element.shade} strokeWidth="8.5" strokeLinecap="round" />
        )}
        {/* Cute rounded plush ears (kid+) */}
        {at('kid') && (
          <g>
            <ellipse
              cx={100 - r * 0.56}
              cy={top + 4}
              rx={r * 0.24}
              ry={r * 0.34}
              transform={`rotate(-22 ${100 - r * 0.56} ${top + 4})`}
              fill={element.color}
              stroke={element.shade}
              strokeWidth="3.2"
            />
            <ellipse
              cx={100 - r * 0.56}
              cy={top + 5}
              rx={r * 0.12}
              ry={r * 0.2}
              transform={`rotate(-22 ${100 - r * 0.56} ${top + 5})`}
              fill="#ffb6c8"
              opacity="0.8"
            />
            <ellipse
              cx={100 + r * 0.56}
              cy={top + 4}
              rx={r * 0.24}
              ry={r * 0.34}
              transform={`rotate(22 ${100 + r * 0.56} ${top + 4})`}
              fill={element.color}
              stroke={element.shade}
              strokeWidth="3.2"
            />
            <ellipse
              cx={100 + r * 0.56}
              cy={top + 5}
              rx={r * 0.12}
              ry={r * 0.2}
              transform={`rotate(22 ${100 + r * 0.56} ${top + 5})`}
              fill="#ffb6c8"
              opacity="0.8"
            />
          </g>
        )}
        {/* Cute stubby feet */}
        <ellipse cx="83" cy={cy + r - 3} rx="12" ry="7.5" fill={element.shade} />
        <ellipse cx="117" cy={cy + r - 3} rx="12" ry="7.5" fill={element.shade} />
        {/* Round mochi body */}
        <ellipse cx="100" cy={cy} rx={r} ry={r * 0.92} fill={element.color} stroke={element.shade} strokeWidth="3.5" />
        {/* Soft glossy highlight on head */}
        <ellipse cx={100 - r * 0.36} cy={cy - r * 0.48} rx={r * 0.22} ry={r * 0.11} transform={`rotate(-24 ${100 - r * 0.36} ${cy - r * 0.48})`} fill="#ffffff" opacity="0.45" />
        {/* Belly */}
        <ellipse cx="100" cy={cy + r * 0.36} rx={r * 0.62} ry={r * 0.44} fill={element.belly} />
        {/* Tiny stubby paws */}
        <ellipse cx={100 - r + 4} cy={cy + 10} rx="9" ry="6.5" transform={`rotate(22 ${100 - r + 4} ${cy + 10})`} fill={element.color} stroke={element.shade} strokeWidth="3" />
        <ellipse cx={100 + r - 4} cy={cy + 10} rx="9" ry="6.5" transform={`rotate(-22 ${100 + r - 4} ${cy + 10})`} fill={element.color} stroke={element.shade} strokeWidth="3" />
        {/* The second element as a cute gem on its forehead */}
        {second && (
          <path
            d={`M100 ${top + 7} l6.5 8.5 l-6.5 8.5 l-6.5 -8.5 z`}
            fill={second.color}
            stroke={second.shade}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {at('adult') && (
          <text x="100" y={cy + r * 0.52} textAnchor="middle" fontSize={r * 0.4}>
            {element.icon}
          </text>
        )}
        {/* Rosy pastel blush cheeks */}
        {(mood === 'full' || mood === 'ok' || mood === 'unknown') && (
          <g fill="#ff8fab" opacity="0.65">
            <ellipse cx="70" cy="121" rx="8.5" ry="5" />
            <ellipse cx="130" cy="121" rx="8.5" ry="5" />
          </g>
        )}
        <Eyes mood={mood} />
        <Mouth mood={mood} />
        {stage.id === 'legend' && (
          <path d={`M78 ${top - 2} L82 ${top - 22} L92 ${top - 8} L100 ${top - 26} L108 ${top - 8} L118 ${top - 22} L122 ${top - 2} Z`} fill="#ffd34d" stroke="#c99700" strokeWidth="3" strokeLinejoin="round" />
        )}
      </g>
      {mood === 'full' && (
        <g className="code-pet-zzz" fill="#ff7eb6" opacity="0.9">
          <path d="M150 66 c-2-4 -7-4 -7 0 c0 4 7 8 7 8 c0 0 7-4 7-8 c0-4 -5-4 -7 0 z" />
          <path d="M52 72 l2.5 5 l5 2.5 l-5 2.5 l-2.5 5 l-2.5 -5 l-5 -2.5 l5 -2.5 z" fill="#ffd34d" />
        </g>
      )}
      {mood === 'asleep' && (
        <g className="code-pet-zzz" fill="#7a8899" fontWeight="800" fontFamily="sans-serif">
          <text x="140" y="70" fontSize="18">Z</text>
          <text x="154" y="52" fontSize="14">z</text>
          <text x="164" y="38" fontSize="11">z</text>
        </g>
      )}
    </svg>
  );
}
