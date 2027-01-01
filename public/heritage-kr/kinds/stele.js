// Steles. Read from the name: monks' steles (탑비, 국사비) ride a turtle under a capital of dragons; tomb road steles (신도비) do so too or stand
// on a squared base under a stone roof; the anti foreign steles of 1871 (척화비) are low plain slabs; the stones of Silla and the incense burial
// stones (매향비) are natural ones; the Goguryeo stele of Chungju is a four sided pillar; iron steles are dark plates; -bigak has a shelter,
// -biseokgeori a row. Typical sizes: monks' steles 2.5 to 4 m, tomb road steles 2.5 to 3.5 m, others 1.2 to 2.2 m. The seed picks between
// forms that a name leaves open. The letters on the face are only the kind of stele, not its text.
import { hash, mix, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, MARBLE, PALE, courses, worn } from '../stone.js';
import { hall } from '../parts/hall.js';
import { RED } from '../parts/timber.js';
import { cutSlab, dragons, plinth, roughSlab, roundSlab, stoneRoof, turtle } from '../parts/stele-parts.js';
const { max, min } = Math;

const NAMES = [
  ['none', /안테나|위성/],
  ['seat', /비부$/],
  ['row', /비석군|비석거리|쌍비|오비각|삼장비|선정비$/],
  ['shelter', /비각|비각및/],
  ['memorial', /전투비|전적비/],
  ['pillar', /고구려비/],
  ['iron', /철비/],
  ['rough', /신라비|신라 적성비|오작비|척경비|매향비|죽죽비|난산비|암각|부설비|산성비|금표비/],
  ['plain', /척화비/],
  ['turtle', /탑비|국사비|왕사비|선사비|대사비|선사.*비|갈기비|건원릉|중수비$|대장각/],
  ['tomb', /신도비/],
  ['round', /묘비|묘표|여표비|효자비|효녀비|효교비|의견비|백비/],
];

/** The form a name asks for; names that leave it open are decided by the seed. */
export function formOf(name = '', seed = 0) {
  const form = NAMES.find(([, word]) => word.test(name))?.[0], v = hash(seed, 21);
  if (form === 'tomb') return v < .45 ? 'turtle' : v < .85 ? 'roofed' : 'dragon';
  return form || (v < .5 ? 'roofed' : v < .78 ? 'round' : 'dragon');
}

const WIDE = { row: [4.4, 1.2], shelter: [3.2, 3], turtle: [2.2, 2.8], memorial: [4, 1.4], none: [1, 1], seat: [1.6, 1.2] };
export const foot = ({ seed, name }) => WIDE[formOf(name, seed)] || [1.7, 1.3];

/** How many stones stand in a row. */
export const rowOf = (name, seed, n) => /쌍/.test(name) ? 2 : /삼/.test(name) ? 3 : /오비/.test(name) ? 5 : min(7, max(4, n || 4 + (hash(seed, 25) * 3 | 0)));

const TITLE = /신도비|척화비|유허비|묘정비|사적비|효자비|대첩비|승전비|불망비|매향비|선정비|순절비|공덕비|탑비|묘비|철비|신라비/;

/** Cuts the kind of stele into the face, from top to bottom. */
function title({ out, at }, name, z, top, high, col) {
  const word = name.match(TITLE)?.[0]; if (!word) return;
  const step = min(.24, high / word.length), [nx, nz] = at.normal(0, 1), [x, wz] = at.at(0, z + .008);
  [...word].forEach((c, i) => out.text(c, x, wz, nx, nz, step * .42, at.y + top - (i + 1) * step, step * .86, col));
}

const CARVED = [.27, .26, .24], CUT_DARK = [.72, .71, .66];

/** Slab with one of the capitals on a seat at height y; the marble or dark slate slab differs from the granite round it. */
function slabWith(P, S, capital, y, size) {
  const { far, near } = P, { seed, name, col } = S, slate = hash(seed, 26) < .35, body = slate ? [.31, .32, .33] : hash(seed, 27) < .3 ? MARBLE : tint(col, 1.05);
  const w = .82 * size, h = (1.75 + .3 * hash(seed, 28)) * size, t = .24 * size;
  far.box(0, y, 0, w, h, t, worn(body, seed, 11));
  title(P, name, t / 2, y + h - .15, h * .55, slate ? CUT_DARK : CARVED);
  if (capital === 'dragon') return dragons(far, near, y + h, w * 1.12, t * 1.2, col, seed);
  return stoneRoof(far, y + h - .02, w * 1.55, t * 2.9, .5 * size, worn(col, seed, 12));
}

const FORMS = {
  * turtle(P, S) {
    const { far, near, at } = P, { seed, col, name, high } = S, old = !/신도비/.test(name), size = (old ? 1.05 : .95) + .2 * hash(seed, 29), w = 1.35 * size;
    far.box(0, -.4, .1, w * 1.35, high + .55, w * 1.85, worn(DARK, seed, 2));
    const seat = turtle(far, near, high + .15, w, col, seed, old || hash(seed, 30) < .5);
    yield;
    // some lost their slab and have the capital straight on the seat, as at several temple sites
    if (/사지/.test(name) && hash(seed, 31) < .15) return dragons(far, near, seat, .95 * size, .32, col, seed);
    return slabWith(P, S, old || hash(seed, 32) < .5 ? 'dragon' : 'roof', seat, size, at);
  },
  * roofed(P, S) { base(P, S, 1.5, .85); yield; return slabWith(P, S, 'roof', S.high + .42, .95); },
  * dragon(P, S) { base(P, S, 1.45, .8); yield; return slabWith(P, S, 'dragon', S.high + .42, .92); },
  * round(P, S) {
    const { seed, col, high } = S, h = 1.25 + .5 * hash(seed, 33);
    base(P, S, 1, .62);
    roundSlab(P.far, 0, high + .4, h, .58, .2, worn(col, seed, 3));
    title(P, S.name, .1, high + .3 + h, h * .6, CARVED);
    return high + .4 + h;
  },
  * plain(P, S) {
    const { seed, col, high } = S, h = 1.2 + .4 * hash(seed, 34);
    plinth(P.far, 0, 0, high + .22, .95, .6, worn(DARK, seed, 2));
    cutSlab(P.far, 0, high + .2, h, .5, .22, worn(col, seed, 3));
    title(P, S.name, .11, high + .12 + h, h * .62, CARVED);
    return high + .2 + h;
  },
  * rough(P, S) {
    const { seed, col, name, high } = S, h = 1.3 + .9 * hash(seed, 35), t = .4;
    roughSlab(P.far, 0, -.4, h + high + .4, .95 + .5 * hash(seed, 36), t, worn(mix(col, DARK, .25), seed, 3), i => hash(seed, i, 37));
    yield;
    P.far.rock(-.6, P.at.ground(-.6, .1) - .08, .1, .3, .24, .26, worn(DARK, seed, 6), { seed: seed % 991, sides: 6, rows: 2 });
    title(P, name, t / 2, high + h * .84, h * .55, CARVED);
    return high + h;
  },
  * pillar(P, S) {
    const { seed, high } = S;
    P.far.box(0, -.4, 0, 1, high + .5, .9, worn(DARK, seed, 1));
    P.far.box(0, high + .1, 0, .56, 1.95, .4, worn(mix(GRANITE, [.5, .42, .34], .5), seed, 2), { taper: .93 });
    for (let c = 0; c < 6; c++) P.near.box(-.2 + c * .08, high + .5, .199, .02, 1.3, .012, [.33, .3, .26]); // columns of worn letters
    return high + 2.05;
  },
  * iron(P, S) {
    const { seed, high, name } = S, rust = [.3, .2, .16], h = 1.15 + .3 * hash(seed, 38);
    plinth(P.far, 0, 0, high + .22, .8, .5, worn(DARK, seed, 1));
    P.far.box(0, high + .2, 0, .46, h, .07, rust);
    title(P, name, .036, high + .1 + h, h * .6, [.6, .5, .42]);
    return stoneRoof(P.far, high + .2 + h, .72, .26, .24, tint(rust, 1.15));
  },
  * seat(P, S) {
    const { seed, high, col } = S;
    P.far.box(0, -.4, 0, 1.6, high + .5, 1.15, worn(DARK, seed, 1));
    P.far.box(0, high + .1, 0, 1.25, .5, .85, worn(col, seed, 2), { taper: .92 });
    P.far.box(0, high + .6, 0, .7, .012, .22, [.16, .15, .14]);
    return high + .6;
  },
  * memorial(P, S) { // four pale plates in a wall of field stones
    const { seed, high } = S, w = 4, top = high + 2;
    P.far.box(0, -.4, 0, w, top + .4, .9, worn(DARK, seed, 1), { top: tint(DARK, 1.2) });
    courses(P.near, 0, top, w, .46, 7, .5, GRANITE, seed);
    yield;
    for (const i of [-1.5, -.5, .5, 1.5]) P.far.box(i * .85, high + .65, .46, .66, .95, .08, PALE);
    return top;
  },
  * row(P, S) {
    const { far, out, at } = P, { seed, name, n } = S, many = rowOf(name, seed, n), gap = min(.95, 4.4 / many);
    for (let i = 0; i < many; i++) {
      const x = (i - (many - 1) / 2) * gap, z = .1 * (hash(seed, i, 39) - .5), g = max(at.ground(x - .3, 0), at.ground(x + .3, 0)), h = 1 + .7 * hash(seed, i, 40), col = worn(hash(seed, i, 41) < .2 ? BASALT : GRANITE, seed, i);
      const [wx, wz] = at.at(x, z), lean = (hash(seed, i, 42) - .5) * .2;
      far.at(wx, at.y, wz, at.yaw + lean);
      far.box(0, min(0, g) - .4, 0, .66, g + .58 - min(0, g), .46, worn(DARK, seed, i));
      roundOrRoof(far, hash(seed, i, 43), g + .16, h, col);
      out.solid(wx, wz, .3, at.y + g + h);
      if (i % 2) yield;
    }
    far.at(at.x, at.y, at.z, at.yaw);
    return 0;
  },
  * shelter(P, S) {
    const { seed, col, name } = S, roof = { form: hash(seed, 44) < .5 ? 'half' : 'gable', over: .6 };
    const B = yield* hall(P, { w: 2.1, d: 1.9, terrace: .2, high: 2.5, wood: RED, thick: .2, closed: true, seed, roof, fill: side => side === 2 && hash(seed, 45) < .4 ? 'wall' : 'grille' });
    plinth(P.far, 0, B.stage, B.stage + .3, .95, .6, worn(DARK, seed, 2));
    if (hash(seed, 46) < .5) roundSlab(P.far, 0, B.stage + .28, 1.6, .62, .22, worn(col, seed, 3));
    else { P.far.box(0, B.stage + .28, 0, .6, 1.3, .2, worn(col, seed, 3)); stoneRoof(P.far, B.stage + 1.56, .95, .55, .34, worn(col, seed, 4)); }
    title(P, name, .11, B.stage + 1.6, .8, CARVED);
    return 0; // hall() has set what blocks a walker
  },
};

function roundOrRoof(S, v, y, h, col) {
  if (v < .55) return roundSlab(S, 0, y, h, .44, .16, col);
  S.box(0, y, 0, .42, h, .15, col);
  return v < .8 ? stoneRoof(S, y + h - .02, .7, .4, .26, col) : y + h;
}

// Two stones: the lower one below the ground at its foot, the upper one with the slot for the slab.
function base({ far }, { seed, col, high }, w, d) {
  far.box(0, -.4, 0, w, high + .56, d, worn(DARK, seed, 1), { top: tint(DARK, 1.12) });
  far.box(0, high + .16, 0, w * .8, .26, d * .76, worn(col, seed, 2), { taper: .92 });
}

export function* make({ far, near, out, at, seed, name = '', n }) {
  const form = formOf(name, seed), P = { far, near, out, at }, [w, d] = foot({ seed, name });
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  if (form === 'none') return;
  const corners = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => at.ground(i * w / 2, j * d / 2));
  const S = { seed, name, n, high: max(0, ...corners), col: hash(seed, 22) < .3 ? PALE : GRANITE };
  const top = yield* FORMS[form](P, S);
  if (top) out.solid(at.x, at.z, min(1, w * .4), at.y + top);
}
