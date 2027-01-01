// Things that stand round these houses: thin props under long eaves, small stelae, rows of field stones, shrubs.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { C } from './parts-site.mjs';

/** Prop under a corner of the eaves: leans in a little, stands on a stone. */
export function prop(k, [x, z], [tx, ty, tz], y, { r = 0.085, hex = C.timber } = {}) {
  k.cyl(x, z, y - 0.4, y + 0.22, 0.22, 0.16, 6, C.stoneHi, { cap: true });
  const n = 6, ring = (a, c, d, q) => Array.from({ length: n }, (_, i) => [a + q * Math.sin(i / n * 2 * Math.PI), c, d + q * Math.cos(i / n * 2 * Math.PI)]), A = ring(x, y + 0.2, z, r), B = ring(tx, ty, tz, r * 0.85), c = k.v(hex, 0.05);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.poly([A[i], A[j], B[j], B[i]], [c.map(v => v * 0.75), c.map(v => v * 0.75), c, c]); }
}

/** Upright memorial stone with a rounded top on a low base, face to +z of the frame. */
export function stele(k, x, z, y, { w = 0.36, h = 0.95, t = 0.16, hex = '#aaa79f' } = {}) {
  const f = k.at(x, z, 0, y), c = f.v(hex, 0.05), P = [[-w / 2, 0.1], [w / 2, 0.1], [w / 2, h * 0.86], [w * 0.3, h], [-w * 0.3, h], [-w / 2, h * 0.86]];
  f.box(-w * 0.75, w * 0.75, -0.4, 0.12, -t, t, C.stoneDark);
  for (const s of [1, -1]) { const q = P.map(([u, v]) => [u, v, s * t / 2]); f.poly(s > 0 ? q : q.reverse(), c); }
  P.slice(1).forEach(([u, v], i) => { const [a, b] = P[i + 1], [p, q] = P[(i + 2) % 6]; f.poly([[a, b, t / 2], [a, b, -t / 2], [p, q, -t / 2], [p, q, t / 2]], c.map(m => m * 0.85)); });
  f.poly([[-0.045, h * 0.25, t / 2 + 0.006], [0.045, h * 0.25, t / 2 + 0.006], [0.045, h * 0.8, t / 2 + 0.006], [-0.045, h * 0.8, t / 2 + 0.006]], '#77746c');
}

/** Row of loose field stones along [x, z, y] points. */
export function stones(k, line, { size = 0.6, h = 0.3, hex = '#a59c8b' } = {}) {
  line.slice(1).forEach(([x1, z1, y1], i) => {
    const [x0, z0, y0] = line[i], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y0), n = Math.max(1, Math.round(L / size));
    for (let j = 0; j < n; j++) { const u = L * (j + 0.5) / n, s = size * (0.36 + 0.14 * k.rng()), v = (y1 - y0) * u / L, d = s * 0.75; f.box(u - s, u + s, v - 0.5, v + h * (0.6 + 0.6 * k.rng()), -d, d, hex, { amt: 0.2, low: 0.75 }); }
  });
}

const GREENS = { shadeHex: '#2e4a25', midHex: '#46692f', sunHex: '#6b8b42' };
/** Rounded shrub or tree crown. */
export function bush(k, x, z, y, r, { h = r * 0.8, seed = 1, sub = r > 0.8 ? 1 : 0, ...tones } = {}) { const [X, Y, Z] = k.w([x, y + h * 0.7, z]); addBlob(k.b, { x: X, z: Z, y: Y, rx: r, ry: h, rz: r, sub, seed, ...GREENS, ...tones }); }

/** Steps between two levels that follow a slope: single slabs, no cheeks. */
export function slabs(k, x, z, w, n, y0, y1, dz, { hex = C.stoneHi } = {}) { for (let i = 0; i < n; i++) { const y = y1 + (y0 - y1) * (i + 1) / n; k.box(x - w / 2, x + w / 2, y - 1, y, z + dz * i - 0.03, z + dz * (i + 1) + 0.04, hex, { amt: 0.16, low: 0.7 }); } }

/** Broad old tree: a leaning trunk, forks, a crown of several rounded masses. */
export function oldTree(k, x, z, y, { h = 8, r = 3, girth = 0.42, bark = '#6b5a48', seed = 1, ...tones } = {}) {
  const c = k.v(bark, 0.05), fork = [x + h * 0.03, y + h * 0.36, z];
  k.cyl(x, z, y - 0.6, y + h * 0.12, girth * 1.35, girth, 7, c, { low: 0.8 }); k.beam([x, y + h * 0.1, z], fork, girth * 1.7, girth * 1.7, c, { ends: '' });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + seed, q = i ? r * 0.62 : 0, X = fork[0] + q * Math.cos(a), Z = z + q * Math.sin(a), Y = y + h * (i ? 0.62 + 0.09 * (i % 2) : 0.82);
    k.beam(fork, [X, Y, Z], girth * 0.6, girth * 0.6, c, { ends: '' }); bush(k, X, Z, Y - r * 0.2, r * (i ? 0.62 : 0.7), { h: r * 0.48, seed: seed * 7 + i, sub: 1, ...tones });
  }
}
