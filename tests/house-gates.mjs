// Gates of low houses (public/props-ext/house-gates.js): clear of windows, pipes, shops and neighbours.
import assert from 'node:assert/strict';
import { gateBoxes, houseGate, wallGate } from '../public/props-ext/house-gates.js';
import { FACE, FRAME, wallClass } from '../public/props-ext/facade-relief.js';

const rect = (a, b) => [0, 0, a, 0, a, b, 0, b];
// wall faces of a footprint as facade-relief.js reads them; bays 0 = a wall without windows (not in the list)
function walls(P, bays, lift = 0) {
  const at = new Map();
  for (let i = 0; i < 4; i++) {
    if (!bays[i]) continue;
    const j = (i + 1) % 4, F = new Float32Array(FACE), x = (P[i * 2] + P[j * 2]) / 2, z = (P[i * 2 + 1] + P[j * 2 + 1]) / 2;
    F.set([P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], lift, 3.4, 3, 3 + bays[i], 0, 1, lift, lift, 0, 0, .4, .13, .08, .4, .13, .08, 5, 0]);
    at.set(x + ',' + z, [F, 0]);
  }
  return (x, z) => at.get(x + ',' + z) || null;
}
let blind = 0, strip = 0;
const P = rect(9, 6);
for (let seed = 0; seed < 400; seed++) {
  // south (z = 0) three bays, one blind wall, two walls of one bay
  const q = houseGate(P, walls(P, [3, 1, 0, 1]), () => true, seed);
  if (!q) continue;
  const [x, z, nx, nz, w, k] = q;
  assert.ok(x - w / 2 > 1.1 && x + w / 2 < 7.9, 'clear of the pipes and meters at the wall ends');
  assert.ok(nx === 0 && (z === 0 ? nz === -1 : nz === 1), 'faces outward');
  if (z) { blind++; assert.ok(k === 2 && w >= 1.4); continue; }
  strip++;
  const fr = FRAME[wallClass(.4, .13, .08, 0, 5, 0, 0, 0)[0]], bay = 3, d = Math.abs(x - Math.round(x / bay) * bay);
  assert.ok(k === 1 && d + w / 2 + .07 < fr * bay, 'between two windows');
}
assert.ok(blind > 200, 'most houses get a gate on the open blind wall');
// the blind wall touches a neighbour: the gate goes between the windows
for (let seed = 0; seed < 50; seed++) {
  const q = houseGate(P, walls(P, [3, 1, 0, 1]), (x, z) => z < 6, seed);
  if (q) { strip++; assert.equal(q[1], 0); }
}
assert.ok(strip > 30);
assert.equal(houseGate(P, walls(P, [3, 1, 0, 1]), () => false, 1), null, 'no gate into a neighbour');
assert.equal(houseGate(P, walls(P, [3, 1, 0, 1], 2.8), () => true, 1), null, 'a shop front has its own door');
assert.equal(houseGate(P, () => null, () => true, 1), null, 'no ordinary wall, no gate');
assert.equal(houseGate(rect(30, 20), walls(rect(30, 20), [9, 6, 9, 6]), () => true, 1), null, 'not a small house');

let far = 0, all = 0;
for (let seed = 0; seed < 300; seed++) for (const [w, k, room, garden] of [[.9, 1, 0, null], [1.6, 2, .5, null], [1.6, 2, 0, [.5, .25, .16]]]) {
  const B = gateBoxes(w, k, seed, room, garden), base = B.filter(b => !b[8]).length;
  far = Math.max(far, base); all = Math.max(all, B.length);
  assert.ok(B.flat().every(v => typeof v === 'number' ? Number.isFinite(v) : v.length === 3));
  const leaf = B.filter(b => b[4] > 1.9 && [.052, .056, .302, .306].some(t => Math.abs(b[5] - t) < 1e-6));
  assert.equal(leaf.length, k, 'leaves that box-surface.js draws a pattern on');
  assert.ok(B.every(b => b[2] + b[5] / 2 < .75), 'nothing reaches into the alley');
}
assert.ok(far <= 10 && all <= 20, `boxes a gate ${far} ${all}`);
const piece = l => ({ s: [l, 2.1, .19] });
assert.equal(wallGate([piece(3)]), null);
assert.ok(wallGate([piece(3), piece(3)]));
assert.equal(wallGate([piece(1.5), piece(1.5)]), null);
console.log('PASS house gates', { blind, strip, far, all });
