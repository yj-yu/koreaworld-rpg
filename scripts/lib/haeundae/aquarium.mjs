// Haeundae aquarium: the halls are underground, the street sees a round glass entrance and a wave-shaped wing.
import { createLeveled, surface, tube, lathe, slab, railing, GLASS, GLOW } from '../leveled-kit.mjs';

const WHITE = 0xd0d2cf, BLUE = 0x3e7f9e, STEEL = 0xb9c0c3, STONE = 0xaaa69b;
const { cos, sin, PI } = Math;
// Map outlines (ODbL), local metres: drum centre and radius, then the two long edges of the wing.
const DRUM = [0, 1.5, 9.8];
const INNER = [[-14.5, 27.8], [-13.4, 23.8], [-8.7, 17.2], [-1.6, 13.6], [9.2, 10.5], [14.3, 5], [15.5, 1.6]];
const OUTER = [[-14.4, 27.9], [-8.2, 26.5], [-1.5, 26.8], [3.3, 26.3], [11.9, 21], [16.4, 11.9], [15.6, 1.6]];
const spline = P => t => { const s = Math.min(.99999, Math.max(0, t)) * (P.length - 1), i = Math.floor(s), f = s - i, g = k => P[Math.min(P.length - 1, Math.max(0, k))];
  return [0, 1].map(m => { const [a, b, c, e] = [g(i - 1)[m], g(i)[m], g(i + 1)[m], g(i + 2)[m]]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3); }); };

export function aquarium() {
  const L = createLeveled({ emissive: [.5, .85, 1], matte: { rough: .5, metal: .08 }, glass: { rough: .1, metal: .35 }, seed: 31 }), { b, d } = L;
  const inn = spline(INNER), out = spline(OUTER), mid = (t, k) => { const a = inn(t), c = out(t); return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]; };
  const N = 44, arch = t => Math.pow(sin(PI * Math.min(1, Math.max(0, .04 + t * .9))), .6);
  const eaveIn = t => 2.2 + 5.2 * arch(t), eaveOut = t => 2 + 2.4 * arch(t), wall = k => .06 + .88 * k;
  // Wave roof: high towards the drum, rolling down to the beach side.
  const roof = (t, k) => { const [x, z] = mid(t, -.12 + 1.24 * k), y = eaveIn(t) + (eaveOut(t) - eaveIn(t)) * k + 1.35 * arch(t) * sin(PI * Math.min(1, k * 1.1)) + .28 * sin(t * PI * 9) * k; return [x, y, z]; };
  surface(b, roof, N, 8, (t, k) => [0xd98c8a, 0xd47c7b, 0xc96a6a, 0xd98784, 0xdb908c, 0xd88a87][Math.min(5, Math.floor(k * 6))]);
  surface(b, (t, k) => { const p = roof(t, 1 - k); return [p[0], p[1] - .32, p[2]]; }, N, 4, 0x9aa6ab);
  for (const k of [0, 1]) { surface(b, (t, v) => { const p = roof(t, k); return [p[0], p[1] - .32 + .34 * v, p[2]]; }, N, 1, WHITE); }
  tube(b, Array.from({ length: N + 1 }, (_, i) => { const p = roof(i / N, 0); return [p[0], p[1] - .36, p[2]]; }), .07, 0xc4eef4, { sides: 4, bucket: GLOW });
  for (let i = 1; i < 22; i++) tube(d, Array.from({ length: 6 }, (_, k) => { const p = roof(i / 22, .06 + k / 5 * .93); return [p[0], p[1] + .01, p[2]]; }), .03, 0xbf6a69, { sides: 3 });
  // Glass towards the entrance court, tiled wall towards the beach.
  const face = (k, m, hex, y0, up, o = 0) => surface(b, (t, v) => { const q = .05 + .9 * t, p = mid(q, wall(k) + o), y1 = roof(q, (wall(k) + .12) / 1.24)[1] - .25; return [p[0], y0 + (up * y1 - y0) * v, p[1]]; }, N, 1, hex, m);
  face(0, GLASS, 0x4b7f90, .3, 1); face(0, 0, STONE, -3, .06);
  face(1, 0, 0xb9c3c3, -3, 1);
  for (let i = 0; i <= 30; i++) { const q = .05 + .9 * i / 30, p = mid(q, wall(0) - .01), y1 = roof(q, .145)[1] - .25; tube(i % 2 ? d : b, [[p[0], 0, p[1]], [p[0], y1, p[1]]], .06, STEEL, { sides: 4 }); }
  for (const y of [2.7, 4.6]) tube(d, Array.from({ length: 34 }, (_, i) => mid(.12 + .76 * i / 33, wall(0) - .01)).map(p => [p[0], y, p[1]]), .045, STEEL, { sides: 3 });
  // Lit doors and blue fish-tank panes (estimated).
  for (let i = 0; i < 30; i++) if (i > 3 && i < 26 && (i % 5 === 2 || i % 5 === 3)) { const g = (j, y) => { const p = mid(.05 + .9 * (j / 30), wall(0) - .008); return [p[0], y, p[1]]; }; b.pushQuad(GLOW, g(i + .08, .25), g(i + .92, .25), g(i + .92, 2.55), g(i + .08, 2.55), i % 2 ? 0x86b7c3 : 0xb9c9c3); }
  // Portholes along the beach wall.
  for (let i = 0; i < 9; i++) { const q = .17 + i * .082, p = mid(q, wall(1) + .012), a = mid(q - .01, wall(1)), c = mid(q + .01, wall(1)), l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], r = .42 + .2 * (i % 3), y = 2 + .35 * sin(i * 1.7);
    const o = [(p[0] - mid(q, .5)[0]), (p[1] - mid(q, .5)[1])], ol = Math.hypot(...o), n = o.map(v => v / ol * .09), g = R => Array.from({ length: 14 }, (_, k) => [p[0] + t[0] * R * cos(k / 7 * PI) + n[0], y + R * sin(k / 7 * PI), p[1] + t[1] * R * cos(k / 7 * PI) + n[1]]), G = g(r);
    for (let k = 1; k < 13; k++) b.pushTri(i % 3 ? GLASS : GLOW, G[0], G[k], G[k + 1], i % 3 ? 0x3c6b7d : 0x9fcfda); tube(b, g(r + .05), .06, WHITE, { sides: 4, closed: true }); }

  // Round entrance hall: glass drum, broad white ring, shallow glass cone.
  const [cx, cz, R] = DRUM, S = 40;
  lathe(b, cx, cz, [[R + 2.6, -2], [R + 2.6, .1], [R - .4, .14]], STONE, { sides: S });
  for (const r of [R + .9, R + 1.9]) tube(d, Array.from({ length: S }, (_, i) => [cx + r * cos(i / S * 2 * PI), .12, cz + r * sin(i / S * 2 * PI)]), .025, 0x87837a, { sides: 3, closed: true });
  lathe(b, cx, cz, [[R - .6, -3], [R - .6, .5]], WHITE, { sides: S });
  lathe(b, cx, cz, [[R - .6, .5], [R - .6, 3.35]], 0x4b7f90, { sides: S, bucket: GLASS });
  lathe(b, cx, cz, [[R - .6, 3.35], [R + .7, 3.3], [R + .8, 3.45], [R + .8, 3.95], [R + .3, 4.1], [0, 4.45]], 0xe0ddd6, { sides: S });
  // Roof light set off the middle: dark ring round a pale dome, read from an aerial view.
  const [ox, oz] = [cx + 1.8, cz + 1.3];
  lathe(b, ox, oz, [[4.75, 4.1], [4.75, 4.85], [4.5, 4.85], [2.5, 4.6]], 0x77705f, { sides: 32 }); lathe(b, ox, oz, [[2.5, 4.5], [2.5, 5], [1.7, 5.5], [.8, 5.75], [0, 5.8]], 0xc9cbb4, { sides: 24, bucket: GLASS });
  for (let i = 0; i < 24; i++) { const a = i / 12 * PI, c = cos(a), s = sin(a); tube(d, [[ox + 4.5 * c, 4.88, oz + 4.5 * s], [ox + 2.5 * c, 4.64, oz + 2.5 * s]], .05, 0x5f594b, { sides: 3 }); }
  lathe(b, cx, cz, [[R - .15, 3.22], [R + .25, 3.2]], 0xc4eef4, { sides: S, bucket: GLOW });
  for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, r = R - .56; tube(i % 2 ? d : b, [[cx + r * cos(a), .5, cz + r * sin(a)], [cx + r * cos(a), 3.35, cz + r * sin(a)]], .05, STEEL, { sides: 4 }); }
  // Doors on the street side (north) under a small canopy, blank name board above.
  const door = (a0, a1, r, y0, y1, hex, m = 0, k = b) => lathe(k, cx, cz, [[r, y0], [r, y1]], hex, { sides: 6, from: a0, to: a1, bucket: m });
  const A = -PI / 2;
  door(A - .3, A + .3, R - .5, .14, 2.6, 0xb9d6da, GLOW);
  for (let i = -3; i <= 3; i++) { const a = A + i * .1, r = R - .46; tube(b, [[cx + r * cos(a), .1, cz + r * sin(a)], [cx + r * cos(a), 2.65, cz + r * sin(a)]], .05, 0x65757c, { sides: 4 }); }
  lathe(b, cx, cz, [[R - .4, 2.7], [R + 2.3, 2.85], [R + 2.3, 3], [R - .4, 3.05]], BLUE, { sides: 10, from: A - .4, to: A + .4 });
  door(A - .34, A + .34, R + .86, 3.3, 4.7, BLUE); door(A - .3, A + .3, R + .9, 3.5, 4.5, 0xd2d6d3);
  for (const a of [A - .36, A + .36]) tube(b, [[cx + (R + 2.1) * cos(a), .1, cz + (R + 2.1) * sin(a)], [cx + (R + 2.1) * cos(a), 2.9, cz + (R + 2.1) * sin(a)]], .08, STEEL, { sides: 6 });
  // Link between drum and wing.
  surface(b, (s, v) => { const x = 3 + 5 * s, z0 = cz + Math.sqrt((R - .8) ** 2 - (x - cx) ** 2), z1 = inn(.6 + .06 * s)[1] + 1.4; return [x, 3.2, z0 + (z1 - z0) * v]; }, 4, 1, WHITE);
  const wing = [...Array.from({ length: 8 }, (_, i) => mid(.05 + .9 * i / 7, wall(0))), ...Array.from({ length: 8 }, (_, i) => mid(.95 - .9 * i / 7, wall(1)))].map(p => p.map(v => +v.toFixed(1)));
  const drum = Array.from({ length: 14 }, (_, i) => [+(cx + (R - .5) * cos(i / 7 * PI)).toFixed(1), +(cz + (R - .5) * sin(i / 7 * PI)).toFixed(1)]);
  return { L, coll: [{ pts: drum, h: 5 }, { pts: wing, h: 7 }] };
}
