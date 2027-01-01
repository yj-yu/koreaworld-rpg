import assert from 'node:assert/strict';
import { giveUp } from '../public/people/switch.js';
import { Scene, Group, Vector3 } from 'three';
import { createLoose, streetLitter } from '../public/interact/loose.js';
import { cleanerRoute, streetCleaners } from '../public/interact/street-cleaners.js';

const avatar = { realistic: false };
const scene = new Scene(), pos = new Vector3(), events = [], said = [];
const st = { mode: 'walk', pos }, g = {
  st, scene, avatar: () => avatar, toast: line => said.push(line),
  coll: { sidewalkAt: (x, z) => z > 4 && z < 7 ? 0 : -Infinity, hits: () => false },
  streamer: { roadSegsAround: () => [{ ax: -10, az: 0, bx: 10, bz: 0, w: 8 }] }
};
const hands = { do: async (name, spot, d) => { d.touch(d); return true; }, carry() {} };
const loose = createLoose({ st, g, hands, G: () => ({ surfaceAt: () => 0 }), find: () => null });
let menu, actor;
const show = (title, lines, rows) => { menu = { title, lines, rows }; };
const hire = async () => actor = {
  obj: new Group(), acts: { end() {}, start(name) { events.push(name); } },
  step() {}, dispose() { this.obj.removeFromParent(); this.disposed = true; }
};
const cleaners = streetCleaners(g, loose, show, hire);
const go = t => { for (let i = 0; i < t * 30; i++) { loose.step(1/30); cleaners.step(1/30); } };
const prompt = () => { const out = []; cleaners.near(pos.x, pos.z, out); return out[0]; };
scene.userData.mxSeoul = () => [{ x: 0, z: 5 }];
assert.equal(cleanerRoute(g), undefined);
delete scene.userData.mxSeoul;
assert.ok(cleanerRoute(g));
go(6);
await Promise.resolve();
assert.equal(actor, undefined, 'people off must not start loading a cleaner');
assert.equal(loose.all.length, 0);
avatar.realistic = true;
go(.1);
await Promise.resolve();
go(1);
assert.equal(loose.all.length, 3);
assert.ok(events.includes('street_sweep'));
pos.copy(actor.obj.position);
prompt().run();
assert.equal(menu.title, '환경미화원');
menu.rows.find(r => r[0].includes('분리배출'))[2]();
assert.equal(menu.lines.length, 3);
prompt().run();
menu.rows.find(r => r[0].includes('같이'))[2]();
const at = actor.obj.position.clone();
pos.set(1, 0, 5.65);
go(5);
assert.deepEqual(actor.obj.position, at, 'the cleaner waits for a helper');
const can = loose.all.find(o => o.kind === 'can');
await loose.pick(can);
assert.equal(loose.held, can);
assert.equal(loose.collectLitter(can), false);
pos.copy(at);
const hand = prompt();
assert.equal(hand.low, -1);
hand.run();
assert.equal(loose.held, null);
assert.equal(loose.all.length, 2);
hand.run();
assert.equal(said.length, 2, 'a stale prompt cannot credit a second handover');
assert.ok(!loose.leaveLitter(can.key, 'can', 1, 0, 5.65));
prompt().run();
menu.rows.find(r => r[0].includes('고생'))[2]();
assert.ok(events.includes('bow'));
const story = loose.add('cup', 2, 0, 5.65, { key: 'story-cup' });
const ball = loose.add('football', 2, 0, 5.65, { key: 'park-ball' });
pos.set(0, 0, 0);
go(35);
assert.ok(events.includes('pick_up'));
assert.deepEqual(loose.all, [story, ball]);
assert.ok(!streetLitter(story) && !streetLitter(ball));
avatar.realistic = false;
go(.1);
assert.ok(actor.disposed && !scene.children.length, 'release the cleaner when the people renderer stops');
avatar.realistic = true;
go(.1);
await Promise.resolve();
go(.1);
assert.ok(!actor.disposed && actor.obj.parent === scene);
pos.z = 105;
go(.1);
assert.ok(actor.disposed);
pos.z = 0;
go(5);
cleaners.dispose();
await Promise.resolve();
assert.ok(actor.disposed && !scene.children.length, 'late load was released');
// The switch can change while an actor is pending, between two steps.
// Resolve that request with the fallback active, then re-enter immediately.
let wanted;
const pending = streetCleaners(g, loose, show, (id, needed) => {
  wanted = needed;
  return hire();
});
pending.step(.1);
const first = actor;
assert.ok(wanted());
avatar.realistic = false;
assert.ok(!wanted());
await Promise.resolve();
assert.ok(first.disposed && !scene.children.length);
avatar.realistic = true;
pending.step(.1);
await Promise.resolve();
assert.notEqual(actor, first);
assert.equal(actor.obj.parent, scene);
pending.dispose();

// A second stretch of pavement must not hire a replacement while bodies are off.
assert.ok(cleanerRoute(g));
giveUp('no people', null, true);
actor = null;
const off = streetCleaners(g, loose, show, hire);
off.step(.1);
assert.equal(actor, null);
off.dispose();
console.log('Street cleaner OK');
