// Gates of schools, kindergartens and universities. The gate of a Korean school: two pillars faced with granite or brick, the kind of school on one of them, and a wide low gate of
// steel on wheels that is pushed aside in the morning. ESTIMATED: all sizes and colours; a gate is about 1.5 m high, a pillar 2.2 m.
// A shut one leaves its last metre open: that is the way for those who use the yard after school, so nobody is ever shut in or out.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level as levelAt } from '../stand.js';
import { DARK, GRANITE, STEEL, WHITE, YELLOW, pick } from '../standing/colours.js';
import { LEVEL, PIER, PLATE } from './format.js';

const UP = [0, 1, 0];
const ALONG = [1, 0, 0];
const FACE = [GRANITE, [.55, .37, .29], tint(GRANITE, .85), [.7, .67, .6]];
const PAINT = [STEEL, [.27, .38, .47], [.3, .42, .35], [.62, .63, .62]];
const GAY = [[.83, .67, .25], [.36, .58, .42], [.35, .53, .72], [.8, .42, .35]];
export const HIGH = { gate: 1.5, pier: 2.2, wicket: 1.1 };

/** The two pillars and what one of them says */
function piers(site, f, out, at, high, wide = PIER) {
  const { far, near, drop } = at;
  const small = site.level === LEVEL.kindergarten;
  const colour = small ? pick(GAY, site.look) : pick(FACE, site.look);
  for (const e of [-1, 1]) {
    const u = e * (site.wide / 2 + PIER / 2);
    far.box(u, -drop, 0, wide, drop + high, wide, colour);
    far.box(u, high, 0, wide + .14, .12, wide + .14, tint(colour, 1.15), { bottom: true });
    near.box(u, -drop, 0, wide + .1, drop + .18, wide + .1, tint(colour, .75));
    for (let y = .62; y < high - .1; y += .52) near.box(u, y, 0, wide + .012, .014, wide + .012, tint(colour, .7), { bottom: true });
    blockRect(f, out, u, 0, wide, wide, at.high + high);
  }
  const words = PLATE[site.level];
  const u = -(site.wide / 2 + PIER / 2);
  near.box(u, high - .98, wide / 2 + .015, .54, .5, .03, small ? WHITE : DARK, { bottom: true });
  if (!words) return;
  const [x, z] = f.world(u, wide / 2 + .035);
  out.text(words, x, z, Math.sin(f.yaw), Math.cos(f.yaw), .25, at.high + high - .8, .15, small ? [.2, .3, .5] : [.86, .84, .76], 'near');
}

/** A leaf of bars from x to x + long, on both sculptures */
function leaf({ far, near }, x, z, long, high, colour, step) {
  for (const y of [.1, high - .07]) far.box(x + long / 2, y, z, long, .07, .06, colour, { bottom: true });
  for (const e of [.03, long - .03]) far.box(x + e, .1, z, .07, high - .1, .07, colour, { bottom: true });
  const n = Math.round(long / step);
  for (let i = 1; i < n; i++) strip(i % 3 ? near : far, [x + long * i / n, .12, z], [x + long * i / n, high - .05, z], .02, ALONG, colour);
  strip(far, [x, high * .55, z], [x + long, high * .55, z], .03, UP, colour);
}

export function* slide(site, f, out) {
  const { wide, side, look } = site;
  const at = levelAt(f, out, wide / 2 + PIER, .5);
  piers(site, f, out, at, HIGH.pier);
  yield;
  const colour = pick(PAINT, look >> 2);
  const e = side ? -1 : 1;
  const open = site.version === 1;
  const long = wide - (open ? .3 : HIGH.wicket);
  const z = -.6; // it runs behind the pillars
  const middle = open ? e * (wide / 2 + .5 + long / 2) : e * (wide - long) / 2;
  leaf(at, middle - long / 2, z, long, HIGH.gate, colour, .16);
  blockRect(f, out, middle, z, long, .14, at.high + HIGH.gate);
  yield;
  const { near } = at;
  for (const u of [-1, 1]) near.bar([middle + u * (long / 2 - .3), .06, z - .03], [middle + u * (long / 2 - .3), .06, z + .03], .06, .06, 6, DARK, 2);
  near.box(0, .004, z, wide, .012, .07, tint(STEEL, .7)); // the rail
  near.box(middle, HIGH.gate * .6, z + .05, .9, .24, .02, YELLOW, { bottom: true });
}

export function* leaves(site, f, out) {
  const { wide, level, look } = site;
  const small = level === LEVEL.kindergarten;
  const at = levelAt(f, out, wide / 2 + PIER, .5);
  piers(site, f, out, at, small ? 1.5 : HIGH.pier, small ? .45 : PIER);
  yield;
  const open = site.version === 1;
  const high = small ? 1.1 : HIGH.gate;
  const long = wide / 2 - .05;
  const colour = small ? pick(GAY, look + 1) : pick(PAINT, look >> 2);
  // a shut pair leaves one leaf ajar: people go in and out there
  for (const e of [-1, 1]) {
    // +z faces the street. Swing the free end inward, onto the walking barrier behind the hinge.
    const turn = open || e > 0 ? -e * Math.PI / 2 : 0;
    const [x, z] = f.world(e * wide / 2, 0);
    const S = [out.far, out.near].map(q => q.at(x, at.high, z, f.yaw + turn));
    leaf({ far: S[0], near: S[1] }, e > 0 ? -long : 0, 0, long, high, colour, .15);
    if (turn) blockRect(f, out, e * wide / 2, -long / 2, .14, long, at.high + high);
    else blockRect(f, out, e * (wide / 2 - long / 2), 0, long, .14, at.high + high);
    yield;
  }
}

/** The main gate of a university: two broad towers and low walls that lead in. No leaf, no name */
export function* portal(site, f, out) {
  const { wide, look } = site;
  const stone = pick([GRANITE, tint(GRANITE, .8), [.6, .42, .33], [.74, .73, .69]], look);
  const high = 4.2 + (look & 3) * .5;
  const slim = look & 4;
  for (const e of [-1, 1]) {
    const v = e * (wide / 2 + 2.9);
    const wing = levelAt(f, out, 1.4, .25, v);
    wing.far.box(0, -wing.drop, 0, 2.8, wing.drop + 1.1, .5, tint(stone, .92), { top: tint(stone, 1.1) });
    blockRect(f, out, v, 0, 2.8, .5, wing.high + 1.1);
    const u = e * (wide / 2 + .8);
    const { far, near, drop, high: foot } = levelAt(f, out, .7, .55, u);
    far.box(0, -drop, 0, 1.4, drop + high, 1.1, stone, { taper: slim ? .82 : 1, top: tint(stone, 1.1) });
    if (!slim) far.box(0, high, 0, 1.7, .25, 1.4, tint(stone, 1.12), { bottom: true });
    blockRect(f, out, u, 0, 1.4, 1.1, foot + high);
    yield;
    near.box(0, 0, 0, 1.6, .3, 1.3, tint(stone, .75));
    if (!slim) for (let y = .9; y < high - .4; y += .75) near.box(0, y, 0, 1.415, .02, 1.115, tint(stone, .65), { bottom: true });
    near.box(0, high * .42, .56, .8, .6, .04, tint(DARK, 1.3), { bottom: true }); // a blank plate
  }
}
