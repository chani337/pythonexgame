import { useEffect, useMemo, useState } from 'react';
import type { Problem, ProblemTrack } from '../data/problems';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  isValidPetTrack,
  MOOD_LABEL,
  PET_ELEMENT_CHOICES,
  PET_ELEMENT_UNLOCK_SOLVES,
  petActionLine,
  petLine,
  petState,
  pickFood,
} from '../utils/codePet';
import type { PetAction, PetMood, PetState } from '../utils/codePet';
import { kstDate } from '../utils/winterEvent';

interface CodePetProps {
  problems: Problem[];
  solvedIds: string[];
  onSelectProblem: (problem: Problem) => void;
}

const DEFAULT_PET_NAME = '비트';
const MAX_PET_NAME_LEN = 8;

function petElementStorageKey(userId?: string | null): string {
  return `pyquests_pet_element_${userId || 'guest'}`;
}

function petNameStorageKey(userId?: string | null): string {
  return `pyquests_pet_name_${userId || 'guest'}`;
}

function petCareStorageKey(userId?: string | null): string {
  return `pyquests_pet_care_${userId || 'guest'}_${kstDate(new Date())}`;
}

function readStoredPetTrack(userId?: string | null): ProblemTrack | null {
  try {
    const raw = localStorage.getItem(petElementStorageKey(userId));
    return isValidPetTrack(raw) ? raw : null;
  } catch {
    return null;
  }
}

function readStoredPetName(userId?: string | null): string {
  try {
    const raw = localStorage.getItem(petNameStorageKey(userId))?.trim();
    return raw ? raw.slice(0, MAX_PET_NAME_LEN) : DEFAULT_PET_NAME;
  } catch {
    return DEFAULT_PET_NAME;
  }
}

function readStoredCareCount(userId?: string | null): number {
  try {
    const raw = parseInt(localStorage.getItem(petCareStorageKey(userId)) || '0', 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
}

// 코딩 펫 (레트로 다마고치 프레임 + 픽셀 펫) on the dashboard.
export default function CodePet({ problems, solvedIds, onSelectProblem }: CodePetProps) {
  const { user } = useAuth();
  const [solvedAt, setSolvedAt] = useState<string[]>([]);
  const [tap, setTap] = useState(0);
  const [petCount, setPetCount] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [careToday, setCareToday] = useState<number>(() => readStoredCareCount(user?.id));
  const [animMode, setAnimMode] = useState<'idle' | 'hop' | 'dance'>('idle');
  const [fx, setFx] = useState<'none' | 'heart' | 'star'>('none');
  const [bubble, setBubble] = useState<string | null>(null);
  const [chosenTrack, setChosenTrack] = useState<ProblemTrack | null>(() => readStoredPetTrack(user?.id));
  const [pickerOpen, setPickerOpen] = useState(false);

  const [petName, setPetName] = useState<string>(() => readStoredPetName(user?.id));
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(petName);

  // Reload per-account preferences when signing in/out.
  useEffect(() => {
    setChosenTrack(readStoredPetTrack(user?.id));
    const loadedName = readStoredPetName(user?.id);
    setPetName(loadedName);
    setNameDraft(loadedName);
    setCareToday(readStoredCareCount(user?.id));
    setPickerOpen(false);
    setEditingName(false);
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
    const t = setTimeout(() => setBubble(null), 4000);
    return () => clearTimeout(t);
  }, [bubble]);

  useEffect(() => {
    if (fx === 'none') return;
    const t = setTimeout(() => setFx('none'), 1600);
    return () => clearTimeout(t);
  }, [fx]);

  const triggerAnim = (mode: 'hop' | 'dance') => {
    setAnimMode('idle');
    requestAnimationFrame(() => setAnimMode(mode));
  };

  const bumpCareToday = () => {
    setCareToday((prev) => {
      const nextVal = prev + 1;
      try {
        localStorage.setItem(petCareStorageKey(user?.id), String(nextVal));
      } catch {
        // Ignore storage errors.
      }
      return nextVal;
    });
  };

  const poke = () => {
    setBubble(petLine(state, tap));
    setTap((n) => n + 1);
    setFx('heart');
    triggerAnim('hop');
  };

  const handleCareAction = (action: PetAction) => {
    if (action === 'pet') {
      setBubble(petActionLine(state, 'pet', petName, petCount));
      setPetCount((n) => n + 1);
      setFx('heart');
      triggerAnim('hop');
    } else {
      setBubble(petActionLine(state, 'play', petName, playCount));
      setPlayCount((n) => n + 1);
      setFx('star');
      triggerAnim('dance');
    }
    bumpCareToday();
  };

  const handleSaveName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, MAX_PET_NAME_LEN) || DEFAULT_PET_NAME;
    setPetName(cleaned);
    setNameDraft(cleaned);
    setEditingName(false);
    try {
      localStorage.setItem(petNameStorageKey(user?.id), cleaned);
    } catch {
      // Ignore storage errors.
    }
    setBubble(`안녕! 이제부터 내 이름은 "${cleaned}"야! 💖`);
    setFx('heart');
    triggerAnim('hop');
  };

  const handleSelectTrack = (track: ProblemTrack | null, label: string) => {
    setChosenTrack(track);
    setPickerOpen(false);
    try {
      const key = petElementStorageKey(user?.id);
      if (track) localStorage.setItem(key, track);
      else localStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
    setBubble(track ? `${label} 속성으로 변신 완료! ✨` : '가장 많이 푼 과목 속성으로 돌아왔어요! 🔄');
    setFx('star');
    triggerAnim('dance');
  };

  const { stage, next, element, second, mood, canChooseElement, isCustomElement } = state;
  const toNextPct = next ? ((state.solved - stage.min) / (next.min - stage.min)) * 100 : 100;
  const solvesToUnlock = Math.max(0, PET_ELEMENT_UNLOCK_SOLVES - state.solved);

  // Retro LCD affection hearts (1..5) based on mood + today's care interactions.
  const baseHearts =
    stage.id === 'egg' ? 2 : mood === 'full' ? 4 : mood === 'ok' ? 3 : mood === 'hungry' ? 2 : mood === 'unknown' ? 3 : 1;
  const filledHearts = Math.min(5, baseHearts + (careToday >= 3 ? 2 : careToday >= 1 ? 1 : 0));

  return (
    <div
      className="glass-card code-pet-card"
      style={{
        borderLeft: `5px solid ${element.shade}`,
        background: `linear-gradient(135deg, ${element.belly}40 0%, #ffffff 60%)`,
      }}
    >
      {/* Retro Tamagotchi Handheld Device */}
      <div className="code-pet-stage">
        {bubble && <div className="code-pet-bubble">{bubble}</div>}

        <div
          className="tama-shell"
          style={{
            background: `linear-gradient(160deg, ${element.belly} 0%, ${element.color}44 100%)`,
            borderColor: element.shade,
          }}
        >
          <div className="tama-keyring" style={{ borderColor: element.shade }} aria-hidden="true" />
          <div className="tama-brand" style={{ color: element.shade }}>
            PY·GOTCHI
          </div>

          {/* Retro Pixel LCD Screen */}
          <button
            type="button"
            className={`tama-screen code-pet-art mood-${mood}${animMode === 'hop' ? ' hop' : ''}${animMode === 'dance' ? ' dance' : ''}`}
            onClick={poke}
            onAnimationEnd={() => setAnimMode('idle')}
            aria-label={`${petName} 쓰다듬기`}
            title="화면을 눌러 말 걸기"
          >
            <div className="tama-lcd-bar" aria-hidden="true">
              <span className="tama-hearts">
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={i < filledHearts ? 'on' : 'off'}>
                    ♥
                  </span>
                ))}
              </span>
              <span className="tama-lcd-stage">{stage.name}</span>
            </div>

            <PixelPetSvg state={state} fx={fx} />
          </button>

          {/* 3 Tactile Tamagotchi Buttons */}
          <div className="tama-buttons">
            <button
              type="button"
              className="tama-btn"
              onClick={() => handleCareAction('pet')}
              title="쓰다듬어 주기"
            >
              <span className="tama-btn-dot" style={{ background: '#ff7eb6', borderColor: element.shade }} />
              <span>쓰다듬기</span>
            </button>
            <button
              type="button"
              className="tama-btn"
              onClick={() => handleCareAction('play')}
              title="같이 놀아주기"
            >
              <span className="tama-btn-dot" style={{ background: '#ffd34d', borderColor: element.shade }} />
              <span>놀아주기</span>
            </button>
            <button
              type="button"
              className="tama-btn"
              onClick={() => (food ? onSelectProblem(food) : handleCareAction('play'))}
              title={food ? `밥 주기: ${food.title}` : '모든 문제를 다 풀었어요!'}
            >
              <span className="tama-btn-dot" style={{ background: '#63d471', borderColor: element.shade }} />
              <span>밥 주기</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Info Panel */}
      <div className="code-pet-info">
        <div className="code-pet-title">
          {editingName ? (
            <form onSubmit={handleSaveName} className="code-pet-name-form">
              <input
                type="text"
                value={nameDraft}
                maxLength={MAX_PET_NAME_LEN}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setNameDraft(petName);
                    setEditingName(false);
                  }
                }}
                autoFocus
                aria-label="펫 이름 입력"
                placeholder="펫 이름 (최대 8자)"
              />
              <button type="submit" className="code-pet-name-save">
                저장
              </button>
              <button
                type="button"
                className="code-pet-name-cancel"
                onClick={() => {
                  setNameDraft(petName);
                  setEditingName(false);
                }}
              >
                취소
              </button>
            </form>
          ) : (
            <>
              <strong>{petName}</strong>
              <button
                type="button"
                className="code-pet-rename-btn"
                onClick={() => {
                  setNameDraft(petName);
                  setEditingName(true);
                }}
                title="펫 이름 바꾸기"
              >
                ✏️ 이름
              </button>
            </>
          )}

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
                  triggerAnim('hop');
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
            ? '문제를 하나 풀면 알이 깨어나요. 쓰다듬고 놀아주며 응원 받아 보세요!'
            : mood === 'unknown'
              ? '문제를 풀수록 도트 펫이 진화해요. 로그인하면 밥 먹은 날도 기억해요.'
              : `${MOOD_LABEL[mood]}${state.mealsToday ? ` · 오늘 ${state.mealsToday}번 먹었어요` : ''}${careToday ? ` · 오늘 교감 ${careToday}회` : ''}`}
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

        <div className="code-pet-actions">
          {food && (
            <button type="button" className="code-pet-feed" onClick={() => onSelectProblem(food)}>
              🍚 {mood === 'asleep' ? '깨우기' : '밥 주기'}: <span>{food.title}</span>
            </button>
          )}
          <button type="button" className="code-pet-care-btn" onClick={() => handleCareAction('pet')}>
            ✋ 쓰다듬기
          </button>
          <button type="button" className="code-pet-care-btn" onClick={() => handleCareAction('play')}>
            🎮 놀아주기
          </button>
        </div>
      </div>
    </div>
  );
}

/** Crisp 24x24 retro pixel-art pet sprite rendered inside the Tamagotchi LCD. */
function PixelPetSvg({ state, fx }: { state: PetState; fx: 'none' | 'heart' | 'star' }) {
  const { stage, element, mood } = state;
  const ink = '#243020';

  if (stage.id === 'egg') {
    return (
      <svg viewBox="0 0 24 24" width="116" height="116" shapeRendering="crispEdges" aria-hidden="true">
        {/* Pixel ground shadow */}
        <rect x="8" y="21" width="8" height="1" fill="#9fb28e" />
        <g className="code-pet-egg">
          {/* Egg outline */}
          <rect x="10" y="6" width="4" height="1" fill={ink} />
          <rect x="8" y="7" width="2" height="1" fill={ink} />
          <rect x="14" y="7" width="2" height="1" fill={ink} />
          <rect x="7" y="8" width="1" height="2" fill={ink} />
          <rect x="16" y="8" width="1" height="2" fill={ink} />
          <rect x="6" y="10" width="1" height="7" fill={ink} />
          <rect x="17" y="10" width="1" height="7" fill={ink} />
          <rect x="7" y="17" width="1" height="2" fill={ink} />
          <rect x="16" y="17" width="1" height="2" fill={ink} />
          <rect x="8" y="19" width="8" height="1" fill={ink} />
          {/* Egg body fill */}
          <rect x="10" y="7" width="4" height="1" fill="#fffdf5" />
          <rect x="8" y="8" width="8" height="2" fill="#fffdf5" />
          <rect x="7" y="10" width="10" height="7" fill="#fffdf5" />
          <rect x="8" y="17" width="8" height="2" fill="#f7eedc" />
          {/* Pastel pixel polka dots */}
          <rect x="9" y="10" width="2" height="2" fill="#ffd34d" />
          <rect x="13" y="13" width="2" height="2" fill="#6ec3ff" />
          <rect x="9" y="15" width="2" height="2" fill="#ff9ebb" />
          <rect x="13" y="9" width="1" height="1" fill="#7ce06c" />
          {/* Glossy shine */}
          <rect x="8" y="9" width="1" height="2" fill="#ffffff" />
        </g>
        <PixelFx fx={fx} mood={mood} />
      </svg>
    );
  }

  const at = (s: string) =>
    ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(stage.id) >=
    ['kid', 'teen', 'adult', 'master', 'legend'].indexOf(s);
  const isBaby = stage.id === 'baby';
  const happyFace = mood === 'full' || fx !== 'none';

  return (
    <svg viewBox="0 0 24 24" width="116" height="116" shapeRendering="crispEdges" aria-hidden="true">
      {/* Pixel ground shadow */}
      <rect x={isBaby ? 8 : 7} y="21" width={isBaby ? 8 : 10} height="1" fill="#9fb28e" />

      <g className="code-pet-body">
        {/* Master+: adorable pixel wings */}
        {at('master') && (
          <g>
            <rect x="3" y="10" width="2" height="1" fill={ink} />
            <rect x="2" y="11" width="1" height="3" fill={ink} />
            <rect x="3" y="14" width="2" height="1" fill={ink} />
            <rect x="3" y="11" width="3" height="3" fill={element.belly} />
            <rect x="19" y="10" width="2" height="1" fill={ink} />
            <rect x="21" y="11" width="1" height="3" fill={ink} />
            <rect x="19" y="14" width="2" height="1" fill={ink} />
            <rect x="18" y="11" width="3" height="3" fill={element.belly} />
          </g>
        )}

        {/* Teen+: cute wagging pixel tail */}
        {at('teen') && (
          <g>
            <rect x="18" y="16" width="2" height="2" fill={element.shade} />
            <rect x="19" y="14" width="2" height="2" fill={element.color} />
            <rect x="20" y="13" width="1" height="1" fill={element.shade} />
          </g>
        )}

        {/* Kid+: cute pixel ears with pink inner pixel */}
        {at('kid') && (
          <g>
            <rect x="7" y="6" width="2" height="1" fill={ink} />
            <rect x="6" y="7" width="1" height="2" fill={ink} />
            <rect x="9" y="7" width="1" height="1" fill={ink} />
            <rect x="7" y="7" width="2" height="2" fill={element.color} />
            <rect x="8" y="8" width="1" height="1" fill="#ffa6c1" />

            <rect x="15" y="6" width="2" height="1" fill={ink} />
            <rect x="17" y="7" width="1" height="2" fill={ink} />
            <rect x="14" y="7" width="1" height="1" fill={ink} />
            <rect x="15" y="7" width="2" height="2" fill={element.color} />
            <rect x="15" y="8" width="1" height="1" fill="#ffa6c1" />
          </g>
        )}

        {/* Element pixel topper (or golden crown at Legend!) */}
        {stage.id === 'legend' ? (
          <g>
            <rect x="9" y="5" width="6" height="2" fill="#ffd34d" />
            <rect x="9" y="4" width="1" height="1" fill="#ffd34d" />
            <rect x="11" y="3" width="2" height="2" fill="#ffd34d" />
            <rect x="14" y="4" width="1" height="1" fill="#ffd34d" />
            <rect x="11" y="5" width="2" height="1" fill="#ff5c8a" />
            <rect x="9" y="7" width="6" height="1" fill="#c99700" />
          </g>
        ) : (
          <ElementPixelTopper elementId={element.id} yOffset={isBaby ? 2 : 0} />
        )}

        {/* Main Pixel Body */}
        {isBaby ? (
          <g>
            <rect x="9" y="10" width="6" height="1" fill={ink} />
            <rect x="8" y="11" width="1" height="1" fill={ink} />
            <rect x="15" y="11" width="1" height="1" fill={ink} />
            <rect x="7" y="12" width="1" height="6" fill={ink} />
            <rect x="16" y="12" width="1" height="6" fill={ink} />
            <rect x="8" y="18" width="8" height="1" fill={ink} />
            <rect x="9" y="11" width="6" height="1" fill={element.color} />
            <rect x="8" y="12" width="8" height="6" fill={element.color} />
            <rect x="9" y="16" width="6" height="2" fill={element.belly} />
            {/* Head shine */}
            <rect x="9" y="12" width="2" height="1" fill="#ffffff" opacity="0.65" />
            {/* Tiny baby feet */}
            <rect x="9" y="19" width="2" height="1" fill={element.shade} />
            <rect x="13" y="19" width="2" height="1" fill={element.shade} />
          </g>
        ) : (
          <g>
            {/* Rounded pixel outline */}
            <rect x="8" y="8" width="8" height="1" fill={ink} />
            <rect x="7" y="9" width="1" height="1" fill={ink} />
            <rect x="16" y="9" width="1" height="1" fill={ink} />
            <rect x="6" y="10" width="1" height="8" fill={ink} />
            <rect x="17" y="10" width="1" height="8" fill={ink} />
            <rect x="7" y="18" width="1" height="1" fill={ink} />
            <rect x="16" y="18" width="1" height="1" fill={ink} />
            <rect x="8" y="19" width="8" height="1" fill={ink} />
            {/* Body fill */}
            <rect x="8" y="9" width="8" height="1" fill={element.color} />
            <rect x="7" y="10" width="10" height="8" fill={element.color} />
            <rect x="8" y="18" width="8" height="1" fill={element.color} />
            {/* Soft belly patch */}
            <rect x="9" y="15" width="6" height="4" fill={element.belly} />
            {/* Glossy top-left shine */}
            <rect x="8" y="10" width="2" height="1" fill="#ffffff" opacity="0.65" />
            {/* Tiny stubby pixel paws */}
            <rect x="5" y="14" width="1" height="2" fill={element.shade} />
            <rect x="18" y="14" width="1" height="2" fill={element.shade} />
            {/* Cute pixel feet */}
            <rect x="8" y="20" width="2" height="1" fill={element.shade} />
            <rect x="14" y="20" width="2" height="1" fill={element.shade} />
            {/* Adult+: cute pixel scarf & gem */}
            {at('adult') && (
              <g>
                <rect x="8" y="16" width="8" height="1" fill={element.shade} />
                <rect x="11" y="16" width="2" height="2" fill="#ffd34d" />
              </g>
            )}
          </g>
        )}

        {/* Pixel Face */}
        <PixelFace mood={mood} happy={happyFace} yOffset={isBaby ? 1 : 0} />
      </g>

      <PixelFx fx={fx} mood={mood} />
    </svg>
  );
}

function ElementPixelTopper({ elementId, yOffset }: { elementId: string; yOffset: number }) {
  const y = 6 + yOffset;
  switch (elementId) {
    case 'fire':
      return (
        <g>
          <rect x="11" y={y - 1} width="2" height="2" fill="#ff5a1f" />
          <rect x="12" y={y - 2} width="1" height="1" fill="#ffd34d" />
        </g>
      );
    case 'leaf':
      return (
        <g>
          <rect x="11" y={y} width="1" height="2" fill="#38904a" />
          <rect x="12" y={y - 1} width="2" height="1" fill="#7ce06c" />
          <rect x="9" y={y - 1} width="2" height="1" fill="#5cbf6a" />
        </g>
      );
    case 'water':
      return (
        <g>
          <rect x="11" y={y - 1} width="2" height="2" fill="#3d9bff" />
          <rect x="11" y={y - 2} width="1" height="1" fill="#b8e1ff" />
        </g>
      );
    case 'thunder':
      return (
        <g>
          <rect x="11" y={y - 2} width="2" height="1" fill="#ffd34d" />
          <rect x="10" y={y - 1} width="2" height="1" fill="#f5c518" />
          <rect x="11" y={y} width="2" height="1" fill="#ffd34d" />
        </g>
      );
    case 'star':
      return (
        <g>
          <rect x="11" y={y} width="1" height="2" fill="#6d42d6" />
          <rect x="11" y={y - 2} width="2" height="2" fill="#fff3a1" />
        </g>
      );
    case 'steel':
      return (
        <g>
          <rect x="11" y={y} width="2" height="2" fill="#5f6f84" />
          <rect x="11" y={y - 1} width="2" height="1" fill="#ff5a5f" />
        </g>
      );
    case 'rainbow':
      return (
        <g>
          <rect x="10" y={y - 1} width="1" height="1" fill="#ff6b9d" />
          <rect x="11" y={y - 2} width="2" height="1" fill="#ffd34d" />
          <rect x="13" y={y - 1} width="1" height="1" fill="#5cd6ff" />
        </g>
      );
    default:
      return null;
  }
}

function PixelFace({ mood, happy, yOffset }: { mood: PetMood; happy: boolean; yOffset: number }) {
  const ink = '#243020';
  const y = 12 + yOffset;

  if (mood === 'asleep') {
    return (
      <g>
        <rect x="8" y={y + 1} width="3" height="1" fill={ink} />
        <rect x="13" y={y + 1} width="3" height="1" fill={ink} />
        <rect x="11" y={y + 3} width="2" height="1" fill={ink} />
      </g>
    );
  }

  if (happy) {
    return (
      <g>
        {/* Happy ^ ^ pixel eyes */}
        <rect x="8" y={y + 1} width="1" height="1" fill={ink} />
        <rect x="9" y={y} width="1" height="1" fill={ink} />
        <rect x="10" y={y + 1} width="1" height="1" fill={ink} />
        <rect x="13" y={y + 1} width="1" height="1" fill={ink} />
        <rect x="14" y={y} width="1" height="1" fill={ink} />
        <rect x="15" y={y + 1} width="1" height="1" fill={ink} />
        {/* Rosy pixel cheeks */}
        <rect x="7" y={y + 2} width="2" height="1" fill="#ff7eb6" />
        <rect x="15" y={y + 2} width="2" height="1" fill="#ff7eb6" />
        {/* Big happy smile */}
        <rect x="11" y={y + 2} width="2" height="2" fill="#ff5c77" />
      </g>
    );
  }

  if (mood === 'hungry' || mood === 'starving') {
    return (
      <g>
        <rect x="9" y={y} width="2" height="2" fill={ink} />
        <rect x="13" y={y} width="2" height="2" fill={ink} />
        <rect x="9" y={y} width="1" height="1" fill="#ffffff" />
        <rect x="13" y={y} width="1" height="1" fill="#ffffff" />
        {mood === 'starving' && <rect x="8" y={y + 2} width="1" height="2" fill="#5cc2ff" />}
        {/* Wavy/sad mouth */}
        <rect x="11" y={y + 3} width="2" height="1" fill={ink} />
      </g>
    );
  }

  return (
    <g>
      {/* Cute sparkling 2x2 pixel eyes */}
      <rect x="9" y={y} width="2" height="2" fill={ink} />
      <rect x="13" y={y} width="2" height="2" fill={ink} />
      <rect x="9" y={y} width="1" height="1" fill="#ffffff" />
      <rect x="13" y={y} width="1" height="1" fill="#ffffff" />
      {/* Rosy pixel cheeks */}
      <rect x="7" y={y + 2} width="2" height="1" fill="#ff9ebb" />
      <rect x="15" y={y + 2} width="2" height="1" fill="#ff9ebb" />
      {/* Cute pixel smile */}
      <rect x="11" y={y + 2} width="2" height="1" fill={ink} />
    </g>
  );
}

function PixelFx({ fx, mood }: { fx: 'none' | 'heart' | 'star'; mood: PetMood }) {
  if (fx === 'heart') {
    return (
      <g className="code-pet-zzz">
        {/* Pixel heart top-right */}
        <rect x="17" y="4" width="1" height="1" fill="#ff5c8a" />
        <rect x="19" y="4" width="1" height="1" fill="#ff5c8a" />
        <rect x="16" y="5" width="5" height="1" fill="#ff5c8a" />
        <rect x="17" y="6" width="3" height="1" fill="#ff5c8a" />
        <rect x="18" y="7" width="1" height="1" fill="#ff5c8a" />
        {/* Tiny heart top-left */}
        <rect x="4" y="6" width="1" height="1" fill="#ff8fab" />
        <rect x="6" y="6" width="1" height="1" fill="#ff8fab" />
        <rect x="4" y="7" width="3" height="1" fill="#ff8fab" />
        <rect x="5" y="8" width="1" height="1" fill="#ff8fab" />
      </g>
    );
  }
  if (fx === 'star') {
    return (
      <g className="code-pet-zzz">
        <rect x="18" y="4" width="1" height="3" fill="#ffaa00" />
        <rect x="17" y="5" width="3" height="1" fill="#ffaa00" />
        <rect x="4" y="6" width="1" height="3" fill="#7c4dff" />
        <rect x="3" y="7" width="3" height="1" fill="#7c4dff" />
      </g>
    );
  }
  if (mood === 'asleep') {
    return (
      <g className="code-pet-zzz" fill="#4f6345">
        <rect x="17" y="5" width="3" height="1" />
        <rect x="18" y="6" width="1" height="1" />
        <rect x="17" y="7" width="3" height="1" />
      </g>
    );
  }
  if (mood === 'full') {
    return (
      <g className="code-pet-zzz">
        <rect x="18" y="5" width="1" height="3" fill="#ffaa00" opacity="0.85" />
        <rect x="17" y="6" width="3" height="1" fill="#ffaa00" opacity="0.85" />
      </g>
    );
  }
  return null;
}
