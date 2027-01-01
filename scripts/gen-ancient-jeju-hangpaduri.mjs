// Hangpaduri anti-Mongol site, Aewol, Jeju: the walled memorial court north-west
// of the road. The plan follows the aerial picture: the Sunuimun gate in the south
// wall, a straight stone path up to the pale granite terrace of the memorial stele
// (항몽순의비), a side path to the exhibition hall on its mapped outline with a low
// flat-roofed annex, basalt walls round the lawn and the excavated building site to
// the east. The 1977 to 1978 works added gate, stele and hall. Heights, roofs, the
// form of the stele and all joinery are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, bar, finishModel, jitter, latticeDoors, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, lavaFace, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1271), id = 'ancient-jeju-hangpaduri', G = 4; // y = 4 is the ground at the pivot
const lime = 0xcfc6b2, wood = 0x7a3b2b, granite = 0xa9a398, pale = 0xc2bbae;
const ax = .2, gz = 39.2; // axis of gate, path and stele
// Ground relative to the pivot every 10 m, x -60..70, z -70..70, from the elevation tiles.
const DEM = `.3 1.5 2.7 3.8 4.8 5.3 5.3 5 4.3 3.1 1.9 .7 -.6 -1.2|.4 1.7 2.7 3.6 4 4.4 4.6 4.2 3.4 2.3 1.4 .4 -.7 -1|.2 1.5 2.4 2.8 3 3.2 3.4 3.3 2.7 1.8 1.1 .2 -.7 -.9|-.3 1 1.8 1.9 1.7 2 2.4 2.6 2.2 1.6 1.1 .6 0 -.5|-.9 0 .8 .9 .7 1 1.5 1.9 1.5 1.3 1 1 .7 .1|-1.2 -.5 0 .2 .2 .3 .7 .9 .8 .8 .8 .9 .8 .6|-1.1 -.5 0 0 0 0 0 .1 .2 .2 .3 .4 .6 .5|-1 -.7 -.3 0 0 0 0 0 0 0 0 0 .1 .1|-1 -.9 -.4 0 0 0 0 0 0 .1 0 0 0 0|-1 -.9 -.3 0 0 0 0 .1 .4 .6 .1 0 0 0|-1 -.9 -.4 -.1 0 0 .3 .5 .8 .8 .3 .1 0 0|-1 -.9 -.8 -.3 .1 .4 .6 1 1 .9 .7 .2 0 0|-1 -1 -.9 -.5 .2 .8 .9 1 1 1 .9 .4 .2 .1|-1.3 -1.2 -1.1 -.8 .1 1 1 1 1 1 .9 .8 .7 .6|-1.8 -1.7 -1.4 -.9 0 .8 1 1 1 1 1 1 1 1.2`.split('|').map(r => r.split(' ').map(Number));
const gr = (x, z) => { const u = Math.min(12.999, Math.max(0, (x + 60) / 10)), v = Math.min(13.999, Math.max(0, (z + 70) / 10)), i = u | 0, j = v | 0, m = (a, c, t) => a + (c - a) * t; return G + m(m(DEM[j][i], DEM[j][i + 1], u - i), m(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j); };

// Dry basalt wall that follows the ground, loose flat stones on top.
function wall(pts, h = 1.45) {
  for (let k = 1; k < pts.length; k++) { const [p, q] = [pts[k - 1], pts[k]], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 7)), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let i = 0; i < n; i++) { const A = at(i / n), B = at((i + 1) / n), { l, f } = runFrame(A, B), y0 = gr(...A), y1 = gr(...B), s = d => (u, y, e = 0) => d > 0 ? f(u, y + y0 + (y1 - y0) * u / l, e) : f(l - u, y + y1 + (y0 - y1) * u / l, -e);
      for (const g of [s(1), s(-1)]) { lavaFace(b, g, 0, l, -.35, h, .35, { course: .74, size: 2.7 }); }
      for (let m = 0, c = Math.round(l / 3.4); m < c; m++) { const g = s(1), t = h + .02 + b.rng() * .14; bar(b, g, m * l / c, (m + 1) * l / c - .03, h - .04, t, -.37, .37, jitter(b, 0x55534f, .2)); }
      if (!i && k === 1 || i === n - 1 && k === pts.length - 1) for (const u of [0, l]) { const g = s(1), e = [g(u, -.35, -.35), g(u, -.35, .35), g(u, h, .35), g(u, h, -.35)]; addQuad(b, ...(u ? e.reverse() : e), shade(LAVA, .8)); } } }
}
const S = 39.2; wall([[-57.2, S], [ax - 4.9, S]]); wall([[ax + 4.9, S], [66, S]]); wall([[-57.2, -8], [-57.2, S]]); wall([[-53, -22.6], [-36.5, -25]], 1.1); wall([[32.2, -58], [34, -26]]);
const post = (x, z, y0, y1, r, head) => { addPolyFrustum(b, { cx: x, cz: z, y0: y0 - .02, y1: y0 + .2, r0: r * 1.7, r1: r * 1.35, sides: 6, hex: granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y0 + .2, y1, r0: r * 1.06, r1: r * .92, sides: 8, hex: wood }); if (head) addPolyFrustum(b, { cx: x, cz: z, y0: y1 - .5, y1: y1 - .06, r0: r, r1: r * .98, sides: 8, hex: head }); };
// Gate: three bays on a stone base.
{ const Y = G + 1.5, cx = ax, cz = gz, H = 3.5; stoneBase(b, cx - 4.7, cx + 4.7, G - .6, Y, cz - 2.5, cz + 2.5, { course: .5, block: 1.7, hex: granite });
  for (const [e, d] of [[cz + 2.55, 'z+'], [cz - 2.55, 'z-']]) steps(b, { u: cx, w: 3.6, edge: e, y0: G + (d === 'z+' ? .95 : .6), y1: Y, n: 2, tread: .36, dir: d, hex: granite, base: G - .4 });
  const xs = [-4, -1.55, 1.55, 4]; for (const x of xs) for (const z of [-1.8, 0, 1.8]) post(cx + x, cz + z, Y, Y + H, .17, HUE.green);
  for (const s of ['front', 'back']) { const f = wallFrame(s, 1.8, cx, cz); bar(b, f, -4.2, 4.2, Y + H - .4, Y + H, -.12, .12, HUE.green); bar(b, f, -4.3, 4.3, Y + H, Y + H + .22, -.2, .2, wood); for (let i = 0; i < 3; i++) for (const k of BOTH) for (const [d, c] of [[.35, HUE.white], [.47, wood], [.59, HUE.gold]]) { const u = (xs[i] + xs[i + 1]) / 2 + k * ((xs[i + 1] - xs[i]) / 2 - d); panel(b, f, u - .045, u + .045, Y + H - .37, Y + H - .03, .128, c); }
    for (let u = -4; u <= 4.01; u += 2) { bar(b, f, u - .11, u + .11, Y + H + .2, Y + H + .52, .1, .55, HUE.teal); panel(b, f, u - .08, u + .08, Y + H + .25, Y + H + .47, .56, HUE.gold); } }
  { const f = wallFrame('front', 0, cx, cz), r = wallFrame('back', 0, cx, cz);
    for (const g of [f, r]) for (let i = 0; i < 3; i++) { const u0 = xs[i] + .15, u1 = xs[i + 1] - .15; if (i === 1) continue; bar(b, g, u0, u1, Y + .02, Y + .2, 0, .1, wood); for (let k = 0; k < 6; k++) { const w = (u1 - u0) / 6; panel(b, g, u0 + k * w + .01, u0 + (k + 1) * w - .01, Y + .2, Y + 2.7, .05, jitter(b, 0x6e4434, .1)); } for (const y of [.8, 1.7]) bar(b, g, u0, u1, Y + y, Y + y + .12, .05, .12, 0x4c2f24); }
    for (const g of [f, r]) { bar(b, g, -4, 4, Y + 2.7, Y + 2.9, -.05, .1, wood); for (let u = -3.8; u < 3.9; u += 1.2) panel(b, g, u - .035, u + .035, Y + 2.9, Y + H - .38, .03, wood); }
    for (const k of BOTH) { const { l, f: g } = runFrame([cx + k * 1.42, cz + (k > 0 ? -.05 : -1.5)], [cx + k * 1.42, cz + (k > 0 ? -1.5 : -.05)]); for (const h of [g, (u, y, d = 0) => g(l - u, y, -d - .08)]) { for (let i = 0; i < 4; i++) panel(b, h, i * l / 4 + .01, (i + 1) * l / 4 - .01, Y + .06, Y + 2.68, 0, jitter(b, 0x6e4434, .1)); for (const y of [.5, 1.3, 2.1]) bar(b, h, .02, l - .02, Y + y, Y + y + .12, 0, .05, 0x4c2f24); } } // open leaves
    bar(b, f, -.95, .95, Y + H - .5, Y + H + .2, 1.9, 2.12, 0x2c2a28); signText(b, f, '순의문', 0, Y + H - .37, .44, { d: 2.14, hex: 0xe2d6b4, w: .1 }); }
  tiledRoof(b, { X: 6.1, Z: 4.1, eave: Y + H + .55, ridge: Y + H + 2.9, gx: 3.9, cx, cz, pitch: 1.15, seg: 2, rollR: .16, lift: .45, ridgeH: .45, rafters: { step: 2.1, r: .12, flying: false, inset: 1.5 } }); }

// Paths: slabs laid on the ground, darker basalt as in the picture.
function path(x0, x1, z0, z1, nx, nz, hex = 0x5f5d5a) { const X = i => x0 + (x1 - x0) * i / nx, Z = j => z0 + (z1 - z0) * j / nz, y = (i, j) => gr(X(i), Z(j)) + .1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) addQuad(b, [X(i) + .02, y(i, j + 1), Z(j + 1) - .02], [X(i + 1) - .02, y(i + 1, j + 1), Z(j + 1) - .02], [X(i + 1) - .02, y(i + 1, j), Z(j) + .02], [X(i) + .02, y(i, j), Z(j) + .02], jitter(b, hex, .1)); }
const kerb = (x0, x1, z0, z1) => { const a = z1 - z0 > x1 - x0, n = Math.ceil(Math.max(x1 - x0, z1 - z0) / 8); for (let i = 0; i < n; i++) { const p = a ? [x0, x1, z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n] : [x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0, z1], y = gr((p[0] + p[1]) / 2, (p[2] + p[3]) / 2); addBox(b, p[0], p[1], y - .4, y + .16, p[2], p[3], 0x86827a); } };
path(ax - 1.6, ax + 1.6, -25, 35.8, 1, 22); for (const k of BOTH) { if (k > 0) kerb(ax + 1.62, ax + 1.82, -25, 35.8); else { kerb(ax - 1.82, ax - 1.62, -25, 4.3); kerb(ax - 1.82, ax - 1.62, 7.1, 35.8); } }
path(-31, ax - 1.65, 4.4, 7, 10, 1); kerb(-31, ax - 1.8, 4.2, 4.38); kerb(-31, ax - 1.8, 7.02, 7.2);
path(-33.6, -30.6, 1, 29.6, 1, 8); path(-46.8, -33.6, 26.6, 29.6, 5, 1); path(-33.8, -30.2, -3.5, 1, 2, 2, 0x77736b);
path(ax - 4, ax + 4, 42.6, 51, 4, 4, 0x77736b);
// Car park strip in front of the gate, with bay lines.
{ const xs = [-22, -11, 0, 11, 24], zs = [51, 56.5, 62], y = (x, z) => gr(x, z) + .09; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) addQuad(b, [xs[i], y(xs[i], zs[j + 1]), zs[j + 1]], [xs[i + 1], y(xs[i + 1], zs[j + 1]), zs[j + 1]], [xs[i + 1], y(xs[i + 1], zs[j]), zs[j]], [xs[i], y(xs[i], zs[j]), zs[j]], jitter(b, 0x4c4c4f, .04));
  for (let x = -20; x <= 22; x += 2.6) addQuad(b, [x - .06, y(x, 61.6) + .025, 61.6], [x + .06, y(x, 61.6) + .025, 61.6], [x + .06, y(x, 57) + .025, 57], [x - .06, y(x, 57) + .025, 57], 0xb4b2aa); }

// Memorial terrace of pale granite: lower and upper deck, front stair, ramp.
const L1 = G + 2.75, L2 = G + 3.95, deck = (x0, x1, z0, z1, y0, y) => { stoneBase(b, x0, x1, y0, y, z0, z1, { course: .5, block: 2.8, hex: pale, cap: .14 }); paving(b, x0 + .1, x1 - .1, z0 + .1, z1 - .1, y + .012, { size: 3, hex: 0xc9c2b5, bed: false }); };
deck(-13.6, 12.7, -41, -29.2, G + .2, L1); deck(-9.4, 8.7, -53.2, -40.9, G + 1.6, L2);
steps(b, { u: ax, w: 4.2, edge: -29.15, y0: G + 1.2, y1: L1, n: 9, tread: .4, hex: pale, base: G + .4 }); steps(b, { u: ax, w: 5.4, edge: -40.85, y0: L1, y1: L2, n: 6, tread: .36, hex: pale, base: L1 - .1 });
{ const R = [[9.2, -46.2], [11.6, -46], [13.4, -43.6], [14, -39], [13.9, -32], [12.6, -28.4], [9.6, -26], [1.9, -23.8]], w = .75, H = [L2 + .03, L2 - .1, L2 - .5, G + 3, G + 2.35, G + 2, G + 1.6, 0].map((h, i) => Math.max(h, gr(...R[i]) + .12)), e = (i, k) => { const p = R[Math.max(0, i - 1)], q = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [R[i][0] - (q[1] - p[1]) / l * w * k, H[i], R[i][1] + (q[0] - p[0]) / l * w * k]; };
  for (let i = 0; i + 1 < R.length; i++) { addQuad(b, e(i, -1), e(i, 1), e(i + 1, 1), e(i + 1, -1), jitter(b, 0xc9c2b5, .05)); for (const k of BOTH) { const p = e(i, k), q = e(i + 1, k), v = [[p[0], p[1] - 1.9, p[2]], [q[0], q[1] - 1.9, q[2]], q, p]; if (k > 0) v.reverse(); addQuad(b, ...v, 0xa8a195); } } }
// Stone rail round the two decks.
const rail = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.9)), t = x1 !== x0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; addBox(b, x - .12, x + .12, y, y + 1, z - .12, z + .12, 0xb8b1a4); if (i < n) for (const h of [.62]) addBox(b, t ? x + .12 : x - .06, t ? x + l / n - .12 : x + .06, y + h, y + h + .13, t ? z - .06 : z + .12, t ? z + .06 : z + l / n - .12, 0xada698, 0, { bottom: true }); } };
rail(-13.4, -40.8, -13.4, -29.4, L1); rail(-13.4, -29.4, ax - 2.4, -29.4, L1); rail(ax + 2.4, -29.4, 12.5, -29.4, L1); rail(12.5, -40.8, 12.5, -29.4, L1); rail(-9.2, -53, -9.2, -41.1, L2); rail(-9.2, -53, 8.5, -53, L2); rail(8.5, -53, 8.5, -47.2, L2);
// Broad dark stele on a granite plinth under a tiled stone cap, name across it.
{ const cz = -48.4, y = L2; addBox(b, ax - 3.4, ax + 3.4, y, y + .4, cz - 1.5, cz + 1.7, 0xada698); addBox(b, ax - 2.9, ax + 2.9, y + .4, y + .75, cz - 1.1, cz + 1.1, 0xb9b2a5); addBox(b, ax - 2.5, ax + 2.5, y + .75, y + 1.45, cz - .7, cz + .7, 0x9d978b);
  addBox(b, ax - 2.15, ax + 2.15, y + 1.45, y + 4.1, cz - .32, cz + .32, 0x34353a); const f = (u, v, d) => [ax + u, v, cz + .32 + d], r = (u, v, d) => [ax - u, v, cz - .32 - d];
  signText(b, f, '항몽순의비', 0, y + 2.45, .68, { d: .012, hex: 0xd7d0bd, w: .11 }); for (let i = 0; i < 11; i++) panel(b, r, -1.8 + i * .33, -1.75 + i * .33, y + 1.8, y + 3.8, .006, 0x6f6d68); for (const v of [1.6, 3.9]) panel(b, f, -2, 2, y + v, y + v + .035, .006, 0x7d7a72);
  addBox(b, ax - 2.5, ax + 2.5, y + 4.1, y + 4.32, cz - .62, cz + .62, 0xaaa498, 0, { bottom: true }); for (const s of BOTH) { const q = [[ax - 2.75, y + 4.32, cz + s * .8], [ax + 2.75, y + 4.32, cz + s * .8], [ax + 2.3, y + 4.95, cz], [ax - 2.3, y + 4.95, cz]]; if (s < 0) q.reverse(); addQuad(b, ...q, 0x8f897d); addQuad(b, ...q.map(p => [p[0], y + 4.32, p[2]]).reverse(), 0x7c766c); for (let i = 0; i < 8; i++) { const u = -2.35 + i * .67, v = [[ax + u, y + 4.36, cz + s * .8], [ax + u + .2, y + 4.36, cz + s * .8], [ax + u * .86 + .18, y + 4.99, cz], [ax + u * .86, y + 4.99, cz]]; if (s < 0) v.reverse(); addQuad(b, ...v, 0xa39d90); } } for (const s of BOTH) { const v = [[ax + s * 2.75, y + 4.32, cz - .8], [ax + s * 2.75, y + 4.32, cz + .8], [ax + s * 2.3, y + 4.95, cz]]; if (s > 0) v.reverse(); addQuad(b, v[0], v[1], v[2], v[2], 0x857f74); } addBox(b, ax - 2.35, ax + 2.35, y + 4.9, y + 5.08, cz - .12, cz + .12, 0x7e786e);
  addBox(b, ax - .8, ax + .8, y, y + .65, cz + 2.6, cz + 3.2, 0xb3ada1); addPolyFrustum(b, { cx: ax, cz: cz + 2.9, y0: y + .65, y1: y + .95, r0: .16, r1: .28, sides: 10, hex: 0x918b7c }); }

// Exhibition hall, ridge along the court, doors to the forecourt.
{ const cx = -39.6, cz = 19.6, Y = G + .45, H = 3.5, hx = 5, hz = 5.9; stoneBase(b, cx - 5.8, cx + 5.8, G - 2, Y, cz - 6.8, cz + 6.8, { course: .8, block: 2.6, hex: granite });
  for (const [s, U, D, n] of [['right', hz, hx, 3], ['left', hz, hx, 3], ['front', hx, hz, 3], ['back', hx, hz, 3]]) { const f = wallFrame(s, D, cx, cz), w = 2 * U / n; panel(b, f, -U, U, Y, Y + H, -.05, lime);
    for (let i = 0; i < n; i++) { const u0 = -U + i * w, u1 = u0 + w, mid = i === (n - 1) / 2;
      if (s === 'right' || s === 'nil') latticeDoors(b, f, u0 + .22, u1 - .22, Y + .12, Y + 2.65, { leaves: mid ? 4 : 2, vert: 2, horiz: 3, frame: 0x7c4a35, lat: 0x5b3527, solid: mid ? .28 : .42 }); else { bar(b, f, u0 + .55, u1 - .55, Y + 1.15, Y + 2.45, -.04, .06, 0x7c4a35); panel(b, f, u0 + .68, u1 - .68, Y + 1.27, Y + 2.33, .068, HUE.paper, i % 2 ? GLOW : 0); for (let k = 1; k < 5; k++) { const u = u0 + .68 + (w - 1.36) * k / 5; panel(b, f, u - .018, u + .018, Y + 1.27, Y + 2.33, .076, 0x5b3527); } }
      bar(b, f, u0, u1, Y + 2.72, Y + 2.9, -.02, .1, wood); }
    bar(b, f, -U, U, Y, Y + .14, -.02, .12, wood); bar(b, f, -U - .1, U + .1, Y + H - .42, Y + H, -.05, .15, HUE.green); bar(b, f, -U - .2, U + .2, Y + H, Y + H + .2, -.1, .22, wood);
    for (let i = 0; i <= n; i++) for (const [d, c] of [[.3, HUE.white], [.42, HUE.gold], [.54, HUE.red]]) for (const k of BOTH) { const u = -U + i * w + k * d; if (Math.abs(u) < U) panel(b, f, u - .045, u + .045, Y + H - .38, Y + H - .04, .158, c); }
    for (let i = 0; i < n; i++) { const p = f(-U + i * w, 0, .02); post(p[0], p[2], Y, Y + H, .19); } }
  const f = wallFrame('right', hx, cx, cz); bar(b, f, -1.25, 1.25, Y + H - .78, Y + H - .06, .16, .34, 0x2c2a28); signText(b, f, '전시관', 0, Y + H - .64, .46, { d: .36, hex: 0xe2d6b4, w: .1 });
  tiledRoof(b, { X: hz + 1.75, Z: hx + 1.65, gx: hz - 1.4, eave: Y + H + .25, ridge: Y + H + 3.4, cx, cz, turn: true, pitch: 1.5, seg: 2, rollR: .19, lift: .5, ridgeH: .5, rafters: { step: 4, r: .14, flying: false, inset: 1.7 } });
  steps(b, { u: cz, w: 4.2, edge: cx + 5.85, y0: G, y1: Y, n: 2, tread: .36, dir: 'x+', hex: granite, base: G - 1 }); }
// Low annex with a pale flat roof north of the hall.
{ const [x0, x1, z0, z1] = [-46.6, -34.6, 4.6, 12.1], y = G + .25, t = G + 3.5; addBox(b, x0, x1, G - 2, y, z0, z1, 0x8a857b); addBox(b, x0 + .1, x1 - .1, y, t, z0 + .1, z1 - .1, lime); addBox(b, x0 - .4, x1 + .4, t, t + .32, z0 - .4, z1 + .2, 0xc8c2b6, 0, { bottom: true });
  const f = wallFrame('right', x1 - .1, 0, 8.35); lavaFace(b, f, -3.65, 3.65, y - .2, y + .9, .05, { course: .5, size: .9 }); latticeDoors(b, f, -1, 1, y, y + 2.3, { vert: 3, horiz: 4, solid: .3, d: .07 }); for (const k of BOTH) { bar(b, f, k * 2.3 - .8, k * 2.3 + .8, y + 1.1, y + 2.4, 0, .08, 0x5b4a3c); panel(b, f, k * 2.3 - .7, k * 2.3 + .7, y + 1.2, y + 2.3, .09, 0x4d6470, GLOW); }
  const n = wallFrame('back', -4.7, -40.6, 0); for (const k of [-3.6, 0, 3.6]) { bar(b, n, k - 1, k + 1, y + 1.2, y + 2.3, 0, .08, 0x5b4a3c); panel(b, n, k - .9, k + .9, y + 1.3, y + 2.2, .09, 0x4d6470); } }
// Old gate pivot stones set out in an arc along the forecourt.
for (let i = 0; i < 16; i++) { const p = i < 10 ? [-27.6 + 2.2 * Math.sin(i / 9 * 2.6), 14 + i * 1.75] : [-34 + (i - 10) * .9 + (i > 12 ? -2.7 : 0), i > 12 ? -5.6 : -4.4], y = gr(...p) - .05, r = .42 + b.rng() * .16; addPolyFrustum(b, { cx: p[0], cz: p[1], y0: y, y1: y + .4, r0: r, r1: r * .85, sides: 7, hex: jitter(b, 0x6b6862, .1) }); addPolyFrustum(b, { cx: p[0] + .04, cz: p[1], y0: y + .38, y1: y + .425, r0: .15, r1: .14, sides: 6, hex: 0x232322 }); }
// Excavated building site east of the path: gravel bed and rows of footing stones.
path(9, 26.5, 14.5, 32, 4, 4, 0x6c645a); for (const [x0, x1, z0, z1, nx, nz] of [[11, 24.5, 16.5, 30, 6, 5]]) { for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i && i < nx && j && j < nz && (i + j) % 2) continue; const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = gr(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + .3, r0: .42, r1: .34, sides: 5, hex: jitter(b, 0x6b6862, .14) }); } }
// Name stone and booth by the gate, clipped shrubs along the wall.
{ const x = -7.6, z = 46.5, y = gr(x, z); addBox(b, x - 2.4, x + 2.4, y - .5, y + .28, z - .6, z + .6, 0x5e5c58); addBox(b, x - 2.1, x + 2.1, y + .28, y + 1.85, z - .28, z + .28, 0x5b5854); for (const s of BOTH) addBox(b, x + s * 1.2 - .7, x + s * 1.2 + .7, y + 1.85, y + 2 + s * .05, z - .24, z + .24, 0x625f5a); signText(b, (u, v, d) => [x + u, v, z + .28 + d], '항몽유적지', 0, y + .72, .62, { d: .02, hex: 0xd7d0bd, w: .11 }); }
{ const x = 9.4, z = 46.6, y = gr(x, z); addBox(b, x - 1.9, x + 1.9, y - .5, y + .12, z - 2.6, z + 2.6, 0x8a857b); addBox(b, x - 1.6, x + 1.6, y + .1, y + 2.6, z - 2.3, z + 2.3, 0xa9a192); addBox(b, x - 2, x + 2, y + 2.6, y + 2.8, z - 2.8, z + 2.8, 0xcfcabd, 0, { bottom: true }); const f = wallFrame('left', -x + 1.6, 0, z); panel(b, f, -1.8, .4, y + 1, y + 2.2, .02, 0x4d6470, GLOW); bar(b, f, .8, 1.7, y + .1, y + 2.2, 0, .04, 0x5b4a3c); }
for (let i = 0; i < 15; i++) { const x = [-52, -48, -43, -37, -26, -20, -15, 13, 18, 24, 31, 38, 45, 52, 59][i], z = S - 1.9 + (i % 3) * .4, s = .7 + b.rng() * .3; addBlob(b, { x, y: gr(x, z) + s * .4, z, rx: s * 1.2, ry: s * .85, rz: s, hex: [0x44562f, 0x4d5e36][i % 2], jit: .15, sub: 0, seed: 40 + i }); }
await finishModel(b, id, { quantum: .004, fine: 1 });
