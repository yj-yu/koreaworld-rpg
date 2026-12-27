// Apparatus on posts: insulators, arresters, disconnectors, breakers, current transformers, sealing ends, and the conductors between them, for six phases of a double circuit.
// ESTIMATED: shapes and heights. Level 1 has a plain rod for every insulator, level 2 its sheds.
import { ROWS, PHASE } from './layout.js';
import { GIS, INDOOR } from './plan.js';
import { beam } from '../../industry/kit.js';

export const GLAZE = [.43, .25, .19];
export const GREY = [.66, .68, .69];
const TANK = [.7, .73, .72];
const METAL = [.72, .73, .74];
const PLINTH = [.63, .62, .59];
const POST = [.57, .59, .6];
const SIX = [-2.5, -1.5, -.5, .5, 1.5, 2.5];
export const TOP = 5.4; // height of the connections, in sizes

/** Insulator between two points */
export function string(S, a, b, r, lod, col = GLAZE) {
  if (lod < 2) return S.bar(a, b, r * .8, r * .8, 3, col);
  const n = 3, at = t => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 0; i < n; i++) S.bar(at(i / n), at((i + 1) / n), r * 1.3, r * .55, 5, col);
  return S;
}
export const conductor = (S, a, b, r = .035) => S.bar(a, b, r, r, 3, METAL);

const HV = {
  // a rod with a ring on top
  arrester(S, x, z, k, lod) {
    if (lod < 2) return S.bar([x, 0, z], [x, TOP * k, z], .15 * k, .15 * k, 3, GREY);
    S.bar([x, 0, z], [x, 2.5 * k, z], .13 * k, .13 * k, 3, POST);
    string(S, [x, 2.5 * k, z], [x, TOP * k, z], .17 * k, lod, GREY);
    return S.bar([x, TOP * k - .12, z], [x, TOP * k, z], .3 * k, .3 * k, 6, METAL, 1);
  },
  // two posts and the blade between them
  switch(S, x, z, k, lod) {
    for (const e of [-1, 1]) string(S, [x, 3 * k, z + e * 1.15 * k], [x, TOP * k, z + e * 1.15 * k], .13 * k, lod);
    if (lod > 1) S.bar([x, TOP * k, z - 1.3 * k], [x, TOP * k, z + 1.3 * k], .05 * k, .05 * k, 3, METAL);
  },
  // a lying tank with two leaning bushings
  breaker(S, x, z, k, lod) {
    S.bar([x, 1.7 * k, z - 1.1 * k], [x, 1.7 * k, z + 1.1 * k], .42 * k, .42 * k, lod > 1 ? 8 : 4, TANK, lod > 1 ? 2 : 0);
    for (const e of [-1, 1]) string(S, [x, 2 * k, z + e * .75 * k], [x, TOP * k, z + e * 1.5 * k], .19 * k, lod);
  },
  current(S, x, z, k, lod) {
    if (lod < 2) return S.bar([x, 0, z], [x, TOP * k, z], .17 * k, .22 * k, 3, GLAZE);
    S.bar([x, 0, z], [x, 2.3 * k, z], .15 * k, .15 * k, 3, POST);
    string(S, [x, 2.3 * k, z], [x, 4.7 * k, z], .2 * k, lod);
    S.bar([x, 4.7 * k, z], [x, TOP * k, z], .3 * k, .24 * k, 7, TANK, 1);
    return S;
  },
};

/** Steel table under a row of three phases */
function table(S, x, z, wide, h, deep, lod) {
  S.box(x, h - .2, z, wide, .2, deep, POST, { bottom: true });
  if (lod < 2) S.box(x, 0, z, .4, h - .2, .3, POST);
  else for (const e of [-1, 1]) for (const f of [-1, 1]) S.box(x + e * (wide / 2 - .2), 0, z + f * (deep / 2 - .15), .2, h - .2, .2, POST);
}

/** Everything between a gantry and the buses, drawn with the gantry at z 0 and its lines leaving along +z, so the yard lies along -z */
export function bay(S, s, lod) {
  const { gap, beam: h, s: k } = s.c, row = n => -ROWS[n] * k, y = TOP * k;
  if (s.type !== 0) return ends(S, s, lod);
  for (const e of [-1, 1]) {
    const x = e * 1.5 * gap, wide = 2 * gap + 1.2 * k;
    for (const n of ['line', 'bus']) table(S, x, row(n), wide, 3 * k, 2.8 * k, lod);
    S.box(x, -.1, row('breaker'), wide, .45, 2.6 * k, PLINTH);
    if (lod > 1) {
      S.box(x, .3, row('breaker') + 1.9 * k, 1.1, 1.7, .6, GREY); // cubicle of the drive
      for (const q of [-1, 0, 1]) S.box(x + q * gap, .3, row('breaker'), .5 * k, 1.1 * k, 1.5 * k, POST);
    }
  }
  for (const q of SIX) {
    const x = q * gap;
    HV.arrester(S, x, row('arrester'), k, lod);
    HV.switch(S, x, row('line'), k, lod);
    HV.breaker(S, x, row('breaker'), k, lod);
    HV.current(S, x, row('current'), k, lod);
    HV.switch(S, x, row('bus'), k, lod);
    conductor(S, [x, h - .3, .3], [x, y, row('arrester')], .03 * k);
    conductor(S, [x, y, row('arrester')], [x, y, row('first') - (((q + 2.5) % 3) - 1) * PHASE * k], .03 * k);
    conductor(S, [x, y, row('first') - (((q + 2.5) % 3) - 1) * PHASE * k], [x, BUS * k, row('first') - (((q + 2.5) % 3) - 1) * PHASE * k], .03 * k);
  }
  return S;
}

/** Bays of a hall: bushings on ducts that run to its wall; at an indoor station the sealing ends of cables */
function ends(S, s, lod) {
  const { gap, beam: h, s: k } = s.c, z = -4.5 * k;
  for (const q of SIX) {
    const x = q * gap, low = s.type === GIS ? 2.6 * k : 2.4;
    if (s.type === GIS) {
      S.bar([x, 1.7 * k, z + .3 * k], [x, 1.7 * k, -s.duct], .33 * k, .33 * k, lod > 1 ? 7 : 4, TANK, 2);
      if (lod > 1) for (let t = 6.5 * k; t < s.duct; t += 6 * k) S.box(x, 0, -t, .5 * k, 1.4 * k, .3 * k, POST);
      S.bar([x, 1.6 * k, z], [x, low, z], .28 * k, .24 * k, lod > 1 ? 7 : 4, TANK);
    } else S.bar([x, 0, z], [x, low, z], .12, .12, 3, POST);
    string(S, [x, low, z], [x, (TOP + .8) * k, z], .22 * k, lod);
    conductor(S, [x, h - .3, .3], [x, (TOP + .8) * k, z], .03 * k);
  }
  if (s.type === INDOOR) for (const e of [-1, 1]) table(S, e * 1.5 * gap, z, 2 * gap + 1, 2.4, 1, lod);
  return S;
}

export const BUS = 6.3; // height of the tubes, in sizes
/** Three tubes along x from a to b on posts */
export function bus(S, a, b, { portal, s: k }, lod) {
  const n = Math.max(1, Math.round((b - a) / (lod ? portal : portal * 2)));
  for (const p of [-1, 0, 1]) S.bar([a, BUS * k, p * PHASE * k], [b, BUS * k, p * PHASE * k], .075 * k, .075 * k, lod > 1 ? 5 : 3, METAL);
  for (let i = 0; i <= n; i++) {
    const x = a + .8 + (b - a - 1.6) * i / n;
    if (!lod) { beam(S, [x, 0, 0], [x, BUS * k, 0], .35 * k, POST); continue; }
    S.box(x, 0, 0, .35 * k, 3.6 * k, .35 * k, POST);
    S.box(x, 3.6 * k, 0, .25 * k, .25 * k, (PHASE * 2 + .5) * k, POST, { bottom: true });
    for (const p of [-1, 0, 1]) string(S, [x, 3.85 * k, p * PHASE * k], [x, BUS * k, p * PHASE * k], .13 * k, lod);
  }
  return S;
}
