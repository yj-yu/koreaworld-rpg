// A rammed street car keeps its dent: it leaves the shared batch, is drawn alone and costs at most two draws.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { createStreetDents, OWN } from '../public/traffic-ext/street-dents.js';

const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs), S = specs.sedan_c;
const inst = (C, n, k) => new T.InstancedBufferAttribute(new C(n * k), k);
function kind(model = 'sedan_c', slots = 4) {
  const s = specs[model], geo = new T.BoxGeometry(s.width, 1, s.length, 6, 4, 12).translate(0, .7, 0);
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(.5), 3));
  geo.setAttribute('aSig', inst(Float32Array, slots, 1)); geo.setAttribute('aPool', inst(Int16Array, slots, 4));
  const root = new T.Group(), rIM = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), slots); rIM.name = `traffic-${model}-lo`; root.add(rIM);
  const im = new T.InstancedMesh(geo, rIM.material, slots); Object.assign(im, { rIM, vehicleModel: model, dent: undefined });
  for (let i = 0; i < slots; i++) { im.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 10, 0, 0)); im.setColorAt(i, new T.Color(i / 4, 0, 0)); }
  return { im, root };
}
const car = (im, slot, extra) => { const motion = new Float64Array(14); motion.set([slot * 10, 0, 0, 0, 1, 0], 4); return { im, slot, model: im.vehicleModel, len: S.length, wid: S.width, motion, active: true, ...extra }; };
const frame = d => d.begin((m, n) => { m.count = n; }, true);
const draw = (im, i, sig = 0) => !!im.dent?.(im, i, im.instanceMatrix.array, im.instanceColor.array, sig);
const rear = [0, -S.length / 2, 0, -1, .8]; // x, z, outward, half

globalThis.__game = { st: { pos: { x: 0, z: 0 } } };
{
  const { im, root } = kind(), d = createStreetDents(T, specs), a = car(im, 1), before = im.rIM.geometry.attributes.position.array.slice();
  assert.equal(d.hit(a, 2, ...rear), false, 'a nudge leaves nothing');
  frame(d); assert.equal(root.children.length, 1, 'no crash, no extra draw'); assert.equal(im.dent, undefined);
  assert.equal(d.hit(a, 9, ...rear), true);
  frame(d); assert.equal(root.children.length, 1, 'the crash frame builds nothing'); frame(d);
  const m = root.children[1]; assert.equal(root.children.length, 2);
  assert.equal(draw(im, 0), false, 'its neighbours stay in the batch'); assert.equal(m.count, 0);
  assert.equal(draw(im, 1, 37), true); assert.equal(m.count, 1);
  assert.equal(m.instanceMatrix.array[12], 10); assert.equal(m.instanceColor.array[0], .25); assert.equal(m.geometry.attributes.aSig.array[0], 37);
  assert.equal(m.geometry.attributes.aSig.count, 1); assert.equal(m.material, im.rIM.material, 'no new shader');
  const p = m.geometry.attributes.position; let back = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .3 && Math.abs(p.getY(i) - .7) < .2) back = Math.min(back, p.getZ(i));
  assert.ok(back > -S.length / 2 + .1, 'the rear is pushed in, ' + back); assert.deepEqual(im.rIM.geometry.attributes.position.array, before, 'the shared shape is untouched');
  frame(d); assert.equal(m.count, 0, 'out of view it is not drawn');
  assert.equal(d.of(a).length, 1); assert.equal(d.of({}), undefined);
  d.drop(a); assert.equal(root.children.length, 1); assert.equal(im.dent, undefined);
}
{ // never more than two, and nobody is mended before the player's eyes
  const { im, root } = kind(), d = createStreetDents(T, specs), cars = [0, 1, 2, 3].map(i => car(im, i));
  for (const a of cars.slice(0, 2)) d.hit(a, 9, ...rear);
  for (let i = 0; i < 4; i++) frame(d);
  draw(im, 0); draw(im, 1); assert.equal(root.children.length, 1 + OWN);
  assert.equal(d.hit(cars[2], 9, ...rear), false, 'both near and seen: the third stays whole');
  frame(d); draw(im, 0);
  assert.equal(d.hit(cars[3], 9, ...rear), true); assert.deepEqual([...d.cars.keys()], [cars[0], cars[3]], 'the one out of view gives way');
  const cop = car(im, 1, { police: true }); frame(d);
  assert.equal(d.hit(cop, 9, ...rear), true); frame(d); frame(d);
  assert.deepEqual([...d.cars.keys()], [cop], 'a patrol car and its lettering are two draws');
  assert.equal(im.rIM.own.length, 1); assert.ok(im.rIM.own[0].press(new T.BoxGeometry(S.width, 1, S.length)).attributes.position.count > 24, 'lettering follows the dent');
  d.dispose(); assert.equal(root.children.length, 1); assert.equal(im.rIM.own.length, 0);
}
{ const { im } = kind('scooter_125'); assert.equal(createStreetDents(T, specs).hit(car(im, 0), 12, ...rear), false); }
{ // the real crash: hit from behind on the right half, repaired with the car
  const { im } = kind(), target = car(im, 0); target.motion[6] = 4.7; target.motion[4] = -.6;
  const me = { id: 'sedan_c', speed: 20, yaw: Math.PI, pos: new T.Vector3(), hp: 100 };
  const root = new T.Group(), I = createImpacts({ specs, nearby: (x, z, r, f) => f({ kind: 0, ref: target }), place() {}, blocked: () => false, surface: () => 0, lanePose: () => ({}), report() {},
    street: { THREE: T, scene: root, coll: null, st: { car: me }, poleMesh: null, lampMesh: null, signMesh: null, extraSigns: [] } });
  I.update(me, 1 / 60); const [k] = I.dents.of(target);
  assert.ok(k.oz < -.99 && k.x > .2 && k.d > .15, JSON.stringify(k)); assert.equal(globalThis.__koopStreetDents, I.dents);
  I.forget(target); assert.equal(I.dents.of(target), undefined); I.dispose(); assert.equal(globalThis.__koopStreetDents, null);
}
console.log('[PASS] street dents');
