// Iron and steel works. furnace = blast furnace [height, inner volume in m3]: tower with its four stoves, dust catcher, skip bridge and cast house.
//   coke [length of the battery], pile [length, breadth, height, 0 coal 1 ore 2 limestone 3 salt], shed [length, breadth, height], stacker [boom, run], torpedo [run], quench (tower [height]), sinter [height], ladle glow of the cast house at night.
//   Height and volume are documented (data/industry/sites.json); the rest is ESTIMATED.
import { C, beam, dome, drum, frame, gallery, lattice, lights, sides } from './kit.js';
const { min, max, round, PI } = Math;
export function blast(S, [h, volume], lod) {
  const n = sides(lod, 6, 10, 18),
    k = Math.cbrt(volume / 5500),
    r = 9 * k;
  S.box(0, -2, 0, 58 * k, 20, 42 * k, C.sky);
  S.box(0, 18, 0, 50 * k, 5, 42 * k, C.grey, { taper: 0.7 });
  drum(S, 0, 0, r, r * 1.12, 16, h * 0.34, n, C.rust, 0);
  drum(S, 0, 0, r * 1.12, r * 0.62, h * 0.34, h * 0.62, n, C.brown, 0);
  drum(S, 0, 0, r * 0.62, r * 0.5, h * 0.62, h * 0.7, n, C.dark);
  if (lod) S.bar([0, h * 0.3, 0], [0, h * 0.325, 0], r * 1.5, r * 1.5, n, C.steel);
  frame(S, 0, 0, r * 2.9, r * 2.9, 20, h * 0.8, lod > 1 ? 9 : 18, C.steel, lod);
  // uptakes, crossover and downcomer to the dust catcher
  for (const i of [-1, 1])
    for (const j of lod ? [-1, 1] : [1])
      S.bar([i * r * 0.4, h * 0.66, j * r * 0.4], [i * r * 0.3, h * 0.97, j * r * 0.3], 1.3, 1.3, sides(lod, 4, 6, 10), C.rust, 1);
  S.bar([0, h * 0.95, 0], [r * 3.6, h * 0.46, r * 1.5], 1.7, 1.7, sides(lod, 4, 6, 10), C.rust);
  drum(S, r * 3.6, r * 1.5, 5.5, 5.5, h * 0.2, h * 0.42, n, C.rust);
  drum(S, r * 3.6, r * 1.5, 1.2, 5.5, h * 0.1, h * 0.2, n, C.rust, 0);
  gallery(S, [-r * 1.2, h * 0.82, 0], [-r * 1.2 - h * 0.95, 3, -h * 0.62], min(lod, 1), C.sky, 6);
  S.box(-r * 0.4, h * 0.8, 0, r * 1.7, h * 0.1, r * 1.4, C.sky, { bottom: true });
  // hot stoves in a row behind the cast house
  for (let i = 0; i < 4; i++) {
    const x = -21 * k + i * 14 * k,
      z = -36 * k;
    drum(S, x, z, 5.2 * k, 5.2 * k, -2, 44 * k, n, C.pale, 0);
    dome(S, x, 44 * k, z, 6 * k, 5.6 * k, n, lod > 1 ? 4 : 2, C.pale);
    if (lod) S.bar([x, 30 * k, z + 5 * k], [x, 30 * k, z + 13 * k], 1.4, 1.4, 6, C.rust);
  }
  if (lod) S.bar([-24 * k, 30 * k, -24 * k], [26 * k, 30 * k, -24 * k], 1.8, 1.8, sides(lod, 4, 6, 10), C.rust, 2);
  S.mark(0, 1);
  for (const s of [-1, 1])
    for (let i = 0; i < (lod ? 5 : 1); i++) S.box(s * 29.1 * k, 2, lod ? (-14 + i * 7) * k : 0, 0.3, 6, lod ? 4.4 * k : 26 * k, C.hot, { bottom: true });
  S.mark();
  return lights(
    S,
    Array.from({ length: lod > 1 ? 18 : lod ? 9 : 4 }, (_, i, m = lod > 1 ? 18 : lod ? 9 : 4) => [
      (i % 2 ? 1 : -1) * r * 1.5,
      22 + ((h * 0.8 - 22) * (i + 1)) / m,
      (i % 4 < 2 ? 1 : -1) * r * 1.5,
    ]),
    0.8,
  );
}
export function coke(S, [l], lod) {
  S.box(0, -1, 0, 15, 14, l, C.rust);
  S.box(0, 13, 0, 17, 0.6, l + 4, C.dark);
  const n = lod > 1 ? round(l / 2.6) : lod ? round(l / 7) : 0;
  for (let i = 0; i < n; i++) {
    const z = -l / 2 + ((i + 0.5) * l) / n;
    for (const s of [-1, 1]) S.box(s * 7.6, 3, z, 0.5, 7.6, (l / n) * 0.5, (i * 7) % 11 ? C.dark : C.brown);
    if (lod > 1 && !(i % 2)) S.bar([-5.6, 13.4, z], [-5.6, 17.5, z], 0.35, 0.35, 5, C.dark);
  }
  S.mark(0, 1);
  if (lod) for (let i = 0; i < n; i += 5) S.box(7.9, 3.4, -l / 2 + ((i + 0.5) * l) / n, 0.1, 6.6, 0.22, C.hot);
  S.mark();
  S.box(0, 0, l / 2 + 9, 15, 34, 14, C.sky);
  if (lod) {
    S.bar([-5.6, 18, -l / 2], [-5.6, 18, l / 2], 1.1, 1.1, 6, C.rust, 2);
    S.move(1);
    S.box(0, 13.6, 0, 11, 6, 7, C.orange, { bottom: true });
    S.move(0);
    S.box(13, -0.4, 0, 0.3, 0.6, l, C.steel);
    S.box(14.6, -0.4, 0, 0.3, 0.6, l, C.steel);
  }
  return lights(
    S,
    [
      [8, 16, l / 2],
      [8, 16, -l / 2],
      [7.6, 33, l / 2 + 16],
    ],
    0.8,
  );
}
export function quench(S, [h], lod) {
  S.box(0, -1, 0, 12, h * 0.5, 16, C.old, { taper: 0.7 });
  S.box(0, h * 0.5 - 1, 0, 8.4, h * 0.5, 11.2, C.old, { taper: 0.94 });
  if (lod) S.box(0, h - 1.4, 0, 7, 0.5, 9.6, C.black);
  return S;
}
export function sinter(S, [h], lod) {
  S.box(0, -1, 0, 26, h * 0.62, 74, C.sky);
  S.box(0, h * 0.6, -20, 22, h * 0.4, 26, C.sky);
  S.box(20, -1, 0, 15, h * 0.34, 60, C.grey);
  if (lod) {
    S.box(0, h * 0.6, 16, 12, 2, 34, C.grey);
    lights(
      S,
      [
        [13.2, h * 0.5, 30],
        [13.2, h * 0.5, 0],
        [13.2, h * 0.5, -30],
        [11, h * 0.9, -8],
      ],
      0.8,
    );
    S.mark(0, 0.6);
    for (let i = 0; i < 6; i++) S.box(13.1, h * 0.3, -30 + i * 12, 0.1, 1.4, 7, C.lamp, { bottom: true });
    S.mark();
  }
  return S;
}
const HEAP = [C.coal, C.ore, C.salt, C.white];
export function pile(S, [l, w, h, what], lod) {
  const n = lod ? max(3, round(l / 22)) : 1,
    a = w / 2,
    P = (i, s, t) => {
      const z = -l / 2 + h * t + ((l - h * 2 * t) * i) / n,
        k = lod && i % n ? 1 - (0.16 * ((i * 5 + what * 3) % 4)) / 3 : 1;
      return t ? [s * a * 0.07, h * k, z] : [s * a, -0.6, z];
    };
  for (let i = 0; i < n; i++)
    for (const s of [1, -1]) {
      const q = [P(i + 1, s, 0), P(i + 1, s, 1), P(i, s, 1), P(i, s, 0)];
      s > 0 ? S.quad(q[3], q[2], q[1], q[0], HEAP[what]) : S.quad(q[0], q[1], q[2], q[3], HEAP[what]);
      if (s > 0) S.quad(P(i, -1, 1), P(i + 1, -1, 1), P(i + 1, 1, 1), P(i, 1, 1), HEAP[what]);
    }
  for (const i of [0, n]) {
    const b = [P(i, -1, 0), P(i, 1, 0), P(i, 1, 1), P(i, -1, 1)];
    i ? S.quad(...b, HEAP[what]) : S.quad(b[1], b[0], b[3], b[2], HEAP[what]);
  }
  return S;
}
/** Stacker reclaimer on its rails beside a heap: slews and travels */
export function stacker(S, [boom], lod) {
  S.move(1);
  for (const s of [-1, 1]) for (const j of [-1, 1]) beam(S, [s * 3.4, 0, j * 5], [s * 1.6, 9, j * 1.6], 0.8, C.blue);
  S.box(0, 9, 0, 5, 2.4, 6, C.blue, { bottom: true });
  beam(S, [0, 11, 0], [0, 21, 0], 1.2, C.blue);
  lattice(S, [2, 12, 0], [boom, 14, 0], 2.6, 2, C.blue, lod, 9);
  lattice(S, [-2, 12, 0], [-boom * 0.42, 12.6, 0], 2.6, 2, C.blue, lod, 4);
  S.box(-boom * 0.42, 10, 0, 5, 4.4, 4.6, C.conc, { bottom: true });
  for (const x of [boom * 0.8, -boom * 0.4]) S.bar([0, 21, 0], [x, 14, 0], 0.14, 0.14, 3, C.black);
  if (lod) {
    S.bar([boom, 13, -1.6], [boom, 13, 1.6], 3.2, 3.2, sides(lod, 6, 8, 14), C.yellow, 2);
    lights(
      S,
      [
        [boom * 0.5, 12, 1.4],
        [0, 21.4, 0],
        [boom * 0.9, 12, 1.4],
      ],
      0.7,
    );
  }
  S.move(0);
  return S;
}
/** Hot metal train: a locomotive and three torpedo cars */
export function torpedo(S, [], lod) {
  S.move(1);
  for (let i = 0; i < 3; i++) {
    const z = i * 27;
    const n = sides(lod, 5, 8, 14);
    S.bar([0, 3.2, z - 5], [0, 3.2, z + 5], 1.9, 1.9, n, C.rust);
    S.bar([0, 3.2, z + 5], [0, 3.2, z + 11], 1.9, 0.8, n, C.rust, 1);
    S.bar([0, 3.2, z - 5], [0, 3.2, z - 11], 1.9, 0.8, n, C.rust, 1);
    S.mark(0, 1);
    S.box(0, 4.9, z, 1.2, 0.3, 1.6, C.hot);
    S.mark();
    if (lod)
      for (const s of [-1, 1]) {
        S.box(0, 0.9, z + s * 9.4, 2.4, 1.6, 5.4, C.dark, { bottom: true });
        for (const e of [-1.6, 1.6]) S.box(0, 0, z + s * 9.4 + e, 1.7, 0.95, 1, C.black);
      }
  }
  S.box(0, 0.8, -20, 2.8, 2.8, 12, C.orange, { bottom: true });
  S.box(0, 3.4, -23, 2.6, 1.2, 3.4, C.orange);
  S.move(0);
  return S;
}
/** Domed store [diameter, height] */
export function store(S, [d, h], lod) {
  const r = d / 2,
    w = h * 0.22;
  drum(S, 0, 0, r, r, -2, w, sides(lod, 10, 18, 30), C.conc, 0);
  dome(S, 0, w, 0, r, h - w, sides(lod, 10, 18, 30), lod > 1 ? 7 : lod ? 5 : 3, C.pale);
  drum(S, 0, 0, 3.4, 3.4, h - 0.4, h + 3, 8, C.grey);
  if (lod)
    lights(
      S,
      [
        [r, w, 0],
        [-r, w, 0],
        [0, w, r],
        [0, h + 3.4, 0],
      ],
      0.7,
    );
  return S;
}
/** Covered store with a round roof [length, breadth, height] */
export function shed(S, [l, w, h], lod) {
  const n = lod ? 9 : 5,
    P = i => {
      const a = (PI * i) / n;
      return [(-Math.cos(a) * w) / 2, max(0, Math.sin(a) ** 0.8 * h)];
    };
  for (let i = 0; i < n; i++) {
    const a = P(i),
      b = P(i + 1);
    S.quad([a[0], a[1], l / 2], [b[0], b[1], l / 2], [b[0], b[1], -l / 2], [a[0], a[1], -l / 2], i % 2 ? C.pale : C.sky);
    S.tri([0, 0, l / 2], [b[0], b[1], l / 2], [a[0], a[1], l / 2], C.grey);
    S.tri([0, 0, -l / 2], [a[0], a[1], -l / 2], [b[0], b[1], -l / 2], C.grey);
  }
  for (const s of [-1, 1]) S.box((s * w) / 2, -3, 0, 1.6, 4, l, C.conc);
  return S;
}
