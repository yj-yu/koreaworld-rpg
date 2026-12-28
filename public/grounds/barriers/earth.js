// Clipped hedges, and walls that hold the higher side of the ground.
// ESTIMATED: hedges are of box or privet, green all year and dull in winter; the lean, joints and drains of retaining walls.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { stations, straights } from './lay.js';

const LEAF = [.22, .37, .16];
const YOUNG = [.36, .52, .2];
const DULL = [.31, .35, .2];
const TUFTS = 150; // of a piece
const CONCRETE = [[.63, .62, .59], [.57, .57, .54]];
const DARK = [.25, .25, .24];

/** 0 winter, 1 the new leaves of April and May, 2 summer, 3 autumn. day: 0 to 365 */
export const seasonOf = day => (day < 85 || day >= 330 ? 0 : day < 150 ? 1 : day < 270 ? 2 : 3);
const GREENS = [mix(LEAF, DULL, .8), mix(LEAF, YOUNG, .6), LEAF, mix(LEAF, DULL, .35)];

/** The straight part a little longer at both ends, so that no wedge stays open at a corner */
const longer = (P, by) => P.map((p, i) => ({ ...p, t: p.t + (i ? 0 : -by) + (i === P.length - 1 ? by : 0) }));

export function* hedge(site, env, { far, near }) {
  const green = tint(GREENS[seasonOf(env.day)], .92 + .01 * site.look);
  const half = site.wide / 2;
  const total = straights(site).reduce((s, q) => s + q.long, 0);
  for (const s of straights(site)) {
    const P = longer(stations(s, env, 3), half * .8);
    for (const S of [far, near]) S.at(s.x, 0, s.z, s.yaw);
    const rows = P.map(({ t, y }) => [[t, y - .1, -half], [t, y + site.high * .93, -half * .93], [t, y + site.high, -half * .7], [t, y + site.high, half * .7], [t, y + site.high * .93, half * .93], [t, y - .1, half]]);
    sheet(far, rows, (i, j) => tint(green, j === 2 ? 1.12 : .94 + .1 * hash(i, j, site.look)), { flat: true });
    for (const [row, out] of [[rows[0], -1], [rows.at(-1), 1]]) {
      const ring = out > 0 ? [...row].reverse() : row;
      for (let i = 1; i < ring.length - 1; i++) far.tri(ring[0], ring[i], ring[i + 1], tint(green, .9));
    }
    yield;
    const n = Math.floor(TUFTS * s.long / total);
    for (let i = 0; i < n; i++) {
      const h = k => hash(i, Math.round(s.x * 10), k);
      const t = s.long * h(1);
      const y = P[0].y + (P.at(-1).y - P[0].y) * t / s.long;
      const ground = env.H(s.x + s.ux * t, s.z + s.uz * t);
      near.blade(t, (Math.abs(y - ground) > .02 ? ground : y) + site.high - .05, (h(2) - .5) * site.wide * .8, .1 + .07 * h(3), .09, h(4) * 6, .05, tint(green, .9 + .5 * h(5)));
    }
    yield;
  }
}

const BESIDE = 1.5; // metres to either side at which the ground is read
const OVER = .25;   // metres a retaining wall stands over the ground it holds

/** The top of a retaining wall and the ground before it at a place: { top, foot, side } with side 1 if the lower ground lies to +z of the line */
export function held(p, s, site, env) {
  const [right, left] = [1, -1].map(e => env.H(p.x - s.uz * BESIDE * e, p.z + s.ux * BESIDE * e));
  const [low, high] = [Math.min(right, left, p.y), Math.max(right, left, p.y)];
  // where the ground of the game is smoother than the real one the wall stands over it as a parapet, by at most a metre
  const known = low + site.high;
  return { top: Math.min(high + 1, Math.max(high + OVER, known)), foot: low - .3, side: right <= left ? 1 : -1 };
}

export function* retaining(site, env, { far, near }) {
  const colour = CONCRETE[site.look % 2];
  const half = site.wide / 2;
  for (const s of straights(site)) {
    const P = longer(stations(s, env, 3), half * .5).map(p => ({ ...p, ...held(p, s, site, env) }));
    const side = P.reduce((n, p) => n + p.side, 0) >= 0 ? 1 : -1;
    for (const S of [far, near]) S.at(s.x, 0, s.z, s.yaw);
    // the face to the low side leans back a little
    const rows = P.map(({ t, top, foot }) => [[t, foot, half * side], [t, top, half * .5 * side], [t, top, -half * side], [t, foot, -half * side]]);
    sheet(far, rows, (i, j) => (j === 1 ? tint(colour, 1.1) : colour), { flat: true });
    for (const [row, out] of [[rows[0], -1], [rows.at(-1), 1]]) {
      const [a, b, c, d] = out * side > 0 ? row : [...row].reverse();
      far.quad(a, d, c, b, tint(colour, .9));
    }
    yield;
    for (const [i, p] of P.entries()) {
      if (!i) continue;
      const q = P[i - 1];
      const [t, y] = [(p.t + q.t) / 2, (p.foot + q.foot) / 2 + .3];
      const z = side * (half + .025);
      const mark = (a, b, c, d, col) => (side > 0 ? near.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], col) : near.quad([b, c, z], [a, c, z], [a, d, z], [b, d, z], col));
      mark(p.t - .012, p.t + .012, p.foot, p.top - .1, tint(colour, .7));
      if ((p.top + q.top) / 2 > y + .6) mark(t - .045, t + .045, y + .3, y + .39, DARK); // drain
    }
    yield;
  }
}
