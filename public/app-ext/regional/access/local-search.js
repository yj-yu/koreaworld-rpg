import { read } from '../lookup.js';
import { canStillRide, planTiles } from './local-cells.js';
import { bestRides, collectTile } from './local-rides.js';
import { copyStop } from './plan.js';

export const directory = new URL('../bus-cells.json', import.meta.url);
export async function findLocal(start, end, { assetUrl, signal }, plan) {
  signal.throwIfAborted();
  const a = copyStop(start), b = copyStop(end);
  if (!plan) {
    const grid = await read(directory, signal, 24576);
    signal.throwIfAborted();
    plan = planTiles(grid, a, b);
  }
  const { files, partial, routes = new Map() } = plan;
  // A dense city tile may contain thousands of calls. Consume one file
  // before downloading the next, keeping only stops within reach.
  for (let i = 0; i < files.length; i++) {
    if (i && !routes.size && !canStillRide(files, i, a, b)) break;
    const { region, key } = files[i];
    const path = 'bus/' + region + '/t_' + key + '.json';
    const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
    const tile = await read(url, signal, 163840);
    signal.throwIfAborted();
    collectTile(routes, region, tile, a, b, key);
    plan.consume?.(region, key, tile);
  }
  const choices = bestRides(routes, a, b, plan.selected);
  return { rides: choices.slice(0, 12), partial: partial || choices.length > 12 };
}
