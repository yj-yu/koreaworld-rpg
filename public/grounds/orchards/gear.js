// What stands in an orchard besides its trees: a hut, the sprayer, crates at the harvest, a wind machine against frost, a row of cedars against the wind on Jeju.
// ESTIMATED: which orchard has what, all sizes and colours. No maker is copied. The hut is that of the allotments (../plots/gear.js).
import { hash, tint } from '../../nature/kit.js';
import { DARK, RUBBER, STEEL } from '../../countryside/field/parts.js';
import { FENCES } from '../barriers/fences.js';
import { solid as solidLine } from '../barriers/lay.js';
import { shed as hut } from '../plots/gear.js';
import { blockRect, level } from '../stand.js';
import { orchardOn } from './calendar.js';

const CRATE = [[.8, .66, .2], [.3, .42, .58], [.68, .3, .22]];
const PAINT = [[.7, .3, .16], [.66, .18, .14], [.28, .42, .3]];
const CEDAR = [.19, .28, .16];
const ZINC = [.66, .68, .69];
const FAN_HIGH = 7;    // metres
const CEDAR_HIGH = 5.2;

/** The hut stands level and turns its door to the front of the site */
export const shed = (site, f, env, out) => hut(site, f, env, out);

/** Its tank lies behind the driver, the fan at the back in a ring. +u is the way it drives */
export function* sprayer(site, f, env, out) {
  const { far, near } = level(f, out, 1.5, .7);
  const colour = PAINT[site.look % PAINT.length];
  for (const e of [-1, 1]) for (const u of [-.75, .95]) {
    far.bar([u, .36, e * .5], [u, .36, e * .72], .36, .36, 8, RUBBER, 2);
    near.bar([u, .36, e * .6], [u, .36, e * .735], .17, .17, 6, STEEL, 2);
  }
  far.box(.1, .3, 0, 2.7, .28, .9, DARK, { bottom: true });
  far.bar([-.95, .92, 0], [.55, .92, 0], .5, .5, 8, colour, 2);           // tank
  far.box(1.1, .55, 0, .85, .45, .95, tint(colour, .92), { taper: .9 });  // bonnet
  far.box(.55, 1, 0, .3, .5, .5, DARK);                                    // seat
  near.bar([.95, 1, 0], [.78, 1.3, 0], .02, .02, 4, DARK);
  near.bar([.77, 1.28, 0], [.75, 1.33, 0], .18, .18, 8, DARK, 2);
  far.bar([-1.5, .92, 0], [-1.05, .92, 0], .58, .58, 9, tint(colour, .8), 0);
  far.bar([-1.42, .92, 0], [-1.12, .92, 0], .55, .55, 9, DARK, 2);
  yield;
  for (let k = 0; k < 9; k++) { // nozzles round the ring
    const a = k / 8 * Math.PI;
    near.box(-1.28, .92 + .6 * Math.sin(a), .6 * Math.cos(a), .06, .05, .05, ZINC, { bottom: true });
  }
  blockRect(f, out, 0, 0, 3, 1.4, f.ground(0, 0) + 1.5);
}

/** Crates stacked at the end of the rows while the orchard is picked */
export function* boxes(site, f, env, out) {
  if (!orchardOn(site.fruit, site.look, env.day, site.z).picking) return;
  const { far, near } = level(f, out, 1.5, .7);
  const colour = CRATE[site.look % CRATE.length];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const n = 1 + Math.floor(hash(site.seed, i, j + 221) * 4);
    const [u, v] = [(i - 1.5) * .62, (j - .5) * .55];
    far.box(u, 0, v, .52, .32 * n, .37, tint(colour, .9 + .2 * hash(site.seed, i, j + 231)), { top: tint(colour, .5) });
    for (let k = 1; k < n; k++) near.box(u, .32 * k - .015, v, .535, .03, .385, tint(colour, .6), { bottom: true });
  }
  blockRect(f, out, 0, 0, 2.5, 1, f.ground(0, 0) + .9);
  yield;
}

/** A slow fan on a pole mixes the warm air above the orchard into the cold on the ground on clear nights in spring */
export function* fan(site, f, env, out) {
  const { far, near } = level(f, out, .6);
  far.box(0, -.4, 0, .9, .55, .9, [.62, .61, .58]);
  far.bar([0, .1, 0], [0, FAN_HIGH, 0], .11, .08, 6, ZINC);
  far.bar([0, FAN_HIGH - .1, -.35], [0, FAN_HIGH - .22, .45], .2, .16, 7, tint(ZINC, .95), 2);
  const turn = hash(site.seed, 1, 222) * 3;
  for (let k = 0; k < 3; k++) {
    const a = turn + k * 2 * Math.PI / 3;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    const at = (r, w, z) => [x * r - y * w, FAN_HIGH - .22 + y * r + x * w, .52 + z];
    far.quad(at(.1, -.05, 0), at(.95, -.09, -.04), at(.95, .09, .04), at(.1, .05, 0), [.88, .88, .86]);
    far.quad(at(.1, .05, 0), at(.95, .09, .04), at(.95, -.09, -.04), at(.1, -.05, 0), [.78, .78, .77]);
  }
  near.box(.3, .3, .12, .34, .62, .2, ZINC, { bottom: true }); // switch box
  blockRect(f, out, 0, 0, .9, .9, f.ground(0, 0) + 2.2);
  yield;
}

/** Cedars planted close together and cut at the top, green all year */
export function* windbreak(site, f, env, { far, near, ...out }) {
  const { long, seed } = site;
  const n = Math.max(2, Math.round(long / 1.9));
  for (const S of [far, near]) f.zero(S);
  for (let i = 0; i < n; i++) {
    const q = hash(seed, i, 223);
    const u = ((i + .5) / n - .5) * (long - 1);
    const y = f.ground(u, 0);
    const high = CEDAR_HIGH * (.86 + .22 * q);
    const colour = tint(CEDAR, .85 + .35 * q);
    far.bar([u, y + .5, 0], [u, y + high * .62, 0], 1.02, .78, 5, colour);
    far.bar([u, y + high * .62, 0], [u, y + high, 0], .78, .12, 5, tint(colour, 1.1));
    far.blade(u, y - .1, 0, 1.6, .3, q * 3, 0, [.36, .27, .21]);
    for (let k = 0; k < 7; k++) {
      const [a, t] = [k * 2.4 + q * 6, (k + .5) / 7];
      near.blade(u + .9 * Math.sin(a) * (1 - t * .5), y + .5 + high * .8 * t, .9 * Math.cos(a) * (1 - t * .5), .7, .4, a, .2, tint(colour, 1 + .35 * hash(i, k, 224)));
    }
    if (i % 4 === 3) yield;
  }
  blockRect(f, out, 0, 0, long - .6, .7, f.ground(0, 0) + 4);
}

/** Wire between posts round a pasture */
export function* fence(site, f, env, out) {
  const line = { name: 'wire', high: 1.2, wide: .06, look: site.look, notes: 0, points: [f.world(-site.long / 2, 0), f.world(site.long / 2, 0)] };
  yield* FENCES.wire(line, env, out);
  solidLine(line, env, out);
}
