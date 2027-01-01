// Daegu Culture and Arts Center: white halls with green flat roofs and glass skylights,
// an exhibition building of joined hexagons and a concert hall with folded roofs, set around a plaza.
import { createLeveled, addStrut, lathe, slab, walls, ribbon, railing } from '../leveled-kit.mjs';
import { curtain, steps, loft, ngon, grow } from '../daegu/shapes.mjs';
import { frame, hash, pane, GLASS, GLOW } from './kit.mjs';

// Roof corners read on an aerial view (pixels of 0.2273 m, view centred on the origin). Roofs lean 0.12 m west and
// 0.37 m north per metre of height there, so the walls stand that much further east and south.
const U = (h, r) => r.map(([x, y]) => [+((x - 550) * .2273 + h * .12).toFixed(1), +((y - 550) * .2273 + h * .37).toFixed(1)]);
const E0 = 1.5, H0 = 1.5, S0 = 5.5, T0 = 6.5, EH = 10;
export const WEST = U(EH, [[452, 282], [486, 266], [486, 182], [580, 222], [576, 372], [482, 413], [450, 393]]);
export const WING = U(EH, [[568, 380], [612, 378], [632, 404], [632, 480], [570, 507], [535, 490], [537, 460], [568, 435]]);
export const LONG = U(EH, [[578, 290], [640, 300], [700, 262], [700, 190], [795, 153], [835, 175], [880, 285], [858, 294], [785, 325], [632, 402], [612, 376], [578, 372]]);
export const EAST = U(EH, [[835, 165], [920, 145], [920, 100], [990, 125], [1075, 112], [1095, 200], [1066, 245], [1066, 295], [1000, 312], [945, 320], [900, 290], [880, 285]]);
export const LOWER = U(10, [[312, 640], [478, 598], [540, 628], [612, 665], [612, 765], [582, 852], [465, 918], [405, 888], [360, 880], [312, 850]]);
export const SMALLH = U(14, [[333, 575], [385, 552], [447, 585], [440, 630], [385, 655], [333, 628]]);
export const NORTH = U(6, [[170, 430], [183, 390], [250, 345], [325, 338], [356, 346], [362, 412], [275, 455], [275, 475], [228, 492], [170, 452]]);
export const STUDIO = U(8, [[208, 536], [275, 580], [268, 738], [240, 748], [210, 712]]);

export function build() {
  const L = createLeveled({ seed: 5, flat: true, matte: { rough: .68, metal: .06 }, emissive: [1, .86, .62] }), { b, d } = L;
  const C = { gran: 0xcfcabf, granL: 0xdad6cc, granD: 0xa9a498, base: 0x8f887d, green: 0x3f8a63, greenD: 0x33704f, olive: 0x6f7160, teal: 0x6fb3a2, tealD: 0x4c8a7c, sun: 0x2c3a4a, metal: 0x6d7b80, metalD: 0x525e63, metalL: 0x7d8b8f, glass: 0x46596a, steel: 0xb9bdbc, dark: 0x50575a };
  const n3 = e => e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
  const fin = (e, s, y0, y1) => { e.quad(b, s - .3, s + .3, y0, y1, .5, C.granL); for (const k of [-.3, .3]) b.pushQuad(0, e.p(s + k, y0, 0), e.p(s + k, y1, 0), e.p(s + k, y1, .5), e.p(s + k, y0, .5), C.granL, [e.dx * k * 3, 0, e.dz * k * 3]); };
  // Granite wall: plinth, slabs with joints, a deep cap, slot windows between fins.
  const stone = (ring, y0, y1, { skip = [], slots = () => true, foot = -7, seed = 1, cap = .9, roof = 0x3f8a63 } = {}) => {
    walls(ring, (e, i) => {
      e.quad(b, 0, e.len, foot, y0 + .9, .12, C.base); b.pushQuad(0, e.p(0, y0 + .9, .12), e.p(e.len, y0 + .9, .12), e.p(e.len, y0 + .9, 0), e.p(0, y0 + .9, 0), C.base, [0, 1, 0]);
      if (skip.includes(i)) return;
      e.quad(b, 0, e.len, y0 + .9, y1, 0, C.gran); e.bar(b, -.1, e.len + .1, y1 - cap, y1 + .55, 0, .3, C.granL);
      for (let y = y0 + 2.4; y < y1 - cap; y += 1.6) e.quad(d, 0, e.len, y, y + .05, .012, C.granD);
      if (e.len < 7 || !slots(i)) return;
      const n = Math.max(1, Math.round((e.len - 3) / 5.2)), w = (e.len - 3) / n;
      for (let k = 0; k < n; k++) { const m = 1.5 + (k + .5) * w, lit = hash(seed, i, k) < .2; pane(L, e, m - .75, m + .75, y0 + 2.4, y1 - cap - .8, { glass: C.glass, lit, frame: C.granD, trim: 0, sill: null, cols: 2, rows: 4, sash: C.dark }); fin(e, m - w / 2, y0 + .9, y1 - cap); if (k === n - 1) fin(e, m + w / 2, y0 + .9, y1 - cap); e.quad(d, m - .95, m + .95, y0 + 1.5, y0 + 2.4, .03, C.granD); }
    });
    slab(b, ring, y1 + .3, roof);
  };
  // Hipped glass skylight on a low kerb.
  const sky = (ring, y, up, k = .35) => { const cx = ring.reduce((t, p) => t + p[0], 0) / ring.length, cz = ring.reduce((t, p) => t + p[1], 0) / ring.length, top = ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]); loft(b, ring, y, ring, y + .5, C.granL); loft(b, ring, y + .5, top, y + .5 + up, C.teal, GLASS); slab(b, top, y + .5 + up, C.teal);
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], u = top[i], v = top[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let c = 0; c < n; c++) ribbon(c ? d : b, [[p[0] + (q[0] - p[0]) * c / n, y + .55, p[1] + (q[1] - p[1]) * c / n], [u[0] + (v[0] - u[0]) * c / n, y + .56 + up, u[1] + (v[1] - u[1]) * c / n]], .12, C.tealD); }); };
  // Raised room with a white parapet and its own flat or glazed roof.
  const room = (ring, y0, y1, hex, up = 0) => { loft(b, ring, y0, ring, y1, C.granL); const ins = grow(ring, -.7); ring.forEach((p, i) => { const j = (i + 1) % ring.length; b.pushQuad(0, [p[0], y1, p[1]], [ring[j][0], y1, ring[j][1]], [ins[j][0], y1, ins[j][1]], [ins[i][0], y1, ins[i][1]], C.granL, [0, 1, 0]); }); if (up) sky(ins, y1 - .5, up); else { loft(d, ins, y1 - .5, ins, y1, C.gran); slab(b, ins, y1 - .45, hex); } };
  // Exhibition building: long low body, hexagon rooms and green skylights on it.
  const e1 = E0 + EH, h1 = EH + 2.5, e2 = E0 + h1;
  stone(WEST, E0, e1, { seed: 11 }); stone(WING, E0, e1, { seed: 13 }); stone(LONG, E0, e1, { seed: 17, skip: [8] }); stone(EAST, E0, e1, { seed: 19 });
  room(U(EH + 1.2, [[488, 184], [578, 224], [545, 308], [488, 266]]), e1, e1 + 1.2, 0xb4b6b3);
  sky(U(EH, [[462, 362], [520, 338], [540, 356], [530, 378], [485, 404], [460, 394]]), e1 + .3, 1.6); sky(U(EH, [[618, 365], [775, 285], [782, 312], [632, 392]]), e1 + .3, 1.8, .8);
  for (const r of [[[678, 300], [808, 228], [820, 246], [690, 320]], [[706, 196], [795, 158], [822, 180], [822, 204], [738, 244], [706, 230]]]) { const q = U(EH, r); loft(b, q, e1 + .9, q, e1 + 1, C.metalD); slab(b, q, e1 + 1, C.sun); }
  for (const [r, up] of [[[[571, 250], [605, 234], [638, 250], [636, 284], [605, 302], [571, 286]], 0], [[[646, 248], [695, 225], [703, 260], [650, 280]], 0], [[[840, 172], [880, 150], [920, 172], [920, 218], [880, 240], [840, 218]], 0], [[[786, 280], [820, 266], [854, 284], [852, 320], [820, 336], [788, 318]], 0], [[[922, 85], [960, 73], [988, 92], [985, 150], [950, 165], [920, 145]], 2], [[[990, 125], [1045, 95], [1078, 108], [1075, 148], [1020, 165], [985, 150]], 2], [[[1013, 170], [1040, 158], [1095, 190], [1098, 228], [1065, 243], [1012, 215]], 2], [[[950, 172], [975, 158], [1002, 172], [1002, 198], [976, 212], [950, 198]], 0], [[[885, 245], [940, 215], [972, 225], [970, 262], [920, 287], [882, 272]], 2], [[[975, 232], [1010, 217], [1035, 235], [1035, 290], [1000, 312], [972, 295]], 2]]) room(U(h1, r), up ? E0 : e1, e2, C.green, up);
  // Performance halls: low body, small hexagon hall, concert hall with folded roof planes.
  const h2 = H0 + 10; stone(LOWER, H0, h2, { skip: [3], seed: 23 }); room(SMALLH, h2, H0 + 14, C.olive); room(U(11, [[420, 556], [450, 543], [478, 556], [478, 606], [447, 618]]), H0, H0 + 11, C.green);
  { const at = (x, y, h) => { const [p] = U(h, [[x, y]]); return [p[0], H0 + h, p[1]]; };
    const a = at(385, 712, 22), c = at(485, 655, 22), e = at(525, 700, 22), f = at(522, 760, 22), g = at(428, 822, 22), n = at(540, 628, 17), o = at(612, 665, 14), p = at(612, 762, 14), q = at(560, 772, 15), m = at(555, 690, 18);
    const w0 = at(318, 700, 20), w1 = at(348, 688, 22), w2 = at(385, 712, 25), w3 = at(428, 800, 25), w4 = at(420, 826, 24), w5 = at(365, 828, 20);
    const face = (P, hex, nn) => { for (let i = 1; i < P.length - 1; i++) b.pushTri(0, P[0], P[i], P[i + 1], hex, nn); };
    const drop = (P, y, hex = C.granL) => { const cx = P.reduce((t, v) => t + v[0], 0) / P.length, cz = P.reduce((t, v) => t + v[2], 0) / P.length; P.forEach((v, i) => { const u = P[(i + 1) % P.length], k = [(v[0] + u[0]) / 2 - cx, 0, (v[2] + u[2]) / 2 - cz], t = [-(u[2] - v[2]), 0, u[0] - v[0]], s = t[0] * k[0] + t[2] * k[2] < 0 ? -1 : 1; b.pushQuad(0, [v[0], y, v[2]], v, u, [u[0], y, u[2]], hex, t.map(r => r * s)); for (let r = 1; r < 4; r++) { const z = y + (Math.min(v[1], u[1]) - y) * r / 4, l = Math.hypot(...t) || 1, x = t[0] * s / l * .03, zz = t[2] * s / l * .03; d.pushQuad(0, [v[0] + x, z, v[2] + zz], [u[0] + x, z, u[2] + zz], [u[0] + x, z + .08, u[2] + zz], [v[0] + x, z + .08, v[2] + zz], C.granD, t.map(r2 => r2 * s)); } }); };
    face([a, c, e, f, g], C.olive, [0, 1, 0]); face([c, n, m, e], C.granL, [.2, 1, -.1]); face([n, o, m], C.gran, [.3, 1, 0]); face([o, p, q, m], C.granL, [.4, 1, 0]); face([m, q, f, e], C.gran, [.2, 1, .1]);
    drop([a, c, n, o, p, q, f, g], h2); face([w0, w1, w2, w3, w4, w5], 0xb9bfc2, [-.2, 1, 0]); drop([w0, w1, w2, w3, w4, w5], H0);
    // White kerb along the folded edges.
    for (const [u, v] of [[a, c], [c, e], [e, f], [f, g], [c, n], [e, m], [m, o], [m, q], [w2, w3]]) addStrut(b, u, v, .22, C.granL); }
  // Practice building and long studio wing on the slope to the west.
  stone(NORTH, S0, S0 + 6, { seed: 31 }); room(U(9, [[183, 390], [250, 345], [268, 352], [268, 388], [302, 398], [225, 438], [181, 420]]), S0 + 6, S0 + 9, C.green); room(U(10, [[268, 352], [290, 342], [302, 350], [300, 378], [283, 390], [266, 385]]), S0 + 6, S0 + 10, C.green); room(U(10, [[303, 355], [325, 338], [353, 345], [357, 385], [330, 397], [303, 380]]), S0 + 6, S0 + 10, C.greenD);
  stone(STUDIO, T0, T0 + 8, { seed: 41 }); for (const r of [[[175, 545], [208, 533], [212, 575], [180, 588]], [[190, 620], [213, 608], [212, 655], [192, 640]]]) room(U(7, r), T0 - 8, T0 + 7, C.green);
  // Entrances: glass walls, thick canopies on round columns, steps down to the plaza.
  const entry = (ring, i, y0, y1, seed, [ca, cb], n) => walls(ring, (e, k) => { if (k !== i) return;
    const m = 2.2; e.quad(b, 0, m, y0 + .1, y1, 0, C.gran); e.quad(b, e.len - m, e.len, y0 + .1, y1, 0, C.gran); e.bar(b, -.1, e.len + .1, y1 - .9, y1 + .55, 0, .5, C.granL);
    curtain(L, e, { s0: m, s1: e.len - m, y0: y0 + .3, y1: y1 - .9, bay: 2.6, rows: 3, glass: 0x506a78, frame: C.steel, lit: (c, r) => r === 0 && hash(seed, c) < .6, glow: 0xe2cfa4 });
    e.bar(b, 1, e.len - 1, -7, y0, 0, 5.6, 0xaaa498); e.bar(b, ca, cb, y0 + 4.1, y0 + 4.7, 0, 5.4, C.granL); e.quad(b, ca + 1, cb - 1, y0 + 4.2, y0 + 4.45, 5.42, C.metalD);
    for (let c = 0; c < n; c++) { const s = ca + .9 + (cb - ca - 1.8) * c / (n - 1), p = e.p(s, 0, 4.7); lathe(b, p[0], p[2], [[.5, y0], [.5, y0 + .3], [.36, y0 + .4], [.36, y0 + 4.1]], C.granL, { sides: 10 }); }
    for (let c = 0; c < 4; c++) { const s = ca + (cb - ca) * (c + .5) / 4; b.pushQuad(GLOW, e.p(s - .6, y0 + 4.08, 2.2), e.p(s + .6, y0 + 4.08, 2.2), e.p(s + .6, y0 + 4.08, 2.7), e.p(s - .6, y0 + 4.08, 2.7), 0xffe8bf, [0, -1, 0]); }
    steps(b, e, 2, e.len - 2, y0 - .01, Math.ceil((y0 + 1.5) / .16), { rise: .16, run: .36, hex: 0xb6b0a5, o: 5.6 });
    for (const s of [2.2, e.len / 2, e.len - 2.2]) { const q = Math.ceil((y0 + 1.5) / .16) * .36, a = e.p(s, y0, 5.8), c = e.p(s, y0 - q / .36 * .16 + .1, 5.6 + q); railing(d, [a, c], { gap: 2.2, bars: 2, h: .95, hex: C.steel }); ribbon(b, [[a[0], a[1] + .95, a[2]], [c[0], c[1] + .95, c[2]]], .06, C.steel); }
    for (let c = 0; c < 4; c++) { const s = e.len / 2 - 3.2 + c * 1.6; e.quad(d, s, s + 1.6, y0 + .3, y0 + 2.7, .06, 0x5d7683, GLASS); for (const q of [s + .03, s + .8, s + 1.57]) e.quad(d, q - .05, q + .05, y0 + .3, y0 + 2.7, .16, C.dark); e.bar(d, s + .68, s + .72, y0 + 1, y0 + 1.6, .16, .24, C.steel); }
  });
  entry(LOWER, 3, H0, H0 + 10, 5, [3, 19], 5); entry(LONG, 8, E0, E0 + EH, 7, [12, 27], 4);
  // Poster frames beside the hall lobby, plaza lamps and a granite sculpture of stacked rocks.
  for (const [x, z] of [[-26, -8], [24, 8], [46, -8], [20, 28]]) { addStrut(b, [x, -2.5, z], [x, 4.2, z], .07, C.dark); lathe(b, x, z, [[.05, 4.15], [.3, 4.3], [.3, 4.65], [.05, 4.85]], 0xffe8bf, { sides: 8, bucket: GLOW, hard: true }); }
  for (const [x, z, r, y0, y1, o] of [[85, -4, 1.7, -2.5, 1.1, 0], [84.7, -4.2, 1.25, 1.1, 2.5, .5], [85.1, -3.9, .85, 2.5, 3.8, .2]]) { const r0 = ngon(r, 6, x, z, o), r1 = ngon(r * .88, 6, x + .1, z, o); loft(b, r0, y0, r1, y1, C.granD); slab(b, r1, y1, C.granL); }
  const box = (r, h) => ({ pts: r, h });
  L.coll = [box(WEST, 12), box(WING, 12), box(LONG, 12), box(EAST, 14), box(LOWER, 15), box(NORTH, 13), box(STUDIO, 15), { pts: ngon(1.7, 6, 85, -4, 0), h: 3.8 }];
  L.plat = []; for (const [ring, i, y0] of [[LOWER, 3, H0], [LONG, 8, E0]]) walls(ring, (e, k) => { if (k !== i) return; const q = (s, o) => { const p = e.p(s, 0, o); return [+p[0].toFixed(1), +p[2].toFixed(1)]; }, c = e.p(0, 0, 5.6), n = n3(e), g = -.16 / .36, dz = n[2] * g, dx = n[0] * g, run = Math.ceil((y0 + 1.5) / .16) * .36;
    L.plat.push({ pts: [q(1, 0), q(e.len - 1, 0), q(e.len - 1, 5.6), q(1, 5.6)], h: y0 }, { pts: [q(2, 5.6), q(e.len - 2, 5.6), q(e.len - 2, 5.6 + run), q(2, 5.6 + run)], slope: [y0, +dz.toFixed(4), +(-c[2]).toFixed(2), +dx.toFixed(4), +(-c[0]).toFixed(2)] }); });
  // Outline around the group without the slopes beyond it.
  L.site = U(6, [[165, 380], [290, 325], [365, 345], [445, 400], [445, 270], [485, 170], [700, 175], [900, 70], [1100, 95], [1105, 300], [950, 330], [640, 500], [625, 780], [465, 945], [200, 760]]);
  return L;
}
