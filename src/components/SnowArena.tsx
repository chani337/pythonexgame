import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { ArrowLeft, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ArenaScene } from '../lib/arenaScene';
import { gameLockedUntil } from '../utils/snowballGame';
import { MUTE_KEY, readMuted, Sfx } from '../utils/snowballSfx';
import type { SoundName } from '../utils/snowballSfx';
import { BOT_LEVELS, botControl, newBrain } from '../utils/snowArenaBot';
import type { Brain, BotLevel } from '../utils/snowArenaBot';
import {
  ballHits,
  channelName,
  damageFor,
  HALF,
  isRoomCode,
  MAG,
  makeMap,
  makeRoomCode,
  MAX_HP,
  MAX_PLAYERS,
  newFighter,
  nextShrinkIn,
  outsideZone,
  PLAYER_COLORS,
  relativeMove,
  startReload,
  STATE_HZ,
  stepBall,
  stepFighter,
  throwBall,
  throwWithVelocity,
  ZONE_DPS,
  zoneRadius,
} from '../utils/snowArena';
import type { ArenaMap, ArenaMsg, Ball, Fighter } from '../utils/snowArena';

// 눈싸움 배틀: a third-person 3D snowball battle royale. Up to six people in
// a room (Supabase Realtime, a four-digit code, nothing stored), or alone
// against AI. Each screen runs its own character and judges the snowballs
// that reach it; the map and the storm come from a shared seed, so every
// screen agrees on walls without being told. ArenaScene only draws.

type Phase = 'lobby' | 'room' | 'joining' | 'connecting' | 'countdown' | 'playing' | 'dead' | 'over' | 'locked';

interface Person {
  id: string;
  name: string;
  host: boolean;
  at: number;
}

interface World {
  map: ArenaMap;
  fighters: Fighter[];
  balls: Ball[];
  t: number;
  countdown: number;
  deaths: { id: string; by: string }[];
  remote: Record<string, { x: number; y: number; z: number; yaw: number; c: boolean }>;
  brains: Record<string, Brain>;
  hitFlash: Record<string, number>;
  hurt: number;
  hitMarker: number;
  sentIn: number;
  zoneHurtIn: number;
  sounds: SoundName[];
  feed: { text: string; at: number }[];
  seq: number;
}

function newWorld(seed: number, order: { id: string; name: string }[]): World {
  const map = makeMap(seed);
  return {
    map,
    fighters: order.map((p, i) => newFighter(p.id, p.name, PLAYER_COLORS[i % PLAYER_COLORS.length], map.spawns[i % map.spawns.length])),
    balls: [],
    t: 0,
    countdown: 3,
    deaths: [],
    remote: {},
    brains: {},
    hitFlash: {},
    hurt: 0,
    hitMarker: 0,
    sentIn: 0,
    zoneHurtIn: 0,
    sounds: [],
    feed: [],
    seq: 0,
  };
}

interface Hud {
  hp: number;
  ammo: number;
  reload: number;
  alive: number;
  kills: number;
  zoneText: string;
  outside: boolean;
  feed: string[];
  hurt: number;
  hitMarker: boolean;
}

const EMPTY_HUD: Hud = { hp: MAX_HP, ammo: MAG, reload: 0, alive: 0, kills: 0, zoneText: '', outside: false, feed: [], hurt: 0, hitMarker: false };
const SENS = 0.0024;
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

interface SnowArenaProps {
  onBack: () => void;
  onClose: () => void;
}

export default function SnowArena({ onBack, onClose }: SnowArenaProps) {
  const { user, profile } = useAuth();
  const myName = (profile?.display_name || (user ? user.email?.split('@')[0] ?? '나' : '손님')).slice(0, 10);
  const myId = useRef(Math.random().toString(36).slice(2, 10)).current;

  const [phase, setPhaseState] = useState<Phase>(() => (gameLockedUntil() ? 'locked' : 'lobby'));
  const phaseRef = useRef<Phase>(phase);
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [lockedUntil, setLockedUntil] = useState<string | null>(() => gameLockedUntil());
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const peopleRef = useRef<Person[]>([]);
  const [botCount, setBotCount] = useState(3);
  const [botLevel, setBotLevel] = useState<BotLevel>('normal');
  const soloRef = useRef(false);
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);
  const [result, setResult] = useState<{ rank: number; total: number; kills: number; winner: string; board: { name: string; kills: number; place: number; me: boolean }[] } | null>(null);
  const [locked, setLocked] = useState(false); // pointer lock
  const [muted, setMuted] = useState(readMuted);
  const mutedRef = useRef(muted);
  const [webglError, setWebglError] = useState(false);
  const touch = useRef(typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches).current;

  const worldRef = useRef<World | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ArenaScene | null>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const sfxRef = useRef<Sfx | null>(null);
  if (!sfxRef.current) sfxRef.current = new Sfx();
  const cam = useRef({ yaw: 0, pitch: -0.08 });
  const keys = useRef({ w: false, a: false, s: false, d: false, sprint: false, jump: false });
  const crouch = useRef(false);
  const aiming = useRef(false);
  const stick = useRef({ x: 0, y: 0 }); // touch joystick, -1..1

  const isHost = () => {
    const ps = peopleRef.current;
    const host = ps.find((p) => p.host) ?? [...ps].sort((a, b) => a.at - b.at)[0];
    return host?.id === myId;
  };

  const send = useCallback((m: ArenaMsg) => {
    if (!soloRef.current) void channelRef.current?.send({ type: 'broadcast', event: 'm', payload: m });
  }, []);

  const leaveChannel = useCallback(() => {
    const ch = channelRef.current;
    if (!ch) return;
    void ch.send({ type: 'broadcast', event: 'm', payload: { t: 'bye', id: myId } satisfies ArenaMsg });
    void supabase.removeChannel(ch);
    channelRef.current = null;
  }, [myId]);

  useEffect(() => () => {
    leaveChannel();
    sfxRef.current?.close();
    if (document.pointerLockElement) document.exitPointerLock();
  }, [leaveChannel]);

  // ---- match flow -------------------------------------------------------------------

  const begin = useCallback((seed: number, order: { id: string; name: string }[]) => {
    const w = newWorld(seed, order);
    const me = w.fighters.find((f) => f.id === myId);
    if (!me) {
      // Not in this round (joined late): wait for the next.
      worldRef.current = null;
      setError('지금 판이 끝나면 다음 판에 함께해요.');
      return;
    }
    cam.current = { yaw: me.yaw, pitch: -0.08 };
    crouch.current = false;
    sceneRef.current?.setMap(w.map);
    worldRef.current = w;
    setResult(null);
    setError('');
    setPhase('countdown');
  }, [myId]);

  const finishMatch = useCallback(() => {
    const w = worldRef.current;
    if (!w || phaseRef.current === 'over') return;
    // Placement: the survivor first, then the dead from last to first.
    const deadOrder = w.deaths.map((d) => d.id);
    const survivors = w.fighters.filter((f) => !deadOrder.includes(f.id)).sort((a, b) => b.hp - a.hp);
    const ranking = [...survivors.map((f) => f.id), ...[...deadOrder].reverse()];
    const board = ranking.map((id, i) => {
      const f = w.fighters.find((x) => x.id === id)!;
      return { name: f.name, kills: f.kills, place: i + 1, me: id === myId };
    });
    const mine = board.find((b) => b.me);
    setResult({ rank: mine?.place ?? board.length, total: board.length, kills: mine?.kills ?? 0, winner: board[0]?.name ?? '', board });
    w.sounds.push(mine?.place === 1 ? 'win' : 'over');
    if (document.pointerLockElement) document.exitPointerLock();
    setPhase('over');
  }, [myId]);

  const kill = useCallback((victimId: string, by: string, fromNet = false) => {
    const w = worldRef.current;
    if (!w) return;
    const v = w.fighters.find((f) => f.id === victimId);
    if (!v || w.deaths.some((d) => d.id === victimId)) return;
    v.alive = false;
    v.hp = 0;
    w.deaths.push({ id: victimId, by });
    const killer = w.fighters.find((f) => f.id === by);
    if (killer) killer.kills += 1;
    const how = by === 'zone' ? '눈보라에 갇혔어요' : by === 'left' ? '나갔어요' : `${killer?.name ?? '누군가'} → ${v.name}`;
    w.feed.push({ text: by === 'zone' || by === 'left' ? `${v.name} ${how}` : `❄️ ${how}`, at: w.t });
    if (victimId === myId) {
      if (!fromNet) send({ t: 'dead', id: myId, by });
      w.sounds.push('over');
      if (document.pointerLockElement) document.exitPointerLock();
      if (phaseRef.current === 'playing') setPhase('dead');
    } else if (by === myId) {
      w.sounds.push('bossDown');
    }
    if (w.fighters.filter((f) => f.alive).length <= 1) finishMatch();
  }, [finishMatch, myId, send]);

  const onMessage = useCallback((m: ArenaMsg) => {
    if (m.t === 'start') {
      begin(m.seed, m.order);
      return;
    }
    const w = worldRef.current;
    if (!w) return;
    switch (m.t) {
      case 's': {
        if (m.id === myId) return;
        w.remote[m.id] = { x: m.x, y: m.y, z: m.z, yaw: m.yaw, c: m.c === 1 };
        const f = w.fighters.find((x) => x.id === m.id);
        if (f) f.hp = m.hp;
        return;
      }
      case 'throw':
        if (m.b.owner !== myId) w.balls.push({ ...m.b, age: 0 });
        return;
      case 'hit': {
        w.balls = w.balls.filter((b) => b.id !== m.ball);
        const f = w.fighters.find((x) => x.id === m.id);
        if (f) f.hp = m.hp;
        w.hitFlash[m.id] = 0.3;
        if (m.by === myId) {
          w.hitMarker = 0.25;
          w.sounds.push(m.head ? 'golden' : 'hit');
        }
        return;
      }
      case 'dead':
        kill(m.id, m.by, true);
        return;
      case 'bye':
        if (phaseRef.current === 'playing' || phaseRef.current === 'dead' || phaseRef.current === 'countdown') kill(m.id, 'left', true);
        return;
    }
  }, [begin, kill, myId]);

  // ---- online room ------------------------------------------------------------------

  const connect = useCallback((roomCode: string, host: boolean) => {
    if (!isSupabaseConfigured) {
      setError('지금은 대결 서버에 연결할 수 없어요. AI랑 해 보세요.');
      return;
    }
    leaveChannel();
    soloRef.current = false;
    setCode(roomCode);
    setError('');
    setPeople([]);
    peopleRef.current = [];
    setPhase(host ? 'room' : 'connecting');

    const ch = supabase.channel(channelName(roomCode), { config: { broadcast: { self: false }, presence: { key: myId } } });
    channelRef.current = ch;
    ch.on('broadcast', { event: 'm' }, ({ payload }) => onMessage(payload as ArenaMsg));
    ch.on('presence', { event: 'sync' }, () => {
      const list = Object.values(ch.presenceState<Person>()).flat().sort((a, b) => a.at - b.at);
      const prev = peopleRef.current;
      peopleRef.current = list;
      setPeople(list);
      if (!host && phaseRef.current === 'connecting' && list.some((p) => p.id !== myId)) setPhase('room');
      if (!host && phaseRef.current === 'connecting' && list.length > MAX_PLAYERS) {
        setError('방이 꽉 찼어요 (최대 6명).');
        leaveChannel();
        setPhase('joining');
      }
      // Someone vanished mid-match (closed the tab): out of the round.
      const w = worldRef.current;
      if (w) {
        for (const p of prev) {
          if (!list.some((q) => q.id === p.id) && w.fighters.some((f) => f.id === p.id && f.alive)) kill(p.id, 'left', true);
        }
      }
    });
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ id: myId, name: myName, host, at: Date.now() });
        if (!host) {
          window.setTimeout(() => {
            if (phaseRef.current === 'connecting') {
              setError(`${roomCode}번 방이 없어요. 친구 화면의 숫자를 다시 확인해 주세요.`);
              leaveChannel();
              setPhase('joining');
            }
          }, 4000);
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setError('연결하지 못했어요. 잠시 후 다시 하거나 AI랑 해 보세요.');
        setPhase(host ? 'lobby' : 'joining');
      }
    });
  }, [kill, leaveChannel, myId, myName, onMessage]);

  const startOnline = () => {
    const order = peopleRef.current.slice(0, MAX_PLAYERS).map((p) => ({ id: p.id, name: p.name }));
    const seed = Math.floor(Math.random() * 1e9);
    send({ t: 'start', seed, order });
    begin(seed, order);
  };

  const startSolo = () => {
    sfxRef.current?.unlock();
    leaveChannel();
    soloRef.current = true;
    setCode('');
    const order = [{ id: myId, name: myName }, ...Array.from({ length: botCount }, (_, i) => ({ id: `bot${i}`, name: `AI ${i + 1}` }))];
    begin(Math.floor(Math.random() * 1e9), order);
    const w = worldRef.current;
    if (w) for (let i = 0; i < botCount; i++) w.brains[`bot${i}`] = newBrain(botLevel);
  };

  const backToLobby = () => {
    leaveChannel();
    worldRef.current = null;
    soloRef.current = false;
    setPeople([]);
    peopleRef.current = [];
    setResult(null);
    if (document.pointerLockElement) document.exitPointerLock();
    setPhase('lobby');
  };

  // ---- scene ---------------------------------------------------------------------

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    try {
      sceneRef.current = new ArenaScene(el);
      sceneRef.current.setMap(makeMap(1));
    } catch {
      setWebglError(true);
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // ---- the loop --------------------------------------------------------------------

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudIn = 0;
    let lockCheck = 0;

    const judge = (w: World, sdt: number) => {
      // Fighters this screen decides about: me, and the AI when playing alone.
      const mine = w.fighters.filter((f) => f.alive && (f.id === myId || w.brains[f.id]));
      for (let i = w.balls.length - 1; i >= 0; i--) {
        const b = w.balls[i];
        if (stepBall(w.map, b, sdt)) {
          w.balls.splice(i, 1);
          continue;
        }
        for (const f of mine) {
          if (f.id === b.owner) continue;
          const where = ballHits(b, f);
          if (!where) continue;
          f.hp -= damageFor(where);
          w.balls.splice(i, 1);
          if (f.id === myId) {
            w.hurt = 0.35;
            w.sounds.push('hurt');
            send({ t: 'hit', id: myId, ball: b.id, by: b.owner, dmg: damageFor(where), head: where === 'head', hp: Math.max(f.hp, 0) });
          } else {
            w.hitFlash[f.id] = 0.3;
            if (b.owner === myId) {
              w.hitMarker = 0.25;
              w.sounds.push(where === 'head' ? 'golden' : 'hit');
            }
          }
          if (f.hp <= 0) kill(f.id, b.owner);
          break;
        }
      }
      for (const f of mine) {
        if (f.alive && outsideZone(w.map, w.t, f.x, f.z)) {
          f.hp -= ZONE_DPS * sdt;
          if (f.id === myId) {
            w.zoneHurtIn -= sdt;
            if (w.zoneHurtIn <= 0) {
              w.zoneHurtIn = 1;
              w.hurt = 0.2;
            }
          }
          if (f.hp <= 0) kill(f.id, 'zone');
        }
      }
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const w = worldRef.current;
      const ph = phaseRef.current;

      lockCheck -= dt;
      if (lockCheck <= 0) {
        lockCheck = 1;
        const until = gameLockedUntil();
        setLockedUntil(until);
        if (until && phaseRef.current !== 'locked') {
          leaveChannel();
          worldRef.current = null;
          if (document.pointerLockElement) document.exitPointerLock();
          setPhase('locked');
        } else if (!until && phaseRef.current === 'locked') {
          setPhase('lobby');
        }
      }

      if (w && ph === 'countdown') {
        w.countdown -= dt;
        if (w.countdown <= 0) setPhase('playing');
      }

      if (w && (ph === 'playing' || ph === 'dead' || ph === 'over')) {
        const me = w.fighters.find((f) => f.id === myId)!;
        const steps = Math.max(1, Math.ceil(dt * 60));
        const sdt = dt / steps;
        for (let i = 0; i < steps; i++) {
          if (ph !== 'over') {
            // Me
            if (me.alive) {
              const k = keys.current;
              const fwd = (k.w ? 1 : 0) - (k.s ? 1 : 0) - stick.current.y;
              const right = (k.d ? 1 : 0) - (k.a ? 1 : 0) + stick.current.x;
              const dir = relativeMove(cam.current.yaw, Math.max(-1, Math.min(1, fwd)), Math.max(-1, Math.min(1, right)));
              me.yaw = cam.current.yaw;
              me.pitch = cam.current.pitch;
              me.crouch = crouch.current && !k.jump;
              stepFighter(w.map, me, { ...dir, sprint: k.sprint && fwd > 0 && !aiming.current, jump: k.jump }, sdt);
              if (k.jump) {
                k.jump = false;
                crouch.current = false;
              }
            }
            // AI
            for (const f of w.fighters) {
              const brain = w.brains[f.id];
              if (!brain || !f.alive) continue;
              const o = botControl(w.map, w.t, f, w.fighters, brain, sdt);
              f.yaw = o.yaw;
              f.crouch = o.crouch;
              stepFighter(w.map, f, o.move, sdt);
              if (o.fire) {
                const b = throwWithVelocity(f, o.fire, `${f.id}-${w.seq++}`);
                if (b) w.balls.push(b);
              }
            }
            judge(w, sdt);
            w.t += sdt;
          } else {
            // After the end, snowballs still fly and land.
            w.balls = w.balls.filter((b) => !stepBall(w.map, b, sdt));
          }
        }

        // Others, smoothed toward what they last told us.
        for (const f of w.fighters) {
          const r = w.remote[f.id];
          if (!r) continue;
          const k = Math.min(1, dt * 12);
          f.x += (r.x - f.x) * k;
          f.y += (r.y - f.y) * k;
          f.z += (r.z - f.z) * k;
          f.yaw = r.yaw;
          f.crouch = r.c;
        }

        // Tell the room where I am.
        w.sentIn -= dt;
        if (!soloRef.current && me.alive && ph === 'playing' && w.sentIn <= 0) {
          w.sentIn = 1 / STATE_HZ;
          send({ t: 's', id: myId, x: Math.round(me.x), y: Math.round(me.y), z: Math.round(me.z), yaw: +me.yaw.toFixed(3), pitch: +me.pitch.toFixed(3), c: me.crouch ? 1 : 0, hp: Math.max(0, Math.round(me.hp)) });
        }

        w.hurt = Math.max(0, w.hurt - dt);
        w.hitMarker = Math.max(0, w.hitMarker - dt);
        for (const id of Object.keys(w.hitFlash)) w.hitFlash[id] = Math.max(0, w.hitFlash[id] - dt);
      }

      if (w?.sounds.length) {
        if (!mutedRef.current) for (const s of new Set(w.sounds)) sfxRef.current?.play(s);
        w.sounds.length = 0;
      }

      if (w && sceneRef.current) {
        sceneRef.current.render(
          {
            fighters: w.fighters,
            meId: myId,
            camYaw: cam.current.yaw,
            camPitch: cam.current.pitch,
            aiming: aiming.current,
            balls: w.balls,
            zone: { ...w.map.zoneCenter, r: zoneRadius(w.t) },
            hurt: w.hurt,
            hitFlash: w.hitFlash,
          },
          dt
        );
      } else if (sceneRef.current) {
        // Lobby: a slow look around an empty map.
        cam.current.yaw += dt * 0.08;
        sceneRef.current.render(
          {
            fighters: [{ ...newFighter('view', '', '#fff', { x: 0, z: 0 }), alive: false, y: 120 }],
            meId: 'view',
            camYaw: cam.current.yaw,
            camPitch: -0.12,
            aiming: false,
            balls: [],
            zone: { x: 0, z: 0, r: 0 },
            hurt: 0,
            hitFlash: {},
            hideMe: true,
          },
          dt
        );
      }

      hudIn -= dt;
      if (w && hudIn <= 0) {
        hudIn = 0.1;
        const me = w.fighters.find((f) => f.id === myId)!;
        const shrinkIn = nextShrinkIn(w.t);
        setHud({
          hp: Math.max(0, Math.round(me.hp)),
          ammo: me.ammo,
          reload: me.reload,
          alive: w.fighters.filter((f) => f.alive).length,
          kills: me.kills,
          zoneText: shrinkIn !== null ? `눈보라가 좁혀지기까지 ${fmtTime(shrinkIn)}` : zoneRadius(w.t) > 0 ? '눈보라가 좁혀지고 있어요!' : '마지막 눈보라!',
          outside: me.alive && outsideZone(w.map, w.t, me.x, me.z),
          feed: w.feed.filter((f) => w.t - f.at < 6).slice(-4).map((f) => f.text),
          hurt: w.hurt,
          hitMarker: w.hitMarker > 0,
        });
        drawMinimap(minimapRef.current, w, me);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kill, leaveChannel, myId, send]);

  // ---- input ---------------------------------------------------------------------

  const fire = useCallback(() => {
    const w = worldRef.current;
    const scene = sceneRef.current;
    if (!w || !scene || phaseRef.current !== 'playing') return;
    const me = w.fighters.find((f) => f.id === myId);
    if (!me?.alive) return;
    const p = scene.aimPoint();
    const b = throwBall(me, { x: p.x, y: p.y, z: p.z }, `${myId}-${w.seq++}`);
    if (!b) return;
    w.balls.push(b);
    w.sounds.push('throw');
    const r = (n: number) => Math.round(n * 10) / 10;
    send({ t: 'throw', b: { id: b.id, owner: b.owner, x: r(b.x), y: r(b.y), z: r(b.z), vx: r(b.vx), vy: r(b.vy), vz: r(b.vz) } });
  }, [myId, send]);

  const reload = useCallback(() => {
    const me = worldRef.current?.fighters.find((f) => f.id === myId);
    if (me && startReload(me)) worldRef.current?.sounds.push('power');
  }, [myId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      const playing = phaseRef.current === 'playing' || phaseRef.current === 'countdown';
      if (e.key === 'Escape' && down && !playing) {
        onClose();
        return;
      }
      const k = keys.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          k.w = down;
          break;
        case 'KeyS':
        case 'ArrowDown':
          k.s = down;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          k.a = down;
          break;
        case 'KeyD':
        case 'ArrowRight':
          k.d = down;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          k.sprint = down;
          break;
        case 'Space':
          if (down && !e.repeat) k.jump = true;
          break;
        case 'KeyC':
        case 'ControlLeft':
          if (down && !e.repeat) crouch.current = !crouch.current;
          break;
        case 'KeyR':
          if (down) reload();
          break;
        case 'KeyM':
          if (down) toggleMuteRef.current();
          break;
        default:
          return;
      }
      if (playing) e.preventDefault();
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    const onLock = () => setLocked(document.pointerLockElement === stageRef.current);
    const onMove = (e: MouseEvent) => {
      const lockedNow = document.pointerLockElement === stageRef.current;
      if (!lockedNow && !(noLockRef.current && drag.current)) return;
      const sens = aiming.current ? SENS * 0.6 : SENS;
      if (drag.current) drag.current.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      cam.current.yaw += e.movementX * sens;
      cam.current.pitch = Math.max(-0.75, Math.min(0.85, cam.current.pitch - e.movementY * sens));
    };
    const onDown = (e: MouseEvent) => {
      const lockedNow = document.pointerLockElement === stageRef.current;
      const onStage = stageRef.current?.contains(e.target as Node);
      if (!lockedNow && !(noLockRef.current && onStage)) return;
      if (e.button === 2) aiming.current = true;
      if (e.button !== 0) return;
      if (lockedNow) fire();
      else drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    };
    const onUp = (e: MouseEvent) => {
      if (e.button === 2) aiming.current = false;
      // Without pointer lock: a click that didn't turn the camera throws.
      if (e.button === 0 && drag.current) {
        if (drag.current.moved < 6) fire();
        drag.current = null;
      }
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    document.addEventListener('pointerlockchange', onLock);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      document.removeEventListener('pointerlockchange', onLock);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('mouseup', onUp);
    };
  }, [fire, onClose, reload]);

  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    } catch {
      // Storage blocked: muted for now only.
    }
  };
  const toggleMuteRef = useRef(toggleMute);
  toggleMuteRef.current = toggleMute;

  // Pointer lock where the browser allows it; where it doesn't (some school
  // setups, embedded views), drag with the mouse to look and click to throw.
  const [noLock, setNoLock] = useState(false);
  const noLockRef = useRef(false);
  const lockPointer = () => {
    if (touch || !stageRef.current || noLockRef.current) return;
    if (phaseRef.current === 'playing' || phaseRef.current === 'countdown' || phaseRef.current === 'dead') {
      sfxRef.current?.unlock();
      try {
        const req = stageRef.current.requestPointerLock?.() as unknown as Promise<void> | undefined;
        req?.catch?.(() => {
          noLockRef.current = true;
          setNoLock(true);
        });
      } catch {
        noLockRef.current = true;
        setNoLock(true);
      }
    }
  };
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);

  // Touch: the left half is a joystick, the right half looks around.
  const touches = useRef<{ stick: number | null; look: number | null; sx: number; sy: number; lx: number; ly: number }>({ stick: null, look: null, sx: 0, sy: 0, lx: 0, ly: 0 });
  const onTouchDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!touch) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = touches.current;
    if (e.clientX - r.left < r.width * 0.45 && t.stick === null) {
      t.stick = e.pointerId;
      t.sx = e.clientX;
      t.sy = e.clientY;
    } else if (t.look === null) {
      t.look = e.pointerId;
      t.lx = e.clientX;
      t.ly = e.clientY;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onTouchMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const t = touches.current;
    if (e.pointerId === t.stick) {
      const dx = (e.clientX - t.sx) / 50;
      const dy = (e.clientY - t.sy) / 50;
      const len = Math.hypot(dx, dy);
      stick.current = len > 1 ? { x: dx / len, y: dy / len } : { x: dx, y: dy };
    } else if (e.pointerId === t.look) {
      cam.current.yaw += (e.clientX - t.lx) * 0.006;
      cam.current.pitch = Math.max(-0.75, Math.min(0.85, cam.current.pitch - (e.clientY - t.ly) * 0.006));
      t.lx = e.clientX;
      t.ly = e.clientY;
    }
  };
  const onTouchUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const t = touches.current;
    if (e.pointerId === t.stick) {
      t.stick = null;
      stick.current = { x: 0, y: 0 };
    }
    if (e.pointerId === t.look) t.look = null;
  };

  // ---- view ----------------------------------------------------------------------

  const inMatch = phase === 'countdown' || phase === 'playing' || phase === 'dead';
  const hostHere = isHost();
  const hpColor = hud.hp > 60 ? '#2da44e' : hud.hp > 30 ? '#d4a017' : '#cf222e';

  return (
    <div className="snowball-game" role="dialog" aria-modal="true" aria-label="눈싸움 배틀" onClick={() => !inMatch && onClose()}>
      <div className="snowball-game-panel arena-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button onClick={() => { backToLobby(); onBack(); }} aria-label="혼자 하기로 돌아가기" title="혼자 하기(2D)로" style={{ background: 'transparent', border: '1px solid var(--border-subtle)', padding: '0.35rem', cursor: 'pointer', display: 'flex' }}>
              <ArrowLeft size={16} />
            </button>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1a1a1a' }}>❄️ 눈싸움 배틀</span>
            {code && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>방 {code}</span>}
          </div>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button onClick={toggleMute} aria-label={muted ? '소리 켜기' : '소리 끄기'} style={{ background: 'transparent', border: '1px solid var(--border-subtle)', padding: '0.35rem', cursor: 'pointer', display: 'flex' }}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button onClick={onClose} aria-label="닫기" style={{ background: 'transparent', border: '1px solid var(--border-subtle)', padding: '0.35rem', cursor: 'pointer', display: 'flex' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="snowball-game-stage arena-stage">
          <div
            ref={stageRef}
            className="arena-canvas"
            onClick={lockPointer}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={onTouchDown}
            onPointerMove={onTouchMove}
            onPointerUp={onTouchUp}
            onPointerCancel={onTouchUp}
          />

          {inMatch && (
            <>
              <div className={`arena-crosshair${hud.hitMarker ? ' hit' : ''}`} aria-hidden="true" />
              {hud.hurt > 0 && <div className="arena-hurt" style={{ opacity: Math.min(1, hud.hurt * 2.5) }} />}
              {hud.outside && <div className="arena-storm" />}
              <div className="arena-top">
                <div className="arena-feed">{hud.feed.map((f, i) => <div key={i}>{f}</div>)}</div>
                <div className={`arena-zone${hud.outside ? ' danger' : ''}`}>{hud.outside ? '⚠️ 눈보라 밖! 파란 벽 안으로 들어가세요' : hud.zoneText}</div>
                <div className="arena-count">생존 {hud.alive} · 처치 {hud.kills}</div>
              </div>
              <div className="arena-bottom">
                <div className="arena-hp">
                  <div className="arena-hp-fill" style={{ width: `${hud.hp}%`, background: hpColor }} />
                  <span>{hud.hp}</span>
                </div>
                <div className="arena-ammo">
                  {hud.reload > 0 ? '눈 뭉치는 중…' : <>{'●'.repeat(hud.ammo)}<span style={{ opacity: 0.25 }}>{'●'.repeat(MAG - hud.ammo)}</span></>}
                </div>
              </div>
              <canvas ref={minimapRef} className="arena-minimap" width={140} height={140} aria-label="미니맵" />
              {phase === 'countdown' && <div className="duel-countdown">{Math.max(1, Math.ceil(worldRef.current?.countdown ?? 0))}</div>}
              {phase === 'playing' && !touch && !locked && !noLock && (
                <div className="arena-clickhint" onClick={lockPointer}>화면을 클릭하면 마우스로 둘러볼 수 있어요</div>
              )}
              {phase === 'dead' && <div className="arena-dead">탈락! 남은 사람들의 싸움을 지켜봐요…</div>}
              {touch && phase === 'playing' && (
                <div className="arena-touch">
                  <button onPointerDown={(e) => { e.stopPropagation(); fire(); }}>던지기</button>
                  <button onPointerDown={(e) => { e.stopPropagation(); keys.current.jump = true; }}>점프</button>
                  <button onPointerDown={(e) => { e.stopPropagation(); crouch.current = !crouch.current; }}>앉기</button>
                  <button onPointerDown={(e) => { e.stopPropagation(); reload(); }}>장전</button>
                </div>
              )}
            </>
          )}

          {(phase === 'locked' || !inMatch || webglError) && (
            <div className="snowball-game-overlay">
              {phase === 'locked' ? (
                <>
                  <div style={{ fontSize: '1.4rem', fontWeight: 900 }}>📚 지금은 수업 시간이에요</div>
                  <div style={{ fontSize: '0.9rem' }}>눈싸움은 <b>{lockedUntil}</b>부터 다시 할 수 있어요.</div>
                  <button className="btn-primary" onClick={onClose}>닫기</button>
                </>
              ) : webglError ? (
                <>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>이 브라우저에서는 3D 화면을 띄울 수 없어요</div>
                  <button className="btn-primary" onClick={onBack}>혼자 하기(2D)로</button>
                </>
              ) : phase === 'lobby' ? (
                <>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900 }}>❄️ 눈싸움 배틀</div>
                  <div style={{ fontSize: '0.8rem', textAlign: 'center', lineHeight: 1.7, maxWidth: '34rem' }}>
                    넓은 설원에서 마지막까지 살아남으세요. 몸에 맞으면 -25, 머리는 -50. 시간이 지나면 파란 눈보라 벽이 좁혀지고, 밖에 있으면 체력이 깎여요.
                  </div>
                  {error && <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ffd1d1' }}>{error}</div>}
                  <div className="duel-lobby-row">
                    <span>🤖 AI랑</span>
                    {[1, 3, 5].map((n) => (
                      <button key={n} className={botCount === n ? 'btn-primary' : 'btn-secondary'} onClick={() => setBotCount(n)}>{n}명</button>
                    ))}
                    {(Object.keys(BOT_LEVELS) as BotLevel[]).map((lv) => (
                      <button key={lv} className={botLevel === lv ? 'btn-primary' : 'btn-secondary'} onClick={() => setBotLevel(lv)}>{BOT_LEVELS[lv].label}</button>
                    ))}
                    <button className="btn-primary" onClick={startSolo}>시작</button>
                  </div>
                  <div className="duel-lobby-row">
                    <span>👥 친구들과</span>
                    <button className="btn-primary" onClick={() => { sfxRef.current?.unlock(); connect(makeRoomCode(), true); }}>방 만들기</button>
                    <button className="btn-secondary" onClick={() => { setError(''); setInput(''); setPhase('joining'); }}>방 번호 넣기</button>
                  </div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85, textAlign: 'center' }}>
                    {touch ? '왼쪽 엄지로 이동, 오른쪽을 끌어서 둘러보기' : 'WASD 이동 · 마우스 둘러보기 · 클릭 던지기 · 우클릭 조준 · Shift 달리기 · Space 점프 · C 앉기 · R 장전'}
                  </div>
                </>
              ) : phase === 'joining' || phase === 'connecting' ? (
                <form onSubmit={(e) => { e.preventDefault(); sfxRef.current?.unlock(); if (isRoomCode(input)) connect(input, false); else setError('숫자 네 자리를 넣어 주세요.'); }} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>친구 화면에 보이는 방 번호</div>
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    inputMode="numeric"
                    autoFocus
                    placeholder="0000"
                    aria-label="방 번호"
                    style={{ width: '9rem', fontSize: '2rem', fontWeight: 900, letterSpacing: '0.3em', textAlign: 'center', padding: '0.3rem', border: '2px solid #ffffff', background: 'rgba(255,255,255,0.95)', color: '#1a1a1a', fontFamily: 'var(--font-mono)' }}
                  />
                  {error && <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ffd1d1', textAlign: 'center' }}>{error}</div>}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn-secondary" onClick={backToLobby}>뒤로</button>
                    <button type="submit" className="btn-primary" disabled={phase === 'connecting'}>{phase === 'connecting' ? '찾는 중…' : '들어가기'}</button>
                  </div>
                </form>
              ) : phase === 'room' ? (
                <>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>방 번호</div>
                  <div style={{ fontSize: '3.2rem', fontWeight: 900, letterSpacing: '0.2em', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{code}</div>
                  <div className="arena-people">
                    {people.map((p, i) => (
                      <span key={p.id} style={{ borderColor: PLAYER_COLORS[i % PLAYER_COLORS.length] }}>
                        {p.name}{p.id === myId ? ' (나)' : ''}{(p.host || (i === 0 && !people.some((q) => q.host))) ? ' 👑' : ''}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>{people.length}/{MAX_PLAYERS}명 · 친구들이 「방 번호 넣기」로 들어와요</div>
                  {error && <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ffd1d1' }}>{error}</div>}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-secondary" onClick={backToLobby}>나가기</button>
                    {hostHere ? (
                      <button className="btn-primary" disabled={people.length < 2} onClick={startOnline}>{people.length < 2 ? '친구를 기다리는 중…' : '시작하기'}</button>
                    ) : (
                      <span style={{ fontSize: '0.85rem', alignSelf: 'center' }}>방장이 시작하길 기다리는 중…</span>
                    )}
                  </div>
                </>
              ) : phase === 'over' && result ? (
                <>
                  <div style={{ fontSize: '2rem', fontWeight: 900 }}>{result.rank === 1 ? '🏆 최후의 눈사람!' : `#${result.rank} / ${result.total}`}</div>
                  <div style={{ fontSize: '0.9rem' }}>{result.rank === 1 ? `처치 ${result.kills}` : `우승: ${result.winner} · 내 처치 ${result.kills}`}</div>
                  <ol className="arena-board">
                    {result.board.map((b) => (
                      <li key={b.place} style={{ fontWeight: b.me ? 900 : 600 }}>#{b.place} {b.name} · 처치 {b.kills}</li>
                    ))}
                  </ol>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {soloRef.current ? (
                      <button className="btn-primary" onClick={startSolo}>한 판 더</button>
                    ) : hostHere ? (
                      <button className="btn-primary" disabled={people.length < 2} onClick={startOnline}>한 판 더</button>
                    ) : (
                      <span style={{ fontSize: '0.85rem', alignSelf: 'center' }}>방장이 다시 시작하길 기다리는 중…</span>
                    )}
                    <button className="btn-secondary" onClick={backToLobby}>나가기</button>
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function drawMinimap(canvas: HTMLCanvasElement | null, w: World, me: Fighter) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const S = canvas.width;
  const k = S / (HALF * 2);
  const px = (x: number) => (x + HALF) * k;
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(240, 246, 251, 0.92)';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#9aa7b4';
  for (const o of w.map.obstacles) {
    if (o.kind === 'tree') continue;
    if (o.shape === 'box') ctx.fillRect(px(o.x - o.w / 2), px(o.z - o.d / 2), Math.max(1.5, o.w * k), Math.max(1.5, o.d * k));
    else {
      ctx.beginPath();
      ctx.arc(px(o.x), px(o.z), Math.max(1.5, o.r * k), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const r = zoneRadius(w.t);
  ctx.strokeStyle = '#3b6fe0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px(w.map.zoneCenter.x), px(w.map.zoneCenter.z), Math.max(r * k, 0.5), 0, Math.PI * 2);
  ctx.stroke();
  // Me: an arrow in the direction I face.
  ctx.save();
  ctx.translate(px(me.x), px(me.z));
  ctx.rotate(me.yaw);
  ctx.fillStyle = me.alive ? '#e5484d' : '#6b7280';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, S - 1, S - 1);
}
