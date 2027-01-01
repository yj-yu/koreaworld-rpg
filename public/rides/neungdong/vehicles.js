// Riders, pivots and vehicles share local coordinates. The coaster runs
// below its bogies. The other three trains run above their rails.
import { BULB } from '../regional/parts.js';
import { tau } from './plan.js';
const { sin, cos, PI } = Math;
const gold = 0xffbd32,
  red = 0xce2937,
  ink = 0x263748,
  cream = 0xffefd0,
  blue = 0x126cc1,
  green = 0x1a996d,
  wood = 0x994625;
const paint = [red, blue, gold, green, 0xe86794, 0x8a5fbe, 0x00a5bc, 0xe96028],
  both = [-1, 1];
function cushion(m, x, y, z, c, w = 0.55) {
  m.box(c, x, y - 0.075, z, w, 0.15, 0.46);
  m.box(c, x, y + 0.24, z - 0.23, w, 0.7, 0.13);
  for (const i of both) m.rod(ink, [x + i * w * 0.45, y + 0.24, z - 0.17], [x + i * w * 0.45, y + 0.14, z + 0.28], 0.038, 4);
}
function train(m, r) {
  const { box, rod, part } = m,
    k = r.kind,
    overhead = k === 'coaster',
    boat = k === 'flume',
    dino = k === 'dino';
  for (let i = 0; i < (boat ? 1 : overhead ? 6 : 4); i++) {
    part(k + i);
    const c = boat ? wood : dino ? cream : overhead ? red : paint[i];
    for (const h of both) {
      cushion(m, h * 0.38, overhead ? 1.08 : 0.68, 0, overhead ? ink : c, 0.66);
      if (overhead) {
        box(red, h * 0.38, 1.56, -0.33, 0.73, 1.22, 0.21);
        for (const off of [-0.24, 0.24]) {
          const x = h * 0.38 + off;
          rod(gold, [x, 1.91, -0.19], [x, 1.88, 0.22], 0.07, 5);
          rod(gold, [x, 1.88, 0.22], [x, 1.28, 0.31], 0.07, 5);
        }
        box(ink, h * 0.38, 1.3, 0.31, 0.56, 0.095, 0.09);
        rod(blue, [h * 0.58, 2, -0.25], [h * 0.28, 2.88, 0], 0.11, 6);
      } else {
        box(c, 0.83 * h, 0.6, 0, 0.16, 0.5, boat ? 3.2 : 1.8);
        box(gold, 0.83 * h, 0.87, 0, 0.18, 0.08, boat ? 3.2 : 1.8);
        if (boat) for (const t of both) box(wood, h * 0.69, 0.58, t * 1.77, 0.2, 0.58, 0.63, t * h * -0.56);
        if (!boat) for (const z of [-0.58, 0.58]) rod(ink, [0.5 * h, 0.17, z], [0.83 * h, 0.17, z], 0.2, 7, 0.2, 'end');
      }
    }
    if (overhead) {
      box(gold, 0, 2.8, 0, 1.32, 0.32, 0.86);
      box(ink, 0, 3.04, 0, 1.51, 0.23, 0.6);
      box(blue, 0, 1, -0.25, 1.5, 0.24, 0.25);
      for (const h of both) {
        box(ink, h * 0.38, 1.72, -0.46, 0.54, 0.58, 0.13);
        box(gold, h * 0.38, 1.71, -0.54, 0.28, 0.064, 0.065);
        box(red, h * 0.38, 1.32, -0.462, 0.5, 0.084, 0.06);
      }
    } else {
      box(ink, 0, 0.27, 0, 1.65, 0.32, boat ? 3.65 : 1.95);
      box(c, 0, 0.59, boat ? 1.98 : 0.88, boat ? 1.2 : 1.7, 0.65, 0.22);
      if (!i && !boat) {
        rod(dino ? green : red, [0, 1, 0.64], [0, 1, 1.78], 0.45, 10, 0.48, true);
        rod(ink, [0, 1.3, 1.32], [0, 1.78, 1.32], 0.13, 7, 0.25, true);
        rod(BULB, [0, 1, 1.78], [0, 1, 1.82], 0.19, 8, 0.19, 'end');
      }
      if (dino) {
        for (let j = 0; j < 5; j++) box(0x9575b9, 0, 0.6, -0.72 + j * 0.35, 1.87, 0.42, 0.17);
      } else if (!boat) {
        for (const h of both) for (const z of [-0.74, 0.74]) box(gold, h * 0.8, 1.29, z, 0.06, 1.42, 0.06);
        box(red, 0, 2.03, 0, 1.95, 0.12, 2.01);
      }
    }
  }
}
function hull(m, r) {
  const { part, box, rod, face } = m,
    k = r.kind,
    big = k === 'ship',
    log = k === 'magic',
    L = big ? 6 : 2.8;
  part(k + 'Hull');
  // Tapered clinker planks, high prows, rubbed brass rails.
  const edge = (i, h, top) => [i * L, (top ? 0.79 : -0.55) + 1.25 * i * i, h * (1.37 - 0.78 * i ** 4) * (top ? 1 : 0.65)];
  for (const h of both) {
    for (let i = -1; i < 1; i += 0.125) {
      const a = edge(i, h, 1),
        b = edge(i + 0.125, h, 1);
      const c = edge(i + 0.125, h, 0),
        d = edge(i, h, 0);
      face(i === -0.125 ? 0xb75a2b : wood, ...(h > 0 ? [a, d, c, b] : [a, b, c, d]));
      rod(gold, a, b, 0.08, 4);
      if (big) rod(red, [a[0], a[1] - 0.34, a[2] * 0.93], [b[0], b[1] - 0.34, b[2] * 0.93], 0.1, 4);
    }
    box(wood, h * L, 1.42, 0, 0.18, 1.26, 1.14);
    if (!log)
      for (const t of both)
        rod(
          big ? cream : blue,
          [t * L * 0.64, 1.05, h * 1.16],
          [0, r.pivot - (big ? 1.6 : 1), h * 1.68],
          big ? 0.18 : 0.095,
          6,
        );
    if (big) {
      rod(cream, [h * L, 2, 0], [h * L, 3.6, 0], 0.06, 5);
      face(red, [h * L, 3.58, 0], [h * L, 3, 0], [h * (L + 0.93), 3.4, 0]);
    }
    for (let i = 0; i < (big ? 4 : 2); i++) {
      const x = h * (0.6 + i * (big ? 1.25 : 0.83)),
        y = 0.53 + i * i * 0.071;
      box(log ? wood : blue, x, y - 0.1, 0, 0.52, 0.2, 2.18);
      box(red, x + h * 0.34, y + 0.22, 0, 0.14, 0.68, 2.16);
      rod(ink, [x - h * 0.32, y + 0.23, -1.25], [x - h * 0.32, y + 0.23, 1.25], 0.055, 5);
    }
  }
  box(0x692b1a, 0, 0.16, 0, L * 1.83, 0.28, 2.15);
}
function horse(m, z, j) {
  const coat = [cream, 0xf4e2ad, 0xb96739, 0xf9faf0][j % 4];
  const rod = (c, x, y, X, Y, r, R) => m.rod(c, [x, y, z], [X, Y, z], r, 6, R, true);
  rod(gold, 0, -1.2, 0, 2.28, 0.035, 0.035);
  rod(coat, -0.54, -0.31, 0.46, -0.24, 0.23, 0.31);
  rod(coat, 0.37, -0.21, 0.63, 0.43, 0.25, 0.15);
  rod(wood, 0.18, -0.18, 0.49, 0.45, 0.13, 0.09);
  rod(coat, 0.57, 0.4, 1, 0.25, 0.19, 0.11);
  rod(wood, -0.48, -0.21, -0.86, -0.75, 0.12, 0.04);
  m.box(red, -0.03, -0.075, z, 0.56, 0.14, 0.58);
  for (const h of both) {
    m.box(ink, 0.73, 0.43, z + h * 0.135, 0.055, 0.056, 0.052);
    m.box(coat, 0.56, 0.59, z + h * 0.085, 0.075, 0.21, 0.064);
    for (const x of [-0.37, 0.37]) {
      const a = [x, -0.36, z + h * 0.15],
        b = [x + h * 0.21, -0.64, z + h * 0.19];
      m.rod(coat, a, b, 0.093, 4, 0.061);
      m.rod(coat, b, [b[0] - 0.13, -0.95, z + h * 0.19], 0.062, 4, 0.051);
    }
  }
}
function round(m, r) {
  const { part, rod, box } = m,
    k = r.kind,
    [n, R, H] = r.arc;
  part(k + 'Hub');
  if (k === 'chairs' || k === 'swing') {
    rod(green, [0, H - 0.2, 0], [0, H + 0.14, 0], R + 0.32, n, R + 0.32, true);
    rod(0x339970, [0, H + 0.14, 0], [0, H + 1.64, 0], R + 0.32, n, 0.38, true);
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      box(i % 2 ? red : gold, R * sin(a), H + 0.1, R * cos(a), 1.5, 0.56, 0.44, a);
    }
  } else if (k === 'jump') {
    rod(red, [0, 0.1, 0], [0, 2.2, 0], 1.3, 10, 0.84, true);
  } else if (k !== 'bumper') rod(k === 'horses' ? 0xba7231 : blue, [0, 0.08, 0], [0, 0.33, 0], R + 1.31, 24, R + 1.31, true);
  for (let i = 0; i < n; i++) {
    const c = paint[i % paint.length];
    part(k + i);
    if (k === 'horses') {
      horse(m, 0, i);
      horse(m, -1.75, i + 1);
      continue;
    }
    if (k === 'cups' || k === 'bear') {
      rod(c, [0, -0.53, -0.35], [0, 0.26, -0.35], 0.8, 12, 1.22, true);
      rod(cream, [0, 0.26, -0.35], [0, 0.34, -0.35], 1.25, 12, 1.25, true);
      rod(ink, [0, 0.335, -0.35], [0, 0.35, -0.35], 1.14, 12, 1.14, 'end');
      for (const h of both) rod(c, [h * 0.47, 0.24, 0.22], [h * 0.47, 0.65, 0.22], 0.28, 7, 0.25, true);
      if (k === 'cups') {
        for (const h of both) rod(gold, [h * 0.72, 0, -0.35], [h * 1.51, 0, -0.35], 0.1, 5);
      } else box(cream, 0, 0.18, 0.86, 0.4, 0.21, 0.2);
    } else if (k === 'bumper') {
      box(c, 0, -0.1, 0, 1.82, 0.58, 1.16);
      box(ink, 0, -0.31, 0, 2, 0.22, 1.33);
      box(red, -0.4, 0.18, 0, 0.24, 0.75, 0.81);
      rod(ink, [-0.71, 0.12, 0.39], [-0.71, 3.69, 0.39], 0.026, 4);
      rod(ink, [0.48, 0.08, 0], [0.4, 0.32, 0], 0.14, 7, 0.21, true);
    } else {
      rod(c, [0, -0.38, 0], [0, 0.21, 0], 0.64, 9, 0.83, true);
      box(ink, -0.41, 0.2, 0, 0.17, 0.72, 0.9);
      box(gold, 0.47, 0.23, 0, 0.085, 0.07, 0.98);
      if (k === 'chairs')
        for (const h of both)
          for (const x of [-0.42, 0.42]) rod(ink, [x, 0.08, h * 0.53], [x * 0.52, 4.8, h * 0.17], 0.021, 3);
      if (k === 'swing') for (const h of both) rod(cream, [0, 0, h * 0.54], [0, 2.75, h * 0.2], 0.038, 4);
      if (k === 'lady')
        for (const h of both) {
          box(ink, 0, 0.08, h * 0.73, 0.24, 0.24, 0.13);
          rod(ink, [0.5, 0, 0], [0.82, 0.42, h * 0.26], 0.033, 4);
          box(cream, 0.82, 0.42, h * 0.26, 0.17, 0.17, 0.17);
        }
      if (k === 'jump') {
        rod(gold, [0, -0.15, 0], [0, -0.15, -R], 0.16, 6);
        rod(red, [0, -0.25, -R], [0, -3.2, -R], 0.32, 6);
      }
    }
  }
}
export function vehicle(m, r) {
  const { part, box, rod } = m,
    k = r.kind;
  part(k); // The base slot is empty. The second mesh carries the static decks.
  if (r.way) return train(m, r);
  if (r.arc) return round(m, r);
  if (r.pivot) return hull(m, r);
  part(k + 'Lift');
  for (const {
    p: [x, y, z],
    q,
  } of r.seats) {
    const a = 2 * Math.atan2(q[1], q[3]);
    const point = (up, front) => [x + front * sin(a), y + up, z + front * cos(a)];
    box(k === 'frog' ? gold : red, ...point(-0.13, 0), 0.64, 0.22, 0.58, a);
    box(blue, ...point(0.35, -0.28), 0.62, 1.08, 0.18, a);
    rod(ink, point(0.33, -0.2), point(0.22, 0.33), 0.066, 5);
    box(ink, ...point(0.22, 0.33), 0.58, 0.08, 0.08, a);
  }
  if (k === 'drop') rod(ink, [0, 1.5, 0], [0, 1.95, 0], 2.53, 16, 2.35, true);
}
