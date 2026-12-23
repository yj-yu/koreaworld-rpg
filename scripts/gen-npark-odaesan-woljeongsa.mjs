// Woljeongsa one pillar gate, the first stretch of the fir avenue behind it and the visitor boards beside the path.
// node scripts/gen-npark-odaesan-woljeongsa.mjs && node scripts/regional-landmarks/gangwon/finish.mjs npark-odaesan-woljeongsa
import { mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, giwaRoof, signboard, lattice, save, isMain, tris } from './gen-pyeongchang-woljeongsa-pagoda.mjs';
import { ground, along, path3 } from './gen-ranch-pyeongchang-daegwallyeong.mjs';

const { PI, cos, sin, min, max, abs } = Math;
const RY = 1.74, BASE = 637.8;

function gate(b) {
  const red = '#873526', green = '#3f7660', H = 4.7, X = 2.75;
  block(b, 0, -2, 0, 9.4, 2.28, 4.6, '#a19a8c'); for (let i = 0; i < 6; i++) for (const s of [1, -1]) block(b, -3.92 + i * 1.57, -1.9, s * 2.42, 1.54, 2.1, .3, tint('#a8a193', .85 + .25 * abs(sin(i * 3.1 + s)))); for (let i = 0; i < 2; i++) for (const s of [1, -1]) block(b, 0, -1, s * (2.72 + i * .34), 4.4, 1.18 - i * .15, .34, '#b0a99b');
  for (const s of [-1, 1]) { const x = s * X; lathe(b, x, 0, [[.2, .95], [.5, .92], [.78, .62], [.82, .5]], '#99917f', 10, { smooth: false }); lathe(b, x, 0, [[.78, .47], [2.4, .5], [H + .5, .42]], red, 14);
    for (const z of [-1.25, 1.25]) { lathe(b, x, z, [[.25, .36], [.6, .3]], '#99917f', 8, { smooth: false }); lathe(b, x, z, [[.55, .17], [H - .5, .15]], red, 8); bar(b, [x, H - .9, z], [x, H - .9, 0], .12, green); bar(b, [x, 2.4, z], [x, 2.4, 0], .09, green); }
    // Carved wing board where the beam meets the post
    for (const q of [-1, 1]) { const P = [[0, 0], [1.05, .62], [.85, .8], [0, .8]].map(([u, v]) => [x + q * (.4 + u), H - 1.1 + v, 0]); for (const z of [-.08, .08]) { const p = P.map(v => [v[0], v[1], z]); b.pushQuad(0, ...(q * z > 0 ? p : p.reverse()), z ? '#4d8a70' : green); } } }
  block(b, 0, H - .3, 0, 2 * X + 2.2, .5, .34, green, 0, { bottom: true }); block(b, 0, H + .2, 0, 2 * X + 2.5, .22, .85, '#b8653a', 0, { bottom: true });
  for (const s of [-1, 1]) for (const f of [frame(b), frame(b, 0, 0, 0, PI)]) { for (const [u, w, c] of [[2, .1, '#d9cda6'], [1.74, .07, '#b4502f'], [1.52, .05, '#d9cda6']]) f.pushQuad(0, ...[[-w, -.27], [w, -.27], [w, .17], [-w, .17]].map(([p, y]) => [s * u + p, H + y, .18]), c); }
  // Dense brackets spreading toward the eaves on both faces
  for (let i = 0; i < 8; i++) { const x = -3.5 + i; for (let t = 0; t < 4; t++) { const y = H + .44 + t * .27, l = .8 + t * .62; block(b, x, y, 0, .15, .17, l + .5, t & 1 ? '#4d8a70' : '#35664f', 0, { bottom: true }); for (const s of [-1, 1]) { const z = s * (.28 + t * .3); block(b, x, y + .02, z, .72, .14, .13, green, 0, { bottom: true }); for (const q of [-1, 1]) block(b, x + q * .29, y + .16, z, .14, .08, .17, '#c98a4a'); b.pushTri(0, ...(s > 0 ? [0, 1, 2] : [1, 0, 2]).map(k => [[x - .07, y, s * (l / 2 + .25)], [x + .07, y, s * (l / 2 + .25)], [x, y + .12, s * (l / 2 + .5)]][k]), '#d9cda6'); } } }
  for (const s of [-1, 1]) { block(b, 0, H + 1.5, s * 1.35, 8.4, .22, .22, green, 0, { bottom: true }); b.pushQuad(0, ...(s > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2]).map(k => [[-3.9, H + .42, s * .2], [3.9, H + .42, s * .2], [3.9, H + 2.7, s * .9], [-3.9, H + 2.7, s * .9]][k]), '#b99a72'); }
  giwaRoof(b, { ex: 5.3, ez: 3.35, gx: 5.3, eave: H + 1.42, ridge: H + 3.9, lift: .42, pitch: .42, rafters: .5, overhang: 1.6, gable: '#7a4a33' });
  // Rain boards under the gables
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -1.8 + i * .45, h = 2.1 * (1 - abs(z) / 3.4), q = [[s * 4.72, H + .35 + abs(z) * .15, z - .21], [s * 4.72, H + .35 + abs(z) * .15, z + .21], [s * 4.72, H + 1.3 + h, z + .21], [s * 4.72, H + 1.3 + h, z - .21]]; b.pushQuad(0, ...(s > 0 ? q.reverse() : q), i % 2 ? '#80402c' : '#74382a'); }
  signboard(frame(b, 0, H + .5, 1.72), 3.1, .95, 5);
  // Painted scroll fringe under the beam and pale turned bosses on the four side posts
  for (const f of [frame(b), frame(b, 0, 0, 0, PI)]) for (let i = 0; i < 10; i++) { const x = -2.05 + i * .455; f.pushQuad(0, [x - .2, H - .62, .1], [x + .2, H - .62, .1], [x + .2, H - .3, .1], [x - .2, H - .3, .1], ['#c8772f', '#3b6f9a', '#cfae4a', '#3f8a6c'][i % 4]); f.pushTri(0, [x - .16, H - .62, .1], [x, H - .84, .1], [x + .16, H - .62, .1], ['#3b6f9a', '#c8772f', '#3f8a6c', '#b4502f'][i % 4]); }
  for (const s of [-1, 1]) for (const z of [-1.25, 1.25]) for (const y of [2.55, H - .95]) lathe(b, s * X, z, [[y, .16], [y + .16, .3], [y + .36, .27], [y + .56, .13]], '#cdbfa8', 8);
}

function fir(b, x, z, y, h, seed) {
  const r = mulberry32(seed), lx = (r() - .5) * .6, lz = (r() - .5) * .6, R = .3 + h * .0135, g = ['#26402a', '#2f4d30', '#223a28', '#38573a'], bark = ['#6b5f52', '#75685a', '#5f554b'][seed % 3];
  const at = t => [x + lx * t, y + h * t, z + lz * t];
  lathe(b, x, z, [[y - 1.6, R * 1.6], [y + .25, R * 1.32], [y + 1.3, R * 1.05], [y + h * .5, R * .7, R * .7, lx * .5, lz * .5], [y + h * .97, .05, .05, lx, lz]], bark, 8);
  const N = 11, t0 = .3 + r() * .08;
  for (let k = 0; k < N; k++) { const t = t0 + (1 - t0) * k / N, p = at(t), w = (1 - t) ** .75 * h * .15 * (k < 2 ? .7 : 1) + .35, n = 8, off = r() * 7, up = h * (1 - t0) / N * 1.45;
    for (let i = 0; i < n; i++) { const a = off + i / n * 2 * PI, l = w * (.72 + r() * .5), d = l * (.28 + r() * .2), T = [p[0] + cos(a) * l, p[1] - d, p[2] + sin(a) * l], V = s => [p[0] + cos(a + s * PI / n) * l * .42, p[1] + up * .12, p[2] + sin(a + s * PI / n) * l * .42], c = tint(g[(i + k) % 4], .8 + r() * .5 + t * .25), top = [p[0], min(p[1] + up, y + h), p[2]];
      b.pushTri(0, V(1), T, top, c); b.pushTri(0, T, V(-1), top, tint(c, .82)); } }
}

function boards(b, G) { // visitor boards beside the path, no lettering
  const post = '#5a4433';
  for (const [x, z, r, w, h] of [[5.6, 4.6, -.35, .7, 1.7], [6.3, 1.2, -.2, 1.2, .75]]) { const f = frame(b, x, G(x, z) + .1, z, r); if (w < 1) { block(f, 0, -.6, 0, w, h + .8, .16, post, 0); block(f, 0, .5, .09, w - .16, .9, .02, '#7f9a72'); block(f, 0, 1.5, .09, w - .16, .12, .02, '#d8d0b8'); }
    else { for (const s of [-1, 1]) block(f, s * .45, -.6, 0, .1, 1.3, .1, post); f.pushQuad(0, [-w / 2, .65, .28], [w / 2, .65, .28], [w / 2, 1.15, -.28], [-w / 2, 1.15, -.28], '#cfd3c4'); f.pushQuad(0, [w / 2, .6, .28], [-w / 2, .6, .28], [-w / 2, 1.1, -.28], [w / 2, 1.1, -.28], post); } }
}

if (isMain(import.meta.url)) {
  const g0 = ground(37.72422, 128.598744, 120, BASE), C = cos(RY), S = sin(RY), G = (x, z) => g0(x * C + z * S, -x * S + z * C), root = painted(61), b = frame(root), rnd = mulberry32(3);
  gate(b); boards(b, G);
  const way = along([[-1, 14], [0, 2], [1, -12], [5, -22], [13.6, -34], [26.6, -52]], 2.6); path3(b, G, way.filter(p => p[1] > 3.2), 4.2, '#a08c6c', .2); path3(b, G, way.filter(p => p[1] < -2.6), 4.2, '#a08c6c', .2);
  let k = 0; for (let z = -11; z > -52; z -= 6.6) for (const s of [-1, 1]) { const c = way.reduce((a, p) => abs(p[1] - z) < abs(a[1] - z) ? p : a), x = c[0] + s * (4.2 + rnd() * 1.4 + (z < -18 ? 1.8 : 0)), zz = z + (rnd() - .5) * 3; fir(b, x, zz, G(x, zz), 24 + rnd() * 9, 11 + k++); }
  // Low rope rail on wooden posts beside the path
  for (const s of [-1, 1]) { let last; for (const p of way) { if (p[1] > -6) continue; if (way.indexOf(p) % 2) continue; const x = p[0] + s * 2.45, y = G(x, p[1]); lathe(b, x, p[1], [[y - .6, .08], [y + .85, .075], [y + .9, .02]], '#7a6248', 6); const t = [x, y + .72, p[1]]; if (last) { const m = [(last[0] + t[0]) / 2, (last[1] + t[1]) / 2 - .14, (last[2] + t[2]) / 2]; bar(b, last, m, .025, '#b7a57f'); bar(b, m, t, .025, '#b7a57f'); } last = t; } }
  console.log(tris(root)); await save(root, 'npark-odaesan-woljeongsa');
}
