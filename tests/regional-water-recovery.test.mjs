import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';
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
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise(() => {}));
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
      createHanFar = create('far'), createHanBanks = create('bank'), createFloatHouses = create('float'), createParkHouses = create('park'),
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

  await t.test('pool and pier meshes leave even with no boat service', async s => {
    s.mock.method(Date, 'now', () => Date.UTC(2026, 6, 15)); // the pools are full in July only
    // The pools arrive before the navigation file. A second scene gets
    // a pier but no sailings. Both own everything they added to the river.
    const pools = [-150, 150].map(x => ({ p: [[x,0],[x+10,0],[x+10,10],[x,10]], y: 4 }));
    const pier = { c: [40,0], u: [1,0], hl: 15, hw: 4, kind: 'bus' };
    for (const multi of [false, true]) {
      let arrivals;
      const d = new Promise(ok => { arrivals = ok; });
      fetch.mock.mockImplementation(async path => Response.json(
        path.endsWith('pools.json') ? { pools } : path.endsWith('lanes.json') ? await d : { piers: [pier] }));
      host.renderer = { isWebGLRenderer: true, extensions: { has: () => multi } };
      const world = Object.assign(new THREE.Scene(), { created: [], updated: [], removed: [] });
      const river = createHanWater({ THREE, scene: world, assetUrl: p => p });
      if (multi) arrivals({ lanes: [] });
      await settle();
      // The rims and the pier share the river mesh, which is filled once
      // the pier near the player is made. The pool water keeps its own draw.
      for (let i = 0; i < 4; i++) river.update(1 / 60, { x: 0, y: 8, z: 0 });
      const fixtures = [...world.children];
      assert.deepEqual(fixtures.map(m => m.name).sort(), ['hangang-piers', 'hangang-pools-water']);
      const released = [];
      for (const m of fixtures) {
        assert.equal(!!m.isBatchedMesh, multi && m === river.pools.water);
        for (const owned of [m.geometry, m.material, m._indirectTexture, m._matricesTexture]) {
          if (owned) owned.addEventListener('dispose', () => released.push(owned));
        }
      }
      if (multi) {
        const cam = new THREE.PerspectiveCamera(65, 1, .1, 400);
        const water = river.pools.water;
        for (const x of [0, 155, 0, -145]) {
          cam.position.set(x, 8, 28);
          cam.updateMatrixWorld();
          water.onBeforeRender(host.renderer, world, cam);
          assert.equal(water._multiDrawCount, x ? 1 : 0);
          if (x) {
            assert.equal(water._multiDrawCounts[0], 6);
            assert.equal(water._multiDrawStarts[0], x > 0 ? 12 : 0);
          }
          water.onAfterRender();
          assert.equal(water._multiDrawCounts[0], 12);
        }
      }
      river.dispose(); river.dispose();
      arrivals({ lanes: [] });
      await settle();
      assert.equal(new Set(released).size, released.length);
      assert.equal(released.length, multi ? 6 : 4);
      assert.deepEqual(world.children, []);
      assert.equal(timers.size, 0);
    }
  });
});
