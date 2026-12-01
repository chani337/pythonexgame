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
  ITEM_BY_ID,
  OUTFIT_PLACEMENT_OFFSETS,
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

// 나만의 2D 치비 캐릭터 & XP 코디 상점 (기존 대시보드 카드 스타일과 통일)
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
      return;
    }

    setPreviewItem((prev) => (prev?.id === item.id ? null : item));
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
    setBubble(`🎉 ${item.name} 구매 & 착용 완료!`);
  };

  const { stage, element, mood, canChooseElement, isCustomElement } = state;
  const solvesToUnlock = Math.max(0, PET_ELEMENT_UNLOCK_SOLVES - state.solved);
  const slotItems = useMemo(() => WARDROBE_ITEMS.filter((i) => i.slot === activeSlot), [activeSlot]);
  const ownedPaidCount = wardrobe.ownedIds.filter((id) => (ITEM_BY_ID.get(id)?.price ?? 0) > 0).length;
  const totalPaidCount = WARDROBE_ITEMS.filter((i) => i.price > 0).length;

  return (
    <div
      className="glass-card code-pet-card avatar-studio-card"
      style={{ borderTop: `4px solid ${element.shade}` }}
    >
      {/* Top Row: Clean Square Character Stage + Character Info & XP Wallet */}
      <div className="avatar-top-row">
        <div className="code-pet-stage">
          {bubble && <div className="code-pet-bubble">{bubble}</div>}

          <AvatarStage
            equipped={displayedEquipped}
            petName={petName}
            mood={mood}
            animMode={animMode}
            fx={fx}
            onClick={poke}
            onAnimEnd={() => setAnimMode('idle')}
          />

          {previewItem && (
            <div className="avatar-preview-bar">
              <div className="avatar-preview-label">
                👀 미리보기: <strong>{previewItem.name}</strong>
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
                  title="추천 문제 과목을 바꿀 수 있어요"
                >
                  ✨ {trackPickerOpen ? '닫기' : '추천 과목'}
                </button>
              ) : (
                <button
                  type="button"
                  className="code-pet-type-btn locked"
                  onClick={() => {
                    setBubble(`${solvesToUnlock}문제만 더 풀면 추천 과목을 직접 고를 수 있어요! ✨`);
                    triggerAnim('hop');
                  }}
                  title={`${PET_ELEMENT_UNLOCK_SOLVES}문제를 풀면 추천 과목을 자유롭게 고를 수 있어요`}
                >
                  🔒 추천 과목 ({state.solved}/{PET_ELEMENT_UNLOCK_SOLVES})
                </button>
              ))}
          </div>

          <div className="avatar-wallet">
            <div className="avatar-wallet-main">
              <span className="avatar-wallet-badge">💰 코디 XP</span>
              <strong className="avatar-wallet-amount">{availableXp.toLocaleString()} XP</strong>
              <span className="avatar-wallet-meta">
                보유 아이템 {ownedPaidCount}/{totalPaidCount}
              </span>
            </div>
            <p className="avatar-wallet-note">
              문제를 풀어 얻은 XP로 옷과 소품을 구매해 캐릭터를 꾸며 보세요. (랭킹·레벨 XP는 줄어들지 않아요)
            </p>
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
              ? '아래 상점에서 못 산 옷도 눌러서 미리 입어볼 수 있어요!'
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

      {/* Bottom: XP Wardrobe Shop matching existing editorial card design */}
      <div className="avatar-shop">
        <div className="avatar-shop-header">
          <div className="avatar-shop-title">
            <span>🛍️ XP 코디 상점 &amp; 옷장</span>
            <small>보유하지 않은 아이템도 클릭하면 캐릭터에 먼저 입어볼 수 있어요.</small>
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
                <span
                  className="avatar-item-thumb"
                  style={{ background: item.bgStyle ?? item.accent }}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="avatar-item-img"
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <span className="avatar-item-emoji">{item.icon}</span>
                  )}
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
 * Clean square illustrated avatar stage matching the site's sharp editorial card style.
 * Layers transparent WebP sprites: background -> outfit body -> face -> hair -> hat -> hand prop -> fx.
 */
function AvatarStage({
  equipped,
  petName,
  mood,
  animMode,
  fx,
  onClick,
  onAnimEnd,
}: {
  equipped: EquippedWardrobe;
  petName: string;
  mood: string;
  animMode: 'idle' | 'hop' | 'dance';
  fx: 'none' | 'heart' | 'star';
  onClick: () => void;
  onAnimEnd: () => void;
}) {
  const bgItem = ITEM_BY_ID.get(equipped.bg);
  const outfitItem = ITEM_BY_ID.get(equipped.outfit) ?? ITEM_BY_ID.get('outfit_white_tee');
  const faceItem = ITEM_BY_ID.get(equipped.face);
  const hairItem = ITEM_BY_ID.get(equipped.hair);
  const hatItem = ITEM_BY_ID.get(equipped.hat);
  const handItem = ITEM_BY_ID.get(equipped.hand);

  const overlays: { item: WardrobeItem; z: number }[] = [];
  if (faceItem?.image && faceItem.placement) overlays.push({ item: faceItem, z: 3 });
  if (hairItem?.image && hairItem.placement) overlays.push({ item: hairItem, z: 4 });
  if (hatItem?.image && hatItem.placement) overlays.push({ item: hatItem, z: 5 });
  if (handItem?.image && handItem.placement) overlays.push({ item: handItem, z: 6 });

  return (
    <button
      type="button"
      className={`avatar-stage-box mood-${mood}${animMode === 'hop' ? ' hop' : ''}${animMode === 'dance' ? ' dance' : ''}`}
      style={{ background: bgItem?.bgStyle ?? '#f8f7f2' }}
      onClick={onClick}
      onAnimationEnd={onAnimEnd}
      aria-label={`${petName}에게 말 걸기`}
      title="캐릭터를 눌러 말 걸기"
    >
      <div className="avatar-stage-visual">
        <div className="avatar-layers">
          {outfitItem?.image && (
            <img
              src={outfitItem.image}
              alt={outfitItem.name}
              className="avatar-layer-body"
              draggable={false}
            />
          )}
          {overlays.map(({ item, z }) => {
            const p = item.placement!;
            const offset = OUTFIT_PLACEMENT_OFFSETS[equipped.outfit] ?? {};
            const cx = p.cx + (item.slot === 'hand' ? offset.handDx ?? 0 : 0);
            const cy =
              p.cy +
              (item.slot === 'hat'
                ? offset.hatDy ?? 0
                : item.slot === 'face' || item.slot === 'hair'
                  ? offset.faceDy ?? 0
                  : 0);
            const transforms = ['translate(-50%, -50%)'];
            if (p.rot) transforms.push(`rotate(${p.rot}deg)`);
            if (p.scaleX) transforms.push(`scaleX(${p.scaleX})`);
            return (
              <img
                key={item.id}
                src={item.wearImage ?? item.image}
                alt=""
                aria-hidden="true"
                className="avatar-layer-overlay"
                style={{
                  left: `${cx}%`,
                  top: `${cy}%`,
                  width: `${p.w}%`,
                  zIndex: z,
                  transform: transforms.join(' '),
                }}
                draggable={false}
              />
            );
          })}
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
  );
}
