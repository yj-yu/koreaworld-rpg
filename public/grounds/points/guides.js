// Guideposts: a post with an arm for each way of the map that leaves from it. MEASURED: where the arms point, and what the plate below them says (the name in the map,
// often the places one gets to with the distance). ESTIMATED: the type of post, one for all posts of a district. The arms have no letters: the map does not tell which place lies
// on which way.
import { hash, tint } from '../../nature/kit.js';
import { lines } from '../../heritage-kr/board.js';
import { strip } from '../barriers/lay.js';
import { blockRound, footing } from '../stand.js';
import { DARK, GRANITE, STEEL, WHITE, WOOD } from '../standing/colours.js';
import { field } from '../../countryside/town/forms.js';

const CREAM = [.9, .87, .77];
const LONG = .95;  // metres of an arm
const HIGH = .2;
const STEP = .26;  // metres between two arms
const TOP = 2.28;
// post, arms, letters
const TYPES = [
  [tint(WOOD, .8), tint(WOOD, 1.02), CREAM],      // a round log and boards
  [[.31, .24, .19], [.36, .27, .2], CREAM],       // steel painted brown
  [STEEL, [.22, .37, .29], WHITE],                // aluminium with green arms
  [GRANITE, [.41, .3, .22], CREAM],               // boards on a stone post
];

/** A pointed board along +x, letters stood for by strokes */
function arm(far, near, y, colour, ink, seed) {
  const [x0, x1, x2, t] = [-.12, LONG - .13, LONG, .025];
  const P = [[x0, y], [x1, y], [x2, y + HIGH / 2], [x1, y + HIGH], [x0, y + HIGH]];
  const at = (i, z) => [P[i][0], P[i][1], z];
  far.quad(at(0, t), at(1, t), at(3, t), at(4, t), colour).tri(at(1, t), at(2, t), at(3, t), colour);
  far.quad(at(1, -t), at(0, -t), at(4, -t), at(3, -t), colour).tri(at(2, -t), at(1, -t), at(3, -t), colour);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    far.quad(at(i, -t), at(j, -t), at(j, t), at(i, t), tint(colour, i > 1 && i < 4 ? 1.15 : .75));
  }
  const words = 2 + Math.floor(hash(seed, 3) * 2);
  let x = .12;
  for (let i = 0; i < words; i++) {
    const w = .1 + .12 * hash(seed, i, 4);
    for (const e of [-1, 1]) {
      const z = e * (t + .004);
      const Q = [[x, y + .07, z], [x + w, y + .07, z], [x + w, y + .135, z], [x, y + .135, z]];
      near.quad(...(e > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), ink);
    }
    x += w + .05;
  }
}

export function* guide(site, f, out) {
  const { look, arms, name } = site;
  const [post, board, ink] = TYPES[look & 3];
  const { low, high } = footing(f, .2);
  const thick = look & 3 ? (look & 3) === 3 ? .1 : .045 : .075;
  f.put(out.far, 0, 0);
  f.put(out.near, 0, 0);
  const ground = f.ground(0, 0);
  const height = TOP + .1 + HIGH;
  out.far.bar([0, low - ground - .2, 0], [0, height, 0], thick, thick * .92, (look & 3) === 3 ? 4 : 6, post, 1);
  out.near.bar([0, low - ground - .1, 0], [0, high - ground + .1, 0], thick + .09, thick + .05, 7, look & 3 ? tint(GRANITE, .9) : DARK, 1);
  blockRound(f, out, 0, 0, .12, ground + height);
  yield;
  for (const [i, degrees] of arms.entries()) {
    for (const S of [out.far, out.near]) S.at(site.x, ground, site.z, -degrees * Math.PI / 180);
    arm(out.far, out.near, TOP - i * STEP, tint(board, .94 + .03 * (look >> 2 & 3)), ink, look * 7 + i);
  }
  yield;
  if (!name) return;
  const text = name.split(/ ?\/ ?/).slice(0, 4).flatMap(t => lines(t, 16)).slice(0, 4);
  const size = .062;
  const w = Math.min(.95, Math.max(...text.map(t => t.length)) * size * .62 + .14);
  const h = text.length * size * 1.5 + .09;
  const y = TOP - arms.length * STEP - h - .02;
  const z = thick + .03;
  for (const S of [out.far, out.near]) f.put(S, 0, 0);
  out.far.box(0, y, z, w, h, .025, board, { bottom: true });
  for (const e of [.2, .8]) strip(out.near, [-thick, y + h * e, z - .02], [thick, y + h * e, z - .02], .015, [0, 1, 0], STEEL);
  const [x, zz] = f.world(0, z + .017);
  text.forEach((t, i) => out.text(t, x, zz, Math.sin(site.yaw), Math.cos(site.yaw), Math.min(w * .47, t.length * size * .3), ground + y + h - .03 - (i + 1) * size * 1.45, size, ink, 'near'));
}

/** A low post beside a trail with a band of colour */
export function* marker(site, f, out) {
  const { high, look } = site;
  f.put(out.far, 0, 0);
  f.put(out.near, 0, 0);
  const colour = look & 1 ? tint(WOOD, .9) : GRANITE;
  out.far.box(0, -.25, 0, .14, high + .25, .14, colour, { taper: .9 });
  field(out.near, 0, high * .72, .069, .1, .16, [.24, .42, .5]);
  out.near.tri([-.03, high * .76, .073], [.03, high * .76, .073], [0, high * .86, .073], CREAM);
  f.solid(out, 0, 0, .1, high);
  yield;
}
