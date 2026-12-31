import { sculpt, hash, tint } from '../../nature/kit.js';
import { vegetation } from './flora.js';
import { surface } from './surface.js';

const { cos, sin, PI } = Math;
const steel = [0.165, 0.222, 0.206],
  teak = [0.486, 0.303, 0.178],
  cream = [0.88, 0.824, 0.69],
  rib = [0.617, 0.692, 0.65],
  glass = [0.684, 0.875, 0.915],
  stone = [0.389, 0.409, 0.401];

function snake(S, { x, y, z }) {
  // Bands travel around the tube, even where it doubles back on the rock.
  const base = y + 0.994;
  S.mark(9 / 255);
  S.bar([x, y + 0.34, z], [x, base - 0.061, z], 1.34, 1.12, 13, stone, 1);
  S.mark();
  let last;
  for (let j = 0; j <= 144; j++) {
    const f = j / 144,
      a = f * PI * 5.36,
      w = 0.69 - 0.469 * f,
      r = 0.028 + 0.067 * Math.pow(sin(PI * f * 0.824), 0.51);
    const row = [];
    for (let k = 0; k <= 10; k++) {
      const t = k * 0.2 * PI;
      row.push([x + (w + r * cos(t)) * cos(a), base + 0.319 * f * f + r * sin(t), z + (w + r * cos(t)) * sin(a)]);
      if (k && last) {
        const dark = Math.abs(cos(a * 6 + 0.71 * sin(t * 2))) > 0.59;
        S.quad(last[k - 1], row[k - 1], row[k], last[k], k > 6 ? cream : dark ? [0.289, 0.153, 0.069] : [0.736, 0.524, 0.278]);
      }
    }
    last = row;
  }
  const H = base + 0.376;
  S.rock(x - 0.205, H, z - 0.166, 0.181, 0.07, 0.119, [0.617, 0.385, 0.159], {
    sides: 12,
    rows: 5,
    smooth: true,
    sunk: 0.5,
    rough: 0.056,
  });
  S.rock(x - 0.335, H - 0.01, z - 0.166, 0.093, 0.049, 0.083, [0.72, 0.493, 0.244], {
    sides: 11,
    rows: 4,
    smooth: true,
    sunk: 0.5,
    rough: 0.035,
  });
  for (const s of [-1, 1]) {
    S.bar(
      [x - 0.389, H - 0.011, z - 0.166 + s * 0.056],
      [x - 0.116, H + 0.009, z - 0.166 + s * 0.105],
      0.011,
      0.022,
      6,
      [0.254, 0.132, 0.058],
    );
    S.rock(x - 0.283, H + 0.028, z - 0.166 + s * 0.089, 0.021, 0.023, 0.021, [0.049, 0.045, 0.026], { sunk: 0.5 });
  }
}

export function hall(T, layout, tr, time) {
  const { id, end, displays, floor, boundary } = layout;
  const garden = id === 'garden',
    wet = id === 'aviary';
  const S = sculpt(),
    { palm, rosette, garden: bed } = vegetation(S);
  const pipe = (a, b, r, col = steel) => S.bar(a, b, r, r, 5, col);
  const mark = (k) => S.mark(k / 255);
  const panel = (a, b, d, e, col, k) => {
    mark(k);
    S.quad(a, b, d, e, col);
    mark(0);
  };
  const width = wet ? 10 : 8,
    top = wet ? 6 : 9;
  for (let z = end; z < 14; z++) {
    const y = floor(z),
      Y = floor(z + 1);
    const a = (s, d = 0, h = 0) => [boundary(s, z) + s * d, y + h, z],
      b = (s, d = 0, h = 0) => [boundary(s, z + 1) + s * d, Y + h, z + 1];
    panel(
      a(-1),
      b(-1),
      b(1),
      a(1),
      garden && z >= -3 ? [0.664, 0.362, 0.238] : Y > 2.99 || z < -3 ? teak : [0.632, 0.604, 0.521],
      garden && z >= -3 ? 1 : z < -3 ? 2 : 3,
    );
    for (const s of [-1, 1]) {
      const bay = wet && s === 1,
        wall = wet && s < 0;
      const outer = wall ? -3.25 : s * width;
      const curb = garden ? 0.241 : 0.461;
      const base = bay ? 0.054 : curb;
      const soil = garden ? [0.334, 0.229, 0.162] : [0.573, 0.463, 0.314];
      panel(a(s), b(s), b(s, 0, curb), a(s, 0, curb), garden ? [0.514, 0.328, 0.228] : steel, 4);
      panel(
        a(s, 0, base),
        b(s, 0, base),
        [outer, Y + base, z + 1],
        [outer, y + base, z],
        bay ? [0.264, 0.711, 0.705] : soil,
        bay ? 5 : 6,
      );
      if (bay) panel(a(s, 0, curb), b(s, 0, curb), b(s, 0.25, curb), a(s, 0.25, curb), steel, 0);
      if (!wall) {
        if (z % 2 === 0) pipe(a(s, -0.156, 0.03), a(s, -0.156, 0.955), 0.029);
        for (const h of [0.55, 0.929])
          pipe(a(s, -0.156, h), b(s, -0.156, h), h > 0.9 ? 0.044 : 0.016, h > 0.9 && !garden ? teak : steel);
        if (!garden) {
          if ((z + 2) % 4 === 0) S.box(s * 2.63 + (wet ? 0 : -s * 0.33), y + 0.39, z, 0.099, 4.85, 0.085, steel);
          // Glass up to the roof beam. A faint broken edge reflection leaves
          // the sightline through its centre unobstructed.
          panel(a(s, 0, curb), b(s, 0, curb), b(s, 0, 5.11), a(s, 0, 5.11), glass, 7);
          pipe(a(s, 0, 4.1), b(s, 0, 4.1), 0.058);
        }
      }
      const back = garden && z >= -15;
      panel(
        [outer, y, z],
        [outer, Y, z + 1],
        [outer, top, z + 1],
        [outer, top, z],
        back ? glass : wall ? [0.591, 0.352, 0.214] : garden ? [0.765, 0.674, 0.584] : [0.45, 0.575, 0.479],
        back ? 8 : 4,
      );
      if (z % 3 === 0) S.box(outer, y, z, 0.195, top - y, 0.135, rib);
      if (wall) {
        if (z % 7 === 0) {
          S.box(-2.984, 0.41, z, 0.446, 0.08, 2.28, teak);
          S.box(-3.161, 0.49, z, 0.054, 0.437, 2.28, teak);
          for (const v of [-0.91, 0.91]) S.box(-2.971, 0, z + v, 0.327, 0.414, 0.121, steel);
        }
        continue;
      }
      const u = hash(z, s),
        w = hash(s, z);
      const X = boundary(s, z) + s * (3.81 + 0.52 * u);
      if (wet && z % 5 === 0) {
        for (let i = 0; i < 9; i++) {
          const u = hash(i, z),
            v = hash(z, i);
          S.rock(7.36 + u, 0.093, z + v * 3, 0.42, 0.38, 0.61, stone, { sides: 6, rows: 2, seed: i + 5 });
          rosette(7.36 + u, 0.31, z + v * 3, 0.698, 8);
        }
      }
      if (!garden) {
        // Bedded ledges and seams in the artificial cliff at the waterline.
        for (let i = 0; i < (wet ? 5 : 2); i++) {
          const v = hash(z, s, i + 18),
            r = 1.016 + v * 0.53;
          mark(9);
          S.rock(
            s * (width - 0.76 + 0.121 * i - u * 0.92),
            y + 0.23 + i * 0.726,
            z,
            r,
            0.84 + u * 0.487,
            1.36,
            tint(stone, 0.75 + 0.34 * v),
            { rows: 2, sides: 6, rough: 0.35, seed: z * 5 + i, top: tint(stone, 1.405) },
          );
          mark(0);
        }
      }
      if (garden && z < -18) {
        if (z % 2 === 0) {
          rosette(s * 6.67, y + 0.246, z, 0.756 + u * 0.644, 8, [0.381, 0.576, 0.243]);
          for (let i = 0; i < 9; i++) {
            const X = s * (5.65 + hash(z, i)),
              Z = z + hash(i, z) * 1.86;
            const h = 0.54 + hash(i, z + 1) * 0.558;
            pipe([X, y + 0.24, Z], [X, y + h, Z], 0.009, [0.276, 0.465, 0.243]);
            S.rock(X, y + h, Z, 0.11, 0.081, 0.108, i % 3 ? [0.965, 0.412, 0.312] : [0.964, 0.759, 0.347], {
              sides: 5,
              rows: 1,
              smooth: true,
            });
          }
        }
        if (z % 4 === 0) rosette(s * 3.09, y + 0.24, z, 0.42, 8);
        continue;
      }
      if (z % 6 === 0 && !wet) palm(X, y + 0.23, z, 2.74 + w * 1.54);
      if (garden || !wet) {
        for (let i = 0; i < 3; i++) {
          const near = i === 0,
            d = near ? 0.49 : 2.52 + i * 0.59;
          if (near && displays.some((p) => s === p.side && Math.abs(p.z - z) < 1.42)) continue;
          rosette(
            boundary(s, z) + s * d,
            y + base,
            z + 0.34 * u,
            near ? 0.41 + 0.31 * w : 1.21 + w,
            near ? 6 : 7,
            i === 1 ? [0.25, 0.486, 0.255] : [0.348, 0.591, 0.206],
          );
        }
      } else if (z % 3 === 0) {
        for (let j = 0; j < 24; j++) {
          const q = X + 1.25 + hash(z, j),
            h = 0.55 + w + hash(j, z) * 0.8;
          S.tri(
            [q, 0.06, z + 0.032 * j],
            [q + 0.065, 0.06, z + 0.032 * j],
            [q + 0.22 * cos(j), h, z + 0.052 * j],
            [0.403, 0.527, 0.247],
          );
        }
      }
    }
  }
  // Gabled skylights, purlins and the repeating cross trusses.
  for (const s of [-1, 1]) {
    const x = wet && s < 0 ? -3.25 : s * width,
      ridge = wet ? 3 : 0;
    panel([x, top, end], [ridge, top + 2, end], [ridge, top + 2, 14], [x, top, 14], glass, 8);
    for (let j = 0; j <= 6; j++) {
      const a = x + ((ridge - x) * j) / 6,
        h = top + (2 * j) / 6;
      pipe([a, h, end], [a, h, 14], 0.068, rib);
    }
    for (let z = 13; z >= end; z -= 3) {
      pipe([x, top, z], [ridge, top + 2, z], 0.085, rib);
      pipe([x, top - 0.13, z], [ridge, top - 0.13, z], 0.068, rib);
      for (let i = 1; i < 5; i++) {
        const a = x + ((ridge - x) * i) / 5;
        pipe([a, top - 0.13, z], [a + (ridge - x) / 5, top + (i + 1) * 0.4, z], 0.044, rib);
      }
      if (!garden) {
        const h = floor(z) + 4.19;
        S.box(1.8 * s, h, z, 0.166, 0.097, 1.53, cream, { bottom: true });
        pipe([s * 1.8, h, z], [s * 1.8, top, z], 0.012);
      }
    }
  }
  for (const z of [end, 14]) {
    panel(
      [-width, 0, z],
      [width, 0, z],
      [width, top + 2, z],
      [-width, top + 2, z],
      garden ? glass : [0.58, 0.456, 0.32],
      garden ? 8 : 4,
    );
    if (z === 14) {
      for (const s of [-1, 1]) {
        S.box(s * 0.82, 0, 13.87, 1.614, 2.82, 0.14, steel);
        S.box(s * 0.82, 0.19, 13.8, 1.491, 2.54, 0.06, glass);
        S.box(s * 0.155, 1, 13.71, 0.041, 0.561, 0.139, cream);
      }
    }
  }
  displays.forEach((p, i) => {
    const { x, y, z, kind, side, edgeX } = p;
    if (garden) bed(p);
    else if (wet) {
      const level = { crane: 0.27, pelican: 0.54, heron: 0.68 }[kind],
        r = kind === 'pelican' ? 1.76 : 1.22;
      mark(9);
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047;
        S.rock(x + 0.9 * cos(a), 0.032, z - 0.23 + r * sin(a), 0.689, 0.14 + hash(i, j) * 0.31, 0.715, stone, {
          seed: j,
          top: tint(stone, 1.4),
        });
      }
      mark(36);
      S.bar([x, 0, z - 0.41], [x, y + level, z - 0.41], r + 0.31, r, 11, [0.57, 0.553, 0.484], 1);
      mark(0);
      for (let j = 0; j < 4; j++) rosette(x + 1.12, y + level, z + 0.3 - j * 0.65, 0.411, 7);
    } else if (kind === 'python') snake(S, p);
    else {
      // Forked trunks, elevated crossing limb and a suspended rope ladder.
      for (const s of [-1, 1]) {
        const a = [x + side * 0.88, y + 0.39, z + 2.46 * s],
          b = [x, y + 1.51, z + 2.12 * s],
          c = [x + 0.51 * side, y + 4.7, z + 2.73 * s];
        S.bar(a, b, 0.243, 0.139, 8, teak);
        S.bar(b, c, 0.145, 0.086, 8, teak, 1);
        S.bar(b, [x + side * 1.41, y + 2.93, z + s * 0.082], 0.084, 0.041, 6, teak, 1);
        rosette(c[0], c[1], c[2], 1.75, 9);
        const dx = x + 0.81 * side + s * 0.313;
        pipe([dx, y + 1, z - 1.86], [dx, top, z - 1.86], 0.031, cream);
      }
      for (let j = 0; j < 10; j++)
        pipe(
          [x + 0.81 * side - 0.316, y + 1 + j * 0.319, z - 1.86],
          [x + 0.81 * side + 0.316, y + 1 + j * 0.319, z - 1.86],
          0.041,
          teak,
        );
      mark(37);
      S.bar([x, y + 1.463, z - 2.29], [x, y + 1.463, z + 2.54], 0.098, 0.089, 9, teak, 2);
      mark(0);
    }
    // Face a nameplate towards the approaching visitor, off the central aisle.
    const Z = z + 1.35,
      X = boundary(side, Z) - side * 0.183,
      H = floor(Z) + 1.19;
    S.box(X, H - 1.17, Z, 0.071, 1.19, 0.064, steel);
    S.box(X, H - 0.169, Z, 0.99, 0.338, 0.06, steel);
    panel(
      [X - 0.473, H - 0.151, Z + 0.034],
      [X + 0.473, H - 0.151, Z + 0.034],
      [X + 0.473, H + 0.151, Z + 0.034],
      [X - 0.473, H + 0.151, Z + 0.034],
      cream,
      10 + i,
    );
  });
  return surface(T, S.done(), displays, tr, time);
}
