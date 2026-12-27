import { loadIndex, lookup } from '../lookup.js';
import { boxDistance } from '../indexing.js';
import { toRow } from '../place.js';
import { copyStop, RADII } from './plan.js';

// One category per user request. All radius changes reuse up to fourteen
// already ranked destinations. No country-wide pool or player GPS is used.
export const categories = [
  'bus', 'attraction', 'traditional', 'touristinfo', 'village', 'forest', 'library', 'market', 'bookstore', 'park', 'museum', 'temple', 'heritage',
  'waterfall', 'mountain', 'island', 'lighthouse', 'school', 'pharmacy', 'clinic', 'rail', 'monument', 'tree', 'fishery', 'restroom',
  'board', 'machinery', 'hamlet', 'mill', 'fuel'
];

export async function nearby(anchor, kind, { signal, labels, assetUrl }) {
  if (!categories.includes(kind) || !Object.hasOwn(labels, kind)) throw Error('Unknown place type');
  const [, , , x, z] = copyStop(anchor);
  const pos = { x, z };
  signal.throwIfAborted();
  const index = await loadIndex(signal);
  signal.throwIfAborted();
  const leaves = index.nearby[kind].filter(box => boxDistance(box, pos) <= RADII.at(-1));
  if (!leaves.length) return { rows: [], partial: false, count: 0 };

  // Filter by exact distance in the plan. A bounding box can contain places
  // beyond the outer radius, especially for sparse types like lighthouses.
  const subset = { nearby: { [kind]: leaves }, sources: index.sources };
  const result = await lookup(subset, { kind, query: '', pos, signal, assetUrl });
  signal.throwIfAborted();
  return {
    rows: result.rows.map(raw => copyStop(toRow(raw, index.sources, index.areas))),
    partial: result.partial,
    count: result.count
  };
}
