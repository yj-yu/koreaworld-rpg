// Mokpo Station, the southern end of the Honam Line. The outline is the
// building record in public/korea/m_-4_19.bin at 34.7911 N, 126.3868 E: a
// 45 m front to the plaza with two lower wings. The Encyclopedia of Korean Culture
// gives two storeys, finished in 1979 and extended in 2004. The satellite view shows
// flat green roofs, a roof sign over the front, a pale blue passage hall behind, a
// white L-shaped concourse that bridges the tracks and blue platform canopies; they
// stand on the platforms of public/korea/rw_-4_19.json. Facade materials, storey
// heights, bay widths and the inside of the bridge are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1913, [.62, .5, .33]), id = 'station-city-mokpo', G = 1.5;
const tileC = 0xb8ae9b, tileD = 0x968c7b, white = 0xc8cac6, pale = 0xaeb2b0, frame = 0x566068, glass = 0x546c77, base = 0x7d7a74, blue = 0x35556f, green = 0x5b8f6e, green2 = 0x6d9d76, sky = 0x5e90b4, lav = 0x858cae;
const X0 = -15.1, X1 = 29.8, ZF = 31.5, ZO = 25.4, ZB = 1.6, CX = (X0 + X1) / 2;   // front hall and the 1979 block behind it
const T2 = G + 10.6;

const mix = (a, c, t) => a + (c - a) * t;
// Straight run of wall: p to q with the outside on the right-hand normal.
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
// Tiled office wall of 1979: piers, ribbon windows, spandrels, roof coping.
function oldWall(x0, z0, x1, z1, top, { floors = 2, first = G + .9, bay = 4.1, lit = .22, doors = [], from = 0 } = {}) {
  const [l, f] = run(x0, z0, x1, z1), n = Math.max(1, Math.round(l / bay)), w = l / n, fh = (top - G - .9) / floors;
  panel(b, f, 0, l, from, top, 0, tileC);
  if (!from) bar(b, f, 0, l, 0, G + .55, 0, .06, base);
  for (let y = Math.max(from, G + .55) + .6; y < top - .7; y += 1.8) panel(b, f, 0, l, y, y + .025, .006, tileD);   // tile courses
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < floors; j++) {
      const y = first + j * fh; if (y < from) continue;
      const a = k * w + .55, c = (k + 1) * w - .55;
      if (doors.includes(k) && !j) { panel(b, f, a, c, G, G + 2.7, .03, 0x5f6a70); for (const u of [a, (a + c) / 2 - .03, c - .08]) bar(b, f, u, u + .08, G, G + 2.7, .03, .1, frame); bar(b, f, a - .3, c + .3, G + 2.9, G + 3.05, 0, 1.1, pale); continue; }
      panel(b, f, a, c, y, y + 1.7, -.0 + .012, 0x3a4348);
      for (let m = 0; m < 2; m++) { const on = b.rng() < lit, g = (c - a) / 2; panel(b, f, a + m * g + .05, a + (m + 1) * g - .05, y + .06, y + 1.64, .02, jitter(b, glass, .2), on ? GLOW : 0); }
      bar(b, f, a - .06, c + .06, y - .12, y, 0, .14, white); bar(b, f, a - .06, c + .06, y + 1.7, y + 1.78, 0, .1, tileD);
    }
    bar(b, f, k * w - .22, k * w + .22, Math.max(from, G + .55), top - .55, 0, .2, tileD);
  }
  bar(b, f, l - .22, l + .02, Math.max(from, G + .55), top - .55, 0, .2, tileD);
  bar(b, f, -.05, l + .05, top - .55, top + .35, -.3, .32, white); bar(b, f, -.05, l + .05, top + .35, top + .45, -.32, .38, pale);
}
// The 1979 block, seen above and behind the glazed front.
oldWall(X0, 20.8, X0, ZO, T2); oldWall(X0, 7.3, X0, 20.8, T2, { from: G + 6.3, first: G + 1.6 }); oldWall(3.1, 7.3, X0, 7.3, T2, { from: G + 7.4, first: G + 1.6 });                       // north side
oldWall(X1, ZO, X1, 19.1, T2, { floors: 2 });      // south side, outside the wing
oldWall(X1, 19.1, X1, ZB + 5.7, T2, { floors: 2, from: G + 6.3, first: G + .9 });
oldWall(X1, 7.3, 3.1, 7.3, T2, { doors: [3] });
addQuad(b, [X0 - .3, T2 + .02, ZF], [X1 + .3, T2 + .02, ZF], [X1 + .3, T2 + .02, 7.1], [X0 - .3, T2 + .02, 7.1], green);
// Lower north wing beside the hall, two storeys under the same green coat.
const NX = -41, NZ0 = 9.3, NZ1 = 20.8, NT = G + 6.3;
oldWall(NX, NZ1, X0, NZ1, NT, { doors: [2] }); oldWall(NX, NZ0, NX, NZ1, NT); oldWall(X0, NZ0, NX, NZ0, NT, { doors: [4] });
addQuad(b, [NX, NT + .02, NZ1], [X0, NT + .02, NZ1], [X0, NT + .02, NZ0], [NX, NT + .02, NZ0], green2);
// Front hall of 2004: full-height glazing between slim white fins.
const TF = T2 + .45, f = wallFrame('front', ZF, CX), U = (X1 - X0) / 2, PH = 6.7;   // the portal takes the middle 13.4 m
bar(b, f, -U, U, 0, G + .12, -.1, .25, base);
for (const s of BOTH) {
  const a = s < 0 ? -U + .3 : PH + .3, c = s < 0 ? -PH - .3 : U - .3, n = 5, w = (c - a) / n;
  curtainWall(b, f, a, c, G + .5, G + 3.5, { cols: 10, rows: 1, glass, frame, lit: .6, d: 0, bar: .05, depth: .08 });
  curtainWall(b, f, a, c, G + 4.2, TF - .9, { cols: 10, rows: 3, glass, frame, lit: .22, d: 0, bar: .05, depth: .08 });
  panel(b, f, a, c, G + .1, G + .5, .02, 0x8b8880); bar(b, f, a - .3, c + .3, G + 3.5, G + 4.2, 0, .2, white);
  for (let k = 0; k <= n; k++) bar(b, f, a + k * w - .14, a + k * w + .14, G + .12, TF - .9, 0, .5, white);
  // Doors to the shops at either end of the hall.
  const d = s < 0 ? a + w * 1.5 : c - w * 1.5;
  bar(b, f, d - 1.1, d + 1.1, G + .1, G + 2.75, .02, .14, frame); for (const k of BOTH) panel(b, f, d + (k < 0 ? -1 : .04), d + (k < 0 ? -.04 : 1), G + .14, G + 2.5, .15, 0x86999f, GLOW);
}
for (const [p, q, e] of [[-U, -PH, -1], [PH, U, 1]]) { const u0 = p - (e < 0 ? .5 : 0), u1 = q + (e > 0 ? .5 : 0);
  bar(b, f, u0, u1, TF - .9, TF - .1, -.5, .9, white); bar(b, f, u0 - (e < 0 ? .1 : 0), u1 + (e > 0 ? .1 : 0), TF - .1, TF + .06, -.6, 1.05, pale); panel(b, f, u0, u1, TF - .62, TF - .5, .91, blue); }
for (const u of Array.from({ length: 21 }, (_, i) => -20.6 + i * 2.06)) if (Math.abs(u) > PH) panel(b, f, u - .01, u + .01, TF - .88, TF - .12, .906, 0x8d918f);
addQuad(b, [X0 - .5, TF + .05, ZF + .9], [X1 + .5, TF + .05, ZF + .9], [X1 + .5, TF + .05, ZF - .5], [X0 - .5, TF + .05, ZF - .5], 0xb9bcb8);
for (const [side, dist] of [['left', -X0], ['right', X1]]) {
  const g = wallFrame(side, dist, 0, (ZF + ZO) / 2), V = (ZF - ZO) / 2;
  curtainWall(b, g, -V + .2, V - .2, G + .5, TF - .9, { cols: 3, rows: 3, glass, frame, lit: .3, bar: .05, depth: .08 });
  bar(b, g, -V, V, 0, G + .5, -.02, .1, base); bar(b, g, -V, V, TF - .9, TF - .1, -.3, .5, white);
  for (const u of [-V + .12, V - .12]) bar(b, g, u - .14, u + .14, G + .5, TF - .9, 0, .22, white);
}
// Entrance portal: a taller framed bay with a clock and a name panel.
const TP = TF + .12, D = 1.9;
for (const s of BOTH) { const p = s * PH; bar(b, f, p - .75, p + .75, 0, TP - 1.5, -.5, D, white); bar(b, f, p - .78, p + .78, 0, G + .9, 0, D + .04, base);
  for (let y = G + 2.1; y < TP - 1.6; y += 1.2) panel(b, f, p - .75, p + .75, y, y + .025, D + .01, 0x8d918f); }
bar(b, f, -PH - .75, PH + .75, TP - 1.5, TP, -.5, D, white); bar(b, f, -PH - .95, PH + .95, TP, TP + .16, -.6, D + .25, pale);
bar(b, f, -4.75, 4.75, TP - 1.34, TP - 1.24, D, D + .22, 0xffe6bd, GLOW);
{ const c = -2.5, y = T2 + .85; signText(b, f, '목포역', c, y + .55, 2.1, { d: -1, hex: 0x2f5f94, bucket: 0, gap: 1.1 }); // sign on a steel rack along the roof edge
  for (let k = 0; k <= 4; k++) { const u = c - 5.1 + k * 2.55; addStrut(b, f(u, T2, -1.3), f(u, y + 2.75, -1.3), .05, frame); addStrut(b, f(u, T2, -2.9), f(u, y + 2.2, -1.3), .04, frame); } for (const v of [y + .4, y + 1.6, y + 2.75]) addStrut(b, f(c - 5.2, v, -1.25), f(c + 5.2, v, -1.25), .05, frame); }
curtainWall(b, f, -PH + .75, PH - .75, G + 4.4, TP - 1.5, { cols: 6, rows: 4, glass, frame, lit: .35, d: .2, bar: .07, depth: .14 });
bar(b, f, -PH + .7, PH - .7, G + 3.3, G + 4.4, .1, .55, white);
curtainWall(b, f, -PH + .75, PH - .75, G + .12, G + 3.3, { cols: 8, rows: 1, glass, frame, lit: .8, d: .1, bar: .06, depth: .12 });
for (const c of [-3.1, 0, 3.1]) { bar(b, f, c - 1.3, c + 1.3, G + .06, G + 2.95, .24, .46, frame); for (const s of BOTH) panel(b, f, c + (s < 0 ? -1.18 : .04), c + (s < 0 ? -.04 : 1.18), G + .14, G + 2.6, .47, 0x91a4a8, GLOW); bar(b, f, c - 1.18, c + 1.18, G + 1.05, G + 1.13, .47, .52, 0xa9acaa); }
{ // Clock on the portal glazing.
  const cy = G + 7.55, R = .95, pt = (r, a, d) => f(Math.sin(a) * r, cy + Math.cos(a) * r, d);
  for (let i = 0; i < 24; i++) { const p = i / 24 * 6.2832, q = (i + 1) / 24 * 6.2832; addTri(b, f(0, cy, .62), pt(R, q, .62), pt(R, p, .62), 0xe2ddcc, GLOW); addQuad(b, pt(R, p, .66), pt(R, q, .66), pt(R * 1.12, q, .66), pt(R * 1.12, p, .66), 0x3d464b); addQuad(b, pt(R * 1.12, p, .66), pt(R * 1.12, q, .66), pt(R * 1.12, q, .2), pt(R * 1.12, p, .2), 0x3d464b); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, w = i % 3 ? .025 : .05; addQuad(b, pt(R * .78, a + w, .635), pt(R * .78, a - w, .635), pt(R * .93, a - w * .8, .635), pt(R * .93, a + w * .8, .635), 0x2c3236); }
  for (const [a, l, w] of [[5.24, .5, .07], [.98, .74, .05]]) { const n = [Math.cos(a) * w, -Math.sin(a) * w], e = [Math.sin(a) * l, Math.cos(a) * l]; addQuad(b, f(-n[0], cy - n[1], .65), f(n[0], cy + n[1], .65), f(e[0] + n[0] * .5, cy + e[1] + n[1] * .5, .65), f(e[0] - n[0] * .5, cy + e[1] - n[1] * .5, .65), 0x2c3236); addQuad(b, f(e[0] - n[0] * .5, cy + e[1] - n[1] * .5, .65), f(e[0] + n[0] * .5, cy + e[1] + n[1] * .5, .65), f(n[0], cy + n[1], .65), f(-n[0], cy - n[1], .65), 0x2c3236); }
}
// Drop-off canopy along the whole front.
const cz = ZF + 3.4;
for (let i = 0; i < 12; i++) { const a = X0 + i * (X1 - X0) / 12, c = a + (X1 - X0) / 12; const y = G + 3.62;
  addQuad(b, [a, y + .32, cz], [c, y + .32, cz], [c, y + .1, ZF + .5], [a, y + .1, ZF + .5], i % 2 ? 0xb4b9b8 : 0xbdc1bf);
  addQuad(b, [a, y, ZF + .5], [c, y, ZF + .5], [c, y + .2, cz], [a, y + .2, cz], 0xa8aba7);
  if (i % 2) addBox(b, (a + c) / 2 - .5, (a + c) / 2 + .5, y + .02, y + .07, ZF + 2.4, ZF + 2.56, 0xffe9c6, GLOW, { bottom: true, top: false });
  addBox(b, a - .05, a + .05, y - .06, y + .26, ZF + .5, cz, white, 0, { bottom: true }); }
addBox(b, X0 - .15, X1 + .15, G + 3.66, G + 4.02, cz - .06, cz + .12, white, 0, { bottom: true });
panel(b, wallFrame('front', cz + .12, CX), -U - .15, U + .15, G + 3.72, G + 3.8, .01, blue);
for (let i = 0; i <= 8; i++) { const x = X0 + 1 + i * (X1 - X0 - 2) / 8; addPolyFrustum(b, { cx: x, cz: cz - .8, y0: 0, y1: G + 3.75, r0: .13, r1: .13, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: cz - .8, y0: G, y1: G + .35, r0: .2, r1: .2, sides: 8, hex: base }); }

// South wing: two low storeys with shopfronts to the plaza.
const WT = G + 6.3, WX = 54.3;
{ const [l, g] = run(X1, 19.1, WX, 19.1), n = 6, w = l / n;
  panel(b, g, 0, l, 0, WT, 0, tileC); bar(b, g, 0, l, 0, G + .3, 0, .08, base);
  for (let k = 0; k < n; k++) { const a = k * w + .3, c = (k + 1) * w - .3;
    curtainWall(b, g, a, c, G + .3, G + 2.75, { cols: 2, rows: 1, glass, frame, lit: .55, d: .03, bar: .06, depth: .08 });
    bar(b, g, a - .1, c + .1, G + 2.8, G + 3.4, .02, .16, [0x5c6d74, 0x7a6a56, 0x66735f][k % 3]);
    for (let m = 0; m < 5; m++) { const t = m / 5, v = (m + 1) / 5; addQuad(b, g(a, G + 2.8 - .35 * t, .16 + t * 1.1), g(a, G + 2.8 - .35 * v, .16 + v * 1.1), g(c, G + 2.8 - .35 * v, .16 + v * 1.1), g(c, G + 2.8 - .35 * t, .16 + t * 1.1), 0x8a9499); }
    curtainWall(b, g, a + .15, c - .15, G + 3.95, G + 5.3, { cols: 2, rows: 1, glass, frame, lit: .25, d: .02, bar: .05, depth: .07 });
    bar(b, g, k * w - .2, k * w + .2, G + .3, WT - .5, 0, .22, tileD); }
  bar(b, g, -.05, l + .3, WT - .5, WT + .3, -.3, .36, white); }
oldWall(WX, 19.1, WX, 7.2, WT, { floors: 2 }); oldWall(WX, 7.3, X1, 7.3, WT, { floors: 2, doors: [1] });
addQuad(b, [X1, WT, 19.1], [WX, WT, 19.1], [WX, WT, 7.2], [X1, WT, 7.2], green2);

// Straight glazed wall of the newer white parts: ribbon between white bands.
const F = G + 6.4, BR = G + 10, PL = G + 1.7;                      // bridge floor, bridge roof, platform level
function whiteWall(x0, z0, x1, z1, low, floor, top, { shop = false, lit = .3 } = {}) {
  const [l, f] = run(x0, z0, x1, z1), n = Math.max(1, Math.round(l / 4.2)), w = l / n;
  bar(b, f, 0, l, low, floor + .95, -.1, 0, white); bar(b, f, 0, l, top - .75, top, -.1, .06, white); panel(b, f, 0, l, floor - .35, floor - .22, .012, blue);
  for (let k = 0; k < n; k++) { const on = b.rng() < lit, p = [f(k * w, floor + .95, -.05), f((k + 1) * w, floor + .95, -.05), f((k + 1) * w, top - .75, -.05), f(k * w, top - .75, -.05)]; addQuad(b, ...p, on ? 0x93a19d : jitter(b, glass, .16), on ? GLOW : 0); addQuad(b, ...p.reverse(), 0x5f7078); bar(b, f, k * w - .08, k * w + .08, floor + .95, top - .75, -.06, .06, white); bar(b, f, k * w + w / 2 - .03, k * w + w / 2 + .03, floor + .95, top - .75, -.05, .03, frame);
    if (shop) { bar(b, f, k * w + .3, (k + 1) * w - .3, G + .5, G + 3.5, 0, .05, frame); for (const s of [0, 1]) panel(b, f, k * w + .38 + s * (w - .72) / 2, k * w + .34 + (s + 1) * (w - .72) / 2, G + .6, G + 3.4, .06, jitter(b, glass, .2), b.rng() < .3 ? GLOW : 0); } }
}
// White panel roof with its grid of joints.
const gridRoof = (x0, x1, z0, z1, y) => { addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0xc3c5c3); const L = (a, c, d, e) => addQuad(b, [a, y + .015, e], [c, y + .015, e], [c, y + .015, d], [a, y + .015, d], 0x989c9c);
  for (let x = x0 + 2.1; x < x1 - .5; x += 2.8) L(x - .05, x + .05, z0, z1); for (let z = z0 + 2.1; z < z1 - .5; z += 2.8) L(x0, x1, z - .05, z + .05); };
// Passage hall behind the main block: pale blue metal roof, shed-like.
const HT = G + 7.8, HY = z => HT + (z + 12.3) * .035;
whiteWall(3.1, 7.3, 3.1, -12.3, 0, G + 4.1, HT, { shop: true }); whiteWall(3.1, -12.3, -9.4, -12.3, 0, G + 4.1, HT, { shop: true }); whiteWall(-9.4, -12.3, -9.4, -7.6, 0, G + 4.1, HT, { shop: true }); whiteWall(-14.6, 1.6, -14.6, 9.3, 0, G + 4.1, HT, { shop: true });
for (const [x0, x1, z0, z1] of [[-9.6, 3.3, -12.6, 1.6], [-14.8, 3.3, 1.6, 7.2]]) for (let k = 0, n = Math.round((x1 - x0) / 2.4), w = (x1 - x0) / n; k < n; k++) { const a = x0 + k * w, c = a + w; addQuad(b, [a, HY(z1) + .1, z1], [c, HY(z1) + .1, z1], [c, HY(z0) + .1, z0], [a, HY(z0) + .1, z0], jitter(b, x0 > -10 && k > n - 3 && z1 < 2 ? 0x93b4c4 : lav, .04)); addStrut(b, [a, HY(z0) + .14, z0], [a, HY(z1) + .14, z1], .035, 0x767c98); }
bar(b, run(3.3, -12.6, -9.6, -12.6)[1], 0, 12.9, HT - .5, HT + .12, 0, .08, white); { const [l, f] = run(3.3, 7.2, 3.3, -12.6); addQuad(b, f(0, HT - .5, .05), f(l, HT - .5, .05), f(l, HT + .12, .05), f(0, HY(7.2) + .12, .05), white); }
// White concourse: an arm beside the first platform, then the bridge over the tracks.
const AX0 = -36.8, AX1 = -9.4, BX1 = -29, BZ = -59.8;
whiteWall(AX0, 1.6, AX1, 1.6, 0, F, BR, { shop: true }); whiteWall(AX1, -7.6, BX1, -7.6, 0, F, BR, { shop: true }); whiteWall(AX0, -7.6, AX0, 1.6, 0, F, BR, { shop: true }); whiteWall(AX1, 1.6, AX1, -7.6, HT, F, BR);
whiteWall(BX1, -7.6, BX1, BZ, F - .8, F, BR); whiteWall(AX0, BZ, AX0, -7.6, F - .8, F, BR); whiteWall(BX1, BZ, AX0, BZ, F - .8, F, BR);
gridRoof(AX0 - .3, AX1 + .3, -7.9, 1.9, BR + .02); gridRoof(AX0 - .3, BX1 + .3, BZ - .3, -7.9, BR + .02);
addQuad(b, [AX0, F - .8, BZ], [BX1, F - .8, BZ], [BX1, F - .8, -7.6], [AX0, F - .8, -7.6], 0x7f8482);
for (let z = -14; z > BZ; z -= 11) addBox(b, AX0, BX1, F - 1.05, F - .8, z - .18, z + .18, pale, 0, { bottom: true, top: false });
const PZ = [-23.5, -40.4, -56.5];
for (const z of [-11.5, ...PZ]) for (const x of [AX0 + 1, BX1 - 1]) addBox(b, x - .38, x + .38, 0, F - .8, z - .38, z + .38, 0xa3a59f);
// Covered stairs to each platform on the north side, lift towers on the south side.
for (const z of PZ) { const w = 3.1, x0 = AX0 - .1, n = 5, run_ = 19.6, at = t => x0 - run_ * t, roof = k => BR - .3 - k * .92;
  for (let k = 0; k < n; k++) { const a = at(k / n), e = at((k + 1) / n), y = roof(k), fl = t => mix(F, PL, t), y0 = fl(k / n), y1 = fl((k + 1) / n);
    addBox(b, e - .1, a + .05, y - .3, y, z - w - .2, z + w + .2, white, 0, { bottom: true }); for (const x of [mix(a, e, .5)]) addQuad(b, [x - .05, y + .012, z + w], [x + .05, y + .012, z + w], [x + .05, y + .012, z - w], [x - .05, y + .012, z - w], 0x989c9c);
    for (const s of BOTH) { const q = (x, v) => [x, v, z + s * w], put = (p, h, g = 0) => { addQuad(b, ...p, h, g); addQuad(b, ...[...p].reverse(), h, g); }; put([q(e, y1 - .25), q(a, y0 - .25), q(a, y0 + 1), q(e, y1 + 1)], white); put([q(e, y1 + 1), q(a, y0 + 1), q(a, y - .3), q(e, y - .3)], jitter(b, glass, .15)); if (k === n - 1 || k === 2) addBox(b, e - .09, e + .09, 0, y - .3, z + s * w - .09, z + s * w + .09, white, 0); }
    addQuad(b, [e, y1, z - w], [e, y1, z + w], [a, y0, z + w], [a, y0, z - w], 0x86857f); addQuad(b, [e, y1 - .25, z + w], [e, y1 - .25, z - w], [a, y0 - .25, z - w], [a, y0 - .25, z + w], 0x8f928f); }
  addBox(b, BX1, BX1 + 3.2, 0, BR - .5, z - 2.5, z + 2.5, white, 0); addQuad(b, [BX1 + .1, BR - .485, z + 2.4], [BX1 + 3.1, BR - .485, z + 2.4], [BX1 + 3.1, BR - .485, z - 2.4], [BX1 + .1, BR - .485, z - 2.4], 0xc3c5c3);
  panel(b, wallFrame('right', BX1 + 3.2, 0, z), -1.5, 1.5, PL, BR - 1.6, .02, 0x54707c); }
// Blue canopies on single posts along the real platforms.
const canopy = (x0, x1, z, w) => { const n = Math.max(1, Math.round((x1 - x0) / 10.5)), d = (x1 - x0) / n, y = PL + 3.7;
  for (let k = 0; k < n; k++) { const a = x0 + k * d + .12, e = x0 + (k + 1) * d - .12, c = jitter(b, sky, .05), m = (a + e) / 2;
    for (const s of BOTH) { const o = [a, y, z + s * w], p = [e, y, z + s * w], q = [e, y + .42, z], r = [a, y + .42, z], v = s > 0 ? [o, p, q, r] : [p, o, r, q]; addQuad(b, ...v, c); if (k) { addStrut(b, [m, y - 1, z], [m, y - .1, z + s * w * .8], .07, pale); continue; } const X = t => [t[0] === a ? x0 : x1, t[1] - .16, t[2]]; addQuad(b, ...v.map(X).reverse(), 0xa7aeb0); const g = [[x0, y - .16, z + s * w], [x1, y - .16, z + s * w], [x1, y, z + s * w], [x0, y, z + s * w]]; addQuad(b, ...(s > 0 ? g : [g[1], g[0], g[3], g[2]]), 0xb9bfc0); addStrut(b, [m, y - 1, z], [m, y - .1, z + s * w * .8], .07, pale); }
    addBox(b, m - .15, m + .15, 0, y + .2, z - .15, z + .15, pale, 0); if (!k) addBox(b, x0 + 1, x1 - 1, y - .12, y - .06, z + 1.1, z + 1.24, 0xffe9c6, GLOW, { bottom: true, top: false }); } };
canopy(-28.6, -9.8, -12, 3); canopy(-129, -45, -12, 3.1); canopy(-129, -57, PZ[0], 3.9); canopy(-25.4, -3.2, PZ[0], 3.9); canopy(-129, -57, PZ[1], 3.9); canopy(-25.4, 57.8, PZ[1], 3.9); canopy(-129, -57, PZ[2], 3.7); canopy(-25.4, -2.4, PZ[2], 3.7);

// Roof plant and stair heads on the green roofs.
for (const [x, z, w, d, h, y] of [[4, 11.4, 4.6, 1, 1.5, T2], [25.6, 26.4, 1.1, .8, 1, T2], [-37, 18, 1.1, .8, 1, NT], [36, 13.8, 1, .9, 1.1, WT], [40, 15.4, 1, .9, 1.1, WT]]) { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x9aa09f); for (let v = y + .3; v < y + h - .2; v += .5) addBox(b, x - w - .03, x + w + .03, v, v + .12, z - d - .03, z + d + .03, 0x7e8585); }
// Plaza strip: slabs, tactile line, bollards, planters, benches, lamps.
addBox(b, X0 - .6, X1 + .6, 0, G + .06, ZF + .2, ZF + 11, 0x7f7b73);
paving(b, X0 - .5, X1 + .5, ZF + .26, ZF + 10.9, G + .08, { size: 1.55, hex: 0x99958b, bed: false });
addBox(b, X0, X1, G + .07, G + .1, ZF + 5.3, ZF + 5.7, 0xa9883e);
addBox(b, X1 + .3, WX + .3, 0, G + .05, 19.1, 23.5, 0x8b877e);
for (let i = 0; i < 9; i++) { const x = X0 + .8 + i * 5.4; addPolyFrustum(b, { cx: x, cz: ZF + 10.5, y0: G, y1: G + .8, r0: .09, r1: .08, sides: 8, hex: 0x7d8385 }); }
let seed = 11;
for (const x of [-11, 25.7]) {
  addBox(b, x - 2, x + 2, G, G + .55, ZF + 7.2, ZF + 8.8, 0x8c877c); addBox(b, x - 1.85, x + 1.85, G + .55, G + .6, ZF + 7.35, ZF + 8.65, 0x4b4233);
  for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.35 + k * .9, y: G + .85, z: ZF + 8 + (k % 2 ? .2 : -.2), rx: .62, ry: .42, rz: .52, midHex: k % 2 ? 0x4c613f : 0x5a6e44, jit: .3, seed: seed += 7 });
  for (let k = 0; k < 3; k++) addBox(b, x - 1.6, x + 1.6, G + .42, G + .47, ZF + 9.05 + k * .17, ZF + 9.19 + k * .17, 0x7e5f43, 0, { bottom: true });
  for (const s of BOTH) addBox(b, x + s * 1.35 - .05, x + s * 1.35 + .05, G, G + .42, ZF + 9.08, ZF + 9.5, 0x50585c);
}
for (const x of [X0 + 1, CX - 9, CX + 9, X1 - 1]) { addPolyFrustum(b, { cx: x, cz: ZF + 9.9, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 8, hex: frame }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, ZF + 9.75, ZF + 10.05, frame, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, ZF + 9.8, ZF + 10, 0xffe9c6, GLOW, { bottom: true }); }
handrail(b, [[X1 + .8, G + .05, 23.3], [WX, G + .05, 23.3]], { h: .95, step: 2, rails: 2 });
await finishModel(b, id, { quantum: .004, fine: .5 });
