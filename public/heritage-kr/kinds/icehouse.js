// Stone ice stores (seokbinggo) of the 18th century: a vaulted stone cellar under a long turf mound, a stone front with a low door on the
// side of the stream, and air shafts with stone caps along the ridge.
// Known by name: at Cheongdo the turf and most of the roof are gone and the stone ribs stand free in the open cellar; a name that ends in
// "site" (Ungcheon binggo-ji) is a walled hollow without a roof. Sizes are estimates, a little under the real length of 12 to 15 m so that
// they fit an open spot; the cellar of the open ones is raised above ground because the terrain cannot be cut.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, courses, worn } from '../stone.js';
import { face, rubble, run } from '../parts/masonry.js';
import { bank, grass, mound } from '../parts/mound.js';
const { PI, cos, max, min, sin } = Math;

const SOOT = [.1, .1, .095];

/** 'mound' as built, 'ribs' with its arches bare, 'pit' where only the walls of the hollow are left. */
export const plan = (name = '') => /청도/.test(name) ? 'ribs' : /빙고지|터$/.test(name) ? 'pit' : 'mound';

export const foot = () => [6.6, 10.6];

export function* make({ far, near, out, at, env, seed, name }) {
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const form = plan(name), col = tint(GRANITE, .92 + .1 * hash(seed, 71));
  if (form === 'mound') yield* store(far, near, out, at, env, seed, col);
  else yield* hollow(far, near, out, at, env, seed, col, form === 'ribs');
}

const FRONT = 3.9, HALF = 3.05, BACK = 5.2, MIDDLE = -.1;

function* store(far, near, out, at, env, seed, col) {
  const h = 2.65 + .35 * hash(seed, 72), full = .5, reach = FRONT - .35 - MIDDLE;
  // plan: an oval cut straight where the stone front stands
  const edge = a => { const oval = (Math.abs(sin(a)) ** 3 + Math.abs(cos(a)) ** 3) ** (-1 / 3); return cos(a) > 0 ? min(oval, reach / (BACK * cos(a))) : oval; };
  mound(far, at, { cz: MIDDLE, rx: HALF, rz: BACK, h, full, sides: 24, rings: 6, plan: edge, col: grass(env, seed) });
  yield;
  gable(far, near, at, seed, col);
  yield;
  const crest = z => { const t = Math.abs(z - MIDDLE) / (z > MIDDLE ? reach : BACK), mid = at.ground(0, MIDDLE); return mid + (at.ground(0, z) - mid) * t * t + h * (1 - t * t) ** full; };
  const n = hash(seed, 73) < .5 ? 2 : 3;
  for (let i = 0; i < n; i++) vent(far, near, crest, 1.9 - i * (n === 2 ? 3.6 : 2.4), col, seed + i);
  for (const [v, r] of [[2.2, 2.5], [0, 2.9], [-2.6, 2.5]]) { const [x, z] = at.at(0, v); out.solid(x, z, r, at.y + at.ground(0, v) + h); }
}

// Stone front: a wall with the door in it, wings stepping down to both sides, a paved step before it.
function gable(far, near, at, seed, col) {
  const y = at.ground(0, FRONT), z = FRONT - .3, tall = 2.25;
  far.box(0, y - .6, z, 2.5, tall + .6, .7, tint(col, .8));
  courses(near, y - .1, tall + .08, 2.5, FRONT + .06, 6, .55, col, seed);
  far.box(0, y + tall, z, 2.75, .16, .95, worn(col, seed, 1), { bottom: true });
  for (const e of [-1, 1]) for (const [u, w, h] of [[1.6, .8, 1.75], [2.4, .9, 1.1]]) {
    const g = at.ground(e * u, FRONT);
    far.box(e * u, g - .6, z, w, h + .6, .62, worn(col, seed, 10 + e * 3 + u));
    near.box(e * u, g + h, z, w + .06, .1, .72, tint(col, 1.06), { bottom: true });
  }
  // door: jambs, lintel and the dark passage behind them
  const face = FRONT + .1;
  far.quad([-.46, y, face], [.46, y, face], [.46, y + 1.45, face], [-.46, y + 1.45, face], SOOT);
  for (const e of [-1, 1]) far.box(e * .58, y - .3, FRONT + .02, .26, 1.75, .42, worn(col, seed, 20 + e));
  far.box(0, y + 1.42, FRONT + .02, 1.75, .3, .46, worn(col, seed, 23), { bottom: true });
  const outer = min(at.ground(-.8, FRONT + 1), at.ground(.8, FRONT + 1));
  near.box(0, min(outer, y) - .4, FRONT + .72, 1.9, max(outer, y) - min(outer, y) + .47, .95, worn(DARK, seed, 24, .2));
}

// Air shaft: a squared stone collar with openings and a cap.
function vent(far, near, crest, z, col, seed) {
  const y = crest(z);
  far.box(0, y - .35, z, .74, .53, .74, worn(col, seed, 30));
  far.box(0, y + .18, z, .5, .24, .5, SOOT);
  for (const i of [-1, 1]) for (const j of [-1, 1]) near.box(i * .24, y + .18, z + j * .24, .16, .24, .16, col);
  far.box(0, y + .42, z, .84, .17, .84, worn(col, seed, 31), { bottom: true, taper: .82 });
}

// The open cellar: a turf bank round four walls of rough stone, with an entrance in front, and over it the ribs that are left.
function* hollow(far, near, out, at, env, seed, col, ribs) {
  const a = 1.95, b = 3.9, gate = .62, h = ribs ? 1.05 : .75, lawn = grass(env, seed);
  const line = [[gate, b], [a, b], [a, b / 3], [a, -b / 3], [a, -b], [0, -b], [-a, -b], [-a, -b / 3], [-a, b / 3], [-a, b], [-gate, b]];
  const height = i => h * (ribs ? 1 : .75 + .5 * hash(seed, i, 74));
  bank(far, at, line, [[1.35, 0], [.75, .72], [.35, 1], [-.02, .97], [-.04, 0]], height, [tint(lawn, .9), lawn, lawn, tint(DARK, .8)]);
  yield;
  const inner = run(at, line.map(([u, v]) => [u - Math.sign(u) * .07, v - Math.sign(v) * .07]).reverse());
  face(near, inner, { top: s => .45 + h * (ribs ? .96 : .5 + .4 * hash(seed, Math.floor(s / 1.6), 75)), rise: .36, size: .85, col: tint(col, .9), seed, lean: () => 0, moss: .3, deep: .3 });
  yield;
  // cheeks of the entrance close the ends of the bank
  for (const e of [-1, 1]) {
    const g = min(at.ground(e * gate, b), at.ground(e * gate, b + 1.2));
    far.box(e * (gate + .06), g - .4, b + .52, .3, h + .5, 1.3, worn(col, seed, 40 + e));
  }
  if (ribs) {
    for (let i = 0; i < 4; i++) { arch(far, at, 2.7 - i * 1.8, a, h, col, seed + i); yield; }
    beams(far, at, a, h, col, seed);
  } else { rubble(near, at, 0, 0, 7, 1.3, col, seed, .3); }
  for (const [u, v] of [[a, 2.6], [a, 0], [a, -2.6], [0, -b], [-a, -2.6], [-a, 0], [-a, 2.6]]) { const [x, z] = at.at(u + Math.sign(u) * .4, v); out.solid(x, z, .8, at.y + at.ground(u, v) + h); }
}

const RISE = 1.45, DEEP = .42, THICK = .34;
const ribAt = (a, r, y, t) => [cos(t) * (a + .1 + r), y + sin(t) * (RISE + r)];

// One rib across the cellar, springing from the top of its walls: wedge shaped stones in a flat half round.
function arch(S, at, z, a, h, col, seed) {
  const n = 9, y = at.ground(0, z) + h - .12;
  for (let i = 0; i < n; i++) {
    const t = PI * i / n, u = PI * (i + 1) / n, c = worn(col, seed, 50 + i), p = (r, s, d) => { const [x, v] = ribAt(a, r, y, s); return [x, v, z + d * DEEP / 2]; };
    S.quad(p(0, u, 1), p(0, t, 1), p(THICK, t, 1), p(THICK, u, 1), c);
    S.quad(p(0, t, -1), p(0, u, -1), p(THICK, u, -1), p(THICK, t, -1), c);
    S.quad(p(THICK, t, 1), p(THICK, t, -1), p(THICK, u, -1), p(THICK, u, 1), tint(c, 1.05));
    S.quad(p(0, t, -1), p(0, t, 1), p(0, u, 1), p(0, u, -1), tint(c, .8));
  }
}

// The few roof stones that still lie from rib to rib.
function beams(S, at, a, h, col, seed) {
  for (const [i, t] of [.42, .52, .61].entries()) {
    const z = -1.8, [x, y] = ribAt(a, THICK, at.ground(0, z) + h - .12, PI * t);
    S.box(x, y - .04, z, .42, .2, 2.2, worn(col, seed, 70 + i), { bottom: true });
  }
}
