import assert from 'node:assert/strict';
import { createSharedMeals } from '../public/npc/shared-meal.js';

let serial = 0, completed = 0;
const meals = createSharedMeals();
const diner = x => ({
  x, y: 4.3, z: 1, activity: 'lunch_local', npc: { uuid: String(++serial) },
});
const begin = () => {
  const a = diner(3), b = diner(4);
  assert.ok(meals.start(a,b,() => { completed++; }));
  assert.ok(meals.active);
  return [a,b];
};
const free = a => !(a.talkT > 0);
function pose(a, available = true) {
  a.snack = a.st.sharedMeal.bite(available);
}
function step(pair, dt = .1) {
  for (const a of pair) {
    pose(a);
    a.wt -= dt;
  }
  meals.tick(pair, dt, free);
}
const pair = begin();
assert.equal(pair[0].st.peer, undefined);
assert.equal(pair[0].st.yaw, Math.PI / 2);
assert.equal(pair[1].st.yaw, -Math.PI / 2);
assert.ok(!meals.start(pair[0], diner(4)));
for (let i = 0; i < 139; i++) step(pair);
assert.equal(completed, 0);
assert.ok(pair.every(a => a.snack > 13 && a.snack < 14));
step(pair);
assert.equal(completed, 1);
assert.ok(pair.every(a => !a.st && !a.wt && !a.snack));
assert.deepEqual(pair.map(a => [a.x,a.y,a.z]), [[3,4.3,1],[4,4.3,1]]);
assert.ok(!meals.active);
meals.tick(pair,.1,free);
assert.equal(completed,1);

for (const interrupt of [
  a => { a.talkT = 1; },
  a => { a.npc = { uuid: a.npc.uuid }; },
  a => { a.npc.uuid = 'new'; },
  a => { a.activity = 'commute_transit'; },
  a => { a.x -= 3; },
  a => { a.y += 2; },
  a => { a.npc.walkTo = {}; },
  a => { a.wt = 0; },
  a => { pose(a,false); },
]) {
  const actors = begin();
  step(actors);
  for (const a of actors) pose(a);
  interrupt(actors[1]);
  meals.tick(actors,.1,free);
  assert.ok(!meals.active && actors.every(a => !a.st));
}
{
  const actors = begin();
  pose(actors[0]); // one actor was not advanced this frame
  meals.tick(actors,.1,free);
  assert.ok(!meals.active);
}
{
  const actors = begin();
  step(actors, 20);
  assert.ok(!meals.active);
}
{
  const actors = begin();
  for (const a of actors) pose(a);
  meals.tick(actors.slice(0,1),.1,free);
  assert.ok(!meals.active);
}
{
  const [a,b] = begin();
  step([a,b]);
  const next = a.st = { trail: true };
  a.wt = 30;
  meals.clear();
  assert.equal(a.st,next);
  assert.equal(a.wt,30);
  assert.ok(!b.st && !b.wt && !b.snack);
}
assert.ok(!meals.start(diner(0),diner(3)));
assert.ok(!meals.start(diner(0),diner(.1)));
assert.ok(!meals.start(diner(0),{ ...diner(1), stall: 5 }));
for (let i = 0; i < 4; i++) begin();
assert.ok(!meals.start(diner(0),diner(1)));
meals.clear();
assert.ok(!meals.active);
assert.equal(completed,1);
console.log('Shared meals need both snack poses and release only their own places.');