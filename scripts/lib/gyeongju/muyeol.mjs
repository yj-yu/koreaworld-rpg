// Tomb of King Muyeol, Seoak-dong. Published (encykorea.aks.ac.kr E0032815, E0032864): round
// mound, perimeter 112 m, about 13 m high, plain ring of natural stones, lowest of five mounds
// on an east slope; tortoise base with a hexagon shell and a dragon capstone, 2.1 m high
// together, stele body lost, stone base under the tortoise. The 13 m is read from the low east
// foot. Ground heights: terrain model. Places of the mound, the paved
// altar court on its east side and the pavilion follow aerial views. Estimated: mound profile,
// stones, altar, the pavilion's bays (three by two) and the figure detail.
import { addBlob, addBox, addTaperedBox, addPolyFrustum, surface, tube, ribbon, mulberry32, hexToLinear } from '../leveled-kit.mjs';
import { kit, both, block, ball, shades, altar, stele } from './parts.mjs';
import { body, giwaRoof, place, terrace, steps, rewind } from '../andong/hanok.mjs';

// Ground height above the origin, every 12 m from x = -36 and z = -36.
const G = [[2.8, 1.9, 1, 0.2, -0.4, -1.7, -3.2, -3.9, -4.7, -4.9, -5.1], [2.4, 1.9, 1.2, 0.3, -0.5, -1.5, -2.8, -3.8, -4.7, -5.2, -5.5], [2, 1.7, 0.9, 0.3, -0.4, -1.1, -2.2, -3.7, -4.7, -5.6, -6], [1.6, 0.9, 0.2, 0, 0.1, -0.5, -2.2, -3.8, -4.7, -5.5, -6.3], [1.1, 0.9, 0.1, -0.1, 0.3, -0.4, -2.3, -3.8, -4.7, -5.4, -6.5], [1, 0.5, 0.2, 0.1, -0.1, -0.8, -2.2, -3.8, -4.7, -5.3, -6.5], [0.3, -0.4, -0.2, -0.1, -0.8, -1.6, -2.5, -3.8, -4.9, -5.6, -6.7]];
export const ground = (x, z) => {
  const u = Math.min(9.999, Math.max(0, (x + 36) / 12)), v = Math.min(5.999, Math.max(0, (z + 36) / 12)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - c) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * c;
};
export const R = 17.8, TOP = 11.6, PAV = { x: 71.5, z: -21.5, ry: -.12 }, ALTAR = [0, 22.6];

export function build() {
  const L = kit({ flat: true, matte: { rough: .92, metal: 0 }, seed: 14 }), { b, d } = L, S = shades(77), q = mulberry32(8);
  // Mound: steep foot, round crown, foot line on the sloping ground.
  const [t0, t1] = [0x66734c, 0x727b56].map(hexToLinear), dome = (a, k) => { const r = (R - .5) * k, x = Math.cos(a) * r, z = Math.sin(a) * r, s = Math.max(0, 1 - k ** 2.15) ** .8; const e = ground(Math.cos(a) * R, Math.sin(a) * R) + .35; return [x, e * (1 - s) + TOP * s, z]; };
  surface(b, (u, v) => dome(-u * Math.PI * 2, 1 - v), 52, 13, (u, v) => { const t = .5 + .22 * Math.sin(u * 25 + v * 6) + .2 * Math.sin(u * 63 - v * 13), k = .9 + .14 * v; return t0.map((c, i) => (c + (t1[i] - c) * t) * k); });
  surface(b, (u, v) => { const a = -u * Math.PI * 2, r = R - .5 + (1 - v) * .5, x = Math.cos(a) * r, z = Math.sin(a) * r, e = ground(Math.cos(a) * R, Math.sin(a) * R) + .35; return [x, e - (1 - v) * 2.6, z]; }, 44, 1, 0x6b7350);
  // Ring of half buried natural stones, some leaning on the foot of the mound.
  const n = 56;
  for (let i = 0; i < n; i++) {
    const a = (i + q() * .5) / n * Math.PI * 2, big = i % 6 === 0, r = R - .1 + q() * .35, x = Math.cos(a) * r, z = Math.sin(a) * r, w = big ? .75 + q() * .25 : .42 + q() * .3;
    addBlob(b, { x, y: ground(x, z) + (big ? .3 : .12), z, rx: w * (.8 + q() * .4), ry: big ? .7 + q() * .2 : .34 + q() * .2, rz: w * (.7 + q() * .4), hex: S.stone(), shadeHex: 0x7f7a6e, sunHex: 0xada697, jit: .2, sub: 0, flattenBottom: 1, skyBias: .1, seed: i + 3 });
    if (i % 2) { const e = r + .55; addBlob(d, { x: Math.cos(a + .03) * e, y: ground(x, z) + .04, z: Math.sin(a + .03) * e, rx: .28, ry: .2, rz: .24, hex: S.stone(), jit: .2, sub: 0, flattenBottom: 1, seed: i + 200 }); }
  }
  // Altar and name stone in front.
  const ay = ground(ALTAR[1], 0); place(L, { x: 0, y: ay, z: 0, ry: Math.PI / 2 }, L => { altar(L, ALTAR[0], ALTAR[1], 0, S); stele(L, 5.2, 23.4, 0, 1.55, S, { w: .62, t: .26 }); });
  for (let i = 0; i < 6; i++) for (let k = 0; k < 9; k++) { const x = 21.4 + i * 1.36 - (k - 4) * .22, z = -6 + k * 1.52; block(b, x, ground(x, z) - 1.1, z, 1.33, 1.16, 1.49, S.stone()); }

  // Pavilion over the tortoise.
  const py = Math.max(ground(PAV.x - 3, PAV.z), ground(PAV.x, PAV.z)) + .1;
  place(L, { ...PAV, y: py }, L => {
    const RED = 0x7d4134, xs = [-2.9, -1.05, 1.05, 2.9], zs = [-2.5, 0, 2.5];
    terrace(L.b, -4, 4, -3.6, 3.6, -2.6, .4, { course: .75, len: 2.3 }); steps(L.b, -1, 1, 3.6, 4.7, -.35, .4, 3);
    body(L, { xs, zs, y0: .4, y1: 3.3, r: .15, wood: RED, round: 8 });
    // Green lintel face, beam ends and red spear fence between the columns.
    for (const s of [-1, 1]) { addBox(L.b, -2.95, 2.95, 3.3, 3.5, s * 2.5 - .14, s * 2.5 + .14, 0x4f7a68, 0, { bottom: true }); addBox(L.b, s * 2.9 - .14, s * 2.9 + .14, 3.3, 3.5, -2.5, 2.5, 0x4f7a68, 0, { bottom: true }); for (const x of xs) addBox(L.b, x - .09, x + .09, 3.12, 3.34, s * 2.5 + (s > 0 ? .1 : -.6), s * 2.5 + (s > 0 ? .6 : -.1), 0x4f6c8c, 0, { bottom: true }); }
    const spears = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, m = Math.round(l / .2); for (const y of [.62, 1.35]) { ribbon(L.b, [[x0, y, z0], [x1, y, z1]], .1, RED); L.b.pushQuad(0, [x0 - uz * .05, y + .05, z0 - ux * .05], [x0 + uz * .05, y + .05, z0 + ux * .05], [x1 + uz * .05, y + .05, z1 + ux * .05], [x1 - uz * .05, y + .05, z1 - ux * .05], RED, [0, 1, 0]); } for (let k = 1; k < m; k++) { const x = x0 + ux * l * k / m, z = z0 + uz * l * k / m; ribbon(k % 2 ? L.b : L.d, [[x, .5, z], [x, 1.62, z]], .055, 0x8a4a3a, { across: [ux, 0, uz] }); } };
    for (const z of [-2.5, 2.5]) for (let i = 0; i < 3; i++) spears(xs[i], z, xs[i + 1], z); for (const x of [-2.9, 2.9]) for (let i = 0; i < 2; i++) spears(x, zs[i], x, zs[i + 1]);
    L.b.pushQuad(0, [-2.9, 3.45, -2.5], [2.9, 3.45, -2.5], [2.9, 3.45, 2.5], [-2.9, 3.45, 2.5], 0x7a5644, [0, -1, 0]);
    giwaRoof(L, { X: 4.6, Z: 4.15, y: 3.35, h: 2.5, g: .5, wx: 2.95, wz: 2.55, nu: 8, lift: .42, gap: .5, rafters: .56, wood: RED, soffit: 0x7a4c3c, rafter: 0x5c7d6d, gable: 0x9a6a55, tile: 0x4d5258, rib: 0x666b71 });
  });
  // Tortoise and capstone, facing the pavilion front.
  tortoise(both(L, { ...PAV, y: py + .4 }), S);
  rewind(L); L.py = py; return L;
}

/** Tortoise base 3.3 m long with the dragon capstone set on its back. Faces +z. */
function tortoise({ b, d }, S) {
  const C = 0xa8a193, D = 0x8d8678, LT = 0xb3ac9e, Y = .28;
  addBox(b, -1.3, 1.3, 0, Y, -1.65, 1.65, S.stone());
  const top = (u, v) => { const x = u * 1.12, z = v * 1.32, k = Math.min(1, Math.hypot(u, v)); return [x * (k > 1 ? 1 / k : 1), Y + .28 + .58 * Math.sqrt(Math.max(0, 1 - k * k * .97)), z - .16]; };
  surface(b, (u, v) => { const a = u * Math.PI * 2, k = 1 - v; return top(-Math.sin(a) * k, Math.cos(a) * k); }, 20, 6, C);
  // Scalloped cloud hem under the shell.
  surface(b, (u, v) => { const a = -u * Math.PI * 2, w = 1 + .05 * Math.sin(u * Math.PI * 14 * 2) * v; return [Math.sin(a) * 1.12 * w * (1 + .05 * v), Y + (v ? .42 : 0), Math.cos(a) * 1.32 * w * (1 + .05 * v) - .16]; }, 28, 1, D);
  surface(b, (u, v) => { const a = -u * Math.PI * 2, r = 1.05 - .09 * v; return [Math.sin(a) * 1.12 * r, Y + .42 + .06 * v, Math.cos(a) * 1.32 * r - .16]; }, 20, 1, LT);
  // Double hexagons on the shell.
  const s = .235;
  for (let j = -4; j <= 4; j++) for (let i = -3; i <= 3; i++) { const u0 = (i + (j % 2 ? .5 : 0)) * s * 1.75, v0 = j * s * 1.36; if (Math.hypot(u0, v0) > .85) continue; const P = Array.from({ length: 7 }, (_, k) => { const a = k / 6 * Math.PI * 2 + Math.PI / 6, p = top(u0 + Math.cos(a) * s * .93, v0 + Math.sin(a) * s * .83); return [p[0], p[1] + .012, p[2]]; }); for (let k = 0; k < 6; k++) ribbon(d, [P[k], P[k + 1]], .03, D, { across: [P[k][0] * .3, .9, P[k][2] * .3] }); }
  // Neck stretched up, head with brow, jaw, throat bands.
  tube(b, [[0, Y + .3, .95], [0, Y + .52, 1.32], [0, Y + .8, 1.5], [0, Y + 1, 1.62]], t => .34 - .1 * t, C, { sides: 10 });
  ball(b, 0, Y + 1.06, 1.7, .25, .2, .34, LT, 1); ball(b, 0, Y + .97, 1.8, .2, .1, .27, C, 1);
  for (const k of [-1, 1]) { ball(d, k * .17, Y + 1.16, 1.78, .07, .06, .07, D, 0); tube(d, [[k * .06, Y + 1.13, 2.02], [k * .2, Y + 1.02, 1.95], [k * .25, Y + 1.02, 1.7]], .02, D, { sides: 4 }); ball(d, k * .06, Y + 1.13, 2.02, .03, .02, .02, 0x6f695e, 0); }
  for (let i = 0; i < 5; i++) { const y = Y + .42 + i * .11, z = 1.42 + i * .055; tube(d, [[-.24 + i * .015, y + .05, z - .03], [0, y - .02, z + .22 - i * .015], [.24 - i * .015, y + .05, z - .03]], .022, D, { sides: 4 }); }
  // Forelegs reach ahead, hind legs push back. Toes: five in front, four behind.
  for (const k of [-1, 1]) {
    ball(d, k * .97, Y + .13, 1.3, .17, .13, .17, C, 1); ball(d, k * .91, Y + .12, -1.52, .16, .12, .16, C, 1);
    tube(d, [[k * .85, Y + .3, .7], [k * 1.05, Y + .2, 1.02], [k * .98, Y + .12, 1.3]], t => .2 - t * .06, C, { sides: 7 }); tube(d, [[k * .85, Y + .25, -1.05], [k * 1, Y + .17, -1.32], [k * .92, Y + .11, -1.52]], t => .19 - t * .06, C, { sides: 7 });
    for (let i = 0; i < 5; i++) ball(d, k * (.84 + i * .07), Y + .07, 1.41 - Math.abs(i - 2) * .02, .035, .06, .1, LT, 0);
    for (let i = 0; i < 4; i++) ball(d, k * (.81 + i * .07), Y + .07, -1.6, .035, .06, .08, LT, 0);
  }
  tube(d, [[0, Y + .35, -1.45], [.12, Y + .2, -1.6], [.3, Y + .16, -1.58]], .06, C, { sides: 5 });
  // Lotus seat, then the capstone: arched slab wrapped by three dragons on each side.
  addTaperedBox(b, -.72, .72, -.42, .1, -.6, .6, -.36, .04, Y + .76, Y + .98, LT);
  const y0 = Y + .98, arch = (o, z) => [-1, -.93, -.75, -.45, 0, .45, .75, .93, 1].map(t => [t * (.72 + o), y0 + .12 + (1.02 + o) * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.6)), z]);
  const F = arch(-.08, -.03), B = arch(-.08, -.33);
  for (let i = 0; i < 8; i++) { for (const [P, z] of [[F, 1], [B, -1]]) b.pushQuad(0, [P[i][0], y0, P[i][2]], [P[i + 1][0], y0, P[i + 1][2]], P[i + 1], P[i], C, [0, 0, z]); b.pushQuad(0, F[i], F[i + 1], B[i + 1], B[i], C, [F[i][0] + F[i + 1][0], 1, 0]); }
  addBox(b, -.7, .7, y0, y0 + .14, -.36, 0, D);
  for (const [o, z] of [[0, -.05], [.02, -.18], [0, -.31]]) tube(d, arch(o - .04, z), .085, z === -.18 ? LT : C, { sides: 5 });
  // Name panel framed by claws holding the pearl.
  for (const [z, m] of [[.0, 1], [-.36, -1]]) {
    d.pushQuad(0, [-.17, y0 + .24, z + m * .02], [.17, y0 + .24, z + m * .02], [.17, y0 + .74, z + m * .02], [-.17, y0 + .74, z + m * .02], 0x77715f, [0, 0, m]);
    for (const c of [-1, 0, 1]) if (m > 0) for (let r = 0; r < 3; r++) { const x = c * .1, y = y0 + .34 + r * .15; d.pushQuad(0, [x - .035, y - .045, .03], [x + .035, y - .045, .03], [x + .035, y + .045, .03], [x - .035, y + .045, .03], LT, [0, 0, 1]); }
    ball(d, 0, y0 + .88, z + m * .02, .09, .09, .06, LT, 0);
    for (const k of [-1, 1]) { tube(d, [[k * .55, y0 + .3, z], [k * .3, y0 + .52, z + m * .05], [k * .34, y0 + .82, z + m * .05], [k * .1, y0 + .9, z + m * .05]], .045, C, { sides: 5 }); ball(d, k * .66, y0 + .14, z, .13, .13, .1, LT, 0); tube(d, [[k * .5, y0 + .75, z], [k * .24, y0 + .98, z + m * .04], [k * .05, y0 + 1, z + m * .04]], .04, C, { sides: 4 }); }
  }
}
