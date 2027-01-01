import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { exercise } from '../public/countryside/village/leisure.js';
import { createHands } from '../public/interact/hands.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { sculpt, hash } from '../public/nature/kit.js';

const vec = () => ({ set(x, y, z) { Object.assign(this, { x, y, z }); } });
const pos = vec(), keys = new Set(), st = { pos, mode: 'walk', yaw: 0, walkPhase: 0, onGround: true };
const built = new Map(), providers = [], effects = [], messages = [], citizen = { uuid: 'one' };
const hand = createHands({ st, keys, velVec: vec() });
const controller = new AbortController();
const env = { H: () => 12, free: () => true, signal: controller.signal };
const game = globalThis.__game = {
  st, hands: hand, scene: { userData: { nature: { built } } }, npc: () => ({ life: { n: citizen } }),
  interact: { register: p => providers.push(p) }, toast: s => messages.push(s), surfaceAt: () => 12,
};
globalThis.dispatchEvent = e => effects.push(e);
const tick = frames => { for (let i = 0; i < frames; i++) { st.seat?.(1 / 60); hand.step(1 / 60); } };
const point = (m, d, side = 0) => pos.set(m.x + m.s * d + m.c * side, 12, m.z + m.c * d - m.s * side);
const read = () => {
  const list = [];
  for (const p of providers) p.near(pos.x, pos.z, list);
  assert(list.length <= 1);
  return list[0];
};

function build(first, yaw) {
  const site = { k: 'c' + first, x: 0, z: 20, yaw, place: {} };
  while (Math.floor(hash(site.x * 11 + site.z, 2) * 3) !== first) site.x++;
  const out = { near: sculpt(), far: sculpt(), coll: [], solid(x, z) { this.coll.push({ x, z }); } };
  const job = exercise(env, out, site);
  const look = () => env.exerciseStations.look([site], site.x, site.z);
  const key = 'village:' + site.k;
  job.next();
  look();
  assert.equal(read(), undefined, 'an unfinished mesh is unavailable');
  for (const _ of job) {}
  assert.equal(out.coll.length, 2);
  assert(out.near.tris > 0 && out.far.tris > 0);
  const front = i => ({ ...out.coll[i], s: Math.sin(yaw), c: Math.cos(yaw) });
  const publish = () => built.set(key, { coll: out.coll });
  return { m: front(0), other: front(1), site, key, look, publish };
}

const labels = ['손잡이 잡고 옆구리 풀기', '허리 돌리기 운동', '어깨 돌리기 운동'];
for (const kind of [0, 1, 2]) {
  const { m, other, site, key, look, publish } = build(kind, kind * 1.2);
  point(m, 1.25);
  publish();
  env.exerciseStations.look([site], m.x + 40, m.z);
  assert.equal(read(), undefined);
  look();
  if (!kind) {
    env.exerciseStations.leave();
    await import('../public/countryside/village/workout.js');
    await settle();
    assert.equal(providers.length, 0, 'no late activation after departure');
    look();
  }
  await settle();
  assert.equal(providers.length, 1);
  assert.equal(read().label, labels[kind]);
  point(other, 1.25);
  assert.equal(read().label, labels[(kind + 1) % 3]);
  point(m, -1);
  assert.equal(read(), undefined);
  point(m, 1.4);
  pos.y += 1;
  assert.equal(read(), undefined);
  pos.y = 12;
  st.bike = true;
  assert.equal(read(), undefined);
  st.bike = false;
  const blocked = read();
  env.free = () => false;
  assert.equal(read(), undefined);
  await blocked.run();
  assert(!hand.busy);
  env.free = () => true;
  env.H = () => 10;
  assert.equal(read(), undefined);
  env.H = () => 12;
  const replaced = read();
  built.set(key, { coll: [] });
  await replaced.run();
  assert(!hand.busy);
  publish();
  const stale = read();
  interruptVisitors(st);
  await stale.run();
  assert(!hand.busy);
  const changed = read();
  citizen.uuid += 'b';
  await changed.run();
  assert(!hand.busy);
  const count = effects.length;
  for (const how of ['walk', 'replace', 'travel', 'body', 'seat', 'leave']) {
    point(m, 1.35);
    const task = read().run();
    assert(hand.busy);
    tick(155);
    assert.equal(st.seat.doing.do, kind === 2 ? 'use_at' : 'waist');
    const lastPosition = [pos.x, pos.y, pos.z];
    if (how === 'walk') keys.add('KeyW');
    if (how === 'leave') env.exerciseStations.leave();
    if (how === 'replace') built.delete(key);
    if (how === 'travel') point(m, 500);
    if (how === 'body') citizen.uuid += 'x';
    if (how === 'seat') st.seat = null;
    tick(2);
    await task;
    if (how === 'travel') assert(Math.hypot(pos.x - m.x, pos.z - m.z) > 499);
    else if (how === 'walk') assert(Math.abs(Math.hypot(pos.x - m.x, pos.z - m.z) - 1.35) < .01);
    else assert.deepEqual([pos.x, pos.y, pos.z], lastPosition, how);
    keys.clear();
    publish();
    look();
    assert(!hand.busy);
    assert.equal(effects.length, count);
  }
  point(m, 1.35);
  const action = read();
  const result = action.run();
  await action.run();
  tick(155);
  assert.equal(effects.length, count);
  const pose = st.seat.doing;
  if (kind === 2) {
    const { x, z } = pose.at.point;
    tick(20);
    assert(Math.hypot(x - pose.at.point.x, z - pose.at.point.z) > .01);
  } else {
    assert.equal(pose.at.L.y, 12 + (kind ? 1.2 : 1.38));
    assert.equal(pose.arg.lift, kind ? .16 : 0);
  }
  tick(490);
  await result;
  assert.equal(effects.length, count + 1);
  assert.equal(effects.at(-1).type, 'koop:act');
  assert.equal(effects.at(-1).detail.fx, 'fit');
  assert(Math.abs(Math.hypot(pos.x - m.x, pos.z - m.z) - 1.35) < .01);
  assert.equal(st.seat, null);
  assert.equal(messages.at(-1), '운동을 마쳤어요.');
  for (let i = 0; i < 12; i++) {
    env.exerciseStations.leave();
    assert.equal(providers[0].read, null);
    look();
    await settle();
    assert(read());
  }
  assert.equal(providers.length, 1);
  built.clear();
  env.exerciseStations.leave();
}
// A pressed key in the final release animation still cancels a timed job.
// An ordinary push-button has already done its work at contact.
for (const mustFinish of [false, true]) {
  pos.set(10, 12, 11);
  st.yaw = 0;
  let reached = false;
  const task = hand.do('use_at', { x: 10, y: 13, z: 11.5 }, {
    stand: { x: 10, z: 11 }, facing: 0, mustFinish, hold: .3,
    move(_, elapsed) { if (elapsed >= .3) reached = true; },
  });
  for (let i = 0; !reached && i < 90; i++) tick(1);
  assert(reached);
  keys.add('KeyW');
  tick(1);
  keys.clear();
  assert.equal(await task, !mustFinish);
}

const last = build(1, 1.5);
last.publish();
last.look();
await settle();
point(last.m, 1.2);
const done = read().run();
tick(150);
controller.abort();
env.exerciseStations.leave();
await done;
assert.equal(effects.length, 3);
assert(!hand.busy);
assert.equal(providers[0].read, null);
execFileSync(process.execPath, ['--expose-gc', fileURLToPath(new URL('./lib/workout-lifetime.mjs', import.meta.url))], { stdio: 'inherit' });
console.log('Village exercise passed for all three machines, contact, release, cancellation and one completed effect.');
