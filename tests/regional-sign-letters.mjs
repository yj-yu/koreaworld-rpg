// Signs far from Seoul: letters stay 4 mm in front of their board, and free windows of a shop's own building show its name.   node tests/regional-sign-letters.mjs
//   Places count in metres from Seoul. At 268 km (Gwangju) a float32 steps by 3 cm, so letters used to sink into their boards there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildSignChunkMesh, planChunkSigns, setSignBrands } from '../src/signs.js';

setSignBrands({}, JSON.parse(fs.readFileSync(new URL('../public/data/sign-brands.json', import.meta.url))).look);
const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ data: new Uint8ClampedArray(4), width: 30 }), set: (t, k, v) => (t[k] = v, true) });
globalThis.document ??= { createElement: () => ({ getContext: () => g }) };
const pip = (x, z, P) => { let ins = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) ins = !ins; return ins; };

// One house, 27 m wide and 10 m deep, with six windows to the south (+z) and one shop behind the second of them.
const street = (X, Z) => {
  const b = { x0: X, x1: X + 27, z0: Z - 10, z1: Z, pts: [X, Z - 10, X + 27, Z - 10, X + 27, Z, X, Z], top: 13, k: 3, fl: 3 };
  const shop = { pos: Float64Array.from([X, 0, Z, X + 27, 0, Z, X + 27, 4.2, Z, X, 4.2, Z]), norm: Float32Array.from(Array(4).fill([0, 0, 1]).flat()), uv: Float32Array.from([0, 512, 6, 512, 6, 513, 0, 513]) };
  return [[[X + 6.7, Z - 2, 0, 1, '가람서점']], { blds: [b], shop, pip, heightAt: () => 0, plain: () => true, rooms() {} }];
};
const mesh = (X, Z) => { const [shops, ctx] = street(X, Z); return buildSignChunkMesh(shops, () => 0, .08, ctx); };
const near = mesh(12, 30), X = -5635.8, Z = 268159.9, far = mesh(X, Z);
assert.deepEqual(near.position.toArray(), [0, 0, 0], 'near Seoul a mesh of signs keeps counting from the middle of the map');
assert.ok(Math.abs(far.position.z - Z) < 600 && far.position.x === 0 && far.position.z % 512 === 0);
const a = near.geometry.attributes.position, b = far.geometry.attributes.position;
assert.equal(a.count, b.count);
let worst = 0;
for (let i = 0; i < a.count; i++) worst = Math.max(worst, Math.abs(b.getX(i) + far.position.x - X - (a.getX(i) - 12)), Math.abs(b.getZ(i) + far.position.z - Z - (a.getZ(i) - 30)));
assert.ok(worst < 1e-3, `the same sign 268 km away differs by ${worst} m`);
assert.ok(Math.abs(far.geometry.boundingSphere.center.z) < 300, 'the bounds move with the mesh');

// Its neighbours: up to two free windows, never its own, the nearest first. Not in Seoul (no list).
{
  const [shops, ctx] = street(X, Z), wide = [], board = planChunkSigns(shops, { ...ctx, wide }).find(s => s[6] === 1);
  assert.equal(wide.length, 6);
  for (let i = 0; i < 6; i += 3) {
    assert.equal(wide[i + 2], '가람서점');
    assert.ok(Math.abs(wide[i] - X - board[1]) > 3 && Math.abs(wide[i] - X - board[1]) < 14.1 && wide[i + 1] === Z);
  }
  assert.equal(far.userData.wide, undefined);
}
console.log(`[PASS] regional sign letters: ${a.count} corners, the farthest off by ${(worst * 1e3).toFixed(2)} mm`);
