#!/usr/bin/env node
// Writes public/rides/everland/everland.bin: one line of JSON, then the shapes of all moving parts and the ways that they follow.
//   node scripts/regional-landmarks/everland/pack-rides.mjs
// Places in cm, normals and colours in bytes (alpha 0: a bulb that glows after dark). Ways: x y z in 5 mm (times `unit` of the way, if it has one), turning in 1/32767, then the times in 4 ms.
import fs from 'node:fs';
import path from 'node:path';
import { parts, feet } from './movers.mjs';
import { ways } from './ride-ways.mjs';
import { SITES } from './sites.mjs';

const pos = [], nor = [], col = [], idx = [], list = [], byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
for (const { name, at, b } of parts()) {
  const from = pos.length / 4, seen = new Map();
  b.buckets.forEach((k, bulb) => { for (const i of k.idx) {
    const v = [...[0, 1, 2].map(c => Math.round(k.pos[3 * i + c] * 100)), ...[0, 1, 2].map(c => Math.round(k.norm[3 * i + c] * 127)), ...[0, 1, 2].map(c => byte(k.color[3 * i + c])), bulb === 2 ? 0 : 255], key = v.join(); let j = seen.get(key);
    if (j == null) { j = pos.length / 4; seen.set(key, j); pos.push(v[0], v[1], v[2], 0); nor.push(v[3], v[4], v[5], 0); col.push(...v.slice(6)); } idx.push(j);
  } });
  list.push({ name, at, verts: [from, pos.length / 4] });
}
const W = ways(), n = pos.length / 4; if (n > 65535) throw new Error(n + ' corners'); if (pos.some(v => Math.abs(v) > 32767)) throw new Error('part too large');
const express = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.find(h => h.id === 'everland');
const sites = Object.fromEntries([...SITES.map(s => s.site()).map(s => [s.id, [s.lat, s.lon]]), ['everland', [express.lat, express.lon]]].filter(([id]) => list.some(p => p.at === id)));
const head = { n, i: idx.length, sites, feet: feet(), parts: list, ways: W.map(({ name, n, step, closed, back, unit, times }) => ({ name, n, m: times.length, step: +step.toFixed(4), closed: !!closed, ...(back && { back }), ...(unit && { unit }) })) };
let line = JSON.stringify(head); while ((Buffer.byteLength(line) + 1) % 8) line += ' ';
const chunks = [Buffer.from(line + '\n'), Buffer.from(Int16Array.from(pos).buffer), Buffer.from(Int8Array.from(nor).buffer), Buffer.from(Uint8Array.from(col).buffer), Buffer.from(Uint16Array.from(idx).buffer)];
for (const w of W) { const r = new Int16Array(w.n * 7); w.pts.forEach((p, i) => { p.forEach((v, k) => { const q = Math.round(v * 200 / (w.unit || 1)); if (Math.abs(q) > 32767) throw new Error(w.name + ' too far out'); r[7 * i + k] = q; }); w.q[i].forEach((v, k) => { r[7 * i + 3 + k] = Math.round(v * 32767); }); }); chunks.push(Buffer.from(r.buffer), Buffer.from(Uint16Array.from(w.times, t => Math.round(t * 250)).buffer)); }
const out = path.join(import.meta.dirname, '../../../public/rides/everland/everland.bin'); fs.writeFileSync(out, Buffer.concat(chunks));
console.log(`${list.length} parts, ${idx.length / 3} triangles, ${n} corners, ${(fs.statSync(out).size / 1024).toFixed(0)} KB; ` + W.map(w => { let top = 0; for (let i = 1; i < w.times.length; i++) if (w.times[i] - w.times[i - 1] > .01) top = Math.max(top, w.step / (w.times[i] - w.times[i - 1])); return `${w.name} ${w.times.at(-1).toFixed(0)} s, ${(top * 3.6).toFixed(0)} km/h`; }).join('; '));
