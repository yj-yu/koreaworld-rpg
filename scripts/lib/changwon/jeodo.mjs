// Old Jeodo island bridge: 170 m long, 3 m wide red steel truss footbridge with a glass walk in the middle.
import { addBox, addStrut, addPolyFrustum, GLASS, GLOW } from '../leveled-kit.mjs';
import { column, turn } from './giwa.mjs';

const RED = 0x9f3a2b, RED2 = 0x8c3226, CONC = 0xaaa79f, GRAN = 0xb3aea4, STEEL = 0x8f9698;
export const LEN = 171, SHIFT = 20, deckY = t => 5.6 + t * .0304, ANGLE = 123.86;

export function jeodo(L) {
  const { b, d } = L, X = t => t - SHIFT, W = 2.25, P = (t, z, y) => [X(t), deckY(t) + y, z];
  // Height of the top chord over the deck: two arched trusses with a low open span between them.
  const A = [0, 62], M = [62, 109], C = [109, 171], N = 10, arch = u => 4.6 + 3 * Math.sin(Math.PI * u);
  const line = (k, t0, z0, y0, t1, z1, y1, r, hex = RED) => addStrut(k, P(t0, z0, y0), P(t1, z1, y1), r, hex);
  for (const [t0, t1] of [A, C]) {
    const s = (t1 - t0) / N, top = i => arch(i / N), at = i => t0 + i * s;
    for (const z of [-W, W]) {
      for (let i = 0; i < N; i++) {
        line(b, at(i), z, -.55, at(i + 1), z, -.55, .24);
        if (i > 0 && i < N - 1) line(b, at(i), z, top(i), at(i + 1), z, top(i + 1), .22);
        if (i > 0) line(b, at(i), z, -.5, at(i), z, top(i), .13);
        if (i > 0 && i < N - 1) { const up = i < N / 2; line(b, at(i), z, up ? top(i) : -.5, at(i + 1), z, up ? -.5 : top(i + 1), .12, RED2); }
        if (i > 0) for (const y of [-.45, top(i)]) addBox(d, X(at(i)) - .42, X(at(i)) + .42, deckY(at(i)) + y - .34, deckY(at(i)) + y + .34, z - .2, z + .2, RED2, 0, { bottom: true });
      }
      line(b, at(0), z, -.55, at(1), z, top(1), .26); line(b, at(N), z, -.55, at(N - 1), z, top(N - 1), .26);
    }
    // Cross frames overhead, with a deeper lattice at both ends.
    for (let i = 1; i < N; i++) {
      line(b, at(i), -W, top(i), at(i), W, top(i), .13);
      if (i < N - 1) { line(b, at(i), -W, top(i), at(i + 1), W, top(i + 1), .07, RED2); line(d, at(i), W, top(i), at(i + 1), -W, top(i + 1), .07, RED2); }
      for (const z of [-1, 1]) line(d, at(i), z * W, top(i) - 1, at(i), z * (W - 1), top(i), .07, RED2);
    }
    for (const i of [1, N - 1]) { line(b, at(i), -W, top(i) - .9, at(i), W, top(i) - .9, .12); for (let j = 0; j < 4; j++) line(d, at(i), -W + j * W / 2, top(i) - (j % 2 ? .9 : 0), at(i), -W + (j + 1) * W / 2, top(i) - (j % 2 ? 0 : .9), .05, RED2); }
    // Blank name panel over the way in.
    const e = t0 === 0 ? 1 : N - 1, x = X(at(e)), o = t0 === 0 ? -.3 : .18, y = deckY(at(e)) + top(e) - .95; addBox(b, x + o, x + o + .12, y, y + .85, -1.5, 1.5, 0xd8d3c6, 0, { bottom: true });
  }
  // Middle span: low trusses beside an open deck.
  const n = 10, s = (M[1] - M[0]) / n;
  for (const z of [-W, W]) for (let i = 0; i < n; i++) {
    const p = M[0] + i * s, q = p + s; line(b, p, z, -.55, q, z, -.55, .24); line(b, p, z, 1.45, q, z, 1.45, .17); line(b, p, z, -.5, p, z, 1.45, .1); line(b, p, z, i % 2 ? 1.45 : -.5, q, z, i % 2 ? -.5 : 1.45, .09, RED2);
    line(b, p, z, -.55, q, z, -1.7 - .5 * Math.sin(Math.PI * (i + .5) / n), .1, RED2); line(b, p, z, -1.7 - .5 * Math.sin(Math.PI * i / n), q, z, -1.7 - .5 * Math.sin(Math.PI * (i + 1) / n), .16);
  }
  // Floor: steel plates at the sides, clear panels down the middle for 80 m.
  const G0 = 45, G1 = 125, seg = 3;
  for (let t = 0; t < LEN; t += seg) {
    const y0 = deckY(t), y1 = deckY(t + seg), q = (z0, z1, dy, hex, k = b, bucket = 0, n1 = 1) => k.pushQuad(bucket, [X(t), y0 + dy, z0], [X(t + seg), y1 + dy, z0], [X(t + seg), y1 + dy, z1], [X(t), y0 + dy, z1], hex, [0, n1, 0]);
    const glass = t >= G0 && t < G1;
    if (glass) { q(-1.65, -.85, 0, 0x7d7a74); q(.85, 1.65, 0, 0x7d7a74); q(-.85, .85, 0, 0x8fb4bd, b, GLASS); q(-1.65, -.85, -.12, 0x6f4037, b, 0, -1); q(.85, 1.65, -.12, 0x6f4037, b, 0, -1);
      for (const x of [0, 1.5]) addBox(d, X(t + x) - .04, X(t + x) + .04, y0 + .0304 * x + .002, y0 + .0304 * x + .02, -.85, .85, 0xc3c7c6); for (let i = 0; i < 3; i++) { const u = t + .5 + i, z = -.6 + ((i * 7 + t * 5) % 12) / 10; addBox(d, X(u) - .05, X(u) + .05, deckY(u) + .01, deckY(u) + .025, z - .05, z + .05, 0xc8d6de, GLOW); } }
    else { q(-1.65, 1.65, 0, 0x8b8074); q(-1.65, 1.65, -.12, 0x6f4037, b, 0, -1); for (let i = 1; i < 6; i++) { const u = t + i * .5; addBox(d, X(u) - .02, X(u) + .02, deckY(u) + .002, deckY(u) + .01, -1.65, 1.65, 0x6d645b); } }
    line(b, t, -W, -.55, t, W, -.55, .12, RED2); if (t % 2 === 0) line(d, t, -W, -.6, t + seg, W, -.6, .06, RED2);
    for (const z of [-1.65, 1.65]) { // hand rails and light line
      b.pushQuad(0, [X(t), y0, z], [X(t), y0 + .16, z], [X(t + seg), y1 + .16, z], [X(t + seg), y1, z], RED2, [0, 0, -Math.sign(z)]);
      line(b, t, z, 1.15, t + seg, z, 1.15, .045, 0xc9ccca); line(d, t, z, .8, t + seg, z, .8, .02, 0xc9ccca); line(d, t, z, .45, t + seg, z, .45, .02, 0xc9ccca); for (const u of [0, 1.5]) line(d, t + u, z, 0, t + u, z, 1.15, .035, 0xc9ccca);
      if (t % 6 === 0) addBox(b, X(t) + .4, X(t) + 2.2, y0 + 1.02 + .03, y0 + 1.09 + .03, z - .02, z + .02, 0xdfe6ea, GLOW, { bottom: true });
    }
    for (const z of [-W - .12, W + .12]) if (t % 12 === 0 && t < LEN - 3) addBox(d, X(t) - .12, X(t) + .12, y0 - .5, y0 - .3, z - .1, z + .1, 0xdfe6ea, GLOW, { bottom: true });
  }
  // Concrete piers and abutments; feet go well below the water line.
  for (const t of [62, 109]) {
    const y = deckY(t), x = X(t); addBox(b, x - 1, x + 1, y - 2.05, y - .95, -3.3, 3.3, CONC, 0, { bottom: true });
    for (const z of [-2.1, 2.1]) addPolyFrustum(b, { cx: x, cz: z, y0: -11, y1: y - 2.05, r0: 1.05, r1: .8, sides: 12, hex: CONC, capTop: false }); addBox(b, x - .5, x + .5, y - 6, y - 5, -2, 2, CONC, 0, { bottom: true });
    addBox(b, x - 2.2, x + 2.2, -11, -5.6, -4, 4, 0x918e86); for (const z of [-W, W]) addBox(d, x - .4, x + .4, y - .95, y - .72, z - .3, z + .3, STEEL);
  }
  // Mainland end: stone block, wide stair of keys down to the path.
  const y = deckY(0), n0 = 33, r = y / n0, x0 = X(0);
  addBox(b, x0 - 2, x0 + .6, -4, y - .02, -2.9, 2.9, GRAN);
  for (let i = 0; i < n0; i++) { const a = x0 - 2 - i * .34; addBox(b, a - .34, a, -2.5, y - (i + 1) * r, -1.9, 1.9, i % 2 ? 0xc9c5bb : 0xbab5aa, 0); if (i % 7 !== 2 && i % 7 !== 6) addBox(d, a - .3, a - .04, y - (i + 1) * r, y - (i + 1) * r + .012, -.2, 1.9, 0x3a3b3d); }
  for (const z of [-2.15, 2.15]) { const x1 = x0 - 2 - n0 * .34; for (let i = 0; i < 8; i++) { const a = x0 - 2 - (i + 1) * n0 * .34 / 8, h = y - i * y / 8 + .1; addBox(b, a, a + n0 * .34 / 8, -3, h, z - .25, z + .25, GRAN); }
    addStrut(b, [x0 - 2, y + 1.05, z], [x1, 1.05, z], .05, RED); addStrut(d, [x0 - 2, y + .55, z], [x1, .55, z], .03, RED); for (let i = 0; i <= 8; i++) { const f = i / 8; addStrut(i % 4 ? d : b, [x0 - 2 - n0 * .34 * f, y - y * f - .2, z], [x0 - 2 - n0 * .34 * f, y - y * f + 1.05, z], .045, RED); }
    addBox(b, x1 - .45, x1 + .45, -3, 1.9, z * 1.18 - .45, z * 1.18 + .45, GRAN); addPolyFrustum(b, { cx: x1, cz: z * 1.18, y0: 1.95, y1: 2.5, r0: .26, r1: .2, sides: 8, hex: 0xe5e4da, bucket: GLOW }); }
  // Island end.
  const x2 = X(LEN), y2 = deckY(LEN); addBox(b, x2 - .6, x2 + 7, y2 - 9, y2 - .02, -2.9, 2.9, GRAN);
  for (const z of [-2.5, 2.5]) { addStrut(b, [x2 + .3, y2 + 1.1, z], [x2 + 6.8, y2 + 1.1, z], .05, RED); for (let i = 0; i < 5; i++) addStrut(d, [x2 + .4 + i * 1.6, y2, z], [x2 + .4 + i * 1.6, y2 + 1.1, z], .04, RED); }
  // Look-out platform beside the mainland end.
  addBox(b, x0 - 1.8, x0 + 5, y - .35, y - .02, 2.9, 8.6, 0x8b7a68, 0, { bottom: true }); for (const [x, z] of [[-1.2, 8], [4.4, 8], [4.4, 3.4]]) column(b, x0 + x, z, -4, y - .3, .2, RED, 8);
  for (const [p, q] of [[[-1.7, 8.5], [4.9, 8.5]], [[4.9, 8.5], [4.9, 2.9]], [[-1.7, 8.5], [-1.7, 2.9]]]) { for (const h of [.4, .75, 1.1]) addStrut(h > 1 ? b : d, [x0 + p[0], y + h, p[1]], [x0 + q[0], y + h, q[1]], h > 1 ? .045 : .02, 0xc9ccca); for (let i = 0; i <= 4; i++) addStrut(d, [x0 + p[0] + (q[0] - p[0]) * i / 4, y, p[1] + (q[1] - p[1]) * i / 4], [x0 + p[0] + (q[0] - p[0]) * i / 4, y + 1.1, p[1] + (q[1] - p[1]) * i / 4], .035, 0xc9ccca); }
  for (let i = 0; i < 9; i++) addBox(d, x0 - 1.8 + i * .75, x0 - 1.78 + i * .75, y - .02, y - .005, 2.9, 8.6, 0x5d5146);
  turn(L, ANGLE);
}
