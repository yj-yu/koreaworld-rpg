// Where family graves lie and how one is laid out: pure rules.
// Mainland: on low slopes that look to the south, open ground at the edge of the forest, at most 600 m from a village. Jeju: in the fields round the villages,
// each behind its own square stone wall.
// Sources: the enforcement decree of the Funeral Services Act, annex 2: a mound is at most 1 m high, a family plot at most 100 m2 (law.go.kr).
//   jnuri.net on sandam: on Jeju no bank of earth stands behind a grave, a wall of stones goes round it instead; couples lie together or apart.
// ESTIMATED: how many plots are single, paired, in rows or a stone vault, sizes of mounds and stones, distances, which plots have stones at all.
import { hash } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { FARM, GRASS, forestRound, nextVillage, open, south, trySpots } from './ground.js';

const CELL = 140;
const REACH = 600; // metres from the last house of a village
const SHARE = .8; // of the cells with a good place

const isJeju = (env, v) => env.villages.town(v)?.sido === '제주';

/** Whether a place suits: { yaw, r, style } or null */
export function plotAt(env, x, z, slope) {
  const cover = env.cover(x, z);
  if (!open(cover) || slope.rise > .34) return null;
  const near = nextVillage(env, x, z, REACH);
  if (!near || near.d < 40) return null;
  if (isJeju(env, near.v)) {
    if (cover !== FARM && cover !== GRASS || slope.rise > .2 || hash(Math.round(x), Math.round(z), 7) > .25) return null;
    return { style: 'jeju', yaw: slope.rise > .03 ? slope.yaw : hash(Math.round(x), Math.round(z), 5) * 1.2 - .6, r: 9 };
  }
  if (slope.rise < .045 || south(slope.yaw) < .4 || !forestRound(env, x, z, 60)) return null;
  const q = hash(Math.round(x), Math.round(z), 6);
  const style = q < .4 ? 'single' : q < .7 ? 'pair' : q < .93 ? 'rows' : 'vault';
  return { style, yaw: slope.yaw, r: style === 'rows' ? 12 : 9.5 };
}

export const graves = createGrid({
  cell: CELL,
  pick(i, j, env) {
    if (hash(i, j, 801) > SHARE) return null;
    return trySpots(i, j, CELL, 802, 6, env, (x, z, slope) => plotAt(env, x, z, slope));
  },
});

/**
 * The parts of a plot in metres, u to the right, v to the front: mounds { u, v, r, h }, half: half the width of all mounds, back: where they begin,
 * stones: 0 none, 1 a table, 2 a table and a stele, 3 also a pair of posts
 */
export function layPlot(style, seed) {
  const rnd = n => hash(seed, n, 803);
  if (style === 'jeju') {
    const two = rnd(1) < .25;
    const mounds = two ? [-1, 1].map(e => ({ u: e * 1.55, v: -.3, r: 1.4, h: .95 })) : [{ u: 0, v: -.3, r: 1.7, h: 1.05 }];
    return { mounds, half: two ? 2.95 : 1.7, back: -2, stones: rnd(2) < .6 ? 2 : 0 };
  }
  if (style === 'vault') return { mounds: [], half: 2, back: -2, stones: 2 };
  if (style === 'rows') {
    // the older generation lies above the younger
    const above = 1 + Math.floor(2 * rnd(3));
    const below = above + Math.floor(1.6 * rnd(4)) + (above === 1 ? 1 : 0);
    const line = (n, v) => Array.from({ length: n }, (_, k) => ({ u: (k - (n - 1) / 2) * 4.1, v, r: 1.55, h: .85 + .1 * rnd(5 + k) }));
    const n = Math.min(3, below);
    return { mounds: [...line(above, -3.6), ...line(n, 1.6)], half: (Math.max(above, n) - 1) * 2.05 + 1.55, back: -5.1, stones: 1 };
  }
  const old = rnd(8) < .35; // graves from before the law are larger, and many have no stones
  const stones = old ? Math.floor(4 * rnd(9)) : 1 + Math.floor(2.4 * rnd(9));
  const r = old ? 2.05 : 1.75;
  const h = old ? 1.3 : .95;
  if (style === 'pair') return { mounds: [-1, 1].map(e => ({ u: e * (r + .3), v: 0, r, h })), half: 2 * r + .3, back: -r, stones };
  return { mounds: [{ u: 0, v: 0, r, h }], half: r, back: -r, stones };
}
