import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createHanWater } from '../public/hanriver/han-water.js';

// Exercise the production import loop, without starting unrelated scenery,
// terrain requests or workers. The fuel module has two independent factories.
test('interrupted port and rural modules recover once while the map is alive', async t => {
  const timers = new Map(), attempts = [], warnings = [];
  const previous = globalThis.__game;
  const host = globalThis.__game = {};
  t.after(() => {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  });
  t.mock.method(globalThis, 'fetch', () => new Promise(() => {}));
  t.mock.method(globalThis, 'setTimeout', (fn, delay) => {
    timers.set(fn, delay);
    return fn;
  });
  t.mock.method(globalThis, 'clearTimeout', fn => timers.delete(fn));
  t.mock.method(console, 'warn', (_, url) => warnings.push(url));
  const stub = `
    const create = name => ({ scene }) => {
      scene.created.push(name);
      if (name === 'yard') throw Error('partially built');
      return { update() { scene.updated.push(name) }, dispose() { scene.removed.push(name) } };
    };
    export const createFerries = create('ferry'), createPortBoats = create('port'),
      createHarbourYards = create('yard'), createFuelStations = create('fuel'),
      createOsmFuelStations = create('osm'), createFarmVehicles = create('farm'),
      createHanFar = create('far'), createHanBanks = create('bank'),
      createCruiseShip = create('cruise'), createRides = create('rides');
  `;
  const owner = new URL('../public/hanriver/han-water.js', import.meta.url).href;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL !== owner) return next(specifier, context);
      attempts.push(specifier);
      if (specifier.includes('port-boats.js') || /\/(ferries|fuel-stations)\.js$/.test(specifier)) {
        throw Error('connection interrupted');
      }
      return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stub) };
    }
  });
  t.after(() => hooks.deregister());
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const start = () => {
    const scene = { created: [], updated: [], removed: [] };
    const water = createHanWater({ scene, assetUrl: path => path });
    return { scene, water };
  };
  const { scene, water } = start();
  await settle();
  assert.deepEqual([...timers.values()], [5000, 5000, 5000, 5000]);
  assert.ok(scene.created.includes('farm'));
  assert.ok(!scene.created.includes('ferry'));
  assert.deepEqual(warnings, ['../traffic-ext/harbour-yards.js']);
  for (let i = 0; i < 60; i++) water.update(1 / 60, { x: 0, z: 0 });
  assert.equal(attempts.filter(s => s.endsWith('ferries.js')).length, 1);
  for (const fn of [...timers.keys()]) {
    timers.delete(fn);
    fn();
  }
  await settle();
  assert.equal(timers.size, 0);
  assert.deepEqual(warnings, ['../traffic-ext/harbour-yards.js', './port-boats.js']);
  scene.updated.length = 0;
  water.update(1, { x: 0, z: 0 });
  for (const name of ['fuel', 'osm', 'ferry', 'farm']) {
    assert.equal(scene.updated.filter(n => n === name).length, 1);
  }
  water.dispose();
  water.dispose();
  assert.equal(host.hanWater, undefined);
  water.update(1, { x: 0, z: 0 });
  assert.deepEqual(scene.removed, scene.updated);

  const leaving = start();
  await settle();
  assert.ok(timers.size);
  const queued = [...timers.keys()];
  const count = attempts.length;
  const replacement = host.hanWater = {};
  leaving.water.dispose();
  assert.equal(host.hanWater, replacement);
  assert.equal(timers.size, 0);
  for (const fn of queued) fn();
  await settle();
  assert.equal(attempts.length, count);

  const early = start();
  early.water.dispose();
  await settle();
  assert.deepEqual(early.scene.created, []);
  assert.equal(timers.size, 0);
});
