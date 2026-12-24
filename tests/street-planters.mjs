// The simple planters and wedge signs of the street models are found whole, and what replaces them are sound shapes standing in good places.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { blocked, dress, findPlanters, place, planter, sign, wordFor } from '../public/props-ext/street-planters.js';
import { shape } from '../public/props/shop-alley-shapes.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
let any;
for (const [street, want, signs] of [['gangnam-alley', 115, 115], ['bukchon', 135, 135], ['mullae', 152, 152], ['sinchon', 101, 101], ['insadong', 18, 0], ['myeongdong', 0, 0], ['euljiro', 0, 0]]) {
  const doc = await io.readBinary(new Uint8Array(readFileSync(new URL(`../public/models/heroes/${street}-street.glb`, import.meta.url))));
  const found = []; let left = 0;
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
    const job = findPlanters(bb, i => C.getElement(i, [])); let r;
    do r = job.next(); while (!r.done);
    found.push(...r.value);
    const used = r.value.flatMap(q => q.roots);
    assert.equal(new Set(used).size, used.length, 'no piece belongs to two');
    // lamps (dark shaft, collar and foot) and cafe chairs (thin dark legs) stand through some of them: not theirs
    const lamp = b => { const c = C.getElement(b[6], []); return Math.max(b[3] - b[0], b[5] - b[2]) < .15 && (c[2] > c[0] || c[0] < .05); };
    // nothing of the old ones stays where a new one stands
    for (const [q, b] of bb) if (!used.includes(q) && b[4] - b[1] > .05 && Math.max(b[3] - b[0], b[5] - b[2]) < .7 && !lamp(b)) {
      const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2;
      if (r.value.some(e => Math.hypot(e.x - x, e.z - z) < .3 && Math.abs(b[1] - e.y) < 1)) left++;
    }
  }
  assert.equal(found.length, want, street); assert.equal(found.filter(f => f.sign).length, signs, street + ' signs'); assert.ok(left <= 3, street + ': pieces left ' + left);
  assert.ok(found.every(f => Number.isFinite(f.x + f.y + f.z + f.yaw + f.r)));
  if (signs) any = found;
}
// both sign faces and every kind of planter, three versions each
for (const bare of [true, false]) for (let kind = 0; kind < 5; kind++) [230, 700, 1500].forEach((most, lv) => {
  const k = shape(planter, lv, { kind, bare }), y = k.v.map(v => v[1]), w = kind === 4 ? .75 : .55;
  assert.ok(k.tris < most, `planter ${kind} level ${lv}: ${k.tris}`); assert.ok(k.v.flat().every(Number.isFinite));
  assert.ok(Math.min(...y) > -.005 && Math.max(...y) < 1.6 && k.v.every(v => Math.hypot(v[0], v[2]) < w), 'planter ' + kind);
});
for (const word of [0, 1, 2]) [70, 420, 520].forEach((most, lv) => {
  const k = shape(sign, lv, word), y = k.v.map(v => v[1]);
  assert.ok(k.tris < most, `sign level ${lv}: ${k.tris}`); assert.ok(Math.min(...y) > -.02 && Math.max(...y) < .96); assert.ok(k.v.every(v => Math.abs(v[2]) < .22));
});
// placing: inside a building goes, on the pavement stands on it, a carriageway piece is not replaced
const wall = d => ({ push(p) { p.x += d; }, kindAt: () => 2, sidewalkAt: () => 1.02 }), s = { x: 0, y: 1, z: 0 };
assert.equal(place(s, .4, wall(2), () => 0), null); assert.ok(Math.abs(place(s, .4, wall(.3), () => 0).y - 1.014) < 1e-9);
const lane = { byChunk: new Map([['0,0', [{ x0: 0, x1: 10, z0: 0, z1: 10, pts: [0, 0, 10, 0, 10, 10, 0, 10] }]]]), kindAt: () => 1, sidewalkAt: () => -1e9 };
assert.ok(place({ x: 5, y: 0, z: 10.9 }, .4, lane, () => 0) && !place({ x: 5, y: 0, z: 13 }, .4, lane, () => 0), 'in a lane only by the wall');
const open = { kindAt: () => 0, sidewalkAt: () => -1e9 }, all = dress(any, () => false, open, () => 1e3, null, [], true);
const cafes = any.map(f => [f.x, f.z, 0, 0, '동네커피']);
assert.ok(all.length > any.length * 1.3 && all.length < any.length * 1.7); assert.equal(dress(any, () => false, open, () => 1e3, cafes, [], true).length, any.length * 2); assert.equal(dress(any, () => true, open, () => 1e3, null, [], true).length, 0);
const [f0] = any, moved = dress([f0], () => false, open, () => 1e3, null, [{ x0: f0.x - .1, x1: f0.x + .1, z0: f0.z - .1, z1: f0.z + .1 }], true)[0];
assert.ok(Math.abs(Math.hypot(moved.x - f0.x, moved.z - f0.z) - f0.r - .3) < 1e-6, 'steps aside from a lamp');
assert.ok(new Set(all.map(e => e.key)).size >= 5);
assert.equal(wordFor([[1, 0, 0, 0, '동네커피']], 0, 0), 0); assert.equal(wordFor([[1, 0, 0, 0, '할매국밥'], [5, 0, 0, 0, '동네커피']], 0, 0), 1); assert.equal(wordFor([[30, 0, 0, 0, '동네커피']], 0, 0), -1); assert.equal(wordFor([[3, 0, 0, 0, '문구점']], 0, 0), 2); assert.equal(wordFor(null, 0, 0), 2);
assert.ok(blocked(0, 0, .4, [{ x: .6, z: 0 }]) && !blocked(0, 0, .4, [{ x: 1.1, z: 0 }]));
const door = { t: 0, s: [1, 1, -1], x: 0, z: 0, yaw: 0 };
assert.ok(blocked(0, 1.1, .4, [], [door]) && !blocked(0, 1.5, .4, [], [door]) && !blocked(1.1, .4, .4, [], [door]) && !blocked(0, -.6, .4, [], [door]));
console.log('[PASS] street planters and signs');
