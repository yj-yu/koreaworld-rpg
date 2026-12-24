import { DataTexture, LinearFilter, RepeatWrapping } from 'three';

// How the open ground between the pavement and the buildings is laid: which way its courses run and what it is made of.
// One texel is 125 m of ground, a quarter of a chunk. The texture repeats every 4 km, far beyond the chunks with footprints.
// r: direction of the walls around it, 0 to 90 degrees. g: 0 stone, 1 poured concrete, 2 small blocks. The material is an estimate.
// b: how bare the ground is, 255 without buildings or avenues. Read between the texels, so a yard has no straight edge.
export const LOT_CELL = 125;
const N = 32, PER = 4;
export const lotGrid = new DataTexture(new Uint8Array(N * N * 4), N, N);
lotGrid.magFilter = lotGrid.minFilter = LinearFilter;
lotGrid.wrapS = lotGrid.wrapT = RepeatWrapping;
lotGrid.needsUpdate = true;

// Walls repeat every quarter turn, so four times the angle is averaged, each wall by its length.
export function layLots(tx, tz, list = [], roads = [], known) {
  const wide = new Float64Array(PER * PER), at = v => Math.min(PER - 1, Math.max(0, Math.floor(v / LOT_CELL)));
  for (const r of roads) if (r.c <= 2) for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 25);
    for (let q = 0; q < n; q++) {
      const k = (q + .5) / n, x = ax + (bx - ax) * k - tx * 500, z = az + (bz - az) * k - tz * 500;
      if (x >= 0 && z >= 0 && x < 500 && z < 500) wide[at(z) * PER + at(x)] += l / n;
    }
  }
  const sum = new Float64Array(PER * PER * 4), data = lotGrid.image.data;
  const all = [0, 0];
  for (const b of list) {
    const P = b.pts;
    if (!(P?.length >= 8) || b.in || b._landmark) continue;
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
    const t = (((gz % N) + N) % N * N + ((gx % N) + N) % N) * 4, avenue = wide[j * PER + i] > 60;
    data[t] = Math.round((turn + 1) % 1 * 255);
    // Avenues, and offices with a broad foot, stand on stone. Houses stand on concrete, or on blocks in about a third of the places.
    const pick = Math.abs(Math.imul(gx * 73856093 ^ gz * 19349663, 0x9e3779b1) >>> 16) % 100;
    data[t + 1] = avenue || sum[o + 3] >= .55 * sum[o + 2] ? 0 : pick < 64 ? 1 : 2;
    data[t + 2] = avenue ? 0 : Math.max(0, 1 - sum[o + 2] / (.13 * LOT_CELL * LOT_CELL)) * 255;
    const laid = known?.(gx, gz); // mapped ground of a campus: direction and material, never bare
    if (laid) { data[t] = laid[0]; data[t + 1] = laid[1]; data[t + 2] = 0; }
  }
  lotGrid.needsUpdate = true;
}
