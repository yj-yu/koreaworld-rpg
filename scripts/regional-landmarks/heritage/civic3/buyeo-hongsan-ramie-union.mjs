// Former head office of the Hongsan ramie cloth union, Buyeo (1920s): two storeys of brick under render, three bays of paired
// windows between flat piers, dentilled bands, keystones, and a later brick porch with a slate gable between clipped pines.
import { addBox, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, gable, hip } from '../modern-east/parts-roofs.mjs';
import { cloudPine } from '../modern-east/parts-yard.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { face, slab } from '../civic-west/parts-front.mjs';
import { pointedBorder } from './parts-heads.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(64), b = k.b, CREAM = 0xc9b08d, SALMON = 0xb67d5c, WHITE = 0xe9ebe9, X = 4.95, Z = 3.72, FOOT = .35, MID = 3.42, TOP = 6.75;
const field = { hex: CREAM, row: .62, run: 1.7, amount: .035, bond: .02 }, S = sides(-X, X, -Z, Z);
const sash = { w: .72, cols: 2, rows: 1, meet: .62, frame: WHITE, depth: .1, lit: .2 }, LOW = { ...sash, y: 1.42, h: 1.42 }, HIGH = { ...sash, y: 4.62, h: 1.36 };

/** One side of the block: piers at P, windows of both storeys at U0 and U1. */
function side(f, a, c, P, U0, U1, extra = []) {
  const O = [...row(U0, LOW), ...row(U1, HIGH)]; wall(b, f, a, c, FOOT, TOP, [...O, ...extra], field);
  for (const o of O) {
    for (const s of [-1, 1]) bar(b, f, o.u + s * .39 - .03, o.u + s * .39 + .03, o.y, o.y + o.h, -.05, .025, WHITE);
    slab(b, f, [[o.u - .08, o.y + o.h + .05], [o.u + .08, o.y + o.h + .05], [o.u + .15, o.y + o.h + .3], [o.u - .15, o.y + o.h + .3]], 0, .06, SALMON); // keystone
  }
  const edge = [a, ...P.flatMap(u => [u - .17, u + .17]), c];
  for (let i = 0; i < edge.length; i += 2) {
    const [p, q] = [edge[i], edge[i + 1]]; if (q - p < .3) continue;
    const door = extra.some(o => o.u > p && o.u < q);
    for (const [y, h, out] of [[4.42, .13, .09], [MID, .14, .08], [MID + .14, .09, .14], [TOP - .36, .14, .07], [TOP - .22, .22, .12], ...(door ? [] : [[1.2, .13, .09]])]) bar(b, f, p, q, y, y + h, 0, out, jitter(b, SALMON, .04));
    for (const y of [MID, TOP - .36]) { const n = Math.round((q - p) / .24); for (let j = 0; j < n; j++) { const u = p + (q - p) * (j + .5) / n; panel(b, f, u - .05, u + .05, y - .1, y, .05, shade(SALMON, .82)); } }
  }
  for (const u of P) bar(b, f, u - .17, u + .17, FOOT, TOP, 0, .13, SALMON);
  bar(b, f, a, c, -3, FOOT, 0, .1, 0x9a8a78);
}
const pairs = [-3.8, -2.6, -.6, .6, 2.6, 3.8];
side(S.front, -X, X, [-X + .17, -1.6, 1.6, X - .17], pairs.filter(u => Math.abs(u) > 1), pairs);
side(S.right, -Z, Z, [-Z + .17, .1, Z - .17], [], [-1.7, 2]); side(S.left, -Z, Z, [-Z + .17, 0, Z - .17], [-1.8, 1.8], [-1.8, 1.8]);
side(S.back, -X, X, [-X + .17, -1.6, 1.6, X - .17], [-3.2, 3.2], [-3.2, 0, 3.2], [{ kind: 'door', u: 0, y: FOOT, w: .9, h: 2.1, leaves: 1, hex: 0x8a8f91, glass: .4 }]);
// Low roof that hardly shows from the street, thick grey eave with a gutter, small caps at the corners.
const METAL = { ...COVER.tin, step: .5, rows: 1, lo: '#6d6f6e', hi: '#7f8180', ridge: '#5b5d5c', under: '#a49a8a', edge: '#77756e' };
const roof = hip(k, { X, Z, top: TOP - .1, pitch: .2, over: .24, cover: METAL });
for (const [f, h] of [[S.front, X], [S.back, X], [S.left, Z], [S.right, Z]]) { bar(b, f, -h - .28, h + .28, roof.eave - .12, roof.eave + .02, .16, .3, 0x8d8c86); }
for (const x of [-X - .15, X + .15]) for (const z of [-Z - .15, Z + .15]) addBox(b, x - .1, x + .1, roof.eave, roof.eave + .16, z - .1, z + .1, 0x6f7f86);
for (const u of [-4.55, 4.55]) downpipe(b, S.front, u, .2, TOP - .35, 0x8b9494, .13);

// ---- porch: brick piers, white ornamental door with side light, green glass in the gable, slates ----
{
  const D = Z + 1.15, w = 1.02, H = 2.98, f = sides(-w, w, Z, D), BRICK = 0xa35a3c, base = .55;
  addBox(b, -w - .08, w + .08, -2, base, Z, D + .06, 0x9c9b99); steps(b, { u: 0, w: 2.2, edge: D + .06, y0: 0, y1: base, n: 3, tread: .32, hex: 0xa3a2a0 });
  for (const s of [-1, 1]) {
    const row0 = .17; for (let i = 0; i < 14; i++) addBox(b, s < 0 ? -w : w - .2, s < 0 ? .2 - w : w, base + i * row0, base + i * row0 + row0 - .015, D - .22, D, jitter(b, BRICK, .16), 0, { top: false });
    wall(b, s < 0 ? f.left : f.right, s < 0 ? Z : -D, s < 0 ? D - .2 : -Z, base, H, [], { hex: BRICK, row: .17, run: .55, amount: .12 });
  }
  const at = (u, y, d) => f.front(u, y, d - .1); panel(b, at, -w + .2, w - .2, base, H - .12, -.02, 0xd8dcda);
  // Side light and top light: cast lattice before pale glass.
  const lattice = (u0, u1, y0, y1) => { panel(b, at, u0, u1, y0, y1, 0, 0x6f7f80, 2); const n = Math.round((u1 - u0) / .13), m = Math.round((y1 - y0) / .13); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) { const u = u0 + (u1 - u0) * (i + .5) / n, y = y0 + (y1 - y0) * (j + .5) / m, r = .068; b.pushQuad(0, at(u, y - r, .02), at(u + r, y, .02), at(u, y + r, .02), at(u - r, y, .02), WHITE); } };
  lattice(.4, .76, base + .08, base + .85); lattice(.4, .76, base + .95, 2.38); lattice(-.76, .33, 2.48, 2.84); lattice(.4, .76, 2.48, 2.84);
  bar(b, at, -.78, .33, base + .02, 2.4, 0, .06, WHITE); for (const [p, q, c, e] of [[.17, .3, .06, 0xdfe2e0], [.24, .38, .08, 0xb59a62], [.29, .42, .1, 0xd4d2c4]]) bar(b, at, -.78 + p + .06, .33 - p - .06, base + q, 2.42 - q, .06, c, e);
  panel(b, at, -.36, -.09, base + .55, 2.42 - .55, .105, 0x77807a, 2); bar(b, at, -.72, -.67, 1.35, 1.75, .06, .13, 0xb8babb);
  for (const u of [-w + .2, .35, w - .24]) bar(b, at, u - .02, u + .04, base, H - .12, 0, .08, WHITE);
  // Gable of the porch: glazed triangle, boards, slates.
  const G = k.at(0, (Z + D + .15) / 2, Math.PI / 2), len = (D + .15 - Z) / 2, tri = (h, r) => [[-r, H], [r, H], [0, H + h]];
  face(b, f.front, tri(.78, 1.35), -.02, 0x9c5f45); face(b, f.front, tri(.56, .82), .0, 0x5d8f80, { bucket: 1 }); for (const u of [-.28, 0, .28]) bar(b, f.front, u - .02, u + .02, H, H + .54 - Math.abs(u) * .66, 0, .03, 0x3f6b5f);
  bar(b, f.front, -1.5, 1.5, H - .16, H, -1.1, .12, SALMON); b.pushQuad(0, f.front(-1.5, H - .16, -1.1), f.front(1.5, H - .16, -1.1), f.front(1.5, H - .16, .12), f.front(-1.5, H - .16, .12), shade(SALMON, .6));
  gable(G, { X: len, Z: 1.35, top: H - .06, pitch: .58, over: .24, end: .12, cover: { ...COVER.slate, step: .34, rows: 4, edge: '#a4674a' }, board: '#ad6d50' });
}

// ---- low store at the right with a blue sheet roof ----
{
  const x1 = 11.6, z0 = -3.3, z1 = 2.9, H = 2.75, YELLOW = 0xb08a4b, W = sides(X, x1, z0, z1), low = { ...sash, w: .8, y: 1.15, h: .95, meet: 0 };
  for (const [f, a, c, U] of [[W.front, X, x1, [6.6, 9.4]], [W.right, -z1, -z0, []], [W.back, -x1, -X, [-9.8, -6.8]]]) {
    wall(b, f, a, c, .2, H, row(U, low), { ...field, hex: YELLOW }); bar(b, f, a, c, -3, .2, 0, .06, 0x8d7a60);
    for (const u of U) { pointedBorder(b, f, { ...low, u }, SALMON, { t: .1, peak: .16, out: .05 }); }
  }
  const c = (z0 + z1) / 2, half = (z1 - z0) / 2, r = gable(k.at((X + x1) / 2, c), { X: (x1 - X) / 2, Z: half, top: H, pitch: .36, over: .5, end: .02, cover: { ...COVER.tin, step: .45, rows: 1, lo: '#3f719c', hi: '#4c82ae', ridge: '#8fb0c8', edge: '#8a857b' }, board: '#7d776c' });
  face(b, W.right, [[-z1, H], [-z0, H], [-c, r.y - .1]], 0, YELLOW);
  for (let i = 0; i < 7; i++) addBox(b, X + .5 + i * .95, X + .62 + i * .95, r.y, r.y + .22, c - .1, c + .1, 0x5f7480);
}

// ---- strip of garden behind field stones ----
for (const s of [-1, 1]) {
  addBox(b, s < 0 ? -5.4 : 1.25, s < 0 ? -1.25 : 6, -1, .22, Z + .1, Z + 1.35, 0x65563f); rockEdge(b, s < 0 ? [[-5.4, Z + 1.45], [-1.35, Z + 1.45]] : [[1.35, Z + 1.45], [6, Z + 1.45]], { h: .3, size: .62, seed: 9 + s });
  cloudPine(k, s * 2.55, Z + .85, s < 0 ? 2.9 : 2.75, { seed: s < 0 ? 3 : 8, y: .2 });
}
for (const [x, r, c] of [[-4.9, .5, 0x55703a], [-3.9, .36, 0x71813f], [-1.75, .3, 0x4f6a37], [3.7, .42, 0x4e6b38], [4.6, .62, 0x466231], [5.6, .4, 0x5f7a3c]]) shrub(b, x, Z + .75, r, .2, c, Math.round(x * 6 + 60));

const MAP = -3.031;
await publish(k, {
  id: 'buyeo-hongsan-ramie-union', town: 'buyeo', record: '79-0003640000000-34', name: '부여 구 홍산저포조합 본점', en: 'Former Hongsan Ramie Cloth Union Head Office, Buyeo',
  ...anchor([36.214956, 126.756744], MAP, [-.2, 2.05], MAP),
  footprint: [[-5.4, -4.1], [11.8, -4.1], [11.8, 3.4], [6, 3.4], [6, 5.1], [-5.4, 5.1]],
  coll: [[-X, X, -Z, Z, TOP], [-1.1, 1.1, Z, Z + 1.25, 3.6], [X, 11.6, -3.3, 2.9, 3.2]],
  documented: 'Two storey brick building of the 1920s of a ramie cloth union, 79.3 m2 on the ground, 158.6 m2 in all, rendered later. Bays, bands, keystones, the later porch, pines and the low store at its side follow the photographs; outline and heading of the main building from the regional map.',
  estimated: 'that the front faces the street in the north (the only street beside the outline), heights, rear and left side, the pitch of the roof, the length of the store, which the map does not show.',
});
