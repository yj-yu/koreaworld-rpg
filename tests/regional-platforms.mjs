// 승강장 자료가 없던 지방 역의 승강장: 선로 읽기, 섬식과 상대식 고르기, 테두리, 저장된 타일.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { alongLane, axisAt, clearOf, cut, lanesAt, STEP } from '../scripts/regional-platforms/lanes.mjs';
import { GAUGE, ISLAND_MAX, ISLAND_MIN, lengthFor, MIN_LEN, platformsFor, SIDE, trim } from '../scripts/regional-platforms/layout.mjs';
import { rowOf, thin } from '../scripts/regional-platforms/outline.mjs';
import { EST, middle, RailTiles } from '../scripts/regional-platforms/rows.mjs';
import { CLEAR, FALL, levelAt, levelRun, RISE, stationLevels } from '../public/props-ext/station-level.js';
import { inPoly, railOf, segD } from '../scripts/lib/korea-cells.mjs';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`), yes = () => true;
const track = (z, x0 = -200, x1 = 200, s = 0) => Array.from({ length: (x1 - x0) / 10 }, (_, i) => [x0 + i * 10, z, x0 + i * 10 + 10, z, s]), ring = pp => Array.from({ length: pp.length / 2 }, (_, i) => [pp[2 * i] / 10, pp[2 * i + 1] / 10]);
const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += (p[0] * q[1] - q[0] * p[1]) / 2; }); return a; };
// 1) 축과 lane: 나란한 두 선로, 굽은 선로, 끝나는 선로
{
  const R = [...track(0), ...track(12)], a = axisAt(R, 3, 2); near(Math.abs(a.ux), 1, 1e-6, 'along the track'); near(a.d, 2, 1e-6, 'distance'); assert.equal(cut(R, 0, 0, 1, 0, 0).length, 2); const L = lanesAt(R, a, 80); assert.equal(L.length, 2); assert.equal(L[0].o.size, 33);
  const bend = Array.from({ length: 40 }, (_, i) => { const p = k => [600 * Math.sin(k / 60), 600 - 600 * Math.cos(k / 60)]; return [...p(i - 20), ...p(i - 19), 1]; }), b = lanesAt(bend, axisAt(bend, 0, 0), 80); assert.equal(b.length, 1); assert.equal(b[0].o.size, 33, 'follows the bend'); assert.equal(b[0].up, 33, 'on a viaduct');
  assert.ok(lanesAt(track(0, -200, 30), axisAt(track(0, -200, 30), 0, 0), 80)[0].o.size < 25, 'stops where the track ends');
}
// 1-2) 비스듬히 잡힌 축은 한 선로를 따라 바로 선다
{ const R = [...track(0), ...track(11)], skew = { x: 0, z: 0, ux: Math.cos(.08), uz: Math.sin(.08), d: 0 }, a = alongLane(R, skew); near(a.uz, 0, 1e-6, 'straightened'); assert.equal(platformsFor(lanesAt(R, a, 80), 160, yes)[0].c.length, 160 / STEP + 1); }
// 2) 고르기: 넓은 틈은 섬식, 좁은 복선은 바깥 두 편, 단선은 한 편, 막힌 쪽에는 놓지 않는다
{
  const plan = (zs, free = yes, len = 160) => { const R = zs.flatMap(z => track(z)); return platformsFor(lanesAt(R, axisAt(R, 0, zs[0]), len / 2), len, free); };
  const [i] = plan([0, 11]); assert.equal(i.kind, 'island'); near(i.c[0][1] - i.c[0][0], 11 - 2 * GAUGE, 1e-6, 'island width'); assert.equal(plan([0, 11]).length, 1); assert.deepEqual([i.l, i.r], [1, 1]);
  const two = plan([0, 4]); assert.deepEqual(two.map(s => s.kind), ['side', 'side']); assert.ok(two[0].c[0][1] < two[1].c[0][0]); assert.equal(plan([0]).length, 1, 'one side of a single track'); assert.equal(plan([0, 4], (k, o) => o < 0).length, 1); assert.equal(plan([0], () => false).length, 0);
  const wide = plan([0, 24])[0]; assert.equal(wide.l + wide.r, 1, 'a wide gap: beside one track only'); assert.ok(wide.c[0][1] - wide.c[0][0] <= ISLAND_MAX); assert.equal(plan([0, 11, 22]).length, 1, 'islands do not share a track'); assert.equal(plan([0, 11, 15, 26]).length, 2);
  { const R = [...track(0), ...track(11), [40, 0, 80, 11, 0]], a = axisAt(R, 0, 0), s = platformsFor(lanesAt(R, a, 80), 160, yes, clearOf(R, a, GAUGE))[0]; assert.ok((s.k0 + s.c.length - 1) * STEP * a.ux <= 45 && s.k0 * STEP * a.ux <= 45, 'ends before a track that cuts across'); }
  assert.ok(lengthFor(new Set(['KTX', '무궁화호'])) > lengthFor(new Set(['무궁화호']))); assert.ok(lengthFor(new Set(['관광열차'])) < lengthFor(new Set(['무궁화호']))); assert.equal(trim({ k0: -20, c: Array(41).fill([0, 1]) }, 100).c.length, 100 / STEP + 1);
}
// 3) 테두리: 곧은 변은 두 점, 도는 방향, 선로 쪽 변의 표시
{
  assert.equal(thin([[0, 0], [5, 0], [10, 0], [15, .01]]).length, 2); assert.equal(thin([[0, 0], [5, 3], [10, 0]]).length, 3);
  const axis = { x: 100, z: 50, ux: 1, uz: 0 }, [pp, tri, em, roof, up, est] = rowOf({ k0: -10, c: Array(21).fill([2, 8]), l: 1, r: 0 }, axis, { roof: true, up: false }), P = ring(pp); assert.equal(P.length, 4); near(area(P), 600, 1, 'area'); assert.equal(tri.length, 6); assert.deepEqual([roof, up, est], [1, 0, 1]);
  assert.equal(em.replace(/0/g, ''), '1'); const k = em.indexOf('1'); near(P[k][1], 52, .1, 'the marked edge is the one beside the track'); near(P[(k + 1) % 4][1], 52, .1, 'both ends');
}
// 4) 저장된 타일: 다시 구워도 같고, 모든 추정 승강장이 선로 곁에 있으며 선로를 덮지 않는다
execFileSync('node', ['scripts/bake-regional-platforms.mjs', '--check'], { stdio: 'pipe' });
const tiles = new RailTiles('public/korea'), rows = tiles.all().flatMap(k => (tiles.tile(k).j.p || []).filter(r => r[EST])); assert.ok(rows.length > 100, `${rows.length} platforms`); let bytes = 0;
for (const r of rows) {
  const P = ring(r[0]), [cx, cz] = middle(r[0]), at = `${cx.toFixed(0)},${cz.toFixed(0)}`, rails = []; bytes += JSON.stringify(r).length; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) rails.push(...railOf(Math.floor(cx / 500) + a, Math.floor(cz / 500) + b));
  assert.equal(r[2].length, P.length, at); assert.ok(r[2].includes('1'), at); let T = 0; for (let t = 0; t < r[1].length; t += 3) T += Math.abs(area(r[1].slice(t, t + 3).map(i => P[i]))); near(T, Math.abs(area(P)), Math.max(2, Math.abs(area(P)) * .01), `${at} triangles fill it`);
  P.forEach(([x, z], i) => {
    const d = rails.reduce((m, q) => Math.min(m, segD(x, z, ...q)), 1e9); assert.ok(d > GAUGE - .35, `${at} corner ${d.toFixed(2)} m from a track`); if (r[2][i] !== '1') return;
    const [u, v] = P[(i + 1) % P.length], e = rails.reduce((m, q) => Math.min(m, segD((x + u) / 2, (z + v) / 2, ...q)), 1e9); assert.ok(e > GAUGE - .35 && e < GAUGE + .5, `${at} edge ${e.toFixed(2)} m from its track`);
  });
  // 아산역 고가에는 선로 사이를 가로로 잇는 9 m짜리 토막들이 자료에 있다. 달리는 선로가 아니므로 나란한 것만 본다
  const F = r[0].map(v => v / 10), far = P.reduce((m, p) => (Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) > Math.hypot(m[0] - P[0][0], m[1] - P[0][1]) ? p : m)), W = Math.hypot(far[0] - P[0][0], far[1] - P[0][1]), along = q => Math.abs((q[2] - q[0]) * (far[0] - P[0][0]) + (q[3] - q[1]) * (far[1] - P[0][1])) / W / (Math.hypot(q[2] - q[0], q[3] - q[1]) || 1) > .5;
  assert.ok(!rails.some(q => along(q) && inPoly((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, F)), `${at} no track on the platform`); const L = Math.max(...P.map(p => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]))); assert.ok(L >= MIN_LEN - 1 && L < 245, `${at} ${L} m long`); const w = Math.abs(area(P)) / L; assert.ok(w > ISLAND_MIN - .2 && w < Math.max(ISLAND_MAX, SIDE) + .5, `${at} ${w} m wide`);
}
assert.ok(bytes < 40000, `${bytes} bytes for the whole country`); assert.ok(/if \(r\[4\]\)/.test(fs.readFileSync('public/props-ext/railways.js', 'utf8')), 'viaduct walls open at regional platforms');
// 5) 고가역의 선로: 비탈에서도 승강장 길이만큼 수평이고, 낮추지 않으며, 고가의 끝은 그대로다
{
  const deck = (z, x = 0) => [[-800, z, 800, z, 800, z + 60, -800, z + 60].map((v, i) => v + (i & 1 ? 0 : x * 10)), [], '1000', 1, 1, 1], slope = x => x * .02, L = stationLevels([deck(20), deck(140), [[0, 0, 9, 0, 9, 9], [], '100', 0, 0, 1]], slope); assert.equal(L.length, 2, 'only on viaducts'); assert.equal(L[0].y, L[1].y); near(L[0].y, slope(80) + CLEAR, 1e-9, 'over the highest ground');
  const S = Array.from({ length: 121 }, (_, i) => { const x = i * 10 - 600; return [x, 5, slope(x) + 7, 1, i * 10, 7]; }), old = S.map(s => s[2]); levelRun(S, 0, 120, L); const flat = S.filter(s => Math.abs(s[0]) <= 80).map(s => s[2]); near(Math.max(...flat) - Math.min(...flat), 0, 1e-9, 'level at the platforms');
  S.forEach((s, i) => { assert.ok(s[2] >= old[i]); if (i) assert.ok(Math.abs(s[2] - S[i - 1][2]) <= 10 * (RISE + .02) + 1e-6, 'no step'); }); assert.equal(S[0][2], old[0]); assert.equal(S[120][2], old[120]); near(levelAt(L, 186, 5) - levelAt(L, 286, 5), 100 * FALL, 1e-6, 'falls away outside'); assert.equal(levelAt(L, 0, 300), -Infinity);
}
console.log(`[PASS] regional platforms: ${rows.length} estimated platforms beside their tracks, ${(bytes / 1024).toFixed(0)} KB in all`);
