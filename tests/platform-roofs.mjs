// 승강장 지붕 표(public/props-ext/platform-roofs.js): 열쇠가 실제 승강장과 역 건물을 가리키고, 지붕이 표대로 그려지는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HOUSE_ROOFS, PLATFORM_ROOFS, SPAN_ROOFS, roofAt } from '../public/props-ext/platform-roofs.js';
import { ROOF } from '../public/props-ext/station-house.js';
import { platformKit, spanRoof } from '../public/props-ext/rail-viaduct.js';

const dir = new URL('../public/rail/', import.meta.url), platforms = new Set();
for (const f of fs.readdirSync(dir)) for (const L of Object.values(JSON.parse(fs.readFileSync(new URL(f, dir))).p || {})) for (const a of L) platforms.add(a[0][0] + ',' + a[0][1]);
for (const [key, bands] of PLATFORM_ROOFS) {
  assert.ok(platforms.has(key), `platform ${key} exists in public/rail`);
  assert.equal(bands.at(-1)[1], 1, `bands of ${key} reach the end`);
  assert.ok(bands.every((b, i) => !i || b[1] > bands[i - 1][1]), `bands of ${key} rise`);
}
for (const key in HOUSE_ROOFS) assert.ok(ROOF.has(key), `house roof ${key}`);
assert.equal(roofAt(undefined, .5), undefined);

// 길이 100 m, 폭 6 m 승강장: 앞 40 %는 지붕이 없다
const xs = [0, 100, 100, 0], zs = [0, 0, 6, 6], RED = [.4, .1, .1];
const draw = extra => { const Q = []; platformKit((a, b, c, d, col) => Q.push([a, b, c, d, col]), { n: 4, X: i => xs[i], Z: i => zs[i], em: '0000', Y: 1, near: true, roof: true, psd: false, walls: false, ...extra }); return Q; };
const over = Q => Q.filter(q => q.slice(0, 4).every(p => p[1] > 4));
const plain = draw({}), part = draw({ bands: [[null, .4], [RED, 1]] });
assert.ok(over(plain).some(q => q[0][0] < 10), 'a covered platform has a roof from end to end');
assert.ok(over(part).length && over(part).every(q => q.slice(0, 4).every(p => p[0] > 36)), 'no roof in the open band');
assert.ok(part.some(q => q[4] === RED), 'the roof has the colour of its band');
assert.ok(part.length < plain.length, 'an open band costs less');
// 두 승강장과 선로를 함께 덮는 지붕
for (const [key, s] of SPAN_ROOFS) {
  assert.ok(platforms.has(key) && platforms.has(s.other), `span ${key}`);
  assert.equal(SPAN_ROOFS.get(s.other).other, key);
}
assert.equal(over(draw({ spanned: true })).length, 0, 'a spanned platform draws no roof of its own');
const span = [];
spanRoof((a, b, c, d, col) => span.push([a, b, c, d, col]), { a: [0, 0, 100, 0, 100, 4, 0, 4], b: [100, 16, 0, 16, 0, 12, 100, 12], Y: 1, near: true, colour: RED });
const roof = span.filter(q => q[4] === RED), normal = ([a, b, , d]) => (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
assert.ok(roof.length && roof.every(q => normal(q) > 0), 'the roof faces up');
assert.ok(Math.min(...roof.flat().filter(Array.isArray).map(p => p[2])) < 0 && Math.max(...roof.flat().filter(Array.isArray).map(p => p[2])) > 16, 'it covers both platforms');
assert.ok(span.flatMap(q => q.slice(0, 4)).filter(p => p[2] > 5.4 && p[2] < 10.6).every(p => p[1] > 1 + 5.2), 'nothing hangs into the wires over the tracks');
console.log('[platform-roofs] PASS', PLATFORM_ROOFS.size, 'platforms');
