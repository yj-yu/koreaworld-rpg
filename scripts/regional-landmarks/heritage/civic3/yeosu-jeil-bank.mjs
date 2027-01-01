// Former bank branch in Yeosu, built before 1942 for the Joseon Siksan Bank: a white block of painted masonry on a stone base, a loggia
// of five tall bays between four square piers, slit windows beside it, a deep eaves cornice and an entrance with an inscribed lintel.
import { addBox, addStrut, bar, shade, steps } from '../../../lib/honam-kit.mjs';
import { flat, parapet, rect } from '../../../lib/modern-kit.mjs';
import { courses, cornice, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { blockBase } from '../schools-west/parts-walls.mjs';
import { grille, tablet } from './parts-bank.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(41), b = k.b, WHITE = 0xd3d4d3, TRIM = 0xe0e1df, BASE = 0x9a8873, DARK = 0x3a3f42, X = 10.5, Z = 8.25, FLOOR = 1.05, EAVE = 8.7, TOP = 10;
const LOG = 6.3, HEAD = 6.75, DEEP = 1.15, S = sides(-X, X, -Z, Z), masonry = { hex: WHITE, row: .38, run: 2.6, amount: .035, bond: .045 };
const slit = { y: 1.75, w: .62, h: 4.75, cols: 1, rows: 4, frame: DARK, depth: .42, lit: .15 };

/** Wide splayed frame round a window, with a sill. */
const surround = (f, o, t = .2) => {
  const a = o.u - o.w / 2, c = o.u + o.w / 2;
  for (const s of [a - t, c]) bar(b, f, s, s + t, o.y, o.y + o.h + t, 0, .035, TRIM);
  bar(b, f, a, c, o.y + o.h, o.y + o.h + t, 0, .035, TRIM); bar(b, f, a - t, c + t, o.y - .14, o.y, 0, .12, TRIM);
};

// ---- long front: slits, loggia with its own back wall ----
{
  const f = S.front, ends = row([-8.35, 8.35], slit), hole = [-LOG, LOG, FLOOR, HEAD], pier = .62, bay = (LOG * 2 - pier * 4) / 5;
  for (const [a, c, O] of [[-X, -LOG, ends.slice(0, 1)], [LOG, X, ends.slice(1)]]) wall(b, f, a, c, FLOOR, EAVE, O, masonry);
  for (const o of ends) { surround(f, o); grille(b, f, o.u - o.w / 2, o.u + o.w / 2, o.y, o.y + .9, { d: -.12, step: .3, band: .28, hex: 0x5a6063 }); }
  courses(b, f, -LOG, LOG, HEAD, EAVE, masonry);
  const U = Array.from({ length: 5 }, (_, i) => -LOG + bay / 2 + i * (bay + pier)), back = (u, y, d) => f(u, y, d - DEEP);
  const low = { y: 1.75, w: 1.15, h: 2.3, cols: 2, rows: 3, frame: DARK, depth: .14, lit: .25 }, high = { ...low, y: 4.85, h: 1.45, rows: 2 };
  wall(b, back, -LOG, LOG, FLOOR, HEAD, [...row(U.filter((_, i) => i !== 2), low), { kind: 'door', u: 0, y: FLOOR, w: 1.4, h: 2.9, leaves: 2, glass: .7, hex: 0x4b4640, lit: 1 }, ...row(U, high)], { ...masonry, hex: shade(WHITE, .93) });
  bar(b, back, -LOG, LOG, 4.3, 4.6, 0, .1, TRIM);
  for (const u of U.slice(1).map((v, i) => (v + U[i]) / 2)) {
    addBox(b, u - pier / 2, u + pier / 2, FLOOR, HEAD, Z - .72, Z, TRIM); addBox(b, u - pier / 2 - .06, u + pier / 2 + .06, FLOOR, FLOOR + .3, Z - .78, Z + .05, shade(TRIM, .93));
  }
  for (const s of [-1, 1]) { const q = [[s * LOG, FLOOR, Z], [s * LOG, FLOOR, Z - DEEP], [s * LOG, HEAD, Z - DEEP], [s * LOG, HEAD, Z]]; b.pushQuad(0, ...(s < 0 ? q : q.reverse()), shade(WHITE, .86)); }
  flat(b, rect(hole[0], hole[1], Z - DEEP, Z), HEAD, shade(WHITE, .7), { up: false }); flat(b, rect(hole[0], hole[1], Z - DEEP, Z), FLOOR + .01, 0x8d877d);
  bar(b, f, -LOG - .25, LOG + .25, HEAD + .1, HEAD + .24, 0, .1, TRIM); bar(b, f, -LOG - .1, LOG + .1, HEAD, HEAD + .1, 0, .05, TRIM);
  steps(b, { u: 0, w: 2.6, edge: Z + .1, y0: -.5, y1: FLOOR, n: 8, tread: .3, hex: BASE });
}

// ---- short front with the entrance near the corner, windows in two rows ----
{
  const f = S.right, near = v => v - Z, low = { y: 1.75, w: .95, h: 2.75, cols: 2, rows: 4, frame: DARK, depth: .34, lit: .25 }, high = { ...low, y: 5.5, h: 1.75, rows: 2 };
  const L = [7.3, 10.5, 13.1].map(v => ({ ...low, u: near(v), w: v > 7.5 ? .8 : 1 })), H = [2.9, 7.3, 10.5, 13.1, 15.35].map(v => ({ ...high, u: near(v), w: v > 15 ? .5 : v > 7.5 ? .8 : 1 }));
  const door = { kind: 'door', u: near(2.9), y: FLOOR, w: 1.55, h: 3, leaves: 2, glass: .75, hex: 0x4b4640, depth: .5, lit: 1 };
  wall(b, f, -Z, Z, FLOOR, EAVE, [...L, ...H, door], masonry);
  for (const o of [...L, ...H]) surround(f, o, .17);
  for (const o of L) grille(b, f, o.u - o.w / 2, o.u + o.w / 2, o.y, o.y + .75, { d: -.1, step: .32, band: .24, hex: 0x5a6063 });
  const u = door.u; for (const s of [-1, 1]) bar(b, f, u + s * 1 - .22, u + s * 1 + .22, FLOOR, 4.1, 0, .16, TRIM);
  bar(b, f, u - 1.22, u + 1.22, 4.05, 4.75, 0, .2, TRIM); bar(b, f, u - 1.4, u + 1.4, 4.75, 4.92, 0, .42, TRIM); tablet(b, f, u, 4.18, 1.9, .42, 6, { hex: shade(TRIM, .97), ink: 0x7d7e7b, d: .2, out: .015 });
  steps(b, { u: -u, w: 2.6, edge: X + .1, y0: -.3, y1: FLOOR, n: 7, tread: .3, dir: 'x+', hex: BASE });
}
// Quiet sides towards the neighbours.
wall(b, S.back, -X, X, FLOOR, EAVE, row([-7.5, -3.5, .5, 4.5, 8], { ...slit, y: 5.3, w: .9, h: 1.6, rows: 2, depth: .25 }), masonry);
wall(b, S.left, -Z, Z, FLOOR, EAVE, row([-5, 0, 5], { ...slit, y: 1.9, w: .9, h: 2.4, rows: 3, depth: .25 }), masonry);
for (const [f, h] of [[S.front, X], [S.right, Z], [S.back, X], [S.left, Z]]) {
  blockBase(b, f, -h, h, -.9, FLOOR, BASE, { row: .48, len: 1.7, out: .12, amount: .1 }); bar(b, f, -h, h, FLOOR - .02, FLOOR + .14, 0, .08, TRIM);
  // Eaves: a row of small blocks, a deep slab, the upright band of the parapet above it.
  cornice(b, f, -h, h, EAVE - .3, { h: .16, out: .12, hex: TRIM, lap: .12 }); cornice(b, f, -h, h, EAVE, { h: .2, out: .55, hex: TRIM, block: .42, blockH: .15 });
  b.pushQuad(0, f(-h - .55, EAVE, 0), f(h + .55, EAVE, 0), f(h + .55, EAVE, .55), f(-h - .55, EAVE, .55), shade(TRIM, .7));
  bar(b, f, -h - .42, h + .42, EAVE + .2, TOP - .12, 0, .42, WHITE); bar(b, f, -h - .5, h + .5, TOP - .12, TOP, 0, .5, TRIM);
}
parapet(b, rect(-X - .42, X + .42, -Z - .42, Z + .42), TOP - .5, .5, WHITE, { t: .55, copeHex: TRIM });
flat(b, rect(-X, X, -Z, Z), TOP - .45, 0x9b9c99);
// Chimney on the parapet of the entrance side: square shaft, four openings below a slab.
{
  const c = X + .1, z = Z - 11.6; addBox(b, c - .42, c + .42, EAVE + .2, TOP + .75, z - .5, z + .5, WHITE);
  for (const [p, q] of [[-.36, -.42], [.36, -.42], [-.36, .42], [.36, .42], [0, .42], [0, -.42]]) addBox(b, c + p - .06, c + p + .06, TOP + .75, TOP + 1.1, z + q - .07, z + q + .07, WHITE);
  addBox(b, c - .3, c + .3, TOP + .75, TOP + 1.08, z - .34, z + .34, 0x2d2c2b); addBox(b, c - .52, c + .52, TOP + 1.1, TOP + 1.24, z - .6, z + .6, TRIM, 0, { bottom: true });
}
for (const [f, u] of [[S.front, -6.85], [S.front, 6.85], [S.right, -7.95], [S.right, 3.35]]) downpipe(b, f, u, .2, EAVE - .45, 0x8f9391);
for (const x of [-7.4, 7.2]) addStrut(b, [x, TOP - .4, 3], [x, TOP + 1.6, 3], .03, 0x9a9d9c);

const MAP = -.3068;
await publish(k, {
  id: 'yeosu-jeil-bank', town: 'yeosu', record: '79-0001700000000-36', name: '구 제일은행 여수지점', en: 'Former Jeil Bank, Yeosu Branch',
  ...anchor([34.740838, 127.735536], MAP, [-1.6, -.25], MAP),
  footprint: [[-10.8, -8.6], [10.8, -8.6], [10.8, 8.6], [-10.8, 8.6]],
  coll: [[-X, X, -Z, Z - DEEP, TOP], [-X, -LOG, Z - DEEP, Z, TOP], [LOG, X, Z - DEEP, Z, TOP], [-LOG, LOG, Z - DEEP, Z + .1, FLOOR]],
  documented: 'Bank of the Japanese colonial period, built before 1942, one storey with a mezzanine, 410.57 m2; the engraved name of the Joseon Siksan Bank above the entrance is named in the record and shown as unreadable marks. Loggia, slits, cornice, chimney and entrance side follow the photographs, the outline follows the regional map.',
  estimated: 'that the long front faces the street in the south and the entrance the one in the east (read from the photographs, the slope and the streets), heights, the wall behind the piers, the two sides without a photograph. All company signs are left out.',
});
