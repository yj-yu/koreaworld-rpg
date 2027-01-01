import assert from 'node:assert/strict';
import { solids } from '../public/visit/market-table.js';
import { ChunkCollider } from '../src/streamer.js';
import { createActs } from '../public/visit/west/kit/act.js';
import { createPlace } from '../public/visit/west/kit/place.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const g = { st: { pos: { x: 0, z: 0 } }, heightAt: () => 0, npc: { life: { n: { uuid: 'a' } } } };
let saves = 0, rewards = 0, notices = 0, clears = 0;
const K = {
  G: () => g, L: s => s, place: { id: 'gongsan' }, kept: {},
  save() { saves++; }, reward() { rewards++; }, say() { notices++; }, clear() { clears++; },
};
const acts = createActs(K);
let resume, touched = 0;
g.hands = { do: (name, point, options) => new Promise(resolve => {
  resume = () => { options.touch({}); resolve(); };
}) };
const press = acts.only(async () => {
  if (await acts.touch({}, { touch: () => touched++ })) acts.done('photo', 40);
});
for (const leave of [
  () => interruptVisitors(g.st),
  () => { g.st.tpFrom = {}; },
  () => { g.npc.life.n.uuid = 'b'; },
]) {
  const action = press();
  assert(acts.busy);
  leave();
  resume();
  await action;
  assert(!acts.busy);
  assert.deepEqual([touched, saves, rewards], [0, 0, 0]);
}
const action = press();
await press();
resume();
await action;
assert.deepEqual([touched, saves, rewards], [1, 1, 1]);

let charged = 0;
K.pay = (won, valid) => new Promise(resolve => {
  resume = () => { if (valid()) charged += won; resolve(valid()); };
});
const payment = acts.only(() => acts.buy(100))();
interruptVisitors(g.st);
resume();
assert.equal(await payment, false);
assert.deepEqual([charged, notices], [0, 0]);
// The player stays but the stall closes while the wallet loads.
let open = true;
const pending = acts.only(() => acts.buy(300, () => open))();
open = false;
resume();
assert.equal(await pending, false);
assert.deepEqual([charged, notices], [0, 0]);
assert.equal(await acts.only(() => acts.buy(300, () => false))(), false);
open = true;
const sale = acts.only(() => acts.buy(300, () => open))();
resume();
assert.equal(await sale, true);
assert.deepEqual([charged, notices], [300, 0]);
const last = press();
acts.dispose();
resume();
await last;
assert.deepEqual([touched, saves, rewards], [1, 1, 1]);

// The outer visit loop handles a thrown step by releasing the instance
// and scheduling a fresh visit. A late rejection after leaving is inert.
for (const away of [false, true]) {
  const err = new Error('temporary site failure');
  const it = createPlace(K, 'gongsan', {
    centre: [0, 0],
    load: () => new Promise((resolve, reject) => { resume = () => reject(err); }),
  });
  it.step(1);
  if (away) it.dispose();
  resume();
  await Promise.resolve();
  if (away) assert.doesNotThrow(() => it.step(1));
  else assert.throws(() => it.step(1), e => e === err);
  it.dispose();
}
assert.equal(clears, 2);

// A visit can be torn down after the next game is installed.
for (const owner of [new ChunkCollider(), { extra: [] }]) {
  const keep = {}, prop = {}, other = { extra: [prop] };
  owner.extra.push(keep);
  globalThis.__game = { streamer: { collider: owner } };
  const release = solids([prop]);
  assert.deepEqual(owner.extra, [keep, prop]);
  globalThis.__game.streamer.collider = other;
  release();
  assert.deepEqual(owner.extra, [keep], 'remove from the game that added the props');
  assert.equal(owner.extra[0], keep);
  assert.deepEqual(other.extra, [prop], 'leave the next game alone');
  owner.extra.push(prop);
  release();
  assert.equal(owner.extra[1], prop, 'repeat disposal leaves a later registration in place');
}
delete globalThis.__game;
console.log('West visits release failed stages and ignore stale gestures and payments');
