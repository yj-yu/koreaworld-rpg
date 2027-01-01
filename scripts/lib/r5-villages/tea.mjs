// Wild tea hill with a lookout pavilion, Jeonggeum-ri, Hwagae, Hadong. Published: terraced tea on the
// steep slopes above Jeonggeum village with a pavilion on top looking over the Hwagae stream
// (info.koreacharts.com 2786985, which also gives the village point; telltrip.com for the rows that keep
// to the lie of the land and the rocks between them). Estimated: the exact spur (the level nose 240 m
// east of the village point in the terrain model), the pavilion's eight sides and size, paths, and the
// rows, which follow the contour lines of the terrain model.
// World axes: x east, z south; y = 0 at 132.7 m.
import { createLeveled, addBox, addPolyFrustum, ribbon } from '../leveled-kit.mjs';
import { C, balustrade, tone, noise, rock, strip } from './hanok.mjs';
import { place, board, heights } from './parts.mjs';

export const RY = 0;
export const ground = heights(-48, -48, 8, [[-20.8, -18.2, -16, -14.6, -13.6, -12.1, -10, -7.9, -5.9, -3.9, -1.6, 1, 3.5], [-19.8, -17.2, -15.1, -13.5, -12.5, -10.9, -8.8, -6.5, -4.3, -2.3, -.3, 1.4, 3.1], [-18.1, -15.6, -13.5, -11.8, -10.3, -8.8, -7.1, -5, -2.8, -.9, .7, 2, 3.2], [-16.1, -13.7, -11.5, -9.3, -7.4, -6, -4.9, -3.3, -1.4, .2, 1.2, 2.2, 3.3], [-13.9, -11.6, -9.1, -6.5, -4.4, -3.2, -2.7, -1.6, -.3, .7, 1.3, 2.1, 3.3],
  [-11.7, -9.4, -6.6, -4.1, -2.2, -1.3, -.9, -.4, .3, .7, 1.3, 2.2, 3.6], [-9.7, -7.3, -4.6, -2.5, -1.2, -.5, 0, .2, .4, .6, 1.2, 2.4, 4.1], [-8.4, -5.8, -3.5, -1.9, -1.1, -.5, .1, .2, 0, .1, .9, 2.2, 4.2], [-7.9, -5.2, -3.3, -2.3, -1.8, -1.2, -.6, -.5, -.6, -.4, .4, 1.9, 4.2], [-8.2, -5.5, -4, -3.5, -3.2, -2.7, -2.1, -1.6, -1.2, -.8, .3, 2.3, 4.8],
  [-9.5, -6.9, -5.7, -5.5, -5.4, -4.9, -3.8, -2.8, -1.8, -.8, .9, 3.3, 5.9], [-11.7, -9.5, -8.4, -8.2, -8.1, -7.3, -5.6, -3.9, -2.2, -.3, 2.1, 4.7, 7], [-14.7, -12.8, -11.7, -11.1, -10.8, -9.5, -7.4, -5, -2.4, .6, 3.6, 6.2, 8]]);
/** Path from the pavilion down the nose of the spur. */
export const PATH = [[-1.5, 2], [-9, 4.5], [-16, 3], [-23, 5.5], [-31, 4], [-40, 7]];
const nearPath = (x, z) => Math.min(...PATH.slice(1).map((q, i) => { const p = PATH[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); }));

function pavilion(L) {
  const { b, d } = L, N = 8, W = tone(C.wood, .94), A = i => (i + .5) / N * Math.PI * 2, P = (i, r, y) => [Math.cos(A(i)) * r, y, Math.sin(A(i)) * r], y = 1.15, h = 2.75, R = 2.9, E = 4.5;
  for (let i = 0; i < N; i++) {
    const out = [Math.cos(A(i + .5)), 0, Math.sin(A(i + .5))], mid = (r, v) => out.map((k, j) => j === 1 ? v : k * r);
    b.pushQuad(0, P(i, 3.7, -1.8), P(i + 1, 3.7, -1.8), P(i + 1, 3.6, .55), P(i, 3.6, .55), tone(0xa39b8c, .96 + .04 * (i % 2)), out); b.pushQuad(0, P(i, 3.75, .55), P(i + 1, 3.75, .55), P(i + 1, 3.75, .7), P(i, 3.75, .7), 0xb0a99b, out); b.pushTri(0, P(i, 3.75, .7), P(i + 1, 3.75, .7), [0, .7, 0], 0xaca596);
    for (const v of [-.2, .2]) d.pushQuad(0, P(i, 3.66, v), P(i + 1, 3.66, v), P(i + 1, 3.66, v + .03), P(i, 3.66, v + .03), 0x6d675d, out);
    // Raised timber floor, posts, beams and rail; the west side is left open for the step.
    b.pushTri(0, P(i, R + .25, y), P(i + 1, R + .25, y), [0, y, 0], C.woodLight); b.pushQuad(0, P(i, R + .25, y - .2), P(i + 1, R + .25, y - .2), P(i + 1, R + .25, y), P(i, R + .25, y), W, out);
    const p = P(i, R, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: .68, y1: .95, r0: .3, r1: .22, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: .95, y1: y + h, r0: .15, r1: .14, sides: 6, hex: W, capTop: false });
    for (const [r, u, v] of [[R + .1, h - .3, h], [R - .1, h - .3, h]]) b.pushQuad(0, P(i, r, y + u), P(i + 1, r, y + u), P(i + 1, r, y + v), P(i, r, y + v), r < R ? tone(W, .8) : W, out); b.pushQuad(0, P(i, R - .1, y + h - .3), P(i + 1, R - .1, y + h - .3), P(i + 1, R + .1, y + h - .3), P(i, R + .1, y + h - .3), W, [0, -1, 0]);
    if (i !== 3) balustrade(L, [P(i, R + .1, y), P(i + 1, R + .1, y)], { h: .55, gap: 1.2 });
    // Roof: eight curved faces rising to a point, corners swept up.
    const T = [0, .35, .7, 1], Y = (t, c) => y + h + .05 + 2.35 * (.55 * t + .45 * t * t) + (c ? .34 * (1 - t) ** 2 : 0), Q = (t, s) => { const r = E * (1 - t) + .12 * t, a = P(i, r * (1 + .03 * (1 - t)), 0), c = P(i + 1, r * (1 + .03 * (1 - t)), 0); return [a[0] + (c[0] - a[0]) * s, Y(t, s === 0 || s === 1), a[2] + (c[2] - a[2]) * s]; };
    for (let j = 0; j < 3; j++) for (const s of [0, .5]) b.pushQuad(0, Q(T[j], s), Q(T[j], s + .5), Q(T[j + 1], s + .5), Q(T[j + 1], s), tone(C.tile, 1 + .03 * j), [out[0], 1.6, out[2]]);
    for (const s of [0, .5]) { const a = Q(0, s), c = Q(0, s + .5), k = (v, o) => [v[0], v[1] - o, v[2]]; b.pushQuad(0, k(a, .3), k(c, .3), c, a, C.woodDark, out); d.pushQuad(0, k(a, .11).map((v, j) => v + out[j] * .02), k(c, .11).map((v, j) => v + out[j] * .02), c.map((v, j) => v + out[j] * .02), a.map((v, j) => v + out[j] * .02), C.rib, out); const m = P(i, R + .1, 0), n = P(i + 1, R + .1, 0), I = q => [m[0] + (n[0] - m[0]) * q, y + h - .02, m[2] + (n[2] - m[2]) * q]; b.pushQuad(0, I(s), I(s + .5), k(c, .3), k(a, .3), C.wood, [0, -1, 0]); }
    strip(b, T.map(t => { const q = Q(t, 0); return [q[0], q[1] - .05, q[2]]; }), .24, .28, C.tileDark);
    for (let k = 1; k < 7; k++) { const s = k / 7, tm = Math.min(1 - Math.abs(s - .5) * 1.96, .92), pts = [0, tm * .5, tm].map(t => { const q = Q(t, .5), e = P(i, 1, 0), f = P(i + 1, 1, 0), w = (s - .5) * E * 1.03; return [q[0] + (f[0] - e[0]) * w, q[1] + .07 + .34 * (Math.abs(s - .5) * 2) ** 3 * (1 - t) ** 2, q[2] + (f[2] - e[2]) * w]; }); ribbon(d, pts, .16, C.rib, { across: [f8(i)[0], 0, f8(i)[2]] }); }
    for (let k = 1; k < 5; k++) { const s = k / 5, a = Q(0, s > .5 ? 1 : 0), c = Q(0, .5), w = Math.abs(s - .5) * 2, e = c.map((v, j) => v + (a[j] - v) * w), m = P(i, R + .1, 0), n = P(i + 1, R + .1, 0); ribbon(d, [[e[0] * .98, e[1] - .36, e[2] * .98], [m[0] + (n[0] - m[0]) * s, y + h - .08, m[2] + (n[2] - m[2]) * s]], .12, C.woodDark, { across: f8(i) }); }
  }
  for (const [y0, y1, r0, r1] of [[5.95, 6.3, .3, .34], [6.3, 6.6, .2, .3], [6.6, 6.95, .3, .05]]) addPolyFrustum(b, { cx: 0, cz: 0, y0: y0 + .1, y1: y1 + .1, r0, r1, sides: 8, hex: C.tileDark });
  place(L, { ry: -Math.PI / 2 }, () => { board(L, 0, y + h - .38, R * .924 + .14, 1.3, .44); addBox(b, -.7, .7, .7, .92, 2.95, 3.4, 0x9d9587); addBox(b, -.8, .8, -1, .35, 3.4, 4, 0xa59d8e); addBox(b, -.8, .8, -1, .08, 4, 4.5, 0x9d9587); });
}
const f8 = i => { const a = (i + 1) / 8 * Math.PI * 2; return [-Math.sin(a), 0, Math.cos(a)]; };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 9 }), { b, d } = L, g = ground, n = noise(11), n2 = noise(23);
  place(L, { x: 3, z: 1.5, y: .15 }, () => pavilion(L));
  // Tea rows along the contours: low rounded hedges, broken by the path, gaps and rocks.
  const cx = 4, cz = 3, rays = 60, lim = 39;
  for (let lv = -1.25, row = 0; lv > -13.5; lv -= .62 + .028 * -lv, row++) {
    let line = [], run = 0;
    const flush = () => { if (line.length > 1) hedge(line, row); line = []; run = 0; };
    for (let i = 0; i <= rays; i++) {
      const a = Math.PI * (.42 + 1.24 * i / rays); let hit = null;
      for (let r = 5.5; r < 60; r += .25) { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (g(x, z) <= lv) { hit = [x, z]; break; } }
      if (!hit || Math.abs(hit[0]) > lim || Math.abs(hit[1]) > lim || Math.hypot(...hit) > 41 || nearPath(...hit) < 1.5 || n2(hit[0] * .17, hit[1] * .17) < -.62) { flush(); continue; }
      const p = line.at(-1)?.p, l = p ? Math.hypot(hit[0] - p[0], hit[1] - p[1]) : 9;
      if (p && l > 9) flush(); else if (p && l < 2.7 && i < rays) continue;
      line.push({ p: hit, w: .62 + .13 * n(i, row), h: .74 + .22 * n(i * 1.3, row * 2.1) }); if (++run === 9 && row % 2) flush();
    }
    flush();
  }
  function hedge(line, row) {
    line.forEach((k, i) => { const p = line[Math.max(0, i - 1)].p, q = line[Math.min(line.length - 1, i + 1)].p, l = Math.hypot(q[0] - p[0], q[1] - p[1]); k.u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
    const S = (k, o, y) => { const x = k.p[0] - k.u[1] * o * k.w, z = k.p[1] + k.u[0] * o * k.w; return [x, g(x, z) + y * k.h, z]; };
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]], c = tone(0x566538, 1 + .13 * n(i * .9, row * 1.7)), [ux, uz] = p.u;
      for (const [o0, y0, o1, y1, k, up] of [[-1, -.5, -1.02, .5, .9, 0], [-1.02, .5, -.45, 1, 1.02, .7], [-.45, 1, .45, 1, 1.1, 9], [.45, 1, 1.02, .5, 1.02, .7], [1.02, .5, 1, -.5, .9, 0]]) { const m = (o0 + o1) / 2; b.pushQuad(0, S(p, o0, y0), S(q, o0, y0), S(q, o1, y1), S(p, o1, y1), tone(c, k), [-uz * m, up, ux * m]); }
      for (const [k, e] of [[p, i === 0 ? -1 : 0], [q, i + 2 === line.length ? 1 : 0]]) if (e) b.pushQuad(0, S(k, -1, -.5), S(k, 1, -.5), S(k, .5, 1), S(k, -.5, 1), tone(c, .92), [k.u[0] * e, 0, k.u[1] * e]);
      // Uneven clumps of leaves over the clipped top and shoulders, close range only.
      for (let j = 0; j < 2; j++) { const t = (j + .5) / 2 + .1 * n(j, i * 1.9), o = [-.62, .1, .66][(j + i) % 3], A = S(p, o, 0), B = S(q, o, 0), s = .42 + .1 * n(i * 3.3, j), y0 = (Math.abs(o) > .5 ? .78 : .96) * (p.h + (q.h - p.h) * t), v = [0, 1, 2].map(m => A[m] + (B[m] - A[m]) * t); const R = [0, 1, 2, 3].map(m => { const f = m * 1.57 + i + j; return [v[0] + Math.cos(f) * s, v[1] + y0 - .03, v[2] + Math.sin(f) * s]; }); R.forEach((r, m) => d.pushTri(0, r, R[(m + 1) % 4], [v[0], v[1] + y0 + .17, v[2]], tone(c, 1.02 + .07 * m))); }
    }
  }
  // Boulders left standing between the rows.
  for (let i = 0; i < 11; i++) { const a = Math.PI * (.55 + i * .083), r = 15 + 9 * Math.abs(n(i * 2.7)) + (i % 3) * 5, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (nearPath(x, z) < 1.8 || Math.hypot(x, z) > 38) continue; const s = .7 + .4 * Math.abs(n(i, 5)); rock(b, (q, t) => { const k = s * (1.15 - .6 * t * t) * (.86 + .16 * Math.sin(q * 2 + i)); return [x + Math.cos(q) * k, g(x, z) - .6 + (.6 + s) * t, z + Math.sin(q) * k * .8]; }, { nu: 7, nv: 2, hex: 0x8d897f, seed: i }); }
  // Stone-edged path with timber risers and a rope on short posts.
  for (let i = 0; i + 1 < PATH.length; i++) { const [p, q] = [PATH[i], PATH[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, m = Math.round(l / 1.3), F = (s, o, y) => { const x = p[0] + ux * s - uz * o, z = p[1] + uz * s + ux * o; return [x, y, z]; };
    for (let k = 0; k < m; k++) { const s = l * k / m, e = l * (k + 1) / m, y = Math.max(g(F(s, 0, 0)[0], F(s, 0, 0)[2]), g(F(e, 0, 0)[0], F(e, 0, 0)[2])) + .06; b.pushQuad(0, F(s, -.65, y), F(e, -.65, y), F(e, .65, y), F(s, .65, y), tone(0x9a8f78, .95 + .05 * (k % 2)), [0, 1, 0]); b.pushQuad(0, F(e, -.7, y - .5), F(e, .7, y - .5), F(e, .7, y + .02), F(e, -.7, y + .02), 0x7a6550, [ux, 0, uz]); for (const o of [-.65, .65]) d.pushQuad(0, F(s, o, y - .5), F(e, o, y - .5), F(e, o, y), F(s, o, y), 0x857a66, [-uz * o, 0, ux * o]); }
    const posts = Math.round(l / 2.6); for (let k = 0; k <= posts; k++) { if (i === 0 && k < 2) continue; const v = F(l * k / posts, -.95, 0), y = g(v[0], v[2]); addBox(b, v[0] - .05, v[0] + .05, y - .4, y + .85, v[2] - .05, v[2] + .05, 0x6d5a45); if (k < posts) { const w = F(l * (k + 1) / posts, -.95, 0), z = g(w[0], w[2]), c = [(v[0] + w[0]) / 2, (y + z) / 2 + .62, (v[2] + w[2]) / 2]; ribbon(d, [[v[0], y + .78, v[2]], c, [w[0], z + .78, w[2]]], .045, 0xb8ab8c); } } }
  // Flat resting bench beside the pavilion.
  place(L, { x: 10.5, z: 4.5, y: .25, ry: .3 }, () => { addBox(b, -.95, .95, .38, .46, -.24, .24, C.woodLight, 0, { bottom: true }); for (const x of [-.75, .75]) addBox(b, x - .08, x + .08, -.6, .38, -.2, .2, 0x9d9689); });
  return L;
}
