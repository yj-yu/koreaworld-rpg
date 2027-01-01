// Motels and inns (public/props-ext/motels.js): only real ones by name, the front keeps to the bays under its own board, a curtain only where a car
// can drive in, boxes that box-surface.js does not take for something else, few of them from afar, light only after dark.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { frontBoxes, isMotel, kindOf, LETTERS, lodges, plan, upperBoxes } from '../public/props-ext/motels.js';

for (const [n, k] of [['가나모텔', 0], ['모텔가나', 0], ['가나여관', 1], ['가나여인숙', 2]]) { assert.ok(isMotel(n, 5), n); assert.equal(kindOf(n), k); }
for (const [n, c] of [['가나호텔', 5], ['가나게스트하우스모텔', 5], ['가나고시원', 5], ['가나한옥스테이', 5], ['여관머니', 5], ['가나여관임대', 5], ['가나여관탕', 4], ['여관식당', 0], ['모텔', 0]]) assert.ok(!isMotel(n, c), n);
let real = 0;
for (const f of readdirSync(new URL('../public/chunks/', import.meta.url))) if (/^s_/.test(f)) for (const s of JSON.parse(readFileSync(new URL('../public/chunks/' + f, import.meta.url)))) real += isMotel(String(s[4]), s[3]);
assert.ok(real > 400 && real < 800, 'real ones ' + real);
for (const w of ['주차장', '여관', '여인숙', 'MOTEL', 'P']) for (const ch of w) assert.ok(LETTERS[ch]?.every(g => g.slice(g[0] === 'o' ? 1 : 0).every(v => v >= 0 && v <= 1)), ch);

// a wall of three bays of 4.5 m on z = 0 that looks toward +z, in either order of its corners
const box = (pts, tops) => ({ pts, x0: 0, x1: 13.5, z0: -9, z1: 0, top: 18, k: 3, tops });
const ways = [box([0, 0, 13.5, 0, 13.5, -9, 0, -9], { 0: 4.2 }), box([13.5, 0, 0, 0, 0, -9, 13.5, -9], { 0: 4.2 })];
const sign = (x, name = '가나모텔') => [x, .1, 3.4, name, 5, 0, 1, 1], rect = (x, hw = 1.4) => [x, .1, 3.4, 4.05, hw, 0, 1], flat = () => 0, yes = () => true;
for (const b of ways) {
  const f = plan(b, sign(2.2), [rect(2.2)], flat, yes);
  assert.ok(Math.abs(f.x - 4.5) < 1e-6 && Math.abs(f.w - 4.498) < 1e-6 && f.gate && f.nz === 1, 'two bays, the first under its board');
  assert.deepEqual(f.wall.map(v => +v.toFixed(2)), [-4.5, 9]);
  const one = plan(b, sign(2.2), [rect(2.2), rect(6.8)], flat, yes);
  assert.ok(one.x === 2.25 && one.w < 2.25, 'the shop next door keeps its bay');
  assert.equal(plan(b, sign(2.2), [rect(2.2), rect(3.1)], flat, yes), null, 'not under the board of somebody else');
  assert.equal(plan(b, sign(2.2), [rect(2.2), [2.3, .9, 0, 3.43, 2.73, 0, 1]], flat, yes), null, 'not behind the front of a convenience store');
  assert.equal(plan(b, sign(2.2), [rect(2.2)], flat, () => false).gate, 0, 'no curtain where no car can get in');
  assert.equal(plan(b, sign(2.2), [rect(2.2)], x => x * .2, yes), null, 'none on a steep street');
  assert.equal(plan(b, sign(2.2, '가나여관'), [rect(2.2)], flat, yes).gate, 0, 'an inn has a door only');
  const asked = []; plan(b, sign(6.7), [rect(6.7)], flat, (x, z, nx, nz, half) => { asked.push([x, half]); return true; });
  assert.ok(asked.every(([x, half]) => x - half > 0 && x + half < 13.5 && half * 2 > 2.3), 'room for a car, before its own wall');
}
assert.ok(lodges(ways[0], [sign(2.2)]) && !lodges(ways[0], [sign(2.2, '가나호텔')]) && !lodges(ways[0], [sign(40)]));

const M = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3();
const reach = ([x, y, z, sx, sy, sz, , , , turn, roll]) => {
  M.makeRotationFromEuler(E.set(0, turn, 0)).multiply(Q.makeRotationZ(roll));
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const i of [-.5, .5]) for (const j of [-.5, .5]) for (const k of [-.5, .5]) { V.set(sx * i, sy * j, sz * k).applyMatrix4(M); [V.x + x, V.y + y, V.z + z].forEach((v, q) => { b[q] = Math.min(b[q], v); b[q + 3] = Math.max(b[q + 3], v); }); }
  return b;
};
const at = (B, k) => B.filter(b => b[7] <= k && k <= b[8]).length;
const plain = (B, t) => { for (const [, , , sx, sy, sz, c] of B) {
  assert.ok([sx, sy, sz].every(v => v > 0 && Number.isFinite(v)) && c.length === 3 && c.every(v => v >= 0) && c[0] < 5.5 && (c[0] < 1 || c[0] > 4 && c.day?.[0] < .6), `${t}: ${sx} ${sy} ${sz} ${c}`);
  if (c[0] < 1) assert.ok(Math.max(...c) < .63, 'no blown out paint ' + c);
  assert.ok(![.0451, .0401, .0261, .0127, .0137].some(v => Math.abs(sy - v) < .0003) && ![.01595, .06155, .0665, .0457, .0417, .3437, .1873, .0273].some(v => Math.abs(sz - v) < .0004) && Math.abs(sx - .0207) > .0002, `${t}: ${sx} ${sy} ${sz} means something else`);
  if (sz !== .0827) { const f = sz * 100 % 1; assert.ok(f < .239 || f > .301, t + ' is no glass ' + sz); }
} };
let most = 0, far = 0;
for (let seed = 0; seed < 60; seed++) for (const kind of [0, 1, 2]) for (const w of [1.4, 1.9, 2.23, 3.2, 4.48, 4.9]) for (const gate of kind || w < 2.05 ? [0] : [-1, 0, 1]) {
  const top = 2.65 + seed % 5 * .12, high = top + 1, q = { w, top, high, drop: seed % 5 / 11, falls: [0, 1, 2, 3, 4].map(i => -i / 4 * (seed % 5 / 11)), seed: seed * 7919, kind, gate, holes: [[-1, 1, top + .1, top + .75]] }, { B, gate: way, door } = frontBoxes(q);
  plain(B, 'front');
  for (const b of B) { const e = reach(b); assert.ok(e[0] > -w - .2 && e[3] < w + .2 && e[2] > -.05 && e[5] < 1.1 && e[4] < high + .1, `inside its bays ${w} ${kind} ${gate}: ${e}`); }
  // nothing but its own sign box covers the board
  for (const b of B) { const e = reach(b); if (e[5] > .1 && e[5] < .22) assert.ok(!(e[0] < .95 && e[3] > -.95 && e[1] < top + .7 && e[4] > top + .15), 'the board stays free'); }
  if (way) {
    const [c, gw, gh] = way; assert.ok(gw >= 2.3 && gh > 2.1 && Math.abs(c) + gw / 2 < w - .1 && (c > 0 ? door + .5 < c - gw / 2 : door - .5 > c + gw / 2), 'door beside the way in');
    // only the curtain, its rail and guards at the edges stand over the way in, and the strips end above the ground
    for (const b of B) { const e = reach(b); if (e[2] > .05 && e[1] > .1 && e[1] < 2 && e[0] < c + gw / 2 - .16 && e[3] > c - gw / 2 + .16) assert.ok(b[5] === .012 && e[1] > .3, 'curtain ' + e); }
  }
  far = Math.max(far, at(B, 0)); most = Math.max(most, at(B, 3));
}
assert.ok(far <= 24 && most <= 160, `boxes ${far} ${most}`);
const rows = [4.9, 8, 11.1].map(y0 => ({ y0, y1: y0 + 1.7, list: [-3, 0, 3].map(x => [x, 2.1]) }));
for (let seed = 0; seed < 40; seed++) for (const led of [false, true]) {
  const B = upperBoxes(rows, -4.5, 4.5, 4.2, 14, seed * 7919, led); plain(B, 'upstairs');
  for (const b of B) { const e = reach(b); assert.ok(e[0] > -4.55 && e[3] < 4.55 && e[2] > -.02 && e[5] < .12 && e[1] > 4.2 && e[4] < 14, 'on its wall ' + e); }
  assert.equal(at(B, 0), led ? 3 : 0, 'from afar the line of light alone');
  assert.ok(at(B, 1) <= 12 && at(B, 3) <= 130, 'boxes ' + at(B, 1) + ' ' + at(B, 3));
}
const parts = readFileSync(new URL('../public/props-ext/wall-parts.js', import.meta.url), 'utf8');
assert.ok(parts.includes('createMotels(deps, scene, relief)'));
console.log(`motels ok: ${real} real ones, front at most ${most} boxes close by, ${far} from afar`);
