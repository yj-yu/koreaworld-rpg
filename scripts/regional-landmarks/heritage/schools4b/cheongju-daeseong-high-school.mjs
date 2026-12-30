// Main building of Daeseong High School, Cheongju: 65 m of red brick in two storeys under one tiled ridge, coped gables on both ends and
// on three wings behind, paired windows under a long pale lintel, a clock over the entrance and the covered stand on the playing field.
import { addBox, addPolyFrustum, addStrut, bar, handrail, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { cloudPine } from '../civic-east/parts-garden.mjs';
import { deepDoor, landing } from '../schools-east/parts-fronts.mjs';
import { copedGable } from '../schools-east/parts-gables.mjs';
import { clippedJuniper } from '../schools-east/parts-trees.mjs';
import { trims } from '../schools3/parts-masonry.mjs';
import { crossGable, gable } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, belts, slab } from '../schools-west/parts-walls.mjs';
import { whiteSash } from './parts-brick.mjs';

const b = start(1936), k = kitOf(b), BRICK = 0x995140, DARK = 0x773c31, PALE = 0xb9b0a0, RED = 0x96373b, X = 32.75, Z0 = -5.1, Z1 = 7.1, CZ = 1, HALF = 6.1, EAVE = 9.3, RIDGE = 12.9, PITCH = (RIDGE - EAVE) / HALF;
const WALL = { hex: BRICK, row: .8, run: 6, amount: .08 }, ROOF = { hex: 0x5b5a56, step: 1.6, rib: .09, amount: .1, over: .42, end: 0, edge: RED, under: 0x6b5b50 }, hollow = { cols: 1, rows: 1, lit: 0, depth: .14, frame: 0xe6e6e1 };
const at = (side, d, cx = 0, cz = 0) => wallFrame(side, d, cx, cz), win = (U, y, w = 1.5, h = 2.2) => U.map(u => ({ u, y, w, h }));

/** Brick wall with white windows: dark foot, corbelled courses under the eaves. lintel false leaves the pale stones out. */
function wall(f, u0, u1, open, { top = EAVE, lintel = .36, eaves = true, cut = [] } = {}) {
  banded(b, f, u0, u1, .42, top, [...open.map(o => ({ ...o, ...hollow })), ...cut], WALL); banded(b, f, u0, u1, -3.4, .42, [], { hex: 0x3f2c29, row: 2, run: 9, d: .05 });
  dress(f, open, lintel); if (eaves) belts(b, f, u0, u1, DARK, [[top - .62, .16, .06], [top - .4, .16, .12], [top - .2, .2, .2]]);
}
function dress(f, open, lintel = .36) { for (const o of open) whiteSash(b, f, o); if (lintel) trims(b, f, open, PALE, { lintel, sill: 0, lap: .16, out: .05 }); }
/** Gable that climbs over the roof under a red metal coping, with two brick courses following its slope. */
function gableEnd(f, half, apex, open) {
  const top = copedGable(b, f, half, .42, EAVE, apex, open.map(o => ({ ...o, ...hollow })), { wallOpt: { hex: BRICK, row: .8, run: 6, amount: .08, bond: .03 }, cope: RED, lift: .5, foot: .8, thick: .2, out: .16 });
  raking(b, f, top, DARK, { layers: [[-.3, -.02, .1], [-.5, -.3, .05]], back: 0 }); banded(b, f, -half, half, -3.4, .42, [], { hex: 0x3f2c29, row: 2, run: 9, d: .05 }); dress(f, open);
}

// Front: windows in pairs between the red downpipes, a wide one at each end above a side door.
{
  const f = at('front', Z1), L = [-26.6, -24.5, -21.9, -19.8, -17.2, -15.1, -12.7, -10.7, -7.8, -5.8, -3.8, -1.9], R = [7.4, 9.3, 11.3, 13.3, 15.4, 17.7, 19.8, 21.9, 24, 26.2];
  for (const [a, c, U, end] of [[-X, -1.05, L, -30.2], [6.65, X, R, 30.1]]) {
    const up = [...win(U, 5.8), ...win([end], 5.8, 2.1)], low = win(U, 1), door = { u: end, y: .42, w: 2.3, h: 2.75, kind: 'door', leaves: 2, glass: .55, hex: 0x3c4346, depth: .5, lit: .3 };
    wall(f, a, c, [...up, ...low], { lintel: 0, cut: [door] }); slab(b, f, a, c, 8.02, 8.42, .05, PALE); slab(b, f, a + (a < 0 ? 4.4 : 0), c - (a < 0 ? 0 : 4.4), 3.22, 3.56, .05, PALE);
    slab(b, f, a, c, 4.55, 4.75, .42, 0xdad6ca, { under: true }); bar(b, f, end - 1.5, end + 1.5, 3.3, 3.5, 0, 1.1, 0x4b5153); landing(b, end, 2.6, Z1, .9, .4, 0xa8a298, { n: 2 });
  }
  for (const u of [-28.3, -18.5, -9.2, -2.8, 8.4, 12.3, 20.8, 28]) downpipe(b, f, u, .2, EAVE - .1, RED, .02);
}
// Entrance bay: concrete posts and lights in the upper storey, a brick parapet with the school clock between two piers.
{
  const cx = 2.8, w = 3.85, z = Z1 + .75, f = at('front', z, cx), P = 10.7;
  banded(b, f, -w, w, -3.4, 4.6, [{ u: 0, y: .45, w: 3.6, h: 3.1, kind: 'none', cols: 1, rows: 1, lit: 0, depth: 1.1 }], WALL); deepDoor(b, f, 0, .45, 3.6, 3.1, { depth: .9, wall: PALE, leaves: 4, frame: 0x8f9490, open: 1 }); landing(b, cx, 5.4, z, 1.6, .45, 0xa8a298, { n: 3 });
  for (const s of [-1, 1]) { bar(b, f, s * 2.1 - .26, s * 2.1 + .26, .45, 3.75, 0, .14, PALE); banded(b, f, s < 0 ? -w : 2.75, s < 0 ? -2.75 : w, 4.6, 8.7, [], WALL); panel(b, f, s * 1.85 - .5, s * 1.85 + .5, 5.5, 8.5, -.2, 0x46545c, 1); }
  bar(b, f, -2.5, 2.5, 3.55, 3.85, 0, .14, PALE); bar(b, f, -w, w, 4.55, 4.75, 0, .42, 0xdad6ca); panel(b, f, -2.75, 2.75, 4.75, 5.5, 0, PALE); panel(b, f, -2.75, 2.75, 8.4, 8.7, 0, PALE);
  for (const u of [-2.55, -1.12, 1.12, 2.55]) bar(b, f, u - .22, u + .22, 4.75, 8.7, -.3, .06, PALE); whiteSash(b, f, { u: 0, y: 5.5, w: 1.8, h: 2.9 }, { d: -.2, cols: 3 });
  bar(b, f, -w - .15, w + .15, 8.7, 8.92, -.4, .4, 0xdad6ca); addBox(b, cx - w, cx + w, 8.9, P, z - 3.2, z, BRICK); addBox(b, cx - w - .08, cx + w + .08, P, P + .14, z - 3.2, z + .1, PALE);
  for (const s of [-1, 1]) { bar(b, f, s * 1.2 - .17, s * 1.2 + .17, 8.92, 11.6, -.2, .14, PALE); panel(b, at(s < 0 ? 'left' : 'right', w, cx), s < 0 ? Z1 : -z, s < 0 ? z : -Z1, -3.4, 8.9, 0, shade(BRICK, .9)); }
  bar(b, f, -.9, .9, 9, 10.8, 0, .2, 0x2c4796); panel(b, f, -.62, .62, 9.28, 10.52, .21, 0xe7ebee); for (const [u, y] of [[-.76, 9.14], [.76, 9.14], [-.76, 10.66], [.76, 10.66]]) panel(b, f, u - .07, u + .07, y - .07, y + .07, .21, 0xe9e2b0);
  b.pushTri(0, f(-.05, 9.88, .23), f(.05, 9.88, .23), f(-.36, 10.12, .23), 0x23282c); b.pushTri(0, f(0, 9.84, .235), f(.06, 9.94, .235), f(.44, 10.2, .235), 0x23282c);
}
// Ends. Right: stairs in the rear bay, so its windows sit at half height. Left: one window was bricked up and shows as a pale patch.
{
  const r = at('right', X, 0, CZ), l = at('left', X, 0, CZ);
  gableEnd(r, HALF, RIDGE, [...win([-4.2, -1.65, .9, 3.9], 5.85), ...win([-4.25, -1.7], 1.2), ...win([3.9], 2.6, 1.5, 1.75)]); slab(b, r, -5.1, 4.9, 8.03, 8.4, .06, PALE); slab(b, r, -5.4, 2.4, 3.4, 3.8, .06, PALE);
  for (const u of [-.35, 1.95]) bar(b, r, u - .28, u + .28, .3, 3.5, -.02, .06, PALE); panel(b, r, -.07, 1.67, .42, 3.4, .02, 0x3b4346, 1); for (let i = 0; i < 9; i++) panel(b, r, -.03 + i * .2, .02 + i * .2, .5, 2.7, .05, 0x9ba0a0);
  gableEnd(l, HALF, RIDGE, [...win([-.9, 1.6, 4], 5.85), ...win([-.9, 4], 1.4)]); slab(b, l, -1.9, 5.1, 8.03, 8.4, .06, PALE);
  panel(b, l, -4.85, -2.75, 4.7, 8.15, .012, 0xa4877a); panel(b, l, -4.5, -3.1, 5, 7.6, .02, shade(BRICK, .92)); for (const y of [4.7, 7.65]) slab(b, l, -4.8, -2.8, y, y + .28, .04, 0xd8d3c8);
}
// Rear wall and the three gabled wings. half, z: width and end of the wing; list: windows of its gable.
const wings = [
  { cx: 27.7, half: 5.05, z: -7.5, open: [...win([-3, -.4], .7, 1.6, 1.3), ...win([-3], 3.4, 1.6, 1.8), ...win([-.4], 4.9, 1.6, 1.9), ...win([2.9], 6.1, 1.5, 1.9)], out: 1 },
  { cx: 2.85, half: 4.25, z: -11.1, open: [...win([-2.5, 0, 2.5], 5.6, 1.4, 2), ...win([-2.5, 2.5], 1.2, 1.4, 2)], out: 0 },
  { cx: -27.7, half: 5.05, z: -7.5, open: [...win([-2.6, 2.6], 5.8), ...win([-2.6, 2.6], 1)], out: -1 },
];
for (const { cx, half, z, open, out } of wings) {
  const g = at('back', -z, cx), apex = EAVE + half * PITCH; gableEnd(g, half, apex, open);
  crossGable(b, cx, half, EAVE, apex, z + .3, zz => RIDGE - PITCH * Math.abs(zz - CZ), { ...ROOF, face: -1 });
  for (const s of [-1, 1]) { const f = at(s < 0 ? 'left' : 'right', half, cx), [u0, u1] = s < 0 ? [z, Z0] : [-Z0, -z], m = (u0 + u1) / 2, long = u1 - u0 > 4; wall(f, u0, u1, s === out ? win([m], 3.2, 1.6, 1.8) : long ? [...win([m], 6, 1.6, 1.8), ...win([m + s], 3.3, 1.6, 1.8)] : []); }
}
for (const s of [-1, 1]) slab(b, at('back', 11.1, 2.85), s * .32 - .12, s * .32 + .12, 10.2, 11, .02, 0x2a2523);
{
  const f = at('back', -Z0); for (const [a, c, U] of [[-22.65, -7.1, [-20.7, -18.1, -15.6, -13.1, -10.6, -8.3]], [1.4, 22.65, [3.2, 5.6, 8.1, 10.6, 13.1, 15.6, 18.1, 20.6]]]) {
    wall(f, a, c, [...win(U, 5.8, 1.6), ...win(U, 1.1, 1.6)]); slab(b, f, a, c, 4.55, 4.75, .55, 0xb9b5aa, { under: true }); for (const u of [a + .3, (a + c) / 2 + .1, c - .3]) downpipe(b, f, u, .2, EAVE - .1, RED, .02);
  }
}
gable(b, -X + .3, X - .3, CZ, HALF, EAVE, RIDGE, ROOF);

// Covered stand on the edge of the playing field, two flights along its front and a store below the deck.
{
  const cx = 2.8, z0 = 17.6, z1 = 21.4, w = 5.6, y = 2.35; addBox(b, cx - w, cx + w, -3, y - .2, z0, z1 - 1.2, BRICK); addBox(b, cx - w - .1, cx + w + .1, y - .2, y, z0 - .1, z1 - 1.1, 0xe4dfd0, 0, { bottom: true });
  panel(b, at('front', z1 - 1.18, cx), -1.7, 1.7, 0, 1.95, 0, 0x8c969c); for (const u of [-.85, 0, .85]) panel(b, at('front', z1 - 1.16, cx), u - .02, u + .02, 0, 1.95, 0, 0x6c767c);
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = cx + s * (1.7 + i * .396), c = a + s * .396, h = y - (i + 1) * y / 11; addBox(b, Math.min(a, c), Math.max(a, c), -.8, h, z1 - 1.2, z1, i % 2 ? 0xe4dfd0 : 0xd6d0c0); }
  addBox(b, cx - 1.7, cx + 1.7, y - .2, y, z1 - 1.2, z1, 0xe4dfd0, 0, { bottom: true });
  for (const s of [-1, 1]) handrail(b, [[cx + s * 1.7, y, z1 - .1], [cx + s * 5.66, .1, z1 - .1]], { h: .9, rails: 2, hex: 0xb9bcbb, step: 2 }); handrail(b, [[cx - w, y, z0], [cx + w, y, z0]], { h: 1, rails: 2, hex: 0xb9bcbb, step: 1.9 }); handrail(b, [[cx - 1.7, y, z1 - .1], [cx + 1.7, y, z1 - .1]], { h: 1, rails: 2, hex: 0xb9bcbb });
  for (const s of [-1, 1]) for (const u of [w - .15, 1.9]) for (const z of [z0 + .2, z1 - 1.4]) addStrut(b, [cx + s * u, y, z], [cx + s * u, 5.4, z], .07, 0xc9cbc8);
  addBox(b, cx - w - .25, cx + w + .25, 5.4, 6.55, z0 - .3, z1 - .3, 0xe6dfc6, 0, { bottom: true });
}
// Front beds: clipped junipers, pruned pines, low cushions and a memorial boulder without its lettering.
[[-11.6, 4.7, 3], [13.6, 4.8, 5], [21.8, 4.4, 7], [-17.5, 2.6, 9]].forEach(([x, h, s]) => clippedJuniper(b, x, 9.9, h, { r: h * .27, tiers: 3, seed: s, hex: 0x3f5a34 }));
[[-23.5, 4, 2], [17.8, 3.7, 4]].forEach(([x, h, s]) => cloudPine(b, x, 10.2, h, 0, { seed: s }));
for (let i = 0; i < 11; i++) { const x = -30 + i * 6; if (Math.abs(x - 2.8) > 4) shrub(k, x, 11.8 + (i % 3) * .4, .95, { h: .5, seed: i + 2, sub: 0, hex: i % 4 ? '#4c6a34' : '#6b7f45' }); }
addPolyFrustum(b, { cx: 23.7, cz: 13.2, y0: -.6, y1: .95, r0: 1.5, r1: 1.25, sides: 7, hex: 0x8f928f }); addPolyFrustum(b, { cx: 23.6, cz: 13.2, y0: .95, y1: 2.9, r0: 1.75, r1: .55, sides: 6, hex: jitter(b, 0x73777a, .05), rotation: .4 });

await publish(b, {
  id: 'cheongju-daeseong-high-school', record: '79-0000060000000-33', name: '청주 대성고등학교 본관', en: 'Main Building of Daeseong High School, Cheongju', gu: '청주', enGu: 'Cheongju',
  ...placeAt([36.653471, 127.490737], .0499, [.3, 0]),
  footprint: [[-X - .4, -8], [-22.4, -8], [-22.4, -6], [-1.8, -6], [-1.8, -11.7], [7.6, -11.7], [7.6, -6], [22.4, -6], [22.4, -8], [X + .4, -8], [X + .4, 14], [9, 14.4], [9, 21.8], [-3.4, 21.8], [-3.4, 14.4], [-X - .4, 14]],
  coll: [[-X, X, Z0, Z1, EAVE], [-X, -22.65, -7.5, Z0, EAVE], [22.65, X, -7.5, Z0, EAVE], [-1.4, 7.1, -11.1, Z0, EAVE], [-1.05, 6.65, Z1, Z1 + .75, 10.7], [-2.8, 8.4, 17.6, 20.2, 2.35], [1.1, 4.5, 20.2, 21.4, 2.35], [.1, 5.5, Z1 + .75, Z1 + 2.35, .45], [22.2, 25.2, 11.9, 14.6, 2.6]],
  documented: 'Two storey school of red brick built in 1936; the middle with the main entrance stands forward a little, belts run along both storeys and tall windows repeat between them; floor area 1,566.3 m2.',
  estimated: 'heights, the entrance doors behind the stand, the rear windows on the left half, the distance of the stand from the building, and the plants. The two later annexes behind the building, the covered walk and the lettering of the boulder are left out.',
});
