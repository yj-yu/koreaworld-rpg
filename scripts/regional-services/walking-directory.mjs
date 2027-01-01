import { MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';

const radius = 1000;
const maxBytes = 65536 - 6144;

// Every point close to several boxes lies in the intersection of those
// boxes expanded by one kilometre. Visit only non-empty intersections,
// including subsets and touching edges. The table has more than 32 pages
// so a JavaScript bitmask would conflate unrelated parts of the country.
function overlaps(boxes, visit, ids = [], bounds = [-Infinity, -Infinity, Infinity, Infinity]) {
  for (let i = (ids.at(-1) ?? -1) + 1; i < boxes.length; i++) {
    const [x, z, X, Z] = boxes[i];
    const next = [Math.max(bounds[0], x - radius), Math.max(bounds[1], z - radius),
      Math.min(bounds[2], X + radius), Math.min(bounds[3], Z + radius)];
    if (next[0] > next[2] || next[1] > next[3]) continue;
    const members = [...ids, i];
    if (members.length > 8) throw Error('Review dense walking search overlap');
    visit(members, next);
    overlaps(boxes, visit, members, next);
  }
}

export function walkingDirectory(nearby, sources, read, page) {
  const doc = { version: 1, radius, groups: {}, sources: {} };
  for (const kind of ['restroom', 'park']) {
    const boxes = nearby[kind];
    const leaves = boxes.map(box => {
      const text = read(box[4]);
      return { bytes: Buffer.byteLength(text), rows: JSON.parse(text) };
    });
    const overrides = {}, borders = [];
    const fits = ids => ids.length <= 2 &&
      ids.reduce((n, id) => n + leaves[id].bytes, 0) <= maxBytes;
    overlaps(boxes, (ids, [l, t, r, b]) => {
      if (fits(ids)) return;
      // Discard only points too far from the entire overlap. No result
      // near a page boundary can be lost, including exact radius ties.
      const reachable = ([, x, z]) => {
        const dx = Math.max(l - x, 0, x - r), dz = Math.max(t - z, 0, z - b);
        return dx * dx + dz * dz <= radius * radius;
      };
      const kept = ids.filter(id => leaves[id].rows.some(reachable));
      const key = ids.join(',');
      if (fits(kept)) {
        overrides[key] = kept;
        return;
      }
      // One small boundary page replaces three or four full downloads.
      // Keep source order for equal-distance results.
      const rows = kept.flatMap(id => leaves[id].rows.filter(reachable));
      const group = { keys: [key], rows: new Set(rows) };
      // If two intersections share points, store just one copy. All
      // extra points are from this category and still face the exact
      // 1 km distance and Seoul checks before they can become results.
      for (let i = borders.length - 1; i >= 0; i--) {
        const old = borders[i];
        if (!rows.some(row => old.rows.has(row))) continue;
        for (const row of old.rows) group.rows.add(row);
        group.keys.push(...old.keys);
        borders.splice(i, 1);
      }
      borders.push(group);
    });
    const original = leaves.flatMap(leaf => leaf.rows);
    for (const group of borders) {
      const rows = original.filter(row => group.rows.has(row));
      if (rows.length > MAX_ROWS || Buffer.byteLength(JSON.stringify(rows)) + 1 > PAGE_BYTES) {
        throw Error('Walking boundary exceeds one page: ' + kind + ' ' + group.keys);
      }
      const hash = page(rows);
      for (const key of group.keys) overrides[key] = hash;
    }
    doc.groups[kind] = [boxes, overrides];
    doc.sources[kind] = sources[kind];
  }
  const text = JSON.stringify(doc) + '\n';
  if (Buffer.byteLength(text) > 6144) throw Error('Walking directory exceeds 6 KiB');
  return text;
}
