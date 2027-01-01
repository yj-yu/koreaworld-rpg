// Night rubbish at shop fronts (public/props-ext/night-trash.js): bags go out in the evening and are gone by morning.
//  1. a pile is out only between its out hour (20:00 to 23:30) and its collection (00:30 to 05:30), never by day
//  2. food places put out more often than other trades; the pile contents are fixed per shop
//  3. only the bags near the player keep their full shape: the others are drawn as the coarse lump, every bag exactly once, and
//     the two are dealt out again as the player walks on (a shop street had 96,000 bag triangles in every frame at night)
// Run: node tests/night-trash.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { pileTimes, isOut, nightOf, pileOf, createNightTrash, bagGeometry, fine, NEAR, STEP, FAR_BAG } from '../public/props-ext/night-trash.js';

let out = [0, 0, 0], n = 0;
for (let s = 0; s < 3000; s++) for (const cat of [0, 1, 2]) {
  const t = pileTimes(cat, s * 131, 20440);
  if (!t) continue;
  out[cat]++;
  assert.ok(t[0] >= 20 && t[0] <= 23.5 && t[1] >= .5 && t[1] <= 5.5, 'hours ' + t);
  for (const h of [6, 9, 12, 15, 18, 19.9]) assert.ok(!isOut(t, h), 'nothing out by day');
  assert.ok(isOut(t, 23.6) && isOut(t, .4), 'out late at night');
  n++;
}
assert.ok(out[0] > out[1] && out[1] > out[2] && out[2] > 0, 'food places most often: ' + out);
assert.equal(nightOf(100, 2), 99); assert.equal(nightOf(100, 22), 100);
assert.deepEqual(pileOf(0, 77), pileOf(0, 77));
console.log('[PASS] night rubbish hours and piles', { piles: n, byTrade: out });

// 3. Near and far. A street of food places, one every 4 m for 400 m, the player at its start, late in the evening.
{
  assert.ok(fine(0, NEAR - .01, 0, 0) && !fine(0, NEAR, 0, 0) && fine(3, 4, 0, 0, 5.01) && !fine(3, 4, 0, 0, 5), 'the line is a circle around the player');
  assert.ok(NEAR - STEP >= 30, 'a coarse bag is never closer than 30 m (11 pixels wide on a 1080p screen)');
  const tris = g => g.index.count / 3, full = bagGeometry(THREE), coarse = bagGeometry(THREE, ...FAR_BAG);
  assert.ok(tris(coarse) * 5 < tris(full), `the coarse lump has less than a fifth of the triangles: ${tris(coarse)} of ${tris(full)}`);
  full.computeBoundingBox(); coarse.computeBoundingBox();
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(full.boundingBox.max[k] - coarse.boundingBox.max[k]) < .06 && Math.abs(full.boundingBox.min[k] - coarse.boundingBox.min[k]) < .06, 'and the same size, standing on the same ground: ' + k);
  assert.match(readFileSync(new URL('../public/props-ext/house-goods.js', import.meta.url), 'utf8'), /\[\[10, 7\], \[6, 4\]\]\.map\(\(\[w, h\]\) => \(\) => uvOf\(T, bagGeometry\(T, w, h\)/, 'household bags have the same lump at a distance');
  assert.deepEqual(FAR_BAG, [6, 4]);

  const interval = globalThis.setInterval, doc = globalThis.document, game = globalThis.__game;
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  // A street of food places with the player at p. The module's one-second tick is run by hand.
  async function street(shops, p) {
    let tick;
    globalThis.setInterval = f => { tick = f; };
    const scene = new THREE.Scene();
    const g = globalThis.__game = { st: { pos: p }, hour: 23.8, streamer: { collider: { sidewalkAt: () => .1, kindAt: () => 2 }, shopsAt: (x, z) => x || z ? [] : shops } };
    const night = createNightTrash({ THREE }, scene);
    globalThis.setInterval = interval;
    tick(); await Promise.resolve(); tick();
    return { scene, g, night, tick, curb: scene.userData.curbBags, near: scene.getObjectByName('night-trash-bag'), far: scene.getObjectByName('night-trash-bag-far') };
  }
  const p = { x: 0, z: 0 };
  const { scene, g, night, tick, curb, near, far } = await street(Array.from({ length: 100 }, (_, i) => [5, 2 + 4 * (i - 50), 0, 0]), p);
  const M = new THREE.Matrix4(), C = new THREE.Color();
  assert.ok(near?.isInstancedMesh && far?.isInstancedMesh, 'a long street has bags on both sides of the line');
  // Every bag the crew knows is in exactly one of the two meshes, at its own place and in its own colour, and on the right side of the line.
  const check = why => {
    const all = [...curb.available.values()], used = new Set();
    assert.equal((near.parent ? near.count : 0) + (far.parent ? far.count : 0), all.length, why + ': every bag is drawn once');
    for (const b of all) {
      assert.equal(b.mesh?.name, (fine(b.x, b.z, p.x, p.z) ? near : far).name, why + ': a bag ' + Math.hypot(b.x - p.x, b.z - p.z).toFixed(0) + ' m away'); // names: a failed comparison of two meshes prints megabytes
      assert.ok(b.index < b.mesh.count && !used.has(b.mesh.name + b.index), why + ': one place in the mesh each');
      used.add(b.mesh.name + b.index);
      b.mesh.getMatrixAt(b.index, M); b.mesh.getColorAt(b.index, C);
      assert.ok(Math.abs(M.elements[12] - b.x) < 1e-4 && Math.abs(M.elements[13] - b.y) < 1e-4 && Math.abs(M.elements[14] - b.z) < 1e-4, why + ': at its place');
      assert.ok(Math.abs(C.r - b.color.r) < 1e-6 && Math.abs(C.b - b.color.b) < 1e-6, why + ': in its colour');
    }
    return all;
  };
  const first = check('at the start');
  assert.ok(first.length > 60 && near.count > 5 && far.count > near.count * 2, `a long street: ${near.count} near, ${far.count} far`);
  assert.ok(near.material === far.material, 'one material, so one shader for both');
  assert.ok(curb.source === near, 'a carried bag keeps the full shape');
  assert.ok(far.parent === scene && !far.frustumCulled && !far.castShadow && far.receiveShadow, 'the far bags are lit like the near ones');
  const drawn = near.count * tris(near.geometry) + far.count * tris(far.geometry), before = first.length * tris(near.geometry);
  assert.ok(drawn * 2 < before, `less than half the triangles even on a street with a pile every 4 m: ${drawn} of ${before}`);
  // A few steps change nothing. Past STEP the bags are dealt out again around the player, and the crew's records stay the same objects.
  const marks = new Map(first.map(b => [b, b.mesh]));
  p.z = STEP - 1; tick();
  for (const [b, m] of marks) assert.ok(b.mesh === m, 'a short walk moves no bag between the meshes');
  p.z = 25; tick();
  const moved = check('after 25 m');
  assert.ok(moved.length === first.length && moved.every((b, i) => b === first[i]), 'the same records, so a lift in progress goes on');
  assert.ok([...marks].some(([b, m]) => m === far && b.mesh === near) && [...marks].some(([b, m]) => m === near && b.mesh === far), 'bags ahead become full, bags behind coarse');
  // A bag the crew lifts disappears from the mesh it is in, near or far, and stays away when the bags are dealt out again.
  for (const pick of [far, near]) {
    const b = [...curb.available.values()].find(q => q.mesh === pick), size = curb.available.size;
    assert.ok(curb.take(b));
    pick.getMatrixAt(b.index, M);
    assert.ok(M.elements[0] === 0 && M.elements[5] === 0 && M.elements[10] === 0, 'gone from the ' + pick.name + ' mesh at once');
    p.z -= STEP + 1; tick();
    assert.equal(curb.available.size, size - 1);
    assert.ok(check('after a lift from ' + pick.name).every(q => first.includes(q)), 'dealt out again, not rebuilt');
    curb.release(b, true);
  }
  // A rebuild (the player has gone on to the next 60 m square) deals them out as well.
  p.z = 95; tick();
  assert.ok(!check('after a rebuild').some(q => first.includes(q)), 'new records after a rebuild, as before');
  // A resident's own bag at the kerb (interact/player-trash.js) is a mesh of its owner: the crew's list has it, neither bag mesh
  // does, and dealing the bags out again or a rebuild leaves it alone.
  {
    const own = { id: 'player', player: true, x: 6, y: .11, z: p.z + 2, s: 1, sy: 1, color: new THREE.Color(.87, .85, .8) }, seen = [];
    curb.personal = { restore() { curb.available.set(own.id, own); }, take(b) { seen.push('take'); return b === own; }, release(b, loaded) { seen.push(loaded ? 'loaded' : 'back'); }, dispose() { seen.push('dispose'); } };
    curb.personal.restore();
    const shopBags = () => [...curb.available.values()].filter(b => !b.player).length, drawn = () => (near.parent ? near.count : 0) + (far.parent ? far.count : 0);
    const records = new Set(curb.available.values());
    p.z += STEP + 1; tick();
    assert.ok([...curb.available.values()].every(b => records.has(b)), 'dealt out again, not rebuilt');
    assert.ok(curb.available.get('player') === own && own.mesh === undefined && shopBags() > 20 && drawn() === shopBags(), 'the bags are dealt out without the resident\'s bag');
    near.getMatrixAt(0, M); const kept = M.elements.join();
    assert.ok(curb.take(own) && seen.join() === 'take', 'the crew lifts it through its owner');
    near.getMatrixAt(0, M);
    assert.equal(M.elements.join(), kept, 'and no shop bag is hidden for it');
    curb.release(own, true);
    p.z += 70; tick();
    assert.ok(![...curb.available.values()].some(b => !b.player && records.has(b)), 'a rebuild');
    assert.ok(curb.available.get('player') === own && shopBags() > 20 && drawn() === shopBags(), 'a rebuild keeps it in the list and out of the meshes');
    assert.equal(seen.join(), 'take,loaded');
  }
  // By day everything leaves the scene, and disposing frees both meshes.
  g.hour = 12; tick();
  assert.equal(scene.children.length, 0, 'nothing is out by day');
  let freed = 0; for (const m of [near, far]) m.geometry.addEventListener('dispose', () => freed++);
  night.dispose();
  assert.equal(freed, 2);
  // A mesh without bags is not in the scene: three piles around the player are one draw, the same three from 80 m away are one draw too.
  {
    const q = { x: 0, z: 0 }, few = await street([[5, 4, 0, 0], [5, 12, 0, 0], [5, 20, 0, 0]], q);
    const inScene = name => few.scene.getObjectByName(name), bags = few.curb.available.size;
    assert.ok(bags >= 3 && inScene('night-trash-bag')?.count === bags && !inScene('night-trash-bag-far'), 'only near bags: no far draw');
    q.z = 100; few.tick();
    assert.ok(few.curb.available.size === bags && inScene('night-trash-bag-far')?.count === bags && !inScene('night-trash-bag'), 'only far bags: no near draw');
    few.night.dispose();
  }
  globalThis.document = doc; globalThis.__game = game;
  console.log('[PASS] night rubbish near and far', { bags: first.length, triangles: `${before} to ${drawn}` });
}
