// 구운 지방 열차 시각표(public/data/regional-trains.json, public/korea/tt_*.json)와 굽는 도구. 다시 구우면 같고, 휴대폰 예산 안이고, 실제 운행 횟수와 맞는지 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { bake, present } from '../scripts/bake-regional-trains.mjs';
import { compact, dayMask, delayQuantiles, weekdayOf } from '../scripts/regional-trains/read-timetable.mjs';
import { anchors, bridgeGaps, buildGraph, Heap, route, toXZ } from '../scripts/regional-trains/rail-graph.mjs';
import { createRouter } from '../scripts/regional-trains/pick-route.mjs';
import { cutTrain, simplify, TILE } from '../scripts/regional-trains/cut-tiles.mjs';
import { decodeTile } from '../public/props-ext/timetable/store.js';

const DIR = new URL('../public/', import.meta.url), INDEX = 'data/regional-trains.json', tileFile = k => `korea/tt_${k}.json`, read = f => fs.readFileSync(new URL(f, DIR), 'utf8');
// 1) 저장된 파일은 입력에서 그대로 다시 나온다
const { files, stats } = bake(); assert.deepEqual(present().sort(), [...files.keys()].sort()); for (const [f, s] of files) assert.equal(read(f), s, f + ' is stale: node scripts/bake-regional-trains.mjs');
assert.ok(stats.none.length < stats.legs * .005, `${stats.none.length} legs without tracks`);
const I = JSON.parse(read(INDEX)), S = I.stations, id = n => { const i = S.findIndex(s => s[0] === n); assert.ok(i >= 0, n); return i; };
// 2) 크기: 휴대폰이 한 번에 드는 것은 목차와 타일 최대 네 장
const gz = f => gzipSync(read(f)).length, tiles = I.tiles.map(k => [k, JSON.parse(read(tileFile(k)))]), top = Math.max(...I.tiles.map(k => gz(tileFile(k))));
assert.ok(gz(INDEX) < 14e3 && top < 9e3, `index ${gz(INDEX)}, largest tile ${top}`); assert.ok(I.tiles.length > 150);
// 3) 값: 번호가 맞고, 시각이 앞으로 가고, 길이 제 타일 안에 있다
let passes = 0; const both = new Map();
for (const [k, j] of tiles) {
  const t = decodeTile(j), [gx, gz] = k.split('_').map(Number);
  for (const w of t.ways) { assert.ok(w.L > 0); assert.ok(w.x0 >= gx * TILE - 1 && w.x1 <= (gx + 1) * TILE + 1 && w.z0 >= gz * TILE - 1 && w.z1 <= (gz + 1) * TILE + 1, k + ' way in its tile'); }
  for (const p of t.passes) { passes++; assert.ok(I.trains[p.train] && t.ways[p.way] && p.t1 >= p.t0 && p.t0 >= 0 && p.t1 < 2000); for (let i = 0; i < p.calls.length; i += 3) assert.ok(S[p.calls[i]] && p.calls[i + 2] >= 0 && p.calls[i + 1] >= p.t0 - 1 && p.calls[i + 1] <= p.t1 + 1); const [T, no] = I.trains[p.train]; if (T < 5) { const q = both.get(k) || both.set(k, [0, 0]).get(k); q[no % 2]++; } }
}
assert.equal(passes, stats.passes);
// 4) 상행(짝수)과 하행(홀수)이 타일마다 엇비슷하다: 되돌아가는 길을 뒤집지 않으면 한쪽으로 쏠린다
for (const [k, [a, b]] of both) if (a + b > 120) assert.ok(Math.abs(a - b) < (a + b) * .25, `${k} up ${a} down ${b}`);
// 5) 경주역 KTX 하루 횟수: 주중 94회, 주말 111회(KPI뉴스 2026-08, trains.js KTX_WE와 같은 출처)에서 15 % 안
{
  const src = JSON.parse(fs.readFileSync(new URL('../data/transit/regional-trains.json', import.meta.url))), g = src.stations.findIndex(s => s[0] === '경주');
  const day = w => src.trains.filter(t => t[0] === 0 && t[2] >> w & 1 && t[4].some(s => s[0] === g)).length;
  for (const [w, n] of [[2, 94], [3, 94], [6, 111], [0, 111]]) assert.ok(Math.abs(day(w) / n - 1) < .15, `Gyeongju weekday ${w}: ${day(w)}`);
  assert.equal(src.trains.length, I.trains.length); assert.ok(src.trains.every(t => t[2] > 0 && t[2] < 128 && t[4].every((s, i, a) => s[2] >= s[1] && (!i || s[1] >= a[i - 1][2]))), 'times never run backwards');
}
// 6) 도구: 요일, 지연, 힙, 길 찾기, 끊긴 곳, 타일 나누기
assert.equal(weekdayOf('2026-12-26'), 6);
const runs = ['2026-10-05', '2026-10-12', '2026-10-06', '2026-10-13'].map((date, i) => ({ date, status: i < 2 ? 'ok' : 'unavailable', timetable: 't1', delays: i < 2 ? [null, 0, 4] : null }));
assert.equal(dayMask(runs), 1 << 1); assert.deepEqual(delayQuantiles(runs), [0, 4, 4]);
assert.equal(compact({ type: 'KTX', number: '1', runs: [], timetables: [{ id: 't1', stops: [] }] }, new Map()), null, 'a train that never ran');
{ const h = new Heap(), v = [5, 3, 9, 1, 7, 2]; for (const k of v) h.push(k, k * 10); assert.deepEqual(v.map(() => h.pop()[0]), [1, 2, 3, 5, 7, 9]); }
{
  const line = (name, tier, coords) => ({ name, tier, coords }), g = buildGraph([line('경부선', 'main', [[127, 37], [127, 36.9], [127.1, 36.8]]), line('경부고속선', 'hs', [[127.0001, 37], [127.1, 36.8]]), line('가', 'branch', [[127.1, 36.78], [127.1, 36.7]])]);
  const A = anchors(g, ...toXZ(127, 37)), B = anchors(g, ...toXZ(127.1, 36.8)), fast = route(g, A, B), slow = route(g, A, B, t => (t === 'hsOnly' ? 0 : 1));
  assert.ok(fast.L < slow.L && fast.sec < slow.sec, 'only the high speed line is short'); const C = anchors(g, ...toXZ(127.1, 36.7));
  assert.equal(route(g, A, C), null); assert.ok(bridgeGaps(g) > 0); assert.ok(route(g, A, C), 'the 2 km gap is bridged');
}
// A short, connected track near one station is not a 20 km route to the next.
// A modest offset at the end of the mapped track must still work.
{
  const graph = buildGraph([{ tier: 'main', coords: [[127, 37], [127, 36.98]] }]);
  const router = createRouter(graph, [['A', 37, 127], ['B', 36.97, 127], ['C', 36.8, 127]]);
  const local = router.leg(1, 0, 1, 5);
  assert.ok(!local.straight && local.L > 0);
  for (const [a, b] of [[0, 2], [2, 0]]) {
    const leg = router.leg(1, a, b, 17);
    assert.ok(leg.straight, 'do not attach a distant station to the last nearby track');
    const { parts, gaps } = cutTrain([{ ...leg, dep: 574, arr: 591 }]);
    assert.equal(parts.length, 0);
    assert.ok(gaps.size > 0);
  }
}
assert.deepEqual(simplify([[0, 0], [50, 3], [100, 0], [100, 80]]), [[0, 0], [100, 0], [100, 80]]);
{ const { parts, gaps } = cutTrain([{ pts: [[100, 100], [TILE * 2 + 100, 100]], dep: 0, arr: 20 }, { pts: [[TILE * 2 + 100, 100], [TILE * 3 + 100, 100]], dep: 21, arr: 31, straight: true }]); assert.deepEqual(parts.map(p => p.key), ['0_0', '1_0', '2_0']); assert.ok(gaps.has('2_0') && gaps.has('3_0')); for (let i = 1; i < 3; i++) assert.ok(Math.abs(parts[i].t0 - parts[i - 1].t1) < 1e-6); }
console.log(`[PASS] regional timetable data: ${I.trains.length} trains, ${S.length} stations, ${I.tiles.length} tiles, ${passes} passes, largest tile ${(top / 1024).toFixed(1)} KB compressed`);
