// The open pavilion of the village. Honam: mojeong, a plain roof on posts over one wide floor, without walls. Yeongnam: jeongja on a stone foot, with a railing and a
// roof with gables. Everywhere: timber kits with four, six or eight sides, put up by the counties.
// Floors of mojeong are 10 to 88 cm above the ground, .535 m on average, posts are square and thin, 114 of 162 have no railing (survey of 1994, see customs.js).
// ESTIMATED: heights of eaves and roofs, colours, the round pavilions, the jeongja.
import { hash, tint } from '../../nature/kit.js';
import { TURN, groundRange } from './forms.js';
import { longRoof, pointedRoof } from './roofs.js';

const { cos, sin, PI } = Math;
const TIMBER = [.52, .36, .22];
const FLOOR = [.63, .47, .29];
const STONE = [.6, .59, .56];
const TILES = [[.24, .25, .27], [.24, .25, .27], [.2, .3, .42], [.45, .25, .19]]; // black tiles, and the blue and red ones of the last decades

/** Boards of the floor with a rim, w along x */
function deck(S, w, d, y, col) {
  S.box(0, y - .16, 0, w + .24, .16, d + .24, tint(col, .8), { top: col, bottom: true });
}

function* railing(S, corners, y, open, col) {
  for (let i = 0; i < corners.length; i++) {
    if (i === open) continue;
    const [ax, az] = corners[i];
    const [bx, bz] = corners[(i + 1) % corners.length];
    S.bar([ax, y + .42, az], [bx, y + .42, bz], .042, .042, 3, col);
    S.bar([ax, y + .14, az], [bx, y + .14, bz], .032, .032, 3, col);
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 1.2));
    for (let k = 1; k < n; k++) {
      const x = ax + (bx - ax) * k / n;
      const z = az + (bz - az) * k / n;
      S.bar([x, y, z], [x, y + .42, z], .03, .03, 3, col);
    }
    yield;
  }
}

/** p: a piece with style, w, d of plan.js */
export function* pavilion(env, out, p) {
  const seed = Math.round(p.x) * 7 + Math.round(p.z);
  const { low, high } = groundRange(env.H, p.x, p.z, p.r);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const round = p.style === 'round';
  const noble = p.style === 'jeongja';
  const floor = round ? .42 : noble ? .85 : .42 + .2 * hash(seed, 1);
  const eaves = floor + (round ? 2.15 : 2.1);
  const under = low - high - .15;
  const timber = tint(TIMBER, .85 + .3 * hash(seed, 2));
  const col = TILES[Math.floor(hash(seed, 3) * (noble ? 2 : TILES.length))];
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  const world = (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v];

  const posts = [];
  if (round) {
    const n = p.sides;
    const r = p.w / 2;
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * TURN + PI / 2;
      posts.push([cos(a) * r, sin(a) * r]);
    }
    F.slab(posts.map(([x, z]) => [x * 1.06, z * 1.06]), floor - .14, floor, tint(FLOOR, .8), { top: FLOOR });
    N.slab(posts.map(([x, z]) => [x * .9, z * .9]), under, floor - .14, STONE);
    pointedRoof(F, N, { n, r: r * 1.42, y: eaves, rise: r * .85, col, wood: timber });
  } else {
    for (let i = 0; i <= p.bays; i++) for (let j = 0; j <= p.deep; j++) {
      if (i % p.bays && j % p.deep) continue; // no post in the middle of the floor
      posts.push([(i / p.bays - .5) * p.w, (j / p.deep - .5) * p.d]);
    }
    deck(F, p.w, p.d, floor, FLOOR);
    if (noble) F.box(0, under, 0, p.w + 1, .34 - under, p.d + 1, tint(STONE, .9), { top: STONE });
    yield* longRoof(F, N, { hw: p.w / 2 + .75, hd: p.d / 2 + .75, y: eaves, rise: .5 + p.d * .3, kind: p.roof, col, wood: timber });
  }
  yield;

  const thick = noble ? .1 : .075;
  for (const [u, v] of posts) {
    F.bar([u, under, v], [u, eaves, v], thick, thick, 4, timber);
    N.box(u, under, v, .34, (noble ? .34 : .1) - under + .06, .34, STONE, { taper: .85 });
    const [x, z] = world(u, v);
    out.solid(x, z, .13, high + eaves);
  }
  // beams from post to post under the eaves
  const ring = round ? posts : [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * p.w / 2, b * p.d / 2]);
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    N.bar([ax, eaves - .2, az], [bx, eaves - .2, bz], .08, .08, 3, tint(timber, .9));
  });
  yield;

  // the side that looks to the road stays open
  const open = round ? p.sides - 1 : 0;
  if (p.rail || round) yield* railing(N, ring, floor, open, timber);
  const edge = round ? p.w / 2 * cos(PI / p.sides) * 1.06 : p.d / 2 + .12;
  const step = floor > .6 ? 2 : 1;
  for (let i = 0; i < step; i++) {
    const h = floor * (step - i) / (step + 1);
    N.box(0, under, edge + .18 + i * .32, 1.1, h - under, .32, tint(STONE, 1.05));
  }
  const l = round ? p.w * .8 : p.w + .2;
  const [x, z] = world(-l / 2, 0);
  out.path(x, z, high + floor, p.yaw, [[0, 0], [l, 0]], round ? p.w * .4 : p.d / 2 + .1);
}
