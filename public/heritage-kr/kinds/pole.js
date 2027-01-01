// Bird poles (sotdae): a duck of wood on a tall pole that watches over a village, alone or in a small company of different heights, or a pole of
// granite with a stone duck, wound with the straw rope of the last village rite; and the stone mast that stands for the mast of a village
// thought of as a boat: joined eight sided shafts with iron bands between two low posts. All sizes are estimates after common examples.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, turned, worn } from '../stone.js';
import { ball, limb, pen } from '../parts/skin.js';
import { boulder } from '../parts/crag.js';
const WOOD = [.45, .37, .29], STRAW = [.72, .61, .38], IRON = [.25, .22, .2];

export const way = true;
export const foot = () => [2, 1.4];

/** form: 'wood', 'stone' or 'mast'. */
export function plan(name = '', seed = 1) {
  const form = /돛대/.test(name) ? 'mast' : /(돌|석|당산)/.test(name) ? 'stone' : 'wood';
  return { form, count: form === 'wood' ? 1 + (hash(seed, 1, 260) * 3 | 0) : 1, height: { wood: 4 + 2 * hash(seed, 2, 260), stone: 3 + .8 * hash(seed, 2, 260), mast: 7 }[form] };
}

/** Duck looking along +z, its breast over the origin, about k metres long. */
function duck(P, col) {
  ball(P, [0, .17, -.05], [.15, .14, .36], 7, 4, col);
  limb(P, [[0, .2, .18], [0, .36, .29], [0, .45, .31]], [.085, .055, .05], 6, col);
  ball(P, [0, .5, .35], [.075, .07, .1], 6, 4, col);
  limb(P, [[0, .49, .42], [0, .47, .58]], [[.045, .02], [.03, .01]], 4, tint(col, .8), { smooth: false });
  limb(P, [[0, .2, -.3], [0, .28, -.55]], [[.09, .04], [.05, .015]], 4, tint(col, .9), { smooth: false });
}

function rope(S, x, z, y, r, turns) {
  const pts = Array.from({ length: turns * 6 + 1 }, (_, i) => { const a = i / 6 * 2 * Math.PI; return [x + Math.sin(a) * r, y + i * .012, z + Math.cos(a) * r]; });
  limb(S, pts, pts.map(() => .02), 3, STRAW, { smooth: false });
  for (const a of [.4, 1.7, 3.9]) limb(S, [[x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(a) * r * 1.3, y - .25, z + Math.cos(a) * r * 1.3]], [.018, .006], 3, STRAW, { smooth: false });
}

function wooden({ far, near, at, seed }, p) {
  for (let i = 0; i < p.count; i++) {
    const x = (i - (p.count - 1) / 2) * .62, z = .3 * (hash(seed, i, 261) - .5), g = at.ground(x, z), h = p.height * (1 - .17 * ((i + (seed & 1)) % 3)), sway = .16 * (hash(seed, i, 262) - .5);
    const top = [x + sway, g + h, z], mid = [x + sway * .1, g + h * .5, z + .03], col = worn(WOOD, seed, i);
    limb(far, [[x, g - .5, z], mid, top], [.075, .06, .042], 6, col);
    limb(far, [[top[0], top[1] - .02, z - .3], [top[0], top[1] + .02, z + .3]], [.025, .022], 4, tint(col, .9));
    duck(pen(far, { x: top[0], y: top[1] - .03, z: top[2], k: .75, yaw: .5 * (hash(seed, i, 263) - .5) }), tint(col, 1.08));
  }
  for (let i = 0; i < 5; i++) boulder(near, at, (i - 2) * .36, .22 * (i % 2 ? 1 : -1), .2, .16 + .1 * hash(seed, i, 264), .17, DARK, seed + i, { n: 6 });
  return p.height;
}

function granite({ far, near, at, seed }, p) {
  const g = at.ground(0, 0), y = g + p.height;
  limb(far, [[0, g - .5, 0], [0, g + p.height * .5, .02], [.04, y, 0]], [[.2, .18], [.17, .155], [.125, .12]], 8, worn(GRANITE, seed, 1), { smooth: false });
  duck(pen(far, { x: .04, y: y - .06, k: .85 }), worn(GRANITE, seed, 2));
  rope(near, 0, 0, g + .9, .19, 5);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; boulder(near, at, Math.sin(a) * .45, Math.cos(a) * .4, .22, .2, .18, DARK, seed + i, { n: 6 }); }
  return p.height;
}

function mast({ far, near, at, seed }, p) {
  const g = at.ground(0, 0), joints = 5, r = v => .24 - .11 * v;
  for (const e of [-1, 1]) far.box(e * .44, Math.min(g, at.ground(e * .5, 0)) - .4, 0, .3, 1.7, .36, worn(GRANITE, seed, 3 + e), { taper: .86 });
  for (let i = 0; i < joints; i++) {
    const a = i / joints, b = (i + 1) / joints, y0 = i ? g + a * p.height : g - .5, y1 = g + b * p.height;
    turned(far, [[r(a), y0], [r(b) + .008, y1]], 8, worn(GRANITE, seed, 6 + i), { flat: true });
    turned(near, [[r(b), y1 - .07], [r(b) + .03, y1 - .06], [r(b) + .03, y1 + .04], [r(b), y1 + .05]], 8, IRON, { flat: true });
  }
  turned(far, [[.13, g + p.height], [.26, g + p.height + .06], [.24, g + p.height + .16], [.08, g + p.height + .3], [0, g + p.height + .42]], 8, worn(GRANITE, seed, 12), { flat: true });
  return p.height;
}

export function* make(o) {
  const { far, near, at, out, seed, name } = o, p = plan(name, seed);
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const h = { wood: wooden, stone: granite, mast }[p.form](o, p);
  yield;
  out.solid(at.x, at.z, p.form === 'mast' ? .65 : .3 * p.count, at.y + h);
}
