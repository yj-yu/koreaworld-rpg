// The baked retreats against their lists and the map of the game: every piece on free, dry ground, none on another, nothing without a source, the file up to date.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bake } from '../scripts/bake-retreats.mjs';
import { clear } from '../scripts/lib/country/ground.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { createPlaces, encode, ROLES } from '../public/retreats/places.js';
import { SPECIES } from '../public/retreats/forest/stands.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const file = JSON.parse(read('public/data/country/retreats.json'));
assert.deepEqual(file.places, JSON.parse(JSON.stringify(bake().places)), 'run node scripts/bake-retreats.mjs');
assert(read('public/data/country/retreats.json').length < 80000, 'the list stays small: it is read by everybody who leaves Seoul');

// lists: inside the country, a source in every row, no place twice
const lists = Object.fromEntries(['forests', 'camps', 'springs', 'groves'].map(n => [n, readCsv(fileURLToPath(new URL(`../data/retreats/${n}.csv`, import.meta.url)))]));
for (const [name, rows] of Object.entries(lists)) {
  assert.equal(new Set(rows.map(r => r.name)).size, rows.length, `${name}: a name twice`);
  for (const r of rows) {
    assert(+r.lat > 33 && +r.lat < 38.62 && +r.lon > 125.8 && +r.lon < 129.6, `${name} ${r.name}: ${r.lat}, ${r.lon}`);
    assert(r.source, `${name} ${r.name}: no source`);
    if (r.trees) assert(SPECIES[r.trees], `${name} ${r.name}: ${r.trees}`);
  }
}
for (const f of lists.forests) if (f.by === 'national') assert(+f.opened >= 1989 && +f.fee === 1000, `${f.name}: the first national forests opened in 1989`);
for (const s of lists.springs) assert(+s.degrees >= 25 && +s.degrees <= 78, `${s.name}: from 25 degrees water is a hot spring by law, Bugok is the hottest`);

// pieces
const places = createPlaces(file);
const DRY = new Set(['deck', 'cabin', 'lodge', 'pitch', 'van', 'kitchen', 'bath', 'stand', 'play', 'booth']);
let pieces = 0;
for (const p of places.all) {
  assert(places.near(p.x, p.z, 1).includes(p));
  const own = p.pieces.filter(q => q.role !== 'vent' && q.role !== 'drain');
  pieces += p.pieces.length;
  for (const [i, a] of own.entries()) {
    assert(Math.hypot(a.x - p.x, a.z - p.z) < (p.kind === 'grove' ? 600 : 260), `${p.name}: ${a.role} ${Math.round(Math.hypot(a.x - p.x, a.z - p.z))} m from its middle`);
    if (DRY.has(a.role)) {
      assert(clear(a.x, a.z, a.r - 1), `${p.name}: ${a.role} on a road or in a house`);
      assert(![3, 10, 13].includes(lcAt(a.x, a.z)), `${p.name}: ${a.role} in water`);
    }
    for (const b of own.slice(i + 1)) if (DRY.has(a.role) && DRY.has(b.role)) assert(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r - 1, `${p.name}: ${a.role} on ${b.role}`);
  }
}
assert(pieces > 2500, `${pieces} pieces`);
const names = new Set(places.all.map(p => p.name));
for (const n of ['유명산', '칠보산', '청태산', '남해편백', '망상', '유성온천', '동래온천', '원대리 자작나무숲']) assert(names.has(n), n);

// the file format keeps a direction to a 256th of a turn and the height of a roof in whole metres
const round = createPlaces({ places: [{ x: 5, z: 7, wide: 40, at: encode([{ role: 'cabin', x: 12, z: -9, yaw: 2 }, { role: 'vent', x: 6, z: 8, yaw: 0, high: 21 }], 5, 7) }] }).near(0, 0, 10)[0].pieces;
assert.equal(round[0].role, 'cabin');
assert(Math.abs(round[0].yaw - 2) < .013 && round[0].x === 12 && round[0].z === -9);
assert.equal(round[1].high, 21);
assert(ROLES.length <= 60);
console.log(`retreats places: ${places.all.length} places, ${pieces} pieces on free ground [OK]`);
