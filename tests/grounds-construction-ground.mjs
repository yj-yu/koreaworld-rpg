// The bare earth of the building sites painted into the ground classes: up to date, off roads and buildings, and drawn as soil without trees
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { SOIL, WHOLE, paint, points } from '../scripts/paint-construction-ground.mjs';

const square = (x, z, h) => [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
const small = points([square(0, 0, 100)], new Set());
assert.equal(small.get('0,0'), SOIL, 'a building site is bare');
const wide = Math.sqrt(WHOLE * 1e4) / 2 + 20;
assert.deepEqual([...points([square(0, 0, wide)], new Set(['3,4', '900,900'])).keys()], ['3,4'], 'a district only where work goes on');

const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-construction-ground.mjs');
const soil = now.counts[SOIL];
assert(soil > 500000, JSON.stringify(now));
assert(soil > .7 * (soil + now['something else'] + now.taken), 'most of the worked ground is bare');

// class 9 is drawn as land cover 12, bare soil, where the game plants nothing
const stream = fs.readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
const cover = stream.match(/SG_COV\s*=\s*\[([^\]]+)\]/)[1].split(',').map(Number);
assert.equal(cover[SOIL], 12);
const trees = WORKER_TABLES.find(t => Array.isArray(t) && t[4]?.[1] === 2.8)[4];
assert(!trees[12], 'no trees on bare soil');
console.log(`[PASS] construction ground: ${JSON.stringify(now)}`);
