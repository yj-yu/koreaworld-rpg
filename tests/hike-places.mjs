// 산행은 실제 산에서: 일과의 산행 행은 시민마다 고른 봉우리(routines.json hikes)를 가리킨다.
//   전에는 산행 15명 가운데 13명이 자기 여가 장소(디자인플라자, 야구장, 온실 등)에서 "등산"을 했다
//   (docs/research/frontiers/findings/2026-12-20-hike-places.md). 봉우리 자료: Overture Maps base land class peak (OpenStreetMap, ODbL).
import assert from 'node:assert/strict';
import fs from 'node:fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const R = J('public/data/npc/routines.json'), C = J('public/data/npc/seoul-citizens.json').citizens, peaks = J('data/places/overture-peaks.json').rows;
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 88.4);

let rows = 0; const hikers = new Set();
for (const P of [R.plans, R.plansRest]) for (const [u, p] of Object.entries(P)) for (const r of p) {
  assert.equal(r[2] === 'hike', r[3] === 'hike', `${u}: a hike row and only a hike row uses the hike place`);
  if (r[2] === 'hike') { rows++; hikers.add(u); }
}
assert.ok(rows >= 15 && hikers.size >= 10, `hike rows ${rows}, hikers ${hikers.size}`);
assert.deepEqual(Object.keys(R.hikes).sort(), [...hikers].sort(), 'a mountain for every hiker and for nobody else');

const far = [];
for (const c of C.filter(c => hikers.has(c.uuid))) {
  const m = R.hikes[c.uuid], home = R.homes?.[c.uuid] || c.anchors.home;
  const pk = peaks.find(p => p[0] === m.label && Math.abs(p[1] - m.lat) < 1e-6 && Math.abs(p[2] - m.lon) < 1e-6);
  assert.ok(pk, `${m.label} is a named peak in the source data`);
  assert.ok(pk[3] >= 100, `${m.label} is at least 100 m high (${pk[3]})`);
  const d = km(home, m); far.push(d);
  assert.ok(d <= 8, `${m.label} is within 8 km of home (${d.toFixed(1)})`);
  // 걸어서 다녀올 수 있는 산인가: 평지 시속 5 km, 오르막 600 m에 1시간, 내리막은 그 절반, 길은 직선의 1.3배 (bake-npc-routines.mjs HIKE_H 와 같은 추정)
  const need = 2 * d * 1.3 / 5 + Math.max(0, pk[3] - 40) / 600 * 1.5;
  assert.ok(need <= 2.5 + 1e-9, `${m.label} fits a morning on foot (${need.toFixed(2)} h)`);
  // 전의 목적지였던 여가 장소가 그 산자락이 아닌 한, 산은 여가 장소와 다른 곳이다
  assert.ok(km(c.anchors.leisure, m) > .2, `${m.label} is not the neighbourhood leisure spot`);
}
// 지역 시민은 서울의 산을 가리키지 않는다 (public/npc/national-citizens.js 가 그 지역의 여가 자리로 돌린다)
assert.match(fs.readFileSync(new URL('../public/npc/national-citizens.js', import.meta.url), 'utf8'), /r\[3\] === 'hike' \? \[r\[0\], r\[1\], r\[2\], 'leisure'/);
// 런타임이 산을 anchors.hike 로 넣는다
assert.match(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), /rt\.hikes\?\.\[c\.uuid\] && \(c\.anchors\.hike = rt\.hikes\[c\.uuid\]\)/);
console.log(`[PASS] hike places: ${hikers.size} hikers, ${rows} hike rows, ${new Set(Object.values(R.hikes).map(m => m.label)).size} mountains, mean ${(far.reduce((a, b) => a + b, 0) / far.length).toFixed(1)} km from home (max ${Math.max(...far).toFixed(1)})`);
