// A metro exit stands on the pavement, never on the asphalt of the street as it is drawn (rounded corners and side street mouths
// included), and its base reaches the ground on a slope. If this fails after a change of roads: node scripts/build-station-exits.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { drawnAsphalt, isAsphalt } from '../scripts/lib/drawn-asphalt.mjs';
import { touchesEntrance } from '../scripts/lib/station-entrances.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const json = file => JSON.parse(fs.readFileSync(new URL('../public/' + file, import.meta.url)));
const { stations } = json('data/subway-stations.json'), { origin: O, chunks } = json('chunks/manifest.json');
assert.ok(isAsphalt(0) && isAsphalt(1728) && !isAsphalt(1) && !isAsphalt(-1) && !isAsphalt(null));

const street = await drawnAsphalt();
// Sindang exit 4 at a side street mouth, exits that stood wholly on the road, then every eighth station.
const named = { 'ov-129': ['1', '4'], 'ov-121': ['3', '13'], 'ov-168': ['4'], 'ov-177': ['5', '6'], 'ov-125': ['4'] };
const on = [];
let n = 0;
for (const [i, s] of stations.entries()) for (const [lat, lon, yaw, ref, scale = 1] of s.exits || []) {
  if (!scale || !(named[s.id]?.includes(ref) || i % 8 === 0)) continue;
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
  await street.load(x, z, 6);
  n++;
  const part = street.share(x, z, yaw, scale);
  if (part > .05) on.push([s.name, ref, part]);
}
assert.ok(n > 150, 'exits checked: ' + n);
assert.deepEqual(on, []);

// The check itself sees the old place of Sindang exit 4 and the middle of the road beside it.
assert.ok(street.share(3594, 108.7, 277.9) > .2);
assert.equal(street.share(3606.7, 94.9, 90), 1);
{
  const [lat, lon, yaw] = stations.find(s => s.id === 'ov-129').exits.find(e => e[3] === '4');
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz, r = yaw * Math.PI / 180;
  const buf = fs.readFileSync(new URL('../public/chunks/' + chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)].file, import.meta.url));
  for (const b of decodeChunk(new Uint8Array(buf).buffer).buildings) assert.ok(!touchesEntrance(b.pts, x, z, Math.sin(r), Math.cos(r)));
}
// Walls and front step reach at least 80 cm below the ground at the middle of the exit.
const low = json('data/subway-meta.json').geo.canopy.filter(([, h, , , y]) => y - h / 2 < -.8);
assert.equal(low.length, 4);
console.log('metro exits on pavement', n);
process.exit();
