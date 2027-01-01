// The bake of the rides answers the committed tiles (node scripts/bake-grounds-rides.mjs), and what it says of each place adds up
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-rides.mjs';
import { readPlaces } from '../scripts/lib/grounds/rides/places.mjs';

const { all, places, count, tiles, bytes, differ } = bake({ check: true });
assert.deepEqual(differ.filter(name => name !== 'index.json'), [], 'run node scripts/bake-grounds-rides.mjs');
const asked = readPlaces().filter(p => ['amusement', 'water', 'splash', 'slope'].includes(p.what));
assert.equal(Object.keys(places).length, asked.length);
const kept = Object.values(places).filter(p => p.things);
assert(kept.length > asked.length * .85, `${kept.length} of ${asked.length} places have room`);
assert.equal(Object.values(count).flatMap(c => Object.values(c)).reduce((a, b) => a + b, 0), all.length);
for (const p of Object.values(places)) if (p.what === 'amusement' && p.things) assert(p.things >= 4, `${p.name} has only ${p.things} things`);
console.log(`[PASS] ${all.length} things of ${kept.length} parks, pools and slopes and of the mapped tracks in ${tiles} tiles, ${bytes} bytes, as committed`);
