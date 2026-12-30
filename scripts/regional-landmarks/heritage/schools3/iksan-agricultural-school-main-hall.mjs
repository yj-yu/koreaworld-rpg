// Main hall of the former Iri Agricultural and Forestry High School, Iksan (1963): red brick between two gabled ends, three storeys in
// the middle, a granite stair tower of upright ribs and slots, and a porch of rock-faced granite.
import { addBox, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { landing, storeys } from '../schools-east/parts-fronts.mjs';
import { copedGable } from '../schools-east/parts-gables.mjs';
import { gable } from '../schools-west/parts-roofs.mjs';
import { banded, blockBase, slab, spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { cappedPier, dentils, quoins, rockFaced, trims } from './parts-masonry.mjs';

const b = start(1963), k = kitOf(b), BRICK = 0xa24f3c, STONE = 0xc9c5b8, SLATE = 0x4b5456, WHITE = 0xe2e2dc;
const X = 39.3, XG = 29.7, XW = 21.2, XT = 3.1, ZF = 5.6, ZW = 5.2, ZB = -5.4, ZE = -10.4, BASE = 1.1, S = 3.6, WING = 7.75, MID = 11.75, SHOULDER = 7.75, APEX = 10.6;
const wall = { hex: BRICK, row: .8, run: 4.2, amount: .055 }, sash = { cols: 2, rows: 2, frame: WHITE, depth: .2, lit: .15 };
const rows = [[1.2, 2.05], [4.75, 2.05], [8.4, 1.9]], roofing = { hex: SLATE, step: 1.6, rib: .03, amount: .05, edge: 0x3d4345, under: 0x6b635a, thick: .14 };
const F = (side, d) => wallFrame(side, d);
const face = (f, u0, u1, top, open, opt = {}) => { banded(b, f, u0, u1, BASE, top, open, { ...wall, ...opt }); trims(b, f, open.map(o => ({ ...o, sillStone: o.y > 2 })), STONE); blockBase(b, f, u0, u1, 0, BASE, STONE, { row: .37, len: 2.6, out: .07, amount: .07 }); };
// Upright bars in front of the ground floor windows.
const bars = (f, open) => { for (const o of open.filter(o => o.y < 2)) for (let i = 1; i < 5; i++) panel(b, f, o.u - o.w / 2 + o.w * i / 5 - .014, o.u - o.w / 2 + o.w * i / 5 + .014, o.y, o.y + o.h, -.05, 0x5a5d5c); };

for (const s of [-1, 1]) {
  const span = (a, c) => (s < 0 ? [-c, -a] : [a, c]), front = F('front', ZF), wing = F('front', ZW);
  // Middle, three storeys, two groups of three windows between piers. Wing of two storeys, three windows.
  const mid = storeys([...spread(XT + .25, 12.1, 3), ...spread(12.7, XW - .5, 3)].map(u => s * u), rows, { ...sash, w: 1.32 }), low = storeys(spread(XW + .35, XG - .4, 3).map(u => s * u), rows.slice(0, 2), { ...sash, w: 1.4 });
  face(front, ...span(XT, XW), MID, mid); bars(front, mid); face(wing, ...span(XW, XG), WING, low); bars(wing, low);
  dentils(b, front, [[span(XT, XW)[0], MID], [span(XT, XW)[1], MID]], shade(BRICK, .85), { step: .5, drop: .04 }); dentils(b, wing, [[span(XW, XG)[0], WING], [span(XW, XG)[1], WING]], shade(BRICK, .85), { step: .5, drop: .04, h: .2 });
  for (const u of [12.4, XW - .15]) cappedPier(b, front, s * u, .85, 0, MID + .3, .3, BRICK, STONE);
  cappedPier(b, front, s * (XG + .1), .95, 0, SHOULDER + .75, .3, BRICK, STONE);

  // Gabled end: coping, dentils under it, a stone framed pair of attic lights, long and short stones at the outer corner.
  const cx = s * (XG + X) / 2, half = (X - XG) / 2, g = wallFrame('front', ZF, cx, 0);
  const open = storeys(spread(-half + .55 * (s < 0 ? 1.4 : .6), half - .55 * (s < 0 ? .6 : 1.4), 3), rows.slice(0, 2), { ...sash, w: 1.6 }), attic = [-.42, .42].map(u => ({ u, y: 8.15, w: .66, h: 1.15, ...sash, cols: 1 }));
  const line = copedGable(b, g, half, BASE, SHOULDER, APEX, [...open, ...attic], { wallOpt: { ...wall, run: 3.4 }, cope: STONE, foot: .55, lift: .3 });
  trims(b, g, open.map(o => ({ ...o, sillStone: o.y > 2 })), STONE); bars(g, open); dentils(b, g, line.slice(1, 4), shade(BRICK, .8), { drop: .08 });
  for (const [u0, u1, y0, y1] of [[-.95, .95, 7.98, 8.15], [-.95, .95, 9.3, 9.47], [-.95, -.75, 8.15, 9.3], [.75, .95, 8.15, 9.3], [-.09, .09, 8.15, 9.3]]) slab(b, g, u0, u1, y0, y1, .06, STONE);
  blockBase(b, g, -half, half, 0, BASE, STONE, { row: .37, len: 2.6, out: .07, amount: .07 });
  quoins(b, g, s < 0 ? -half : half - .32, s < 0 ? -half + .32 : half, BASE, SHOULDER - .1, STONE, { teeth: [-s] });
  const end = F(s < 0 ? 'left' : 'right', X), far = s < 0 ? ZF : -ZF;
  // The photograph shows the long side wall blind but for one opening near the rear.
  face(end, s < 0 ? ZE : -ZF, s < 0 ? ZF : -ZE, SHOULDER, [{ u: s < 0 ? -8 : 8, y: 5, w: 1.2, h: 1.5, ...sash }], { run: 6 });
  quoins(b, end, s < 0 ? far - .32 : far, s < 0 ? far : far + .32, BASE, SHOULDER - .1, STONE, { teeth: [s < 0 ? -1 : 1] });
  for (const z of [-.5, 4.8]) downpipe(b, end, s < 0 ? z : -z, .1, SHOULDER - .3, 0x3a3432);
  gable(b, ZE + .35, ZF - .35, cx, half, SHOULDER, APEX, { ...roofing, axis: 'z', over: .12, end: .02 });
  copedGable(b, wallFrame('back', -ZE, cx, 0), half, -3.4, SHOULDER, APEX, storeys([-2.6, 0, 2.6], rows.slice(0, 2), { ...sash, w: 1.4 }), { wallOpt: { ...wall, row: 1, run: 6 }, cope: STONE, foot: .55, lift: .3 });
  banded(b, F(s < 0 ? 'right' : 'left', -XG), ...(s < 0 ? [-ZB, -ZE] : [ZE, ZB]), -3.4, SHOULDER, [], { ...wall, run: 9 });

  // Rear of the wing and of the middle, one window a bay, not photographed.
  const back = F('back', -ZB), rear = ([a, c]) => [-c, -a];
  banded(b, back, ...rear(span(XW, XG)), -3.4, WING, storeys(spread(XW, XG, 3).map(u => -s * u), rows.slice(0, 2), { ...sash, w: 1.4 }), { ...wall, row: 1.2, run: 9 });
  banded(b, back, ...rear(span(XT, XW)), -3.4, MID, storeys(spread(s > 0 ? 9 : 4, XW, s > 0 ? 4 : 5).map(u => -s * u), rows, { ...sash, w: 1.5 }, (u, r) => s > 0 && r < 2 && -u * -s < 15), { ...wall, row: 1.2, run: 9 });
  // End wall of the middle above the roof of the wing.
  const zc = (ZF + ZB) / 2, top = [[-5.5, MID], [0, MID + 2.15], [5.5, MID]], e = wallFrame(s < 0 ? 'left' : 'right', XW, 0, zc); banded(b, e, -5.5, 5.5, WING - .4, MID, [], { ...wall, run: 6 });
  b.pushTri(0, ...top.map(([u, y]) => e(u, y, 0)).sort((p, q) => s * (q[2] - p[2])).map((p, i, A) => A[[0, 2, 1][i]]), jitter(b, BRICK, .05));
  gable(b, ...span(XW, XG + 4.5), (ZW + ZB) / 2, (ZW - ZB) / 2, WING, WING + 2.1, { ...roofing, over: .2, end: 0 });
}
gable(b, -XW, XW, (ZF + ZB) / 2, (ZF - ZB) / 2, MID, MID + 2.15, { ...roofing, over: .2, end: .05 });

// Stair tower: granite pylons, five ribs with four slots of glass between them, the outer slots starting higher, and a carved round above.
{
  const z = 6.35, f = F('front', z), TOP = 14.6, w = XT, y0 = 4.4, ribs = [-1.83, -.98, 0, .98, 1.83], heads = [13.2, 12.6, 12.6, 13.2];
  for (const s of [-1, 1]) { bar(b, f, s < 0 ? -w : 1.95, s < 0 ? -1.95 : w, 0, TOP - .25, -1, .12, STONE); bar(b, f, s < 0 ? -w + .3 : 2, s < 0 ? -2 : w - .3, TOP - .25, TOP + .1, -1, .12, shade(STONE, 1.06)); }
  bar(b, f, -1.95, 1.95, 13.2, TOP - .15, -1, 0, STONE); bar(b, f, -1.95, 1.95, TOP - .15, TOP, -1, .1, shade(STONE, 1.06)); bar(b, f, -1.95, 1.95, y0 - .6, y0, -1, .02, STONE);
  panel(b, F('back', -z + 1), -w, w, MID, TOP, 0, shade(STONE, .85));
  ribs.forEach((u, i) => bar(b, f, u - .16, u + .16, y0, i % 4 ? 12.9 : 13.2, -.4, i % 4 ? .1 : .02, shade(STONE, 1.04)));
  for (let i = 0; i < 4; i++) {
    const a = ribs[i] + .16, c = ribs[i + 1] - .16; bar(b, f, a, c, heads[i], 13.2, -.4, -.02, STONE);
    for (const [lo, hi] of [[y0, 6.1], [6.8, 9.3], [10, heads[i]]]) { panel(b, f, a, c, lo, hi, -.36, 0x3d4a52, i % 3 ? 2 : 1); for (let y = lo + .62; y < hi - .2; y += .62) panel(b, f, a, c, y - .025, y + .025, -.33, WHITE); }
    for (const y of [6.1, 9.3]) panel(b, f, a, c, y, y + .7, -.3, shade(STONE, .9));
  }
  const ring = (r, d, hex) => { for (let i = 0; i < 12; i++) { const P = j => f(r * Math.cos(j * Math.PI / 6), 13.82 + r * Math.sin(j * Math.PI / 6), d); b.pushTri(0, f(0, 13.82, d + .02), P(i), P(i + 1), hex); } };
  ring(.42, .03, shade(STONE, .72)); ring(.3, .05, shade(STONE, 1.08));
  for (let i = 1; i < 16; i++) for (const s of [-1, 1]) panel(b, f, s < 0 ? -w : 2.02, s < 0 ? -2.02 : w, i * .9 - .012, i * .9 + .012, .125, shade(STONE, .7));
  // Brick block behind the tower with its own roof, higher than the ridge.
  const eave = 13.7; for (const s of [-1, 1]) banded(b, F(s < 0 ? 'left' : 'right', 4), s < 0 ? ZB : -ZF + .4, s < 0 ? ZF - .4 : -ZB, MID - .2, eave, [{ u: s < 0 ? 3.6 : -3.6, y: 12.5, w: .9, h: .8, ...sash, rows: 1 }], { ...wall, run: 4 });
  for (const [g, d] of [['front', ZF - .4], ['back', -ZB]]) { const e = F(g, d); banded(b, e, -4, 4, MID - .2, eave, [], wall); b.pushTri(0, e(-4, eave, 0), e(4, eave, 0), e(0, eave + 1, 0), BRICK); }
  gable(b, ZB, ZF - .4, 0, 4, eave, eave + 1, { ...roofing, axis: 'z', over: .2, end: .2 });
}

// Porch: corner piers of rock-faced blocks between smooth edges, a lintel with cut off corners, rock-faced frieze, dentils and cornice.
{
  const W = 3.95, z0 = ZF, z1 = 10.4, y0 = .62, H = 3.35, top = 4.75, pier = 1.05, f = F('front', z1);
  const sides = [[f, -W, W], [F('right', W), -z1, -z0], [F('left', W), z0, z1]];
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-W, -W + pier] : [W - pier, W]; addBox(b, a, c, -2.5, H, z1 - 1.1, z1, STONE); addBox(b, a, c, -2.5, H, z0, z0 + .7, STONE);
    rockFaced(b, f, a + .06, c - .06, y0 - .35, H, STONE, { row: .56, len: .5 });
    for (const [g, u0, u1] of [[s < 0 ? sides[2][0] : sides[1][0], ...(s < 0 ? [z1 - 1.05, z1 - .06] : [-z1 + .06, -z1 + 1.05])]]) rockFaced(b, g, u0, u1, y0 - .35, H, STONE, { row: .56, len: .5 });
    const P = [[a, 0], [c, 0]].map(([x]) => x), inner = s < 0 ? P[1] : P[0], t = s < 0 ? .55 : -.55; // the cut corner of the opening
    b.pushTri(0, ...(s < 0 ? [[inner, H - .5, z1], [inner + t, H, z1], [inner, H, z1]] : [[inner, H - .5, z1], [inner, H, z1], [inner + t, H, z1]]), STONE);
    b.pushQuad(0, ...(s < 0 ? [[inner, H - .5, z1], [inner, H - .5, z1 - 1.1], [inner + t, H, z1 - 1.1], [inner + t, H, z1]] : [[inner, H - .5, z1 - 1.1], [inner, H - .5, z1], [inner + t, H, z1], [inner + t, H, z1 - 1.1]]), shade(STONE, .8));
  }
  for (const [g, u0, u1] of sides) {
    panel(b, g, u0, u1, H, top, 0, STONE); rockFaced(b, g, u0 + .1, u1 - .1, H + .12, H + .55, STONE, { row: .43, len: 1.9, d: .02, swell: .12 });
    slab(b, g, u0 - .08, u1 + .08, H + .6, H + .74, .1, shade(STONE, 1.05), { under: true }); dentils(b, g, [[u0, top - .1], [u1, top - .1]], shade(STONE, .95), { step: .36, w: .2, h: .3, drop: 0, out: .08 });
    slab(b, g, u0 - .14, u1 + .14, top - .1, top + .08, .16, shade(STONE, 1.06), { under: true });
  }
  addBox(b, -W, W, top + .02, top + .07, z0, z1, 0x9d998e); b.pushQuad(0, [-W, H, z0], [W, H, z0], [W, H, z1], [-W, H, z1], 0xb9bd9c);
  for (let i = 1; i < 14; i++) b.pushQuad(0, [-W + 1, H - .01, z0 + i * .33], [W - 1, H - .01, z0 + i * .33], [W - 1, H - .01, z0 + i * .33 + .03], [-W + 1, H - .01, z0 + i * .33 + .03], 0x8d9176);
  // Three openings with flat arched heads in the granite wall behind.
  const g = F('front', z0 + .5); panel(b, g, -W + .2, W - .2, y0, H, 0, shade(STONE, .92));
  for (const [u, w, h] of [[-1.75, .8, 2.15], [0, 1.9, 2.4], [1.75, .8, 2.15]]) {
    const P = [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, y0 + h - .16], [u + w / 4, y0 + h], [u - w / 4, y0 + h], [u - w / 2, y0 + h - .16]];
    for (let i = 2; i < 6; i++) b.pushTri(u ? 1 : 2, g(...P[0], .02), g(...P[i - 1], .02), g(...P[i], .02), 0x4b565a);
    for (const v of u ? [0] : [-.5, 0, .5]) panel(b, g, u + v - .035, u + v + .035, y0, y0 + h - .1, .04, 0x7a6a58); panel(b, g, u - w / 2, u + w / 2, y0 + 1.95, y0 + 2.02, .04, 0x7a6a58);
  }
  landing(b, 0, 6.9, z1 - .02, .3, y0, 0xb7b3a8, { n: 3, tread: .36 }); addBox(b, -W + .15, W - .15, -2.5, y0 - .005, z0, z1, 0xb7b3a8);
}

// Rear additions as mapped, plain brick boxes that stand apart from the protected front.
for (const [x0, x1, z, y] of [[-3.6, 3.4, -11.8, 11.2], [7.8, 15.3, -12.3, 7.4]]) {
  banded(b, F('back', -z), -x1, -x0, -3.4, y, storeys([-(x0 + x1) / 2 - 1.7, -(x0 + x1) / 2 + 1.7], rows.slice(0, y > 9 ? 3 : 2), { ...sash, w: 1.5 }, () => false), { ...wall, row: 1.2, run: 8 });
  banded(b, F('left', -x0), z, ZB, -3.4, y, [], { ...wall, row: 1.6, run: 8 }); banded(b, F('right', x1), -ZB, -z, -3.4, y, [], { ...wall, row: 1.6, run: 8 });
  addBox(b, x0 - .1, x1 + .1, y, y + .22, z - .1, ZB, 0x9b978d, 0, { bottom: true });
}
// Pines pruned into clouds, a clipped hedge and mounds of azalea before the wings.
for (const s of [-1, 1]) {
  for (const [x, h] of [[33.5, 3.7], [20, 3.8]]) cloudPine(k, s * x, 9.6, h, { seed: x + s });
  addBox(b, s * 9, s * 38, -.5, .55, 12.3, 13.1, 0x4c5f35); for (let i = 0; i < 6; i++) shrub(k, s * (11.5 + i * 4.6), 11, 1.5, { h: .6, seed: i + 9, sub: 0, hex: i % 2 ? '#6e5a45' : '#5f6a3c' });
}
addStrut(b, [0, MID + 2, 1], [0, 19.5, 1], .05, 0xd2d4d3);

await publish(b, {
  id: 'iksan-agricultural-school-main-hall', record: '79-0007580000000-35', name: '익산 구 이리농림고등학교 본관', en: 'Main Hall of the Former Iri Agricultural and Forestry High School, Iksan', gu: '익산', enGu: 'Iksan',
  ...placeAt([35.943135, 126.958502], 0, [-.56, .11]), ry: .851,
  footprint: [[-X - .4, ZE - .4], [-XG, ZE - .4], [-4, -12.2], [15.8, -12.8], [XG, ZE - .4], [X + .4, ZE - .4], [X + .4, 7], [38.2, 13.4], [-38.2, 13.4], [-X - .4, 7]],
  coll: [[-X, -XG, ZE, ZF, 9], [XG, X, ZE, ZF, 9], [-XG, XG, ZB, ZF, WING], [-XW, XW, ZB, ZF, MID], [-3.6, 3.4, -11.8, ZB, 11.2], [7.8, 15.3, -12.3, ZB, 7.4], [-3.95, -2.9, 9.3, 10.4, 4.8], [2.9, 3.95, 9.3, 10.4, 4.8], [-3.5, 3.5, ZF, 10.7, .62], [-38, -9, 12.3, 13.1, .55], [9, 38, 12.3, 13.1, .55]],
  documented: 'Second main hall of the Iri Agricultural and Forestry School, built in 1963 of red brick; the stair hall over the main entrance and the porch before it are of granite and mark the front; 1,002 m2 without the later addition at the rear.',
  estimated: 'heights, the rear and the plain additions behind (not photographed, drawn on the mapped outline), the size of the brick block behind the tower, the round relief on the tower, planting. The lettering on the front is not legible and is left out.',
});
