// Old eating places (노포) and tea rooms: who gets one, and that guests, staff and plates find what they need there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { isOld, listed, LIST, STREETS } from '../public/interact/rooms/old-list.js';

const ctx = new Proxy({ measureText: () => ({ width: 30 }) }, { get: (o, k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));

// Every documented shop is known at its place only, and has an old room whatever its number is.
for (const [name, x, z, year] of LIST) {
  assert.ok(year > 1880 && year < 1990, name);
  assert.equal(listed(name + ' 본점', x + 20, z), year);
  assert.equal(listed(name, x + 400, z), 0, name + ' elsewhere is another shop');
  assert.ok(isOld('rest', 'food', name, { x, z }, 0) && isOld('rest', 'food', name, { x, z }, 0xffffffff), name);
}
// Tea rooms by name; chains and new cafes that borrow the word are not old. A new franchise branch is not old either.
assert.ok(isOld('cafe', 'cafe', '은하수다방', { x: 0, z: 0 }, 5));
for (const n of ['빽다방', '청년다방', '감성커피']) assert.ok(!isOld('cafe', 'cafe', n, { x: 0, z: 0 }, 5), n);
for (let i = 0; i < 40; i++) assert.ok(!isOld('rest', 'food', '행복국밥 을지로점', { x: 1500, z: 0 }, i * 0x4000001));
// Common in the old streets, rare elsewhere (both shares are estimates).
const share = (x, z) => { let n = 0; for (let i = 0; i < 4000; i++) n += isOld('rest', 'food', '가나밥상', { x, z }, (i * 2654435761) >>> 0); return n / 4000; };
const [a, b, c, d, s] = STREETS[0];
assert.ok(Math.abs(share((a + b) / 2, (c + d) / 2) - s) < .04);
assert.ok(share(9000, 9000) > .02 && share(9000, 9000) < .06);

// The rooms: soup house, china and drum tables, tea room; with and without the winter stove.
const looks = new Set();
for (const [kind, sk, name] of [['rest', 'food', '이문설농탕'], ['rest', 'meat', '마포진짜원조최대포'], ['rest', 'food', '진아춘'], ['rest', 'noodle', '평래옥'], ['cafe', 'cafe', '학림다방']]) {
  const [, x, z] = LIST.find(l => l[0] === name);
  const build = low => buildInterior(THREE, kind, name, J.menu[kind], sk, { shop: { x, z }, real: true, low });
  const r = build(false), l = build(true);
  assert.ok(r.old && l.old, name);
  assert.deepEqual(r.seats, l.seats); assert.deepEqual(r.solid, l.solid);
  assert.equal(r.seats.length, kind === 'rest' ? 28 : 16);
  looks.add(JSON.stringify(r.solid));
  const meshes = []; r.group.traverse(o => { if (o.isMesh) meshes.push(o); });
  assert.ok(meshes.length <= 12 && meshes.every(o => o.layers.isEnabled(LAYER)), name + ' draws ' + meshes.length);
  assert.ok(meshes.every(o => o.geometry.attributes.position.array.every(Number.isFinite)));
  assert.ok(r.group.children[0].userData.triangles < 65000, name);
  assert.ok(l.group.children[0].userData.triangles < r.group.children[0].userData.triangles);
  for (const [px, pz] of [r.door, r.counter, ...r.seats]) assert.ok(!r.solid.some(([p, q, u, v]) => px > p && px < u && pz > q && pz < v), name + ' blocked ' + [px, pz]);
  // A guest walks from the door to the till and to within reach of every table.
  const free = (u, v) => Math.abs(u) < r.W / 2 - .3 && Math.abs(v) < r.D / 2 - .3 && !r.solid.some(([p, q, e, f]) => u > p - .22 && u < e + .22 && v > q - .22 && v < f + .22);
  const seen = new Set(), q = [[Math.round(r.counter[0] * 10), Math.round(r.counter[1] * 10)]];
  for (let i = 0; i < q.length; i++) { const [u, v] = q[i], k = u * 1000 + v; if (seen.has(k) || !free(u / 10, v / 10)) continue; seen.add(k); q.push([u - 1, v], [u + 1, v], [u, v - 1], [u, v + 1]); }
  const near = (x0, z0, m) => [...seen].some(k => { const u = Math.round(k / 1000), v = k - u * 1000; return Math.hypot(u / 10 - x0, v / 10 - z0) < m; });
  assert.ok(near(...r.door, .5), name + ' door to till');
  for (const [sx, sz] of r.seats) assert.ok(near(sx, sz, 1.3), name + ' seat out of reach ' + [sx, sz]);
  r.dispose(); l.dispose();
}
assert.ok(looks.size >= 3, 'different rooms ' + looks.size);
console.log('old rooms ok');
