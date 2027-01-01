// Rides for everybody near the ground: carousel, tea cups, bumper cars under a roof, the little train.
//   What turns or drives has functions of its own: in the opening hours it is drawn by public/grounds/motion/machines/{carousel,cups,parktrain}.js.
//   ESTIMATED: sizes, colours. The carousel has a wooden deck, two rows of plain horses in the usual colours and no figure of any real one.
import { tint } from '../../../nature/kit.js';
import { give, moves } from '../../motion/claims.js';
import { strip } from '../../barriers/lay.js';
import { lathe } from '../../masts/round.js';
import { blockRect, blockRound, level } from '../../stand.js';
import { sheet } from '../../../countryside/hill/frame.js';
import { CONCRETE, DARK, GLASS, LAMP, PAINT, STEEL, WHITE, WOOD, YELLOW, pick } from '../paint.js';
import { bulbs, deck, fence, flat, slab, tent } from './round.js';

const COATS = [[.78, .74, .66], [.45, .32, .23], [.62, .6, .57], [.33, .27, .24]];

/** A plain horse facing along the ring. (x, z) its place, y the height of its back */
function horse(far, near, x, y, z, coat, saddle) {
  const yaw = -Math.atan2(z, x);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const put = (u, v) => [x + c * u + s * v, z - s * u + c * v]; // v: ahead
  far.box(x, y - .42, z, .34, .42, 1, coat, { yaw, bottom: true });
  const [hx, hz] = put(0, .62);
  near.box(hx, y - .15, hz, .22, .66, .34, coat, { yaw, taper: .8 });
  for (const v of [.42, -.42]) { // legs, stretched ahead and back
    const [a, b] = put(0, v);
    const [d, e] = put(0, v * 1.5);
    strip(near, [a, y - .36, b], [d, y - .98, e], .13, [c, 0, -s], tint(coat, .9));
  }
  strip(near, put(0, -.1).flatMap((q, k) => (k ? [y + .03, q] : [q])), put(0, .2).flatMap((q, k) => (k ? [y + .03, q] : [q])), .2, [c, 0, -s], saddle);
}

const ROOF = 3.9;
const radiusOf = size => size / 2 - .8;
const colours = site => pick(PAINT, site.look);
/** The horses: { r, angle, i }, and the height of a back at an angle of the ring */
export const herd = size => [[.82, 11], [.56, 6]].flatMap(([ring, n]) => Array.from({ length: n }, (_, i) => ({ r: radiusOf(size) * ring, angle: ring + i / n * 2 * Math.PI, i })));
export const WAVES = 5;
export const backAt = angle => 1.42 + .16 * Math.sin(WAVES * angle);
export const steed = (far, near, site, i, x = 0, y = 0, z = 0) => horse(far, near, x, y, z, pick(COATS, site.look + i), colours(site)[i % 2]);

/** Drum, roof, lamps and poles of a carousel */
export function canopy(far, near, site) {
  const { size, look, state } = site;
  const r = radiusOf(size);
  const paint = colours(site);
  lathe(far, [[r * .32, .38], [r * .32, ROOF]], 8, (_, j) => (j % 2 ? paint[0] : paint[1]));
  tent(far, r + .2, ROOF, ROOF + 1.7, paint, 16);
  far.mark(0, state === 'lit' ? .8 : 0);
  lathe(far, [[r + .24, ROOF - .5], [r + .24, ROOF - .34]], 16, LAMP);
  far.mark();
  bulbs(near, flat(r + .28, ROOF - .02, 10), .13, look, state);
  for (const h of herd(size)) {
    const [x, z] = [h.r * Math.cos(h.angle), h.r * Math.sin(h.angle)];
    strip(near, [x, .3, z], [x, ROOF - .1, z], .02, [Math.cos(h.angle), 0, Math.sin(h.angle)], YELLOW);
  }
}

export function* carousel(site, f, out) {
  const { size } = site;
  const turns = moves(site);
  const { far, near, drop, high } = level(f, out, size / 2 * .8);
  deck(far, radiusOf(size), drop, .38, WOOD);
  yield;
  if (turns) yield* give(site, out, { x: site.x, y: high, z: site.z, yaw: site.yaw });
  else {
    canopy(far, near, site);
    for (const { r, angle, i } of herd(size)) {
      steed(far, near, site, i, r * Math.cos(angle), backAt(angle), r * Math.sin(angle));
      if (i % 4 === 3) yield;
    }
  }
  fence(near, size / 2 - .15, 0);
  blockRound(f, out, 0, 0, radiusOf(size), high + 1.2);
}

/** Where the cups stand on their plate: { r, angle } */
export function saucers(size) {
  const r = radiusOf(size);
  const n = Math.max(6, Math.round(r * 1.2));
  return Array.from({ length: n }, (_, i) => ({ r: r * .66, angle: .3 + i / n * 2 * Math.PI, i }));
}
/** Yaw of cup i where its plate has turned by `angle`: it turns SPINS times as fast, every second one against the others */
export const SPINS = 2;
export const spun = (i, angle) => -angle + (i % 2 ? -1 : 1) * SPINS * angle;
export function cup(far, near, site, i) {
  const c = pick(PAINT, site.look + i)[0];
  lathe(far, [[.72, .45], [1.02, 1.2]], 8, c);
  lathe(far, [[1.02, 1.2], [.95, 1.2], [.68, .5], [0, .5]], 8, tint(c, .75));
  lathe(near, [[1.25, .34], [1.25, .4], [.6, .44]], 10, WHITE);
  lathe(near, [[.3, 1.02], [.3, 1.08], [0, 1.08]], 6, STEEL);
}
/** The plate they stand on with the pot in its middle */
export function plate(far, near, site) {
  const paint = colours(site);
  const r = radiusOf(site.size);
  deck(far, r, -.1, .3, tint(paint[1], .8), 12);
  lathe(far, [[.7, .3], [.45, 1.6], [.75, 2.1], [.3, 2.7], [0, 2.8]], 7, i => paint[i % 2]);
  bulbs(near, flat(r + .02, .22, 14), .12, site.look, site.state);
}

export function* cups(site, f, out) {
  const { size } = site;
  const turns = moves(site);
  const { far, near, drop, high } = level(f, out, size / 2 * .8);
  lathe(far, [[radiusOf(size), -drop], [radiusOf(size), .1]], 12, CONCRETE);
  if (turns) yield* give(site, out, { x: site.x, y: high, z: site.z, yaw: site.yaw });
  else {
    plate(far, near, site);
    yield;
    for (const { r, angle, i } of saucers(size)) {
      const [x, z] = f.world(r * Math.cos(angle), r * Math.sin(angle));
      for (const S of [far, near]) S.at(x, high, z, f.yaw + spun(i, angle));
      cup(far, near, site, i);
      if (i % 3 === 2) yield;
    }
    for (const S of [far, near]) S.at(site.x, high, site.z, f.yaw);
  }
  fence(near, size / 2 - .15, 0);
  blockRound(f, out, 0, 0, radiusOf(size), high + .9);
}

/** A hall without walls: floor of steel plate between bumpers, cars, a net of current under the roof */
export function* bumper(site, f, out) {
  const { long, wide, look, state, seed } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high } = level(f, out, long / 2, wide / 2);
  slab(far, long, wide, drop, .3);
  far.box(0, .3, 0, long - 2, .04, wide - 2, tint(DARK, 1.5));
  for (const e of [-1, 1]) {
    far.box(0, .3, e * (wide / 2 - .9), long - 1.6, .35, .2, trim);
    far.box(e * (long / 2 - .9), .3, 0, .2, .35, wide - 1.8, trim);
    for (const s of [-1, 0, 1]) far.box(s * (long / 2 - .3), .3, e * (wide / 2 - .3), .25, 3.7, .25, STEEL);
  }
  far.box(0, 4, 0, long + .8, .7, wide + .8, body, { bottom: true, top: tint(STEEL, .8) });
  yield;
  far.mark(0, state === 'lit' ? .8 : 0);
  for (const e of [-1, 0, 1]) far.box(0, 3.93, e * wide * .3, long * .85, .05, .18, LAMP, { bottom: true });
  far.mark();
  far.box(0, 4.15, wide / 2 + .43, long * .5, .42, .06, trim);
  const n = Math.floor(long * wide / 22);
  for (let i = 0; i < n; i++) {
    // parked in a row along the side when nobody drives, scattered while the park is open
    const [u, v, yaw] = state === 'lit' ? [((i % 4 + .5) / 4 - .5) * (long - 4), ((Math.floor(i / 4) + .5) / Math.ceil(n / 4) - .5) * (wide - 4), (seed % 7 + i * 2.4)] : [((i + .5) / n - .5) * (long - 3), -wide / 2 + 2, 0];
    const c = pick(PAINT, look + i)[0];
    far.box(u, .36, v, 1.15, .5, 1.75, c, { yaw, taper: .82 });
    near.box(u, .36, v, 1.35, .22, 1.95, DARK, { yaw });
    const [a, b] = [u - .55 * Math.sin(yaw), v - .55 * Math.cos(yaw)];
    near.box(a, .8, b, .75, .45, .2, tint(c, .7), { yaw });
    strip(near, [a, .8, b], [a, 3.9, b], .015, [1, 0, 0], STEEL);
    if (i % 4 === 3) yield;
  }
  bulbs(near, [-1, 1].flatMap(e => Array.from({ length: 9 }, (_, i) => [((i + .5) / 9 - .5) * long, 4.1, e * (wide / 2 + .46)])), .14, look, state);
  near.box(long / 2 - 1.4, .3, wide / 2 - .55, 1.3, 2.1, .8, WHITE);
  near.box(long / 2 - 1.4, 1.2, wide / 2 - .12, 1, .8, .04, GLASS);
  blockRect(f, out, 0, 0, long - 1, wide - 1, high + .7);
}

/** The oval of the little train: at(share of a round) -> { u, v, a }, a: how far it has turned from +u. The station is on the straight in front */
export function oval({ long, wide }) {
  const r = wide / 2 - 1;
  const straight = long / 2 - 1 - r;
  const [arc, all] = [Math.PI * r, 4 * straight + 2 * Math.PI * r];
  const at = t => {
    let s = (t - Math.floor(t)) * all;
    if (s < 2 * straight) return { u: -straight + s, v: r, a: 0 };
    s -= 2 * straight;
    if (s < arc) return { u: straight + r * Math.sin(s / r), v: r * Math.cos(s / r), a: s / r };
    s -= arc;
    if (s < 2 * straight) return { u: straight - s, v: -r, a: Math.PI };
    s -= 2 * straight;
    return { u: -straight - r * Math.sin(s / r), v: -r * Math.cos(s / r), a: Math.PI + s / r };
  };
  return { at, all, r, straight };
}
export const COACHES = 4;       // the engine is the first
export const APART = 2.2;       // metres from one to the next
export const RIDES = .15;       // metres over the ground
/** Share of the oval at which a coach stands in the station */
export const waits = ({ straight, all }, i) => (straight + 3.4 - i * APART) / all;

/** The engine (i 0) or a coach, with its middle at the origin, looking along +x */
export function coach(far, near, site, i) {
  const [body, trim] = pick(PAINT, site.look);
  const c = i ? pick(PAINT, site.look + i)[0] : body;
  far.box(0, .1, 0, 1.9, .5, .9, c, { bottom: true });
  if (i) {
    for (const s of [-.45, .45]) near.box(s, .6, 0, .1, .4, .85, tint(c, .7));
    return;
  }
  far.bar([0, .85, 0], [.95, .85, 0], .3, .3, 8, trim, 1);
  far.box(-.55, .6, 0, .7, .9, .85, trim);
  near.bar([.7, 1.1, 0], [.7, 1.55, 0], .07, .1, 6, DARK, 1);
}

/** An oval of narrow rails on the ground with a small engine and open coaches in its station */
export function* train(site, f, out) {
  const [body] = pick(PAINT, site.look);
  const { far, near } = out;
  const drives = moves(site);
  const way = oval(site);
  const { at, r } = way;
  const n = 36;
  const P = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const across = (p, d) => [p.u + d * Math.sin(p.a), p.v + d * Math.cos(p.a)];
  const lay = (S, a, b, up, colour) => sheet(S, P.map(p => [across(p, a), across(p, b)].map(([u, v]) => [u, f.ground(u, v) + up, v])), colour);
  f.zero(far).mark(1);
  lay(far, -.6, .6, .06, tint(CONCRETE, .85));
  f.zero(near).mark();
  far.mark();
  yield;
  for (const e of [-.25, .25]) lay(near, e - .03, e + .03, .13, STEEL);
  for (let i = 0; i < 60; i++) {
    const p = at(i / 60);
    const [u, v] = [p.u, p.v];
    near.box(u, f.ground(u, v) + .05, v, .14, .06, .8, WOOD, { yaw: -p.a });
  }
  yield;
  if (drives) yield* give(site, out, { x: site.x, y: 0, z: site.z, yaw: site.yaw });
  else for (let i = 0; i < COACHES; i++) {
    const p = at(waits(way, i));
    for (const S of [far, near]) f.put(S, p.u, p.v, -p.a, RIDES);
    coach(far, near, site, i);
  }
  f.zero(far);
  f.zero(near);
  // its little station on the straight in front, and a lawn with a low fence within
  const g = f.ground(0, r + .95);
  far.box(0, g - .3, r - 1.5, 6, .55, 1.5, CONCRETE);
  for (const u of [-2.6, 2.6]) far.box(u, g + .2, r - 1.9, .14, 2.3, .14, WHITE);
  far.box(0, g + 2.5, r - 1.6, 6.4, .14, 2, body, { bottom: true });
  yield;
  for (const p of [0, 1, 2, 3].map(k => at(k / 4 + .1))) f.solid(out, p.u, p.v, .5, .4);
}
