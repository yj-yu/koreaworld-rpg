// Drawn carriageways (chunk roads) against NGII HD lane links (public/data/hd, KOGL Type 1).
// For each surveyed lane link the nearest parallel ground chunk road is found and the
// link's lateral place on it is measured. A link centre outside the drawn carriageway
// (|lateral| > w/2 - 0.5) counts as a mismatch. Per 500 m chunk prints the share of
// mismatched links and the median shift vector, so a constant shift (a datum or tile
// offset) shows apart from a single badly placed road.
// Usage: node scripts/audit-hd-offset.mjs [x:z ...] (default: city spots, 1 km around each)
import fs from 'node:fs';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from '../tests/helpers/real-chunks.mjs';

globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const manifest = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const NAMES = ['서울대입구', '광화문', '여의도', '잠실', '강남', '종로3가', '신촌', '사당'];
const args = process.argv.slice(2);
const spots = args.length ? args.map(a => a.split(':').map(Number)) : NAMES.map(n => { const p = manifest.places.find(q => q.name === n); return p && [p.x, p.z]; }).filter(Boolean);
const chunkOf = await createRealChunkReader();
const med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
let allN = 0, allOut = 0;
for (const [sx, sz] of spots) {
  const R = 1000, segs = [], cells = new Map(), C = 20;
  for (let tx = Math.floor((sx - R) / CHUNK_SIZE); tx <= Math.floor((sx + R) / CHUNK_SIZE); tx++)
    for (let tz = Math.floor((sz - R) / CHUNK_SIZE); tz <= Math.floor((sz + R) / CHUNK_SIZE); tz++) {
      const c = chunkOf(tx, tz);
      if (c) for (const r of c.roads) if (r.c <= 3 && !r.bridge) for (let i = 1; i < r.pts.length; i++) {
        const s = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], r.w * 0.5, r.c], k0 = segs.push(s) - 1, p = s[4] + 8;
        for (let gx = Math.floor((Math.min(s[0], s[2]) - p) / C); gx <= Math.floor((Math.max(s[0], s[2]) + p) / C); gx++)
          for (let gz = Math.floor((Math.min(s[1], s[3]) - p) / C); gz <= Math.floor((Math.max(s[1], s[3]) + p) / C); gz++) { const k = gx * 100003 + gz; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(k0); }
      }
    }
  const onRoad = (x, z) => { for (const k of cells.get(Math.floor(x / C) * 100003 + Math.floor(z / C)) || []) { const [ax, az, bx, bz, hw] = segs[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) <= hw - 0.5) return true; } return false; };
  const hd = await hdNear(sx, sz, R);
  const per = new Map();
  for (const [x, z, X, Z] of hd.links) {
    const L = Math.hypot(X - x, Z - z); if (L < 4) continue;
    const ux = (X - x) / L, uz = (Z - z) / L, cx = (x + X) / 2, cz = (z + Z) / 2;
    if (Math.abs(cx - sx) > R || Math.abs(cz - sz) > R) continue;
    // nearest parallel drawn road within 8 m beyond its half width
    let best = null, bd = 1e9;
    for (const k of cells.get(Math.floor(cx / C) * 100003 + Math.floor(cz / C)) || []) {
      const [ax, az, bx, bz, hw] = segs[k], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1) continue;
      if (Math.abs((dx * ux + dz * uz) / l) < 0.94) continue;
      const t = ((cx - ax) * dx + (cz - az) * dz) / (l * l); if (t < -0.05 || t > 1.05) continue;
      const lat = ((cz - az) * dx - (cx - ax) * dz) / l, d = Math.max(0, Math.abs(lat) - hw);
      if (d < bd) { bd = d; best = { lat, hw, nx: -dz / l, nz: dx / l }; }
    }
    if (!best || bd > 8) continue;
    const key = Math.floor(cx / CHUNK_SIZE) + ':' + Math.floor(cz / CHUNK_SIZE);
    if (!per.has(key)) per.set(key, { n: 0, out: 0, sx: [], sz: [] });
    const p = per.get(key); p.n++; allN++;
    if (onRoad(cx, cz)) continue;
    p.out++; allOut++;
    const sh = (Math.abs(best.lat) - (best.hw - 0.5)) * Math.sign(best.lat); // move the road this far toward the link
    p.sx.push(best.nx * sh); p.sz.push(best.nz * sh);
  }
  console.log(`spot ${sx}:${sz} links ${[...per.values()].reduce((a, p) => a + p.n, 0)}`);
  for (const [k, p] of [...per].sort()) if (p.n >= 20) console.log(' ', k, 'n', p.n, 'out%', (100 * p.out / p.n).toFixed(1), p.out ? `shift ${med(p.sx).toFixed(1)},${med(p.sz).toFixed(1)}` : '');
}
console.log('total links', allN, 'outside drawn carriageway', (100 * allOut / Math.max(1, allN)).toFixed(1) + '%');
