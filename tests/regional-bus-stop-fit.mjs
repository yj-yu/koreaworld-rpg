// 대도시(부산, 대구, 인천, 광주, 대전, 울산, 세종) 지방 버스정류장 쉘터 맞춤(src/props/bus-stop-placement.js fitFixedStops, src/props/bus-stops.js, public/props/rural-stops.js) 검사
//   node tests/regional-bus-stop-fit.mjs
//  1. 순수 함수: 건물이 가운데를 막으면 길 따라 밀어 세움, 다 막히면 작은 쉘터(k 1), 그것도 막히면 표지 기둥만(k 2), 같은 자리 두 번 = 하나(compact도 없음),
//     마을 정류장(v) 건너뜀, 지형 없음(ready false) 건너뜀, 차도에 걸리면 밈, 결정적
//  2. 실제 자료(public/korea bs_ 정류장 + 건물 윤곽,도로 scripts/lib/korea-cells.mjs, 읽기만): 도시 가운데 1.2 km 안 비마을 정류장마다
//     지금(빌드 자리 그대로) 쉘터 발자국이 건물에 걸리는 수, 맞춘 뒤 세운 쉘터 발자국은 건물,차도에 0, 세운 쉘터끼리 안 겹침,
//     작은 쉘터는 세운 쉘터와 안 겹침, 세움 + 작은 쉘터 + 겹치거나 자리가 없어 뺌 = 전체, 세운 쉘터는 정류장 자리에서 6 m 안(길 방향)
//  3. 런타임: createBusStops(지방 자리 xs, 건물 충돌체) 쉘터 수 = 맞춘 수, scene.userData.xsK,xsKV, rural-stops가 xsK 정류장에 작은 쉘터(15 상자) / 기둥(3 상자), dispose가 xsK 비움
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { fitFixedStops, FIX_SLIDE, MOUTH_SLIDE, SHELTER_LEN, SHELTER_DEPTH } from '../src/props/bus-stop-placement.js';
import { xz, cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';

const { hypot: Mh, abs: Ma } = Math;
// 쉘터 발자국(bus-stop-placement FOOTPRINT와 같은 범위): 지붕 u ±3.95, v −1.15 ~ 0.88, 표지 기둥 u 4.2 ~ 5.1, v −0.52 ~ −0.39
const FP = [];
for (let i = 0; i <= 16; i++) for (let j = 0; j <= 4; j++) FP.push([3.95 * (i / 8 - 1), -1.15 + 2.03 * j / 4]);
for (const u of [4.19, 4.5, 4.81]) for (const v of [-0.515, -0.45, -0.385]) FP.push([u, v]);
const pts = (x, z, ux, uz, fp = FP) => fp.map(([u, v]) => [x + ux * u - uz * v, z + uz * u + ux * v]);
const square = (x, z, h) => [x - h, z - h, x + h, z - h, x + h, z + h, x - h, z + h];
const { placeStop } = (await import('../public/props/rural-stops.js')).make({ THREE });
// 1
{
  const st = { x: 0, z: 0, tx: 1, tz: 0 };
  const box = (P) => (x, z) => inPoly(x, z, P);
  // 가운데 뒤쪽(+v) 건물 3 m 칸: u −1.5 ~ 1.5 → 밀어 세움
  let r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, isBlocked: box([-1.5, 0.3, 1.5, 0.3, 1.5, 3, -1.5, 3]) });
  assert.equal(r.placed.length, 1); assert.equal(r.compact.length, 0);
  assert.ok(Ma(r.placed[0].x) >= 4.5 && Ma(r.placed[0].x) <= 6 && r.placed[0].z === 0, `slides along the road (${r.placed[0].x})`);
  // 길 따라 30 m 막힘(뒤 0.3 m부터): 작은 쉘터(깊이 −1.15 ~ 1.15)도 걸림 = 기둥만
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, isBlocked: box([-15, 0.3, 15, 0.3, 15, 3, -15, 3]) });
  assert.deepEqual(r.compact.map(c => c.k), [2], 'nothing fits: sign pole only');
  // The renderer offsets the sign from the stop centre, including after a turn.
  const opts = { cx: 0, cz: 0, R: 100, isBlocked: (x, z) => x < -0.25 || (x > 0.8 && Ma(z + 2.3) < 0.1) };
  const turn = Object.freeze({ ...st, tx: 0, tz: 2 });
  r = fitFixedStops([turn], opts);
  assert.equal(r.compact[0].k, 2);
  const pole = placeStop(r.compact[0], () => 0)[0];
  assert.ok(!opts.isBlocked(pole.x, pole.z), 'move the rendered pole clear of the obstruction');
  assert.equal(r.compact[0].z, -1.5, 'nearest usable offset in slide order');
  const kerb = { ...opts, coverAt: x => x > 0.8 ? 3 : 0 };
  r = fitFixedStops([turn], kerb);
  assert.equal(placeStop(r.compact[0], () => 0)[0].x, 0, 'retreat to the stop centreline if the entire kerb is blocked');
  const flooded = { ...opts, coverAt: x => x > -0.25 ? 3 : 0 };
  assert.deepEqual(fitFixedStops([turn], flooded), { placed: [], compact: [] }, 'no sign in water when every offset fails');
  assert.deepEqual(fitFixedStops([st], { cx: 0, cz: 0, R: 100, roads: [{ c: 3, w: 4, pts: [[-20, 0], [20, 0]] }] }),
    { placed: [], compact: [] }, 'no sign on a continuous carriageway');
  // 뒤 1.3 m부터 막힘: 서울식(뒤 0.88)은 맞음
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, isBlocked: box([-15, 1.3, 15, 1.3, 15, 3, -15, 3]) });
  assert.equal(r.placed.length, 1, 'shallow building gap still fits the city shelter');
  // 길이 방향 짧은 틈(u −2.5 ~ 2.5만 빔, 양옆 막힘): 서울식 안 맞음, 작은 쉘터(±2, 기둥 −2.3) 맞음
  r = fitFixedStops([{ ...st }], { cx: 0, cz: 0, R: 100, isBlocked: (x, z) => (x < -2.45 && x > -9 && z > 0.5) || (x > 2.45 && x < 9 && z > -0.3 && z < 3) });
  assert.deepEqual(r.compact.map(c => c.k), [1], 'short gap: compact village shelter');
  // 같은 자리 두 번(1 m 차이) = 하나, compact 없음
  r = fitFixedStops([st, { ...st, x: 1 }], { cx: 0, cz: 0, R: 100 });
  assert.equal(r.placed.length, 1); assert.equal(r.compact.length, 0, 'duplicate stop dropped');
  // 맞은편(정류장 쪽 반대, 12 m 떨어짐, 반대 방향) = 둘 다
  r = fitFixedStops([st, { x: 0, z: -12, tx: -1, tz: 0 }], { cx: 0, cz: 0, R: 100 });
  assert.equal(r.placed.length, 2, 'opposite pair both stand');
  // taken(서울 쉘터)과 겹치면 뺌
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, taken: [{ x: 2, z: 0 }] });
  assert.equal(r.placed.length + r.compact.length, 0, 'overlapping an existing shelter: dropped');
  // v, ready, 반경
  assert.equal(fitFixedStops([{ ...st, v: 1 }], { cx: 0, cz: 0, R: 100 }).placed.length, 0, 'village stops skipped');
  assert.equal(fitFixedStops([st], { cx: 0, cz: 0, R: 100, ready: () => false }).placed.length + fitFixedStops([st], { cx: 0, cz: 0, R: 100, ready: () => false }).compact.length, 0, 'terrain not ready: skipped');
  assert.equal(fitFixedStops([st], { cx: 500, cz: 0, R: 100 }).placed.length, 0, 'outside radius');
  // 차도: 가로지르는 좁은 길(u 0 자리, 폭 2) → 밀어 세움, 넓은 길(폭 6)은 6 m 밀어도 걸려 작은 쉘터
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, roads: [{ c: 3, w: 2, pts: [[0, -20], [0, 20]] }] });
  assert.ok(r.placed.length === 1 && Ma(r.placed[0].x) >= 5.15, 'slides off a crossing lane');
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, roads: [{ c: 3, w: 6, pts: [[0, -20], [0, 20]] }] });
  assert.ok(r.placed.length === 0 && r.compact.length === 1, 'wide crossing road: compact');
  // Only the last slide fits. The canopy stays in the first cell but the
  // sign reaches a road indexed exclusively in its neighbour, in both axes.
  for (const [tx, tz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const f = { x: 6.4 * tx, z: 6.4 * tz, tx, tz };
    const options = { cx: 0, cz: 0, R: 7, isBlocked: (x, z) => x * tx + z * tz < 8 };
    assert.equal(fitFixedStops([f], options).placed.length, 1);
    const pts = [-5, 5].map(v => [17.36 * tx - v * tz, 17.36 * tz + v * tx]);
    const blocked = fitFixedStops([f], { ...options, roads: [{ c: 5, w: .6, pts }] });
    assert.equal(blocked.placed.length, 0, 'check the sign beyond the stop radius and cell');
    assert.equal(blocked.compact.length, 1);
  }
  assert.deepEqual(FIX_SLIDE.map(Math.abs).sort((a, b) => a - b).at(-1), 6);
  // 그려진 차도 면(onDrawn: 옆길 어귀 + 모퉁이 곡선 + 횡단보도, 가운데선 반폭보다 넓음). 어귀 u -2 ~ 11.5: 지붕 + 기둥(u 4.96)이 6 m 안에 못 서고 7.5 m 뒤에 섬
  const mouthAt = (x, z) => x > -2 && x < 11.5;
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, onDrawn: mouthAt });
  assert.ok(r.placed.length === 1 && r.placed[0].x === -7.5 && r.compact.length === 0, 'drawn side street mouth: the city shelter slides back 7.5 m');
  assert.equal(MOUTH_SLIDE.map(Math.abs).sort((a, b) => a - b).at(-1), 9);
  // 건물에 막혀 못 선 곳은 9 m까지 밀지 않는다(지금처럼 6 m에서 작은 쉘터 또는 기둥)
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, isBlocked: box([-7, 0.3, 15, 0.3, 15, 3, -7, 3]) });
  assert.equal(r.placed.length, 0, 'a building block does not unlock the longer slide');
  // 그려진 차도가 18 m 넘게 이어지면 작은 쉘터도 못 서고, 표지 기둥은 그려진 차도 밖 첫 자리로(기둥은 가운데에서 2.3 m 왼쪽)
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, onDrawn: (x, z) => x > -5 && x < 30 });
  assert.deepEqual(r.compact.map(c => [c.k, c.x]), [[2, -3]], 'sign pole leaves the drawn carriageway');
  // 얕은 어귀(u 3 ~ 9): 1.5 m는 기둥이 걸리고 3 m에서 섬
  r = fitFixedStops([st], { cx: 0, cz: 0, R: 100, onDrawn: (x, z) => x > 3 && x < 9 });
  assert.ok(r.placed.length === 1 && r.placed[0].x === -3, 'slides just clear of the mouth');
}
// 2
const CITIES = { busan: [129.0596, 35.1577], daegu: [128.596, 35.8694], incheon: [126.705, 37.456], gwangju: [126.917, 35.1479], daejeon: [127.385, 36.351], ulsan: [129.3114, 35.5384], sejong: [127.289, 36.48] };
const ALL = [];
for (const f of fs.readdirSync('public/korea').filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join('public/korea', f), 'utf8'))) ALL.push({ name: s[4], x: s[0] / 10, z: s[1] / 10, tx: s[2] / 1000, tz: s[3] / 1000 });
const G = new Map(), gk = (x, z) => Math.floor(x / 400) + ',' + Math.floor(z / 400);
for (const s of ALL) { const k = gk(s.x, s.z); (G.get(k) || G.set(k, []).get(k)).push(s); }
const n400 = s => { let n = 0; const i0 = Math.floor(s.x / 400), j0 = Math.floor(s.z / 400); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const q of G.get(i + ',' + j) || []) if (Mh(q.x - s.x, q.z - s.z) < 400) n++; return n; };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Mh(ax + dx * t - x, az + dz * t - z)); } return d; };
// 런타임 isBlocked와 같은 꼴: 건물 안이거나 윤곽에서 0.45 m 안
const blockedAt = (x, z) => { const c = cellOf(Math.floor(x / 500), Math.floor(z / 500)); return c.b.some(P => inPoly(x, z, P) || edgeD(x, z, P) < 0.45); };
const roadsNear = (x, z, R) => { const out = []; const t0 = Math.floor((x - R) / 500), t1 = Math.floor((x + R) / 500), u0 = Math.floor((z - R) / 500), u1 = Math.floor((z + R) / 500); for (let a = t0; a <= t1; a++) for (let b = u0; b <= u1; b++) for (const [hw, Q, c] of cellOf(a, b).r) { const p = []; for (let i = 0; i < Q.length; i += 2) p.push([Q[i], Q[i + 1]]); out.push({ c, w: hw * 2, pts: p }); } return out; };
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mh(ax + dx * t - x, az + dz * t - z); };
const res = {};
let runtimeCity = null;
for (const [city, [lo, la]] of Object.entries(CITIES)) {
  const [cx, cz] = xz(lo, la), R = 1200;
  const xs = ALL.filter(s => Mh(s.x - cx, s.z - cz) < R + 30).map(s => ({ ...s, v: n400(s) <= 2 ? 1 : undefined }));
  const cand = xs.filter(s => !s.v && Mh(s.x - cx, s.z - cz) < R);
  const roads = roadsNear(cx, cz, R + 60);
  const before = cand.filter(s => pts(s.x, s.z, s.tx, s.tz).some(([x, z]) => blockedAt(x, z))).length;
  const t0 = performance.now(), fit = fitFixedStops(xs, { cx, cz, R, roads, isBlocked: blockedAt }), ms = performance.now() - t0;
  assert.deepEqual(fitFixedStops(xs, { cx, cz, R, roads, isBlocked: blockedAt }), fit, 'deterministic');
  const onRoad = (x, z) => roads.some(r => r.c <= 5 && r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w / 2 + 0.2));
  for (const { f, x, z } of fit.placed) {
    const tl = Mh(f.tx, f.tz), ux = f.tx / tl, uz = f.tz / tl;
    assert.ok(pts(x, z, ux, uz).every(([a, b]) => !blockedAt(a, b) && !onRoad(a, b)), `${city}: fitted shelter clear of buildings and carriageway`);
    const du = (x - f.x) * ux + (z - f.z) * uz, dv = -(x - f.x) * uz + (z - f.z) * ux;
    assert.ok(Ma(du) <= 6 + 1e-6 && Ma(dv) < 1e-6, `${city}: slid along the road at most 6 m`);
  }
  const P = fit.placed.map(p => ({ x: p.x, z: p.z, ux: p.f.tx / Mh(p.f.tx, p.f.tz), uz: p.f.tz / Mh(p.f.tx, p.f.tz) }));
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j], dx = b.x - a.x, dz = b.z - a.z;
    assert.ok(!(Mh(dx, dz) < 3 || (Ma(dx * a.ux + dz * a.uz) < SHELTER_LEN + 0.6 && Ma(-dx * a.uz + dz * a.ux) < SHELTER_DEPTH + 0.6)), `${city}: shelters do not overlap`);
  }
  for (const c of fit.compact) {
    assert.ok(!P.some(p => Mh(p.x - c.x, p.z - c.z) < 3), `${city}: compact stop clear of city shelters`);
    if (c.k === 2) {
      const { x, z } = placeStop(c, () => 0)[0];
      assert.ok(!blockedAt(x, z) && !onRoad(x, z), `${city}: rendered sign clear of buildings and carriageway`);
    }
  }
  const dropped = cand.length - fit.placed.length - fit.compact.length;
  assert.ok(dropped >= 0);
  res[city] = { stops: cand.length, hitBefore: before, placed: fit.placed.length, slid: fit.placed.filter(p => p.x !== p.f.x || p.z !== p.f.z).length, compact: fit.compact.filter(c => c.k === 1).length, pole: fit.compact.filter(c => c.k === 2).length, dropped, ms: +ms.toFixed(0) };
  if (city === 'daegu') runtimeCity = { cx, cz, xs, roads, fit };
}
const sum = k => Object.values(res).reduce((a, r) => a + r[k], 0);
assert.ok(sum('hitBefore') > 50, `today many city shelters hit buildings (${sum('hitBefore')})`);
assert.ok(sum('placed') >= 0.7 * sum('stops'), `most stops keep the city shelter (${sum('placed')} / ${sum('stops')})`);
// 3
{
  const { cx, cz, xs, roads, fit } = runtimeCity;
  const { createBusStops } = await import('../src/props/bus-stops.js');
  const sc = new THREE.Scene();
  sc.userData.xs = xs; sc.userData.xsV = 1;
  const bs = createBusStops({ scene: sc, graph: { busStops: [], edges: [] }, manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 } }, heightAt: () => 0, coverAt: () => 0, isLowSpec: () => false,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => roads, committedCount: 1 }, coll: { push: p => blockedAt(p.x, p.z) ? {} : null }, streetlights: { lamps: [], version: 1 } });
  bs.update(1, { x: cx, z: cz }, 'day');
  const exp = fitFixedStops(xs, { cx, cz, R: 420, roads, isBlocked: blockedAt });
  assert.equal(bs.shelters.count, Math.min(160, exp.placed.length), `runtime shelters = fitted (${bs.shelters.count})`);
  assert.ok(sc.userData.xsKV >= 1 && sc.userData.xsK.length === exp.compact.length, 'compact stops handed over in scene.userData.xsK');
  const kv = sc.userData.xsKV;
  bs.update(1, { x: cx + 200, z: cz }, 'day'); bs.update(1, { x: cx, z: cz }, 'day');
  bs.update(1, { x: cx, z: cz }, 'day');
  const kv2 = sc.userData.xsKV;
  sc.userData.xsV = 2; bs.update(1, { x: cx, z: cz }, 'day');
  assert.equal(sc.userData.xsKV, kv2, 'xsKV unchanged when the compact list is the same');
  void kv;
  const sp = await import('../src/street-props.js');
  const RS = (await import('../public/props/rural-stops.js')).make({ THREE, createStreetProps: sp.createStreetProps, mergeParts: sp.mergeParts, warm: sp.warm, run: sp.run });
  const layer = RS.create({ scene: sc, heightAt: () => 0, isLowSpec: () => false });
  layer.update(1 / 60, { x: cx, z: cz });
  const vIn = xs.filter(s => s.v && (s.x - cx) ** 2 + (s.z - cz) ** 2 < 420 * 420).length, k1 = exp.compact.filter(c => c.k === 1).length, k2 = exp.compact.filter(c => c.k === 2).length;
  assert.equal(layer.stops.length, vIn + exp.compact.length, 'rural-stops draws village + compact stops');
  assert.equal(layer.items.length, 15 * (vIn + k1) + 3 * k2, 'compact = 15 boxes, pole only = 3 boxes');
  layer.dispose();
  bs.dispose();
  assert.equal(sc.userData.xsK.length, 0, 'dispose clears xsK');
  res.runtime = { shelters: bs.stops?.length ?? 0, compact: k1, pole: k2 };
  void fit;
}
console.log(`[PASS] regional-bus-stop-fit | ${Object.entries(res).filter(([k]) => k !== 'runtime').map(([k, r]) => `${k}: ${r.stops} stops, hit before ${r.hitBefore}, city shelters ${r.placed} (slid ${r.slid}), compact ${r.compact}, pole ${r.pole}, omitted ${r.dropped}, ${r.ms} ms`).join(' | ')} | runtime Daegu compact ${res.runtime.compact} pole ${res.runtime.pole}`);
