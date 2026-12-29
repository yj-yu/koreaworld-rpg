import { DEDUP_M } from './civic-kr-tiles.mjs';

// Match across tile and district boundaries, but preserve distinct new
// facilities within the matching radius unless they are co-located.
export function serviceGaps(points, sites, keep, radius, kind) {
  if (!Number.isFinite(radius) || radius < DEDUP_M) throw Error('Invalid matching radius');
  const byPosition = (a, b) => a.x - b.x || a.z - b.z;
  const existing = points.filter(p => p.kind === kind).sort(byPosition);
  const candidates = Array.from(sites, ({ x, z }) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error(`Invalid ${kind} position`);
    return { x: Math.round(x) || 0, z: Math.round(z) || 0 };
  }).sort(byPosition);

  // Sweep in world metres, including sites across tile and district edges.
  const added = [];
  let left = 0;
  next: for (const { x, z } of candidates) {
    while (left < existing.length && existing[left].x < x - radius) left++;
    for (let i = left; i < existing.length && existing[i].x <= x + radius; i++) {
      const q = existing[i];
      if ((q.x - x) ** 2 + (q.z - z) ** 2 <= radius ** 2) continue next;
    }
    if (!keep(x, z)) continue;
    for (let i = added.length - 1; i >= 0 && added[i].x > x - DEDUP_M; i--) {
      const q = added[i];
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < DEDUP_M ** 2) continue next;
    }
    added.push({ kind, x, z });
  }
  return added;
}
