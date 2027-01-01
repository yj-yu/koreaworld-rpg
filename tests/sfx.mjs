// 효과음: 걸음 박자, 기어와 회전수, 전기차 경고음, 빗소리 세기, 충돌 세기 계산과, 가짜 WebAudio 로 돌린 재생기(발소리, 엔진, 비, 충돌, 끄기)
import assert from 'node:assert/strict';
import { stepsBetween, gearRpm, engineKind, engineMix, rainLevel, rainShelter, crashLevel, AVAS_MS, groundSurface, windLevel, thunderAt, distGain, impactSound } from '../public/sfx/sfx-core.js';
import { createSfx, sirenOf } from '../public/sfx/sfx.js';

// 걸음: 반 바퀴(π)마다 한 발, 긴 프레임에도 두 발까지
assert.equal(stepsBetween(0, 3), 0); assert.equal(stepsBetween(3, 3.2), 1); assert.equal(stepsBetween(3, 3 + 10 * Math.PI), 2); assert.equal(stepsBetween(5, 4), 0);

// 기어: 속도가 오르면 기어가 오르고, 변속 직후 회전수가 떨어진다
let prev = gearRpm(0, 36);
assert.equal(prev.gear, 1); assert.ok(prev.rpm < .2, 'idle at rest');
let shifts = 0, drop = 0;
for (let v = .5; v <= 40; v += .5) { const g = gearRpm(v, 36); if (g.gear > prev.gear) { shifts++; if (g.rpm < prev.rpm) drop++; } assert.ok(g.gear >= prev.gear && g.rpm >= .12 && g.rpm <= 1); prev = g; }
assert.equal(shifts, 4); assert.equal(drop, 4, 'rpm falls after each upshift');

// 차종: 제원 표의 실제 행
assert.equal(engineKind({ id: 'police_ev', name: '전기 순찰차', kind: 'car' }), 'ev');
assert.equal(engineKind({ id: 'roadster', name: '전기 로드스터', kind: 'car' }), 'ev');
assert.equal(engineKind({ id: 'sedan_mid', name: '서울 중형 택시', kind: 'car' }), 'car');
assert.equal(engineKind({ id: 'scooter_125', name: '125cc 스쿠터', kind: 'moto' }), 'moto');
assert.equal(engineKind({ id: 'firetruck', name: '소방 펌프차', kind: 'bus' }), 'diesel');
assert.equal(engineKind({ id: 'truck_1t', name: '1톤 탑차', kind: 'car' }), 'diesel');
assert.equal(engineKind({ id: 'heli', kind: 'heli' }), 'air');

// 전기차: 엔진 소리 없음, 시속 20 km 아래에서만 경고음
assert.equal(engineMix('ev', 3, 40).gain, 0); assert.ok(engineMix('ev', 3, 40).avas > 0); assert.equal(engineMix('ev', AVAS_MS + .5, 40).avas, 0); assert.equal(engineMix('ev', 0, 40).avas, 0);
// 내연기관: 밟으면 커지고, 같은 기어에서 빠를수록 높다
assert.ok(engineMix('car', 10, 36, 1).gain > engineMix('car', 10, 36, 0).gain);
assert.ok(engineMix('car', 4, 36).rate > engineMix('car', 1, 36).rate);
assert.ok(engineMix('diesel', 5, 28).rate < engineMix('moto', 5, 30).rate, 'diesel lower than scooter');

// 비: 날씨가 비일 때만, 강수량이 많을수록 크게(1 이하)
assert.equal(rainLevel('clear', 5), 0); assert.equal(rainLevel('snow', 5), 0); assert.equal(rainLevel('rain'), .6);
assert.ok(rainLevel('rain', 0.5) < rainLevel('rain', 10) && rainLevel('rain', 100) === 1);
assert.equal(rainShelter(), 1); assert.equal(rainShelter({ roofed: true }), .45); assert.equal(rainShelter({ indoor: true, roofed: true }), .25); assert.equal(rainShelter({ driving: true, roofed: true }), .7);

// 충돌: 살짝 스침은 조용, 7 m/s 이상은 큰 충돌
assert.equal(crashLevel(1), null); assert.equal(crashLevel(4).big, false); assert.equal(crashLevel(9).big, true); assert.ok(crashLevel(40).gain <= 1);


// 발밑, 바람, 천둥, 거리
assert.equal(groundSurface({ cover: 0 }), ''); assert.equal(groundSurface({ cover: 2 }), 'grass'); assert.equal(groundSurface({ cover: 2, ground: false }), '', 'a deck over a park is hard');
assert.equal(groundSurface({ cover: 2, snow: .8 }), 'snow'); assert.equal(groundSurface({ cover: 0, wet: .6 }), 'wet'); assert.equal(groundSurface({ indoor: true, snow: 1 }), 'indoor');
assert.equal(windLevel(3), 0); assert.ok(windLevel(9) > 0 && windLevel(30) === 1); assert.equal(windLevel(2, 'wind'), .5);
const tNear = thunderAt(0), tFar = thunderAt(1); assert.ok(Math.abs(tNear.delay - 700 / 343) < 1e-9 && tFar.delay > 11 && tFar.gain < tNear.gain, 'sound travels at 343 m/s');
assert.equal(distGain(3), 1); assert.ok(distGain(40) < distGain(20)); assert.equal(distGain(300), 0);

// 부딪힌 것별 소리: 가벼운 것도 닿는 속도로 들리고, 넘어가면 넘어지는 소리
assert.equal(impactSound('person', 6).name, 'hit_person'); assert.equal(impactSound('bike', 6).name, 'hit_bike'); assert.equal(impactSound('prop', 4).name, 'hit_prop');
assert.equal(impactSound('lamp', 5).name, 'hit_pole'); assert.equal(impactSound('lamp', 15, true).name, 'pole_fall'); assert.equal(impactSound('signal', 15, true).name, 'pole_fall');
assert.equal(impactSound('tree', 5).name, 'hit_tree'); assert.equal(impactSound('tree', 20, true).name, 'tree_fall');
assert.equal(impactSound('hydrant', 8, true).jet, 6); assert.equal(impactSound('car', 9).name, 'crash_big'); assert.equal(impactSound('car', 4).name, 'crash_small');
assert.equal(impactSound('person', .5), null); assert.ok(impactSound('prop', 14).gain === 1 && impactSound('prop', 2).gain < .5);

// ---- 가짜 WebAudio 재생기 ----
let t = 1, started = 0, live = 0;
const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect(n) { return n; }, disconnect() {}, start() { started++; live++; }, stop() { live--; }, gain: param(), frequency: param(), Q: param(), playbackRate: param(), loop: false, type: '' });
const ctx = { state: 'running', sampleRate: 8000, get currentTime() { return t; }, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, decodeAudioData: (a, ok) => ok({ fake: 1 }) };
globalThis.__koopAC = ctx;
const frames = [];
const st = { mode: 'walk', onGround: true, walkPhase: 0, car: { speed: 0, drift: 0 } };
const game = { st, velVec: { x: 1.4, z: 0 }, weather: { mode: 'clear', liveData: {} }, fleet: { isAircraft: false, currentSpec: { id: 'sedan_mid', name: '서울 중형 택시', kind: 'car', maxSpeed: 36 } }, traffic: {} };
const fetchFn = async () => ({ ok: false });
const sfx = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: false, baseURI: 'http://x/', addEventListener() {} }, base: 'http://x/', fetchFn, raf: f => (frames.push(f), frames.length) });
sfx.set(true);
const step = () => { t += 1 / 60; frames.shift()?.(); };
// Rail loops use the same mixer and the closing chime fires once per dwell.
st.metro={path:{platform:60},z:70,trainAge:-3,trainSpeed:45};
step();
assert.ok(sfx.loops.metro_motor.g.gain.value>0 && sfx.loops.metro_brake.g.gain.value>0);
st.metro.trainAge=8;
st.metro.trainSpeed=0;
const chime=started;
step(); step();
assert.equal(started-chime,3);
for(const k of ['metro_motor','metro_wheels','metro_brake']) assert.equal(sfx.loops[k].g.gain.value,0);
delete st.metro;
// 걷기: 다리 박자마다 소리
let s0 = started; for (let i = 0; i < 10; i++) { st.walkPhase += Math.PI / 2; step(); }
assert.ok(started - s0 >= 4 && started - s0 <= 6, 'five footsteps over ten half-steps ' + (started - s0));
// 비: 고리 하나가 생기고 세기가 맞다
game.weather.mode = 'rain'; game.weather.liveData.precipMm = 10; step();
assert.ok(sfx.loops.rain && Math.abs(sfx.loops.rain.g.gain.value - rainLevel('rain', 10) * .5) < 1e-9);
// 차: 엔진 고리, 속도가 오르면 높아짐, 전기차로 바꾸면 엔진은 줄고 경고음
st.mode = 'drive'; game.velVec = { x: 0, z: 0 };
st.car.speed = 2; step(); const e = sfx.loops.engine_car; assert.ok(e && e.g.gain.value > 0);
st.car.speed = 4; step(); assert.ok(sfx.loops.road.g.gain.value >= 0);
game.fleet.currentSpec = { id: 'suv_ev', name: '전기 SUV', kind: 'car', maxSpeed: 40 }; step();
assert.equal(sfx.loops.engine_car.g.gain.value, 0); assert.ok(sfx.loops.ev_avas.g.gain.value > 0);
// 충돌: 한 번만(0.35초 안 반복 무시)
s0 = started; sfx.hit(9); sfx.hit(9); assert.ok(started - s0 >= 1 && started - s0 <= 2, 'one crash (noise + thump) ' + (started - s0));
sfx.hit(.5); assert.equal(started - s0 <= 2, true);
// 숨은 탭: 전체 소리 0
const sfx2 = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: true, addEventListener() {} }, base: 'http://x/', fetchFn, raf: () => 0 });
sfx2.set(true); sfx2.tick(); assert.equal(Object.keys(sfx2.loops).length, 0, 'nothing runs while hidden');
sfx2.set(false);
// 끄면 고리가 멈추고 새 화면을 예약하지 않는다
sfx.set(false); frames.length = 0; await new Promise(r => setTimeout(r, 700));
assert.equal(Object.keys(sfx.loops).length, 0); sfx.tick(); assert.equal(frames.length, 0);
// 표본: manifest 에 적힌 파일이 모두 있고, 받으면 합성 고리를 표본 고리로 바꾸며 앞뒤 인코더 무음을 뺀다
import { readFileSync, existsSync } from 'node:fs';
const man = JSON.parse(readFileSync(new URL('../public/sfx/manifest.json', import.meta.url)));
for (const [k, fs] of Object.entries(man)) for (const f of fs) assert.ok(existsSync(new URL('../public/sfx/' + f, import.meta.url)), k + ' ' + f);
const pad = 1105, n = 8000 * 3, data = new Float32Array(n + 2 * pad).map((_, i) => (i < pad || i >= n + pad ? 0 : Math.sin(i / 3) * .3));
ctx.decodeAudioData = (a, ok) => ok({ duration: data.length / 8000, sampleRate: 8000, getChannelData: () => data });
const fetchMan = async u => ({ ok: true, json: async () => man, arrayBuffer: async () => new ArrayBuffer(4) });
const fr = [], sfx3 = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: false, addEventListener() {} }, base: 'http://x/', fetchFn: fetchMan, raf: f => (fr.push(f), 1) });
game.weather.mode = 'rain'; st.mode = 'walk'; sfx3.set(true); fr.shift()?.(); await new Promise(r => setTimeout(r, 20)); fr.shift()?.();
const R = sfx3.loops.rain; assert.ok(R.real, 'rain loop switched to the sample');
assert.ok(Math.abs(R.src.loopStart - pad / 8000) < 1e-3 && Math.abs(R.src.loopEnd - (n + pad) / 8000) < 2e-3, 'encoder padding trimmed');
sfx3.set(false);
// 장면: 어떤 표본을 처음 부르는지로 확인(이름마다 파일 하나인 가짜 목록)
const asked = [], names = ['step_grass', 'step_snow', 'step_indoor', 'step_walk', 'thunder', 'door_close', 'engine_start', 'moto_start', 'splash', 'swim', 'heli', 'plane', 'explosion', 'fire', 'wind', 'bike', 'rain'];
const man2 = Object.fromEntries([...names, 'hit_person', 'hit_pole', 'pole_fall', 'hydrant', 'water_jet', 'bus_door', 'chute_open', 'heli_outside', 'tyres', 'engine_car', 'shutter', 'engine_diesel', 'door_open', 'siren_ambulance', 'siren_police', 'horn', 'note'].map(n => [n, [n + '.mp3']])); // 켤 때 미리 받으므로 처음부터 다 적음
const fetchLog = async u => { const f = String(u).split('/').pop(); if (f !== 'manifest.json') asked.push(f.replace('.mp3', '')); return { ok: true, json: async () => man2, arrayBuffer: async () => new ArrayBuffer(4) }; };
const g4 = { st: { mode: 'walk', onGround: true, walkPhase: 0, pos: { x: 0, y: 0, z: 0 }, vy: 0, car: { speed: 0, drift: 0, hp: 100, pos: { x: 0, y: 0, z: 0 } } }, velVec: { x: 1.4, y: 0, z: 0 }, heightAt: () => 0, coverAt: () => 2,
  weather: { mode: 'clear', liveData: { windSpeedMs: 2 }, flash: 0, snowCover: 0, wetCover: 0 }, fleet: { isAircraft: false, currentSpec: { id: 'sedan_mid', name: 'x', kind: 'car', maxSpeed: 36 } }, traffic: {} };
const f4 = [], body = { classList: { has: new Set(), contains(c) { return this.has.has(c); } } };
const sfx4 = createSfx({ G: () => g4, AC: function () { return ctx; }, doc: { hidden: false, body, addEventListener() {} }, base: 'http://x/', fetchFn: fetchLog, raf: f => (f4.push(f), 1) });
sfx4.set(true); const run4 = async (k = 1) => { for (let i = 0; i < k; i++) { t += 1 / 60; f4.shift()?.(); } await new Promise(r => setTimeout(r, 5)); };
const S = g4.st; await run4();
S.walkPhase += 4; await run4(); assert.ok(asked.includes('step_grass'), 'park grass steps');
g4.weather.snowCover = .9; S.walkPhase += 4; await run4(); assert.ok(asked.includes('step_snow'));
g4.weather.snowCover = 0; body.classList.has.add('ci-inside'); g4.weather.mode = 'rain'; S.walkPhase += 4; await run4(); assert.ok(asked.includes('step_indoor'));
assert.ok(Math.abs(sfx4.loops.rain.g.gain.value - rainLevel('rain') * .25 * .5) < 1e-9, 'rain muffled indoors');
const roofMarker = {}; let roofTop = 4, deckBottom = Infinity;
const collider = { lastRoof: roofMarker,
  roofAt(_x, _z, y, step = .6) { this.lastRoof = { top: roofTop }; return roofTop <= y + step ? roofTop : -Infinity; },
  roadCeilAt: () => deckBottom };
body.classList.has.clear(); g4.weather.mode = 'rain'; g4.streamer = { collider }; await run4();
assert.ok(Math.abs(sfx4.loops.rain.g.gain.value - rainLevel('rain') * .45 * .5) < 1e-9, 'rain muffled below an overhead roof');
assert.equal(collider.lastRoof, roofMarker, 'roof check preserves the movement collider scratch value');
roofTop = -Infinity; deckBottom = 4; S.pos.x = 6; await run4(); assert.ok(Math.abs(sfx4.loops.rain.g.gain.value - rainLevel('rain') * .45 * .5) < 1e-9, 'rain muffled under an elevated road deck');
deckBottom = Infinity; S.pos.x = 9; await run4(); assert.ok(Math.abs(sfx4.loops.rain.g.gain.value - rainLevel('rain') * .5) < 1e-9, 'rain returns to outdoor level after leaving cover');
g4.weather.mode = 'clear';
g4.weather.liveData.windSpeedMs = 12; await run4(); assert.ok(sfx4.loops.wind.g.gain.value > 0, 'wind loop'); g4.weather.liveData.windSpeedMs = 2; await run4(); assert.equal(sfx4.loops.wind.g.gain.value, 0);
g4.weather.flash = .8; await run4(); assert.ok(asked.includes('thunder')); await run4(); const s4 = started; await run4(2); assert.equal(started, s4, 'one thunder per flash, none while it stays lit'); g4.weather.flash = 0; await run4();
S.mode = 'drive'; g4.velVec = { x: 0, y: 0, z: 0 }; await run4(); assert.ok(asked.includes('door_close') && asked.includes('engine_start'), 'door then ignition');
S.mode = 'walk'; await run4(); g4.fleet.currentSpec = { id: 'scooter_125', kind: 'moto', maxSpeed: 30 }; S.mode = 'drive'; await run4(); assert.ok(asked.includes('moto_start'));
S.mode = 'walk'; await run4(); g4.fleet = { isAircraft: true, currentSpec: { id: 'heli', kind: 'heli', maxSpeed: 74 } }; S.mode = 'drive'; await run4(); assert.ok(sfx4.loops.heli.g.gain.value > 0 && asked.includes('heli'));
S.mode = 'walk'; g4.fleet = { isAircraft: false, currentSpec: { id: 'sedan_mid', kind: 'car', maxSpeed: 36 } }; await run4(); assert.equal(sfx4.loops.heli.g.gain.value, 0, 'rotor stops on leaving');
S.vy = -8; await run4(); S.swimP = { on: true, ph: .9 }; g4.velVec = { x: 1, y: 0, z: 0 }; await run4(); assert.ok(asked.includes('splash'), 'splash on entry');
S.swimP = { on: true, ph: .1 }; await run4(); assert.ok(asked.includes('swim'), 'stroke when the arm cycle wraps'); S.swimP = null;
S.bike = true; g4.velVec = { x: 5, y: 0, z: 0 }; await run4(); assert.ok(sfx4.loops.bike.g.gain.value > 0); S.bike = false; await run4(); assert.equal(sfx4.loops.bike.g.gain.value, 0);
S.car.pos = { x: 30, y: 0, z: 0 }; S.car.hp = 0; S.car.wrecked = true; S.car.fire = 1; await run4(); assert.ok(asked.includes('explosion') && sfx4.loops.fire.g.gain.value > 0, 'explosion and fire near the wreck');
S.car.pos = { x: 500, y: 0, z: 0 }; await run4(); assert.equal(sfx4.loops.fire.g.gain.value, 0, 'far fire is silent');
S.car.pos = { x: 30, y: 0, z: 0 }; await run4(); assert.ok(sfx4.loops.fire.g.gain.value > 0, 'fire is heard again nearby');
S.car.fire = 0; await run4(); assert.equal(sfx4.loops.fire.g.gain.value, 0, 'a burnt-out wreck is silent');
const nmap = ['hit_person', 'hit_pole', 'pole_fall', 'hydrant', 'water_jet']; Object.assign(man2, Object.fromEntries(nmap.map(n => [n, [n + '.mp3']])));
S.mode = 'walk'; S.car.wrecked = false; S.car.hp = 100; S.car.pos = { x: 0, y: 0, z: 0 };
sfx4.impact('person', 6, 3, 0); await run4(); assert.ok(asked.includes('hit_person'), 'pedestrian thud');
const s5 = started; sfx4.impact('person', 6, 3, 0); assert.equal(started, s5, 'same kind once per 0.25 s'); sfx4.hit(6); assert.equal(started, s5, 'no second car crash on top');
sfx4.impact('lamp', 16, 2, 0, true); await run4(); assert.ok(asked.includes('pole_fall'));
sfx4.impact('hydrant', 9, 5, 0, true); await run4(2); assert.ok(asked.includes('hydrant') && sfx4.loops.water_jet.g.gain.value > 0, 'hydrant burst then running water');
// 버스, 낙하산, 경찰 헬기, 지나가는 차, 다른 모듈의 cue
Object.assign(man2, Object.fromEntries(['bus_door', 'chute_open', 'heli_outside', 'shutter', 'engine_diesel', 'door_open'].map(n => [n, [n + '.mp3']])));
g4.velVec = { x: 0, y: 0, z: 0 }; S.swimP = null; await run4();
g4.traffic = { riding: { lineNo: '143' } }; await run4(); assert.ok(asked.includes('bus_door') && sfx4.loops.engine_diesel.g.gain.value > 0, 'bus door and diesel inside');
g4.traffic = {}; await run4(); assert.equal(sfx4.loops.engine_diesel.g.gain.value, 0, 'off the bus');
g4.fleet.paraOpen = true; await run4(); assert.ok(asked.includes('chute_open') && sfx4.loops.wind.g.gain.value >= .15 - 1e-9, 'canopy and wind'); g4.fleet.paraOpen = false; await run4();
const heli = { name: 'police-heli', visible: true, position: { x: 0, y: 80, z: 0 } }, farHeli = { name: 'air-ambulance', visible: true, position: { x: 650, y: 80, z: 0 } }; g4.scene = { children: [farHeli, heli], getObjectByName: () => null }; await new Promise(r => setTimeout(r, 2100)); await run4(2); // 장면 검색은 2초에 한 번
assert.ok(sfx4.loops.heli_outside.g.gain.value > .1, 'the nearest helicopter, overhead'); heli.visible = farHeli.visible = false; await run4(); assert.equal(sfx4.loops.heli_outside.g.gain.value, 0);
g4.traffic = { agents: [{ active: true, kind: 'sedan', motion: Float64Array.from([0, 10, 0, 0, 8, 0, 0, 1, 0, 0, 0, 0, 0, 0]) }] }; await new Promise(r => setTimeout(r, 300)); await run4(2); await new Promise(r => setTimeout(r, 300)); await run4(2);
for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 80)); await run4(2); } // 엔진 녹음을 못 받은 것을 안 뒤에 예전 고리를 받는다
const passing = [...sfx4.street.voices.values()][0]; assert.ok(passing.tg.gain.value > 0 && passing.eg.gain.value > 0, 'a car going past');
g4.traffic.agents[0].motion[4] = 300; await new Promise(r => setTimeout(r, 300)); await run4(2); assert.equal(sfx4.street.voices.size, 0, 'gone once out of earshot'); g4.traffic = {};
sfx4.cue('shutter'); await run4(); assert.ok(asked.includes('shutter'));
S.mode = 'walk'; await run4(); sfx4.cue('door_open'); sfx4.cue('door_close'); const s6 = started; S.mode = 'drive'; await run4(); assert.equal(started - s6 <= 2, true, 'no second door right after a carjack');
// 사이렌: 출동 중인 구급차와 쫓는 순찰차는 종류마다 하나씩 거리만큼 들리고, 도착해 quiet이 되거나 불을 끄면 멎는다
const amb = { slot: 1, active: true, kind: 'ambulance', sr: true, motion: Float64Array.from([0, 12, 0, 0, 120, 0, 0, 0, 0, 0, 0, 0, 0, 0]) }, cop = { slot: 2, active: true, kind: 'police', pursuit: true, motion: Float64Array.from([0, 15, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0]) };
const look = async () => { await new Promise(r => setTimeout(r, 300)); await run4(2); await run4(2); return ['ambulance', 'police'].map(k => sfx4.loops['siren_' + k]?.g.gain.value || 0); };
const m0 = S.mode; S.mode = 'walk'; g4.traffic = { agents: [amb, cop] }; const [aw, pw] = await look();
assert.ok(aw > .03 && pw > aw, `the nearer siren is louder ${aw} ${pw}`); assert.ok(asked.includes('siren_ambulance') && asked.includes('siren_police'));
S.stay = { over: false, ag: amb }; amb.motion[4] = S.pos.x; const [inside] = await look(); assert.ok(inside > .1 && inside < .4, 'the siren of the ambulance that carries me, through the roof'); S.stay = null;
assert.equal(sirenOf({ kind: 'tow', sr: true }), 'siren_tow'); assert.equal(sirenOf({ kind: 'ambulance' }), null);
amb.quiet = true; cop.pursuit = false; assert.deepEqual(await look(), [0, 0], 'silent on arrival and after the chase'); g4.traffic = {}; S.mode = m0;
// 다른 모듈의 합성음 바꾸기: 표본이 있으면 소리 내고 참, 효과음을 끄면 거짓(그쪽 합성음)
assert.ok(sfx4.cue('horn', .5, undefined, undefined, { own: true }), 'recorded horn');
assert.ok(sfx4.cue('note', .5, undefined, undefined, { own: true, rate: 1.5 }));
assert.equal(sfx4.cue('no_such_sound', .5, undefined, undefined, { own: true }), false, 'unknown sound leaves the caller its synth');
sfx4.set(false); assert.equal(sfx4.cue('horn', .5, undefined, undefined, { own: true }), false, 'sound effects off');
console.log('[PASS] sfx: grass, snow and indoor steps, indoor rain, wind, one thunder per flash, door and ignition, scooter start, rotor, splash and strokes, bike chain, explosion and fire by distance, pedestrian, pole and hydrant impacts, bus, parachute, police helicopter, passing cars and cues, sirens by distance, recorded replacements');
console.log('[PASS] sfx: samples listed in the manifest exist and replace synth loops without padding gaps');
console.log('[PASS] sfx: steps follow the leg swing, 4 upshifts with rpm drops, EV warning under 20 km/h, rain scales with mm/h, crash once per 0.35 s, hidden tab and off stop everything');
