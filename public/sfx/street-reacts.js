// 거리가 반응하는 소리: 폭발 뒤 먹먹한 귀, 세워 둔 차의 도난 경보(짧은 경적), 놀라 숨을 들이켜는 사람들, 구경꾼의 웅성임, 달아나는 발소리,
// 차종과 기분에 따라 다른 경적. 무슨 일이 났는지는 npc/street-events.js 의 목록 하나를 읽는다(시민, 군중, 운전자와 같은 목록).
// 사람 소리는 모두 녹음이다(reacts/LICENSE.txt). 합성한 비명은 없고 사이렌도 없다. 소리의 자리와 크기는 둘레에 실제로 보이는 사람에서 얻는다.
// 거리 소리의 버스(street.js: 실내와 차 안의 낮은 통과, 되울림, 눌림)를 그대로 지난다. 아무 일이 없으면 목록이 비었는지만 본다.
// 크기, 시간, 사람 수에 따른 비율은 모두 추정이다.
import { distGain, passBy } from './sfx-core.js';
import { street as shared, away } from '../npc/street-events.js';

const { hypot, sqrt, min, max, abs, floor } = Math;

// ---- 경적 ----
// file: 녹음, at: 울리기 시작해 고른 소리가 되기까지(초), hold: 되풀이하는 고른 구간의 길이(초). build_reaction_sounds.py 가 적어 주는 값과 같아야 한다
export const HOLD = { horn_sedan: [.035, .18374], horn_small: [.04, .10218], horn_van: [.105, .24789], horn_big: [.12, .27544] };
export const HORNS = {
  small: { file: 'horn_small', rate: 1, gain: .55 }, sedan: { file: 'horn_sedan', rate: 1, gain: .7 }, suv: { file: 'horn_sedan', rate: .93, gain: .75 },
  van: { file: 'horn_van', rate: 1, gain: .75 }, big: { file: 'horn_big', rate: 1, gain: .95 }, moto: { file: 'horn_small', rate: 1.16, gain: .42, hp: 900 },
};
const NAMES = { bus: 'big', lorry: 'big', scooter: 'moto', car: 'sedan', kcar_box: 'small', hatch: 'small', suv_mid: 'suv' };
// 차종(교통의 kind) → 경적 종류. 교통 객체를 그대로 줘도 된다
export function hornOf(v) {
  const kind = typeof v === 'string' ? v : v?.kind;
  if (HORNS[kind]) return kind; if (NAMES[kind]) return NAMES[kind]; if (!v) return 'sedan';
  const p = passBy(typeof v === 'string' ? { kind } : v); return p.air ? 'big' : p.kind === 'moto' ? 'moto' : p.kind === 'diesel' ? 'van' : 'sedan';
}
// 기분: tap 가볍게 한 번, double 빵빵, long 화나서 길게. [시작, 끝] 초. r 0..1 은 사람마다 다른 길이
export const beeps = (style, r = .5) => style === 'long' ? [[0, 1.2 + r]] : style === 'double' ? [[0, .13 + .05 * r], [.24 + .06 * r, .46 + .14 * r]] : [[0, .1 + .06 * r]];
// 도난 경보: 경적이 짧게 되풀이된다. 울리는 시간(초) → 구간
export function alarmBeeps(sec, on = .32, off = .36) { const out = []; for (let t = 0; t + on <= sec; t += on + off) out.push([t, t + on]); return out; }

// ---- 사람 ----
// 자리 둘레 R m 안의 사람 수와 한가운데. 가까운 시민(active, crowd)과 먼 군중(typed array)을 함께 센다
export function peopleAt(g, x, z, R, out = {}) {
  let n = 0, sx = 0, sz = 0; const R2 = R * R, N = g?.npc, S = N?.ambient?.sim;
  for (let k = 0; k < 2; k++) { const L = k ? N?.crowd : N?.active; if (L) for (let i = 0; i < L.length; i++) { const a = L[i], dx = a.x - x, dz = a.z - z; if (dx * dx + dz * dz < R2) { n++; sx += a.x; sz += a.z; } } }
  if (S?.x) for (let i = 0; i < S.N; i++) { if (S.live && !S.live[i]) continue; const dx = S.x[i] - x, dz = S.z[i] - z; if (dx * dx + dz * dz < R2) { n++; sx += S.x[i]; sz += S.z[i]; } }
  out.n = n; out.x = n ? sx / n : x; out.z = n ? sz / n : z; return out;
}
// 여럿이 함께 내는 소리의 크기: 사람 수의 제곱근으로 커진다
export const crowdGain = n => (n < 1 ? 0 : min(1, .22 + sqrt((n - 1) / 22)));
// 귀가 먹먹해지는 정도 0..1. 차 안이나 실내면 덜하다
export const deafen = (d, power = 1, inside = false) => max(0, 1 - d / 95) * (.5 + .5 * power) * (inside ? .55 : 1);
// 무슨 일에 무슨 소리: voice 바로 나는 소리(사람 수에 따라), r 듣고 놀라는 거리, wait 다시 놀라기까지(초), talk 구경꾼 웅성임의 크기(0 이면 없음)
export const VOICE = {
  blast:  { r: 60, wait: 6, talk: 1, pick: n => (n > 3 ? 'fright' : 'gasp'), gain: 1 },
  crash:  { r: 24, wait: 5, talk: .75, pick: (n, p) => (n > 5 && p > .45 ? 'shock' : 'gasp'), gain: .6 },
  hit:    { r: 22, wait: 5, talk: .85, pick: n => (n > 2 ? 'shock' : 'gasp'), gain: .75 },
  danger: { r: 15, wait: 2.2, talk: 0, pick: n => (n > 1 ? 'fright' : 'gasp'), gain: .8, cut: .75 },
  shock:  { r: 14, wait: 6, talk: .5, pick: () => 'gasp', gain: .4 },
  theft:  { r: 18, wait: 6, talk: .4, pick: () => 'gasp', gain: .5 },
  fire:   { r: 18, wait: 1e9, talk: .6, pick: () => null, gain: 0 },
  chase:  { r: 0, wait: 1e9, talk: 0, pick: () => null, gain: 0 },
  pursuit: { r: 0, wait: 1e9, talk: 0, pick: () => null, gain: 0 },
  land:   { r: 12, wait: 4, talk: .4, pick: (n, p) => (p > .4 ? 'gasp' : null), gain: .5 },
  pass:   { r: 0, wait: 1e9, talk: 0, pick: () => null, gain: 0 },
  boom:   { r: 30, wait: 8, talk: 0, pick: () => 'gasp', gain: .45 },
};
const STRIDE = 1.25;            // 뛰는 한 걸음(m)
const FLEE = new Set(['blast', 'danger', 'chase']);

export function createReacts({ ctx, out, sample, edges = b => [0, b.duration], list = shared, touch = false, rnd = Math.random, clock = () => performance.now() / 1000 } = {}) {
  // 거리와 고리 소리가 지나는 문. 평소에는 이득 1 짜리 마디 하나이고, 폭발 가까이에서만 둔한 길을 잠깐 옆에 잇는다
  const amb = ctx.createGain(); amb.gain.value = 1; const dry = ctx.createGain(); dry.gain.value = 1; amb.connect(dry); dry.connect(out);
  let wet = null, lp = null, wetEnd = 0, street = null, lastId = 0, pollAt = 0, feetAt = 0, lookAt = 0, talkAt = 0, on = false, G = null, voiceAt = -9, voiceX = 0, voiceZ = 0, hush = 0;
  const HMAX = touch ? 2 : 3, live = new Set(), horns = new Set(), state = new Map(), late = [], head = new WeakMap(), P = {}, dir = {}, lastHorn = [];
  const stats = { horns: 0, dropped: 0, alarms: 0, gasps: 0, shouts: 0, steps: 0, ducks: 0 };
  // 뛰는 사람: 가까이에서 실제로 빠르게 움직인 사람만(번갈아 고르는 칸을 다시 쓴다)
  const CAP = 48, seen = { n: 0, t: 0, ref: new Array(CAP).fill(null), i: new Int32Array(CAP), x: new Float64Array(CAP), z: new Float64Array(CAP) }, RUN = touch ? 3 : 5;
  const runs = Array.from({ length: RUN }, () => ({ ref: null, i: -1, x: 0, z: 0, d: 0 })), running = new Set();

  const ready = () => on && street && ctx.state === 'running';
  const jitter = k => 1 - k + rnd() * k * 2;
  const start = b => { let s = head.get(b); if (s === undefined) { const d = b.getChannelData?.(0) || [], n = min(d.length, floor((b.sampleRate || 44100) * .12)); let i = 0; while (i < n && abs(d[i]) < 4e-3) i++; s = i < n ? i / b.sampleRate : 0; head.set(b, s); } return s; };

  // 한 갈래: 음원 → 높은 통과(있으면) → 박자 이득 → 낮은 통과 → 거리 이득 → 좌우 → 거리 버스
  function chain(b, x, z, { ref = 8, reach = 120, rate = 1, gain = 1, hp = 0 } = {}) {
    const q = street.place(x, z, ref, reach), s = ctx.createBufferSource(), e = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner?.() || ctx.createGain(), h = hp ? ctx.createBiquadFilter() : null;
    s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = q.lp; g.gain.value = gain * q.k; e.gain.value = 0; if (p.pan) p.pan.value = q.pan;
    if (h) { h.type = 'highpass'; h.frequency.value = hp; s.connect(h); h.connect(e); } else s.connect(e);
    e.connect(f); f.connect(g); g.connect(p); p.connect(street.bus);
    const V = { s, e, f, g, p, x, z, ref, reach, gain, k: gain * q.k }; live.add(V);
    s.onended = () => { live.delete(V); horns.delete(V); s.disconnect(); p.disconnect(); }; return V;
  }
  const place = (V, tau = .12) => { const q = street.place(V.x, V.z, V.ref, V.reach), t = ctx.currentTime, k = V.gain * q.k; if (abs(k - V.k) > .004) { V.g.gain.setTargetAtTime(k, t, tau); V.k = k; } V.f.frequency.setTargetAtTime(q.lp, t, tau); if (V.p.pan) V.p.pan.setTargetAtTime(q.pan, t, tau); };
  // 경적의 박자. 떨림판이 붙고 떨어지는 짧은 오르내림이라 딸깍 소리가 나지 않는다
  function blow(file, x, z, H, spans, o) {
    const b = sample(file); if (!b) return null;
    const V = chain(b, x, z, { ...o, rate: H.rate * o.rate, hp: H.hp }), t0 = ctx.currentTime + .01, [at, hold] = HOLD[file], s0 = start(b), e = V.e.gain, last = spans[spans.length - 1][1];
    V.s.loop = true; V.s.loopStart = s0 + at + hold * 1.5; V.s.loopEnd = V.s.loopStart + hold;
    e.setValueAtTime(0, t0);
    for (const [a, z1] of spans) { e.setValueAtTime(0, t0 + a); e.linearRampToValueAtTime(1, t0 + a + .008); e.setValueAtTime(1, t0 + z1); e.linearRampToValueAtTime(0, t0 + z1 + .035); }
    V.s.start(t0, s0); V.s.stop(t0 + last + .06); return V;
  }

  // globalThis.__koopHorn(x, z, { style: 'tap' | 'double' | 'long', kind }) → 소리를 맡았으면 true, 낼 수 없으면(꺼짐, 첫 손짓 전, 못 받음) false.
  // 한꺼번에 세 대(휴대폰 두 대)까지. 더 울리려 하거나 같은 차가 곧바로 또 울리면 조용히 넘긴다(true). style 이 없으면 셋 중에서 고른다
  function horn(x, z, { style = null, kind = null } = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    globalThis.__koopHonk = { x, z, t: performance.now() };            // 거리 시민이 그쪽을 돌아본다(npc.js)
    if (!ready()) return false;
    let a = null; if (kind && typeof kind === 'object') a = kind; else if (!kind) { let bd = 16; for (const q of G?.traffic?.agents || []) { const m = q.active && q.motion; if (!m) continue; const d = (m[4] - x) ** 2 + (m[6] - z) ** 2; if (d < bd) { bd = d; a = q; } } }
    const type = hornOf(kind || a), H = HORNS[type], t = ctx.currentTime, mood = rnd(), spans = beeps(style || (mood < .55 ? 'tap' : mood < .93 ? 'double' : 'long'), rnd());
    for (let i = lastHorn.length; i--;) if (t - lastHorn[i].t > 0) lastHorn.splice(i, 1);
    if (horns.size >= HMAX || lastHorn.some(q => hypot(q.x - x, q.z - z) < 4)) { stats.dropped++; return true; }
    if (street.place(x, z, 9, 150).k * H.gain < .006) return true;
    const V = blow(H.file, x, z, H, spans, { ref: 9, reach: 150, gain: H.gain, rate: jitter(.03) }); if (!V) return false;
    horns.add(V); lastHorn.push({ x, z, t: t + spans[spans.length - 1][1] + .5 }); stats.horns++; return true;
  }

  // 먹먹함: 바로 줄었다가 1~2초 뒤 천천히 돌아온다. 아주 가까우면 낮은 소리만 남는다
  function duck(k, d) {
    hush = 0; if (k < .06) return; const t = ctx.currentTime, hold = .45 + 1.25 * k, back = .35 + .5 * k; stats.ducks++; hush = hold;
    dry.gain.cancelScheduledValues?.(t); dry.gain.setTargetAtTime(1 - .8 * k, t, .03); dry.gain.setTargetAtTime(1, t + hold, back);
    if (d < 30) {
      if (!wet) { wet = ctx.createGain(); lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; wet.gain.value = 0; lp.connect(wet); }
      if (!wetEnd) { amb.connect(lp); wet.connect(out); }
      wet.gain.cancelScheduledValues?.(t); wet.gain.setTargetAtTime(.55 * k, t, .03); wet.gain.setTargetAtTime(0, t + hold, back * .7); wetEnd = t + hold + back * 7;
    }
  }
  // 가까이 세워 둔 차 몇 대의 도난 경보. 차마다 조금 늦게 시작해 8~16초 뒤 그친다. 사이렌이 아니라 그 차의 경적이다
  function alarms(e) {
    const L = G?.traffic?.parked, best = []; if (!L?.length) return;
    for (const q of L) { const m = q.motion; if (!m || q.active === false) continue; const h = hornOf(q); if (h === 'moto' || h === 'big') continue; const d = hypot(m[4] - e.x, m[6] - e.z); if (d < 38 * (.5 + .5 * e.power) && d > .5) best.push([d, q, h]); }
    best.sort((a, b) => a[0] - b[0]);
    for (const [d, q, h] of best.slice(0, touch ? 2 : 3)) { if (d > 12 && rnd() < .4) continue; late.push({ at: ctx.currentTime + .5 + rnd() * 1.4, until: ctx.currentTime + 5, alarm: true, x: q.motion[4], z: q.motion[6], h, sec: 8 + rnd() * 8, on: .26 + rnd() * .16 }); }
  }
  // 사람 소리 하나. 녹음을 아직 못 받았으면 잠깐 기다린다
  function voice(name, x, z, gain, { delay = 0, cut = 0 } = {}) { sample(name); late.push({ at: ctx.currentTime + delay, until: ctx.currentTime + delay + 2.5, name, x, z, gain, cut }); }
  function say(v, t) {
    const b = sample(v.name, floor(rnd() * 3)); if (!b) return false;
    const rate = jitter(.05), V = chain(b, v.x, v.z, { ref: v.name === 'fright' && !v.cut ? 16 : 9, reach: 130, gain: v.gain, rate }), e = V.e.gain, D = v.cut || (b.duration || 1) / rate, from = v.cut ? .25 + rnd() * .5 : 0;
    e.setValueAtTime(0, t); e.linearRampToValueAtTime(1, t + (v.cut ? .07 : .02)); e.setValueAtTime(1, t + D * .55); e.linearRampToValueAtTime(0, t + D); V.s.start(t, from); V.s.stop(t + D + .02);
    if (v.cut) stats.shouts++; else stats.gasps++; return true;
  }
  function react(e, S, t) {
    const K = VOICE[e.kind]; if (!K) return; const L = street.ears, d = hypot(e.x - L.x, e.z - L.z), first = !S.voiced; S.voiced = t;
    if (e.kind === 'blast' && first) { duck(deafen(d, e.power, street.inside), d); alarms(e); }
    if (!K.gain || d > 150) return;
    peopleAt(G, e.x, e.z, K.r, P); if (!P.n) return;
    // 방금 바로 옆에서 다른 일로 놀란 소리를 냈으면 겹치지 않는다(친 차의 충돌과 다친 사람은 한 번에 온다)
    if (e.kind !== 'blast' && t - voiceAt < 1.6 && hypot(e.x - voiceX, e.z - voiceZ) < 25) return;
    const name = K.pick(P.n, e.power), gain = K.gain * crowdGain(P.n) * (e.kind === 'danger' ? 1 : .6 + .4 * e.power); if (!name) return;
    let x = P.x, z = P.z; if (e.kind === 'danger') { away(e, x, z, dir); x += dir.x * 3; z += dir.z * 3; }
    voiceAt = t; voiceX = e.x; voiceZ = e.z; voice(name, x, z, gain, { delay: .2 + rnd() * .25 + (e.kind === 'blast' ? .35 + hush * .6 : 0), cut: name === 'fright' && K.cut ? K.cut * jitter(.25) : 0 });
    if (e.kind === 'blast' && P.n > 10) voice('gasp', x, z, gain * .7, { delay: .18 });
  }

  // 구경꾼의 웅성임: 가장 가까운 일 하나에만. 둘러선 사람이 흩어지면 잦아든다
  let talk = null;
  function murmur(t) {
    let best = null, bd = 90; const L = street.ears, now = clock(); for (const e of list.live(now)) { const K = VOICE[e.kind]; if (!K?.talk || now - e.at < 2.5) continue; const d = hypot(e.x - L.x, e.z - L.z); if (d < bd) { bd = d; best = e; } }
    let gain = 0; if (best) { peopleAt(G, best.x, best.z, best.K.ring + 9, P); const age = now - best.at; gain = P.n > 2 ? .5 * VOICE[best.kind].talk * min(1, sqrt((P.n - 2) / 20)) * max(0, 1 - age / best.K.life) ** .5 : 0; }
    if (!talk) { if (!(gain > .02)) return; const b = sample('crowd'); if (!b) return; talk = chain(b, P.x, P.z, { ref: 7, reach: 70, gain: 0, rate: .97 + rnd() * .06 }); talk.e.gain.value = 1; talk.s.loop = true; const [s0, s1] = edges(b); talk.s.loopStart = s0; talk.s.loopEnd = s1; talk.s.start(t, s0 + rnd() * max(0, s1 - s0 - .2)); talk.end = 0; }
    if (gain > .02) { talk.x = P.x; talk.z = P.z; talk.end = 0; } else talk.end ||= t + 5;
    talk.gain = gain; place(talk, 1.1); if (talk.end && t > talk.end) { try { talk.s.stop(); } catch {} talk = null; }
  }

  // ---- 뛰는 발소리 ----
  // 0.4초 사이에 실제로 초속 2.2 m 넘게 움직인 가까운 사람 몇만 발소리를 낸다(가까운 시민, 먼 군중, 뛰어 쫓는 경찰관)
  const at = (ref, i, o) => { if (i < 0) { const p = i === -2 ? ref.position : ref; o.x = p.x; o.z = p.z; } else { const S = ref; if (S.live && !S.live[i]) { o.x = NaN; return o; } o.x = S.x[i]; o.z = S.z[i]; } return o; };
  const pos = {}; let cops = null, copsAt = 0;
  function look(t, chase) {
    const L = street.ears, dt = t - seen.t;
    if (seen.n && dt > .2 && dt < 1) for (let k = 0; k < seen.n; k++) {
      const ref = seen.ref[k], i = seen.i[k]; at(ref, i, pos); const v = hypot(pos.x - seen.x[k], pos.z - seen.z[k]) / dt; if (!(v > 2.2 && v < 9)) continue;
      let free = null, has = false; for (const r of runs) { if (r.ref === ref && r.i === i) has = true; else if (!r.ref && !free) free = r; }
      if (!has && free) { free.ref = ref; free.i = i; free.x = pos.x; free.z = pos.z; free.d = rnd() * STRIDE; free.v = v; if (i < 0) running.add(ref); }
    }
    seen.n = 0; seen.t = t; const add = (ref, i, x, z) => { if (seen.n < CAP && abs(x - L.x) < 26 && abs(z - L.z) < 26) { const k = seen.n++; seen.ref[k] = ref; seen.i[k] = i; seen.x[k] = x; seen.z[k] = z; } };
    if (chase && t > copsAt) { copsAt = t + 1.5; cops = G?.scene?.children?.filter?.(o => o.name === 'police-officer') || null; } if (chase && cops) for (const o of cops) add(o, -2, o.position.x, o.position.z);
    for (const M of [G?.npc?.active, G?.npc?.crowd]) if (M) for (const a of M) add(a, -1, a.x, a.z);
    const S = G?.npc?.ambient?.sim; if (S?.x) for (let i = 0; i < S.N && seen.n < CAP; i++) if (!S.live || S.live[i]) add(S, i, S.x[i], S.z[i]);
  }
  function drop(r) { if (r.i < 0) running.delete(r.ref); r.ref = null; }
  function feet(dt) {
    const L = street.ears; for (const r of runs) {
      if (!r.ref) continue; at(r.ref, r.i, pos); const m = hypot(pos.x - r.x, pos.z - r.z); if (!(m < 1.6)) { drop(r); continue; }
      r.x = pos.x; r.z = pos.z; r.v += (m / max(dt, .02) - r.v) * .25; if (r.v < 1.7 || hypot(r.x - L.x, r.z - L.z) > 34) { drop(r); continue; }
      if ((r.d += m) >= STRIDE) { r.d %= STRIDE; if (street.shot('step_run', .34, r.x, r.z, { ref: 4, reach: 34, vary: .1 })) stats.steps++; }
    }
  }
  const settle = () => { for (const r of runs) if (r.ref) drop(r); seen.n = 0; seen.ref.fill(null); cops = null; };

  let feetT = 0;
  // 화면마다. 일이 없고 울리는 것도 없으면 곧바로 돌아간다
  function update(g, now) {
    G = g; if (!list.any && !live.size && !late.length && !wetEnd) { if (state.size) { state.clear(); settle(); } return; }
    if (!ready() || now < pollAt) return; pollAt = now + 45; const t = ctx.currentTime, clk = clock(); let flee = false, chase = false;
    if (wetEnd && t > wetEnd) { wetEnd = 0; amb.disconnect(lp); wet.disconnect(); }
    for (const e of list.live(clk)) {
      let S = state.get(e.id); const K = VOICE[e.kind]; if (!K) continue;
      if (!S) { S = { voiced: 0, last: e.last }; state.set(e.id, S); if (clk - e.at < 2.5) react(e, S, t); else S.voiced = t; }
      else if (e.last > S.last + .01) { if (t - S.voiced > K.wait * (.8 + .4 * ((e.id * .37) % 1))) react(e, S, t); S.last = e.last; }
      if (FLEE.has(e.kind) && clk - e.last < 9) { flee = true; chase ||= e.kind === 'chase'; }
    }
    for (let i = late.length; i--;) { const v = late[i]; if (t < v.at) continue;
      let ok; if (v.alarm) { const H = HORNS[v.h], V = blow(H.file, v.x, v.z, H, alarmBeeps(v.sec, v.on, v.on + .04), { ref: 7, reach: 110, gain: H.gain * .5, rate: jitter(.05) }); if (ok = !!V) { V.moves = true; stats.alarms++; } } else ok = say(v, t);
      if (ok || t > v.until) late.splice(i, 1); }
    if (flee) { if (now >= lookAt) { lookAt = now + 400; look(t, chase); } feet(t - feetT); } else if (seen.n || running.size) settle(); feetT = t;
    if (now >= talkAt) { talkAt = now + 700; murmur(t); }
    if (now >= feetAt) { feetAt = now + 200; for (const V of live) if (V.moves) place(V); }
  }
  function set(v) {
    on = !!v; if (on) { globalThis.__koopHorn = horn; return; }
    if (globalThis.__koopHorn === horn) delete globalThis.__koopHorn;
    late.length = 0; settle(); state.clear(); talk = null; street = null; for (const V of live) { V.e.gain.cancelScheduledValues?.(ctx.currentTime); V.e.gain.setTargetAtTime(0, ctx.currentTime, .05); try { V.s.stop(ctx.currentTime + .4); } catch {} }
  }
  return { amb, dry, horn, update, set, stats, running, live, attach(s) { street = s; for (const k in HOLD) sample(k); }, get talk() { return talk; }, get wet() { return wetEnd ? wet : null; } };
}
