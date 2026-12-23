// Geoje Jungle Dome: half an egg of triangular panes on its outline from the air. x east, z south.
import { createLeveled, addBox, addStrut, tube, slab, surface, walls, hexToLinear, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { placedL, plate, lamp, lampPost } from './kit.mjs';

// Outline seen from the air: blunt north end, tapering south, about 60 by 90 m. Metres from its centre.
const OUT = [[-2.1, -41.3], [11.7, -39.6], [22.0, -32.1], [28.1, -21.2], [29.3, -8.6], [27.8, 4.0], [24.3, 16.6], [18.6, 28.1], [10.6, 39.0], [4.8, 44.2], [-2.1, 45.9], [-9.0, 43.0], [-17.0, 35.0], [-23.3, 24.7], [-27.3, 12.0], [-29.0, -2.9], [-28.5, -16.6], [-23.9, -28.1], [-14.7, -37.9]];
const TAU = Math.PI * 2, H = 29.6;
const cast = a => { // ray from the centre to the outline
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < OUT.length; i++) { const p = OUT[i], q = OUT[(i + 1) % OUT.length], ex = q[0] - p[0], ez = q[1] - p[1], D = c * ez - s * ex, t = (p[0] * ez - p[1] * ex) / D, u = (p[0] * s - p[1] * c) / D; if (t > 0 && u >= 0 && u <= 1) return t; }
  return 25;
};
const N = 72, raw = Array.from({ length: N }, (_, i) => cast(i / N * TAU));
const smooth = raw.map((_, i) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const g = Math.exp(-k * k / 8); s += raw[(i + k + N) % N] * g; w += g; } return s / w; });
const radius = a => { const t = ((a / TAU % 1) + 1) % 1 * N, i = Math.floor(t); return smooth[i % N] + (smooth[(i + 1) % N] - smooth[i % N]) * (t - i); };
export const domeRing = (n, k = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = radius(a) * k; return [Math.cos(a) * r, Math.sin(a) * r]; });

export function jungleDome() {
  const L = createLeveled({ seed: 5, glass: { rough: .12, metal: .3 }, emissive: [.8, .95, .62] }), { b, d } = L, rng = mulberry32(9);
  const y0 = 1.1, F = 23;
  // Direction on the half sphere to the shell: steep near the ground, rounder on top.
  const shell = ([x, y, z], grow = 0) => {
    const a = Math.atan2(z, x), h = Math.min(1, Math.hypot(x, z)), e = Math.asin(Math.min(1, Math.max(0, y)));
    const k = Math.cos(e) ** .86, r = (radius(a) * 1.03 + grow) * (h < 1e-6 ? 0 : k);
    return [Math.cos(a) * r, y0 + (H - y0 + grow) * Math.sin(e) ** .96, Math.sin(a) * r];
  };
  const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); };
  const edges = new Map(), low = hexToLinear(0x3f6a55), mid = hexToLinear(0x6b9aa0), high = hexToLinear(0x9cc3d2);
  const key = p => p.map(v => Math.round(v * 1e4)).join();
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const at = (i, j) => { // i toward x, j toward z, the rest up; warped for even panes
      const w = [i / F, (F - i - j) / F, j / F].map(t => Math.sin(t * Math.PI / 2)); return unit([w[0] * sx, w[1], w[2] * sz]); };
    const tri = (p, q, r) => {
      const [A, B, C] = [p, q, r].map(v => shell(v)), t = (A[1] + B[1] + C[1]) / 3 / H, n = rng();
      const c0 = t < .45 ? low.map((v, k) => v + (mid[k] - v) * t / .45) : mid.map((v, k) => v + (high[k] - v) * (t - .45) / .55), col = c0.map(v => v * (.86 + .28 * n));
      const lit = t < .3 && n > .95, up = sx * sz > 0;
      b.pushTri(lit ? GLOW : GLASS, A, up ? C : B, up ? B : C, lit ? 0x7fa58c : col);
      for (const [m, o] of [[p, q], [q, r], [r, p]]) { const k = [key(m), key(o)].sort().join('|'); if (!edges.has(k)) edges.set(k, [m, o]); }
    };
    for (let i = 0; i < F; i++) for (let j = 0; i + j < F; j++) {
      tri(at(i, j), at(i + 1, j), at(i, j + 1));
      if (i + j + 1 < F) tri(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }
  }
  for (const [m, o] of edges.values()) { // white glazing bars, one flat strip each
    const p = shell(m, .05), q = shell(o, .05), c = unit([m[0] + o[0], m[1] + o[1], m[2] + o[2]]), t = unit(q.map((v, k) => v - p[k]));
    const s = unit([t[1] * c[2] - t[2] * c[1], t[2] * c[0] - t[0] * c[2], t[0] * c[1] - t[1] * c[0]]).map(v => v * .06);
    d.pushQuad(0, p.map((v, k) => v - s[k]), q.map((v, k) => v - s[k]), q.map((v, k) => v + s[k]), p.map((v, k) => v + s[k]), 0xd3d6d4, c);
  }
  // Concrete kerb wall, steel ring beam and a planted gravel strip.
  walls(domeRing(48, 1.045), e => { e.quad(b, 0, e.len, -3, .95, 0, 0xb3aea3); e.bar(b, 0, e.len, .95, 1.2, -.7, .06, 0xd3d6d4); e.quad(d, 0, e.len, .08, .3, .02, 0x7e7a72); });
  // Entrance hall on the east side with its pale forecourt, small exit lobby to the south-west.
  const lobby = (a, w, dep, h) => {
    const r = radius(a), P = placedL(L, { x: Math.cos(a) * r, z: Math.sin(a) * r, ry: Math.PI / 2 - a }), hw = w / 2;
    addBox(P.b, -hw, hw, -3, .12, -5, dep + 1.8, 0xb4b0a6);
    for (const s of [-1, 1]) { addBox(P.b, s * hw - .35, s * hw + .35, -3, h, -6, dep, 0xc9c6be); P.b.pushQuad(GLASS, [s * (hw + .37), .7, -2], [s * (hw + .37), .7, dep - .6], [s * (hw + .37), h - .7, dep - .6], [s * (hw + .37), h - .7, -2], 0x53737c); for (let k = 0; k < 5; k++) addBox(P.d, s * (hw + .4) - .05, s * (hw + .4) + .05, .7, h - .7, -2 + (dep + 1.4) * k / 4 - .04, -2 + (dep + 1.4) * k / 4 + .04, 0xd3d6d4); }
    plate(P.b, (u, v) => [-hw - .7 + (w + 1.4) * u, h + .3 + .5 * Math.cos((u - .5) * 2.6), dep + 1.5 - (dep + 8) * v], 8, 1, 0xc4c9ca, 0xc9c6be, .35);
    P.b.pushQuad(GLASS, [-hw + .35, .12, dep - .5], [hw - .35, .12, dep - .5], [hw - .35, h + .1, dep - .5], [-hw + .35, h + .1, dep - .5], 0x466068);
    const n = Math.round((w - .7) / 1.2);
    for (let k = 0; k <= n; k++) { const x = -hw + .35 + (w - .7) * k / n; addBox(P.d, x - .04, x + .04, .12, h + .1, dep - .5, dep - .4, 0xd3d6d4); }
    addBox(P.b, -hw + .35, hw - .35, 2.45, 2.6, dep - .52, dep - .36, 0xd3d6d4);
    for (const x of [-.5, .5]) addBox(P.d, x - .03, x + .03, .9, 1.7, dep - .38, dep - .3, 0x33393c);
    addBox(P.b, -hw * .55, hw * .55, h + .95, h + 2.0, dep + .9, dep + 1.05, 0x5c7a62); // blank sign
    addBox(P.b, -hw + .5, hw - .5, 2.75, 2.95, dep - .48, dep - .42, 0xf2f0d0, GLOW);
    for (const s of [-1, 0, 1]) lamp(P, s * hw * .6, h - .12, dep + .5, .8, .08, .25, 0xf2f0d0);
  };
  lobby(-.2, 9, 4.5, 4.4); lobby(2.05, 6, 3, 3.6);
  const court = [[25.6, -38.4], [32.2, -40.2], [53.4, -23.6], [52.2, -19.5], [45.1, -20.1], [43.3, -6.5], [31, -5.5], [30.2, -20]]; slab(b, court, .1, 0xc4bfb4); walls(court, e => e.quad(b, 0, e.len, -1.5, .1, 0, 0xa7a297));
  for (let k = 1; k < 7; k++) d.pushQuad(0, [30.5, .11, -38 + k * 4.6], [30.5, .11, -37.9 + k * 4.6], [45, .11, -34.4 + k * 4.6 * .9], [45, .11, -34.5 + k * 4.6 * .9], 0x99948a, [0, 1, 0]);
  // Opening vents near the crown and the lightning rod.
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + .1, e = 1.02, v = q => shell([Math.cos(q[0]) * Math.cos(q[1]), Math.sin(q[1]), Math.sin(q[0]) * Math.cos(q[1])], q[2]);
    const p = [[a - .09, e, .35], [a + .09, e, .35], [a + .09, e + .09, .1], [a - .09, e + .09, .1]].map(v); d.pushQuad(GLASS, p[3], p[2], p[1], p[0], 0xa9c9d2); for (let i = 0; i < 4; i++) addStrut(d, p[i], p[(i + 1) % 4], .05, 0xd3d6d4); }
  tube(d, [[0, H - .1, 0], [0, H + 1.2, 0]], .04, 0xaab0b2, { sides: 4 });
  // Path lights around the kerb.
  domeRing(20, 1.12).forEach(([x, z], i) => { if (i === 6 || i === 7 || i === 19 || i === 0 || (x > 24 && z < -4)) return; addBox(b, x - .07, x + .07, -.6, .75, z - .07, z + .07, 0x4a5258); addBox(b, x - .08, x + .08, .75, .95, z - .08, z + .08, 0xf2f0d0, GLOW); });
  return L;
}
