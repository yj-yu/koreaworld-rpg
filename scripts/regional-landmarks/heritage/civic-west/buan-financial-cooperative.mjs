// Former Buan Financial Cooperative (colonial period, now a local history hall): one tall rendered storey with narrow barred
// windows in threes, a roof that breaks to a flatter pitch near the ridge, a white portal under a bowed teal canopy, and two
// later wings behind that stand on an open basement where the ground falls away.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { flat, prism, rect } from '../../../lib/modern-kit.mjs';
import { courses, plinth, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening, row } from '../modern-west/parts-openings.mjs';
import { downpipe, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, hip, slope } from '../modern-east/parts-roofs.mjs';
import { face } from './parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';
import { rockEdge } from './parts-yard.mjs';

const k = start(177), b = k.b, CREAM = 0xd9cfb4, BASE = 0xc4c3ba, TEAL = 0x3f9187, FRAME = 0x7d8787, X = 8.8, Z = 4.43, BAND = 1, TOP = 4.2, KNEE = [1.75, TOP + 1.72], PEAK = TOP + 2.42;
const render = { hex: CREAM, row: 1.1, run: 5, amount: .03, bond: 0 }, low = { hex: BASE, row: .5, run: 3, amount: .035, bond: 0, d: .05 };
const win = { y: 1.22, w: 1.08, h: 2.42, cols: 2, rows: 4, meet: .5, frame: FRAME, depth: .2, lit: .25, grille: 6 };
const METAL = { ...COVER.tin, step: .5, rows: 1, round: .08, lo: '#838c94', hi: '#98a1a8', ridge: '#737c84', under: '#8b8e86', edge: '#3f9187' };
const S = sides(-X, X, -Z, Z);

/** Rendered wall with the smooth light base course the whole building stands on. */
function side(f, a, c, openings, top = TOP) { wall(b, f, a, c, BAND, top, openings, render); courses(b, f, a, c, -.1, BAND, low); bar(b, f, a, c, BAND - .06, BAND + .02, 0, .09, shade(BASE, 1.08)); }

// ---- main hall: three windows on each side of the portal, four in the gable end towards the lawn ----
side(S.front, -X, X, row([-7.35, -5.45, -3.55, 3.55, 5.45, 7.35], win));
side(S.right, -Z, Z, row([-3.2, -1.1, 1.1, 3.2], { ...win, w: .95 }));
side(S.left, -Z, Z, row([-2.55, 2.55], { ...win, w: 1.3 }));
side(S.back, -X, X, row([1.6, 3.3 - 6], win));
plinth(b, -X, X, -Z, Z, .1, 0x9b978d, { lip: .06 });
const OVER = .42, eave = TOP + .12 - OVER * .62, xe = X + .35;
for (const s of [1, -1]) {
  const at = (u, y, z) => [s * u, y, s * z], cover = { ...METAL };
  slope(k, at(-xe, eave, Z + OVER), at(xe, eave, Z + OVER), at(-xe, KNEE[1], KNEE[0]), at(xe, KNEE[1], KNEE[0]), cover);
  slope(k, at(-xe, KNEE[1], KNEE[0]), at(xe, KNEE[1], KNEE[0]), at(-xe, PEAK, 0), at(xe, PEAK, 0), { ...cover, edge: '#838c94' });
  // Teal bargeboards follow the broken line of both gables; gutters along the eaves.
  for (const e of [-1, 1]) for (const [p, q] of [[[eave, Z + OVER], [KNEE[1], KNEE[0]]], [[KNEE[1], KNEE[0]], [PEAK, 0]]]) k.beam([e * (xe - .02), q[0] - .13, s * q[1]], [e * (xe - .02), p[0] - .13, s * p[1]], .09, .3, '#3f9187', { ends: '' });
  bar(b, s > 0 ? S.front : S.back, -xe, xe, eave - .16, eave - .01, OVER - .06, OVER + .08, 0x4a8f86);
}
k.beam([-xe, PEAK + .04, 0], [xe, PEAK + .04, 0], .36, .12, METAL.ridge, { ends: 'both' });
for (const f of [S.left, S.right]) {
  face(b, f, [[-Z, TOP], [Z, TOP], [KNEE[0], KNEE[1] - .1], [0, PEAK - .1], [-KNEE[0], KNEE[1] - .1]], 0, shade(CREAM, .97));
  bar(b, f, -Z, Z, TOP - .03, TOP + .03, 0, .02, shade(CREAM, .8)); // shadow joint at the wall head
  bar(b, f, -.28, .28, TOP + 1.05, TOP + 1.6, 0, .05, shade(CREAM, .85)); for (let i = 0; i < 4; i++) panel(b, f, -.2, .2, TOP + 1.11 + i * .115, TOP + 1.18 + i * .115, .06, 0x3b3a35);
}
for (const u of [-8.55, -2.35, 2.35, 8.55]) downpipe(b, S.front, u, .1, eave - .1, 0x8d9491);

// ---- portal: a white frame before the wall, barred glazed doors, bowed ribbed canopy ----
{
  const f = S.front, W = 1.95, D = .42, WHITE = 0xdedcd2, H = 3.25;
  for (const s of [-1, 1]) { bar(b, f, s < 0 ? -W : 1.3, s < 0 ? -1.3 : W, -.1, H, 0, D, WHITE); bar(b, f, s < 0 ? -W - .04 : 1.26, s < 0 ? -1.26 : W + .04, -2.5, .35, 0, D + .05, shade(BASE, .9)); panel(b, f, s < 0 ? -1.75 : 1.5, s < 0 ? -1.5 : 1.75, 1.1, 2.5, D + .01, shade(WHITE, .9)); }
  bar(b, f, -W, W, 2.85, H, 0, D, WHITE);
  drawOpening(b, f, { kind: 'door', u: 0, y: .22, w: 2.6, h: 2.63, leaves: 4, glass: .62, hex: 0x3f8f98, lit: .5, depth: .02, d: .16, wallHex: WHITE });
  // Plan of the canopy: a flat arc from wall to wall of the portal.
  const n = 10, bow = r => Array.from({ length: n + 1 }, (_, i) => { const t = -1 + 2 * i / n; return [t * (W + .3) * r, Z + (.62 + .62 * Math.sqrt(1 - .85 * t * t)) * r]; }), P = [[-W - .3, Z], ...bow(1), [W + .3, Z]].reverse();
  prism(b, P, H - .02, H + .98, TEAL, { bottom: true, roofHex: 0x5d8d86 });
  bow(1).slice(1).forEach(([x, z], i) => { const [u, v] = bow(1)[i], l = Math.hypot(x - u, z - v), nx = -(z - v) / l, nz = (x - u) / l; for (const t of [.25, .75]) { const p = [u + (x - u) * t + nx * .02, v + (z - v) * t + nz * .02]; addStrut(b, [p[0], H + .1, p[1]], [p[0], H + .86, p[1]], .022, shade(TEAL, 1.2)); } for (const y of [H, H + .93]) addStrut(b, [u, y, v], [x, y, z], .045, shade(TEAL, .8)); });
  steps(b, { u: 0, w: 2.7, edge: Z + D + .06, y0: 0, y1: .2, n: 1, tread: .5, hex: 0x9c978c });
  // Iron bars before the glass.
  for (let i = 0; i < 9; i++) bar(b, f, -1.18 + i * .295 - .012, -1.18 + i * .295 + .012, 1.25, 2.72, .24, .27, 0x4b5556);
}

// ---- wings behind: rendered like the hall, hipped roofs a step lower, basement openings where the ground is lower ----
const H2 = 3.95, pane = { ...win, y: 1.35, w: 1, h: 1.95, rows: 3, grille: 0 };
for (const [a, c, z0, outer, inner] of [[-8.6, -.2, -19, [-17.6, -16.1, -13.6, -8, -6.1], [6.6, 10.4, 14.8]], [3.6, 8.5, -13.4, [-11.6, -9.2, -6.6], [6.6, 10.4]]]) {
  const T = sides(a, c, z0, -Z), west = a < 0;
  wall(b, west ? T.left : T.right, west ? z0 : Z, west ? -Z : -z0, .5, H2, (west ? outer : outer.map(z => -z)).map(u => ({ u, ...pane })), render);
  wall(b, west ? T.right : T.left, west ? Z : z0, west ? -z0 : -Z, .5, H2, (west ? inner : inner.map(z => -z)).map(u => ({ u, ...pane })), render);
  wall(b, T.back, -c, -a, .5, H2, row(west ? [1.9, 4.4, 6.9] : [-6.9, -5.1], pane), render);
  // Light basement storey with garage-like openings towards the back.
  const cellar = { hex: 0xb9b5a8, row: .6, run: 3.4, amount: .04, bond: 0, d: .04 };
  courses(b, T.left, z0, -Z, -3.4, .5, cellar); courses(b, T.right, Z, -z0, -3.4, .5, cellar); courses(b, T.back, -c, -a, -3.4, .5, cellar);
  for (const f of [T.left, T.right, T.back]) { const [u0, u1] = f === T.left ? [z0, -Z] : f === T.right ? [Z, -z0] : [-c, -a]; bar(b, f, u0, u1, .44, .56, 0, .1, shade(BASE, 1.05)); }
  const z1 = -1.9;
  hip(k.at((a + c) / 2, (z0 + z1) / 2, Math.PI / 2), { X: (z1 - z0) / 2, Z: (c - a) / 2, top: H2, pitch: west ? .34 : .4, over: .14, cover: METAL });
}
{
  // Side door of the west wing with its canopy and the flight that runs down along the wall.
  const f = (u, y, d = 0) => [-8.6 - d, y, u], zd = -11.2;
  drawOpening(b, f, { kind: 'door', u: zd, y: .55, w: 1, h: 2.1, leaves: 1, glass: .4, hex: TEAL, depth: .02, d: .05, wallHex: CREAM });
  bar(b, f, zd - .8, zd + .8, 2.95, 3.07, 0, .9, 0xb0a88f);
  for (let i = 0; i < 7; i++) addBox(b, -9.75, -8.62, -3, .55 - i * .21, zd + .6 + i * .3 - (i ? 0 : 1.3), zd + .9 + i * .3, jitter(b, 0xb3afa3, .04));
  for (const u of [-17.2, -14.6]) panel(b, f, u - .85, u + .85, -1.2, .3, .06, 0x2d2b28);
  addStrut(b, [-9.7, .5, zd - .6], [-9.7, 1.45, zd - .6], .03, 0x8d9491); addStrut(b, [-9.7, 1.45, zd - .6], [-9.7, 1.45, zd + .8], .03, 0x8d9491); addStrut(b, [-9.7, 1.45, zd + .8], [-9.7, .2, zd + 2.6], .03, 0x8d9491);
}

// Red brick yard wall on field stones along the west gable, paved strip and shrubs along the street and the lawn.
courses(b, (u, y, d = 0) => [-10.6 - d, y, u], -7.6, 2.6, .35, 1.7, { hex: 0x8c4a3a, row: .27, run: 1.6, amount: .1 }); courses(b, (u, y, d = 0) => [-10.4 + d, y, -u], -2.6, 7.6, .35, 1.7, { hex: 0x8c4a3a, row: .27, run: 1.6, amount: .1 });
for (const z of [-7.6, -4.2, -.8, 2.6]) addBox(b, -10.7, -10.3, -3, 1.85, z - .2, z + .2, 0x7f4233); addBox(b, -10.66, -10.34, 1.7, 1.78, -7.6, 2.6, 0x9d988c); addBox(b, -10.75, -10.25, -3, .35, -7.7, 2.7, 0x8f887a);
rockEdge(b, [[-10.95, -7.4], [-10.95, 2.4]], { h: .3, size: .8, seed: 9 });
flat(b, rect(-X, X, Z + .08, Z + 1.7), .035, 0x9a5c50); addBox(b, -X, X, -1.5, .03, Z + .1, Z + 1.7, 0x8b5449);
for (let i = 0; i < 6; i++) shrub(b, X + .75, 3.4 - i * 1.35, .42 + b.rng() * .25, 0, i % 2 ? 0x55703f : 0x66793f, i + 51);
plaque(b, 7.4, Z + 1.1);

const MAP = .03;
await publish(k, {
  id: 'buan-financial-cooperative', town: 'buan', record: '79-0001770000000-35', name: '구 부안금융조합', en: 'Former Buan Financial Cooperative',
  ...anchor([35.731109, 126.733473], MAP, [-.9, .03], MAP + Math.PI),
  footprint: [[-10.9, -8], [-9.9, -8], [-9.9, -19.6], [.3, -19.6], [.3, -14], [9.2, -14], [9.6, 5], [-10.9, 5]],
  coll: [[-X, X, -Z, Z, 6.6], [-8.6, -.2, -19, -Z, 5.4], [3.6, 8.5, -13.4, -Z, 5], [-10.7, -10.3, -7.7, 2.7, 1.8], [-1.95, 1.95, Z, Z + .45, 3.2]],
  documented: 'Cooperative office of the colonial period, one storey, 155.93 m2 without the additions, plan open to the rear like the letter U, entrance in the middle of the front, today the Buan history and culture hall. Broken roof line, windows in threes, base course, portal and teal canopy follow the photographs, the grey sheet roof the latest of them. Outline (17.6 x 8.9 m with two rear wings) and heading from the regional map; the front faces Dangsan-ro.',
  estimated: 'heights, the inner sides and rear of the wings, basement openings, yard wall.',
});
