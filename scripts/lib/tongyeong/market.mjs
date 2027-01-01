// Tongyeong Jungang Market: two shop rows with a covered lane of live fish stalls. x along the lane, z south, turned to the map.
import { createLeveled, addBox, addStrut, tube, lathe, slab, surface, edge, windowGrid, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, placed, banded, lamp } from './kit.mjs';

const X = 25.5, W = 2.6, N = 12, BAY = X * 2 / N, STEEL = 0xb9bec0;
const SIGN = [0x3f6f8c, 0xb35442, 0xd0c6ae, 0x4c7a5a, 0xc79b45, 0x54749a, 0xcfcac0, 0x9c5a6a];
const TUB = 0xa84036;

export const FRAME = { ry: .073 };
export function jungangMarket() {
  const R = createLeveled({ seed: 12, emissive: [1, .84, .56], flat: true }), L = placedL(R, FRAME), { b, d } = L, rng = R.b.rng;
  const row = (s, depth, H, wall, back) => { // s = -1 north row, 1 south row
    const z0 = s * W, z1 = s * (W + depth), lo = Math.min(z0, z1), hi = Math.max(z0, z1);
    const front = s > 0 ? edge([-X, z0], [X, z0], 1) : edge([X, z0], [-X, z0], 1);
    // Upper lane wall, above the shops.
    front.quad(b, 0, front.len, 3.7, 4.1, 0, wall); front.quad(b, 0, front.len, 6.7, H, 0, wall);
    for (let i = 0; i < N; i++) {
      const a = i * BAY, c = a + BAY, k = (i * 5 + (s > 0 ? 3 : 0)) % SIGN.length, p = front.p, D = -3.4;
      front.quad(b, a, a + .22, -2, 3.7, 0, wall); front.quad(b, c - .22, c, -2, 3.7, 0, wall);
      const x0 = a + .22, x1 = c - .22, q = (B, A, C, y0, y1, o, hex, bk = 0) => front.quad(B, A, C, y0, y1, o, hex, bk);
      q(b, x0, x1, 0, 3.0, D, 0xb5afa2); b.pushQuad(0, p(x0, 0, 0), p(x1, 0, 0), p(x1, 0, D), p(x0, 0, D), 0x7c7a75, [0, 1, 0]);
      b.pushQuad(0, p(x0, 0, D), p(x0, 3, D), p(x0, 3, 0), p(x0, 0, 0), 0xa39d90); b.pushQuad(0, p(x1, 0, 0), p(x1, 3, 0), p(x1, 3, D), p(x1, 0, D), 0xa39d90);
      b.pushQuad(0, p(x0, 3, 0), p(x1, 3, 0), p(x1, 3, D), p(x0, 3, D), 0xc6c1b4, [0, -1, 0]);
      front.bar(b, x0, x1, 2.55, 2.68, D + .1, D + .5, 0xffe9c2, GLOW); // tube light
      front.bar(b, x0, x1, 2.95, 3.72, 0, .22, SIGN[k]); // blank sign board
      front.bar(d, x0 + .12, x1 - .12, 3.05, 3.62, .22, .245, k % 2 ? 0xd9d3c4 : 0x3d4a55); front.bar(d, x0, x1, 2.8, 2.95, -.02, .16, 0x9aa0a2);
      // Sloping awning.
      const t = [0xb7c4bd, 0xbfa58f, 0x7f98a5][(i + (s > 0 ? 1 : 0)) % 3];
      b.pushQuad(0, p(x0, 2.9, .22), p(x1, 2.9, .22), p(x1, 2.5, 1.05), p(x0, 2.5, 1.05), t); b.pushQuad(0, p(x0, 2.3, 1.05), p(x0, 2.5, 1.05), p(x1, 2.5, 1.05), p(x1, 2.3, 1.05), t);
      // Counter, tubs of live fish, crates.
      const F = placedL(L, { x: p(0, 0, 0)[0], z: z0, ry: s > 0 ? Math.PI : 0 }), at = m => (s > 0 ? -m : m); // F: x along, z toward the lane
      const lx = m => (s > 0 ? -m : -m);
      const G = (m, y, o) => p(m, y, o);
      if ((i + (s > 0 ? 1 : 0)) % 3 !== 2) for (let u = 0; u < 3; u++) {
        const c0 = G(x0 + .65 + u * 1.25, 0, .55), hex = [TUB, TUB, 0x3f6f8c, 0xc9c6bd][Math.floor(rng() * 4)];
        lathe(b, c0[0], c0[2], [[.4, 0], [.52, .42]], hex, { sides: 8 });
        lathe(b, c0[0], c0[2], [[.49, .36], [0, .37]], 0x7fa3a8, { sides: 8, bucket: GLASS });
        for (let f = 0; f < 4; f++) { const g = rng() * 6.28, m = .12 + rng() * .2, X0 = c0[0] + Math.cos(g) * m, Z0 = c0[2] + Math.sin(g) * m, h = rng() * 3.14, e = .17; d.pushQuad(0, [X0 - Math.cos(h) * e, .385, Z0 - Math.sin(h) * e], [X0 + Math.sin(h) * .05, .39, Z0 - Math.cos(h) * .05], [X0 + Math.cos(h) * e, .385, Z0 + Math.sin(h) * e], [X0 - Math.sin(h) * .05, .39, Z0 + Math.cos(h) * .05], [0x6b7a80, 0xb4bcbc, 0xb98a6a][f % 3], [0, 1, 0]); }
      } else { front.bar(b, x0 + .1, x1 - .1, 0, .75, .02, .85, 0x9fb4bb); for (let u = 0; u < 5; u++) { const g = G(x0 + .5 + u * .72, .76, .45); addBox(d, g[0] - .28, g[0] + .28, .75, .9, g[2] - .3, g[2] + .3, [0xd6d3ca, 0x5d8aa0, 0xc9a24a][u % 3]); addBox(d, g[0] - .22, g[0] + .22, .9, .97, g[2] - .22, g[2] + .22, [0xb98a6a, 0x9aa5a8, 0x8a5a4c][(u + i) % 3]); } }
      front.bar(b, x0 + .3, x1 - .3, 0, 1.9, D + .02, D + .55, [0xc8ccca, 0x6f8b98, 0xb6a98f][i % 3]); // fridge or shelf
      for (let y = 0; y < 3; y++) front.bar(d, x0 + .45, x1 - .45, .45 + y * .5, .49 + y * .5, D + .55, D + .6, 0x5c666b);
      windowGrid(L, front, { s0: a, s1: c, y0: 4.1, y1: 6.7, rows: 1, cols: 2, wall, spandrel: .25, pierW: .35, depth: .1, lit: j => (i * 3 + j) % 7 === 0 });
    }
    // Outer long wall, ends and roof.
    const rear = s > 0 ? edge([X, z1], [-X, z1], 1) : edge([-X, z1], [X, z1], 1), rows = Math.round((H - 3.4) / 3.2);
    rear.quad(b, 0, rear.len, -3, .5, .03, 0x8f897d);
    for (let i = 0; i < N; i++) { const a = i * BAY, c = a + BAY, k = (i * 3 + 1) % SIGN.length; rear.quad(b, a, c, .5, 3.4, 0, back);
      rear.quad(b, a + .3, c - .3, .5, 2.55, .04, i % 3 ? 0x4c5f69 : 0x9aa2a4, i % 3 ? GLASS : 0); rear.bar(b, a + .15, c - .15, 2.65, 3.35, 0, .2, SIGN[k]);
      if (i % 3) for (const m of [.33, .66]) rear.bar(d, a + .3 + (BAY - .6) * m - .03, a + .3 + (BAY - .6) * m + .03, .5, 2.55, .04, .1, 0xcfcfca); else for (let y = 0; y < 7; y++) rear.bar(d, a + .3, c - .3, .6 + y * .28, .63 + y * .28, .04, .07, 0x7f878a);
      if ((i * 7) % 5 < 2) { const g = rear.p(a + 1, 3.6, .35); addBox(b, g[0] - .4, g[0] + .4, 3.6, 4.25, g[2] - .18, g[2] + .18, 0xc9cbc8); } }
    windowGrid(L, rear, { y0: 3.4, y1: H - .3, rows, cols: 20, wall: back, spandrel: .34, pierW: .4, depth: .12, lit: (c, r) => (c * 5 + r * 3) % 9 === 0 });
    rear.quad(b, 0, rear.len, H - .3, H + .6, 0, back);
    for (const e of [-1, 1]) { const f = (s > 0) === (e > 0) ? edge([e * X, z0], [e * X, z1], 1) : edge([e * X, z1], [e * X, z0], 1); f.quad(b, 0, f.len, -3, H + .6, 0, wall);
      for (let r = 0; r < rows; r++) for (const m of [.3, .7]) { f.quad(b, f.len * m - .7, f.len * m + .7, 4.3 + r * 3.2, 5.7 + r * 3.2, .03, r === 0 && m > .5 ? 0xf2dcae : 0x4c5f69, r === 0 && m > .5 ? GLOW : GLASS); f.bar(d, f.len * m - .8, f.len * m + .8, 4.18 + r * 3.2, 4.3 + r * 3.2, 0, .12, 0xcfcfca); f.bar(d, f.len * m - .03, f.len * m + .03, 4.3 + r * 3.2, 5.7 + r * 3.2, .03, .08, 0xcfcfca); }
      for (let k = 0; k < 4; k++) { const g = .8 + (f.len - 1.6) * k / 4, t = (f.len - 1.6) / 4, on = (k + e + s) % 3 === 0; f.quad(b, g + .06, g + t - .06, .2, 2.5, .04, on ? 0xf2dcae : 0x4c5f69, on ? GLOW : GLASS); f.bar(d, g + .06, g + t - .06, 2.0, 2.06, .04, .1, 0xcfcfca); } f.bar(b, .5, f.len - .5, 2.7, 3.5, 0, .25, SIGN[(e + s + 5) % 8]); }
    slab(b, [[-X, lo], [X, lo], [X, hi], [-X, hi]], H, 0x8f9a8c);
    for (const [a, c] of [[lo, lo + .2], [hi - .2, hi]]) { addBox(b, -X, X, H, H + .6, a, c, wall); }
    for (let k = 0; k < 4; k++) { const cx = -18 + k * 12 + s * 2, cz = (lo + hi) / 2; if (k % 2) { addBox(b, cx - 1.6, cx + 1.6, H, H + 2.4, cz - 1.5, cz + 1.5, back); addBox(b, cx - 1.75, cx + 1.75, H + 2.4, H + 2.55, cz - 1.65, cz + 1.65, 0x8f897d); } else { lathe(b, cx, cz, [[.85, H], [.85, H + 1.6], [.2, H + 1.95]], [0x5d86a0, 0xc9a24a][k >> 1], { sides: 12 }); } }
  };
  row(-1, 8, 10.6, 0xc9c2b3, 0xbfb5a3); row(1, 8.5, 7.4, 0xcfcbc1, 0xb3b7b4);
  addBox(b, -X - 1, X + 1, -.6, .04, -W, W, 0x8b8a86); // wet lane
  addBox(d, -X, X, .04, .07, -.1, .1, 0x6c6f70);
  // Arcade: portals, clear curved roof and a raised vent along the ridge.
  const arc = (u, y = 0) => [0, 7.35 + 1.75 * Math.sin(u * Math.PI) + y, -W + W * 2 * u];
  for (let i = 0; i <= N; i++) { const x = -X + i * BAY; tube(b, Array.from({ length: 9 }, (_, k) => { const p = arc(k / 8); return [x, p[1], p[2]]; }), .07, STEEL, { sides: 4 });
    addStrut(b, [x, 7.35, -W], [x, 7.35, W], .045, STEEL); for (const s of [1, -1]) { addStrut(b, [x, 3.8, s * (W - .12)], [x, 7.4, s * (W - .12)], .07, STEEL); addStrut(d, [x, 6.4, s * (W - .1)], [x, 7.35, s * (W - 1.1)], .04, STEEL); }
    addStrut(d, [x, 7.35, 0], [x, 9.05, 0], .035, STEEL); }
  surface(b, (u, v) => { const p = arc(v, .1); return [X + .8 - (X * 2 + 1.6) * u, p[1], p[2]]; }, 1, 8, 0xa3bcc2, GLASS);
  for (let k = 1; k < 8; k++) if (k !== 4) { const p = arc(k / 8, .02); addStrut(d, [-X, p[1], p[2]], [X, p[1], p[2]], .035, STEEL); }
  addBox(b, -X, X, 9.5, 9.62, -.7, .7, 0xc6cac9, 0, { bottom: true }); for (const s of [1, -1]) b.pushQuad(0, [-X, 9.12, s * .55], [X, 9.12, s * .55], [X, 9.52, s * .55], [-X, 9.52, s * .55], 0x7e888b);
  for (let k = 0; k < 24; k++) for (const s of [1, -1]) { const x = -X + 1 + k * 2.12 + (s > 0 ? .6 : 0), y = 5.6; tube(d, [[x, 7.4, s * .9], [x, y + .2, s * .9]], .012, 0x3a3f42, { sides: 3 }); lathe(k % 2 ? d : b, x, s * .9, [[.05, y + .22], [.17, y + .08]], 0x5b6468, { sides: 5 }); lathe(k % 2 ? d : b, x, s * .9, [[.1, y - .06], [.12, y + .06]], 0xffe2a8, { sides: 5, bucket: GLOW }); }
  for (let i = 0; i < N; i += 2) { const x = -X + (i + 1) * BAY; addBox(d, x - .04, x + .04, 5.2, 6.5, -.75, .75, [0x4d7f98, 0xb35442, 0xcaa24c][(i >> 1) % 3]); addStrut(d, [x, 6.5, -.8], [x, 6.5, .8], .03, STEEL); for (const s of [1, -1]) addStrut(d, [x, 6.5, s * .6], [x, 7.35, s * .6], .015, STEEL); }
  // Entrance gates: two posts, a bowed blank sign and a fish over it.
  for (const e of [-1, 1]) {
    const P = placedL(L, { x: e * (X + 1.1), ry: e > 0 ? Math.PI / 2 : -Math.PI / 2 }), g = P.b; // P: x across the lane, z outward
    for (const s of [1, -1]) { addBox(g, s * 3.1 - .32, s * 3.1 + .32, -3, 6.2, -.32, .32, 0xc9cbc6); addBox(g, s * 3.1 - .42, s * 3.1 + .42, -3, .9, -.42, .42, 0x7d8487); addBox(P.d, s * 3.1 - .34, s * 3.1 + .34, 2, 2.12, -.34, .34, 0x3f6f8c); addBox(P.d, s * 3.1 - .34, s * 3.1 + .34, 4, 4.12, -.34, .34, 0x3f6f8c); }
    const n = 10, top = u => 7.6 + 1.05 * Math.cos((u - .5) * Math.PI), bot = u => 5.75 + .35 * Math.cos((u - .5) * Math.PI), px = u => -4 + 8 * u;
    for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; for (const [z, s] of [[.36, 1], [-.36, -1]]) { const a = [px(u), bot(u), z], c = [px(v), bot(v), z], m = [px(v), top(v), z], o = [px(u), top(u), z]; g.pushQuad(0, ...(s > 0 ? [a, c, m, o] : [c, a, o, m]), 0x336b8a); const i = (p, w) => [p[0], p[1] + w, z * 1.06]; g.pushQuad(0, ...(s > 0 ? [i(a, .3), i(c, .3), i(m, -.3), i(o, -.3)] : [i(c, .3), i(a, .3), i(o, -.3), i(m, -.3)]), 0xcfd4d2); }
      g.pushQuad(0, [px(u), top(u), .36], [px(v), top(v), .36], [px(v), top(v), -.36], [px(u), top(u), -.36], 0x336b8a); g.pushQuad(0, [px(u), bot(u), -.36], [px(v), bot(v), -.36], [px(v), bot(v), .36], [px(u), bot(u), .36], 0x336b8a);
      g.pushQuad(GLOW, [px(u), bot(u) + .08, .37], [px(v), bot(v) + .08, .37], [px(v), bot(v) + .2, .37], [px(u), bot(u) + .2, .37], 0xffe2a8); }
    for (const s of [1, -1]) g.pushQuad(0, ...[[s * 4, 7.6, .36], [s * 4, 7.6, -.36], [s * 4, 5.75, -.36], [s * 4, 5.75, .36]], 0x336b8a, [s, 0, 0]);
    const body = Array.from({ length: 9 }, (_, k) => [-1.5 + 3 * k / 8, 9.35 + .12 * Math.sin(k), 0]);
    tube(g, body, t => .02 + .5 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** .8 * (1 - .35 * t), 0x9db0b6, { sides: 8 });
    for (const s of [1, -1]) { g.pushTri(0, [1.35, 9.4, 0], [2.1, 9.4 + s * .55, .02], [1.75, 9.4, 0], 0x7d9299); lathe(P.d, 0, 0, [[0, 0]], 0); addBox(P.d, -1.12, -1.0, 9.42, 9.54, s * .3 - .04, s * .3 + .04, 0x2b2f31); }
    g.pushTri(0, [-.5, 9.75, 0], [.6, 9.7, 0], [.3, 10.25, 0], 0x7d9299); tube(g, [[0, 8.6, 0], [0, 8.95, 0]], .06, STEEL, { sides: 5 });
  }
  return R;
}
