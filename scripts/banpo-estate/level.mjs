#!/usr/bin/env node
// Even ground under Raemian Trinione. The survey in the map is older than the estate: plots of the demolished flats with their banks, up to 3 m apart within 20 m, and a
// pond cannot lie on them. Every point of the 10 m grid well inside the lot goes to one gentle fall from Sinbanpo-ro to Banpo stream, and its heights beside metre-wide
// patches (HTM1) with it. The streets and the last metres before the outline stay. Running it again changes nothing. ESTIMATE: TOP and FALL, fitted to the streets round it.
//   node scripts/banpo-estate/level.mjs [--check]     Afterwards: resnap-baked-ground.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeTerrainTile, encodeTerrainTile } from '../../src/chunk-format.js';
import { decodeMeter } from '../../src/survey-surface.js';
import { inRing, toRing } from '../lib/seoul-sites.mjs';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p))), check = process.argv.includes('--check');
const { terrain } = json('public/chunks/manifest.json'), { finished: [{ ring }] } = json('data/seoul-sites/sites.json');
const TOP = 19.2, NORTH = 7220, FALL = .003, EDGE = 7, POND = [880, 940, 7345, 7395]; // metres above the sea, z, metres a metre, metres; the plaza with the pond lies level
export const levelAt = (x, z) => TOP - FALL * (x > POND[0] - 10 && x < POND[1] + 10 && z > POND[2] - 10 && z < POND[3] + 10 ? 7370 - NORTH : z - NORTH);
let moved = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -1 || tx > 2 || tz < 6 || tz > 8) continue;
  const file = at('public/' + terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = readFileSync(file), t = decodeTerrainTile(Uint8Array.from(b).buffer);
  const detail = Buffer.from(b.subarray(16 + t.n * t.n * 3)), links = new Map(), mark = detail.indexOf('HTM1', 0, 'latin1'); let any = 0;
  if (mark >= 0) for (let k = 0, o = mark + 6; k < detail.readUInt16LE(mark + 4); k++, o += 4) links.set(detail.readUInt16LE(o), o + 2);
  for (const patch of (decodeMeter(b, 16 + t.n * t.n * 3) || new Map()).keys()) { const j = ((patch % 2048) + 2048) % 2048, x = (patch - j) / 2048 * 50 + 25, z = j * 50 + 25; if (inRing(x, z, ring) && toRing(x, z, ring) > 40) throw Error(`a metre-wide patch at ${x}, ${z}`); }
  for (let k = 0; k < t.heights.length; k++) {
    const x = t.x0 + k % t.n * t.cell, z = t.z0 + Math.floor(k / t.n) * t.cell;
    if (!inRing(x, z, ring) || toRing(x, z, ring) < EDGE) continue;
    const to = levelAt(x, z), link = links.get(k), old = link ? detail.readInt16LE(link) / 100 : t.heights[k];
    if (Math.abs(old - to) < .06 && Math.abs(t.heights[k] - to) < .06) continue;
    t.heights[k] = to; if (link) detail.writeInt16LE(Math.round(to * 100), link); any++;
  }
  if (any && !check) writeFileSync(file, Buffer.from(encodeTerrainTile({ ...t, detailBytes: detail })));
  moved += any;
}
console.log(`[banpo-level] ${moved} points ${check ? 'differ' : 'moved'}`);
if (check && moved) process.exit(1);
