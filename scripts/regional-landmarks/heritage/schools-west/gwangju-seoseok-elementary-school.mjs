// Seoseok Elementary School, Gwangju: the gymnasium of 1930, a gabled brick hall without inner columns, and the long two storey
// main building of 1935 with a chimney pier at every classroom, both in dark red brick with cream bands.
import { addBox, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { raking, wall } from '../modern-west/parts-walls.mjs';
import { cloudPine } from '../modern-east/parts-yard.mjs';
import { gable, hip } from './parts-roofs.mjs';
import { banded, belts, blockBase, oculus, piers, slab, spread } from './parts-walls.mjs';
import { bench, coveredWalk } from './parts-yard.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(30), k = kitOf(b), BRICK = 0x7f4034, CREAM = 0xe3dac2, GREEN = 0x3f6b57, TEAL = 0x4f9a80, FRAME = 0x3c3b3b, BASE = 0x9c958a;
const brick = { hex: BRICK, row: .95, run: 7, amount: .08 };

// ---- main building: x0..x1 by z0..z1, one classroom of four windows between two chimney piers ----
const FLOOR = .55, EAVE = 8.3, low = 1.45, up = 5.05, sash = { w: 1.55, h: 2.15, cols: 2, rows: 1, meet: .3, frame: FRAME, lit: .3 };
function rooms(f, u0, u1, n, { pier = true, perRoom = 4, pane = sash } = {}) {
  const w = (u1 - u0) / n, U = Array.from({ length: n }, (_, i) => spread(u0 + w * i + .45, u0 + w * (i + 1) - .45, perRoom)).flat();
  banded(b, f, u0, u1, FLOOR, EAVE, U.flatMap(u => [{ u, y: low, ...pane }, { u, y: up, ...pane }]), { ...brick, run: 12, row: 1.3 });
  // Lintel and sill courses run through as cream bands, the sills a little sloped.
  for (let i = 0; i < n; i++) belts(b, f, u0 + w * i + .3, u0 + w * (i + 1) - .3, CREAM, [[low - .26, .24, .2], [low + 2.17, .2, .07], [up - .26, .24, .2]]);
  if (pier) for (let i = 0; i <= n; i++) {
    const u = Math.min(u1 - .35, Math.max(u0 + .35, u0 + w * i));
    piers(b, f, [u], .7, -.5, EAVE - .2, .42, shade(BRICK, .92)); bar(b, f, u - .35, u + .35, EAVE - .2, EAVE + 1.35, -.45, .42, shade(BRICK, .92));
    bar(b, f, u - .42, u + .42, EAVE + 1.35, EAVE + 1.5, -.5, .5, shade(BRICK, .75));
  }
  blockBase(b, f, u0, u1, -.4, FLOOR, BASE);
}
{
  const x0 = -53, x1 = 24.5, z0 = -16, z1 = -3.4, wx = -42, wz = 19, cx = (x0 + x1) / 2;
  rooms((u, y, d) => [u, y, z1 + d], wx, x1, 7); rooms(wallFrame('back', -z0), -x1, -x0, 8, { perRoom: 3, pane: { ...sash, w: 2, meet: 0 } });
  const end = wallFrame('right', x1); // -z runs to the right on this side
  banded(b, end, -z1, -z0, FLOOR, EAVE, spread(-z1, -z0, 3).flatMap(u => [low, up].map(y => ({ u, y, ...sash, w: 1.1, cols: 1 }))), brick);
  belts(b, end, -z1, -z0, CREAM, [[low - .26, .24, .16], [up - .26, .24, .16]]); blockBase(b, end, -z1, -z0, -.4, FLOOR, BASE);
  // The wing towards the yard at the far end.
  rooms(wallFrame('right', wx), -wz, -z1, 2); rooms(wallFrame('left', -x0), z0, wz, 3, { perRoom: 3, pier: false, pane: { ...sash, w: 2, meet: 0 } }); rooms((u, y, d) => [u, y, wz + d], x0, wx, 1, { pier: false });
  const roof = { hex: GREEN, step: 4.4, rib: .07, over: .55, fascia: .38, fasciaHex: CREAM };
  hip(b, x0, x1, z0, z1, EAVE + .1, 2.7, roof); hip(b, x0, wx, z0, wz, EAVE + .1, 2.4, roof);
  addBox(b, x0, x1, -3.4, 0, z0, z1, BASE, 0, { top: false }); addBox(b, x0, wx, -3.4, 0, z1, wz, BASE, 0, { top: false });
  // Entrance in the middle of the front below a vaulted hood.
  const f = (u, y, d) => [cx + 5.5 + u, y, z1 + d];
  bar(b, f, -1.5, 1.5, 0, 3.3, 0, .16, CREAM); panel(b, f, -1.25, 1.25, FLOOR, 3.05, .18, 0x2f3b40, 1); for (const u of [-.62, 0, .62]) panel(b, f, u - .04, u + .04, FLOOR, 3.05, .2, 0x7a5a42);
  steps(b, { u: cx + 5.5, w: 3, edge: z1 + .16, y0: 0, y1: FLOOR, n: 3, hex: BASE, cheek: false });
  coveredWalk(b, [cx + 5.5, z1 + .3], [cx + 5.5, z1 + 4.4], { w: 3, h: 3.2, hex: 0x4d6f94 });
  for (const [i, x] of [-24.2, 9.5].entries()) cloudPine(k, x, z1 + 2.6, 4.2, { seed: i + 4 });
}

// ---- gymnasium ----
{
  const cx = 39.1, zc = 2.65, W = 9, Z = 17.75, TOP = 8.2, APEX = 14.1, line = [[-W, TOP], [0, APEX], [W, TOP]];
  const F = side => wallFrame(side, side === 'front' || side === 'back' ? Z : W, cx, zc), wide = { w: 2.1, h: 1.25, cols: 3, rows: 2, frame: FRAME, lit: .4 };
  // Side walls: small windows in pairs of rows, a round one near each corner.
  for (const side of ['left', 'right']) {
    const f = F(side), U = spread(-Z + 1.8, Z - 1.8, 9);
    banded(b, f, -Z, Z, .3, TOP, U.flatMap(u => [{ u, y: 1.9, ...wide, w: 1.5, cols: 2 }, { u, y: 5.35, ...wide, w: 1.5, cols: 2 }]), brick);
    belts(b, f, -Z, Z, CREAM, [[1.66, .22, .1]]); belts(b, f, -Z, Z, shade(BRICK, .75), [[5.12, .2, .08], [6.62, .16, .06]]);
    for (const v of [-1, 1]) oculus(b, f, v * (Z - 1), 6.4, .4, { trim: shade(BRICK, .7), frame: FRAME });
    blockBase(b, f, -Z, Z, -.4, .3, BASE); slab(b, f, -Z, Z, TOP - .5, TOP - .16, .3, CREAM, { under: true });
  }
  // Pointed light with cream jambs in the gable: inner or outer edge lower for the two at the sides.
  const light = (f, u, w, y, hl, hr) => {
    const mid = hl === hr ? hl + .42 : null, T = mid ? [[u + w / 2, y + hr], [u, y + mid], [u - w / 2, y + hl]] : [[u + w / 2, y + hr], [u - w / 2, y + hl]], P = [[u - w / 2, y], [u + w / 2, y], ...T];
    for (let i = 2; i < P.length; i++) b.pushTri(1, f(...P[0], .03), f(...P[i - 1], .03), f(...P[i], .03), 0x4a4550);
    const c = [u, y + hl / 2];
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], o = r => [r[0] + Math.sign(r[0] - c[0]) * .17, r[1] + (r[1] > c[1] ? .2 : -.12)]; b.pushQuad(0, f(...p, .1), f(...o(p), .1), f(...o(q), .1), f(...q, .1), CREAM); });
  };
  for (const side of ['front', 'back']) {
    const f = F(side), porch = side === 'back', trio = [-1.65, 0, 1.65];
    const flank = [-6.1, 6.1].flatMap(u => [{ u, y: 1.9, ...wide }, { u, y: 5.35, ...wide }]);
    wall(b, f, -W, W, .3, APEX, [...flank, ...trio.flatMap(u => [{ u, y: 6.95, w: 1, h: .8, cols: 2, rows: 1, frame: FRAME, lit: .6 }, { u, y: 8.05, w: 1, h: 1.55, cols: 2, rows: 2, frame: FRAME, lit: .6 }]),
      ...(porch ? [] : [{ u: 0, y: 1.9, ...wide }, { u: 0, y: 5.1, ...wide }])], { ...brick, row: 1.2, run: 6, top: line });
    belts(b, f, -2.4, 2.4, shade(BRICK, .7), [[6.78, .15, .1], [7.78, .22, .08], [9.65, .16, .1]]);
    light(f, 0, 1, 10, 1.75, 1.75); light(f, -1.35, .55, 10, 1.25, 1.7); light(f, 1.35, .55, 10, 1.7, 1.25);
    for (const u of [-5.5, 5.5]) oculus(b, f, u, 7.85, .45, { trim: shade(BRICK, .7), frame: FRAME });
    for (const s of [-1, 1]) belts(b, f, s < 0 ? -W : 4.7, s < 0 ? -4.7 : W, CREAM, [[1.66, .22, .1]]);
    blockBase(b, f, -W, W, -.4, .3, BASE);
    raking(b, f, line, CREAM, { layers: [[-.42, .02, .16]], back: 0 });
  }
  gable(b, zc - Z, zc + Z, cx, W, TOP, APEX, { axis: 'z', hex: TEAL, step: 2.2, rib: .07, over: .6, end: .45, thick: .3, edge: CREAM, under: shade(CREAM, .8) });
  for (const z of [-6, 3.5]) hip(b, cx + 3.2, cx + 5.4, z - 1.1, z + 1.1, 12.2, .9, { hex: 0x74b39c, step: 9, over: .1, fascia: 2.2, fasciaHex: 0xb5bdb4, ridgeR: .04 });
  addBox(b, cx - W, cx + W, -3.4, .3, zc - Z, zc + Z, BASE);
  // Brick porch with a cream coping and a framed glass front. The name above it is in Chinese characters, hinted at with strokes.
  const D = Z + 1.3, f = wallFrame('back', D, cx, zc), w = 4.7;
  wall(b, f, -w, w, .3, 6.5, [{ u: .1, y: .3, w: 5.2, h: 3.7, cols: 6, rows: 4, frame: FRAME, lit: 1, depth: .3 }], { ...brick, run: 3 });
  for (const s of [-1, 1]) { const q = [[cx + s * w, .3, zc - Z], [cx + s * w, .3, zc - D], [cx + s * w, 6.5, zc - D], [cx + s * w, 6.5, zc - Z]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), BRICK); }
  addBox(b, cx - w - .15, cx + w + .15, 6.5, 6.8, zc - D - .15, zc - Z, CREAM); addBox(b, cx - w, cx + w, -3.4, .3, zc - D - .05, zc - Z, BASE);
  for (const u of [-2.65, 2.85]) bar(b, f, u - .15, u + .15, .3, 4, 0, .1, CREAM); bar(b, f, -2.8, 3, 4, 4.25, 0, .1, CREAM); panel(b, f, -2.45, 2.65, .3, 1.35, -.24, 0x2b2726);
  for (const u of [-1.3, 0, 1.3]) for (const [a, c, y0, y1] of [[-.3, .3, .5, .58], [-.22, .22, .24, .31], [-.3, .3, 0, .07], [-.05, .05, 0, .68], [-.26, -.18, 0, .3], [.18, .26, 0, .3]]) panel(b, f, u + a, u + c, 5.1 + y0, 5.1 + y1, .05, 0xd9c98f);
  for (const s of [-1, 1]) addBox(b, cx + s * 3.9 - .8, cx + s * 3.9 + .8, -.4, .75, zc - D - .75, zc - D, 0x77786f);
  // Covered walks: past the porch, along the yard end and down the outer side.
  coveredWalk(b, [24.6, -19.5], [53, -19.5], { step: 7 }); coveredWalk(b, [cx - W, 23.4], [51.4, 23.4]); coveredWalk(b, [51.4, 22], [51.4, -18], { step: 7 });
  for (const x of [cx - 4, cx + 3]) bench(b, x, 26.4);
}

await publish(b, {
  id: 'gwangju-seoseok-elementary-school', record: '79-0000170000000-24', name: '광주 서석초등학교 본관, 별관, 체육관', en: 'Seoseok Elementary School Main Building, Annex and Gymnasium', gu: '광주 동구', enGu: 'Dong-gu, Gwangju',
  ...placeAt([35.147562, 126.924562], -.6995 + Math.PI / 2, [-32, -5]),
  footprint: [[-54, -17.5], [23.8, -17.5], [23.8, -23], [53.2, -23], [53.2, 25], [29, 25], [29, 1], [-41, 1], [-41, 20], [-54, 20]],
  coll: [[-53, 24.5, -16, -3.4, 9], [-53, -42, -3.4, 19, 9], [30.1, 48.1, -15.1, 20.4, 10], [34.4, 43.8, -16.4, -15.1, 6.8]],
  documented: 'First modern public school of Gwangju. Main building 1935 (2,203.64 m2 on two floors), gymnasium 1930 without inner columns (690.58 m2), annex 1943 with a chimney at every classroom and bands at the lintels and sills (2,287.15 m2); brick with imported timber.',
  estimated: 'heights and window numbers; the L-shaped mapped building beside the gymnasium is taken as the main building because its area fits; the annex has no mapped outline and is not modelled; the lettering above the porch is only suggested.',
});
