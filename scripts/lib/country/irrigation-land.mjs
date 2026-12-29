// What the bake of the canals and stations asks the land: farmland, water, county, and all that already stands there.
import fs from 'node:fs';
import path from 'node:path';
import { outside } from '../../../public/countryside/index.js';
import { reserved } from '../../../public/countryside/stream/plan.js';
import { regionAt } from '../../../public/nature/farmland-plan.js';
import { WATERWORKS } from '../../../public/waterworks/list.js';
import { landAt, toXZ } from '../../bake-salt-pans.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const json = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', name), 'utf8'));
const FARM = 11;
const WATER = new Set([3, 10, 13, 255]);

const regions = json('nature/farmland.json');
export const countyAt = (x, z) => regionAt(regions, x, z)?.name || null;

export const isFarm = (x, z) => landAt(x, z)?.cover === FARM;
export const isWet = (x, z) => WATER.has(landAt(x, z)?.cover ?? 255);

/** Share of a square of `half` metres to each side that is farmland */
export function farmShare(x, z, half, steps = 2) {
  let n = 0;
  for (let i = -steps; i <= steps; i++) for (let j = -steps; j <= steps; j++) if (isFarm(x + i / steps * half, z + j / steps * half)) n++;
  return n / (2 * steps + 1) ** 2;
}

// dams, weirs and barrages, the plants of the towns, the salt works
const busy = [
  ...WATERWORKS.map(([, lat, lon, wake]) => [...toXZ(lat, lon), wake]),
  ...json('country/works.json').works.map(w => [w.x, w.z, 160]),
];
export const taken = (x, z) => !outside(x, z) || reserved(x, z) || busy.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
