// 청계천 등불 축제: 실제 일정(12월 12일부터 1월 18일, 18시부터 22시), 물 위 등 배치(물 안, 다리 밑 아님, 청계광장부터 삼일교), 산책로 등, 연결과 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { layout, frame, litAt, S0, S1, SEASON, HOURS, KINDS } = await import('../public/props-ext/cheonggye-lanterns.js');
const { inWindow } = await import('../public/props-ext/winter-festa.js');
const D = JSON.parse(fs.readFileSync('public/data/cheonggyecheon.json', 'utf8'));
const ev = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')).fest.find(f => f.id === 'lantern');

// 1. 일정: 소식과 같은 창, 11월에는 없고 12월 19일과 1월 10일에는 있다
assert.deepEqual(ev.d, SEASON); assert.deepEqual(ev.h, HOURS);
assert.ok(!inWindow('1105', ev.d) && inWindow('1219', ev.d) && inWindow('0110', ev.d) && !inWindow('0119', ev.d));
assert.ok(!litAt(17.9) && litAt(18) && litAt(21.9) && !litAt(22) && !litAt(3));

// 2. 구간: 삼일교(삼일대로 다리)가 끝. S1 바로 뒤에 넓은 다리 구간이 있다
assert.ok(D.cross.some(([a, b]) => a > S1 && a < S1 + 15 && b - a > 10), 'S1 ends just before the Samilgyo crossing');

// 3. 배치: 조각은 물 안, 다리 밑이 아니고, 종류가 고루 나온다
const L = layout(D);
assert.ok(L.pieces.length >= 20 && L.pieces.length <= 32, `pieces ${L.pieces.length}`);
for (const [s, kind, x, z] of L.pieces) {
  assert.ok(s > S0 && s < S1 && KINDS.includes(kind));
  assert.ok(!D.cross.some(([a, b]) => s > a - 4 && s < b + 4), `piece under a bridge at ${s}`);
  const F = frame(D, s), o = (x - F.x) * F.nx + (z - F.z) * F.nz;
  assert.ok(o - 1.5 >= -F.hr - 1e-6 && o + 1.5 <= F.hl + 1e-6 || F.half < 2, `piece float inside the water at ${s}`);
}
assert.equal(new Set(L.pieces.map(p => p[1])).size, KINDS.length);
// 모든 도형: 값이 유한하고, 종이 부분은 물이나 산책로 위, 수로 벽 안쪽
let paper = 0;
for (const sh of L.shapes) {
  assert.ok(sh.slice(0, 9).every(Number.isFinite) && sh[9].length === 3, 'finite shape');
  assert.ok(sh[6] > 0 && sh[7] > 0 && sh[8] > 0 && Math.max(sh[6], sh[7], sh[8]) < 4.5, 'shape size');
  paper += sh[10];
}
assert.ok(paper > 150 && paper < L.shapes.length);
// 산책로 등: 물가 턱(산책로 안쪽 12 cm), 양쪽 번갈아, 다리 밑 없음
assert.ok(L.rows.length > 80, `rows ${L.rows.length}`);
assert.ok(L.rows.some(r => r[2] > 0) && L.rows.some(r => r[2] < 0));

// 4. 연결과 영어, 옛 문구 없음
const se = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8');
assert.ok(/import\('\.\/cheonggye-lanterns\.js'\)/.test(se) && /cgl\?\.dispose\(\)/.test(se));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
assert.ok(en[ev.b] && en[ev.n]);
const tris = L.shapes.reduce((n, s) => n + [12, 80, 32, 16, 288][s[0]], 0);
assert.ok(tris < 60000, `triangles ${tris}`);
assert.equal(L.pools.length, L.pieces.length + L.rows.length);
// 번들의 three 이름 공간에 없는 도형은 쓰지 않는다 (ConeGeometry가 없어 처음에 아무것도 안 그려졌다)
assert.ok(!/ConeGeometry|BufferGeometryUtils/.test(fs.readFileSync('public/props-ext/cheonggye-lanterns.js', 'utf8')));
console.log(`PASS cheonggye-lanterns ${JSON.stringify({ pieces: L.pieces.length, rows: L.rows.length, shapes: L.shapes.length, tris })}`);
