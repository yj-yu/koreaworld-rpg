// Jeju International Airport passenger terminal, the central block between the
// two concourses drawn by public/airports/render.js. Arrivals doors at the
// ground, a departures deck above the kerb and a white undulating roof.
// Frontage, levels, wave and height are estimates kept inside the former
// envelope (canopy to z = 29.6, deck soffit 4.5 m above ground).
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { hareubang, lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(370, [.62, .56, .44]), id = 'jeju-airport-terminal', G = 1;
const X = 74, Z = 20.4, D = 6.3, W = 16.2, white = 0xd3d6d5, pale = 0xbfc5c6, glass = 0x35525f;
const wave = x => { const u = Math.max(-1, Math.min(1, x / 76)); return 17.4 + 4.95 * Math.cos(u * Math.PI / 2) + 1.45 * Math.cos(u * Math.PI * 2.5); };
const front = wallFrame('front', Z), rear = wallFrame('back', Z);

addBox(b, -X, X, 0, G + .12, -Z, Z + .4, 0x6f7172);
addBox(b, -X + .3, X - .3, G, W, -Z + .5, Z - 1.6, 0x465560);
// Arrivals level: set back 1.4 m between basalt-clad piers.
const lobby = wallFrame('front', Z - 1.4), bays = 16, bw = 2 * (X - 2) / bays;
addBox(b, -X, X, G + .1, G + .14, Z - 1.5, Z + .4, 0x8d8c88);
for (let i = 0; i <= bays; i++) {
  const u = -X + 2 + i * bw;
  bar(b, front, u - .75, u + .75, G, D - .8, -1.4, 0, 0x55534f);
  lavaFace(b, front, u - .73, u + .73, G + .05, D - .85, .03, { course: .42, size: .8 });
}
for (let i = 0; i < bays; i++) {
  const u0 = -X + 2.8 + i * bw, u1 = u0 + bw - 1.6, m = (u0 + u1) / 2, door = i % 3 === 1;
  if (!door) { curtainWall(b, lobby, u0, u1, G + .1, D - .8, { cols: 5, rows: 2, glass, lit: .4, depth: .1, frame: 0x7c868b }); continue; }
  // Sliding doors in a projecting lit portal.
  for (const s of BOTH) curtainWall(b, lobby, s < 0 ? u0 : m + 2.4, s < 0 ? m - 2.4 : u1, G + .1, D - .8, { cols: 1, rows: 2, glass, lit: 1, depth: .1, frame: 0x7c868b });
  bar(b, lobby, m - 2.5, m + 2.5, G + 2.75, G + 3.25, 0, 1.15, pale);
  panel(b, lobby, m - 2.35, m + 2.35, G + 2.83, G + 3.17, 1.17, 0x4d7f9c, GLOW);
  for (const k of [-2.4, 2.24]) bar(b, lobby, m + k, m + k + .16, G + .1, G + 2.75, 0, 1.1, 0x8d9499);
  for (let k = 0; k < 4; k++) {
    const a = m - 2.2 + k * 1.1;
    panel(b, lobby, a + .05, a + 1.05, G + .16, G + 2.65, .05, k % 3 ? 0x8aa3a8 : 0x4d6a75, k % 3 ? GLOW : 0);
    for (const u of [a, a + 1.02]) bar(b, lobby, u, u + .07, G + .1, G + 2.75, .04, .13, HUE.steel);
    bar(b, lobby, a, a + 1.1, G + .1, G + .22, .04, .12, HUE.steel);
  }
  panel(b, lobby, m - 2.4, m + 2.4, G + 3.25, D - .8, .02, 0x5d6b72);
  addBox(b, m - 2.2, m + 2.2, G + .14, G + .155, Z - 1.1, Z + .3, 0x4a4b4d);
}
// Departures deck over the arrivals kerb.
const edge = 29.4;
addBox(b, -X, X, D - .8, D - .1, Z - 1.4, edge, 0xaaa9a4, 0, { bottom: true });
addBox(b, -X, X, D - .1, D, Z, Z + 3.4, 0x9a9890);
addBox(b, -X, X, D - .1, D - .06, Z + 3.4, edge - .3, 0x5b5d60);
for (let u = -70; u < 71; u += 5) addBox(b, u - .07, u + 2.6, D - .055, D - .045, 26.4, 26.52, 0xc9c7bd);
addBox(b, -X, X, D - .1, D + .32, edge - .3, edge, 0xb7b5ae);
handrail(b, [[-X, D + .3, edge - .15], [X, D + .3, edge - .15]], { h: .75, step: 2.2, rails: 2 });
panel(b, wallFrame('front', edge), -X, X, D - .62, D - .5, .01, 0xdcd3b4, GLOW);
for (let i = 0; i <= bays; i += 2) {
  const u = -X + 2 + i * bw;
  addPolyFrustum(b, { cx: u, cz: 26.3, y0: 0, y1: D - 1.3, r0: .42, r1: .42, sides: 12, hex: 0xb1afa8 });
  addPolyFrustum(b, { cx: u, cz: 26.3, y0: D - 1.3, y1: D - .8, r0: .42, r1: 1.05, sides: 12, hex: 0xb1afa8 });
  addPolyFrustum(b, { cx: u, cz: 26.3, y0: G, y1: G + 1, r0: .47, r1: .47, sides: 12, hex: 0xb29a48 });
}
for (let u = -69; u <= 70; u += 6) addBox(b, u - .8, u + .8, D - .84, D - .8, 23.6, 23.9, 0xf0e5c4, GLOW, { bottom: true });
// Raised arrivals walk, tactile strip, benches, bollards and the trolley bay.
addBox(b, -X, X, 0, G + .12, Z + .4, 24.9, 0x8b8a85);
addBox(b, -X, X, 0, G + .14, 24.9, 25.1, 0xa8a59d);
for (let u = -72; u < 72; u += 6) addBox(b, u + .05, u + 5.95, G + .12, G + .13, 24.2, 24.5, 0xb09646);
for (let u = -66; u <= 66; u += 6.6) addPolyFrustum(b, { cx: u, cz: 24.75, y0: G + .1, y1: G + .95, r0: .075, r1: .07, sides: 6, hex: 0x73797c });
for (const u of [-58, -22, 22, 58]) {
  addBox(b, u - 1.4, u + 1.4, G + .5, G + .58, 21.1, 21.6, 0x76604a); for (const k of [-1.1, 1.1]) addBox(b, u + k - .05, u + k + .05, G + .1, G + .5, 21.15, 21.55, 0x50565a);
  for (let k = 0; k < 6; k++) { const x = u + 4 + k * .34; addBox(b, x, x + .06, G + .35, G + .42, 21, 21.7, HUE.steel); addBox(b, x, x + .3, G + .95, G + 1, 21.66, 21.72, HUE.steel); for (const z of [21.05, 21.68]) addStrut(b, [x + .15, G + .12, z], [x + .15, G + (z > 21.4 ? .98 : .6), z], .02, HUE.steel); }
}
for (const s of BOTH) hareubang(b, s * 8.2, 22.6, G + .12, 1.15);
// Departures hall: tall glass between white fins, with entrance vestibules.
// The lit concourse shows through the lower panes, the upper ones stay dark.
for (const [y0, y1, lit] of [[D, 10.45, .72], [10.45, 14.6, .05]]) curtainWall(b, front, -X, X, y0, y1, { cols: 74, rows: 2, glass, lit, frame: 0x87939a, depth: .12, bar: .055 });
bar(b, front, -X, X, 14.6, W, 0, .22, pale);
for (let i = 0; i <= bays; i++) {
  const u = -X + 2 + i * bw, top = wave(u) - .9;
  bar(b, front, u - .16, u + .16, D, top, .1, .95, white);
  bar(b, rear, u - .22, u + .22, G, top, 0, .5, 0xa9b0b2);
  // Forked struts carry the eave over the set-down lane.
  if (i % 2 === 0) {
    addPolyFrustum(b, { cx: u, cz: 24.2, y0: D - .1, y1: D + 5.4, r0: .24, r1: .19, sides: 8, hex: white });
    for (const k of [-3, 0, 3]) for (const z of [22.2, 26]) addStrut(b, [u, D + 5.2, 24.2], [Math.max(-75, Math.min(75, u + k)), wave(u + k) - .75, z], .1, white);
  }
}
for (const c of [-49.5, -22.5, 0, 22.5, 49.5]) {
  const f = wallFrame('front', Z, c);
  bar(b, f, -3.4, 3.4, D, D + 3.3, 0, 2.2, 0x66777f);
  curtainWall(b, wallFrame('front', Z + 2.2, c), -3.4, 3.4, D, D + 3.1, { cols: 6, rows: 1, glass: 0x4f6b76, lit: .7, depth: .06, frame: HUE.steel });
  bar(b, f, -3.8, 3.8, D + 3.1, D + 3.6, 0, 2.9, white);
  panel(b, f, -3, 3, D + 3.17, D + 3.53, 2.92, 0x4d7f9c, GLOW);
}
// Clerestory follows the wave on both sides; the ends are closed in metal.
const n = 72, step = 2 * X / n;
for (let i = 0; i < n; i++) {
  const u0 = -X + i * step, u1 = u0 + step, t0 = wave(u0) - .7, t1 = wave(u1) - .7;
  for (const s of BOTH) {
    const f = s > 0 ? front : rear, q = [f(s * u0, W, .02), f(s * u1, W, .02), f(s * u1, t1, .02), f(s * u0, t0, .02)], on = b.rng() < .06;
    addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), on ? shade(HUE.glassPale, .9) : jitter(b, glass, .2), on ? GLOW : 0);
    bar(b, f, s * u0 - .04, s * u0 + .04, W, t0, .02, .12, 0x87939a);
  }
}
for (const s of ['left', 'right']) { const f = wallFrame(s, X); panel(b, f, -Z, Z, G, wave(X) - .5, .01, 0x98a0a3); for (let y = 4; y < 17; y += 2.1) bar(b, f, -Z, Z, y, y + .08, 0, .06, 0x7f888b); }
// Apron side: service doors below, holding-room glass above.
for (const [y0, y1, rows, lit] of [[D, 9, 1, .75], [9, 14.6, 2, .05]]) curtainWall(b, rear, -X, X, y0, y1, { cols: 50, rows, glass, lit, frame: 0x87939a, depth: .1 });
bar(b, rear, -X, X, 14.6, W, 0, .22, pale); panel(b, rear, -X, X, G, D, .02, 0x85898a); bar(b, rear, -X, X, D - .5, D, 0, .3, pale);
for (let i = 0; i < bays; i++) { const u = -X + 2 + (i + .5) * bw; panel(b, rear, u - 2, u + 2, G + .1, G + 3.4, .04, i % 4 ? 0x5a656a : 0xd0bd8c, i % 4 ? 0 : GLOW); for (let y = G + .6; y < G + 3.3; y += .55) bar(b, rear, u - 2, u + 2, y, y + .06, .04, .08, 0x70797c); }
// White standing-seam roof with a thin upturned kerb eave.
const RX = 76, zs = [-24.6, -21.5, -12, 0, 12, 21, 27.2], lift = [.1, 0, .35, .5, .35, .05, .55], rn = 76, rs = 2 * RX / rn;
const P = (x, k, d = 0) => [x, wave(x) - .5 + lift[k] - d, zs[k]];
for (let i = 0; i < rn; i++) {
  const x0 = -RX + i * rs, x1 = x0 + rs, c = jitter(b, 0xcdd2d2, .025), last = zs.length - 1;
  for (let k = 0; k < last; k++) {
    addQuad(b, P(x0, k + 1), P(x1, k + 1), P(x1, k), P(x0, k), c);
    if (k < 1 || k === last - 1) addQuad(b, P(x0, k, .5), P(x1, k, .5), P(x1, k + 1, .35), P(x0, k + 1, .35), 0xb4babb);
    const a = P(x0, k), e = P(x0, k + 1), up = v => [v[0], v[1] + .09, v[2]];
    if (i) { addQuad(b, [a[0] - .05, a[1], a[2]], [e[0] - .05, e[1], e[2]], up(e), up(a), 0xaab2b4); addQuad(b, [e[0] + .05, e[1], e[2]], [a[0] + .05, a[1], a[2]], up(a), up(e), 0xb9c0c1); }
  }
  addQuad(b, P(x0, last, .42), P(x1, last, .42), P(x1, last), P(x0, last), white);
  const g = v => [v[0], v[1], v[2] + .02];
  addQuad(b, g(P(x0, last, .34)), g(P(x1, last, .34)), g(P(x1, last, .22)), g(P(x0, last, .22)), 0xcfdcdf, GLOW);
  addQuad(b, P(x1, 0, .5), P(x0, 0, .5), P(x0, 0), P(x1, 0), pale);
}
for (const s of BOTH) for (let k = 0; k < zs.length - 1; k++) { const q = [P(s * RX, k, .5), P(s * RX, k, 0), P(s * RX, k + 1, 0), P(s * RX, k + 1, .4)]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); }
// Plant and rooflights along the crown.
for (let i = 0; i < 9; i++) { const u = -56 + i * 14; if (Math.abs(u) < 8) continue; const y = wave(u); addBox(b, u - 2.6, u + 2.6, y - .8, y + .45, -7.5, -4.2, 0xaeb4b5); addBox(b, u - 2.3, u + 2.3, y + .45, y + .5, -7.2, -4.5, 0x506a76); }
await finishModel(b, id, { quantum: .004, skirt: { boxes: [[-75.8, 75.8, -20.8, 20.2]], depth: 5, hex: 0xb7b4ad } });
