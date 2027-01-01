// Beopseongpo light, Yeonggwang: an octagonal green tower with a gallery, 14 m
// high, on a small concrete pier of its own just off the rocky point on the north
// side of the entrance to Beopseong harbour. That is what the list of lights gives;
// the satellite picture shows a round green cap under 5 m wide at the foot of the
// point, so the pier is one slim caisson. Stair, ladder, lantern, openings and tide
// marks are estimated. The mud is y = S; +Z is the harbour channel, -Z the point.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1404, [.55, .8, .6]), id = 'yeonggwang-beopseongpo-lighthouse', S = 4, D = S + 3.2, TAU = Math.PI * 2, E = TAU / 16;
const green = 0x2c6b4a, conc = 0x96938a, steel = 0x929a9b, dark = 0x343b3e, W = 2.75;
const P = (y0, y1, r0, r1, hex, bucket = 0, cx = 0, cz = 0, sides = 8, phase = E) => addPolyFrustum(b, { cx, cz, y0, y1, r0, r1, sides, hex, bucket, phase });

// Round caisson: mud line, barnacles, weed band, dry concrete, green painted cap.
for (const [y0, y1, r0, r1, c] of [[0, S + .35, 2.95, 2.9, 0x5f5849], [S + .35, S + 1.3, 2.62, 2.58, 0x7d7b6e], [S + 1.3, S + 2.3, 2.58, 2.54, 0x4b5145], [S + 2.3, D - .45, 2.54, 2.52, 0x87847a], [D - .45, D - .1, 2.7, W, shade(green, .9)], [D - .1, D, W, 2.68, shade(green, 1.12)]]) P(y0, y1, r0, r1, c, 0, 0, 0, 24, 0);
for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + b.rng() * .3, l = .4 + b.rng() * .5, q = (t, y) => [Math.cos(a + t) * 2.56, y, Math.sin(a + t) * 2.56]; addQuad(b, q(.02, D - .47 - l), q(-.02, D - .47 - l), q(-.05, D - .45), q(.05, D - .45), 0x6d5b44); }
{ const r = W - .16, q = a => [Math.cos(a) * r, D, Math.sin(a) * r]; handrail(b, Array.from({ length: 15 }, (_, k) => q(TAU / 4 + .32 + k / 14 * (TAU - .64))), { h: 1.05, step: 1.5, hex: shade(green, 1.25), r: .026 }); }
// Boat ladder below the gap in the rail, with two fender timbers.
for (const x of [-.27, .27]) addStrut(b, [x, S - .4, W + .12], [x, D + 1.05, W + .12], .032, steel, 0); for (let k = 0; k < 13; k++) addStrut(b, [-.27, S + k * .27, W + .12], [.27, S + k * .27, W + .12], .018, steel, 0);
for (const x of [-.62, .62]) addBox(b, x - .1, x + .1, S - .3, D - .1, 2.4, W + .16, 0x55493a, 0);
// Octagonal tower in five lifts with darker arris beads; 14 m over the mud.
const R = y => 1.72 - .47 * y / 6.4; P(D, D + .35, 2, 1.98, conc); P(D + .35, D + .7, 1.88, 1.78, shade(green, .8));
const lift = [.7, 1.9, 3.1, 4.3, 5.4, 6.4]; for (let k = 1; k < 6; k++) { P(D + lift[k - 1], D + lift[k], R(lift[k - 1]), R(lift[k]), shade(green, .95 + (k % 2) * .09)); if (k < 5) P(D + lift[k] - .03, D + lift[k] + .03, R(lift[k]) + .025, R(lift[k]) + .025, shade(green, .72)); }
for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + E, q = y => [Math.cos(a) * R(y), D + y, Math.sin(a) * R(y)]; addStrut(b, q(.7), q(6.4), .05, shade(green, .84), 0); }
P(D + 6.4, D + 7.1, 1.25, 2.12, shade(green, .85)); P(D + 7.1, D + 7.3, 2.22, 2.22, shade(green, 1.1));
handrail(b, Array.from({ length: 9 }, (_, k) => [Math.cos(k * TAU / 8 + E) * 2.08, D + 7.3, Math.sin(k * TAU / 8 + E) * 2.08]), { h: 1.05, step: .85, hex: shade(green, 1.25), r: .026 });
P(D + 7.3, D + 8.2, .95, .92, green); P(D + 8.2, D + 8.3, 1.04, 1.04, shade(green, .8));
for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + E, e = a + TAU / 8, q = (t, y, m = .82) => [Math.cos(t) * m, D + y, Math.sin(t) * m]; addQuad(b, q(e, 8.3), q(a, 8.3), q(a, 9.55), q(e, 9.55), 0x8fa890, GLOW); addStrut(b, q(a, 8.3, .86), q(a, 9.55, .86), .035, shade(green, .8), 0); addStrut(b, q(a, 8.92, .86), q(e, 8.92, .86), .02, shade(green, .8), 0); }
P(D + 9.55, D + 9.72, 1.12, 1.12, shade(green, .85)); P(D + 9.72, D + 10.25, 1.05, .18, green); P(D + 10.25, D + 10.42, .13, .13, dark); addStrut(b, [0, D + 10.4, 0], [0, D + 10.8, 0], .02, steel, 0);
// Door with step and hood, three windows, name on the channel face.
const face = y => (R(y) * Math.cos(Math.PI / 8)); addBox(b, -.58, .58, D + .35, D + 2.75, 1.2, face(1.6) + .1, shade(green, .75), 0); addBox(b, -.46, .46, D + .7, D + 2.6, 1.3, face(1.6) + .14, 0x8a9490, 0); for (let k = 0; k < 4; k++) addBox(b, -.26, .26, D + 1 + k * .1, D + 1.05 + k * .1, 1.5, face(1.6) + .155, dark, 0);
addBox(b, .3, .37, D + 1.6, D + 1.8, 1.5, face(1.6) + .2, dark, 0); addBox(b, -.75, .75, D + 2.75, D + 2.88, 1.1, face(1.6) + .55, shade(green, .85), 0); addBox(b, -.8, .8, D + .35, D + .68, 1.6, 2.2, conc, 0);
[...'법성포'].forEach((c, i) => signText(b, (u, y, d = 0) => [u, y, face(4.2) + d], c, 0, D + 5.35 - i * .84, .68, { d: .1 + i * -.025, hex: 0xc9ccc2, bucket: 0 }));
for (const s of BOTH) for (const y of [3.3]) { const m = face(y + .4); for (const [h, v0, v1, d, c] of [[.34, -.1, 1, .03, shade(green, .72)], [.24, 0, .9, .06, 0x3a4b50]]) { const x = s * (m + d); addQuad(b, [x, D + y + v0, s * h], [x, D + y + v0, -s * h], [x, D + y + v1, -s * h], [x, D + y + v1, s * h], c); } addBox(b, s > 0 ? m - .05 : -m - .16, s > 0 ? m + .16 : -m + .05, D + y + 1, D + y + 1.08, -.4, .4, shade(green, .85), 0); }
// Solar panel on the gallery rail, and the rocks of the point behind the pier.
{ const q = (u, v, d = 0) => [u * .62, D + 7.5 + v * .95 + d, -2.1 - (1 - v) * .5 - d]; addQuad(b, q(1, 0), q(-1, 0), q(-1, 1), q(1, 1), 0x24344a); addQuad(b, q(-1, 0, -.04), q(1, 0, -.04), q(1, 1, -.04), q(-1, 1, -.04), 0x969b99); for (const u of [-1, 0, 1]) addStrut(b, q(u, 0, .01), q(u, 1, .01), .02, steel, 0); for (const v of [0, 1]) addStrut(b, q(-1, v, .01), q(1, v, .01), .02, steel, 0); }
for (let i = 0; i < 26; i++) { const a = -TAU / 4 + (b.rng() - .5) * 2.6, d = 3.4 + 6 * Math.sqrt(b.rng()), s = .45 + b.rng() * .75; addBlob(b, { x: Math.cos(a) * d, y: S - .25 + b.rng() * .3, z: Math.sin(a) * d, rx: s * 1.3, ry: s * .6, rz: s, hex: [0x6b5a50, 0x70645a, 0x5a5650][i % 3], jit: .22, sub: 0, seed: 20 + i }); }
await finishModel(b, id, {});
