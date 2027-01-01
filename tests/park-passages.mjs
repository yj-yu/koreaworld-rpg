#!/usr/bin/env node
// 나들목 of the Hangang parks added from the map (scripts/add-park-passages.mjs): every one has a floor, two ends on the ground, a cover under the
// expressway, room to walk upright, and a footpath onward from both ends
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { hanGround } from '../scripts/lib/han-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), { hypot, min } = Math;
for (const s of ['add-park-passages', 'hide-passage-buildings']) execFileSync(process.execPath, [path.join(ROOT, `scripts/${s}.mjs`), '--check'], { stdio: 'inherit' });
const b = fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin')), items = []; let o = 8;
for (let k = b.readUInt32LE(4); k--;) { const n = b.readUInt16LE(o + 2), P = []; for (let i = 0; i < n; i++) { const q = o + 4 + i * 10; P.push([b.readInt32LE(q) / 10, b.readInt32LE(q + 4) / 10, b.readInt16LE(q + 8) / 10]); } items.push({ t: b[o], P }); o += 4 + 10 * n; }
for (let k = b.readUInt16LE(o), p = o + 2; k--;) { const l = b[p + 2]; items[b.readUInt16LE(p)].nm = b.toString('utf8', p + 3, p + 3 + l); p += 3 + l; }
const { ground, wet } = hanGround(ROOT), { passages } = read('data/hangang/park-passages.json'), links = read('data/roads/park-passage-links.json').ways.map(([, x, z]) => [x / 10, z / 10]);
assert.equal(passages.length, 22);
for (const { name } of passages) {
  const at = items.findIndex(i => i.nm === name); assert.ok(at >= 0 && items[at].t === 8, `${name} is there`); assert.equal(items.filter(i => i.nm === name).length, 1, `${name} once`);
  const { P } = items[at], roof = items[at + 1], ends = [P[0], P.at(-1)]; let L = 0; for (let i = 1; i < P.length; i++) L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  assert.equal(roof.t, 9, `${name} is covered`); assert.ok(L > 15 && L < 135, `${name} ${L} m`);
  for (const [x, z, y] of ends) { assert.ok(Math.abs(ground(x, z) - y) < .3, `${name} meets the ground: ${y} and ${ground(x, z)}`); assert.ok(!wet(x, z), `${name} ends on land`); }
  for (const [x, z, y] of roof.P) assert.ok(ground(x, z) - y > 3.1, `${name} is high enough where the cover starts`);
  assert.ok(min(...P.map(p => p[2])) > 3.7, `${name} stays above the river`);
  assert.ok(ends.some(([x, z]) => links.some(([u, v]) => hypot(u - x, v - z) < 2)), `${name} goes on as a path`);
}
console.log(`ok ${passages.length} park passages`);
