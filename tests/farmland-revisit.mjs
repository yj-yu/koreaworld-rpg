// Repeat the same mainland journey with a warm and a late district file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { toXZ } from '../scripts/bake-farm-regions.mjs';
import { readFarmDistricts } from '../public/nature/farm-districts.js';
import { CELL, changedDistrict, farmOf, regionAt } from '../public/nature/farmland-plan.js';
import { createFarmland, SEEN } from '../public/nature/farmland.js';

const json = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const farms = json('nature/farmland'), pans = json('nature/salt-pans');
const bytes = inflateSync(readFileSync('public/data/nature/farm-districts.bin'));
const index = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const district = readFarmDistricts(index, farms, CELL);
const turn = () => new Promise(resolve => setImmediate(resolve));
const sites = [];
for (const [, x, z] of json('country/towns').towns) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  const cx = (i + .5) * CELL, cz = (j + .5) * CELL;
  if (Math.hypot(cx, cz) < 20000 || cz > 420000 || !changedDistrict(farms, district, cx, cz)) continue;
  const old = regionAt(farms, cx, cz), fresh = regionAt(farms, cx, cz, district);
  if (old && fresh && farmOf(i, j, old, 0) !== farmOf(i, j, fresh, 0))
    sites.push({ x: cx, z: cz, key: i + ',' + j });
}
assert(sites.length > 10);
const frames = new Map();
let next = 0;
globalThis.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const foreign = { id: 'unrelated' };
const collider = { extra: [foreign] };
globalThis.__game = { streamer: { collider, roadWaysAround: () => [] } };
function draw() {
  for (let i = 0; frames.size; i++) {
    assert(i < 2000);
    const [id, fn] = frames.entries().next().value;
    frames.delete(id);
    fn();
  }
}
async function visit({ x, z }, warm) {
  const scene = new THREE.Scene(), gate = Promise.withResolvers();
  let reads = 0;
  const layer = createFarmland({
    THREE, xz: toXZ, H: () => 4, cover: () => 11, free: () => true,
    json: async file => file.endsWith('salt-pans.json') ? pans : farms,
    unzip: () => { reads++; return gate.promise; },
  }, scene);
  const tick = (px = x, pz = z, ready = true) => layer.tick(px, pz, () => ready);
  const { blocks } = scene.userData.farms;
  tick();
  if (warm) gate.resolve(index);
  await turn();
  tick();
  draw();
  assert(blocks.size > 60, 'first layout does not wait on the optional file');
  return { layer, scene, blocks, tick, gate, reads: () => reads };
}

// Exercise both sides of a county edge in one visible window.
const edge = sites.find(({ x, z }) => !changedDistrict(farms, district, x + CELL * 4, z));
assert(edge);
const { x, z, key } = edge;
const late = await visit(edge, false);
const before = new Map(late.blocks);
const solid = collider.extra.slice();
late.gate.resolve(index);
await turn();
late.tick();
draw();
assert.equal(late.blocks.get(key), before.get(key), 'preserve the occupied plot');
assert.deepEqual(collider.extra, solid);
let stable = 0, replaced = 0;
for (const [id, old] of before) {
  const [i, j] = id.split(',').map(Number);
  const cx = (i + .5) * CELL, cz = (j + .5) * CELL;
  if (!changedDistrict(farms, district, cx, cz)) {
    assert.equal(late.blocks.get(id), old);
    stable++;
  } else if (Math.hypot(cx - x, cz - z) > 2 * CELL) {
    assert.notEqual(late.blocks.get(id), old);
    replaced++;
  }
}
assert(stable && replaced);
late.tick(x + 3 * CELL);
draw();
assert.notEqual(late.blocks.get(key), before.get(key));
const snapshot = new Map(late.blocks);
late.tick(x + 4 * CELL);
assert(frames.size);
late.tick(x + 4 * SEEN, z, false);
assert.equal(frames.size, 0);
assert.equal(late.blocks.size, 0);
assert.deepEqual(collider.extra, [foreign]);
assert.equal(late.scene.children.length, 0);
late.tick();
late.tick(0, 0);
assert.equal(frames.size, 0);
assert.equal(late.reads(), 1);
late.layer.dispose();
assert(!late.scene.userData.farms);

const warm = await visit({ x: x + 3 * CELL, z }, true);
assert.deepEqual(snapshot, warm.blocks, 'plans match after leaving the protected area');
warm.layer.dispose();
assert.deepEqual(collider.extra, [foreign]);
console.log({ changedTownSamples: sites.length, stable, replaced });

// Advance the game calendar without unloading the region. The same
// shader bindings must survive the switch to the live date and back.
const { setGameDay, gameDay } = await import('../public/lib/game-day.js');
const { today } = await import('../public/nature/farmland.js');
setGameDay('2092-01-01', true);
const changing = await visit(edge, true);
const field = changing.scene.userData.farms;
assert.equal(field.day, 0);
const shader = { uniforms:{}, vertexShader:'', fragmentShader:'' };
changing.layer.meshes[0].material.onBeforeCompile(shader);
const u = shader.uniforms, ripeness = u.uFrmRipe.value;
assert.equal(u.uFrmLeaf.value, 0);
assert.equal(u.uFrmHung.value, 1);
const occupied = changing.blocks.get(key);
changing.tick(x + 30);
const queued = [...frames.keys()][0];
assert.ok(queued);
setGameDay('2092-04-16', true);
changing.tick();
assert(!frames.has(queued));
draw();
assert.equal(field.day, 106);
assert.equal(u.uFrmBloom.value, 1);
assert.equal(u.uFrmHung.value, 0);
assert.equal(u.uFrmRipe.value, ripeness);
setGameDay('2092-07-01', true);
changing.tick();
draw();
assert.equal(field.day, 182);
assert.equal(u.uFrmLeaf.value, 1);
assert.equal(u.uFrmGreen.value, 1);
assert.equal(u.uFrmBloom.value, 0);
assert.equal(changing.blocks.get(key), occupied);
assert.ok(occupied.replan);
changing.tick(x + 3 * CELL);
draw();
assert.notEqual(changing.blocks.get(key), occupied);
globalThis.__game.online = { hour: 8 };
changing.tick();
draw();
assert.equal(field.day, today(Date.parse(gameDay())));
globalThis.__game.online = null;
changing.tick();
draw();
assert.equal(field.day, 182);
assert.equal(changing.reads(), 1);
changing.layer.dispose();
setGameDay(null, true);
assert.deepEqual(collider.extra, [foreign]);

// Near the player the solid rack stays until they leave. Its load and
// crew must still follow the season without a movement event.
const { createHanging } = await import('../public/nature/hanging.js');
const { createYardCrew } = await import('../public/nature/yard-crew.js');
const { layBlock } = await import('../public/nature/farmland-plan.js');
const yardScene = new THREE.Scene(), yardEnv = { THREE, H:() => 0 };
const pieces = layBlock(2, 3, 'racks', { fish:0 }, .5, 364).map(p => ({ ...p, y:5, rise:p.l*.03 }));
const row = pieces.find(p => p.h < 4.5 && p.count === 0);
const yard = yardScene.userData.farms = {
  day:364, near:new THREE.Vector3(),
  blocks:new Map([['2,3', { farm:'racks', i:2, j:3, pieces }]]),
};
globalThis.__game.hour = 9.5;
const hanging = createHanging(yardEnv, yardScene), crew = createYardCrew(yardEnv, yardScene);
function shift(day) {
  yard.day = day;
  hanging.tick(row.x, row.z);
  crew.tick(row.x, row.z);
  return [hanging.stats.things, crew.stats.people];
}
const winter = shift(364), summer = shift(200);
assert.ok(winter[0] > summer[0] && winter[1] > 0);
assert.equal(summer[1], 0);
assert.deepEqual(shift(364), winter);
hanging.dispose();
crew.dispose();
assert.equal(yardScene.children.length, 0);

// A stalled salt file must not block inland fields. Let each optional
// request fail while the base registry succeeds, then recover in place.
const { saltBlocks } = await import('../public/nature/salt-pans.js');
const panKeys = saltBlocks(pans);
const panKey = [...panKeys][0];
const [pi, pj] = panKey.split(',').map(Number);
const px = (pi + .5) * CELL, pz = (pj + .5) * CELL;
const offlineScene = new THREE.Scene();
const slow = Promise.withResolvers();
const fixedClock = Object.getOwnPropertyDescriptor(performance, 'now');
let clock = 1, panReads = 0, districtReads = 0, farmReads = 0;
Object.defineProperty(performance, 'now', {value:() => clock, configurable:true});
const recovered = createFarmland({
  THREE, xz:toXZ, H:() => 4, cover:() => 11, free:() => true,
  async json(file) {
    if (file.endsWith('salt-pans.json')) return ++panReads === 1 ? slow.promise : pans;
    farmReads++;
    return farms;
  },
  async unzip() {
    if (++districtReads === 1) throw Error('offline');
    return index;
  },
}, offlineScene);
const plots = offlineScene.userData.farms.blocks;
const poll = (x = px, z = pz) => recovered.tick(x, z, () => true);
poll();
await turn();
poll();
draw();
const prior = plots.get(panKey);
assert.ok(prior && prior.farm !== 'salt', 'do not wait for the pending salt file');
slow.reject(Error('offline'));
await turn();
for (let frame = 0; frame < 120; frame++) poll();
draw();
assert.deepEqual([farmReads, panReads, districtReads], [1,1,1]);
clock += 30000;
poll(0,0);
assert.deepEqual([panReads, districtReads], [1,1], 'no retries in Seoul');
poll();
draw();
const occupiedPan = plots.get(panKey);
await turn();
poll();
draw();
assert.deepEqual([farmReads, panReads, districtReads], [1,2,2]);
assert.ok(recovered.district);
assert.equal(plots.get(panKey), occupiedPan);
assert.ok(occupiedPan.replan);
poll(px + CELL * 3);
draw();
assert.equal(plots.get(panKey).farm, 'salt');
clock += 120000;
poll();
draw();
assert.deepEqual([farmReads, panReads, districtReads], [1,2,2]);
recovered.dispose();
// The shorter base-registry retry interval must not defeat either overlay's
// backoff during a full outage. A truncated response must remain retriable.
let base = 0, salts = 0, districts = 0, offline = true;
const sceneAfter = new THREE.Scene();
const outageVisit = new AbortController();
let pending = 0;
const broken = createFarmland({
  THREE, xz:toXZ, H:() => 4, cover:() => 11, free:() => true, signal:outageVisit.signal,
  async json(file) {
    if (file.endsWith('salt-pans.json')) {
      salts++;
      if (offline) throw Error('offline');
      return salts === 6 ? { at:pans.at.slice(0,-1) } : pans;
    }
    base++;
    if (offline) throw Error('offline');
    return farms;
  },
  async unzip(file, signal) {
    districts++;
    if (offline) throw Error('offline');
    if (districts === 6) return index.slice(0,20);
    pending++;
    return new Promise((resolve, reject) => {
      signal?.addEventListener('abort', () => { pending--; reject(Error('left')); }, { once:true });
    });
  },
}, sceneAfter);
async function step(x = px) {
  broken.tick(x, pz, () => true);
  await turn();
  draw();
}
for (let second = 0; second < 120; second++) {
  await step();
  clock += 1000;
}
assert.deepEqual([base, salts, districts], [18,5,5]);
offline = false;
clock += 120000;
await step();
assert.deepEqual([base, salts, districts], [19,6,6]);
assert.equal(broken.district, null);
clock += 120000;
await step();
await step(px + CELL * 3);
assert.deepEqual([base, salts, districts], [19,7,7]);
assert.equal(pending, 1);
assert.equal(sceneAfter.userData.farms.blocks.get(panKey).farm, 'salt');
outageVisit.abort();
broken.dispose();
await turn();
assert.equal(pending, 0);
assert.equal(broken.district, null);
assert.equal(sceneAfter.userData.farms, undefined);
if (fixedClock) Object.defineProperty(performance, 'now', fixedClock);
else delete performance.now;
assert.deepEqual(collider.extra, [foreign]);
console.log('Farm district and salt recovery', {sites:sites.length, salt:panKeys.size});
