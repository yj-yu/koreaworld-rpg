import { add, spin } from '../everland/turns.js';
import { tau } from './plan.js';
const { sin, cos, ceil, PI } = Math;
const ink = 0x293e53,
  blue = 0x1768a7,
  cream = 0xfff1cb,
  red = 0xb9332f,
  gold = 0xffbb25,
  jade = 0x267257,
  wood = 0x855032;
const both = [-1, 1];
// Follow the same banking as the suspension yokes. Only upright supports
// outside a lower crossing can reach the ground.
function track(m, r, floor) {
  const { rod, box, face } = m,
    { way, kind } = r,
    hanging = kind === 'coaster',
    wet = kind === 'flume';
  const count = ceil(way.L / (hanging ? 1.48 : wet ? 1.95 : 1.7));
  const section = (i) => {
    const { p, q } = way.frame((i * way.L) / count, hanging);
    return (x, y, z = 0) => add(p, spin(q, [x, y, z]));
  };
  let a = section(0);
  for (let i = 1; i <= count; i++) {
    const b = section(i),
      h = hanging ? 3.35 : 0;
    if (wet) {
      face(0x48aabe, a(-1, 0.05), a(1, 0.05), b(1, 0.05), b(-1, 0.05));
      for (const j of both) {
        face(0x4980ac, a(j, -0.24), b(j, -0.24), b(1.23 * j, 0.68), a(1.23 * j, 0.68));
        rod(cream, a(j * 1.23, 0.68), b(j * 1.23, 0.68), 0.09, 4);
      }
      if (i % 3 === 0) {
        rod(blue, b(-1, 0), b(1, 0), 0.18, 4);
        for (const j of both) {
          const p = b(j * 0.9, 0);
          rod(0x8b999c, [p[0], -6, p[2]], p, 0.18, 5);
        }
      }
    } else {
      for (const j of both) rod(hanging ? gold : ink, a(0.52 * j, h), b(0.52 * j, h), hanging ? 0.096 : 0.059, 4);
      rod(hanging ? gold : wood, b(-0.7, h), b(0.7, h), hanging ? 0.11 : 0.09, 4);
      if (hanging) {
        rod(0xe89318, a(0, h + 0.46), b(0, h + 0.46), 0.18, 4);
        rod(gold, b(0, h), b(0, h + 0.46), 0.1, 4);
        if (i % 6 === 0) {
          const top = b(0, h + 0.7),
            side = b(2.36, h + 0.8);
          if (way.point((i * way.L) / count + 0.25)[1] > 2) {
            let clash = false;
            for (let j = 0; j < count; j++) {
              const [x, y, z] = way.point((j * way.L) / count);
              if (y < side[1] && Math.hypot(x - side[0], z - side[2]) < 1.93) {
                clash = true;
                break;
              }
            }
            if (clash) {
              a = b;
              continue;
            }
          }
          const base = [side[0], floor(side[0], side[2]) - 0.12, side[2]];
          rod(blue, base, side, 0.31, 7, 0.245, true);
          rod(blue, side, top, 0.23, 6);
          rod(blue, [side[0], side[1] - 1.45, side[2]], top, 0.13, 5);
          box(0x989c9c, base[0], base[1] + 0.22, base[2], 1.1, 0.48, 1.1);
        }
      }
    }
    a = b;
  }
  if (hanging || wet) {
    const v = way.frame(0),
      [x, , z] = v.p,
      [tx, , tz] = spin(v.q, [0, 0, 1]),
      yaw = Math.atan2(tx, tz);
    const local = (a, b, c) => add([x, 0, z], spin(v.q, [a, b, c]));
    const h = hanging ? 5.35 : 3.82;
    box(0x54839a, ...local(0, h, 0), 6.5, 0.32, 12, yaw);
    for (const d of both) {
      box(red, ...local(d * 3.14, h - 0.21, 0), 0.16, 0.48, 12, yaw);
      for (const j of [-5, 0, 5]) box(cream, ...local(d * 2.86, h / 2, j), 0.21, h, 0.21, yaw);
      box(0x9d826a, ...local(d * 2.18, 0.36, 0), 1.33, 0.72, 11.8, yaw);
      box(gold, ...local(d * 1.53, 0.73, 0), 0.11, 0.05, 11.75, yaw);
      for (const z of [-5, 0, 5]) {
        const p = local(d * 2.5, 0.05, z);
        rod(ink, [p[0], floor(p[0], p[2]) - 0.15, p[2]], p, 0.2, 5);
      }
    }
  }
}
function tower(m, r) {
  const { box, rod } = m,
    high = r.kind === 'drop',
    H = high ? 35 : 9,
    w = high ? 0.92 : 1.5;
  for (const a of both)
    for (const b of both) {
      const x = w * a,
        z = (high ? 0.92 : 0.38) * b;
      box(high ? cream : gold, x, H * 0.5, z, 0.24, H, 0.24);
      for (let i = 0; i < H - 1; i += 2) {
        const p = [x, i, z],
          q = [x, i + 2, z];
        rod(high ? 0x74879d : jade, p, [a === b ? -x : x, i + 2, a === b ? z : -z], 0.068, 4);
        if (i % 4 === 0) rod(high ? red : jade, q, [a === b ? -x : x, i + 2, a === b ? z : -z], 0.105, 4);
      }
    }
  for (let i = 0; i < 3; i++) rod([red, cream, blue][i], [0, H + i * 0.5, 0], [0, H + i * 0.5 + 0.52, 0], 1.7, 12, 1.7, true);
  if (!high) {
    box(0x76bc36, 0, H + 1, 0, 5.8, 1.78, 1.1);
    for (const h of both) {
      rod(cream, [1.55 * h, H + 1.74, 0.4], [1.55 * h, H + 1.74, 0.72], 0.66, 10, 0.66, true);
      rod(ink, [1.55 * h, H + 1.74, 0.72], [1.55 * h, H + 1.74, 0.84], 0.29, 8, 0.29, true);
    }
  }
}
function pavilion(m, r) {
  const { rod, box, face } = m,
    high = r.kind === 'horses',
    L = high ? 7.14 : 8.7;
  rod(high ? gold : wood, [0, 0, 0], [0, high ? 4.55 : 8.4, 0], high ? 1.77 : 1.15, 16, high ? 1.55 : 1, true);
  if (!high) {
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10;
      box(j % 2 ? 0xd5a877 : wood, 1.13 * sin(a), 3.63, 1.13 * cos(a), 0.22, 7.1, 0.13, a);
    }
    return;
  }
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24,
      b = a + tau / 24;
    const P = (t, h, r = L) => [r * sin(t), h, r * cos(t)];
    face(j % 2 ? cream : 0x188474, P(a, 4.53), P(b, 4.53), P(b, 6.89, 1.12), P(a, 6.89, 1.12));
    face(j % 2 ? red : 0xb33d45, P(a, 4.53), P(b, 4.53), P(b, 3.97), P(a, 3.97));
    rod(gold, P(a, 4.57), P(a, 6.97, 1.12), 0.055, 4);
    for (const h of [3.95, 4.54]) rod(gold, P(a, h), P(b, h), 0.084, 5);
    rod(cream, P((a + b) / 2, 4.24, 7.04), P((a + b) / 2, 4.24, 7.17), 0.19, 6, 0.21, true);
    if (!(j % 2)) rod(wood, P(a, 3.96, 1.42), P(a, 4.2, L), 0.07, 4);
  }
  rod(gold, [0, 6.8, 0], [0, 7.7, 0], 1.2, 12, 0.34, true);
  rod(red, [0, 7.7, 0], [0, 8.48, 0], 0.32, 10, 0.1, true);
}
export function structure(m, r, floor) {
  const { box, rod } = m,
    {
      kind: k,
      deck: [w, d],
    } = r;
  if (k === 'swing') return;
  const deck = k === 'coaster' || k === 'flume';
  if (!deck) {
    box(0x998976, 0, -2.12, 0, w, 4.24, d);
    box(0x5e716d, 0, -0.24, 0, w + 0.06, 0.12, d + 0.06);
    box(k === 'bumper' ? ink : 0xc7bbb0, 0, 0.025, 0, w - 0.18, 0.05, d - 0.18);
  }
  if (r.way) return track(m, r, floor);
  if (r.pivot) {
    if (k === 'magic') {
      for (const h of both) {
        for (let j = -7; j < 7; j++)
          rod(blue, [j, 0.33 + j * j * 0.067, h * 1.6], [j + 1, 0.33 + (j + 1) ** 2 * 0.067, h * 1.6], 0.15, 5);
        for (let j = -7; j <= 7; j += 2) box(wood, j, j * j * 0.034, h * 1.6, 0.31, 0.7 + j * j * 0.067, 0.31);
      }
    } else {
      const H = r.pivot;
      for (const s of both)
        for (const h of both) {
          const a = [s * w * 0.29, 0, h * d * 0.413],
            b = [0, H, h * 1.7];
          rod(blue, a, b, 0.3, 7, 0.23, true);
          rod(cream, [a[0] * 0.68, H * 0.32, a[2] * 0.68 + b[2] * 0.32], [0, H * 0.32, a[2] * 0.68 + b[2] * 0.32], 0.12, 5);
          box(ink, a[0], 0.3, a[2], 1, 0.7, 1);
        }
      rod(gold, [0, H, -2.1], [0, H, 2.1], 0.52, 10, 0.52, true);
    }
  } else if (k === 'drop' || k === 'frog') tower(m, r);
  else if (k === 'horses' || k === 'chairs') pavilion(m, r);
  else if (k === 'lady') {
    rod(cream, [0, 0.2, 0], [0, 3.1, 0], 0.8, 10, 0.5, true);
    rod(red, [0, 2.81, 0], [0, 4.08, 0], 1.86, 12, 0.85, true);
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      rod(cream, [sin(a), 3.41, cos(a)], [1.39 * sin(a), 3.69, 1.39 * cos(a)], 0.28, 7, 0.27, true);
    }
  } else if (k === 'bumper') {
    for (const h of both) for (const x of [-10, -5, 0, 5, 10]) box(red, x, 4.62, h * 7.16, 0.19, 9.24, 0.2);
    box(0xecc162, 0, 4.7, 0, w, 0.52, d);
    box(0x3681ac, 0, 9.21, 0, w, 0.46, d);
    for (const s of both) for (const h of [4.2, 8.66]) box(cream, 0, h, s * 7.24, w, 0.52, 0.11);
  }
}
