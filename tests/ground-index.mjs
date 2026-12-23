// The road floor under shop boards and pots: the flat index gives the same heights as a plain search, and is let go after use.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
mock.timers.enable({ apis: ['setTimeout'] });
let clock = 0; performance.now = () => clock;
const { groundIndex, run } = await import('../src/street-props.js');
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const shape = (n, size) => { // loose triangles, some far outside the tile, some flat to a line
  const P = new Float32Array(n * 9), I = new Uint32Array(n * 3).map((_, i) => i);
  for (let i = 0; i < n; i++) { const x = rnd() * 640 - 560, z = rnd() * 640 + 440, y = rnd() * 5; for (let k = 0; k < 3; k++) P.set([x + rnd() * size, y + rnd() * .1, z + rnd() * size], i * 9 + k * 3); if (i % 50 === 0) P.copyWithin(i * 9 + 3, i * 9, i * 9 + 3); }
  return { attributes: { position: { array: P } }, index: { array: I } };
};
const G = [shape(3000, 14), shape(1, 700), shape(2500, 40)], H = (x, z) => Math.sin(x * .01) + z * .001;
const plain = (x, z) => {
  const h = H(x, z); let m = h;
  for (const { attributes: { position: { array: P } }, index: { array: I } } of G) for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], X = [P[a], P[b], P[c]], Z = [P[a + 2], P[b + 2], P[c + 2]];
    if (Math.max(...X) <= -512 || Math.min(...X) >= 12 || Math.max(...Z) <= 488 || Math.min(...Z) >= 1012) continue;
    const d = (Z[1] - Z[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Z[0] - Z[2]), u = ((Z[1] - Z[2]) * (x - X[2]) + (X[2] - X[1]) * (z - Z[2])) / d, v = ((Z[2] - Z[0]) * (x - X[2]) + (X[0] - X[2]) * (z - Z[2])) / d, y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1];
    if (u >= 0 && v >= 0 && u + v <= 1 && y < h + 3) m = Math.max(m, y);
  }
  return m;
};
const floor = run(groundIndex(G, H, -1, 1)); let raised = 0;
for (let i = 0; i < 400; i++) { const x = rnd() * 560 - 530, z = rnd() * 560 + 470, y = plain(x, z); assert.equal(floor([[x, z]]), y); if (y > H(x, z)) raised++; }
assert.ok(raised > 100);
assert.ok(Number.isNaN(floor([[-5000, 0], [5000, 0]]) - NaN) && run(groundIndex([], H, 0, 0))([[3, 4]]) === H(3, 4), 'no roads: the terrain');
assert.equal(run(groundIndex(G, H, -1, 1)), floor, 'the next layer of the tile shares it');
clock = 10e3; mock.timers.tick(15e3); assert.equal(run(groundIndex(G, H, -1, 1)), floor, 'still in use');
clock = 60e3; mock.timers.tick(15e3); assert.notEqual(run(groundIndex(G, H, -1, 1)), floor, 'let go after use');
console.log('ground index ok');
