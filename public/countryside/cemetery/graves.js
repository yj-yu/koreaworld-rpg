// A grave of a public cemetery, much smaller and plainer than those of the families on the hills (public/countryside/hill/graves.js): a low mound or a flat stone,
// an upright stone at its foot, a table and two vases. No name stands on any stone.
//   Law: a grave in a public cemetery has at most 10 m2, a mound at most 1 m of height, a flat grave at most 50 cm (Funeral Services Act, article 18 and annex 1 of its decree, law.go.kr).
//   ESTIMATED: sizes, stone, colours of the flowers.
import { hash, mix, tint } from '../../nature/kit.js';

const TURN = Math.PI * 2;
const GRANITE = [.68, .67, .64];
const BLACK = [.17, .17, .18];
const FIELD = [.52, .515, .5];
const FRESH = [[.95, .94, .9], [.95, .8, .2], [.88, .4, .55], [.75, .45, .75]];
const LEAF = [.28, .42, .2];
const SIDES = 5;
const [WIDE, LONG, HIGH] = [.85, 1.05, .62]; // half width, half length and height of a mound

const ring = (k, share, y) => {
  const a = (k % SIDES + .5) / SIDES * TURN;
  return [WIDE * share * Math.sin(a), y, LONG * share * Math.cos(a)];
};
const slant = p => {
  const n = [p[0] / WIDE, .75, p[2] / LONG];
  const l = Math.hypot(...n);
  return n.map(v => v / l);
};

/** The mound: a plain cone of turf from afar; near by a wider girdle goes round it, which makes it round */
export function mound(far, near, turf) {
  for (let k = 0; k < SIDES; k++) {
    const [a, b] = [ring(k, 1, -.12), ring(k + 1, 1, -.12)];
    far.tri(a, b, [0, HIGH, 0], turf, [slant(a), slant(b), [0, 1, 0]]);
    const [c, d] = [ring(k, .7, HIGH * .72), ring(k + 1, .7, HIGH * .72)];
    near.quad(a, b, d, c, turf, [slant(a), slant(b), slant(d), slant(c)]);
    near.tri(c, d, [0, HIGH + .02, 0], tint(turf, 1.04), [slant(c), slant(d), [0, 1, 0]]);
  }
}

/** The stone lying over a flat grave */
export function plate(far, seed) {
  far.box(0, -.1, .1, .78, .26, .6, hash(seed, 1) < .35 ? BLACK : tint(GRANITE, .95 + .1 * hash(seed, 2)), { taper: .94 });
}

/** The upright stone, its face down the slope */
export function headstone(far, near, z, seed) {
  const dark = hash(seed, 3) < .4;
  const tall = .78 + .2 * hash(seed, 4);
  const col = dark ? BLACK : tint(GRANITE, .92 + .14 * hash(seed, 5));
  far.box(0, 0, z, .5, tall, .16, col, { taper: .97 });
  near.box(0, -.12, z, .74, .24, .38, tint(GRANITE, .88));
  // the shallow field for the letters
  const [b, t, f] = [.24, tall - .1, z + .12];
  near.quad([-.17, b, f], [.17, b, f], [.17, t, f], [-.17, t, f], dark ? tint(BLACK, 1.7) : FIELD);
}

/** A bunch that opens upwards: two leaves of colour across each other, seen from both sides */
export function bunch(S, x, y, z, tall, wide, turn, cols) {
  cols.forEach((col, k) => {
    const [a, b] = [Math.cos(turn + k * 1.5) * wide / 2, Math.sin(turn + k * 1.5) * wide / 2];
    const [foot, left, right] = [[x, y, z], [x - a, y + tall, z - b], [x + a, y + tall * .86, z + b]];
    const up = [0, 1, 0];
    S.tri(foot, right, left, col, [up, up, up]).tri(foot, left, right, col, [up, up, up]);
  });
}

/** Vase and flowers at one side. Those of the last feast have lost their colour */
function vase(S, x, z, seed, fresh) {
  S.bar([x, -.05, z], [x, .2, z], .06, .085, 3, tint(GRANITE, .9));
  const col = FRESH[Math.floor(hash(seed, 6) * FRESH.length)];
  const c = fresh ? col : col.map(v => v * .55 + .3);
  bunch(S, x, .14, z, .24 + .06 * hash(seed, 7), .24, seed, [c, mix(c, LEAF, .4)]);
}

/** Table and flowers before the stone. visits: calendar.js */
export function offerings(near, z, seed, visits) {
  near.box(0, -.06, z, .62, .2, .34, tint(GRANITE, 1.02));
  if (hash(seed, 8) >= visits.share) return;
  vase(near, .46, z, seed, visits.fresh);
  if (visits.fresh) vase(near, -.46, z, seed + 3, true);
}
