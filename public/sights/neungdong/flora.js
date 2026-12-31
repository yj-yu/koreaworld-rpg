// Fronds are folded around a curved midrib. Use the same plant vocabulary
// for background vegetation in the animal rooms and the glasshouse beds.
import { hash, tint } from '../../nature/kit.js';
const { cos, sin, PI } = Math;
const bark = [0.35, 0.216, 0.147],
  pine = [0.183, 0.361, 0.22],
  sage = [0.39, 0.581, 0.317],
  gold = [0.91, 0.725, 0.31];
export function vegetation(S) {
  const stem = (a, b, r, v, c = bark) => S.bar(a, b, r, v, 6, c, 1);
  function rosette(x, y, z, r, n = 10, colour = sage, large = false) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + z,
        dx = sin(a),
        dz = cos(a),
        height = 0.45 + (1.17 * i) / n;
      const len = r * (0.61 + 0.55 * hash(i, x * 31, z * 15)),
        segments = large ? 9 : r > 0.9 ? 4 : 3;
      const c = tint(colour, 0.68 + 0.51 * hash(45, i, x * 14));
      let prev, prevN;
      for (let k = 0; k <= segments; k++) {
        const f = k / segments,
          reach = len * f * (1.2 - (0.62 * i) / n),
          Y = y + len * (height * f + 0.34 * sin(PI * f) - 0.38 * f * f);
        const w = len * (large ? 0.146 : 0.101) * sin(PI * f) ** 0.64;
        const p = (j) => [x + dx * reach + dz * j * w, Y + Math.abs(j) * w * 0.33, z + dz * reach - dx * j * w];
        const row = [p(-1), p(0), p(1)];
        const slope = height + 1.068 * cos(PI * f) - 0.76 * f;
        const normals = [-1, 0, 1].map((j) => {
          const a = -dx * slope - 0.36 * j * dz,
            b = -dz * slope + 0.36 * j * dx;
          const l = Math.hypot(a, 1, b);
          return [a / l, 1 / l, b / l];
        });
        if (k) {
          for (let j = 0; j < 2; j++) {
            if (large && k > 4 && hash(i, j, k) > 0.78) row[j * 2][1] -= len * 0.068;
            const shade = c;
            if (k === 1) S.tri(prev[j], row[j], row[j + 1], shade, [prevN[j], normals[j], normals[j + 1]]);
            else if (k === segments) S.tri(prev[j], row[j], prev[j + 1], shade, [prevN[j], normals[j], prevN[j + 1]]);
            else S.quad(prev[j], row[j], row[j + 1], prev[j + 1], shade, [prevN[j], normals[j], normals[j + 1], prevN[j + 1]]);
          }
          if (large)
            S.quad(
              prev[1],
              [prev[1][0] + 0.012, prev[1][1] + 0.012, prev[1][2]],
              [row[1][0] + 0.009, row[1][1] + 0.01, row[1][2]],
              row[1],
              tint(sage, 1.36),
            );
        }
        prev = row;
        prevN = normals;
      }
    }
  }
  function palm(x, y, z, r) {
    stem([x, y, z], [x + 0.12, y + r, z], 0.12, 0.093, [0.44, 0.34, 0.22]);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        dx = sin(a),
        dz = cos(a),
        h = 0.59 + i * 0.046;
      const p = (t, v = 0) => [
        x + 0.12 + r * (dx * t + dz * v),
        y + r * (1 + t * (h - 1.1 * t) - 0.52 * Math.abs(v)),
        z + r * (dz * t - dx * v),
      ];
      let q = p(0);
      for (let k = 1; k <= 8; k++) {
        const t = k * 0.087,
          c = tint(sage, 0.59 + 0.45 * hash(i, k, z));
        const next = p(t);
        for (const sign of [-1, 1]) S.tri(q, next, p(t + 0.136, sign * (0.182 - 0.115 * t)), c);
        q = next;
      }
    }
  }
  function bonsai(x, y, z, r) {
    const p = (a, b, c = 0) => [x + a * r, y + b * r, z + c * r];
    const trunk = [
      [0, 0],
      [-0.13, 0.24],
      [0.102, 0.37],
      [0.143, 0.51],
      [-0.012, 0.69],
      [0.074, 0.86],
    ];
    for (let i = 1; i < trunk.length; i++) {
      const a = p(...trunk[i - 1]),
        b = p(...trunk[i]);
      stem(a, b, r * (0.105 - 0.014 * i), r * (0.099 - 0.014 * i));
      if (i === 1) continue;
      const s = i % 2 ? 1 : -1;
      for (let k = -1; k <= 1; k++) {
        const d = p(s * (0.69 - i * 0.093) + k * 0.079, 0.14 * i + 0.053 + Math.abs(k) * 0.056, k * 0.21);
        stem(a, d, 0.036 * r, 0.012 * r);
        for (let j = -1; j <= 1; j += 2)
          S.rock(d[0] + r * j * 0.13, d[1] + r * (0.08 - 0.034 * Math.abs(j)), d[2], 0.192 * r, 0.108 * r, 0.221 * r, pine, {
            rows: r > 1 ? 3 : 1,
            sides: 7,
            smooth: true,
            seed: j + 7 * i,
            rough: 0.28,
            top: tint(sage, 1.1),
          });
      }
    }
  }
  function cactus(x, y, z, r, h) {
    const at = (j, t) => {
      const a = (j * PI) / 12,
        R = r * (j % 2 ? 0.82 : 1) * cos(t);
      return [x + sin(a) * R, y + ((h - r) * t) / (PI / 2) + r * sin(t), z + cos(a) * R];
    };
    for (let j = 0; j < 24; j++) {
      const column = (j, t) => {
        const q = at(j, t * 1.571);
        q[1] = y + (h - r) * (t === 0 ? 0 : 1) + r * sin(t * 1.571);
        return q;
      };
      let a = at(j, 0),
        b = at(j + 1, 0);
      for (const t of [0.001, 0.32, 0.61, 0.83, 1]) {
        const d = column(j, t),
          e = column(j + 1, t);
        S.quad(a, b, e, d, tint([0.32, 0.496, 0.244], j % 2 ? 1.19 : 0.89));
        a = d;
        b = e;
      }
      if (!(j % 2))
        for (let k = 0; k < 9; k++) {
          const t = k / 9,
            q = at(j, t ** 3 * 1.4);
          q[1] = y + h * (t + 0.06);
          S.tri(
            [q[0] - 0.013, q[1], q[2]],
            [q[0] + 0.011, q[1] + 0.012, q[2]],
            [q[0] + 0.053 * sin((j * PI) / 12), q[1] + 0.038, q[2] + 0.053 * cos((j * PI) / 12)],
            gold,
          );
        }
    }
  }
  function garden({ kind, x, y, z, side }) {
    if (kind === 'banana') {
      stem([x, y, z], [x - 0.12, y + 2.9, z], 0.236, 0.123, [0.536, 0.548, 0.244]);
      rosette(x - 0.12, y + 2.84, z, 2.08, 11, [0.308, 0.61, 0.19], true);
      stem([x, y + 2.85, z], [x - 0.61, y + 2.5, z], 0.041, 0.023, sage);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 8; j++) {
          const u = sin(j * 0.785 + i),
            v = cos(j * 0.785 + i);
          stem(
            [x - 0.61, y + 2.383 - i * 0.103, z],
            [x - 0.61 + u * 0.18, y + 2.47 - i * 0.103, z + 0.18 * v],
            0.042,
            0.035,
            tint([0.78, 0.825, 0.19], 1 - i * 0.071),
          );
        }
      stem([x - 0.61, y + 2, z], [x - 0.61, y + 1.733, z], 0.029, 0.027, bark);
      S.rock(x - 0.61, y + 1.47, z, 0.101, 0.156, 0.101, [0.57, 0.123, 0.252], { rough: 0.08, sunk: 0 });
    }
    if (kind === 'cactus') {
      for (let j = -2; j <= 2; j++) cactus(x + 0.23 * cos(j * 3), y + 0.21, z + j * 0.53, 0.183, 1.98 + 0.82 * cos(j * 2));
      for (let j = 0; j < 4; j++) cactus(x + 0.81, y + 0.21, z + j * 0.54 - 0.8, 0.254, 0.417);
    }
    if (kind === 'pine' || kind === 'hanging') {
      S.box(x, y + 1.136, z, 0.855, 0.059, 1.14, [0.266, 0.356, 0.265]);
      S.rock(x, y + 1.188, z, 0.398, 0.084, 0.522, [0.366, 0.434, 0.169], { smooth: true, sunk: 0.5 });

      S.box(x, y + 0.22, z, 0.74, 0.793, 1.2, [0.474, 0.32, 0.22], { taper: 0.76 });
      S.box(x, y + 1, z, 0.79, 0.166, 1.05, [0.185, 0.266, 0.228], { taper: 1.15 });
      if (kind === 'pine') bonsai(x, y + 1.206, z, 1.26);
      else {
        stem([x, y + 1.13, z], [x, y + 2.44, z + 0.21], 0.089, 0.046);
        for (const s of [-1, 1]) {
          stem([x, y + 2.18, z + 0.14], [x, y + 2.67, z + s * 0.86], 0.069, 0.046);
          stem([x, y + 2.67, z + s * 0.86], [x - 0.09, y + 2.793, z + s * 1.36], 0.046, 0.009);
          stem([x, y + 2.596, z + s * 0.71], [x + 0.12, y + 2.99, z + s * 0.946], 0.032, 0.012);
          stem([x, y + 2.38, z + s * 0.382], [x - 0.257, y + 2.91, z + s * 0.39], 0.023, 0.01);
          for (let j = 1; j < 4; j++) {
            const v = z + s * j * 0.369,
              h = y + 1.82 + 0.18 * sin(j * 4 + s);
            stem([x, y + 2.17 + j * 0.205, v], [x, h, v], 0.005, 0.005);
            S.rock(x, h, v, 0.15, 0.154, 0.15, [0.277, 0.374, 0.127], { rough: 0.22, sunk: 0 });
            rosette(x, h + 0.199, v, 0.37, 12, [0.524, 0.728, 0.563]);
            for (let k = 0; k < 16; k++) {
              const X = x + 0.112 * cos(k * 2.4),
                Z = v + 0.112 * sin(k * 2.4);
              S.tri(
                [X, h + 0.172, Z],
                [X + 0.019, h + 0.159, Z],
                [X + 0.038, h - 0.143 - hash(j, k) * 0.199, Z + 0.025],
                tint(sage, 0.61 + 0.44 * hash(j, k)),
              );
            }
          }
        }
      }
    }
    if (kind === 'roots') {
      for (const i of [-1, 1]) stem([x + 0.19, y, z + i * 1.28], [x + 0.19, y + 2.25, z + i * 1.28], 0.032, 0.032, [0.16, 0.19, 0.2]);
      for (let i = 0; i < 3; i++) {
        const Y = y + 0.5 + i * 0.61,
          X = x + 0.16 * i;
        S.box(X, Y, z, 0.345, 0.049, 2.61, [0.16, 0.19, 0.2]);
        for (let j = -3; j <= 3; j++) {
          const Z = z + j * 0.362;
          S.mark(35 / 255);
          S.bar([X, Y + 0.05, Z], [X, Y + 0.354, Z], 0.099, 0.099, 10, [0.491, 0.734, 0.756], 1);
          S.mark();
          for (let k = -2; k <= 2; k++) {
            const v = Z + k * 0.034;
            S.tri(
              [X - 0.097, Y + 0.361, Z - 0.007],
              [X - 0.097, Y + 0.361, Z + 0.007],
              [X - 0.105, Y + 0.088 + hash(j + i, k) * 0.12, v],
              [0.938, 0.848, 0.693],
            );
          }
          for (const h of [0.253, 0.356]) S.bar([X, Y + h, Z], [X, Y + h + 0.009, Z], 0.105, 0.105, 8, [0.78, 0.906, 0.94]);
          rosette(X, Y + 0.356, Z, 0.219 + hash(i, j) * 0.116, 7, tint(sage, 0.68 + hash(i, j) * 0.53));
        }
      }
    }
    if (kind === 'fall') {
      const rock = (u, h, v, a, b, d, j) => {
        S.mark(9 / 255);
        S.rock(x + u, y + h, z + v, a, b, d, [0.419, 0.415, 0.367], {
          rows: 3,
          sides: 7,
          sunk: 0.46,
          seed: j,
          rough: 0.32,
          top: [0.674, 0.674, 0.596],
        });
        S.mark();
      };
      for (let j = -4; j <= 4; j++) {
        const v = j * 0.41,
          h = 1.39 + 1.71 * hash(j, 59);
        rock(0.38, h * 0.58, v, 0.784, h * 0.62, 0.611, j);
        rock(0.346, h * 0.935, v, 0.463, h * 0.391, 0.373, j + 15);
        if (j) {
          const rise = 0.48 + hash(j, 5) * 0.836;
          rock(-0.335, rise, v, 0.567, rise * 0.689, 0.376, j * 11);
          if (j % 2) {
            rock(-0.61, rise * 1.2, v, 0.34, 0.261, 0.306, j + 12);
            bonsai(x - 0.678, y + rise * 1.2 + 0.108, z + v, 0.563);
          }
        }
      }
      for (let j = 0; j < 18; j++) {
        const a = j * 0.349;
        rock(-0.2 + 1.32 * cos(a), 0.364, 1.991 * sin(a), 0.274, 0.229, 0.359, j + 1);
        if (j % 2 === 0) rosette(x - 0.2 + 1.32 * cos(a), y + 0.465, z + 1.991 * sin(a), 0.377, 6);
      }
      S.mark(5 / 255);
      S.bar([x - 0.246, y + 0.24, z], [x - 0.246, y + 0.388, z], 1, 1, 14, [0.241, 0.596, 0.669], 1);
      S.mark();
      for (let i = 0; i < 3; i++) {
        const a = -0.289 - i * 0.302,
          h = 2.413 - 0.687 * i;
        rock(a + 0.046, h - 0.161, 0, 0.319, 0.237, 0.442, i);
        for (const s of [-1, 1]) rock(a - 0.261, h - 0.213, s * (0.38 + i * 0.119), 0.317, 0.458, 0.241, i + s);
        const shift = i === 1 ? -0.144 : 0.052;
        S.mark(34 / 255);
        for (let j = 0; j < 9; j++) {
          const v = z + shift + (j - 4) * (0.023 + i * 0.013);
          const lip = h + hash(i, j) * 0.098;
          const foot = h - 0.683 - hash(j, i) * 0.14;
          const c = tint([0.76, 0.925, 1], 0.71 + hash(i, j) * 0.3);
          S.quad(
            [x + a - 0.156, y + lip, v],
            [x + a - 0.151, y + lip, v + 0.032],
            [x + a - 0.482, y + foot, v + 0.048 - shift],
            [x + a - 0.518, y + foot, v - shift],
            c,
          );
        }
        S.mark();
      }
    }
  }
  return { palm, rosette, bonsai, garden };
}
