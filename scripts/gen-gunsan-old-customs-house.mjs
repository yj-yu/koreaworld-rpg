// Former Gunsan Customs House main building (1908), now a small customs museum.
// A visitor photograph gives the middle of the front: a granite porch with rough
// corner stones, a low arch and a sky blue double door, two blue sash windows on
// each side in red brick, a white moulding under a granite parapet, a flat strip
// behind it, a blue clerestory between brick cheeks with stepped granite copings
// and ball finials, a small granite gable and a steep slate roof with brown metal
// hips. The Encyclopedia of Korean Culture adds the mix of hipped roof and gables,
// the low gables at both ends of the back and the roofed rear porch. The plan is
// the mapped outline of 19.2 by 13.4 m. End pavilions, turrets, side and rear
// windows and all heights are estimated. Ground at the pivot is y = 1.1.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, jitter, panel, shade, startModel, steps, stoneBase, finishModel, wallFrame } from './lib/honam-kit.mjs';
import { archHole, brickWall, slateFace } from './lib/brick-heritage-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1908), id = 'gunsan-old-customs-house';
const BRICK = 0x7f4238, STONE = 0x9f998c, SLATE = 0x49525f, BROWN = 0x5a4543, WHITE = 0xcfcdc6, BLUE = 0x7eacbf, SKY = 0x5795ad, PANE = 0x3d4a50, COPPER = 0x5c746c;
const X = 9.2, Z = 5.9, G = 1.1, P = 1.75, BR = 4.35, EV = 4.75, TOP = 4.95, R = 9.6, RX = 2.8, RZ = -.6, C = 4.95, CZ = 2.6;

stoneBase(b, -X - .1, X + .1, 0, P, -Z - .1, Z + .1, { course: .58, block: 1.2, hex: STONE });
addBox(b, -X + .3, X - .3, P, BR, -Z + .3, Z - .3, 0x3f3331);
// Pair of blue sashes: two panes over a transom, three rows below.
const WW = 1.42, WH = 1.64, WY = 2.42, hole = u => [u - WW / 2, u + WW / 2, WY, WY + WH];
function sash(f, u, { lit = false, y = WY, w = WW, h = WH } = {}) {
  const a = u - w / 2, c = u + w / 2, t = y + h * .73, d = -.1;
  panel(b, f, a, c, y, y + h, d, lit ? 0x56625f : jitter(b, PANE, .15), lit ? GLOW : 0);
  for (const [p, q, r, s] of [[a, c, y, y + .07], [a, c, y + h - .07, y + h], [a, a + .07, y, y + h], [c - .07, c, y, y + h], [u - .06, u + .06, y, y + h], [a, c, t - .04, t + .04]]) bar(b, f, p, q, r, s, d, .03, BLUE);
  for (const k of BOTH) panel(b, f, u + k * w / 4 - .015, u + k * w / 4 + .015, y, y + h, d + .02, BLUE);
  for (const v of [.243, .486]) panel(b, f, a, c, y + h * v - .015, y + h * v + .015, d + .025, BLUE);
  for (const k of BOTH) { const e = u + k * w / 2; addQuad(b, ...(k > 0 ? [f(e, y, 0), f(e, y, d), f(e, y + h, d), f(e, y + h, 0)].reverse() : [f(e, y, 0), f(e, y, d), f(e, y + h, d), f(e, y + h, 0)]), shade(BRICK, .7)); }
  bar(b, f, a - .06, c + .06, y - .1, y, -.1, .07, shade(BRICK, .85));
}
function wall(f, u0, u1, us, holes = []) {
  brickWall(b, f, u0, u1, P, BR, { hex: BRICK, row: .33, run: 2.2, holes: [...us.map(hole), ...holes] });
  us.forEach((u, i) => sash(f, u, { lit: i % 2 === 0 })); bar(b, f, u0, u1, BR - .26, BR - .19, 0, .03, shade(BRICK, 1.15));
}
const front = wallFrame('front', Z), back = wallFrame('back', Z), pav = wallFrame('front', Z + .2);
// Centre: flat strip with white moulding and granite parapet.
for (const s of BOTH) {
  wall(front, s < 0 ? -C : 1.7, s < 0 ? -1.7 : C, [2.45, 4.08].map(u => s * u));
  bar(b, front, s < 0 ? -C : 1.7, s < 0 ? -1.7 : C, BR, BR + .3, 0, .1, WHITE); bar(b, front, s < 0 ? -C : 1.7, s < 0 ? -1.7 : C, BR + .15, BR + .3, .1, .2, WHITE);
  bar(b, front, s < 0 ? -C : 1.4, s < 0 ? -1.4 : C, BR + .3, TOP, -.35, .26, STONE); panel(b, wallFrame('back', -Z + .35), s < 0 ? 1.4 : -C, s < 0 ? C : -1.4, BR + .3, TOP, 0, shade(STONE, .8));
  bar(b, front, s * 1.79 - .06, s * 1.79 + .06, G - .1, BR + .1, .02, .14, BROWN); bar(b, front, s * 1.86 - .12, s * 1.86 + .12, BR, BR + .85, .24, .4, BROWN);
}
addQuad(b, [-C, BR + .32, Z], [C, BR + .32, Z], [C, BR + .42, CZ], [-C, BR + .42, CZ], 0x6d7568);
// Blue clerestory under the main eave, with small windows and panelled boards.
{ const f = wallFrame('front', CZ), y = BR + .4, t = 6; panel(b, f, -C, C, y, t + .3, 0, shade(SKY, .72)); bar(b, f, -C, C, t - .42, t - .3, 0, .12, SKY);
  for (const s of BOTH) for (const [u, w, win] of [[2.05, .8, 1], [3.1, .95, 0], [4.25, .95, 1]]) { const c = s * u; if (win) { panel(b, f, c - w / 2, c + w / 2, y + .1, t - .46, .03, 0x5d5148, GLOW); for (const [p, q, r, v] of [[c - w / 2, c + w / 2, 5.27, 5.31], [c - .02, c + .02, y + .1, t - .46]]) panel(b, f, p, q, r, v, .045, BLUE); } else { panel(b, f, c - w / 2, c + w / 2, y + .1, t - .46, .03, SKY); panel(b, f, c - .14, c + .14, 5.12, 5.4, .05, STONE); panel(b, f, c - .06, c + .06, 5.2, 5.32, .06, 0x2b2c2c); }
    bar(b, f, c + s * w / 2 - .06, c + s * w / 2 + .06, y, t - .42, 0, .1, BLUE); }
  for (let i = 0; i < 8; i++) { const u = -4.6 + i * 9.2 / 7; if (Math.abs(u) > 1.5) bar(b, f, u - .05, u + .05, t - .3, t + .15, .1, .42, SKY); } }

// End pavilions: brick front with two windows, granite gable, gabled roof running back.
const PX = 7.1, PW = 2.15, GT = 6.75, gable = (f, u0, apex, low) => { const h = v => apex - Math.abs(v) / PW * (apex - low); for (const k of BOTH) { const q = [f(u0, low, .02), f(u0 + k * PW, low, .02), f(u0, apex, .02)]; addTri(b, ...(k > 0 ? q : [q[1], q[0], q[2]]), shade(STONE, 1.02)); for (let i = 0; i < 4; i++) { const v0 = k * PW * 1.09 * i / 4, v1 = k * PW * 1.09 * (i + 1) / 4, [p, q2] = k > 0 ? [v0, v1] : [v1, v0], H = v => h(v), c = shade(STONE, .94 + i % 2 * .08); addQuad(b, f(u0 + p, H(p), .16), f(u0 + q2, H(q2), .16), f(u0 + q2, H(q2) + .26, .16), f(u0 + p, H(p) + .26, .16), c); addQuad(b, f(u0 + p, H(p) + .26, .16), f(u0 + q2, H(q2) + .26, .16), f(u0 + q2, H(q2) + .26, -.3), f(u0 + p, H(p) + .26, -.3), c); addQuad(b, f(u0 + q2, H(q2) + .26, -.3), f(u0 + p, H(p) + .26, -.3), f(u0 + p, H(p), -.3), f(u0 + q2, H(q2), -.3), shade(c, .8)); } }
  bar(b, f, u0 - .15, u0 + .15, apex + .2, apex + .55, -.28, .14, STONE); const n = 6, r = .34, y = low + .42; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, e = Math.PI * (i + 1) / n, p = (g, k, d) => f(u0 + Math.cos(g) * r * k, y + Math.sin(g) * r * k, d); addTri(b, f(u0, y, .04), p(a, 1, .04), p(e, 1, .04), PANE); addQuad(b, p(a, 1, .07), p(a, 1.55, .07), p(e, 1.55, .07), p(e, 1, .07), shade(STONE, .85 + i % 2 * .12)); } };
for (const s of BOTH) {
  const u0 = s * PX, a = Math.min(s * C, s * X), c = Math.max(s * C, s * X);
  wall(pav, a, c, [u0 - .9, u0 + .9]); bar(b, pav, a, c, BR, BR + .3, 0, .1, WHITE); bar(b, pav, a - .08, c + .08, BR + .3, TOP - .1, -.2, .2, STONE); gable(pav, u0, GT, TOP - .1);
  for (const v of [a + .2, c - .2]) for (let i = 0; i < 6; i++) bar(b, pav, v - (i % 2 ? .13 : .2), v + (i % 2 ? .13 : .2), P + i * .433, P + (i + 1) * .433 - .02, 0, .05, jitter(b, STONE, .07));
  addQuad(b, ...(s > 0 ? [[C, P, Z + .2], [C, P, Z], [C, BR, Z], [C, BR, Z + .2]].reverse() : [[-C, P, Z + .2], [-C, P, Z], [-C, BR, Z], [-C, BR, Z + .2]]), BRICK);
  for (const k of BOTH) slateFace(b, [u0 + k * (PW + .12), TOP - .2, Z + .05], [u0 + k * (PW + .12), TOP - .2, 1.8], [u0, GT, 1.8], [u0, GT, Z + .05], { rows: 5, tile: .9, hex: SLATE });
  addStrut(b, [u0, GT + .04, Z], [u0, GT + .04, 2.4], .07, BROWN);
  // Low gables at both ends of the back.
  gable(back, -u0, 6.3, TOP - .1); bar(b, back, -u0 - PW, -u0 + PW, BR, TOP - .1, 0, .12, WHITE);
  for (const k of BOTH) slateFace(b, [u0 + k * (PW + .12), TOP - .2, -Z - .05], [u0 + k * (PW + .12), TOP - .2, -3], [u0, 6.3, -3], [u0, 6.3, -Z - .05], { rows: 4, tile: .9, hex: SLATE });
  // Sides and back.
  const side = wallFrame(s < 0 ? 'left' : 'right', X); wall(side, -Z - (s < 0 ? 0 : .2), Z + (s < 0 ? .2 : 0), [-4, -1.35, 1.35, 4]); bar(b, side, -Z, Z, BR, EV, -.1, .14, WHITE);
  wall(back, s < 0 ? -X : 1.2, s < 0 ? -1.2 : X, [3, 6.2, 8].map(u => s * u)); bar(b, back, s < 0 ? -C : 0, s < 0 ? 0 : C, BR, EV - .05, 0, .14, WHITE);
  for (const v of [-Z + .2, Z - .2]) for (let i = 0; i < 6; i++) bar(b, side, v - (i % 2 ? .13 : .2), v + (i % 2 ? .13 : .2), P + i * .433, P + (i + 1) * .433 - .02, 0, .05, jitter(b, STONE, .07));
  // Brick cheek of the flat strip with a stepped granite coping and a ball.
  const x = s * (C + .02), y = z => R - (z - RZ) * .92; addBox(b, Math.min(x, x + s * .34), Math.max(x, x + s * .34), BR + .3, 6.05, CZ, 4, BRICK); addBox(b, Math.min(x, x + s * .34), Math.max(x, x + s * .34), BR + .3, 5.3, 4, Z - .3, BRICK);
  for (const [z0, z1, lo, hi, w] of [[CZ + .5, 3.35, 5.9, 6.85, .1], [3.35, 3.7, 5.6, 6.5, .08], [3.7, 4.1, 5.3, 6.1, .07], [4.1, 4.6, 5.2, 5.62, .07], [4.6, Z - .2, 5.15, 5.36, .1]]) addBox(b, x + s * .17 - .17 - w, x + s * .17 + .17 + w, lo, hi, z0, z1, shade(STONE, 1.06)); addBox(b, x + s * .17 - .3, x + s * .17 + .3, TOP - .1, 5.55, Z - .75, Z - .05, WHITE);
  const bx = x + s * .17, bz = 3.1; addPolyFrustum(b, { cx: bx, cz: bz, y0: 6.85, y1: 6.95, r0: .1, r1: .1, sides: 8, hex: STONE }); addPolyFrustum(b, { cx: bx, cz: bz, y0: 6.95, y1: 7.1, r0: .1, r1: .19, sides: 8, hex: STONE }); addPolyFrustum(b, { cx: bx, cz: bz, y0: 7.1, y1: 7.28, r0: .19, r1: .08, sides: 8, hex: STONE });
}
brickWall(b, back, -1.2, 1.2, P, BR, { hex: BRICK, row: .33, run: 2.2 });

// Steep hipped slate roof; its middle stops at the clerestory.
const ex = X + .5, zf = RZ + (R - EV) / .92, zb = -Z - .3, at = (x, z) => [x, R - (z - RZ) * .92, z], ZE = 3.12, k3 = C + .36;
slateFace(b, at(-k3, ZE), at(k3, ZE), at(RX, RZ), at(-RX, RZ), { rows: 10, tile: .62, hex: SLATE, amount: .09 });
for (const s of BOTH) { const hipX = z => RX + (ex - RX) * (z - RZ) / (zf - RZ), v = [at(s * k3, ZE), at(s * hipX(ZE), ZE), at(s * RX, RZ)]; addTri(b, ...(s > 0 ? v : [v[1], v[0], v[2]]), SLATE); const q = [at(s * k3, zf), at(s * ex, zf), at(s * hipX(ZE), ZE), at(s * k3, ZE)]; slateFace(b, ...q, { rows: 4, tile: .8, hex: SLATE, amount: .09 });
  slateFace(b, [s * ex, EV, zf], [s * ex, EV, zb], [s * RX, R, RZ], [s * RX, R, RZ], { rows: 10, tile: .9, hex: SLATE, amount: .09 });
  for (const z of [zf, zb]) addStrut(b, [s * ex, EV + .08, z], [s * RX, R + .08, RZ], .13, BROWN); addBox(b, Math.min(s * X, s * ex), Math.max(s * X, s * ex), EV - .14, EV, zb, zf, BROWN, 0, { bottom: true }); }
slateFace(b, [-ex, EV, zb], [ex, EV, zb], [RX, R, RZ], [-RX, R, RZ], { rows: 10, tile: .9, hex: SLATE, amount: .09 });
addBox(b, -C, C, EV - .14, EV, zb, -Z, BROWN, 0, { bottom: true }); addBox(b, -RX, RX, R - .05, R + .17, RZ - .13, RZ + .13, BROWN);
{ const e = at(0, ZE), f = wallFrame('front', ZE); bar(b, f, -k3, k3, e[1] - .16, e[1] + .02, -.6, .06, BROWN); addQuad(b, [-C, e[1] - .15, CZ], [C, e[1] - .15, CZ], [C, e[1] - .15, ZE], [-C, e[1] - .15, ZE], shade(SKY, .8)); }

// Small granite gable over the door, its slate roof running back into the main one.
{ const gz = 4.7, f = wallFrame('front', gz), w = 1.5, lo = 6.5, hi = 7.85, h = u => hi - Math.abs(u) / w * (hi - lo); addBox(b, -w, w, BR + .3, lo, CZ, gz, 0x9a968d, 0, { top: false });
  for (const s of BOTH) { const q = [f(0, lo, 0), f(s * w, lo, 0), f(0, hi, 0)]; addTri(b, ...(s > 0 ? q : [q[1], q[0], q[2]]), 0x9a968d); slateFace(b, [s * 1.85, h(1.85), gz + .22], [s * 1.85, h(1.85), 1.5], [0, hi, 1.5], [0, hi, gz + .22], { rows: 4, tile: .8, hex: SLATE });
    const v = [f(s * 1.85, h(1.85) - .14, .24), f(0, hi - .14, .24), f(0, hi + .07, .24), f(s * 1.85, h(1.85) + .07, .24)]; addQuad(b, ...(s < 0 ? v : v.reverse()), BROWN); addQuad(b, [0, hi - .12, gz + .22], [s * 1.85, h(1.85) - .12, gz + .22], [s * 1.85, h(1.85) - .12, gz], [0, hi - .12, gz], BROWN); addQuad(b, [s * 1.85, h(1.85) - .12, gz + .22], [0, hi - .12, gz + .22], [0, hi - .12, gz], [s * 1.85, h(1.85) - .12, gz], BROWN); }
  addStrut(b, [0, hi + .06, gz + .24], [0, hi + .06, 1.9], .08, BROWN);
  const n = 8, y = 6.12, r = .44; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, e = Math.PI * (i + 1) / n, p = (g, k, d) => f(Math.cos(g) * r * k, y + Math.sin(g) * r * k, d); addTri(b, f(0, y, .03), p(a, 1, .03), p(e, 1, .03), 0x6b4337, GLOW); addQuad(b, p(a, 1, .05), p(a, 1.14, .05), p(e, 1.14, .05), p(e, 1, .05), BLUE); addQuad(b, p(a, 1.16, .06), p(a, i % 2 ? 1.75 : 1.5, .06), p(e, i % 2 ? 1.75 : 1.5, .06), p(e, 1.16, .06), shade(STONE, .85 + i % 2 * .15)); } }

// Granite porch: rough corner stones, low arch, sky blue double door, curved parapet.
{ const pz = Z + .75, f = wallFrame('front', pz), W = 1.72, dw = .77, sp = 3.35, rise = .33, D = 1.45, n = 8, ax = i => -dw + 2 * dw * i / n, ay = u => sp + rise * (1 - (u / dw) ** 2);
  for (const s of BOTH) { panel(b, f, Math.min(s * dw, s * W), Math.max(s * dw, s * W), G - .2, BR + .3, 0, jitter(b, STONE, .04)); panel(b, wallFrame(s < 0 ? 'left' : 'right', W, 0, (Z + pz) / 2), -.38, .38, G - .2, BR + .3, 0, STONE);
    for (let i = 0; i < 7; i++) { const w = i % 2 ? .42 : .56, y = 1.75 + i * .4; bar(b, f, Math.min(s * W, s * (W - w)), Math.max(s * W, s * (W - w)), y + .02, y + .38, 0, .09, jitter(b, 0x8d887d, .1)); } bar(b, f, Math.min(s * (dw + .02), s * (W + .06)), Math.max(s * (dw + .02), s * (W + .06)), G - .2, 1.72, 0, .13, STONE);
    addQuad(b, ...(s > 0 ? [[dw, D, pz - .3], [dw, D, pz], [dw, sp, pz], [dw, sp, pz - .3]] : [[-dw, D, pz], [-dw, D, pz - .3], [-dw, sp, pz - .3], [-dw, sp, pz]]), shade(STONE, .8));
    const a = Math.min(0, s * dw) + .01, c = Math.max(0, s * dw) - .01, g = wallFrame('front', pz - .28); bar(b, g, a, c, D, 3.32, -.02, .04, SKY); panel(b, g, a + .1, c - .1, 2.45, 3.18, .05, PANE); for (const y of [2.69, 2.93]) panel(b, g, a + .1, c - .1, y - .013, y + .013, .06, SKY); panel(b, g, (a + c) / 2 - .013, (a + c) / 2 + .013, 2.45, 3.18, .06, SKY); bar(b, g, a + .1, c - .1, 1.58, 2.3, .04, .07, shade(SKY, 1.08)); bar(b, g, s * .06 - .03, s * .06 + .03, 2.34, 2.42, .05, .11, 0x3b3a36);
    addQuad(b, g(a, 3.32, .02), g(c, 3.32, .02), g(c, s > 0 ? 3.36 : 3.68, .02), g(a, s > 0 ? 3.68 : 3.36, .02), shade(SKY, .85)); bar(b, g, a, c, 3.3, 3.38, .02, .07, BLUE);
    // Orange boards with the names, one letter below the other.
    const q = s * 1.03, bo = wallFrame('front', pz + .1); bar(b, bo, q - .19, q + .19, 1.95, 3.55, -.1, .02, 0xb87434); const t = s < 0 ? '호남관세박물관' : '옛군산세관', L = t.length, st = 1.46 / L; [...t].forEach((c, i) => signText(b, bo, c, q, 3.48 - (i + 1) * st + st * .1, Math.min(st * .8, .22), { d: .035, hex: 0x2b221c, w: .13 })); }
  for (let i = 0; i < n; i++) { const p = ax(i), q = ax(i + 1); addQuad(b, f(p, ay(p), 0), f(q, ay(q), 0), f(q, BR + .3, 0), f(p, BR + .3, 0), STONE); addQuad(b, f(p, ay(p), -.3), f(q, ay(q), -.3), f(q, ay(q), 0), f(p, ay(p), 0), shade(STONE, .7)); const K = v => [v * 1.42, 4.28 - (v / dw) ** 2 * .1]; addQuad(b, f(p, ay(p), .03), f(q, ay(q), .03), f(...K(q), .03), f(...K(p), .03), jitter(b, STONE, .12)); }
  { const q = [f(-.13, sp + rise - .02, .12), f(.13, sp + rise - .02, .12), f(.19, 4.35, .12), f(-.19, 4.35, .12)]; addQuad(b, ...q, shade(STONE, 1.12)); }
  addBox(b, -W - .1, W + .1, BR + .1, BR + .3, Z - .1, pz + .1, STONE, 0, { bottom: true }); addBox(b, -W - .22, W + .22, BR + .3, BR + .44, Z - .1, pz + .22, shade(STONE, 1.05), 0, { bottom: true }); addBox(b, -W - .32, W + .32, BR + .44, TOP - .02, Z - .1, pz + .32, shade(STONE, .95), 0, { bottom: true });
  for (const s of BOTH) addBox(b, Math.min(s * 1.05, s * W), Math.max(s * 1.05, s * W), TOP - .02, 5.75, pz - .45, pz + .1, 0xb9b8b3);
  for (let i = 0; i < 6; i++) { const u = -1.05 + i * .35, y = v => 5.3 + .36 * Math.sqrt(1 - (v / 1.12) ** 2); addQuad(b, f(u, TOP - .02, 0), f(u + .35, TOP - .02, 0), f(u + .35, y(u + .35), 0), f(u, y(u), 0), 0xb0aea7); addQuad(b, f(u, y(u), 0), f(u + .35, y(u + .35), 0), f(u + .35, y(u + .35), -.35), f(u, y(u), -.35), 0xb9b8b3); addQuad(b, f(u + .35, TOP - .02, -.35), f(u, TOP - .02, -.35), f(u, y(u), -.35), f(u + .35, y(u + .35), -.35), 0x9d9b95); }
  addBox(b, -1.75, 1.75, .6, D - .17, Z, pz + .5, STONE); addBox(b, -1.2, 1.2, .8, D, Z, pz + .28, shade(STONE, 1.05));
  for (const s of BOTH) { addBox(b, s * 2.55 - .3, s * 2.55 + .3, .8, 1.62, pz + .6, pz + 1.15, WHITE); addBox(b, Math.min(s * 2.7, s * 8.6), Math.max(s * 2.7, s * 8.6), .6, 1.25, Z + .3, Z + 1.35, shade(STONE, .85)); addBox(b, Math.min(s * 2.75, s * 8.5), Math.max(s * 2.75, s * 8.5), 1.25, 1.95, Z + .4, Z + 1.25, 0x35482c); } }

// Three small pointed ventilation turrets on the ridge (estimated).
const turret = (x, w, y0, y1, y2, top) => { const z = RZ;
  addBox(b, x - w, x + w, y0, y1, z - w, z + w, SLATE);
  for (const f of ['front', 'back', 'left', 'right'].map(n => wallFrame(n, w, x, z))) {
    panel(b, f, -w, w, y1, y2, 0, 0x2d3133); for (let i = 0; i < 4; i++) bar(b, f, -w, w, y1 + (y2 - y1) * (i + .3) / 4, y1 + (y2 - y1) * (i + .55) / 4, 0, .05, BLUE); for (const s of BOTH) bar(b, f, s * (w - .06) - .06, s * (w - .06) + .06, y1, y2, 0, .06, WHITE); bar(b, f, -w - .14, w + .14, y2 - .04, y2 + .1, -.1, .14, WHITE); bar(b, f, -w - .06, w + .06, y1 - .06, y1 + .06, 0, .06, WHITE);
    const lv = [[y2 + .1, w + .2], [y2 + .4, w * .7], [top, .03]]; for (let k = 1; k < 3; k++) { const [ya, ra] = lv[k - 1], [yb, rb] = lv[k]; addQuad(b, f(-ra, ya, ra - w), f(ra, ya, ra - w), f(rb, yb, rb - w), f(-rb, yb, rb - w), jitter(b, COPPER, .08)); } }
  addStrut(b, [x, top - .1, z], [x, top + .4, z], .03, 0x3b4642); };
turret(0, .62, 9.2, 10.3, 11, 12.5); for (const s of BOTH) turret(s * 2.5, .45, 9.2, 10, 10.5, 11.6);
// Chimney behind the ridge, roofed rear porch.
addBox(b, 1, 1.8, 8, 10.9, -2.9, -2.2, BRICK); addBox(b, .9, 1.9, 10.9, 11.1, -3, -2.1, STONE, 0, { bottom: true });
{ stoneBase(b, -1.6, 1.6, 0, 1.75, -Z - 1.9, -Z + .1, { course: .58, block: .9, hex: STONE }); steps(b, { u: 0, w: 2, edge: -Z - 1.9, y0: 1.5, y1: 1.75, n: 2, dir: 'z-', hex: STONE, base: .9 }); const f = wallFrame('back', Z + 1.8);
  for (const s of BOTH) { bar(b, f, s * 1.4 - .1, s * 1.4 + .1, 1.75, 4.05, -.2, 0, BLUE); addBox(b, s * 1.4 - .08, s * 1.4 + .08, 3.85, 4.05, -Z - 1.8, -Z, BLUE, 0, { bottom: true }); slateFace(b, [s * 1.8, 4, -Z - 2], [s * 1.8, 4, -Z], [0, 4.95, -Z], [0, 4.95, -Z - 2], { rows: 4, tile: .7, hex: SLATE }); const d = wallFrame('back', Z + .02); bar(b, d, Math.min(0, s * .6) + .02, Math.max(0, s * .6) - .02, 1.75, 3.7, 0, .06, SKY); }
  bar(b, f, -1.5, 1.5, 3.82, 4.05, -.15, .02, BLUE); addTri(b, [1.7, 4.05, -Z - 1.8], [-1.7, 4.05, -Z - 1.8], [0, 4.9, -Z - 1.8], WHITE); }

await finishModel(b, id);
