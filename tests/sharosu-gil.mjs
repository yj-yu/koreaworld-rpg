// Sharosu-gil (public/props-ext/sharosu-gil.js and its entry in myeongdong-street.js): the street line against the road chunks, the rows of
// the paving, the gate sign, and the triangles of the parts. Run: node tests/sharosu-gil.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildingsOf } from '../scripts/snu-station/build.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { pip } from '../public/props-ext/alley-life.js';
import { gate, LIM, LINE, rows, SHOW, TILES } from '../public/props-ext/sharosu-gil.js';
import { newPart, shaper } from '../public/props-ext/red-road.js';
import { AREAS, streetDistance } from '../public/props-ext/myeongdong-street.js';
const url = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(readFileSync(url(p), 'utf8'));

// every bend of the line lies on a lane of the map, and no lane piece in between is left out
const lanes = TILES.flatMap(([x, z]) => { const b = readFileSync(url(`public/chunks/c_${x}_${z}.bin`)); return decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads.filter(r => r.c === 4 || r.c === 5); }).map(r => [r.c, ...r.pts]);
const R = rows();
for (const [x, z] of LINE) assert.ok(streetDistance(lanes, x, z) < 1.5, `${x}, ${z} is off the map`);
for (const [x, z] of R) assert.ok(streetDistance(lanes, x, z) < 2.5, `row ${x.toFixed(0)}, ${z.toFixed(0)} leaves the lane`);
assert.ok(R.at(-1)[4] > 560 && R.at(-1)[4] < 640, 'about 600 m');
for (let i = 1; i < R.length; i++) {
  const [ax, az, ux, uz] = R[i - 1], [bx, bz, vx, vz] = R[i];
  assert.ok(Math.abs(Math.hypot(vx, vz) - 1) < 1e-6 && Math.hypot(bx - ax, bz - az) < 1.8);
  assert.ok(Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) * LIM < 1.6, 'the paving folds in a bend');
}
// the middle of the alley is clear of houses
const B = TILES.flatMap(([x, z]) => buildingsOf(`${x}_${z}`));
assert.equal(R.filter(([x, z]) => B.some(b => pip(x, z, b.pts))).length, 0, 'a row inside a building');

// gate: stands on the ground, arm to local +x, triangles face outward or are flat pictures
const o = newPart(); gate(shaper(o, 0, 0, 0, 0), [640, 256, 192, 256]);
const xs = o.P.filter((_, i) => i % 3 === 0), ys = o.P.filter((_, i) => i % 3 === 1);
assert.ok(Math.min(...ys) === 0 && Math.max(...ys) > 5.8 && Math.max(...ys) < 6.4 && Math.max(...xs) > 2.9 && Math.min(...xs) > -.5);
for (let i = 0; i < o.I.length; i += 3) {
  const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(j => o.P[o.I[i + k] * 3 + j])), u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [0, 1, 2].map(k => o.N[o.I[i] * 3 + k]);
  assert.ok(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > -1e-9, 'a face of the gate points inward');
}
assert.ok(o.I.length / 3 < 260);

// signs: the area has its street line, its box holds the line, the far visitor pays nothing
const area = AREAS.find(a => a.id === 'sharosu'), D = json('public/data/sharosu-street.json');
assert.deepEqual(D.lines[0].slice(1), LINE.flat(), 'sharosu-street.json holds another line');
for (const [x, z] of LINE) assert.ok(x >= area.box[0] && x <= area.box[1] && z >= area.box[2] && z <= area.box[3]);
assert.deepEqual(area.tiles, TILES); assert.ok(area.style && SHOW < 600);
for (const f of ['public/props-ext/sharosu-gil.js', 'tests/sharosu-gil.mjs']) assert.ok(existsSync(url(f)) && !/[\u2014\u2013\u00b7]/.test(readFileSync(url(f), 'utf8')));
console.log('sharosu-gil: ok,', R.length, 'rows,', Math.round(R.at(-1)[4]), 'm');
