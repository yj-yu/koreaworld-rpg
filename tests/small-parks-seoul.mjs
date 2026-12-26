// Seoul small parks (public/props-ext/small-parks-seoul.js): data file and outline helpers
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { hash } from '../public/props-ext/alley-life.js';
import { area, edgeD, axis, plan, edgeWalk, playable, isSmallPark } from '../public/props-ext/small-parks-seoul.js';

const J = JSON.parse(fs.readFileSync(new URL('../public/data/seoul-small-parks.json', import.meta.url), 'utf8'));
assert.ok(J.p.length > 2000, 'parks ' + J.p.length);
assert.match(J.src, /ODbL/);
assert.ok(/estimat/i.test(J.note));
for (const [nm, a, P] of J.p) {
  assert.ok(P.length >= 6 && P.length % 2 === 0, nm);
  assert.ok(a >= 300 && a <= 30000, nm + ' ' + a);
  assert.ok(Math.abs(area(P) - a) < Math.max(80, a * .25), nm + ' simplified area ' + area(P) + ' vs ' + a);
}
// a 40 x 20 m park, both windings
const Pa = [0, 0, 40, 0, 40, 20, 0, 20], Pb = [0, 0, 0, 20, 40, 20, 40, 0];
assert.equal(area(Pa), 800);
assert.equal(edgeD(20, 10, Pa), 10);
assert.ok(Math.abs(Math.abs(axis(Pa)) - Math.PI / 2) < 1e-9, 'longest edge along x');
for (const P of [Pa, Pb]) {
  const w = edgeWalk(P, 7, 1.8);
  assert.ok(w.length >= 14, 'edge points ' + w.length);
  for (const [x, z, yaw] of w) {
    assert.ok(x > 0 && x < 40 && z > 0 && z < 20, 'inside ' + x + ',' + z);
    const d = Math.min(x, 40 - x, z, 20 - z);
    assert.ok(d > 1 && d < 1.8 + 1e-9, 'set in about 1.8 m: ' + d);
    // facing in: a step along the yaw lands inside
    const fx = x + Math.sin(yaw), fz = z + Math.cos(yaw);
    if (Math.abs(d - 1.8) < 1e-9 && Math.min(x, 40 - x, z, 20 - z, 5) === Math.min(x, 40 - x, z, 20 - z) && [x, 40 - x, z, 20 - z].filter(v => v < 3).length === 1) assert.ok(edgeD(fx, fz, P) > d, 'faces in');
  }
}
const small = plan([0, 0, 20, 0, 20, 20, 0, 20], 1), big = plan([0, 0, 100, 0, 100, 60, 0, 60], 1);
assert.equal(small.yard, false, 'no exercise yard under 1,000 m2');
assert.equal(small.benches, 2);
assert.equal(big.benches, 6);
let yards = 0; for (let s = 0; s < 400; s++) yards += plan([0, 0, 100, 0, 100, 60, 0, 60], s).yard;
assert.ok(yards > 260 && yards < 340, 'about 75 % of big parks get a yard: ' + yards);
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('sp?.dispose()'));
// what stands on the yards (small-park-sets.js): boxes on their floor, solids that fit the shapes, a small cost
const { levelOf, HX, HZ, KINDS, kindOf, maker, pergola, yard } = await import('../public/props-ext/small-park-sets.js');
const make = (f, x = 0, z = 0, yaw = 0, gy = 0) => { const b = [], c = [], m = maker(x, z, yaw, gy, b, c); f(m); return [b, c]; };
const rnd = seed => i => { const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5; return v - Math.floor(v); };
// highest box over a point (yaw 0 pieces, boxes taken by their outline seen from above)
const topAt = (B, x, z) => Math.max(...B.map(([bx, by, bz, yaw, sx, sy, sz, , p]) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - bx, dz = z - bz, u = c * dx - s * dz, v = s * dx + c * dz, hz = (Math.abs(Math.cos(p)) * sz + Math.abs(Math.sin(p)) * sy) / 2;
  return Math.abs(u) <= sx / 2 && Math.abs(v) <= hz ? by + (Math.abs(Math.cos(p)) * sy + Math.abs(Math.sin(p)) * sz) / 2 : -9;
}));
for (const kind of KINDS) for (let seed = 1; seed < 40; seed++) {
  const [B, C] = make(m => yard(m, kind, .3, rnd(seed)));
  assert.ok(B.length <= 130 && B.filter(b => !b[9]).length <= 40, kind + " boxes " + B.length + " " + B.filter(b => !b[9]).length);
  for (const b of B) { assert.ok([b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[8]].every(Number.isFinite) && b[7].length === 3 && b[7].every(v => v >= 0 && v <= 1), kind + ' box ' + b); assert.ok(Math.min(b[4], b[5], b[6]) > 0); assert.ok(Math.abs(b[0]) <= HX && Math.abs(b[2]) <= HZ, kind + ' box centre inside the yard'); }
  for (const c of C) {
    assert.ok(c.x0 >= -HX && c.x1 <= HX && c.z0 >= -HZ && c.z1 <= HZ && c.top > 0 && c.top < 3.6, kind + ' solid inside the yard');
    const t = Math.max(...[.1, .3, .5, .7, .9].flatMap(i => [.1, .3, .5, .7, .9].map(j => topAt(B, c.x0 + (c.x1 - c.x0) * i, c.z0 + (c.z1 - c.z0) * j)))); assert.ok(t > c.top - .3, kind + ' solid with nothing in it, top ' + c.top + ' over ' + t);
  }
}
for (const [yaw, gy] of [[0, 0], [1.1, 40]]) { const [B, C] = make(m => { m.ground(2.2, 2.2); pergola(m, .3, rnd(3)); }, 100, -50, yaw, gy), g = C[0]; assert.ok(g.walkableRoof && g.ledge && g.top === gy && g.lb === gy, 'a floor to stand on'); assert.ok(B.every(b => Math.hypot(b[0] - 100, b[2] + 50) < 3.6 && b[1] > gy - .3 && b[1] < gy + 3)); }
// a second playground never beside a known one, none in squares and historic places
assert.equal(kindOf(.7, true), 'gym'); assert.equal(kindOf(.7, false), 'play'); assert.equal(kindOf(.95, false), 'swing');
for (const nm of ['미소어린이공원', '620 역사문화공원', '경찰기념공원', '국사봉 정상', '우정총국시민광장', '안산자연학습장']) assert.equal(playable(nm, 10, 20, false), false, nm);
const N = JSON.parse(fs.readFileSync(new URL('../public/data/nature/play-parks.json', import.meta.url), 'utf8')), known = new Set([...N.skip, ...Object.keys(N.osm).map(Number)]), count = { gym: 0, play: 0, swing: 0 }, Y = [];
J.p.forEach(([nm, , P], i) => {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, seed = Math.round(cx * 3) ^ Math.round(cz * 7), pl = plan(P, seed); let kind = null;
  if (pl.yard) { kind = kindOf(hash(seed, 13), !playable(nm, cx, cz, known.has(i))); count[kind]++; if (known.has(i)) assert.equal(kind, 'gym'); }
  if (kind || pl.pergola) Y.push([cx, cz, kind, pl.pergola, pl.benches]);
});
assert.ok(count.play > 150 && count.swing > 50 && count.gym > count.play, JSON.stringify(count));
// added over the plain boxes that stood here before (yard 16, pergola 18 without its benches), every yard and pergola of the plan taken as built and half of the benches, whose 12 frame pieces are left out far off: seen and shadow pass
let worst = 0; const size = Object.fromEntries(KINDS.map(k => [k, [2, 1, 0].map(f => Math.max(...[1, 2, 3, 4, 5, 6, 7, 8].map(s => make(m => yard(m, k, .3, rnd(s)))[0].filter(b => b[9] <= f).length)))])), pg = make(m => pergola(m, .3, rnd(1)))[0], pgs = [2, 1, 0].map(f => pg.filter(b => b[9] <= f).length);
for (const [x, z] of Y) { let n = 0; Y.map(y => [Math.hypot(y[0] - x, y[1] - z), y]).filter(y => y[0] < 400).sort((a, b) => a[0] - b[0]).forEach(([d, [, , k, p, q]], rank) => { const v = levelOf(rank, d), l = 2 - Math.floor(v); n += (k ? size[k][l] - 16 : 0) + (p ? pgs[l] - 18 : 0) - (v === 0 ? 12 * ((p ? 2 : 0) + q / 2) : 0); }); worst = Math.max(worst, n); }
assert.ok(worst * 24 <= 6000, 'seen and shadow pass, triangles ' + worst * 24);
console.log('yards', JSON.stringify(count), 'boxes near, middle and far', JSON.stringify(size), 'pergola', pgs, 'worst place: +' + worst + ' boxes, +' + worst * 12 + ' triangles');
console.log('small-parks-seoul: PASS (' + J.p.length + ' parks)');

// Palace grounds and shrines are no neighbourhood parks, and every spot in the list is one outline of the data
const boxes = J.p.map(([nm, , P]) => { const X = P.filter((_, i) => !(i % 2)), Z = P.filter((_, i) => i % 2); return { nm, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; });
assert.equal(boxes.filter(b => !isSmallPark(b) && !['서울광장', '서울시립 남서울미술관'].includes(b.nm)).length, 8);
