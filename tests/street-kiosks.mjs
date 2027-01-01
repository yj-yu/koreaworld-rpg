// News stands and shoe repair booths by subway exits (public/props-ext/street-kiosks.js)
//  1. about 40 % of the stations get one booth, a bit over half of them shoe booths, picked by a stable hash of the station id
//  2. the exit index is always a valid exit; a station without exits gets none
// Run: node tests/street-kiosks.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pick, SIZE } from '../public/props-ext/street-kiosks.js';

const S = JSON.parse(readFileSync(new URL('../public/data/subway-stations.json', import.meta.url))).stations;
const P = S.map(s => pick(s.id, s.exits?.length)).filter(Boolean);
assert.ok(P.length / S.length > .32 && P.length / S.length < .48, 'share ' + (P.length / S.length).toFixed(2));
const shoe = P.filter(p => p[1] === 1).length / P.length;
assert.ok(shoe > .42 && shoe < .68, 'shoe share ' + shoe.toFixed(2));
S.forEach(s => { const p = pick(s.id, s.exits?.length); if (p) assert.ok(p[0] >= 0 && p[0] < s.exits.length); });
assert.deepEqual(pick('x1', 4), pick('x1', 4));
assert.equal(pick('anything', 0), null);
for (const [l, d, h] of SIZE) assert.ok(l < 3 && d < 1.6 && h < 2.6, 'standard booth size');
console.log('PASS street-kiosks', { stations: P.length, shoe: +shoe.toFixed(2) });
