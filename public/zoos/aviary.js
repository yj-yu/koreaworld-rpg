// The net over an aviary: cables from the posts of the fence up to one or two masts, and rings between them. ESTIMATED: the form.
import { GREY_STEEL, WIRE } from './colours.js';
import { STYLES } from './styles.js';

const { hypot, max, min } = Math;

/** One mast in the middle, or two in a long aviary */
function mastsOf(P) {
  const n = P.length;
  const [cx, cz] = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / n);
  let [xx, xz, zz] = [0, 0, 0];
  for (const [x, z] of P) {
    xx += (x - cx) ** 2;
    xz += (x - cx) * (z - cz);
    zz += (z - cz) ** 2;
  }
  const a = .5 * Math.atan2(2 * xz, xx - zz);
  const [u, v] = [Math.cos(a), Math.sin(a)];
  const along = P.map(([x, z]) => (x - cx) * u + (z - cz) * v);
  const across = P.map(([x, z]) => (z - cz) * u - (x - cx) * v);
  const [long, wide] = [along, across].map(d => max(...d) - min(...d));
  if (long < 1.6 * wide) return [[cx, cz]];
  return [-1, 1].map(s => [cx + s * u * long / 5, cz + s * v * long / 5]);
}

export function* buildNet(site, env, out) {
  const P = site.outline;
  const foot = STYLES.net.high;
  const masts = mastsOf(P).map(([x, z]) => {
    const y = env.H(x, z);
    return [x, y + foot + min(3.6, site.r * .16), z, y];
  });
  const [far, near] = [out.far, out.near].map(S => S.at(0, 0, 0));
  for (const [x, top, z, y] of masts) {
    if (!env.free(x, z, .3)) continue;
    far.bar([x, y - .3, z], [x, top + .3, z], .11, .08, 6, GREY_STEEL, 1);
    out.solid(x, z, .2, top);
  }
  if (masts.length > 1) far.bar(masts[0].slice(0, 3), masts[1].slice(0, 3), .035, .035, 3, WIRE);
  yield;
  const eaves = P.map(([x, z]) => [x, env.H(x, z) + foot - .05, z]);
  const ends = eaves.map(e => masts.reduce((b, m) => (hypot(m[0] - e[0], m[2] - e[2]) < hypot(b[0] - e[0], b[2] - e[2]) ? m : b)).slice(0, 3));
  eaves.forEach((e, i) => far.bar(e, ends[i], .03, .03, 3, WIRE));
  yield;
  for (const t of [.25, .5, .75]) {
    const ring = eaves.map((e, i) => e.map((v, k) => v + (ends[i][k] - v) * t));
    ring.forEach((p, i) => near.bar(p, ring[(i + 1) % ring.length], .026, .026, 3, WIRE));
    yield;
  }
}
