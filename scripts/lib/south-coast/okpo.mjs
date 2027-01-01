// Okpo naval battle memorial park, Geoje: the 30 m memorial tower and the two-storey pavilion Okporu.
// Sources: tower 30 m, shaped after the crane wing formation, warships and a mountain; Okporu is a 74 pyeong (about
// 245 m2) hip and gable pavilion, park of 1996 (https://kieury.tistory.com/9794301,
// https://www.ktriptips.com/kor/tourspot/127258). Pavilion outline 20 x 14 m from OpenStreetMap (ODbL).
// The tower on its pale paved court and the pavilion 88 m to the north-east stand where aerial views show them.
// Estimated: the exact shape and stone of the tower, pavilion heights, column counts and colours.
import { createLeveled, addBox, addStrut, ribbon, lathe, slab, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, stairs, rail, lampPost, giwa, beams, column, TAU } from './parts.mjs';

const STONE = 0xcbc7bd, SHADE = 0xb4afa4, DARK = 0x8d887e, BRONZE = 0x6b5a42, PAVE = 0xbdb7aa, RED = 0x8c4a3a, GREEN = 0x4f7565;

/** Upright stone blade in the frame of P: foot from x0 to x1, top from t0 to t1 at heights h0, h1. */
function blade(P, x0, x1, t0, t1, h0, h1, z0, z1, y0 = 0, joints = 0) {
  const f = [[x0, y0], [x1, y0], [t1, h1], [t0, h0]], k = .62, zm = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  const ring = s => f.map(([x, y], i) => [x, y, zm + s * hz * (i < 2 ? 1 : k)]);
  loft(P.b, ring(-1), ring(1), i => i === 2 ? 0xd8d4ca : i === 1 || i === 3 ? SHADE : STONE, { bottom: true });
  for (let j = 1; j < joints; j++) { const t = j / joints, a = [x0 + (t0 - x0) * t, y0 + (h0 - y0) * t], c = [x1 + (t1 - x1) * t, y0 + (h1 - y0) * t], w = hz * (1 - (1 - k) * t) + .02; for (const s of [1, -1]) ribbon(P.d, [[...a, zm + s * w], [...c, zm + s * w]], .06, DARK); }
}

export function okpo() {
  const L = createLeveled({ seed: 21, flat: true, emissive: [1, .84, .55] }), { b } = L;

  // Tower on a round stepped terrace. Its front (local +z) looks east to the pavilion and the bay.
  const cx = 0, cz = 0, T = placedL(L, { x: cx, y: 1, z: cz, ry: Math.PI / 2 });
  for (const [r, y0, y1, c] of [[11.5, -4, .1, PAVE], [9.6, .1, .5, SHADE], [9.0, .5, .9, STONE]]) { lathe(T.b, 0, 0, [[r, y0], [r, y1]], c, { sides: 28 }); slab(T.b, Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * r, Math.sin(i / 28 * TAU) * r]), y1, c); }
  for (let i = 0; i < 28; i += 2) { const a = i / 28 * TAU; ribbon(T.d, [[Math.cos(a) * 9.7, .115, Math.sin(a) * 9.7], [Math.cos(a) * 11.4, .115, Math.sin(a) * 11.4]], .05, DARK, { across: [Math.sin(a), 0, -Math.cos(a)] }); }
  // Twin main blades with a slot of sky between them, cut like sails.
  for (const s of [1, -1]) { const x = v => s * v; blade(T, x(.42), x(2.9), x(.42), x(1.5), 30, 25.5, -1.7, 1.1, .9, 11); }
  for (const y of [8, 15, 21.5]) addBox(T.b, -.5, .5, y, y + .5, -.75, .1, SHADE, 0, { bottom: true });
  // Crane wings: fins that step down and swing forward on both sides.
  for (const s of [1, -1]) [[4.3, .1, 18.2, .22], [6.0, .95, 13.2, .4], [7.4, 2.35, 9.2, .62], [8.3, 4.05, 6.1, .86]].forEach(([x, z, h, a], i) => { const F = placedL(T, { x: s * x, z, ry: -s * a }); const w = 1.15 - i * .1; blade(F, -s * w, s * w, -s * w, s * (w * .25), h, h - 2.6 + i * .3, -.55, .55, .9, 7 - i); });
  // Ship's prow at the foot with bronze relief, altar and burner in front.
  loft(T.b, [[-3.4, .9, 1.0], [3.4, .9, 1.0], [2.2, .9, 3.0], [0, .9, 4.3], [-2.2, .9, 3.0]], [[-3.9, 4.1, .9], [3.9, 4.1, .9], [2.7, 3.9, 3.4], [0, 4.6, 5.3], [-2.7, 3.9, 3.4]], i => i < 0 ? 0xd8d4ca : i === 0 ? SHADE : STONE);
  for (const s of [1, -1]) { // relief of ships and waves on the two bow plates
    const at = (u, v, o = 0) => { const lo = [s * (.35 + 1.75 * u), 1.35, 4.05 - 1.15 * u], hi = [s * (.4 + 2.0 * u), 3.75, 4.85 - 1.45 * u], n = [s * .52, -.12, .84]; return [0, 1, 2].map(k => lo[k] + (hi[k] - lo[k]) * v + n[k] * o); };
    const pl = (B, u0, u1, v0, v1, o, hex) => facet(B, [at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o)], [0, 2.4, 1], hex);
    pl(T.b, 0, 1, 0, 1, .16, BRONZE);
    for (const [u, w] of [[.08, .36], [.55, .34]]) { facet(T.d, [at(u + .05, .3, .2), at(u + w - .06, .3, .2), at(u + w, .46, .2), at(u, .46, .2)], [0, 2.4, 1], 0x8a7655); pl(T.d, u + w * .45, u + w * .5, .46, .86, .2, 0x8a7655); facet(T.d, [at(u + w * .15, .52, .2), at(u + w * .85, .52, .2), at(u + w * .75, .84, .2), at(u + w * .2, .8, .2)], [0, 2.4, 1], 0x99845f); }
    for (let k = 0; k < 3; k++) pl(T.d, .03, .97, .07 + k * .07, .1 + k * .07, .2, 0x4f4433);
  }
  addBox(T.b, -1.5, 1.5, .9, 1.75, 5.7, 6.6, STONE); addBox(T.b, -1.65, 1.65, 1.75, 1.92, 5.55, 6.75, 0xd8d4ca, 0, { bottom: true });
  lathe(T.b, 0, 6.15, [[.18, 1.92], [.2, 2.05], [.34, 2.2], [.36, 2.45], [.3, 2.5]], BRONZE, { sides: 10 });
  for (const s of [1, -1]) lathe(T.b, s * 2.6, 6.2, [[.34, .9], [.3, 1.2], [.16, 1.3], [.16, 2.0], [.4, 2.15]], STONE, { sides: 8 });
  for (const s of [1, -1]) { lathe(T.b, s * 2.6, 6.2, [[.22, 2.15], [.22, 2.55]], 0xffe0a8, { sides: 6, hard: true, bucket: GLOW }); lathe(T.b, s * 2.6, 6.2, [[.46, 2.55], [.2, 2.85], [0, 3.0]], SHADE, { sides: 8 }); }
  for (const x of [-2.2, 2.2]) addBox(T.b, x - .3, x + .3, .9, 1.08, 5.05, 5.35, 0xffe0a8, GLOW); // uplights
  // Pale paved court lying on the gentle slope: square to the west, rounded to the east, with a stair of broad treads.
  const g = (x, z) => -.058 * x - .1 * z, court = [[-24, -12.4], [-3, -17.6], [13, -20.9], [20, -17.8], [24.6, -10.4], [24.4, -3.5], [21, 2.6], [15.5, 7.4], [8, 11], [-18.6, 18.6]], up = [.058, 1, .1];
  court.forEach(([x, z], i) => { const [u, v] = court[(i + 1) % court.length], y = g(x, z) + .22, w = g(u, v) + .22; b.pushTri(0, [0, .22, 0], [x, y, z], [u, w, v], 0xc6c2b8, up); facet(b, [[x, y - 2.2, z], [u, w - 2.2, v], [u, w, v], [x, y, z]], [0, -1, 0], SHADE); });
  for (const k of [.62, .8]) court.forEach(([x, z], i) => { const [u, v] = court[(i + 1) % court.length]; ribbon(T.d, [[x * k, z * k], [u * k, v * k]].map(([a, c]) => [-c, g(a, c) + .235 - 1, a]), .16, 0x9d988d, { across: [1, 0, 0] }); });
  for (const [x, z] of [[-14, -11], [-12, 13.5], [17, -13], [16.5, 3]]) { addBox(b, x - .9, x + .9, g(x, z) - 1, g(x, z) + .65, z - .9, z + .9, STONE); lathe(b, x, z, [[.45, g(x, z) + .65], [.5, g(x, z) + 1.1], [.2, g(x, z) + 1.5], [0, g(x, z) + 1.6]], SHADE, { sides: 8 }); }

  // Okporu.
  const P = placedL(L, { x: 83, y: -4.3, z: -28.2, ry: -1.313 }), X = 7.7, Z = 4.7, F = 3.2, xs = [-7.7, -4.62, -1.54, 1.54, 4.62, 7.7], zs = [-1.57, 1.57];
  addBox(P.b, -9, 9, -6, .35, -6, 6, SHADE); addBox(P.b, -8.8, 8.8, .35, .5, -5.8, 5.8, PAVE);
  for (const x of xs) for (const z of [-Z, ...zs, Z]) { const edge = Math.abs(x) === X || Math.abs(z) === Z; if (edge || Math.abs(x) < 5) { lathe(P.b, x, z, [[.36, .5], [.3, 1.5], [.27, F - .4]], STONE, { sides: 7 }); } if (edge) column(P, x, z, F, 6.35, .2, RED); }
  addBox(P.b, -8.6, 8.6, F - .42, F, -5.6, 5.6, 0x7b5641, 0, { bottom: true }); addBox(P.d, -8.63, 8.63, F - .3, F - .12, -5.63, 5.63, GREEN);
  const n = 26; for (let k = 1; k < n; k++) addBox(P.d, -8.5 + 17 * k / n - .012, -8.5 + 17 * k / n + .012, F, F + .012, -5.5, 5.5, 0x5d4131);
  // Balustrade round the upper floor, open at the stairs on the landward side.
  const ring = [[1.25, 5.45], [8.45, 5.45], [8.45, -5.45], [-8.45, -5.45], [-8.45, 5.45], [-1.25, 5.45]];
  for (let i = 0; i + 1 < ring.length; i++) { const [p, q] = [ring[i], ring[i + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(len / 1.05), at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
    addStrut(P.b, at(0, F + .95), at(1, F + .95), .06, RED); ribbon(P.b, [at(0, F + .28), at(1, F + .28)], .42, GREEN); ribbon(P.d, [at(0, F + .7), at(1, F + .7)], .05, RED); for (let k = 0; k <= m; k++) addStrut(P.d, at(k / m, F), at(k / m, F + .95), .045, RED); }
  beams(P, { X, Z, xs, zs, y0: 6.3, y1: 7.35 });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x0 = xs[i] + .2, x1 = xs[i + 1] - .2; for (const [a, e] of [[x0, x0 + .7], [x1, x1 - .7]]) facet(P.d, [[a, 6.3, s * Z], [e, 6.3, s * Z], [a, 5.75, s * Z]], [0, 6, 0], GREEN); } // corner brackets
  slab(P.b, [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], 7.3, 0x7f5a45, { down: true });
  giwa(P, { eaveX: 10, eaveZ: 7, ridgeX: 6.3, eaveH: 7.35, ridgeH: 10.9, colX: X, colZ: Z, lift: .55 });
  addBox(P.b, -1.5, 1.5, 6.25, 7.15, 5.0, 5.12, 0xc2b48e, 0, { bottom: true }); addBox(P.b, -1.4, 1.4, 6.35, 7.05, 5.12, 5.16, 0x2b2b2c); // plaque, no writing
  stairs(P.b, { z: 5.6 + 15 * .3, y: .5, n: 15, rise: .18, run: .3, w: 2.3, hex: 0xb9b3a7, foot: -3 });
  for (const s of [1, -1]) { addStrut(P.b, [s * 1.2, 1.4, 10.1], [s * 1.2, F + .95, 5.6], .06, RED); for (let k = 0; k < 5; k++) addStrut(P.d, [s * 1.2, .5 + k * .62, 10.1 - k * 1.03], [s * 1.2, 1.4 + k * .64, 10.1 - k * 1.03], .045, RED); }
  addBox(P.b, -1.6, 1.6, -4, .5, 10.1, 11.6, PAVE); addBox(P.b, -1.6, 1.6, -4, .28, 11.6, 12, PAVE); addBox(P.b, -1.6, 1.6, -4, .1, 12, 12.4, PAVE);
  for (const x of [-4.6, 0, 4.6]) addBox(P.b, x - .22, x + .22, 6.75, 7.15, -.22, .22, 0xffe0a8, GLOW, { bottom: true }); for (const x of [-4.6, 0, 4.6]) addStrut(P.d, [x, 7.15, 0], [x, 7.3, 0], .03, 0x3b3b3b);
  // Seaward guard rail and lamps.
  rail(P, [[-9.6, -.6, -8], [9.6, -.6, -8]].map(p => [p[0], p[1] + .4, p[2]]), { gap: 1.9, hex: 0x8b7257 });
  for (const s of [1, -1]) addBox(P.b, -9.8, 9.8, -7, -.2, -8.3, -7.9, SHADE);
  slab(P.b, [[-9.8, -8], [9.8, -8], [9.8, -6], [-9.8, -6]], -.2, PAVE);
  lampPost(L, 14, 7, 4, -1.4); lampPost(L, 70, -20, 4, -4); lampPost(L, 73, -36, 4, -3.8);
  return L;
}
