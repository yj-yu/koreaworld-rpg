// Bathing beaches by their OpenStreetMap outlines (data/osm-beaches.json, ODbL). No fishing boats moor off them and no harbour goods lie on them.
import fs from 'node:fs';
import path from 'node:path';
import { O, segD } from './korea-cells.mjs';

const { beaches } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../data/osm-beaches.json'), 'utf8'));
const RINGS = Object.values(beaches).map(b => b.ring.map(([lon, lat]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz])).map(p => ({
  p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), z0: Math.min(...p.map(q => q[1])), z1: Math.max(...p.map(q => q[1])),
}));
/** Is the place on a bathing beach or within m metres of one? The bathing water with its rope of buoys reaches about 120 m out (estimated) */
export function onBeach(x, z, m = 0) {
  return RINGS.some(({ p, x0, x1, z0, z1 }) => {
    if (x < x0 - m || x > x1 + m || z < z0 - m || z > z1 + m) return false;
    let inside = false, d = Infinity;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[j], [bx, bz] = p[i];
      if ((az > z) !== (bz > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
      d = Math.min(d, segD(x, z, ax, az, bx, bz));
    }
    return inside || d < m;
  });
}
