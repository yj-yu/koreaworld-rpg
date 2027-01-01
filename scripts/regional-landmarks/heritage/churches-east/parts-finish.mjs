// The last step every place of this group shares: the export, and the height of the ground the game really shows there.
// finishSite takes the raw elevation or a town filter. The streamer mixes both by the built share, and the two differ by up
// to 3 m at these sites, so the seat of the model is read from the streamed terrain (scripts/lib/korea-ground.mjs) instead.
import fs from 'node:fs';
import path from 'node:path';
import { finishSite, toWorld } from '../../../lib/modern-kit.mjs';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { koreaGround } from '../../../lib/korea-ground.mjs';
import { levelGround } from '../../../lib/level-ground.mjs';
import { BESPOKE_DIR } from '../../../lib/bespoke-sites.mjs';

process.chdir(path.resolve(import.meta.dirname, '../../../..'));
process.env.TERRARIUM_CACHE ??= '/tmp/terrarium_heritage';

/** Record of the Korea Heritage Service that a site is built from, for the notes. */
export const source = (no, code) => `Registered heritage no. ${no} (Korea Heritage Service open API, https://www.khs.go.kr , record ${code})`;

/** finishSite, then the seat. yard = { level, outline, edge, reach } levels the ground (metres above the sea) where the photographs show an even yard. */
export async function finish(k, { yard, ...site }) {
  const entry = await finishSite(k.b, site), [X, Z] = latLonToXZ(site.lat, site.lon), P = ([x, z]) => { const [a, c] = toWorld(x, z, site.ry); return [X + a, Z + c]; };
  let at;
  if (yard) { const g = await levelGround(yard.outline.map(P), yard.reach, [], { level: yard.level, edge: yard.edge ?? 3 }); at = g.at; entry.pads = g.pads; }
  else { const r = 15 + Math.max(...site.footprint.flat().map(Math.abs)); at = (await koreaGround(X - r, Z - r, X + r, Z + r)).H; }
  const was = entry.demY; entry.demY = +at(X, Z).toFixed(2);
  fs.writeFileSync(path.join(BESPOKE_DIR, site.id + '.json'), JSON.stringify(entry, null, 1) + '\n');
  const e = site.footprint.map(p => at(...P(p)) - entry.demY);
  console.log(`  seat ${entry.demY} m (finishSite ${was}), streamed ground at the outline ${Math.min(...e).toFixed(1)} to +${Math.max(...e).toFixed(1)} m${yard ? ', levelled yard of ' + entry.pads[0].nodes.length + ' nodes' : ''}`);
  return entry;
}
