// What stands about in a farmyard: feed bin, wrapped bales, bag of silage, cart that mixes the feed, tractor, the floor for drying, the kennel of the dog.
//   Bales of rice straw for cattle are wrapped in white film and weigh some 500 kg, 1.2 m across; they are made from October on and fed until spring.
// ESTIMATED: sizes of the usual machines, colours, how many bales are left on a day. No maker.
import { hash, mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, STEEL, field, prism, rim, sideField, wheel } from '../../countryside/town/forms.js';
import { silo } from '../../countryside/works/parts.js';
import { rectangle } from '../drape.js';

const WRAP = [[.83, .85, .83], [.83, .85, .83], [.25, .27, .26], [.5, .62, .52]];
const RED = [.62, .2, .15];
const PAINTS = [RED, [.2, .36, .55], [.24, .42, .24], [.7, .4, .14]];

export function* bin(h) {
  const { far, near, look, drop } = h;
  silo(far, near, 0, -.1, 1.15, 2.3 + (look & 1) * .4, 4.6 + (look >> 1 & 3) * .4, drop, [[.8, .81, .78], [.7, .73, .72], [.73, .75, .63]][look % 3], 10);
  yield;
  far.bar([0, .85, .1], [0, 2.7, 1.55], .07, .07, 5, STEEL, 1); // the auger to the shed
  h.solid(0, -.1, 1, 5);
}

/** How many of its bales are left: all in November, few in May, none in September */
export const balesOn = (count, day) => (day >= 285 ? Math.ceil(count * Math.min(1, (day - 280) / 25)) : Math.round(count * Math.max(.12, 1 - Math.max(0, day - 10) / 190) * (day > 235 ? 0 : 1)));

export function* bales(h, env) {
  const { far, near, look, seed } = h;
  const left = balesOn(h.count, env.day);
  const colour = WRAP[look % 4];
  const r = .6;
  for (let i = 0; i < left; i++) {
    const under = Math.min(h.count, 10);
    const top = i >= under;
    const k = top ? i - under : i;
    const [x, z] = top ? [(k % 4 - 1.5) * 1.24, (Math.floor(k / 4) - .5) * 1.3] : [(k % 5 - 2) * 1.24, (Math.floor(k / 5) - .5) * 1.3];
    if (k > 9) break;
    const y = top ? r * 2.72 : r;
    far.bar([x, y, z - .6], [x, y, z + .6], r, r, 7, tint(colour, .92 + .12 * hash(seed, i, 461)), 2);
    near.bar([x, y, z + .6], [x, y, z + .62], r * .55, .02, 7, tint(colour, .8), 1);
    if (i % 4 === 3) yield;
  }
  if (left) h.block(0, 0, 6.2, 2.6, 1.3);
}

/** Maize or barley pressed into a long bag that lies on the ground */
export function* silage(h) {
  const { far, near, look, long } = h;
  const colour = WRAP[look & 1 ? 0 : 2];
  const n = 7;
  const at = (u, i, k = 1) => {
    const a = Math.PI * i / (n - 1);
    return [u, .02 + 1.5 * k * Math.sin(a) ** .75, -1.3 * k * Math.cos(a)];
  };
  const U = [-long / 2, -long / 2 + .8, long / 2 - .8, long / 2];
  const K = [.3, 1, 1, .3];
  for (let q = 1; q < 4; q++) {
    for (let i = 1; i < n; i++) {
      const P = [at(U[q - 1], i - 1, K[q - 1]), at(U[q - 1], i, K[q - 1]), at(U[q], i, K[q]), at(U[q], i - 1, K[q])];
      far.quad(P[3], P[2], P[1], P[0], tint(colour, .94 + .03 * (i % 3)));
    }
  }
  yield;
  for (const e of [0, 3]) for (let i = 1; i < n - 1; i++) far.tri(...(e ? [at(U[e], 0, .3), at(U[e], i + 1, .3), at(U[e], i, .3)] : [at(U[e], 0, .3), at(U[e], i, .3), at(U[e], i + 1, .3)]).reverse(), tint(colour, .8));
  for (let k = 0; k < long / 2.4 - 1; k++) near.bar([-long / 2 + 1.6 + k * 2.4, 1.56, -.15 + .3 * (k % 2)], [-long / 2 + 1.6 + k * 2.4, 1.72, -.15 + .3 * (k % 2)], .3, .3, 8, DARK, 1); // tyres hold it down
  h.block(0, 0, long - .6, 2.4, 1.5);
}

/** A tub on two wheels with a drawbar and a chute, in which straw and meal are mixed */
export function* mixer(h) {
  const { far, near, look } = h;
  const colour = PAINTS[look % 4];
  prism(far, [[-2, .8], [1.4, .8], [1.9, 2.5], [-2.5, 2.5]], -1, 1, tint(colour, .95));
  far.box(-.3, 2.5, -.3, 1.7, .02, 3.6, [.5, .42, .26]);
  far.bar([0, .7, 1.4], [0, .55, 2.6], .08, .08, 4, DARK);
  yield;
  for (const x of [-1, 1]) {
    wheel(far, x, -.5, .48, .28, 9);
    rim(near, x, -.5, .48, .28, .55, STEEL);
    for (const z of [-1.4, -.2, .9]) near.box(x * 1.02, .9, z, .07, 1.55, .1, tint(colour, .7), { bottom: true });
  }
  near.box(1.15, .75, .7, .35, .5, .9, STEEL, { bottom: true });
  near.bar([-.2, 0, 2.3], [-.2, .6, 2.3], .05, .05, 5, STEEL);
  h.block(0, -.3, 2.2, 4.4, 2.4);
}

export function* tractor(h) {
  const { far, near, look } = h;
  const colour = PAINTS[look % 4];
  prism(far, [[.1, .75], [1.75, .7], [1.75, 1.25], [.1, 1.42]], -.36, .36, colour);             // bonnet
  far.box(0, .55, .1, .5, .4, 2.6, DARK, { bottom: true });
  prism(far, [[-1.25, .95], [.1, .95], [-.05, 2.3], [-1.1, 2.3]], -.66, .66, look & 4 ? GLASS : tint(colour, .8)); // cab
  prism(far, [[-1.35, 2.3], [.15, 2.3], [.1, 2.42], [-1.3, 2.42]], -.74, .74, [.85, .85, .82]);
  yield;
  for (const x of [-1, 1]) {
    wheel(far, x * .76, -.75, .68, .4, 11);
    wheel(far, x * .66, 1.2, .42, .28, 9);
    rim(near, x * .76, -.75, .68, .4, .5, [.78, .66, .2]);
    rim(near, x * .66, 1.2, .42, .28, .5, [.78, .66, .2]);
    near.box(x * .76, 1.4, -.75, .44, .06, 1.1, colour, { bottom: true });
    sideField(near, x * .7, 1.25, -.55, .8, .85, GLASS);
    near.box(x * .24, 1, 1.78, .16, .14, .04, [.93, .92, .85], { bottom: true });
  }
  yield;
  field(near, 0, 1.45, .09, 1.1, .75, GLASS);
  near.bar([.45, 1.3, .7], [.45, 2.1, .7], .035, .035, 5, DARK, 1);
  // three point hitch with a rotary tiller
  far.box(0, .3, -1.72, 1.5, .5, .5, tint(PAINTS[(look + 1) % 4], .85), { bottom: true });
  for (let k = 0; k < 6; k++) near.box((k - 2.5) * .25, .06, -1.72, .05, .3, .4, STEEL);
  for (const z of [-.9, .3, 1.2]) h.solid(0, z, .8, z > 1 ? 1.3 : 2.3);
}

/** A concrete floor; in autumn rice dries on it, before that peppers, on dark nets */
export function* drying(site, f, env, { far, near }) {
  const { long, wide, seed } = site;
  const step = rectangle(far, f, { long, wide }, tint(CONCRETE, .92));
  yield;
  const rice = env.day >= 268 && env.day < 312;
  const peppers = env.day >= 222 && env.day < 268;
  if (!rice && !peppers || env.hour < 8 || env.hour >= 18.5) return;
  const n = Math.max(1, Math.floor(wide / 2.6));
  for (let k = 0; k < n; k++) {
    if (hash(seed, k, 462) < .25) continue;
    const v = ((k + .5) / n - .5) * wide;
    const l = Math.min(long - 1.2, 14);
    rectangle(far, f, { v, long: l, wide: 2, lift: .1 }, [.14, .17, .15], step);
    rectangle(far, f, { v, long: l - .3, wide: 1.7, lift: .13 }, rice ? [.7, .55, .3] : [.5, .11, .08], step);
    f.zero(near);
    for (let i = 0; i < 40; i++) {
      const [u, w] = [(hash(seed + k, i, 463) - .5) * (l - .6), v + (hash(seed + k, i, 464) - .5) * 1.5];
      const c = rice ? mix([.7, .55, .3], [.84, .72, .45], hash(k, i, 465)) : tint([.6, .12, .08], .7 + .7 * hash(k, i, 465));
      near.blade(u, f.ground(u, w) + .13, w, .035, .14, i * 2.4, .06, c);
    }
    yield;
  }
}

export function* kennel(h) {
  const { far, near, look } = h;
  const colour = [[.55, .42, .28], [.35, .45, .52], [.62, .6, .55]][look % 3];
  far.box(0, 0, -.6, .9, .7, 1, colour);
  prism(far, [[-1.2, .7], [0, .7], [-.6, 1.12]], -.55, .55, tint(colour, .65));
  field(near, 0, .05, -.08, .42, .5, DARK);
  near.bar([.6, 0, .3], [.6, .09, .3], .14, .17, 8, STEEL);
  near.bar([-.62, 0, -.1], [-.62, .3, -.1], .025, .025, 4, STEEL);
  yield;
  h.solid(0, -.6, .55, .9);
}
