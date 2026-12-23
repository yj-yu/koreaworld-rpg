// Jeonnam Museum of Art, Gwangyang (2021, on the old railway station site).
// A long glass building whose front leans back: a regular grid of blue-grey
// panes with thin dark joints and small white boxes set in diagonal rows. One
// gap opens between the two volumes; the right one is cut on a slant, so the
// recess above the entrance is a tall triangle. Plan on the mapped outline;
// the sides, the back, the roof and all heights are estimates.
// Local axes: front +Z (north west). Pivot ground is y = 1.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2021, [.34, .31, .24]), id = 'gwangyang-jeonnam-art-museum';
const F = 1.95, T = 17.2, X = 43, BACK = -9.2, Z0 = 13.8, Z1 = 8.6, ROWS = 13;
const glass = 0x5d7789, joint = 0x222c33, white = 0xdcdedd, grey = 0x9aa5ab;
const L1 = -21, edge = t => -11 - 7 * t;                       // straight edge, slanted edge
const zf = t => Z0 + (Z1 - Z0) * t, yf = t => F + (T - F) * t;
const mix = (p, q, t) => p + (q - p) * t;

// Panes laid just in front of a dark sheet, so the joints need no geometry.
// at(u, t, d) maps onto the wall; lo(t) and hi(t) are its ends.
function grid(at, lo, hi, cols, rows, gain = 1, night = 0) {
  addQuad(b, at(lo(0), 0, 0), at(hi(0), 0, 0), at(hi(1), 1, 0), at(lo(1), 1, 0), joint);
  const a = Math.min(lo(0), lo(1)), w = (Math.max(hi(0), hi(1)) - a) / cols, j = .035;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const t0 = r / rows + .0025, t1 = (r + 1) / rows - .0025, p = a + i * w + j, q = p + w - 2 * j;
    const l = t => Math.min(q, Math.max(p, lo(t) + j)), h = t => Math.max(p, Math.min(q, hi(t) - j));
    const hex = shade(glass, gain * (.86 + .22 * r / rows) * (.94 + b.rng() * .12)), lit = b.rng() < night ? GLOW : 0;
    // A slanted end cuts the pane: split it where the end meets its sides.
    const cuts = [t0, t1]; for (const [g, o] of [[lo, j], [hi, -j]]) for (const v of [p, q]) { const t = (v - o - g(0)) / (g(1) - g(0)); if (t > t0 + .001 && t < t1 - .001) cuts.push(t); }
    cuts.sort((m, n) => m - n);
    for (let k = 1; k < cuts.length; k++) { const m = cuts[k - 1], n = cuts[k]; if (h(m) - l(m) > .02 || h(n) - l(n) > .02) addQuad(b, at(l(m), m, .03), at(h(m), m, .03), at(h(n), n, .03), at(l(n), n, .03), hex, lit); }
  }
}
const front = (u, t, d) => [u, yf(t) + d * .32, zf(t) + d * .95];

// Plinth, front skins and the white boxes.
addBox(b, -X, X, 0, F, BACK, Z0, 0x8b8c89);
addQuad(b, [-X, F + .01, Z0 + .02], [X, F + .01, Z0 + .02], [X, F + .01, Z1], [-X, F + .01, Z1], 0x767977);
grid(front, () => -X, () => L1, 14, ROWS);
grid(front, edge, () => X, 40, ROWS);
for (let r = 0; r < 5; r++) for (let u = -X + (r % 2 ? 4.6 : 1.57); u < X - .5; u += 6.28) {
  const t = .955 - r * .185, s = .45 / (T - F), v = u;
  if (v > L1 - .5 && v < edge(t - s) + 1) continue;
  const p = (a, k, d) => front(v + a * .2, t + k * s, d), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  addQuad(b, ...c.map(([a, k]) => p(a, k, .42)), white);
  for (let i = 0; i < 4; i++) { const m = c[i], n = c[(i + 1) % 4]; addQuad(b, p(...m, .03), p(...n, .03), p(...n, .42), p(...m, .42), shade(white, i === 2 ? 1 : .8)); }
}

// Ends, back and roof.
const D = Z0 - BACK, end = s => (u, t, d) => [s * (X + d), yf(t), s > 0 ? Z0 - u : BACK + u];
grid(end(1), t => Z0 - zf(t), () => D, 14, ROWS, .92);
grid(end(-1), () => 0, t => zf(t) - BACK, 14, ROWS, .92);
grid((u, t, d) => [-u, yf(t), BACK - d], () => -X, () => X, 38, 7, .9, .1);
for (const [x0, x1, z] of [[-X, X, 7.6], [-X, L1, Z1], [edge(1), X, Z1]]) addQuad(b, [x0, T, z], [x1, T, z], [x1, T, z === Z1 ? 7.6 : BACK], [x0, T, z === Z1 ? 7.6 : BACK], 0xb9bcba);
addQuad(b, [-X + .4, T + .02, -1], [X - .4, T + .02, -1], [X - .4, T + .02, BACK + .4], [-X + .4, T + .02, BACK + .4], 0x8f8f8c);
for (const [x0, x1, z0, z1] of [[-X, L1, Z1 - .3, Z1], [edge(1), X, Z1 - .3, Z1], [-X, X, BACK, BACK + .3], [-X, -X + .3, BACK, Z1], [X - .3, X, BACK, Z1]]) addBox(b, x0, x1, T, T + .16, z0, z1, 0x59646a);
for (const [x0, x1] of [[-38, -24.5], [4, 18], [25, 36]]) { addBox(b, x0, x1, T, T + .75, -6.4, 4.6, 0x6b7376); addBox(b, x0 + .3, x1 - .3, T + .75, T + .8, -6.1, 4.3, 0xa3a7a6); }
for (const [x, h] of [[-34, 2.6], [-26, 2.6], [-10, 4], [0, 2.4]]) addStrut(b, [x, T, 5.4], [x, T + h, 5.4], .035, 0x4a5256);

// The recess: glass set back, two reveals and the slanted shadow side.
const RZ = 7.6, RT = .965, rec = (u, t, d) => [u, F + (T - F) * RT * t, RZ + d];
panel(b, wallFrame('front', RZ), L1, edge(1), F + (T - F) * RT, T + .16, .02, 0x59646a);
grid(rec, () => L1, () => edge(0), 5, ROWS, 1.12, .6);
for (let r = 0; r < 6; r++) {
  const t0 = r / 6, t1 = (r + 1) / 6, tone = shade(glass, .42 + .05 * r);
  addQuad(b, [L1, yf(t0), zf(t0)], [L1, yf(t0), RZ], [L1, yf(t1), RZ], [L1, yf(t1), zf(t1)], shade(glass, .7 + .04 * r));
  addQuad(b, [edge(t0), yf(t0), RZ], [edge(t0), yf(t0), zf(t0)], [edge(t1), yf(t1), zf(t1)], [edge(t1), yf(t1), RZ], tone);
}

// Entrance: a pale box canopy with the name over glazed doors.
const f = wallFrame('front', 0), E = [-20.2, -12.6], dz = 11.6, cz = 13.9;
bar(b, f, E[0], E[1], F + 3, F + 3.8, RZ, cz, grey);
bar(b, f, E[0], E[0] + .35, F, F + 3, RZ, cz, shade(grey, .92));
for (let i = 0; i < 6; i++) {
  const w = (E[1] - E[0] - .35) / 6, a = E[0] + .35 + i * w;
  panel(b, f, a + .05, a + w - .05, F + .05, F + 2.95, dz, i > 1 ? 0xa9b8b8 : 0x7b919b, GLOW);
  bar(b, f, a - .05, a + .05, F, F + 3, dz, dz + .12, 0xb4babb);
  if (i > 1) { bar(b, f, a, a + w, F + 2.35, F + 2.45, dz, dz + .1, 0xb4babb); bar(b, f, a + (i % 2 ? .14 : w - .2), a + (i % 2 ? .2 : w - .14), F + .9, F + 1.7, dz + .02, dz + .12, 0xd8dcdc); }
}
signText(b, f, '전남도립미술관', (E[0] + E[1]) / 2 + .1, F + 3.18, .5, { d: cz + .02, hex: 0xf4f5f4, w: .1, gap: .16 });

// Forecourt: a paved walk along the glass, lawns, the name wall and chairs.
const P = F + .02;
addBox(b, -X, X, 0, F, Z0, 16.2, 0x8a8984); paving(b, -X, X, Z0 + .02, 16.2, P, { size: 2.4, hex: 0xb3b0a8, bed: false });
// Plaza and lawns climb with the ground towards the street.
const up = (k, z) => F + .04 + k * (z - 16.2);
function bed(x0, x1, k, nx, nz, hex, side, gap) {
  const y = up(k, 25); panel(b, wallFrame('front', 25), x0, x1, 0, y, 0, side);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q = [[x, 0, 25], [x, 0, 16.2], [x, up(k, 16.2), 16.2], [x, y, 25]]; addQuad(b, ...(s < 0 ? q.reverse() : q), side); }
  addQuad(b, [x0, y - .015, 25], [x1, y - .015, 25], [x1, up(k, 16.2) - .015, 16.2], [x0, up(k, 16.2) - .015, 16.2], shade(side, .7));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const w = (x1 - x0) / nx, d = 8.8 / nz, a = x0 + i * w + gap, c = a + w - 2 * gap, z = 16.2 + j * d + gap, e = z + d - 2 * gap; addQuad(b, [a, up(k, e), e], [c, up(k, e), e], [c, up(k, z), z], [a, up(k, z), z], jitter(b, hex, .06)); }
}
bed(-21, -8, .06, 6, 4, 0xaaa79f, 0x8a8984, .02);
bed(-X, -21.1, .1, 7, 2, 0x7a8a58, 0x6c7a50, 0); bed(-7.9, 14, .03, 7, 2, 0x7a8a58, 0x6c7a50, 0);
addBox(b, -31, -25.4, F, F + 3.2, 22, 22.45, 0xe4e4e0);
signText(b, wallFrame('front', 22.45), '전남도립미술관', -27.3, F + 2.1, .36, { d: .02, hex: 0x3b4245, w: .1, gap: .14 });
for (const [x, z, h] of [[-41.6, 23, 6.4], [-38, 20.4, 5.6], [-34.4, 19.4, 4.6], [-32, 18.6, 4.9], [-29, 18, 4.4], [-25, 18, 4.3], [-22.8, 18.6, 4]]) {
  const F = up(.1, z) - .1;
  addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .5, r0: .12, r1: .1, sides: 5, hex: 0x5b4a3b });
  for (const [k0, k1, r0, r1] of [[.06, .3, .085, .13], [.3, .55, .13, .108], [.55, .8, .108, .062], [.8, 1, .062, .004]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + h * k0, y1: F + h * k1, r0: h * r0, r1: h * r1, sides: 9, hex: jitter(b, k0 < .3 ? 0x33483a : 0x3c5443, .1) });
}
for (const [x, z, s] of [[-6.5, 19, 1], [-4.9, 19.6, -1], [-3, 18.4, 1], [-1.3, 19, -1], [.6, 18.6, 1]]) {
  const F = up(.03, z) - .05;
  addBox(b, x - .28, x + .28, F + .42, F + .47, z - .28, z + .28, white); addBox(b, x + s * .26 - .02, x + s * .26 + .02, F + .47, F + .92, z - .28, z + .28, white);
  for (const i of BOTH) for (const j of BOTH) addStrut(b, [x + i * .25, F + .05, z + j * .25], [x + i * .25, F + .42, z + j * .25], .02, white);
}
await finishModel(b, id, { fine: 1, quantum: .002 });
