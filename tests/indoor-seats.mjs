// Exercise the real interaction and avatar in their in-game update order, without a GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { collection } from '../public/avatar/collection.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { createCityInteract, shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 60 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({
  style: {}, classList: { add() {}, toggle() {}, contains: () => false }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => ctx,
});
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL(p, document.baseURI));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const pos = new THREE.Vector3(), person = new THREE.Group(), keys = new Set(), velVec = new THREE.Vector3();
const st = { mode: 'walk', pos, onGround: true, vy: 0, yaw: 0 };
const getPerson = () => person;
const av = AV.createAvatarManager({ st, skins: { casual: person }, getPerson });
const city = await createCityInteract({ st, keys, getPerson, velVec, avatar: () => av, npc: () => null, traffic: () => null, toast() {} });

// A cancelled trip leaves the same arrival marker in place. A successful
// outdoor trip replaces it and must not snap back during the next walk tick.
{
  const bench = { kind: 'seat', x: 11, y: 3, z: 2, yaw: .2, seatHeight: .45 };
  st.tpFrom = [9, 7, 123, 'travel'];
  city.run(bench);
  assert.ok(st.seat(1 / 60));
  assert.ok(st.seat(1 / 60));
  assert.deepEqual(pos.toArray(), [11, 3, 2]);
  st.tpFrom = [11, 2, 904, 'search'];
  pos.set(1480, 6, -830);
  assert.equal(st.seat(1 / 60), false);
  assert.deepEqual(pos.toArray(), [1480, 6, -830]);
  assert.equal(st.seat, null);
  city.run({ ...bench, r: 1.75 });
  assert.equal(st.seat, null, 'stale bench action after travel');
  pos.set(11, 3, 2.78);
  city.run({ ...bench, r: 1.75 });
  assert.equal(st.seat(1 / 60), true);
  // Close by nobody jumps onto the bench: the body walks, turns and lowers itself, and gets up before it walks off.
  let last = pos.clone(), sat = 0;
  for (; sat < 240 && pos.distanceTo(new THREE.Vector3(11, 3, 2)) > .001; sat++) { assert.ok(st.seat(1 / 60)); assert.ok(pos.distanceTo(last) < .06); last.copy(pos); }
  assert.ok(sat > 30 && sat < 240, `sat down after ${sat} frames`);
  keys.add('KeyW');
  let up = 0; while (st.seat?.(1 / 60) && up < 120) up++;
  assert.ok(up > 10 && up < 60, `stood up after ${up} frames`);
  keys.delete('KeyW');
  delete st.tpFrom;
  pos.set(0, 0, 0);
  st.yaw = 0;
}

// The top surface under the center of the seat is measured independently of the action.
const J = JSON.parse(read('data/city-interact.json')), seats = {};
const ray = new THREE.Raycaster(undefined, new THREE.Vector3(0, -1, 0));
ray.layers.set(LAYER);
const seated = ['food', 'meat', 'cafe', 'kara', 'pc', 'hair', 'conv', 'bank', 'laundry', 'book', 'hosp'];
for (const sk of new Set([...seated, ...Object.keys(J.rooms)])) {
  const kind = J.rooms[sk], room = buildInterior(THREE, kind, '가게', J.menu[kind], sk, { real: true, low: true });
  // Check every floor plan, including shops with no seats. The flower shop used
  // to put the player's centre only 15 cm from a counter with 30 cm clearance.
  const [x, z] = shopEntry(room);
  assert.ok(z < room.door[1] && room.cast.every(p => Math.hypot(p.x - x, p.z - z) > .6), sk + ' entry');
  for (let i = 0; i <= 6; i++) {
    const u = z - i / 10;
    assert.ok(Math.abs(x) <= room.W / 2 - .35 && Math.abs(u) <= room.D / 2 - .35, sk + ' outside');
    assert.ok(!room.solid.some(([l, f, r, b]) => x > l - .3 && x < r + .3 && u > f - .3 && u < b + .3), sk + ' blocked');
    assert.ok(room.seats.every(([a, b]) => Math.hypot(x - a, u - b) > .6), sk + ' walks through a seat');
  }
  if (!seated.includes(sk)) { room.dispose(); continue; }
  seats[sk] = room.seats;
  assert.ok(room.seats.length > 0, sk);
  room.group.updateMatrixWorld(true);
  for (const [x, z, , h] of room.seats) {
    ray.ray.origin.set(x, .82, z);
    const top = ray.intersectObject(room.group)[0]?.point.y;
    assert.ok(h > .3 && Math.abs(top - h) < .001, `${sk} seat at ${x},${z}: mesh ${top}, action ${h}`);
  }
  room.dispose();
}

const point = new THREE.Vector3(), inv = new THREE.Matrix4(), dt = 1 / 60;
const floor = 37.25;
let maxGap = 0, maxSole = 0, maxHand = 0, tips = 0;
function probeHands(person, legs, who) {
  legs.computeBoundingSphere();
  for (const side of ['L', 'R']) {
    // Only the skirt has a hem running across both legs. All five distal
    // joints must land above the folds, including the inward thumb.
    const names = legs.name === 'Cube016_1'
      ? ['Middle2', 'Middle3', 'Index3', 'Ring3', 'Pinky3', 'Thumb3'] : ['Middle2'];
    for (const joint of names) {
      person.getObjectByName(joint + side).getWorldPosition(ray.ray.origin);
      ray.ray.origin.y += .15;
      const distance = ray.intersectObject(legs, false)[0]?.distance - .15;
      assert.ok(distance >= 0 && distance < .052, who + ' to thigh ' + joint + side + ' ' + distance);
      maxHand = Math.max(maxHand, distance);
      if (joint !== 'Middle2') tips++;
    }
  }
}
function support(person, height, who, settled) {
  person.updateMatrixWorld(true);
  inv.copy(person.matrixWorld).invert();
  let contact = Infinity, legs;
  const soles = [Infinity, Infinity];
  person.traverseVisible(m => {
    if (!m.isSkinnedMesh) return;
    // The pleated formal garment is a separate shell in its GLB.
    if (m.name.endsWith('_Legs') || m.name === 'Cube016_1') legs = m;
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, point).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      if (Math.abs(point.x) < .16 && Math.abs(point.z) < .16) contact = Math.min(contact, point.y);
      const side = point.x < 0 ? 0 : 1;
      soles[side] = Math.min(soles[side], point.y);
    }
  });
  if (height <= .47) {
    for (const y of soles) {
      assert.ok(Math.abs(y) < .012, who + ' sole above/below ground ' + y);
      maxSole = Math.max(maxSole, Math.abs(y));
    }
  } else assert.ok(soles.every(y => y > .1), who + ' feet naturally dangle on a tall stool');
  if (!settled) return;
  // Allow for fabric thickness across the different outfits.
  const gap = Math.abs(contact - height);
  assert.ok(gap < .03, who + ' contact ' + contact + ' chair ' + height);
  maxGap = Math.max(maxGap, gap);

  // Probe the deformed garment directly below the middle finger.
  // Looking only at wrist height misses hands spread on either side of the lap.
  assert.ok(legs, who + ' needs a visible lap surface');
  probeHands(person, legs, who);
}
ray.layers.set(0);
const outfits = [...collection.slice(0, 2), collection.find(p => p.legs === 'f-formal-legs')];
for (const outfit of outfits) for (const ht of [-2, 0, 2]) {
  assert.ok(await av.apply({ ...outfit, ht }, false));
  assert.equal(av.profile.ht, ht);
  for (const [x, z, yaw, seatHeight] of [seats.food[0], seats.meat[2], seats.cafe[0]]) {
    city.run({ kind: 'seat', x, z, y: floor, yaw, seatHeight });
    for (let i = 0; i < 240; i++) {
      assert.ok(st.seat(dt));
      av.update(dt, st, {}, velVec);
      city.update(dt);
      if (i === 5 && seatHeight <= .47) support(person, seatHeight, outfit.body + ' lowering', false);
    }
    assert.equal(person.position.y, floor, 'interaction must not lower the avatar a second time');
    assert.equal(person.rotation.y, yaw);
    support(person, seatHeight, outfit.body + ' ht=' + ht, true);
    keys.add('KeyW');
    for (let i = 0; st.seat?.(dt); i++) assert.ok(i < 60, 'stands up within a second');
    keys.clear();
    for (let i = 0; i < 60; i++) av.update(dt, st, {}, velVec);
    assert.ok(person.getObjectByName('UpperLegL').getWorldPosition(point).y > floor + .74, 'stands after walking');
  }
}
// Move a frozen seated pose between the origin, Pyongyang and Rason.
// Colour, depth and CPU hit testing must agree even when the palette is
// rounded to the actual float32 texture. Include the shoes' shared skeleton.
function checkPalette(root) {
  const pose=root.position.clone(), reference=new Map(), matrix=new THREE.Matrix4();
  for (const [x,z] of [[0,0],[-109443.755,-159583.612],[293553.104,-519611.945]]) {
    root.position.set(x,pose.y,z);
    root.updateMatrixWorld(true);
    root.traverseVisible(m=>{
      if (!m.isSkinnedMesh) return;
      const sk=m.skeleton, original=m.bindMatrixInverse.clone();
      if (!reference.has(m)) {
        if(!sk.boneTexture)sk.computeBoneTexture();
        reference.set(m,sk.bones.map((b,i)=>original.clone().multiply(b.matrixWorld).multiply(sk.boneInverses[i])));
      }
      const before=sk.boneTexture.version;
      sk.update();
      assert.ok(sk.boneTexture.version>before);
      for (const pass of ['Render','Shadow']) {
        m['onBefore'+pass]();
        matrix.fromArray(new Float32Array(m.bindMatrixInverse.elements));
        const expected=reference.get(m);
        for(let i=0;i<expected.length;i++){
          const bone=new THREE.Matrix4().fromArray(sk.boneMatrices,i*16).premultiply(matrix);
          assert.ok(bone.elements.every((n,j)=>Math.abs(n-expected[i].elements[j])<.00001),
            m.name+' '+pass+' bone drift at '+x);
        }
        m['onAfter'+pass]();
        assert.ok(m.bindMatrixInverse.equals(original),'restore world-space picking');
      }
    });
  }
  assert.ok(reference.size>=4);
  root.position.copy(pose);
  root.updateMatrixWorld(true);
}

checkPalette(person);

// Include the citizen path and all four seat styles on the same rig.
for (const [hs0, heightM] of [1.32, 1.49, 1.76, 1.87].entries()) {
  const d = await av.makeDouble({ ...outfits[2], heightM, bw: [2,-2,-1,1][hs0] });
  const state = { x:0, y:0, z:0, yaw:0, _gy:0, hs0, sit:true, st:{ seatHeight:.462 },
    wt:9, gesture:'none', gaitMode:-2, hdY:0, p:.2, pq:.3 };
  for (let i = 0; i < 45; i++) d.step(1/30, 0, undefined, state);
  d.obj.updateMatrixWorld(true);
  const skirt = d.obj.getObjectByName('Cube016_1');
  probeHands(d.obj, skirt, 'citizen ' + heightM);
  // The front edge of the central slat used to show through the rear
  // panel of the seated garment. Check the fabric below the hands.
  if (hs0 === 3) for (const x of [-.06, -.05, -.04]) {
    ray.ray.origin.set(x, .58, .106);
    const y = ray.intersectObject(skirt, false)[0]?.point.y;
    assert.ok(y > state.st.seatHeight, 'bench through fabric at ' + x + ', height ' + y);
  }
  d.dispose();
}
assert.equal(tips, 130);
console.log('Indoor seats', Object.values(seats).flat().length, 'chair surfaces, 27 player and 4 citizen poses, max gaps in metres', { maxGap, maxSole, maxHand, tips });
