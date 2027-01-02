// 노선 종류별 버스: 어느 노선이 어떤 모델과 칠을 쓰는지, 세 모델의 크기와 삼각형, 문 자리, 2층 계단과 실내 좌석.
// Which route gets which bus and paint, the size and cost of the three models, their doors, the stairs and the seats.
// Run: node tests/bus-forms.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { FORMS, formFor, isMetro, paintOf, sharePoints, shedLists } from '../public/traffic-ext/bus-forms.js';
import { planOf, STAIRS, UP } from '../public/traffic-ext/bus-form-rooms.js';
import { createCompany } from '../public/traffic-ext/bus-cabin.js';
import { doorPoint, gateZ, onBus, setForm } from '../public/traffic-ext/bus-doors.js';
import { SHORT } from '../scripts/lib/fleet-bake/buses.js';
import { DECK } from '../scripts/lib/fleet-bake/double-deck.js';
globalThis.fetch = async f => ({ ok: true, arrayBuffer: async () => new Uint8Array(fs.readFileSync(f)).buffer });
const { readPack } = await import('../src/fleet/models.js');

// 노선과 모델
const r = (id, no, kind) => ({ id, no, kind });
assert.equal(formFor(r('seoul:1', '9401', 'metro')), 'metro'); assert.equal(formFor(r('seoul:2', '서초11', 'village')), 'village');
assert.equal(formFor(r('seoul:3', '143', 'trunk')), null); assert.equal(formFor(null), null); assert.equal(formFor({ ...r('x', '9401', 'metro'), coach: true }), null);
assert.equal(formFor(r('siheung:1', '3200', 'metro'), .1), 'double'); assert.equal(formFor(r('siheung:1', '3200', 'metro'), .9), 'metro');
assert.equal(formFor(r('gimpo:1', 'M6427(예약)', 'metro'), .1), 'double', '예약 편도 같은 노선이다');
assert.equal(formFor(r('busan:1', '3200', 'metro'), .1), 'metro', '번호가 같아도 다른 도시면 아니다');
// 칠
const L = [1, 2, 3], red = paintOf(r('a', 'M4137', 'metro'), true, L);
assert.ok(red >> 16 > 180 && (red >> 8 & 255) < 80); assert.equal(paintOf(r('a', '1001', 'metro'), false, L), red, '광역은 어디서나 빨강');
assert.equal(paintOf(r('a', '01', 'loop'), true, L).length, 3); assert.equal(paintOf(r('a', '12', 'village'), false, L, 1), L); assert.notEqual(paintOf(r('a', '7021', 'x'), true, L), paintOf(r('a', '143', 'x'), true, L));
// 2층버스 목록의 노선이 실제 노선 파일에 있다
{ let n = 0;
  for (const f of fs.readdirSync('data/bus/routes', { recursive: true }).filter(f => f.endsWith('.json'))) {
    const city = f.split(/[\\/]/).pop().slice(0, -5);
    for (const q of JSON.parse(fs.readFileSync('data/bus/routes/' + f, 'utf8')).routes) if (formFor({ ...q, id: `${city}:${q.id}` }) === 'double') { n++; assert.ok(isMetro(q) || q.kind !== 'village', `${city} ${q.no}`); }
  }
  console.log(`2층버스 노선 ${n}`); assert.ok(n > 20, '2층버스 노선 ' + n); }

// 모델: 실제 길이, 세 단계, 문 자리
assert.deepEqual(FORMS.village.gates, SHORT.gates); assert.deepEqual(FORMS.double.gates, DECK.gates);
let bytes = 0;
const TALL = { metro: [3.2, 3.6], double: [3.9, 4.05], village: [3.1, 3.5], police: [3.4, 3.65] };
for (const [kind, F] of Object.entries(FORMS)) {
  const p = await readPack(`public/models/bus-forms/${kind}.fmb`, false), n = {};
  for (const [lod, most] of [['near', 14000], ['std', 10500], ['far', 3000]]) {
    const g = p.getGeo(p.models[lod]); g.computeBoundingBox(); const b = g.boundingBox; n[lod] = (g.index?.count ?? g.attributes.position.count) / 3;
    assert.ok(n[lod] <= most, `${kind} ${lod} ${n[lod]}`); const over = b.max.z - b.min.z - F.len; assert.ok(over > -.12 && over < .6, // 앞으로 나온 거울만큼 길 수 있다
      `${kind} ${lod} 길이 ${b.max.z - b.min.z}`);
    assert.ok(b.max.y > TALL[kind][0] && b.max.y < TALL[kind][1] && Math.abs(b.min.y) < .05, `${kind} ${lod} 높이 ${b.max.y}`);
  }
  assert.ok(n.near > n.std && n.std > n.far); assert.ok(fs.statSync(`public/models/bus-forms/${kind}.fmb`).size < 500e3);
  // 세 형상이 점을 나눠 써도 삼각형마다 점의 값이 그대로다. 노선버스 세 종류를 다 받아도 그래픽 메모리 2 MB 아래, 기동대 버스는 부를 때만 받고 0.8 MB 아래
  { const G = ['near', 'std', 'far'].map(k => p.getGeo(p.models[k])), old = G.map(g => { g.setAttribute('aCoat', new THREE.BufferAttribute(new Int8Array(g.attributes.position.count * 4), 4)); return g.clone(); }), before = G.flatMap(g => [...Object.values(g.attributes), g.index]), shed = shedLists(G), t = performance.now(); sharePoints(THREE, G); const ms = performance.now() - t;
    // 모으기 전의 목록은 아무도 다시 읽지 않는다: 바로 비우고, 새 목록은 그대로 둔다
    shed(); assert.ok(before.every(a => a.array.byteLength === 0), kind + ' 옛 목록을 비운다'); for (const g of G) for (const a of [...Object.values(g.attributes), g.index]) assert.ok(a.array.byteLength > 0, kind + ' 새 목록은 남는다');
    { const H = ['near', 'std'].map(k => p.getGeo(p.models[k])), keep = shedLists(H); keep(); assert.ok(H.every(g => g.attributes.position.array.byteLength > 0), '바뀌지 않은 목록은 비우지 않는다'); }
    G.forEach((g, i) => { assert.equal(g.index.count, old[i].index.count); for (let k = 0; k < g.index.count; k++) for (const n of ['position', 'normal', 'color']) for (const c of ['getX', 'getY', 'getZ']) { const a = g.attributes[n][c](g.index.array[k]), b = old[i].attributes[n][c](old[i].index.array[k]); assert.ok(Math.abs(a - b) < 1e-6, n); } });
    assert.ok(G[0].attributes.position === G[2].attributes.position); const size = Object.values(G[0].attributes).reduce((s, a) => s + a.array.byteLength, 0) + G.reduce((s, g) => s + g.index.array.byteLength, 0); if (F.route === false) assert.ok(size < .8e6, kind + ' 그래픽 메모리 ' + size); else bytes += size; console.log(`${kind} 그래픽 메모리 ${(size / 1e6).toFixed(2)} MB, 모으기 ${ms.toFixed(0)} ms`); }
  const motion = new Float64Array(16); motion[7] = 1; const bus = { kind: 'blueBus', len: F.len, motion }; setForm(bus, F);
  F.gates.forEach((g, k) => { const [out, along] = onBus(bus, ...doorPoint(bus, k, 1.9)); assert.ok(Math.abs(out - 1.9) < 1e-9 && along > g[0] && along < g[1] && Math.abs(along - gateZ(bus, k)) < 1e-9, kind + ' 문'); });

  if (F.route === false) { assert.equal(F.gates.length, 1); assert.equal(formFor(r('a', '경찰', kind)), null, '노선버스로 나오지 않는다'); console.log(`${kind}: ${F.len} m, 삼각형 ${n.near} ${n.std} ${n.far}`); continue; } // 타고 다니는 버스가 아니다
  // 실내: 유한한 형상, 걸어서 닿는 자리, 겹치지 않는 자리, 오르내리는 사람들
  const K = planOf(F), I = K.build(); assert.equal(K.SEATS.length, { metro: 45, double: 70, village: 17 }[kind]); assert.ok(I.G.i.length / 3 < 17000 && I.G.p.length / 3 < 65536, kind + ' 실내 ' + I.G.i.length / 3);
  assert.ok([...I.G.p, ...I.G.n, ...I.glass, ...I.signs.p].every(Number.isFinite));
  for (const i of new Set(I.G.i)) assert.ok(Math.abs(I.G.p[3 * i + 2]) < F.len / 2, kind + ' 차체 안');
  const seen = new Set(), key = p => [Math.round(p.x / .06), Math.round(p.z / .06), p.deck | 0].join(), Q = [{ ...K.start, deck: 0 }];
  while (Q.length) { const q = Q.pop(), k = key(q); if (seen.has(k)) continue; seen.add(k); for (const [a, b] of [[.06, 0], [-.06, 0], [0, .06], [0, -.06]]) { const w = { ...q }; K.walk(w, a, b); if (!seen.has(key(w))) Q.push(w); } }
  const places = [...seen].map(k => k.split(',').map(Number));
  for (const s of K.SEATS) {
    const b = K.standBy(s); assert.ok(places.some(([x, z, d]) => d === (b.deck | 0) && Math.hypot(x * .06 - b.x, z * .06 - b.z) < .15), `${kind} 자리 ${s.i}까지 걸어간다`);
    for (const o of K.SEATS) assert.ok(o === s || Math.abs(o.y - s.y) > 1 || Math.hypot(o.x - s.x, o.z - s.z) > .42, `${kind} 자리 ${s.i} ${o.i} 겹침`);
  }
  for (let seed = 1; seed < 8; seed++) {
    const c = createCompany(seed, Math.min(.5, 24 / K.SEATS.length), K); for (let stop = 0; stop < 3; stop++) { for (let t = 0; t < 40; t += .05) c.step(.05, 1, null); for (let t = 0; t < 40; t += .05) c.step(.05, 0, null); }
    assert.ok(c.list.every(q => !q.hidden && Math.abs(q.lx) < K.HALF && (q.driver || q.mode !== 'walk')), kind + ' 모두 자리를 잡는다');
  }
  console.log(`${kind}: ${F.len} m, 삼각형 ${n.near} ${n.std} ${n.far}, 좌석 ${K.SEATS.length}`);
}
assert.ok(bytes < 2e6, '그래픽 메모리 ' + bytes);
// 계단을 걸어서 2층까지, 다시 1층까지
{ const K = planOf(FORMS.double), x = (STAIRS.x0 + STAIRS.x1) / 2, p = { x, z: STAIRS.z0 + .08, deck: 0 }; let last = 0;
  for (let i = 0; i < 60; i++) { K.walk(p, 0, -.04); const y = K.floorAt(p.x, p.z, p); assert.ok(y >= last - 1e-9 && y - last < .2, '한 걸음에 한 칸'); last = y; } assert.equal(p.deck, 2); assert.equal(last, UP);
  for (let i = 0; i < 60; i++) K.walk(p, 0, .04); assert.equal(p.deck, 0); }
console.log('ok bus-forms');
