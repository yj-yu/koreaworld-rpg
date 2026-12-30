// At the way into a cemetery: the stone with its name between two clipped junipers, and the office.
//   The office is a building of the map with a plate over its door, or where there is none a small house of our own. ESTIMATED: forms, sizes, which building it is.
import { hash, tint } from '../../nature/kit.js';
import { frontWall } from '../compact.js';
import { LAYER, field } from '../town/forms.js';
import { frame } from '../hill/frame.js';

const GRANITE = [.66, .65, .61];
const GREEN = [.21, .34, .2];
const WALL = [.83, .8, .73];
const ROOF = [.3, .33, .36];
const GLASS = [.16, .22, .26];
const FRAME = [.5, .52, .53];
const PLATE = [.2, .29, .24];
const LIGHT = [.94, .94, .9];
const OFFICE = '관리사무소';

export function* buildStone(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const size = Math.min(.34, 2.5 / site.name.length);
  const half = Math.max(.75, site.name.length * size * .55 + .22);
  const low = Math.min(...[-half, half].map(u => f.ground(u, 0))) - f.ground(0, 0);
  f.put(far, 0, 0).box(0, low - .2, 0, half * 2 + .3, .5 - low, .9, tint(GRANITE, .86));
  far.box(0, .3, 0, half * 2, 1.15, .42, GRANITE, { taper: .93, top: tint(GRANITE, 1.08) });
  // the back is left as it came from the quarry
  f.put(near, 0, 0).rock(0, .3, -.2, half * .95, .75, .25, tint(GRANITE, .93), { seed: site.seed % 89, sides: 7, rows: 2, rough: .3, sunk: .05 });
  f.solid(out, 0, 0, .5, 1.5);
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  const [x, z] = f.world(0, .21 + LAYER);
  out.text(site.name, x, z, s, c, half - .12, f.ground(0, 0) + .72, size, [.07, .07, .07]);
  yield;
  for (const e of [-1, 1]) {
    const u = e * (half + .45);
    if (Math.abs(u) + .4 > site.r) continue;
    f.put(far, u, -.1).bar([0, 0, 0], [0, .4, 0], .3, .4, 6, tint(GREEN, .85)).bar([0, .4, 0], [0, 1.5 + .2 * hash(site.seed, e, 71), 0], .4, .04, 6, GREEN);
  }
}

/** A plate over the door of a building that stands there already */
function* onBuilding(site, env, out) {
  const w = frontWall(site.house, env.H);
  const top = Math.min(site.house.h - .35, 3.1);
  const wide = Math.min(2.4, w.long * .6);
  out.near.at(w.x, w.base, w.z, w.yaw).box(0, top - .42, .06, wide, .42, .12, PLATE, { bottom: true });
  out.text(OFFICE, w.x + w.nx * (.12 + LAYER), w.z + w.nz * (.12 + LAYER), w.nx, w.nz, wide / 2 - .1, w.base + top - .35, .28, LIGHT);
  yield;
}

export function* buildOffice(site, env, out) {
  if (site.house) {
    yield* onBuilding(site, env, out);
    return;
  }
  const f = frame(site, env);
  if (![[-3, 0], [0, 0], [3, 0], [0, 2.4]].every(([u, v]) => f.free(u, v, 1))) return;
  const [w, d, h] = [6.6, 4.2, 2.9];
  const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(p => f.ground(...p));
  const [low, y] = [Math.min(...corners), Math.max(...corners) + .15];
  if (y - low > 1.6) return;
  const [far, near] = [out.far, out.near].map(S => S.at(site.x, y, site.z, site.yaw));
  far.box(0, low - y - .2, 0, w + .2, .2 + y - low, d + .2, tint(GRANITE, .85));
  far.box(0, 0, 0, w, h, d, WALL);
  far.box(0, h, .25, w + .7, .22, d + 1.1, ROOF, { bottom: true });
  yield;
  const front = d / 2 + LAYER;
  field(near, -1.9, .95, front, 1.7, 1.15, GLASS);
  field(near, 2.2, .95, front, 1.3, 1.15, GLASS);
  field(near, .35, .02, front, 1, 2.1, GLASS);
  near.box(.35, 2.12, front, 1.2, .08, .1, FRAME, { bottom: true });
  near.box(.35, 0, front, .06, 2.1, .06, FRAME);
  near.box(-1.9, .85, front, 1.9, .08, .14, FRAME, { bottom: true });
  near.box(.35, low - y - .1, d / 2 + .5, 1.7, .05 + y - low, .8, tint(GRANITE, .95));
  near.box(-1.9, 2.3, d / 2 + .05, 1.9, .4, .08, PLATE, { bottom: true });
  const at = (u, v) => f.world(u, v);
  const [x, z] = at(-1.9, d / 2 + .09 + LAYER);
  out.text(OFFICE, x, z, Math.sin(site.yaw), Math.cos(site.yaw), .85, y + 2.36, .27, LIGHT);
  // a tap and pails for the visitors, who wash the stones
  near.box(2.9, 0, d / 2 + .7, .5, .5, .4, tint(GRANITE, 1.02)).bar([2.9, .5, d / 2 + .6], [2.9, .95, d / 2 + .6], .03, .03, 4, FRAME, 1);
  for (let i = 0; i < 3; i++) near.bar([2.2 - i * .02, i * .12, d / 2 + .75], [2.2 - i * .02, .26 + i * .12, d / 2 + .75], .12, .15, 6, [.3, .45, .6]);
  for (const u of [-2.4, 0, 2.4]) for (const v of [-1.2, 1.2]) f.solid(out, u, v, 1.25, h);
}
