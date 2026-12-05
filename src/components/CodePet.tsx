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
import type { PetAction } from '../utils/codePet';
import { levelFor, totalXp } from '../utils/levels';
import {
  availableXpFor,
  DEFAULT_EQUIPPED,
  ITEM_BY_ID,
  PRESET_SLOT_COUNT,
  readStoredWardrobe,
  WARDROBE_CHANGED_EVENT,
  WARDROBE_ITEMS,
  WARDROBE_SLOTS,
} from '../utils/petWardrobe';
import type {
  AvatarGender,
  EquippedWardrobe,
  StoredWardrobe,
  WardrobeItem,
  WardrobeSlot,
} from '../utils/petWardrobe';
import { exportAvatarCardPng } from '../utils/avatarCardExport';
import { kstDate } from '../utils/winterEvent';
import { AvatarItemThumb, ChibiPaperDoll } from './AvatarRig';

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

export default function CodePet({ problems, solvedIds, onSelectProblem }: CodePetProps) {
  const { user, profile, syncAvatarWardrobe } = useAuth();
  const [solvedAt, setSolvedAt] = useState<string[]>([]);
  const [exportingCard, setExportingCard] = useState(false);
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

  // Full 9-slot wardrobe, sub-category filter & preview state
  const [wardrobe, setWardrobe] = useState<StoredWardrobe>(() => readStoredWardrobe(user?.id));
  const [activeSlot, setActiveSlot] = useState<WardrobeSlot>('top');
  const [activeSubCat, setActiveSubCat] = useState<string>('전체');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [previewItem, setPreviewItem] = useState<WardrobeItem | null>(null);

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

  // Refresh local state whenever cloud wardrobe merge completes in AuthContext
  useEffect(() => {
    const onSync = () => setWardrobe(readStoredWardrobe(user?.id));
    window.addEventListener(WARDROBE_CHANGED_EVENT, onSync);
    return () => window.removeEventListener(WARDROBE_CHANGED_EVENT, onSync);
  }, [user?.id]);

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
  };

  // Dress-up clicks NEVER bounce the character or stretch the card.
  const handleItemClick = (item: WardrobeItem) => {
    if (ownedSet.has(item.id)) {
      const nextWardrobe: StoredWardrobe = {
        ...wardrobe,
        equipped: { ...wardrobe.equipped, [item.slot]: item.id },
      };
      setWardrobe(nextWardrobe);
      void syncAvatarWardrobe(nextWardrobe);
      if (previewItem?.slot === item.slot) setPreviewItem(null);
      return;
    }

    setPreviewItem((prev) => (prev?.id === item.id ? null : item));
  };

  const handleBuyPreview = (item: WardrobeItem) => {
    if (ownedSet.has(item.id) || availableXp < item.price) return;
    const nextWardrobe: StoredWardrobe = {
      ...wardrobe,
      ownedIds: [...wardrobe.ownedIds, item.id],
      equipped: { ...wardrobe.equipped, [item.slot]: item.id },
    };
    setWardrobe(nextWardrobe);
    void syncAvatarWardrobe(nextWardrobe);
    setPreviewItem(null);
    setBubble(`🎉 ${item.name} 구매 & 착용 완료!`);
  };

  const handleResetOutfit = () => {
    const isMale = wardrobe.equipped.base === 'base_male';
    const nextWardrobe: StoredWardrobe = {
      ...wardrobe,
      equipped: {
        ...DEFAULT_EQUIPPED,
        base: isMale ? 'base_male' : 'base_female',
        hair: isMale ? 'hair_m_dandy' : 'hair_brown_bob',
      },
    };
    setWardrobe(nextWardrobe);
    void syncAvatarWardrobe(nextWardrobe);
    setPreviewItem(null);
  };

  const handleSelectGender = (nextGender: AvatarGender) => {
    const curGender: AvatarGender = wardrobe.equipped.base === 'base_male' ? 'male' : 'female';
    if (curGender === nextGender) return;
    let nextHair = wardrobe.equipped.hair;
    if (nextGender === 'male' && nextHair === 'hair_brown_bob') {
      nextHair = 'hair_m_dandy';
    } else if (nextGender === 'female' && nextHair === 'hair_m_dandy') {
      nextHair = 'hair_brown_bob';
    }
    const nextWardrobe: StoredWardrobe = {
      ...wardrobe,
      equipped: {
        ...wardrobe.equipped,
        base: nextGender === 'male' ? 'base_male' : 'base_female',
        hair: nextHair,
      },
    };
    setWardrobe(nextWardrobe);
    void syncAvatarWardrobe(nextWardrobe);
  };

  const handleSavePreset = (slotIdx: number) => {
    const currentPresets = Array.from(
      { length: PRESET_SLOT_COUNT },
      (_, i) => wardrobe.presets?.[i] ?? null,
    );
    currentPresets[slotIdx] = { ...wardrobe.equipped };
    const nextWardrobe: StoredWardrobe = {
      ...wardrobe,
      presets: currentPresets,
    };
    setWardrobe(nextWardrobe);
    void syncAvatarWardrobe(nextWardrobe);
    setBubble(`📌 룩북 ${slotIdx + 1}번 슬롯에 현재 코디를 저장했어요!`);
  };

  const handleLoadPreset = (slotIdx: number) => {
    const saved = wardrobe.presets?.[slotIdx];
    if (!saved) return;
    const nextWardrobe: StoredWardrobe = {
      ...wardrobe,
      equipped: { ...saved },
    };
    setWardrobe(nextWardrobe);
    void syncAvatarWardrobe(nextWardrobe);
    setPreviewItem(null);
    setBubble(`✨ 룩북 ${slotIdx + 1}번 코디로 갈아입었어요!`);
  };

  const handleDownloadCard = async () => {
    if (exportingCard) return;
    setExportingCard(true);
    try {
      const ownerName =
        profile?.display_name || user?.email?.split('@')[0] || '게스트 러너';
      await exportAvatarCardPng({
        equipped: displayedEquipped,
        petName,
        ownerName,
        level,
        solvedCount: state.solved,
        elementLabel: stage.id === 'egg' ? '입문자' : `${element.name} 코더`,
      });
      setBubble('📸 내 코디 카드를 이미지로 저장했어요!');
    } catch {
      setBubble('이미지 저장 중 문제가 생겼어요. 다시 눌러 주세요.');
    } finally {
      setExportingCard(false);
    }
  };

  const { stage, element, mood, canChooseElement, isCustomElement } = state;
  const solvesToUnlock = Math.max(0, PET_ELEMENT_UNLOCK_SOLVES - state.solved);
  const allSlotItems = useMemo(
    () => WARDROBE_ITEMS.filter((i) => i.slot === activeSlot),
    [activeSlot],
  );
  const subCategories = useMemo(() => {
    const cats: string[] = [];
    for (const item of allSlotItems) {
      if (item.subCat && !cats.includes(item.subCat)) cats.push(item.subCat);
    }
    return cats;
  }, [allSlotItems]);
  const slotItems = useMemo(
    () =>
      allSlotItems.filter((item) => {
        if (ownedOnly && !ownedSet.has(item.id)) return false;
        if (activeSubCat !== '전체' && !item.id.endsWith('_none') && item.subCat !== activeSubCat) {
          return false;
        }
        return true;
      }),
    [allSlotItems, ownedOnly, ownedSet, activeSubCat],
  );
  const activeGender: AvatarGender =
    displayedEquipped.base === 'base_male' ? 'male' : 'female';
  const ownedPaidCount = wardrobe.ownedIds.filter((id) => (ITEM_BY_ID.get(id)?.price ?? 0) > 0).length;
  const totalPaidCount = WARDROBE_ITEMS.filter((i) => i.price > 0).length;
  const bgItem = ITEM_BY_ID.get(displayedEquipped.bg);

  return (
    <div
      className="glass-card code-pet-card avatar-studio-card"
      style={{ borderTop: `4px solid ${element.shade}` }}
    >
      {/* Top Row: Fixed-size Character Stage on Left + Info, Wallet & Right-Side Purchase Controls */}
      <div className="avatar-top-row">
        <div className="code-pet-stage">
          {bubble && <div className="code-pet-bubble">{bubble}</div>}

          <button
            type="button"
            className={`avatar-stage-box${animMode === 'hop' ? ' hop' : ''}${animMode === 'dance' ? ' dance' : ''}`}
            style={{ background: bgItem?.bgStyle ?? '#fcfbf7' }}
            onClick={poke}
            onAnimationEnd={() => setAnimMode('idle')}
            aria-label={`${petName}에게 말 걸기`}
            title="캐릭터를 눌러 말 걸기"
          >
            <div className="avatar-stage-visual">
              <div className="avatar-layers">
                <ChibiPaperDoll equipped={displayedEquipped} />
              </div>

              {fx === 'heart' && (
                <div className="avatar-fx" aria-hidden="true">
                  <span>💖</span>
                  <span>💕</span>
                </div>
              )}
              {fx === 'star' && (
                <div className="avatar-fx" aria-hidden="true">
                  <span>✨</span>
                  <span>⭐</span>
                </div>
              )}
              {mood === 'asleep' && fx === 'none' && (
                <div className="avatar-zzz" aria-hidden="true">
                  Zzz
                </div>
              )}
            </div>
          </button>
        </div>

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

            <span className="avatar-gender-switch" role="group" aria-label="캐릭터 성별 선택">
              <button
                type="button"
                className={`avatar-gender-btn${activeGender === 'female' ? ' active' : ''}`}
                onClick={() => handleSelectGender('female')}
              >
                👩 여성
              </button>
              <button
                type="button"
                className={`avatar-gender-btn${activeGender === 'male' ? ' active' : ''}`}
                onClick={() => handleSelectGender('male')}
              >
                🧑 남성
              </button>
            </span>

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
                  title="추천 문제 과목을 바꿀 수 있어요"
                >
                  ✨ {trackPickerOpen ? '닫기' : '추천 과목'}
                </button>
              ) : (
                <button
                  type="button"
                  className="code-pet-type-btn locked"
                  onClick={() => setBubble(`${solvesToUnlock}문제만 더 풀면 추천 과목을 직접 고를 수 있어요! ✨`)}
                  title={`${PET_ELEMENT_UNLOCK_SOLVES}문제를 풀면 추천 과목을 자유롭게 고를 수 있어요`}
                >
                  🔒 추천 과목 ({state.solved}/{PET_ELEMENT_UNLOCK_SOLVES})
                </button>
              ))}
          </div>

          {/* XP Wallet + Fixed Right-Side Preview/Buy Slot (zero vertical card stretch!) */}
          <div className={`avatar-wallet${previewItem ? ' is-previewing' : ''}`}>
            <div className="avatar-wallet-main">
              <span className="avatar-wallet-badge">💰 코디 XP</span>
              <strong className="avatar-wallet-amount">{availableXp.toLocaleString()} XP</strong>

              <div className="avatar-wallet-right">
                {previewItem ? (
                  <>
                    <span className="avatar-inline-preview-tag">
                      👀 {previewItem.name}
                    </span>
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
                      해제
                    </button>
                  </>
                ) : (
                  <>
                    <span className="avatar-wallet-meta">
                      수집 {ownedPaidCount}/{totalPaidCount}
                    </span>
                    <button
                      type="button"
                      className="avatar-reset-btn"
                      onClick={handleResetOutfit}
                      title="기본 옷차림으로 되돌리기"
                    >
                      기본 복장
                    </button>
                  </>
                )}
              </div>
            </div>
            <p className="avatar-wallet-note">
              문제를 풀어 얻은 XP로 상의·하의·신발·헤어·표정·모자·안경·소품을 구매해 꾸며 보세요. (랭킹·레벨 XP는 줄어들지 않아요)
            </p>

            {/* 3 Lookbook Preset Slots + 1-Click Character Card PNG Export */}
            <div className="avatar-presets-bar">
              <div className="avatar-presets-group" role="group" aria-label="코디 룩북 슬롯">
                <span className="avatar-presets-label">📌 룩북</span>
                {Array.from({ length: PRESET_SLOT_COUNT }, (_, idx) => {
                  const hasSaved = Boolean(wardrobe.presets?.[idx]);
                  return (
                    <span
                      key={idx}
                      className={`avatar-preset-pill${hasSaved ? ' saved' : ''}`}
                    >
                      <button
                        type="button"
                        className="avatar-preset-load"
                        disabled={!hasSaved}
                        onClick={() => handleLoadPreset(idx)}
                        title={
                          hasSaved
                            ? `룩북 ${idx + 1}번 코디 불러오기`
                            : `오른쪽 '저장'을 눌러 ${idx + 1}번 슬롯에 코디를 등록하세요`
                        }
                      >
                        {hasSaved ? `✨ 룩${idx + 1}` : `빈슬롯${idx + 1}`}
                      </button>
                      <button
                        type="button"
                        className="avatar-preset-save"
                        onClick={() => handleSavePreset(idx)}
                        title={`현재 착용 중인 코디를 룩북 ${idx + 1}번에 저장`}
                      >
                        저장
                      </button>
                    </span>
                  );
                })}
              </div>

              <button
                type="button"
                className="avatar-card-dl-btn"
                onClick={handleDownloadCard}
                disabled={exportingCard}
                title="내 캐릭터 코디 카드를 PNG 이미지로 다운로드"
              >
                {exportingCard ? '저장 중...' : '📸 코디 카드 저장'}
              </button>
            </div>
          </div>

          {canChooseElement && trackPickerOpen && (
            <div className="code-pet-picker" role="region" aria-label="추천 과목 선택">
              <div className="code-pet-picker-head">
                <span>✨ 추천 문제 과목 선택</span>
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
              ? '아래 상점에서 아직 안 산 아이템도 눌러서 바로 입혀볼 수 있어요!'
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

      {/* Bottom: 9-Slot XP Wardrobe Shop (68 Items) */}
      <div className="avatar-shop">
        <div className="avatar-shop-header">
          <div className="avatar-shop-title">
            <span>🛍️ XP 코디 상점 &amp; 옷장</span>
            <small>보유하지 않은 옷을 누르면 캐릭터가 입어보고, 상단 우측 버튼으로 바로 구매할 수 있어요.</small>
          </div>
          <div className="avatar-shop-tabs" role="tablist" aria-label="코디 부위 선택">
            {WARDROBE_SLOTS.map(({ slot, label, icon }) => {
              const slotPreviewing = previewItem?.slot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  role="tab"
                  aria-selected={activeSlot === slot}
                  className={`avatar-slot-tab${activeSlot === slot ? ' active' : ''}${slotPreviewing ? ' has-preview' : ''}`}
                  onClick={() => {
                    setActiveSlot(slot);
                    setActiveSubCat('전체');
                  }}
                >
                  <span>{icon}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shopping-Mall Sub-Category & Ownership Filter Strip */}
        <div className="avatar-subfilter-bar">
          <div className="avatar-subfilter-chips">
            {subCategories.length > 0 && (
              <>
                {['전체', ...subCategories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`avatar-subcat-chip${activeSubCat === cat ? ' active' : ''}`}
                    onClick={() => setActiveSubCat(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </>
            )}
          </div>
          <label className="avatar-owned-toggle">
            <input
              type="checkbox"
              checked={ownedOnly}
              onChange={(e) => setOwnedOnly(e.target.checked)}
            />
            <span>보유 아이템만 ({slotItems.length})</span>
          </label>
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
                <span className="avatar-item-thumb" style={{ background: item.accent }}>
                  <AvatarItemThumb item={item} />
                </span>
                <span className="avatar-item-name">{item.name}</span>
                <span className="avatar-item-status">
                  {previewing ? (
                    <span className="tag-preview">👀 입어보는 중</span>
                  ) : equipped ? (
                    <span className="tag-equipped">착용 중 ✓</span>
                  ) : owned ? (
                    <span className="tag-owned">보유 · 입기</span>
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
