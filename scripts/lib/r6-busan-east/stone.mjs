// Small shared parts: placed builders, balls, blocks, rocks, pagoda and lantern.
import { addBlob, addBox, addPolyFrustum, addTaperedBox, mulberry32, GLOW } from '../leveled-kit.mjs';

export function place(b, { x = 0, y = 0, z = 0, ry = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
  const c = Math.cos(ry), n = Math.sin(ry), a = s * sx, h = s * sy, k = s * sz;
  const P = p => [x + p[0] * a * c + p[2] * k * n, y + p[1] * h, z - p[0] * a * n + p[2] * k * c];
  const N = v => { const p = [v[0] / a, v[1] / h, v[2] / k], l = Math.hypot(...p) || 1; return [(p[0] * c + p[2] * n) / l, p[1] / l, (-p[0] * n + p[2] * c) / l]; };
  return {
    rng: b.rng, buckets: b.buckets,
    pushTri: (q, i, j, m, hex, v) => b.pushTri(q, P(i), P(j), P(m), hex, v && N(v)),
    pushQuad: (q, i, j, m, o, hex, v) => b.pushQuad(q, P(i), P(j), P(m), P(o), hex, v && N(v)),
    pushIndexedMesh: (q, pos, nor, col, idx) => b.pushIndexedMesh(q, Array.isArray(pos[0]) ? pos.map(P) : Array.from({ length: pos.length / 3 }, (_, i) => P(pos.slice(i * 3, i * 3 + 3))), Array.isArray(nor[0]) ? nor.map(N) : Array.from({ length: nor.length / 3 }, (_, i) => N(nor.slice(i * 3, i * 3 + 3))), col, idx),
  };
}
export const both = (L, o) => ({ b: place(L.b, o), d: place(L.d, o) });
export const block = (b, x, y, z, w, h, d, hex, o = {}) => addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, hex, 0, o);
export const ball = (b, x, y, z, rx, ry, rz, hex, sub = 1) => addBlob(b, { x, y, z, rx, ry, rz, hex, shadeHex: hex, sunHex: hex, jit: 0, sub, flattenBottom: 1, skyBias: .1 });

/** Natural boulders. list = [[x, y, z, size], ...] */
export function rocks(b, list, hexes = [0x8d8272, 0x7d7467, 0x9a8e7c], seed = 4) {
  const r = mulberry32(seed);
  list.forEach(([x, y, z, s], i) => addBlob(b, { x, y, z, rx: s * (.8 + r() * .5), ry: s * (.55 + r() * .3), rz: s * (.8 + r() * .5), hex: hexes[i % hexes.length], jit: .22, sub: 0, seed: seed + i }));
}

/** Stone lantern, about 2.4 m at s = 1. */
export function lantern({ b }, x, y, z, s = 1, hex = 0xb1aba0) {
  const f = (y0, y1, r0, r1, k = 0, c = hex, sides = 6) => addPolyFrustum(b, { cx: x, cz: z, y0: y + y0 * s, y1: y + y1 * s, r0: r0 * s, r1: r1 * s, sides, hex: c, bucket: k, capTop: r1 > r0 * 1.2 });
  f(-.2, .3, .45, .36); f(.3, 1.25, .13, .12, 0, hex, 4); f(1.25, 1.45, .16, .38); f(1.45, 1.9, .24, .24, GLOW, 0xffe2ae, 4); f(1.9, 2.05, .42, .58); f(2.05, 2.4, .58, .05);
}
