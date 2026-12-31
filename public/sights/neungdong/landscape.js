// Relief and enrichment behind the outdoor lanes. The striated wall is
// continuous, with a recessed keeper gate in the middle of the rock face.
import { hash, tint } from '../../nature/kit.js';
const { sin, cos, PI } = Math;
const iron = [0.123, 0.167, 0.164],
  wood = [0.48, 0.321, 0.204],
  hay = [0.761, 0.587, 0.27],
  leaf = [0.253, 0.415, 0.161];

function cliff(S, { kind, a, b, x }, paint) {
  const elephant = kind === 'elephant',
    pool = kind === 'seal' || kind === 'otter';
  const high = elephant ? 5.74 : kind === 'bear' ? 4.35 : kind === 'gibbon' ? 3.89 : pool ? 1.64 : 1.32;
  const hue = pool ? [0.487, 0.53, 0.504] : elephant ? [0.542, 0.488, 0.411] : [0.625, 0.53, 0.413];
  const bay = kind === 'bear' || elephant;
  const door = elephant ? 1.42 : 1,
    offset = a * 0.267;
  const n = elephant ? 37 : kind === 'bear' ? 29 : 17;
  const depth = -b * 0.78;
  let prev;
  for (let i = 0; i <= n; i++) {
    const u = (2 * i) / n - 1;
    const ridge = high * (0.88 + 0.09 * sin(i * 0.49) + 0.1 * hash(x, i));
    const v = depth + b * 0.65 * Math.abs(u) ** 5 + b * 0.09 * (hash(i, x) - 0.5);
    const X = a * u,
      opening = bay && Math.abs(X - offset) < door + 0.29;
    const strip = [
      [-0.31, 0.07],
      [0.176, 0.06],
      [0.482, 0.026],
      [0.513, -0.023],
      [0.93, -0.03],
      [1, -0.114],
      [0.97, -0.201],
      [-0.28, -0.217],
    ].map(([h, d], k) => [
      X + 0.422 * (hash(i + 3, k) - 0.5) + 0.27 * sin(i * 0.76 + k),
      (h + 0.092 * (hash(i + 4, k) - 0.5)) * ridge,
      v + b * d + 0.51 * (hash(i, k) - 0.36) - (opening ? 1.13 : 0),
    ]);
    if (prev)
      paint(4, () => {
        for (let j = 1; j < strip.length; j++)
          S.quad(
            prev[j - 1],
            strip[j - 1],
            strip[j],
            prev[j],
            tint(hue, (j === 3 || j === 1 ? 0.72 : 0.955) + 0.18 * hash(i + 6, j)),
          );
      });
    prev = strip;
    if (!opening && i % 4 !== 0) {
      const [u, h, z] = strip[4];
      paint(10, () => {
        const r = 0.37 + hash(i, x) * 0.64;
        const upper = [u - 0.65, h + 0.37, z - 0.364],
          top = [u + 0.65, h + 0.16, z - 0.32];
        const left = [u - 0.48, h - 0.48, z + 0.27],
          right = [u + 0.55, h - 0.32, z + 0.29];
        S.quad(left, right, top, upper, tint(leaf, 1.19));
        S.tri(left, [u + 0.09, h - 1.88 * r, z + 0.81], right, leaf);
      });
    }
  }
  if (bay) {
    const h = high * 0.61,
      z = depth + 0.34;
    S.box(offset, -0.2, z - 0.64, door * 2.26, h + 0.46, 1.23, [0.117, 0.099, 0.082]);
    for (let j = -6; j <= 6; j++) {
      const u = offset + (j * door) / 6;
      S.bar([u, 0, z], [u, h, z], 0.053, 0.053, 5, [0.263, 0.275, 0.238]);
    }
    for (const k of [0.13, 0.63, 1]) S.box(offset, k * h - 0.07, z + 0.03, door * 2.26, 0.112, 0.097, iron);
    for (const s of [-1, 1]) S.box(offset + s * (door + 0.089), -0.17, z, 0.17, h + 0.45, 0.28, iron);
    S.box(offset, h + 0.21, z - 0.21, door * 2.66, 0.36, 1.33, hue, { bottom: true });
  }
}
function browse(S, x, z, tyres) {
  for (let j = 0; j < 2; j++) {
    const y = 0.29 * j,
      colour = tyres ? [0.149, 0.138, 0.125] : [0.614, 0.557, 0.465];
    const p = (i, r, h) => [x + sin((i * PI) / 9) * r, y + h, z + cos((i * PI) / 9) * r];
    for (let i = 0; i < 18; i++) {
      const steps = [
        [0.51, 0],
        [0.68, 0.059],
        [0.681, 0.224],
        [0.55, 0.29],
        [0.32, 0.29],
        [0.32, 0],
      ];
      for (let k = 1; k < steps.length; k++) {
        const a = steps[k - 1],
          b = steps[k];
        S.quad(
          p(i, ...a),
          p(i + 1, ...a),
          p(i + 1, ...b),
          p(i, ...b),
          tint(colour, (k === 1 || k === 5 ? 0.63 : 0.96) + 0.143 * hash(i, k)),
        );
      }
    }
  }
  S.rock(x, 0.56, z, 0.43, 0.19, 0.39, hay, { sides: 8, rows: 2 });
  for (let j = 0; j < 54; j++) {
    const a = 2 * PI * hash(j, x),
      r = hash(j, z) * 1.63;
    const u = x + sin(a) * r,
      v = z + cos(a) * r;
    S.tri(
      [u - 0.28, 0.016, v + 0.05],
      [u, 0.026, v + 0.074],
      [u + 0.29, 0.015 + (j % 6) * 0.028, v - 0.24],
      tint(hay, 0.83 + 0.35 * hash(x, j)),
    );
    if (j < 40) S.tri([x - 0.122, 0.61, z], [u, 0.56 + 0.451 * hash(j, x + 8), v], [x + 0.115, 0.61, z - 0.12], hay);
  }
}

export function habitatFeatures(S, y, paint) {
  const { kind, a, b } = y;
  const bar = (p, q, r, c = wood) => S.bar(p, q, r, r * 0.88, 6, c, 2);
  if (!['pony', 'kangaroo', 'alpaca'].includes(kind)) cliff(S, y, paint);
  else {
    // Open-sided shade, reed screens and round hay feeders.
    const v = -b * 0.71;
    for (const x of [-a * 0.55, 0, a * 0.55]) {
      bar([x, 0, v - 0.78], [x, 2.87, v - 0.78], 0.163);
      bar([x, 0, v + 0.82], [x, 2.48, v + 0.82], 0.139);
      bar([x, 2.92, v - 1.1], [x, 2.42, v + 1.14], 0.118);
    }
    S.box(0, 0, v - 0.95, a * 1.17, 2.8, 0.17, wood);
    for (let i = -12; i <= 12; i++) {
      const x = i * a * 0.047;
      bar([x, 0, v - 0.839], [x, 2.76, v - 0.839], 0.072, tint(hay, 0.78 + hash(i, b) * 0.36));
    }
    for (let j = 0; j < 8; j++) S.box(0, 2.87 - 0.065 * j, v - 1.23 + j * 0.336, a * 1.27, 0.118, 0.41, iron, { bottom: true });
    browse(S, a * 0.67, -b * 0.55, false);
  }
  if (kind === 'elephant') browse(S, -a * 0.297, -b * 0.48, true);
  if (kind === 'seal' || kind === 'otter')
    for (let j = 0; j < 2; j++) S.box(a * 0.56, 0.005, -b * 0.61 + j * 0.55, 2.19, 0.48 - j * 0.148, 0.57, [0.568, 0.583, 0.561]);
  if (kind === 'gibbon') {
    for (const u of [-a * 0.81, a * 0.81]) {
      bar([u, 0, 0], [u, 4.77, 0], 0.173);
      bar([u, 3.42, -b * 0.4], [u, 3.42, b * 0.4], 0.096);
    }
    for (const v of [-b * 0.255, b * 0.255]) bar([-a * 0.81, 3.45, v], [a * 0.81, 3.45, v], 0.05, hay);
    bar([-5, 0, -2.85], [2, 3.27, -2.91], 0.187);
    bar([4.9, 0.4, -2.55], [-1, 3.69, -2.43], 0.165);
    for (let i = 0; i < 7; i++) {
      const h = (t) => [t * 1.2 - 3.6, 3.92 - 0.76 * sin((t * PI) / 6), -2.66];
      if (i < 6) bar(h(i), h(i + 1), 0.035, hay);
      bar(h(i), [i * 1.2 - 3.6, 5.38, -2.66], 0.021, hay);
    }
  }
  if (['bear', 'fox', 'meerkat'].includes(kind)) {
    for (const x of [-0.63, -0.39]) bar([a * x, 0, -b * 0.56], [a * x, 0.81, -b * 0.56], 0.174);
    bar([-a * 0.71, 0.776, -b * 0.56], [-a * 0.33, 0.776, -b * 0.56], 0.174);
    bar([-a * 0.43, 0.83, -b * 0.56], [-a * 0.04, 0.146, -b * 0.59], 0.199);
  }
}
// Fit the roofs and frames around the actual chunk walls, rather than
// putting a second solid building in the visitor corridor.
export function houses(S, paint) {
  const bone = [0.801, 0.802, 0.727],
    steel = [0.138, 0.315, 0.292],
    glass = [0.333, 0.598, 0.655];
  const rib = (p, q, r = 0.094, c = bone) => S.bar(p, q, r, r, 4, c);
  // Greenhouse. Three ridges parallel to the long axis, a light steel grid.
  S.at(9093.67, 36.14, 1981.76, 0.651);
  for (const x of [-10, 0, 10]) {
    for (const s of [-1, 1]) {
      const u = x + s * 5;
      const a = [x, 4.21, -18],
        b = [u, 0, -18],
        c = [u, 0, 18],
        d = [x, 4.21, 18];
      paint(9, () => {
        if (s < 0) S.quad(a, b, c, d, glass);
        else S.quad(d, c, b, a, glass);
        for (const k of [-18, 18]) {
          const l = [x, 0, k],
            m = [u, 0, k],
            n = [x, 4.21, k];
          if (k * s > 0) S.tri(l, m, n, glass);
          else S.tri(n, m, l, glass);
        }
      });
      for (let j = -18; j <= 18; j += 3) rib([x, 4.28, j], [u, 0.04, j]);
      rib(a, d);
      rib(b, c);
    }
  }
  for (const s of [-1, 1]) {
    for (let j = -15; j <= 15; j += 3) rib([j, -7.4, 18.18 * s], [j, 0.38, 18.18 * s], 0.176);
    for (let j = -18; j <= 18; j += 3) rib([15.49 * s, -7.4, j], [15.49 * s, 0.28, j], 0.163);
  }

  // Waterfowl enclosure, raised mesh vault, structural rings and screen.
  S.at(9206.9, 42.16, 1899.6, 0.699);
  const hoop = (j, z) => [-11.79 * cos((j * PI) / 10), 4.84 * sin((j * PI) / 10), z];
  for (let j = 0; j <= 10; j++) {
    rib(hoop(j, -25), hoop(j, 25), 0.083, steel);
    if (j < 10) paint(8, () => S.quad(hoop(j, 25), hoop(j + 1, 25), hoop(j + 1, -25), hoop(j, -25), steel));
  }
  for (const s of [-1, 1]) {
    for (let j = -25; j <= 25; j += 5) {
      rib([s * 11.8, -13, j], hoop(s < 0 ? 0 : 10, j), 0.21, steel);
      if (s === 1) for (let k = 0; k < 10; k++) rib(hoop(k, j), hoop(k + 1, j), 0.139, steel);
    }
    for (let j = -24.75; j <= 24.75; j += 1.125) rib([11.82 * s, -11.3, j], [11.82 * s, -5.4 + sin(j * 0.48), j], 0.147, wood);
    S.box(s * 11.8, -11.5, 0, 0.53, 2.64, 50, [0.456, 0.456, 0.372]);
    S.box(s * 11.8, -1.13, 0, 1.77, 1.32, 50.73, steel, { bottom: true });
    for (let j = -11; j <= 11; j += 2) rib([j, -12, 24.97 * s], [j, 0, 24.97 * s], 0.172, wood);
    S.box(0, -0.87, s * 24.94, 25.44, 1.11, 2.15, steel, { bottom: true });
    paint(5, () => S.quad([-11.7, 0, s * 25], [11.7, 0, s * 25], [11.7, 3.6, s * 25], [-11.7, 3.6, s * 25], steel));
  }
  // The circular tropical animal house and its smaller rear drum.
  for (const [x, z, r] of [
    [9149, 1907, 10.4],
    [9160, 1896, 8.65],
  ]) {
    S.at(x, 37.2, z);
    S.bar([0, -1, 0], [0, 0.19, 0], r, r + 0.56, 24, [0.7, 0.516, 0.319]);
    S.bar([0, 0.19, 0], [0, 2.46, 0], r + 0.4, r * 0.64, 24, steel);
    S.bar([0, 2.46, 0], [0, 3.44, 0], r * 0.64, r * 0.31, 24, steel, 1);
    S.bar([0, 3.44, 0], [0, 4.16, 0], r * 0.26, r * 0.23, 16, glass, 1);
    for (let i = 0; i < 24; i++) {
      const u = sin((i * PI) / 12),
        v = cos((i * PI) / 12);
      rib([(r + 0.41) * u, 0.2, (r + 0.41) * v], [r * 0.64 * u, 2.55, r * 0.64 * v], 0.09, bone);
    }
  }
}
// Wrap the existing footprint. Keep the public side of the door clear.
export function facades(S, paint, signs) {
  const glass = [0.265, 0.502, 0.568],
    cream = [0.836, 0.799, 0.687],
    jade = [0.108, 0.31, 0.263];
  function name(x, y, z, yaw, w) {
    S.at(x, y, z, yaw);
    S.box(0, -0.128, -0.031, w + 0.22, w * 0.262 + 0.229, 0.153, cream);
    signs.push(S.tris * 3);
    S.quad([-w / 2, 0, 0.063], [w / 2, 0, 0.063], [w / 2, w * 0.26, 0.063], [-w / 2, w * 0.26, 0.063], [1, 1, 1]);
  }
  // Half-height bands, finned parapets and shaded entry canopies.
  function entrance(x, y, z, yaw, w) {
    S.at(x, y, z, yaw);
    S.box(0, -1.41, 0, w, 6.37, 0.46, jade);
    for (let j = -2; j <= 2; j++) {
      const u = (w / 5) * j;
      S.box(u, 0.06, 0.244, w * 0.185, 4.11, 0.15, [0.179, 0.303, 0.316]);
      S.box(u, 3.02, 0.33, w * 0.18, 0.069, 0.1, cream);
    }
    for (const s of [-1, 1]) {
      S.box(s * w * 0.428, -0.96, 1.76, 0.314, 5.39, 0.305, wood);
      S.box(s * 0.273, 1.15, 0.36, 0.072, 0.714, 0.079, cream);
    }
    S.box(0, 4.26, 0.78, w + 0.88, 0.41, 3.64, jade, { bottom: true });
    S.box(0, 4.64, 0.79, w + 1.14, 0.132, 3.97, cream);
    name(x + Math.sin(yaw) * 2.44, y + 4.72, z + Math.cos(yaw) * 2.44, yaw, Math.min(6.91, w * 0.95));
  }
  S.at(9093.67, 36.14, 1981.76, 0.651);
  for (const k of [-1, 1]) {
    paint(9, () => {
      const p = (x, h) => [k * x, h, k * 18.53];
      S.quad(p(-15.55, -6.28), p(15.55, -6.28), p(15.55, 0.04), p(-15.55, 0.04), glass);
    });
    for (let j = -15; j <= 15; j += 3) S.box(j, -6.21, k * 18.58, 0.14, 6.33, 0.16, cream);
    for (const h of [-6.2, -3.21, -0.08]) S.box(0, h, 18.61 * k, 31.59, 0.231, 0.264, cream);
  }
  entrance(9104.99, 29.1, 1996.68, 0.651, 8.4);
  entrance(9159.66, 29.55, 1910.61, 0.572, 7.46);
  entrance(9189.54, 32.14, 1897.27, -0.872, 8.78);
  // Fingerboard for visitors leaving the octagonal pavilion.
  S.at(9189.61, 31.41, 1851);
  S.bar([0, -3, 0], [0, 3.15, 0], 0.122, 0.1, 6, iron, 1);
  name(9189.61, 33.38, 1850.8, -2.75, 3.01);
  return ['식물원', '열대동물관', '물새장', '동물원  →'];
}
