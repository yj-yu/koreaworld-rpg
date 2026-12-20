// Offline site survey for the Beon preview, in the same surface the player sees.
import { nearWater, PERIOD, WIND_MAX_S, MAX_SKIPS } from '../../public/journey/skip-core.js';
import { STREAM_LENGTH, STREAM_SPACING } from './stone.mjs';
import { surfaceAt } from './surface.mjs';

export function beonShore(tile, { cover, n, halo, cell }, anchor) {
  const x = 318, z = 410, dx = -.47, dz = -Math.sqrt(1 - dx*dx);
  const water = (i, j) => cover[(Math.round(j / cell) + halo) * n + Math.round(i / cell) + halo] === 3;
  if (!nearWater(water, x, z)) throw Error('select a dry point near water');
  const river = surfaceAt(tile.lake), ground = surfaceAt(tile);
  const at = (sample, d) => {
    const y = sample(anchor[0] + x + d*dx, anchor[2] + z + d*dz);
    if (y === null) throw Error('site outside stream geometry');
    return y;
  };
  const spacing = STREAM_SPACING, surface = [];
  for (let i = 0; i <= STREAM_LENGTH / spacing; i++) {
    const d = i * spacing, level = at(river, d);
    if (!Number.isFinite(level) || (d >= 9 && (!water(x + dx*d, z + dz*d) || level <= at(ground, d))))
      throw Error('throw would leave the Ui Stream surface at ' + d);
    surface.push(+level.toFixed(4));
  }
  return { origin: [x, at(ground, 0), z], direction: [dx, 0, dz], surface, spacing,
    period: PERIOD, limit: WIND_MAX_S, maximum: MAX_SKIPS, place: 'seoul' };
}
