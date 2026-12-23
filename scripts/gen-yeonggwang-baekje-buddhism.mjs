// Birthplace of Baekje Buddhism, Beopseongpo: the stair of 108 steps, the stone
// pavilion Buyongnu half way up with 23 relief panels, and the four-faced Buddha
// tower, 23.7 m. Pavilion and hall stand on mapped outlines (21 x 7 m and
// 22.5 x 6 m); the figures, niches, domes, roof and reliefs are free estimates.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(384), id = 'yeonggwang-baekje-buddhism';
const stone = 0xb9ad98, pale = 0xc8bda9, brick = 0x9a7f68, gran = 0xa39c90, dark = 0x5d564c, tan = 0xab967a;
const F = 12, T = 25.4, W0 = 2;                                   // pavilion floor, statue terrace, foot of the stair
const mix = (a, c, t) => a + (c - a) * t, sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

// Smooth body of rings: rows are [y, rx, rz, cz], fold adds hanging cloth.
function body(at, rows, sides, hex, fold = 0) {
  const pos = [], col = [], idx = [], nor = [], c = shade(hex, 1);
  rows.forEach(([y, rx, rz, cz = 0], k) => { for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, r = 1 + fold * Math.sin(a * 6 + k * .5) * sm(k / 2); pos.push(at(Math.cos(a) * rx * r, y, Math.sin(a) * rz * r + cz)); nor.push([0, 0, 0]); const s = .94 + .14 * Math.sin(a * 6 + k * .5) * (fold ? 1 : 0); col.push(c.map(v => v * s)); } });
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, p = k * sides + i, q = k * sides + j, s = q + sides, w = p + sides; idx.push(p, w, s, p, s, q); }
  for (let i = 0; i < idx.length; i += 3) { const [p, q, s] = [0, 1, 2].map(m => pos[idx[i + m]]), u = q.map((v, m) => v - p[m]), v = s.map((e, m) => e - p[m]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let m = 0; m < 3; m++) n.forEach((e, d) => { nor[idx[i + m]][d] += e; }); }
  b.pushIndexedMesh(0, pos, nor, col, idx);
}
// Pointed Gandharan arch: points from the left springing over the tip to the right.
const arch = (w, y, h, n = 5) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([-w * Math.cos(t * Math.PI / 2) ** .8, y + h * (.8 * Math.sin(t * Math.PI / 2) + .2 * t ** 4)]); } return [...P, ...P.slice(0, -1).reverse().map(([u, v]) => [-u, v])]; };
// Wall u0..u1, y0..y1 with one arched opening, a recessed back and a raised rim.
function niche(f, u0, u1, y0, y1, w, ys, h, deep, { hex = stone, back = dark, rim = pale, cu = 0, n = 5, rw = .22 } = {}) {
  const A = arch(w, ys, h, n), g = (u, y, d = 0) => f(cu + u, y, d); u0 -= cu; u1 -= cu;
  panel(b, g, u0, -w, y0, y1, 0, hex); panel(b, g, w, u1, y0, y1, 0, hex);
  for (let i = 0; i + 1 < A.length; i++) {
    const [p, q] = [A[i], A[i + 1]]; if (q[0] - p[0] > .001) addQuad(b, g(p[0], p[1]), g(q[0], q[1]), g(q[0], y1), g(p[0], y1), hex);
    addQuad(b, g(p[0], p[1], 0), g(p[0], p[1], -deep), g(q[0], q[1], -deep), g(q[0], q[1], 0), shade(hex, .75));
    const o = ([u, v]) => [u * (1 + rw / w), v + rw * .9 * Math.max(0, (v - ys) / h)], [r, s] = [o(p), o(q)];
    addQuad(b, g(p[0], p[1], .1), g(q[0], q[1], .1), g(s[0], s[1], .1), g(r[0], r[1], .1), rim); addQuad(b, g(r[0], r[1], .1), g(s[0], s[1], .1), g(s[0], s[1], 0), g(r[0], r[1], 0), rim);
  }
  if (back !== null) { panel(b, g, -w, w, y0, ys, -deep, back); for (let i = 0; i + 1 < A.length; i++) if (A[i + 1][0] - A[i][0] > .001) addQuad(b, g(A[i][0], ys, -deep), g(A[i + 1][0], ys, -deep), g(A[i + 1][0], A[i + 1][1], -deep), g(A[i][0], A[i][1], -deep), back); }
  for (const s of BOTH) { addQuad(b, ...(s < 0 ? [g(-w, y0, 0), g(-w, y0, -deep), g(-w, ys, -deep), g(-w, ys, 0)] : [g(w, y0, -deep), g(w, y0, 0), g(w, ys, 0), g(w, ys, -deep)]), shade(hex, .78)); panel(b, g, s < 0 ? -w - rw : w, s < 0 ? -w : w + rw, y0, ys, .1, rim); }
}
const dome = (cx, cz, y, r, h, hex, sides = 16) => { const R = []; for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI / 2; R.push([y + Math.sin(t) * h, Math.max(.05, Math.cos(t) * r), Math.max(.05, Math.cos(t) * r)]); } body((u, v, w) => [cx + u, v, cz + w], R, sides, hex); };
const cornice = (cx, cz, r, y, hex = pale) => { addBox(b, cx - r, cx + r, y, y + .28, cz - r, cz + r, hex, 0, { bottom: true }); addBox(b, cx - r - .3, cx + r + .3, y + .28, y + .62, cz - r - .3, cz + r + .3, shade(hex, 1.05), 0, { bottom: true }); };

// ---- 108 steps: 43 below the pavilion with five landings, 65 above it.
function flight(z, y, n, rise, tread, w, every, land, hex, x = 0) {            // climbs towards -z, returns the end
  for (let i = 0; i < n; i++) {
    const long = every && i && i % every === 0, d = long ? land : tread, c = jitter(b, hex, .05);
    addQuad(b, [x - w, y, z], [x + w, y, z], [x + w, y + rise, z], [x - w, y + rise, z], shade(c, .82)); y += rise;
    addQuad(b, [x - w, y, z], [x + w, y, z], [x + w, y, z - d], [x - w, y, z - d], c); z -= d;
  }
  return z;
}
const w1 = 3.4, zA = 35.9;
let end = flight(zA, W0, 43, (F - W0) / 43, .36, w1, 8, 3.05, gran);
const slope = (x, z0, y0, z1, y1, h, hex) => { const lo = Math.max(0, Math.min(y0, y1) - 4), f = (s) => [[x + s * .28, lo, z0], [x + s * .28, lo, z1], [x + s * .28, y1 + h, z1], [x + s * .28, y0 + h, z0]]; addQuad(b, ...f(1), hex); addQuad(b, ...f(-1).reverse(), hex); addQuad(b, [x - .34, y0 + h, z0], [x + .34, y0 + h, z0], [x + .34, y1 + h, z1], [x - .34, y1 + h, z1], pale); addQuad(b, [x - .28, lo, z0], [x + .28, lo, z0], [x + .28, y0 + h, z0], [x - .28, y0 + h, z0], hex); };
for (const s of BOTH) {
  const n = 4; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; slope(s * (w1 + .3), mix(zA, end, p), mix(W0, F, p), mix(zA, end, q), mix(W0, F, q), .95, i % 2 ? stone : shade(stone, .95)); }
  addBox(b, s * (w1 + .3) - .5, s * (w1 + .3) + .5, 0, W0 + 1.9, zA - .1, zA + .9, stone); addPolyFrustum(b, { cx: s * (w1 + .3), cz: zA + .4, y0: W0 + 1.9, y1: W0 + 2.5, r0: .5, r1: .12, sides: 8, hex: pale });
}
// Foot of the stair: a paved round and the carved footprints of the Buddha.
for (const [r, y] of [[5, .06], [6.1, -.5], [7.2, -1.05]]) addPolyFrustum(b, { cx: 0, cz: zA + 4.8, y0: 0, y1: W0 + y, r0: r, r1: r, sides: 18, hex: gran, altHex: shade(gran, .93) });
addPolyFrustum(b, { cx: 0, cz: zA + 4.8, y0: W0, y1: W0 + .5, r0: 1.7, r1: 1.55, sides: 16, hex: pale });
for (const s of BOTH) { const X = s * .42, Z = zA + 4.8, y = W0 + .52; addQuad(b, [X - .3, y, Z + .8], [X + .3, y, Z + .8], [X + .36, y, Z - .5], [X - .36, y, Z - .5], dark); for (let i = 0; i < 5; i++) addQuad(b, ...[[X - .34 + i * .14, y, Z - .56], [X - .23 + i * .14, y, Z - .56], [X - .23 + i * .14, y, Z - .85], [X - .34 + i * .14, y, Z - .85]], dark); }

// ---- Buyongnu: 21 x 7 m, stone storey with arches and reliefs, open floor above.
const U = 10.5, D = 3.5, H1 = F + 4.5, H2 = H1 + 3.3;
addBox(b, -U - .9, U + .9, F - 6.5, F, -D - .9, D + .9, stone); addBox(b, -U - 1, U + 1, F - .3, F, -D - 1, D + 1, pale);
addQuad(b, [-w1, F + .02, end + .1], [w1, F + .02, end + .1], [w1, F + .02, D], [-w1, F + .02, D], gran);
function relief(f, u, y, w, h) {                                       // framed panel: a seated or standing figure and attendants
  bar(b, f, u - w / 2, u + w / 2, y, y + h, 0, .08, pale); panel(b, f, u - w / 2 + .1, u + w / 2 - .1, y + .1, y + h - .1, .09, shade(tan, .72));
  const k = Math.floor(b.rng() * 3), fig = (c, s, hex) => { const v = [[c - .3 * s, 0], [c + .3 * s, 0], [c + .22 * s, .75 * s], [c - .22 * s, .75 * s]].map(p => f(p[0], y + .18 + p[1], .15)); addQuad(b, ...v, hex); const r = .15 * s; const hd = (e, v) => f(c + e * r, y + .18 + s * (.93 + v * .17), .15); addQuad(b, hd(-.6, -1), hd(.6, -1), hd(1, .2), hd(-1, .2), hex); addQuad(b, hd(-1, .2), hd(1, .2), hd(.5, 1.05), hd(-.5, 1.05), hex); };
  fig(u + (k - 1) * .12, h * .62, pale); fig(u - w * .3, h * .42, tan); fig(u + w * .3, h * (.38 + k * .04), tan);
}
for (const [side, q, half] of [['front', D, U], ['back', D, U], ['right', U, D], ['left', U, D]]) {
  const f = wallFrame(side, q);
  if (half === U) {
    niche(f, -3, 3, F, H1 - .4, 1.9, F + 2.1, 1.7, .6, { back: null, n: 6 });
    for (const s of BOTH) for (let i = 0; i < 3; i++) { const u = s * (4.25 + i * 2.5); panel(b, f, u - 1.25, u + 1.25, F, H1 - .4, 0, stone); relief(f, u, F + 1.15, 1.85, 2.2); bar(b, f, u - 1.05, u + 1.05, F, F + .85, 0, .12, shade(stone, .92)); }
    for (const u of [-U + .2, -8, -5.5, -3, 3, 5.5, 8, U - .2]) bar(b, f, u - .2, u + .2, F, H1 - .4, 0, .2, pale);
  } else for (let i = 0; i < 3; i++) { const u = (i - 1) * 2.33; panel(b, f, u - 1.17, u + 1.17, F, H1 - .4, 0, stone); relief(f, u, F + 1.15, 1.75, 2.2); bar(b, f, u - 1, u + 1, F, F + .85, 0, .12, shade(stone, .92)); }
  bar(b, f, -half - .25, half + .25, H1 - .4, H1, 0, .25, pale);
  // Upper floor: stone balustrade, round columns, beam.
  const n = half === U ? 9 : 3; for (let i = 0; i < n; i++) { const w = 2 * half / n, u = -half + i * w; panel(b, f, u + .22, u + w - .22, H1, H1 + .85, -.05, tan); for (const e of [.3, .7]) panel(b, f, u + w * e - .16, u + w * e + .16, H1 + .18, H1 + .68, -.03, shade(tan, .7)); }
  bar(b, f, -half, half, H1 + .85, H1 + 1, -.15, .05, pale); bar(b, f, -half, half, H2 - .4, H2, -.25, .1, 0x7b4a36);
}
for (const s of BOTH) panel(b, wallFrame(s > 0 ? 'right' : 'left', -2), -D + .6, D - .6, F, F + 3.6, 0, shade(stone, .8));
panel(b, (u, y, d) => [u, F + 3.75, -y], -2, 2, -D, D, 0, 0x4a4038);
addQuad(b, [-U, H1 + .02, D], [U, H1 + .02, D], [U, H1 + .02, -D], [-U, H1 + .02, -D], 0x7d634b);
for (let i = 0; i <= 7; i++) for (const z of BOTH) addPolyFrustum(b, { cx: -U + .25 + i * (2 * U - .5) / 7, cz: z * (D - .25), y0: H1, y1: H2 - .3, r0: .2, r1: .17, sides: 6, hex: 0x7c4634, capTop: false });
addQuad(b, [-U, H2 - .1, -D], [U, H2 - .1, -D], [U, H2 - .1, D], [-U, H2 - .1, D], 0x5d4636);
tiledRoof(b, { X: U + 1.35, Z: D + 1.35, eave: H2 + .05, ridge: H2 + 2.9, lift: .45, pitch: 1.35, seg: 2, ends: false, rafters: null, ridgeH: .42 });
bar(b, wallFrame('front', D), -1.5, 1.5, H2 - .95, H2 - .1, .1, .2, 0x35312b); signText(b, wallFrame('front', D), '부용루', 0, H2 - .82, .56, { d: .22, hex: 0xd6c79a, gap: .3 });

// ---- Upper flight and the statue terrace.
const zB = -D - 1; end = flight(zB, F, 65, (T - F) / 65, .3, 2.6, 0, 0, gran);
for (const s of BOTH) for (let i = 0; i < 4; i++) { const p = i / 4, q = (i + 1) / 4; slope(s * 2.9, mix(zB, end, p), mix(F, T, p), mix(zB, end, q), mix(F, T, q), .95, i % 2 ? stone : shade(stone, .95)); }
const C = end - 8.2, R = 8.2;                                           // statue centre and terrace half size
for (const [side] of [['front'], ['right'], ['left'], ['back']]) {
  const f = wallFrame(side, R, 0, C); const y0 = side === 'back' ? 20 : 14;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const y = mix(y0, T, k / 4), w = 2 * R / 4; panel(b, f, -R + i * w, -R + (i + 1) * w, y, mix(y0, T, (k + 1) / 4), 0, jitter(b, brick, .07)); }
  bar(b, f, -R - .15, R + .15, T - .35, T, 0, .15, pale);
  for (const [a, c] of side === 'front' ? [[-R, -2.9], [2.9, R]] : [[-R, R]]) { const n = Math.round((c - a) / 1.8), w = (c - a) / n; bar(b, f, a, c, T + .85, T + 1.02, -.3, 0, pale); for (let i = 0; i < n; i++) { panel(b, f, a + i * w + .12, a + (i + 1) * w - .12, T, T + .85, -.08, tan); panel(b, (u, y, d) => f(-u, y, -.22 - d), -(a + (i + 1) * w - .12), -(a + i * w + .12), T, T + .85, 0, tan); } for (let i = 0; i <= n; i++) bar(b, f, a + i * w - .12, a + i * w + .12, T, T + .9, -.26, .02, pale); }
}
for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const w = 2 * R / 4, x = -R + i * w, z = C - R + k * w; addQuad(b, [x, T, z + w], [x + w, T, z + w], [x + w, T, z], [x, T, z], jitter(b, gran, .06)); }

// ---- Four-faced Buddha, 23.7 m: a square tower with a standing figure in every niche.
const B0 = T + 2.6, Bt = T + 17.4, r = 3.7;
addBox(b, -5.4, 5.4, T, T + .7, C - 5.4, C + 5.4, stone); addBox(b, -4.8, 4.8, T + .7, T + 2.2, C - 4.8, C + 4.8, pale); addBox(b, -5.0, 5.0, T + 2.2, B0, C - 5.0, C + 5.0, stone);
['front', 'right', 'back', 'left'].forEach((side, m) => {
  const f = wallFrame(side, r, 0, C), g = wallFrame(side, 4.8, 0, C);
  for (let i = 0; i < 9; i++) { const u = (i - 4) * 1.02; const v = []; for (let k = 0; k <= 5; k++) { const a = Math.PI * k / 5; v.push([u + Math.cos(a) * .42, T + 1.0 + Math.sin(a) * .85]); } for (let k = 1; k < 5; k++) addTri(b, g(v[0][0], v[0][1], .05), g(v[k][0], v[k][1], .05), g(v[k + 1][0], v[k + 1][1], .05), i % 2 ? stone : tan); }   // lotus petals
  niche(f, -r, r, B0, Bt, 2.45, B0 + 8.6, 4.4, 1.5, { hex: stone, back: shade(tan, .62), n: 7, rw: .35 });
  for (const s of BOTH) { bar(b, f, s < 0 ? -r : r - .75, s < 0 ? -r + .75 : r, B0, Bt - .8, 0, .28, pale); bar(b, f, s < 0 ? -r - .1 : r - .9, s < 0 ? -r + .9 : r + .1, Bt - 1.6, Bt - .8, 0, .45, tan); bar(b, f, s < 0 ? -r - .1 : r - .9, s < 0 ? -r + .9 : r + .1, B0, B0 + .6, 0, .42, tan); }
  bar(b, f, -r - .1, r + .1, Bt - .8, Bt, 0, .3, pale);
  // Standing figure: robe, chest, head with a topknot or crown, halo.
  const at = (u, y, d) => f(u, B0 + y, d - .55), hex = [0xcfc4b0, 0xc9bda6, 0xcdc3b2, 0xc7bca8][m], tilt = m % 2 ? .12 : 0;
  addPolyFrustum(b, { cx: at(0, 0, 0)[0], cz: at(0, 0, 0)[2], y0: B0, y1: B0 + .55, r0: 1.75, r1: 1.45, sides: 12, hex: tan });
  body((u, y, d) => at(u + tilt * Math.sin(y * .5), y, d), [[.5, 1.32, .8], [1.4, 1.12, .7], [3, 1.08, .72], [4.6, 1.24, .82], [5.8, 1.1, .78], [6.8, 1.24, .84], [7.8, 1.42, .78], [8.45, 1.15, .6], [8.75, .5, .42], [9.0, .4, .4]], 16, hex, .07);
  body(at, [[8.95, .42, .42, .05], [9.3, .62, .6, .08], [9.75, .7, .68, .06], [10.2, .64, .64, 0], [10.5, .42, .44, -.02], m % 2 ? [11.1, .5, .3, 0] : [10.72, .34, .34, 0], [m % 2 ? 11.4 : 10.98, .1, .1, 0]], 12, shade(hex, 1.03));
  for (const s of BOTH) {                                                // arms: one raised, one lowered or held at the chest
    const up = (s > 0) === (m < 2), e = up ? [s * 1.5, 6.1, .55] : [s * 1.62, 5.6, .25], h = up ? [s * 1.0, 7.0, 1.25] : m % 2 ? [s * .35, 6.4, 1.05] : [s * 1.35, 4.2, .75];
    addStrut(b, at(s * 1.25, 7.75, .1), at(...e), .3, hex); addStrut(b, at(...e), at(...h), .24, hex); addPolyFrustum(b, { cx: at(...h)[0], cz: at(...h)[2], y0: B0 + h[1] - .1, y1: B0 + h[1] + .55, r0: .2, r1: .14, sides: 5, hex: shade(hex, 1.05) });
  }
  const face = (u, y, d) => at(u, y, d + .06);                         // brow, nose, lips and closed eyes
  addTri(b, face(-.1, 9.62, .66), face(.1, 9.62, .66), face(0, 9.92, .7), shade(hex, 1.1)); addTri(b, face(-.1, 9.62, .66), face(0, 9.92, .7), face(0, 9.66, .82), hex); addTri(b, face(.1, 9.62, .66), face(0, 9.66, .82), face(0, 9.92, .7), shade(hex, .8));
  for (const s of BOTH) { const v = [face(s * .12, 9.8, .68), face(s * .38, 9.84, .56), face(s * .38, 9.88, .56), face(s * .12, 9.86, .68)]; addQuad(b, ...(s > 0 ? v : v.reverse()), dark); }
  addQuad(b, face(-.13, 9.48, .62), face(.13, 9.48, .62), face(.13, 9.53, .64), face(-.13, 9.53, .64), shade(hex, .55));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {             // hanging folds of the robe over the chest
    const P = (t, e) => { const a = (t - .5) * 2.1, w = .62 + k * .17; return at(Math.sin(a) * w * 1.25, 8.15 - k * .62 - Math.cos(a) * w * .85 + e, .98 - Math.abs(Math.sin(a)) * .35 - k * .02); }; addQuad(b, P(i / 6, -.06), P((i + 1) / 6, -.06), P((i + 1) / 6, .06), P(i / 6, .06), shade(hex, .66)); }
  const O = at(0, 9.8, -.65); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = (i + 1) / 12 * Math.PI * 2; addTri(b, O, at(Math.cos(a) * 1.35, 9.8 + Math.sin(a) * 1.35, -.65), at(Math.cos(c) * 1.35, 9.8 + Math.sin(c) * 1.35, -.65), i % 2 ? tan : shade(tan, 1.12)); }
});
// Curved roof in two tiers, dome and stacked parasols.
cornice(0, C, r + .5, Bt);
body((u, y, d) => [u, y, C + d], [[Bt + .6, 5.9, 5.9], [Bt + .85, 5.7, 5.7], [Bt + 1.2, 4.6, 4.6], [Bt + 1.8, 3.6, 3.6], [Bt + 2.4, 3.1, 3.1]], 16, tan);
addPolyFrustum(b, { cx: 0, cz: C, y0: Bt + 2.3, y1: Bt + 2.8, r0: 3.0, r1: 3.0, sides: 20, hex: pale });
dome(0, C, Bt + 2.8, 2.55, 1.9, stone, 14); addBox(b, -.75, .75, Bt + 4.5, Bt + 5.0, C - .75, C + .75, pale);
const top = T + 23.7; addPolyFrustum(b, { cx: 0, cz: C, y0: Bt + 5, y1: top, r0: .12, r1: .06, sides: 6, hex: dark });
for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: 0, cz: C, y0: Bt + 5.1 + i * .38, y1: Bt + 5.3 + i * .38, r0: .85 - i * .22, r1: .6 - i * .2, sides: 12, hex: tan, capBot: true });

// ---- Stone hall on the western outline, 22.5 x 6 m, one storey with arched bays.
{
  const cx = -50.7, cz = -7.6, fx = 11.25, fz = 3, y = 8.7, e = y + 3.8, f = wallFrame('front', fz, cx, cz);
  addBox(b, cx - fx - .5, cx + fx + .5, 2.5, y, cz - fz - .5, cz + fz + .5, brick); addBox(b, cx - fx - .6, cx + fx + .6, y - .25, y + .01, cz - fz - .6, cz + fz + .6, pale);
  for (let i = 0; i < 7; i++) { const w = 2 * fx / 7, u = -fx + (i + .5) * w; niche(f, u - w / 2, u + w / 2, y, e, i === 3 ? 1.05 : .8, y + 1.7, 1.25, .5, { cu: u, back: i === 3 ? 0x4a3a2c : 0x3d474b, n: 4, rw: .18, hex: brick }); bar(b, f, u - w / 2 - .14, u - w / 2 + .14, y, e, 0, .16, pale); }
  bar(b, f, fx - .14, fx + .1, y, e, 0, .16, pale);
  for (const [side, q, half] of [['back', fz, fx], ['right', fx, fz], ['left', fx, fz]]) { const g = wallFrame(side, q, cx, cz), n = half === fx ? 7 : 2; for (let i = 0; i < n; i++) { const w = 2 * half / n; panel(b, g, -half + i * w, -half + (i + 1) * w, y, e, 0, jitter(b, brick, .05)); bar(b, g, -half + i * w - .14, -half + i * w + .14, y, e, 0, .12, pale); if (half === fx) panel(b, g, -half + (i + .3) * w, -half + (i + .7) * w, y + 2, y + 3, .02, 0x3d474b); } }
  addBox(b, cx - fx - .4, cx + fx + .4, e, e + .3, cz - fz - .4, cz + fz + .4, pale, 0, { bottom: true }); addBox(b, cx - fx, cx + fx, e + .3, e + .9, cz - fz, cz + fz, brick);
  for (let i = -2; i <= 2; i++) { const x = cx + i * 4.6, q = i ? 1.35 : 2.2; addPolyFrustum(b, { cx: x, cz, y0: e + .9, y1: e + 1.3, r0: q * 1.1, r1: q * 1.1, sides: 14, hex: pale }); dome(x, cz, e + 1.3, q, q * .95, stone, 14); addPolyFrustum(b, { cx: x, cz, y0: e + 1.2 + q * .95, y1: e + 1.9 + q * .95, r0: .14, r1: .03, sides: 5, hex: tan }); }
  flight(cz + fz + 5.94, y - 4.08, 17, .24, .32, 1.6, 0, 0, gran, cx); for (const k of BOTH) slope(cx + k * 1.9, cz + fz + 5.94, y - 4.08, cz + fz + .5, y, .3, stone);
}
console.log('statue centre z', C.toFixed(2), 'terrace', T, 'end', end.toFixed(2));
await finishModel(b, id, { quantum: .002, fine: 1, slack: .014 });
