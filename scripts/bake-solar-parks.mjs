// Outlines of the solar parks of South Korea for public/nature/solar-parks.js -> public/data/solar/p_{gx}_{gz}.bin (16 km tiles) and the list public/data/nature/solar-parks.json
// In: data/energy/solar-parks.json (Global Renewables Watch 2024 Q2, MIT; outlines marked 1 from OpenStreetMap contributors, ODbL). scripts/fetch-renewables.py wrote it.
// A park lies in the tile of the middle of its box; the list tells for each tile how far its parks reach over the edge.
// Tile, little endian: u16 parks, then per park: u8 rings; per ring: u16 corners, i32 x, i32 z of the first in metres, then i16 dx, i16 dz from corner to corner
// Usage: node scripts/bake-solar-parks.mjs [--check]
import fs from 'node:fs';
import { TILE, read } from '../public/nature/solar-parks.js';
const OUT = 'public/data/solar/', LIST = 'public/data/nature/solar-parks.json', { floor, min, max, ceil } = Math;

export function write(parks) {
  const n = 2 + parks.reduce((s, p) => s + 1 + p.reduce((q, r) => q + 10 + (r.length / 2 - 1) * 4, 0), 0), b = Buffer.alloc(n); let o = b.writeUInt16LE(parks.length, 0);
  for (const p of parks) { o = b.writeUInt8(p.length, o); for (const r of p) { o = b.writeUInt16LE(r.length / 2, o); o = b.writeInt32LE(r[0], o); o = b.writeInt32LE(r[1], o); for (let i = 2; i < r.length; i++) o = b.writeInt16LE(r[i] - r[i - 2], o); } }
  return b;
}
export function box(r) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = min(a, r[i]); c = max(c, r[i]); b = min(b, r[i + 1]); d = max(d, r[i + 1]); } return [a, b, c, d]; }

if (import.meta.url === 'file://' + process.argv[1]) {
  const check = process.argv.includes('--check'), tiles = new Map(), src = JSON.parse(fs.readFileSync('data/energy/solar-parks.json', 'utf8'));
  for (const [, , ...rings] of src) { const [a, b, c, d] = box(rings[0]), k = `${floor((a + c) / 2 / TILE)}_${floor((b + d) / 2 / TILE)}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(rings); }
  const files = new Map(), rows = []; let bytes = 0;
  for (const [k, P] of [...tiles].sort(([a], [b]) => a < b ? -1 : 1)) {
    const [gx, gz] = k.split('_').map(Number), buf = write(P); let over = 0; for (const p of P) { const [a, b, c, d] = box(p[0]); over = max(over, gx * TILE - a, gz * TILE - b, c - (gx + 1) * TILE, d - (gz + 1) * TILE); }
    if (JSON.stringify(read(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).map(p => p.map(r => [...r]))) !== JSON.stringify(P)) throw Error(`tile ${k} does not read back`);
    files.set(`p_${k}.bin`, buf); bytes += buf.length; rows.push(gx, gz, ceil(over));
  }
  const list = Buffer.from(JSON.stringify({ source: 'Global Renewables Watch v1.0, 2024 Q2 (MIT; some outlines OpenStreetMap contributors, ODbL)', note: 'gx, gz, metres over the edge. scripts/bake-solar-parks.mjs', tiles: rows }) + '\n');
  if (check) { const have = fs.readdirSync(OUT); const bad = [...files].filter(([f, b]) => !have.includes(f) || !fs.readFileSync(OUT + f).equals(b)); if (bad.length || have.length !== files.size || !fs.readFileSync(LIST).equals(list)) { console.error('[STALE] node scripts/bake-solar-parks.mjs'); process.exit(1); } }
  else { fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); for (const [f, b] of files) fs.writeFileSync(OUT + f, b); fs.writeFileSync(LIST, list); }
  console.log(`${check ? '[OK] ' : ''}${src.length} solar parks in ${tiles.size} tiles, ${bytes} bytes, nearest to Seoul City Hall ${Math.round(min(...src.map(p => { const [a, b, c, d] = box(p[2]); return Math.hypot((a + c) / 2, (b + d) / 2); })))} m`);
}
