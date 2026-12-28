// The rocks of the two safaris: shelves where the cats lie, and boulders beside the water of Lost Valley. Their places: safari-layout.mjs.
import { PI, WALL, cos, max, sin } from './kit.mjs';

const HUES = { safari: ['#a08a6b', '#8f7a5e', '#b29b7a'], valley: ['#b3835a', '#a06f4a', '#c29468'] };

/** A stack of flat ledges, broken at the edges. g: ground of the model, at: its anchor on the frame */
export function rock(b, { part, at: [x, z], r, h }, g, [ax, az]) {
  const n = 6, ledges = max(2, Math.round(h / 1.1)), X = x - ax, Z = z - az, ground = g(X, Z), hue = HUES[part];
  const rim = Array.from({ length: n }, () => .84 + .28 * b.rng());
  const ring = (k, y) => rim.map((q, i) => { const a = i / n * 2 * PI, R = r * q * (1 - .52 * k / ledges); return [X + R * cos(a) + k * .16, y, Z + R * sin(a)]; });
  for (let k = 0; k < ledges; k++) {
    const y0 = k ? ground + h * k / ledges : ground - 2.2, y1 = ground + h * (k + 1) / ledges, low = ring(k, y0), top = ring(k + .25, y1), next = k + 1 < ledges ? ring(k + 1, y1) : null;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, c = hue[(i * 2 + k) % 3];
      b.pushQuad(WALL, low[j], low[i], top[i], top[j], c);
      if (next) b.pushQuad(WALL, top[j], top[i], next[i], next[j], hue[2]);
      else b.pushTri(WALL, top[j], top[i], [X + ledges * .16, y1 + .1, Z], hue[2]);
    }
  }
}
