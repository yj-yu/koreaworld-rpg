// Jeju coastal passenger terminal in Jeju Port, 111 Imhang-ro. The plan is the
// 3,540 m2, 17.5 m high building record in public/korea/m_-3_28.bin: two wings
// round a recessed entrance on Imhang-ro, a slanted 106 m side to the quay and
// a narrow tail. Visitors describe a large, clean terminal with a transparent
// canopy at the entrance. Roof, cladding, storeys and bays are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const id = 'ferry-jeju-coastal', b = startModel(111, [.62, .5, .33]), G = 1.5;
const white = 0xc4c6c1, pale = 0xa8adab, stone = 0x55555a, basalt = 0x5d5c5e, frame = 0x5a666c, glass = 0x4a6875, blue = 0x2d5f80;
// Straight run of wall: p to q with the outside on the right-hand normal.
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d], u => [x0 + t[0] * u, z0 + t[1] * u]]; };
const cap = (pts, y, hex, down = false) => { const v = pts.map(p => new Vector2(p[0], p[1])); for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [pts[i][0], y, pts[i][1]]);
  const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const slab = (pts, y0, y1, hex) => { pts.forEach((p, i) => { const [l, f] = run(p, pts[(i + 1) % pts.length]); panel(b, f, 0, l, y0, y1, 0, shade(hex, .8)); }); cap(pts, y1, hex); };
const parapet = (p, q, y0, y1, hex, d = .12) => { const [l, f] = run(p, q); bar(b, f, -d, l + d, y0, y1, -.3, d, hex); addQuad(b, f(l + d, y0, -.3), f(-d, y0, -.3), f(-d, y1, -.3), f(l + d, y1, -.3), shade(hex, .85)); bar(b, f, -d - .05, l + d + .05, y1, y1 + .1, -.36, d + .07, shade(hex, .72)); };
// Wall in bays: cladding with joints, a window band on every level, sills and piers.
function facade(p, q, { levels = [], top, bay = 6, lit = .2, wall = white, pier = pale, panes = 4, joint = 1.5, from = 0, fin = .3, skip = [] }) {
  const [l, f, at] = run(p, q), n = Math.max(1, Math.round(l / bay)), w = l / n, H = u => typeof top === 'function' ? top(...at(u)) : top;
  for (let k = 0; k < n; k++) {
    const a = k * w, c = a + w, ha = H(a), hc = H(c), lo = Math.min(ha, hc);
    addQuad(b, f(a, from), f(c, from), f(c, hc), f(a, ha), jitter(b, wall, .03));
    if (joint) for (let y = Math.max(from, G) + joint; y < lo - .3; y += joint) panel(b, f, a, c, y, y + .025, .006, shade(wall, .66));
    if (joint) for (let m = 1; m < panes; m++) panel(b, f, a + m * w / panes - .012, a + m * w / panes + .012, Math.max(from, G), lo, .007, shade(wall, .7));
    levels.forEach(([y0, y1], j) => {
      if (y1 > lo - .3 || y0 < from || skip.includes(k + ':' + j)) return;
      const s = a + .5, e = c - .5, g = (e - s) / panes; panel(b, f, s, e, y0, y1, .012, 0x30393e);
      for (let m = 0; m < panes; m++) { const on = b.rng() < lit * .55; for (const [v, w1] of [[y0 + .06, y1 - .8], [y1 - .74, y1 - .06]]) panel(b, f, s + m * g + .04, s + (m + 1) * g - .04, v, w1, .02, on ? shade(HUE.glassPale, .8 + b.rng() * .3) : jitter(b, glass, .14), on ? GLOW : 0); }
      bar(b, f, s - .1, e + .1, y0 - .13, y0, 0, .16, shade(wall, .8)); panel(b, f, s - .08, e + .08, y1, y1 + .1, .03, shade(wall, .6));
    });
    if (fin && k) bar(b, f, a - .17, a + .17, Math.max(from, G + .3), lo, 0, fin, pier);
  }
  if (from < G) bar(b, f, 0, l, 0, G + .45, 0, .07, stone);
}
// Full-height glazing whose head follows a roof line.
function sail(p, q, { y0, top, cols, rows, lit = .3, d = 0, depth = .2 }) {
  const [l, f, at] = run(p, q), w = l / cols, Y = (u, r) => y0 + (top(...at(u)) - y0) * r;
  for (let i = 0; i < cols; i++) { const a = i * w, c = a + w;
    for (let j = 0; j < rows; j++) { const on = b.rng() < lit * (1.3 - j / rows), r = j / rows, s = (j + 1) / rows;
      addQuad(b, f(a, Y(a, r), d), f(c, Y(c, r), d), f(c, Y(c, s), d), f(a, Y(a, s), d), on ? shade(HUE.glassPale, .62 + b.rng() * .25) : jitter(b, glass, .09), on ? GLOW : 0);
      if (j) addQuad(b, f(a, Y(a, r) - .05, d + .07), f(c, Y(c, r) - .05, d + .07), f(c, Y(c, r) + .05, d + .07), f(a, Y(a, r) + .05, d + .07), frame); }
    if (i) { const t = i % 4 ? .035 : .11; bar(b, f, a - t, a + t, y0, Y(a, 1), d, d + (i % 4 ? .1 : depth + .15), i % 4 ? frame : white); } }
}
// Entrance doors, two glass leaves in a steel frame.
function doors(f, u, y = G + .08, d = .12) {
  bar(b, f, u - 1.3, u + 1.3, y, y + 2.75, d - .12, d + .14, frame); for (const s of BOTH) { panel(b, f, u + (s < 0 ? -1.17 : .03), u + (s < 0 ? -.03 : 1.17), y + .06, y + 2.35, d + .15, 0x8fa3a8, GLOW); bar(b, f, u + s * .2 - .03, u + s * .2 + .03, y + .8, y + 1.5, d + .15, d + .2, 0xb6b9b7); }
  panel(b, f, u - 1.17, u + 1.17, y + 1.12, y + 1.2, d + .156, 0xb9bcba);
}
const post = (x, z, y0, y1, r, hex, sides = 10) => { addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r, sides, hex, capTop: false }); };
const lamp = (x, z) => { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 8, hex: frame }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, z - .15, z + .15, frame, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, z - .1, z + .1, 0xffe9c6, GLOW, { bottom: true }); };
let seed = 11;
const planter = (x, z, w = 2, d = .8, y = G) => { addBox(b, x - w, x + w, y, y + .5, z - d, z + d, basalt); addBox(b, x - w + .14, x + w - .14, y + .5, y + .54, z - d + .14, z + d - .14, 0x4b4233); const n = Math.round(w * 2.6); for (let k = 0; k < n; k++) addBox(b, x - w + .16 + k * (2 * w - .32) / n, x - w + .16 + (k + 1) * (2 * w - .32) / n, y + .5, y + .92 + b.rng() * .12, z - d + .18, z + d - .18, jitter(b, 0x4c5a3e, .16)); for (const s of BOTH) addBlob(b, { x: x + s * (w - .5), y: y + 1.05, z, rx: .46, ry: .42, rz: .46, sub: y > G ? 0 : 1, midHex: 0x5a6644, jit: .3, seed: seed += 7 }); };
const plant = (x, z, y, w = 1.4, d = 1, h = 1.5) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (let v = y + .3; v < y + h - .15; v += .28) addBox(b, x - w - .03, x + w + .03, v, v + .1, z - d - .03, z + d + .03, 0x7e8585, 0, { top: false }); };

const F2 = G + 4.3, W = G + 11.8, T = G + 8.2, lv = [[G + 1, G + 3.3], [F2 + .9, F2 + 3], [F2 + 4.5, F2 + 6.5]];
const LW = [[-23, 28.1], [-19.9, 28.3], [-19.7, 42.1], [-5.7, 41.1], [-5.7, 30.5]], RW = [[16.7, 33.5], [20.4, 42.5], [36.5, 41.7]], Q = [11.2, -26.3], TAIL = [[-.7, -58.1], [-11.8, -55.7], [-16.1, -54.1], [-11.2, -35.8]], NW = [-23.3, -26.3];
// Sweeping metal roof over the hall, thrown forward between the wings.
const xr = z => -.7 + (z + 58.1) * 37.2 / 99.8;
const Y = (x, z) => G + 13.1 + 2.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x + 25) / (xr(z) + 26.5)))) + .55 * Math.max(0, (z + 26) / 66) ** 2;
{ const nx = 22, nz = 9, P = (i, j, up = 0) => { const z = -27.5 + j * 67 / nz, x = -25 + (xr(z) + 26.5) * i / nx; return [x, Y(x, z) + up, z]; };
  for (let i = 0; i < nx; i++) { for (let j = 0; j < nz; j++) { addQuad(b, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), shade(0x87939a, i % 2 ? .93 : 1.05)); if (j > nz - 3 || !j || !i || i === nx - 1) addQuad(b, P(i, j, -.55), P(i + 1, j, -.55), P(i + 1, j + 1, -.55), P(i, j + 1, -.55), 0xb2b4ae); }
    addQuad(b, P(i, nz, -.55), P(i + 1, nz, -.55), P(i + 1, nz, .1), P(i, nz, .1), white); addQuad(b, P(i + 1, 0, -.55), P(i, 0, -.55), P(i, 0, .05), P(i + 1, 0, .05), white); }
  for (let j = 0; j < nz; j++) { addQuad(b, P(0, j, -.55), P(0, j + 1, -.55), P(0, j + 1, .05), P(0, j, .05), white); addQuad(b, P(nx, j + 1, -.55), P(nx, j, -.55), P(nx, j, .05), P(nx, j + 1, .05), white); } }
const under = (x, z) => Y(x, z) - .5;
// Clerestory round the hall, set back from the walls.
for (const [p, q, c] of [[[-5.7, 29.6], [-20.8, 27.4], 8], [[-20.8, 27.4], [-20.8, -25], 0], [[-20.8, -25], [10.2, -25], 14], [[10.2, -25], [30.6, 29.6], 0], [[30.6, 29.6], [16.7, 30], 7]]) {
  const flip = c === 8 || c === 7, [s, e] = flip ? [q, p] : c === 0 && p[0] < 0 ? [q, p] : c === 14 ? [q, p] : [q, p].reverse();
  const l = Math.hypot(e[0] - s[0], e[1] - s[1]); sail(s, e, { y0: W, top: under, cols: Math.round(l / 2.4), rows: 1, lit: .3, depth: .05 }); }

// Walls: porous basalt at street level, pale panels above.
const wall2 = (p, q, o = {}) => { facade(p, q, { top: F2, levels: lv.slice(0, 1), wall: basalt, pier: basalt, joint: .7, fin: 0, bay: 5, ...o, ...(o.ground ?? {}) }); facade(p, q, { from: F2, top: W, levels: lv.slice(1), bay: 5, fin: .28, ...o });
  const [l, f] = run(p, q); bar(b, f, -.05, l + .05, F2 - .15, F2 + .2, 0, .34, pale); parapet(p, q, W - .3, W + .7, white); };
wall2(LW[0], LW[1], { bay: 4, panes: 2 }); wall2(LW[1], LW[2], { bay: 4.6 }); wall2(LW[2], LW[3], { bay: 4.7, lit: .4 }); wall2(LW[3], LW[4], { bay: 5.3 });
wall2(RW[0], RW[1], { bay: 4.9 }); wall2(RW[1], RW[2], { bay: 5.4, lit: .4 }); wall2(RW[2], Q, { bay: 5.6, lit: .3 }); wall2(NW, LW[0], { bay: 5.4 });
{ const p = [Q, ...TAIL, NW]; for (let i = 0; i < p.length - 1; i++) { const o = { bay: i ? 4.6 : 5.6, panes: i === 2 ? 3 : 4 }; facade(p[i], p[i + 1], { top: F2, levels: lv.slice(0, 1), wall: basalt, joint: .7, fin: 0, ...o }); facade(p[i], p[i + 1], { from: F2, top: T, levels: lv.slice(1, 2), fin: .28, ...o }); const [l, f] = run(p[i], p[i + 1]); bar(b, f, 0, l, F2 - .15, F2 + .2, 0, .34, pale); parapet(p[i], p[i + 1], T - .3, T + .7, white); }
  cap(p, T, 0x74746f); facade(Q, NW, { from: T, top: W, levels: [], fin: 0 }); parapet(Q, NW, W - .3, W + .7, white); }
cap([LW[0], LW[1], LW[2], LW[3], LW[4], RW[0], RW[1], RW[2], Q, NW], W, 0x74746f);

// Recessed entrance: glass up to the roof, doors, and a name beam between the wings.
const [HL, h] = run(LW[4], RW[0]), M = HL / 2;
sail(LW[4], RW[0], { y0: G + 4.4, top: under, cols: 12, rows: 5, lit: .4, d: .05 }); curtainWall(b, h, 0, HL, G + .1, G + 3.9, { cols: 12, rows: 1, glass, frame, lit: .7, d: .05, bar: .06, depth: .12 }); bar(b, h, 0, HL, G + 3.9, G + 4.4, 0, .3, white); panel(b, h, 0, HL, G + 2.86, G + 2.95, .14, frame);
for (const u of [-5.64, -1.88, 1.88, 5.64]) doors(h, M + u, G + .08, .2);
{ const [l, f] = run([-5.7, 39.6], [19.2, 39.6]), y0 = G + 8.6, y1 = G + 10.9; bar(b, f, 0, l, y0, y1, -1, 0, white); addQuad(b, f(l, y0, -1), f(0, y0, -1), f(0, y1, -1), f(l, y1, -1), pale); panel(b, f, 0, l, y0 + .1, y0 + .24, .01, blue);
  signText(b, f, '제주항연안여객터미널', l / 2, y0 + .52, 1.45, { d: .05, hex: 0x24506e, gap: .34, w: .13, bucket: 0 }); bar(b, f, l / 2 - 12, l / 2 + 12, y1 + .02, y1 + .1, .1, .5, 0xffe6bd, GLOW);
  for (const u of [3.6, l - 3.6]) { post(-5.7 + u, 39.1, 0, y0 + .02, .38, white, 14); post(-5.7 + u, 39.1, G, G + 1.1, .45, basalt, 14); } }
// Transparent canopy on steel arms.
for (let i = 0; i < 9; i++) { const x = -5 + i * 2.6, c = x + 2.6, y = G + 3.75, z0 = 31.6 + i * .33, z1 = 38.4;
  addQuad(b, [x, y + .1, z1], [c, y + .1, z1], [c, y + .55, z0], [x, y + .55, z0], shade(0x9db3b8, i % 2 ? .95 : 1.04)); addQuad(b, [x, y + .5, z0], [c, y + .5, z0], [c, y + .05, z1], [x, y + .05, z1], 0x93a9ae); addStrut(b, [x, y + .44, z0 - .3], [x, y, z1], .07, white);
  if (i % 2) addBox(b, x + .1, x + 1, y + .05, y + .1, 35, 35.15, 0xffe9c6, GLOW, { bottom: true }); }
addBox(b, -5.1, 18.5, G + 3.74, G + 3.92, 38.36, 38.48, white, 0, { bottom: true });

// Quay side: gates, boarding shelter, sign.
{ const [l, f, at] = run(RW[2], TAIL[0]); for (const u of [14, 36.4, 58.8, 81.2]) doors(f, u, G + .08, .2);
  bar(b, f, 32.6, 40.2, F2 + .1, F2 + .9, .3, .5, blue); signText(b, f, '타는 곳', 36.4, F2 + .24, .5, { d: .53, bucket: GLOW, gap: .3 });
  for (let i = 0; i < 16; i++) { const u = 8 + i * 5, c = u + 5; addQuad(b, f(u, G + 3.35, 3.8), f(c, G + 3.35, 3.8), f(c, G + 3.75, .1), f(u, G + 3.75, .1), shade(0x8b9ca2, i % 2 ? .95 : 1.05)); addQuad(b, f(u, G + 3.65, .1), f(c, G + 3.65, .1), f(c, G + 3.25, 3.8), f(u, G + 3.25, 3.8), 0xa5aaa7); const [x, , z] = f(u, 0, 3.3); post(x, z, 0, G + 3.35, .1, white, 8); addStrut(b, f(u, G + 3.65, .1), f(u, G + 3.24, 3.8), .07, white); }
  bar(b, f, 7.9, 88.1, G + 3.22, G + 3.45, 3.8, 3.9, white); const e = [f(.2, 0, 0), f(l - .2, 0, 0), f(l - .2, 0, 4.6), f(.2, 0, 4.6)].map(v => [v[0], v[2]]); slab(e.reverse(), 0, G + .06, 0x827f77);
  handrail(b, [f(1, G + .06, 4.4), f(30, G + .06, 4.4)], { step: 2.9 }); handrail(b, [f(44, G + .06, 4.4), f(l - 1, G + .06, 4.4)], { step: 2.9 }); }
// Roof plant on the wings and tail.
for (const [x, z, y] of [[-15, 36, W], [-10, 36, W], [27, 36.5, W], [-6, -42, T], [-6, -48, T]]) plant(x, z, y, 1.3, .9, 1.3);
addBox(b, -17, -11, T, T + 2.4, -33, -28, white); addBox(b, -17.2, -10.8, T + 2.4, T + 2.55, -33.2, -27.8, pale);
// Forecourt to Imhang-ro.
slab([[-20, 28], [36.6, 41], [36.6, 49], [-20, 49]], 0, G + .06, 0x76746e); paving(b, -19.8, 36.4, 42.2, 48.8, G + .08, { size: 1.4, hex: 0x8f8c84, bed: false }); paving(b, -5.6, 17, 33.6, 42.2, G + .08, { size: 1.6, hex: 0x8a8780, bed: false });
addBox(b, 6.3, 6.7, G + .07, G + .1, 32.6, 45, 0xa88b45); addBox(b, -19, 36, G + .07, G + .1, 45, 45.35, 0xa88b45);
for (const x of [-15.5, -9.5, 24.5, 31.5]) planter(x, 43.7, 2.2, .7); for (const x of [-18.5, -5, 18, 35]) lamp(x, 48); for (let i = 0; i < 12; i++) post(-1 + i * 1.4, 48.4, G, G + .85, .08, 0x8f9596, 8);
for (const x of [-12.5, 28]) { for (let k = 0; k < 3; k++) addBox(b, x - 1.5, x + 1.5, G + .5, G + .55, 46.2 + k * .17, 46.34 + k * .17, 0x7e5f43, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 1.2 - .05, x + s * 1.2 + .05, G, G + .5, 46.23, 46.66, 0x50585c); }
await finishModel(b, id, { quantum: .002, fine: 1, skirt: { boxes: [[2, 32, 28, 48.9]], depth: .5, hex: 0x6d6a64 } });
