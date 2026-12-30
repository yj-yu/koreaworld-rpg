import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { canStillRide, planTiles, REGIONS } from './local-cells.js';
import { bestRides, collectTile } from './local-rides.js';
import { copyStop } from './plan.js';

export const directory = new URL('../bus-cells.json', import.meta.url);
export async function findLocal(start, end, { assetUrl, signal, readTile }, plan, fits) {
  checkAbort(signal);
  const a = copyStop(start), b = copyStop(end);
  if (!plan) {
    const grid = await read(directory, signal, 24576);
    checkAbort(signal);
    plan = planTiles(grid, a, b);
  }
  const { files, partial, routes = new Map(), next } = plan;
  // Shared tiles may have preloaded calls for this leg. In that case
  // retain the original full scan, including through services.
  const preloaded = routes.size > 0;
  let starts = 0, ends = 0;
  // A dense city tile may contain thousands of calls. Consume one file
  // before downloading the next, keeping only stops within reach.
  for (let i = 0; i < files.length; i++) {
    const { region, key } = files[i];
    const bit = 1 << REGIONS.indexOf(region);
    // Don't spend the next request on a stranded operator. The next
    // leg can still read a skipped shared file from its own list.
    if (i && !preloaded && !canStillRide(files, i, a, b, starts, ends, bit)) continue;
    const path = 'bus/' + region + '/t_' + key + '.json';
    const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
    const tile = readTile ? await readTile(url) : await read(url, signal, 163840);
    checkAbort(signal);
    // Only consume shared files after validation. Pruned first-leg files
    // remain available to the onward search.
    const shared = next ? next.files.findIndex(f => f.region === region && f.key === key) : -1;
    const reached = collectTile(routes, region, tile, a, b, key, shared < 0 ? undefined : next);
    if (reached & 1) starts |= bit;
    if (reached & 2) ends |= bit;
    if (shared >= 0) next.files.splice(shared, 1);
  }
  const choices = bestRides(routes, a, b, plan.selected, fits, plan.serviceDay);
  return { rides: choices.slice(0, 12), partial: partial || choices.length > 12 };
}
