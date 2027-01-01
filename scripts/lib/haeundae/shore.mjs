// Shared parts for the smaller Busan beach fronts: letters, membrane sails, lamps, lookout towers.
import { surface, railing, ribbon, GLOW } from '../leveled-kit.mjs';

const { cos, sin, PI } = Math;
export const WHITE = 0xd2d0c8, STEEL = 0xb6bbbd, WOOD = 0x94785e, STONE = 0xb3aca0;

/** Hangul strokes on a 10 x 10 grid: [x0, y0, x1, y1] bars, [x0, y0, x1, y1, t] slanted bars or [cx, cy, r] rings. Read from the -w side. */
export function letters(b, F, glyphs, { u, y, w0, w1, size, hex, side, pitch = 1 }) {
  glyphs.forEach((glyph, k) => {
    const U = x => u - k * size * pitch - x * size / 10, S = size / 10;
    for (const g of glyph) {
      if (g.length === 4) { F.box(b, U(g[2]), U(g[0]), y + g[1] * S, y + g[3] * S, w0, w1, hex, 0, { bottom: side }); continue; }
      if (g.length === 5) {
        const [x0, y0, x1, y1, t] = g, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * t / 2, ny = (x1 - x0) / l * t / 2;
        const c = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], q = (i, w) => F.at(U(c[i % 4][0]), y + c[i % 4][1] * S, w);
        for (const w of [w0, w1]) b.pushQuad(0, q(0, w), q(1, w), q(2, w), q(3, w), hex);
        for (let i = 0; i < 4; i++) b.pushQuad(0, q(i, w0), q(i + 1, w0), q(i + 1, w1), q(i, w1), side);
        continue;
      }
      const n = 16, p = (r, a, w) => F.at(U(g[0] + r * cos(a)), y + (g[1] + r * sin(a)) * S, w);
      for (let i = 0; i < n; i++) {
        const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI, R = g[2], r = g[2] - .9;
        b.pushQuad(0, p(r, a, w0), p(R, a, w0), p(R, c, w0), p(r, c, w0), hex); b.pushQuad(0, p(r, a, w1), p(r, c, w1), p(R, c, w1), p(R, a, w1), hex);
        b.pushQuad(0, p(R, a, w0), p(R, a, w1), p(R, c, w1), p(R, c, w0), side); b.pushQuad(0, p(r, a, w0), p(r, c, w0), p(r, c, w1), p(r, a, w1), side);
      }
    }
  });
}

/** Four-point membrane with edges drawn inwards. Corners [u, y, w] run around the sail. */
export function sail(L, F, c, { hex = WHITE, pinch = .1, n = 8, mast = [0, 2], base = 0, r = .1, stay = 1.6 } = {}) {
  const mid = [0, 1, 2].map(k => c.reduce((s, p) => s + p[k] / 4, 0));
  const fn = (s, t) => {
    const q = [0, 1, 2].map(k => (c[0][k] * (1 - s) + c[1][k] * s) * (1 - t) + (c[3][k] * (1 - s) + c[2][k] * s) * t);
    const e = 4 * pinch * (s * (1 - s) * (1 - t * (1 - t) * 4) + t * (1 - t) * (1 - s * (1 - s) * 4));
    return F.at(q[0] + (mid[0] - q[0]) * e, q[1], q[2] + (mid[2] - q[2]) * e);
  };
  surface(L.b, (s, t) => fn(s, t), n, n, hex);
  c.forEach((p, i) => {
    const du = p[0] - mid[0], dw = p[2] - mid[2], l = Math.hypot(du, dw), tall = mast.includes(i);
    const foot = [p[0] + du / l * .5, base, p[2] + dw / l * .5], top = [p[0] + du / l * .15, p[1] + (tall ? .5 : .15), p[2] + dw / l * .15];
    F.line(L.b, [foot, top], r, STEEL, { sides: 6 });
    if (tall) for (const s of [-1, 1]) F.line(L.d, [top, [p[0] + du / l * stay - dw / l * s, base, p[2] + dw / l * stay + du / l * s]], .025, 0x8d9396, { sides: 3 });
  });
  return fn;
}

/** Promenade lamp with a bent arm over the sea side. */
export function lamp({ b }, F, u, w, { y = 0, h = 7.4, out = 1.6, hex = STEEL } = {}) {
  F.line(b, [[u, y - 2, w], [u, y + h, w]], k => .11 - .05 * k, hex, { sides: 6 });
  F.line(b, [[u, y + h - .8, w], [u, y + h + .1, w + out * .4], [u, y + h + .4, w + out]], .05, hex);
  F.box(b, u - .16, u + .16, y + h + .26, y + h + .38, w + out * .6, w + out * 1.25, 0x8d9396);
  F.box(b, u - .12, u + .12, y + h + .22, y + h + .26, w + out * .65, w + out * 1.2, 0xf4e4c0, GLOW);
}

/** Lifeguard lookout on braced legs with a hip roof. */
export function lookout({ b, d }, F, u, w, { y = 0, roof = 0xc0563f, legs = WHITE } = {}) {
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [i, k] of q) { F.line(b, [[u + i * 1.4, y - 3, w + k * 1.4], [u + i * 1.05, y + 2.8, w + k * 1.05]], .09, legs, { sides: 5 }); F.line(b, [[u + i * 1.15, y + 2.9, w + k * 1.15], [u + i * 1.15, y + 5.1, w + k * 1.15]], .045, legs); }
  F.box(b, u - 1.4, u + 1.4, y + 2.75, y + 2.92, w - 1.4, w + 1.4, WOOD, 0, { bottom: 0x7b6350 });
  q.forEach((p, i) => {
    const n = q[(i + 1) % 4];
    b.pushTri(0, F.at(u + p[0] * 1.65, y + 5.05, w + p[1] * 1.65), F.at(u, y + 6, w), F.at(u + n[0] * 1.65, y + 5.05, w + n[1] * 1.65), roof);
    ribbon(b, [F.at(u + p[0] * 1.25, y + .3, w + p[1] * 1.25), F.at(u + n[0] * 1.1, y + 2.5, w + n[1] * 1.1)], .09, legs);
  });
  railing(d, [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3], [-1.3, -.4]].map(([i, k]) => F.at(u + i, y + 2.92, w + k)), { gap: 1.3, bars: 2, h: 1, hex: legs, r: .03 });
  for (const s of [-.3, .3]) F.line(b, [[u + s, y - 1, w - 3], [u + s, y + 2.9, w - 1.4]], .04, STEEL);
  for (let k = 0; k < 8; k++) { const t = .3 + k * .085, p = s => F.at(u + s, y - 1 + 3.9 * t, w - 3 + 1.6 * t); ribbon(d, [p(-.3), p(.3)], .05, STEEL); }
}

/** Surfboard or paddle board standing on its tail. `lean` tips the nose along w. */
export function board(b, F, u, y, w, { len = 2.9, wide = .72, lean = .25, turn = 0, hex = WHITE, band = 0x3f86a8, n = 7, thick = .09 } = {}) {
  const half = t => wide / 2 * Math.pow(sin(PI * Math.min(.97, .1 + t * .87)), .62), tu = cos(turn), tw = sin(turn);
  const at = (s, t, o) => { const k = lean * t * t * .25 + lean * t; return F.at(u + s * tu - (o + k) * tw, y + t * len, w + s * tw + (o + k) * tu); };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, h0 = half(t0), h1 = i === n - 1 ? .02 : half(t1), c = i === 2 || i === n - 2 ? band : hex;
    b.pushQuad(0, at(-h0, t0, 0), at(h0, t0, 0), at(h1, t1, 0), at(-h1, t1, 0), c); b.pushQuad(0, at(-h0, t0, thick), at(-h1, t1, thick), at(h1, t1, thick), at(h0, t0, thick), c);
    for (const s of [-1, 1]) b.pushQuad(0, at(s * h0, t0, 0), at(s * h1, t1, 0), at(s * h1, t1, thick), at(s * h0, t0, thick), c);
  }
}
