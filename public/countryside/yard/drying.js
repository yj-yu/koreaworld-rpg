// Things hung up and laid out to dry: the frame with garlic, dried persimmons (gotgam), corn, soybean blocks (meju) or radish leaves (siraegi), and the mat with
// red peppers, rice or sliced radish. When and where: seasons.js.
// A block of meju is some 20 by 13 by 12 cm, a peeled persimmon 6 cm. ESTIMATED: these and all other sizes, how much hangs.
import { hash, mix, tint } from '../../nature/kit.js';
import { lathe, sheet } from './parts.js';

const WOOD = [.47, .37, .27];
const PIPE = [.62, .64, .65];
const STRAW = [.78, .68, .42];
const TALL = 1.85;

/** n places along the bar: u and a fixed number */
const along = (l, n, seed) => Array.from({ length: n }, (_, i) => [((i + .5) / n - .5) * (l - .3), hash(seed, i, 91)]);

const LOADS = {
  // fifty heads tied by their dry leaves, heads down
  garlic(S, _, l, seed) {
    for (const [u, q] of along(l, 7, seed)) {
      const y = TALL - .75 - .1 * q;
      lathe(S, u, y, 0, [[.07, 0], [.14, .08], [.11, .2], [.04, .36], [.05, TALL - y]], 5, [[.86, .8, .78], [.8, .7, .72], [.72, .64, .45], tint(STRAW, .85)]);
    }
  },
  // peeled persimmons one above the other on a string
  gotgam(S, far, l, seed) {
    for (const [u, q] of along(l, 7, seed)) {
      const low = TALL - .82;
      const col = mix([.9, .42, .1], [.62, .24, .1], q * .7);
      far.bar([u, low, 0], [u, TALL, 0], .02, .02, 3, tint(col, .9));
      for (let k = 0; k < 6; k++) lathe(S, u, low + k * .125, 0, [[0, 0], [.036, .035], [0, .075]], 3, tint(col, .9 + .2 * hash(k, seed, 92)));
    }
  },
  // ears with their husks turned up, four to a bundle
  corn(S, _, l, seed) {
    for (const [u, q] of along(l, 6, seed)) {
      const y = TALL - .5 - .08 * q;
      for (let k = 0; k < 3; k++) {
        const a = q * 6 + k * 2.1;
        S.bar([u + Math.cos(a) * .075, y, Math.sin(a) * .075], [u, y + .24, 0], .022, .03, 5, tint([.88, .66, .2], .9 + .2 * hash(k, seed, 93)));
      }
      lathe(S, u, y + .22, 0, [[.06, 0], [.025, .14], [.02, TALL - y - .22]], 4, tint(STRAW, .95));
    }
  },
  // blocks tied crosswise with straw
  meju(S, _, l, seed) {
    for (const [u, q] of along(l, 5, seed)) {
      for (const y of [TALL - .42, TALL - .78]) {
        const yaw = (hash(Math.round(u * 50), Math.round(y * 50), 94) - .5) * .7;
        S.box(u, y, 0, .2, .13, .12, tint([.6, .45, .27], .85 + .25 * q), { taper: .93, bottom: true, yaw });
        S.box(u, y - .008, 0, .028, .15, .135, STRAW, { yaw });
      }
      S.bar([u, TALL - .92, 0], [u, TALL, 0], .009, .009, 3, STRAW);
    }
  },
  // the leaves of radishes over the bar, green at first and brown later
  siraegi(S, _, l, seed) {
    for (const [u, q] of along(l, 9, seed)) {
      const y = TALL - .5 - .14 * q;
      const col = mix([.36, .42, .2], [.52, .47, .28], q);
      lathe(S, u, y, 0, [[.03, 0], [.1, .12], [.07, .34], [.045, TALL + .03 - y]], 5, [tint(col, .85), col, mix(col, [.75, .75, .55], .6)]);
    }
  },
};

/** The frame, with a small roof where persimmons are dried every year. load: a name in LOADS or null */
export function frame(out, at, t, { region, load }) {
  const { far, near } = out;
  const col = t.draw < .5 ? WOOD : PIPE;
  far.at(at.x, at.y, at.z, at.yaw);
  near.at(at.x, at.y, at.z, at.yaw);
  for (const side of [-1, 1]) {
    const u = side * (t.l / 2 - .06);
    const foot = at.ground(u, 0) - .15;
    far.bar([u, foot, 0], [u, TALL + .1, 0], .035, .03, 4, col, 1);
    near.bar([u, at.ground(u, .3) - .05, .3], [u, 1.1, 0], .02, .02, 3, col);
    out.solid(...at.world(u, 0), .07, at.y + TALL);
  }
  far.bar([-t.l / 2, TALL, 0], [t.l / 2, TALL, 0], .025, .025, 4, col, 2);
  if (region.gotgam) {
    const [lo, hi] = [TALL + .1, TALL + .3];
    const [a, b, z] = [-t.l / 2, t.l / 2, t.d / 2];
    sheet(far, [a, lo, z], [b, lo, z], [b, hi, -z], [a, hi, -z], [.45, .52, .58]);
  }
  LOADS[load]?.(near, far, t.l, Math.floor(t.draw * 9999));
}

const SPREADS = {
  pepper: { mat: [.13, .14, .15], cols: [[.62, .08, .05], [.67, .1, .06], [.57, .07, .05]] },
  rice: { mat: [.2, .36, .55], cols: [[.8, .65, .33], [.76, .6, .28], [.84, .7, .4]] },
  radish: { mat: [.62, .56, .42], cols: [[.9, .88, .8], [.86, .82, .7], [.93, .91, .86]] },
};

/** The mat with its harvest, on the ground as it lies: colours of the heap change from hand to hand */
export function mat(out, at, t, { load }) {
  const { mat: under, cols } = SPREADS[load];
  const { far, near } = out;
  const seed = Math.floor(t.draw * 9999);
  const p = (u, v, up) => [u, at.ground(u, v) + up, v];
  const field = (S, l, d, nu, nv, up, col) => {
    const [du, dv] = [l / nu, d / nv];
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const [u, v] = [i * du - l / 2, j * dv - d / 2];
        S.quad(p(u, v + dv, up), p(u + du, v + dv, up), p(u + du, v, up), p(u, v, up), col(i, j));
      }
    }
  };
  for (const S of [far, near]) S.at(at.x, at.y, at.z, at.yaw).mark(1);
  field(far, t.l, t.d, 2, 2, .03, () => under);
  field(far, t.l - .24, t.d - .24, 5, 4, .055, (i, j) => cols[Math.floor(hash(i + seed, j, 95) * 3)]);
  if (load === 'pepper') {
    // single pods on top
    for (let i = 0; i < 44; i++) {
      const u = (hash(seed, i, 96) - .5) * (t.l - .4);
      const v = (hash(seed, i, 97) - .5) * (t.d - .4);
      const a = hash(seed, i, 98) * 6.28;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const tip = p(u + c * .09, v + s * .09, .075);
      near.tri(p(u + s * .016, v - c * .016, .08), p(u - s * .016, v + c * .016, .08), tip, tint(cols[1], .8 + .7 * hash(i, 3, 99)));
    }
  } else {
    // furrows drawn with a rake so that the air gets in
    const n = load === 'rice' ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const v = ((i + .5) / n - .5) * (t.d - .4);
      const [a, b] = [-t.l / 2 + .2, t.l / 2 - .2];
      near.quad(p(a, v + .06, .057), p(b, v + .06, .057), p(b, v, .085), p(a, v, .085), tint(cols[0], 1.05));
      near.quad(p(a, v, .085), p(b, v, .085), p(b, v - .06, .057), p(a, v - .06, .057), tint(cols[0], .85));
    }
  }
  for (const S of [far, near]) S.mark();
}

/** Heap of cabbages for kimjang on a sheet, and a tub of seasoning beside it. u, v: its middle */
export function cabbages(S, at, u0, v0, seed) {
  const y = at.ground(u0, v0);
  S.box(u0, y - .05, v0, .95, .07, .85, [.2, .36, .55]);
  const heap = [[-.27, -.22, 0], [.02, -.24, 0], [.29, -.2, 0], [-.27, .08, 0], [.01, .07, 0], [.28, .1, 0], [-.12, -.07, .2], [.15, -.06, .2]];
  heap.forEach(([u, v, up], i) => {
    const col = mix([.42, .56, .24], [.74, .8, .5], hash(seed, i, 100));
    S.rock(u0 + u, y + .02 + up, v0 + v, .15, .13, .14, col, { seed: i + 3, sides: 4, rows: 2, rough: .12, sunk: 0, top: tint(col, 1.15) });
  });
  return S;
}

