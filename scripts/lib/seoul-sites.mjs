// Redevelopment zones of Seoul that are building sites today: data/seoul-sites/sites.json
// Optional, where a site was seen in street pictures: hoarding (height in metres), look (its colour, 12 to 15 have no band along the top), gate [x, z],
// edge: 0 (the ring is the line of the hoarding, so lanes stop in front of it), soil: 4 (sandy earth up to the hoarding)
import { readFileSync } from 'node:fs';

export const readSeoulSites = () => JSON.parse(readFileSync(new URL('../../data/seoul-sites/sites.json', import.meta.url))).sites;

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
