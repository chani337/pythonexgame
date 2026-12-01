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
import type { PetAction, PetMood } from '../utils/codePet';
import { levelFor, totalXp } from '../utils/levels';
import {
  availableXpFor,
  ITEM_BY_ID,
  readStoredWardrobe,
  WARDROBE_ITEMS,
  WARDROBE_SLOTS,
  writeStoredWardrobe,
} from '../utils/petWardrobe';
import type { EquippedWardrobe, StoredWardrobe, WardrobeItem, WardrobeSlot } from '../utils/petWardrobe';
import { kstDate } from '../utils/winterEvent';

interface CodePetProps {
  problems: Problem[];
  solvedIds: string[];
  onSelectProblem: (problem: Problem) => void;
}

const DEFAULT_PET_NAME = '코디';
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

// 나만의 픽셀 코딩 캐릭터 + XP 코디 상점 (100% 오리지널 치비 픽셀 아바타)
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
  const [trackPickerOpen, setTrackPickerOpen] = useState(false);

  const [petName, setPetName] = useState<string>(() => readStoredPetName(user?.id));
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(petName);

  // XP Dress-up Wardrobe state
  const [wardrobe, setWardrobe] = useState<StoredWardrobe>(() => readStoredWardrobe(user?.id));
  const [activeSlot, setActiveSlot] = useState<WardrobeSlot>('outfit');
  const [previewItem, setPreviewItem] = useState<WardrobeItem | null>(null);

  // Reload per-account preferences when signing in/out.
  useEffect(() => {
    setChosenTrack(readStoredPetTrack(user?.id));
    const loadedName = readStoredPetName(user?.id);
    setPetName(loadedName);
    setNameDraft(loadedName);
    setCareToday(readStoredCareCount(user?.id));
    setWardrobe(readStoredWardrobe(user?.id));
    setPreviewItem(null);
    setTrackPickerOpen(false);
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

  // Earned XP from solved problems; spending here only reduces available wardrobe XP (ranking XP stays intact).
  const earnedXp = useMemo(() => totalXp(problems, solvedIds), [problems, solvedIds]);
  const availableXp = useMemo(() => availableXpFor(earnedXp, wardrobe.ownedIds), [earnedXp, wardrobe.ownedIds]);
  const level = useMemo(() => levelFor(earnedXp), [earnedXp]);
  const ownedSet = useMemo(() => new Set(wardrobe.ownedIds), [wardrobe.ownedIds]);

  const displayedEquipped: EquippedWardrobe = useMemo(() => {
    if (!previewItem) return wardrobe.equipped;
    return { ...wardrobe.equipped, [previewItem.slot]: previewItem.id };
  }, [wardrobe.equipped, previewItem]);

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
    setTrackPickerOpen(false);
    try {
      const key = petElementStorageKey(user?.id);
      if (track) localStorage.setItem(key, track);
      else localStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
    setBubble(track ? `${label} 문제를 추천해 줄게요! ✨` : '가장 많이 푼 과목으로 추천을 맞췄어요! 🔄');
    setFx('star');
    triggerAnim('hop');
  };

  const handleItemClick = (item: WardrobeItem) => {
    if (ownedSet.has(item.id)) {
      const nextWardrobe: StoredWardrobe = {
        ...wardrobe,
        equipped: { ...wardrobe.equipped, [item.slot]: item.id },
      };
      setWardrobe(nextWardrobe);
      writeStoredWardrobe(user?.id, nextWardrobe);
      if (previewItem?.slot === item.slot) setPreviewItem(null);
      setBubble(`${item.icon} ${item.name} 장착 완료! 어때요? ✨`);
      setFx('heart');
      triggerAnim('hop');
      return;
    }

    // Unowned item: try it on in live preview!
    setPreviewItem((prev) => (prev?.id === item.id ? null : item));
    const need = Math.max(0, item.price - availableXp);
    setBubble(
      need === 0
        ? `${item.icon} ${item.name} 너무 잘 어울려요! 지금 바로 살 수 있어요 🛍️`
        : `${item.icon} ${item.name} 미리보기! ${need.toLocaleString()} XP만 더 모으면 살 수 있어요 💪`,
    );
    triggerAnim('hop');
  };

  const handleBuyPreview = (item: WardrobeItem) => {
    if (ownedSet.has(item.id) || availableXp < item.price) return;
    const nextWardrobe: StoredWardrobe = {
      ownedIds: [...wardrobe.ownedIds, item.id],
      equipped: { ...wardrobe.equipped, [item.slot]: item.id },
    };
    setWardrobe(nextWardrobe);
    writeStoredWardrobe(user?.id, nextWardrobe);
    setPreviewItem(null);
    setBubble(`🎉 ${item.icon} ${item.name} 구매 & 착용 완료! 멋져요!`);
    setFx('star');
    triggerAnim('dance');
  };

  const { stage, element, mood, canChooseElement, isCustomElement } = state;
  const solvesToUnlock = Math.max(0, PET_ELEMENT_UNLOCK_SOLVES - state.solved);
  const slotItems = useMemo(() => WARDROBE_ITEMS.filter((i) => i.slot === activeSlot), [activeSlot]);
  const ownedPaidCount = wardrobe.ownedIds.filter((id) => (ITEM_BY_ID.get(id)?.price ?? 0) > 0).length;
  const totalPaidCount = WARDROBE_ITEMS.filter((i) => i.price > 0).length;

  const baseHearts =
    stage.id === 'egg' ? 3 : mood === 'full' ? 4 : mood === 'ok' ? 3 : mood === 'hungry' ? 2 : mood === 'unknown' ? 3 : 1;
  const filledHearts = Math.min(5, baseHearts + (careToday >= 3 ? 2 : careToday >= 1 ? 1 : 0));

  return (
    <div
      className="glass-card code-pet-card avatar-studio-card"
      style={{
        borderLeft: `5px solid ${element.shade}`,
      }}
    >
      {/* Top Row: Retro Handheld Character Stage + Profile & XP Wallet */}
      <div className="avatar-top-row">
        {/* Left: Retro Handheld Character Stage */}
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
              PY·STUDIO
            </div>

            <button
              type="button"
              className={`tama-screen code-pet-art mood-${mood}${animMode === 'hop' ? ' hop' : ''}${animMode === 'dance' ? ' dance' : ''}`}
              onClick={poke}
              onAnimationEnd={() => setAnimMode('idle')}
              aria-label={`${petName}에게 말 걸기`}
              title="캐릭터를 눌러 말 걸기"
            >
              <div className="tama-lcd-bar" aria-hidden="true">
                <span className="tama-hearts">
                  {Array.from({ length: 5 }, (_, i) => (
                    <span key={i} className={i < filledHearts ? 'on' : 'off'}>
                      ♥
                    </span>
                  ))}
                </span>
                <span className="tama-lcd-stage">Lv.{level}</span>
              </div>

              <ChibiAvatarSvg equipped={displayedEquipped} mood={mood} fx={fx} />
            </button>

            <div className="tama-buttons">
              <button type="button" className="tama-btn" onClick={() => handleCareAction('pet')} title="쓰다듬어 주기">
                <span className="tama-btn-dot" style={{ background: '#ff7eb6', borderColor: element.shade }} />
                <span>쓰다듬기</span>
              </button>
              <button type="button" className="tama-btn" onClick={() => handleCareAction('play')} title="같이 놀아주기">
                <span className="tama-btn-dot" style={{ background: '#ffd34d', borderColor: element.shade }} />
                <span>놀아주기</span>
              </button>
              <button
                type="button"
                className="tama-btn"
                onClick={() => (food ? onSelectProblem(food) : handleCareAction('play'))}
                title={food ? `XP 벌기: ${food.title}` : '모든 문제를 다 풀었어요!'}
              >
                <span className="tama-btn-dot" style={{ background: '#63d471', borderColor: element.shade }} />
                <span>XP 벌기</span>
              </button>
            </div>
          </div>

          {previewItem && (
            <div className="avatar-preview-bar">
              <div className="avatar-preview-label">
                👀 미리보기: <strong>{previewItem.icon} {previewItem.name}</strong>
              </div>
              <div className="avatar-preview-btns">
                {availableXp >= previewItem.price ? (
                  <button
                    type="button"
                    className="avatar-buy-btn"
                    onClick={() => handleBuyPreview(previewItem)}
                  >
                    🛍️ {previewItem.price.toLocaleString()} XP 구매
                  </button>
                ) : (
                  <button
                    type="button"
                    className="avatar-earn-btn"
                    onClick={() => food && onSelectProblem(food)}
                    disabled={!food}
                  >
                    🍚 {(previewItem.price - availableXp).toLocaleString()} XP 더 모으기
                  </button>
                )}
                <button
                  type="button"
                  className="avatar-cancel-btn"
                  onClick={() => setPreviewItem(null)}
                >
                  벗기
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Character Info, XP Wallet, Care & Problem Recommendation */}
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
                  aria-label="캐릭터 이름 입력"
                  placeholder="이름 (최대 8자)"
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
                  title="캐릭터 이름 바꾸기"
                >
                  ✏️ 이름
                </button>
              </>
            )}

            <span className="code-pet-chip" style={{ background: element.belly, color: element.shade }}>
              {element.icon} {stage.id === 'egg' ? '입문자' : `${element.name} 코더`}
            </span>
            <span className="code-pet-stage-name">Lv.{level}</span>
            {stage.id !== 'egg' &&
              (canChooseElement ? (
                <button
                  type="button"
                  className={`code-pet-type-btn${trackPickerOpen ? ' open' : ''}`}
                  onClick={() => setTrackPickerOpen((prev) => !prev)}
                  aria-expanded={trackPickerOpen}
                  title="테마 색상과 추천 과목을 바꿀 수 있어요"
                >
                  ✨ {trackPickerOpen ? '닫기' : '테마 바꾸기'}
                </button>
              ) : (
                <button
                  type="button"
                  className="code-pet-type-btn locked"
                  onClick={() => {
                    setBubble(`${solvesToUnlock}문제만 더 풀면 테마 색상과 추천 과목을 고를 수 있어요! ✨`);
                    triggerAnim('hop');
                  }}
                  title={`${PET_ELEMENT_UNLOCK_SOLVES}문제를 풀면 테마 색상을 자유롭게 고를 수 있어요`}
                >
                  🔒 테마 ({state.solved}/{PET_ELEMENT_UNLOCK_SOLVES})
                </button>
              ))}
          </div>

          {/* XP Wallet Card */}
          <div className="avatar-wallet">
            <div className="avatar-wallet-main">
              <span className="avatar-wallet-badge">💰 코디 XP</span>
              <strong className="avatar-wallet-amount">{availableXp.toLocaleString()} XP</strong>
              <span className="avatar-wallet-meta">
                보유 옷 {ownedPaidCount}/{totalPaidCount}
              </span>
            </div>
            <p className="avatar-wallet-note">
              문제를 풀어 모은 XP로 옷과 소품을 사서 나만의 캐릭터를 꾸며 보세요! (랭킹·레벨 XP는 줄어들지 않아요)
            </p>
          </div>

          {canChooseElement && trackPickerOpen && (
            <div className="code-pet-picker" role="region" aria-label="테마 및 추천 과목 선택">
              <div className="code-pet-picker-head">
                <span>✨ 원하는 테마 색상 &amp; 추천 과목</span>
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
            {mood === 'unknown'
              ? '아래 상점에서 못 산 옷도 먼저 입어볼 수 있어요! 문제를 풀어 XP를 모아 보세요.'
              : `${MOOD_LABEL[mood]}${state.mealsToday ? ` · 오늘 ${state.mealsToday}문제 해결` : ''}${careToday ? ` · 오늘 교감 ${careToday}회` : ''}`}
          </p>

          {user && stage.id !== 'egg' && (
            <div className="code-pet-week" aria-label="최근 7일 학습 기록">
              {state.week.map((d) => (
                <span key={d.day} className={d.fed ? 'fed' : ''} title={`${d.day.slice(5).replace('-', '/')} ${d.fed ? '문제 품!' : '쉬었어요'}`}>
                  {d.fed ? '⭐' : '·'}
                </span>
              ))}
              <em>최근 7일</em>
            </div>
          )}

          <div className="code-pet-actions">
            {food && (
              <button type="button" className="code-pet-feed" onClick={() => onSelectProblem(food)}>
                🍚 XP 벌러 가기: <span>{food.title}</span>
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

      {/* Bottom: XP Dress-Up Shop & Wardrobe */}
      <div className="avatar-shop">
        <div className="avatar-shop-header">
          <div className="avatar-shop-title">
            <span>🛍️ XP 코디 상점 &amp; 옷장</span>
            <small>안 산 아이템을 누르면 캐릭터에 먼저 입어볼 수 있어요!</small>
          </div>
          <div className="avatar-shop-tabs" role="tablist" aria-label="코디 부위 선택">
            {WARDROBE_SLOTS.map(({ slot, label, icon }) => (
              <button
                key={slot}
                type="button"
                role="tab"
                aria-selected={activeSlot === slot}
                className={`avatar-slot-tab${activeSlot === slot ? ' active' : ''}`}
                onClick={() => setActiveSlot(slot)}
              >
                <span>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="avatar-shop-grid">
          {slotItems.map((item) => {
            const owned = ownedSet.has(item.id);
            const equipped = wardrobe.equipped[item.slot] === item.id;
            const previewing = previewItem?.id === item.id;
            const affordable = availableXp >= item.price;

            return (
              <button
                key={item.id}
                type="button"
                className={`avatar-item-card${equipped ? ' equipped' : ''}${previewing ? ' previewing' : ''}${!owned && !affordable ? ' locked' : ''}`}
                onClick={() => handleItemClick(item)}
                title={item.desc}
              >
                <span className="avatar-item-swatch" style={{ background: item.accent }}>
                  {item.icon}
                </span>
                <span className="avatar-item-name">{item.name}</span>
                <span className="avatar-item-status">
                  {equipped ? (
                    <span className="tag-equipped">착용 중 ✓</span>
                  ) : owned ? (
                    <span className="tag-owned">보유 · 입기</span>
                  ) : previewing ? (
                    <span className="tag-preview">👀 입어보는 중</span>
                  ) : (
                    <span className={affordable ? 'tag-buyable' : 'tag-price'}>
                      {item.price.toLocaleString()} XP
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 100% original 32x36 chibi pixel-art paper-doll character with layered slots:
 * background -> back hair/cape -> body & outfit -> head & face -> front hair -> hat -> hand prop -> fx
 */
function ChibiAvatarSvg({
  equipped,
  mood,
  fx,
}: {
  equipped: EquippedWardrobe;
  mood: PetMood;
  fx: 'none' | 'heart' | 'star';
}) {
  const ink = '#24222c';
  const skin = '#ffe0c8';
  const skinShade = '#f2c7a8';
  const happy = mood === 'full' || fx !== 'none';

  return (
    <svg viewBox="0 0 32 36" width="128" height="144" shapeRendering="crispEdges" aria-hidden="true">
      {/* 1. Background */}
      <AvatarBg bgId={equipped.bg} />

      {/* Ground shadow */}
      <rect x="11" y="32" width="10" height="1" fill="rgba(26, 26, 40, 0.24)" />

      <g className="code-pet-body">
        {/* 2. Back hair & cape layer */}
        <AvatarHairBack hairId={equipped.hair} />
        {equipped.outfit === 'outfit_wizard' && (
          <g>
            <rect x="9" y="21" width="14" height="8" fill="#5f3dc4" />
            <rect x="8" y="24" width="16" height="5" fill="#4c2ea8" />
          </g>
        )}

        {/* 3. Chibi Body, Arms, Legs & Outfit */}
        <AvatarOutfit outfitId={equipped.outfit} skin={skin} ink={ink} />

        {/* 4. Chibi Head */}
        <g>
          {/* Rounded head outline */}
          <rect x="11" y="8" width="10" height="1" fill={ink} />
          <rect x="10" y="9" width="1" height="1" fill={ink} />
          <rect x="21" y="9" width="1" height="1" fill={ink} />
          <rect x="9" y="10" width="1" height="9" fill={ink} />
          <rect x="22" y="10" width="1" height="9" fill={ink} />
          <rect x="10" y="19" width="1" height="1" fill={ink} />
          <rect x="21" y="19" width="1" height="1" fill={ink} />
          <rect x="11" y="20" width="10" height="1" fill={ink} />
          {/* Skin fill */}
          <rect x="11" y="9" width="10" height="1" fill={skin} />
          <rect x="10" y="10" width="12" height="9" fill={skin} />
          <rect x="11" y="19" width="10" height="1" fill={skinShade} />
          {/* Cute ears */}
          <rect x="9" y="14" width="1" height="2" fill={skinShade} />
          <rect x="22" y="14" width="1" height="2" fill={skinShade} />
        </g>

        {/* 5. Face Expression & Face Accessories */}
        <AvatarFace mood={mood} happy={happy} faceId={equipped.face} ink={ink} />

        {/* 6. Front Hair */}
        <AvatarHairFront hairId={equipped.hair} ink={ink} />

        {/* 7. Hat / Headpiece */}
        <AvatarHat hatId={equipped.hat} ink={ink} />

        {/* 8. Hand-Held Prop */}
        <AvatarHandProp handId={equipped.hand} ink={ink} />
      </g>

      {/* 9. Action FX */}
      <AvatarFx fx={fx} mood={mood} />
    </svg>
  );
}

function AvatarBg({ bgId }: { bgId: string }) {
  switch (bgId) {
    case 'bg_sky':
      return (
        <g>
          <rect x="0" y="0" width="32" height="14" fill="#99d6ff" />
          <rect x="0" y="14" width="32" height="13" fill="#c5e8ff" />
          <rect x="0" y="27" width="32" height="9" fill="#9ae08b" />
          <rect x="0" y="27" width="32" height="1" fill="#74c965" />
          {/* Fluffy pixel clouds */}
          <rect x="3" y="4" width="6" height="2" fill="#ffffff" />
          <rect x="4" y="3" width="4" height="1" fill="#ffffff" />
          <rect x="22" y="6" width="7" height="2" fill="#ffffff" />
          <rect x="24" y="5" width="4" height="1" fill="#ffffff" />
        </g>
      );
    case 'bg_sakura':
      return (
        <g>
          <rect x="0" y="0" width="32" height="18" fill="#ffe3ec" />
          <rect x="0" y="18" width="32" height="10" fill="#fff2f6" />
          <rect x="0" y="28" width="32" height="8" fill="#f7d6e0" />
          {/* Falling pixel sakura petals */}
          <rect x="4" y="5" width="2" height="1" fill="#ff8fab" />
          <rect x="5" y="6" width="1" height="1" fill="#ffc2d4" />
          <rect x="25" y="4" width="2" height="1" fill="#ff8fab" />
          <rect x="24" y="12" width="2" height="1" fill="#ff9ebb" />
          <rect x="6" y="17" width="1" height="2" fill="#ff8fab" />
          <rect x="27" y="21" width="2" height="1" fill="#ffc2d4" />
        </g>
      );
    case 'bg_galaxy':
      return (
        <g>
          <rect x="0" y="0" width="32" height="16" fill="#182047" />
          <rect x="0" y="16" width="32" height="12" fill="#252f66" />
          <rect x="0" y="28" width="32" height="8" fill="#322a5e" />
          {/* Twinkling stars & crescent moon */}
          <rect x="4" y="4" width="2" height="2" fill="#ffd43b" />
          <rect x="5" y="4" width="1" height="1" fill="#182047" />
          <rect x="25" y="5" width="1" height="1" fill="#fff3a1" />
          <rect x="27" y="9" width="1" height="1" fill="#74c0fc" />
          <rect x="6" y="14" width="1" height="1" fill="#ffffff" />
          <rect x="24" y="18" width="1" height="1" fill="#ffd43b" />
          <rect x="3" y="22" width="1" height="1" fill="#da77f2" />
        </g>
      );
    case 'bg_arcade':
      return (
        <g>
          <rect x="0" y="0" width="32" height="14" fill="#28124a" />
          <rect x="0" y="14" width="32" height="13" fill="#4c1d73" />
          {/* Synthwave neon sun */}
          <rect x="11" y="15" width="10" height="4" fill="#ff6b9d" opacity="0.65" />
          <rect x="12" y="13" width="8" height="2" fill="#ffd43b" opacity="0.65" />
          {/* Neon grid floor */}
          <rect x="0" y="27" width="32" height="9" fill="#1a0b33" />
          <rect x="0" y="27" width="32" height="1" fill="#ff5ca8" />
          <rect x="0" y="31" width="32" height="1" fill="#ff5ca8" opacity="0.45" />
          <rect x="6" y="28" width="1" height="8" fill="#38d9a9" opacity="0.4" />
          <rect x="16" y="28" width="1" height="8" fill="#38d9a9" opacity="0.4" />
          <rect x="26" y="28" width="1" height="8" fill="#38d9a9" opacity="0.4" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="0" y="0" width="32" height="28" fill="#dbe8c5" />
          <rect x="0" y="28" width="32" height="8" fill="#cadbb0" />
          <rect x="0" y="28" width="32" height="1" fill="#b4c898" />
        </g>
      );
  }
}

const HAIR_PALETTE: Record<string, { main: string; hi: string; shade: string; long?: boolean }> = {
  hair_brown: { main: '#7f4f24', hi: '#a66d3b', shade: '#582f0e' },
  hair_black: { main: '#2b2d42', hi: '#4a4e69', shade: '#161724' },
  hair_pink: { main: '#ff8fab', hi: '#ffc2d1', shade: '#e05780', long: true },
  hair_mint: { main: '#4ecdc4', hi: '#96f2d7', shade: '#2b8a82', long: true },
  hair_gold: { main: '#f6c23e', hi: '#ffe58f', shade: '#c79110', long: true },
  hair_galaxy: { main: '#845ef7', hi: '#d0bfff', shade: '#5f3dc4', long: true },
};

function AvatarHairBack({ hairId }: { hairId: string }) {
  const pal = HAIR_PALETTE[hairId] ?? HAIR_PALETTE.hair_brown;
  if (!pal.long) return null;
  return (
    <g>
      <rect x="8" y="14" width="3" height="10" fill={pal.shade} />
      <rect x="21" y="14" width="3" height="10" fill={pal.shade} />
      <rect x="9" y="15" width="2" height="8" fill={pal.main} />
      <rect x="21" y="15" width="2" height="8" fill={pal.main} />
    </g>
  );
}

function AvatarHairFront({ hairId, ink }: { hairId: string; ink: string }) {
  const pal = HAIR_PALETTE[hairId] ?? HAIR_PALETTE.hair_brown;
  return (
    <g>
      {/* Top crown of hair */}
      <rect x="11" y="6" width="10" height="1" fill={ink} />
      <rect x="9" y="7" width="2" height="1" fill={ink} />
      <rect x="21" y="7" width="2" height="1" fill={ink} />
      <rect x="8" y="8" width="1" height="5" fill={ink} />
      <rect x="23" y="8" width="1" height="5" fill={ink} />

      <rect x="11" y="7" width="10" height="1" fill={pal.main} />
      <rect x="9" y="8" width="14" height="3" fill={pal.main} />
      {/* Glossy pixel highlight */}
      <rect x="12" y="8" width="3" height="1" fill={pal.hi} />
      <rect x="17" y="8" width="2" height="1" fill={pal.hi} />

      {/* Cute fringe bangs */}
      <rect x="9" y="11" width="3" height="2" fill={pal.main} />
      <rect x="13" y="11" width="3" height="1" fill={pal.main} />
      <rect x="17" y="11" width="2" height="1" fill={pal.main} />
      <rect x="20" y="11" width="3" height="2" fill={pal.main} />
      {/* Side locks framing face */}
      <rect x="9" y="13" width="1" height="3" fill={pal.shade} />
      <rect x="22" y="13" width="1" height="3" fill={pal.shade} />
    </g>
  );
}

function AvatarOutfit({ outfitId, skin, ink }: { outfitId: string; skin: string; ink: string }) {
  let topMain = '#ffffff';
  let topShade = '#dee2e6';
  let sleeve = '#ffffff';
  let pants = '#4dabf7';
  let shoe = '#ff6b6b';

  switch (outfitId) {
    case 'outfit_hoodie':
      topMain = '#868e96';
      topShade = '#6c757d';
      sleeve = '#868e96';
      pants = '#343a40';
      shoe = '#f8f9fa';
      break;
    case 'outfit_campus':
      topMain = '#2b4570';
      topShade = '#1d3254';
      sleeve = '#2b4570';
      pants = '#495057';
      shoe = '#7f4f24';
      break;
    case 'outfit_frog':
      topMain = '#69db7c';
      topShade = '#40c057';
      sleeve = '#69db7c';
      pants = '#37b24d';
      shoe = '#ffd43b';
      break;
    case 'outfit_wizard':
      topMain = '#7950f2';
      topShade = '#5f3dc4';
      sleeve = '#7950f2';
      pants = '#4c2ea8';
      shoe = '#3b2478';
      break;
    case 'outfit_space':
      topMain = '#f8f9fa';
      topShade = '#ced4da';
      sleeve = '#f8f9fa';
      pants = '#e9ecef';
      shoe = '#364fc7';
      break;
    case 'outfit_cyber':
      topMain = '#212529';
      topShade = '#14171a';
      sleeve = '#212529';
      pants = '#181b1f';
      shoe = '#20c997';
      break;
    default:
      break;
  }

  return (
    <g>
      {/* Left & right arms */}
      <rect x="8" y="21" width="2" height="4" fill={sleeve} />
      <rect x="8" y="25" width="2" height="2" fill={skin} />
      <rect x="7" y="21" width="1" height="5" fill={ink} />

      <rect x="22" y="21" width="2" height="4" fill={sleeve} />
      <rect x="22" y="25" width="2" height="2" fill={skin} />
      <rect x="24" y="21" width="1" height="5" fill={ink} />

      {/* Torso outline & fill */}
      <rect x="10" y="21" width="1" height="7" fill={ink} />
      <rect x="21" y="21" width="1" height="7" fill={ink} />
      <rect x="11" y="21" width="10" height="5" fill={topMain} />
      <rect x="11" y="25" width="10" height="1" fill={topShade} />

      {/* Pants / Lower skirt */}
      <rect x="11" y="26" width="10" height="3" fill={pants} />
      <rect x="15" y="28" width="2" height="1" fill={ink} />

      {/* Outfit-specific cute details */}
      {outfitId === 'outfit_hoodie' && (
        <g>
          <rect x="14" y="21" width="1" height="3" fill="#ffffff" />
          <rect x="17" y="21" width="1" height="3" fill="#ffffff" />
          <rect x="13" y="24" width="6" height="2" fill="#495057" />
        </g>
      )}
      {outfitId === 'outfit_campus' && (
        <g>
          <rect x="14" y="21" width="4" height="3" fill="#ffffff" />
          <rect x="15" y="21" width="2" height="4" fill="#e03131" />
        </g>
      )}
      {outfitId === 'outfit_frog' && (
        <g>
          <rect x="13" y="22" width="6" height="3" fill="#ebfbee" />
          <rect x="14" y="23" width="1" height="1" fill={ink} />
          <rect x="17" y="23" width="1" height="1" fill={ink} />
          <rect x="15" y="24" width="2" height="1" fill="#40c057" />
        </g>
      )}
      {outfitId === 'outfit_wizard' && (
        <g>
          <rect x="11" y="25" width="10" height="1" fill="#ffd43b" />
          <rect x="15" y="22" width="2" height="2" fill="#ffd43b" />
        </g>
      )}
      {outfitId === 'outfit_space' && (
        <g>
          <rect x="13" y="22" width="6" height="3" fill="#364fc7" />
          <rect x="14" y="23" width="1" height="1" fill="#ff6b6b" />
          <rect x="16" y="23" width="2" height="1" fill="#51cf66" />
          <rect x="8" y="22" width="2" height="1" fill="#ff922b" />
          <rect x="22" y="22" width="2" height="1" fill="#ff922b" />
        </g>
      )}
      {outfitId === 'outfit_cyber' && (
        <g>
          <rect x="11" y="22" width="10" height="1" fill="#f06595" />
          <rect x="15" y="23" width="2" height="2" fill="#20c997" />
          <rect x="8" y="23" width="2" height="1" fill="#20c997" />
          <rect x="22" y="23" width="2" height="1" fill="#20c997" />
        </g>
      )}

      {/* Cute pixel legs & shoes */}
      <rect x="12" y="29" width="3" height="2" fill={shoe} />
      <rect x="17" y="29" width="3" height="2" fill={shoe} />
      <rect x="12" y="31" width="3" height="1" fill={ink} />
      <rect x="17" y="31" width="3" height="1" fill={ink} />
    </g>
  );
}

function AvatarFace({
  mood,
  happy,
  faceId,
  ink,
}: {
  mood: PetMood;
  happy: boolean;
  faceId: string;
  ink: string;
}) {
  return (
    <g>
      {/* Eyes & mouth by mood */}
      {mood === 'asleep' ? (
        <g>
          <rect x="11" y="15" width="3" height="1" fill={ink} />
          <rect x="18" y="15" width="3" height="1" fill={ink} />
          <rect x="15" y="17" width="2" height="1" fill={ink} />
        </g>
      ) : happy ? (
        <g>
          <rect x="11" y="15" width="1" height="1" fill={ink} />
          <rect x="12" y="14" width="1" height="1" fill={ink} />
          <rect x="13" y="15" width="1" height="1" fill={ink} />

          <rect x="18" y="15" width="1" height="1" fill={ink} />
          <rect x="19" y="14" width="1" height="1" fill={ink} />
          <rect x="20" y="15" width="1" height="1" fill={ink} />

          {/* Happy pink blush & smile */}
          <rect x="10" y="16" width="2" height="1" fill="#ff8fab" />
          <rect x="20" y="16" width="2" height="1" fill="#ff8fab" />
          <rect x="15" y="17" width="2" height="2" fill="#ff5c77" />
        </g>
      ) : (
        <g>
          {/* Big sparkling chibi eyes */}
          <rect x="12" y="14" width="2" height="2" fill={ink} />
          <rect x="18" y="14" width="2" height="2" fill={ink} />
          <rect x="12" y="14" width="1" height="1" fill="#ffffff" />
          <rect x="18" y="14" width="1" height="1" fill="#ffffff" />

          {/* Soft blush & mouth */}
          <rect x="10" y="16" width="2" height="1" fill="#ffb3c6" opacity="0.8" />
          <rect x="20" y="16" width="2" height="1" fill="#ffb3c6" opacity="0.8" />
          {mood === 'starving' && <rect x="11" y="16" width="1" height="2" fill="#5cc2ff" />}
          <rect x="15" y="17" width="2" height="1" fill={ink} />
        </g>
      )}

      {/* Face accessories */}
      {faceId === 'face_blush' && (
        <g>
          <rect x="10" y="16" width="3" height="2" fill="#ff7eb6" opacity="0.75" />
          <rect x="19" y="16" width="3" height="2" fill="#ff7eb6" opacity="0.75" />
        </g>
      )}
      {faceId === 'face_glasses' && (
        <g>
          <rect x="11" y="13" width="4" height="1" fill="#343a40" />
          <rect x="11" y="16" width="4" height="1" fill="#343a40" />
          <rect x="11" y="14" width="1" height="2" fill="#343a40" />
          <rect x="14" y="14" width="1" height="2" fill="#343a40" />

          <rect x="15" y="14" width="2" height="1" fill="#343a40" />

          <rect x="17" y="13" width="4" height="1" fill="#343a40" />
          <rect x="17" y="16" width="4" height="1" fill="#343a40" />
          <rect x="17" y="14" width="1" height="2" fill="#343a40" />
          <rect x="20" y="14" width="1" height="2" fill="#343a40" />

          <rect x="12" y="14" width="1" height="1" fill="#a5f3fc" opacity="0.7" />
          <rect x="18" y="14" width="1" height="1" fill="#a5f3fc" opacity="0.7" />
        </g>
      )}
      {faceId === 'face_sunglasses' && (
        <g>
          <rect x="10" y="14" width="5" height="2" fill="#141418" />
          <rect x="15" y="14" width="2" height="1" fill="#141418" />
          <rect x="17" y="14" width="5" height="2" fill="#141418" />
          <rect x="11" y="14" width="1" height="1" fill="#ffffff" opacity="0.75" />
          <rect x="18" y="14" width="1" height="1" fill="#ffffff" opacity="0.75" />
        </g>
      )}
      {faceId === 'face_stars' && (
        <g>
          <rect x="10" y="16" width="1" height="1" fill="#fcc419" />
          <rect x="21" y="16" width="1" height="1" fill="#fcc419" />
          <rect x="9" y="15" width="1" height="1" fill="#ff8fab" />
          <rect x="22" y="15" width="1" height="1" fill="#ff8fab" />
        </g>
      )}
    </g>
  );
}

function AvatarHat({ hatId, ink }: { hatId: string; ink: string }) {
  switch (hatId) {
    case 'hat_sprout':
      return (
        <g>
          <rect x="15" y="4" width="2" height="3" fill="#2f9e44" />
          <rect x="12" y="3" width="3" height="2" fill="#69db7c" />
          <rect x="17" y="3" width="3" height="2" fill="#51cf66" />
        </g>
      );
    case 'hat_cap':
      return (
        <g>
          <rect x="10" y="5" width="12" height="3" fill="#228be6" />
          <rect x="11" y="4" width="10" height="1" fill="#339af0" />
          <rect x="15" y="5" width="2" height="2" fill="#ffffff" />
          <rect x="9" y="8" width="16" height="1" fill="#1864ab" />
        </g>
      );
    case 'hat_cat':
      return (
        <g>
          {/* Left cat ear */}
          <rect x="10" y="4" width="3" height="3" fill="#343a40" />
          <rect x="11" y="3" width="1" height="1" fill="#343a40" />
          <rect x="11" y="5" width="1" height="2" fill="#ff8fab" />
          {/* Right cat ear */}
          <rect x="19" y="4" width="3" height="3" fill="#343a40" />
          <rect x="20" y="3" width="1" height="1" fill="#343a40" />
          <rect x="20" y="5" width="1" height="2" fill="#ff8fab" />
          {/* Headband */}
          <rect x="12" y="6" width="8" height="1" fill="#ff8fab" />
        </g>
      );
    case 'hat_headset':
      return (
        <g>
          <rect x="10" y="5" width="12" height="1" fill="#4c6ef5" />
          <rect x="9" y="6" width="1" height="6" fill="#3b5bdb" />
          <rect x="22" y="6" width="1" height="6" fill="#3b5bdb" />
          {/* Earcups */}
          <rect x="7" y="12" width="2" height="5" fill="#4c6ef5" />
          <rect x="8" y="13" width="1" height="3" fill="#74c0fc" />
          <rect x="23" y="12" width="2" height="5" fill="#4c6ef5" />
          <rect x="23" y="13" width="1" height="3" fill="#74c0fc" />
        </g>
      );
    case 'hat_wizard':
      return (
        <g>
          <rect x="7" y="7" width="18" height="2" fill="#5f3dc4" />
          <rect x="10" y="5" width="12" height="2" fill="#7950f2" />
          <rect x="12" y="3" width="8" height="2" fill="#7950f2" />
          <rect x="14" y="1" width="4" height="2" fill="#845ef7" />
          <rect x="16" y="1" width="2" height="1" fill="#b197fc" />
          {/* Gold hat band */}
          <rect x="10" y="6" width="12" height="1" fill="#ffd43b" />
          <rect x="15" y="5" width="2" height="2" fill="#fff3bf" />
        </g>
      );
    case 'hat_crown':
      return (
        <g>
          <rect x="11" y="4" width="10" height="3" fill="#fcc419" />
          <rect x="11" y="2" width="2" height="2" fill="#ffd43b" />
          <rect x="15" y="1" width="2" height="3" fill="#ffd43b" />
          <rect x="19" y="2" width="2" height="2" fill="#ffd43b" />
          <rect x="11" y="6" width="10" height="1" fill="#e67700" />
          <rect x="15" y="4" width="2" height="2" fill="#ff5c8a" />
          <rect x="12" y="5" width="1" height="1" fill="#38d9a9" />
          <rect x="19" y="5" width="1" height="1" fill="#38d9a9" />
        </g>
      );
    default:
      void ink;
      return null;
  }
}

function AvatarHandProp({ handId, ink }: { handId: string; ink: string }) {
  switch (handId) {
    case 'hand_coffee':
      return (
        <g>
          <rect x="26" y="18" width="1" height="3" fill="#51cf66" />
          <rect x="24" y="21" width="5" height="1" fill="#ffffff" />
          <rect x="24" y="22" width="5" height="4" fill="#a97142" />
          <rect x="25" y="22" width="1" height="1" fill="#e9ecef" />
          <rect x="27" y="23" width="1" height="1" fill="#e9ecef" />
          <rect x="24" y="26" width="5" height="1" fill={ink} />
        </g>
      );
    case 'hand_laptop':
      return (
        <g>
          <rect x="23" y="20" width="7" height="5" fill="#495057" />
          <rect x="24" y="21" width="5" height="3" fill="#22b8cf" />
          <rect x="25" y="22" width="3" height="1" fill="#ffffff" />
          <rect x="22" y="25" width="9" height="1" fill="#adb5bd" />
        </g>
      );
    case 'hand_wand':
      return (
        <g>
          <rect x="25" y="18" width="1" height="8" fill="#8d5524" />
          <rect x="25" y="14" width="1" height="5" fill="#ffd43b" />
          <rect x="23" y="16" width="5" height="1" fill="#ffd43b" />
          <rect x="24" y="15" width="3" height="3" fill="#ff8fab" />
          <rect x="25" y="16" width="1" height="1" fill="#ffffff" />
        </g>
      );
    case 'hand_sword':
      return (
        <g>
          {/* Glowing pixel blade */}
          <rect x="26" y="11" width="2" height="1" fill="#c3fae8" />
          <rect x="25" y="12" width="3" height="10" fill="#38d9a9" />
          <rect x="26" y="12" width="1" height="9" fill="#e6fcf5" />
          {/* Golden crossguard & hilt */}
          <rect x="23" y="22" width="7" height="1" fill="#fcc419" />
          <rect x="26" y="23" width="2" height="3" fill="#7f4f24" />
          <rect x="26" y="26" width="2" height="1" fill="#fcc419" />
        </g>
      );
    default:
      return null;
  }
}

function AvatarFx({ fx, mood }: { fx: 'none' | 'heart' | 'star'; mood: PetMood }) {
  if (fx === 'heart') {
    return (
      <g className="code-pet-zzz">
        <rect x="24" y="3" width="1" height="1" fill="#ff5c8a" />
        <rect x="26" y="3" width="1" height="1" fill="#ff5c8a" />
        <rect x="23" y="4" width="5" height="1" fill="#ff5c8a" />
        <rect x="24" y="5" width="3" height="1" fill="#ff5c8a" />
        <rect x="25" y="6" width="1" height="1" fill="#ff5c8a" />
      </g>
    );
  }
  if (fx === 'star') {
    return (
      <g className="code-pet-zzz">
        <rect x="26" y="3" width="1" height="3" fill="#ffd43b" />
        <rect x="25" y="4" width="3" height="1" fill="#ffd43b" />
        <rect x="5" y="7" width="1" height="3" fill="#ff8fab" />
        <rect x="4" y="8" width="3" height="1" fill="#ff8fab" />
      </g>
    );
  }
  if (mood === 'asleep') {
    return (
      <g className="code-pet-zzz" fill="#4f6345">
        <rect x="24" y="4" width="3" height="1" />
        <rect x="25" y="5" width="1" height="1" />
        <rect x="24" y="6" width="3" height="1" />
      </g>
    );
  }
  return null;
}
