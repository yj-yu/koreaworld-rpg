// What stands before a Confucian school. The halls themselves are buildings of the map; here come the red arrow gate (hongsalmun) and the
// stone that tells riders to dismount (hamabi) of a hyanggyo or seowon, and, only where the ground behind is open, a stretch of tiled wall
// with the three door gate (외삼문). A village school (서당) has no arrow gate: a small gate in a low wall. Halls of modern schools get their
// brick gate posts, ruined sites (-지) the stone alone. Typical: gate 5 to 7 m high in fact, here 5; which school has which is an estimate.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, courses, worn } from '../stone.js';
import { hall } from '../parts/hall.js';
import { roundSlab } from '../parts/stele-parts.js';
import { tileWall } from '../parts/tile-wall.js';
import { plaque, RED } from '../parts/timber.js';
const { max } = Math;

export const way = true;

const NAMES = [
  ['wood', /나무|제기|숲/],
  ['modern', /(초등|중|고등|여자|보통|사범)학교|여중|주성강당|갱생원|기독/],
  ['site', /지$|유적|유경사/],
  ['village', /서당|서재|강당|안사재/],
];
/** arrow: hyanggyo and seowon. */
export const formOf = (name = '') => (NAMES.find(([, word]) => word.test(name.trim())) || ['arrow'])[0];
export const foot = ({ name }) => ({ wood: [1, 1], modern: [4.6, 1], site: [1.6, 1.2], village: [4.6, 1.8], arrow: [4.6, 1.4] })[formOf(name)];

/** Red arrow gate: two round posts, two bars, upright arrows and the three pointed sign in the middle. */
export function* arrowGate({ far, near, out, at }, half, high, seed) {
  const g = [-1, 1].map(e => at.ground(e * half, 0)), top = max(...g) + high, red = tint(RED, 1.15 + .15 * hash(seed, 61));
  for (const [i, e] of [-1, 1].entries()) {
    far.box(e * half, g[i] - .4, 0, .52, .9, .52, worn(GRANITE, seed, i), { taper: .88 });
    far.bar([e * half, g[i] + .4, 0], [e * half, top, 0], .15, .12, 8, red, 1);
    out.solid(...at.at(e * half, 0), .28, at.y + top);
  }
  yield;
  const low = top - 1.15, up = top - .5;
  for (const y of [low, up]) far.box(0, y, 0, half * 2 + .5, .11, .1, red, { bottom: true });
  const n = 13;
  for (let i = 0; i < n; i++) {
    const x = ((i + .5) / n * 2 - 1) * (half - .12), y = top + .22 + .12 * (i % 2);
    far.box(x, low - .16, 0, .05, y - low + .16, .05, red);
    near.box(x, y, 0, .09, .22, .05, tint(red, .8), { taper: .1 });
  }
  yield;
  // the disc of the Three Elements (samtaegeuk) under a trident
  const y = up + .32, colours = [[.72, .16, .13], [.16, .28, .55], [.85, .68, .2]];
  far.box(0, y + .2, 0, .07, .85, .07, red, { taper: .4 });
  for (const e of [-1, 1]) far.bar([e * .02, y + .35, 0], [e * .24, y + .85, 0], .035, .02, 4, red, 1);
  for (const face of [1, -1]) for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI, b = (i + 1) / 12 * 2 * Math.PI, p = q => [Math.cos(q) * .27, y + Math.sin(q) * .27, face * .07];
    if (face > 0) far.tri([0, y, .07], p(a), p(b), colours[i >> 2]); else far.tri([0, y, -.07], p(b), p(a), colours[i >> 2]);
  }
}

/** The stone with 하마비 on its face. */
function hamabi({ far, out, at }, x, z, seed) {
  const g = at.ground(x, z), h = 1.05 + .3 * hash(seed, 62), [wx, wz] = at.at(x, z), [fx, fz] = at.at(x, z + .1), [nx, nz] = at.normal(0, 1);
  far.box(x, g - .4, z, .62, .52, .42, worn(GRANITE, seed, 4));
  roundSlab(far, x, g + .1, h, .42, .18, worn(GRANITE, seed, 5), z);
  [...'하마비'].forEach((c, i) => out.text(c, fx, fz, nx, nz, .1, at.y + g + h - .22 - i * .24, .2, [.24, .23, .21]));
  out.solid(wx, wz, .3, at.y + g + h);
}

/** Gate house with one or three doors in a tiled wall; middle: z of the wall. The sculpts are moved there and back. */
function* gateInWall(P, middle, doors, half, seed, word) {
  const { far, near, out, at } = P, w = doors * 1.35, [x, z] = at.at(0, middle);
  const there = { ...at, x, z, at: (u, v) => at.at(u, v + middle), ground: (u, v) => at.ground(u, v + middle) }, Q = { far, near, out, at: there };
  for (const S of [far, near]) S.at(x, at.y, z, at.yaw);
  const fill = side => side % 2 ? 'wall' : 'plank';
  const B = yield* hall(Q, { w, d: 1.5, nx: doors, nz: 1, terrace: .15, high: 2.25, closed: true, seed, wood: RED, thick: .2, fill, roof: { form: 'gable', over: .6, lift: .2 } });
  for (let i = 0; i < doors; i++) for (const e of [-.5, .5]) {
    const u = (i - (doors - 1) / 2) * 1.35 + e * .58;
    far.box(u, B.stage + .08, 0, .55, 1.92, .07, tint(RED, .9 + .12 * (e > 0)));
    for (const v of [.045, -.045]) near.box(u - e * .8 * .5, B.stage + 1, v, .07, .12, .02, [.2, .18, .15]);
  }
  if (word) plaque(near, out, there, 0, B.beam - .32, .75 + .13, word, { high: .32 });
  yield;
  if (half > w / 2 + .3) {
    yield* tileWall(Q, [-half, 0], [-w / 2 - .1, 0], { high: 1.45, seed });
    yield* tileWall(Q, [w / 2 + .1, 0], [half, 0], { high: 1.45, seed: seed + 1 });
  }
  for (const S of [far, near]) S.at(at.x, at.y, at.z, at.yaw);
}

/** Two brick posts with granite caps, as at schools of the 1930s to 1950s. */
function* schoolPosts({ far, near, out, at }, seed) {
  const brick = [.5, .27, .2];
  for (const e of [-1, 1]) {
    const x = e * 1.9, g = at.ground(x, 0), [wx, wz] = at.at(x, 0);
    far.box(x, g - .4, 0, .78, .75, .78, worn(GRANITE, seed, 1)); far.box(x, g + .35, 0, .64, 1.85, .64, brick);
    far.box(x, g + 2.2, 0, .82, .2, .82, worn(GRANITE, seed, 2), { taper: .8, bottom: true });
    near.at(wx, at.y, wz, at.yaw); courses(near, g + .4, 1.75, .62, .325, 9, .22, brick, seed + e); near.at(at.x, at.y, at.z, at.yaw);
    out.solid(wx, wz, .42, at.y + g + 2.4);
    yield;
  }
}

/** The school's own word for a board: the last word of a short name. */
const boardOf = name => { const word = name.trim().split(' ').at(-1); return word.length === 4 && /서원$|서당$|향교$/.test(word) ? word : ''; };

export function* make({ far, near, out, at, env, seed, name = '' }) {
  const form = formOf(name), P = { far, near, out, at };
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  if (form === 'wood') return;
  if (form === 'modern') return yield* schoolPosts(P, seed);
  if (form === 'site') return hamabi(P, 0, 0, seed);
  if (form === 'village') return yield* gateInWall(P, 0, 1, 2.3, seed, boardOf(name));
  const side = hash(seed, 63) < .5 ? -1 : 1;
  yield* arrowGate(P, 1.6, 4.4 + .5 * hash(seed, 64), seed);
  hamabi(P, side * 2.15, .35, seed);
  yield;
  // the gate and its wall 6 m further in: only on open ground that does not climb much
  const back = -6, [x, z] = at.at(0, back), rise = Math.abs(at.ground(0, back) - at.ground(0, 0));
  if (rise > 1.6 || !env.free(x, z, 4.4)) return;
  yield;
  yield* gateInWall(P, back, 3, 4.3, seed, boardOf(name));
}
