// Shores of Seoul's lakes and ponds on the 10 m terrain grid: the land points touching a piece of still water. A piece counts when it has 40 points
//   (4,000 m2) or more, is broad for its edge (16 area / edge2) and lies above the Han; the lake of Seoul Botanic Park, level with the Han, by name.
//   Rivers and streams are long and thin and fall out. Used by paint-han-revetment.mjs (keeps them out of the stone banks) and paint-lake-shores.mjs.
const SMALL = 40, LARGE = 2000, BROAD = .13, ABOVE = 5.8, NAMED = [[37.5702, 126.8325]];

/** cover, height: arrays of nx * nz points, x0, z0 the first point, O the origin of the manifest. Returns { shore: Uint8Array (1 on a shore), lakes } */
export function stillShores({ cover, height, nx, nz, x0, z0, cell, O }) {
  const shore = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz), named = new Set(NAMED.map(([la, lo]) => Math.round(((O.lat - la) * O.kz - z0) / cell) * nx + Math.round(((lo - O.lon) * O.kx - x0) / cell)));
  let lakes = 0;
  for (let s = 0; s < cover.length; s++) {
    if (cover[s] !== 3 || seen[s]) continue;
    const piece = [s]; seen[s] = 1; let edge = 0, up = 0, known = false;
    for (let k = 0; k < piece.length; k++) { const q = piece[k]; up += height[q] >= ABOVE; known ||= named.has(q); for (const d of [1, -1, nx, -nx]) { const r = q + d; if (cover[r] !== 3) edge++; else if (!seen[r]) { seen[r] = 1; piece.push(r); } } }
    const n = piece.length; if (!known && (n < SMALL || n > LARGE || up < n * .9 || 16 * n / edge ** 2 < BROAD)) continue;
    lakes++; for (const q of piece) for (const b of [-nx, 0, nx]) for (const a of [-1, 0, 1]) if (cover[q + a + b] !== 3) shore[q + a + b] = 1;
  }
  return { shore, lakes };
}
