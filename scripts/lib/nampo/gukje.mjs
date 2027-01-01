// Gukje Market: a covered lane between two of the two-storey market blocks.
// Block plans and lane width from OSM. Origin is the middle of the lane.
import { GLASS, GLOW, addBox, addStrut, ribbon, tube, surface, slab, walls, mulberry32 } from '../leveled-kit.mjs';
import { WHITE, CONC, STEEL, DARK, prism, offsetRing } from './common.mjs';
import { hangul } from './hangul.mjs';

const O = [27.9, 3.3], at = r => r.map(([x, z]) => [x - O[0], z - O[1]]);
export const WEST = at([[25.1, -15.1], [24.1, 22.8], [9.1, 22.5], [10.1, -15.5]]), EAST = at([[46.5, -16.2], [46.9, 21.8], [31.4, 22], [31, -16]]);
const SIGN = [0x2f5d73, 0x8c3f38, 0x3d6b52, 0xc9c5ba, 0xb58a3c, 0x4a4f63, 0x9a5b3a, 0xd2cec4, 0x5c7f8c];
const GOODS = [0x9a4a42, 0xc2a35c, 0x4f6f8a, 0x6d8a5a, 0xcfc8ba, 0x6f6072, 0x9c7a5c, 0x40525e, 0xb9908c];
const WALL = [0xbfb8a9, 0xb4aea3, 0xc8c2b4, 0xa9a69d];

export function build(L) {
  const { b, d } = L, rng = mulberry32(77), pick = a => a[Math.floor(rng() * a.length)];
  for (const [bi, ring] of [WEST, EAST].entries()) {
    prism(b, ring, -3, .12, 0x8c8880, { roof: 0x9a968d });
    prism(b, offsetRing(ring, -1.3), .1, 3.1, 0x5d574d, { roof: null });
    walls(ring, (e, wi) => {
      const lane = (bi === 0 && wi === 0) || (bi === 1 && wi === 2), n = Math.round(e.len / 3.15), w = e.len / n;
      for (let k = 0; k < n; k++) {
        const a = k * w, c = a + w, wall = WALL[(k >> 1) % 4], kind = rng();
        // Ground floor shop: pillar, header, blank sign board, shutter or open stall
        e.bar(b, a, a + .28, .12, 3.1, -1.3, 0, wall);
        if (k === n - 1) e.bar(b, c - .02, c, .12, 3.1, -1.3, 0, wall);
        b.pushQuad(0, e.p(a, 3.1, -1.3), e.p(c, 3.1, -1.3), e.p(c, 3.1, 0), e.p(a, 3.1, 0), 0x77736a, [0, -1, 0]);
        const sg = pick(SIGN);
        e.bar(b, a + .08, c - .08, 3.05, 3.95, 0, .24, sg);
        e.bar(d, a + .3, c - .3, 3.28, 3.72, .24, .27, sg === 0xd2cec4 || sg === 0xc9c5ba ? 0x6a5a50 : 0xd2cec4);
        if (kind < (lane ? .14 : .3)) {
          e.quad(b, a + .28, c, .12, 3.05, -.14, 0x9da2a3);
          for (let y = .4; y < 3; y += .32) e.quad(d, a + .28, c, y, y + .05, -.12, 0x7f8587);
        } else {
          const lit = rng() < .42;
          e.quad(b, a + .3, c, 1.1, 2.9, -1.26, lit ? 0x6f6a5e : 0x3f423f, lit ? GLOW : 0);
          e.bar(b, a + .45, c - .15, .12, .82, -.9, .35, 0x857462);
          for (let s = a + .5; s < c - .5; s += .58) { const hh = .82 + .12 + rng() * .4; e.quad(d, s, s + .46, .82, hh, -.3, pick(GOODS)); if (lane && rng() < .7) e.bar(d, s, s + .4, .82, .9 + rng() * .14, -.15, .3, pick(GOODS)); }
          for (const y of [1.65, 2.3]) { e.bar(d, a + .32, c - .04, y - .05, y, -1.26, -.86, 0xa39d92); for (let s = a + .4; s < c - .5; s += .66) e.quad(d, s, s + .54, y, y + .2 + rng() * .28, -.92, pick(GOODS)); }
          if (kind > .5) for (let s = a + .6; s < c - .3; s += .62) e.quad(d, s, s + .46, 1.95 + rng() * .2, 2.85, -.08, pick(GOODS)); // hanging clothes
        }
        // Awning over the counter
        if (kind > .35) {
          const hex = pick([0x7d8f86, 0xa79a83, 0x8a5a50, 0x5f7486]), p = (s, o, y) => e.p(s, y, o);
          b.pushQuad(0, p(a + .1, .2, 3.02), p(c - .1, .2, 3.02), p(c - .1, 1.05, 2.62), p(a + .1, 1.05, 2.62), hex);
          e.quad(b, a + .1, c - .1, 2.42, 2.62, 1.05, hex);
          for (const s of [a + .14, c - .14]) ribbon(d, [p(s, .1, 2.45), p(s, 1.03, 2.6)], .04, STEEL);
        }
        if (lane) b.pushQuad(GLOW, e.p(a + .6, 2.98, -.5), e.p(a + .6, 2.98, -.3), e.p(c - .4, 2.98, -.3), e.p(c - .4, 2.98, -.5), 0x9a968a, [0, -1, 0]);
        // Upper floor
        e.quad(b, a, c, 3.95, 4.75, 0, wall); e.quad(b, a, c, 6.35, 7.5, 0, wall);
        e.quad(b, a, a + .4, 4.75, 6.35, 0, wall); e.quad(b, c - .4, c, 4.75, 6.35, 0, wall);
        const on = rng() < .2; e.quad(b, a + .4, c - .4, 4.75, 6.35, -.12, on ? 0x787568 : 0x475c63, on ? GLOW : GLASS);
        e.bar(d, a + .34, c - .34, 4.66, 4.76, -.12, .1, WHITE);
        for (const t of [0, .5, 1]) { const s = a + .4 + (w - .8) * t; e.bar(d, s - .035, s + .035, 4.75, 6.35, -.12, -.03, 0xb9bbb7); }
        e.bar(d, a + .4, c - .4, 5.85, 5.91, -.12, -.03, 0xb9bbb7);
        if (rng() < .4) { const s = a + .5 + rng() * (w - 1.6); e.bar(b, s, s + .85, 4.02, 4.6, .06, .42, 0xc4c5c0); e.quad(d, s + .1, s + .6, 4.08, 4.54, .43, 0x6c7376); }
      }
      e.bar(b, -.12, e.len + .12, 7.5, 7.85, -.2, .14, 0xa9a398);
      e.bar(d, 0, e.len, 4.62, 4.66, .02, .06, 0x55585a);
      for (let s = 6.3; s < e.len; s += 12.6) tube(d, [e.p(s, .12, .08), e.p(s, 7.5, .08)], .05, 0x8a8f90, { sides: 5 });
    });
    slab(b, ring, 7.6, 0x8b9088);
    // Roof clutter: stair hut, tanks, condensers
    const cx = ring.reduce((s, p) => s + p[0], 0) / 4;
    addBox(b, cx - 2, cx + 2, 7.6, 10, -9, -5.5, 0xb7b1a5); addBox(b, cx - 2.2, cx + 2.2, 10, 10.15, -9.2, -5.3, 0x8d8b84, 0, { bottom: true }); addBox(b, cx - .5, cx + .5, 7.65, 9.6, -5.5, -5.45, 0x55646a);
    tube(b, [[cx + 2, 7.6, 5], [cx + 2, 9.2, 5]], .8, 0x5e7f95, { sides: 10 }); slab(b, Array.from({ length: 10 }, (_, i) => [cx + 2 + Math.cos(i * .6283) * .8, 5 + Math.sin(i * .6283) * .8]), 9.2, 0x6b8ba0);
    for (const z of [-1, 1.4, 9, 11]) { addBox(b, cx - 3.4, cx - 2.5, 7.6, 8.5, z, z + 1, 0xb9bbb6); }
  }
  // Arcade: steel hoops, pale translucent vault, hung lamps, open gable ends
  const Z0 = -20, Z1 = 20.2, X = 3.35, Y = 8.1, rise = 2.5, arc = (t, k = 1) => [-Math.cos(t * Math.PI) * X * k, Y + Math.sin(t * Math.PI) * rise * k];
  surface(b, (u, v) => { const [x, y] = arc(.02 + .96 * u, 1.02); return [x, y, Z1 + (Z0 - Z1) * v]; }, 12, 1, 0xaeb8b8);
  surface(b, (u, v) => { const [x, y] = arc(.98 - .96 * u, 1); return [x, y, Z1 + (Z0 - Z1) * v]; }, 12, 1, 0xb9c2c1);
  for (let i = 0; i <= 10; i++) {
    const z = Z0 + (Z1 - Z0) * i / 10, pts = Array.from({ length: 11 }, (_, k) => [...arc(k / 10, .985), z]);
    tube(b, pts, .075, WHITE, { sides: 4 });
    addStrut(b, [-X, Y, z], [X, Y, z], .05, WHITE);
    for (const s of [-1, 1]) { ribbon(d, [[s * 1.6, Y, z], [s * 1.6, Y + 2.05, z]], .07, WHITE, { across: [1, 0, 0] }); ribbon(d, [[s * 1.6, Y, z], [0, Y + 2.45, z]], .07, WHITE); addStrut(b, [s * X, 7.55, z], [s * X, Y, z], .09, WHITE); }
    if (i < 10) {
      const m = z + 2, lampX = i % 2 ? .5 : -.5;
      addBox(b, -.75, .75, 7.02, 7.12, m - .07, m + .07, 0xa8a496, GLOW, { bottom: true });
      for (const x of [-.6, .6]) ribbon(d, [[x, 7.12, m], [x, Y, m]], .024, DARK, { across: [1, 0, 0] });
      if (i % 3 === 1) { addBox(b, lampX - .75, lampX + .75, 5.6, 6.5, m + 1.6, m + 1.68, pick([0x3d6b52, 0x2f5d73, 0x8c3f38]), 0, { bottom: true }); for (const x of [-.6, .6]) ribbon(d, [[lampX + x, 6.5, m + 1.64], [lampX + x, Y, m + 1.64]], .024, DARK, { across: [1, 0, 0] }); }
    }
  }
  for (const s of [-1, 1]) for (const k of [0, .25]) addStrut(b, [s * X * Math.cos(k * 1.6), Y + Math.sin(k * 1.6) * rise, Z0], [s * X * Math.cos(k * 1.6), Y + Math.sin(k * 1.6) * rise, Z1], .06, WHITE);
  // Gates at both ends: posts, sign beam and the market name
  for (const s of [1, -1]) {
    const z = s > 0 ? Z1 + .5 : Z0 - .5, f = v => z + s * v;
    for (const x of [-3.05, 3.05]) {
      tube(b, [[x, -2, z], [x, 7.9, z]], .19, 0xbfc3c3, { sides: 10 });
      tube(b, [[x, .1, z], [x, .75, z]], .27, 0x6d7274, { sides: 10 }); tube(d, [[x, 4.6, z], [x, 4.72, z]], .24, 0x8c3f38, { sides: 10 });
    }
    const [za, zb] = [f(-.28), f(.28)].sort((p, q) => p - q);
    addBox(b, -3.9, 3.9, 6.05, 8, za, zb, 0x2d5570, 0, { bottom: true });
    addBox(b, -4.05, 4.05, 8, 8.16, za - .08, zb + .08, WHITE, 0, { bottom: true }); addBox(b, -4.05, 4.05, 5.9, 6.05, za - .08, zb + .08, WHITE, 0, { bottom: true });
    hangul('국제시장', 1.12, (x, y) => [s * x, 6.46 + y, f(.32)], (p, q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l * .07, uy = (q[1] - p[1]) / l * .07;
      b.pushQuad(GLOW, [p[0] - ux - uy, p[1] - uy + ux, p[2]], [p[0] - ux + uy, p[1] - uy - ux, p[2]], [q[0] + ux + uy, q[1] + uy - ux, q[2]], [q[0] + ux - uy, q[1] + uy + ux, q[2]], 0xcfcabb, [0, 0, s]);
    });
    // Fan of bars filling the gable above the beam
    const hoop = Array.from({ length: 13 }, (_, k) => [...arc(k / 12, 1.12), z]); tube(b, hoop, .13, 0x9c4a3f, { sides: 6 });
    for (let k = 1; k < 9; k++) { const [x, y] = arc(k / 9, 1.1); addStrut(d, [x * .28, 8.16, z], [x, y, z], .035, WHITE); }
    addStrut(b, [-3.4, 8.16, z], [-3.4, 8.4, z], .1, WHITE); addStrut(b, [3.4, 8.16, z], [3.4, 8.4, z], .1, WHITE);
  }
  // Lane paving with a centre drain
  addBox(b, -2.9, 2.95, -1.5, .1, -19, 19, 0x8f8c84);
  for (let z = -18; z < 19; z += 3) addBox(d, -2.9, 2.95, .1, .106, z, z + .06, 0x77746d);
  addBox(d, -.14, .14, .1, .112, -19, 19, 0x5c5d5b);
}
