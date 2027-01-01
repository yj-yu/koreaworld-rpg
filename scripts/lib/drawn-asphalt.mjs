// What the street really looks like at a point: the road mesh of the near tiles, with its rounded corners and side street mouths.
// A road's centre line and width alone miss both, so a metro exit could stand half on the asphalt of a junction.
import fs from 'node:fs';
import { roadWorker, manifest, terrainY } from './seoul-road-worker.mjs';
import { hdChunk } from '../../public/traffic-ext/hd-roads.js';

const CELL = 4, root = new URL('../../public/', import.meta.url);
// Plain asphalt has detail 0, painted carriageways 10 and more. Pavement is 1, kerbs -1, footpaths and paved pads lie between.
export const isAsphalt = detail => detail === 0 || detail >= 10;

export async function drawnAsphalt() {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, ...rest) => {
    const file = new URL(url, root);
    if (file.protocol !== 'file:') return real(url, ...rest);
    return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response(null, { status: 404 });
  };
  const build = await roadWorker({ observePavement() {} }), cells = new Map(), built = new Set();
  // Builds the tiles within r metres of a point. Await it before asking for points there.
  async function load(x, z, r) {
    for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++)
      for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) {
        const key = tx + ',' + tz, chunk = manifest.chunks[key];
        if (built.has(key)) continue;
        built.add(key);
        if (!chunk) continue;
        const { pos: p, idx, detail } = (await build(tx, tz, true, await hdChunk(chunk))).road;
        for (let i = 0; i < idx.length; i += 3) {
          const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
          const t = [p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], detail[idx[i]]];
          const x1 = Math.floor(Math.max(t[0], t[3], t[6]) / CELL), z1 = Math.floor(Math.max(t[2], t[5], t[8]) / CELL);
          for (let u = Math.floor(Math.min(t[0], t[3], t[6]) / CELL); u <= x1; u++)
            for (let v = Math.floor(Math.min(t[2], t[5], t[8]) / CELL); v <= z1; v++) {
              const k = u + ',' + v;
              (cells.get(k) || cells.set(k, []).get(k)).push(t);
            }
        }
      }
  }
  // The surface seen from above: [height, detail of the street mesh or null on open ground].
  function at(x, z) {
    const ground = terrainY(x, z) ?? -Infinity;
    let y = -Infinity, detail = null;
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz, d] of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
      const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (!det) continue;
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const h = ay + u * (by - ay) + v * (cy - ay);
      if (h >= y) { y = h; detail = d; }
    }
    // The ground gives way under a street, so only a road well below it (an underpass) is out of sight.
    return y < ground - .5 ? [ground, null] : [y, detail];
  }
  // Share of a metro canopy's base (3.8 x 5.9 m) and of the step in front of its stairs (model -z) that lies on asphalt.
  function share(x, z, yaw, scale = 1) {
    const s = Math.sin(yaw * Math.PI / 180) * scale, c = Math.cos(yaw * Math.PI / 180) * scale;
    let hit = 0, n = 0;
    const probe = (across, along) => { n++; if (isAsphalt(at(x + s * along + c * across, z + c * along - s * across)[1])) hit++; };
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 6; j++) probe((j / 3 - 1) * 1.9, (i / 5 - 1) * 2.95);
    for (const along of [-3.5, -4.1]) for (const across of [-.8, 0, .8]) probe(across, along);
    return hit / n;
  }
  return { load, at, share };
}
