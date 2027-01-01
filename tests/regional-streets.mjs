// Real streets outside Seoul (scripts/regional-streets): borders, every wall entry on one building, sources named, fronts in their own area. Run: node tests/regional-streets.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DISTRICTS } from '../public/props-ext/storefronts.js';
import { near } from '../scripts/regional-streets/buildings.mjs';
import { registry } from '../scripts/regional-streets/build.mjs';
import { PLACES, placeOf } from '../scripts/regional-streets/places.mjs';
import { areaOf, src } from '../scripts/snu-station/fronts.mjs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
assert.equal(placeOf(0, 0), null);
assert.equal(areaOf(183800, 267600), 'seomyeon-youth'); assert.equal(areaOf(183450, 267600), 'seomyeon-first'); assert.equal(areaOf(184100, 267600), 'seomyeon-jeonpo'); assert.equal(areaOf(183800, 267100), 'seomyeon-north');
for (const [name, { AREAS, BOX }] of Object.entries(PLACES)) {
  const d = DISTRICTS.find(d => d.files.includes(`${name}-${AREAS[0]}`)); // by its files, the place in the list may change
  assert.deepEqual(d.box, BOX, name); assert.deepEqual([...d.files].sort(), AREAS.map(a => `${name}-${a}`).sort(), name);
  if (d.place) {
    const [west, east, north, south] = BOX;
    assert.equal(areaOf(west, north), d.files[0]);
    assert.equal(areaOf(east, south), d.files[0]);
    for (const [x, z] of [[west - 1, north], [east + 1, south], [west, north - 1], [east, south + 1]]) {
      assert.equal(placeOf(x, z), null, name + ' extends beyond its box');
    }
  }
  assert.equal(registry(name).text, read('public/data/building-colors.json'), 'run node scripts/regional-streets/build.mjs');
  const seen = new Set(); let walls = 0, looked = 0, guessed = 0;
  for (const a of AREAS) {
    for (const e of JSON.parse(read(`data/${name}/${a}.json`)).buildings) {
      const [{ b }] = near(e.at); walls++;
      assert.ok(!seen.has(b), `${e.at} twice`); seen.add(b);
      assert.deepEqual(placeOf(...b.at), { name, area: a }, `${e.at}: belongs to another area`);
      assert.ok(e.source && e.look && e.estimated?.length, `${e.at}: name the source, what was seen and what is estimated`);
      assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.at} ${e.wall}: too blue, the shader would choose its own cladding`);
      assert.ok(!['frames', 'columns', 'stripe'].includes(e.windows), `${e.at}: windows of an apartment tower`);
    }
    // what was not looked at says so
    for (const w of JSON.parse(fs.readFileSync(src(`${name}-${a}`), 'utf8')).walls) { assert.match(w.note, /^(road view of Kakao Map, \w+ 20\d\d, seen 20\d\d-\d\d-\d\d|estimate$)/); w.note === 'estimate' ? guessed++ : looked++; }
  }
  console.log(`${name} ok: ${walls} buildings and ${looked} shop walls seen, ${guessed} shop walls estimated`);
}
