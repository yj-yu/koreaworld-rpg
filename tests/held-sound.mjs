// 하는 동안만 나는 고리(public/sfx/held.js)와 처음 쓰는 한 번 소리(late): 거리, 겹침, 멎기, 표본을 받는 동안의 침묵, 이름이 목록에 있는지
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHeld, LINGER } from '../public/sfx/held.js';
import { createSfx } from '../public/sfx/sfx.js';

// ---- 고리 계산 ----
{
  const L = {}, have = new Set(['winch']), at = { x: 0, z: 0, env: 1 };
  const h = createHeld({ sample: n => (have.has(n) ? {} : null), loop: (n, s, k) => (L[k] ||= { g: { gain: { v: 0 } }, n }), quiet: k => { L[k].g.gain.v = 0; }, ramp: (p, v) => { p.v = v; }, setRate: (l, r) => { l.rate = r; }, listener: () => at });
  h.hold('winch', .4, 100, 0); h.hold('winch', .4, 3, 0, { rate: .8 }); h.hold('winch', .4, 60, 0); h.step(0);
  assert.equal(L.held_winch.g.gain.v, .4, 'the loudest place wins'); assert.equal(L.held_winch.rate, .8);
  h.step(LINGER - 1); assert.equal(L.held_winch.g.gain.v, .4, 'a module that skips frames does not chop the loop');
  h.step(LINGER + 1); assert.equal(L.held_winch.g.gain.v, 0, 'silent once nobody holds it');
  h.hold('winch', .4, 500, 0); h.step(400); assert.equal(L.held_winch.g.gain.v, 0, 'out of earshot');
  at.env = .6; h.hold('winch', .4); h.step(500); assert.equal(L.held_winch.g.gain.v, .4, 'a sound without a place is my own'); h.hold('winch', .4, 0, 0); h.step(600); assert.ok(Math.abs(L.held_winch.g.gain.v - .24) < 1e-9, 'quieter inside a car');
  h.hold('monitor', .4); h.step(700); assert.equal(L.held_monitor, undefined, 'nothing until the recording is here');
}

// ---- 재생기 ----
{
  let t = 1; const played = [];
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect: n => n, disconnect() {}, start() { played.push(this.buffer?.name); }, stop() {}, gain: param(), frequency: param(), Q: param(), playbackRate: param() });
  const ctx = { state: 'running', sampleRate: 8000, get currentTime() { return t; }, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node,
    decodeAudioData: (a, ok) => ok({ name: a.name, duration: 1, sampleRate: 8000, getChannelData: () => new Float32Array(8000).fill(.5) }) };
  globalThis.__koopAC = ctx;
  const man = { cuffs: ['own/cuffs.mp3'], bed_roll: ['own/bed_roll.mp3'] }, fetchFn = async u => ({ ok: true, json: async () => man, arrayBuffer: async () => Object.assign(new ArrayBuffer(64), { name: String(u).split('/').pop() }) });
  const g = { st: { mode: 'walk', onGround: true, walkPhase: 0, pos: { x: 0, y: 0, z: 0 }, car: { pos: { x: 0, y: 0, z: 0 }, speed: 0, hp: 100 } }, velVec: { x: 0, y: 0, z: 0 }, weather: { mode: 'clear', liveData: { windSpeedMs: 1 } }, fleet: { isAircraft: false }, traffic: {} };
  const sfx = createSfx({ G: () => g, AC: function () { return ctx; }, doc: { hidden: false, addEventListener() {} }, base: 'http://x/', fetchFn, raf: () => 1 }), wait = () => new Promise(r => setTimeout(r, 20));
  sfx.set(true); await wait(); played.length = 0;
  assert.equal(sfx.cue('cuffs', .5, 1, 1, { late: true }), true); assert.equal(played.length, 0, 'no made-up stand-in'); await wait(); assert.deepEqual(played, ['cuffs.mp3'], 'heard as soon as it arrives');
  sfx.hold('bed_roll', .3, 1, 1); await wait(); sfx.hold('bed_roll', .3, 1, 1); t += .02; sfx.tick(); assert.ok(sfx.loops.held_bed_roll.real && sfx.loops.held_bed_roll.g.gain.value === .3);
  // 뒷자리에 탄 차(택시, 순찰차, 구급차)의 엔진과 바닥 소음
  const ag = { slot: 3, active: true, kind: 'sedan', motion: new Float64Array(16) }; g.st.stay = { over: false, ag }; sfx.tick(); assert.ok(sfx.loops.road.g.gain.value > 0, 'road noise in the back seat');
  g.st.stay = { over: true, ag }; sfx.tick(); assert.equal(sfx.loops.road.g.gain.value, 0, 'and none after getting out');
  sfx.set(false); await new Promise(r => setTimeout(r, 700));
}

// ---- 부르는 이름은 모두 목록에 있다 ----
{
  const root = new URL('../public/', import.meta.url), man = JSON.parse(readFileSync(new URL('sfx/manifest.json', root))), bad = [], used = new Set();
  const has = n => { const t = /^(.+)_(\d+)$/.exec(n); return !!(man[n] || ['suit_air', 'door', 'pay'].includes(n) /* sfx.js SAME */ || t && man[t[1]]?.[t[2] - 1]); }; // hit_person_2: hit_person의 둘째 표본
  for (const f of readdirSync(root, { recursive: true })) if (/\.js$/.test(f) && !/^(sfx|music|pad)\b|visit.ikseon/.test(f)) for (const m of readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8').matchAll(/(?:__koopSfx\?\.(?:cue|hold)\?\.|\bK\.cue|\b(?:cue|hold))\('(\w+)'/g)) { used.add(m[1]); if (!m[1].endsWith('_') && !has(m[1])) bad.push(f + ' ' + m[1]); }
  assert.deepEqual([...new Set(bad)], [], 'every cue has a recording'); // music, pad와 ikseon의 cue는 다른 함수다
  for (const n of ['bed_roll', 'latch', 'cuffs', 'cell_open', 'cell_shut', 'taser', 'winch', 'chain', 'reverse_beep', 'shutter_roll', 'bus_bell', 'heart', 'escalator', 'lift_run', 'gate_tap', 'gate_flap', 'metro_door', 'hit_person_2']) assert.ok(used.has(n), n + ' is used');
}
console.log('held sound: ok');
