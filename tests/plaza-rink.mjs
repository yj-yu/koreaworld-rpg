// 서울광장 겨울 스케이트장 (public/props-ext/plaza-rink.js): 철, 운영 시간, 배치, 스케이트 타는 사람의 길
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { layout, skaterAt, openAt, SEASON, MAIN, KIDS, WALK, RING, SPOT } from '../public/props-ext/plaza-rink.js';
import { inWindow } from '../public/props-ext/winter-festa.js';
import { OPEN_LAWN } from '../public/props-ext/small-parks-seoul.js';

// 철: 12월 19일 ~ 2월 8일 (2025 ~ 2026 겨울, 서울시 보도자료). 소식 자료와 같은 창
const ev = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')).fest.find(f => f.id === 'plaza-rink');
assert.deepEqual(ev.d, SEASON);
for (const [md, on] of [['1218', false], ['1219', true], ['1231', true], ['0101', true], ['0208', true], ['0209', false], ['0715', false]]) assert.equal(inWindow(md, SEASON), on, md);
// 운영 시간: 일 ~ 금 10:00 ~ 21:30, 토 10:00 ~ 23:00
assert.ok(!openAt(9.9, 2) && openAt(10, 2) && openAt(21.4, 2) && !openAt(21.5, 2) && openAt(22.9, 6) && !openAt(23, 6) && !openAt(3, 6));
// 공휴일(성탄절, 1월 1일, 설)은 토요일 시간
assert.ok(openAt(22.5, 4, true) && !openAt(22.5, 4) && !openAt(23, 4, true));
{ const { holidayOf } = await import('../public/lib/kr-holidays.js'); assert.ok(holidayOf(Date.UTC(2026, 11, 25, 3)) && holidayOf(Date.UTC(2027, 0, 1, 3)) && !holidayOf(Date.UTC(2026, 11, 22, 3))); }

// 배치: 기울어진 잔디(게임 지형, 동서 약 2.5 m) 위에서도 링크는 수평이고 잔디 타원과 노란 마름모 띠 안에 든다
const ground = (x, z) => 41.4 + x * .034 + (z - 97.5) * .011;
const L = layout(ground);
assert.equal(L.rinks.length, 2);
const poly = JSON.parse(fs.readFileSync('public/data/seoul-small-parks.json', 'utf8')).p.find(p => p[0] === '서울광장')[2];
const pip = (x, z) => { let c = false; for (let i = 0, n = poly.length / 2, j = n - 1; i < n; j = i++) { const xi = poly[i * 2], zi = poly[i * 2 + 1], xj = poly[j * 2], zj = poly[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
for (const R of [MAIN, KIDS]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
  const x = R.x + a * (R.hx + WALK), z = R.z + b * (R.hz + WALK);
  assert.ok(pip(x, z), `deck corner on the lawn ${x},${z}`);
  assert.ok(Math.abs(x - SPOT.x) / RING.hx + Math.abs(z - SPOT.z) / RING.hz < 1, `deck corner inside the ring ${x},${z}`);
}
assert.ok(MAIN.z + MAIN.hz + WALK < KIDS.z - KIDS.hz - WALK - 1, 'an aisle between the two decks');
for (const r of L.rinks) {
  const hi = Math.max(...[-1, 1].flatMap(a => [-1, 1].map(b => ground(r.x + a * (r.hx + WALK), r.z + b * (r.hz + WALK)))));
  assert.ok(r.y > hi && r.y < hi + .3, 'ice is level, just above the highest deck corner');
}
// 상자는 모두 땅 위에서 시작하고(공중에 뜬 조각 없음) 크기가 양수
for (const [x, y0, z, , sx, sy, sz] of L.boxes) assert.ok(sx > 0 && sy > 0 && sz > 0 && y0 < ground(x, z) + 8 && y0 > ground(x, z) - 1.6, 'box ' + [x, y0, z]);
assert.ok(L.cabins >= 8 && L.cabins <= 12 && L.colls.length === L.cabins + 2 && L.boxes.length < 260 && L.bulbs.length < 400, JSON.stringify([L.cabins, L.colls.length, L.boxes.length, L.bulbs.length]));
// 편의 시설은 링크 데크와 겹치지 않는다
for (const c of L.colls.slice(2)) for (const d of L.colls.slice(0, 2)) assert.ok(c.x1 < d.x0 || c.x0 > d.x1 || c.z1 < d.z0 || c.z0 > d.z1, 'cabin clear of the decks');

// 스케이트 타는 사람: 늘 얼음 안, 위에서 볼 때 시계 반대 방향, 1초에 5 m를 넘지 않고 진행 방향을 본다
for (const R of L.rinks) for (let i = 0; i < 40; i++) {
  let turn = 0, prev = skaterAt(R, i, 0);
  for (let t = .1; t < 60; t += .1) {
    const p = skaterAt(R, i, t), dx = p[0] - prev[0], dz = p[1] - prev[1];
    assert.ok(Math.abs(p[0] - R.x) < R.hx - .2 && Math.abs(p[1] - R.z) < R.hz - .2, 'on the ice');
    assert.ok(Math.hypot(dx, dz) < .5, 'speed');
    if (Math.hypot(dx, dz) > .02) assert.ok(Math.sin(p[2]) * dx + Math.cos(p[2]) * dz > 0, 'faces where it goes');
    turn += (prev[0] - R.x) * (p[1] - R.z) - (prev[1] - R.z) * (p[0] - R.x);
    prev = p;
  }
  assert.ok(turn < 0, 'anticlockwise seen from above (x east, z south)');
}
// 서울광장 잔디는 동네 공원이 아니다: 정자, 운동기구, 둘레 나무를 놓지 않고 나무 배치 제외 원이 잔디를 덮는다
assert.ok(OPEN_LAWN.has('서울광장'));
const tc = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.map(([la, lo, r]) => [(lo - 126.978) * 88237.38064104556, (37.5665 - la) * 110950, r]);
for (const R of [MAIN, KIDS]) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const x = R.x + a * (R.hx + WALK), z = R.z + b * (R.hz + WALK); assert.ok(tc.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r), 'no tree at ' + [x, z]); }
const src = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8'), en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
assert.ok(src.includes("import('./plaza-rink.js')") && src.includes('prk?.dispose()') && en[ev.n] && en[ev.b]);
console.log('PASS plaza-rink', JSON.stringify({ boxes: L.boxes.length, bulbs: L.bulbs.length, cabins: L.cabins }));
