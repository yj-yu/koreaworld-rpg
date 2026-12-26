// Family graves of the mainland: grass mounds in a mown clearing, the low bank of earth that holds them from behind, and the stones in front.
// Where they lie and what is a source or an estimate: graves-plan.js, seasons.js.
import { hash, mix, tint } from '../../nature/kit.js';
import { frame, sheet } from './frame.js';
import { grass, turf, visited } from './seasons.js';
import { layPlot } from './graves-plan.js';
import { flowers, posts, stele, table, vault } from './grave-stones.js';

const TAU = Math.PI * 2;
const PROFILE = [0, .5, .84, 1]; // rings of a mound, as shares of its radius
const SIDES = 10;

/** A mound that sits level in the slope and runs out into the turf */
export function mound(S, f, { u, v, r, h }, colour) {
  const level = f.ground(u, v);
  const rows = PROFILE.map(q => Array.from({ length: SIDES }, (_, k) => {
    const pu = u + r * q * Math.sin(k / SIDES * TAU);
    const pv = v + r * q * Math.cos(k / SIDES * TAU);
    const y = level * (1 - q * q) + f.ground(pu, pv) * q * q;
    return q ? [pu, y + (q === 1 ? -.06 : h * (1 - q ** 2.4) ** .7), pv] : [u, level + h, v];
  }));
  return sheet(f.zero(S), rows, i => (i ? colour : tint(colour, 1.05)), { closed: true });
}

/** The mown clearing: an oval that lies on the ground */
function clearing(S, f, half, long, middle, colour) {
  const rows = [0, .55, 1].map(q => Array.from({ length: 14 }, (_, k) => {
    const u = half * q * Math.sin(k / 14 * TAU);
    const v = middle + long * q * Math.cos(k / 14 * TAU);
    return [u, f.ground(u, v) + (q === 1 ? .03 : .11), v];
  }));
  f.zero(S).mark(1);
  sheet(S, rows, (i, j) => tint(colour, i ? .95 + .08 * hash(j, i, 7) : 1), { closed: true });
  S.mark();
}

/** The bank behind (saseong): a ridge of earth and turf in the form of a horseshoe, highest in the middle and running out beside the graves */
function bank(S, f, half, back, colour) {
  const n = 12;
  const rows = Array.from({ length: n + 1 }, (_, k) => {
    const a = (k / n - .5) * 3.7; // 0 is straight behind
    const h = .8 * Math.cos((k / n - .5) * Math.PI) ** .6;
    return [[-.75, 0], [-.2, 1], [.3, .92], [1, 0]].map(([out, up]) => {
      const u = Math.sin(a) * (half + 1.7 + out);
      const v = -Math.cos(a) * (-back + 1.5 + out);
      return [u, f.ground(u, v) + (up ? h * up : -.08), v];
    });
  });
  sheet(f.zero(S), rows, tint(colour, .92));
}

/** Uncut grass of late summer */
function tufts(S, f, { u, v, r, h }, tall, colour, seed) {
  for (let k = 0; k < 26; k++) {
    const q = .3 + .85 * hash(seed, k, 11);
    const a = TAU * hash(seed, k, 12);
    const lift = q < 1 ? h * (1 - q ** 2.4) ** .7 - .05 : 0;
    f.put(S, u + r * q * Math.sin(a), v + r * q * Math.cos(a), 0, lift).mark(0, 0, tall * 2);
    S.blade(0, 0, 0, tall * (.7 + .6 * hash(seed, k, 13)), .12, a, .12, tint(colour, .85 + .3 * hash(seed, k, 14)));
  }
  S.mark();
}

export function* build(site, env, out) {
  const f = frame(site, env);
  if (!f.free(0, 0, site.r * .8)) return;
  const { mounds, half, back, stones } = layPlot(site.style, site.seed);
  const { far, near } = out;
  const green = tint(turf(env.day), .94 + .12 * hash(site.seed, 1));
  const tall = grass(env.day, hash(site.seed, 2));
  clearing(far, f, half + 3.2, site.r - 2, 1, mix(green, [.5, .42, .3], .12));
  yield;
  if (site.style === 'vault') {
    vault(far, near, f, green);
    f.solid(out, 0, -.6, 1.7, 1.6);
    if (visited(env.day)) flowers(near, f, 0, 2.5, site.seed);
    return;
  }
  bank(far, f, half, back, green);
  yield;
  for (const [k, m] of mounds.entries()) {
    mound(far, f, m, tint(green, .97 + .06 * hash(site.seed, k, 3)));
    f.solid(out, m.u, m.v, m.r * .7, m.h);
    if (tall > .12) tufts(near, f, m, tall, green, site.seed + k);
    yield;
  }
  if (!stones) return;
  // a couple shares one table; in a family plot every grave of the front row has its own
  const front = Math.max(...mounds.map(m => m.v));
  const places = site.style === 'rows' ? mounds.filter(m => m.v === front).map(m => m.u) : [0];
  const v = front + mounds[0].r + .75;
  for (const u of places) {
    table(far, near, f, u, v, site.style === 'rows' ? .85 : 1.2);
    f.solid(out, u, v, .4, .4);
    if (visited(env.day)) flowers(near, f, u, v + .55, site.seed);
  }
  if (stones > 1) {
    stele(far, near, f, 1.45, v - .1, 1.15 + .3 * hash(site.seed, 4), hash(site.seed, 5) < .5);
    f.solid(out, 1.45, v - .1, .35, 1.5);
  }
  if (stones > 2) {
    posts(far, near, f, half + .2, v + .9);
    for (const e of [-1, 1]) f.solid(out, e * (half + .2), v + .9, .18, 1.6);
  }
}
