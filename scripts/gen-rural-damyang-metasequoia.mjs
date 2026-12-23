// Metasequoia avenue, Damyang: the first 90 m of the two rows along the old
// national road, now a walk. The aerial picture gives the line of the avenue;
// a photograph shows thick fluted red-brown trunks standing close to the earth
// path, grass strips at their feet and limbs that meet over the walk. It is
// December here: the crowns are thin and russet. The path itself is drawn by
// the map. Sizes, spacing, board and benches are estimated.
import { BOTH, addBox, addQuad, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1972), id = 'rural-damyang-metasequoia', G = 1.4;
// Terrain samples across (x) and along (z) the avenue, metres above the pivot ground.
const X = [-12, -8, -5, 0, 5, 8, 12], Z = [-48, -36, -24, -12, 0, 12, 24, 36, 48], D = [[56.43, 57, 57.43, 58.14, 58.66, 58.99, 59.28], [56.45, 56.88, 57.23, 57.65, 58.03, 58.14, 58.3], [56.54, 56.84, 57.06, 57.42, 57.68, 57.81, 57.91], [56.77, 57.02, 57.2, 57.5, 57.76, 57.87, 58], [56.97, 57.16, 57.26, 57.48, 57.69, 57.8, 57.84], [57, 57, 57, 57.04, 57.12, 57.16, 57.2], [56.91, 56.94, 56.98, 57, 57, 57, 57], [56.82, 56.94, 57, 57, 57, 57, 57], [56.92, 57, 57, 57, 57, 57, 57]];
const at = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - a[i]) / (a[i + 1] - a[i])))]; };
const gy = (x, z) => { const [i, u] = at(X, x), [j, v] = at(Z, z), f = k => D[k][i] * (1 - u) + D[k][i + 1] * u; return G - 57.48 + f(j) * (1 - v) + f(j + 1) * v; };

// Earth shoulders of the walk, low evergreen tufts along the trunks, leaf litter.
const S = 28, L = 45;
for (let i = 0; i < S; i++) for (const s of BOTH) {
  const z0 = -L + 2 * L * i / S, z1 = z0 + 2 * L / S;
  for (const [a, c, up, hex] of [[2.75, 3.75, .07, 0xa3937a], [3.75, 5.9, .1, i % 3 ? 0x6b5b3c : 0x74603d]]) {
    const q = [[s * a, gy(s * a, z1) + up, z1], [s * c, gy(s * c, z1) + up, z1], [s * c, gy(s * c, z0) + up, z0], [s * a, gy(s * a, z0) + up, z0]];
    addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, hex, .06));
  }
  for (let k = 0; k < 3; k++) { // tufts
    const x = s * (3.85 + b.rng() * .3), z = z0 + (k + b.rng()) * (z1 - z0) / 3, y = gy(x, z) + .08, w = .3 + b.rng() * .2, h = .24 + b.rng() * .16, c = jitter(b, 0x4a5a35, .2);
    b.pushTri(0, [x, y, z + w], [x, y, z - w], [x + s * .12, y + h, z], c, [0, .8, .6]); b.pushTri(0, [x, y, z - w], [x, y, z + w], [x + s * .12, y + h, z], c, [0, .8, -.6]);
  }
}
for (let i = 0; i < 100; i++) { const x = (b.rng() < .5 ? -1 : 1) * (3 + b.rng() * 2.6), z = (b.rng() - .5) * 88, y = gy(x, z) + .13, r = .12 + b.rng() * .2, a = b.rng() * 6; b.pushTri(0, ...[0, 2.1, 4.2].map(t => [x + Math.sin(a + t) * r, y, z + Math.cos(a + t) * r]), jitter(b, 0x86522f, .2), [0, 1, 0]); }

// One tree: buttressed trunk, rising limbs in a narrow cone, thin russet sprays.
function tree(x, z, h) {
  const g = gy(x, z), t0 = b.rng() * 6, bark = b.rng() < .5 ? 0x6e4a38 : 0x7a5442, N = 10, lx = (b.rng() - .5) * .5, lz = (b.rng() - .5) * .5;
  const cx = y => x + lx * Math.max(0, y - g) / h, cz = y => z + lz * Math.max(0, y - g) / h;
  const ring = (y, r, f, n = N) => Array.from({ length: n }, (_, i) => { const a = t0 + i / n * 2 * Math.PI, q = r * (i % 2 ? 1 - f : 1 + f); return [cx(y) + Math.sin(a) * q, y, cz(y) + Math.cos(a) * q]; });
  const low = [ring(0, .78, .26), ring(g + .35, .66, .24), ring(g + 1.7, .47, .16), ring(g + 7.5, .37, .1)];
  for (let k = 1; k < low.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; addQuad(b, low[k - 1][i], low[k - 1][j], low[k][j], low[k][i], shade(bark, (i % 2 ? .74 : 1.12) * (.92 + b.rng() * .16))); }
  const up = [ring(g + 7.5, .37, 0, 5), ring(g + h * .66, .2, 0, 5), ring(g + h, .03, 0, 5)];
  for (let k = 1; k < 3; k++) for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; addQuad(b, up[k - 1][i], up[k - 1][j], up[k][j], up[k][i], shade(bark, .85 + b.rng() * .2)); }
  const M = 21; let a = t0;
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1), y = g + 4.6 + (h - 5.6) * t ** .92, l = 4.7 * (1 - t) ** .8 + .55, rise = .32 + .5 * t; a += 2.4 + (b.rng() - .5) * .5;
    const s = Math.sin(a), c = Math.cos(a), ll = l * (.85 + b.rng() * .3), p = [cx(y), y, cz(y)], q = [p[0] + s * ll, y + ll * rise, p[2] + c * ll], r = .025 + .075 * (1 - t);
    const tri = (o, e) => [0, 1, 2].map(k => { const v = k * 2.094; return [o[0] + c * Math.cos(v) * e, o[1] + Math.sin(v) * e, o[2] - s * Math.cos(v) * e]; }), A = tri(p, r), B = tri(q, r * .25);
    for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; addQuad(b, A[n], A[k], B[k], B[n], shade(bark, .8 + b.rng() * .2)); }
    for (let m = 0; m < 5; m++) { // feathery sprays along the limb, seen from both sides
      const f = [.36, .54, .72, .88, 1][m], k = m % 2 ? 1 : -1, w = (.55 + ll * .3) * (1.15 - f * .5) * (.75 + b.rng() * .5), o = d => [p[0] + s * ll * (f + d), y + ll * rise * (f + d), p[2] + c * ll * (f + d)], u = m > 3 ? 0 : 1;
      const A2 = o(-.13), B2 = o(m > 3 ? .02 : .1), e = o(.12), T = [e[0] + (c * k * u + s * .6) * w, e[1] - .12 - w * .22 + (b.rng() - .5) * .3, e[2] + (-s * k * u + c * .6) * w];
      if (m > 3) { A2[0] += c * .3; A2[2] -= s * .3; B2[0] -= c * .3; B2[2] += s * .3; }
      const col = shade([0x9a6038, 0xa87043, 0x865030, 0x8c7444][Math.floor(b.rng() * 4)], .8 + b.rng() * .4), n = [s * .45, .75, c * .45];
      b.pushTri(0, A2, B2, T, col, n); b.pushTri(0, B2, A2, T, shade(col, .85), n);
    }
  }
}
for (let i = 0; i < 11; i++) for (const s of BOTH) tree(s * (4.75 + (b.rng() - .5) * .25), (i - 5) * 8.2 + (s > 0 ? 1.2 : 0) + (b.rng() - .5) * .8, 23 + b.rng() * 3);

// Name board at the west end and stone benches behind the trunks.
{ const z = 46.6, x = -6.4, y = gy(x, z), f = (s => wallFrame(s, .09, x, z)); for (const k of BOTH) addBox(b, x + k * 1.45 - .09, x + k * 1.45 + .09, 0, y + 2.5, z - .09, z + .09, 0x5b4432);
  addBox(b, x - 1.7, x + 1.7, y + 1.35, y + 2.3, z - .07, z + .07, 0x74573d, 0, { bottom: true }); addBox(b, x - 1.85, x + 1.85, y + 2.5, y + 2.6, z - .22, z + .22, 0x4d3a2b, 0, { bottom: true });
  for (const s of ['front', 'back']) { panel(b, f(s), -1.6, 1.6, y + 1.43, y + 2.22, -.012, 0x634a34); signText(b, f(s), '메타세쿼이아길', 0, y + 1.64, .38, { d: .004, hex: 0xe6dfcb, gap: .14 }); } }
for (const [x, z] of [[6.7, 24], [6.7, 3], [-6.7, 12.5], [-6.7, -9]]) { const y = gy(x, z); addBox(b, x - .24, x + .24, y + .36, y + .5, z - .95, z + .95, 0x9d978b, 0, { bottom: true }); for (const k of BOTH) addBox(b, x - .2, x + .2, y - .6, y + .36, z + k * .6 - .14, z + k * .6 + .14, 0x8b857a); }
await finishModel(b, id, { quantum: .002, fine: .7 });
