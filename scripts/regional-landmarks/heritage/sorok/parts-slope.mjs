// Ground of a site that is neither flat nor what the elevation data says: the levelled nodes of finish() are bent to a shape.
import fs from 'node:fs';
import path from 'node:path';
import { toLocal } from '../../../lib/modern-kit.mjs';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { BESPOKE_DIR } from '../../../lib/bespoke-sites.mjs';

/** entry: result of publish() with a yard. shape(x, z, h) gives the new height above the seat at a node in model coordinates, h is its height now. */
export function bendYard(entry, shape) {
  const { id, ry } = entry.meta, [X, Z] = latLonToXZ(entry.hero.lat, entry.hero.lon);
  for (const { level, nodes } of entry.pads) for (const n of nodes) { const [x, z] = toLocal(n[0] - X, n[1] - Z, ry), seat = entry.demY - level; n[2] = Math.round((shape(x, z, n[2] / 10 - seat) + seat) * 10); }
  fs.writeFileSync(path.join(BESPOKE_DIR, id + '.json'), JSON.stringify(entry, null, 1) + '\n');
}
