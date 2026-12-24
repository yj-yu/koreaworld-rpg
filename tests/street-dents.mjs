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
{ // somebody gets out: only the door moves, on a copy drawn alone, and the car goes back to the batch once it is shut
  const { im, root } = kind(), d = createStreetDents(T, specs), a = car(im, 1), b = car(im, 2), geo = im.rIM.geometry, before = geo.attributes.position.array.slice(), I = geo.index;
  assert.equal(d.door(a, 0, .5), false, 'no door data, no door');
  const right = []; for (let t = 0; t < I.count / 3; t++) if ([0, 1, 2].every(j => geo.attributes.position.getX(I.getX(t * 3 + j)) > S.width / 2 - 1e-4)) right.push(t); // the left side of the box is one run of triangles
  const leaf = { t0: right[0], n: 12, side: 1, at: [S.width / 2, 0, S.length / 2], slide: false }; let tris = 0;
  d.parts = { leaf: (m, n, key) => { tris = n; return key === 0 ? leaf : null; } };
  assert.equal(d.door(a, 1, .5), false); assert.equal(d.door(a, 0, 0), false); assert.equal(d.cars.size, 0);
  assert.equal(d.door(a, 0, 1), true); assert.equal(tris, I.count / 3); assert.deepEqual(d.hinge(a, 0), [S.width / 2, S.length / 2]);
  frame(d); assert.equal(draw(im, 1), true, 'open in the very next picture'); assert.equal(draw(im, 2), false);
  const g = root.children[1].geometry, p = g.attributes.position, n0 = geo.attributes.position.count; assert.ok(p.count > n0); assert.equal(g.index.count, I.count);
  let far = 0; for (let i = n0; i < p.count; i++) far = Math.max(far, p.getX(i)); assert.ok(far > S.width / 2 + .3, 'the leaf stands out, ' + far);
  for (let i = 0; i < n0 * 3; i++) assert.equal(p.array[i], before[i]); assert.deepEqual(geo.attributes.position.array, before);
  for (let i = n0; i < p.count; i++) { const N = g.attributes.normal; assert.ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-5); }
  assert.equal(d.of(a), undefined, 'an open door is no dent');
  d.hit(a, 9, ...rear); frame(d); frame(d); draw(im, 1); assert.equal(root.children.length, 2, 'dent and door on one drawing'); assert.equal(d.of(a).length, 1);
  d.door(a, 0, 0); frame(d); draw(im, 1); assert.equal(d.cars.size, 1, 'the dent stays when the door shuts');
  d.door(b, 0, .4); d.gone(b, true); d.door(b, 0, 0); assert.equal(d.cars.size, 2, 'no driver behind the glass while they stand outside'); d.gone(b, false); assert.equal(d.cars.size, 1); d.dispose(); assert.equal(root.children.length, 1);
}
{ // a taxi's fare: the rear door opens when they stand at it, they step in, it shuts by itself before the taxi leaves
  const { im } = kind(), d = createStreetDents(T, specs), taxi = car(im, 0), a = { x: -4, y: 0, z: -2 }, h = { t: 0 }, m = taxi.motion; m[9] = 0;
  assert.equal(d.wait(taxi), 0); d.parts = { leaf: (_, n, k) => (k === 3 ? { t0: 0, n: 12, side: -1, at: [-S.width / 2, 0, -.1], slide: false } : null) };
  const al = d.wait(taxi); assert.ok(al < -1 && al > -1.3); a.st = { x: m[4] - m[8] * (taxi.wid / 2 + .7), z: m[6] + al };
  let t = 0, seen = 0, inAt = 0; const f = () => d.cars.get(taxi)?.doors.get(3).f || 0;
  for (; t < 12; t += 1 / 30) {
    const dx = a.st ? a.st.x - a.x : 0, dz = a.st ? a.st.z - a.z : 0, L = Math.hypot(dx, dz) || 1; if (!inAt) { a.x += dx / L * Math.min(L, 1.2 / 30); a.z += dz / L * Math.min(L, 1.2 / 30); }
    if (!inAt && a.x > -taxi.wid / 2) assert.ok(f() > .8, 'not through a shut door'); if (!inAt && d.board(taxi, a, h, 1 / 30)) { inAt = t; assert.ok(Math.abs(a.x) < taxi.wid / 2); assert.ok(m[2] > 1); }
    d.step(1 / 30); seen = Math.max(seen, f()); if (inAt && t > inAt + 1.2) break;
  }
  assert.equal(seen, 1); assert.ok(inAt > 1 && inAt < 6, 'aboard ' + inAt); assert.equal(d.cars.size, 0, 'shut again before it drives off');
  h.in = null; a.x = a.st.x; a.z = a.st.z; h.seat = 0; d.board(taxi, a, h, 1 / 30); for (let i = 0; i < 60; i++) d.step(1 / 30); assert.equal(d.cars.size, 0, 'a fare who walks off leaves no open door');
}
{ // every street car that people get out of has its four doors in the data, one after the other
  const { doors } = JSON.parse(fs.readFileSync('public/data/traffic-parts.json'));
  for (const k in doors) {
    const D = doors[k], all = [D.door, ...Object.values(D.more)]; let end = 0;
    for (const [t0, n] of all) { assert.ok(t0 >= end && n > 50, k); end = t0 + n; } assert.ok(end <= D.tris, k);
    if (/^(sedan|suv|kcar|police)/.test(k)) { assert.equal(all.length, 4, k); assert.ok(D.more[3][2] < 0 && D.more[2][2] > 0 && D.more[1][2] < 0, k); }
  }
}
console.log('[PASS] street dents');
