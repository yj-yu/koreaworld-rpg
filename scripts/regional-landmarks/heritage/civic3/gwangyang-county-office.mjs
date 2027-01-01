// Former Gwangyang County Office: a long white hall under a slate-grey hipped roof, a wide porch on dark red piers in the middle of
// its front, small rooms with rounded corners at both sides of the porch, and the wing at the left with the storey added later.
import { addBox, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { flat, rect, tube } from '../../../lib/modern-kit.mjs';
import { courses, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { nameBoard } from '../civic-west/parts-front.mjs';
import { arcPoints, between } from '../schools-east/parts-modern.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(44), b = k.b, WHITE = 0xe4e4e0, RED = 0x6e2f30, WOOD = 0x4d3128, BOARD = '#a9713f', X = 20, WX = -11.3, Z = 6.1, TOP = 4.35, FOOT = 1.15, FLOOR = .3;
const render = { hex: WHITE, row: 1.7, run: 9, amount: .015, bond: 0 }, painted = { hex: RED, row: .42, run: 7, amount: .04, bond: .05 };
const tall = { y: 1.35, w: .95, h: 2.35, cols: 2, rows: 4, frame: WOOD, depth: .2, lit: .15, wallHex: WHITE };
const TILE = { ...COVER.tile, step: .42, rows: 2, lo: '#34383c', hi: '#4a4f54', ridge: '#26292c', under: BOARD, edge: '#3d2620' };

/** White wall above a dark red foot with ruled joints. */
function hall(f, a, c, O, top = TOP) {
  wall(b, f, a, c, FOOT, top, O, render); courses(b, f, a, c, FLOOR, FOOT, painted);
  bar(b, f, a, c, -3, FLOOR, 0, .04, shade(RED, .7)); for (const o of O) bar(b, f, o.u - o.w / 2 - .06, o.u + o.w / 2 + .06, o.y - .09, o.y, 0, .08, WOOD);
}
/** Eave gutter in dark brown with its pipes. */
const gutter = (f, a, c, y, out, pipes) => { bar(b, f, a, c, y - .16, y - .02, out - .02, out + .12, WOOD); for (const u of pipes) { tube(b, [f(u, y - .12, out), f(u, y - .5, .1), f(u, .1, .1)], .05, WOOD, { sides: 5 }); } };

// ---- hall ----
const S = sides(-X, X, -Z, Z), right = [9.7, 11.25, 12.8, 14.35, 15.9, 17.45, 19];
hall(S.front, WX, -6.2, row([-10.2], tall)); hall(S.front, 6.2, X, row(right, tall)); hall(S.right, -Z, Z, row([-4.4, -2.7, 0, 2.7, 4.4], tall));
hall(S.back, -X, 9.6, row([-18, -15.4, -12.8, -10.2, -5, -2.4, 0, 2.6, 5.2, 7.8], { ...tall, w: 1.3, y: 1.5, h: 1.9, rows: 3 }));
const main = hip(k.at(1.1, 0), { X: X - 1.1, Z, top: TOP, pitch: .43, over: .75, cover: TILE });
gutter(S.front, 7.4, X + .75, main.eave, .75, [9, 19.75]); gutter(S.right, -Z - .75, Z + .75, main.eave, .75, [-5.8]); gutter(S.back, -X - .75, 9.6, main.eave, .75, [-19.7, 4]);

// ---- rooms with a rounded outer corner, each below its own small roof ----
for (const s of [-1, 1]) {
  const x0 = 6.2, x1 = 8.75, z1 = 7.55, r = .85, arc = arcPoints(x1 - r, z1 - r, r, 0, Math.PI / 2, 5), line = [[x0, z1], ...arc, [x1, Z]].map(([x, z]) => [x * s, z]), P = s > 0 ? line : line.reverse();
  for (let i = 1; i < P.length; i++) {
    const f = between(P[i - 1], P[i]), flatSide = f.L > 1;
    if (flatSide && Math.abs(P[i][1] - P[i - 1][1]) < .01) hall(f.f, 0, f.L, [{ ...tall, u: s > 0 ? .55 : f.L - .55, w: .8 }], TOP - .3); else hall(f.f, 0, f.L, [], TOP - .3);
  }
  const roof = hip(k.at(s * (x0 + x1) / 2, 5.6, Math.PI / 2), { X: z1 - 5.6, Z: (x1 - x0) / 2, top: TOP - .32, pitch: .3, over: .55, cover: { ...TILE, step: .5, rows: 1 } });
  k.box(s * 7.475 - .2, s * 7.475 + .2, roof.y, roof.y + .4, 5.6 + roof.x - .1, 5.6 + roof.x + .15, TILE.ridge);
}

// ---- porch: four dark red piers, white uprights between the outer pairs, broad ramped floor ----
{
  const x = 6.15, z1 = 12, f = sides(-x, x, -Z, z1), H = 4.05, side = shade(RED, .92);
  for (const s of [-1, 1]) {
    for (const [a, c] of [[x - .95, x], [2.65, 3.4]]) addBox(b, s < 0 ? -c : a, s < 0 ? -a : c, -3, H, z1 - .8, z1, RED);
    for (const u of [3.95, 4.4, 4.85]) addBox(b, s * u - .1, s * u + .1, .5, H, z1 - .55, z1 - .3, WHITE);
    addBox(b, s < 0 ? -5.2 : 3.4, s < 0 ? -3.4 : 5.2, -1.5, .5, z1 - .8, z1 - .05, side); for (const u of [3.8, 4.5]) shrub(b, s * u, z1 + .25, .42, .35, 0x4c6a35, Math.round(u * 5 + s + 9)); addBox(b, s < 0 ? -5 : 3.4, s < 0 ? -3.4 : 5, -1, .4, z1, z1 + .55, 0x9c6a4a);
    // Side of the porch: low wall and one more pier.
    addBox(b, s > 0 ? x - .3 : .04 - x, s > 0 ? x - .04 : .3 - x, -1.5, 1.15, z1 - 4.4, z1 - .8, side); addBox(b, s > 0 ? x - .5 : -x, s > 0 ? x : .5 - x, -1.5, H, z1 - 4.5, z1 - 3.9, RED);
  }
  bar(b, f.front, -x, x, H - .55, H, -.8, .06, RED); bar(b, f.front, -x + .1, x - .1, H - .42, H - .1, .06, .1, WHITE);
  for (const s of ['left', 'right']) bar(b, f[s], s === 'left' ? Z : -z1, s === 'left' ? z1 : -Z, H - .5, H, -.4, .04, RED);
  flat(b, rect(-x, x, Z, z1), H - .5, 0xb58455, { up: false }); // boarded ceiling
  for (const [u, v] of [[-3, 9.6], [0, 9.6], [3, 9.6]]) b.pushQuad(2, [u - .12, H - .52, v - .12], [u + .12, H - .52, v - .12], [u + .12, H - .52, v + .12], [u - .12, H - .52, v + .12], 0xf0e6c8);
  addBox(b, -x, x, -2.5, FLOOR, Z - .1, z1 - .02, 0xb9b8b2); b.pushQuad(0, [-2.65, 0, z1 + 1.9], [2.65, 0, z1 + 1.9], [2.65, FLOOR, z1 - .05], [-2.65, FLOOR, z1 - .05], 0xc3c2bb);
  for (const s of [-1, 1]) b.pushTri(0, ...(s > 0 ? [[2.65, 0, z1], [2.65, 0, z1 + 1.9], [2.65, FLOOR, z1]] : [[-2.65, 0, z1 + 1.9], [-2.65, 0, z1], [-2.65, FLOOR, z1]]), 0xa9a8a1);
  const red = { ...painted, row: 1.2 }, win = { ...tall, w: 1.05, wallHex: RED };
  wall(b, S.front, -6.2, 6.2, FLOOR, H, [...row([-4.6, -2.9, 2.9, 4.6], win), { kind: 'door', u: 0, y: FLOOR, w: 3, h: 2.95, leaves: 4, glass: .82, hex: 0x3b2c28, depth: .35, lit: 1 }], red);
  nameBoard(b, f.front, -3.02, 1.3, 3.2, .42, 0xb98d45, { marks: 5, d: 0, ink: 0x2e2018 });
  const roof = hip(k.at(0, 5.2, Math.PI / 2), { X: z1 - 5.2, Z: x, top: H, pitch: .43, over: .7, cover: TILE }); gutter(f.front, -x - .7, x + .7, roof.eave, .7, [-5.95, 5.95]);
  k.box(-.35, .35, roof.y, roof.y + .55, 5.2 + roof.x - .1, 5.2 + roof.x + .2, TILE.ridge);
}

// ---- left wing with the storey added later ----
{
  const x0 = -20.4, z0 = -13.8, z1 = 6.35, H2 = 7.35, W = sides(x0, WX, z0, z1), low = [-18.9, -17.35, -15.85, -14.3, -12.75], wide = { y: 5.1, w: 1.3, h: 1.75, cols: 2, rows: 2, frame: WOOD, depth: .18, lit: .15, wallHex: WHITE };
  const all = [[W.front, x0, WX, low, [-18.6, -16.7, -14.8, -12.9]], [W.left, z0, z1, [-11, -8, -5, -2, 1, 4], [-11, -7.5, -4, -.5, 3]], [W.back, -WX, -x0, [13.2, 15.8, 18.4], [13.2, 15.8, 18.4]], [W.right, -z1, -z0, [8, 11], [8, 11]]];
  for (const [f, a, c, L, U] of all) {
    hall(f, a, c, row(L, tall)); wall(b, f, a, c, TOP, H2, row(U, wide), render);
    bar(b, f, a - .25, c + .25, TOP - .35, TOP + .12, 0, .28, RED); b.pushQuad(0, f(a - .25, TOP - .35, 0), f(c + .25, TOP - .35, 0), f(c + .25, TOP - .35, .28), f(a - .25, TOP - .35, .28), shade(RED, .5));
    for (const u of U) bar(b, f, u - .72, u + .72, 5, 5.1, 0, .09, WOOD);
  }
  // Red corner strip with toothed edge towards the hall.
  for (let i = 0, y = FOOT; y < H2 - .3; i++, y += .3) { const w = i % 2 ? .42 : .3; bar(b, W.front, WX - w, WX + .03, y, y + .3, 0, .035, shade(RED, i % 2 ? 1 : 1.15)); }
  const roof = hip(k.at((x0 + WX) / 2, (z0 + z1) / 2, Math.PI / 2), { X: (z1 - z0) / 2, Z: (WX - x0) / 2, top: H2, pitch: .33, over: .65, cover: TILE });
  gutter(W.front, x0 - .65, WX + .65, roof.eave, .65, []); downpipe(b, W.front, x0 + .2, .2, H2 - .3, WOOD);
}
// Planted strip with field stones before the wing.
for (let i = 0; i < 6; i++) { addBox(b, -20 + i * 1.5, -18.8 + i * 1.5, -.6, .28 + (i % 3) * .06, 8.1, 8.55, shade(0x9b968b, .9 + (i % 4) * .06)); if (i % 2) shrub(b, -19.4 + i * 1.5, 7.5, .5, 0, 0x54703b, i + 2); }
panel(b, S.front, 8.95, 9.3, 1.9, 2.4, .02, 0x9b9f9f);

const MAP = -.0341;
await publish(k, {
  id: 'gwangyang-county-office', town: 'gwangyang', record: '79-0004440000000-36', name: '구 광양군청', en: 'Former Gwangyang County Office',
  ...anchor([34.975748, 127.586124], MAP, [0, -1], MAP),
  footprint: [[-20.8, -14.2], [-10.9, -14.2], [-10.9, -6.6], [20.6, -6.6], [20.6, 6.7], [9, 6.7], [9, 7.9], [6.5, 7.9], [6.5, 12.9], [-6.5, 12.9], [-6.5, 7.9], [-20.8, 7.9]],
  coll: [[-11.3, X, -Z, Z, 6], [-20.4, -11.3, -13.8, 6.35, 7.4], ...[-1, 1].flatMap(s => [[Math.min(s * 6.2, s * 8.75), Math.max(s * 6.2, s * 8.75), Z, 7.55, 4], [Math.min(s * 2.65, s * 6.15), Math.max(s * 2.65, s * 6.15), 11.2, 12, 4], [Math.min(s * 5.85, s * 6.15), Math.max(s * 5.85, s * 6.15), 7.5, 11.2, 1.15]]), [-6.15, 6.15, Z, 12, FLOOR], [-2.65, 2.65, 12, 13.9, .15]],
  documented: 'County office with a simple plan and a porch standing out from the middle of the front; one storey is registered, the storey over the left wing is a later addition. Porch, rounded rooms beside it, dark red foot, tall windows and roofs follow the photographs in the present white and red paint. Outline and heading from the regional map.',
  estimated: 'heights, the rear and the ends, the marks on the wooden board. The banner over the porch and the car park are left out.',
});
