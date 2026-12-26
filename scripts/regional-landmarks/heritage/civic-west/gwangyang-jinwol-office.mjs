// Former Jinwol township office, Gwangyang (1950s): a low white hall under a grey hipped roof whose entrance is a tall portal
// of cast blocks: stepped piers, three round mouldings, a fluted lintel and a pediment with an upright name panel.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { cornice, plinth, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { blockPier, drops, face, nameBoard, slab } from './parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(58), b = k.b, WHITE = 0xe8e6df, CAST = 0xb4b1a8, WOOD = 0x7a4430, X = 9.1, Z = 4.17, FLOOR = .5, TOP = 3.9, PX = 2;
const render = { hex: WHITE, row: 1.15, run: 6, amount: .025, bond: 0 };
const win = { y: 1.35, w: 1.2, h: 1.85, cols: 2, rows: 3, frame: WOOD, depth: .16, lit: .2, sill: { h: .1, hex: 0xc9c6bc, out: .09 } };
const S = sides(-X, X, -Z, Z);

// ---- hall: five windows left of the portal, three to its right ----
wall(b, S.front, -X, X, FLOOR, TOP, [...row([-8.05, -6.35, -4.65, -2.95, -1.25], win), ...row([5.1, 6.65, 8.2], { ...win, w: 1.1 })], render);
wall(b, S.back, -X, X, FLOOR, TOP, [...row([-7.4, -4.9, -2.4, 2.6, 5.1, 7.6], win), { u: 0, y: FLOOR, w: 1, h: 2.15, kind: 'door', leaves: 1, hex: WOOD, glass: .4 }], render);
wall(b, S.left, -Z, Z, FLOOR, TOP, row([-2.4, 0, 2.4], win), render);
wall(b, S.right, -Z, Z, FLOOR, TOP, row([2.6], win), render);
plinth(b, -X, X, -Z, Z, FLOOR, 0xa9a69c, { lip: .05 });
for (const [f, h] of [[S.front, X], [S.back, X], [S.left, Z], [S.right, Z]]) {
  bar(b, f, -h, h, 1.02, 1.12, 0, .035, shade(WHITE, .9));
  cornice(b, f, -h, h, TOP - .2, { h: .2, out: .14, hex: 0xd9d6cc });
}
const METAL = { ...COVER.tin, step: .45, rows: 1, round: .05, lo: '#7d8288', hi: '#92979c', ridge: '#6d7277', under: '#cfcabc', edge: '#5e6368' };
hip(k, { X, Z, top: TOP, pitch: .42, over: .32, cover: METAL });
for (const x of [-8.85, 8.85]) downpipe(b, S.front, x, .2, TOP - .35, 0x5a4a40);

// ---- portal ----
{
  const f = (u, y, d) => S.front(PX + u, y, d + .22), Y = v => FLOOR + v, R = 2.02, TUBE = [3.62, 3.82, 4.02];
  bar(b, S.front, PX - R, PX + R, -3, Y(4.52), 0, .22, shade(CAST, .8)); // body that carries the portal out past the eave
  for (const s of [-1, 1]) blockPier(b, f, s * 1.45, 1.14, [-3, Y(.72), Y(4.1), Y(4.52)], CAST, { out: .42, row: .43 });
  // Pediment wall: rises above the eave, so it has a rear face and a coping.
  const top = [[-R, Y(4.52)], [R, Y(4.52)], [R, Y(4.66)], [0, Y(5.3)], [-R, Y(4.66)]];
  slab(b, f, top, -.35, .34, CAST, { back: true });
  slab(b, (u, y, d) => f(u, y, d), [[-.9, Y(2.55)], [.9, Y(2.55)], [.9, Y(4.52)], [-.9, Y(4.52)]], -.35, .2, shade(CAST, .92), { back: true });
  for (const s of [-1, 1]) {
    const q = s < 0 ? [[-R - .06, Y(4.62)], [0, Y(5.27)], [0, Y(5.42)], [-R - .06, Y(4.76)]] : [[0, Y(5.27)], [R + .06, Y(4.62)], [R + .06, Y(4.76)], [0, Y(5.42)]];
    slab(b, f, q, -.4, .44, jitter(b, CAST, .06));
    // Sunk field beside the name panel, then the three round mouldings.
    face(b, f, s < 0 ? [[-.86, Y(4.2)], [-.36, Y(4.2)], [-.36, Y(5)], [-.86, Y(4.86)]] : [[.36, Y(4.2)], [.86, Y(4.2)], [.86, Y(4.86)], [.36, Y(5)]], .345, shade(CAST, .8));
    for (const y of TUBE) addStrut(b, f(s * .32, Y(y), .22), f(s * .88, Y(y), .22), .105, jitter(b, CAST, .06));
  }
  slab(b, f, [[-.32, Y(3.46)], [.32, Y(3.46)], [.32, Y(5.12)], [0, Y(5.22)], [-.32, Y(5.12)]], .2, .45, shade(CAST, 1.04));
  panel(b, f, -.17, .17, Y(3.62), Y(5), .456, shade(CAST, .84));
  for (let i = 0; i < 6; i++) { const y = Y(3.68 + i * .22); for (const [p, w] of [[.02, .11], [.08, .08], [.14, .11]]) panel(b, f, -w, w, y + p, y + p + .025, .462, 0x6b675e); panel(b, f, -.012, .012, y + .02, y + .16, .464, 0x6b675e); }
  // Lintel with flutes between two flat bands.
  bar(b, f, -.9, .9, Y(3.28), Y(3.48), .2, .36, CAST); bar(b, f, -.9, .9, Y(2.62), Y(2.8), .2, .34, shade(CAST, 1.08));
  drops(b, f, -.88, .88, Y(3.26), { h: .34, w: .1, step: .16, out: .1, hex: CAST, d: .2 });
  // Red panelled double door with a glazed top light.
  const D = .06, RED = 0x9c4a40; panel(b, f, -.03, .03, Y(0), Y(2.06), D - .01, 0x3a201c);
  for (const s of [-1, 1]) bar(b, f, s > 0 ? .82 : -.9, s > 0 ? .9 : -.82, Y(0), Y(2.62), 0, .16, shade(RED, .75));
  bar(b, f, -.82, .82, Y(2.06), Y(2.14), D, D + .06, shade(RED, .75)); panel(b, f, -.82, .82, Y(2.14), Y(2.62), D, shade(RED, .9)); panel(b, f, -.2, .74, Y(2.2), Y(2.56), D + .012, 0xc9c2a6, 2);
  for (const s of [-1, 1]) {
    panel(b, f, s > 0 ? .01 : -.82, s > 0 ? .82 : -.01, Y(0), Y(2.06), D, RED);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const u = (s > 0 ? .07 : -.76) + i * .37, y = Y(.1 + j * .48); bar(b, f, u, u + .31, y, y + .41, D, D + .025, jitter(b, RED, .07)); }
    bar(b, f, s * .06 - .02, s * .06 + .02, Y(.95), Y(1.15), D, D + .07, 0x35302c);
  }
  steps(b, { u: PX, w: 1.9, edge: Z + .32, y0: 0, y1: FLOOR, n: 3, tread: .34, hex: 0x99968c });
  nameBoard(b, f, 0, Y(2.64), Y(2.78), 1, 0x9fb9b4, { marks: 1, d: .34, ink: 0x4c5a56 });
}

// ---- side room at the right end, standing forward, three windows ----
{
  const x1 = 14.3, z0 = -.45, z1 = 6.6, H = 3.35, A = sides(X, x1, z0, z1), cx = (X + x1) / 2, cz = (z0 + z1) / 2, W = (x1 - X) / 2, D = (z1 - z0) / 2;
  wall(b, A.front, X, x1, FLOOR, H, row([X + 1.05, cx, x1 - 1.05], { ...win, w: 1.05, h: 1.6, y: 1.3 }), render);
  wall(b, A.right, -z1, -z0, FLOOR, H, row([-4.9, -1.9], { ...win, w: 1.2, h: 1.2, y: 1.6, rows: 2 }), render);
  wall(b, A.left, Z, z1, FLOOR, H, [{ u: 5.45, y: FLOOR, w: .95, h: 2.1, kind: 'door', leaves: 1, hex: WOOD, glass: .45 }], render);
  wall(b, A.back, -x1, -X, FLOOR, H, [], render);
  plinth(b, X, x1, z0, z1, FLOOR, 0xa9a69c, { lip: .05 });
  for (const [f, a, c] of [[A.front, X, x1], [A.right, -z1, -z0], [A.left, Z, z1], [A.back, -x1, -X]]) cornice(b, f, a, c, H - .22, { h: .26, out: .3, hex: 0xdedbd1 });
  hip(k.at(cx, cz, Math.PI / 2), { X: D, Z: W, top: H, pitch: .3, over: .42, cover: METAL });
}

// Forecourt: brick kerb with clipped shrubs along the wall, the record stone and a paved apron.
for (const [a, c] of [[-X, PX - 1.35], [PX + 1.35, X - .3]]) {
  addBox(b, a, c, -2, .22, Z + 1.25, Z + 1.37, 0x8a4b3c); addBox(b, a, c, -2, .12, Z + .1, Z + 1.25, 0x6a5743);
  const n = Math.round((c - a) / 1.7);
  for (let i = 0; i < n; i++) shrub(b, a + (c - a) * (i + .5) / n, Z + .72, .36 + b.rng() * .14, .1, i % 3 ? 0x4c6638 : 0x6d7b43, i + 5);
}
flat(b, rect(PX - 1.3, PX + 1.3, Z + 1.1, Z + 3.4), .03, 0x8f8c84);
plaque(b, -.2, Z + 2.2);

const MAP = -.6872;
await publish(k, {
  id: 'gwangyang-jinwol-office', town: 'gwangyang', record: '79-0007390000000-36', name: '광양 구 진월면사무소', en: 'Former Jinwol Township Office, Gwangyang',
  ...anchor([34.978714, 127.758375], MAP, [.8, 2.13], MAP),
  footprint: [[-9.7, -4.8], [15.2, -4.8], [15.2, 7.5], [8.6, 7.5], [8.6, 4.9], [-9.7, 4.9]],
  coll: [[-X, X, -Z, Z, 5], [PX - 2.05, PX + 2.05, Z, Z + .7, 5.8], [X, 14.3, -.45, 6.6, 4]],
  documented: 'Small office of the 1950s, one storey, 151.97 m2 without the added room, timber roof trusses, the entrance composed as an ornamental portal; windows, portal and the added room at the right follow the photographs. Place, heading and front from the regional map, where the hall is drawn a little smaller than the documented area, which was used.',
  estimated: 'heights, the rear and the ends, the marks on the name panel, planting.',
});
