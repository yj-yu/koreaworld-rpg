// Railway tunnels outside Seoul by place. The table is loaded once, the first time a regional track is near.
import { decodeBores } from './codec.js';
const CELL = 2000, STEP = 400, { floor, ceil, hypot, max } = Math;

export function boreIndex(list) {
  const cells = new Map();
  for (const t of list) {
    const seen = new Set();
    for (const P of t.tracks) for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
      for (let k = 0; k <= n; k++) seen.add(floor((a[0] + (b[0] - a[0]) * k / n) / CELL) + ',' + floor((a[1] + (b[1] - a[1]) * k / n) / CELL));
    }
    for (const k of seen) (cells.get(k) || cells.set(k, []).get(k)).push(t);
  }
  // Every tunnel with a part of it in the squares that a circle of r metres touches.
  return (x, z, r) => {
    const out = new Set();
    for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) for (const t of cells.get(i + ',' + j) || []) out.add(t);
    return [...out];
  };
}

export function createBoreTable(url, onReady) {
  let near = null, asked = false;
  return {
    near(x, z, r) {
      if (near) return near(x, z, r);
      if (!asked) {
        asked = true;
        fetch(url).then(r => { if (!r.ok) throw Error('Missing rail tunnels'); return r.arrayBuffer(); })
          .then(b => { near = boreIndex(decodeBores(b)); onReady?.(); }).catch(() => {});
      }
      return [];
    },
  };
}
