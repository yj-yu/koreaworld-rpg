// The stones of a grave: offering table, stele, pair of posts, and the stone vault for urns that families have built since the 1990s.
// ESTIMATED: all sizes. No name stands on a stele: the face only has the shallow field in which the letters are cut.
import { hash, tint } from '../../nature/kit.js';

const GRANITE = [.66, .65, .62];
const FIELD = [.5, .495, .475];
const DARK = [.2, .2, .2];

/** Offering table (sangseok): a slab on two feet, the incense stone before it */
export function table(far, near, f, u, v, wide) {
  f.put(far, u, v).box(0, .16, 0, wide, .2, wide * .62, GRANITE, { bottom: true, top: tint(GRANITE, 1.06) });
  f.put(near, u, v);
  for (const e of [-1, 1]) near.box(e * wide * .36, -.12, 0, .16, .3, wide * .5, tint(GRANITE, .85));
  near.box(0, -.08, wide * .31 + .22, .24, .26, .2, tint(GRANITE, .92));
}

/** Stele (biseok) on its base, with a rounded head or a hat of stone */
export function stele(far, near, f, u, v, tall, hat) {
  f.put(far, u, v);
  far.box(0, -.12, 0, .78, .36, .5, tint(GRANITE, .9));
  far.box(0, .24, 0, .46, tall, .17, GRANITE);
  if (hat) far.box(0, .24 + tall, 0, .72, .2, .42, tint(GRANITE, .93), { taper: .62, bottom: true });
  else far.box(0, .24 + tall, 0, .46, .09, .17, GRANITE, { taper: .7 });
  f.put(near, u, v);
  const y = .24 + tall * .12;
  const top = .24 + tall * .9;
  near.quad([-.15, y, .12], [.15, y, .12], [.15, top, .12], [-.15, top, .12], FIELD);
}

/** The two posts (mangjuseok) at the front corners: eight sides, a collar and a bud on top */
export function posts(far, near, f, half, v) {
  for (const e of [-1, 1]) {
    f.put(far, e * half, v).bar([0, -.1, 0], [0, 1.28, 0], .12, .1, 6, GRANITE, 1);
    f.put(near, e * half, v).box(0, -.1, 0, .36, .26, .36, tint(GRANITE, .9));
    near.bar([0, 1.18, 0], [0, 1.27, 0], .15, .15, 6, GRANITE, 2).bar([0, 1.27, 0], [0, 1.52, 0], .11, .03, 6, GRANITE, 1);
  }
}

/** Family vault: a drum of cut granite with a door, turf on its roof, on a paved floor */
export function vault(far, near, f, turf) {
  const n = 12;
  const r = 1.75;
  const ring = Array.from({ length: n }, (_, k) => [r * Math.sin((k + .5) / n * Math.PI * 2), r * Math.cos((k + .5) / n * Math.PI * 2)]);
  const grown = k => ring.map(([x, z]) => [x * k, z * k]);
  const low = Math.min(...ring.map(([u, v]) => f.ground(u, v - .6))) - f.ground(0, -.6);
  f.put(far, 0, -.6).slab(ring, low - .1, .95, GRANITE).slab(grown(1.08), .95, 1.1, tint(GRANITE, 1.05));
  // the roof: a low dome of turf inside the edge stones
  const dome = grown(.98);
  for (let k = 0; k < n; k++) {
    const a = dome[k];
    const b = dome[(k + 1) % n];
    far.tri([a[0], 1.1, a[1]], [b[0], 1.1, b[1]], [0, 1.65, 0], turf, [[a[0] / 4, .9, a[1] / 4], [b[0] / 4, .9, b[1] / 4], [0, 1, 0]]);
  }
  f.put(near, 0, -.6);
  near.box(0, 0, r * .98, .95, .85, .12, tint(GRANITE, .8)).box(0, .06, r * .98 + .07, .72, .7, .08, tint(GRANITE, 1.08)).box(.24, .4, r * .98 + .14, .07, .14, .06, DARK);
  // joints of the drum
  for (let k = 0; k < n; k++) {
    const [x, z] = ring[k];
    if (z < r * .9) near.box(x, 0, z, .1, .94, .1, FIELD, { yaw: Math.atan2(x, z) });
  }
  table(far, near, f, 0, 2.1, 1.1);
  stele(far, near, f, 2.5, 1.6, 1.3, true);
}

const PETALS = [[.93, .92, .86], [.92, .77, .22], [.82, .36, .5]];

/** Two stone vases with flowers beside the table, left at a visit */
export function flowers(S, f, u, v, seed) {
  for (const e of [-1, 1]) {
    f.put(S, u + e * .72, v).bar([0, -.05, 0], [0, .24, 0], .09, .11, 5, tint(GRANITE, .95));
    S.rock(0, .22, 0, .17, .15, .17, PETALS[Math.floor(3 * hash(seed, e, 21))], { seed: seed % 97 + e + 2, sides: 5, rows: 2, rough: .35, sunk: .1, top: [.3, .45, .2] });
  }
}
