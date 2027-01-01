// Ordinary buildings round Pangyo Station: the baked files follow data/pangyo-lots.json and hold what it says.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import { decodeSlotRecords, encodeH8 } from '../scripts/patch-korea-buildings-overture.mjs';
import { NO_STALLS } from '../public/props/pangyo-lots-data.js';

execFileSync('node', ['scripts/pangyo-lots.mjs', '--check'], { stdio: 'inherit' });
const D = JSON.parse(fs.readFileSync('data/pangyo-lots.json')), raw = inflateRawSync(fs.readFileSync('public/korea/m_0_1.bin'));
const near = ([x, z]) => {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), i = (tz - 32) * 32 + tx;
  return decodeSlotRecords(raw, raw.readUInt32LE(4 + i * 4), raw.readUInt32LE(8 + i * 4), tx, tz).recs.sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z))[0];
};
for (const f of D.records) {
  const r = near(f.at);
  if (f.h) assert.equal(r.h8, encodeH8(f.h), `height at ${f.at}`);
  if (f.k) assert.equal(r.hdr >> 4 & 7, f.k, `use at ${f.at}`);
  if (f.roof) assert.equal(r.hdr >> 8 & 15, f.roof, `roof at ${f.at}`);
}
for (const t of D.added) {
  const mid = [0, 1].map(k => t.pts.reduce((s, v, i) => s + (i % 2 === k ? v : 0), 0) * 2 / t.pts.length), r = near(mid);
  assert.ok(Math.hypot(r.cx - mid[0], r.cz - mid[1]) < 1.5 && r.h8 === encodeH8(t.h), `tower ${t.n}`);
}
const rows = JSON.parse(fs.readFileSync('public/data/building-colors.json')).buildings.filter(r => r.area === 'pangyo-lots');
assert.equal(rows.length, D.buildings.length);
for (const r of rows) {
  assert.match(r.wall + r.roof + r.accent, /^(#[0-9a-f]{6}){3}$/, r.n);
  assert.ok(r.style === 'glass' ? !r.windows : ['bays', 'punched', 'ribbon', 'balcony', 'grid', 'panel', 'piers'].includes(r.windows), `${r.n}: ${r.style} ${r.windows}`);
}
assert.equal(NO_STALLS.length, D.noStalls.length);
assert.ok(NO_STALLS.every(p => p.length >= 6 && p.length % 2 === 0));
console.log('pangyo-lots ok');
