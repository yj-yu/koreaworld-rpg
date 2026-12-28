// Brick surfaces that cost little: courses in long runs, and bands of glazed clay in changing colours.
import { jitter, panel, shade } from '../../../lib/honam-kit.mjs';

const { max, round } = Math;

/** Wall of coursed clay between y0 and y1. bands: colours from bottom to top in equal shares; row, len: size of a run that has its own tone. */
export function brickwork(b, f, u0, u1, y0, y1, { d = 0, bands, row = .5, len = 2.2, joint = .02, amount = .1 } = {}) {
  const h = (y1 - y0) / bands.length; panel(b, f, u0, u1, y0, y1, d - .02, shade(bands[0], .55));
  bands.forEach((hex, i) => {
    const rows = max(1, round(h / row)), s = h / rows, n = max(1, round((u1 - u0) / len)), w = (u1 - u0) / n;
    for (let r = 0; r < rows; r++) for (let k = r % 2 ? -.5 : 0; k < n; k++) panel(b, f, max(u0, u0 + k * w) + joint / 2, Math.min(u1, u0 + (k + 1) * w) - joint / 2, y0 + i * h + r * s + joint / 2, y0 + i * h + (r + 1) * s - joint / 2, d, jitter(b, hex, amount));
  });
}

/** White window of the 1990s in a brick opening: two lights below two small ones, all in one broad frame. d: depth of the frame. */
export function whiteSash(b, f, { u, y, w, h }, { d = -.12, frame = 0xe6e6e1, glass = 0x46545c, cols = 2, t = .07, low = .64, lit = .18 } = {}) {
  panel(b, f, u - w / 2, u + w / 2, y, y + h, d, frame);
  for (let i = 0; i < cols; i++) for (const [p, q] of [[0, low], [low, 1]]) {
    const on = b.rng() < lit, a = u - w / 2 + w * i / cols; panel(b, f, a + (i ? t * .5 : t), a + w / cols - (i < cols - 1 ? t * .5 : t), y + h * p + (p ? t * .5 : t), y + h * q - (p ? t : t * .5), d + .015, on ? 0xc9b98f : jitter(b, glass, .14), on ? 2 : 1);
  }
}
