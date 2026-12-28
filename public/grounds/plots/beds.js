// A patch of an allotment (주말농장, 텃밭): beds of 1.1 m beside each other with a furrow between, each with its own crop of the season.
// Allotments of this kind are let in lots of some 10 square metres (RDA 1254 tells of one of 10 m2), a few beds each.
// ESTIMATED: height and width of the beds, stakes and strings, how many plants are drawn; which bed has which crop is drawn by lot.
import { hash, tint } from '../../nature/kit.js';
import { ridge } from '../../countryside/field/parts.js';
import { latitude } from '../../countryside/field/calendar.js';
import { sheet } from '../../countryside/hill/frame.js';
import { rectangle, spacing } from '../drape.js';
import { PITCH } from './format.js';
import { bedOn, programmeOf } from './programmes.js';
import { plantsOf, stakes } from './plants.js';

const FILM = [.17, .17, .18];
const FLEECE = [.84, .85, .82];
const FOOT = .55;  // metres, half the width of a bed at its foot
const TOP = .4;
export const BED = .2;
const PARTS = 3;   // of a bed at most, along its length
const LEAVES = 230; // triangles for the bodies of leaves of a patch
const NEAR = 860;  // triangles for all plants of a patch

/** Leaves of a row as one body with a bush at every second row of its points, low at both ends. at(u): height of the bed there, pieces: along the bed */
function body(S, at, half, v, wide, high, colour, seed, pieces) {
  sheet(S, Array.from({ length: pieces + 1 }, (_, i) => {
    const t = (i / pieces * 2 - 1) * (half - .08);
    const full = i && i < pieces ? (i % 2 ? 1 : high > .5 ? .68 : .84) : .3;
    const h = high * full * (.9 + .2 * hash(seed, i, 41));
    const w = wide * (.55 + .45 * full);
    return [[-w, 0], [-w * .55, h], [w * .55, h * (.85 + .25 * hash(seed, i, 42))], [w, 0]].map(([a, up]) => [t, at(t) + up, v + a]);
  }), (i, j) => tint(colour, (j === 1 ? 1.08 : .86) * (.92 + .16 * hash(seed, i, 43))));
}

/** Fleece over hoops */
function tunnel(S, nodes, v) {
  const arch = [[-.42, 0], [-.3, .33], [0, .45], [.3, .33], [.42, 0]];
  sheet(S, nodes.map(({ t, y }) => arch.map(([w, up]) => [t, y + BED + up, v + w])), (i, j) => tint(FLEECE, j % 3 ? 1 : .93));
  for (const [n, way] of [[nodes[0], -1], [nodes.at(-1), 1]]) {
    const P = arch.map(([w, up]) => [n.t, n.y + BED + up, v + w]);
    for (let i = 1; i + 1 < P.length; i++) S.tri(P[0], ...(way < 0 ? [P[i], P[i + 1]] : [P[i + 1], P[i]]), tint(FLEECE, .9));
  }
}

/** What grows in each bed of a patch on a day */
export const bedsOf = ({ seed, rows, z }, day) => Array.from({ length: rows }, (_, j) => bedOn(programmeOf(hash(seed, j, 31)), latitude(z), hash(seed, j, 32), day));

export function* beds(site, f, env, { far, near }) {
  const { long, rows, wide, seed } = site;
  const step = Math.max(spacing(f.ground, { long, wide }), long / PARTS + .01);
  const parts = Math.max(1, Math.ceil(long / step));
  const half = long / 2 - .1;
  const all = bedsOf(site, env.day);
  rectangle(far, f, { long, wide }, tint(all[0].soil, .92), Math.max(step, 2.4));
  yield;
  for (const [j, bed] of all.entries()) {
    const v = (j - (rows - 1) / 2) * PITCH.beds;
    const nodes = Array.from({ length: parts + 1 }, (_, i) => {
      const t = (i / parts * 2 - 1) * half;
      return { t, y: f.ground(t, v) };
    });
    const filmed = hash(seed, j, 33) < bed.film;
    f.zero(far).mark(1);
    ridge(far, nodes, v, FOOT, TOP, BED, filmed ? FILM : tint(bed.soil, 1.04 + .08 * hash(seed, j, 34)));
    far.mark();
    yield;
    if (!bed.crop) continue;
    if (bed.tunnel) {
      tunnel(far, nodes, v);
      continue;
    }
    const at = u => {
      const k = Math.max(0, Math.min(parts - 1, Math.floor((u / half + 1) / 2 * parts)));
      const [a, b] = [nodes[k], nodes[k + 1]];
      return a.y + (b.y - a.y) * (u - a.t) / (b.t - a.t) + BED;
    };
    if (bed.cover > .3 && bed.height > .12) {
      const pieces = Math.max(3, Math.min(Math.round(long / .8), Math.floor(LEAVES / 6 / rows)));
      body(far, at, half, v, (.2 + .32 * bed.cover) * (bed.height > 1.2 ? .7 : 1), bed.height * .86, bed.colour, seed + j, pieces);
    }
    f.zero(near);
    const used = stakes(near, bed, half, v, at);
    plantsOf(near, bed, { half, v, at, seed: seed + j, day: env.day, most: NEAR / rows - used });
    yield;
  }
}
