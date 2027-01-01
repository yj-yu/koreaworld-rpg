// Brick pagodas (jeontap) and pagodas of stone cut like brick (mojeon seoktap). Their mark is the roof: courses that step out from the
// wall and step back again above, with no curved eaves and no tiles.
// Known by name: Jotap-ri in Andong (grey brick over a first storey of granite blocks, a niche between two guardians, 5 storeys, about 8.6 m),
// Jangnak-dong in Jecheon (slate, 7 storeys, about 9.1 m, granite corner posts and doors), Eumnae-ri in Eumseong (granite, 5 storeys, small),
// Samji-dong in Yeongyang (two storeys left, on a rock). Those heights are from general descriptions; widths, steps and all that is said of
// the others (Daesa-dong as a stump of stacked stone, Bullyeongsa as a small brick tower) are estimates.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, slab, turned, worn } from '../stone.js';
import { ashlar, flecks, steppedRoof, wall } from '../parts/brickwork.js';
import { facePlane, groundStone, plate, prism, rect } from '../parts/polygon.js';
import { door, guardian } from '../parts/relief.js';
const { max, min, round } = Math;

const BRICK = [.5, .475, .44], SLATE = [.43, .435, .43], SOOT = [.16, .15, .14];

// w: width of the first storey, first: its height, fall: width of each storey as a share of the one below, body: height of the upper walls
// as a share of their width, course: one step of the roof, granite: 'blocks' or 'posts' round the first storey
const TYPES = {
  brick: { col: BRICK, w: 2.7, first: 1.75, fall: .85, body: .17, course: .075, granite: 'blocks' },
  slate: { col: SLATE, w: 2.55, first: 1.5, fall: .88, body: .16, course: .07, granite: 'posts' },
  granite: { col: GRANITE, w: 1.25, first: .85, fall: .84, body: .3, course: .07, granite: '' },
};
const KNOWN = [
  [/조탑리/, { type: 'brick', storeys: 5, size: 1.08 }],
  [/장락동/, { type: 'slate', storeys: 7, size: 1.02 }],
  [/읍내리/, { type: 'granite', storeys: 5, size: .8 }],
  [/삼지동/, { type: 'slate', storeys: 2, broken: true, rock: true, size: .95 }],
  [/대사동/, { type: 'slate', storeys: 3, broken: true, size: .7 }],
  [/불령사/, { type: 'brick', storeys: 5, size: .5 }],
];

/** Material, storeys and state after the name, the number of the register and the place. */
export function plan(name = '', seed = 0, n = 0) {
  const known = KNOWN.find(([sign]) => sign.test(name))?.[1], h = hash(seed, 61);
  const type = /모전/.test(name) ? (h < .6 ? 'slate' : 'granite') : /전탑/.test(name) ? 'brick' : ['brick', 'slate', 'granite'][Math.floor(h * 3)];
  const p = { type, size: .85 + .2 * hash(seed, 62), ...known, ...(n ? { storeys: min(9, n) } : {}) };
  return { ...TYPES[p.type], storeys: 5, ...p };
}

export const foot = ({ name, seed, n }) => { const p = plan(name, seed, n), a = p.w * p.size * 1.6; return [a, a]; };

export function* make({ far, near, out, at, seed, name, n }) {
  const p = plan(name, seed, n), w0 = p.w * p.size;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  let y = platform(far, near, max(0, at.ground(0, 0) - .15), w0, p, seed), w = w0;
  yield;
  for (let i = 0; i < p.storeys; i++) {
    const last = i === p.storeys - 1, h = i ? max(.16, w * p.body) : p.first * p.size;
    if (i) { wall(far, y, h, w, 2, p.col, seed + i); if (w > 1) flecks(near, y, h, w, 4, p.col, seed + i); } else firstStorey(far, near, y, h, w, p, seed);
    y += h;
    yield;
    // roofs get flatter and narrower with the storeys; a broken top ends in its hanging courses
    const next = last ? w * .3 : w * p.fall, out = .115 * w + .03, under = max(3, round(out / (p.course * .85))), course = p.course * max(.6, p.size) * (.82 + .18 * w / w0);
    const over = last && p.broken ? 1 : min(8, max(3, round((w / 2 + out - next / 2) / (course * 1.05))));
    y = steppedRoof(far, { y, w, next: last && p.broken ? w * .86 : next, out, under: min(under, 5), over, course, col: p.col, seed: seed + i * 13 });
    if (i < 3) weeds(near, y - course * 2, w + out, seed + i, p);
    if (!last) w *= p.fall;
    yield;
  }
  if (p.broken) heap(near, y, w, p.col, seed); else y = top(near, y, w * .3, seed);
  out.solid(at.x, at.z, w0 * .72, at.y + y);
}

// Stone faced platform, or the living rock the tower was set on.
function platform(far, near, y, w, p, seed) {
  if (p.rock) {
    far.rock(0, y, 0, w * 1.12, 1.2, w * 1.12, worn(DARK, seed, 1, .3), { seed: seed % 997, rough: .12, sunk: .78, sides: 10, rows: 4 });
    slab(far, y - .9, 1.42, w * 1.16, w * 1.16, worn(DARK, seed, 2, .2));
    return y + .52;
  }
  const low = .34 * p.size + .06, wide = w * 1.5;
  groundStone(far, wide / 2, y, low, worn(DARK, seed, 1, .4));
  ashlar(near, y + .02, low * .76, wide, 1, 5, GRANITE, seed);
  slab(far, y + low, .13, w * 1.16, w * 1.16, worn(GRANITE, seed, 2, .2), { bevel: .04 });
  return y + low + .13;
}

function firstStorey(far, near, y, h, w, p, seed) {
  const blocks = p.granite === 'blocks', half = w * .15, tall = h * .62;
  wall(far, y, h, w, 4, blocks ? tint(GRANITE, .82) : p.col, seed);
  if (blocks) ashlar(near, y, h, w, 5, 5, GRANITE, seed, half * 1.4);
  else flecks(near, y, h, w, 18, p.col, seed, { clear: half * 1.4 });
  if (p.granite === 'posts') for (const i of [-1, 1]) for (const j of [-1, 1]) far.box(i * (w / 2 - .1), y, j * (w / 2 - .1), .24, h, .24, worn(GRANITE, seed, i + 2 * j));
  const front = facePlane(4, 0, w / 2), back = facePlane(4, 2, w / 2);
  if (p.type === 'granite') return door(near, front, y + h * .15, w * .36, h * .62, p.col);
  for (const plane of p.granite === 'posts' ? [front, back] : [front]) niche(near, plane, y + h * .1, half, tall, seed);
  if (blocks) for (const e of [-1, 1]) guardian(near, (u, v, d) => front(u + e * half * 2.05, v, d + .015), y + h * .1, tall * 1.02, GRANITE, e);
}

// Doorway: granite frame round a dark opening.
function niche(S, plane, y, half, h, seed) {
  plate(S, plane, rect(0, y, half * 2, h), .02, SOOT, false);
  for (const e of [-1, 1]) plate(S, plane, rect(e * half * 1.12, y, half * .34, h), .07, worn(GRANITE, seed, 7 + e));
  plate(S, plane, rect(0, y + h, half * 2.9, half * .42), .09, worn(GRANITE, seed, 9));
  plate(S, plane, rect(0, y - half * .3, half * 2.9, half * .32), .1, worn(GRANITE, seed, 10));
}

// Grass that has seeded itself on the upper courses.
function weeds(S, y, w, seed, p) {
  if (p.type === 'granite') return;
  for (let i = 0; i < 6; i++) {
    const at = facePlane(4, i % 4, w / 2), [x, v, z] = at((hash(seed, i, 63) - .5) * w * .9, y - .02);
    S.blade(x, v, z, .14 + .16 * hash(seed, i, 64), .05, hash(seed, i, 65) * 6, .05, [.45, .43, .25]);
  }
}

// What lies on a broken top: loose bricks.
function heap(S, y, w, col, seed) {
  for (let i = 0; i < 9; i++) {
    const x = (hash(seed, i, 66) - .5) * w * .7, z = (hash(seed, i, 67) - .5) * w * .7;
    S.box(x, y - .02, z, .34, .08 + .1 * hash(seed, i, 69), .22, worn(col, seed, 200 + i), { yaw: hash(seed, i, 68) * 3 });
  }
}

function top(S, y, w, seed) {
  const col = worn(GRANITE, seed, 5);
  prism(S, 4, w * .62, y - .03, w * .34, col);
  turned(S, [[w * .2, y + w * .3], [w * .42, y + w * .5], [w * .2, y + w * .56], [w * .3, y + w * .75], [w * .24, y + w * .95], [0, y + w * 1.2]], 8, col);
  return y + w * 1.2;
}
