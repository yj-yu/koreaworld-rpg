// Jeseungdang hall and the Suru watch pavilion on Hansando. x east, z south, origin between the two.
// Places and turns of both roofs follow public aerial imagery (viewed only).
import { createLeveled, addBox, addStonePodium, addStoneWall, addStrut, tube, lathe, slab, GLOW } from '../leveled-kit.mjs';
import { placedL, steps } from './kit.mjs';
import { giwaRoof, beams, doors, column, plaque, HANOK } from './hanok.mjs';

const { RED, GREEN, WOOD } = HANOK, FLOOR = 0x9a7452, PLASTER = 0xd6cfc0;
export const HALL = { x: 4, z: 14.4, ry: 2.11 }, SURU = { x: -2, z: -25.3, ry: .43 };

export function jeseungdang() {
  const R = createLeveled({ seed: 3, emissive: [1, .78, .46] });
  { // Main hall, 5 by 3 bays, open porch bay along the front (local +z, toward the court).
    const L = placedL(R, HALL), { b, d } = L, X = 8.7, Z = 4.1, xs = [-8.7, -5.3, -1.85, 1.85, 5.3, 8.7], zs = [-4.1, -1.3, 1.7, 4.1], y = 1;
    addStonePodium(b, { halfX: 10, halfZ: 5.4, height: y, skirtDepth: 4, stairs: [{ side: 'S', width: 3, steps: 5, run: 1.7 }, { side: 'S', offset: -7, width: 1.8, steps: 5, run: 1.7 }, { side: 'S', offset: 7, width: 1.8, steps: 5, run: 1.7 }] });
    addBox(b, -X - .1, X + .1, y, y + .45, -Z - .1, Z - .2, FLOOR);
    for (const x of xs) for (const z of zs) if (Math.abs(x) > 8 || z !== -1.3) column(L, x, z, y, 5);
    for (let i = 0; i < 5; i++) { doors(L, xs[i] + .2, xs[i + 1] - .2, y + .45, 4.35, 1.7, 1, i > 0 && i < 4); addBox(b, xs[i] + .2, xs[i + 1] - .2, 4.35, 5, 1.62, 1.72, i % 2 ? GREEN : 0x587f6e);
      if (i % 2) { addBox(b, xs[i], xs[i + 1], y + .45, 5, -Z - .06, -Z + .06, PLASTER); addBox(d, xs[i], xs[i + 1], 2.7, 2.86, -Z - .09, -Z + .09, RED); } else { doors(L, xs[i] + .2, xs[i + 1] - .2, y + .45, 4.35, -Z, -1, false); addBox(b, xs[i], xs[i + 1], 4.35, 5, -Z - .05, -Z + .05, GREEN); }
      for (let k = 1; k < 7; k++) addBox(d, xs[i] + (xs[i + 1] - xs[i]) * k / 7 - .01, xs[i] + (xs[i + 1] - xs[i]) * k / 7 + .01, y + .455, y + .46, 1.8, Z - .2, 0x6d4f38); }
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) { addBox(b, s * X - .06, s * X + .06, y + .45, 5, zs[i], zs[i + 1], PLASTER); addBox(d, s * X - .09, s * X + .09, 2.7, 2.86, zs[i], zs[i + 1], RED); addBox(d, s * X - .09, s * X + .09, y + .45, y + .62, zs[i], zs[i + 1], RED); }
    beams(L, { X, Z, xs, zs, y0: 4.45, y1: 5.35 });
    addBox(b, -X, X, 5, 5.05, -Z, Z, 0x6f5140, 0, { bottom: true });
    giwaRoof(L, { eaveX: 10.75, eaveZ: 6.15, ridgeX: 7.6, eaveH: 5.35, ridgeH: 9.2, colX: X, colZ: Z });
    plaque(L, 0, 4.42, Z + .42, 2.6, .95);
  }
  { // Suru: raised open pavilion, 3 by 2 bays, looking over the bay (local -z).
    const L = placedL(R, SURU), { b, d } = L, X = 5, Z = 3.3, xs = [-5, -1.75, 1.75, 5], zs = [-3.3, 0, 3.3], f = 2.5;
    addBox(b, -6.1, 6.1, -7, .25, -4.4, 4.4, 0xaaa498); addBox(b, -6.25, 6.25, .25, .42, -4.55, 4.55, 0xbdb7aa);
    for (const x of xs) for (const z of zs) { tube(b, [[x, .4, z], [x, f - .3, z]], .3, 0xb0aa9e, { sides: 8 }); if (Math.abs(x) > 4 || z) tube(b, [[x, f, z], [x, 6, z]], .2, RED, { sides: 8 }); }
    addBox(b, -X - .75, X + .75, f - .32, f, -Z - .75, Z + .75, WOOD, 0, { bottom: true });
    addBox(b, -X - .7, X + .7, f, f + .03, -Z - .7, Z + .7, FLOOR);
    for (let k = 1; k < 24; k++) addBox(d, -X - .7 + k * .475, -X - .685 + k * .475, f + .031, f + .036, -Z - .7, Z + .7, 0x6d4f38);
    // Gyeja railing with a gap at the stairs.
    const rail = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .55)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
      for (const [y, r, B] of [[f + 1, .06, b], [f + .55, .04, d], [f + .12, .05, b]]) addStrut(B, at(0, y), at(1, y), r, RED); for (let k = 0; k <= n; k++) addStrut(d, at(k / n, f), at(k / n, f + 1), .035, k % 2 ? GREEN : RED);
      b.pushQuad(0, at(0, f + .15), at(1, f + .15), at(1, f + .5), at(0, f + .5), 0x5d7f70); };
    const a = X + .6, c = Z + .6; rail([-a, -c], [a, -c]); rail([a, -c], [a, c]); rail([-a, c], [-a, -c]); rail([-a, c], [-1.5, c]); rail([1.5, c], [a, c]);
    steps(b, { x: 0, y: .2, z: Z + .75 + 3.4, n: 11, rise: .209, run: .31, w: 2.8, foot: -3, hex: 0xb7b1a5 });
    for (const s of [1, -1]) { addStrut(b, [s * 1.45, 1.1, 7.4], [s * 1.45, f + 1, Z + .7], .06, RED); for (let k = 0; k < 5; k++) { const t = k / 4; addStrut(d, [s * 1.45, .2 + 2.2 * t, 7.4 - 3.4 * t], [s * 1.45, 1.1 + 2.4 * t, 7.4 - 3.4 * t], .045, GREEN); } }
    beams(L, { X, Z, xs, zs, y0: 5.5, y1: 6.35 });
    addBox(b, -X, X, 6, 6.05, -Z, Z, 0x6f5140, 0, { bottom: true });
    giwaRoof(L, { eaveX: 6.9, eaveZ: 5.1, ridgeX: 4.5, eaveH: 6.35, ridgeH: 9.5, colX: X, colZ: Z, lift: .6 });
    plaque(L, 0, 5.45, Z + .42, 1.9, .8);
    // War drum on its stand.
    for (const s of [1, -1]) addBox(d, -3.4 + s * .75, -3.25 + s * .75, f, f + 1.9, -.15, .15, 0x7a3b30); addBox(d, -4.3, -2.35, f + 1.9, f + 2.05, -.15, .15, 0x7a3b30);
    const P = placedL(L, { x: -3.33, y: f + 1.15, z: 0 }); for (const s of [1, -1]) { const n = 12; for (let k = 0; k < n; k++) { const t = k / n * 6.283, u = (k + 1) / n * 6.283; P.d.pushTri(0, [0, 0, s * .4], [Math.cos(t) * .6, Math.sin(t) * .6, s * .4], [Math.cos(u) * .6, Math.sin(u) * .6, s * .4], 0xc9b48c); if (s > 0) P.d.pushQuad(0, [Math.cos(t) * .6, Math.sin(t) * .6, -.4], [Math.cos(u) * .6, Math.sin(u) * .6, -.4], [Math.cos(u) * .6, Math.sin(u) * .6, .4], [Math.cos(t) * .6, Math.sin(t) * .6, .4], 0x9a4636); } }
  }
  // Tiled wall along the seaward edge between the two, and small stone lanterns with a warm light.
  addStoneWall(R.b, { x0: -10.2, z0: 13.5, x1: -13.6, z1: 2, height: 1.5, skirtDepth: 4 });
  addStoneWall(R.b, { x0: -13.6, z0: 2, x1: -13.8, z1: -11.5, height: 1.5, skirtDepth: 5 });
  for (const [x, z] of [[6, 1], [-1, -4], [12, 6]]) { addBox(R.b, x - .3, x + .3, -1, .2, z - .3, z + .3, 0xaaa498); addBox(R.b, x - .1, x + .1, .2, .95, z - .1, z + .1, 0xb7b1a5); addBox(R.b, x - .17, x + .17, .95, 1.28, z - .17, z + .17, 0xf0dcb0, GLOW); lathe(R.b, x, z, [[.38, 1.28], [.08, 1.6]], 0xa09a8e, { sides: 4, hard: true }); }
  return R;
}
