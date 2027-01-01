// Side wings and stair towers of schools, churches and public offices are drawn as a part of them (scripts/bake-annexes.mjs, public/structs/annexes.js).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { joinAnnexes } from '../public/structs/annexes.js';
import { annexes, leans } from '../scripts/bake-annexes.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const root = new URL('../', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8')), table = json('data/annexes.json');
// The table follows the current chunks and shops, and the worker gets the same one.
console.log(execFileSync(process.execPath, ['scripts/bake-annexes.mjs', '--check'], { cwd: root, encoding: 'utf8' }).trim());
assert.deepEqual(json('public/data/worker-tables.json')[22], table);

const lot = (k, x0, z0, x1, z1) => ({ k, h: 12, pts: Float32Array.of(x0, z0, x1, z0, x1, z1, x0, z1) }), school = lot(4, 0, 0, 60, 15);
const tower = lot(2, 20, 15.1, 30, 21), alley = lot(2, 40, 16.5, 50, 22), corner = lot(2, 59.5, 15.1, 72, 30), larger = lot(2, 0, -80, 60, -.1);
assert.ok(leans(tower.pts, school.pts) && !leans(corner.pts, school.pts));
assert.deepEqual(annexes([tower, school, alley, corner, larger]), [1, -1, -1, -1, -1]);
assert.deepEqual(annexes([tower, school], new Set([0])), [-1, -1], 'a lot with a shop of its own stays one');
assert.deepEqual(annexes([tower, lot(2, 0, 0, 60, 15)]), [-1, -1], 'two houses side by side stay houses');

// The school in Seongsu that had a brick villa over parked cars in the middle of its front.
const { chunks } = json('public/chunks/manifest.json'), raw = readFileSync(new URL('public/chunks/' + chunks['12,5'].file, root));
const { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), before = buildings.map(b => b.k);
joinAnnexes(buildings, table['12,5']);
const wing = buildings[250], main = buildings[246], [x, z] = wing.mid;
assert.ok(before[250] === 2 && wing.k === 4 && wing.q === 246);
const mean = o => main.pts.reduce((a, v, i) => i % 2 === o ? a + v : a, 0) / main.pts.length * 2;
assert.ok(Math.abs(x - mean(0)) < 1e-6 && Math.abs(z - mean(1)) < 1e-6, 'colours are drawn from the centre of the school');
buildings.forEach((b, i) => assert.ok(b.q >= 0 ? [4, 5, 7].includes(b.k) && b.k === before[b.q] : b.k === before[i]));
joinAnnexes(buildings, undefined);
console.log('Annexes: ALL PASS');
