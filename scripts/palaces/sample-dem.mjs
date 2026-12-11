// 궁궐 에셋 준비용 DEM 표본기: stdin JSON [[x, z], ...] (게임 월드 m) → stdout JSON [h, ...]
// 런타임과 같은 1 km 타일(public/chunks/height_{tx}_{tz}.bin, fixWater=1)과 삼각 보간을 쓴다.
// 서울 밖(타일 없음)은 전국 스트리머(korea-stream getH16, sampleH16)와 같은 Terrarium z14 타일을 이중선형 보간한다 (캐시 TERRARIUM_CACHE, 기본 /tmp/terrarium).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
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
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const TU = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/', TC = process.env.TERRARIUM_CACHE || '/tmp/terrarium', ZM = 14;
const h16C = new Map();
const h16 = (mx, my) => {
  const k = mx + '_' + my;
  if (!h16C.has(k)) {
    const f = path.join(TC, `${ZM}_${k}.png`);
    if (!fs.existsSync(f)) { fs.mkdirSync(TC, { recursive: true }); try { execFileSync('curl', ['-sfL', '-o', f, `${TU}${ZM}/${mx}/${my}.png`]); } catch { h16C.set(k, null); return null; } }
    const png = PNG.sync.read(fs.readFileSync(f)), d = png.data, a = new Int16Array(65536);
    for (let i = 0, p = 0; i < 65536; i++, p += 4) a[i] = Math.max(-500, Math.min(32700, Math.round((d[p] * 256 + d[p + 1] + d[p + 2] / 256 - 32768) * 10)));
    h16C.set(k, a);
  }
  return h16C.get(k);
};
const krHeightAt = (x, z) => {
  const la = O.lat - z / O.kz, lo = O.lon + x / O.kx, n = 1 << ZM, r = la * Math.PI / 180;
  const fx = (lo + 180) / 360 * n, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n, mx = Math.floor(fx), my = Math.floor(fy), t = h16(mx, my);
  if (!t) return null;
  const px = Math.min(255, Math.max(0, (fx - mx) * 256 - .5)), py = Math.min(255, Math.max(0, (fy - my) * 256 - .5));
  const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(255, x0 + 1), y1 = Math.min(255, y0 + 1), u = px - x0, v = py - y0, g = (i, j) => t[j * 256 + i] * .1;
  return (g(x0, y0) * (1 - u) + g(x1, y0) * u) * (1 - v) + (g(x0, y1) * (1 - u) + g(x1, y1) * u) * v;
};
const pts = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(pts.map(([x, z]) => { const h = heightAt(x, z) ?? krHeightAt(x, z); return h == null ? null : Math.round(h * 100) / 100; })));
