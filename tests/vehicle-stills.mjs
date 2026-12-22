// The menus show pictures of the vehicles. A rebuilt model must not leave its old picture behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { STILLS, RECORD, fingerprints } from '../scripts/lib/vehicle-stills.mjs';
import { studio } from '../public/ui/turntable.js';

const root = new URL('../', import.meta.url), record = JSON.parse(fs.readFileSync(RECORD)), now = fingerprints();
const old = STILLS.filter(s => record[s.name] !== now[s.name]).map(s => s.name);
assert.deepEqual(old, [], `these pictures show an older model, run: node scripts/render-vehicle-stills.mjs ${old.join(' ')}`);
assert.deepEqual(Object.keys(record).sort(), STILLS.map(s => s.name).sort());

const files = fs.readdirSync(new URL('public/ui/vehicles/', root)).map(f => `public/ui/vehicles/${f}`);
assert.deepEqual(files.filter(f => !STILLS.some(s => s.to === f)), [], 'every garage card has a model');
for (const { to } of STILLS) assert.ok(fs.statSync(new URL(to, root)).size > 2000, to + ' is not empty');

// No WebGL here, so the reflections are left out.
const flat = { ...T, PMREMGenerator: class { fromScene() { return { texture: null }; } dispose() {} } };
// A tall van, a long bus and a wide plane stay inside the frame from every side.
for (const size of [[2, 2.6, 5], [2.5, 3.3, 11], [11, 2.7, 8], [.7, 1.1, 1.9]]) {
  const { cam, look } = studio(flat, new T.Mesh(new T.BoxGeometry(...size)), 960 / 528, null), v = new T.Vector3();
  for (let angle = 0; angle < 6.3; angle += .1) {
    look(angle); cam.updateMatrixWorld();
    let edge = 0;
    for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) {
      v.set(x * size[0], y * size[1], z * size[2]).project(cam);
      edge = Math.max(edge, Math.abs(v.x), Math.abs(v.y));
    }
    assert.ok(edge < 1 && edge > .9, `${size} at ${angle.toFixed(1)} reaches ${edge.toFixed(2)} of the frame`);
  }
}
console.log(`vehicle stills: ${STILLS.length} pictures match their models`);
