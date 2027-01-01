// Memorial hall for the Ethiopian veterans of the Korean War in Gongjicheon park, Chuncheon: three domes clad in
// dark standing seam metal on a pale stone base, the larger one behind a curved entrance canopy. +Z is south.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 6037, emissive: [.8, .72, .5], rough: .6, metal: .2 });
const STONE = '#c4c2bb', SHELL = '#4b4846', BROWN = '#5d463a', SEAM = '#34302e', COPPER = '#8a5a3a', GLASS = '#3e5054', TAU = Math.PI * 2;
const P = (c, r, a, y) => [c[0] + Math.sin(a) * r, y, c[1] + Math.cos(a) * r];
const A = [[.8, -3.2], 7.4], B = [[-7.6, 4.4], 5.9], C = [[9, -.3], 4.7], inside = (...l) => (x, z) => l.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r - .1);
const DOOR = .35;

/** Ring of quads between two radii, coloured from brown at the foot to weathered grey above, with raised seams. */
function shell(c, n, rows, hide, tone) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2;
    for (let k = 1; k < rows.length; k++) {
      const [r0, y0] = rows[k - 1], [r1, y1] = rows[k], q = P(c, (r0 + r1) / 2, m, 0); if (hide(q[0], q[2])) continue;
      const g = [P(c, r0, a, y0), P(c, r0, b, y0), P(c, r1, b, y1), P(c, r1, a, y1)], s = .9 + (i * 7 % 5) * .05;
      if (r1 < .05) K.t(g[0], g[1], g[2], SHELL, s); else K.q(...g, tone(k), s);
      const w = .035 / Math.max(r0, .5), v = .035 / Math.max(r1, .5); if (r1 > .3) K.q(P(c, r0 + .05, a - w, y0), P(c, r0 + .05, a + w, y0), P(c, r1 + .05, a + v, y1 + .02), P(c, r1 + .05, a - v, y1 + .02), SEAM, 1.1);
    }
  }
}
const dome = (R, y0, h, n = 7, bulge = .62) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [R * Math.max(0, 1 - t ** 1.95) ** bulge, y0 + h * t]; });
function base(c, r, n, hide) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, q = P(c, r, (a + b) / 2, 0); if (hide(q[0], q[2])) continue;
    K.q(P(c, r, a, -5), P(c, r, b, -5), P(c, r, b, .02), P(c, r, a, .02), '#8d8a84');
    for (let k = 0; k < 2; k++) K.q(P(c, r, a + .004, .03 + k * .6), P(c, r, b - .004, .03 + k * .6), P(c, r, b - .004, .6 + k * .6), P(c, r, a + .004, .6 + k * .6), STONE, .93 + (i * 5 + k * 3) % 4 * .04);
    K.q(P(c, r + .1, a, 1.2), P(c, r + .1, b, 1.2), P(c, r - .5, b, 1.24), P(c, r - .5, a, 1.24), '#d3d1ca'); K.q(P(c, r + .1, a, 1.1), P(c, r + .1, b, 1.1), P(c, r + .1, b, 1.2), P(c, r + .1, a, 1.2), '#aaa8a1');
  }
}
/** Coiled finial with a tapering rod. */
const spire = (c, y) => { K.cyl(c[0], c[1], y - .15, y + .25, .34, .3, 8, SHELL); for (let i = 0; i < 4; i++) K.cyl(c[0], c[1], y + .22 + i * .2, y + .4 + i * .2, .3 - i * .035, .27 - i * .035, 8, i % 2 ? '#a06c45' : COPPER); K.cyl(c[0], c[1], y + 1, y + 2.5, .09, .015, 6, COPPER, { cap: false }); };

// main hall: brown clad wall, clerestory band under the great dome
{
  const hide = inside(B, C), [c, R] = A;
  base(c, R, 32, hide); shell(c, 32, [[R - .15, 1.2], [R - .2, 4.7]], (x, z) => hide(x, z) || Math.abs(Math.atan2(x - c[0], z - c[1]) - DOOR) < .26, () => BROWN);
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU, g = [P(c, R - .5, a, 4.7), P(c, R - .5, b, 4.7), P(c, R - .5, b, 5.75), P(c, R - .5, a, 5.75)]; if (i % 3 === 0) K.q(...g, GLASS); else K.glow(...g, '#b9c2ae', .38 + K.rng() * .15); K.q(P(c, R - .46, a - .008, 4.7), P(c, R - .46, a + .008, 4.7), P(c, R - .46, a + .008, 5.75), P(c, R - .46, a - .008, 5.75), SEAM);
    K.q(P(c, R - .5, a, 4.7), P(c, R - .1, a, 4.65), P(c, R - .1, b, 4.65), P(c, R - .5, b, 4.7), SHELL); K.q(P(c, R - .5, b, 5.75), P(c, R - .5, a, 5.75), P(c, R + .12, a, 5.68), P(c, R + .12, b, 5.68), SEAM); K.q(P(c, R + .12, a, 5.68), P(c, R + .12, b, 5.68), P(c, R + .02, b, 5.98), P(c, R + .02, a, 5.98), SHELL, 1.15); }
  shell(c, 32, dome(R + .02, 5.98, 6.1, 7, .58), () => false, () => SHELL); spire(c, 12.05);
}
// side halls: tall domes springing straight from the stone base
for (const [c, R, H, Y] of [[...B, 6.6, 9.55], [...C, 5.6, 8.55]]) { const hide = inside(A); base(c, R, 26, hide); shell(c, 26, [[R - .15, 1.2], ...dome(R - .15, 3, H, 7)], hide, k => k === 1 ? BROWN : k === 2 ? '#524640' : SHELL); spire(c, Y); }

// granite portal, glazed doors, broad curved canopy with the hall's name and a row of plain pennants
K.in(A[0][0], 0, A[0][1], DOOR, () => {
  const z = A[1] + .75;
  K.box(-2.5, 2.5, -3, .06, A[1] - .8, z + 2.6, '#b7b2a8', 'sewt');
  for (const s of [-1, 1]) K.box(s * 1.95 - .3, s * 1.95 + .3, 0, 3.7, z - 1.1, z, STONE, 'sew'); K.box(-2.25, 2.25, 3.05, 3.75, z - 1.1, z + .01, STONE, 'sb');
  for (let i = 0; i < 4; i++) { const a = -1.65 + i * .825; for (const [y0, y1] of [[.1, 2.35], [2.45, 3.05]]) K.glow([a + .04, y0, z - .3], [a + .785, y0, z - .3], [a + .785, y1, z - .3], [a + .04, y1, z - .3], '#c5c8b2', .42); K.box(a - .04, a + .04, 0, 3.05, z - .32, z - .22, '#d6d9d8', 'sew'); } K.box(-1.65, 1.65, 2.35, 2.45, z - .32, z - .22, '#d6d9d8', 'stb'); for (const x of [-.12, .12]) K.box(x - .025, x + .025, .8, 1.7, z - .2, z - .14, '#eceeed', 'sew');
  const RC = 11.5, cz = z + 1.75 - RC, H = .5, n = 16, Q = (t, r, y) => [Math.sin(t) * r, y, cz + Math.cos(t) * r];
  for (let i = 0; i < n; i++) { const a = lerp(-H, H, i / n), b = lerp(-H, H, (i + 1) / n); K.q(Q(a, RC, 3.75), Q(b, RC, 3.75), Q(b, RC, 4.85), Q(a, RC, 4.85), '#4d423d'); K.q(Q(b, RC - 3.2, 3.8), Q(b, RC, 3.75), Q(a, RC, 3.75), Q(a, RC - 3.2, 3.8), '#8a8986', .75); K.q(Q(a, RC, 4.85), Q(b, RC, 4.85), Q(b, RC - 3.2, 4.8), Q(a, RC - 3.2, 4.8), SHELL); }
  for (const t of [-H, H]) K.q(Q(t, RC - 3, 3.75), Q(t, RC, 3.75), Q(t, RC, 4.85), Q(t, RC - 3, 4.85), '#4d423d');
  [...'에티오피아한국전참전기념관'].forEach((ch, i) => { const t = (i - 6) * .054; K.in(Math.sin(t) * (RC + .06), 0, cz + Math.cos(t) * (RC + .06), t, () => K.sign(ch, 0, 4.2, .5, 0, '#eceae4', { weight: .1 })); });
  K.box(-2.9, 2.9, 3.98, 4.04, z + 1.74, z + 1.76, '#c9c6bf', 's');
  const flags = ['#c23b32', '#e8e4da', '#2f5fa8', '#d9b23c', '#3d8a4f'];
  for (let i = 0; i < 15; i++) { const t = lerp(-H + .03, H - .03, i / 14); K.in(Math.sin(t) * (RC - .15), 4.85, cz + Math.cos(t) * (RC - .15), t, () => { K.box(-.018, .018, 0, .95, -.018, .018, '#e4e5e3', 'nsew'); K.q([.02, .5, 0], [.42, .4, .1], [.42, .75, .1], [.02, .88, 0], flags[i * 3 % 5]); }); }
  for (const x of [-3.4, -1, 1, 3.4]) K.glow([x - .14, 3.73, z + .7], [x + .14, 3.73, z + .7], [x + .14, 3.73, z + .98], [x - .14, 3.73, z + .98], '#fff0cf');
});
// forecourt strip, low stone planters, three flagpoles
K.prism([[-15, 6], [-12, 11.6], [-3, 11.9], [9, 9.2], [17, 5], [17, -4], [9, -8], [-6, -12.5], [-13, -4]], -5, .03, '#aaa59b');
for (const [x, z, r] of [[-13.8, 3.4, .25], [15.4, 6.4, -.35]]) K.in(x, 0, z, r, () => { K.box(-2.2, 2.2, -1, .6, -.7, .7, STONE, 'nsewt'); K.box(-2, 2, .6, 1.05, -.5, .5, '#5f7b45', 'nsewt'); });
for (let i = 0; i < 3; i++) { const x = 11.5 + i * 1.3, z = 8.2 - i * .5; K.cyl(x, z, 0, 9.5, .07, .04, 6, '#d9dbd9', { cap: false }); K.cyl(x, z, 0, .3, .25, .22, 8, STONE); }
for (const [x, z, h] of [[17.6, -4.5, 6.4], [-16.6, -1.6, 7]]) K.tree(x, -.4, z, h, h * .3);
await K.save('lake-uiam-chuncheon');
