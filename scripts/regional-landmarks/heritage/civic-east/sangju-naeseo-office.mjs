// Naeseo township office, Sangju (1952): a rendered hall under tiles whose gable tips are cut by short hips, a gable across the
// middle that makes the roof a cross, a flat concrete porch before and a lower flat wing behind.
import { addBox, bar, handrail, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { banded } from '../schools-west/parts-walls.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { downpipe, planter, shrub } from '../modern-west/parts-yard.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { eavePipe, guard } from './parts-fittings.mjs';
import { cutGable, gableField } from './parts-roofs.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(52), b = k.b, X = 9.25, Z = 4.5, TOP = 3.35, BASE = .85, CREAM = 0xd3c5b0, GREY = 0x76828a, TEAL = '#3f7480', FRAME = 0x4b382e;
const S = sides(-X, X, -Z, Z), TILE = { ...COVER.tile, step: .3, lo: '#4a4844', hi: '#6d6a64', ridge: '#393735', under: '#8f9c9a', edge: TEAL };
const stucco = { hex: CREAM, row: 2.6, run: 7, amount: .025 }, win = { y: 1.05, h: 1.75, cols: 4, rows: 1, meet: .7, frame: FRAME, depth: .1, lit: .3 };
const wide = u => ({ ...win, u, w: 2.9 }), small = u => ({ ...win, u, w: 1.5, cols: 2 });

/** Rendered wall on the grey band with its pale ledge, dark frames round the windows. */
function run(f, a, c, openings, gap = 0) {
  banded(b, f, a, c, BASE, TOP, openings, stucco);
  for (const [p, q] of gap ? [[a, -gap], [gap, c]] : [[a, c]]) { bar(b, f, p - .05, q + .05, -3.4, BASE - .1, 0, .07, GREY); bar(b, f, p - .08, q + .08, BASE - .1, BASE, 0, .1, shade(CREAM, 1.08)); }
  for (const o of openings) for (const [p, q, r, s] of [[-.08, 0, 0, 0], [0, .08, 1, 0], [0, 0, 0, 1], [0, 0, 1, 1]]) {
    if (s) bar(b, f, o.u - o.w / 2 - .08, o.u + o.w / 2 + .08, r ? o.y + o.h : o.y - .08, r ? o.y + o.h + .08 : o.y, 0, .05, FRAME);
    else { const u = o.u + (r ? 1 : -1) * o.w / 2; bar(b, f, u + p, u + q, o.y, o.y + o.h, 0, .05, FRAME); }
  }
}
run(S.front, -X, X, [wide(-6.45), small(-3.5), small(3.5), wide(6.45)], 1.9);
run(S.back, -X, X, [wide(-6.45), small(-3.4)]);
for (const f of [S.left, S.right]) { run(f, -Z, Z, [{ ...win, u: 0, w: 4.4, cols: 4 }]); guard(b, f, -2.3, 2.3, .98, 2.88); }

// ---- roof in the shape of a cross ----
const main = cutGable(k, { X, Z, top: TOP, pitch: .47, over: .62, end: .42, cut: 1.7, cover: TILE, board: TEAL });
for (const f of [S.left, S.right]) face(b, f, gableField(main.line, TOP), 0, CREAM);
const W = 2.6;
for (const s of [1, -1]) {
  const reach = Z + (s > 0 ? .55 : .12); // the front one stands on the porch roof, clear of the eave
  const t = k.at(0, s * reach / 2, -s * Math.PI / 2), g = cutGable(t, { X: reach / 2, Z: W, top: TOP + .02, pitch: .52, over: .5, end: .42, cover: TILE, board: TEAL, ends: 'r', ridgeScale: .7 });
  const f = sides(-W, W, -reach, reach)[s > 0 ? 'front' : 'back'];
  bar(b, f, -W, W, TOP - .16, TOP + .02, -.55, 0, CREAM); face(b, f, gableField(g.line, TOP), 0, CREAM);
  bar(b, f, -.42, .42, TOP + .28, TOP + .98, 0, .06, FRAME); panel(b, f, -.35, .35, TOP + .35, TOP + .91, .07, 0x46545c, 1); bar(b, f, -.025, .025, TOP + .35, TOP + .91, .07, .09, FRAME);
}
for (const [f, U] of [[S.front, [-X + .25, X - .25]], [S.back, [-X + .25, X - .25]]]) for (const u of U) eavePipe(b, f, u, main.eave, .62, .1, 0x9fb0b0);

// ---- porch: flat slab with a deep fascia on two walls, glazed screen and doors behind ----
{
  const P = 2.3, D = 1.6, F = S.front, z = Z, WHITE = 0xe0d8c8, floor = .3;
  addBox(b, -P - .15, P + .15, -2.4, floor, z, z + D + .1, 0x9b9a94);
  for (const s of [-1, 1]) { addBox(b, s < 0 ? -P : P - .5, s < 0 ? -P + .5 : P, floor, 2.75, z + D - .5, z + D, CREAM); addBox(b, s < 0 ? -P + .02 : P - .2, s < 0 ? -P + .2 : P - .02, floor, 1, z, z + D - .5, CREAM); }
  addBox(b, -P - .35, P + .35, 2.75, 3.25, z, z + D + .35, WHITE, 0, { bottom: true }); addBox(b, -P - .42, P + .42, 3.25, 3.33, z, z + D + .42, shade(WHITE, .86));
  panel(b, F, -1.75, 1.75, floor, 2.7, .03, 0x6f7f86, 2);
  for (const u of [-1.75, -.9, 0, .9, 1.75]) bar(b, F, u - .04, u + .04, floor, 2.7, .03, .09, FRAME);
  for (const y of [floor + .1, 1.15, 2.2, 2.66]) bar(b, F, -1.75, 1.75, y - .04, y + .04, .03, .08, FRAME);
  steps(b, { u: 0, w: 3.6, edge: z + D + .1, y0: 0, y1: floor, n: 1, tread: .4, hex: 0xa3a19a, cheek: false });
  handrail(b, [[3.1, .05, z + .5], [3.1, .05, z + 2.4]], { h: .9, rails: 2 });
  // Office board beside the doors, its writing left out.
  bar(b, F, -2.2, -1.9, 1.1, 2.55, 0, .06, 0xb49a6d);
}

// ---- flat wing at the back: the link to the night duty room ----
{
  const x0 = -9.2, x1 = 1, z0 = -8.6, z1 = -Z, h = 2.75, R = sides(x0, x1, z0, z1), mid = -(x0 + x1) / 2;
  for (const [f, a, c, O] of [[R.back, -x1, -x0, [{ ...win, u: mid - 2.6, w: 2.4 }, { u: mid + .4, y: .3, w: .95, h: 2.05, kind: 'door', hex: 0x6d7f86, glass: .5, leaves: 1 }, { ...win, u: mid + 3, w: 2.4 }]], [R.right, -z1, -z0, [{ ...win, u: (-z0 - z1) / 2, w: 1.5, cols: 2 }]], [R.left, z0, z1, [{ ...win, u: (z0 + z1) / 2, w: 1.5, cols: 2 }]]]) {
    banded(b, f, a, c, .3, h, O, stucco); bar(b, f, a - .05, c + .05, -3.4, .3, 0, .06, GREY);
  }
  addBox(b, x0 - .5, x1 + .5, h, h + .28, z0 - .5, z1, 0xc9c4b8, 0, { bottom: true });
  addBox(b, -5.1, -3.9, -2.4, .28, z0 - 1, z0, 0x9b9a94);
  downpipe(b, R.back, -x1 + .3, .1, h - .1, 0x9fb0b0);
}

// ---- flower beds with a striped kerb, clipped shrubs ----
for (const s of [-1, 1]) {
  const a = s < 0 ? -8.9 : 3.7, c = s < 0 ? -3.7 : 8.9, z = Z + 1.5, n = 8;
  planter(b, a, c, Z + .1, z - .12, .16, 0x8f8b82, { t: .1, deep: -1.6 });
  for (let i = 0; i < n; i++) addBox(b, a + (c - a) * i / n, a + (c - a) * (i + 1) / n, -1.6, .2, z - .12, z + .06, i % 2 ? 0xd0a53a : 0x3d3f42);
  shrub(b, s * 5, Z + .85, .72, .1, 0x4d6b35, 4 + s); shrub(b, s * 7.6, Z + .8, .45, .1, 0x56713a, 9 + s);
}
for (const [x, r] of [[-3.9, .95], [-5.9, .8]]) shrub(b, x, Z + 3, r, .05, 0x476430, 30 + x | 0);

const MAP = -.3995;
await publish(k, {
  id: 'sangju-naeseo-office', town: 'sangju', record: '79-0002780000000-37', name: '상주 구 내서면사무소', en: 'Former Naeseo Township Office',
  ...anchor([36.412227, 128.067015], MAP, [-.3, 0], MAP + Math.PI / 2),
  footprint: [[-9.7, -9.1], [9.7, -9.1], [9.7, 6.6], [-9.7, 6.6]],
  coll: [[-X, X, -Z, Z, 5.6], [-9.2, 1, -8.6, -Z, 3], [-2.3, -1.8, Z, 6.1, 3.3], [1.8, 2.3, Z, 6.1, 3.3]],
  documented: 'Township office of 1952, one storey, 229 m2: office and night duty room one behind the other, roof in the shape of a cross, cement render, symmetrical plan with an entrance porch in the middle of the front and of the back. Outline and heading from the regional map.',
  estimated: 'the front to the east-south-east (the small projection of the outline), heights, the size of the porch, the flat wing at the back, which stands in for the night duty room and hides the rear porch, the gable at the back.',
});
