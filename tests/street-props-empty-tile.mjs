// A layer may answer nothing for a tile it cannot lay out yet (the forest floor does while the terrain of the tile is
// still on its way). The layer must keep running, and lay the tile out when the terrain arrives.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStreetProps } from '../src/street-props.js';

const ready = new Set(['0,0']);
const streamer = {
  root: { children: [] }, mats: {}, committedCount: 0,
  hasTerrainAt: (x, z) => ready.has(`${Math.floor(x / 500)},${Math.floor(z / 500)}`),
  roadWaysAround: () => [],
};
const asked = [];
let rebuilt = 0;
const layer = createStreetProps({
  scene: new THREE.Scene(), streamer, coll: { byChunk: new Map() }, isLowSpec: () => false, heightAt: () => 0,
  geometry: new THREE.BoxGeometry(), maxCount: 16, radius: [600, 600], move: 18, target: 'land',
  compute: function* (ctx) {
    asked.push(`${ctx.tx},${ctx.tz}`);
    if (!ctx.ter((ctx.tx + .5) * 500, (ctx.tz + .5) * 500)) return null;
    return [{ x: ctx.tx * 500 + 250, y: 0, z: ctx.tz * 500 + 250, yaw: 0 }];
  },
  onRebuild: () => { rebuilt++; },
});
const frame = () => new Promise(r => setTimeout(r, 5)); // the shared frame budget is handed back after a turn
const run = async () => { for (let i = 0; i < 80; i++) { layer.update(1, { x: 250, y: 0, z: 250 }); await frame(); if (!layer.busy) break; } };
await run();
assert.ok(!layer.busy, 'the layer came to rest');
assert.ok(asked.includes('1,0') && asked.includes('0,0'), 'tiles with and without terrain were asked: ' + asked);
assert.deepEqual(layer.items.map(i => `${i.x},${i.z}`), ['250,250'], 'only the tile with terrain has an item');
assert.ok(rebuilt > 0);

// The terrain of the next tile arrives: that tile is laid out again, without being asked twice in between.
const before = asked.filter(k => k === '1,0').length;
assert.equal(before, 1, 'a tile without terrain is not asked every frame');
ready.add('1,0'); streamer.committedCount++;
await run();
assert.ok(layer.items.some(i => i.x === 750 && i.z === 250), 'the tile appears once its terrain is there');
console.log('[PASS] street props: a tile with no answer yet');
