// Redevelopment zones of Seoul that are building sites today: data/seoul-sites/sites.json
// Optional, where a site was seen in street pictures: hoarding (height in metres), look (its colour, 12 to 15 have no band along the top), gate [x, z],
// edge: 0 (the ring is the line of the hoarding, so lanes stop in front of it), soil: 4 (sandy earth up to the hoarding)
import { readFileSync } from 'node:fs';

const json = f => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url)));
export const readSeoulSites = () => json('data/seoul-sites/sites.json').sites;
/** All outlines of a zone: a street may run between two halves of it */
export const ringsOf = s => [s.ring, ...(s.more || [])];
/** Zones without their old houses, each outline for itself: the building sites and those where people have moved in */
export const clearedZones = () => { const d = json('data/seoul-sites/sites.json'); return [...d.sites, ...(d.finished || [])].flatMap(s => ringsOf(s).map(ring => ({ ...s, ring }))); };

/** Is this outline [x, z, ...] one of the new towers that stand on the zone (rows of seoul-new-estates.json whose id begins with s.towers)? */
export const newTowers = () => {
  const { add } = json('scripts/lib/seoul-new-estates.json'), by = new Map(), at = (x, z) => Math.round(x) + ',' + Math.round(z);
  for (const [, , id, P] of Object.values(add).flat()) { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i] * 2 / P.length; z += P[i + 1] * 2 / P.length; } by.set(at(x, z), { id, x, z }); }
  return (s, x, z) => !!s.towers && [0, -1, 1].some(i => [0, -1, 1].some(j => { const t = by.get(at(x + i, z + j)); return t && t.id.startsWith(s.towers) && Math.hypot(t.x - x, t.z - z) < 1; }));
};

export const inRing = (x, z, R) => {
  let odd = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > z !== R[j][1] > z && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) odd = !odd;
  return odd;
};

/** Metres to the line of the outline */
export const toRing = (x, z, R) => {
  let best = Infinity;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const [ax, az] = R[j], dx = R[i][0] - ax, dz = R[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
};
