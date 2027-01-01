// 직접 모는 차의 엔진 소리(public/sfx/engine-voice.js): 회전수와 페달로 고른 고리의 크기, 위상이 어긋나지 않는 재생, 못 받았을 때, 파일과 출처.
// node tests/engine-voice.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NOTE, firing, bandGains, createEngineVoice } from '../public/sfx/engine-voice.js';
import { engineMix } from '../public/sfx/sfx-core.js';
import { electric } from '../public/traffic-ext/exhaust.js';
import { createSfx } from '../public/sfx/sfx.js';

const dir = 'public/sfx/engines/', table = JSON.parse(fs.readFileSync(dir + 'loops.json'));
// 점화음: 공회전부터 최고 회전까지 오르고, 디젤은 휘발유보다 낮게 돈다
for (const kind of Object.keys(NOTE)) { let last = 0; for (let r = .12; r <= 1; r += .02) { const hz = firing(kind, r); assert.ok(hz > last); last = hz; } assert.ok(Math.abs(firing(kind, .12) - NOTE[kind][0]) < .01); }
assert.ok(firing('diesel', 1) < firing('car', 1));
// 어느 회전수, 어느 페달에서도 소리가 비거나 튀지 않고, 회전수가 조금 바뀔 때 크기가 갑자기 바뀌지 않는다
for (const kind of Object.keys(NOTE)) for (const load of [0, .3, 1]) {
  let last = null;
  for (let r = .08; r <= 1; r += .005) {
    const hz = firing(kind, r), g = bandGains(table[kind], hz, load, []), power = Math.hypot(...g);
    assert.ok(power > .7 && power < 1.35, `${kind} ${load} ${r.toFixed(2)} ${power}`);
    if (last) g.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < .2, 'no jump'));
    last = g;
    // 크게 들리는 고리는 두 배 넘게 빠르거나 느리게 돌리지 않는다
    g.forEach((v, i) => { const rate = hz / table[kind][i].hz; if (v > .6) assert.ok(rate > .5 && rate < 2, `${kind} ${table[kind][i].file} ${rate.toFixed(2)}`); });
  }
}
// 밟으면 밟은 녹음, 떼면 뗀 녹음
for (const [load, other] of [[1, 0], [0, 1]]) { const g = bandGains(table.car, 110, load); table.car.forEach((b, i) => { if (b.load === other) assert.equal(g[i], 0); }); assert.ok(Math.max(...g) > .5); }

// 재생: 모두 같은 순간, 고리의 같은 위상에서 시작하고 늘 같은 비율로 돈다
let t = 1; const made = [], param = () => ({ value: 0, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; } });
const ctx = { state: 'running', sampleRate: 8000, get currentTime() { return t; }, destination: {},
  createGain: () => ({ gain: param(), connect: n => n, disconnect() {} }), createBufferSource: () => { const s = { playbackRate: param(), connect: n => n, disconnect() {}, start(...a) { s.at = a; }, stop(a) { s.end = a; } }; made.push(s); return s; },
  decodeAudioData: (a, ok) => ok({ duration: a.len }) };
const byFile = Object.fromEntries(Object.values(table).flat?.().filter(b => b?.file).map(b => [b.file, b]));
const ramp = (p, v) => p.setTargetAtTime(v), wait = () => new Promise(r => setTimeout(r, 10));
let fail = false, asked = 0;
const voice = (extra = 0) => createEngineVoice({ ctx, ramp, out: () => ctx.destination, json: async () => (fail ? null : table), load: async f => { asked++; return { len: byFile[f.split('/').pop()].len + .16 + extra }; } });
let V = voice();
assert.equal(V.play('car', .5, 1, .3), false, 'the old loop until the recordings are here'); await wait();
assert.equal(asked, table.car.length, 'only this kind is fetched'); assert.equal(V.play('car', .5, 1, .3), true);
assert.equal(made.length, table.car.length); assert.ok(made.every(s => s.at[0] === made[0].at[0] && s.loop));
made.forEach((s, i) => { assert.ok(Math.abs(s.loopEnd - s.loopStart - table.car[i].len) < 1e-9); assert.equal(s.at[1], s.loopStart); assert.ok(Math.abs(s.playbackRate.value * table.car[i].hz - firing('car', .5)) < 1e-9, 'one firing note'); });
V.play('car', .8, 0, .3); assert.equal(made.length, table.car.length, 'keeps its voices'); assert.ok(V.live.gains.some(g => g > .1));
V.quiet(); assert.ok(made.every(s => s.end > t)); assert.equal(V.live, null); V.quiet();
assert.equal(V.play('car', .2, 0, .3), true); assert.equal(made.length, table.car.length * 2, 'starts again after getting back in');
made.length = 0; V = voice(.05); V.play('moto', .2, 0, 1); await wait(); V.play('moto', .2, 0, 1); assert.ok(made.every(s => Math.abs(s.loopStart - .08 - 1105 / 32000) < 1e-9), 'skips the encoder silence where the browser kept it');
fail = true; V = voice(); V.play('car', .2, 0, 1); await wait(); assert.equal(V.play('car', .2, 0, 1), false);

// sfx.js: 녹음이 오면 예전 고리는 조용해지고, 내리면 엔진이 멎는다
{
  fail = false; const full = () => ({ ...param(), setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }), node = () => ({ ...ctx.createGain(), start() {}, stop() {}, frequency: full(), Q: full(), playbackRate: full(), gain: full() });
  const C = { ...ctx, state: 'running', createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), decodeAudioData: (a, ok) => ok({ duration: 2, sampleRate: 8000, getChannelData: () => new Float32Array(16000) }) };
  Object.defineProperty(C, 'currentTime', { get: () => t }); globalThis.__koopAC = C;
  const st = { mode: 'drive', onGround: true, walkPhase: 0, car: { speed: 9, drift: 0 } }, game = { st, velVec: { x: 0, z: 0 }, weather: { mode: 'clear', liveData: {} }, fleet: { isAircraft: false, motion: { thr: 1, shift: 0, rpm: .6, slide: 0, spin: 0 }, currentSpec: { id: 'sedan_mid', name: '', kind: 'car', maxSpeed: 36 } }, traffic: {} };
  const fr = [], S = createSfx({ G: () => game, AC: function () { return C; }, doc: { hidden: false, baseURI: 'http://x/', addEventListener() {} }, base: 'http://x/', raf: f => fr.push(f), fetchFn: async u => (/engines/.test(u) ? { ok: true, json: async () => table, arrayBuffer: async () => new ArrayBuffer(4) } : { ok: false }) });
  S.set(true); const step = () => { t += 1 / 60; fr.shift()?.(); };
  step(); assert.ok(S.loops.engine_car.g.gain.value > 0); await wait(); step();
  assert.equal(S.loops.engine_car.g.gain.value, 0); assert.equal(S.engine.live.kind, 'car');
  st.mode = 'walk'; step(); assert.equal(S.engine.live, null);
  // 버스를 타면 그 버스의 속도로 고른 디젤 소리, 전기 버스면 엔진 소리가 없다
  const bus = { active: true, isBus: true, kind: 'blueBus', slot: 0, motion: Float64Array.from([0, 10, 0, 0, 0, 0, 0, 1, 0]) }; for (bus.slot = 0; electric(bus); bus.slot++);
  const ev = { ...bus }; for (ev.slot = 0; !electric(ev); ev.slot++); st.pos = { x: 0, y: 0, z: 0 };
  const wait2 = async () => { for (let i = 0; i < 4; i++) { step(); await new Promise(r => setTimeout(r, 90)); } step(); };
  game.traffic = { riding: { lineNo: '1' }, agents: [bus] }; await wait2(); assert.equal(S.engine.live?.kind, 'diesel'); assert.equal(S.loops.engine_diesel?.g.gain.value || 0, 0);
  game.traffic.agents = [ev]; await wait2(); assert.equal(S.engine.live, null, 'an electric bus'); assert.equal(S.loops.engine_diesel?.g.gain.value || 0, 0);
  S.set(false);
}
const m = engineMix('car', 10, 36, .4, .5); assert.equal(m.rpm, .5); assert.equal(m.throttle, .4);

// 파일: 목록과 폴더가 맞고, 출처가 적혀 있고, 용량 상한 아래
const files = fs.readdirSync(dir).filter(f => f.endsWith('.mp3')), credits = fs.readFileSync(dir + 'LICENSE.txt', 'utf8');
assert.deepEqual(files.sort(), Object.keys(byFile).sort());
for (const f of files) assert.ok(credits.includes(f.replace(/_\d\.mp3$|\.mp3$/, '')), f + ' has a credit');
assert.ok(files.reduce((n, f) => n + fs.statSync(dir + f).size, 0) < 400e3);
console.log('[PASS] engine voice: recorded loops by engine speed and pedal, one firing note without cancelling, fallback, stop, credits');
