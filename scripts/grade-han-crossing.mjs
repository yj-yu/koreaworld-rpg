// Lower just the two underpasses in the 10 m DEM, including both copies of
// tile halos. The levee bake had projected the bridge onto the lower roads.
// OSM via Overture, ways 228476234, 1384129336, 228476242, 474954574 and
// 37395723 determine crossing locations. All vertical profiles are estimates.
import { crossingCeiling } from './lib/han-crossing.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const root = path.resolve(import.meta.dirname,'..'), chunks = path.join(root,'public/chunks');
const river = JSON.parse(fs.readFileSync(path.join(root,'public/data/han-river.json')));
const ceiling = crossingCeiling(river);
const keep = new Set(), protectedPoints = propTerrainVertices(root);
for (let i=0;i<protectedPoints.length;i+=2) keep.add(protectedPoints[i]+','+protectedPoints[i+1]);
const check = process.argv.includes('--check');
// Match coarse vertices too. The worker uses this grid as its viaduct datum.
const overviewPath = path.join(chunks,'terrain_overview.bin');
const overview = fs.readFileSync(overviewPath);
const step = overview.readUInt16LE(6), x0 = overview.readFloatLE(8), z0 = overview.readFloatLE(12);
let changes = 0, coarse = 0;
for (const tx of [-3,-2]) for (const tz of [4,5,6]) {
  const file = path.join(chunks,`height_${tx}_${tz}.bin`);
  const raw = fs.readFileSync(file);
  const t = decodeTerrainTile(new Uint8Array(raw).buffer);
  if (!Buffer.from(encodeTerrainTile(t)).equals(raw)) throw Error('DEM round trip '+file);
  for (let i=0;i<t.heights.length;i++) {
    const x=t.x0+(i%t.n)*t.cell, z=t.z0+Math.floor(i/t.n)*t.cell;
    if (t.cover[i]===3 || keep.has(x+','+z)) continue;
    const h=Math.round(ceiling(x,z)*10)/10;
    if (h<t.heights[i]-.01) t.heights[i]=h;
    const a=(x-x0)/step, b=(z-z0)/step;
    if (!Number.isInteger(a) || !Number.isInteger(b)) continue;
    const j=20+2*(b*overview.readUInt16LE(16)+a);
    if (overview.readInt16LE(j)>h*10) {
      overview.writeInt16LE(Math.round(h*10),j);
      coarse++;
    }
  }
  const next = Buffer.from(encodeTerrainTile(t));
  if (next.equals(raw)) continue;
  changes++;
  if (!check) fs.writeFileSync(file,next);
}
if (!check && coarse) fs.writeFileSync(overviewPath,overview);
console.log('Hangang crossing terrain tiles changed', changes, 'overview vertices', coarse);
if (check && (changes || coarse)) process.exitCode=1;
