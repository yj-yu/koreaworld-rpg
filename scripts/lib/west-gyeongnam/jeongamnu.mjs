// Jeongamnu: raised pavilion of three by two bays (1935) on the hill at the old Jeongam ferry,
// with the cauldron rock (Sotbawi) standing at the water's edge below it. Front (local +z) looks at the river.
// The town side (local -z) follows a tourism photograph (korean.visitkorea.or.kr, viewed only): low floor
// one step above the lawn, red balustrade open in the middle bay, stepping stones up the slope.
import { addBox, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, terrace, tone } from './timber.mjs';
import { pavilion } from '../r8-inland/pavilion.mjs';

export const FRAME_OF = { x: 0, z: 0, ry: 52 * Math.PI / 180 };
export const ROCK = { x: 26.4, y: -6.3, z: 40.2, ry: .5 };
const PAINT = { post: 0x96302b, low: 0x96302b, frame: 0x7a2c28, beam: 0x33594e, fill: 0x3f6457, block: 0x3c5877, plate: 0x74322b, spot: [0xb0603f, 0x3b5585, 0xc3b68d], soffit: 0x36554a, rafter: 0x43695b, tip: 0xb0603f, eave: 0x6d3029, gable: 0x74322b, tile: 0x50545a, rib: 0x73787d, ridge: 0x3f4449, tileEnd: 0x858a8d,
  rail: { sill: 0x9c322d, panel: 0x92302b, bracket: 0xa53a33, hand: 0xa53a33, hole: null, h: .78, lean: .14, gap: .7, fascia: .26 } };

/** Lumpy rock, flat facets, wider at the shoulder than at the foot when under is less than one. */
function rock(b, x, z, y, rx, rz, h, seed, under = 1, hex = 0x837e74) {
  const rng = mulberry32(seed), n = 11, m = 5, j = Array.from({ length: (n + 1) * (m + 1) }, () => .74 + rng() * .5), pt = (i, k) => { const v = k / m, a = (i % n) / n * Math.PI * 2, prof = (v < .45 ? under + (1 - under) * v / .45 : Math.sqrt(Math.max(0, 1 - ((v - .45) / .55) ** 1.9))) * j[(i % n) * (m + 1) + k]; return [x + Math.cos(a) * rx * prof, y + v * h * (k === m ? .97 : .9 + j[(i % n) * (m + 1) + k] * .1), z + Math.sin(a) * rz * prof]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const [p, q, r, s] = [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], o = [p[0] + r[0] - 2 * x, .2 + (k >= 3 ? 3 * rx : 0), p[2] + r[2] - 2 * z]; for (const t of [[p, q, r], [p, r, s]]) { const u = t[1].map((v, w) => v - t[0][w]), v = t[2].map((c, w) => c - t[0][w]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], g = f[0] * o[0] + f[1] * o[1] + f[2] * o[2] < 0; b.pushTri(0, t[0], g ? t[2] : t[1], g ? t[1] : t[2], tone(hex, .72 + j[i * (m + 1) + k] * .28)); } }
}

export function jeongamnu(L) {
  const { b, d } = L;
  place(L, FRAME_OF, L => {
    const X = 3.9, Z = 2.6, xs = [-X, -1.45, 1.45, X], zs = [-Z, 0, Z], g = .35, F = 1.2, T = 3.85;
    // Hill terrace of rough stone with kerb, stairs up from the rear and west.
    terrace(b, -6.6, 6.6, -5, 5.2, -4.5, g, { course: .5, len: 1.0, hex: 0x989286, vary: .12, cap: 0x9b9680, floor: 0x89875f });
    pavilion(L, { xs, zs, F, T, foot: () => g, pal: PAINT, floor: 0x8f7a60, over: .8, eave: 1.85, rise: 2.8, lowR: .22, postR: .195, stone: .3, gates: [[2, 3.6, 5.8]], board: 2 });
    // Two long granite steps in front of the open bay, pale paint bands round the post heads.
    addBox(b, -1.5, 1.5, g - .3, g + .5, -4.3, -3.55, 0xaaa69c); addBox(b, -1.7, 1.7, g - .3, g + .24, -4.75, -4.3, 0xa29e94);
    for (const x of xs) for (const z of [-Z, Z]) addBox(d, x - .2, x + .2, T - .34, T - .26, z - .2, z + .2, 0xc9c1a8, 0, { bottom: true });
    for (const x of [-2.65, 0, 2.65]) { addBox(b, x - .13, x + .13, T - .42, T - .1, -.13, .13, 0xf3d9a4, GLOW, { bottom: true }); addBox(d, x - .015, x + .015, T - .1, T + .3, -.015, .015, 0x5f4b39); }
    // Bedrock breaking out round the terrace, stone lantern free yard, low stele and path slabs.
    for (const [x, z, y, a, c, h, s] of [[-7.4, 4.4, -3.6, 1.9, 1.6, 3.5, 3], [-4.2, 6.1, -4.2, 2.2, 1.5, 3.2, 5], [1.5, 6.3, -4.6, 2.6, 1.6, 3.1, 7], [6.3, 5.5, -4, 1.8, 1.7, 3.6, 9], [8, 1, -3.2, 1.4, 1.9, 2.9, 11], [-1.5, 8.2, -5, 1.7, 1.2, 2.4, 13]]) rock(b, x, z, y, a, c, h, s);
    const rs = mulberry32(8); for (let k = 0; k < 14; k++) { const z = -5.6 - (k >> 1) * .85, x = (k % 2 ? .55 : -.55) + (rs() - .5) * .3, w = .4 + rs() * .14, q = .26 + rs() * .1, y = .12 - (k >> 1) * .05; addBox(b, x - w, x + w, y - 1.2, y, z - q, z + q, tone(0x8b8d8c, .9 + rs() * .22)); }
  });
  // Cauldron rock: a rounded body on narrower footing, cleft on top.
  place(L, ROCK, L => { const { b } = L; rock(b, 0, 0, -2.5, 3.9, 3.1, 6.6, 21, .68, 0x8f897d); rock(b, -2.6, 1.2, -2.5, 1.9, 1.7, 4.4, 23, .8, 0x858075); rock(b, 2.7, -1, -2.5, 1.7, 1.8, 3.7, 25, .8, 0x979184); });
}
