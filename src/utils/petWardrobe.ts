// Original PyQuests pixel-avatar dress-up wardrobe & XP shop.
// Spending XP here deducts only from the student's spendable "코디 XP" balance
// (earnedXp - spentXp), so leaderboard ranking, level, and tier XP are never reduced.

export type WardrobeSlot = 'outfit' | 'hat' | 'hair' | 'face' | 'hand' | 'bg';

export interface WardrobeItem {
  id: string;
  slot: WardrobeSlot;
  name: string;
  icon: string;
  price: number;
  desc: string;
  /** Primary preview accent color for the shop swatch. */
  accent: string;
}

export interface WardrobeSlotMeta {
  slot: WardrobeSlot;
  label: string;
  icon: string;
}

export const WARDROBE_SLOTS: WardrobeSlotMeta[] = [
  { slot: 'outfit', label: '의상', icon: '👕' },
  { slot: 'hat', label: '모자', icon: '🎩' },
  { slot: 'hair', label: '헤어', icon: '💇' },
  { slot: 'face', label: '얼굴', icon: '👓' },
  { slot: 'hand', label: '소품', icon: '🎒' },
  { slot: 'bg', label: '배경', icon: '🖼️' },
];

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // 👕 의상 (outfit)
  { id: 'outfit_white_tee', slot: 'outfit', name: '기본 화이트 티', icon: '👕', price: 0, desc: '깔끔한 코딩 입문자 티셔츠', accent: '#e9ecef' },
  { id: 'outfit_hoodie', slot: 'outfit', name: '편안한 그레이 후드', icon: '🧥', price: 40, desc: '밤샘 코딩의 정석 포근한 후드티', accent: '#868e96' },
  { id: 'outfit_campus', slot: 'outfit', name: '단정한 캠퍼스 셔츠', icon: '👔', price: 80, desc: '빨간 넥타이가 포인트인 셔츠', accent: '#4dabf7' },
  { id: 'outfit_frog', slot: 'outfit', name: '개구리 우비 파카', icon: '🐸', price: 130, desc: '비 오는 날도 상큼한 연두 파카', accent: '#69db7c' },
  { id: 'outfit_wizard', slot: 'outfit', name: '별빛 코드 로브', icon: '🔮', price: 220, desc: '알고리즘 마법사의 보라색 망토', accent: '#9775fa' },
  { id: 'outfit_space', slot: 'outfit', name: '우주비행사 슈트', icon: '🚀', price: 350, desc: '무한한 코드 우주를 항해하는 슈트', accent: '#3bc9db' },
  { id: 'outfit_cyber', slot: 'outfit', name: '네온 사이버 아머', icon: '🛡️', price: 600, desc: '전설의 풀스택 개발자 네온 갑옷', accent: '#f06595' },

  // 🎩 모자 / 머리장식 (hat)
  { id: 'hat_none', slot: 'hat', name: '모자 벗기', icon: '✖️', price: 0, desc: '머리 장식 없음', accent: '#dee2e6' },
  { id: 'hat_sprout', slot: 'hat', name: '새싹 머리핀', icon: '🌱', price: 30, desc: '무럭무럭 자라는 코딩 새싹', accent: '#51cf66' },
  { id: 'hat_cap', slot: 'hat', name: '코더 볼캡', icon: '🧢', price: 60, desc: '힙하게 눌러 쓰는 네이비 캡', accent: '#339af0' },
  { id: 'hat_cat', slot: 'hat', name: '고양이 귀 머리띠', icon: '🐱', price: 100, desc: '귀여움 +100% 말랑 고양이 귀', accent: '#ff8787' },
  { id: 'hat_headset', slot: 'hat', name: '스튜디오 헤드셋', icon: '🎧', price: 150, desc: '코딩 음악과 함께하는 집중 모드', accent: '#5c7cfa' },
  { id: 'hat_wizard', slot: 'hat', name: '별빛 뾰족모자', icon: '🧙', price: 250, desc: '버그를 한 방에 없애는 마법 모자', accent: '#845ef7' },
  { id: 'hat_crown', slot: 'hat', name: '황금 코더 왕관', icon: '👑', price: 500, desc: '반짝반짝 빛나는 명예의 황금 왕관', accent: '#fcc419' },

  // 💇 헤어 (hair)
  { id: 'hair_brown', slot: 'hair', name: '밤색 단발', icon: '🤎', price: 0, desc: '따뜻한 기본 밤색 헤어', accent: '#8d5524' },
  { id: 'hair_black', slot: 'hair', name: '까망 숏컷', icon: '🖤', price: 0, desc: '단정한 블랙 숏컷', accent: '#2b2d42' },
  { id: 'hair_pink', slot: 'hair', name: '딸기 밀크 핑크', icon: '🩷', price: 40, desc: '달콤한 파스텔 핑크 헤어', accent: '#ff8fab' },
  { id: 'hair_mint', slot: 'hair', name: '민트 초코 웨이브', icon: '🩵', price: 60, desc: '상쾌한 민트빛 풍성 헤어', accent: '#63e6be' },
  { id: 'hair_gold', slot: 'hair', name: '햇살 골드 웨이브', icon: '💛', price: 100, desc: '화사하게 빛나는 금발 헤어', accent: '#ffd43b' },
  { id: 'hair_galaxy', slot: 'hair', name: '은하수 보라 롱', icon: '💜', price: 160, desc: '신비로운 라벤더 투톤 롱헤어', accent: '#b197fc' },

  // 👓 얼굴 / 안경 (face)
  { id: 'face_none', slot: 'face', name: '기본 얼굴', icon: '😊', price: 0, desc: '꾸밈없는 맑은 표정', accent: '#dee2e6' },
  { id: 'face_blush', slot: 'face', name: '복숭아 볼터치', icon: '🍑', price: 20, desc: '수줍게 발그레한 복숭아 볼', accent: '#ffa8a8' },
  { id: 'face_glasses', slot: 'face', name: '동글이 코딩 안경', icon: '🤓', price: 50, desc: '똑똑해 보이는 블루라이트 안경', accent: '#495057' },
  { id: 'face_sunglasses', slot: 'face', name: '픽셀 선글라스', icon: '😎', price: 120, desc: '원트 통과 후 쓰는 쿨한 선글라스', accent: '#212529' },
  { id: 'face_stars', slot: 'face', name: '별빛 반짝이 스티커', icon: '✨', price: 200, desc: '볼 옆에서 반짝이는 요정 별빛', accent: '#fcc419' },

  // 🎒 소품 (hand)
  { id: 'hand_none', slot: 'hand', name: '빈손', icon: '✋', price: 0, desc: '가볍게 빈손', accent: '#dee2e6' },
  { id: 'hand_coffee', slot: 'hand', name: '아이스 아메리카노', icon: '☕', price: 50, desc: '개발자 필수 연료 아아 한 잔', accent: '#a97142' },
  { id: 'hand_laptop', slot: 'hand', name: '미니 픽셀 노트북', icon: '💻', price: 100, desc: '어디서나 코딩하는 휴대용 노트북', accent: '#74c0fc' },
  { id: 'hand_wand', slot: 'hand', name: '디버깅 마법봉', icon: '🪄', price: 180, desc: '휘두르면 빨간 에러가 사라지는 봉', accent: '#da77f2' },
  { id: 'hand_sword', slot: 'hand', name: '전설의 픽셀 검', icon: '⚔️', price: 320, desc: '난제 알고리즘을 베는 빛나는 검', accent: '#38d9a9' },

  // 🖼️ 배경 (bg)
  { id: 'bg_mint', slot: 'bg', name: '레트로 민트 LCD', icon: '🟩', price: 0, desc: '클래식 휴대용 게임기 감성 배경', accent: '#dbe8c5' },
  { id: 'bg_sky', slot: 'bg', name: '맑은 구름 하늘', icon: '☁️', price: 70, desc: '몽글몽글 구름이 떠 있는 하늘', accent: '#a5d8ff' },
  { id: 'bg_sakura', slot: 'bg', name: '벚꽃 흩날리는 봄', icon: '🌸', price: 140, desc: '분홍 꽃잎이 살랑이는 산책길', accent: '#ffdeeb' },
  { id: 'bg_galaxy', slot: 'bg', name: '밤하늘 은하수', icon: '🌌', price: 240, desc: '별똥별이 반짝이는 깊은 밤하늘', accent: '#364fc7' },
  { id: 'bg_arcade', slot: 'bg', name: '네온 아케이드', icon: '🌈', price: 400, desc: '레트로 신스웨이브 네온 스테이지', accent: '#f783ac' },
];

export const ITEM_BY_ID = new Map(WARDROBE_ITEMS.map((item) => [item.id, item]));

export const DEFAULT_OWNED_IDS: string[] = WARDROBE_ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export type EquippedWardrobe = Record<WardrobeSlot, string>;

export const DEFAULT_EQUIPPED: EquippedWardrobe = {
  outfit: 'outfit_white_tee',
  hat: 'hat_none',
  hair: 'hair_brown',
  face: 'face_none',
  hand: 'hand_none',
  bg: 'bg_mint',
};

export interface StoredWardrobe {
  ownedIds: string[];
  equipped: EquippedWardrobe;
}

export function wardrobeStorageKey(userId?: string | null): string {
  return `pyquests_avatar_wardrobe_${userId || 'guest'}`;
}

export function spentXpFor(ownedIds: Iterable<string>): number {
  let spent = 0;
  for (const id of new Set(ownedIds)) {
    const item = ITEM_BY_ID.get(id);
    if (item && item.price > 0) spent += item.price;
  }
  return spent;
}

export function availableXpFor(earnedXp: number, ownedIds: Iterable<string>): number {
  return Math.max(0, earnedXp - spentXpFor(ownedIds));
}

export function sanitizeWardrobe(raw: unknown): StoredWardrobe {
  const ownedSet = new Set<string>(DEFAULT_OWNED_IDS);
  const equipped: EquippedWardrobe = { ...DEFAULT_EQUIPPED };

  if (raw && typeof raw === 'object') {
    const obj = raw as { ownedIds?: unknown; equipped?: Record<string, unknown> };
    if (Array.isArray(obj.ownedIds)) {
      for (const id of obj.ownedIds) {
        if (typeof id === 'string' && ITEM_BY_ID.has(id)) {
          ownedSet.add(id);
        }
      }
    }
    if (obj.equipped && typeof obj.equipped === 'object') {
      for (const { slot } of WARDROBE_SLOTS) {
        const val = obj.equipped[slot];
        if (typeof val === 'string') {
          const item = ITEM_BY_ID.get(val);
          if (item && item.slot === slot && ownedSet.has(val)) {
            equipped[slot] = val;
          }
        }
      }
    }
  }

  return {
    ownedIds: [...ownedSet],
    equipped,
  };
}

export function readStoredWardrobe(userId?: string | null): StoredWardrobe {
  try {
    const raw = localStorage.getItem(wardrobeStorageKey(userId));
    if (!raw) return { ownedIds: [...DEFAULT_OWNED_IDS], equipped: { ...DEFAULT_EQUIPPED } };
    return sanitizeWardrobe(JSON.parse(raw));
  } catch {
    return { ownedIds: [...DEFAULT_OWNED_IDS], equipped: { ...DEFAULT_EQUIPPED } };
  }
}

export function writeStoredWardrobe(userId: string | null | undefined, wardrobe: StoredWardrobe): void {
  try {
    localStorage.setItem(wardrobeStorageKey(userId), JSON.stringify(wardrobe));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}
