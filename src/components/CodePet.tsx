import { useEffect, useMemo, useState } from 'react';
import type { Problem } from '../data/problems';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MOOD_LABEL, petLine, petState, pickFood } from '../utils/codePet';
import type { PetMood, PetState } from '../utils/codePet';

interface CodePetProps {
  problems: Problem[];
  solvedIds: string[];
  onSelectProblem: (problem: Problem) => void;
}

// 코딩 펫 "비트" on the dashboard. The record behind it is the user's own
// solved_at times; guests get the pet without the hunger (no dates).
export default function CodePet({ problems, solvedIds, onSelectProblem }: CodePetProps) {
  const { user } = useAuth();
  const [solvedAt, setSolvedAt] = useState<string[]>([]);
  const [tap, setTap] = useState(0);
  const [hop, setHop] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);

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

  const state = useMemo(() => petState(problems, solvedIds, user ? solvedAt : []), [problems, solvedIds, solvedAt, user]);
  const food = useMemo(() => pickFood(problems, solvedIds, state.track), [problems, solvedIds, state.track]);

  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(null), 3500);
    return () => clearTimeout(t);
  }, [bubble]);

  const poke = () => {
    setBubble(petLine(state, tap));
    setTap((n) => n + 1);
    setHop(false);
    requestAnimationFrame(() => setHop(true));
  };

  const { stage, next, element, second, mood } = state;
  const toNextPct = next ? ((state.solved - stage.min) / (next.min - stage.min)) * 100 : 100;

  return (
    <div className="glass-card code-pet-card" style={{ borderLeft: `4px solid ${element.shade}` }}>
      <div className="code-pet-stage">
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
          <span className="code-pet-stage-name">{stage.name}</span>
        </div>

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
  const L = 84;
  const R = 116;
  const Y = 108;
  if (mood === 'full') {
    return (
      <g stroke="#2b2b2b" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={`M${L - 8} ${Y + 2} Q${L} ${Y - 8} ${L + 8} ${Y + 2}`} />
        <path d={`M${R - 8} ${Y + 2} Q${R} ${Y - 8} ${R + 8} ${Y + 2}`} />
      </g>
    );
  }
  if (mood === 'asleep') {
    return (
      <g stroke="#2b2b2b" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={`M${L - 8} ${Y} Q${L} ${Y + 6} ${L + 8} ${Y}`} />
        <path d={`M${R - 8} ${Y} Q${R} ${Y + 6} ${R + 8} ${Y}`} />
      </g>
    );
  }
  return (
    <g>
      {[L, R].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={Y} rx="7" ry={mood === 'starving' ? 7 : 9} fill="#2b2b2b" />
          <circle cx={x + 2.5} cy={Y - 3} r="2.6" fill="#fff" />
        </g>
      ))}
      {(mood === 'hungry' || mood === 'starving') && (
        <g stroke="#2b2b2b" strokeWidth="3" strokeLinecap="round">
          <line x1={L - 9} y1={Y - 12} x2={L + 6} y2={Y - 16} />
          <line x1={R + 9} y1={Y - 12} x2={R - 6} y2={Y - 16} />
        </g>
      )}
      {mood === 'starving' && <path d={`M${L - 5} ${Y + 9} q-3 7 0 10 q3 -3 0 -10z`} fill="#6ec3ff" />}
    </g>
  );
}

function Mouth({ mood }: { mood: PetMood }) {
  const common = { stroke: '#2b2b2b', strokeWidth: 3.5, strokeLinecap: 'round' as const, fill: 'none' };
  switch (mood) {
    case 'full':
      return <path d="M90 124 Q100 138 110 124 Z" fill="#c0392b" stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" />;
    case 'hungry':
      return <path d="M91 128 q4.5 -5 9 0 q4.5 5 9 0" {...common} />;
    case 'starving':
      return <path d="M92 131 Q100 123 108 131" {...common} />;
    case 'asleep':
      return <ellipse cx="100" cy="128" rx="4" ry="3" fill="#2b2b2b" />;
    default:
      return <path d="M92 125 Q100 133 108 125" {...common} />;
  }
}

function PetSvg({ state }: { state: PetState }) {
  const { stage, element, second, mood } = state;
  if (stage.id === 'egg') {
    return (
      <svg viewBox="0 0 200 200" width="150" height="150" aria-hidden="true">
        <ellipse cx="100" cy="176" rx="40" ry="7" fill="rgba(0,0,0,0.12)" />
        <g className="code-pet-egg">
          <path d="M100 40 C140 40 156 110 150 136 C144 162 124 174 100 174 C76 174 56 162 50 136 C44 110 60 40 100 40 Z" fill="#fbf6ea" stroke="#cbbfa6" strokeWidth="4" />
          <circle cx="82" cy="92" r="9" fill="#ffd56b" opacity="0.8" />
          <circle cx="120" cy="120" r="12" fill="#8fd3ff" opacity="0.8" />
          <circle cx="90" cy="146" r="7" fill="#ff9bb8" opacity="0.8" />
          <circle cx="122" cy="76" r="6" fill="#a7e8a1" opacity="0.8" />
        </g>
      </svg>
    );
  }
  const r = STAGE_SIZE[stage.id] ?? 44;
  const at = (s: string) => ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(stage.id) >= ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(s);
  const cy = 118;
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
      <ellipse cx="100" cy="178" rx={r * 0.85} ry="7" fill="rgba(0,0,0,0.12)" />
      <g className="code-pet-body">
        {at('master') && (
          <g fill={element.belly} stroke={element.shade} strokeWidth="3" opacity="0.95">
            <path d={`M${100 - r + 6} ${cy - 6} q-34 -30 -38 6 q14 -4 20 8 q6 -10 18 -4z`} />
            <path d={`M${100 + r - 6} ${cy - 6} q34 -30 38 6 q-14 -4 -20 8 q-6 -10 -18 -4z`} />
          </g>
        )}
        {at('teen') && (
          <path d={`M${100 + r - 6} ${cy + 18} q30 0 26 -28 q-2 -8 6 -10`} fill="none" stroke={element.shade} strokeWidth="9" strokeLinecap="round" />
        )}
        {at('kid') && (
          <g fill={element.color} stroke={element.shade} strokeWidth="3" strokeLinejoin="round">
            <path d={`M${100 - r * 0.62} ${top + 14} L${100 - r * 0.75} ${top - 14} L${100 - r * 0.2} ${top + 4} Z`} />
            <path d={`M${100 + r * 0.62} ${top + 14} L${100 + r * 0.75} ${top - 14} L${100 + r * 0.2} ${top + 4} Z`} />
          </g>
        )}
        <ellipse cx="84" cy={cy + r - 4} rx="11" ry="7" fill={element.shade} />
        <ellipse cx="116" cy={cy + r - 4} rx="11" ry="7" fill={element.shade} />
        <ellipse cx="100" cy={cy} rx={r} ry={r * 0.94} fill={element.color} stroke={element.shade} strokeWidth="3.5" />
        <ellipse cx="100" cy={cy + r * 0.38} rx={r * 0.62} ry={r * 0.46} fill={element.belly} />
        {/* The second element as a gem on its forehead. */}
        {second && (
          <path
            d={`M100 ${top + 6} l7 9 l-7 9 l-7 -9 z`}
            fill={second.color}
            stroke={second.shade}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {at('adult') && (
          <text x="100" y={cy + r * 0.52} textAnchor="middle" fontSize={r * 0.42}>
            {element.icon}
          </text>
        )}
        {(mood === 'full' || mood === 'ok' || mood === 'unknown') && (
          <g fill="#ff8fa3" opacity="0.55">
            <ellipse cx="72" cy="120" rx="7" ry="4.5" />
            <ellipse cx="128" cy="120" rx="7" ry="4.5" />
          </g>
        )}
        <Eyes mood={mood} />
        <Mouth mood={mood} />
        {stage.id === 'legend' && (
          <path d={`M78 ${top - 2} L82 ${top - 22} L92 ${top - 8} L100 ${top - 26} L108 ${top - 8} L118 ${top - 22} L122 ${top - 2} Z`} fill="#ffd34d" stroke="#c99700" strokeWidth="3" strokeLinejoin="round" />
        )}
      </g>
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
