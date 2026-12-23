// Mokpo coastal passenger terminal, 182 Haean-ro. The outline is the 6,470 m2
// building record under this address in public/korea/m_-4_19.bin: a hall behind
// a forecourt, a long front to the quay and a wing along the side street. The
// Korea Tourism Organization entry gives a waiting hall for 1,738 people, an
// exhibition on the second floor and a gallery with an outdoor garden on the
// fourth. Roof shape, cladding, storey heights and bays are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const id = 'ferry-mokpo-coastal', b = startModel(182, [.62, .5, .33]), G = 1.5;
const white = 0xc6c9c6, pale = 0xa9aeae, stone = 0x7f7c75, frame = 0x56626a, glass = 0x4c6a7a, blue = 0x2f5878, clay = 0x8f897e;
// Straight run of wall: p to q with the outside on the right-hand normal.
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d], u => [x0 + t[0] * u, z0 + t[1] * u]]; };
const cap = (pts, y, hex, down = false) => { const v = pts.map(p => new Vector2(p[0], p[1])); for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [pts[i][0], y, pts[i][1]]);
  const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const slab = (pts, y0, y1, hex) => { pts.forEach((p, i) => { const [l, f] = run(p, pts[(i + 1) % pts.length]); panel(b, f, 0, l, y0, y1, 0, shade(hex, .8)); }); cap(pts, y1, hex); };
const parapet = (p, q, y0, y1, hex, d = .12) => { const [l, f] = run(p, q); bar(b, f, -d, l + d, y0, y1, -.3, d, hex); addQuad(b, f(l + d, y0, -.3), f(-d, y0, -.3), f(-d, y1, -.3), f(l + d, y1, -.3), shade(hex, .85)); bar(b, f, -d - .05, l + d + .05, y1, y1 + .1, -.36, d + .07, shade(hex, .72)); };
// Wall in bays: cladding with joints, a window band on every level, sills and piers.
function facade(p, q, { levels = [], top, bay = 6, lit = .2, wall = white, pier = pale, panes = 4, joint = 1.5, from = 0, fin = .3, skip = [] }) {
  const [l, f, at] = run(p, q), n = Math.max(1, Math.round(l / bay)), w = l / n, H = u => typeof top === 'function' ? top(...at(u)) : top;
  for (let k = 0; k < n; k++) {
    const a = k * w, c = a + w, ha = H(a), hc = H(c), lo = Math.min(ha, hc);
    addQuad(b, f(a, from), f(c, from), f(c, hc), f(a, ha), jitter(b, wall, .03));
    for (let y = Math.max(from, G) + joint; y < lo - .3; y += joint) panel(b, f, a, c, y, y + .025, .006, shade(wall, .66));
    if (joint) for (let m = 1; m < panes; m++) panel(b, f, a + m * w / panes - .012, a + m * w / panes + .012, Math.max(from, G), lo, .007, shade(wall, .7));
    levels.forEach(([y0, y1], j) => {
      if (y1 > lo - .3 || y0 < from || skip.includes(k + ':' + j)) return;
      const s = a + .5, e = c - .5, g = (e - s) / panes; panel(b, f, s, e, y0, y1, .012, 0x30393e);
      for (let m = 0; m < panes; m++) { const on = b.rng() < lit * .55; for (const [v, w1] of [[y0 + .06, y1 - .8], [y1 - .74, y1 - .06]]) panel(b, f, s + m * g + .04, s + (m + 1) * g - .04, v, w1, .02, on ? shade(HUE.glassPale, .8 + b.rng() * .3) : jitter(b, glass, .14), on ? GLOW : 0); }
      bar(b, f, s - .1, e + .1, y0 - .13, y0, 0, .16, shade(wall, .8)); panel(b, f, s - .08, e + .08, y1, y1 + .1, .03, shade(wall, .6));
    });
    if (fin && k) bar(b, f, a - .17, a + .17, Math.max(from, G + .3), lo, 0, fin, pier);
  }
  if (from < G) bar(b, f, 0, l, 0, G + .45, 0, .07, stone);
}
// Full-height glazing whose head follows a roof line.
function sail(p, q, { y0, top, cols, rows, lit = .3, d = 0, depth = .2 }) {
  const [l, f, at] = run(p, q), w = l / cols, Y = (u, r) => y0 + (top(...at(u)) - y0) * r;
  for (let i = 0; i < cols; i++) { const a = i * w, c = a + w;
    for (let j = 0; j < rows; j++) { const on = b.rng() < lit * (1.3 - j / rows), r = j / rows, s = (j + 1) / rows;
      addQuad(b, f(a, Y(a, r), d), f(c, Y(c, r), d), f(c, Y(c, s), d), f(a, Y(a, s), d), on ? shade(HUE.glassPale, .62 + b.rng() * .25) : jitter(b, glass, .09), on ? GLOW : 0);
      if (j) addQuad(b, f(a, Y(a, r) - .05, d + .07), f(c, Y(c, r) - .05, d + .07), f(c, Y(c, r) + .05, d + .07), f(a, Y(a, r) + .05, d + .07), frame); }
    if (i) { const t = i % 4 ? .035 : .11; bar(b, f, a - t, a + t, y0, Y(a, 1), d, d + (i % 4 ? .1 : depth + .15), i % 4 ? frame : white); } }
}
// Entrance doors, two glass leaves in a steel frame.
function doors(f, u, y = G + .08, d = .12) {
  bar(b, f, u - 1.3, u + 1.3, y, y + 2.75, d - .12, d + .14, frame); for (const s of BOTH) { panel(b, f, u + (s < 0 ? -1.17 : .03), u + (s < 0 ? -.03 : 1.17), y + .06, y + 2.35, d + .15, 0x8fa3a8, GLOW); bar(b, f, u + s * .2 - .03, u + s * .2 + .03, y + .8, y + 1.5, d + .15, d + .2, 0xb6b9b7); }
  panel(b, f, u - 1.17, u + 1.17, y + 1.12, y + 1.2, d + .156, 0xb9bcba);
}
const post = (x, z, y0, y1, r, hex, sides = 10) => { addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r, sides, hex, capTop: false }); };
const lamp = (x, z) => { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 8, hex: frame }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, z - .15, z + .15, frame, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, z - .1, z + .1, 0xffe9c6, GLOW, { bottom: true }); };
let seed = 11;
const planter = (x, z, w = 2, d = .8, y = G) => { addBox(b, x - w, x + w, y, y + .5, z - d, z + d, 0x8a867c); addBox(b, x - w + .14, x + w - .14, y + .5, y + .54, z - d + .14, z + d - .14, 0x4b4233); const n = Math.round(w * 2.6); for (let k = 0; k < n; k++) addBox(b, x - w + .16 + k * (2 * w - .32) / n, x - w + .16 + (k + 1) * (2 * w - .32) / n, y + .5, y + .92 + b.rng() * .12, z - d + .18, z + d - .18, jitter(b, 0x4c5a3e, .16)); for (const s of BOTH) addBlob(b, { x: x + s * (w - .5), y: y + 1.05, z, rx: .46, ry: .42, rz: .46, sub: y > G ? 0 : 1, midHex: 0x5a6644, jit: .3, seed: seed += 7 }); };
const plant = (x, z, y, w = 1.4, d = 1, h = 1.5) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (let v = y + .3; v < y + h - .15; v += .28) addBox(b, x - w - .03, x + w + .03, v, v + .1, z - d - .03, z + d + .03, 0x7e8585, 0, { top: false }); };

// Hall roof: one metal shell that climbs from the prow to the stair tower and
// lifts along the forecourt.
const lerp = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, c] = [P[i - 1], P[i]]; return a[1] + (c[1] - a[1]) * Math.max(0, (x - a[0]) / (c[0] - a[0])); } return P.at(-1)[1]; };
const FRONT = [[-84.2, 21], [-74, 21.4], [-57, 34.8], [-6.4, 34.1], [25.7, 45.4], [29, 45.4]], REAR = [[-84.2, 20.9], [-65.1, 2.2], [29, 2]];
const zf = x => lerp(FRONT, x), zb = x => lerp(REAR, x), XR = 26.4;
const Y = (x, z) => { const s = (x + 84.2) / 112, v = Math.min(1.1, Math.max(0, (z - zb(x)) / Math.max(.5, zf(x) - zb(x)))); return G + 9.6 + 10 * Math.sin(Math.PI * Math.min(1, s * .62)) + Math.min(1, (zf(x) - zb(x)) / 26) * (v ** 5 - 3.6 * (1 - v) ** 1.7); };
{ const nx = 36, nz = 5, over = x => 2.6 * Math.min(1, (x + 84.6) / 16), X = i => -84.9 + (XR + 84.9) * i / nx;
  const P = (i, j, up = 0) => { const x = X(i), t = j / nz, e = Math.max(-84.2, x), z0 = zb(e) - .9, z1 = zf(e) + over(x); return [x, Y(e, z0 + (z1 - z0) * t) + up, z0 + (z1 - z0) * t]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    addQuad(b, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), shade(0x8b969b, i % 2 ? .93 : 1.05));
    if (j > nz - 2) addQuad(b, P(i, j, -.7), P(i + 1, j, -.7), P(i + 1, j + 1, -.7), P(i, j + 1, -.7), 0xb3b5b0); }
  for (let i = 0; i < nx; i++) { addQuad(b, P(i, nz, -.7), P(i + 1, nz, -.7), P(i + 1, nz, .12), P(i, nz, .12), white); addQuad(b, P(i, nz, .12), P(i + 1, nz, .12), P(i + 1, nz - .06, .12), P(i, nz - .06, .12), white); addQuad(b, P(i + 1, 0, -.7), P(i, 0, -.7), P(i, 0), P(i + 1, 0), white);
    const m = P(i, nz, -.24), n = P(i + 1, nz, -.24); addQuad(b, [m[0], m[1], m[2] + .02], [n[0], n[1], n[2] + .02], [n[0], n[1] + .12, n[2] + .02], [m[0], m[1] + .12, m[2] + .02], blue); }
  for (let j = 0; j < nz; j++) { addQuad(b, P(0, j, -.7), P(0, j + 1, -.7), P(0, j + 1, .05), P(0, j, .05), white); { const p = P(nx, j), q = P(nx, j + 1); addQuad(b, [q[0], G + 13, q[2]], [p[0], G + 13, p[2]], p, q, white); } }
}
const under = (x, z) => Y(Math.max(-84.2, x), z) - .62;
// Forecourt front: shop-height glazing, a white band, then glass up to the roof.
const A = [-57, 34.8], B = [-6.4, 34.1], C = [25.7, 45.4], D = [-74, 21.4], E = [-84.2, 21], C2 = [18.75, 42.95], F1 = G + 4.1, F2 = G + 5.2;
for (const [p, q, cols] of [[A, B, 24], [B, C2, 12]]) {
  const [l, f] = run(p, q); sail(p, q, { y0: F2, top: under, cols, rows: 5, lit: .2 });
  curtainWall(b, f, 0, l, G + .1, F1, { cols, rows: 1, glass, frame, lit: .45, bar: .06, depth: .12 }); panel(b, f, 0, l, G + 2.85, G + 2.95, .1, frame);
  bar(b, f, -.1, l + .1, F1, F2, -.05, .42, white); panel(b, f, 0, l, F1 + .16, F1 + .24, .43, blue); bar(b, f, 0, l, 0, G + .12, -.05, .2, stone);
  for (let u = 0; u <= l + .1; u += l / (cols / 4)) bar(b, f, u - .22, u + .22, G + .1, F1, 0, .5, pale);
}
facade(D, A, { top: under, levels: [[G + 1, G + 3.4], [G + 5.4, G + 7.8]], bay: 5.4, lit: .3 });
facade(E, D, { top: under, levels: [[G + 1, G + 3.4], [G + 5.4, G + 7.8]], bay: 5, lit: .3 });
{ const [, f] = run(A, B); for (const u of [12.65, 21.1, 29.5, 37.95]) doors(f, u);
  // Entrance portal in blue-grey panels carries the name.
  bar(b, f, 11.3, 39.3, G + 6.5, G + 9, 0, .62, blue); bar(b, f, 11.1, 39.5, G + 9, G + 9.16, 0, .72, white); bar(b, f, 11.1, 39.5, G + 6.36, G + 6.5, 0, .72, white);
  signText(b, f, '목포연안여객선터미널', 25.3, G + 6.97, 1.6, { d: .65, bucket: GLOW, gap: .36, w: .12 });
  const [, g] = run(B, C); doors(g, 11.1); doors(g, 20); }
// Drop-off canopy on slanted masts.
for (let i = 0; i < 14; i++) { const x = -55 + i * 3.4, c = x + 3.4, y = G + 4.35;
  addQuad(b, [x, y + .75, 41.6], [c, y + .75, 41.6], [c, y, 35.2], [x, y, 35.2], i % 2 ? 0x8ea3aa : 0x9aadb3); addQuad(b, [x, y - .08, 35.2], [c, y - .08, 35.2], [c, y + .67, 41.6], [x, y + .67, 41.6], 0xa7aca9);
  if (i % 2) addBox(b, x + 1.2, x + 2.2, y + .2, y + .26, 38, 38.2, 0xffe9c6, GLOW, { bottom: true });
  if (!(i % 2)) { addStrut(b, [x, y + .02, 35], [x, y + .78, 41.6], .11, white); addPolyFrustum(b, { cx: x, cz: 40, y0: 0, y1: y + .56, r0: .17, r1: .13, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: 40, y0: G, y1: G + .4, r0: .26, r1: .26, sides: 10, hex: stone }); addStrut(b, [x, y - 1.1, 40], [x, y + .3, 37.2], .06, white); } }
addBox(b, -55.1, -7.3, G + 4.92, G + 5.16, 41.55, 41.72, white, 0, { bottom: true });

// Stair and lift tower between the hall and the wing.
const TT = G + 21.8;
for (const s of [run([18.6, 46.4], [26.6, 46.4]), run([26.6, 46.4], [26.6, 38]), run([26.6, 38], [18.6, 38]), run([18.6, 38], [18.6, 46.4])]) { const [l, f] = s; panel(b, f, 0, l, 0, TT, 0, clay);
  for (let y = G + .9; y < TT - .5; y += .9) panel(b, f, 0, l, y, y + .03, .008, shade(clay, .62)); for (let u = 1.6; u < l; u += 1.6) panel(b, f, u - .012, u + .012, G, TT, .01, shade(clay, .68)); bar(b, f, -.1, l + .1, TT - .35, TT + .2, -.3, .14, white); }
cap([[18.6, 46.4], [26.6, 46.4], [26.6, 38], [18.6, 38]], TT, 0x7c7d79);
{ const [, f] = run([18.6, 46.4], [26.6, 46.4]); curtainWall(b, f, 2.7, 5.3, G + 4, TT - 1.2, { cols: 2, rows: 12, glass, frame, lit: .5, d: .02, bar: .07, depth: .12 }); bar(b, f, 2.4, 2.7, G + 3.8, TT - 1, 0, .3, white); bar(b, f, 5.3, 5.6, G + 3.8, TT - 1, 0, .3, white); doors(f, 4, G + .08, .1); bar(b, f, 2, 6, G + 3.1, G + 3.35, 0, 1.5, white); }

// Wing along the side street: three storeys under the roof garden.
const W3 = G + 13.3, S = [[26.4, 45.4], [28, 79], [101.8, 6.2], [102.6, 2.2], [26.4, 2]], lv = [[G + .9, G + 3.5], [G + 5.5, G + 7.9], [G + 9.8, G + 12.1]];
facade(S[0], S[1], { top: W3, levels: lv, bay: 5.6, lit: .25 }); facade(S[1], S[2], { top: W3, levels: lv, bay: 6.1, lit: .2 }); facade(S[2], S[3], { top: W3, levels: lv, bay: 4.1, panes: 2 });
for (const i of [0, 1, 2]) parapet(S[i], S[i + 1], W3 - .5, W3 + .95, white);
for (const i of [0, 1]) { const [l, f] = run(S[i], S[i + 1]); for (const y of [G + 4.35, G + 8.8]) { bar(b, f, 0, l, y, y + .35, 0, .36, pale); } panel(b, f, 0, l, W3 + .3, W3 + .42, .13, blue); }
{ const [l, f] = run(S[1], S[2]); for (const u of [15.3, 52, 88.7]) { bar(b, f, u - 2, u + 2, G + .3, G + 3.4, 0, .1, pale); doors(f, u, G + .08, .22); bar(b, f, u - 2.2, u + 2.2, G + 3.35, G + 3.6, 0, 1.6, white); } }
cap(S, W3, 0x7d7b74); paving(b, 32, 58, 8, 34, W3 + .05, { size: 2.6, hex: 0x8f7a62, bed: false });
for (const [x, z] of [[34, 12], [34, 22], [34, 31], [56, 12], [56, 22], [45, 9.6]]) planter(x, z, x === 45 ? 3 : 1.4, x === 45 ? .8 : 1.6, W3 + .05);
for (const x of [41, 45, 49]) for (const z of [17, 25]) addBox(b, x - .1, x + .1, W3, W3 + 2.8, z - .1, z + .1, 0x74563e);
for (const z of [17, 25]) addBox(b, 40, 50, W3 + 2.8, W3 + 3, z - .08, z + .08, 0x74563e, 0, { bottom: true }); for (let x = 40.2; x < 50; x += .8) addBox(b, x - .05, x + .05, W3 + 3, W3 + 3.16, 16, 26, 0x86664a, 0, { bottom: true });
for (const [x, z] of [[68, 12], [74, 12], [80, 12], [36, 50], [36, 56], [36, 62]]) plant(x, z, W3);
addBox(b, 62, 67, W3, W3 + 3, 20, 26, clay); addBox(b, 61.8, 67.2, W3 + 3, W3 + 3.2, 19.8, 26.2, white);

// Quay side: gates, upper gallery and a long boarding shelter on a terrace.
facade([26.4, 2], [-65.1, 2.2], { top: under, levels: [[G + 1.1, G + 3.4], [G + 5.4, G + 7.9], [G + 9.8, G + 12.1]], bay: 6.1, lit: .3 }); facade([-65.1, 2.2], E, { top: under, levels: [[G + 1, G + 3.4], [G + 4.7, G + 6.6]], bay: 6.6 });
facade(S[3], S[4], { top: W3, levels: lv, bay: 6.3, lit: .2 }); parapet(S[3], S[4], W3 - .5, W3 + .95, white);
{ const R = [[-34.6, 2], [-34.6, -9.8], [-42.1, -9.6], [-42.1, 2]]; for (let i = 0; i < 3; i++) { facade(R[i], R[i + 1], { top: G + 9, levels: [[G + 1, G + 3.3], [G + 5.4, G + 7.7]], bay: 4, panes: 2, lit: .3 }); parapet(R[i], R[i + 1], G + 8.6, G + 9.6, white); } cap(R, G + 9, 0x7d7b74); }
{ const [l, f] = run([102.6, 2.2], [-65.1, 2.2]), at = x => 102.6 - x;
  for (const x of [84, 58, 32, 6, -18]) { doors(f, at(x), G + .08, .2); }
  bar(b, f, at(12), at(0), G + 4.15, G + 5.15, 0, .5, blue); signText(b, f, '타는 곳', at(6), G + 4.35, .6, { d: .53, bucket: GLOW, gap: .3 });
  for (let i = 0; i < 19; i++) { const x = 92 - i * 6, c = x - 6; for (const [z0, z1, y0, y1] of [[2.1, -.6, 3.4, 3.95], [-.6, -3.4, 3.95, 3.7]]) { addQuad(b, [x, G + y1, z1], [c, G + y1, z1], [c, G + y0, z0], [x, G + y0, z0], i % 2 ? 0x82959d : 0x8ea1a8); addQuad(b, [x, G + y0 - .1, z0], [c, G + y0 - .1, z0], [c, G + y1 - .1, z1], [x, G + y1 - .1, z1], 0xa3a8a5); }
    addBox(b, x - .09, x + .09, 0, G + 3.75, -2.6, -2.42, white, 0, { top: false }); addStrut(b, [x, G + 3.4, 2], [x, G + 3.86, -.6], .07, white); addStrut(b, [x, G + 3.86, -.6], [x, G + 3.6, -3.4], .07, white); }
  addBox(b, -22, 92, G + 3.55, G + 3.75, -3.5, -3.38, white, 0, { bottom: true }); }
slab([[-64, 2.3], [102.6, 2.3], [102.6, -5], [-34.4, -5], [-34.4, 2.2], [-64, 2.2]], 0, G + .06, 0x8b8880); addBox(b, -64, -42.2, 0, G + .06, -5, 2.2, 0x8b8880);
handrail(b, [[102.4, G + .06, -4.8], [71, G + .06, -4.8]], { step: 3 }); handrail(b, [[66, G + .06, -4.8], [11, G + .06, -4.8]], { step: 3 }); handrail(b, [[6, G + .06, -4.8], [-34, G + .06, -4.8]], { step: 3 });
for (const x of [68.5, 8.5]) steps(b, { u: x, w: 4.4, edge: -5, y0: G - 2.5, y1: G + .06, n: 13, cheek: false, dir: 'z-', hex: 0x8b8880, base: -1.4 });
// Forecourt strip.
slab([[-58, 34.4], [26, 45], [27, 48], [2, 48], [-58, 48]], 0, G + .06, 0x827f77); paving(b, -57.8, 2, 35, 47.8, G + .08, { size: 3, hex: 0x96928a, bed: false });
addBox(b, -56, 1, G + .07, G + .1, 42.6, 43, 0xa88b45);
for (const x of [-51, -39, -13, -4]) planter(x, 45.4, 2.4); for (const x of [-56, -45, -7, 1]) lamp(x, 47);
for (let i = 0; i < 14; i++) post(-34 + i * 1.4, 47.4, G, G + .85, .08, 0x8f9596, 8);
await finishModel(b, id, { quantum: .004, fine: 1, skirt: { boxes: [[-64, 102.6, -5, 2.4]], depth: 1.6, hex: 0x77746d } });
