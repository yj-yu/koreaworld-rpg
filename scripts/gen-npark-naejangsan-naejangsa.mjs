// Naejangsan visitor center (opened July 1998, 751.06 m2, one storey over a
// basement) at 35.48793 N, 126.90746 E. From the air it is one leaf shaped roof
// in the wood: a point at the uphill end, a bowed side along the park road and a
// round lobe at the other corner, dark, with a broad pale rim and a field of
// solar panels along the rear side. Walls, glazing, porch, signs and all heights
// are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, hexToLinear, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1998, [.62, .47, .28]), id = 'npark-naejangsan-naejangsa', F = 2.3, L = 1.2;   // y = 0 is 1.2 m below the pivot
const wall = 0xa99f8c, granite = 0x8f8a80, brown = 0x6a4a3b, dark = 0x40312a, slate = 0x53544d, glass = 0x4a5b5e, frame = 0x4a3c34, rimHex = 0xb9b09a, shingle = slate;
const DEM = `.4 .3 0 0 .2 .8 1.2 1.5 2 2.5 2.9 3.4 .4 .3 0 -.3 -.2 .3 .6 1 1.7 2.2 2.8 3.4 .4 .2 -.1 -.4 -.3 -.1 .3 .8 1.4 2 2.6 3.3 .3 .1 -.2 -.4 -.4 -.2 .3 .8 1.4 2 2.7 3.3 .3 0 -.2 -.4 -.3 0 .4 1 1.7 2.3 3 3.6
.4 .3 0 0 0 .3 .9 1.4 2.1 2.8 3.5 4.1 .8 .7 .6 .5 .6 1 1.5 2.2 2.8 3.5 4.2 4.8 1.3 1.3 1.2 1.1 1.3 1.8 2.4 3.2 3.8 4.4 5.1 5.7 2.1 2 1.9 1.9 2 2.6 3.4 4.3 5.1 5.8 6.4 6.9 3 3 2.9 3 3.2 3.8 4.7 5.6 6.4 7.3 7.9 8.4`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(10.99, (x + 30) / 6)), q = Math.max(0, Math.min(8.99, (z + 24) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, a = (m, n) => DEM[n * 12 + m]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v + L; };
// Polygons run left to right along the front, then round: frames point outwards.
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const turn = (a, p, c) => (p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0]);
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
// Any flat or sloping roof over a polygon, y a number or y(x, z).
function lid(P, y, hex) {
  const Y = typeof y === 'function' ? y : () => y, v = [...P];
  while (v.length > 2) {
    let k = v.findIndex((p, i) => { const a = v[(i + v.length - 1) % v.length], c = v[(i + 1) % v.length]; return turn(a, p, c) < -1e-6 && !v.some(q => q !== a && q !== p && q !== c && turn(a, p, q) < 0 && turn(p, c, q) < 0 && turn(c, a, q) < 0); }); if (k < 0) k = 0;
    const [a, p, c] = [v[(k + v.length - 1) % v.length], v[k], v[(k + 1) % v.length]]; addTri(b, [a[0], Y(...a), a[1]], [p[0], Y(...p), p[1]], [c[0], Y(...c), c[1]], hex); v.splice(k, 1);
  }
}
const inset = (P, w) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, -(e[0] - s[0]) / l]; }, u = n(a, p), v = n(p, c), k = w / Math.max(.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
// Roof edge: coping on the wall line and the inner face down to the roof.
function rim(P, y0, y1, w, hex, open = []) { const Q = inset(P, w); P.forEach((p, i) => { if (open.includes(i)) return; const j = (i + 1) % P.length, q = P[j], r = Q[j], s = Q[i]; addQuad(b, [p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], hex); addQuad(b, [r[0], y0, r[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], shade(hex, .8)); }); }
function patches(P, y, s, hex, a = .1) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let x = Math.min(...X); x < Math.max(...X); x += s) for (let z = Math.min(...Z); z < Math.max(...Z); z += s) if ([[0, 0], [s, 0], [0, s], [s, s]].every(c => inside(P, x + c[0], z + c[1]))) addQuad(b, [x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z], jitter(b, hex, a)); }
const put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex);


// Roof outline, front left to right, then round the point and the lobe.
const P = [[-21.1, 8.6], [-15.8, 10.1], [-7.7, 10.6], [-.5, 10.4], [6.7, 9.4], [12.5, 8.3], [17.8, 7], [21, 3.4], [22.5, -.6], [21.6, -2.6], [14.2, -5.5], [7.2, -7.9], [.8, -9.2], [-1.9, -8], [-5.2, -8.4], [-7.6, -10], [-10.2, -11.8], [-13, -12.4], [-15.7, -11], [-17.4, -8.4], [-17.6, -5.2], [-16.6, -2.6], [-14.9, -1], [-17.2, 3]];
const A = [21, 3.4], B = [-14.9, -1], ax = [(A[0] - B[0]) / 36.17, (A[1] - B[1]) / 36.17], off = (x, z) => Math.abs((x - B[0]) * ax[1] - (z - B[1]) * ax[0]);   // shallow fold from the point to the notch
const Y = (x, z) => 8.35 - .135 * off(x, z), N = P.length;
const front = [...P.slice(0, 8), P[22], P[23]], rear = [...P.slice(7, 23)];
for (const [Q, s] of [[front, 0], [rear, 1]]) lid(Q, Y, shade(slate, .92 + s * .05));
// Sheet lines run down each half; the solar field lies on the rear half.
const onRoof = (Q, u0, u1, v0, v1, up, hex) => { const at = (u, v) => { const x = B[0] + ax[0] * u - ax[1] * v, z = B[1] + ax[1] * u + ax[0] * v; return [x, Y(x, z) + up, z]; }, c = [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)]; if (Q && !c.every(p => inside(Q, p[0], p[2]))) return; addQuad(b, ...c, hex); };
for (let u = -4; u < 40; u += 2.2) for (let k = 0; k < 6; k++) { onRoof(inset(P, .5), u + .05, u + 2.15, .1 + k * 2, 2.1 + k * 2, .03, jitter(b, slate, .1)); onRoof(inset(P, .5), u + .05, u + 2.15, -2.1 - k * 2, -.1 - k * 2, .03, jitter(b, slate, .1)); }
for (let i = 0; i < 13; i++) for (let j = 0; j < 3; j++) { const u = 7.6 + i * 1.95, v = -2.5 - j * 1.72; onRoof(null, u, u + 1.88, v - 1.62, v, .16, jitter(b, 0x3b3644, .1)); }
{ const c = [[7.5, -7.65], [32.9, -7.65], [32.9, -2.4], [7.5, -2.4]].map(([u, v]) => { const x = B[0] + ax[0] * u - ax[1] * v, z = B[1] + ax[1] * u + ax[0] * v; return [x, Y(x, z), z]; }); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; put(-1, 0x8d9293, p, q, [q[0], q[1] + .15, q[2]], [p[0], p[1] + .15, p[2]]); put(1, 0x8d9293, p, q, [q[0], q[1] + .15, q[2]], [p[0], p[1] + .15, p[2]]); } }
// Pale rim: upstand, broad coping and a boarded soffit back to the wall.
const Q = inset(P, .75), W = inset(P, 1.35);
for (let i = 0; i < N; i++) { const j = (i + 1) % N, v = (p, h, y = Y(...p)) => [p[0], y + h, p[1]], p = P[i], q = P[j], r = Q[j], s = Q[i];
  addQuad(b, v(p, -.42), v(q, -.42), v(q, .3), v(p, .3), rimHex); addQuad(b, v(p, .3), v(q, .3), v(r, .3, Y(...q)), v(s, .3, Y(...p)), jitter(b, rimHex, .03)); addQuad(b, v(r, -.05), v(s, -.05), v(s, .3, Y(...p)), v(r, .3, Y(...q)), shade(rimHex, .8));
  addQuad(b, v(W[i], -.42, Y(...p)), v(W[j], -.42, Y(...q)), v(q, -.42), v(p, -.42), shade(brown, 1.1)); }

function plinth(f, l, y1) { panel(b, f, 0, l, 0, y1, .02, shade(granite, .6)); const n = Math.max(1, Math.round((y1 - .2) / .62)), h = (y1 - .2) / n, m = Math.max(1, Math.round(l / 1.6)), w = l / m; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) panel(b, f, i * w + .02, (i + 1) * w - .02, .2 + j * h + .02, .2 + (j + 1) * h - .02, .1, jitter(b, granite, .12)); addQuad(b, f(0, y1, .16), f(l, y1, .16), f(l, y1, 0), f(0, y1, 0), granite); panel(b, f, 0, l, y1 - .1, y1, .16, granite); }
for (let i = 0; i < N; i++) { const j = (i + 1) % N, [l, f] = run(W[i], W[j]), ya = Y(...P[i]) - .4, yb = Y(...P[j]) - .4, H = Math.min(ya, yb), porch = i === 1, lobe = i >= 14 && i <= 20, m = Math.max(1, Math.round(l / (lobe ? 3 : 2.7))), w = l / m;
  plinth(f, l, F + (i < 7 || lobe ? .25 : .9)); const s = F + (i < 7 || lobe ? .25 : .9);
  addQuad(b, f(0, s), f(l, s), f(l, yb), f(0, ya), wall);
  if (porch) continue;
  for (let k = 0; k < m; k++) { const a = k * w, e = a + w;
    if (i < 7 || lobe || i > 20) { curtainWall(b, f, a + .22, e - .22, s, H - .25, { cols: 2, rows: lobe ? 1 : 2, glass, frame, lit: .4, d: .05, bar: .07, depth: .08 }); }
    else if ((i + k) % 3) { curtainWall(b, f, a + .5, e - .5, s + .75, H - .5, { cols: 2, rows: 1, glass, frame, lit: .3, d: .05, bar: .07, depth: .07 }); bar(b, f, a + .35, e - .35, s + .6, s + .75, 0, .2, granite); }
    else { bar(b, f, (a + e) / 2 - .55, (a + e) / 2 + .55, s, s + 2.2, 0, .1, frame); panel(b, f, (a + e) / 2 - .45, (a + e) / 2 + .45, s + .1, s + 2.1, .11, brown); }
    bar(b, f, a - .17, a + .17, s, H + .05, 0, .3, jitter(b, i < 7 ? brown : granite, .08)); } }

// Porch in the bowed front: a flat pale canopy on four timber posts.
{ const cx = -8.9 - 2.6, z0 = 8.9, z1 = 13.6, w = 4.6, f = (u, y, d = 0) => [cx + u, y, z0 + d], g = (u, y, d = 0) => [cx + u, y, z1 + d], c0 = F + 3.35;
  addBox(b, cx - w - .4, cx + w + .4, 0, F, z0, z1 + .6, 0x857f75); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const s = (2 * w + .8) / 8, a = cx - w - .4 + i * s; addQuad(b, [a + .02, F + .01, z0 + (j + 1) * 1.32], [a + s - .02, F + .01, z0 + (j + 1) * 1.32], [a + s - .02, F + .01, z0 + j * 1.32 + .03], [a + .02, F + .01, z0 + j * 1.32 + .03], jitter(b, 0xa09a8e, .08)); }
  steps(b, { u: cx, w: 2 * w + .4, edge: z1 + .6, y0: 1.7, y1: F, n: 3, tread: .36, base: .4, cheek: false, hex: granite });
  curtainWall(b, f, -3.9, 3.9, F, F + 3.2, { cols: 6, rows: 1, glass, frame, lit: .8, d: .3, bar: .08, depth: .1 });
  for (const s of BOTH) { bar(b, f, s * .72 - .66, s * .72 + .66, F + .04, F + 2.45, .3, .44, frame); panel(b, f, s * .72 - .55, s * .72 + .55, F + .16, F + 2.33, .45, 0x8b8f80, GLOW); bar(b, f, s * .16 - .03, s * .16 + .03, F + .8, F + 1.6, .45, .52, 0xa9a596); }
  addBox(b, cx - w - .3, cx + w + .3, c0, c0 + .42, z0 + .2, z1 + .2, rimHex, 0, { bottom: true }); addQuad(b, [cx - w, c0 - .01, z0 + .3], [cx + w, c0 - .01, z0 + .3], [cx + w, c0 - .01, z1], [cx - w, c0 - .01, z1], shade(brown, 1.2));
  for (const u of [-4.2, -1.9, 1.9, 4.2]) { addBox(b, cx + u - .24, cx + u + .24, F, F + .5, z1 - .54, z1 - .06, granite); addBox(b, cx + u - .14, cx + u + .14, F + .5, c0, z1 - .44, z1 - .16, brown); }
  bar(b, g, -4.1, 4.1, c0 + .42, c0 + 1.42, -.2, -.02, 0x3a2c25); bar(b, (u, y, d) => g(-u, y, -.2 - d), -4.1, 4.1, c0 + .42, c0 + 1.42, 0, .02, dark); signText(b, g, '내장산탐방안내소', 0, c0 + .58, .74, { d: .01, bucket: GLOW, hex: 0xe6d9ba, w: .1, gap: .22 });
  for (const s of BOTH) handrail(b, [[cx + s * (w + .2), F, z0 + .3], [cx + s * (w + .2), F, z1 + .5]], { hex: 0x7f7a70, step: 1.6, rails: 3 }); }

// Name stone, park map and winter shrubs along the front.
{ const x = 3, z = 15.5, y = ground(x, z), f = (u, v, d) => [x + u, v, z + .3 + d]; addBox(b, x - 2.6, x + 2.6, y - .8, y + .3, z - .6, z + .6, 0x77736a);
  const q = [[-2.3, .3], [-2.4, 1.2], [-1.7, 1.75], [.4, 1.95], [2, 1.6], [2.35, .9], [2.2, .3]]; for (const s of BOTH) for (let i = 1; i < 6; i++) { const v = [q[0], q[i], q[i + 1]].map(a => [x + a[0], y + a[1], z + s * .3]); addTri(b, ...(s < 0 ? v : v.reverse()), 0x969084); }
  for (let i = 0; i < 6; i++) { const [p, r] = [q[i], q[i + 1]]; addQuad(b, [x + p[0], y + p[1], z - .3], [x + r[0], y + r[1], z - .3], [x + r[0], y + r[1], z + .3], [x + p[0], y + p[1], z + .3], jitter(b, granite, .12)); }
  signText(b, f, '내장산국립공원', 0, y + .75, .52, { d: .02, hex: 0x3b3731, w: .07, gap: .14 }); }
{ const x = -19.2, z = 13.6, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) addBox(b, x + s * 1.7 - .1, x + s * 1.7 + .1, y - .5, y + 2.5, z - .1, z + .1, brown);
  bar(b, f, -1.6, 1.6, y + .8, y + 2.3, -.05, .06, brown); panel(b, (u, v, d) => f(-u, v, -.06 - d), -1.6, 1.6, y + .8, y + 2.3, 0, brown); panel(b, f, -1.48, 1.48, y + .9, y + 1.95, .07, 0x99a086); for (const [a, c, h] of [[-1.3, .2, .7], [-.5, .9, .5], [.2, 1.4, .8]]) addTri(b, f(a, y + .95, .08), f(c, y + .95, .08), f((a + c) / 2, y + .95 + h, .08), jitter(b, 0x6d7a5c, .15)); signText(b, f, '탐방 안내도', 0, y + 2.02, .2, { d: .075, hex: 0xe0d8c4, w: .034 });
  for (const s of BOTH) { const v = [[x - 2, y + 2.45, z + s * .5], [x + 2, y + 2.45, z + s * .5], [x + 2, y + 2.8, z], [x - 2, y + 2.8, z]]; put(s, shingle, ...v); put(-s, dark, ...v); } }
for (let i = 0; i < 13; i++) { const x = i < 9 ? -2.5 + i * 2.3 : -20.6 + (i - 9) * 1.1, z = 11.7 - Math.max(0, i < 9 ? i - 2 : 0) * .32 + b.rng() * .5, y = ground(x, z), r = .6 + b.rng() * .3, c = hexToLinear(jitter2()); addPolyFrustum(b, { cx: x, cz: z, y0: y - .4, y1: y + .3, r0: r * .92, r1: r, sides: 7, hex: c, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .3, y1: y + .62, r0: r, r1: r * .72, sides: 7, hex: shade(c, 1.15), capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .62, y1: y + .78, r0: r * .72, r1: r * .25, sides: 7, hex: shade(c, 1.3) }); }
function jitter2() { return [0x4f4a35, 0x5a4a38, 0x474732][b.rng() * 3 | 0]; }
await finishModel(b, id, {});
