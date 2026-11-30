// 코드 음악 미션. Each one teaches a Python idea by what it sounds like.
//
// `check` gets the song the code played and the code itself, and returns why
// it isn't done yet (null = 성공). `solution` is a reference answer --
// scripts/verify-music.mjs runs every one through python3 and its check, and
// checks the starter doesn't already pass.
//
// Melodies are traditional / public domain (반짝반짝 작은 별, 환희의 송가).
import { drumPattern, melody } from '../lib/musicRuntime';
import type { DrumName, Song } from '../lib/musicRuntime';

export interface MusicMission {
  id: string;
  title: string;
  /** The Python idea it practises. */
  concept: string;
  goal: string;
  starter: string;
  hint: string;
  solution: string;
  /** null when done, otherwise what's missing. Absent = free play. */
  check?: (song: Song, code: string) => string | null;
}

const startsWith = <T,>(list: T[], prefix: T[]) => prefix.every((x, i) => list[i] === x);
const contains = <T,>(list: T[], seq: T[]) => list.some((_, i) => startsWith(list.slice(i), seq));
const uses = (code: string, word: string) => code.replace(/#.*$/gm, '').includes(word);

export const MUSIC_MISSIONS: MusicMission[] = [
  {
    id: 'first-sound',
    title: '첫 소리 내기',
    concept: '함수 호출',
    goal: 'note("도") 로 "도" 소리를 한 번 내 보세요.',
    starter: `from music import *

# note("음 이름") 을 부르면 소리가 나요.
# 아래 줄에 note("도") 를 써 보세요.
`,
    hint: '괄호 안에 따옴표로 "도"를 넣어요: note("도")',
    solution: `from music import *

note("도")
`,
    check: (song) => (melody(song).includes('도') ? null : '"도" 소리가 아직 없어요. note("도") 를 써 보세요.'),
  },
  {
    id: 'scale',
    title: '도레미파솔',
    concept: '리스트 + for 반복문',
    goal: '리스트에 담긴 음을 for 문으로 하나씩 연주해서 "도 레 미 파 솔"을 만들어 보세요.',
    starter: `from music import *

음들 = ["도", "레", "미", "파", "솔"]

for 음 in 음들:
    # 여기서 note 로 음을 연주하세요
    pass
`,
    hint: 'pass 대신 note(음) 을 쓰면, 반복할 때마다 리스트의 음이 하나씩 들어가요.',
    solution: `from music import *

음들 = ["도", "레", "미", "파", "솔"]

for 음 in 음들:
    note(음)
`,
    check: (song, code) => {
      if (!uses(code, 'for')) return 'for 문을 써서 연주해 보세요.';
      return contains(melody(song), ['도', '레', '미', '파', '솔']) ? null : '"도 레 미 파 솔" 순서로 들리지 않아요.';
    },
  },
  {
    id: 'beat',
    title: '쿵짝 쿵짝',
    concept: 'range 로 횟수만큼 반복',
    goal: 'range 를 써서 "쿵 짝"을 4번 반복하세요. (쿵 짝 쿵 짝 쿵 짝 쿵 짝)',
    starter: `from music import *

# drum("쿵") 은 킥 드럼, drum("짝") 은 스네어예요.
drum("쿵")
drum("짝")
# 이 두 줄을 for 와 range 로 4번 반복해 보세요.
`,
    hint: 'for i in range(4): 아래에 drum 두 줄을 들여쓰기해서 넣어요.',
    solution: `from music import *

for i in range(4):
    drum("쿵")
    drum("짝")
`,
    check: (song, code) => {
      if (!uses(code, 'range(')) return 'range 를 써서 반복해 보세요.';
      const want: DrumName[] = ['kick', 'snare', 'kick', 'snare', 'kick', 'snare', 'kick', 'snare'];
      return startsWith(drumPattern(song), want) ? null : '"쿵 짝"이 4번 이어지지 않아요.';
    },
  },
  {
    id: 'if-rhythm',
    title: '짝수엔 쿵, 홀수엔 치',
    concept: 'if 문과 % (나머지)',
    goal: 'range(8) 로 8번 반복하면서, i 가 짝수면 "쿵", 홀수면 "치"를 치세요. (쿵 치 쿵 치 …)',
    starter: `from music import *

for i in range(8):
    # i 를 2로 나눈 나머지가 0이면 짝수예요.
    pass
`,
    hint: 'if i % 2 == 0: 이면 drum("쿵"), else: 이면 drum("치")',
    solution: `from music import *

for i in range(8):
    if i % 2 == 0:
        drum("쿵")
    else:
        drum("치")
`,
    check: (song, code) => {
      if (!uses(code, 'if') || !uses(code, '%')) return 'if 와 % 를 써서 짝수·홀수를 나눠 보세요.';
      const want = Array.from({ length: 8 }, (_, i): DrumName => (i % 2 === 0 ? 'kick' : 'hihat'));
      return startsWith(drumPattern(song), want) ? null : '"쿵 치 쿵 치 쿵 치 쿵 치" 가 아니에요.';
    },
  },
  {
    id: 'twinkle',
    title: '반짝반짝 작은 별',
    concept: 'zip 으로 두 리스트 함께 돌기',
    goal: '음 리스트와 박자 리스트를 zip 으로 묶어 연주하세요. 마지막 "솔"은 2박이에요.',
    starter: `from music import *

음들 = ["도", "도", "솔", "솔", "라", "라", "솔"]
박자 = [1, 1, 1, 1, 1, 1, 2]

# zip(음들, 박자) 로 음과 박자를 한 쌍씩 꺼내 note(음, 박) 으로 연주하세요.
`,
    hint: 'for 음, 박 in zip(음들, 박자): 다음 줄에 note(음, 박)\n더 해 보기: 다음 줄 "파 파 미 미 레 레 도(2박)"도 이어 붙여 보세요.',
    solution: `from music import *

음들 = ["도", "도", "솔", "솔", "라", "라", "솔"]
박자 = [1, 1, 1, 1, 1, 1, 2]

for 음, 박 in zip(음들, 박자):
    note(음, 박)
`,
    check: (song, code) => {
      if (!uses(code, 'zip(')) return 'zip 으로 음과 박자를 함께 꺼내 보세요.';
      const notes = song.events.filter((e) => e.k === 'n' && e.t === 1).sort((a, b) => a.at - b.at);
      if (!startsWith(melody(song, 1), ['도', '도', '솔', '솔', '라', '라', '솔'])) return '"도 도 솔 솔 라 라 솔" 순서가 아니에요.';
      return notes[6]?.d === 2 ? null : '마지막 "솔"이 2박이 아니에요. 박자 리스트를 확인해 보세요.';
    },
  },
  {
    id: 'function',
    title: '나만의 비트 함수',
    concept: 'def 로 함수 만들기',
    goal: '"쿵 치 짝 치" 를 치는 함수 비트() 를 만들고, 4번 불러서 16번 울리게 하세요.',
    starter: `from music import *

def 비트():
    # 쿵 치 짝 치 를 여기에
    pass

# 비트() 를 4번 불러 보세요.
`,
    hint: '함수 안에 drum 네 줄을 넣고, 아래에서 for i in range(4): 비트()',
    solution: `from music import *

def 비트():
    drum("쿵")
    drum("치")
    drum("짝")
    drum("치")

for i in range(4):
    비트()
`,
    check: (song, code) => {
      if (!/def\s+[^\s(]+\s*\(/.test(code)) return 'def 로 함수를 만들어 보세요.';
      const bar: DrumName[] = ['kick', 'hihat', 'snare', 'hihat'];
      const want = [...bar, ...bar, ...bar, ...bar];
      return startsWith(drumPattern(song), want) ? null : '"쿵 치 짝 치" 가 4번 이어지지 않아요.';
    },
  },
  {
    id: 'band',
    title: '트랙으로 합주하기',
    concept: '여러 트랙 = 동시에 울리기',
    goal: '트랙 1의 멜로디에 맞춰, 트랙 2에 베이스나 드럼을 넣어 함께 울리게 하세요.',
    starter: `from music import *

tempo(110)

# 트랙 1: 환희의 송가 (베토벤)
track(1, "피아노")
for 음 in ["미", "미", "파", "솔", "솔", "파", "미", "레", "도", "도", "레", "미"]:
    note(음)
note("미", 1.5)
note("레", 0.5)
note("레", 2)

# 트랙 2: 여기에 반주를 넣어 보세요. 트랙마다 0박부터 따로 쌓여서 함께 울려요.
# track(2, "베이스")
# for 음 in ["도3", "솔2", "라2", "솔2"]:
#     note(음, 4)
`,
    hint: '주석(#)을 지우면 베이스가 들어가요. track(3) 으로 드럼도 넣어 보세요: for i in range(16): drum("쿵", 1)',
    solution: `from music import *

tempo(110)

track(1, "피아노")
for 음 in ["미", "미", "파", "솔", "솔", "파", "미", "레", "도", "도", "레", "미"]:
    note(음)
note("미", 1.5)
note("레", 0.5)
note("레", 2)

track(2, "베이스")
for 음 in ["도3", "솔2", "라2", "솔2"]:
    note(음, 4)

track(3)
for i in range(8):
    drum("쿵", 1)
    drum("치", 1)
`,
    check: (song) => {
      const tracks = new Set(song.events.filter((e) => e.at < 1).map((e) => e.t));
      if (!melody(song, 1).length) return '트랙 1의 멜로디가 없어요.';
      return tracks.size >= 2 ? null : '0박에서 함께 시작하는 트랙이 하나뿐이에요. track(2) 로 반주를 넣어 보세요.';
    },
  },
  {
    id: 'free',
    title: '자유 작곡',
    concept: '배운 것 모두',
    goal: '마음대로 곡을 만들어 보세요. 아래는 예시 곡이에요 — 바꿔 보면서 소리를 들어 보세요.',
    starter: `from music import *

tempo(128)

# 멜로디: 반짝반짝 작은 별
track(1, "삑삑")
노래 = [
    ("도 도 솔 솔 라 라", "솔"),
    ("파 파 미 미 레 레", "도"),
    ("솔 솔 파 파 미 미", "레"),
    ("솔 솔 파 파 미 미", "레"),
    ("도 도 솔 솔 라 라", "솔"),
    ("파 파 미 미 레 레", "도"),
]
for 앞, 끝 in 노래:
    for 음 in 앞.split():
        note(음 + "5")
    note(끝 + "5", 2)

# 베이스: 두 마디마다 코드 뿌리음
track(2, "베이스")
for 음 in ["도2", "파2", "도2", "솔2"] * 3:
    note(음, 4)

# 드럼: 쿵 치 짝 치
track(3)
def 마디():
    for d in ["쿵", "치", "짝", "치"]:
        drum(d, 1)
for i in range(12):
    마디()
`,
    hint: '악기: 피아노, 삑삑, 플루트, 베이스, 벨 · 드럼: 쿵 짝 치 탁 · chord(["도", "미", "솔"]) 로 화음도 낼 수 있어요.',
    solution: `from music import *

chord(["도", "미", "솔"], 2)
`,
  },
];
