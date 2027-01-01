// Export industry tower at the Gwangpyeong rotary, Gumi. Published: 40 m tall,
// 18 m across, 1976, a pointed spire over a hexagonal turtle shaped base of red
// brick, a shaft in three parts. From an aerial view and the shadow it throws:
// six white curved ribs (one 16 degrees north of east), brick faces behind a
// white rim, a stout lower shaft up to a shoulder near 10 m, a slim tapering
// spire, a round pale court and three low curved walls. Rib curve, joints,
// wall height, plate and lamps are estimated.
import { createLeveled, lathe, ribbon } from '../leveled-kit.mjs';
import { flood, prism } from './parts.mjs';

const RAD = Math.PI / 180, CON = 0xd3d1c9, CON2 = 0xbdbab0, BRICK = [0x84604b, 0x7d5945, 0x8a6650], STONE = 0xc4c1b8;
const dir = a => [Math.cos(a), Math.sin(a)];
export const wallsAt = [[43, 92], [163, 220], [281, 342]]; // degrees, east to south
export const wallR = 14.6;

export function gumi() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .6], matte: { rough: .82, metal: 0 } }), { b, d } = L;
  const A = i => (-16 + 60 * i) * RAD;
  // Court: pale middle, greyer outer ring, kerb down into the slope.
  lathe(b, 0, 0, [[13.9, -4], [13.9, .16], [13.6, .16]], 0xa9a69c, { sides: 40, hard: false });
  lathe(b, 0, 0, [[13.6, .16], [12, .17]], 0x9d9b92, { sides: 40 });
  lathe(b, 0, 0, [[12, .17], [12, .26], [5, .27]], 0xc0bdb3, { sides: 40 });
  for (let i = 0; i < 36; i++) { const [x, z] = dir(i * 10 * RAD), p = r => [x * r, .285, z * r]; ribbon(d, [p(6.6), p(11.95)], .035, 0x97948a, { across: [-z, 0, x] }); }
  for (const r of [8.4, 10.2]) for (let i = 0; i < 48; i++) { const p = k => { const [x, z] = dir(k * 7.5 * RAD); return [x * r, .285, z * r]; }; const [x, z] = dir((i + .5) * 7.5 * RAD); ribbon(d, [p(i), p(i + 1)], .035, 0x97948a, { across: [x, 0, z] }); }

  // Brick shell: upright foot, white rim, sloping faces.
  const ring = r => Array.from({ length: 6 }, (_, i) => dir(A(i)).map(v => v * r));
  const r0 = ring(6.6), r1 = ring(5.65), r2 = ring(1.6), Y = [-3, 1.15, 1.35, 3.75];
  const face = (p, q, y0, y1, hex, up) => p.forEach((_, i) => { const j = (i + 1) % 6, [x, z] = dir(A(i + .5)); b.pushQuad(0, [p[i][0], y0, p[i][1]], [q[i][0], y1, q[i][1]], [q[j][0], y1, q[j][1]], [p[j][0], y0, p[j][1]], typeof hex === 'number' ? hex : hex[i % 3], [x * (1 - up), up, z * (1 - up)]); });
  face(r0, r0, Y[0], Y[1], BRICK, 0); face(r0, r0, Y[1], Y[2], STONE, 0); face(r0, r1, Y[2], Y[2] + .04, CON, 1); face(r1, r2, Y[2] + .04, Y[3], BRICK, .8);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, [nx, nz] = dir(A(i + .5)), side = [-nz, 0, nx];
    const at = (s, t) => { const k = [0, 1].map(n => (r1[i][n] + (r1[j][n] - r1[i][n]) * s) * (1 - t) + (r2[i][n] + (r2[j][n] - r2[i][n]) * s) * t); return [k[0] + nx * .012, Y[2] + .055 + (Y[3] - Y[2] - .04) * t, k[1] + nz * .012]; };
    for (let c = 1; c < 13; c++) { const t = c / 14; ribbon(d, [at(.02, t), at(.98, t)], .025, 0xa88c7e); }
    for (let c = 0; c < 9; c++) for (let k = 1; k < 7; k++) { const s = (k + (c % 2 ? .25 : -.25)) / 7; if (s > .06 && s < .94) ribbon(d, [at(s, c / 14), at(s, (c + 1) / 14)], .025, 0xa88c7e, { across: side }); }
    const w = (s, y) => [r0[i][0] + (r0[j][0] - r0[i][0]) * s + nx * .012, y, r0[i][1] + (r0[j][1] - r0[i][1]) * s + nz * .012];
    for (let c = 0; c < 5; c++) ribbon(d, [w(.06, .42 + c * .15), w(.94, .42 + c * .15)], .02, 0xa88c7e);
    const f = A(i + .5); flood(b, Math.cos(f) * 7.4, Math.sin(f) * 7.4, .27);
  }

  // Six ribs: one curve from the court up into the lower shaft.
  const P = [[8.9, .55], [8, .95], [6.8, 1.65], [5.4, 2.55], [4.15, 3.6], [3.2, 4.9], [2.6, 6.4], [2.25, 8], [2.12, 9.75]];
  const I = [[8.7, -1.2], [7.6, -.4], [6.3, .6], [4.9, 1.5], [3.4, 2.5], [2.2, 3.6], [1.2, 5], [.9, 8], [.9, 9.75]];
  for (let i = 0; i < 6; i++) {
    const [x, z] = dir(A(i)), p = ([r, y], s, w) => [x * r - z * s * w, y, z * r + x * s * w], W = k => .56 - k * .012;
    for (let k = 0; k + 1 < P.length; k++) {
      const [a, c, e, f] = [P[k], P[k + 1], I[k], I[k + 1]], w0 = W(k), w1 = W(k + 1), dy = c[1] - a[1], dr = a[0] - c[0], l = Math.hypot(dy, dr);
      b.pushQuad(0, p(a, -1, w0), p(c, -1, w1), p(c, 1, w1), p(a, 1, w0), CON, [x * dy / l, dr / l, z * dy / l]);
      for (const s of [-1, 1]) b.pushQuad(0, p(e, s, w0), p(f, s, w1), p(c, s, w1), p(a, s, w0), k < 1 ? CON2 : 0xcac8bf, [-z * s, 0, x * s]);
      if (k > 1) for (const s of [-1, 1]) { const q = v => { const u = p(v, s, w0 * .62); return [u[0] + x * .012 * dy / l, u[1] + .012 * dr / l, u[2] + z * .012 * dy / l]; }; ribbon(d, [q(a), q(c)], .03, 0xa3a097, { across: [-z, 0, x] }); }
    }
    b.pushQuad(0, p([8.9, -1.2], -1, .56), p(P[0], -1, .56), p(P[0], 1, .56), p([8.9, -1.2], 1, .56), CON2, [x, 0, z]);
  }
  // Core between the ribs and the shoulder on top of them.
  prism(b, ring(1.75), 3, 9.75, 0x9f9c93, { top: false });
  const star = (r, k) => Array.from({ length: 12 }, (_, i) => dir(A(i / 2)).map(v => v * r * (i % 2 ? k : 1)));
  prism(b, ring(2.45), 9.75, 10.2, CON, { bottom: true }); prism(b, ring(2.1), 10.2, 10.45, CON2);
  // Spire: fluted, two more parts with a joint ring between them, then the point.
  const tiers = [[10.45, 1.12, 24.6, .8], [25, .72, 37, .38]];
  for (const [y0, a, y1, c] of tiers) {
    const n = 3;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, p = star(a + (c - a) * t0, .74), q = star(a + (c - a) * t1, .74), h0 = y0 + (y1 - y0) * t0, h1 = y0 + (y1 - y0) * t1;
      p.forEach((v, i) => { const j = (i + 1) % 12, m = [p[j][1] - v[1], 0, v[0] - p[j][0]]; b.pushQuad(0, [v[0], h0, v[1]], [q[i][0], h1, q[i][1]], [q[j][0], h1, q[j][1]], [p[j][0], h0, p[j][1]], CON, m); });
      if (k) { const o = star((a + (c - a) * t0) * 1.01, .74); o.forEach((v, i) => ribbon(d, [[v[0], h0, v[1]], [o[(i + 1) % 12][0], h0, o[(i + 1) % 12][1]]], .05, 0xa3a097)); }
    }
  }
  prism(b, ring(.98), 24.6, 25, CON2, { bottom: true });
  lathe(b, 0, 0, [[.5, 36.9], [.5, 37.25], [.28, 37.5], [.03, 40]], CON, { sides: 10 });
  // Low curved walls round the court.
  for (const [f, t] of wallsAt) {
    const n = 9, R = wallR, o = R + .45, H = 1.25;
    for (let k = 0; k < n; k++) {
      const [u, v] = [k, k + 1].map(m => dir((f + (t - f) * m / n) * RAD)), m = dir((f + (t - f) * (k + .5) / n) * RAD), q = (c, r, y) => [c[0] * r, y, c[1] * r];
      b.pushQuad(0, q(u, R, -3), q(u, R, H), q(v, R, H), q(v, R, -3), STONE, [-m[0], 0, -m[1]]);
      b.pushQuad(0, q(u, o, -3), q(u, o, H), q(v, o, H), q(v, o, -3), 0xaaa79d, [m[0], 0, m[1]]);
      b.pushQuad(0, q(u, R - .06, H), q(u, o + .06, H), q(v, o + .06, H), q(v, R - .06, H), CON, [0, 1, 0]);
      ribbon(d, [q(u, R - .06, H - .05), q(v, R - .06, H - .05)], .1, CON); ribbon(d, [q(u, o + .06, H - .05), q(v, o + .06, H - .05)], .1, CON);
      ribbon(d, [q(u, R - .012, .2), q(u, R - .012, H - .1)], .03, 0x96938a, { across: [-u[1], 0, u[0]] });
    }
    for (const a of [f, t]) { const c = dir(a * RAD), s = a === f ? -1 : 1; b.pushQuad(0, [c[0] * R, -3, c[1] * R], [c[0] * R, H, c[1] * R], [c[0] * o, H, c[1] * o], [c[0] * o, -3, c[1] * o], CON2, [-c[1] * s, 0, c[0] * s]); }
  }
  return { L };
}
