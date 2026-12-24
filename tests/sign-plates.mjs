// Stop, give way and route signs (public/props-ext/sign-plates.js, stop-signs.js, route-shields.js)
//  1. outlines are convex, turn clockwise seen from the front and hold their centre, so the plates fill without gaps
//  2. a sign is one mesh: every vertex has a colour and a light value, plates and lettering are reflective sheeting (.7), steel is not
//  3. the front of a plate faces the driver, its back the other way; the post runs from below the ground up to the plate
//  4. a post stands on the pavement beside the drawn road, at the height of the pavement
//  5. national roads carry an oval, expressways a shield (road sign rules, annex 4)
// Run: node tests/sign-plates.mjs
import assert from 'node:assert/strict';
import { signPlates, polygon, kerbFoot, RED, WHITE } from '../public/props-ext/sign-plates.js';
import { shapeOf } from '../public/props-ext/route-shields.js';

const outlines = { octagon: polygon(8, .46, Math.PI / 8), yield: polygon(3, .55, -Math.PI / 2, .07), n: shapeOf('n6')[0], e: shapeOf('e1')[0] };
for (const [name, V] of Object.entries(outlines)) V.forEach((a, i) => {
  const b = V[(i + 1) % V.length], c = V[(i + 2) % V.length], turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  assert.ok(turn(a, b, c) < 1e-9, name + ' is convex, clockwise');
  assert.ok(turn([0, 0], a, b) < 0, name + ' holds its centre');
});
assert.ok(Math.min(...outlines.yield.map(p => p[1])) < -.45 && outlines.yield.filter(p => p[1] > .2).length >= 4, 'give way points down');
const wide = V => (Math.max(...V.map(p => p[0])) - Math.min(...V.map(p => p[0]))) / (Math.max(...V.map(p => p[1])) - Math.min(...V.map(p => p[1])));
assert.ok(wide(outlines.n) > 1.2 && wide(outlines.e) < 1, 'oval for national roads, shield for expressways');

let made;
const attr = a => ({ array: Float32Array.from(a) });
const B = signPlates({
  atlas: { solidUv: () => [.5, .5] },
  line: (atlas, uv, P, U, I, s, x, z, nx, nz, half, y, h) => { const v = P.length / 3; P.push(x, y, z, x, y, z, x, y + h, z); U.push(0, 0, 1, 0, 1, 1); I.push(v, v + 1, v + 2); },
  legendMesh: (atlas, P, U, I, name) => made = { name, P, U, I, geometry: { attributes: { color: attr(P), aSgEm: attr(P.filter((_, i) => i % 3 === 0)) } } },
});
assert.equal(B.mesh('none'), null, 'nothing near: no mesh');
const at = { x: 10, z: 5, nx: 0, nz: 1 };
B.plate(at, 2, 0, outlines.octagon, RED); const front = 9;
B.plate(at, 2, -.004, outlines.octagon, WHITE, true);
B.text(at, 2, .02, 'STOP', .2, .1, WHITE);
B.post(10, 4.9, 0, 2.4, .038, true);
B.mesh('sign');
const { P, U, I } = made, E = made.geometry.attributes.aSgEm.array, C = made.geometry.attributes.color.array, n = P.length / 3;
assert.ok(U.length === n * 2 && E.length === n && C.length === n * 3 && I.every(i => i < n));
const faceZ = t => { const [a, b, c] = [0, 1, 2].map(k => I[t * 3 + k] * 3); return (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]); };
for (let t = 0; t < 8; t++) { assert.ok(faceZ(t) > 0, 'front faces the driver'); assert.ok(faceZ(8 + t) < 0, 'back faces away'); }
assert.ok(Math.abs(E[0] - .7) < 1e-6 && Math.abs(E[front * 2] - .7) < 1e-6, 'plates and lettering are sheeting');
assert.ok(E[front] < .2 && E[n - 1] < .2, 'back and post are not');
assert.ok(C.slice(0, 3).every((v, i) => Math.abs(v - RED[i]) < 1e-6));
const ys = P.filter((_, i) => i % 3 === 1); assert.ok(Math.min(...ys) === -.3 && Math.max(...ys) >= 2.4);

// road 6 m wide along x, pavement from z = 3 to 6 at .15 m, open ground beyond
const collider = { kindAt: (x, z) => Math.abs(z) < 3 ? 1 : Math.abs(z) < 6 ? 2 : 0, sidewalkAt: (x, z) => Math.abs(z) >= 3 && Math.abs(z) < 6 ? .15 : -1e9 };
const [x, z, y] = kerbFoot({ streamer: { collider } }, () => 0, 7, 0, 0, 1, 1.5, 9, 4);
assert.ok(x === 7 && z === 3.5 && y === .15, 'on the pavement ' + [x, z, y]);
const bare = { kindAt: (x, z) => Math.abs(z) < 3 ? 1 : 0 };
assert.deepEqual(kerbFoot({ streamer: { collider: bare }, surfaceAt: () => .02 }, () => 0, 7, 0, 0, 1, 1.5, 9, 4), [7, 3.5, .02], 'past the road edge without a pavement');
assert.deepEqual(kerbFoot({}, () => 1, 7, 0, 0, 1, 1.5, 9, 4), [7, 4, 1], 'map not loaded: the fallback');
console.log('PASS sign-plates');
