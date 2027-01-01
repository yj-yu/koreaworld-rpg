// Jeju parts shared by the airport, Samseonghyeol and Dongmun generators:
// dry basalt walls, old evergreen trees and a stone guardian (dol hareubang,
// an 18th-century folk form, drawn from scratch). Sizes are estimates.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, jitter, shade } from './honam-kit.mjs';
import { addBlob } from './heritage-park-kit.mjs';

export const LAVA = 0x5c5a57, LAVA_DARK = 0x45444a;

export const runFrame = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
};

// Irregular dry-stone face in any wall frame f(u, y, d).
export function lavaFace(b, f, u0, u1, y0, y1, d = 0, { course = .27, size = .44, hex = LAVA } = {}) {
  addQuad(b, f(u0, y0, d - .03), f(u1, y0, d - .03), f(u1, y1, d - .03), f(u0, y1, d - .03), shade(hex, .32));
  const rows = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / rows, r = a => (b.rng() - .5) * a;
  for (let j = 0; j < rows; j++) for (let u = u0; u < u1 - .04;) {
    let v = u + size * (.6 + b.rng() * .9);
    if (v > u1 - size * .4) v = u1;
    const y = y0 + j * h, g = .015, k = h * .22;
    const lo = a => y + (j ? r(k) : 0) + a, hi = () => y + h - g + (j < rows - 1 ? r(k) : 0);
    addQuad(b, f(u + g, lo(g), d), f(v - g, lo(g), d), f(v - g - b.rng() * .05, hi(), d), f(u + g + b.rng() * .05, hi(), d), jitter(b, hex, .24));
    u = v;
  }
}

// Free-standing wall through points [x, z], both faces and loose cap stones.
export function lavaWall(b, points, y0, h, { t = .5, hex = LAVA, size = .44, course = .27 } = {}) {
  for (let i = 1; i < points.length; i++) {
    const { l, f } = runFrame(points[i - 1], points[i]), back = (u, y, d) => f(l - u, y, -d);
    lavaFace(b, f, -.035, l + .035, y0, y0 + h, t / 2, { hex, size, course });
    lavaFace(b, back, -.035, l + .035, y0, y0 + h, t / 2, { hex, size, course });
    for (const u of [0, l]) if ((u ? i === points.length - 1 : i === 1)) {
      const e = [f(u, y0, -t / 2), f(u, y0, t / 2), f(u, y0 + h, t / 2), f(u, y0 + h, -t / 2)];
      addQuad(b, ...(u ? e.reverse() : e), shade(hex, .85));
    }
    for (let u = 0; u < l - .05;) {
      const v = Math.min(l, u + size * (.8 + b.rng() * .8)), top = y0 + h + .1 + b.rng() * .1, w = t / 2 + b.rng() * .07;
      const c = jitter(b, hex, .2);
      bar(b, f, u - (u ? -.01 : .04), v + (v < l ? -.01 : .04), y0 + h - .03, top, -w, w, c);
      addQuad(b, f(v - .01, y0 + h - .03, -w), f(u + .01, y0 + h - .03, -w), f(u + .01, top, -w), f(v - .01, top, -w), c);
      u = v;
    }
  }
}

// Old broadleaf evergreen. lean bows the crown; leaf cards break up the masses.
export function oldTree(b, x, z, y, { h = 6, spread = 2.6, lean = [0, 0], leaves = 260, blobs = 9, hex = 0x3f5a34, bark = 0x5b5147 } = {}) {
  const at = t => [x + lean[0] * t * t, y + h * .62 * t, z + lean[1] * t * t];
  for (let i = 0; i < 4; i++) {
    const p = at(i / 4), q = at((i + 1) / 4), r0 = h * (.062 - i * .009), r1 = h * (.053 - i * .009);
    const n = 7, ring = (c, r) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, g = r * (1 + .16 * Math.sin(k * 2.7)); return [c[0] + Math.cos(a) * g, c[1], c[2] + Math.sin(a) * g]; });
    const A = ring(p, i ? r0 : r0 * 1.45), B = ring(q, r1);
    for (let k = 0; k < n; k++) addQuad(b, A[(k + 1) % n], A[k], B[k], B[(k + 1) % n], jitter(b, bark, .12));
  }
  const fork = at(.72), c = at(1), top = y + h;
  for (let i = 0; i < blobs; i++) {
    const a = i * 2.4, r = spread * .6 * Math.sqrt((i + .3) / blobs), s = spread * (.36 + b.rng() * .13);
    const p = [c[0] + Math.cos(a) * r, y + h * (.86 - .28 * r / spread) - s * .15 + b.rng() * .25, c[2] + Math.sin(a) * r];
    p[1] = Math.min(p[1], top - s * .74);
    if (i % 2 === 0) addStrut(b, fork, p, h * .016, bark);
    addBlob(b, { x: p[0], y: p[1], z: p[2], rx: s, ry: s * .68, rz: s, hex, jit: .2, seed: 11 + i * 7 + Math.round(x * 10) });
    for (let k = 0; k < leaves / blobs; k++) {
      const u = b.rng() * 6.283, v = b.rng() * 1.7 - .65, m = Math.sqrt(Math.max(0, 1 - Math.min(1, v * v))), e = s * (.95 + b.rng() * .14);
      const o = [p[0] + Math.cos(u) * m * e, p[1] + Math.max(-.8, Math.min(1, v)) * e * .68, p[2] + Math.sin(u) * m * e];
      const w = .1 + b.rng() * .13, t = b.rng() * 6.283, d = [Math.cos(t) * w, (b.rng() - .5) * w, Math.sin(t) * w], g = [-Math.sin(t) * w * .7, w * (.2 + b.rng() * .7), Math.cos(t) * w * .7];
      const q = (i, j) => o.map((n, a) => n + d[a] * i + g[a] * j);
      addQuad(b, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), shade(hex, .75 + b.rng() * .9));
    }
  }
}

// Stone guardian with brimmed cap, bulging eyes and hands on the belly. Faces +Z.
export function hareubang(b, x, z, y, s = 1, hex = LAVA) {
  const f = (y0, y1, r0, r1, sides = 10, c = hex, dz = 0) => addPolyFrustum(b, { cx: x, cz: z + dz * s, y0: y + y0 * s, y1: y + y1 * s, r0: r0 * s, r1: r1 * s, sides, hex: jitter(b, c, .06) });
  addBox(b, x - .46 * s, x + .46 * s, y - .3, y + .2 * s, z - .42 * s, z + .42 * s, LAVA_DARK);
  f(.2, .55, .36, .4); f(.55, 1.12, .4, .37); f(1.12, 1.3, .37, .27);
  f(1.27, 1.5, .27, .33); f(1.5, 1.86, .33, .3); f(1.84, 1.9, .4, .39); f(1.9, 2.1, .3, .25); f(2.1, 2.18, .25, .14);
  const blob = (u, v, w, rx, ry, rz, c = hex) => addBlob(b, { x: x + u * s, y: y + v * s, z: z + w * s, rx: rx * s, ry: ry * s, rz: rz * s, hex: c, sub: 1, jit: .05, flattenBottom: 1 });
  for (const k of BOTH) {
    blob(k * .13, 1.67, .29, .085, .085, .07, 0x6b6966);
    blob(k * .33, 1.62, .02, .05, .14, .08);
    addStrut(b, [x + k * .37 * s, y + 1.12 * s, z + .04 * s], [x + k * .39 * s, y + (k > 0 ? .86 : .7) * s, z + .17 * s], .085 * s, hex);
    addStrut(b, [x + k * .39 * s, y + (k > 0 ? .86 : .7) * s, z + .17 * s], [x + k * .07 * s, y + (k > 0 ? .92 : .74) * s, z + .38 * s], .075 * s, 0x676562);
  }
  blob(0, 1.56, .33, .065, .14, .08, 0x6b6966);
  addBox(b, x - .11 * s, x + .11 * s, y + 1.35 * s, y + 1.375 * s, z + .2 * s, z + .335 * s, 0x2e2d2f);
}
