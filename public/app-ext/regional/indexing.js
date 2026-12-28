// Shared with the offline compiler. Keep digits, discard spaces and
// punctuation so a name can be entered with or without separators.
export const compact = name => name.normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
export const MAX_ROWS = 640;
export const PAGE_BYTES = 32768;
export const MAX_PAGES = 3;

export function boxDistance(box, { x, z }) {
  const dx = Math.max(box[0] - x, 0, x - box[2]);
  const dz = Math.max(box[1] - z, 0, z - box[3]);
  if (dx === 0) return dz;
  if (dz === 0) return dx;
  return Math.hypot(dx, dz);
}

// Keep one extra bound for the partial-results notice. Walking a large
// national stop table now retains only four candidates during a lookup.
export function spatialPlan(boxes, position, keep = boxes.length) {
  if (keep >= boxes.length) return boxes.map((box, page) => ({ page, distance: boxDistance(box, position) }))
    .sort((a, b) => a.distance - b.distance);
  if (keep < 1) return [];
  const best = [];
  for (let page = 0; page < boxes.length; page++) {
    const distance = boxDistance(boxes[page], position);
    if (best.length === keep && distance >= best[keep - 1].distance) continue;
    let i = Math.min(best.length, keep - 1);
    const item = best.length === keep ? best[i] : {};
    while (i > 0 && distance < best[i - 1].distance) {
      best[i] = best[i - 1];
      i--;
    }
    item.page = page;
    item.distance = distance;
    best[i] = item;
  }
  return best;
}

// A nearby town can make its shared leaf look close even when all points
// belonging to the selected district are far away. Tighten only this lookup;
// the same catalog still serves adjacent towns and nationwide searches.
export function districtLeaves(table, pages, bounds) {
  if (bounds === undefined) return pages.map(page => table[page]);
  if (!Array.isArray(bounds) || bounds.length !== pages.length) throw Error('Invalid district bounds');
  return pages.map((page, i) => {
    const leaf = table[page], box = bounds[i];
    if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite) ||
        box[0] > box[2] || box[1] > box[3] ||
        box[0] < leaf[0] || box[1] < leaf[1] || box[2] > leaf[2] || box[3] > leaf[3]) {
      throw Error('Invalid district bounds');
    }
    return [...box, leaf.at(-1)];
  });
}

// Repeated names can straddle a leaf boundary. Seek by the last key
// instead of the first one, so both copies remain reachable.
export function namePlan(ranges, prefix) {
  if (!prefix) return [];
  const pages = [];
  const limit = prefix + '\uffff';
  for (let i = 0; i < ranges.length; i++) {
    const [first, last] = ranges[i];
    if (first > limit) break;
    if (last >= prefix) pages.push({ page: i });
  }
  return pages;
}
