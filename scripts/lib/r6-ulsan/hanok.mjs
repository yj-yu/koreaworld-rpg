// Timber parts shared by the walled hanok precincts: doors, post frames, a two-storey gate and yard walls.
import { addBox, ribbon, slab } from '../leveled-kit.mjs';
import { giwaRoof, lerp, post, range, ridgeBar } from './shared.mjs';

export const RED = 0x7c4a3f, GREEN = 0x4f7d6d, STONE = 0xb7b1a4, STONE2 = 0xa29c90, PLASTER = 0xd3cdbf, PAPER = 0xcfc7b4, LATTICE = 0x6f4f3e, FLOOR = 0x8d6a4c;

/** Lattice doors on one bay, in the plane z, facing s. */
export function doors(L, x0, x1, y0, y1, z, s, leaves = 2, fine = true) {
  const { b, d } = L, w = (x1 - x0) / leaves;
  const F = (k, a, c, p, q, o, hex) => k.pushQuad(0, [a, p, z + s * o], [c, p, z + s * o], [c, q, z + s * o], [a, q, z + s * o], hex, [0, 0, s]);
  F(b, x0, x1, y0, y1, .02, PAPER); F(b, x0, x1, y0, y0 + .5, .03, LATTICE);
  for (let i = 0; i < leaves; i++) {
    const a = x0 + i * w;
    for (const o of [.05, w - .05]) ribbon(d, [[a + o, y0, z + s * .05], [a + o, y1, z + s * .05]], .1, LATTICE, { across: [1, 0, 0] });
    for (let k = 1; k < (fine ? 4 : 2); k++) ribbon(d, [[a + w * k / (fine ? 4 : 2), y0 + .5, z + s * .04], [a + w * k / (fine ? 4 : 2), y1, z + s * .04]], .03, LATTICE, { across: [1, 0, 0] });
    for (let k = 1; k < (fine ? 6 : 4); k++) ribbon(d, [[a, lerp(y0 + .5, y1, k / (fine ? 6 : 4)), z + s * .04], [a + w, lerp(y0 + .5, y1, k / (fine ? 6 : 4)), z + s * .04]], .03, LATTICE);
  }
}

export function frame(L, xs, zs, y0, cap, r, { back = true, stones = true, sides = 7 } = {}) {
  const { b, d } = L, [hx, hz] = [xs.at(-1), zs.at(-1)];
  for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) if (i % (xs.length - 1) === 0 || j % (zs.length - 1) === 0) {
    if (!back && !j && i % (xs.length - 1)) continue;
    addBox(stones ? b : d, x - .32, x + .32, y0, y0 + .15, z - .32, z + .32, STONE); post(b, x, z, y0, cap, r, RED, sides);
  }
  for (const s of [-1, 1]) {
    addBox(b, -hx, hx, cap - .35, cap, s * hz - .09, s * hz + .09, GREEN, 0, { bottom: true });
    addBox(b, s * hx - .09, s * hx + .09, cap - .35, cap, -hz, hz, GREEN, 0, { bottom: true });
    ribbon(d, [[-hx, cap - .18, s * (hz + .1)], [hx, cap - .18, s * (hz + .1)]], .08, 0xb9785a);
  }
}

/** Two-storey gate: passage with doors below, open railed floor above. n by two bays. */
export function gateTower(L, { n = 3, hx = 4.5, hz = 2.6, ex = 6.7, ez = 4.7, rx = 3.9, ridge = 9.7, open = [0, 1, 2], fl = 3.7, cap = 6.4 } = {}) {
  const { b, d } = L, w = hx * 2 / n, xs = range(n + 1).map(i => -hx + i * w), zs = [-hz, 0, hz];
  addBox(b, -hx - .9, hx + .9, -2.5, .3, -hz - .9, hz + .9, STONE2);
  for (const x of xs) for (const z of zs) { if (z || n < 4 || Math.abs(x) > hx - .1) post(b, x, z, .3, 1.1, .3, STONE, 5, .24); if (z || n < 4 || Math.abs(x) > hx - .1) post(b, x, z, 1.1, fl - .3, .22, RED, 6); if (z || Math.abs(x) > hx - .1) post(b, x, z, fl, cap, .18, RED, 6); }
  for (const i of open) for (const v of [-1, 1]) {
    const h = w / 4 - .1, x = xs[i] + w / 2 + v * (h + .03); addBox(b, x - h, x + h, .4, 3.2, -.06, .06, 0x74493a);
    for (const y of [.9, 1.8, 2.7]) for (const s of [-1, 1]) ribbon(d, [[x - h, y, s * .08], [x + h, y, s * .08]], .09, 0x4b3a34);
  }
  addBox(b, -hx - .8, hx + .8, fl - .32, fl, -hz - .8, hz + .8, FLOOR, 0, { bottom: true });
  for (const s of [-1, 1]) {
    ribbon(d, [[-hx - .8, fl - .16, s * (hz + .82)], [hx + .8, fl - .16, s * (hz + .82)]], .14, GREEN);
    const rail = (p, q) => { ribbon(b, [[p[0], fl + .22, p[1]], [q[0], fl + .22, q[1]]], .4, 0x7a4c3a); ribbon(b, [[p[0], fl + .85, p[1]], [q[0], fl + .85, q[1]]], .1, RED); const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1])); for (let i = 0; i <= n; i++) ribbon(d, [[lerp(p[0], q[0], i / n), fl + .4, lerp(p[1], q[1], i / n)], [lerp(p[0], q[0], i / n), fl + .82, lerp(p[1], q[1], i / n)]], .09, GREEN, { across: p[1] === q[1] ? [1, 0, 0] : [0, 0, 1] }); };
    rail([-hx - .7, s * (hz + .7)], [hx + .7, s * (hz + .7)]); rail([s * (hx + .7), -hz - .7], [s * (hx + .7), hz + .7]);
    addBox(b, -hx, hx, cap - .32, cap, s * hz - .09, s * hz + .09, GREEN, 0, { bottom: true });
    addBox(b, s * hx - .09, s * hx + .09, cap - .32, cap, -hz, hz, GREEN, 0, { bottom: true });
    addBox(b, -hx - .3, hx + .3, cap + .3, cap + .5, s * hz - .12, s * hz + .12, 0x5c7f70, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .07, x + .07, cap - .05, cap + .32, s * hz - .1, s * (hz + .6), 0x4a6b86, 0, { bottom: true });
    addBox(b, -.95, .95, cap - .2, cap + .5, s * (hz + .5), s * (hz + .58), 0x2c3030, 0, { bottom: true });
  }
  slab(b, [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], cap + .55, 0x4a6a5e, { down: true });
  giwaRoof(L, { ex, ez, rx, hx, hz, eave: cap + .35, ridge, split: .5, lift: .5, nx: 6, seg: 3, rows: .68, ridgeH: .5, rise: .4 });
}

/** Tile-topped plaster and stone wall between two points. */
export function yardWall(L, p, q, h = 1.9) {
  const { b, d } = L, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], at = (c, k, y) => [c[0] + n[0] * k, y, c[1] + n[1] * k];
  for (const s of [-1, 1]) {
    b.pushQuad(0, at(p, s * .24, -2.5), at(q, s * .24, -2.5), at(q, s * .24, .8), at(p, s * .24, .8), 0x9d9484, [n[0] * s, 0, n[1] * s]);
    b.pushQuad(0, at(p, s * .2, .8), at(q, s * .2, .8), at(q, s * .2, h), at(p, s * .2, h), 0xc6bda9, [n[0] * s, 0, n[1] * s]);
    b.pushQuad(0, at(p, s * .48, h - .08), at(q, s * .48, h - .08), at(q, 0, h + .34), at(p, 0, h + .34), 0x4b5159, [n[0] * s, 1, n[1] * s]);
    for (const y of [.4, 1.3]) ribbon(d, [at(p, s * .255, y), at(q, s * .255, y)], .04, 0x857c6d);
  }
  ridgeBar(b, [[p[0], h + .32, p[1]], [q[0], h + .32, q[1]]], .22, .14, 0x6b727a, 0x3b4148);
}
