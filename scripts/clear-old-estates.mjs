#!/usr/bin/env node
// Take away the houses that made way for new estates and towers.
//
// The survey behind the city is older than many estates. Between and under
// their towers it still draws the cleared alley houses.
// scripts/lib/seoul-new-estates.json lists
//   hide: low houses inside a named estate of the open map whose towers were
//         mostly absent, and houses or slivers of a wall that overlap an absent tower
//   add:  the outline, height and kind of the absent towers
// A low shop or hall that really stands in such an estate goes too, because
// the old data cannot tell it from a cleared house.
// The stairs, gates, bins and hydrants baked onto those houses, or standing
// where a tower goes, leave with them.
//
//   node scripts/clear-old-estates.mjs [--check]
//   node scripts/add-seoul-gap-buildings.mjs --towers=scripts/lib/seoul-new-estates.json
// Running it again changes nothing.
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const { hide, add } = JSON.parse(readFileSync(path.join(ROOT, 'scripts/lib/seoul-new-estates.json')));
const manTxt = readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const chunks = new Map(), targets = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  if (meta.kr) continue;
  const buf = readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(Uint8Array.from(buf).buffer) });
}
let rows = 0;
for (const [ck, list] of Object.entries(hide)) {
  const old = chunks.get(ck).dec.buildings.map((b, bi) => {
    let cx = 0, cz = 0, a = 0; const P = b.pts, n = P.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      cx += P[i * 2] / n; cz += P[i * 2 + 1] / n;
      a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1];
    }
    return { ck, bi, h: b.h, P, cx, cz, a: Math.abs(a / 2) };
  });
  for (const [x, z, area] of list) {
    rows++;
    const t = old.find(o => !o.taken && Math.hypot(o.cx - x, o.cz - z) < .2 && Math.abs(o.a - area) < 1.5 + area * .01);
    if (!t || isHiddenFootprint(t.P)) continue;
    t.taken = true;
    targets.push(t);
  }
}
console.log(`[clear-old-estates] ${targets.length} of ${rows} listed houses still stand`);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (!targets.length) process.exit(0);

// Fittings: on a cleared house or within 1.2 m of its walls, unless a house that stays is nearer than 0.9 m
const G = 20, gone = new Map(), towers = new Map(), stays = new Map(), taken = new Set(targets.map(t => t.ck + '#' + t.bi));
const put = (grid, P) => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  for (let i = Math.floor((x0 - 2) / G); i <= (x1 + 2) / G; i++) for (let j = Math.floor((z0 - 2) / G); j <= (z1 + 2) / G; j++) {
    const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(P);
  }
};
// Distance to the outline, 0 inside
const reach = (grid, x, z) => {
  let best = Infinity;
  for (const P of grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || []) {
    let odd = false;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      const ax = P[j], az = P[j + 1], dx = P[i] - ax, dz = P[i + 1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
      if ((P[i + 1] > z) !== (az > z) && x < ax + dx * (z - az) / dz) odd = !odd;
    }
    if (odd) return 0;
  }
  return best;
};
for (const t of targets) put(gone, t.P);
for (const list of Object.values(add)) for (const [, , , P] of list) { put(gone, P); put(towers, P); }
for (const c of chunks.values()) c.dec.buildings.forEach((b, i) => { if (!taken.has(c.ck + '#' + i) && !isHiddenFootprint(b.pts)) put(stays, b.pts); });
const free = (x, z) => reach(gone, x, z) > 1.2 || reach(gone, x, z) > 0 && reach(stays, x, z) < .9;
const kept = r => free(r[1], r[3]);
let fittings = 0;
const tiles = readdirSync(DIR).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f));
for (const f of ['bake.json', ...tiles]) {
  const file = path.join(DIR, f);
  if (!existsSync(file)) continue;
  const rows = JSON.parse(readFileSync(file, 'utf8')), rest = rows.filter(kept);
  if (rest.length === rows.length) continue;
  if (f === 'bake.json') fittings = rows.length - rest.length;
  if (rest.length) writeFileSync(file, JSON.stringify(rest));
  else unlinkSync(file);
}
const index = path.join(DIR, 'bake-tiles.json');
writeFileSync(index, JSON.stringify(JSON.parse(readFileSync(index, 'utf8')).filter(k => existsSync(path.join(DIR, `bake_${k}.json`)))));
// Neighbourhood props placed by hand rules: [lat, lon, ...] in lists by kind. The largest reach 1.9 m from their middle.
const COMMUNITY = path.join(ROOT, 'public/data/seoul-community-props.json'), O = manifest.origin;
const text = readFileSync(COMMUNITY, 'utf8'), sites = JSON.parse(text);
let props = 0;
for (const site of sites) for (const [kind, list] of Object.entries(site)) {
  if (!Array.isArray(list) || !Array.isArray(list[0])) continue;
  const rest = list.filter(([lat, lon]) => {
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
    return free(x, z) && reach(towers, x, z) > 1.95;
  });
  props += list.length - rest.length;
  site[kind] = rest;
}
if (props) writeFileSync(COMMUNITY, JSON.stringify(sites) + (text.endsWith('\n') ? '\n' : ''));
console.log(`[clear-old-estates] ${props} neighbourhood props left`);
console.log(`[clear-old-estates] ${fittings} fittings left with the houses`);

hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'clear-old-estates' });
