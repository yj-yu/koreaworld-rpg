// 궁궐 에셋 준비용 DEM 표본기: stdin JSON [[x, z], ...] (게임 월드 m) → stdout JSON [h, ...]
// 런타임과 같은 1 km 타일(public/chunks/height_{tx}_{tz}.bin, fixWater=1)과 삼각 보간을 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile } from '../../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cache = new Map();
const tile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!cache.has(k)) {
    const f = path.join(ROOT, 'public/chunks', `height_${tx}_${tz}.bin`);
    const b = fs.existsSync(f) ? fs.readFileSync(f) : null;
    cache.set(k, b ? decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1) : null);
  }
  return cache.get(k);
};
const heightAt = (x, z) => {
  const t = tile(Math.floor(x / 1000), Math.floor(z / 1000));
  if (!t) return null;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
  const i = Math.min(Math.floor(fx), t.n - 2), j = Math.min(Math.floor(fz), t.n - 2), u = fx - i, v = fz - j, n = t.n, H = t.heights;
  const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
};
const pts = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(pts.map(([x, z]) => { const h = heightAt(x, z); return h == null ? null : Math.round(h * 100) / 100; })));
