// Jeju Special Self-Governing Province office, Yeon-dong. The plan and heights
// come from the building record in public/korea at 33.489 N, 126.4983 E: a 48 m
// front block 22 m high on the south side, a 60 x 33 m block 18.5 m high behind
// it and a low north porch. No public description of the facade was found, so
// storeys, fins, basalt base, entrance, planting and lighting are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, mulberry32, panel, paving, shade, startModel, steps, stoneBase } from './lib/honam-kit.mjs';
import { addBlob, addKoreanPine } from './lib/heritage-park-kit.mjs';

const b = startModel(1980, [.62, .54, .4]), id = 'civic-jeju-office';
const G = 3.5, white = 0xc2bfb5, pale = 0xaaa79d, dark = 0x474d50, glass = 0x48616b, basalt = 0x56565a, basaltL = 0x6b6a6b, alu = 0x9da4a6, stone = 0x8f8c85, roofC = 0x7f7e79;
const wall = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l;
  const f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d];
  f.L = l;
  return f;
};
const pane = (f, u0, u1, y0, y1, d, lit = .22) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x687f86, .9 + b.rng() * .2) : jitter(b, glass, .13), on ? GLOW : 0); };
// Window ribbon over a sill, with a real reveal, frames and a thin shade.
function ribbon(f, u0, u1, y0, y1, n, { sill = 1, lit = .22, deep = .28, shadeBar = true } = {}) {
  const w = (u1 - u0) / n, s = y0 + sill, t = y1 - .5;
  bar(b, f, u0, u1, y0, s, -deep, 0, white); bar(b, f, u0, u1, t, y1, -deep, 0, white);
  bar(b, f, u0, u1, s - .1, s, 0, .14, pale);
  for (let i = 0; i < n; i++) { pane(f, u0 + i * w + .05, u0 + (i + 1) * w - .05, s + .05, t - .05, -deep, lit); bar(b, f, u0 + i * w - .04, u0 + i * w + .04, s, t, -deep, -deep + .1, alu); }
  panel(b, f, u0, u1, s, t, -deep - .05, dark); panel(b, f, u0, u1, s + (t - s) * .68, s + (t - s) * .68 + .06, -deep + .06, alu);
  if (shadeBar) bar(b, f, u0, u1, t - .06, t + .04, 0, .5, white);
}
// Roughly coursed basalt facing for the ground floor.
function basaltWall(f, u0, u1, y0, y1, { h = .42, w = .95, d = .1 } = {}) {
  panel(b, f, u0, u1, y0, y1, d - .02, 0x3c3c3f);
  const rows = Math.round((y1 - y0) / h), rh = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let u = u0; u < u1 - .05;) { const e = Math.min(u1, u + w * (.65 + b.rng() * .8)); panel(b, f, u + .02, (u1 - e < .3 ? u1 : e) - .02, y0 + j * rh + .02, y0 + (j + 1) * rh - .02, d, jitter(b, b.rng() < .3 ? basaltL : basalt, .12)); u = u1 - e < .3 ? u1 : e; }
}
const flat = (x0, x1, z0, z1, y, hex = roofC) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const parapet = (f, y, h = 1.1) => { bar(b, f, -.25, f.L + .25, y, y + h, -.4, .25, white); bar(b, f, -.35, f.L + .35, y + h, y + h + .14, -.5, .38, pale); };

// 1. Front block: five storeys, vertical fins over a basalt ground floor.
const X0 = -28, X1 = 20.2, Z1 = 24.5, Z0 = 11.2, FH = 4, T = G + 4.4 + 4 * FH, C = (X0 + X1) / 2, H1 = G + 4.4;
const front = wall([X0, Z1], [X1, Z1]), W = X1 - X0, MID = 7.4, u0 = W / 2 - MID, u1 = W / 2 + MID;
for (const [a, c, n] of [[1.1, u0 - .9, 5], [u1 + .9, W - 1.1, 5]]) {
  const w = (c - a) / n;
  panel(b, front, a, c, 0, G, .1, basalt);
  basaltWall(front, a, c, G, G + 1.05); basaltWall(front, a, c, H1 - .7, H1);
  for (let i = 0; i < n; i++) { const p = a + i * w + .55, q = a + (i + 1) * w - .55; panel(b, front, p, q, G + 1.05, H1 - .7, -.3, dark); for (let k = 0; k < 2; k++) pane(front, p + k * (q - p) / 2 + .05, p + (k + 1) * (q - p) / 2 - .05, G + 1.1, H1 - .75, -.24, .35); bar(b, front, p - .06, q + .06, G + 1, G + 1.12, -.3, .2, pale);
    for (const [e, g] of [[a + i * w, p], [q, a + (i + 1) * w]]) basaltWall(front, e, g, G + 1.05, H1 - .7, { w: .5 }); for (const [e, s] of [[p, 1], [q, -1]]) { const v = [front(e, G + 1.05, .1), front(e, G + 1.05, -.3), front(e, H1 - .7, -.3), front(e, H1 - .7, .1)]; addQuad(b, ...(s > 0 ? v : v.reverse()), basalt); } addQuad(b, front(q, H1 - .7, .1), front(p, H1 - .7, .1), front(p, H1 - .7, -.3), front(q, H1 - .7, -.3), basalt); }
  bar(b, front, a - .1, c + .1, H1, H1 + .4, -.2, .75, white);
  for (let j = 0; j < 4; j++) ribbon(front, a, c, H1 + j * FH + (j ? 0 : .4), H1 + (j + 1) * FH, n * 2, { sill: j ? .95 : .55 });
  for (let i = 0; i <= n * 2; i++) { const u = a + i * w / 2; bar(b, front, u - .14, u + .14, H1 + .4, T - .1, -.28, i % 2 ? .6 : .85, white); }
}
for (const [a, c] of [[-.22, 1.1], [u0 - .9, u0], [u1, u1 + .9], [W - 1.1, W + .22]]) { bar(b, front, a, c, 0, T, -.4, 1, white); for (let y = G + 1.33; y < T - .4; y += 1.33) panel(b, front, a, c, y, y + .03, 1.005, pale); bar(b, front, a - .04, c + .04, 0, G + .8, -.3, 1.05, basaltL); }
bar(b, front, -.35, W + .35, T, T + 1.25, -.6, 1.25, white); bar(b, front, -.5, W + .5, T + 1.25, T + 1.42, -.7, 1.45, pale); addQuad(b, front(-.3, T, -.3), front(W + .3, T, -.3), front(W + .3, T, 1.2), front(-.3, T, 1.2), shade(white, .85));
for (let i = 1; i < 20; i++) panel(b, front, i * W / 20 - .015, i * W / 20 + .015, T + .05, T + 1.2, 1.255, pale);
// Tall glazed bay over the entrance, with a raised attic and a blank round relief.
curtainWall(b, front, u0, u1, H1 + 1.3, T, { cols: 10, rows: 7, glass, frame: alu, lit: .22, d: -.5, bar: .07, depth: .16 });
for (const s of [1, 2]) { const u = u0 + s * (u1 - u0) / 3; bar(b, front, u - .3, u + .3, H1 + 1.3, T, -.5, .55, white); }
addBox(b, C - MID - .9, C + MID + .9, T + 1.4, T + 3, Z0 + 5, Z1 + .9, white); addBox(b, C - MID - 1.05, C + MID + 1.05, T + 3, T + 3.16, Z0 + 4.9, Z1 + 1.1, pale);
{ const f = wall([C, Z1 + .92], [C + 1, Z1 + .92]), y = T + 2.2; for (const [R, d, hex] of [[.68, .08, alu], [.54, .12, 0x6d7a5a], [.26, .16, 0xb48a45]]) for (let i = 0; i < 18; i++) { const p = i / 18 * 6.2832, q = (i + 1) / 18 * 6.2832; addTri(b, f(0, y, d), f(Math.cos(p) * R, y + Math.sin(p) * R, d), f(Math.cos(q) * R, y + Math.sin(q) * R, d), hex); } }

// 2. Entrance: deep porch on basalt-clad columns, glass doors, steps, ramp.
const PZ = Z1 + 7.4, porch = wall([C - 9, PZ], [C + 9, PZ]);
bar(b, porch, 0, 18, H1 - .3, H1 + .75, -7.6, 0, white); bar(b, porch, -.2, 18.2, H1 + .75, H1 + .92, -7.6, .2, pale); addQuad(b, porch(0, H1 - .3, -7.4), porch(18, H1 - .3, -7.4), porch(18, H1 - .3, 0), porch(0, H1 - .3, 0), 0xb7b3a8);
for (let i = 0; i < 4; i++) for (const z of [-2.1, -5]) addBox(b, C - 6.3 + i * 4.2 - .32, C - 6.3 + i * 4.2 + .32, H1 - .36, H1 - .3, PZ + z - .32, PZ + z + .32, 0xffe9c6, GLOW, { bottom: true, top: false });
panel(b, porch, 5.4, 12.6, H1 - .06, H1 + .52, .02, 0x3f5148); for (const [p, q, y, t] of [[5.3, 12.7, H1 - .12, H1 - .06], [5.3, 12.7, H1 + .52, H1 + .58]]) bar(b, porch, p, q, y, t, 0, .07, 0x9c8a62);
for (const x of [-7.8, -2.9, 2.9, 7.8]) { const z = PZ - .95; for (const [side, d] of [[wall([C + x - .5, z + .5], [C + x + .5, z + .5]), 1], [wall([C + x + .5, z + .5], [C + x + .5, z - .5]), 1], [wall([C + x - .5, z - .5], [C + x - .5, z + .5]), 1], [wall([C + x + .5, z - .5], [C + x - .5, z - .5]), 1]]) { basaltWall(side, 0, d, G, H1 - .55, { d: 0, w: .7, h: .5 }); } addBox(b, C + x - .62, C + x + .62, H1 - .55, H1 - .3, z - .62, z + .62, white, 0, { bottom: true }); addBox(b, C + x - .6, C + x + .6, G, G + .25, z - .6, z + .6, stone); }
panel(b, front, u0, u1, G, H1 + 1.3, -1.7, dark); for (const s of BOTH) { const u = s < 0 ? u0 : u1, v = [front(u, G, .1), front(u, G, -1.7), front(u, H1, -1.7), front(u, H1, .1)]; addQuad(b, ...(s < 0 ? v : v.reverse()), white); }
curtainWall(b, front, u0, u1, G + .05, H1 - .3, { cols: 10, rows: 1, glass, frame: dark, lit: .6, d: -1.65, bar: .08, depth: .12 });
bar(b, front, W / 2 - 4.5, W / 2 + 4.5, G + 2.75, G + 3.05, -1.6, -1.2, dark);
for (let i = 0; i < 4; i++) { const u = W / 2 - 4.4 + i * 2.2; bar(b, front, u - .06, u + .06, G, G + 2.75, -1.6, -1.25, dark); panel(b, front, u + .1, u + 2.1, G + .06, G + 2.7, -1.42, i % 3 ? 0x97a7a5 : 0x5f777f, i % 3 ? GLOW : 0); bar(b, front, u + (i % 2 ? .22 : 1.92), u + (i % 2 ? .28 : 1.98), G + .9, G + 1.8, -1.42, -1.34, alu); }
bar(b, front, W / 2 + 4.34, W / 2 + 4.46, G, G + 2.75, -1.6, -1.25, dark);
addBox(b, C - 10.5, C + 10.5, 0, G - .02, Z1 - 1.7, PZ + .5, stone); paving(b, C - 10.5, C + 10.5, Z1 - 1.6, PZ + .5, G, { size: 1.05, hex: 0x97938a, bed: false });
steps(b, { u: C, w: 15.4, edge: PZ + .5, y0: G - 1.5, y1: G, n: 9, tread: .33, hex: 0x94908a, base: 0 });
for (const s of BOTH) handrail(b, [[C + s * 3.6, G, PZ + .5], [C + s * 3.6, G - 1.4, PZ + 3.4]], { h: .9, step: 1, rails: 2 });
handrail(b, [[C - 10.3, G, Z1 + .9], [C - 10.3, G, PZ + .3], [C - 8.1, G, PZ + .3]], { h: 1, step: 1.3, rails: 3 }); handrail(b, [[C + 8.1, G, PZ + .3], [C + 10.3, G, PZ + .3]], { h: 1, step: 1.1, rails: 3 });

// Sides and back of the front block.
for (const [p, q] of [[[X1, Z1], [X1, Z0]], [[X0, Z0], [X0, Z1]]]) { const f = wall(p, q); panel(b, f, 0, f.L, 0, G, .1, basalt); basaltWall(f, 0, f.L, G, H1, { h: .55, w: 1.4 }); for (const u of [3.3, 6.65, 10]) { pane(f, u - .9, u + .9, G + 1.3, H1 - .8, .13, .3); bar(b, f, u - 1, u + 1, G + 1.15, G + 1.3, .1, .26, pale); }
  panel(b, f, 0, f.L, H1, T, 0, white); for (let j = 0; j < 4; j++) { bar(b, f, 0, f.L, H1 + j * FH - .08, H1 + j * FH + .1, 0, .12, pale); for (const u of [3.3, 6.65, 10]) { pane(f, u - .9, u + .9, H1 + j * FH + 1, H1 + j * FH + 3.1, .03, .2); bar(b, f, u - 1, u + 1, H1 + j * FH + .85, H1 + j * FH + 1, 0, .18, pale); panel(b, f, u - .03, u + .03, H1 + j * FH + 1, H1 + j * FH + 3.1, .05, alu); } } parapet(f, T, 1.25); }
{ const f = wall([X1, Z0], [X0, Z0]); panel(b, f, 0, f.L, G + 15, T, 0, white); for (let i = 0; i < 12; i++) pane(f, 1.5 + i * 3.8, 4.2 + i * 3.8, T - 2.6, T - .8, .03, .1); parapet(f, T, 1.25); }
flat(X0, X1, Z0, Z1 + .4, T + .3);

// 3. Rear block, four storeys on a stone base that steps down to the west.
const RX0 = -35.3, RX1 = 24.6, RZ0 = -22.3, RT = G + 17.4, RH = 4.3;
for (const [p, q, n, tag] of [[[RX1, Z0], [RX1, RZ0], 9, 'e'], [[RX1, RZ0], [RX0, RZ0], 16, 'n'], [[RX0, RZ0], [RX0, Z0], 9, 'w'], [[RX0, Z0], [X0, Z0], 2, 's'], [[X1, Z0], [RX1, Z0], 1, 's']]) {
  const f = wall(p, q), w = f.L / n;
  for (let y = .5; y < G + .4; y += .5) panel(b, f, 0, f.L, y, y + .03, .09, 0x3c3c3f);
  for (let j = 0; j < 4; j++) ribbon(f, 0, f.L, G + .2 + j * RH, G + .2 + (j + 1) * RH, n * 2, { sill: 1.05, lit: .2, shadeBar: false, deep: .2 });
  for (let i = 0; i <= n; i++) bar(b, f, i * w - .26, i * w + .26, G + .3, RT, -.2, .3, white);
  parapet(f, RT, 1); void tag;
}
addBox(b, RX0 - .08, RX1 + .08, 0, G + .5, RZ0 - .08, Z0 + .08, basalt);
flat(RX0, RX1, RZ0, Z0, RT + .2);
// Low north porch.
{ const x0 = -10.4, x1 = 5.6, z0 = -32.6, t = G + 4; addBox(b, x0 - .06, x1 + .06, 0, G + .08, z0 - .06, RZ0, basalt); for (const x of [x0 - .06, x1 + .06]) addBox(b, x - .08, x + .08, G, G + 1, z0 + .4, RZ0, basalt); for (const [p, q] of [[[x1, RZ0], [x1, z0]], [[x0, z0], [x0, RZ0]]]) { const f = wall(p, q); curtainWall(b, f, .4, f.L - .4, G + 1, t - .3, { cols: 4, rows: 1, glass, frame: alu, lit: .3, d: .02 }); bar(b, f, 0, f.L, t - .3, t + .5, 0, .3, white); for (const u of [.2, f.L - .2]) bar(b, f, u - .2, u + .2, G, t - .3, 0, .2, white); }
  const f = wall([x1, z0], [x0, z0]); curtainWall(b, f, .4, 15.6, G + .1, t - .3, { cols: 9, rows: 1, glass, frame: alu, lit: .5, d: 0 }); bar(b, f, -.3, 16.3, t - .3, t + .5, 0, 1.2, white); for (const u of [.2, 8, 15.8]) bar(b, f, u - .2, u + .2, G, t - .3, 0, .25, white); flat(x0, x1, z0, RZ0, t + .45); }

// Roof plant, stair heads and a mast.
for (const [x, z, w, d, h] of [[-18, -8, 4.5, 3, 2.4], [6, -10, 6, 3.4, 2.2], [17, 2, 2.4, 2.4, 2.7]]) { addBox(b, x - w, x + w, RT, RT + h, z - d, z + d, pale); const f = wall([x + w, z - d], [x - w, z - d]); for (let y = RT + .5; y < RT + h - .3; y += .4) panel(b, f, .3, 2 * w - .3, y, y + .2, .03, 0x7c7f80); }

// 4. Front court: basalt planters with pines and palms, flagpoles, lamps.
function palm(x, z, y, h, seed) {
  const r = mulberry32(seed), top = [x + (r() - .5) * .5, y + h, z];
  for (let k = 0; k < 3; k++) { const p = t => [x + (top[0] - x) * t * t, y + h * t, z]; addStrut(b, p(k / 3), p((k + 1) / 3 + .01), .22 - k * .03, shade(0x75695a, .9 + k * .08)); }
  addPolyFrustum(b, { cx: top[0], cz: z, y0: y + h - .9, y1: y + h + .1, r0: .3, r1: .44, sides: 6, hex: 0x7d6a48 });
  for (let i = 0; i < 18; i++) { const a = i * 2.4 + r() * .3, up = .75 - (i / 18) * 1.7, l = 1.6 + r() * .4, d = [Math.cos(a), Math.sin(a)], n = [-d[1] * .38, d[0] * .38], o = [top[0] + d[0] * .12, top[1] + i * .006, z + d[1] * .12], m = [top[0] + d[0] * l * .55, top[1] + up * l * .55 + .13, z + d[1] * l * .55], e = [top[0] + d[0] * l, top[1] + up * l - .25, z + d[1] * l], hex = jitter(b, up > 0 ? 0x5a6f3e : 0x4f6138, .15), p = [m[0] + n[0], m[1], m[2] + n[1]], q = [m[0] - n[0], m[1], m[2] - n[1]]; addTri(b, o, p, e, hex); addTri(b, o, e, q, hex); addTri(b, o, e, p, 0x5c6d3c); addTri(b, o, q, e, 0x5c6d3c); }
}
let seed = 9;
for (const [x0, x1, s] of [[-17.5, -15, -1], [7.4, 19.6, 1]]) {
  const z0 = Z1 + 3, z1 = Z1 + 7.6; if (s < 0) continue;
  stoneBase(b, x0, x1, 0, G - .2, z0, z1, { course: .4, block: .8, hex: basaltL, cap: .14 }); addBox(b, x0 + .35, x1 - .35, G - .2, G - .14, z0 + .35, z1 - .35, 0x4f5c39);
  addKoreanPine(b, { x: x0 + 2.4, y: G - .2, z: z0 + 2.3, scale: .95, seed: 41 }); palm(x0 + 6.3, z0 + 2.4, G - .2, 6.6, 12); palm(x0 + 9.9, z0 + 2.1, G - .2, 7.4, 19);
  for (let k = 0; k < 5; k++) addBlob(b, { x: x0 + 1.3 + k * 2.4, y: G + .1, z: z1 - 1.1 - (k % 2) * .4, rx: .8 - (k % 3) * .12, ry: .42 - (k % 2) * .08, rz: .62, midHex: k % 2 ? 0x4c613f : 0x5c7044, jit: .3, sub: 0, seed: seed += 5 });
}
await finishModel(b, id, { quantum: .002, fine: 1.3 });
