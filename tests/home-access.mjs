import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { familyAhead, homeArrival, homeControls, homeFamilySeats, homeGeometry, homeHit } from '../public/home/home.js';
import { setTable } from '../public/home/meal.js';

const catalog = JSON.parse(readFileSync(new URL('../public/data/life-ui.json', import.meta.url)));
const ITEMS = Object.fromEntries(catalog.items.map(row => [row[0], row]));
const { build, fabrics } = homeGeometry(THREE, ITEMS, () => new THREE.MeshBasicMaterial());

// Movement pressed before picking a nap is not a new request to get up.
// Releasing, walking again, or cancelling the activity must still work immediately.
for (const stick of [false, true]) {
  const c = { act: null };
  let room = c, axis = [0, 0];
  const keys = new Set(), input = homeControls({ keys, mobile: { axes: () => axis } }, () => room);
  const hold = on => { if (stick) axis = [0, on ? -1 : 0]; else if (on) keys.add('KeyW'); else keys.delete('KeyW'); };
  const step = () => input.interrupts(c.act, input.moving(axis));
  assert(input.valid(c));
  hold(true);
  const nap = c.act = { k: 'nap' };
  input.picked(nap);
  assert(!step() && !step(), 'held movement cancels the nap');
  assert(!input.valid(c) && input.valid(c, nap));
  hold(false);
  assert(!step());
  hold(true);
  assert(step(), 'fresh movement should end the nap');
  input.picked(nap);
  c.act = null;
  assert(input.moving(axis) && input.valid(c), 'manual cancellation swallowed walking');
  c.act = { k: 'sleep', lock: 1 };
  assert(!step() && !input.valid(c, nap), 'old stop prompt interrupts a different action');
  room = null;
  assert(!input.valid(c, c.act), 'stop after leaving the room');
  c.act = null;
  assert(!input.valid(c), 'bed prompt after leaving the room');
  room = { act: null };
  assert(!input.valid(c) && input.valid(room), 'old bed prompt after entering again');
}

function sharedDinner(built) {
  const { x, z } = built.entry;
  const room = { built, lx:x, lz:z, fam:[], scene:new THREE.Scene(), O:new THREE.Vector3() };
  const first = homeArrival(room);
  assert.ok(!homeHit(built, first.x, first.z, .2));
  assert.ok(Math.hypot(x - first.x, z - first.z) > .6, 'give the player at the front door space');
  room.fam.push({ ...first, mode:'walk', q:{}, goal:{pts:[[x,z]]} });
  const second = homeArrival(room);
  assert.ok(Math.hypot(second.x - first.x, second.z - first.z) > .6, 'arrivals keep a step apart');
  const chairs = built.spots.filter(sp => /^chair/.test(sp.id));
  for (const {seat} of chairs) {
    assert.ok(Math.abs(seat.bodyZ + .07 * Math.cos(seat.yaw) - seat.z) < 1e-6);
    assert.ok(Math.abs(seat.bodyZ - built.table.z) >= .53, 'leave room for facing diners');
  }
  const relative = room.fam[0];
  relative.x = x; relative.z = z + .5;
  assert.ok(familyAhead(room, 0, 1), 'yield in a shared passage');
  assert.ok(!familyAhead(room, 0, -1), 'can walk away');
  relative.mode = 'sit';
  assert.ok(!familyAhead(room, 0, 1), 'a seated diner cannot block the walk');
  room.fam = [];
  const table = setTable(THREE, room), m = table.mesh;
  assert.equal(m, room.scene.getObjectByName('home-meal'), 'the food is actually in the room');
  assert.equal(room.scene.children.length, 1);
  assert.ok(m.isInstancedMesh && !m.material.map && !m.castShadow);
  const single = m.count;
  for (const seat of chairs.slice(1)) {
    const count = m.count;
    room.fam.push({goal:{sp:seat}});
    table.arrange();
    assert.ok(m.count > count, 'lay a place for someone coming to the table');
    const walking = m.count;
    room.fam[room.fam.length - 1] = {seat};
    table.arrange();
    assert.equal(m.count, walking, 'sitting down does not duplicate a setting');
  }
  assert.equal(m.count, m.instanceMatrix.count);
  assert.ok(m.geometry.index.count / 3 * m.count <= 5000);
  const box = new THREE.Box3().setFromObject(m);
  assert.ok(Math.abs(box.min.y - built.table.h) < 1e-5);
  assert.ok(box.max.y < built.table.h + .1 && box.max.y > built.table.h + .06);
  const width = chairs.length === 4 ? 1.3 : .7;
  assert.ok(box.min.x >= built.table.x - width/2 && box.max.x <= built.table.x + width/2);
  assert.ok(box.min.z >= built.table.z - .35 && box.max.z <= built.table.z + .35);
  // One mesh throughout. Both people lift their own spoon, including a
  // smaller player facing the other way. The two handles return on cancel.
  const rest = m.instanceMatrix.array.slice();
  assert.equal(table.pose, null);
  for (const f of room.fam) f.q = {};
  room.act = { fx:'eat' };
  table.arrange(chairs[0]);
  const pose = table.pose, spoon = room.fam[0].q.spoon;
  assert.equal(pose.do, 'spoon');
  assert.ok(pose.arg.home && spoon.home);
  assert.equal(pose.tableYaw, chairs[0].seat.yaw);
  assert.equal(pose.sit, chairs[0].seat.h);
  assert.ok(pose.arg.index !== spoon.index);
  table.bite(1);
  assert.ok(pose.arg.lift > spoon.lift && spoon.lift > 0);
  table.bite(2.25);
  assert.ok(pose.arg.lift === 1 && spoon.lift === 1);
  const tip = s => {
    const matrix = new THREE.Matrix4();
    m.getMatrixAt(s.index + 1, matrix);
    return new THREE.Vector3().setFromMatrixPosition(matrix).add(m.position);
  };
  const hand = new THREE.Vector3(1,1.2,2);
  spoon.place(hand, new THREE.Vector3(-1,0,0));
  assert.ok(tip(spoon).distanceTo(new THREE.Vector3(.865,1.2,2)) < 1e-6);
  const host = new THREE.Group(), body = new THREE.Group();
  host.position.set(-1,0,.4);
  host.rotation.y = Math.PI;
  body.scale.setScalar(.8);
  pose.arg.grip = [.1,1.3,.2];
  pose.arg.axis = [0,0,1];
  pose.placeSpoon(host,body);
  assert.ok(tip(pose.arg).distanceTo(new THREE.Vector3(-1.08,1.04,.105)) < 1e-6);
  assert.equal(m.count, m.instanceMatrix.count);
  assert.equal(room.scene.children.length, 1);
  table.bite(4.5);
  assert.ok(pose.arg.lift === 0 && spoon.lift === 0);
  room.act = null;
  table.arrange();
  assert.deepEqual(m.instanceMatrix.array, rest);
  assert.equal(table.pose, null);
  assert.ok(room.fam.every(f => f.q.spoon === null));
  for (const f of room.fam) f.leaving = true;
  table.arrange(chairs[1]);
  assert.equal(m.count, single);
  let freed = 0;
  for (const resource of [m, m.geometry, m.material]) resource.addEventListener('dispose', () => freed++);
  table.clear();
  assert.equal(table.pose, null);
  assert.equal(freed, 3);
  assert.equal(room.scene.children.length, 0);
}

// Traverse the same collision boxes as keyboard and touch controls, starting at the actual spawn.
function reachable(home) {
  const { x, z } = home.entry;
  assert(!homeHit(home, x, z));
  const seen = new Set([0]), queue = [[0, 0]], remaining = new Set(home.spots);
  for (const [i, j] of queue) {
    const px = x + i / 20, pz = z + j / 20;
    let best, distance = Infinity;
    for (const spot of home.spots) {
      const d = Math.hypot(px - spot.x, pz - spot.z);
      if (d < spot.r && d < distance) { best = spot; distance = d; }
    }
    remaining.delete(best);
    if (!remaining.size) break;
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const key = u * 1024 + v;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!homeHit(home, x + u / 20, z + v / 20)) queue.push([u, v]);
    }
  }
  return [...remaining].map(s => s.id);
}

function checkOpening(home, x, z, dx, dz, length = 0.6) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 1, z), new THREE.Vector3(dx, 0, dz), 0, length);
  const hits = ray.intersectObject(home.group);
  assert.deepEqual(hits.map(h => h.object.name), [], 'Geometry obstructs doorway');
}

// Same viewpoints, materials and buffers as the home renderer. A working
// interaction alone cannot detect a bookshelf sealed behind a solid front.
function checkFurniture(home, type, full) {
  const ray = new THREE.Raycaster();
  function first(x, y, z, dx, dy, dz) {
    ray.ray.origin.set(x, y, z); ray.ray.direction.set(dx, dy, dz); ray.far = 1;
    return ray.intersectObject(home.group)[0];
  }

  const large = type === 'apt84', single = type === 'studio';
  const shelf = home.spots.find(s => s.id === 'shelf');
  if (single) assert(home.group.getObjectByName('home-wall'), 'Studio must use the wallpaper selection');
  for (let row = 0; row < (single ? 1 : large ? 5 : 4); row++) {
    let visible = 0;
    for (let j = -6; j <= 6; j++) {
      const u = j * 0.047, y = 0.15 + row * (large ? 0.388 : 0.435);
      const hit = single ? first(-1.2, 1.84, 2.4 + u, -1, 0, 0)
        : large ? first(shelf.x + u, y, shelf.z, 0, 0, -1) : first(shelf.x, y, shelf.z + u, 1, 0, 0);
      if (hit?.object.name === 'home-paint') visible++;
    }
    assert(visible >= 6, `${type} book spines are hidden on shelf ${row + 1}`);
  }
  const chair = home.spots.find(s => s.id === 'desk').seat;
  const stand = first(chair.x, 0.84, chair.z, Math.sin(chair.yaw), 0, Math.cos(chair.yaw));
  assert.equal(stand?.object.name, 'home-black', `${type} monitor is floating`);
  const [x, z] = single ? [-1.62, -1.25] : large ? [1, -4.19] : [1.5, -2.8];
  const sink = first(x + 0.095, 0.98, z, 0, -1, 0);
  assert(sink?.object.name === 'home-steel' && sink.point.y < 0.78 && sink.point.y > 0.64, `${type} counter closes the sink`);

  checkBuffers(home, type, full);
}

function checkBuffers(home, type, full) {
  let triangles = 0, bytes = 0;
  for (const { geometry: g } of home.group.children) {
    assert(g.index?.array.every(i => i < g.attributes.position.count), 'Invalid shared furniture vertex');
    triangles += g.index.count / 3; bytes += g.index.array.byteLength;
    for (const a of Object.values(g.attributes)) {
      assert(a.array.every(Number.isFinite));
      bytes += a.array.byteLength;
    }
  }
  // Previous triangle, draw and unindexed attribute counts for these fixtures.
  const [empty, stocked, defaultCalls, fullCalls] = { studio: [30520, 33480, 34, 37], villa: [72026, 75574, 42, 44], apt59: [83942, 87490, 44, 45], apt84: [123670, 138644, 44, 45] }[type];
  const budget = full ? stocked : empty;
  assert(triangles <= budget && bytes <= budget * 3 * 44 / 2, `${type} geometry exceeds its budget`);
  assert(home.group.children.length <= (full ? fullCalls : defaultCalls));
}

// Use the production GLB decoder, including the two differently tinted beds
// which share an atlas and a single draw. No fetch, timers or DOM needed.
const packs = {}, requests = [];
const library = {
  assetUrl: path => new URL('../public/' + path, import.meta.url),
  async loadGlbGeometries(url) {
    const bytes = readFileSync(url);
    const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    const dining = url.pathname.endsWith('-dining.glb');
    if (dining) assert.deepEqual(doc.meshes.map(m => m.name).sort(), ['chair', 'couple', 'family']);
    else assert.equal(doc.meshes.length, 1);
    for (const m of doc.meshes) {
      assert.equal(m.primitives.length, 1);
      const { attributes: a, indices } = m.primitives[0], acc = doc.accessors;
      assert.equal(acc[indices].componentType, 5123);
      assert.equal(acc[a.COLOR_0].componentType, 5121);
      assert(acc[a.COLOR_0].normalized && acc[a.COLOR_0].type === 'VEC4');
    }
    const kit = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    Object.assign(packs, kit);
    requests.push(bytes.length);
    return kit;
  },
  mergeGeometries,
};

// A late table must replace (not overlay) the provisional set. Both sets
// need the same support under every seat and beneath serveMeal's dishes.
function checkDining(home, type, loaded) {
  const models = home.group.children.filter(o => o.name === 'home-dining');
  assert.equal(models.length, 1);
  const seats = home.spots.filter(s => s.id.startsWith('chair')).map(s => s.seat);
  const small = type === 'studio' || type === 'villa';
  assert.equal(seats.length, small ? 2 : 4);
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  function support(x, z, y) {
    ray.ray.origin.set(x, 1.05, z);
    const top = ray.intersectObject(models[0])[0]?.point.y;
    assert(Math.abs(top - y) < .002, type + ' dining height ' + top + ' at ' + x + ', ' + z);
  }
  for (const { x, z, yaw, h } of seats) {
    support(x, z, h);
    support(x, z - Math.cos(yaw) * .19, .865);
  }
  for (const u of [-.15, 0, .16, .18]) support(home.table.x + u, home.table.z - .22, home.table.h);
  const geo = models[0].geometry;
  if (loaded) {
    const table = small ? packs.couple : packs.family;
    assert.equal(geo.index.count, table.index.count + packs.chair.index.count * seats.length);
  }
  return geo;
}

async function checkFurnishings(home, type, full) {
  const provisional = checkDining(home, type, false);
  const duvet = home.group.getObjectByName('home-duvet'), fallback = duvet.geometry;
  if (type === 'studio' && !full) {
    assert.equal(fabrics(type, {}), undefined);
    await fabrics(type, { ...library, async loadGlbGeometries() { throw new Error('offline'); } })(() => home);
    await fabrics(type, { ...library, loadGlbGeometries: async () => ({ chair: {} }) })(() => home);
    await fabrics(type, library)(() => null); // player already outside
    assert.equal(home.group.getObjectByName('home-dining').geometry, provisional);
    assert.equal(duvet.geometry, fallback);
  }
  const count = home.group.children.length;
  await fabrics(type, library)(() => home);
  assert.equal(home.group.children.length, count);
  assert.notEqual(duvet.geometry, fallback);
  assert.notEqual(checkDining(home, type, true), provisional);
  assert.equal(requests.length, type === 'studio' ? 2 : 3);
  const n = packs.duvet.attributes.position.count, single = type === 'studio';
  assert.equal(duvet.geometry.attributes.position.count, n * (single ? 1 : 2));
  const color = duvet.geometry.attributes.color.array;
  assert(full ? color[0] > color[2] : color[0] < color[2], 'Double bed purchase tint lost');
  if (!single && full) assert(color[n * 3] < color[n * 3 + 2], 'Second bed should stay blue');

  const ray = new THREE.Raycaster();
  for (const spot of home.spots) {
    const sofa = spot.id.startsWith('sofa');
    if (!sofa && !spot.lie) continue;
    const { x, z, h } = sofa ? spot.seat : spot.lie;
    ray.ray.origin.set(x, 1, z); ray.ray.direction.set(0, -1, 0);
    const hit = ray.intersectObject(sofa ? home.group.getObjectByName('home-cushion') : duvet)[0];
    assert(hit && Math.abs(hit.point.y - h) <= 0.012, type + '/' + spot.id);
  }
  checkBuffers(home, type, full);
}


for (const type of ['studio', 'villa', 'apt59', 'apt84']) {
  for (const items of [[], Object.keys(ITEMS)]) {
    const home = build({ type, items });
    // family.js places at most three guests. Keep all three real seats even in a
    // studio and never offer the mattress to a guest looking for a seat later.
    const seats = homeFamilySeats(home), bed = home.spots.find(s => s.id === 'bed');
    assert.equal(new Set(seats.slice(0, 3).map(s => s.seat.x + ',' + s.seat.z)).size, 3, type + ' missing family seats');
    assert(seats.every(s => !s.lie && Math.hypot(s.seat.x - bed.x, s.seat.z - bed.z) > bed.r), type + ' family blocks bed');
    sharedDinner(home);
    checkFurniture(home, type, !!items.length);
    await checkFurnishings(home, type, !!items.length);
    assert.deepEqual(reachable(home), [], `${type} with ${items.length} items has unreachable interactions`);
    if (type === 'apt84' || type === 'apt59') checkOpening(home, 1.85, 2.8, 0, 1, 0.58);
    if (type === 'studio') checkOpening(home, -0.8, -2.1, 1, 0);
    else if (type === 'apt84') {
      checkOpening(home, -3.4, -1.7, 0, -1);
      checkOpening(home, -2.6, -1.2, 0, 1);
      checkOpening(home, 2.3, -1.24, 1, 0);
      checkOpening(home, 2.3, 0, 1, 0);
    } else {
      // Keep the prompt through the last step into the bedside, even off-centre.
      const bed = home.spots.find(s => s.id === 'bed');
      for (const z of [0.95, 1.25, 1.55]) {
        let x = -1.44;
        assert(!homeHit(home, x, z));
        while (x > -2.6 && !homeHit(home, x - 0.01, z)) {
          x -= 0.01;
          assert(Math.hypot(x - bed.x, z - bed.z) < bed.r, type + ' lost bed prompt at ' + x + ', ' + z);
        }
      }
      checkOpening(home, -1.9, -1.6, -1, 0);
      checkOpening(home, -1.55, -1.2, 0, 1);
      const wall = type === 'villa' ? 1.8 : 2.6;
      checkOpening(home, wall - 0.4, 0, 1, 0, 1.45);
      for (let i = -8; i <= 16; i++) assert(!homeHit(home, wall + i / 20, 0, 0.4));
      for (let i = 0; i <= 48; i++) assert(!homeHit(home, wall + 0.7, i / 20, 0.4));
    }
  }
}
assert(requests.reduce((sum, n) => sum + n, 0) < 400000);
console.log('[PASS] Home access, 4 floor plans with default and full furnishings');
