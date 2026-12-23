// Daegu Art Museum: parallel white bars across a slope, a low north wing under a grass roof.
// Plan, bars, grass roof, turned glass box and roof lights drawn after aerial views (viewed only).
// Heights, fronts and entrance are estimated.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { panelWall, finWall, roofRim, block, doors, edge, walls, slab, rectOf, GLASS, GLOW } from './facade.mjs';
import { steps } from './shapes.mjs';

const F = -5.5, A = 5 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A);
const at = (u, v) => [u * ca - v * sa, u * sa + v * ca];
const R = (u0, u1, v0, v1) => rectOf(at, u0, u1, v0, v1);
export function artMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [1, .93, .78] }), { b, d } = L;
  const C = { white: 0xcfcec8, pale: 0xbdbdb8, dark: 0x6f767b, glass: 0x4f6876, frame: 0xc6caca, stone: 0xa39f96, roof: 0x8d8b84, grass: 0x5d6a3c, panel: 0x343c46 };
  const TT = 4.4, NT = 15, NR = 12.6, ST = 13.2;
  const box = (ring, y0, y1, hex, top) => block(b, ring, y0, y1, hex, { top });

  // Low north wing: 134 m of fins and glass under a lawn, the turned glass box at its east end.
  const wing = R(-38.5, 113, -61, -32.4), cut = 60.5;
  walls(wing, (e, i) => {
    if (i === 2) { // back wall east of the main block
      panelWall(L, e, F - 5, TT, C.white, { s0: 0, s1: 78, w: 3.6, h: 2.2, from: F, tone: 0xc3c3bd });
      for (let k = 5; k < 72; k += 9) { e.quad(b, k, k + 6, .4, 2.4, .05, C.glass, GLASS); for (const j of [2, 4]) e.quad(d, k + j - .04, k + j + .04, .4, 2.4, .08, C.frame); }
      return;
    }
    if (i !== 0) { panelWall(L, e, F - 5, TT, C.white, { w: 3.6, h: 2.2, from: F, tone: 0xc1c1bb }); return; }
    e.quad(b, 0, e.len, F - 5, F + .35, 0, C.stone); e.quad(b, 0, e.len, TT - 1.1, TT, 0, C.white);
    panelWall(L, e, F, TT - 1.1, C.white, { s0: 0, s1: 14, w: 3.5, h: 2.2, tone: 0xc5c5bf });
    finWall(L, e, { s0: 14, s1: 52, y0: F + .35, y1: TT - 1.1, rows: 2, bay: 3.2, wall: C.white, fin: C.white, glass: C.glass, sill: .1, finW: .3, finD: .55, lit: (c, r) => (c * 3 + r) % 5 === 1 });
    panelWall(L, e, F, TT - 1.1, C.white, { s0: 52, s1: 56, w: 2, h: 2.2, tone: 0xc5c5bf });
    // Entrance hall behind tall glass, doors under a deep white canopy.
    e.quad(b, 56, 72, F + .35, TT - 1.1, -.5, C.glass, GLASS); for (const s of [56, 72]) b.pushQuad(0, e.p(s, F + .35, 0), e.p(s, TT - 1.1, 0), e.p(s, TT - 1.1, -.5), e.p(s, F + .35, -.5), C.pale);
    for (let k = 0; k <= 8; k++) e.bar(b, 56 + k * 2 - .06, 56 + k * 2 + .06, F + .35, TT - 1.1, -.5, -.3, C.frame); for (const y of [F + 3.4, F + 6]) e.bar(b, 56, 72, y - .06, y + .06, -.5, -.32, C.frame);
    e.bar(b, 54.5, 73.5, F + 4, F + 4.5, 0, 6.5, C.white); for (const s of [55.2, 72.8]) e.bar(b, s - .25, s + .25, F - 1, F + 4, 5.6, 6.1, C.white);
    // The doors stand in the recessed glass line.
    doors(L, { ...e, p: (s, y, o) => e.p(s, y, o - .4), quad: (k, a, z, y0, y1, o, h, m) => e.quad(k, a, z, y0, y1, o - .4, h, m), bar: (k, a, z, y0, y1, o0, o1, h, m) => e.bar(k, a, z, y0, y1, o0 - .4, o1 - .4, h, m) }, 64, 8, F + .05);
    for (let k = 0; k < 4; k++) e.bar(b, 57 + k * 4, 59 + k * 4, F + 3.92, F + 4, 2.4, 2.8, 0xdcd8c8, GLOW);
    panelWall(L, e, F, TT - 1.1, C.white, { s0: 72, s1: 84, w: 3, h: 2.2, tone: 0xc5c5bf }); e.bar(b, 74.5, 81.5, F + 3, TT - 2, 0, .12, 0x8f5a4c);
    finWall(L, e, { s0: 84, s1: 131, y0: F + .35, y1: TT - 1.1, rows: 2, bay: 3.6, wall: C.white, fin: C.white, glass: C.glass, sill: .16, finW: .3, finD: .55, lit: (c, r) => !r && c % 4 === 2 });
    panelWall(L, e, F, TT - 1.1, C.white, { s0: 131, s1: e.len, w: 3.4, h: 2.2, tone: 0xc5c5bf });
    // Paved forecourt, steps, rail and lamps.
    const q = [e.p(36, 0, .01), e.p(36, 0, 12), e.p(98, 0, 12), e.p(98, 0, .01)].map(v => [v[0], v[2]]); slab(b, q, F, 0xb0aca2); walls(q, w => w.quad(b, 0, w.len, F - 7, F, 0, C.stone)); L.fore = q;
    for (let k = 1; k < 16; k++) e.bar(d, 36 + k * 3.9, 36.07 + k * 3.9, F, F + .015, .1, 12, C.stone); for (const o of [4, 8]) e.bar(d, 36, 98, F, F + .015, o, o + .07, C.stone);
    steps(b, e, 52, 76, F, 24, { o: 12, hex: 0xaca89f });
    for (const [a, z] of [[36.3, 51.6], [76.4, 97.7]]) { for (const h of [.55, 1.05]) ribbon(d, [e.p(a, F + h, 11.8), e.p(z, F + h, 11.8)], .05, C.dark); for (let s = a; s <= z; s += 2.2) e.quad(d, s, s + .05, F, F + 1.05, 11.8, C.dark); }
    for (const s of [42, 50, 78, 92]) { const p = e.p(s, F, 9.8); addStrut(b, p, [p[0], F + 4.4, p[2]], .06, C.dark); addBox(b, p[0] - .3, p[0] + .3, F + 4.3, F + 4.45, p[2] - .12, p[2] + .12, 0xd9d6ca, GLOW); }
    for (const s of [40, 45, 82, 88]) e.bar(b, s, s + 3.4, F, F + .45, 7, 7.6, 0x8f8b83);
  });
  // Lawn roof in two fields inside a white rim, a glazed slot between them.
  roofRim(b, wing, TT, { hex: C.white, top: C.roof, out: .05, rise: .5, t: .7 });
  for (const [u0, u1] of [[-37.6, 21], [22.6, 92]]) {
    slab(b, R(u0, u1, -60.1, -33.3), TT + .22, C.grass);
    for (let k = 0; k < 9; k++) { const a = u0 + (u1 - u0) * k / 9; if (k % 2) slab(b, R(a, a + (u1 - u0) / 9, -60.1, -33.3), TT + .235, 0x64713f); }
  }
  walls(R(21, 22.6, -60.4, -33), e => e.quad(b, 0, e.len, TT, TT + 1.1, 0, C.pale)); slab(b, R(21, 22.6, -60.4, -33), TT + 1.1, C.glass, { bucket: GLASS });
  const g = [[80, -49], [95, -60], [108.5, -47.5], [93.5, -35]];
  walls(g, e => { const y0 = TT, y1 = TT + 4.2; e.quad(b, 0, e.len, y0, y1, 0, 0x5a7684, GLASS); const n = Math.round(e.len / 2.2); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .05, Math.max(.05, k * e.len / n)); e.quad(k % 2 ? d : b, s - .05, s + .05, y0, y1, .05, C.frame); } for (const y of [y0 + 1.4, y0 + 2.8, y1 - .1]) e.quad(b, 0, e.len, y - .06, y + .1, .06, C.frame); });
  slab(b, g, TT + 4.2, 0x4d6470);
  { const r = edge(g[3], g[0], 1); for (let k = 1; k < 8; k++) { const p = r.p(r.len * k / 8, TT + 4.24, 0), dx = (g[1][0] - g[0][0]) , dz = g[1][1] - g[0][1]; ribbon(b, [p, [p[0] + dx, p[1], p[2] + dz]], .14, C.frame, { across: [r.dx, 0, r.dz] }); } }
  // Pergola bars on the roof beside the glass box.
  for (let k = 0; k < 7; k++) { const p = at(97 + k * 2, -36 - k * 1.3); addBox(b, p[0] - .12, p[0] + .12, TT + 2.6, TT + 2.8, p[1] - 3, p[1] + 3, C.white, 0, { bottom: true }); if (k % 2 === 0) addStrut(d, [p[0], TT, p[1]], [p[0], TT + 2.6, p[1]], .07, C.dark); }

  // Main hall: two thick white bars with a sunken roof between them.
  walls(R(-54, 14, -37.3, -21), (e, i) => { if (i % 2) panelWall(L, e, -9, NR, C.pale, { w: 3.6, h: 2.4, from: F, tone: 0xb4b4af }); });
  slab(b, R(-54, 14, -37.3, -21), NR, 0x77766f);
  for (const [u0, u1, v0, v1, k] of [[-61, 22, -42, -37.3, 0], [-61, 19.5, -21, -16.3, 1]]) {
    walls(R(u0, u1, v0, v1), (e, i) => {
      if (i === 0 && !k) { // north face over the lawn: closed white panels over a long window band
        panelWall(L, e, -9, TT, C.white, { s0: 0, s1: 22.4, w: 3.6, h: 2.4, from: F, tone: 0xc3c3bd });
        e.quad(b, 0, e.len, TT, TT + 1.1, 0, C.white); e.quad(b, 0, 6, TT + 1.1, NT - 3.4, 0, C.white); e.quad(b, 77, e.len, TT + 1.1, NT - 3.4, 0, C.white); e.quad(b, 6, 77, TT + 1.1, NT - 3.4, -.6, C.glass, GLASS);
        for (const s of [6, 77]) b.pushQuad(0, e.p(s, TT + 1.1, 0), e.p(s, NT - 3.4, 0), e.p(s, NT - 3.4, -.6), e.p(s, TT + 1.1, -.6), C.pale); b.pushQuad(0, e.p(6, TT + 1.1, 0), e.p(6, TT + 1.1, -.6), e.p(77, TT + 1.1, -.6), e.p(77, TT + 1.1, 0), C.stone, [0, 1, 0]);
        for (let c = 0; c <= 26; c++) { const s = 6 + 71 * c / 26; e.bar(b, s - .1, s + .1, TT + 1.1, NT - 3.4, -.6, .05, C.white); if (c < 26 && c % 3 === 1) e.quad(b, s + .3, s + 2.4, NT - 4.5, NT - 4.1, -.55, 0xd9d6ca, GLOW); }
        e.bar(b, 6, 77, TT + 4, TT + 4.14, -.6, -.4, C.frame); panelWall(L, e, NT - 3.4, NT + .9, C.white, { w: 4.2, h: 2.1, tone: 0xc4c4be }); return;
      }
      if (i === 2 && !k) { e.quad(b, 0, e.len, NR, NT + .9, 0, C.pale); return; } if (i === 0) { e.quad(b, 0, e.len, NR, NT + .9, 0, C.pale); return; }
      panelWall(L, e, i === 2 ? ST - 1 : -9, NT + .9, C.white, { w: 3.6, h: 2.4, from: i === 2 ? ST - 1 : F, tone: 0xbfbfba });
    });
    slab(b, R(u0, u1, v0, v1), NT + .9, 0xc9c8c2);
    for (let c = 1; c < 9; c++) slab(d, R(u0 + (u1 - u0) * c / 9 - .04, u0 + (u1 - u0) * c / 9 + .04, v0, v1), NT + .92, 0x9b9a94);
  }
  // Solar rows on the sunken roof and the south block.
  const solar = (u0, u1, v, y) => { const e = [at(u0, v), at(u1, v), at(u1, v + 1.7), at(u0, v + 1.7)]; b.pushQuad(0, [e[0][0], y + .75, e[0][1]], [e[1][0], y + .75, e[1][1]], [e[2][0], y + .15, e[2][1]], [e[3][0], y + .15, e[3][1]], C.panel, [0, 1, .35]);
    b.pushQuad(0, [e[0][0], y, e[0][1]], [e[0][0], y + .75, e[0][1]], [e[1][0], y + .75, e[1][1]], [e[1][0], y, e[1][1]], 0x7d8287); for (let k = 1; k < 24; k++) { const p = u0 + (u1 - u0) * k / 24, a = at(p, v), c = at(p, v + 1.7); d.pushQuad(0, [a[0], y + .77, a[1]], [a[0] + .1, y + .77, a[1]], [c[0] + .1, y + .17, c[1]], [c[0], y + .17, c[1]], 0x8d959c, [0, 1, .35]); } };
  for (let k = 0; k < 5; k++) solar(-51, 9, -35.8 + k * 2.6, NR);
  // Stair and lift block east of the hall.
  walls(R(14, 34, -31.5, -14), (e, i) => i === 3 ? null : panelWall(L, e, -9, 9.5, C.pale, { w: 3.6, h: 2.4, from: F, tone: 0xb4b4af })); roofRim(b, R(14, 34, -31.5, -14), 9.5, { hex: C.white, top: C.roof, out: .05, rise: .6 });

  // South gallery bar with a lower white step along the slope and an open court at the west end.
  const S = R(-91.5, 37, -14, 9.5);
  walls(S, (e, i) => {
    if (i === 0) { panelWall(L, e, -9, ST, C.white, { w: 3.7, h: 2.4, from: F, tone: 0xbfbfba }); for (const [a, z] of [[4, 26], [113, 125]]) { e.bar(b, a, z, 6.2, 9.4, 0, .12, C.dark); e.quad(b, a + .3, z - .3, 6.4, 9.2, .15, C.glass, GLASS); for (let s = a + 2.6; s < z - 1; s += 2.4) e.quad(d, s, s + .08, 6.4, 9.2, .18, C.frame); } return; }
    if (i === 3 || i === 1) { panelWall(L, e, -9, ST, C.white, { w: 3.4, h: 2.4, from: 1, tone: 0xbfbfba }); e.bar(b, 5, 18, 8.4, 11, 0, .12, C.dark); e.quad(b, 5.3, 17.7, 8.6, 10.8, .15, C.glass, GLASS); for (let s = 7.6; s < 17; s += 2.4) e.quad(d, s, s + .08, 8.6, 10.8, .18, C.frame); return; }
    panelWall(L, e, -6, ST, C.white, { w: 3.7, h: 2.4, from: 1, tone: 0xbdbdb7 });
  });
  roofRim(b, S, ST, { hex: C.white, top: 0x85837b, out: .05, rise: .9 });
  slab(b, R(-91, -70, -13.5, 9), ST + .05, 0xc4c3bd); // pale west terrace round the light court
  walls(R(-82, -71.5, -10, 1), e => e.quad(b, 0, e.len, ST, ST + 1.3, 0, C.white)); slab(b, R(-81.5, -72, -9.5, .5), ST + .12, 0x4a5a52);
  walls(R(-81.5, -72, -9.5, .5), e => e.quad(b, 0, e.len, ST + .1, ST + 1.3, -.01, C.pale));
  for (const v of [-12.2, -9.6, -7]) solar(-66, -3, v, ST + .05); for (const v of [1, 3.6]) solar(-62, 8, v, ST + .05);
  slab(b, R(-66, -8, -3.6, -.2), ST + .1, 0x5b6067);
  walls(R(1, 11, -9, 1), e => { e.quad(b, 0, e.len, ST, ST + 1.2, 0, C.pale); }); slab(b, R(1, 11, -9, 1), ST + 1.2, C.pale); slab(b, R(2, 10, -8, 0), ST + 1.25, 0x3f5866, { bucket: GLASS });
  for (let k = 1; k < 4; k++) slab(b, R(2 + k * 2 - .06, 2 + k * 2 + .06, -8, 0), ST + 1.28, C.frame);
  for (let k = 0; k < 4; k++) { const p = at(17 + k * 3.2, -10.5); addBox(b, p[0] - 1.1, p[0] + 1.1, ST, ST + 1.5, p[1] - .9, p[1] + .9, C.dark); }
  // South step: office windows toward the slope drive.
  const Q = R(-63, 24, 9.5, 15.5), QT = 10.6;
  walls(Q, (e, i) => { if (i === 0) return; if (i !== 2) { panelWall(L, e, -4, QT, C.white, { w: 3, h: 2.4, from: 1 }); return; }
    panelWall(L, e, -4, 7.2, C.white, { w: 3.7, h: 2.4, from: 1, tone: 0xbdbdb7 }); finWall(L, e, { y0: 7.2, y1: QT, rows: 1, bay: 3.2, wall: C.white, glass: C.glass, sill: .24, finW: .5, finD: .3, lit: c => c % 6 === 2 }); });
  roofRim(b, Q, QT, { hex: C.white, top: 0xa9a79f, out: .05, rise: .6 });
  const q = p => +p.toFixed(1), ring = r => r.map(p => p.map(q));
  L.coll = [{ pts: ring(wing), h: TT }, { pts: ring(R(-61, 22, -42, -16.3)), h: NT }, { pts: ring(R(14, 34, -31.5, -14)), h: 9.5 }, { pts: ring(S), h: ST }, { pts: ring(Q), h: QT }, { pts: ring(g), h: TT + 4.2 }]; L.plat = [{ pts: ring(L.fore), h: F }];
  L.site = ring([[-62, -43], [-39.5, -43], [-39.5, -62], [-4, -80], [39, -80], [98, -73.5], [114, -62], [114, -31.5], [38, -31.5], [38, 10.5], [25, 16.5], [-64, 16.5], [-92.5, 10.5], [-92.5, -15]].map(p => at(...p)));
  return L;
}
