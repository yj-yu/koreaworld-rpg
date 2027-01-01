// Chimneys and flare stacks. Height is the documented one where data/industry has a source, else an estimate (the third value says which).
//   Paint: under 150 m seven bands of red and white from top to foot, the day marking of the Korean rule on aviation obstacles; from 150 m up white flashes
//   by day replace it, so only the head is banded. ESTIMATED: shell width (from the flue), platforms, colours.
import { C, drum, dome, frame, lights, sides } from './kit.js';
const { sin, cos, PI, min, max } = Math;
export const TALL = 150;
/** Height of the lamp rings: 2.5 m under the mouth, then every 50 m or so */
export const rings = h => {
  const n = h < 105 ? 1 : h < 160 ? 2 : 3;
  return Array.from({ length: n }, (_, i) => h - 2.5 - (i * h) / (n + 0.5));
};
export const shell = (h, flue) => max(flue / 2 + 0.5, min(flue / 2 + 2, h * 0.035));
export function chimney(S, [h, flue], lod) {
  const top = shell(h, flue),
    foot = top * (h > 120 ? 1.45 : 1.2),
    R = y => foot + (top - foot) * min(1, y / h) ** 0.8,
    n = sides(lod, 6, 12, 20),
    band = h < TALL,
    w = band ? h / 7 : 8,
    k = band ? 7 : 3;
  const cut = h - w * k;
  if (cut > 1) {
    if (lod)
      for (let i = 0; i < 4; i++) drum(S, 0, 0, i ? R((cut * i) / 4) : foot, R((cut * (i + 1)) / 4), i ? (cut * i) / 4 : -3, (cut * (i + 1)) / 4, n, C.conc, 0);
    else drum(S, 0, 0, foot, R(cut), -3, cut, n, C.conc, 0);
  }
  for (let i = 0; i < k; i++)
    drum(
      S,
      0,
      0,
      i || cut > 1 ? R(cut + i * w) : foot,
      R(cut + (i + 1) * w),
      cut + i * w - (i || cut > 1 ? 0 : 3),
      cut + (i + 1) * w,
      n,
      (k - i) % 2 ? C.red : C.white,
      0,
    );
  drum(S, 0, 0, top * 0.99, top * 0.99, h - 0.5, h - 0.4, n, C.black);
  if (lod) drum(S, 0, 0, flue / 2, flue / 2, h - 0.4, h + 2.5, n, C.dark);
  if (lod > 1)
    for (const y of rings(h)) {
      drum(S, 0, 0, R(y) + 1.4, R(y) + 1.4, y - 1.2, y - 1, n, C.steel);
      S.bar([0, y, 0], [0, y + 0.08, 0], R(y) + 1.4, R(y) + 1.4, n, C.steel);
    }
  if (lod > 1) S.box(foot + 0.2, -2, 0, 0.5, h * 0.97, 0.5, C.steel, { taper: 1 });
  return S;
}
/** Flare: a thin riser in a guyed lattice, with the tip that burns */
export function flare(S, [h], lod) {
  if (!lod) {
    S.box(0, -2, 0, 2.6, h + 2, 2.6, C.grey, { taper: 0.5 });
    return S;
  }
  drum(S, 0, 0, 0.7, 0.6, -2, h, sides(lod, 4, 6, 10), C.pale);
  drum(S, 0, 0, 1, 1, h - 3, h, sides(lod, 4, 6, 10), C.dark);
  const n = lod > 1 ? 10 : 5,
    w = y => 5.5 - (4 * y) / h;
  for (const [i, j] of [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ])
    S.bar([i * w(0), -2, j * w(0)], [i * w(h - 6), h - 6, j * w(h - 6)], 0.28, 0.2, 3, C.red);
  for (let k = 0; k < n; k++) {
    const y0 = ((h - 6) * k) / n,
      y1 = ((h - 6) * (k + 1)) / n,
      a = w(y0),
      b = w(y1),
      t = k % 2 ? 1 : -1,
      col = k % 2 ? C.white : C.red;
    for (const [p, q] of [
      [
        [-a * t, y0, a],
        [b * t, y1, b],
      ],
      [
        [a * t, y0, -a],
        [-b * t, y1, -b],
      ],
      [
        [a, y0, -a * t],
        [b, y1, b * t],
      ],
      [
        [-a, y0, a * t],
        [-b, y1, -b * t],
      ],
    ])
      S.bar(p, q, 0.16, 0.16, 3, col);
  }
  if (lod > 1) {
    frame(S, 0, 0, 4, 4, h - 7, h - 6, 1, C.steel, 1);
    drum(S, 7, 0, 1.6, 1.6, 0, 5, 10, C.pale);
    dome(S, 7, 5, 0, 1.6, 0.8, 10, 2, C.pale);
    lights(S, [
      [2, h - 5, 2],
      [-2, h - 5, -2],
      [w(h / 2), h / 2, 0],
    ]);
  }
  return S;
}
export const around = (n, r, y) => Array.from({ length: n }, (_, i) => [sin((i / n) * 2 * PI) * r, y, cos((i / n) * 2 * PI) * r]);
