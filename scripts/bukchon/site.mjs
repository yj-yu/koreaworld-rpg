// Ground, lanes and building outlines around Bukchon, read from the game's own files.
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-format.js';

export const ROOT = path.resolve(import.meta.dirname, '../..');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
export const toXZ = ([lat, lon]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
export const toLL = ([x, z]) => [O.lat - z / O.kz, O.lon + x / O.kx];
const raw = f => { const b = fs.readFileSync(path.join(ROOT, 'public/chunks', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
export const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };

const tiles = new Map();
/** Level ground for a place outside the survey tiles: set `y` and heightAt answers it. */
export const level = { y: null };
/** Ground height, the same triangles as the game. */
export function heightAt(x, z) {
  if (level.y != null) return level.y;
  const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(k)) tiles.set(k, decodeTerrainTile(raw(`height_${k}.bin`), 1));
  const t = tiles.get(k), fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, n = t.n, H = t.heights;
  const i = Math.min(Math.floor(fx), n - 2), j = Math.min(Math.floor(fz), n - 2), u = fx - i, v = fz - j;
  const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

export const chunks = new Map();
/** Chunk "tx,tz": { buildings: [{ key, h, pts }] } with its lanes added to the shared list. */
export function chunk(id) {
  if (!chunks.has(id)) {
    const d = decodeChunk(raw(`c_${id.replace(',', '_')}.bin`)), pair = p => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]);
    chunks.set(id, { buildings: d.buildings.map((b, i) => ({ key: `${id}/${i}`, h: b.h, pts: pair(b.pts) })), roads: d.roads.map(r => ({ w: r.w, pts: pair(r.pts) })) });
  }
  return chunks.get(id);
}
export const building = key => { const [id, i] = key.split('/'); const b = chunk(id).buildings[i]; if (!b) throw Error(`no building ${key}`); return b; };
/** Buildings and lanes of the chunks around a box. */
export function around(x0, z0, x1, z1) {
  const buildings = [], lanes = [];
  for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
    if (!fs.existsSync(path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`))) continue;
    const c = chunk(`${tx},${tz}`); buildings.push(...c.buildings);
    for (const r of c.roads) for (let i = 0; i + 1 < r.pts.length; i++) lanes.push({ a: r.pts[i], b: r.pts[i + 1], w: r.w });
  }
  return { buildings, lanes };
}
