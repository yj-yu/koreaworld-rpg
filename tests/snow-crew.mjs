import assert from 'node:assert/strict';
import { Scene, Group } from 'three';
import '../public/people/snow-worker.js';
import { gesture } from '../public/people/gestures.js';
import { createCrew } from '../src/snow-crew.js';

const hands = {};
gesture('push_snow').run({
  arg: { y: 1.03, z: .42, turn: 0 }, spine() {}, head() {},
  hand(side, grip) { hands[side] = grip.point; }
});
assert.deepEqual(hands, { L: [.215, 1.03, .42], R: [-.215, 1.03, .42] });

const scene = new Scene(), snowPaths = new Float32Array(24);
const p = { x: 0, y: 2, z: 0 }, weather = { mode: 'snow', lying: 1 };
let loaded = false, blocked = true;
let disposed = 0, grip;
async function worker() {
  const obj = new Group();
  return {
    obj,
    push(dt, y, z) { grip = [y, z]; return true; },
    dispose() { obj.removeFromParent(); disposed++; }
  };
}
const crew = createCrew(scene, {
  snowPaths,
  entrancesNear: () => scene.userData.mxSeoul?.(),
  blocksEntrance: (x, z, exits) => exits.some(e => Math.hypot(x - e.x, z - e.z) < 1),
  roadSegsAround: () => loaded ? [{ ax: -12, az: 0, bx: 12, bz: 0, w: 8 }] : [],
  collider: {
    sidewalkAt: (x, z) => z > 4 && z < 6 ? 2 + .04 * x : -Infinity,
    hits: ({ x }) => blocked && Math.abs(x) < .5
  }
}, worker);
crew.update(.1, p, weather);
assert.equal(scene.children.length, 0);
loaded = true;
crew.update(2, p, weather);
assert.equal(scene.children.length, 0, 'skip blocked pavement and absent opposite sidewalk');
blocked = false;
crew.update(2, p, weather);
assert.ok(!snowPaths.some(Boolean), 'no shovel or cleared snow before the citizen arrives');
await Promise.resolve();
crew.update(2, p, weather);
assert.ok(grip.every(Number.isFinite));
const mesh = scene.children[0], start = snowPaths[4];
assert.ok(mesh.count && mesh.count <= mesh.instanceMatrix.count);
assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
const banks = scene.getObjectByName('Shovelled snow');
const positions = () => Array.from({ length: banks.count }, (_, i) =>
  Array.from(banks.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15)));
const centre = snowPaths[1], first = positions();
assert.ok(first.some(q => q[2] < centre - .4) && first.some(q => q[2] > centre + .4));
assert.ok(first.some(q => Math.abs(q[2] - centre) < .3), 'loose snow spreads from the blade');
assert.ok(first.every(q => q[0] < snowPaths[0] + start + .2), 'no deposits ahead of the shovel');
crew.update(5, p, weather);
assert.ok(snowPaths[4] > start);
assert.ok(banks.count > first.length, 'the banks grow as the worker advances');
const anchors = first.slice(0, 2);
crew.update(13, p, weather);
assert.equal(snowPaths[2], -1, 'turn for the next pass');
assert.equal(snowPaths[5], 1, 'keep the previous pass through the turn');
assert.deepEqual(positions().slice(0, 2), anchors, 'the same bank stays put on the return trip');
assert.ok(banks.count <= banks.instanceMatrix.count);
weather.mode = 'clear';
crew.update(20, p, weather);
assert.equal(mesh.count, 0);
assert.ok(positions().every(q => Math.abs(q[2] - centre) > .4), 'after the last pass the centre is clear');
assert.ok(banks.count > 0 && banks.instanceMatrix.array.every(Number.isFinite));
assert.equal(snowPaths[4], 10, 'completed path remains after departure');
loaded = false;
crew.update(.1, { ...p, z: 500 }, weather);
assert.ok(!snowPaths.some(Boolean) && !scene.children.length);
loaded = true;
crew.update(2, p, weather);
assert.equal(scene.children.length, 2);
crew.update(.1, p, weather, { version: 1, lamps: [{ x: 2, z: 5 }] });
assert.equal(scene.children.length, 0, 'avoid a lamp installed after the road loaded');
await Promise.resolve();
assert.equal(disposed, 2, 'release the first citizen and the late arrival');
scene.userData.mxSeoul = () => [{ x: 3, z: 5 }];
crew.update(2, p, weather);
assert.equal(scene.children.length, 0, 'leave the subway stairs clear');
crew.dispose();
assert.ok(!snowPaths.some(Boolean) && !scene.children.length);
console.log('snow crew OK');
