// PyQuests 2D Chibi Character Paper-Doll Wardrobe & XP Shop (v2 Full Modular Rig).
// 9 independent mix-and-match slots (상의 · 하의 · 신발 · 헤어 · 표정 · 모자 · 얼굴장식 · 손소품 · 배경)
// with 68 items. Spending XP here deducts only from spendable "코디 XP" (earnedXp - spentXp),
// keeping leaderboard ranking, level, and tier XP 100% intact.

export type WardrobeSlot =
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'hair'
  | 'expr'
  | 'hat'
  | 'face'
  | 'hand'
  | 'bg';

export type HatFitMode = 'none' | 'pin' | 'cap_brim' | 'ear_hug' | 'full_hood';

export interface WardrobeItem {
  id: string;
  slot: WardrobeSlot;
  name: string;
  price: number;
  desc: string;
  accent: string;
  hatFitMode?: HatFitMode;
  bgStyle?: string;
}

export interface WardrobeSlotMeta {
  slot: WardrobeSlot;
  label: string;
  icon: string;
}

export const WARDROBE_SLOTS: WardrobeSlotMeta[] = [
  { slot: 'top', label: '상의', icon: '👕' },
  { slot: 'bottom', label: '하의', icon: '👖' },
  { slot: 'shoes', label: '신발', icon: '👟' },
  { slot: 'hair', label: '헤어', icon: '💇' },
  { slot: 'expr', label: '표정', icon: '😊' },
  { slot: 'hat', label: '모자', icon: '🎩' },
  { slot: 'face', label: '안경·볼', icon: '👓' },
  { slot: 'hand', label: '손소품', icon: '🎒' },
  { slot: 'bg', label: '배경', icon: '🖼️' },
];

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // ==================== 👕 상의 (13종) ====================
  { id: 'top_white_tee', slot: 'top', name: '기본 화이트 티', price: 0, desc: '깔끔하고 베이직한 반팔 티셔츠', accent: '#f1f5f9' },
  { id: 'top_striped', slot: 'top', name: '마린 스트라이프 티', price: 30, desc: '시원한 블루 단가라 긴팔 티셔츠', accent: '#e7f5ff' },
  { id: 'top_hoodie_gray', slot: 'top', name: '포근 그레이 후드', price: 40, desc: '밤샘 코딩의 정석 오버핏 회색 후드티', accent: '#e9ecef' },
  { id: 'top_hoodie_pink', slot: 'top', name: '딸기우유 핑크 후드', price: 50, desc: '화사하고 포근한 파스텔 핑크 후드티', accent: '#fff0f6' },
  { id: 'top_sweat_navy', slot: 'top', name: '코딩 동아리 맨투맨', price: 60, desc: '가슴에 픽셀 로고가 박힌 네이비 맨투맨', accent: '#dbe4ff' },
  { id: 'top_cardigan', slot: 'top', name: '크림 니트 가디건', price: 80, desc: '부드러운 버터크림색 단추 가디건', accent: '#fff9db' },
  { id: 'top_campus_vest', slot: 'top', name: '캠퍼스 프레피 조끼', price: 100, desc: '흰 셔츠에 베이지 니트 조끼와 빨간 리본', accent: '#fff4e6' },
  { id: 'top_check_shirt', slot: 'top', name: '개발자 체크 셔츠', price: 110, desc: '흰 티 위에 걸친 공대생 감성 체크 셔츠', accent: '#ffe8cc' },
  { id: 'top_varsity', slot: 'top', name: '컴공과 과잠 점퍼', price: 130, desc: '흰색 배색 소매와 P 패치가 빛나는 과잠', accent: '#e3fafc' },
  { id: 'top_frog_coat', slot: 'top', name: '말랑 개구리 우비', price: 150, desc: '상큼한 민트색 레인코트 (개구리 후드와 세트!)', accent: '#ebfbee' },
  { id: 'top_wizard_robe', slot: 'top', name: '별빛 마법사 케이프', price: 220, desc: '별과 달 장식이 달린 라벤더 마법 로브', accent: '#f3f0ff' },
  { id: 'top_space_suit', slot: 'top', name: '파스텔 우주복 상의', price: 300, desc: '별 배지가 달린 귀여운 우주비행사 슈트', accent: '#e7f5ff' },
  { id: 'top_cyber_jacket', slot: 'top', name: '네온 사이버 재킷', price: 420, desc: '민트·핑크 네온 라인이 빛나는 테크 재킷', accent: '#ede9fe' },

  // ==================== 👖 하의 (9종) ====================
  { id: 'bot_blue_shorts', slot: 'bottom', name: '기본 하늘 반바지', price: 0, desc: '편안하고 산뜻한 스카이블루 반바지', accent: '#e7f5ff' },
  { id: 'bot_denim_jeans', slot: 'bottom', name: '클래식 데님 청바지', price: 30, desc: '어디에나 잘 어울리는 중청 일자 데님', accent: '#dbe4ff' },
  { id: 'bot_jogger_black', slot: 'bottom', name: '차콜 조거팬츠', price: 40, desc: '후드티와 찰떡궁합인 편안한 트레이닝 바지', accent: '#e9ecef' },
  { id: 'bot_beige_chinos', slot: 'bottom', name: '베이지 코튼 면바지', price: 60, desc: '단정하고 따뜻한 크림 베이지 팬츠', accent: '#fff4e6' },
  { id: 'bot_plaid_skirt', slot: 'bottom', name: '브라운 체크 스커트', price: 80, desc: '프레피 조끼와 세트로 입기 좋은 주름 스커트', accent: '#f8f0fc' },
  { id: 'bot_overalls', slot: 'bottom', name: '귀염 데님 멜빵바지', price: 110, desc: '앞주머니가 귀여운 캐주얼 데님 멜빵', accent: '#e7f5ff' },
  { id: 'bot_cargo_khaki', slot: 'bottom', name: '스트릿 카키 카고', price: 120, desc: '건빵 포켓이 달린 힙한 카키 카고팬츠', accent: '#ebfbee' },
  { id: 'bot_space_pants', slot: 'bottom', name: '파스텔 우주복 팬츠', price: 180, desc: '하늘색 라인이 들어간 폭신한 우주복 바지', accent: '#e3fafc' },
  { id: 'bot_cyber_pants', slot: 'bottom', name: '네온 테크 팬츠', price: 240, desc: '사이버 재킷과 매치하는 네온 스트라이프 팬츠', accent: '#f3f0ff' },

  // ==================== 👟 신발 (6종) ====================
  { id: 'shoe_sneakers_sky', slot: 'shoes', name: '기본 스카이 운동화', price: 0, desc: '가볍고 경쾌한 하늘색 스니커즈', accent: '#e7f5ff' },
  { id: 'shoe_converse_red', slot: 'shoes', name: '체리 레드 스니커즈', price: 30, desc: '발끝에 포인트를 주는 빨간 캔버스화', accent: '#fff5f5' },
  { id: 'shoe_sneakers_pink', slot: 'shoes', name: '딸기 핑크 운동화', price: 40, desc: '파스텔 코디에 어울리는 분홍 운동화', accent: '#fff0f6' },
  { id: 'shoe_loafers_brown', slot: 'shoes', name: '단정한 브라운 로퍼', price: 60, desc: '교복·니트 코디를 완성하는 클래식 로퍼', accent: '#f6ede4' },
  { id: 'shoe_rainboots_yellow', slot: 'shoes', name: '개구리 노란 장화', price: 80, desc: '첨벙첨벙 귀여운 병아리색 레인부츠', accent: '#fff9db' },
  { id: 'shoe_cyber_kicks', slot: 'shoes', name: '네온 하이탑 부츠', price: 180, desc: '민트 네온 솔이 빛나는 미래형 하이탑', accent: '#e6fcf5' },

  // ==================== 💇 헤어 (7종 · 3분할 리깅) ====================
  { id: 'hair_brown_bob', slot: 'hair', name: '밤색 동글 단발', price: 0, desc: '따뜻하고 포근한 기본 밤색 단발', accent: '#f6ede4' },
  { id: 'hair_black_short', slot: 'hair', name: '깔끔 블랙 숏컷', price: 0, desc: '시원하고 단정한 차콜 블랙 숏컷', accent: '#e9ecef' },
  { id: 'hair_choco_comma', slot: 'hair', name: '초코 쉼표 머리', price: 50, desc: '살짝 휘어진 앞머리가 매력적인 쉼표 헤어', accent: '#f3ede6' },
  { id: 'hair_pink_wave', slot: 'hair', name: '딸기 핑크 웨이브', price: 100, desc: '풍성하고 사랑스러운 파스텔 핑크 웨이브', accent: '#fff0f6' },
  { id: 'hair_blonde_bob', slot: 'hair', name: '허니 골드 단발', price: 120, desc: '햇살처럼 반짝이는 밝은 금발 헤어', accent: '#fff9db' },
  { id: 'hair_mint_wolf', slot: 'hair', name: '민트 시크 허쉬컷', price: 140, desc: '가볍게 레이어드된 민트색 웨이브 컷', accent: '#e6fcf5' },
  { id: 'hair_lavender_long', slot: 'hair', name: '은하수 라벤더 롱', price: 180, desc: '어깨 아래로 길게 흐르는 신비로운 보라 롱헤어', accent: '#f3f0ff' },

  // ==================== 😊 표정 (8종) ====================
  { id: 'expr_smile', slot: 'expr', name: '기본 미소', price: 0, desc: '초롱초롱한 눈망울과 따뜻한 미소', accent: '#fff9db' },
  { id: 'expr_happy', slot: 'expr', name: '활짝 웃음', price: 0, desc: '기분 좋게 입을 벌리고 활짝 웃는 얼굴', accent: '#fff4e6' },
  { id: 'expr_star', slot: 'expr', name: '초집중 별눈', price: 30, desc: '눈동자 속에 반짝이는 별이 뜬 열공 모드', accent: '#fff9db' },
  { id: 'expr_wink', slot: 'expr', name: '상큼 윙크', price: 40, desc: '한쪽 눈을 찡긋 감은 발랄한 윙크', accent: '#fff0f6' },
  { id: 'expr_cat', slot: 'expr', name: '냥이 입 :3', price: 50, desc: '귀여운 고양이 입모양과 반짝이는 눈', accent: '#f8f0fc' },
  { id: 'expr_sleepy', slot: 'expr', name: '꾸벅 졸림', price: 60, desc: '밤샘 디버깅 후 나른하게 감긴 눈', accent: '#eef3f8' },
  { id: 'expr_cool', slot: 'expr', name: '시크 도도', price: 80, desc: '어려운 문제도 원트에 푸는 여유로운 미소', accent: '#e9ecef' },
  { id: 'expr_heart', slot: 'expr', name: '하트 뿅뿅', price: 120, desc: '핑크빛 하트 눈동자가 반짝이는 설렘 표정', accent: '#ffe3ec' },

  // ==================== 🎩 모자·후드 (11종 · 두상 피팅 & 머리 눌림 적용) ====================
  { id: 'hat_none', slot: 'hat', name: '모자 벗기', price: 0, desc: '머리 장식 없음', accent: '#f4f4f6', hatFitMode: 'none' },
  { id: 'hat_sprout', slot: 'hat', name: '새싹 머리핀', price: 30, desc: '정수리에 쏙 꽂히는 귀여운 초록 새싹', accent: '#ebfbee', hatFitMode: 'pin' },
  { id: 'hat_ribbon', slot: 'hat', name: '체리 레드 왕리본', price: 50, desc: '머리 위에 포인트를 주는 사랑스러운 빨간 리본', accent: '#fff5f5', hatFitMode: 'pin' },
  { id: 'hat_beanie', slot: 'hat', name: '포근 크림 비니', price: 60, desc: '머리를 따뜻하게 감싸는 골지 니트 비니', accent: '#fff9db', hatFitMode: 'cap_brim' },
  { id: 'hat_cap_navy', slot: 'hat', name: '하트 코더 볼캡', price: 70, desc: '두상에 딱 맞게 눌러 쓰는 픽셀 하트 볼캡', accent: '#e7f5ff', hatFitMode: 'cap_brim' },
  { id: 'hat_beret', slot: 'hat', name: '파스텔 화가 베레모', price: 90, desc: '디자이너 감성의 부드러운 코랄 베레모', accent: '#fff0f6', hatFitMode: 'cap_brim' },
  { id: 'hat_frog_hood', slot: 'hat', name: '말랑 개구리 후드', price: 110, desc: '턱 아래까지 쏙 감싸는 귀여운 개구리 우비 모자', accent: '#ebfbee', hatFitMode: 'full_hood' },
  { id: 'hat_cat_headset', slot: 'hat', name: '고양이 귀 헤드셋', price: 160, desc: '양쪽 귀에 착 밀착되는 크림·핑크 고양이 헤드셋', accent: '#fff0f6', hatFitMode: 'ear_hug' },
  { id: 'hat_wizard', slot: 'hat', name: '별빛 마법사 모자', price: 200, desc: '이마 곡선을 따라 감기는 라벤더 별 마법모자', accent: '#f3f0ff', hatFitMode: 'cap_brim' },
  { id: 'hat_space_helmet', slot: 'hat', name: '파스텔 우주 헬멧', price: 240, desc: '투명 실드 너머로 얼굴이 보이는 동글 우주 헬멧', accent: '#e3fafc', hatFitMode: 'full_hood' },
  { id: 'hat_crown', slot: 'hat', name: '보석 미니 왕관', price: 450, desc: '머리 위에 비스듬히 안착되는 영롱한 황금 왕관', accent: '#fff9db', hatFitMode: 'pin' },

  // ==================== 👓 얼굴장식·안경 (7종) ====================
  { id: 'face_none', slot: 'face', name: '장식 없음', price: 0, desc: '얼굴 장식 없음', accent: '#f4f4f6' },
  { id: 'face_blush', slot: 'face', name: '복숭아 별 볼터치', price: 20, desc: '발그레한 복숭아 볼과 작은 별 스티커', accent: '#fff0f6' },
  { id: 'face_bandaid', slot: 'face', name: '열공 코 반창고', price: 30, desc: '콧잔등에 붙인 귀여운 말랑 반창고', accent: '#fff4e6' },
  { id: 'face_round_glasses', slot: 'face', name: '동글이 코딩 안경', price: 50, desc: '콧대에 딱 걸치는 로즈골드 동글이 안경', accent: '#eef3f8' },
  { id: 'face_horn_glasses', slot: 'face', name: '개발자 뿔테 안경', price: 70, desc: '지적인 느낌의 깔끔한 다크브라운 뿔테', accent: '#e9ecef' },
  { id: 'face_sunglasses', slot: 'face', name: '레트로 선글라스', price: 120, desc: '원트 통과 후 쓰는 쿨한 다크 선글라스', accent: '#f1f3f5' },
  { id: 'face_cyber_visor', slot: 'face', name: '홀로그램 바이저', price: 200, desc: '민트·핑크 그라데이션이 빛나는 사이버 고글', accent: '#e6fcf5' },

  // ==================== 🎒 손소품 (7종 · 구부린 팔 & 앞손가락 그립 연동) ====================
  { id: 'hand_none', slot: 'hand', name: '빈손', price: 0, desc: '가볍게 내린 기본 자세', accent: '#f4f4f6' },
  { id: 'hand_coffee', slot: 'hand', name: '아이스 아메리카노', price: 50, desc: '구부린 손으로 꼭 쥐고 마시는 시원한 아아', accent: '#f6ede4' },
  { id: 'hand_bungeoppang', slot: 'hand', name: '따끈 황금 붕어빵', price: 70, desc: '겨울 코딩 간식 1순위 노릇노릇 붕어빵', accent: '#fff4e6' },
  { id: 'hand_laptop', slot: 'hand', name: '파스텔 미니 노트북', price: 110, desc: '손 위에 착 얹고 코딩하는 라벤더 노트북', accent: '#f3f0ff' },
  { id: 'hand_keyboard', slot: 'hand', name: '조약돌 기계식 키보드', price: 140, desc: '알록달록 키캡이 귀여운 커스텀 키보드', accent: '#e7f5ff' },
  { id: 'hand_wand', slot: 'hand', name: '별빛 디버깅 마법봉', price: 200, desc: '손안에 꽉 쥐고 휘두르는 별 리본 요술봉', accent: '#fff0f6' },
  { id: 'hand_sword', slot: 'hand', name: '에메랄드 크리스탈 검', price: 350, desc: '어려운 알고리즘을 단번에 베는 영롱한 검', accent: '#e6fcf5' },

  // ==================== 🖼️ 배경 (5종) ====================
  {
    id: 'bg_cream',
    slot: 'bg',
    name: '포근 크림 스튜디오',
    price: 0,
    desc: '깔끔하고 따뜻한 기본 크림 배경',
    accent: '#fbfaf5',
    bgStyle: 'linear-gradient(180deg, #fcfbf7 0%, #f3efe4 100%)',
  },
  {
    id: 'bg_sky',
    slot: 'bg',
    name: '맑은 파스텔 하늘',
    price: 60,
    desc: '산뜻하고 청량한 하늘빛 스튜디오',
    accent: '#d0ebff',
    bgStyle: 'linear-gradient(180deg, #cdeaff 0%, #eef8ff 72%, #dff6d8 100%)',
  },
  {
    id: 'bg_sakura',
    slot: 'bg',
    name: '벚꽃 핑크 스튜디오',
    price: 120,
    desc: '화사한 봄날의 파스텔 핑크 배경',
    accent: '#ffdeeb',
    bgStyle: 'linear-gradient(180deg, #ffe4ee 0%, #fff5f8 74%, #fce1ea 100%)',
  },
  {
    id: 'bg_mint_room',
    slot: 'bg',
    name: '민트 코딩 작업실',
    price: 150,
    desc: '차분하게 집중이 잘 되는 민트 스튜디오',
    accent: '#c3fae8',
    bgStyle: 'linear-gradient(180deg, #d8f5ec 0%, #f1fcf8 74%, #cdeee2 100%)',
  },
  {
    id: 'bg_galaxy',
    slot: 'bg',
    name: '별빛 밤하늘',
    price: 220,
    desc: '은은한 별빛이 감도는 깊은 밤하늘',
    accent: '#364fc7',
    bgStyle: 'radial-gradient(circle at 25% 20%, #4858b5 0%, #242b5c 58%, #171c3d 100%)',
  },
];

export const ITEM_BY_ID = new Map(WARDROBE_ITEMS.map((item) => [item.id, item]));

export const DEFAULT_OWNED_IDS: string[] = WARDROBE_ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export type EquippedWardrobe = Record<WardrobeSlot, string>;

export const DEFAULT_EQUIPPED: EquippedWardrobe = {
  top: 'top_white_tee',
  bottom: 'bot_blue_shorts',
  shoes: 'shoe_sneakers_sky',
  hair: 'hair_brown_bob',
  expr: 'expr_smile',
  hat: 'hat_none',
  face: 'face_none',
  hand: 'hand_none',
  bg: 'bg_cream',
};

// Migrate legacy v1 item IDs seamlessly so returning students keep equivalent unlocked items!
const LEGACY_ID_MAP: Record<string, string[]> = {
  outfit_white_tee: ['top_white_tee'],
  outfit_hoodie: ['top_hoodie_gray', 'bot_jogger_black', 'shoe_sneakers_pink'],
  outfit_campus: ['top_campus_vest', 'bot_plaid_skirt', 'shoe_loafers_brown'],
  outfit_frog: ['top_frog_coat', 'hat_frog_hood', 'shoe_rainboots_yellow'],
  outfit_wizard: ['top_wizard_robe', 'hat_wizard'],
  outfit_space: ['top_space_suit', 'bot_space_pants', 'hat_space_helmet'],
  outfit_cyber: ['top_cyber_jacket', 'bot_cyber_pants', 'shoe_cyber_kicks', 'face_cyber_visor'],
  hat_cap: ['hat_cap_navy'],
  hat_headset: ['hat_cat_headset'],
  hair_default: ['hair_brown_bob'],
  hair_brown: ['hair_brown_bob'],
  hair_black: ['hair_black_short'],
  hair_pink: ['hair_pink_wave'],
  hair_gold: ['hair_blonde_bob'],
  hair_mint: ['hair_mint_wolf'],
  hair_galaxy: ['hair_lavender_long'],
  face_glasses: ['face_round_glasses'],
};

export const PRESET_SLOT_COUNT = 3;
export const WARDROBE_CHANGED_EVENT = 'pyquests:wardrobe-changed';

export interface StoredWardrobe {
  ownedIds: string[];
  equipped: EquippedWardrobe;
  presets?: (EquippedWardrobe | null)[];
  updatedAt?: number;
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

/**
 * Sanitizes a public `avatar_equipped` object (e.g. from another user's leaderboard row)
 * without requiring an `ownedIds` list, falling back to `DEFAULT_EQUIPPED` per slot.
 */
export function sanitizePublicEquipped(raw: unknown): EquippedWardrobe {
  const equipped: EquippedWardrobe = { ...DEFAULT_EQUIPPED };
  if (!raw || typeof raw !== 'object') return equipped;
  const obj = raw as Record<string, unknown>;

  const legacyOutfit = obj.outfit;
  if (typeof legacyOutfit === 'string' && LEGACY_ID_MAP[legacyOutfit]) {
    for (const mapped of LEGACY_ID_MAP[legacyOutfit]) {
      const item = ITEM_BY_ID.get(mapped);
      if (item) equipped[item.slot] = mapped;
    }
  }

  for (const { slot } of WARDROBE_SLOTS) {
    const val = obj[slot];
    if (typeof val !== 'string') continue;
    const resolved = ITEM_BY_ID.has(val) ? val : LEGACY_ID_MAP[val]?.[0];
    if (resolved) {
      const item = ITEM_BY_ID.get(resolved);
      if (item && item.slot === slot) {
        equipped[slot] = resolved;
      }
    }
  }
  return equipped;
}

function sanitizeEquippedWithOwned(rawEquipped: unknown, ownedSet: Set<string>): EquippedWardrobe {
  const equipped: EquippedWardrobe = { ...DEFAULT_EQUIPPED };
  if (!rawEquipped || typeof rawEquipped !== 'object') return equipped;
  const obj = rawEquipped as Record<string, unknown>;

  const legacyOutfit = obj.outfit;
  if (typeof legacyOutfit === 'string' && LEGACY_ID_MAP[legacyOutfit]) {
    for (const mapped of LEGACY_ID_MAP[legacyOutfit]) {
      const item = ITEM_BY_ID.get(mapped);
      if (item && ownedSet.has(mapped)) equipped[item.slot] = mapped;
    }
  }
  for (const { slot } of WARDROBE_SLOTS) {
    const val = obj[slot];
    if (typeof val !== 'string') continue;
    const resolved = ITEM_BY_ID.has(val) ? val : LEGACY_ID_MAP[val]?.[0];
    if (resolved) {
      const item = ITEM_BY_ID.get(resolved);
      if (item && item.slot === slot && ownedSet.has(resolved)) {
        equipped[slot] = resolved;
      }
    }
  }
  return equipped;
}

export function sanitizeWardrobe(raw: unknown): StoredWardrobe {
  const ownedSet = new Set<string>(DEFAULT_OWNED_IDS);
  let presets: (EquippedWardrobe | null)[] = [null, null, null];
  let updatedAt = 0;

  if (raw && typeof raw === 'object') {
    const obj = raw as {
      ownedIds?: unknown;
      equipped?: Record<string, unknown>;
      presets?: unknown;
      updatedAt?: unknown;
    };
    if (Array.isArray(obj.ownedIds)) {
      for (const id of obj.ownedIds) {
        if (typeof id !== 'string') continue;
        if (ITEM_BY_ID.has(id)) {
          ownedSet.add(id);
        } else if (LEGACY_ID_MAP[id]) {
          for (const mapped of LEGACY_ID_MAP[id]) ownedSet.add(mapped);
        }
      }
    }
    const equipped = sanitizeEquippedWithOwned(obj.equipped, ownedSet);
    if (Array.isArray(obj.presets)) {
      const rawPresets = obj.presets as unknown[];
      presets = Array.from({ length: PRESET_SLOT_COUNT }, (_, idx) => {
        const p = rawPresets[idx];
        return p && typeof p === 'object' ? sanitizeEquippedWithOwned(p, ownedSet) : null;
      });
    }
    if (typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)) {
      updatedAt = obj.updatedAt;
    }
    return {
      ownedIds: [...ownedSet],
      equipped,
      presets,
      updatedAt,
    };
  }

  return {
    ownedIds: [...ownedSet],
    equipped: { ...DEFAULT_EQUIPPED },
    presets,
    updatedAt,
  };
}

/**
 * Merges local and cloud wardrobes without ever losing unlocked items.
 */
export function mergeWardrobes(
  localRaw: unknown,
  remoteRaw: unknown,
  maxAllowedXp?: number,
): StoredWardrobe {
  const local = sanitizeWardrobe(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return local;
  const remote = sanitizeWardrobe(remoteRaw);

  const unionOwned = new Set<string>([...DEFAULT_OWNED_IDS, ...remote.ownedIds]);
  for (const id of local.ownedIds) {
    if (unionOwned.has(id)) continue;
    if (typeof maxAllowedXp === 'number') {
      const nextSet = new Set(unionOwned);
      nextSet.add(id);
      if (spentXpFor(nextSet) > maxAllowedXp) continue;
    }
    unionOwned.add(id);
  }

  const preferRemote = (remote.updatedAt ?? 0) >= (local.updatedAt ?? 0);
  const primary = preferRemote ? remote : local;
  const secondary = preferRemote ? local : remote;

  const equipped = sanitizeEquippedWithOwned(primary.equipped, unionOwned);
  const presets = Array.from({ length: PRESET_SLOT_COUNT }, (_, idx) => {
    const chosen = primary.presets?.[idx] ?? secondary.presets?.[idx] ?? null;
    return chosen ? sanitizeEquippedWithOwned(chosen, unionOwned) : null;
  });

  return {
    ownedIds: [...unionOwned],
    equipped,
    presets,
    // The newer of the two -- not "now", or every merge would look like a fresh
    // local change and win the next comparison regardless of what it holds.
    updatedAt: Math.max(local.updatedAt ?? 0, remote.updatedAt ?? 0),
  };
}

export function readStoredWardrobe(userId?: string | null): StoredWardrobe {
  try {
    const raw = localStorage.getItem(wardrobeStorageKey(userId));
    if (!raw) {
      return {
        ownedIds: [...DEFAULT_OWNED_IDS],
        equipped: { ...DEFAULT_EQUIPPED },
        presets: [null, null, null],
        updatedAt: 0,
      };
    }
    return sanitizeWardrobe(JSON.parse(raw));
  } catch {
    return {
      ownedIds: [...DEFAULT_OWNED_IDS],
      equipped: { ...DEFAULT_EQUIPPED },
      presets: [null, null, null],
      updatedAt: 0,
    };
  }
}

export function writeStoredWardrobe(userId: string | null | undefined, wardrobe: StoredWardrobe): void {
  const stamped: StoredWardrobe = {
    ...wardrobe,
    updatedAt: wardrobe.updatedAt ?? Date.now(),
  };
  try {
    localStorage.setItem(wardrobeStorageKey(userId), JSON.stringify(stamped));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(WARDROBE_CHANGED_EVENT, { detail: { userId: userId || 'guest' } }));
    }
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

/** Same items, outfit and presets (updatedAt aside). */
export function sameWardrobe(a: StoredWardrobe, b: StoredWardrobe): boolean {
  const owned = (w: StoredWardrobe) => [...new Set(w.ownedIds)].sort().join(',');
  return (
    owned(a) === owned(b) &&
    JSON.stringify(sanitizePublicEquipped(a.equipped)) === JSON.stringify(sanitizePublicEquipped(b.equipped)) &&
    JSON.stringify(a.presets ?? []) === JSON.stringify(b.presets ?? [])
  );
}

/**
 * What a guest bought before signing in, if anything beyond the free items.
 * Merged into the account on sign-in (AuthContext.fetchProfile), then cleared.
 */
export function readGuestWardrobeRaw(): StoredWardrobe | null {
  try {
    const raw = localStorage.getItem(wardrobeStorageKey(null));
    if (!raw) return null;
    const w = sanitizeWardrobe(JSON.parse(raw));
    const bought = w.ownedIds.some((id) => !DEFAULT_OWNED_IDS.includes(id));
    const changed = JSON.stringify(w.equipped) !== JSON.stringify(DEFAULT_EQUIPPED);
    return bought || changed ? w : null;
  } catch {
    return null;
  }
}

export function clearGuestWardrobe(): void {
  try {
    localStorage.removeItem(wardrobeStorageKey(null));
  } catch {
    // storage blocked
  }
}
