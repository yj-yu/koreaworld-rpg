// Rides that are seen over the trees: a drop tower, a swing ride and the ship that swings between two pairs of legs. At rest their seats are at the bottom. What moves has
//   functions of its own: in the opening hours it is drawn by public/grounds/motion/machines/{drop,swing,ship}.js.
//   ESTIMATED: sizes as those of the usual ones that stand in Korean parks, colours.
import { tint } from '../../../nature/kit.js';
import { give, moves } from '../../motion/claims.js';
import { strip } from '../../barriers/lay.js';
import { lathe } from '../../masts/round.js';
import { blockRect, blockRound, level } from '../../stand.js';
import { CONCRETE, DARK, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';
import { bulbs, deck, fence, flat, slab, tent } from './round.js';

const PANELS = 9;

// Daejeon O-World, Giant Drop. https://oworld.kr/newkfsweb/cop/bbs/selectBoardArticle2.do?bbsId=BBSMSTR_1445&nttId=197
// The park publishes 54 m, 16 seats and one minute. ESTIMATED: count the cap in the height.
// The key picks the existing tower in the baked park, whose placement and shape remain estimates.
const CAP = 1.9;
const GIANT = { mast: 54 - CAP, seats: 16, seconds: 60 };
export const towerOf = site => site.k === 'drop369532,1412957' ? GIANT : { mast: site.high, seats: 12 };

/** The ring of seats round the mast, waiting at its foot */
export function gondola(far, near, site) {
  lathe(far, [[1.55, 1.1], [2.1, 1.1], [2.1, 3], [1.55, 3]], 12, pick(PAINT, site.look)[1]);
  lathe(near, [[1.55, 3.05], [1.55, 1.05]], 12, DARK);
  for (const [x, y, z] of flat(2.45, 1.15, towerOf(site).seats, .26)) {
    near.box(x, y, z, .5, .5, .5, DARK, { yaw: -Math.atan2(z, x) });
    near.box(x * 1.02, y + .5, z * 1.02, .32, .75, .32, YELLOW, { yaw: -Math.atan2(z, x) });
  }
}

/** A square mast of lattice, the ring of seats that is let go at its top, a cap */
export function* drop(site, f, out) {
  const { look, state } = site;
  const { mast: high } = towerOf(site);
  const [body, trim] = pick(PAINT, look);
  const falls = moves(site);
  const { far, near, drop: down, high: ground } = level(f, out, 4);
  slab(far, 7.6, 7.6, down, .3);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => p.map(v => v * .85));
  for (const [x, z] of corners) far.bar([x, .3, z], [x, high, z], .16, .16, 4, body);
  const step = (high - .6) / PANELS;
  for (let j = 0; j < PANELS; j++) {
    for (let i = 0; i < 4; i++) {
      const [a, b] = (i + j) % 2 ? [corners[i], corners[(i + 1) % 4]] : [corners[(i + 1) % 4], corners[i]];
      strip(far, [a[0], .5 + step * j, a[1]], [b[0], .5 + step * (j + 1), b[1]], .07, [0, 1, 0], body);
    }
  }
  yield;
  lathe(far, [[1.6, high - .4], [1.9, high + .3], [1.3, high + 1.5], [0, high + CAP]], 10, i => (i === 1 ? trim : tint(body, .9)));
  if (falls) yield* give(site, out, { x: site.x, y: ground, z: site.z, yaw: site.yaw });
  else gondola(far, near, site);
  yield;
  far.mark(0, state === 'lit' ? .9 : 0);
  for (const [x, z] of corners) strip(far, [x * 1.14, 4, z * 1.14], [x * 1.14, high - .5, z * 1.14], .08, [z > 0 ? 1 : -1, 0, x > 0 ? -1 : 1].map(v => v * .7), tint(trim, 1.1));
  far.mark();
  bulbs(near, flat(1.95, high + .3, 10), .2, look, state);
  fence(near, 3.6, .3);
  blockRound(f, out, 0, 0, 2.6, ground + 3);
}

const CHAIRS = 16;
export const crownOf = size => ({ top: 5 + size * .35, r: size * .3 });
/** Where the chairs hang: { r, angle, i }, two rows in turn. They hang from .6 m under the crown down to HANG */
export const chairs = size => Array.from({ length: CHAIRS }, (_, i) => ({ r: (crownOf(size).r - .25) * (i % 2 ? .86 : 1), angle: i / CHAIRS * 2 * Math.PI, i }));
const SEAT = 1; // metres over the ground
/** Metres from where its chains are fixed down to a chair */
export const chainOf = size => crownOf(size).top - .6 - SEAT;

/** A chair with its chains fixed at x, y, z; yaw: which way is outwards */
export function chair(far, near, site, i, x = 0, y = 0, z = 0, yaw = 0) {
  const colour = pick(PAINT, site.look)[i % 2];
  const low = y - chainOf(site.size);
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  far.box(x, low, z, .5, .08, .5, colour, { yaw, bottom: true });
  near.box(x - .22 * s, low, z - .22 * c, .5, .6, .06, colour, { yaw }); // one looks along the way
  for (const e of [-.2, .2]) strip(near, [x + s * e, low + .5, z + c * e], [x + s * e, y, z + c * e], .012, [c, 0, -s], STEEL);
}
/** The crown, and the mast that carries it up */
export function crown(far, near, site) {
  const { top, r } = crownOf(site.size);
  const colours = pick(PAINT, site.look);
  tent(far, r, top, top + 1.5, colours, 16, .7);
  bulbs(near, flat(r + .02, top - .35, 16), .16, site.look, site.state);
}

/** Chairs on chains under a wide crown */
export function* swing(site, f, out) {
  const { size, look } = site;
  const colours = pick(PAINT, look);
  const { top } = crownOf(size);
  const turns = moves(site);
  const { far, near, drop: down, high: ground } = level(f, out, size * .35);
  deck(far, size * .4, down, .15, CONCRETE);
  lathe(far, [[1.5, .15], [1.3, 1.6], [.75, 2.2], [.75, top - .6]], 10, i => (i > 1 ? colours[1] : colours[0]));
  yield;
  if (turns) yield* give(site, out, { x: site.x, y: ground, z: site.z, yaw: site.yaw });
  else {
    crown(far, near, site);
    for (const { r, angle, i } of chairs(size)) chair(far, near, site, i, r * Math.cos(angle), top - .6, r * Math.sin(angle), -angle);
  }
  yield;
  fence(near, size * .4 - .3, .15);
  blockRound(f, out, 0, 0, 1.5, ground + 3);
}

export const HUB = 10.5; // metres to the axle
const half = 5.2;

/** All that swings on it */
export function hull(far, near, site) {
  const [body, trim] = pick(PAINT, site.look);
  for (const e of [-1, 1]) for (const s of [-1, 1]) far.bar([s * 2.6, 2.4, e * 1.2], [0, HUB, e * 1.7], .1, .1, 4, STEEL);
  // sections of the hull: x, keel, deck, half width
  const H = [[-half - .9, 3.6, 4.3, .12], [-half, 2.4, 3.6, .8], [-half * .55, 1.35, 2.75, 1.25], [0, 1.05, 2.45, 1.35], [half * .55, 1.35, 2.75, 1.25], [half, 2.4, 3.6, .8], [half + .9, 3.6, 4.3, .12]];
  for (let i = 1; i < H.length; i++) {
    const [a, b] = [H[i - 1], H[i]];
    for (const e of [-1, 1]) {
      const P = [[a[0], a[1], e * a[3] * .45], [b[0], b[1], e * b[3] * .45], [b[0], b[2], e * b[3]], [a[0], a[2], e * a[3]]];
      far.quad(...(e > 0 ? P : [...P].reverse()), body);
      const Q = [P[3], P[2], [b[0], b[2] + .35, e * b[3]], [a[0], a[2] + .35, e * a[3]]];
      far.quad(...(e > 0 ? Q : [...Q].reverse()), trim);
      far.quad(...(e > 0 ? [...Q].reverse() : Q), tint(trim, .7));
    }
    far.quad([a[0], a[1], -a[3] * .45], [b[0], b[1], -b[3] * .45], [b[0], b[1], b[3] * .45], [a[0], a[1], a[3] * .45], tint(body, .7));
    far.quad([a[0], a[2] - .2, a[3]], [b[0], b[2] - .2, b[3]], [b[0], b[2] - .2, -b[3]], [a[0], a[2] - .2, -a[3]], tint(DARK, 1.6));
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.05;
    const y = 2.3 + (x / half) ** 2 * 1.15;
    near.box(x, y, 0, .14, .75, 1.9, DARK);
    near.bar([x + (i < 0 ? .35 : -.35), y + .55, -.9], [x + (i < 0 ? .35 : -.35), y + .55, .9], .03, .03, 4, YELLOW);
  }
}

/** The ship hangs between two frames; its outline is drawn from stem to stern */
export function* ship(site, f, out) {
  const { look, state } = site;
  const swings = moves(site);
  const { far, near, drop: down, high: ground } = level(f, out, 8.5, 4);
  slab(far, 16.6, 7.6, down);
  const hub = HUB;
  for (const e of [-1, 1]) {
    for (const s of [-1, 1]) far.bar([s * 5, 0, e * 3.2], [s * .25, hub, e * 2.2], .24, .2, 5, WHITE);
    far.bar([-3.2, hub * .36, e * 2.86], [3.2, hub * .36, e * 2.86], .12, .12, 4, WHITE);
  }
  far.bar([0, hub, -2.5], [0, hub, 2.5], .32, .32, 8, DARK, 2);
  yield;
  if (swings) yield* give(site, out, { x: site.x, y: ground, z: site.z, yaw: site.yaw });
  else hull(far, near, site);
  yield;
  bulbs(near, [-1, 1].flatMap(e => [0, .2, .4, .6, .8].flatMap(t => [-1, 1].map(s => [s * (5 - 4.75 * t), hub * t + .6, e * (3.5 - t)]))), .15, look, state);
  for (const e of [-1, 1]) near.box(0, .12, e * 3.7, 16, 1, .06, WHITE, { bottom: true });
  near.box(-6.8, .12, 0, 1.8, .7, 3, STEEL);
  blockRect(f, out, 0, 0, 10, 2.6, ground + 3);
  for (const s of [-1, 1]) for (const e of [-1, 1]) blockRect(f, out, s * 5, e * 3.2, .7, .7, ground + 4);
}
