// Mokpo Station, the southern end of the Honam Line. The outline is the
// building record in public/korea/m_-4_19.bin at 34.7911 N, 126.3868 E: a
// 45 m front to the plaza, a south wing and a covered passage to the tracks.
// The Encyclopedia of Korean Culture gives two storeys, finished in 1979 and
// extended in 2004; the extension was added on the plaza side. Facade
// materials, storey heights and bay widths are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1913, [.62, .5, .33]), id = 'station-city-mokpo', G = 1.5;
const tileC = 0xb8ae9b, tileD = 0x968c7b, white = 0xc8cac6, pale = 0xaeb2b0, frame = 0x566068, glass = 0x546c77, base = 0x7d7a74, blue = 0x35556f;
const X0 = -15.1, X1 = 29.8, ZF = 31.5, ZO = 25.4, ZB = 1.6, CX = (X0 + X1) / 2;   // front hall and the 1979 block behind it
const T1 = G + 8.7, T2 = G + 10.6;

// Straight run of wall: p to q with the outside on the right-hand normal.
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
// Tiled office wall of 1979: piers, ribbon windows, spandrels, roof coping.
function oldWall(x0, z0, x1, z1, top, { floors = 2, first = G + .9, bay = 4.1, lit = .22, doors = [], from = 0 } = {}) {
  const [l, f] = run(x0, z0, x1, z1), n = Math.max(1, Math.round(l / bay)), w = l / n, fh = (top - G - .9) / floors;
  panel(b, f, 0, l, from, top, 0, tileC);
  if (!from) bar(b, f, 0, l, 0, G + .55, 0, .06, base);
  for (let y = Math.max(from, G + .55) + .6; y < top - .7; y += .6) panel(b, f, 0, l, y, y + .02, .006, tileD);   // tile courses
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < floors; j++) {
      const y = first + j * fh; if (y < from) continue;
      const a = k * w + .55, c = (k + 1) * w - .55;
      if (doors.includes(k) && !j) { panel(b, f, a, c, G, G + 2.7, .03, 0x5f6a70); for (const u of [a, (a + c) / 2 - .03, c - .08]) bar(b, f, u, u + .08, G, G + 2.7, .03, .1, frame); bar(b, f, a - .3, c + .3, G + 2.9, G + 3.05, 0, 1.1, pale); continue; }
      panel(b, f, a, c, y, y + 1.7, -.0 + .012, 0x3a4348);
      for (let m = 0; m < 3; m++) { const on = b.rng() < lit, g = (c - a) / 3; panel(b, f, a + m * g + .05, a + (m + 1) * g - .05, y + .06, y + 1.64, .02, jitter(b, glass, .2), on ? GLOW : 0); }
      bar(b, f, a - .06, c + .06, y - .12, y, 0, .14, white); bar(b, f, a - .06, c + .06, y + 1.7, y + 1.78, 0, .1, tileD);
      bar(b, f, a, c, y + 1.14, y + 1.19, .02, .06, frame);
    }
    bar(b, f, k * w - .22, k * w + .22, Math.max(from, G + .55), top - .55, 0, .2, tileD);
  }
  bar(b, f, l - .22, l + .02, Math.max(from, G + .55), top - .55, 0, .2, tileD);
  bar(b, f, -.05, l + .05, top - .55, top + .35, -.3, .32, white); bar(b, f, -.05, l + .05, top + .35, top + .45, -.32, .38, pale);
}
// The 1979 block, seen above and behind the glazed front.
oldWall(X0, ZB, X0, ZO, T2);                       // north side
oldWall(X1, ZO, X1, 19.1, T2, { floors: 2 });      // south side, outside the wing
oldWall(X1, 19.1, X1, ZB + 5.7, T2, { floors: 2, from: G + 6.3, first: G + .9 });
oldWall(X1, 7.3, 3.1, 7.3, T2, { doors: [3] });
oldWall(3.1, 7.3, 3.1, -12.3, T1 - 2.2, { floors: 2, bay: 3.9 });
oldWall(3.3, -12.3, -29.2, -12.3, T1 - 2.2, { floors: 2, doors: [2, 6] });
oldWall(-36.6, ZB, X0, ZB, T1 - 2.2, { floors: 2, bay: 4.3 });
oldWall(-36.4, -12.3, -36.6, ZB, T1 - 2.2, { floors: 2 });
oldWall(X0, ZB, 3.1, ZB, T2, { from: T1 - 2.2, floors: 2, first: G + .9 });
addQuad(b, [X0, T2, ZO], [X1, T2, ZO], [X1, T2, 7.3], [X0, T2, 7.3], 0x807f7a);
addQuad(b, [X0, T2, 7.3], [3.1, T2, 7.3], [3.1, T2, ZB], [X0, T2, ZB], 0x807f7a);
addQuad(b, [-36.5, T1 - 2.2, ZB], [3.1, T1 - 2.2, ZB], [3.1, T1 - 2.2, -12.3], [-36.5, T1 - 2.2, -12.3], 0x85847e);
addQuad(b, [X0, T2 + .45, ZO + .02], [X0, T1, ZO + .02], [X1, T1, ZO + .02], [X1, T2 + .45, ZO + .02], shade(tileC, .8));
{ const [l, f] = run(X0, ZO, X1, ZO); panel(b, f, 0, l, T1, T2, .03, tileC); bar(b, f, -.3, l + .3, T2 - .5, T2 + .45, 0, .38, white);
  for (let k = 0; k < 22; k++) panel(b, f, 1 + k * 2, 2.5 + k * 2, T1 + .5, T2 - .75, .05, jitter(b, glass, .15), k % 5 === 1 ? GLOW : 0); }

// Front hall of 2004: full-height glazing between slim white fins.
const f = wallFrame('front', ZF, CX), U = (X1 - X0) / 2, PH = 6.7;   // the portal takes the middle 13.4 m
bar(b, f, -U, U, 0, G + .12, -.1, .25, base);
for (const s of BOTH) {
  const a = s < 0 ? -U + .3 : PH + .3, c = s < 0 ? -PH - .3 : U - .3, n = 5, w = (c - a) / n;
  curtainWall(b, f, a, c, G + .5, G + 3.5, { cols: 15, rows: 1, glass, frame, lit: .6, d: 0, bar: .05, depth: .08 });
  curtainWall(b, f, a, c, G + 4.2, T1 - .9, { cols: 15, rows: 3, glass, frame, lit: .22, d: 0, bar: .05, depth: .08 });
  panel(b, f, a, c, G + .1, G + .5, .02, 0x8b8880); bar(b, f, a - .3, c + .3, G + 3.5, G + 4.2, 0, .2, white);
  for (let k = 0; k <= n; k++) bar(b, f, a + k * w - .14, a + k * w + .14, G + .12, T1 - .9, 0, .5, white);
  // Doors to the shops at either end of the hall.
  const d = s < 0 ? a + w * 1.5 : c - w * 1.5;
  bar(b, f, d - 1.1, d + 1.1, G + .1, G + 2.75, .02, .14, frame); for (const k of BOTH) panel(b, f, d + (k < 0 ? -1 : .04), d + (k < 0 ? -.04 : 1), G + .14, G + 2.5, .15, 0x86999f, GLOW);
}
for (const [p, q, e] of [[-U, -PH, -1], [PH, U, 1]]) { const u0 = p - (e < 0 ? .5 : 0), u1 = q + (e > 0 ? .5 : 0);
  bar(b, f, u0, u1, T1 - .9, T1 - .1, -.5, .9, white); bar(b, f, u0 - (e < 0 ? .1 : 0), u1 + (e > 0 ? .1 : 0), T1 - .1, T1 + .06, -.6, 1.05, pale); panel(b, f, u0, u1, T1 - .62, T1 - .5, .91, blue); }
for (const u of Array.from({ length: 21 }, (_, i) => -20.6 + i * 2.06)) if (Math.abs(u) > PH) panel(b, f, u - .01, u + .01, T1 - .88, T1 - .12, .906, 0x8d918f);
addQuad(b, [X0 - .5, T1 + .05, ZF + .9], [X1 + .5, T1 + .05, ZF + .9], [X1 + .5, T1 + .05, ZO], [X0 - .5, T1 + .05, ZO], 0x8d8e8a);
for (const [side, dist] of [['left', -X0], ['right', X1]]) {
  const g = wallFrame(side, dist, 0, (ZF + ZO) / 2), V = (ZF - ZO) / 2;
  curtainWall(b, g, -V + .2, V - .2, G + .5, T1 - .9, { cols: 4, rows: 4, glass, frame, lit: .3, bar: .05, depth: .08 });
  bar(b, g, -V, V, 0, G + .5, -.02, .1, base); bar(b, g, -V, V, T1 - .9, T1 - .1, -.3, .5, white);
  for (const u of [-V + .12, V - .12]) bar(b, g, u - .14, u + .14, G + .5, T1 - .9, 0, .22, white);
}
// Entrance portal: a taller framed bay with a clock and a name panel.
const TP = G + 11.95, D = 1.9;
for (const s of BOTH) { const p = s * PH; bar(b, f, p - .75, p + .75, 0, TP - 1.5, -4, D, white); bar(b, f, p - .78, p + .78, 0, G + .9, 0, D + .04, base);
  for (let y = G + 2.1; y < TP - 1.6; y += 1.2) panel(b, f, p - .75, p + .75, y, y + .025, D + .01, 0x8d918f); }
bar(b, f, -PH - .75, PH + .75, TP - 1.5, TP, -4, D, white); bar(b, f, -PH - .95, PH + .95, TP, TP + .28, -4.2, D + .25, pale);
addQuad(b, f(PH + .75, TP - 1.5, -4), f(-PH - .75, TP - 1.5, -4), f(-PH - .75, TP, -4), f(PH + .75, TP, -4), white);
addQuad(b, f(-PH - .95, TP + .28, -4.2), f(PH + .95, TP + .28, -4.2), f(PH + .95, T1, -4.2), f(-PH - .95, T1, -4.2), shade(white, .8));
bar(b, f, -4.7, 4.7, TP - 1.22, TP - .3, D, D + .16, blue); signText(b, f, '목포역', 0, TP - 1.1, .7, { d: D + .19, bucket: GLOW, gap: .5 }); bar(b, f, -4.75, 4.75, TP - 1.34, TP - 1.24, D, D + .22, 0xffe6bd, GLOW);
curtainWall(b, f, -PH + .75, PH - .75, G + 4.4, TP - 1.5, { cols: 8, rows: 4, glass, frame, lit: .35, d: .2, bar: .07, depth: .14 });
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
const cz = ZF + 4.6;
for (let i = 0; i < 20; i++) { const a = X0 + i * (X1 - X0) / 20, c = a + (X1 - X0) / 20; const y = G + 3.62;
  addQuad(b, [a, y + .32, cz], [c, y + .32, cz], [c, y + .1, ZF + .5], [a, y + .1, ZF + .5], i % 2 ? 0x8fa3aa : 0x99acb2);
  addQuad(b, [a, y, ZF + .5], [c, y, ZF + .5], [c, y + .2, cz], [a, y + .2, cz], 0xa8aba7);
  if (i % 2) addBox(b, (a + c) / 2 - .5, (a + c) / 2 + .5, y + .02, y + .07, ZF + 2.4, ZF + 2.56, 0xffe9c6, GLOW, { bottom: true, top: false });
  addBox(b, a - .05, a + .05, y - .06, y + .26, ZF + .5, cz, white, 0, { bottom: true }); }
addBox(b, X0 - .15, X1 + .15, G + 3.66, G + 4.02, cz - .06, cz + .12, white, 0, { bottom: true });
panel(b, wallFrame('front', cz + .12, CX), -U - .15, U + .15, G + 3.72, G + 3.8, .01, blue);
for (let i = 0; i <= 8; i++) { const x = X0 + 1 + i * (X1 - X0 - 2) / 8; addPolyFrustum(b, { cx: x, cz: cz - .8, y0: 0, y1: G + 3.75, r0: .13, r1: .13, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: cz - .8, y0: G, y1: G + .35, r0: .2, r1: .2, sides: 10, hex: base }); for (const s of BOTH) addStrut(b, [x, G + 2.9, cz - .8], [x + s * 1, G + 3.75, cz - .8], .05, pale); }

// South wing: two low storeys with shopfronts to the plaza.
const WT = G + 6.3, WX = 54.3;
{ const [l, g] = run(X1, 19.1, WX, 19.1), n = 6, w = l / n;
  panel(b, g, 0, l, 0, WT, 0, tileC); bar(b, g, 0, l, 0, G + .3, 0, .08, base);
  for (let k = 0; k < n; k++) { const a = k * w + .3, c = (k + 1) * w - .3;
    curtainWall(b, g, a, c, G + .3, G + 2.75, { cols: 3, rows: 1, glass, frame, lit: .55, d: .03, bar: .06, depth: .08 });
    bar(b, g, a - .1, c + .1, G + 2.8, G + 3.4, .02, .16, [0x5c6d74, 0x7a6a56, 0x66735f][k % 3]);
    for (let m = 0; m < 5; m++) { const t = m / 5, v = (m + 1) / 5; addQuad(b, g(a, G + 2.8 - .35 * t, .16 + t * 1.1), g(a, G + 2.8 - .35 * v, .16 + v * 1.1), g(c, G + 2.8 - .35 * v, .16 + v * 1.1), g(c, G + 2.8 - .35 * t, .16 + t * 1.1), 0x8a9499); }
    curtainWall(b, g, a + .15, c - .15, G + 3.95, G + 5.3, { cols: 3, rows: 1, glass, frame, lit: .25, d: .02, bar: .05, depth: .07 });
    bar(b, g, k * w - .2, k * w + .2, G + .3, WT - .5, 0, .22, tileD); }
  bar(b, g, -.05, l + .3, WT - .5, WT + .3, -.3, .36, white); }
oldWall(WX, 19.1, WX, 7.2, WT, { floors: 2 }); oldWall(WX, 7.3, X1, 7.3, WT, { floors: 2, doors: [1] });
addQuad(b, [X1, WT, 19.1], [WX, WT, 19.1], [WX, WT, 7.2], [X1, WT, 7.2], 0x85847e);

// Covered passage from the station to the platforms: steel frame, metal roof.
for (let k = 0; k < 11; k++) { const z = -12.4 - k * 4.32, e = z - 4.32;
  for (const s of BOTH) { const x = -32.7 + s * 3.45;
    addBox(b, x - .12, x + .12, 0, G + 3.7, z - .12, z + .12, pale);
    addBox(b, x - .05, x + .05, 0, G + .85, e, z, 0x8e9391);
    const p = [[x, G + .85, z], [x, G + .85, e], [x, G + 2.7, e], [x, G + 2.7, z]]; addQuad(b, ...p, jitter(b, glass, .2)); addQuad(b, ...[...p].reverse(), jitter(b, glass, .2));
    addBox(b, x - .05, x + .05, G + 2.7, G + 3.7, e, z, 0x9aa09e);
    addBox(b, x - .07, x + .07, G + 2.66, G + 2.74, e, z, frame, 0, { bottom: true });
    const q = [[x + s * .55, G + 3.62, z], [x + s * .55, G + 3.62, e], [-32.7, G + 4.7, e], [-32.7, G + 4.7, z]]; if (s < 0) q.reverse();
    addQuad(b, ...q, k % 2 ? 0x7b878b : 0x838f93); addQuad(b, ...q.map(v => [v[0], v[1] - .1, v[2]]).reverse(), 0x9da19f);
    for (let m = 1; m < 4; m++) { const zz = z - m * 1.08; addStrut(b, [x + s * .55, G + 3.65, zz], [-32.7, G + 4.73, zz], .03, 0x707b7f); } }
  addBox(b, -33.2, -32.2, G + 3.35, G + 3.42, (z + e) / 2 - .1, (z + e) / 2 + .1, 0xffe9c6, GLOW, { bottom: true }); }
for (const [z, s] of [[-12.35, 1], [-59.9, -1]]) if (s < 0) { const zz = -12.4 - 11 * 4.32; addTri(b, [-28.7, G + 3.62, zz], [-36.7, G + 3.62, zz], [-32.7, G + 4.7, zz], 0x9aa09e); }

// Roof plant, stair heads, lightning rod.
for (const [x, z, w, d, h, y] of [[-8, 12, 2.6, 2, 2, T2], [18, 13, 3.4, 2.4, 2.1, T2], [6, 19, 1.4, 1.4, 1.5, T2], [10, 19, 1.4, 1.4, 1.5, T2], [-20, -6, 2, 1.4, 1.5, T1 - 2.2], [-8, -5, 2.4, 1.6, 1.6, T1 - 2.2], [42, 12.5, 1.6, 1.2, 1.3, WT], [47, 12.5, 1.6, 1.2, 1.3, WT]]) {
  addBox(b, x - w, x + w, y, Math.min(y + h, G + 12.2), z - d, z + d, w > 2.5 ? tileC : 0x959b9b);
  if (w <= 2.5) for (let v = y + .3; v < y + h - .2; v += .25) addBox(b, x - w - .03, x + w + .03, v, v + .1, z - d - .03, z + d + .03, 0x7e8585);
}
// Plaza strip: slabs, tactile line, bollards, planters, benches, lamps.
addBox(b, X0 - .6, X1 + .6, 0, G + .06, ZF + .2, ZF + 11, 0x7f7b73);
paving(b, X0 - .5, X1 + .5, ZF + .26, ZF + 10.9, G + .08, { size: 1.55, hex: 0x99958b, bed: false });
addBox(b, X0, X1, G + .07, G + .1, ZF + 5.3, ZF + 5.7, 0xa9883e);
addBox(b, X1 + .3, WX + .3, 0, G + .05, 19.1, 23.5, 0x8b877e);
for (let i = 0; i < 16; i++) { const x = X0 + .8 + i * 2.88; addPolyFrustum(b, { cx: x, cz: ZF + 10.5, y0: G, y1: G + .8, r0: .09, r1: .08, sides: 8, hex: 0x7d8385 }); addPolyFrustum(b, { cx: x, cz: ZF + 10.5, y0: G + .58, y1: G + .66, r0: .1, r1: .1, sides: 8, hex: 0xb5964c }); }
let seed = 11;
for (const x of [-11, -3, 17.7, 25.7]) {
  addBox(b, x - 2, x + 2, G, G + .55, ZF + 7.2, ZF + 8.8, 0x8c877c); addBox(b, x - 1.85, x + 1.85, G + .55, G + .6, ZF + 7.35, ZF + 8.65, 0x4b4233);
  for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.35 + k * .9, y: G + .85, z: ZF + 8 + (k % 2 ? .2 : -.2), rx: .62, ry: .42, rz: .52, midHex: k % 2 ? 0x4c613f : 0x5a6e44, jit: .3, seed: seed += 7 });
  for (let k = 0; k < 3; k++) addBox(b, x - 1.6, x + 1.6, G + .42, G + .47, ZF + 9.05 + k * .17, ZF + 9.19 + k * .17, 0x7e5f43, 0, { bottom: true });
  for (const s of BOTH) addBox(b, x + s * 1.35 - .05, x + s * 1.35 + .05, G, G + .42, ZF + 9.08, ZF + 9.5, 0x50585c);
}
for (const x of [X0 + 1, CX - 9, CX + 9, X1 - 1]) { addPolyFrustum(b, { cx: x, cz: ZF + 9.9, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 8, hex: frame }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, ZF + 9.75, ZF + 10.05, frame, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, ZF + 9.8, ZF + 10, 0xffe9c6, GLOW, { bottom: true }); }
handrail(b, [[X1 + .8, G + .05, 23.3], [WX, G + .05, 23.3]], { h: .95, step: 2, rails: 2 });
await finishModel(b, id, { quantum: .002, fine: 1 });
