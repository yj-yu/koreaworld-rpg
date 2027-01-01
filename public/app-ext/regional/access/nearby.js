import { checkAbort } from '../abort.js';
import { loadIndex, loadPage, lookup } from '../lookup.js';
import { boundedDistance } from '../indexing.js';
import { toRow } from '../place.js';
import { copyStop, RADII } from './plan.js';

// The live pager owns at most one window (three 32 KiB leaves). History
// stores only cursors. Leaving the scope releases the raw response bytes.
const windows = new WeakMap();

// One category per user request. All radius changes reuse up to fourteen
// already ranked destinations. No country-wide pool or player GPS is used.
export const categories = [
  'bus', 'attraction', 'traditional', 'touristinfo', 'village', 'forest', 'library', 'market', 'bookstore', 'park', 'museum', 'sport', 'civic', 'temple', 'heritage',
  'waterfall', 'mountain', 'island', 'lighthouse', 'school', 'pharmacy', 'clinic', 'rail', 'monument', 'tree', 'fishery', 'restroom',
  'board', 'machinery', 'hamlet', 'mill', 'fuel', 'grocer', 'homestay', 'garage'
];

// A page of the nearest stops can be full even in a small village.
// Use unrounded distance and stable source order to resume within a tie.
// A box beyond the selected radius cannot contain another in-range place.
export function nextNearby(result, radius) {
  if (result.hidden <= radius) return result.next;
  if (result.unread?.lower <= radius) return { page: result.unread.page };
}

export async function nearby(anchor, kind, context, current, outer, scope) {
  const [, , , x, z] = copyStop(anchor);
  return nearbyAt({ x, z }, kind, context, current, outer, scope);
}

// Only skip a read for an exact berth and radius. Older catalogs and
// changed berths still get the ordinary bounded page search. Flags use
// catalog order, independent of translations and the menu's display order.
export function emptyLanding(index, kind, x, z, outer) {
  if (!index.landings || index.landings.radius !== outer) return false;
  const flags = index.landings.ranges?.[x + ',' + z];
  if (typeof flags !== 'string' || !/^[01]+$/.test(flags)) return false;
  const keys = Object.keys(index.nearby);
  return flags.length === keys.length && index.landings.order === keys.join(' ') &&
    flags[keys.indexOf(kind)] === '0';
}

export async function nearbyAt(pos, kind, { signal, labels, assetUrl }, current = { page: 0 }, outer = RADII.at(-1), scope) {
  if (!categories.includes(kind) || !Object.hasOwn(labels, kind)) throw Error('Unknown place type');
  const { x, z } = pos;
  checkAbort(signal);
  // Keep only matching boxes and attribution while paging this category.
  if (!scope || scope.x !== x || scope.z !== z || scope.kind !== kind || scope.outer !== outer) {
    const index = await loadIndex(signal);
    checkAbort(signal);
    if (emptyLanding(index, kind, x, z, outer)) return { rows: [], partial: false, count: 0 };
    const leaves = index.nearby[kind].filter(box => boundedDistance(box, pos, outer) <= outer);
    if (!leaves.length) return { rows: [], partial: false, count: 0 };
    scope = {
      x, z, outer, kind, areas: index.areas,
      nearby: { [kind]: leaves }, sources: { [kind]: index.sources[kind] }
    };
  }

  // Filter by exact distance in the plan. A bounding box can contain places
  // beyond the outer radius, especially for sparse types like lighthouses.
  const previous = windows.get(scope), pages = new Map();
  const result = await lookup(scope, { kind, query: '', pos, signal, assetUrl, spatialWindow: current },
    hash => loadPage(hash, signal, assetUrl, previous, pages));
  checkAbort(signal);
  const rows = result.rows.map(raw => copyStop(toRow(raw, scope.sources, scope.areas)));
  const keep = result.next || result.unread || current.page || current.score !== undefined;
  // Publish only after validation and cancellation checks. Retrying a bad
  // response must fetch it again while the preceding window stays usable.
  if (keep) windows.set(scope, pages);
  return {
    rows,
    partial: result.partial,
    count: result.count,
    scope: keep ? scope : undefined,
    current, next: result.next, hidden: result.hidden, unread: result.unread
  };
}
