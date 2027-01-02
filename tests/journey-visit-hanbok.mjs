// A regional rack and the outdoor activity list share the player's costume with jobs and training.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { medic } from '../public/jobs/wear.js';
import { PLAYER } from '../public/visit/reserve/uniform.js';
import { rent } from '../public/visit/hanbok-core.js';
import { BOW, HANBOK, SETS } from '../public/journey/visit/core.js';
import { SITES } from '../public/journey/visit/sites.js';

const paint = { fillRect() {}, strokeRect() {}, fillText() {}, measureText: () => ({ width: 60 }) };
globalThis.document = { body: { classList: { contains: () => false } },
  getElementById: () => ({}), createElement: () => ({ getContext: () => paint }) };
globalThis.setTimeout = f => f();
globalThis.cancelAnimationFrame = () => {};
// The visit modules sample the greeting and wave in the same import.
const random = Math.random;
Math.random = () => .25;
const { createVisit } = await import('../public/journey/visit/index.js').finally(() => { Math.random = random; });
const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const town = SITES.find(s => s.id === 'jeonju'), at = toXZ(...town.do.hanbok);
const uniform = { id: 'duty-amb', dress: medic };

function walk(costume = null, paid = false) {
  const st = { mode: 'walk', costume, pos: new THREE.Vector3() };
  const npc = { life: { n: { uuid: 'a' } } }, done = paid ? { 'hanbok-first': 1 } : {};
  const awards = [], payments = [];
  let provider, rows;
  const q = { stats: () => ({ won: 30000 }), addWon(n) { payments.push(n); return true; } };
  const G = { THREE, st, scene: new THREE.Scene(), streamer: { collider: {} }, npc: () => npc,
    surfaceAt: () => 0, heightAt: () => 0, ensureQuests: async () => q,
    interact: { register(p) { provider = p; }, show(_title, _text, r) { rows = r; } } };
  const visit = createVisit({ G, toXZ, saved: { visit: { done } }, reward: (xp, won) => awards.push([xp, won]) });
  function go(x, z) {
    st.pos.set(x, 0, z);
    const warn = console.warn, warnings = [];
    try { console.warn = (...a) => warnings.push(a.join(' ')); visit.step(x, z); }
    finally { console.warn = warn; }
    assert.deepEqual(warnings, []);
  }
  function rack() {
    const out = [];
    provider.near(st.pos.x, st.pos.z, out);
    return out.find(a => a.icon === '👘');
  }
  go(...at);
  return { st, npc, q, payments, awards, done, visit, go, rack, get rows() { return rows; } };
}

// A nearby suggestion is a snapshot. The next player or a visitor who
// already left the rack must not be able to use this old button.
for (const change of [
  w => { w.npc.life.n.uuid = 'b'; },
  w => { w.st.pos.x += 12; },
  w => { w.st.seat = () => true; },
  w => { w.st.bike = {}; },
  w => { w.st.tpFrom = [0, 0, 0, 'move']; },
]) {
  const w = walk();
  const offer = w.rack();
  assert.ok(offer);
  change(w);
  offer.run();
  assert.equal(w.rows, undefined, 'discard an expired rental offer');
  assert.deepEqual(w.payments, []);
}

for (const outfit of [uniform, PLAYER, { id: 'miles-0', dress: PLAYER.dress }, { ...uniform, from: { x: 0, z: 0 } }]) {
  const w = walk(outfit);
  assert.equal(w.rack(), undefined);
  w.visit.open();
  assert.equal(w.rows.length, 1);
  assert.ok(w.rows[0][0].includes('📷'));
  w.visit.act('hanbok').off();
  w.go(0, 0);
  assert.equal(w.st.costume, outfit);
  assert.deepEqual([w.payments, w.awards, w.done], [[], [], {}]);
}
// The activity list closes before starting the selected activity. An old
// row must stay closed if the player changes during that gap.
{
  const w = walk();
  w.visit.open();
  const choose = w.rows.find(([name]) => name.includes('👘'))[2], list = w.rows;
  const timer = globalThis.setTimeout;
  let start;
  try {
    globalThis.setTimeout = f => { start = f; };
    choose();
  } finally { globalThis.setTimeout = timer; }
  w.npc.life.n.uuid = 'b';
  start();
  choose();
  assert.equal(w.rows, list);
}

// Opening the wallet can fail or race another tap. No money or fun before
// the first confirmed charge, and a fresh choice can retry afterwards.
{
  const w = walk(null, true), G = w.visit.kit.G;
  w.rack().run();
  const choose = w.rows[0][2];
  G.ensureQuests = async () => ({ ...w.q, stats: () => ({ won: NaN }) });
  assert.equal(await choose(), false);
  G.ensureQuests = async () => { throw new Error('wallet offline'); };
  assert.equal(await choose(), false);
  assert.deepEqual([w.payments, w.awards, w.st.costume], [[], [], null]);
  let finish, calls = 0;
  G.ensureQuests = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const first = choose(), again = choose();
  assert.equal(calls, 1);
  finish(w.q);
  await Promise.all([first, again]);
  assert.deepEqual([w.payments, w.awards], [[-HANBOK.price], [[25, 0]]]);
}

// A stale choice or a change while the wallet is loading cannot dress or charge someone else.
for (const paid of [false, true]) for (const change of [
  w => { w.npc.life.n = { uuid: 'b' }; },
  w => { w.st.costume = uniform; },
  w => { w.st.seat = () => true; },
  w => { w.st.airView = {}; },
  w => { w.st.tpFrom = [...at]; },
  w => { w.go(0, 0); w.go(...at); },
]) {
  const w = walk(null, paid);
  w.rack().run();
  const choose = w.rows[0][2], pending = paid && choose();
  change(w);
  const before = w.st.costume;
  await (paid ? pending : choose());
  assert.equal(w.st.costume, before);
  assert.deepEqual([w.payments, w.awards, w.done], [[], [], paid ? { 'hanbok-first': 1 } : {}]);
}
// Going back to the rack lets this wearer keep the outfit and the people
// already met, or pay for a different colour. Returning restores all choices.
for (const sex of ['f', 'm']) for (const suit of SETS) {
  const w = walk(), kit = w.visit.kit, rack = w.visit.act('hanbok');
  kit.body = () => ({ userData: { look: { sex } } });
  kit.loop = kit.speak = () => {};
  w.rack().run();
  await w.rows.find(([name]) => name === suit.name[sex])[2]();
  const current = w.st.costume;
  for (let id = 0; id < 4; ++id) {
    w.npc.active = [{ id, x: at[0] + 1, z: at[1] }];
    for (let i = 0; i < 46; ++i) rack.step();
  }
  w.rack().run();
  assert.deepEqual(w.rows.slice(1).map(r => r[0]), SETS.filter(s => s !== suit).map(s => s.name[sex]));
  assert.equal(w.st.costume, current);
  assert.equal(rack.info().met, 4);
  assert.deepEqual([w.payments, w.awards], [[], [[25, 0]]]);
  w.npc.active = [{ id: 4, x: at[0] + 1, z: at[1] }];
  for (let i = 0; i < 46; ++i) rack.step();
  assert.deepEqual(w.awards, [[25, 0], [20, 1000]]);
  await w.rows[0][2]();
  assert.equal(w.st.costume, null);
  w.rack().run();
  assert.equal(w.rows.length, SETS.length);
  await w.rows.find(([name]) => name === suit.name[sex])[2]();
  assert.deepEqual(w.payments, [-HANBOK.price]);
  assert.equal(w.st.costume.id, current.id);
}
// The timed Seoul hire remains under a local outfit. Inspecting a rack or leaving town cannot spend it.
const ticket = rent({}, { set: 'rose', sex: 'f', hours: 2, h: 10, now: Date.now(), body: 'me' });
const before = { ...ticket };
globalThis.__god = { s: { visit: { hanbok: ticket } } };
const w = walk();
w.rack().run();
assert.equal(w.st.costume, null);
assert.deepEqual(w.done, {});
await w.rows[0][2]();
assert.equal(w.st.costume.id, 'hanbok-rose');
w.rack().run();
const outdatedReturn = w.rows[0][2];
await w.rows.find(([name]) => name === SETS[1].name.f)[2]();
outdatedReturn();
assert.equal(w.st.costume.id, 'hanbok-jade');
assert.deepEqual(w.payments, [-HANBOK.price]);
assert.deepEqual(w.awards, [[25, 0], [5, 0]]);
w.go(at[0] + HANBOK.away, at[1]);
assert.equal(w.st.costume.id, 'hanbok-jade');
w.go(at[0] + HANBOK.away + 1, at[1]);
assert.equal(w.st.costume, null);
assert.deepEqual(ticket, before);
// An old return cannot remove a replacement uniform, and a used free choice cannot be replayed.
const local = walk();
local.rack().run();
const free = local.rows[0][2];
await free();
local.rack().run();
const handBack = local.rows[0][2];
const original = local.st.costume;
local.st.costume = PLAYER;
handBack();
assert.equal(local.st.costume, PLAYER);
local.st.costume = original;
local.rack().run();
local.rows[0][2]();
await free();
assert.equal(local.st.costume, null);
assert.deepEqual(local.awards, [[25, 0]]);
assert.deepEqual(ticket, before);
assert.equal(await local.visit.kit.pay(BOW.price), true);
assert.deepEqual(local.payments, [-BOW.price]);
// Jump straight to a photo spot with no rack, without a visit step on the road.
const trip = walk(), temple = SITES.find(s => s.id === 'bulguksa');
trip.rack().run();
await trip.rows[0][2]();
trip.go(...toXZ(...town.do.photo));
assert.equal(trip.st.costume.id, 'hanbok-rose');
trip.go(...toXZ(...temple.do.photo));
assert.equal(trip.visit.site.id, temple.id);
assert.equal(trip.st.costume, null);
const buttons = [];
trip.visit.act('photo').near(buttons);
assert.equal(buttons[0].icon, '📷');
assert.deepEqual([trip.payments, trip.awards, ticket], [[], [[25, 0]], before]);
const fail = walk(null, true);
fail.q.addWon = () => false;
fail.rack().run();
assert.equal(await fail.rows[0][2](), false);
assert.equal(fail.st.costume, null);
assert.deepEqual(fail.awards, []);
// Leaving the body at the very same place does not transfer its rental or refund the first hire.
const changes = new EventTarget(), listen = globalThis.addEventListener;
globalThis.addEventListener = changes.addEventListener.bind(changes);
const wearer = walk();
if (listen) globalThis.addEventListener = listen; else delete globalThis.addEventListener;
wearer.rack().run();
await wearer.rows[0][2]();
assert.equal(wearer.st.costume.id, 'hanbok-rose');
changes.dispatchEvent(new Event('koop:body-save'));
assert.equal(wearer.st.costume.id, 'hanbok-rose');
wearer.npc.life = null;
changes.dispatchEvent(new Event('koop:body'));
assert.equal(wearer.st.costume, null);
assert.deepEqual([wearer.awards, wearer.payments, ticket], [[[25, 0]], [], before]);
wearer.rack().run();
await wearer.rows[0][2]();
assert.deepEqual(wearer.payments, [-HANBOK.price]);
wearer.st.costume = uniform;
changes.dispatchEvent(new Event('koop:body'));
assert.equal(wearer.st.costume, uniform);
// The passer-by sees the same outfit as the photographer. A wave belongs to this wearer and hire.
{
  const s = walk(), kit = s.visit.kit, rack = s.visit.act('hanbok'), pending = [], waves = [];
  kit.loop = () => {};
  kit.speak = () => {};
  kit.G.hands = { react(a) { if (a === 'wave') waves.push(a); } };
  const wait = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms) => ms === 900 ? pending.push(f) : wait(f, ms);
  const meet = id => {
    s.npc.active = [{ id, x: at[0] + 1, z: at[1] }];
    for (let i = 0; i < 64; ++i) rack.step();
  };
  const hire = () => rent(ticket, { set: 'rose', sex: 'f', hours: 2, h: 10, now: Date.now(), body: 'me' });
  try {
    for (const suit of [uniform, PLAYER, { id: 'miles-0' }]) { s.st.costume = suit; meet(0); }
    s.st.costume = null;
    ticket.body = 'other'; meet(0);
    ticket.body = 'me'; ticket.on = Date.now(); meet(0);
    assert.equal(rack.info().met, 0);
    hire();
    meet(1); meet(1);
    assert.equal(rack.info().met, 1);
    pending.shift()();
    meet(2); s.st.costume = uniform; pending.shift()(); s.st.costume = null;
    meet(3); s.npc.life.n.uuid = 'b'; pending.shift()(); s.npc.life.n.uuid = 'a';
    meet(4); ticket.on = Date.now(); pending.shift()();
    hire(); meet(5); hire(); pending.shift()();
    assert.deepEqual(waves, ['wave']);
    assert.deepEqual(s.awards, []);
    for (let i = 1; i <= 5; i++) meet(i);
    assert.ok(s.done['hanbok-star:jeonju']);
    s.rack().run(); await s.rows[0][2]();
    for (let i = 1; i <= 5; i++) meet(i);
    assert.deepEqual(s.awards, [[20, 1000], [25, 0]]);
    assert.deepEqual(s.payments, []);
    const last = pending.at(-1);
    rack.off(); last();
    assert.deepEqual(waves, ['wave']);
  } finally { globalThis.setTimeout = wait; }
}
console.log('[PASS] regional hanbok protects uniforms, visitors and paid rentals');
