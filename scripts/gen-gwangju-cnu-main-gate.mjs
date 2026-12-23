// Chonnam National University main gate, Gwangju. A published description
// calls the present gate (May 1996) a structure that simplifies jangseung,
// the paired village guardian posts, into abstract form. Sizes, stone, face
// relief and buildings' heights are estimated. Site plan from the view from above:
// posts on both sides of the campus road, a small booth between the lanes, the
// low guard building with a round memorial court behind it to the east, and the
// long approach road with its footway. Real ground at the pivot is y = 4.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, bar, column, curtainWall, finishModel, jitter, panel, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1996), id = 'gwangju-cnu-main-gate', G = 4;
const stone = 0xb3aca0, dark = 0x7d776d;
const DEM = { x0: -28, z0: -24, s: 7, rows: [[0.26,-0.05,-0.05,0.12,0.18,0.09,0.02,0.01,-0.2], [0.31,0.02,0,0.05,0.04,0.02,0.07,0.25,-0.01], [0.19,0.05,0.07,0.04,-0.04,-0.05,0.07,0.16,0.03], [0.01,0.06,0.15,0.06,-0.02,-0.04,0.05,0.11,0.08], [-0.31,-0.09,0.09,0.07,0.06,0.1,0.05,0.05,0.14], [-0.84,-0.53,-0.24,-0.08,0.02,0.15,0.06,0.07,0.14], [-1.48,-1.12,-0.83,-0.58,-0.24,-0.1,-0.08,0.02,0.15], [-2.1,-1.67,-1.28,-0.96,-0.65,-0.5,-0.44,-0.13,0.13], [-2.5,-2.01,-1.48,-1.06,-0.93,-0.93,-0.85,-0.4,0], [-2.96,-2.25,-1.56,-1.06,-1.04,-1.12,-1.01,-0.59,-0.12], [-3.48,-2.6,-1.75,-1.22,-1.05,-1.09,-0.96,-0.61,-0.16], [-3.82,-2.94,-2.03,-1.36,-0.93,-0.73,-0.65,-0.39,-0.13], [-3.95,-3.22,-2.37,-1.53,-0.79,-0.28,-0.03,0.04,0.1]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
// Strip laid over the ground, up metres above it.
const lay = (x0, x1, z0, z1, up, hex, n = Math.max(1, Math.round((z1 - z0) / 6)), m = Math.max(1, Math.round((x1 - x0) / 7.5))) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = mix(x0, x1, j / m), c = mix(x0, x1, (j + 1) / m), p = mix(z0, z1, i / n), q = mix(z0, z1, (i + 1) / n), y = (x, z) => ground(x, z) + up; addQuad(b, [a, y(a, q), q], [c, y(c, q), q], [c, y(c, p), p], [a, y(a, p), p], jitter(b, hex, .04)); }
};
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

// Ground: the approach road from the junction, lane marks, kerbs and footways.
lay(-7.2, 7.2, -20, 58, .1, 0x4d4e52);
for (let z = -18; z < 56; z += 5) for (const x of [-3.8, 3.6]) if (Math.abs(z - 44) > 5) lay(x - .07, x + .07, z, z + 2.4, .125, 0xd6d3c8, 1, 1);
for (const x of [-.1, .1]) lay(x - .05, x + .05, 3, 40, .125, 0xb99a45);
for (let i = 0; i < 15; i++) lay(-6.9 + i * .94, -6.4 + i * .94, 43, 47, .125, 0xd8d5ca, 1, 1);
for (const s of BOTH) { const [a, c] = [s * 7.2, s * 7.45].sort((p, q) => p - q); lay(a, c, -20, 58, .2, HUE.granite); lay(...[s * 7.45, s * 9.6].sort((p, q) => p - q), 4.5, 58, .14, 0x8c867b); }
lay(-17, -12.8, -20, 58, .12, 0xa8a398); lay(-13.6, -7.45, -4, 4.4, .14, 0x9a7d6d); lay(7.45, 24, -3, 4.4, .14, 0x9a7d6d);
// Guardians: a taller and a shorter post on each side, joined by a lintel.
for (const s of BOTH) {
  guardian(s * 9.1, 0, G + 12.54, 2.6, 2.2);
  guardian(s * 12.2, -.4, G + 9.8, 1.9, 1.7);
  const x0 = Math.min(s * 10.1, s * 11.5), x1 = Math.max(s * 10.1, s * 11.5), h = G + 3.6;
  addBox(b, x0, x1, h, h + .65, -.75, .35, shade(stone, .98), 0, { bottom: true });
  addBox(b, x0, x1, h + .65, h + .83, -.9, .5, dark, 0, { bottom: true });
}
// Booth between the lanes, with a small canopy and raised arms.
{
  stoneBase(b, -3.1, -.9, 0, G + .25, -3.6, 2.2, { hex: HUE.granite, course: .5, block: 1.4 });
  const cx = -2, y0 = G + .25, y1 = y0 + 2.4, x = .8, c = -1.4, hz = 1.3;
  addBox(b, cx - x + .03, cx + x - .03, y0, y1, c - hz + .03, c + hz - .03, 0x4c5257);
  for (const [side, U, dist] of [['front', x, hz], ['back', x, hz], ['left', hz, x], ['right', hz, x]]) { const f = wallFrame(side, dist, cx, c); panel(b, f, -U, U, y0, y0 + .95, .005, 0x9b9d9c); curtainWall(b, f, -U, U, y0 + .95, y1 - .1, { cols: 2, rows: 1, lit: .7, frame: 0x6f767b, d: .005, bar: .07 }); }
  addBox(b, cx - 1.2, cx + 1.2, y1, y1 + .24, c - hz - .4, c + hz + .5, 0xd0cfca, 0, { bottom: true }); addBox(b, cx - .95, cx + .95, y1 + .24, y1 + .27, c - hz - .15, c + hz + .25, 0x6b6f72);
  for (const s of BOTH) { addBox(b, cx + s * .85 - .16, cx + s * .85 + .16, G + .25, G + 1.25, 1.1, 1.45, 0xb98a35); for (let i = 0; i < 6; i++) { const at = t => [cx + s * (.85 + t * .55), G + 1.1 + t * 3.1, 1.3]; addStrut(b, at(i / 6), at((i + 1) / 6), .045, i % 2 ? 0xa53a2c : 0xdad6cb); } }
}
// Low guard building with a dark flat roof, east of the posts, and the name wall at its end.
{
  const x0 = 14, x1 = 22.2, z0 = -2.4, z1 = 1.2, T = G + 3.3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, U = (x1 - x0) / 2, V = (z1 - z0) / 2;
  addBox(b, x0, x1, 0, T, z0, z1, 0xa9a398);
  for (const [side, w, d, n] of [['front', U, V, 5], ['back', U, V, 5], ['left', V, U, 2], ['right', V, U, 2]]) { const f = wallFrame(side, d, cx, cz); curtainWall(b, f, -w + .4, w - .4, G + .9, G + 2.7, { cols: n, rows: 1, lit: .4, d: .02 }); bar(b, f, -w, w, 0, G + .4, 0, .06, dark); }
  { const f = wallFrame('front', V, cx, cz); bar(b, f, -.6, .6, G + .1, G + 2.5, .03, .1, 0x5a6064); panel(b, f, -.5, .5, G + .2, G + 2.4, .11, 0x5f7a86); }
  addBox(b, x0 - .7, x1 + .5, T, T + .4, z0 - .6, z1 + 1.1, 0xc3c2bc, 0, { bottom: true }); addBox(b, x0 - .5, x1 + .3, T + .4, T + .44, z0 - .4, z1 + .9, 0x53565a);
  addBox(b, x0 + 1, x0 + 2.6, T + .44, T + 1.1, z0 + .4, z0 + 1.6, 0x8b8f91);
  // Two straight walls frame the court and carry the name.
  stoneBase(b, 22.7, 23.1, 0, G + 2.4, -3.2, 2.6, { hex: stone, course: .45, block: 1 });
  const f = (u, y, d = 0) => [16.4 + u, y, 4 + d];
  stoneBase(b, 13.2, 19.6, 0, G + 1.5, 3.4, 4, { hex: stone, course: .42, block: 1 });
  signText(b, f, '전남대학교', 0, G + .55, .72, { d: .03, hex: 0x3e3a34, gap: .3 });
}
// Round memorial court behind the building: pale paving, a curved wall and a bench.
{
  const c = [18.6, -5.2], R = 5.6, n = 18, P = (a, r) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], a0 = Math.PI * .97, a1 = Math.PI * 2.03, y = G + .2;
  for (let i = 0; i < n; i++) {
    const a = mix(a0, a1, i / n), e = mix(a0, a1, (i + 1) / n), q = (r, h, t) => { const p = P(t, r); return [p[0], h, p[1]]; };
    addQuad(b, [c[0], y, c[1]], q(R, y, e), q(R, y, a), [c[0], y, c[1]], jitter(b, 0xb9b09a, .05));
    addQuad(b, q(R, 0, e), q(R, 0, a), q(R, G + 2.1, a), q(R, G + 2.1, e), jitter(b, stone, .07));       // inner face
    addQuad(b, q(R + .4, 0, a), q(R + .4, 0, e), q(R + .4, G + 2.1, e), q(R + .4, G + 2.1, a), jitter(b, dark, .06));
    addQuad(b, q(R + .4, G + 2.1, a), q(R + .4, G + 2.1, e), q(R, G + 2.1, e), q(R, G + 2.1, a), shade(stone, 1.1));
    if (i > 2 && i < n - 3) { addQuad(b, q(R - .7, y, e), q(R - .7, y, a), q(R - .7, y + .45, a), q(R - .7, y + .45, e), dark); addQuad(b, q(R, y + .45, a), q(R, y + .45, e), q(R - .7, y + .45, e), q(R - .7, y + .45, a), 0x8d7a62); }
  }
  addQuad(b, [13, y, -2.4], [24.2, y, -2.4], [24.2, y, -5.2], [13, y, -5.2], 0xb2a994);
}
// 1980 uprising memorial marker by the footway: round face on a plinth, blank.
{
  const x = 18.6, z = -7, y = G + 1.75, r = .95, n = 20, p = (i, e, o) => [x + Math.cos(i / n * 2 * Math.PI) * e, y + Math.sin(i / n * 2 * Math.PI) * e, z + o];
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
// Bollards, lamp posts and clipped shrubs.
for (const s of BOTH) {
  for (let i = 0; i < 4; i++) column(b, s * (8 + i * 1.6), 4.9, ground(s * 9, 4.9) + .1, ground(s * 9, 4.9) + .95, .1, { hex: 0x8b8f91, foot: dark, sides: 8, footH: .08 });
  for (const z of [-9, 16, 36]) {
    const x = s * 8.3, y = ground(x, z);
    column(b, x, z, y + .1, y + 7, .085, { hex: 0x5a6064, foot: 0x5a6064, sides: 8, footH: .4 });
    addStrut(b, [x, y + 6.9, z], [x - s * 1.7, y + 7.25, z], .05, 0x5a6064);
    addBox(b, Math.min(x - s * 1.4, x - s * 2.1), Math.max(x - s * 1.4, x - s * 2.1), y + 7.2, y + 7.3, z - .13, z + .13, 0x5a6064);
    addBox(b, Math.min(x - s * 1.45, x - s * 2.05), Math.max(x - s * 1.45, x - s * 2.05), y + 7.17, y + 7.2, z - .1, z + .1, 0xfff0cf, GLOW, { bottom: true });
  }
}
for (let i = 0; i < 7; i++) addBlob(b, { x: 14 + i * 1.05, y: G + .5, z: 2.6, rx: .7, ry: .5, rz: .55, seed: 70 + i, shadeHex: '#2f4427', midHex: '#48623a', sunHex: '#5d7747' });
await finishModel(b, id, { fine: 1, quantum: .002 });
