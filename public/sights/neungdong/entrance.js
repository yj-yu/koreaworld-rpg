// Seoul Facilities Corporation's main gate, pond and fountain photo guide.
// The wood decking, planting beds and water jets are original approximations.
import { strip } from '../../nature/index.js';
import { hash, tint } from '../../nature/kit.js';
import { avenue, planting, pave } from './avenue.js';

const { sin, cos, PI, ceil, hypot } = Math;
const dark = [0.113, 0.17, 0.167],
  timber = [0.458, 0.276, 0.174],
  curb = [0.657, 0.642, 0.603],
  hedge = [0.245, 0.374, 0.128];

function planter(S, H, paint, x, z, r) {
  const h = H(x, z);
  S.at(x, h, z);
  S.bar([0, -1.26, 0], [0, 0.36, 0], r, r, 28, dark, 1);
  for (let i = 0; i < 48; i++) {
    const yaw = (i * PI) / 24;
    const p = (a, d, y) => [d * sin(a), y, d * cos(a)];
    const a = yaw + 0.003,
      b = yaw + PI / 24 - 0.003;
    const wood = tint(timber, 0.85 + hash(i, x) * 0.33);
    S.quad(p(a, r, 0.33), p(b, r, 0.33), p(b, r, 0.493), p(a, r, 0.493), wood);
    S.quad(p(a, r - 0.52, 0.493), p(a, r, 0.493), p(b, r, 0.493), p(b, r - 0.52, 0.493), tint(wood, 1.16));
  }
  for (let i = 0; i < 13; i++) {
    const a = (i * 2 * PI) / 13;
    paint(3, () =>
      S.rock((r - 1) * sin(a), 0.65, (r - 1) * cos(a), 0.84, 0.644, 0.856, tint(hedge, 1 + 0.31 * hash(i, z)), {
        sides: 7,
        rows: 3,
        smooth: true,
        seed: i,
      }),
    );
  }
  planting(S, paint, x, h, z, 1.28, true);
  return {
    pts: Array.from({ length: 16 }, (_, i) => [x + r * sin((i * PI) / 8), z + r * cos((i * PI) / 8)]).flat(),
    x0: x - r,
    x1: x + r,
    z0: z - r,
    z1: z + r,
    top: h + 1.04,
  };
}

function pond(S, H, paint, spans) {
  const route = [
    [8718, 1907],
    [8721, 1895],
    [8727, 1891],
    [8737, 1876],
    [8733, 1856],
    [8717, 1868],
    [8714, 1880],
  ];
  route.push(route[1]);
  const deck = (x, z) => Math.max(H(x, z), 19.85);
  const approach = pave(S, deck, paint, route.slice(0, 2), 1.39, true, 0.13);
  const loop = pave(S, deck, paint, route.slice(1), 1.39, true, 0.124);
  S.at(0, 0, 0);
  for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1],
      dx = route[i][0] - x,
      dz = route[i][1] - z,
      l = hypot(dx, dz);
    const n = ceil(l / 1.91);
    // Use the same profile as the visible planks. A flat water tile
    // under a raised deck would otherwise put the visitor into swim mode.
    const fx = dx / l,
      fz = dz / l;
    const profile = Array.from({ length: n + 1 }, (_, k) => {
      const t = (l * k) / n;
      return [t, deck(x + fx * t, z + fz * t) + 0.13];
    });
    // Mitre both the planks and their rails. Perpendicular rail ends
    // otherwise overlap at the acute bend and block the walking lane.
    const joints = i === 1 ? approach : [loop[i - 2], loop[i - 1]];
    const skew = (j) => joints[j][0] * fx + joints[j][1] * fz;
    const onDeck = (pos, offset) => pos + offset * (skew(0) * (1 - pos / l) + (skew(1) * pos) / l);
    for (const { t, parts } of strip(profile, 1.33, i === 1 ? 0 : 1.1)) {
      for (const part of parts) {
        const left = part.pts[0][0] < 0;
        const junction =
          part.guard && left && ((i === 2 && t + part.rise[0] < 0.1) || (i === route.length - 1 && t + part.rise[2] > l - 0.1));
        for (const pt of part.pts) {
          const advance = t + pt[1];
          pt[1] = onDeck(advance, pt[0]) - t;
          if (junction) pt[1] += advance < 0.1 ? 1.94 : advance > l - 0.1 ? -2.1 : 0;
        }
      }
      spans.push({ parts, x: x + t * fx, z: z + t * fz, fx, fz });
    }
    for (const s of [-1, 1]) {
      const at = (k, h) => {
        const offset = s * 1.33;
        let advance = onDeck((l * k) / n, offset);
        if (s < 0 && i === 2 && k === 0) advance += 1.94;
        if (s < 0 && i === route.length - 1 && k === n) advance -= 2.1;
        const u = x + advance * fx + offset * fz,
          v = z + advance * fz - offset * fx;
        return [u, deck(u, v) + h, v];
      };
      for (let k = 0; k < n; k++) {
        S.bar(at(k, -0.65), at(k, 1.23), 0.073, 0.055, 5, dark, 1);
        for (const h of [0.12, 0.48, 0.83, 1.19]) {
          const r = h === 1.19 ? 0.07 : h === 0.12 ? 0.116 : 0.02;
          S.bar(at(k, h), at(k + 1, h), r, r, 4, h === 1.19 ? timber : dark);
        }
      }
    }
  }
  for (let i = 0; i < 98; i++) {
    const x = 8718 + hash(i, 22) * 36,
      z = 1861 + hash(i, 29) * 25;
    if (H(x, z) > 19.48) continue;
    const r = 0.19 + hash(i, 6) * 0.46;
    S.bar([x, 19.51, z], [x, 19.58 + hash(i, 7) * 0.13, z], r * 0.54, r, 7, tint(hedge, 1.05 + hash(i, 9) * 0.72), 1);
    if (i % 4 === 1) S.rock(x, 19.79, z, 0.161, 0.17, 0.162, [0.98, 0.537, 0.612], { rows: 2, sides: 6 });
  }
}

export function entrance(S, H, paint, spans) {
  avenue(S, H, paint, true);
  pave(
    S,
    H,
    paint,
    [
      [8642, 1882],
      [8667, 1894],
    ],
    14,
    true,
    0.14,
  );
  const walls = [
    planter(S, H, paint, 8652, 1878, 3.18),
    planter(S, H, paint, 8645, 1895, 3.44),
    planter(S, H, paint, 8660, 1902, 2.86),
    planter(S, H, paint, 8667, 1883, 2.58),
  ];
  pond(S, H, paint, spans);
  // Extend the existing west service block along the south side of the plaza.
  S.at(8697, 25, 1935);
  S.box(0, -1.42, 0, 33, 5.43, 7.88, curb);
  S.box(0, 3.81, 0, 34, 0.29, 10, dark, { bottom: true });
  S.box(0, 4.1, 0, 34.5, 0.57, 10.31, [0.791, 0.697, 0.556]);
  S.box(0, 0.15, -4, 32, 3.45, 0.181, [0.18, 0.306, 0.324]);
  for (let i = -8; i <= 8; i++) {
    S.box(i * 2, 0, -4.16, 0.118, 3.83, 0.155, dark);
    if (i % 4 === 0) S.box(i * 2, -0.65, -4.86, 0.347, 4.49, 0.35, timber);
  }
  for (let i = -3; i <= 3; i++) S.box(i * 4, 2.82, -4.29, 3.71, 0.36, 0.21, [0.133, 0.394, 0.37]);
  walls.push({
    pts: [8680.5, 1931, 8713.5, 1931, 8713.5, 1939, 8680.5, 1939],
    x0: 8680.5,
    x1: 8713.5,
    z0: 1931,
    z1: 1939,
    top: 29.67,
  });
  // Light tensile canopies above the two stage footprints.
  for (const [x, z, y, w] of [
    [8803, 1949, 33.26, 13],
    [8999, 1962, 37.28, 27],
  ]) {
    S.at(x, y, z, -0.42);
    const p = (a, r) => [w * sin(a) * r, w * (0.34 - 0.2 * r + 0.113 * r * cos(a * 8)), w * cos(a) * r];
    for (let i = -16; i < 16; i++) {
      const a = (PI * i) / 32,
        b = (PI * (i + 1)) / 32;
      const A = p(0, 0),
        B = p(a, 1),
        C = p(b, 1);
      S.tri(A, B, C, [0.926, 0.922, 0.84]);
      S.tri(C, B, A, curb);
      S.bar(B, C, 0.12, 0.12, 4, dark);
      if (i % 4 === 0) {
        S.bar(A, B, 0.16, 0.11, 4, curb);
        S.bar(
          B,
          p(a, 0.999).map((v, k) => (k === 1 ? -6 : v)),
          0.125,
          0.21,
          5,
          curb,
        );
      }
    }
  }
  return walls;
}

export function fountain(S, J, H, paint, X, Z, R, Y) {
  const jet = [0.854, 0.951, 1],
    rim = [];
  const at = (a, r, h) => [r * sin(a), h, r * cos(a)];
  const ground = (a, r) => H(X + r * sin(a), Z + r * cos(a)) - Y + 0.102;
  S.at(X, Y, Z);
  const ring = (a, b, r, t, y, v, col) => S.quad(at(a, r, y), at(a, t, v), at(b, t, v), at(b, r, y), col);
  for (let i = 0; i < 80; i++) {
    const a = (i * PI) / 40,
      b = ((i + 1) * PI) / 40;
    rim.push(X + R * sin(a), Z + R * cos(a));
    paint(2, () => S.tri([0, 0, 0], at(a, R, 0), at(b, R, 0), [0.226, 0.467, 0.521]));
    for (const [r, t] of [
      [4.82, 5.38],
      [9.52, 9.9],
      [13.67, 14.22],
      [15.22, R],
    ])
      ring(a, b, r, t, 0.044, 0.044, r < 14 ? dark : curb);
    for (const r of [16, 16.48, 17.03]) {
      const h = 0.17 - (r - 16) * 0.128;
      ring(a, b, r, r + 0.55, h, h, i % 2 ? curb : [0.739, 0.717, 0.658]);
      S.quad(at(a, r + 0.55, -1), at(b, r + 0.55, -1), at(b, r + 0.55, h), at(a, r + 0.55, h), dark);
    }
    for (let r = 17; r < 24; r += 1.75) {
      const p = (u, d) => at(u, d, ground(u, d));
      paint(6, () => S.quad(p(a, r), p(a, r + 1.75), p(b, r + 1.75), p(b, r), r === 20.5 ? curb : [0.808, 0.751, 0.661]));
    }
    const t = 2.6 + 0.43 * cos(10 * a),
      u = 2.6 + 0.43 * cos(10 * b);
    S.tri([0, 0.36, 0], at(a, t, 0.19), at(b, u, 0.19), curb);
    S.quad(at(a, t, 0), at(b, u, 0), at(b, u, 0.19), at(a, t, 0.19), dark);
    if (i % 2) continue;
    for (const r of [5.1, 9.72, 13.93]) {
      S.bar(at(a, r, 0.035), at(a, r, 0.22), 0.169, 0.107, 6, [0.451, 0.488, 0.513], 1);
      const h = r > 11 ? 3.47 : 1.82;
      const arc = (t) => at(a, r - (r > 11 ? 4.66 : 1.06) * t, 0.18 + 4 * t * (1 - t) * (h + 0.73 * cos(a * 4)));
      for (let j = 0; j < 10; j++) J.bar(arc(j / 10), arc((j + 1) / 10), 0.059, 0.051, 4, j % 3 ? jet : [0.595, 0.813, 0.926]);
    }
    J.bar(at(a, 1.2, 0.25), at(a, 0.62, 8.6 + sin(a * 7)), 0.091, 0.046, 4, jet);
    J.bar(at(a, 0.43, 0.25), at(a, 0.81, 12 + sin(a * 11)), 0.113, 0.049, 4, jet);
  }
  return { pts: rim, x0: X - R, x1: X + R, z0: Z - R, z1: Z + R, top: Y + 0.17 };
}

// Wayfinding at the actual junctions. The signs are in-world objects,
// painted in Korean like the sign on the existing main gate.
export function wayfinding(S, H) {
  const panels = [];
  function board(name, x, y, z, yaw, w, h) {
    S.at(x, y, z, yaw);
    S.box(0, -0.036, -0.07, w + 0.093, h + 0.085, 0.146, dark);
    panels.push({ first: 3 * S.tris, name });
    S.quad([-w / 2, 0, 0.015], [w / 2, 0, 0.015], [w / 2, h, 0.015], [-w / 2, h, 0.015], [1, 1, 1]);
  }
  function marker(x, z, yaw, top, bottom) {
    const y = H(x, z);
    S.at(x, y, z);
    S.bar([0, -0.4, 0], [0, 3.38, 0], 0.124, 0.108, 7, dark, 1);
    S.bar([0, -0.3, 0], [0, 0.29, 0], 0.207, 0.171, 7, curb, 1);
    x += sin(yaw) * 0.25;
    z += cos(yaw) * 0.25;
    board(top, x, y + 2.57, z, yaw, 3.25, 0.602);
    board(bottom, x, y + 1.87, z, yaw, 3.25, 0.602);
  }
  marker(8711, 1901, -1.45, '←   환경연못', '음악분수   ↑');
  marker(8871, 1892, -1.59, '←   동물원', '식물원   →');
  marker(8909, 1886, -1.79, '팔각당   ↑', '꿈마루   →');
  board('고객안내센터', 8697, 28.82, 1929.74, PI, 7.37, 0.816);
  return panels;
}

export function directions(T, g, panels) {
  const sheet = document.createElement('canvas');
  sheet.width = 256;
  sheet.height = 224;
  const c = sheet.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 256, 224);
  c.font = 'bold 23px sans-serif';
  c.textAlign = 'center';
  const uv = new Uint16Array(g.attributes.position.count * 2);
  panels.forEach(({ name, first }, i) => {
    const y = i * 31;
    c.fillStyle = i % 2 ? '#65422c' : '#144640';
    c.fillRect(0, y, 256, 31);
    c.fillStyle = '#ffefb9';
    c.fillRect(0, y, 7, 31);
    c.fillText(name, 128, y + 24, 231);
    const l = 0.004,
      r = 0.994,
      b = 1 - (y + 30) / 224,
      t = 1 - (y + 1) / 224;
    uv.set(
      [l, b, r, b, r, t, l, b, r, t, l, t].map((x) => Math.round(65535 * x)),
      first * 2,
    );
  });
  g.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
