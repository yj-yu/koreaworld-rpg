// The simple cafe tables of a street model are found as whole sets, and the sets that replace them are sound shapes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { byWall, findSets, isCafe, NEAR, SERVES, settle, terraceSet } from '../public/props-ext/cafe-terraces.js';
import { shape } from '../public/props/shop-alley-shapes.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const [street, want, under] of [['seongsu', 72, 31], ['gyeongnidan', 67, 35]]) {
  const doc = await io.readBinary(new Uint8Array(readFileSync(new URL(`../public/models/heroes/${street}-street.glb`, import.meta.url))));
  let sets = [], left = 0, rim = 0;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
    const P = prim.getAttribute('POSITION'), C = prim.getAttribute('COLOR_0'), I = prim.getIndices().getArray(), s = node.getWorldScale(), t = node.getWorldTranslation();
    if (!C) continue;
    const par = Int32Array.from({ length: P.getCount() }, (_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); par[find(I[i + 1])] = a; par[find(I[i + 2])] = a; }
    const bb = new Map();
    for (let i = 0; i < P.getCount(); i++) {
      const p = P.getElement(i, []).map((v, k) => v * s[k] + t[k]), r = find(i), b = bb.get(r);
      if (!b) bb.set(r, [...p, ...p, i]); else for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[k]); b[k + 3] = Math.max(b[k + 3], p[k]); }
    }
    const job = findSets(bb, i => C.getElement(i, [])); let r;
    do r = job.next(); while (!r.done);
    sets.push(...r.value);
    const used = new Set(r.value.flatMap(q => q.roots));
    assert.equal(used.size, r.value.reduce((n, q) => n + q.roots.length, 0), 'no piece belongs to two sets');
    for (const [r2, b] of bb) if (!used.has(r2) && b[4] - b[1] < .07 && Math.max(b[3] - b[0], b[5] - b[2]) < .32) {
      const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2;
      if (r.value.some(q => Math.hypot(q.x - x, q.z - z) < .45 && Math.abs(b[4] - q.y - .76) < .03)) rim++;
    }
    for (const [r2, b] of bb) { const c = C.getElement(b[6], []); if (!used.has(r2) && Math.max(c[0], c[1], c[2]) < .035 && c[0] > c[2] && b[3] - b[0] < .7 && b[4] - b[1] < .5) left++; }
  }
  assert.equal(rim, 0, street + ': no edge of an old table top left around the new one');
  assert.equal(sets.length, want, street); assert.equal(sets.filter(s => s.kind).length, under, street + ' parasols');
  assert.equal(left, 0, street + ': no chair leg left behind');
  assert.ok(sets.every(s => Number.isFinite(s.yaw + s.y)));
}
for (const kind of [0, 1, 2]) [300, 640, 1900].forEach((most, lv) => {
  const k = shape(terraceSet, lv, kind), y = k.v.map(v => v[1]);
  assert.ok(k.tris < most, `kind ${kind} level ${lv}: ${k.tris} triangles`);
  assert.ok(k.v.flat().every(Number.isFinite)); assert.ok(Math.min(...y) > -.005 && Math.max(...y) < 2.7);
});
const wall = d => ({ push(p) { p.x += d; }, kindAt: () => 2, sidewalkAt: () => 1.02 }), set = { x: 0, y: 1, z: 0, kind: 1 };
assert.equal(settle(set, wall(2), () => 0), null, 'inside a building');
const moved = settle(set, wall(.4), () => 0);
assert.equal(moved.x, .4); assert.ok(Math.abs(moved.y - 1.016) < 1e-9, 'feet on the pavement');
// a set far from every building goes, one near a wall stays
const shop = { x0: 0, x1: 10, z0: 0, z1: 10, pts: [0, 0, 10, 0, 10, 10, 0, 10] }, city = { byChunk: new Map([['0,0', [shop]]]), kindAt: () => 0, sidewalkAt: () => -1e9 };
assert.ok(byWall(city, 5, 10 + NEAR - .1) && !byWall(city, 5, 10 + NEAR + .1));
assert.equal(settle({ x: 5, y: 0, z: 30, kind: 0 }, city, () => 0), null, 'alone in the open');
assert.ok(settle({ x: 5, y: 0, z: 12, kind: 0 }, city, () => 0));
// kerb at z = 16: the guide strip runs at z = 13.65, so a set on it steps back and one behind it stays
const street = { ...city, kindAt: (x, z) => z > 16 ? 1 : z > 10 ? 2 : 0, sidewalkAt: () => 0 };
const back = settle({ x: 5, y: 0, z: 13.4, kind: 0 }, street, () => 0);
assert.ok(back.z < 13.5 - .74 && back.z > 12.3, 'off the guide strip: ' + back.z);
assert.equal(settle({ x: 5, y: 0, z: 11.6, kind: 0 }, street, () => 0).z, 11.6);
// a cafe, bakery or bar of the real shop list has to be near; without a list nothing is judged
const spot = { x: 5, y: 0, z: 12, kind: 0 }, row = (d, name) => [[5, 12 + d, 0, 0, name]];
assert.ok(settle(spot, city, () => 0, row(SERVES - 1, '동네커피')) && settle(spot, city, () => 0, null));
assert.equal(settle(spot, city, () => 0, row(SERVES + 1, '동네커피')), null, 'the cafe is too far');
assert.equal(settle(spot, city, () => 0, row(2, '편의점')), null, 'no cafe'); assert.equal(settle(spot, city, () => 0, []), null);
assert.equal(settle(spot, { ...city, kindAt: (x, z) => z > 15 && z < 19 ? 1 : 0 }, () => 0, row(SERVES - 1, '동네커피')), null, 'the cafe is across the street');
for (const n of ['메이크커피', '자연도소금빵', '소프트바 bar', '와인공간', 'Cafe 7']) assert.ok(isCafe(n), n);
for (const n of ['본죽앤비빔밥카페', '스터디카페', '비어드 이발관', 'Barber shop', '연무장붕어빵', 'CU']) assert.ok(!isCafe(n), n);
console.log('[PASS] cafe terraces: whole sets found, shapes within budget, placed off the wall');
