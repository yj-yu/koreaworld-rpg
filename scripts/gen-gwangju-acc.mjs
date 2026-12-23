// Asia Culture Center, Gwangju: the halls lie under a public roof park, face a
// sunken plaza through tall glass walls and take daylight from glass boxes on
// the lawn that glow at night (the "Forest of Light" of the published design).
// This is a 76 x 52 m extract of a far larger complex. The terrain cannot be
// cut open, so the plaza floor is at street level and the park rises round it.
import { BOTH, GLOW, addBox, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, mulberry32, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBambooGrove, addZelkovaTree } from './lib/heritage-park-kit.mjs';

const b = startModel(518, [.66, .62, .52]), id = 'gwangju-acc', rng = mulberry32(38);
const G = 1.5, D = 9.6, CX = 24, C0 = -8, C1 = 13, GAP = 9;   // ground, park level, plaza half width, back and front edge, street opening
const granite = 0xa29f98, dark = 0x55585b, white = 0xc9ccca, grass = 0x5c6a45, frost = 0xd9ddd2;

const bank = z => G + .5 + (D - G - .5) * (Z - z) / (Z - C1);

// Lawn as jittered patches on any sloping four-sided field.
function lawn(p, q, r, s, n, m, hex = grass) {
  const at = (i, j) => { const u = i / n, v = j / m; return [0, 1, 2].map(k => (p[k] * (1 - u) + q[k] * u) * (1 - v) + (s[k] * (1 - u) + r[k] * u) * v); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) addQuad(b, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), jitter(b, hex, .1));
}
// Granite slabs with open joints on a wall frame.
function slabs(f, u0, u1, y0, y1, hex = granite, w = 1.9, h = .95) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5));
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * a + .02, u0 + (i + 1) * a - .02, y0 + j * c + .02, y0 + (j + 1) * c - .02, .02, jitter(b, hex, .07));
}

// Outer edge: a low granite wall, then a planted bank up to the park.
const X = 38, Z = 26, W = 3.4, IN = 5.5;
for (const [side, U, dist] of [['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
  const f = wallFrame(side, dist);
  slabs(f, -U, U, 0, W, granite, 2.4, 1.1);
  bar(b, f, -U, U, W, W + .18, -.5, .1, shade(granite, 1.12));
}
lawn([X, W, -Z], [-X, W, -Z], [-X + IN, D, -Z + IN], [X - IN, D, -Z + IN], 18, 2);
lawn([-X, W, -Z], [-X, W, Z], [-X + IN, D, C1], [-X + IN, D, -Z + IN], 14, 2);
lawn([X, W, Z], [X, W, -Z], [X - IN, D, -Z + IN], [X - IN, D, C1], 14, 2);
// Street side: two lawns slope down from the park to the pavement.
for (const s of BOTH) {
  const a = s * GAP, c = s * X, e = s * (X - IN);
  const q = [[a, G + .5, Z], [c, W, Z], [e, D, C1], [a, D, C1]];
  lawn(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), 12, 6);
  // Edge wall of the opening, sloped with the lawn behind it.
  const top = z => bank(z) + .35, side = s > 0 ? -1 : 1;
  for (let i = 0; i < 10; i++) {
    const z0 = Z - i * 1.3, z1 = z0 - 1.3, hex = jitter(b, granite, .06);
    for (const k of BOTH) {
      const x = a + k * .28, j = k * .012, q = [[x, 0, z0], [x, 0, z1], [x, top(z1), z1], [x, top(z0), z0]];
      addQuad(b, ...(k > 0 ? q : q.reverse()), shade(granite, .5));
      for (let m = 0; m < 6; m++) {
        const lo = z => G + (top(z) - G) * m / 6 + .02, hi = z => G + (top(z) - G) * (m + 1) / 6 - .015;
        const r = [[x + j, lo(z0 - .02), z0 - .02], [x + j, lo(z1 + .02), z1 + .02], [x + j, hi(z1 + .02), z1 + .02], [x + j, hi(z0 - .02), z0 - .02]];
        if (k === side) addQuad(b, ...(k > 0 ? r : r.reverse()), m % 2 ? hex : jitter(b, granite, .08));
      }
    }
    addQuad(b, [a - .34, top(z0) + .02, z0], [a + .34, top(z0) + .02, z0], [a + .34, top(z1) + .02, z1], [a - .34, top(z1) + .02, z1], shade(granite, 1.12));
  }
  addBox(b, a - .28, a + .28, 0, top(Z), Z - .05, Z + .02, granite);
  addBox(b, Math.min(a, c), Math.max(a, c), 0, G + .5, Z - .3, Z, shade(granite, .95));
  addQuad(b, [Math.min(a, c), G + .5, Z - .02], [Math.max(a, c), G + .5, Z - .02], [s > 0 ? c : a, s > 0 ? W : G + .5, Z - .02], [s > 0 ? a : c, s > 0 ? G + .5 : W, Z - .02], shade(granite, .85));
}

// Park deck: lawns between granite walks round the plaza.
const deck = (x0, x1, z0, z1, hex) => addQuad(b, [x0, D, z1], [x1, D, z1], [x1, D, z0], [x0, D, z0], hex);
paving(b, -X + IN, X - IN, -11, C0, D + .01, { size: 1.5, hex: granite });
for (const s of BOTH) {
  const w = [s * CX, s * (CX + 2.6)].sort((p, q) => p - q);
  paving(b, w[0], w[1], C0, C1, D + .01, { size: 1.3, hex: granite });
  const o = [s * (CX + 2.6), s * (X - IN)].sort((p, q) => p - q);
  deck(o[0], o[1], C0, C1, grass);
}
lawn([-X + IN, D, -11], [X - IN, D, -11], [X - IN, D, -Z + IN], [-X + IN, D, -Z + IN], 16, 3);

// Sunken plaza floor.
paving(b, -CX, CX, C0, C1, G + .03, { size: 1.6, hex: 0x9a9791 });
paving(b, -GAP, GAP, C1, Z, G + .03, { size: 1.5, hex: 0x8d8a84 });
for (let i = 0; i < 7; i++) addQuad(b, [-CX, G + .045, C0 + 2.9 * i + .45], [8, G + .045, C0 + 2.9 * i + .45], [8, G + .045, C0 + 2.9 * i], [-CX, G + .045, C0 + 2.9 * i], shade(dark, 1.1));

// Glass walls of the halls towards the plaza: floor-high panes behind steel fins.
function hall(f, u0, u1, cols, { doors = [] } = {}) {
  const T = D - 1.25;
  curtainWall(b, f, u0, u1, G, T, { cols, rows: 3, glass: 0x49606a, frame: 0x7c8488, lit: .4, d: -.35, bar: .07, depth: .1 });
  const w = (u1 - u0) / cols;
  for (let i = 0; i <= cols; i++) bar(b, f, u0 + i * w - .035, u0 + i * w + .035, G + 3, T, -.25, .22, 0xb1b7b8);
  bar(b, f, u0, u1, G + 2.85, G + 3.1, -.3, .3, white);
  bar(b, f, u0, u1, T, D, -.4, .35, white);
  panel(b, f, u0, u1, T + .32, T + .37, .356, shade(dark, .8));
  panel(b, f, u0, u1, T + .82, T + .87, .356, shade(dark, .8));
  for (const u of doors) {
    bar(b, f, u - 2.1, u + 2.1, G + 2.6, G + 2.82, -.3, 1.7, dark);
    panel(b, f, u - 1.9, u + 1.9, G + 2.64, G + 2.75, 1.708, 0xf0e4c4, GLOW);
    for (let k = -2; k < 2; k++) {
      panel(b, f, u + k * .95 + .04, u + k * .95 + .91, G + .08, G + 2.5, -.2, 0x6d858c);
      bar(b, f, u + k * .95 + (k % 2 ? .1 : .8), u + k * .95 + (k % 2 ? .14 : .84), G + .8, G + 1.6, -.16, -.08, white);
    }
    for (const k of BOTH) bar(b, f, u + k * 2 - .08, u + k * 2 + .08, G, G + 2.6, 1.45, 1.62, dark);
  }
}
const north = (u, y, d = 0) => [u, y, C0 + d], west = (u, y, d = 0) => [-CX + d, y, -u];
hall(north, -CX, CX, 26, { doors: [-14, 0] });
hall(west, -C1, -C0, 12, { doors: [-3] });
// South walls of the plaza carry stone, with a bamboo bed in front.
for (const s of BOTH) {
  const lo = s > 0 ? GAP : -CX, hi = s > 0 ? CX : -GAP;
  const f = (u, y, d = 0) => [-u, y, C1 - d];
  slabs(f, -hi, -lo, G, D - .9, dark, 1.5, 1.15);
  bar(b, f, -hi, -lo, D - .9, D + .12, -.4, .3, white);
}
addBox(b, -CX + .4, -GAP - .5, 0, G + .5, C1 - 2, C1 - .1, shade(granite, 1.05));
addQuad(b, [-CX + .6, G + .51, C1 - .2], [-GAP - .7, G + .51, C1 - .2], [-GAP - .7, G + .51, C1 - 1.8], [-CX + .6, G + .51, C1 - 1.8], 0x4a4032);
for (let i = 0; i < 5; i++) addBambooGrove(b, { x: -22 + i * 2.7, z: C1 - 1, y: G + .5, count: 5, radius: .8, height: 5.6, seed: 40 + i });

// Broad seating stair from the plaza to the park, with a walking flight in it.
const n = 22, sx = 8.5, rise = (D - G) / n, run = (CX - sx) / n;
for (let i = 0; i < n; i++) {
  const x0 = sx + i * run, y = G + (i + 1) * rise;
  addQuad(b, [x0, y - rise, C0 + 4], [x0, y - rise, C0 + .3], [x0, y, C0 + .3], [x0, y, C0 + 4], shade(granite, .82));
  addQuad(b, [x0, y, C0 + 4], [x0 + run, y, C0 + 4], [x0 + run, y, C0 + .3], [x0, y, C0 + .3], jitter(b, granite, .06));
  if (i % 2) continue;
  const top = y + rise, w = Math.min(CX, x0 + 2 * run);
  addQuad(b, [x0, top - 2 * rise, C1], [x0, top - 2 * rise, C0 + 4], [x0, top, C0 + 4], [x0, top, C1], shade(granite, .8));
  addQuad(b, [x0 - .02, top - .1, C1], [x0 - .02, top - .1, C0 + 4], [x0 - .02, top, C0 + 4], [x0 - .02, top, C1], shade(granite, 1.25));
  for (let k = 0; k < 6; k++) {
    const z0 = C0 + 4 + k * 2.83, z1 = z0 + 2.8;
    addQuad(b, [x0, top, z1], [w, top, z1], [w, top, z0], [x0, top, z0], jitter(b, k % 3 === 1 ? 0x8a6a4a : granite, .08));
  }
}
const slope = z => [[sx, G + .1, z], [CX, D, z]];
handrail(b, slope(C0 + 4), { step: 1.5, rails: 2 });
handrail(b, slope(C0 + .35), { step: 1.5, rails: 2 });

// Glass balustrade round the plaza edge.
const rail = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), m = Math.round(l / 2);
  for (let i = 0; i <= m; i++) { const v = p.map((a, k) => a + (q[k] - a) * i / m); addStrut(b, v, [v[0], v[1] + 1.15, v[2]], .03, 0x8a9296); }
  for (const y of [.25, .7, 1.15]) addStrut(b, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], y > 1 ? .045 : .02, 0x9ba2a5);
};
rail([-CX, D, C0], [CX, D, C0]);
rail([-CX, D, C1], [-CX, D, C0]);
rail([-GAP, D, C1], [-CX, D, C1]);
rail([CX, D, C1], [GAP, D, C1]);

// Light boxes: frosted glass on a granite kerb, thin steel frame, lit within.
function lightBox(x, z, w, d, h, y = D) {
  addBox(b, x - w / 2 - .22, x + w / 2 + .22, y - 1.4, y + .3, z - d / 2 - .22, z + d / 2 + .22, granite);
  addBox(b, x - w / 2, x + w / 2, y + .3, y + .3 + h, z - d / 2, z + d / 2, shade(frost, .9), GLOW);
  for (const [side, U, V] of [['front', w, d], ['back', w, d], ['left', d, w], ['right', d, w]]) {
    const f = wallFrame(side, V / 2, x, z), k = Math.max(2, Math.round(U / 1.1));
    for (let i = 0; i <= k; i++) { const u = -U / 2 + i * U / k; panel(b, f, u - .03, u + .03, y + .3, y + .3 + h, .03, 0x868d90); }
    for (let i = 0; i <= 2; i++) panel(b, f, -U / 2, U / 2, y + .27 + i * h / 2, y + .33 + i * h / 2, .034, 0x868d90);
  }
  addBox(b, x - w / 2 - .06, x + w / 2 + .06, y + .3 + h, y + .42 + h, z - d / 2 - .06, z + d / 2 + .06, 0xa9afb0);
}
for (let i = 0; i < 6; i++) if (i !== 4) lightBox(-27 + i * 10.8, -13.6, 2.6, 2.6, 2.7 + (i % 2) * .5);
for (let i = 0; i < 5; i++) lightBox(-21.6 + i * 10.8, -18.2, 2.6, 2.6, 2.3 + (i % 3) * .4);
for (const s of BOTH) for (const [x, z] of [[29.6, -2], [29.6, 5]]) lightBox(s * x, z, 2.4, 2.4, 2.6);
for (const s of BOTH) for (const [x, z] of [[14, 16.2], [22, 18.4], [30, 16.4], [16.5, 21.6], [27, 22.2]]) lightBox(s * x, z, 2.3, 2.3, 2.2, bank(z - 1.1) + .05);

// Lift and stair pavilion, the one tall element of the park.
const px = 15.8, pz = -16.4;
addBox(b, px - 4.4, px + 4.4, D - .5, D + .25, pz - 3.4, pz + 3.4, granite);
for (const [side, U, V, c] of [['front', 4, 3, 6], ['back', 4, 3, 6], ['left', 3, 4, 4], ['right', 3, 4, 4]])
  curtainWall(b, wallFrame(side, V, px, pz), -U, U, D + .25, 17.3, { cols: c, rows: 4, glass: 0x5d747c, frame: 0x9aa1a3, lit: .5 });
addBox(b, px - 1.6, px + 1.6, D, 17.2, pz - 1.6, pz + .6, dark);
addBox(b, px - 4.9, px + 4.9, 17.3, 18, pz - 3.9, pz + 3.9, white, 0, { bottom: true });

// Park trees and plaza furniture.
const trees = [[-34, -22.4, 7.4], [-24, -23, 6.8], [-9, -23, 6.9], [4, -23.2, 6.6], [27, -23, 6.8], [34.4, -14, 6.4], [35, 3, 5.6], [-35, -8, 5.6], [-35, 6, 5.8], [-19, 24, 0], [-33, 21, 0], [21.5, 23.6, 0], [33, 20.6, 0], [11.5, 19, 0], [-11.5, 18.6, 0], [31, -8, D]];
trees.forEach(([x, z, y], i) => addZelkovaTree(b, { x, z, y: (y || bank(z)) - .1, scale: .62 + rng() * .22, seed: 11 + i, detail: 'medium' }));
for (const [x, z] of [[-17, 4], [-11, 7], [-4, 3], [2, 8]]) {
  addBox(b, x - 1.5, x + 1.5, G, G + .45, z - .35, z + .35, shade(granite, 1.1));
  addBox(b, x - 1.4, x + 1.4, G + .45, G + .52, z - .3, z + .3, 0x8b6b4b);
}
for (const [x, z] of [[-19, 9], [-7, 9.6], [5.4, 1.4], [-7.6, 21], [7.6, 21]]) {
  addBox(b, x - .09, x + .09, G, G + 3.6, z - .09, z + .09, dark);
  addBox(b, x - .1, x + .1, G + 2.7, G + 3.5, z + .09, z + .12, 0xf3e8cc, GLOW);
}
await finishModel(b, id, { quantum: .002, skirt: { boxes: [[-37.8, 37.8, -25.8, 25.8]], depth: 2, hex: 0x8f887c } });
