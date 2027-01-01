// The 40-step stair of Jungang-dong in its real gap between two rows of houses, with the egg-shaped monument
// stone at the foot, the middle rail, and the bronze accordion player on his bench two thirds of the way up.
// Place: gap between the OSM house outlines (ODbL) where the stair shows in the aerial view; look from visitor photos
// (Korea Tourism Organization), looked at only. Estimated: tread and riser. The rise follows the terrain model,
// so it is somewhat gentler than the real stair.
import { createLeveled, addBox, addBlob, lathe, ribbon, surface, tube } from '../leveled-kit.mjs';
import { tone } from './kit.mjs';
import { place, range } from './shared.mjs';

const ST = [0xa39c90, 0x9b9488, 0xaaa396, 0x979084, 0xa59b8b], BZ = 0x4d4a45, IR = 0x9ea2a2, W = 2.6, N = 40, TR = .362, R = .1175, Z0 = 7.2, Y0 = -2.05;
const zAt = i => Z0 - i * TR, yAt = i => Y0 + i * R, lineY = z => Y0 + (Z0 - z) / TR * R;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 75, matte: { rough: .86, metal: 0 } }), { b, d } = L;
  // Steps: worn granite in changing tones, darker under each nosing, split into long blocks close by.
  for (const i of range(N)) { const z = zAt(i), y = yAt(i), c = ST[(i * 7) % 5]; b.pushQuad(0, [-W, y - .02, z], [W, y - .02, z], [W, y + R, z], [-W, y + R, z], tone(c, .66), [0, 0, 1]); b.pushQuad(0, [-W, y + R, z], [W, y + R, z], [W, y + R, z - TR], [-W, y + R, z - TR], c, [0, 1, 0]);
    d.pushQuad(0, [-W, y + R + .004, z], [W, y + R + .004, z], [W, y + R + .004, z - .045], [-W, y + R + .004, z - .045], tone(c, 1.1), [0, 1, 0]); for (const k of [0, 1, 2]) { const x = -W + 1.1 + k * 1.55 + (i % 3) * .3; d.pushQuad(0, [x, y + R + .005, z], [x + .02, y + R + .005, z], [x + .02, y + R + .005, z - TR], [x, y + R + .005, z - TR], 0x6d675d, [0, 1, 0]); if ((i + k) % 3 === 0) d.pushQuad(0, [x + .1, y + R + .003, z - .05], [x + .9, y + R + .003, z - .05], [x + .8, y + R + .003, z - TR + .02], [x + .2, y + R + .003, z - TR + .02], tone(c, .88), [0, 1, 0]); } }
  const zT = zAt(N), yT = yAt(N);
  for (const [z0, z1, y0, y1] of [[zT - 2.6, zT, yT, yT]]) { b.pushQuad(0, [-W, y0, z0], [W, y0, z0], [W, y1, z1], [-W, y1, z1], 0x8f8b82, [0, 1, 0]); }
  // Paving slab at the foot and stone cheeks, one course above the steps.
  addBox(b, -W - .35, W + .35, Y0 - 1.5, Y0 + .02, Z0, Z0 + 1.5, 0xb0a99b);
  for (const s of [-1, 1]) { const x0 = s * W, x1 = s * (W + .32), P = (x, z, o) => [x, lineY(z) + o, z], a = Z0 + .15, c = zT - .3; for (const x of [x0, x1]) b.pushQuad(0, P(x, a, -2.4), P(x, c, -2.4), P(x, c, .3), P(x, a, .3), 0x8f887b, [x === x1 ? s : -s, 0, 0]); b.pushQuad(0, P(x0, a, .3), P(x1, a, .3), P(x1, c, .3), P(x0, c, .3), 0xb3ab9d, [0, 1, 0]); b.pushQuad(0, P(x0, a, -1.5), P(x1, a, -1.5), P(x1, a, .3), P(x0, a, .3), 0xa39c8e, [0, 0, 1]); for (let z = a - 1.2; z > c; z -= 1.2) d.pushQuad(0, P(x0, z, .305), P(x1, z, .305), P(x1, z - .025, .305), P(x0, z - .025, .305), 0x7a7367, [0, 1, 0]); }
  // Side rail at the south side's lower half, middle rail from the stone to the lamp pole at the top.
  const rail = (x, za, zb, n) => { tube(b, [[x, lineY(za) + .95, za], [x, lineY(zb) + .95, zb]], .032, IR, { sides: 6 }); for (const i of range(n + 1)) { const z = za + (zb - za) * i / n; tube(b, [[x, lineY(z), z], [x, lineY(z) + .95, z]], .026, IR, { sides: 5 }); } };
  rail(-W + .2, 6.8, 1.4, 4); rail(0, 6.1, -1.1, 4); rail(0, -3.2, -6.8, 2); ribbon(d, [[-W + .2, lineY(6.8) + .5, 6.8], [-W + .2, lineY(1.4) + .5, 1.4]], .035, IR);
  tube(b, [[0, yT, -7.6], [0, yT + 6.6, -7.6]], t => .13 - t * .045, 0x8d8f8c, { sides: 7 }); ribbon(b, [[-.55, yT + 6.1, -7.6], [.55, yT + 6.1, -7.6]], .08, 0x777a78); addBox(d, -.18, .18, yT + 4.6, yT + 5.2, -7.45, -7.2, 0x9a9c98);
  // Ivy over the cheek at the lower left.
  for (const [x, z, r, h] of [[-2.7, 5.4, .55, .75], [-2.75, 4.3, .6, 1], [-2.7, 3.2, .55, .85], [-2.75, 2.2, .45, .6]]) addBlob(b, { x, y: lineY(z) + h * .7, z, rx: r * .5, ry: h * .6, rz: r, seed: Math.round(z * 10), jit: .25, hex: 0x5a6b3c, shadeHex: 0x3d4a2b, sunHex: 0x758248 });
  // Monument: natural egg-shaped stone on a cut base, with one column of characters.
  const mz = 7.05, my = Y0 + .02; addBox(b, -.36, .36, my, my + .26, mz - .24, mz + .24, 0xaaa79c); addBox(b, -.27, .27, my + .26, my + .36, mz - .18, mz + .18, 0x9a978c);
  const prof = v => .19 + .36 * Math.sin(Math.PI * (.12 + .86 * v)) ** .75; surface(b, (u, v) => { const a = u * Math.PI * 2, r = v > .985 ? 0 : prof(v) * (1 - Math.max(0, v - .85) * 1.7), lean = .05 * Math.sin(v * 3); return [Math.cos(a) * r * .92 + lean, my + .36 + v * 1.72, mz + Math.sin(a) * r * .55]; }, 14, 9, (u, v) => tone(0xa29d90, .92 + .12 * Math.abs(Math.sin(u * 23 + v * 17))));
  // 40-step stair monument in seven characters, each as a few engraved strokes in a unit box.
  const CH = ['0,1,1,1 0,0,1,0 0,0,0,1 1,0,1,1 .35,1,.25,.4 .65,1,.7,.4', '0,.55,1,.55 .5,1,.5,0', '.05,1,.05,0 .05,1,.3,.85 .3,.85,.1,.6 .5,1,.5,.6 .5,.8,.7,.8 .8,1,.8,.6 .45,.45,.95,.45 .45,.45,.45,0 .95,.45,.95,0 .45,.22,.95,.22 .45,0,.95,0', '.2,1,.2,0 .2,.95,.45,1 .2,.65,.45,.65 0,.3,.45,.38 .6,1,.6,.6 .6,1,.85,1 .85,1,.95,.6 .55,.45,.95,.45 .95,.45,.5,0 .6,.35,1,0', '.2,1,0,.75 0,.75,.35,.72 .35,.9,.05,.5 .05,.5,.4,.5 .2,.5,.2,0 .05,.3,.02,.1 .55,.95,.95,.95 .95,.95,.95,.55 .55,.55,.95,.55 .55,.55,.55,.05 .55,.05,1,.05', '.5,1,0,.65 .5,1,1,.65 .3,.7,.7,.7 .3,.55,.75,.55 .1,.35,.05,.1 .3,.35,.35,.05 .35,.05,.75,.05 .85,.35,.95,.15', '0,.95,.45,.95 .2,.95,0,.4 .1,.5,.4,.5 .4,.5,.4,.1 .1,.5,.1,.1 .1,.1,.4,.1 .55,.9,.95,.9 .55,.9,.55,.5 .95,.9,.95,.5 .55,.5,.95,.5 .5,.3,1,.3 .75,.5,.75,0'];
  CH.forEach((g, i) => { const w = .115, y = my + 1.76 - i * .168, zf = v => mz + prof((v - my - .36) / 1.72) * .55 + .012; for (const q of g.split(' ')) { const [x0, y0, x1, y1] = q.split(',').map(Number), P = (u, v) => [.03 + (u - .5) * w, y + v * w, zf(y + v * w)]; ribbon(d, [P(x0, y0), P(x1, y1)], .011, 0x4b4841, { across: Math.abs(x1 - x0) > Math.abs(y1 - y0) ? [0, 1, 0] : [1, 0, 0] }); } });
  // Bronze accordion player on a bench.
  { const k = 27, y = yAt(k + 1), z = zAt(k) - .2, x = .12, P = (a, h, c) => [x + a, y + h, z + c], T = (pts, r, to = b) => tube(to, pts.map(p => P(...p)), r, BZ, { sides: 6 });
    addBox(b, x - .95, x + .8, y + .42, y + .48, z - .2, z + .2, BZ, 0, { bottom: true }); for (const s of [-.8, .65]) addBox(b, x + s - .06, x + s + .06, y - R * 1.2, y + .42, z - .17, z + .17, BZ);
    lathe(b, x, z - .03, [[.2, y + .46], [.23, y + .64], [.2, y + .82], [.25, y + 1.02], [.2, y + 1.1], [.07, y + 1.14]], BZ, { sides: 8 }); lathe(b, x, z, [[.05, y + 1.12], [.07, y + 1.18], [.105, y + 1.25], [.115, y + 1.33], [.1, y + 1.4]], tone(BZ, 1.12), { sides: 8 }); lathe(b, x, z, [[.19, y + 1.37], [.19, y + 1.39], [.12, y + 1.4], [.105, y + 1.51], [0, y + 1.52]], tone(BZ, .8), { sides: 8 });
    for (const s of [-1, 1]) { T([[s * .11, .54, 0], [s * .19, .56, .4], [s * .2, -.02, .5]], t => .1 - t * .035); addBox(b, x + s * .2 - .055, x + s * .2 + .055, y - R - .02, y - .01, z + .44, z + .72, BZ); T([[s * .24, 1.02, -.02], [s * .4, .78, .1], [s * .36, .78, .3]], t => .068 - t * .02); addBox(b, x + s * .31 - .05, x + s * .31 + .05, y + .62, y + 1.02, z + .16, z + .38, tone(BZ, 1.35)); }
    for (const i of range(10)) { const f = u => -.26 + .052 * u, o = u => u % 2 ? .025 : 0; d.pushQuad(0, P(f(i), .64, .36 - o(i)), P(f(i + 1), .64, .36 - o(i + 1)), P(f(i + 1), 1, .36 - o(i + 1)), P(f(i), 1, .36 - o(i)), tone(BZ, i % 2 ? .75 : 1.2), [0, 0, 1]); } addBox(b, x - .26, x + .26, y + .64, y + 1, z + .16, z + .33, tone(BZ, .95)); }
  place(L, -Math.PI / 2 - .04);
  return L;
}
