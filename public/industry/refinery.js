// Oil refining and petrochemistry: distillation columns, spheres, tanks, pipe racks, furnaces, reactors in their steel frames, cooling towers.
//   Sizes come with each piece from the plan (scripts/industry/petro.mjs) and are ESTIMATED; the skyline is that of open process units, not of single real plants.
//   column [height, diameter, bands]. sphere [diameter]. tank [diameter, height, floating roof]. rack [length, floors]. furnace [height]. reactor [height]. cooler [cells].
import { C, beam, dome, drum, frame, lights, sides } from './kit.js';
import { around } from './stack.js';
const { max, min, PI, sin, cos, round } = Math;
export function column(S, [h, d, bands = 5], lod) {
  const r = d / 2,
    n = sides(lod, 5, 7, 14);
  drum(S, 0, 0, r * 1.25, r, -1, 4, n, C.old, 0);
  drum(S, 0, 0, r, r, 4, h - r * 0.7, n, C.pipe, lod ? 0 : 1);
  if (lod) dome(S, 0, h - r * 0.7, 0, r, r * 0.7, n, 2, C.pipe);
  // platforms with their row of lamps: far away and across the yard one lit ring stands for both
  const m = lod > 1 ? bands : lod ? min(4, bands) : 2;
  for (let i = 1; i <= m; i++) {
    const y = 4 + ((h - 8) * i) / m;
    if (lod > 1) {
      drum(S, 0, 0, r + 1.3, r + 1.3, y, y + 0.2, n, C.steel);
      S.bar([0, y + 1.1, 0], [0, y + 1.2, 0], r + 1.25, r + 1.25, n, C.yellow);
    } else
      S.mark(0, 0.75)
        .box(0, y, 0, d + 2, lod ? 0.45 : 0.7, d + 2, C.lamp, { yaw: i })
        .mark();
  }
  if (!lod) return S;
  S.bar([r + 0.7, 2, 0], [r + 0.7, h - 1, 0], 0.4, 0.4, sides(lod, 3, 3, 7), C.pale);
  S.bar([r + 0.7, h - 1, 0], [0, h + 0.4, 0], 0.4, 0.4, 3, C.pale);
  if (lod < 2) return S;
  return lights(
    S,
    Array.from({ length: bands * 2 }, (_, i) => {
      const a = i * 2.4,
        y = 4 + ((h - 8) * (1 + (i % bands))) / bands + 1;
      return [sin(a) * (r + 1.3), y, cos(a) * (r + 1.3)];
    }),
    0.55,
  );
}
export function sphere(S, [d], lod) {
  const r = d / 2,
    y = r + 2.6,
    n = sides(lod, 6, 10, 18);
  dome(S, 0, y, 0, r, r, n, lod > 1 ? 9 : lod ? 6 : 4, C.white, 1);
  for (const [x, , z] of around(lod > 1 ? 10 : lod ? 6 : 4, r * 0.97, 0)) S.bar([x, -1, z], [x, y, z], lod ? 0.35 : 0.5, 0.35, sides(lod, 3, 3, 6), C.pale);
  if (lod) {
    drum(S, 0, 0, 1.4, 1.4, y + r - 0.1, y + r + 0.5, 8, C.steel);
  }
  if (lod > 1)
    for (let i = 0; i < 16; i++) {
      const a = (i / 15) * PI * 0.62,
        b = a + 0.12;
      beam(
        S,
        [sin(b * 1.4) * (r + 0.9), y + r * sin(a - 0.55), cos(b * 1.4) * (r + 0.9)],
        [sin((b + 0.12) * 1.4) * (r + 0.9), y + r * sin(a - 0.43), cos((b + 0.12) * 1.4) * (r + 0.9)],
        0.6,
        C.steel,
      );
    }
  return lights(
    S,
    lod
      ? [
          [0, y + r + 1, 0],
          [r, y, 0],
          [-r, y, 0],
        ]
      : [],
    0.5,
  );
}
export function tank(S, [d, h, open = 0], lod) {
  const r = d / 2,
    n = sides(lod, 8, 14, 26);
  drum(S, 0, 0, r, r, -1.5, h, n, C.white, open ? 0 : 1);
  if (open) {
    S.bar([0, h, 0], [0, h - 1.8, 0], r * 0.985, r * 0.985, n, C.grey);
    drum(S, 0, 0, r * 0.98, r * 0.98, h - 2, h - 1.9, n, C.grey);
  } else if (lod) S.bar([0, h, 0], [0, h + r * 0.12, 0], r, 0.01, n, C.pale);
  if (lod) S.bar([0, h - 1.1, 0], [0, h - 0.8, 0], r + 0.35, r + 0.35, n, C.steel);
  if (lod > 1) {
    const m = round(h / 0.9);
    for (let i = 0; i < m; i++) {
      const a = (i * 0.9) / (r + 0.5);
      S.box(sin(a) * (r + 0.5), i * 0.9, cos(a) * (r + 0.5), 0.9, 0.12, 1, C.steel, { yaw: a, bottom: true });
    }
    lights(S, around(4, r + 0.2, h + 0.4), 0.4);
  }
  return S;
}
const PIPES = [C.pipe, C.pale, C.steel, C.white, C.rust, C.sky, C.pipe, C.yellow];
export function rack(S, [l, floors, w = 8], lod) {
  const top = 5 + floors * 3;
  if (!lod) {
    S.box(0, top - 3, 0, w, 2.4, l, C.grey, { bottom: true });
    return S.mark(0, 0.6)
      .box(0, top - 3.6, 0, w + 0.3, 0.4, l * 0.96, C.lamp, { bottom: true })
      .mark();
  } // the row of lamps under the pipes
  const n = max(2, round(l / (lod > 1 ? 9 : 18)));
  for (let i = 0; i <= n; i++) {
    const z = -l / 2 + (l * i) / n;
    for (const s of [-1, 1]) S.box((s * w) / 2, -1, z, 0.45, top + 1, 0.45, C.steel);
    if (lod > 1) for (let f = 0; f < floors; f++) S.box(0, 5 + f * 3, z, w, 0.4, 0.35, C.steel, { bottom: true });
  }
  for (let f = 0; f < floors; f++)
    for (let k = 0, m = lod > 1 ? 7 : 2; k < m; k++) {
      const x = -w / 2 + ((k + 0.7) * w) / (m + 0.4),
        r = [0.32, 0.5, 0.24, 0.42][(k + f * 3) % 4] * (lod > 1 ? 1 : 1.7),
        y = 5.4 + f * 3 + r;
      S.bar([x, y, -l / 2], [x, y, l / 2], r, r, lod > 1 ? 6 : 3, PIPES[(k * 3 + f) % 8]);
    }
  return lights(
    S,
    Array.from({ length: round(l / 14) }, (_, i) => [((i % 2 ? 1 : -1) * w) / 2, top - 0.5, -l / 2 + 7 + i * 14]),
    0.45,
  );
}
export function furnace(S, [h], lod) {
  S.box(0, 2.5, 0, 11, h * 0.34, 18, C.grey, { bottom: true });
  S.box(0, 2.5 + h * 0.34, 0, 11, h * 0.1, 18, C.grey, { taper: 0.45 });
  const y = h * 0.44 + 2;
  drum(S, 0, 0, 1.7, 1.4, y, h, sides(lod, 5, 8, 12), C.pale);
  drum(S, 0, 0, 1.45, 1.45, h - 3, h - 0.1, sides(lod, 5, 8, 12), C.red);
  if (!lod) return S;
  for (const i of [-1, 1]) for (const j of [-1, 0, 1]) S.box(i * 5, -1, j * 8.5, 0.6, 4, 0.6, C.steel);
  S.mark(0, 0.8);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.box(s * 5.52, 5, -6.6 + i * 4.4, 0.1, 0.6, 0.6, C.hot, { bottom: true });
  S.mark();
  if (lod > 1) for (const k of [0.14, 0.27]) frame(S, 0, 0, 14, 21, k * h, k * h + 1.2, 2, C.steel, 1);
  return lights(
    S,
    [
      [5.6, h * 0.4, 8],
      [-5.6, h * 0.4, -8],
    ],
    0.5,
  );
}
export function reactor(S, [h], lod) {
  frame(S, 0, 0, 13, 17, 0, h * 0.82, lod > 1 ? 5.5 : 11, C.steel, lod);
  drum(S, 0, -3.6, 2.5, 2.5, 3, h, sides(lod, 5, 8, 14), C.pale);
  drum(S, 0, 4.4, 1.9, 1.9, 3, h * 0.9, sides(lod, 5, 8, 14), C.pipe);
  if (!lod) return S;
  dome(S, 0, h, -3.6, 2.5, 1.8, sides(lod, 5, 8, 14), 2, C.pale);
  for (const s of [-1, 1])
    for (let i = 0, n = lod > 1 ? 5 : 2; i < n; i++) {
      const y = h * 0.16 + (i * h * 0.7) / n;
      S.bar([s * 4.4, y + 1.3, -7], [s * 4.4, y + 1.3, 6.4], 1.05, 1.05, sides(lod, 4, 6, 9), i % 2 ? C.pipe : C.white, 2);
    }
  if (lod > 1)
    for (let i = 0; i < 9; i++) {
      const a = i % 2 ? 1 : -1;
      beam(S, [7.4, i * h * 0.09, -7 * a], [7.4, (i + 1) * h * 0.09, 7 * a], 0.9, C.steel);
    }
  return lights(
    S,
    Array.from({ length: lod > 1 ? 12 : 6 }, (_, i) => [i % 2 ? 6.6 : -6.6, (h * 0.8 * (i + 1)) / (lod > 1 ? 12 : 6), i % 4 < 2 ? 8.6 : -8.6]),
    0.6,
  );
}
export function cooler(S, [cells], lod) {
  const l = cells * 13;
  S.box(0, -1, 0, 14, 11, l, C.green, { taper: 0.96 });
  if (!lod) return S;
  for (let i = 0; i < cells; i++) {
    const z = -l / 2 + 6.5 + i * 13;
    S.bar([0, 10, z], [0, 13.4, z], 4.4, 4.9, sides(lod, 5, 8, 14), C.pale);
    S.bar([0, 13.4, z], [0, 10.6, z], 4.7, 4.3, sides(lod, 5, 8, 14), C.dark);
    drum(S, 0, z, 4.3, 4.3, 10.4, 10.5, sides(lod, 5, 8, 14), C.black);
    if (lod > 1) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) S.box(s * 7, 0.8 + k * 1.1, z, 0.3, 0.5, 11, C.conc, { bottom: true });
  }
  return S;
}
