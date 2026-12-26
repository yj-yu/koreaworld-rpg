// Former Samgi township office, Gokseong (about 1948, now a post office): one low white room under a black tiled hipped roof,
// a steep gable over the entrance bay with thick orange bargeboards and a six-pane light, and a red dado round the foot.
import { addBox, addPolyFrustum, addStrut, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { flagpole, letters } from '../../../lib/modern-kit.mjs';
import { courses, plinth, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening, row } from '../modern-west/parts-openings.mjs';
import { shrub } from '../modern-west/parts-yard.mjs';
import { COVER, gable, hip } from '../modern-east/parts-roofs.mjs';
import { paving } from '../modern-east/parts-yard.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';
import { rockEdge } from './parts-yard.mjs';

const k = start(48), b = k.b, WHITE = 0xeeece6, RED = 0x7c3a2e, ORANGE = 0xb5653f, X = 8.45, Z = 4.05, FLOOR = .3, TOP = 3.75, GX = -1, HALF = 1.95, OUT = .6;
const render = { hex: WHITE, row: 1, run: 5, amount: .02, bond: 0 };
const win = { y: 1.35, w: 1.3, h: 1.6, cols: 2, rows: 2, frame: 0x4a4d4e, depth: .14, lit: .3, grille: 8, sill: { h: .09, hex: WHITE, out: .07 } };
const S = sides(-X, X, -Z, Z), DADO = 1;

// ---- walls: white render over the painted dado ----
const sash = [[S.front, -X, GX - HALF, row([-6.1, -4.2], win)], [S.front, GX + HALF, X, row([2.9, 5.1], { ...win, w: 1.65 })],
  [S.back, -X, X, row([-6.4, -3.9, 1.4, 3.9, 6.4], win)], [S.left, -Z, Z, row([-1.9, 1.5], win)], [S.right, -Z, Z, row([-1.5, 1.9], win)]];
for (const [f, a, c, list] of sash) {
  wall(b, f, a, c, DADO, TOP, list, render);
  courses(b, f, a, c, FLOOR, DADO, { hex: RED, row: .23, run: 1.6, amount: .07, d: .03 }); bar(b, f, a, c, DADO - .05, DADO + .03, 0, .05, shade(RED, .9));
}
plinth(b, -X, X, -Z, Z, FLOOR, 0x8d877c, { lip: .05 });

// ---- entrance bay under the steep gable ----
{
  const z1 = Z + OUT, f = (u, y, d = 0) => [GX + u, y, z1 + d], pitch = 1.12, peak = TOP + .17 + pitch * HALF, line = [[-HALF, TOP + .12], [0, peak - .05], [HALF, TOP + .12]];
  const light = { u: 0, y: 4.35, w: .95, h: .95, cols: 2, rows: 3, frame: ORANGE, depth: .12, lit: 1, wallHex: WHITE };
  courses(b, f, -HALF, HALF, FLOOR, peak, { ...render, top: line, holes: [[-1.15, 1.15, FLOOR, 2.65], [-.475, .475, 4.35, 5.3]] });
  drawOpening(b, f, light);
  for (const [u0, u1, y0, y1] of [[-.6, .6, 5.3, 5.42], [-.6, .6, 4.23, 4.35], [-.6, -.47, 4.35, 5.3], [.47, .6, 4.35, 5.3]]) bar(b, f, u0, u1, y0, y1, 0, .07, ORANGE);
  drawOpening(b, f, { kind: 'door', u: 0, y: FLOOR, w: 2.3, h: 2.35, leaves: 2, glass: .8, hex: 0x3d4246, lit: 1, depth: .25, wallHex: WHITE });
  for (const s of [-1, 1]) {
    courses(b, (u, y, d = 0) => [GX + s * (HALF + d), y, Z + OUT / 2 - s * u], -OUT / 2, OUT / 2, FLOOR, TOP + .12, render);
    bar(b, f, s < 0 ? -HALF : 1.35, s < 0 ? -1.35 : HALF, FLOOR, DADO, 0, .04, RED);
  }
  addBox(b, GX - HALF - .05, GX + HALF + .05, -3, FLOOR, Z, z1 + .05, 0x8d877c);
  // Ridge along z: the gable roof runs back over the main ridge.
  const zb = -.7, L = (z1 - zb) / 2, r = k.at(GX, (z1 + zb) / 2, -Math.PI / 2);
  gable(r, { X: L, Z: HALF, top: TOP, pitch, over: .36, end: .42, cover: TILE(), board: '#b5653f' });
  b.pushTri(0, [GX + HALF, TOP, zb], [GX - HALF, TOP, zb], [GX, peak, zb], WHITE);
  addPolyFrustum(b, { cx: GX, cz: z1 + .45, y0: peak + .05, y1: peak + .4, r0: .16, r1: .13, sides: 8, hex: 0xdedfdc });
  // Post office fascia on two dark posts: name only, no emblem.
  const d = 1.15;
  for (const s of [-1, 1]) { bar(b, f, s * 1.5 - .09, s * 1.5 + .09, -1, 2.62, d - .22, d - .04, 0x5a3a33); addBox(b, GX + s * 1.5 - .16, GX + s * 1.5 + .16, -1, .95, z1 + d - .3, z1 + d + .04, RED); }
  addBox(b, GX - 1.72, GX + 1.72, 2.6, 3.4, z1, z1 + d, 0xb03028, 0, { bottom: true });
  bar(b, f, -1.74, 1.74, 2.56, 2.64, d - .02, d + .04, 0xd8d8d4); bar(b, f, -1.74, 1.74, 3.36, 3.44, d - .02, d + .04, 0xd8d8d4);
  letters(b, '삼기우체국', { x: GX, y: 2.8, z: z1 + d + .02, h: .38, hex: '#f2f2ee', depth: .02, weight: .13 });
  addBox(b, GX - 1.75, GX + 1.75, -1, FLOOR - .04, z1, z1 + 1.5, 0x9a958b); addBox(b, GX - 1.75, GX + 1.75, -1, FLOOR - .18, z1 + 1.5, z1 + 1.85, 0x8f8a80);
}
function TILE() { return { ...COVER.tile, step: .3, rows: 4, round: .55, lo: '#23292b', hi: '#3b4446', ridge: '#1d2224', under: '#b5653f', edge: '#a65c39' }; }
const roof = hip(k, { X, Z, top: TOP, pitch: .42, over: .55, cover: TILE() });

// Pale ends of the ridge tiles, gutter and pipes in the colour of the boards.
for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 1; i < 11; i++) {
  const t = i / 11, x = s * (roof.x + (X + .55 - roof.x) * t), z = e * (Z + .55) * t, y = roof.y + (roof.eave - roof.y) * t;
  addBox(b, x - .1, x + .1, y + .1, y + .24, z - .07, z + .07, jitter(b, 0xc9ccc8, .06));
}
for (let i = 0; i <= 12; i++) { const x = -roof.x + 2 * roof.x * i / 12; if (Math.abs(x - GX) > .5) addBox(b, x - .1, x + .1, roof.y + .22, roof.y + .38, -.09, .09, jitter(b, 0xc9ccc8, .06)); }
for (const [f, a, c] of [[S.front, -X, GX - HALF - .4], [S.front, GX + HALF + .4, X], [S.back, -X, X]]) {
  bar(b, f, a - (a === -X ? .5 : 0), c + (c === X ? .5 : 0), roof.eave - .2, roof.eave - .04, .5, .66, ORANGE);
  for (const u of [a === -X ? a + .25 : a + .2, c === X ? c - .25 : c - .2]) { addStrut(b, f(u, roof.eave - .15, .55), f(u, roof.eave - .5, .1), .05, ORANGE); addStrut(b, f(u, .1, .1), f(u, roof.eave - .5, .1), .05, ORANGE); }
}

// ---- forecourt: brick paving, rock-edged beds, flag base, notice board ----
paving(k, GX + 1.9, 9.2, Z + 2.2, Z + 9.5, .05, { step: 1.05, hex: '#8c4a3c', joint: '#6e3f34', deep: 1 });
rockEdge(b, [[-X, Z + 1.5], [GX - 2.2, Z + 1.5]], { h: .42, seed: 3 }); rockEdge(b, [[GX + 2.2, Z + 1.5], [X, Z + 1.5]], { h: .42, seed: 8 });
for (const [a, c] of [[-X, GX - 2.2], [GX + 2.2, X]]) { addBox(b, a, c, -1, .25, Z + .06, Z + 1.4, 0x6a5743); for (let i = 0; i < 4; i++) shrub(b, a + (c - a) * (i + .5) / 4, Z + .8, .3, .22, 0x5b7040, i + 9); }
addBox(b, 2.3, 4.3, -1, .5, Z + 3, Z + 3.7, 0xe3e1da); addBox(b, 2.25, 4.35, .02, .14, Z + 2.95, Z + 3.75, RED);
flagpole(b, 2.7, Z + 3.35, 7.4, null); flagpole(b, 3.6, Z + 3.35, 7, null);
for (const x of [5.2, 7.6]) addStrut(b, [x, -.5, Z + 1.95], [x, 2, Z + 1.95], .05, 0x3f7a62);
addBox(b, 5.1, 7.7, .85, 1.95, Z + 1.9, Z + 2, 0x3f7a62, 0, { bottom: true }); panel(b, (u, y, d) => [u, y, Z + 2 + d], 5.25, 7.55, .97, 1.83, .01, 0xb9c6bd);

const MAP = -2.3317;
await publish(k, {
  id: 'gokseong-samgi-office', town: 'gokseong', record: '79-0002220000000-36', name: '곡성 구 삼기면사무소', en: 'Former Samgi Township Office, Gokseong',
  ...anchor([35.234437, 127.210532], MAP, [-.9, -1.85], MAP + Math.PI),
  footprint: [[-9.1, -5.2], [9.1, -5.2], [9.1, 6.4], [-9.1, 6.4]],
  coll: [[-X, X, -Z, Z, 5.4], [GX - HALF, GX + HALF, Z, Z + OUT, 6], [2.3, 4.3, Z + 3, Z + 3.7, .5]],
  documented: 'Built about 1948, one storey of 137.82 m2, simple plan, gable over the entrance in the middle of the front, now a post office. Colours, windows, tiles with pale ridge ends, fascia, flag base and beds follow the photographs of 2005. Place and heading from the regional map; the open yard of the photographs lies on the south-east side, away from the neighbours.',
  estimated: 'heights, depth of the entrance bay, the rear and the ends. The post office emblem is left out.',
});
