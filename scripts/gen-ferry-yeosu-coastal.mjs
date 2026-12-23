// Yeosu coastal passenger terminal, 17 Yeogaekseonteomineol-gil. The plan is
// the 27 by 51 m, 12 m high building record beside this address in
// public/korea/m_4_19.bin; the long side faces the street and the car park,
// the other the quay. The Korea Tourism Organization entry dates it to 1982
// with room for about 1,000 passengers. Facade, bays and roof are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const id = 'ferry-yeosu-coastal', b = startModel(1982, [.62, .5, .33]), G = 1.5;
const white = 0xc3c4be, pale = 0xaaaca6, stone = 0x7b7870, frame = 0x59656b, glass = 0x48626e, blue = 0x2c5d86, sea = 0x4f8a9a;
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
const planter = (x, z, w = 2, d = .8, y = G) => { addBox(b, x - w, x + w, y, y + .5, z - d, z + d, 0x8a867c); addBox(b, x - w + .14, x + w - .14, y + .5, y + .54, z - d + .14, z + d - .14, 0x4b4233); const n = Math.round(w * 2.6); for (let k = 0; k < n; k++) addBox(b, x - w + .16 + k * (2 * w - .32) / n, x - w + .16 + (k + 1) * (2 * w - .32) / n, y + .5, y + .92 + b.rng() * .12, z - d + .18, z + d - .18, jitter(b, 0x4c5a3e, .16)); for (const s of BOTH) addBlob(b, { x: x + s * (w - .5), y: y + 1.05, z, rx: .46, ry: .42, rz: .46, sub: y > G ? 0 : 1, midHex: 0x5a6644, jit: .3, seed: seed += 7 }); };
const plant = (x, z, y, w = 1.4, d = 1, h = 1.5) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (let v = y + .3; v < y + h - .15; v += .28) addBox(b, x - w - .03, x + w + .03, v, v + .1, z - d - .03, z + d + .03, 0x7e8585, 0, { top: false }); };

const X = 25.5, Z = 13.5, W = G + 9.1, F2 = G + 4.9, EX = 17.6;   // wall head, first floor, start of the end blocks
const fr = run([-X, Z], [X, Z])[1], f = (u, y, d) => fr(u + X, y, d);
// End blocks: solid tiled walls round the stairs, slightly in front of the hall.
for (const s of BOTH) { const a = s < 0 ? -X : EX, c = s < 0 ? -EX : X, m = (a + c) / 2;
  facade([a, Z], [c, Z], { top: W, levels: [], bay: 8, joint: .75, panes: 8, fin: 0 });
  curtainWall(b, f, m - 1.2, m + 1.2, G + 3.6, W - .9, { cols: 2, rows: 5, glass, frame, lit: .3, d: .03, bar: .07, depth: .14 });
  for (const e of [m - 1.55, m + 1.2]) bar(b, f, e, e + .35, G + 3.3, W - .6, 0, .3, pale);
  doors(f, m, G + .08, .12); bar(b, f, m - 1.9, m + 1.9, G + 3, G + 3.28, 0, 1.5, white); }
// Hall front, recessed behind a colonnade: glass below, office windows above.
const HZ = Z - 2.2, h = run([-EX, HZ], [EX, HZ])[1], g = (u, y, d) => h(u + EX, y, d), nb = 8, bw = 2 * EX / nb;
curtainWall(b, g, -EX, EX, G + .1, F2 - .6, { cols: 24, rows: 1, glass, frame, lit: .6, bar: .06, depth: .12 }); panel(b, g, -EX, EX, G + 2.86, G + 2.95, .1, frame);
for (const u of [-1.5 * bw, -.5 * bw, .5 * bw, 1.5 * bw]) doors(g, u);
for (const s of BOTH) for (let k = 0; k < 3; k++) { const u = s * (3.5 * bw - 1.2 + k * 1.1); bar(b, g, u - .45, u + .45, G + .08, G + 1.95, .12, .85, [0x3f6d8c, 0x8c4a40, 0xb9bab4][k]); panel(b, g, u - .36, u + .2, G + .75, G + 1.8, .86, 0xcfd6d2, GLOW); };
for (const s of BOTH) { const e = s * EX; addQuad(b, ...(s < 0 ? [[e, 0, Z], [e, 0, HZ], [e, F2, HZ], [e, F2, Z]] : [[e, 0, HZ], [e, 0, Z], [e, F2, Z], [e, F2, HZ]]), white); }
addQuad(b, [-EX, F2 - .6, HZ], [EX, F2 - .6, HZ], [EX, F2 - .6, Z], [-EX, F2 - .6, Z], 0xbab9b2);
for (let i = 0; i < nb; i++) addBox(b, -EX + (i + .5) * bw - .5, -EX + (i + .5) * bw + .5, F2 - .66, F2 - .61, Z - 1.3, Z - 1.1, 0xffe9c6, GLOW, { bottom: true });
for (let i = 1; i < nb; i++) { const u = -EX + i * bw; post(u, Z - .4, 0, F2 - .5, .3, white, 14); post(u, Z - .4, G, G + .5, .36, stone, 14); }
facade([-EX, Z], [EX, Z], { top: W, from: F2 - .6, levels: [[F2 + 1, F2 + 3]], bay: bw, lit: .5, joint: 0, fin: .42 });
bar(b, f, -EX, EX, F2 - .62, F2 + .28, 0, .5, white); bar(b, f, -EX, EX, F2 + .28, F2 + .42, 0, .5, blue);
for (const [y, c] of [[G + 3.5, '승선권 매표'], [G + 3.5, '대합실']]) { const u = c[0] === '승' ? -bw * 2.5 : bw * 2.5; bar(b, g, u - 1.85, u + 1.85, y - .12, y + .62, .12, .3, blue); signText(b, g, c, u, y + .02, .46, { d: .32, bucket: GLOW, gap: .26 }); }
// Parapet and the name of the terminal.
for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) { parapet(p, q, W - .4, W + .75, white, .4); const [l, r] = run(p, q); panel(b, r, -.4, l + .4, W + .1, W + .3, .41, sea); }
cap([[-X, Z], [X, Z], [X, -Z], [-X, -Z]], W, 0x7b7b75);
{ const y = W + .95; for (let u = -13; u <= 13; u += 2.6) { addStrut(b, f(u, W + .7, -.1), f(u, y + 1.95, -.1), .05, frame); addStrut(b, f(u, y + 1.6, -.1), f(u, W, -1.7), .04, frame); }
  for (const v of [y + .12, y + 1.62]) addBox(b, -13.4, 13.4, v, v + .08, Z - .1, Z - .02, frame, 0, { bottom: true });
  signText(b, f, '여수연안여객선터미널', 0, y + .02, 1.85, { d: .02, hex: 0x3f7db0, bucket: GLOW, gap: .42, w: .14 }); }
// Barrel roof over the hall with clerestory glass.
{ const RX = 15.2, z0 = -9.2, z1 = 7.6, n = 14, y0 = W + 1.1, R = i => { const a = Math.PI * i / n; return [z1 + (z0 - z1) * (1 - Math.cos(a)) / 2, y0 + 1.75 * Math.sin(a)]; };
  for (let k = 0; k < 12; k++) for (let i = 0; i < n; i++) { const [a, ya] = R(i), [c, yc] = R(i + 1), x = -RX - .5 + k * (2 * RX + 1) / 12, e = x + (2 * RX + 1) / 12; addQuad(b, [x, ya, a], [e, ya, a], [e, yc, c], [x, yc, c], shade(0x6f8f9b, k % 2 ? .93 : 1.05)); }
  for (const s of BOTH) for (let i = 0; i < n; i++) { const [a, ya] = R(i), [c, yc] = R(i + 1), q = [[s * RX, y0, a], [s * RX, y0, c], [s * RX, yc, c], [s * RX, ya, a]]; addQuad(b, ...(s > 0 ? q : q.reverse()), pale); }
  for (const s of BOTH) { const [l, r] = s > 0 ? run([-RX, z1], [RX, z1]) : run([RX, z0], [-RX, z0]); curtainWall(b, r, 0, l, W, y0, { cols: 14, rows: 1, glass, frame, lit: .3, d: -.02, bar: .07, depth: .1 }); bar(b, r, -.5, l + .5, y0 - .08, y0 + .14, -.1, .5, white); }
  for (const s of BOTH) { const [l, r] = s > 0 ? run([RX, z1], [RX, z0]) : run([-RX, z0], [-RX, z1]); panel(b, r, 0, l, W, y0, 0, white); } }
// Ends: windows by floor, a steel escape stair on the left.
for (const [p, q] of [[[X, Z], [X, -Z]], [[-X, -Z], [-X, Z]]]) { facade(p, q, { top: W, levels: [[G + 1, G + 3.4], [F2 + 1, F2 + 3]], bay: 5.4, lit: .3 }); const [l, r] = run(p, q); bar(b, r, 0, l, F2 - .5, F2 - .1, 0, .34, pale); }
{ const x = -X - .4, w = 1.3, mid = G + 2.45, S = (z0, y0, z1, y1, x0) => { const n = 12; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / n, y = y0 + (y1 - y0) * (i + 1) / n; addBox(b, x0 - w, x0, y - .05, y, Math.min(z, z + (z1 - z0) / n), Math.max(z, z + (z1 - z0) / n), 0x777d80, 0, { bottom: true }); }
    for (const e of [x0 - w, x0]) { addStrut(b, [e, y0, z0], [e, y1, z1], .08, frame); handrail(b, [[e, y0, z0], [e, y1, z1]], { h: 1, step: 1.6, rails: 2, hex: frame }); } };
  S(-3.6, G, .6, mid, x - 1.5); addBox(b, x - 1.5 - w, x, mid - .1, mid, .6, 2, 0x777d80, 0, { bottom: true }); S(.6, mid, -3.6, F2 + .1, x); addBox(b, x - w, x + .4, F2, F2 + .1, -5.4, -3.6, 0x777d80, 0, { bottom: true });
  for (const [px, pz, t] of [[x - 1.5 - w, 2, mid], [x, 2, mid], [x - w, -5.3, F2]]) post(px, pz, 0, t, .08, frame, 6); handrail(b, [[x, F2 + .1, -5.4], [x - w, F2 + .1, -5.4], [x - w, F2 + .1, -3.6]], { h: 1, step: 1.3, rails: 2, hex: frame }); handrail(b, [[x - 1.5 - w, mid, .6], [x - 1.5 - w, mid, 2], [x, mid, 2]], { h: 1, step: 1.4, rails: 2, hex: frame });
  const r = run([-X, -Z], [-X, Z])[1]; bar(b, r, 8.45, 9.55, F2 + .1, F2 + 2.3, 0, .1, 0x6b7679); }
// Quay side: boarding gates under a long shelter, a glazed upper gallery.
{ const r = run([X, -Z], [-X, -Z])[1], k = (u, y, d) => r(X + u, y, d);
  facade([X, -Z], [-X, -Z], { top: W, levels: [[G + 1.1, G + 3.3]], bay: 5.1, lit: .4 }); curtainWall(b, k, -19.8, 19.8, F2 + .9, F2 + 3.2, { cols: 24, rows: 1, glass, frame, lit: .35, d: .03, bar: .06, depth: .12 });
  bar(b, k, -X, X, F2 - .5, F2 - .1, 0, .4, pale); for (const u of [-12.75, -2.55, 7.65, 17.85]) doors(k, u, G + .08, .24);
  bar(b, k, -4.4, 4.4, F2 - .3, F2 + .7, .1, .55, blue); signText(b, k, '배 타는 곳', 0, F2 - .1, .6, { d: .58, bucket: GLOW, gap: .28 });
  for (let i = 0; i < 12; i++) { const x = -22.8 + i * 3.8, c = x + 3.8; addQuad(b, [c, G + 3.55, -Z - 4.2], [x, G + 3.55, -Z - 4.2], [x, G + 3.85, -Z], [c, G + 3.85, -Z], shade(0x86999f, i % 2 ? .94 : 1.04)); addQuad(b, [x, G + 3.45, -Z - 4.2], [c, G + 3.45, -Z - 4.2], [c, G + 3.75, -Z], [x, G + 3.75, -Z], 0xaab0ad);
    if (!(i % 2)) for (const e of [x]) { post(e, -Z - 3.6, 0, G + 3.5, .11, white, 10); addStrut(b, [e, G + 3.75, -Z], [e, G + 3.45, -Z - 4.2], .08, white); } } post(22.8, -Z - 3.6, 0, G + 3.5, .11, white, 10);
  addBox(b, -22.9, 22.9, G + 3.42, G + 3.66, -Z - 4.32, -Z - 4.2, white, 0, { bottom: true });
  for (const u of [-7.6, 2.6]) for (const s of BOTH) handrail(b, [[u + s * .8, G + .08, -Z - 1], [u + s * .8, G + .08, -Z - 4.2]], { h: 1, step: 1.6, rails: 2 }); }
slab([[-X - 1, -Z], [X + 1, -Z], [X + 1, -Z - 5.6], [-X - 1, -Z - 5.6]].reverse(), 0, G + .06, 0x86837b);
handrail(b, [[-X - .8, G + .06, -Z - 5.4], [-3, G + .06, -Z - 5.4]], { step: 2.4 }); handrail(b, [[3, G + .06, -Z - 5.4], [X + .8, G + .06, -Z - 5.4]], { step: 2.4 }); steps(b, { u: 0, w: 5.6, edge: -Z - 5.6, y0: G - 1.9, y1: G + .06, n: 11, cheek: false, dir: 'z-', hex: 0x86837b, base: -.9 });
// Street side: slabs, tactile line, planters, benches, lamps, bollards.
addBox(b, -X - 1, X + 1, 0, G + .06, HZ, Z + 7.6, 0x7d7a72); paving(b, -X - .9, X + .9, Z + .4, Z + 7.5, G + .08, { size: 1.4, hex: 0x938f86, bed: false }); paving(b, -EX, EX, HZ, Z + .4, G + .08, { size: 1.3, hex: 0x8a8880, bed: false });
addBox(b, -X, X, G + .07, G + .1, Z + 4, Z + 4.35, 0xa88b45);
for (const x of [-21.5, -13, 13, 21.5]) { planter(x, Z + 6, 1.9); for (let k = 0; k < 3; k++) addBox(b, x - 1.5, x + 1.5, G + .5, G + .55, Z + 2 + k * .17, Z + 2.14 + k * .17, 0x7e5f43, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 1.2 - .05, x + s * 1.2 + .05, G, G + .5, Z + 2.03, Z + 2.45, 0x50585c); }
for (const x of [-25, -8, 8, 25]) lamp(x, Z + 6.9); for (let i = 0; i < 9; i++) post(-5.6 + i * 1.4, Z + 7.2, G, G + .85, .08, 0x8f9596, 8);
for (const [x, z] of [[-20, 4], [-20, -2], [-20, -8], [20.5, -8]]) plant(x, z, W); addBox(b, 18, 23.5, W, W + 2.3, 1, 7, white); addBox(b, 17.8, 23.7, W + 2.3, W + 2.45, .8, 7.2, pale); addPolyFrustum(b, { cx: 21, cz: -2.4, y0: W, y1: W + 1.9, r0: 1.2, r1: 1.2, sides: 16, hex: 0x5f8ba0 });
for (const x of [-24.6, 24.6]) { post(x, Z - 1.4, W, G + 11.9, .045, 0xb0b4b4, 6); }
await finishModel(b, id, { quantum: .001, fine: 1, skirt: { boxes: [[-X - 1, X + 1, -Z - 5.6, Z + 7.6]], depth: 1.6, hex: 0x716e67 } });
