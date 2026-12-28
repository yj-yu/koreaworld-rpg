// The heights of a mapped place (data/grounds/relief.json.gz, scripts/fetch-grounds-relief.mjs), which are those of the running game.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const DATA = new URL('../../../../data/grounds/', import.meta.url);

let all = null;
export function readRelief() {
  return all ||= JSON.parse(gunzipSync(readFileSync(new URL('relief.json.gz', DATA))));
}

/** { step, at(x, z): metres above the sea, or NaN outside, slope(x, z): [rise along x, along z] in metres for each metre }. null for a place without heights */
export function reliefOf(id, { unit, rows } = readRelief()) {
  if (!rows[id]) return null;
  const [step, i0, j0, wide, ...d] = rows[id];
  let last = 0;
  const h = d.map(v => (last += v) * unit);
  const point = (i, j) => (i < 0 || i >= wide ? NaN : h[j * wide + i] ?? NaN);
  const at = (x, z) => {
    const [u, v] = [x / step - i0, z / step - j0];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const mix = (p, q, t) => (t ? p * (1 - t) + q * t : p); // on the last row there is no next one, and none is needed
    return mix(mix(point(i, j), point(i + 1, j), a), mix(point(i, j + 1), point(i + 1, j + 1), a), b);
  };
  return {
    step, at,
    slope: (x, z) => [(at(x + step / 2, z) - at(x - step / 2, z)) / step, (at(x, z + step / 2) - at(x, z - step / 2)) / step],
  };
}
