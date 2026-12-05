// PyQuests K-Fashion Shopping Mall & Chibi Paper-Doll Wardrobe (v3 Male & Female + 149 Shop Entries / 151 Total IDs).
// Supports Male & Female base characters, 9 mix-and-match slots, shopping-mall sub-categories,
// 3 lookbook preset slots, and cloud sync. Spending XP here deducts only from spendable "코디 XP",
// keeping leaderboard ranking, level, and tier XP 100% intact.

export type WardrobeSlot =
  | 'base'
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'hair'
  | 'expr'
  | 'hat'
  | 'face'
  | 'hand'
  | 'bg';

export type AvatarGender = 'female' | 'male';

export type HatFitMode = 'none' | 'pin' | 'cap_brim' | 'ear_hug' | 'full_hood';

export interface WardrobeItem {
  id: string;
  slot: WardrobeSlot;
  subCat?: string;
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
  { slot: 'top', label: '상의·아우터', icon: '🧥' },
  { slot: 'bottom', label: '하의·스커트', icon: '👖' },
  { slot: 'shoes', label: '신발', icon: '👟' },
  { slot: 'hair', label: '헤어', icon: '💇' },
  { slot: 'hat', label: '모자·헤드폰', icon: '🧢' },
  { slot: 'face', label: '안경·목도리', icon: '👓' },
  { slot: 'hand', label: '가방·소품', icon: '👜' },
  { slot: 'expr', label: '표정', icon: '😊' },
  { slot: 'bg', label: '배경', icon: '🖼️' },
];

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // ==================== 🧑 기본 소체 (여성 / 남성, 무료 전환) ====================
  { id: 'base_female', slot: 'base', name: '여성 캐릭터', price: 0, desc: '화사한 속눈썹과 치크의 여성 소체', accent: '#fff0f6' },
  { id: 'base_male', slot: 'base', name: '남성 캐릭터', price: 0, desc: '깔끔하고 담백한 눈매의 남성 소체', accent: '#e7f5ff' },

  // ==================== 🧥 상의·아우터 (29종) ====================
  // [티·니트]
  { id: 'top_white_tee', slot: 'top', subCat: '티·니트', name: '기본 화이트 티', price: 0, desc: '깔끔하고 베이직한 반팔 티셔츠', accent: '#f1f5f9' },
  { id: 'top_overfit_charcoal', slot: 'top', subCat: '티·니트', name: '차콜 오버핏 반팔티', price: 30, desc: '빈티지 워싱 감성의 박시핏 차콜 반팔티', accent: '#e9ecef' },
  { id: 'top_ringer_tee', slot: 'top', subCat: '티·니트', name: '레트로 네이비 링거티', price: 40, desc: '배색 넥·소매 라인이 캐주얼한 크림 링거티', accent: '#eef2ff' },
  { id: 'top_striped', slot: 'top', subCat: '티·니트', name: '마린 스트라이프 티', price: 40, desc: '시원한 블루 단가라 긴팔 티셔츠', accent: '#e7f5ff' },
  { id: 'top_turtleneck_black', slot: 'top', subCat: '티·니트', name: '모던 블랙 목폴라', price: 60, desc: '코트나 자켓 이너로도 완벽한 시크 블랙 터틀넥', accent: '#e9ecef' },
  { id: 'top_offshoulder_knit', slot: 'top', subCat: '티·니트', name: '스카이 보트넥 니트', price: 70, desc: '여리여리한 핏의 파스텔 스카이 골지 니트', accent: '#e7f5ff' },
  { id: 'top_cardigan', slot: 'top', subCat: '티·니트', name: '크림 니트 가디건', price: 80, desc: '부드러운 버터크림색 단추 가디건', accent: '#fff9db' },
  { id: 'top_cable_knit_ivory', slot: 'top', subCat: '티·니트', name: '아이보리 꽈배기 니트', price: 90, desc: '클래식한 짜임이 포근한 케이블 크루넥 니트', accent: '#fcf8ee' },
  { id: 'top_campus_vest', slot: 'top', subCat: '티·니트', name: '캠퍼스 프레피 조끼', price: 100, desc: '흰 셔츠에 베이지 니트 조끼와 빨간 리본', accent: '#fff4e6' },
  { id: 'top_argyle_vest', slot: 'top', subCat: '티·니트', name: '네이비 아가일 조끼', price: 110, desc: '셔츠 위에 레이어드한 댄디 아가일 패턴 니트 베스트', accent: '#e8eefc' },

  // [후드·맨투맨]
  { id: 'top_hoodie_gray', slot: 'top', subCat: '후드·맨투맨', name: '포근 그레이 후드', price: 40, desc: '밤샘 코딩의 정석 오버핏 회색 후드티', accent: '#e9ecef' },
  { id: 'top_hoodie_pink', slot: 'top', subCat: '후드·맨투맨', name: '딸기우유 핑크 후드', price: 50, desc: '화사하고 포근한 파스텔 핑크 후드티', accent: '#fff0f6' },
  { id: 'top_sweat_navy', slot: 'top', subCat: '후드·맨투맨', name: '코딩 동아리 맨투맨', price: 60, desc: '가슴에 픽셀 로고가 박힌 네이비 맨투맨', accent: '#dbe4ff' },
  { id: 'top_zip_hoodie_gray', slot: 'top', subCat: '후드·맨투맨', name: '멜란지 그레이 후드집업', price: 70, desc: '흰 티 위에 가볍게 걸치는 투웨이 후드집업', accent: '#eceef2' },

  // [셔츠·블라우스]
  { id: 'top_oxford_blue', slot: 'top', subCat: '셔츠·블라우스', name: '옥스퍼드 스카이 셔츠', price: 80, desc: '단정하고 깔끔한 스카이블루 버튼다운 셔츠', accent: '#e7f5ff' },
  { id: 'top_ribbon_blouse', slot: 'top', subCat: '셔츠·블라우스', name: '프릴 리본 블라우스', price: 100, desc: '넓은 러플 카라와 블랙 리본 타이가 돋보이는 블라우스', accent: '#fdf8f3' },
  { id: 'top_check_shirt', slot: 'top', subCat: '셔츠·블라우스', name: '개발자 체크 셔츠', price: 110, desc: '흰 티 위에 걸친 감성 코랄 체크 셔츠', accent: '#ffe8cc' },

  // [아우터·코트]
  { id: 'top_varsity', slot: 'top', subCat: '아우터·코트', name: '컴공과 과잠 점퍼', price: 130, desc: '흰색 배색 소매와 P 패치가 빛나는 과잠', accent: '#e3fafc' },
  { id: 'top_fleece_cream', slot: 'top', subCat: '아우터·코트', name: '포근 양털 뽀글이 집업', price: 140, desc: '네이비 포켓 포인트가 귀여운 크림 플리스 자켓', accent: '#fef9ec' },
  { id: 'top_ma1_khaki', slot: 'top', subCat: '아우터·코트', name: '카키 MA-1 항공점퍼', price: 150, desc: '스트릿 무드의 올리브 카키 봄버 자켓', accent: '#eef3e6' },
  { id: 'top_frog_coat', slot: 'top', subCat: '아우터·코트', name: '말랑 개구리 우비', price: 150, desc: '상큼한 민트색 레인코트 (개구리 후드와 세트!)', accent: '#ebfbee' },
  { id: 'top_blazer_charcoal', slot: 'top', subCat: '아우터·코트', name: '모던 차콜 블레이저', price: 170, desc: '슬랙스·청바지 어디에나 세련된 미니멀 자켓', accent: '#e9ecef' },
  { id: 'top_puffer_black', slot: 'top', subCat: '아우터·코트', name: '데일리 블랙 숏패딩', price: 180, desc: '도톰한 볼륨감의 겨울 필수템 매트블랙 푸퍼', accent: '#e6e8ec' },
  { id: 'top_tweed_jacket', slot: 'top', subCat: '아우터·코트', name: '러블리 핑크 트위드 자켓', price: 190, desc: '골드 버튼이 고급스러운 베이비핑크 크롭 트위드', accent: '#fff0f6' },
  { id: 'top_leather_rider', slot: 'top', subCat: '아우터·코트', name: '시크 블랙 레더 라이더', price: 200, desc: '실버 지퍼 디테일이 살아있는 바이커 가죽 자켓', accent: '#e9ecef' },
  { id: 'top_trench_beige', slot: 'top', subCat: '아우터·코트', name: '클래식 베이지 트렌치코트', price: 220, desc: '분위기 있는 가을·겨울 더블 브레스티드 롱 코트', accent: '#f7efe2' },
  { id: 'top_wizard_robe', slot: 'top', subCat: '아우터·코트', name: '별빛 마법사 케이프', price: 220, desc: '별과 달 장식이 달린 라벤더 마법 로브', accent: '#f3f0ff' },
  { id: 'top_space_suit', slot: 'top', subCat: '아우터·코트', name: '파스텔 우주복 상의', price: 300, desc: '별 배지가 달린 귀여운 우주비행사 슈트', accent: '#e7f5ff' },
  { id: 'top_cyber_jacket', slot: 'top', subCat: '아우터·코트', name: '네온 사이버 재킷', price: 420, desc: '민트·핑크 네온 라인이 빛나는 테크 재킷', accent: '#ede9fe' },

  // ==================== 👖 하의·스커트 (19종) ====================
  // [데님·팬츠]
  { id: 'bot_denim_jeans', slot: 'bottom', subCat: '데님·팬츠', name: '클래식 데님 청바지', price: 30, desc: '어디에나 잘 어울리는 중청 롤업 일자 데님', accent: '#dbe4ff' },
  { id: 'bot_jogger_black', slot: 'bottom', subCat: '데님·팬츠', name: '차콜 조거팬츠', price: 40, desc: '후드티와 찰떡궁합인 편안한 트레이닝 바지', accent: '#e9ecef' },
  { id: 'bot_wide_light_denim', slot: 'bottom', subCat: '데님·팬츠', name: '연청 와이드 데님', price: 60, desc: '트렌디하게 툭 떨어지는 아이스블루 와이드 진', accent: '#e7f5ff' },
  { id: 'bot_beige_chinos', slot: 'bottom', subCat: '데님·팬츠', name: '베이지 코튼 면바지', price: 60, desc: '단정하고 따뜻한 크림 베이지 치노 팬츠', accent: '#fff4e6' },
  { id: 'bot_black_denim', slot: 'bottom', subCat: '데님·팬츠', name: '흑청 스트레이트 진', price: 70, desc: '시크한 워싱감의 다크 차콜 블랙 데님', accent: '#e9ecef' },
  { id: 'bot_slacks_black', slot: 'bottom', subCat: '데님·팬츠', name: '모던 블랙 와이드 슬랙스', price: 80, desc: '코트·블레이저·셔츠와 완벽 매치되는 정핏 슬랙스', accent: '#e9ecef' },
  { id: 'bot_carpenter_white', slot: 'bottom', subCat: '데님·팬츠', name: '아이보리 카펜터 팬츠', price: 90, desc: '워크웨어 디테일이 매력적인 크림 와이드 팬츠', accent: '#fcf8ee' },
  { id: 'bot_overalls', slot: 'bottom', subCat: '데님·팬츠', name: '귀염 데님 멜빵바지', price: 110, desc: '앞주머니가 귀여운 캐주얼 데님 오버롤', accent: '#e7f5ff' },
  { id: 'bot_cargo_khaki', slot: 'bottom', subCat: '데님·팬츠', name: '스트릿 카키 카고', price: 120, desc: '건빵 포켓이 달린 힙한 카키 카고팬츠', accent: '#ebfbee' },
  { id: 'bot_space_pants', slot: 'bottom', subCat: '데님·팬츠', name: '파스텔 우주복 팬츠', price: 180, desc: '하늘색 라인이 들어간 폭신한 우주복 바지', accent: '#e3fafc' },
  { id: 'bot_cyber_pants', slot: 'bottom', subCat: '데님·팬츠', name: '네온 테크 팬츠', price: 240, desc: '사이버 재킷과 매치하는 네온 스트라이프 팬츠', accent: '#f3f0ff' },

  // [반바지]
  { id: 'bot_blue_shorts', slot: 'bottom', subCat: '반바지', name: '기본 하늘 반바지', price: 0, desc: '편안하고 산뜻한 스카이블루 반바지', accent: '#e7f5ff' },
  { id: 'bot_sweat_shorts_gray', slot: 'bottom', subCat: '반바지', name: '그레이 스웨트 쇼츠', price: 35, desc: '가볍고 활동성 좋은 멜란지 그레이 반바지', accent: '#eceef2' },
  { id: 'bot_bermuda_denim', slot: 'bottom', subCat: '반바지', name: '빈티지 데님 버뮤다 팬츠', price: 65, desc: '스트릿 감성의 넉넉한 5부 데님 하프팬츠', accent: '#dbe4ff' },

  // [스커트]
  { id: 'bot_tennis_skirt_black', slot: 'bottom', subCat: '스커트', name: '블랙 테니스 스커트', price: 65, desc: '니트·후드 어디에나 잘 어울리는 플리츠 스커트', accent: '#e9ecef' },
  { id: 'bot_denim_miniskirt', slot: 'bottom', subCat: '스커트', name: 'A라인 데님 미니스커트', price: 70, desc: '경쾌하고 캐주얼한 중청 데님 스커트', accent: '#e7f5ff' },
  { id: 'bot_plaid_skirt', slot: 'bottom', subCat: '스커트', name: '브라운 체크 스커트', price: 80, desc: '프레피 조끼와 세트로 입기 좋은 주름 스커트', accent: '#f8f0fc' },
  { id: 'bot_cargo_skirt_charcoal', slot: 'bottom', subCat: '스커트', name: 'Y2K 차콜 카고 스커트', price: 85, desc: '투포켓 디테일이 힙한 스트릿 미니 스커트', accent: '#e9ecef' },
  { id: 'bot_long_skirt_ivory', slot: 'bottom', subCat: '스커트', name: '청순 아이보리 롱스커트', price: 95, desc: '발목까지 우아하게 퍼지는 크림 플리츠 롱스커트', accent: '#fcf8ee' },
  { id: 'bot_tweed_skirt_pink', slot: 'bottom', subCat: '스커트', name: '핑크 트위드 스커트', price: 110, desc: '핑크 트위드 자켓과 셋업으로 입는 러블리 스커트', accent: '#fff0f6' },

  // ==================== 👟 신발 (16종) ====================
  // [스니커즈]
  { id: 'shoe_sneakers_sky', slot: 'shoes', subCat: '스니커즈', name: '기본 스카이 운동화', price: 0, desc: '가볍고 경쾌한 하늘색 스니커즈', accent: '#e7f5ff' },
  { id: 'shoe_converse_red', slot: 'shoes', subCat: '스니커즈', name: '체리 레드 스니커즈', price: 30, desc: '발끝에 포인트를 주는 빨간 캔버스화', accent: '#fff5f5' },
  { id: 'shoe_sneakers_pink', slot: 'shoes', subCat: '스니커즈', name: '딸기 핑크 운동화', price: 40, desc: '파스텔 코디에 어울리는 분홍 운동화', accent: '#fff0f6' },
  { id: 'shoe_white_minimal', slot: 'shoes', subCat: '스니커즈', name: '올화이트 미니멀 스니커즈', price: 45, desc: '슬랙스부터 데님까지 만능으로 신는 화이트 스니커즈', accent: '#f8f9fa' },
  { id: 'shoe_panda_low', slot: 'shoes', subCat: '스니커즈', name: '블랙앤화이트 로우 스니커즈', price: 55, desc: '스트릿 코디의 정석 블랙&화이트 배색 스니커즈', accent: '#e9ecef' },
  { id: 'shoe_canvas_high_black', slot: 'shoes', subCat: '스니커즈', name: '블랙 하이탑 캔버스화', price: 60, desc: '반바지·스커트에 힙하게 매치하는 블랙 하이탑', accent: '#e9ecef' },
  { id: 'shoe_german_army', slot: 'shoes', subCat: '스니커즈', name: '독일군 화이트 스니커즈', price: 70, desc: '스웨이드 앞코와 검솔이 매력적인 쇼핑몰 스테디셀러', accent: '#f8f4ec' },
  { id: 'shoe_silver_runner', slot: 'shoes', subCat: '스니커즈', name: '실버 메쉬 청키 러닝화', price: 80, desc: 'Y2K·고프코어 룩을 완성하는 메탈릭 실버 러닝화', accent: '#eef2f6' },

  // [구두·로퍼]
  { id: 'shoe_loafers_brown', slot: 'shoes', subCat: '구두·로퍼', name: '단정한 브라운 로퍼', price: 60, desc: '교복·니트 코디를 완성하는 클래식 페니 로퍼', accent: '#f6ede4' },
  { id: 'shoe_maryjane_black', slot: 'shoes', subCat: '구두·로퍼', name: '블랙 유광 메리제인', price: 70, desc: '흰 양말과 함께 신는 러블리 스트랩 메리제인 슈즈', accent: '#f1f3f5' },
  { id: 'shoe_derby_brown', slot: 'shoes', subCat: '구두·로퍼', name: '다크브라운 클래식 더비', price: 85, desc: '트렌치코트·슬랙스 룩을 완성하는 깔끔한 더비 구두', accent: '#f3eae2' },

  // [부츠·클로그]
  { id: 'shoe_clog_ivory', slot: 'shoes', subCat: '부츠·클로그', name: '아이보리 버클 클로그', price: 65, desc: '동글동글 귀엽고 편안한 스웨이드 버클 슬라이드', accent: '#faf3e6' },
  { id: 'shoe_rainboots_yellow', slot: 'shoes', subCat: '부츠·클로그', name: '개구리 노란 장화', price: 80, desc: '첨벙첨벙 귀여운 병아리색 레인부츠', accent: '#fff9db' },
  { id: 'shoe_ugg_chestnut', slot: 'shoes', subCat: '부츠·클로그', name: '체스트넛 양털 어그부츠', price: 95, desc: '복슬복슬 양털 시보리가 따뜻한 겨울 미니 부츠', accent: '#f8ecdf' },
  { id: 'shoe_chelsea_black', slot: 'shoes', subCat: '부츠·클로그', name: '시크 블랙 첼시 부츠', price: 110, desc: '청키한 아웃솔이 돋보이는 매트블랙 앵클 부츠', accent: '#e9ecef' },
  { id: 'shoe_cyber_kicks', slot: 'shoes', subCat: '부츠·클로그', name: '네온 하이탑 부츠', price: 180, desc: '민트 네온 솔이 빛나는 미래형 하이탑', accent: '#e6fcf5' },

  // ==================== 💇 헤어 (19종 · 여성 인기 & 남성 인기) ====================
  // [여성 인기]
  { id: 'hair_brown_bob', slot: 'hair', subCat: '여성 인기', name: '밤색 동글 단발', price: 0, desc: '따뜻하고 포근한 기본 밤색 C컬 단발', accent: '#f6ede4' },
  { id: 'hair_f_hime', slot: 'hair', subCat: '여성 인기', name: '흑발 풀뱅 히메 장발', price: 50, desc: '찰랑이는 흑발 스트레이트와 페이스라인 히메컷', accent: '#e9ecef' },
  { id: 'hair_f_ponytail', slot: 'hair', subCat: '여성 인기', name: '브라운 하이 포니테일', price: 60, desc: '발랄하게 높이 묶어 올린 밤색 포니테일', accent: '#f6ede4' },
  { id: 'hair_f_bun', slot: 'hair', subCat: '여성 인기', name: '초코 당고 올림머리', price: 70, desc: '자연스러운 옆머리와 동글동글 귀여운 번 헤어', accent: '#f3ede6' },
  { id: 'hair_f_orange_layer', slot: 'hair', subCat: '여성 인기', name: '코랄 오렌지 레이어드컷', price: 90, desc: '상큼한 살구빛 오렌지 중단발 레이어드 펌', accent: '#fff0e6' },
  { id: 'hair_pink_wave', slot: 'hair', subCat: '여성 인기', name: '딸기 핑크 웨이브', price: 100, desc: '풍성하고 사랑스러운 파스텔 핑크 웨이브', accent: '#fff0f6' },
  { id: 'hair_f_twintail', slot: 'hair', subCat: '여성 인기', name: '러블리 핑크 양갈래', price: 110, desc: '통통 튀는 매력이 돋보이는 파스텔 핑크 트윈테일', accent: '#fff0f6' },
  { id: 'hair_blonde_bob', slot: 'hair', subCat: '여성 인기', name: '허니 골드 태슬컷', price: 120, desc: '햇살처럼 반짝이는 밝은 금발 단발', accent: '#fff9db' },
  { id: 'hair_lavender_long', slot: 'hair', subCat: '여성 인기', name: '은하수 라벤더 롱', price: 180, desc: '어깨 아래로 길게 흐르는 신비로운 보라 롱헤어', accent: '#f3f0ff' },

  // [남성 인기]
  { id: 'hair_black_short', slot: 'hair', subCat: '남성 인기', name: '깔끔 블랙 숏컷', price: 0, desc: '시원하고 단정한 차콜 블랙 기본 숏컷', accent: '#e9ecef' },
  { id: 'hair_m_dandy', slot: 'hair', subCat: '남성 인기', name: '댄디 브라운 투블럭', price: 0, desc: '부드럽고 깔끔한 캠퍼스 훈남 정석 댄디컷', accent: '#f6ede4' },
  { id: 'hair_choco_comma', slot: 'hair', subCat: '남성 인기', name: '초코 쉼표 머리', price: 50, desc: '살짝 휘어진 앞머리가 매력적인 쉼표 헤어', accent: '#f3ede6' },
  { id: 'hair_m_gail', slot: 'hair', subCat: '남성 인기', name: '시크 블랙 가일컷', price: 70, desc: '한쪽 이마를 시원하게 드러낸 세련된 가일 스타일', accent: '#e9ecef' },
  { id: 'hair_m_garma', slot: 'hair', subCat: '남성 인기', name: '카라멜 6:4 가르마펌', price: 80, desc: '부드러운 볼륨감이 살아있는 웜브라운 가르마펌', accent: '#faf0e4' },
  { id: 'hair_m_leaf', slot: 'hair', subCat: '남성 인기', name: '내추럴 장발 리프컷', price: 90, desc: '분위기 있게 귀 뒤로 흐르는 세미 장발 리프컷', accent: '#f2ece6' },
  { id: 'hair_m_shadow', slot: 'hair', subCat: '남성 인기', name: '애쉬 그레이 쉐도우펌', price: 110, desc: '포근한 컬감과 트렌디한 애쉬 그레이 컬러', accent: '#eef0f4' },
  { id: 'hair_m_ivy', slot: 'hair', subCat: '남성 인기', name: '실버 아이비리그컷', price: 120, desc: '짧게 올린 앞머리가 쿨하고 세련된 실버 크롭컷', accent: '#f1f3f5' },
  { id: 'hair_m_wolf', slot: 'hair', subCat: '남성 인기', name: '와인 스트릿 울프컷', price: 130, desc: '뒷머리 레이어드 디테일이 힙한 버건디 울프컷', accent: '#fceef2' },
  { id: 'hair_mint_wolf', slot: 'hair', subCat: '남성 인기', name: '민트 시크 허쉬컷', price: 140, desc: '가볍게 레이어드된 중성적인 민트 허쉬·울프컷', accent: '#e6fcf5' },

  // ==================== 🧢 모자·헤드폰 (21종) ====================
  { id: 'hat_none', slot: 'hat', name: '모자 벗기', price: 0, desc: '머리 장식 없음', accent: '#f4f4f6', hatFitMode: 'none' },

  // [볼캡·헌팅캡]
  { id: 'hat_cap_black', slot: 'hat', subCat: '볼캡·헌팅캡', name: '미니멀 블랙 볼캡', price: 50, desc: '어떤 룩에도 시크하게 어울리는 무지 블랙 볼캡', accent: '#e9ecef', hatFitMode: 'cap_brim' },
  { id: 'hat_cap_green', slot: 'hat', subCat: '볼캡·헌팅캡', name: '빈티지 그린 볼캡', price: 65, desc: '크림색 P 자수가 들어간 워싱 포레스트 그린 볼캡', accent: '#e9f5ec', hatFitMode: 'cap_brim' },
  { id: 'hat_cap_navy', slot: 'hat', subCat: '볼캡·헌팅캡', name: '하트 코더 볼캡', price: 70, desc: '두상에 딱 맞게 눌러 쓰는 픽셀 하트 볼캡', accent: '#e7f5ff', hatFitMode: 'cap_brim' },
  { id: 'hat_newsboy_brown', slot: 'hat', subCat: '볼캡·헌팅캡', name: '브라운 코듀로이 헌팅캡', price: 85, desc: '클래식하고 따뜻한 골덴 소재 뉴스보이캡', accent: '#f7eee4', hatFitMode: 'cap_brim' },

  // [비니·버킷햇]
  { id: 'hat_short_beanie_charcoal', slot: 'hat', subCat: '비니·버킷햇', name: '스트릿 차콜 숏비니', price: 55, desc: '깔끔하게 딱 떨어지는 골지 차콜 와치캡 비니', accent: '#e9ecef', hatFitMode: 'cap_brim' },
  { id: 'hat_beanie', slot: 'hat', subCat: '비니·버킷햇', name: '포근 크림 방울비니', price: 60, desc: '머리를 따뜻하게 감싸는 크림 니트 방울비니', accent: '#fff9db', hatFitMode: 'cap_brim' },
  { id: 'hat_bucket_black', slot: 'hat', subCat: '비니·버킷햇', name: '스트릿 블랙 버킷햇', price: 75, desc: '푹 눌러쓰는 힙한 매트블랙 코튼 버킷햇', accent: '#e9ecef', hatFitMode: 'cap_brim' },
  { id: 'hat_crochet_ivory', slot: 'hat', subCat: '비니·버킷햇', name: '아이보리 크로쉐 버킷햇', price: 85, desc: '손뜨개 니트 짜임이 사랑스러운 벨 버킷햇', accent: '#fcf8ee', hatFitMode: 'cap_brim' },
  { id: 'hat_beret_black', slot: 'hat', subCat: '비니·버킷햇', name: '모던 블랙 베레모', price: 85, desc: '블라우스·코트에 세련되게 매치하는 블랙 울 베레모', accent: '#e9ecef', hatFitMode: 'cap_brim' },
  { id: 'hat_beret', slot: 'hat', subCat: '비니·버킷햇', name: '파스텔 화가 베레모', price: 90, desc: '디자이너 감성의 부드러운 코랄 핑크 베레모', accent: '#fff0f6', hatFitMode: 'cap_brim' },
  { id: 'hat_trooper_beige', slot: 'hat', subCat: '비니·버킷햇', name: '양털 귀달이 트루퍼햇', price: 120, desc: '귀까지 폭신하게 덮어주는 겨울 한파 필수 귀달이 모자', accent: '#faf2e4', hatFitMode: 'cap_brim' },

  // [핀·헤드폰·테마]
  { id: 'hat_sprout', slot: 'hat', subCat: '핀·헤드폰·테마', name: '새싹 머리핀', price: 30, desc: '정수리에 쏙 꽂히는 귀여운 초록 새싹', accent: '#ebfbee', hatFitMode: 'pin' },
  { id: 'hat_ribbon', slot: 'hat', subCat: '핀·헤드폰·테마', name: '체리 레드 왕리본', price: 50, desc: '머리 위에 포인트를 주는 사랑스러운 빨간 리본', accent: '#fff5f5', hatFitMode: 'pin' },
  { id: 'hat_pearl_headband', slot: 'hat', subCat: '핀·헤드폰·테마', name: '진주 벨벳 머리띠', price: 75, desc: '은은한 진주 장식이 박힌 도톰한 블랙 벨벳 헤어밴드', accent: '#f1f3f5', hatFitMode: 'pin' },
  { id: 'hat_frog_hood', slot: 'hat', subCat: '핀·헤드폰·테마', name: '말랑 개구리 후드', price: 110, desc: '턱 아래까지 쏙 감싸는 귀여운 개구리 우비 모자', accent: '#ebfbee', hatFitMode: 'full_hood' },
  { id: 'hat_silver_headphone', slot: 'hat', subCat: '핀·헤드폰·테마', name: '실버 노이즈캔슬링 헤드폰', price: 150, desc: '트렌디한 미니멀 메탈릭 실버 오버이어 헤드폰', accent: '#eef2f6', hatFitMode: 'ear_hug' },
  { id: 'hat_cat_headset', slot: 'hat', subCat: '핀·헤드폰·테마', name: '고양이 귀 헤드셋', price: 160, desc: '양쪽 귀에 착 밀착되는 크림·핑크 고양이 헤드셋', accent: '#fff0f6', hatFitMode: 'ear_hug' },
  { id: 'hat_wizard', slot: 'hat', subCat: '핀·헤드폰·테마', name: '별빛 마법사 모자', price: 200, desc: '이마 곡선을 따라 감기는 라벤더 별 마법모자', accent: '#f3f0ff', hatFitMode: 'cap_brim' },
  { id: 'hat_space_helmet', slot: 'hat', subCat: '핀·헤드폰·테마', name: '파스텔 우주 헬멧', price: 240, desc: '투명 실드 너머로 얼굴이 보이는 동글 우주 헬멧', accent: '#e3fafc', hatFitMode: 'full_hood' },
  { id: 'hat_crown', slot: 'hat', subCat: '핀·헤드폰·테마', name: '보석 미니 왕관', price: 450, desc: '머리 위에 비스듬히 안착되는 영롱한 황금 왕관', accent: '#fff9db', hatFitMode: 'pin' },

  // ==================== 👓 안경·목도리·얼굴장식 (12종) ====================
  { id: 'face_none', slot: 'face', name: '장식 없음', price: 0, desc: '얼굴·목 장식 없음', accent: '#f4f4f6' },

  // [안경·선글라스]
  { id: 'face_round_glasses', slot: 'face', subCat: '안경·선글라스', name: '동글이 코딩 안경', price: 50, desc: '콧대에 딱 걸치는 로즈골드 동글이 안경', accent: '#eef3f8' },
  { id: 'face_geek_silver', slot: 'face', subCat: '안경·선글라스', name: '긱시크 실버 안경', price: 65, desc: '요즘 가장 핫한 메탈릭 실버 오벌 테 안경', accent: '#f1f3f5' },
  { id: 'face_horn_glasses', slot: 'face', subCat: '안경·선글라스', name: '개발자 뿔테 안경', price: 70, desc: '지적인 느낌의 깔끔한 다크브라운 뿔테', accent: '#e9ecef' },
  { id: 'face_tint_amber', slot: 'face', subCat: '안경·선글라스', name: '앰버 틴트 선글라스', price: 95, desc: '은은하게 눈매가 비치는 힙한 브라운 틴트 선글라스', accent: '#fff4e6' },
  { id: 'face_sunglasses', slot: 'face', subCat: '안경·선글라스', name: '레트로 선글라스', price: 120, desc: '원트 통과 후 쓰는 쿨한 다크 선글라스', accent: '#f1f3f5' },
  { id: 'face_cyber_visor', slot: 'face', subCat: '안경·선글라스', name: '홀로그램 바이저', price: 200, desc: '민트·핑크 그라데이션이 빛나는 사이버 고글', accent: '#e6fcf5' },

  // [목도리·마스크·볼]
  { id: 'face_blush', slot: 'face', subCat: '목도리·마스크·볼', name: '복숭아 별 볼터치', price: 20, desc: '발그레한 복숭아 볼과 작은 별 스티커', accent: '#fff0f6' },
  { id: 'face_bandaid', slot: 'face', subCat: '목도리·마스크·볼', name: '열공 코 반창고', price: 30, desc: '콧잔등에 붙인 귀여운 말랑 반창고', accent: '#fff4e6' },
  { id: 'face_mask_black', slot: 'face', subCat: '목도리·마스크·볼', name: '시크 블랙 마스크', price: 40, desc: '스트릿 룩에 찰떡인 입체핏 매트블랙 패션 마스크', accent: '#e9ecef' },
  { id: 'face_muffler_red', slot: 'face', subCat: '목도리·마스크·볼', name: '체리레드 니트 목도리', price: 85, desc: '겨울 코디에 화사한 포인트가 되는 도톰한 빨간 목도리', accent: '#fff5f5' },
  { id: 'face_muffler_check', slot: 'face', subCat: '목도리·마스크·볼', name: '클래식 체크 머플러', price: 95, desc: '코트·니트 위에 포근하게 두르는 베이지 타탄체크 머플러', accent: '#f7efe2' },

  // ==================== 👜 가방·손소품 (14종) ====================
  { id: 'hand_none', slot: 'hand', name: '빈손', price: 0, desc: '가볍게 내린 기본 자세', accent: '#f4f4f6' },

  // [가방·백팩]
  { id: 'hand_ecobag_ivory', slot: 'hand', subCat: '가방·백팩', name: '레터링 아이보리 에코백', price: 60, desc: '가볍고 내추럴한 감성의 크림 캔버스 토트백', accent: '#fcf8ee' },
  { id: 'hand_backpack_charcoal', slot: 'hand', subCat: '가방·백팩', name: '캠퍼스 차콜 백팩', price: 80, desc: '개강룩·등교룩의 완성 깔끔한 차콜 데이팩', accent: '#e9ecef' },
  { id: 'hand_crossbag_black', slot: 'hand', subCat: '가방·백팩', name: '미니멀 블랙 크로스백', price: 95, desc: '어깨끈이 시크하게 가로지르는 블랙 레더 메신저백', accent: '#e9ecef' },
  { id: 'hand_ribbon_bag_silver', slot: 'hand', subCat: '가방·백팩', name: '실버 리본 셔링백', price: 110, desc: '리본 디테일과 은은한 광택이 트렌디한 실버 호보백', accent: '#eef2f6' },

  // [카페·캠퍼스·소품]
  { id: 'hand_coffee', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '아이스 아메리카노', price: 50, desc: '손으로 꼭 쥐고 마시는 시원한 아아', accent: '#f6ede4' },
  { id: 'hand_matcha_latte', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '딸기 말차 라떼', price: 60, desc: '달콤한 딸기우유와 진한 말차가 층진 힙한 카페 음료', accent: '#ebfbee' },
  { id: 'hand_bungeoppang', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '따끈 황금 붕어빵', price: 70, desc: '겨울 코딩 간식 1순위 노릇노릇 붕어빵', accent: '#fff4e6' },
  { id: 'hand_books', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '전공책 & 캠퍼스 노트', price: 75, desc: '열공 모드 과탑 감성의 두꺼운 전공서적과 노트', accent: '#e7f5ff' },
  { id: 'hand_camera_retro', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '레트로 필름 카메라', price: 110, desc: '목에 걸고 출사 나가는 빈티지 실버 필름 카메라', accent: '#f1f3f5' },
  { id: 'hand_laptop', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '파스텔 미니 노트북', price: 110, desc: '손 위에 착 얹고 코딩하는 라벤더 노트북', accent: '#f3f0ff' },
  { id: 'hand_keyboard', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '조약돌 기계식 키보드', price: 140, desc: '알록달록 키캡이 귀여운 커스텀 키보드', accent: '#e7f5ff' },
  { id: 'hand_wand', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '별빛 디버깅 마법봉', price: 200, desc: '손안에 꽉 쥐고 휘두르는 별 리본 요술봉', accent: '#fff0f6' },
  { id: 'hand_sword', slot: 'hand', subCat: '카페·캠퍼스·소품', name: '에메랄드 크리스탈 검', price: 350, desc: '어려운 알고리즘을 단번에 베는 영롱한 검', accent: '#e6fcf5' },

  // ==================== 😊 표정 (10종) ====================
  { id: 'expr_smile', slot: 'expr', name: '기본 미소', price: 0, desc: '초롱초롱한 눈망울과 따뜻한 미소', accent: '#fff9db' },
  { id: 'expr_happy', slot: 'expr', name: '활짝 웃음', price: 0, desc: '기분 좋게 입을 벌리고 활짝 웃는 얼굴', accent: '#fff4e6' },
  { id: 'expr_star', slot: 'expr', name: '초집중 별눈', price: 30, desc: '눈동자 속에 반짝이는 별이 뜬 열공 모드', accent: '#fff9db' },
  { id: 'expr_wink', slot: 'expr', name: '상큼 윙크', price: 40, desc: '한쪽 눈을 찡긋 감은 발랄한 윙크', accent: '#fff0f6' },
  { id: 'expr_sweat', slot: 'expr', name: '디버깅 식은땀', price: 45, desc: '예상치 못한 버그를 마주한 아찔한 웃음', accent: '#e7f5ff' },
  { id: 'expr_cat', slot: 'expr', name: '냥이 입 :3', price: 50, desc: '귀여운 고양이 입모양과 반짝이는 눈', accent: '#f8f0fc' },
  { id: 'expr_sleepy', slot: 'expr', name: '꾸벅 졸림', price: 60, desc: '밤샘 디버깅 후 나른하게 감긴 눈', accent: '#eef3f8' },
  { id: 'expr_smirk', slot: 'expr', name: '자신만만 씨익', price: 70, desc: '테스트 케이스 올패스를 예감한 여유로운 미소', accent: '#f4fce3' },
  { id: 'expr_cool', slot: 'expr', name: '시크 도도', price: 80, desc: '어려운 문제도 원트에 푸는 쿨한 눈빛', accent: '#e9ecef' },
  { id: 'expr_heart', slot: 'expr', name: '하트 뿅뿅', price: 120, desc: '핑크빛 하트 눈동자가 반짝이는 설렘 표정', accent: '#ffe3ec' },

  // ==================== 🖼️ 배경 (8종) ====================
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
    id: 'bg_fitting_room',
    slot: 'bg',
    name: '성수 편집샵 피팅룸',
    price: 40,
    desc: '모던하고 감각적인 웜그레이 편집샵 쇼룸 톤',
    accent: '#e9e6e1',
    bgStyle: 'linear-gradient(180deg, #f5f3ef 0%, #e5e0d8 76%, #d6cfc3 100%)',
  },
  {
    id: 'bg_photobooth',
    slot: 'bg',
    name: '시크 포토부스 스튜디오',
    price: 50,
    desc: '코디 색감이 또렷하게 살아나는 네컷사진 그레이 배경',
    accent: '#dee2e6',
    bgStyle: 'linear-gradient(180deg, #eef1f5 0%, #dce1e8 75%, #cfd6df 100%)',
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
    id: 'bg_sunset',
    slot: 'bg',
    name: '한강 노을 루프탑',
    price: 180,
    desc: '감성적인 피치·라벤더 노을빛 그라데이션',
    accent: '#ffd8cc',
    bgStyle: 'linear-gradient(180deg, #ffd6e0 0%, #ffe8cc 65%, #f8d5b8 100%)',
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
  base: 'base_female',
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

const ALL_EQUIPPED_SLOTS: WardrobeSlot[] = [
  'base',
  ...WARDROBE_SLOTS.map((s) => s.slot),
];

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

export function sanitizePublicEquipped(raw: unknown): EquippedWardrobe {
  const equipped: EquippedWardrobe = { ...DEFAULT_EQUIPPED };
  if (!raw || typeof raw !== 'object') return equipped;
  const obj = raw as Record<string, unknown>;

  if (obj.gender === 'male') equipped.base = 'base_male';

  const legacyOutfit = obj.outfit;
  if (typeof legacyOutfit === 'string' && LEGACY_ID_MAP[legacyOutfit]) {
    for (const mapped of LEGACY_ID_MAP[legacyOutfit]) {
      const item = ITEM_BY_ID.get(mapped);
      if (item) equipped[item.slot] = mapped;
    }
  }

  for (const slot of ALL_EQUIPPED_SLOTS) {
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

  if (obj.gender === 'male') equipped.base = 'base_male';

  const legacyOutfit = obj.outfit;
  if (typeof legacyOutfit === 'string' && LEGACY_ID_MAP[legacyOutfit]) {
    for (const mapped of LEGACY_ID_MAP[legacyOutfit]) {
      const item = ITEM_BY_ID.get(mapped);
      if (item && ownedSet.has(mapped)) equipped[item.slot] = mapped;
    }
  }
  for (const slot of ALL_EQUIPPED_SLOTS) {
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
