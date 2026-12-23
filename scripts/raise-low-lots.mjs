#!/usr/bin/env node
// Give lots their real height where a tower of ten to fifty floors was drawn as a shed.
//
// The survey behind the city left some lots without a floor count, so blocks of
// flats of fifteen floors stood 4 m tall. scripts/lib/seoul-lot-heights.json lists the lots
// whose outline agrees with a building of the open map (each covers at least
// 65% of the other) and whose height was less than 55% of the mapped one. Rows with floors
// taller than 5.5 m or lower than 2.4 m are left out as doubtful.
// Heights come from the map (floors x 3.3 m where it has no height), so
// they keep the estimate flag.
//
//   node scripts/raise-low-lots.mjs [--check]
// Afterwards: hlod-add-tall, recolor-hlod --new and the bakes that read chunk
// buildings. The far blocks of the old height are taken out here. Running it again changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

const at = f => new URL('../public/' + f, import.meta.url), read = f => readFileSync(at(f));
const sha = b => createHash('sha256').update(b).digest('hex');
const { lots } = JSON.parse(readFileSync(new URL('./lib/seoul-lot-heights.json', import.meta.url)));
const check = process.argv.includes('--check');
const manifest = JSON.parse(read('chunks/manifest.json'));
let table = read('data/arch-map/index.json').toString(), raised = 0, gone = 0;
const low = [];

for (const [ck, rows] of Object.entries(lots)) {
  const info = manifest.chunks[ck], path = 'chunks/' + info.file, raw = read(path);
  const { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(raw).buffer);
  const all = buildings.map(b => {
    let x = 0, z = 0, a = 0; const P = b.pts, n = P.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      x += P[i * 2]; z += P[i * 2 + 1];
      a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1];
    }
    return [x / n, z / n, Math.abs(a / 2)];
  });
  let changed = false;
  for (const [x, z, area, , h, kind] of rows) {
    // A lot that later work moved, hid or replaced by a model is left alone.
    const i = all.findIndex(q => Math.hypot(q[0] - x, q[1] - z) < .3 && Math.abs(q[2] - area) < 2 + area * .01);
    if (i < 0) { gone++; continue; }
    const b = buildings[i];
    if (b.h > h - .3) continue;
    low.push([all[i][0], all[i][1], b.h]);
    Object.assign(b, { h, k: kind, hEst: 1 });
    raised++; changed = true;
  }
  if (!changed || check) continue;
  const next = Buffer.from(encodeChunk(tx, tz, buildings, roads)), inst = `data/arch-inst/${tx}_${tz}.bin`;
  info.bytes = next.length;
  info.maxH = Math.round(Math.max(...buildings.map(b => b.h)));
  table = table.replace(sha(raw), sha(next));
  const bytes = read(inst); bytes.write(sha(next), 16, 'hex');
  writeFileSync(at(inst), bytes);
  writeFileSync(at(path), next);
}
if (raised && !check) {
  const file = manifest.hlod.file, blocks = decodeHLOD(Uint8Array.from(read(file)).buffer);
  const kept = blocks.filter(q => !low.some(([x, z, h]) => Math.hypot(q.cx - x, q.cz - z) < .6 && Math.abs(q.h - h) < .15));
  writeFileSync(at(file), Buffer.from(encodeHLOD(kept)));
  console.log(`[raise-low-lots] ${blocks.length - kept.length} far blocks of the old height removed`);
  writeFileSync(at('data/arch-map/index.json'), table);
  writeFileSync(at('chunks/manifest.json'), JSON.stringify(manifest));
}
console.log(`[raise-low-lots] raised ${raised}, already right ${Object.values(lots).flat().length - raised - gone}, no longer there ${gone}`);
if (check && raised) process.exit(1);
