// Taken from scripts/lib/r5-civic/kit.mjs (same repository, same licence): colour tone and low-cost steps.
export const tone = (hex, k) => [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((hex >> n & 255) * k)) << n, 0);

/** Steps falling outward from z0 along +z over a width. */
export function steps(b, x0, x1, z, y0, y1, n, hex, run = .32) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y1 - i * h, a = z + i * run, c = a + run; b.pushQuad(0, [x0, y, a], [x1, y, a], [x1, y, c], [x0, y, c], hex, [0, 1, 0]); b.pushQuad(0, [x0, y - h, c], [x1, y - h, c], [x1, y, c], [x0, y, c], tone(hex, .86), [0, 0, 1]); for (const [x, k] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, y0 - .4, a], [x, y0 - .4, c], [x, y, c], [x, y, a], tone(hex, .9), [k, 0, 0]); }
}
