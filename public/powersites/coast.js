// What a station has at the water: the coal jetty with its unloaders, the outlet of the cooling water, and at Sihwa the sluices and turbine bays of the tide.
//   jetty [length, length of the head, unloaders]: runs out along +z. outfall [length, breadth]: the same way. tidewall [bays, metres from bay to bay, breadth, 1 for sluices]: along x, the lake at +z.
//   Published for Sihwa: 10 turbines and 8 sluices of 15.3 by 12 m (kwater.or.kr sihwanet), the works 61.1 m broad with their deck at 9 m over the sea (Journal of the Electrical World 2011-11).
//   ESTIMATED: spacing of the bays, everything about jetties and outlets.
import { C, beam, gallery, lights, sides } from '../industry/kit.js';
const { round, max } = Math;
export const DECK = 9;
const WAKE = [0.34, 0.45, 0.46];
export function jetty(S, [l, head, n], lod) {
  const y = 7,
    z1 = l / 2,
    m = max(2, round(l / (lod > 1 ? 24 : lod ? 48 : 60)));
  S.box(0, y - 1.2, -9, 9, 1.2, l - 18, C.conc, { bottom: true });
  S.box(0, y - 1.8, z1 - 11, head, 1.8, 22, C.conc, { bottom: true });
  for (let i = 0; i < m; i++) for (const s of lod ? [-1, 1] : [0]) S.box(s * 3.4, -9, -z1 + ((i + 0.5) * (l - 20)) / m, 1.1, y + 8, 1.1, C.old);
  const k = max(3, round(head / (lod > 1 ? 18 : lod ? 30 : 80)));
  for (let i = 0; i < k; i++) for (const s of [-1, 1]) S.box(-head / 2 + ((i + 0.5) * head) / k, -9, z1 - 11 + s * 9, 1.6, y + 7.4, 1.6, C.old);
  gallery(S, [-2, y + 5, -z1], [-2, y + 5, z1 - 22], lod, C.sky, 3.4, y);
  S.box(0, y, z1 - 20, head * 0.92, 3, 2.4, C.sky);
  for (let i = 0; i < n; i++) {
    // unloader: portal, boom over the ship, the trolley with its grab
    const x = ((i + 0.5) / n - 0.5) * head * 0.7,
      at = p => [p[0] + x, p[1] + y, p[2] + z1 - 9];
    for (const a of [-1, 1]) for (const b of [-1, 1]) beam(S, at([a * 8, 0, b * 7]), at([a * 5, 24, b * 6]), 1.3, C.blue);
    for (const a of [-1, 1]) beam(S, at([a * 4, 25, -16]), at([a * 4, 25, 38]), 1.5, C.blue);
    beam(S, at([0, 25, 0]), at([0, 41, 0]), 1.6, C.blue);
    if (lod) for (const z of [-15, 36]) S.bar(at([0, 41, 0]), at([0, 26, z]), 0.2, 0.2, 3, C.black);
    S.box(x, y + 23, z1 - 19, 9, 5, 8, C.pale, { bottom: true });
    if (i === 0) S.move(1);
    S.box(x, y + 22, z1 + 8, 6, 2.4, 5, C.yellow, { bottom: true });
    S.bar(at([0, 22, 17]), at([0, 10, 17]), 0.12, 0.12, 3, C.black);
    S.box(x, y + 7.4, z1 + 8, 3.4, 2.8, 4.4, C.dark, { bottom: true, taper: 0.6 });
    if (i === 0) S.move(0);
    if (lod) lights(S, [at([0, 26.5, 36]), at([0, 41.4, 0]), at([4.5, 23, 0])], 0.8);
  }
  if (!lod) return S;
  S.box(4.1, y + 0.9, -9, 0.08, 0.08, l - 18, C.yellow, { bottom: true });
  return lights(S, Array.from({ length: 9 }, (_, i) => [3.8, y + 4, -z1 + ((i + 0.5) * l) / 9]), 0.4);
}
/** Cooling water leaves between two low walls. The white water before them hangs on the load (kinds.js) */
export function outfall(S, [l, w], lod) {
  for (const s of [-1, 1]) {
    S.box((s * (w + 2)) / 2, -5, -l * 0.25, 2, 7.6, l * 0.5, C.conc);
    if (lod) S.box((s * (w + 2)) / 2, 3.5, -l * 0.25, 0.07, 0.07, l * 0.5, C.yellow, { bottom: true });
  }
  S.box(0, -5, -l * 0.5 + 2, w, 9, 3, C.conc);
  S.mark(1);
  S.quad([-w / 2, 0.35, -l / 2 + 3], [-w / 2, 0.35, 0], [w / 2, 0.35, 0], [w / 2, 0.35, -l / 2 + 3], WAKE);
  S.mark();
  if (lod > 1) for (let k = 0; k < 3; k++) S.box(((k - 1) * w) / 3.2, 0.3, -l / 2 + 4, 0.5, 2.4, 0.6, C.steel);
  return S;
}
export function tidewall(S, [n, pitch, w, gate], lod) {
  const L = n * pitch,
    a = w / 2;
  S.box(0, DECK - 1.6, 0, L, 1.6, w, C.conc, { bottom: true });
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + i * pitch,
      t = i === 0 || i === n ? 3.4 : 3.6;
    if (!lod) S.box(x, -12, 0, t, DECK + 10.4, w, C.conc);
    else for (const s of [-1, 1]) S.box(x, -12, s * a * 0.72, t, DECK + 10.4, a * 0.56, C.conc);
    if (lod > 1) for (const s of [-1, 1]) S.box(x, -12, s * (a + 1.2), t * 0.7, DECK + 9, 2.6, C.old, { taper: 0.8 });
  }
  S.box(0, -12, 0, L, DECK + 10.4, a * 0.5, C.dark);
  if (gate) {
    // lifting frames of the sluices with the gates hung in them
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * pitch;
      for (const s of lod ? [-1, 1] : [1]) S.box(x + s * (pitch / 2 - 1.4), DECK, -a * 0.35, 1.6, 13, 2.4, C.pale);
      S.box(x, DECK + 13, -a * 0.35, pitch - 1, 3.4, 6, C.sky, { bottom: true });
      S.box(x, 3, -a * 0.98, pitch - 3.9, 5, 0.8, C.blue, { bottom: true });
    }
  } else {
    // travelling crane over the turbine pits
    for (const s of [-1, 1]) S.box(-L * 0.2, DECK, s * a * 0.62, 4, 15, 3, C.yellow);
    S.box(-L * 0.2, DECK + 15, 0, 5, 3, a * 1.5, C.yellow, { bottom: true });
    if (lod) for (let i = 0; i < n; i++) S.box(-L / 2 + (i + 0.5) * pitch, DECK, a * 0.8, pitch * 0.42, 0.5, 5, C.steel);
  }
  if (!lod) return S;
  for (const s of [-1, 1]) {
    S.box(0, DECK + 1, s * (a - 0.3), L, 0.09, 0.09, C.pale, { bottom: true });
    const k = round(L / (lod > 1 ? 5 : 40));
    for (let i = 0; i <= k; i++) S.box(-L / 2 + (i * L) / k, DECK, s * (a - 0.3), 0.09, 1.05, 0.09, C.pale);
  }
  return lights(S, Array.from({ length: n * 2 }, (_, i) => [-L / 2 + ((i >> 1) + 0.5) * pitch, DECK + 0.9, (i % 2 ? 1 : -1) * (a - 0.5)]), 0.35);
}
/** Silos for wood pellets: [silos, width, height], the bucket lift beside them */
export function silo(S, [n, d, h], lod) {
  const k = sides(lod, 7, 12, 24);
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * (d + 2);
    S.bar([0, -2, z], [0, h * 0.86, z], d / 2, d / 2, k, C.pale);
    S.bar([0, h * 0.86, z], [0, h, z], d / 2, d * 0.09, k, C.grey, 1);
    if (lod > 1) for (const y of [0.25, 0.5, 0.75]) S.bar([0, h * y, z], [0, h * y + 0.4, z], d / 2 + 0.15, d / 2 + 0.15, k, C.steel, 2);
  }
  const L = n * (d + 2);
  S.box(d * 0.5 + 3, -2, -L / 2 + 3, 4, h + 9, 4, C.sky);
  S.box(1.5, h + 1.5, 0, 3, 3, L, C.sky, { bottom: true });
  return lod ? lights(S, [[d / 2 + 5.3, h * 0.5, -L / 2 + 3], [d / 2 + 5.3, h, -L / 2 + 3]]) : S;
}
