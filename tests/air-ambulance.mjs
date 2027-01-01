// 응급헬기(public/traffic-ext/air-rules.js, air-ambulance.js, ambulance.js의 kit): 언제 뜨나, 어디에 내리나, 내려서 태우기와 줄로 끌어올리기의 처음부터 병원까지.
// The air ambulance: when it flies, where it lands, and a whole visit both ways, landing and hoist, to the hospital's helipad.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { grounded, flies, byRoad, byAir, sooner, landing, hoistSpot, NEAR, FAR, HOVER } from '../public/traffic-ext/air-rules.js';
import { createService } from '../public/traffic-ext/ambulance.js';
import { witness } from '../public/life/witness.js';
import { createCasualties } from '../public/life/casualties.js';

const whole = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
// ---- 병원 목록 ----
const data = JSON.parse(fs.readFileSync('public/data/bases/heli.json', 'utf8')).heli;
{
  const doctors = data.filter(r => r[3] === 'doctor'); assert.equal(doctors.length, 8, '닥터헬기는 8곳'); assert.deepEqual(data.filter(r => r[4]).map(r => r[0]), ['아주대학교병원'], '24시간');
  for (const [name, x, z, , , ex, ez, grade] of data) assert.ok(Math.hypot(x - ex, z - ez) < 230 && grade <= 2, `${name}: 헬기장이 병원 안에 있고 큰 응급의료센터다`);
  assert.equal(new Set(data.map(r => r[0])).size, data.length);
}
// ---- 언제 ----
{
  assert.equal(grounded(null), ''); assert.equal(grounded({ mode: 'clear' }), ''); assert.equal(grounded({ mode: 'snow' }), 'snow'); assert.equal(grounded({ mode: 'haze', foggy: true }), 'fog'); assert.equal(grounded({ mode: 'haze' }), '');
  assert.equal(grounded({ mode: 'rain' }), 'rain'); assert.equal(grounded({ mode: 'rain', liveData: { live: true, precipMm: 1 } }), '', '약한 비'); assert.equal(grounded({ mode: 'wind', liveData: { live: true, windSpeedMs: 9 } }), ''); assert.equal(grounded({ mode: 'wind', liveData: { live: true, windSpeedMs: 16 } }), 'wind');
  assert.ok(flies({ kind: 'doctor' }, false) && !flies({ kind: 'doctor' }, true) && flies({ kind: 'doctor', all: true }, true) && flies({ kind: '119' }, true));
  assert.ok(!sooner(300, false, byRoad(300)), '병원 코앞은 구급차'); assert.ok(sooner(5000, false, byRoad(2000))); assert.ok(sooner(5000, true, byRoad(2000))); assert.ok(!sooner(60000, false, byRoad(3000)), '헬기 병원이 너무 멀다'); assert.ok(sooner(90000, true, Infinity), '섬'); assert.ok(byAir(9000, true) > byAir(9000));
}
// ---- 어디에 ----
const flat = { open: () => true, road: () => false, cover: () => 0, ground: () => 0, roof: () => -Infinity, over: () => -Infinity, free: () => true, *way() { return true; } };
{
  const p = { x: 5, y: 0, z: 9, yaw: 0 }, s = whole(landing(p, flat)), d = Math.hypot(s.x - 5, s.z - 9); assert.ok(d >= NEAR - .01 && d < NEAR + 1);
  assert.ok(Math.abs(Math.cos(s.yaw) * d - (5 - s.x)) < 1e-6 && Math.abs(-Math.sin(s.yaw) * d - (9 - s.z)) < 1e-6, '왼쪽 문이 환자를 본다');
  const east = whole(landing(p, { ...flat, road: x => x < 20 })); assert.ok(east.x > 28.9 && Math.hypot(east.x - 5, east.z - 9) <= FAR, '차도에는 내리지 않는다');
  for (const bad of [{ open: () => false }, { road: () => true }, { cover: () => 3 }, { cover: () => 1 }, { ground: (x, z) => x * .3 }, { *way() { return false; } }]) assert.equal(whole(landing(p, { ...flat, ...bad })), null, Object.keys(bad)[0]);
  const h = hoistSpot(p, flat); assert.equal(h.hover, HOVER[0]); assert.ok(Math.abs(Math.hypot(h.load[0] - 5, h.load[1] - 9) - 1.05) < 1e-9);
  assert.equal(hoistSpot(p, { ...flat, roof: x => x > 10 ? 30 : -Infinity }).hover, 39, '둘레 지붕보다 높이 뜬다'); assert.equal(hoistSpot(p, { ...flat, roof: x => x > 10 ? 90 : -Infinity }), null, '높은 건물 사이');
  assert.equal(hoistSpot(p, { ...flat, roof: () => 3 }), null, '지붕 밑'); assert.equal(hoistSpot(p, { ...flat, over: () => 6 }), null, '고가 밑'); assert.equal(hoistSpot(p, { ...flat, free: () => false }), null);
}
// ---- 처음부터 병원까지 ----
const seen = new Set(), doc = globalThis.document; globalThis.document ??= { baseURI: 'http://x/', body: null, head: null, getElementById: () => null };
globalThis.fetch = async u => { const craft = /craft\/[\w-]+\.bin$/.exec(String(u)); if (craft) { seen.add(craft[0].slice(6, -4)); return new Response(fs.readFileSync('public/' + craft[0])); } assert.match(String(u), /heli\.json$/); return { ok: true, json: async () => ({ heli: [['시험병원', 3000, 0, 'doctor', 0, 3040, 0, 1], ['먼병원', 0, 90000, '119', 0, 0, 90000, 1]] }) }; };
async function visit({ road = () => -Infinity, night = 0, weather = { mode: 'clear' }, hospital = 2500, stop = 0, roof = () => -Infinity }) {
  const C = globalThis.__koopCasualties = createCasualties(), log = [], toasts = [], acts = new Set(); seen.clear(); witness.calls.clear();
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start(name) { acts.add(name); return { g: { name } }; } } });
  const P = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, st = { mode: 'walk', pos: P, camYaw: 0, camDist: 5, seat: null };
  globalThis.__game = { avatar: { makeDouble: async () => body() }, st, weather, coverAt: () => 0, teleport() {} };
  const calls = [], dispatch = { why: '', free: () => true, call(o) { calls.push(o); dispatch.why = 'busy'; return null; }, nearest: () => hospital ? { d: hospital } : null };
  const scene = new THREE.Scene(), coll = { push: () => false, hits: () => false, roofAt: roof, roadAt: road };
  const S = createService({ THREE, scene, st, dispatch, toast: x => toasts.push(x), agents: [], coll, surf: () => 0, ground: () => 0, night: () => night, asset: p => p, veil() {} });
  let er = null; C.on(ev => log.push(ev)); const e = C.collapse({ who: 'player', key: 'player', pos: { x: 0, y: 0, z: 0, yaw: .7 } });
  let t = 0, late = 5000 /* 교통의 시계는 헬기의 시계와 다르다 */, top = 0, draws = 0, there = 0, phase = [], fast = 0, last = null, jump = 0;
  const go = async (sec, until) => { for (let i = 0; i < sec * 30 && !until?.(); i++) {
    t += 1 / 30; C.step(1 / 30); witness.step(1 / 30); S.frame(1 / 30, t + late, () => {}); st.seat?.(1 / 30); const A = S.air, H = A?.H;
    if (H?.on) { if (phase.at(-1) !== H.phase) phase.push(H.phase); fast = Math.max(fast, Math.hypot(H.vx, H.vz)); if (last) jump = Math.max(jump, Math.hypot(H.x - last[0], H.y - last[1], H.z - last[2])); last = [H.x, H.y, H.z]; }
    if (A?.run?.state === 'there' && !there) there = t; if (e.bed) top = Math.max(top, e.bed.y); let n = 0; scene.traverseVisible(o => { if (o.isMesh || o.isLineSegments) n++; }); draws = Math.max(draws, n);
    if (i % 15 === 0) await new Promise(r => setImmediate(r)); } };
  if (stop) { await go(200, () => there); await go(stop); P.x = 900; await go(3); } else await go(320, () => calls.length || S.air?.H.phase === 'parked');
  const r = { calls, log, toasts, acts, t, there, top, phase, fast, jump, draws, P: { ...P }, hp: C.hp('player'), e, stats: S.air?.stats, why: S.air?.why }; await go(1); S.dispose(); r.left = scene.children.length; void er; return r;
}
{ // 빈터: 내려서 들것으로 태우고 병원 헬기장에 내린다
  const r = await visit({}); assert.deepEqual(r.log.slice(0, 4), ['down', 'claimed', 'treating', 'gone'], r.why); assert.deepEqual(r.phase, ['come', 'down', 'sit', 'up', 'pad', 'parked']); assert.equal(r.stats.land, 1); assert.equal(r.calls.length, 0, '구급차는 부르지 않는다');
  assert.ok(r.there < 100, `${r.there.toFixed(0)} s 뒤에 내렸다`); assert.ok(r.t < 270, `${r.t.toFixed(0)} s 뒤 병원`); assert.ok(Math.abs(r.P.x - 3000) < 3 && Math.abs(r.P.z) < 3, '플레이어도 헬기장에 있다'); assert.ok(r.fast > 40 && r.fast <= 73 && r.jump < 3, `${r.fast} ${r.jump}`);
  for (const a of ['open_door', 'push_bed', 'tend']) assert.ok(r.acts.has(a), a); assert.ok(seen.has('heli-medic')); assert.equal(r.left, 0, '아무것도 남지 않는다'); console.log(`landing: there ${r.there.toFixed(0)} s, hospital ${r.t.toFixed(0)} s`);
}
{ // 온통 차도: 위에 떠서 줄로
  const r = await visit({ road: () => 0 }); assert.deepEqual(r.log.slice(0, 4), ['down', 'claimed', 'treating', 'gone'], r.why); assert.deepEqual(r.phase, ['come', 'hover', 'up', 'pad', 'parked']); assert.equal(r.stats.hoist, 1); assert.ok(r.acts.has('hold_at') && r.acts.has('tend')); assert.ok(Math.abs(r.P.x - 3000) < 3); assert.ok(r.t < 270); assert.equal(r.left, 0); console.log(`hoist: there ${r.there.toFixed(0)} s, hospital ${r.t.toFixed(0)} s`);
}
for (const [name, o, why] of [['눈', { weather: { mode: 'snow' } }, 'snow'], ['병원 코앞', { hospital: 300 }, 'road'], ['밤, 차도', { night: 1, road: () => 0, hospital: 50000 }, 'night'], ['처마 밑', { road: () => 0, roof: () => 4 }, 'space']]) { const r = await visit(o); assert.ok(r.calls.length, `${name}: 구급차를 부른다`); assert.equal(r.why, why, name); }
for (const stop of [3, 20]) { const r = await visit({ road: () => 0, stop }); assert.equal(r.left, 0); assert.equal(r.stats.ended.far, 1, '플레이어가 떠나면 돌아간다'); }
if (doc === undefined) delete globalThis.document;
console.log('air ambulance ok: list, when, where, landing, hoist, refusals'); process.exit(0);
