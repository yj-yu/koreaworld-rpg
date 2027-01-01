#!/usr/bin/env node
// Construction vehicles were placed on every mapped building site (scripts/bake-site-vehicles.mjs). Where the third Pangyo district now has a
// finished model, a dump truck or crane would stand in a courtyard: take out those inside a lot of scripts/pangyo2/out/pangyo3-*.json.
// Changes tile p_1_2 of public/data/site-veh and site-big only. A new run of the bake brings them back, so run this after it.
// Usage: node scripts/patch-pangyo3-site-vehicles.mjs   (a second run changes nothing)
import fs from 'node:fs';

const OUT = new URL('pangyo2/out/', import.meta.url), DATA = new URL('../public/data/', import.meta.url), HEAD = 8, ROW = 6, STEP = 0.15, X0 = 6000, Z0 = 12000;
const lots = fs.readdirSync(OUT).filter(f => /^pangyo3-.*\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(new URL(f, OUT))).buildings.map(b => b.lot));
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
for (const dir of ['site-veh', 'site-big']) {
  const file = new URL(`${dir}/p_1_2.bin`, DATA), old = fs.readFileSync(file), n = old.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) {
    const row = old.subarray(HEAD + i * ROW, HEAD + (i + 1) * ROW), x = X0 + row.readUInt16LE(0) * STEP, z = Z0 + row.readUInt16LE(2) * STEP;
    if (!lots.some(P => inside(x, z, P))) keep.push(row);
  }
  if (keep.length < n) { const head = Buffer.from(old.subarray(0, HEAD)); head.writeUInt32LE(keep.length, 4); fs.writeFileSync(file, Buffer.concat([head, ...keep])); }
  console.log(`${dir}: ${n - keep.length} of ${n} vehicles taken out`);
}
