// The SQL mystery "사라진 트리의 별" (problems mystery_1 .. mystery_5).
//
// Five days (2026-12-20 .. 12-24) of a coding academy building: who came in,
// whose phone joined which Wi-Fi, what the vending machines sold, and the
// guard's CCTV notes. ~14,000 rows, generated from a fixed seed so every run
// (and every student) sees exactly the same data -- the expected outputs in
// problems.ts were computed from it. Changing anything here, including the
// order of random calls, changes the data: re-run `npm run verify:sql`.
//
// The story rows are planted on top of the noise, and the noise is filtered
// around them so each chapter's answer stays unique:
//   1. lobby CCTV, 21:00-22:00 on the 24th: the star goes missing at 21:47
//   2. 3층 계단문 IN, 21:47:30-21:52:00: seven people
//   3. of those, hot chocolate bought 21:00-21:48: three
//   4. of those, 2층 자습실 Wi-Fi 21:30-21:50: the one with none lied
//   5. who came through the same door within a minute of them on all 5 days
import type { SqlDataset } from './sqlSeed';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAYS = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'];
const CLASSES = ['파이썬 A반', '파이썬 B반', 'SQL 반', '자바 반', '웹 A반', '웹 B반', 'C언어 반', '알고리즘 반'];
const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'];
const GIVEN = [
  '민준', '서연', '도윤', '하은', '시우', '지우', '주원', '서윤', '하준', '지민', '예준', '수아', '지호', '채원', '준서',
  '다은', '건우', '예린', '현우', '소율', '우진', '지아', '선우', '윤서', '연우', '하린', '유준', '수빈', '정우', '민서',
  '승현', '나은', '태윤', '가은', '은호', '유나', '시윤', '아린', '도현', '서현',
];
const ENTRY_DOORS = ['정문', '후문'];
const INNER_DOORS = ['2층 계단문', '3층 계단문'];
const APS = ['1층 로비', '2층 자습실', '3층 강의실', '3층 휴게실'];
const MACHINES = ['1층 자판기', '3층 자판기', '매점'];
const ITEMS: [string, number][] = [
  ['핫초코', 1500], ['아메리카노', 1800], ['유자차', 1500], ['생수', 800], ['이온음료', 1300],
  ['컵라면', 1500], ['초코바', 1200], ['삼각김밥', 1400], ['캔커피', 1300], ['젤리', 1000],
];
const CCTV_CAMERAS = ['로비', '정문', '후문', '2층 복도', '3층 복도', '3층 휴게실'];
const CCTV_FILLER = [
  '특이사항 없음', '학생 무리 통과', '청소 중', '택배 기사 방문', '강사 순찰', '학생 2명 대화 중',
  '자판기 앞 대기 줄', '조명 정상', '분실물(우산) 발견, 경비실 보관', '학생 1명 통화 중', '문 닫힘 확인',
];

type Row = (string | number | null)[];

const pad = (n: number) => String(n).padStart(2, '0');
// Seconds since midnight -> 'YYYY-MM-DD HH:MM:SS'
const at = (day: string, sec: number) =>
  `${day} ${pad(Math.floor(sec / 3600))}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`;
const hms = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s;

function build(): SqlDataset {
  const rand = mulberry32(20261224);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];

  // --- people ---------------------------------------------------------------
  const people: Row[] = [];
  const usedNames = new Set<string>();
  const newName = () => {
    for (;;) {
      const name = pick(SURNAMES) + pick(GIVEN);
      if (!usedNames.has(name)) {
        usedNames.add(name);
        return name;
      }
    }
  };
  for (let i = 0; i < 240; i++) people.push([i + 1, newName(), '학생', CLASSES[i % CLASSES.length]]);
  for (let i = 0; i < 12; i++) people.push([241 + i, newName(), '강사', CLASSES[i % CLASSES.length]]);
  for (let i = 0; i < 8; i++) people.push([253 + i, newName(), '직원', null]);

  // Story cast, by person_id. Picked from the middle of the student list so
  // nothing about the id gives them away.
  const CULPRIT = 117; // lied about the study room
  const ALIBI1 = 54;
  const ALIBI2 = 203;
  const ACCOMPLICE = 88;
  const DECOY3 = 161; // same door as the culprit on 3 days
  const DECOY2 = 29; // ... on 2 days
  const STAIR_ONLY = [12, 140, 176, 231]; // through the 3층 door, no hot chocolate in time
  const CAST = new Set([CULPRIT, ALIBI1, ALIBI2, ACCOMPLICE, DECOY3, DECOY2, ...STAIR_ONLY]);

  // --- noise: a day in the building for everyone who came -------------------
  type Log = { person: number; door: string; dir: string; day: string; sec: number; planted?: boolean };
  type Ping = { person: number; ap: string; day: string; sec: number };
  type Buy = { person: number; machine: string; item: string; price: number; day: string; sec: number };
  const logs: Log[] = [];
  const pings: Ping[] = [];
  const buys: Buy[] = [];

  for (const day of DAYS) {
    for (const [id] of people) {
      const person = id as number;
      if (!CAST.has(person) && rand() > 0.68) continue;
      const arrive = hms(int(13, 18), int(0, 59), int(0, 59));
      const leave = hms(int(20, 22), int(0, 59), int(0, 59));
      logs.push({ person, door: pick(ENTRY_DOORS), dir: 'IN', day, sec: arrive });
      const moves = int(1, 4);
      for (let k = 0; k < moves; k++) {
        logs.push({ person, door: pick(INNER_DOORS), dir: 'IN', day, sec: int(arrive + 60, leave - 60) });
      }
      logs.push({ person, door: pick(ENTRY_DOORS), dir: 'OUT', day, sec: leave });
      for (let s = arrive + int(300, 900); s < leave; s += int(1500, 2700)) {
        pings.push({ person, ap: pick(APS), day, sec: s });
      }
      const n = int(0, 2);
      for (let k = 0; k < n; k++) {
        const [item, price] = pick(ITEMS);
        buys.push({ person, machine: pick(MACHINES), item, price, day, sec: int(arrive + 60, leave - 60) });
      }
    }
  }

  // --- keep the noise out of the story's windows -----------------------------
  const D24 = '2026-12-24';
  const STAR_GONE = hms(21, 47, 30);
  const inWin = (day: string, sec: number, from: number, to: number) => day === D24 && sec >= from && sec <= to;
  const stairFrom = STAR_GONE;
  const stairTo = hms(21, 52, 0);
  const cocoaFrom = hms(21, 0, 0);
  const cocoaTo = hms(21, 48, 0);
  const SUSPECTS = [CULPRIT, ALIBI1, ALIBI2];

  const cleanLogs = logs.filter(
    (l) =>
      !(l.door === '3층 계단문' && l.dir === 'IN' && inWin(l.day, l.sec, stairFrom - 30, stairTo + 30)) &&
      // the cast's movements on the 24th evening are scripted below
      !(CAST.has(l.person) && inWin(l.day, l.sec, hms(21, 0, 0), hms(22, 0, 0))),
  );
  const cleanBuys = buys.filter(
    (b) =>
      !(b.item === '핫초코' && CAST.has(b.person) && inWin(b.day, b.sec, cocoaFrom - 60, cocoaTo + 60)),
  );
  const cleanPings = pings.filter(
    (p) => !(SUSPECTS.includes(p.person) && inWin(p.day, p.sec, hms(21, 0, 0), hms(22, 0, 0))),
  );

  // --- chapter 2-4: the evening of the 24th --------------------------------
  const stairTimes: [number, number][] = [
    [ALIBI1, hms(21, 48, 2)],
    [STAIR_ONLY[0], hms(21, 48, 40)],
    [CULPRIT, hms(21, 49, 15)],
    [STAIR_ONLY[1], hms(21, 49, 58)],
    [ALIBI2, hms(21, 50, 31)],
    [STAIR_ONLY[2], hms(21, 51, 5)],
    [STAIR_ONLY[3], hms(21, 51, 44)],
  ];
  for (const [person, sec] of stairTimes) cleanLogs.push({ person, door: '3층 계단문', dir: 'IN', day: D24, sec, planted: true });

  cleanBuys.push(
    { person: CULPRIT, machine: '1층 자판기', item: '핫초코', price: 1500, day: D24, sec: hms(21, 43, 9) },
    { person: ALIBI1, machine: '매점', item: '핫초코', price: 1500, day: D24, sec: hms(21, 12, 47) },
    { person: ALIBI2, machine: '3층 자판기', item: '핫초코', price: 1500, day: D24, sec: hms(21, 26, 30) },
    // too early: a trap for anyone who drops the time condition
    { person: STAIR_ONLY[1], machine: '1층 자판기', item: '핫초코', price: 1500, day: D24, sec: hms(20, 11, 3) },
    // right time, but never went upstairs
    { person: 200, machine: '1층 자판기', item: '핫초코', price: 1500, day: D24, sec: hms(21, 40, 51) },
  );

  cleanPings.push(
    { person: ALIBI1, ap: '2층 자습실', day: D24, sec: hms(21, 31, 20) },
    { person: ALIBI1, ap: '2층 자습실', day: D24, sec: hms(21, 39, 5) },
    { person: ALIBI1, ap: '2층 자습실', day: D24, sec: hms(21, 46, 40) },
    { person: ALIBI2, ap: '2층 자습실', day: D24, sec: hms(21, 35, 12) },
    { person: ALIBI2, ap: '2층 자습실', day: D24, sec: hms(21, 44, 58) },
    { person: CULPRIT, ap: '1층 로비', day: D24, sec: hms(21, 33, 41) },
    { person: CULPRIT, ap: '1층 로비', day: D24, sec: hms(21, 45, 2) },
    { person: CULPRIT, ap: '3층 휴게실', day: D24, sec: hms(21, 52, 30) },
  );

  // --- chapter 5: who always comes in right behind the culprit -------------
  // Nobody else may pass a door within 90 s of the culprit, then the
  // accomplice follows on all 5 days and the decoys on 3 and 2.
  const culpritLogs = cleanLogs.filter((l) => l.person === CULPRIT);
  // The chapter 2 stair rows stay: they put a few people right next to the
  // culprit on one day, which only makes chapter 5's "all 5 days" matter.
  const nearCulprit = (l: Log) =>
    l.person !== CULPRIT &&
    !l.planted &&
    culpritLogs.some((c) => c.day === l.day && c.door === l.door && Math.abs(c.sec - l.sec) <= 90);
  const finalLogs = cleanLogs.filter((l) => !nearCulprit(l));
  // [person, days followed, of those also followed out on the way home].
  // The decoy's 6 passes beat the accomplice's 5 days if someone counts rows
  // instead of distinct days.
  const followers: [number, number, number][] = [
    [ACCOMPLICE, 5, 2],
    [DECOY3, 3, 3],
    [DECOY2, 2, 0],
  ];
  for (const [person, days, twice] of followers) {
    for (let k = 0; k < days; k++) {
      const day = DAYS[k];
      const mine = culpritLogs.filter((l) => l.day === day).sort((a, b) => a.sec - b.sec);
      const first = mine[0];
      finalLogs.push({ person, door: first.door, dir: first.dir, day, sec: first.sec + int(8, 50) });
      if (k < twice) {
        const last = mine[mine.length - 1];
        finalLogs.push({ person, door: last.door, dir: last.dir, day, sec: last.sec + int(8, 50) });
      }
    }
  }

  // --- CCTV ----------------------------------------------------------------
  const cctv: { camera: string; day: string; sec: number; note: string }[] = [];
  for (const day of DAYS) {
    for (const camera of CCTV_CAMERAS) {
      for (let s = hms(13, int(0, 20)); s < hms(23, 0); s += int(1800, 3600)) {
        if (camera === '로비' && inWin(day, s, hms(20, 59, 0), hms(22, 1, 0))) continue;
        cctv.push({ camera, day, sec: s, note: pick(CCTV_FILLER) });
      }
    }
  }
  cctv.push(
    { camera: '로비', day: D24, sec: hms(21, 8, 0), note: '트리 앞 단체 사진 촬영 (별 있음)' },
    { camera: '로비', day: D24, sec: hms(21, 36, 30), note: '자판기 앞 학생 3명, 특이사항 없음' },
    { camera: '로비', day: D24, sec: hms(21, 47, 12), note: '로비 조명이 약 3초간 꺼졌다 켜짐' },
    { camera: '로비', day: D24, sec: hms(21, 47, 30), note: '트리 꼭대기 별이 보이지 않음' },
    { camera: '로비', day: D24, sec: hms(21, 48, 5), note: '회색 후드를 쓴 사람이 종이컵을 들고 계단 쪽으로 이동. 3층으로 올라간 것으로 보임' },
    { camera: '로비', day: D24, sec: hms(21, 58, 40), note: '경비원이 별 분실 확인, 사건 접수' },
    // other cameras that night, so a query without the camera filter is noisy
    { camera: '2층 복도', day: D24, sec: hms(21, 30, 15), note: '자습실 이용 학생 다수' },
    { camera: '3층 휴게실', day: D24, sec: hms(21, 53, 10), note: '작은 트리 장식 쪽에서 누군가 무언가를 만지작거림 (화면 흐림)' },
  );

  // --- to rows, in time order ---------------------------------------------------
  const byTime = <T extends { day: string; sec: number }>(a: T, b: T) => a.day.localeCompare(b.day) || a.sec - b.sec;
  finalLogs.sort(byTime);
  cleanPings.sort(byTime);
  cleanBuys.sort(byTime);
  cctv.sort(byTime);

  return {
    id: 'mystery',
    tables: [
      {
        name: 'people',
        columns: ['person_id INT PRIMARY KEY', 'name TEXT', 'role TEXT', 'class_name TEXT'],
        rows: people,
      },
      {
        name: 'door_logs',
        columns: ['log_id INT PRIMARY KEY', 'person_id INT', 'door TEXT', 'direction TEXT', 'logged_at TEXT'],
        rows: finalLogs.map((l, i) => [i + 1, l.person, l.door, l.dir, at(l.day, l.sec)]),
      },
      {
        name: 'wifi_logs',
        columns: ['wifi_id INT PRIMARY KEY', 'person_id INT', 'ap TEXT', 'connected_at TEXT'],
        rows: cleanPings.map((p, i) => [i + 1, p.person, p.ap, at(p.day, p.sec)]),
      },
      {
        name: 'purchases',
        columns: ['receipt_id INT PRIMARY KEY', 'person_id INT', 'machine TEXT', 'item TEXT', 'price INT', 'paid_at TEXT'],
        rows: cleanBuys.map((b, i) => [i + 1, b.person, b.machine, b.item, b.price, at(b.day, b.sec)]),
      },
      {
        name: 'cctv_notes',
        columns: ['note_id INT PRIMARY KEY', 'camera TEXT', 'noted_at TEXT', 'note TEXT'],
        rows: cctv.map((c, i) => [i + 1, c.camera, at(c.day, c.sec), c.note]),
      },
    ],
  };
}

let cached: SqlDataset | null = null;

/** Built on first use: ~14k rows the main bundle shouldn't pay for at startup. */
export function mysteryDataset(): SqlDataset {
  if (!cached) cached = build();
  return cached;
}
