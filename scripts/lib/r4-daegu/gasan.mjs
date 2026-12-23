// Jinnammun, the south gate of the outer wall of Gasansanseong, Chilgok.
// Published: outer wall gate of 1701, rainbow arch, lost in the 1954 flood, gate, wall and
// parapet rebuilt in 1977, no barbican today (smart80.kr/cultural-inheritance/stronghold4.php);
// pavilion on top with a wide name board, wall of large stones (kyongbuk.co.kr 1045362).
// Estimated: all sizes, one storey of three by two bays, stone courses, stairs, how much wall
// is shown and how it climbs the valley sides (from the terrain model). Frame: true axes,
// x along the wall, +z outside, y 0 at the road in front of the arch.
import { createLeveled, addBox, addStrut } from '../leveled-kit.mjs';
import { C, tone, ramp } from './hanok.mjs';
import { STONE, CAP, TURF, facing, face, parapet, pavilion } from './rampart.mjs';

const T = 5.4, X = 8, ZF = 3.4, ZB = -3.6, W = 1.8, SP = 2.1; // walk height, half length, faces, arch half width, spring line
/** Wall runs: x0, x1, top, ground outside, ground inside. */
export const RUNS = [[-42, -33, 6.7, 3.1, 4.6], [-33, -21, 5.9, 1.8, 3.6], [-21, -X, 5, .6, 2.6], [X, 19, 4.9, -.3, 1.4], [19, 29, 5.1, -.5, 1], [29, 38, 5.6, -.2, 1.5], [38, 46, 6.6, .7, 2.3]];
const arch = (x, r = W) => SP + Math.sqrt(Math.max(0, r * r - x * x));

/** Gate face at z with blocks laid round the arch. */
function gateFace(L, z, k, y0, seed) {
  const { b, d } = L, N = [0, 0, k], rows = 9, h = (T - y0) / rows, Q = (B, x0, x1, u0, u1, o, hex) => B.pushQuad(0, [x0, u0, z + k * o], [x1, u0, z + k * o], [x1, u1, z + k * o], [x0, u1, z + k * o], hex, N);
  for (const s of [-1, 1]) Q(b, s * W, s * X, -1.8, T, 0, C.joint);
  const n = 10; for (let i = 0; i < n; i++) { const [a, c] = [i, i + 1].map(v => -W * Math.cos(Math.PI * v / n)); b.pushQuad(0, [a, arch(a), z], [c, arch(c), z], [c, T, z], [a, T, z], tone(STONE, .9), N); }
  for (const s of [-1, 1]) Q(b, s * W, s * 2.4, SP, T, .012, tone(STONE, .9));
  let q = seed; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < rows; r++) { const lo = y0 + r * h, hi = lo + h, near = Math.max(...[lo, hi].map(y => y < SP ? W + .52 : Math.abs(y - SP) < W + .52 ? Math.sqrt((W + .52) ** 2 - (y - SP) ** 2) : 0));
    for (const s of [-1, 1]) for (let x = near; x < X - .05;) { let e = Math.min(X, x + (r < 2 ? 1.5 : 1.05) * (.7 + rnd() * .7)); if (X - e < .5) e = X; const o = .02 + rnd() * .02, x0 = near ? x + .02 : x + (x ? .02 : 0); Q(b, s * x0, s * (e - .02), lo + .02, hi - .02, o, tone(STONE, .84 + rnd() * .3)); x = e; } }
  // Ring of wedge stones and the jamb blocks below it.
  for (let i = 0; i < 11; i++) { const [a, c] = [i + .04, i + .96].map(v => Math.PI * v / 11), P = (t, r) => [-Math.cos(t) * r, SP + Math.sin(t) * r, z + k * .07]; b.pushQuad(0, P(a, W), P(c, W), P(c, W + .5), P(a, W + .5), tone(0xb3aa9a, .92 + (i * 5 % 7) / 40), N); }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const u = y0 + (SP - y0) * j / 3; Q(b, s * W, s * (W + .5), u + .02, u + (SP - y0) / 3 - .02, .07, tone(0xb3aa9a, .9 + j * .06)); }
  for (const s of [-1, 1]) for (const [x, y] of [[2.9, .9], [4.6, 2.2], [6.2, 1.2], [5.4, 3.6], [3.4, 4]]) Q(d, s * x, s * (x + .5), y0 + y, y0 + y + .07, .05, tone(STONE, .62));
}

export function gasan() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 45 }), { b, d } = L;
  RUNS.forEach(([x0, x1, top, g, gi], i) => {
    const e = facing([x0, ZF - .4], [x1, ZF - .4], [0, 50]); face(b, e, g, top, { seed: 20 + i, course: .7, len: 1.35, lean: .35, foot: 2 }); parapet(L, e, top, { seed: i + 2, step: 3.2 });
    b.pushQuad(0, [x0, top, -1.4], [x1, top, -1.4], [x1, top, ZF - .4], [x0, top, ZF - .4], 0xa49a82, [0, 1, 0]); b.pushQuad(0, [x0, top, -1.4], [x1, top, -1.4], [x1, gi - 1, -5.8], [x0, gi - 1, -5.8], i % 2 ? TURF : tone(TURF, .96), [0, .8, -1]);
    for (const [x, k, nb] of [[x0, -1, RUNS[i - 1]], [x1, 1, RUNS[i + 1]]]) { if (nb && Math.min(Math.abs(nb[0] - x), Math.abs(nb[1] - x)) < .1 && nb[2] >= top) continue; const end = !nb; if (end) face(b, facing([x, -1.4], [x, ZF - .4], [x + k * 50, 0]), g, top, { seed: 90 + i, course: .7, len: 1.3, lean: 0, foot: 3 }); else b.pushQuad(0, [x, g - 1, -1.4], [x, g - 1, ZF - .4], [x, top, ZF - .4], [x, top, -1.4], tone(STONE, .85), [k, 0, 0]); b.pushTri(0, [x, top, -1.4], [x, g - 2, -1.4], [x, gi - 1, -5.8], tone(TURF, .88), [k, 0, 0]); }
    if (x0 === X || x1 === -X) { const x = x0 === X ? x0 : x1; b.pushQuad(0, [x, top, -1.4], [x, gi - 1, -5.8], [x, gi - 3, -5.8], [x, gi - 3, -1.4], tone(TURF, .88), [x > 0 ? -1 : 1, 0, 0]); }
  });
  // Gate block: faces, sides, vault, sloping floor.
  gateFace(L, ZF, 1, -.2, 5); gateFace(L, ZB, -1, .6, 77);
  for (const s of [-1, 1]) { const e = facing([s * X, ZB], [s * X, ZF], [s * 50, 0]); face(b, e, -.4, T, { seed: 60 + s, lean: 0, course: .7, foot: 2 }); const p = facing([s * W, ZB], [s * W, ZF], [0, 0]); face(b, p, -.3, SP, { seed: 70 + s, lean: 0, course: .6, base: 0, len: 1.5, foot: 1.5 }); }
  for (let i = 0; i < 10; i++) { const [a, c] = [i, i + 1].map(v => -W * Math.cos(Math.PI * v / 10)), m = (a + c) / 2; b.pushQuad(0, [a, arch(a), ZB], [c, arch(c), ZB], [c, arch(c), ZF], [a, arch(a), ZF], tone(STONE, i % 2 ? .88 : .95), [-m, SP - arch(m) - .2, 0]); for (let j = 1; j < 5; j++) { const z = ZB + (ZF - ZB) * (j + (i % 2) * .5) / 5.5, q = v => arch(v) - .015; d.pushQuad(0, [a, q(a), z], [c, q(c), z], [c, q(c), z + .03], [a, q(a), z + .03], C.joint, [-m, -1, 0]); } }
  b.pushQuad(0, [-W, .9, ZB - 1.6], [W, .9, ZB - 1.6], [W, -.15, ZF + 1.6], [-W, -.15, ZF + 1.6], 0x9d9587, [0, 1, .15]); b.pushQuad(0, [-W, -2, ZF + 1.6], [W, -2, ZF + 1.6], [W, -.15, ZF + 1.6], [-W, -.15, ZF + 1.6], STONE, [0, 0, 1]);
  for (let i = 1; i < 8; i++) { const t = i / 8, z = ZB - 1.6 + 10.2 * t, y = .905 - 1.05 * t; d.pushQuad(0, [-W, y, z], [W, y, z], [W, y - .003, z + .03], [-W, y - .003, z + .03], C.joint, [0, 1, 0]); }
  // Plank doors with iron plates, folded back.
  for (const s of [-1, 1]) { const x = s * (W - .1); addBox(b, x - .06, x + .06, .45, 3, -2.3, -.65, 0x5b4434); for (const y of [.9, 1.6, 2.3]) d.pushQuad(0, [x - s * .07, y, -2.3], [x - s * .07, y, -.65], [x - s * .07, y + .14, -.65], [x - s * .07, y + .14, -2.3], 0x2d2c2a, [-s, 0, 0]); addBox(b, s * W - .14, s * W + .14, .2, 3.1, -.65, -.4, 0x6a4c37); }
  // Paved top, parapets left and right of the pavilion.
  addBox(b, -X - .1, X + .1, T, T + .2, ZB - .12, ZF + .12, CAP, 0, { bottom: true });
  { const e = facing([-X, ZF], [X, ZF], [0, 50]); parapet(L, e, T + .2, { step: 2, seed: 3, h: .95 }); const g = facing([-X, ZB], [X, ZB], [0, -50]); parapet(L, g, T + .2, { s0: 1.6, s1: g.len - 1.6, step: 2.1, seed: 8, h: .6, t: .5 }); }
  // One storey pavilion, three by two bays, with the wide board above the arch.
  const top = pavilion(L, { xs: [-4.8, -1.75, 1.75, 4.8], zs: [-2.15, 0, 2.15], y: T + .2, h: 2.9, X: 6.75, Z: 4.1, rise: 2.85, rail: true, ridgeH: .58 });
  addBox(b, -1.9, 1.9, T + 2.66, T + 3.72, 2.9, 3, 0x2b2e2d, 0, { bottom: true }); for (const y of [T + 2.58, T + 3.7]) addBox(b, -2, 2, y, y + .1, 2.86, 3.06, 0x7f4034, 0, { bottom: true });
  for (let k = 0; k < 6; k++) { const x = -1.5 + k * .6; for (const [a, c, u, v] of [[-.17, .17, .62, .67], [-.2, .2, .38, .43], [-.025, .025, .12, .8], [-.19, -.14, .14, .4], [.14, .19, .14, .4]]) d.pushQuad(0, [x + a, T + 2.74 + u, 3.01], [x + c, T + 2.74 + u, 3.01], [x + c, T + 2.74 + v, 3.01], [x + a, T + 2.74 + v, 3.01], 0xd8cda8, [0, 0, 1]); }
  // Stone stairs up the inside on both sides.
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = s * (15.6 - i * .62); addBox(b, Math.min(x, x - s * .62), Math.max(x, x - s * .62), -1, .95 + (T - .85) * (i + 1) / 12, ZB - 1.95, ZB - .05, i % 2 ? CAP : tone(CAP, .93)); }
  for (const s of [-1, 1]) addBox(b, Math.min(s * 8.2, s * 6.5), Math.max(s * 8.2, s * 6.5), -1, T + .1, ZB - 1.95, ZB - .05, CAP);
  const coll = [[-X, -W, ZB, ZF, 6.8], [W, X, ZB, ZF, 6.8], ...RUNS.map(([a, c, t]) => [a, c, -5, 3.3, t + 1]), [-15.6, -6.5, ZB - 2, ZB, 5.4], [6.5, 15.6, ZB - 2, ZB, 5.4]];
  const plat = [ramp([[-W, ZB - 1.6], [W, ZB - 1.6], [W, ZF + 1.6], [-W, ZF + 1.6]], [0, ZB - 1.6], .9, [0, ZF + 1.6], -.15)];
  return { L, plat, top: top?.top, coll, poly: [[-43, -6.5], [47, -6.5], [47, 4.5], [9, 4.8], [2.4, 6], [-2.4, 6], [-9, 4.8], [-43, 4.5]] };
}
