// A theme garden: a planted bed with its edge, set out as themes.js says, the sign with its name and small plates with the names of the plants.
// Everything stands on the ground below it, so a bed follows a slope; ponds and courts need level ground and are left out where there is none.
// ESTIMATED: size, outline and the number of plants. A real theme garden is much larger; this is one bed of it.
import { hash, tint } from '../../nature/kit.js';
import { stand } from '../../retreats/stand.js';
import { DARKWOOD, PAPER, PLANK, STEEL, STONE } from '../../retreats/wood.js';
import { BED } from '../places.js';
import { looksOf } from './bloom.js';
import { SOIL, clipped, culm, grass, herb, mound, shrub, tree } from './forms.js';
import { court, jars, parterre, pergola, pond, benches } from './features.js';
import { PLANTS } from './species.js';
import { THEMES } from './themes.js';

const { abs, cos, max, PI, sin } = Math;
const TURN = PI * 2;
const [HU, HV] = BED;
const MULCH = [.3, .22, .16];
const LEVEL = { pond: .7, court: .8 };

/** Ground of the bed: an ellipse of soil that lies on the ground, with a row of stones round it */
function* soil(h, colour) {
  const n = 18;
  const at = (i, k) => { const a = i / n * TURN; const [u, v] = [cos(a) * HU * k, sin(a) * HV * k]; return [u, h.ground(u, v) + .05, v]; };
  h.far.mark(1);
  for (let i = 0; i < n; i++) {
    h.far.tri([0, h.ground(0, 0) + .1, 0], at(i + 1, .55), at(i, .55), colour);
    h.far.quad(at(i, .55), at(i + 1, .55), at(i + 1, 1), at(i, 1), tint(colour, .96 + .08 * hash(h.seed, i, 71)));
  }
  h.far.mark();
  yield;
  for (let i = 0; i < 2 * n; i++) {
    const [u, y, v] = at(i / 2, 1.02);
    h.near.box(u, y - .12, v, .5, .2, .22, tint(STONE, .85 + .3 * hash(h.seed, i, 72)), { yaw: -i / 2 / n * TURN + PI / 2, taper: .85 });
  }
}

/** Places in the ellipse, `gap` apart, in staggered rows. edge: how far it is filled */
export function* spots(gap, seed, edge = .9) {
  const rows = Math.floor(HV * 2 / (gap * .87));
  for (let j = 0; j <= rows; j++) {
    const v = -HV + (j + .5) * gap * .87;
    const n = Math.ceil(HU / gap);
    for (let i = -n; i <= n; i++) {
      const u = (i + (j & 1) / 2) * gap + (hash(seed + i, j, 73) - .5) * gap * .25;
      if ((u / HU) ** 2 + (v / HV) ** 2 <= edge * edge) yield { u, v, row: j, i };
    }
  }
}

/** Draws one plant of any form that stands alone */
function plant(h, out, id, look, u, v, seed, more) {
  const p = PLANTS[id];
  const y = h.ground(u, v);
  if (p.form === 'crown' || p.form === 'birch') {
    const [x, z] = h.point(u, v);
    const high = p.high * (.8 + .4 * hash(seed, 7, 60));
    out.crown(p.pool, x, h.y + y - .15, z, high, p.wide, seed % 6);
    if (p.form === 'birch') h.far.bar([u, y - .1, v], [u, y + high * .5, v], .1, .07, 6, [.86, .85, .82]);
    h.solid(u, v, .2, y + 3);
    return;
  }
  const [S, N] = [h.far, h.near];
  switch (p.form) {
    case 'tree': tree(S, N, u, y, v, p, look, seed, more); h.solid(u, v, .15, y + 2); break;
    case 'shrub': case 'hedge': shrub(S, N, u, y, v, p, look, seed); break;
    case 'clipped': clipped(S, u, y, v, p, seed); break;
    case 'grass': grass(S, N, u, y, v, p, look, seed); break;
    case 'moss': S.rock(u, y, v, .55, .16, .42, p.leaf, { seed, rough: .2, sunk: .4, sides: 6, rows: 1, smooth: true }); break;
    default: herb(S, N, u, y, v, p, look, seed);
  }
}
const seedOf = (h, i) => abs(h.seed * 7 + i * 131) % 99991;

/** Bands of herbs: as many bands as kinds, each plant with its neighbours of the same colour */
function* rows(h, out, plants, looks) {
  let i = 0;
  for (const { u, v } of spots(.92, h.seed)) {
    const k = Math.min(plants.length - 1, Math.floor((u / HU + 1) / 2 * plants.length));
    const drift = Math.floor((v / HV + 1) * 2) + k * 10; // colours in drifts, not mixed like confetti
    plant(h, out, plants[k], looks[k], u, v, drift * 977 + h.seed % 89);
    if (++i % 12 === 0) yield;
  }
}

function* few(h, out, plants, looks, gap, more) {
  let i = 0;
  for (const { u, v } of spots(gap, h.seed, .8)) {
    const k = i % plants.length;
    plant(h, out, plants[k], looks[k], u, v, seedOf(h, i++), more);
    yield;
  }
}

function* rocks(h, out, plants, looks) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 9) * .8;
    const [u, v] = [cos(a) * r * HU, sin(a) * r * HV];
    const size = .5 + .7 * hash(h.seed, i, 75);
    h.far.rock(u, h.ground(u, v), v, size, size * .8, size * .85, tint(STONE, .8 + .3 * hash(h.seed, i, 76)), { seed: h.seed % 997 + i, rough: .35, sides: 6, rows: 2 });
    h.solid(u, v, size * .8, h.ground(u, v) + size);
  }
  yield;
  let i = 0;
  for (const { u, v } of spots(1.15, h.seed)) {
    const k = i % plants.length;
    plant(h, out, plants[k], looks[k], u, v, seedOf(h, i));
    if (++i % 12 === 0) yield;
  }
}

/** Roses in beds on both sides of an arch that they climb */
function* arch(h, out, [id], [look], { winter }) {
  const p = PLANTS[id];
  const hoop = (v, S) => {
    let last = null;
    for (let i = 0; i <= 8; i++) {
      const a = i / 8 * PI;
      const point = [cos(a) * 1.3, h.ground(0, v) + (i === 0 || i === 8 ? -.2 : 1.3 + sin(a) * 1.2), v];
      if (last) S.bar(last, point, .035, .035, 3, [.86, .86, .84]);
      last = point;
    }
  };
  for (const v of [-2, 0, 2]) hoop(v, h.far);
  yield;
  for (let i = 0; i < 12 && look.leaf !== 'bare'; i++) { // the climbers follow the hoops
    const a = (.06 + .88 * (i % 6) / 5) * PI;
    const v = (i < 6 ? -1 : 1) * (.7 + .3 * (i % 2));
    shrub(h.far, h.near, cos(a) * 1.32, h.ground(0, v) + .95 + sin(a) * 1.35, v, { ...p, high: .75 }, look, seedOf(h, i));
  }
  for (const e of [-1, 1]) for (const v of [-1.4, 0, 1.4]) h.solid(e * 1.35, v, .5, h.ground(e * 1.3, v) + 2);
  yield;
  let i = 0;
  for (const { u, v } of spots(1.5, h.seed)) {
    if (abs(u) < 2.1) continue;
    const y = h.ground(u, v);
    const cut = look.leaf === 'bare'; // pruned to the knee
    shrub(cut ? h.near : h.far, h.near, u, y, v, { ...p, high: cut ? .5 : p.high }, look, seedOf(h, i++));
    if (winter) mound(h.far, u, y, v, .3);
    if (i % 6 === 0) yield;
  }
}

function* hedges(h, out, plants, looks) {
  for (const [k, id] of plants.entries()) {
    const p = PLANTS[id];
    for (let j = 0; j < 2; j++) {
      const v = (k * 2 + j - 1.5) * 2;
      const half = HU * Math.sqrt(1 - (v / HV) ** 2) * .85;
      const n = Math.ceil(half);
      for (let i = 0; i < n; i++) {
        const u = -half + (i + .5) * 2 * half / n;
        h.far.box(u, h.ground(u, v) - .1, v, 2 * half / n + .02, p.high + .1, .6, tint(p.leaf, .94 + .1 * hash(h.seed, i, 77)), { taper: 1 });
        if (looks[k].fruit) h.near.box(u, h.ground(u, v) + p.high * .7, v, 2 * half / n * .7, .04, .63, p.fruit[0]);
        h.solid(u, v, .4, h.ground(u, v) + p.high);
      }
      yield;
    }
  }
}

function* grove(h, out, [id]) {
  let i = 0;
  for (const { u, v } of spots(1.35, h.seed)) {
    culm(h.far, u, h.ground(u, v), v, PLANTS[id], seedOf(h, i));
    if (++i % 6 === 0) yield;
  }
}

const LAY = {
  rows, rocks, arch, hedges, grove, pond, court, parterre, pergola, jars, benches,
  group: (h, out, p, l) => few(h, out, p, l, 1.75),
  trees: (h, out, p, l, more) => few(h, out, p, l, PLANTS[p[0]].form === 'tree' ? 3.5 : 4.4, { wrap: more.winter }),
  topiary: (h, out, p, l) => few(h, out, p, l, 2.5),
};

/** The sign with the name of the garden, and a plate for every kind of plant */
function signs(h, out, name, plants) {
  const v = HV + 1.1;
  const y = h.ground(0, v);
  const w = max(1.3, name.length * .2 + .3);
  for (const e of [-1, 1]) h.far.box(e * (w / 2 - .1), y - .3, v, .09, 1.3, .09, DARKWOOD);
  h.far.box(0, y + .62, v + .02, w, .5, .06, DARKWOOD, { bottom: true });
  h.text(name, 0, v + .055, w * .44, y + .76, .2, PAPER);
  h.solid(0, v, w / 2 * .8, y + 1.1);
  plants.forEach((id, i) => {
    const u = (i - (plants.length - 1) / 2) * 2.2;
    const f = HV * Math.sqrt(max(.1, 1 - (u / HU) ** 2)) + .25;
    const g = h.ground(u, f);
    h.near.box(u, g - .15, f, .03, .5, .03, STEEL);
    h.near.box(u, g + .3, f + .02, .46, .2, .02, [.93, .93, .88], { bottom: true });
    const [x, z] = h.point(u, f + .034);
    out.text(PLANTS[id].ko, x, z, sin(h.yaw), cos(h.yaw), .2, h.y + g + .35, .09, [.12, .2, .13], 'near');
  });
}

/** state: the word of bloom.js, with ' w' while straw is on */
export function* bed(piece, env, out, { state }) {
  const name = piece.place.themes[piece.n];
  const { lay, plants } = THEMES[name];
  const h = stand(env, out, piece, { half: [HU, HV], fall: LEVEL[lay] || 3.4, move: false });
  if (!h) return;
  const [word, ...marks] = state.split(' ');
  const more = { winter: marks.includes('w'), ice: marks.includes('i') };
  if (!LEVEL[lay]) yield* soil(h, more.winter ? MULCH : SOIL);
  yield* LAY[lay](h, out, plants, looksOf(word), more);
  signs(h, out, name, plants);
  bench(h);
}

/** A bench to look at it from, behind the bed */
function bench(h) {
  const v = -HV - .9;
  const y = h.ground(0, v);
  h.far.box(0, y + .4, v, 1.6, .06, .4, PLANK, { bottom: true });
  for (const e of [-1, 1]) h.near.box(e * .6, y - .2, v, .1, .6, .34, DARKWOOD);
}
