// Busan Citizens Hall in Beomil-dong (1973): a deep flat roof over a white shell of round arches and tall U openings.
// Published: four storeys, curved outer pillars after the sea and the ring dance ganggangsullae
// (https://weekly.khan.co.kr/article/201904221340501). Six bays to the west street, five on the north side, open corner
// bay, stair of glass and steel: counted on visitor photos (Korea Tourism Organization), looked at only. Roof parts and
// colours from aerial views beside the OSM footprint (ODbL). Estimated: heights, south side (taken like the north
// one), windows of the office wing, walls of the small hall and stage tower.
import { createLeveled, addBox, ribbon, slab, GLASS } from '../leveled-kit.mjs';
import { place } from './shared.mjs';
import { faces, fin, rect, tone, curtain, parapet, doors, letters, plant, rows, flags } from './kit.mjs';

const WH = 0xdedcd6, WH2 = 0xc9c7c1, PAN = 0xd2d2ce, ST = 0xa39f96, GL = 0x4d626b, FR = 0x9aa3a5, BLUE = 0x4675b8, GREEN = 0x3f7a58, LIME = 0x7fb161;
const F0 = 1.1, SOF = 17, W = 7;

export function build() {
  const L = createLeveled({ flat: true, seed: 73, emissive: [1, .85, .6], matte: { rough: .75, metal: .01 } }), { b, d } = L;
  // White shell: each bay has a round arch below and a tall U opening above it.
  const H = 2.98, A = 3.14, UB = 5.75, UH = 8.4, N = 7, T = .9;
  const U = Array.from({ length: N + 1 }, (_, i) => { const f = i / N * Math.PI / 2; return [H * Math.sin(f) ** .9, UB + UH * (1 - Math.cos(f) ** .9)]; });
  const arch = s => F0 + 3.45 * Math.sqrt(Math.max(0, 1 - (s / A) ** 2));
  const shell = (e, from, n, back) => {
    const nn = [0, 1].map(o => e.p(0, 0, o)), out = nn[1].map((v, i) => v - nn[0][i]), inn = out.map(v => -v);
    const q = (to, a, c, y0, y1, z0, z1, o, hex, nr) => to.pushQuad(0, e.p(a, y0, o), e.p(c, z0, o), e.p(c, z1, o), e.p(a, y1, o), hex, nr);
    for (let k = 0; k < n; k++) for (const g of [-1, 1]) {
      const m = from + (k + .5) * W, P = [...U.map(([s, y]) => [s, arch(s), y]), [A, F0, SOF]];
      for (let i = 0; i <= N; i++) {
        const [s0, l0, h0] = P[i], [s1, l1, h1] = P[i + 1], a = m + g * s0, c = m + g * s1, H0 = i === N ? SOF : h0, H1 = h1;
        q(b, a, c, l0, H0, l1, H1, 0, WH, out); if (back) q(b, a, c, l0, H0, l1, H1, -T, WH2, inn);
        b.pushQuad(0, e.p(a, l0, 0), e.p(a, l0, -T), e.p(c, l1, -T), e.p(c, l1, 0), tone(WH2, .92), [-e.dx * g * .7, -.7, -e.dz * g * .7]);
        if (i < N) b.pushQuad(0, e.p(a, h0, 0), e.p(a, h0, -T), e.p(c, h1, -T), e.p(c, h1, 0), i > 4 ? WH2 : WH, [-e.dx * g * .8, .6, -e.dz * g * .8]);
      }
      const s = m + g * H, y = UB + UH; b.pushQuad(0, e.p(s, y, 0), e.p(s, SOF, 0), e.p(s, SOF, -T), e.p(s, y, -T), WH2, [-e.dx * g, 0, -e.dz * g]);
      const j = [m + g * A, m + g * W / 2].sort((p, r) => p - r); e.quad(b, j[0], j[1], F0, SOF, 0, WH); if (back) e.quad(b, j[0], j[1], F0, SOF, -T, WH2);
      b.pushQuad(0, e.p(m + g * 3.13, F0, 0), e.p(m + g * 3.13, F0 + .5, 0), e.p(m + g * 3.13, F0 + .5, -T), e.p(m + g * 3.13, F0, -T), WH2, [-e.dx * g, 0, -e.dz * g]);
      e.quad(d, j[0], j[1], F0, F0 + .25, .02, 0x8f8d87);
    }
    for (const y of [5.15, 10.6]) e.quad(d, from, from + n * W, y - .015, y + .015, y > 6 ? -.02 : .012, 0xb4b2ab);
  };
  const S = faces(-43, -8, .5, 42.5); shell(S.l, 0, 6, true); shell(S.k, 0, 5, false); shell(S.f, 0, 5, false);
  // Glass behind the shell; the west row of bays is an open gallery with a balcony.
  const lit = (c, r) => (r === 0 && c % 3 === 1) || (r === 3 && c % 7 === 2);
  const o = { levels: [3.6, 5.6, 8.1, 9.6, 11.9, 13.4], frame: FR, glass: GL, depth: 0, w: .035, lit, glow: 0xb7ad8c };
  const I = faces(-36, 8, 1.3, 41.7); curtain(L, I.l, 0, I.l.len, F0, SOF, { ...o, cols: 30 });
  for (const k of ['f', 'k']) { const g = I[k], a = k === 'k' ? 16 : 0; curtain(L, g, a, a + 28, F0, SOF, { ...o, cols: 24 }); g.quad(b, a, a + 28, 8.2, 9.5, .03, 0x7d9292, GLASS); }
  I.l.quad(b, 0, I.l.len, 8.2, 9.5, .03, 0x7d9292, GLASS); I.l.quad(b, 0, I.l.len, 4.6, 5.3, .05, WH2);
  for (let i = 1; i < 6; i++) { const z = .5 + i * W; addBox(b, -36.4, -35.7, F0, SOF, z - .3, z + .3, WH2); }
  for (let i = 0; i < 6; i++) for (const k of [-1.1, 1.1]) doors(L, I.l, i * W + 2.7 + k, F0, { w: 1.9, h: 2.5, o: .06 });
  slab(b, rect(-42.2, -36, 1.2, 41.8), 5.3, 0xb3afa6); slab(b, rect(-42.2, -36, 1.2, 41.8), 4.75, 0xc6c4bd, { down: true });
  // Long banner over the first arches.
  S.l.quad(b, 28.8, 38, 4.75, 5.6, .06, 0x9fb08a); for (let i = 0; i < 5; i++) S.l.quad(d, 29.4 + i * 1.7, 30.5 + i * 1.7, 4.95, 5.4, .075, i % 2 ? 0x5a6b7d : 0xb7825f);
  // Podium with steps on the street side and round the north corner.
  slab(b, rect(-45, -8, -1.3, 44.3), F0, 0xb0aba0); { const g = faces(-45, -8, -1.3, 44.3); for (const k of ['k', 'f']) g[k].quad(b, 0, g[k].len, -4, F0, 0, ST); }
  for (let i = 0; i < 16; i++) { const y = F0 - i * .16, x = -45 - i * .36, n = Math.min(i, 7) * .36, z0 = -1.3 - n, z1 = 44.3, e1 = -30;
    b.pushQuad(0, [x, y - .16, z0], [x, y - .16, z1], [x, y, z1], [x, y, z0], tone(ST, .9), [-1, 0, 0]); b.pushQuad(0, [x - .36, y - .16, z0 - .36], [x, y - .16, z0 - .36], [x, y - .16, z1], [x - .36, y - .16, z1], 0xb4b0a6, [0, 1, 0]);
    if (i < 7) { b.pushQuad(0, [x, y - .16, z0], [e1, y - .16, z0], [e1, y, z0], [x, y, z0], tone(ST, .9), [0, 0, -1]); b.pushQuad(0, [x, y - .16, z0 - .36], [e1, y - .16, z0 - .36], [e1, y - .16, z0], [x, y - .16, z0], 0xb4b0a6, [0, 1, 0]); } }
  addBox(b, -51, -45, -4, F0 + .1, 44.3, 44.8, ST); addBox(b, -30, -29.4, -4, F0 + .3, -4, -1.3, ST);
  for (const [x, z] of [[-45.3, 5], [-45.3, 12], [-45.3, 19], [-45.3, 26], [-45.3, 33]]) { addBox(b, x - .35, x + .35, F0 - .1, F0 + .45, z - .7, z + .7, 0xa9a59b); addBox(d, x - .28, x + .28, F0 + .45, F0 + .8, z - .6, z + .6, 0x5b6d42); }
  // Roof: ribbed soffit, thin outer slab and a second one set back.
  slab(b, rect(-47, 8, -2, 45.3), SOF, 0xc2c0b8, { down: true }); for (let x = -46.4; x < -9; x += .9) for (const [p, q] of x < -36.2 ? [[-1.9, 45.2]] : [[-1.9, .4], [42.6, 45.2]]) ribbon(d, [[x, SOF - .012, p], [x, SOF - .012, q]], .07, 0x9c9a92, { across: [1, 0, 0] });
  const rim = (x0, x1, z0, z1, y0, y1) => { const g = faces(x0, x1, z0, z1); for (const k of ['f', 'k', 'l']) g[k].quad(b, 0, g[k].len, y0, y1, 0, WH); };
  rim(-47, 8, -2, 45.3, SOF, 17.75); slab(b, rect(-47, 8, -2, 45.3), 17.75, WH, { holes: [rect(-46, 8, -1.1, 44.4)] }); rim(-46, 8, -1.1, 44.4, 17.75, 18.6); slab(b, rect(-46, 8, -1.1, 44.4), 18.6, 0xd8d7d2, { holes: [rect(-45.5, 8, -.6, 43.9)] });
  slab(b, rect(-45.5, 8, -.6, 43.9), 18.45, 0x8fa9b1, { holes: [rect(-28, 8, 4, 41)] }); slab(b, rect(-28, 8, 4, 41), 18.4, 0x46504a);
  for (const [a, c] of [[[-28, 4], [8, 4]], [[-28, 4], [-28, 41]], [[-28, 41], [8, 41]]]) ribbon(b, [a, c].map(([x, z]) => [x, 18.55, z]), .35, 0xc9cdca, { across: a[0] === c[0] ? [1, 0, 0] : [0, 0, 1] });
  flags(L, -43.4, 21.5, 18.4, { h: 6, gap: 2.2 });
  // Side walls behind the shell, stage tower with its blue sheet roof.
  addBox(b, -8.1, 8, -4, SOF, 41.9, 42.5, PAN); addBox(b, -8.1, -7.4, -4, SOF, 42.4, 43.4, WH2);
  { const T1 = 25.2, g = faces(8, 27.5, 0, 43); for (const k in g) { g[k].quad(b, 0, g[k].len, -4, T1, 0, PAN); for (let y = 2; y < T1; y += 1.55) g[k].quad(d, 0, g[k].len, y, y + .03, .012, 0xb0b0ab); for (let s = 3.9; s < g[k].len - 1; s += 3.9) g[k].quad(d, s, s + .03, 0, T1, .012, 0xb0b0ab); }
    for (const [x, r] of [[7.7, 18], [27.8, 18]]) b.pushQuad(0, [x, T1, -.4], [x, T1, 43.4], [r, T1 + 1.7, 43.4], [r, T1 + 1.7, -.4], BLUE, [Math.sign(x - r) * .17, 1, 0]);
    for (const z of [-.4, 43.4]) b.pushTri(0, [7.7, T1, z], [27.8, T1, z], [18, T1 + 1.7, z], PAN, [0, 0, Math.sign(z)]); ribbon(b, [[18, T1 + 1.75, -.4], [18, T1 + 1.75, 43.4]], .35, 0xa9bccb, { across: [1, 0, 0] });
    for (let z = .8; z < 43; z += 1.2) for (const [x, r] of [[7.7, 18], [27.8, 18]]) ribbon(d, [[x, T1 + .03, z], [r, T1 + 1.73, z]], .06, 0x345a92, { across: [0, 0, 1] }); }
  // Glass stair tower and the white block beside it on the north side.
  { const g = faces(-8.6, -4, -4.6, .8), TT = 20.6; for (const k of ['k', 'l']) curtain(L, g[k], 0, g[k].len, -2, TT, { cols: 3, levels: [2, 4.6, 7.2, 9.8, 12.4, 15, 17.6], glass: 0x4a6a70, frame: 0x7f8c8f, depth: 0, w: .05 }); slab(b, rect(-8.6, -4, -4.6, .8), TT, BLUE); addBox(b, -4, 8, -4, TT, -4.6, .5, PAN); for (let y = 1; y < TT; y += 1.2) { ribbon(d, [[-4, y, -4.615], [8, y, -4.615]], .03, 0xb0b0ab); } addBox(b, -8, 8, SOF, TT - .4, .4, 4, PAN); }
  // Office wing on the river road, five storeys.
  { const g = faces(27.5, 38.5, -1, 38.5), w = { wall: 0xdcdbd6, frame: 0xc4c8c8, glass: 0x5b707a, sill: 1.05, head: .55, pier: .5, glow: 0xb7ad8c, lit: (c, r) => (c * 5 + r * 3) % 11 === 0 }, ys = [0, 3.6, 7, 10.4, 13.8, 17]; for (const k of ['r', 'f', 'k']) { g[k].quad(b, 0, g[k].len, -4, 0, 0, ST); rows(L, g[k], 0, g[k].len, ys, { ...w, cols: k === 'r' ? 13 : 3 }); if (k === 'r') for (const y of ys.slice(1)) g[k].bar(b, 0, g[k].len, y - .4, y - .1, 0, .3, WH); }
    parapet(b, rect(27.5, 38.5, 10.5, 38.5), 17, .7, WH, LIME); parapet(b, rect(27.5, 38.5, -1, 10.5), 17, .7, WH, 0xcfd0cb); addBox(b, 31, 37.5, 17, 19.6, 1, 4.4, 0x7f8685); }
  // Small hall to the north: glazed lobby with a blue roof, hall, low link and the north-east stair block.
  { const g = faces(-7, 2.5, -30.5, -4.6), h = 9; g.l.quad(b, 0, g.l.len, -3, 1.6, 0, ST); curtain(L, g.l, 0, g.l.len, 1.6, 7, { cols: 12, levels: [4.3], glass: 0x55757a, frame: 0xb4bcbc, depth: .3 }); g.l.quad(b, 0, g.l.len, 7, h, 0, WH); fin(b, g.l, 0, g.l.len, 6.9, 7.1, 0, .9, WH); g.k.quad(b, 0, g.k.len, -3, h, 0, PAN); parapet(b, rect(-7, 2.5, -30.5, -4.6), h, .25, WH, 0x33589b); doors(L, g.l, 19, 1.7, { w: 2.2, h: 2.4, o: -.2 }); }
  const block = (x0, x1, z0, z1, h, hex, r, win) => { const g = faces(x0, x1, z0, z1); for (const k in g) { g[k].quad(b, 0, g[k].len, -4, .8, .05, ST); if (win[k]) rows(L, g[k], 0, g[k].len, win[k][1], { wall: PAN, frame: 0xc4c8c8, glass: 0x5b707a, cols: win[k][0], pier: 1.3, sill: 1, head: .7 }); else { g[k].quad(b, 0, g[k].len, -4, h, 0, PAN); for (let y = 2; y < h; y += 1.55) g[k].quad(d, 0, g[k].len, y, y + .03, .012, 0xb0b0ab); } } parapet(b, rect(x0, x1, z0, z1), h, r, WH, hex); };
  const Y = [.8, 4.4, 7.8, 11.2, 15.5]; block(2.5, 38.5, -32, -14, 15.5, GREEN, .8, { r: [5, Y] }); block(6, 38.5, -14, -1, 11.2, tone(GREEN, .85), .6, { r: [4, Y.slice(0, 4)] }); block(25.5, 38.5, -43, -32, 17, GREEN, 1.1, { r: [3, [.8, 4.4, 7.8, 11.2, 14.2, 17]], k: [3, [.8, 4.4, 7.8, 11.2, 14.2, 17]] });
  for (const [x, z, w, l, h] of [[14, -9, 4, 3, 1.8], [20, -9, 4, 3, 1.8], [10, -5, 3, 2, 1.4]]) plant(L, x, z, 11.2, w, l, h); addBox(b, 31, 37, 17, 19.4, -41.5, -38.5, 0x7f8685); plant(L, -36, 6, 18.45, 4, 3, 1);
  // Curved mural wall of the small open stage on the north square.
  for (let i = 0; i < 8; i++) { const a = (i / 8 - .5) * 1.7, c = ((i + 1) / 8 - .5) * 1.7, P = (t, r, y) => [-25.5 + Math.sin(t) * r, y * .85 + 1.3, -8.6 + Math.cos(t) * r * .75]; for (const [r, n] of [[6.6, -1], [6.9, 1]]) b.pushQuad(0, P(a, r, 0), P(c, r, 0), P(c, r, 3.6), P(a, r, 3.6), n < 0 ? [0xc7d4c4, 0xb8cdbf, 0xcfd0b4, 0xbccbd0][i % 4] : WH2, [n * Math.sin(a), 0, n * Math.cos(a)]); b.pushQuad(0, P(a, 6.6, 3.6), P(c, 6.6, 3.6), P(c, 6.9, 3.6), P(a, 6.9, 3.6), WH, [0, 1, 0]); const Q = (t, y) => { const e = P(t, 6.5, y); return [e[0], e[1], -8.6 + 3.2 - 2.4 * Math.cos(t / .85 * Math.PI / 2)]; }; b.pushQuad(0, P(a, 6.55, .9), P(c, 6.55, .9), Q(c, .9), Q(a, .9), 0x7d5443, [0, 1, 0]); b.pushQuad(0, Q(a, -.6), Q(c, -.6), Q(c, .9), Q(a, .9), 0x6d4637, [0, 0, -1]); }
  place(L, -15.5 * Math.PI / 180);
  return L;
}
