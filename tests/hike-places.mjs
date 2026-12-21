// 산행은 실제 산에서: 일과의 산행 행은 시민마다 고른 봉우리(routines.json hikes)를 가리킨다.
//   전에는 산행 15명 가운데 13명이 자기 여가 장소(디자인플라자, 야구장, 온실 등)에서 "등산"을 했다
//   (docs/research/frontiers/findings/2026-12-20-hike-places.md). 봉우리 자료: Overture Maps base land class peak (OpenStreetMap, ODbL).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { localDay } from '../public/npc/regional-citizen.js';
import { attachRoutine } from '../public/npc/work-day.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const R = J('public/data/npc/routines.json'), C = J('public/data/npc/seoul-citizens.json').citizens, peaks = J('data/places/overture-peaks.json').rows;
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 88.4);

let rows = 0; const hikers = new Set();
for (const P of [R.plans, R.plansRest]) for (const [u, p] of Object.entries(P)) for (const r of p) {
  assert.equal(r[2] === 'hike', r[3] === 'hike' || r[3] === 'hikeR', `${u}: a hike row and only a hike row uses a hike place`);
  assert.ok(r[3] !== 'hikeR' || P === R.plansRest, `${u}: the long hike place is for rest days only`);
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
const picker = fs.readFileSync(new URL('../public/npc/national-citizens.js', import.meta.url), 'utf8');
assert.match(picker, /local\(routines\.plansRest\[base.uuid\]\)/);
assert.match(picker, /local\(routines\.plans\[base.uuid\]\)/);
for (const u of hikers) for (const rows of [R.plans[u], R.plansRest[u]]) {
  const local = localDay(rows);
  const mountain = r => r[3] === 'hike' || r[3] === 'hikeR';
  assert.deepEqual(local, rows.map(r => mountain(r) ? [r[0],r[1],r[2],'leisure',...r.slice(4)] : r));
  assert.ok(rows.every(r => (r[2] === 'hike') === mountain(r)));
}
// 런타임이 산을 anchors.hike 로 넣는다
assert.match(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), /attachRoutine\(c,\s*rt\)/);
for (const source of C) {
  const n = attachRoutine(structuredClone(source), R);
  assert.deepEqual(n.anchors.hike, R.hikes[n.uuid] ?? source.anchors.hike);
  if (hikers.has(source.uuid)) assert.equal(n.anchors.hike, R.hikes[source.uuid]);
}
// 쉬는 날의 긴 산행 (48, 49회차): 3시간을 넘는 산행은 대중교통으로 가는 산(hikesRest, 장소 표시 hikeR)을 가리키고, 길이가 한 가지가 아니다
const lens = [], longU = new Set();
for (const [u, p] of Object.entries(R.plansRest)) for (const r of p) if (r[2] === 'hike') {
  lens.push(r[1] - r[0]);
  assert.equal(r[3] === 'hikeR', r[1] - r[0] > 3.01, `${u}: a rest day hike over 3 h uses the long hike mountain`);
  if (r[3] === 'hikeR') {
    longU.add(u); const m = R.hikesRest[u], pk = m && peaks.find(q => q[0] === m.label && Math.abs(q[1] - m.lat) < 1e-6 && Math.abs(q[2] - m.lon) < 1e-6);
    assert.ok(pk, `${u}: the long hike mountain is a named peak in the source data`);
    assert.ok(km(R.homes?.[u] || C.find(c => c.uuid === u).anchors.home, m) <= 15, `${m.label} is within 15 km of home`);
    assert.ok(r[1] <= 15.01, `${u}: back down by 15:00`);
    // 돌아오는 구간 (51회차): 긴 산행 바로 뒤에는 집까지 오는 시간(거리 / 시속 20 km + 15분)만큼 다른 곳의 일정이 없다
    const back = Math.ceil((km(R.homes?.[u] || C.find(c => c.uuid === u).anchors.home, m) / 20 + .25) / .25 - 1e-9) * .25, nx = p[p.indexOf(r) + 1];
    assert.ok(!nx || nx[3] === 'home' && nx[6] !== 'nap' && nx[1] - nx[0] >= back - .01 || nx[6] !== nx[2] && nx[6] !== 'nap', `${u}: ${back} h to get home after the long hike (next ${nx?.[2]} ${nx?.[0]} to ${nx?.[1]})`);
  }
}
assert.deepEqual(Object.keys(R.hikesRest || {}).sort(), [...longU].sort(), 'a long hike mountain for every long hiker and for nobody else');
assert.ok(lens.some(l => l <= 3) && lens.some(l => l > 3 && l <= 4.25) && lens.some(l => l >= 5), `rest day hikes come in short, half day and long lengths (${lens.join(', ')})`);
for (const c of C) assert.deepEqual(attachRoutine(structuredClone(c), R).anchors.hikeR, R.hikesRest[c.uuid] ?? c.anchors.hikeR);
console.log(`[PASS] hike places: ${hikers.size} hikers, ${rows} hike rows, ${new Set(Object.values(R.hikes).map(m => m.label)).size} mountains, mean ${(far.reduce((a, b) => a + b, 0) / far.length).toFixed(1)} km from home (max ${Math.max(...far).toFixed(1)})`);
