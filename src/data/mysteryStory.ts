// Script for the detective game over the SQL mystery (MysteryGame.tsx).
// The SQL steps are the mystery_1..5 problems, graded exactly like the
// problem pages; this file is only the story around them. Names, classes
// and times have to agree with what mysteryDataset.ts generates.
import { DEFAULT_EQUIPPED } from '../utils/petWardrobe';
import type { EquippedWardrobe } from '../utils/petWardrobe';

export type Look = Partial<EquippedWardrobe>;

export const dress = (look: Look): EquippedWardrobe => ({ ...DEFAULT_EQUIPPED, bg: 'bg_cream', ...look });

export interface Line {
  /** suspect id, 'guard', or 'me' (the player's own character). */
  who: string;
  text: string;
  /** Expression for this line only. */
  expr?: string;
}

export const GUARD = {
  name: '경비 반장',
  look: dress({ base: 'base_male', hair: 'hair_m_ivy', top: 'top_blazer_charcoal', bottom: 'bot_slacks_black', shoes: 'shoe_derby_brown', hat: 'hat_cap_navy' }),
};

export interface Suspect {
  id: string;
  name: string;
  className: string;
  look: EquippedWardrobe;
  /** What they say when questioned after chapter 2. */
  first: Line[];
  /** After chapter 3, for the three who bought hot chocolate. */
  alibi?: Line[];
  /** Shown a piece of evidence that doesn't break them. */
  shrug: string;
}

export const SUSPECTS: Suspect[] = [
  {
    id: 'yejun', name: '임예준', className: '웹 B반',
    look: dress({ base: 'base_male', hair: 'hair_m_dandy', top: 'top_cable_knit_ivory', bottom: 'bot_beige_chinos', shoes: 'shoe_white_minimal', face: 'face_round_glasses', hand: 'hand_books' }),
    first: [{ who: 'yejun', text: '매점에서 핫초코 한 잔 사서 공부하다가, 3층 강의실에 두고 온 책 가지러 올라간 거예요.' }],
    alibi: [{ who: 'yejun', text: '21시 30분부터 3층 올라가기 전까지 2층 자습실에 있었어요. 기말 과제 때문에요.' }],
    shrug: '그건 제가 한 일이랑 상관없는데요…?',
  },
  {
    id: 'juwon', name: '권주원', className: '자바 반',
    look: dress({ base: 'base_male', hair: 'hair_m_wolf', top: 'top_zip_hoodie_gray', bottom: 'bot_jogger_black', shoes: 'shoe_canvas_high_black' }),
    first: [{ who: 'juwon', text: '회색 후드집업 입은 거 맞아요. 근데 이 건물에 회색 후드 입은 사람이 저 하나겠어요?', expr: 'expr_smirk' }],
    shrug: '그래서요? 그게 저라는 증거는 없잖아요.',
  },
  {
    id: 'eunho', name: '송은호', className: '웹 A반',
    look: dress({ base: 'base_male', hair: 'hair_choco_comma', top: 'top_hoodie_gray', bottom: 'bot_denim_jeans', shoes: 'shoe_sneakers_sky', expr: 'expr_smirk' }),
    first: [{ who: 'eunho', text: '저요? 공부하다 잠깐 바람 쐬러 올라간 건데요. 별 같은 건 관심도 없어요.' }],
    alibi: [{ who: 'eunho', text: '저도 21시 30분부터 계속 2층 자습실이었어요. 자리도 창가 쪽이었고요.' }],
    shrug: '하, 그걸로 뭘 어쩌시게요?',
  },
  {
    id: 'arin', name: '최아린', className: '자바 반',
    look: dress({ hair: 'hair_f_ponytail', top: 'top_puffer_black', bottom: 'bot_wide_light_denim', shoes: 'shoe_ugg_chestnut', face: 'face_muffler_red' }),
    first: [{ who: 'arin', text: '핫초코요? 저녁 8시쯤 마셨어요. 다 마시고 컵도 버렸는데, 그게 왜요?' }],
    shrug: '음… 저는 잘 모르겠어요.',
  },
  {
    id: 'seohyun', name: '최서현', className: 'SQL 반',
    look: dress({ hair: 'hair_f_bun', top: 'top_cardigan', bottom: 'bot_long_skirt_ivory', shoes: 'shoe_loafers_brown', face: 'face_geek_silver' }),
    first: [{ who: 'seohyun', text: '3층 자판기 핫초코가 제일 맛있거든요. 그거 사러 갔다가 SQL 반 강의실에 들렀어요.' }],
    alibi: [{ who: 'seohyun', text: '저도 21시 30분부터 2층 자습실이요. 임예준 학생이랑 같은 줄에 앉았어요.' }],
    shrug: '데이터는 거짓말 안 해요. 제 기록 다시 보세요.',
  },
  {
    id: 'jeongwoo', name: '이정우', className: '알고리즘 반',
    look: dress({ base: 'base_male', hair: 'hair_black_short', top: 'top_check_shirt', bottom: 'bot_cargo_khaki', shoes: 'shoe_german_army', hand: 'hand_laptop' }),
    first: [{ who: 'jeongwoo', text: '알고리즘 반 보강이 3층이었어요. 9시 50분 시작이라 뛰어 올라갔죠.' }],
    shrug: '그거 제 기록 아닌데요.',
  },
  {
    id: 'naeun', name: '류나은', className: 'C언어 반',
    look: dress({ hair: 'hair_f_orange_layer', top: 'top_varsity', bottom: 'bot_tennis_skirt_black', shoes: 'shoe_converse_red', hat: 'hat_beanie' }),
    first: [{ who: 'naeun', text: '저는 컵 같은 거 안 들고 있었어요. CCTV 보시면 알 거예요.' }],
    shrug: '저 진짜 아무것도 몰라요!',
  },
  {
    id: 'doyun', name: '임도윤', className: '알고리즘 반',
    look: dress({ base: 'base_male', hair: 'hair_m_shadow', top: 'top_ma1_khaki', bottom: 'bot_black_denim', shoes: 'shoe_chelsea_black', hat: 'hat_short_beanie_charcoal' }),
    first: [{ who: 'doyun', text: '은호랑 같이 다닌 거요? 친구니까 같이 다니죠. 그게 죄예요?', expr: 'expr_cool' }],
    shrug: '그런 걸로 사람을 의심해요?',
  },
];

export const SUSPECT_BY_ID = new Map(SUSPECTS.map((s) => [s.id, s]));
export const CULPRIT = 'eunho';
export const ACCOMPLICE = 'doyun';
/** The seven from chapter 2, in door-log order. */
export const STAIR_SUSPECTS = ['yejun', 'juwon', 'eunho', 'arin', 'seohyun', 'jeongwoo', 'naeun'];
/** Chapter 3 narrows it to these. */
export const COCOA_SUSPECTS = ['yejun', 'seohyun', 'eunho'];

export interface Evidence {
  id: string;
  icon: string;
  name: string;
  summary: string;
}

export interface Chapter {
  problemId: string;
  title: string;
  /** What the terminal asks for. Short: the full text is on the problem page. */
  goal: string;
  evidence: Evidence;
  /** Played once the query is right. */
  after: Line[];
}

export const INTRO: Line[] = [
  { who: 'guard', text: '탐정님, 큰일 났어요! 12월 24일 밤, 로비 크리스마스 트리 꼭대기의 별이 사라졌어요.' },
  { who: 'guard', text: '건물 기록은 전부 이 수사 단말기에 있어요. 출입증, 와이파이, 자판기, CCTV 메모까지 1만 4천 줄이 넘어요.' },
  { who: 'guard', text: '눈으로는 다 못 봐요. SQL로 뒤져 주세요. 먼저 로비 CCTV 메모부터요!' },
];

export const CHAPTERS: Chapter[] = [
  {
    problemId: 'mystery_1',
    title: '로비 CCTV',
    goal: "cctv_notes에서 12월 24일 21:00:00 ~ 21:59:59 사이 '로비' 카메라 메모를 시간순으로 찾으세요. 열은 noted_at, note.",
    evidence: { id: 'cctv', icon: '📹', name: '로비 CCTV 메모', summary: '21:47:30 별이 사라짐. 회색 후드를 쓴 사람이 종이컵을 들고 3층으로.' },
    after: [
      { who: 'guard', text: '21시 47분 30초… 별이 사라진 시각이에요. 그 직전에 조명이 3초 꺼졌고요.' },
      { who: 'guard', text: '회색 후드, 종이컵, 그리고 3층. 3층 계단문은 출입증을 찍어야 열려요. 출입 기록을 보죠!' },
    ],
  },
  {
    problemId: 'mystery_2',
    title: '3층 출입 기록',
    goal: "door_logs에서 12월 24일 21:47:30 ~ 21:52:00에 '3층 계단문'으로 들어간(IN) 사람을 people과 JOIN해 찾으세요. 열은 name, class_name, logged_at.",
    evidence: { id: 'stairs', icon: '🚪', name: '3층 계단문 출입 기록', summary: '별이 사라진 직후 3층으로 올라간 사람은 7명.' },
    after: [
      { who: 'guard', text: '7명이나 올라갔네요. 다들 경비실로 불러 놨어요.' },
      { who: 'guard', text: '아래 출입증을 눌러 한 명씩 이야기를 들어 보세요. 그리고… 그 종이컵, 뭔가 걸리지 않아요?' },
    ],
  },
  {
    problemId: 'mystery_3',
    title: '핫초코 영수증',
    goal: '2번의 7명 중 12월 24일 21:00:00 ~ 21:48:00에 핫초코를 산 사람을 찾으세요. 열은 name, paid_at, machine.',
    evidence: { id: 'cocoa', icon: '🧾', name: '핫초코 영수증', summary: '임예준, 최서현, 송은호가 별이 사라지기 전에 핫초코를 샀다.' },
    after: [
      { who: 'guard', text: 'CCTV 속 종이컵은 핫초코였어요. 7명 중 핫초코를 산 사람은 임예준, 최서현, 송은호뿐이에요.' },
      { who: 'guard', text: '나머지 넷은 돌려보냈어요. 세 사람에게 그 시간에 어디 있었는지 물어보세요.' },
    ],
  },
  {
    problemId: 'mystery_4',
    title: '자습실 와이파이',
    goal: "세 사람이 12월 24일 21:30:00 ~ 21:50:00에 '2층 자습실' 와이파이에 접속한 횟수를 세세요. 0번인 사람도 나와야 해요. 열은 name, cnt.",
    evidence: { id: 'wifi', icon: '📶', name: '자습실 와이파이 기록', summary: '세 사람 다 자습실에 있었다고 했지만, 송은호는 접속 기록이 0번.' },
    after: [
      { who: 'guard', text: '휴대폰은 근처 와이파이에 자동으로 붙어요. 그런데 한 사람은 자습실 기록이 0번이에요!' },
      { who: 'guard', text: '거짓말한 사람에게 이 증거를 들이밀어 보세요. 출입증을 누르고 「증거 제시」예요. 틀리면 신뢰도 하트가 줄어요!' },
    ],
  },
  {
    problemId: 'mystery_5',
    title: '그림자 동행',
    goal: '송은호와 같은 문을 60초 안에 지나간 날이 5일 모두인 사람을 찾으세요. 열은 name, days.',
    evidence: { id: 'follow', icon: '👣', name: '출입 동행 기록', summary: '임도윤은 5일 내내 송은호 1분 안에 같은 문을 지났다.' },
    after: [
      { who: 'guard', text: '임도윤… 5일 내내 송은호 바로 곁에 있었어요. 데려왔어요.' },
      { who: 'doyun', text: '은호랑 같이 다닌 거요? 친구니까 같이 다니죠. 그게 죄예요?', expr: 'expr_cool' },
      { who: 'guard', text: '이제 최종 추리예요. 범인과 공범, 그리고 각자에게 맞는 결정적 증거를 골라 주세요!' },
    ],
  },
];

/** Showing the Wi-Fi record to the liar, before chapter 5. */
export const CONFESS: Line[] = [
  { who: 'eunho', text: '그, 그건…! 로비에 잠깐 있었던 것뿐이에요!', expr: 'expr_sweat' },
  { who: 'eunho', text: '혼자 한 거 아니라고요! …아, 아니, 그게 아니라.', expr: 'expr_sweat' },
  { who: 'guard', text: '혼자가 아니라고? 별이 사라지기 18초 전에 조명이 꺼졌었죠. 누군가 도와준 거예요.' },
  { who: 'guard', text: '송은호 곁에 늘 붙어 다니는 사람이 있는지, 5일 치 출입 기록을 뒤져 봐요.' },
];

export const ENDING: Line[] = [
  { who: 'eunho', text: '…3층 휴게실 트리가 너무 허전해 보였어요. 별 하나만 있으면 예쁠 것 같아서.', expr: 'expr_sweat' },
  { who: 'doyun', text: '제가 1층 배전함 스위치를 3초만 내렸어요. 그 사이에 은호가… 죄송합니다.', expr: 'expr_sweat' },
  { who: 'guard', text: '별은 3층 휴게실 작은 트리 꼭대기에서 찾았어요. 두 사람이 내일 아침 제자리에 돌려놓기로 했답니다.' },
  { who: 'guard', text: '사건 해결! 1만 4천 줄 속에서 진실을 찾아내셨네요. 수고하셨어요, 탐정님!' },
];

export const MAX_HEARTS = 5;
