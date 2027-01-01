// Daejeon. The west drive has clipped shrubs, the north and east roads have
// broadleaf rows with gaps in the hedge. The main approach has flower beds.
// See scripts/kaist-streets for the views. Spacing and species are estimates.
import { sampler } from './park-planting.js';

export const inside = (x, z) => x >= 33120 && x < 35200 && z >= 131500 && z < 133800;

// Each 250 m tile sees whole ways. Keep their common stationing but only
// visit spans close enough to contribute. The planter clips at tile edges.
export function* plant(pl, ways, x0, z0, size) {
  for (const r of ways) {
    if (r.bridge || r.tunnel || r.c > 4 || r.w < 5.5 || r.pts.length < 2) continue;
    const path = sampler(r.pts), offset = r.w / 2 + (r.w >= 14 ? 3.6 : 2.65);
    for (let s = 7; s + 6 < path.len; s += 12) {
      const [x, z] = path.at(s);
      if (x < x0 - 32 || x > x0 + size + 32 || z < z0 - 32 || z > z0 + size + 32) continue;
      yield;
      const gate = Math.hypot(x - 34037, z - 133210) < 135;
      const west = x < 33400 && z > 132300 && z < 132890;
      // Keep the narrow commercial alleys clear.
      if (r.w < 8 && !west && !gate) continue;
      for (const side of [-1, 1]) {
        const line = d => {
          const [u, v, tx, tz] = path.at(d), nx = -tz * side, nz = tx * side;
          return [u + nx * offset, v + nz * offset, tx, tz, nx, nz];
        };
        const [u, v, , , nx, nz] = line(s);
        const seed = Math.round(u * 7 + v * 13);
        if (!gate || seed % 2) pl.tree(u + nx * 1.7, v + nz * 1.7, west && seed % 3 === 0);
        const end = Math.min(s + 9, path.len - 6);
        if (end - s >= 5 && seed % 4) yield* pl.run(gate ? 'azalea' : west ? 'balls' : 'hedge', line, s + 1, end, seed);
      }
    }
  }
}
