import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBeachLife } from '../public/beaches/life.js';
import { locate, read } from '../public/beaches/places.js';

const list = read(JSON.parse(readFileSync(new URL('../public/data/country/beaches.json', import.meta.url))));
const distance = (b, p) => locate(b, ...p).off;
const flush = () => new Promise(resolve => setImmediate(resolve));
const old = globalThis.__game, clock = performance.now, warn = console.warn;
let scene = {}, time = 0, live = 0, attempts = 0, warnings = 0;
globalThis.__game = { scene };
performance.now = () => time;
const step = ([x, z]) => scene.userData.nearby.step(1, { x, z });
function createVisit(b) {
  live++;
  return { b, rental: {}, dispose() { live--; }, step() {}, near() {} };
}
const life = createBeachLife(async () => ({ createVisit }));
const closest = (a, b) => a.L.reduce((p, q) => distance(b, p) < distance(b, q) ? p : q);
let pairs = 0;
try {
  for (const a of list) for (const b of list) {
    if (a.index >= b.index) continue;
    const p = closest(a, b), q = closest(b, a);
    if (Math.min(distance(b, p), distance(a, q)) >= 330) continue;
    pairs++;
    life.tick([a, b], {});
    for (const [v, target] of [[p, a], [q, b], [p, a]]) {
      step(v);
      await flush();
      assert.equal(life.shown.it.b.id, target.id, a.id + ' to ' + b.id);
      assert.equal(live, 1);
    }
    life.stop();
    assert.equal(live, 0);
  }
  assert(pairs >= 15);

  const line = (id, x) => ({ id, L: [[x, 0], [x, 100]], at: [0, 100], box: [x, 0, x, 100] });
  const a = line('A', 0), b = line('B', 100), beaches = [a, b];
  life.tick(beaches, {});
  step([0, 50]);
  await flush();
  const first = life.shown;
  for (const x of [49, 51, 50, 52]) { step([x, 50]); assert.equal(life.shown, first); }
  first.it.rental.ride = {};
  step([100, 50]);
  assert.equal(life.shown, first);
  first.it.rental.ride = null;
  step([100, 50]);
  await flush();
  assert.equal(life.shown.b, b);
  const prior = scene;
  globalThis.__game.scene = scene = {};
  life.tick(beaches, {});
  assert(!prior.userData.nearby);
  assert.equal(live, 0);
  life.stop();

  let failed = false;
  const recovery = createBeachLife(async () => {
    if (failed) return { createVisit };
    failed = true;
    throw Error('offline');
  });
  console.warn = () => {};
  recovery.tick(beaches, {});
  step([0, 50]);
  await flush();
  assert.equal(recovery.shown.it, null);
  time = 2000;
  step([0, 50]);
  await flush();
  assert.equal(recovery.shown.it.b, a);
  recovery.shown.it.rental.ride = {};
  step([1000, 50]);
  assert.equal(recovery.shown, null);
  assert.equal(live, 0);
  recovery.stop();

  const deferred = Promise.withResolvers();
  const loading = createBeachLife(async () => {
    attempts++;
    if (attempts <= 2) throw Error('temporary outage');
    if (attempts === 3) return { createVisit: () => deferred.promise };
    return { createVisit };
  });
  console.warn = () => warnings++;
  loading.tick(beaches, {});
  for (time of [0, 1000, 2000, 3000, 5999, 6000, 8000]) {
    step([0, 50]);
    await flush();
    assert.equal(attempts, time < 2000 ? 1 : time < 6000 ? 2 : 3);
  }
  assert.equal(warnings, 1);
  step([100, 50]);
  await flush();
  deferred.resolve(createVisit(a));
  await flush();
  assert.equal(loading.shown.it.b, b);
  assert.equal(live, 1);
  scene.userData.nearby.below({ x: 100, z: 50 });
  assert.equal(live, 0);
  loading.stop();
  assert(!scene.userData.nearby);
} finally {
  life.stop();
  performance.now = clock;
  console.warn = warn;
  if (old === undefined) delete globalThis.__game;
  else globalThis.__game = old;
}
console.log('Beach handoffs in both directions:', pairs, 'neighbouring pairs among', list.length, 'beaches');
