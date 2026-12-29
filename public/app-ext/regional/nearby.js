import { boundedDistance, MAX_PAGES } from './indexing.js';
import { loadNearbyIndex, loadPage, lookup } from './lookup.js';
import { toRow } from './place.js';

const radius = 5000;

// An overlap can touch three village boxes while only two contain
// reachable points. The builder proves exclusions for the whole overlap.
function candidates(index, kind, pos) {
  const entry = index.groups?.[kind];
  if (index.version !== 1 || index.radius !== radius || !Array.isArray(entry) ||
      !Object.hasOwn(index.sources ?? {}, kind)) throw Error('Unknown nearby catalog');
  const [boxes, overrides] = entry;
  if (!Array.isArray(boxes) || boxes.length > 12 || !overrides) throw Error('Invalid nearby boxes');
  let mask = 0;
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    if (!Array.isArray(box) || box.length !== 5 || !box.slice(0, 4).every(Number.isFinite) ||
        box[0] > box[2] || box[1] > box[3]) throw Error('Invalid nearby bounds');
    if (boundedDistance(box, pos, Infinity) <= radius) mask |= 1 << i;
  }
  const keep = overrides[mask] ?? mask;
  if (!Number.isSafeInteger(keep) || keep < 0 || (keep & mask) !== keep) throw Error('Invalid service selection');
  const pages = boxes.filter((_, i) => keep & 1 << i);
  if (pages.length > MAX_PAGES) throw Error('Too many nearby pages');
  return pages;
}

// Keep only the compact page selector for the lifetime of this world.
// An interrupted first request cannot strand later lookups behind it.
const directories = new WeakMap();

export async function nearbyPlaces(kind, pos, seoul, signal, assetUrl, manifest) {
  signal ??= new AbortController().signal;
  signal.throwIfAborted();
  const directory = directories.get(manifest) ?? await loadNearbyIndex(signal);
  signal.throwIfAborted();
  const pages = candidates(directory, kind, pos);
  if (manifest && typeof manifest === 'object') directories.set(manifest, directory);
  if (!pages.length) return [];
  const index = { nearby: { [kind]: pages }, sources: directory.sources };
  // The 1536-byte directory and all decoded page bodies together fit in
  // 64 KiB, even if a host serves an outdated or malformed set of pages.
  const budget = { remaining: 64000 };
  const result = await lookup(index, { kind, pos, signal, assetUrl, query: '' }, async hash => {
    const rows = await loadPage(hash, signal, assetUrl, undefined, undefined, budget);
    // Exclude city chunks before keeping the nearest fourteen. Match the
    // ordinary civic search on the non-Seoul side of a chunk boundary.
    return rows.filter(([, x, z]) => {
      const dx = x - pos.x, dz = z - pos.z;
      return dx * dx + dz * dz <= radius * radius && !seoul(x, z);
    });
  });
  return result.rows.map(row => toRow(row, index.sources));
}
