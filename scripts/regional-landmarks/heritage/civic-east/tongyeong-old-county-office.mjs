// Former Tongyeong county office (1943): two long floors of tan brick with tall windows between flat piers, a middle bay standing a
// metre forward under a parapet with three half round flagstaff holders, a deep concrete canopy and a red metal hipped roof.
import { addBox, addPolyFrustum, addStrut, bar, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { lathe } from '../../../lib/modern-kit.mjs';
import { banded, belts, piers, spread } from '../schools-west/parts-walls.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { downpipe, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { tieredYew } from './parts-garden.mjs';
import { cutGable, gableField } from './parts-roofs.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(43), b = k.b, X = 23.35, Z = 5.75, W = 5.05, FLOOR = .75, TOP = 8.35, OUT = 1, TAN = 0xa89572, WHITE = 0xe4e4df, STONE = 0x9f9a8d;
const S = sides(-X, X, -Z, Z), RED = { ...COVER.tin, step: .5, rows: 3, round: .5, lo: '#b5482f', hi: '#c95f42', ridge: '#a8412b', under: '#d9d6cc', edge: '#e4e4df' };
const brick = { hex: TAN, row: .8, run: 6, amount: .035 }, win = { w: 1.22, cols: 2, rows: 3, frame: WHITE, depth: .16, lit: .28 };
const LOW = { ...win, y: FLOOR + .95, h: 2.05 }, HIGH = { ...win, y: FLOOR + 4.75, h: 2.35 };

/** Two floors of windows at U; the brick between them stands forward as flat piers from the base to the eave. */
function run(f, a, c, U, { skip = [], pier = .5 } = {}) {
  banded(b, f, a, c, FLOOR, TOP, U.flatMap(u => [{ ...HIGH, u }, ...(skip.includes(u) ? [] : [{ ...LOW, u }])]), brick);
  const step = U.length > 1 ? U[1] - U[0] : c - a, P = [...U.slice(1).map(u => u - step / 2), U[0] - step / 2 + .12, U.at(-1) + step / 2 - .12];
  piers(b, f, P, pier, FLOOR, TOP - .3, .1, TAN, { amount: .05 });
  for (const u of U) {
    for (const o of [LOW, HIGH]) if (o === HIGH || !skip.includes(u)) bar(b, f, u - .72, u + .72, o.y - .13, o.y, 0, .09, shade(TAN, .82));
    panel(b, f, u - .09, u + .09, FLOOR + 3.85, FLOOR + 4.03, .012, 0x2b2824);
  }
  belts(b, f, a, c, shade(TAN, .92), [[TOP - .3, .3, .12]]); bar(b, f, a - .06, c + .06, -3.4, FLOOR, 0, .12, STONE); bar(b, f, a - .06, c + .06, FLOOR - .1, FLOOR, .12, .16, shade(STONE, 1.15));
}
const nine = s => spread(s < 0 ? -X + .35 : W + .15, s < 0 ? -W - .15 : X - .35, 9);
for (const f of [S.front, S.back]) { run(f, -X, -W, nine(-1)); run(f, W, X, nine(1)); }
for (const f of [S.left, S.right]) run(f, -Z, Z, [-3.4, 0, 3.4], { pier: .6 });
const roof = hip(k, { X, Z, top: TOP, pitch: .42, over: .42, cover: RED });
for (const f of [S.front, S.back]) for (const u of [-X + .2, -14.4, -W - .3, W + .3, 14.4, X - .2]) downpipe(b, f, u, .1, TOP - .1, WHITE);

// ---- middle bay: four windows, parapet with a thin cap, three half round holders for flagstaffs ----
const CAP = 9.75, M = sides(-W, W, -Z - .02, Z + OUT), four = spread(-W + .5, W - .5, 4);
{
  const f = M.front; run(f, -W, W, four, { skip: four, pier: .7 });
  for (const s of [-1, 1]) { const g = s < 0 ? S.left : S.right, side = (u, y, d) => g(u, y, d - X + W); banded(b, side, s < 0 ? Z : -Z - OUT, s < 0 ? Z + OUT : -Z, FLOOR, TOP, [], brick); }
  addBox(b, -W, W, TOP, CAP, Z + OUT - .42, Z + OUT, TAN); for (const s of [-1, 1]) addBox(b, s < 0 ? -W : W - .4, s < 0 ? -W + .4 : W, TOP - .4, CAP, Z - 2.6, Z + OUT - .42, TAN);
  addBox(b, -W - .14, W + .14, CAP, CAP + .14, Z + OUT - .52, Z + OUT + .14, 0xb7705a, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, s < 0 ? -W - .14 : W - .46, s < 0 ? -W + .46 : W + .14, CAP, CAP + .14, Z - 2.6, Z + OUT - .52, 0xb7705a);
  addBox(b, -W + .3, W - .3, TOP - .5, TOP + .25, Z - .6, Z + OUT - .3, 0x8d8d86);
  for (const u of [-1.35, 0, 1.35]) {
    lathe(b, u, Z + OUT, [[.24, TOP + .5], [.3, TOP + .62], [.3, TOP + .98], [.24, TOP + 1.1]], 0xc9b585, { sides: 8, a0: 0, a1: Math.PI }); lathe(b, u, Z + OUT, [[.24, TOP + 1.1], [.06, TOP + 1.1]], 0x4b463c, { sides: 8, a0: 0, a1: Math.PI });
    lathe(b, u, Z + OUT, [[.05, TOP + .42], [.24, TOP + .5]], 0xa8966c, { sides: 8, a0: 0, a1: Math.PI });
  }
  // The back of the bay: stair window over a service door.
  banded(b, S.back, -W, W, FLOOR, TOP, [{ ...HIGH, u: -3.2 }, { ...HIGH, u: 3.2 }, { ...LOW, u: -3.2 }, { ...LOW, u: 3.2 }, { u: 0, y: FLOOR + 3, w: 1.9, h: 3.6, cols: 3, rows: 5, frame: WHITE, depth: .16, lit: .5 }], brick);
  bar(b, S.back, -W, W, -3.4, FLOOR, 0, .12, STONE); belts(b, S.back, -W, W, shade(TAN, .92), [[TOP - .3, .3, .12]]);
}

// ---- entrance: glazed screen in the shade of a slab canopy on two broad piers, steps down to the yard ----
{
  const f = M.front, z0 = Z + OUT, z1 = 14.1, H = 4.05, C = 4.55;
  panel(b, f, -2.6, 2.6, FLOOR, 3.75, .13, 0x4c5a5e, 2); for (const u of [-2.6, -1.3, 0, 1.3, 2.6]) bar(b, f, u - .05, u + .05, FLOOR, 3.75, .13, .2, 0x33393b); for (const y of [FLOOR + .08, 3, 3.7]) bar(b, f, -2.6, 2.6, y - .05, y + .05, .13, .19, 0x33393b);
  for (const s of [-1, 1]) { bar(b, f, s < 0 ? -3.05 : 2.65, s < 0 ? -2.65 : 3.05, FLOOR, H, .1, .32, 0xd2cab6); addBox(b, s < 0 ? -4.05 : 3.1, s < 0 ? -3.1 : 4.05, -3.4, H, z1 - 1.7, z1 - .75, 0xd6d0c0); addBox(b, s < 0 ? -4.1 : 3.05, s < 0 ? -3.05 : 4.1, -3.4, FLOOR + .2, z1 - 1.75, z1 - .7, 0xb5ae9e); panel(b, f, s * 4.1 - .35, s * 4.1 + .35, 1.75, 3.5, .13, 0x46545c, 1); }
  addBox(b, -C, C, H, H + .62, z0, z1, 0xb3ac9f, 0, { bottom: true }); addBox(b, -C - .1, C + .1, H + .62, H + .74, z0, z1 + .1, 0x8a8378, 0, { bottom: true });
  addBox(b, -C, C, -3.6, FLOOR - .1, z0, z1, 0x8fa3ad); steps(b, { u: 0, w: 6.4, edge: z1, y0: -1.45, y1: FLOOR - .1, n: 11, tread: .3, hex: 0xb9a66f, base: -3.4 });
  for (const x of [-2, 0, 2]) panel(b, (u, y, d) => [x + u, H - .02, 10.6 - y], -.3, .3, -.3, .3, 0, 0xf3ead2, 2);
  // Steel tripod that carried a mast above the canopy, on its pale box.
  addBox(b, -1.7, 1.7, H + .74, H + 1.3, 11.3, 11.9, WHITE); for (const x of [-2.2, -.9, .9, 2.2]) addStrut(b, [x, H + .74, x % 2 ? 11.6 : 12.4], [0, 8.4, 10.4], .045, WHITE); addStrut(b, [0, H + .7, 10.4], [0, 8.9, 10.4], .05, WHITE);
}

// ---- white annex up the slope behind, with a blue metal roof, joined by a low link ----
{
  const [x0, x1, z0, z1] = [-23.4, 1.1, -18.3, -7.1], X2 = (x1 - x0) / 2, Z2 = (z1 - z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = sides(-X2, X2, -Z2, Z2), F = 2.4, T = 8.9, q = k.at(cx, cz);
  const BLUE = { ...COVER.tin, step: .8, lo: '#3f78a6', hi: '#5690bd', ridge: '#356a94', under: '#c9ccca', edge: '#dfe2e0' }, render = { hex: 0xe0dfd8, row: 3.4, run: 9, amount: .02 }, at = f => (u, y, d) => { const p = f(u, y, d); return [p[0] + cx, p[1], p[2] + cz]; };
  const g = cutGable(q, { X: X2, Z: Z2, top: T, pitch: .2, over: .35, end: .3, cover: BLUE, board: '#dfe2e0' });
  for (const [s, L, n] of [['front', X2, 7], ['back', X2, 7], ['left', Z2, 3], ['right', Z2, 3]]) {
    const f = at(R[s]); banded(b, f, -L, L, 0, T, spread(-L + .6, L - .6, n).flatMap(u => [1, 4.1].map(y => ({ u, y: F + y, w: 1.9, h: 1.35, cols: 2, rows: 1, frame: 0xc9ccca, depth: .1, lit: .25 }))), render);
    bar(b, f, -L, L, -3.4, 0, -.02, .02, 0xb7b3a8); if (L === Z2) face(b, f, gableField(g.line, T), 0, 0xe0dfd8);
  }
  addBox(b, -8.3, .9, -2, 3.6, -7.2, -Z + .1, 0xd9d7ce);
}

// ---- forecourt: clipped yews, beds with a blue kerb, posts of the old railing ----
for (const s of [-1, 1]) {
  const [a, c] = s < 0 ? [-21.5, -6] : [6, 21.5]; addBox(b, a, c, -3, -.5, Z, Z + 2.8, 0x5b4a3a); addBox(b, a - .16, c + .16, -3, -.4, Z + 2.8, Z + 2.96, 0x5f9ab5);
  tieredYew(b, s * 7.8, Z + 3.6, 5.2, 1.65, -.75, { seed: 3 + s }); tieredYew(b, s * 12.3, Z + 3.4, 5.9, 1.8, -.75, { tiers: 5, seed: 8 + s });
  for (const u of [16.2, 18.4, 20.4]) shrub(b, s * u, Z + 1.7, 1, -.6, u > 18 ? 0x6b7a45 : 0x4c6d3a, u | 0);
}
addPolyFrustum(b, { cx: 6.2, cz: 13.6, y0: -3, y1: -.1, r0: .16, r1: .14, sides: 8, hex: WHITE }); plaque(b, -6.6, 13.2, -1.2);

const MAP = .788;
await publish(k, {
  id: 'tongyeong-old-county-office', town: 'tongyeong', record: '79-0001490000000-38', name: '구 통영군청', en: 'Former Tongyeong County Office',
  ...anchor([34.840796, 128.416653], MAP, [2.7, 2.75], MAP), maxTris: 18000,
  footprint: [[-24, -18.9], [1.8, -18.9], [1.8, -12.2], [7, -12.2], [7, -6.3], [23.9, -6.3], [23.9, 10.6], [5.2, 10.6], [5.2, 17.6], [-5.2, 17.6], [-5.2, 10.6], [-24, 10.6]],
  coll: [[-X, X, -Z, Z, 9], [-W, W, Z, Z + OUT, 9.8], [-4.55, 4.55, Z + OUT, 14.1, FLOOR - .1], [-4.05, -3.1, 12.4, 13.4, 4.7], [3.1, 4.05, 12.4, 13.4, 4.7], [-23.4, 1.1, -18.3, -7.1, 10], [-8.3, .9, -7.1, -Z, 3.6]],
  documented: 'County office of 1943, two storeys, symmetrical: the entrance bay stands about 1 m forward, and the flagstaff holders above its upper floor are shaped as half round columns. In use as the city museum since 2013. Outline and heading from the regional map (hall 47 x 11.5 m).',
  estimated: 'heights, the number of windows (counted on photographs, partly hidden by trees), the canopy, the rear front, the annex on the slope behind (its plan is mapped, its height and windows are not), planting. The model shows the red metal roof and the canopy of the official photographs.',
});
