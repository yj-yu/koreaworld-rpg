// Lays the ground between the pavement and the buildings into the texture of src/lot-grid.js. Loaded beside the city, which waits for it.
export const LOT_CELL = 125;
const N = 32, PER = 4, HALF = .4 * LOT_CELL * LOT_CELL;

// Throne hall courts of the palaces lie on rough granite slabs (bakseok): Geunjeongjeon, Injeongjeon, Myeongjeongjeon, Junghwajeon.
// Their squares get material 3 (terrain.1.glsl). Only ground painted as paving shows it, the earth around does not.
const ROUGH = new Set(['-2,-11', '-1,-11', '9,-12', '9,-11', '12,-12', '12,-11', '-3,0', '-3,1']);

// Yards painted as earth (cover 34), which the shader reads only where the share of sand is above nothing. Reach in metres.
const EARTH = { 'palace-hanok-namsangol': 230, 'palace-temple-mitasa': 130 };

const inside = (x, z, P) => {
  let on = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) on = !on;
  return on;
};

// Walls repeat every quarter turn, so four times the angle is averaged, each wall by its length.
export function layLots(lotGrid, tx, tz, list = [], roads = [], known, sites = []) {
  const wide = new Float64Array(PER * PER), at = v => Math.min(PER - 1, Math.max(0, Math.floor(v / LOT_CELL)));
  for (const r of roads) if (r.c <= 2) for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 25);
    for (let q = 0; q < n; q++) {
      const k = (q + .5) / n, x = ax + (bx - ax) * k - tx * 500, z = az + (bz - az) * k - tz * 500;
      if (x >= 0 && z >= 0 && x < 500 && z < 500) wide[at(z) * PER + at(x)] += l / n;
    }
  }
  const sum = new Float64Array(PER * PER * 4), data = lotGrid.image.data;
  const all = [0, 0], built = new Float64Array(PER * PER), stone = new Float64Array(PER * PER), block = new Float64Array(PER * PER), sand = new Float64Array(PER * PER);
  // A hall or a mall covers several texels, and the ground round a landmark is laid as well. Its footprint counts in each texel it reaches.
  const spread = (b, to = built) => {
    const x0 = b.x0 - tx * 500, x1 = b.x1 - tx * 500, z0 = b.z0 - tz * 500, z1 = b.z1 - tz * 500, box = (x1 - x0) * (z1 - z0), P = b.pts;
    if (!(box > 0)) return;
    let area = 0;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) area += P[j] * P[i + 1] - P[i] * P[j + 1];
    const share = Math.min(1, Math.abs(area) / 2 / box);
    for (let j = 0; j < PER; j++) for (let i = 0; i < PER; i++) {
      const w = Math.min(x1, (i + 1) * LOT_CELL) - Math.max(x0, i * LOT_CELL), h = Math.min(z1, (j + 1) * LOT_CELL) - Math.max(z0, j * LOT_CELL);
      if (w > 0 && h > 0) to[j * PER + i] += w * h * share;
    }
  };
  // Modelled landmarks are not in the list of footprints. The plaza round one is taken as paved stone, the courts of palaces, shrines
  // and tombs as sand of weathered granite, and hanok quarters as small blocks. All three are estimates by the kind of place.
  for (const { id, x, z, r, poly } of sites) {
    if (EARTH[id]) {
      for (let q = 0; q < PER * PER; q++) if (Math.hypot(tx * 500 + (q % PER + .5) * LOT_CELL - x, tz * 500 + ((q >> 2) + .5) * LOT_CELL - z) < EARTH[id]) sand[q] = Math.max(sand[q], .08);
      continue;
    }
    const hanok = /-hanok-(?!street|namsangol)/.test(id), old = /^(palace|hanyang|kr)-/.test(id), R = hanok ? 190 : r * (old ? 1 : 1.6);
    if (Math.abs(x - tx * 500 - 250) > R + 250 || Math.abs(z - tz * 500 - 250) > R + 250) continue;
    if (hanok || !old && r >= 40 && r <= 330) {
      const x0 = x - R, x1 = x + R, z0 = z - R, z1 = z + R;
      spread({ x0, x1, z0, z1, pts: [x0, z0, x1, z0, x1, z1, x0, z1] }, hanok ? block : stone);
    } else if (poly && /^palace-(?!gate|temple)/.test(id)) {
      for (let q = 0; q < 256; q++) {
        const i = q % 16, j = q >> 4;
        if (inside(tx * 500 + (i + .5) * LOT_CELL / 4, tz * 500 + (j + .5) * LOT_CELL / 4, poly)) sand[(j >> 2) * PER + (i >> 2)] += 1 / 16;
      }
    }
  }
  for (const b of list) {
    const P = b.pts;
    if (!(P?.length >= 8) || b.in) continue;
    spread(b);
    if (b._landmark) continue;
    const o = (at((b.z0 + b.z1) / 2 - tz * 500) * PER + at((b.x0 + b.x1) / 2 - tx * 500)) * 4;
    let area = 0;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      const dx = P[i] - P[j], dz = P[i + 1] - P[j + 1], l2 = dx * dx + dz * dz;
      area += P[j] * P[i + 1] - P[i] * P[j + 1];
      if (l2 < 1e-6) continue;
      // cos and sin of twice the angle, then of four times.
      const c = (dx * dx - dz * dz) / l2, s = 2 * dx * dz / l2, l = Math.sqrt(l2), x = l * (c * c - s * s), y = l * 2 * c * s;
      sum[o] += x; sum[o + 1] += y; all[0] += x; all[1] += y;
    }
    area = Math.abs(area) / 2;
    sum[o + 2] += area;
    if (area > 330) sum[o + 3] += area;
  }
  for (let j = 0; j < PER; j++) for (let i = 0; i < PER; i++) {
    const o = (j * PER + i) * 4, gx = tx * PER + i, gz = tz * PER + j;
    const x = sum[o] || all[0], y = sum[o + 1] || all[1], turn = Math.atan2(y, x) / (2 * Math.PI);
    const t = (((gz % N) + N) % N * N + ((gx % N) + N) % N) * 4, avenue = wide[j * PER + i] > 60, plaza = stone[j * PER + i] > HALF, hanok = block[j * PER + i] > HALF;
    data[t] = Math.round((turn + 1) % 1 * 255);
    // Avenues, landmark plazas, and offices with a broad foot, stand on stone. Houses stand on concrete, or on blocks in about a third of the places.
    const pick = Math.abs(Math.imul(gx * 73856093 ^ gz * 19349663, 0x9e3779b1) >>> 16) % 100;
    data[t + 1] = avenue ? 0 : hanok ? 2 : plaza || sum[o + 3] >= .55 * sum[o + 2] ? 0 : pick < 64 ? 1 : 2;
    data[t + 2] = avenue || plaza || hanok ? 0 : Math.max(0, 1 - built[j * PER + i] / (.13 * LOT_CELL * LOT_CELL)) * 255;
    data[t + 3] = Math.min(1, sand[j * PER + i]) * 255;
    if (ROUGH.has(gx + ',' + gz)) { data[t + 1] = 3; data[t + 2] = 0; }
    const laid = known?.(gx, gz); // mapped ground of a campus: direction and material, never bare
    if (laid) { data[t] = laid[0]; data[t + 1] = laid[1]; data[t + 2] = 0; }
  }
  lotGrid.needsUpdate = true;
}
