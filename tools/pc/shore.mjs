// Offline site survey for the Beon preview, in the same surface the player sees.
import { nearWater, PERIOD, WIND_MAX_S, MAX_SKIPS } from '../../public/journey/skip-core.js';

function height({ pos, idx }, x, z) {
  for (let i = 0; i < idx.length; i += 3) {
    const a = 3 * idx[i], b = 3 * idx[i+1], c = 3 * idx[i+2];
    const u = pos[b] - pos[a], v = pos[c] - pos[a], w = pos[b+2] - pos[a+2], l = pos[c+2] - pos[a+2];
    const r = x - pos[a], s = z - pos[a+2], d = u*l - v*w;
    if (!d) continue;
    const f = (r*l - s*v) / d, k = (s*u - r*w) / d;
    if (f >= -1e-6 && k >= -1e-6 && f + k <= 1.000001)
      return pos[a+1] * (1 - f - k) + f * pos[b+1] + k * pos[c+1];
  }
  throw Error('site outside stream geometry');
}

export function beonShore(tile, { cover, n, halo, cell }, anchor) {
  const x = 318, z = 410, dx = -.47, dz = -Math.sqrt(1 - dx*dx);
  const water = (i, j) => cover[(Math.round(j / cell) + halo) * n + Math.round(i / cell) + halo] === 3;
  if (!nearWater(water, x, z)) throw Error('select a dry point near water');
  const at = (mesh, d) => height(mesh, anchor[0] + x + d*dx, anchor[2] + z + d*dz);
  const spacing = .25, surface = [];
  for (let i = 0; i <= 52 / spacing; i++) {
    const d = i * spacing, level = at(tile.lake, d);
    if (!Number.isFinite(level) || (d >= 9 && (!water(x + dx*d, z + dz*d) || level <= at(tile, d))))
      throw Error('throw would leave the Ui Stream surface at ' + d);
    surface.push(+level.toFixed(4));
  }
  return { origin: [x, at(tile, 0), z], direction: [dx, 0, dz], surface, spacing,
    period: PERIOD, limit: WIND_MAX_S, maximum: MAX_SKIPS, place: 'seoul' };
}
