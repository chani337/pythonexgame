// Plays a Song (see musicRuntime) with the Web Audio API. Every sound is
// synthesized -- no samples to download -- and the whole song is scheduled up
// front, so timing doesn't depend on the main thread keeping up.
import type { DrumName, MusicEvent, Song, SoundName } from './musicRuntime';
import { songLength } from './musicRuntime';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  return ctx;
}

function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function playNote(ac: AudioContext, out: AudioNode, sound: SoundName, midi: number, when: number, seconds: number) {
  const env = ac.createGain();
  env.connect(out);
  const f = freq(midi);
  const oscs: OscillatorNode[] = [];
  const osc = (type: OscillatorType, mult = 1, level = 1) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    if (level === 1) o.connect(env);
    else {
      const g = ac.createGain();
      g.gain.value = level;
      o.connect(g).connect(env);
    }
    oscs.push(o);
    return o;
  };
  let end = when + seconds;
  const g = env.gain;
  switch (sound) {
    case 'chip': {
      osc('square');
      g.setValueAtTime(0.0001, when);
      g.linearRampToValueAtTime(0.09, when + 0.005);
      g.setValueAtTime(0.09, Math.max(when + 0.006, end - 0.03));
      g.linearRampToValueAtTime(0.0001, end);
      break;
    }
    case 'flute': {
      const o = osc('sine');
      osc('sine', 2, 0.12);
      const lfo = ac.createOscillator();
      const depth = ac.createGain();
      lfo.frequency.value = 5;
      depth.gain.value = f * 0.006;
      lfo.connect(depth).connect(o.frequency);
      lfo.start(when);
      lfo.stop(end + 0.15);
      g.setValueAtTime(0.0001, when);
      g.linearRampToValueAtTime(0.2, when + 0.06);
      g.setValueAtTime(0.2, Math.max(when + 0.07, end - 0.05));
      g.linearRampToValueAtTime(0.0001, end + 0.12);
      end += 0.12;
      break;
    }
    case 'bass': {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      env.disconnect();
      env.connect(filter).connect(out);
      osc('sawtooth');
      osc('sine', 0.5, 0.6);
      g.setValueAtTime(0.0001, when);
      g.linearRampToValueAtTime(0.22, when + 0.01);
      g.setTargetAtTime(0.12, when + 0.02, 0.1);
      g.setValueAtTime(0.12, Math.max(when + 0.03, end - 0.04));
      g.linearRampToValueAtTime(0.0001, end);
      break;
    }
    case 'bell': {
      osc('sine');
      osc('sine', 2.76, 0.35);
      osc('sine', 5.4, 0.12);
      end = when + Math.max(seconds, 1.2);
      g.setValueAtTime(0.0001, when);
      g.linearRampToValueAtTime(0.22, when + 0.003);
      g.exponentialRampToValueAtTime(0.0001, end);
      break;
    }
    default: {
      // piano-ish: bright attack, natural decay, cut at the note's end.
      osc('triangle');
      osc('sine', 2, 0.25);
      g.setValueAtTime(0.0001, when);
      g.linearRampToValueAtTime(0.28, when + 0.004);
      g.exponentialRampToValueAtTime(0.09, when + Math.min(0.3, Math.max(0.01, seconds * 0.6)));
      g.exponentialRampToValueAtTime(0.0001, when + seconds + 0.18);
      end = when + seconds + 0.18;
    }
  }
  for (const o of oscs) {
    o.start(when);
    o.stop(end + 0.02);
  }
}

function playDrum(ac: AudioContext, out: AudioNode, name: DrumName, when: number) {
  const env = ac.createGain();
  env.connect(out);
  const g = env.gain;
  const noiseSrc = (filterType: BiquadFilterType, hz: number) => {
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = hz;
    src.connect(filter).connect(env);
    return src;
  };
  if (name === 'kick') {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(150, when);
    o.frequency.exponentialRampToValueAtTime(42, when + 0.14);
    o.connect(env);
    g.setValueAtTime(0.9, when);
    g.exponentialRampToValueAtTime(0.0001, when + 0.32);
    o.start(when);
    o.stop(when + 0.34);
  } else if (name === 'snare') {
    const src = noiseSrc('bandpass', 1800);
    const tone = ac.createOscillator();
    const toneGain = ac.createGain();
    tone.frequency.value = 190;
    toneGain.gain.setValueAtTime(0.35, when);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.1);
    tone.connect(toneGain).connect(out);
    g.setValueAtTime(0.55, when);
    g.exponentialRampToValueAtTime(0.0001, when + 0.18);
    src.start(when);
    src.stop(when + 0.2);
    tone.start(when);
    tone.stop(when + 0.12);
  } else if (name === 'hihat') {
    const src = noiseSrc('highpass', 7000);
    g.setValueAtTime(0.28, when);
    g.exponentialRampToValueAtTime(0.0001, when + 0.05);
    src.start(when);
    src.stop(when + 0.06);
  } else {
    // clap: three quick bursts then a tail
    const src = noiseSrc('bandpass', 1200);
    g.setValueAtTime(0.0001, when);
    for (const dt of [0, 0.012, 0.024]) {
      g.setValueAtTime(0.5, when + dt);
      g.exponentialRampToValueAtTime(0.05, when + dt + 0.01);
    }
    g.setValueAtTime(0.4, when + 0.036);
    g.exponentialRampToValueAtTime(0.0001, when + 0.2);
    src.start(when);
    src.stop(when + 0.22);
  }
}

export interface Playback {
  /** AudioContext time the song's beat 0 is at. */
  startAt: number;
  secondsPerBeat: number;
  lengthBeats: number;
  /** Current position in beats (may run past the end). */
  beatNow(): number;
  stop(): void;
}

/** Schedules the whole song now and returns a handle for the playhead and stopping it. */
export function playSong(song: Song, onEnd?: () => void): Playback {
  const ac = audio();
  void ac.resume();
  const master = ac.createGain();
  const comp = ac.createDynamicsCompressor();
  master.gain.value = 0.8;
  master.connect(comp).connect(ac.destination);

  const spb = 60 / song.bpm;
  const startAt = ac.currentTime + 0.12;
  for (const e of song.events as MusicEvent[]) {
    const when = startAt + e.at * spb;
    if (e.k === 'd') playDrum(ac, master, e.v as DrumName, when);
    else playNote(ac, master, e.s, e.v as number, when, Math.max(0.05, e.d * spb * 0.95));
  }
  const lengthBeats = songLength(song);
  let stopped = false;
  const endTimer = window.setTimeout(() => {
    if (!stopped) onEnd?.();
  }, (lengthBeats * spb + 0.6) * 1000);

  return {
    startAt,
    secondsPerBeat: spb,
    lengthBeats,
    beatNow: () => (ac.currentTime - startAt) / spb,
    stop() {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(endTimer);
      const t = ac.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.05);
      window.setTimeout(() => master.disconnect(), 120);
    },
  };
}
