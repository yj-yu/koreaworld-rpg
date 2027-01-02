// The baked temples against their list and the map of the game: sources, free ground, ways that touch no wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bake, withClearings } from '../scripts/bake-temples.mjs';
import { builtOn, clear } from '../scripts/lib/country/ground.mjs';
import { createPlaces, ROLES, wayOf } from '../public/temples/places.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const file = JSON.parse(read('public/data/country/temples.json'));
assert.deepEqual(file.places, JSON.parse(JSON.stringify(bake())), 'run node scripts/bake-temples.mjs');
assert(read('public/data/country/temples.json').length < 20000, 'the list stays small: it is read by everybody who leaves Seoul');

const clearings = JSON.parse(read('public/data/landmark-tree-clear.json'));
assert.deepEqual(withClearings(clearings, file.places), clearings, 'run node scripts/bake-temples.mjs: trees stand in the lanterns');

const list = JSON.parse(read('data/temples/temples.json'));
const heroes = new Set(JSON.parse(read('public/data/world-static.json')).heroLandmarks.map(h => h.id));
const used = new Set(list.temples.flatMap(t => t.at));
for (const t of list.temples) {
  assert(heroes.has(t.hero), `${t.ko}: ${t.hero}`);
  for (const k of t.at) assert(list.sources[k], `${t.ko}: source ${k}`);
  if (Object.keys(t.day).length || t.order || t.kimchi) assert(t.at.length, `${t.ko}: hours, order or kimchi without a source`);
}
for (const [k, s] of Object.entries(list.sources)) assert(/https?:\/\//.test(s), k);
assert(used.size >= 18);

const places = createPlaces(file);
let lanterns = 0;
for (const p of places.all) {
  assert(places.near(p.x, p.z, 1).includes(p));
  const count = {};
  for (const q of p.pieces) {
    count[q.role] = (count[q.role] || 0) + 1;
    assert(clear(q.x, q.z, q.r - .5), `${p.name}: ${q.role} on a road or in a house`);
    if (q.role === 'sweep') continue;
    for (const o of p.pieces) if (o !== q && o.role !== 'sweep') assert(Math.hypot(o.x - q.x, o.z - q.z) > o.r + q.r - .5, `${p.name}: ${q.role} on ${o.role}`);
  }
  for (const { id } of ROLES) assert(count[id] || id === 'lanterns', `${p.name}: no ${id}`); // a narrow yard has no room for lanterns on poles
  lanterns += count.lanterns || 0;
  for (const name of ['file', 'gate', 'round', ...(p.pavilion ? ['bell'] : [])]) {
    const line = wayOf(p, name);
    assert(line?.length > 1, `${p.name}: no way ${name}`);
    if (name === 'file' || name === 'bell') {
      assert(builtOn(...line[0], 2), `${p.name}: ${name} does not come out of a house`);
      line.shift();
      line.pop();
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      for (let k = 0; k <= 1; k += .1) assert(!builtOn(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, .3), `${p.name}: ${name} runs into a house`);
    }
  }
  const [file0, door] = [wayOf(p, 'file'), wayOf(p, 'round')[0]];
  assert(Math.hypot(file0.at(-2)[0] - door[0], file0.at(-2)[1] - door[1]) < 2, `${p.name}: the file ends at the hall`);
}
assert(lanterns > 30);
console.log(`temples places: ${places.all.length} temples on free ground [OK]`);
