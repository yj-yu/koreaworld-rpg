// Former Ganggyeong Labour Union hall (1925): one storey, five bays by three, white plaster panels in a dark timber frame,
// round purlins below deep eaves, a grey tiled hip-and-gable roof and a small gabled porch towards the street.
import { addBox, addStrut, bar, jitter, shade, stoneBase, wallFrame } from '../../../lib/honam-kit.mjs';
import { row } from './parts-openings.mjs';
import { japaneseRoof, plate } from './parts-roofs.mjs';
import { eavesLogs, framedWall, rafters } from './parts-timber.mjs';
import { downpipe, plaque, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(25), WOOD = 0x4b3a2e, NEW = 0x9a5a34, PLASTER = 0xe6e2d8, X = 6.3, Z0 = -3, Z1 = 3.6, FLOOR = .5, HEAD = 3.25, EAVE = 4.05, BAY = 2 * X / 5;
const front = wallFrame('front', Z1), rear = wallFrame('back', -Z0), left = wallFrame('left', X), right = wallFrame('right', X);
const posts = Array.from({ length: 6 }, (_, i) => -X + i * BAY), mids = [-2, -1, 0, 1, 2].map(i => i * BAY), ends = [-1, 0, 1].map(i => i * 2.2);
const win = { y: 1.55, w: 1.3, h: 1.25, cols: 4, rows: 2, frame: 0x6d5038, lit: .6 }, frame = { wood: WOOD, plaster: PLASTER, rails: [FLOOR + .08, 1.45, 2.95, HEAD] };

// ---- walls ----
framedWall(b, front, -X, X, FLOOR, HEAD, { ...frame, posts, openings: [...[-2, 1, 2].map(i => ({ ...win, u: i * BAY })),
  // The second bay is shuttered with new boards that leave one small light.
  { u: -BAY, y: 1.55, w: 1.55, h: 1.25, kind: 'door', leaves: 3, hex: NEW }, { u: 0, y: FLOOR + .06, w: 1.75, h: 2.3, kind: 'door', glass: .48, hex: NEW, lit: 1, casing: NEW }] });
bar(b, front, -BAY + .05, -BAY + .6, 1.72, 2.25, -.06, 0, 0xe4d9ba, 2);
bar(b, front, -BAY + .3, -BAY + .34, 1.72, 2.25, -.06, .02, NEW);
// The rear wall keeps lighter, weathered joinery without middle rails.
framedWall(b, rear, -X, X, FLOOR, HEAD, { wood: 0x6b5a49, plaster: 0xd9d0bc, rails: [FLOOR + .08, HEAD], posts, openings: row(mids, { ...win, frame: 0x5c6059, casing: 0xc9c2b0, cols: 3 }) });
framedWall(b, left, Z0, Z1, FLOOR, HEAD, { ...frame, posts: [Z0 + .1, -.8, 1.4, Z1 - .1], openings: row(ends.map(u => u + .3), win) });
framedWall(b, right, -Z1, -Z0, FLOOR, HEAD, { ...frame, posts: [-Z1 + .1, -1.4, .8, -Z0 - .1], openings: row(ends.map(u => u - .3), win) });

// ---- deep eaves: three lines of round purlins, struts from every post, rafters ----
const levels = [[HEAD + .1, .04], [HEAD + .33, .2], [HEAD + .5, .52]];
for (const [f, a, c, P] of [[front, -X, X, posts], [rear, -X, X, posts], [left, Z0, Z1, [Z0, -.8, 1.4, Z1]], [right, -Z1, -Z0, [-Z1, -1.4, .8, -Z0]]]) {
  bar(b, f, a, c, HEAD, EAVE - .1, -.04, 0, shade(WOOD, .75));
  eavesLogs(b, f, a, c, levels, 0x6d543f);
  for (const u of P) { addStrut(b, f(u, HEAD - .02, .02), f(u, HEAD + .42, .62), .07, jitter(b, WOOD, .1)); bar(b, f, u - .07, u + .07, HEAD + .16, HEAD + .3, 0, .72, 0x6d543f); }
  rafters(b, f, a - .5, c + .5, .62, [EAVE + .06, .05], [EAVE - .07, .85], 0x7b624b, .04);
}
const cz = (Z0 + Z1) / 2;
japaneseRoof(b, { X: X + 1, Z: 4.3, cz, eave: EAVE + .06, ridge: 6.05, gx: 4.5, zg: 2, sag: .12, lift: .1, tile: 0x4c5762, seg: 3, pitch: .56, ridgeH: .4, ridgeW: .32, soffit: 0x8a7259, wood: 0x6b5038 });
for (const s of [-1, 1]) {
  addBox(b, s * 4.5 - .1, s * 4.5 + .1, 6, 6.62, cz - .17, cz + .17, 0x3f4a50);
  for (const k of [-1, 1]) addBox(b, s * (X + .82) - .15, s * (X + .82) + .15, EAVE + .15, EAVE + .55, cz + k * 4.12 - .15, cz + k * 4.12 + .15, 0x3f4a50);
}
// Half-round copper gutter along the street and the yard side, two bent downpipes each.
for (const [z, f] of [[cz + 4.36, front], [cz - 4.36, rear]]) {
  addStrut(b, [-X - 1, EAVE - .02, z], [X + 1, EAVE - .02, z], .07, 0x9c8a70);
  for (const u of [-3.6, 3.6]) { addStrut(b, f(u, EAVE - .06, 1), f(u, HEAD - .1, .14), .045, 0x9c8a70); downpipe(b, f, u, .1, HEAD - .1, 0x9c8a70, .06); }
}

// ---- porch: two posts, curved gable of tiles, a square lamp ----
{
  const W = 1.55, z = Z1 + 1.15, low = 2.62, top = 3.25, f = wallFrame('front', z);
  for (const s of [-1, 1]) {
    addBox(b, s * 1.2 - .08, s * 1.2 + .08, .12, low, z - .16, z, 0x57422f); addBox(b, s * 1.2 - .16, s * 1.2 + .16, -.4, .14, z - .26, z + .1, 0xa39c90);
    addStrut(b, [s * 1.2, low - .05, Z1], [s * 1.2, low - .05, z + .1], .07, 0x57422f);
    const P = (x, y, d) => [s * x, y, d], q = [P(W + .15, low - .06, z + .28), P(0, top, z + .28), P(0, top, Z1), P(W + .15, low - .06, Z1)];
    plate(b, ...(s > 0 ? [q[3], q[0], q[1], q[2]] : [q[0], q[3], q[2], q[1]]).map(p => p), { hex: 0x4a535c, ribs: .42, tile: true, rib: .06, thick: .1, under: 0x6d543f, edge: 0x57422f });
    for (const d of [.3, .22]) { const h = d > .25 ? .2 : .12; b.pushQuad(0, ...(s > 0 ? [P(0, top - h, z + d), P(W + .15, low - .06 - h, z + d), P(W + .15, low - .04, z + d), P(0, top + .02, z + d)] : [P(W + .15, low - .06 - h, z + d), P(0, top - h, z + d), P(0, top + .02, z + d), P(W + .15, low - .04, z + d)]), 0x5a4430); }
  }
  bar(b, f, -1.35, 1.35, low - .14, low + .04, -.1, .04, 0x57422f); bar(b, f, -.05, .05, low, top - .08, -.06, .02, 0x57422f);
  addStrut(b, [0, top + .06, Z1], [0, top + .06, z + .34], .1, 0x3f4a50); addBox(b, -.16, .16, top, top + .34, z + .24, z + .38, 0x3f4a50);
  addBox(b, -.12, .12, 2.2, 2.45, z - .5, z - .26, 0xf0e2bd, 2);
}

// ---- base: old rubble terrace to the street, a low kerb elsewhere ----
addBox(b, -X - .25, X + .25, -3.2, FLOOR, Z0 - .25, Z1 + .1, 0x8b8579);
stoneBase(b, -X - .9, -1.75, -.5, .42, Z1, Z1 + 1.1, { hex: 0x7d766b, course: .3, block: .62, cap: .08, lip: .02 });
stoneBase(b, 1.75, X + .6, -.5, .3, Z1, Z1 + .8, { hex: 0x7d766b, course: .3, block: .7, cap: .08, lip: .02 });
addBox(b, -1.5, 1.5, -.5, .16, Z1, Z1 + 1.5, 0x9b958a); addBox(b, -1.1, 1.1, -.5, .34, Z1, Z1 + .5, 0x8f897e);
for (const u of posts) for (const f of [front, rear]) bar(b, f, u - .2, u + .2, FLOOR - .02, FLOOR + .14, 0, .16, 0x9b958a);
// Notice board on two steel legs at the left end, a bare tree and shrubs on the yard side.
for (const x of [-7, -5.6]) addStrut(b, [x, -.5, 5.3], [x, 1.95, 5.3], .045, 0xb9bcbc);
addBox(b, -6.95, -5.65, .95, 1.85, 5.27, 5.33, 0xd9cfae);
{
  const [x, z] = [4.6, -8.2], fork = [x + .2, 2.4, z];
  addStrut(b, [x, -.8, z], fork, .24, 0x4e4640);
  for (let i = 0; i < 7; i++) {
    const a = i * .9, r = 1.7 + (i % 3) * .5, p = [x + Math.cos(a) * r, 4.2 + (i % 2) * .9, z + Math.sin(a) * r];
    addStrut(b, fork, p, .1, 0x4e4640);
    for (const t of [-.5, .5]) addStrut(b, p, [p[0] + Math.cos(a + t) * 1.3, p[1] + 1.1, p[2] + Math.sin(a + t) * 1.3], .045, 0x5a514a);
  }
}
for (const x of [-5.4, -3.1, .4, 2.3]) shrub(b, x, -4.6, .4, 0, 0x6f7a48, Math.round(x * 10 + 80));
plaque(b, 7.9, 4.6);

await publish(b, {
  id: 'ganggyeong-labour-union', town: 'nonsan', record: '79-0003230000000-34', name: '구 강경노동조합', en: 'Former Ganggyeong Labour Union Hall',
  ...placeOn([36.16098, 127.01459], [[5.9, 6], [10.1, -7.3]], 5.25),
  footprint: [[-7.2, -5.4], [7.2, -5.4], [7.2, 5.5], [-7.2, 5.5]],
  coll: [[-X, X, Z0, Z1, 6], [-X - .9, -1.75, Z1, Z1 + 1.1, .42], [-1.35, -1.05, Z1 + .95, Z1 + 1.2, 2.6], [1.05, 1.35, Z1 + .95, Z1 + 1.2, 2.6]],
  documented: 'One-storey union hall of 1925 with 83.16 m2, five bays by three in the photographs, timber frame, tiled roof, porch to the street.',
  estimated: 'heights, bay width of 2.52 m from the floor area, the walls inside the mapped outline (which shows the wider roof), planting.',
});
