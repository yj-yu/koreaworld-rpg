// 큰 사고: 여럿이 한꺼번에 쓰러지고 여러 대가 탈 때 (public/traffic-ext/dispatch.js, ambulance.js, fires.js, air-ambulance.js)
//  1. 실제 서울 도로망에서 서른 명이 쓰러지고 불이 다섯 군데 난다: 여러 센터에서 구급차가 저마다 한 명에게, 소방차가 저마다 한 자리에 온다. 한 센터가 가진 것보다 많이 보내지 않는다
//  2. 같은 자리에 겹쳐 서지 않는다. 길 찾기는 몇 대가 나가든 한 프레임에 정한 시간만 쓴다
//  3. 예비 차는 쉬는 동안 교통에 없고, 일이 끝나면 다시 빠진다. 거점에 못 닿은 차는 사이렌을 끄고 다니다 안 보일 때 빠진다
//  4. 구급차가 3분 안에 못 오면 시민에게도 헬기가 온다: 병원마다 한 대, 모두 열 대까지. 같은 자리에 내리지 않는다
// Run: node tests/mass-dispatch.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createCasualties } from '../public/life/casualties.js';
import { witness } from '../public/life/witness.js';
import { LIMIT } from '../public/traffic-ext/dispatch.js';
import { FLEET, APART } from '../public/traffic-ext/air-rules.js';
import { gap } from '../public/traffic-ext/bypass.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), file = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async u => {
  const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, '');
  return fs.existsSync(p) ? new Response(file(p)) : { ok: false, status: 404 };
};
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
const warn = console.warn; console.warn = (...a) => /\[er\]|er-room/.test(String(a[0])) || warn(...a); // 응급실의 방은 화면 없이 만들 수 없다
const meta = json('public/data/traffic-meta.json'); setTrafficMeta(meta); await loadTrafficPack('models/traffic-pack.fmb');
assert.equal(Object.values(meta.dispatchFleet).reduce((a, b) => a + b, 0), LIMIT, '종류마다의 수를 더하면 한도다'); assert.equal(LIMIT, 100); assert.equal(FLEET, 10);
const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }) } });
const G = globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, avatar: { makeDouble: async () => body() }, coverAt: () => 0, fires: [] }; G.ensureAvatar = async () => G.avatar; globalThis.dispatchEvent = () => true;
const st = G.st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0, camDist: 5 }, said = [];
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null, roofAt: () => -Infinity };
const C = globalThis.__koopCasualties = createCasualties(), T = G.traffic = createTrafficManager({ scene: new THREE.Scene(), manifest: json('public/chunks/manifest.json'), heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, onToast: s => said.push(s) });
await T.readySignals;
const tick = ms => new Promise(r => setTimeout(r, ms)), DT = 1 / 20;
const run = async (sec, until, each) => { for (let i = 0; i < sec / DT && !until?.(); i++) { C.step(DT); witness.step(DT); T.update(DT, st.pos, null, null); each?.(); if (i % 10 === 0) await new Promise(r => setImmediate(r)); } return !until || until(); };
const [X, Z] = [-4513, 8504]; st.pos.set(X, 0, Z); T.onTeleport(st.pos); await run(1);
for (let k = 0; k < 200 && !(T.dispatch?.bases('fire').length && T.dispatch.rescue && T.dispatch.services.some(s => s.list)); k++) { await tick(20); await run(.05); }
const D = T.dispatch, S = D.strength, fires = D.services.find(s => s.list && s.stats), rest = T.agents.length, fall = (n, r) => Array.from({ length: n }, (_, i) => C.collapse({ who: 'citizen', key: 'c' + i + '-' + r, pos: { x: X + Math.sin(i * 2.4) * r * Math.sqrt((i + 1) / n), y: 0, z: Z + Math.cos(i * 2.4) * r * Math.sqrt((i + 1) / n), yaw: i } }));
const over = () => { for (const kind of ['fire', 'hospital']) for (const b of D.bases(kind)) for (const [k, [left, all]] of Object.entries(S.show(b))) assert.ok(left >= 0 && left <= all, b.name + ' ' + k); };
{ // 1, 2
  const down = fall(30, 90); for (let i = 0; i < 5; i++) G.fires.push({ id: 'f' + i, x: X + (i - 2) * 60, y: 0, z: Z + (i % 2 ? 14 : -14), length: 4.6, strength: 1, yaw: 0 });
  let amb = 0, eng = 0, clash = 0, there = 0; const from = new Set(), helped = new Set();
  const see = () => {
    const R = D.runs, A = R.filter(r => r.kind === 'ambulance'), t = R.filter(r => r.state === 'there'); amb = Math.max(amb, A.length); eng = Math.max(eng, R.filter(r => r.kind === 'firetruck').length); there = Math.max(there, t.length);
    for (const r of R) if (r.base && !r.job) from.add(r.base.name); for (const e of down) if (/treating|gone/.test(e.state)) helped.add(e.id);
    for (let i = 0; i < t.length; i++) for (let j = 0; j < i; j++) { const a = t[i].ag, b = t[j].ag, p = a.motion, q = b.motion; if (gap(p[4], p[6], p[7], p[8], a.len, a.wid, q[4], q[6], q[7], q[8], b.len, b.wid) < -.12) clash++; /* 두 차체가 실제로 겹친 것만 센다. 길가로 붙는 차는 비스듬히 지나가기도 한다 */ }
  };
  await run(75, () => amb >= 25 && eng >= 3, see); console.log(`out: ${amb} ambulances, ${eng} engines from ${from.size} stations`); over();
  assert.ok(amb >= 20, `구급차 ${amb}`); assert.ok(eng >= 3, `소방차 ${eng}`);
  assert.ok(T.agents.length > rest); assert.equal(new Set(T.agents).size, T.agents.length); { const o = T.agents.filter(a => /ambulance|firetruck/.test(a.kind)).map(a => a.order); assert.equal(new Set(o).size, o.length, '차례가 겹치지 않는다'); }
  await run(300, () => helped.size >= 27, see); console.log(`there at once ${there}, helped ${helped.size} of 30, ${from.size} stations, ${clash} overlaps, refused ${JSON.stringify(D.stats.refused)}, ended ${JSON.stringify(D.stats.ended)}`);
  assert.ok(from.size >= 8, [...from].join()); assert.ok(helped.size >= 24, `${helped.size}명`); assert.ok(there >= 8); assert.equal(clash, 0, '겹쳐 서지 않는다');
}
{ // 3
  G.fires.length = 0; for (const e of [...C.list]) C.drop(e.key); const over3 = () => !D.runs.length && T.agents.length === rest; await run(300, over3);
  assert.ok(T.agents.slice(rest).every(a => a.yard || a.home || !a.sr && a.off), '남은 예비 차는 돌아가는 길이다'); if (!over3()) { st.pos.set(X + 3000, 0, Z); T.onTeleport(st.pos); }
  assert.ok(await run(120, over3), `${D.runs.length}대가 아직 있고 교통에 ${T.agents.length - rest}대가 남았다`); assert.ok(T.agents.every(a => !a.em)); st.pos.set(X, 0, Z); T.onTeleport(st.pos); await run(2);
}
{ // 4: 남은 구급차가 멀리만 있다
  const taken = []; for (const kind of ['fire', 'hospital']) for (const b of D.bases(kind)) if (Math.hypot(b.x - X, b.z - Z) < 9000) while (S.free(b, 'ambulance') > 0) taken.push(S.take(b, 'ambulance'));
  assert.ok(D.eta('ambulance', X, Z) > 180); const down = fall(14, 160); let up = 0, close = Infinity, twice = 0; const names = new Set(), helped = new Set();
  await run(420, () => helped.size >= 14, () => {
    const L = (D.rescue.air?.crafts || []).filter(k => k.run); up = Math.max(up, L.length); for (const k of L) names.add(k.H.home.name); if (new Set(L.map(k => k.H.home.name)).size < L.length) twice++;
    const at = L.filter(k => !k.run.carry).map(k => k.run.at); for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) close = Math.min(close, Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])); for (const e of down) if (e.state === 'gone') helped.add(e.id);
  });
  console.log(`helicopters: ${up} at once from ${[...names].join(', ')}, closest ${close.toFixed(0)} m, ${helped.size} of 14 flown or driven, ${JSON.stringify(D.rescue.air?.stats)} ${D.rescue.air?.why}`);
  assert.ok(up >= 4 && up <= FLEET, `헬기 ${up}`); assert.equal(twice, 0, '병원마다 한 대'); assert.ok(close >= APART); assert.ok(helped.size >= 12); assert.equal(said.filter(q => q.includes('응급헬기가 출동')).length > 0, true);
}
console.log(process.memoryUsage().heapUsed / 1e6 | 0, 'MB'); process.exit(0);
