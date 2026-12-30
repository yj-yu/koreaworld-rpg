// Start of a site on the ground the game shows, and collision of open pavilions: posts, floors one can walk under, stairs.
import '../churches-east/parts-finish.mjs';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { koreaGround } from '../../../lib/korea-ground.mjs';
import { toWorld } from '../../../lib/modern-kit.mjs';
import { start } from '../halls-south/parts-site.mjs';
import { finish as seated } from '../churches-east/parts-finish.mjs';

export { C, KHS, floor, keep, lines, quad, sum } from '../halls-south/parts-site.mjs';
export const finish = (k, site) => seated(k, { town: false, night: 0.9, ...site });

/** Kit, palette, sea level of the origin and ground(x, z): height of the streamed terrain over it. reach: half size of the ground read. */
export async function open({ reach = 45, ...site }) {
  const { k } = start(site), [X, Z] = latLonToXZ(site.lat, site.lon), { H } = await koreaGround(X - reach, Z - reach, X + reach, Z + reach), h0 = H(X, Z);
  return { k, sea: h0, ground: (x, z) => { const [a, c] = toWorld(x, z, site.ry); return H(X + a, Z + c) - h0; } };
}

/** Lowest and highest ground on the outline and in the middle of a rectangle. */
export function range(ground, [x0, x1], [z0, z1]) {
  const v = [x0, (x0 + x1) / 2, x1].flatMap(x => [z0, (z0 + z1) / 2, z1].map(z => ground(x, z)));
  return { lo: Math.min(...v), hi: Math.max(...v) };
}

export const posts = (points, top, r = 0.2) => points.map(([x, z]) => [x - r, x + r, z - r, z + r, top]);
/** Floor of thickness t: solid from above, free to pass below. */
export const slab = ([x0, x1], [z0, z1], top, t = 0.35) => [x0, x1, z0, z1, top, null, top - t];

/**
 * Steps from y1 at the origin of the turned frame down to y0 along its +z. kind: 'stone' blocks or 'timber' treads between strings.
 * Returns the collision of every tread.
 */
export function stair(k, { x, z, turn = 0, w = 1.6, y1, y0, rise = 0.2, tread = 0.32, kind = 'stone', hex = kind === 'stone' ? '#a9a192' : '#7a5f45', deep = 1.2 }) {
  const f = k.at(x, z, turn), n = Math.max(1, Math.round((y1 - y0) / rise)), h = (y1 - y0) / n, coll = [], c = Math.cos(turn), s = Math.sin(turn);
  for (let i = 0; i < n; i++) {
    const y = y1 - h * i - (i ? 0 : 0.004), a = tread * i, b = a + tread;
    if (kind === 'stone') f.box(-w / 2, w / 2, i === n - 1 ? y0 - deep : y - h - 0.05, y, a - 0.04, b, hex, { skip: 'nb', amt: 0.13, low: 0.75 });
    else f.box(-w / 2, w / 2, y - 0.06, y, a - 0.03, b, hex, { skip: '', amt: 0.1, low: 0.7 });
    coll.push({ pts: [[-w / 2, a], [w / 2, a], [w / 2, b], [-w / 2, b]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]), h: y });
  }
  if (kind === 'timber') for (const q of [1, -1]) f.beam([q * w / 2, y1 - 0.12, 0], [q * w / 2, y0 + 0.02, n * tread], 0.08, 0.28, hex, { ends: 'both' });
  return coll;
}
