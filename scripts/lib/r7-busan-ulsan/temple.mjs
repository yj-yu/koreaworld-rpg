// Painted concrete temple parts: bay walls with murals, bracket band and balconies.
import { edge, ribbon } from '../leveled-kit.mjs';
import { tone } from './kit.mjs';
import { range } from './shared.mjs';

export const RED = 0x84443a, GREEN = 0x527d6f, STONE = 0xbab6ab, STONE2 = 0xa39f94, GLASSY = 0x4c5a61, MURAL = [0x6f8f86, 0x7f9a8a, 0x67857f], OCHRE = 0xb08a4e;

/** Rectangle of four outward faces in order front (+z), right (+x), back, left. */
export const box4 = (x0, x1, z0, z1) => [edge([x0, z1], [x1, z1], -1), edge([x1, z1], [x1, z0], -1), edge([x1, z0], [x0, z0], -1), edge([x0, z0], [x0, z1], -1)];

/** One storey: red posts, dark windows with pale frames, a painted panel below and a green beam above. */
export function storey({ b, d }, e, s0, s1, y0, y1, n, { sill = 1.1, head = .75, mural = true, post = .5, glass = GLASSY, fine = true } = {}) {
  const w = (s1 - s0) / n, a = y0 + sill, t = y1 - head;
  e.quad(b, s0, s1, y0, a, 0, mural ? MURAL[0] : 0x8a4a3c);
  e.quad(b, s0, s1, a, t, 0, glass);
  e.quad(b, s0, s1, t, y1, .04, GREEN);
  for (let i = 0; i <= n; i++) { const s = Math.min(s1 - post / 2, Math.max(s0 + post / 2, s0 + i * w)); e.quad(b, s - post / 2, s + post / 2, y0, y1, .1, RED); }
  if (!fine) return;
  e.quad(d, s0, s1, a - .1, a + .1, .06, RED); e.quad(d, s0, s1, t - .6, t - .5, .05, 0xc9c4b4); if (mural) e.quad(d, s0, s1, y0 + .25, y0 + .4, .05, OCHRE);
  for (let i = 0; i < n; i++) { const m = s0 + (i + .5) * w; e.quad(d, m - .07, m + .07, a, t, .05, 0xc9c4b4); e.quad(d, m - w * .2, m + w * .2, t + .2, y1 - .2, .07, OCHRE); }
}

/** Painted bracket band under the eaves. */
export function brackets({ b, d }, e, y0, y1, gap = 1.5) {
  e.quad(b, 0, e.len, y0, y1, .02, tone(GREEN, .8));
  e.quad(b, 0, e.len, y0, y0 + .3, .12, RED);
  const n = Math.max(2, Math.round(e.len / gap));
  for (let i = 0; i < n; i++) { const s = (i + .5) * e.len / n, h = y1 - y0; e.quad(d, s - .2, s + .2, y0 + .3, y1, .4, 0x74a08e); e.quad(d, s - .45, s + .45, y0 + h * .5, y0 + h * .72, .45, 0xa06a4c); }
}

/** Balcony floor with its red rail along a face. */
export function balcony({ b, d }, e, s0, s1, y, out = 1.5, gap = 3) {
  e.quad(b, s0, s1, y - .45, y, out, 0x8b4336); for (const [k, n] of [[y, 1], [y - .45, -1]]) b.pushQuad(0, e.p(s0, k, 0), e.p(s0, k, out), e.p(s1, k, out), e.p(s1, k, 0), 0x7d4a3c, [0, n, 0]);
  const p = (s, h, o = out - .08) => e.p(s, y + h, o);
  ribbon(b, [p(s0, .95), p(s1, .95)], .16, RED); ribbon(b, [p(s0, .3), p(s1, .3)], .3, 0x9a5a45);
  for (const s of [s0, s1]) ribbon(d, [p(s, .95), p(s, .95, 0)], .16, RED);
  const n = Math.round((s1 - s0) / gap);
  for (const i of range(n + 1)) ribbon(d, [p(s0 + (s1 - s0) * i / n, 0), p(s0 + (s1 - s0) * i / n, .95)], .14, 0x5d8a78, { across: e.p(1, 0).map((v, k) => v - e.p(0, 0)[k]) });
}
