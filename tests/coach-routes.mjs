// 고속버스, 시외버스, 공항버스: 원본(data/bus/coach), 구운 타일(public/bus/coach), 길 위에 놓기, 요금, 좌석. 굽기: scripts/bake-coach.mjs
// Express, intercity and airport coach lines: sources, baked tiles, laying them on roads, fares and the two seat plans.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { korea, xz } from '../scripts/lib/korea-cells.mjs';
import { COACH, EST, KINDS, TILE, dayOf, departures, joinCoach } from '../public/traffic-ext/bus-net.js';
import { layRoute } from '../public/traffic-ext/bus-service.js';
import { coachPlan, FRONT, BACK, TOP } from '../public/traffic-ext/coach-interior.js';
import { createCompany, shareCoach } from '../public/traffic-ext/bus-cabin.js';
import { doorPoint, gateZ, onBus } from '../public/traffic-ext/bus-doors.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), T = /^([01]\d|2[0-9]):[0-5]\d$/, all = [], at = new Map();
for (const kind of ['highway', 'intercity', 'airport']) {
  const j = read(`data/bus/coach/${kind}.json`), ids = new Set(); assert.equal(j.kind, kind); assert.ok(COACH.has(kind) && KINDS.includes(kind));
  assert.ok(j.sources.length && j.sources.every(s => s.name && s.license), kind + ' sources');
  for (const [, name, la, lo] of j.stops) { assert.ok(name && la > 33 && la < 38.7 && lo > 124 && lo < 132 && korea(lo, la), `${name} ${la} ${lo}`); at.set(name, xz(lo, la)); }
  for (const r of j.routes) {
    const say = `${kind} ${r.id}`; assert.ok(r.id && !ids.has(r.id), say); ids.add(r.id); all.push(r);
    assert.ok(r.stops.length > 1 && r.stops.every(i => j.stops[i]), say); r.stops.forEach((i, k) => assert.ok(!k || r.stops[k - 1] !== i, say + ' 같은 곳이 잇달아'));
    assert.ok(r.est.every(k => k in EST), say); assert.ok((typeof r.wd[2] === 'number' ? r.wd.slice(0, 2) : r.wd).every(t => T.test(t)), say + ' ' + r.wd);
  }
}
assert.ok(all.length > 3000);

const ix = read('public/bus/coach/index.json'), tiles = ix.t.map(k => read(`public/bus/coach/t_${k}.json`));
assert.ok(ix.r.length > all.length * .98, '거의 모든 노선에 길이 있다'); assert.equal(fs.readdirSync('public/bus/coach').length, ix.t.length + 1);
assert.ok(fs.statSync('public/bus/coach/index.json').size < 250e3 && ix.t.every(k => fs.statSync(`public/bus/coach/t_${k}.json`).size < 60e3), '받는 양');
const R = joinCoach(ix, tiles); let gap = 0, far = 0;
for (const r of R.values()) {
  assert.deepEqual(r.stops.map(s => s.i), r.stops.map((_, i) => i), r.id + ' 차례가 이어진다');
  assert.deepEqual(r.stops.filter(s => !s.via).map(s => s.name), r.calls.map(k => ix.s[k][0]), r.id + ' 서는 곳');
  assert.ok(departures(dayOf(r, 3)).length > 0, r.id + ' 하루에 한 번은 떠난다');
  { const km = r.stops.at(-1).d / 1000; assert.ok(km > r.km * .96 - 3 && km < r.km * 1.7 + 15, `${r.id} ${km} ${r.km}`); }
  r.stops.forEach((s, i, S) => { if (!i) return; const p = S[i - 1], m = Math.hypot(s.x - p.x, s.z - p.z); gap = Math.max(gap, m); if (s.d - p.d > 6500) far++; assert.ok(s.d >= p.d, r.id); });
}
assert.ok(far < 60, `게임이 이어 갈 수 있는 사이: ${far}`);
const find = (a, b) => [...R.values()].find(r => r.from === a && r.to === b);
const busan = find('서울경부', '부산'); assert.ok(busan && busan.km > 360 && busan.km < 420, '서울 부산 ' + busan?.km); assert.equal(busan.no, '부산 방면'); assert.ok(find('부산', '서울경부'), '돌아오는 차');
// 터미널에서는 고속버스가 모두 한 자리에서 떠난다
assert.equal(new Set([...R.values()].filter(r => r.from === '서울경부').map(r => r.stops[0].x + ',' + r.stops[0].z)).size, 1);
assert.ok(Math.hypot(busan.stops[0].x - at.get('서울경부')[0], busan.stops[0].z - at.get('서울경부')[1]) < 420);

// 지나는 점에는 서지 않는다
{ const e = id => ({ id, L: 500, u: id, v: id + 1 }), E = [e(0), e(1), e(2)], r = { stops: [{ i: 0, d: 0, name: '가' }, { i: 1, d: 500, via: 1 }, { i: 2, d: 1000, name: '나' }] };
  const [p] = layRoute(r, s => [E[s.i], 100], () => []); assert.deepEqual(p.calls.map(c => c.via), [0, 1, 0]); assert.equal(p.seq.length, 3); }

// 문: 고속버스 차량은 앞문 하나
{ const motion = new Float64Array(16); motion[7] = 1; const bus = { kind: 'coach', len: 12, motion }, [x, z] = doorPoint(bus, 1, 1.9), [out, along] = onBus(bus, x, z); assert.ok(Math.abs(out - 1.9) < 1e-9 && Math.abs(along - gateZ(bus, 0)) < 1e-9 && along > 4.6 && along < 5.5); }

for (const [wide, n] of [[true, 28], [false, 45]]) {
  const K = coachPlan(wide), I = K.build(), P = I.G.p; assert.equal(K.SEATS.length, n); assert.ok(I.G.i.length / 3 < 17000 && P.length / 3 < 65536, '삼각형 ' + I.G.i.length / 3);
  assert.ok([...P, ...I.G.n, ...I.glass, ...I.signs.p].every(Number.isFinite));
  for (let i = 0; i < P.length; i += 3) assert.ok(Math.abs(P[i]) < K.HALF + .08 && P[i + 1] > -.02 && P[i + 1] < TOP + .03 && P[i + 2] > BACK - .32 && P[i + 2] < FRONT + .05, '차체 안: ' + P.slice(i, i + 3));
  const seen = new Set(), key = (x, z) => Math.round(x / .04) + ',' + Math.round(z / .04), Q = [[-.8, 5.05]];
  while (Q.length) { const [x, z] = Q.pop(), k = key(x, z); if (seen.has(k)) continue; seen.add(k); for (const [a, b] of [[.04, 0], [-.04, 0], [0, .04], [0, -.04]]) if (K.free(x + a, z + b)) Q.push([x + a, z + b]); }
  for (const s of K.SEATS) {
    const p = K.standBy(s); assert.ok([-1, 0, 1].some(a => [-1, 0, 1].some(b => seen.has(key(p.x + a * .04, p.z + b * .04)))), '자리까지 걸어간다 ' + s.i);
    const eye = { x: p.x, y: K.floorAt(p.x, p.z) + 1.6, z: p.z }, d = [s.x - eye.x, s.y + .5 - eye.y, s.z - eye.z], l = Math.hypot(...d);
    assert.equal(K.aimSeat(eye, { x: d[0] / l, y: d[1] / l, z: d[2] / l }, q => q.i !== s.i)?.i, s.i);
  }
  for (let seed = 1; seed < 12; seed++) {
    const c = createCompany(seed, shareCoach(9), K); for (let stop = 0; stop < 3; stop++) { for (let t = 0; t < 40; t += 1 / 20) c.step(1 / 20, 1, null); for (let t = 0; t < 20; t += 1 / 20) c.step(1 / 20, 0, null); }
    assert.ok(c.list.every(q => !q.hidden && Math.abs(q.lx) < K.HALF && (q.driver || q.mode === 'sit')), '모두 앉아 간다'); assert.ok(c.list.length < 32);
  }
}
for (let h = 0; h < 24; h++) assert.ok(shareCoach(h) > .2 && shareCoach(h) < .65);
console.log(`coach routes ok: 노선 ${ix.r.length}, 정류장 ${ix.s.length}, 타일 ${ix.t.length}, 가장 먼 점 사이 ${Math.round(gap)} m, 끊기는 사이 ${far}`);
