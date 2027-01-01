// A building on the Seoul border is drawn once: no nationwide record (public/korea/m_*.bin) has its centre inside the outline of a building
// that a Seoul chunk already holds. Fix with scripts/drop-border-doubles.py. Run: node tests/border-doubles.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeSlotRecords } from '../scripts/patch-korea-buildings-overture.mjs';

const chunks = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).chunks, near = [-1, 0, 1], packs = new Map();
const inside = (x, z, p) => { let hit = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit; return hit; };
const outside = (tx, tz) => {
  const gx = tx >> 5, gz = tz >> 5, key = gx + '_' + gz, file = `public/korea/m_${key}.bin`;
  if (!packs.has(key)) packs.set(key, fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null);
  const u = packs.get(key); if (!u) return [];
  const slot = (tz - gz * 32) * 32 + tx - gx * 32, a = u.readUInt32LE(4 + slot * 4), b = u.readUInt32LE(8 + slot * 4);
  return b > a + 2 ? decodeSlotRecords(u, a, b, tx, tz).recs : [];
};
let looked = 0; const doubles = [];
for (const k in chunks) {
  const [cx, cz] = k.split(',').map(Number), edge = near.flatMap(a => near.map(b => [cx + a, cz + b])).filter(q => !chunks[q + '']);
  if (!edge.length) continue;
  const u = fs.readFileSync('public/chunks/' + chunks[k].file), own = decodeChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)).buildings;
  for (const [tx, tz] of edge) for (const r of outside(tx, tz)) { looked++; if (own.some(b => inside(r.cx, r.cz, b.pts))) doubles.push([k, Math.round(r.cx), Math.round(r.cz)] + ''); }
}
assert.ok(looked > 1000, looked + ' nationwide buildings beside Seoul');
assert.deepEqual(doubles, [], 'drawn twice');
console.log(`PASS border-doubles ${looked} pairs of building and neighbour chunk, none drawn twice`);
