// Birthplace of the poet Kim Yeong-rang, Gangjin: thatched main house (five bays
// by one, 1906), long thatched men's quarters (three bays by two, floor on three
// sides) set sideways to it, thatched gatehouse, stone walls, well, jar stand and
// peony beds in winter. Plans follow the mapped outlines; heights, joinery and
// the yard layout are estimated. World axes: +x east, +z south. One draw.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, latticeDoors, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1903), id = 'gangjin-yeongnang-house', B = 3.5;
const WOOD = 0x5f4632, PLAST = 0xc9bda2, STONE = 0x8b857a, FLOOR = 0x7d6044;
const mix = (a, c, t) => a + (c - a) * t;
// Terrain at 6 m steps, metres above the pivot, read from the elevation grid.
const GX = [-22, -16, -10, -4, 0, 6, 12, 18, 24, 30], GZ = [-32, -26, -22, -18, -12, -6, 0, 6, 12, 18, 24, 30];
const GH = [[11.4, 9.7, 7.7, 5.7, 4.4, 3.1, 2.2, 1.5, 1, .7], [9.2, 7.5, 5.8, 4.1, 3, 1.8, 1, .3, -.2, -.5], [7.8, 6.2, 4.6, 3.1, 2.2, 1.1, .3, -.3, -.8, -1.1], [6.5, 5, 3.5, 2.3, 1.6, .6, -.2, -.8, -1.3, -1.6], [5, 3.6, 2.4, 1.4, .9, 0, -.7, -1.3, -1.8, -2.1], [3.8, 2.6, 1.7, .8, .3, -.4, -1, -1.5, -2, -2.4], [3.1, 2.1, 1.3, .5, 0, -.6, -1.1, -1.6, -2, -2.4], [2.5, 1.9, 1.1, .4, 0, -.5, -.9, -1.4, -1.9, -2.3], [2.3, 1.7, 1.1, .6, .2, -.2, -.6, -1.1, -1.7, -2.3], [2.1, 1.7, 1.2, .7, .4, 0, -.4, -1, -1.6, -2.2], [1.8, 1.6, 1.2, .8, .5, .1, -.5, -1, -1.7, -2.3], [1.6, 1.5, 1.2, .8, .5, 0, -.7, -1.3, -1.8, -2.3]];
const cell = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - a[i]) / (a[i + 1] - a[i])))]; };
const ground = (x, z) => { const [i, u] = cell(GX, x), [j, t] = cell(GZ, z), l = r => mix(r[i], r[i + 1], u); return B + mix(l(GH[j]), l(GH[j + 1]), t); };
const turned = (ox, oz, a) => { const c = Math.cos(a), s = Math.sin(a), T = p => [ox + p[0] * c + p[2] * s, p[1], oz - p[0] * s + p[2] * c]; return { ...b, T, pushQuad: (k, p, q, r, t, h) => b.pushQuad(k, T(p), T(q), T(r), T(t), h), pushTri: (k, p, q, r, h) => b.pushTri(k, T(p), T(q), T(r), h) }; };

// Rounded field stones over a dark joint.
function rubble(g, f, u0, u1, y0, y1, d = 0, { w = .6, h = .34, hex = STONE } = {}) {
  panel(g, f, u0, u1, y0, y1, d, shade(hex, .4));
  const rows = Math.max(1, Math.round((y1 - y0) / h)), dy = (y1 - y0) / rows, j = k => (g.rng() - .5) * k;
  for (let r = 0; r < rows; r++) for (let u = u0; u < u1 - .04;) {
    let e = u + w * (.65 + g.rng() * .8); if (u1 - e < w * .4) e = u1;
    const a = y0 + r * dy + .02, c = a + dy - .04, o = d + .03 + g.rng() * .04;
    addQuad(g, f(u + .03, a + j(.06), o), f(e - .03, a + j(.06), o), f(e - .05, c + j(.08), o), f(u + .06, c + j(.08), o), jitter(g, hex, .24)); u = e;
  }
}
// Rice straw roof: rounded hips, plaited ridge cap, straw rope net.
function thatch(g, X, Z, eave, rise, gx = Math.max(.4, X - Z * .9)) {
  const P = 2.7, N = 24, H = r => eave + .32 + rise * (1 - Math.min(1, r) ** 1.45), nr = (u, v) => ((Math.abs(v) / Z) ** P + (Math.max(0, Math.abs(u) - gx) / (X - gx)) ** P) ** (1 / P);
  const edge = Array.from({ length: N }, (_, i) => { const a = (i + .5) / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [c, s, (Math.abs(c) ** P + Math.abs(s) ** P) ** (-1 / P)]; });
  const at = (i, r) => { const [c, s, k] = edge[i % N]; return [Math.sign(c) * gx + c * k * r * (X - gx), H(r), s * k * r * Z]; }, rings = [0, .38, .74, 1];
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < N; i++) addQuad(g, at(i, rings[j - 1]), at(i + 1, rings[j - 1]), at(i + 1, rings[j]), at(i, rings[j]), jitter(g, 0x8f7f5c, .1));
  for (let i = 0; i < N; i++) { const p = at(i, 1), q = at(i + 1, 1), lo = v => [v[0] * .985, v[1] - .34, v[2] * .98], n = v => [v[0] * .82, v[1] - .16, v[2] * .7]; addQuad(g, p, q, lo(q), lo(p), jitter(g, 0x75653f, .16)); addQuad(g, lo(p), lo(q), n(q), n(p), 0x54462f); }
  const rope = (fix, lim, along) => { let prev = null; const n = 5; for (let i = 0; i <= n; i++) { const t = mix(-lim, lim, i / n), [u, v] = along ? [t, fix] : [fix, t], p = [u, H(nr(u, v)) + .06, v], w = .025;
    if (prev) addQuad(g, ...(along ? [[prev[0], prev[1], fix + w], [p[0], p[1], fix + w], [p[0], p[1], fix - w], [prev[0], prev[1], fix - w]] : [[fix - w, p[1], p[2]], [fix + w, p[1], p[2]], [fix + w, prev[1], prev[2]], [fix - w, prev[1], prev[2]]]), 0x665734); prev = p; } };
  const reach = r => Math.max(0, 1 - r ** P) ** (1 / P), m = Math.round(2 * X / 1.3), q = Math.round(2 * Z / 1.6);
  for (let i = 1; i < m; i++) { const u = -X + i * 2 * X / m; rope(u, Z * reach(Math.max(0, Math.abs(u) - gx) / (X - gx)), false); }
  for (let i = 1; i < q; i++) { const v = -Z + i * 2 * Z / q; if (Math.abs(v) > .1) rope(v, gx + (X - gx) * reach(Math.abs(v) / Z), true); }
  const n = Math.round(2 * gx / .55) + 1, y = H(0); for (let i = 0; i < n; i++) { const u0 = mix(-gx - .35, gx + .35, i / n), u1 = mix(-gx - .35, gx + .35, (i + 1) / n), h = jitter(g, 0x7d6d46, .16); for (const s of BOTH) { const v = [[u0, y - .02, s * .42], [u1, y - .02, s * .42], [u1, y + .2, 0], [u0, y + .2, 0]]; addQuad(g, ...(s > 0 ? v : v.reverse()), h); } }
}
// Timber frame wall: posts, lintel, mid rail, earth plaster between.
function wall(g, f, U, F, E, n, { sill = 1 } = {}) {
  panel(g, f, -U, U, F - .4, E + .25, 0, PLAST);
  for (let i = 0; i <= n; i++) { const u = mix(-U, U, i / n); bar(g, f, u - .1, u + .1, F - .4, E, -.02, .07, WOOD); }
  for (const y of sill ? [F - .16, F + 1.12, E - .16] : [E - .16]) bar(g, f, -U, U, y, y + .15, -.02, .05, WOOD);
}
const boards = (g, x0, x1, z0, z1, y, along = true) => { const n = Math.round((along ? x1 - x0 : z1 - z0) / 2.1); for (let i = 0; i < n; i++) { const s = i / n, e = (i + 1) / n - .02 / n; if (along) addQuad(g, [mix(x0, x1, s), y, z1], [mix(x0, x1, e), y, z1], [mix(x0, x1, e), y, z0], [mix(x0, x1, s), y, z0], jitter(g, FLOOR, .14)); else addQuad(g, [x0, y, mix(z0, z1, e)], [x1, y, mix(z0, z1, e)], [x1, y, mix(z0, z1, s)], [x0, y, mix(z0, z1, s)], jitter(g, FLOOR, .14)); } addBox(g, x0, x1, y - .2, y - .015, z0, z1, shade(FLOOR, .6), 0, { top: false, bottom: true }); };
const base = (g, X, z0, z1, top, low, w = 1.2) => { for (const [s, d, u0, u1, cx, cz] of [['front', z1, -X, X, 0, 0], ['back', -z0, -X, X, 0, 0], ['right', X, -z1, -z0, 0, 0], ['left', X, z0, z1, 0, 0]]) rubble(g, wallFrame(s, d, cx, cz), u0, u1, s === 'back' ? top - .55 : low, top, 0, { w, h: .5 }); addQuad(g, [-X - .05, top, z1 + .05], [X + .05, top, z1 + .05], [X + .05, top, z0 - .05], [-X - .05, top, z0 - .05], 0x968d7b); };
const stepStone = (g, u, z, y, w = 1.3) => addBox(g, u - w / 2, u + w / 2, y - .3, y, z, z + .5, jitter(g, 0x9a9387, .1));

// Main house: five bays by one with a narrow floor along the front.
{ const a = -.158, g = turned(1.35, -21.9, a), T = B + 2.55, F = T + .55, E = F + 2.25, U = 4.95, Z = 1.75, w = 2 * U / 5;
  base(g, 5.7, -3.2, 3.75, T, T - 2.6); rubble(g, wallFrame('front', 5.2), -6.4, 6.4, T - 3.6, T - .75, 0, { w: 1.4, h: .6 }); for (const s of ['left', 'right']) rubble(g, wallFrame(s, 6.4), s === 'left' ? 3.7 : -5.2, s === 'left' ? 5.2 : -3.7, T - 3.4, T - .75, 0, { w: 1.4, h: .6 }); addQuad(g, [-6.45, T - .74, 5.25], [6.45, T - .74, 5.25], [6.45, T - .74, 3.7], [-6.45, T - .74, 3.7], 0x8f8776);
  for (let i = 0; i < 2; i++) addBox(g, -1.3, 1.3, T - 1.4, T - .25 - i * .25, 3.75 + i * .32, 4.07 + i * .32, jitter(g, 0x9a9387, .08)); for (let i = 0; i < 6; i++) addBox(g, .6, 3, T - 3.6, T - .93 - i * .21, 5.2 + i * .32, 5.52 + i * .32, jitter(g, 0x9a9387, .08));
  thatch(g, 6, 3.8, E - .05, 1.95); for (const [s, U2, n] of [['back', U, 5], ['left', Z, 1], ['right', Z, 1]]) wall(g, wallFrame(s, s === 'back' ? Z : U), U2, F, E, n);
  const f = wallFrame('front', Z), q = wallFrame('front', Z + 1.15); wall(g, f, U, F, E, 5, { sill: 0 });
  for (let i = 0; i <= 5; i++) { const u = -U + i * w; addBox(g, u - .1, u + .1, T + .12, E + .1, Z + 1.05, Z + 1.25, WOOD); addPolyFrustum(g, { cx: u, cz: Z + 1.15, y0: T - .02, y1: T + .14, r0: .26, r1: .2, sides: 6, hex: 0x958e82 }); addStrut(g, [u, E - .05, Z], [u, E - .05, Z + 1.2], .08, WOOD); }
  bar(g, q, -U, U, E - .12, E + .08, -.1, .1, WOOD); boards(g, -U + w, U, Z + .02, Z + 1.05, F, true);
  for (let i = 0; i < 5; i++) { const m = -U + (i + .5) * w; if (i === 0) { panel(g, f, m - .75, m + .75, T + .05, F + 1.7, .02, 0x3d2e20); for (let k = 0; k < 6; k++) panel(g, f, m - .72 + k * .242, m - .49 + k * .242, T + .12, F + 1.64, .05, jitter(g, 0x6a4f37, .15)); for (const y of [.1, 1.3]) panel(g, f, m - .72, m + .72, F + y, F + y + .1, .07, WOOD); for (let k = 0; k < 5; k++) panel(g, f, m - .5 + k * .22, m - .42 + k * .22, F + 1.78, F + 2.05, .03, 0x2d241b); }
    else if (i === 2) latticeDoors(g, f, m - .92, m + .92, F, F + 1.95, { leaves: 4, solid: .3, vert: 3, horiz: 4, lit: false, d: .03, frame: WOOD }); else { bar(g, f, m - .72, m + .72, F + .02, F + 1.72, .02, .06, WOOD); latticeDoors(g, f, m - .64, m + .64, F + .08, F + 1.64, { leaves: 2, solid: .16, vert: 4, horiz: 4, lit: false, d: .075, frame: WOOD }); } if (i) stepStone(g, m, Z + 1.35, T + .24, 1); }
  addPolyFrustum(g, { cx: -5.55, cz: -.6, y0: T, y1: T + 2.6, r0: .34, r1: .26, sides: 8, hex: 0x8a7f6b }); addPolyFrustum(g, { cx: -5.55, cz: -.6, y0: T + 2.5, y1: T + 2.75, r0: .36, r1: .36, sides: 8, hex: 0x5a524a });
  for (const u of [-3.9, 0, 3.9]) { const k = wallFrame('back', Z); bar(g, k, u - .45, u + .45, F + .75, F + 1.75, .02, .08, WOOD); panel(g, k, u - .37, u + .37, F + .82, F + 1.68, .09, HUE.paper); for (let j = 1; j < 4; j++) panel(g, k, u - .37 + j * .185 - .015, u - .37 + j * .185 + .015, F + .82, F + 1.68, .1, WOOD); } }

// Men's quarters: three bays by two inside a floor on front and both ends.
{ const a = 1.227, g = turned(-8.95, -1.9, a), T = B + 1.75, F = T + .62, E = F + 2.3, U = 5.1, Z = 1.35, w = 2 * U / 3, V = U + 1.15;
  base(g, 7, -2.35, 3.05, T, T - 2); thatch(g, 7.95, 3.12, E, 1.8);
  for (const [s, U2, n] of [['back', U, 3]]) wall(g, wallFrame(s, 1.95), U2, F, E, n); for (const s of ['left', 'right']) { const k = wallFrame(s, U), q = (s === 'left' ? 1 : -1) * -.3; panel(g, k, q - 1.65, q + 1.65, F - .4, E + .25, 0, PLAST); bar(g, k, q - 1.65, q + 1.65, E - .16, E, -.02, .05, WOOD); latticeDoors(g, k, q - .6, q + .6, F + .06, F + 1.75, { leaves: 2, solid: .2, vert: 3, horiz: 4, lit: false, d: .03, frame: WOOD }); }
  const f = wallFrame('front', Z); wall(g, f, U, F, E, 3, { sill: 0 }); boards(g, -V, V, Z, Z + 1.05, F); for (const s of BOTH) boards(g, s > 0 ? U : -V, s > 0 ? V : -U, -1.95, Z, F, false);
  for (const [x, z] of [[-V, Z + 1], [-U, Z + 1], [-U + w, Z + 1], [U - w, Z + 1], [U, Z + 1], [V, Z + 1], [-V, -1.9], [V, -1.9]]) { addBox(g, x - .1, x + .1, T + .12, E + .1, z - .1, z + .1, WOOD); addPolyFrustum(g, { cx: x, cz: z, y0: T - .02, y1: T + .14, r0: .26, r1: .2, sides: 6, hex: 0x958e82 }); } bar(g, wallFrame('front', Z + 1), -V, V, E - .12, E + .08, -.1, .1, WOOD); for (const s of BOTH) addBox(g, s * V - .09, s * V + .09, E - .12, E + .08, -1.9, Z + 1, WOOD, 0, { bottom: true });
  for (let i = 0; i < 3; i++) { const m = -U + (i + .5) * w; bar(g, f, m - 1.25, m + 1.25, F + .02, F + 1.85, .02, .07, WOOD); latticeDoors(g, f, m - 1.15, m + 1.15, F + .1, F + 1.77, { leaves: 4, solid: .18, vert: 3, horiz: 4, lit: false, d: .075, frame: WOOD }); }
  { const y = F + .42, n = 5; for (const k of [0, 1]) { const p = k ? [V, Z + 1, V, -1.9] : [U - w, Z + 1, V, Z + 1]; addStrut(g, [p[0], y, p[1]], [p[2], y, p[3]], .045, WOOD); for (let i = 0; i <= n; i++) { const x = mix(p[0], p[2], i / n), z = mix(p[1], p[3], i / n); addStrut(g, [x, F, z], [x, y, z], .035, WOOD); } const Q = k ? wallFrame('right', V) : wallFrame('front', Z + 1), A = k ? -Z - 1 : U - w, C = k ? 1.9 : V; panel(g, Q, A, C, F + .05, F + .3, .02, shade(WOOD, 1.25)); } }
  for (const u of [-U + w * .5, 0]) stepStone(g, u, Z + 1.15, T + .28); for (let i = 0; i < 5; i++) addBox(g, -1.2, 1.2, T - 2, T - .25 - i * .25, 3.05 + i * .32, 3.37 + i * .32, jitter(g, 0x9a9387, .08));
  { const k = wallFrame('front', Z + 1); bar(g, k, -.95, .95, E - .62, E - .16, .1, .16, 0x3c2d20); signText(g, k, '영랑생가', 0, E - .53, .3, { d: .175, hex: 0xd9ceb0, gap: .28 }); }
  for (const u of [-3.4, 3.4]) { const k = wallFrame('back', 1.95); bar(g, k, u - .5, u + .5, F + .7, F + 1.7, .02, .08, WOOD); panel(g, k, u - .42, u + .42, F + .78, F + 1.62, .09, HUE.paper); panel(g, k, u - .02, u + .02, F + .78, F + 1.62, .1, WOOD); } }

// Gatehouse on the lane, drawn 3 m inside the mapped spot to keep the road clear.
const GA = .69, GP = [17.6, 14.5];
{ const g = turned(...GP, GA), T = B - 1.25, F = T + .3, E = T + 2.55, U = 4.2, Z = 1.35, o = 1.15; base(g, 4.6, -1.7, 1.7, T, T - 1.5, .8); thatch(g, 5.05, 2.25, E, 1.45);
  for (const s of BOTH) { const x0 = s > 0 ? o : -U, x1 = s > 0 ? U : -o, c = (x0 + x1) / 2, h = (x1 - x0) / 2; for (const side of ['front', 'back']) { const f = wallFrame(side, Z, side === 'front' ? c : c, 0); panel(g, f, -h, h, T + .9, E + .2, 0, PLAST); rubble(g, f, -h, h, T, T + .95, .01, { w: .5, h: .3 }); for (const u of [-h + .1, 0, h - .1]) bar(g, f, u - .1, u + .1, T, E, .02, .1, WOOD); bar(g, f, -h, h, E - .15, E, .02, .09, WOOD); }
    for (const [side, d] of [['right', x1], ['left', -x0]]) panel(g, wallFrame(side, d), -Z, Z, T, E + .2, 0, shade(PLAST, .92)); const f = wallFrame('back', Z, c), k = wallFrame('front', Z, c); latticeDoors(g, f, -.5, .5, F + .1, F + 1.7, { leaves: 1, solid: .2, vert: 4, horiz: 6, lit: false, d: .075, frame: WOOD }); bar(g, k, -.35, .35, T + 1.4, T + 1.95, .02, .08, WOOD); for (let i = 0; i < 5; i++) panel(g, k, -.28 + i * .12, -.2 + i * .12, T + 1.45, T + 1.9, .09, 0x2f261c);
    addBox(g, s * (o - .09) - .1, s * (o - .09) + .1, T, E, Z - .5, Z - .28, WOOD); addBox(g, s * (o - .2) - .035, s * (o - .2) + .035, F, E - .25, Z - 1.45, Z - .45, 0x64492f); }
  addBox(g, -o, o, E - .26, E - .04, Z - .5, Z - .28, WOOD, 0, { bottom: true }); addBox(g, -o, o, T, T + .14, Z - .48, Z - .3, WOOD); for (let i = 0; i < 2; i++) addBox(g, -1.3, 1.3, T - 1.4, T - .13 - i * .14, 1.7 + i * .3, 2 + i * .3, jitter(g, 0x9a9387, .08)); }

// Yard wall in stepped lengths that follow the ground, with straw thatch caps.
const pts = [[21.2, 11.2], [22.4, 7], [29, -9], [29.6, -19.5]], pts2 = [[14, 17.4], [8.2, 23.4], [1.6, 30.2], [-12, 28], [-18.6, 12], [-18.5, 2]];
for (const line of [pts, pts2]) for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 4.8), a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
  for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = mix(p[0], q[0], t), z = mix(p[1], q[1], t), h = l / n / 2, g = turned(x, z, a), y = ground(x, z), top = y + 1.45; for (const s of ['front', 'back']) rubble(g, wallFrame(s, .27), -h, h, y - .3, top, 0, (s === 'front') === (line === pts) ? { w: .95, h: .5, hex: 0x857c6b } : { w: 2.6, h: .9, hex: 0x857c6b }); addBox(g, -h, h, Math.max(0, y - 1.3), y - .34, -.27, .27, 0x4c473e); for (const s of ['left', 'right']) panel(g, wallFrame(s, h), -.27, .27, y - .5, top, 0, 0x5f594d);
    for (const s of BOTH) { const v = [[-h - .02, top - .06, s * .52], [h + .02, top - .06, s * .52], [h + .02, top + .32, 0], [-h - .02, top + .32, 0]], w = [[-h, top - .06, s * .52], [h, top - .06, s * .52], [h, top + .02, s * .2], [-h, top + .02, s * .2]]; addQuad(b, ...(s > 0 ? v : v.reverse()).map(g.T), jitter(b, 0x857550, .14)); addQuad(b, ...(s > 0 ? w.reverse() : w).map(g.T), 0x4c4130); } for (const s of BOTH) { const v = [[s * h, top - .06, .52], [s * h, top - .06, -.52], [s * h, top + .32, 0]]; addTri(b, ...(s > 0 ? v : [v[1], v[0], v[2]]).map(g.T), 0x6b5d3d); } } }

// Well with a square stone curb and a wooden bucket.
{ const x = 9.5, z = -8.5, y = ground(x, z); for (const s of BOTH) { addBox(b, x - .75, x + .75, y - .6, y + .72, z + s * .62 - .13, z + s * .62 + .13, 0x9b9488); addBox(b, x + s * .62 - .13, x + s * .62 + .13, y - .6, y + .7, z - .5, z + .5, 0x8f887c); } addQuad(b, [x - .5, y + .2, z + .5], [x + .5, y + .2, z + .5], [x + .5, y + .2, z - .5], [x - .5, y + .2, z - .5], 0x1c2322); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; addBlob(b, { x: x + Math.cos(a) * 1.7, y: y - .05, z: z + Math.sin(a) * 1.7, rx: .5, ry: .14, rz: .4, hex: 0x827b6f, seed: i, sub: 0 }); } addPolyFrustum(b, { cx: x + .62, cz: z + .1, y0: y + .72, y1: y + 1.02, r0: .15, r1: .19, sides: 8, hex: 0x77583a }); }
// Jar stand under the persimmon tree.
{ const x = 12.5, z = -15.5, y = ground(x, z) + .35; addBox(b, x - 2, x + 2, y - 1.6, y, z - 1.3, z + 1.3, 0x857e72); for (let i = 0; i < 6; i++) { const q = x - 1.5 + (i % 5) * .75, p = z - .7 + Math.floor(i / 5) * .95, r = .25 + ((i * 7) % 5) * .035, h = r * 2.5, c = jitter(b, 0x4f3627, .2); addPolyFrustum(b, { cx: q, cz: p, y0: y, y1: y + h * .55, r0: r * .7, r1: r, sides: 8, hex: c, capTop: false }); addPolyFrustum(b, { cx: q, cz: p, y0: y + h * .55, y1: y + h, r0: r, r1: r * .68, sides: 8, hex: c, capTop: false }); addPolyFrustum(b, { cx: q, cz: p, y0: y + h, y1: y + h + .09, r0: r * .8, r1: r * .55, sides: 8, hex: shade(0x4f3627, .8) }); } }
const branch = (p, d, l, r, n) => { const q = p.map((v, i) => v + d[i] * l); addStrut(b, p, q, r, 0x5b5047); if (!n) { if (b.rng() > .45) { const e = .11; addBox(b, q[0] - e, q[0] + e, q[1] - .24, q[1] - .04, q[2] - e, q[2] + e, 0xb4581f, 0, { bottom: true }); } return; } for (let i = 0; i < 3; i++) { const a = b.rng() * 6.283, t = .55 + b.rng() * .3, m = [d[0] * .5 + Math.cos(a) * t, d[1] * .7 + .22, d[2] * .5 + Math.sin(a) * t], s = Math.hypot(...m); branch(q, m.map(v => v / s), l * .68, r * .58, n - 1); } };
{ const x = 15.5, z = -17.5; branch([x, ground(x, z) - .3, z], [.05, 1, .03], 1.9, .16, 2); }
// Peony beds: straw mulch, cut stems and low stone edges.
for (const [x0, x1, z0, z1] of [[1.5, 8.5, -3.5, .5], [2.5, 9.5, 3, 7], [12.5, 19.5, -6, -2]]) { const n = 4, m = 2; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = mix(x0, x1, (i + .5) / n), z = mix(z0, z1, (j + .5) / m), y = ground(x, z), h = .35 + b.rng() * .25; addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y + .16, r0: .5, r1: .22, sides: 6, hex: jitter(b, 0x7c6b49, .15) }); for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, e = .16 + b.rng() * .12; addTri(b, [x - .03, y + .1, z], [x + .03, y + .1, z], [x + Math.cos(a) * e, y + h + .15, z + Math.sin(a) * e], 0x6d4a3a); } }
  for (const z of [z0, z1]) for (let i = 0; i < 3; i++) { const x = mix(x0, x1, (i + .5) / 3), y = ground(x, z); addBox(b, x - 1.1, x + 1.1, y - .3, y + .12, z - .11, z + .11, jitter(b, 0x8d8679, .2)); } }
// Stepping stones from the gate to both houses, and the poem stone inside the gate.
for (const line of [[[16, 12.5], [10.8, 1.8], [2.4, -13.4]]]) for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.3); for (let k = 0; k < n; k++) { const x = mix(p[0], q[0], k / n), z = mix(p[1], q[1], k / n), y = ground(x, z) + .06; addPolyFrustum(b, { cx: x, cz: z, y0: y - .25, y1: y, r0: .46, r1: .42, sides: 5, hex: jitter(b, 0x918a7d, .15), angleOff: b.rng() * 3 }); } }
{ const x = 8.6, z = 17.4, y = ground(x, z), g = turned(x, z, .9), f = wallFrame('front', .24); addBox(g, -1.35, 1.35, y - .9, y + .3, -.55, .55, 0x878074); const P = [[-1.05, 0], [1.1, 0], [1.2, .9], [.85, 1.75], [.1, 1.95], [-.8, 1.6], [-1.15, .8]]; for (let i = 0; i < 7; i++) { const [p, q] = [P[i], P[(i + 1) % 7]], Y = y + .28; addQuad(g, f(p[0], Y + p[1], 0), f(p[0], Y + p[1], -.46), f(q[0], Y + q[1], -.46), f(q[0], Y + q[1], 0), jitter(b, 0x6f6a62, .1)); if (i > 0 && i < 6) { addTri(g, f(P[0][0], Y, 0), f(p[0], Y + p[1], 0), f(q[0], Y + q[1], 0), 0x67635c); addTri(g, f(P[0][0], Y, -.46), f(q[0], Y + q[1], -.46), f(p[0], Y + p[1], -.46), 0x67635c); } } signText(g, f, '모란이', 0, y + 1.42, .3, { d: .02, hex: 0xcfc8b6, gap: .2 }); signText(g, f, '피기까지는', 0, y + .95, .27, { d: .02, hex: 0xcfc8b6, gap: .16 }); }
// Low camellias behind the main house.
for (const [x, z, r] of [[-7.5, -17.5, 1.1], [10.5, -23.5, 1.2], [-13.5, -10.5, 1]]) addBlob(b, { x, y: ground(x, z) + r * .75, z, rx: r, ry: r * 1.05, rz: r, hex: 0x33442b, seed: x * 3 | 0, sub: 1 });
await finishModel(b, id, { quantum: .002, fine: 1 });
