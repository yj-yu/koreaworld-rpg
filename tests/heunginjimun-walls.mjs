// node tests/heunginjimun-walls.mjs : the gate stands on its real spot and bearing, the bailey has its real size and a way in, faces look out.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { heightAt } from '../scripts/bake-props.mjs';
import { BASE, GATE, LEVEL, RY, fromGate, inner, outer } from '../scripts/lib/heunginjimun-walls.mjs';

execFileSync(process.execPath, ['scripts/fit-heunginjimun.mjs', '--check'], { stdio: 'pipe' });
const read = p => JSON.parse(readFileSync('public/data/' + p)), { meta, specs } = read('landmarks-meta.json'), hero = read('world-static.json').heroLandmarks.find(m => m.id === 'heunginjimun');
const near = (p, q, d, what) => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < d, what + ' ' + p);
near([(hero.lon - 126.978) * 88237.38, (37.5665 - hero.lat) * 110950], GATE, .05, 'hero');
assert.equal(specs.HANYANG_GATE_SPECS.heunginjimun.ry, RY);
// corners of the base and outermost point of the bailey on the map: OpenStreetMap way 320783808
near(fromGate(-BASE.w / 2, BASE.d / 2), [2793.7, -529.7], 1, 'north-east corner'); near(fromGate(BASE.w / 2, BASE.d / 2), [2799.2, -503.5], 1, 'south-east corner');
assert.ok(Math.abs(Math.max(...outer.map(p => p[0])) - 2822.8) < .5 && Math.abs(Math.max(...inner.map(p => p[0])) - 2816.9) < .5);
for (const p of [GATE, ...inner, [2805, -540], [2820, -500]]) assert.ok(Math.abs(heightAt(...p) - LEVEL) < .15, 'hollow at ' + p);

const wall = meta.find(m => m.id === 'heunginjimun-walls'), inside = (x, z, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) o = !o; } return o; };
const solid = p => wall.coll.some(c => inside(p[0] - 2806, p[1] + 515, c.pts));
// from the road through the arch into the yard, and out by the opening in the north
for (let b = -14; b < 24; b++) for (const a of [-2, 0, 2]) assert.ok(!solid(fromGate(a, b)), 'wall in the way at ' + b);
for (let t = 0; t <= 1; t += .05) assert.ok(!solid([2806 + t * -5, -515 - t * 30]), 'opening closed at ' + t);
for (const i of [3, 12, 22]) assert.ok(solid([(inner[i][0] + outer[i][0]) / 2, (inner[i][1] + outer[i][1]) / 2]));

// lawns and yards look up: an inverted sheet is invisible from above
for (const [id, want] of [['heunginjimun-walls', 1700], ['sungnyemun-walls', 700]]) {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('public/models/heroes/' + id + '.glb'), [node] = doc.getRoot().listNodes().filter(n => n.getMesh()), k = node.getScale()[0];
  let up = 0, down = 0, tris = 0;
  for (const p of node.getMesh().listPrimitives()) {
    const a = p.getAttribute('POSITION'), ix = p.getIndices(); tris += ix.getCount() / 3;
    for (let i = 0; i < ix.getCount(); i += 3) { const [A, B, C] = [0, 1, 2].map(j => a.getElement(ix.getScalar(i + j), []).map(v => v * k)), y = ((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2])) / 2; if (y > 0) up += y; else down -= y; }
  }
  assert.ok(up > want && down < up * .08, id + ' up ' + up + ' down ' + down); assert.ok(tris < 6000);
}
console.log('heunginjimun-walls ok');
