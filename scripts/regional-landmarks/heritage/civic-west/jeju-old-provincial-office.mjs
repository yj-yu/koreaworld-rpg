// Former Jeju Provincial Office (1952, since 1980 the city hall): a white two-storey front under blue tiles, window bays that
// step forward at both ends, and a square clock tower of three storeys standing on an open carriage porch.
import { addBox, addPolyFrustum, addStrut, bar, panel, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, parapet, prism, rect, windows } from '../../../lib/modern-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { courses, cornice, plinth, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe, planter } from '../modern-west/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { clock, drops } from './parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(52), b = k.b, WHITE = 0xe9e8e1, GREY = 0x8e8d80, GREEN = 0x3c7a5e, FRAME = 0xb5b9b2;
const X = 22.5, Z = 8.2, STEP = .55, FLOOR = .55, TOP = 7.7;
const render = { hex: WHITE, row: 1.9, run: 7, amount: .02, bond: 0 };
const tall = { w: 1, frame: FRAME, cols: 2, rows: 1, meet: .42, depth: .24, lit: .3, sill: { h: .14, hex: WHITE, out: .1, lap: .14 } };
const lower = { ...tall, y: 1.35, h: 2.1 }, upper = { ...tall, y: 4.75, h: 2.2 };
const both = U => [...row(U, lower), ...row(U, upper)];

// ---- main block: six window axes beside the tower, then a bay of three axes that stands forward ----
const S = sides(-X, X, -Z, Z), bay = wallFrame('front', Z + STEP), inner = 14.6;
wall(b, S.front, -inner, inner, FLOOR, TOP, both([-13.2, -10.9, -8.6, -6.3, -4.6, 4.6, 6.3, 8.6, 10.9, 13.2]), render);
for (const s of [-1, 1]) {
  const [a, c] = s < 0 ? [-X, -inner] : [inner, X], m = (a + c) / 2;
  wall(b, bay, a, c, FLOOR, TOP, both([m - 2.5, m, m + 2.5]), render);
  for (const [side, x, out] of [['right', c, 1], ['left', -a, -1]]) courses(b, wallFrame(side, x), out > 0 ? -Z - STEP : Z, out > 0 ? -Z : Z + STEP, FLOOR, TOP, render);
  // Raised piers frame the three axes of the bay.
  for (const u of [a + .3, m - 1.25, m + 1.25, c - .3]) bar(b, bay, u - .24, u + .24, FLOOR, TOP - .35, 0, .12, WHITE);
  flat(b, rect(a, c, Z, Z + STEP), TOP, WHITE);
}
wall(b, S.back, -X, X, FLOOR, TOP, both(Array.from({ length: 12 }, (_, i) => -19.8 + i * 3.6)).map(o => ({ ...o, meet: 0, sill: null })), render);
for (const f of [S.left, S.right]) courses(b, f, -Z, Z, FLOOR, TOP, render); // mostly behind the later wings
plinth(b, -X, X, -Z, Z + STEP, FLOOR, 0xc9c6bb, { lip: .05 });
const TILE = { ...COVER.tile, step: .46, rows: 2, lo: '#2b4470', hi: '#5577a8', ridge: '#2c446c', under: '#dcdcd2', edge: '#3c7a5e' };
const roof = hip(k, { X, Z: Z + .1, top: TOP, pitch: .4, over: .75, cover: TILE });
for (const [f, a, c] of [[S.front, -X, X], [S.back, -X, X], [S.left, -Z, Z], [S.right, -Z, Z]]) bar(b, f, a - .8, c + .8, roof.eave - .22, roof.eave - .02, .72, .88, GREEN);
for (const [f, U] of [[S.front, [-12.05, -5.45, 5.45, 12.05]], [S.back, [-18.2, -7, 7, 18.2]]]) for (const u of U) downpipe(b, f, u, .2, TOP - .4, 0x3f5a50);

// ---- tower on the carriage porch ----
{
  const W = 3.6, z0 = Z - .7, z1 = Z + 7.2, SLAB = 4.05, H = 12.55, T = sides(-W, W, z0, z1), fr = { ...tall, y: 9.2, h: 1.85, w: .95 }, mid = { ...tall, y: 5.35, h: 1.9, w: .95 };
  const U = [-2.2, 0, 2.2], along = [z0 + 1.75, (z0 + z1) / 2 + .1, z1 - 1.55];
  wall(b, T.front, -W, W, SLAB, H - 1.25, [...row(U, fr), ...row(U, mid)], render);
  wall(b, T.right, -z1, -z0, SLAB, H - 1.25, [...row(along.map(z => -z), fr), ...row(along.slice(1).map(z => -z), mid)], render);
  wall(b, T.left, z0, z1, SLAB, H - 1.25, [...row(along, fr), ...row(along.slice(1), mid)], render);
  courses(b, T.back, -W, W, TOP, H - 1.25, render);
  // Frieze of hanging drops, then a cornice in two steps with weathered edges.
  for (const [f, a, c] of [[T.front, -W, W], [T.back, -W, W], [T.right, -z1, -z0], [T.left, z0, z1]]) {
    cornice(b, f, a, c, H - 1.35, { h: .1, out: .1, hex: WHITE });
    bar(b, f, a, c, H - 1.25, H - .55, 0, .04, WHITE);
    drops(b, f, a, c, H - .58, { h: .42, w: .2, step: .62, out: .2, hex: 0xf1f0ea, kind: 'drop', d: .04 });
  }
  const ring = (e, y0, y1, hex) => addBox(b, -W - e, W + e, y0, y1, z0 - e, z1 + e, hex, 0, { bottom: true });
  ring(.42, H - .56, H - .4, GREY); ring(.46, H - .4, H - .02, WHITE); ring(.58, H - .02, H + .2, GREY);
  addStrut(b, [-.6, H + .2, z0 + 3], [-.6, H + 2.9, z0 + 3], .035, 0x55595a);
  addPolyFrustum(b, { cx: W - .2, cz: z1 - .2, y0: H + .2, y1: H + .62, r0: .1, r1: .26, sides: 8, hex: 0x8a8d8c });
  clock(b, T.front, 0, 10.2, 1.75, .06);

  // Porch: slab with a deep fascia, six square piers on dark feet, arched haunches below the beams.
  const P = [-W - 1.05, W + 1.05, Z, z1 + 1.15];
  addBox(b, P[0], P[1], SLAB - .55, SLAB, P[2], P[3], WHITE, 0, { bottom: true });
  addBox(b, P[0] - .08, P[1] + .08, SLAB - .1, SLAB + .06, P[2], P[3] + .08, GREY);
  for (const s of [-1, 1]) {
    for (const z of [Z + 2.6, z1 - .55]) {
      addBox(b, s * (W - .5) - .5, s * (W - .5) + .5, .5, SLAB - .55, z - .5, z + .5, WHITE);
      addBox(b, s * (W - .5) - .56, s * (W - .5) + .56, -3, .5, z - .56, z + .56, 0x4d5257);
    }
    for (const [z, t] of [[Z + 3.1, 1], [z1 - 1.05, -1]]) for (const x of [s * (W - .5) - .3, s * (W - .5) + .3]) {
      const q = [[x, SLAB - .55, z], [x, SLAB - 1.25, z], [x, SLAB - .55, z + t * .7]];
      b.pushTri(0, ...q, WHITE); b.pushTri(0, q[0], q[2], q[1], WHITE);
    }
    addBox(b, s * (W - .5) - .32, s * (W - .5) + .32, SLAB - .95, SLAB - .55, Z, z1 - .1, WHITE, 0, { bottom: true });
  }
  addBox(b, -W, W, SLAB - .95, SLAB - .55, z1 - .87, z1 - .23, WHITE, 0, { bottom: true });
  panel(b, (u, y, d) => [u, SLAB - .56, z1 - 4 - y], -.6, .6, -.6, .6, 0, 0xd8d4c4);
  // Entrance under the tower.
  const f = wallFrame('front', Z + .02);
  panel(b, f, -2.3, 2.3, FLOOR, 3.2, .02, 0x9a9683, 2); for (const u of [-2.3, -1.15, 0, 1.15, 2.3]) bar(b, f, u - .05, u + .05, FLOOR, 3.2, 0, .09, 0x9da19c);
  for (const y of [2.55, 3.2]) bar(b, f, -2.35, 2.35, y - .05, y + .05, 0, .09, 0x9da19c);
  steps(b, { u: 0, w: 5.2, edge: Z + .06, y0: 0, y1: FLOOR, n: 3, tread: .36, hex: 0x9b9a93 });
}

// ---- later office wings on the mapped outline: plain, flat roofed, lower than the listed block ----
function annex(x0, x1, z0, z1, H, faces) {
  const P = rect(x0, x1, z0, z1), [nw, ne, se, sw] = P, edge = { back: [nw, ne], right: [ne, se], front: [se, sw], left: [sw, nw] };
  prism(b, P, FLOOR, H, 0xe1dfd7, { roofHex: 0x9b9c97 });
  for (const name of faces) windows(b, ...edge[name], { y0: FLOOR, floors: 2, fh: 3.05, bay: 3.6, sill: .85, head: .6, gap: 1.5, glass: '#46545c', frame: '#b5b9b2', sillHex: '#d9d7cf', lit: .25 });
  parapet(b, P, H, .45, 0xe1dfd7, { t: .22, copeHex: 0xb9b8b0 });
  plinth(b, x0, x1, z0, z1, FLOOR, 0xb7b4aa, { lip: .04 });
}
annex(X, 75, -4.8, 7.2, 6.7, ['front', 'back', 'right']);
annex(-42.5, -X, -6.6, 6.4, 6.7, ['front', 'back']);
annex(-52, -42.5, -6.6, 17.6, 6.7, ['front', 'back', 'left', 'right']);

// Clipped evergreen domes and kerbed beds before the front, as on the photographs.
for (const s of [-1, 1]) {
  planter(b, s < 0 ? -21 : 6.4, s < 0 ? -6.4 : 21, Z + 1.6, Z + 5.6, .35, 0x6d6a64);
  for (const [u, r, h] of [[8.4, 1.9, 1.35], [12.9, 2.5, 1.8], [17.9, 2, 1.45]]) {
    addStrut(b, [s * u, -.2, Z + 3.6], [s * u, 1, Z + 3.6], .16, 0x5a4a3b);
    addBlob(b, { x: s * u, y: 1.1 + h * .45, z: Z + 3.6, rx: r, ry: h, rz: r * .8, hex: 0x3b5430, seed: Math.round(u * 3 + s) });
  }
}

const MAP = .556;
await publish(k, {
  id: 'jeju-old-provincial-office', town: 'jeju', record: '79-0001550000000-50', name: '구 제주도청사', en: 'Former Jeju Provincial Office',
  ...anchor([33.499562, 126.531136], MAP, [4.5, 1.6], MAP - .035 + Math.PI),
  footprint: [[-53.5, -9.5], [77, -9.5], [77, 9], [23, 9], [23, 17], [-42, 17], [-42, 19], [-53.5, 19]],
  coll: [[-X, X, -Z, Z + STEP, 11], [X, 75, -4.8, 7.2, 7], [-42.5, -X, -6.6, 6.4, 7], [-52, -42.5, -6.6, 17.6, 7], ...[-1, 1].flatMap(s => [Z + 2.6, Z + 6.65].map(z => [s * 3.1 - .55, s * 3.1 + .55, z - .55, z + .55, 4]))],
  documented: 'Built in 1952 during the Korean War, two storeys with a porch part of three, 807.8 m2 on the ground, white walls, blue tiles, tower over the porch, window bays that stand forward at both sides. Outline and heading from the regional map; the porch is on it and faces the main street. The listed block is taken as 45 m long, which gives the documented area.',
  estimated: 'all heights, the rear, the ground floor of the porch, the position of the forward bays, and the plain later wings that fill the rest of the mapped outline. Banners and slogans on the photographs are left out.',
});
