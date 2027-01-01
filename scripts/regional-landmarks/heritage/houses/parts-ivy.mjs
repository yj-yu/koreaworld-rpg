// Ivy on a wall: overlapping leaf patches that follow an outline and leave its openings free. One face a patch, no texture.
import { both, spans } from '../churches-east/parts-walls.mjs';

const TONES = ['#44682f', '#527738', '#385a2a', '#5f8240', '#40622d'];
/** f: frame with the wall at z 0, P: outline, holes: openings, cover(u, y) false where the wall stays bare. */
export function ivy(f, P, holes = [], { cell = 0.6, cover = () => true, tones = TONES, thick = 0.14, base = 0.03 } = {}) {
  const ys = P.map(p => p[1]), top = Math.max(...ys), R = f.rng, h = cell * 0.86;
  for (let y = Math.min(...ys) + h / 2, row = 0; y < top; y += h, row++) {
    const S = both(spans(P, y - h * 0.36, holes), spans(P, Math.min(top - 0.01, y + h * 0.36), holes));
    for (const [a, b] of S) {
      const n = Math.max(1, Math.round((b - a) / cell)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const u = a + w * (i + 0.5 + (row % 2 ? 0.18 : -0.18)); if (!cover(u, y)) continue;
        const s = Math.min(w, cell) * 0.68, t = h * 0.72, j = () => (R() - 0.5) * cell * 0.42, z = base + R() * 0.05, out = z + thick * (0.5 + R() * 0.5), c = f.v(tones[Math.floor(R() * tones.length)], 0.12), lo = c.map(v => v * 0.5);
        const U = v => Math.max(a - 0.04, Math.min(b + 0.04, v)); // patches hang: held at the top, a tip that stands out at the foot
        f.poly([[U(u - s * 0.7 + j()), y + t + j(), z], [U(u - s * 1.1 + j()), y - t * 0.1 + j(), (z + out) / 2], [U(u + j()), y - t * 1.3 + j(), out], [U(u + s * 1.1 + j()), y - t * 0.1 + j(), (z + out) / 2], [U(u + s * 0.7 + j()), y + t + j(), z]], [lo, c, c, c, lo]);
      }
    }
  }
}
