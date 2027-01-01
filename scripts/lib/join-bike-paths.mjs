// Join rounded Han path fragments in file order. Equal matches use the
// original pair order, then tail-head, tail-tail, head-head. A reversal
// can change the first eligible pair, so resume from the first live piece.
export function joinBikePaths(pieces, radius) {
  const live = new Map(), cells = new Map();
  const cell = v => Math.floor(v / radius);
  const key = (x, z) => x * 100003 + z;
  function tip(id, p, head) {
    const i = head ? 0 : p.length - 2, j = head ? 2 : i - 2;
    const x = p[i], z = p[i + 1], dx = x - p[j], dz = z - p[j + 1];
    const k = key(cell(x), cell(z));
    if (!cells.has(k)) cells.set(k, new Set());
    const point = { id, head, x, z, dx, dz, length: Math.hypot(dx, dz) || 1, bucket: cells.get(k) };
    point.bucket.add(point);
    return point;
  }
  function insert(id, points) {
    live.set(id, { points, head: tip(id, points, true), tail: tip(id, points, false) });
  }
  function unindex(line) {
    line.head.bucket.delete(line.head);
    line.tail.bucket.delete(line.tail);
  }
  function match(a, best) {
    const x = cell(a.x), z = cell(a.z);
    for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
      const nearby = cells.get(key(i, j));
      if (!nearby) continue;
      for (const b of nearby) {
        if (a.id === b.id || (a.head && !b.head)) continue;
        const order = b.id * 3 + (a.head ? 2 : b.head ? 0 : 1);
        if (best && order >= best.order) continue;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > radius || (a.dx * -b.dx + a.dz * -b.dz) / a.length / b.length < .5) continue;
        best = { a, b, d, order };
      }
    }
    return best;
  }
  function orient(p, reverse) {
    if (!reverse) return p;
    const out = [];
    for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1]);
    return out;
  }
  pieces.forEach((p, id) => insert(id, p.map(v => Math.round(v * 10) / 10)));
  for (;;) {
    let pair;
    for (const line of live.values()) {
      pair = match(line.head, match(line.tail, null));
      if (pair) break;
    }
    if (!pair) return Array.from(live.values(), line => line.points);
    const { a, b, d } = pair, left = live.get(a.id), right = live.get(b.id);
    unindex(left);
    unindex(right);
    live.delete(b.id);
    // Updating an existing Map key preserves its position in file order.
    insert(a.id, orient(left.points, a.head).concat(orient(right.points, !b.head).slice(d < .05 ? 2 : 0)));
  }
}
