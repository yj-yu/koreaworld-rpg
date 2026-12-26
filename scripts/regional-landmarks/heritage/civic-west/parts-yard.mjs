// Grounds of the small offices: rock-edged beds, layered cedars, clipped pines, rail fences.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { addPolyFrustum, addStrut, jitter, mulberry32 } from '../../../lib/honam-kit.mjs';

const { hypot, max, round, cos, sin } = Math;

/** Row of rough field stones along a line of points [[x, z], ...]. */
export function rockEdge(b, line, { h = .4, size = .75, hex = 0x8d8272, seed = 1 } = {}) {
  const r = mulberry32(seed);
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [cx, cz] = line[i], L = hypot(cx - ax, cz - az), n = max(1, round(L / size));
    for (let j = 0; j < n; j++) {
      const t = (j + .5) / n, w = L / n * (.5 + r() * .12), g = h * (.7 + r() * .5);
      addPolyFrustum(b, { cx: ax + (cx - ax) * t, cz: az + (cz - az) * t + (r() - .5) * .12, y0: -.6, y1: g, r0: w * 1.1, r1: w * .72, sides: 5, hex: jitter(b, hex, .14), rotation: r() * 6 });
    }
  }
}

/** Old cedar: straight trunk, flat whorls of drooping branches that shorten upwards. */
export function cedar(b, x, z, h, { r = h * .34, clear = h * .28, seed = 1, hex = 0x47663f } = {}) {
  addStrut(b, [x, -.5, z], [x + .15, h * .92, z], h * .024, 0x6d5a4a);
  const n = 6, rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = clear + (h - clear) * t * .95, R = r * (1 - t * .8);
    for (let j = 0; j < (i < 4 ? 3 : 1); j++) {
      const a = i * 1.1 + j * 2.1 + rnd() * .5, o = i < 4 ? R * .55 : 0, px = x + cos(a) * o, pz = z + sin(a) * o;
      if (o) addStrut(b, [x, y - .1, z], [px, y, pz], .07, 0x5a4a40);
      addBlob(b, { x: px, y, z: pz, rx: R * .62, ry: h * .075, rz: R * .62, hex, sub: 1, jit: .3, seed: seed * 13 + i * 3 + j });
    }
  }
}

/** Timber rail fence with square posts along a line of points. */
export function railFence(b, line, { h = 1, rails = [.4, .68, .94], step = 1.9, hex = 0x4a5560 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [cx, cz] = line[i], n = max(1, round(hypot(cx - ax, cz - az) / step));
    for (let j = i > 1 ? 1 : 0; j <= n; j++) addStrut(b, [ax + (cx - ax) * j / n, -.6, az + (cz - az) * j / n], [ax + (cx - ax) * j / n, h + .1, az + (cz - az) * j / n], .07, hex);
    for (const y of rails) addStrut(b, [ax, y * h, az], [cx, y * h, cz], .05, jitter(b, hex, .1));
  }
}
