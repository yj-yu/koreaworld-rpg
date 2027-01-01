// Sangju Silver Sand Beach, Namhae: half-moon plaza on the sand edge with a festival stage, a moon sculpture and the pine grove behind.
// Sources: half-moon beach about 2 km long backed by dense pines (https://www.telltrip.com/domestic-travel/namhae-sangju-silver-sand-beach-travel-guide/,
// https://www.ktriptips.com/kor/tourspot/126084); shore road from OpenStreetMap (ODbL). Estimated: plaza, stage, sculpture, fittings, tree sizes.
import { createLeveled, addBox, addStrut, ribbon, tube, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, stairs, lampPost, TAU } from './parts.mjs';
import { blob, pine, sector, band } from './shapes.mjs';

const SAND = 0xc9bda3, STONE = 0xb7b0a1, PALE = 0xd0cabb, WHITE = 0xd8d6d0, STEEL = 0x9ba5a9, WOOD = 0x9a7d5f, DARK = 0x50585b, SEA = 0x4f8295;
export function sangju() {
  const R = createLeveled({ seed: 73, flat: true }), L = placedL(R, { ry: .4 }), { b, d } = L, P = Math.PI, Y = .22;
  // Half-moon paving opening to the sea, rings in two sand tones, low kerb.
  const rings = [[0, 3.2, PALE], [3.2, 3.6, SEA], [3.6, 7, SAND], [7, 7.4, SEA], [7.4, 11, PALE], [11, 11.4, SEA], [11.4, 15, SAND]];
  for (const [a, c, h] of rings) sector(b, 0, -3, a, c, 0, P, Y, h, 22);
  b.pushQuad(0, [-15, Y, -9.5], [-15, Y, -3], [15, Y, -3], [15, Y, -9.5], STONE, [0, 1, 0]);
  band(b, 0, -3, 15, 0, P, -2.5, Y, 0xa39c8d, 1, 22); addBox(b, -15.1, -15, -2.5, Y, -9.5, -3, 0xa39c8d); addBox(b, 15, 15.1, -2.5, Y, -9.5, -3, 0xa39c8d); addBox(b, -15, 15, -2.5, Y - .01, -9.6, -9.5, 0xa39c8d);
  for (const [r, y] of [[15.55, -.08], [16.1, -.38]]) { sector(b, 0, -3, r - .55, r, 0, P, y, STONE, 22); band(b, 0, -3, r, 0, P, y < -.2 ? -2.5 : y - .3, y, 0xa39c8d, 1, 22); }
  for (let k = 1; k < 22; k++) { const a = P * k / 22; for (const [r, t] of [[3.6, 7], [7.4, 11], [11.4, 15]]) d.pushQuad(0, ...[[r, -.012 / r], [t, -.012 / t], [t, .012 / t], [r, .012 / r]].map(([q, o]) => [Math.cos(a + o) * q, Y + .006, -3 + Math.sin(a + o) * q]), 0x9f9785, [0, 1, 0]); }
  for (let k = 1; k < 20; k++) ribbon(d, [[-15 + k * 1.5, Y + .006, -9.5], [-15 + k * 1.5, Y + .006, -3]], .03, 0x99917f, { across: [1, 0, 0] });
  // Curved seat walls on both sides, timber tops.
  for (const [a, c] of [[.12, .95], [P - .95, P - .12]]) { band(b, 0, -3, 13.6, a, c, Y, Y + .42, STONE, 1, 8); band(b, 0, -3, 13, a, c, Y, Y + .42, STONE, -1, 8); sector(b, 0, -3, 12.95, 13.65, a, c, Y + .47, WOOD, 8); band(b, 0, -3, 12.95, a, c, Y + .4, Y + .47, 0x7d654c, -1, 8); band(b, 0, -3, 13.65, a, c, Y + .4, Y + .47, 0x7d654c, 1, 8); for (const t of [a, c]) facet(b, [[13, Y], [13.6, Y], [13.6, Y + .44], [13, Y + .44]].map(([r, y]) => [Math.cos(t) * r, y, -3 + Math.sin(t) * r]), [0, 0, 4], STONE); }
  // Stage with steps under a white shell between three arches.
  const sy = Y + .9; addBox(b, -6.5, 6.5, 0, sy, -9.2, -3.6, 0x8f897d); addBox(b, -6.6, 6.6, sy, sy + .08, -9.3, -3.5, WOOD); for (let k = 1; k < 26; k++) ribbon(d, [[-6.6 + k * .507, sy + .085, -9.3], [-6.6 + k * .507, sy + .085, -3.5]], .025, 0x79624a, { across: [1, 0, 0] });
  for (const s of [-1, 1]) stairs(b, { x: s * 5, y: Y, z: -2.7, n: 5, rise: .18, run: .18, w: 2, foot: 0 });
  const A = [[-3.2, 6.9, 5.7, .9], [-6, 6.4, 4.7, .3], [-9.3, 5.6, 3.5, -.2]], arc = ([z, w, h, lean], t) => { const a = P * t; return [Math.cos(a) * w, sy * .1 + Math.sin(a) ** .8 * h + .3, z + Math.sin(a) * lean]; }, n = 14;
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const q = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]].map(([m, k]) => arc(A[m], k / n)); if (i > 0 && i < n - 1) { facet(b, q, [0, 1.5, -6], WHITE); facet(b, q.map(p => [p[0] * .99, p[1] - .06, p[2]]), [0, 40 + q[0][1], -6], 0xbab7ae); } }
  for (const [j, r] of [[0, .13], [1, .09], [2, .11]]) tube(b, Array.from({ length: 17 }, (_, i) => arc(A[j], i / 16)), r, STEEL, { sides: 6 });
  for (const s of [-1, 1]) for (const [z, w] of [[-3.2, 6.9], [-9.3, 5.6]]) addBox(b, s * w - .4, s * w + .4, -1, .62, z - .4, z + .4, 0xa39c8d);
  facet(b, [[-4.6, sy, -9.1], [4.6, sy, -9.1], [4.2, 3.3, -9.1], [-4.2, 3.3, -9.1]], [0, 1, -20], 0x5d8a9b); for (let k = 0; k < 3; k++) ribbon(d, Array.from({ length: 13 }, (_, i) => [-4 + i * .67, 1.75 + k * .4 + Math.sin(i * 1.05 + k) * .13, -9.06]), .09, [0xb9ced0, 0x86acb6, 0xd1d5cc][k]);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) { addBox(d, x - .16, x + .16, 5.28 - Math.abs(x) * .1, 5.55 - Math.abs(x) * .1, -3.15, -2.8, DARK); addBox(b, x - .13, x + .13, 5.2 - Math.abs(x) * .1, 5.28 - Math.abs(x) * .1, -3.1, -2.85, 0xffe6b8, GLOW, { bottom: true }); }
  // Silver half moon on a wave-shaped foot, facing the beach.
  const M = placedL(L, { x: 8.6, y: Y, z: 3.6, ry: -.35 }), cy = 2.35, seg = 22, rim = t => { const a = -2.0 + 4.0 * t; return [[Math.cos(a) * 2.1, cy + Math.sin(a) * 2.1], [.95 + Math.cos(a * .82) * 1.42 * (1 - 0), cy + Math.sin(a * .82) * 1.85]]; };
  const o = t => { const a = P * (-.55 + 1.1 * t) + P; return [Math.cos(a) * 2, cy + Math.sin(a) * 2]; }, inn = t => { const [x, y] = o(t), e = o(0), k = Math.sin(P * t); return [x + (1.18) * k, cy + (y - cy) * (1 - .16 * k)]; };
  for (let i = 0; i < seg; i++) { const t = i / seg, u = (i + 1) / seg, q = [o(t), o(u), inn(u), inn(t)], c = [-1.2, cy, 0]; for (const s of [1, -1]) facet(M.b, q.map(([x, y]) => [x, y, s * .2]), [q[0][0], q[0][1], 0], 0xc4c9ca); facet(M.b, [[...o(t), .2], [...o(u), .2], [...o(u), -.2], [...o(t), -.2]], c, 0xa9b1b4); facet(M.b, [[...inn(t), .2], [...inn(u), .2], [...inn(u), -.2], [...inn(t), -.2]], [40, cy, 0], 0xa9b1b4); }
  blob(M.b, [-1.75, .2, 0], [1.2, .32, .7], SEA, { nu: 12, nv: 6 }); blob(M.b, [.1, .16, .1], [1.1, .24, .55], 0x7da3ac, { nu: 12, nv: 6 }); addBox(M.b, -3.2, 1.6, -.1, .1, -.95, .95, STONE);
  blob(M.b, [.55, cy + .05, 0], [.34, .34, .34], 0xd2ccba, { nu: 12, nv: 8 }); addStrut(M.b, [.45, .1, 0], [.55, cy - .2, 0], .035, STEEL);
  // Foot wash, benches, life guard chair.
  addBox(b, -10.8, -7.4, Y, Y + 1, 4.6, 4.85, PALE); addBox(b, -10.8, -7.4, Y, Y + .22, 4.85, 5.7, STONE); for (let k = 0; k < 4; k++) { addStrut(d, [-10.3 + k * .8, Y + .8, 4.85], [-10.3 + k * .8, Y + .8, 5.1], .025, STEEL); addStrut(d, [-10.3 + k * .8, Y + .8, 5.1], [-10.3 + k * .8, Y + .7, 5.1], .025, STEEL); }
  const T = placedL(L, { x: 0, y: Y, z: 9.4 }); for (const s of [-1, 1]) for (const z of [-.8, .8]) addStrut(T.b, [s * 1, -.8, z * 1.3], [s * .65, 3.4, z * .75], .06, WHITE); addBox(T.b, -.8, .8, 1.95, 2.05, -.8, .8, WOOD, 0, { bottom: true }); addBox(T.b, -.4, .4, 2.05, 2.5, -.4, .1, 0xc4623f); addBox(T.b, -.4, .4, 2.5, 3, -.4, -.32, 0xc4623f);
  for (const [p, q, h] of [[[-1, -1], [1, -1], 0xc4623f], [[1, -1], [1, 1], WHITE], [[1, 1], [-1, 1], 0xc4623f], [[-1, 1], [-1, -1], WHITE]]) facet(T.b, [[p[0], 3.4, p[1]], [q[0], 3.4, q[1]], [0, 3.95, 0]], [0, 0, 0], h); for (let k = 1; k < 6; k++) addStrut(T.d, [-.95, k * .36, -1.02 + k * .03], [.95, k * .36, -1.02 + k * .03], .025, STEEL);
  // Sea pines behind and beside the plaza.
  const spots = [[-17.5, -6], [-14.5, -13.5], [-10.8, -16.8], [-6.6, -13.2], [-2.4, -17.6], [1.9, -13.6], [6, -17], [9.8, -12.9], [13.7, -15.8], [17.6, -11], [17.8, -4.5], [-19.3, -13.8], [-14.8, -19.6]];
  spots.forEach(([x, z], k) => pine(L, x, z, 10.2 + (k * 37 % 11) * .28, k + 3, 0));
  for (const [x, z] of [[-13.8, -3.2], [13.8, -3.2], [-6.8, 7.8], [6.8, 7.8]]) lampPost(L, x, z, 4, Y);
  return R;
}
