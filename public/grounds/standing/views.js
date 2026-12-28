// Viewpoints: a deck over the slope with a railing and a telescope, a railing alone, a board that names what one sees, a pavilion.
// MEASURED: the place, the direction where the map has it. Else they look down the slope of the game. ESTIMATED: the rest. Railings 1.2 m as on stairs and terraces
// that the public uses (건축법 시행령, article 40).
import { hash, tint } from '../../nature/kit.js';
import { pavilion as village } from '../../countryside/village/pavilions.js';
import { strip } from '../barriers/lay.js';
import { blockRect, framed, level } from '../stand.js';
import { handrail } from '../masts/round.js';
import { BLUE, DARK, STEEL, WHITE, WOOD, pick } from './colours.js';
import { NOTE } from './format.js';

const REACH = 14;  // metres over which the slope is read
const FLAT = .035; // slope under which the ground tells no direction

/** The way a viewpoint looks: told by the map, down the slope, or away from its path as the bake has it */
export function lookOut(site, env) {
  if (site.notes & NOTE.told) return site.yaw;
  const [dx, dz] = [env.H(site.x - REACH, site.z) - env.H(site.x + REACH, site.z), env.H(site.x, site.z - REACH) - env.H(site.x, site.z + REACH)];
  return Math.hypot(dx, dz) / (2 * REACH) < FLAT ? site.yaw : Math.atan2(dx, dz);
}

/** A slanting picture of the hills with names, on two posts, at u, v: it is read with the view behind it */
function board(far, near, u, v, y, look) {
  const frame = pick([WOOD, DARK, STEEL], look);
  const [w, low, high] = [1.5, y + .85, y + 1.3];
  for (const e of [-1, 1]) far.bar([u + e * .6, y - .1, v], [u + e * .6, low + .15, v], .04, .04, 4, frame);
  const P = (x0, x1, s0, s1, lift) => [[u + x0, low + (high - low) * s0 + lift, v - .22 + .44 * s0], [u + x1, low + (high - low) * s0 + lift, v - .22 + .44 * s0], [u + x1, low + (high - low) * s1 + lift, v - .22 + .44 * s1], [u + x0, low + (high - low) * s1 + lift, v - .22 + .44 * s1]];
  const seen = (S, q, c) => S.quad(q[1], q[0], q[3], q[2], c);
  seen(far, P(-w / 2, w / 2, 0, 1, 0), tint(WHITE, .95));
  far.quad(...P(-w / 2, w / 2, 0, 1, -.03), frame);
  seen(near, P(-.7, .7, .42, .94, .008), [.62, .74, .82]);
  // the line of the hills
  for (let i = 0; i < 7; i++) {
    const h = .5 + .28 * hash(i, look, 21);
    seen(near, P(-.7 + i * .2, -.5 + i * .2, .42, h, .014), tint([.34, .45, .33], .85 + .3 * hash(i, look, 22)));
  }
  for (let i = 0; i < 4; i++) seen(near, P(-.62, -.62 + .5 + .6 * hash(i, look, 23), .08 + i * .08, .11 + i * .08, .008), [.4, .42, .43]);
}

/** A telescope for coins on its pedestal, looking to +z */
function telescope(far, near, u, v, y, look) {
  const colour = pick([BLUE, STEEL, [.3, .42, .36]], look);
  far.bar([u, y, v], [u, y + 1.15, v], .09, .06, 7, colour);
  far.box(u, y + 1.12, v, .22, .2, .26, tint(colour, 1.1), { bottom: true });
  for (const e of [-1, 1]) far.bar([u + e * .07, y + 1.4, v - .22], [u + e * .07, y + 1.44, v + .34], .06, .085, 7, tint(WHITE, .85), 2);
  near.box(u, y + 1.17, v - .14, .08, .1, .02, DARK, { bottom: true });
  near.bar([u, y, v], [u, y + .04, v], .2, .2, 8, DARK, 1);
}

/** Railing with bars from [u, v] to [u, v] ... */
function railing(far, near, points, y, colour) {
  handrail(far, points.map(([u, v]) => [u, y(u, v), v]), colour, { high: 1.2, half: .035 });
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .13);
    for (let k = 1; k < n; k++) {
      const [u, v] = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      strip(near, [u, y(u, v) + .08, v], [u, y(u, v) + 1.16, v], .012, [Math.SQRT1_2, 0, Math.SQRT1_2], colour);
    }
  }
}

export function* deck(site, f, out) {
  const { wide: w, deep: d, look } = site;
  const { far, near, high: ground, drop } = level(f, out, w / 2, d / 2);
  const wood = tint(WOOD, .85 + .02 * look);
  const y = .16;
  far.box(0, y - .14, 0, w, .14, d, tint(wood, .8), { top: wood, bottom: true });
  // posts down to the slope
  const n = Math.max(1, Math.round(w / 2.6));
  for (let i = 0; i <= n; i++) {
    for (const v of [-d / 2 + .15, d / 2 - .15]) {
      const u = (i / n - .5) * (w - .3);
      const low = f.ground(u, v) - ground;
      if (low < -.1) far.box(u, low - .3, v, .16, y - .14 - low + .3, .16, tint(wood, .7));
    }
  }
  yield;
  const [a, b] = [w / 2 - .06, d / 2 - .06];
  railing(far, near, [[-a, -b], [-a, b], [a, b], [a, -b]], () => y, pick([wood, STEEL, DARK], look));
  yield;
  for (let i = 1; i < d / .3; i++) near.quad([-w / 2, y + .004, -d / 2 + i * .3 + .01], [w / 2, y + .004, -d / 2 + i * .3 + .01], [w / 2, y + .004, -d / 2 + i * .3 - .01], [-w / 2, y + .004, -d / 2 + i * .3 - .01], tint(wood, .55));
  if (look % 3) telescope(far, near, w * .22, b - .55, y, look);
  board(far, near, -w * .2, b - .4, y, look);
  // a step where the ground behind is lower
  far.box(0, -drop, -d / 2 - .2, 1.4, drop + y * .5, .4, tint(wood, .75));
  for (const [u, v, l, m] of [[0, b, w, .12], [-a, 0, .12, d], [a, 0, .12, d]]) blockRect(f, out, u, v, l, m, ground + y + 1.2);
  const [x, z] = f.world(-w / 2, 0);
  out.path(x, z, ground + y, site.yaw, [[0, 0], [w, 0]], d / 2);
}

/** Railing at the edge, following the ground, with the board before it */
export function* rail(site, f, out) {
  const { wide: w, look } = site;
  f.zero(out.far);
  f.zero(out.near);
  const n = Math.ceil(w / 1.5);
  const points = Array.from({ length: n + 1 }, (_, i) => [(i / n - .5) * w, 0]);
  const colour = pick([WOOD, STEEL, [.33, .3, .27]], look);
  railing(out.far, out.near, points, (u, v) => f.ground(u, v), colour);
  yield;
  for (let i = 0; i < n; i++) {
    const u = (points[i][0] + points[i + 1][0]) / 2;
    blockRect(f, out, u, 0, w / n, .12, f.ground(u, 0) + 1.2);
  }
  board(out.far, out.near, 0, -.4, f.ground(0, -.4), look);
}

export function* sign(site, f, out) {
  board(f.zero(out.far), f.zero(out.near), 0, 0, f.ground(0, 0), site.look);
  blockRect(f, out, 0, 0, 1.4, .3, f.ground(0, 0) + 1.3);
  yield;
}

const PAVILION = { style: 'round', rail: true };

export function* build(site, env, out) {
  const own = { ...site, yaw: lookOut(site, env) };
  if (site.kind === 'pavilion') {
    yield* village(env, out, { ...PAVILION, x: site.x, z: site.z, yaw: own.yaw + Math.PI, w: site.wide, d: site.deep, r: site.wide / 2 + .5, sides: site.look % 2 ? 6 : 8 });
    return;
  }
  yield* { deck, rail, board: sign }[site.kind](own, framed(own, env), out);
}
