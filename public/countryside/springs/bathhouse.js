// The bath house and the inns: real buildings of the map, which get a door with a canopy, a board and an upright sign that stands out from the wall.
//   Words are general ones: 온천탕, 대중탕, 가족탕. ESTIMATED: which building it is (scripts/bake-country-springs.mjs), and everything on its front.
import { hash, tint } from '../../nature/kit.js';
import { frontWall } from '../compact.js';
import { LAYER, WHITE, field } from '../town/forms.js';
import { textDown } from '../village/forms.js';
import { bathMark } from './mark.js';
import { buildChimney, buildCooler, roofPlan } from './roof.js';

const GLASS = [.14, .2, .24];
const FRAME = [.56, .57, .57];
const CANOPY = [.36, .26, .2];
const CREAM = [.95, .93, .87];
const RED = [.78, .14, .12];
const COLOURS = [[.12, .32, .5], [.52, .17, .15], [.18, .4, .36]];
const OUT = .95; // metres, and half as much again on a large house, the upright sign stands out from the wall

/** Words of a house: those of its board and of its upright sign */
export function wordsOf({ role, seed }) {
  if (role === 'inn') return { board: '가족탕', upright: '가족탕' };
  return hash(seed, 21) < .5 ? { board: '대중탕', upright: '온천탕' } : { board: '온천탕', upright: '대중탕' };
}

/** A long high front has a wider door and larger signs */
const scaleOf = ({ house }, w) => (w.long > 16 && house.h > 9 ? 1.5 : 1);

/** Points on the front: u along the wall, v out of it, in world metres */
const onWall = w => (u, v) => [w.x + w.nz * u + w.nx * v, w.z - w.nx * u + w.nz * v];

function* door(site, w, env, out, words, col) {
  const { far, near } = out;
  const at = onWall(w);
  // the ground at the door may lie higher than the foot of the building
  const y = Math.max(w.base, Math.min(env.H(...at(0, 1)), w.base + site.house.h - 3.4));
  const k = scaleOf(site, w);
  const wide = Math.min(3.4 * k, w.long * .5);
  near.at(w.x, y, w.z, w.yaw);
  field(near, 0, .02, LAYER, wide, 2.35, GLASS);
  for (let i = 0; i <= 3; i++) near.box(-wide / 2 + wide * i / 3, 0, .08, .07, 2.35, .1, FRAME);
  far.at(w.x, y, w.z, w.yaw).box(0, 2.4, .75, wide + .7, .2, 1.5, CANOPY, { bottom: true });
  // cloth hangs in the door, as before every bath
  for (const e of [-1, 1]) field(near, e * wide * .24, 1.7, .16, wide * .4, .62, e < 0 ? COLOURS[0] : COLOURS[1]);
  yield;
  const top = Math.min(2.72 + 1.03 * k, site.house.h - .2 + w.base - y);
  if (top < 3.3) return;
  const long = Math.min(w.long * .8, 3.6 * k);
  far.box(0, 2.72, .1, long, top - 2.72, .18, col, { bottom: true });
  const [x, z] = at(.35 * k, .19 + LAYER);
  const size = Math.min(.62 * k, top - 2.95);
  out.text(words.board, x, z, w.nx, w.nz, long / 2 - .55 * k, y + 2.72 + (top - 2.72 - size) / 2, size, WHITE);
  near.at(w.x, y, w.z, w.yaw);
  bathMark(near, -long / 2 + .5 * k, 2.72 + (top - 2.72) / 2, .19 + LAYER, .62 * k, WHITE);
}

/** The sign that stands out from the wall, read from both directions of the road */
function upright(site, w, out, words, col) {
  const { house } = site;
  const n = words.upright.length;
  const size = Math.min(.72 * scaleOf(site, w), (house.h - 4.6) / (n + 1.5));
  if (size < .42) return;
  const wide = OUT * scaleOf(site, w);
  const u = (w.long / 2 - .5) * (hash(site.seed, 22) < .5 ? 1 : -1);
  const tall = size * 1.12 * (n + 1) + .3;
  const foot = Math.max(3.9, Math.min(house.h - tall - .2, 8));
  const at = onWall(w);
  const [x, z] = at(u, .12 + wide / 2);
  out.far.at(x, w.base, z, w.yaw).mark(0, .3).box(0, foot, 0, .22, tall, wide, CREAM, { bottom: true }).mark();
  out.near.at(x, w.base, z, w.yaw);
  for (const y of [foot + .3, foot + tall - .4]) out.near.box(0, y, -wide / 2, .1, .1, .3, FRAME, { bottom: true });
  for (const e of [-1, 1]) {
    const [nx, nz] = [w.nz * e, -w.nx * e];
    const off = .11 + LAYER;
    out.near.at(x + nx * off, w.base, z + nz * off, Math.atan2(nx, nz));
    bathMark(out.near, 0, foot + tall - .12 - size / 2, 0, size * 1.02, RED);
    textDown(out, words.upright, x + nx * off, z + nz * off, nx, nz, w.base + foot + tall - .2 - size * 1.05, size, col);
  }
}

export function* buildHouse(site, env, out) {
  const w = frontWall(site.house, env.H);
  const words = wordsOf(site);
  const col = COLOURS[site.seed % COLOURS.length];
  yield* door(site, w, env, out, words, col);
  upright(site, w, out, words, tint(col, .9));
  yield;
  if (site.role !== 'bath') return;
  const roof = roofPlan(site, w);
  const top = w.base + site.house.h;
  if (roof.chimney) buildChimney(...[out.far, out.near].map(S => S.at(roof.chimney[0], top, roof.chimney[1], w.yaw)), roof.tall, site.seed);
  yield;
  if (roof.cooler) buildCooler(...[out.far, out.near].map(S => S.at(roof.cooler[0], top, roof.cooler[1], w.yaw)));
}
