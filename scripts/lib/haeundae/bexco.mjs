// BEXCO first exhibition centre: 243 x 108 m column-free hall, curved glass gallery, convention block.
import { createLeveled, surface, ribbon, tube, slab, walls, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, shopfront } from './frame.mjs';

// u runs along the hall (towards the south-south-east), w towards the east-north-east.
const F = frame([0, 0], [.439, .8985], [.8985, -.439]);
const U0 = -123, U1 = 120, W0 = -38, W1 = 70, BAYS = 27, STEP = (U1 - U0) / BAYS;
const ROOF = 0xb9bdc0, PANEL = 0xb4b8ba, TRIM = 0x868e94, WHITE = 0xcfd0cd, GLASSY = 0x5a808c;
const sin = Math.sin, PI = Math.PI;
// Bowstring section: low on the loading side, high above the gallery.
const bow = w => { const t = (w - W0) / (W1 - W0); return 22.5 - 8 * t + 5.4 * 4 * t * (1 - t) * .9; };
const TILT = 2.3;
const G0 = -114, G1 = 104, front = u => -55 - 29 * Math.pow(sin(PI * Math.min(1, Math.max(0, (u - G0) / (G1 - G0 + 26)))), .9);
const lerp = (a, b, t) => a + (b - a) * t;

export function bexco() {
  const L = createLeveled({ emissive: [1, .83, .58], matte: { rough: .55, metal: .15 }, glass: { rough: .14, metal: .4 }, seed: 5 }), { b, d } = L;
  // Twenty-seven inclined roof bays with a clerestory band between each pair.
  const N = 9, W = k => lerp(W0 - 1.5, W1 + 2, k / N);
  for (let i = 0; i < BAYS; i++) {
    const u0 = U0 + i * STEP, u1 = u0 + STEP;
    surface(b, (s, t) => { const w = lerp(W0 - 1.5, W1 + 2, 1 - t); return F.at(lerp(u0, u1 + .7, s), bow(w) + TILT * s, w); }, 1, N, ROOF);
    for (let k = 0; k < N; k++) {
      const a = W(k), c = W(k + 1);
      F.quad(b, [u1, bow(a) + .1, a], [u1, bow(c) + .1, c], [u1, bow(c) + TILT, c], [u1, bow(a) + TILT, a], 0x4d6a78, GLASS);
      F.quad(b, [u1 + .7, bow(a) + TILT - .45, a], [u1 + .7, bow(c) + TILT - .45, c], [u1 + .7, bow(c) + TILT, c], [u1 + .7, bow(a) + TILT, a], WHITE);
      for (const f of [.5]) { const w = lerp(a, c, f); F.line(d, [[u1 + .04, bow(w) + .1, w], [u1 + .04, bow(w) + TILT, w]], .06, TRIM, { sides: 3 }); }
    }
    for (const w of [W0 - 1.5, W1 + 2]) F.quad(b, [u0, bow(w) - .9, w], [u1 + .7, bow(w) - .9, w], [u1 + .7, bow(w) + TILT, w], [u0, bow(w), w], WHITE);
    // Standing seams.
    for (const f of [.5]) F.line(d, Array.from({ length: 5 }, (_, k) => { const w = lerp(W0 - 1, W1 + 1.5, k / 4); return [lerp(u0, u1, f), bow(w) + TILT * f + .04, w]; }), .06, 0x9fa5a9, { sides: 3 });
  }
  // End walls follow the bow. Tall glazing sits in the middle bays of the north end.
  for (const [u, sg] of [[U0, -1], [U1, 1]]) for (let k = 0; k < N; k++) {
    const a = k ? W(k) : W0, c = k < N - 1 ? W(k + 1) : W1, y = w => bow(w) + (sg > 0 ? TILT - .5 : .05);
    F.quad(b, [u, -3, a], [u, -3, c], [u, y(c), c], [u, y(a), a], PANEL);
    F.quad(b, [u + sg * .14, 7.2, a + .5], [u + sg * .14, 7.2, c - .5], [u + sg * .14, 9.6, c - .5], [u + sg * .14, 9.6, a + .5], 0x4d6a78, GLASS);
    F.box(b, u - .3, u + .3, -1, bow(c) + .4, c - .3, c + .3, TRIM);
    if (k % 2 === 1) { F.box(b, u + sg * .05 - .12, u + sg * .05 + .12, 0, 5.6, a + 2.5, c - 2.5, 0x6d7a84); for (let y = .8; y < 5.4; y += 1.3) F.box(d, u + sg * .2 - .05, u + sg * .2 + .05, y, y + .06, a + 2.5, c - 2.5, 0x59656e); }
  }
  // Long walls. The loading side has truck doors, a canopy and a high window band.
  F.quad(b, [U0, -3, W0], [U1, -3, W0], [U1, 22, W0], [U0, 22, W0], PANEL);
  F.quad(b, [U0, -3, W1], [U1, -3, W1], [U1, 14.6, W1], [U0, 14.6, W1], PANEL);
  F.quad(b, [U0, 0, W1 + .08], [U1, 0, W1 + .08], [U1, 1.3, W1 + .08], [U0, 1.3, W1 + .08], 0x74797b);
  for (let i = 0; i < BAYS; i++) {
    const u = U0 + i * STEP;
    F.box(b, u - .35, u + .35, -1, 14.6, W1, W1 + .9, TRIM);
    F.quad(b, [u + .6, 10.2, W1 + .1], [u + STEP - .6, 10.2, W1 + .1], [u + STEP - .6, 12.4, W1 + .1], [u + .6, 12.4, W1 + .1], 0x4d6a78, GLASS);
    if (i % 3 !== 1) {
      F.quad(b, [u + 1.8, 0, W1 + .13], [u + 7.2, 0, W1 + .13], [u + 7.2, 6, W1 + .13], [u + 1.8, 6, W1 + .13], 0x7b8a95);
      for (let y = .7; y < 6; y += 1.3) F.quad(d, [u + 1.8, y, W1 + .17], [u + 7.2, y, W1 + .17], [u + 7.2, y + .07, W1 + .17], [u + 1.8, y + .07, W1 + .17], 0x616e78);
      F.box(b, u + 4, u + 5, 6.45, 6.65, W1 + .1, W1 + .3, 0xf3dfb4, GLOW);
    }
  }
  F.box(b, U0 + 4, U1 - 4, 7, 7.35, W1 + .9, W1 + 4.6, WHITE, 0, { bottom: 0x9da2a5 });

  // Curved gallery. The glass leans out, then the shell folds over to the hall.
  const span = G1 - G0, FR = 27, P = (u, o, y) => F.at(u, y, front(u) - o);
  const lean = y => 3.4 * sin(Math.min(1, y / 15) * PI * .5);
  const wall = (s, t) => { const y = 15 * t; return P(lerp(G0, G1, s), lean(y), y); };
  surface(b, wall, 54, 4, GLASSY, GLASS);
  F.prism(b, [[G0, W0], ...Array.from({ length: 28 }, (_, i) => { const u = lerp(G0, G1, i / 27); return [u, front(u) - .5]; }), [G1, W0]], -3, .32, 0x9a9890);
  const shell = (s, t) => { const u = lerp(G0 - 1.5, G1, s), w = lerp(front(u) - 5.6, W0, t); return F.at(u, 15.35 + 6.9 * sin(t * PI * .5), w); };
  surface(b, (s, t) => shell(s, 1 - t), 40, 5, 0xc3c6c7);
  surface(b, (s, t) => { const u = lerp(G0 - 1.5, G1, s), w = lerp(front(u) - 5.6, front(u) - 3.2, t); return F.at(u, 14.75 + .2 * t, w); }, 40, 1, 0xa3a8aa);
  surface(b, (s, t) => { const u = lerp(G0 - 1.5, G1, s); return F.at(u, 14.75 + .6 * t, front(u) - 5.6); }, 40, 1, WHITE);
  for (let i = 1; i < 27; i++) tube(d, [0, .3, .62, 1].map(t => { const p = shell(i / 27, t); return [p[0], p[1] + .04, p[2]]; }), .07, 0x9fa5a9, { sides: 3 });
  // North end of the gallery.
  { const u = G0, f = front(u), o = [[f, 0], [f - lean(8), 8], [f - 3.4, 15], [lerp(f, W0, .5), 20], [W0, 22], [W0, 0]];
    for (let i = 1; i + 1 < o.length; i++) b.pushTri(GLASS, ...[o[0], o[i], o[i + 1]].map(([w, y]) => F.at(u, y, w)), 0x537481); }
  // Pipe columns carry the curved truss: one frame every 8 m.
  for (let i = 0; i <= FR; i++) {
    const u = lerp(G0, G1, i / FR);
    tube(b, [0, 5, 10, 15].map(y => P(u, lean(y) + .16, y)), .16, WHITE, { sides: 4 });
    tube(b, [P(u, 6.4, .2), P(u, 5.1, 14.9)], .15, WHITE, { sides: 5 });
    if (i < FR) { const v = lerp(G0, G1, (i + 1) / FR); for (const y of [9.6, 12.6]) tube(d, [P(u, lerp(6, 5.2, y / 15), y), P(v, lean(22 - y) + .2, 22.2 - y)], .06, WHITE, { sides: 3 }); }
  }
  for (const y of [4.8, 9.6, 12.8]) tube(b, Array.from({ length: 41 }, (_, i) => { const u = lerp(G0, G1, i / 40); return P(u, lerp(6.4, 5.1, y / 15), y); }), .11, WHITE, { sides: 3 });
  for (let r = 1; r < 10; r++) { const y = r * 1.5; ribbon(d, Array.from({ length: 28 }, (_, i) => P(lerp(G0, G1, i / 27), lean(y) + .07, y)), .08, 0xaab4b8); }
  for (let i = 0; i < FR * 3; i++) if (i % 3) { const u = lerp(G0, G1, i / (FR * 3)); const p = P(u, 0, 0), q = P(u + 1, 0, 0), l = Math.hypot(q[0] - p[0], q[2] - p[2]); ribbon(d, [0, 7.5, 15].map(y => P(u, lean(y) + .07, y)), .08, 0xaab4b8, { across: [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l] }); }
  // Gallery floors seen through the glass at night (estimated).
  for (let i = 0; i < FR; i++) {
    const q = (y0, y1, a, c, hex) => { const u = lerp(G0, G1, (i + a) / FR), v = lerp(G0, G1, (i + c) / FR); b.pushQuad(GLOW, P(u, lean(y0) + .09, y0), P(v, lean(y0) + .09, y0), P(v, lean(y1) + .09, y1), P(u, lean(y1) + .09, y1), hex); };
    if (i % 4 !== 2) q(5.55, 5.95, .04, .96, 0xecd6aa);
    if (i % 3 === 0) q(.5, 2.9, .06, .94, 0xe4cda2);
  }
  // Three entrances with canopies and revolving door drums.
  const gates = [-70, -5, 60];
  for (const u of gates) {
    const f = front(u) - 1.6;
    F.box(b, u - 9, u + 9, 3.9, 4.35, f - 8.5, f + .8, WHITE, 0, { bottom: 0x9da2a5 });
    F.box(b, u - 6.4, u + 6.4, 0, 3.4, f - 2.8, f + 1, 0x456270, GLASS, { top: 0x70797e });
    F.box(b, u - 6, u + 6, 3.42, 3.6, f - 2.95, f - 2.8, 0xf5dfb0, GLOW);
    for (const s of [-8, 8]) F.line(b, [[u + s, 0, f - 7.6], [u + s, 3.9, f - 7.6]], .16, TRIM, { sides: 6 });
    for (const s of [-6.4, -3.2, 0, 3.2, 6.4]) F.box(d, u + s - .07, u + s + .07, 0, 3.4, f - 2.9, f - 2.78, 0xc2c7c8);
    F.prism(b, [[u - 11, f - 9.4], [u + 11, f - 9.4], [u + 11, f + 1.6], [u - 11, f + 1.6]], -1, .16, 0xa7a49b);
  }

  // Convention block at the south end, with a rounded glass corner to the square.
  const curve = Array.from({ length: 7 }, (_, i) => { const a = PI * (1 + i / 12); return [106 + 18 * Math.cos(a), -94 + 19 * sin(a)]; });
  const con = [[88, -44], ...curve, [118.5, -113.5], [140, -78.5], [127, -55], [121, -44]];
  F.prism(b, con, -3, 25, PANEL, { top: 0x8f9290 });
  walls(F.flat(con), (e, i) => {
    const glassy = i >= 1 && i <= 8;
    for (const [y0, y1] of glassy ? [[.1, 5.6], [6.6, 11.8], [12.8, 18], [19, 23.4]] : [[7, 9], [13.2, 15.2], [19.4, 21.4]])
      shopfront(L, e, { s0: i > 1 && i < 7 ? 0 : 1, s1: i > 1 && i < 7 ? e.len : e.len - 1, y0, y1, bay: 3, o: .14, glass: GLASSY, frame: 0xa7aeb1, lit: k => (k * 5 + i * 3 + Math.round(y0)) % 11 === 0 });
    e.bar(b, 0, e.len, 24.6, 25.9, 0, .55, WHITE);
  });
  F.box(b, 97, 118, 25, 28.5, -92, -66, 0x9ca2a5);
  for (let k = 0; k < 3; k++) { F.box(b, 99 + k * 6, 103 + k * 6, 28.5, 30.1, -88, -80, 0x858c90); F.box(d, 99.6 + k * 6, 102.4 + k * 6, 30.1, 30.25, -87, -81, 0x5a6064); }
  // Entrance steps and a rail in front of the block.
  F.prism(b, [[90, -122], [116, -122], [116, -112.8], [90, -112.8]], -1, .16, 0xa7a49b);
  F.box(b, 93, 113, 4.1, 4.5, -121, -112, WHITE, 0, { bottom: 0x9da2a5 });
  for (const u of [94.5, 111.5]) F.line(b, [[u, 0, -120], [u, 4.1, -120]], .16, TRIM, { sides: 6 });

  const r1 = p => F.flat(p).map(q => q.map(v => +v.toFixed(1)));
  const arc = Array.from({ length: 10 }, (_, i) => { const u = lerp(G0, G1, i / 9); return [u, front(u)]; });
  return { L, coll: [{ pts: r1([[U0, W0], [U1, W0], [U1, W1], [U0, W1]]), h: 22 }, { pts: r1([[G0, W0], ...arc, [G1, W0]]), h: 18 }, { pts: r1(con), h: 25 }] };
}
