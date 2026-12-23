// Office wall: full glass sheet behind stone piers and floor bands.
import { mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';

export function facade({ b, d }, e, { s0 = 0, s1 = e.len, y0, y1, floors, bay = 3.4, wall = 0xc9c3b5, glass = 0x46565f, frame = 0x5d5a54, pier = .8, band = 1.1, depth = .45, lit = .1, seed = 1, glow = 0xf1d9a4, pierOut = .12, vary = .04 }) {
  const rng = mulberry32(seed), cols = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / cols, h = (y1 - y0) / floors, o = -depth;
  e.quad(b, s0, s1, y0, y1, o, glass, GLASS);
  for (let f = 0; f <= floors; f++) { const a = f ? y0 + f * h - band * .62 : y0, t = f === floors ? y1 : y0 + f * h + band * .38;
    e.quad(b, s0, s1, a, t, 0, tone(wall, 1 - (f % 2) * vary)); e.quad(d, s0, s1, t + h * .22, t + h * .22 + .07, o + .05, frame);
    if (f) b.pushQuad(0, e.p(s0, a, o), e.p(s0, a, 0), e.p(s1, a, 0), e.p(s1, a, o), tone(wall, .72), [0, -1, 0]);
    if (f < floors) b.pushQuad(0, e.p(s0, t, o), e.p(s0, t, 0), e.p(s1, t, 0), e.p(s1, t, o), tone(wall, .95), [0, 1, 0]); }
  for (let c = 0; c <= cols; c++) { const m = s0 + c * w, a = Math.max(s0, m - pier / 2), t = Math.min(s1, m + pier / 2); e.quad(b, a, t, y0, y1, pierOut, wall); for (const [s, k] of [[a, -1], [t, 1]]) b.pushQuad(0, e.p(s, y0, o), e.p(s, y1, o), e.p(s, y1, pierOut), e.p(s, y0, pierOut), tone(wall, .93), [e.dx * k, 0, e.dz * k]); }
  for (let c = 0; c < cols; c++) { const a = s0 + c * w + pier / 2, t = s0 + (c + 1) * w - pier / 2;
    for (const k of w > 2.4 ? [1 / 3, 2 / 3] : [.5]) { const s = a + (t - a) * k; e.quad(d, s - .05, s + .05, y0, y1, o + .06, frame); }
    for (let f = 0; f < floors; f++) { const v0 = y0 + f * h + band * .38, v1 = y0 + (f + 1) * h - band * .62; 
      if (rng() < lit) e.quad(b, a, t, v0, v1, o + .02, glow, GLOW); } }
}
