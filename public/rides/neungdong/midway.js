// Ground sample grid shared by the approach, the queue rails and their collisions.
// The DEM has a 10 m cell. Its centre distinguishes the two possible diagonals.
import { solids } from '../regional/parts.js';
import { kit, X, Y, Z } from './mesh.js';
import { structure } from './structures.js';
import { rides, booth } from './plan.js';
const { sin, cos, PI, hypot, max, min, ceil, floor } = Math;
const iron = 0x24454a,
  cream = 0xfff1cd,
  ink = 0x293e53,
  blue = 0x147f9e,
  gold = 0xe9ae35,
  red = 0xc13b32;
const oak = 0x885032,
  mint = 0x329582,
  both = [-1, 1];
const left = 9220,
  top = 1520,
  cols = 23,
  rows = 30;
export function sample(ground) {
  const grid = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = left + 10 * i,
        z = top + 10 * j;
      grid.push(ground(x, z), ground(x + 5, z + 5));
    }
  return grid;
}
function terrain(grid, x, z) {
  const u = (x - left) / 10,
    v = (z - top) / 10,
    i = floor(u),
    j = floor(v),
    p = u - i,
    q = v - j;
  const k = (j * cols + i) * 2,
    a = grid[k],
    b = grid[k + 2],
    c = grid[k + cols * 2],
    d = grid[k + cols * 2 + 2];
  if (Math.abs(2 * grid[k + 1] - a - d) < 0.001)
    return p >= q ? a + (b - a) * p + (d - b) * q : a + (d - c) * p + (c - a) * q;
  return p + q <= 1 ? a + (b - a) * p + (c - a) * q : d + (c - d) * (1 - p) + (b - d) * (1 - q);
}
// A frame of reference for a ride, shop window or barrier.
function local(m, x, y, z, t = 0) {
  const C = cos(t),
    S = sin(t);
  const move = ([a, b, c]) => [x - X + C * a + S * c, y - Y + b, z - Z + C * c - S * a];
  const face = (col, a, b, c, d) => m.face(col, move(a), move(b), move(c), d && move(d));
  return { face, ...solids(face), sign: (text, a, b, c, w, h) => m.sign(text, ...move([a, b, c]), w, h, t) };
}
function shell(m, w, d, labels) {
  const { box, sign } = m;
  box(0xf3d6a0, 0, 0.92, -d / 2, w, 6.8, d);
  box(0x894f3c, 0, 0.34, -d / 2, w + 0.18, 0.75, d + 0.2);
  box(iron, 0, 4.49, -d / 2, w + 1, 0.35, d + 1);
  box(0x4f877e, 0, 4.79, -d / 2, w + 0.68, 0.33, d + 0.42);
  const bay = w / labels.length;
  labels.forEach((name, i) => {
    const x = (i + 0.5) * bay - w / 2,
      accent = name === '매표소' ? red : i % 2 ? blue : mint;
    box(ink, x, 1.78, 0.06, bay - 0.52, 2.09, 0.14);
    for (const j of [-1, 0, 1]) {
      const p = x + j * bay * 0.3;
      box(0x49717b, p, 1.78, 0.14, bay * 0.27, 1.86, 0.08);
      box(0x8cb6b9, p, 2.44, 0.196, bay * 0.27, 0.32, 0.05);
      box(cream, p, 1.96, 0.228, 0.07, 1.56, 0.072);
      box(iron, p, 1.32, 0.24, bay * 0.2, 0.62, 0.11);
      box(0xcfd5c7, p, 1.95, 0.21, bay * 0.265, 0.05, 0.04);
      if (name === '매표소') {
        box(gold, p, 1.72, 0.32, 0.47, 0.095, 0.06);
        box(0xfcf1d4, p, 1.42, 0.31, 0.32, 0.41, 0.04);
        box(ink, p, 1.42, 0.34, 0.12, 0.12, 0.02);
        box(iron, p, 1.06, 0.53, 0.63, 0.06, 0.34);
        sign('자유이용권', p, 2.36, 0.26, 1.3, 0.31);
      }
    }
    box(i % 2 ? oak : 0xb87346, x, 1, 0.35, bay - 0.33, 0.15, 0.84);
    for (let k = -4; k <= 4; k++) box(k % 2 ? cream : accent, x + (k * bay) / 9, 2.98, 0.91, bay / 9 + 0.01, 0.18, 1.91);
    box(accent, x, 2.86, 1.82, bay, 0.25, 0.12);
    box(gold, x, 3.78, 0.17, bay - 0.45, 1.21, 0.25);
    sign(name, x, 3.78, 0.31, min(5.1, bay - 0.61), 1.04);
    for (const h of both) box(cream, x + h * (bay / 2 - 0.13), 1.89, 0.2, 0.22, 3.78, 0.43);
  });
}

function kiosk(m) {
  const { box, sign } = m;
  box(0x145660, 0, 1, 0, 0.91, 2.2, 0.75);
  box(cream, 0, 1.23, 0.395, 0.79, 1.49, 0.08);
  box(ink, 0, 1.47, 0.45, 0.61, 0.59, 0.05);
  box(0x80cbd0, 0, 1.51, 0.49, 0.52, 0.41, 0.04);
  for (const h of [-0.12, 0.12]) for (const j of [1.45, 1.59]) box(j > 1.5 ? gold : cream, h, j, 0.52, 0.19, 0.094, 0.025);
  box(ink, 0.26, 1.1, 0.51, 0.15, 0.23, 0.15);
  box(iron, 0, 0.85, 0.48, 0.42, 0.095, 0.12);
  box(red, 0, 2.21, 0, 1.13, 0.23, 1.11);
  sign('무인발권기', 0, 2.08, 0.58, 1.24, 0.28);
}
function planter(m, n) {
  const { rod } = m;
  rod(0x9e6c48, [0, -0.42, 0], [0, 0.42, 0], 1.52, 9, 1.64, true);
  rod(0x5a812f, [0, 0.43, 0], [0, 0.84, 0], 1.57, 9, 1.08, true);
  rod(0x65452f, [0, 0.48, 0], [0, 3.18, 0], 0.18, 6, 0.11);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4 + n,
      h = 3.28 + i * 0.39,
      r = i === 3 ? 0 : 0.95;
    const x = r * sin(a),
      z = r * cos(a);
    rod([0x438047, 0x72953a, 0x5a913c, 0x80a74c][i], [x, h - 1, z], [x, h + 0.41, z], 0.49, 7, 1.48, true);
    rod(i % 2 ? 0x88ac4b : 0x669e45, [x, h + 0.41, z], [x, h + 1.64, z], 1.48, 7, 0.43, true);
  }
}
export function buildSite(grid, levels) {
  const m = kit(),
    walls = [];
  const H = (x, z) => terrain(grid, x, z);
  const pos = ([x, z], h = 0) => [x - X, H(x, z) + h - Y, z - Z];
  function wall(a, b, thickness = 0.11) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = hypot(dx, dz);
    const x = (dz * thickness) / L,
      z = (-dx * thickness) / L;
    const pts = [a[0] + x, a[1] + z, b[0] + x, b[1] + z, b[0] - x, b[1] - z, a[0] - x, a[1] - z];
    const y = H(...a),
      v = H(...b);
    walls.push({
      pts,
      x0: min(a[0], b[0]) - thickness,
      z0: min(a[1], b[1]) - thickness,
      x1: max(a[0], b[0]) + thickness,
      z1: max(a[1], b[1]) + thickness,
      low: min(y, v) - 2,
      top: max(y, v) + 1.25,
    });
  }
  // Gate openings are real gaps. Long low panels share one cut-out picket
  // pattern, with solid posts and coping.
  function fence(a, b, queue = false, block = false) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      N = ceil(hypot(dx, dz) / (queue ? 2.1 : 2.9));
    const at = (i) => [a[0] + (dx * i) / N, a[1] + (dz * i) / N];
    const high = queue ? 0.96 : 1.26;
    for (let i = 0; i <= N; i++) {
      const d = at(i),
        p = pos(d);
      if (i < N || queue) m.box(queue ? ink : iron, p[0], p[1] + high * 0.46, p[2], 0.1, high + 0.24, 0.1);
      if (i === N) break;
      const e = at(i + 1);
      if (!queue) {
        m.face(iron, pos(d, 0.14), pos(e, 0.14), pos(e, high), pos(d, high), [
          [4, 142],
          [196, 142],
          [196, 134],
          [4, 134],
        ]);
      }
      if (queue) m.rod(gold, pos(d, high), pos(e, high), 0.052, 4);
      else m.face(iron, pos(d, high - 0.055), pos(e, high - 0.055), pos(e, high + 0.036), pos(d, high + 0.036));
      if (queue) m.rod(ink, pos(d, 0.47), pos(e, 0.47), 0.036, 4);
    }
    if (block) wall(a, b);
  }
  function gate(r) {
    const F = r.front,
      u = r.face,
      [x, z] = F(0, 0),
      m0 = local(m, x, H(x, z), z, u);
    // The terminal is at the end of the switchback, within reach of the latch only.
    for (const h of both) {
      fence(F(3.55 * h, 0), F(3.55 * h, 4.6), true, true);
      m0.box(iron, h * 1.64, 1.38, 0, 0.16, 3.45, 0.2);
      m0.box(gold, h * 1.64, 3.15, 0, 0.24, 0.17, 0.27);
    }
    fence(F(-3.55, 2.4), F(1.58, 2.4), true, true);
    fence(F(-1.58, 4.6), F(3.55, 4.6), true, true);
    m0.box(red, 0, 2.82, 0, 3.85, 0.84, 0.21);
    m0.box(gold, 0, 3.26, 0, 4.07, 0.12, 0.57);
    m0.sign(r.name, 0, 2.82, 0.115, 3.58, 0.71);
    // A step up to the loading floor on the uphill side. The queue itself
    // always follows the terrain, including at the switchback.
    const level = levels[rides.indexOf(r)] - H(x, z);
    if (r.way && (r.kind === 'flume' || r.kind === 'coaster')) {
      const n = ceil((level + 0.7) / 0.205),
        run = 0.3 * n;
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n;
        m0.box(i % 2 ? 0xad9986 : 0xc1af99, 0, t * (level + 0.7) - 0.14, -t * run, 2.5, 0.28, 0.35);
      }
      for (const h of both) {
        for (const f of [0, 0.5, 1]) {
          const y = f * (level + 0.7);
          m0.box(iron, 1.2 * h, (y - 1.2) / 2, -run * f, 0.15, y + 3.2, 0.15);
        }
        m0.rod(gold, [1.2 * h, 1, 0], [1.2 * h, level + 1.7, -run], 0.067, 5);
      }
      const length = r.kind === 'coaster' ? 14 : 16;
      m0.box(0x948a7b, 0, level + 0.61, -(run + length) * 0.5, 2.5, 0.18, length - run);
      for (const h of both) {
        m0.box(iron, 1.2 * h, level + 1.64, -(run + length) * 0.5, 0.11, 0.12, length - run);
        for (let i = 0; i < 4; i++) {
          const z = -run - ((length - run) * i) / 3;
          m0.box(iron, 1.2 * h, (level - 0.24) / 2, z, 0.12, level + 3.56, 0.12);
        }
      }
    }
    m0.box(iron, 1.12, 0.58, 0.24, 0.36, 1.25, 0.57);
    m0.box(mint, 1.12, 1.24, 0.24, 0.38, 0.11, 0.58);
    // Perimeter in four runs, splitting the side with the sign at the entrance.
    const [w, d] = r.deck.map((v) => v / 2);
    for (const [a, b] of [
      [
        [-w, d],
        [w, d],
      ],
      [
        [w, d],
        [w, -d],
      ],
      [
        [w, -d],
        [-w, -d],
      ],
      [
        [-w, -d],
        [-w, d],
      ],
    ]) {
      const A = [a[0] + r.x, a[1] + r.z],
        B = [b[0] + r.x, b[1] + r.z];
      if (
        Math.abs((x - A[0]) * sin(u) + (z - A[1]) * cos(u)) < 0.01 &&
        Math.abs((x - B[0]) * sin(u) + (z - B[1]) * cos(u)) < 0.01
      ) {
        fence(A, F(-1.65, 0));
        fence(F(1.65, 0), B);
      } else if (r.kind !== 'swing' && !(r.kind === 'bumper' && a[0] === w && b[0] === w)) fence(A, B);
    }
  }
  function shop(x, z, a, w, d, labels) {
    const f = (s, t) => [x + cos(a) * s + sin(a) * t, z - sin(a) * s + cos(a) * t];
    const y = H(x, z);
    shell(local(m, x, y, z, a), w, d, labels);
    wall(f(-w / 2, -d / 2), f(w / 2, -d / 2), d / 2);
  }
  // Mosaic walks follow the local triangulation rather than levelling the
  // original hill. Leave the ground below the coaster open for planting.
  function pave(x0, z0, x1, z1, shade) {
    for (let x = x0; x < x1; x += 2.5)
      for (let z = z0; z < z1; z += 2.5) {
        const north = z0 === z,
          edge = x1 - x0 > z1 - z0 ? north || z + 2.5 >= z1 : x === x0 || x + 2.5 >= x1;
        const p = (a, b) => pos([x + a, z + b], 0.052);
        const base = edge ? 0xc08568 : shade;
        const color = (x + z) % 5 === 0 ? base : base - 0x070806;
        const a = p(0, 0),
          b = p(2.5, 0),
          c = p(2.5, 2.5),
          d = p(0, 2.5);
        if (Math.abs(a[1] + c[1] - 2 * p(1.25, 1.25)[1]) < 0.02) m.face(color, a, b, c, d);
        else m.face(color, b, c, d, a);
      }
  }
  pave(9295, 1727.5, 9365, 1737.5, 0xc8b799);
  pave(9355, 1605, 9367.5, 1727.5, 0xd9c6ad);
  pave(9367.5, 1640, 9407.5, 1650, 0xb6aaa0);
  pave(9367.5, 1672.5, 9407.5, 1680, 0xb6aaa0);
  pave(9335, 1737.5, 9345, 1777.5, 0xd9c6ad);
  pave(9295, 1705, 9302.5, 1727.5, 0xc7b9a2);
  pave(9265, 1752.5, 9295, 1760, 0xc7b9a2);
  pave(9295, 1737.5, 9305, 1760, 0xc7b9a2);
  pave(9367.5, 1610, 9400, 1620, 0xc7b9a2);
  // Grass inside the railway and clipped beds along the fence. Keep the
  // low turns free and taller crowns well back from the cars and stairway.
  for (let x = 9290; x < 9350; x += 5)
    for (let z = 1645; z < 1725; z += 5) {
      const p = (a, b) => pos([x + a, z + b], 0.063);
      const tint = (x + z) % 10 ? 0x70934d : 0x77964f;
      if (Math.abs(p(0, 0)[1] + p(5, 5)[1] - 2 * p(2.5, 2.5)[1]) < 0.02) m.face(tint, p(0, 0), p(5, 0), p(5, 5), p(0, 5));
      else m.face(tint, p(5, 0), p(5, 5), p(0, 5), p(0, 0));
    }
  for (const [x, z] of [
    [9295, 1701],
    [9296, 1710],
    [9303, 1714],
    [9312, 1710],
    [9317, 1719],
    [9328, 1723],
    [9347, 1693],
    [9346, 1675],
    [9303, 1660],
    [9309, 1665],
    [9315, 1662],
    [9329, 1654],
    [9343, 1650],
    [9345, 1663],
  ]) {
    const { rod } = local(m, x, H(x, z), z);
    const h = 3.6 + (x % 4) * 0.56;
    rod(oak, [0, -0.3, 0], [0, h, 0], 0.21, 5, 0.13);
    for (const j of [-1, 0, 1]) {
      const v = h - Math.abs(j) * 1.3;
      rod(j ? 0x39652f : 0x4d783b, [j, v - 0.82, j], [j, v + 0.52, j], 0.55, 6, 1.72);
      rod(j ? 0x548638 : 0x75a347, [j, v + 0.52, j], [j, v + 2.36, j], 1.72, 6, 0.42, true);
    }
  }
  for (const [x, z, dx, dz, count] of [
    [9289, 1683, 0, 2.4, 17],
    [9292, 1725, 2.4, 0, 22],
    [9351, 1695, 0, 2.4, 13],
    [9351, 1649, 0, 2.4, 12],
    [9302, 1646, 2.4, 0, 18],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = x + dx * i,
        b = z + dz * i;
      const { box } = local(m, a, H(a, b), b);
      box(i % 3 ? 0x40672e : 0x4e7935, 0, 0.21, 0, dx || 1.4, 1.14, dz || 1.4);
      box(i % 2 ? 0x799c3b : 0x87a849, 0, 0.84, 0, dx || 1.23, 0.29, dz || 1.23);
    }
  }
  function entry(x, z, yaw, title) {
    const { rod, box, sign, face } = local(m, x, H(x, z), z, yaw);
    for (const k of both) {
      box(iron, k * 4.48, 2.11, 0, 0.52, 5.12, 0.52);
      box(cream, k * 4.48, 0.47, 0, 0.86, 1.7, 0.86);
      rod(gold, [k * 4.48, 4.45, 0], [k * 4.48, 5.94, 0], 0.36, 8, 0.11, true);
      face(k > 0 ? mint : red, [k * 4.48, 5.88, 0], [k * 4.48, 5.18, 0], [k * 5.62, 5.58, 0]);
    }
    for (const h of [3.54, 4.6]) {
      const v = (a) => [a, h + 0.65 - 0.032 * a * a, 0];
      for (let j = -5; j < 5; j++) rod(gold, v(j), v(j + 1), 0.104, 5);
    }
    box(red, 0, 4.56, 0, 6.91, 1.16, 0.32);
    sign(title, 0, 4.56, 0.18, 6.48, 0.99);
    for (let j = -4; j < 5; j++) {
      const v = 3.99 - 0.032 * j * j;
      face([red, blue, gold, mint][(j + 4) & 3], [j - 0.34, v, 0], [j + 0.34, v, 0], [j, v - 0.58, 0.06]);
    }
  }
  entry(9341, 1773, 0.25, '놀이동산');
  entry(9409, 1653, PI / 2, '키즈존');
  rides.forEach((r, i) => {
    structure(local(m, r.x, levels[i], r.z), r, (x, z) => H(r.x + x, r.z + z) - levels[i]);
    gate(r);
  });
  shop(booth[0] - 2.4, 1735, PI / 2, 28, 17, ['의무실', '안내실', '매표소', '매점']);
  shop(9291, 1717, PI / 2, 7, 9, ['오락실']);
  shop(9371, 1709, -PI / 2, 24, 14, ['카페', '푸드코트', '매점']);
  shop(9357, 1755, PI, 13, 7, ['기념품']);
  shop(9269, 1716, PI, 9, 9, ['스컬킹덤']);
  for (const [x, z] of [
    [9296, 1743],
    [9296, 1741.6],
    [9296, 1740.2],
    [9390, 1673],
  ]) {
    kiosk(local(m, x, H(x, z), z, PI / 2));
    wall([x, z - 0.47], [x, z + 0.47], 0.4);
  }
  for (const z of [1729, 1733, 1737.5]) fence([9296, z], [9301, z], true, true);
  for (const [x, z] of [
    [9303, 1741],
    [9310, 1729],
    [9331, 1733],
    [9349, 1733],
    [9361, 1740],
    [9362, 1698],
    [9365, 1694],
    [9366, 1646],
    [9387, 1647],
    [9391, 1651],
    [9293, 1606],
    [9357, 1597],
    [9277, 1754],
  ]) {
    planter(local(m, x, H(x, z), z), x);
    wall([x - 0.99, z], [x + 0.99, z], 1.08);
  }
  for (const [x, z, a] of [
    [9315, 1733, 0],
    [9335, 1733, 0],
    [9352, 1733, 0],
    [9363, 1691, PI / 2],
    [9364, 1650, PI / 2],
    [9398, 1674, PI],
    [9279, 1754, 0],
  ]) {
    const q = local(m, x, H(x, z), z, a);
    for (const h of both) q.box(ink, h * 0.93, 0.36, 0, 0.095, 0.86, 0.47);
    for (let i = 0; i < 4; i++) q.box(oak, 0, 0.5, -0.24 + 0.16 * i, 2.35, 0.087, 0.13);
    for (let i = 0; i < 3; i++) q.box(oak, 0, 0.66 + i * 0.16, -0.28, 2.35, 0.12, 0.069);
  }
  // Double-headed promenade lights and pennants, kept beside the walks.
  for (const [x, z] of [
    [9306, 1737],
    [9330, 1737],
    [9350, 1737],
    [9366, 1710],
    [9358, 1691],
    [9366, 1652],
    [9388, 1677],
    [9392, 1647],
    [9299, 1759],
    [9346, 1754],
  ]) {
    const { box, rod, face } = local(m, x, H(x, z), z);
    rod(iron, [0, -0.3, 0], [0, 4.52, 0], 0.132, 6, 0.077);
    for (const h of both) {
      rod(iron, [0, 3.45, 0], [0.65 * h, 3.96, 0], 0.056, 4);
      rod(cream, [0.65 * h, 3.96, 0], [0.65 * h, 4.54, 0], 0.22, 7, 0.27, true);
      rod(iron, [0.65 * h, 4.56, 0], [0.65 * h, 4.88, 0], 0.37, 7, 0.03, true);
    }
    box(gold, 0, 3.27, 0, 1.37, 0.063, 0.064);
    face(red, [0.15, 3.2, 0], [0.61, 3.2, 0], [0.61, 2, 0], [0.15, 2.24, 0]);
    face(blue, [-0.15, 3.2, 0], [-0.61, 3.2, 0], [-0.61, 2, 0], [-0.15, 2.24, 0]);
  }
  // OSM 417133466. Open the two south approaches and the eastern kids' entrance.
  const rim = [
    [-8, 193],
    [17, 180],
    [36, 175],
    null,
    [46, 172],
    [66, 167],
    [92, 161],
    [107, 150],
    [108, 145],
    [93, 117],
    [106, 87],
    [114, 72],
    null,
    [116, 52],
    [115, 35],
    [112, 26],
    [127, 11],
    [122, -5],
    [51, -43],
    [18, -62],
    [1, -54],
    [-17, -2],
    [-33, 35],
    [-41, 55],
    [-37, 80],
    [-58, 105],
    [-43, 149],
    [-39, 169],
    null,
    [-28, 187],
    [-15, 194],
    [-8, 193],
  ];
  for (let i = 1; i < rim.length; i++)
    if (rim[i] && rim[i - 1]) {
      const pt = ([x, z]) => [x + 9300, z + 1600];
      fence(pt(rim[i - 1]), pt(rim[i]), false, true);
    }
  return m.pack(walls);
}
