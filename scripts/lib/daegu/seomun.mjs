// Seomun Market: steel and polycarbonate arcade over the main market street, gates, night stalls, cloth tables.
import { createLeveled, addStrut, surface, GLOW, tube } from '../leveled-kit.mjs';
import { edge } from './shapes.mjs';
import { write } from './letters.mjs';

const T = [.9964, -.085], S = [.085, .9964]; // along the street (east), across it (south)
// The street falls about 1.2 m toward the west end: ground parts follow it, the roof stays level.
const M = (t, s, y) => [T[0] * t + S[0] * s, y < 3.2 ? y + Math.min(0, t) * .036 : y, T[1] * t + S[1] * s];

export function seomun() {
  const L = createLeveled({ matte: { rough: .72, metal: .06 }, glass: { rough: .35, metal: .05 }, emissive: [1, .82, .52] }), { b, d } = L;
  const C = { steel: 0xc3c8c9, steelD: 0x7d8a90, white: 0xd6d5cf, poly: 0xa9bcc4, red: 0xb1493d, yel: 0xd1a045, teal: 0x4f8588, wood: 0x96724f, met: 0xa9aeb0, dark: 0x4a5054 };
  const LEN = 32, WS = 8.15, WN = -9.4, BAY = 8;
  const up = [0, 1, 0], box = (bl, t0, t1, s0, s1, y0, y1, hex, bk = 0, top = true) => {
    const p = (t, s, y) => M(t, s, y), q = (a, c, e, f, n) => bl.pushQuad(bk, a, c, e, f, hex, n);
    q(p(t0, s1, y0), p(t1, s1, y0), p(t1, s1, y1), p(t0, s1, y1), [S[0], 0, S[1]]); q(p(t0, s0, y0), p(t0, s0, y1), p(t1, s0, y1), p(t1, s0, y0), [-S[0], 0, -S[1]]);
    q(p(t1, s0, y0), p(t1, s0, y1), p(t1, s1, y1), p(t1, s1, y0), [T[0], 0, T[1]]); q(p(t0, s0, y0), p(t0, s1, y0), p(t0, s1, y1), p(t0, s0, y1), [-T[0], 0, -T[1]]);
    if (top) q(p(t0, s0, y1), p(t0, s1, y1), p(t1, s1, y1), p(t1, s0, y1), up); if (y0 > .4) q(p(t0, s0, y0), p(t1, s0, y0), p(t1, s1, y0), p(t0, s1, y0), [0, -1, 0]);
  };
  // Vault profile: s from north eave to south eave.
  const mid = (WS + WN) / 2, half = (WS - WN) / 2, vault = (u, lift = 0) => { const a = Math.PI * u; return [mid - Math.cos(a) * (half + .5), 7.4 + Math.sin(a) ** .8 * 4 + lift]; };
  for (let k = 0; k < 8; k++) {
    const t0 = -LEN + k * BAY, t1 = t0 + BAY;
    // Two translucent slopes per bay with an open louvred ridge between them.
    for (const [u0, u1] of [[0, .43], [.57, 1]]) surface(b, (x, v) => { const [s, y] = vault(u0 + (u1 - u0) * (1 - v), .14); return M(t0 + x * BAY, s, y); }, 1, 5, (x, v) => (v > .35 && v < .75 ? C.poly : 0xc3ced0));
    const r0 = vault(.42), r1 = vault(.58);
    b.pushQuad(0, M(t0, r0[0] - .2, r0[1] + .95), M(t1, r0[0] - .2, r0[1] + .95), M(t1, mid, 12.75), M(t0, mid, 12.75), C.white, [-S[0] * .3, 1, -S[1] * .3]); b.pushQuad(0, M(t0, r1[0] + .2, r1[1] + .95), M(t0, mid, 12.75), M(t1, mid, 12.75), M(t1, r1[0] + .2, r1[1] + .95), C.white, [S[0] * .3, 1, S[1] * .3]);
    for (const [r, o] of [[r0, -1], [r1, 1]]) for (let q = 0; q < 3; q++) (q ? d : b).pushQuad(0, M(t0, r[0], r[1] + .2 + q * .25), M(t1, r[0], r[1] + .2 + q * .25), M(t1, r[0] + o * .1, r[1] + .32 + q * .25), M(t0, r[0] + o * .1, r[1] + .32 + q * .25), C.steelD, [S[0] * o, 0, S[1] * o]);
    // Purlins and hanging lamps.
    for (const u of [.09, .2, .32, .68, .8, .91]) { const [s, y] = vault(u); addStrut(d, M(t0, s, y), M(t1, s, y), .06, C.steel); }
    for (const s of [mid - 4.6, mid + 4.6]) { const y = 8.1, t = t0 + 4; box(b, t - 1.1, t + 1.1, s - .12, s + .12, y, y + .16, 0xc9c4b2, GLOW); for (const o of [-.9, .9]) addStrut(d, M(t + o, s, y + .1), M(t + o, s, 10.3), .018, C.dark); }
    // Colour pennants across the street.
    if (k % 2 === 0) for (let q = 0; q < 14; q++) { const s = WN + 1.4 + q * 1.1, y = 7.1 - Math.sin(Math.PI * (q + .5) / 14) * .5; d.pushTri(0, M(t0 + 4, s, y), M(t0 + 4, s + .8, y), M(t0 + 4, s + .4, y - .75), [C.red, C.yel, C.teal, C.white][q % 4]); }
  }
  // Arch ribs, tie rods and columns.
  for (let k = 0; k <= 8; k++) {
    const t = -LEN + k * BAY, pts = Array.from({ length: 11 }, (_, i) => { const [s, y] = vault(i / 10); return M(t, s, y); });
    tube(b, pts, .15, C.steel, { sides: 5 }); tube(d, Array.from({ length: 9 }, (_, i) => { const [s, y] = vault(.1 + i * .1, -.75); return M(t, s, y); }), .08, C.steel, { sides: 4 });
    for (let i = 1; i < 9; i++) { const a = vault(.1 + (i - .5) * .1), c = vault(.1 + i * .1 - (i % 2 ? .1 : 0), -.75); addStrut(d, M(t, ...a), M(t, ...c), .04, C.steel); }
    addStrut(b, M(t, WN, 7.5), M(t, WS, 7.5), .05, C.steelD);
    for (const s of [WN, WS]) { tube(b, [M(t, s, -3), M(t, s, 7.5)], .17, C.steel, { sides: 8 }); box(b, t - .3, t + .3, s - .3, s + .3, -3, .55, 0x9a958b); for (const o of [-1, 1]) if (Math.abs(t + o) <= LEN) addStrut(d, M(t, s, 6), M(t + o * 1.6, s, 7.4), .06, C.steel); box(d, t - .22, t + .22, s - .22, s + .22, 2.6, 3.1, C.teal); }
  }
  for (const s of [WN - .5, WS + .5]) { box(b, -LEN - .3, LEN + .3, s - .16, s + .16, 7.05, 7.45, C.white); }
  // Gates at both ends: portal frame, arched board with the market name.
  for (const g of [-1, 1]) {
    const t = g * (LEN + 1.6), e = edge([M(t, WN, 0)[0], M(t, WN, 0)[2]], [M(t, WS, 0)[0], M(t, WS, 0)[2]], 1), o = (e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]) * T[0] * g > 0 ? 1 : -1;
    for (const s of [WN - .1, WS + .05]) { box(b, t - .55, t + .55, s - .45, s + .45, -3, 9.4, C.white); box(b, t - .7, t + .7, s - .6, s + .6, -3, .9, 0x8f8a80); box(b, t - .62, t + .62, s - .52, s + .52, 6.2, 6.7, C.red); for (let y = 1.6; y < 6; y += 1.1) box(d, t - .57, t + .57, s - .47, s + .47, y, y + .06, C.steelD, 0, false); box(b, t - .7, t + .7, s - .6, s + .6, 9.4, 9.75, C.steelD); tube(b, [M(t, s, 9.7), M(t, s, 10.5)], .3, 0xcfc2a0, { sides: 6, bucket: GLOW }); }
    // Board: arched top, flat underside.
    const N = 12, yT = x => 9 + 2.3 * Math.sin(Math.PI * x), sv = x => WN + .3 + (WS - WN - .6) * x;
    for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; for (const k of [-1, 1]) b.pushQuad(0, M(t + k * .4, sv(a), 6.7), M(t + k * .4, sv(a), yT(a)), M(t + k * .4, sv(c), yT(c)), M(t + k * .4, sv(c), 6.7), 0x3f6f78, [T[0] * k, 0, T[1] * k]); b.pushQuad(0, M(t - .6, sv(a), yT(a)), M(t + .6, sv(a), yT(a)), M(t + .6, sv(c), yT(c)), M(t - .6, sv(c), yT(c)), C.yel, up); for (const k of [-1, 1]) b.pushQuad(0, M(t + k * .6, sv(a), yT(a)), M(t + k * .6, sv(a), yT(a) - .35), M(t + k * .6, sv(c), yT(c) - .35), M(t + k * .6, sv(c), yT(c)), C.yel, [T[0] * k, 0, T[1] * k]); }
    box(b, t - .6, t + .6, sv(0), sv(1), 6.45, 6.75, C.yel);
    write(b, e, '서문시장', { s: o * 1 > 0 ? e.len / 2 + 4.35 : e.len / 2 - 4.35, y: 7.35, size: 1.9, gap: .24, w: .065, o: o * .46, dir: -o, hex: 0xd8d0bc });
    for (let i = 0; i < 16; i++) { const x = (i + .5) / 16; box(d, t + g * .62 - .05, t + g * .62 + .05, sv(x) - .07, sv(x) + .07, yT(x) - .25, yT(x) - .1, 0xd9cfae, GLOW); }
  }
  // Night stalls along the north side of the street.
  for (let k = 0; k < 13; k++) {
    const t = -28.5 + k * 4.75, s = WN - 2.6, w = 1.35, col = [C.red, C.yel, C.teal][k % 3];
    box(b, t - w, t + w, s - .55, s + .55, .32, 1.02, col); box(b, t - w - .06, t + w + .06, s - .62, s + .68, 1.02, 1.1, C.met);
    for (const x of [-w + .3, w - .3]) for (const z of [-.45, .45]) box(d, t + x - .16, t + x + .16, s + z - .05, s + z + .05, .02, .34, C.dark);
    for (const x of [-w, w]) for (const z of [-.6, .6]) box(b, t + x - .035, t + x + .035, s + z - .035, s + z + .035, 1.1, 2.35, C.steelD, 0, false);
    // Striped canopy, gable shaped, with a hanging edge.
    for (let q = 0; q < 6; q++) { const x0 = t - w - .3 + q * (2 * w + .6) / 6, x1 = x0 + (2 * w + .6) / 6, h = q % 2 ? C.white : col; for (const z of [-1, 1]) { b.pushQuad(0, M(x0, s + z * 1.15, 2.3), M(x0, s, 2.85), M(x1, s, 2.85), M(x1, s + z * 1.15, 2.3), h, [S[0] * z * .4, 1, S[1] * z * .4]); d.pushQuad(0, M(x0, s + z * 1.15, 2.3), M(x0, s + z * 1.15, 2.08), M(x1, s + z * 1.15, 2.08), M(x1, s + z * 1.15, 2.3), h, [S[0] * z, 0, S[1] * z]); } }
    box(b, t - 1, t + 1, s + .8, s + .88, 2.1, 2.2, 0xd2c290, GLOW); box(d, t - .55, t + .55, s + 1.16, s + 1.2, 2.32, 2.7, 0x55504a);
    box(d, t - w + .1, t - w + .8, s - .3, s + .35, 1.1, 1.32, C.dark); box(d, t - .35, t + .35, s - .3, s + .4, 1.1, 1.2, 0xb8834e); for (let q = 0; q < 4; q++) box(d, t + .55 + (q % 2) * .3, t + .78 + (q % 2) * .3, s - .25 + (q >> 1) * .35, s + (q >> 1) * .35, 1.1, 1.36, [0xc8794f, 0xd0b06a, 0x7f9a5c, 0xb5523f][q]);
    // Two stools in front.
    for (const x of [-.6, .6]) { box(d, t + x - .16, t + x + .16, s - 1.55, s - 1.25, .4, .46, 0x7391a5); addStrut(d, M(t + x, s - 1.4, 0), M(t + x, s - 1.4, .4), .04, C.dark); }
  }
  // Cloth tables along the south wall: the market is known for fabric.
  const roll = [0xb0545a, 0x4f7298, 0xc9a14e, 0x6d8b62, 0x8a6795, 0xcfc8b8, 0xb87e52];
  for (let k = 0; k < 8; k++) { const t = -28 + k * 8; box(b, t - 2.6, t + 2.6, 6.55, 7.75, -.2, .72, C.wood); for (let q = 0; q < 9; q++) { const x = t - 2.4 + q * .54; tube(q % 2 ? d : b, [M(x, 6.6, .9 + (q % 3) * .05), M(x, 7.7, 1.02 + (q % 3) * .05)], .2, roll[(q + k) % 7], { sides: 6 }); if (q < 8) tube(d, [M(x + .27, 6.7, 1.22), M(x + .27, 7.7, 1.34)], .18, roll[(q * 3 + k) % 7], { sides: 5 }); } box(b, t - 2.7, t + 2.7, 6.2, 7.9, 2.75, 2.85, [C.teal, C.red, C.yel][k % 3]); for (const x of [-2.6, 2.6]) addStrut(b, M(t + x, 6.4, 0), M(t + x, 6.4, 2.75), .04, C.steelD); box(b, t - 1.6, t + 1.6, 6.9, 7, 2.55, 2.65, 0xd2c8a8, GLOW); }
  const r1 = (t, s) => { const p = M(t, s, 0); return [+p[0].toFixed(1), +p[2].toFixed(1)]; }, B = (t0, t1, s0, s1, h) => ({ pts: [r1(t0, s0), r1(t1, s0), r1(t1, s1), r1(t0, s1)], h });
  L.coll = []; for (const g of [-1, 1]) for (const s of [WN, WS]) L.coll.push(B(g * (LEN + 1.6) - .6, g * (LEN + 1.6) + .6, s - .5, s + .5, 9.7));
  for (let k = 0; k < 13; k++) { const t = -28.5 + k * 4.75; L.coll.push(B(t - 1.4, t + 1.4, WN - 3.2, WN - 2, 1.1)); }
  for (let k = 0; k < 8; k++) L.coll.push(B(-30.6 + k * 8, -25.4 + k * 8, 6.55, 7.75, 1.2));
  return L;
}
