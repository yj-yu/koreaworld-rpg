// Singok weir, the low dam across the Han River below Gimpo Bridge (1988): the long fixed crest from the Goyang bank to Baengma island with its line of
//   white water, the warning buoys above it, and the gated part between the island and Gimpo, five steel gates between six piers beside the road that crosses there.
// Places and lengths are read off satellite pictures by eye: crest 880 m, eight buoys 73 m apart, piers 22.7 m apart. ESTIMATES: heights of piers and hoists,
//   colours, and the drop. In life the tide moves the lower water by metres. The game has one level on both sides, so the crest is a low sill as at Jamsil.
import { tint } from './kit.js';
import { frame, createDam } from './jamsil-weir.js';
export const WY = 0, A = [-16077, -5679], B = [-16576, -4955], LIMIT = 3000;
const CONC = [.66, .65, .61], ROOF = [.42, .50, .56], WALL = [.76, .75, .71], GLASS = [.17, .21, .25], GATE = [.25, .36, .43], ORANGE = [.86, .38, .12];
// the gated part has its own line, from the island to Gimpo; d counts downstream, the road lies at d 0
export const GA = [-16781, -4769.5], GB = [-16875.4, -4706.7], TOP = 13.6;
const O = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], crest = frame(A, B, WY, O), gates = frame(GA, GB, WY, O);
export const { LEN, at } = crest, PIERS = Array.from({ length: 6 }, (_, i) => gates.LEN * i / 5), HALF = 1.5, BUOYS = [[658, 210], [612, 278], [567, 345], [520, 411], [475, 479], [428, 547], [382, 613], [334, 681]].map(([x, y]) => [-16368 + (x - 450) * 1.2222, -5303.4 + (y - 450) * 1.2222]);
const UP = -7; // the piers stand on the upper side of the road

export function shape() {
  const F = crest, { box } = F; F.reset(); F.sheet([...Array.from({ length: 39 }, (_, i) => 22 * i), 846, 857, 868, LEN], s => s < 846 ? 0 : s < 868 ? (s - 846) * .077 : 1.7 + (s - 868) * .155); // the river is drawn up to 3.5 m higher along the island
  // both ends: a block in the Goyang bank and the long ramp up onto the island
  box(-14, .4, -1.4, 2.4, -5, 8, CONC, tint(CONC, 1.05)); box(LEN - .4, LEN + 36, -1.4, 5, -4, 4, CONC, tint(CONC, 1.08));
  for (const [x, z] of BUOYS) { const s = (x - A[0]) * F.U[0] + (z - A[1]) * F.U[1], d = -(x - A[0]) * F.U[1] + (z - A[1]) * F.U[0]; box(s - 1.2, s + 1.2, -.4, .55, d - 1.2, d + 1.2, ORANGE, tint(ORANGE, 1.1)); box(s - .5, s + .5, .55, 2.3, d - .5, d + .5, ORANGE); box(s - .8, s + .8, 2.3, 2.6, d - .8, d + .8, [.9, .9, .88]); }
  // piers, hoist houses and gates
  const g = gates.into(F).box, face = gates.face;
  PIERS.forEach((s, i) => {
    g(s - HALF, s + HALF, -1.4, 5.6, UP - 8, UP + 3, CONC, tint(CONC, 1.05)); for (const d of [UP - 6, UP - 1]) g(s - 1.1, s + 1.1, 5.6, 10.6, d, d + 1.2, CONC);
    g(s - 2.6, s + 2.6, 10.6, 13.2, UP - 6.6, UP + .8, WALL, WALL, true); g(s - 3, s + 3, 13.2, TOP, UP - 7, UP + 1.2, ROOF, ROOF, true);
    for (const [d, e] of [[UP - 6.63, -1], [UP + .83, 1]]) for (const u of [-1.2, 1.2]) { const q = [[s + u - .6, 11.5, d], [s + u + .6, 11.5, d], [s + u + .6, 12.6, d], [s + u - .6, 12.6, d]]; face(e > 0 ? q : [q[1], q[0], q[3], q[2]], [0, 0, e], GLASS); }
    if (i === PIERS.length - 1) return;
    const a = s + HALF, b = PIERS[i + 1] - HALF, m = (a + b) / 2;
    g(a, b, -1.4, 4.6, UP - 3.4, UP - 2.9, GATE, tint(GATE, 1.15)); for (const y of [.8, 2.2, 3.6]) g(a, b, y, y + .2, UP - 3.9, UP - 3.4, tint(GATE, .85)); for (let k = -2; k <= 2; k++) g(m + k * 3.9 - .12, m + k * 3.9 + .12, -1.4, 4.6, UP - 3.8, UP - 3.4, tint(GATE, .92));
    g(a, b, 9.9, 10.6, UP - 4.6, UP - 1.4, WALL, tint(WALL, .9), true); // beam that carries the hoists
  });
  return F.arrays();
}
export const solids = () => [...PIERS.map(s => gates.solid(s - HALF, s + HALF, UP - 8, UP + 3, 5.6)), gates.solid(0, gates.LEN, UP - 3.4, UP - 2.9, 4.6), ...BUOYS.map(([x, z]) => ({ pts: new Float32Array([x - 1, z - 1, x + 1, z - 1, x + 1, z + 1, x - 1, z + 1]), x0: x - 1, z0: z - 1, x1: x + 1, z1: z + 1, top: WY + 2.3 }))];
export const createSingok = (env, scene) => createDam(env, scene, { name: 'singok-weir', WY, MID: O, shape, solids, seen: 1500 });
