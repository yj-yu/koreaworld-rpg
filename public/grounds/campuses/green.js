// What grows on a campus: rows of trees (the crowns of the game, no triangle of ours), beds and pots of flowers, vegetable beds, a small pond, a lawn.
// ESTIMATED: all of it. What flowers when: ../plots/blooms.js. A tree of a school yard is 6 to 10 m high.
import { hash, mix, tint } from '../../nature/kit.js';
import { date, within } from '../../countryside/roadside/calendar.js';
import { rectangle } from '../drape.js';
import { bloomsOn } from '../plots/blooms.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, GRANITE, WATER, WOOD, pick } from '../standing/colours.js';
import { TREES, treesOf } from './format.js';

const SOIL = [.36, .28, .21];
const STRAW = [.62, .54, .36];
const BRICK = [.56, .36, .28];
const KIND = { zelk: [7.5, 3, .95], pine: [6.5, 3, .72], gink: [8, 3.4, .62] }; // height, how much more, width as a share of the height

export function* row(site, f, out, env) {
  const pool = TREES[site.tree];
  const [least, more, wide] = KIND[pool];
  for (const [i, u] of treesOf(site).entries()) {
    const [x, z] = f.world(u, 0);
    if (!env.free(x, z, .5)) continue; // something stands there that only the running game knows
    const h = least + more * hash(site.seed, i, 1);
    out.crown(pool, x, env.H(x, z) - .05, z, h, wide * (.9 + .2 * hash(site.seed, i, 2)), 6.28 * hash(site.seed, i, 3), 0, 0);
    f.solid(out, u, 0, .16, 3);
    yield;
  }
}

/** Flowers as low tufts on a bed of the size w by d whose earth lies at y */
function blooms({ far, near }, bloom, w, d, y, seed) {
  if (bloom.cover) {
    far.quad([-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], bloom.cover === 'straw' ? STRAW : SOIL);
    return;
  }
  const petal = i => bloom.petals[Math.floor(hash(seed, i, 5) * bloom.petals.length)];
  const h = bloom.high * .8;
  const n = Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i < n; i++) {
    const c = mix(bloom.leaf, petal(i), bloom.share);
    far.box(-w / 2 + (i + .5) * w / n, y - .02, 0, w / n - .03, h, d, tint(bloom.leaf, .9), { taper: .9, top: c });
  }
  const m = Math.min(46, Math.round(w * d * 9));
  for (let i = 0; i < m; i++) {
    const [u, v] = [(hash(seed, i, 6) - .5) * w * .88, (hash(seed, i, 7) - .5) * d * .84];
    const r = .05 + .035 * hash(seed, i, 8);
    const c = petal(Math.floor((u + w / 2) / w * n));
    near.quad([u - r, y + h + .012, v + r], [u + r, y + h + .012, v + r], [u + r, y + h + .04, v - r], [u - r, y + h + .04, v - r], tint(c, .9 + .25 * hash(seed, i, 9)));
  }
}

const south = z => Math.max(0, Math.min(1, z / 330000));

/** A bed with a low edge of brick or granite */
export function* bed(site, f, out, env) {
  const { long, look, seed } = site;
  const at = level(f, out, long / 2, .6);
  const edge = pick([BRICK, GRANITE, CONCRETE], look);
  at.far.box(0, -at.drop, 0, long, at.drop + .2, 1.2, edge);
  yield;
  blooms(at, bloomsOn(env.day, seed, south(site.z)), long - .24, .96, .215, seed);
  blockRect(f, out, 0, 0, long, 1.2, at.high + .2);
}

export function* pots(site, f, out, env) {
  const { long, look, seed } = site;
  const n = Math.max(2, Math.round(long / .8));
  const colour = pick([[.56, .35, .26], [.5, .5, .48], [.72, .7, .64]], look);
  const bloom = bloomsOn(env.day, seed, south(site.z));
  for (let i = 0; i < n; i++) {
    const at = level(f, out, .26, .26, ((i + .5) / n - .5) * long, 0);
    at.far.box(0, -at.drop, 0, .4, at.drop + .42, .4, colour, { taper: 1.25, top: SOIL });
    if (!bloom.cover) at.far.rock(0, .42, 0, .23, .3 * (.6 + bloom.high), .23, mix(bloom.leaf, bloom.petals[i % bloom.petals.length], .5), { seed: seed + i, rough: .2, sunk: .2, sides: 5, rows: 1 });
    yield;
  }
  blockRect(f, out, 0, 0, long, .5, f.ground(0, 0) + .5);
}

const GROWS = [date(4, 5), date(11, 20)];

/** Boxes of boards with vegetables, one for each class */
export function* crop(site, f, out, env) {
  const { long, wide, seed } = site;
  const [n, m] = [Math.max(1, Math.round(long / 2.6)), Math.max(1, Math.round(wide / 1.6))];
  const grown = within(env.day, ...GROWS) ? Math.min(1, (env.day - GROWS[0] + 12) / 70) : 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [u, v] = [((i + .5) / n - .5) * long, ((j + .5) / m - .5) * wide];
      const [w, d] = [long / n - .6, wide / m - .55];
      const at = level(f, out, w / 2, d / 2, u, v);
      at.far.box(0, -at.drop, 0, w, at.drop + .3, d, WOOD, { top: SOIL });
      blockRect(f, out, u, v, w, d, at.high + .3);
      if (grown) {
        const [q, green] = [hash(seed, i, j), [[.32, .46, .22], [.42, .52, .27], [.26, .4, .22], [.45, .33, .3]]];
        const c = green[Math.floor(q * 4)];
        const h = (.12 + .4 * hash(seed, i, j + 9)) * grown;
        at.far.box(0, .28, 0, w - .3, h, d - .25, c, { taper: .85, top: tint(c, 1.15) });
        for (let k = 0; k < 5; k++) at.near.rock((k / 4 - .5) * (w - .5), .3 + h * .6, (k % 2 - .5) * .3, .18, .2, .18, tint(c, .95 + .15 * hash(seed, k, i)), { seed: seed + k, rough: .3, sunk: .3, sides: 5, rows: 1 });
      }
      at.near.box(w / 2 + .1, 0, d / 2 - .2, .03, .5, .03, WOOD).box(w / 2 + .1, .4, d / 2 - .18, .22, .15, .02, [.9, .88, .8], { bottom: true });
      yield;
    }
  }
}

/** A pond of 4 by 2.6 m with a rim of stones, reeds at one end */
export function* pond(site, f, out, env) {
  const { seed } = site;
  const at = level(f, out, 2.4, 1.7);
  const { far, near, drop } = at;
  const ring = Array.from({ length: 10 }, (_, i) => {
    const t = i / 10 * 2 * Math.PI;
    const k = .88 + .2 * hash(seed, i, 11);
    return [2 * k * Math.cos(t), 1.3 * k * Math.sin(t)];
  });
  far.slab(ring.map(([u, v]) => [u * 1.12, v * 1.14]), -drop, .06, SOIL);
  far.mark(1).slab(ring, .05, .09, WATER, { top: env.winter ? [.72, .77, .78] : WATER }).mark();
  yield;
  ring.forEach(([u, v], i) => far.rock(u * 1.1, .04, v * 1.12, .34, .2, .28, tint(GRANITE, .75 + .25 * hash(seed, i, 12)), { seed: seed + i, sides: 5, rows: 1, sunk: .3 }));
  yield;
  const reed = env.winter ? [.62, .53, .36] : [.33, .46, .24];
  for (let i = 0; i < 26; i++) near.blade(-1.5 + 1.1 * hash(seed, i, 13), .05, (hash(seed, i, 14) - .5) * 1.7, .7 + .6 * hash(seed, i, 15), .05, 6.28 * hash(seed, i, 16), .15, reed);
  if (!env.winter) for (let i = 0; i < 7; i++) {
    const [u, v, r] = [.2 + 1.2 * hash(seed, i, 17), (hash(seed, i, 18) - .5) * 1.4, .13 + .07 * hash(seed, i, 19)];
    near.quad([u - r, .1, v + r], [u + r, .1, v + r], [u + r, .1, v - r], [u - r, .1, v - r], [.3, .46, .26]);
  }
  blockRect(f, out, 0, 0, 4.4, 2.9, at.high + .3);
}

/** Mown grass, green from April to November: a dull colour near that of the ground */
export function* lawn(site, f, out, env) {
  const { long, wide, seed } = site;
  const green = within(env.day, date(4, 10), date(11, 5)) ? [.37, .46, .25] : [.55, .5, .33];
  rectangle(out.far, f, { long, wide, lift: .05 }, (i, j) => tint(green, .95 + .09 * hash(seed + i, j, 21)));
  yield;
}
