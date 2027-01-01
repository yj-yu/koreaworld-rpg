// School zone fences, signs and markings (public/props-ext/school-zone.js)
//  1. inZone follows the road shader's rectangle (long axis ux, uz, half sizes hx, hz)
//  2. a straight street past a school: fence posts 0.3 m behind the kerb on the school side only, a 4 m gap either side of a
//     painted crossing, none where the pavement is narrower than 1.2 m
//  3. entries: one inbound point where a street crosses the zone edge, pointing into the zone
// Run: node tests/school-zone.mjs
import assert from 'node:assert/strict';
import { inZone, samples, fenceRuns, entries, ahead, layMark, MARK, placeZoneMesh } from '../public/props-ext/school-zone.js';

const Z = [0, 0, 1, 0, 50, 30];
assert.ok(inZone(Z, 49, 29) && !inZone(Z, 51, 0) && !inZone(Z, 0, 31) && !inZone(Z, 40, 0, 18));
const R = [0, 0, Math.SQRT1_2, Math.SQRT1_2, 50, 10];
assert.ok(inZone(R, 30, 30) && !inZone(R, 30, -30));
assert.equal(samples([[0, 0], [10, 0], [10, 10]]).length, 10);

// street along z = 40 (6 m wide, kerbs at z 37 and 43), pavements 3 m on both sides; the school ground is z < 30
const kind = (x, z) => Math.abs(z - 40) < 3 ? 1 : Math.abs(z - 40) < 6 ? 2 : 0;
const way = { c: 4, w: 6, pts: [[-60, 40], [60, 40]] };
const front = (x, z) => z < 39;
const xw = (x, z) => Math.abs(x - 10) < 2 && Math.abs(z - 40) < 3;
const south = fenceRuns(way, -1, kind, xw, front), north = fenceRuns(way, 1, kind, xw, front);
assert.equal(north.length, 0, 'no fence on the far side');
assert.equal(south.length, 2, 'the crossing splits the fence in two');
for (const run of south) for (const [x, z] of run) {
  assert.ok(Math.abs(z - 36.7) < .01, 'kerb + 0.3 m ' + z);
  assert.ok(Math.abs(x - 10) > 5, 'clear of the crossing ' + x);
}
const narrow = (x, z) => Math.abs(z - 40) < 3 ? 1 : Math.abs(z - 40) < 4 ? 2 : 0;
assert.equal(fenceRuns(way, -1, narrow, () => false, front).length, 0, 'pavement under 1.2 m');

const E = entries({ pts: [[-100, 5], [100, 5]] }, Z);
assert.equal(E.length, 2);
for (const [x, z, ux] of E) assert.ok(Math.abs(Math.abs(x) - 50) < .01 && Math.abs(z - 5) < 1e-9 && Math.sign(ux) === -Math.sign(x), 'inbound at the edge');

// the way is followed round a bend, both ways, and ends with the way
const bend = [[0, 0], [10, 0], [10, 20]];
assert.deepEqual(ahead(bend, 4, 0, 1, 0, 9).map(v => Math.round(v * 1e6) / 1e6), [10, 3, 0, 1]);
assert.deepEqual(ahead(bend, 10, 5, 0, -1, 9).map(v => Math.round(v * 1e6) / 1e6), [6, 0, -1, 0]);
assert.equal(ahead(bend, 4, 0, 1, 0, 40), null);
// a marking follows a 6 % street with a 2 % crossfall to the millimetre, and is not laid over paint, off the road or over a crest
const [w, len] = MARK, h = (x, z) => .06 * x + .02 * z, m = layMark(5, 1, 1, 0, w, h);
for (const [a, b] of [[.5, .5], [-.5, .5], [.5, -.5]]) assert.ok(Math.abs(m[1] + m[5] * a * w + m[6] * b * len - h(5 + b * len, 1 + a * w)) < 1e-9, 'in the road plane');
assert.equal(layMark(5, 1, 1, 0, w, (x, z) => x > 9 ? null : 0), null, 'paint or kerb under it');
assert.equal(layMark(5, 1, 1, 0, w, x => -.01 * (x - 5) ** 2), null, 'crest');
// every version of the fence panel carries one plate that reads the right way round from both sides, marked in uv for the shader to fold
const THREE = await import('three'), { PLATE_UV, roadModel } = await import('../public/app-ext/road-models.js');
for (const lv of [0, 1, 2]) {
  const { position: P, normal: N, uv: U } = roadModel(THREE, 'fence', lv).attributes, side = { 1: [], '-1': [] };
  for (let i = 0; i < P.count; i++) if (U.getX(i) > -.5) side[Math.sign(N.getZ(i))].push([P.getX(i), U.getX(i), U.getY(i)]);
  for (const s of [1, -1]) { const a = side[s].sort((p, q) => s * (p[0] - q[0])); assert.ok(a.length >= 4 && a[0][1] < a.at(-1)[1], 'reads left to right'); assert.ok(a.every(v => v[1] >= PLATE_UV[0] - 1e-6 && v[1] <= PLATE_UV[2] + 1e-6 && v[2] >= PLATE_UV[1] - 1e-6 && v[2] <= PLATE_UV[3] + 1e-6)); }
}
// A full buffer, a smaller replacement before rendering, removal and return.
const scene = new THREE.Scene();
const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 60);
placeZoneMesh(scene, marks, 60);
assert.deepEqual(marks.instanceMatrix.updateRanges, []);
placeZoneMesh(scene, marks, 5);
placeZoneMesh(scene, marks, 2);
assert.deepEqual(marks.instanceMatrix.updateRanges, [{ start: 0, count: 32 }]);
const version = marks.instanceMatrix.version;
placeZoneMesh(scene, marks, 0);
assert.equal(marks.parent, null);
assert.equal(marks.instanceMatrix.version, version);
marks.setMatrixAt(0, new THREE.Matrix4().makeTranslation(120, 0, 0));
placeZoneMesh(scene, marks, 1);
assert.equal(marks.parent, scene);
assert.equal(marks.boundingSphere.center.x, 120);
assert.deepEqual(marks.instanceMatrix.updateRanges, [{ start: 0, count: 16 }]);
console.log('PASS school-zone');
