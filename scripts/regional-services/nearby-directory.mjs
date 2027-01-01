// A new area search reuses the existing named place pages. Publish only
// the six kinds needed by an explicit nearby request, never the name index.
const kinds = ['village', 'museum', 'touristinfo', 'forest', 'attraction', 'temple'];
const radius = 5000;

export function nearbyDirectory(nearby, sources, readPage) {
  const directory = { version: 1, radius, sources: {}, groups: {} };
  for (const kind of kinds) {
    const boxes = nearby[kind];
    if (!sources[kind] || !boxes?.length || boxes.length > 12) throw Error('Unexpected service coverage: ' + kind);
    const pages = boxes.map(box => {
      const text = readPage(box[4]);
      return { bytes: Buffer.byteLength(text), rows: JSON.parse(text) };
    });
    const overrides = {};
    for (let mask = 1; mask < 1 << boxes.length; mask++) {
      const bounds = intersection(boxes, mask);
      if (!bounds) continue;
      // Every possible player position for this set of pages lies in
      // the intersection. A point farther than the radius from that
      // rectangle cannot answer any such query. Include exact ties.
      const [left, top, right, bottom] = bounds;
      const reachable = ([, x, z]) => {
        const dx = Math.max(left - x, 0, x - right);
        const dz = Math.max(top - z, 0, z - bottom);
        return dx * dx + dz * dz <= radius * radius;
      };
      let keep = 0, count = 0, bytes = 0;
      for (let i = 0; i < pages.length; i++) {
        if (!(mask & 1 << i) || !pages[i].rows.some(reachable)) continue;
        keep |= 1 << i;
        count++;
        bytes += pages[i].bytes;
      }
      // Reject a new layout instead of truncating a border search.
      if (count > 3 || bytes > 64000) throw Error('Nearby service budget exceeded: ' + kind + ' ' + mask);
      if (mask !== keep) overrides[mask] = keep;
    }
    directory.groups[kind] = [boxes, overrides];
    directory.sources[kind] = sources[kind];
  }
  const data = JSON.stringify(directory) + '\n';
  if (Buffer.byteLength(data) > 1536) throw Error('Nearby service directory exceeds 1536 bytes');
  return data;
}

function intersection(boxes, mask) {
  let left = -Infinity, top = -Infinity, right = Infinity, bottom = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    if (!(mask & 1 << i)) continue;
    const [x0, z0, x1, z1] = boxes[i];
    left = Math.max(left, x0 - radius);
    top = Math.max(top, z0 - radius);
    right = Math.min(right, x1 + radius);
    bottom = Math.min(bottom, z1 + radius);
    if (left > right || top > bottom) return;
  }
  return [left, top, right, bottom];
}
