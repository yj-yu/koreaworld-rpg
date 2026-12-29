// node tests/trail-guidance.mjs
import assert from 'node:assert/strict';
import { launchGuidance } from '../public/trails/guidance.js';

const original = new Map();
function override(key, value) {
  original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, { value, configurable: true });
}

const timers = new Set(), events = new EventTarget();
let now = 0;
const layer = () => {};
const st = { pos: { x: 0, z: 0 }, tpFrom: [0, 0], mode: 'walk' };
const previous = { x: 200, z: 100 }, mission = () => previous, street = () => null;
const phoneGoal = { x: 1000, z: 200 };
const map = { street, mission, dest: previous, phoneGoal };
const messages = [], finishes = [];
const opts = {
  st, map, id: 'r25/0', label: 'Test leg', points: [[126, 37], [127, 37]],
  xz: (lat, lon) => [(lon - 126) * 100, (37 - lat) * 100],
  toast: message => messages.push(message), onFinish: s => finishes.push(s),
};
function tick(x, z) {
  now += 1500;
  st.pos = { x, z };
  for (const run of [...timers]) run();
}
function clean() {
  assert.equal(timers.size, 0);
  assert.deepEqual(globalThis.__mapLayers, [layer]);
  assert.equal(map.mission, mission);
  assert.equal(map.phoneGoal, phoneGoal);
  assert.equal(map.street, street);
}

try {
  override('__mapLayers', [layer]);
  override('performance', { now: () => now });
  override('setInterval', (run, ms) => {
    assert.equal(ms, 250);
    timers.add(run);
    return run;
  });
  override('clearInterval', run => timers.delete(run));
  override('addEventListener', events.addEventListener.bind(events));
  override('removeEventListener', events.removeEventListener.bind(events));
  const first = launchGuidance(opts);
  assert.equal(first.id, opts.id);
  assert.equal(first.snapshot.lengthM, 100);
  assert.equal(first.snapshot.reverse, false);
  assert.equal(map.dest.x, 55);
  const pin = map.dest;
  tick(10, 0);
  assert.equal(map.dest, pin);
  assert.equal(pin.x, 65);
  assert.equal(first.snapshot.traveledM, 10);
  const resting = first.snapshot;
  for (let i = 0; i < 10; i++) tick(10, 0);
  assert.equal(first.snapshot, resting);
  assert.equal(map.dest, pin);

  let saved = 0;
  const commands = [];
  const draw = globalThis.__mapLayers.at(-1);
  const context = {
    save() { saved++; }, restore() { saved--; }, beginPath() {},
    moveTo(x, z) { commands.push([x, z]); }, lineTo(x, z) { commands.push([x, z]); },
    stroke() { commands.push(this.lineWidth); },
  };
  draw(context, x => 2 * x + 10, z => 2 * z + 20);
  assert.deepEqual(commands, [[10, 20], [210, 20], 6, 3]);
  assert.equal(saved, 0);

  tick(10, 45);
  assert.equal(pin.z, 0);
  const away = first.snapshot;
  assert.ok(away.offRoute);
  pin.x = -1;
  for (let i = 0; i < 10; i++) tick(10, 45);
  assert.equal(first.snapshot, away);
  assert.equal(pin.x, 10);
  tick(25, 45);
  assert.equal(pin.x, 25);
  assert.equal(first.snapshot.traveledM, 10);
  tick(10, 0);
  assert.equal(first.snapshot.offRoute, false);
  assert.equal(first.snapshot.traveledM, 10);
  tick(11, 45);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /경로/);
  first.stop();
  first.stop();
  assert.equal(finishes.length, 1);
  assert.equal(map.dest, previous);
  clean();

  // A new goal wins immediately and survives deferred cleanup.
  launchGuidance(opts);
  const newGoal = map.dest = { x: 10, z: 70 };
  tick(10, 0);
  assert.equal(map.dest, newGoal);
  assert.equal(finishes.at(-1).reason, 'replaced');
  clean();

  for (let i = 0; i < 8; i++) launchGuidance(opts);
  assert.equal(timers.size, 1);
  assert.equal(globalThis.__mapLayers.length, 2);
  events.dispatchEvent(new Event('pagehide'));
  assert.equal(finishes.at(-1).reason, 'pagehide');
  assert.equal(map.dest, newGoal);
  clean();

  launchGuidance(opts);
  st.tpFrom = [...st.tpFrom];
  tick(100, 0);
  assert.equal(finishes.at(-1).reason, 'teleport');
  assert.equal(finishes.at(-1).arrived, false);
  clean();
  launchGuidance(opts);
  tick(100, 2000);
  assert.equal(finishes.at(-1).reason, 'departure');
  assert.throws(() => launchGuidance(opts), RangeError);
  clean();

  tick(100, 0);
  const backwards = launchGuidance({ ...opts, en: true, cycling: true, reverse: true });
  assert.equal(backwards.snapshot.reverse, true);
  for (let x = 75; x >= 0; x -= 25) tick(x, 0);
  assert.equal(finishes.at(-1).arrived, true);
  assert.equal(finishes.at(-1).traveledM, 100);
  assert.equal(messages.at(-1), 'Trail section complete');
  assert.equal(map.dest, newGoal);
  clean();

  launchGuidance({ ...opts, points: [[126, 37], [126.1, 37], [126.1, 36.9],
    [126, 36.9], [126, 37]] });
  tick(10, 0);
  tick(10, 10);
  tick(0, 10);
  tick(0, 0);
  assert.equal(finishes.at(-1).arrived, true);
  assert.match(messages.at(-1), /완주/);
  clean();

  // Start midway or on a nearby street after landing. Reaching the end
  // should release the map and interval without a completion message.
  for (const [start, en] of [[50, true], [10, false]]) {
    tick(start, 0);
    launchGuidance({ ...opts, en });
    for (let x = start + 10; x <= 100; x += 10) tick(x, 0);
    assert.equal(finishes.at(-1).reason, 'endpoint');
    assert.equal(finishes.at(-1).arrived, false);
    assert.match(messages.at(-1), en ? /endpoint/ : /도착 지점/);
    assert.equal(map.dest, newGoal);
    clean();
  }

  // A canceled phone destination must not reappear when the trail closes.
  for (const current of [phoneGoal, null, { x: 33, z: 5 }]) {
    map.dest = map.phoneGoal = phoneGoal;
    const trail = launchGuidance(opts);
    map.phoneGoal = current;
    trail.stop();
    assert.equal(map.dest, current === phoneGoal ? phoneGoal : null);
    assert.equal(map.phoneGoal, current);
    map.phoneGoal = phoneGoal;
    clean();
  }
} finally {
  for (const [key, descriptor] of original) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}
console.log('Trail guidance ownership, navigation and cleanup passed');
