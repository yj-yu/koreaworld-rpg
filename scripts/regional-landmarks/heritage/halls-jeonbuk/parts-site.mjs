// Ground under a hall of this group and the last step of every model: collision boxes, shared defaults, finishSite.
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { toWorld, groundAt, finishSite } from '../../../lib/modern-kit.mjs';
import { C } from '../../gangwon/wonju-hanok.mjs';

const { floor, max, min } = Math;

// Heights relative to the anchor over the local frame, from one 2 m grid of samples: G(x, z).
export function slope(lat, lon, ry, { r = 34, town = false } = {}) {
  const [X, Z] = latLonToXZ(lat, lon), n = r + 1, P = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [a, c] = toWorld(i * 2 - r, j * 2 - r, ry); P.push([X + a, Z + c]); }
  const H = groundAt([[X, Z], ...P], town), h0 = H[0], at = (i, j) => H[1 + j * n + i] - h0;
  return (x, z) => {
    const u = min(n - 1.001, max(0, (x + r) / 2)), v = min(n - 1.001, max(0, (z + r) / 2)), i = floor(u), j = floor(v), s = u - i, t = v - j;
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
}
// Highest and lowest ground in a rectangle.
export function range(G, x0, x1, z0, z1) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const h = G(x0 + (x1 - x0) * i / 8, z0 + (z1 - z0) * j / 8); lo = min(lo, h); hi = max(hi, h); }
  return { lo, hi };
}

// The roof of wonju-hanok takes the colours of its tiles, eave boards and soffit from the shared table. One process builds one hall.
export const tones = o => Object.assign(C, { stoneHi: '#b1a99a', stone: '#9d9587' }, o);

const SOURCE = code => `Korea Heritage Service open API (https://www.khs.go.kr), record ${code}`;
export function finish(k, { coll, notes, code, ...site }) {
  return finishSite(k.b, { town: false, night: .7, near: 1400, clear: 3, ...site, coll: coll.flatMap(c => (typeof c[0] === 'number' || c.pts ? [c] : c)), notes: `${notes} Source of the documented facts: ${SOURCE(code)}, compared by eye with its photographs.` });
}
