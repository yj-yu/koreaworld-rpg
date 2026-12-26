// Riveted steel and yard steelwork: angle members, braced panels, lattice masts, wire fences. Works on the Kit of wonju-hanok.
import { lerp, range } from './parts-site.mjs';

// Square member at any angle, upright ones too (Kit.beam needs a run in plan). Open ends, eight shared corners with rounded shading.
export function strut(k, p, q, w, hex) {
  const a = k.w(p), e = k.w(q), d = e.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, D = d.map(v => v / l), s = Math.abs(D[1]) > .9;
  const X = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], U0 = X(D, s ? [1, 0, 0] : [0, 1, 0]), L = Math.hypot(...U0), U = U0.map(v => v / L), V = X(D, U);
  const N = [U, V, U.map(v => -v), V.map(v => -v)], c = k.v(hex, .07), r = w * .707, P = [a, e].flatMap(o => N.map(n => o.map((v, i) => v + n[i] * r)));
  k.b.pushIndexedMesh(0, P, [...N, ...N], P.map(() => c), range(4, i => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4]; }).flat());
}
export const members = (k, pairs, w, hex) => { for (const [p, q] of pairs) strut(k, p, q, w, hex); };

// Square lattice mast: four legs that lean in, a zigzag on each side, level ties. Cross arms are [y, half length].
export function mast(k, { h, base = 1.4, top = .5, panels = 6, hex = '#a7adae', w = .11, arms = [], insulator = '#7a4a34' }) {
  const half = y => lerp(base, top, y / h) / 2, corner = (i, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4].map(s => s * half(y)), at = (i, y) => { const [x, z] = corner(i, y); return [x, y, z]; };
  for (let i = 0; i < 4; i++) {
    strut(k, at(i, -3), at(i, h), w, hex);
    for (let p = 0; p < panels; p++) {
      const a = h * p / panels, c = h * (p + 1) / panels, s = p % 2;
      strut(k, at(i + s, a), at(i + 1 - s, c), w * .6, hex);
      if (p % 2) strut(k, at(i, c), at(i + 1, c), w * .6, hex);
    }
  }
  for (const [y, l] of arms) for (const s of [-1, 1]) {
    for (const z of [-1, 1]) strut(k, [0, y, z * half(y)], [s * l, y + .25, 0], w * .7, hex);
    strut(k, [0, y + 1, 0], [s * l, y + .25, 0], w * .6, hex);
    k.cyl(s * l * .96, 0, y - .75, y + .2, .09, .09, 5, insulator);
  }
}

// Gantry girder between two masts, x0 to x1 at height y: two chords and a zigzag, strings of insulators below.
export function girder(k, x0, x1, y, { hex = '#a7adae', d = .7, w = .1, drops = 3 } = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / 1.4)), X = i => lerp(x0, x1, i / n);
  for (const z of [-d / 2, d / 2]) {
    members(k, [[[x0, y, z], [x1, y, z]], [[x0, y + d, 0], [x1, y + d, 0]]], w, hex);
    members(k, range(n, i => [[X(i), y + (i % 2) * d, i % 2 ? 0 : z], [X(i + 1), y + ((i + 1) % 2) * d, i % 2 ? z : 0]]), w * .7, hex);
  }
  for (let i = 1; i <= drops; i++) k.cyl(lerp(x0, x1, i / (drops + 1)), 0, y - 1.1, y, .1, .1, 5, '#7a4a34');
}

// Chain link fence along points [x, z], ground from g. Posts carry arms with wire on top. The mesh is drawn as widely spaced wires.
export function wireFence(k, pts, g, { h = 2, hex = '#b9bdbc', step = 2.6, arms = true } = {}) {
  for (let s = 0; s + 1 < pts.length; s++) {
    const [a, c] = [pts[s], pts[s + 1]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / step));
    const P = i => { const x = lerp(a[0], c[0], i / n), z = lerp(a[1], c[1], i / n); return [x, g(x, z), z]; };
    const up = (p, d) => [p[0], p[1] + d, p[2]], ux = (c[1] - a[1]) / Math.hypot(c[0] - a[0], c[1] - a[1]), uz = -(c[0] - a[0]) / Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let i = 0; i <= n; i++) {
      const p = P(i); strut(k, up(p, -1.5), up(p, h), .08, hex);
      if (arms) for (const o of [-1, 1]) strut(k, up(p, h), [p[0] + o * ux * .32, p[1] + h + .4, p[2] + o * uz * .32], .05, hex);
      if (i === n) break;
      const q = P(i + 1), wire = (d0, d1, w) => { for (const f of [1, -1]) { const e = [up(p, d0), up(q, d1), up(q, d1 + w), up(p, d0 + w)]; k.poly(f > 0 ? e : e.reverse(), hex); } };
      wire(h - .04, h - .04, .05); wire(.08, .08, .04);
      for (let m = 0; m < 2; m++) { wire(.1 + m * h / 2, .05 + (m + 1) * h / 2.1, .02); wire(.05 + (m + 1) * h / 2.1, .1 + m * h / 2, .02); }
    }
  }
}
