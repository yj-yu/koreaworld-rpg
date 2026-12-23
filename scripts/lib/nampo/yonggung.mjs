// Songdo Yonggung cloud bridge: 127.1 m in all, 2 m wide, key shaped in plan.
// Suspended 72 m to Dongseom islet, then a ring walk (estimated split) on its top.
import { GLOW, addBox, addStrut, tube, surface, railing, mulberry32 } from '../leveled-kit.mjs';
import { WHITE, CONC, STEEL, DARK } from './common.mjs';

export const A = [-28, 6.5], DIR = [.9765, -.2155], SPAN = 72, RING = (127.1 - SPAN) / (2 * Math.PI), DECK = 12.6;
export const at = (s, t = 0) => [A[0] + DIR[0] * s - DIR[1] * t, A[1] + DIR[1] * s + DIR[0] * t];
export const ISLE = at(SPAN + RING);
const TEAL = 0xc6ccca, GOLD = 0xb8a874;

export function build(L) {
  const { b, d } = L, P = (s, y, t = 0) => { const p = at(s, t); return [p[0], y, p[1]]; };
  const [cx, cz] = ISLE, C = (r, a, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  // Deck line: slight upward camber
  const Y = s => DECK + 1.1 * Math.sin(Math.max(0, Math.min(1, s / SPAN)) * Math.PI) * .7 + (s / SPAN) * .4, YE = DECK + .4;

  // Islet: bedded grey rock with a scrub cap, faceted
  const rng = mulberry32(9), N = 30, M = 8, grid = [];
  for (let j = 0; j <= M; j++) {
    const v = j / M, y = -7 + (YE - 1.9 + 7) * v, row = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, lobes = 1 + .13 * Math.sin(a * 2 + .7) + .08 * Math.sin(a * 5 + 1.9) + .05 * Math.sin(a * 9);
      const r = (19.5 - 7.8 * v ** 1.6 - (j % 2 ? .9 : 0)) * lobes + (rng() - .5) * 1.5;
      row.push(C(j === M ? Math.max(9.6, Math.min(r, 12.5)) : r, a, y + (j && j < M ? (rng() - .5) * .9 : 0)));
    }
    grid.push(row);
  }
  const rock = [0x77746b, 0x837f74, 0x6b6961, 0x8d877a, 0x7b7366];
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const k = (i + 1) % N, q = [grid[j][i], grid[j + 1][i], grid[j + 1][k], grid[j][k]], hex = j < 3 ? 0x57564f : rock[Math.floor(rng() * 5)];
    b.pushTri(0, q[0], q[1], q[2], hex); b.pushTri(0, q[0], q[2], q[3], j < 3 ? 0x5f5d56 : rock[Math.floor(rng() * 5)]);
  }
  const inner = Array.from({ length: N }, (_, i) => C(5.4 + rng() * 1.2, i / N * Math.PI * 2, YE - 1.5 + rng() * .7)), greens = [0x5d6b45, 0x6a7550, 0x7d7a62, 0x55633f];
  for (let i = 0; i < N; i++) {
    const k = (i + 1) % N; b.pushQuad(0, grid[M][i], inner[i], inner[k], grid[M][k], greens[Math.floor(rng() * 4)]);
    b.pushTri(0, inner[i], [cx, YE - .3, cz], inner[k], greens[Math.floor(rng() * 4)]);
  }
  for (let k = 0; k < 16; k++) { // boulders and low shrubs
    const a = rng() * 6.28, sh = k % 3 === 0, r = sh ? 2 + rng() * 3 : 16 + rng() * 4, y = sh ? YE - 1 : -6.6 + rng(), s = sh ? .6 + rng() * .5 : 1 + rng() * 1.6, p = C(r, a, y), hex = sh ? greens[k % 4] : 0x65635b;
    const ring = Array.from({ length: 6 }, (_, i) => [p[0] + Math.cos(i * 1.047) * s * (.8 + rng() * .4), y + s * .35, p[2] + Math.sin(i * 1.047) * s * (.8 + rng() * .4)]);
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; b.pushTri(0, ring[i], [p[0], y + s * 1.2, p[2]], ring[j], hex); b.pushTri(0, ring[j], [p[0], y - s, p[2]], ring[i], hex); }
  }

  // Walkway strip helper: grating, edge girders, mesh rails
  const strip = (pts, side, { mesh = true, hang = false, glow = true } = {}) => {
    const off = (i, t, y) => { const p = pts[i], n = side[i]; return [p[0] + n[0] * t, p[1] + y, p[2] + n[1] * t]; };
    for (let i = 0; i + 1 < pts.length; i++) {
      b.pushQuad(0, off(i, -1, 0), off(i, 1, 0), off(i + 1, 1, 0), off(i + 1, -1, 0), 0x8a9296, [0, 1, 0]);
      b.pushQuad(0, off(i, -1, -.06), off(i, 1, -.06), off(i + 1, 1, -.06), off(i + 1, -1, -.06), 0x6d767a, [0, -1, 0]);
      addStrut(b, off(i, -1.12, -.22), off(i, 1.12, -.22), .07, TEAL);
      for (const s of [-1, 1]) {
        b.pushQuad(0, off(i, s * 1.1, -.4), off(i, s * 1.1, .12), off(i + 1, s * 1.1, .12), off(i + 1, s * 1.1, -.4), TEAL);
        b.pushQuad(0, off(i, s * 1.02, .12), off(i, s * 1.12, .12), off(i + 1, s * 1.12, .12), off(i + 1, s * 1.02, .12), TEAL, [0, 1, 0]);
        tube(b, [off(i, s * 1.1, 1.25), off(i + 1, s * 1.1, 1.25)], .045, 0xd2d4d0, { sides: 4 });
        tube(b, [off(i, s * 1.1, 0), off(i, s * 1.1, 1.25)], .035, 0xd2d4d0, { sides: 4 });
        if (glow) b.pushQuad(GLOW, off(i, s * 1.125, -.02), off(i, s * 1.125, .09), off(i + 1, s * 1.125, .09), off(i + 1, s * 1.125, -.02), GOLD);
        if (mesh) for (const h of [.25, .5, .75, 1]) tube(d, [off(i, s * 1.1, h), off(i + 1, s * 1.1, h)], .012, 0xb7bcbb, { sides: 3 });
      }
      const lerp3 = (p, q, t) => p.map((x, k) => x + (q[k] - x) * t);
      for (const t of [.33, .66]) addStrut(d, lerp3(off(i, -1, .012), off(i + 1, -1, .012), t), lerp3(off(i, 1, .012), off(i + 1, 1, .012), t), .025, 0x5d666a);
      addStrut(d, off(i, -1.1, -.35), off(i + 1, 1.1, -.35), .04, TEAL);
    }
  };
  const n = 24, nrm = [-DIR[1], DIR[0]];
  const span = Array.from({ length: n + 1 }, (_, i) => P(i / n * SPAN, Y(i / n * SPAN)));
  strip(span, span.map(() => nrm));
  // Ring walk, opening where the span arrives
  const a0 = Math.atan2(-DIR[1], -DIR[0]), K = 30, gap = 1.25 / RING;
  const rp = Array.from({ length: K + 1 }, (_, i) => a0 + gap + (Math.PI * 2 - gap * 2) * i / K);
  strip(rp.map(a => C(RING, a, YE)), rp.map(a => [Math.cos(a), Math.sin(a)]));
  const mouth = [-1, -.4, .2, .8].map(k => a0 + gap * 1.05 * Math.min(1, k));
  for (let i = 0; i < 3; i++) b.pushQuad(0, C(RING - 1, mouth[i], YE), C(RING + 1.2, mouth[i], YE), C(RING + 1.2, mouth[i + 1], YE), C(RING - 1, mouth[i + 1], YE), 0x8a9296, [0, 1, 0]);
  b.pushQuad(0, C(RING - 1, a0 - gap, YE), C(RING + 1.2, a0 - gap, YE), C(RING + 1.2, a0 + gap, YE), C(RING - 1, a0 + gap, YE), 0x8a9296, [0, 1, 0]);
  tube(b, Array.from({ length: 5 }, (_, i) => C(RING - 1.1, a0 - gap + i * gap / 2, YE + 1.25)), .045, 0xd2d4d0, { sides: 4 });
  for (let i = 0; i < 12; i++) { const a = a0 + .26 + i * (Math.PI * 2 - .52) / 11; addStrut(b, C(RING + .5, a, YE - .3), C(RING - .3, a, YE - 3.4), .13, TEAL); }
  // Lower viewing deck inside the ring, the second level, with a short stair
  const low = YE + 2.6, seg = Array.from({ length: 13 }, (_, i) => i / 12 * Math.PI * 2);
  for (let i = 0; i < 12; i++) {
    b.pushTri(0, C(0, 0, low), C(3, seg[i + 1], low), C(3, seg[i], low), 0x9a8468, [0, 1, 0]); b.pushTri(0, C(0, 0, low - .16), C(3, seg[i], low - .16), C(3, seg[i + 1], low - .16), 0x7a7467, [0, -1, 0]);
    b.pushQuad(0, C(3, seg[i], low - .22), C(3, seg[i], low + .04), C(3, seg[i + 1], low + .04), C(3, seg[i + 1], low - .22), TEAL);
    if (i % 3 === 0) addStrut(b, C(2.7, seg[i], low - .1), C(2.2, seg[i], YE - 1.6), .11, TEAL);
  }
  const stairA = a0 + Math.PI, keep = seg.map(a => a + stairA + .3).slice(0, 12);
  railing(b, keep.map(a => C(2.95, a, low)), { h: 1.15, gap: 2, bars: 1, hex: 0xd2d4d0 }); railing(d, keep.map(a => C(2.95, a, low)), { h: .9, gap: 9, bars: 3, hex: 0xb7bcbb });
  for (let i = 0; i < 13; i++) { const t = i / 13, p = C(RING - 1 - t * (RING - 4), stairA, YE + (i + 1) * 2.6 / 13); const u = [-Math.sin(stairA) * .7, Math.cos(stairA) * .7], w = [Math.cos(stairA) * -.32, Math.sin(stairA) * -.32]; b.pushQuad(0, [p[0] - u[0], p[1], p[2] - u[1]], [p[0] + u[0], p[1], p[2] + u[1]], [p[0] + u[0] + w[0], p[1], p[2] + u[1] + w[1]], [p[0] - u[0] + w[0], p[1], p[2] - u[1] + w[1]], 0x8a9296, [0, 1, 0]); }
  for (const s of [-.72, .72]) { const u = [-Math.sin(stairA) * s, Math.cos(stairA) * s], e = (r, y) => { const p = C(r, stairA, y); return [p[0] + u[0], p[1], p[2] + u[1]]; }; addStrut(b, e(RING - 1, YE + .05), e(2.9, low - .1), .09, TEAL); addStrut(b, e(RING - 1, YE + 1.1), e(2.9, low + 1.1), .035, 0xd2d4d0); }

  // Portal towers, saddles, cables, hangers, backstays
  const S = [3, SPAN - 3], top = DECK + 11.5, T = 1.75;
  for (const [k, s] of S.entries()) {
    const foot = k ? 2 : 2;
    for (const t of [-1, 1]) {
      const p = P(s, foot, t * 2.6), q = P(s, top, t * T); tube(b, [p, q], u => .42 - .16 * u, WHITE, { sides: 10 });
      const h = P(s, top, t * T); tube(b, [h, [h[0], h[1] + .55, h[2]]], .36, STEEL, { sides: 8 });
      const f = P(s, k ? YE - 2.4 : 6, t * 2.45); addBox(b, f[0] - .8, f[0] + .8, k ? -4 : -3, f[1] + .5, f[2] - .8, f[2] + .8, CONC);
      addBox(b, h[0] - .13, h[0] + .13, h[1] + .55, h[1] + .8, h[2] - .13, h[2] + .13, GOLD, GLOW);
    }
    for (const y of [Y(s) - .75, top - 1.1, top - 4.2]) { const m = (y - foot) / (top - foot), w = 2.6 + (T - 2.6) * m; tube(b, [P(s, y, -w), P(s, y, w)], .2, WHITE, { sides: 8 }); }
    for (const t of [-1, 1]) addStrut(d, P(s, top - 4.1, t * 1.95), P(s, top - 1.2, -t * 1.8), .07, WHITE);
  }
  const cab = (s, t) => { const u = (s - S[0]) / (S[1] - S[0]); return P(s, Y(SPAN / 2) + 2 + (top + .3 - Y(SPAN / 2) - 2) * (2 * u - 1) ** 2, t * (1.15 + .6 * Math.abs(2 * u - 1) ** 1.2)); };
  for (const t of [-1, 1]) {
    tube(b, Array.from({ length: 27 }, (_, i) => cab(S[0] + (S[1] - S[0]) * i / 26, t)), .065, 0xc0c4c3, { sides: 5 });
    tube(b, Array.from({ length: 27 }, (_, i) => cab(S[0] + (S[1] - S[0]) * i / 26, t).map((v, k) => v + (k === 1 ? .1 : 0))), .025, GOLD, { sides: 3, bucket: GLOW });
    for (let i = 2; i < n - 1; i++) { const s = i / n * SPAN, c = cab(s, t); tube(b, [c, P(s, Y(s), t * 1.12)], .022, 0xb7bcbb, { sides: 3 }); }
    tube(b, [P(S[0], top + .3, t * T), P(-9, 9.6, t * 3)], .065, 0xc0c4c3, { sides: 5 });
    tube(b, [P(S[1], top + .3, t * T), P(SPAN + 5.6, YE - 1.3, t * 5.6)], .065, 0xc0c4c3, { sides: 5 });
    const an = P(-9.5, 0, t * 3); addBox(b, an[0] - 1, an[0] + 1, 4, 10.4, an[2] - .8, an[2] + .8, 0x9a968c);
    const e1 = P(SPAN + 5.6, 0, t * 5.6); addBox(b, e1[0] - .6, e1[0] + .6, YE - 4, YE - 1, e1[2] - .6, e1[2] + .6, CONC);
    // Wind guys under the deck
    tube(b, Array.from({ length: 13 }, (_, i) => { const u = i / 12; return P(S[0] + (S[1] - S[0]) * u, Y(SPAN * u) - .7 - 4 * (2 * u - 1) ** 2, t * (1.4 + 3.4 * (2 * u - 1) ** 2)); }), .03, 0xb7bcbb, { sides: 3 });
  }
  // Park side landing: abutment, low steps, name gate without lettering
  const box = (s0, s1, t0, t1, y0, y1, hex, k = 0) => { const q = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]]; for (let i = 0; i < 4; i++) { const [u, v] = [q[i], q[(i + 1) % 4]]; b.pushQuad(k, P(u[0], y0, u[1]), P(u[0], y1, u[1]), P(v[0], y1, v[1]), P(v[0], y0, v[1]), hex); } b.pushQuad(k, ...q.map(([s, t]) => P(s, y1, t)), hex, [0, 1, 0]); };
  box(-8.5, .1, -2.2, 2.2, 2, DECK - .03, 0xa39e94);
  for (const t of [-2.05, 2.05]) railing(b, [P(-8.2, DECK, t), P(0, DECK, t)], { h: 1.2, gap: 1.6, bars: 2, hex: 0xd2d4d0 });
  for (const t of [-1.9, 1.9]) tube(b, [P(-6.5, DECK - .03, t), P(-6.5, DECK + 3, t)], .13, WHITE, { sides: 8 });
  tube(b, Array.from({ length: 9 }, (_, i) => P(-6.5, DECK + 3 + Math.sin(i / 8 * Math.PI) * .7, Math.cos(i / 8 * Math.PI) * 1.9)), .13, WHITE, { sides: 6 });
  box(-6.58, -6.42, -1.7, 1.7, DECK + 2.45, DECK + 3.05, 0x3f7285);
}
