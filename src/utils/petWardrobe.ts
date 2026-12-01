// PyQuests 100% original 2D chibi character wardrobe & XP shop.
// Spending XP here deducts only from spendable "코디 XP" (earnedXp - spentXp),
// so leaderboard ranking, level, and tier XP are never reduced.

export type WardrobeSlot = 'outfit' | 'hat' | 'hair' | 'face' | 'hand' | 'bg';

export interface OverlayPlacement {
  cx: number; // % from left
  cy: number; // % from top
  w: number;  // % width of stage
  rot?: number; // degrees
  scaleX?: number;
}

export interface WardrobeItem {
  id: string;
  slot: WardrobeSlot;
  name: string;
  icon: string;
  price: number;
  desc: string;
  accent: string;
  /** Path under /public for the shop card thumbnail (and base sprite for outfits). */
  image?: string;
  /** Optional separate transparent image when worn on the character (e.g. translucent lenses). */
  wearImage?: string;
  /** Layer anchor on the square character stage for non-outfit overlays. */
  placement?: OverlayPlacement;
  /** CSS background string for bg slot items. */
  bgStyle?: string;
  /** True for dark backgrounds so light sparkles look crisp. */
  darkBg?: boolean;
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
  {
    id: 'outfit_white_tee',
    slot: 'outfit',
    name: '기본 화이트 티',
    icon: '👕',
    price: 0,
    desc: '깔끔한 기본 티셔츠와 하늘색 반바지',
    accent: '#eef3f8',
    image: '/avatar/outfits/base.webp',
  },
  {
    id: 'outfit_hoodie',
    slot: 'outfit',
    name: '그레이 후드 세트',
    icon: '🧥',
    price: 40,
    desc: '밤샘 코딩의 정석, 포근한 오버핏 후드티',
    accent: '#e9ecef',
    image: '/avatar/outfits/hoodie.webp',
  },
  {
    id: 'outfit_campus',
    slot: 'outfit',
    name: '캠퍼스 프레피 세트',
    icon: '👔',
    price: 80,
    desc: '베이지 니트 조끼와 빨간 리본이 포인트',
    accent: '#fff4e6',
    image: '/avatar/outfits/campus.webp',
  },
  {
    id: 'outfit_frog',
    slot: 'outfit',
    name: '말랑 개구리 우비',
    icon: '🐸',
    price: 150,
    desc: '비 오는 날도 상큼한 민트 개구리 파카와 노란 장화',
    accent: '#ebfbee',
    image: '/avatar/outfits/frog.webp',
  },
  {
    id: 'outfit_wizard',
    slot: 'outfit',
    name: '별빛 알고리즘 마법사',
    icon: '🔮',
    price: 250,
    desc: '별과 달이 수놓인 라벤더 마법사 로브와 모자',
    accent: '#f3f0ff',
    image: '/avatar/outfits/wizard.webp',
  },
  {
    id: 'outfit_space',
    slot: 'outfit',
    name: '파스텔 우주비행사',
    icon: '🚀',
    price: 400,
    desc: '무한한 코드 우주를 탐험하는 귀여운 우주복',
    accent: '#e7f5ff',
    image: '/avatar/outfits/space.webp',
  },
  {
    id: 'outfit_cyber',
    slot: 'outfit',
    name: '네온 사이버 코더',
    icon: '🕶️',
    price: 650,
    desc: '홀로그램 바이저와 네온 라인 풀스택 재킷',
    accent: '#ede9fe',
    image: '/avatar/outfits/cyber.webp',
  },

  // 🎩 모자 / 머리장식 (hat)
  { id: 'hat_none', slot: 'hat', name: '모자 벗기', icon: '✖️', price: 0, desc: '머리 장식 없음', accent: '#f4f4f6' },
  {
    id: 'hat_sprout',
    slot: 'hat',
    name: '새싹 머리핀',
    icon: '🌱',
    price: 30,
    desc: '무럭무럭 자라는 코딩 새싹 핀',
    accent: '#ebfbee',
    image: '/avatar/items/hat_sprout.webp',
    placement: { cx: 50, cy: 19.2, w: 20 },
  },
  {
    id: 'hat_cap',
    slot: 'hat',
    name: '하트 코더 볼캡',
    icon: '🧢',
    price: 70,
    desc: '픽셀 하트가 포인트인 네이비 볼캡',
    accent: '#e7f5ff',
    image: '/avatar/items/hat_cap.webp',
    placement: { cx: 49.5, cy: 24.8, w: 45, rot: -2 },
  },
  {
    id: 'hat_headset',
    slot: 'hat',
    name: '고양이 귀 헤드셋',
    icon: '🎧',
    price: 160,
    desc: '코딩 음악과 함께하는 파스텔 고양이 헤드셋',
    accent: '#fff0f6',
    image: '/avatar/items/hat_headset.webp',
    wearImage: '/avatar/items/hat_headset_wear.webp',
    placement: { cx: 50, cy: 35.5, w: 57.5 },
  },
  {
    id: 'hat_crown',
    slot: 'hat',
    name: '보석 황금 왕관',
    icon: '👑',
    price: 500,
    desc: '반짝반짝 빛나는 명예의 황금 왕관',
    accent: '#fff9db',
    image: '/avatar/items/hat_crown.webp',
    placement: { cx: 50, cy: 19.8, w: 24.5 },
  },

  // 💇 헤어 (hair)
  { id: 'hair_default', slot: 'hair', name: '기본 밤색 단발', icon: '🤎', price: 0, desc: '따뜻한 기본 밤색 단발 헤어', accent: '#f6ede4' },
  {
    id: 'hair_pink',
    slot: 'hair',
    name: '딸기 핑크 웨이브',
    icon: '🩷',
    price: 100,
    desc: '사랑스러운 파스텔 핑크 웨이브 헤어',
    accent: '#fff0f6',
    image: '/avatar/items/hair_pink.webp',
    placement: { cx: 50, cy: 41.6, w: 58 },
  },

  // 👓 얼굴 (face)
  { id: 'face_none', slot: 'face', name: '기본 표정', icon: '😊', price: 0, desc: '꾸밈없는 맑은 얼굴', accent: '#f4f4f6' },
  {
    id: 'face_blush',
    slot: 'face',
    name: '복숭아 별 볼터치',
    icon: '✨',
    price: 20,
    desc: '발그레한 복숭아 볼과 작은 별 스티커',
    accent: '#fff0f6',
    image: '/avatar/items/face_blush.webp',
    placement: { cx: 50, cy: 52.5, w: 32.5 },
  },
  {
    id: 'face_glasses',
    slot: 'face',
    name: '동글이 코딩 안경',
    icon: '🤓',
    price: 50,
    desc: '똑똑해 보이는 동그란 블루라이트 안경',
    accent: '#eef3f8',
    image: '/avatar/items/face_glasses.webp',
    wearImage: '/avatar/items/face_glasses_wear.webp',
    placement: { cx: 50, cy: 45.8, w: 27.5 },
  },
  {
    id: 'face_sunglasses',
    slot: 'face',
    name: '레트로 선글라스',
    icon: '😎',
    price: 120,
    desc: '원트 통과 후 쓰는 쿨한 선글라스',
    accent: '#f1f3f5',
    image: '/avatar/items/face_sunglasses.webp',
    placement: { cx: 50, cy: 46, w: 30 },
  },

  // 🎒 소품 (hand)
  { id: 'hand_none', slot: 'hand', name: '빈손', icon: '✋', price: 0, desc: '가볍게 빈손', accent: '#f4f4f6' },
  {
    id: 'hand_coffee',
    slot: 'hand',
    name: '아이스 아메리카노',
    icon: '☕',
    price: 50,
    desc: '개발자 필수 연료 시원한 아아 한 잔',
    accent: '#f6ede4',
    image: '/avatar/items/hand_coffee.webp',
    placement: { cx: 71.2, cy: 73.5, w: 13.5, rot: 4 },
  },
  {
    id: 'hand_laptop',
    slot: 'hand',
    name: '스티커 미니 노트북',
    icon: '💻',
    price: 110,
    desc: '귀여운 스티커가 붙은 파스텔 노트북',
    accent: '#f3f0ff',
    image: '/avatar/items/hand_laptop.webp',
    placement: { cx: 73.8, cy: 73.2, w: 21.5, rot: -4 },
  },
  {
    id: 'hand_wand',
    slot: 'hand',
    name: '별빛 디버깅 마법봉',
    icon: '🪄',
    price: 200,
    desc: '휘두르면 빨간 에러가 사라지는 요술봉',
    accent: '#fff0f6',
    image: '/avatar/items/hand_wand.webp',
    placement: { cx: 75, cy: 65.5, w: 24, rot: 8 },
  },
  {
    id: 'hand_sword',
    slot: 'hand',
    name: '에메랄드 크리스탈 검',
    icon: '⚔️',
    price: 350,
    desc: '난제 알고리즘을 베는 빛나는 크리스탈 검',
    accent: '#e6fcf5',
    image: '/avatar/items/hand_sword.webp',
    placement: { cx: 76.5, cy: 61.5, w: 25.5, rot: 6 },
  },

  // 🖼️ 배경 (bg)
  {
    id: 'bg_cream',
    slot: 'bg',
    name: '포근 크림 스튜디오',
    icon: '🤍',
    price: 0,
    desc: '깔끔하고 따뜻한 기본 크림 배경',
    accent: '#fbfaf5',
    bgStyle: 'linear-gradient(180deg, #fcfbf7 0%, #f4f1e8 100%)',
  },
  {
    id: 'bg_sky',
    slot: 'bg',
    name: '맑은 파스텔 하늘',
    icon: '☁️',
    price: 60,
    desc: '청량하고 맑은 하늘색 배경',
    accent: '#d0ebff',
    bgStyle: 'linear-gradient(180deg, #c5e8ff 0%, #eaf6ff 72%, #d8f5d0 100%)',
  },
  {
    id: 'bg_sakura',
    slot: 'bg',
    name: '벚꽃 핑크 스튜디오',
    icon: '🌸',
    price: 120,
    desc: '포근한 봄날의 파스텔 핑크 배경',
    accent: '#ffdeeb',
    bgStyle: 'linear-gradient(180deg, #ffe3ec 0%, #fff4f8 75%, #fde2ea 100%)',
  },
  {
    id: 'bg_galaxy',
    slot: 'bg',
    name: '별빛 밤하늘',
    icon: '🌌',
    price: 220,
    desc: '별이 은은하게 빛나는 깊은 밤하늘',
    accent: '#364fc7',
    bgStyle: 'radial-gradient(circle at 22% 20%, #4c5bb8 0%, #242b5c 55%, #161b3d 100%)',
    darkBg: true,
  },
  {
    id: 'bg_neon',
    slot: 'bg',
    name: '사이버 퍼플 스테이지',
    icon: '🌈',
    price: 360,
    desc: '네온 코더 의상과 찰떡궁합인 퍼플 스튜디오',
    accent: '#ae3ec9',
    bgStyle: 'linear-gradient(160deg, #2b144d 0%, #5b247a 55%, #1f1238 100%)',
    darkBg: true,
  },
];

export interface OutfitPlacementOffset {
  hatDy?: number;
  faceDy?: number;
  handDx?: number;
}

/** Fine-tuned per-outfit offsets so hats, glasses, and hand props align across hoods/helmets/visors. */
export const OUTFIT_PLACEMENT_OFFSETS: Record<string, OutfitPlacementOffset> = {
  outfit_frog: { hatDy: -3.0, faceDy: 1.0, handDx: -1.0 },
  outfit_wizard: { hatDy: -6.0, faceDy: 2.8, handDx: 1.5 },
  outfit_space: { hatDy: -2.5, faceDy: 2.5, handDx: 1.5 },
  outfit_cyber: { hatDy: 1.8, faceDy: 2.5, handDx: -0.5 },
};

export const ITEM_BY_ID = new Map(WARDROBE_ITEMS.map((item) => [item.id, item]));

export const DEFAULT_OWNED_IDS: string[] = WARDROBE_ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export type EquippedWardrobe = Record<WardrobeSlot, string>;

export const DEFAULT_EQUIPPED: EquippedWardrobe = {
  outfit: 'outfit_white_tee',
  hat: 'hat_none',
  hair: 'hair_default',
  face: 'face_none',
  hand: 'hand_none',
  bg: 'bg_cream',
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
