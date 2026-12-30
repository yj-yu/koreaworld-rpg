// Gates: two leaves, one that slides, a chain or a turning bar between posts, a narrow one for walkers. A shut one stops walkers and cars. An open one leaves its whole
// width free: its leaves stand along the way behind the posts, a sliding one stands aside before the fence.
// One that is set into a wall (NOTE.wall) is a little thicker than it and covers it, because the walls of the game go on where the map has a gate.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, DARK, RED, STEEL, WHITE, pick } from './colours.js';
import { NOTE } from './format.js';

const UP = [0, 1, 0];
const ALONG = [1, 0, 0];
const PAINT = [[.27, .37, .42], [.3, .4, .33], [.5, .52, .52], [.36, .27, .22], [.22, .24, .26]];
const FLOOR = .08; // metres under a gate

/** One leaf from its hinge along +x, on the frame that both sculptures have. thick: metres; sheet: closed steel, else a frame with bars */
function leaf(far, near, long, high, colour, { thick = .05, sheet = false } = {}) {
  if (sheet) {
    far.box(long / 2, FLOOR, 0, long - .04, high - FLOOR, thick, colour, { bottom: true });
    for (const e of [-1, 1]) {
      const z = e * (thick / 2 + .012);
      for (const h of [.12, high * .5, high - .06]) strip(near, [.04, h, z], [long - .04, h, z], .03, UP, tint(colour, .8));
      const n = Math.max(1, Math.round(long / .3));
      for (let i = 1; i < n; i++) strip(near, [long * i / n, .15, z], [long * i / n, high - .1, z], .008, ALONG, tint(colour, .85));
    }
    return;
  }
  for (const x of [.03, long - .04]) far.box(x, FLOOR, 0, .06, high - FLOOR, thick, colour, { bottom: true });
  for (const y of [FLOOR, high * .55, high - .06]) far.box(long / 2, y, 0, long - .1, .06, thick * .8, colour, { bottom: true });
  const n = Math.max(2, Math.round(long / .14));
  for (let i = 1; i < n; i++) strip(near, [long * i / n, FLOOR, 0], [long * i / n, high, 0], .011, ALONG, colour);
}

const post = (S, x, high, drop, wide, colour) => S.box(x, -drop, 0, wide, high + drop, wide, colour, { top: tint(colour, 1.1) });

export function* leaves(site, f, out) {
  const { wide, high, look, notes, deep } = site;
  const at = level(f, out, wide / 2, .3);
  const { far, near, drop } = at;
  const [open, wall] = [notes & NOTE.open, notes & NOTE.wall];
  const colour = pick(PAINT, look);
  const half = wide / 2;
  const single = wide < 2;
  const thick = wall ? deep + .1 : .05;
  const brick = !wall && look % 3 === 0;
  for (const e of [-1, 1]) {
    post(far, e * (half + .1), high + .12, drop, wall ? thick + .06 : brick ? .4 : .14, brick ? [.6, .58, .54] : tint(colour, .85));
    if (!wall) f.solid(out, e * (half + .1), 0, .14, high);
  }
  yield;
  for (const e of single ? [-1] : [-1, 1]) {
    const long = single ? wide : half;
    const turn = open ? -Math.PI / 2 : e < 0 ? 0 : Math.PI;
    const [x, z] = f.world(e * half, 0);
    for (const S of [far, near]) S.at(x, at.high, z, f.yaw + turn);
    leaf(far, near, long, high, colour, { thick, sheet: wall || look % 2 === 1 });
    if (open) blockRect(f, out, e * half, long / 2, .14, long, at.high + high);
    yield;
  }
  if (!open && !wall) blockRect(f, out, 0, 0, wide, .16, at.high + high);
}

export function* slide(site, f, out) {
  const { wide, high, look, notes } = site;
  const { far, near, high: ground, drop } = level(f, out, wide / 2, .3);
  const colour = pick([STEEL, ...PAINT], look);
  const open = notes & NOTE.open;
  for (const e of [-1, 1]) {
    post(far, e * (wide / 2 + .1), high + .1, drop, .16, tint(colour, .9));
    f.solid(out, e * (wide / 2 + .1), 0, .14, high);
  }
  near.box(0, .005, .25, wide, .025, .06, DARK); // the rail it runs on
  yield;
  const from = open ? wide / 2 + .1 : -wide / 2;
  const [x, z] = f.world(from, .25);
  const y = Math.max(ground, f.ground(from + wide / 2, .25), f.ground(from + wide, .25));
  for (const S of [far, near]) S.at(x, y, z, f.yaw);
  leaf(far, near, wide, high, colour);
  blockRect(f, out, from + wide / 2, .25, wide, .14, y + high);
}

/** A sign on a post or chain: closed to the public */
function keepOut(site, f, out, ground, y) {
  out.near.box(0, y - .16, .04, .62, .3, .012, WHITE, { bottom: true });
  const [x, z] = f.world(0, .055);
  out.text('출입금지', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .27, ground + y - .08, .15, RED, 'near');
}

export function* chain(site, f, out) {
  const { wide, high, look, notes } = site;
  const { far, near, high: ground, drop } = level(f, out, wide / 2, .2);
  const colour = look % 2 ? CONCRETE : STEEL;
  for (const e of [-1, 1]) {
    far.bar([e * wide / 2, -drop, 0], [e * wide / 2, high + .1, 0], .07, .07, 6, colour, 1);
    near.bar([e * wide / 2, high * .6, 0], [e * wide / 2, high * .6 + .12, 0], .075, .075, 6, RED);
    f.solid(out, e * wide / 2, 0, .1, high);
  }
  if (notes & NOTE.open) { // the chain hangs down one post
    strip(near, [-wide / 2 + .09, high, 0], [-wide / 2 + .12, .02, 0], .02, ALONG, DARK);
    return;
  }
  yield;
  const n = 6;
  const sag = x => high - .22 * (1 - (2 * x / wide) ** 2);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => (k / n - .5) * wide);
    strip(far, [a, sag(a), 0], [b, sag(b), 0], .025, UP, DARK);
  }
  keepOut(site, f, out, ground, sag(0));
  blockRect(f, out, 0, 0, wide, .12, ground + high);
}

/** A steel tube in red and white that turns on one post and lies on the other, as at the foot of forest roads */
export function* bar(site, f, out) {
  const { wide, high, notes } = site;
  const at = level(f, out, wide / 2, .2);
  const { far, near, drop } = at;
  const open = notes & NOTE.open;
  for (const e of [-1, 1]) {
    far.bar([e * wide / 2, -drop, 0], [e * wide / 2, high + .08, 0], .08, .08, 6, STEEL, 1);
    f.solid(out, e * wide / 2, 0, .12, high);
  }
  yield;
  const [x, z] = f.world(-wide / 2, 0);
  for (const S of [far, near]) S.at(x, at.high, z, f.yaw + (open ? -Math.PI / 2 : 0));
  const n = 6;
  for (let i = 0; i < n; i++) far.bar([wide * i / n, high, 0], [wide * (i + 1) / n, high, 0], .045, .045, 6, i % 2 ? WHITE : RED, i === n - 1 ? 1 : 0);
  strip(near, [.05, .3, 0], [wide * .4, high - .04, 0], .025, UP, STEEL);
  if (open) blockRect(f, out, -wide / 2, wide / 2, .12, wide, at.high + high);
  else {
    near.at(site.x, at.high, site.z, site.yaw);
    keepOut(site, f, out, at.high, high - .08);
    blockRect(f, out, 0, 0, wide, .12, at.high + high);
  }
}
