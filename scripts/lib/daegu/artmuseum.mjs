// Daegu Art Museum: parallel white bars across a slope, a low north wing under a grass roof.
// Plan, bars, grass roof, turned glass box and roof lights drawn after aerial views (viewed only).
// North-west return and horizontal curtain wall, visual reference only:
// https://commons.wikimedia.org/wiki/File:Daegu_Art_Museum.jpg
// https://commons.wikimedia.org/wiki/File:Dam_1.jpg
// https://www.imaeil.com/page/view/2011051815023280893 (15×55×20 m hall)
// Roof alignment: Esri World Imagery, 35.82687 N, 128.6742 E. No images
// or map tiles are redistributed. Bays, grades, access and lights estimated.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { panelWall, finWall, roofRim, edge, walls, slab, rectOf, GLASS } from './facade.mjs';
import { plan, at, registerGallery, galleryAccess } from './artmuseum-ground.mjs';
import { galleryEntry } from './artmuseum-entry.mjs';

const F = plan.floor;
const R = (u0, u1, v0, v1) => rectOf(at, u0, u1, v0, v1);
export function artMuseum() {
  const L = createLeveled({ flat: 'all', matte: { rough: .82, metal: .02 }, emissive: [1, .93, .78] }), { b, d } = L;
  const C = { white: 0xdbdad6, pale: 0xc9c9c6, dark: 0x6f767b, glass: 0x405567, frame: 0xc6caca, stone: 0xa39f96, roof: 0x8d8b84, grass: 0x5f743d, panel: 0x343c46 };
  const TT = 4.4, NT = 15, NR = 12.6, ST = 13.2;
  // Low north wing: 134 m of fins and glass under a lawn, the turned glass box at its east end.
  const wing = R(-38.5, 113, -61, -32.4);
  walls(wing, (e, i) => {
    if (i === 2) { // back wall east of the main block
      panelWall(L, e, F - 5, TT, C.white, { s0: 0, s1: 91, w: 3.6, h: 2.2, from: F, tone: 0xc3c3bd });
      for (let k = 5; k < 72; k += 9) { e.quad(b, k, k + 6, .4, 2.4, .05, C.glass, GLASS); for (const j of [2, 4]) e.quad(d, k + j - .04, k + j + .04, .4, 2.4, .08, C.frame); }
      return;
    }
    if (i === 3) return; // The west end opens under four blade walls.
    if (i === 1) { panelWall(L, e, F - 5, TT, C.white, { w: 3.6, h: 2.2, from: F, tone: 0xc1c1bb }); return; }
    const start=plan.back-plan.west;
    e.quad(b, start, e.len, -14, F, 0, C.stone);
    e.quad(b, start, e.len, TT - 1.1, TT, 0, C.white);
    // A shaded slot below the parapet wraps the low stone corner.
    panelWall(L,e,F,TT-2.6,C.white,{s0:start,s1:27,w:2.8,h:1.9,tone:0xd4d4d0});
    e.quad(b,start,27,TT-2.6,TT-1.1,0,0x273644,GLASS);
    for (let j=0;j<7;j++) e.quad(d, start+j*3,start+j*3+.08,TT-2.6,TT-1.1,.048,C.frame);
    for(const [s0,s1] of [[27,78],[84,131]])
      finWall(L,e,{s0,s1,y0:F,y1:TT-1.1,rows:2,bay:3.6,wall:C.white,glass:C.glass,
        sill:.16,finW:.36,finD:.51,lit:(c,r)=>(c*3+r)%8===2});
    for(const [s0,s1] of [[78,84],[131,e.len]])
      panelWall(L,e,F,TT-1.1,C.white,{s0,s1,w:3.4,h:2.2,tone:0xc5c5bf});
  });
  // Lawn roof in two fields inside a white rim, a glazed slot between them.
  roofRim(b, wing, TT, { hex: C.white, top: C.roof, out: .05, rise: .5, t: .7 });
  for (const [u0, u1] of [[-37.6, 21], [22.6, 92]]) {
    slab(b, R(u0, u1, -60.1, -33.3), TT + .22, C.grass);
    for (let k = 0; k < 9; k++) { const a = u0 + (u1 - u0) * k / 9; if (k % 2) slab(b, R(a, a + (u1 - u0) / 9, -60.1, -33.3), TT + .235, 0x657c40); }
  }
  walls(R(21, 22.6, -60.4, -33), e => e.quad(b, 0, e.len, TT, TT + 1.1, 0, C.pale)); slab(b, R(21, 22.6, -60.4, -33), TT + 1.1, C.glass, { bucket: GLASS });
  const g = [[80, -49], [95, -60], [108.5, -47.5], [93.5, -35]];
  walls(g, e => { const y0 = TT, y1 = TT + 4.2; e.quad(b, 0, e.len, y0, y1, 0, 0x5a7684, GLASS); const n = Math.round(e.len / 2.2); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .05, Math.max(.05, k * e.len / n)); e.quad(k % 2 ? d : b, s - .05, s + .05, y0, y1, .05, C.frame); } for (const y of [y0 + 1.4, y0 + 2.8, y1 - .1]) e.quad(b, 0, e.len, y - .06, y + .1, .06, C.frame); });
  slab(b, g, TT + 4.2, 0x4d6470);
  { const r = edge(g[3], g[0], 1); for (let k = 1; k < 8; k++) { const p = r.p(r.len * k / 8, TT + 4.24, 0), dx = (g[1][0] - g[0][0]) , dz = g[1][1] - g[0][1]; ribbon(b, [p, [p[0] + dx, p[1], p[2] + dz]], .14, C.frame, { across: [r.dx, 0, r.dz] }); } }
  // Pergola bars on the roof beside the glass box.
  for (let k = 0; k < 7; k++) { const p = at(97 + k * 2, -36 - k * 1.3); addBox(b, p[0] - .12, p[0] + .12, TT + 2.6, TT + 2.8, p[1] - 3, p[1] + 3, C.white, 0, { bottom: true }); if (k % 2 === 0) addStrut(d, [p[0], TT, p[1]], [p[0], TT + 2.6, p[1]], .07, C.dark); }

  // Main hall: two thick white bars with a sunken roof between them.
  walls(R(-54, 14, -37.3, -21), (e, i) => { if (i === 1) panelWall(L, e, -14, NR, C.pale, { w: 3.6, h: 2.4, from: F, tone: 0xb4b4af }); });
  slab(b, R(-54, 14, -37.3, -21), NR, 0x77766f);
  for (const [u0, u1, v0, v1, k] of [[-61, 22, -42, -37.3, 0], [-61, 19.5, -21, -16.3, 1]]) {
    walls(R(u0, u1, v0, v1), (e, i) => {
      if (i === 0 && !k) return; // The curtain wall comes from Blender.
      if (i === (k ? 0 : 2)) {
        e.quad(b, 0, e.len, NR, NT + .9, 0, C.pale);
        // Returns where the atrium end is recessed behind the two bars.
        panelWall(L,e,-14,NR,C.pale,{s0:k?0:e.len-7,s1:k?7:e.len,w:2.7,from:F});
        return;
      }
      panelWall(L, e, -14, NT + .9, C.white, { w: 3.6, h: 2.4, from: F, tone: 0xbfbfba });
    });
    slab(b, R(u0, u1, v0, v1), NT + .9, 0xc9c8c2);
    for (let c = 1; c < 9; c++) slab(d, R(u0 + (u1 - u0) * c / 9 - .04, u0 + (u1 - u0) * c / 9 + .04, v0, v1), NT + .92, 0x9b9a94);
  }
  // Solar rows on the sunken roof and the south block.
  const solar = (u0, u1, v, y) => { const e = [at(u0, v), at(u1, v), at(u1, v + 1.7), at(u0, v + 1.7)]; b.pushQuad(0, [e[0][0], y + .75, e[0][1]], [e[1][0], y + .75, e[1][1]], [e[2][0], y + .15, e[2][1]], [e[3][0], y + .15, e[3][1]], C.panel, [0, 1, .35]);
    b.pushQuad(0, [e[0][0], y, e[0][1]], [e[0][0], y + .75, e[0][1]], [e[1][0], y + .75, e[1][1]], [e[1][0], y, e[1][1]], 0x7d8287); for (let k = 1; k < 24; k++) { const p = u0 + (u1 - u0) * k / 24, a = at(p, v), c = at(p, v + 1.7); d.pushQuad(0, [a[0], y + .77, a[1]], [a[0] + .1, y + .77, a[1]], [c[0] + .1, y + .17, c[1]], [c[0], y + .17, c[1]], 0x8d959c, [0, 1, .35]); } };
  for (let k = 0; k < 5; k++) solar(-51, 9, -35.8 + k * 2.6, NR);
  // Stair and lift block east of the hall.
  walls(R(14, 34, -31.5, -14), (e, i) => i === 3 ? null : panelWall(L, e, -14, 9.5, C.pale, { w: 3.6, h: 2.4, from: F, tone: 0xb4b4af })); roofRim(b, R(14, 34, -31.5, -14), 9.5, { hex: C.white, top: C.roof, out: .05, rise: .6 });

  // South gallery bar with a lower white step along the slope and an open court at the west end.
  const S = R(-91.5, 37, -14, 9.5);
  walls(S, (e, i) => {
    if (i === 0) { panelWall(L, e, -14, ST, C.white, { w: 3.7, h: 2.4, from: F, tone: 0xbfbfba }); for (const [a, z] of [[4, 26], [113, 125]]) { e.bar(b, a, z, 6.2, 9.4, 0, .12, C.dark); e.quad(b, a + .3, z - .3, 6.4, 9.2, .15, C.glass, GLASS); for (let s = a + 2.6; s < z - 1; s += 2.4) e.quad(d, s, s + .08, 6.4, 9.2, .18, C.frame); } return; }
    if (i === 3 || i === 1) { panelWall(L, e, -14, ST, C.white, { w: 3.4, h: 2.4, from: 1, tone: 0xbfbfba }); e.bar(b, 5, 18, 8.4, 11, 0, .12, C.dark); e.quad(b, 5.3, 17.7, 8.6, 10.8, .15, C.glass, GLASS); for (let s = 7.6; s < 17; s += 2.4) e.quad(d, s, s + .08, 8.6, 10.8, .18, C.frame); return; }
    panelWall(L, e, -13, ST, C.white, { w: 3.7, h: 2.4, from: 1, tone: 0xbdbdb7 });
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
  walls(Q, (e, i) => { if (i === 0) return; if (i !== 2) { panelWall(L, e, -10, QT, C.white, { w: 3, h: 2.4, from: 1 }); return; }
    panelWall(L, e, -10, 7.2, C.white, { w: 3.7, h: 2.4, from: 1, tone: 0xbdbdb7 }); finWall(L, e, { y0: 7.2, y1: QT, rows: 1, bay: 3.2, wall: C.white, glass: C.glass, sill: .24, finW: .5, finD: .3, lit: c => c % 6 === 2 }); });
  roofRim(b, Q, QT, { hex: C.white, top: 0xa9a79f, out: .05, rise: .6 });
  // Keep the registered site boundary for callers that inspect this plan.
  Object.assign(L, galleryAccess());
  L.fore = L.plat[0].pts;
  const ring = pts => pts.map(p => p.map(n => +n.toFixed(1)));
  L.site = ring([[-62, -43], [-39.5, -43], [-39.5, -62], [-4, -80], [39, -80], [98, -73.5], [114, -62], [114, -31.5], [38, -31.5], [38, 10.5], [25, 16.5], [-64, 16.5], [-92.5, 10.5], [-92.5, -15]].map(p => at(...p)));
  L.finish = galleryEntry(L, plan);
  L.register = registerGallery;
  return L;
}
