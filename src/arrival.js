// Repeat this after loading the destination's walls. A map pin can be
// inside the building and the nearest safe exit can be on a different level.
export function settleArrival(coll, p, groundAt) {
  coll.push(p, .4, groundAt(p.x, p.z) + .5);
  p.y = groundAt(p.x, p.z);
}

// Map arrivals on foot start at the street or its walkable deck. An open
// portico above head height is still a roof when descending from the sky.
export function arrivalLevels(coll, p, groundAt) {
  const floor = groundAt(p.x, p.z);
  return [floor, coll.roofAt(p.x, p.z, Infinity, .6, floor + 1.8)];
}

// Can someone standing at p walk away on foot? A courtyard closed by the buildings around it has no way out,
// so an arrival there would leave the player walking on the spot. Tries a 40 cm grid with the same push as walking,
// going outwards first, until one cell is `far` metres away.
export function canLeave(coll, p, groundAt, far = 12) {
  const step = .4, n = Math.ceil(far / step), w = 2 * n + 1, seen = new Uint8Array(w * w), open = [[0, 0, p.y]], at = { x: 0, y: 0, z: 0 };
  seen[n * w + n] = 1;
  while (open.length) {
    const [i, j, y] = open.pop();
    if (Math.hypot(i, j) * step >= far) return true;
    const next = [];
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const k = (b + n) * w + a + n;
      if (Math.abs(a) > n || Math.abs(b) > n || seen[k]) continue;
      seen[k] = 1;
      const x = at.x = p.x + a * step, z = at.z = p.z + b * step;
      at.y = y; coll.push(at, .35, y + .5);
      if (Math.hypot(at.x - x, at.z - z) <= .25) next.push([a, b, groundAt(x, z, y)]);
    }
    open.push(...next.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])));
  }
  return false;
}
