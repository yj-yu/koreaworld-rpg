// Jeonju Arboretum of the Korea Expressway Corporation (nursery 1974, plant
// collection from 1983): the glasshouse garden. Set on the largest building
// mapped in the grounds, an L of 49 by 26 m beside a 40 by 7 m growing house.
// The sources only name a glasshouse; that this outline is the glasshouse, its
// frame, roof shape, planting, door and terrace are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1974, [.6, .56, .36]), id = 'arboretum-jeonju';
const F = 3.45, X0 = -23.6, X1 = 25.3, ZF = 12.3, ZM = -4.4, ZB = -13.9, XN = 13.3, P = 8.4;  // pivot ground is y = 3
const E1 = F + 4.1, R1 = F + 7.4, E2 = F + 6.9, R2 = F + 11.05, E3 = F + 3.5, R3 = F + 5.9;
const white = 0xb9bcb6, frame = 0x8d9693, brick = 0x8f5f4a, stone = 0x99938a, pane = 0x7f9a9b, deep = 0x5a6b58;
const f = wallFrame('front', ZF), side = (x, s) => s > 0 ? wallFrame('right', x) : wallFrame('left', -x);
const both = (a, c, e, hex) => { addTri(b, a, c, e, hex); addTri(b, a, e, c, shade(hex, .8)); };

// Sloping glass between two lines: panes, glazing bars, ridge vents.
function glazed(a0, a1, r0, r1, n, rows, vents = true) {
  const at = (u, v, o = 0) => { const p = a0.map((q, i) => q + (a1[i] - q) * u), r = r0.map((q, i) => q + (r1[i] - q) * u); return p.map((q, i) => q + (r[i] - q) * v + (i === 1 ? o : 0)); };
  for (let j = 0; j < rows; j++) addQuad(b, at(0, j / rows), at(1, j / rows), at(1, (j + 1) / rows), at(0, (j + 1) / rows), shade(pane, .93 + j * .05));
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const k = b.rng(); if (k < .4) addQuad(b, at(i / n, j / rows, .015), at((i + 1) / n, j / rows, .015), at((i + 1) / n, (j + 1) / rows, .015), at(i / n, (j + 1) / rows, .015), k < .05 ? 0x93a59c : k < .24 ? jitter(b, 0x748f8b, .08) : jitter(b, 0x88a2a3, .06), k < .05 ? GLOW : 0); }
  const w = .034 / Math.hypot(...a0.map((q, i) => a1[i] - q)) * 1;
  for (let i = 0; i <= n; i++) { const u = Math.min(1 - w, Math.max(w, i / n)); addQuad(b, at(u - w, 0, .05), at(u + w, 0, .05), at(u + w, 1, .05), at(u - w, 1, .05), white); }
  for (let j = 1; j < rows; j++) addQuad(b, at(0, j / rows - .012, .055), at(1, j / rows - .012, .055), at(1, j / rows + .012, .055), at(0, j / rows + .012, .055), white);
  if (vents) for (let i = 2; i + 2 < n; i += 5) { const p = at(i / n, .78, .42), q = at((i + 2) / n, .78, .42), r = at((i + 2) / n, .98, .07), s = at(i / n, .98, .07); addQuad(b, p, q, r, s, 0x9db2b1); { const o = v => [v[0], v[1] - .04, v[2]]; addQuad(b, o(q), o(p), o(s), o(r), 0x5c6f6d); } addStrut(b, at((i + 1) / n, .78, .06), at((i + 1) / n, .78, .42), .025, frame); addQuad(b, at(i / n, .775, .4), at((i + 2) / n, .775, .4), q, p, white); }
}
// Glazed wall you can look into: brick sill, white bars, a dim planted space behind.
function wall(g, u0, u1, y0, y1, n, { inside = 2.4, mid = [.62], skip = null, plants = true } = {}) {
  const w = (u1 - u0) / n, sill = y0 + .85;
  panel(b, g, u0, u1, sill, y1, -inside, deep); addQuad(b, g(u0, sill - .1, 0), g(u1, sill - .1, 0), g(u1, sill - .1, -inside), g(u0, sill - .1, -inside), 0x3b3428); addQuad(b, g(u0, y1, -inside), g(u1, y1, -inside), g(u1, y1, 0), g(u0, y1, 0), 0x566460);
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - .07, u0 + i * w); if (skip && i > skip[0] && i < skip[1]) continue; bar(b, g, u, u + .07, sill, y1, -.06, .06, white); }
  for (const m of mid) bar(b, g, u0, u1, sill + (y1 - sill) * m, sill + (y1 - sill) * m + .06, -.05, .05, white);
  bar(b, g, u0, u1, y1 - .1, y1 + .12, -.05, .2, white);
  const base = (a, c) => { bar(b, g, a, c, y0 + .78, y0 + .86, -.1, .12, stone); const m = Math.round((c - a) / 1.05); for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) panel(b, g, a + (i + (j % 2 ? 0 : 0)) * (c - a) / m + .01, a + (i + 1) * (c - a) / m - .01, y0 + j * .26 + .01, y0 + (j + 1) * .26 - .01, .012, jitter(b, brick, .13)); panel(b, g, a, c, 0, y0 + .8, 0, shade(brick, .7)); };
  if (skip) { base(u0, u0 + skip[0] * w); base(u0 + skip[1] * w, u1); } else base(u0, u1);
  if (plants) for (let i = 0; i < n; i++) if (!skip || i < skip[0] || i >= skip[1]) { const u = Math.max(u0 + 1.1, Math.min(u1 - 1.1, u0 + (i + .5) * w + (b.rng() - .5) * .5)), d = -1.05 - b.rng() * .6, k = b.rng(); k < .5 ? broad(g(u, sill - .1, d), 1 + b.rng() * 1.3) : palm(g(u, sill - .1, d), .5 + b.rng() * .6, .85, 7);
    for (const e of [-.3, .22]) { const h = 1.5 + b.rng() * 1.1, q = Math.max(u0 + 1, Math.min(u1 - 1, u0 + (i + .5 + e) * w)); for (let m = 0; m < 3; m++) { const t = (m - 1) * .42; both(g(q - .1, sill - .1, -inside + .25), g(q + t + .16, sill + h * .7, -inside + .3), g(q + t * 1.7, sill + h, -inside + .28), jitter(b, m % 2 ? 0x4a6a40 : 0x6a854c, .2)); both(g(q - .1, sill - .1, -inside + .25), g(q + t * 1.7, sill + h, -inside + .28), g(q + t - .16, sill + h * .7, -inside + .3), jitter(b, 0x55753f, .2)); } } }
  if (plants) for (let i = 2; i < n; i += 4) { const q = g(u0 + i * w, y1 - .35, -1.2); addBox(b, q[0] - .4, q[0] + .4, q[1], q[1] + .08, q[2] - .06, q[2] + .06, 0xffe9c6, GLOW); }
}
function palm([x, y, z], h, r, n) {
  if (h > .7) addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h, r0: .1, r1: .07, sides: 6, hex: 0x6a5642, capTop: false });
  const t = b.rng() * 6; for (let i = 0; i < n; i++) { const a = t + i * 6.283 / n, c = Math.cos(a), s = Math.sin(a), k = .11 * r, hex = jitter(b, i % 2 ? 0x4b6b3c : 0x5d7a45, .15), m = [x + c * r * .55, y + h + r * .38, z + s * r * .55]; const q = [m[0] - s * k, m[1] - .04, m[2] + c * k], v = [m[0] + s * k, m[1] - .04, m[2] - c * k]; both([x, y + h, z], q, v, hex); both(q, [x + c * r, y + h + r * .05, z + s * r], v, shade(hex, .9)); }
}
function broad([x, y, z], h) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + b.rng(), c = Math.cos(a), s = Math.sin(a), l = h * (.7 + b.rng() * .3), o = .35 + b.rng() * .25, k = .16 + h * .05, hex = jitter(b, i % 2 ? 0x55753f : 0x3f5f3a, .16); const m = [x + c * o * .7, y + l * .65, z + s * o * .7]; both([x, y, z], [m[0] - s * k, m[1], m[2] + c * k], [m[0] + s * k, m[1], m[2] - c * k], hex); both([m[0] - s * k, m[1], m[2] + c * k], [x + c * o * 1.5, y + l, z + s * o * 1.5], [m[0] + s * k, m[1], m[2] - c * k], shade(hex, 1.15)); } }

// Bases to below the falling ground on the east side.
addBox(b, X0 + .06, X1 - .06, 0, F, ZM + .06, ZF - .06, stone); addBox(b, X0 + .06, XN - .06, 0, F, ZB + .06, ZM + .1, stone);

// Long nave, ridge along the building, low cross gable of the palm hall over it.
const ZR = (ZF + ZM) / 2;
wall(f, X0, -P, F, E1, 10, {}); wall(f, P, X1, F, E1, 11, {});
for (const [a, c, n] of [[X0, -P, 10], [P, X1, 11]]) { glazed([a, E1, ZF + .15], [c, E1, ZF + .15], [a, R1, ZR], [c, R1, ZR], n, 3); glazed([c, E1, ZM], [a, E1, ZM], [c, R1, ZR], [a, R1, ZR], n, 3); addBox(b, a, c, R1 - .06, R1 + .1, ZR - .12, ZR + .12, white); }
for (const s of BOTH) { // gable ends of the nave
  const x = s > 0 ? X1 : X0, g = side(x, s), c = -ZR * s, U = (ZF - ZM) / 2;
  wall((u, y, d) => g(u + c, y, d), -U, U, F, E1, 10, { inside: 2 });
  const h = (u, y, d = 0) => g(u + c, y, d), top = u => R1 - (R1 - E1) * Math.abs(u) / U;
  addTri(b, h(-U, E1 + .1), h(U, E1 + .1), h(0, R1), 0x6f8b8a); for (let i = -4; i <= 4; i++) { const u = i * U / 5; addQuad(b, h(u - .035, E1 + .1, .04), h(u + .035, E1 + .1, .04), h(u + .035, top(u + .035), .04), h(u - .035, top(u - .035), .04), white); }
  bar(b, h, -U * .5, U * .5, (E1 + R1) / 2 - .03, (E1 + R1) / 2 + .03, .02, .06, white);
  for (const e of BOTH) { addStrut(b, h(e * U, E1, .06), h(0, R1 + .02, .06), .08, white); }
}
// Rear nave: cacti and nursery stock, opaque from outside.
{ const zr = (ZB + ZM) / 2, r = wallFrame('back', -ZB); wall(r, -XN, -X0, F, E3, 24, { plants: false, inside: 1.2, mid: [.5] });
  for (let i = 0; i < 9; i++) { const u = -XN + 2 + i * 4, q = r(u, F + .75, -.6); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: q[1], y1: q[1] + 1 + i % 3 * .45, r0: .16, r1: .13, sides: 7, hex: jitter(b, 0x55704a, .14) }); broad(r(u + 1.6, F + .75, -.6), .8 + i % 2 * .5); }
  glazed([XN, E3, ZB - .15], [X0, E3, ZB - .15], [XN, R3, zr], [X0, R3, zr], 24, 2); glazed([X0, E3, ZM], [XN, E3, ZM], [X0, R3, zr], [XN, R3, zr], 24, 2, false); addBox(b, X0, XN, R3 - .06, R3 + .08, zr - .1, zr + .1, white);
  for (const s of BOTH) { const x = s > 0 ? XN : X0, g = side(x, s), c = -zr * s, U = (ZM - ZB) / 2, h = (u, y, d = 0) => g(u + c, y, d); wall(h, -U, U, F, E3, 6, { plants: false, inside: 1 }); addTri(b, h(-U, E3 + .1), h(U, E3 + .1), h(0, R3), 0x6f8b8a); for (const e of BOTH) addStrut(b, h(e * U, E3, .05), h(0, R3 + .02, .05), .07, white); for (let i = -2; i <= 2; i++) { const u = i * U / 3; addQuad(b, h(u - .03, E3 + .1, .04), h(u + .03, E3 + .1, .04), h(u + .03, R3 - (R3 - E3) * Math.abs(u) / U, .04), h(u - .03, R3 - (R3 - E3) * Math.abs(u) / U, .04), white); } }
  wall(wallFrame('back', -ZM), -X1, -XN, F, E1, 8, { plants: false, inside: 1.4 }); }

// Palm hall: tall glazed gable to the garden, ridge from front to back.
{ const zb = ZM, IN = 3.6;
  panel(b, f, -P, P, F, E2, -IN, deep); addTri(b, f(-P, E2, -IN), f(P, E2, -IN), f(0, R2 - .2, -IN), shade(deep, 1.15)); addQuad(b, f(-P, F + .3, 0), f(P, F + .3, 0), f(P, F + .3, -IN), f(-P, F + .3, -IN), 0x3f382c);
  for (const s of BOTH) { const x = s * P; addQuad(b, ...(q => s > 0 ? q.reverse() : q)([[x, F, ZF - IN], [x, F, ZF], [x, E2, ZF], [x, E2, ZF - IN]].reverse()), 0x4c5a55); }
  const n = 12, w = 2 * P / n, top = u => E2 + (R2 - E2) * (1 - Math.abs(u) / P);
  for (let i = 0; i <= n; i++) { const u = -P + i * w, door = Math.abs(u) < 1.6; bar(b, f, Math.max(-P, u - .05), Math.min(P, u + .05), door ? F + 3.1 : F + .3, Math.max(E2, top(u) - .05), -.08, .08, white); }
  for (const y of [F + 3.1, F + 5, E2]) bar(b, f, -P, P, y - .05, y + .05, -.06, .1, white);
  for (const y of [E2 + 1.35, E2 + 2.7]) { const u = P * (1 - (y - E2) / (R2 - E2)); bar(b, f, -u, u, y - .035, y + .035, -.04, .06, white); }
  for (const s of BOTH) { for (const d of [.1]) addStrut(b, f(s * (P + .1), E2, d), f(0, R2 + .03, d), .13, white); bar(b, f, s > 0 ? 1.75 : -P, s > 0 ? P : -1.75, F, F + .42, -.12, .12, stone); }
  for (const [x, h, r, z] of [[-6.2, 3.3, 1.7, 1.9], [-3.4, 4.7, 2, 2.3], [3, 4.4, 2, 2.4], [6, 3, 1.7, 1.8], [-.4, 5.6, 1.9, 2.8]]) palm(f(x, F + .3, -z), h, r, 11);
  for (let i = 0; i < 11; i++) { const u = -7.6 + i * 1.5; if (Math.abs(u) > 1.9) broad(f(u, F + .3, -1 - i % 3 * .45), 1.5 + i % 4 * .4); }
  for (let i = 0; i < 22; i++) { const u = -7.2 + i * .685, h = 1.8 + b.rng() * 2.4; for (let m = 0; m < 3; m++) { const t = (m - 1) * .5; both(f(u, F + .3, -IN + .2), f(u + t + .22, F + h * .7, -IN + .3), f(u + t * 1.7, F + h, -IN + .25), jitter(b, m % 2 ? 0x4a6a40 : 0x6a854c, .2)); both(f(u, F + .3, -IN + .2), f(u + t * 1.7, F + h, -IN + .25), f(u + t - .22, F + h * .7, -IN + .3), jitter(b, 0x55753f, .2)); } }
  for (const x of [-5, 0, 5]) { const q = f(x, F + 5.9, -1.4); addBox(b, q[0] - .5, q[0] + .5, q[1], q[1] + .1, q[2] - .08, q[2] + .08, 0xffe9c6, GLOW); }
  for (const s of BOTH) { const a = [s * (P + .15), E2, s > 0 ? ZF + .1 : zb], c = [s * (P + .15), E2, s > 0 ? zb : ZF + .1]; glazed(a, c, [0, R2, a[2]], [0, R2, c[2]], 11, 3);
    const g = side(s * P, s), p0 = s > 0 ? -ZF : zb, p1 = s > 0 ? -zb : ZF; panel(b, g, p0, p1, E1 - .1, E2, 0, 0x6f8988); for (let i = 0; i <= 11; i++) { const u = p0 + (p1 - p0) * i / 11; panel(b, g, Math.max(p0, u - .035), Math.min(p1, u + .035), E1 - .1, E2, .04, white); } bar(b, g, p0, p1, E2 - .12, E2 + .06, 0, .22, white); }
  addTri(b, [P, E2, zb], [-P, E2, zb], [0, R2, zb], 0x6f8988); panel(b, wallFrame('back', -zb), -P, P, E3, E2, .02, 0x6f8988); for (let i = 1; i < 11; i++) { const u = -P + i * 2 * P / 11; panel(b, wallFrame('back', -zb), u - .035, u + .035, E3, top(u) - .05, .04, white); }
  addBox(b, -.14, .14, R2 - .04, R2 + .14, zb, ZF + .15, white);
  // porch with sliding doors and the name of the garden
  bar(b, f, -1.75, 1.75, F, F + 3.1, -.3, 1.5, 0x5c6663); panel(b, f, -1.55, 1.55, F + .04, F + 2.6, 1.51, 0x39413f); for (let i = 0; i < 4; i++) panel(b, f, -1.5 + i * .76, -.8 + i * .76, F + .1, F + 2.5, 1.525, 0x8c9f98, GLOW); for (const e of BOTH) bar(b, f, e * .1 - .02, e * .1 + .02, F + .9, F + 1.5, 1.53, 1.59, 0xb4b7b2);
  bar(b, f, -2.3, 2.3, F + 3.1, F + 3.3, -.1, 2.5, white); bar(b, f, -1.95, 1.95, F + 3.3, F + 4.12, 1.6, 1.74, 0x3f5745); signText(b, f, '유리온실', 0, F + 3.44, .54, { d: 1.76, bucket: GLOW, gap: .32 });
}

// Garden terrace: paving, clipped shrubs in stone beds, benches, name stone.
const ZT = 17.6;
addBox(b, X0, X1, 0, F - .02, ZF, ZT, stone); paving(b, -3.2, 3.2, ZF + .05, ZT - .3, F + .012, { size: 1.06, hex: 0x9c968b, bed: false }); paving(b, X0 + .2, -3.25, 14.6, ZT - .3, F + .01, { size: 1.5, hex: 0x8f897d, bed: false }); paving(b, 3.25, X1 - .2, 14.6, ZT - .3, F + .01, { size: 1.5, hex: 0x8f897d, bed: false });
addBox(b, X0, X1, F - .2, F + .02, ZT - .3, ZT + .05, 0xa8a296);
{ const g = wallFrame('front', ZT); for (let j = 0; j < 3; j++) for (let i = 0; i < 19; i++) panel(b, g, X0 + i * 2.57 + .015, X0 + (i + 1) * 2.57 - .015, 1.1 + j * .72, 1.79 + j * .72, .012, jitter(b, stone, .1)); }
for (let k = 0; k < 4; k++) addBox(b, -3.2, 3.2, 0, F - (k + 1) * .16, ZT + k * .34, ZT + (k + 1) * .34 + .02, shade(0x9b958b, k % 2 ? 1.05 : .95));
let seed = 11;
for (const s of BOTH) for (const x of [6.4, 12.6, 18.8]) {
  addBox(b, s * x - 2.4, s * x + 2.4, F, F + .34, 12.75, 14.3, 0x837d73); addBox(b, s * x - 2.25, s * x + 2.25, F + .34, F + .37, 12.9, 14.15, 0x4d4033);
  for (let k = 0; k < 4; k++) addBlob(b, { x: s * x - 1.65 + k * 1.1, y: F + .62, z: 13.5 + (k % 2 - .5) * .3, rx: .44, ry: .38, rz: .42, midHex: [0x3f4d35, 0x5b5640, 0x4a5838][(k + seed) % 3], jit: .3, seed: seed += 3 });
}
for (const x of [-15.6, -9.4, 9.4, 15.6]) { for (let k = 0; k < 3; k++) addBox(b, x - .9, x + .9, F + .42, F + .47, 15.1 + k * .17, 15.24 + k * .17, 0x7a5a40); for (const e of BOTH) addBox(b, x + e * .7 - .05, x + e * .7 + .05, F, F + .42, 15.12, 15.56, 0x4b5150); }
handrail(b, [[3.6, F, ZT - .15], [X1 - .15, F, ZT - .15], [X1 - .15, F, ZF + .3]], { h: 1.05, rails: 3, step: 2.7, hex: 0x5d6663, r: .026 });
{ const g = wallFrame('front', 17, -8.4); bar(b, g, -2.6, 2.6, F, F + 1.3, -.5, 0, 0x77726a); bar(b, g, -2.75, 2.75, F, F + .22, -.6, .12, stone); signText(b, g, '전주수목원', 0, F + .45, .66, { d: .02, hex: 0xe0d9c8, gap: .2, w: .12 }); }
for (const x of [-4.2, 4.2]) { addPolyFrustum(b, { cx: x, cz: 16.3, y0: F, y1: F + 3.2, r0: .07, r1: .05, sides: 8, hex: 0x4b5150 }); addPolyFrustum(b, { cx: x, cz: 16.3, y0: F + 3.2, y1: F + 3.55, r0: .13, r1: .17, sides: 8, hex: 0xffe9c6, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: 16.3, y0: F + 3.55, y1: F + 3.65, r0: .22, r1: .05, sides: 8, hex: 0x4b5150 }); }
await finishModel(b, id, { fine: 1 });
