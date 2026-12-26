// Flagpole supports (danggan jiju): two tall granite posts that held the mast of a temple banner between them, with holes for the pins on
// their inner faces and rounded shoulders outside. Where the name says danggan without jiju the mast itself still stands:
// iron drums at Gapsa (24 are left, about 15 m) and Chiljangsa (14, about 11.5 m), stone at Damyang Gaeksa-ri (about 15 m) and Tongdosa (7.5 m).
// The low pair with a lotus disc is that of Bomunsa. Those numbers are from general descriptions of the monuments; the rest is typical:
// posts of 2.6 to 4.8 m, 40 to 70 cm thick and a clear space of 50 to 80 cm.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, PALE, slab, turned, worn } from '../stone.js';
import { round, stack } from '../parts/polygon.js';
const { PI, cos, max, sin } = Math;
const IRON = [.27, .23, .2], RUST = [.36, .26, .2];

const KNOWN = [
  [/갑사 철당간/, { mast: 'iron', drums: 24, drum: .62, r: .24, h: 3 }],
  [/칠장사/, { mast: 'iron', drums: 14, drum: .76, r: .2, h: 2.9 }],
  [/철당간/, { mast: 'iron', drums: 20, drum: .63, r: .21, h: 3.6 }],
  [/통도사/, { mast: 'stone', tall: 7.5, r: .2, h: 2 }],
  [/당간(?!지주)/, { mast: 'stone', tall: 15, r: .22, h: 2.5 }],
  [/연화문/, { h: 1.46, disc: true, wide: .62 }],
];

/** Height of the posts, their measures and the mast, if one is left. */
export function plan(name = '', seed = 0) {
  const h = 2.6 + 2.2 * hash(seed, 51) ** 1.3;
  return { h, thick: .4 + .035 * h, wide: .5 + .06 * h, gap: .52 + .24 * hash(seed, 52), top: hash(seed, 53) < .6 ? 'round' : 'step', band: hash(seed, 54) < .6, ...KNOWN.find(([sign]) => sign.test(name))?.[1] };
}

export const foot = () => [2.2, 1.6];

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), col = hash(seed, 55) < .3 ? PALE : GRANITE;
  if (p.mast) p.gap = 2 * p.r + .1;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const y = max(0, at.ground(0, 0) - .08);
  slab(far, y - .7, .84, p.gap + 2 * p.thick + .36, p.wide + .42, worn(col, seed, 1, .5), { bevel: .05 });
  for (const e of [-1, 1]) {
    post(far, near, e, y + .1, p, worn(col, seed, 3 + e), seed);
    const [x, z] = at.at(e * (p.gap + p.thick) / 2, 0);
    out.solid(x, z, p.wide * .55, at.y + y + p.h);
    yield;
  }
  if (p.mast === 'iron') yield* ironMast(far, near, y + .14, p, col);
  else if (p.mast) yield* stoneMast(far, near, y + .14, p, col, seed);
  else socket(near, y + .14, p, col);
}

// Outline of the right hand post seen from the front: straight inside, its outer shoulder cut in a quarter round or in a step.
function outline(p) {
  const a = p.gap / 2, b = a + p.thick, c = p.thick * .72;
  const shoulder = p.top === 'round' ? [0, .3, .6, .85, 1].map(t => [b - c + c * cos(t * PI / 2), p.h - 1.35 * c + 1.35 * c * sin(t * PI / 2)]) : [[b, p.h - c], [b - c * .3, p.h - c * .35], [b - c, p.h]];
  return [[a, 0], [b + .02, 0], ...shoulder, [a, p.h]];
}

function post(far, near, e, y, p, col, seed) {
  const L = outline(p).map(([x, v]) => [e * x, v]), half = v => p.wide / 2 * (1 - .06 * v / p.h), n = L.length;
  const F = L.map(([x, v]) => [x, y + v, half(v)]), B = L.map(([x, v]) => [x, y + v, -half(v)]);
  const quad = (a, b, c, d, tone) => e > 0 ? far.quad(a, b, c, d, tone) : far.quad(d, c, b, a, tone);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (i) quad(F[i], B[i], B[j], F[j], tint(col, i > 1 ? 1.05 : .98)); }
  for (let i = 1; i < n - 1; i++) {
    if (e > 0) { far.tri(F[0], F[i], F[i + 1], col); far.tri(B[0], B[i + 1], B[i], col); } else { far.tri(F[0], F[i + 1], F[i], col); far.tri(B[0], B[i], B[i + 1], col); }
  }
  // holes for the pins on the inner face: a notch at the top, one or two square ones below
  const inner = e * (p.gap / 2 - .006), hole = (v, h, w) => {
    const q = [[inner, y + v, w / 2], [inner, y + v, -w / 2], [inner, y + v + h, -w / 2], [inner, y + v + h, w / 2]];
    if (e > 0) q.reverse(); near.quad(...q, tint(col, .34));
  };
  hole(p.h - .3, .3, .17);
  near.box(e * (p.gap / 2 + .06), y + p.h - .002, 0, .13, .008, .17, tint(col, .34));
  if (p.h > 2) { hole(p.h * .56, .17, .17); if (hash(seed, 56) < .6) hole(p.h * .2, .17, .17); }
  // raised band down the outer face, raised edges on the front and the back
  const b = p.gap / 2 + p.thick, reach = p.disc ? p.h * .42 : p.h - p.thick * .95;
  if (p.band) far.box(e * (b + .012), y, 0, .05, reach, p.wide * .16, tint(col, 1.05));
  if (p.disc) return disc(near, e, y + p.h * .74, b, p, col);
  for (const s of [-1, 1]) for (const x of [p.gap / 2 + .035, b - .045]) near.box(e * x, y + .06, s * (p.wide / 2 - .012), .055, reach - .06, .03, tint(col, 1.06), { taper: 1 });
}

// Lotus in a disc on the outer face: a sunk round field and eight petals round the seed head.
function disc(S, e, y, x, p, col) {
  const r = p.wide * .38, at = (a, q, d) => [e * (x + d), y + sin(a) * q, -e * cos(a) * q], n = 8, step = 2 * PI / n;
  for (let i = 0; i < n; i++) {
    const a = i * step, petal = tint(col, 1.12), heel = at(a, r * .28, .035), tip = at(a, r * .96, .025), left = at(a - step * .42, r * .7, .02), right = at(a + step * .42, r * .7, .02);
    S.tri(at(0, 0, .014), at(a - step / 2, r, .014), at(a + step / 2, r, .014), tint(col, .74));
    S.tri(heel, left, tip, petal); S.tri(heel, tip, right, tint(petal, .94));
    S.tri(at(0, 0, .05), at(a - step / 2, r * .3, .04), at(a + step / 2, r * .3, .04), tint(col, 1.16));
  }
}

// The stone between the posts in which the mast stood: a raised ring round a hole.
function socket(S, y, p, col) {
  const r = p.gap * .4;
  turned(S, [[r, y - .02], [r * .95, y + .1], [r * .62, y + .1]], 10, tint(col, 1.04));
  turned(S, [[r * .62, y + .085], [0, y + .085]], 10, tint(col, .32), { flat: true });
}

function* ironMast(far, near, y, p, col) {
  turned(far, [[p.r * 1.7, y - .02], [p.r * 1.45, y + .16], [p.r, y + .2]], 10, tint(col, .98));
  for (let i = 0; i < p.drums; i++) {
    const v = y + .12 + i * p.drum, c = tint(i % 3 === 1 ? RUST : IRON, .92 + .16 * hash(i, p.drums, 57));
    round(far, [[p.r * .95, v], [p.r * .97, v + p.drum * .88]], 8, c);
    turned(far, [[p.r * 1.06, v + p.drum * .88], [p.r * 1.06, v + p.drum], [p.r * .8, v + p.drum]], 8, tint(c, .9));
    if (i % 6 === 5) yield;
  }
  const top = y + .12 + p.drums * p.drum;
  turned(near, [[p.r * .8, top - .002], [0, top - .002]], 8, tint(IRON, .4), { flat: true });
  // the iron strap that ties the mast to both posts
  const v = y + p.h - .5, w = p.gap + 2 * p.thick + .05;
  for (const s of [-1, 1]) near.box(0, v, s * (p.wide / 2 + .02), w, .1, .035, tint(IRON, .8), { bottom: true });
  for (const e of [-1, 1]) near.box(e * w / 2, v, 0, .035, .1, p.wide + .07, tint(IRON, .8), { bottom: true });
}

function* stoneMast(far, near, y, p, col, seed) {
  const parts = p.tall > 10 ? 3 : 2, r = i => p.r * (1 - .42 * i / parts), long = (p.tall - (p.tall > 10 ? 1.6 : 0)) / parts;
  for (let i = 0; i < parts; i++) {
    stack(far, 8, [[r(i), y + i * long], [r(i + .92), y + (i + 1) * long]], worn(col, seed, 10 + i));
    if (!i) continue;
    for (const e of [-.42, -.08, .26]) turned(near, [[r(i) * 1.02, y + i * long + e], [r(i) * 1.14, y + i * long + e + .02], [r(i) * 1.14, y + i * long + e + .12], [r(i), y + i * long + e + .14]], 8, IRON);
    yield;
  }
  if (p.tall > 10) crown(far, near, y + parts * long, r(parts), col);
  else turned(near, [[r(parts) * .9, y + parts * long], [r(parts) * 1.25, y + parts * long + .14], [0, y + parts * long + .42]], 8, tint(col, .96));
}

// Head of the Damyang mast: two iron wheels with small bells and a trident.
function crown(far, near, y, r, col) {
  turned(near, [[r, y - .05], [r * 1.7, y + .1], [r * .5, y + .22]], 8, tint(col, .96));
  far.bar([0, y, 0], [0, y + 1.6, 0], .045, .025, 5, IRON, 1);
  for (const v of [.42, .82]) {
    turned(far, [[.3, y + v], [.36, y + v + .03], [.36, y + v + .08], [.3, y + v + .11], [.28, y + v + .055], [.3, y + v]], 10, IRON);
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2, x = sin(a) * .32, z = cos(a) * .32; near.bar([0, y + v + .05, 0], [x, y + v + .05, z], .015, .015, 4, IRON); near.box(x, y + v - .14, z, .05, .12, .05, RUST, { taper: .5, bottom: true }); }
  }
  for (const e of [-1, 1]) { near.bar([0, y + 1.15, 0], [e * .16, y + 1.28, 0], .02, .02, 4, IRON); near.bar([e * .16, y + 1.28, 0], [e * .13, y + 1.52, 0], .02, .008, 4, IRON, 1); }
}
