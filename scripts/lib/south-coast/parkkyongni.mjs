// Park Kyongni Memorial Hall, Sanyang-eup, Tongyeong (opened 2010).
// Sources: footprint 35 x 20 m and its direction from OpenStreetMap (ODbL); opening and the hall's purpose from
// https://m.knnews.co.kr/mView.php?idxno=895976. Four bars round an open court, flat brown roofs,
// the glazed east wing and the pale walk along the south come from an aerial view (viewed only). Estimated: storey height,
// window layout, brick colour, court planting and the garden pieces (bronze figure, stone slabs, jars).
import { createLeveled, addBox, addStrut, addBlob, ribbon, tube, lathe, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtain } from '../west-gyeongnam/modern.mjs';
import { placedL, facet, loft, stairs, lampPost } from './parts.mjs';

const BRICK = 0x8d6250, BRICK2 = 0x7b5444, ZINC = 0x6a7276, WOOD = 0x93704f, STONE = 0xb9b3a6, FRAME = 0x3d4448, PANE = 0x587079, CONC = 0xc4c0b6;

const course = (d, e, s0, s1, y0, y1, o = .012) => { for (let y = y0 + .4; y < y1; y += .4) ribbon(d, [e.p(s0, y, o), e.p(s1, y, o)], .035, 0xa58a7b); };

export function parkkyongni() {
  const L = createLeveled({ seed: 51, flat: true, emissive: [1, .85, .58], matte: { rough: .82 } }), M = placedL(L, { x: -1, z: -1, ry: .29 }), { b, d } = M; // local +z faces the road
  const Y = .3, H = 5, T = H + .55, X0 = -16.2, X1 = 19.3, C = [-6.9, 10, -3, 3.4], ROOF = 0x877c71;
  addBox(b, X0 - .3, 22.8, -4, Y, -9.3, 9.4, STONE); const wall = (p, q, fn) => { const e = edge(p, q, 1); fn(e, H); };
  const plain = (e, s0, s1, y0, y1) => { e.quad(b, s0, s1, y0, y1, 0, BRICK); course(d, e, s0, s1, y0, y1); };
  const slots = (e, s0, s1, y1, n, w, lit = -1) => { // tall narrow windows in brick
    const g = (s1 - s0) / n; plain(e, s0, s1, Y, 1.0); plain(e, s0, s1, 3.5, y1);
    for (let i = 0; i < n; i++) { const a = s0 + g * i + (g - w) / 2, c = a + w; plain(e, s0 + g * i, a, 1.0, 3.5); plain(e, c, s0 + g * (i + 1), 1.0, 3.5); e.quad(b, a, c, 1.0, 3.5, -.22, i === lit ? 0xffdfa8 : PANE, i === lit ? GLOW : GLASS);
      for (const [p1, p2] of [[a, 1], [c, -1]]) facet(b, [e.p(p1, 1, 0), e.p(p1, 3.5, 0), e.p(p1, 3.5, -.22), e.p(p1, 1, -.22)], e.p(p1 - p2, 2, -.1), BRICK2); e.bar(b, a - .08, c + .08, .88, 1.0, -.22, .08, CONC); e.bar(d, a, c, 2.6, 2.67, -.22, -.14, FRAME); e.bar(d, (a + c) / 2 - .03, (a + c) / 2 + .03, 1.0, 3.5, -.22, -.14, FRAME); e.bar(d, a - .08, c + .08, 3.5, 3.72, 0, .04, BRICK2); }
  };
  const glazed = (e, s0, s1, y, n, lit = 9) => { e.quad(b, 0, s0, Y, y, 0, BRICK); e.quad(b, s1, e.len, Y, y, 0, BRICK); e.quad(b, s0, s1, 3.5, y, 0, BRICK); course(d, e, 0, e.len, 3.4, y); course(d, e, 0, s0, Y, 3.5); course(d, e, s1, e.len, Y, 3.5);
    const g = (s1 - s0) / n; for (let k = 0; k <= n; k++) { const x = s0 + k * g; e.bar(k % 2 ? d : b, x - .05, x + .05, Y, 3.5, -.2, -.05, FRAME); if (k < n) { const on = k % lit === lit - 2; e.quad(b, x, x + g, Y, 3.5, -.2, on ? 0xe6cfa0 : PANE, on ? GLOW : GLASS); } } e.bar(b, s0, s1, 2.5, 2.6, -.2, -.07, FRAME); e.bar(d, s0, s1, Y, Y + .12, -.2, -.07, FRAME); };
  // Outer walls. Points run clockwise seen from above, so every wall faces out.
  wall([X0, -9], [X1, -9], (e, y) => slots(e, 0, e.len, y, 9, .9)); wall([X1, -9], [X1, -.4], (e, y) => { plain(e, 0, e.len, Y, y); });
  wall([X1, -.4], [13.4, -.4], (e, y) => glazed(e, .8, e.len - .4, y, 3)); wall([13.4, -.4], [13.4, 9], (e, y) => plain(e, 0, e.len, Y, y));
  wall([13.4, 9], [4.4, 9], (e, y) => slots(e, 0, e.len, y, 4, 1.3, 2)); wall([-1.4, 9], [X0, 9], (e, y) => slots(e, 0, e.len, y, 6, 1.3, 1)); wall([X0, 9], [X0, -9], (e, y) => { plain(e, 0, e.len, Y, y); e.quad(b, 6.4, 11.6, 1.1, 3.7, .02, PANE, GLASS); for (const s of [6.4, 9, 11.6]) e.bar(d, s - .04, s + .04, 1.1, 3.7, .02, .1, FRAME); for (const v of [1.1, 3.7]) e.bar(b, 6.3, 11.7, v - .06, v + .06, 0, .12, FRAME); });
  // Way in: a recess in the south bar with glass doors and a timber soffit.
  wall([4.4, 6.2], [-1.4, 6.2], (e, y) => glazed(e, .5, e.len - .5, y, 4, 4)); wall([4.4, 9], [4.4, 6.2], (e, y) => plain(e, 0, e.len, Y, y)); wall([-1.4, 6.2], [-1.4, 9], (e, y) => plain(e, 0, e.len, Y, y));
  addBox(b, -1.4, 4.4, 3.7, H, 6.2, 9, WOOD, 0, { bottom: true }); addBox(b, -1.8, 4.8, 3.5, 3.72, 8.4, 10.6, WOOD, 0, { bottom: true }); addBox(b, -1.9, 4.9, 3.72, 3.82, 8.4, 10.7, ZINC); for (const x of [-1.5, 4.5]) addBox(b, x - .11, x + .11, 0, 3.5, 10.2, 10.42, WOOD); for (const x of [.2, 2.8]) addBox(b, x - .5, x + .5, 3.44, 3.5, 7.6, 7.9, 0xffdfa8, GLOW, { bottom: true, top: false });
  const blob = o => { const q = b.at([o.x, o.y, o.z]); addBlob(L.b, { ...o, x: q[0], y: q[1], z: q[2] }); };
  // Court: glass on three sides, lawn, a pine and shrubs.
  wall([C[1], C[2]], [C[0], C[2]], (e, y) => glazed(e, .6, e.len - .6, y, 9, 5)); wall([C[0], C[2]], [C[0], C[3]], (e, y) => plain(e, 0, e.len, Y, y)); wall([C[0], C[3]], [C[1], C[3]], (e, y) => glazed(e, .6, e.len - .6, y, 9, 4)); wall([C[1], C[3]], [C[1], C[2]], (e, y) => glazed(e, .6, e.len - .6, y, 3, 3));
  addBox(b, C[0], C[1], Y, Y + .06, C[2], C[3], 0x6f7350); addBox(b, C[0] + 5.5, C[1], Y + .06, Y + .1, C[3] - 1.6, C[3], STONE); addStrut(b, [-4.6, 0, .2], [-4.2, 4.8, -.1], .2, 0x5f4a3b); for (const [x, y, z, r] of [[-4.2, 5.4, -.2, 2.1], [-5.2, 6.1, .6, 1.5], [-3.2, 6.4, -1, 1.5], [-4.3, 7.3, .1, 1.2]]) blob({ x, y, z, rx: r, ry: r * .62, rz: r, sub: 1, hex: 0x54683f, seed: x * 9 | 0 }); for (const [x, z, r] of [[1.4, -1.9, .6], [2.8, -2, .5], [6.6, -1.9, .7], [-1.2, 1.9, .5]]) blob({ x, y: .7, z, rx: r * 1.2, ry: r * .8, rz: r, sub: 0, hex: 0x68794a, seed: x * 5 | 0 });
  // Flat roofs in narrow strips with a brick upstand and a pale cap round the court.
  const deck = (x0, x1, z0, z1) => { b.pushQuad(0, [x0, H + .3, z0], [x0, H + .3, z1], [x1, H + .3, z1], [x1, H + .3, z0], ROOF, [0, 1, 0]); const n = Math.round((x1 - x0) / 1.1); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; d.pushQuad(0, [x - .04, H + .315, z0], [x - .04, H + .315, z1], [x + .04, H + .315, z1], [x + .04, H + .315, z0], 0x6d6359, [0, 1, 0]); } };
  deck(X0, X1, -9, C[2]); deck(X0, C[0], C[2], C[3]); deck(C[1], 13.4, C[2], C[3]); deck(13.4, X1, C[2], -.4); deck(X0, 13.4, C[3], 9);
  const curb = (x0, x1, z0, z1, hex = BRICK2) => { addBox(b, x0, x1, H - .02, T, z0, z1, hex); addBox(b, x0 - .04, x1 + .04, T, T + .07, z0 - .04, z1 + .04, hex === BRICK2 ? 0x8a7a6c : CONC); };
  curb(X0 - .1, X1 + .1, -9.1, -8.8); curb(X0 - .1, X0 + .2, -8.8, 8.8); curb(X0 - .1, 13.5, 8.8, 9.15); curb(X1 - .2, X1 + .1, -8.8, -.3); curb(13.5, X1 - .2, -.5, -.3); curb(13.2, 13.5, -.5, 8.8); curb(C[0] - .3, C[1] + .3, C[2] - .3, C[2], CONC); curb(C[0] - .3, C[1] + .3, C[3], C[3] + .3); curb(C[0] - .3, C[0], C[2], C[3]); curb(C[1], C[1] + .3, C[2], C[3]);
  // Glazed east wing, lower, with a pale glass roof.
  { const h = 3.6; wall([22.6, .9], [22.6, 8.3], (e) => curtain(M, e, 0, e.len, Y, h, { step: 1.5, rows: 2, depth: .05, glass: PANE, frame: CONC, major: 2 })); wall([22.6, 8.3], [13.5, 8.3], (e) => curtain(M, e, 0, e.len, Y, h, { step: 1.5, rows: 2, depth: .05, glass: PANE, frame: CONC, major: 2, lit: (c, r) => !r && c % 3 === 1, glow: 0xe6cfa0 })); wall([13.5, .9], [22.6, .9], (e) => curtain(M, e, 0, e.len, Y, h, { step: 1.5, rows: 2, depth: .05, glass: PANE, frame: CONC, major: 2 }));
    b.pushQuad(GLASS, [13.4, h + .7, .7], [13.4, h + .7, 8.5], [22.9, h + .1, 8.5], [22.9, h + .1, .7], 0x9db1b0, [.06, 1, 0]); for (let k = 0; k <= 8; k++) { const z = .7 + k * .975; addStrut(k % 2 ? d : b, [13.4, h + .74, z], [22.9, h + .14, z], .09, CONC); } for (const [x, y] of [[16.6, .5], [19.8, .3], [22.9, .1]]) addStrut(b, [x, h + y, .7], [x, h + y, 8.5], .1, CONC); }
  // Pale walk along the whole front with a low wall, brick path down to the road, retaining wall to the west.
  addBox(b, -16.4, 22, -4, .16, 9.4, 12, 0xd2c4b6); for (let k = 0; k < 19; k++) addBox(d, -15.4 + k * 2, -15.36 + k * 2, .16, .172, 9.5, 11.9, 0xa99a8c); addBox(b, -34, -16.4, -4, .5, 11.5, 11.9, 0xd2cec4); addBox(b, -16.4, -1.4, .16, .62, 11.7, 12, 0xd2cec4); addBox(b, 4.6, 22, .16, .62, 11.7, 12, 0xd2cec4);
  stairs(b, { x: 1.6, y: -.74, z: 12 + 6 * .34, n: 6, rise: .15, run: .34, w: 5.4, hex: STONE, foot: -3 });

  // Garden pieces: the writer in bronze on a low stone, two inscribed slabs left blank, jars on a stone bench.
  { const G = placedL(M, { x: 19.6, y: .16, z: 10.4, ry: -.3 }), BR = 0x5f5445; loft(G.b, [[-.7, 0, .55], [.7, 0, .55], [.75, 0, -.55], [-.7, 0, -.55]], [[-.6, .42, .5], [.62, .42, .45], [.62, .42, -.48], [-.62, .42, -.45]], 0x99938a);
    lathe(G.b, 0, 0, [[.33, .42], [.29, .7], [.22, 1.12], [.2, 1.3], [.25, 1.55], [.2, 1.72], [.08, 1.8], [.07, 1.88]], BR, { sides: 9 }); lathe(G.b, 0, .02, [[.05, 1.86], [.11, 1.92], [.125, 2.02], [.1, 2.12], [0, 2.17]], BR, { sides: 8 }); lathe(G.d, 0, -.11, [[.02, 1.98], [.08, 2.03], [.02, 2.09]], BR, { sides: 6 });
    for (const s of [1, -1]) tube(G.b, [[s * .23, 1.66, 0], [s * .29, 1.38, .04], [s * .1, 1.2, .24]], .055, BR, { sides: 5 }); addBox(G.d, -.13, .13, 1.17, 1.24, .2, .36, 0x4c4337); }
  for (const [x, z, r, h] of [[16.4, 10.6, 0, 1.5], [6.6, 10.8, .1, .95]]) { const G = placedL(M, { x, y: .16, z, ry: r }); loft(G.b, [[-.85, 0, .22], [.8, 0, .24], [.85, 0, -.2], [-.8, 0, -.22]], [[-.7, h, .14], [.72, h * .92, .15], [.7, h * .92, -.13], [-.68, h, -.14]], 0x8c877d); facet(G.d, [[-.5, h * .25, .215], [.5, h * .25, .215], [.46, h * .78, .175], [-.46, h * .78, .175]], [0, h / 2, -1], 0x57534c); }
  addBox(b, -23.5, -18.4, -4, .35, 4.5, 8.6, STONE);
  [[-22.6, 2.4, .42], [-21.5, 2.5, .5], [-20.3, 2.4, .46], [-19.2, 2.6, .4], [-22.3, 3.6, .34], [-21.2, 3.8, .38], [-20.1, 3.7, .33], [-19.3, 3.8, .28], [-21.8, 4.8, .26], [-20.8, 4.9, .28], [-19.8, 4.8, .22]].forEach(([x, z0, r], i) => { const z = z0 + 3, B = i < 7 ? b : d, y = .35; lathe(B, x, z, [[r * .62, y], [r * .95, y + r * .9], [r, y + r * 1.35], [r * .82, y + r * 1.95], [r * .72, y + r * 2.05]], i % 3 ? 0x5a3d2e : 0x6a4833, { sides: 9 }); lathe(B, x, z, [[r * .84, y + r * 2.03], [r * .7, y + r * 2.2], [r * .16, y + r * 2.28], [r * .14, y + r * 2.42], [0, y + r * 2.45]], 0x4c3529, { sides: 9 }); });
  // Bench, name board without lettering, lamps.
  addBox(b, 8.6, 12.6, .54, .62, 9.7, 10.2, WOOD, 0, { bottom: true }); for (const x of [9, 10.6, 12.2]) addBox(d, x - .08, x + .08, .16, .54, 9.75, 10.15, STONE);
  addBox(b, 5.6, 8.6, -3, 1.3, 12.7, 13.05, BRICK2); addBox(b, 5.5, 8.7, 1.3, 1.4, 12.62, 13.13, CONC); addBox(d, 5.9, 8.3, .5, 1.05, 13.05, 13.08, 0x4a4f50);
  for (const [x, z] of [[-3, 11.3], [13.6, 11.3], [-15.6, 11.3]]) { const p = b.at([x, 0, z]); lampPost(L, p[0], p[2], 3.3, 0); }
  return L;
}
