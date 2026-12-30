import { SITES } from './sites.js';
import { CENTRES } from './heritage-centres.js';

// Index each activation circle, including the largest exit margin used
// by visit/index.js. The half-second poll looks in one cell, even in Seoul.
// Keep the register names and post coordinates behind the visit import.
export function visitLookup(toXZ) {
  const cells = new Map();
  const grid = n => Math.floor(n / 2048);
  const key = (x, z) => x * 65536 + z;
  function add(item) {
    const { x, z } = item, reach = item.r + 120;
    for (let i = grid(x - reach); i <= grid(x + reach); i++) {
      for (let j = grid(z - reach); j <= grid(z + reach); j++) {
        const k = key(i, j);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(item);
      }
    }
  }
  for (const site of SITES) {
    const [x, z] = toXZ(...site.at);
    add({ ...site, x, z });
  }
  CENTRES.forEach(([lat, lon, r], walk) => {
    const [x, z] = toXZ(lat, lon);
    add({ x, z, r, walk });
  });
  return (x, z, more = 0) => {
    const list = cells.get(key(grid(x), grid(z)));
    if (!list) return null;
    let nearest = null, best = Infinity;
    for (const s of list) {
      const d = (x - s.x) ** 2 + (z - s.z) ** 2;
      if (d < (s.r + more) ** 2 && d < best) { nearest = s; best = d; }
    }
    return nearest;
  };
}
