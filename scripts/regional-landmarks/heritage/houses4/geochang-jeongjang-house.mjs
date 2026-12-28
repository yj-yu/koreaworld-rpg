// Western style farm house at Jeongjang-ri, Geochang (1947): a steep broken roof against the snow with red verges and finials, gable
// ends of grey render, a flat roofed front room that carries a balcony, a dormer that opens on to it, a low kitchen wing behind.
import { lathe } from '../../../lib/modern-kit.mjs';
import { chimney } from '../schools-west/parts-roofs.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { broadTree } from '../civic-east/parts-garden.mjs';
import { door, sash } from '../modern-east/parts-openings.mjs';
import { COVER, gable, pent } from '../modern-east/parts-roofs.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { gambrel } from '../schools3/parts-gambrel.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { edges, ring } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(77), b = k.b, X = 5.25, Z = 4.25, FLOOR = .4, GREY = 0x8f887b, OCHRE = '#c2a56f', PALE = '#d8d3c6', RED = 0xc9553b, WHITE = '#e2dfd6', DARK = '#45372f';
const LINE = [[0, 8.05], [1.95, 6.7], [3.85, 3.95], [4.95, 2.45]], roofAt = s => { const i = Math.max(1, LINE.findIndex(p => p[0] >= Math.abs(s) - 1e-6)), [a, ya] = LINE[i - 1], [c, yc] = LINE[i]; return ya + (yc - ya) * (Math.abs(s) - a) / (c - a); };
const SHEET = { ...COVER.tin, step: .9, rows: 2, round: .06, lo: '#2c5b49', hi: '#35694f', ridge: '#c9553b', under: '#a9a293', edge: '#c9553b', rw: .14, rh: .1 };
const at = f => (u, y, d) => f.w([u, y, d]);

// ---- main body: low side walls, gable ends that follow the broken line of the roof ----
gambrel(b, -X - .45, X + .45, LINE, { hex: 0x2f614d, step: .95, rib: .018, thick: .17, soffit: 0xa9a293, verge: [RED, 0xd3cec1], gutter: 0x8c4636 });
for (const s of [1, -1]) for (const [d, y] of [[1, 7.36], [2.9, 5.32], [3.4, 4.6]]) k.beam([-X - .44, y + .03, s * d], [X + .44, y + .03, s * d], .05, .03, '#28503f', { ends: '' }); // lap lines of the sheets
k.beam([-X - .5, 8.12, 0], [X + .5, 8.12, 0], .2, .14, '#c9553b', { ends: 'both' });
for (const s of [-1, 1]) lathe(b, s * (X + .38), 0, [[.13, 8.15], [.13, 8.28], [.06, 8.34], [.15, 8.48], [.15, 8.56], [.05, 8.68], [.01, 8.95]], '#c9553b', { sides: 8 });
const [front, right, back, left] = edges(k, ring(-X, X, -Z, Z));
for (const f of [front, back]) { f.box(0, f.L, FLOOR, roofAt(Z) - .1, -.2, 0, OCHRE, { skip: 'nbt' }); f.box(-.05, f.L + .05, -3.2, FLOOR, -.2, .05, '#8c8579', { skip: 'n' }); }
for (const f of [left, right]) {
  const P = [[0, FLOOR], [2 * Z, FLOOR], ...[Z, 3.85, 1.95, 0, -1.95, -3.85, -Z].map(s => [Z + s, roofAt(s) - .15])]; face(b, at(f), P, 0, GREY);
  f.box(-.05, f.L + .05, -3.2, FLOOR, -.2, .05, '#7f786c', { skip: 'n' }); f.box(0, f.L, 3.05, 3.17, 0, .035, '#9c9587', { skip: 'new' });
  for (const [u, w] of [[0, .34], [f.L - .34, .34]]) f.box(u, u + w, FLOOR, 2.9, 0, .06, '#a39c8f', { skip: 'nb' });
}
// Windows of the ends in broad pale borders: two or three below, a wide one above, a small one under the ridge.
const look = { hex: WHITE, border: .16, depth: .07, rows: 2, rail: 0 };
for (const [f, m] of [[left, 1], [right, -1]]) {
  sash(f, Z, 4.05, 1.75, 1.25, { ...look, cols: 3, lit: m > 0, hex: PALE, sill: PALE }); sash(f, Z, 6.15, .62, .85, { ...look, cols: 1, hex: PALE, sill: PALE });
  for (const u of [-2.95, 2.75]) sash(f, Z + u * m, 1.15, .95, 1.35, { ...look, cols: 2, lit: u * m > 0, hex: PALE, sill: PALE });
}
// Little porch on the left end, its gable edged with red.
{
  const p = left.at(Z - .35, 0), g = p.at(0, .6, Math.PI / 2);
  door(p, 0, 1.05, 2.15, { y: FLOOR, n: 1, hex: '#6d5a48', trim: PALE, glaze: .5, rows: 1, lit: true });
  gable(g, { X: .6, Z: 1.05, top: 2.95, pitch: .62, over: .35, end: .35, cover: { ...SHEET, rows: 1 }, board: '#c9553b' });
  const e = p.at(0, 1.14); e.poly([[-1.05, 2.95, 0], [1.05, 2.95, 0], [0, 3.6, 0]], '#8f887b'); e.box(-1.12, 1.12, 2.82, 2.98, -.1, .04, PALE);
  for (const s of [-1, 1]) { p.beam([s * .98, 2.1, .04], [s * .98, 2.84, .98], .1, .1, PALE, { ends: '' }); p.box(s * .98 - .05, s * .98 + .05, 2.8, 2.92, 0, 1.15, PALE, { skip: 'n' }); }
  p.box(-1, 1, -2.5, FLOOR - .06, .05, 1.15, '#a19a8c', { skip: 'n' }); p.box(-.8, .8, -2.5, FLOOR - .22, 1.15, 1.5, '#a19a8c', { skip: 'n' });
}
sash(front, 9.55, 1.4, .95, .85, { ...look, cols: 2, border: .1 });
for (const [x, w] of [[1.7, 1.3], [4, 1.3], [8.6, 1.5]]) sash(back, x, 1.15, w, 1.25, { ...look, cols: 2, border: .1, lit: x === 4 }); door(back, 6.2, .95, 2.05, { y: FLOOR, n: 1, hex: '#6d5a48', glaze: .55, rows: 1 });

// ---- front room under the balcony: white piers, a wide window, glazed entrance; ochre side walls ----
const B = { x0: -4.7, x1: 3.55, z0: Z - .1, z1: 7.45, deck: 3.3 }, room = edges(k, [[B.x0, B.z0], [B.x0, B.z1], [B.x1, B.z1], [B.x1, B.z0]]), F = room[1];
for (const f of [room[0], room[2]]) { f.box(0, f.L, FLOOR, B.deck - .5, -.2, 0, OCHRE, { skip: 'nbt' }); f.box(-.04, f.L + .04, -3.2, FLOOR, -.2, .04, '#8c8579', { skip: 'n' }); }
sash(room[2], .75, 1, .95, 1.65, { ...look, cols: 2, hex: DARK, border: .08 }); sash(room[2], 2.35, 1.5, .6, .7, { ...look, cols: 1, rows: 1, border: .08 });
F.box(0, F.L, FLOOR, 2.8, -.7, -.35, '#e6e2d8', { skip: 'nbt' }); F.box(-.04, F.L + .04, -3.2, FLOOR, -.7, .04, '#8f897c', { skip: 'n' });
for (const [u, w] of [[0, .85], [2.45, .42], [7.05, .4], [7.9, .35]]) F.box(u, u + w, FLOOR, 2.8, -.7, 0, '#e8e5dc', { skip: 'nb' });
{
  const g = F.at(0, -.34); sash(g, 4.95, FLOOR + .3, 4, 2, { cols: 3, rows: 2, rail: 0, hex: DARK, border: .1, lit: true }); g.box(2.87, 7.05, FLOOR, FLOOR + .2, 0, .05, '#cfcabd', { skip: 'n' });
  door(g, 1.65, 1.45, 2.2, { y: FLOOR, n: 2, hex: DARK, glaze: .16, rows: 2, lit: true }); g.poly([[7.5, 1.3, .01], [7.85, 1.3, .01], [7.85, 2.3, .01], [7.5, 2.3, .01]], '#46545c', 1);
  F.box(.9, 7.6, -2, FLOOR - .02, .04, 1.05, '#aaa396', { skip: 'n' }); F.box(.9, 7.6, -2, FLOOR - .2, 1.05, 1.4, '#a19a8d', { skip: 'n' });
}
// Deck slab, stained concrete parapet with a dark rail on short posts.
k.box(B.x0 - .22, B.x1 + .22, 2.8, B.deck, B.z0 - 1.2, B.z1 + .25, '#c9c5b8', { skip: 'n', low: .85 }); k.poly([[B.x0 - .2, 2.795, B.z0], [B.x1 + .2, 2.795, B.z0], [B.x1 + .2, 2.795, B.z1 + .25], [B.x0 - .2, 2.795, B.z1 + .25]], '#8f8a7d');
for (const f of edges(k, [[B.x0 - .22, B.z0 - .3], [B.x0 - .22, B.z1 + .25], [B.x1 + .22, B.z1 + .25], [B.x1 + .22, B.z0 - .3]]).slice(0, 3)) {
  f.box(0, f.L, B.deck, 3.95, -.14, .005, '#bdb9ac', { skip: 'b' }); const n = Math.round(f.L / 1.05); for (let i = 0; i <= n; i++) { const u = Math.min(f.L - .1, Math.max(.1, f.L * i / n)); f.box(u - .08, u + .08, 3.95, 4.15, -.14, 0, '#5d574e', { skip: 'b' }); }
  f.box(-.02, f.L + .02, 4.15, 4.27, -.17, .04, '#4f4a43', { skip: '' }); for (let i = 0; i < n * 3; i++) { const u = b.rng() * (f.L - .3); f.poly([[u, 3.95 - .2 - b.rng() * .35, .012], [u + .12 + b.rng() * .2, 3.95 - .2 - b.rng() * .3, .012], [u + .3, 3.94, .012], [u, 3.94, .012]], f.v('#8b877b', .12)); }
}

// ---- dormer with a flat pitched roof that opens on the balcony ----
{
  const a = -2.75, c = 2.35, z = 3.35, y1 = 5.75, d = k.at(0, z), back = 1.2;
  d.box(a, c, B.deck, y1, -.15, 0, '#8d8578', { skip: 'nb' }); sash(d, -1.15, B.deck + .12, 2.4, 2, { cols: 4, rows: 3, rail: 0, hex: DARK, border: .08, lit: true }); sash(d, 1.35, 4.15, 1.4, 1.15, { cols: 2, rows: 2, rail: 0, hex: DARK, border: .08 });
  for (const [x, s] of [[a, -1], [c, 1]]) { const P = [[x, B.deck, z], [x, B.deck, 1.9], [x, y1 + .75, 1.9], [x, y1, z]]; k.poly(s > 0 ? P : P.reverse(), '#857d70'); }
  pent(k.at(0, back), a - .35, c + .35, y1 - .02, 7.18, z + .55 - back, { cover: { ...SHEET, rows: 2 } }); k.box(a - .35, c + .35, y1 - .16, y1 - .03, z + .5, z + .57, '#7a3f31', { skip: 'n' });
}

// ---- low wing behind the left corner with its chimney ----
{
  const w = { x0: -9.6, x1: -X, z0: -6.4, z1: -2.75 }, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
  const [f, , r, l] = edges(k, ring(w.x0, w.x1, w.z0, w.z1)); k.box(w.x0, w.x1, -3.2, 2.55, w.z0, w.z1, WHITE, { skip: 'bt' }); k.box(w.x0 - .04, w.x1, -3.2, .35, w.z0 - .04, w.z1 + .04, '#8c8579', { skip: 'bt' });
  gable(k.at(cx, cz), { X: (w.x1 - w.x0) / 2, Z: (w.z1 - w.z0) / 2, top: 2.5, pitch: .5, over: .5, end: .35, cover: { ...SHEET, rows: 1 }, board: '#c9553b' });
  l.poly([[0, 2.5, 0], [l.L, 2.5, 0], [l.L / 2, 2.5 + .5 * l.L / 2, 0]], WHITE); sash(f, 1.9, 1.1, 2.3, 1.15, { ...look, cols: 4, border: .08, hex: DARK, lit: true }); sash(r, 2, 1.1, 1.4, 1.1, { ...look, cols: 2, border: .08 }); door(l, 1.8, .9, 2, { y: .4, n: 1, hex: '#5c6a70', glaze: .5, rows: 1 });
  chimney(b, -8.5, -5.1, .62, .62, 2.6, 4.9, 0x8a8377, { cap: 0x5e5850 });
}
for (const [f, u, y] of [[front, 10.35, 2.4], [back, .2, 2.4], [back, 10.3, 2.4]]) eavePipe(b, at(f), u, y, .68, .1, 0x7a5a4c);

// ---- lawn: the leaning pine, a hollowed stone, clipped yews, the old broadleaf tree ----
{
  const T = [[-4.2, -.3, 13.2], [-3.7, 1, 13], [-4.6, 1.9, 12.8], [-5.6, 2.35, 12.9]]; for (let i = 1; i < 4; i++) k.beam(T[i - 1], T[i], .3 - i * .05, .3 - i * .05, '#5d4636', { ends: '' }); k.beam([-6.6, -.3, 13], [-6.1, 2.2, 12.9], .16, .16, '#5d4636', { ends: '' });
  [[-5.7, 2.9, 12.9, 1.9], [-4.3, 2.65, 13.3, 1.3], [-7, 2.55, 12.6, 1.3], [-5.5, 3.45, 12.6, 1.2]].forEach(([x, y, z, r], i) => addBlob(b, { x, y, z, rx: r, ry: r * .36, rz: r * .85, hex: '#3f5a35', jit: .16, seed: i + 41 }));
  lathe(b, 1.6, 13.4, [[1, -.3], [1.05, .1], [.85, .16]], '#a49c8d', { sides: 9 }); lathe(b, 1.6, 13.4, [[.62, .1], [.74, .55], [.6, .58], [.45, .3], [.02, .28]], '#6f6a60', { sides: 8 });
  for (const [x, z, r, h] of [[-6.6, 6.2, .75, .9], [-4, 8.9, .5, .55], [4.6, 5.4, .55, .7], [-7.6, 3.4, .7, .8]]) shrub(k, x, z, r, { h, hex: '#3f5e34', seed: x * -7 | 0 });
  rockEdge(b, [[3.2, 12.6], [5.4, 13.2]], { h: .3, size: .8, seed: 3 }); broadTree(b, 8.6, 9.6, 7.5, 2.4, 0, { hex: 0x7f8f45, seed: 6 }); broadTree(b, -9.6, 5.8, 6.2, 2, 0, { hex: 0x8a9449, seed: 8 });
  k.box(-9, 8, -1.5, .05, 9.4, 11.6, '#a9a498', { amt: .03 });
}

await publish(k, {
  id: 'geochang-jeongjang-house', place: 'geochang', record: '79-0002030000000-38', name: '거창 정장리 양식 가옥', en: 'Western Style House, Jeongjang-ri, Geochang',
  ...anchor([35.667442, 127.911956], 0, [0, 0], 0), town: false,
  footprint: [[-9.9, -6.8], [5.8, -6.8], [5.8, 5], [4, 9], [-5, 9], [-7, 5], [-9.9, -2]],
  coll: [[-X, X, -Z, Z, 6.8], [B.x0 - .22, B.x1 + .22, Z, B.z1 + .25, 4.2], [-9.6, -X, -6.4, -2.75, 3.3], [-3.8, 2.9, B.z1 + .25, 8.5, FLOOR - .02], [-3.8, 2.9, 8.5, 8.85, FLOOR - .2], [-6.4, -X, -1.35, .65, FLOOR - .06], [-6.75, -6.4, -1.15, .45, FLOOR - .22], [-9, 8, 9.4, 11.6, .05]],
  documented: 'Farm house built in 1947, two storeys, 205 m2, its roof steep because of the snow of the region. The broken roof of green sheet with red verges and finials, the grey gable end with its porch, the front room with a balcony on top and the dormer behind it follow the two photographs of the record.',
  estimated: 'place and heading (the map has no outline here, the model stands on the official point and looks south), plan sizes set by the recorded area, heights, back and right end, the wing behind the left corner, the garden.',
});
