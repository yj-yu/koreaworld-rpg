// Observatory on the hill of Gyeongcheondae, Sangju, above the Nakdong river.
// Place, roof outline and direction: aerial view and OpenStreetMap (ODbL). Form and colours:
// photograph on korean.visitkorea.or.kr. Estimated: storey heights and the sides away from the camera.
import { createLeveled, lathe, ribbon } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

const WHITE = 0xd3d2cc, PINK = 0xb5a092, GAP = 0x4d443e, TILE = 0x3c3b41, STONE = 0xa8a39b, GLASS = [0x35504c, 0x3f5e58, 0x2f4744];

export function build() {
  const L = createLeveled({ flat: 'all', seed: 9, matte: { rough: .7, metal: 0 } }), { b, d } = L, A = Math.PI / 4, H = A / 2;
  const F = frame(0, 0, 1, 0), at = (k, r, y) => F.p(r * Math.cos(k * A), y, r * Math.sin(k * A));
  const out = k => [Math.cos((k + .5) * A), 0, Math.sin((k + .5) * A)];
  // Face k between two corners at radius r: f runs 0..1 along it.
  const on = (k, r, f, y, o = 0) => { const p = at(k, r, y), q = at(k + 1, r, y), n = out(k); return p.map((v, i) => v + (q[i] - v) * f + n[i] * o); };
  const quad = (B, k, r, f0, f1, y0, y1, hex, o = 0) => F.quad(B, [on(k, r, f0, y0, o), on(k, r, f1, y0, o), on(k, r, f1, y1, o), on(k, r, f0, y1, o)], hex, out(k));
  const flat = (k, r0, r1, y0, y1, hex, up) => F.quad(b, [at(k, r0, y0), at(k + 1, r0, y0), at(k + 1, r1, y1), at(k, r1, y1)], hex, [0, up, 0]);
  const R = 5.15, OUT = 6.4;

  for (let k = 0; k < 8; k++) {
    // Terrace of three steps all round.
    for (const [r, y0, y1, n] of [[7.9, -2, .17, 7.5], [7.5, .17, .34, 7.1], [7.1, .34, .5, 4.9]]) { quad(b, k, r, 0, 1, y0, y1, STONE); flat(k, r, n, y1, y1, 0xb7b2a9, 1); }

    // Ground floor: wide windows, two faces with doors.
    const door = k === 0 || k === 2 || k === 5;
    quad(b, k, R - .15, 0, 1, .5, 4, WHITE);
    const win = (B, f0, f1, y0, y1, cols, bars, tint) => {
      quad(b, k, R - .15, f0, f1, y0, y1, GLASS[(k + tint) % 3], .04);
      for (let c = 0; c <= cols; c++) { const f = f0 + (f1 - f0) * c / cols; quad(c % cols ? B : b, k, R - .15, f - .009, f + .009, y0, y1, 0xdddcd6, .09); }
      for (const y of [y0, ...bars, y1]) quad(y === y0 || y === y1 ? b : B, k, R - .15, f0, f1, y - .035, y + .035, 0xdddcd6, .09);
    };
    if (door) { win(b, .12, .46, .55, 3.55, 1, [2.95], 1); win(d, .54, .9, .6, 3.55, 2, [1.35, 2.95], 2); } else win(d, .13, .87, .6, 3.55, 3, [1.35, 2.95], 0);
    // First floor.
    quad(b, k, R - .15, 0, 1, 4, 7.7, WHITE);
    if (k % 3 === 0) { win(d, .16, .36, 5.05, 6.7, 2, [], 2); win(d, .5, .88, 5.05, 6.7, 2, [6.05], 1); } else win(d, .12, .88, 5.05, 6.7, 3, [6.05], k);
    // Top floor under a brown band.
    quad(b, k, R - .15, 0, 1, 7.7, 11.2, WHITE); quad(b, k, R - .15, .06, .94, 10.1, 11.2, 0x8c7768, .05); quad(d, k, R - .15, .06, .94, 10.62, 10.66, 0x6b5a4e, .07);
    win(d, .12, .88, 8.7, 10, 3, [9.6], k + 1);

    // Two balconies: white slab, sloping brackets, stone boards between posts.
    for (const y of [3.75, 7.35]) {
      flat(k, R - .2, OUT - .1, y, y, 0xbdbbb4, -1); quad(b, k, OUT, 0, 1, y, y + .55, WHITE); quad(b, k, OUT - .12, 0, 1, y + .55, y + 1.8, GAP); quad(b, k, OUT - .3, 0, 1, y + .55, y + 1.8, 0x9d8b7e, -.02);
      flat(k, OUT, R - .2, y + .55, y + .55, 0xaaa69d, 1);
      for (let i = 0; i < 3; i++) quad(b, k, OUT, .01, .99, y + .62 + i * .4, y + .95 + i * .4, PINK + (i + k) % 2 * 0x040404, .02);
      flat(k, OUT + .04, OUT - .32, y + 1.8, y + 1.8, 0xbfab9d, 1);
      for (const f of [0, .5, 1]) { if (f === 1) continue; const c = on(k, OUT, f, 0, f ? .04 : 0), t = f ? H + k * A : k * A, G = frame(c[0], c[2], Math.cos(t), Math.sin(t)); G.box(b, -.16, .12, y + .5, y + 1.92, -.11, .11, 0xc0ab9d); }
      const n = [-Math.sin(k * A), 0, Math.cos(k * A)], w = .14, P = (r, h, s) => at(k, r, h).map((v, i) => v + n[i] * w * s);
      for (const s of [1, -1]) F.quad(b, [P(R - .1, y - .75, s), P(R - .1, y, s), P(OUT - .3, y, s)], 0xc7c5be, n.map(v => v * s));
      F.quad(b, [P(R - .1, y - .75, 1), P(R - .1, y - .75, -1), P(OUT - .3, y, -1), P(OUT - .3, y, 1)], 0xb5b3ac, [0, -1, 0]);
    }
    const c = at(k, R - .1, 0); lathe(b, c[0], c[2], [[.3, .5], [.3, 11.2]], 0xd8d7d1, { sides: 7, from: k * A - 1.9, to: k * A + 1.9 });

    // Tiled roof: each face sags between lifted corners.
    const T = [0, .3, .65, 1], S = [0, .2, .5, .8, 1], E = 6.55;
    const roof = (f, t, dy = 0) => { const r = E * (1 - t) + .35 * t, p = on(k, r, f, 0), e = Math.abs(2 * f - 1) ** 2 * (1 - t) ** 2; const g = 1 + .035 * e; return [p[0] * g, 11.3 + 2.5 * (t * .7 + t * t * .3) + .6 * e + dy, p[2] * g]; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) F.quad(b, [roof(S[i], T[j]), roof(S[i + 1], T[j]), roof(S[i + 1], T[j + 1]), roof(S[i], T[j + 1])], TILE + ((i + j * 2 + k) % 3) * 0x030303, [0, 1, 0]);
    for (let i = 0; i < 4; i++) {
      F.quad(b, [roof(S[i], 0), roof(S[i + 1], 0), roof(S[i + 1], 0, -.16), roof(S[i], 0, -.16)], 0x2f2e33, out(k));
      const lo = (f, dy) => { const p = roof(f, 0, dy); return [p[0] * .985, p[1], p[2] * .985]; };
      F.quad(b, [lo(S[i], -.1), lo(S[i + 1], -.1), lo(S[i + 1], -.5), lo(S[i], -.5)], WHITE, out(k));
      F.quad(b, [lo(S[i], -.5), lo(S[i + 1], -.5), on(k, R - .15, S[i + 1], 11.15), on(k, R - .15, S[i], 11.15)], 0xa9a7a1, [0, -1, 0]);
    }
    const u = on(k, 1, 1, 0).map((v, i) => v - on(k, 1, 0, 0)[i]), l = Math.hypot(...u), across = u.map(v => v / l);
    for (let i = 1; i < 12; i++) { const x = i / 12, m = Math.min(1, 1 - Math.abs(2 * x - 1) * .96), pts = [0, .5, 1].map(q => { const t = q * m; return roof(.5 + (x - .5) / (1 - t * .95), t, .06); }); ribbon(i % 3 ? d : b, pts, .13, 0x56555c, { across }); }
    // Hip ridge, corner beam and end tile.
    const Q = T.map(t => roof(0, t)), side = [-Math.sin(k * A), 0, Math.cos(k * A)];
    for (let j = 0; j < 3; j++) { const p = Q[j], q = Q[j + 1], up = v => [v[0], v[1] + .3, v[2]]; ribbon(b, [up(p), up(q)], .26, 0x5a595f, { across: side }); for (const s of [1, -1]) F.quad(b, [p, q, up(q), up(p)].map(v => v.map((x, i) => x + side[i] * .13 * s)), 0x323137, side.map(x => x * s)); }
    const e = Q[0], G = frame(e[0], e[2], Math.cos(k * A), Math.sin(k * A), e[1]);
    G.box(b, -.3, -.08, .2, .5, -.1, .1, 0x2e2d32); G.box(b, -1.75, -.2, -.85, -.42, -.17, .17, 0x8f7b6d, { top: false, bottom: true });
  }
  lathe(b, 0, 0, [[.6, 13.6], [.55, 13.95], [.36, 14], [.4, 14.25], [.27, 14.3], [.3, 14.55], [.18, 14.6], [.2, 14.8], [0, 14.95]], 0x9a978f, { sides: 8 });
  ribbon(b, [[.25, 14.6, 0], [.25, 15.7, 0]], .05, 0x7a4038, { across: [1, 0, 0] });
  return L;
}
