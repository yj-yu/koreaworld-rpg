import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { createWorkout } from '../../public/countryside/village/workout.js';

// The interaction service stays alive across trips. Its first registered
// provider must not keep the first village scene alive after leave().
const providers = [];
globalThis.__game = { interact: { register: p => providers.push(p) } };
function visit() {
  const env = { signal: new AbortController().signal };
  const nearby = [];
  const workout = createWorkout(env, nearby);
  workout.update();
  assert.equal(typeof providers[0].read, 'function');
  workout.close();
  return [new WeakRef(env), new WeakRef(nearby)];
}

const retired = Array.from({ length: 5 }, visit).flat();
for (let i = 0; i < 3; i++) {
  await settle();
  global.gc();
}
assert.equal(providers.length, 1);
assert.equal(providers[0].read, null);
assert.equal(retired.filter(ref => ref.deref()).length, 0, 'closed workouts released their scene and machine list');
