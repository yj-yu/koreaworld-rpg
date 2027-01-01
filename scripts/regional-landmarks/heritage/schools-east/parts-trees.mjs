// Trees of old school yards that cost little: every whorl is one ragged skirt of branches seen from above and from below.
import { addStrut, jitter, mulberry32, shade } from '../../../lib/honam-kit.mjs';

const { PI, cos, max, sin } = Math;

/** Skirt of branches round x, z: from the trunk at y1 down to ragged tips at radius r, height y0, with a darker underside. */
function whorl(b, x, z, y0, y1, r, hex, rnd, { n = 9, inner = .12, rag = .3 } = {}) {
  const turn = rnd() * 6, tips = Array.from({ length: n }, (_, i) => { const a = turn + i / n * 2 * PI, q = r * (1 - rag * rnd()) * (i % 2 ? .8 : 1); return [x + cos(a) * q, y0 + (rnd() - .5) * r * .12, z + sin(a) * q]; });
  const top = i => { const a = turn + i / n * 2 * PI; return [x + cos(a) * r * inner, y1, z + sin(a) * r * inner]; }, low = [x, y0 + (y1 - y0) * .45, z];
  for (let i = 0; i < n; i++) {
    const p = tips[i], q = tips[(i + 1) % n], tone = jitter(b, hex, .12);
    b.pushTri(0, q, p, top(i), tone); b.pushTri(0, q, top(i), top(i + 1), shade(tone, 1.08)); b.pushTri(0, p, q, low, shade(tone, .55));
  }
}

/** Deodar cedar: a bare foot, long drooping whorls that shorten to a slender top. */
export function deodar(b, x, z, h, { r = h * .3, clear = h * .16, seed = 1, y = 0, hex = 0x50694a, tiers = 9, n = 9 } = {}) {
  const rnd = mulberry32(seed); addStrut(b, [x, y - .6, z], [x, y + h * .95, z], max(.1, h * .02), 0x6a584a);
  for (let i = 0; i < tiers; i++) { const t = i / (tiers - 1), base = y + clear + (h - clear) * t * .92, R = r * (1 - t * .86) * (i ? 1 : .85); whorl(b, x + (rnd() - .5) * .2, z + (rnd() - .5) * .2, base - R * .16, base + (h - clear) * .13, R, shade(hex, .9 + t * .25), rnd, { n }); }
}

/** Chinese juniper clipped into rounded storeys, one above the other. */
export function clippedJuniper(b, x, z, h, { r = h * .25, seed = 1, y = 0, hex = 0x47652f, tiers = 5 } = {}) {
  const rnd = mulberry32(seed), H = (h - .5) / tiers, n = 8; addStrut(b, [x, y - .5, z], [x, y + h * .8, z], .12, 0x6a5444);
  for (let i = 0; i < tiers; i++) {
    const R = r * (1 - (i / tiers) ** 1.8 * .72) * (.92 + rnd() * .14), y0 = y + .5 + H * i, ring = [[.4, 0], [1, .3], [.72, .84], [0, 1.02]], turn = rnd() * 3;
    const P = (j, k) => { const a = turn + j / n * 2 * PI, wave = 1 + .06 * sin(j * 2.6 + i); return [x + cos(a) * R * ring[k][0] * wave, y0 + H * ring[k][1], z + sin(a) * R * ring[k][0] * wave]; };
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) {
      const tone = jitter(b, shade(hex, [.6, 1, 1.2][k]), .08), q = [P(j + 1, k), P(j, k), P(j, k + 1), P(j + 1, k + 1)];
      if (k < 2) b.pushQuad(0, ...q, tone); else b.pushTri(0, q[0], q[1], q[2], tone);
    }
  }
}

/** Thicket of tall bamboo: bare canes below, bowed tips hung with narrow sheaves of leaves. spots: [[x, z, height], ...]. */
export function bamboo(b, spots, { seed = 1, y = 0, hex = 0x7d9a45 } = {}) {
  const rnd = mulberry32(seed);
  for (const [x, z, h] of spots) {
    const a = rnd() * 6, lean = h * (.1 + rnd() * .12), c = cos(a), s = sin(a), at = t => [x + c * lean * t * t, y + h * t * (1 - .06 * t), z + s * lean * t * t];
    addStrut(b, [x, y - .6, z], at(.55), .045, 0x8a9a55); addStrut(b, at(.55), at(1), .03, 0x93a35c);
    for (let i = 0; i < 9; i++) {
      const p = at(.38 + i * .072), q = rnd() * 6, r = h * (.16 - i * .009), u = [cos(q) * r, -r * (.35 + rnd() * .3), sin(q) * r], w = [-sin(q) * r * .34, 0, cos(q) * r * .34], tone = jitter(b, hex, .2);
      const mid = p.map((v, j) => v + u[j] * .55 + (j === 1 ? r * .22 : 0)), tip = p.map((v, j) => v + u[j]), L = mid.map((v, j) => v + w[j]), R = mid.map((v, j) => v - w[j]);
      for (const [A, B, C] of [[p, L, tip], [p, tip, R]]) { b.pushTri(0, A, B, C, tone); b.pushTri(0, A, C, B, shade(tone, .8)); }
    }
  }
}
