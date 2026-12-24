// Which points of the terrain grid lie on a square of data/overture-squares.json (OSM via Overture, ODbL): 6 there, 0 elsewhere. Only where the
//   square is at least two points (20 m) wide. Used by paint-squares-seoul.mjs and paint-lake-shores.mjs.
import fs from 'node:fs';

const inside = (x, z, rings) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};

// Squares that are not in OpenStreetMap, outlined by eye over Esri World Imagery (viewed December 2026, about 5 m).
const TRACED = [
  ['s', [[126.97144, 37.55534, 126.97173, 37.55534, 126.97173, 37.55664, 126.97205, 37.55664, 126.97209, 37.55492, 126.97197, 37.55454, 126.9717, 37.55437, 126.97133, 37.55437, 126.97133, 37.55504]]], // Seoul Station, east plaza
  ['s', [[126.97001, 37.55599, 126.97134, 37.55599, 126.97134, 37.55383, 126.97001, 37.55383]]], // floor under the raised Seoul Station halls
];

export function squaresMask({ O, x0, z0, nx, nz, cell }) {
  const want = new Uint8Array(nx * nz);
  for (const [, raw] of [...JSON.parse(fs.readFileSync(new URL('../../data/overture-squares.json', import.meta.url), 'utf8')).rows, ...TRACED]) {
    const rings = raw.map(r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push([(r[i] - O.lon) * O.kx, (O.lat - r[i + 1]) * O.kz]); return p; });
    const X = rings[0].map(p => p[0]), Z = rings[0].map(p => p[1]);
    const i0 = Math.max(0, Math.ceil((Math.min(...X) - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(...X) - x0) / cell));
    const j0 = Math.max(0, Math.ceil((Math.min(...Z) - z0) / cell)), j1 = Math.min(nz - 1, Math.floor((Math.max(...Z) - z0) / cell));
    const w = i1 - i0 + 1, h = j1 - j0 + 1;
    if (w < 2 || h < 2) continue;
    const hit = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) hit[j * w + i] = inside(x0 + (i0 + i) * cell, z0 + (j0 + j) * cell, rings);
    for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) {
      const q = j * w + i;
      if (hit[q] && hit[q + 1] && hit[q + w] && hit[q + w + 1]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) want[(j0 + j + b) * nx + i0 + i + a] = 6;
    }
  }
  return want;
}
