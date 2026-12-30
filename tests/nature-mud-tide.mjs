import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setGameDay } from '../public/lib/game-day.js';
import { createFlatWalk } from '../public/nature/flat-walk.js';
import { createMudLife, HOLES_SEEN, MOST, HOLES, SEEN } from '../public/nature/mud-life.js';
import { CELL, around, awake, burrow } from '../public/nature/mud-life-plan.js';
import { groundOf } from '../public/nature/flat-ground.js';
import { FLATS, flatAt } from '../public/nature/tidal-flats.js';
import { toXZ } from '../scripts/bake-salt-pans.mjs';

const scene = new THREE.Scene();
const pos = { x: 0, z: 0 };
globalThis.__game = { st: { mode: 'walk', pos }, coverAt: () => 3 };
Date.now = () => Date.UTC(2026, 6, 15);
let frame;
globalThis.requestAnimationFrame = fn => { frame = fn; return 1; };
globalThis.cancelAnimationFrame = () => { frame = null; };
const tide = { range: 4, share: .3 };
let texture, samples = 0;
const sea = { stats: { tide, maps: 1 }, flat() { samples++; return texture; } };
const walk = createFlatWalk(sea, { dispose() {} });
const life = createMudLife({ THREE, H: () => 0 }, scene, sea, walk.at);

// Full rescan as a reference for the thresholds. Use controlled patches of
// upper mud with the regional widths and mud fractions from the game.
function check(day, night) {
  const { x, z } = pos;
  life.tick(x, z, true, null, night);
  const expected = [];
  let holes = 0;
  for (const [i, j, d] of around(x, z, HOLES_SEEN)) {
    const a = (i + .5) * CELL, b = (j + .5) * CELL;
    const foot = walk.at(a, b);
    if (!foot || foot.dry < .02) continue;
    const hole = burrow(i, j, groundOf(texture, a, b), texture[0]);
    if (!hole) continue;
    if (expected.length < MOST && d <= SEEN && hole.luck <= awake(hole.kind, day, night)) {
      expected.push(i + ',' + j);
    }
    if (++holes >= HOLES) break;
  }
  assert.equal(life.stats.holes, holes);
  assert.deepEqual([...life.alive.keys()].sort(), expected.sort());
  const before = samples;
  life.tick(x, z, true, null, night);
  assert.equal(samples, before, 'unchanged conditions need no second scan');
}

let checked = 0;
for (const [, lat, lon] of FLATS) {
  const { width, mud } = flatAt(lat, lon, tide.range);
  if (mud < .5) continue;
  [pos.x, pos.z] = toXZ(lat, lon);
  texture = [20 / width, mud, .3, 1];
  tide.share = .3;
  check(195, 0);
  check(195, 1);
  tide.share = 1;
  check(195, 1);
  tide.share = .3;
  check(195, 0);
  checked++;
}
assert.ok(checked >= 20);
setGameDay('2026-12-26', true);
check(359, 0);
setGameDay(null, true);
check(195, 0);
assert.ok(life.alive.size);
frame(performance.now());
texture = [0, .1, 0, 1];
sea.stats.maps++;
check(195, 0);
assert.equal(scene.children.length, 0);
assert.equal(frame, null);
life.dispose();
walk.dispose();
console.log('[OK] stationary mudflat tides, night, game date and map replacement', checked);
