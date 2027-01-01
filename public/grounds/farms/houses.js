// The three kinds of greenhouses: single vinyl houses, houses of several spans with gutters and roof vents, and glass houses. What is seen of them from far is a body
// (skin.js); doors, fans, pipes and gutters are added near by, hoops and the crop between the walls by bays.js.
import { mix, tint } from '../../nature/kit.js';
import { face } from '../../countryside/village/forms.js';
import { climateOf, drawOf } from './climate.js';
import { CROPS } from './format.js';
import { GLASS, MULTI, SINGLE, SPAN, arch } from './standards.js';
import { SKIRT, blockHouse, coloursOf, end, roof, sides, stations, wall } from './skin.js';

const FRAME = [.66, .68, .68];
const DARK = [.12, .15, .13];
const GUTTER = [.55, .57, .57];
const PANE = [.56, .65, .68];
const SCREEN = [.78, .79, .77];
const GREEN = [.27, .4, .22];
const QUILT = [.2, .21, .22];

const NAME = Symbol('climate');
/** The climate of a house, the same for its body and its bays */
export function nowOf(site, env) {
  const key = `${Math.floor(env.day)},${Math.floor(env.hour * 2)}`;
  if (site[NAME]?.key !== key) site[NAME] = { key, ...climateOf(CROPS[site.crop], env.day, env.hour, drawOf(site)) };
  return site[NAME];
}
/** Changes when the house is to be built anew */
export const versionOf = now => `${now.open}${now.covered ? 'c' : ''}${now.shaded ? 's' : ''}${now.lit ? 'l' : ''}`;

const flat = (S, u, side, v0, v1, y0, y1, colour) => face(S, [[u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0]], colour, [side, 0, 0]);

/** A double sliding door in the end wall, one leaf open while the house is aired */
function door(near, p, side, v, high, open) {
  const u = p.u + side * .05;
  const y = p.y;
  for (const [a, b] of [[-1.05, -.97], [-.04, .04], [.97, 1.05]]) flat(near, u + side * .02, side, v + a, v + b, y - .05, y + high, FRAME);
  flat(near, u + side * .02, side, v - 1.05, v + 1.05, y + high, y + high + .08, FRAME);
  if (open) flat(near, u, side, v + .04, v + .97, y, y + high, DARK);
  else flat(near, u, side, v + .04, v + .97, y + .95, y + 1.02, FRAME);
  flat(near, u, side, v - .97, v - .04, y + .95, y + 1.02, FRAME);
}

/** A fan in the end wall over the door */
function fan(S, p, side, v, y, r) {
  const u = p.u + side * .06;
  S.bar([u, p.y + y, v], [u + side * .14, p.y + y, v], r + .06, r + .06, 8, tint(FRAME, .85), 1);
  S.bar([u + side * .14, p.y + y, v], [u + side * .16, p.y + y, v], r, r, 8, [.2, .22, .23], 1);
  for (const a of [.4, 1.97]) S.bar([u + side * .18, p.y + y + r * Math.sin(a), v + r * Math.cos(a)], [u + side * .18, p.y + y - r * Math.sin(a), v - r * Math.cos(a)], .025, .025, 3, FRAME);
}

/** A single house among hundreds in the distance: ten triangles, as high and as wide as the whole one */
function plain(far, P, { w, eaves, rise }, film, top) {
  const [a, b, y] = [w / 2, w * .3, eaves + rise * .9];
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]];
    for (const e of [-1, 1]) face(far, [[p.u, p.low - .2, e * a], [q.u, q.low - .2, e * a], [q.u, q.y + y, e * b], [p.u, p.y + y, e * b]], mix(film, top, .5), [0, .3, e]);
    face(far, [[p.u, p.y + y, -b], [q.u, q.y + y, -b], [q.u, q.y + y, b], [p.u, p.y + y, b]], top, [0, 1, 0]);
  }
  for (const [p, side] of [[P[0], -1], [P.at(-1), 1]]) face(far, [[p.u, p.low - .2, -a], [p.u, p.y + y, -b], [p.u, p.y + y, b], [p.u, p.low - .2, a]], film, [side, 0, 0]);
}

export function* tunnel(site, f, env, out) {
  const type = SINGLE[site.std];
  const { far, near } = out;
  const P = stations(f, site.long, type.w);
  if (!P) return;
  const now = nowOf(site, env);
  const { roof: top, wall: film, glow } = coloursOf(site.look, now, type.quilt);
  const L = arch(type);
  f.zero(far).mark(0, glow);
  if (site.plain) {
    plain(far, P, type, film, top);
    far.mark();
    return;
  }
  sides(far, P, type.w / 2, type.eaves, now.open, film);
  roof(far, P, L, top);
  end(far, P[0], L, -1, film);
  end(far, P.at(-1), L, 1, film);
  far.mark();
  yield;
  if (type.quilt && !now.covered && CROPS[site.crop] !== 'none') { // the quilt lies rolled up along the ridge
    for (let i = 1; i < P.length; i++) far.bar([P[i - 1].u + (i === 1 ? .3 : 0), P[i - 1].y + type.eaves + type.rise + .1, 0], [P[i].u - (i === P.length - 1 ? .3 : 0), P[i].y + type.eaves + type.rise + .1, 0], .2, .2, 5, QUILT, 2);
  }
  f.zero(near);
  const high = Math.min(2, type.eaves + type.rise - .5);
  for (const [p, side] of [[P[0], -1], [P.at(-1), 1]]) {
    door(near, p, side, 0, high, now.open > .3 && side === (site.look & 4 ? 1 : -1));
    for (const e of [-1, 1]) flat(near, p.u + side * .04, side, e * type.w * .3 - .03, e * type.w * .3 + .03, p.low, p.y + type.eaves + type.rise * .72, FRAME);
  }
  if (site.look & 8) fan(near, P.at(-1), 1, type.w * .3, type.eaves + .15, .3);
  yield;
  blockHouse(f, out, P, type.w, type.eaves + type.rise);
}

export function* multi(site, f, env, out) {
  const type = MULTI[site.std];
  const { far, near } = out;
  const wide = site.spans * SPAN;
  const P = stations(f, site.long, wide);
  if (!P) return;
  const now = nowOf(site, env);
  const { roof: top, wall: film, glow } = coloursOf(site.look, now, false);
  f.zero(far).mark(0, glow);
  sides(far, P, wide / 2, type.eaves, now.open, film);
  const L = arch({ w: SPAN, ...type }, 5);
  for (let k = 0; k < site.spans; k++) {
    const v = (k - (site.spans - 1) / 2) * SPAN;
    const M = L.map(([a, y]) => [a + v, y]);
    roof(far, P, M, top);
    if (now.vents) { // film rolled up beside the ridge
      const [a, b] = [M[2], M[3]];
      const on = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .04];
      for (let i = 1; i < P.length; i++) {
        const q = (p, t, inset) => [p.u + inset, p.y + on(t)[1], on(t)[0]];
        const [i0, i1] = [i === 1 ? 1 : 0, i === P.length - 1 ? -1 : 0];
        face(far, [q(P[i - 1], .15, i0), q(P[i], .15, i1), q(P[i], .7, i1), q(P[i - 1], .7, i0)], tint(DARK, 1.6), [0, 1, .3]);
      }
    }
    for (const [p, side] of [[P[0], -1], [P.at(-1), 1]]) end(far, p, M, side, film);
    yield;
  }
  far.mark();
  f.zero(near);
  for (let k = 0; k < site.spans; k++) {
    const v = (k - (site.spans - 1) / 2) * SPAN;
    if (k % 2 === 0) door(near, P[0], -1, v, 2.1, now.open > .3 && k === 0);
    fan(near, P.at(-1), 1, v, type.eaves - .1, .5);
    if (k) {
      const [a, b] = [P[0], P.at(-1)];
      for (let i = 1; i < P.length; i++) near.bar([P[i - 1].u, P[i - 1].y + type.eaves + .05, v - SPAN / 2], [P[i].u, P[i].y + type.eaves + .05, v - SPAN / 2], .16, .16, 4, GUTTER);
      for (const [p, side] of [[a, -1], [b, 1]]) near.bar([p.u + side * .12, p.low - .1, v - SPAN / 2], [p.u + side * .12, p.y + type.eaves, v - SPAN / 2], .06, .06, 5, GUTTER); // down pipes
    }
    yield;
  }
  blockHouse(f, out, P, wide, type.eaves + type.rise * .6);
}

/** Glass on narrow gables. Behind the panes one sees the green of the crop and, on winter nights, the screen that is drawn over it */
export function* glass(site, f, env, out) {
  const { long, wide } = site;
  const { far, near } = out;
  const P = stations(f, long, wide);
  if (!P) return;
  const now = nowOf(site, env);
  const lit = now.lit;
  const { eaves, rise } = GLASS;
  const pane = lit ? [1, .8, .47] : PANE;
  const above = now.covered ? SCREEN : pane;
  f.zero(far).mark(0, lit ? now.covered ? .3 : .55 : 0);
  const crops = [pane[0] * .7 + GREEN[0] * .3, pane[1] * .72 + GREEN[1] * .3, pane[2] * .7 + GREEN[2] * .3];
  const half = wide / 2;
  for (const e of [-1, 1]) {
    wall(far, P, e * half, null, .5, e, [.62, .62, .59]);
    wall(far, P, e * half, .5, 2.6, e, crops);
    wall(far, P, e * half, 2.6, eaves, e, pane);
  }
  const n = Math.round(wide / GLASS.span);
  const ends = [[P[0], -1], [P.at(-1), 1]];
  for (const [p, side] of ends) {
    flat(far, p.u, side, -half, half, p.low - .3, p.y + .5, [.62, .62, .59]);
    flat(far, p.u, side, -half, half, p.y + .5, p.y + 2.6, crops);
    flat(far, p.u, side, -half, half, p.y + 2.6, p.y + eaves, pane);
  }
  yield;
  for (let k = 0; k < n; k++) {
    const [a, b] = [-half + k * wide / n, -half + (k + 1) * wide / n];
    const m = (a + b) / 2;
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]];
      face(far, [[p.u, p.y + eaves, a], [q.u, q.y + eaves, a], [q.u, q.y + eaves + rise, m], [p.u, p.y + eaves + rise, m]], above, [0, 1, -.4]);
      face(far, [[p.u, p.y + eaves, b], [q.u, q.y + eaves, b], [q.u, q.y + eaves + rise, m], [p.u, p.y + eaves + rise, m]], tint(above, .93), [0, 1, .4]);
    }
    for (const [p, side] of ends) face(far, [[p.u, p.y + eaves, a], [p.u, p.y + eaves, b], [p.u, p.y + eaves + rise, m]], pane, [side, 0, 0]);
    if (k % 3 === 2) yield;
  }
  far.mark();
  f.zero(near);
  // bars between the panes, a gutter, the door for the carts
  for (const [p, side] of ends) {
    for (let k = 0; k <= n; k++) flat(near, p.u + side * .04, side, -half + k * wide / n - .05, -half + k * wide / n + .05, p.y + .5, p.y + eaves, [.85, .87, .87]);
    flat(near, p.u + side * .05, side, -half, half, p.y + eaves - .1, p.y + eaves + .06, [.85, .87, .87]);
  }
  yield;
  for (const e of [-1, 1]) {
    wall(near, P, e * (half + .05), eaves - .1, eaves + .06, e, [.85, .87, .87]);
    wall(near, P, e * (half + .05), 2.55, 2.63, e, [.85, .87, .87]);
    const m = Math.floor(long / 4);
    for (let k = 0; k <= m; k++) {
      const u = (k / m - .5) * long;
      const y = P[0].y + (P.at(-1).y - P[0].y) * k / m;
      face(near, [[u - .04, y + .5, e * (half + .06)], [u + .04, y + .5, e * (half + .06)], [u + .04, y + eaves, e * (half + .06)], [u - .04, y + eaves, e * (half + .06)]], [.85, .87, .87], [0, 0, e]);
    }
    yield;
  }
  door(near, P[0], -1, 0, 2.6, now.open > .3);
  blockHouse(f, out, P, wide, eaves + rise);
}

/** What the bays of a house need of its body */
export function bodyOf(site, f) {
  if (site.kind === 'glass') return null;
  const type = site.kind === 'tunnel' ? SINGLE[site.std] : { ...MULTI[site.std], w: SPAN };
  const wide = site.kind === 'tunnel' ? type.w : site.spans * SPAN;
  const P = stations(f, site.long, wide);
  return P && { type, wide, P };
}
export { SKIRT };
