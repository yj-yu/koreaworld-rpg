import { limit, size, unique } from './select.mjs';

// Prefer places far from existing destinations. The index includes neighbours
// across sheet boundaries. Append only, preserving all existing label priority.
export function fillGaps(sheets, baseline, batches) {
  const existing = [...sheets.values()].flat();
  const spacing = 1500;
  const grid = new Map();
  const key = (a, b) => a + '_' + b;
  function mark([,,x,z]) {
    const id = key(Math.floor(x / spacing), Math.floor(z / spacing));
    if (!grid.has(id)) grid.set(id, []);
    grid.get(id).push([x,z]);
  }
  function near([,,x,z], radius) {
    const i = Math.floor(x / spacing), j = Math.floor(z / spacing);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      if (grid.get(key(a,b))?.some(([u,v]) => Math.hypot(x-u,z-v) < radius)) return true;
    }
    return false;
  }
  existing.forEach(mark);
  for (const row of baseline) if (!['city','rail','metro','bus','s','r'].includes(row[1])) mark(row);
  let added = 0;
  for (const [group, radius, preserveOrder] of batches) {
    const matches = unique([...baseline, ...existing], group);
    // Keep registry page order for legacy sites. Schools retain the original
    // name order, so later overlays cannot reorder or displace a school pin.
    const selected = preserveOrder && new Set(matches);
    for (const row of selected ? group : matches) {
      if (selected && !selected.has(row)) continue;
      const [,,x,z] = row;
      const tile = sheets.get(key(Math.floor(x / size), Math.floor(z / size)));
      if (!tile || tile.length >= limit || near(row, radius)) continue;
      // No new requests, and leave dense tiles below the existing high-water mark.
      if (Buffer.byteLength(JSON.stringify([...tile, row])) + 1 > 6656) continue;
      tile.push(row);
      existing.push(row);
      mark(row);
      added++;
    }
  }
  return added;
}
