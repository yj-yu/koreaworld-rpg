// Daegu Opera House. Written in the building's own frame: u along the long side (east south east), v to the street side.
import { createLeveled, slab, edge, ribbon, GLOW, GLASS, addBox } from '../leveled-kit.mjs';
import { turn, wallsOf, block, rect, spline, even, smooth, lerp } from './util.mjs';

const TAN = 0xaa8f68, TAN2 = 0x957c59, LINE = 0x8b7656, GREY = 0x8f8f8c, PALE = 0xc9c8c3, DARK = 0x4b4c48, GREEN = 0x37604d, STEEL = 0x9aa09f;
const PIT = 0x3f5150, RED = 0x74412f, CREAM = 0xa8956f, TEAL = 0x6f918b;
export const ANGLE = Math.atan2(24, 82.5);
const top = u => lerp(32, 19.8, smooth((u + 19) / 36));

export function operaHouse() {
  const L = createLeveled({ flat: 'all', matte: { rough: .7, metal: .05 } }), { b, d } = L;
  // Tall hall in tan panels: two side walls falling in one long wave towards the lobby.
  const U0 = -35, U1 = 19.5, V0 = -9, V1 = 22, N = 22, us = Array.from({ length: N + 1 }, (_, i) => i < 3 ? lerp(U0, -19, i / 2) : lerp(-19, U1, (i - 2) / (N - 2)));
  for (const [v, s] of [[V0, -1], [V1, 1]]) {
    const base = u => u < -16 ? (s > 0 ? 12 : 0) : 13.5, w = v - s * .9;
    for (let i = 0; i < N; i++) {
      const a = us[i], c = us[i + 1], A = top(a), C = top(c);
      const y = base((a + c) / 2);
      b.pushQuad(0, [a, y, v], [c, y, v], [c, C, v], [a, A, v], TAN, [0, 0, s]);
      b.pushQuad(0, [a, A, v], [c, C, v], [c, C, w], [a, A, w], PALE, [0, 1, 0]);
      const f = u => u < -14 ? 30.6 : u < 1.5 ? 22.5 : 17.6, r = f((a + c) / 2);
      if (Math.min(A, C) > r) b.pushQuad(0, [a, r, w], [c, r, w], [c, C, w], [a, A, w], TAN2, [0, 0, -s]);
    }
    // Diamond joints, cut off at the wave.
    for (const dir of [1, -1]) for (let k = -46; k < 70; k += 3.6) {
      const run = []; for (let u = U0; u <= U1; u += .9) { const y = dir > 0 ? (u - k) * .8 + 13 : (k - u) * .8 + 13; if (y > base(u) + .2 && y < top(u) - .15) run.push(u); }
      if (run.length < 2) continue; const y = u => dir > 0 ? (u - k) * .8 + 13 : (k - u) * .8 + 13, a = run[0], c = run.at(-1);
      ribbon(b, [[a, y(a), v + s * .03], [c, y(c), v + s * .03]], .1, LINE);
    }
  }
  // Round front above the lobby roof.
  const front = spline([[U1, V0], [24, -1], [25.2, 6.5], [24, 14], [U1, V1]], 4);
  for (let i = 0; i + 1 < front.length; i++) {
    const e = edge(front[i], front[i + 1], 1), g = edge(front[i], front[i + 1], -1);
    e.quad(b, 0, e.len, 13.8, 19.8, 0, TAN); g.quad(b, 0, g.len, 17.6, 19.8, .7, TAN2);
    b.pushQuad(0, e.p(0, 19.8), e.p(e.len, 19.8), e.p(e.len, 19.8, -.7), e.p(0, 19.8, -.7), PALE, [0, 1, 0]);
    const q = k => 14 + 5.6 * Math.abs((k + 8) % 4 - 2) / 2;
    for (const k of [0, 1, 2, 3]) ribbon(b, [e.p(0, q(i + k), .03), e.p(e.len, q(i + k + 1), .03)], .1, LINE);
  }
  // Roof steps between the side walls and the stage tower faces.
  const W0 = V0 + .9, W1 = V1 - .9;
  slab(b, rect(U0 + .8, -14.8, W0, W1), 30.6, DARK); slab(b, rect(-14, 1.5, W0, W1), 22.5, 0x5f6157);
  slab(b, [[2.3, W0], ...front.map(([u, v]) => [u - .6, Math.min(W1, Math.max(W0, v))]), [2.3, W1]], 17.6, 0x655f52);
  const face = (u, y0, y1, hex, n) => b.pushQuad(0, [u, y0, W0], [u, y0, W1], [u, y1, W1], [u, y1, W0], hex, [n, 0, 0]);
  const cap = (u0, u1, y) => b.pushQuad(0, [u0, y, W0], [u1, y, W0], [u1, y, W1], [u0, y, W1], PALE, [0, 1, 0]);
  face(-14, 22.5, 31.6, TAN, 1); face(-14.8, 30.6, 31.6, TAN2, -1); cap(-14.8, -14, 31.6);
  face(1.5, 22.5, 24.4, TAN2, -1); face(2.3, 17.6, 24.4, TAN, 1); cap(1.5, 2.3, 24.4);
  b.pushQuad(0, [U0, 0, V0], [U0, 0, V1], [U0, 32, V1], [U0, 32, V0], TAN, [-1, 0, 0]);
  face(U0 + .8, 30.6, 32, TAN2, 1); cap(U0, U0 + .8, 32);
  for (let k = -5; k < 9; k++) for (const s of [1, -1]) { const v = V0 + 1 + k * 3.8, a = Math.max(W0, v), c = Math.min(W1, v + 11.4); if (c - a < 1) continue; const y = q => s > 0 ? 22.5 + (q - v) * .8 : 31.6 - (q - v) * .8; ribbon(b, [[-13.96, y(a), a], [-13.96, y(c), c]], .1, LINE); }
  // North wing with a green roof, and the low loading side to the north west.
  block(b, [[-16.6, -26.5], [21, -26.5], [21, V0], [-16.6, V0]], 0, 14.4, GREY, GREEN, { parapet: .8, skip: [2] });
  block(b, rect(-38, -16.6, -24, V0), 0, 8.5, GREY, 0x777871, { skip: [1, 2] });
  addBox(b, 14, 17.5, 13.6, 17, -21, -16, PALE);
  for (let u = -14; u < 20; u += 3.4) addBox(d, u, u + 1.4, 9.4, 11.2, -26.56, -26.5, 0x3a4446);
  for (const y of [4.8, 9.6]) ribbon(b, [[-16.6, y, -26.54], [21, y, -26.54]], .12, 0x6d6e6b);
  // White box with a rust red rim and the grey service front on the street side.
  block(b, rect(-39, -15, 21.5, 30.6), 11, 18, PALE, GREEN, { parapet: 3.2, rim: .6 });
  for (const [p, q] of [[[-39.05, 30.65], [-14.95, 30.65]], [[-39.05, 21.5], [-39.05, 30.65]], [[-14.95, 21.5], [-14.95, 30.65]]]) {
    ribbon(b, [[p[0], 17.75, p[1]], [q[0], 17.75, q[1]]], .5, 0xa8492f);
  }
  ribbon(b, [[-39.05, 14.5, 30.66], [-39.05, 18, 30.66]], .5, 0xa8492f, { across: [1, 0, 0] });
  for (let u = -36; u < -18; u += .75) ribbon(d, [[u, 13.2, 30.64], [u, 16, 30.64]], .3, 0x9b9c99, { across: [1, 0, 0] });
  block(b, rect(-39, -14, 21.5, 33.6), 0, 12.6, GREY, 0x7d7e78, { parapet: .5 });
  for (const y of [2.1, 4.2, 6.3, 8.4, 10.5]) ribbon(b, [[-39, y, 33.64], [-14, y, 33.64]], .07, 0x70706d);
  for (let u = -36; u < -15; u += 3) ribbon(b, [[u, .4, 33.64], [u, 12.2, 33.64]], .07, 0x70706d, { across: [1, 0, 0] });
  for (const [u, w, h] of [[-36.5, 4.4, 4], [-29, 4.4, 4], [-20, 1.8, 2.3]]) { b.pushQuad(0, [u, 0, 33.66], [u + w, 0, 33.66], [u + w, h, 33.66], [u, h, 33.66], 0x5a5d5c, [0, 0, 1]); for (let y = .4; y < h; y += .4) ribbon(d, [[u, y, 33.69], [u + w, y, 33.69]], .05, 0x7b7e7c); }
  // Stair part between the service front and the lobby, behind the yellow entrance canopy.
  block(b, [[-14, V1], [9, V1], [9, 28], [-14, 28]], 0, 12.6, 0xa9a59a, 0x7c5b45, { parapet: .9, skip: [0, 1] });
  for (let i = 0; i < 6; i++) { const u = -13 + i * 3.6; b.pushQuad(GLASS, [u, .5, 28.05], [u + 2.9, .5, 28.05], [u + 2.9, 7.4, 28.05], [u, 7.4, 28.05], 0x40514f, [0, 0, 1]); }
  const wave = k => { const t = k / 10; return [lerp(27.6, 34.6, t), 9 + 1.5 * Math.sin(t * Math.PI * 1.15) - t * .6]; };
  for (let k = 0; k < 10; k++) { const [v0, y0] = wave(k), [v1, y1] = wave(k + 1); b.pushQuad(0, [-13.6, y0, v0], [9.6, y0, v0], [9.6, y1, v1], [-13.6, y1, v1], 0xb9a640); b.pushQuad(0, [-13.6, y0 - .22, v0], [9.6, y0 - .22, v0], [9.6, y1 - .22, v1], [-13.6, y1 - .22, v1], 0x8f8238); }
  for (let u = -13; u < 10; u += 2.8) ribbon(d, Array.from({ length: 11 }, (_, k) => { const [v, y] = wave(k); return [u, y - .3, v]; }), .22, 0x8c8f88);
  for (let u = -12; u < 10; u += 7) addBox(b, u, u + .3, 0, 9.6, 33.2, 33.5, STEEL);
  // Glass lobby round the corner: lit hall behind, balconies and cream columns, then the frame.
  const plan = spline([[9, 32.2], [18, 31], [26.5, 26.8], [33, 18], [36.6, 7], [36.8, -6], [34.6, -21]], 6), M = 30, P = even(plan, M), H = 13.4;
  const inn = even(plan.map(([u, v]) => [lerp(20, u, .9), lerp(0, v, .9)]), M);
  const lit = GLOW;
  for (let i = 0; i < M; i++) {
    const g = edge(inn[i], inn[i + 1], -1), e = edge(P[i], P[i + 1], -1);
    g.quad(b, 0, g.len, .2, H, 0, PIT, lit);
    for (const [y, h] of [[3.4, 1.05], [6.9, 1.05], [10.4, 1.05]]) g.bar(b, 0, g.len, y, y + h, .1, 1.5, i % 9 < 6 ? RED : CREAM);
    if (i % 3 === 0) { const p = g.p(0, 0, 1.75); addBox(b, p[0] - .32, p[0] + .32, 0, H, p[2] - .32, p[2] + .32, CREAM); }
    e.quad(b, 0, e.len, 0, .45, 0, GREY);
    ribbon(b, [e.p(0, .4, .05), e.p(0, H, .05)], i % 5 ? .14 : .3, STEEL, { across: [e.dx, 0, e.dz] });
    for (const y of [2.2, 4, 5.8, 7.6, 9.4, 11.2]) ribbon(y === 4 || y === 7.6 || y === 11.2 ? b : d, [e.p(0, y, .04), e.p(e.len, y, .04)], .1, STEEL);
    ribbon(d, [e.p(e.len / 2, .4, .03), e.p(e.len / 2, H, .03)], .06, STEEL, { across: [e.dx, 0, e.dz] });
  }
  // Doors on the plaza side and one plain event banner.
  for (const i of [17, 18, 19, 20]) { const e = edge(P[i], P[i + 1], -1); e.bar(b, .1, e.len - .1, 2.5, 2.75, 0, 1.5, STEEL); for (const t of [.25, .5, .75]) e.bar(d, e.len * t - .04, e.len * t + .04, 0, 2.5, .05, .12, 0xd0d0cc); }
  { const e = edge(P[8], P[10], -1); e.quad(b, .3, e.len - .3, 1.6, 11.6, .32, 0xcfccbd); e.quad(b, .3, e.len - .3, 8.9, 11.6, .35, 0x5f6b45); e.quad(b, 1, e.len - 1, 3.4, 5.4, .35, 0x7a4a55); }
  // Thin roof plate well out over the glass.
  const rim = even(spline([[7.2, 32.4], [8, 34.4], [18.5, 33.6], [28, 29], [35.2, 19.2], [39, 7.6], [39.2, -6.5], [36.8, -22]], 5), 34), R = [[21, -22], [19.4, V0], [9, V1], ...rim];
  for (let i = 0; i + 1 < rim.length; i++) { const e = edge(rim[i], rim[i + 1], -1); e.quad(b, 0, e.len, 13.75, 14.2, 0, 0xa3a5a2); }
  slab(b, R, 14.2, GREEN); slab(b, R, 13.75, 0xaaa89f, { down: true });
  for (let i = 0; i + 1 < rim.length; i++) { const e = edge(rim[i], rim[i + 1], -1); b.pushQuad(0, e.p(0, 14.23), e.p(e.len, 14.23), e.p(e.len, 14.23, -1.6), e.p(0, 14.23, -1.6), 0x9fa19c, [0, 1, 0]); }
  // Tall glass blade at the north end of the lobby, leaning out at the head.
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) {
    const u = (k, y) => lerp(22, 40 + (y > 13 ? (y - 13) * .45 : 0), k / 8), y0 = j * 17.5 / 7, y1 = y0 + 2.5, m = .06;
    b.pushQuad(GLASS, [u(i, y0) + m, y0 + m, -23], [u(i + 1, y0) - m, y0 + m, -23], [u(i + 1, y1) - m, y1 - m, -23], [u(i, y1) + m, y1 - m, -23], [TEAL, 0x67877f, 0x7a9a92][(i * 5 + j * 3) % 3], [0, 0, 1]);
  }
  b.pushQuad(0, [22, 0, -23.12], [40, 0, -23.12], [42, 17.5, -23.12], [22, 17.5, -23.12], 0x5e7a74, [0, 0, -1]);
  b.pushQuad(0, [22, 17.5, -23.12], [42, 17.5, -23.12], [42, 17.5, -23], [22, 17.5, -23], STEEL, [0, 1, 0]);
  ribbon(b, [[40, 0, -23.06], [40, 13, -23.06], [42, 17.5, -23.06]], .25, STEEL, { across: [0, 0, 1] });
  // Foot below the ground for the slope along the street.
  wallsOf(b, [[-39, 33.6], [-39, -24], [-16.6, -26.5], [21, -26.5], [34.6, -21], ...P.slice().reverse().filter((_, i) => i % 5 === 0), [-14, 33.6]], -3, .02, 0x6f6e6a);
  turn(L, ANGLE);
  return L;
}
