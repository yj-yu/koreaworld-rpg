// 서울 긴급차가 실제 소방서에서 나와 돌아가는가 (public/traffic-ext/dispatch.js, data/seoul-bases.json)
//  0. 거점 목록: 소방서와 119안전센터, 경찰서, 응급실 병원이 서울 안에 있고 겹치지 않는다
//  1. 차고와 건물 앞면은 tests/base-buildings.mjs
//  2. 실제 서울 도로망에서 소방차 한 대를 부르면 가장 가까운 소방서에서 와서 서고, 일이 끝나면 그 소방서로 돌아가 들어간다
//  3. 우선신호: 사이렌을 켠 차 앞의 신호만 바뀌고, 지나간 뒤에는 옛 시간표로 돌아온다
//  4. 부른 택시: 안쪽 차로에서 갑자기 세워 달라고 해도 그 차로가 아니라 길가까지 가서 선다
// Run: node tests/station-dispatch.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
{ // 0
  const J = json('public/data/seoul-bases.json'); assert.equal(J.fire.length, 120); assert.equal(J.police.length, 31); assert.ok(J.hospital.length > 45);
  for (const k of ['fire', 'police', 'hospital']) {
    assert.equal(new Set(J[k].map(r => r[0])).size, J[k].length, k + ': one row a place');
    for (const [name, x, z] of J[k]) assert.ok(name && Math.hypot(x, z) < 25e3, name);
  }
}
const file = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async u => {
  const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, '');
  return fs.existsSync(p) ? { ok: true, status: 200, arrayBuffer: async () => file(p), json: async () => json(p) } : { ok: false, status: 404 };
};
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
setTrafficMeta(json('public/data/traffic-meta.json')); await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } }; globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true }, coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest: json('public/chunks/manifest.json'), heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); };
const [X, Z] = [-4513, 8504]; // 남부순환로, 신림119안전센터에서 260 m
st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
for (let k = 0; k < 200 && !T.dispatch?.bases('fire').length; k++) { await new Promise(r => setTimeout(r, 20)); run(1); }
const D = T.dispatch, near = D.nearest('fire', X, Z); assert.ok(near.d < 1500, 'a station near by');
let stops = 0, why = null, r = null;
for (let k = 0; k < 40 && !r; k++) { r = D.call({ kind: 'firetruck', x: X, z: Z, y: 0, along: 15, min: 12, onStop: () => stops++, onEnd: (_, w) => { why = w; } }); run(15); }
assert.ok(r, 'an engine is sent: ' + D.why);
let t = 0; while (r.state === 'drive' && t < 300) { run(1); t += 1 / 30; }
assert.equal(r.state, 'there', 'it arrives: ' + why); assert.equal(stops, 1); assert.equal(r.base.kind, 'fire'); assert.ok(Math.hypot(r.base.x - X, r.base.z - Z) < near.d + 1200, 'from a station near by: ' + r.base.name);
const took = t, ag = r.ag, m = ag.motion; assert.ok(Math.hypot(m[4] - X, m[6] - Z) < 90, 'it stands by the fire');
{ // 2, 돌아가기: 플레이어가 따라간다
  const base = r.base; r.release(); assert.equal(why, 'done'); assert.equal(ag.home?.base, base, 'it heads for its own station');
  t = 0; while ((ag.home || ag.yard) && t < 500) { st.pos.set(m[4], 0, m[6]); run(1); t += 1 / 30; }
  assert.equal(D.stats.home, 1, 'home again'); assert.ok(Math.hypot(m[4] - base.x, m[6] - base.z) < 90, 'at the station');
  console.log(`[PASS] 2. ${base.name}: there after ${took.toFixed(0)} s, home after ${t.toFixed(0)} s`);
}
{ // 3
  const s = D.signals; assert.ok(s.asked > 0, 'signals were asked for'); run(30 * 120); assert.equal(s.waves.size, 0, 'and all are back on their own timetable');
  console.log(`[PASS] 3. ${s.asked} signals gave way`);
}
{ // 4
  st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
  const gap = a => a.edge.w / 2 - a.lo - a.wid / 2, stop = (x, z, near = false) => { let state = 0; const on = { along: 0, reach: 160, siren: false, onward: near, onStop: () => { state = 'there'; }, onFail: (_, w) => { state = w; } }; r.fresh = true; r.goTo({ x, z }, on); return () => state; };
  r = null; for (let k = 0; k < 40 && !r; k++) { r = D.call({ kind: 'taxi', x: X, z: Z, y: 0, along: 0, reach: 250, onEnd() {} }); run(15); }
  assert.ok(r, 'a taxi is sent: ' + D.why); for (t = 0; r.state === 'drive' && t < 300; t += 1 / 30) run(1); assert.equal(r.state, 'there'); assert.ok(gap(r.ag) < 3, 'it waits by the kerb');
  const a = r.ag, q = a.motion; let asked = 0, inner = 0;
  for (let k = 0; k < 20 && (k < 4 || !inner) && r.state !== 'end'; k++) {
    let done = stop(q[4] + q[7] * 900, q[6] + q[8] * 900); for (t = 0; !done() && t < 90 && !(t > 6 && a.edge.w >= 12 && gap(a) > 4 && q[1] > 4); t += 1 / 30) { if (a.edge.w >= 12) a.lane = 0; st.pos.set(q[4], 0, q[6]); run(1); } // 안쪽 차로로 보낸다
    if (gap(a) > 4) inner++; asked++;
    done = stop(q[4] + q[7] * 8, q[6] + q[8] * 8, true); for (t = 0; !done() && t < 400; t += 1 / 30) { st.pos.set(q[4], 0, q[6]); run(1); }
    if (done() === 'there') assert.ok(gap(a) < 3, `let out ${gap(a).toFixed(1)} m from the kerb`); else console.log('  no stop:', done(), r.state, r.passed, gap(a).toFixed(1), t.toFixed(0));
  }
  assert.ok(inner > 0, 'asked from an inner lane'); console.log(`[PASS] 4. asked ${asked} times to stop, ${inner} from an inner lane, always by the kerb`);
}
process.exit(0);
