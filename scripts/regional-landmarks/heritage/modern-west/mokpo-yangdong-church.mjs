// Yangdong Church, Mokpo (1911): a hall of rock-faced stone from Yudalsan hill with tall sash windows under a low gable roof,
// and a front tower of three shrinking stages with paired round-headed windows and a needle spire.
import { addBox, addPolyFrustum, addStrut, bar, handrail, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { LIT, lathe, letters } from '../../../lib/modern-kit.mjs';
import { cornice, courses, raking, wall } from './parts-walls.mjs';
import { drawOpening, row } from './parts-openings.mjs';
import { gableRoof } from './parts-roofs.mjs';
import { downpipe, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(11), STONE = 0x978a74, PALE = 0xb9ae98, FRAME = 0x7b817c, X = 8.7, BACK = -14.7, FRONT = 8.6, FLOOR = 1.9, EAVE = 6.6, RIDGE = 10.3;
const rubble = { hex: STONE, row: .46, run: 1.05, amount: .19, bond: 0 }, coarse = { ...rubble, row: .56, run: 1.7 };
const tall = { y: 2.7, w: 1.25, h: 3, cols: 2, rows: 3, meet: .34, frame: FRAME, lit: .45, lintel: { h: .32, hex: PALE, lap: .22, out: .04 }, sill: { h: .2, hex: PALE, out: .12 } };
const round = o => ({ kind: 'arch', frame: FRAME, trim: PALE, rows: 3, cols: 2, ...o });

// ---- the hall ----
const left = wallFrame('left', X), right = wallFrame('right', X), front = wallFrame('front', FRONT), rear = wallFrame('back', -BACK);
const gable = [[-X, EAVE], [0, RIDGE], [X, EAVE]], bays = [-12.4, -9, -5.6, -2.2, 1.2, 4.6];
const sideDoor = round({ y: FLOOR, w: 1.7, h: 3.4, rows: 2 });
// Left side: the round-headed door with the taegeuk above it, reached by a flight along the wall. Right side: windows only.
wall(b, left, BACK, FRONT, -.2, EAVE, [...row([-12.4, -5.6, -2.2, 1.2, 4.6], tall), { u: -9, ...sideDoor }], coarse);
wall(b, right, -FRONT, -BACK, -.2, EAVE, row(bays.map(u => -u), tall), coarse);
for (const s of [-1, 1]) wall(b, front, s < 0 ? -X : 2.9, s < 0 ? -2.9 : X, -.2, RIDGE, [{ u: s * 7.1, ...tall }, ...(s < 0 ? [{ u: -4.6, ...round({ y: 2.7, w: 1.1, h: 2.7 }) }] : [])], { ...rubble, top: gable });
wall(b, rear, -X, X, -.2, RIDGE, row([-5.6, 5.6], tall), { ...coarse, run: 2.4, top: gable });
addBox(b, -X - .1, X + .1, -3.4, .35, BACK - .1, FRONT + .1, shade(STONE, .8));
gableRoof(b, (l, y, s) => [s, y, l], BACK - .35, FRONT + .35, X + .45, { eave: EAVE - .12, ridge: RIDGE + .18, hex: 0x6d7376, ribs: .8, rib: .06, thick: .16, edge: 0x4e4a42, under: 0x75695a });
for (const f of [front, rear]) raking(b, f, gable, PALE, { layers: [[-.2, .06, .1]], back: 0 });
for (const f of [left, right]) for (const u of f === left ? [-14.4, -3.9, 8.3] : [-8.3, 3.9, 14.4]) downpipe(b, f, u, 0, EAVE - .15, 0x8c9294);

// Taegeuk in relief: a round slab, one half red, the other blue, each with its own head.
{
  const cy = 5.88, r = .42, n = 20, f = (u, v, d) => left(-9 + u, cy + v, d), P = (k, q) => [q * Math.cos(k), q * Math.sin(k)];
  const disc = (u, v, q, d, hex, a = 0, c = 2 * Math.PI, m = n) => { for (let i = 0; i < m; i++) { const [p, t] = [P(a + (c - a) * i / m, q), P(a + (c - a) * (i + 1) / m, q)]; b.pushTri(0, f(u, v, d), f(u + p[0], v + p[1], d), f(u + t[0], v + t[1], d), hex); } };
  disc(0, 0, r * 1.22, .06, PALE); disc(0, 0, r, .08, 0xa2463a, 0, Math.PI, 10); disc(0, 0, r, .08, 0x34506f, Math.PI, 2 * Math.PI, 10);
  disc(-r / 2, 0, r / 2, .09, 0xa2463a, 0, 2 * Math.PI, 12); disc(r / 2, 0, r / 2, .09, 0x34506f, 0, 2 * Math.PI, 12);
}
// Flight of steps beside the wall up to that door, its landing on stone.
{
  const x = -X - 1.7;
  addBox(b, x, -X, -3, FLOOR - .05, -10.2, -7.8, shade(STONE, .9));
  for (let i = 0; i < 10; i++) addBox(b, x, -X, -3, FLOOR - .05 - (i + 1) * .17, -7.8 + i * .32, -7.8 + (i + 1) * .32, shade(0xaaa79f, i % 2 ? 1 : .93));
  handrail(b, [[x + .06, FLOOR, -10.1], [x + .06, FLOOR, -7.8], [x + .06, .2, -4.6]], { h: .95, rails: 2, step: 1.1 });
}
// Small ground floor door with a concrete hood near the front corner.
drawOpening(b, left, { u: 6.9, y: .1, w: 1.05, h: 2.1, kind: 'door', leaves: 1, glass: .5, hex: 0xb9bcb8, depth: -.03, wallHex: STONE });
bar(b, left, 6.1, 7.7, 2.35, 2.55, 0, .95, 0xd9d8d2);

// ---- the tower ----
// [half width, foot, head, course]
const CZ = 11.65, stages = [[3.05, -.2, 11.1], [2.6, 11.1, 14.6], [2.1, 14.6, 18.1]];
stages.forEach(([w, y0, y1], k) => {
  const f = { front: wallFrame('front', w, 0, CZ), left: wallFrame('left', w, 0, CZ), right: wallFrame('right', w, 0, CZ), back: wallFrame('back', w, 0, CZ) };
  const twin = k ? round({ y: y0 + .75, w: 1.2 - k * .1, h: 2.25 - k * .1, rows: 2 }) : round({ y: 7.6, w: 1.25, h: 2.7 }), gap = 1.45 - k * .22;
  const pairOf = [-gap, gap].map(u => ({ u: u * .85, ...twin }));
  // Four narrow lancets with pale heads in the foot of the tower.
  const lancets = [-1.72, -.58, .58, 1.72].map(u => ({ u, ...round({ y: 2.6, w: .66, h: 2.35, rows: 2, cols: 1, arch: { band: .13 } }) }));
  wall(b, f.front, -w, w, y0, y1, k ? pairOf : [...pairOf, ...lancets], rubble);
  for (const s of ['left', 'right']) wall(b, f[s], -w, w, y0, y1, k ? pairOf : [{ u: 0, ...twin }, { u: s === 'left' ? 1.2 : -1.2, ...round({ y: 2.7, w: 1.1, h: 2.7, rows: 3 }) }], rubble);
  courses(b, f.back, -w, w, k ? y0 : 7.5, y1, coarse);
  for (const s of Object.values(f)) cornice(b, s, -w, w, y1 - .16, { h: .2, out: .1, hex: PALE });
  addBox(b, -w, w, y1 - .1, y1, CZ - w, CZ + w, shade(STONE, .9));
});
addBox(b, -3.2, 3.2, -3.4, .45, CZ - 3.2, CZ + 3.2, shade(STONE, .85));
// Low battlement, octagonal needle of sheet metal, cross.
{
  const [w, , y] = stages[2];
  for (const x of [-w + .22, 0, w - .22]) for (const z of [-w + .22, 0, w - .22]) if (x || z) addBox(b, x - .24, x + .24, y, y + .42, CZ + z - .24, CZ + z + .24, jitter(b, PALE, .08));
  addPolyFrustum(b, { cx: 0, cz: CZ, y0: y, y1: y + .7, r0: 1.35, r1: 1.05, sides: 8, hex: 0x6f6d6a });
  addPolyFrustum(b, { cx: 0, cz: CZ, y0: y + .7, y1: y + 7.2, r0: 1.05, r1: .07, sides: 8, hex: 0x7a7774, altHex: 0x65625f });
  lathe(b, 0, CZ, [[.05, y + 7], [.2, y + 7.25], [.05, y + 7.5]], '#c9c4b4', { sides: 8 });
  addStrut(b, [0, y + 7.3, CZ], [0, y + 9.3, CZ], .07, 0xe8e4d8); addStrut(b, [-.6, y + 8.6, CZ], [.6, y + 8.6, CZ], .07, 0xe8e4d8);
}

// ---- glazed porch in the corner of tower and hall, with its broad flight of steps ----
{
  const x0 = 3.05, x1 = 6.1, z1 = 10.7, f = wallFrame('front', z1), r = wallFrame('right', x1), y1 = FLOOR + 2.7;
  addBox(b, x0, x1 + .2, -3, FLOOR, FRONT, z1 + .5, 0x9b9a94);
  drawOpening(b, f, { u: 4.55, y: FLOOR, w: 2.9, h: 2.7, kind: 'door', leaves: 3, glass: .82, hex: 0xb4b8b8, depth: 0, wallHex: 0xb4b8b8, lit: 1 });
  drawOpening(b, r, { u: -9.65, y: FLOOR, w: 2.05, h: 2.7, cols: 2, rows: 1, frame: 0xb4b8b8, depth: 0, wallHex: 0xb4b8b8, lit: 1 });
  addBox(b, x0, x1 + .35, y1, y1 + 1, FRONT, z1 + .4, 0x33302f, 0, { bottom: true });
  letters(b, '목포양동교회', { x: 4.75, y: y1 + .3, z: z1 + .41, h: .36, hex: '#e4e0d4', bucket: LIT, depth: .02 });
  steps(b, { u: 4.6, w: 3.05, edge: z1 + .5, y0: -.1, y1: FLOOR, n: 11, tread: .31, hex: 0xaaa79f, cheek: false, base: -3 });
  handrail(b, [[x1 + .1, FLOOR, z1 - .2], [x1 + .1, FLOOR, z1 + .5], [x1 + .1, 0, z1 + 3.9]], { h: .95, step: 1, rails: 2 });
  for (const x of [x0 + .5, x1 - .4]) { addPolyFrustum(b, { cx: x, cz: z1 + .25, y0: FLOOR, y1: FLOOR + .4, r0: .17, r1: .24, sides: 8, hex: 0x46607a }); shrub(b, x, z1 + .25, .32, FLOOR + .4, 0x4f6d3f); }
}
// Kerb with flower pots along the foot of the tower.
for (let i = 0; i < 6; i++) { const x = -2.6 + i * 1.04; addPolyFrustum(b, { cx: x, cz: 15.25, y0: 0, y1: .28, r0: .14, r1: .19, sides: 6, hex: 0x8a5a43 }); shrub(b, x, 15.25, .22, .26, 0x5b7542, 20 + i); }
panel(b, wallFrame('front', CZ + 3.05), -.42, .42, 1, 1.75, .02, 0x55534e);

await publish(b, {
  id: 'mokpo-yangdong-church', town: 'mokpo', record: '79-0001140000000-36', name: '목포 양동교회', en: 'Yangdong Church, Mokpo',
  ...placeOn([34.79571, 126.38045], [[-6.7, 18.9], [14.1, 13.6]], 14.8),
  footprint: [[-10.8, -14.9], [10.9, -14.9], [10.9, 14.9], [-10.8, 14.9]],
  coll: [[-X, X, BACK, FRONT, EAVE], [-3.1, 3.1, FRONT, 14.75, 18], [3.05, 6.2, FRONT, 11.2, FLOOR], [-X - 1.7, -X, -10.2, -7.8, FLOOR]],
  documented: 'Stone church of 1911 built by its congregation with stone carried from Yudalsan, one storey with a tower of four floors, 448 m2, a taegeuk above the left door.',
  estimated: 'heights, the front to the south, on which part of the left side the taegeuk door stands, the size of the hall inside the wider mapped outline.',
});
