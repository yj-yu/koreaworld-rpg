import { DEDUP_M } from './civic-kr-tiles.mjs';

// Use the local civic-work radius to target gaps. All candidates are compared
// with the original schools, so a new campus never masks a second missing one.
export const SCHOOL_GAP_M = 1500;

export function schoolGaps(points, schools, keep = () => true) {
  const byPosition = (a, b) => a.x - b.x || a.z - b.z;
  const existing = points.filter(p => p.kind === 'school').sort(byPosition);
  const candidates = Array.from(schools, ({ x, z }) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error('Invalid school position');
    return { x: Math.round(x) || 0, z: Math.round(z) || 0 };
  }).sort(byPosition);

  // Sweep in world metres, including schools across tile and district edges.
  const added = [];
  let left = 0;
  next: for (const { x, z } of candidates) {
    while (left < existing.length && existing[left].x < x - SCHOOL_GAP_M) left++;
    for (let i = left; i < existing.length && existing[i].x <= x + SCHOOL_GAP_M; i++) {
      const q = existing[i];
      if ((q.x - x) ** 2 + (q.z - z) ** 2 <= SCHOOL_GAP_M ** 2) continue next;
    }
    if (!keep(x, z)) continue;
    for (let i = added.length - 1; i >= 0 && added[i].x > x - DEDUP_M; i--) {
      const q = added[i];
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < DEDUP_M ** 2) continue next;
    }
    added.push({ kind: 'school', x, z });
  }
  return added;
}
