#!/usr/bin/env node
// [BLDG-B] more car-free pedestrian shopping streets (public/traffic-ext/car-free-more.json): streets of public/props/ped-streets-data.js
// (OSM ODbL lines by name, scripts/bake-ped-streets.mjs) that the national road tiles carry as car roads and OSM does not tag as
// pedestrian or living streets, so they are not in car-free.json. Gwangju Chungjang-ro (gpu-a shots-1215-g cr0 to cr4: it does not read
// as a narrow pedestrian shopping street; all 245 pieces on class 3 tile roads, 141 of them away from car-free.json lines, so cars drove
// it). Which streets count as car-free is an estimate.
// Rows [kind 0, x0, z0, x1, z1, ...] (car-free.json's format, 0.1 m): the pieces of a street chained in order (k) where one piece's end
// meets the next one's start within JOIN m. Read by public/traffic-ext/car-free.js (no through traffic), public/npc/npc.js and
// public/props/shop-fronts.js (with npc/regional-crowd.js pedLines: walkers down the street, shop-front spill)
// Usage: node scripts/bake-car-free-more.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { PED_STREETS_INCHEON } from '../public/props/ped-streets-incheon-data.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/traffic-ext/car-free-more.json'), CHECK = process.argv.includes('--check');
// [id, street number in ped-streets-data.js (ped-streets.js IDS order)]
export const STREETS = [['chungjang', 2]];
// [BLDG-B] and the streets after it (keys streetsMore and wMore; streets and w stay Chungjang-ro's): Daejeon Eunhaeng-dong (lead request
// 2026-12-13), whose pedestrian ways are mostly in car-free.json already; only its pieces more than AWAY m from car-free.json's lines go
// here (the lane at the street's east end, 36.3304,127.4317 to 36.3309,127.4320, a class 4 tile road cars drove), so no line is doubled
export const STREETS_MORE = [['eunhaeng', 3]];
// wSites: lanes of single sites, paved but no shopping street (no crowd of its own). Only car-free.js reads them.
export const SITES = [['incheon', 6]];
export const AWAY = 4;
const JOIN = 1.5, r1 = v => Math.round(v * 10) / 10;
const CF = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/car-free.json'), 'utf8')).w, CS = [];
for (const r of CF) for (let i = 3; i < r.length; i += 2) CS.push([r[i - 2], r[i - 1], r[i], r[i + 1]]);
const segD = (x, z, [ax, az, bx, bz]) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
const chain = (list, keep) => {
const rows = [];
for (const [, si] of list) {
  const P = [...PED_STREETS.p, ...PED_STREETS_INCHEON.p].filter(q => q[6] === si).sort((a, b) => a[7] - b[7]);
  let cur = null, end = null;
  const flush = () => { if (cur && cur.length >= 5) rows.push(cur); cur = null; };
  for (const [x, z, yaw, len] of P) {
    if (!keep(x, z)) { flush(); continue; }
    const ux = Math.sin(yaw), uz = Math.cos(yaw), a = [x - ux * len / 2, z - uz * len / 2], b = [x + ux * len / 2, z + uz * len / 2];
    if (!cur || Math.hypot(a[0] - end[0], a[1] - end[1]) > JOIN) { flush(); cur = [0, r1(a[0]), r1(a[1])]; }
    cur.push(r1(b[0]), r1(b[1])); end = b;
  }
  flush();
}
return rows;
};
const rows = chain(STREETS, () => true), rowsMore = chain(STREETS_MORE, (x, z) => !CS.some(c => segD(x, z, c) <= AWAY));
const out = JSON.stringify({ src: 'public/props/ped-streets-data.js (OpenStreetMap contributors, ODbL)', note: 'estimated car-free pedestrian shopping streets', streets: STREETS.map(s => s[0]), w: rows, streetsMore: STREETS_MORE.map(s => s[0]), wMore: rowsMore, wSites: chain(SITES, () => true) }) + '\n';
if (CHECK) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(ok ? `[car-free-more] check ok (${rows.length} rows)` : '[car-free-more] check: public/traffic-ext/car-free-more.json is stale'); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log(`[car-free-more] ${rows.length} + ${rowsMore.length} rows -> ${path.relative(ROOT, OUT)} (${out.length} B)`);
