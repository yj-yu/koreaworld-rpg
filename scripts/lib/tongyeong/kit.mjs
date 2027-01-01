// Small shared parts for the south coast landmarks.
import { addBox, addStrut, tube, lathe, slab, surface, hexToLinear, GLASS, GLOW } from '../leveled-kit.mjs';

/** Builder that draws into b through a move and a turn (same turn as addPaljakRoof). */
export function placed(b, { x = 0, y = 0, z = 0, ry = 0 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const p = q => [x + q[0] * c + q[2] * s, q[1] + y, z - q[0] * s + q[2] * c];
  const n = q => q && [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c];
  return {
    buckets: b.buckets, rng: b.rng, at: p,
    pushTri: (k, a, e, f, h, m = null) => b.pushTri(k, p(a), p(e), p(f), h, n(m)),
    pushQuad: (k, a, e, f, g, h, m = null) => b.pushQuad(k, p(a), p(e), p(f), p(g), h, n(m)),
    pushIndexedMesh: (k, pos, nor, col, idx) => b.pushIndexedMesh(k, pos.map(p), nor.map(n), col, idx),
  };
}
export const placedL = (L, o) => ({ b: placed(L.b, o), d: placed(L.d, o) });

/** Curved plate: fn(u, v) is the top. u runs east, v north, so it faces up. */
export function plate(b, fn, nu, nv, top, under, thick = .3) {
  surface(b, fn, nu, nv, top);
  surface(b, (u, v) => { const p = fn(1 - u, v); return [p[0], p[1] - thick, p[2]]; }, nu, nv, under);
  const drop = p => [p[0], p[1] - thick, p[2]];
  const run = (n, f) => { for (let i = 0; i < n; i++) { const a = f(i / n), c = f((i + 1) / n); b.pushQuad(0, drop(a), drop(c), c, a, under); } };
  run(nu, t => fn(t, 0)); run(nv, t => fn(1, t)); run(nu, t => fn(1 - t, 1)); run(nv, t => fn(0, 1 - t));
}

/** Ring of points at several heights joined into bands. rows = [[y, scale, hex, bucket]]. */
export function banded(b, ring, rows, top = null) {
  const at = ([y, k], [x, z]) => [x * k, y, z * k], out = ring.reduce((s, [x, z], i) => { const q = ring[(i + 1) % ring.length]; return s + x * q[1] - z * q[0]; }, 0) > 0;
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], [, , hex, bucket = 0] = rows[r];
    const f = [at(rows[r], p), at(rows[r + 1], p), at(rows[r + 1], q), at(rows[r], q)];
    b.pushQuad(bucket, ...(out ? f : f.reverse()), hex);
  }
  if (top != null) { const l = rows.at(-1); slab(b, ring.map(([x, z]) => [x * l[1], z * l[1]]), l[0], top); }
}

/** Gondola cabin hanging from a rope at height y. */
export function cabin(L, { x, y, z, ry = 0, hex = 0xc23a34, w = 1, len = 1.15, arm = 2.4 }) {
  const P = placedL(L, { x, y, z, ry }), t = -arm;
  const ring = [[-.6 * w, -len], [.6 * w, -len], [w, -len * .6], [w, len * .6], [.6 * w, len], [-.6 * w, len], [-w, len * .6], [-w, -len * .6]];
  banded(P.b, ring, [[t - 2.1, .82, 0x3a4046], [t - 2, .98, hex], [t - 1.45, 1, 0x33475a, GLASS], [t - .35, .93, hex], [t - .08, .8, hex]], 0xb9bcbc);
  slab(P.b, ring.map(([a, c]) => [a * .82, c * .82]), t - 2.1, 0x3a4046, { down: true });
  addStrut(P.b, [0, t - .1, 0], [.35, t + .9, 0], .05, 0x55606a);
  addStrut(P.b, [.35, t + .9, 0], [0, 0, 0], .05, 0x55606a);
  addBox(P.b, -.14, .14, -.12, .14, -.45, .45, 0x59636b);
  for (const s of [-1, 1]) { // door joint, window bars and ski rack
    addBox(P.d, s * w * .985, s * w * 1.015, t - 1.95, t - .38, -.03, .03, 0x2c3338);
    for (const q of [-.62, .62]) addBox(P.d, s * w * .97, s * w * 1.01, t - 1.45, t - .35, q * len - .03, q * len + .03, hex);
    addBox(P.d, -.55, .55, t - 1.5, t - 1.43, s * len * 1.0 - .02, s * len * 1.0 + .02, 0xd8d6d0);
  }
}

/** Stairs from (0,0,0) going to -z while rising: n steps of rise and run, width w. */
export function steps(b, { x = 0, y = 0, z = 0, n, rise, run, w, hex = 0xb4b0a6, foot = 0, ry = 0 }) {
  const P = placed(b, { x, y, z, ry });
  for (let i = 0; i < n; i++) {
    P.pushQuad(0, [-w / 2, i * rise, -i * run], [w / 2, i * rise, -i * run], [w / 2, (i + 1) * rise, -i * run], [-w / 2, (i + 1) * rise, -i * run], hex, [0, 0, 1]);
    P.pushQuad(0, [-w / 2, (i + 1) * rise, -i * run], [w / 2, (i + 1) * rise, -i * run], [w / 2, (i + 1) * rise, -(i + 1) * run], [-w / 2, (i + 1) * rise, -(i + 1) * run], hex, [0, 1, 0]);
  }
  for (const s of [-1, 1]) { // side walls as two triangles
    const X = s * w / 2, H = n * rise, D = -n * run, f = [[X, foot, 0], [X, 0, 0], [X, H, D], [X, foot, D]];
    P.pushQuad(0, ...(s > 0 ? f.reverse() : f), hex, [s, 0, 0]);
  }
}

/** Wall lamp or down light: a small body with a lit face. */
export function lamp(L, x, y, z, w = .5, h = .12, d = .12, hex = 0xffe6b8) { addBox(L.b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, hex, GLOW, { bottom: true }); }

/** Lamp post with one head. */
export function lampPost(L, x, z, h = 4.5, y = 0) {
  tube(L.b, [[x, y - .5, z], [x, y + h, z]], .06, 0x4a5258, { sides: 5 });
  addBox(L.b, x - .16, x + .16, y + h, y + h + .3, z - .16, z + .16, 0xffe6b8, GLOW, { top: false });
  addBox(L.b, x - .22, x + .22, y + h + .3, y + h + .38, z - .22, z + .22, 0x4a5258);
}
export const lin = hexToLinear;
export { lathe };
