// Fortress wall pieces for the Gasan gate, from the outer Daegu set: coursed stone faces, parapet
// with loopholes, earth bank behind, and a painted open pavilion.
import { addBox, addPolyFrustum, addStrut, edge, mulberry32 } from '../leveled-kit.mjs';
import { C, tone, masonry, giwaRoof } from './hanok.mjs';

export const STONE = 0xa39c8e, CAP = 0xb0a99b, TURF = 0x8a8a5c;
/** Edge from p to q whose outward side is the one nearer to the point `to`. */
export const facing = (p, q, to) => { const e = edge(p, q, 1), a = e.p(0, 0), c = e.p(0, 0, 1); return (c[0] - a[0]) * (to[0] - a[0]) + (c[2] - a[2]) * (to[1] - a[2]) > 0 ? e : edge(p, q, -1); };

/** Stone face: large footing blocks, then smaller courses. */
export function face(b, e, y0, y1, { s0 = 0, s1 = e.len, seed = 3, course = .62, len = 1.3, base = 1.1, foot = 1.2, lean = .25 } = {}) {
  const g = { ...e, quad: (k, a, c, u, v, o, hex, bucket) => { const f = y => o + lean * Math.max(0, Math.min(1, (y1 - y) / (y1 - y0))); k.pushQuad(bucket || 0, e.p(a, u, f(u)), e.p(a, v, f(v)), e.p(c, v, f(v)), e.p(c, u, f(u)), hex, e.p(0, 0, 1).map((v2, i) => v2 - e.p(0, 0, 0)[i])); } };
  if (foot) e.quad(b, s0, s1, y0 - foot, y0, lean, tone(STONE, .8));
  if (base) masonry(b, g, { s0, s1, y0, y1: y0 + base, course: base, len: 1.9, seed, hex: tone(STONE, .95), gap: .03 });
  masonry(b, g, { s0, s1, y0: y0 + base, y1, course, len, seed: seed + 7, hex: STONE, gap: .025 });
}
/** Parapet blocks along an edge, set back from the face, each with a capstone and a loophole. */
export function parapet({ b, d }, e, y, { s0 = 0, s1 = e.len, h = 1.05, t = .7, step = 3, seed = 5 } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), w = (s1 - s0) / n, rng = mulberry32(seed);
  for (let i = 0; i < n; i++) { const a = s0 + i * w + .12, c = s0 + (i + 1) * w - .12, hex = tone(STONE, .95 + rng() * .14), m = (a + c) / 2;
    e.quad(b, a, c, y, y + h, -.1, hex); const back = (k, u, v, q, hx) => k.pushQuad(0, e.p(a, u, q), e.p(c, u, q), e.p(c, v, q), e.p(a, v, q), hx, e.p(0, 0, 0).map((v2, j) => v2 - e.p(0, 0, 1)[j]));
    back(b, y, y + h, -t, tone(hex, .94)); for (const [s, k] of [[a, -1], [c, 1]]) b.pushQuad(0, e.p(s, y, -.1), e.p(s, y, -t), e.p(s, y + h, -t), e.p(s, y + h, -.1), tone(hex, .85), [e.dx * k, 0, e.dz * k]);
    const top = (o0, v0, o1, v1) => b.pushQuad(0, e.p(a - .05, y + v0, o0), e.p(c + .05, y + v0, o0), e.p(c + .05, y + v1, o1), e.p(a - .05, y + v1, o1), CAP, [0, 1, 0]); top(0, h, -t / 2 - .05, h + .22); top(-t - .1, h, -t / 2 - .05, h + .22);
    e.quad(d, m - .14, m + .14, y + .35, y + .65, -.085, 0x35322d); e.quad(d, a, c, y + h * .5 - .015, y + h * .5 + .015, -.09, C.joint); for (const [s, u, v] of [[a + (c - a) * .3, 0, .5], [a + (c - a) * .72, 0, .5], [m - .3, .5, 1]]) e.quad(d, s - .015, s + .015, y + u * h, y + v * h, -.088, C.joint);
  }
}

const RED = 0x8a4034, GREEN = 0x4d7a67, BLUE = 0x4a6d86, OCHRE = 0xb98f50;
/** Open pavilion with painted beams. xs, zs column lines; roof X, Z half eaves. */
export function pavilion(L, { xs, zs, y, h, X, Z, rise, r = .2, floor = 0, rail = true, gaps = [], ridgeH = .55, brackets = 2, plaque = true }) {
  const { b, d } = L, x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), yf = y + floor, t = y + h;
  for (const x of xs) for (const z of zs) { if (x > x0 && x < x1 && z > z0 && z < z1) continue; addPolyFrustum(b, { cx: x, cz: z, y0: y - .05, y1: y + .22, r0: r * 1.8, r1: r * 1.5, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .2, y1: t, r0: r, r1: r * .9, sides: 8, hex: RED, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: t - .62, y1: t - .5, r0: r * 1.06, r1: r * 1.06, sides: 8, hex: 0xcfc6b2, capTop: false }); }
  if (floor) { addBox(b, x0 - .35, x1 + .35, yf - .22, yf, z0 - .35, z1 + .35, 0x8d6c4c, 0, { bottom: true }); for (let x = x0; x < x1; x += .45) d.pushQuad(0, [x, yf + .01, z0 - .35], [x + .03, yf + .01, z0 - .35], [x + .03, yf + .01, z1 + .35], [x, yf + .01, z1 + .35], 0x5d452f, [0, 1, 0]); }
  // Head beams, plate and brackets in the usual green, red and ochre.
  const run = [[[x0, z1], [x1, z1], [0, 1]], [[x1, z1], [x1, z0], [1, 0]], [[x1, z0], [x0, z0], [0, -1]], [[x0, z0], [x0, z1], [-1, 0]]];
  run.forEach(([p, q, n], i) => { const e = facing(p, q, [p[0] + n[0] * 50, p[1] + n[1] * 50]), cut = i % 2 ? zs : xs, m = cut.length - 1;
    e.bar(b, -.1, e.len + .1, t - .5, t - .14, -.12, .12, GREEN); e.bar(b, -.3, e.len + .3, t - .14, t + .06, -.2, .2, RED); e.quad(b, 0, e.len, t + .06, t + .42, .02, 0x6f8f7e); e.quad(b, 0, e.len, t - .5, t + .06, -.12, GREEN);
    e.quad(d, 0, e.len, t - .36, t - .28, .13, OCHRE);
    for (let k = 0; k < m; k++) { const a = Math.abs(cut[k] - cut[0]), c = Math.abs(cut[k + 1] - cut[0]), s0 = i > 1 || i === 1 ? e.len - c : a, w = c - a; for (const u of [.09, .91]) e.quad(d, s0 + w * u - .16, s0 + w * u + .16, t - .48, t - .16, .125, u < .5 ? BLUE : 0xb35a45);
      for (let j = 0; j < brackets; j++) { const s = s0 + w * j / brackets; e.bar(j ? d : b, s - .1, s + .1, t + .02, t + .4, 0, .62, j ? BLUE : GREEN); e.quad(d, s - .1, s + .1, t + .1, t + .32, .63, OCHRE); } }
    if (rail && !gaps.includes(i)) { const y1 = yf; const open = i === 0 && floor, parts = open ? [[-.25, xs[1] - x0], [xs.at(-2) - x0, e.len + .25]] : [[-.25, e.len + .25]]; for (const [u, v] of parts) { e.bar(b, u, v, y1 + .72, y1 + .8, .2, .3, RED); e.quad(b, u, v, y1 + .06, y1 + .36, .22, GREEN); } const n2 = Math.round(e.len / .8); for (let k = 0; k <= n2; k++) { const s = e.len * k / n2; if (!parts.some(([u, v]) => s > u && s < v + .01)) continue; e.quad(k % 2 ? d : b, s - .05, s + .05, y1, y1 + .74, .26, RED); } }
  });
  b.pushQuad(0, [x0, t + .3, z0], [x1, t + .3, z0], [x1, t + .3, z1], [x0, t + .3, z1], 0x86604a, [0, -1, 0]);
  for (const x of xs.slice(1, -1)) addBox(b, x - .15, x + .15, t - .3, t + .1, z0, z1, 0x7a4d3b, 0, { bottom: true });
  const top = giwaRoof(L, { X, Z, y: t + .35, h: rise, wx: x1, wz: z1, nu: 6, ribW: .11, gap: .62, flat: true, rafters: .62, rafterR: .08, soffit: 0x8b7560, rafter: 0x4f7665, gable: 0xa2705a, lift: .5, ridgeLift: .16, ridgeH, ridgeW: .36, ornament: .42 });
  if (plaque) { addBox(b, -1.05, 1.05, t - .3, t + .5, z1 + .5, z1 + .6, 0x2b2e2d, 0, { bottom: true }); addBox(d, -1.15, 1.15, t + .5, t + .58, z1 + .46, z1 + .66, RED); addBox(d, -1.15, 1.15, t - .38, t - .3, z1 + .46, z1 + .66, RED); for (const x of [-.62, 0, .62]) for (const [a, c, u, v] of [[-.18, .18, .5, .56], [-.18, .18, .26, .31], [-.03, .03, .04, .6], [-.2, -.14, .02, .3], [.14, .2, .02, .3]]) d.pushQuad(0, [x + a, t - .2 + u, z1 + .61], [x + c, t - .2 + u, z1 + .61], [x + c, t - .2 + v, z1 + .61], [x + a, t - .2 + v, z1 + .61], 0xd8cda8, [0, 0, 1]); }
  return top;
}
