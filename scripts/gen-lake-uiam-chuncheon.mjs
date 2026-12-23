// Memorial hall for the Ethiopian veterans of the Korean War in Gongjicheon park, Chuncheon.
// Three round halls under layered conical roofs, after the round houses of Ethiopia. +Z is south.
// The plan follows the lobed map footprint; storey heights, openings and finishes are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 6037, emissive: [.8, .62, .36] });
const WALL = '#d9cdb6', BASE = '#9b8f7e', ROOF = '#8a5f3d', TRIM = '#6b4a32', PAVE = '#aaa294';
const F = .5, TAU = Math.PI * 2;
const P = (c, r, a, y) => [c[0] + Math.sin(a) * r, y, c[1] + Math.cos(a) * r];

function hall(c, r, wall, roofH, { n = 28, rows = 1, door = null, hide = () => false, hood = 1.5, tiers = 5 }) {
  K.cyl(c[0], c[1], -5, F, r + .55, r + .55, n, BASE); K.cyl(c[0], c[1], F, F + .5, r + .1, r + .1, n, BASE, { cap: false });
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, x = c[0] + Math.sin(m) * (r + .4), z = c[1] + Math.cos(m) * (r + .4);
    if (hide(x, z)) continue;
    const p = P(c, r, a, 0), q = P(c, r, b, 0), isDoor = door !== null && Math.abs(Math.atan2(Math.sin(m - door), Math.cos(m - door))) < TAU / n * 1.1;
    K.face([p[0], p[2]], [q[0], q[2]], F, w => {
      if (isDoor) { K.q([0, 3, 0], [w, 3, 0], [w, wall, 0], [0, wall, 0], WALL); K.glow([0, 0, -.12], [w, 0, -.12], [w, 3, -.12], [0, 3, -.12], '#c9a878', .6); K.box(0, w, 2.92, 3.1, -.12, .1, TRIM, 'stb'); for (const e of [.05, w / 2, w - .05]) K.box(e - .05, e + .05, 0, 3, -.12, .02, TRIM, 'sew'); }
      else K.windows(w, wall, { cols: 1, rows, hex: WALL, winW: i % 2 ? .5 : .56, sill: rows > 1 ? .3 : .34, head: .2, depth: .22, lit: .45, mull: 1, frame: TRIM, trim: '#c2b195' });
      K.box(-.13, .13, 0, wall, 0, .16, '#c7b89d', 'sew');
      if (rows > 1) K.box(0, w, wall / rows - .14, wall / rows + .16, 0, .14, '#a8744a', 'stb');
      for (let j = 0; j < 3; j++) { const u = (j + .5) * w / 3, y = wall - .52; K.t([u - w / 7, y, .02], [u + w / 7, y, .02], [u, y + .38, .02], '#a8744a'); K.t([u + w / 7, y + .38, .02], [u - w / 7 + w / 3, y + .38, .02], [u + w / 6, y, .02], '#d3a04e'); }
    });
  }
  // layered roof: each course overhangs the one above it
  const y0 = F + wall, R = t => (r + hood) * (1 - t) ** 1.12 * (1 + .34 * t) + .16, Y = t => y0 - .35 + roofH * t ** .92, N = n + 8;
  K.jitter = .1;
  for (let k = 0; k < tiers; k++) for (let i = 0; i < N; i++) {
    const a = (i + k % 2 / 2) / N * TAU, b = (i + 1 + k % 2 / 2) / N * TAU, t0 = k / tiers, t1 = (k + 1) / tiers, o = .12;
    const hi = y => y + .16, s = .86 + (i * 7 % 5) * .05;
    K.q(P(c, R(t0) + o, a, Y(t0)), P(c, R(t0) + o, b, Y(t0)), P(c, R(t1), b, hi(Y(t1))), P(c, R(t1), a, hi(Y(t1))), ROOF, s * (1.02 - .05 * k));
    K.q(P(c, R(t0) + o, a, Y(t0) - .2), P(c, R(t0) + o, b, Y(t0) - .2), P(c, R(t0) + o, b, Y(t0)), P(c, R(t0) + o, a, Y(t0)), '#5f422c', s);
    if (k) K.q(P(c, R(t0) - .1, a, Y(t0) - .1), P(c, R(t0) - .1, b, Y(t0) - .1), P(c, R(t0) + o, b, Y(t0) - .2), P(c, R(t0) + o, a, Y(t0) - .2), '#3f2d20', .8);
    else K.q(P(c, r - .1, a, y0 + .2), P(c, r - .1, b, y0 + .2), P(c, R(0) + o, b, Y(0) - .2), P(c, R(0) + o, a, Y(0) - .2), '#7a5b41', .6);
  }
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, e = P(c, r + hood - .05, a, y0 - .47), g = P(c, r - .1, a, y0 + .02); if (!hide(e[0], e[2])) K.beam(g, e, .13, .15, TRIM, .85, true); }
  K.jitter = .07;
  const t = Y(1) + .1; K.cyl(c[0], c[1], t - .1, t + .5, .42, .3, 10, TRIM); K.cyl(c[0], c[1], t + .5, t + .95, .16, .34, 10, '#b98b45', { cap: false }); K.cyl(c[0], c[1], t + .95, t + 1.4, .34, .08, 10, '#c79a50'); K.cyl(c[0], c[1], t + 1.4, t + 2.3, .06, .02, 6, '#c79a50');
}
const A = [[.5, -2], 6.6], B = [[-7.6, 5], 4.4], C = [[9.2, 1.2], 4.1], inside = (...l) => (x, z) => l.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r);
hall(A[0], A[1], 6.7, 5.7, { n: 32, rows: 2, door: .05, hide: inside(B, C), tiers: 7 });
hall(B[0], B[1], 3.7, 3.9, { n: 22, hide: inside(A), hood: 1.25 });
hall(C[0], C[1], 3.7, 3.7, { n: 20, hide: inside(A), hood: 1.25 });

// entrance: steps, porch on timber posts
K.in(.8, 0, 4.55, 0, () => {
  K.box(-3.1, 3.1, -3, F, 0, 2.2, PAVE, 'sewt'); K.steps(-2.6, 2.6, -.05, F, 2.2, 3.3, '#b7afa1', { n: 3, cheek: .35, skirt: 1.5 });
  for (const x of [-2.6, 2.6]) { K.cyl(x, 1.75, F, F + .5, .3, .26, 10, BASE); K.cyl(x, 1.75, F + .5, F + 3.4, .15, .13, 10, TRIM, { cap: false }); K.box(x - .22, x + .22, F + 1.9, F + 2, 1.5, 2, '#a8744a', 'nsewtb'); }
  K.beam([-3, F + 3.45, 1.75], [3, F + 3.45, 1.75], .2, .26, TRIM, 1, true);
  for (let i = 0; i < 9; i++) K.beam([-2.8 + i * .7, F + 3.95, -.2], [-2.8 + i * .7, F + 3.45, 2.3], .1, .14, TRIM, .9, true);
  for (let k = 0; k < 4; k++) K.box(-3.3, 3.3, F + 4.02 - k * .13, F + 4.12 - k * .13, -.3 + k * .68, .5 + k * .68, ROOF, 'nsewtb', .95 + k % 2 * .1);
  K.box(-1.9, 1.9, F + 3.05, F + 3.35, 1.86, 1.94, '#4e3626', 'nsewtb');
});
// round plaza with radial paving, garden beds, lamps and benches
{
  const c = [2, 14.4], n = 40, rings = [[0, 2.2], [2.2, 4], [4, 5.9], [5.9, 7.2]];
  for (const [i0, i1] of rings) for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; K.q(P(c, i0, a, .02), P(c, i1, a, .02), P(c, i1, b, .02), P(c, i0, b, .02), (i0 === 4 ? i % 4 < 2 : i % 2) ? '#a98a68' : PAVE); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; K.q(P(c, 7.2, a, -3), P(c, 7.2, b, -3), P(c, 7.2, b, .02), P(c, 7.2, a, .02), BASE); }
  for (let k = 0; k < 3; k++) K.cyl(c[0], c[1], .02 + k * .22, .24 + k * .22, 1.7 - k * .4, 1.6 - k * .4, 16, k % 2 ? '#c7b89d' : '#8d8273');
  K.cyl(c[0], c[1], .6, 1.5, .95, .7, 10, '#5a7942');
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU, p = P(c, 6.7, a, 0); if (Math.cos(a) < -.6) continue; K.in(p[0], 0, p[2], a, () => { if (i % 2) { K.box(-.9, .9, .42, .5, -.24, .24, '#8a6440', 'nsewtb'); for (const x of [-.65, .65]) K.box(x - .08, x + .08, 0, .42, -.2, .2, '#8d8577', 'nsew'); } else { K.cyl(0, 0, 0, 3.4, .08, .055, 8, '#4a4038', { cap: false }); K.cyl(0, 0, 3.4, 3.5, .1, .3, 8, '#4a4038'); K.cyl(0, 0, 3.86, 4.1, .34, .05, 8, '#4a4038', { under: true }); for (let j = 0; j < 6; j++) { const u = j / 6 * TAU, v = (j + 1) / 6 * TAU; K.glow([Math.cos(u) * .2, 3.5, Math.sin(u) * .2], [Math.cos(v) * .2, 3.5, Math.sin(v) * .2], [Math.cos(v) * .24, 3.88, Math.sin(v) * .24], [Math.cos(u) * .24, 3.88, Math.sin(u) * .24], '#ffe6b4'); } } }); }
  for (let i = 0; i < 26; i++) { const a = lerp(-2.2, 2.2, i / 25); if (Math.abs(a) < .35) continue; const p = P(c, 7.8, a, 0); K.cyl(p[0], p[2], -1.5, .75, .62, .42, 7, i % 3 ? '#4e6b3a' : '#5d7a42', { off: i }); }
}
for (const [x, z, h] of [[-12.5, 12.5, 6.4], [14.2, 8.6, 5.8], [-14, -3.5, 7]]) K.tree(x, -.4, z, h, h * .3);
await K.save('lake-uiam-chuncheon');
