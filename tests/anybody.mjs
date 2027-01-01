// Whoever is made one by one is within reach by itself: public/npc/anybody.js, through npc/citizen-double.js loadPerson()
import assert from 'node:assert/strict';
import { createRoomHost } from '../public/npc/room-reacts.js';
import { everybody } from '../public/npc/anybody.js';
import { loadPerson, releaseCitizen } from '../public/npc/citizen-double.js';
import { createActor } from '../public/people/gestures.js';

const dt = 1 / 60, hy = Math.hypot;
const hp = {}, falls = [], said = [], CA = { of: () => null, hp: k => hp[k] ?? 100, hurt: () => 0, drop() {}, collapse: o => { const e = { ...o, bed: null }; falls.push(e); return e; } };
const st = { pos: { x: 0, y: 0, z: 0 }, mode: 'walk' }, H = createRoomHost({ st, CA, G: () => ({ cj: { pace: 0 } }), bubble: (o, at) => { if (at) said.push(o.say); }, deed() {}, witness: { watch() {} }, find: () => null });
// a scene that makes its person with loadPerson and moves the object itself. The double: what people/stage.js gives
async function person(x, z, { age = 40, id = 'p' + everybody.size, ...n0 } = {}) {
  const acts = createActor(), d = { acts, hold: null, base: { x, y: 0, z, yaw: Math.PI, seen: true }, sits: false, posed: false, obj: { position: { y: 0 }, getObjectByName: () => null }, dispose() {} };
  const n = { o: { add() {}, removeFromParent() {} }, ...n0 }; await loadPerson(n, () => ({ profile: { body: 'm' }, opts: { id, age } }), { avatar: { makeDouble: async () => d } }); assert.equal(n.d, d); return n;
}
const frame = (s = dt, each) => { for (let t = 0; t < s; t += dt) { each?.(); H.frame(dt, null, false, [], true); for (const p of everybody) p.n.d?.acts.advance(dt); } };
const offer = () => { const L = []; H.yard.offer(p => L.push(p)); return L; }, at = (n, L = offer()) => L.find(p => hy(p.x - (n.d.hold?.x ?? n.d.base.x), p.z - (n.d.hold?.z ?? n.d.base.z)) < .05);
const names = n => n.d.acts.active().filter(a => !a.ending).map(a => a.name);

const a = await person(0, 1), kid = await person(.7, 1, { age: 14 }), cop = await person(-.7, 1, { own: true }), rider = await person(1, 0); rider.d.posed = true;
frame(.1); assert.ok(at(a), 'everybody can be hit without a word in their scene'); assert.ok(!at(kid), 'nobody under 19'); assert.ok(!at(cop), 'who answers for themselves'); assert.ok(!at(rider)); assert.equal(a.d.hold, null, 'and nothing changes for them until then');

// hit: they stay where they are while the scene walks on, and what they were doing rests
a.d.acts.start('wave', { seconds: 60 }); at(a).hit(12, 0, 1); frame(.3, () => { a.d.base.x += 1.2 * dt; });
assert.ok(a.d.hold && hy(a.d.hold.x, a.d.hold.z - 1) < .5, 'held'); assert.ok(names(a).some(k => /cover_head|guard|jab|cross/.test(k)), names(a).join()); assert.ok(a.d.acts.mute('mine') && !a.d.acts.mute('any-act')); assert.ok(said.length);
// nobody fights on for ever. Then back to their own place on foot, and the scene has its person again
globalThis.__koopFight = { since: 99, hurt() {} }; a.d.base.x = 3; let feet = 0; frame(60, () => { feet = Math.max(feet, a.d.hold?.speed || 0); });
assert.ok(feet > 1, 'walks back'); assert.equal(a.d.hold, null); assert.ok(!a.d.acts.mute); assert.ok(names(a).every(k => k === 'wave'), names(a).join());
// beaten down: on the ground until the ambulance has taken them, then gone, whatever the scene does
a.d.base.x = 0; frame(.1); let r, k = 0; while ((r = at(a)?.hit(30, 0, 1)) === 'hit' && ++k < 9) frame(.1); assert.equal(r, 'down'); frame(.2); assert.ok(names(a).includes('knocked_down')); assert.equal(falls.length, 1); assert.ok(!at(a));
falls[0].bed = { x: 4, y: .5, z: 2, yaw: 1 }; frame(.1); assert.ok(names(a).includes('on_stretcher')); assert.equal(a.d.hold.x, 4); falls[0].onAway(); frame(.1); assert.equal(a.d.hold.gone, true);
// released by the scene: forgotten
releaseCitizen(a);
assert.equal([...everybody].some(p => p.n === a), false, 'no street or room frame required');
frame(.1); assert.equal([...everybody].some(p => p.n === a), false);
console.log('everybody can be hit: ok');
