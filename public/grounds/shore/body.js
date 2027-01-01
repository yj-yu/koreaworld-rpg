// The mass of breakwaters and solid piers, coarse enough to be seen from far away: crown, slopes or upright walls down into the water, parapet. All places are in metres
// from the middle of the site, x to the east, z to the south, y over the sea. The slopes are handed on to armour.js, which covers them with single units close by.
//   Slope 1 in 1.5, usual for tetrapods and stones (Shore Protection Manual, chapter 7). ESTIMATED: heights, colours, sizes of the parapet.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE } from '../standing/colours.js';
import { NOTE, SLOPE, SLOPED, setback } from './format.js';

const UNDER = .6;       // metres that a slope goes on below the water
const WALL = 1;         // and a wall
const COLUMN = 7;       // metres of a slope of one shade
const UNIT = [.53, .53, .51];
const STONE = [.47, .46, .43];
const BASALT = [.27, .27, .265];
const WET = .62;        // shade of what the waves reach
const JEJU = 437900;    // metres south from where the island begins
export const PARAPET = { units: [1.1, .6], caisson: [1.5, .9] }; // height and thickness

export const stoneOf = site => (site.z > JEJU ? BASALT : STONE);
export const capOf = site => tint(CONCRETE, .9 + .02 * (site.look % 8));
export const unitOf = site => tint(UNIT, .92 + .03 * (site.look % 6));

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** A flat piece with four corners in a row, whose front looks along `out` */
export function facing(S, [a, b, c, d], out, colour) {
  if (a[0] === b[0] && a[2] === b[2] && a[1] === b[1]) {
    const [u, v] = [sub(c, a), sub(d, a)];
    const k = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2];
    return k < 0 ? S.tri(a, d, c, colour) : S.tri(a, c, d, colour);
  }
  const [u, v] = [sub(c, a), sub(d, b)];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? S.quad(d, c, b, a, colour) : S.quad(a, b, c, d, colour);
}
export const UP = [0, 1, 0];

/** The lines of a run: for each station the ends of its crown, the way to its left, and how far its slopes go out */
export function crownOf(site) {
  return site.stations.map((s, i) => {
    const w = Math.hypot(s[0] - s[2], s[1] - s[3]) || 1;
    const n = [(s[0] - s[2]) / w, 0, (s[1] - s[3]) / w];
    const [l, r] = setback(site, i);
    const y = s[4];
    return {
      left: [s[0] - site.x - n[0] * l, y, s[1] - site.z - n[2] * l], right: [s[2] - site.x + n[0] * r, y, s[3] - site.z + n[2] * r],
      n, y, run: SLOPE * (y - site.water + UNDER),
    };
  });
}

/** Way of the run at one of its ends, outwards */
function outOf(crown, end) {
  const [a, b] = end ? [crown.at(-2), crown.at(-1)] : [crown[1], crown[0]];
  const d = [b.left[0] + b.right[0] - a.left[0] - a.right[0], 0, b.left[2] + b.right[2] - a.left[2] - a.right[2]];
  const l = Math.hypot(d[0], d[2]) || 1;
  return [d[0] / l, 0, d[2] / l];
}

const down = (p, way, run, y) => [p[0] + way[0] * run, y, p[2] + way[2] * run];

/** The slopes of a run: { a, b (at the crown), c, d (below b and a), face, out, stretch (its number, or -1 round an end), draws: a random number of either end } */
export function slopesOf(site, crown = crownOf(site)) {
  const y = site.water - UNDER;
  const out = [];
  // from the numbers of the row, so that two sites agree at the station they share
  const draw = i => hash(...site.stations[i].slice(0, 2).map(v => Math.round(v * 10)), 3);
  [['left', 1], ['right', -1]].forEach(([side, e], k) => {
    if (!SLOPED.has(site.faces[k])) return;
    for (let i = 1; i < crown.length; i++) {
      const [p, q] = [crown[i - 1], crown[i]];
      const [np, nq] = [p, q].map(s => [s.n[0] * e, 0, s.n[2] * e]);
      out.push({ a: p[side], b: q[side], c: down(q[side], nq, q.run, y), d: down(p[side], np, p.run, y), face: site.faces[k], out: np, stretch: i - 1, side: k, draws: [draw(i - 1), draw(i)] });
    }
  });
  for (const end of [0, 1]) {
    if (!(site.notes & (end ? NOTE.head : NOTE.tail)) || !site.faces.some(f => SLOPED.has(f))) continue;
    const s = end ? crown.at(-1) : crown[0];
    const draws = Array(2).fill(draw(end ? crown.length - 1 : 0));
    const o = outOf(crown, end);
    const face = site.faces.includes('units') ? 'units' : 'stone';
    const toe = way => {
      const l = Math.hypot(way[0], way[2]) || 1;
      return [way[0] / l, 0, way[2] / l];
    };
    // round both corners in two steps, and straight across between them
    const corners = [['left', 1], ['right', -1]].map(([side, e]) => [s[side], [s.n[0] * e, 0, s.n[2] * e]]);
    for (const [p, n] of corners) {
      const half = toe([n[0] + o[0], 0, n[2] + o[2]]);
      const [c0, c1, c2] = [n, half, o].map(w => down(p, w, s.run, y));
      out.push({ a: p, b: p, c: c1, d: c0, face, out: half, stretch: -1, draws }, { a: p, b: p, c: c2, d: c1, face, out: half, stretch: -1, draws });
    }
    const [[p], [q]] = corners;
    out.push({ a: p, b: q, c: down(q, o, s.run, y), d: down(p, o, s.run, y), face, out: o, stretch: -1, draws });
  }
  return out;
}

const spot = (site, p, q) => hash(Math.round((p[0] + site.x) * 10), Math.round((p[2] + site.z) * 10), q);

/** A slope as a rough surface of two bands, the lower one wet */
function slope(S, site, { a, b, c, d, face, out, draws }) {
  const colour = face === 'units' ? unitOf(site) : stoneOf(site);
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2], (c[0] - d[0]) / 2, (c[2] - d[2]) / 2) / COLUMN));
  const lift = face === 'units' ? .5 : .25;
  const look = [out[0], .8, out[2]];
  const column = t => {
    const [top, toe] = [mix(a, b, t), mix(d, c, t)];
    const middle = mix(top, toe, .5);
    const k = 2 * lift * ((t && t < 1 ? spot(site, top, 3) : draws[t]) - .5);
    return [top, [middle[0], middle[1] + k, middle[2]], toe];
  };
  let from = column(0);
  for (let i = 1; i <= n; i++) {
    const to = column(i / n);
    const shade = .86 + .28 * spot(site, to[1], 4);
    facing(S, [from[0], to[0], to[1], from[1]], look, tint(colour, shade));
    facing(S, [from[1], to[1], to[2], from[2]], look, tint(colour, WET * (.9 + .25 * spot(site, to[1], 5))));
    from = to;
  }
}

/** An upright wall between two places at the top */
function wall(S, site, p, q, out, colour) {
  const y = site.water;
  const at = (o, h) => [o[0], h, o[2]];
  // the lowest metre is dark with weed
  const [i, j] = [Math.min(y + .7, p[1]), Math.min(y + .7, q[1])];
  facing(S, [p, q, at(q, j), at(p, i)], out, tint(colour, .86));
  facing(S, [at(p, i), at(q, j), at(q, y - WALL), at(p, y - WALL)], out, tint(colour, .5));
}

/** The ends of the parapet on one side of a station: outer and inner edge */
export function parapetAt(site, s, side) {
  const [high, thick] = PARAPET[site.kind];
  const e = side ? 1 : -1;
  const p = side ? s.right : s.left;
  return { outer: p, inner: [p[0] + s.n[0] * thick * e, p[1], p[2] + s.n[2] * thick * e], high };
}

function parapet(S, site, crown, side) {
  const colour = tint(capOf(site), 1.04);
  const up = (p, h) => [p[0], p[1] + h, p[2]];
  const P = crown.map(s => parapetAt(site, s, side));
  const e = side ? -1 : 1;
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]];
    const out = [crown[i].n[0] * e, 0, crown[i].n[2] * e];
    facing(S, [p.outer, q.outer, up(q.outer, q.high), up(p.outer, p.high)], out, tint(colour, .85));
    facing(S, [up(p.outer, p.high), up(q.outer, q.high), up(q.inner, q.high), up(p.inner, p.high)], UP, colour);
    facing(S, [p.inner, q.inner, up(q.inner, q.high), up(p.inner, p.high)], out.map(v => -v), tint(colour, .92));
  }
  for (const end of [0, 1]) {
    if (!(site.notes & (end ? NOTE.head : NOTE.tail))) continue;
    const p = end ? P.at(-1) : P[0];
    facing(S, [p.outer, p.inner, up(p.inner, p.high), up(p.outer, p.high)], outOf(crown, end), tint(colour, .9));
  }
}

const ROUGH = new Set(['groyne', 'detached']); // no cap: the crown is of the same stuff as the slopes

const SEEN = .06;  // metres that the crown keeps under a road or yard of the game
const DROP = .9;   // metres below the top at which the ground of the game has ended and the crown has to close the gap
const COLUMNS = 6;

/** The crown where the game has a road or a building on it: under its ground, and level with the edges where that falls away into the water */
function* under(S, site, crown, env, colour) {
  const row = s => Array.from({ length: COLUMNS + 1 }, (_, k) => {
    const p = mix(s.left, s.right, k / COLUMNS);
    const h = env.H(p[0] + site.x, p[2] + site.z);
    return [p[0], h > s.y - DROP ? Math.min(s.y, h - SEEN) : s.y, p[2]];
  });
  let from = row(crown[0]);
  for (let i = 1; i < crown.length; i++) {
    const to = row(crown[i]);
    for (let k = 0; k < COLUMNS; k++) facing(S, [from[k], to[k], to[k + 1], from[k + 1]], UP, colour);
    from = to;
    yield;
  }
}

export function* body(site, env, out) {
  const S = out.far.at(site.x, 0, site.z);
  const crown = crownOf(site);
  const cap = capOf(site);
  const rough = ROUGH.has(site.kind);
  for (const s of slopesOf(site, crown)) slope(S, site, s);
  yield;
  site.faces.forEach((face, k) => {
    if (face !== 'wall') return;
    const [side, e] = k ? ['right', -1] : ['left', 1];
    for (let i = 1; i < crown.length; i++) if (!(site.open[i - 1] & (k + 1))) wall(S, site, crown[i - 1][side], crown[i][side], [crown[i].n[0] * e, 0, crown[i].n[2] * e], cap);
  });
  if (!site.faces.some(f => SLOPED.has(f))) {
    for (const end of [0, 1]) {
      if (!(site.notes & (end ? NOTE.head : NOTE.tail))) continue;
      const s = end ? crown.at(-1) : crown[0];
      wall(S, site, s.left, s.right, outOf(crown, end), cap);
    }
  }
  if (site.notes & NOTE.bare) yield* under(S, site, crown, env, cap);
  else for (let i = 1; i < crown.length; i++) {
    const [p, q] = [crown[i - 1], crown[i]];
    const colour = rough ? tint(site.kind === 'groyne' ? stoneOf(site) : unitOf(site), .9 + .25 * spot(site, q.left, 6)) : tint(cap, .97 + .05 * spot(site, q.left, 6));
    facing(S, [p.left, q.left, q.right, p.right], UP, colour);
  }
  if (site.notes & NOTE.left) parapet(S, site, crown, 0);
  if (site.notes & NOTE.right) parapet(S, site, crown, 1);
}
