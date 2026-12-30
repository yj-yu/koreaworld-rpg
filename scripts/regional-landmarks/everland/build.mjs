#!/usr/bin/env node
// Builds the attractions of Everland and Caribbean Bay and writes their placement to ../bespoke.
//   node scripts/regional-landmarks/everland/build.mjs [id ...]      then ../register-bespoke.mjs
// finishSite reads the terrain tiles again for its own check, so it needs the network or a filled cache.
import fs from 'node:fs';
import path from 'node:path';
import { finishSite } from '../../lib/modern-kit.mjs';
import { latLonToXZ, xzToLatLon } from '../../lib/heritage-park-kit.mjs';
import { SITES } from './sites.mjs';

// Clear circles [x, z, radius] from the anchor in the form of public/data/landmark-tree-clear.json.
const circles = ({ lat, lon, name }, trees) => trees.map(([x, z, r], i) => { const [X, Z] = latLonToXZ(lat, lon), q = xzToLatLon(X + x, Z + z); return [+(q.lat ?? q[0]).toFixed(6), +(q.lon ?? q[1]).toFixed(6), r, `실제 건물 ${name} ${i + 1}`]; });
const only = process.argv.slice(2);
for (const s of SITES) {
  const { pads, yards, trees, lawn, ...site } = s.site();
  if (trees) site.clear = 2 - Math.floor(Math.max(...site.footprint.map(p => Math.hypot(...p)))); // the wood stays, only `trees` are cleared
  if (only.length && !only.includes(site.id)) continue;
  await finishSite(s.build(), { gu: '경기 용인시', enGu: 'Yongin, Gyeonggi', town: false, clear: 1, near: 1300, ...site });
  if (!pads && !yards && !trees && !lawn) continue;
  const file = path.join(import.meta.dirname, '../bespoke', site.id + '.json'), e = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ ...e, ...(pads && { pads }), ...(yards && { yards }), ...(lawn && { lawn }), ...(trees && { moreTrees: circles(site, trees) }) }, null, 1) + '\n');
}
