// Points of the Seoul terrain grid (manifest.grid, 10 m) within 8 m of a ground track in public/rail: 1, others 0.
import fs from 'node:fs';
import path from 'node:path';

export function trackPoints(pub, { x0, z0, nx, nz, cell }) {
  const dir = path.join(pub, 'rail');
  const near = (lo, hi, base, n) => [Math.max(0, Math.ceil((lo - base) / cell)), Math.min(n - 1, Math.floor((hi - base) / cell))];
  const track = new Uint8Array(nx * nz);
  for (const f of fs.readdirSync(dir).filter(f => /^s_-?\d+_-?\d+\.json$/.test(f))) {
    for (const pieces of Object.values(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).t || {})) for (const [, a] of pieces) {
      let x = 0, z = 0, s = 0, px, pz, ps;
      for (let i = 0; i + 2 < a.length; i += 3) {
        x += a[i]; z += a[i + 1]; s += a[i + 2];
        if (i && !(s & 3) && !(ps & 3)) {
          const ax = px / 10, az = pz / 10, dx = x / 10 - ax, dz = z / 10 - az, l = dx * dx + dz * dz || 1;
          const [i0, i1] = near(Math.min(ax, ax + dx) - 8, Math.max(ax, ax + dx) + 8, x0, nx), [j0, j1] = near(Math.min(az, az + dz) - 8, Math.max(az, az + dz) + 8, z0, nz);
          for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
            const qx = x0 + k * cell - ax, qz = z0 + j * cell - az, t = Math.max(0, Math.min(1, (qx * dx + qz * dz) / l));
            if (Math.hypot(qx - t * dx, qz - t * dz) <= 8) track[j * nx + k] = 1;
          }
        }
        px = x; pz = z; ps = s;
      }
    }
  }
  return track;
}
