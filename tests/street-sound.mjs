// 거리 소리: 차 종류와 속도별 크기, 도플러, 좌우, 차 고르기, 바탕음, 음향신호기 파형과 자리 자료, 새와 곤충의 철, 물가 판정, 그리고 가짜 WebAudio 로 돌린 재생기
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createEngineStore } from '../public/sfx/engine-voice.js';
import * as C from '../public/sfx/street-core.js';
import * as Q from '../public/sfx/street-places.js';
import { createStreet } from '../public/sfx/street.js';

// ---- 차 ----
assert.ok(Math.abs(C.tyreLevel(13.9) - 1) < 1e-9 && C.tyreLevel(5) < .25 && C.tyreLevel(13.9, { wet: 1 }) > 1.4, 'tyres grow with speed and on a wet road');
const ev = C.vehicleMix('ev', 3), evFast = C.vehicleMix('ev', 12), car = C.vehicleMix('car', 12);
assert.ok(ev.avas > 0 && ev.engine === 0 && evFast.avas === 0 && evFast.tyre === car.tyre && car.engine > 0, 'an electric car hums below 20 km/h, then only its tyres are heard');
assert.ok(C.vehicleMix('diesel', 0).engine > C.vehicleMix('car', 0).engine && C.vehicleMix('car', 0).tyre === 0, 'a waiting bus idles louder than a car');
assert.ok(Math.abs(C.doppler(20) - 343 / 323) < 1e-9 && C.doppler(-20) < 1 && C.doppler(0) === 1);
assert.ok(C.airCut(5) > 12000 && C.airCut(80) < 4500 && C.airCut(1e4) === 500, 'distance dulls the sound');
assert.ok(C.panOf(10, 0, 1, 0) > .6 && C.panOf(-10, 0, 1, 0) < -.6 && Math.abs(C.panOf(0, 10, 1, 0)) < 1e-9 && C.panOf(10, 0, -1, 0) < 0 && C.panOf(.5, 0, 1, 0) < .2, 'left and right follow the camera');
const agent = (x, v, o = {}) => ({ active: true, kind: 'sedan', motion: Float64Array.from([0, v, 0, 0, x, 0, 4, 1, 0, 0, 0, 0, 0, 0]), ...o });
const A = [agent(60, 14), agent(8, 12), agent(-15, 13), agent(5, 0), agent(20, 10, { active: false }), agent(400, 20)], L0 = { x: 0, y: 1.6, z: 0 };
assert.deepEqual(C.pickVehicles(A, L0, 2).map(p => p[1]), [A[1], A[2]]); assert.equal(C.pickVehicles(A, L0, 9).length, 4, 'inactive and far cars are left out');
{ const p = agent(10, 12), q = agent(-10.5, 12); assert.equal(C.pickVehicles([p, q], L0, 1, { playing: new Set([q]) })[0][1], q, 'a near tie keeps the car already heard'); }

// ---- 바탕 ----
assert.ok(C.roarHour(4) < .5 && C.roarHour(14) === 1 && Math.abs(C.roarHour(23.99) - C.roarHour(0)) < .01, 'quietest before dawn, no jump at midnight');
assert.ok(C.beds({ cars: 60, near: 12, people: 20 }).avenue > .5 && C.beds({ cars: 0 }).roar === 0 && C.beds({ people: 1 }).crowd === 0 && C.beds({ cars: 60, near: 12, people: 20, height: 300 }).crowd === 0);

// ---- 음향신호기: 850 Hz, 1초 울리고 0.5초 쉼 ----
const SR = 16000, w = C.signalWave(SR), power = hz => { let a = 0, b = 0; for (let i = 0; i < SR; i++) { a += w[i] * Math.cos(2 * Math.PI * hz * i / SR); b += w[i] * Math.sin(2 * Math.PI * hz * i / SR); } return Math.hypot(a, b); };
assert.equal(w.length, SR * 1.5); assert.ok(w.slice(SR).every(v => v === 0) && Math.max(...w) > .3 && Math.max(...w) < 1);
assert.ok(power(850) > 10 * power(600) && power(850) > power(1700), '850 Hz base tone');
assert.ok(C.chimeWave(SR).every(v => Math.abs(v) < 1)); assert.equal(C.pressShare(23), 0); assert.ok(C.pressShare(14) > C.pressShare(20));
const bin = readFileSync(new URL('../public/sfx/street/signals.bin', import.meta.url)), S = C.parseSignals(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
assert.ok(S.count > 16000 && bin.length < 40000); assert.equal(C.parseSignals(new ArrayBuffer(8)), null);
{ const x = (126.9921 - 126.978) * 88237.38, z = -(37.5704 - 37.5665) * 110950, n = S.near(x, z, 90); assert.ok(n.length >= 2 && n.every(p => Math.hypot(p[0] - x, p[1] - z) < 90), 'devices at the Jongno 3-ga junction'); assert.equal(S.near(9e5, 0, 90).length, 0); }

// ---- 새, 곤충, 물 ----
const on = (o, k) => C.wildlife({ green: .6, ...o })[k];
assert.ok(on({ hour: 14, doy: 215, tempC: 30 }, 'cicada') > .5 && on({ hour: 14, doy: 355, tempC: 0 }, 'cicada') === 0 && on({ hour: 1, doy: 215, tempC: 28 }, 'cicada') === 0, 'cicadas on summer days only');
assert.ok(on({ hour: 22, doy: 260, tempC: 19 }, 'cricket') > .5 && on({ hour: 22, doy: 20, tempC: -3 }, 'cricket') === 0 && on({ hour: 13, doy: 260, tempC: 24 }, 'cricket') === 0, 'crickets on early autumn nights');
assert.ok(on({ hour: 12, doy: 355 }, 'sparrow') > .5 && on({ hour: 23, doy: 172 }, 'sparrow') === 0 && on({ hour: 12, doy: 120, rain: 1 }, 'song') === 0 && on({ hour: 12, doy: 355 }, 'song') === 0);
assert.ok(C.daylight(7, 355) < .5 && C.daylight(7, 172) === 1, 'December mornings are still dark at 7');
const river = C.findWater((x, z) => z > 20, 0, 0), brook = C.findWater((x, z) => Math.abs(z - 10) < 4, 0, 0), pond = C.findWater((x, z) => Math.hypot(x, z - 10) < 9, 0, 0);
assert.ok(river.wide && !river.stream && river.z > 20); assert.ok(brook.stream && !brook.wide); assert.ok(pond && !pond.stream && !pond.wide, 'a small still pond makes no sound'); assert.equal(C.findWater(() => false, 0, 0), null);

// ---- 재생기: 가짜 WebAudio ----
let t = 1, live = 0; const starts = [];
const param = () => ({ value: 0, setTargetAtTime(v) { assert.ok(Number.isFinite(v), 'finite audio values'); this.value = v; } });
const node = kind => () => ({ kind, connect(n) { return n; }, disconnect() {}, start() { live++; starts.push(this); }, stop() { live--; }, gain: param(), frequency: param(), playbackRate: param(), pan: param(), threshold: param(), ratio: param(), attack: param(), release: param() });
const ctx = { sampleRate: 8000, get currentTime() { return t; }, createGain: node('gain'), createBiquadFilter: node('filter'), createStereoPanner: node('pan'), createDynamicsCompressor: node('comp'), createBufferSource: node('src'), createConvolver: node('echo'), createBuffer: (c, n) => ({ duration: n / 8000, sampleRate: 8000, getChannelData: () => new Float32Array(n) }) };
const asked = new Set(), sample = n => (asked.add(n), { name: n, duration: 2 });
const heads = [{ x: 0, y: 0, z: 0, ped: 0 }], g = { st: { pos: { x: 0, y: 0, z: 0 }, mode: 'walk' }, hour: 14, month: 12, heightAt: () => 0, coverAt: () => 0, camera: { matrixWorld: { elements: [1, 0, 0] } }, weather: { mode: 'clear', liveData: { tempC: 3 } }, npc: { active: [], crowd: [] }, traffic: { agents: [], getSignalState: () => ({ heads }) } };
const make = o => createStreet({ ctx, out: {}, sample, edges: b => [0, b.duration], load: async () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), rnd: () => .1, ...o });
let now = 1000; const s = make(), run = (sec, o) => { for (let i = 0; i < sec * 20; i++) { now += 50; t += .05; s.update(g, now, o); } };
g.traffic.agents = Array.from({ length: 12 }, (_, i) => agent(i * 5 - 30, 12)); run(1);
assert.equal(s.voices.size, 6, 'six cars at most'); assert.equal([...s.voices.values()].every(V => V.tg.gain.value > 0), true);
{ const m = make({ touch: true }); m.update(g, now); assert.equal(m.voices.size, 4, 'four on a phone'); }
// 다가올 때 높고 멀어질 때 낮다
g.traffic.agents = [agent(-30, 15)]; run(1.5); const V = [...s.voices.values()][0], up = V.t.playbackRate.value; g.traffic.agents[0].motion[4] = 28; run(.3); assert.ok(up > V.t.playbackRate.value * 1.05, 'pitch falls as the car passes'); assert.ok(V.p.pan.value > .3);
g.traffic.agents = []; run(.5); assert.equal(s.voices.size, 0);
// 엔진은 실제 녹음의 고리 둘. 여러 대가 같은 파일을 나눠 쓰고, 받는 동안은 타이어만, 못 받으면 예전 고리 하나
{ const table = JSON.parse(readFileSync(new URL('../public/sfx/engines/loops.json', import.meta.url))); let got = [], ok = true;
  const C2 = { ...ctx, decodeAudioData: (a, yes) => yes({ duration: 3 }) }; Object.defineProperty(C2, 'currentTime', { get: () => t });
  const store = () => createEngineStore({ ctx: C2, load: async f => (got.push(f), {}), json: async () => (ok ? table : null) }), tick = () => new Promise(r => setTimeout(r, 5));
  g.traffic.agents = [agent(6, 0), agent(-9, 12), agent(12, 9, { isBus: true, kind: 'coach' }), agent(14, 8, { kind: 'delivery' })]; g.traffic.agents.forEach(a => { a.plate = 1; });
  let e = make({ engines: store() }); const go = () => { for (let i = 0; i < 40; i++) { now += 50; t += .05; e.update(g, now); } };
  go(); assert.ok([...e.voices.values()].every(V => V.kind === 'ev' || !V.e && !V.rec && V.tg), 'tyres first'); await tick(); go();
  const V = [...e.voices.entries()].filter(([, v]) => v.kind !== 'ev'); assert.ok(V.length >= 3);
  for (const [, v] of V) { assert.equal(v.rec.length, 2); assert.ok(v.eg.gain.value > 0 && Math.hypot(...v.rec.map(b => b.g.gain.value)) > .7); }
  assert.equal(new Set(got).size, got.length, 'each file once'); assert.ok(got.length <= 6);
  const before = live; e.dispose(); await new Promise(r => setTimeout(r, 700)); assert.ok(live < before - 6, 'all loops stop');
  ok = false; got = []; e = make({ engines: store() }); go(); await tick(); go(); assert.ok([...e.voices.values()].some(v => v.e && !v.rec && v.kind !== 'ev'), 'the old loop when the recordings are missing'); e.dispose(); g.traffic.agents = []; run(.5); }
// 거리의 차는 차분히 몬다: 시속 50 km 에서 1100 ~ 2000 rpm, 밟으면 높아지고, 같은 속도에서 기어가 오락가락하지 않는다
{ const rpm = (k, v, thr, big, G) => C.streetRev(k, v, thr, big, G).hz * (big ? 20 : 30);
  assert.ok(rpm('car', 13.9, 0) > 1100 && rpm('car', 13.9, 0) < 2000 && rpm('car', 13.9, .8) > rpm('car', 13.9, 0) * 1.2); assert.equal(rpm('car', 0, 0), 750); assert.equal(Math.round(rpm('diesel', 0, 0, true)), 600);
  for (const [k, big] of [['car', false], ['diesel', false], ['diesel', true]]) { const G = {}; let shifts = 0, last = 0; for (let i = 0; i < 400; i++) { C.streetRev(k, 9.5 + Math.sin(i) * .3, .1 + .05 * Math.sin(i * 1.7), big, G); if (i > 5 && G.gear !== last) shifts++; last = G.gear; } assert.ok(shifts < 2, k + ' hunts ' + shifts); for (let v = 0; v < 30; v += .1) assert.ok(C.streetRev(k, v, .5, big, G).hz < 112); } }
// 버스가 서고 떠날 때 문
const b = agent(6, 8, { isBus: true, kind: 'blueBus' }); g.traffic.agents = [b]; run(.5); b.motion[1] = 0; b.motion[2] = 5; run(.5); assert.equal(s.stats.doors, 1); run(1); b.motion[2] = 0; b.motion[1] = 3; run(.5); assert.equal(s.stats.doors, 2, 'doors open once and close once'); g.traffic.agents = [];
// 이웃 발소리는 다리 그림의 반 바퀴마다
const p = { x: 2, z: 2, gaitMode: 1, p: 0 }; g.npc.crowd = [p]; run(.3); const s0 = s.stats.steps; for (let i = 0; i < 40; i++) { p.p += .05; run(.05); } assert.ok(Math.abs(s.stats.steps - s0 - 4) <= 1, 'four steps in two strides'); g.npc.crowd = [];
// 횡단보도: 실제 신호기 옆에서 빨간불이 녹색으로 바뀌면 울리고, 점멸(녹색이 잠깐 꺼짐)에는 이어지고, 빨간불이면 멈춘다
const [dx, dz] = S.near(1244, -430, 90)[0]; g.st.pos.x = dx + 4; g.st.pos.z = dz; heads[0].x = dx; heads[0].z = dz; await new Promise(r => setTimeout(r, 5)); run(1);
const ringing = () => [...s.heard.values()].filter(h => h.src).length; assert.equal(ringing(), 0, 'silent on red');
heads[0].ped = 1; run(1); assert.ok(ringing() >= 1 && ringing() <= 2); for (let i = 0; i < 4; i++) { heads[0].ped = i % 2; run(.45); } assert.ok(ringing() >= 1, 'keeps sounding through the flashing green');
heads[0].ped = 0; run(1.5); assert.equal(ringing(), 0, 'stops on red');
g.hour = 23; heads[0].ped = 1; run(1); assert.equal(ringing(), 0, 'nobody presses the button late at night'); heads[0].ped = 0; g.hour = 14;
// 처음 만났을 때 이미 녹색이면 중간부터 울리지 않는다
{ heads[0].ped = 1; const late = make(); late.update(g, now); await new Promise(r => setTimeout(r, 5)); for (let i = 0; i < 40; i++) { now += 50; t += .05; late.update(g, now); } assert.equal([...late.heard.values()].filter(h => h.src).length, 0); heads[0].ped = 0; }
// 실내와 차 안은 작고 둔하게, 지하철 안은 소리 없음
run(.2); const open = s.bus.gain.value; run(.2, { indoor: true }); assert.ok(s.bus.gain.value < open * .4); g.st.metro = {}; run(.2); assert.equal(s.bus.gain.value, 0); g.st.metro = null;
// 물가
g.coverAt = (x, z) => (z > g.st.pos.z + 10 ? 3 : 1); run(4); assert.ok(s.loops.shore?.g.gain.value > 0 && !s.loops.stream && s.loops.sparrows, 'river shore and birds in the green'); g.coverAt = () => 0; run(12); assert.ok(!s.loops.shore, 'the shore loop stops after leaving');
// 건물: 벽 뒤의 차는 작고 둔하게, 골목은 되울리고, 트인 곳에서는 되울림을 끊는다
const block = (...boxes) => ({ lastRoof: 'kept', roofAt(x, z) { this.lastRoof = null; let y = -Infinity; for (const [x0, x1, z0, z1, top] of boxes) if (x > x0 && x < x1 && z > z0 && z < z1) y = top; return y; }, roadCeilAt: () => Infinity });
{ const wall = block([-40, 40, 6, 16, 20]), ear = { x: 0, y: 1.6, z: 0 };
  assert.equal(Q.blocked(wall, ear, 0, .6, 5), 0); assert.ok(Q.blocked(wall, ear, 0, .6, 30) > .7, 'a building in between'); assert.equal(Q.blocked(wall, ear, 0, .6, -30), 0); assert.equal(Q.blocked(block([-40, 40, 6, 16, 1]), ear, 0, .6, 30), 0, 'a low wall hides nothing');
  assert.equal(wall.lastRoof, 'kept', 'the collider keeps its last roof'); assert.ok(Q.behind(1, 18000).lp < 1000 && Q.behind(0, 5000).lp === 5000 && Q.behind(1, 18000).gain < .4);
  const lane = Q.surround(block([-60, 60, 4, 20, 9], [-60, 60, -20, -4, 9]), 0, 0, 0), plaza = Q.surround(block(), 0, 0, 0); assert.ok(lane.alley > .6 && lane.echo > .5 && lane.side.d < 6 && plaza.echo === 0 && plaza.alley === 0);
  g.traffic.agents = [agent(0, 12)]; g.traffic.agents[0].motion[4] = g.st.pos.x; g.traffic.agents[0].motion[6] = g.st.pos.z + 25; run(1); const a = [...s.voices.values()][0].tg.gain.value;
  const { x, z } = g.st.pos; g.streamer = { collider: block([x - 60, x + 60, z + 4, z + 20, 12], [x - 60, x + 60, z - 20, z - 4, 12]) }; run(2); assert.ok([...s.voices.values()][0].tg.gain.value < a * .45 && s.shade > .5, 'the car behind the block is muffled');
  assert.ok(s.echoes.street.g.gain.value > .1 && s.echoes.street.on); g.streamer = null; run(6); assert.equal(s.echoes.street.on, false, 'the echo is unplugged in the open'); g.traffic.agents = []; }
// 분수와 폭포
{ const mesh = { visible: true, parent: {}, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, g.st.pos.x + 8, 0, g.st.pos.z, 1] } };
  globalThis.__koopJets = new Set([{ mesh, spots: [{ kind: 'jets', x: 0, y: 0, z: 0, r: 1, flow: 40 }, { kind: 'fall', x: 0, y: 0, z: 5, r: 2, flow: 130 }] }]);
  run(4); assert.ok(s.loops.water_jet.g.gain.value > .05 && s.loops.waterfall.g.gain.value > .1); mesh.visible = false; run(12); assert.ok(!s.loops.water_jet && !s.loops.waterfall, 'fountains that are off are silent'); }
s.dispose();

// ---- 장소 ----
assert.ok(Q.marketLevel(20, 14) === 1 && Q.marketLevel(20, 3) === 0 && Q.marketLevel(200, 14) === 0);
assert.ok(Q.playTime(12.5, 3, 12) === 1 && Q.playTime(10, 3, 12) === 0 && Q.playTime(12.5, 0, 12) === 0 && Q.playTime(12.5, 3, 1) === 0 && Q.playTime(12.5, 3, 8, 5) === 0, 'children play in breaks of school days');
assert.equal(Q.zoneDist([0, 0, 1, 0, 60, 40], 0, 0).d, 0); assert.ok(Math.abs(Q.zoneDist([0, 0, 1, 0, 60, 40], 0, 100).d - 78) < 1e-9);
assert.ok(Q.metroOpen(12) && Q.metroOpen(0) && !Q.metroOpen(3)); assert.ok(Q.fanShare(8, 14, 32) > Q.fanShare(4, 14, 15));
{ const e = Q.echoWave(8000, .6, 5); assert.ok(Math.abs(e.reduce((n, v) => n + v * v, 0) - 1) < 1e-3); }
{ const at = (lat, lon) => [(lon - 126.978) * 88237.38, -(lat - 37.5665) * 110950]; assert.equal(Q.signalRate(...at(36.5, 127.26)), .74); assert.equal(Q.signalRate(...at(35.87, 128.6)), .08); assert.equal(Q.signalRate(...at(35.16, 129.06)), .28); assert.equal(Q.signalRate(...at(39.02, 125.75)), 0);
  const [bx, bz] = at(35.16, 129.06); let n = 0; for (let i = 0; i < 4000; i++) if (Q.hasSignal(bx + i * 7, bz + i * 13 % 900)) n++; assert.ok(Math.abs(n / 4000 - .28) < .03, 'the estimated share of junctions');
  // 부산: 추정으로 고른 교차로에서 울리고, 가까우면 안내 말을 한 번 한다
  let i = 0; while (!Q.hasSignal(bx + i, bz)) i++; const said = [], h = { x: bx + i + 4, z: bz, ped: 0, cx: bx + i, cz: bz }, far = { ...g, st: { mode: 'walk', pos: { x: bx + i, y: 0, z: bz } }, coverAt: () => 0, traffic: { agents: [], getSignalState: () => ({ heads: [h] }) } }, b = make({ say: m => said.push(m) });
  const go = async sec => { for (let k = 0; k < sec * 20; k++) { now += 50; t += .05; b.update(far, now); } await new Promise(r => setTimeout(r, 5)); }; await go(1); await go(4); assert.equal(b.lights.length, 1); h.ped = 1; await go(1); assert.equal(b.stats.crossings, 1); await new Promise(r => setTimeout(r, 1500)); assert.deepEqual(said, [Q.GREEN_SAY]); b.dispose(); }

// ---- 파일: 폴더마다 목록과 출처가 맞고 용량 상한 아래 ----
const man = Object.values(JSON.parse(readFileSync(new URL('../public/sfx/manifest.json', import.meta.url)))).flat();
for (const [folder, cap] of [['street', 1e6], ['recorded', 1.1e6]]) {
  const dir = new URL(`../public/sfx/${folder}/`, import.meta.url), files = readdirSync(dir), credits = readFileSync(new URL('LICENSE.txt', dir), 'utf8');
  for (const f of files.filter(f => f.endsWith('.mp3'))) { assert.ok(man.includes(folder + '/' + f), f + ' is used'); assert.ok(credits.includes(f.replace(/_\d+\.mp3$|\.mp3$/, '')), f + ' has a credit'); }
  assert.ok(files.reduce((n, f) => n + statSync(new URL(f, dir)).size, 0) < cap, folder + ' size');
}
console.log('[PASS] street sound: vehicle mix, Doppler, pan, voice limits, beds by hour, acoustic signal tone and official positions, estimated signals and voice outside Seoul, walls and echo, fountains and falls, markets, schools, seasons, water, bus doors, neighbours\' steps, indoor and metro muting, credits');
