// Landmark streaming empties the near group, then puts new meshes in the
// same group. A polling interval can miss the entire unload.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRoadQueries, ChunkCollider } from '../src/streamer.js';
import { createStreetClear } from '../public/props-ext/street-clear.js';

const saved = { setInterval, clearInterval, setTimeout, performance, __game: globalThis.__game };
const queue = [], scene = new THREE.Scene(), root = new THREE.Group(), group = new THREE.Group();
root.name = 'seoul-hero-landmarks'; group.name = 'lm-near-test-street';
scene.add(root);
const collider = new ChunkCollider();
const other = { x0: 0, x1: 1, z0: 0, z1: 1, top: 1, pts: [0, 0, 1, 0, 1, 1, 0, 1] };
collider.addExtra([other]);
const loaded = new Map();
const queries = createRoadQueries(loaded);
let tick, time = 0, calls = 0;
const streamer = { ...queries, collider, isChunkLoaded: (a, b) => loaded.has(a + ',' + b),
  roadSegsAround(...args) { calls++; return queries.roadSegsAround(...args); } };
const road = (z, w = 4) => ({ pts: [[-40, z], [550, z]], c: 1, w });
loaded.set('0,0', { lod: 'near', rs: [road(112)] });
function replace(x) {
  group.clear();
  const p = [], index = [];
  for (const z of [112, 115, 118]) {
    const i = p.length / 3;
    p.push(x - .1, 0, z - .1, x + .1, 0, z + .1, x, 3, z);
    index.push(i, i + 1, i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  group.add(new THREE.Mesh(g));
  if (!group.parent) root.add(group);
  return g.attributes.position;
}
function drain() {
  let n = 0;
  while (queue.length) {
    assert.ok(++n < 100, 'sliced task finished');
    queue.shift()();
  }
}
function check(p, x) {
  const posts = collider.extra.filter(c => c.sclear);
  assert.equal(posts.length, 2);
  assert.ok(posts.every(b => b.x0 < x && x < b.x1));
  assert.equal(p.getY(2), 0, 'shaft on the road was folded');
  assert.equal(p.getY(5), 3, 'shaft on the pavement stands');
  assert.ok(collider.hits({ x, z: 115 }, .05));
  assert.deepEqual(scene.userData.streetClear[group.name], { cut: 1, posts: 2 });
  assert.ok(collider.extra.includes(other));
}
try {
  globalThis.__game = { streamer, heightAt: () => 0 };
  globalThis.performance = { now: () => time += 5 };
  globalThis.setInterval = fn => { tick = fn; return 1; };
  globalThis.clearInterval = () => { tick = null; };
  globalThis.setTimeout = (fn, ms, ...args) => queue.push(() => fn(...args));
  const ctl = createStreetClear({ THREE }, scene);
  const first = replace(105);
  tick(); drain(); check(first, 105);
  assert.equal(calls, 2, 'one readiness probe, one candidate list');
  tick(); drain(); assert.equal(calls, 2, 'stable contents');

  group.removeFromParent(); group.clear(); tick();
  assert.deepEqual(collider.extra, [other]);
  const back = replace(120);
  tick(); drain(); check(back, 120);
  const fast = replace(145);
  tick(); drain(); check(fast, 145);
  assert.equal(collider.hits({ x: 120, z: 115 }, .05), false);

  // The old timer fires after the new job has already started.
  const stale = replace(165); tick();
  assert.equal(queue.length, 1);
  const latest = replace(207); tick(); drain();
  assert.equal(stale.getY(2), 3);
  check(latest, 207);

  // At x = 469 the 30 m query must end in tile zero, even when a
  // segment indexed by the next tile projects back over this point.
  loaded.set('1,0', { lod: 'near', rs: [road(115)] });
  const edge = replace(469);
  tick(); drain(); check(edge, 469);

  loaded.get('0,0').lod = 'mid';
  const cold = replace(90);
  tick(); drain();
  assert.deepEqual(collider.extra, [other]);
  assert.equal(cold.getY(2), 3);
  loaded.get('0,0').lod = 'near';
  tick(); drain(); check(cold, 90);

  // The first slice must not walk the full index of a large mesh.
  const large = replace(88);
  const index = new THREE.Uint16BufferAttribute(new Uint16Array(3 * 16384), 1);
  for (let i = 0; i < index.count; i++) index.array[i] = i % 9;
  group.children[0].geometry.setIndex(index);
  let reads = 0;
  const get = index.getX.bind(index);
  index.getX = i => { reads++; return get(i); };
  tick();
  assert.ok(reads > 0 && reads <= 3 * 2048);
  drain(); check(large, 88);
  assert.equal(reads, index.count);

  // plaza_kit.light_pole has a dark cover and a separate emissive
  // underside. Both are above the 4.5 m cutoff at Yeouinaru.
  const lamp = replace(118);
  for (const i of [2, 5]) lamp.setY(i, 5);
  const piece = (x, y, z, w, h, d) => {
    const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    group.add(new THREE.Mesh(geo));
    return geo.attributes.position;
  };
  const lens = piece(118, 4.96, 112, 1.3, .08, .2);
  const lid = piece(118, 5.08, 112, 1.4, .16, .24);
  group.children.unshift(group.children.pop()); // housing before the shaft
  const safe = piece(118, 5.08, 115, 1.4, .16, .24);
  const arch = piece(118, 5.08, 112, 8, .16, .24);
  const span = a => {
    let n = 0;
    for (let i = 0; i < a.count; i += 4)
      n += new THREE.Vector3().fromBufferAttribute(a, i).distanceTo(new THREE.Vector3().fromBufferAttribute(a, i + 3));
    return n;
  };
  tick(); drain();
  assert.equal(lamp.getY(2), 0);
  assert.equal(lamp.getY(5), 5);
  assert.equal(span(lid) + span(lens), 0, 'no floating housing or light');
  assert.ok(span(safe) > 0 && span(arch) > 0, 'keep the pavement lamp and overhead arch');

  // A lamp stands on the pavement at the edge of a crossing. The edge
  // of its overhanging lid falls over the other road, below 4.5 m
  // measured from the uphill side. It must stay attached.
  const slope = replace(118);
  slope.setY(5, 5);
  const cover = piece(118, 5.08, 115, 1.4, .16, .24);
  const solid = span(cover);
  globalThis.__game.heightAt = x => x > 118.5 ? 1 : 0;
  const savedRoads = streamer.roadSegsAround;
  streamer.roadSegsAround = (...args) => [...savedRoads(...args),
    { ax: 119.3, bx: 119.3, az: 100, bz: 130, w: 2 }];
  tick(); drain();
  assert.equal(span(cover), solid);
  streamer.roadSegsAround = savedRoads;
  globalThis.__game.heightAt = () => 0;

  // Losing the roads between slices must leave the whole model intact.
  const pending = replace(67);
  piece(67, 6, 112, 2, .1, .1);
  tick();
  for (let i = 0; i < 3; i++) queue.shift()();
  loaded.get('0,0').lod = 'mid';
  drain();
  assert.equal(pending.getY(2), 3);
  assert.deepEqual(collider.extra, [other]);
  loaded.get('0,0').lod = 'near';
  tick(); drain(); check(pending, 67);

  // gen_streets.py plastic. Each box face is disconnected. Rotate the set across a
  // shop wall so that an entire stool sticks out. No colour attribute is needed.
  group.clear();
  const table = (x, seats = 4, y = 0) => {
    const pos = [], ix = [];
    const box = (u, v, w, d, h, base = 0, lid = true) => {
      const g = new THREE.BoxGeometry(w, h, d).translate(u, base + h / 2, v), start = pos.length / 3;
      pos.push(...g.attributes.position.array);
      for (const i of g.index.array) {
        const up = g.attributes.normal.getY(i);
        if (!up || lid && up > 0) ix.push(start + i);
      }
    };
    box(0, 0, .75, .75, .04, .62);
    for (const u of [-.3, .3]) for (const v of [-.3, .3]) box(u, v, .05, .05, .62, 0, false);
    for (const [u, v] of [[-.7, 0], [.7, 0], [0, -.7], [0, .7]].slice(0, seats)) box(u, v, .32, .32, .42, u / 5);
    for (const base of [0, .3]) box(0, -.9, .5, .35, .3, base);
    box(.8, .7, .32, .32, .42); // loose stool by the set
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g);
    m.position.set(x, y, 135); m.rotation.y = .42; group.add(m);
    return g;
  };
  const wall = x => ({ x0: x - .4, x1: x + 2, z0: 133, z1: 137, top: 4,
    pts: [x - .4, 133, x + 2, 133, x + 2, 137, x - .4, 137] });
  collider.setChunk('0,0', [wall(155), wall(165), wall(170)]);
  const obstacle = wall(160);
  collider.addExtra([obstacle]); collider.propObstacles = [obstacle];
  const buried = table(155), open = table(160), incomplete = table(165, 3), roof = table(170, 4, 4);
  tick(); drain();
  assert.equal(buried.drawRange.count, 5 * 6, 'only the loose stool remains, no stool or crate through the wall');
  for (const g of [open, incomplete, roof]) assert.equal(g.drawRange.count, Infinity, 'keep outdoor, ambiguous and rooftop furniture');
  assert.ok(scene.userData.streetGoods.by.get(group).every(([x]) => x > 155), 'no obstacle from the stool outside the wall');
  collider.removeExtra([obstacle]); collider.propObstacles = null; collider.setChunk('0,0', null);

  const detached = replace(82); tick();
  root.removeFromParent(); drain(); tick();
  assert.deepEqual(collider.extra, [other]);
  assert.equal(detached.getY(2), 3);
  scene.add(root); tick(); drain(); check(detached, 82);
  replace(260); tick(); ctl.dispose(); drain();
  assert.equal(tick, null);
  assert.deepEqual(collider.extra, [other]);
} finally {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  }
}
console.log('[PASS] Street landmark return, replacement between slices, road bounds and disposal');
