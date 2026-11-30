// 코드 음악: the `music` Python module students import, and the bridge that
// reads what their code played.
//
// Their code runs in the same Pyodide as everything else (App's runCode).
// MUSIC_BEFORE_RUN installs the module (once) and clears the last song;
// MUSIC_AFTER_RUN prints the song as one JSON line after a marker, which
// parseSong picks out of stdout. Nothing plays in Python -- it only records
// (track, beat, length, pitch/drum), and musicPlayer turns that into sound.
//
//   from music import *
//   tempo(120)
//   note("도")            # 1박
//   note("솔5", 2)        # 5옥타브 솔, 2박
//   rest(1)
//   chord(["도", "미", "솔"])
//   drum("쿵")            # 쿵 짝 치 탁 (kick snare hihat clap), 기본 0.5박
//   track(2, "베이스")    # 다른 트랙: 처음(0박)부터 따로 쌓여서 함께 울려요
//   instrument("벨")

export const MUSIC_MARKER = '###MUSIC###';

export const MUSIC_MODULE_SOURCE = String.raw`
import re as _re

_SOLFEGE = {"도": 0, "레": 2, "미": 4, "파": 5, "솔": 7, "라": 9, "시": 11}
_LETTERS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
_SOUNDS = {
    "피아노": "piano", "piano": "piano",
    "삑삑": "chip", "chip": "chip", "게임기": "chip",
    "플루트": "flute", "flute": "flute",
    "베이스": "bass", "bass": "bass",
    "벨": "bell", "bell": "bell", "실로폰": "bell",
}
_DRUMS = {
    "쿵": "kick", "kick": "kick",
    "짝": "snare", "snare": "snare",
    "치": "hihat", "hihat": "hihat",
    "탁": "clap", "clap": "clap",
}
_MAX_EVENTS = 4000
_MAX_BEATS = 2000
_PITCH_RE = _re.compile(r"(도|레|미|파|솔|라|시|[A-Ga-g])([#♯b♭]?)(-?\d)?")

_state = {}


def _reset():
    _state.clear()
    _state.update({"bpm": 120, "track": 1, "pos": {}, "sound": {}, "events": []})


_reset()


def _beats(beats, what):
    if isinstance(beats, bool) or not isinstance(beats, (int, float)):
        raise TypeError(f"{what}의 박자는 숫자로 써 주세요. 예: 1, 0.5, 2 (지금: {beats!r})")
    if beats <= 0 or beats > 16:
        raise ValueError(f"{what}의 박자는 0보다 크고 16 이하여야 해요. (지금: {beats})")
    return float(beats)


def _pitch(p):
    if isinstance(p, int) and not isinstance(p, bool):
        if 21 <= p <= 108:
            return p
        raise ValueError(f"음 번호는 21~108 사이여야 해요. (지금: {p})")
    if isinstance(p, str):
        m = _PITCH_RE.fullmatch(p.strip())
        if m:
            name, acc, octave = m.groups()
            base = _SOLFEGE[name] if name in _SOLFEGE else _LETTERS[name.upper()]
            base += 1 if acc in ("#", "♯") else -1 if acc in ("b", "♭") else 0
            midi = 12 * ((int(octave) if octave else 4) + 1) + base
            if 21 <= midi <= 108:
                return midi
            raise ValueError(f"{p!r} 는 너무 높거나 낮아요. 옥타브는 1~7 사이로 써 주세요.")
    raise ValueError(f"{p!r} 는 음 이름이 아니에요. 예: '도', '레#', '솔5', 'C4'")


def _add(kind, value, beats):
    t = _state["track"]
    if len(_state["events"]) >= _MAX_EVENTS:
        raise RuntimeError(f"음이 너무 많아요. 한 곡에 {_MAX_EVENTS}개까지만 넣을 수 있어요. (무한 반복은 아닌지 확인해 보세요)")
    _state["events"].append({
        "t": t,
        "at": _state["pos"].get(t, 0.0),
        "d": beats,
        "k": kind,
        "v": value,
        "s": _state["sound"].get(t, "piano"),
    })


def _advance(beats):
    t = _state["track"]
    pos = _state["pos"].get(t, 0.0) + beats
    if pos > _MAX_BEATS:
        raise RuntimeError(f"곡이 너무 길어요. 한 트랙은 {_MAX_BEATS}박까지예요. (무한 반복은 아닌지 확인해 보세요)")
    _state["pos"][t] = pos


def tempo(bpm):
    """빠르기: 1분에 몇 박인지 (40~240)."""
    if isinstance(bpm, bool) or not isinstance(bpm, (int, float)) or not 40 <= bpm <= 240:
        raise ValueError(f"tempo는 40~240 사이 숫자로 써 주세요. (지금: {bpm!r})")
    _state["bpm"] = float(bpm)


def note(pitch, beats=1):
    """음 하나를 beats박 동안 연주해요. 예: note("도"), note("솔5", 2)"""
    b = _beats(beats, "note")
    _add("n", _pitch(pitch), b)
    _advance(b)


def rest(beats=1):
    """beats박 동안 쉬어요."""
    _advance(_beats(beats, "rest"))


def chord(pitches, beats=1):
    """여러 음을 동시에. 예: chord(["도", "미", "솔"])"""
    if isinstance(pitches, str) or not hasattr(pitches, "__iter__"):
        raise TypeError('chord에는 음 리스트를 넣어 주세요. 예: chord(["도", "미", "솔"])')
    b = _beats(beats, "chord")
    for p in pitches:
        _add("n", _pitch(p), b)
    _advance(b)


def drum(name, beats=0.5):
    """드럼 한 번. "쿵"(킥) "짝"(스네어) "치"(하이햇) "탁"(박수). 기본 0.5박."""
    key = name.strip().lower() if isinstance(name, str) else name
    if key not in _DRUMS:
        raise ValueError(f"{name!r} 는 드럼 이름이 아니에요. '쿵', '짝', '치', '탁' 중에서 골라 주세요.")
    b = _beats(beats, "drum")
    _add("d", _DRUMS[key], b)
    _advance(b)


def instrument(name):
    """지금 트랙의 악기: 피아노, 삑삑, 플루트, 베이스, 벨"""
    key = name.strip().lower() if isinstance(name, str) else name
    if key not in _SOUNDS:
        raise ValueError(f"{name!r} 는 악기 이름이 아니에요. 피아노, 삑삑, 플루트, 베이스, 벨 중에서 골라 주세요.")
    _state["sound"][_state["track"]] = _SOUNDS[key]


def track(n, sound=None):
    """트랙 바꾸기 (1~8). 트랙마다 0박부터 따로 쌓여서, 동시에 울려요."""
    if isinstance(n, bool) or not isinstance(n, int) or not 1 <= n <= 8:
        raise ValueError(f"track 번호는 1~8 사이 정수예요. (지금: {n!r})")
    _state["track"] = n
    if sound is not None:
        instrument(sound)


__all__ = ["tempo", "note", "rest", "chord", "drum", "instrument", "track"]
`;

// Installs `music` into sys.modules (first time) and starts a fresh song.
export const MUSIC_BEFORE_RUN = `
import sys as _sys
if 'music' not in _sys.modules:
    import types as _types
    _m = _types.ModuleType('music')
    exec(${JSON.stringify(MUSIC_MODULE_SOURCE)}, _m.__dict__)
    _sys.modules['music'] = _m
    del _m, _types
_sys.modules['music']._reset()
`;

export const MUSIC_AFTER_RUN = `
import sys as _sys, json as _json
_s = _sys.modules['music']._state
print(${JSON.stringify(MUSIC_MARKER)} + _json.dumps({"bpm": _s["bpm"], "events": _s["events"]}, ensure_ascii=False))
del _s
`;

export type DrumName = 'kick' | 'snare' | 'hihat' | 'clap';
export type SoundName = 'piano' | 'chip' | 'flute' | 'bass' | 'bell';

export interface MusicEvent {
  /** Track number, 1–8. */
  t: number;
  /** Start, in beats from the beginning. */
  at: number;
  /** Length in beats. */
  d: number;
  k: 'n' | 'd';
  /** MIDI note number for 'n', drum name for 'd'. */
  v: number | DrumName;
  s: SoundName;
}

export interface Song {
  bpm: number;
  events: MusicEvent[];
}

export const EMPTY_SONG: Song = { bpm: 120, events: [] };

/** The song from the after-run output, or null if the marker isn't there. */
export function parseSong(stdout: string): Song | null {
  const i = stdout.lastIndexOf(MUSIC_MARKER);
  if (i < 0) return null;
  const line = stdout.slice(i + MUSIC_MARKER.length).split('\n')[0];
  try {
    const raw = JSON.parse(line) as Song;
    if (typeof raw.bpm !== 'number' || !Array.isArray(raw.events)) return null;
    return raw;
  } catch {
    return null;
  }
}

/** Beats until the last sound ends. */
export function songLength(song: Song): number {
  return song.events.reduce((m, e) => Math.max(m, e.at + e.d), 0);
}

const NAMES = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];

/** 60 → "도4" */
export function pitchName(midi: number): string {
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Notes of one track (or all), in time order, as names without octave: ["도", "레", ...]. */
export function melody(song: Song, track?: number): string[] {
  return song.events
    .filter((e) => e.k === 'n' && (track === undefined || e.t === track))
    .sort((a, b) => a.at - b.at || a.t - b.t)
    .map((e) => NAMES[(e.v as number) % 12]);
}

/** Drum hits in time order: ["kick", "snare", ...]. */
export function drumPattern(song: Song, track?: number): DrumName[] {
  return song.events
    .filter((e) => e.k === 'd' && (track === undefined || e.t === track))
    .sort((a, b) => a.at - b.at || a.t - b.t)
    .map((e) => e.v as DrumName);
}
