// Main hall of Gwangju National University of Education (1939, built for the normal school): a very long two storey bar of
// orange-red brick with cream bands, a coral roof, a tall gabled centre with an arched niche window and a heavy porch.
import { addBox, addStrut, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { raking, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening } from '../modern-west/parts-openings.mjs';
import { plate } from '../modern-west/parts-roofs.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { gable, hip } from './parts-roofs.mjs';
import { banded, blockBase, slab, spread } from './parts-walls.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(39), k = kitOf(b), BRICK = 0xa45f42, CREAM = 0xe6dfcb, ROOF = 0xb35a52, FRAME = 0x34312f, BASE = 0xa8a298, BROWN = 0x5d4540;
const X = 48.6, Z = 6, FLOOR = .5, EAVE = 8.3, RIDGE = 11.2, CX = 4.2, W = 6.1, FRONT = Z + .85, SHOULDER = 9.4, APEX = 13;
const brick = { hex: BRICK, row: 1.1, run: 9, amount: .06 }, sash = { w: 1.75, h: 2.15, cols: 2, rows: 1, meet: .68, frame: FRAME, lit: .3, depth: .22 }, LOW = 1.25, UP = 5.05;
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
const BAND = [4.05, 4.75], END = 3.6, belt = (f, u0, u1) => { slab(b, f, u0, u1, ...BAND, .08, CREAM, { under: true }); slab(b, f, u0, u1, 7.5, EAVE - .16, .06, shade(CREAM, .9)); };

// Two rows of wide windows, a cream band between the floors and another below the eaves.
function range(f, u0, u1, n, extra = []) {
  const U = spread(u0, u1, n);
  banded(b, f, u0, u1, FLOOR, EAVE, [...U.flatMap(u => [{ u, y: LOW, ...sash }, { u, y: UP, ...sash }]), ...extra], brick);
  for (const u of U) for (const y of [LOW, UP]) slab(b, f, u - .95, u + .95, y - .12, y, .08, shade(BRICK, .8));
  belt(f, u0, u1); blockBase(b, f, u0, u1, -.4, FLOOR, BASE);
}
range(front, -X + END, CX - W, 16); range(front, CX + W, X - END, 13);
range(rear, -X, -18.7, 11); range(rear, 10.8, X, 14);

// Stair bay at both ends of the front: a side door under a brown hipped hood, a tall window above it.
for (const s of [-1, 1]) {
  const u = s * (X - END / 2), u0 = u - END / 2, u1 = u + END / 2;
  banded(b, front, u0, u1, FLOOR, EAVE, [{ u, y: FLOOR, w: 1.7, h: 2.3, kind: 'door', leaves: 2, glass: .75, hex: 0x3f5a50, lit: .6 }, { u, y: 3.65, w: 1.5, h: 3.85, cols: 1, rows: 5, frame: FRAME, depth: .2, lit: .5 }], brick);
  slab(b, front, u0, u1, 7.5, EAVE - .16, .06, shade(CREAM, .9)); blockBase(b, front, u0, u1, -.4, FLOOR, BASE);
  hip(b, u - 1.3, u + 1.3, Z, Z + 1.7, 3.05, .55, { hex: BROWN, step: .8, rib: .04, over: .1, fascia: .16, fasciaHex: shade(BROWN, .8), ridgeR: .05 });
  for (const v of [-1.2, 1.2]) addStrut(b, [u + v, -.5, Z + 1.55], [u + v, 2.95, Z + 1.55], .06, BROWN);
  addBox(b, u - 1.3, u + 1.3, -3.4, FLOOR - .05, Z, Z + 1.5, BASE); addBox(b, u - 1.3, u + 1.3, -3.4, FLOOR / 2, Z + 1.5, Z + 1.85, BASE);
}

// Gable ends: narrow windows, cream band and a broad cream board under the verge.
const top = [[-Z, EAVE], [0, RIDGE], [Z, EAVE]];
for (const f of [left, right]) {
  wall(b, f, -Z, Z, FLOOR, RIDGE, [-3.4, 0, 3.4].flatMap(u => [LOW, UP].map(y => ({ u, y, ...sash, w: 1, cols: 1 }))), { ...brick, run: 5, top });
  slab(b, f, -Z, Z, ...BAND, .08, CREAM, { under: true });
  raking(b, f, top, CREAM, { layers: [[-.75, -.02, .1]], back: 0 }); blockBase(b, f, -Z, Z, -.4, FLOOR, BASE);
}
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, shade(BASE, .8));
gable(b, -X, X, 0, Z, EAVE, RIDGE, { hex: ROOF, step: 1.35, rib: .09, over: .75, end: .7, thick: .24, edge: CREAM, under: shade(CREAM, .8) });

// The gabled centre rises above the roof as a parapet on short level shoulders.
{
  const f0 = wallFrame('front', FRONT), f = (u, y, d) => f0(CX + u, y, d), line = [[-W, SHOULDER], [-W + .7, SHOULDER], [0, APEX], [W - .7, SHOULDER], [W, SHOULDER]];
  const middle = [-2, 0, 2].map(u => ({ u, y: UP, ...sash, w: 1.65, h: 2.2 })), door = { u: 0, y: FLOOR, w: 3.4, h: 2.7, kind: 'door', leaves: 4, glass: .82, hex: 0x4a3f38, lit: 1, depth: .3 };
  const niche = { u: 0, y: 9.55, w: .85, h: 1.55, kind: 'arch', cols: 2, rows: 2, frame: FRAME, trim: shade(BRICK, .8), depth: .25, arch: { band: .16, sill: false, lit: true, lite: false } };
  wall(b, f, -W, W, FLOOR, APEX, [...middle, door, niche, ...[-4.5, 4.5].flatMap(u => [LOW, UP].map(y => ({ u, y, ...sash, w: .8, cols: 1 })))], { ...brick, run: 5, top: line });
  // Cream surround of the three middle windows, and the round corbel that carries the niche.
  slab(b, f, -3.15, 3.15, UP + 2.2, UP + 3, .12, CREAM);
  for (const u of [-3, -1, 1, 3]) bar(b, f, u - .16, u + .16, UP, UP + 2.2, 0, .12, CREAM);
  for (let i = 0; i < 4; i++) { const r = .75 * Math.cos(i * .38), y = 9.5 - i * .17; bar(b, f, -r, r, y - .17, y, 0, .34 * Math.cos(i * .38), CREAM); }
  for (const s of [-1, 1]) {
    const x = CX + s * W, side = [[x, FLOOR, FRONT], [x, FLOOR, Z], [x, EAVE, Z], [x, EAVE, FRONT]], z = Z * (RIDGE - SHOULDER) / (RIDGE - EAVE), high = [[x, EAVE, FRONT], [x, EAVE, Z], [x, SHOULDER, z], [x, SHOULDER, FRONT]];
    for (const q of [side, high]) b.pushQuad(0, ...(s > 0 ? q : q.reverse()), BRICK);
    // Roof behind the parapet, falling back to the main ridge.
    const S = [x, SHOULDER, FRONT - .2], C = [x, SHOULDER, z], A = [CX, APEX - .15, FRONT - .2], B = [CX, RIDGE + .05, 0];
    plate(b, ...(s > 0 ? [S, C, B, A] : [C, S, A, B]), { hex: ROOF, thick: 0, ribs: 1.2, rib: .07 });
    downpipe(b, front, x + s * .25, 0, EAVE - .1, BROWN);
    slab(b, f, s > 0 ? 3.6 : -W, s > 0 ? W : -3.6, ...BAND, .08, CREAM);
  }
  raking(b, f, line, CREAM, { layers: [[-.06, .16, .16]], back: -.35 });
  addBox(b, CX - W, CX + W, -3.4, FLOOR, Z, FRONT, BASE); blockBase(b, f, -W, W, -.4, FLOOR, BASE);
}
// Porch with a deep cream entablature on square piers, driven under from both sides.
{
  const D = 11, w = 4.1;
  addBox(b, CX - w, CX + w, 3.35, 4.65, FRONT, D, CREAM, 0, { bottom: true });
  addBox(b, CX - w - .12, CX + w + .12, 4.65, 4.82, FRONT, D + .12, shade(CREAM, 1.05), 0, { bottom: true });
  addBox(b, CX - w + .25, CX + w - .25, 4.82, 4.86, FRONT, D - .15, 0x6f8f72);
  for (const s of [-1, 1]) for (const z of [D - .45, FRONT + 1]) { addBox(b, CX + s * (w - .45) - .32, CX + s * (w - .45) + .32, -.4, 3.35, z - .32, z + .32, BRICK); addBox(b, CX + s * (w - .45) - .4, CX + s * (w - .45) + .4, -3.4, .55, z - .4, z + .4, BASE); }
  addBox(b, CX - 2.6, CX + 2.6, -3.4, FLOOR, FRONT, FRONT + 1.3, BASE); steps(b, { u: CX, w: 5.2, edge: FRONT + 1.3, y0: 0, y1: FLOOR, n: 2, hex: BASE, cheek: false });
  panel(b, (u, y, d) => [CX + u, y, FRONT + 2 - d], -.35, .35, 3.3, 3.34, 0, 0xf3e6c0, 2);
}
// Shallow projection behind the centre, as mapped, under a flat roof.
{
  const z = -10.4, x0 = -10.8, x1 = 18.7, f = wallFrame('back', -z);
  banded(b, f, -x1, -x0, FLOOR, 7.9, spread(-x1, -x0, 10).flatMap(u => [{ u, y: LOW, ...sash }, { u, y: UP, ...sash }]), brick);
  slab(b, f, -x1, -x0, ...BAND, .08, CREAM, { under: true }); addBox(b, x0, x1, -3.4, FLOOR, z, -Z, BASE);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q = [[x, FLOOR, -Z], [x, FLOOR, z], [x, 7.9, z], [x, 7.9, -Z]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), BRICK); }
  addBox(b, x0 - .3, x1 + .3, 7.9, 8.25, z - .3, -Z, CREAM, 0, { bottom: true });
}
for (const u of [-34, -22.5, -12, 20, 32]) downpipe(b, front, u, 0, EAVE - .1, BROWN);
drawOpening(b, rear, { u: -31.4, y: FLOOR, w: 1.5, h: 2.2, kind: 'door', glass: .6, hex: 0x4a3f38, depth: -.04, wallHex: BRICK });

// The row of cloud pruned pines in front, with a clipped hedge at their feet.
[[-38.5, 5], [-24, 4.6], [16.5, 4.4], [35.5, 5.1]].forEach(([x, h], i) => cloudPine(k, x, Z + 2.9, h, { seed: i + 3 }));
for (const x of [-31, -17, -9, 13, 24, 30]) shrub(k, x, Z + 2.2, 1.1, { h: 1, seed: Math.round(x + 60) });

await publish(b, {
  id: 'gwangju-education-university-hall', record: '79-0000970000000-24', name: '광주교육대학교 본관', en: 'Gwangju National University of Education Main Hall', gu: '광주 북구', enGu: 'Buk-gu, Gwangju',
  ...placeAt([35.165452, 126.925178], -.2912, [.8, .6]),
  footprint: [[-49.3, -6.8], [-11.2, -6.8], [-11.2, -11], [19.1, -11], [19.1, -6.8], [49.3, -6.8], [49.3, 7.8], [8.6, 7.8], [8.6, 11.4], [-.2, 11.4], [-.2, 7.8], [-49.3, 7.8]],
  coll: [[-X, X, -Z, Z, EAVE], [CX - W, CX + W, Z, FRONT, SHOULDER], [-10.8, 18.7, -10.4, -Z, 8], [.05, .85, 10, 11, 4.6], [7.55, 8.35, 10, 11, 4.6]],
  documented: 'Built in 1939 as classrooms of the Gwangju normal school, two storeys of red brick, 2,356.47 m2, projecting porch, gable over the middle of the front, above the porch a round-arched window carried by a half-round corbel.',
  estimated: 'heights, number of windows, rear side, door behind the porch (hidden by trees in the photographs), planting. The porch stands off the exact middle as the mapped outline has it.',
});
