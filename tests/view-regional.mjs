import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createViewCore } from '../public/journey/view-core.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';

// Radius boundaries are open. A verified summit and the listed entrance
// each participate in proximity checks, even when their circles are disjoint.
const pair = (x, z) => [x, z];
const saved = {};
const synthetic = createViewCore({
  views: [
    ['a', 'hill', -100, 0],
    ['b', 'peak', 100, 0],
    ['c', 'view', 2500, 500],
  ],
}, pair, saved, { a: [-1600, 0], b: [100, 0], c: [2500, 500] });
assert.equal(synthetic.near(0, 0).id, 'a');
assert.equal(synthetic.near(-600, 0), null);
assert.equal(synthetic.near(-599.99, 0).id, 'a');
assert.equal(synthetic.near(-1600, 500), null);
assert.equal(synthetic.near(-1600, 499.99).id, 'a');
assert.equal(synthetic.near(100, -600), null);
assert.equal(synthetic.near(100, -599.99).id, 'b');
assert.equal(synthetic.near(2800, 900), null);
assert.equal(synthetic.near(2800, 899.99).id, 'c');
assert.equal(synthetic.next(0, 0).id, 'a');
saved.view.a = 1;
assert.equal(synthetic.next(0, 0).id, 'b');
assert.equal(synthetic.near(0, 0).id, 'a');
assert.deepEqual(synthetic.progress(), { got: 1, n: 3 });

// Reuse the shipped offline terrain, not a synthetic cone. A player who
// finished the earlier catalogue can reach the new summit and resume there.
const data = path => readFileSync(new URL('../public/' + path, import.meta.url));
const o = JSON.parse(data('chunks/manifest.json')).origin;
const project = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const bytes = data('data/dem-patches.bin');
const patches = decodeDemPatches(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const height = (x, z) => patchHeight(patches, x, z)?.[0];
const name = '목포 유달산';
const previous = VIEW_DATA.views.filter(([id]) => id !== name);
const slot = { view: Object.fromEntries(previous.map(([id]) => [id, 42])) };
const core = createViewCore(VIEW_DATA, project, slot, VIEW_TOP);
const summit = core.next(0, 0);
assert.equal(summit.id, name);
assert.equal(core.progress().got, previous.length);
const player = { x: summit.tx, z: summit.tz, walk: true, camYaw: 0 };
assert.equal(core.step(player, height).at, summit);
player.camYaw = 2.5;
assert.ok(core.step(player, height).turned > 0);
assert.equal(core.step(player, () => undefined).turned, 0);
assert.equal(core.step(player, height).turned, 0);
player.camYaw = 5;
assert.ok(core.step(player, height).turned > 0);
player.camYaw = 7.5;
const event = core.step(player, height, 123);
assert.equal(event.stamped.id, name);
assert.equal(event.complete, true);
assert.equal(slot.view[name], 123);
const restored = createViewCore(VIEW_DATA, project, JSON.parse(JSON.stringify(slot)), VIEW_TOP);
assert.equal(restored.next(0, 0), null);
assert.equal(restored.step(player, height).at, null);
for (const [id] of previous) assert.equal(restored.saved[id], 42);
console.log('[PASS] View proximity, offline Yudalsan stamp, terrain loss, save and reload');
