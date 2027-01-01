// 거점의 크기 (public/traffic-ext/strength.js, scripts/lib/base-strength.mjs, data/bases/strength)
//  0. 자료: 모든 거점에 차와 근무 인원이 있고, 공식 목록과 맞는다. 추정은 표시가 있다
//  1. 나간 만큼 줄고, 태울 사람이 모자라면 차가 있어도 못 나가고, 돌아와 채비를 마치면 다시 는다. 빼앗기거나 부서진 차는 오래 빈다
//  2. 실제 서울 도로망: 가장 가까운 119안전센터가 비면 다음으로 가까운, 남는 곳에서 온다. 둘레가 다 비어도 누군가는 온다
//  3. 추격: 순찰차마다 가까운 지구대의 한 대를 쓰고, 끝나면 돌려준다. 둘레에 두 대뿐인 시골에서는 ★5에도 그만큼만, 하나도 없어도 두 대는 온다
// Run: node tests/station-strength.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createStrength, CREW, READY, LOST } from '../public/traffic-ext/strength.js';
import { REGIONS } from '../public/traffic-ext/bases.js';
import { fit, COLS } from '../scripts/lib/base-strength.mjs';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), seoul = json('public/data/seoul-bases.json');
{ // 0
  const row = (J, kind, name) => J[kind].find(r => r[0] === name).slice(4);
  for (const J of [seoul, ...REGIONS.map(r => json(`public/data/bases/${r.id}.json`))]) {
    assert.deepEqual(J.cols, COLS);
    for (const kind of ['fire', 'police', 'box', 'hospital']) for (const [name, , , , cars, amb, people, est] of J[kind]) {
      assert.ok([cars, amb, people, est].every(Number.isInteger) && est >= 0 && est < 8, name);
      if (kind === 'fire') assert.ok(cars >= 1 && cars <= 5 && amb <= 4 && people >= CREW.firetruck, name); else if (kind === 'hospital') assert.ok(!cars && amb >= 1 && est === 7, name); else assert.ok(cars >= 1 && cars <= 8 && people >= cars * CREW.police, name);
    }
    const lost = J.fire.filter(r => r[7] === 7).length; assert.ok(lost <= J.fire.length * .05 + 1, `${lost} of ${J.fire.length} fire stations are not on the official list`);
  }
  // 손으로 원본과 대조한 몇 곳: 구급차 수, 제주의 펌프차 수, 부산의 인원(54명, 세 조), 서울 경찰서의 교통순찰차
  assert.deepEqual(row(json('public/data/bases/jeju.json'), 'fire', '구좌119안전센터').slice(0, 2), [2, 1]);
  assert.deepEqual(row(seoul, 'police', '관악경찰서'), [4, 0, 10, 4]);
  assert.ok(fit.r2 > .9 && fit.n === 75, '순찰차 대수의 어림');
}
{ // 1
  let t = 0; const near = (k, x, z, far) => B.map(b => [Math.hypot(b.x - x, b.z - z), b]).filter(b => b[0] <= far).sort((a, b) => a[0] - b[0]);
  const A = { kind: 'fire', name: 'a', x: 0, z: 0, cars: 2, ambulances: 1, people: 8 }, C = { kind: 'fire', name: 'c', x: 3000, z: 0, cars: 1, ambulances: 0, people: 3 }, B = [A, C], S = createStrength({ near, now: () => t });
  assert.equal(S.free(A, 'firetruck'), 2); assert.equal(S.free(A, 'police'), 0); assert.equal(S.free(C, 'ambulance'), 0);
  const u = S.take(A, 'firetruck'), v = S.take(A, 'ambulance'); assert.deepEqual(S.show(A), { firetruck: [0, 2], ambulance: [0, 1], people: [2, 8] }, '두 사람으로는 소방차를 못 몬다');
  assert.equal(S.first('firetruck', 10, 0, 9000, ['fire']).base, C); assert.equal(S.first('firetruck', 10, 0, 2000, ['fire']), null);
  S.back(v, null); t += READY - 1; assert.equal(S.free(A, 'firetruck'), 0); t += 2; assert.equal(S.free(A, 'firetruck'), 1, '채비를 마쳤다');
  S.back(u, { x: 1200, z: 0 }); t += READY + 100; assert.equal(S.free(A, 'firetruck'), 1, '아직 돌아가는 길'); t += 60; assert.equal(S.free(A, 'firetruck'), 2);
  const w = S.take(A, 'firetruck'); S.lose(w); S.back(w, null); t += LOST - 5; assert.equal(S.free(A, 'firetruck'), 1); t += 10; assert.equal(S.free(A, 'firetruck'), 2); assert.equal(S.out.length, 0);
  const y = S.take(A, 'firetruck'); S.back(y, { x: 1200, z: 0 }); t += 60; assert.equal(S.recall('firetruck', 1200, 0, 300), null, '벌써 멀리 갔다'); assert.equal(S.recall('firetruck', 600, 0, 300), y); t += 999; assert.equal(S.free(A, 'firetruck'), 1, '다시 불려 나가 있다'); S.back(y, null); assert.equal(S.recall('firetruck', 0, 0, 300), null, '채비 중인 차는 아니다'); t += READY + 1; assert.equal(S.out.length, 0);
  assert.ok(S.free({ kind: 'box', name: 'old', x: 0, z: 0 }, 'police') === Infinity || !S.free({ kind: 'box', name: 'old', x: 0, z: 0 }, 'police'), '숫자가 없는 거점도 탈이 없다');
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
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true }, coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null }, said = [];
const T = globalThis.__game.traffic = createTrafficManager({ scene: new THREE.Scene(), manifest: json('public/chunks/manifest.json'), heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, onToast: s => said.push(s) });
await T.readySignals;
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); }, tick = ms => new Promise(r => setTimeout(r, ms));
const [X, Z] = [-4513, 8504]; // 남부순환로, 신림119안전센터에서 260 m
st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
for (let k = 0; k < 200 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); }
const D = T.dispatch, S = D.strength;
async function send(kind) { let r = null; for (let k = 0; k < 40 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: 15, min: 12, onStop() {}, onEnd() {} }); run(15); } assert.ok(r, D.why); for (let k = 0; k < 600 && !r.plan; k++) run(1); return r; }
{ // 2
  const a = await send('firetruck'), near = D.nearest('fire', X, Z); assert.equal(a.base.name, near.name); const [left, all] = S.show(a.base).firetruck; assert.equal(left, all - 1, '한 대가 나갔다');
  a.cancel(); assert.equal(S.show(a.base).firetruck[0], all - 1, '채비하는 동안은 아직 빈다'); run(READY * 30 + 60); assert.equal(S.show(a.base).firetruck[0], all);
  const taken = []; while (S.free(a.base, 'firetruck') > 0) taken.push(S.take(a.base, 'firetruck'));
  said.length = 0; const b = await send('firetruck'); assert.notEqual(b.base.name, a.base.name); assert.ok(Math.hypot(b.base.x - X, b.base.z - Z) > near.d);
  assert.ok(said.some(s => s.startsWith('📻 ' + near.name) && s.includes(b.base.name)), '어디서 오는지 알린다: ' + said); b.cancel(); run(READY * 30 + 60);
  for (const q of D.bases('fire')) while (S.free(q, 'firetruck') > 0) taken.push(S.take(q, 'firetruck'));
  const c = await send('firetruck'); assert.ok(c.base, '서울이 다 비어도 온다'); c.cancel(); for (const u of taken) S.back(u, null); run(READY * 30 + 60); assert.equal(S.out.length, 0);
  // 구급차: 119안전센터와 응급실 병원 가운데 가까운 곳
  const e = await send('ambulance'), both = [D.nearest('fire', X, Z), D.nearest('hospital', X, Z)].sort((p, q) => p.d - q.d)[0]; assert.equal(e.base.name, both.name); assert.equal(S.free(e.base, 'ambulance'), S.total(e.base, 'ambulance') - 1); e.cancel(); run(READY * 30 + 60);
  console.log(`engine ${a.base.name}, then ${b.base.name}, ambulance ${e.base.name}`);
}
{ // 3
  const chase = () => T.agents.filter(a => a.kind === 'police' && a.pursuit && a.active), units = () => S.out.filter(u => u.kind === 'police' && u.until === Infinity);
  // 달려오는 중이라 아직 보이지 않는 차도 돌아가던 길에서 다시 불려 온다. 거점에 있는 것으로 치면 부를 때마다 새 차가 더 나온다
  st.pos.y = 4; T.wanted.add(5); run(2); await tick(300); T.wanted.add(1); run(30); T.wanted.clear(); run(5); const sent = S.out.length; assert.ok(sent >= 6 && S.out.every(u => u.road > 0), `${S.out.filter(u => !u.road).length} of ${sent} count as parked`);
  T.wanted.add(5); run(30); assert.ok(S.out.length <= 9, `같은 차들이 다시 온다: ${S.out.length}`); T.wanted.clear(); run(5); st.pos.y = 0;
  T.wanted.add(5); run(2); let most = 0; for (let k = 0; k < 60; k++) { T.wanted.add(1); run(30); most = Math.max(most, chase().length); assert.ok(units().length >= chase().length, `${units().length} units for ${chase().length}`); assert.ok(units().length <= 9); }
  assert.ok(S.out.length <= 14, `붙잡혔다 다시 쫓겨도 돌아가던 차가 온다: ${S.out.length}`);
  assert.ok(most >= 6, `★5 순찰차 ${most}`);
  const from = new Set(S.out.map(u => u.base.name)); assert.ok(from.size > 1, '여러 곳에서 온다'); console.log(`★5: ${most} cars from ${[...from].join(', ')}`);
  T.wanted.clear(); run(5); assert.equal(units().length, 0, '추격이 끝나면 돌아간다'); assert.ok(S.out.every(u => u.until < Infinity)); // 실제로 비워지는 것은 1에서 본다
  for (const [n, want] of [[2, 2], [0, 2], [4, 4]]) { // 시골: 둘레에 순찰차 n대
    const J = { fire: [], hospital: [], police: [['시골경찰서' + n, X + 3000, Z, 0, n && 1, 0, 4, 5]], box: [['시골파출소' + n, X, Z + 2000, 0, n && n - 1, 0, n * 2 + 2, 5]] }; D.setBases(J); for (const u of S.out) u.until = 0; // 앞의 추격에서 돌아가던 차는 없는 것으로
    st.pos.y = 4; T.wanted.add(5); let k = 0; // 지붕 위라 붙잡히지 않는다. 먼저 길에 있던 순찰차도 거점의 대수를 넘으면 쫓지 않는다
    for (let i = 0; i < 50; i++) { T.wanted.add(1); run(30); if (i) k = Math.max(k, chase().length); }
    assert.equal(k, want, `둘레에 ${n}대: ${k}대가 쫓는다`); T.wanted.clear(); run(5); assert.ok(T.agents.every(a => !(a.ci >= 100)), '추격이 끝나면 모두 다시 쫓을 수 있다');
  }
}
console.log('station strength ok'); process.exit(0);
