// Yangyang Hajodae: hexagonal pavilion on the rock headland, the lone pine on its pinnacle and the small white lighthouse on the outer rock.
import { C, Kit, glazing, hash, hexPavilion, isMain, mul, noise } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(1998), ry = -1.457, base = 22.1, c = Math.cos(ry), s = Math.sin(ry), SEA = -base;
  const M = (X, Z) => [X * c - Z * s, X * s + Z * c]; // east, south metres to model axes
  const T = (x, z) => { const X = x * c + z * s, Z = -x * s + z * c; return Math.max(1, 19.7 - .475 * X - .03 * Math.abs(Z) - .004 * X * X * (X > 0 ? -1 : 1)) - base; };
  // The floor of the pavilion is 5.4 m above the model datum, so that the lighthouse rock can reach the sea.
  k.t.y = 5.4;
  hexPavilion(k, { pr: 2.8, er: 4.5, floor: 1.6, stilt: 1.12, h: 2.75, roofH: 1.9, plaque: 1.5, open: [1], stoneR: 4, finial: .75 });
  k.skirt(0, 0, a => 6.1 + 1.1 * noise(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 3), T, { out: 8.5, n: 44, rings: 6, seed: 21, jag: 1.7, rockAt: 1.15, deep: 1.3 });
  k.rock(4.2, -.3, 4.6, 1.35, 1.9, 1.2, mul(C.rock, 1.05), 41, 5, 10); k.rock(-1.6, -.35, 6.3, 1.5, .6, 1.2, mul(C.rock, 1.15), 43, 3, 9);
  // Granite blocks breaking out of the seaward slope
  [[5.8, -3, 1.6], [7.2, 1, 2.1], [6.2, 4.2, 1.6], [3.4, -6.4, 1.8], [9.6, -3.4, 2.7], [10.4, 2.8, 2.9], [8, 6.8, 2.4], [1.5, 7.4, 1.6], [12.6, .2, 2.6], [5.6, -8.4, 2.4], [14.4, 4.6, 2.5]].forEach(([X, Z, q], i) => { const [x, z] = M(X, Z), d = Math.hypot(X, Z); k.rock(x, Math.min(-.4, T(x, z) * (d > 8.5 ? .72 : .12)) - .4, z, q, q * .95, q * .85, mul(C.rock, .85 + .35 * hash(i, 4)), i * 5 + 2, 4, 9); });
  // The old pine alone on its rock pinnacle, seaward of the pavilion
  const [px, pz] = M(15.5, -4.5), R = [.55, 1.35, 1.7, 2.3, 2.7, 3.5, 4.6], Y = [-1.6, -1.9, -3.4, -5.4, -7.6, -10.4, -14.5], N = 12, pt = (i, j) => { const a = i % N / N * Math.PI * 2, q = R[j] * (.78 + .5 * hash(i % N, j, 9)); return [px + Math.cos(a) * q, Y[j] + (j ? .5 * noise(i % N * .8, j * 1.7, 2) : 0), pz + Math.sin(a) * q]; };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const col = () => mul(k.v(C.rock, .14), j % 2 ? .82 : 1.12), [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; k.face([a, b, d], col()); k.face([a, d, e], col()); }
  k.face(Array.from({ length: N }, (_, i) => pt(N - i, 0)), C.grass);
  k.pine(px, -1.7, pz, { h: 5.4, lean: 2.1, dir: -2.4 + 1.2, r: .24, pads: 11, spread: 2.7, seed: 6, sink: .4 });
  [[-6.2, -4.6, 7.6, 3], [-5.6, 5.4, 8.6, 11], [2.6, 7.6, 6.6, 17]].forEach(([X, Z, h, seed]) => { const [x, z] = M(X, Z); k.pine(x, Math.max(-.2, T(x, z)), z, { h, lean: 1.5, dir: seed, r: .24, pads: 9, spread: 2.5, seed, sink: 1 }); });
  // Brown timber rail on the cliff side
  const F = []; for (let a = -1.35; a <= 1.4; a += .3) F.push(M(Math.cos(a) * 5.3, Math.sin(a) * 5.3)); F.forEach(([x, z], i) => { k.post(x, z, [[-.3, .07], [1.05, .065]], 6, [.13, .06, .04], { cap: true }); if (i) for (const y of [.45, .85]) k.beam([F[i - 1][0], y, F[i - 1][1]], [x, y, z], .07, .06, [.15, .07, .045], { end: false }); });
  // Lighthouse rock, 73 m east and 35 m south
  const [lx, lz] = M(71.4, 35.2);
  k.at(lx, 0, lz, -ry, () => {
    const B = SEA + 9.5, W = [.8, .8, .77], blue = [.05, .06, .07];
    k.skirt(0, 0, a => 6.6 + 1.4 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 7), () => SEA - .8, { out: 9, n: 34, rings: 6, seed: 33, jag: 2.3, rockAt: 1.4, deep: 1, y: B, top: C.rock });
    for (let i = 0; i < 9; i++) { const a = i * .72, r = 9.5 + 3 * hash(i, 8); k.rock(Math.cos(a) * r, SEA + .8 + 1.9 * hash(i, 3), Math.sin(a) * r, 2.6, 2.6, 2.2, mul(C.rock, .75 + .3 * hash(i, 5)), i * 7, 3, 8); }
    k.box(-4.6, 4.4, B - 1.4, B + .15, -4.2, 4.6, mul(C.stone, 1.1), { lo: .7, skip: 'b' });
    // low white parapet, open to the west
    for (const [x0, x1, z0, z1] of [[-4.6, 4.4, -4.2, -3.95], [-4.6, 4.4, 4.35, 4.6], [4.15, 4.4, -3.95, 4.35], [-4.6, -4.35, -3.95, -1.2], [-4.6, -4.35, 1.2, 4.35]]) { k.box(x0, x1, B + .15, B + 1.05, z0, z1, W, { lo: .75, skip: 'b' }); k.box(x0 - .05, x1 + .05, B + 1.05, B + 1.13, z0 - .05, z1 + .05, mul(W, 1.05), { skip: '' }); }
    k.post(1, 0, [[B + .1, 1.75, .8], [B + .7, 1.72], [B + .72, 1.45, .9], [B + 7.2, 1.12], [B + 7.25, 1.14, .75]], 20, W);
    k.post(1, 0, [[B + 7, 1.12, .7], [B + 7.35, 1.75, .8], [B + 7.55, 1.78]], 20, W, { cap: true });
    k.box(-.6, -.2, B + .15, B + 2.25, -.5, .5, W, { skip: 'be' }); k.face([[-.61, B + .2, -.36], [-.61, B + .2, .36], [-.61, B + 2.05, .36], [-.61, B + 2.05, -.36]], blue);
    for (const [y, a] of [[3.2, Math.PI], [5.2, Math.PI], [4.2, .4]]) { const r = 1.45 - y * .045 + .02, u = [Math.cos(a), Math.sin(a)], P = (w, v) => [1 + u[0] * r - u[1] * w, B + v, u[1] * r + u[0] * w]; k.face([P(.22, y), P(-.22, y), P(-.22, y + .6), P(.22, y + .6)], [.05, .07, .08], { glow: true }); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6, P = (t, r, y) => [1 + Math.cos(t) * r, B + y, Math.sin(t) * r]; k.beam(P(a, 1.68, 7.5), P(a, 1.68, 8.5), .05, .05, W, { end: false }); for (const y of [8, 8.5]) k.beam(P(a, 1.68, y), P(b, 1.68, y), .045, .045, W, { end: false }); }
    k.post(1, 0, [[B + 7.5, .85, .8], [B + 8.05, .85]], 12, W); for (let i = 0; i < 8; i++) k.at(1, 0, 0, i * Math.PI / 4, () => { const w = .33; k.face([[-w, B + 8.05, .8], [w, B + 8.05, .8], [w, B + 9.15, .8], [-w, B + 9.15, .8]], [.35, .42, .4], { glow: true }); k.box(-w - .03, -w + .03, B + 8.05, B + 9.15, .76, .84, W, { skip: 'btn' }); });
    k.post(1, 0, [[B + 9.12, 1.02, .8], [B + 9.25, 1.02], [B + 9.7, .5, 1.05], [B + 9.85, .16], [B + 10.05, .17], [B + 10.15, .04], [B + 11.1, .02]], 12, W);
  });
  void glazing; console.log(k.count()); await k.save('pavilion-yangyang-hajodae');
}
