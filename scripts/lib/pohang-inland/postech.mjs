// Cheongam plaza, Pohang University of Science and Technology. A statue of the founder in his
// coat and fedora stands on an inscribed pedestal on this campus since December 2011
// (https://www.kbmaeil.com/238045). The plaza sits in the 31 m wide walk between two mapped
// academic buildings (OpenStreetMap outlines), at their angle. Estimated: exact spot, plaza size,
// paving, statue height, wall, benches, lawns, tablets and lamps. No names are carved.
// Local frame: z along the walk, positive toward the north-east where the ground falls.
import { GLASS, GLOW, createLeveled, place, at, tube, addBox, lathe, surface, quadUp, lerp, TAU, ringLatLon } from './shared.mjs';

const G1 = 0xb9b4a9, G2 = 0xa49e93, G3 = 0x8d877d, DARK = 0x5a5854, BRONZE = 0x6a5540, BRZ2 = 0x544231, LAWN = 0x6f8a4c, STEEL = 0x54595c, LAMP = 0xe9e0cb;
export const FRAME = { ry: 2.258 };
const UP = .75, LOW = -.45, W = 11.5; // upper and lower floors

/** Smooth stack of ellipses [y, rx, rz, cx, cz]. */
const loft = (b, rows, hex, n = 12) => surface(b, (u, v) => { const t = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(t)), f = t - i, r = rows[i].map((a, k) => lerp(a, rows[i + 1][k], f)), a = -u * TAU; return [r[3] + Math.cos(a) * r[1], r[0], r[4] + Math.sin(a) * r[2]]; }, n, rows.length - 1, hex);

function statue({ b, d }, y0, z0, k) {
  const S = r => [y0 + r[0] * k, r[1] * k, r[2] * k, (r[3] || 0) * k, z0 + (r[4] || 0) * k], P = (x, y, z) => [x * k, y0 + y * k, z0 + z * k];
  for (const s of [-1, 1]) { // shoes and trousers
    loft(b, [[0, .055, .14, s * .1, .05], [.07, .05, .13, s * .1, .04], [.1, .03, .05, s * .1, -.02]].map(S), BRZ2, 8);
    loft(b, [[.05, .07, .08, s * .1, -.01], [.3, .075, .085, s * .1, 0], [.55, .09, .1, s * .09, 0]].map(S), BRONZE, 8);
  }
  loft(b, [[.4, .235, .165, 0, -.01], [.62, .225, .16], [.9, .205, .15], [1.02, .2, .145], [1.2, .225, .155], [1.36, .235, .145], [1.44, .2, .12], [1.5, .1, .085], [1.53, .062, .066]].map(S), BRONZE, 16);
  loft(b, [[.4, .235, .165, 0, -.01], [.4, .01, .01, 0, -.01]].map(S), BRZ2, 16);
  // Arms: right hand in the coat pocket, left hand holds a rolled paper.
  tube(b, [P(-.15, 1.445, 0), P(-.225, 1.4, 0), P(-.285, 1.24, -.02), P(-.31, 1.05, .02), P(-.24, .9, .11)], t => (t < .1 ? .035 : .076 - .02 * t) * k, BRONZE, { sides: 8 });
  tube(b, [P(.15, 1.445, 0), P(.225, 1.4, 0), P(.28, 1.24, -.01), P(.305, 1.02, .03), P(.3, .82, .1)], t => (t < .1 ? .035 : .076 - .026 * t) * k, BRONZE, { sides: 8 });
  loft(b, [[.72, .03, .035, .3, .125], [.77, .042, .05, .3, .12], [.83, .035, .04, .3, .1]].map(S), BRZ2, 8);
  tube(b, [P(.3, .74, -.02), P(.3, .8, .27)], .022 * k, G1, { sides: 7 });
  // Head, ears, nose and fedora.
  loft(b, [[1.5, .055, .06, 0, .01], [1.56, .066, .08, 0, .018], [1.63, .076, .094, 0, .012], [1.71, .077, .094, 0, .005], [1.75, .07, .085]].map(S), BRONZE, 12);
  loft(b, [[1.712, .08, .098], [1.705, .148, .17, 0, .01], [1.72, .15, .172, 0, .01], [1.735, .088, .108], [1.8, .083, .102], [1.845, .066, .085], [1.835, .012, .05]].map(S), BRZ2, 16);
  loft(d, [[1.735, .091, .111], [1.765, .09, .11]].map(S), DARK, 14);
  loft(d, [[1.585, .008, .012, 0, .098], [1.6, .016, .024, 0, .102], [1.655, .007, .01, 0, .1]].map(S), BRONZE, 6);
  for (const s of [-1, 1]) loft(d, [[1.6, .008, .012, s * .076, 0], [1.63, .013, .024, s * .079, 0], [1.665, .008, .014, s * .078, 0]].map(S), BRONZE, 5);
  // Coat opening, collar, belt line, buttons.
  const front = y => { const T = [[.4, .165], [.62, .16], [.9, .15], [1.02, .145], [1.2, .155], [1.36, .145], [1.44, .12], [1.5, .085]]; for (let i = 0; i + 1 < T.length; i++) if (y <= T[i + 1][0]) return lerp(T[i][1], T[i + 1][1], (y - T[i][0]) / (T[i + 1][0] - T[i][0])); return .085; };
  const ys = [.41, .62, .9, 1.02, 1.16]; for (let i = 0; i + 1 < ys.length; i++) d.pushQuad(0, P(.005, ys[i], front(ys[i]) + .006), P(.022, ys[i], front(ys[i]) + .006), P(.022, ys[i + 1], front(ys[i + 1]) + .006), P(.005, ys[i + 1], front(ys[i + 1]) + .006), 0x3d3024, [0, 0, 1]);
  for (const s of [-1, 1]) { b.pushTri(0, P(s * .01, 1.16, front(1.16) + .012), P(s * .13, 1.34, .135), P(s * .05, 1.5, .1), BRZ2, [0, 0, 1]); d.pushTri(0, P(s * .13, 1.34, .135), P(s * .12, 1.43, .115), P(s * .05, 1.5, .1), BRZ2, [0, 0, 1]); d.pushQuad(0, P(s * .11, .86, .139), P(s * .17, .9, .115), P(s * .17, .93, .115), P(s * .11, .89, .139), 0x3d3024, [0, 0, 1]); }
  for (const y of [.8, .94, 1.08]) loft(d, [[y - .012, .001, .001, .05, front(y) - .002], [y, .013, .011, .05, front(y)], [y + .012, .001, .001, .05, front(y) - .002]].map(S), BRZ2, 6);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .06 }, emissive: [1, .87, .62], seed: 9 }), { b, d } = L;
  place(L, FRAME, () => {
    // Two floors with retaining edges and five steps between them.
    const Z0 = -18.2, ZM = 4.5, Z1 = 17;
    addBox(b, -W, W, -3, UP, Z0, ZM, G1); addBox(b, -W, W, -4, LOW, ZM + 1.9, Z1, G1);
    for (let i = 0; i < 6; i++) addBox(b, -W + .5, W - .5, -3, UP - .2 * (i + 1) + (i === 5 ? .004 : 0), ZM + .38 * i, ZM + .38 * (i + 1), i % 2 ? G1 : G2);
    for (const s of [-1, 1]) { addBox(b, s * (W - .5), s * W, -3, UP + .12, ZM, ZM + 2.3, G2); for (const z of [ZM + .15, ZM + 2.1]) tube(b, [[s * 3.6, z < 6 ? UP : LOW, z], [s * 3.6, (z < 6 ? UP : LOW) + .9, z]], .03, STEEL, { sides: 5 }); tube(b, [[s * 3.6, UP + .9, ZM + .15], [s * 3.6, LOW + .9, ZM + 2.1]], .035, STEEL, { sides: 5 }); }
    for (let i = 0; i < 3; i++) addBox(b, -W + .8, W - .8, -4, LOW - .16 * (i + 1), Z1, Z1 + .38 * (i + 1), i % 2 ? G1 : G2);
    // Paving: dark bands in the standard version, joints up close.
    const band = (x0, x1, z0, z1, y, hex, k = b) => quadUp(k, x0, x1, z0, z1, y + .012, hex);
    for (const x of [-2.6, 2.3]) { band(x, x + .3, Z0, ZM, UP, G3); band(x, x + .3, ZM + 2.3, Z1, LOW, G3); }
    for (let z = -14; z < 4; z += 3.2) for (const [a, c] of [[-W, -2.6], [2.6, W]]) band(a, c, z, z + .3, UP, G2);
    for (let z = 8.2; z < 17; z += 3.2) for (const [a, c] of [[-W, -2.6], [2.6, W]]) band(a, c, z, z + .3, LOW, G2);
    for (let i = 0; i < 15; i++) band(-W + .75 + i * 1.6, -W + .77 + i * 1.6, Z0, ZM, UP + .003, DARK, d); for (let z = Z0 + .8; z < ZM; z += 1.6) band(-2.3, 2.3, z, z + .02, UP + .003, DARK, d);
    for (let i = 0; i < 15; i++) band(-W + .75 + i * 1.6, -W + .77 + i * 1.6, ZM + 2.3, Z1, LOW + .003, DARK, d); for (let z = 7.6; z < Z1; z += 1.6) band(-2.3, 2.3, z, z + .02, LOW + .003, DARK, d);
    // Statue on its pedestal: two base courses, dark die with a carved line, cap.
    const zs = -8.5; addBox(b, -2.1, 2.1, UP, UP + .22, zs - 2.1, zs + 2.1, G2); addBox(b, -1.6, 1.6, UP + .22, UP + .44, zs - 1.6, zs + 1.6, G1);
    addBox(b, -1.05, 1.05, UP + .44, UP + 2.2, zs - 1.05, zs + 1.05, 0x6b6964); addBox(b, -1.2, 1.2, UP + 2.2, UP + 2.42, zs - 1.2, zs + 1.2, G1, 0, { bottom: true });
    addBox(d, -.8, .8, UP + .9, UP + 1.8, zs + 1.05, zs + 1.075, 0x4c4a46); for (let i = 0; i < 3; i++) addBox(d, -.6, .6 - i * .12, UP + 1.55 - i * .2, UP + 1.6 - i * .2, zs + 1.075, zs + 1.09, G1);
    statue(L, UP + 2.42, zs, 1.72);
    // Curved granite wall behind, coping, pilasters and a blank dark tablet each side.
    const R = 8.2, a0 = Math.PI * 1.17, a1 = Math.PI * 1.83, n = 20, A = i => lerp(a0, a1, i / n), Q = (r, a, y) => [Math.cos(a) * r, y, zs + Math.sin(a) * r], top = UP + 2.5;
    for (let i = 0; i < n; i++) { const p = A(i), q = A(i + 1), m = (p + q) / 2, nn = [-Math.cos(m), 0, -Math.sin(m)], dark = (i > 2 && i < 8) || (i > 11 && i < 17);
      b.pushQuad(0, Q(R, p, UP), Q(R, p, top), Q(R, q, top), Q(R, q, UP), i % 2 ? G1 : 0xb1aca1, nn); b.pushQuad(0, Q(R + .55, p, -3), Q(R + .55, p, top), Q(R + .55, q, top), Q(R + .55, q, -3), G2, nn.map(v => -v));
      b.pushQuad(0, Q(R - .1, p, top), Q(R - .1, p, top + .16), Q(R - .1, q, top + .16), Q(R - .1, q, top), G2, nn); b.pushQuad(0, Q(R - .1, p, top + .16), Q(R + .65, p, top + .16), Q(R + .65, q, top + .16), Q(R - .1, q, top + .16), 0xc2bdb2, [0, 1, 0]); b.pushQuad(0, Q(R + .65, p, top), Q(R + .65, p, top + .16), Q(R + .65, q, top + .16), Q(R + .65, q, top), G2, nn.map(v => -v));
      if (dark) b.pushQuad(0, Q(R - .04, p, UP + .75), Q(R - .04, p, UP + 2), Q(R - .04, q, UP + 2), Q(R - .04, q, UP + .75), 0x4e4d4a, nn);
      b.pushQuad(0, Q(R - .5, p, UP + .42), Q(R, p, UP + .42), Q(R, q, UP + .42), Q(R - .5, q, UP + .42), G2, [0, 1, 0]); b.pushQuad(0, Q(R - .5, p, UP), Q(R - .5, p, UP + .42), Q(R - .5, q, UP + .42), Q(R - .5, q, UP), G3, nn);
      b.pushQuad(GLOW, Q(R - .52, p, UP + .3), Q(R - .52, p, UP + .36), Q(R - .52, q, UP + .36), Q(R - .52, q, UP + .3), LAMP, nn);
      for (const y of [.62, 2.15]) d.pushQuad(0, Q(R - .012, p, UP + y), Q(R - .012, p, UP + y + .025), Q(R - .012, q, UP + y + .025), Q(R - .012, q, UP + y), DARK, nn); }
    for (const a of [a0, a1]) { const c = Q(R + .27, a, 0); addBox(b, c[0] - .5, c[0] + .5, -3, top + .35, c[2] - .5, c[2] + .5, G2); addBox(b, c[0] - .58, c[0] + .58, top + .35, top + .5, c[2] - .58, c[2] + .58, G1, 0, { bottom: true }); }
    // Lawn beds with kerbs, small tablets for planted memorial trees, timber topped benches.
    for (const s of [-1, 1]) {
      const x0 = s * 7.6, x1 = s * (W - .25); addBox(b, x0 - .15 * s, x1 + .15 * s, UP, UP + .3, -5.2, 3.4, G2); addBox(b, x0 + .15 * s, x1 - .15 * s, UP + .3, UP + .36, -4.9, 3.1, LAWN);
      for (let i = 0; i < 4; i++) { const z = -4.1 + i * 2.1, x = s * 8.35; b.pushQuad(0, [x - .3, UP + .36, z + .32], [x + .3, UP + .36, z + .32], [x + .3, UP + .72, z - .02], [x - .3, UP + .72, z - .02], G1, [0, 1, 1]); addBox(b, x - .3, x + .3, UP + .3, UP + .7, z - .12, z - .02, G3); d.pushQuad(0, [x - .22, UP + .455, z + .245], [x + .22, UP + .455, z + .245], [x + .22, UP + .655, z + .055], [x - .22, UP + .655, z + .055], DARK, [0, 1, 1]); }
      addBox(b, s * 7.6 - .15 * s, x1 + .15 * s, LOW, LOW + .3, 8.4, 15.6, G2); addBox(b, x0 + .15 * s, x1 - .15 * s, LOW + .3, LOW + .36, 8.7, 15.3, LAWN);
      for (const [z, y] of [[-3.6, UP], [.8, UP], [10, LOW], [13.8, LOW]]) { const x = s * 6.6; addBox(b, x - .24, x + .24, y + .38, y + .46, z - 1, z + 1, 0x8c6b48, 0, { bottom: true }); for (const o of [-.75, .75]) addBox(b, x - .2, x + .2, y, y + .38, z + o - .09, z + o + .09, G3); for (const o of [-.08, .08]) addBox(d, x + o - .008, x + o + .008, y + .455, y + .464, z - 1, z + 1, 0x4a3828); }
      // Lamp posts with a flat head.
      for (const [z, y] of [[-10.5, UP], [3.95, UP], [16.2, LOW]]) { const x = s * 10.9; addBox(b, x - .16, x + .16, y, y + .25, z - .16, z + .16, G3); tube(b, [[x, y + .2, z], [x, y + 4.4, z]], .055, STEEL, { sides: 6 }); lathe(b, x, z, [[.06, y + 4.25], [.36, y + 4.5], [.36, y + 4.56], [.05, y + 4.62]], STEEL, { sides: 10 }); lathe(b, x, z, [[.1, y + 4.02], [.17, y + 4.3]], LAMP, { sides: 8, bucket: GLOW }); }
      for (const z of [ZM - .4]) for (const x of [s * 1.8, s * 5.4]) { tube(d, [[x, UP, z], [x, UP + .7, z]], .06, STEEL, { sides: 6 }); }
    }
  });
  return L;
}
const p2 = (x, z) => at(FRAME, [x, z]);
export const SITE = { at: ringLatLon(36.0129, 129.322, [[-43.7, -18.5]])[0], er: 14, dem: 52, ring: [[-11.8, -18.5], [11.8, -18.5], [11.8, 17.3], [-11.8, 17.3]].map(p => p2(...p)), h: 6.3, r: 22, near: 700, night: 1,
  coll: [{ pts: [[-11.5, -18.2], [11.5, -18.2], [11.5, 4.5], [-11.5, 4.5]].map(p => p2(...p)), h: UP }, { pts: [[-1.2, -9.7], [1.2, -9.7], [1.2, -7.3], [-1.2, -7.3]].map(p => p2(...p)), h: 6 },
    ...[0, 1, 2, 3, 4].map(i => { const a = Math.PI * (1.17 + .132 * i), c = a + Math.PI * .132, f = (r, t) => p2(Math.cos(t) * r, -8.5 + Math.sin(t) * r); return { pts: [f(7.9, a), f(8.8, a), f(8.8, c), f(7.9, c)], h: 3.4 }; })],
  notes: 'A founder statue in coat and fedora on an inscribed pedestal since December 2011, from https://www.kbmaeil.com/238045. Neighbouring buildings and their angle from OpenStreetMap (ODbL). The exact spot, plaza size, statue height, wall, paving, benches and lamps are estimated.',
  note: '포스텍 강의동 사이 보행로에 코트와 중절모 차림의 설립자 동상, 둥근 화강석 벽과 계단, 의자와 등이 있는 청암 광장이 보입니다.' };
