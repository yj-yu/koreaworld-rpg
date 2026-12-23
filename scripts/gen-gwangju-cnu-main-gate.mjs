// Chonnam National University main gate, Gwangju. A published description
// calls the present gate (May 1996) a structure that simplifies jangseung,
// the paired village guardian posts, into abstract form. Sizes, stone, face
// relief, guard house and road layout are estimated. Real ground is y = 1.5.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, column, curtainWall, finishModel, jitter, panel, paving, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob, addZelkovaTree } from './lib/heritage-park-kit.mjs';

const b = startModel(1996), id = 'gwangju-cnu-main-gate', G = 1.5;
const stone = 0xb3aca0, dark = 0x7d776d;
const mix = (a, c, t) => a + (c - a) * t;

// Tapered pylon in coursed granite with open joints around a dark core.
function pylon(cx, cz, y0, y1, w0, d0, w1, d1, { rows, cols = 2, hex = stone }) {
  const half = t => [mix(w0, w1, t) / 2, mix(d0, d1, t) / 2], gap = .014;
  const face = (t0, t1, fit, c, split) => {
    const [a0, e0] = half(t0), [a1, e1] = half(t1), p = mix(y0, y1, t0) + (fit ? gap : 0), q = mix(y0, y1, t1) - (fit ? gap : 0), k = fit ? 0 : .025;
    const C = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let i = 0; i < 4; i++) {
      const [ux, uz] = C[i], [vx, vz] = C[(i + 1) % 4], n = split && i % 2 === 0 ? split : 1;
      for (let j = 0; j < n; j++) {
        const f = j / n + (fit && j ? .006 : 0), g = (j + 1) / n - (fit && j < n - 1 ? .006 : 0);
        const at = (h, a, e, y) => [cx + mix(ux, vx, h) * (a - k), y, cz + mix(uz, vz, h) * (e - k)];
        addQuad(b, at(f, a0, e0, p), at(g, a0, e0, p), at(g, a1, e1, q), at(f, a1, e1, q), fit ? jitter(b, c, .07) : c);
      }
    }
  };
  face(0, 1, false, shade(hex, .42));
  for (let r = 0; r < rows; r++) face(r / rows, (r + 1) / rows, true, hex, r % 2 ? cols : cols + 1);
  addBox(b, cx - w1 / 2, cx + w1 / 2, y1 - .02, y1, cz - d1 / 2, cz + d1 / 2, shade(hex, 1.05));
  return y => half((y - y0) / (y1 - y0));
}
// One guardian: shaft, brow, long nose, one bar for the mouth, hat. No eyes: the form stays abstract.
function guardian(cx, cz, top, w, d) {
  stoneBase(b, cx - w * .72, cx + w * .72, 0, G + .55, cz - d * .8, cz + d * .8, { hex: dark, course: .5, block: 1.1 });
  const y1 = top - 1.25, half = pylon(cx, cz, G + .55, y1, w, d, w * .8, d * .8, { rows: Math.round((y1 - G) / .62) });
  const u = (top - G) / 12, brow = y1 - .95 * u;
  for (const side of ['front', 'back']) {
    const s = side === 'front' ? 1 : -1, f = (x, y, o = 0) => [cx + s * x, y, cz + s * (half(y)[1] + o)];
    const W = half(brow)[0];
    bar(b, f, -W - .1, W + .1, brow, brow + .38 * u, -.05, .42, shade(stone, 1.08));
    // Nose: a three-sided fin that widens and deepens downwards.
    const n0 = brow, n1 = brow - 2.5 * u, A = f(0, n0, .16), L = f(-.36 * u, n1, .02), R = f(.36 * u, n1, .02), T = f(0, n1, .62 * u), P = f(-.13, n0, .01), Q = f(.13, n0, .01);
    addQuad(b, P, L, T, A, shade(stone, 1.12)); addQuad(b, A, T, R, Q, shade(stone, .96)); addQuad(b, L, R, T, T, shade(stone, .6));
    const m = n1 - .62 * u;
    bar(b, f, -W * .56, W * .56, m - .1 * u, m + .2 * u, -.05, .16, shade(stone, 1.06));
    // Three chiselled lines on the chest, as on a carved post.
    for (let i = -1; i <= 1; i++) panel(b, (x, y) => f(x, y, .012), i * W * .5 - .05, i * W * .5 + .05, G + 1.6, m - 1.3 * u, 0, shade(stone, .55));
  }
  // Ground lights wash the shaft at night.
  for (const s of BOTH) for (const k of BOTH) addBox(b, cx + k * w * .3 - .16, cx + k * w * .3 + .16, G + .55, G + .63, cz + s * d * .68 - .07, cz + s * d * .68 + .07, 0xf3dca6, GLOW);
  const [wt, dt] = [w * .4, d * .4];
  for (const [y, h, o, hex] of [[y1, .22, .1, dark], [y1 + .22, .4, .42, shade(stone, 1.04)], [y1 + .62, .22, .12, dark], [y1 + .84, .41, -.16, shade(stone, 1.04)]])
    addBox(b, cx - wt - o, cx + wt + o, y, y + h, cz - dt - o, cz + dt + o, hex, 0, { bottom: true });
}

// Ground: carriageway in both directions, a planted island, brick footways.
const Z = 9.5, road = 7.9, isl = 1.35;
for (const s of BOTH) {
  const [a, c] = [s * isl, s * road].sort((p, q) => p - q);
  addBox(b, a, c, 0, G + .03, -Z, Z, 0x4d4e52);
  for (let z = -Z + .6; z < Z - 2; z += 3.4) addBox(b, s * 4.62 - .07, s * 4.62 + .07, G + .03, G + .042, z, z + 1.8, 0xd6d3c8);
  addBox(b, s * 7.5 - .06, s * 7.5 + .06, G + .03, G + .04, -Z, Z, 0xd6d3c8);
  addBox(b, Math.min(s * road, s * 8.15), Math.max(s * road, s * 8.15), 0, G + .17, -Z, Z, HUE.granite);
  const [e, g] = [s * 8.15, s * 17.2].sort((p, q) => p - q);
  addBox(b, e, g, 0, G + .13, -7.2, 6.6, 0x6d625a);
  paving(b, e, g, -7.2, 6.6, G + .15, { size: .72, hex: 0x9a7d6d, bed: false });
  for (let i = 0; i < 6; i++) addBox(b, s * 8.55 - .06, s * 8.55 + .06, G + .15, G + .165, -6.8 + i * 2.25, -5.2 + i * 2.25, 0xc9a94f);
}
for (let i = 0; i < 7; i++) for (const s of BOTH) addBox(b, s * (2 + i * .85) - .23, s * (2 + i * .85) + .23, G + .03, G + .042, 6.9, 9.3, 0xdedbd0);
stoneBase(b, -isl, isl, 0, G + .2, -Z, 6.4, { hex: HUE.granite, course: .5, block: 1.6 });
// Guardians: a taller and a shorter post on each side, joined by a lintel.
for (const s of BOTH) {
  guardian(s * 10.1, 0, 14.04, 2.7, 2.2);
  guardian(s * 14.6, -.5, 11.3, 2.1, 1.8);
  const x0 = Math.min(s * 11.1, s * 13.9), x1 = Math.max(s * 11.1, s * 13.9);
  addBox(b, x0, x1, 5.1, 5.75, -.75, .35, shade(stone, .98), 0, { bottom: true });
  addBox(b, x0, x1, 5.75, 5.93, -.9, .5, dark, 0, { bottom: true });
  addBox(b, Math.min(s * 11.8, s * 13.2), Math.max(s * 11.8, s * 13.2), 5.06, 5.1, -.35, -.05, 0xf3dca6, GLOW, { bottom: true });
  // Low wing wall with an unlettered bronze plate.
  const wx = s * 17.7;
  stoneBase(b, Math.min(s * 15.95, wx + s * 1.9), Math.max(s * 15.95, wx + s * 1.9), 0, G + 1.35, -.95, -.35, { hex: stone, course: .42, block: .95 });
  const f = wallFrame('front', -.35, wx, 0);
  bar(b, f, -1.25, 1.25, G + .35, G + 1, .03, .08, 0x5b4632);
}
// Guard house on the island, with a flat canopy and lifting arms.
{
  const y0 = G + .2, y1 = y0 + 2.55, x = .95, z0 = -5.6, z1 = -2.4, c = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  addBox(b, -x + .03, x - .03, y0, y1, z0 + .03, z1 - .03, 0x4c5257);
  for (const [side, U, dist] of [['front', x, hz], ['back', x, hz], ['left', hz, x], ['right', hz, x]]) {
    const f = wallFrame(side, dist, 0, c);
    panel(b, f, -U, U, y0, y0 + .95, .005, 0x9b9d9c);
    curtainWall(b, f, -U, U, y0 + .95, y1 - .1, { cols: side === 'front' || side === 'back' ? 2 : 3, rows: 1, lit: .7, frame: 0x6f767b, d: .005, bar: .07 });
  }
  addBox(b, -1.55, 1.55, y1, y1 + .26, z0 - .6, z1 + .7, 0xc3c2bc, 0, { bottom: true });
  addBox(b, -1.42, 1.42, y1 + .26, y1 + .32, z0 - .48, z1 + .58, 0x6b6f72);
  addBox(b, -.5, .5, y1 - .02, y1, z1 + .15, z1 + .5, 0xf3e6c0, GLOW, { bottom: true });
  for (const s of BOTH) {
    addBox(b, s * 1 - .17, s * 1 + .17, G + .2, G + 1.25, -1.6, -1.2, 0xb98a35);
    // Arm raised: the way in stays open.
    for (let i = 0; i < 6; i++) { const at = t => [s * (1 + t * .55), G + 1.1 + t * 3.1, -1.4]; addStrut(b, at(i / 6), at((i + 1) / 6), .045, i % 2 ? 0xa53a2c : 0xdad6cb); }
  }
  for (let i = 0; i < 8; i++) addBlob(b, { x: i % 2 ? .42 : -.42, y: G + .42, z: -.5 + i * .85, rx: .62, ry: .42, rz: .66, seed: 40 + i, shadeHex: '#2f4427', midHex: '#48623a', sunHex: '#5d7747' });
}
// 1980 uprising memorial marker by the footway: round face on a plinth, blank.
{
  const x = -12.4, z = 4.4, y = G + 1.75, r = .95, n = 20, p = (i, e, o) => [x + Math.cos(i / n * 2 * Math.PI) * e, y + Math.sin(i / n * 2 * Math.PI) * e, z + o];
  stoneBase(b, x - 1.1, x + 1.1, G, G + .75, z - .6, z + .6, { hex: dark, course: .3, block: .75 });
  for (let i = 0; i < n; i++) {
    addQuad(b, p(i, r, .2), p(i, r, -.2), p(i + 1, r, -.2), p(i + 1, r, .2), jitter(b, stone, .05));
    for (const s of BOTH) {
      const q = [p(i, r * .72, s * .2), p(i, r, s * .2), p(i + 1, r, s * .2), p(i + 1, r * .72, s * .2)], t = [[x, y, z + s * .16], p(i, r * .72, s * .16), p(i + 1, r * .72, s * .16)];
      addQuad(b, ...(s > 0 ? q : q.reverse()), shade(stone, 1.08));
      addQuad(b, t[0], ...(s > 0 ? [t[1], t[2]] : [t[2], t[1]]), t[0], 0x6b655c);
    }
  }
}
// Bollards, lamp posts and street trees.
for (const s of BOTH) {
  for (let i = 0; i < 5; i++) column(b, s * (9 + i * 1.7), 6.1, G + .15, G + .95, .1, { hex: 0x8b8f91, foot: dark, sides: 8, footH: .08 });
  const x = s * 8.75, z = -4.6;
  column(b, x, z, G + .15, 8.2, .085, { hex: 0x5a6064, foot: 0x5a6064, sides: 8, footH: .4 });
  addStrut(b, [x, 8.1, z], [x - s * 1.7, 8.45, z], .05, 0x5a6064);
  addBox(b, Math.min(x - s * 1.4, x - s * 2.1), Math.max(x - s * 1.4, x - s * 2.1), 8.4, 8.5, z - .13, z + .13, 0x5a6064);
  addBox(b, Math.min(x - s * 1.45, x - s * 2.05), Math.max(x - s * 1.45, x - s * 2.05), 8.37, 8.4, z - .1, z + .1, 0xfff0cf, GLOW, { bottom: true });
}
for (const s of BOTH) {
  addZelkovaTree(b, { x: s * 13.2, z: -5.4, y: G + .1, scale: 1.05, seed: 60 + s });
  for (let i = 0; i < 5; i++) addBlob(b, { x: s * (16.4 + i * .72), y: G + .45, z: -1.75, rx: .6, ry: .55, rz: .6, seed: 70 + i, shadeHex: '#2f4427', midHex: '#48623a', sunHex: '#5d7747' });
}
await finishModel(b, id, { fine: 1 });
