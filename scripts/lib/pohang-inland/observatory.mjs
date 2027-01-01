// Bohyunsan Optical Astronomy Observatory, 1,124 m ridge, Yeongcheon.
// Published (https://www.kasi.re.kr/boao/pageView/183): the 1.8 m telescope stands on floors 3 and 4
// under a nearly square, box shaped rotating dome with an L shaped one panel slit and a rear window,
// over control and instrument floors 1 and 2. Solar telescope: a white cylinder with five small
// telescopes (https://m.seoul.co.kr/news/plan/WeekendSearch/2008/12/05/20081205017002).
// Plan: aerial views (Esri World Imagery, viewed only): the white telescope building stands alone on a
// square paved pad above a long flat roofed research block with annexes, and a low building with a
// green roof deck and two silver domes stands to the south-west.
// Estimated: all heights, windows, colours, telescope frame, dome heights. The slit is modelled open.
// Local frame of the research block: x along the ridge (north-east), z down the slope (south-east).
import { GLASS, GLOW, createLeveled, place, at, walls, tube, addBox, lathe, surface, slab, ringWall, parapet, windowGrid, circle, ribbon, quadUp, lerp, TAU, ringLatLon } from './shared.mjs';

const WHITE = 0xd7d6d1, WALL = 0xcdcac2, CONC = 0x9d9b95, SILVER = 0xd3d6d6, SEAM = 0x8b9397, PANE = 0x456172, LIT = 0x3f5a68, DARK = 0x43494d, STEEL = 0x8f979b, INNER = 0x3a3e42, BLUE = 0x44688a;
export const FRAME = { ry: Math.atan2(.607, .794) };
const F = 0, B = [-7.4, 7.4], V = 7.6, PAD = { x: -40, z: -47, y: 14.2 }, TEL = { x: -44, z: -53, ry: Math.PI + .06 }, ring = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 }, emissive: [1, .8, .5], seed: 4 }), { b, d } = L;
  place(L, FRAME, () => {
    // Research block. Parts: x0, x1, z0, z1, roof height, roof colour.
    const roof = 0x8b9290, parts = [[-31.3, 18, -.3, 10, 7.8, roof], [18, 35.2, -.3, 7.9, 6.9, 0xa9a9a4], [-32, -18, 10, 18, 4.3, 0x868d8c], [-18, .6, 10, 23.7, 5.2, 0x7f8886], [.6, 18, 10, 18.4, 4.3, 0x8a908b]];
    for (const [x0, x1, z0, z1, h, hex] of parts) {
      const p = ring(x0, x1, z0, z1), up = h > 6, step = up ? 3.3 : 3;
      walls(p, (e, i) => {
        e.quad(b, 0, e.len, -13, .3, .06, CONC);
        // Only the open sides get windows: the south-east fronts and the two ends.
        if (i === 0 || (i === 3 && x0 > -30) || (i === 1 && x1 < 1)) { e.quad(b, 0, e.len, .3, h, 0, WHITE); return; }
        if (i === 2) { const lo = up ? (z1 > 9 ? 5.4 : 3.6) : .3; e.quad(b, 0, e.len, .3, Math.max(.31, lo), 0, WHITE); windowGrid(L, e, { y0: lo, y1: h - .3, rows: 1, cols: Math.round(e.len / step), wall: WHITE, glass: PANE, pierW: .7, spandrel: up ? .35 : .8, lit: (c, r) => c === 2, glow: LIT }); e.quad(b, 0, e.len, h - .3, h, .01, WHITE); }
        else windowGrid(L, e, { y0: .3, y1: h, rows: up ? 2 : 1, cols: 3, wall: WHITE, glass: PANE, pierW: 1, spandrel: .9 });
      });
      parapet(b, p, h - .2, .4, .3, WHITE, hex);
      for (let x = x0 + 2; x < x1 - 1; x += 2) d.pushQuad(0, [x, h - .185, z0 + .4], [x + .06, h - .185, z0 + .4], [x + .06, h - .185, z1 - .4], [x, h - .185, z1 - .4], 0x767d7c, [0, 1, 0]);
    }
    // Dark lean-to roof along the whole uphill side.
    { const y1 = 7.7, y0 = 5, hex = 0x33504b; b.pushQuad(0, [-31.4, y0, -6.7], [36, y0, -6.7], [36, y1, -.2], [-31.4, y1, -.2], hex, [0, 1, -.4]); b.pushQuad(0, [-31.4, -4, -6.5], [36, -4, -6.5], [36, y0, -6.5], [-31.4, y0, -6.5], WHITE, [0, 0, -1]);
      for (const [x, k] of [[-31.3, -1], [35.9, 1]]) { b.pushQuad(0, [x, -6, -6.5], [x, -6, -.3], [x, y1 - .1, -.3], [x, y0, -6.5], WHITE, [k, 0, 0]); b.pushQuad(GLASS, [x + k * .03, 1.2, -5], [x + k * .03, 1.2, -2], [x + k * .03, 3.4, -2], [x + k * .03, 3.4, -5], PANE, [k, 0, 0]); }
      for (let i = 0; i <= 34; i++) { const x = -31.3 + i * 1.98; d.pushQuad(0, [x, y0 + .02, -6.7], [x + .07, y0 + .02, -6.7], [x + .07, y1 + .02, -.25], [x, y1 + .02, -.25], 0x52706a, [0, 1, -.4]); }
      for (let i = 0; i < 15; i++) { const x = -29 + i * 4.4; b.pushQuad(GLASS, [x, 3.4, -6.53], [x + 2.2, 3.4, -6.53], [x + 2.2, 4.6, -6.53], [x, 4.6, -6.53], PANE, [0, 0, -1]); } }
    // Green skylights on the middle annex and one on the main roof.
    for (let i = 0; i < 4; i++) { const x = -14.6 + i * 3; addBox(b, x, x + 2.2, 5, 5.5, 11.4, 16.4, STEEL); b.pushQuad(0, [x + .1, 5.52, 11.5], [x + 2.1, 5.52, 11.5], [x + 2.1, 5.52, 16.3], [x + .1, 5.52, 16.3], 0x4f7d53, [0, 1, 0]); for (let k = 1; k < 4; k++) addBox(d, x, x + 2.2, 5.5, 5.56, 11.4 + k * 1.25 - .04, 11.4 + k * 1.25 + .04, STEEL); }
    addBox(b, 13.6, 16.6, 7.6, 8.1, 3.4, 8, STEEL); quadUp(b, 13.8, 16.4, 3.6, 7.8, 8.12, 0x4f7d53);
    // Entrance and service door on the annex fronts.
    b.pushQuad(GLOW, [-10, .1, 23.74], [-6.6, .1, 23.74], [-6.6, 2.6, 23.74], [-10, 2.6, 23.74], LIT, [0, 0, 1]); addBox(b, -11, -5.6, 2.8, 3.05, 23.7, 25.4, WHITE, 0, { bottom: true }); addBox(b, -11.4, -5.2, -13, .02, 23.7, 26, CONC);
    addBox(b, 7, 11, .1, 3.2, 18.4, 18.48, 0x9aa3a6); addBox(b, .6, 18, -13, 0, 18.4, 21, CONC);
  });

  // Paved pad cut into the crest, with the telescope building in its north-west corner.
  { const q = ring(-54.3, -25.2, -63, -31), y = PAD.y; ringWall(b, q, 4, y, CONC); slab(b, q, y, 0xb5ab98); for (let i = 1; i < 6; i++) d.pushQuad(0, [-54.3 + i * 4.85, y + .015, -63], [-54.26 + i * 4.85, y + .015, -63], [-54.26 + i * 4.85, y + .015, -31], [-54.3 + i * 4.85, y + .015, -31], 0x958d7d, [0, 1, 0]); for (let i = 1; i < 6; i++) quadUp(d, -54.3, -25.2, -63 + i * 5.3, -62.96 + i * 5.3, y + .015, 0x958d7d);
    const rail = [[-25.5, -31.4], [-25.5, -62.7], [-54, -62.7], [-54, -31.4]]; ribbon(b, rail.map(([x, z]) => [x, y + 1.05, z]), .08, STEEL); for (const h of [.35, .7]) ribbon(d, rail.map(([x, z]) => [x, y + h, z]), .04, STEEL);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const [p, r] = [rail[k], rail[k + 1]], x = lerp(p[0], r[0], i / 14), z = lerp(p[1], r[1], i / 14); ribbon(d, [[x, y, z], [x, y + 1.05, z]], .05, STEEL, { across: k === 1 ? [1, 0, 0] : [0, 0, 1] }); } }
  place(L, { ...TEL, y: PAD.y }, () => {
    // Telescope block: two closed floors, almost no windows so no light leaks out.
    const T = F + 8.4, t = ring(...B, -V, V), cx = (B[0] + B[1]) / 2;
    walls(t, (e, i) => {
      e.quad(b, 0, e.len, F - .1, F + .5, .03, CONC); e.quad(b, 0, e.len, F + .5, T, 0, WHITE); e.bar(b, 0, e.len, F + 4, F + 4.35, 0, .15, BLUE);
      for (let k = 0; k <= 5; k++) e.quad(d, k * e.len / 5 - .02, k * e.len / 5 + .02, F + .5, T, .015, 0xa5a5a1); for (const y of [2.3, 6.2]) e.quad(d, 0, e.len, F + y, F + y + .025, .015, 0xa5a5a1);
      for (const k of i === 3 ? [] : [.2, .8]) { const s = e.len * k; e.quad(b, s - .9, s + .9, F + 5.6, F + 6.5, .03, PANE, GLASS); for (const o of [-.92, .92]) e.bar(d, s + o - .05, s + o + .05, F + 5.55, F + 6.55, 0, .1, STEEL); e.bar(d, s - .95, s + .95, F + 5.48, F + 5.58, 0, .14, STEEL); }
      if (i === 0) { e.quad(b, 7.6, 10.4, F, F + 2.7, .05, DARK); e.bar(b, 7, 11, F + 2.9, F + 3.1, 0, 1.4, WHITE); for (const s of [7.55, 9, 10.45]) e.bar(d, s - .05, s + .05, F, F + 2.7, .05, .12, STEEL); e.bar(d, 9.15, 9.21, F + 1, F + 1.6, .05, .18, SILVER); e.quad(b, 3.4, 3.7, F + 2.6, F + 2.8, .08, LIT, GLOW); }
      if (i === 2) { e.quad(b, 2, 6, F, F + 3.6, .05, SILVER); for (let y = .4; y < 3.6; y += .4) e.quad(d, 2, 6, F + y, F + y + .04, .065, SEAM); }
    });
    parapet(b, t, T - .1, .45, .3, WHITE, 0x94958f);
    const rr = t.concat([t[0]]).map(([x, z]) => [x - Math.sign(x - cx) * .2, T + .35, z - Math.sign(z) * .2]); ribbon(b, rr.map(p => [p[0], p[1] + 1, p[2]]), .08, STEEL); ribbon(d, rr.map(p => [p[0], p[1] + .5, p[2]]), .04, STEEL);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const p = rr[k], q = rr[k + 1], m = [lerp(p[0], q[0], i / 9), lerp(p[2], q[2], i / 9)]; ribbon(d, [[m[0], T + .35, m[1]], [m[0], T + 1.35, m[1]]], .05, STEEL, { across: k % 2 ? [0, 0, 1] : [1, 0, 0] }); }
    // Ring wall with the rail, then the rotating box dome turned to the south.
    ringWall(b, circle(cx, 0, 7, 28), T - .1, T + 1.5, WHITE); lathe(b, cx, 0, [[7, T + 1.5], [7.3, T + 1.5], [7.3, T + 1.85], [6.4, T + 1.85]], STEEL, { sides: 28 });
    place(L, { x: cx, ry: .5 + Math.PI }, () => {
      const X = 6.5, y0 = T + 1.7, y1 = y0 + 9.6, ch = 1.5, w = 1.9, face = [[-X, y0], [-X, y1 - ch], [-X + ch, y1], [X - ch, y1], [X, y1 - ch], [X, y0]];
      const pan = (p, q, z0, z1, n, hex = SILVER, k = b) => k.pushQuad(0, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], hex, n);
      for (const [i, n] of [[0, [-1, 0, 0]], [1, [-1, 1, 0]], [3, [1, 1, 0]], [4, [1, 0, 0]]]) pan(face[i], face[i + 1], -X, X, n);
      for (const s of [-1, 1]) pan([s * w, y1], [s * (X - ch), y1], -X, X, [0, 1, 0]);
      pan([-w, y1], [w, y1], -X, -2.2, [0, 1, 0]); // closed roof behind the slit
      // Front and rear faces; the front leaves the slit open.
      const wall = (z, xs, n) => { for (const [p, q] of xs) { const h = x => Math.abs(x) > X - ch ? y1 - (Math.abs(x) - (X - ch)) : y1; b.pushQuad(0, [p, y0, z], [p, h(p), z], [q, h(q), z], [q, y0, z], SILVER, [0, 0, n]); } };
      wall(-X, [[-X, -X + ch], [-X + ch, X - ch], [X - ch, X]], -1); wall(X, [[-X, -X + ch], [-X + ch, -w], [w, X - ch], [X - ch, X]], 1); b.pushQuad(0, [-w, y0, X], [-w, y0 + 2.2, X], [w, y0 + 2.2, X], [w, y0, X], SILVER, [0, 0, 1]);
      // Dark lining so the inside reads as a room.
      for (const s of [-1, 1]) b.pushQuad(0, [s * (X - .15), y0, -X + .15], [s * (X - .15), y1 - ch, -X + .15], [s * (X - .15), y1 - ch, X - .15], [s * (X - .15), y0, X - .15], INNER, [-s, 0, 0]); b.pushQuad(0, [-X + .15, y0, -X + .15], [-X + .15, y1 - ch, -X + .15], [X - .15, y1 - ch, -X + .15], [X - .15, y0, -X + .15], INNER, [0, 0, 1]); quadUp(b, -X + .1, X - .1, -X + .1, X - .1, y0 + .05, INNER);
      // Slit frame, and the L shaped door panel slid aside on its rails.
      for (const s of [-1, 1]) { addBox(b, s * w - .14, s * w + .14, y0 + 2.2, y1 + .35, X - .1, X + .4, WHITE); addBox(b, s * w - .14, s * w + .14, y1 - .05, y1 + .35, -2.2, X + .4, WHITE); }
      const o = w + .25; addBox(b, o, o + 3.9, y0 + 2, y1 + .7, X + .45, X + .75, 0xc4c9cb, 0, { bottom: true }); addBox(b, o, o + 3.9, y1 + .4, y1 + .7, -2.6, X + .45, 0xc4c9cb, 0, { bottom: true });
      for (let k = 1; k < 4; k++) addBox(d, o, o + 3.9, y0 + 2 + k * 2, y0 + 2.1 + k * 2, X + .75, X + .83, SEAM); for (const y of [y0 + 1.7, y1 - .35]) addBox(b, -X, X + .2, y, y + .22, X, X + .45, STEEL);
      // Panel seams, rear window, ladder.
      for (let k = -3; k <= 3; k++) { const c = k * 1.8; d.pushQuad(0, [c - .02, y0, -X - .015], [c - .02, y1 - (Math.abs(c) > X - ch ? 1.2 : 0), -X - .015], [c + .02, y1 - (Math.abs(c) > X - ch ? 1.2 : 0), -X - .015], [c + .02, y0, -X - .015], SEAM, [0, 0, -1]); for (const s of [-1, 1]) d.pushQuad(0, [s * (X + .015), y0, c - .02], [s * (X + .015), y1 - ch, c - .02], [s * (X + .015), y1 - ch, c + .02], [s * (X + .015), y0, c + .02], SEAM, [s, 0, 0]); }
      for (let y = 2.4; y < 8; y += 2.4) { for (const s of [-1, 1]) d.pushQuad(0, [s * (X + .015), y0 + y, -X], [s * (X + .015), y0 + y + .04, -X], [s * (X + .015), y0 + y + .04, X], [s * (X + .015), y0 + y, X], SEAM, [s, 0, 0]); d.pushQuad(0, [-X, y0 + y, -X - .015], [-X, y0 + y + .04, -X - .015], [X, y0 + y + .04, -X - .015], [X, y0 + y, -X - .015], SEAM, [0, 0, -1]); }
      addBox(b, -1.6, 1.6, y0 + 2.6, y0 + 4.4, -X - .12, -X, DARK); for (let k = 0; k < 5; k++) addBox(d, -1.5, 1.5, y0 + 2.75 + k * .33, y0 + 2.85 + k * .33, -X - .2, -X - .1, SILVER);
      for (const z of [-4.2, -3.8]) ribbon(d, [[-X - .2, y0, z], [-X - .2, y1 - ch, z]], .05, STEEL, { across: [0, 0, 1] }); for (let y = .3; y < 8; y += .4) ribbon(d, [[-X - .2, y0 + y, -4.2], [-X - .2, y0 + y, -3.8]], .04, STEEL);
      // The 1.8 m reflector: fork, mirror cell, open truss, top ring, tilted into the slit.
      const el = .9, c = [0, y0 + 3.5, 0], U = [0, Math.sin(el), Math.cos(el)], N = [0, Math.cos(el), -Math.sin(el)], P = (r, g, s) => [Math.cos(g) * r, c[1] + U[1] * s + N[1] * Math.sin(g) * r, U[2] * s + N[2] * Math.sin(g) * r];
      const can = (r0, s0, r1, s1, hex, n = 14) => surface(b, (u, v) => P(lerp(r0, r1, v), u * TAU, lerp(s0, s1, v)), n, 1, hex);
      lathe(b, 0, 0, [[1.7, y0], [1.5, y0 + .9]], BLUE, { sides: 12 }); quadUp(b, -1.5, 1.5, -1, 1, y0 + .9, BLUE); for (const s of [-1, 1]) addBox(b, s * 1.35 - .22, s * 1.35 + .22, y0 + .9, y0 + 4, -.6, .6, WHITE);
      can(1.05, -1.1, 1.1, .4, WHITE); can(.02, -1.1, 1.05, -1.1, BLUE); can(1.1, 2.9, 1.1, 3.35, WHITE); can(.85, 3.35, 1.1, 3.35, WHITE); can(.95, .3, .02, .1, 0x9fb4c0); can(.3, 2.7, .3, 3.4, DARK, 8);
      for (let k = 0; k < 8; k++) { const g = k / 8 * TAU, h = (k + (k % 2 ? 1 : -1) * .9) / 8 * TAU; tube(b, [P(1.05, g, .4), P(1.05, h, 2.9)], .05, WHITE, { sides: 4 }); } for (let k = 0; k < 4; k++) ribbon(b, [P(.3, k * TAU / 4, 3.1), P(1.1, k * TAU / 4, 3.1)], .06, DARK, { across: U });
    });

    // Outside stair up the east side.
    for (let i = 0; i < 14; i++) addBox(b, -9.2, -7.5, i * .3, i * .3 + .1, -5 + i * .6, -4.35 + i * .6, STEEL, 0, { bottom: true }); addBox(b, -9.2, -7.5, 4.1, 4.2, 3.4, 5.6, STEEL, 0, { bottom: true }); ribbon(b, [[-9.2, 1, -5], [-9.2, 5.2, 3.4], [-9.2, 5.2, 5.6]], .07, STEEL, { across: [0, 1, 0] });
  });

  // Low building with a green roof deck and two silver domes.
  const deck = [[-93, 73.5], [-91.2, 70.5], [-83.8, 76], [-82.6, 82], [-88.5, 84.6], [-96.6, 92.4], [-100, 93.6], [-101.2, 97.4], [-105, 95.8], [-104.4, 92.4], [-103.4, 87.6], [-100, 86.4]], g = -5.4, t = g + 3.9;
  walls(deck, (e, i) => { e.quad(b, 0, e.len, g - 5, t, 0, WHITE); if (e.len > 5) { const n = Math.floor(e.len / 3); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.quad(b, s - .9, s + .9, g + 1, g + 2.8, .03, PANE, GLASS); e.bar(d, s - 1, s + 1, g + .88, g + 1, 0, .14, WALL); e.bar(d, s - .03, s + .03, g + 1, g + 2.8, .03, .08, WHITE); } } });
  slab(b, deck, t, 0x2f7f58); { const r = [...deck, deck[0]]; ribbon(b, r.map(([x, z]) => [x, t + 1, z]), .08, STEEL); ribbon(d, r.map(([x, z]) => [x, t + .5, z]), .04, STEEL); r.slice(1).forEach((q, i) => { const p = r[i], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.8); for (let k = 0; k < n; k++) { const x = lerp(p[0], q[0], k / n), z = lerp(p[1], q[1], k / n); tube(k ? d : b, [[x, t, z], [x, t + 1, z]], .03, STEEL, { sides: 4 }); } }); }
  for (const [x, z, r] of [[-87.5, 73, 4.1], [-99.7, 90, 3.3]]) {
    const y = t + 2.1, dome = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [Math.max(.02, Math.cos(a) * r), y + .35 + Math.sin(a) * r]; });
    lathe(b, x, z, [[r - .1, g - 5], [r - .1, y], [r + .12, y], [r + .12, y + .3], ...dome], 0xb7bcbe, { sides: 20 });
    // Closed shutter, slit frame and panel seams on the dome.
    const arc = (g0, k, q, n = 7) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * 1.45; return [x + Math.cos(a) * Math.cos(g0) * q - Math.sin(g0) * k, y + .4 + Math.sin(a) * q, z + Math.cos(a) * Math.sin(g0) * q + Math.cos(g0) * k]; });
    ribbon(b, arc(.8, 0, r + .1), 1.3, 0x9da4a7, { across: [-Math.sin(.8), 0, Math.cos(.8)] }); for (const k of [-.68, .68]) ribbon(b, arc(.8, k, r + .13), .12, WHITE, { across: [-Math.sin(.8), 0, Math.cos(.8)] });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ribbon(d, arc(a, 0, r + .02, 6), .05, SEAM, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  }
  return L;
}
const bx = (f, x0, x1, z0, z1, h) => ({ pts: ring(x0, x1, z0, z1).map(p => at(f, p)), h });
export const SITE = { at: [36.164358, 128.977031], ring: [[-56, -65], [-23, -65], [-23, -29], [23, -28], [40, -14], [14, 24], [-2, 32], [-30, 32], [-76, 78], [-100, 100], [-108, 98], [-96, 68], [-56, 22], [-56, -28]], dem: 1109.9, h: 34, r: 125, near: 1800, night: .9,
  coll: [bx(FRAME, -31.3, 35.9, -6.5, -.3, 6.5), bx(FRAME, -31.3, 18, -.3, 10, 8), bx(FRAME, 18, 35.2, -.3, 7.9, 7.1), bx(FRAME, -32, 18, 10, 18.2, 4.5), bx(FRAME, -18, .6, 18.2, 23.7, 5.4), { pts: ring(-54.3, -25.2, -63, -31), h: PAD.y }, bx(TEL, ...B, -V, V, PAD.y + 8.8), bx(TEL, -6.5, 6.5, -6.5, 6.5, 34),
    { pts: [[-93, 73.5], [-91.2, 70.5], [-83.8, 76], [-82.6, 82], [-88.5, 84.6], [-96, 82]], h: -1.5 }, { pts: [[-96, 82], [-88.5, 84.6], [-96.6, 92.4], [-101.2, 97.4], [-105, 95.8], [-103.4, 87.6]], h: -1.5 }],
  notes: 'Box shaped rotating dome, L shaped slit, rear window and four floors from https://www.kasi.re.kr/boao/pageView/183. The plan of the telescope pad, research block, annexes and the two-dome building follows aerial views (Esri World Imagery, viewed only). Heights, windows, colours and terrace walls are estimated. The slit is modelled open.',
  note: '보현산 정상의 네모난 회전 돔 건물을 실제처럼 따로 떨어진 포장 마당 위로 옮기고, 긴 연구동과 초록 옥상에 은색 돔 두 개가 있는 건물을 항공 사진 윤곽대로 다시 만들었습니다.' };
