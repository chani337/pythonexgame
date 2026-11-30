import { describe, expect, it } from 'vitest';
import { MUSIC_MISSIONS } from '../src/data/musicMissions';
import { drumPattern, melody, parseSong, pitchName, songLength, MUSIC_MARKER } from '../src/lib/musicRuntime';
import type { MusicEvent, Song } from '../src/lib/musicRuntime';

const n = (at: number, v: number, d = 1, t = 1): MusicEvent => ({ t, at, d, k: 'n', v, s: 'piano' });
const dr = (at: number, v: MusicEvent['v'], t = 1): MusicEvent => ({ t, at, d: 0.5, k: 'd', v, s: 'piano' });
const song = (events: MusicEvent[]): Song => ({ bpm: 120, events });
const mission = (id: string) => MUSIC_MISSIONS.find((m) => m.id === id)!;

describe('코드 음악', () => {
  it('출력에서 곡을 읽는다', () => {
    const s = parseSong(`안녕\n${MUSIC_MARKER}{"bpm": 90, "events": [{"t":1,"at":0,"d":2,"k":"n","v":60,"s":"piano"}]}\n`)!;
    expect(s.bpm).toBe(90);
    expect(songLength(s)).toBe(2);
    expect(parseSong('표시 없음')).toBeNull();
    expect(parseSong(`${MUSIC_MARKER}{망가짐`)).toBeNull();
  });

  it('음 이름', () => {
    expect(pitchName(60)).toBe('도4');
    expect(pitchName(61)).toBe('도#4');
    expect(pitchName(79)).toBe('솔5');
    expect(melody(song([n(1, 62), n(0, 60)]))).toEqual(['도', '레']);
    expect(drumPattern(song([dr(0.5, 'snare'), dr(0, 'kick')]))).toEqual(['kick', 'snare']);
  });

  it('미션 체크: 맞는 곡은 통과, 다른 곡은 이유를 말한다', () => {
    const scale = song([60, 62, 64, 65, 67].map((v, i) => n(i, v)));
    expect(mission('scale').check!(scale, 'for 음 in 음들: note(음)')).toBeNull();
    expect(mission('scale').check!(scale, 'note("도")')).toMatch(/for/);
    expect(mission('scale').check!(song([n(0, 60)]), 'for')).toMatch(/순서/);

    const beat = song(Array.from({ length: 8 }, (_, i) => dr(i / 2, i % 2 ? 'snare' : 'kick')));
    expect(mission('beat').check!(beat, 'for i in range(4):')).toBeNull();
    // A comment mentioning range doesn't count as using it.
    expect(mission('beat').check!(beat, '# range( 를 써 보세요')).toMatch(/range/);

    const twinkle = song([60, 60, 67, 67, 69, 69, 67].map((v, i) => n(i, v, i === 6 ? 2 : 1)));
    expect(mission('twinkle').check!(twinkle, 'zip(')).toBeNull();
    const short = song([60, 60, 67, 67, 69, 69, 67].map((v, i) => n(i, v)));
    expect(mission('twinkle').check!(short, 'zip(')).toMatch(/2박/);

    const bar = ['kick', 'hihat', 'snare', 'hihat'];
    const fn = song(Array.from({ length: 16 }, (_, i) => dr(i / 2, bar[i % 4] as MusicEvent['v'])));
    expect(mission('function').check!(fn, 'def 비트():')).toBeNull();

    expect(mission('band').check!(song([n(0, 64), n(0, 48, 4, 2)]), '')).toBeNull();
    expect(mission('band').check!(song([n(0, 64), n(8, 48, 4, 2)]), '')).toMatch(/트랙/);
  });

  it('미션 id 가 겹치지 않고, 자유 작곡만 체크가 없다', () => {
    const ids = MUSIC_MISSIONS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(MUSIC_MISSIONS.filter((m) => !m.check).map((m) => m.id)).toEqual(['free']);
  });
});
