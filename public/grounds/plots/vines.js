// Vineyards: rows of vines under narrow roofs of film against the rain (비가림), the usual way Campbell Early and Shine Muscat are grown.
// Sizes: rows 2.7 m apart with vines every 2.7 m, the standard roof is 2.1 m wide and leaves some 30 cm to the next one that is 2.4 m wide
//   (JAKO201521059282522); the cane the shoots grow from runs along a wire 1.4 m above the ground (JAKO202018436567257).
// Year: buds of Campbell Early under such roofs open in the middle of April, in the open the grapes are cut on 29 August (JAKO201726868680663).
// ESTIMATED: height of the roofs, posts every 3 m, the days of the film, bags and leaf fall, Shine Muscat four weeks later, the share of open rows without roofs.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { strip } from '../barriers/lay.js';
import { rectangle } from '../drape.js';
import { PITCH } from './format.js';

const WIRE = 1.4;
const EAVES = 2;
const RIDGE = 2.55;
const ROOF = 1.05; // metres, half its width
const POSTS = 3;
const VINES = 2.7;
const STEEL = [.6, .62, .62];
const BARK = [.36, .29, .23];
const CLEAR = [.8, .84, .84];
const BAG = [.88, .87, .8];
const EARTH = [.47, .4, .29];
const GRASS = [.4, .45, .27];
export const SORTS = [{ cut: 241, leaf: [.27, .42, .19] }, { cut: 268, leaf: [.33, .47, .2] }, { cut: 241, leaf: [.27, .42, .19], open: true }]; // Campbell Early, Shine Muscat, open rows

const ramp = (day, a, b) => Math.max(0, Math.min(1, (day - a) / (b - a)));

/** { leaf: 0 to 1, colour, film, bags } of a vineyard. late: days its spring is later than in the south */
export function vineOn(sort, day, late = 0) {
  const { cut, leaf, open } = SORTS[sort];
  const grown = ramp(day, 104 + late, 160 + late) * (1 - ramp(day, 308 - late, 322 - late));
  const colour = mix(mix([.5, .6, .28], leaf, ramp(day, 120, 165)), [.64, .55, .24], ramp(day, 285 - late, 308 - late));
  return { leaf: grown, colour, film: !open && day > 95 + late && day < 315, bags: day > 168 + late && day < cut + late };
}

const under = (S, rows, colour) => { // the lower side of a skin, looked at from the ground
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) S.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], colour);
};

/** Leaves of a row: the shoots stand up from the wire and lean out under the roof */
function leaves(S, P, v, now, seed) {
  const across = [[-.62, .5], [-.3, .16], [0, .6], [.3, .16], [.62, .5]];
  const skin = P.map(({ t, y }, i) => across.map(([w, up], k) => [t, y + WIRE + up * now.leaf * (.85 + .3 * hash(seed, i, k + 70)), v + w * (.4 + .6 * now.leaf)]));
  sheet(S, skin, (i, k) => tint(now.colour, .84 + .28 * hash(seed + i, k, 61)));
  under(S, skin, tint(now.colour, .62));
}

export function* vines(site, f, env, { far, near, solid }) {
  const { long, wide, rows, seed, look } = site;
  const late = Math.max(0, Math.min(9, (330000 - site.z) / 30000));
  const now = vineOn(look, env.day, late);
  const step = rectangle(far, f, { long, wide }, mix(EARTH, GRASS, .15 + .5 * ramp(env.day, 95, 140) * (1 - ramp(env.day, 300, 335))));
  yield;
  const n = Math.max(1, Math.round(long / POSTS));
  const parts = Math.max(2, Math.min(n, Math.ceil(long / step))); // of roof, wire and leaves
  for (let j = 0; j < rows; j++) {
    const v = (j - (rows - 1) / 2) * PITCH.vines;
    const along = count => Array.from({ length: count + 1 }, (_, i) => {
      const t = (i / count - .5) * (long - .3);
      return { t, y: f.ground(t, v) };
    });
    const P = along(parts);
    const line = h => P.map(({ t, y }) => [t, y + h, v]);
    f.zero(far);
    f.zero(near);
    for (const { t, y } of along(n)) {
      far.bar([t, y - .2, v], [t, y + (SORTS[look].open ? 1.95 : RIDGE - .05), v], .028, .028, 3, STEEL);
      strip(near, [t, y + 1.75, v - .55], [t, y + 1.75, v + .55], .018, [0, 1, 0], STEEL);
      if (!SORTS[look].open) for (const e of [-1, 1]) near.bar([t, y + EAVES, v + e * ROOF], [t, y + RIDGE - .02, v], .012, .012, 3, STEEL);
      const [x, z] = f.world(t, v);
      solid(x, z, .1, y + 2);
    }
    const wire = line(WIRE);
    const roof = P.map(({ t, y }) => [[-ROOF, EAVES], [-.55, 2.42], [0, RIDGE], [.55, 2.42], [ROOF, EAVES]].map(([w, h]) => [t, y + h, v + w]));
    for (let i = 0; i < parts; i++) far.bar(wire[i], wire[i + 1], .022, .022, 3, BARK);
    if (now.film) {
      sheet(far, roof, (i, k) => tint(CLEAR, .97 + .05 * hash(seed + i, k, 63)));
      under(far, roof, tint(CLEAR, .78));
    }
    yield;
    const trunks = Math.max(1, Math.floor(long / VINES));
    for (let i = 0; i < trunks; i++) {
      const u = ((i + .5) / trunks - .5) * long;
      const y = f.ground(u, v);
      const bend = .08 * (hash(seed + j, i, 64) - .5);
      far.bar([u, y - .1, v], [u + bend, y + WIRE, v + bend], .045, .03, 3, BARK);
    }
    if (now.leaf > .08) leaves(far, P, v, now, seed + 17 * j);
    yield;
    const pieces = Math.min(Math.floor(long / .4), Math.floor(260 / rows));
    for (let i = 0; i < pieces; i++) {
      const q = hash(seed + j, i, 65);
      const u = ((i + .5) / pieces - .5) * (long - .4);
      const y = f.ground(u, v) + WIRE;
      const side = i % 2 ? 1 : -1;
      if (now.leaf > .1) near.blade(u, y + .1, v + .3 * side, .45 * now.leaf, .24, q * 6, .3 * side * now.leaf, tint(now.colour, .8 + .45 * q));
      else near.bar([u, y, v], [u + .1 * (q - .5), y + .12, v], .006, .004, 3, BARK); // spurs of two buds are left by the winter pruning
      if (now.bags && i % 2) near.bar([u, y - .02, v + .1 * side], [u, y - .27, v + .1 * side], .03, .085, 4, tint(BAG, .94 + .1 * q), 1);
    }
    yield;
  }
}
