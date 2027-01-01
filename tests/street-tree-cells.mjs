// The street is kept warm beyond its render radius. Its trees used to stay
// on screen through the whole eviction band, even when the plaza was hidden.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const court = 'coex-north-plaza', strip = 'yeonnam-street';
const db = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
db.meta = db.meta.filter(t => t.id === court || t.id === strip);
const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = p => p === 'data/landmarks-meta.json' ? Promise.resolve(Response.json(db)) : local(p);
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const cells = new Set();
let adds = 0, frees = 0;
const source = { addTrees(kind, m, [cx, cy, cz, r]) {
  assert.ok(kind === 'pine' || kind === 'zelk');
  const group = { visible: true, count: m.length / 16, m, r };
  for (let i = 0; i < m.length; i += 16) {
    const x = m[i+12], y = m[i+13], z = m[i+14], h = m[i+5];
    assert.ok(Math.hypot(x-cx, y-cy, z-cz) + h <= r + .001, 'crown inside its culling sphere');
    assert.ok(Math.abs(heightAt(x,z)-y) < .003, 'trunk on the ground');
  }
  cells.add(group);
  adds++;
  return Object.assign(() => { assert.ok(cells.delete(group)); frees++; }, { group });
} };
const lm = createLandmarkManager({ scene:new Scene(), nearScale:()=>.6, heightAt, pbrSource:source });
const count = () => [...cells].reduce((n,g) => n+(g.visible?g.count:0),0);
const move = (e,d) => lm.update({ x:e.x, z:e.z+d });
const plaza = lm.get(court);
for (let trial = 0; trial < 2; trial++) {
  await lm.ensureNear({ x:plaza.x, z:plaza.z+610 });
  move(plaza, 423.1);
  assert.ok(!plaza.nearGroup.visible);
  assert.equal(count(), 0, 'trees visible with the plaza in reserve');
  move(plaza, 422.9);
  assert.ok(plaza.nearGroup.visible);
  assert.equal(count(), plaza.treePts.length);
  move(plaza, 423.1);
  assert.equal(count(), 0);
  assert.equal(frees, trial, 'no reallocation at a detail change');
  move(plaza, 1163.1);
  assert.equal(cells.size, 0);
}
const park = lm.get(strip);
await lm.ensureNear({ x:park.x, z:park.z });
move(park, 0);
const listed = new Map(park.treePts.map(([x,z,h],i) => [
  Math.fround(park.x+x)+','+Math.fround(park.z+z),
  [Math.fround((h+1.5)*(.94+(i*7%5)*.03)), i*2.4]
]));
assert.ok(cells.size > 2 && cells.size < 40);
for (const g of cells) {
  assert.ok(g.r < 135, 'avoid kilometre-wide culling groups');
  for (let i = 0; i < g.m.length; i += 16) {
    const key = g.m[i+12]+','+g.m[i+14];
    const [h,angle] = listed.get(key);
    assert.equal(g.m[i+5],h);
    assert.ok(Math.abs(g.m[i]-h*Math.cos(angle)) < .00001, 'retain each tilt');
    listed.delete(key);
  }
}
assert.equal(listed.size,0);
console.log('Street trees', park.treePts.length, cells.size, 'cells,', count(), 'in range at the centre');
lm.dispose();
assert.equal(adds,frees);
restore();
