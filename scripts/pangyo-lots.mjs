#!/usr/bin/env node
// Ordinary buildings and lots round Pangyo Station and in Pangyo Techno Valley: data/pangyo-lots.json ->
//   public/korea/m_0_1.bin            heights, uses and roofs that were wrong, and towers that stood in one block with their podium
//   public/data/building-colors.json  wall colour, cladding, window pattern and storeys of buildings seen in photographs (estimates)
//   public/props/pangyo-lots-data.js  outlines where block-yards.js paints no parking stalls: these lots park underground
//   node scripts/pangyo-lots.mjs [--check]
// Every step may run again. A record is found by its place and must still hold the old or the new value.
import fs from 'node:fs';
import { inflateRawSync, deflateRawSync } from 'node:zlib';
import { SKRB_MAGIC, CHUNK, toLL, fitPolygon, encodeH8, encodePolyRecord, decodeSlotRecords } from './patch-korea-buildings-overture.mjs';

const at = path => new URL('../' + path, import.meta.url), read = path => fs.readFileSync(at(path)), CHECK = process.argv.includes('--check');
const { buildings, records, added, noStalls } = JSON.parse(read('data/pangyo-lots.json'));
const TILE = 'public/korea/m_0_1.bin', COLORS = 'public/data/building-colors.json', YARDS = 'public/props/pangyo-lots-data.js';
let behind = 0;
const put = (path, now, next) => { if (now?.equals(next)) return; behind++; if (!CHECK) fs.writeFileSync(at(path), next); console.log((CHECK ? 'behind: ' : 'wrote ') + path); };

// 1. The building tile, one array of records per 500 m chunk
const packed = read(TILE), raw = inflateRawSync(packed), slots = [];
if (raw.readUInt32LE(0) !== SKRB_MAGIC) throw new Error('Not a building tile: ' + TILE);
for (let i = 0; i < 1024; i++) {
  const from = raw.readUInt32LE(4 + i * 4), to = raw.readUInt32LE(8 + i * 4), tx = i & 31, tz = 32 + (i >> 5);
  slots.push(to > from + 2 ? { tx, tz, raw: raw.subarray(from, to), ...decodeSlotRecords(raw, from, to, tx, tz) } : { tx, tz, raw: raw.subarray(from, to) });
}
const near = (x, z) => {
  const tx = Math.floor(x / CHUNK), tz = Math.floor(z / CHUNK);
  return slots.filter(s => s.recs && Math.abs(s.tx - tx) < 2 && Math.abs(s.tz - tz) < 2).flatMap(s => s.recs.map(rec => ({ slot: s, rec, d: Math.hypot(rec.cx - x, rec.cz - z) }))).sort((a, b) => a.d - b.d);
};
const find = ([x, z], what) => { const hit = near(x, z)[0]; if (!hit || hit.d > 1.5) throw new Error(`${what}: no building at ${x}, ${z} any more`); return hit; };
const FIELD = {
  h: [r => r.h8, encodeH8, (b, v) => { b[2] = v; }],
  k: [r => r.hdr >> 4 & 7, v => v, (b, v) => b.writeUInt16LE(b.readUInt16LE(0) & ~0x70 | v << 4, 0)],
  roof: [r => r.hdr >> 8 & 15, v => v, (b, v) => b.writeUInt16LE(b.readUInt16LE(0) & ~0xf00 | v << 8, 0)],
};
let changed = false;
for (const fix of records) {
  const { slot, rec } = find(fix.at, fix.why);
  for (const [key, [get, code, set]] of Object.entries(FIELD)) {
    if (fix[key] === undefined || get(rec) === code(fix[key])) continue;
    if (get(rec) !== code(fix.was[key])) throw new Error(`${fix.at}: ${key} is ${get(rec)}, neither the old nor the new value`);
    rec.bytes = Buffer.from(rec.bytes); set(rec.bytes, code(fix[key])); slot.dirty = changed = true;
    [rec.hdr, rec.h8] = [rec.bytes.readUInt16LE(0), rec.bytes[2]];
  }
}
const area2 = p => p.reduce((s, v, i) => s + (i % 2 ? 0 : v * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1]), 0);
for (const b of added) {
  let pts = fitPolygon(b.pts);
  if (area2(pts) < 0) pts = pts.flatMap((_, i) => i % 2 ? [] : [pts[pts.length - 2 - i], pts[pts.length - 1 - i]]);
  const mid = [0, 1].map(k => pts.reduce((s, v, i) => s + (i % 2 === k ? v : 0), 0) * 2 / pts.length), hit = near(...mid)[0];
  if (hit.d < 1.5 && hit.rec.h8 === encodeH8(b.h)) continue;
  // At the end of the list: signs and shop data name the other buildings by their number
  const slot = slots.find(s => s.tx === Math.floor(mid[0] / CHUNK) && s.tz === Math.floor(mid[1] / CHUNK));
  const bytes = encodePolyRecord(b.k << 4 | b.roof << 8, encodeH8(b.h), pts, slot.tx, slot.tz);
  slot.recs.push({ bytes, hdr: bytes.readUInt16LE(0), h8: bytes[2], pts, cx: mid[0], cz: mid[1] }); slot.dirty = changed = true;
}
if (changed) {
  const parts = slots.map(s => {
    if (!s.dirty) return s.raw;
    const head = Buffer.alloc(2), body = [head, ...s.recs.map(r => r.bytes), s.tail]; head.writeUInt16LE(s.recs.length, 0);
    const size = body.reduce((n, b) => n + b.length, 0);
    return Buffer.concat(size & 1 ? [...body, Buffer.alloc(1)] : body);
  });
  const head = Buffer.alloc(4104); let end = 4104;
  head.writeUInt32LE(SKRB_MAGIC, 0);
  parts.forEach((p, i) => { head.writeUInt32LE(end, 4 + i * 4); end += p.length; });
  head.writeUInt32LE(end, 4100);
  put(TILE, packed, deflateRawSync(Buffer.concat([head, ...parts]), { level: 9 }));
}

// 2. Walls: one line per building behind those of add-real-walls.mjs
const rows = buildings.map(w => {
  const { rec } = find(w.at, w.n), [lat, lon] = toLL(rec.cx, rec.cz), next = near(rec.cx, rec.cz)[1].d;
  const row = { n: w.n, lat: +lat.toFixed(6), lon: +lon.toFixed(6), r: +Math.max(1, Math.min(6, next * .45)).toFixed(1), wall: w.wall, roof: w.roof, accent: w.accent, style: w.style };
  if (w.style !== 'glass') row.windows = w.windows;
  const storey = (rec.h8 <= 180 ? rec.h8 / 2 : 90 + (rec.h8 - 180) * 5) / w.floors;
  if (storey > 2.7 && storey < 5.6) row.floors = w.floors;
  return { ...row, detail: [], area: 'pangyo-lots' };
});
const colors = read(COLORS), lines = colors.toString().split('\n').filter(l => !l.endsWith('"area":"pangyo-lots"},'));
lines.splice(lines.findLastIndex(l => l.endsWith('"area":"real-walls"},')) + 1, 0, ...rows.map(r => '    ' + JSON.stringify(r) + ','));
JSON.parse(lines.join('\n'));
put(COLORS, colors, Buffer.from(lines.join('\n')));

// 3. Lots without stalls
put(YARDS, fs.existsSync(at(YARDS)) ? read(YARDS) : null, Buffer.from(`// Written by scripts/pangyo-lots.mjs. World outlines [x, z, x, z, ...] of land where public/props/block-yards.js paints no parking stalls.
// ${noStalls.map(z => z.n + ' (way ' + z.osm + ')').join(', ')}: land use outlines of OpenStreetMap (OpenStreetMap contributors, ODbL). That the offices park underground is an estimate for the district as a whole.
export const NO_STALLS = ${JSON.stringify(noStalls.map(z => z.pts.map(Math.round)))};
`));

console.log(`${records.length} records, ${added.length} towers, ${rows.length} walls, ${noStalls.length} areas without stalls`);
if (CHECK && behind) { console.error('Run node scripts/pangyo-lots.mjs'); process.exit(1); }
