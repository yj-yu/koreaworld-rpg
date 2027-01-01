// Walls that go up and down in level steps, as they are built: render on blocks or brick under a coping, field stones, the basalt of Jeju, concrete, panels
// against noise, and old ramparts. ESTIMATED: colours, copings, piers, joints; the kind and height as public/grounds/barriers/format.js says.
import { hash, tint } from '../../nature/kit.js';
import { levels } from './lay.js';

const DEEP = .28; // metres of a wall below the lowest ground of a stretch
const CAP = [.62, .61, .58];
const JOINT = .62; // share of the colour in a joint
const PROUD = .02; // metres a near part stands before the wall, against flicker
const RENDER = [[.72, .71, .67], [.8, .77, .69], [.66, .66, .64], [.76, .72, .66], [.7, .74, .72]];
const BLOCK = [[.62, .61, .59], [.57, .57, .55]];
const BRICK = [[.58, .3, .22], [.52, .27, .2], [.62, .36, .27], [.48, .26, .21]];
const FIELD = [[.55, .52, .46], [.6, .57, .5], [.5, .48, .44]];
const BASALT = [[.25, .25, .26], [.29, .28, .28], [.22, .22, .23]];
const ASHLAR = [[.6, .58, .52], [.55, .53, .48]];
const CONCRETE = [[.66, .65, .62], [.6, .6, .58]];
const PANEL = [[.63, .67, .66], [.45, .57, .52], [.66, .68, .7]];
const STEEL = [.5, .52, .53];

const pick = (list, look) => list[look % list.length];

/** Level lines on both faces of a stretch */
function courses(near, q, half, foot, rows, colour, thick = .012) {
  for (const y of rows) {
    for (const e of [-1, 1]) {
      const [a, b] = [-q.long / 2 * e, q.long / 2 * e];
      const z = e * (half + PROUD);
      near.quad([a, foot + y - thick, z], [b, foot + y - thick, z], [b, foot + y + thick, z], [a, foot + y + thick, z], colour);
    }
  }
}

/** Stones of uneven size on both faces. n: of a face */
function stones(near, q, { half, foot, high, size, n, colours, seed, lean = 0 }) {
  for (let i = 0; i < n; i++) {
    for (const e of [-1, 1]) {
      const h = k => hash(seed, i * 2 + (e > 0), k);
      const [w, t] = [size * (.7 + .7 * h(1)), size * (.45 + .4 * h(2))];
      const u = (h(3) - .5) * Math.max(0, q.long - w);
      const v = foot + h(4) * Math.max(0, high - t - .03);
      const z = y => e * (half - lean * (y - foot) / high + PROUD + .012 * h(5));
      const [a, b] = [u - w / 2 * e, u + w / 2 * e];
      near.quad([a, v, z(v)], [b, v + t * .1, z(v)], [b - .04 * e, v + t, z(v + t)], [a + .05 * e, v + t * .92, z(v + t)], tint(colours[i % colours.length], .8 + .5 * h(6)));
    }
  }
}

const MADE = {
  block({ look }) {
    const rendered = look % 3 > 0;
    return { colour: rendered ? pick(RENDER, look) : pick(BLOCK, look), rows: rendered ? [] : [.2, .4, .6, .8, 1, 1.2, 1.4], piers: 0 };
  },
  brick: ({ look }) => ({ colour: pick(BRICK, look), rows: [.24, .48, .72, .96, 1.2, 1.44], piers: 3 }),
  concrete: ({ look }) => ({ colour: pick(CONCRETE, look), rows: [], piers: 0, grooves: 2 }),
};

/** Metres above the ground of a stretch to its top, the same all along on level ground */
const topOf = (q, site) => q.high - q.low + site.high;

function* built(site, env, { far, near }) {
  const { colour, rows, piers, grooves } = MADE[site.name](site);
  const half = site.wide / 2;
  const all = levels(site, env);
  for (const q of all) {
    far.at(q.x, q.low, q.z, q.yaw);
    near.at(q.x, q.low, q.z, q.yaw);
    const top = topOf(q, site);
    // the ends reach a hand further where two walls meet at a corner
    far.box(0, -DEEP, 0, q.long + site.wide * .5, top - .01 + DEEP, site.wide, colour, { top: CAP });
    near.box(0, top - .08, 0, q.long + site.wide * .5 + .02, .08, site.wide + .1, CAP, { bottom: true });
    courses(near, q, half, 0, rows.filter(y => y < top - .12), tint(colour, JOINT + .15));
    courses(near, q, half, 0, [.06], tint(colour, .7), .1); // damp at the foot
    const n = piers ? Math.floor(q.long / piers) : 0;
    for (let i = 0; i < Math.min(n, 12); i++) near.box((i + .5) * q.long / n - q.long / 2, -.1, 0, .34, top + .06, site.wide + .16, tint(colour, .93));
    const m = grooves ? Math.floor(q.long / grooves) : 0;
    for (let i = 1; i < m; i++) near.box(i * q.long / m - q.long / 2, 0, 0, .05, top - .1, site.wide + 2 * PROUD, tint(colour, .75));
    yield;
  }
}

const PILED = {
  stone: { colours: FIELD, size: .34, bay: 5, rough: .05, lean: .05, most: 170 },
  basalt: { colours: BASALT, size: .36, bay: 4, rough: .12, lean: .07, most: 170 },
  rampart: { colours: ASHLAR, size: .62, bay: 8, rough: .02, lean: .2, most: 170 },
  gabion: { colours: FIELD, size: .22, bay: 2, rough: 0, lean: 0, most: 170 },
};

function* piled(site, env, { far, near }) {
  const { colours, size, bay, rough, lean, most } = PILED[site.name];
  const half = site.wide / 2;
  const all = levels(site, env, bay);
  const total = all.reduce((s, q) => s + q.long, 0);
  for (const [i, q] of all.entries()) {
    const seed = Math.round(q.x * 10) ^ Math.round(q.z * 10);
    const high = topOf(q, site) + rough * (hash(seed, 1) - .5) * 2;
    const colour = tint(pick(colours, i + site.look), .92 + .16 * hash(seed, 2));
    far.at(q.x, q.low, q.z, q.yaw);
    near.at(q.x, q.low, q.z, q.yaw);
    // narrower at the top on both faces, as long there as at the foot
    const [a, b, c, y] = [q.long / 2 + .02, half, half - lean, -DEEP];
    for (const e of [-1, 1]) {
      far.quad([-a * e, y, b * e], [a * e, y, b * e], [a * e, high, c * e], [-a * e, high, c * e], colour);
      far.quad([a * e, y, b * e], [a * e, y, -b * e], [a * e, high, -c * e], [a * e, high, c * e], tint(colour, .9));
    }
    far.quad([-a, high, c], [a, high, c], [a, high, -c], [-a, high, -c], tint(colour, 1.12));
    stones(near, q, { half, foot: 0, high, size, n: Math.floor(most * q.long / total), colours, seed, lean });
    yield;
  }
}

const POSTS = 4; // metres between the steel posts of a noise barrier, the usual length of its panels

function* panels(site, env, { far, near }) {
  const colour = pick(PANEL, site.look);
  for (const q of levels(site, env, POSTS, 1.65)) {
    far.at(q.x, q.low, q.z, q.yaw);
    near.at(q.x, q.low, q.z, q.yaw);
    const top = topOf(q, site);
    const base = Math.min(.5, site.high / 4) + q.high - q.low;
    far.box(0, -DEEP, 0, q.long, base + DEEP, .34, pick(CONCRETE, site.look));
    far.box(0, base, 0, q.long, top - base, .1, colour);
    far.bar([-q.long / 2, base, 0], [-q.long / 2, top + .05, 0], .12, .12, 4, STEEL);
    courses(near, q, .05, base, Array.from({ length: Math.min(12, Math.floor((top - base) / .5)) }, (_, i) => (i + 1) * .5).filter(y => y < top - base - .05), tint(colour, .75), .015);
    yield;
  }
}

export const WALLS = { block: built, brick: built, concrete: built, stone: piled, basalt: piled, rampart: piled, gabion: piled, noise: panels };

/** The pier at an opening */
export function pier(S, [x, z], site, env) {
  const colour = { block: pick(RENDER, site.look), brick: pick(BRICK, site.look), concrete: pick(CONCRETE, site.look), stone: pick(FIELD, site.look) }[site.name];
  if (!colour || site.high < 1.1) return;
  const wide = Math.max(.42, site.wide + .1);
  S.at(x, env.H(x, z), z, 0);
  S.box(0, -DEEP, 0, wide, site.high + .22 + DEEP, wide, tint(colour, .92));
  S.box(0, site.high + .22, 0, wide + .12, .09, wide + .12, CAP, { bottom: true });
}
