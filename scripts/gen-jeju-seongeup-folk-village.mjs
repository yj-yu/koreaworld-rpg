// South gate of Jeongui Eupseong, the walled county town at Seongeup, Jeju.
// The town wall is dry-laid basalt, recorded as 13 cheok high (about 4 m), with
// three gates and stone guardians standing in front of each of them. Bays of
// the gate pavilion, the width of the passage, the parapet and the guardians'
// size are estimated. +Z looks out of the town, down the southern road.
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA_DARK, lavaFace as face, runFrame } from './lib/jeju-kit.mjs';
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, brackets, column, finishModel, jitter, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1423), id = 'jeju-seongeup-folk-village';
const LAVA = 0x555657, lavaFace = (b, f, u0, u1, y0, y1, d, o) => face(b, f, u0, u1, y0, y1, d, { hex: LAVA, ...o });
const FOOT = -1.9, TOP = 3.55, HALF = 2.65, U = 6.7, D = 2.9, timber = 0x6b3a2c, plank = 0x6d4f3a;

// ---- gate bastion: two basalt abutments either side of an open passage
for (const s of BOTH) {
  const x0 = s > 0 ? HALF : -U, x1 = s > 0 ? U : -HALF, cx = (x0 + x1) / 2, w = (x1 - x0) / 2;
  for (const side of ['front', 'back']) lavaFace(b, wallFrame(side, D, cx, 0), -w, w, 0, TOP, 0, { course: .42, size: .6 });
  lavaFace(b, wallFrame(s > 0 ? 'left' : 'right', w, cx, 0), -D, D, 0, TOP, 0, { course: .42, size: .6 });
  lavaFace(b, wallFrame(s > 0 ? 'right' : 'left', w, cx, 0), -D, D, 0, TOP, 0, { course: .5, size: .85 });
  addBox(b, x0, x1, FOOT, .02, -D, D, LAVA_DARK);
  // Dressed corner stones at the mouth of the passage.
  for (const z of BOTH) for (let k = 0; k < 5; k++) { const m = k % 2 ? .62 : .4, y = k * TOP / 5; addBox(b, Math.min(s * HALF, s * (HALF + m)) - .03, Math.max(s * HALF, s * (HALF + m)) + .03, y + .02, y + TOP / 5 - .02, z > 0 ? D - .5 : -D - .05, z > 0 ? D + .05 : -D + .5, jitter(b, 0x6a6865, .14)); }
}
// Timber lintels, the plank ceiling over the passage and the open door leaves.
for (const z of [-D + .35, -.9, .9, D - .35]) addBox(b, -HALF - .2, HALF + .2, TOP - .42, TOP - .04, z - .2, z + .2, jitter(b, timber, .1));
for (let i = 0; i < 9; i++) { const z = -D + .05 + i * (2 * D - .1) / 9; addQuad(b, [-HALF, TOP - .05, z], [HALF, TOP - .05, z], [HALF, TOP - .05, z + .61], [-HALF, TOP - .05, z + .61], jitter(b, plank, .14)); }
for (const s of BOTH) {
  const f = wallFrame(s > 0 ? 'left' : 'right', -s * 0 + .12, s * (HALF + .02), 0);
  for (let i = 0; i < 5; i++) panel(b, f, -1.2 + i * .47, -1.2 + i * .47 + .44, .12, TOP - .5, .1, jitter(b, plank, .13));
  for (const y of [.6, 1.7, 2.7]) { bar(b, f, -1.2, 1.12, y, y + .13, .1, .17, 0x3d3c3a); for (let i = 0; i < 5; i++) panel(b, f, -1.02 + i * .47, -.92 + i * .47, y + .02, y + .11, .19, 0x77746c); }
}
// Threshold slabs and the worn path.
for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) { const z = -5 + i * .95 + (k % 2) * .2, x = -2.35 + k * 1.2, w = .52 + b.rng() * .07; addQuad(b, [x - w + .55, .035, z + .43], [x + w + .55, .035, z + .43], [x + w + .5, .035, z - .43], [x - w + .6, .035, z - .43], jitter(b, 0x6f6b63, .13)); }

// ---- pavilion over the gate: three bays by two, hipped-gable tiled roof
const F = TOP + .2, H = F + 2.55, xs = [-4.7, -1.75, 1.75, 4.7], zs = [-1.95, 0, 1.95];
addBox(b, -U + .1, U - .1, TOP - .04, F - .06, -D + .06, D - .06, 0x777368);
for (let i = 0; i < 12; i++) addQuad(b, [-5.2 + i * .867, F, 2.35], [-4.36 + i * .867, F, 2.35], [-4.36 + i * .867, F, -2.35], [-5.2 + i * .867, F, -2.35], jitter(b, plank, .12));
for (const x of xs) for (const z of zs) if (z || Math.abs(x) > 2) column(b, x, z, F, H, .165, { hex: timber, sides: 8, foot: 0x7a7872, footH: .16 });
for (const [side, dist, half, at] of [['front', 1.95, 4.7, xs], ['back', 1.95, 4.7, xs], ['right', 4.7, 1.95, zs], ['left', 4.7, 1.95, zs]]) {
  const f = wallFrame(side, dist);
  bar(b, f, -half - .3, half + .3, H - .34, H - .04, -.14, .12, 0x3e6a58); bar(b, f, -half - .4, half + .4, H - .04, H + .07, -.18, .18, timber);
  for (const u of at) for (const s of BOTH) for (const [k, hex] of [[.3, 0xa58a57], [.42, 0x7a3a2d]]) if (Math.abs(u + s * k) < half) panel(b, f, u + s * k - .045, u + s * k + .045, H - .31, H - .07, .128, hex);
  // Rail between the columns, with a cross-braced apron.
  for (const [y, h] of [[.12, .08], [.5, .07], [.86, .1]]) bar(b, f, -half, half, F + y, F + y + h, -.05, .05, timber);
  for (let u = -half + .4; u < half; u += .8) panel(b, f, u - .035, u + .035, F + .1, F + .9, .03, timber);
}
for (const [side, dist, half, sets] of [['front', 1.98, 4.7, 6], ['back', 1.98, 4.7, 6], ['right', 4.73, 1.95, 2], ['left', 4.73, 1.95, 2]]) brackets(b, wallFrame(side, dist), half, H + .07, .4, { sets, levels: 1, reach: .32, size: .22, colors: [0x3e6a58, timber], tip: 0xa58a57, back: 0xb9ae98 });
for (const x of xs.slice(1, 3)) bar(b, wallFrame('front', .15, x, 0), -.16, .16, H - .3, H + .1, -2, 1.8, timber);
addQuad(b, [-4.7, H + .3, -1.95], [4.7, H + .3, -1.95], [4.7, H + .3, 1.95], [-4.7, H + .3, 1.95], 0x5a4030);
tiledRoof(b, { X: 6.25, Z: 3.5, eave: H + .3, ridge: H + 2.5, gx: 3.7, zg: 1.45, lift: .5, pitch: .56, seg: 3, rollR: .1, gable: 0x6a4a38, ridgeH: .42, ridgeW: .32, ends: false, rafters: { step: .84, r: .07, hex: 0x3e6a58, tip: 0xb8a37c, flying: false, inset: 1.5 } });

// ---- town wall: battered basalt faces, a walk on top and an outer parapet
const wings = [[[U - .1, 0], [15.4, -1.8], [23.8, -6.6]], [[-23.8, 6], [-15.2, 2.2], [-U + .1, 0]]];
wings.forEach((pts, side) => {
  for (let i = 1; i < pts.length; i++) {
    const { l, f } = runFrame(pts[i - 1], pts[i]), t = 1.25, h = 3.05;
    const out = (u, y, d) => f(u, y, d + .16 * (1 - y / h)), back = (u, y, d) => f(l - u, y, -d - .22 * (1 - y / h)), e = .12;
    lavaFace(b, out, -e, l + e, 0, h, t, { course: .5, size: .97 }); lavaFace(b, back, -e, l + e, 0, h - .5, t, { course: .51, size: 1.1 });
    addQuad(b, f(l + e, FOOT, -t - .2), f(-e, FOOT, -t - .2), f(-e, .02, -t - .2), f(l + e, .02, -t - .2), LAVA_DARK); addQuad(b, f(-e, FOOT, t + .15), f(l + e, FOOT, t + .15), f(l + e, .02, t + .15), f(-e, .02, t + .15), LAVA_DARK);
    // Earth walk behind the parapet.
    for (let n = Math.round(l / 1.6), k = 0; k < n; k++) addQuad(b, f(k * l / n, h - .5, .55), f((k + 1) * l / n, h - .5, .55), f((k + 1) * l / n, h - .5, -t - .02), f(k * l / n, h - .5, -t - .02), jitter(b, 0x7c7462, .09));
    addQuad(b, f(l, h - .5, .55), f(0, h - .5, .55), f(0, h, .55), f(l, h, .55), LAVA_DARK);
    // Merlons with a narrow loophole each.
    for (let n = Math.round(l / 2.35), k = 0; k < n; k++) {
      const u0 = k * l / n + .14, u1 = (k + 1) * l / n - .14, m = (u0 + u1) / 2;
      for (const [a, c] of [[u0, m - .13], [m + .13, u1]]) for (let j = 0; j < 2; j++) { const y = h - .04 + j * .42; bar(b, f, a, c, y, y + .42, .5, t - .02 - j * .02, jitter(b, LAVA, .2)); }
      addQuad(b, f(u1, h, .52), f(u0, h, .52), f(u0, h + .8, .52), f(u1, h + .8, .52), jitter(b, LAVA, .15));
      bar(b, f, u0 - .05, u1 + .05, h + .78, h + .95, .42, t + .06, jitter(b, 0x6a6864, .14));
    }
    // End of the reconstructed stretch, stepping down like a broken wall.
    if ((side === 0 && i === pts.length - 1) || (side === 1 && i === 1)) for (let k = 0; k < 3; k++) {
      const a = side ? -(k + 1) * .8 : l + k * .8, p = [[a, -t], [a + .8, -t], [a + .8, t], [a, t]].map(([u, d]) => f(u, 0, d)), y = 2.3 - k * .75, c = jitter(b, LAVA, .15);
      for (let q = 0; q < 4; q++) { const A = p[q], B = p[(q + 1) % 4], up = (v, h) => [v[0], h, v[2]]; addQuad(b, up(B, FOOT), up(A, FOOT), up(A, y), up(B, y), shade(LAVA, .75 + q * .1)); } addQuad(b, ...[3, 2, 1, 0].map(q => [p[q][0], y, p[q][2]]), c);
    }
  }
});

// ---- stone guardians: squat, round-faced, flat-capped, hands on the belly
function guardian(x, z, s, lift) {
  const c = 0x5f5f60, y = (v) => v * s, ring = [[.0, .34], [.5, .37], [.82, .33], [.9, .26], [1.0, .31], [1.2, .32], [1.34, .27]];
  addBox(b, x - .46, x + .46, -.6, .2, z - .4, z + .4, jitter(b, 0x55534f, .08));
  const at = (k, r, v) => [x + Math.cos(k / 9 * 6.2832 + .2) * r * s, .2 + y(v), z + Math.sin(k / 9 * 6.2832 + .2) * r * s * .86];
  for (let j = 1; j < ring.length; j++) for (let k = 0; k < 9; k++) addQuad(b, at(k + 1, ring[j - 1][1], ring[j - 1][0]), at(k, ring[j - 1][1], ring[j - 1][0]), at(k, ring[j][1], ring[j][0]), at(k + 1, ring[j][1], ring[j][0]), jitter(b, c, .07));
  addPolyFrustum(b, { cx: x, cz: z, y0: .2 + y(1.3), y1: .2 + y(1.39), r0: .37 * s, r1: .36 * s, sides: 10, hex: c }); addPolyFrustum(b, { cx: x, cz: z, y0: .2 + y(1.38), y1: .2 + y(1.56), r0: .29 * s, r1: .2 * s, sides: 10, hex: shade(c, 1.1) });
  const f = wallFrame('front', .25 * s, x, z), v = (a) => .2 + y(a);
  for (const k of BOTH) {
    addPolyFrustumFace(f, k * .115 * s, v(1.19), .068 * s, .05 * s, 0x72706c);
    const e = k * lift > 0 ? .7 : .52, p = [x + k * .35 * s, v(.8), z], q = [x + k * .36 * s, v(e), z + .15 * s], r = [x + k * .06 * s, v(e + .03), z + .35 * s];
    addStrut(b, p, q, .08 * s, c); addStrut(b, q, r, .075 * s, 0x73706c);
  }
  bar(b, f, -.05 * s, .05 * s, v(1.02), v(1.2), -.03, .1 * s, 0x73706c); panel(b, f, -.1 * s, .1 * s, v(.965), v(.99), .035 * s, 0x33322f);
}
// Round bulging eye on a wall frame.
function addPolyFrustumFace(f, u, y, r, d, hex) { const p = (k, m, e) => f(u + Math.cos(k / 7 * 6.2832) * r * m, y + Math.sin(k / 7 * 6.2832) * r * m, e); for (let k = 0; k < 7; k++) { addQuad(b, p(k, 1, -.02), p(k + 1, 1, -.02), p(k + 1, .6, d), p(k, .6, d), shade(hex, .8)); if (k > 0 && k < 6) addQuad(b, p(0, .6, d), p(k, .6, d), p(k + 1, .6, d), p(0, .6, d), hex); } }
guardian(-5.1, 5.2, 1.02, 1); guardian(4.3, 5.4, 1, -1); guardian(-5.8, 8.6, 1.12, -1); guardian(4.6, 9, 1.04, 1);

// ---- name stone, notice board and low stones along the foot of the wall
{
  const f = wallFrame('front', .22, 9.6, 4.6);
  addBox(b, 7.7, 11.5, -.6, .28, 4.1, 5.1, 0x5a5855); addBox(b, 8, 11.2, .26, 1.4, 4.38, 4.82, 0x6c6a66); addBox(b, 8.15, 11.05, 1.38, 1.5, 4.42, 4.78, 0x74716c);
  signText(b, f, '성읍민속마을', 0, .62, .46, { d: .015, hex: 0xd2ccbd, gap: .12 }); panel(b, f, -1.2, 1.2, .4, .44, .012, 0xb9b3a4);
  const g = wallFrame('front', .06, -10.2, 5.6);
  for (const s of BOTH) addBox(b, -10.2 + s * 1.05 - .07, -10.2 + s * 1.05 + .07, -.5, 2.4, 5.53, 5.67, plank);
  addBox(b, -11.15, -9.25, .4 + .8, 2.25, 5.56, 5.65, 0x4c4038); bar(b, g, -1.25, 1.25, 2.38, 2.5, -.25, .22, 0x55402f);
  signText(b, g, '정의읍성 남문', 0, 1.9, .2, { d: .02, hex: 0xd9d1bd, gap: .14 }); for (let k = 0; k < 4; k++) panel(b, g, -.8, .8 - (k === 3 ? .6 : 0), 1.72 - k * .12, 1.75 - k * .12, .012, 0x9c9486);
}
for (let i = 0; i < 8; i++) { const r = b.rng(), e = i % 2, u = 7.4 + r * 13, z = e ? 2.2 - Math.max(0, u - 7) * .32 + b.rng() * .6 : 2.3 + Math.max(0, u - 7) * .32 + b.rng() * .6, s = .16 + b.rng() * .2; addPolyFrustum(b, { cx: e ? u : -u, cz: z, y0: -.2, y1: s * .9, r0: s * 1.3, r1: s * .6, sides: 5, hex: jitter(b, LAVA, .2), rot: r * 6 }); }
await finishModel(b, id, { quantum: .001, fine: 1 });
