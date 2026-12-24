// The realistic people at work, at table, at home and on a scooter: their hands do the job, they sit where the seat is and they dress for the place.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createActor } from '../public/people/gestures.js';
import { createHabits } from '../public/people/habits.js';
import { dressFor } from '../public/people/street.js';
import { skirts } from '../public/people/people.js';
import { pickClip } from '../public/people/actor.js';
import { lift, resting } from '../public/people/drape.js';
import { needsShorts, hemOf, shortsFrom, openBelow, covers, sunk, tuckedIn } from '../public/people/shorts.js';
import { NAMES } from '../public/people/props.js';
import { keepDoing } from '../public/npc/citizen-double.js';
import { createScooterPeople } from '../public/traffic-ext/scooter-people.js';

const person = o => ({ npc: { age: 40 }, x: 0, y: 0, _gy: 0, z: 0, yaw: 0, gaitMode: 0, _size: 1, ...o });
function hands(c, line = '') { const acts = createActor(), h = createHabits(acts, { seed: 77 }); for (let t = 0; t < 1; t += .05) { h.step(c, .05, undefined, line); acts.step(.05); } return { acts, h }; }

// 1. every task of the shop staff has its own movement, and it ends with the task
for (const [task, gesture] of [['tray', 'carry_tray'], ['serve', 'give'], ['prep', 'prep'], ['till', 'type']]) {
  const c = person({ task, taskY: .95 }), { acts, h } = hands(c); assert.ok(acts.playing(gesture), task);
  c.task = null; for (let t = 0; t < 3; t += .05) { h.step(c, .05); acts.step(.05); } assert.ok(!acts.playing(gesture), `${task} goes on after work`);
}
assert.ok(hands(person(), 'Hello').acts.playing('talk_hand')); assert.ok(!hands(person()).acts.playing('talk_hand'));

// 2. clothes: an apron where food is made, a white sleeve at the doctor's, the day's own clothes for guests
const chest = duty => dressFor({ duty }).gear.chest.map(x => x[0]);
assert.deepEqual(chest('barista'), ['apron', 'name']); assert.deepEqual(chest('pharmacist'), ['name']); assert.equal(dressFor({}).gear, undefined);

// 3. a deep sofa is leant into; at a table people sit upright
const deep = person({ sit: true, st: { seatHeight: .44, back: true } }), table = person({ sit: true, st: { seatHeight: .45, back: true, tableYaw: 0 } }); let back = 0;
for (let slot = 0; slot < 60; slot++) { back += pickClip(0, deep, { seed: 5, slot }) === 'sitBack'; assert.equal(pickClip(0, table, { seed: 5, slot }), 'sit'); }
assert.ok(back > 20 && back < 60);

// 4. the scooter keeps its plain rider until the person is there, and lets go of the traffic at the end
const scene = new THREE.Scene(), riders = new THREE.Group(), bike = new THREE.Object3D(); riders.name = 'scooter-riders'; bike.name = 'scooter'; scene.add(riders);
const all = createScooterPeople({ THREE, scene }); all.step(); assert.equal(typeof riders.seat, 'function');
assert.equal(riders.seat(bike, 0, new THREE.Matrix4()), false); assert.equal(riders.seat(bike, 0, new THREE.Matrix4()), false); assert.equal(all.count, 1); assert.equal(bike.people(0), null);
{
  const rider = scene.getObjectByName('scooter-rider'), bone = new THREE.Bone();
  rider.add(bone);
  // As in the game's renderer, a stationary parent need not force descendants.
  scene.matrixAutoUpdate = false;
  let visits = 0;
  bone.updateMatrixWorld = function (force) { visits++; THREE.Bone.prototype.updateMatrixWorld.call(this, force); };
  scene.updateMatrixWorld();
  assert.equal(visits, 0);
  scene.updateMatrixWorld(true);
  assert.equal(visits, 1, 'forced updates reach a hidden rider');
  rider.position.x = 7; bone.position.set(1, 3, 5);
  scene.updateMatrixWorld();
  assert.equal(visits, 1);
  rider.visible = true;
  scene.updateMatrixWorld();
  assert.equal(visits, 2);
  assert.deepEqual(bone.matrixWorld.elements.slice(12, 15), [8, 3, 5]);
  bone.position.x = 4; scene.updateMatrixWorld();
  assert.equal(visits, 3);
  assert.equal(bone.matrixWorld.elements[12], 11, 'visible rider poses update every frame');
  scene.matrixAutoUpdate = true;
}
all.dispose(); assert.equal(riders.seat, null); assert.equal(bike.people, null); assert.equal(all.count, 0);

// 5. police: what an officer's hands do starts, follows and ends with its reason; the earlier avatars answer false
{
  const acts = createActor(), n = { d: { acts } }; assert.equal(keepDoing({ d: {} }, 'aim'), false);
  assert.ok(keepDoing(n, 'restrain', { arg: { p: [0, 1.2, .6] } })); const first = n.doing; keepDoing(n, 'restrain', { arg: { p: [0, 1.3, .6] } }); assert.equal(n.doing, first); assert.equal(first.arg.p[1], 1.3);
  keepDoing(n, 'aim'); assert.ok(first.ending); assert.equal(acts.needs().at(-1).name, 'stun-gun'); assert.ok(NAMES.includes('stun-gun'));
  keepDoing(n, null); for (let t = 0; t < 2; t += .1) acts.step(.1); assert.equal(acts.needs().length, 0);
}
assert.equal(dressFor({ duty: true, avatar: { colors: { top: '#287582' } } }).dye.top, '#287582');          // an airport desk has shirts of its own colour

// 6. the hem of a jacket that sank into the lap comes out again, and what already lies on top stays
{
  const joint = (name, bindP) => ({ name, bindP }), list = [joint('Hips', [0, 1, 0]), joint('Skirt.FL', [.1, .95, 0]), joint('Skirt.FR', [-.1, .95, 0])];
  for (const [s, x] of [['L', .1], ['R', -.1]]) list.push(joint(`UpperLeg.${s}`, [x, .95, 0]), joint(`LowerLeg.${s}`, [x, .5, 0]));
  // cloth in front of the left thigh, z metres before it: a grid of points, all on one joint
  const sheet = (z, bone) => { const position = [], index = [], n = 9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) position.push(.04 + i * .015, .9 - j * .03, z); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } return { position: Float32Array.from(position), index, joints: Uint8Array.from(position.flatMap((_, k) => (k % 3 ? [] : [bone, 0, 0, 0]))), weights: Uint8Array.from(position.flatMap((_, k) => (k % 3 ? [] : [255, 0, 0, 0]))) }; };
  const legs = sheet(.08, 3), dirs = [0, .2, .98, 0, .2, .98], gap = delta => Math.min(...Array.from({ length: 81 }, (_, i) => delta[i * 3 + 2]));
  const sunk = new Float32Array(243), [count, left] = lift(sheet(.06, 1), sunk, [legs], list, dirs); assert.ok(count === 81 && left === 0, `${count} lifted, ${left} left`); assert.ok(gap(sunk) > .022 && gap(sunk) < .03, `${gap(sunk)}`);
  const clear = new Float32Array(243); assert.equal(lift(sheet(.10, 1), clear, [legs], list, dirs)[0], 0); assert.ok(clear.every(x => x === 0));
}

// 7. nobody is bare under a skirt: dark shorts that end above its hem, whole skin below them, nothing cut away from below
{
  const ys = [1, .8, .7, .62, .5, .3], n = ys.length, at = ys.flatMap(y => [0, y, 0]), bits = b => new Uint8Array(n).fill(b);
  const body = { bones: ['UpperLeg.L'], tips: [], a: { joint: Float32Array.from([.1, .85, 0]), position: Float32Array.from(at) } }, tris = Uint32Array.from([0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5]);
  const piece = (name, layer, skirt, hem, hides = 1) => ({ name, layer, skirt, a: { position: Float32Array.from(at.map((x, i) => (i % 3 === 1 ? Math.max(x, hem) : x))), hides: bits(hides), shade: new Float32Array(n).fill(.5), lod0: tris } });
  const legs = piece('leggings', .3, 0, 0), short = piece('skirt-short', 1, 1, .55, 5), long = piece('skirt-long', 1, 1, .2, 5), coat = piece('coat-long', 4, 1, .3, 5), top = piece('sweater', 2, 0, .9);
  assert.ok(needsShorts([short, top]) && needsShorts([long, coat])); assert.ok(!needsShorts([legs, short]) && !needsShorts([piece('jeans', 1, 0, 0), coat]));
  const hem = hemOf(body, [short]); assert.ok(Math.abs(hem - .63) < 1e-6); assert.ok(hemOf(body, [piece('skirt-tiered', 1, 1, .64)]) > .67);
  const s = shortsFrom(legs, body, hem), low = Math.min(...[...s.a.lod0].map(i => s.a.position[i * 3 + 1])); assert.ok(Math.abs(low - hem) < 1e-6 && s.a.lod0.length === 9); assert.equal(shortsFrom(legs, body, hem), s); assert.equal(legs.a.lod0.length, 12); assert.ok(legs.a.position[16] < .31);
  assert.deepEqual([...s.a.hides], [0, 1, 1, 0, 0, 0]); assert.deepEqual([...openBelow([short, top], body, hem)[0].a.hides].map(x => x & 1), [1, 1, 1, 0, 0, 0]);
  assert.deepEqual(covers(s, [s, short, coat]), [coat]); assert.deepEqual(covers(short, [short, top, coat]), [top, coat]);
  const v = Float32Array.from(at), out = Float32Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 2)), thin = sunk(v, out, tris, [short]); assert.ok(thin.every((x, i) => (i % 3 === 2 ? x < 0 && x > -.007 : x === v[i]))); assert.deepEqual(sunk(v, out, tris, [coat]), v);
}
// 8. in a run a skirt holds the thigh back enough to cover it, and on somebody lying down it rests on the legs instead of standing up like a tent
{
  const I = [0, 0, 0, 1], bone = (name, parent, bindP) => ({ name, parent, bindP, bindQ: I }), list = [bone('Hips', null, [0, .9, 0]), ...['L', 'R'].flatMap((s, i) => { const x = i ? -.1 : .1; return [bone(`UpperLeg.${s}`, 'Hips', [x, .85, 0]), bone(`LowerLeg.${s}`, `UpperLeg.${s}`, [x, .45, 0]), bone(`Foot.${s}`, `LowerLeg.${s}`, [x, .05, 0]), bone(`Skirt.F${s}`, 'Hips', [x, .85, .05]), bone(`Skirt.B${s}`, 'Hips', [x, .85, -.05])]; })];
  const bones = Object.fromEntries(list.map(b => [b.name, new THREE.Group()])), x = new THREE.Vector3(1, 0, 0), lift = (n, a) => bones[n].quaternion.setFromAxisAngle(x, -a), lean = () => -2 * Math.asin(bones['UpperLeg.L'].quaternion.x), calf = () => bones['UpperLeg.L'].quaternion.clone().multiply(bones['LowerLeg.L'].quaternion);
  const closed = skirts(THREE, bones, list, 0, [], .1, true), open = skirts(THREE, bones, list, 0, [], 9);
  lift('UpperLeg.L', 1.35); lift('LowerLeg.L', -1.6); lift('UpperLeg.R', -.4); open(); assert.ok(Math.abs(lean() - 1.35) < 1e-6);
  const before = calf(); closed(); assert.ok(lean() > .8 && lean() < .96, `thigh ${lean()}`); assert.ok(before.angleTo(calf()) < 1e-4); const kept = lean(); closed(); assert.ok(kept - lean() < .1);
  lift('UpperLeg.L', .5); closed(); assert.ok(Math.abs(lean() - .5) < 1e-6);
  lift('UpperLeg.L', .1); lift('LowerLeg.L', 0); lift('UpperLeg.R', .1); assert.equal(closed(), ''); lift('Hips', 1.5); lift('UpperLeg.L', 1.5); lift('UpperLeg.R', 1.5); assert.equal(closed(), 'lie');
  const skin = [], bell = []; for (const s of [-1, 1]) for (let y = .05; y < .95; y += .02) for (let a = 0; a < 6.28; a += .3) skin.push(s * .1 + .07 * Math.cos(a), y, .07 * Math.sin(a));
  for (let y = .2; y < .95; y += .05) for (let a = 0; a < 6.28; a += .1) { const r = .16 + (.95 - y) * .4; bell.push(r * Math.cos(a), y, r * Math.sin(a)); }
  const add = resting({ position: bell }, { position: skin, joints: new Uint8Array(skin.length / 3 * 4) }, list); let tall = 0, knee = 1;
  for (let i = 0; i < bell.length; i += 3) if (bell[i + 1] < .8) { const z = bell[i + 2] + add[i + 2]; tall = Math.max(tall, z); if (Math.abs(Math.abs(bell[i]) - .1) < .03 && bell[i + 2] > .1) knee = Math.min(knee, z); }
  // a long coat does the same a little above it, but its sleeves stay with the arms
  const hand = list.length, sleeved = [...list, bone('LowerArm.L', 'Hips', [.3, 1, 0])], at = bell.length / 3, own = new Uint8Array(at * 4), weights = new Uint8Array(at * 4).map((_, i) => (i % 4 ? 0 : 255)); own[8] = hand;
  const coat = resting({ position: bell, joints: own, weights }, { position: skin, joints: new Uint8Array(skin.length / 3 * 4) }, sleeved, .018); assert.equal(coat[2 * 3 + 2], 0, 'a sleeve was pulled down');
  for (let i = 0; i < at; i++) if (i !== 2 && bell[i * 3 + 1] < .8 && bell[i * 3 + 2] > .05) assert.ok(coat[i * 3 + 2] > add[i * 3 + 2] + .01 && bell[i * 3 + 2] + coat[i * 3 + 2] < .15, 'the coat lies over the skirt');
  assert.ok(tall < .13, `the skirt stands ${tall} m high`); assert.ok(knee > .07, `a leg comes through, ${knee}`);
}
console.log('people places ok: shop work, clothes, sofas, scooters, police, laps, skirts in a run and on the ground');

// a shirt under a knit ends inside its hem, not under a jacket that stops at the belt, and its sleeves stay whole
{
  const ring = (y, r = .15) => Array.from({ length: 48 }, (_, i) => [r * Math.sin(i / 24 * Math.PI), y, r * Math.cos(i / 24 * Math.PI)]).flat(), tube = (name, layer, top, low) => { const n = 48, position = Float32Array.from([...ring(top), ...ring((top + low) / 2), ...ring(low)]), lod0 = []; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; lod0.push(a, b, a + n, b, b + n, a + n); } return { name, layer, a: { position, joints: new Uint8Array(n * 12), lod0 } }; };
  const body = { bones: ['Hips', 'UpperArm.L'] }, legs = tube('slacks', 1, 1.05, .1), shirt = tube('shirt', 1.5, 1.4, .8), low = t => Math.min(...t.map(i => shirt.a.position[i * 3 + 1]));
  assert.equal(low(shirt.a.lod0), Math.fround(.8)); assert.ok(low(tuckedIn(shirt.a.lod0, shirt, [legs, shirt, tube('sweater-v', 2, 1.4, .85)], body)) > .91, 'the shirt still reaches the hem of the knit');
  for (const o of [[], [tube('blazer', 3, 1.4, .8)], [tube('sweater', 2, 1.4, 1.02)]]) assert.equal(tuckedIn(shirt.a.lod0, shirt, [legs, shirt, ...o], body).length, shirt.a.lod0.length);
  shirt.a.joints.fill(1); assert.equal(tuckedIn(shirt.a.lod0, shirt, [legs, shirt, tube('sweater-v', 2, 1.4, .85)], body).length, shirt.a.lod0.length, 'a sleeve was cut');
}
