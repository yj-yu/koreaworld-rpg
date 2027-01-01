// Centre lines in the game's projected metres. OSM contributors, ODbL.
// 416764452, 629022569, 629022593, 629126168/174/193. Adapted at the
// pavilion and animal houses to pass the baked building footprints.
import { hash, tint } from '../../nature/kit.js';

const { sin, cos, ceil, hypot, PI } = Math;
const iron = [0.133, 0.205, 0.197],
  pine = [0.28, 0.395, 0.133],
  teak = [0.52, 0.324, 0.19],
  stone = [0.62, 0.6, 0.54];
export const gate = [
  [8644, 1883],
  [8676, 1898],
  [8699, 1909],
  [8738, 1906],
  [8780, 1902],
  [8809, 1897],
  [8824, 1893],
];
export const fork = [
  [8862, 1885],
  [8906, 1880],
  [8932, 1872],
  [8940, 1869],
  [8985, 1861],
  [9003, 1861],
];
export const north = [
  [9003, 1861],
  [9022, 1862],
  [9054, 1864],
  [9069, 1869],
  [9084, 1866],
  [9090, 1864],
  [9129, 1856],
  [9172, 1842],
  [9199, 1829],
  [9231, 1810],
];
export const zoo = [
  [9199, 1829],
  [9187, 1847],
  [9186, 1867],
  [9176, 1880],
  [9176, 1922],
  [9184, 1931],
  [9196, 1929],
  [9205, 1930],
  [9224, 1931],
  [9236.69, 1938.07],
];
export const south = [
  [8859, 1895],
  [8873, 1906],
  [8901, 1946],
  [8907, 1961],
  [8935, 1983],
  [8965, 2032],
  [9002, 2065],
];
export const botanic = [
  [9002, 2065],
  [9058, 2068],
  [9088, 2048],
  [9093, 2021],
  [9130, 1998],
  [9147, 1997],
  [9163, 2042],
  [9186, 2053],
];
export const walks = [
  north,
  zoo,
  botanic,
  [
    [9231, 1810],
    [9240, 1845],
    [9236, 1886],
    [9235, 1913],
    [9236.69, 1938.07],
    [9244, 1958],
    [9247, 1973],
    [9256, 1989],
    [9254, 2008],
  ],
  [
    [9141, 1956],
    [9144, 1962],
    [9158, 1950],
    [9157, 1935],
    [9176, 1933],
    [9187, 1944],
    [9196, 1951],
  ],
  [
    [9158, 1950],
    [9160, 1977],
    [9160, 1993],
    [9175, 2000],
    [9177, 2017],
    [9183, 2031],
    [9196, 2033],
    [9207, 2038],
    [9215, 2028],
    [9227, 2009],
    [9244, 1958],
  ],
  [
    [9183, 2031],
    [9188, 2057],
    [9191, 2079],
    [9212, 2086],
    [9223, 2083],
    [9242, 2111],
    [9244, 2131],
    [9249, 2139],
  ],
  [
    [9158, 1950],
    [9147, 1997],
  ],
];
export const west = [
  gate,
  fork,
  south,
  [
    [8873, 1906],
    [8906, 1880],
  ],
  [
    [8809, 1897],
    [8809, 1925],
    [8817, 1950],
  ],
];

// Surface ids occupy the fourth byte of the colour attribute after packing.
export function surfaces(S) {
  const spans = [];
  return {
    paint(id, build) {
      const start = S.tris * 3;
      build();
      spans.push([start, S.tris * 3, id]);
    },
    apply(colours) {
      for (let i = 3; i < colours.length; i += 4) colours[i] = 0;
      for (const [a, b, id] of spans) for (let i = a; i < b; i++) colours[i * 4 + 3] = id;
    },
  };
}

// Bisect the angle at each bend. Adjacent strips then meet even where
// the riverside DEM descends steeply from the path to the pond.
export function pave(S, H, paint, path, width, deck = false, lift = 0.087) {
  const edge = path.slice(1).map(([x, z], i) => {
    const dx = x - path[i][0],
      dz = z - path[i][1],
      d = hypot(dx, dz);
    return [dz / d, -dx / d, d];
  });
  const loop = path[0] === path.at(-1);
  const joints = path.map((_, i) => {
    const a = edge[i - 1] || (loop ? edge.at(-1) : edge[i]),
      b = edge[i] || (loop ? edge[0] : a),
      k = 1 / (1 + a[0] * b[0] + a[1] * b[1]);
    return [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
  });
  const offsets =
    width > 4
      ? [
          -width,
          -width + 0.37,
          ...Array.from(
            { length: Math.ceil(width * 2) },
            (_, i) => ((i + 1) * (width * 2 - 0.74)) / (Math.ceil(width * 2) + 1) - width + 0.37,
          ),
          width - 0.37,
          width,
        ]
      : [-width, -width + 0.19, 0, width - 0.19, width];
  const up = Array(4).fill([0, 1, 0]);
  S.at(0, 0, 0);
  for (let i = 0; i < edge.length; i++) {
    const n = ceil(edge[i][2] / (width > 4 ? 1.54 : 2.08));
    const point = (i, r, j) => path[i][j] + joints[i][j] * r;
    let prev;
    for (let j = 0; j <= n; j++) {
      const at = (r, k) => point(i, r, k) * (1 - j / n) + (point(i + 1, r, k) * j) / n;
      const row = offsets.map((r) => {
        const x = at(r, 0),
          z = at(r, 1);
        return [x, H(x, z) + lift, z];
      });
      if (prev)
        for (let k = 1; k < row.length; k++) {
          const border = k === 1 || k === row.length - 1;
          paint(deck ? 7 : 6, () =>
            S.quad(
              prev[k - 1],
              row[k - 1],
              row[k],
              prev[k],
              border ? (deck ? iron : [0.46, 0.405, 0.343]) : deck ? teak : width > 3 ? [0.781, 0.716, 0.631] : [0.71, 0.61, 0.478],
              up,
            ),
          );
        }
      prev = row;
    }
  }
  return joints;
}

export function furniture(S, H, x, z, yaw, bench = false) {
  S.at(x, H(x, z), z, yaw);
  if (bench) {
    for (const s of [-1, 1]) S.box(0.78 * s, -0.31, 0, 0.13, 0.81, 0.47, iron);
    for (let i = 0; i < 4; i++) S.box(0, 0.48, (i - 1.5) * 0.135, 2.24, 0.069, 0.117, teak);
    for (const s of [-1, 1]) S.box(0.8 * s, 0.39, -0.265, 0.07, 0.68, 0.07, iron);
    for (let j = 0; j < 3; j++) S.box(0, 0.683 + j * 0.129, -0.212, 2.24, 0.11, 0.062, teak);
  } else {
    S.bar([0, -0.25, 0], [0, 0.59, 0], 0.171, 0.122, 6, iron);
    S.bar([0, 0.59, 0], [0, 4.15, 0], 0.085, 0.057, 5, iron);
    S.bar([0, 4.15, 0], [0, 4.69, 0], 0.129, 0.315, 8, [1, 0.908, 0.692]);
    S.bar([0, 4.69, 0], [0, 4.91, 0], 0.423, 0.062, 8, iron, 2);
  }
}

export function planting(S, paint, x, y, z, r, bloom = false) {
  const rnd = hash(x, z);
  S.at(x, y, z);
  const h = r * (1.25 + rnd);
  S.bar([0, -0.19, 0], [0, h, 0], 0.129 * r, 0.057 * r, 6, [0.319, 0.226, 0.147]);
  for (let j = 0; j < 6; j++) {
    const a = rnd + j * 2.4,
      u = r * sin(a) * 0.81,
      v = r * cos(a) * 0.81,
      b = h + r * (j * 0.192 + 0.26);
    S.bar([0, h * (j * 0.063 + 0.53), 0], [u, b, v], r * 0.058, r * 0.025, 4, [0.343, 0.235, 0.161]);
    paint(3, () =>
      S.rock(
        u,
        b,
        v,
        r * (j === 5 ? 1.05 : 0.82),
        r * 0.9,
        r * 0.92,
        tint(bloom && j > 1 ? [0.919, 0.393, 0.502] : pine, 0.83 + 0.46 * hash(j, x)),
        { seed: j + x, rows: 3, sides: 7, smooth: true },
      ),
    );
  }
}

export function avenue(S, H, paint, entrance) {
  const routes = entrance ? west : walks;
  routes.forEach((path, i) => {
    const width = entrance ? [6.3, 4.95, 4.2, 3, 3][i] : [4.95, 3.1, 4.2, 2.74][i] || 1.94;
    pave(S, H, paint, path, width, false, 0.107 + i * 0.006);
    if (i > 2) return;
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        dx = path[j][0] - x,
        dz = path[j][1] - z,
        len = hypot(dx, dz);
      for (let t = 9; t < len - 5; t += entrance ? 10 : 14) {
        for (const s of [-1, 1]) {
          const r = (width + 0.92) * s,
            X = x + (dx * t + dz * r) / len,
            Z = z + (dz * t - dx * r) / len;
          if (X < 8702 || X > 9170) continue;
          const k = Math.floor(t / 10 + j + s);
          if (k % 4 === 1 || k % 4 === 3) furniture(S, H, X, Z, Math.atan2(-s * dz, s * dx), k % 4 === 3);
          else {
            if (entrance) planting(S, paint, X, H(X, Z), Z, 1.49 + hash(X, Z) * 0.66);
            S.at(X, H(X, Z), Z, Math.atan2(-dz, dx));
            paint(3, () => S.box(0, -0.32, 0, 5, 0.97, 1.33, tint(pine, 1.13), { taper: 0.87 }));
          }
        }
      }
    }
  });
}
