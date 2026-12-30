// Roads are long-lived arrays already held by the map. Store an integer reference
// per intersecting tile rather than a separately growing JS array in each tile.
// The first pass counts entries. Backfill in reverse to preserve painting order.
export function roadCells(roads, size) {
  const counts = new Map();
  const boxes = new Int32Array(roads.length * 4);
  let total = 0;
  for (let id = 0; id < roads.length; id++) {
    const r = roads[id];
    let x = Infinity, z = Infinity, u = -Infinity, v = -Infinity;
    for (let j = 2; j < r.length; j += 2) {
      x = Math.min(x, r[j]);
      z = Math.min(z, r[j + 1]);
      u = Math.max(u, r[j]);
      v = Math.max(v, r[j + 1]);
    }
    const p = id * 4;
    if (!(u >= x && v >= z && Math.max(u - x, v - z) <= 28000)) {
      boxes[p] = 1;
      continue;
    }
    boxes[p] = Math.floor(x / size);
    boxes[p + 1] = Math.floor(z / size);
    boxes[p + 2] = Math.floor(u / size);
    boxes[p + 3] = Math.floor(v / size);
    for (let a = boxes[p]; a <= boxes[p + 2]; a++)
      for (let b = boxes[p + 1]; b <= boxes[p + 3]; b++) {
        const key = a * 100003 + b;
        counts.set(key, (counts.get(key) || 0) + 1);
        total++;
      }
  }
  const values = roads.length < 65536 ? new Uint16Array(total) : new Uint32Array(total);
  const offsets = new Uint32Array(counts.size + 1);
  let k = 0, end = 0;
  for (const [key, count] of counts) {
    counts.set(key, k);
    offsets[k++] = end += count;
  }
  offsets[k] = end;
  for (let id = roads.length - 1; id >= 0; id--) {
    const p = id * 4;
    for (let a = boxes[p]; a <= boxes[p + 2]; a++)
      for (let b = boxes[p + 1]; b <= boxes[p + 3]; b++)
        values[--offsets[counts.get(a * 100003 + b)]] = id;
  }
  return (key, out) => {
    const i = counts.get(key);
    if (i === undefined) return;
    for (let p = offsets[i]; p < offsets[i + 1]; p++) out.add(roads[values[p]]);
  };
}
