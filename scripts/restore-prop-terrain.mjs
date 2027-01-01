#!/usr/bin/env node
// [BLDG-A] V49 one-time repair: put back the ground under placed Seoul props that scripts/grade-road-terrain.mjs lowered in acdcb61b6 and
//   4f567ecd7 (75 community props past their slope limits, tests/promote-local-assets.mjs; 1 stream prop, tests/r18-streams.mjs). For every
//   vertex of scripts/lib/prop-terrain-protect.mjs (now kept by the grading), the height is copied from the tiles of --from (the commit
//   before the first grading, e53a12ebd) into every tile copy (halo) that holds it, and into the overview vertex at the same point when the overview held
//   the tile's current value (as the grading writes it). Never raises a vertex above --from, only restores lowered ones; skips Han levee
//   and ramp vertices (raise-han-levee --protect-out). Needs git history (git show --from:path).
// Usage: node scripts/restore-prop-terrain.mjs --from=e53a12ebd [--check] [--out=<file>]
//   --out writes the restored vertices as JSON world [x, z, ...] (scripts/repair-prop-terrain.mjs regrades around them).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check');
const FROM = process.argv.find(a => a.startsWith('--from='))?.slice(7), OUT = process.argv.find(a => a.startsWith('--out='))?.slice(6);
if (!FROM) { console.error('usage: node scripts/restore-prop-terrain.mjs --from=<rev> [--check]'); process.exit(2); }
const old = f => { try { return execFileSync('git', ['show', `${FROM}:public/chunks/${f}`], { cwd: ROOT, maxBuffer: 1 << 26 }); } catch { return null; } };
const lev = new Set();
{
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-protect.json');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --protect-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8')); for (let i = 0; i < P.length; i += 2) lev.add(Math.round(P[i]) + ',' + Math.round(P[i + 1]));
}
const V = propTerrainVertices(ROOT), want = new Map();
for (let i = 0; i < V.length; i += 2) if (!lev.has(V[i] + ',' + V[i + 1])) want.set(V[i] + ',' + V[i + 1], [V[i], V[i + 1]]);
let restored = 0, tilesW = 0, ovW = 0, diff = 0;
const done = new Set();
const vals = new Map();
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const b = fs.readFileSync(path.join(DIR, f)), tx = b.readInt16LE(6), tz = b.readInt16LE(8), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  const x0 = tx * 1000 - halo * cell, z0 = tz * 1000 - halo * cell, hits = [];
  for (const [x, z] of want.values()) { const i = (x - x0) / cell, j = (z - z0) / cell; if (i >= 0 && j >= 0 && i < n && j < n) hits.push([x, z, 16 + (j * n + i) * 2]); }
  if (!hits.length) continue;
  const o = old(f); if (!o || o.length !== b.length) continue;
  let w = false;
  for (const [x, z, at] of hits) {
    const h0 = o.readInt16LE(at), h = b.readInt16LE(at);
    vals.set(x + ',' + z, [h, Math.max(h, h0)]);
    if (h0 > h) { diff++; done.add(x + ',' + z); if (!CHECK) { b.writeInt16LE(h0, at); w = true; restored++; } }
  }
  if (w) { fs.writeFileSync(path.join(DIR, f), b); tilesW++; }
}
const ovPath = path.join(DIR, 'terrain_overview.bin'), ov = fs.readFileSync(ovPath), ocell = ov.readUInt16LE(6), ox0 = ov.readFloatLE(8), oz0 = ov.readFloatLE(12), onx = ov.readUInt16LE(16), onz = ov.readUInt16LE(18);
for (const [k, [h, hNew]] of vals) {
  if (hNew === h) continue;
  const [x, z] = k.split(',').map(Number), fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
  if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
  const at = 20 + (fj * onx + fi) * 2;
  if (ov.readInt16LE(at) === h) { if (!CHECK) ov.writeInt16LE(hNew, at); ovW++; }
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify([...done].flatMap(k => k.split(',').map(Number))));
if (CHECK) { console.log(`[restore-prop-terrain] --check: ${want.size} prop vertices, ${diff} below ${FROM}`); process.exit(diff ? 1 : 0); }
if (ovW) fs.writeFileSync(ovPath, ov);
console.log(`[restore-prop-terrain] ${want.size} prop vertices (levee skipped ${V.length / 2 - want.size}); restored ${restored} tile values in ${tilesW} tiles, ${ovW} overview vertices from ${FROM}`);
