// The turf of the golf courses painted into the ground classes: up to date, off roads and buildings, and without trees where the game is played
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { shapes } from '../scripts/bake-grounds-golf.mjs';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { MOWN, paint } from '../scripts/paint-golf-ground.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';

const N = 1600;
const KR = new URL('../public/korea/', import.meta.url);

const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-golf-ground.mjs');
assert.equal(now.missing, 0);
assert(now.mown > 250000 && now.rough > 40000, JSON.stringify(now));

// class 36 is drawn as cover 32, where the game plants nothing; rough as cover 5 with few trees
const stream = fs.readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
assert(stream.includes('if (v >= 20) cover[q] = v - 4;') && MOWN - 4 === 32);
const trees = WORKER_TABLES.find(t => Array.isArray(t) && t[4]?.[1] === 2.8)[4];
assert(!trees[32] && trees[5] < .1);

// no point of the class lies on a road, rail or building, in any tile
const tiles = new Map();
let mown = 0;
for (const name of fs.readdirSync(KR).filter(n => /^sg_.*bin$/.test(n))) {
  const [gx, gz] = name.match(/-?\d+/g).map(Number);
  const bytes = zlib.inflateRawSync(fs.readFileSync(new URL(name, KR)));
  if (bytes.indexOf(MOWN, 8) < 0) continue;
  tiles.set(gx + ',' + gz, bytes);
  for (let o = bytes.indexOf(MOWN, 8); o >= 0; o = bytes.indexOf(MOWN, o + 1)) {
    const [x, z] = [gx * 16000 + (o - 8) % N * 10, gz * 16000 + Math.floor((o - 8) / N) * 10];
    assert(!onRoad(x, z) && !onBuilding(x, z) && !onRail(x, z), `painted over at ${x}, ${z}`);
    mown++;
  }
}
assert(mown >= now.mown); // the rest lies round pitches: scripts/paint-pitch-ground.mjs

// the points round every green, tee and bunker are free of trees, but for those the map had in use before
const at = (x, z) => {
  const [i, j] = [x, z].map(v => Math.round(v / 10));
  const [gx, gz] = [i, j].map(v => Math.floor(v / N));
  return tiles.get(gx + ',' + gz)?.[8 + (j - gz * N) * N + i - gx * N];
};
const { by } = shapes();
const middles = [...by.green, ...by.tee, ...by.bunker].map(s => s.middle);
const open = middles.filter(p => at(...p) === MOWN).length;
assert(open > middles.length * .99, `${open} of ${middles.length} lie in mown turf`);
console.log(`[PASS] golf ground: ${mown} points of mown turf in ${tiles.size} tiles, ${now.rough} of rough, ${open} of ${middles.length} greens, tees and bunkers in the open`);
