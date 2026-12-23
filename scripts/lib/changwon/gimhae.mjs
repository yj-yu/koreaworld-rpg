// Gimhae National Museum: round hall of charcoal brick and weathered steel standing in a square brick base.
import { addBox, addStrut, slab, edge, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { fin, curtain, steps, plant, poles } from './modern.mjs';
import { turn } from './giwa.mjs';

const BRICK = 0x5b5754, BRICK2 = 0x524e4c, JOINT = 0x77726d, RUST = [0x7f5744, 0x754d3c, 0x886049, 0x7a5140], STONE = 0xa29d93, DARK = 0x43403e;

export function gimhae(L) {
  const { b, d } = L, S = 49, Z0 = -46.5, Z1 = 46, H = 5.6, low = -8, CZ = -4, R = 31;
  const brick = (e, s0, s1, y0, y1, o = 0) => { // courses as broad bands, fine joints close up
    e.quad(b, s0, s1, low, Math.max(y0, 0), o, DARK); for (let y = Math.max(0, y0), k = 0; y < y1 - .01; y += 1.4, k++) e.quad(b, s0, s1, y, Math.min(y1, y + 1.4), o, k % 2 ? BRICK2 : BRICK);
    for (let y = .35; y < y1; y += .35) e.quad(d, s0, s1, y, y + .03, o + .015, JOINT);
  };
  // Square base, cut open on the entrance side.
  const G = 15, back = 24, ring = [[-S, Z0], [S, Z0], [S, Z1], [G + 4, Z1], [G, back], [-G, back], [-G - 4, Z1], [-S, Z1]];
  ring.forEach((p, i) => {
    const e = edge(p, ring[(i + 1) % ring.length], 1); if (i === 4) return; brick(e, 0, e.len, 0, H); fin(b, e, 0, e.len, H, H + .35, -.5, .12, STONE);
    if (i === 3 || i === 5) return; const n = Math.round(e.len / 7);
    for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.quad(b, s - .55, s + .55, 1.1, 4.4, .03, k % 4 === 1 ? 0x9a978a : 0x5d6f77, k % 4 === 1 ? GLOW : GLASS); for (const o of [-.75, .75]) fin(b, e, s + o - .16, s + o + .16, .6, 4.9, 0, .32, RUST[k % 4]); fin(d, e, s - .55, s + .55, 2.7, 2.76, .03, .08, 0x34383a); }
  });
  slab(b, ring, H, 0xa8a398); ring.forEach((p, i) => { if (i === 4) return; const e = edge(p, ring[(i + 1) % ring.length], 1); e.quad(b, 0, e.len, H, H + .35, -.5, STONE); });
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) > 4) { addBox(d, i * 7 - .04, i * 7 + .04, H + .005, H + .02, Z0 + 1, Z1 - 1, 0x8d887e); } }
  for (const [x, z] of [[-41, 38], [41, 38], [-41, -38], [41, -38]]) { addBox(b, x - 5, x + 5, H, H + .55, z - 5, z + 5, STONE); addBox(b, x - 4.6, x + 4.6, H + .5, H + .62, z - 4.6, z + 4.6, 0x66774e); }
  // Way in: wide shallow stair between leaning steel walls to a glazed gap in the drum.
  const T = 3.2; steps(b, -G + .4, G - .4, 33.6, T, 20, 1, 0xa9a499, .42, .16); addBox(b, -G + .2, G - .2, low, T, 24, 33.6, 0xaba69b); for (let i = 0; i < 6; i++) addBox(d, -G + .4, G - .4, T, T + .012, 25 + i * 1.5, 25.05 + i * 1.5, 0x8d887e);
  for (const s of [-1, 1]) { const x = s * (G - 2.2), n = 7; for (let i = 0; i < n; i++) { const z = 24 + i * 3.1, h0 = 12.5 - i * 1.15, h1 = h0 - 1.15; for (const o of [-.18, .18]) b.pushQuad(0, [x + o, low, z], [x + o, h0, z], [x + o, h1, z + 3.02], [x + o, low, z + 3.02], RUST[i % 4], [Math.sign(o), 0, 0]); b.pushQuad(0, [x - .18, h0, z], [x + .18, h0, z], [x + .18, h1, z + 3.02], [x - .18, h1, z + 3.02], RUST[1], [0, 1, 0]); for (let k = 1; k * 2 < h1 - .2; k++) addBox(d, x - .21, x + .21, k * 2, k * 2 + .04, z, z + 3.02, 0x643f30); } b.pushQuad(0, [x - .18, low, 45.7], [x - .18, 4.5, 45.7], [x + .18, 4.5, 45.7], [x + .18, low, 45.7], RUST[0], [0, 0, 1]);
    addStrut(b, [s * 6, T + .95, 33.8], [s * 6, .95, 42.2], .04, 0xb9bcbb); for (let i = 0; i < 5; i++) addStrut(d, [s * 6, T - i * .8, 33.8 + i * 2.1], [s * 6, T + .95 - i * .8, 33.8 + i * 2.1], .03, 0xb9bcbb); }

  // Drum of brick with slim piers; the way in is a slot facing +z.
  const a0 = Math.PI / 2 + .3, a1 = Math.PI * 2.5 - .3, N = 52, top = 14, at = (a, r, y) => [Math.cos(a) * r, y, CZ + Math.sin(a) * r];
  for (let i = 0; i < N; i++) {
    const a = a0 + (a1 - a0) * i / N, c = a0 + (a1 - a0) * (i + 1) / N, m = (a + c) / 2, n = [Math.cos(m), 0, Math.sin(m)], q = (k, r0, y0, y1, hex, bucket = 0, p = a, o = c) => k.pushQuad(bucket, at(p, r0, y0), at(p, r0, y1), at(o, r0, y1), at(o, r0, y0), hex, n);
    for (let k = 0; k < 6; k++) q(b, R, H + k * 1.4, H + (k + 1) * 1.4, k % 2 ? BRICK2 : BRICK);
    for (let y = H + .35; y < top; y += .35) q(d, R + .015, y, y + .03, JOINT);
    if (i % 4 === 2) { q(b, R + .03, H + 1.4, top - 1.2, i % 8 === 2 ? 0x9a978a : 0x5d6f77, i % 8 === 2 ? GLOW : GLASS, a + .035, c - .035); }
    if (i % 2 === 0) { const p = at(a, R + .02, 0), u = at(a, R + .6, 0), w = .22, t = [-Math.sin(a) * w, Math.cos(a) * w]; for (const s of [-1, 1]) b.pushQuad(0, [p[0] + s * t[0], H, p[2] + s * t[1]], [p[0] + s * t[0], top, p[2] + s * t[1]], [u[0] + s * t[0], top, u[2] + s * t[1]], [u[0] + s * t[0], H, u[2] + s * t[1]], BRICK2, [s * t[0], 0, s * t[1]]); b.pushQuad(0, [u[0] - t[0], H, u[2] - t[1]], [u[0] - t[0], top, u[2] - t[1]], [u[0] + t[0], top, u[2] + t[1]], [u[0] + t[0], H, u[2] + t[1]], BRICK, [Math.cos(a), 0, Math.sin(a)]); }
    // Weathered steel ring that swells outward and climbs round to the entrance.
    const lift = v => 17 + 3.6 * v, y0 = lift(i / N), y1 = lift((i + 1) / N), RR = R + 1.5;
    b.pushQuad(0, at(a, R + .7, top - .2), at(a, RR, y0), at(c, RR, y1), at(c, R + .7, top - .2), RUST[(i * 7 + (i >> 2)) % 4], n); b.pushQuad(0, at(a, RR - .4, 13.8), at(a, RR - .4, y0), at(c, RR - .4, y1), at(c, RR - .4, 13.8), RUST[1], n.map(v => -v)); b.pushQuad(0, at(a, RR - .4, y0), at(a, RR, y0), at(c, RR, y1), at(c, RR - .4, y1), 0x6f4634, [0, 1, 0]); b.pushQuad(0, at(a, R - .1, top - .2), at(a, R + .7, top - .2), at(c, R + .7, top - .2), at(c, R - .1, top - .2), 0x4c3a32, [0, -1, 0]);
    addStrut(d, at(a, R + .74, top - .1), at(a, RR + .04, y0 - .05), .05, 0x5f3d2f); for (const f of [.35, .68]) { const r = R + .73 + .8 * f, y = u => top - .2 + (u - top + .2) * f; d.pushQuad(0, at(a, r + .02, y(y0)), at(a, r + .02, y(y0) + .05), at(c, r + .02, y(y1) + .05), at(c, r + .02, y(y1)), 0x5f3d2f, n); }
  }
  for (const [a, y] of [[a0, 17], [a1, 20.6]]) b.pushQuad(0, at(a, R + .7, top - .2), at(a, R + 1.5, y), at(a, R + 1.1, y), at(a, R - .1, top - .2), RUST[1], [a === a0 ? Math.sin(a) : -Math.sin(a), 0, a === a0 ? -Math.cos(a) : Math.cos(a)]);
  const roof = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; roof.push([Math.cos(a) * R, CZ + Math.sin(a) * R]); } slab(b, roof, top, 0x8e8b85);
  // Entrance slot with glass and a thin steel canopy.
  const pA = at(a0, R - 1, 0), pB = at(a1, R - 1, 0), E = edge([pB[0], pB[2]], [pA[0], pA[2]], 1); E.quad(b, 0, E.len, low, T, 0, DARK);
  curtain(L, E, 0, E.len, T, top, { step: 1.8, rows: 5, depth: 0, major: 3, frame: 0x4a4542, lit: (c, r) => r < 3 && (c + r) % 2 === 0 });
  for (const p of [pA, pB]) { const s = Math.sign(p[0]); b.pushQuad(0, [p[0], T, p[2] - .2], [p[0], top, p[2] - .2], [p[0] + s * .35, top, p[2] + 1.4], [p[0] + s * .35, T, p[2] + 1.4], BRICK, [-s, 0, 0]); }
  addBox(b, -10.5, 10.5, 8.1, 8.45, pA[2] - .1, pA[2] + 5, 0x6f4634, 0, { bottom: true }); addBox(b, -10, 10, 8.03, 8.08, pA[2] + 1.8, pA[2] + 2, 0xeee3c8, GLOW, { bottom: true }); for (const x of [-9.6, 9.6]) addBox(b, x - .15, x + .15, T, 8.1, pA[2] + 4.4, pA[2] + 4.7, 0x55453d);
  // Inner drum and skylight over the central hall, terraces between.
  lathe(b, 0, CZ, [[14, top], [14, 17.6]], BRICK, { sides: 28 }); lathe(b, 0, CZ, [[14, 17.6], [14.5, 17.6], [14.5, 18.1], [13.2, 18.1]], RUST[1], { sides: 28, hard: true }); lathe(b, 0, CZ, [[13.4, 18], [3, 22.4], [0, 22.7]], 0x76909a, { sides: 28, bucket: GLASS });
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; addStrut(i % 2 ? d : b, at(a, 13.4, 18.05), at(a, 3, 22.45), .08, 0x5d5148); } for (const [r, y] of [[10, 19.5], [6.6, 20.95]]) for (let i = 0; i < 28; i++) addStrut(d, at(i / 28 * Math.PI * 2, r, y), at((i + 1) / 28 * Math.PI * 2, r, y), .06, 0x5d5148);
  for (const a of [3.6, 4.4, 5.3]) { const p = at(a, 22, 0); plant(L, p[0], p[2], top, 5, 5, 2.4, 0x86827c); }
  for (const s of [-1, 1]) { b.pushQuad(0, [s * 8.6, low, 24.05], [s * 8.6, H + .35, 24.05], [s * G, H + .35, 24.05], [s * G, low, 24.05], BRICK, [0, 0, 1]); for (let y = T + .35; y < H; y += .35) d.pushQuad(0, [s * 9.4, y, 24.07], [s * 9.4, y + .03, 24.07], [s * G, y + .03, 24.07], [s * G, y, 24.07], JOINT, [0, 0, 1]); }
  // Standing stones and a blank marker by the stair, small lamps.
  for (const [x, z, h] of [[-24, 50, 1.5], [-28, 51.5, 1.1], [26, 50.5, 1.7]]) { addBox(b, x - .9, x + .9, h, h + .5, z - .7, z + .7, STONE, 0, { bottom: true }); for (const o of [-.55, .55]) addBox(b, x + o - .15, x + o + .15, -2, h, z - .5, z + .5, 0x8f8a80); }
  addBox(b, 17.5, 23, -2, 2.1, 48.4, 48.9, RUST[0]); for (const x of [-16, 16]) { addBox(b, x - .1, x + .1, -2, 3.8, 48, 48.2, 0x3f3d3b); addBox(b, x - .25, x + .25, 3.8, 4.3, 47.85, 48.35, 0xeee3c8, GLOW); }
  poles(L, [30, 33, 36], 49.5, 10);
  turn(L, 48);
}
